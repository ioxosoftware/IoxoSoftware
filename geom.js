/* Extra structures: molecules at measured bond lengths and angles, and shapes generated from their symmetry; where no measured
   geometry is embedded, a computed one, labelled "computed geometry (method)" and carrying calc (the method) and src (where it comes from).
   Lengths in angstroms. Each entry: {name, dip (measured dipole in debye, where known), ie (measured adiabatic ionisation energy in eV,
   where known), basis (the basis set the molecule opens with, where STO-3G misleads), label, g:[[Z, charge, [[x,y,z],...]], ...]} like the built-in molecules.
   Sources of the values added in the accuracy revision of December 2026:
     ie    NIST CCCBDB adiabatic ionisation energies as shipped in ASE (ase.data.cccbdb_ip): LiH 7.90, F2 15.70, HCN 13.60, C2H2 11.40,
           H2CO 10.88, H2O2 10.58, CH3OH 10.84, naphthalene (C10H8) 8.14 eV
     dip   NIST CCCBDB as tabulated in the Python package chemicals (dipole_moment(CAS, "CCCBDB")): H2O2 1.77 D; P4, CCl4, SF6 and
           cubane 0 (listed 0); naphthalene 0 (Poling's table in the same package); S8 (D4d) and ferrocene (D5h, eclipsed as drawn
           here) are 0 by symmetry */
function geomLib(){
  const D=Math.PI/180, sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
  /* internal coordinates -> positions. rows: [Z, bondTo, length, angleTo, angle, dihedralTo, dihedral], atoms numbered from 1 */
  function zmat(rows){
    const P=[];
    rows.forEach((r,i)=>{
      if(i===0){ P.push([0,0,0]); return; }
      if(i===1){ P.push([r[2],0,0]); return; }
      const C=P[r[1]-1], B=P[r[3]-1], A=i===2?[B[0],B[1]+1,B[2]]:P[r[5]-1], th=r[4]*D, ph=(i===2?0:r[6])*D;
      const bc=norm(sub(C,B)), n=norm(cross(sub(B,A),bc)), m=cross(n,bc), d=[-r[2]*Math.cos(th),r[2]*Math.sin(th)*Math.cos(ph),r[2]*Math.sin(th)*Math.sin(ph)];
      P.push([C[0]+d[0]*bc[0]+d[1]*m[0]+d[2]*n[0],C[1]+d[0]*bc[1]+d[1]*m[1]+d[2]*n[1],C[2]+d[0]*bc[2]+d[1]*m[2]+d[2]*n[2]]);
    });
    return group(rows.map((r,i)=>[r[0],P[i]]));
  }
  function group(list){ const by=new Map(); let c=[0,0,0]; list.forEach(a=>{ c[0]+=a[1][0]; c[1]+=a[1][1]; c[2]+=a[1][2]; }); c=c.map(v=>v/list.length);
    list.forEach(a=>{ if(!by.has(a[0])) by.set(a[0],[]); by.get(a[0]).push(sub(a[1],c)); }); return [...by.entries()].map(e=>[e[0],0,e[1]]); }
  const line=(...a)=>group(a.map(x=>[x[0],[x[1],0,0]]));
  const ring=(R,n,y,ph)=>[...Array(n)].map((_,i)=>[R*Math.cos(ph+i*2*Math.PI/n),y,R*Math.sin(ph+i*2*Math.PI/n)]);
  const H=1,Li=3,Be=4,B=5,C=6,N=7,O=8,F=9;
  const MOLS={
    lih:{name:"LiH",dip:5.88,ie:7.90,basis:"6-31g*",label:"Lithium hydride · Li–H 1.596 Å",g:line([Li,0],[H,1.596])},
    beh2:{name:"BeH₂",dip:0,label:"Beryllium hydride · Be–H 1.326 Å",g:line([H,-1.326],[Be,0],[H,1.326])},
    bh3:{name:"BH₃",dip:0,label:"Borane · B–H 1.19 Å",g:group([[B,[0,0,0]],...ring(1.19,3,0,0).map(p=>[H,p])])},
    f2:{name:"F₂",dip:0,ie:15.70,label:"Fluorine · F–F 1.412 Å",g:line([F,-0.706],[F,0.706])},
    hcn:{name:"HCN",dip:2.98,ie:13.60,label:"Hydrogen cyanide · C≡N 1.156 Å",g:line([H,-1.064],[C,0],[N,1.156])},
    c2h2:{name:"C₂H₂",dip:0,ie:11.40,label:"Acetylene · C≡C 1.203 Å",g:line([H,-1.6645],[C,-0.6015],[C,0.6015],[H,1.6645])},
    o3:{name:"O₃",dip:0.53,label:"Ozone · O–O 1.278 Å, 116.8°",g:zmat([[O],[O,1,1.278],[O,1,1.278,2,116.8]])},
    h2co:{name:"H₂CO",dip:2.33,ie:10.88,label:"Formaldehyde · C=O 1.205 Å",g:zmat([[C],[O,1,1.205],[H,1,1.111,2,121.9],[H,1,1.111,2,121.9,3,180]])},
    // computed, not measured: CCSD(T)/cc-pVTZ, PySCF 2.15.1 (tools/qm-geometry-ref.py): O-O 1.448, O-H 0.963 A, O-O-H 100.1 deg, H-O-O-H 111.6 deg
    h2o2:{name:"H₂O₂",dip:1.77,ie:10.58,label:"Hydrogen peroxide · O–O 1.448 Å · computed geometry (CCSD(T)/cc-pVTZ)",calc:"CCSD(T)/cc-pVTZ",src:"CCSD(T)/cc-pVTZ geometry optimised with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",g:[[8,0,[[-0.7219,-0.1041,-0.2517],[0.7219,-0.196,-0.1891]]],[1,0,[[-0.8296,0.8533,-0.2585],[0.8296,-0.5532,0.6992]]]]},
    ch3oh:{name:"CH₃OH",dip:1.70,ie:10.84,label:"Methanol · C–O 1.427 Å",g:zmat([[C],[O,1,1.427],[H,2,0.956,1,108.9],[H,1,1.096,2,106.9,3,180],[H,1,1.096,2,112,3,61.5],[H,1,1.096,2,112,3,-61.5]])},
    c2h6:{name:"C₂H₆",dip:0,label:"Ethane · C–C 1.535 Å",g:zmat([[C],[C,1,1.535],[H,1,1.094,2,111.2],[H,1,1.094,2,111.2,3,120],[H,1,1.094,2,111.2,3,-120],[H,2,1.094,1,111.2,3,180],[H,2,1.094,1,111.2,3,60],[H,2,1.094,1,111.2,3,-60]])},
    hcooh:{name:"HCOOH",dip:1.41,label:"Formic acid · C=O 1.202 Å",g:zmat([[C],[O,1,1.202],[O,1,1.343,2,124.9],[H,3,0.972,1,106.3,2,0],[H,1,1.097,2,124.1,3,180]])},
  };
  /* larger or heavier molecules, placed by symmetry; these are drawn as separate atoms */
  const oct=r=>[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]], tet=r=>[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>v.map(x=>x*r/Math.sqrt(3)));
  const s8=[...Array(8)].map((_,i)=>[2.346*Math.cos(i*Math.PI/4),i%2?0.494:-0.494,2.346*Math.sin(i*Math.PI/4)]);
  const cube=[]; for(let a=0;a<8;a++) cube.push([a&1?1:-1,a&2?1:-1,a&4?1:-1]);
  const BIG={
    p4:{name:"P₄",dip:0,label:"White phosphorus · P–P 2.21 Å",g:[[15,0,tet(2.21*Math.sqrt(3/8))]]},
    s8:{name:"S₈",dip:0,label:"Sulfur · crown ring of eight atoms",g:[[16,0,s8]]},
    ccl4:{name:"CCl₄",dip:0,label:"Carbon tetrachloride · C–Cl 1.767 Å",g:[[6,0,[[0,0,0]]],[17,0,tet(1.767)]]},
    sf6:{name:"SF₆",dip:0,label:"Sulfur hexafluoride · S–F 1.561 Å",g:[[16,0,[[0,0,0]]],[9,0,oct(1.561)]]},
    uf6:{name:"UF₆",label:"Uranium hexafluoride · U–F 1.996 Å",g:[[92,0,[[0,0,0]]],[9,0,oct(1.996)]]},
    cubane:{name:"Cubane",dip:0,label:"Cubane C₈H₈ · carbon at the corners of a cube",g:[[6,0,cube.map(v=>v.map(x=>x*0.7855))],[1,0,cube.map(v=>v.map(x=>x*(0.7855+1.097/Math.sqrt(3))))]]},
    // computed, not measured: B3LYP/def2-SVP, PySCF 2.15.1 (tools/qm-geometry-ref.py), made D2h: C-C 1.379, 1.419, 1.424, 1.436 A, C-H 1.093 A
    naph:{name:"Naphthalene",dip:0,ie:8.14,label:"Naphthalene C₁₀H₈ · two fused rings · computed geometry (B3LYP/def2-SVP)",calc:"B3LYP/def2-SVP",src:"B3LYP/def2-SVP geometry optimised with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)",g:[[6,0,[[0.0,0.7182,0.0],[-1.2472,1.4046,0.0],[-2.4382,0.7093,0.0],[-2.4382,-0.7093,0.0],[-1.2472,-1.4046,0.0],[0.0,-0.7182,0.0],[2.4382,0.7093,0.0],[1.2472,1.4046,0.0],[1.2472,-1.4046,0.0],[2.4382,-0.7093,0.0]]],[1,0,[[-1.2455,2.4983,0.0],[-3.3883,1.2497,0.0],[-3.3883,-1.2497,0.0],[-1.2455,-2.4983,0.0],[3.3883,1.2497,0.0],[1.2455,2.4983,0.0],[1.2455,-2.4983,0.0],[3.3883,-1.2497,0.0]]]]},
    ferro:{name:"Ferrocene",dip:0,label:"Ferrocene Fe(C₅H₅)₂ · iron between two carbon rings",g:[[26,0,[[0,0,0]]],[6,0,ring(1.21,5,1.66,0).concat(ring(1.21,5,-1.66,0))],[1,0,ring(2.29,5,1.66,0).concat(ring(2.29,5,-1.66,0))]]}
  };
  /* an armchair (n,n) carbon nanotube: a graphene sheet rolled so its armchair direction runs around the tube */
  function nanotube(n,len){ const d=1.42, a=Math.sqrt(3)*d, R=3*d*n/(2*Math.PI), out=[];
    for(let i=0;i<len;i++) for(let j=0;j<n;j++) for(const b of [[0,0],[0,d],[a/2,1.5*d],[a/2,2.5*d]]){ const th=(j*3*d+b[1])/R; out.push([(i-len/2)*a+b[0],R*Math.cos(th),R*Math.sin(th)]); }
    return out; }
  /*QMLIB-BEGIN generated by tools/qm-library.py from the G2/97 data shipped in ASE: computed MP2(full)/6-31G(d) geometries (Curtiss et al., J. Chem. Phys. 106, 1063 (1997)) except five recomputed for this page (calc and src say which), measured ionisation energies and dipole moments (NIST CCCBDB); do not edit by hand*/
  const QMLIB={
    hcl:{"name":"HCl","label":"Hydrogen chloride · H–Cl 1.280 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[17,0,[[0.0,0.0,0.64]]],[1,0,[[0.0,0.0,-0.64]]]],"ie":12.74,"dip":1.08,"basis":"6-31g*"},
    h2s:{"name":"H₂S","label":"Hydrogen sulfide · S–H 1.339 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[16,0,[[0.0,0.0,0.6128]]],[1,0,[[0.0,0.9743,-0.3064],[0.0,-0.9743,-0.3064]]]],"ie":10.46,"dip":0.97,"basis":"6-31g*"},
    ph3:{"name":"PH₃","label":"Phosphine · P–H 1.414 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[15,0,[[0.0,-0.0,0.5608]]],[1,0,[[0.0,1.2006,-0.1869],[1.0398,-0.6003,-0.1869],[-1.0398,-0.6003,-0.1869]]]],"ie":9.87,"dip":0.58,"basis":"6-31g*"},
    sih4:{"name":"SiH₄","label":"Silane · Si–H 1.483 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[14,0,[[0.0,0.0,0.0]]],[1,0,[[0.8561,0.8561,0.8561],[-0.8561,-0.8561,0.8561],[-0.8561,0.8561,-0.8561],[0.8561,-0.8561,-0.8561]]]],"ie":11.0,"dip":0},
    so2:{"name":"SO₂","label":"Sulfur dioxide · S–O 1.428 Å · computed geometry (PBE0/def2-QZVPP)","calc":"PBE0/def2-QZVPP","src":"PBE0/def2-QZVPP geometry optimised with PySCF 2.15.1 and geomeTRIC 1.1.1 for this page (tools/qm-geometry-ref.py), made C2v","g":[[16,0,[[0.0,0.0,0.4821]]],[8,0,[[0.0,1.2312,-0.241],[0.0,-1.2312,-0.241]]]],"ie":12.35,"dip":1.63,"basis":"6-31g*"},
    cl2:{"name":"Cl₂","label":"Chlorine · Cl–Cl 2.003 Å · computed geometry (CCSD(T)/cc-pVQZ)","calc":"CCSD(T)/cc-pVQZ","src":"CCSD(T)/cc-pVQZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)","g":[[17,0,[[0.0,0.0,-1.0015],[0.0,0.0,1.0015]]]],"ie":11.48,"dip":0},
    nacl1:{"name":"NaCl","label":"Sodium chloride molecule · Na–Cl 2.376 Å · computed geometry (CCSD(T)/cc-pVQZ, Na cc-pCVTZ)","calc":"CCSD(T)/cc-pVQZ, Na cc-pCVTZ","src":"CCSD(T) equilibrium bond length (Na cc-pCVTZ, Cl cc-pVQZ) computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)","g":[[11,0,[[0.0,0.0,-1.188]]],[17,0,[[0.0,0.0,1.188]]]],"ie":9.2,"dip":9.0},
    oh:{"name":"OH","label":"Hydroxyl radical · O–H 0.979 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[8,0,[[0.0,0.0,0.4895]]],[1,0,[[0.0,0.0,-0.4895]]]],"ie":13.02,"mult":2},
    no:{"name":"NO","label":"Nitric oxide · N–O 1.157 Å · computed geometry (CCSD(T)/cc-pVTZ)","calc":"CCSD(T)/cc-pVTZ","src":"CCSD(T)/cc-pVTZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)","g":[[7,0,[[0.0,0.0,-0.5783]]],[8,0,[[0.0,0.0,0.5783]]]],"ie":9.26,"dip":0.15,"mult":2},
    o2:{"name":"O₂","label":"Oxygen · O=O 1.208 Å · computed geometry (CCSD(T)/cc-pVQZ)","calc":"CCSD(T)/cc-pVQZ","src":"CCSD(T)/cc-pVQZ equilibrium bond length computed with PySCF 2.15.1 for this page (tools/qm-geometry-ref.py)","g":[[8,0,[[0.0,0.0,-0.604],[0.0,0.0,0.604]]]],"ie":12.07,"dip":0,"mult":3},
    ch3:{"name":"CH₃","label":"Methyl radical · C–H 1.078 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[6,0,[[0.0,0.0,0.0]]],[1,0,[[0.0,1.0784,0.0],[0.9339,-0.5392,0.0],[-0.9339,-0.5392,0.0]]]],"ie":9.84,"dip":0,"mult":2},
    no2:{"name":"NO₂","label":"Nitrogen dioxide · N–O 1.216 Å · computed geometry (MP2(full)/6-31G(d))","calc":"MP2(full)/6-31G(d)","src":"MP2(full)/6-31G(d) geometry of the G2/97 set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)), as shipped in ASE","g":[[7,0,[[0.0,0.0,0.3184]]],[8,0,[[0.0,1.1181,-0.1592],[0.0,-1.1181,-0.1592]]]],"dip":0.32,"mult":2}
  };
  /*QMLIB-END*/
  return {MOLS,BIG,QM:QMLIB,nanotube,zmat};
}
if(typeof module!=="undefined") module.exports=geomLib;
