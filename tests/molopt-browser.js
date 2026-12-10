// Run with: node tests/molopt-browser.js      (needs the playwright package; headless Chromium)
// Geometry optimisation and vibrations inside a Web Worker built the way the page builds it (from molEngine.toString()),
// with the job messages of the integration note added to the page's worker source: {type:'job',job:'optfreq',...} and
// {type:'jobStop'}. Checks frames, the result against tests/molopt-ref.json, cancelling, and that the worker still answers
// afterwards. Exits non-zero on failure.
const path=require('path'), fs=require('fs'), ref=require('./molopt-ref.json');
(async()=>{ const {chromium}=require('playwright'), br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}), pg=await br.newPage();
  const src=fs.readFileSync(path.join(__dirname,'..','mol.js'),'utf8').replace(/if\(typeof module[^\n]*\n?$/,'');
  const pick=(m,me,b)=>ref.cases.find(c=>c.mol===m&&c.method===me&&c.basis===b), at=(c,x)=>c.Z.map((Z,i)=>({Z,x:x[i][0],y:x[i][1],z:x[i][2]}));
  const w=pick('H2O','hf','sto-3g'), wb=pick('H2O','b3lyp','6-31g*'), e=pick('C2H4','hf','sto-3g'), oh=pick('OH','hf','6-31g*');
  const out=await pg.evaluate(async({src,j1,j2,j3,j4})=>{ eval(src+';window.molEngine=molEngine;');
    // the worker source of the page (src/page.html) with the job lines of the integration note added
    const body="const eng=("+molEngine.toString()+")();let live=0,jlive=0;function tick(id){if(live!==id)return;try{const f=eng.mdTick();if(!f)return;postMessage(f);}catch(err){postMessage({id,md:true,error:String(err&&err.message||err)});return;}setTimeout(()=>tick(id),0);}"+
      "function jtick(id){if(jlive!==id)return;let f;try{f=eng.jobTick();}catch(err){jlive=0;postMessage({id,job:true,error:String(err&&err.message||err)});return;}if(!f){jlive=0;return;}postMessage(f);if(f.done){jlive=0;return;}setTimeout(()=>jtick(id),0);}"+
      "onmessage=e=>{const d=e.data;try{if(d.type==='job'){eng.jobStart(d);jlive=d.id;jtick(d.id);}else if(d.type==='jobStop'){jlive=0;eng.jobStop();}else if(d.type==='md'){eng.mdStart(d);live=d.id;tick(d.id);}else if(d.type==='mdSet'){eng.mdSet(d);}else if(d.type==='mdStop'){live=0;eng.mdStop();}else{const r=eng.run(d,f=>postMessage({id:d.id,progress:f}));postMessage(r);}}catch(err){postMessage({id:d.id,md:d.type==='md',error:String(err&&err.message||err)});}};";
    const wk=new Worker(URL.createObjectURL(new Blob([body],{type:"text/javascript"})));
    const job=msg=>new Promise(r=>{ const t=performance.now(), fr=[]; let gap=0, last=t; wk.onmessage=ev=>{ const d=ev.data, now=performance.now(); gap=Math.max(gap,now-last); last=now; if(d.error){ r({error:d.error}); return; } if(d.busy) return;
      fr.push({job:d.job,step:d.step,E:d.E,progress:d.progress,accepted:d.accepted,moved:d.atoms?d.atoms[1][1]:null});
      if(d.done) r({ms:now-t,frames:fr,gap,freqs:d.freqs,ir:d.ir,E:d.E,zpe:d.zpe,G:d.thermo&&d.thermo.G,opt:d.opt||{converged:d.converged,steps:d.steps},atoms:d.atoms,label:d.label,nImag:d.nImaginary,spectrum:d.spectrum?{n:d.spectrum.x.length,max:Math.max(...d.spectrum.y)}:null,modeLen:d.modes?d.modes[0].vector.length:0}); }; wk.postMessage(msg); });
    const a=await job(j1), b=await job(j2), u=await job(j4);
    // cancel: stop after the third frame, then make sure nothing else arrives and the worker still answers
    const c=await new Promise(r=>{ let n=0, after=0, stopped=false; const t=performance.now(); wk.onmessage=ev=>{ const d=ev.data; if(d.busy) return; if(stopped){ after++; return; } n++; if(n===3){ stopped=true; wk.postMessage({type:'jobStop'}); const t1=performance.now();
      setTimeout(()=>{ wk.onmessage=e2=>{ if(e2.data.progress!==undefined) return; r({frames:n,after,E:e2.data.Etot,ms:performance.now()-t1}); }; wk.postMessage({id:99,atoms:j1.atoms,K:0,solo:null,basis:'sto-3g',method:'hf'}); },1500); } }; wk.postMessage(j3); });
    return {a,b,c,u,bytes:body.length}; },
    {src,j1:{type:'job',job:'optfreq',id:1,atoms:at(w,w.start),basis:'sto-3g',method:'hf'},j2:{type:'job',job:'optfreq',id:2,atoms:at(wb,wb.start),basis:'6-31g*',method:'b3lyp'},
     j3:{type:'job',job:'optfreq',id:3,atoms:at(e,e.start),basis:'sto-3g',method:'hf'},j4:{type:'job',job:'optfreq',id:4,atoms:at(oh,oh.start),basis:'6-31g*',method:'uhf',mult:2}});
  await br.close(); let fail=0; const chk=(ok,s)=>{ console.log((ok?'ok    ':'FAIL  ')+s); if(!ok) fail++; };
  console.log('worker source: '+out.bytes+' bytes');
  const mx=(x,y)=>Math.max(...x.map((v,i)=>Math.abs(v-y[i])));
  const {a,b,c,u}=out;
  chk(!a.error&&a.opt.converged&&mx(a.freqs,w.freq)<6&&Math.abs(a.E-w.optE)<2e-5&&a.spectrum&&a.modeLen===9,'water '+a.label+': optimised in '+a.opt.steps+' steps, '+a.frames.length+' frames, frequencies '+(a.freqs||[]).map(f=>f.toFixed(0)).join(' ')+' (PySCF '+w.freq.map(f=>f.toFixed(0)).join(' ')+'), '+a.ms.toFixed(0)+' ms in all, longest silence '+a.gap.toFixed(0)+' ms'+(a.error?' '+a.error:''));
  chk(!a.error&&a.frames.filter(f=>f.job==='opt').length>=3&&new Set(a.frames.filter(f=>f.job==='opt').map(f=>f.moved&&f.moved.toFixed(4))).size>=3,'  the optimisation frames carry different, real intermediate geometries');
  chk(!b.error&&b.opt.converged&&mx(b.freqs,wb.freq)<8&&Math.abs(b.E-wb.optE)<5e-5,'water '+b.label+' (default grid): '+b.opt.steps+' steps, frequencies '+(b.freqs||[]).map(f=>f.toFixed(0)).join(' ')+' (PySCF, fine grid '+wb.freq.map(f=>f.toFixed(0)).join(' ')+'), '+b.ms.toFixed(0)+' ms, longest silence '+b.gap.toFixed(0)+' ms'+(b.error?' '+b.error:''));
  chk(!u.error&&u.opt.converged&&mx(u.freqs,oh.freq)<6,'OH radical '+u.label+': '+u.opt.steps+' steps, frequency '+(u.freqs||[]).map(f=>f.toFixed(0)).join(' ')+' (PySCF '+oh.freq.map(f=>f.toFixed(0)).join(' ')+'), '+u.ms.toFixed(0)+' ms'+(u.error?' '+u.error:''));
  chk(c.frames===3&&c.after<=1&&typeof c.E==='number','cancel: stopped after 3 frames, '+c.after+' late frame(s), worker answered a new request afterwards (E='+(c.E||0).toFixed(6)+')');
  console.log(fail?'FAILED':'ALL PASSED'); process.exit(fail?1:0); })();
