"""Check what the page itself showed for molecules (Method: method, basis set, open shells, optimisation, vibrations) against PySCF.

Run `node tests/page-quantum.js` first: it drives the built page in Chromium and leaves the numbers on screen, the optimised
geometry, the frequencies and a Molden file in <temp>/at-quantum-out. Then: python3 tools/quantum-check-page.py
Needs: pip install pyscf numpy.  Exits non-zero when a check fails.

Every reference value is computed here by PySCF at the geometry the page reports; nothing is typed in.
PySCF is given the same conventions as the page: Cartesian d functions for the Pople basis sets (as the Basis Set Exchange
defines them), B3LYP in its VWN-RPA form (PySCF's "b3lyp"), DFT on grid level 1 (the page's default for hydrogen to neon),
MP2 with every electron correlated.
"""
import json, os, sys, tempfile, contextlib, io
import numpy as np
from pyscf import gto, scf, dft, mp
from pyscf.hessian import thermo
from pyscf.tools import molden

d = os.path.join(tempfile.gettempdir(), "at-quantum-out")
C = json.load(open(os.path.join(d, "cases.json")))
fails = []
def chk(name, ok, detail):
    print(("pass  " if ok else "FAIL  ") + name + "  [" + detail + "]")
    if not ok: fails.append(name)
def mol_of(c, basis=None):
    b = basis or c["basis"]
    return gto.M(atom=[(int(a[0]), (a[1], a[2], a[3])) for a in c["atoms"]], basis=b, charge=c["charge"], spin=c["mult"] - 1, unit="Angstrom", cart=b in ("3-21g", "6-31g", "6-31g*"), verbose=0)
def scf_of(c):
    m = mol_of(c); un = c["mult"] > 1
    if c["method"] in ("hf", "mp2"): mf = scf.UHF(m) if un else scf.RHF(m)
    else:
        mf = dft.UKS(m) if un else dft.RKS(m); mf.xc = {"lda": "lda,vwn", "pbe": "pbe", "b3lyp": "b3lyp"}[c["method"]]; mf.grids.level = 1
    mf.conv_tol = 1e-11; mf.kernel(); return m, mf

for key, what, tol in [("h2o_default", "water, the page's original restricted Hartree-Fock / STO-3G path", 2e-6), ("h2o_hf_631g", "water, Hartree-Fock / 6-31G", 1e-6),
                       ("h2o_b3lyp_631gs", "water, B3LYP / 6-31G*", 2e-6), ("o2_triplet", "oxygen triplet, unrestricted Hartree-Fock / STO-3G", 1e-6),
                       ("oh", "hydroxyl radical, unrestricted Hartree-Fock / STO-3G", 1e-6), ("h2o_cation", "water cation, unrestricted Hartree-Fock / STO-3G", 1e-6)]:
    c = C[key]; m, mf = scf_of(c)
    chk("total energy on screen equals PySCF: " + what, abs(mf.e_tot - c["Etot"]) < tol, "%.8f vs %.8f Ha, difference %.1e" % (c["Etot"], mf.e_tot, c["Etot"] - mf.e_tot))
    if c["mult"] > 1:
        s2 = mf.spin_square()[0]; chk("  <S^2> equals PySCF", abs(s2 - c["S2"]) < 1e-5, "%.6f vs %.6f" % (c["S2"], s2))
    else:
        n = min(len(c["eps"]), len(mf.mo_energy)); dmax = float(np.max(np.abs(np.array(c["eps"][:n]) - mf.mo_energy[:n])))
        chk("  orbital energies equal PySCF", dmax < 2e-5, "largest difference %.1e Ha" % dmax)

c = C["hcl_mp2_631gs"]; m, mf = scf_of(c); pt = mp.MP2(mf); pt.frozen = 0; pt.kernel()
chk("total energy on screen equals PySCF: hydrogen chloride, MP2 / 6-31G* (all electrons correlated)", abs(pt.e_tot - c["Etot"]) < 2e-6, "%.8f vs %.8f Ha; correlation part %.8f vs %.8f" % (c["Etot"], pt.e_tot, c["Emp2"], pt.e_corr))

with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
    mol, mo_energy, mo_coeff, mo_occ, irrep, spin = molden.load(os.path.join(d, "water_631g.molden"))
mf = scf.RHF(mol); e_file = mf.energy_tot(mf.make_rdm1(mo_coeff, mo_occ)); c = C["h2o_hf_631g"]
chk("Hartree-Fock energy rebuilt by PySCF from the page's 6-31G Molden file equals the energy on screen", abs(e_file - c["Etot"]) < 1e-7, "%.10f vs %.10f Ha" % (e_file, c["Etot"]))

c = C["h2o_opt"]; m, mf = scf_of(c); g = mf.nuc_grad_method().kernel(); v = C["h2o_vib"]
chk("the page's optimised water geometry is a resting shape for PySCF too (Hartree-Fock / STO-3G)", float(np.max(np.abs(g))) < 4.5e-4, "largest PySCF force %.1e hartree/bohr; energy %.8f vs %.8f Ha" % (float(np.max(np.abs(g))), c["Etot"], mf.e_tot))
h = mf.Hessian().kernel(); ha = thermo.harmonic_analysis(m, h); fr = np.sort(ha["freq_wavenumber"].real)
chk("harmonic frequencies on screen equal PySCF's at that geometry", float(np.max(np.abs(fr - np.array(v["freqs"])))) < 2.0, "page %s, PySCF %s cm-1" % (" ".join("%.1f" % x for x in v["freqs"]), " ".join("%.1f" % x for x in fr)))
th = thermo.thermo(mf, ha["freq_au"], 300.0, 101325)
chk("zero-point energy equals PySCF", abs(th["ZPE"][0] - v["zpe"]) < 1e-5, "%.6f vs %.6f Ha" % (v["zpe"], th["ZPE"][0]))
chk("enthalpy above the energy at rest at 300 K equals PySCF", abs((th["H_tot"][0] - th["E0"][0]) - v["th"]["H"]) < 2e-5, "%.6f vs %.6f Ha" % (v["th"]["H"], th["H_tot"][0] - th["E0"][0]))
chk("entropy at 300 K equals PySCF", abs(th["S_tot"][0] * 2625499.64 - v["th"]["S"]) < 0.1, "%.2f vs %.2f J/(mol K)" % (v["th"]["S"], th["S_tot"][0] * 2625499.64))
chk("rotational symmetry number equals PySCF's", int(th["sym_number"][0] if hasattr(th["sym_number"], "__len__") else th["sym_number"]) == int(v["th"]["sigma"]), "page %s" % v["th"]["sigma"])

c = C["oh_vib"]; m, mf = scf_of(c); g = mf.nuc_grad_method().kernel(); ha = thermo.harmonic_analysis(m, mf.Hessian().kernel()); fr = np.sort(ha["freq_wavenumber"].real)
chk("hydroxyl radical (unrestricted): optimised shape is a resting shape for PySCF and the frequency agrees", float(np.max(np.abs(g))) < 4.5e-4 and abs(fr[-1] - c["freqs"][0]) < 2.0, "largest PySCF force %.1e; page %.1f, PySCF %.1f cm-1" % (float(np.max(np.abs(g))), c["freqs"][0], fr[-1]))

print("%d check(s) failed" % len(fails) if fails else "all checks pass")
sys.exit(1 if fails else 0)
