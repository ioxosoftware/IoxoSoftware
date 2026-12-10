/* Speed of md.js against atom count: steps per second in Node (one thread) and, with --browser, in a headless Chromium Web Worker
   fed through the real message protocol (positions posted back every batch). Thermostat on, thermal motion, list rebuilds included.
   Run: node tools/forcefield-bench.js [--browser] [--quick] */
const path=require("path"), ROOT=path.join(__dirname,"..");
const FF=require(path.join(ROOT,"ff.js"))(), MD=require(path.join(ROOT,"md.js"))(FF), K=FF.constants;
const quick=process.argv.includes("--quick"), browser=process.argv.includes("--browser");
/* name, potential id, options, lattice, lattice constant (A), atoms per cell, sizes (cells per edge), temperature, time step (fs) */
const CASES=[
  ["argon, Lennard-Jones","lj-opls",{species:["Ar"]},"fcc",5.27,4,[6,10,15,20,24,30,40],60,5],
  ["copper, embedded atom","eam-fbd",{species:["Cu"]},"fcc",3.615,4,[6,10,15,24,30],600,2],
  ["iron, embedded atom","eam-fe",{species:["Fe"]},"bcc",2.8553,2,[13,30],600,2],
  ["silicon, Stillinger-Weber","sw-si",{},"diamond",5.431,8,[5,8,12,19,24],600,1],
  ["mW water","sw-mw",{},"diamond",6.2,8,[12,19],250,5],
  ["diamond, Tersoff","tersoff-sic",{species:["C"]},"diamond",3.566,8,[5,8,12,19,24],600,0.5],
  ["salt, ions rc 12 A","ions-opls",{species:["Na","Cl"]},"rocksalt",6.0,8,[5,8,12,19],300,2],
  ["salt, ions rc 9 A","ions-opls",{species:["Na","Cl"],rc:9,alpha:0.25},"rocksalt",6.0,8,[5,8,12,19],300,2] ];
function lattice(kind,a,r){ const f=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]]; let b;
  if(kind==="fcc") b=f.map(v=>[...v,0]); else if(kind==="bcc") b=[[0,0,0,0],[.5,.5,.5,0]]; else if(kind==="diamond") b=[...f.map(v=>[...v,0]),...f.map(v=>[v[0]+.25,v[1]+.25,v[2]+.25,0])];
  else b=[...f.map(v=>[...v,0]),...[[.5,0,0],[0,.5,0],[0,0,.5],[.5,.5,.5]].map(v=>[...v,1])];
  const n=b.length*r*r*r, x=new Float64Array(n*3), type=new Int32Array(n); let q=0;
  for(let i=0;i<r;i++) for(let j=0;j<r;j++) for(let k=0;k<r;k++) for(const v of b){ type[q/3]=v[3]; x[q++]=(i+v[0]-r/2)*a; x[q++]=(j+v[1]-r/2)*a; x[q++]=(k+v[2]-r/2)*a; }
  return {n,x,type,L:r*a}; }
const pad=(s,n)=>String(s).padEnd(n);
function nodeBench(){
  console.log("Node "+process.version+", one thread. Calibration: "+calib().toFixed(2)+" ns to add three numbers from a typed array on this machine");
  console.log(pad("system",28)+pad("atoms",10)+pad("list entries",14)+pad("ms/step",10)+pad("steps/s",10)+pad("rebuild every",15)+"simulated time per second of running");
  for(const c of CASES) for(const r of (quick?c[6].slice(0,3):c[6])){ const s=lattice(c[3],c[4],r); let sim;
    try{ sim=MD.create({pot:FF.create(c[1],c[2]),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:"wrap"},dt:c[8]/K.fs_per_tu,T:c[7],thermo:true,io:"native",seed:1}); }catch(e){ console.log(pad(c[0],28)+pad(s.n,10)+"skipped: "+e.message); continue; }
    sim.thermalise(c[7]); sim.step(3); const t0=Date.now(), rb=sim.rebuilds; let k=0; do{ sim.step(1); k++; }while(Date.now()-t0<(quick?700:2500)||k<4); const ms=(Date.now()-t0)/k;
    console.log(pad(c[0],28)+pad(s.n,10)+pad(sim.pairs,14)+pad(ms.toFixed(2),10)+pad((1000/ms).toFixed(1),10)+pad(sim.rebuilds>rb?(k/(sim.rebuilds-rb)).toFixed(1)+" steps":"-",15)+(c[8]*1000/ms/1000).toFixed(3)+" ps"); } }
function calib(){ const N=3e6, a=new Float64Array(N*3).fill(0.5); let c=0; const f=()=>{ let s=0; for(let i=0;i<N;i++) s+=a[i*3]+a[i*3+1]+a[i*3+2]; return s; }; f(); const t=process.hrtime.bigint(); c=f(); return Number(process.hrtime.bigint()-t)/N; }
async function browserBench(){ const { chromium }=require("playwright");
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]}), p=await b.newPage();
  await p.goto("about:blank"); await p.addScriptTag({path:path.join(ROOT,"ff.js")}); await p.addScriptTag({path:path.join(ROOT,"md.js")});
  console.log("\nHeadless Chromium "+b.version()+", one Web Worker, frames of Float32 positions posted to the page and acknowledged (12 ms batches, at most 10 steps per frame)");
  console.log(pad("system",28)+pad("atoms",10)+pad("ms/step",10)+pad("steps/s",10)+pad("frames/s",10)+"worker start (ms)");
  for(const c of CASES) for(const r of (quick?c[6].slice(1,3):c[6].slice(1))){ const s=lattice(c[3],c[4],r), B=K.bohr_A;
    const res=await p.evaluate(a=>new Promise((res,rej)=>{ const MD=mdEngine(ffLib()), W=MD.spawn(ffLib,mdEngine), t0=performance.now(); let t1=0, frames=0, steps=0, s0=0, ready=0, f0=0;
      W.onerror=e=>rej(new Error(e.message));
      W.onmessage=ev=>{ const m=ev.data; if(m.type==="error"){ W.terminate(); res({error:m.message}); return; }
        if(m.type==="ready"){ ready=performance.now()-t0; W.postMessage({type:"set",thermalise:a.T}); W.postMessage({type:"run",budgetMs:12,maxSteps:10,f32:true}); return; }
        if(m.type!=="frame") return; W.postMessage({type:"ack"}); frames++; steps=m.steps; if(frames===2){ t1=performance.now(); s0=steps; f0=frames; }
        if(t1&&performance.now()-t1>a.ms&&steps>s0){ W.terminate(); const dt=performance.now()-t1; res({ms:dt/(steps-s0),fps:(frames-f0)*1000/dt,ready}); } };
      W.postMessage({type:"init",id:1,cfg:{pot:{ff:a.id,opts:a.opts},n:a.n,x:a.x,type:a.type,box:{L:a.L,wall:"wrap"},dt:a.dt,T:a.T,thermo:true,seed:1}}); }),
      {id:c[1],opts:c[2],n:s.n,x:Array.from(s.x,v=>v/B),type:Array.from(s.type),L:s.L/B,dt:c[8]/0.0241888,T:c[7],ms:quick?1500:4000});
    console.log(pad(c[0],28)+pad(s.n,10)+(res.error?"skipped: "+res.error:pad(res.ms.toFixed(2),10)+pad((1000/res.ms).toFixed(1),10)+pad(res.fps.toFixed(1),10)+res.ready.toFixed(0))); }
  await b.close(); }
(async()=>{ nodeBench(); if(browser) await browserBench(); })();
