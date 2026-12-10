#!/usr/bin/env python3
"""Builds the fixture files and reference answers for tests/io-test.js.

Every reference answer comes from an established reader, never from io.js itself:
  ASE (ase.io), gemmi, Biopython (Bio.PDB), RDKit and PySCF, all from PyPI.
Structures come from data shipped in those packages (ASE's G2 molecule set and bulk lattice constants) or are
generated with them (RDKit conformers, gemmi space-group operators). Lattice constants typed in below are test
inputs only; nothing in the app shows them.

Run:  pip install ase gemmi biopython rdkit pyscf ; python3 tools/io-make-reference.py
Writes tests/io-fixtures/* and tests/io-fixtures/reference.json. Deterministic (fixed seeds)."""
import json, os, io, sys, warnings
import numpy as np
warnings.filterwarnings("ignore")
import ase, ase.io, ase.build, ase.data
from ase import Atoms
from ase.collections import g2
import gemmi
import Bio
from Bio.PDB import PDBParser, MMCIFParser, MMCIFIO
import rdkit
from rdkit import Chem
from rdkit.Chem import AllChem
from rdkit import RDLogger
RDLogger.DisableLog("rdApp.*")

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.path.join(HERE, "..", "tests", "io-fixtures")
os.makedirs(FIX, exist_ok=True)
CASES = []
R = lambda a, d=5: [[round(float(x), d) for x in row] for row in np.asarray(a).reshape(-1, 3)]

def put(name, text):
    with open(os.path.join(FIX, name), "w", newline="") as f:
        f.write(text)
    return os.path.join(FIX, name)

def case(name, file, fmt, by, ref, opts=None, match="ordered", tol=2e-4, note="", expect=None):
    CASES.append(dict(name=name, file=file, format=fmt, by=by, ref=ref, opts=opts or {}, match=match, tol=tol, note=note, expect=expect or {}))

def ref_ase(a, cell=False, charges=False):
    r = dict(Z=[int(z) for z in a.numbers], pos=R(a.positions))
    if cell: r["cell"] = R(a.cell[:], 6)
    if charges: r["charge"] = [round(float(q), 5) for q in a.get_initial_charges()]
    return r

def ase_text(a, fmt, **kw):
    b = io.StringIO(); ase.io.write(b, a, format=fmt, **kw); return b.getvalue()

VER = dict(ase=ase.__version__, gemmi=gemmi.__version__, biopython=Bio.__version__, rdkit=rdkit.__version__)
A, G, B, RD = "ASE " + VER["ase"], "gemmi " + VER["gemmi"], "Biopython " + VER["biopython"], "RDKit " + VER["rdkit"]

# ---------------------------------------------------------------- XYZ
for nm in ["H2O", "C6H6", "CH3CH2OH", "SiH4", "LiF"]:
    m = g2[nm]; t = ase_text(m, "xyz"); f = put("g2_%s.xyz" % nm, t)
    case("xyz " + nm + " (ASE G2 set)", "g2_%s.xyz" % nm, "xyz", A, ref_ase(ase.io.read(f)))
h2o = g2["H2O"]; t = ase_text(h2o, "xyz")
# real-world damage: CRLF, tabs, atomic numbers, upper case, Fortran exponents, labels, no count line, short file, blank lines
put("bad_crlf_tabs.xyz", t.replace("\n", "\r\n").replace("   ", "\t"))
case("xyz CRLF line ends and tabs", "bad_crlf_tabs.xyz", "xyz", A + " (intact file)", ref_ase(h2o))
bz = g2["C6H6"]
put("bad_numbers.xyz", "%d\nbenzene by atomic number\n" % len(bz) + "".join("%d %.8f %.8f %.8f\n" % (z, *p) for z, p in zip(bz.numbers, bz.positions)))
case("xyz atomic numbers instead of symbols", "bad_numbers.xyz", "xyz", A + " (intact file)", ref_ase(bz))
put("bad_case_labels.xyz", "%d\n\n" % len(bz) + "".join("%s%d  %sD+00 %sD+00 %sD+00  extra 1\n" % (s.upper(), i + 1, *["%.8f" % x for x in p]) for i, (s, p) in enumerate(zip(bz.get_chemical_symbols(), bz.positions))))
case("xyz upper-case labels, Fortran D exponents, extra columns", "bad_case_labels.xyz", "xyz", A + " (intact file)", ref_ase(bz))
put("bad_nocount.xyz", "".join("%s, %.8f, %.8f, %.8f\n" % (s, *p) for s, p in zip(h2o.get_chemical_symbols(), h2o.positions)))
case("xyz no count line, comma separated", "bad_nocount.xyz", "xyz", A + " (intact file)", ref_ase(h2o), expect=dict(warn=1))
put("bad_short.xyz", "12\nbenzene cut short\n" + "\n".join(t for t in ase_text(bz, "xyz").split("\n")[2:9]) + "\n")
case("xyz cut short (12 promised, 7 present)", "bad_short.xyz", "xyz", A + " (intact file, first 7 atoms)", dict(Z=[int(z) for z in bz.numbers[:7]], pos=R(bz.positions[:7])), expect=dict(warn=1))
put("bad_blank_dummy.xyz", "\n\n4\nwater with a dummy atom\nO 0.0 0.0 0.119262\n\nX 0 0 0\nH 0.0 0.763239 -0.477047\nH 0.0 -0.763239 -0.477047\n\n\n")
case("xyz blank lines and a dummy atom", "bad_blank_dummy.xyz", "xyz", A + " (intact file)", ref_ase(h2o), expect=dict(warn=1))
# trajectory
frames = []
rng = np.random.default_rng(1)
for k in range(4):
    m = g2["CH3CH2OH"].copy(); m.positions += 0.05 * k * rng.standard_normal(m.positions.shape); frames.append(m)
put("traj.xyz", ase_text(frames, "xyz"))
back = ase.io.read(os.path.join(FIX, "traj.xyz"), index=":")
for k in (0, 3):
    case("xyz trajectory frame %d of 4" % (k + 1), "traj.xyz", "xyz", A, ref_ase(back[k]), opts=dict(index=k), expect=dict(count=4))
# extended XYZ: periodic, triclinic, charges
cu = ase.build.bulk("Cu", "fcc", cubic=True).repeat((2, 2, 1))
put("cu.extxyz", ase_text(cu, "extxyz"))
case("extxyz fcc Cu supercell with Lattice", "cu.extxyz", "xyz", A, ref_ase(ase.io.read(os.path.join(FIX, "cu.extxyz")), cell=True))
tri = Atoms("NaClNaCl", scaled_positions=[[0, 0, 0], [.5, .5, .5], [.25, .1, .7], [.8, .3, .2]], cell=[5.1, 6.2, 7.3, 80, 95, 103], pbc=True)
tri.set_initial_charges([1, -1, 1, -1]); tri.arrays["forces"] = rng.standard_normal((4, 3))
put("triclinic_charges.extxyz", ase_text(tri, "extxyz", columns=["symbols", "forces", "positions", "initial_charges"]))
back = ase.io.read(os.path.join(FIX, "triclinic_charges.extxyz"))
case("extxyz triclinic, columns reordered, charges", "triclinic_charges.extxyz", "xyz", A, ref_ase(back, cell=True, charges=True))

# ---------------------------------------------------------------- MOL / SDF
def rd_mol(smiles, seed=7, embed=True):
    m = Chem.AddHs(Chem.MolFromSmiles(smiles))
    if embed:
        AllChem.EmbedMolecule(m, randomSeed=seed); AllChem.MMFFOptimizeMolecule(m)
    else:
        AllChem.Compute2DCoords(m)
    return m
def ref_rd(m):
    c = m.GetConformer().GetPositions()
    r = dict(Z=[a.GetAtomicNum() for a in m.GetAtoms()], pos=R(c, 4), charge=[a.GetFormalCharge() for a in m.GetAtoms()],
             bonds=sorted([min(b.GetBeginAtomIdx(), b.GetEndAtomIdx()), max(b.GetBeginAtomIdx(), b.GetEndAtomIdx()), b.GetBondTypeAsDouble()] for b in m.GetBonds()))
    return r
MOLS = dict(aspirin="CC(=O)Oc1ccccc1C(=O)O", caffeine="Cn1cnc2c1c(=O)n(C)c(=O)n2C", glycine_zwitterion="[NH3+]CC(=O)[O-]", acetonitrile="CC#N", sulfate="[O-]S(=O)(=O)[O-]", heavy_water="[2H]O[2H]")
rdm = {}
for nm, smi in MOLS.items():
    m = rd_mol(smi); rdm[nm] = m
    for v3 in (False, True):
        blk = Chem.MolToMolBlock(m, forceV3000=v3); fn = "%s_%s.mol" % (nm, "v3000" if v3 else "v2000"); put(fn, blk)
        back = Chem.MolFromMolBlock(blk, removeHs=False, sanitize=False)
        case("mol %s %s" % ("V3000" if v3 else "V2000", nm), fn, "mol", RD, ref_rd(back), tol=2e-4)
# guessed bonds must reproduce RDKit's connectivity for ordinary organic molecules
for nm in ("aspirin", "caffeine", "glycine_zwitterion", "acetonitrile"):
    case("bonds guessed by distance: " + nm, "%s_v2000.mol" % nm, "mol", RD + " (connectivity)", ref_rd(Chem.MolFromMolBlock(Chem.MolToMolBlock(rdm[nm]), removeHs=False, sanitize=False)), opts=dict(_guessBonds=True))
# SDF with several records and data fields, both versions
for v3 in (False, True):
    b = io.StringIO(); w = Chem.SDWriter(b); w.SetForceV3000(v3)
    for nm in ("aspirin", "caffeine", "sulfate"):
        m = rdm[nm]; m.SetProp("_Name", nm); m.SetProp("SMILES", MOLS[nm]); m.SetProp("NOTE", "line one\nline two"); w.write(m)
    w.close(); fn = "three_%s.sdf" % ("v3000" if v3 else "v2000"); put(fn, b.getvalue())
    sup = Chem.SDMolSupplier(os.path.join(FIX, fn), removeHs=False, sanitize=False)
    for k, m in enumerate(sup):
        if k == 1: continue
        case("sdf %s record %d of 3" % ("V3000" if v3 else "V2000", k + 1), fn, "sdf", RD, ref_rd(m), opts=dict(index=k), expect=dict(count=3, title=m.GetProp("_Name"), props=dict(SMILES=m.GetProp("SMILES"))))
# more than 999 atoms: RDKit switches to V3000 by itself
big = rd_mol("C" * 340, embed=False); blk = Chem.MolToMolBlock(big); assert "V3000" in blk; put("alkane_1022_v3000.mol", blk)
case("mol V3000 with 1022 atoms", "alkane_1022_v3000.mol", "mol", RD, ref_rd(Chem.MolFromMolBlock(blk, removeHs=False, sanitize=False)))
# damage
asp = Chem.MolToMolBlock(rdm["aspirin"]); L = asp.split("\n"); ref = ref_rd(Chem.MolFromMolBlock(asp, removeHs=False, sanitize=False))
put("bad_noend_crlf.mol", "\r\n".join(L[:-2]) + "\r\n")
case("mol without M END, CRLF", "bad_noend_crlf.mol", "mol", RD + " (intact file)", ref, expect=dict(warn=1))
na = len(ref["Z"]); cut = "\n".join(L[:4 + na + 5]) + "\n"
put("bad_truncated_bonds.mol", cut)
r2 = dict(ref); r2["bonds"] = sorted([min(int(l[0:3]), int(l[3:6])) - 1, max(int(l[0:3]), int(l[3:6])) - 1, float(int(l[6:9]))] for l in L[4 + na:4 + na + 5])
case("mol cut off inside the bond table", "bad_truncated_bonds.mol", "mol", RD + " (intact file, first 5 bonds)", r2, expect=dict(warn=1))
loose = L[:3] + ["%d %d 0 0 0 0 0 0 0 0 V2000" % (na, len(ref["bonds"]))] + [" ".join(l.split()) for l in L[4:4 + na + len(ref["bonds"])]] + ["M  END"]
put("bad_free_format.mol", "\n".join(loose) + "\n")
case("mol with free-format (not column-aligned) tables", "bad_free_format.mol", "mol", RD + " (intact file)", ref)
rg = Chem.MolToMolBlock(rdm["acetonitrile"]).split("\n"); rref = ref_rd(Chem.MolFromMolBlock("\n".join(rg), removeHs=False, sanitize=False))
rg[4] = rg[4][:31] + "R# " + rg[4][34:]   # first atom becomes an R group placeholder
put("bad_rgroup.mol", "\n".join(rg))
keep = list(range(1, len(rref["Z"])))
case("mol with an R-group placeholder atom", "bad_rgroup.mol", "mol", RD + " (intact file, minus the placeholder)", dict(Z=[rref["Z"][i] for i in keep], pos=[rref["pos"][i] for i in keep], charge=[rref["charge"][i] for i in keep], bonds=sorted([a - 1, b - 1, o] for a, b, o in rref["bonds"] if a != 0 and b != 0)), expect=dict(warn=1))

# ---------------------------------------------------------------- PDB / mmCIF
pep = Chem.AddHs(Chem.MolFromSequence("ACDGHKWY"), addCoords=False, addResidueInfo=True)
AllChem.EmbedMolecule(pep, randomSeed=11)
pdb0 = [l for l in Chem.MolToPDBBlock(pep, flavor=2).split("\n") if l.startswith("ATOM")]   # flavor 2: no CONECT
pdb0.sort(key=lambda l: int(l[22:26]))   # RDKit lists hydrogens last; real files keep each residue together
def shift(l, dx, dy=0, dz=0):
    x, y, z = float(l[30:38]) + dx, float(l[38:46]) + dy, float(l[46:54]) + dz
    return l[:30] + "%8.3f%8.3f%8.3f" % (x, y, z) + l[54:]
def atom_line(rec, serial, name4, alt, res, chain, seq, x, y, z, occ, b, el, chg="  "):
    return "%-6s%5d %-4s%1s%3s %1s%4d    %8.3f%8.3f%8.3f%6.2f%6.2f          %2s%2s" % (rec, serial, name4, alt, res, chain, seq, x, y, z, occ, b, el, chg)
def build_model(dx):
    out = []; n = 0
    for l in pdb0:
        seq = int(l[22:26]); l = shift(l, dx)
        if seq == 3:   # residue 3 (ASP) in two alternative positions
            n += 1; out.append(l[:6] + "%5d" % n + l[11:16] + "A" + l[17:54] + "  0.60" + l[60:])
            n += 1; b = shift(l, 0.3, 0.2, -0.1); out.append(b[:6] + "%5d" % n + b[11:16] + "B" + b[17:54] + "  0.40" + b[60:])
        else:
            n += 1; out.append(l[:6] + "%5d" % n + l[11:])
    n += 1; out.append("TER   %5d      TYR A   8" % n)
    # a second chain: a nucleotide fragment whose atom names carry primes (they must be quoted in mmCIF)
    for nm, el, p in [(" P  ", "P", (20.1, 3.2, 1.0)), (" O5'", "O", (21.3, 3.9, 1.6)), (" C5'", "C", (22.5, 3.2, 1.9)), (" C4'", "C", (23.6, 4.2, 2.3)), (" O4'", "O", (24.0, 5.0, 1.2)), (" N9 ", "N", (25.9, 6.3, 0.4))]:
        n += 1; out.append(atom_line("ATOM", n, nm, " ", " DA", "B", 1, p[0] + dx, p[1], p[2], 1.0, 20.0, el))
    n += 1; out.append("TER   %5d       DA B   1" % n)
    het = [("ZN  ", " ZN", "C", 101, (5.0, 5.0, 5.0), "ZN", "2+"), ("CA  ", " CA", "C", 102, (-6.0, 2.0, 1.0), "CA", "2+"), (" CL ", " CL", "C", 103, (2.0, -7.0, 3.0), "CL", "1-"),
           ("FE  ", "HEM", "C", 104, (9.0, 9.0, 9.0), "FE", "  "), (" NA ", "HEM", "C", 104, (9.9, 9.0, 9.8), " N", "  "),
           (" O  ", "HOH", "D", 201, (8.0, 1.0, -3.0), " O", "  "), (" O  ", "HOH", "D", 202, (-3.0, 8.5, 2.0), " O", "  ")]
    for nm, res, ch, seq, p, el, chg in het:
        n += 1; out.append(atom_line("HETATM", n, nm, " ", res, ch, seq, p[0] + dx, p[1], p[2], 1.0, 30.0, el.strip().rjust(2), chg))
    return out
head = ["HEADER    TEST PEPTIDE                            01-JAN-00   1TST", "TITLE     EIGHT-RESIDUE PEPTIDE BUILT BY RDKIT, WITH LIGANDS, FOR PARSER TESTS",
        "REMARK 350 BIOMOLECULE: 1", "REMARK 350 APPLY THE FOLLOWING TO CHAINS: A, B",
        "REMARK 350   BIOMT1   1  1.000000  0.000000  0.000000        0.00000", "REMARK 350   BIOMT2   1  0.000000  1.000000  0.000000        0.00000", "REMARK 350   BIOMT3   1  0.000000  0.000000  1.000000        0.00000",
        "REMARK 350   BIOMT1   2 -1.000000  0.000000  0.000000       30.00000", "REMARK 350   BIOMT2   2  0.000000 -1.000000  0.000000       12.50000", "REMARK 350   BIOMT3   2  0.000000  0.000000  1.000000        0.00000",
        "CRYST1   40.000   50.000   60.000  90.00 100.00  90.00 P 1 21 1      2"]
full = head + ["MODEL        1"] + build_model(0) + ["ENDMDL", "MODEL        2"] + build_model(1.5) + ["ENDMDL", "END"]
put("peptide.pdb", "\n".join(full) + "\n")
ELZ = {s.upper(): z for z, s in enumerate(ase.data.chemical_symbols)}
def ref_gemmi(path, model=0, assembly=False, fmt=None):
    st = gemmi.read_structure(path, format=fmt) if fmt else gemmi.read_structure(path)
    st.remove_alternative_conformations()
    mdl = st[model]
    if assembly:
        mdl = gemmi.make_assembly(st.assemblies[0], mdl, gemmi.HowToNameCopiedChain.AddNumber)
    r = dict(Z=[], pos=[], name=[], res=[], chain=[], resSeq=[], hetero=[], charge=[])
    for ch in mdl:
        for res in ch:
            for at in res:
                r["Z"].append(at.element.atomic_number); r["pos"].append([round(at.pos.x, 4), round(at.pos.y, 4), round(at.pos.z, 4)]); r["name"].append(at.name); r["res"].append(res.name)
                r["chain"].append(ch.name); r["resSeq"].append(res.seqid.num); r["hetero"].append(1 if res.het_flag == "H" else 0); r["charge"].append(int(at.charge))
    c = st.cell
    r["cellpar"] = [round(v, 4) for v in (c.a, c.b, c.c, c.alpha, c.beta, c.gamma)]
    r["models"] = len(st)
    return r
def ref_bio(path, cif=False, model=0):
    s = (MMCIFParser(QUIET=True) if cif else PDBParser(QUIET=True)).get_structure("x", path)
    ats = list(list(s)[model].get_atoms())   # Biopython keeps the highest-occupancy alternative
    return dict(Z=[ELZ[a.element.upper()] for a in ats], pos=R([a.coord for a in ats], 3))
pp = os.path.join(FIX, "peptide.pdb")
g1 = ref_gemmi(pp); assert g1["models"] == 2
case("pdb peptide: model 1, altlocs, ligands, ions, cell", "peptide.pdb", "pdb", G, g1, tol=2e-3, expect=dict(count=2, cell=True, fields=["name", "res", "chain", "resSeq", "hetero", "charge"]))
case("pdb peptide: same file read by Biopython", "peptide.pdb", "pdb", B, ref_bio(pp), match="set", tol=2e-3)
case("pdb peptide: model 2", "peptide.pdb", "pdb", G, ref_gemmi(pp, 1), opts=dict(index=1), tol=2e-3, expect=dict(fields=["name", "res", "chain", "resSeq"]))
ga = ref_gemmi(pp, 0, assembly=True)
case("pdb peptide: biological assembly from REMARK 350", "peptide.pdb", "pdb", G + " (make_assembly)", dict(Z=ga["Z"], pos=ga["pos"]), opts=dict(assembly=True), match="set", tol=2e-3)
# the same file with the element and charge columns cut off, as many old or hand-made files are
put("peptide_noelement.pdb", "\n".join(l[:66] if l.startswith(("ATOM", "HETATM")) else l for l in full) + "\n")
case("pdb without element columns (elements from atom names)", "peptide_noelement.pdb", "pdb", G + " (intact file)", dict(Z=g1["Z"], pos=g1["pos"]), tol=2e-3, expect=dict(warn=1))
# free-format "PDB" as written by scripts: columns not aligned
def loose_line(l):
    return " ".join([l[:6].strip(), l[6:11].strip(), l[12:16].strip(), l[17:20].strip(), l[21].strip() or "A", l[22:26].strip(), l[30:38].strip(), l[38:46].strip(), l[46:54].strip(), l[54:60].strip(), l[60:66].strip(), l[76:78].strip()])
m1 = [l for l in build_model(0) if l.startswith(("ATOM", "HETATM")) and l[16] in " A"]
put("peptide_loose.pdb", "\n".join(loose_line(l) for l in m1) + "\nEND\n")
case("pdb with columns not aligned (space separated)", "peptide_loose.pdb", "pdb", G + " (intact file)", dict(Z=g1["Z"], pos=g1["pos"], resSeq=g1["resSeq"], chain=g1["chain"]), tol=2e-3, expect=dict(warn=1, fields=["resSeq", "chain"]))
# no MODEL records, CRLF, junk lines, no END
put("peptide_plain_crlf.pdb", "\r\n".join(["REMARK junk line that is not a record at all", "FOO BAR"] + build_model(0)) + "\r\n")
case("pdb with CRLF, unknown records, no END", "peptide_plain_crlf.pdb", "pdb", G + " (intact file)", dict(Z=g1["Z"], pos=g1["pos"]), tol=2e-3)
# CONECT bonds
asp_pdb = Chem.MolToPDBBlock(rdm["aspirin"]); put("aspirin_conect.pdb", asp_pdb)
back = Chem.MolFromPDBBlock(asp_pdb, removeHs=False, sanitize=False, proximityBonding=False)
rr = ref_rd(back); rr["bonds"] = [[a, b, 1.0] for a, b, o in rr["bonds"]]; rr["pos"] = R(back.GetConformer().GetPositions(), 3); del rr["charge"]
case("pdb small molecule with CONECT bonds", "aspirin_conect.pdb", "pdb", RD + " (CONECT only)", rr, tol=2e-3)
# mmCIF written by gemmi (and re-read by gemmi and Biopython)
st = gemmi.read_structure(pp); st.setup_entities(); st.assign_label_seq_id()
doc = st.make_mmcif_document(); put("peptide_gemmi.cif", doc.as_string())
cp = os.path.join(FIX, "peptide_gemmi.cif")
gc = ref_gemmi(cp)
case("mmcif written by gemmi: model 1, altlocs, quoted names", "peptide_gemmi.cif", "mmcif", G, gc, tol=2e-3, expect=dict(count=2, cell=True, fields=["name", "res", "chain", "resSeq", "hetero", "charge"]))
case("mmcif written by gemmi: read by Biopython", "peptide_gemmi.cif", "mmcif", B, ref_bio(cp, cif=True), match="set", tol=2e-3)
case("mmcif written by gemmi: model 2", "peptide_gemmi.cif", "mmcif", G, ref_gemmi(cp, 1), opts=dict(index=1), tol=2e-3)
gca = ref_gemmi(cp, 0, assembly=True)
case("mmcif biological assembly (pdbx_struct_assembly_gen)", "peptide_gemmi.cif", "mmcif", G + " (make_assembly)", dict(Z=gca["Z"], pos=gca["pos"]), opts=dict(assembly=True), match="set", tol=2e-3)
# mmCIF written by Biopython: different column set and quoting
s = MMCIFParser(QUIET=True).get_structure("x", cp); w = MMCIFIO(); w.set_structure(s); w.save(os.path.join(FIX, "peptide_biopython.cif"))
bp = os.path.join(FIX, "peptide_biopython.cif")
case("mmcif written by Biopython, read by gemmi", "peptide_biopython.cif", "mmcif", G, ref_gemmi(bp, fmt=gemmi.CoorFormat.Mmcif), match="set", tol=2e-3)
# mmCIF with multi-line text values, comments, a loop in one line and odd spacing
txt = doc.as_string().replace("data_", "# a comment before the block\ndata_", 1)
txt = txt.replace("_struct.title", "_struct.long_note\n;A text value\nspanning ; lines with 'quotes' and # hashes\n;\n_struct.title", 1) if "_struct.title" in txt else txt + "\n_struct.long_note\n;multi\nline\n;\n"
put("peptide_multiline.cif", txt.replace("\n", "\r\n"))
case("mmcif with multi-line text, comments, CRLF", "peptide_multiline.cif", "mmcif", G + " (intact file)", dict(Z=gc["Z"], pos=gc["pos"]), tol=2e-3)

# ---------------------------------------------------------------- crystallographic CIF
def cif_text(name, hm, cell, sites, esd=False, quoted=True, extra="", ops=True, number=True):
    sg = gemmi.SpaceGroup(hm)
    t = "data_%s\n_chemical_name_mineral '%s'\n" % (name, name)
    t += "_publ_section_title\n;\n A test structure; not reference data\n;\n"
    for k, v in zip(["length_a", "length_b", "length_c", "angle_alpha", "angle_beta", "angle_gamma"], cell):
        t += "_cell_%s %s\n" % (k, ("%.4f(3)" % v) if esd else ("%g" % v))
    t += "_symmetry_space_group_name_H-M '%s'\n" % sg.hm
    if number: t += "_symmetry_Int_Tables_number %d\n" % sg.number
    if ops:
        t += "loop_\n_symmetry_equiv_pos_site_id\n_symmetry_equiv_pos_as_xyz\n" if quoted else "loop_\n_space_group_symop_operation_xyz\n"
        for i, op in enumerate(sg.operations()):
            tr = op.triplet()
            t += ("%d '%s'\n" % (i + 1, tr.replace(",", ", "))) if quoted else (tr.upper() + "\n")
    t += extra + "loop_\n_atom_site_label\n_atom_site_type_symbol\n_atom_site_fract_x\n_atom_site_fract_y\n_atom_site_fract_z\n_atom_site_occupancy\n"
    for lab, ts, x, y, z, occ in sites:
        f = (lambda v: "%.4f(2)" % v) if esd else (lambda v: "%.4f" % v)
        t += "%s %s %s %s %s %g\n" % (lab, ts, f(x), f(y), f(z), occ)
    return t, sg
def ref_cif(path, repeat=None):
    a = ase.io.read(path, format="cif")
    if repeat: a = a.repeat(repeat)
    r = ref_ase(a, cell=True)
    try:
        ss = gemmi.read_small_structure(path); r["gemmi_count"] = len(ss.get_all_unit_cell_sites())
    except Exception as e:
        r["gemmi_count"] = None
    return r
XT = [
 ("halite", "F m -3 m", [5.64, 5.64, 5.64, 90, 90, 90], [("Na1", "Na+", 0, 0, 0, 1), ("Cl1", "Cl-", .5, .5, .5, 1)], {}),
 ("rutile", "P 42/m n m", [4.594, 4.594, 2.959, 90, 90, 90], [("Ti1", "Ti4+", 0, 0, 0, 1), ("O1", "O2-", .3053, .3053, 0, 1)], dict(quoted=False)),
 ("quartz", "P 32 2 1", [4.9134, 4.9134, 5.4052, 90, 90, 120], [("Si1", "Si", .4697, 0, .6667, 1), ("O1", "O", .4135, .2669, .1191, 1)], dict(esd=True)),
 ("calcite", "R -3 c", [4.99, 4.99, 17.061, 90, 90, 120], [("Ca1", "Ca", 0, 0, 0, 1), ("C1", "C", 0, 0, .25, 1), ("O1", "O", .2578, 0, .25, 1)], {}),
 ("diamond", "F d -3 m", [3.567, 3.567, 3.567, 90, 90, 90], [("C1", "C", 0, 0, 0, 1)], dict(quoted=False)),
 ("wurtzite", "P 63 m c", [3.82, 3.82, 6.26, 90, 90, 120], [("Zn1", "Zn", .3333, .6667, 0, 1), ("S1", "S", .3333, .6667, .375, 1)], {}),
 ("monoclinic", "P 1 21/c 1", [7.1, 9.3, 11.2, 90, 104.5, 90], [("C1", "C", .1234, .2345, .3456, 1), ("O1", "O", .4321, .0123, .7788, 1), ("N1", "N", .05, .61, .12, 1), ("H1A", "H", .22, .33, .44, 1)], dict(esd=True)),
 ("triclinic", "P -1", [5.2, 6.1, 7.3, 81, 95, 103], [("Cu1", "Cu", 0, 0, 0, 1), ("S1", "S", .31, .22, .13, 1), ("O1", "O", .7, .4, .9, 1)], {}),
 ("perovskite", "P m -3 m", [3.905, 3.905, 3.905, 90, 90, 90], [("Sr1", "Sr", 0, 0, 0, 1), ("Ti1", "Ti", .5, .5, .5, 1), ("O1", "O", .5, .5, 0, 1)], {}),
 ("corundum", "R -3 c", [4.759, 4.759, 12.991, 90, 90, 120], [("Al1", "Al", 0, 0, .3523, 1), ("O1", "O", .3064, 0, .25, 1)], dict(esd=True, quoted=False)),
 ("ice_Ih_like", "P 63/m m c", [4.5, 4.5, 7.35, 90, 90, 120], [("O1", "O", .3333, .6667, .0625, 1)], {}),
 ("spinel", "F d -3 m", [8.08, 8.08, 8.08, 90, 90, 90], [("Mg1", "Mg", 0, 0, 0, 1), ("Al1", "Al", .625, .625, .625, 1), ("O1", "O", .3873, .3873, .3873, 1)], {}),
]
for name, hm, cell, sites, kw in XT:
    t, sg = cif_text(name, hm, cell, sites, **kw); fn = "x_%s.cif" % name; put(fn, t); r = ref_cif(os.path.join(FIX, fn))
    case("cif %s (%s, %d operators) -> %d atoms" % (name, sg.hm, len(sg.operations()), len(r["Z"])), fn, "cif", A + " and " + G, r, match="lattice", tol=5e-3, expect=dict(cell=True))
r = ref_cif(os.path.join(FIX, "x_quartz.cif"), repeat=(2, 3, 1))
case("cif quartz repeated 2 x 3 x 1", "x_quartz.cif", "cif", A, r, opts=dict(supercell=[2, 3, 1]), match="lattice", tol=5e-3, expect=dict(cell=True))
# CIFs written by ASE itself (P1, its own layout)
for nm, a in [("ase_Fe_bcc", ase.build.bulk("Fe", "bcc", cubic=True)), ("ase_Si", ase.build.bulk("Si", "diamond", cubic=True)), ("ase_ZnO", ase.build.bulk("ZnO", "wurtzite", a=3.25, c=5.2)), ("ase_Mg_hcp", ase.build.bulk("Mg", "hcp"))]:
    fn = nm + ".cif"; ase.io.write(os.path.join(FIX, fn), a, format="cif"); r = ref_cif(os.path.join(FIX, fn))
    case("cif written by ASE: " + nm, fn, "cif", A, r, match="lattice", tol=2e-3, expect=dict(cell=True))
# damage
t, sg = cif_text("halite_noops", "F m -3 m", XT[0][2], XT[0][3], ops=False); put("bad_noops.cif", t)
case("cif naming a space group but listing no operators", "bad_noops.cif", "cif", "the two listed sites (no reference expands without operators)", dict(Z=[11, 17], pos=[[0, 0, 0], [2.82, 2.82, 2.82]]), match="lattice", expect=dict(warn=1))
t, sg = cif_text("mixed", "P m -3 m", [4.0, 4.0, 4.0, 90, 90, 90], [("Fe1", "Fe", 0, 0, 0, .7), ("Ni1", "Ni", 0, 0, 0, .3), ("H1", "H", "?", "?", "?", 1)][:2]); t += "H1 H ? ? ? 1\n"; put("bad_mixed_site.cif", t)
case("cif with a mixed-occupancy site and an unlocated hydrogen", "bad_mixed_site.cif", "cif", "by construction: the 0.7-occupancy species", dict(Z=[26], pos=[[0, 0, 0]]), match="lattice", expect=dict(warn=2))
t, sg = cif_text("rutile_cut", "P 42/m n m", XT[1][2], XT[1][3]); put("bad_truncated.cif", t.rstrip("\n").rsplit(" ", 2)[0] + "\n")
case("cif cut off inside the last table row", "bad_truncated.cif", "cif", A + " (intact file, Ti sites only)", dict(Z=[22, 22], pos=[[0, 0, 0], [2.297, 2.297, 1.4795]]), match="lattice", tol=5e-3, expect=dict(warn=1))

# ---------------------------------------------------------------- LAMMPS data
lm = ase.build.bulk("NaCl", "rocksalt", a=5.64, cubic=True); lm.set_initial_charges([1 if z == 11 else -1 for z in lm.numbers])
for style in ("atomic", "charge", "full"):
    fn = "nacl_%s.lmp" % style; ase.io.write(os.path.join(FIX, fn), lm, format="lammps-data", atom_style=style, masses=True, specorder=["Na", "Cl"])
    back = ase.io.read(os.path.join(FIX, fn), format="lammps-data", atom_style=style)
    case("lammps data, atom style " + style, fn, "lammps", A, ref_ase(back, cell=True, charges=style != "atomic"), tol=1e-3, expect=dict(cell=True))
fn = "triclinic.lmp"; ase.io.write(os.path.join(FIX, fn), tri, format="lammps-data", atom_style="charge", masses=True)
back = ase.io.read(os.path.join(FIX, fn), format="lammps-data", atom_style="charge")
case("lammps data, triclinic box with tilt factors", fn, "lammps", A, ref_ase(back, cell=True, charges=True), tol=1e-3, expect=dict(cell=True))
t = open(os.path.join(FIX, "nacl_atomic.lmp")).read()
i = t.index("Masses"); j = t.index("Atoms")
put("bad_nomasses.lmp", t[:i] + t[j:])
case("lammps data without masses (elements unknown)", "bad_nomasses.lmp", "lammps", "no reference: must refuse with a plain message", dict(Z=[], pos=[]), expect=dict(error=1))
case("lammps data without masses, elements supplied", "bad_nomasses.lmp", "lammps", A + " (intact file)", ref_ase(ase.io.read(os.path.join(FIX, "nacl_atomic.lmp"), format="lammps-data", atom_style="atomic")), opts=dict(typeMap={"1": "Na", "2": "Cl"}), tol=1e-3)

# ---------------------------------------------------------------- cube (reader)
from ase.io.cube import read_cube
gridm = g2["H2O"].copy(); gridm.cell = [4.0, 5.0, 6.0]; gridm.center()
data = rng.standard_normal((7, 6, 5)) * 1e-2
with open(os.path.join(FIX, "ase_h2o.cube"), "w") as f: ase.io.cube.write_cube(f, gridm, data=data, origin=np.array([0.1, 0.2, 0.3]))
with open(os.path.join(FIX, "ase_h2o.cube")) as f: rc = read_cube(f)
BOHR_ASE = ase.units.Bohr
case("cube written by ASE", "ase_h2o.cube", "cube", A, dict(Z=[int(z) for z in rc["atoms"].numbers], pos=R(rc["atoms"].positions), n=list(rc["data"].shape), data=[round(float(v), 9) for v in rc["data"].ravel()], origin_ang=[round(float(v), 6) for v in rc["origin"]], bohr_ase=BOHR_ASE), tol=2e-4)

import pyscf
from pyscf.data import nist
json.dump(dict(versions=dict(VER, pyscf=pyscf.__version__), bohr_pyscf=nist.BOHR, tables=dict(sym=list(ase.data.chemical_symbols[1:119]), mass=[round(float(x), 4) for x in ase.data.atomic_masses[1:119]],
          rcov=[round(float(x), 2) if z <= 96 else 0 for z, x in enumerate(ase.data.covalent_radii[1:119], 1)]), cases=CASES), open(os.path.join(FIX, "reference.json"), "w"))
print(len(CASES), "cases written to", os.path.normpath(FIX))
