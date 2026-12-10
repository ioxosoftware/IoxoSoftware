#!/usr/bin/env python3
"""Step 2 of tools/molopt-default-check.js: PySCF on the geometries mol.js found with the page's default settings.

For each case it prints (a) the harmonic frequencies PySCF gives at mol.js's geometry, with a fine integration grid (level 5) for a
density functional, beside the ones mol.js gave on its default grid, and (b) the largest difference in any interatomic distance
between mol.js's optimised geometry and the one pyberny (an independent optimiser) reaches from the same start with tight criteria.

    python3 tools/molopt-default-check.py /tmp/molopt-default.json
"""
import sys, json, io, contextlib
import numpy as np
from pyscf import gto, scf, dft
from pyscf.hessian import thermo
from pyscf.geomopt import berny_solver

SYM = {1: 'H', 7: 'N', 8: 'O'}
B = 0.529177210903


def mean_field(m, method):
    if method == 'hf':
        mf = scf.RHF(m)
    else:
        mf = dft.RKS(m); mf.xc = method; mf.grids.level = 5
    mf.conv_tol = 1e-11
    return mf


def dists(c):
    c = np.array(c); n = len(c)
    return np.array([np.linalg.norm(c[i] - c[j]) for i in range(n) for j in range(i)])


for o in json.load(open(sys.argv[1])):
    Z = [a[0] for a in o['start']]; cart = o['basis'] in ('3-21g', '6-31g', '6-31g*')
    m = gto.M(atom=[(SYM[z], tuple(p)) for z, p in zip(Z, o['atoms'])], basis=o['basis'], cart=cart, unit='Bohr', verbose=0)
    mf = mean_field(m, o['method']); mf.kernel()
    g = mf.nuc_grad_method().kernel(); f = thermo.harmonic_analysis(m, mf.Hessian().kernel())['freq_wavenumber']
    fa = np.array(o['freqs'])
    print('%s %s/%s' % (o['g'], o['method'], o['basis']))
    print('  frequencies, mol.js with the page defaults :', np.round(fa, 2))
    print('  frequencies, PySCF at the same geometry    :', np.round(f, 2), ' largest difference %.2f cm-1; largest PySCF force there %.1e hartree/bohr' % (abs(fa - f).max(), abs(g).max()))
    m0 = gto.M(atom=[(SYM[a[0]], (a[1], a[2], a[3])) for a in o['start']], basis=o['basis'], cart=cart, verbose=0)
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        ok, me = berny_solver.kernel(mean_field(m0, o['method']).as_scanner(), maxsteps=100, gradientmax=1e-5, gradientrms=5e-6, stepmax=2e-4, steprms=1e-4)
    d1 = dists(o['atoms']) * B; d2 = dists(me.atom_coords()) * B
    print('  distances, mol.js', np.round(d1, 5), ' pyberny', np.round(d2, 5), ' largest difference %.1e A' % abs(d1 - d2).max())
