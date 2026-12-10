// Run with: node tests/molopt-accuracy.js [filter]
// Geometry optimisation, harmonic vibrations, infrared intensities and thermochemistry of the molecule engine (mol.js)
// against PySCF reference values in tests/molopt-ref.json (written by tools/molopt-ref.py). Prints a pass/fail table and
// exits non-zero on failure. Takes a few minutes.
const path=require('path'), eng=require(path.join(__dirname,'..','mol.js'))(), ref=require('./molopt-ref.json');
const BOHR=0.52917721092, flt=process.argv[2]||'';
const TOL={ gradHF:3e-6, gradDFT:3e-5, gradMP2:1e-5, Estart:2e-6, Eopt:2e-6, dist:2e-3 /* angstrom */, freqSame:1.0, freqSameFD:2.5, freqOwn:6, irAbs:0.3, irRel:0.015, thermoE:1e-5, S:3e-8 };
let fail=0; const rows=[]; const t00=Date.now();
const fx=(v,d)=>v==null?'-':v.toFixed(d), ex=v=>v==null?'-':v.toExponential(1);
function groups(f){ const g=[]; f.forEach((v,i)=>{ if(i&&Math.abs(v-f[i-1])<1.5) g[g.length-1].push(i); else g.push([i]); }); return g; }
for(const c of ref.cases){ const id=c.mol+' '+c.method+'/'+c.basis; if(flt&&!id.includes(flt)) continue;
  const opts={basis:c.basis,method:c.method,charge:c.charge,mult:c.mult}; if(c.grid!=null) opts.grid=c.grid;
  const at=x=>c.Z.map((Z,i)=>({Z,x:x[i][0],y:x[i][1],z:x[i][2]})), kind=c.method==='mp2'?'MP2':c.grid!=null?'DFT':'HF', bad=[]; let t=Date.now();
  // forces at the starting geometry
  const g=eng.gradient(at(c.start),Object.assign({tight:true},opts)); let dg=0; c.startGrad.flat().forEach((v,i)=>dg=Math.max(dg,Math.abs(v-g.grad[i]))); const tGrad=Date.now()-t;
  if(dg>TOL['grad'+kind]) bad.push('forces'); if(Math.abs(g.E-c.startE)>TOL.Estart) bad.push('start energy');
  // optimisation from the same start, tight criteria
  t=Date.now(); const o=eng.optimise(at(c.start),Object.assign({gmax:1.5e-5,grms:1e-5,dmax:3e-4,drms:2e-4,maxSteps:120},opts)); const tOpt=Date.now()-t;
  let dd=0; const n=c.Z.length, d=(x,i,j)=>Math.hypot(x[i][0]-x[j][0],x[i][1]-x[j][1],x[i][2]-x[j][2]); for(let i=0;i<n;i++) for(let j=0;j<i;j++) dd=Math.max(dd,Math.abs(d(o.atoms,i,j)-d(c.opt,i,j))*BOHR);
  if(!o.converged) bad.push('not converged'); if(Math.abs(o.E-c.optE)>TOL.Eopt) bad.push('optimised energy'); if(dd>TOL.dist) bad.push('geometry');
  // vibrations at the reference geometry, same masses
  t=Date.now(); const v=eng.vibrations(at(c.opt),Object.assign({masses:c.masses,sigma:c.thermo.sigma},opts)); const tFreq=Date.now()-t;
  let df=0; c.freq.forEach((f,i)=>df=Math.max(df,Math.abs(f-v.freqs[i]))); if(v.freqs.length!==c.freq.length) bad.push('number of modes'); if(df>(kind==='HF'?TOL.freqSame:TOL.freqSameFD)) bad.push('frequencies');
  let di=null, dir=null; if(c.ir){ di=0; dir=0; for(const gr of groups(c.freq)){ const a=gr.reduce((s,i)=>s+c.ir[i],0), b=gr.reduce((s,i)=>s+v.ir[i],0), e=Math.abs(a-b); di=Math.max(di,e); if(e>TOL.irAbs&&e>TOL.irRel*a){ dir=1; } } if(dir) bad.push('intensities'); }
  const th=v.thermo, R=c.thermo, dth=Math.max(Math.abs(th.zpe-R.ZPE),Math.abs(th.H-R.H),Math.abs(th.G-R.G),Math.abs(th.U-R.U)), dS=Math.max(Math.abs(th.S/(th.kJ*1000)-R.S),Math.abs(th.Cv/(th.kJ*1000)-R.Cv));
  if(dth>TOL.thermoE) bad.push('thermochemistry'); if(dS>TOL.S) bad.push('entropy');
  // vibrations at our own optimised geometry (what a user gets)
  let dfo=null; if(kind!=='MP2'){ const w=eng.vibrations(at(o.atoms),Object.assign({masses:c.masses},opts)); dfo=0; c.freq.forEach((f,i)=>dfo=Math.max(dfo,Math.abs(f-w.freqs[i]))); if(dfo>TOL.freqOwn) bad.push('frequencies after own optimisation'); if(w.nImaginary) bad.push('imaginary mode'); }
  if(bad.length) fail++;
  rows.push([bad.length?'FAIL':'ok',id,c.nbf,ex(dg),ex(Math.abs(o.E-c.optE)),ex(dd),o.steps,fx(df,2),fx(dfo,2),di==null?'-':fx(di,2),ex(dth),ex(dS),tGrad,tOpt,tFreq,bad.join(', ')]);
  console.log(rows[rows.length-1].join('  ')); }
// symmetry numbers
let sfail=0; if(!flt) for(const s of ref.symmetry){ const got=eng.symmetryNumber(s.Z.map((Z,i)=>({Z,x:s.xyz[i][0],y:s.xyz[i][1],z:s.xyz[i][2]}))); if(got!==s.sigma){ sfail++; console.log('FAIL symmetry number '+s.mol+': '+got+' (PySCF '+s.sigma+', '+s.group+')'); } }
const head=['','case','basis fn','forces (Ha/bohr)','E opt (Ha)','distances (A)','steps','freq same geom (cm-1)','freq own geom','IR (km/mol)','H,G,U,ZPE (Ha)','S,Cv (Ha/K)','ms force','ms opt','ms freq',''];
const all=[head].concat(rows), w=head.map((_,k)=>Math.max(...all.map(r=>String(r[k]).length)));
console.log('\nLargest differences from PySCF '+ref.pyscf+' (optimiser: '+ref.optimiser+'). Times in Node, one thread.\n'); for(const r of all) console.log(r.map((x,k)=>String(x).padEnd(w[k])).join('  '));
if(!flt) console.log('\nsymmetry numbers: '+(ref.symmetry.length-sfail)+' of '+ref.symmetry.length+' agree with PySCF ('+ref.symmetry.map(s=>s.mol+' '+s.sigma).join(', ')+')');
console.log('\n'+rows.length+' cases, '+(fail+sfail)+' failed, '+((Date.now()-t00)/1000).toFixed(0)+' s'); console.log(fail+sfail?'FAILED':'ALL PASSED'); process.exit(fail+sfail?1:0);
