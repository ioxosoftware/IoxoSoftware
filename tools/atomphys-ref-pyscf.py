#!/usr/bin/env python3
"""Reference values for the radial atom solver (solver.js), from PySCF.

Spherically averaged Kohn-Sham atoms in a large uncontracted even-tempered Gaussian basis:
  LDA  = Slater exchange + VWN5 correlation (libxc lda_x + lda_c_vwn), spin-restricted
  LSDA = the same functional, spin-polarised, Hund's-rule shell occupations
  with the non-relativistic Hamiltonian; for a few closed-shell atoms also with the spin-free one-electron X2C
  Hamiltonian and with the four-component Dirac-Kohn-Sham equation (to show what "scalar-relativistic" leaves out).
Also writes point values of the libxc VWN5 and PW92 functionals, used to check the solver's own
implementation of the published parametrisations.

    pip install pyscf
    python3 tools/atomphys-ref-pyscf.py            # writes tests/atomphys-ref-pyscf.json
    python3 tools/atomphys-ref-pyscf.py Ne Xe      # only these species, merged into the file

Occupations are the page's ground configurations (Madelung order with the usual exceptions), the same
table the solver exports as groundConfig(Z,q); they are passed in explicitly so both codes solve the
same state.  Nothing here is typed in from memory: every number in the JSON is computed by PySCF/libxc.
"""
import sys, json, os, time
import numpy as np
from pyscf import gto, dft, lib
from pyscf.dft import uks, libxc

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tests', 'atomphys-ref-pyscf.json')
LET = 'spdf'
MADELUNG = [(1,0),(2,0),(2,1),(3,0),(3,1),(4,0),(3,2),(4,1),(5,0),(4,2),(5,1),(6,0),(4,3),(5,2),(6,1),(7,0),(5,3),(6,2),(7,1)]
EXC = {24:{"3d":5,"4s":1},29:{"3d":10,"4s":1},41:{"4d":4,"5s":1},42:{"4d":5,"5s":1},44:{"4d":7,"5s":1},45:{"4d":8,"5s":1},46:{"4d":10,"5s":0},47:{"4d":10,"5s":1},57:{"4f":0,"5d":1},58:{"4f":1,"5d":1},64:{"4f":7,"5d":1},78:{"5d":9,"6s":1},79:{"5d":10,"6s":1},89:{"5f":0,"6d":1},90:{"5f":0,"6d":2},91:{"5f":2,"6d":1},92:{"5f":3,"6d":1},93:{"5f":4,"6d":1},96:{"5f":7,"6d":1},103:{"6d":0,"7p":1}}

def neutral_config(ne):
    c = {}; left = ne
    for n, l in MADELUNG:
        if left <= 0: break
        k = min(left, 2*(2*l+1)); c[(n, l)] = k; left -= k
    for key, v in EXC.get(ne, {}).items(): c[(int(key[0]), LET.index(key[1]))] = v
    return c

def config_for(Z, q):
    """Same rule as the page: anions and neutrals take the configuration of the neutral atom with that many
    electrons; cations lose electrons from the highest n, then the highest l."""
    if q <= 0: c = neutral_config(Z - q)
    else:
        c = neutral_config(Z)
        for _ in range(q):
            k = max((k for k in c if c[k] > 0), key=lambda k: (k[0], k[1])); c[k] -= 1
    return sorted([(n, l, f) for (n, l), f in c.items() if f > 0])

def even_tempered(lmax, Z, diffuse):
    """Even-tempered primitives, ratio 1.7.  The tight end scales with Z^2 so the point-nucleus cusp (and the
    weak relativistic singularity) is resolved; the range per l was widened until energies stopped moving."""
    hi = [3e4*Z*Z + 1e6, 300.*Z*Z + 1e4, 20.*Z*Z + 1e3, 3.*Z*Z + 300.]
    lo = [0.012, 0.012, 0.03, 0.08]
    if diffuse: lo = [0.004, 0.004, 0.02, 0.08]
    bas = []
    for l in range(lmax + 1):
        n = int(np.ceil(np.log(hi[l]/lo[l])/np.log(1.7))) + 1
        for k in range(n): bas.append([l, [lo[l]*1.7**k, 1.0]])
    return bas

class SphUKS(uks.UKS):
    """Spin-unrestricted Kohn-Sham for one atom with fixed shell occupations spread evenly over m,
    so the density of each spin is spherical (the model the radial solver uses)."""
    occ_lns = None   # {l: [ [f_up per radial index], [f_dn ...] ]}
    def _ao_l(self):
        mol = self.mol; ang = np.zeros(mol.nao, dtype=int); loc = mol.ao_loc_nr()
        for i in range(mol.nbas): ang[loc[i]:loc[i+1]] = mol.bas_angular(i)
        return ang
    def _eigh(self, h, s):
        # canonical orthogonalisation: drop near-dependent combinations of the even-tempered primitives
        d = 1/np.sqrt(np.diag(s)); w, v = np.linalg.eigh(s*d[:, None]*d[None, :])
        x = (v[:, w > 1e-10]/np.sqrt(w[w > 1e-10]))*d[:, None]
        e, c = np.linalg.eigh(x.T @ h @ x); c = x @ c
        pad = h.shape[0] - len(e)   # keep array shapes: dropped levels are parked far above everything
        if pad: e = np.hstack([e, np.full(pad, 1e9)]); c = np.hstack([c, np.zeros((h.shape[0], pad))])
        return e, c
    def eig(self, f, s, overwrite=False, x=None):
        ang = self._ao_l(); nao = self.mol.nao; E = []; C = []
        for sp in range(2):
            es = []; cs = []
            for l in range(4):
                idx = np.where(ang == l)[0]
                if len(idx) == 0: continue
                d = 2*l + 1; nsh = len(idx)//d
                fl = np.einsum('piqi->pq', f[sp][idx[:, None], idx].reshape(nsh, d, nsh, d))/d
                sl = np.einsum('piqi->pq', s[idx[:, None], idx].reshape(nsh, d, nsh, d))/d
                e, c = self._eigh(fl, sl)
                es.append(np.repeat(e, d)); mo = np.zeros((nao, nsh, d))
                for i in range(d): mo[idx[i::d], :, i] = c
                cs.append(mo.reshape(nao, nsh*d))
            E.append(np.hstack(es)); C.append(np.hstack(cs))
        return np.array(E), np.array(C)
    def get_occ(self, mo_energy=None, mo_coeff=None):
        ang = self._ao_l(); occ = []
        for sp in range(2):
            o = []
            for l in range(4):
                d = 2*l + 1; nsh = int((ang == l).sum())//d
                if nsh == 0: continue
                ol = np.zeros(nsh); fs = self.occ_lns.get(l, [[], []])[sp]; ol[:len(fs)] = np.array(fs)/d
                o.append(np.repeat(ol, d))
            occ.append(np.hstack(o))
        return np.array(occ)
    def get_grad(self, mo_coeff, mo_occ, fock=None): return np.zeros(1)

def run_atom(sym, q, spin, rel, basis=None, diffuse=False):
    Z = gto.charge(sym); cfg = config_for(Z, q); lmax = max(l for _, l, _ in cfg)
    mol = gto.M(atom=sym + ' 0 0 0', basis=basis or {sym: even_tempered(lmax, Z, diffuse)}, charge=q, spin=(Z - q) % 2, verbose=0, cart=False)
    occ = {}
    for n, l, f in cfg:
        occ.setdefault(l, [[], []])
        up = min(f, 2*l + 1) if spin else f/2.0
        occ[l][0].append(up); occ[l][1].append(f - up)
    mf = SphUKS(mol); mf.xc = 'lda,vwn5'; mf.occ_lns = occ
    mf.grids.atom_grid = (400, 50); mf.grids.prune = None; mf.grids.radi_method = dft.radi.treutler
    mf.init_guess = '1e' if Z > 96 else 'atom'
    mf.conv_tol = 1e-10; mf.max_cycle = 150; mf.diis_space = 12
    mf.direct_scf_tol = 1e-14
    if rel: mf = mf.sfx2c1e()
    e = mf.kernel()
    ang = mf._ao_l() if hasattr(mf, '_ao_l') else SphUKS._ao_l(mf)
    orbs = []
    for sp in range(2):
        # mo arrays are ordered l-block by l-block, each radial level repeated 2l+1 times
        pos = 0
        for l in range(4):
            d = 2*l + 1; nsh = int((ang == l).sum())//d
            if nsh == 0: continue
            nlev = len(mf.mo_energy[sp])  # may be reduced by linear-dependence removal
            fs = occ.get(l, [[], []])[sp]
            for k, f in enumerate(fs):
                orbs.append({'n': k + l + 1, 'l': l, 's': sp, 'occ': f, 'E': float(mf.mo_energy[sp][pos + k*d])})
            pos += nsh*d
    return {'Z': Z, 'q': q, 'spin': bool(spin), 'rel': 'sfx2c1e' if rel else 'none', 'Etot': float(e), 'converged': bool(mf.converged),
            'nao': int(mol.nao), 'orbs': orbs}

def xc_points():
    """exc (per electron) and the two spin potentials of libxc's LDA exchange, VWN5 and PW92 correlation."""
    pts = []
    for rs in [0.01, 0.05, 0.2, 0.5, 1, 2, 5, 10, 50, 200]:
        for zeta in [0.0, 0.2, 0.5, 0.9, 1.0]:
            n = 3/(4*np.pi*rs**3); rho = np.array([[n*(1 + zeta)/2], [n*(1 - zeta)/2]])
            row = {'rs': rs, 'zeta': zeta}
            for name, code in [('x', 'lda_x,'), ('vwn', ',lda_c_vwn'), ('pw92', ',lda_c_pw')]:
                exc, vxc = libxc.eval_xc(code, (rho[0], rho[1]), spin=1, deriv=1)[:2]
                row[name] = [float(exc[0]), float(vxc[0][0, 0]), float(vxc[0][0, 1])]
            pts.append(row)
    return pts

def std_basis(name, sym, lmax):
    """a published basis set, uncontracted, keeping only the angular momenta the spherical atom occupies"""
    return {sym: [b for b in gto.uncontract(gto.load(name, sym)) if b[0] <= lmax]}

def dirac_shift(sym):
    """Total-energy and orbital-energy shifts from the four-component Dirac-Kohn-Sham equation (Coulomb interaction,
    same LDA) relative to the non-relativistic result in the same uncontracted basis.  Closed-shell atoms only.
    This is the equation the scalar-relativistic one approximates; p levels are returned as the j-average."""
    Z = gto.charge(sym); cfg = config_for(Z, 0); lmax = max(l for _, l, _ in cfg)
    mol = gto.M(atom=sym + ' 0 0 0', basis=std_basis('cc-pvtz', sym, max(lmax, 1)), verbose=0)   # p functions are needed even for He and Be: the small component of an s level is p-like
    nr = dft.RKS(mol); nr.xc = 'lda,vwn5'; nr.grids.atom_grid = (200, 50); nr.grids.prune = None; nr.conv_tol = 1e-10; e0 = nr.kernel()
    dk = dft.DKS(mol); dk.xc = 'lda,vwn5'; dk.grids.atom_grid = (200, 50); dk.grids.prune = None; dk.conv_tol = 1e-10; e1 = dk.kernel()
    n2 = mol.nao_2c(); pos = np.array(dk.mo_energy[n2:]); occ_nr = np.array(nr.mo_energy)
    levels = []; i = 0; j = 0
    for n, l, f in sorted(cfg, key=lambda c: nr_level(nr, mol, c)):
        d = 2*l + 1; e_nr = float(np.mean(occ_nr[i:i + d])); e_d = float(np.mean(pos[j:j + 2*d])); i += d; j += 2*d
        levels.append({'n': n, 'l': l, 'E_nr': e_nr, 'E_dirac_javerage': e_d})
    return {'Z': Z, 'basis': 'cc-pVTZ uncontracted', 'Etot_nr': float(e0), 'Etot_dirac': float(e1), 'converged': bool(nr.converged and dk.converged), 'levels': levels}

def nr_level(nr, mol, c):
    # order of the occupied shells by non-relativistic energy: for He..Ar this is simply 1s,2s,2p,3s,3p
    return (c[0] + c[1], c[0])

LIGHT = [('He',0),('Li',0),('Be',0),('C',0),('N',0),('N',1),('O',0),('O',1),('F',0),('Ne',0),('Na',0),('Na',1),('Si',0),('P',0),('Cl',0),('Ar',0),
         ('Fe',0),('Cu',0),('Zn',0),('Kr',0),('Ag',0),('Xe',0)]
HEAVY = [('Cs',0,(0,)),('Au',0,(0,1)),('Hg',0,(0,)),('Rn',0,(0,)),('U',0,(0,))]     # minutes each: restricted, plus LSDA for gold
X2C = ['He','Be','Ne','Ar','Kr','Xe']
DIRAC = ['He','Ne']     # (PySCF's Dirac-Kohn-Sham did not converge for Be or Ar in this basis here, so they are left out)
ANIONS = [('H',-1),('O',-1),('F',-1),('S',-1),('Cl',-1),('Br',-1)]

if __name__ == '__main__':
    lib.num_threads(4)
    data = json.load(open(OUT)) if os.path.exists(OUT) else {}
    data['about'] = 'PySCF %s reference for solver.js; generated by tools/atomphys-ref-pyscf.py; hartree' % __import__('pyscf').__version__
    data['xc_points'] = xc_points()
    for k in ('atoms', 'x2c', 'dirac', 'anions'): data.setdefault(k, {})
    want = sys.argv[1:]
    def save(): json.dump(data, open(OUT, 'w'), indent=0)
    def do(group, key, fn):
        t = time.time()
        try: data[group][key] = fn()
        except Exception as ex: print(key, 'failed:', repr(ex), flush=True); return
        d = data[group][key]; print(group, key, d.get('Etot', d.get('Etot_dirac')), d.get('converged'), '%.0fs' % (time.time() - t), flush=True); save()
    for sym, q in LIGHT:
        if want and sym not in want: continue
        for spin in (0, 1): do('atoms', '%s_%d_%s_nr' % (sym, q, 'lsda' if spin else 'lda'), lambda: run_atom(sym, q, spin, 0))
    for sym in DIRAC:
        if want and sym not in want: continue
        do('dirac', sym, lambda: dirac_shift(sym))
    for sym in X2C:
        if want and sym not in want: continue
        do('x2c', '%s_0_lda_x2c' % sym, lambda: run_atom(sym, 0, 0, 1))
    # negative ions: in LDA the outer level is not truly bound; a finite basis holds it, and the answer depends on the basis
    for sym, q in ANIONS:
        if want and sym not in want: continue
        Z = gto.charge(sym); lmax = max(l for _, l, _ in config_for(Z, q))
        for spin in (0, 1):
            tags = [('aug5z', {'basis': std_basis('aug-cc-pv5z', sym, lmax)})]
            if sym == 'F': tags += [('augtz', {'basis': std_basis('aug-cc-pvtz', sym, lmax)}), ('et', {}), ('etdiffuse', {'diffuse': True})]
            for tag, kw in tags:
                do('anions', '%s_%d_%s_%s' % (sym, q, 'lsda' if spin else 'lda', tag), lambda: run_atom(sym, q, spin, 0, **kw))
            do('anions', '%s_0_%s_aug5z' % (sym, 'lsda' if spin else 'lda'), lambda: run_atom(sym, 0, spin, 0, basis=std_basis('aug-cc-pv5z', sym, max(l for _, l, _ in config_for(Z, 0)))))
    for sym, q, spins in HEAVY:
        if want and sym not in want: continue
        for spin in spins: do('atoms', '%s_%d_%s_nr' % (sym, q, 'lsda' if spin else 'lda'), lambda: run_atom(sym, q, spin, 0))
