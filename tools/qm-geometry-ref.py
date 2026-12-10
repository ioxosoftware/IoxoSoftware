#!/usr/bin/env python3
"""The computed geometries this page uses in place of measured ones where no measured geometry is embedded, and how they were made.
Run in a scratch virtual environment (pip install pyscf==2.15.1 geometric==1.1.1 ase numpy), never in this folder; the slow
cases take hours on a few cores. The numbers the page holds (tools/qm-library.py, geom.js) come from runs with exactly these settings made for the accuracy
revision of December 2026 (the naphthalene run started from the page's earlier geometry rather than ASE's).

    python3 tools/qm-geometry-ref.py scan   o2 cl2 nacl1 no      # CCSD(T) bond-length scans of the diatomics
    python3 tools/qm-geometry-ref.py cc     h2o2                 # CCSD(T)/cc-pVTZ optimisation (analytic CCSD(T) gradients, geomeTRIC)
    python3 tools/qm-geometry-ref.py dft    so2 naph             # density-functional optimisations
    (each writes qm-geometry-ref-<mode>.json in the current directory and prints the result)

Methods, as used:
  scan   five points at 0.95, 0.975, 1, 1.025 and 1.05 times the starting length, CCSD(T) on an RHF (ROHF for open shells)
         reference, 1s (Na, Cl: 1s to 2p) frozen; the minimum of a quartic through the five energies.
         Basis: cc-pVQZ (O2, Cl2), Na cc-pCVTZ with Cl cc-pVQZ (NaCl), cc-pVTZ (NO).
         Results: O2 1.20795, Cl2 2.00300, NaCl 2.37604, NO 1.15658 angstrom.
  cc     H2O2: CCSD(T)/cc-pVTZ, O 1s frozen, geomeTRIC with gmax 1.5e-3 hartree/bohr. O-O 1.448, O-H 0.963 A, O-O-H 100.1 deg,
         H-O-O-H 111.6 deg.
  dft    SO2: PBE0/def2-QZVPP, integration grid level 4, density fitting: S-O 1.428 A, 119.1 deg.
         Naphthalene: B3LYP/def2-SVP, grid level 3, density fitting: C-C 1.379, 1.419, 1.424, 1.436 A, C-H 1.093 A.
The page states the method of each in the molecule's label ("computed geometry (CCSD(T)/cc-pVQZ)") and calls it computed. """
import sys, json
import numpy as np
from pyscf import gto, scf, cc, dft, lib
from ase.data import chemical_symbols as CS

START={   # starting geometries (angstrom): the page's earlier ones
  "o2":([8,8],[[0,0,-0.623],[0,0,0.623]],3), "cl2":([17,17],[[0,0,-1.0075],[0,0,1.0075]],1),
  "nacl1":([11,17],[[0,0,-1.1955],[0,0,1.1955]],1), "no":([7,8],[[0,0,-0.5714],[0,0,0.5714]],2),
  "h2o2":([8,8,1,1],[[-0.7375,-0.1499,-0.2202],[0.7375,-0.1499,-0.2202],[-0.8170,0.7967,-0.2202],[0.8170,-0.4969,0.6606]],1),
  "so2":([16,8,8],[[0,0,0.4937],[0,1.2776,-0.2468],[0,-1.2776,-0.2468]],1),
}
CORE={1:0,7:1,8:1,11:5,16:5,17:5}
def mol_of(k,basis):
    Z,P,mult=START[k]; return gto.M(atom=[(CS[z],tuple(p)) for z,p in zip(Z,P)],basis=basis,spin=mult-1,verbose=0)
def scan(k):
    Z,P,mult=START[k]; r0=float(np.linalg.norm(np.subtract(P[0],P[1])))
    bas={"o2":"cc-pvqz","cl2":"cc-pvqz","no":"cc-pvtz"}.get(k); bas=bas or {"Na":"cc-pcvtz","Cl":"cc-pvqz"}
    rs,es=[],[]
    for f in (0.95,0.975,1.0,1.025,1.05):
        r=r0*f; m=gto.M(atom=[(CS[Z[0]],(0,0,0)),(CS[Z[1]],(0,0,r))],basis=bas,spin=mult-1,verbose=0)
        mf=(scf.ROHF(m) if m.spin else scf.RHF(m)).run(conv_tol=1e-10)
        c=cc.CCSD(mf,frozen=sum(CORE[z] for z in Z)); c.conv_tol=1e-8; c.max_cycle=200; c.kernel(); rs.append(r); es.append(c.e_tot+c.ccsd_t())
    p=np.polyfit(rs,es,4); rr=np.linspace(rs[0],rs[-1],20001); return dict(re=float(rr[np.argmin(np.polyval(p,rr))]),basis=str(bas))
def ccopt(k):
    from pyscf.geomopt.geometric_solver import optimize
    from pyscf.grad import ccsd_t as rg
    m=mol_of(k,"cc-pvtz"); mf=scf.RHF(m).run(conv_tol=1e-10); c=cc.CCSD(mf,frozen=sum(CORE[z] for z in START[k][0])); c.conv_tol=1e-9; c.conv_tol_normt=1e-6
    m2=optimize(rg.Gradients(c).as_scanner(),maxsteps=25,convergence_energy=5e-6,convergence_grms=1e-3,convergence_gmax=1.5e-3,convergence_drms=4e-3,convergence_dmax=6e-3)
    return dict(Z=START[k][0],P=(m2.atom_coords()*0.529177210903).tolist(),basis="cc-pvtz")
def dftopt(k):
    from pyscf.geomopt.geometric_solver import optimize
    if k=="naph":
        from ase.build import molecule
        a=molecule("C10H8"); m=gto.M(atom=[(s,tuple(p)) for s,p in zip(a.get_chemical_symbols(),a.get_positions())],basis="def2-svp",verbose=0); xc,lev="b3lyp",3
    else: m=mol_of(k,"def2-qzvpp"); xc,lev="pbe0",4
    mf=dft.RKS(m,xc=xc).density_fit(); mf.grids.level=lev; m2=optimize(mf,maxsteps=60)
    return dict(Z=[int(z) for z in m2.atom_charges()],P=(m2.atom_coords()*0.529177210903).tolist(),basis=m.basis,xc=xc)
if __name__=="__main__":
    lib.num_threads(2); mode=sys.argv[1]; f={"scan":scan,"cc":ccopt,"dft":dftopt}[mode]; res={}
    for k in sys.argv[2:]:
        res[k]=f(k); json.dump(res,open("qm-geometry-ref-%s.json"%mode,"w")); print(k,res[k],flush=True)
