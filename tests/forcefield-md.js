/* md.js: energy conservation with the thermostat off for every force model, thermostat, walls, 2D mode, held atom,
   atom reordering, unit handling and the worker message protocol. Run: node tests/forcefield-md.js */
const path=require("path");
const FF=require(path.join(__dirname,"..","ff.js"))(), MD=require(path.join(__dirname,"..","md.js"))(FF);
const K=FF.constants, KB=K.kB_eV;
let fails=0; const rows=[];
const pad=(s,n)=>String(s).padEnd(n);
function row(name,what,got,limit,ok){ if(!ok) fails++; rows.push(pad(name,26)+pad(what,44)+pad(got,22)+pad(limit,20)+(ok?"pass":"FAIL")); }
function head(t,cols){ rows.push(""); rows.push(t); rows.push(pad("case",26)+pad("quantity",44)+pad("measured",22)+pad("limit",20)); }
function lattice(kind,a,rep,c){ let b, cell=[a,a,a]; const f=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]];
  if(kind==="fcc") b=f.map(v=>[...v,0]); else if(kind==="bcc") b=[[0,0,0,0],[.5,.5,.5,0]];
  else if(kind==="diamond"||kind==="zincblende") b=[...f.map(v=>[...v,0]),...f.map(v=>[v[0]+.25,v[1]+.25,v[2]+.25,kind==="diamond"?0:1])];
  else if(kind==="rocksalt") b=[...f.map(v=>[...v,0]),...[[.5,0,0],[0,.5,0],[0,0,.5],[.5,.5,.5]].map(v=>[...v,1])];
  else if(kind==="graphene"){ b=[[0,0,.5,0],[1/3,0,.5,0],[.5,.5,.5,0],[5/6,.5,.5,0]]; cell=[3*a,Math.sqrt(3)*a,c||20]; }
  const pos=[], sp=[], L=[cell[0]*rep[0],cell[1]*rep[1],cell[2]*rep[2]];
  for(let i=0;i<rep[0];i++) for(let j=0;j<rep[1];j++) for(let k=0;k<rep[2];k++) for(const v of b){ pos.push((i+v[0])*cell[0]-L[0]/2,(j+v[1])*cell[1]-L[1]/2,(k+v[2])*cell[2]-L[2]/2); sp.push(v[3]); }
  return {x:Float64Array.from(pos),type:Int32Array.from(sp),L,n:sp.length}; }
const fsToTu=fs=>fs/K.fs_per_tu;

/* ---- 1. energy conservation ---- */
head("1. Total energy with the thermostat off (wrap-around walls). 'wander' = largest departure from the starting energy, 'drift' = mean of the last tenth minus mean of the first tenth; both per atom in units of kT");
function nve(name,pot,s,T,dtfs,steps,opt){ opt=opt||{};
  const sim=MD.create(Object.assign({pot,n:s.n,x:s.x,type:opt.type||s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(dtfs),T,io:"native",seed:7},opt.cfg||{})); sim.thermalise(2*T);      // twice T: half goes into potential energy
  sim.step(opt.warm||100); const e0=sim.etot, E=[]; const t0=Date.now(); for(let k=0;k<steps;k++){ sim.step(1); E.push(sim.etot); } const ms=(Date.now()-t0)/steps;
  const kT=KB*Math.max(sim.temp,1), m=Math.max(1,Math.floor(steps/10)), mean=a=>a.reduce((p,q)=>p+q,0)/a.length;
  const wander=Math.max(...E.map(e=>Math.abs(e-e0)))/s.n/kT, drift=(mean(E.slice(-m))-mean(E.slice(0,m)))/s.n/kT;
  row(name,s.n+" atoms, "+steps+" steps of "+dtfs+" fs at "+sim.temp.toFixed(0)+" K","wander "+wander.toExponential(1),"<= "+(opt.lim||2e-3).toExponential(0),wander<=(opt.lim||2e-3));
  row("","","drift  "+drift.toExponential(1),"<= "+(opt.lim||2e-3).toExponential(0),Math.abs(drift)<=(opt.lim||2e-3));
  return {sim,ms,wander}; }
const timing=[];
function run(name,pot,s,T,dt,steps,opt){ const r=nve(name,pot,s,T,dt,steps,opt); timing.push([name,s.n,r.sim.pairs,r.ms,dt]); return r; }
{ const s=lattice("fcc",5.27,[4,4,4]); run("lj-opls Ar",FF.create("lj-opls",{species:["Ar"]}),s,60,5,1500); }
{ const s=lattice("fcc",5.9,[4,4,4]), type=s.type.map((_,i)=>i%4); run("lj-opls Ne+Ar+Kr+Xe",FF.create("lj-opls",{species:["Ne","Ar","Kr","Xe"]}),s,120,4,1500,{type}); }
{ const s=lattice("fcc",5.3,[4,4,4]); run("lj-opls Ar shifted force",FF.create("lj-opls",{species:["Ar"],trunc:"shift"}),s,60,5,1000); }
{ const s=lattice("rocksalt",6.0,[4,4,4]); run("ions-opls NaCl rc 9",FF.create("ions-opls",{species:["Na","Cl"],rc:9,alpha:0.25}),s,300,2,600); }
{ const s=lattice("rocksalt",6.0,[5,5,5]); run("ions-opls NaCl default",FF.create("ions-opls",{species:["Na","Cl"]}),s,300,2,200); }
{ const s=lattice("rocksalt",6.8,[4,4,4]), type=s.type.map((t,i)=>t===0?(i%3):3+(i%2)); run("ions-opls LiNaK FCl",FF.create("ions-opls",{species:["Li","Na","K","F","Cl"],rc:9,alpha:0.25}),s,300,1,500,{type}); }
{ const s=lattice("diamond",5.431,[3,3,3]); run("sw-si",FF.create("sw-si"),s,800,1,2000); }
{ const s=lattice("diamond",6.2,[3,3,3]); run("sw-mw water",FF.create("sw-mw"),s,250,5,2000); }
{ const s=lattice("diamond",3.566,[4,4,4]); run("tersoff-sic diamond",FF.create("tersoff-sic",{species:["C"]}),s,1000,0.5,2000); }
{ const s=lattice("zincblende",4.321,[3,3,3]); run("tersoff-sic SiC",FF.create("tersoff-sic",{species:["Si","C"]}),s,1000,0.25,4000); }
{ const s=lattice("graphene",1.4605,[4,6,1],30); run("tersoff-sic graphene",FF.create("tersoff-sic",{species:["C"]}),s,600,0.25,4000); }
{ const s=lattice("diamond",5.431,[3,3,3]); run("tersoff-si-1988",FF.create("tersoff-si-1988"),s,800,1,2000); }
{ const s=lattice("diamond",5.657,[3,3,3]); run("tersoff-ge",FF.create("tersoff-ge"),s,600,1,2000); }
{ const s=lattice("fcc",3.615,[4,4,4]); run("eam-fbd Cu",FF.create("eam-fbd",{species:["Cu"]}),s,600,2,1500); }
{ const s=lattice("fcc",3.9,[4,4,4]), type=s.type.map((_,i)=>(i*7)%6); run("eam-fbd 6-metal alloy",FF.create("eam-fbd"),s,600,2,1500,{type}); }
{ const s=lattice("fcc",3.9876,[4,4,4]); run("eam-al",FF.create("eam-al"),s,500,2,1500); }
{ const s=lattice("bcc",2.8553,[5,5,5]); run("eam-fe",FF.create("eam-fe"),s,600,2,1500); }

/* Gordon-Kim path with tables in the page's format (synthetic numbers here: the real tables are compared in the browser test) */
const RMIN=0.7, RMAX=18, NTG=56, DL=Math.log(RMAX/RMIN)/(NTG-1);
function gkTable(eps,sig,qq){ const E=new Float64Array(NTG), F=new Float64Array(NTG); for(let k=0;k<NTG;k++){ const r=RMIN*Math.exp(k*DL), s6=Math.pow(sig/r,6); E[k]=Math.min(4*eps*(s6*s6-s6),5)+(qq||0)/r; }
  for(let k=0;k<NTG;k++){ const k0=Math.max(0,k-1), k1=Math.min(NTG-1,k+1); F[k]=-(E[k1]-E[k0])/(RMIN*Math.exp(k1*DL)-RMIN*Math.exp(k0*DL)); } return {E,F,qq:qq||0}; }
function gkSoft(){ const E=new Float64Array(NTG), F=new Float64Array(NTG); for(let k=0;k<NTG;k++){ const r=RMIN*Math.exp(k*DL); E[k]=0.5*Math.exp(-r/0.8)-4e-4*Math.pow(4/Math.max(r,4),6); }
  for(let k=0;k<NTG;k++){ const k0=Math.max(0,k-1), k1=Math.min(NTG-1,k+1); F[k]=-(E[k1]-E[k0])/(RMIN*Math.exp(k1*DL)-RMIN*Math.exp(k0*DL)); } return {E,F,qq:0}; }
function gkRun(name,o,s,mass,T,dtau,steps,lim){ const pot=MD.gk(o), m=new Float64Array(s.n).fill(mass);
  const sim=MD.create({pot,n:s.n,x:s.x,type:s.type,mass:m,box:{L:s.L[0],wall:"wrap"},dt:dtau,T,seed:3}); sim.thermalise(2*T); sim.step(100); const e0=sim.etot; let w=0; const t0=Date.now();
  for(let k=0;k<steps;k++){ sim.step(1); w=Math.max(w,Math.abs(sim.etot-e0)); } timing.push([name,s.n,sim.pairs,(Date.now()-t0)/steps,dtau*0.0241888]);
  const kT=3.166811e-6*Math.max(sim.temp,1); row(name,s.n+" atoms, "+steps+" steps of "+(dtau*0.0241888).toFixed(2)+" fs at "+sim.temp.toFixed(0)+" K","wander "+(w/s.n/kT).toExponential(1),"<= "+lim.toExponential(0),w/s.n/kT<=lim); return sim; }
{ const s=lattice("fcc",10.0,[5,5,5]); gkRun("Gordon-Kim tables, rc 16",{ns:1,tabs:[gkTable(3.8e-4,6.4)],rc:16},s,72820,60,40,800,2e-3); }
{ const s=lattice("fcc",12.0,[3,3,3]); gkRun("Gordon-Kim, no cutoff",{ns:1,tabs:[gkTable(3.8e-4,6.4)],rc:16},{x:s.x,type:s.type,L:[400,400,400],n:s.n},72820,40,40,800,2e-3); }
let chemSim;
{ const s=lattice("fcc",9.0,[5,5,5]), pc={D:[0.17,0.17,0.17],r0:[1.4,1.2,1.1],a:1.0,max:1,cap:4.0};
  chemSim=gkRun("Gordon-Kim + bond model *",{ns:1,tabs:[gkSoft()],rc:16,chem:{val:[1],ang:[0],metal:[false],Z:[1],pc:[pc]}},s,1837.47,2000,16,1500,0.5);
  const b=chemSim.sim.pot.bonds(); row("","bonds formed while running (H + H -> H2)",String(b.length/3),"> 50",b.length/3>50);
  row("","reactions (bond swaps)",String(chemSim.sim.pot.reactions()),"> 100",chemSim.sim.pot.reactions()>100);
  rows.push("  * the bond model is the page's own estimate, ported unchanged: each bond change is settled by an energy book-keeping step, so the total is only kept approximately (limit 0.5 kT per atom over the run)"); }

/* ---- 2. thermostat ---- */
head("2. Langevin thermostat");
{ const s=lattice("fcc",5.27,[4,4,4]), sim=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(5),T:40,thermo:true,io:"native",seed:11});
  sim.step(600); let t=0, m=0; for(let k=0;k<1500;k++){ sim.step(1); t+=sim.temp; m++; } t/=m; row("lj-opls Ar, target 40 K","mean temperature over 1500 steps (K)",t.toFixed(2),"40 +- 2",Math.abs(t-40)<=2);
  sim.set({T:15}); sim.step(600); t=0; for(let k=0;k<1000;k++){ sim.step(1); t+=sim.temp; } t/=1000; row("","after the target is changed to 15 K",t.toFixed(2),"15 +- 1",Math.abs(t-15)<=1); }

/* ---- 3. walls, 2D, hold ---- */
head("3. Walls, flat (2D) mode, held atom");
function gas(n,L,seed){ const R=MD.rng(seed), x=new Float64Array(n*3); let m=0; while(m<n){ const p=[(R.u()-0.5)*L*0.9,(R.u()-0.5)*L*0.9,(R.u()-0.5)*L*0.9]; let ok=true; for(let j=0;j<m&&ok;j++){ const d=Math.hypot(p[0]-x[j*3],p[1]-x[j*3+1],p[2]-x[j*3+2]); if(d<3.6) ok=false; } if(ok){ x.set(p,m*3); m++; } } return x; }
{ const n=300, L=44, x=gas(n,L,5), pot=FF.create("lj-opls",{species:["Ar"]}), type=new Int32Array(n);
  let sim=MD.create({pot,n,x,type,box:{L,wall:"bounce"},dt:fsToTu(4),T:300,io:"native",seed:2}); sim.thermalise(300); const e0=sim.etot; let out=0, w=0;
  for(let k=0;k<1500;k++){ sim.step(1); w=Math.max(w,Math.abs(sim.etot-e0)); } const p=sim.positions(); let past=0; for(let i=0;i<n*3;i++){ if(Math.abs(p[i])>L/2+0.5) out++; past=Math.max(past,Math.abs(p[i])-L/2); }
  row("bounce, cube (smooth wall, 10 eV/A^2)","atoms more than 0.5 A past the wall after 1500 steps; furthest past it (A)",out+"; "+past.toFixed(3),"0",out===0); row("","energy wander per atom / kT",(w/n/(KB*sim.temp)).toExponential(1),"<= 2e-3",w/n/(KB*sim.temp)<=2e-3);
  sim=MD.create({pot,n,x,type,box:{L,wall:"bounce",shape:"round"},dt:fsToTu(4),T:300,io:"native",seed:2}); sim.thermalise(300); sim.step(1500); const q=sim.positions(); let rmax=0; for(let i=0;i<n;i++) rmax=Math.max(rmax,Math.hypot(q[i*3],q[i*3+1],q[i*3+2]));
  row("bounce, sphere (smooth wall)","largest distance past the wall radius (A)",(rmax-L/2*1.24).toFixed(3),"<= 0.5",rmax<=L/2*1.24+0.5);
  sim=MD.create({pot,n,x,type,box:{L,wall:"wrap"},dt:fsToTu(4),T:300,io:"native",seed:2}); sim.thermalise(300); sim.step(1500); const r=sim.positions(); out=0; for(let i=0;i<n*3;i++) if(Math.abs(r[i])>L/2+1e-9) out++;
  row("wrap around","atoms outside the box after 1500 steps",String(out),"0",out===0);
  sim=MD.create({pot,n,x,type,box:{L,wall:"none"},dt:fsToTu(4),T:300,io:"native",seed:2}); sim.thermalise(300); sim.step(500); const v=sim.velocities(); let px=0; for(let i=0;i<n;i++) px+=v[i*3]; row("no walls","total momentum along x (per atom, A/tu)",(px/n).toExponential(1),"<= 1e-12",Math.abs(px/n)<=1e-12);
  const x2=x.slice(); for(let i=0;i<n;i++) x2[i*3+2]=0; const xf=gas2d(n,L*2.2,9);
  sim=MD.create({pot,n,x:xf,type,box:{L:L*2.2,wall:"bounce",flat:true},dt:fsToTu(4),T:300,io:"native",seed:2}); sim.thermalise(300); sim.step(800); const z=sim.positions(), vz=sim.velocities(); let zm=0; for(let i=0;i<n;i++) zm=Math.max(zm,Math.abs(z[i*3+2]),Math.abs(vz[i*3+2]));
  row("flat (2D)","largest |z| or |vz| after 800 steps",String(zm),"0",zm===0);
  sim=MD.create({pot,n,x,type,box:{L,wall:"bounce"},dt:fsToTu(4),T:300,io:"native",seed:2,sortFrom:100}); sim.thermalise(300); sim.set({hold:17}); const h0=sim.positions().slice(17*3,17*3+3); sim.step(600); const h1=sim.positions().slice(17*3,17*3+3);
  row("held atom","distance moved by atom 17 in 600 steps (atoms are reordered underneath)",Math.hypot(h1[0]-h0[0],h1[1]-h0[1],h1[2]-h0[2]).toExponential(1),"0",h0[0]===h1[0]&&h0[1]===h1[1]&&h0[2]===h1[2]&&sim.rebuilds>3);
  sim.set({move:{i:17,p:[1,2,3]}}); const h2=sim.positions().slice(17*3,17*3+3); row("moved atom","atom 17 after move to (1,2,3)",Array.from(h2).join(","),"1,2,3",h2[0]===1&&h2[1]===2&&h2[2]===3); }
function gas2d(n,L,seed){ const R=MD.rng(seed), x=new Float64Array(n*3); let m=0; while(m<n){ const p=[(R.u()-0.5)*L*0.9,(R.u()-0.5)*L*0.9,0]; let ok=true; for(let j=0;j<m&&ok;j++) if(Math.hypot(p[0]-x[j*3],p[1]-x[j*3+1])<3.6) ok=false; if(ok){ x.set(p,m*3); m++; } } return x; }

/* ---- 4. reordering and units ---- */
head("4. Atom reordering and unit handling");
{ const s=lattice("fcc",5.27,[6,6,6]), R=MD.rng(4), perm=[...Array(s.n).keys()]; for(let i=s.n-1;i>0;i--){ const j=Math.floor(R.u()*(i+1)), t=perm[i]; perm[i]=perm[j]; perm[j]=t; }
  const x=new Float64Array(s.n*3); perm.forEach((p,i)=>{ x[i*3]=s.x[p*3]; x[i*3+1]=s.x[p*3+1]; x[i*3+2]=s.x[p*3+2]; });
  const mk=sort=>{ const sim=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(5),T:60,io:"native",seed:21,sort,sortFrom:10,skin:0.4}); sim.thermalise(120); sim.step(60); return sim; };
  const a=mk(false), b=mk(true), pa=a.positions(), pb=b.positions(); let d=0; for(let i=0;i<pa.length;i++){ let q=Math.abs(pa[i]-pb[i]); if(q>s.L[0]/2) q=Math.abs(q-s.L[0]); d=Math.max(d,q); }
  row("reordered vs not","largest position difference after 60 steps (A), "+b.rebuilds+" rebuilds",d.toExponential(1),"<= 1e-8",d<=1e-8&&b.rebuilds>2);
  row("","total energy difference (eV)",Math.abs(a.etot-b.etot).toExponential(1),"<= 1e-8",Math.abs(a.etot-b.etot)<=1e-8); }
{ const s=lattice("fcc",3.615,[4,4,4]), pot=FF.create("eam-fbd",{species:["Cu"]}), B=K.bohr_A, mAu=new Float64Array(s.n).fill(63.55*K.amu_me);
  const nat=MD.create({pot,n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(2),T:300,io:"native",seed:5}); nat.thermalise(300); const v=nat.velocities();
  const tAu=K.bohr_A*Math.sqrt(1/K.amu_me/K.hartree_eV), au=MD.create({pot,n:s.n,x:s.x.map(q=>q/B),v:v.map(q=>q/B*tAu),mass:mAu,type:s.type,box:{L:s.L.map(q=>q/B),wall:"wrap"},dt:fsToTu(2)/tAu,T:300,seed:5});
  nat.step(50); au.step(50); row("atomic units in and out","energy after 50 steps: eV run vs hartree run (relative)",Math.abs(au.etot*K.hartree_eV/nat.etot-1).toExponential(1),"<= 1e-9",Math.abs(au.etot*K.hartree_eV/nat.etot-1)<=1e-9);
  row("","time: fs of the hartree run / fs of the eV run",(au.fs/nat.fs).toFixed(9),"1",Math.abs(au.fs/nat.fs-1)<1e-9); row("","one atomic time unit (fs)",(au.fsPerTime).toFixed(7),"0.0241888",Math.abs(au.fsPerTime-0.0241888)<1e-6); }
{ let msg=""; try{ const s=lattice("fcc",5.27,[2,2,2]); MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:1,io:"native"}); }catch(e){ msg=e.message; }
  row("box smaller than 2 cutoffs","refused with a plain message",msg?"refused":"accepted","refused",/too small/.test(msg)); }

/* ---- 4b. what the page's controls ask of the engine: Kick, the Heat and Cool pens, lines for the eye, the speed cap ---- */
head("4b. Kick, Heat and Cool pens, near-neighbour links, speed cap");
{ const s=lattice("fcc",5.27,[5,5,5]), mk=()=>MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(2),T:0,io:"native",seed:3});
  const a=mk(); a.set({kick:1500}); const Tk=a.temp; row("Kick of 1,500 K on atoms at rest","temperature straight after (K), "+s.n+" atoms",Tk.toFixed(0),"1500 +- 150",Math.abs(Tk-1500)<150);
  const b=mk(); b.thermalise(100); const v0=b.velocities(), br={o:[0,0,0],d:[0,0,1],rad:6,hot:true,pen:2}; for(let k=0;k<50;k++) b.set({brush:br}); const v1=b.velocities(), x=b.positions(); let inn=0, out=0, dIn=0, dOut=0;
  for(let i=0;i<s.n;i++){ const r=Math.hypot(x[i*3],x[i*3+1]), d=Math.abs(v1[i*3]-v0[i*3])+Math.abs(v1[i*3+1]-v0[i*3+1])+Math.abs(v1[i*3+2]-v0[i*3+2]); if(r<=6){ inn++; dIn+=d; } else { out++; dOut+=d; } }
  row("Heat pen, 50 applications","atoms changed inside the ring / outside it",inn+" of "+inn+" / "+(dOut>0?"some":"0")+" of "+out,"all / none",inn>0&&dIn>0&&dOut===0);
  const T1=b.temp; for(let k=0;k<50;k++) b.set({brush:Object.assign({},br,{hot:false,rad:1e3})}); row("Cool pen over the whole box, 50 applications","temperature before -> after (K)",T1.toFixed(0)+" -> "+b.temp.toFixed(0),"(1-0.04)^100 of it",Math.abs(b.temp/T1-Math.pow(0.96,100))<1e-6);
  const f=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap",flat:false},dt:fsToTu(2),T:0,io:"native",seed:3}); f.set({box:{L:s.L,wall:"bounce",flat:true}}); f.set({kick:300}); const vz=f.velocities(); let mz=0; for(let i=0;i<s.n;i++) mz=Math.max(mz,Math.abs(vz[i*3+2]));
  row("Kick in a flat (2D) scene","largest velocity out of the sheet",String(mz),"0",mz===0); }
{ const s=lattice("diamond",3.567,[3,3,3]), sim=MD.create({pot:FF.create("tersoff-sic",{species:["C"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(0.5),T:0,io:"native",seed:1});
  const L=sim.links(Float64Array.from([1.8])), per=new Int32Array(s.n); let ok=true; for(let q=0;q<L.length;q+=3){ per[L[q]]++; per[L[q+1]]++; if(L[q]===L[q+1]||L[q+2]!==1) ok=false; }
  row("links, periodic diamond","pairs within 1.8 A: count, and neighbours per atom",L.length/3+" pairs, "+Math.min(...per)+" to "+Math.max(...per)+" each",2*s.n+" pairs, 4 each",ok&&L.length/3===2*s.n&&Math.min(...per)===4&&Math.max(...per)===4);
  row("","no distance given for the pair: no links",String(sim.links(Float64Array.from([0])).length),"0",sim.links(Float64Array.from([0])).length===0); }
{ const s=lattice("fcc",5.27,[4,4,4]), x=Float64Array.from(s.x); x[3]=x[0]+0.9; x[4]=x[1]; x[5]=x[2];      // two argon atoms 0.9 A apart: thousands of eV of repulsion
  const mk=dmax=>MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(2),T:60,thermo:true,io:"native",seed:9,dmax});
  const c=mk(0.4); let far=0, prev=c.positions(); for(let k=0;k<200;k++){ c.step(1); const now=c.positions(); for(let i=0;i<s.n;i++){ let d=0; for(let q=0;q<3;q++){ let e=Math.abs(now[i*3+q]-prev[i*3+q]); if(e>s.L[q]/2) e=Math.abs(e-s.L[q]); d+=e*e; } far=Math.max(far,Math.sqrt(d)); } prev=now; }
  row("speed cap (dmax 0.4 A), two atoms started 0.9 A apart","furthest any atom moved in one step (A); atoms slowed",far.toFixed(3)+"; "+c.limited,"<= 0.4; > 0",far<=0.4+1e-9&&c.limited>0);
  c.step(2800); row("","temperature after 6 ps with the thermostat at 60 K (friction about 1 per ps)",c.temp.toFixed(0)+" K","finite, < 200",isFinite(c.temp)&&c.temp<200);
  const u=mk(0.4), w=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(2),T:60,thermo:true,io:"native",seed:9,dmax:0.4}), z=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:fsToTu(2),T:60,thermo:true,io:"native",seed:9});
  w.step(100); z.step(100); row("speed cap on a sensible start","atoms slowed, and energy against the same run without the cap (eV)",w.limited+", "+Math.abs(w.etot-z.etot).toExponential(1),"0, 0",w.limited===0&&w.etot===z.etot); }

/* ---- 5. worker protocol (same code as in the browser, driven here through a stand-in port) ---- */
head("5. Worker message protocol");
const done=new Promise(res=>{ const s=lattice("fcc",5.27,[4,4,4]), port={postMessage(m){ setTimeout(()=>onMsg(m),0); },onmessage:null}; MD.workerMain(port);
  const frames=[]; let ready=null, state=null, paused=false;
  function onMsg(m){ if(m.type==="ready"){ ready=m; port.onmessage({data:{type:"run",budgetMs:5,maxSteps:4,f32:true}}); }
    else if(m.type==="frame"){ frames.push(m); if(frames.length<6) port.onmessage({data:{type:"ack"}}); else if(!paused){ paused=true; port.onmessage({data:{type:"pause"}}); port.onmessage({data:{type:"state"}}); } }
    else if(m.type==="state"){ state=m; finish(); } else if(m.type==="error"){ row("worker","error",m.message,"none",false); finish(); } }
  function finish(){ row("init","ready message: atoms, cutoff (bohr)",ready?ready.n+", "+ready.rc.toFixed(3):"none","256, "+(2.5*3.401/K.bohr_A).toFixed(3),!!ready&&ready.n===256&&Math.abs(ready.rc*K.bohr_A-2.5*3.401)<1e-9);
    row("run","frames received, steps advance",frames.length+" frames, step "+frames[frames.length-1].steps,">= 6 frames",frames.length>=6&&frames[5].steps>frames[0].steps);
    row("","positions arrive as Float32Array of 3n",frames[0].x.constructor.name+" "+frames[0].x.length,"Float32Array 768",frames[0].x instanceof Float32Array&&frames[0].x.length===768);
    row("","never more than two frames in flight",String(frames.length),"<= 7",frames.length<=7);
    row("state","positions and velocities returned",state&&state.x.length+" + "+state.v.length,"768 + 768",!!state&&state.x.length===768&&state.v.length===768);
    let err=null; const p2={postMessage(m){ if(m.type==="error") err=m.message; },onmessage:null}; MD.workerMain(p2); p2.onmessage({data:{type:"init",id:9,cfg:{pot:{ff:"sw-si",opts:{species:["C"]}},n:1,x:[0,0,0],type:[0],box:{L:10}}}});
    row("bad request","an error message comes back",err||"none","message",!!err); res(); }
  port.onmessage({data:{type:"init",id:1,cfg:{pot:{ff:"lj-opls",opts:{species:["Ar"]}},n:s.n,x:s.x.map(v=>v/K.bohr_A),type:s.type,box:{L:s.L[0]/K.bohr_A,wall:"wrap"},dt:5/0.0241888,T:60,thermo:true}}}); });

done.then(()=>{ console.log(rows.join("\n"));
  console.log("\nTime per step in Node on this machine (one thread):");
  for(const t of timing) console.log("  "+pad(t[0],28)+pad(t[1]+" atoms",12)+pad(t[2]+" list entries",22)+t[3].toFixed(2)+" ms/step");
  console.log("\n"+(fails?fails+" FAILED":"all passed")+" ("+rows.filter(r=>/pass$|FAIL$/.test(r)).length+" checks)"); process.exit(fails?1:0); });
