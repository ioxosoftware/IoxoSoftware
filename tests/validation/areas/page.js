// Page level: the built page (index.html) in headless Chromium. What is drawn is where the simulation says it is; the
// controls of every feature drive the engines and show their numbers; files the page downloads are read back.
const path=require('path'), fs=require('fs'), os=require('os'), cp=require('child_process'), L=require('../lib.js');
exports.title='Page level: the built page in a browser (rendering, controls, downloads)';
exports.references=['exact hydrogen values; the engines themselves; tests/molopt-ref.json and tests/molchem-ref.json inside the browser scripts'];
exports.run=function(A,opts){
  const t0=A.table('0. Prerequisites',{reference:'-'});
  let pw=true; try{ require.resolve('playwright'); }catch(e){ pw=false; }
  const built=fs.existsSync(path.join(L.ROOT,'index.html'));
  t0.ok('Playwright','the playwright package with Chromium can be loaded',pw?'found':'not installed','found',pw); t0.ok('index.html','the page has been built (python3 build.py)',built?'found':'missing','found',built);
  if(built){ // the built page must be what the sources give now
    const r=cp.spawnSync('python3',['-c','import pathlib,sys\nr=pathlib.Path(sys.argv[1])\nsrc=max(p.stat().st_mtime for p in [r/"src/page.html",r/"solver.js",r/"mol.js",r/"gk.js",r/"geom.js",r/"io.js",r/"ff.js",r/"md.js",r/"src/data.js",r/"src/bio.js",r/"src/mdui.js",r/"src/qmui.js",r/"src/ioui.js"])\nprint("stale" if src>(r/"index.html").stat().st_mtime+1 else "fresh")',L.ROOT],{encoding:'utf8'});
    if(r.status===0) t0.ok('index.html','not older than its sources',r.stdout.trim()==='fresh'?'up to date':'older than a source file: run python3 build.py','up to date',r.stdout.trim()==='fresh'); else t0.info('index.html','age against its sources could not be checked (python3 not available)','-',null,null); }
  if(!pw||!built){ A.note('The page-level checks were NOT RUN. Install Playwright (npm i playwright; npx playwright install chromium) and build the page, or pass --no-page to leave this area out on purpose.'); return; }
  // output goes to a file, not a pipe: a script that ends with process.exit() can lose the tail of a pipe
  const run=(f,args)=>new Promise(res=>{ const s=Date.now(), log=path.join(os.tmpdir(),'at-page-'+process.pid+'-'+path.basename(f)+'.log'), fd=fs.openSync(log,'w');
    const ch=cp.spawn(process.execPath,[path.join(L.ROOT,f)].concat(args||[]),{stdio:['ignore',fd,fd],cwd:L.ROOT}); const kill=setTimeout(()=>ch.kill(),40*60*1000);
    ch.on('close',code=>{ clearTimeout(kill); fs.closeSync(fd); const out=fs.readFileSync(log,'utf8'); try{ fs.unlinkSync(log); }catch(e){} res({out,code:code==null?'killed':code,sec:(Date.now()-s)/1000}); }); });
  const num=(re,s,k)=>{ const m=re.exec(s); return m?+m[k||1]:NaN; };
  return run('tests/page-accuracy.js').then(r=>{ const o=r.out, ln=re=>(o.split('\n').filter(x=>re.test(x)));
    const t=A.table('1. Sampled atom clouds against exact values (the page\'s own sampler, 300,000 points; bohr)',{reference:'closed formulas for hydrogen orbitals; for iron, the mean radius of the solved orbitals'});
    const h=ln(/^H 1s:/)[0]||''; t.cmp('H 1s','<r>',num(/<r> ([\d.]+)/,h),1.5,0.01,{dp:3}); t.cmp('','<r^2>',num(/<r2> ([\d.]+)/,h),3,0.04,{dp:3}); t.cmp('','share of points inside 1 bohr (%), exact 1 - 5/e^2',num(/inside 1 bohr ([\d.]+)%/,h),100*(1-5*Math.exp(-2)),0.3,{dp:2});
    for(const [key,r0,c2] of [['2p m=0',5,0.6],['2p m=1',5,0.2],['3d m=2',10.5,1/7]]){ const s=ln(new RegExp('^H '+key.replace('=','=')+':'))[0]||''; t.cmp('H '+key,'<r>',num(/<r> ([\d.]+)/,s),r0,key[0]==='3'?0.04:0.02,{dp:3}); t.cmp('','<cos^2 of the polar angle>',num(/<cos2> ([\d.]+)/,s),c2,0.003,{dp:4}); }
    const fe=ln(/^Fe all 26/)[0]||''; t.cmp('Fe, all 26 electrons','<r>',num(/<r> ([\d.]+)/,fe),num(/orbitals ([\d.]+)/,fe),0.004,{dp:4});
    t.note('Tolerances are three to five standard errors of a 300,000-point sample.');
    const u=A.table('2. Pair dynamics in the page (argon box)',{reference:'the thermostat target; conservation of energy'});
    const th=ln(/thermostat set to 300 K/)[0]||''; u.cmp('40 argon atoms, thermostat at 300 K','mean temperature over 12 readings (K)',num(/measured mean (\d+)/,th),300,45,{dp:0});
    const en=ln(/^thermostat off/)[0]||'', ea=num(/total energy (-?[\d.]+) ->/,en), eb=num(/-> (-?[\d.]+) eV/,en), ek=num(/kinetic energy is ([\d.]+)/,en); u.diff('thermostat off','change of the total energy over '+num(/over (\d+) fs/,en)+' fs (eV); kinetic energy '+ek+' eV',eb,ea,Math.abs(eb-ea),0.01*ek,{dp:3});
    u.note('40 atoms: single temperature readings scatter by about 13%, so the mean of 12 is held to 15%. Energy change is held to 1% of the kinetic energy.');
    const v=A.table('3. Is what is drawn where the simulation says it is? (screen pixels)',{reference:'positions projected by the page\'s own camera, compared with the centroids of what WebGL actually drew (framebuffer read back)'});
    ln(/^running argon box, nuclei/).forEach((s,i)=>{ v.diff('running argon box, nuclei, reading '+(i+1),'median error ('+num(/(\d+) atoms/,s)+' atoms, '+num(/(\d+) dots drawn/,s)+' separate dots)',num(/median error ([\d.]+)/,s),0,num(/median error ([\d.]+)/,s),1.0,{dp:2}); v.diff('','90th percentile',num(/90th percentile ([\d.]+)/,s),0,num(/90th percentile ([\d.]+)/,s),1.5,{dp:2}); });
    ln(/^running argon box, clouds/).forEach((s,i)=>{ v.diff('running argon box, cloud centres, reading '+(i+1),'median distance from cloud centre to its nucleus (cloud radius about '+num(/radius about (\d+)/,s)+' px)',num(/median ([\d.]+)/,s),0,num(/median ([\d.]+)/,s),2.0,{dp:2}); });
    const cu=ln(/^running copper crystal/)[0]||''; v.diff('running copper crystal','nuclei, median error',num(/median error ([\d.]+)/,cu),0,num(/median error ([\d.]+)/,cu),1.0,{dp:2}); v.diff('','90th percentile',num(/90th percentile ([\d.]+)/,cu),0,num(/90th percentile ([\d.]+)/,cu),1.5,{dp:2});
    ln(/^water, (still|running)/).forEach((s,i)=>{ const c='water, '+(i?'running, reading '+i:'still'); v.diff(c,'nuclei, worst error',num(/nuclei worst error ([\d.]+)/,s),0,num(/nuclei worst error ([\d.]+)/,s),1.0,{dp:2}); v.diff('','drawn cloud centre against the mean of its points',num(/cloud centre is ([\d.]+) px/,s),0,num(/cloud centre is ([\d.]+) px/,s),6,{dp:2}); v.ok('','brightness not clipped',num(/peak brightness (\d+)/,s)+' of 765','below 765',num(/peak brightness (\d+)/,s)<765); });
    const ox=ln(/^oxygen nucleus to brightest/)[0]||'', lag=(ox.match(/[\d.]+(?=,| px)/g)||[]).map(Number); v.diff('water, running','oxygen nucleus to the brightest part of its cloud, worst of '+lag.length+' readings',Math.max(...lag),0,lag.length?Math.max(...lag):NaN,4,{dp:1});
    v.ok('console','errors and WebGL warnings during the script',(/errors: \[\]/.test(o)?'none':(o.split('\n').filter(x=>/^errors:/.test(x))[0]||'script did not finish').slice(0,80)),'none',/errors: \[\]/.test(o));
    v.note('A dot drawn at a pixel centre for a position anywhere inside that pixel gives up to 0.71 px by itself. Cloud centres are brightness-weighted centroids of what was drawn, compared with the plain mean of the sampled points. Brightness is not proportional to density where points pile up, so the two differ by a few pixels for a cloud tens of pixels across; they are held to 6 px.');
    v.note('Rendered by SwiftShader (software WebGL) when no GPU is present. WebGPU is not used by the page.');
    // the feature scripts: each drives the page's own controls and exits non-zero on failure
    const w=A.table('4. Feature scripts: every control drives its engine and shows its numbers',{reference:'each script compares the page with the engines in Node and with the reference files; exit code and closing lines'});
    const scripts=[['tests/page-io.js','Import and Export through the page\'s controls; downloaded files read back'],['tests/page-quantum.js','Method controls: atom treatments, molecule methods and basis sets, optimisation, vibrations'],['tests/page-sandbox.js','Forces from: published force fields, the worker engine, large scenes'],
      ['tests/forcefield-browser.js','md.js in the page: same numbers as Node and as the page\'s own loop; worker stays responsive'],['tests/molchem-browser.js','the general molecule engine in a Web Worker as the page builds it'],['tests/molopt-browser.js','optimisation and vibration jobs in a Web Worker'],
      ['tests/page-classroom.js','Classroom: every lesson loads its scene and steps through its instructions'],['tests/page-fixes.js','defects found in the final review: nothing loaded from the network, interrupted calculations, damaged files, lessons and their documents, neutral salt blocks, PDB atom names, the laptop layout']];
    let chain=Promise.resolve(), retried=0;
    const digest=q=>{ const lines=q.out.trim().split('\n'); return {sum:(lines.filter(x=>/checks pass|ALL PASSED|all passed|FAILED/.test(x)).pop()||lines[lines.length-1]||'').trim(), fails:lines.filter(x=>/FAIL/.test(x)&&!/checks pass/.test(x)).slice(0,3)}; };
    // a script that fails is run once more: these scripts wait on a software-rendered browser, and one late frame can fail a check. Both outcomes are shown.
    for(const [f,what] of scripts) chain=chain.then(()=>run(f)).then(q=>q.code===0?[q]:run(f).then(q2=>[q,q2])).then(qs=>{ const q=qs[qs.length-1], d=digest(q);
      w.ok('node '+f,what,d.sum.slice(0,46)+' (exit '+q.code+', '+q.sec.toFixed(0)+' s)'+(qs.length>1?'; SECOND ATTEMPT':''),'exit 0',q.code===0);
      if(qs.length>1){ retried++; for(const x of digest(qs[0]).fails) w.info('','first attempt failed on',x.trim().slice(0,160),null,null); }
      if(q.code!==0) for(const x of d.fails) w.ok('','failing line',x.trim().slice(0,160),'-',false); });
    return chain.then(()=>{ w.note('These scripts run the browser on a software renderer here, and a check that waits for a frame can miss it. A script that fails is therefore run a second time; a row that passed only on the second attempt says so and shows the line that failed first.'+(retried?' In this run '+retried+' script(s) needed the second attempt.':' In this run no script needed it.')); });
  });
};
