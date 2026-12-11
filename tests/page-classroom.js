// The Classroom list (Tours › Classroom): every lesson loads its starting scene and shows its instructions in the caption bar.
// Also guards two things found while writing the lessons: a molecule with no infrared-active vibration must not hang the chart,
// and the muon tour's caption must quote the factor the tiles show.
// Needs Playwright with Chromium. Run with: node tests/page-classroom.js (after python3 build.py)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1560, height: 1000 } });
  const errs=new Set(); p.on('console', m => { if(m.type()==='error'||m.text().includes('WebGL: INVALID')) errs.add(m.text().slice(0,160)); });
  p.on('pageerror', e => errs.add('PAGEERR '+e.message+' '+(e.stack||'').split('\n')[1]));
  const ck=sel=>p.evaluate(s=>document.querySelector(s).click(),sel), txt=id=>p.evaluate(i=>document.getElementById(i).innerText.replace(/\s+/g,' ').trim(),id);
  const set=(id,v)=>p.evaluate(([i,x])=>{ const c=document.getElementById(i); c.value=x; c.dispatchEvent(new Event('input')); c.dispatchEvent(new Event('change')); },[id,v]);
  let pass=0, fail=0; const ok=(c,what)=>{ if(c) pass++; else{ fail++; console.log('FAIL', what); } };
  await p.goto('file://'+require('path').join(__dirname,'..','index.html')); await p.waitForTimeout(1500); await set('count',40);
  const want={atoms:['atom','Hydrogen','Radial distribution'],trends:['atom','Lithium','Periodic trend'],ions:['atom','Na · Na⁺','Radial distribution'],bond:['molecule','Hydrogen','Energy levels'],shape:['molecule','Water','Energy levels'],
    vib:['molecule','Carbon dioxide','Infrared spectrum'],states:['sandbox','Argon','Energy trace'],burn:['sandbox','H₂ + O₂','Composition'],life:['life','Alanine','Radial distribution'],constants:['atom','Hydrogen','Radial distribution']};
  const ids=await p.evaluate(()=>[...document.querySelectorAll('[data-lesson]')].map(x=>x.dataset.lesson));
  ok(ids.length===10&&ids.join()===Object.keys(want).join(),'ten lessons in order: '+ids.join());
  ok(await p.evaluate(()=>{ const e=document.getElementById('clsPanel'); return e.dataset.grp==='tours'&&!!e.offsetParent; }),'the Classroom list is shown under Tours');
  for(const id of ids){
    await ck('[data-modetab="tours"]'); await ck(`[data-lesson="${id}"]`); await p.waitForTimeout(id==='burn'||id==='states'?1500:900);
    const s=await p.evaluate(()=>({mode:document.getElementById('app').dataset.mode,kind:document.getElementById('app').dataset.kind,name:document.getElementById('qName').innerText.trim(),cap:document.getElementById('cap').className,
      head:document.getElementById('capName').innerText,text:document.getElementById('capText').innerText,tab:(document.querySelector('[data-tab].on')||{}).innerText,
      btn:[...document.querySelectorAll('#cap button')].filter(x=>!x.hidden).map(x=>x.innerText).join('|'),on:(document.querySelector('[data-lesson].on')||{dataset:{}}).dataset.lesson,msg:document.getElementById('msg').innerText}));
    const w=want[id], n=ids.indexOf(id)+1;
    ok(s.mode===w[0]&&s.kind===w[0],id+': mode and kind '+s.mode+'/'+s.kind); ok(s.name===w[1],id+': scene '+s.name); ok(s.tab===w[2],id+': chart tab '+s.tab);
    ok(/show/.test(s.cap)&&/lesson/.test(s.cap),id+': caption bar shown as a lesson'); ok(new RegExp('^Lesson '+n+' · .* · step 1 of \\d+$','i').test(s.head),id+': heading '+s.head);
    ok(s.text.length>60,id+': first instruction shown'); ok(s.btn==='Next|Worksheet|Teacher notes|End lesson',id+': buttons '+s.btn); ok(s.on===id,id+': its button is lit'); ok(/^Lesson \d+ loaded/.test(s.msg),id+': message '+s.msg);
    let k=1; while(await p.evaluate(()=>!document.getElementById('capFwd').hidden)&&k<20){ await ck('#capFwd'); k++; }
    ok(k>=5&&(await txt('capName')).toLowerCase().endsWith('step '+k+' of '+k),id+': Next reaches the last step ('+k+')'); await ck('#capPrev'); ok((await txt('capName')).toLowerCase().includes('step '+(k-1)+' of'),id+': Back steps back');
  }
  // a lesson stays open while other scenes are loaded; a tour takes the bar and gives it back; End lesson puts it away
  await ck('[data-modetab="tours"]'); await ck('[data-lesson="shape"]'); await p.waitForTimeout(800); await ck('[data-mol="co2"]'); await p.waitForTimeout(600);
  ok(/^LESSON 5/i.test(await txt('capName'))&&(await txt('qName'))==='Carbon dioxide','the lesson stays open when another molecule is loaded');
  await ck('[data-scn="tour"]'); await p.waitForTimeout(600); ok(/Hydrogen orbital tour/i.test(await txt('capName'))&&!(await p.evaluate(()=>document.getElementById('cap').classList.contains('lesson'))),'a tour takes the caption bar');
  await ck('#capStop'); await p.waitForTimeout(300); ok(/^LESSON 5/i.test(await txt('capName')),'the lesson returns when the tour is ended');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(/^LESSON 5/i.test(await txt('capName')),'Esc does not end a lesson');
  await ck('#capStop'); await p.waitForTimeout(200); ok(!(await p.evaluate(()=>document.getElementById('cap').classList.contains('show')))&&!(await p.evaluate(()=>!!document.querySelector('[data-lesson].on'))),'End lesson puts the instructions away');
  // every worksheet named by a lesson exists beside the page
  const fs=require('fs'), path=require('path'), root=path.join(__dirname,'..','docs','classroom');
  const files=await p.evaluate(()=>window.__AT.cls.lessons.map(L=>L.file+'.md'));
  ok(files.length===10&&files.every(f=>f&&fs.existsSync(path.join(root,f))&&fs.existsSync(path.join(root,'worksheets',f))&&fs.existsSync(path.join(root,'print',f.replace(/\.md$/,'.html')))),'lesson, worksheet and printable page exist for every lesson: '+files.join(' '));
  // and the page carries the same documents inside itself, so index.html alone is enough
  const inPage=await p.evaluate(()=>({ws:window.__AT.cls.docs.ws,notes:Object.keys(window.__AT.cls.docs.notes).map(k=>[k,window.__AT.cls.docs.notes[k].length]),guide:window.__AT.cls.docs.guide.length}));
  ok(files.every(f=>inPage.ws[f.replace(/\.md$/,'')]===fs.readFileSync(path.join(root,'print',f.replace(/\.md$/,'.html')),'utf8')),'the page carries every printable worksheet, byte for byte as in docs/classroom/print');
  ok(inPage.notes.length===10&&inPage.notes.every(x=>x[1]>3000)&&inPage.guide>8000,'the page carries the teacher notes of every lesson and the teacher guide');
  // nitrogen has one vibration and it is not infrared-active: the chart must draw and say so (this used to hang the page)
  await ck('[data-modetab="molecule"]'); await ck('[data-mol="n2"]'); await p.waitForTimeout(2500); await ck('#jobVib');
  let done=false; for(let i=0;i<60&&!done;i++){ await p.waitForTimeout(500); done=await Promise.race([p.evaluate(()=>!document.getElementById('vibBox').hidden&&document.getElementById('jobBusy').hidden),new Promise(r=>setTimeout(()=>r(false),4000))]); }
  ok(done,'N2 vibrations finish and the page still answers'); if(done){ const r=await p.evaluate(()=>[...document.querySelectorAll('#vibRows tr')].map(t=>t.children[2].innerText).join()); ok(r==='0.0','N2: one mode with infrared strength 0.0 ('+r+')'); ok((await txt('chartLegend')).includes('Infrared absorption'),'N2: the infrared chart is drawn'); }
  // the muon tour quotes the factor the tiles show
  if(done){ await ck('[data-modetab="tours"]'); await ck('[data-scn="muon"]'); await p.waitForTimeout(400); await ck('#capFwd'); await p.waitForTimeout(900);
    const t=await txt('capText'), r=await txt('tR'), bohr=await p.evaluate(()=>window.__AT.species(1,0)?document.getElementById('smOut').innerText:'' );
    ok(/207-fold/.test(t)&&/0\.256 pm/.test(r),'muon tour: caption says 207-fold and the Radius tile reads '+r); await ck('#capStop'); await p.waitForTimeout(600); }
  // lesson 6: loading another molecule while a vibration swings must load it at once, with no page error (three times over)
  for(let t=0;t<3;t++){ const e0=errs.size; await ck('[data-modetab="molecule"]'); await ck('[data-mol="co2"]'); await p.waitForTimeout(2000); await ck('#jobVib');
    let v=false; for(let i=0;i<60&&!v;i++){ await p.waitForTimeout(500); v=await p.evaluate(()=>!document.getElementById('vibBox').hidden&&document.getElementById('jobBusy').hidden&&document.querySelectorAll('#vibRows tr').length>0); }
    await p.evaluate(()=>document.querySelectorAll('#vibRows tr')[2].click()); await p.waitForTimeout(600); const swing=await p.evaluate(()=>window.__AT.VIB.on);
    await ck('[data-mol="n2"]'); await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>({id:window.__AT.S.recipe.id,name:document.getElementById('qName').innerText.trim(),vib:window.__AT.VIB.on}));
    ok(v&&swing&&r.id==='n2'&&r.name!=='Carbon dioxide'&&!r.vib&&errs.size===e0,'lesson 6: N2 loads while a CO2 vibration swings, run '+(t+1)+' ('+JSON.stringify(r)+')'); }
  console.log('checks passed:', pass, 'failed:', fail); console.log('errors:', [...errs]); await b.close(); process.exit(fail||errs.size?1:0);
})();
