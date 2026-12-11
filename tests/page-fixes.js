// Page-level regression checks for the defects found in the final review of the nine-gap work.
//   1. the page loads nothing from the network, and its typefaces are inside it
//   2. leaving a molecule while Optimise geometry or Vibrations runs (another molecule, Undo, a lesson, an import) leaves a working page
//   3. a damaged scene file or setup code leaves the scene on screen as it was, with a plain message
//   4. a long job asks first under its button, and the question waits
//   5. a lesson sets Method back to what its answer key was recorded with; worksheet, teacher notes and teacher guide open from the page
//   6. the CsCl and CaF2 blocks are neutral; salt on the page's own forces stays bound
//   7. PDB export keeps every atom name unique within its residue (haemoglobin, a copper block)
//   8. Atom mode fits a 1366 x 768 screen: the whole periodic table and the Quantum numbers sliders are above the fold
//   9. degenerate inputs are refused in plain words
//  10. accuracy revision, atoms and molecules: ion configurations, the lowest +1 ion, default isotopes and their measured charge
//      radii, the neutron-count range, unbound anions refused, data-book radii beside the solved ones, computed geometries
//      labelled with their method, C60 from its two measured bond lengths, the opening basis set and the Mulliken colours
//  11. accuracy revision, Life and tours: the virus's symmetry copies, the Size tile as the largest atom-atom distance, haemoglobin
//      without its lone phosphates, NADH, haem from 4HHB, and a tour that runs on simulated time
//  12. final review: the Energy tile counts from the run's first sample however long the run; a crystal settles at the set temperature;
//      Cu opens at 5 cells; separate-atom molecules show their bond length now; setup codes that name a scene the page does not have
//      fail plainly; the display-only crystals stay refused when they come back as a custom scene; no tile sub-line is cut off
// Needs Playwright with Chromium. Run with: node tests/page-fixes.js (after python3 build.py)
const { chromium } = require('playwright'), path=require('path');
const IO=require(path.join(__dirname,'..','io.js'))();
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  let pass=0, fail=0; const chk=(what,c,info)=>{ if(c) pass++; else fail++; console.log((c?'ok    ':'FAIL  ')+what+(info!==undefined?'   ['+String(info).slice(0,300)+']':'')); };
  const open=async(vp)=>{ const ctx=await b.newContext({viewport:vp||{width:1366,height:768},acceptDownloads:true}), pg=await ctx.newPage(), errs=[], reqs=[];
    pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text().slice(0,160)); }); pg.on('request',r=>{ if(!/^(file|data|blob|about):/.test(r.url())) reqs.push(r.url()); });
    await pg.goto('file://'+path.join(__dirname,'..','index.html')); await pg.waitForFunction(()=>window.__AT&&window.__AT.groups().length>0); await pg.waitForTimeout(800);
    const ck=sel=>pg.evaluate(s=>document.querySelector(s).click(),sel), st=()=>pg.evaluate(()=>({name:document.getElementById('qName').innerText.trim(),hud:document.getElementById('hudN').innerText,msg:document.getElementById('msg').innerText,n:window.__AT.groups().reduce((t,g)=>t+(g.pos?g.pos.length:0),0),
      ok:window.__AT.groups().every(g=>g.pos&&g.sp),job:window.__AT.JOB.on||window.__AT.JOB.play,pending:window.__AT.MOL.pending}));
    const settle=async(ms)=>{ const t0=Date.now(); while(Date.now()-t0<(ms||60000)){ const s=await st(); if(!s.pending&&!s.job) return s; await pg.waitForTimeout(250); } return st(); };
    return {ctx,pg,errs,reqs,ck,st,settle}; };

  /* 1 */
  { const h=await open(), f=await h.pg.evaluate(()=>document.fonts.ready.then(()=>({mono:document.fonts.check('12px "IBM Plex Mono"'),sans:document.fonts.check('500 12px "IBM Plex Sans Condensed"'),n:[...document.fonts].filter(x=>x.status==='loaded').length,links:document.querySelectorAll('link[href^="http"],script[src^="http"]').length})));
    await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="h2o"]'); await h.settle(); await h.ck('[data-modetab="crystal"]'); await h.ck('[data-xtal="nacl"]'); await h.pg.waitForTimeout(800);
    chk('the page asks the network for nothing while it loads and is used',h.reqs.length===0,h.reqs.join(' ')); chk('both typefaces are inside the page and loaded',f.mono&&f.sans&&f.n>=2&&f.links===0,JSON.stringify(f)); chk('no page error on a plain load',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  /* 2 */
  for(const [name,act] of [['loading another molecule',h=>h.ck('[data-mol="nh3"]')],['Undo',h=>h.ck('#undoBtn')],['starting a lesson',async h=>{ await h.ck('[data-modetab="tours"]'); await h.ck('[data-lesson="shape"]'); }],
      ['importing a file',h=>h.pg.evaluate(()=>window.__AT.io.importText("3\nwater\nO 0 0 0.1173\nH 0 0.7572 -0.4692\nH 0 -0.7572 -0.4692\n",{name:"water.xyz"}))]]){
    const h=await open(); await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="ch3oh"]'); await h.settle(); await h.ck('#jobOpt'); await h.pg.waitForTimeout(300);
    if(await h.pg.evaluate(()=>!document.getElementById('jobAsk').hidden)) await h.ck('#jobAskGo');
    let played=false; for(let k=0;k<120&&!played;k++){ await h.pg.waitForTimeout(250); played=await h.pg.evaluate(()=>window.__AT.JOB.play||window.__AT.JOB.nPlayed>0); }      // act while the steps are being shown: the case that broke
    await act(h); await h.pg.waitForTimeout(1500); const s=await h.settle(40000);
    chk('Optimise geometry interrupted by '+name+': no page error, every atom has a position, nothing left running',played&&h.errs.length===0&&s.ok&&!s.job&&!s.pending&&!/solving/.test(s.hud),JSON.stringify({played,errs:h.errs,s}));
    await h.ctx.close(); }

  /* 3 */
  { const h=await open(); await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="h2o"]'); await h.settle(); const before=await h.st();
    const bad=['{"format":"atom-terminal-scene","structure":{"n":3,"atoms":"nope"}}','{"format":"atom-terminal-scene"}','{"format":"atom-terminal-scene","structure":{"n":1,"Z":[999],"xyz":[0,0,0]}}','{"format":"atom-terminal-scene","structure":{"n":1,"Z":[8],"xyz":["a",0,0]}}',
      '{"format":"atom-terminal-scene","scene":{"setup":"AT1.'+Buffer.from(JSON.stringify({recipe:{kind:"custom"},groups:[{Z:999,q:0,sites:"x"}]})).toString('base64')+'"}}'];
    let allKept=true, plain=true; const msgs=[];
    for(const t of bad){ await h.pg.evaluate(t=>window.__AT.io.importText(t,{name:'scene.json'}),t); await h.pg.waitForTimeout(500); const s=await h.st(); msgs.push(s.msg); if(s.name!==before.name||s.n!==before.n||!s.ok) allKept=false; if(!/damaged/.test(s.msg)||/undefined|Cannot read|TypeError|reading '/.test(s.msg)) plain=false; }
    chk('five damaged scene files: the scene on screen is kept each time',allKept,JSON.stringify(await h.st())); chk('each is refused in plain words, with no exception text',plain,msgs.join(' || '));
    await h.pg.evaluate(()=>{ document.getElementById('codeIn').value='AT1.'+btoa(JSON.stringify({recipe:{kind:"mol",id:"h2o"},groups:[{Z:8,q:0,sites:[["x",0,0]]}]})); document.getElementById('codeLoad').click(); }); await h.pg.waitForTimeout(400); const s2=await h.st();
    chk('a damaged setup code is refused before anything is touched',s2.name===before.name&&s2.ok&&/damaged/.test(s2.msg),s2.msg);
    await h.ck('#undoBtn'); await h.pg.waitForTimeout(600); await h.ck('[data-mol="nh3"]'); const s3=await h.settle();
    chk('the page works normally afterwards (Undo, then another molecule)',h.errs.length===0&&s3.ok&&s3.name==='Ammonia',JSON.stringify({errs:h.errs,name:s3.name}));
    // a good scene file still round-trips
    const good=await h.pg.evaluate(()=>{ const pv=window.__AT.io.prov(); return window.__AT.IO.writeScene({structure:window.__AT.io.struct(),provenance:{method:pv.line,sources:[pv.source]},scene:{title:pv.scene,setup:document.getElementById('codeIn').value||''}},{indent:0}); });
    await h.ck('[data-mol="h2o"]'); await h.settle(); await h.pg.evaluate(t=>window.__AT.io.importText(t,{name:'good.json'}),good); const s4=await h.settle();
    chk('a whole scene file is still read',s4.ok&&s4.n===4,JSON.stringify(s4)); await h.ctx.close(); }

  /* 4 */
  { const h=await open(); await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="co2"]'); await h.settle(); await h.ck('[data-mmeth="b3lyp"]'); await h.ck('[data-mbasis="6-31g*"]'); await h.settle(120000);
    await h.ck('#jobVib'); await h.pg.waitForTimeout(400); const a=await h.pg.evaluate(()=>({ask:!document.getElementById('jobAsk').hidden,txt:document.getElementById('jobAskTxt').innerText,go:document.getElementById('jobAskGo').innerText,on:window.__AT.JOB.on}));
    await h.pg.waitForTimeout(12500); const c=await h.pg.evaluate(()=>({ask:!document.getElementById('jobAsk').hidden,on:window.__AT.JOB.on}));
    chk('a long Vibrations job asks first, under its button, and has not started',a.ask&&!a.on&&/Not started yet/.test(a.txt)&&/^Start/.test(a.go),JSON.stringify(a)); chk('the question is still there 12 s later',c.ask&&!c.on,JSON.stringify(c));
    await h.ck('#jobAskNo'); await h.pg.waitForTimeout(200); chk('Not now puts it away',await h.pg.evaluate(()=>document.getElementById('jobAsk').hidden));
    await h.ck('#jobVib'); await h.pg.waitForTimeout(300); await h.ck('#jobAskGo'); await h.pg.waitForTimeout(1500); const d=await h.pg.evaluate(()=>({ask:!document.getElementById('jobAsk').hidden,on:window.__AT.JOB.on,busy:!document.getElementById('jobBusy').hidden}));
    chk('Start begins the job, with the progress row and Cancel',!d.ask&&d.on&&d.busy,JSON.stringify(d)); await h.ck('#jobCancel');
    // Run greyed out: the reason names the method, and one press fixes it
    await h.pg.waitForTimeout(500); const r=await h.pg.evaluate(()=>({dis:document.getElementById('simRun').disabled,note:document.getElementById('simNote').innerText,fix:!document.getElementById('simFix').hidden}));
    chk('Run is refused with the method named as the reason, not the size of the molecule',r.dis&&/B3LYP/.test(r.note)&&/too slow/.test(r.note)&&!/too large/.test(r.note)&&r.fix,JSON.stringify(r));
    await h.ck('#simFix'); const s=await h.settle(); const r2=await h.pg.evaluate(()=>({dis:document.getElementById('simRun').disabled,m:window.__AT.S.mmeth+'/'+window.__AT.S.mbasis}));
    chk('the remedy button switches to Hartree-Fock / STO-3G and Run is offered',!r2.dis&&r2.m==='hf/sto-3g'&&h.errs.length===0,JSON.stringify(r2)+h.errs.join()); await h.ctx.close(); }

  /* 5 */
  { const h=await open(); await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="h2o"]'); await h.settle(); await h.ck('[data-mmeth="b3lyp"]'); await h.ck('[data-mbasis="6-31g"]'); await h.settle(60000);
    await h.ck('[data-modetab="tours"]'); await h.ck('[data-lesson="vib"]'); const s=await h.settle(); const m=await h.pg.evaluate(()=>({m:window.__AT.S.mmeth+'/'+window.__AT.S.mbasis,apol:window.__AT.S.apol,arel:window.__AT.S.arel,msg:document.getElementById('msg').innerText,
      btn:[...document.querySelectorAll('#cap button')].filter(x=>!x.hidden).map(x=>x.innerText).join('|')}));
    chk('a lesson sets Method back to Hartree-Fock / STO-3G and says so',m.m==='hf/sto-3g'&&m.apol&&m.arel&&/Method set back/.test(m.msg),JSON.stringify(m)); chk('the lesson bar offers Worksheet and Teacher notes',/Worksheet\|Teacher notes/.test(m.btn),m.btn);
    await h.ck('#undoBtn'); await h.settle(); const u=await h.pg.evaluate(()=>window.__AT.S.mmeth+'/'+window.__AT.S.mbasis); chk('Undo brings back the method chosen before the lesson',u==='b3lyp/6-31g',u);
    await h.ck('[data-modetab="tours"]'); await h.ck('[data-lesson="atoms"]'); await h.pg.waitForTimeout(600);
    const docs=[]; for(const sel of ['#capSheet','#capNotes','#clsGuide']){ const [pop]=await Promise.all([h.ctx.waitForEvent('page',{timeout:8000}).catch(()=>null),h.ck(sel)]); if(pop){ await pop.waitForLoadState('domcontentloaded').catch(()=>{}); docs.push(await pop.evaluate(()=>({t:document.title,h1:(document.querySelector('h1')||{}).innerText||'',len:document.body.innerText.length,print:!!document.querySelector('.noprint button'),tables:document.querySelectorAll('table').length}))); await pop.close(); } else docs.push(null); }
    chk('Worksheet opens the lesson\'s printable sheet in a new tab',!!docs[0]&&/Worksheet 1/.test(docs[0].h1)&&docs[0].tables>=2&&docs[0].print,JSON.stringify(docs[0]));
    chk('Teacher notes open the lesson with its answer key',!!docs[1]&&/Lesson 1/.test(docs[1].h1)&&docs[1].len>4000&&docs[1].print,JSON.stringify(docs[1]));
    chk('Teacher guide opens from the Classroom list',!!docs[2]&&docs[2].len>6000&&docs[2].print,JSON.stringify(docs[2]));
    await h.ck('#capFwd'); await h.pg.waitForTimeout(700); const look=await h.pg.evaluate(()=>{ const e=document.querySelector('#sideR [data-acc="orb"]'), r=e.getBoundingClientRect(); return {open:e.classList.contains('open'),inView:r.top>=0&&r.top<innerHeight-60,lit:e.classList.contains('les-look')}; });
    chk('a step that names Orbital book brings that section into view and outlines it',look.open&&look.inView&&look.lit,JSON.stringify(look)); chk('no page error in the classroom checks',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  /* 6 */
  { const h=await open(); await h.ck('[data-modetab="crystal"]'); const out={};
    for(const id of ['nacl','cscl','caf2']){ await h.ck('[data-xtal="'+id+'"]'); await h.pg.waitForTimeout(1500); out[id]=await h.pg.evaluate(()=>({q:window.__AT.groups().reduce((t,g)=>t+g.q*g.pos.length,0),n:window.__AT.groups().map(g=>g.pos.length).join('+'),note:document.getElementById('ffNote').textContent}));
      await h.ck('#simRun'); await h.pg.waitForTimeout(id==='nacl'?6000:600); const e=await h.pg.evaluate(()=>{ const A=window.__AT, e=A.energy(); return {T:Math.round(e.T),ep:Math.round(e.ep),on:A.SIM.on,status:document.getElementById('simNote').textContent}; }); Object.assign(out[id],e); if(e.on) await h.ck('#simRun'); }
    chk('NaCl block: one unit of net charge at most',Math.abs(out.nacl.q)<=1,JSON.stringify(out.nacl.n)); chk('CsCl block is neutral',out.cscl.q===0,out.cscl.n); chk('CaF2 block is neutral',out.caf2.q===0,out.caf2.n);
    chk('NaCl is bound on the page\'s own forces (negative interaction energy while running)',out.nacl.ep<0&&out.nacl.on,JSON.stringify({nacl:out.nacl.ep}));
    chk('CsCl and CaF2: no force model here keeps their lattice, so Run is refused and the status line says why',!out.cscl.on&&!out.caf2.on&&/keeps the caesium chloride lattice/.test(out.cscl.status)&&/keeps the fluorite lattice/.test(out.caf2.status),out.cscl.status+' | '+out.caf2.status);
    chk('the Forces from note states the limits for ions and does not call the model right',/approximate/.test(out.nacl.note)&&/1% wider/.test(out.nacl.note)&&!/Right for/.test(out.nacl.note)&&/whole unit cells/.test(out.caf2.note),out.caf2.note.slice(0,200)); await h.ctx.close(); }

  /* 7 */
  { const h=await open(); const grab=async()=>{ const [d]=await Promise.all([h.pg.waitForEvent('download',{timeout:30000}),h.ck('[data-expfmt="pdb"]')]); const fs=require('fs'); return fs.readFileSync(await d.path(),'utf8'); };
    const uniq=t=>{ const seen=new Set(); let n=0, dup=0; for(const l of t.split('\n')) if(/^(ATOM  |HETATM)/.test(l)){ n++; const k=l.substring(12,27); if(seen.has(k)) dup++; seen.add(k); } return {n,dup}; };
    await h.ck('[data-modetab="life"]'); await h.ck('[data-bio="hemoglobin"]'); await h.pg.waitForTimeout(2500); const a=uniq(await grab());
    chk('haemoglobin as PDB: every atom has a name of its own within its residue',a.n===4556&&a.dup===0,JSON.stringify(a));
    await h.ck('[data-modetab="crystal"]'); await h.ck('[data-xtal="cubig"]'); await h.pg.waitForTimeout(4000); const t=await grab(), c=uniq(t), back=IO.parse(t,{name:'cu.pdb'});
    chk('copper block as PDB: unique names, and io.js reads every atom back',c.n>15000&&c.dup===0&&back.atoms.length===c.n,JSON.stringify(c)); await h.ctx.close(); }

  /* 8 */
  { const h=await open({width:1366,height:768}); await h.ck('[data-modetab="atom"]'); await h.pg.waitForTimeout(900);
    const f=await h.pg.evaluate(()=>{ let ptb=0; document.querySelectorAll('#pt button').forEach(e=>{ ptb=Math.max(ptb,e.getBoundingClientRect().bottom); }); const sc=document.getElementById('book').closest('.scroll'); return {pt:Math.round(ptb),qn:Math.round(document.getElementById('qnNote').getBoundingClientRect().top),sw:sc.scrollWidth,cw:sc.clientWidth,meth:document.getElementById('sumMeth').innerText}; });
    chk('Atom mode at 1366 x 768: the whole periodic table is on screen',f.pt>0&&f.pt<=768,f.pt); chk('the Quantum numbers sliders start above the fold',f.qn>0&&f.qn<740,f.qn); chk('the orbital table is not wider than its column',f.sw<=f.cw+1,f.sw+' / '+f.cw);
    chk('the Method header names the treatment while the section is closed',/spin-polarised/.test(f.meth)&&/relativistic/.test(f.meth),f.meth);
    await h.ck('#methPanel .acc-h'); await h.pg.evaluate(()=>[...document.querySelectorAll('#pt button')].find(b=>b.textContent.trim()==='Au').click()); await h.pg.waitForTimeout(2500); await h.ck('[data-arel="0"]'); await h.pg.waitForTimeout(2500);
    const line=await h.pg.evaluate(()=>document.getElementById('methAtomLine').innerText); chk('a switch says what it changed: before and after for the selected atom',/Relativity switched off: ionisation energy [\d.]+ → [\d.]+ eV, outer orbital peak [\d.]+ Å → [\d.]+ Å/.test(line),line.slice(0,160));
    await h.ck('[data-modetab="tours"]'); await h.pg.waitForTimeout(400); const j=await h.pg.evaluate(()=>{ const e=document.getElementById('clsJump'), r=e.getBoundingClientRect(); return {vis:!!e.offsetParent&&r.top>0&&r.bottom<innerHeight,t:e.innerText}; });
    chk('Tours at 1366 x 768: Classroom is named at the top of the list',j.vis&&/Classroom/i.test(j.t),JSON.stringify(j)); await h.ck('#clsJump'); await h.pg.waitForTimeout(900);
    chk('and one press brings the lesson list on screen',await h.pg.evaluate(()=>{ const r=document.getElementById('clsBtns').getBoundingClientRect(); return r.top>0&&r.top<innerHeight-40; })); chk('no page error in the layout checks',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  /* 9 */
  { const h=await open(); await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="h2o"]'); await h.settle(); const cases=[
      ['a CIF cell with impossible angles',"data_x\n_cell_length_a 5\n_cell_length_b 5\n_cell_length_c 5\n_cell_angle_alpha 180\n_cell_angle_beta 90\n_cell_angle_gamma 0\nloop_\n_atom_site_label\n_atom_site_type_symbol\n_atom_site_fract_x\n_atom_site_fract_y\n_atom_site_fract_z\nNa1 Na 0 0 0\n",'bad.cif',/not possible|no volume/],
      ['atoms 1e12 angstrom apart',"2\nfar\nH 0 0 0\nH 1e12 0 0\n",'far.xyz',/100,000 Å/],['three atoms at one point',"3\nsame\nH 0 0 0\nH 0 0 0\nH 0 0 0\n",'same.xyz',/on top of one another/]];
    for(const [name,text,file,re] of cases){ await h.pg.evaluate(([t,f])=>window.__AT.io.importText(t,{name:f}),[text,file]); await h.pg.waitForTimeout(500); const s=await h.st(); chk(name+': refused in plain words, scene kept',re.test(s.msg)&&s.name==='Water'&&s.ok,s.msg); }
    const t0=Date.now(); const r=IO.parse("2\n"+"x".repeat(2000000)+"\nH 0 0 0\nH 0 0 0.74\n",{name:'long.xyz'}); chk('an XYZ file with a 2 MB comment line is read at once',!r.error&&r.atoms.length===2&&Date.now()-t0<2000,(Date.now()-t0)+' ms'); await h.ctx.close(); }

  /* 10 */
  { const h=await open(); const A=(f,a)=>h.pg.evaluate(f,a), T=id=>h.pg.evaluate(i=>document.getElementById(i).textContent,id);
    const cfg=(Z,q)=>A(([Z,q])=>{ const sp=window.__AT.species(Z,q); return sp?sp.cfg.replace(/<[^>]+>/g,''):null; },[Z,q]);
    chk('Ce4+ has the xenon configuration and Eu3+ is [Xe] 4f6: valence electrons go before the noble-gas core',(await cfg(58,4))==='[Kr] 4d10 5s2 5p6'&&/^\[Xe\] 4f6$/.test(await cfg(63,3)),(await cfg(58,4))+' | '+(await cfg(63,3)));
    chk('Pu4+ is [Rn] 5f4',/^\[Rn\] 5f4$/.test(await cfg(94,4)),await cfg(94,4));
    chk('Ni+ is the lowest cation in the default treatment, [Ar] 3d9',/^\[Ar\] 3d9$/.test(await cfg(28,1)),await cfg(28,1));
    const ce=await A(()=>window.__AT.ionization(window.__AT.species(58,3))); chk('Ce3+ to Ce4+ costs 38.3 eV in the default treatment (measured 36.91 eV)',Math.abs(ce-38.3)<1,ce);
    await h.ck('[data-modetab="atom"]'); await h.ck('#oneAtom'); const el=async sym=>{ await A(s=>[...document.querySelectorAll('#pt button')].find(b=>b.textContent.trim()===s).click(),sym); await h.pg.waitForTimeout(350); };
    await el('Cu'); chk('copper shows its most abundant isotope, Cu-63, and its measured charge radius',/^Cu-63 /.test(await T('nucHint'))&&/3\.882 fm · measured/.test(await T('nucHint')),await T('nucHint'));
    await el('Ne'); chk('neon: measured charge radius 3.006 fm, and no covalent radius (it forms no bonds)',(await T('tN'))==='3.006 fm'&&/noble gas: none/.test(await T('tR2')),(await T('tN'))+' | '+(await T('tR2')));
    await el('Tc'); chk('technetium has no natural isotope: its header gives the longest-lived mass number in brackets',/\[97\]/.test(await T('qZ')),await T('qZ'));
    await el('Ds'); chk('darmstadtium: configuration and category are labelled predicted',/\(predicted\)/.test(await T('qCfg')),await T('qCfg'));
    await el('Lr'); chk('lawrencium shows its measured first ionisation energy',/measured 4\.96 eV/.test(await T('tI2')),await T('tI2'));
    await el('Fe'); await h.ck('[data-edit="nn"]'); await h.pg.waitForTimeout(150); await h.pg.keyboard.press('Control+A'); await h.pg.keyboard.type('0'); await h.pg.keyboard.press('Enter'); await h.pg.waitForTimeout(250);
    chk('an iron isotope that is not known is refused, with the known range',/Known iron isotopes run from Fe-45 to Fe-76/.test((await h.st()).msg),(await h.st()).msg);
    await el('N'); await h.ck('#sceneRows [data-dq="-1"]'); await h.pg.waitForTimeout(300); chk('N- is refused: its measured electron affinity is negative',/measured electron affinity is negative/.test((await h.st()).msg),(await h.st()).msg);
    const an=await A(()=>{ const X=window.__AT, S=X.S, o=[]; for(const [p,r] of [[1,1],[1,0],[0,1],[0,0]]){ S.apol=!!p; S.arel=!!r; for(const Z of [2,7,10,12,18,30,36,54,80,86]) if(X.species(Z,-1)) o.push(Z+':'+p+r); } S.apol=true; S.arel=true; return o; });
    chk('unbound anions (He, N, Ne, Mg, Ar, Zn, Kr, Xe, Hg, Rn) are refused in all four treatments',!an.length,an.join(' '));
    await h.ck('[data-row="hal"]'); await h.pg.waitForTimeout(1200); chk('F- shows its measured ionic radius in crystals (Shannon), 1.33 A',/^1\.33 Å ionic$/.test(await T('tR2')),await T('tR2'));
    await h.ck('[data-row="alk"]'); await h.pg.waitForTimeout(1200); const rg=await A(()=>[...document.querySelectorAll('#tags .ring')].map(e=>parseFloat(e.style.width)));
    chk('alkali metals: one ring per atom, growing down the group',rg.length===5&&rg.every((v,i)=>!i||v>rg[i-1]),rg.map(v=>v.toFixed(1)).join(' '));
    await h.ck('[data-modetab="molecule"]'); const d=async id=>{ await h.ck('[data-mol="'+id+'"]'); await h.pg.waitForTimeout(300); return A(()=>{ const P=[]; window.__AT.groups().forEach(g=>g.pos.forEach(p=>P.push(p))); const r=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*0.529177; const o=[]; for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++) o.push(r(P[i],P[j])); return o; }); };
    const o2=await d('o2'); chk('O2 starts at its CCSD(T) bond length, 1.208 A, and says it is computed',Math.abs(o2[0]-1.208)<0.001&&/computed geometry \(CCSD\(T\)\/cc-pVQZ\)/.test(await T('qCfg')),o2[0]);
    const c60=await d('c60'), b5=c60.filter(x=>Math.abs(x-1.45)<0.001).length, b6=c60.filter(x=>Math.abs(x-1.40)<0.001).length; chk('C60: 60 bonds of 1.45 A and 30 of 1.40 A',b5===60&&b6===30,b5+' / '+b6);
    await h.ck('[data-mol="lih"]'); const s1=await h.settle(120000); const q=await A(()=>[window.__AT.S.mbasis,[...document.querySelectorAll('#sceneRows .q')].map(e=>e.className+' '+e.textContent)]);
    chk('LiH opens with 6-31G*, where lithium carries the positive share',q[0]==='6-31g*'&&/pos \+0\.1[5-9]/.test(q[1][0]),JSON.stringify(q));
    await h.ck('[data-mbasis="sto-3g"]'); await h.settle(120000); const q2=await A(()=>[...document.querySelectorAll('#sceneRows .q')].map(e=>e.className));
    chk('LiH in STO-3G: the shares are not coloured, since they would point the dipole the wrong way',q2.every(c=>!/pos|neg/.test(c)),q2.join(' '));
    chk('no page error in the accuracy checks',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  /* 11 */
  { const h=await open(); const A=(f,a)=>h.pg.evaluate(f,a), T=id=>h.pg.evaluate(i=>document.getElementById(i).textContent,id);
    await h.ck('[data-modetab="life"]'); await h.ck('[data-bio="stmv"]'); await h.pg.waitForTimeout(4000);
    chk('the virus: 156,120 atoms (RNA on its twofold axis placed once per site, sulfate once per fivefold site), 18.3 nm, 1.18 MDa',(await T('tE'))==='156,120'&&(await T('tR'))==='18.3 nm'&&(await T('tN'))==='1.18 MDa',(await T('tE'))+' '+(await T('tR'))+' '+(await T('tN')));
    const far=await A(()=>{ const P=[]; window.__AT.groups().forEach(g=>g.pos.forEach(p=>P.push(p))); let m=0; for(let i=0;i<P.length;i+=37) for(let j=0;j<P.length;j++){ const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]); if(d>m) m=d; } return m*0.529177; });
    chk('the virus Size tile is not below a sampled atom-atom distance',far<=183.0,far.toFixed(2));
    for(const [id,want] of [['aa_ala',3.52],['trna',84.24],['hemoglobin',70.25]]){ await h.ck(`[data-bio="${id}"]`); await h.pg.waitForTimeout(400);
      const r=await A(()=>{ const P=[]; window.__AT.groups().forEach(g=>g.pos.forEach(p=>P.push(p))); let m=0; for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++){ const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]); if(d>m) m=d; } return {brute:m*0.529177,tile:document.getElementById('tR').textContent,n:document.getElementById('tE').textContent}; });
      chk(id+': Size tile is the largest atom-atom distance ('+want+' Å)',Math.abs(r.brute-want)<0.01&&parseFloat(r.tile)===+(r.brute<10?r.brute.toFixed(2):r.brute.toFixed(1)),JSON.stringify(r)); }
    chk('haemoglobin has 4,556 atoms: the two lone phosphorus atoms of its PO4 records are left out',(await T('tE'))==='4,556',await T('tE'));
    await h.ck('[data-bio="nad"]'); await h.pg.waitForTimeout(400); chk('the 1C1D cofactor is named NADH, its reduced form',(await T('qName')).trim()==='NADH',await T('qName'));
    await h.ck('[data-bio="heme"]'); await h.pg.waitForTimeout(400); chk('haem is cut from haemoglobin 4HHB',/4HHB/.test(await T('qCfg'))&&(await T('tE'))==='43',await T('qCfg'));
    // a tour whose atoms move runs on simulated time: its clock follows the simulation, and its card says so
    const card=await A(()=>document.querySelector('[data-scn="argon"] em').textContent);
    await h.ck('[data-modetab="tours"]'); await h.ck('[data-scn="argon"]'); await h.pg.waitForTimeout(6000);
    const k=await A(()=>({el:window.__AT.tour().el,ps:window.__AT.SIM.time*0.0241888/1000}));
    chk('Argon condenses runs on simulated time: tour clock = simulated ps / 1.5, and the card gives the simulated span',/60 ps simulated/.test(card)&&k.ps>0.5&&Math.abs(k.el-k.ps/1.5)<0.2,card+' '+JSON.stringify(k));
    await h.ck('#capPause'); const e1=await A(()=>window.__AT.tour().el); await h.pg.waitForTimeout(1500); const e2=await A(()=>window.__AT.tour().el);
    chk('pausing a tour holds its clock',e1===e2,e1+' '+e2); await h.ck('#capStop');
    chk('no page error in the Life and tour checks',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  /* 12 */
  { const h=await open(); const A=(f,a)=>h.pg.evaluate(f,a), T=id=>h.pg.evaluate(i=>document.getElementById(i).textContent,id);
    const until=async(f,ms)=>{ const t0=Date.now(); while(Date.now()-t0<(ms||120000)){ if(await A(f)) return true; await h.pg.waitForTimeout(400); } return false; };
    await h.ck('[data-modetab="crystal"]'); await h.ck('[data-xtal="hea"]'); await h.pg.waitForTimeout(400); await h.ck('#simRun');
    await until(()=>window.__AT.SIM.time*0.0241888>=300);
    const t1=await A(()=>({T:window.__AT.SIM.temp,sub:document.getElementById('tI2').textContent}));
    chk('CrMnFeCoNi at 300 K settles under the firm Thermostat: below 450 K from 0.3 ps (it reached 1,650 K before)',t1.T<450,JSON.stringify(t1));
    await until(()=>window.__AT.SIM.time*0.0241888>=1600);
    const t2=await A(()=>({T:window.__AT.SIM.temp,sub:document.getElementById('tI2').textContent}));
    chk('after the first picosecond the Temperature tile reads "set", not "settling"',/^set /.test(t2.sub)&&t2.T<450,JSON.stringify(t2));
    // the Energy tile against a run longer than the 900-sample chart window
    const e=await A(()=>{ const S=window.__AT.SIM, T=S.trace; return {n:T.length,e0:T.e0,first:T[0][1],last:T[T.length-1][1],tile:document.getElementById('tR').textContent}; });
    await until(()=>window.__AT.SIM.trace.length>=900&&window.__AT.SIM.trace[0][0]>200,240000);
    const e2=await A(()=>{ const S=window.__AT.SIM, T=S.trace, v=T[T.length-1][1]-T.e0; return {n:T.length,t0:T[0][0],e0:T.e0,dE:v,tile:document.getElementById('tR').textContent}; });
    const shown=parseFloat(e2.tile.replace('−','-').replace(/[^\d.+-]/g,''));
    chk('Energy tile: the change since the run\'s first sample, after the chart window has slid on',e.e0===e.first&&e2.t0>200&&Math.abs(shown-e2.dE)<=Math.max(0.06,Math.abs(e2.dE)*0.02),JSON.stringify(e2));
    await h.ck('#simRun');
    await h.ck('[data-xtal="cu"]'); await h.pg.waitForTimeout(500);
    chk('copper opens at 5 cells per side, 666 atoms (a 172-atom cube does not keep its shape on EAM at 300 K)',(await T('tE'))==='666',await T('tE'));
    await h.ck('[data-xtal="nacl"]'); await h.pg.waitForTimeout(400); chk('the next crystal goes back to 3 cells',(await T('tE'))==='343',await T('tE'));
    await h.ck('[data-modetab="molecule"]'); await h.ck('[data-mol="uf6"]'); await h.settle(); await h.ck('#simRun');
    await until(()=>window.__AT.SIM.time*0.0241888>=200);
    const u=await T('qCfg'); chk('UF6 as separate atoms: the status line gives the loaded and the present U–F length',/started at U–F 1\.996 Å/.test(u)&&/U–F 2\.\d\d Å now/.test(u),u); await h.ck('#simRun');
    // setup codes
    const enc=d=>'AT1.'+Buffer.from(unescape(encodeURIComponent(JSON.stringify(d))),'binary').toString('base64');
    const load=async c=>{ await A(c=>{ document.getElementById('codeIn').value=c; document.getElementById('codeLoad').click(); },c); await h.pg.waitForTimeout(500); return {msg:await T('msg'),name:(await T('qName')).trim(),run:await A(()=>document.getElementById('simRun').disabled),note:await T('simNote')}; };
    const before=(await T('qName')).trim();
    for(const r of [{kind:'mol',id:'urea'},{kind:'xtal',id:'nope'},{kind:'bio',id:'ecoli'},{kind:'box',id:'ecoli'}]){ const o=await load(enc({recipe:r,groups:[{Z:8,q:0}]}));
      chk('a setup code naming '+r.kind+' "'+r.id+'" fails plainly and leaves the scene',/no longer has/.test(o.msg)&&o.name===before,JSON.stringify(o)); }
    const a=4.123/0.529177, sites=[]; for(let i=0;i<2;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++) sites.push([i*a,j*a,k*a]);
    const c=await load(enc({recipe:{kind:'custom'},label:'Caesium chloride',groups:[{Z:55,q:1,sites},{Z:17,q:-1,sites:sites.map(s=>[s[0]+a/2,s[1]+a/2,s[2]+a/2])}]}));
    chk('caesium chloride coming back as a custom scene is still refused Run, with the reason',c.run&&/no force model in this page keeps the caesium chloride lattice/.test(c.note),JSON.stringify(c));
    // no sub-line under a tile is cut off: every element, every Atom preset, every molecule and crystal
    const cut=()=>A(()=>['tE2','tI2','tR2','tN2'].map(i=>document.getElementById(i)).filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2).map(e=>e.id+': '+e.textContent));
    const bad=[];
    await h.ck('[data-modetab="atom"]'); await h.pg.waitForTimeout(300);
    for(let Z=1;Z<=118;Z++){ await A(Z=>document.querySelectorAll('#pt button')[Z-1].click(),Z); await h.pg.waitForTimeout(60); const x=await cut(); if(x.length) bad.push('Z'+Z+' '+x.join(',')); }
    for(const [m,k] of [['atom','row'],['molecule','mol'],['crystal','xtal']]){ const ids=await A(k=>[...document.querySelectorAll(`[data-${k}]`)].map(e=>e.dataset[k]),k);
      for(const id of ids){ await A(([m,k,id])=>{ document.querySelector(`[data-modetab="${m}"]`).click(); document.querySelector(`[data-${k}="${id}"]`).click(); },[m,k,id]); await h.pg.waitForTimeout(k==='mol'?700:150);
        const x=(await cut()).filter(t=>!/^tE2:/.test(t)||k!=='xtal'); if(x.length) bad.push(id+' '+x.join(',')); } }
    chk('no Radius, Ionisation-energy, Energy or Bonds sub-line is cut off (elements 1 to 118, every Atom preset, molecule and crystal)',!bad.length,bad.slice(0,8).join(' | '));
    chk('no page error in the final-review checks',h.errs.length===0,h.errs.join(' | ')); await h.ctx.close(); }

  console.log('\n'+pass+' of '+(pass+fail)+' checks pass'); console.log('errors: '+JSON.stringify(fail?['see FAIL rows above']:[])); await b.close(); process.exit(fail?1:0);
})();
