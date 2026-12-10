/* Extra structures: molecules at measured bond lengths and angles, and shapes generated from their symmetry.
   Lengths in angstroms. Each entry: {name, dip (measured dipole in debye, where known), label, g:[[Z, charge, [[x,y,z],...]], ...]} like the built-in molecules. */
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
    lih:{name:"LiH",dip:5.88,label:"Lithium hydride · Li–H 1.596 Å",g:line([Li,0],[H,1.596])},
    beh2:{name:"BeH₂",dip:0,label:"Beryllium hydride · Be–H 1.326 Å",g:line([H,-1.326],[Be,0],[H,1.326])},
    bh3:{name:"BH₃",dip:0,label:"Borane · B–H 1.19 Å",g:group([[B,[0,0,0]],...ring(1.19,3,0,0).map(p=>[H,p])])},
    f2:{name:"F₂",dip:0,label:"Fluorine · F–F 1.412 Å",g:line([F,-0.706],[F,0.706])},
    hcn:{name:"HCN",dip:2.98,label:"Hydrogen cyanide · C≡N 1.156 Å",g:line([H,-1.064],[C,0],[N,1.156])},
    c2h2:{name:"C₂H₂",dip:0,label:"Acetylene · C≡C 1.203 Å",g:line([H,-1.6645],[C,-0.6015],[C,0.6015],[H,1.6645])},
    o3:{name:"O₃",dip:0.53,label:"Ozone · O–O 1.278 Å, 116.8°",g:zmat([[O],[O,1,1.278],[O,1,1.278,2,116.8]])},
    h2co:{name:"H₂CO",dip:2.33,label:"Formaldehyde · C=O 1.205 Å",g:zmat([[C],[O,1,1.205],[H,1,1.111,2,121.9],[H,1,1.111,2,121.9,3,180]])},
    h2o2:{name:"H₂O₂",dip:1.57,label:"Hydrogen peroxide · O–O 1.475 Å",g:zmat([[O],[O,1,1.475],[H,1,0.95,2,94.8],[H,2,0.95,1,94.8,3,111.5]])},
    ch3oh:{name:"CH₃OH",dip:1.70,label:"Methanol · C–O 1.427 Å",g:zmat([[C],[O,1,1.427],[H,2,0.956,1,108.9],[H,1,1.096,2,106.9,3,180],[H,1,1.096,2,112,3,61.5],[H,1,1.096,2,112,3,-61.5]])},
    c2h6:{name:"C₂H₆",dip:0,label:"Ethane · C–C 1.535 Å",g:zmat([[C],[C,1,1.535],[H,1,1.094,2,111.2],[H,1,1.094,2,111.2,3,120],[H,1,1.094,2,111.2,3,-120],[H,2,1.094,1,111.2,3,180],[H,2,1.094,1,111.2,3,60],[H,2,1.094,1,111.2,3,-60]])},
    hcooh:{name:"HCOOH",dip:1.41,label:"Formic acid · C=O 1.202 Å",g:zmat([[C],[O,1,1.202],[O,1,1.343,2,124.9],[H,3,0.972,1,106.3,2,0],[H,1,1.097,2,124.1,3,180]])},
  };
  /* larger or heavier molecules, placed by symmetry; these are drawn as separate atoms */
  const oct=r=>[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]], tet=r=>[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>v.map(x=>x*r/Math.sqrt(3)));
  const s8=[...Array(8)].map((_,i)=>[2.346*Math.cos(i*Math.PI/4),i%2?0.494:-0.494,2.346*Math.sin(i*Math.PI/4)]);
  const cube=[]; for(let a=0;a<8;a++) cube.push([a&1?1:-1,a&2?1:-1,a&4?1:-1]);
  function naphthalene(){ const cs=[], hs=[], seen={}; for(const cx of [-1.2124,1.2124]) for(let k=0;k<6;k++){ const a=(30+60*k)*D, p=[cx+1.4*Math.cos(a),1.4*Math.sin(a),0], key=p.map(v=>Math.round(v*100)).join();
        if(seen[key]) continue; seen[key]=1; cs.push(p); if(Math.abs(p[0])>0.1) hs.push([cx+2.49*Math.cos(a),2.49*Math.sin(a),0]); } return [[6,0,cs],[1,0,hs]]; }
  const BIG={
    p4:{name:"P₄",label:"White phosphorus · P–P 2.21 Å",g:[[15,0,tet(2.21*Math.sqrt(3/8))]]},
    s8:{name:"S₈",label:"Sulfur · crown ring of eight atoms",g:[[16,0,s8]]},
    ccl4:{name:"CCl₄",label:"Carbon tetrachloride · C–Cl 1.767 Å",g:[[6,0,[[0,0,0]]],[17,0,tet(1.767)]]},
    sf6:{name:"SF₆",label:"Sulfur hexafluoride · S–F 1.561 Å",g:[[16,0,[[0,0,0]]],[9,0,oct(1.561)]]},
    uf6:{name:"UF₆",label:"Uranium hexafluoride · U–F 1.996 Å",g:[[92,0,[[0,0,0]]],[9,0,oct(1.996)]]},
    cubane:{name:"Cubane",label:"Cubane C₈H₈ · carbon at the corners of a cube",g:[[6,0,cube.map(v=>v.map(x=>x*0.7855))],[1,0,cube.map(v=>v.map(x=>x*(0.7855+1.097/Math.sqrt(3))))]]},
    naph:{name:"Naphthalene",label:"Naphthalene C₁₀H₈ · two fused rings",g:naphthalene()},
    ferro:{name:"Ferrocene",label:"Ferrocene Fe(C₅H₅)₂ · iron between two carbon rings",g:[[26,0,[[0,0,0]]],[6,0,ring(1.21,5,1.66,0).concat(ring(1.21,5,-1.66,0))],[1,0,ring(2.29,5,1.66,0).concat(ring(2.29,5,-1.66,0))]]}
  };
  /* an armchair (n,n) carbon nanotube: a graphene sheet rolled so its armchair direction runs around the tube */
  function nanotube(n,len){ const d=1.42, a=Math.sqrt(3)*d, R=3*d*n/(2*Math.PI), out=[];
    for(let i=0;i<len;i++) for(let j=0;j<n;j++) for(const b of [[0,0],[0,d],[a/2,1.5*d],[a/2,2.5*d]]){ const th=(j*3*d+b[1])/R; out.push([(i-len/2)*a+b[0],R*Math.cos(th),R*Math.sin(th)]); }
    return out; }
  /*QMLIB-BEGIN generated by tools/qm-library.py from the G2/97 data shipped in ASE: computed MP2(full)/6-31G(d) geometries (Curtiss et al., J. Chem. Phys. 106, 1063 (1997)), measured ionisation energies (NIST CCCBDB); do not edit by hand*/
  const QMLIB={
    hcl:{"name":"HCl","label":"Hydrogen chloride · H–Cl 1.280 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[17,0,[[0.0,0.0,0.64]]],[1,0,[[0.0,0.0,-0.64]]]],"ie":12.74},
    h2s:{"name":"H₂S","label":"Hydrogen sulfide · S–H 1.339 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[16,0,[[0.0,0.0,0.6128]]],[1,0,[[0.0,0.9743,-0.3064],[0.0,-0.9743,-0.3064]]]],"ie":10.46},
    ph3:{"name":"PH₃","label":"Phosphine · P–H 1.414 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[15,0,[[0.0,-0.0,0.5608]]],[1,0,[[0.0,1.2006,-0.1869],[1.0398,-0.6003,-0.1869],[-1.0398,-0.6003,-0.1869]]]],"ie":9.87},
    sih4:{"name":"SiH₄","label":"Silane · Si–H 1.483 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[14,0,[[0.0,0.0,0.0]]],[1,0,[[0.8561,0.8561,0.8561],[-0.8561,-0.8561,0.8561],[-0.8561,0.8561,-0.8561],[0.8561,-0.8561,-0.8561]]]],"ie":11.0},
    so2:{"name":"SO₂","label":"Sulfur dioxide · S–O 1.477 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[16,0,[[0.0,0.0,0.4937]]],[8,0,[[0.0,1.2776,-0.2468],[0.0,-1.2776,-0.2468]]]],"ie":12.35},
    cl2:{"name":"Cl₂","label":"Chlorine · Cl–Cl 2.015 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[17,0,[[0.0,0.0,1.0075],[0.0,0.0,-1.0075]]]],"ie":11.48},
    nacl1:{"name":"NaCl","label":"Sodium chloride molecule · Na–Cl 2.391 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[11,0,[[0.0,0.0,-1.1955]]],[17,0,[[0.0,0.0,1.1955]]]],"ie":9.2},
    oh:{"name":"OH","label":"Hydroxyl radical · O–H 0.979 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[8,0,[[0.0,0.0,0.4895]]],[1,0,[[0.0,0.0,-0.4895]]]],"ie":13.02,"mult":2},
    no:{"name":"NO","label":"Nitric oxide · N–O 1.143 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[7,0,[[0.0,0.0,-0.5714]]],[8,0,[[0.0,0.0,0.5714]]]],"ie":9.26,"mult":2},
    o2:{"name":"O₂","label":"Oxygen · O–O 1.246 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[8,0,[[0.0,0.0,0.623],[0.0,0.0,-0.623]]]],"ie":12.07,"mult":3},
    ch3:{"name":"CH₃","label":"Methyl radical · C–H 1.078 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[6,0,[[0.0,0.0,0.0]]],[1,0,[[0.0,1.0784,0.0],[0.9339,-0.5392,0.0],[-0.9339,-0.5392,0.0]]]],"ie":9.84,"mult":2},
    no2:{"name":"NO₂","label":"Nitrogen dioxide · N–O 1.216 Å · computed geometry","calc":"MP2(full)/6-31G(d), G2/97 set","g":[[7,0,[[0.0,0.0,0.3184]]],[8,0,[[0.0,1.1181,-0.1592],[0.0,-1.1181,-0.1592]]]],"mult":2}
  };
  /*QMLIB-END*/
  return {MOLS,BIG,QM:QMLIB,nanotube,zmat};
}
if(typeof module!=="undefined") module.exports=geomLib;
