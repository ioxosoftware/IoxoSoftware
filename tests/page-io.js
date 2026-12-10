/* Import and export in the built page, driven through its own controls in Chromium (Playwright).
   Needs index.html (python3 build.py). Run: node tests/page-io.js   Exits non-zero when a check fails; ends with "errors: [...]".
   Structure files written by the page are read back with io.js and compared with what was on screen. */
const {chromium}=require("playwright"), fs=require("fs"), path=require("path"), os=require("os");
const ROOT=path.join(__dirname,".."), FIX=path.join(__dirname,"io-fixtures"), IO=require(path.join(ROOT,"io.js"))();
const URL_="file://"+path.join(ROOT,"index.html"), fix=f=>fs.readFileSync(path.join(FIX,f),"utf8");
const out=[], fails=[]; let n=0;
const chk=(name,ok,detail)=>{ n++; out.push((ok?"pass  ":"FAIL  ")+name+(detail!==undefined?"  ["+String(detail).slice(0,150)+"]":"")); if(!ok) fails.push(name); };
(async()=>{
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
  const ctx=await b.newContext({viewport:{width:1366,height:768},acceptDownloads:true}); await ctx.grantPermissions(["clipboard-read","clipboard-write"]).catch(()=>{});
  const pg=await ctx.newPage(), errs=[]; pg.on("pageerror",e=>errs.push(String(e))); pg.on("console",m=>{ if(m.type()==="error"&&!/net::ERR|Failed to load resource|CORS|blocked/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(URL_); await pg.waitForFunction(()=>window.__AT&&window.__AT.io&&window.__AT.groups().length>0);
  const st=()=>pg.evaluate(()=>{ const $=i=>document.getElementById(i), A=window.__AT; return {mode:$("app").dataset.mode,kind:$("app").dataset.kind,name:$("qName").textContent,cfg:$("qCfg").textContent,tip:$("qCfg").title,msg:$("msg").textContent,bad:$("msg").classList.contains("bad"),
    hud:$("hudN").textContent,n:A.S.groups.reduce((a,g)=>a+g.sites.length,0),runOff:$("simRun").disabled,runWhy:$("simRun").title,info:$("impInfo").textContent,list:[...document.querySelectorAll("#impList .btn")].map(x=>x.textContent),cells:$("cellsOut").textContent,cellN:A.io.cellN(),tiles:[...document.querySelectorAll(".tile .sub")].map(x=>x.textContent)}; });
  const settle=async(ms)=>{ await pg.waitForTimeout(ms||400); await pg.waitForFunction(()=>!/solving/.test(document.getElementById("hudN").textContent)&&document.getElementById("impBusy").hidden,null,{timeout:60000}); };
  const dl=async(act)=>{ const [d]=await Promise.all([pg.waitForEvent("download",{timeout:60000}),act()]); const p=path.join(os.tmpdir(),"at-io-"+Date.now()+"-"+d.suggestedFilename()); await d.saveAs(p); const buf=fs.readFileSync(p); fs.unlinkSync(p); return {name:d.suggestedFilename(),buf,text:buf.toString("utf8")}; };
  const openExp=async()=>{ await pg.click("#expBtn"); await pg.waitForTimeout(150); };

  /* ---- the entries are visible ---- */
  chk("Import and Export buttons in the top bar",await pg.isVisible("#impBtn")&&await pg.isVisible("#expBtn"));
  await pg.click('[data-modetab="molecule"]'); chk("Import a file in the Library",await pg.isVisible("#impOpen"));

  /* ---- 1. file chooser: a small molecule goes to the molecule solver ---- */
  { const [fc]=await Promise.all([pg.waitForEvent("filechooser"),pg.click("#impOpen")]); await fc.setFiles(path.join(FIX,"g2_H2O.xyz")); await settle(600); const s=await st();
    chk("file chooser: water is a solved molecule",s.mode==="molecule"&&s.kind==="molecule"&&s.n===3&&/solved/.test(s.hud),s.hud);
    chk("provenance: imported, not verified, with file name",/imported · not verified · g2_H2O\.xyz/.test(s.cfg)&&/Imported from g2_H2O\.xyz \(XYZ file\).*has not checked/.test(s.tip),s.cfg);
    chk("the import is listed as a scene",s.list.includes("g2_H2O")); }
  /* ---- 2. pasted text in the Import section ---- */
  { await pg.click("#impBtn"); await pg.fill("#impText",fix("caffeine_v2000.mol")); await pg.click("#impRead"); await pg.waitForTimeout(500); const m0=(await st()).msg; await settle(); const s=await st();      // the message is read at once: solving 24 atoms as a whole takes several seconds
    chk("pasted MOL text: caffeine, 24 atoms, is solved as a whole and the message names the method",s.n===24&&s.kind==="molecule"&&/shown as a molecule, solved as a whole \(restricted Hartree–Fock \/ STO-3G\)/.test(m0)&&/solved/.test(s.hud),m0+" | "+s.hud);
    chk("summary shows format, formula and the not-verified sentence",/MOL/.test(s.info)&&/C8 ?H10 ?N4 ?O2|C₈H₁₀N₄O₂/.test(s.info)&&/Imported, not verified/.test(s.info),s.info.slice(0,200)); }
  /* ---- 3. drop on the view: a CIF becomes a crystal with its cell ---- */
  { await pg.evaluate(([t,name])=>{ const dt=new DataTransfer(); dt.items.add(new File([t],name,{type:"text/plain"})); const v=document.getElementById("view"), ev=k=>v.dispatchEvent(new DragEvent(k,{bubbles:true,cancelable:true,dataTransfer:dt})); ev("dragenter"); window.__hint=document.getElementById("dropHint").classList.contains("show"); ev("dragover"); ev("drop"); },[fix("x_halite.cif"),"x_halite.cif"]);
    await settle(); const s=await st();
    chk("drop: hint shown while dragging",await pg.evaluate(()=>window.__hint===true&&!document.getElementById("dropHint").classList.contains("show")));
    chk("dropped CIF: crystal, 8 atoms × 3³, cell and space group in the detail",s.mode==="crystal"&&s.kind==="crystal"&&s.n===216&&/a = 5\.64 Å/.test(s.tip)&&/space group F m -3 m/.test(s.tip),s.tip);
    chk("cell outline is drawn",s.cellN>0,s.cellN);
    await pg.evaluate(()=>{ const c=document.getElementById("cells"); c.value=2; c.dispatchEvent(new Event("input",{bubbles:true})); }); await settle(300); const s2=await st();
    chk("supercell control: 2 × 2 × 2 gives 64 atoms",s2.n===64&&/2 × 2 × 2/.test(s2.cells),s2.n+" "+s2.cells);
    await pg.click("#simRun"); await pg.waitForTimeout(1200); const on=await pg.evaluate(()=>window.__AT.SIM.on&&window.__AT.SIM.mode); await pg.click("#simRun");
    chk("forces run on the imported crystal (pair forces)",on==="pair",on); }
  /* ---- 4. paste with no field focused: a PDB becomes a Life structure ---- */
  { await pg.evaluate(t=>{ document.activeElement&&document.activeElement.blur(); const dt=new DataTransfer(); dt.setData("text/plain",t); document.body.dispatchEvent(new ClipboardEvent("paste",{clipboardData:dt,bubbles:true,cancelable:true})); },fix("peptide.pdb")); await settle(); const s=await st();
    chk("pasted PDB: Life, 140 atoms, PDB id from the file in the provenance",s.mode==="life"&&s.kind==="life"&&s.n===140&&/PDB entry 1TST as stated in the file/.test(s.tip),s.tip);
    chk("Life tiles say 'from the file', not 'measured'",s.tiles.includes("from the file")&&!s.tiles.includes("measured"),s.tiles.join("|"));
    await pg.click('[data-impas="molecule"]'); await settle(); const s2=await st();
    chk("Show as: the same file as separate atoms under Molecule",s2.mode==="molecule"&&s2.n===140&&s2.list.filter(x=>/PEPTIDE/.test(x)).length===1,s2.mode+" "+s2.list.join(",")); }
  /* ---- 5. a file without hydrogen: no solver, no forces, with the reason ---- */
  { await pg.evaluate(()=>window.__AT.io.importText("3\npropane skeleton\nC 0 0 0\nC 1.5 0 0\nC 2.2 1.3 0\n",{name:"skeleton.xyz"})); await settle(); const s=await st();
    chk("no hydrogen in the file: forces refused with the reason",s.runOff&&/lists no hydrogen atoms/.test(s.runWhy)&&/Forces are not offered/.test(s.msg),s.runWhy); }
  /* ---- 6. LAMMPS file with unknown types asks for the elements ---- */
  { await pg.evaluate(t=>window.__AT.io.importText(t,{name:"bad_nomasses.lmp"}),fix("bad_nomasses.lmp")); await pg.waitForSelector("#impTypes"); const s=await st();
    chk("LAMMPS without masses: plain refusal and a prompt",s.bad&&/does not say which chemical element/.test(s.msg));
    await pg.fill("#impTypes","1=Na 2=Cl"); await pg.click('[data-impdo="types"]'); await settle(); const s2=await st();
    chk("after naming the elements it loads as a crystal",s2.kind==="crystal"&&s2.n>=8&&/bad_nomasses/.test(s2.name),s2.name+" "+s2.n); }
  /* ---- 7. trajectory frames ---- */
  { await pg.evaluate(t=>window.__AT.io.importText(t,{name:"traj.xyz"}),fix("traj.xyz")); await settle(); chk("trajectory: frame 1 of 4 offered",/1 of 4 in the file/.test((await st()).info));
    await pg.click('[data-impdo="next"]'); await settle(); const s=await st(); chk("Next shows frame 2 and keeps one list entry",/2 of 4 in the file/.test(s.info)&&s.list.filter(x=>x==="traj").length===1,s.list.join(",")); }
  /* ---- a large file: read in a worker, drawn with the large-structure renderer, forces refused with the reason; a gzipped file ---- */
  { const L=[], N=30, a=5.26; for(let i=0;i<N;i++) for(let j=0;j<N;j++) for(let k=0;k<N;k++) for(const o of [[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]]) L.push("Ar "+((i+o[0])*a).toFixed(5)+" "+((j+o[1])*a).toFixed(5)+" "+((k+o[2])*a).toFixed(5));
    const big=path.join(os.tmpdir(),"at-io-argon-"+Date.now()+".xyz"); fs.writeFileSync(big,L.length+"\nargon block\n"+L.join("\n")+"\n"); const t0=Date.now(), [fc]=await Promise.all([pg.waitForEvent("filechooser"),pg.click("#impFileBtn")]); await fc.setFiles(big);
    await pg.waitForFunction(()=>/Imported argon block/.test(document.getElementById("msg").textContent),null,{timeout:180000}); const ms=Date.now()-t0; await settle(1500); const s=await st(), mega=await pg.evaluate(()=>window.__AT.io.mega()); fs.unlinkSync(big);
    chk("108,000-atom file (3.3 MB): fixed structure on the large-structure renderer, forces refused with the reason",s.n===108000&&s.kind==="life"&&mega&&s.runOff&&/too many atoms to run/.test(s.runWhy),ms+" ms · "+s.hud);
    const zlib=require("zlib"), gz=path.join(os.tmpdir(),"at-io-rutile-"+Date.now()+".cif.gz"); fs.writeFileSync(gz,zlib.gzipSync(fs.readFileSync(path.join(FIX,"x_rutile.cif")))); const [f2]=await Promise.all([pg.waitForEvent("filechooser"),pg.click("#impFileBtn")]); await f2.setFiles(gz); await settle(1200); const r=await st(); fs.unlinkSync(gz);
    chk("gzipped CIF: unpacked and shown as a crystal that keeps its name",r.kind==="crystal"&&r.n===6*27&&r.name==="rutile"&&/shown neutral/.test(r.info),r.name+" "+r.n+" "+r.info.slice(-200)); }
  /* ---- 8. damaged and foreign input ---- */
  { const before=(await st()).name; await pg.evaluate(()=>window.__AT.io.importText("hello, this is not a structure at all\nline two\n",{name:"note.txt"})); await pg.waitForTimeout(300); const s=await st(); chk("unreadable text: a plain message, scene untouched",s.bad&&s.msg.length>10&&s.name===before,s.msg); }
  /* ---- 9. fetch by identifier: fails gracefully offline, works when the server answers ---- */
  { await pg.fill("#impId","zz"); await pg.click("#impFetch"); await pg.waitForTimeout(200); chk("bad identifier refused before any request",/four characters/.test((await st()).msg));
    await pg.route("https://files.rcsb.org/**",r=>r.abort("internetdisconnected")); await pg.fill("#impId","1tst"); await pg.click("#impFetch"); await pg.waitForFunction(()=>/Could not reach/.test(document.getElementById("msg").textContent),null,{timeout:30000}); const s=await st();
    chk("offline fetch: plain message that points to Choose a file",s.bad&&/Could not reach the Protein Data Bank/.test(s.msg)&&/works without a network/.test(s.msg),s.msg);
    await pg.unroute("https://files.rcsb.org/**"); await pg.route("https://files.rcsb.org/**",r=>r.fulfill({status:200,contentType:"text/plain",headers:{"access-control-allow-origin":"*"},body:fix("peptide_gemmi.cif")}));
    await pg.click("#impFetch"); await settle(800); const s2=await st();
    chk("answered fetch (server stubbed in this test): imported with 'fetched from' in the provenance",s2.kind==="life"&&/1TST\.cif/.test(s2.tip)&&/fetched from the Protein Data Bank, entry 1TST/.test(s2.tip),s2.tip);
    await pg.unroute("https://files.rcsb.org/**"); await pg.route("https://files.rcsb.org/**",r=>r.fulfill({status:404,headers:{"access-control-allow-origin":"*"},body:"no"})); await pg.fill("#impId","9zzz"); await pg.click("#impFetch"); await pg.waitForFunction(()=>/has no entry/.test(document.getElementById("msg").textContent),null,{timeout:30000});
    chk("unknown entry: says so",true); await pg.unroute("https://files.rcsb.org/**"); }
  /* ---- 10. undo, setup code and a fresh page ---- */
  let code;
  { await pg.click('#impList [data-xtal]'); await settle(); const a=await st(); chk("list entry reloads the imported crystal",a.kind==="crystal"&&/halite/.test(a.name),a.name);
    await pg.click("#saveBtn"); await pg.click("#codeCopy"); code=await pg.inputValue("#codeIn"); chk("setup code made",/^AT1\./.test(code)&&code.length<40000,code.length);
    await pg.click("#homeBtn"); await settle(); chk("home: one iron atom",(await st()).n===1);
    await pg.keyboard.press("Control+z"); await settle(); const u=await st(); chk("Undo brings the imported crystal back",u.kind==="crystal"&&/halite/.test(u.name),u.name);
    const p2=await ctx.newPage(); await p2.goto(URL_); await p2.waitForFunction(()=>window.__AT&&window.__AT.io); await p2.click("#saveBtn"); await p2.fill("#codeIn",code); await p2.click("#codeLoad"); await p2.waitForTimeout(1200);
    const r=await p2.evaluate(()=>({n:window.__AT.S.groups.reduce((a,g)=>a+g.sites.length,0),name:document.getElementById("qName").textContent,tip:document.getElementById("qCfg").title,kind:document.getElementById("app").dataset.kind,list:document.querySelectorAll("#impList .btn").length,cellN:window.__AT.io.cellN()}));
    chk("setup code in a fresh page restores the imported crystal with its provenance",r.kind==="crystal"&&r.n===a.n&&/halite/.test(r.name)&&/Imported from x_halite\.cif/.test(r.tip)&&r.list===1&&r.cellN>0,JSON.stringify(r).slice(0,140)); await p2.close(); }

  /* ---- 11. pictures ---- */
  await pg.evaluate(()=>window.__AT.io.importText("3\nwater\nO 0 0 0.1173\nH 0 0.7572 -0.4692\nH 0 -0.7572 -0.4692\n",{name:"water.xyz"})); await settle(600); await openExp();
  const png=buf=>({sig:buf.slice(1,4).toString(),w:buf.readUInt32BE(16),h:buf.readUInt32BE(20)}), cvs=await pg.evaluate(()=>({w:document.getElementById("gl").width,h:document.getElementById("gl").height}));
  { await pg.click("#expCap"); const d=await dl(()=>pg.click("#expPng")), p=png(d.buf); chk("picture at screen size is a PNG of the canvas size",p.sig==="PNG"&&p.w===cvs.w&&p.h===cvs.h&&/\.png$/.test(d.name),d.name+" "+p.w+"×"+p.h);
    const lit=await pg.evaluate(async()=>{ const bm=await createImageBitmap(window.__AT.io.EXP.out.blob), c=document.createElement("canvas"); c.width=bm.width; c.height=bm.height; const x=c.getContext("2d"); x.drawImage(bm,0,0); const p=x.getImageData(0,0,bm.width,bm.height).data; let s=0,m=0; for(let i=0;i<p.length;i+=4){ const v=p[i]+p[i+1]+p[i+2]; s+=v; if(v>m) m=v; } return {mean:s/(p.length/4),max:m}; });
    chk("the picture holds the cloud (not an empty buffer)",lit.max>200&&lit.mean>16.5,JSON.stringify(lit));
    await pg.click("#expCap"); await pg.click('[data-px="3840"]'); await pg.click("#expLight"); const d2=await dl(()=>pg.click("#expPng")), p2=png(d2.buf);
    chk("4K picture with caption strip: 3840 wide, taller than the view alone",p2.w===3840&&p2.h>Math.round(3840*cvs.h/cvs.w),p2.w+"×"+p2.h);
    const px=await pg.evaluate(async()=>{ const bm=await createImageBitmap(window.__AT.io.EXP.out.blob), c=document.createElement("canvas"); c.width=bm.width; c.height=bm.height; const x=c.getContext("2d"); x.drawImage(bm,0,0); const a=x.getImageData(5,5,1,1).data, w=bm.width, h=bm.height, mid=x.getImageData(0,0,w,Math.round(h*0.8)).data; let dark=0; for(let i=0;i<mid.length;i+=40) if(mid[i]+mid[i+1]+mid[i+2]<600) dark++; const strip=x.getImageData(0,h-420,w,410).data; let ink=0; for(let i=0;i<strip.length;i+=4) if(strip[i]<120) ink++; return {corner:[a[0],a[1],a[2]],dark,ink}; });
    chk("light background: white paper, darker cloud, caption text present",px.corner.every(v=>v>=250)&&px.dark>50&&px.ink>200,JSON.stringify(px));
    const back=await pg.evaluate(()=>({w:document.getElementById("gl").width,h:document.getElementById("gl").height})); chk("the view is back at its own size afterwards",back.w===cvs.w&&back.h===cvs.h);
    await pg.click("#expLight"); await pg.click('[data-px="0"]'); }
  /* ---- 12. video ---- */
  { const can=await pg.evaluate(()=>typeof MediaRecorder!=="undefined"&&!!document.getElementById("gl").captureStream);
    if(!can) chk("video: this browser has no recorder, and the page says so",/cannot record/.test(await pg.textContent("#expRecNote")));
    else{ await pg.click('[data-rec="10"]'); const [d]=await Promise.all([pg.waitForEvent("download",{timeout:30000}),(async()=>{ await pg.click("#expRec"); await pg.waitForTimeout(2600); chk("recording badge with a Stop button is shown",await pg.isVisible("#recStop")); await pg.click("#recStop"); })()]);
      const p=path.join(os.tmpdir(),"at-io-"+Date.now()+".webm"); await d.saveAs(p); const size=fs.statSync(p).size, head=fs.readFileSync(p).slice(0,4).toString("hex"); fs.unlinkSync(p);
      chk("video: a WebM file comes out",/\.webm$/.test(d.suggestedFilename())&&size>2000&&head==="1a45dfa3",d.suggestedFilename()+" "+size+" bytes");
      const v=await pg.evaluate(()=>new Promise(res=>{ const v=document.createElement("video"); v.muted=true; v.onloadedmetadata=()=>res({w:v.videoWidth,h:v.videoHeight}); v.onerror=()=>res({w:0}); v.src=URL.createObjectURL(window.__AT.io.EXP.out.blob); setTimeout(()=>res({w:-1}),8000); }));
      const strip=await pg.evaluate(()=>{ const E=window.__AT.io.EXP, c=document.getElementById("gl")||document.querySelector(".view canvas"), k=c.width/c.getBoundingClientRect().width, fs=Math.max(10,Math.round(12*k)); return E.cap?Math.round(10*k)*2+Math.round(fs*1.45)*3:0; });
      chk("video: it plays back at the canvas size, plus the caption strip under it when Caption strip is on",v.w===cvs.w&&Math.abs(v.h-(cvs.h+strip))<=2&&strip>0,JSON.stringify(v)+" canvas "+JSON.stringify(cvs)+" strip "+strip); } }
  { const can=await pg.evaluate(()=>typeof MediaRecorder!=="undefined"); if(can){ await pg.evaluate(()=>{ window.__AT.io.EXP.rec=2; }); const t0=Date.now(), [d]=await Promise.all([pg.waitForEvent("download",{timeout:20000}),pg.click("#expRec")]); chk("video: the time limit ends the recording by itself",Date.now()-t0<9000&&/\.webm$/.test(d.suggestedFilename()),(Date.now()-t0)+" ms for a 2 s limit"); await d.cancel().catch(()=>{}); await pg.click('[data-rec="30"]'); } }
  /* ---- 13. solved molecule: structure files, cube, Molden ---- */
  const scene=await pg.evaluate(()=>{ const A=window.__AT, r=A.MOL.res; return {Etot:r.Etot,nocc:r.nocc,n:r.n,eps:Array.from(r.eps)}; });
  { const x=await dl(()=>pg.click('[data-expfmt="xyz"]')), s=IO.parse(x.text,{name:x.name}), d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z), O=s.atoms.find(a=>a.Z===8), H=s.atoms.filter(a=>a.Z===1);
    chk("XYZ: 3 atoms, O–H as imported, method and source on the comment line",s.atoms.length===3&&Math.abs(d(O,H[0])-Math.hypot(0.7572,0.5865))<1e-4&&/Hartree-Fock/.test(x.text.split("\n")[1])&&/Imported from water\.xyz/.test(x.text.split("\n")[1]),x.text.split("\n")[1]);
    const p=await dl(()=>pg.click('[data-expfmt="pdb"]')), sp=IO.parse(p.text,{name:p.name}); chk("PDB: reads back, REMARK lines carry the provenance",sp.atoms.length===3&&/REMARK   1 Method: restricted Hartree-Fock/.test(p.text)&&/REMARK   1 .*has not checked/.test(p.text)&&p.text.split("\n").every(l=>l.length<=80));
    const m=await dl(()=>pg.click('[data-expfmt="mol"]')), sm=IO.parse(m.text,{name:m.name}); chk("MOL: two guessed bonds, said to be a drawing rule",sm.atoms.length===3&&sm.bonds&&sm.bonds.length===2&&/drawing rule/.test(m.text)&&/drawing rule/i.test(await pg.textContent("#expOutMsg")));
    await pg.click('[data-expfmt="cif"]',{force:true}); await pg.waitForTimeout(200); chk("CIF refused for a molecule, with the reason",/not a crystal/.test((await st()).msg));
    const c=await dl(()=>pg.click("#expCubeD")), cu=IO.parseCube(c.text); let sum=0; for(const v of cu.data) sum+=v; const dV=cu.axes[0][0]*cu.axes[1][1]*cu.axes[2][2], ne=sum*dV;
    chk("density cube: the grid sums to the 10 electrons of water within 6 percent (0.2 bohr cannot resolve the oxygen core; tools/io-check-page.py compares point by point)",Math.abs(ne-10)<0.6&&cu.atoms.length===3,ne.toFixed(4)+" e on "+cu.n.join("×"));
    const o=await dl(()=>pg.click("#expCubeO")), co=IO.parseCube(o.text); let s2=0; for(const v of co.data) s2+=v*v; const no=s2*co.axes[0][0]*co.axes[1][1]*co.axes[2][2];
    chk("orbital cube: HOMO is normalised on the grid within 1 percent",Math.abs(no-1)<0.01&&/orbital-5/.test(o.name),no.toFixed(5)+" "+o.name);
    const mo=await dl(()=>pg.click("#expMolden")), ene=[...mo.text.matchAll(/Ene=\s*(-?[\d.eE+-]+)/g)].map(x=>+x[1]);
    chk("Molden: 7 orbitals whose energies are the ones on screen",/\[Molden Format\]/.test(mo.text)&&/\[GTO\]/.test(mo.text)&&ene.length===scene.n&&ene.every((e,i)=>Math.abs(e-scene.eps[i])<1e-8),ene.length+" orbitals");
    fs.mkdirSync(path.join(os.tmpdir(),"at-io-out"),{recursive:true}); fs.writeFileSync(path.join(os.tmpdir(),"at-io-out","water.molden"),mo.text); fs.writeFileSync(path.join(os.tmpdir(),"at-io-out","water-density.cube"),c.text); fs.writeFileSync(path.join(os.tmpdir(),"at-io-out","water.json"),JSON.stringify(scene)); }
  { await pg.evaluate(()=>{ document.getElementById("expCubeD").click(); document.getElementById("expCancel").click(); }); let got=0; const h=()=>got++; pg.on("download",h); await pg.waitForTimeout(1500); pg.off("download",h);
    chk("Cancel stops a cube job: no file, and the page says so",got===0&&/Cancelled/.test((await st()).msg)&&await pg.evaluate(()=>document.getElementById("expBusy").hidden)); }
  /* ---- 14. chart data ---- */
  { const lv=await dl(()=>pg.click("#expCsv")), L=lv.text.split("\n").filter(x=>x&&x[0]!=="#"); chk("CSV of the energy levels: header, one row per orbital, # lines with method and source",/^orbital,/.test(L[0])&&L.length===scene.n+1&&/# Method: restricted Hartree/.test(lv.text)&&/# Source: Imported from water\.xyz/.test(lv.text),L[0]);
    await pg.click('[data-modetab="atom"]'); await pg.click("#oneAtom"); await settle(); const neA=await pg.evaluate(()=>window.__AT.S.groups[0].sp.Ne), ra=await dl(()=>pg.click("#expCsv")), R=ra.text.split("\n").filter(x=>x&&x[0]!=="#"), cols=R[0].split(",").length;
    let integ=0; for(let i=2;i<R.length;i++){ const a=R[i-1].split(",").map(Number), c=R[i].split(",").map(Number); integ+=0.5*(a[1]+c[1])*(c[0]-a[0]); }
    chk("CSV of the radial density: integrates to the atom's electrons within 1 percent",cols>=3&&R.length>100&&Math.abs(integ-neA)/neA<0.01,integ.toFixed(3)+" e, "+R.length+" rows");
    await pg.click('[data-tab="trend"]'); const tr=await dl(()=>pg.click("#expCsv")), T=tr.text.split("\n").filter(x=>x&&x[0]!=="#"); chk("CSV of the periodic trend: 118 elements",T.length===119&&/^1,H,Hydrogen,/.test(T[1]),T[0]);
    await pg.click('[data-modetab="sandbox"]'); await pg.click('[data-box]'); await pg.waitForTimeout(2500); const en=await dl(()=>pg.click("#expCsv")), E=en.text.split("\n").filter(x=>x&&x[0]!=="#");
    chk("CSV of the energy trace while forces run",/^time \(fs\),energy change \(eV\)/.test(E[0])&&E.length>3&&/Gordon–Kim/.test(en.text),E.length+" rows"); await pg.click("#simRun"); }
  /* ---- 15. scene JSON out and back in; CIF of a built-in lattice ---- */
  { await pg.click('[data-modetab="crystal"]'); await pg.click('[data-xtal="nacl"]'); await settle(); const cf=await dl(()=>pg.click('[data-expfmt="cif"]')), s=IO.parse(cf.text,{name:cf.name});
    chk("CIF of built-in NaCl: one cell, 8 atoms, a = 5.64 Å, said to be measured",s.atoms.length===8&&Math.abs(s.cell.a-5.64)<1e-3&&/measured lattice constant/.test(cf.text),s.atoms.length+" "+(s.cell&&s.cell.a));
    await pg.click("#impList [data-xtal]"); await settle(); const js=await dl(()=>pg.click("#expScene")), o=JSON.parse(js.text);
    chk("scene JSON: structure, provenance block and setup",o.format==="atom-terminal-scene"&&o.structure.n===216&&/Imported from x_halite\.cif/.test(o.provenance.sources[0])&&/^AT1\./.test(o.scene.setup),Object.keys(o).join(","));
    await pg.click("#homeBtn"); await settle(); await pg.evaluate(t=>window.__AT.io.importText(t,{name:"scene.json"}),js.text); await settle(800); const s2=await st();
    chk("importing the scene JSON restores the scene with its settings",s2.kind==="crystal"&&s2.n===216&&/halite/.test(s2.name)&&/Scene file loaded/.test(s2.msg),s2.msg); }
  /* ---- 16. blocked downloads: inside another page the text is shown and can be copied ---- */
  { const wrap=path.join(os.tmpdir(),"at-io-frame-"+Date.now()+".html"); fs.writeFileSync(wrap,'<!doctype html><title>host</title><iframe id="f" sandbox="allow-scripts" style="width:1300px;height:740px" src="'+URL_+'"></iframe>');
    const p3=await ctx.newPage(); let got=0; p3.on("download",()=>got++); await p3.goto("file://"+wrap); const fr=p3.frames().find(f=>f!==p3.mainFrame()); await fr.waitForFunction(()=>window.__AT&&window.__AT.io&&window.__AT.groups().length>0,null,{timeout:60000});
    await fr.click("#expBtn"); await fr.click('[data-expfmt="xyz"]'); await p3.waitForTimeout(900);
    const r=await fr.evaluate(()=>({shown:!document.getElementById("expText").hidden,text:document.getElementById("expText").value,msg:document.getElementById("expOutMsg").textContent}));
    chk("sandboxed frame: no download arrives, the page shows the text and says why",got===0&&r.shown&&/^1\n/.test(r.text)&&/Fe /.test(r.text)&&/running inside another page/.test(r.msg),got+" downloads · "+r.msg.slice(0,90));
    await fr.click("#expPng"); const shown=await fr.waitForFunction(()=>{ const i=document.getElementById("expImg"); return !i.hidden&&i.naturalWidth>0; },null,{timeout:20000}).then(()=>true,()=>false); chk("sandboxed frame: the picture is shown in the page",shown); await p3.close(); fs.unlinkSync(wrap);
    await pg.click('[data-expfmt="xyz"]'); await pg.waitForTimeout(300); await pg.click("#expCopy"); await pg.waitForTimeout(400); const clip=await pg.evaluate(()=>navigator.clipboard.readText().catch(()=>null));
    if(clip===null) chk("Copy text: clipboard not readable in this browser, message shown",/copied|copy it from there/.test((await st()).msg)); else chk("Copy text puts the file on the clipboard",/^\d+\n/.test(clip)&&/Atom Terminal/.test(clip),clip.slice(0,40)); }
  /* ---- 17. keyboard: the import and export controls are reachable and work with Enter ---- */
  { await pg.focus("#expScene"); const [d]=await Promise.all([pg.waitForEvent("download"),pg.keyboard.press("Enter")]); chk("Enter on a focused export button works",/\.json$/.test(d.suggestedFilename())); await d.cancel().catch(()=>{}); }
  await b.close();
  console.log(out.join("\n")); console.log(n-fails.length+" of "+n+" checks pass"); console.log("errors: "+JSON.stringify(errs.concat(fails.map(f=>"FAILED: "+f)))); process.exit(fails.length||errs.length?1:0);
})().catch(e=>{ console.log(out.join("\n")); console.log("errors: "+JSON.stringify([String(e&&e.stack||e)])); process.exit(1); });
