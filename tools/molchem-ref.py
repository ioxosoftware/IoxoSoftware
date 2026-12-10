#!/usr/bin/env python3
"""Reference values for tests/molchem-accuracy.js, computed with PySCF (libcint integrals, libxc functionals).
   Basis sets are taken from the basis_set_exchange package, the same source as the data inside mol.js.
   Geometries below are inputs (angstrom), not reference values.
   Run: python3 tools/molchem-ref.py            -> writes tests/molchem-ref.json
   Needs: pip install pyscf basis_set_exchange numpy"""
import json, os, sys, time
import numpy as np
import pyscf
from pyscf import gto, scf, dft, mp
import basis_set_exchange as bse

HERE = os.path.dirname(os.path.abspath(__file__))
CART = {'sto-3g': False, '3-21g': True, '6-31g': True, '6-31g*': True, 'def2-svp': False}   # d functions as each set defines them
XC = {'lda': 'slater,vwn5', 'pbe': 'pbe,pbe', 'b3lyp': 'b3lyp'}

G = {  # name: (atoms, charge, 2S)
 'H2':    ('H 0 0 0; H 0 0 0.74', 0, 0),
 'H2O':   ('O 0 0 0.1173; H 0 0.7572 -0.4692; H 0 -0.7572 -0.4692', 0, 0),
 'NH3':   ('N 0 0 0.1173; H 0 0.9377 -0.2737; H 0.8121 -0.4689 -0.2737; H -0.8121 -0.4689 -0.2737', 0, 0),
 'CH4':   ('C 0 0 0; H 0.629 0.629 0.629; H -0.629 -0.629 0.629; H -0.629 0.629 -0.629; H 0.629 -0.629 -0.629', 0, 0),
 'HF':    ('H 0 0 0; F 0 0 0.917', 0, 0),
 'N2':    ('N 0 0 0; N 0 0 1.098', 0, 0),
 'CO':    ('C 0 0 0; O 0 0 1.128', 0, 0),
 'C2H4':  ('C 0 0 0.6695; C 0 0 -0.6695; H 0 0.9289 1.2321; H 0 -0.9289 1.2321; H 0 0.9289 -1.2321; H 0 -0.9289 -1.2321', 0, 0),
 'H2CO':  ('C 0 0 0; O 0 0 1.205; H 0 0.9432 -0.5871; H 0 -0.9432 -0.5871', 0, 0),
 'LiH':   ('Li 0 0 0; H 0 0 1.596', 0, 0),
 'HCl':   ('H 0 0 0; Cl 0 0 1.275', 0, 0),
 'H2S':   ('S 0 0 0.1030; H 0 0.9616 -0.8239; H 0 -0.9616 -0.8239', 0, 0),
 'SiH4':  ('Si 0 0 0; H 0.855 0.855 0.855; H -0.855 -0.855 0.855; H -0.855 0.855 -0.855; H 0.855 -0.855 -0.855', 0, 0),
 'PH3':   ('P 0 0 0.1279; H 0 1.1932 -0.6394; H 1.0333 -0.5966 -0.6394; H -1.0333 -0.5966 -0.6394', 0, 0),
 'NaCl':  ('Na 0 0 0; Cl 0 0 2.361', 0, 0),
 'SO2':   ('S 0 0 0; O 0 1.2371 0.7215; O 0 -1.2371 0.7215', 0, 0),
 'Cl2':   ('Cl 0 0 0; Cl 0 0 1.988', 0, 0),
 'OH':    ('O 0 0 0; H 0 0 0.97', 0, 1),
 'O2':    ('O 0 0 0; O 0 0 1.208', 0, 2),
 'CH3':   ('C 0 0 0; H 0 1.079 0; H 0.9344 -0.5395 0; H -0.9344 -0.5395 0', 0, 1),
 'NH2':   ('N 0 0 0; H 0 0.8036 0.6349; H 0 -0.8036 0.6349', 0, 1),
 'H2O+':  ('O 0 0 0.1173; H 0 0.7572 -0.4692; H 0 -0.7572 -0.4692', 1, 1),
 'Li':    ('Li 0 0 0', 0, 1),
 'N':     ('N 0 0 0', 0, 3),
 'Cl-':   ('Cl 0 0 0', -1, 0),
 'H2 stretched': ('H 0 0 0; H 0 0 2.5', 0, 0),
 'HBr':   ('H 0 0 0; Br 0 0 1.414', 0, 0),
 'ZnH2':  ('H 0 0 -1.524; Zn 0 0 0; H 0 0 1.524', 0, 0),
 'HI':    ('H 0 0 0; I 0 0 1.609', 0, 0),
 'Xe':    ('Xe 0 0 0', 0, 0),
 'KF':    ('K 0 0 0; F 0 0 2.171', 0, 0),
}
# (molecule, method, basis, options)
RUNS = [
 ('H2', 'hf', 'sto-3g'), ('H2', 'hf', '6-31g'), ('H2', 'mp2', '6-31g*'),
 ('H2O', 'hf', 'sto-3g'), ('H2O', 'hf', '3-21g'), ('H2O', 'hf', '6-31g'), ('H2O', 'hf', '6-31g*'), ('H2O', 'hf', 'def2-svp'),
 ('H2O', 'lda', '6-31g*'), ('H2O', 'pbe', '6-31g*'), ('H2O', 'b3lyp', '6-31g*'), ('H2O', 'pbe', 'def2-svp'), ('H2O', 'mp2', '6-31g*'), ('H2O', 'mp2', 'def2-svp'),
 ('NH3', 'hf', '6-31g*'), ('NH3', 'pbe', '6-31g*'),
 ('CH4', 'hf', 'def2-svp'), ('CH4', 'b3lyp', '6-31g'),
 ('HF', 'hf', '6-31g*'), ('HF', 'mp2', '6-31g*'),
 ('N2', 'hf', '6-31g*'), ('N2', 'lda', '6-31g*'), ('N2', 'mp2', '6-31g*'),
 ('CO', 'hf', 'def2-svp'), ('CO', 'b3lyp', 'def2-svp'),
 ('C2H4', 'hf', '6-31g*'), ('C2H4', 'pbe', '6-31g'),
 ('H2CO', 'hf', '6-31g'), ('H2CO', 'b3lyp', '6-31g*'),
 ('LiH', 'hf', '6-31g*'), ('LiH', 'lda', '3-21g'),
 ('HCl', 'hf', '6-31g*'), ('HCl', 'pbe', 'def2-svp'), ('HCl', 'mp2', '6-31g*'),
 ('H2S', 'hf', '6-31g*'), ('H2S', 'b3lyp', '6-31g*'),
 ('SiH4', 'hf', 'def2-svp'), ('SiH4', 'lda', '6-31g*'),
 ('PH3', 'hf', '3-21g'), ('PH3', 'pbe', '6-31g*'),
 ('NaCl', 'hf', '6-31g*'), ('NaCl', 'b3lyp', '6-31g'),
 ('SO2', 'hf', '6-31g*'), ('SO2', 'pbe', '6-31g*'),
 ('Cl2', 'hf', 'def2-svp'), ('Cl2', 'mp2', '6-31g'),
 ('OH', 'hf', '6-31g*'), ('OH', 'lda', '6-31g*'), ('OH', 'pbe', '6-31g*'), ('OH', 'b3lyp', '6-31g*'), ('OH', 'mp2', '6-31g*'),
 ('O2', 'hf', '6-31g*'), ('O2', 'b3lyp', '6-31g*'), ('O2', 'pbe', 'def2-svp'), ('O2', 'mp2', '6-31g*'),
 ('CH3', 'hf', '6-31g*'), ('CH3', 'pbe', '6-31g*'), ('CH3', 'mp2', 'def2-svp'),
 ('NH2', 'hf', 'def2-svp'), ('NH2', 'b3lyp', '6-31g'),
 ('H2O+', 'hf', '6-31g*'), ('H2O+', 'b3lyp', '6-31g*'),
 ('Li', 'hf', '6-31g*'), ('Li', 'lda', '6-31g*'),
 ('N', 'hf', '6-31g*'), ('N', 'pbe', '6-31g*'), ('N', 'mp2', '6-31g*'),
 ('Cl-', 'hf', '6-31g*'),
 ('H2 stretched', 'hf', '6-31g', {'unrestricted': False}), ('H2 stretched', 'hf', '6-31g', {'unrestricted': True, 'mix': True}),
 ('H2 stretched', 'pbe', '6-31g', {'unrestricted': True, 'mix': True}),
 ('HBr', 'hf', 'sto-3g'), ('HBr', 'hf', '3-21g'), ('HBr', 'hf', '6-31g'), ('HBr', 'pbe', '6-31g'),
 ('ZnH2', 'hf', 'sto-3g'), ('ZnH2', 'hf', '6-31g'),
 ('HI', 'hf', 'sto-3g'), ('Xe', 'hf', 'sto-3g'), ('KF', 'hf', '6-31g'), ('KF', 'lda', 'sto-3g'),
]
# every method with every basis set at least once for a closed shell (water) and an open shell (hydroxyl radical)
_have = {r[:3] for r in RUNS if len(r) == 3}
for _m in ('hf', 'lda', 'pbe', 'b3lyp', 'mp2'):
    for _b in CART:
        for _g in ('H2O', 'OH'):
            if (_g, _m, _b) not in _have: RUNS.append((_g, _m, _b))

def basis_for(mol_atoms, name):
    els = sorted({a.split()[0] for a in mol_atoms.split(';')})
    return {e: gto.basis.parse(bse.get_basis(name, elements=[e], fmt='nwchem')) for e in els}

def run(molname, method, basis, opt=None):
    opt = opt or {}
    atoms, charge, spin = G[molname]
    mol = gto.M(atom=atoms, basis=basis_for(atoms, basis), cart=CART[basis], charge=charge, spin=spin, verbose=0, unit='Angstrom')
    unres = opt.get('unrestricted', spin != 0)
    out = dict(mol=molname, method=method, basis=basis, opt=opt, charge=charge, mult=spin + 1, nbf=int(mol.nao),
               atoms=[[int(mol.atom_charge(i))] + [float(x) for x in mol.atom_coord(i)] for i in range(mol.natm)])   # coordinates in bohr
    def build(level=None):
        if method in XC:
            mf = (dft.UKS if unres else dft.RKS)(mol, xc=XC[method]); mf.grids.level = level
        else:
            mf = (scf.UHF if unres else scf.RHF)(mol)
        mf.conv_tol = 1e-10; mf.max_cycle = 200
        dm0 = None
        if opt.get('mix'):   # broken-symmetry start: one electron on each end
            dm = mf.get_init_guess(key='minao'); n = mol.nao; half = n // 2
            a = np.zeros((n, n)); b = np.zeros((n, n)); a[:half, :half] = dm[0][:half, :half] * 2; b[half:, half:] = dm[1][half:, half:] * 2
            dm0 = np.array([a, b])
        mf.kernel(dm0)
        if unres and method not in XC:   # Hartree-Fock: follow instabilities to the lowest unrestricted solution
            for _ in range(4):
                mo = mf.stability()[0]
                if all(np.allclose(x, y) for x, y in zip(mo, mf.mo_coeff)): break
                mf.kernel(mf.make_rdm1(mo, mf.mo_occ))
        if not mf.converged:          # second-order solver from the last density
            dm = mf.make_rdm1(); mf = mf.newton(); mf.conv_tol = 1e-10; mf.kernel(dm)
        assert mf.converged, (molname, method, basis)
        return mf
    mf = build(3)
    out['E'] = float(mf.e_tot)
    out['dipole'] = float(np.linalg.norm(mf.dip_moment(verbose=0)))
    if unres:
        out['eps'] = [float(x) for x in mf.mo_energy[0]]; out['epsB'] = [float(x) for x in mf.mo_energy[1]]; out['S2'] = float(mf.spin_square()[0])
        out['nalpha'], out['nbeta'] = int(mol.nelec[0]), int(mol.nelec[1])
    else:
        out['eps'] = [float(x) for x in mf.mo_energy]; out['nalpha'] = out['nbeta'] = int(mol.nelectron // 2)
    if method == 'mp2':
        p = (mp.UMP2 if unres else mp.MP2)(mf).run()
        out['Escf'] = float(mf.e_tot); out['Emp2'] = float(p.e_corr); out['E'] = float(p.e_tot)
    if method in XC:
        out['grid'] = 3; out['gridPoints'] = int(mf.grids.weights.size)
        fine = build(7); out['Efine'] = float(fine.e_tot); out['fineGrid'] = 7      # near the grid limit
    return out

res = []
t0 = time.time()
for r in RUNS:
    o = run(*r); res.append(o)
    print('%-13s %-6s %-9s %3d  E=%.8f  %s' % (o['mol'], o['method'], o['basis'], o['nbf'], o['E'], ('fine %.8f' % o['Efine']) if 'Efine' in o else ''), flush=True)
json.dump(dict(generator='tools/molchem-ref.py', pyscf=pyscf.__version__, basis_set_exchange=bse.__version__, units='hartree, bohr, debye', cases=res),
          open(os.path.join(HERE, '..', 'tests', 'molchem-ref.json'), 'w'), separators=(',', ':'))
print('wrote %d cases in %.0f s' % (len(res), time.time() - t0))
