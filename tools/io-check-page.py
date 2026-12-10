"""Check the Molden and cube files the page itself exports for a solved molecule against PySCF.

Run `node tests/page-io.js` first: it drives the built page in Chromium and leaves the files the page
downloaded (water.molden, water-density.cube, water.json) in <temp>/at-io-out. Then: python3 tools/io-check-page.py
Needs: pip install pyscf numpy.  Exits non-zero when a check fails.

1. PySCF loads the Molden file and rebuilds the Hartree-Fock total energy from its orbitals: must equal the energy on screen.
2. An independent PySCF RHF/STO-3G calculation at the same geometry: must give the same energy.
3. The density in the cube file is compared, point by point, with the density PySCF evaluates from the Molden orbitals.
"""
import json, os, sys, tempfile, contextlib, io
import numpy as np
from pyscf import gto, scf
from pyscf.tools import molden

d = os.path.join(tempfile.gettempdir(), "at-io-out")
ref = json.load(open(os.path.join(d, "water.json")))
fails = []
def chk(name, ok, detail):
    print(("pass  " if ok else "FAIL  ") + name + "  [" + detail + "]")
    if not ok: fails.append(name)

with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):   # PySCF notes the optional [Title] block it skips
    mol, mo_energy, mo_coeff, mo_occ, irrep, spin = molden.load(os.path.join(d, "water.molden"))
mf = scf.RHF(mol)
dm = mf.make_rdm1(mo_coeff, mo_occ)
e_file = mf.energy_tot(dm)
chk("energy rebuilt by PySCF from the page's Molden file equals the energy on screen", abs(e_file - ref["Etot"]) < 1e-7, "%.10f vs %.10f Ha" % (e_file, ref["Etot"]))
chk("orbital energies in the file equal those on screen", np.allclose(mo_energy, ref["eps"], atol=1e-8), "max diff %.1e Ha" % np.max(np.abs(np.array(mo_energy) - np.array(ref["eps"]))))

m2 = gto.M(atom=[(mol.atom_symbol(i), mol.atom_coord(i)) for i in range(mol.natm)], unit="Bohr", basis="sto-3g", verbose=0)
e_ind = scf.RHF(m2).run(conv_tol=1e-11).e_tot
chk("independent PySCF RHF/STO-3G at the same geometry gives the same energy", abs(e_ind - ref["Etot"]) < 1e-6, "%.10f vs %.10f Ha" % (e_ind, ref["Etot"]))

L = open(os.path.join(d, "water-density.cube")).read().split("\n")
nat = abs(int(L[2].split()[0])); org = np.array(L[2].split()[1:4], float)
n = [int(L[3 + k].split()[0]) for k in range(3)]; ax = np.array([L[3 + k].split()[1:4] for k in range(3)], float)
vals = np.array(" ".join(L[6 + nat:]).split(), float)
ii, jj, kk = np.meshgrid(np.arange(n[0]), np.arange(n[1]), np.arange(n[2]), indexing="ij")
pts = org + ii.reshape(-1, 1) * ax[0] + jj.reshape(-1, 1) * ax[1] + kk.reshape(-1, 1) * ax[2]
ao = mol.eval_gto("GTOval_cart" if mol.cart else "GTOval_sph", pts)
rho = np.einsum("pi,ij,pj->p", ao, dm, ao)
chk("cube grid has the size its header states", vals.size == n[0] * n[1] * n[2], "%d values, grid %s" % (vals.size, "x".join(map(str, n))))
rel = np.max(np.abs(vals - rho) / np.maximum(np.abs(rho), 1e-12)[...])
big = rho > 1e-6
chk("cube density equals the PySCF density at every grid point (file keeps 6 figures)", np.max(np.abs(vals[big] - rho[big]) / rho[big]) < 2e-5, "max relative difference %.1e over %d points" % (np.max(np.abs(vals[big] - rho[big]) / rho[big]), big.sum()))
print("%d failed" % len(fails)); sys.exit(1 if fails else 0)
