#!/usr/bin/env node
// The validation suite of Atom Terminal.   node tests/validation/run.js      (or: npm test)
//
// Runs every engine against stored reference data and prints one section per area. Every row has the same columns:
// case, quantity, value from this app, reference value, difference, tolerance, result. Exits non-zero if any row fails.
// The reference data are JSON files written by the generator scripts in tools/ (run them all with
// python3 tools/validation-references.py); each file records the reference code and the package versions that made it.
// The suite itself needs only Node. The page-level area also needs Playwright and the built index.html.
//
//   --area a,b       only these areas: atoms, molecules, vibrations, forcefields, gordon-kim, files, scripts, page
//   --no-page        skip the page-level area (the only one that needs a browser)
//   --quick          skip the slowest cases (larger molecules, the sweep over every element); says so in the output
//   --failures       print only failing rows and the summary
//   --allow-known    exit 0 when the only failures are the known ones listed in tests/validation/known-failures.json
//                    (they are still printed, marked FAIL*); for use as a regression gate
//   --jobs N         areas run side by side (default: number of processors, at most 4)
//   --json FILE      write every row to FILE        --md FILE   write every table as Markdown to FILE
//   --list           list the areas and their reference files
const path=require('path'), fs=require('fs'), os=require('os'), cp=require('child_process');
const L=require('./lib.js');
const AREAS=['atoms','molecules','vibrations','forcefields','gordon-kim','files','scripts','page'];
const argv=process.argv.slice(2), has=f=>argv.includes(f), val=f=>{ const i=argv.indexOf(f); return i>=0?argv[i+1]:undefined; };
const opts={quick:has('--quick')};

if(has('--child')){        // one area, in its own process: rows go to a file as JSON
  const id=val('--child'), mod=require('./areas/'+id+'.js'), A=new L.Area(id,mod.title);
  Promise.resolve().then(()=>mod.run(A,opts)).catch(e=>{ A.table('The area did not finish').ok(id,'ran to the end','stopped: '+(e&&e.stack||e).toString().split('\n').slice(0,4).join(' | '),'completes',false); })
    .then(()=>{ fs.writeFileSync(val('--out'),JSON.stringify(A)); process.exit(0); });
} else main();

function main(){
  if(has('--list')){ for(const id of AREAS){ const m=require('./areas/'+id+'.js'); console.log(id.padEnd(12)+m.title); for(const r of m.references||[]) console.log(' '.repeat(12)+'  reference: '+r); } return; }
  let want=val('--area')?val('--area').split(','):AREAS.slice(); if(has('--no-page')) want=want.filter(a=>a!=='page');
  const bad=want.filter(a=>!AREAS.includes(a)); if(bad.length){ console.error('unknown area: '+bad.join(', ')+'   (areas: '+AREAS.join(', ')+')'); process.exit(2); }
  const jobs=Math.max(1,+(val('--jobs')||Math.min(4,os.cpus().length))), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'at-validation-')), t0=Date.now();
  const log=s=>console.log(s), results={}, order=AREAS.filter(a=>want.includes(a));
  let KNOWN=[]; try{ KNOWN=L.loadJSON('tests','validation','known-failures.json').known; }catch(e){}
  console.log('Atom Terminal validation suite   '+new Date().toISOString().slice(0,10)+'   Node '+process.version+'   '+os.cpus().length+' processors'+(opts.quick?'   QUICK RUN: the slowest cases are skipped':''));
  try{ const m=L.loadJSON('tests','validation','ref','MANIFEST.json'); console.log('Reference files: '+m.files.length+' (tests/validation/ref/MANIFEST.json lists generator, package versions and SHA-256 of each)'); }catch(e){ console.log('Reference manifest missing: run python3 tools/validation-references.py --stamp'); }
  // the page area drives a browser on every processor: it runs alone, after the engines
  const queue=order.filter(a=>a!=='page'); let running=0, printed=0;
  const flush=()=>{ while(printed<order.length&&results[order[printed]]){ show(results[order[printed]]); printed++; } };
  const start=id=>new Promise(res=>{ const out=path.join(tmp,id+'.json'), args=[__filename,'--child',id,'--out',out].concat(opts.quick?['--quick']:[]);
    const ch=cp.spawn(process.execPath,args,{stdio:['ignore','ignore','pipe']}); let err=''; ch.stderr.on('data',d=>{ err+=d; if(err.length>4000) err=err.slice(-4000); });
    ch.on('close',code=>{ let a; try{ a=JSON.parse(fs.readFileSync(out,'utf8')); }catch(e){ a={id,title:id,notes:[],seconds:0,tables:[{title:'The area did not finish',reference:'',notes:[],rows:[{c:id,q:'ran to the end',v:'process ended with code '+code+': '+err.trim().split('\n').slice(-3).join(' | '),r:'completes',d:'-',t:'-',res:'FAIL'}]}]}; }
      a.stale=L.applyKnown(a,KNOWN); results[id]=a; flush(); res(); }); });
  const pump=()=>new Promise(done=>{ const next=()=>{ if(!queue.length&&!running) return done(); while(running<jobs&&queue.length){ running++; start(queue.shift()).then(()=>{ running--; next(); }); } }; next(); });
  function show(a){ const c=L.count(a); log('\n'+'='.repeat(110)+'\n'+a.title.toUpperCase()+'   ['+a.id+']   '+c.pass+' pass, '+c.fail+' FAIL, '+c.known+' known failures (FAIL*), '+c.info+' reported   '+a.seconds.toFixed(0)+' s\n'+'='.repeat(110));
    for(const n of a.notes) log('  '+n); for(const t of a.tables) L.printTable(t,log,has('--failures')); }
  pump().then(()=>order.includes('page')?start('page'):null).then(()=>{ flush();
    const all=order.map(id=>results[id]), quickRun=opts.quick; let fail=0;
    log('\n'+'='.repeat(110)+'\nSUMMARY\n'+'='.repeat(110));
    log('  '+'area'.padEnd(14)+'what'.padEnd(58)+'pass'.padStart(6)+'FAIL'.padStart(6)+'FAIL*'.padStart(7)+'reported'.padStart(10)+'seconds'.padStart(9));
    const tot=[0,0,0,0]; let stale=[];
    for(const a of all){ const c=L.count(a); tot[0]+=c.pass; tot[1]+=c.fail; tot[2]+=c.known; tot[3]+=c.info; stale=stale.concat(quickRun?[]:(a.stale||[])); log('  '+a.id.padEnd(14)+a.title.slice(0,56).padEnd(58)+String(c.pass).padStart(6)+String(c.fail).padStart(6)+String(c.known).padStart(7)+String(c.info).padStart(10)+a.seconds.toFixed(0).padStart(9)); }
    log('  '+'total'.padEnd(72)+String(tot[0]).padStart(6)+String(tot[1]).padStart(6)+String(tot[2]).padStart(7)+String(tot[3]).padStart(10)+((Date.now()-t0)/1000).toFixed(0).padStart(9));
    fail=tot[1];
    const line=(a,t,r,cs)=>'  ['+a.id+'] '+t.title+' :: '+cs+' :: '+r.q+' :: value '+r.v+' :: reference '+r.r+' :: difference '+r.d+' :: tolerance '+r.t;
    const each=(res,fn)=>{ for(const a of all) for(const t of a.tables){ let cs=''; for(const r of t.rows){ if(r.c) cs=r.c; if(r.res===res) fn(a,t,r,cs); } } };
    if(tot[1]){ log('\nFAILING ROWS'); each('FAIL',(a,t,r,cs)=>log(line(a,t,r,cs))); }
    if(tot[2]){ log('\nKNOWN FAILURES (FAIL*): defects on record in tests/validation/known-failures.json, not yet fixed in the engines');
      for(const id of [...new Set(KNOWN.map(k=>k.id))]){ const rows=[]; each('FAIL*',(a,t,r,cs)=>{ if(r.known===id) rows.push(line(a,t,r,cs)); }); if(rows.length){ log('  '+id+': '+KNOWN.find(k=>k.id===id).reason); rows.forEach(x=>log('  '+x)); } } }
    if(stale.length){ log('\nKNOWN-FAILURE ENTRIES THAT NO LONGER FAIL (remove them from tests/validation/known-failures.json):'); stale.forEach(e=>log('  '+e.id+' :: '+e.table+' :: '+e.case+' :: '+e.quantity)); }
    const skipped=AREAS.filter(a=>!order.includes(a)); if(skipped.length) log('\nNOT RUN in this invocation: '+skipped.join(', '));
    if(val('--json')) fs.writeFileSync(val('--json'),JSON.stringify({date:new Date().toISOString(),node:process.version,quick:opts.quick,areas:all},null,1));
    if(val('--md')) fs.writeFileSync(val('--md'),'# Atom Terminal validation suite: full tables\n\nWritten by `node tests/validation/run.js --md` on '+new Date().toISOString().slice(0,10)+' with Node '+process.version+(opts.quick?' (quick run)':'')+'. Columns: case, quantity, value from this app, reference, difference, tolerance, result. "info" rows are reported for the reader and have no limit.\n\n'+
      '| area | pass | FAIL | known failures (FAIL*) | reported |\n|---|---|---|---|---|\n'+all.map(a=>{ const c=L.count(a); return '| '+a.title+' | '+c.pass+' | '+c.fail+' | '+c.known+' | '+c.info+' |'; }).join('\n')+'\n\n'+all.map(L.markdown).join('\n'));
    try{ fs.rmSync(tmp,{recursive:true,force:true}); }catch(e){}
    const bad=fail+stale.length+(has('--allow-known')?0:tot[2]);
    log('\n'+(fail?fail+' row(s) FAILED':'no unexpected failure')+(tot[2]?'; '+tot[2]+' known failure(s)'+(has('--allow-known')?' allowed':''):'')+(stale.length?'; '+stale.length+' stale known-failure entr'+(stale.length>1?'ies':'y'):'')+'; '+tot[0]+' checks passed'+(opts.quick?' (quick run)':'')); process.exit(bad?1:0); });
}
