// Timings of geometry optimisation and vibrations. Run: node tools/molopt-bench.js [--browser] [--quick]
// Node by default; with --browser the same jobs run in a Chromium Web Worker built as the page builds it (needs playwright).
// Starting geometries are the deliberately distorted ones of tests/molopt-ref.json plus ethane, benzene and butane below.
const path=require('path'), fs=require('fs'), ref=require('../tests/molopt-ref.json'), A=0.52917721092;
const start=m=>{ const c=ref.cases.find(c=>c.mol===m); return c.Z.map((Z,i)=>({Z,x:c.start[i][0],y:c.start[i][1],z:c.start[i][2]})); };
const ang=l=>l.map(a=>({Z:a[0],x:a[1]/A,y:a[2]/A,z:a[3]/A}));
const benz=[]; for(let k=0;k<6;k++){ const a=k*Math.PI/3, r=k%2?1.42:1.37; benz.push([6,r*Math.cos(a),r*Math.sin(a),0]); benz.push([1,2.48*Math.cos(a),2.48*Math.sin(a),0.02*(k%2)]); }
const G={H2O:start('H2O'),NH3:start('NH3'),CH4:start('CH4'),C2H4:start('C2H4'),CH3OH:start('CH3OH'),
  C2H6:ang([[6,0,0,0.79],[6,0,0,-0.76],[1,1.02,0,1.16],[1,-0.51,0.883,1.19],[1,-0.51,-0.883,1.16],[1,-1.02,0.05,-1.16],[1,0.51,0.883,-1.16],[1,0.51,-0.883,-1.13]]),
  C6H6:ang(benz),
  C4H10:ang([[6,0.0,0.77,0.0],[6,0.0,-0.75,0.0],[6,1.42,1.30,0.0],[6,-1.42,-1.33,0.0],[1,-0.54,1.14,0.89],[1,-0.54,1.14,-0.89],[1,0.54,-1.14,0.89],[1,0.54,-1.14,-0.89],[1,1.40,2.41,0.0],[1,1.97,0.95,0.89],[1,1.97,0.95,-0.89],[1,-1.40,-2.41,0.0],[1,-1.97,-0.95,0.89],[1,-1.97,-0.95,-0.89]])};
const quick=process.argv.includes('--quick');
let JOBS=[['H2O','hf','sto-3g',1],['H2O','hf','6-31g*',1],['H2O','b3lyp','6-31g*',1],['H2O','pbe','6-31g',1],['H2O','mp2','6-31g',1],
  ['NH3','hf','sto-3g',1],['NH3','hf','6-31g*',1],['NH3','b3lyp','6-31g*',1],
  ['CH4','hf','sto-3g',1],['CH4','hf','6-31g*',1],['CH4','b3lyp','6-31g',1],
  ['C2H4','hf','sto-3g',1],['C2H4','hf','6-31g',1],['C2H4','hf','6-31g*',1],['C2H4','b3lyp','6-31g',0],
  ['CH3OH','hf','sto-3g',1],['CH3OH','hf','6-31g',1],
  ['C2H6','hf','sto-3g',1],['C2H6','hf','6-31g',1],['C2H6','hf','6-31g*',0],['C2H6','b3lyp','6-31g',0],
  ['C6H6','hf','sto-3g',1],['C6H6','hf','6-31g',0],['C4H10','hf','sto-3g',0]];
if(quick) JOBS=JOBS.filter(j=>['H2O','NH3','CH4'].includes(j[0]));
const msgs=JOBS.map(([m,method,basis,fr],i)=>({type:'job',id:i+1,job:fr?'optfreq':'opt',atoms:G[m],basis,method}));
const show=(rows)=>{ const head=['molecule','atoms','method','basis','functions','opt steps','opt ms','ms per force','freq ms','total ms','lowest and highest frequency (cm-1)'], all=[head].concat(rows), w=head.map((_,k)=>Math.max(...all.map(r=>String(r[k]).length)));
  for(const r of all) console.log(r.map((x,k)=>String(x).padEnd(w[k])).join('  ')); };
const row=(j,r,nb)=>{ const o=r.opt||r, optMs=r.optMs, tot=r.ms; return [j[0],G[j[0]].length,j[1],j[2],nb,o.steps+(o.converged?'':' (not converged)'),Math.round(optMs),Math.round(optMs/(r.evals||1)),j[3]?Math.round(tot-optMs):'-',Math.round(tot),r.freqs?r.freqs[0].toFixed(0)+' .. '+r.freqs[r.freqs.length-1].toFixed(0)+(r.nImaginary?' ('+r.nImaginary+' imaginary)':''):'-']; };
(async()=>{
  if(!process.argv.includes('--browser')){ const eng=require('../mol.js')(), rows=[];
    for(let i=0;i<JOBS.length;i++){ const t=Date.now(); let optMs=0, evals=0; const r=eng.runJob(msgs[i],f=>{ if(f.job==='opt'&&!f.busy){ optMs=Date.now()-t; evals=f.evaluations; } }); r.ms=Date.now()-t; r.optMs=optMs||r.ms; r.evals=evals;
      rows.push(row(JOBS[i],r,eng.countBasis(G[JOBS[i][0]],JOBS[i][2]))); console.log(rows[rows.length-1].join('  ')); }
    console.log('\nNode '+process.version+', one thread\n'); show(rows); return; }
  const {chromium}=require('playwright'), br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}), pg=await br.newPage();
  const src=fs.readFileSync(path.join(__dirname,'..','mol.js'),'utf8').replace(/if\(typeof module[^\n]*\n?$/,'');
  await pg.evaluate(src=>{ eval(src+';window.molEngine=molEngine;');
    const body="const eng=("+molEngine.toString()+")();let jlive=0;function jtick(id){if(jlive!==id)return;let f;try{f=eng.jobTick();}catch(err){jlive=0;postMessage({id,job:true,error:String(err&&err.message||err)});return;}if(!f){jlive=0;return;}postMessage(f);if(f.done){jlive=0;return;}setTimeout(()=>jtick(id),0);}"+
      "onmessage=e=>{const d=e.data;try{if(d.type==='job'){eng.jobStart(d);jlive=d.id;jtick(d.id);}else if(d.type==='count'){postMessage({id:d.id,count:eng.countBasis(d.atoms,d.basis)});}}catch(err){postMessage({id:d.id,error:String(err&&err.message||err)});}};";
    window.wk=new Worker(URL.createObjectURL(new Blob([body],{type:"text/javascript"})));
    window.job=msg=>new Promise(r=>{ const t=performance.now(); let optMs=0, evals=0, gap=0, last=t; wk.onmessage=ev=>{ const d=ev.data, now=performance.now(); gap=Math.max(gap,now-last); last=now; if(d.error){ r({error:d.error}); return; } if(d.job==='opt'&&!d.busy){ optMs=now-t; evals=d.evaluations; }
      if(d.done) r({ms:now-t,optMs:optMs||now-t,evals,gap,freqs:d.freqs,nImaginary:d.nImaginary,opt:d.opt,steps:d.steps,converged:d.converged}); }; wk.postMessage(msg); }); },src);
  const rows=[], eng=require('../mol.js')();
  for(let i=0;i<JOBS.length;i++){ const r=await pg.evaluate(m=>window.job(m),msgs[i]); if(r.error){ console.log(JOBS[i].join(' ')+': '+r.error); continue; } rows.push(row(JOBS[i],r,eng.countBasis(G[JOBS[i][0]],JOBS[i][2])).concat([Math.round(r.gap)])); console.log(rows[rows.length-1].join('  ')); }
  const ua=await pg.evaluate(()=>navigator.userAgent); await br.close();
  console.log('\nWeb Worker, '+ua+'\n(last column: longest time between two messages from the worker, ms)\n'); show(rows.map(r=>r.slice(0,11))); console.log('\nlongest silence per job (ms): '+rows.map(r=>r[11]).join(' '));
})();
