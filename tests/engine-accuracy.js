// Run with: node tests/engine-accuracy.js
// Engine-level accuracy checks for the molecular solver and its dynamics.
const M=require(require('path').join(__dirname,'..','mol.js'))(); const T=M._test, ANG=1/0.529177;
const mom=(pos,n)=>{ let x=0,y=0,z=0,xx=0,yy=0,zz=0; for(let i=0;i<n;i++){ const a=pos[i*3],b=pos[i*3+1],c=pos[i*3+2]; x+=a;y+=b;z+=c;xx+=a*a;yy+=b*b;zz+=c*c; } return [x/n,y/n,z/n,xx/n,yy/n,zz/n]; };
// reference second moments by brute-force integration of the Hartree-Fock density on a grid
function refMoments(atoms){ const R=M.scf(atoms), n=R.n, chi=new Float64Array(n); let N=0,m=[0,0,0,0,0,0]; const L=9, h=0.12;
  for(let x=-L;x<=L;x+=h) for(let y=-L;y<=L;y+=h) for(let z=-L;z<=L;z+=h){ T.evalBasis(R.B,x,y,z,chi); let d=0; for(let i=0;i<R.nocc;i++){ let s=0; for(let k=0;k<n;k++) s+=R.C[k*n+i]*chi[k]; d+=2*s*s; }
    N+=d; m[0]+=d*x; m[1]+=d*y; m[2]+=d*z; m[3]+=d*x*x; m[4]+=d*y*y; m[5]+=d*z*z; }
  return {R,N:N*h*h*h,m:m.map(v=>v/N)}; }
const f=a=>a.map(v=>v.toFixed(3)).join(' ');
console.log('--- 1. sampled cloud vs integrated density (second moments, bohr^2) ---');
for(const [name,atoms] of [['H2',[{Z:1,x:0.7,y:0,z:0},{Z:1,x:-0.7,y:0,z:0}]],['H2O',[{Z:8,x:0,y:0.293*ANG,z:0},{Z:1,x:0.7568*ANG,y:-0.293*ANG,z:0},{Z:1,x:-0.7568*ANG,y:-0.293*ANG,z:0}]]]){
  const ref=refMoments(atoms), K=200000, S=T.sample(ref.R,atoms,K,null), ms=mom(S.pos,K);
  console.log(name,'electrons by grid',ref.N.toFixed(3),'(should be',ref.R.Ne+')');
  console.log('  grid   <x> <y> <z> <x2> <y2> <z2>:',f(ref.m)); console.log('  sample                            :',f(ms));
  // persistent walkers: same geometry, 40 frames of walk(); distribution must stay put
  const st={wpos:S.pos.slice(),wmo:S.mo}; for(let k=0;k<40;k++) T.walk(ref.R,atoms,st); console.log('  after 40 run-frames of walking    :',f(mom(st.wpos,K)));
  // travel spline through 4 consecutive chain samples (what the still view animates along)
  let a=0,b=0,acc=[0,0,0,0,0,0],cnt=0; for(let i=0;i<K;i++){ if(i>=b){ a=i;b=i+1; while(b<K&&S.wid[b]===S.wid[a]) b++; } const P=k=>{ const j=a+((i-a+k)%(b-a)); return [S.pos[j*3],S.pos[j*3+1],S.pos[j*3+2]]; };
    const p=[P(0),P(1),P(2),P(3)], u=Math.random()*4, sg=Math.floor(u), t=u-sg, A=p[(sg+3)%4],B=p[sg],C=p[(sg+1)%4],D=p[(sg+2)%4], q=[0,1,2].map(d=>0.5*(2*B[d]+(C[d]-A[d])*t+(2*A[d]-5*B[d]+4*C[d]-D[d])*t*t+(3*B[d]-A[d]-3*C[d]+D[d])*t*t*t));
    acc[0]+=q[0];acc[1]+=q[1];acc[2]+=q[2];acc[3]+=q[0]*q[0];acc[4]+=q[1]*q[1];acc[5]+=q[2]*q[2];cnt++; }
  console.log('  points mid-travel on the spline   :',f(acc.map(v=>v/cnt))); }
console.log('--- 2. H2 dynamics with the thermostat off ---');
const KB=3.166811e-6, mH=1837.47;
M.mdStart({id:1,atoms:[{Z:1,x:0.42*ANG,y:0,z:0,m:mH},{Z:1,x:-0.42*ANG,y:0,z:0,m:mH}],dt:12,T:0,gamma:0,K:500});
let E=[],d=[],t=[]; for(let i=0;i<340;i++){ const fr=M.mdTick(); E.push(fr.Etot+fr.ekin); d.push(fr.atoms[0][0]-fr.atoms[1][0]); t.push(fr.time); }
const Em=E.reduce((a,b)=>a+b)/E.length, drift=Math.max(...E)-Math.min(...E);
console.log('total energy mean',Em.toFixed(6),'Ha, spread over 340 steps of 0.29 fs',(drift*27211).toFixed(2),'meV (amplitude of motion',((Math.max(...d)-Math.min(...d))*0.529).toFixed(3),'A)');
let cross=[]; const dm=d.reduce((a,b)=>a+b)/d.length; for(let i=1;i<d.length;i++) if(d[i-1]<dm&&d[i]>=dm) cross.push(t[i-1]+(dm-d[i-1])/(d[i]-d[i-1])*(t[i]-t[i-1]));
const period=(cross[cross.length-1]-cross[0])/(cross.length-1), fs=period*0.0241888, wn=1/(period*2.4188843e-17*2.99792458e10);
// harmonic frequency from the curvature of the same energy surface
const Eat=R=>M.scf([{Z:1,x:R/2,y:0,z:0},{Z:1,x:-R/2,y:0,z:0}]).Etot; let R0=1.35; for(let k=0;k<30;k++){ const h=0.01, g=(Eat(R0+h)-Eat(R0-h))/(2*h), c=(Eat(R0+h)-2*Eat(R0)+Eat(R0-h))/(h*h); R0-=g/c; }
const h=0.01, kf=(Eat(R0+h)-2*Eat(R0)+Eat(R0-h))/(h*h), wH=Math.sqrt(kf/(mH/2)), wnH=wH/(2*Math.PI*2.4188843e-17*2.99792458e10);
console.log('vibration period from the run',fs.toFixed(2),'fs =',wn.toFixed(0),'cm-1; harmonic value from the curvature',wnH.toFixed(0),'cm-1 (measured H2: 4401); equilibrium',(R0*0.529177).toFixed(3),'A, mean in run',(dm*0.529177).toFixed(3),'A');
