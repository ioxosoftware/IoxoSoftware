// Run with: node tests/molchem-browser.js      (needs the playwright package; headless Chromium)
// The general molecule engine inside a Web Worker built the way the page builds it (from molEngine.toString(), same message
// protocol): a still cloud for B3LYP/6-31G* water and for triplet O2 (UHF), then live dynamics of the OH radical with UHF/6-31G.
// Checks the energies against tests/molchem-ref.json and that the frames arrive. Exits non-zero on failure.
const path=require('path'), fs=require('fs'), ref=require('./molchem-ref.json');
(async()=>{ const {chromium}=require('playwright'), br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}), pg=await br.newPage();
  const src=fs.readFileSync(path.join(__dirname,'..','mol.js'),'utf8').replace(/if\(typeof module[^\n]*\n?$/,'');
  const pick=(m,me,b)=>ref.cases.find(c=>c.mol===m&&c.method===me&&c.basis===b), at=c=>c.atoms.map(a=>({Z:a[0],x:a[1],y:a[2],z:a[3]}));
  const w=pick('H2O','b3lyp','6-31g*'), o2=pick('O2','hf','6-31g*'), oh=pick('OH','hf','6-31g*');
  const out=await pg.evaluate(async({src,jobs,md})=>{ eval(src+';window.molEngine=molEngine;');
    // the worker source of the page (src/page.html, molWorker), unchanged
    const body="const eng=("+molEngine.toString()+")();let live=0;function tick(id){if(live!==id)return;try{const f=eng.mdTick();if(!f)return;postMessage(f);}catch(err){postMessage({id,md:true,error:String(err&&err.message||err)});return;}setTimeout(()=>tick(id),0);}"+
      "onmessage=e=>{const d=e.data;try{if(d.type==='md'){eng.mdStart(d);live=d.id;tick(d.id);}else if(d.type==='mdSet'){eng.mdSet(d);}else if(d.type==='mdStop'){live=0;eng.mdStop();}else{const r=eng.run(d,f=>postMessage({id:d.id,progress:f}));postMessage(r);}}catch(err){postMessage({id:d.id,md:d.type==='md',error:String(err&&err.message||err)});}};";
    const wk=new Worker(URL.createObjectURL(new Blob([body],{type:"text/javascript"}))), res=[];
    const ask=msg=>new Promise(r=>{ const t=performance.now(); wk.onmessage=e=>{ if(e.data.progress!==undefined) return; const d=e.data; r({ms:performance.now()-t,error:d.error,Etot:d.Etot,conv:d.conv,n:d.n,points:d.pos?d.pos.length/3:0,label:d.label,S2:d.S2,spinUp:d.spin?Array.from(d.spin).filter(s=>s>0).length:null}); }; wk.postMessage(msg); });
    for(const j of jobs) res.push(await ask(j));
    const frames=await new Promise(r=>{ const fr=[], t=performance.now(); wk.onmessage=e=>{ const d=e.data; if(!d.md) return; fr.push({E:d.Etot+d.ekin,error:d.error,points:d.pos?d.pos.length/3:0,z:d.atoms?d.atoms[1][2]-d.atoms[0][2]:0}); if(fr.length>=25||d.error){ wk.postMessage({type:'mdStop'}); r({fr,ms:(performance.now()-t)/fr.length}); } }; wk.postMessage(md); });
    return {res,frames,bytes:body.length}; },
    {src,jobs:[{id:1,atoms:at(w),K:60000,solo:null,basis:'6-31g*',method:'b3lyp',grid:3},{id:2,atoms:at(o2),K:60000,solo:null,basis:'6-31g*',method:'uhf',mult:3}],
     md:{type:'md',id:3,atoms:at(oh).map(a=>Object.assign(a,{m:a.Z===8?29156.9:1837.47})),dt:12,T:0,gamma:0,K:20000,basis:'6-31g',method:'uhf'}});
  await br.close(); let fail=0; const chk=(ok,s)=>{ console.log((ok?'ok    ':'FAIL  ')+s); if(!ok) fail++; };
  console.log('worker source: '+out.bytes+' bytes');
  const [a,b]=out.res;
  chk(!a.error&&a.conv&&Math.abs(a.Etot-w.E)<1e-5&&a.points===60000,'water '+a.label+': E='+(a.Etot||0).toFixed(8)+' (PySCF '+w.E.toFixed(8)+'), '+a.points+' cloud points, '+a.ms.toFixed(0)+' ms'+(a.error?' '+a.error:''));
  chk(!b.error&&b.conv&&Math.abs(b.Etot-o2.E)<1e-5&&Math.abs(b.S2-o2.S2)<1e-4&&b.spinUp>b.points/2,'triplet O2 '+b.label+': E='+(b.Etot||0).toFixed(8)+' (PySCF '+o2.E.toFixed(8)+'), <S2>='+(b.S2||0).toFixed(4)+', '+b.spinUp+' of '+b.points+' points spin-up, '+b.ms.toFixed(0)+' ms'+(b.error?' '+b.error:''));
  const fr=out.frames.fr, E=fr.map(f=>f.E), spread=(Math.max(...E)-Math.min(...E))*27211;
  chk(fr.length>=25&&!fr.some(f=>f.error)&&spread<5&&fr[0].points===20000,'OH radical dynamics, UHF/6-31G: '+fr.length+' frames, '+out.frames.ms.toFixed(0)+' ms per frame, total energy spread '+spread.toFixed(3)+' meV');
  console.log(fail?'FAILED':'ALL PASSED'); process.exit(fail?1:0); })();
