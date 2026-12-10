#!/usr/bin/env python3
"""Reference values for the Gordon-Kim pair energies of gk.js, for tests/validation (area "Gordon-Kim pair forces").

There is no packaged Gordon-Kim program on PyPI, so this is an independent evaluation of the same published model
(R. G. Gordon and Y. S. Kim, J. Chem. Phys. 56, 3122 (1972)) built from reference parts:

  E(R) = Z_A phi_B(R) - integral n_A phi_B d3r + integral [ e(n_A + n_B) - e(n_A) - e(n_B) ] d3r

  e(n)         energy density of the uniform electron gas: Thomas-Fermi kinetic + Slater exchange + VWN5 correlation,
               each taken from libxc (lda_k_tf, lda_x, lda_c_vwn) through PySCF: not from the formulas written in gk.js
  n_A, n_B     the frozen spherical atom densities. These are INPUT, not reference: they come from the page's own radial
               solver (tests/validation/species.js builds them exactly as the page does) and are stored in the output file
  phi_B        electrostatic potential of atom B (nucleus and electrons), from SciPy spline integrals of the density
  integrals    composite Gauss-Legendre quadrature (NumPy nodes) in prolate spheroidal coordinates on graded panels,
               repeated on a grid with twice the panels; the difference is stored as "quad_err" for every value

What differs from gk.js: the functionals (libxc), the interpolation of the density between grid points (monotone cubic,
gk.js is linear), the electrostatic potential (spline integrals, gk.js uses the trapezoid rule), the quadrature
(about 1.7 million points against 1,320) and no density floor (gk.js sets e(n) to zero below 1e-12).

    pip install pyscf scipy numpy ; python3 tools/validation-ref-gk.py      -> tests/validation/ref/gordon-kim.json
"""
import json, os, subprocess, sys, time, multiprocessing
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from pyscf.dft import libxc

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'tests', 'validation', 'ref', 'gordon-kim.json')
SYM = {2: 'He', 3: 'Li', 9: 'F', 10: 'Ne', 11: 'Na', 17: 'Cl', 18: 'Ar', 19: 'K', 36: 'Kr', 54: 'Xe'}
SPECIES = [(2, 0), (10, 0), (18, 0), (36, 0), (54, 0), (3, 1), (11, 1), (19, 1), (9, -1), (17, -1)]
PAIRS = [((2, 0), (2, 0)), ((10, 0), (10, 0)), ((18, 0), (18, 0)), ((36, 0), (36, 0)), ((54, 0), (54, 0)), ((2, 0), (18, 0)), ((10, 0), (36, 0)),
         ((11, 1), (17, -1)), ((3, 1), (9, -1)), ((19, 1), (17, -1)), ((11, 1), (11, 1)), ((17, -1), (17, -1)), ((18, 0), (17, -1))]
RMIN, RMAX, NT = 0.7, 18.0, 56          # the table grid of gk.js (its exported RMIN and RMAX; 56 points, checked by the test against the table length)
DL = np.log(RMAX / RMIN) / (NT - 1)


def egas(n):
    """energy per volume of the uniform electron gas, hartree per bohr^3, from libxc"""
    n = np.asarray(n, float); out = np.zeros_like(n); m = n > 1e-30
    nn = n[m]
    out[m] = nn * (libxc.eval_xc('lda_k_tf,', nn)[0] + libxc.eval_xc('lda_x,', nn)[0] + libxc.eval_xc(',lda_c_vwn', nn)[0])
    return out


class Atom:
    def __init__(self, d):
        self.Z = d['Z']; self.q0 = d['q']; N = d['N']; h = d['h']
        self.x = np.log(d['r0']) + h * np.arange(N); self.r = np.exp(self.x); tot = np.asarray(d['tot'], float)
        self.x0, self.x1 = self.x[0], self.x[-1]
        self.dens = PchipInterpolator(self.x, tot / (4 * np.pi * self.r ** 2))
        self.dens0 = tot[0] / (4 * np.pi * self.r[0] ** 2)
        Q = CubicSpline(self.x, tot * self.r).antiderivative()            # electrons inside r, apart from the piece below the first grid point
        Tt = CubicSpline(self.x, tot).antiderivative()                    # integral of 4 pi r n dr
        self.Qin = tot[0] * self.r[0] / 3.0                               # density taken as constant below the first grid point (1e-6 bohr): n * 4/3 pi r^3
        self.Q = lambda x: self.Qin + Q(x) - Q(self.x0)
        self.T = lambda x: Tt(self.x1) - Tt(x)
        self.Ne = float(self.Q(self.x1)); self.q = self.Z - self.Ne       # net charge as the stored (32-bit) density integrates

    def n(self, r):
        x = np.log(r); out = np.where(x >= self.x1, 0.0, self.dens(np.clip(x, self.x0, self.x1)))
        return np.where(x <= self.x0, self.dens0, out)

    def phi(self, r):
        x = np.log(r); xc = np.clip(x, self.x0, self.x1)
        inside = (self.Z - self.Q(xc)) / r - self.T(xc)
        return np.where(x >= self.x1, self.q / r, inside)


def panels(edges, npt):
    t, w = np.polynomial.legendre.leggauss(npt); xs = []; ws = []
    for a, b in zip(edges[:-1], edges[1:]):
        xs.append(0.5 * (b - a) * t + 0.5 * (a + b)); ws.append(0.5 * (b - a) * w)
    return np.concatenate(xs), np.concatenate(ws)


def energy(A, B, R, fine=1):
    a = R / 2.0; rcut = max(A.r[-1], B.r[-1]) * 0.5       # the densities are far below 1e-30 long before this
    smax = 2 * rcut / R
    s_edges = np.concatenate([[0.0], np.geomspace(1e-7, smax, 36 * fine + 1)])
    g = np.geomspace(1e-7, 1.0, 14 * fine + 1)
    e_edges = np.concatenate([-1 + np.concatenate([[0.0], g]), (1 - np.concatenate([[0.0], g]))[::-1][1:]])
    s, ws = panels(s_edges, 20); eta, we = panels(e_edges, 20)
    xi = 1.0 + s[:, None]; et = eta[None, :]
    rA = a * (xi + et); rB = a * (xi - et)
    nA = A.n(rA); nB = B.n(rB)
    f = egas(nA + nB) - egas(nA) - egas(nB) - nA * B.phi(rB)
    integral = 2 * np.pi * a ** 3 * np.einsum('i,j,ij->', ws, we, f * (xi * xi - et * et))
    return float(integral + A.Z * B.phi(np.array([R]))[0])


_ATOMS = {}
NAME = lambda k: SYM[k[0]] + ('+' if k[1] > 0 else '-' if k[1] < 0 else '')


def one_pair(pair):
    ka, kb = pair; A, B = _ATOMS[ka], _ATOMS[kb]
    grid = [RMIN * np.exp(k * DL) for k in range(NT)]
    rec = dict(a=list(ka), b=list(kb), name=NAME(ka) + ' ' + NAME(kb), qq=A.q * B.q, table=[], between=[])
    werr = 0.0
    for R in grid:
        e1 = energy(A, B, R); e2 = energy(A, B, R, 2); werr = max(werr, abs(e2 - e1) / max(1e-6, abs(e2))); rec['table'].append([R, e2, abs(e2 - e1)])
    # between the table points: energy, and force as the slope of the reference energy (five-point formula, spacing 0.5% of R)
    for k in range(2, NT - 1, 5):
        R = RMIN * np.exp((k + 0.47) * DL); d = 0.005 * R
        e = [energy(A, B, R + j * d, 2) for j in (-2, -1, 0, 1, 2)]
        F = -(e[0] - 8 * e[1] + 8 * e[3] - e[4]) / (12 * d); F2 = -(e[3] - e[1]) / (2 * d)
        rec['between'].append([R, e[2], F, abs(F - F2)])
    # the formula treats A and B differently; a consistent evaluation must still give E(A,B) = E(B,A)
    rec['swap_err'] = max(abs(energy(B, A, R, 2) - energy(A, B, R, 2)) for R in (grid[20], grid[32], grid[44]))
    rec['quad_err'] = werr          # largest relative change of a table energy when the quadrature panels are doubled (floor 1e-6 Ha)
    return rec


def main():
    raw = subprocess.run(['node', os.path.join(ROOT, 'tests', 'validation', 'species.js'), json.dumps(SPECIES)], capture_output=True, text=True, check=True).stdout
    sp = {(d['Z'], d['q']): d for d in json.loads(raw)}; atoms = {k: Atom(d) for k, d in sp.items()}
    out = dict(generator='tools/validation-ref-gk.py', libxc=libxc.__version__ if hasattr(libxc, '__version__') else None,
               about='Gordon-Kim pair energies (hartree) at distances R (bohr), evaluated independently of gk.js from the stored densities; see the generator.',
               model='Gordon and Kim, J. Chem. Phys. 56, 3122 (1972); gas energy = libxc lda_k_tf + lda_x + lda_c_vwn',
               grid=dict(RMIN=RMIN, RMAX=RMAX, NT=NT), egas_points=[], species=[dict(Z=d['Z'], q=d['q'], N=d['N'], h=d['h'], r0=d['r0'], tot=d['tot'], electrons=atoms[k].Ne) for k, d in sp.items()], pairs=[])
    for n in [1e-10, 1e-8, 1e-6, 1e-4, 1e-3, 0.01, 0.05, 0.2, 1.0, 5.0, 30.0, 300.0, 1e4, 1e6]:
        out['egas_points'].append([n, float(egas(np.array([n]))[0])])
    t0 = time.time(); _ATOMS.update(atoms)
    with multiprocessing.Pool(int(os.environ.get('GK_JOBS', '3'))) as pool:
        for rec in pool.imap(one_pair, PAIRS):
            out['pairs'].append(rec)
            print('%-8s quadrature %.1e  swap %.1e  E(R=%.3f)=%.6e   %.0f s' % (rec['name'], rec['quad_err'], rec['swap_err'], rec['table'][32][0], rec['table'][32][1], time.time() - t0), flush=True)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, 'w'), separators=(',', ':'))
    print('wrote', OUT)


if __name__ == '__main__':
    main()
