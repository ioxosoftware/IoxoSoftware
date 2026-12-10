#!/usr/bin/env python3
"""Reference values for tests/molopt-accuracy.js, computed with PySCF: forces, optimised geometries, harmonic frequencies,
   infrared intensities and thermochemistry. Basis sets come from the basis_set_exchange package, the same source as the
   data inside mol.js. Starting geometries below are inputs (angstrom, deliberately a little wrong), not reference values.

   forces        PySCF analytic gradients (HF, DFT without grid response, MP2 with every electron correlated)
   geometry      PySCF with the geomeTRIC optimiser (pyberny if geomeTRIC is not installed), tight criteria
   frequencies   at PySCF's optimised geometry: analytic Hessian for Hartree-Fock; central differences of PySCF's analytic
                 gradients for DFT and MP2 (step 0.005 bohr); then pyscf.hessian.thermo.harmonic_analysis, average atomic masses
   intensities   central differences of PySCF's dipole moment (step 0.005 bohr) along PySCF's normal modes; converted with the
                 factor used by ASE (42.255 km/mol per (D/A)^2/amu, Porezag and Pederson, Phys. Rev. B 54, 7830 (1996))
   thermo        pyscf.hessian.thermo.thermo at 298.15 K and 101325 Pa

   Run: python3 tools/molopt-ref.py [case-filter]   -> writes tests/molopt-ref.json  (about 10 minutes)
   Needs: pip install pyscf geometric pyberny basis_set_exchange numpy networkx six
   (if the geometric wheel does not build: pip download --no-deps --no-binary :all: geometric, unpack it, and put the
   unpacked folder on PYTHONPATH; it is pure Python)"""
import json, os, sys, time
import numpy as np
import pyscf
from pyscf import gto, scf, dft, mp, symm
from pyscf.hessian import thermo
try:
    import geometric
    from pyscf.geomopt import geometric_solver
except ImportError:          # fall back to pyberny (it cannot converge the slightly non-planar formaldehyde start)
    geometric_solver = None
from pyscf.geomopt import berny_solver
from pyscf.data import nist
import basis_set_exchange as bse
import berny

HERE = os.path.dirname(os.path.abspath(__file__))
CART = {'sto-3g': False, '3-21g': True, '6-31g': True, '6-31g*': True, 'def2-svp': False}
XC = {'lda': 'slater,vwn5', 'pbe': 'pbe,pbe', 'b3lyp': 'b3lyp'}
H = 0.005

G = {  # name: (start geometry, charge, 2S)
 'H2O':   ('O 0 0 0.10; H 0 0.76 -0.48; H 0.05 -0.74 -0.50', 0, 0),
 'NH3':   ('N 0 0 0.10; H 0.95 0 -0.25; H -0.47 0.82 -0.28; H -0.47 -0.80 -0.30', 0, 0),
 'CH4':   ('C 0 0 0; H 0.65 0.62 0.63; H -0.62 -0.64 0.62; H -0.63 0.62 -0.65; H 0.62 -0.63 -0.62', 0, 0),
 'CO2':   ('C 0 0 0; O 0 0.03 1.20; O 0 0 -1.25', 0, 0),
 'HCN':   ('H 0 0.02 -1.05; C 0 0 0; N 0.02 0 1.20', 0, 0),
 'H2CO':  ('C 0 0 0; O 0 0.03 1.25; H 0 0.95 -0.55; H 0.05 -0.93 -0.60', 0, 0),
 'C2H4':  ('C 0 0 0.68; C 0 0 -0.66; H 0 0.93 1.25; H 0.03 -0.92 1.22; H 0 0.93 -1.22; H 0 -0.94 -1.24', 0, 0),
 'H2O2':  ('O 0 0.72 0; O 0 -0.72 0; H 0.80 0.90 0.30; H -0.70 -0.90 0.50', 0, 0),
 'HF':    ('H 0 0 0; F 0 0 0.95', 0, 0),
 'H2S':   ('S 0 0 0.10; H 0 0.97 -0.82; H 0.10 -0.95 -0.80', 0, 0),
 'CH3OH': ('C 0.05 0.66 0; O 0.05 -0.76 0; H 1.08 0.99 0; H -0.46 1.05 0.89; H -0.46 1.05 -0.89; H -0.80 -1.05 0.10', 0, 0),
 'LiH':   ('Li 0 0 0; H 0 0 1.55', 0, 0),
 'N2':    ('N 0 0 0; N 0 0 1.15', 0, 0),
 'OH':    ('O 0 0 0; H 0.1 0.2 0.95', 0, 1),
 'CH3':   ('C 0 0 0.05; H 0 1.08 0; H 0.93 -0.54 0; H -0.94 -0.52 0.03', 0, 1),
 'O2':    ('O 0 0 0; O 0 0 1.25', 0, 2),
 'H3O+':  ('O 0 0 0.10; H 0.95 0 -0.22; H -0.47 0.82 -0.25; H -0.47 -0.80 -0.27', 1, 0),
}
RUNS = [  # (molecule, method, basis)
 ('H2O', 'hf', 'sto-3g'), ('H2O', 'hf', '6-31g*'), ('H2O', 'b3lyp', '6-31g*'), ('H2O', 'mp2', '6-31g'),
 ('NH3', 'hf', '6-31g*'), ('NH3', 'pbe', '6-31g'),
 ('CH4', 'hf', 'sto-3g'), ('CO2', 'hf', '6-31g'), ('HCN', 'hf', '6-31g*'), ('H2CO', 'hf', '3-21g'), ('H2CO', 'b3lyp', '6-31g'),
 ('C2H4', 'hf', 'sto-3g'), ('H2O2', 'hf', '6-31g'), ('HF', 'hf', 'def2-svp'), ('HF', 'mp2', '6-31g*'), ('H2S', 'hf', '6-31g*'),
 ('CH3OH', 'hf', 'sto-3g'), ('LiH', 'hf', '6-31g'), ('N2', 'lda', '6-31g*'),
 ('OH', 'hf', '6-31g*'), ('OH', 'b3lyp', '6-31g'), ('CH3', 'hf', '6-31g'), ('O2', 'pbe', '6-31g'), ('H3O+', 'hf', '6-31g'),
]
# ideal shapes for the symmetry number (inputs; the number itself is PySCF's)
SYM = {
 'H2O': 'O 0 0 0.1173; H 0 0.7572 -0.4692; H 0 -0.7572 -0.4692',
 'NH3': 'N 0 0 0.1173; H 0 0.9377 -0.2737; H %.10f -0.46885 -0.2737; H %.10f -0.46885 -0.2737' % (0.9377 * np.sqrt(3) / 2, -0.9377 * np.sqrt(3) / 2),
 'CH4': 'C 0 0 0; H 0.629 0.629 0.629; H -0.629 -0.629 0.629; H -0.629 0.629 -0.629; H 0.629 -0.629 -0.629',
 'CO2': 'C 0 0 0; O 0 0 1.16; O 0 0 -1.16', 'HCN': 'H 0 0 -1.06; C 0 0 0; N 0 0 1.15', 'N2': 'N 0 0 0; N 0 0 1.1',
 'C2H4': 'C 0 0 0.6695; C 0 0 -0.6695; H 0 0.9289 1.2321; H 0 -0.9289 1.2321; H 0 0.9289 -1.2321; H 0 -0.9289 -1.2321',
 'H2O2': 'O 0 0.7 -0.05; O 0 -0.7 -0.05; H 0.75 0.9 0.4; H -0.75 -0.9 0.4',
 'C6H6': '; '.join('C %.8f %.8f 0; H %.8f %.8f 0' % (1.39*np.cos(k*np.pi/3), 1.39*np.sin(k*np.pi/3), 2.48*np.cos(k*np.pi/3), 2.48*np.sin(k*np.pi/3)) for k in range(6)),
 'C2H6': 'C 0 0 0.765; C 0 0 -0.765; H 1.02 0 1.16; H -0.51 0.8833459 1.16; H -0.51 -0.8833459 1.16; H -1.02 0 -1.16; H 0.51 0.8833459 -1.16; H 0.51 -0.8833459 -1.16',
 'CH3Cl': 'C 0 0 0; Cl 0 0 1.78; H 1.03 0 -0.35; H -0.515 0.8920062 -0.35; H -0.515 -0.8920062 -0.35',
 'BF3': 'B 0 0 0; F 1.31 0 0; F -0.655 1.1344933 0; F -0.655 -1.1344933 0',
 'SF6': 'S 0 0 0; F 1.56 0 0; F -1.56 0 0; F 0 1.56 0; F 0 -1.56 0; F 0 0 1.56; F 0 0 -1.56',
}

def basis_for(atoms, name):
    els = sorted({a.split()[0] for a in atoms.split(';')})
    return {e: gto.basis.parse(bse.get_basis(name, elements=[e], fmt='nwchem')) for e in els}

def make(mol, method, unres):
    if method in XC:
        mf = (dft.UKS if unres else dft.RKS)(mol, xc=XC[method]); mf.grids.level = 3
    else:
        mf = (scf.UHF if unres else scf.RHF)(mol)
    mf.conv_tol = 1e-10; mf.conv_tol_grad = 2e-6; mf.max_cycle = 500
    return mf

def energy_grad(mol, method, unres, dm=None):
    mf = make(mol, method, unres); mf.kernel(dm); assert mf.converged
    if method == 'mp2':
        p = (mp.UMP2 if unres else mp.MP2)(mf); p.conv_tol = 1e-11; p.kernel()
        g = p.nuc_grad_method().kernel(); e = p.e_tot
    else:
        g = mf.nuc_grad_method().kernel(); e = mf.e_tot
    return float(e), np.array(g), mf

def run(name, method, basis):
    atoms, charge, spin = G[name]; unres = spin != 0; t0 = time.time()
    mol = gto.M(atom=atoms, basis=basis_for(atoms, basis), cart=CART[basis], charge=charge, spin=spin, verbose=0, unit='Angstrom')
    Z = [int(z) for z in mol.atom_charges()]
    out = dict(mol=name, method=method, basis=basis, charge=charge, mult=spin + 1, nbf=int(mol.nao), Z=Z, grid=3 if method in XC else None,
               start=mol.atom_coords().tolist())
    e, g, mf = energy_grad(mol, method, unres)
    out['startE'] = e; out['startGrad'] = g.tolist()
    # optimised geometry
    if method == 'mp2':
        scanner = (mp.UMP2 if unres else mp.MP2)(make(mol, 'hf', unres)).nuc_grad_method().as_scanner()
    else:
        scanner = make(mol, method, unres).nuc_grad_method().as_scanner()
    if geometric_solver:
        ok, eq = geometric_solver.kernel(scanner, maxsteps=200, convergence_energy=1e-9, convergence_grms=3e-6, convergence_gmax=1e-5, convergence_drms=1e-4, convergence_dmax=2e-4)
        out['optimiser'] = 'geomeTRIC ' + geometric.__version__
    else:
        ok, eq = berny_solver.kernel(scanner, maxsteps=200, gradientmax=1e-5, gradientrms=5e-6, stepmax=2e-4, steprms=1e-4)
        out['optimiser'] = 'pyberny ' + getattr(berny, '__version__', '')
    assert ok, (name, method, basis)
    x = eq.atom_coords()
    e, g, mf = energy_grad(eq, method, unres)
    out['optE'] = e; out['opt'] = x.tolist(); out['optGmax'] = float(abs(g).max())
    out['dipole'] = float(np.linalg.norm(mf.dip_moment(verbose=0))) if method != 'mp2' else None
    # second derivatives at that geometry
    n = mol.natm
    if method in ('hf',) :
        hess = mf.Hessian().kernel(); out['hessian'] = 'analytic'
    else:
        hess = np.zeros((n, 3, n, 3)); dm = mf.make_rdm1()
        for a in range(n):
            for d in range(3):
                gs = []
                for s in (1, -1):
                    y = x.copy(); y[a, d] += s * H; m2 = eq.copy(); m2.set_geom_(y, unit='Bohr'); gs.append(energy_grad(m2, method, unres, dm)[1])
                hess[:, :, a, d] = (gs[0] - gs[1]) / (2 * H)
        hess = 0.5 * (hess + hess.transpose(2, 3, 0, 1)); hess = hess.transpose(0, 2, 1, 3); out['hessian'] = 'central differences of analytic gradients, step %g bohr' % H
    mass = eq.atom_mass_list(isotope_avg=True)
    ha = thermo.harmonic_analysis(eq, hess, imaginary_freq=False, mass=mass)
    freq = ha['freq_wavenumber']; out['freq'] = [float(f) for f in freq]; out['reducedMass'] = [float(v) for v in ha['reduced_mass']]
    out['masses'] = [float(v) for v in mass]
    # infrared intensities
    if method != 'mp2':
        dmu = np.zeros((3, n, 3)); dm = mf.make_rdm1()
        for a in range(n):
            for d in range(3):
                ds = []
                for s in (1, -1):
                    y = x.copy(); y[a, d] += s * H; m2 = eq.copy(); m2.set_geom_(y, unit='Bohr'); f2 = make(m2, method, unres); f2.kernel(dm); assert f2.converged
                    ds.append(f2.dip_moment(unit='Debye', verbose=0))
                dmu[:, a, d] = (ds[0] - ds[1]) / (2 * H * nist.BOHR)           # debye per angstrom
        modes = ha['norm_mode']                                                 # per mode: M^(-1/2) times the eigenvector of the mass-weighted Hessian
        inten = []
        for k in range(len(freq)):
            l = modes[k]                                                        # Cartesian displacement per unit of mass-weighted normal coordinate, 1/sqrt(amu)
            d = np.einsum('cad,ad->c', dmu, l)
            inten.append(float(42.255 * d.dot(d)))
        out['ir'] = inten
    else:
        out['ir'] = None
    th = thermo.thermo(mf if method != 'mp2' else type('M', (), dict(mol=eq, e_tot=e))(), ha['freq_au'], 298.15, 101325)
    out['thermo'] = dict(T=298.15, P=101325, sigma=float(th['sym_number'][0]), ZPE=float(th['ZPE'][0]), E0=float(th['E_0K'][0]), U=float(th['E_tot'][0]), H=float(th['H_tot'][0]), G=float(th['G_tot'][0]),
                         S=float(th['S_tot'][0]), Cv=float(th['Cv_tot'][0]), Strans=float(th['S_trans'][0]), Srot=float(th['S_rot'][0]), Svib=float(th['S_vib'][0]), Selec=float(th['S_elec'][0]),
                         rotGHz=[float(v) if np.isfinite(v) else None for v in np.atleast_1d(th['rot_const'][0])])
    out['seconds'] = time.time() - t0
    return out

flt = sys.argv[1] if len(sys.argv) > 1 else None        # 'all' recomputes everything, a filter recomputes matching cases, nothing resumes
path = os.path.join(HERE, '..', 'tests', 'molopt-ref.json')
key = lambda c: '%s/%s/%s' % (c['mol'], c['method'], c['basis'])
res = []
if flt != 'all' and os.path.exists(path): res = [c for c in json.load(open(path))['cases'] if not (flt and flt in key(c))]
sym = []
for k, a in SYM.items():
    m = gto.M(atom=a, basis='sto-3g', verbose=0, unit='Angstrom')
    sym.append(dict(mol=k, Z=[int(z) for z in m.atom_charges()], xyz=m.atom_coords().tolist(), group=symm.detect_symm(m._atom)[0], sigma=float(thermo.rotational_symmetry_number(m))))
order = {'%s/%s/%s' % r: i for i, r in enumerate(RUNS)}
def save():
    res.sort(key=lambda c: order[key(c)])
    json.dump(dict(generator='tools/molopt-ref.py', pyscf=pyscf.__version__, optimiser=('geomeTRIC ' + geometric.__version__) if geometric_solver else 'pyberny', basis_set_exchange=bse.__version__,
                   units='hartree, bohr, cm-1, km/mol, debye; entropies hartree per kelvin', fdStep=H, cases=res, symmetry=sym), open(path, 'w'), separators=(',', ':'))
have = {key(c) for c in res}
for r in RUNS:
    if '%s/%s/%s' % r in have: continue
    o = run(*r); res.append(o); save()
    print('%-6s %-6s %-9s E=%.8f  freq %s  (%.0f s)' % (o['mol'], o['method'], o['basis'], o['optE'], ' '.join('%.1f' % f for f in o['freq'][:6]), o['seconds']), flush=True)
save()
print('wrote %d cases' % len(res))
