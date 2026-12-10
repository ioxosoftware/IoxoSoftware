#!/usr/bin/env python3
"""Reference generator for ff.js / md.js (label: forcefield).

What it does
  1. PARAMETERS.  Reads every published parameter set from files shipped inside pip packages
     (lammps 2025.7.22: share/lammps/potentials;  moltemplate 2.23: force_fields) and writes them
     into the data block of ff.js (between the FFDATA markers).  Nothing is typed in by hand.
  2. REFERENCE VALUES.  Runs LAMMPS on test configurations and writes energies, forces, lattice
     constants and cohesive energies to tests/forcefield-ref.json, which tests/forcefield-*.js compare with.

Reproduce:
  pip install lammps mpich moltemplate ase numpy scipy
  LD_LIBRARY_PATH=/usr/local/lib python3 tools/forcefield-ref.py            # both steps
  LD_LIBRARY_PATH=/usr/local/lib python3 tools/forcefield-ref.py params     # step 1 only
(the lammps wheel needs libmpi.so.12, which the mpich wheel installs under <prefix>/lib)
"""
import sys, os, re, json, base64, math
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import lammps, moltemplate, ase.units as U
from ase.data import atomic_numbers, atomic_masses
POT = os.path.join(os.path.dirname(lammps.__file__), 'share', 'lammps', 'potentials')
MT = os.path.join(os.path.dirname(moltemplate.__file__), 'force_fields')
KCAL = U.kcal / U.mol            # eV per kcal/mol (ASE units, CODATA 2014)


def lmp_new(units='metal'):
    L = lammps.lammps(cmdargs=['-screen', 'none', '-log', 'none', '-nocite'])
    L.command('units ' + units)
    return L

# ----------------------------------------------------------------------------- parameters
def read_opls():
    """Lennard-Jones sigma/epsilon and charges of the noble gases and simple ions from the OPLS-AA 2008 file."""
    txt = open(os.path.join(MT, 'oplsaa2008.lt')).read()
    want = {'Helium Atom': 'He', 'Neon Atom': 'Ne', 'Argon Atom': 'Ar', 'Krypton Atom': 'Kr', 'Xenon Atom': 'Xe',
            'Fluoride Ion F-': 'F', 'Chloride Ion Cl-': 'Cl', 'Bromide Ion Br-': 'Br', 'Iodide Ion I-': 'I',
            'Lithium Ion Li+': 'Li', 'Sodium Ion Na+': 'Na', 'Potassium Ion K+': 'K', 'Rubidium Ion Rb+': 'Rb', 'Cesium Ion Cs+': 'Cs'}
    out = {}
    for m in re.finditer(r'set type @atom:(\d+) charge (\S+)\s+# "([^"]+)"', txt):
        t, q, desc = m.group(1), float(m.group(2)), m.group(3)
        if desc in want:
            pc = re.search(r'pair_coeff @atom:%s_\S+ @atom:%s_\S+\s+(\S+)\s+(\S+)' % (t, t), txt)
            out[want[desc]] = {'type': int(t), 'q': q, 'eps_kcal': float(pc.group(1)), 'sigma': float(pc.group(2)), 'desc': desc}
    assert len(out) == len(want), out.keys()
    return out


def read_sw(path, name):
    toks = []
    for line in open(path):
        line = line.split('#')[0].split()
        toks += line
    i = toks.index(name)
    v = [float(x) for x in toks[i + 3:i + 14]]
    keys = ['epsilon', 'sigma', 'a', 'lambda', 'gamma', 'costheta0', 'A', 'B', 'p', 'q', 'tol']
    return dict(zip(keys, v))


def read_mw():
    txt = open(os.path.join(MT, 'watmw.lt')).read()
    m = re.search(r'^\s*mW mW mW (.*)$', txt, re.M)
    v = [float(x) for x in m.group(1).split()]
    keys = ['epsilon', 'sigma', 'a', 'lambda', 'gamma', 'costheta0', 'A', 'B', 'p', 'q', 'tol']
    d = dict(zip(keys, v))
    d['epsilon_kcal'] = d.pop('epsilon')
    return d, m.group(0).strip()


TERSOFF_FILES = {'SiC_1989': 'SiC_1989.tersoff', 'Si_1988': 'Si.tersoff', 'Ge_1989': 'SiCGe.tersoff'}
# What ff.js cites for each set must be what the shipped file itself cites in the CITATION field of its first line.
# (LAMMPS also ships potentials/Ge.tersoff: that file is NOT Tersoff's germanium but a 2017 re-fit for germanene by
#  Mahdizadeh and Akhlamadi. Tersoff's own 1989 germanium is the "Ge Ge Ge" entry of SiCGe.tersoff, which is read here.)
TERSOFF_CITES = {'SiC_1989': ['Tersoff', '39', '5566', '1989'], 'Si_1988': ['Tersoff', '37', '6991', '1988'], 'Ge_1989': ['Tersoff', '39', '5566', '1989']}


def file_citation(fname):
    """The CITATION field of a LAMMPS potential file header (first line)."""
    head = open(os.path.join(POT, fname)).readline()
    m = re.search(r'CITATION:\s*(.*)$', head)
    return m.group(1).strip() if m else ''


def check_citations():
    """Fail if a shipped file's own CITATION does not name the paper ff.js gives for the set read from it."""
    out = {}
    for key, fname in TERSOFF_FILES.items():
        c = file_citation(fname); out[key] = {'file': fname, 'citation': c}
        missing = [w for w in TERSOFF_CITES[key] if w not in c]
        assert not missing, 'citation check failed for %s: file %s cites "%s", expected to find %s' % (key, fname, c, TERSOFF_CITES[key])
    for fname, words in [('Si.sw', ['Stillinger', 'Weber', '5262']), ('Fe_mm.eam.fs', ['Mendelev'])]:
        txt = ''.join(open(os.path.join(POT, fname)).readlines()[:4])
        missing = [w for w in words if w not in txt]
        assert not missing, 'citation check failed: the header of %s does not contain %s' % (fname, missing)
        out[fname] = {'file': fname, 'citation': re.sub(r'\s+', ' ', txt.strip())[:300]}
    return out


def read_tersoff(fname, elems):
    toks = []
    for line in open(os.path.join(POT, fname)):
        toks += line.split('#')[0].split()
    ent = {}
    for i in range(0, len(toks), 17):
        e = toks[i:i + 3]
        if all(x in elems for x in e):
            ent[' '.join(e)] = [float(x) for x in toks[i + 3:i + 17]]
    assert len(ent) == len(elems) ** 3, (fname, ent.keys())
    return ent


def read_funcfl(fname):
    f = open(os.path.join(POT, fname))
    head = f.readline().strip()
    l2 = f.readline().split()
    l3 = f.readline().split()
    vals = np.array(f.read().split(), dtype=float)
    nrho, drho, nr, dr, cut = int(l3[0]), float(l3[1]), int(l3[2]), float(l3[3]), float(l3[4])
    assert len(vals) == nrho + 2 * nr
    return {'Z': int(l2[0]), 'mass': float(l2[1]), 'a0': float(l2[2]), 'lattice': l2[3].lower(), 'nrho': nrho, 'drho': drho, 'nr': nr, 'dr': dr, 'cut': cut,
            'frho': vals[:nrho], 'zr': vals[nrho:nrho + nr], 'rhor': vals[nrho + nr:], 'header': head}


def b64(a, dtype='<f4'):
    return base64.b64encode(np.asarray(a, dtype=dtype).tobytes()).decode()


def read_setfl_fs(fname):
    """One-element eam/fs (Finnis-Sinclair setfl) file."""
    f = open(os.path.join(POT, fname))
    head = [f.readline().strip() for _ in range(3)]
    l4 = f.readline().split(); assert l4[0] == '1'
    l5 = f.readline().split()
    nrho, drho, nr, dr, cut = int(l5[0]), float(l5[1]), int(l5[2]), float(l5[3]), float(l5[4])
    l6 = f.readline().split()
    vals = np.array(f.read().split(), dtype=float)
    assert len(vals) == nrho + 2 * nr
    return {'el': l4[1], 'Z': int(l6[0]), 'mass': float(l6[1]), 'a0': float(l6[2]), 'lattice': l6[3].lower(), 'nrho': nrho, 'drho': drho, 'nr': nr, 'dr': dr, 'cut': cut,
            'frho': vals[:nrho], 'rhor': vals[nrho:nrho + nr], 'rphi': vals[nrho + nr:], 'header': head[0]}


def collect_params():
    L = lmp_new('metal'); qqr2e = L.extract_global('qqr2e'); L.close()
    opls = read_opls()
    mw, mwline = read_mw()
    D = {
        'const': {'kcalmol_eV': KCAL, 'bohr_A': U.Bohr, 'hartree_eV': U.Hartree, 'amu_me': U._amu / U._me, 'kB_eV': U.kB,
                  'fs_per_tu': 1.0 / (U.fs), 'qqr2e': qqr2e,
                  'source': 'ase.units (CODATA 2014); qqr2e = e^2/(4 pi eps0) in eV*A as used by LAMMPS metal units; fs_per_tu = femtoseconds in one internal time unit A*sqrt(amu/eV)'},
        'lj': {k: [v['eps_kcal'], v['sigma']] for k, v in opls.items() if v['q'] == 0},
        'ion': {k: [v['eps_kcal'], v['sigma'], v['q']] for k, v in opls.items() if v['q'] != 0},
        'opls_types': {k: v['type'] for k, v in opls.items()},
        'sw': {'Si': read_sw(os.path.join(POT, 'Si.sw'), 'Si'), 'mW': mw},
        'tersoff': {'SiC_1989': read_tersoff(TERSOFF_FILES['SiC_1989'], ['C', 'Si']), 'Si_1988': read_tersoff(TERSOFF_FILES['Si_1988'], ['Si']), 'Ge_1989': read_tersoff(TERSOFF_FILES['Ge_1989'], ['Ge'])},
        'file_citations': check_citations(),
        'eam': {}, 'eamfs': {},
        'mass': {},
    }
    for el, fn in [('Cu', 'Cu_u3.eam'), ('Ag', 'Ag_u3.eam'), ('Au', 'Au_u3.eam'), ('Ni', 'Ni_u3.eam'), ('Pd', 'Pd_u3.eam'), ('Pt', 'Pt_u3.eam'), ('Al', 'Al_jnp.eam')]:
        t = read_funcfl(fn)
        D['eam'][el] = {'file': fn, 'Z': t['Z'], 'mass': t['mass'], 'a0': t['a0'], 'nrho': t['nrho'], 'drho': t['drho'], 'nr': t['nr'], 'dr': t['dr'], 'cut': t['cut'],
                        'frho': b64(t['frho'], '<f8'), 'zr': b64(t['zr'], '<f8'), 'rhor': b64(t['rhor'], '<f8')}
    # Fe (Mendelev 2003): the shipped table has 10,000 points per function; every STRIDE-th point is kept (see the test for the measured effect)
    STRIDE = 10
    t = read_setfl_fs('Fe_mm.eam.fs')
    D['eamfs']['Fe'] = {'file': 'Fe_mm.eam.fs', 'stride': STRIDE, 'Z': t['Z'], 'mass': t['mass'], 'a0': t['a0'], 'nrho': len(t['frho'][::STRIDE]), 'drho': t['drho'] * STRIDE,
                        'nr': len(t['rhor'][::STRIDE]), 'dr': t['dr'] * STRIDE, 'cut': t['cut'],
                        'frho': b64(t['frho'][::STRIDE], '<f8'), 'rhor': b64(t['rhor'][::STRIDE], '<f8'), 'rphi': b64(t['rphi'][::STRIDE], '<f8')}
    for el in ['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Li', 'Na', 'K', 'Rb', 'Cs', 'F', 'Cl', 'Br', 'I', 'C', 'Si', 'Ge', 'O', 'H', 'Fe']:
        D['mass'][el] = float(atomic_masses[atomic_numbers[el]])
    D['mass']['mW'] = 18.02          # moltemplate watmw.lt
    D['mwline'] = mwline
    return D


def write_params(D):
    path = os.path.join(ROOT, 'ff.js')
    src = open(path).read()
    a, b = src.index('/*FFDATA-BEGIN*/'), src.index('/*FFDATA-END*/')
    Dj = {k: v for k, v in D.items() if k not in ('mwline',)}
    blob = '/*FFDATA-BEGIN*/\n  /* written by tools/forcefield-ref.py from files shipped in lammps 2025.7.22 and moltemplate 2.23.0; do not edit by hand */\n  const DATA=' + json.dumps(Dj, separators=(',', ':')) + ';\n  '
    open(path, 'w').write(src[:a] + blob + src[b:])
    print('ff.js data block written:', len(blob), 'bytes')

# ----------------------------------------------------------------------------- structures
rng = np.random.default_rng(20261210)


def lattice(kind, a, rep, c=None):
    """orthorhombic cells only. returns (fractional basis with species slot, cell lengths)"""
    if kind == 'fcc': b = [(0, 0, 0, 0), (.5, .5, 0, 0), (.5, 0, .5, 0), (0, .5, .5, 0)]; cell = [a, a, a]
    elif kind == 'bcc': b = [(0, 0, 0, 0), (.5, .5, .5, 0)]; cell = [a, a, a]
    elif kind == 'diamond': b = [(x + d, y + d, z + d, 0) for d in (0, .25) for (x, y, z) in [(0, 0, 0), (.5, .5, 0), (.5, 0, .5), (0, .5, .5)]]; cell = [a, a, a]
    elif kind == 'zincblende': b = [(x + d, y + d, z + d, 0 if d == 0 else 1) for d in (0, .25) for (x, y, z) in [(0, 0, 0), (.5, .5, 0), (.5, 0, .5), (0, .5, .5)]]; cell = [a, a, a]
    elif kind == 'rocksalt': b = [(x, y, z, 0) for (x, y, z) in [(0, 0, 0), (.5, .5, 0), (.5, 0, .5), (0, .5, .5)]] + [(x, y, z, 1) for (x, y, z) in [(.5, 0, 0), (0, .5, 0), (0, 0, .5), (.5, .5, .5)]]; cell = [a, a, a]
    elif kind == 'graphene':   # a = C-C bond length; rectangular 4-atom cell in the xy plane, c = box height
        b = [(0, 0, .5, 0), (1 / 3, 0, .5, 0), (.5, .5, .5, 0), (5 / 6, .5, .5, 0)]; cell = [3 * a, math.sqrt(3) * a, c or 20.0]
    else: raise ValueError(kind)
    pos, sp = [], []
    for i in range(rep[0]):
        for j in range(rep[1]):
            for k in range(rep[2]):
                for (x, y, z, s) in b:
                    pos.append([(i + x) * cell[0], (j + y) * cell[1], (k + z) * cell[2]]); sp.append(s)
    return np.array(pos), np.array(sp), [cell[0] * rep[0], cell[1] * rep[1], cell[2] * rep[2]]


def setup_pot(L, pot, elems, P):
    """LAMMPS commands for one of the ff.js potentials. elems = ordered element list (LAMMPS types 1..n)."""
    n = len(elems)
    if pot['kind'] == 'lj':
        rcs = pot.get('rcSigma', 2.5); taper = pot.get('trunc', 'taper') == 'taper'; t0 = pot.get('taperFrom', 0.9)
        L.command('pair_style lj/mdf 9.0 10.0' if taper else 'pair_style lj/smooth/linear 10.0')
        for i in range(n):
            for j in range(i, n):
                ei, si = P['lj'][elems[i]]; ej, sj = P['lj'][elems[j]]
                eps, sig = math.sqrt(ei * ej) * KCAL, math.sqrt(si * sj)
                if taper: L.command('pair_coeff %d %d %.16g %.16g %.16g %.16g' % (i + 1, j + 1, eps, sig, t0 * rcs * sig, rcs * sig))
                else: L.command('pair_coeff %d %d %.16g %.16g %.16g' % (i + 1, j + 1, eps, sig, rcs * sig))
    elif pot['kind'] == 'ljplain':          # same parameters, plain long cutoff: shows what the shifted-force truncation costs
        L.command('pair_style lj/cut %.16g' % pot['rc'])
        for i in range(n):
            for j in range(i, n):
                ei, si = P['lj'][elems[i]]; ej, sj = P['lj'][elems[j]]
                L.command('pair_coeff %d %d %.16g %.16g' % (i + 1, j + 1, math.sqrt(ei * ej) * KCAL, math.sqrt(si * sj)))
    elif pot['kind'] == 'ion':
        rc, al = pot.get('rc', 12.0), pot.get('alpha', 0.2); t0 = pot.get('taperFrom', 0.9)
        L.command('pair_style hybrid/overlay lj/mdf %.16g %.16g coul/dsf %.16g %.16g' % (t0 * rc, rc, al, rc))
        for i in range(n):
            for j in range(i, n):
                ei, si, _ = P['ion'][elems[i]]; ej, sj, _ = P['ion'][elems[j]]
                L.command('pair_coeff %d %d lj/mdf %.16g %.16g %.16g %.16g' % (i + 1, j + 1, math.sqrt(ei * ej) * KCAL, math.sqrt(si * sj), t0 * rc, rc))
        L.command('pair_coeff * * coul/dsf')
    elif pot['kind'] == 'ionewald':
        rc = pot.get('rc', 12.0)
        L.command('pair_style lj/cut/coul/long %.16g %.16g' % (pot.get('rclj', 20.0), rc))
        for i in range(n):
            for j in range(i, n):
                ei, si, _ = P['ion'][elems[i]]; ej, sj, _ = P['ion'][elems[j]]
                L.command('pair_coeff %d %d %.16g %.16g' % (i + 1, j + 1, math.sqrt(ei * ej) * KCAL, math.sqrt(si * sj)))
        L.command('kspace_style ewald 1e-9')
    elif pot['kind'] == 'coulewald':
        L.command('pair_style coul/long %.16g' % pot.get('rc', 12.0)); L.command('pair_coeff * *'); L.command('kspace_style ewald 1e-10')
    elif pot['kind'] == 'couldsf':
        L.command('pair_style coul/dsf %.16g %.16g' % (pot['alpha'], pot['rc'])); L.command('pair_coeff * *')
    elif pot['kind'] == 'bmh':
        rc, al = pot.get('rc', 12.0), pot.get('alpha', 0.2)
        L.command('pair_style born/coul/dsf %.16g %.16g' % (al, rc))
        for i in range(n):
            for j in range(i, n):
                A, rho, sig, C, Dd = pot['pairs'][elems[i] + '-' + elems[j]] if elems[i] + '-' + elems[j] in pot['pairs'] else pot['pairs'][elems[j] + '-' + elems[i]]
                L.command('pair_coeff %d %d %.16g %.16g %.16g %.16g %.16g' % (i + 1, j + 1, A, rho, sig, C, Dd))
    elif pot['kind'] == 'sw':
        if pot['set'] == 'Si':
            L.command('pair_style sw'); L.command('pair_coeff * * %s Si' % os.path.join(POT, 'Si.sw'))
        else:
            import tempfile; fn = os.path.join(tempfile.gettempdir(), 'forcefield_mw.sw'); open(fn, 'w').write(P['mwline'] + '\n')
            L.command('pair_style sw'); L.command('pair_coeff * * %s mW' % fn)
    elif pot['kind'] == 'tersoff':
        fn = TERSOFF_FILES[pot['set']]
        L.command('pair_style tersoff'); L.command('pair_coeff * * %s %s' % (os.path.join(POT, fn), ' '.join(elems)))
    elif pot['kind'] == 'eam':
        L.command('pair_style eam')
        for i, e in enumerate(elems): L.command('pair_coeff %d %d %s' % (i + 1, i + 1, os.path.join(POT, P['eam'][e]['file'])))
    elif pot['kind'] == 'eamfs':
        L.command('pair_style eam/fs'); L.command('pair_coeff * * %s %s' % (os.path.join(POT, 'Fe_mm.eam.fs'), ' '.join(elems)))
    else: raise ValueError(pot)


def lammps_eval(pot, elems_all, pos, box, pbc, P, charges=None):
    units = 'real' if (pot['kind'] == 'sw' and pot['set'] == 'mW') else 'metal'
    elems = sorted(set(elems_all), key=lambda e: elems_all.index(e))
    L = lmp_new(units)
    L.command('boundary ' + ' '.join('p' if p else 'f' for p in pbc))
    L.command('atom_style charge'); L.command('atom_modify map array sort 0 0')
    L.command('region box block 0 %.16g 0 %.16g 0 %.16g' % tuple(box))
    L.command('create_box %d box' % len(elems))
    n = len(pos)
    L.create_atoms(n, list(range(1, n + 1)), [elems.index(e) + 1 for e in elems_all], [float(v) for v in np.asarray(pos).ravel()])
    assert L.get_natoms() == n
    for i, e in enumerate(elems): L.command('mass %d %.8g' % (i + 1, P['mass'].get(e, 1.0) if e in P['mass'] else P['eam'][e]['mass']))
    if charges is not None:
        for i, e in enumerate(elems): L.command('set type %d charge %.16g' % (i + 1, charges[e]))
    setup_pot(L, pot, elems, P)
    L.command('neighbor 1.0 bin'); L.command('neigh_modify one 30000 page 600000'); L.command('thermo_style custom step pe'); L.command('run 0')
    pe = L.get_thermo('pe')
    ids = np.array(L.gather_atoms('id', 0, 1)); f = np.array(L.gather_atoms('f', 1, 3)).reshape(-1, 3)
    order = np.argsort(ids); f = f[order]
    L.close()
    if units == 'real': pe *= KCAL; f = f * KCAL
    return pe, f


def config(name, pot, kind, a, rep, species, disp, pbc=(1, 1, 1), P=None, cluster=None, c=None, shuffle=False, note=''):
    pos, sp, box = lattice(kind, a, rep, c)
    if shuffle: sp = rng.integers(0, len(species), size=len(sp))
    if pot['kind'] in ('ion', 'bmh') and shuffle:        # keep rock-salt sublattices: cations on 0, anions on 1, random within
        _, sub, _ = lattice(kind, a, rep, c); cat = [s for s in species if P['ion'].get(s, [0, 0, 1])[2] > 0] if pot['kind'] == 'ion' else species[:1]
        an = [s for s in species if s not in cat]
        el = [cat[rng.integers(0, len(cat))] if s == 0 else an[rng.integers(0, len(an))] for s in sub]
        # neutral by construction when all charges are +-1
    else: el = [species[s] for s in sp]
    pos = pos + rng.normal(0, disp, pos.shape)
    if kind == 'graphene': pos[:, 2] = box[2] / 2 + rng.normal(0, disp, len(pos))
    if cluster:   # cut a sphere and put it in a non-periodic box
        ctr = np.array(box) / 2; keep = np.linalg.norm(pos - ctr, axis=1) < cluster
        pos = pos[keep] - ctr + cluster + 3.0; el = [e for e, k in zip(el, keep) if k]; box = [2 * cluster + 6.0] * 3; pbc = (0, 0, 0)
    else:
        for d in range(3):
            if pbc[d]: pos[:, d] %= box[d]
    charges = {e: P['ion'][e][2] for e in set(el)} if pot['kind'] == 'ion' else pot.get('charges')
    if charges and cluster:   # neutralise a cut cluster by dropping surplus ions
        q = sum(charges[e] for e in el)
        while abs(q) > 1e-9:
            i = next(i for i, e in enumerate(el) if charges[e] * q > 0); q -= charges[el[i]]; el.pop(i); pos = np.delete(pos, i, 0)
    pos = np.round(pos, 9)          # the positions written to the file are exactly the ones LAMMPS sees
    pe, f = lammps_eval(pot, el, pos, box, pbc, P, charges)
    print('  %-22s n=%4d  E=%.9f eV  max|F|=%.4f' % (name, len(pos), pe, np.abs(f).max()))
    return {'name': name, 'pot': pot, 'el': el, 'box': box, 'pbc': list(pbc), 'pos': [round(float(v), 9) for v in pos.ravel()], 'E': pe, 'F': [float(v) for v in f.ravel()], 'note': note}


def crystal_energy(pot, kind, a, species, P, c=None, charges=None):
    """energy per atom of the perfect crystal at lattice parameter a (LAMMPS builds the periodic images itself)"""
    rep = (2, 2, 2) if kind != 'graphene' else (2, 2, 1)
    pos, sp, box = lattice(kind, a, rep, c)
    el = [species[s] for s in sp]
    pbc = (1, 1, 1) if kind != 'graphene' else (1, 1, 0)
    if charges is None and pot['kind'] in ('ion', 'ionewald'): charges = {e: P['ion'][e][2] for e in set(el)}
    pe, _ = lammps_eval(pot, el, pos, box, pbc, P, charges)
    return pe / len(pos)


def equilibrium(pot, kind, species, lo, hi, P, **kw):
    from scipy.optimize import minimize_scalar
    r = minimize_scalar(lambda a: crystal_energy(pot, kind, a, species, P, **kw), bounds=(lo, hi), method='bounded', options={'xatol': 1e-9})
    return float(r.x), float(r.fun)


def main():
    P = collect_params()
    write_params(P)
    if len(sys.argv) > 1 and sys.argv[1] == 'params': return
    ref = {'generator': 'tools/forcefield-ref.py', 'lammps': lammps.__version__, 'configs': [], 'crystals': [], 'coulomb': []}
    C = ref['configs']
    print('configurations (LAMMPS %s)' % lammps.__version__)
    lj = {'kind': 'lj'}
    C.append(config('lj-Ar-fcc', lj, 'fcc', 5.25, (4, 4, 4), ['Ar'], 0.15, P=P))
    C.append(config('lj-mix-fcc', lj, 'fcc', 5.6, (5, 5, 5), ['He', 'Ne', 'Ar', 'Kr', 'Xe'], 0.2, P=P, shuffle=True))
    C.append(config('lj-shiftedforce-Kr', {'kind': 'lj', 'trunc': 'shift'}, 'fcc', 5.7, (4, 4, 4), ['Kr', 'Ar'], 0.2, P=P, shuffle=True))
    C.append(config('lj-Xe-cluster', lj, 'fcc', 6.2, (5, 5, 5), ['Xe'], 0.2, P=P, cluster=11.0))
    ion = {'kind': 'ion', 'rc': 12.0, 'alpha': 0.2}
    C.append(config('ion-NaCl', ion, 'rocksalt', 5.9, (5, 5, 5), ['Na', 'Cl'], 0.15, P=P))
    C.append(config('ion-mixed-halides', ion, 'rocksalt', 6.4, (4, 4, 4), ['Li', 'Na', 'K', 'Rb', 'Cs', 'F', 'Cl', 'Br', 'I'], 0.15, P=P, shuffle=True))
    C.append(config('ion-KBr-cluster', ion, 'rocksalt', 6.9, (4, 4, 4), ['K', 'Br'], 0.15, P=P, cluster=10.0))
    ion2 = {'kind': 'ion', 'rc': 9.0, 'alpha': 0.25}
    C.append(config('ion-NaCl-rc9', ion2, 'rocksalt', 5.9, (4, 4, 4), ['Na', 'Cl'], 0.15, P=P))
    # Born-Mayer-Huggins form check. THESE NUMBERS ARE NOT A MATERIAL: arbitrary test values, used only to check the formula against LAMMPS born/coul/dsf.
    bmh = {'kind': 'bmh', 'rc': 12.0, 'alpha': 0.2, 'trunc': 'none', 'charges': {'X': 1.0, 'Y': -1.0},
           'pairs': {'X-X': [0.25, 0.31, 2.3, 1.0, -0.5], 'X-Y': [0.2, 0.32, 2.7, 7.0, -8.0], 'Y-Y': [0.15, 0.33, 3.2, 70.0, -140.0]}}
    P['mass']['X'] = 23.0; P['mass']['Y'] = 35.0
    C.append(config('bmh-form-check', bmh, 'rocksalt', 5.7, (5, 5, 5), ['X', 'Y'], 0.15, P=P, note='arbitrary test parameters, not a material'))
    sw = {'kind': 'sw', 'set': 'Si'}
    C.append(config('sw-Si-diamond', sw, 'diamond', 5.45, (3, 3, 3), ['Si'], 0.2, P=P))
    C.append(config('sw-Si-cluster', sw, 'diamond', 5.45, (4, 4, 4), ['Si'], 0.25, P=P, cluster=8.0))
    mw = {'kind': 'sw', 'set': 'mW'}
    C.append(config('sw-mW-ice', mw, 'diamond', 6.3, (3, 3, 3), ['mW'], 0.3, P=P))
    C.append(config('sw-mW-dense', mw, 'fcc', 4.9, (4, 4, 4), ['mW'], 0.35, P=P))
    t89 = {'kind': 'tersoff', 'set': 'SiC_1989'}
    C.append(config('tersoff-C-diamond', t89, 'diamond', 3.57, (4, 4, 4), ['C'], 0.1, P=P))
    C.append(config('tersoff-Si-diamond', t89, 'diamond', 5.45, (3, 3, 3), ['Si'], 0.2, P=P))
    C.append(config('tersoff-SiC', t89, 'zincblende', 4.3, (3, 3, 3), ['Si', 'C'], 0.15, P=P))
    C.append(config('tersoff-SiC-antisite', t89, 'zincblende', 4.4, (3, 3, 3), ['Si', 'C'], 0.2, P=P, shuffle=True))
    C.append(config('tersoff-graphene', t89, 'graphene', 1.46, (4, 6, 1), ['C'], 0.08, pbc=(1, 1, 0), P=P))
    C.append(config('tersoff-C-cluster', t89, 'diamond', 3.6, (5, 5, 5), ['C'], 0.15, P=P, cluster=6.0))
    C.append(config('tersoff88-Si', {'kind': 'tersoff', 'set': 'Si_1988'}, 'diamond', 5.45, (3, 3, 3), ['Si'], 0.2, P=P))
    C.append(config('tersoff-Ge', {'kind': 'tersoff', 'set': 'Ge_1989'}, 'diamond', 5.65, (3, 3, 3), ['Ge'], 0.2, P=P))
    eam = {'kind': 'eam'}
    for el in ['Cu', 'Ag', 'Au', 'Ni', 'Pd', 'Pt']:
        C.append(config('eam-%s-fcc' % el, eam, 'fcc', P['eam'][el]['a0'] * 1.01, (4, 4, 4), [el], 0.15, P=P))
    C.append(config('eam-alloy-6', eam, 'fcc', 3.9, (4, 4, 4), ['Cu', 'Ag', 'Au', 'Ni', 'Pd', 'Pt'], 0.15, P=P, shuffle=True))
    C.append(config('eam-Cu-cluster', eam, 'fcc', 3.6, (6, 6, 6), ['Cu'], 0.15, P=P, cluster=8.0))
    C.append(config('eam-Al-fcc', eam, 'fcc', 4.0, (4, 4, 4), ['Al'], 0.15, P=P))
    C.append(config('eamfs-Fe-bcc', {'kind': 'eamfs'}, 'bcc', 2.87, (5, 5, 5), ['Fe'], 0.12, P=P, note='reference uses the full shipped table; ff.js keeps every 10th point'))
    C.append(config('eamfs-Fe-cluster', {'kind': 'eamfs'}, 'bcc', 2.87, (7, 7, 7), ['Fe'], 0.12, P=P, cluster=7.5))

    print('crystals: lattice constant and energy per atom at the minimum')
    X = ref['crystals']
    def xt(name, pot, kind, species, lo, hi, **kw):
        a, e = equilibrium(pot, kind, species, lo, hi, P, **kw)
        X.append({'name': name, 'pot': pot, 'kind': kind, 'species': species, 'a': a, 'E': e, 'c': kw.get('c')})
        print('  %-26s a=%.6f A   E=%.7f eV/atom' % (name, a, e))
    for el, lo, hi in [('Ne', 3.8, 5.0), ('Ar', 4.8, 5.8), ('Kr', 5.2, 6.2), ('Xe', 5.6, 6.8)]:
        xt('lj-%s-fcc' % el, lj, 'fcc', [el], lo, hi)
        xt('ljshift-%s-fcc' % el, {'kind': 'lj', 'trunc': 'shift'}, 'fcc', [el], lo, hi)
        xt('lj3-%s-fcc' % el, {'kind': 'lj', 'rcSigma': 3.0}, 'fcc', [el], lo, hi)
        xt('ljplain-%s-fcc' % el, {'kind': 'ljplain', 'rc': 6.0 * P['lj'][el][1]}, 'fcc', [el], lo, hi)
    for c_, a_, lo, hi in [('Li', 'F', 3.0, 6.0), ('Na', 'Cl', 4.5, 7.5), ('K', 'Cl', 5.0, 8.0), ('K', 'Br', 5.0, 8.5), ('Na', 'F', 3.5, 6.5), ('Cs', 'I', 6.0, 9.5)]:
        xt('ion-%s%s-rocksalt' % (c_, a_), ion, 'rocksalt', [c_, a_], lo, hi)
        xt('ionewald-%s%s-rocksalt' % (c_, a_), {'kind': 'ionewald', 'rc': 12.0, 'rclj': 20.0}, 'rocksalt', [c_, a_], lo, hi)
    xt('sw-Si-diamond', sw, 'diamond', ['Si'], 5.0, 5.9)
    xt('sw-mW-diamond', mw, 'diamond', ['mW'], 5.8, 6.8)
    xt('tersoff-C-diamond', t89, 'diamond', ['C'], 3.3, 3.9)
    xt('tersoff-Si-diamond', t89, 'diamond', ['Si'], 5.1, 5.8)
    xt('tersoff-SiC-zincblende', t89, 'zincblende', ['Si', 'C'], 4.0, 4.7)
    xt('tersoff-graphene', t89, 'graphene', ['C'], 1.35, 1.6, c=20.0)
    xt('tersoff88-Si-diamond', {'kind': 'tersoff', 'set': 'Si_1988'}, 'diamond', ['Si'], 5.1, 5.8)
    xt('tersoff-Ge-diamond', {'kind': 'tersoff', 'set': 'Ge_1989'}, 'diamond', ['Ge'], 5.3, 6.0)
    for el in ['Cu', 'Ag', 'Au', 'Ni', 'Pd', 'Pt', 'Al']:
        xt('eam-%s-fcc' % el, eam, 'fcc', [el], P['eam'][el]['a0'] - 0.3, P['eam'][el]['a0'] + 0.3)
    xt('eamfs-Fe-bcc', {'kind': 'eamfs'}, 'bcc', ['Fe'], 2.6, 3.1)

    print('Coulomb sum: damped shifted force against Ewald, perfect rock salt, unit charges, a = 5.64 A (energy per ion pair)')
    q = {'Na': 1.0, 'Cl': -1.0}
    P['ion'].setdefault('Na', [0, 0, 1])
    e_ew = 2 * crystal_energy({'kind': 'coulewald', 'rc': 12.0}, 'rocksalt', 5.64, ['Na', 'Cl'], P, charges=q)
    ref['coulomb'].append({'method': 'ewald', 'E_pair': e_ew, 'madelung': -e_ew * (5.64 / 2) / P['const']['qqr2e']})
    print('  Ewald            E=%.6f eV  Madelung constant %.6f' % (e_ew, -e_ew * 2.82 / P['const']['qqr2e']))
    for al, rc in [(0.2, 12.0), (0.2, 10.0), (0.25, 9.0), (0.3, 8.0), (0.2, 15.0), (0.1, 12.0), (0.0, 12.0)]:
        e = 2 * crystal_energy({'kind': 'couldsf', 'alpha': al, 'rc': rc}, 'rocksalt', 5.64, ['Na', 'Cl'], P, charges=q)
        ref['coulomb'].append({'method': 'dsf', 'alpha': al, 'rc': rc, 'E_pair': e, 'rel_error': e / e_ew - 1})
        print('  DSF a=%.2f rc=%4.1f  E=%.6f eV  relative error %+.2e' % (al, rc, e, e / e_ew - 1))
    # The same comparison for FORCES, on a crystal whose atoms are off their sites (a perfect crystal has no net force to compare).
    # 1,000 ions of rock salt (5 x 5 x 5 cells, a = 5.64 A), every coordinate displaced by a normal deviate of 0.1 A; Coulomb forces only.
    rng2 = np.random.default_rng(20261211)          # its own stream, so the configurations above do not change
    pos, sp, box = lattice('rocksalt', 5.64, (5, 5, 5)); pos = pos + rng2.normal(0, 0.1, pos.shape)
    for d in range(3): pos[:, d] = np.mod(pos[:, d], box[d])
    el = [['Na', 'Cl'][s_] for s_ in sp]
    e_d, f_d = lammps_eval({'kind': 'couldsf', 'alpha': 0.2, 'rc': 12.0}, el, pos, box, (1, 1, 1), P, charges=q)
    e_e, f_e = lammps_eval({'kind': 'coulewald', 'rc': 12.0}, el, pos, box, (1, 1, 1), P, charges=q)
    e_t, f_t = lammps_eval(ion, el, pos, box, (1, 1, 1), P)
    rms = lambda v: float(np.sqrt((np.asarray(v) ** 2).mean()))
    ref['coulomb_force'] = {'n': len(pos), 'a': 5.64, 'displacement_A': 0.1, 'alpha': 0.2, 'rc': 12.0, 'ewald_accuracy': 1e-10,
                            'E_dsf': e_d, 'E_ewald': e_e, 'rel_error_E': e_d / e_e - 1,
                            'rms_dF': rms(f_d - f_e), 'max_dF': float(np.abs(f_d - f_e).max()), 'rms_F_ewald': rms(f_e), 'rms_F_model': rms(f_t)}
    print('Coulomb forces, 1,000 displaced ions: DSF minus Ewald rms %.4f, largest %.4f eV/A per component; rms Coulomb force (Ewald) %.4f; rms force of the whole ion model %.4f; energy relative error %+.2e'
          % (ref['coulomb_force']['rms_dF'], ref['coulomb_force']['max_dF'], ref['coulomb_force']['rms_F_ewald'], ref['coulomb_force']['rms_F_model'], ref['coulomb_force']['rel_error_E']))
    ref['erfc'] = [[x, math.erfc(x)] for x in [0.0, 0.05, 0.3, 0.9, 1.5, 1.99, 2.0, 2.01, 2.4, 3.0, 4.5, 6.0]]
    out = os.path.join(ROOT, 'tests', 'forcefield-ref.json')
    json.dump(ref, open(out, 'w'), separators=(',', ':'))
    print('wrote', out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
