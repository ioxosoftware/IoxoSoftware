/* md.js in the real page, in headless Chromium:
   1. the Gordon-Kim + bond-model path of md.js against the page's own running sandbox (same atoms, same tables, same bonds);
   2. the worker: same numbers as Node, and a page stays responsive while a worker runs 55,296 atoms (measured on a bare page,
      because the app's own drawing is software-rendered here and would compete for the processor).
   Needs index.html (python3 build.py). Run: node tests/forcefield-browser.js */
const path=require("path"), { chromium }=require("playwright");
const ROOT=path.join(__dirname,".."), FFn=require(path.join(ROOT,"ff.js")), MDn=require(path.join(ROOT,"md.js"));
let fails=0; const rows=[]; const pad=(s,n)=>String(s).padEnd(n);
function row(name,what,got,limit,ok){ if(!ok) fails++; rows.push(pad(name,22)+pad(what,56)+pad(got,22)+pad(limit,14)+(ok?"pass":"FAIL")); }
(async()=>{
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]}); let p=await b.newPage({viewport:{width:1400,height:900}});
  const errs=[]; p.on("pageerror",e=>errs.push(e.message)); p.on("console",m=>{ if(m.type()==="error") errs.push(m.text().slice(0,200)); });
  await p.goto("file://"+path.join(ROOT,"index.html")); await p.waitForTimeout(1500);
  await p.addScriptTag({path:path.join(ROOT,"ff.js")}); await p.addScriptTag({path:path.join(ROOT,"md.js")});

  rows.push("1. md.js Gordon-Kim path against the page's running sandbox (forces in hartree/bohr, energy in hartree)");
  rows.push(pad("scene",22)+pad("quantity",56)+pad("measured",22)+pad("limit",14));
  for(const [box,chem] of [["argon",false],["noble",false],["salt",false],["ions",false],["steam",true],["air",true],["burn",true],["methane",true]]){
    /* the comparison is with the page's own forces, so they are chosen under Forces from (argon and the noble mix start on a published model) */
    await p.evaluate(([box,chem])=>{ document.querySelector('[data-box="'+box+'"]').click(); const e=document.getElementById("ffSel"), v=chem?"bonds":"gk"; if(e.value!==v){ e.value=v; e.dispatchEvent(new Event("change",{bubbles:true})); } },[box,chem]);
    await p.waitForTimeout(1500);
    const r=await p.evaluate(async()=>{ const A=window.__AT, SIM=A.SIM, S=A.S, NB=12; if(!SIM.on||SIM.mode!=="pair") return {skip:"scene is not running on pair forces"};
      const bonds=()=>{ const o=[]; if(!SIM.bN||!SIM.chem) return o; for(let i=0;i<SIM.atoms.length;i++) for(let s=0;s<SIM.bN[i];s++){ const j=SIM.bJ[i*NB+s]; if(j>i) o.push(i,j,SIM.bO[i*NB+s]); } return o; };
      /* wait for a frame in which no bond changed, so the forces on show belong to the bonds on show */
      let prev=bonds().join(), tries=0; for(;;){ await new Promise(r=>requestAnimationFrame(r)); const now=bonds().join(); if(now===prev||++tries>300) break; prev=now; }
      const n=SIM.atoms.length, ns=SIM.ns, X=SIM.X.slice(), F=SIM.F.slice(), epot=SIM.epot, bl=bonds(), FF=ffLib(), MD=mdEngine(FF);
      const o={ns,tabs:SIM.tabs.map(t=>({E:t.E,F:t.F,qq:t.qq})),mul:SIM.mul,RMIN:A.PAIR.RMIN,RMAX:A.PAIR.RMAX,rc:SIM.rc,lj:SIM.lj?SIM.lj.map(t=>t?{E:t.E,F:t.F,qq:0}:null):null};      // the published Lennard-Jones tables between closed molecules, as the page passes them
      if(SIM.chem) o.chem={val:SIM.sps.map(s=>s.chem.val),ang:SIM.sps.map(s=>s.chem.ang),metal:SIM.sps.map(s=>s.chem.metal),Z:SIM.sps.map(s=>s.Z),pc:SIM.pc}, o.bonds=Int32Array.from(bl), o.val=SIM.val.slice();
      const sim=MD.create({pot:MD.gk(o),n,x:X,type:SIM.si,mass:SIM.M,box:{L:SIM.box.L,wall:S.wall,shape:S.border,flat:SIM.flat},dt:16,T:S.temp,seed:1});
      const G=sim.forcesOut(); let d=0, fm=0; for(let i=0;i<n*3;i++){ d=Math.max(d,Math.abs(G[i]-F[i])); fm=Math.max(fm,Math.abs(F[i])); }
      return {n,ns,d,fm,epot,e2:sim.epot,bonds:bl.length/3,wall:S.wall,tries,cut:isFinite(sim.sim.pot.rc)?sim.sim.pot.rc:0}; });
    if(r.skip){ row(box,r.skip,"","",false); continue; }
    row(box+(chem?" (bonds on)":""),r.n+" atoms, "+r.bonds+" bonds, "+(r.cut?"cutoff "+r.cut.toFixed(0):"no cutoff")+": largest force difference",r.d.toExponential(1)+" of "+r.fm.toFixed(3),"<= 1e-6",r.d<=1e-6&&r.tries<=300);
    row("","potential energy: md.js / page",r.e2.toFixed(6)+" / "+r.epot.toFixed(6),"<= 1e-5 rel",Math.abs(r.e2-r.epot)<=1e-5*Math.max(1e-3,Math.abs(r.epot))); }
  await p.close(); p=await b.newPage({viewport:{width:800,height:600}}); p.on("pageerror",e=>errs.push(e.message));      // a bare page: the app's own software-rendered drawing would otherwise compete for the processor
  await p.goto("about:blank"); await p.addScriptTag({path:path.join(ROOT,"ff.js")}); await p.addScriptTag({path:path.join(ROOT,"md.js")});

  rows.push(""); rows.push("2. Worker in Chromium"); rows.push(pad("case",22)+pad("quantity",56)+pad("measured",22)+pad("limit",14));
  /* the same 2,048-atom argon run in a Chromium worker and in Node */
  const FF=FFn(), MD=MDn(FF), K=FF.constants, a=5.27/K.bohr_A, rep=8, xs=[]; for(let i=0;i<rep;i++) for(let j=0;j<rep;j++) for(let k=0;k<rep;k++) for(const v of [[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]]) xs.push((i+v[0]-rep/2)*a,(j+v[1]-rep/2)*a,(k+v[2]-rep/2)*a);
  const cfg={pot:{ff:"lj-opls",opts:{species:["Ar"]}},n:xs.length/3,x:xs,type:new Array(xs.length/3).fill(0),box:{L:rep*a,wall:"wrap"},dt:5/0.0241888,T:60,seed:77};
  const nodeSim=MD.create(Object.assign({},cfg,{pot:FF.create("lj-opls",{species:["Ar"]})})); nodeSim.thermalise(60); nodeSim.step(40);
  const w=await p.evaluate(cfg=>new Promise((res,rej)=>{ const MD=mdEngine(ffLib()), W=MD.spawn(ffLib,mdEngine); const t0=performance.now(); let ready=0;
    W.onerror=e=>rej(new Error(e.message)); W.onmessage=ev=>{ const m=ev.data; if(m.type==="ready"){ ready=performance.now()-t0; W.postMessage({type:"set",thermalise:60}); W.postMessage({type:"steps",k:40}); }
      else if(m.type==="frame"){ W.terminate(); res({ready,epot:m.epot,etot:m.etot,temp:m.temp,steps:m.steps,x0:m.x[0],len:m.x.length,kind:m.x.constructor.name}); } else if(m.type==="error") rej(new Error(m.message)); };
    W.postMessage({type:"init",id:1,cfg}); }),cfg);
  row("worker = Node","2,048 argon atoms, 40 steps: total energy (hartree)",w.etot.toFixed(9)+" / "+nodeSim.etot.toFixed(9),"<= 1e-9 rel",Math.abs(w.etot/nodeSim.etot-1)<=1e-9&&w.steps===40);
  row("","first coordinate (bohr)",w.x0.toFixed(9)+" / "+nodeSim.positions()[0].toFixed(9),"<= 1e-8",Math.abs(w.x0-nodeSim.positions()[0])<=1e-8);
  row("","worker ready after (ms, includes compiling 190 kB of source)",w.ready.toFixed(0),"reported",true);
  /* responsiveness: 55,296 argon atoms stepping in the worker while the page counts its own animation frames */
  const base=await p.evaluate(()=>new Promise(res=>{ const g=[]; let last=0; const t0=performance.now(), raf=t=>{ if(last) g.push(t-last); last=t; if(performance.now()-t0<3000) requestAnimationFrame(raf); else{ g.sort((a,b)=>a-b); res({median:g[g.length>>1],worst:g[g.length-1]}); } }; requestAnimationFrame(raf); }));
  const big=await p.evaluate(()=>new Promise((res,rej)=>{ const FF=ffLib(), MD=mdEngine(FF), W=MD.spawn(ffLib,mdEngine), a=5.27/FF.constants.bohr_A, rep=24, n=4*rep*rep*rep, x=new Float64Array(n*3); let q=0;
    for(let i=0;i<rep;i++) for(let j=0;j<rep;j++) for(let k=0;k<rep;k++) for(const v of [[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]]){ x[q++]=(i+v[0]-rep/2)*a; x[q++]=(j+v[1]-rep/2)*a; x[q++]=(k+v[2]-rep/2)*a; }
    let frames=0, steps=0, t1=0, gaps=[], last=0, on=true, bytes=0, e0=null, e1=0;
    const raf=t=>{ if(last) gaps.push(t-last); last=t; if(on) requestAnimationFrame(raf); };
    W.onerror=e=>rej(new Error(e.message));
    W.onmessage=ev=>{ const m=ev.data; if(m.type==="ready"){ W.postMessage({type:"set",thermalise:60}); W.postMessage({type:"run",budgetMs:12,maxSteps:10,f32:true}); t1=performance.now(); requestAnimationFrame(raf); setTimeout(()=>{ on=false; W.terminate(); const dt=(performance.now()-t1)/1000; gaps.sort((a,b)=>a-b);
          res({n,frames,steps,sps:steps/dt,fps:frames/dt,median:gaps[gaps.length>>1],worst:gaps[gaps.length-1],rafs:gaps.length,bytes,drift:(e1-e0)/n}); },6000); }
      else if(m.type==="frame"){ frames++; steps=m.steps; bytes=m.x.byteLength; if(e0===null) e0=m.etot; e1=m.etot; W.postMessage({type:"ack"}); } else if(m.type==="error") rej(new Error(m.message)); };
    W.postMessage({type:"init",id:2,cfg:{pot:{ff:"lj-opls",opts:{species:["Ar"]}},n,x,type:new Int32Array(n),box:{L:rep*a,wall:"wrap"},dt:5/0.0241888,T:60,seed:5}},[x.buffer]); }));
  row("55,296 atoms in worker","steps per second / frames per second delivered",big.sps.toFixed(1)+" / "+big.fps.toFixed(1),"> 2 steps/s",big.sps>2);
  row("","page animation frame gap, median / worst (ms): worker running",big.median.toFixed(1)+" / "+big.worst.toFixed(1),"median <= 25",big.median<=25);
  row("","the same with no worker",base.median.toFixed(1)+" / "+base.worst.toFixed(1),"reported",true);
  row("","frame size (Float32 positions, bytes) and energy change per atom (hartree)",big.bytes+", "+big.drift.toExponential(1),"<= 1e-7",Math.abs(big.drift)<=1e-7);
  const gpu=await p.evaluate(async()=>{ if(!navigator.gpu) return "navigator.gpu absent"; try{ const ad=await navigator.gpu.requestAdapter(); return ad?"adapter available":"no adapter"; }catch(e){ return "request failed"; } });
  rows.push(""); rows.push("WebGPU in this headless Chromium: "+gpu+" (md.js has no WebGPU path; the CPU path is the only one)");
  row("page errors","console and page errors during the test",String(errs.length),"0",errs.length===0); if(errs.length) rows.push("  "+errs.slice(0,3).join(" | "));
  console.log(rows.join("\n")); console.log("\n"+(fails?fails+" FAILED":"all passed")); await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log(rows.join("\n")); console.error("ERROR",e); process.exit(1); });
