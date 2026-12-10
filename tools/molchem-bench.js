// Timing of the general molecule engine in mol.js. Run: node tools/molchem-bench.js [--browser] [--quick]
//   default: in Node.   --browser: inside a Web Worker of headless Chromium (needs the playwright package), built from
//   molEngine.toString() exactly as the page builds its worker.
// Prints one line per case: atoms, basis functions, time for the integrals, for the self-consistent field, and in all.
const path=require('path'), fs=require('fs');
const A=1/0.529177210903, Zs={H:1,C:6,N:7,O:8};
const mk=l=>l.map(([s,x,y,z])=>({Z:Zs[s],x:x*A,y:y*A,z:z*A}));
function benzene(){ const a=[]; for(let i=0;i<6;i++){ const t=i*Math.PI/3; a.push(['C',1.397*Math.cos(t),1.397*Math.sin(t),0]); a.push(['H',2.481*Math.cos(t),2.481*Math.sin(t),0]); } return mk(a); }
function alkane(nc){ const a=[], d=1.53, th=111.5*Math.PI/180, dx=d*Math.sin(th/2), dy=d*Math.cos(th/2);   // zig-zag chain, idealised
  for(let i=0;i<nc;i++){ const x=i*dx, y=(i%2?dy:0), s=(i%2?1:-1); a.push(['C',x,y,0]); a.push(['H',x,y+s*0.63,0.89]); a.push(['H',x,y+s*0.63,-0.89]); }
  a.push(['H',-0.89,0.63,0]); const e=nc-1, s=(e%2?1:-1); a.push(['H',e*dx+0.89,(e%2?dy:0)-s*0.63,0]); return mk(a); }
function naphthalene(){ const R=1.40, h=R*Math.sqrt(3)/2, a=[], all=[];
  const ring=cx=>[...Array(6)].map((_,i)=>[cx+R*Math.cos(Math.PI/6+i*Math.PI/3),R*Math.sin(Math.PI/6+i*Math.PI/3)]);
  for(const p of ring(-h).concat(ring(h))) if(!all.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<0.1)) all.push(p);
  for(const p of all) a.push(['C',p[0],p[1],0]);
  for(const p of all){ const nb=all.filter(q=>Math.abs(Math.hypot(q[0]-p[0],q[1]-p[1])-R)<0.1); if(nb.length===2){ const vx=2*p[0]-nb[0][0]-nb[1][0], vy=2*p[1]-nb[0][1]-nb[1][1], l=Math.hypot(vx,vy); a.push(['H',p[0]+1.08*vx/l,p[1]+1.08*vy/l,0]); } }
  return mk(a); }
const MOLS={H2O:mk([['O',0,0,0.1173],['H',0,0.7572,-0.4692],['H',0,-0.7572,-0.4692]]),CH4:mk([['C',0,0,0],['H',0.629,0.629,0.629],['H',-0.629,-0.629,0.629],['H',-0.629,0.629,-0.629],['H',0.629,-0.629,-0.629]]),
  C2H6:alkane(2),C4H10:alkane(4),C6H6:benzene(),C6H14:alkane(6),C10H8:naphthalene(),C10H22:alkane(10)};
const quick=process.argv.includes('--quick');
const PLAN=[]; for(const m of Object.keys(MOLS)) for(const [method,bases] of [['hf',['sto-3g','6-31g','6-31g*','def2-svp']],['b3lyp',['sto-3g','6-31g*']],['pbe',['6-31g']],['mp2',['6-31g']]]) for(const b of bases) PLAN.push([m,method,b]);
function runAll(M,MOLS,PLAN,quick,log){
  for(const [m,method,b] of PLAN){ const at=MOLS[m], n=M.countBasis(at,b), lim=method==='mp2'?M.limits.mp2BasisFunctions:M.limits.basisFunctions;
    if(n>lim||(quick&&n>60)){ if(n>lim) log([m,at.length,method,b,n,'over the limit of '+lim+' basis functions'].join('\t')); continue; }
    const t=Date.now(); let R; try{ R=M.solve(at,{basis:b,method}); }catch(e){ log([m,at.length,method,b,n,'error: '+e.message].join('\t')); continue; }
    log([m,at.length,method,b,n,R.tInt,R.tScf,R.tMp2||0,Date.now()-t,R.iters,R.gridPoints||0,R.conv?'':'NOT CONVERGED'].join('\t')); } }
const head='molecule\tatoms\tmethod\tbasis\tfunctions\tintegrals_ms\tscf_ms\tmp2_ms\ttotal_ms\titerations\tgrid_points';
if(!process.argv.includes('--browser')){ console.log('# Node '+process.version); console.log(head); runAll(require(path.join(__dirname,'..','mol.js'))(),MOLS,PLAN,quick,s=>console.log(s)); }
else (async()=>{ const {chromium}=require('playwright'); const br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}), pg=await br.newPage();
  const src=fs.readFileSync(path.join(__dirname,'..','mol.js'),'utf8').replace(/if\(typeof module[^\n]*\n?$/,'');
  pg.on('console',m=>console.log(m.text()));
  console.log('# Web Worker in '+br.version()); console.log(head);
  await pg.evaluate(async({src,MOLS,PLAN,quick,fn})=>{ const body=src+';const eng=(molEngine.toString(),molEngine());'+fn+';onmessage=e=>{ runAll(eng,e.data.MOLS,e.data.PLAN,e.data.quick,s=>postMessage({line:s})); postMessage({done:1}); };';
    const w=new Worker(URL.createObjectURL(new Blob([body],{type:'text/javascript'})));
    await new Promise((res,rej)=>{ w.onmessage=e=>{ if(e.data.done) res(); else console.log(e.data.line); }; w.onerror=e=>rej(new Error(e.message)); w.postMessage({MOLS,PLAN,quick}); }); },{src,MOLS,PLAN,quick,fn:runAll.toString()});
  await br.close(); })();
