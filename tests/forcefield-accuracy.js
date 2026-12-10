/* ff.js against LAMMPS: energies, forces, lattice constants and cohesive energies.
   Reference values: tests/forcefield-ref.json, written by tools/forcefield-ref.py (LAMMPS 22 Jul 2025). Run: node tests/forcefield-accuracy.js */
const path=require("path"), fs=require("fs");
const FF=require(path.join(__dirname,"..","ff.js"))();
const REF=JSON.parse(fs.readFileSync(path.join(__dirname,"forcefield-ref.json"),"utf8"));
let fails=0; const rows=[];
const pad=(s,n)=>String(s).padEnd(n), num=(v,d)=>v.toExponential(d===undefined?1:d);
function row(name,what,got,ref,err,tol){ const ok=err<=tol; if(!ok) fails++; rows.push(pad(name,24)+pad(what,30)+pad(got,18)+pad(ref,18)+pad(num(err),10)+pad("<= "+num(tol,0),10)+(ok?"pass":"FAIL")); }
function head(t){ rows.push(""); rows.push(t); rows.push(pad("case",24)+pad("quantity",30)+pad("ff.js",18)+pad("LAMMPS",18)+pad("error",10)+pad("limit",10)); }

function potFor(p,species){
  if(p.kind==="lj") return FF.create("lj-opls",{species,rcSigma:p.rcSigma,trunc:p.trunc});
  if(p.kind==="ion") return FF.create("ions-opls",{species,rc:p.rc,alpha:p.alpha});
  if(p.kind==="bmh") return FF.create("bmh",{species,rc:p.rc,alpha:p.alpha,trunc:p.trunc,pairs:p.pairs,charges:p.charges});
  if(p.kind==="sw") return FF.create(p.set==="Si"?"sw-si":"sw-mw",{species});
  if(p.kind==="tersoff") return FF.create({SiC_1989:"tersoff-sic",Si_1988:"tersoff-si-1988",Ge_1989:"tersoff-ge"}[p.set],{species});
  if(p.kind==="eam") return FF.create(species[0]==="Al"?"eam-al":"eam-fbd",{species});
  if(p.kind==="eamfs") return FF.create("eam-fe",{species});
  return null; }
/* limits: analytic models agree to rounding; DSF differs because LAMMPS uses a 7-digit polynomial for erfc inside its pair loop;
   the iron table is stored at one tenth of its resolution (LAMMPS reads the full table) */
const LIM={lj:[1e-10,1e-9],ion:[3e-6,2e-5],bmh:[3e-6,2e-5],sw:[1e-10,1e-9],tersoff:[1e-10,1e-8],eam:[1e-10,1e-9],eamfs:[2e-6,5e-4]};

head("1. Energies and forces of test configurations (energy: relative error; force: largest difference in eV/A)");
const timing=[];
for(const c of REF.configs){
  const species=[...new Set(c.el)], pot=potFor(c.pot,species), n=c.el.length, x=Float64Array.from(c.pos), type=Int32Array.from(c.el.map(e=>species.indexOf(e)));
  const box={L:c.box,p:c.pbc.map(v=>!!v)}, lim=LIM[c.pot.kind];
  const t0=process.hrtime.bigint(), r=FF.evaluate(pot,n,x,type,box,true), ms=Number(process.hrtime.bigint()-t0)/1e6;
  let df=0, fm=0; for(let i=0;i<n*3;i++){ df=Math.max(df,Math.abs(r.F[i]-c.F[i])); fm=Math.max(fm,Math.abs(c.F[i])); }
  row(c.name,"energy, "+n+" atoms (eV)",r.E.toFixed(7),c.E.toFixed(7),Math.abs(r.E/c.E-1),lim[0]);
  row("","force, largest "+fm.toFixed(1)+" eV/A","","",df,lim[1]*Math.max(1,fm));
  if(pot.computeExact){ const t=FF.evaluate(pot,n,x,type,box,false); let d2=0; for(let i=0;i<n*3;i++) d2=Math.max(d2,Math.abs(t.F[i]-r.F[i]));
    row("","tables as used in a run: energy",t.E.toFixed(7),r.E.toFixed(7),Math.abs(t.E/r.E-1),1e-8); row("","tables as used in a run: force","","",d2,2e-7*Math.max(1,fm)); }
  timing.push([c.name,n,r.pairs,ms]);
}

head("2. Force is minus the slope of the energy (central differences on 6 coordinates, eV/A)");
for(const c of REF.configs){
  const species=[...new Set(c.el)], pot=potFor(c.pot,species), n=c.el.length, x=Float64Array.from(c.pos), type=Int32Array.from(c.el.map(e=>species.indexOf(e))), box={L:c.box,p:c.pbc.map(v=>!!v)};
  const F=FF.evaluate(pot,n,x,type,box,false).F; let worst=0, fm=0; const h=1e-5;
  for(let q=0;q<6;q++){ const k=(q*7919+3)%(n*3), x0=x[k]; x[k]=x0+h; const ep=FF.evaluate(pot,n,x,type,box,false).E; x[k]=x0-h; const em=FF.evaluate(pot,n,x,type,box,false).E; x[k]=x0;
    worst=Math.max(worst,Math.abs(-(ep-em)/(2*h)-F[k])); fm=Math.max(fm,Math.abs(F[k])); }
  row(c.name,"|F + dE/dx|","","",worst,2e-6*Math.max(1,fm)); }

head("3. Perfect crystals: lattice constant (A) and energy per atom (eV) at the minimum; error is absolute");
function lattice(kind,a,rep,c){ let b, cell=[a,a,a]; const f=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]];
  if(kind==="fcc") b=f.map(v=>[...v,0]); else if(kind==="bcc") b=[[0,0,0,0],[.5,.5,.5,0]];
  else if(kind==="diamond"||kind==="zincblende") b=[...f.map(v=>[...v,0]),...f.map(v=>[v[0]+.25,v[1]+.25,v[2]+.25,kind==="diamond"?0:1])];
  else if(kind==="rocksalt") b=[...f.map(v=>[...v,0]),...[[.5,0,0],[0,.5,0],[0,0,.5],[.5,.5,.5]].map(v=>[...v,1])];
  else if(kind==="graphene"){ b=[[0,0,.5,0],[1/3,0,.5,0],[.5,.5,.5,0],[5/6,.5,.5,0]]; cell=[3*a,Math.sqrt(3)*a,c||20]; }
  const pos=[], sp=[]; for(let i=0;i<rep[0];i++) for(let j=0;j<rep[1];j++) for(let k=0;k<rep[2];k++) for(const v of b){ pos.push((i+v[0])*cell[0],(j+v[1])*cell[1],(k+v[2])*cell[2]); sp.push(v[3]); }
  return {x:Float64Array.from(pos),type:Int32Array.from(sp),L:[cell[0]*rep[0],cell[1]*rep[1],cell[2]*rep[2]]}; }
function perAtom(pot,kind,a,c){ const need=2*pot.rc*1.0001, t=lattice(kind,a,[1,1,1],c), rep=[0,1,2].map(d=>kind==="graphene"&&d===2?1:Math.max(1,Math.ceil(need/t.L[d])));
  const s=lattice(kind,a,rep,c), n=s.type.length; return FF.evaluate(pot,n,s.x,s.type,{L:s.L,p:[true,true,kind!=="graphene"]},true).E/n; }
function minimise(fn,lo,hi){ const g=(Math.sqrt(5)-1)/2; let a=lo,b=hi,c=b-g*(b-a),d=a+g*(b-a),fc=fn(c),fd=fn(d);
  for(let it=0;it<70;it++){ if(fc<fd){ b=d; d=c; fd=fc; c=b-g*(b-a); fc=fn(c); } else{ a=c; c=d; fc=fd; d=a+g*(b-a); fd=fn(d); } }
  /* parabola through three close points for the last digits */ const x0=(a+b)/2, h=2e-3, f0=fn(x0), fm=fn(x0-h), fp=fn(x0+h), xm=x0-h*(fp-fm)/(2*(fp-2*f0+fm)); return [xm,fn(xm)]; }
const crystalOut=[];
for(const c of REF.crystals){ if(/^(ljplain|ionewald)/.test(c.name)){ crystalOut.push([c.name,c.a,c.E,null,null]); continue; }
  const pot=potFor(c.pot,c.species), r=minimise(a=>perAtom(pot,c.kind,a,c.c),c.a*0.97,c.a*1.03), lim=LIM[c.pot.kind];
  row(c.name,"lattice constant",r[0].toFixed(6),c.a.toFixed(6),Math.abs(r[0]-c.a),c.pot.kind==="eamfs"?2e-5:c.pot.kind==="ion"?2e-5:5e-6);
  row("","energy per atom",r[1].toFixed(7),c.E.toFixed(7),Math.abs(r[1]-c.E),Math.max(1e-9,5*lim[0]*Math.abs(c.E)));
  crystalOut.push([c.name,c.a,c.E,r[0],r[1]]); }

head("4. Complementary error function used in the Coulomb sum (reference: Python math.erfc; relative error)");
for(const [x,v] of REF.erfc) row("erfc("+x+")","",FF.erfc(x).toExponential(10),v.toExponential(10),Math.abs(FF.erfc(x)/v-1),1e-12);

head("5. Catalogue");
for(const c of FF.catalogue){ const ok=!!(c.citation&&c.provenance&&c.approximation&&c.source); row(c.id,"citation, provenance, limits",ok?"present":"missing","present",ok?0:1,0); }
{ const a=FF.covering(["C","Si"]).join(","), b=FF.covering(["Cu","Au"]).join(","), c=FF.covering(["Na","Cl"]).join(","), d=FF.covering(["Al","Cu"]).join(",");
  row("covering C+Si","",a,"tersoff-sic",a==="tersoff-sic"?0:1,0); row("covering Cu+Au","",b,"eam-fbd",b==="eam-fbd"?0:1,0); row("covering Na+Cl","",c,"ions-opls",c==="ions-opls"?0:1,0); row("covering Al+Cu","",d||"(none)","(none)",d===""?0:1,0); }

console.log(rows.join("\n"));
console.log("\nFor information (LAMMPS only, not a test of ff.js):");
console.log("  Lennard-Jones solids, what the cutoff costs: taper at 2.5 sigma (default) / taper at 3 sigma / shifted force at 2.5 sigma / plain cutoff at 6 sigma");
for(const el of ["Ne","Ar","Kr","Xe"]){ const g=k=>REF.crystals.find(c=>c.name===k+"-"+el+"-fcc"); console.log("    "+el+"  a = "+["lj","lj3","ljshift","ljplain"].map(k=>g(k).a.toFixed(4)).join(" / ")+" A    E = "+["lj","lj3","ljshift","ljplain"].map(k=>g(k).E.toFixed(5)).join(" / ")+" eV/atom"); }
console.log("  OPLS ions as rock-salt crystals: damped shifted force (default, rc 12 A, alpha 0.2/A) / Ewald sum");
for(const c of REF.crystals.filter(c=>/^ion-/.test(c.name))){ const e=REF.crystals.find(d=>d.name===c.name.replace("ion-","ionewald-")); console.log("    "+pad(c.name.slice(4),16)+"a = "+c.a.toFixed(4)+" / "+e.a.toFixed(4)+" A    E = "+c.E.toFixed(5)+" / "+e.E.toFixed(5)+" eV/atom"); }
console.log("  Coulomb energy of perfect rock salt per ion pair, damped shifted force against Ewald:");
for(const c of REF.coulomb) console.log("    "+(c.method==="ewald"?"Ewald (Madelung constant "+c.madelung.toFixed(6)+")":"DSF alpha "+c.alpha+" rc "+c.rc)+"  "+c.E_pair.toFixed(6)+" eV"+(c.rel_error!==undefined?"  relative error "+c.rel_error.toExponential(2):""));
console.log("\nSingle evaluation times in Node (neighbour list + exact energy and forces):");
for(const t of timing) console.log("  "+pad(t[0],24)+pad(t[1]+" atoms",12)+pad(t[2]+" list entries",22)+t[3].toFixed(1)+" ms");
console.log("\n"+(fails?fails+" FAILED":"all passed")+" ("+rows.filter(r=>/pass$|FAIL$/.test(r)).length+" checks)");
process.exit(fails?1:0);
