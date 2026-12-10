// Engine scripts written during development, run whole. Their numeric comparisons are repeated row by row in the other
// areas; they are kept in the suite because they also hold behaviour checks that have no reference number
// (walls, flat mode, held atoms, the pens, the worker message protocol) and because two independent writings of the
// same comparison guard against a mistake in either.
const path=require('path'), fs=require('fs'), os=require('os'), cp=require('child_process'), L=require('../lib.js');
exports.title='Engine scripts from development, run whole (behaviour checks; second writing of the comparisons)';
exports.references=['each script names its own reference file'];
exports.run=function(A,opts){
  const list=[['tests/forcefield-md.js',[],'md.js: energy conservation, thermostat, walls, flat mode, held atom, pens, speed cap, worker protocol'],
    ['tests/forcefield-accuracy.js',[],'ff.js against LAMMPS'],['tests/io-test.js',[],'io.js against reference readers'],
    ['tests/molchem-accuracy.js',['--quick'],'mol.js energies against PySCF (cases up to 40 basis functions)'],
    ['tests/atomphys-accuracy.js',['--quick'],'solver.js treatments against PySCF, GPAW, SciPy (without the sweep over all elements)']].concat(opts.quick?[]:[['tests/molopt-accuracy.js',[],'mol.js optimisation and vibrations against PySCF']]);
  const t=A.table('Scripts run to the end and report no failure',{reference:'the exit code and closing line of each script'});
  // output goes to a file, not a pipe: a script that ends with process.exit() can lose the tail of a pipe
  const one=([f,args,what])=>new Promise(res=>{ const t0=Date.now(), log=path.join(os.tmpdir(),'at-script-'+process.pid+'-'+path.basename(f)+'.log'), fd=fs.openSync(log,'w');
    const ch=cp.spawn(process.execPath,[path.join(L.ROOT,f)].concat(args),{stdio:['ignore',fd,fd]}); const kill=setTimeout(()=>ch.kill(),30*60*1000);
    ch.on('close',code=>{ clearTimeout(kill); fs.closeSync(fd); const lines=fs.readFileSync(log,'utf8').trim().split('\n').filter(x=>x.trim()), last=(lines[lines.length-1]||'').trim(); try{ fs.unlinkSync(log); }catch(e){}
      res({f,args,what,code:code==null?'killed':code,last,sec:(Date.now()-t0)/1000}); }); });
  return Promise.all(list.map(one)).then(rs=>{ for(const r of rs) t.ok('node '+r.f+(r.args.length?' '+r.args.join(' '):''),r.what,r.last.slice(0,46)+' (exit '+r.code+', '+r.sec.toFixed(0)+' s)','exit 0',r.code===0);
    if(opts.quick) A.note('QUICK RUN: tests/molopt-accuracy.js was not run.'); });
};
