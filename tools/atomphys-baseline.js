#!/usr/bin/env node
/* Fingerprint of the original radial solver, so tests/atomphys-accuracy.js can prove the default path still
   returns the same numbers bit for bit.

     git show <commit>:solver.js > /tmp/solver.orig.js
     node tools/atomphys-baseline.js /tmp/solver.orig.js        # writes tests/atomphys-baseline.json

   The stored file was made from solver.js at the commit named in its "from" field (the last commit before the
   spin and relativity options were added). Numbers are written with 17 significant digits, which round-trips
   a double exactly. */
const path=require('path'), fs=require('fs');
const src=process.argv[2]; if(!src){ console.error('usage: node tools/atomphys-baseline.js <original solver.js> [commit]'); process.exit(2); }
const O=require(path.resolve(src))(), cf=require(path.join(__dirname,'..','solver.js'))().groundConfig;
const fp=module.exports=function(S,Z,q,opt){ const r=S.solve(Z,cf(Z,q),[{n:7,l:0},{n:5,l:3}],opt); let sum=0;
  for(const o of r.orbs) for(let k=0;k<o.P.length;k++) sum+=o.P[k]*(k+1);
  return [r.Etot,r.iters,r.converged?1:0,sum].concat(r.orbs.map(o=>o.E),r.orbs.map(o=>o.rmean)); };
if(require.main===module){
  const out={from:process.argv[3]||'unknown',about:'solver.js before the heavy-atom options: [Etot, iterations, converged, checksum of all orbital densities, orbital energies..., mean radii...] per case',cases:{}};
  for(let Z=1;Z<=118;Z++) for(const q of [-1,0,1]){ if(Z-q<1) continue;
    out.cases[Z+'_'+q+'_default']=fp(O,Z,q,undefined);
    if(q>=0) out.cases[Z+'_'+q+'_pure']=fp(O,Z,q,{latter:false,lda:true}); }
  fs.writeFileSync(path.join(__dirname,'..','tests','atomphys-baseline.json'),JSON.stringify(out,(k,v)=>typeof v==='number'&&!Number.isInteger(v)?Number(v.toPrecision(17)):v));
  console.log(Object.keys(out.cases).length,'cases written');
}
