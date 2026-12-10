// A frozen atom or ion in the shape gk.js expects, built the way the page builds it (species() in src/page.html):
// radial density "tot" = sum over occupied subshells of occupation times P(r)^2, stored as 32-bit floats on the solver's
// logarithmic grid. Used by the Gordon-Kim checks and by tools/validation-ref-gk.py, so both see the same densities.
// opt is passed to the radial solver (undefined = the original paired, non-relativistic treatment with the Latter tail).
const path=require('path');
module.exports=function(S){
  return function species(Z,q,opt){
    const res=opt?S.solve(Z,S.groundConfig(Z,q),[],opt):S.solve(Z,S.groundConfig(Z,q),[]);
    if(!res||!res.ok||!res.converged) throw new Error('atom Z='+Z+' q='+q+' did not converge');
    const N=res.N, h=res.h, r=new Float64Array(N); for(let i=0;i<N;i++) r[i]=res.r0*Math.exp(i*h);
    const tot=new Float32Array(N); for(const o of (res.shells||res.orbs)) if(!o.virtual) for(let i=0;i<N;i++) tot[i]+=o.occ*o.P[i];
    return {Z,q,N,h,r0:res.r0,r,tot,Etot:res.Etot};
  };
};
if(require.main===module){   // node tests/validation/species.js '[[2,0],[11,1]]'  ->  JSON on stdout (for the Python generator)
  const S=require(path.join(__dirname,'..','..','solver.js'))(), sp=module.exports(S), list=JSON.parse(process.argv[2]);
  process.stdout.write(JSON.stringify(list.map(([Z,q])=>{ const s=sp(Z,q); return {Z,q,N:s.N,h:s.h,r0:s.r0,tot:Array.from(s.tot)}; })));
}
