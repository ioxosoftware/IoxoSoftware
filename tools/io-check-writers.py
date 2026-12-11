#!/usr/bin/env python3
"""Checks every file that io.js WRITES by reading it with an established reader: ASE, gemmi, Biopython, RDKit, PySCF and
Python's csv and json modules. Also checks the grid sampler and the Molden writer against PySCF itself:
the density io.js samples from the app's own Hartree-Fock result is compared point by point with PySCF's RHF/STO-3G density,
and the orbitals in the Molden file must reproduce the solver's total energy when PySCF rebuilds it from the file.
A second Molden/cube test uses a PySCF 6-31G* calculation with Cartesian d functions handed to io.js with a deliberately odd
normalisation, to prove the writer puts any engine's functions into the Molden convention.

Run: python3 tools/io-check-writers.py     (needs node, and: pip install ase gemmi biopython rdkit pyscf)"""
import os, sys, json, subprocess, tempfile, csv, io as _io, warnings
import numpy as np
warnings.filterwarnings("ignore")
import ase.io, gemmi
from ase.io.cube import read_cube
from Bio.PDB import PDBParser
from rdkit import Chem, RDLogger
RDLogger.DisableLog("rdApp.*")
from pyscf import gto, scf
from pyscf.tools import molden
from pyscf.data import nist

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, ".."); FIX = os.path.join(ROOT, "tests", "io-fixtures")
OUT = tempfile.mkdtemp(prefix="io-writers-")
rows = []; fails = 0
def row(name, by, ok, detail=""):
    global fails
    rows.append((name, by, "pass" if ok else "FAIL", detail)); fails += 0 if ok else 1
def close(a, b, tol): return np.shape(a) == np.shape(b) and float(np.max(np.abs(np.asarray(a, float) - np.asarray(b, float)))) <= tol if np.size(a) else np.shape(a) == np.shape(b)
def worst(a, b): return float(np.max(np.abs(np.asarray(a, float) - np.asarray(b, float))))

# ---- a PySCF calculation with d functions, exported in the shape of mol.js basis records
def export_pyscf(mol, mf, scale_seed):
    """basis functions as {c, exps, atom, f:[{l,co,idx}]}; the primitive weights 'co' are fitted to PySCF's own function values,
    then each function is multiplied by an arbitrary factor (and its orbital coefficients divided by it) so the writer has to renormalise."""
    rng = np.random.default_rng(scale_seed); shells = []; n = mol.nao; ao = 0; C = np.array(mf.mo_coeff)
    for ib in range(mol.nbas):
        l = mol.bas_angular(ib); exps = mol.bas_exp(ib); nctr = mol.bas_nctr(ib); ia = mol.bas_atom(ib); c = mol.atom_coord(ia)
        lv = [(lx, ly, l - lx - ly) for lx in range(l, -1, -1) for ly in range(l - lx, -1, -1)]   # PySCF Cartesian order
        dirs = rng.standard_normal((14, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]   # points at each primitive's own length scale, so tight ones are fitted well
        pts = c + np.concatenate([dirs * rr / np.sqrt(e) for e in exps for rr in (0.35, 0.8, 1.3)]); vals = mol.eval_gto("GTOval_cart", pts); d = pts - c; r2 = (d ** 2).sum(1)
        for ic in range(nctr):
            sh = dict(c=[float(x) for x in c], exps=[float(e) for e in exps], atom=int(ia), f=[])
            for (lx, ly, lz) in lv:
                Amat = np.array([d[:, 0] ** lx * d[:, 1] ** ly * d[:, 2] ** lz * np.exp(-e * r2) for e in exps]).T
                co, res, rk, sv = np.linalg.lstsq(Amat, vals[:, ao], rcond=None)
                assert np.max(np.abs(Amat @ co - vals[:, ao])) < 1e-9 * np.max(np.abs(vals[:, ao]))
                s = float(rng.uniform(0.3, 3.0)); C[ao, :] /= s
                sh["f"].append(dict(l=[lx, ly, lz], co=[float(x * s) for x in co], idx=ao)); ao += 1
            shells.append(sh)
    assert ao == n
    return dict(atoms=[dict(Z=int(mol.atom_charge(i)), x=float(mol.atom_coord(i)[0]), y=float(mol.atom_coord(i)[1]), z=float(mol.atom_coord(i)[2])) for i in range(mol.natm)],
                basis=dict(n=n, shells=shells), C=[float(x) for x in C.ravel()], eps=[float(e) for e in mf.mo_energy], nocc=int(mol.nelectron // 2))
dmol = gto.M(atom="O 0 0.2217 0; H 0.7568 -0.3643 0; H -0.7568 -0.3643 0", basis="6-31g*", cart=True, verbose=0); dmf = scf.RHF(dmol).run(conv_tol=1e-11)
fmol = gto.M(atom="N 0 0 0.55; N 0 0 -0.55", basis="cc-pvtz", cart=True, verbose=0); fmf = scf.RHF(fmol).run(conv_tol=1e-11)
bj = os.path.join(OUT, "pyscf_basis.json"); json.dump(dict(h2o_631gs=export_pyscf(dmol, dmf, 3), n2_ccpvtz=export_pyscf(fmol, fmf, 5)), open(bj, "w"))
r = subprocess.run(["node", os.path.join(ROOT, "tests", "io-write-samples.js"), OUT, bj], capture_output=True, text=True)
if r.returncode: print(r.stderr); sys.exit(1)
P = lambda f: os.path.join(OUT, f)
meta = json.load(open(P("meta.json")))

# ---- structures: each compared with the reference reader's view of the ORIGINAL fixture
def rd(block_or_path, pdb=False):
    m = Chem.MolFromPDBFile(block_or_path, removeHs=False, sanitize=False, proximityBonding=False) if pdb else Chem.MolFromMolFile(block_or_path, removeHs=False, sanitize=False)
    return m
def rdinfo(m, orders=True):
    return ([a.GetAtomicNum() for a in m.GetAtoms()], m.GetConformer().GetPositions(), [a.GetFormalCharge() for a in m.GetAtoms()],
            sorted((min(b.GetBeginAtomIdx(), b.GetEndAtomIdx()), max(b.GetBeginAtomIdx(), b.GetEndAtomIdx()), b.GetBondTypeAsDouble() if orders else 1.0) for b in m.GetBonds()))
asp0 = rdinfo(rd(os.path.join(FIX, "aspirin_v2000.mol"))); zw0 = rdinfo(rd(os.path.join(FIX, "glycine_zwitterion_v2000.mol"))); big0 = rdinfo(rd(os.path.join(FIX, "alkane_1022_v3000.mol")))
a = ase.io.read(P("aspirin.xyz")); row("XYZ (aspirin)", "ASE", list(a.numbers) == asp0[0] and close(a.positions, asp0[1], 1e-4), "%d atoms, worst %.1e A" % (len(a), worst(a.positions, asp0[1])))
t0 = ase.io.read(os.path.join(FIX, "triclinic_charges.extxyz")); a = ase.io.read(P("tri.extxyz"))
row("extended XYZ (triclinic cell, charges)", "ASE", list(a.numbers) == list(t0.numbers) and close(a.positions, t0.positions, 1e-5) and close(a.cell[:], t0.cell[:], 1e-6) and close(a.get_initial_charges(), t0.get_initial_charges(), 1e-6) and all(a.pbc), "cell worst %.1e A, charges kept, periodic" % worst(a.cell[:], t0.cell[:]))
def gem(path):
    st = gemmi.read_structure(path); st.remove_alternative_conformations(); out = []
    for ch in st[0]:
        for res in ch:
            for at in res: out.append((at.element.atomic_number, at.name, res.name, ch.name, res.seqid.num, res.het_flag, int(at.charge), round(at.pos.x, 3), round(at.pos.y, 3), round(at.pos.z, 3)))
    return st, out
s0, g0 = gem(os.path.join(FIX, "peptide.pdb")); s1, g1 = gem(P("peptide.pdb"))
same = len(g0) == len(g1) and all(x[:7] == y[:7] and max(abs(x[k] - y[k]) for k in (7, 8, 9)) < 1.5e-3 for x, y in zip(g0, g1))
row("PDB (peptide: names, residues, chains, HETATM, charges, cell)", "gemmi", same and abs(s1.cell.beta - s0.cell.beta) < 1e-6 and abs(s1.cell.a - s0.cell.a) < 1e-6, "%d atoms, every field equal" % len(g1))
b = list(PDBParser(QUIET=True).get_structure("x", P("peptide.pdb")).get_atoms())
row("PDB (peptide)", "Biopython", len(b) == len(g0) and sorted(x.element.capitalize() for x in b) == sorted(gemmi.Element(x[0]).name for x in g0), "%d atoms, elements equal" % len(b))
# large structures without atom names: a reader that tells the atoms of a residue apart by name must still see every one of them
for f, n, nm in (("hemoglobin_builtin.pdb", 4556, "PDB (built-in haemoglobin, 4,556 atoms without names)"), ("cu_block.pdb", 6912, "PDB (copper block, 6,912 atoms without names)")):
    bb = list(PDBParser(QUIET=True).get_structure("x", P(f)).get_atoms()); aa = ase.io.read(P(f)); gg = gem(P(f))[1]
    row(nm, "Biopython, ASE, gemmi", len(bb) == n and len(aa) == n and len(gg) == n, "%d, %d and %d atoms read" % (len(bb), len(aa), len(gg)))
m = rd(P("aspirin.pdb"), pdb=True); i = rdinfo(m, orders=False)
row("PDB (aspirin with CONECT)", "RDKit", i[0] == asp0[0] and close(i[1], asp0[1], 6e-4) and [x[:2] for x in i[3]] == [x[:2] for x in asp0[3]], "%d atoms, %d bonds" % (len(i[0]), len(i[3])))
for f, ref, nm in (("zwit_v2000.mol", zw0, "MOL V2000 (zwitterion: charges, bond orders)"), ("zwit_v3000.mol", zw0, "MOL V3000 (same)"), ("big_v3000.mol", big0, "MOL V3000 (1022 atoms, chosen automatically)")):
    i = rdinfo(rd(P(f))); row(nm, "RDKit", i[0] == ref[0] and close(i[1], ref[1], 6e-5) and i[2] == ref[2] and i[3] == ref[3], "%d atoms, %d bonds, charges %s" % (len(i[0]), len(i[3]), sorted(set(i[2]))))
sup = list(Chem.SDMolSupplier(P("two.sdf"), removeHs=False, sanitize=False)); i = rdinfo(sup[1]) if len(sup) == 2 and sup[1] else None
row("SDF (two records, data field)", "RDKit", len(sup) == 2 and i and i[0] == zw0[0] and i[3] == zw0[3] and sup[0].GetProp("source") == "Atom Terminal test", "2 records, property read back")
try:
    Chem.SanitizeMol(rd(P("zwit_v2000.mol"))); row("MOL passes RDKit chemistry checks (valence, charges)", "RDKit sanitise", True, "no complaint")
except Exception as e: row("MOL passes RDKit chemistry checks", "RDKit sanitise", False, str(e)[:80])
def cifcmp(f, src, name, rep=None):
    a0 = ase.io.read(os.path.join(FIX, src)); a0 = a0.repeat(rep) if rep else a0; a1 = ase.io.read(P(f)); ss = gemmi.read_small_structure(P(f))
    sp0 = a0.get_scaled_positions(); sp1 = a1.get_scaled_positions(); ok = len(a0) == len(a1) and close(a0.cell.cellpar(), a1.cell.cellpar(), 1e-4); w = 0
    if ok:
        used = set()
        for z, p in zip(a0.numbers, sp0):
            d = sp1 - p; d -= np.round(d); dist = np.linalg.norm(d @ a1.cell[:], axis=1); dist[[k for k in range(len(a1)) if a1.numbers[k] != z or k in used]] = 9
            k = int(np.argmin(dist)); used.add(k); w = max(w, dist[k])
    row(name, "ASE and gemmi", ok and w < 1e-4 and len(ss.sites) == len(a0), "%d atoms, worst %.1e A, gemmi sees %d sites" % (len(a1), w, len(ss.sites)))
cifcmp("quartz.cif", "x_quartz.cif", "CIF (quartz, written as P1 full cell)"); cifcmp("tri.cif", "triclinic_charges.extxyz", "CIF (triclinic)"); cifcmp("spinel222.cif", "x_spinel.cif", "CIF (spinel repeated 2x2x2, 448 atoms)", (2, 2, 2))
c0 = ase.io.read(os.path.join(FIX, "cu.extxyz")); a = ase.io.read(P("cu.lmp"), format="lammps-data", atom_style="atomic")
row("LAMMPS data (fcc Cu, style atomic)", "ASE", list(a.numbers) == list(c0.numbers) and close(a.positions, c0.positions, 1e-6) and close(a.cell[:], c0.cell[:], 1e-6), "%d atoms, elements from masses" % len(a))
a = ase.io.read(P("tri.lmp"), format="lammps-data", atom_style="charge")
row("LAMMPS data (triclinic, style charge)", "ASE", list(a.numbers) == list(t0.numbers) and close(a.cell.cellpar(), t0.cell.cellpar(), 1e-5) and close(a.get_scaled_positions(), t0.get_scaled_positions(), 1e-6) and close(a.get_initial_charges(), t0.get_initial_charges(), 1e-6), "cell lengths and angles, fractional positions, charges equal")
a = ase.io.read(P("aspirin_box.lmp"), format="lammps-data", atom_style="atomic")
row("LAMMPS data (molecule in a padded box)", "ASE", sorted(a.numbers) == sorted(asp0[0]) and close(a.positions, asp0[1], 1e-4), "%d atoms" % len(a))

# ---- cube files and the grid sampler against PySCF
B = nist.BOHR
at = meta["h2o"]["atoms"]; mol = gto.M(atom=[[x["Z"], (x["x"], x["y"], x["z"])] for x in at], unit="Bohr", basis="sto-3g", verbose=0); mf = scf.RHF(mol).run(conv_tol=1e-11)
def cube_points(c):
    n = c["data"].shape; o = np.array(c["origin"]) / B; span = np.array(c["spacing"]) / B
    I, J, K = np.meshgrid(*[np.arange(k) for k in n], indexing="ij"); return o + I[..., None] * span[0] + J[..., None] * span[1] + K[..., None] * span[2]
def rho_on(mol, mf, pts): ao = mol.eval_gto("GTOval_cart" if mol.cart else "GTOval_sph", pts.reshape(-1, 3)); return np.einsum("pi,ij,pj->p", ao, mf.make_rdm1(), ao).reshape(pts.shape[:-1])
with open(P("h2o_density.cube")) as f: c = read_cube(f)
pts = cube_points(c); ref = rho_on(mol, mf, pts)
row("cube file layout (H2O density)", "ASE", list(c["atoms"].numbers) == [8, 1, 1] and close(c["atoms"].positions / B, [[x["x"], x["y"], x["z"]] for x in at], 2e-6), "grid %s, atoms in place" % "x".join(map(str, c["data"].shape)))
row("sampled density of the app's RHF/STO-3G water vs PySCF RHF/STO-3G", "PySCF " + __import__("pyscf").__version__, worst(c["data"], ref) < 5e-5 * float(ref.max()) + 2e-6, "worst difference %.1e e/bohr^3 (peak %.2f); file keeps 6 figures" % (worst(c["data"], ref), ref.max()))
with open(P("h2o_homo.cube")) as f: c = read_cube(f, read_data=True)
ao = mol.eval_gto("GTOval_sph", cube_points(c).reshape(-1, 3)); psi = (ao @ mf.mo_coeff[:, mol.nelectron // 2 - 1]).reshape(c["data"].shape); d = c["data"].reshape(psi.shape)
row("sampled HOMO of water vs PySCF (sign is arbitrary)", "PySCF", min(worst(d, psi), worst(d, -psi)) < 2e-5, "worst difference %.1e bohr^-3/2" % min(worst(d, psi), worst(d, -psi)))
for key, m2, f2 in (("h2o_631gs", dmol, dmf), ("n2_ccpvtz", fmol, fmf)):
    with open(P(key + "_density.cube")) as f: c = read_cube(f)
    ref = rho_on(m2, f2, cube_points(c)); row("sampled density, %s (Cartesian %s functions, odd normalisation in)" % (key, "d" if "631" in key else "d and f"), "PySCF", worst(c["data"], ref) < 5e-5 * float(ref.max()) + 2e-6, "worst difference %.1e e/bohr^3 (peak %.1f)" % (worst(c["data"], ref), ref.max()))

# ---- Molden files read back by PySCF
def molden_check(fn, Eref, name, eps_ref):
    m2, mo_e, mo_c, mo_occ, irrep, spin = molden.load(P(fn)); S = m2.intor("int1e_ovlp"); orth = worst(mo_c.T @ S @ mo_c, np.eye(mo_c.shape[1]))
    dm = (mo_c * mo_occ) @ mo_c.T; E = scf.RHF(m2).energy_tot(dm=dm)
    row(name, "PySCF molden.load", orth < 2e-6 and abs(E - Eref) < 2e-7 and close(mo_e, eps_ref, 1e-8) and abs(mo_occ.sum() - m2.nelectron) < 1e-9, "orbitals orthonormal to %.0e; energy rebuilt from the file %.8f vs %.8f Ha (diff %.0e)" % (orth, E, Eref, abs(E - Eref)))
    return E
E = molden_check("h2o.molden", meta["h2o"]["Etot"], "Molden (water, the app's own RHF/STO-3G orbitals)", meta["h2o"]["eps"])
row("for information: the app's energy for this water vs PySCF RHF/STO-3G", "PySCF", abs(meta["h2o"]["Etot"] - mf.e_tot) < 1e-5, "app %.7f, PySCF %.7f Ha (diff %.1e)" % (meta["h2o"]["Etot"], mf.e_tot, abs(meta["h2o"]["Etot"] - mf.e_tot)))
molden_check("h2o_631gs.molden", dmf.e_tot, "Molden (water 6-31G*, Cartesian d, odd normalisation in)", dmf.mo_energy)
molden_check("n2_ccpvtz.molden", fmf.e_tot, "Molden (N2 cc-pVTZ, Cartesian d and f, odd normalisation in)", fmf.mo_energy)

# ---- CSV and scene JSON
want = [["time (fs)", "energy, total (Ha)", "note"], ["0", "-74.9659", "start"], ["0.5", "-74.9661", 'a "quoted" note'], ["1", "", "multi\nline"]]
got = list(csv.reader(open(P("chart_plain.csv"), newline=""))); row("CSV (commas, quotes and line breaks inside cells)", "Python csv", got == want, "%d rows read back exactly" % len(got))
txt = open(P("chart.csv")).read(); head = [l for l in txt.split("\n") if l.startswith("# ")]; body = "\n".join(l for l in txt.split("\n")[len(head):])
row("CSV with provenance comment lines", "Python csv", len(head) == 2 and list(csv.reader(_io.StringIO(body))) == want, "2 comment lines, then the same table")
j = json.load(open(P("scene.json"))); row("scene record", "Python json", j["format"] == "atom-terminal-scene" and j["provenance"]["date"] == "2026-12-10" and j["provenance"]["app"] == "Atom Terminal" and len(j["structure"]["Z"]) == len(g0) and len(j["structure"]["xyz"]) == 3 * len(g0), "valid JSON, provenance block present, %d atoms" % len(j["structure"]["Z"]))

w = [max(len(r[k]) for r in rows) for k in (0, 1)]
print("\n--- files written by io.js, read by reference programs ---")
for r in rows: print(r[0].ljust(w[0]) + "  " + r[1].ljust(w[1]) + "  " + r[2] + "    " + r[3])
print("\n%d of %d writer checks pass" % (len(rows) - fails, len(rows)))
if "--json" in sys.argv:
    # For the validation suite (tests/validation): keep the verdict of every check together with the SHA-256 of each file io.js wrote,
    # so that the suite, which runs without Python, can prove that io.js still writes exactly the files that were read here.
    import hashlib, importlib.metadata as md
    own = sorted(f for f in os.listdir(OUT) if f not in ("pyscf_basis.json", "meta.json") and not f.startswith(("h2o_631gs", "n2_ccpvtz")))
    json.dump(dict(generator="tools/io-check-writers.py",
                   about="Every kind of file io.js writes, read back by reference programs. 'files' are the SHA-256 of the samples that tests/io-write-samples.js writes without Python input; the samples made from a PySCF calculation (6-31G* and cc-pVTZ Molden and cube files) are checked when this file is generated only.",
                   checks=[dict(name=r[0], by=r[1], result=r[2], detail=r[3]) for r in rows],
                   files={f: hashlib.sha256(open(P(f), "rb").read()).hexdigest() for f in own}),
              open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)
sys.exit(1 if fails else 0)
