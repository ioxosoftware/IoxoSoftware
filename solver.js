/* Radial self-consistent-field solver for a spherical atom or ion.
   Kohn-Sham LDA (Slater exchange + VWN correlation), non-relativistic, with the Latter tail
   correction so the potential falls off as -(q+1)/r. One-electron systems use the bare nucleus.
   Atomic units (hartree, bohr). Runs in a worker or on the main thread. */
function atomSolver(){
  const N=1300, RMAX=220;
  function grid(Z){ const r0=2e-5/Z, h=Math.log(RMAX/r0)/(N-1), r=new Float64Array(N); for(let i=0;i<N;i++) r[i]=r0*Math.exp(i*h); return {r,h}; }

  /* one bound state of  P'' = [l(l+1)/r^2 + 2(V-E)] P  with n-l-1 nodes; y = P/sqrt(r) on the log grid */
  function eigen(g,V,n,l,E0,y){
    const r=g.r,h=g.h,h12=h*h/12,nodes=n-l-1,ll=(l+0.5)*(l+0.5),f=new Float64Array(N);
    let elw=Infinity; for(let i=0;i<N;i++){ const v=V[i]+ll/(2*r[i]*r[i]); if(v<elw) elw=v; }
    let eup=V[N-1]+ll/(2*r[N-1]*r[N-1]); if(eup<0) eup=0;
    let e=(E0!==undefined&&E0>elw&&E0<eup)?E0:0.5*(elw+eup), ok=false;
    for(let it=0;it<200;it++){
      let icl=-1;
      for(let i=0;i<N;i++){ f[i]=h12*(ll+2*r[i]*r[i]*(V[i]-e)); }
      for(let i=1;i<N;i++){ if(f[i]===0) f[i]=1e-20; if((f[i]>0)!==(f[i-1]>0)) icl=i; }
      if(f[N-1]<0||icl<2||icl>=N-3){   // turning point beyond the grid: energy too high
        eup=e; e=0.5*(elw+eup); if(eup-elw<1e-13) break; continue; }
      for(let i=0;i<N;i++) f[i]=1-f[i];
      // outward
      y[0]=Math.pow(r[0],l+0.5)*(1-g.Z*r[0]/(l+1)); y[1]=Math.pow(r[1],l+0.5)*(1-g.Z*r[1]/(l+1));
      let nc=0;
      for(let i=1;i<icl;i++){ y[i+1]=((12-10*f[i])*y[i]-f[i-1]*y[i-1])/f[i+1]; if(y[i]*y[i+1]<0) nc++; }
      const fac=y[icl];
      if(nc!==nodes){ if(nc>nodes) eup=e; else elw=e; e=0.5*(elw+eup); if(eup-elw<1e-13) break; continue; }
      // inward
      let last=N-1; y[last]=h; y[last-1]=(12-10*f[last])*y[last]/f[last-1];
      for(let i=last-1;i>icl;i--){ y[i-1]=((12-10*f[i])*y[i]-f[i+1]*y[i+1])/f[i-1];
        if(y[i-1]>1e10){ for(let j=i-1;j<=last;j++) y[j]*=1e-10; } }
      const sc=fac/y[icl]; for(let i=icl;i<=last;i++) y[i]*=sc;
      let nrm=0; for(let i=0;i<N;i++) nrm+=y[i]*y[i]*r[i]*r[i]; nrm=Math.sqrt(nrm*h);
      for(let i=0;i<N;i++) y[i]/=nrm;
      const yc=(y[icl-1]*f[icl-1]+y[icl+1]*f[icl+1]+10*f[icl]*y[icl])/12, df=f[icl]*(y[icl]/yc-1);
      const de=0.5*df/h12*yc*yc*h;
      if(de>0) elw=e; else eup=e;
      let en=e+de; if(!(en>elw&&en<eup)) en=0.5*(elw+eup);
      if(Math.abs(en-e)<1e-11*Math.max(1,Math.abs(e))||eup-elw<1e-13){ e=en; ok=true; break; }
      e=en;
    }
    return ok?e:NaN;
  }
  function vxc(n,out){ // returns [vxc, exc] for density n
    if(n<1e-30){ out[0]=0; out[1]=0; return; }
    const rs=Math.pow(3/(4*Math.PI*n),1/3), ex=-0.75*Math.pow(3/Math.PI,1/3)*Math.pow(n,1/3), vx=4/3*ex;
    const A=0.0310907,x0=-0.10498,b=3.72744,c=12.9352,x=Math.sqrt(rs),X=x*x+b*x+c,X0=x0*x0+b*x0+c,Q=Math.sqrt(4*c-b*b);
    const at=Math.atan(Q/(2*x+b));
    const ec=A*(Math.log(x*x/X)+2*b/Q*at-b*x0/X0*(Math.log((x-x0)*(x-x0)/X)+2*(b+2*x0)/Q*at));
    const dd=Q*Q+(2*x+b)*(2*x+b);
    const dec=A*(2/x-(2*x+b)/X-4*b/dd-b*x0/X0*(2/(x-x0)-(2*x+b)/X-4*(2*x0+b)/dd));
    out[0]=vx+ec-x/6*dec; out[1]=ex+ec;
  }
  /* subs: [{n,l,occ}], extra: [{n,l}] unoccupied states solved in the final potential */
  function solve(Z,subs,extra,opt){
    opt=opt||{}; const latter=opt.latter!==false;
    const g=grid(Z); g.Z=Z; const r=g.r,h=g.h;
    const Ne=subs.reduce((a,s)=>a+s.occ,0), q=Z-Ne, one=Ne<=1&&!opt.lda;
    const V=new Float64Array(N), Vn=new Float64Array(N), rho=new Float64Array(N), VH=new Float64Array(N), Vx=new Float64Array(N), ex=new Float64Array(N);
    const orbs=subs.map(s=>({n:s.n,l:s.l,occ:s.occ,E:undefined,y:new Float64Array(N)}));
    for(let i=0;i<N;i++){ const x=r[i]*Math.pow(Z,1/3)/0.8853, sx=Math.sqrt(x);
      const phi=1/(1+0.02747*sx+1.243*x-0.1486*x*sx+0.2302*x*x+0.007298*x*x*sx+0.006944*x*x*x);
      V[i]=one?-Z/r[i]:-((q+1)+(Z-q-1)*phi)/r[i]; }
    let Etot=0, conv=one, iters=0, bad=false, beta=0.35, dprev=Infinity; const tmp=[0,0];
    const maxIt=one?1:200;
    for(let it=0;it<maxIt;it++){
      iters=it+1;
      for(const o of orbs){ o.E=eigen(g,V,o.n,o.l,o.E,o.y); if(isNaN(o.E)){ o.E=eigen(g,V,o.n,o.l,undefined,o.y); if(isNaN(o.E)){ bad=true; } } }
      if(bad||one) break;
      for(let i=0;i<N;i++){ let s=0; for(const o of orbs) s+=o.occ*o.y[i]*o.y[i]; rho[i]=s*r[i]; }   // rho = sum occ P^2
      // Hartree: Q(r)/r + int_r^inf rho/r' dr'
      let Qc=0; const Qa=new Float64Array(N); Qa[0]=rho[0]*r[0]/2;
      for(let i=1;i<N;i++){ Qc+=0.5*h*(rho[i-1]*r[i-1]+rho[i]*r[i]); Qa[i]=Qc+Qa[0]; }
      let T=0; VH[N-1]=Qa[N-1]/r[N-1];
      for(let i=N-2;i>=0;i--){ T+=0.5*h*(rho[i]+rho[i+1]); VH[i]=Qa[i]/r[i]+T; }
      let dmax=0, eH=0, eVx=0, eXc=0, eig=0;
      for(let i=0;i<N;i++){ const dens=rho[i]/(4*Math.PI*r[i]*r[i]); vxc(dens,tmp); Vx[i]=tmp[0]; ex[i]=tmp[1];
        let v=-Z/r[i]+VH[i]+Vx[i]; if(latter){ const tail=-(q+1)/r[i]; if(v>tail) v=tail; }
        Vn[i]=v; const d=Math.abs(v-V[i])*r[i]; if(d>dmax) dmax=d;
        const w=h*r[i]*rho[i]; eH+=0.5*w*VH[i]; eVx+=w*Vx[i]; eXc+=w*ex[i]; }
      for(const o of orbs) eig+=o.occ*o.E;
      // total energy uses the input potential consistently only at convergence
      let eVin=0; for(let i=0;i<N;i++) eVin+=h*r[i]*rho[i]*(V[i]+Z/r[i]);
      Etot=eig-eVin+eH+eXc;
      if(dmax<2e-6){ conv=true; break; }
      if(dmax>dprev) beta=Math.max(0.04,beta*0.55); else beta=Math.min(0.45,beta*1.08); dprev=dmax;
      for(let i=0;i<N;i++) V[i]+=beta*(Vn[i]-V[i]);
    }
    const res={Z,q,Ne,ok:!bad,converged:conv,iters,Etot,r0:r[0],h,N,orbs:[]};
    const pack=(o,virt)=>{ const P=new Float32Array(N); let rm=0,pk=0,ip=0;
      for(let i=0;i<N;i++){ const p2=o.y[i]*o.y[i]*r[i]; P[i]=p2; rm+=p2*r[i]*r[i]; }  // P[i]=P(r)^2 (per bohr)
      for(let i=N-1;i>=0;i--) if(P[i]>pk){ pk=P[i]; ip=i; }
      return {n:o.n,l:o.l,occ:o.occ,E:o.E,rmean:rm*h,rpeak:r[ip],virtual:!!virt,P}; };
    if(!bad){ for(const o of orbs) res.orbs.push(pack(o,false));
      for(const x of (extra||[])){ const o={n:x.n,l:x.l,occ:0,y:new Float64Array(N)}; o.E=eigen(g,V,o.n,o.l,undefined,o.y);
        if(!isNaN(o.E)&&o.E<-1e-4){ const pk=pack(o,true); if(pk.rmean<RMAX*0.4) res.orbs.push(pk); } } }
    return res;
  }
  return {solve,N,RMAX};
}
if(typeof module!=="undefined") module.exports=atomSolver;
