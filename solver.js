/* Radial self-consistent-field solver for a spherical atom or ion.
   Kohn-Sham LDA (Slater exchange + VWN correlation), non-relativistic, with the Latter tail
   correction so the potential falls off as -(q+1)/r. One-electron systems use the bare nucleus.
   Atomic units (hartree, bohr). Runs in a worker or on the main thread.

   Options added for heavy-atom physics (all off by default; with them off solve() runs the original code
   path and returns the same numbers bit for bit):
     opt.spin      local spin density approximation: one radial equation per spin, shell occupations by
                   Hund's first rule (or given as up/dn on each subshell)
     opt.rel       scalar-relativistic radial equation of Koelling and Harmon (mass-velocity and Darwin
                   terms kept, spin-orbit splitting averaged out), point nucleus
     opt.accurate  the newer integrator and quadrature for the plain non-relativistic restricted atom
     opt.xc        "vwn" (default) or "pw92" correlation
   Published models used, with their sources:
     exchange      Dirac/Slater local exchange; spin scaling of Oliver and Perdew, Phys. Rev. A 20, 397 (1979)
     VWN           S. H. Vosko, L. Wilk, M. Nusair, Can. J. Phys. 58, 1200 (1980): their fit to the Ceperley-Alder
                   electron gas with their spin interpolation (the functional libxc calls lda_c_vwn, "VWN5")
     PW92          J. P. Perdew, Y. Wang, Phys. Rev. B 45, 13244 (1992)
     scalar rel.   D. D. Koelling, B. N. Harmon, J. Phys. C: Solid State Phys. 10, 3107 (1977)
     Latter tail   R. Latter, Phys. Rev. 99, 510 (1955)
     c             1/alpha = 137.035999084 (CODATA 2018)
   Checked against libxc (functionals), PySCF and GPAW (atoms): tests/atomphys-accuracy.js. */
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
  function solve0(Z,subs,extra,opt){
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
  /* ====================================================================================================
     Second engine: spin polarisation, the scalar-relativistic equation, negative ions without the Latter
     tail. Same grid and the same result shape as solve0 above.
     ==================================================================================================== */
  const CLIGHT=137.035999084;   // 1/alpha, CODATA 2018
  /* ground configurations: Madelung filling order with the measured exceptions (same table as the page) */
  const LET2="spdf";
  const MADELUNG2=[[1,0],[2,0],[2,1],[3,0],[3,1],[4,0],[3,2],[4,1],[5,0],[4,2],[5,1],[6,0],[4,3],[5,2],[6,1],[7,0],[5,3],[6,2],[7,1]];
  const EXC2={24:{"3d":5,"4s":1},29:{"3d":10,"4s":1},41:{"4d":4,"5s":1},42:{"4d":5,"5s":1},44:{"4d":7,"5s":1},45:{"4d":8,"5s":1},46:{"4d":10,"5s":0},47:{"4d":10,"5s":1},57:{"4f":0,"5d":1},58:{"4f":1,"5d":1},64:{"4f":7,"5d":1},78:{"5d":9,"6s":1},79:{"5d":10,"6s":1},89:{"5f":0,"6d":1},90:{"5f":0,"6d":2},91:{"5f":2,"6d":1},92:{"5f":3,"6d":1},93:{"5f":4,"6d":1},96:{"5f":7,"6d":1},103:{"6d":0,"7p":1}};
  const NOBLE2=[86,54,36,18,10,2];   // noble-gas cores, largest first
  function groundConfig(Z,q){
    q=q||0; const fill=Ne=>{ const c={}; let left=Ne; for(const [n,l] of MADELUNG2){ if(left<=0) break; const k=Math.min(left,2*(2*l+1)); c[n+LET2[l]]=k; left-=k; } if(EXC2[Ne]) Object.assign(c,EXC2[Ne]); return c; };
    let c;
    if(q<=0) c=fill(Z-q);
    else{ c=fill(Z);   // a positive ion loses its valence electrons first (highest n, then highest l: ns, (n-1)d, (n-2)f), and only then the noble-gas core
      const core=fill(NOBLE2.find(g=>g<Z)||0);
      for(let i=0;i<q;i++){ let best=null; for(const k in c){ if(c[k]<=0) continue; const n=+k[0], l=LET2.indexOf(k[1]), v=c[k]>(core[k]||0)?1:0; if(!best||v>best.v||(v===best.v&&(n>best.n||(n===best.n&&l>best.l)))) best={k,n,l,v}; } if(best) c[best.k]--; } }
    const out=[]; for(const k in c) if(c[k]>0) out.push({n:+k[0],l:LET2.indexOf(k[1]),occ:c[k]});
    return out.sort((a,b)=>a.n-b.n||a.l-b.l);
  }
  /* the +1 ions to try when looking for the lowest one: the groundConfig cation, one electron taken from each occupied valence
     subshell of the atom (outside its noble-gas core), and the groundConfig cation with one electron moved between the outer s
     shell and the d shell below it. The page shows the one of lowest total energy in the treatment in use (tools/atom-modes-table.js). */
  function cationCandidates(Z){
    const kk=x=>x.n+LET2[x.l], n0=groundConfig(Z,0), c0=groundConfig(Z,1), core={}, ng=NOBLE2.find(g=>g<Z); if(ng) groundConfig(ng,0).forEach(x=>core[kk(x)]=x.occ);
    const out=[], seen={}, add=c=>{ c=c.filter(x=>x.occ>0).sort((a,b)=>a.n-b.n||a.l-b.l); const key=c.map(x=>kk(x)+x.occ).join(" "); if(!seen[key]){ seen[key]=1; out.push(c); } };
    add(c0.map(x=>({...x})));
    for(const v of n0) if(v.occ>(core[kk(v)]||0)){ const c=n0.map(x=>({...x})); c.find(x=>x.n===v.n&&x.l===v.l).occ--; add(c); }
    if(Z>20){ const nmax=Math.max(...n0.map(x=>x.n)), get=(c,n,l)=>{ let x=c.find(y=>y.n===n&&y.l===l); if(!x){ x={n,l,occ:0}; c.push(x); } return x; };
      for(const dir of [1,-1]){ const c=c0.map(x=>({...x})), s=get(c,nmax,0), d=get(c,nmax-1,2); if(dir>0&&s.occ>0&&d.occ<10){ s.occ--; d.occ++; add(c); } if(dir<0&&d.occ>0&&s.occ<2){ d.occ--; s.occ++; add(c); } } }
    return out; }   // out[0] is the groundConfig cation
  /* Hund's first rule within each subshell: as many parallel spins as the subshell allows */
  function hund(subs){ return subs.map(s=>{ const cap=2*s.l+1; let up=s.up, dn=s.dn;
    if(up===undefined||dn===undefined){ up=Math.min(s.occ,cap); dn=s.occ-up; } return {n:s.n,l:s.l,occ:up+dn,up,dn}; }); }

  /* ---- exchange and correlation for spin densities nu, nd: out = [v_up, v_down, energy per electron] ---- */
  const FZ0=1/(Math.pow(2,4/3)-2), FPP0=4/(9*(Math.pow(2,1/3)-1)), CX=0.75*Math.pow(3/Math.PI,1/3);
  const gP=[0,0], gF=[0,0], gA=[0,0];
  /* VWN fit G(x) and dG/dx, x = sqrt(rs); constants of Vosko, Wilk and Nusair 1980 (Ceperley-Alder fit), in hartree;
     each of the three sets is checked against libxc in tests/atomphys-accuracy.js */
  function vwnG(x,A,x0,b,c,o){ const X=x*x+b*x+c, X0=x0*x0+b*x0+c, Q=Math.sqrt(4*c-b*b), at=Math.atan(Q/(2*x+b)), dd=Q*Q+(2*x+b)*(2*x+b);
    o[0]=A*(Math.log(x*x/X)+2*b/Q*at-b*x0/X0*(Math.log((x-x0)*(x-x0)/X)+2*(b+2*x0)/Q*at));
    o[1]=A*(2/x-(2*x+b)/X-4*b/dd-b*x0/X0*(2/(x-x0)-(2*x+b)/X-4*(2*x0+b)/dd)); }
  /* PW92 fit G(rs) and dG/dx; constants of Perdew and Wang 1992, as published (libxc's lda_c_pw; checked in the same test) */
  function pwG(x,A,a1,b1,b2,b3,b4,o){ const Q0=-2*A*(1+a1*x*x), Q1=2*A*x*(b1+x*(b2+x*(b3+x*b4))), G=Q0*Math.log(1+1/Q1);
    const dQ1=A*(b1/x+2*b2+x*(3*b3+4*b4*x)); o[0]=G; o[1]=2*x*(-2*A*a1*G/Q0-Q0*dQ1/(Q1*(Q1+1))); }
  function xcSpin(nu,nd,out,pw){
    const n=nu+nd; if(!(n>1e-30)){ out[0]=0; out[1]=0; out[2]=0; return; }
    let z=(nu-nd)/n; if(z>1) z=1; else if(z<-1) z=-1;
    const zp=Math.cbrt(1+z), zm=Math.cbrt(1-z), s43=(1+z)*zp+(1-z)*zm;
    const ex=-CX*Math.cbrt(n)*0.5*s43, vxu=-Math.cbrt(6*nu/Math.PI), vxd=-Math.cbrt(6*nd/Math.PI);
    const x=Math.sqrt(Math.cbrt(3/(4*Math.PI*n)));
    if(pw){ pwG(x,0.031091,0.21370,7.5957,3.5876,1.6382,0.49294,gP); pwG(x,0.015545,0.20548,14.1189,6.1977,3.3662,0.62517,gF);
      pwG(x,0.016887,0.11125,10.357,3.6231,0.88026,0.49671,gA); gA[0]=-gA[0]; gA[1]=-gA[1]; }
    else{ vwnG(x,0.0310907,-0.10498,3.72744,12.9352,gP); vwnG(x,0.01554535,-0.325,7.06042,18.0578,gF);
      vwnG(x,-1/(6*Math.PI*Math.PI),-0.0047584,1.13107,13.0045,gA); }
    const f=FZ0*(s43-2), f1=FZ0*4/3*(zp-zm), z3=z*z*z, z4=z3*z, aI=gA[0]/FPP0, dF=gF[0]-gP[0];
    const ec=gP[0]+aI*f*(1-z4)+dF*f*z4;
    const dx=gP[1]*(1-f*z4)+gF[1]*f*z4+gA[1]/FPP0*f*(1-z4);
    const dz=4*z3*f*(dF-aI)+f1*(z4*dF+(1-z4)*aI), base=ec-x/6*dx;
    out[0]=vxu+base+(1-z)*dz; out[1]=vxd+base-(1+z)*dz; out[2]=ex+ec;
  }

  /* ---- one bound state of the radial equation written as two first-order equations for P = r*R and Q:
            P' = 2 M Q + P/r,      Q' = -Q/r + [ l(l+1)/(2 M r^2) + V - E ] P,      M = 1 + (E - V)/(2 c^2)
          (Koelling and Harmon 1977; with M = 1 this is the Schroedinger equation). ic2 = 1/c^2, or 0.
          Integrated on the logarithmic grid with implicit Adams-Moulton steps up to sixth order, outwards
          from the nucleus and inwards from where the tail has died away, matched at the outer turning point.
          The large component P is normalised to one electron. If the potential ends in a repulsive tail (a
          negative ion without the Latter correction) a level above zero is accepted only while it is firmly held
          behind that barrier; its wave is taken to vanish beyond the barrier.  Returns E, or NaN; sets g.pin
          when the search ended at the edge of its bracket without finding a state. ---- */
  const AMW=[[1/2,1/2],[5/12,8/12,-1/12],[9/24,19/24,-5/24,1/24],[251/720,646/720,-264/720,106/720,-19/720],[475/1440,1427/1440,-798/1440,482/1440,-173/1440,27/1440]];
  const sFP=new Float64Array(N), sFQ=new Float64Array(N), sA12=new Float64Array(N), sA21=new Float64Array(N);
  function eigenPQ(g,V,n,l,E0,P,Q,ic2){
    const r=g.r,h=g.h,Z=g.Z,nodes=n-l-1,L=l*(l+1),hc=0.5*ic2;
    const gam=ic2>0?Math.sqrt(L+1-Z*Z*ic2):l+1;
    let elw=(ic2>0?(Math.sqrt(1-Z*Z*ic2)-1)/ic2:-0.5*Z*Z)*1.2-5, eup=0;
    if(V[N-1]>0){ for(let i=0;i<N;i++){ if(r[i]<0.5) continue; const v=V[i]+L/(2*r[i]*r[i]); if(v>eup) eup=v; } }
    let e=(E0!==undefined&&E0>elw&&E0<eup)?E0:0.5*(elw+eup), ok=false, have=false, iinf=N-1;
    const tol=x=>1e-13*Math.max(1,Math.abs(x));
    for(let it=0;it<300;it++){
      // classify the grid for this energy, from the outside in
      for(let i=0;i<N;i++){ const M=1+hc*(e-V[i]); sA12[i]=2*M*r[i]; sA21[i]=L/(2*M*r[i])+r[i]*(V[i]-e); }
      let i=N-1, cont=false; while(i>=0&&sA21[i]<0){ i--; cont=true; }
      let iend=i, high=false, low=false;
      if(i<0) high=true;
      else{ while(i>=0&&sA21[i]>=0) i--; if(i<2){ if(cont) high=true; else low=true; } }
      const icl=i+1;
      if(!high&&!low&&icl>=N-6) high=true;
      if(!high&&!low&&cont){ let S=0; for(let j=icl;j<=iend;j++) S+=Math.sqrt(Math.max(0,sA12[j]*sA21[j]))*h;
        if(S<12) high=true; else if(iend<g.wall) g.wall=iend; }   // a level counts as held only behind a barrier with a WKB exponent of at least 12 (escape chance per attempt below 4e-11)
      if(high||low){ if(high) eup=e; else elw=e; e=0.5*(elw+eup); if(eup-elw<tol(e)){ if(have){ g.pin=true; ok=true; } break; } continue; }
      // where the tail has died away: WKB exponent of 45 beyond the turning point
      { let S=0; iinf=iend; for(let j=icl;j<=iend;j++){ S+=Math.sqrt(Math.max(0,sA12[j]*sA21[j]))*h; if(S>45){ iinf=j; break; } } if(iinf<icl+5) iinf=Math.min(iend,icl+5); }
      // outwards
      { const M0=sA12[0]/(2*r[0]); let dl=gam/r[0];
        const a1=ic2>0?2*((gam-1)/(Z*ic2)-Z)/(1+2*gam):-Z/(l+1); if(Math.abs(a1*r[0])<0.05) dl+=a1/(1+a1*r[0]);
        P[0]=1; Q[0]=(dl-1/r[0])/(2*M0); }
      sFP[0]=P[0]+sA12[0]*Q[0]; sFQ[0]=sA21[0]*P[0]-Q[0];
      let nc=0;
      for(let j=0;j<icl;j++){ const w=AMW[j<4?j:4], k=h*w[0]; let bP=P[j], bQ=Q[j];
        for(let m=1;m<w.length;m++){ bP+=h*w[m]*sFP[j-m+1]; bQ+=h*w[m]*sFQ[j-m+1]; }
        const a12=sA12[j+1], a21=sA21[j+1], det=1-k*k*(1+a12*a21), p=(bP*(1+k)+k*a12*bQ)/det, q=((1-k)*bQ+k*a21*bP)/det;
        P[j+1]=p; Q[j+1]=q; sFP[j+1]=p+a12*q; sFQ[j+1]=a21*p-q; if(p*P[j]<0) nc++; }
      if(nc!==nodes){ have=false; if(nc>nodes) eup=e; else elw=e; e=0.5*(elw+eup); if(eup-elw<tol(e)) break; continue; }
      const pOut=P[icl], qOut=Q[icl];
      // inwards
      for(let j=iinf+1;j<N;j++){ P[j]=0; Q[j]=0; }
      { const kap=Math.sqrt(Math.max(0,sA12[iinf]*sA21[iinf]))/r[iinf]; P[iinf]=1; Q[iinf]=-(kap+1/r[iinf])*r[iinf]/sA12[iinf]; }
      sFP[iinf]=P[iinf]+sA12[iinf]*Q[iinf]; sFQ[iinf]=sA21[iinf]*P[iinf]-Q[iinf];
      for(let j=iinf;j>icl;j--){ const st=iinf-j, w=AMW[st<4?st:4], k=-h*w[0]; let bP=P[j], bQ=Q[j];
        for(let m=1;m<w.length;m++){ bP-=h*w[m]*sFP[j+m-1]; bQ-=h*w[m]*sFQ[j+m-1]; }
        const a12=sA12[j-1], a21=sA21[j-1], det=1-k*k*(1+a12*a21), p=(bP*(1+k)+k*a12*bQ)/det, q=((1-k)*bQ+k*a21*bP)/det;
        P[j-1]=p; Q[j-1]=q; sFP[j-1]=p+a12*q; sFQ[j-1]=a21*p-q;
        if(Math.abs(p)>1e200){ for(let m=j-1;m<=iinf;m++){ P[m]*=1e-200; Q[m]*=1e-200; sFP[m]*=1e-200; sFQ[m]*=1e-200; } } }
      const sc=pOut/P[icl], qIn=Q[icl]*sc; for(let j=icl;j<=iinf;j++){ P[j]*=sc; Q[j]*=sc; }
      // norm of the large component, and the weight that turns the mismatch in Q into an energy step
      let nrm=P[0]*P[0]*r[0]/(2*gam+1)/h, wt=0;
      for(let j=0;j<=iinf;j++){ const p2=P[j]*P[j]*r[j]; nrm+=p2; if(ic2>0){ const M=sA12[j]/(2*r[j]); wt+=p2*L*ic2/(4*M*M*r[j]*r[j])+Q[j]*Q[j]*r[j]*ic2; } }
      const de=pOut*(qOut-qIn)/((nrm+wt)*h);
      Q[icl]=qOut; have=true; { const s=1/Math.sqrt(nrm*h); for(let j=0;j<=iinf;j++){ P[j]*=s; Q[j]*=s; } }
      if(de>0) elw=e; else eup=e;
      let en=e+de; if(!(en>elw&&en<eup)) en=0.5*(elw+eup);
      const done=Math.abs(de)<1e-11*Math.max(1,Math.abs(e));
      if(!done&&eup-elw<tol(e)&&Math.abs(de)>1e-7*Math.max(1,Math.abs(e))) g.pin=true;   // bracket closed on a level that does not match: not a state of this potential
      if(done){ e+=de; ok=true; break; }
      if(eup-elw<tol(e)){ e=en; ok=true; break; }
      e=en;
    }
    return ok?e:NaN;
  }

  /* running integrals on the log grid, fourth order: out[i] = out[0] + int_{x0}^{xi} f dx */
  function cumint(f,h,out,first){ out[0]=first; out[1]=first+h/12*(5*f[0]+8*f[1]-f[2]);
    for(let i=1;i<N-2;i++) out[i+1]=out[i]+h/24*(13*(f[i]+f[i+1])-f[i-1]-f[i+2]);
    out[N-1]=out[N-2]+h/12*(5*f[N-1]+8*f[N-2]-f[N-3]); }

  function solve2(Z,subs,extra,opt){
    const latter=opt.latter!==false, spin=!!opt.spin, rel=!!opt.rel&&opt.rel!=="none", pw=opt.xc==="pw92";
    const c=opt.c>0?opt.c:CLIGHT, ic2=rel?1/(c*c):0, tolV=opt.tol>0?opt.tol:2e-6;
    const g=grid(Z); g.Z=Z; const r=g.r,h=g.h;
    const sh=hund(subs), Ne=sh.reduce((a,s)=>a+s.occ,0), q=Z-Ne, one=Ne<=1&&!opt.lda;
    const mag=spin?sh.reduce((a,s)=>a+s.up-s.dn,0):0;
    const ns=spin&&sh.some(s=>s.up!==s.dn)?2:1;          // a spin calculation of a fully paired atom needs one channel
    // without the Latter tail a negative ion's potential ends in a repulsive tail: eigenPQ then handles the barrier
    const useN=!rel&&!(q<0&&!latter);                      // plain Numerov where it applies
    const V=[], Vn=[], rhoS=[], orbs=[];
    for(let s=0;s<ns;s++){ V.push(new Float64Array(N)); Vn.push(new Float64Array(N)); rhoS.push(new Float64Array(N)); }
    for(let s=0;s<ns;s++) for(const x of sh){ const occ=ns===2?(s?x.dn:x.up):x.occ; if(occ>0) orbs.push({n:x.n,l:x.l,s,occ,E:undefined,P:new Float64Array(N),Q:useN?null:new Float64Array(N)}); }
    const rho=new Float64Array(N), VH=new Float64Array(N), Qa=new Float64Array(N), Ta=new Float64Array(N), fq=new Float64Array(N), tmpY=useN?new Float64Array(N):null;
    for(let i=0;i<N;i++){ const x=r[i]*Math.pow(Z,1/3)/0.8853, sx=Math.sqrt(x);
      const phi=1/(1+0.02747*sx+1.243*x-0.1486*x*sx+0.2302*x*x+0.007298*x*x*sx+0.006944*x*x*x);
      const qg=q<0?0:q, v=one?-Z/r[i]:-((qg+1)+(Z-qg-1)*phi)/r[i]; for(let s=0;s<ns;s++) V[s][i]=v; }   // a negative ion starts from the neutral-like guess
    const state=(o,Vs,E0)=>{   // solve one level in potential Vs; leaves P(r) in o.P
      if(useN){ const e=eigen(g,Vs,o.n,o.l,E0,tmpY); if(!isNaN(e)) for(let i=0;i<N;i++) o.P[i]=tmpY[i]*Math.sqrt(r[i]);
        // the Numerov routine hands back the top of its bracket when no bound level exists; that is not a state
        const top=Vs[N-1]+(o.l+0.5)*(o.l+0.5)/(2*r[N-1]*r[N-1]); if(e>=(top>0?top:0)-1e-9||e>-1e-4) g.pin=true; return e; }
      const e=eigenPQ(g,Vs,o.n,o.l,E0,o.P,o.Q,ic2); if(e>-1e-4&&!(Vs[N-1]>0)) g.pin=true; return e; };   // within 0.003 eV of zero: not bound
    let Etot=0, conv=one, iters=0, bad=false, beta=0.35, dprev=Infinity, eH=0, eXc=0, eEn=0; const out=[0,0,0];
    const maxIt=one?1:300;
    /* A negative ion without the Latter tail is started from its tail-corrected solution and the tail is then released,
       so "the outer level is not held" is a statement about the final potential and not about the starting guess. */
    let lat=latter||q<0, unbound=false, pins=0, pinsAll=0;
    for(let it=0;it<maxIt;it++){
      iters=it+1; g.wall=N; g.pin=false;
      for(const o of orbs){ let e=state(o,V[o.s],o.E); if(isNaN(e)) e=state(o,V[o.s],undefined); o.E=e; if(isNaN(e)){ bad=true; if(q<0) unbound=true; break; } }
      if(g.pin){ pinsAll++; if(++pins>25||pinsAll>20||one) bad=unbound=true; } else pins=0;   // a level may sit at the top of its bracket while the potential settles, but not for good
      if(bad||one) break;
      for(let s=0;s<ns;s++) rhoS[s].fill(0);
      for(const o of orbs){ const a=rhoS[o.s], P=o.P, f=o.occ; for(let i=0;i<N;i++) a[i]+=f*P[i]*P[i]; }
      for(let i=0;i<N;i++){ rho[i]=ns===2?rhoS[0][i]+rhoS[1][i]:rhoS[0][i]; fq[i]=rho[i]*r[i]; }
      // Hartree: Q(r)/r + int_r^inf rho/r' dr'
      const pw0=Math.max(0.5,Math.log(rho[1]/rho[0])/h);
      cumint(fq,h,Qa,rho[0]*r[0]/(pw0+1)); cumint(rho,h,Ta,0);
      for(let i=0;i<N;i++) VH[i]=Qa[i]/r[i]+(Ta[N-1]-Ta[i]);
      let dmax=0, eVin=0, eig=0; eH=0; eXc=0; eEn=-Z*rho[0]/pw0;
      // (behind a barrier the far tail of a held level depends on where it is cut off: the last 1e-4 of an electron per unit of ln r is left out of the convergence test)
      for(let i=0;i<N;i++){ const k=1/(4*Math.PI*r[i]*r[i]), w=h*r[i];
        if(ns===2) xcSpin(rhoS[0][i]*k,rhoS[1][i]*k,out,pw); else xcSpin(0.5*rho[i]*k,0.5*rho[i]*k,out,pw);
        for(let s=0;s<ns;s++){ let v=-Z/r[i]+VH[i]+out[s]; if(lat){ const tail=-(q+1)/r[i]; if(v>tail) v=tail; }
          Vn[s][i]=v; const d=Math.abs(v-V[s][i])*r[i]; if(d>dmax&&(g.wall===N||fq[i]>1e-4)) dmax=d; eVin+=w*rhoS[s][i]*(V[s][i]+Z/r[i]); }
        eH+=0.5*w*rho[i]*VH[i]; eXc+=w*rho[i]*out[2]; eEn-=h*Z*rho[i]; }
      for(const o of orbs) eig+=o.occ*o.E;
      Etot=eig-eVin+eH+eXc;
      if(dmax<tolV&&!g.pin){ if(lat===latter){ conv=true; break; } lat=latter; beta=0.2; dprev=Infinity; continue; }
      if(dmax>dprev) beta=Math.max(0.04,beta*0.55); else beta=Math.min(0.45,beta*1.08); dprev=dmax;
      for(let s=0;s<ns;s++){ const a=V[s], b=Vn[s]; for(let i=0;i<N;i++) a[i]+=beta*(b[i]-a[i]); }
    }
    const res={Z,q,Ne,ok:!bad,converged:conv,iters,Etot,r0:r[0],h,N,orbs:[],spin,rel:rel?"koelling-harmon":"none",xc:pw?"pw92":"vwn",unpaired:mag,
      parts:one?null:{kinetic:Etot-eEn-eH-eXc,nuclear:eEn,hartree:eH,xc:eXc}};
    if(opt.keepV&&!bad) res.V=spin?[V[0].slice(),(ns===2?V[1]:V[0]).slice()]:[V[0].slice()];   // the self-consistent potential(s) on the grid, hartree
    if(unbound) res.unbound=true;   // an occupied level is not bound in this model (typically the extra electron of a negative ion)
    const pack=(o,virt)=>{ const P=new Float32Array(N); let rm=0,pk=0,ip=0;
      for(let i=0;i<N;i++){ const p2=o.P[i]*o.P[i]; P[i]=p2; rm+=p2*r[i]*r[i]; }  // P[i]=P(r)^2 (per bohr)
      for(let i=N-1;i>=0;i--) if(P[i]>pk){ pk=P[i]; ip=i; }
      const u={n:o.n,l:o.l,occ:o.occ,E:o.E,rmean:rm*h,rpeak:r[ip],virtual:!!virt,P}; if(spin) u.s=o.s; return u; };
    if(!bad){
      if(one){ Etot=0; for(const o of orbs) Etot+=o.occ*o.E; res.Etot=Etot; }
      const done=orbs.map(o=>pack(o,false));
      // unoccupied levels in the final potential: the asked-for extras, and in a spin calculation the empty partner of a half-filled shell
      const want=[]; for(let s=0;s<ns;s++){ for(const x of sh){ const occ=ns===2?(s?x.dn:x.up):x.occ; if(!(occ>0)) want.push({n:x.n,l:x.l,s,partner:true}); }
        for(const x of (extra||[])) want.push({n:x.n,l:x.l,s}); }
      for(const x of want){ const o={n:x.n,l:x.l,s:x.s,occ:0,P:new Float64Array(N),Q:useN?null:new Float64Array(N)}; g.pin=false; o.E=state(o,V[x.s],undefined);
        if(!isNaN(o.E)&&!g.pin&&o.E<-1e-4){ const pk=pack(o,true); if(pk.rmean<RMAX*0.4){ if(x.partner) pk.partner=true; done.push(pk); } } }
      if(spin&&ns===1){ const n0=done.length; for(let i=0;i<n0;i++){ const a=done[i]; if(!a.virtual) a.occ=a.occ/2; done.push(Object.assign({},a,{s:1,P:a.P.slice()})); } }   // own copy, so every P can be transferred out of a worker
      res.orbs=done;
      // one entry per subshell with the two spins put together: the shape the restricted solver returns
      const map={}, shells=[];
      for(const o of done){ const k=o.n+"_"+o.l; let m=map[k]; if(!m){ m=map[k]={n:o.n,l:o.l,occ:0,up:0,dn:0,E:0,Eup:NaN,Edn:NaN,rmean:0,rpeak:0,virtual:true,P:new Float32Array(N),_w:0,_o:[]}; shells.push(m); }
        m._o.push(o); if(!o.virtual) m.virtual=false; if(spin){ if(o.s) { m.dn=o.occ; m.Edn=o.E; } else { m.up=o.occ; m.Eup=o.E; } } else { m.up=m.dn=o.occ/2; m.Eup=m.Edn=o.E; } }
      for(const m of shells){ m.occ=m.up+m.dn; let W=0; for(const o of m._o){ const w=m.occ>0?o.occ:1; if(!(w>0)) continue; W+=w; m.E+=w*o.E; m.rmean+=w*o.rmean; for(let i=0;i<N;i++) m.P[i]+=w*o.P[i]; }
        m.E/=W; m.rmean/=W; let pk=0,ip=0; for(let i=0;i<N;i++){ m.P[i]/=W; } for(let i=N-1;i>=0;i--) if(m.P[i]>pk){ pk=m.P[i]; ip=i; } m.rpeak=r[ip]; delete m._w; delete m._o; }
      res.shells=shells;
    }
    return res;
  }
  /* The original solver is used unless one of the new options is asked for. A negative ion without the Latter
     tail also goes to the second engine: the original bracket stopped at the top of the grid there and
     returned a level that was not a solution (F- came out 29 eV below F). */
  function solve(Z,subs,extra,opt){
    if(opt){ let Ne=0; for(const s of subs) Ne+=s.occ;
      if(opt.spin||(opt.rel&&opt.rel!=="none")||opt.accurate||opt.xc==="pw92"||(opt.latter===false&&Z-Ne<0&&(Ne>1||opt.lda))) return solve2(Z,subs,extra,opt); }
    return solve0(Z,subs,extra,opt);
  }
  /* one level of a given potential V (an array on this solver's grid for nuclear charge Z, hartree): its energy, or NaN.
     opt.rel as in solve(). For tests and for drawing a level in a potential that was kept with opt.keepV. */
  function levelIn(Z,V,n,l,opt){ opt=opt||{}; const g=grid(Z); g.Z=Z; g.wall=N; g.pin=false; const rel=!!opt.rel&&opt.rel!=="none", c=opt.c>0?opt.c:CLIGHT;
    const e=eigenPQ(g,V,n,l,undefined,new Float64Array(N),new Float64Array(N),rel?1/(c*c):0); return g.pin?NaN:e; }
  /* point values of the functionals, for tests: {vUp, vDown, exc} in hartree for spin densities in electrons per bohr^3 */
  function xcPoint(nu,nd,xc){ const o=[0,0,0]; xcSpin(nu,nd,o,xc==="pw92"); return {vUp:o[0],vDown:o[1],exc:o[2]}; }
  return {solve,N,RMAX,groundConfig,cationCandidates,xcPoint,levelIn,C:CLIGHT};
}
if(typeof module!=="undefined") module.exports=atomSolver;
