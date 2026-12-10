/* Forces from, published force fields and the worker engine in the built page, driven through its own controls in Chromium (Playwright).
   Needs index.html (python3 build.py). Run: node tests/page-sandbox.js [--shots dir]   Exits non-zero when a check fails; ends with "errors: [...]".
   The numbers the engines produce are checked elsewhere (tests/forcefield-accuracy.js against LAMMPS, tests/forcefield-md.js);
   this file checks that the page wires them up: defaults, labels, pens, walls, tally, undo, setup codes and large scenes. */
const {chromium}=require("playwright"), path=require("path"), fs=require("fs");
const ROOT=path.join(__dirname,".."), URL_="file://"+path.join(ROOT,"index.html");
const SHOTS=process.argv.includes("--shots")?process.argv[process.argv.indexOf("--shots")+1]:"";
const out=[], fails=[]; let n=0;
const chk=(name,ok,detail)=>{ n++; out.push((ok?"pass  ":"FAIL  ")+name+(detail!==undefined?"  ["+String(detail).slice(0,170)+"]":"")); if(!ok) fails.push(name); };
(async()=>{
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
  const ctx=await b.newContext({viewport:{width:1366,height:768}}); await ctx.grantPermissions(["clipboard-read","clipboard-write"]).catch(()=>{});
  const pg=await ctx.newPage(), errs=[]; pg.on("pageerror",e=>errs.push(String(e))); pg.on("console",m=>{ if(m.type()==="error"||m.text().includes("WebGL: INVALID")) errs.push(m.text().slice(0,200)); });
  await pg.goto(URL_); await pg.waitForFunction(()=>window.__AT&&window.__AT.groups().length>0); await pg.waitForTimeout(800);
  await pg.evaluate(()=>{ document.getElementById("spin").click(); });      // a still camera: pen positions stay where they are aimed
  const st=()=>pg.evaluate(()=>{ const $=i=>document.getElementById(i), A=window.__AT, S=A.SIM; let ek=0; if(S.on&&S.V) for(let i=0;i<S.atoms.length;i++) ek+=0.5*S.M[i]*(S.V[i*3]**2+S.V[i*3+1]**2+S.V[i*3+2]**2);
    return {note:$("simNote").textContent,noteTip:$("simNote").title,hud:$("hudN").textContent,eng:S.eng,on:S.on,mode:S.mode,T:S.temp,t:S.time*0.0241888,n:A.S.groups.reduce((a,g)=>a+g.sites.length,0),na:S.atoms.length,sel:$("ffSel").value,
      opts:[...$("ffSel").options].map(o=>o.value),line:$("ffLine").textContent,more:$("ffNote").textContent,msg:$("msg").textContent,bad:$("msg").classList.contains("bad"),runOff:$("simRun").disabled,runWhy:$("simRun").title,
      bonds:S.bN?Array.from(S.bN).reduce((a,b)=>a+b,0)/2:0,census:$("censusRow").hidden?"":$("census").textContent,chem:$("chemBtn").textContent,sum:$("sumWorld").textContent,mega:A.MEGA.on,rate:S.rate,etot:ek+(S.epot||0),
      tile4:$("tN").textContent+" "+$("tL4").textContent,comp:S.comp.length,trace:S.trace.length,flatZ:S.X?Math.max(...Array.from({length:Math.min(S.atoms.length,500)},(_,i)=>Math.abs(S.X[i*3+2]))):-1,local:A.WK.local,wk:[S.wkId,A.WK.id,A.WK.owed,!!A.WK.pend,S.on,S.eng].join("/"),rules:!$("matBox").hidden}; });
  const ck=sel=>pg.evaluate(s=>document.querySelector(s).click(),sel), wait=ms=>pg.waitForTimeout(ms);
  const setRange=(id,v)=>pg.evaluate(([id,v])=>{ const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true})); },[id,v]);
  const choose=v=>pg.evaluate(v=>{ const e=document.getElementById("ffSel"); e.value=v; e.dispatchEvent(new Event("change",{bubbles:true})); },v);
  const until=async(fn,ms)=>{ const t0=Date.now(); for(;;){ const s=await st(); if(fn(s)) return s; if(Date.now()-t0>(ms||15000)) return s; await wait(200); } };
  const shot=async name=>{ if(SHOTS) await pg.screenshot({path:path.join(SHOTS,name+".png")}); };
  const viewBox=await pg.evaluate(()=>{ const r=document.getElementById("view").getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}; });
  const stroke=async(tool,ms,dx)=>{ await ck('[data-tool="'+tool+'"]'); await pg.mouse.move(viewBox.x+(dx||0),viewBox.y); await pg.mouse.down(); const t0=Date.now(); let k=0; while(Date.now()-t0<ms){ await pg.mouse.move(viewBox.x+(dx||0)+6*Math.sin(k),viewBox.y+6*Math.cos(k)); k+=0.7; await wait(40); } await pg.mouse.up(); await ck('[data-tool="rotate"]'); };

  /* 1. every library scene starts on its best-founded forces and says which */
  const boxes={argon:"pub:lj-opls",noble:"pub:lj-opls",copper:"pub:eam-fbd",carbon:"pub:tersoff-sic",salt:"gk",ions:"gk",burn:"bonds",steam:"bonds",rust:"bonds"};
  for(const k in boxes){ await ck('[data-box="'+k+'"]'); const s=await until(s=>s.on&&s.t>0,8000); chk("sandbox "+k+" starts on "+boxes[k],s.sel===boxes[k]&&s.on&&s.mode==="pair"&&s.eng===(boxes[k].startsWith("pub:")?"wk":"page"),s.sel+" "+s.eng+" "+s.note); }
  const xt={dia:"pub:tersoff-sic",gra:"pub:tersoff-sic",tube:"pub:tersoff-sic",si:"pub:sw-si",cu:"pub:eam-fbd",au:"pub:eam-fbd",fe:"pub:eam-fe",nacl:"gk",hea:"bonds"};
  for(const k in xt){ await ck('[data-xtal="'+k+'"]'); await wait(150); const s0=await st(); await ck("#simRun"); const s=await until(s=>s.on&&s.t>0,8000); chk("crystal "+k+" starts on "+xt[k],s0.sel===xt[k]&&s.on&&s.eng===(xt[k].startsWith("pub:")?"wk":"page")&&/press Run · /.test(s0.note),s0.sel+" "+s.eng+" | "+s0.note); }
  /* crystals no force model here keeps (accuracy revision B9 to B11): the measured structure is shown and Run is refused with the reason */
  for(const k of ["cscl","caf2","zns","srtio3"]){ await ck('[data-xtal="'+k+'"]'); await wait(150); await ck("#simRun"); await wait(400); const s=await st(); chk("crystal "+k+": Run refused, the reason on the status line",!s.on&&s.runOff&&/^forces not offered: no force model in this page (keeps|describes) /.test(s.note)&&/Not available: forces not offered/.test(s.runWhy),s.note); }

  /* 2. labels and provenance */
  await ck('[data-xtal="dia"]'); await ck("#simRun"); let s=await until(s=>s.on&&s.t>50&&s.bonds>0&&/steps\/s/.test(s.hud));
  chk("status line names the published model",/published model: Tersoff/.test(s.note),s.note);
  chk("provenance: citation and what it is checked against",/Tersoff, Phys\. Rev\. B 39, 5566, 1989/.test(s.line)&&/Checked against LAMMPS/.test(s.line)&&/Published model/.test(s.line),s.line);
  chk("provenance: what the model leaves out, parameter source, limit",/no van der Waals/.test(s.more)&&/SiC_1989\.tersoff/.test(s.more)&&/60,000 atoms/.test(s.more),s.more);
  chk("Tersoff diamond: near neighbours drawn and counted, tally shown",s.bonds>300&&/cluster/.test(s.census),s.bonds+" "+s.census);
  chk("settings summary says published model",/published model/.test(s.sum),s.sum);
  chk("Reactions reads Off under a published model",s.chem==="Off",s.chem);
  chk("steps per second shown in the view",/steps\/s/.test(s.hud)&&s.rate>0,s.hud);
  chk("the worker ran in the background",s.local===false,String(s.local));
  await shot("a_diamond_tersoff");
  await ck('[data-xtal="nacl"]'); s=await st(); chk("salt: published OPLS ions offered but not the default, and the note says why",s.opts.includes("pub:ions-opls")&&s.sel==="gk"&&/Solved here/.test(s.line)&&/fitted for ions dissolved in water/.test(s.more),s.more);
  await ck('[data-box="burn"]'); s=await until(s=>s.on&&s.t>0); chk("reactive gas: labelled estimated, not a published reactive force field",/Estimated/.test(s.line)&&/Not a published reactive force field/.test(s.line)&&/estimated/.test(s.note),s.line);

  /* 3. changing the forces keeps the motion; Undo brings the choice back */
  await ck('[data-box="argon"]'); await setRange("temp",120); s=await until(s=>s.on&&s.t>1500&&s.T>90); const T0=s.T;
  await choose("gk"); s=await until(s=>s.on&&s.eng==="page"&&s.T>0,6000); chk("argon: switched to electron clouds on the page thread, still moving",s.eng==="page"&&s.sel==="gk"&&s.T>0.6*T0&&/solved here/.test(s.note),s.eng+" "+Math.round(T0)+" K -> "+Math.round(s.T)+" K");
  chk("rules matrix shown for the app's own forces",s.rules===true);
  await pg.evaluate(()=>document.getElementById("undoBtn").click()); s=await until(s=>s.on&&s.eng==="wk"&&s.t>0,6000); chk("Undo restores the published model",s.sel==="pub:lj-opls"&&s.eng==="wk",s.sel+" "+s.eng);
  chk("rules matrix hidden under a published model",s.rules===false);

  /* 4. thermostat, walls, 2D in the worker */
  await ck('[data-box="argon"]'); await setRange("temp",200); s=await until(s=>s.on&&s.t>2500); const Ts=[]; for(let i=0;i<10;i++){ await wait(250); Ts.push((await st()).T); } const Tm=Ts.reduce((a,b)=>a+b)/Ts.length;
  chk("worker thermostat holds 200 K",Math.abs(Tm-200)<16,Tm.toFixed(1)+" K");
  await ck("#thermoBtn"); await wait(600); const e0=await st(); await wait(3500); const e1=await st(); const drift=Math.abs(e1.etot-e0.etot)*27.2114/e0.na;
  chk("thermostat off: energy conserved (per atom, over "+Math.round(e1.t-e0.t)+" fs)",drift<2e-4&&e1.t>e0.t+300,drift.toExponential(1)+" eV"); await ck("#thermoBtn");
  await ck('[data-wall="wrap"]'); await wait(900); s=await st(); chk("wrap-around walls: still running on the published model",s.on&&s.eng==="wk"&&s.sel==="pub:lj-opls",s.note);
  await ck('[data-wall="none"]'); await wait(600); await ck('[data-border="round"]'); await wait(600); await ck('[data-wall="bounce"]'); await setRange("bsize",1.5); await wait(2500); s=await st(); chk("no walls, sphere, larger box: still running, temperature back under control",s.on&&s.eng==="wk"&&!s.bad&&s.T<600,s.note+" "+s.msg);
  await ck('[data-border="box"]'); await setRange("bsize",1); await ck('[data-dim="2"]'); s=await until(s=>s.on&&s.t>300); chk("2D: the worker keeps every atom in the sheet",s.on&&s.eng==="wk"&&s.flatZ===0,"max |z| "+s.flatZ);
  await ck('[data-dim="3"]'); await until(s=>s.on&&s.t>100);

  /* 5. pens in the worker */
  await ck('[data-box="argon"]'); await setRange("temp",80); s=await until(s=>s.on&&s.t>500); const n0=s.n;
  await stroke("add",1200); s=await st(); const n1=s.n; chk("Add pen adds atoms while the worker runs",n1>n0&&s.on&&s.eng==="wk"&&s.na===n1,n0+" -> "+n1);
  await stroke("erase",700); s=await st(); const n2=s.n; chk("Erase pen removes atoms",n2<n1&&s.on&&s.na===n2,n1+" -> "+n2);
  await pg.evaluate(()=>document.getElementById("undoBtn").click()); s=await until(s=>s.n===n1&&s.on,5000); chk("Undo brings the erased atoms back, running",s.n===n1&&s.on,s.n);
  await pg.evaluate(()=>{ const e=document.getElementById("penSize"); e.value=0.6; e.dispatchEvent(new Event("input",{bubbles:true})); });
  await ck("#thermoBtn"); await wait(400); const h0=(await st()).T; await stroke("heat",2500); const h1=(await st()).T; chk("Heat pen heats (thermostat off)",h1>h0*1.3,Math.round(h0)+" -> "+Math.round(h1)+" K");
  await stroke("cool",2500); const h2=(await st()).T; chk("Cool pen cools",h2<h1*0.9,Math.round(h1)+" -> "+Math.round(h2)+" K");
  const k0=(await st()).T; await ck("#simKick"); await wait(500); const k1=(await st()).T; chk("Kick shoves every atom",k1>k0+200,Math.round(k0)+" -> "+Math.round(k1)+" K"); await ck("#thermoBtn");
  const cen=()=>pg.evaluate(()=>{ const S=window.__AT.SIM, n=S.atoms.length; let r=0; for(let i=0;i<n;i++) r+=Math.hypot(S.X[i*3],S.X[i*3+1]); return r/n; });
  await setRange("temp",60); await wait(500); const r0=await cen(); await stroke("pull",3000); const r1=await cen(); chk("Collect pen gathers atoms towards the ring",r1<r0*0.93,r0.toFixed(1)+" -> "+r1.toFixed(1)+" bohr from the axis");
  await stroke("push",2500); const r2=await cen(); chk("Push pen drives them away",r2>r1*1.03,r1.toFixed(1)+" -> "+r2.toFixed(1));
  await shot("b_argon_pens");
  /* an element the model does not cover */
  await pg.evaluate(()=>{ document.querySelector('[data-tool="add"]').click(); [...document.querySelectorAll("#pt button")].find(b=>b.textContent==="H").click(); }); await stroke("add",600);
  s=await st(); chk("adding hydrogen to argon: forces fall back to the electron clouds and the page says so",s.on&&s.sel!=="pub:lj-opls"&&/does not cover/.test(s.msg)&&!s.opts.includes("pub:lj-opls"),s.sel+" | "+s.msg);

  /* 6. tally and composition under a published model; Reactions button */
  await ck('[data-box="carbon"]'); await ck('[data-tab="comp"]'); await setRange("temp",2500); s=await until(s=>s.on&&s.t>1500&&/C₂/.test(s.census),20000);
  chk("carbon vapour on Tersoff: tally lists fragments, composition chart fills",/C₂/.test(s.census)&&s.comp>2&&s.sel==="pub:tersoff-sic",s.census.slice(0,60)+" comp "+s.comp);
  await shot("c_carbon_tally");
  await ck("#chemBtn"); s=await until(s=>s.on&&s.sel==="bonds"&&s.t>0,6000); chk("Reactions pressed under a published model: switches to the estimated bond rules and says so",s.sel==="bonds"&&s.chem==="On"&&s.eng==="page"&&/estimated bond rules/.test(s.msg),s.sel+" | "+s.msg);
  await ck('[data-box="argon"]'); await wait(300); await ck("#chemBtn"); s=await st(); chk("Reactions pressed on argon: refused in plain words, forces unchanged",s.sel==="pub:lj-opls"&&s.bad&&/full shells/.test(s.msg),s.msg);

  /* 7. pause, resume, setup code */
  await ck('[data-xtal="cu"]'); await ck("#simRun"); s=await until(s=>s.on&&s.t>400); await ck("#simRun"); await wait(300); const p0=await st(); chk("Pause holds a worker run",!p0.on&&/paused at/.test(p0.note),p0.note);
  await ck("#simRun"); s=await until(s=>s.on&&s.t>p0.t); chk("Run carries on from the paused time",s.on&&s.t>=p0.t&&s.t<p0.t+2500&&s.eng==="wk",Math.round(p0.t)+" -> "+Math.round(s.t)+" fs");
  chk("copper on the embedded-atom model: fourth tile measures movement from the lattice",/Å/.test(s.tile4)&&/Moved from lattice/i.test(s.tile4),s.tile4);
  await choose("gk"); await wait(400); const code=await pg.evaluate(()=>{ document.getElementById("codeCopy").click(); return document.getElementById("codeIn").value; });
  await ck('[data-box="argon"]'); await wait(300); await pg.evaluate(c=>{ document.getElementById("codeIn").value=c; document.getElementById("codeLoad").click(); },code); await wait(500); s=await st();
  chk("a setup code keeps the chosen forces",s.sel==="gk"&&s.n===p0.n,s.sel+" "+s.n);
  await ck('[data-box="argon"]'); await wait(300); const oldCode=await pg.evaluate(()=>{ document.getElementById("codeCopy").click(); const d=JSON.parse(decodeURIComponent(escape(atob(document.getElementById("codeIn").value.slice(4))))); delete d.ff; return "AT1."+btoa(unescape(encodeURIComponent(JSON.stringify(d)))); });
  await ck('[data-xtal="dia"]'); await wait(200); await pg.evaluate(c=>{ document.getElementById("codeIn").value=c; document.getElementById("codeLoad").click(); },oldCode); await wait(500); s=await st();
  chk("a setup code from before Forces from existed still runs on the page's own forces",s.sel==="gk"&&s.opts.includes("pub:lj-opls"),s.sel);

  /* 8. changed constants switch published models off */
  await ck('[data-box="argon"]'); await until(s=>s.on&&s.t>100); await pg.evaluate(()=>{ const e=document.querySelector('[data-edit="alphaInv"]'); window.__alpha=e?1:0; });
  await pg.evaluate(()=>{ document.querySelector('[data-lep="mu"]').click(); }); await wait(1200); s=await st();
  chk("muon in place of the electron: published models are switched off, with the reason",!s.opts.some(o=>o.startsWith("pub:"))&&s.sel==="gk",s.opts.join(",")+" | "+s.line.slice(0,120));
  await pg.evaluate(()=>{ document.querySelector('[data-lep="e"]').click(); }); await wait(800); s=await st(); chk("back in our universe they return",s.opts.includes("pub:lj-opls"),s.opts.join(","));

  /* 9. scale */
  await ck('[data-box="argonbig"]'); s=await until(s=>s.on&&s.t>0&&s.rate>0&&/steps\/s/.test(s.hud),60000); chk("Argon × 40,000 runs in the worker, drawn with a few points per atom",s.n===40000&&s.eng==="wk"&&s.mega&&s.on&&/steps\/s/.test(s.hud)&&/40,000 atoms/.test(s.hud),s.hud+" | "+s.note);
  const tA=s.t; await wait(4000); s=await st(); chk("and keeps stepping",s.t>tA,Math.round(tA)+" -> "+Math.round(s.t)+" fs at "+s.rate.toFixed(1)+" steps/s here (software rendering)");
  chk("status tooltip gives atoms and pace",/40,000 atoms at .* steps\/s, in a background worker/.test(s.noteTip),s.noteTip);
  await shot("d_argon_40000");
  const m0=s.n; await stroke("erase",900); s=await until(s=>s.n<m0&&s.on,8000); chk("pens work at this size",s.n<m0&&s.on&&s.na===s.n,m0+" -> "+s.n);
  await ck('[data-xtal="cubig"]'); s=await st(); const nCu=s.n; await ck("#simRun"); s=await until(s=>s.on&&s.t>0&&s.rate>0,60000); chk("Cu block runs on the embedded-atom model",nCu>15000&&s.eng==="wk"&&s.sel==="pub:eam-fbd"&&s.on,nCu+" atoms | "+s.hud);
  await shot("e_cu_block");
  await ck('[data-xtal="sibig"]'); s=await st(); const nSi=s.n; await ck("#simRun"); s=await until(s=>s.on&&s.t>0&&s.rate>0,60000); chk("Si block runs on Stillinger–Weber",nSi>12000&&s.eng==="wk"&&s.sel==="pub:sw-si"&&s.on,nSi+" atoms | "+s.hud);
  await ck('[data-xtal="si"]'); s=await st(); chk("an ordinary crystal afterwards is back at its ordinary size",s.n<1000,s.n);
  /* the app's own forces above the page-thread limit */
  await ck('[data-box="steam"]'); await setRange("boxN",9000); s=await until(s=>s.on&&s.eng==="wk"&&s.t>0&&s.bonds>0&&/H₂O/.test(s.census),60000); chk("9,000 atoms of steam: the estimated bond rules run in the worker with the tally",s.eng==="wk"&&s.sel==="bonds"&&/H₂O ×3,000/.test(s.census)&&s.bonds===6000,s.census+" | "+s.note+" | "+s.wk+" | "+s.msg);
  await ck("#simSpark"); await wait(1500); s=await st(); chk("Spark breaks bonds in the worker",s.on&&s.bonds<6000&&/Spark broke/.test(s.msg),s.bonds+" | "+s.msg);
  await setRange("boxN",40000); await wait(1500); s=await st(); chk("above the limit for these forces Run is refused with the reason",!s.on&&s.runOff&&/too many atoms to run with these forces \(estimated: limit 20,000\)/.test(s.runWhy),s.runWhy);
  await setRange("boxN",600); await until(s=>s.on);

  out.forEach(l=>console.log(l)); console.log("\n"+(n-fails.length)+" of "+n+" checks pass"+(fails.length?"; FAILED: "+fails.join(" | "):""));
  console.log("errors:",JSON.stringify(errs)); await b.close(); process.exit(fails.length||errs.length?1:0);
})();
