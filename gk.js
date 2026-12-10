/* Pair interaction of two frozen atoms from their computed electron densities (Gordon-Kim electron-gas model,
   R. G. Gordon and Y. S. Kim, J. Chem. Phys. 56, 3122 (1972)): electrostatics of the overlapping charge clouds plus the
   change in Thomas-Fermi kinetic, exchange and correlation energy. Atomic units. It has no covalent or metallic bonding.
   Electrostatics: the potential of each atom is split into a short-range part (zero outside its cloud) and the point-charge
   part q/r. Only the short-range part is integrated numerically; the point-charge terms are added in closed form
   (q_B times the potential of A at B's nucleus), so an ion pair meets q1 q2 / R exactly once the clouds no longer overlap. */
function pairEngine(){
  const PI=Math.PI, CF=0.3*Math.pow(3*PI*PI,2/3);
  function gl(n){ const x=[],w=[]; for(let i=0;i<n;i++){ let z=Math.cos(PI*(i+0.75)/(n+0.5)), pp=1;
      for(let it=0;it<60;it++){ let p1=1,p2=0; for(let j=1;j<=n;j++){ const p3=p2; p2=p1; p1=((2*j-1)*z*p2-(j-1)*p3)/j; } pp=n*(z*p1-p2)/(z*z-1); const dz=p1/pp; z-=dz; if(Math.abs(dz)<1e-15) break; }
      x.push(z); w.push(2/((1-z*z)*pp*pp)); } return {x,w}; }
  const GX=gl(44), GE=gl(30);
  function egas(n){ if(n<1e-12) return 0; const rs=Math.pow(3/(4*PI*n),1/3), ex=-0.75*Math.pow(3/PI,1/3)*Math.pow(n,1/3);
    const A=0.0310907,x0=-0.10498,b=3.72744,c=12.9352,x=Math.sqrt(rs),X=x*x+b*x+c,X0=x0*x0+b*x0+c,Q=Math.sqrt(4*c-b*b),at=Math.atan(Q/(2*x+b));
    const ec=A*(Math.log(x*x/X)+2*b/Q*at-b*x0/X0*(Math.log((x-x0)*(x-x0)/X)+2*(b+2*x0)/Q*at));
    return CF*Math.pow(n,5/3)+n*(ex+ec); }
  /* sp: {Z,N,h,r0,r,tot} with tot = sum occ P^2 per bohr */
  function prep(sp){ if(sp.gk) return sp.gk; const N=sp.N,r=sp.r,h=sp.h, dens=new Float64Array(N), phi=new Float64Array(N), Q=new Float64Array(N);
    let qa=0; for(let i=0;i<N;i++){ dens[i]=sp.tot[i]/(4*PI*r[i]*r[i]); if(i) qa+=0.5*h*(sp.tot[i-1]*r[i-1]+sp.tot[i]*r[i]); else qa=sp.tot[0]*r[0]/2; Q[i]=qa; }
    let t=0; for(let i=N-1;i>=0;i--){ if(i<N-1) t+=0.5*h*(sp.tot[i]+sp.tot[i+1]); phi[i]=(sp.Z-Q[i])/r[i]-t; }
    const q=sp.Z-Q[N-1], phs=new Float64Array(N); for(let i=0;i<N;i++) phs[i]=phi[i]-q/r[i];      // short-range part of the potential: what is left when the point charge q/r is taken out
    return sp.gk={dens,phi,phs,q,lr0:Math.log(sp.r0)}; }
  function at(sp,arr,rr,tail){ const x=(Math.log(rr)-sp.gk.lr0)/sp.h; if(x<=0) return arr[0]; if(x>=sp.N-1) return tail?sp.gk.q/rr:0; const i=x|0, f=x-i; return arr[i]+(arr[i+1]-arr[i])*f; }
  function energy(A,B,R){ const a=R/2, s0=3/R; let sum=0;
    for(let i=0;i<GX.x.length;i++){ const t=GX.x[i], s=s0*(1+t)/(1-t), xi=1+s, jac=2*s0/((1-t)*(1-t))*GX.w[i];
      for(let j=0;j<GE.x.length;j++){ const eta=GE.x[j], rA=a*(xi+eta), rB=a*(xi-eta); if(rA>60&&rB>60) continue;
        const nA=at(A,A.gk.dens,rA), nB=at(B,B.gk.dens,rB);
        const f=egas(nA+nB)-egas(nA)-egas(nB)-nA*at(B,B.gk.phs,rB);
        sum+=f*(xi*xi-eta*eta)*jac*GE.w[j]; } }
    return 2*PI*a*a*a*sum+A.Z*at(B,B.gk.phs,R)+B.gk.q*at(A,A.gk.phi,R,true); }
  const NT=56, RMIN=0.7, RMAX=18, RFADE=15, DL=Math.log(RMAX/RMIN)/(NT-1);
  function table(A,B){ prep(A); prep(B); const E=new Float64Array(NT), F=new Float64Array(NT);
    const qq=A.gk.q*B.gk.q;
    /* Beyond RMAX the callers use the point-charge law q1 q2 / R. What is left of the cloud overlap there is small but not zero
       (two diffuse negative ions: Cl- Cl- is 3.4e-5 hartree below q1 q2 / R at 18 bohr), and a step would break energy conservation.
       So between RFADE and RMAX the difference from q1 q2 / R is faded to zero with a smooth switch (value and slope continuous). */
    for(let k=0;k<NT;k++){ const R=RMIN*Math.exp(k*DL); let e=energy(A,B,R); if(R>RFADE){ const u=Math.min(1,(R-RFADE)/(RMAX-RFADE)), w=1-u*u*u*(10-15*u+6*u*u); e=qq/R+(e-qq/R)*w; } E[k]=e; }
    const eLo=energy(A,B,RMIN*Math.exp(-DL)), eHi=qq/(RMIN*Math.exp(NT*DL)), e=k=>k<0?eLo:k>=NT?eHi:E[k];      // one extra distance beyond each end, so the slope at the first and last table point is centred like the others
    for(let k=0;k<NT;k++) F[k]=-(e(k+1)-e(k-1))/(RMIN*Math.exp((k+1)*DL)-RMIN*Math.exp((k-1)*DL));
    E[NT-1]=qq/RMAX; F[NT-1]=qq/(RMAX*RMAX);      // the table ends exactly on the point-charge law
    return {E,F,qq}; }
  /* energy and radial force at distance R: one cubic per table interval, so the force is exactly the slope of the energy */
  function evalPair(T,R,out){ if(R>=RMAX){ out[0]=T.qq/R; out[1]=T.qq/(R*R); return; }
    const x=Math.max(0,Math.log(R/RMIN)/DL), i=Math.min(NT-2,x|0), r0=RMIN*Math.exp(i*DL), d=r0*(Math.exp(DL)-1), t=Math.min(1,Math.max(0,(R-r0)/d)), t2=t*t, t3=t2*t;
    const e0=T.E[i], e1=T.E[i+1], m0=-T.F[i]*d, m1=-T.F[i+1]*d;
    out[0]=(2*t3-3*t2+1)*e0+(t3-2*t2+t)*m0+(-2*t3+3*t2)*e1+(t3-t2)*m1;
    out[1]=-((6*t2-6*t)*e0+(3*t2-4*t+1)*m0+(-6*t2+6*t)*e1+(3*t2-2*t)*m1)/d; }
  /* one-line summary of a pair: well depth and where, or how strongly it repels */
  function summary(T){ let k0=0; for(let k=0;k<NT;k++) if(T.E[k]<T.E[k0]) k0=k;
    if(T.E[k0]<-1e-6&&k0>0){ const o=[0,0], f=r=>{ evalPair(T,r,o); return o[0]; };      // the minimum of the interpolated curve, not the nearest table point (golden-section search)
      let a=RMIN*Math.exp((k0-1)*DL), b=RMIN*Math.exp(Math.min(NT-1,k0+1)*DL); const g=(Math.sqrt(5)-1)/2; let c=b-g*(b-a), d=a+g*(b-a), fc=f(c), fd=f(d);
      for(let it=0;it<60;it++){ if(fc<fd){ b=d; d=c; fd=fc; c=b-g*(b-a); fc=f(c); } else{ a=c; c=d; fc=fd; d=a+g*(b-a); fd=f(d); } }
      const r=(a+b)/2; return {e:Math.min(f(r),T.E[k0]),r}; }
    const o=[0,0]; evalPair(T,6,o); return {e:o[0],r:6}; }
  return {table,evalPair,prep,summary,RMIN,RMAX,RFADE,NT};
}
if(typeof module!=="undefined") module.exports=pairEngine;
