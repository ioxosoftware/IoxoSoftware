#!/usr/bin/env python3
"""Second-row and open-shell library molecules for the Molecule list, written into geom.js between the QMLIB markers.

    python3 tools/qm-library.py           # rewrites the block in geom.js
    python3 tools/qm-library.py --check   # exits non-zero if geom.js does not hold exactly this block

Everything comes from the G2/97 data shipped inside ASE (ase.data.g2, ase.collections.g2); nothing is typed in but the
display names. Per ASE's own note on that data:
  coordinates           MP2(full)/6-31G(d) optimised geometries of the G2/97 set: COMPUTED, not measured
                        (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997))
  ionization energy     experimental, from the NIST Computational Chemistry Comparison and Benchmark Database
  magnetic moments      give the number of unpaired electrons of the ground state
The page labels these geometries "computed" wherever a built-in geometry would be called measured.

Four geometries are replaced by better computed ones, run with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py holds the
scripts; the G2/97 MP2/6-31G(d) bond lengths of these four are 0.01 to 0.05 A off the accurate values):
  o2      O=O 1.20795 A  CCSD(T)/cc-pVQZ, all-electron SCF, 1s frozen: minimum of a quartic through five points 0.95 to 1.05 r
  cl2     Cl-Cl 2.00300 A  CCSD(T)/cc-pVQZ, the same scan
  nacl1   Na-Cl 2.37604 A  CCSD(T), Na cc-pCVTZ and Cl cc-pVQZ, the same scan
  no      N-O 1.15658 A  CCSD(T)/cc-pVTZ, the same scan (ROHF reference)
  so2     PBE0/def2-QZVPP optimised with geomeTRIC 1.1.1 (S-O 1.428 A, O-S-O 119.1 deg), made C2v
Measured dipole moments in debye (NIST CCCBDB as tabulated in the Python package chemicals 1.x, dipole_moment(CAS, "CCCBDB")):
  HCl 1.08, H2S 0.97, PH3 0.58, SO2 1.63, NaCl 9.00, NO 0.15, NO2 0.32; Cl2, O2, SiH4 and CH3 0 (CCCBDB lists 0).
  OH is left without one (not tabulated there).
The opening basis set: a hydride of a second-row atom, and SO2, opens with 6-31G* (basis:"6-31g*"), because the minimal STO-3G
basis gives the partial charges of these molecules the wrong sign and bends SO2 to about 106 degrees. STO-3G stays selectable.
"""
import sys, json, pathlib, itertools, math
from ase.collections import g2
import ase.data.g2 as G
SUB=str.maketrans("0123456789","₀₁₂₃₄₅₆₇₈₉")
PICK=[("hcl","HCl","HCl","Hydrogen chloride"),("h2s","SH2","H2S","Hydrogen sulfide"),("ph3","PH3","PH3","Phosphine"),("sih4","SiH4","SiH4","Silane"),
      ("so2","SO2","SO2","Sulfur dioxide"),("cl2","Cl2","Cl2","Chlorine"),("nacl1","NaCl","NaCl","Sodium chloride molecule"),
      ("oh","OH","OH","Hydroxyl radical"),("no","NO","NO","Nitric oxide"),("o2","O2","O2","Oxygen"),("ch3","CH3","CH3","Methyl radical"),("no2","NO2","NO2","Nitrogen dioxide")]
G2CALC="MP2(full)/6-31G(d)"; G2SRC="MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE"
# replaced geometries: (method, source, positions in angstrom in the order of the G2 entry's atoms); see the docstring
def diatomic(r): return [[0.0,0.0,-r/2],[0.0,0.0,r/2]]
OVERRIDE={
  "o2":("CCSD(T)/cc-pVQZ","CCSD(T)/cc-pVQZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",diatomic(1.20795)),
  "cl2":("CCSD(T)/cc-pVQZ","CCSD(T)/cc-pVQZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",diatomic(2.00300)),
  "nacl1":("CCSD(T)/cc-pVQZ, Na cc-pCVTZ","CCSD(T) equilibrium bond length (Na cc-pCVTZ, Cl cc-pVQZ) computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",diatomic(2.37604)),
  "no":("CCSD(T)/cc-pVTZ","CCSD(T)/cc-pVTZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",diatomic(1.15658)),
  "so2":("PBE0/def2-QZVPP","PBE0/def2-QZVPP geometry optimised with PySCF 2.15.1 and geomeTRIC 1.1.1 for this page (tools/qm-geometry-ref.py), made C2v",
         [[0.0,0.0,0.48126],[0.0,1.231206,-0.241845],[0.0,-1.231206,-0.241845]]),   # S, O, O
}
DIP={"hcl":1.08,"h2s":0.97,"ph3":0.58,"so2":1.63,"nacl1":9.00,"no":0.15,"no2":0.32,"cl2":0,"o2":0,"sih4":0,"ch3":0}   # CCCBDB via chemicals, see the docstring
BASIS={"hcl":"6-31g*","h2s":"6-31g*","ph3":"6-31g*","so2":"6-31g*"}   # opening basis set, see the docstring
BOND={"o2":"="}   # the bond drawn in the label: O=O is a double bond
out=[]
for key,g2name,formula,plain in PICK:
    a=g2[g2name]; d=G.data[g2name]; sym=a.get_chemical_symbols(); Z=[int(z) for z in a.get_atomic_numbers()]; pos=a.get_positions()
    calc,src=G2CALC,G2SRC
    if key in OVERRIDE:
        calc,src,P=OVERRIDE[key]; import numpy as _np; pos=_np.array(P,dtype=float)
        if key=="nacl1" and sym[0]!="Na": pos=pos[::-1]
    c=pos.mean(axis=0); pos=pos-c
    unp=int(round(float(a.get_initial_magnetic_moments().sum())))
    best=None
    for i,j in itertools.combinations(range(len(Z)),2):
        r=float(((pos[i]-pos[j])**2).sum()**0.5)
        if best is None or r<best[0]: best=(r,i,j)
    r,i,j=best; pair=sorted([sym[i],sym[j]],key=lambda s:formula.index(s))      # named in the order of the formula, hydrogen last in a larger hydride
    if pair[0]=="H" and len(Z)>2: pair.reverse()
    bond="%s%s%s %.3f Å"%(pair[0],BOND.get(key,"–"),pair[1],r)
    groups=[]
    for z in dict.fromkeys(Z): groups.append([z,0,[[round(float(v),4) for v in pos[k]] for k in range(len(Z)) if Z[k]==z]])
    e={"name":formula.translate(SUB),"label":"%s · %s · computed geometry (%s)"%(plain,bond,calc),"calc":calc,"src":src,"g":groups}
    if d.get("ionization energy") is not None: e["ie"]=d["ionization energy"]
    if key in DIP: e["dip"]=DIP[key]
    if key in BASIS: e["basis"]=BASIS[key]
    if unp: e["mult"]=unp+1
    out.append((key,e))
block="/*QMLIB-BEGIN generated by tools/qm-library.py from the G2/97 data shipped in ASE: computed MP2(full)/6-31G(d) geometries (Curtiss et al., J. Chem. Phys. 106, 1063 (1997)) except five recomputed for this page (calc and src say which), measured ionisation energies and dipole moments (NIST CCCBDB); do not edit by hand*/\n  const QMLIB={\n"+",\n".join("    "+k+":"+json.dumps(e,ensure_ascii=False,separators=(",",":")) for k,e in out)+"\n  };\n  /*QMLIB-END*/"
p=pathlib.Path(__file__).parent.parent/"geom.js"; s=p.read_text(encoding="utf8")
if "/*QMLIB-BEGIN" in s:
    a=s.index("/*QMLIB-BEGIN"); b=s.index("/*QMLIB-END*/")+len("/*QMLIB-END*/"); old=s[a:b]; new=s[:a]+block+s[b:]
else:
    old=""; anchor="  return {MOLS,BIG,nanotube,zmat};"; assert anchor in s; new=s.replace(anchor,"  "+block+"\n  return {MOLS,BIG,QM:QMLIB,nanotube,zmat};")
if "--check" in sys.argv:
    print("geom.js holds exactly this block" if old==block else "DIFFERS"); sys.exit(0 if old==block else 1)
p.write_text(new,encoding="utf8"); print("wrote",len(out),"molecules:"," ".join(k for k,_ in out))
for k,e in out: print(" ",k,e["label"],"| unpaired",e.get("mult",1)-1,"| measured IE",e.get("ie"),"| dipole",e.get("dip"),"| basis",e.get("basis","sto-3g"))
