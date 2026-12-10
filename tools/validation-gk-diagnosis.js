#!/usr/bin/env node
/* Diagnosis of defect GK-1 of VALIDATION.md (gk.js: pair energies that involve an ion are wrong at large separation).

     node tools/validation-gk-diagnosis.js

   Counts the electrons of one atom with the quadrature gk.js uses for its pair integral: the same 44 x 30 Gauss-Legendre
   nodes in prolate spheroidal coordinates, the same mapping and the same linear interpolation of the density, copied from
   gk.js as it stood when the defect was recorded. The count should be the number of electrons at every separation R. It
   is not: the surplus grows with R, and in the pair energy it is multiplied by the Coulomb potential q/R of the other
   atom when that atom is an ion. Nothing here is a reference value; the exact count is the number of electrons. */
const path=require('path'), S=require(path.join(__dirname,'..','solver.js'))(), sp=require(path.join(__dirname,'..','tests','validation','species.js'))(S), PI=Math.PI;
function gl(n){ const x=[],w=[]; for(let i=0;i<n;i++){ let z=Math.cos(PI*(i+0.75)/(n+0.5)), pp=1; for(let it=0;it<60;it++){ let p1=1,p2=0; for(let j=1;j<=n;j++){ const p3=p2; p2=p1; p1=((2*j-1)*z*p2-(j-1)*p3)/j; } pp=n*(z*p1-p2)/(z*z-1); const dz=p1/pp; z-=dz; if(Math.abs(dz)<1e-15) break; } x.push(z); w.push(2/((1-z*z)*pp*pp)); } return {x,w}; }
const GX=gl(44), GE=gl(30);
function count(A,R){ const N=A.N, dens=new Float64Array(N); for(let i=0;i<N;i++) dens[i]=A.tot[i]/(4*PI*A.r[i]*A.r[i]); const lr0=Math.log(A.r0);
  const at=rr=>{ const x=(Math.log(rr)-lr0)/A.h; if(x<=0) return dens[0]; if(x>=N-1) return 0; const i=x|0, f=x-i; return dens[i]+(dens[i+1]-dens[i])*f; };
  const a=R/2, s0=3/R; let sum=0; for(let i=0;i<44;i++){ const t=GX.x[i], s=s0*(1+t)/(1-t), xi=1+s, jac=2*s0/((1-t)*(1-t))*GX.w[i]; for(let j=0;j<30;j++){ const eta=GE.x[j]; sum+=at(a*(xi+eta))*(xi*xi-eta*eta)*jac*GE.w[j]; } } return 2*PI*a*a*a*sum; }
const Rs=[4,8,12,15.5,18];
console.log('electrons of atom A as the pair quadrature of gk.js counts them, at separation R (bohr)');
console.log('atom  exact   '+Rs.map(R=>('R='+R).padStart(9)).join('')+'   surplus at 18 bohr x (1/18 hartree) = error of the energy against a unit charge');
for(const [Z,q,n] of [[2,0,'He'],[10,0,'Ne'],[11,1,'Na+'],[18,0,'Ar'],[19,1,'K+'],[17,-1,'Cl-'],[36,0,'Kr']]){ const A=sp(Z,q), c=Rs.map(R=>count(A,R)); console.log(n.padEnd(6)+String(Z-q).padEnd(8)+c.map(v=>v.toFixed(4).padStart(9)).join('')+'   '+((c[4]-(Z-q))/18).toExponential(2)+' Ha'); }
