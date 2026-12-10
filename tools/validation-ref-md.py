#!/usr/bin/env python3
"""Reference trajectories for the molecular-dynamics core (md.js) with every published force field (ff.js), from LAMMPS.

For each model a thermally displaced crystal with random velocities is handed to LAMMPS, which integrates it with
fix nve (velocity Verlet, no thermostat). The file stores the start (positions, velocities, masses), and LAMMPS's
positions, velocities, potential and kinetic energy after the run. tests/validation (area "forcefields") starts md.js
from the same state and must arrive at the same place.

Potentials and parameter files are set up by the functions of tools/forcefield-ref.py (imported here), so LAMMPS reads
the same published files as for the static reference.

    LD_LIBRARY_PATH=/usr/local/lib python3 tools/validation-ref-md.py      -> tests/validation/ref/md-lammps.json
"""
import importlib.util, json, os, sys
sys.dont_write_bytecode = True
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('forcefield_ref', os.path.join(HERE, 'forcefield-ref.py')); FR = importlib.util.module_from_spec(spec); spec.loader.exec_module(FR)
import lammps
OUT = os.path.join(ROOT, 'tests', 'validation', 'ref', 'md-lammps.json')
KB = 8.617333262e-5   # eV/K, only used to choose the size of the starting velocities (they are stored, so its value is not a reference)

# name, ff.js model id, potential for forcefield-ref.setup_pot, lattice, a, repeats, species, temperature K, step fs, steps
t89 = {'kind': 'tersoff', 'set': 'SiC_1989'}
CASES = [
    ('lj-opls Ar', 'lj-opls', {'kind': 'lj'}, 'fcc', 5.27, (4, 4, 4), ['Ar'], 60, 5.0, 200),
    ('lj-opls Ne+Ar+Kr+Xe', 'lj-opls', {'kind': 'lj'}, 'fcc', 5.9, (4, 4, 4), ['Ne', 'Ar', 'Kr', 'Xe'], 120, 4.0, 200),
    ('ions-opls NaCl', 'ions-opls', {'kind': 'ion', 'rc': 12.0, 'alpha': 0.2}, 'rocksalt', 6.0, (5, 5, 5), ['Na', 'Cl'], 300, 2.0, 100),
    ('sw-si', 'sw-si', {'kind': 'sw', 'set': 'Si'}, 'diamond', 5.431, (3, 3, 3), ['Si'], 800, 1.0, 200),
    ('sw-mw water', 'sw-mw', {'kind': 'sw', 'set': 'mW'}, 'diamond', 6.2, (3, 3, 3), ['mW'], 250, 5.0, 200),
    ('tersoff-sic diamond', 'tersoff-sic', t89, 'diamond', 3.566, (4, 4, 4), ['C'], 1000, 0.5, 200),
    ('tersoff-sic SiC', 'tersoff-sic', t89, 'zincblende', 4.321, (3, 3, 3), ['Si', 'C'], 1000, 0.25, 200),
    ('tersoff-si-1988', 'tersoff-si-1988', {'kind': 'tersoff', 'set': 'Si_1988'}, 'diamond', 5.431, (3, 3, 3), ['Si'], 800, 1.0, 200),
    ('tersoff-ge', 'tersoff-ge', {'kind': 'tersoff', 'set': 'Ge_1989'}, 'diamond', 5.553, (3, 3, 3), ['Ge'], 600, 1.0, 200),
    ('eam-fbd Cu', 'eam-fbd', {'kind': 'eam'}, 'fcc', 3.615, (4, 4, 4), ['Cu'], 600, 2.0, 200),
    ('eam-fbd Cu+Ag+Au+Ni+Pd+Pt', 'eam-fbd', {'kind': 'eam'}, 'fcc', 3.9, (4, 4, 4), ['Cu', 'Ag', 'Au', 'Ni', 'Pd', 'Pt'], 600, 2.0, 200),
    ('eam-al', 'eam-al', {'kind': 'eam'}, 'fcc', 3.9876, (4, 4, 4), ['Al'], 500, 2.0, 200),
    ('eam-fe', 'eam-fe', {'kind': 'eamfs'}, 'bcc', 2.8553, (5, 5, 5), ['Fe'], 600, 2.0, 200),
]


def one(case, P, rng):
    name, ffid, pot, kind, a, rep, species, T, dt_fs, steps = case
    pos, sub, box = FR.lattice(kind, a, rep)
    if pot['kind'] == 'ion' or kind == 'zincblende': el = [species[s] for s in sub]
    else: el = [species[i % len(species)] for i in range(len(pos))]
    elems = sorted(set(el), key=lambda e: el.index(e))
    mass = {e: (P['mass'][e] if e in P['mass'] else P['eam'][e]['mass']) for e in elems}
    n = len(pos); pos = np.round(pos - np.array(box) / 2 + rng.normal(0, 0.03, pos.shape), 9)
    for d in range(3): pos[:, d] = (pos[:, d] + box[d] / 2) % box[d] - box[d] / 2
    real = pot['kind'] == 'sw' and pot['set'] == 'mW'            # LAMMPS "real" units for the water model: kcal/mol, fs, angstrom/fs
    m = np.array([mass[e] for e in el])
    # velocities in angstrom/ps, Gaussian at about temperature T, total momentum removed (1.0364269e-4 turns amu (A/ps)^2 into eV; like KB it only sets their size)
    v = rng.normal(0, 1, (n, 3)) * np.sqrt(KB * T / (m[:, None] * 1.0364269e-4)); v -= (m[:, None] * v).sum(0) / m.sum(); v = np.round(v, 9)
    L = FR.lmp_new('real' if real else 'metal')
    L.command('boundary p p p'); L.command('atom_style charge'); L.command('atom_modify map array sort 0 0')
    L.command('region box block %.16g %.16g %.16g %.16g %.16g %.16g' % (-box[0] / 2, box[0] / 2, -box[1] / 2, box[1] / 2, -box[2] / 2, box[2] / 2))
    L.command('create_box %d box' % len(elems))
    L.create_atoms(n, list(range(1, n + 1)), [elems.index(e) + 1 for e in el], [float(x) for x in pos.ravel()], v=[float(x) * (1e-3 if real else 1.0) for x in v.ravel()])
    assert L.get_natoms() == n
    for i, e in enumerate(elems): L.command('mass %d %.10g' % (i + 1, mass[e]))
    if pot['kind'] == 'ion':
        for i, e in enumerate(elems): L.command('set type %d charge %.16g' % (i + 1, P['ion'][e][2]))
    FR.setup_pot(L, pot, elems, P)
    L.command('neighbor 1.0 bin'); L.command('neigh_modify every 1 delay 0 check yes one 30000 page 600000')
    L.command('timestep %.16g' % (dt_fs if real else dt_fs * 1e-3)); L.command('fix 1 all nve'); L.command('thermo_style custom step pe ke'); L.command('thermo 0')
    conv = FR.KCAL if real else 1.0
    L.command('run 0'); pe0, ke0 = L.get_thermo('pe') * conv, L.get_thermo('ke') * conv
    L.command('run %d' % steps); pe1, ke1 = L.get_thermo('pe') * conv, L.get_thermo('ke') * conv
    ids = np.array(L.gather_atoms('id', 0, 1)); order = np.argsort(ids)
    x1 = np.array(L.gather_atoms('x', 1, 3)).reshape(-1, 3)[order]; v1 = np.array(L.gather_atoms('v', 1, 3)).reshape(-1, 3)[order] * (1e3 if real else 1.0)
    L.close()
    print('  %-28s n=%4d  %3d steps of %.2f fs at about %d K   E: %.8f -> %.8f eV (change %.1e)' % (name, n, steps, dt_fs, T, pe0 + ke0, pe1 + ke1, pe1 + ke1 - pe0 - ke0), flush=True)
    return dict(name=name, ff=ffid, species=elems, type=[elems.index(e) for e in el], mass=[mass[e] for e in elems], box=box, dt_fs=dt_fs, steps=steps, T=T,
                x0=[float(q) for q in pos.ravel()], v0=[float(q) for q in v.ravel()], x1=[float(q) for q in x1.ravel()], v1=[float(q) for q in v1.ravel()],
                pe0=pe0, ke0=ke0, pe1=pe1, ke1=ke1)


def main():
    P = FR.collect_params(); rng = np.random.default_rng(20261211)
    print('trajectories (LAMMPS %s), fix nve' % lammps.__version__)
    out = dict(generator='tools/validation-ref-md.py', lammps=lammps.__version__,
               units='angstrom, eV, atomic mass units; velocities in angstrom per picosecond; time step in femtoseconds (LAMMPS metal units; the mW water model is run in LAMMPS real units and converted with ASE kcal/mol)',
               about='x0, v0: start. x1, v1, pe1, ke1: LAMMPS after "steps" steps of velocity Verlet without a thermostat. Positions are centred on the origin and wrapped into the box.',
               cases=[one(c, P, rng) for c in CASES])
    os.makedirs(os.path.dirname(OUT), exist_ok=True); json.dump(out, open(OUT, 'w'), separators=(',', ':')); print('wrote', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
