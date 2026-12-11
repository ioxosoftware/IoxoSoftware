/* Restricted Hartree-Fock for small closed-shell molecules of H..Ne in the STO-3G basis,
   plus a Metropolis sampler of the resulting electron density. Atomic units throughout.
   Integrals: McMurchie-Davidson, evaluated shell by shell. Runs in a worker or inline. */
function molEngine(){
  const A1=[2.227660584,0.405771156,0.109818], D1=[0.154328967,0.535328142,0.444634542];
  const A2=[0.994203,0.231031,0.0751386], D2S=[-0.0999672292,0.399512826,0.700115469], D2P=[0.155916275,0.607683719,0.391957393];
  const ZETA={1:[1.24],2:[1.69],3:[2.69,0.80],4:[3.68,1.15],5:[4.68,1.50],6:[5.67,1.72],7:[6.67,1.95],8:[7.66,2.25],9:[8.65,2.55],10:[9.64,2.88]};
  const PI=Math.PI;
  const supported=Z=>!!ZETA[Z];

  function buildBasis(atoms){
    const shells=[], funcs=[];
    atoms.forEach((at,ai)=>{
      const z=ZETA[at.Z], c=[at.x,at.y,at.z];
      const add=(exps,list)=>{ const sh={c,exps,atom:ai,f:[]};
        for(const [l,d,lab] of list){ const L=l[0]+l[1]+l[2];
          const co=exps.map((a,k)=>d[k]*Math.pow(2*a/PI,0.75)*(L?2*Math.sqrt(a):1));
          sh.f.push({l,co,idx:funcs.length}); funcs.push({atom:ai,lab,sh,k:sh.f.length-1}); }
        shells.push(sh); };
      add(A1.map(a=>a*z[0]*z[0]),[[[0,0,0],D1,"1s"]]);
      if(z[1]) add(A2.map(a=>a*z[1]*z[1]),[[[0,0,0],D2S,"2s"],[[1,0,0],D2P,"2p"],[[0,1,0],D2P,"2p"],[[0,0,1],D2P,"2p"]]);
    });
    return {shells,funcs,n:funcs.length};
  }
  function E(i,j,t,Q,a,b){
    const p=a+b, q=a*b/p;
    if(t<0||t>i+j) return 0;
    if(i===0&&j===0) return Math.exp(-q*Q*Q);
    if(j===0) return E(i-1,j,t-1,Q,a,b)/(2*p)-q*Q/a*E(i-1,j,t,Q,a,b)+(t+1)*E(i-1,j,t+1,Q,a,b);
    return E(i,j-1,t-1,Q,a,b)/(2*p)+q*Q/b*E(i,j-1,t,Q,a,b)+(t+1)*E(i,j-1,t+1,Q,a,b);
  }
  const Fb=new Float64Array(12);
  function boys(nmax,T){
    if(T<1e-12){ for(let n=0;n<=nmax;n++) Fb[n]=1/(2*n+1); return; }
    const eT=Math.exp(-T);
    if(T>35){ Fb[0]=0.5*Math.sqrt(PI/T); for(let n=0;n<nmax;n++) Fb[n+1]=((2*n+1)*Fb[n]-eT)/(2*T); return; }
    let term=1/(2*nmax+1), sum=term;
    for(let k=1;k<400;k++){ term*=2*T/(2*nmax+2*k+1); sum+=term; if(term<1e-17*sum) break; }
    Fb[nmax]=eT*sum; for(let n=nmax;n>0;n--) Fb[n-1]=(2*T*Fb[n]+eT)/(2*n-1);
  }
  /* Hermite Coulomb table R[n][t][u][v] for t+u+v<=L, packed base 5 */
  const RT=new Float64Array(5*125);
  function rTable(L,alpha,X,Y,Z){
    boys(L,alpha*(X*X+Y*Y+Z*Z)); let f=1;
    for(let n=0;n<=L;n++){ RT[n*125]=f*Fb[n]; f*=-2*alpha; }
    for(let N=1;N<=L;N++) for(let n=0;n<=L-N;n++){ const b=n*125, c=(n+1)*125;
      for(let t=0;t<=N;t++) for(let u=0;u<=N-t;u++){ const v=N-t-u, i=t*25+u*5+v;
        if(v>0) RT[b+i]=(v>1?(v-1)*RT[c+i-2]:0)+Z*RT[c+i-1];
        else if(u>0) RT[b+i]=(u>1?(u-1)*RT[c+i-10]:0)+Y*RT[c+i-5];
        else RT[b+i]=(t>1?(t-1)*RT[c+i-50]:0)+X*RT[c+i-25]; } }
  }
  function oneElectron(B,atoms){
    const n=B.n, S=new Float64Array(n*n), T=new Float64Array(n*n), V=new Float64Array(n*n), DP=[new Float64Array(n*n),new Float64Array(n*n),new Float64Array(n*n)];
    const ov=(a,la,A,b,lb,Bc)=>{ const p=a+b; return E(la[0],lb[0],0,A[0]-Bc[0],a,b)*E(la[1],lb[1],0,A[1]-Bc[1],a,b)*E(la[2],lb[2],0,A[2]-Bc[2],a,b)*Math.pow(PI/p,1.5); };
    const sh=(l,d,k)=>{ const o=l.slice(); o[d]+=k; return o; };
    for(const s1 of B.shells) for(const s2 of B.shells) for(const f1 of s1.f) for(const f2 of s2.f){
      if(f2.idx>f1.idx) continue;
      let sS=0,sT=0,sV=0; const sD=[0,0,0], A=s1.c, Bc=s2.c, la=f1.l, lb=f2.l;
      for(let i=0;i<3;i++) for(let j=0;j<3;j++){ const a=s1.exps[i], b=s2.exps[j], cc=f1.co[i]*f2.co[j], p=a+b;
        sS+=cc*ov(a,la,A,b,lb,Bc);
        let t=b*(2*(lb[0]+lb[1]+lb[2])+3)*ov(a,la,A,b,lb,Bc);
        for(let d=0;d<3;d++){ t-=2*b*b*ov(a,la,A,b,sh(lb,d,2),Bc); if(lb[d]>1) t-=0.5*lb[d]*(lb[d]-1)*ov(a,la,A,b,sh(lb,d,-2),Bc); }
        sT+=cc*t;
        const P=[0,1,2].map(d=>(a*A[d]+b*Bc[d])/p), L=la[0]+la[1]+la[2]+lb[0]+lb[1]+lb[2];
        const e0=[0,1,2].map(d=>E(la[d],lb[d],0,A[d]-Bc[d],a,b)), pf=Math.pow(PI/p,1.5);
        for(let d=0;d<3;d++){ let m=pf*(E(la[d],lb[d],1,A[d]-Bc[d],a,b)+P[d]*e0[d]); for(let q=0;q<3;q++) if(q!==d) m*=e0[q]; sD[d]+=cc*m; }
        const ex=[],ey=[],ez=[]; for(let q=0;q<=la[0]+lb[0];q++) ex.push(E(la[0],lb[0],q,A[0]-Bc[0],a,b));
        for(let q=0;q<=la[1]+lb[1];q++) ey.push(E(la[1],lb[1],q,A[1]-Bc[1],a,b)); for(let q=0;q<=la[2]+lb[2];q++) ez.push(E(la[2],lb[2],q,A[2]-Bc[2],a,b));
        let v=0;
        for(const at of atoms){ rTable(L,p,P[0]-at.x,P[1]-at.y,P[2]-at.z); let s=0;
          for(let tt=0;tt<ex.length;tt++) for(let u=0;u<ey.length;u++) for(let w=0;w<ez.length;w++) s+=ex[tt]*ey[u]*ez[w]*RT[tt*25+u*5+w];
          v-=at.Z*s; }
        sV+=cc*v*2*PI/p; }
      S[f1.idx*n+f2.idx]=S[f2.idx*n+f1.idx]=sS; T[f1.idx*n+f2.idx]=T[f2.idx*n+f1.idx]=sT; V[f1.idx*n+f2.idx]=V[f2.idx*n+f1.idx]=sV;
      for(let d=0;d<3;d++) DP[d][f1.idx*n+f2.idx]=DP[d][f2.idx*n+f1.idx]=sD[d];
    }
    return {S,T,V,DP};
  }
  /* per shell pair and primitive pair: Hermite expansion of every function product */
  function pairData(s1,s2){
    const out=[];
    for(let i=0;i<3;i++) for(let j=0;j<3;j++){ const a=s1.exps[i], b=s2.exps[j], p=a+b;
      const P=[0,1,2].map(d=>(a*s1.c[d]+b*s2.c[d])/p), terms=[];
      for(const f1 of s1.f) for(const f2 of s2.f){ const idx=[], val=[], cc=f1.co[i]*f2.co[j];
        for(let t=0;t<=f1.l[0]+f2.l[0];t++){ const ex=E(f1.l[0],f2.l[0],t,s1.c[0]-s2.c[0],a,b);
          for(let u=0;u<=f1.l[1]+f2.l[1];u++){ const ey=E(f1.l[1],f2.l[1],u,s1.c[1]-s2.c[1],a,b);
            for(let v=0;v<=f1.l[2]+f2.l[2];v++){ const ez=E(f1.l[2],f2.l[2],v,s1.c[2]-s2.c[2],a,b), x=cc*ex*ey*ez;
              if(Math.abs(x)>1e-16){ idx.push(t*25+u*5+v); val.push(x); } } } }
        terms.push({idx,val,sgn:val.map((x,k)=>{ const q=idx[k], par=(Math.floor(q/25)+Math.floor(q/5)%5+q%5)&1; return par?-x:x; })}); }
      out.push({p,P,terms}); }
    return out;
  }
  function twoElectron(B,progress){
    const n=B.n, sh=B.shells, ns=sh.length, G=new Float64Array(n*n*n*n), pd=[];
    for(let a=0;a<ns;a++){ pd.push([]); for(let b=0;b<=a;b++) pd[a].push(pairData(sh[a],sh[b])); }
    const Lsh=s=>s.f.length>1?1:0; let done=0; const total=ns*(ns+1)/2;
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const ab=a*(a+1)/2+b, AB=pd[a][b], fa=sh[a].f, fb=sh[b].f;
      if(progress&&(done++%8===0)) progress(done/total);
      for(let c=0;c<=a;c++) for(let d=0;d<=c;d++){ const cd=c*(c+1)/2+d; if(cd>ab) continue;
        const CD=pd[c][d], fc=sh[c].f, fd=sh[d].f, L=Lsh(sh[a])+Lsh(sh[b])+Lsh(sh[c])+Lsh(sh[d]);
        const nab=fa.length*fb.length, ncd=fc.length*fd.length, acc=new Float64Array(nab*ncd);
        for(const X of AB) for(const Y of CD){ const p=X.p, q=Y.p, al=p*q/(p+q);
          rTable(L,al,X.P[0]-Y.P[0],X.P[1]-Y.P[1],X.P[2]-Y.P[2]);
          const pref=2*Math.pow(PI,2.5)/(p*q*Math.sqrt(p+q));
          for(let i=0;i<nab;i++){ const ti=X.terms[i], ni=ti.idx.length; if(!ni) continue;
            for(let j=0;j<ncd;j++){ const tj=Y.terms[j], nj=tj.idx.length; let s=0;
              for(let k=0;k<ni;k++){ const ik=ti.idx[k], vk=ti.val[k]; for(let m=0;m<nj;m++) s+=vk*tj.sgn[m]*RT[ik+tj.idx[m]]; }
              acc[i*ncd+j]+=pref*s; } } }
        for(let i1=0;i1<fa.length;i1++) for(let i2=0;i2<fb.length;i2++) for(let i3=0;i3<fc.length;i3++) for(let i4=0;i4<fd.length;i4++){
          const v=acc[(i1*fb.length+i2)*ncd+i3*fd.length+i4], m=fa[i1].idx, nn=fb[i2].idx, l=fc[i3].idx, s=fd[i4].idx;
          G[((m*n+nn)*n+l)*n+s]=v; G[((nn*n+m)*n+l)*n+s]=v; G[((m*n+nn)*n+s)*n+l]=v; G[((nn*n+m)*n+s)*n+l]=v;
          G[((l*n+s)*n+m)*n+nn]=v; G[((s*n+l)*n+m)*n+nn]=v; G[((l*n+s)*n+nn)*n+m]=v; G[((s*n+l)*n+nn)*n+m]=v; }
      } }
    return G;
  }
  /* symmetric eigenproblem, cyclic Jacobi; returns ascending eigenvalues and column eigenvectors */
  function jacobi(Ain,n){
    const A=Float64Array.from(Ain), V=new Float64Array(n*n); for(let i=0;i<n;i++) V[i*n+i]=1;
    for(let sweep=0;sweep<60;sweep++){ let off=0; for(let i=0;i<n;i++) for(let j=0;j<i;j++) off+=A[i*n+j]*A[i*n+j];
      if(off<1e-22) break;
      for(let p=0;p<n-1;p++) for(let q=p+1;q<n;q++){ const apq=A[p*n+q]; if(Math.abs(apq)<1e-300) continue;
        const th=(A[q*n+q]-A[p*n+p])/(2*apq), t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)), c=1/Math.sqrt(t*t+1), s=t*c;
        for(let k=0;k<n;k++){ const akp=A[k*n+p], akq=A[k*n+q]; A[k*n+p]=c*akp-s*akq; A[k*n+q]=s*akp+c*akq; }
        for(let k=0;k<n;k++){ const apk=A[p*n+k], aqk=A[q*n+k]; A[p*n+k]=c*apk-s*aqk; A[q*n+k]=s*apk+c*aqk; }
        for(let k=0;k<n;k++){ const vkp=V[k*n+p], vkq=V[k*n+q]; V[k*n+p]=c*vkp-s*vkq; V[k*n+q]=s*vkp+c*vkq; } } }
    const ord=[...Array(n).keys()].sort((i,j)=>A[i*n+i]-A[j*n+j]), w=new Float64Array(n), U=new Float64Array(n*n);
    ord.forEach((o,k)=>{ w[k]=A[o*n+o]; for(let i=0;i<n;i++) U[i*n+k]=V[i*n+o]; });
    return {w,U};
  }
  const mul=(A,B,n)=>{ const C=new Float64Array(n*n); for(let i=0;i<n;i++) for(let k=0;k<n;k++){ const a=A[i*n+k]; if(a===0) continue; for(let j=0;j<n;j++) C[i*n+j]+=a*B[k*n+j]; } return C; };
  const tr=(A,n)=>{ const C=new Float64Array(n*n); for(let i=0;i<n;i++) for(let j=0;j<n;j++) C[j*n+i]=A[i*n+j]; return C; };
  function solveLin(M,rhs,m){ // Gaussian elimination with pivoting
    const A=M.map(r=>r.slice()), b=rhs.slice();
    for(let i=0;i<m;i++){ let pv=i; for(let r=i+1;r<m;r++) if(Math.abs(A[r][i])>Math.abs(A[pv][i])) pv=r;
      [A[i],A[pv]]=[A[pv],A[i]]; [b[i],b[pv]]=[b[pv],b[i]]; if(Math.abs(A[i][i])<1e-14) return null;
      for(let r=i+1;r<m;r++){ const f=A[r][i]/A[i][i]; for(let c=i;c<m;c++) A[r][c]-=f*A[i][c]; b[r]-=f*b[i]; } }
    for(let i=m-1;i>=0;i--){ for(let c=i+1;c<m;c++) b[i]-=A[i][c]*b[c]; b[i]/=A[i][i]; }
    return b;
  }
  function scf(atoms,progress,opts){ opts=opts||{};
    const Ne=atoms.reduce((a,x)=>a+x.Z,0); if(Ne%2) throw new Error("open shell");
    const B=buildBasis(atoms), n=B.n, nocc=Ne/2;
    const {S,T,V,DP}=oneElectron(B,atoms), G=twoElectron(B,progress);
    const H=new Float64Array(n*n); for(let i=0;i<n*n;i++) H[i]=T[i]+V[i];
    let Enuc=0; for(let i=0;i<atoms.length;i++) for(let j=0;j<i;j++) Enuc+=atoms[i].Z*atoms[j].Z/Math.hypot(atoms[i].x-atoms[j].x,atoms[i].y-atoms[j].y,atoms[i].z-atoms[j].z);
    const es=jacobi(S,n), X=new Float64Array(n*n);
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){ let s=0; for(let k=0;k<n;k++) s+=es.U[i*n+k]*es.U[j*n+k]/Math.sqrt(es.w[k]); X[i*n+j]=s; }
    const F0=new Float64Array(n*n); for(let i=0;i<n;i++) for(let j=0;j<n;j++) F0[i*n+j]=i===j?H[i*n+i]:0.875*S[i*n+j]*(H[i*n+i]+H[j*n+j]);
    let D=opts.D0&&opts.D0.length===n*n?Float64Array.from(opts.D0):null, F=F0, C=null, eps=null, Eold=0, Etot=0, conv=false, iters=0; const Fs=[], Es=[];
    for(let it=0;it<120;it++){ iters=it+1;
      if(D){ F=new Float64Array(n*n);
        for(let m=0;m<n;m++) for(let v=0;v<=m;v++){ let s=H[m*n+v];
          for(let l=0;l<n;l++) for(let q=0;q<n;q++){ const d=D[l*n+q]; if(d!==0) s+=d*(G[((m*n+v)*n+l)*n+q]-0.5*G[((m*n+l)*n+v)*n+q]); }
          F[m*n+v]=F[v*n+m]=s; }
        let e=0; for(let i=0;i<n*n;i++) e+=0.5*D[i]*(H[i]+F[i]); Etot=e+Enuc;
        const FDS=mul(mul(F,D,n),S,n), err=new Float64Array(n*n); let emax=0;
        for(let i=0;i<n;i++) for(let j=0;j<n;j++) err[i*n+j]=FDS[i*n+j]-FDS[j*n+i];
        const eo=mul(mul(X,err,n),X,n); for(let i=0;i<n*n;i++) emax=Math.max(emax,Math.abs(eo[i]));
        if(Math.abs(Etot-Eold)<1e-9&&emax<1e-6){ conv=true; break; } Eold=Etot;
        Fs.push(F); Es.push(eo); if(Fs.length>7){ Fs.shift(); Es.shift(); }
        if(Fs.length>1){ const m=Fs.length, M=[], rhs=[];
          for(let i=0;i<m;i++){ M.push([]); for(let j=0;j<m;j++){ let s=0; for(let k=0;k<n*n;k++) s+=Es[i][k]*Es[j][k]; M[i].push(s); } M[i].push(-1); rhs.push(0); }
          M.push(Array(m).fill(-1).concat([0])); rhs.push(-1);
          const c=solveLin(M,rhs,m+1);
          if(c){ F=new Float64Array(n*n); for(let i=0;i<m;i++) for(let k=0;k<n*n;k++) F[k]+=c[i]*Fs[i][k]; } }
      }
      const Fp=mul(mul(X,F,n),X,n), ef=jacobi(Fp,n); eps=ef.w; C=mul(X,ef.U,n);
      D=new Float64Array(n*n); for(let m=0;m<n;m++) for(let v=0;v<n;v++){ let s=0; for(let i=0;i<nocc;i++) s+=C[m*n+i]*C[v*n+i]; D[m*n+v]=2*s; }
    }
    if(opts.light) return {Etot,D,conv,n};
    // Mulliken analysis
    const SC=mul(S,C,n), charges=atoms.map(a=>a.Z), comp=[];
    for(let i=0;i<n;i++){ const by={}; for(let m=0;m<n;m++){ const f=B.funcs[m], pop=C[m*n+i]*SC[m*n+i], k=f.atom+"|"+f.lab; by[k]=(by[k]||0)+pop; if(i<nocc) charges[f.atom]-=2*pop; } comp.push(by); }
    const dv=[0,0,0]; atoms.forEach(a=>{ dv[0]+=a.Z*a.x; dv[1]+=a.Z*a.y; dv[2]+=a.Z*a.z; });
    for(let d=0;d<3;d++) for(let i=0;i<n*n;i++) dv[d]-=D[i]*DP[d][i];
    const mq=[0,0,0]; atoms.forEach((a,i)=>{ mq[0]+=charges[i]*a.x; mq[1]+=charges[i]*a.y; mq[2]+=charges[i]*a.z; });      // the dipole of the Mulliken charges as point charges, to test whether their signs give the polarity
    return {B,n,nocc,Ne,C,D,eps,Etot,Enuc,conv,iters,charges,comp,dipole:Math.hypot(dv[0],dv[1],dv[2])*2.541746,dipoleVec:dv.map(v=>v*2.541746),dipoleQ:mq.map(v=>v*2.541746)};
  }
  /* basis functions at a point */
  function evalBasis(B,x,y,z,chi){
    for(const s of B.shells){ const dx=x-s.c[0], dy=y-s.c[1], dz=z-s.c[2], r2=dx*dx+dy*dy+dz*dz;
      const e0=Math.exp(-s.exps[0]*r2), e1=Math.exp(-s.exps[1]*r2), e2=Math.exp(-s.exps[2]*r2);
      for(const f of s.f){ const r=f.co[0]*e0+f.co[1]*e1+f.co[2]*e2; chi[f.idx]=f.l[0]?r*dx:f.l[1]?r*dy:f.l[2]?r*dz:r; } }
  }
  /* Metropolis sampling of the total density (each point labelled with one orbital) or of one orbital */
  function sample(R,atoms,K,solo){
    const B=R.B, n=R.n, C=R.C, mos=solo==null?[...Array(R.nocc).keys()]:[solo], nm=mos.length;
    const chi=new Float64Array(n), psi=new Float64Array(nm), keep=new Float64Array(nm);
    const dens=(x,y,z)=>{ evalBasis(B,x,y,z,chi); let d=0; for(let k=0;k<nm;k++){ const i=mos[k]; let s=0; for(let m=0;m<n;m++) s+=C[m*n+i]*chi[m]; psi[k]=s; d+=s*s; } return d; };
    const gauss=()=>{ let u=0; for(let i=0;i<6;i++) u+=Math.random(); return (u-3)*1.4142; };
    const W=Math.min(4000,Math.max(400,K>>4)), burn=70, thin=3;
    const pos=new Float32Array(K*3), mo=new Uint8Array(K), sgn=new Int8Array(K), rho=new Float32Array(K), near=new Uint8Array(K), wid=new Uint16Array(K);
    let out=0, mx=0,my=0,mz=0;
    for(let w=0;w<W&&out<K;w++){
      const a=atoms[(Math.random()*atoms.length)|0]; let x=a.x+gauss()*0.6, y=a.y+gauss()*0.6, z=a.z+gauss()*0.6, d=dens(x,y,z);
      keep.set(psi);
      const quota=Math.ceil((K-out)/(W-w)), steps=burn+quota*thin;
      for(let s=1;s<=steps&&out<K;s++){
        const sg=Math.random()<0.7?0.45:0.07, nx=x+gauss()*sg, ny=y+gauss()*sg, nz=z+gauss()*sg, nd=dens(nx,ny,nz);
        if(nd>=d||Math.random()*d<nd){ x=nx; y=ny; z=nz; d=nd; keep.set(psi); }
        if(s>burn&&(s-burn)%thin===0){
          let u=Math.random()*d, k=0; for(;k<nm-1;k++){ u-=keep[k]*keep[k]; if(u<=0) break; }
          pos[out*3]=x; pos[out*3+1]=y; pos[out*3+2]=z; mo[out]=mos[k]; sgn[out]=keep[k]<0?-1:1; rho[out]=d;
          let bi=0, bd=1e9; for(let q=0;q<atoms.length;q++){ const t=(x-atoms[q].x)**2+(y-atoms[q].y)**2+(z-atoms[q].z)**2; if(t<bd){ bd=t; bi=q; } } near[out]=bi; wid[out]=w;
          mx+=x; my+=y; mz+=z; out++; }
      }
    }
    return {pos,mo,sgn,rho,near,wid};
  }
  const cache={};
  function run(msg,progress){
    if(isGen(msg)) return runG(msg,progress);       // a basis set or method was named: the general engine below
    const atoms=msg.atoms, key=atoms.map(a=>a.Z+":"+a.x.toFixed(5)+","+a.y.toFixed(5)+","+a.z.toFixed(5)).join(";");
    let R=cache[key]; if(!R){ R=cache[key]=scf(atoms,progress); const ks=Object.keys(cache); if(ks.length>6) delete cache[ks[0]]; }
    const S=sample(R,atoms,msg.K,msg.solo);
    return {id:msg.id,n:R.n,nocc:R.nocc,Ne:R.Ne,eps:Array.from(R.eps),Etot:R.Etot,Enuc:R.Enuc,conv:R.conv,iters:R.iters,charges:R.charges,comp:R.comp,dipole:R.dipole,dipoleVec:R.dipoleVec,dipoleQ:R.dipoleQ,solo:msg.solo,
      pos:S.pos,mo:S.mo,sgn:S.sgn,rho:S.rho,near:S.near,wid:S.wid};
  }
  /* ---- dynamics: nuclei move on the Hartree-Fock energy surface (forces by central differences) ---- */
  const KB=3.166811e-6, gauss1=()=>{ let u=0; for(let i=0;i<12;i++) u+=Math.random(); return u-6; };
  let md=null;
  function energyAt(atoms,D0){ const r=scf(atoms,null,{D0,light:true}); return r; }
  function forces(st){
    if(st.gen) return forcesG(st);
    const h=0.012, F=new Float64Array(st.atoms.length*3), ks=["x","y","z"];
    for(let i=0;i<st.atoms.length;i++) for(let d=0;d<3;d++){ const a=st.atoms[i], k=ks[d], x0=a[k];
      a[k]=x0+h; const ep=energyAt(st.atoms,st.D); a[k]=x0-h; const em=energyAt(st.atoms,st.D); a[k]=x0;
      F[i*3+d]=(ep.conv&&em.conv)?-(ep.Etot-em.Etot)/(2*h):0; }
    return F;
  }
  function mdStep(st){
    const n=st.atoms.length, ks=["x","y","z"]; if(!st.F) st.F=forces(st);
    for(let i=0;i<n;i++) for(let d=0;d<3;d++){ if(st.hold===i){ st.v[i*3+d]=0; continue; }
      st.v[i*3+d]+=0.5*st.dt*st.F[i*3+d]/st.m[i]; st.atoms[i][ks[d]]+=st.dt*st.v[i*3+d]; }
    st.F=forces(st);
    const c=Math.exp(-st.gamma*st.dt), kT=KB*st.T; let ek=0; const com=[0,0,0]; let mt=0;
    for(let i=0;i<n;i++) for(let d=0;d<3;d++){ if(st.hold===i){ st.v[i*3+d]=0; continue; }
      let v=st.v[i*3+d]+0.5*st.dt*st.F[i*3+d]/st.m[i]; v=v*c+Math.sqrt((1-c*c)*kT/st.m[i])*gauss1(); st.v[i*3+d]=v; com[d]+=st.m[i]*v; }
    for(let i=0;i<n;i++) mt+=st.m[i];
    for(let i=0;i<n;i++) for(let d=0;d<3;d++){ if(st.hold!==i&&st.hold==null) st.v[i*3+d]-=com[d]/mt; ek+=0.5*st.m[i]*st.v[i*3+d]*st.v[i*3+d]; }
    st.time+=st.dt; st.ekin=ek; st.temp=2*ek/(Math.max(1,3*n-3)*KB);       // centre-of-mass motion is removed, so 3n-3 ways to move
  }
  function mdFrame(st){
    if(st.gen) return mdFrameG(st);
    const R=scf(st.atoms,null,{D0:st.D}); st.D=R.D;
    if(!st.wpos||st.wmo.some(v=>v>=R.nocc)){ const S=sample(R,st.atoms,st.K,null); st.wpos=S.pos; st.wmo=S.mo; }
    const W=walk(R,st.atoms,st);
    return {id:st.id,md:true,atoms:st.atoms.map(a=>[a.x,a.y,a.z]),time:st.time,ekin:st.ekin||0,temp:st.temp||0,start:st.start||null,
      n:R.n,nocc:R.nocc,Ne:R.Ne,eps:Array.from(R.eps),Etot:R.Etot,Enuc:R.Enuc,conv:R.conv,iters:R.iters,charges:R.charges,comp:R.comp,dipole:R.dipole,dipoleVec:R.dipoleVec,dipoleQ:R.dipoleQ,solo:null,
      pos:st.wpos.slice(),mo:st.wmo,rho:W.rho,near:W.near};
  }
  /* advance every sample point by two Metropolis steps in the current density, so the cloud follows the nuclei */
  function walk(R,atoms,st){
    const B=R.B, n=R.n, C=R.C, no=R.nocc, chi=new Float64Array(n), P=st.wpos, K=P.length/3, rho=new Float32Array(K), near=new Uint8Array(K);
    const dens=(x,y,z)=>{ evalBasis(B,x,y,z,chi); let d=0; for(let i=0;i<no;i++){ let s=0; for(let m=0;m<n;m++) s+=C[m*n+i]*chi[m]; d+=s*s; } return d; };
    const g=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.732;
    for(let w=0;w<K;w++){ let x=P[w*3], y=P[w*3+1], z=P[w*3+2], d=dens(x,y,z);
      for(let s=0;s<2;s++){ const sg=s?0.1:0.4, nx=x+g()*sg, ny=y+g()*sg, nz=z+g()*sg, nd=dens(nx,ny,nz); if(nd>=d||Math.random()*d<nd){ x=nx; y=ny; z=nz; d=nd; } }
      P[w*3]=x; P[w*3+1]=y; P[w*3+2]=z; rho[w]=d;
      let bi=0, bd=1e9; for(let q=0;q<atoms.length;q++){ const t=(x-atoms[q].x)**2+(y-atoms[q].y)**2+(z-atoms[q].z)**2; if(t<bd){ bd=t; bi=q; } } near[w]=bi; }
    return {rho,near};
  }
  /* msg.relax: first move the atoms to the resting shape of the method that will move them (the optimiser below, to convergence),
     then start them with Maxwell-Boltzmann velocities for the set temperature and no net momentum. A measured shape is not the
     method's own resting shape, so starting from it at rest would pour the difference in energy into the motion. */
  function mdRelax(st,msg){
    if(!msg.relax) return; let last=null;
    for(const f of optGen(st.atoms.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),Object.assign({},st.gen?st.opts:{method:"hf",basis:"sto-3g"}))) if(f&&f.done) last=f;
    if(last&&last.atoms) last.atoms.forEach((p,i)=>{ st.atoms[i].x=p[0]; st.atoms[i].y=p[1]; st.atoms[i].z=p[2]; });
    st.start={atoms:st.atoms.map(a=>[a.x,a.y,a.z]),converged:!!(last&&last.converged),steps:last?last.steps:0,label:last?last.label:""};
    const n=st.atoms.length, com=[0,0,0]; let mt=0;
    for(let i=0;i<n;i++){ for(let d=0;d<3;d++){ const v=Math.sqrt(KB*st.T/st.m[i])*gauss1(); st.v[i*3+d]=v; com[d]+=st.m[i]*v; } mt+=st.m[i]; }
    for(let i=0;i<n;i++) for(let d=0;d<3;d++) st.v[i*3+d]-=com[d]/mt;
  }
  function mdStart(msg){ if(isGen(msg)) return mdStartG(msg); md={id:msg.id,atoms:msg.atoms.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),m:msg.atoms.map(a=>a.m),v:new Float64Array(msg.atoms.length*3),
    dt:msg.dt,T:msg.T,gamma:msg.gamma,K:msg.K,time:0,D:null,F:null,hold:null}; mdRelax(md,msg); const R=scf(md.atoms,null,{}); md.D=R.D; return md; }
  /* the energy must change by the work the forces did (trapezoid rule over one step); a larger mismatch means the self-consistent
     field jumped to another solution between two steps, and the motion would no longer follow one energy surface */
  function mdJump(st,E){ const n=st.atoms.length, x=new Float64Array(n*3), F=st.F; st.atoms.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    let bad=0; if(st.jx&&F&&st.jF&&isFinite(E)&&isFinite(st.jE)){ let w=0; for(let i=0;i<n*3;i++) w+=0.5*(F[i]+st.jF[i])*(x[i]-st.jx[i]); bad=Math.abs((E-st.jE)+w); }
    const dE=isFinite(E)&&isFinite(st.jE)?Math.abs(E-st.jE):0;      // the trapezoid rule itself misses a few percent of the work when the atoms fall fast (two hydrogen atoms released 1.8 A apart lose about 1 eV a step), so the allowance grows with the step's energy change
    st.jx=x; st.jF=F?Float64Array.from(F):null; st.jE=E; return bad>Math.max(0.05/27.2114,0.25*dE)?bad*27.2114:0; }
  function mdTick(){ if(!md) return null; mdStep(md); const f=mdFrame(md); let j=mdJump(md,f.Etot);
    if(j&&!md.gen){ const R=scf(md.atoms,null,{}); if(R.conv&&Math.abs(R.Etot-f.Etot)*27.2114<1e-3) j=0; }      // a fresh start finds the same solution: no jump, only the trapezoid rule's error on a fast step
    if(j) f.error="the self-consistent field jumped to another solution between two steps (the energy changed "+j.toFixed(2)+" eV more than the forces account for). This method has competing solutions for this molecule here, so its motion cannot be followed on one energy surface";
    return f; }
  function mdSet(msg){ if(!md) return; if(msg.T!==undefined) md.T=msg.T; if(msg.gamma!==undefined) md.gamma=msg.gamma; if(msg.K!==undefined) md.K=msg.K;
    if(msg.kick){ for(let i=0;i<md.atoms.length;i++) for(let d=0;d<3;d++) md.v[i*3+d]+=Math.sqrt(KB*msg.kick/md.m[i])*gauss1(); }
    if(msg.hold!==undefined) md.hold=msg.hold;
    if(msg.move){ const a=md.atoms[msg.move.i]; a.x=msg.move.p[0]; a.y=msg.move.p[1]; a.z=msg.move.p[2]; md.F=null; } }
  function mdStop(){ md=null; }
  /* ======================================================================================================
     GENERAL ENGINE. Everything above is the original STO-3G restricted Hartree-Fock path and is unchanged.
     Below: contracted Gaussian basis sets with s, p and d functions, restricted and unrestricted Hartree-Fock,
     Kohn-Sham density functional theory on a numerical grid, and second-order Moller-Plesset correlation.
     Integrals: McMurchie and Davidson, J. Comput. Phys. 26, 218 (1978), with Schwarz screening
     (Haser and Ahlrichs, J. Comput. Chem. 10, 104 (1989)). Convergence: Pulay, J. Comput. Chem. 3, 556 (1982).
     ====================================================================================================== */
  const RB=11, RB2=121, RB3=1331, RTG=new Float64Array(11*RB3), EJ=7, ET=13, ESZ=7*7*13;
  /* Boys function: table on a grid of T, six-term Taylor step, downward recursion */
  const BOYS_N=18, BOYS_H=0.05, BOYS_TMAX=36;
  let BT=null;
  function boysTable(){ const m=Math.round(BOYS_TMAX/BOYS_H)+2; BT=new Float64Array(m*BOYS_N);
    for(let i=0;i<m;i++){ const T=i*BOYS_H, eT=Math.exp(-T), top=BOYS_N-1; let term=1/(2*top+1), sum=term;
      for(let k=1;k<800;k++){ term*=2*T/(2*top+2*k+1); sum+=term; if(term<1e-17*sum) break; }
      BT[i*BOYS_N+top]=eT*sum; for(let q=top;q>0;q--) BT[i*BOYS_N+q-1]=(2*T*BT[i*BOYS_N+q]+eT)/(2*q-1); } }
  const FBG=new Float64Array(BOYS_N);
  function boysG(nmax,T){
    if(T>=BOYS_TMAX){ const eT=Math.exp(-T); FBG[0]=0.5*Math.sqrt(PI/T); for(let q=0;q<nmax;q++) FBG[q+1]=((2*q+1)*FBG[q]-eT)/(2*T); return; }
    const i=Math.round(T/BOYS_H), d=i*BOYS_H-T, o=i*BOYS_N+nmax;
    FBG[nmax]=BT[o]+d*(BT[o+1]+d*(BT[o+2]/2+d*(BT[o+3]/6+d*(BT[o+4]/24+d*(BT[o+5]/120+d*BT[o+6]/720)))));
    if(nmax>0){ const eT=Math.exp(-T); for(let q=nmax;q>0;q--) FBG[q-1]=(2*T*FBG[q]+eT)/(2*q-1); }
  }
  function rTab(L,al,X,Y,Z){
    boysG(L,al*(X*X+Y*Y+Z*Z)); let f=1; const RT=RTG;
    for(let q=0;q<=L;q++){ RT[q*RB3]=f*FBG[q]; f*=-2*al; }
    for(let N=1;N<=L;N++) for(let q=0;q<=L-N;q++){ const b=q*RB3, c=b+RB3;
      for(let t=0;t<=N;t++) for(let u=0;u<=N-t;u++){ const v=N-t-u, i=t*RB2+u*RB+v;
        if(v>0) RT[b+i]=(v>1?(v-1)*RT[c+i-2]:0)+Z*RT[c+i-1];
        else if(u>0) RT[b+i]=(u>1?(u-1)*RT[c+i-2*RB]:0)+Y*RT[c+i-RB];
        else RT[b+i]=(t>1?(t-1)*RT[c+i-2*RB2]:0)+X*RT[c+i-RB2]; } }
  }
  /* Hermite indices with t+u+v<=L, and the inverse map */
  const HL=[], HP=[];
  for(let L=0;L<=6;L++){ const a=[], pos=new Int32Array(RB3).fill(-1);
    for(let t=0;t<=L;t++) for(let u=0;u<=L-t;u++) for(let v=0;v<=L-t-u;v++){ pos[t*RB2+u*RB+v]=a.length; a.push(t*RB2+u*RB+v); }
    HL.push(Int32Array.from(a)); HP.push(pos); }
  /* angular parts as sums of x^i y^j z^k. Cartesian d: xx xy xz yy yz zz. Pure d: xy, yz, z2, xz, x2-y2 */
  const S3=Math.sqrt(3);
  const ANG={ s:[[[0,0,0,1]]], p:[[[1,0,0,1]],[[0,1,0,1]],[[0,0,1,1]]],
    dc:[[[2,0,0,1/S3]],[[1,1,0,1]],[[1,0,1,1]],[[0,2,0,1/S3]],[[0,1,1,1]],[[0,0,2,1/S3]]],
    dp:[[[1,1,0,1]],[[0,1,1,1]],[[0,0,2,1/S3],[2,0,0,-0.5/S3],[0,2,0,-0.5/S3]],[[1,0,1,1]],[[2,0,0,0.5],[0,2,0,-0.5]]] };
  function basisShells(Z,name){ const bs=BASIS[name]; if(!bs) throw new Error("unknown basis set "+name);
    const own=bs.el[Z], base=bs.base?BASIS[bs.base].el[Z]:null;
    if(!own&&!base||Z>bs.zmax) throw new Error("the "+bs.name+" basis set has no data for element "+Z);
    return base?base.concat(own||[]):own; }
  const basisHas=(name,Z)=>{ const bs=BASIS[name]; return !!bs&&Z>=1&&Z<=bs.zmax; };
  function buildBasisG(atoms,name,pure){
    const bs=BASIS[name]; if(!bs) throw new Error("unknown basis set "+name); if(pure===undefined) pure=!!bs.pure;
    const shells=[], funcs=[];
    atoms.forEach((at,ai)=>{ const cnt={s:0,p:0,d:0};
      for(const e of basisShells(at.Z,name)){ const letters=e[0], exps=Float64Array.from(e[1]), sh={c:[at.x,at.y,at.z],atom:ai,exps,np:exps.length,f:[],cols:[],L:0,i0:funcs.length};
        for(let k=0;k<letters.length;k++){ const lt=letters[k], l="spd".indexOf(lt), d=e[2+k]; cnt[lt]++; if(l>sh.L) sh.L=l;
          const co=exps.map((a,q)=>d[q]*Math.pow(2*a/PI,0.75)*Math.pow(4*a,l/2)), lab=(cnt[lt]+l)+lt; sh.cols.push({l,co,first:sh.f.length});
          for(const terms of ANG[l<2?lt:pure?"dp":"dc"]){ sh.f.push({l,parts:[{co,terms}],idx:funcs.length}); funcs.push({atom:ai,lab,l,sh,k:sh.f.length-1}); } }
        sh.nf=sh.f.length; shells.push(sh); } });
    /* normalise every contracted function */
    for(const sh of shells){ const P=mkPair(sh,sh,0);
      for(const col of sh.cols){ const q=col.first*sh.nf+col.first; let s=0;
        for(const X of P.prims) for(let k=X.off[q];k<X.off[q+1];k++) if(X.idx[k]===0) s+=X.val[k]*Math.pow(PI/X.p,1.5);
        const f=1/Math.sqrt(s); for(let k=0;k<col.co.length;k++) col.co[k]*=f; } }
    return {shells,funcs,n:funcs.length,name,pure};
  }
  /* Hermite expansion coefficients in one dimension: o[(i*EJ+j)*ET+t], i<=la, j<=lb */
  function hermE(la,lb,Q,a,b,o){
    const p=a+b, h=0.5/p, PA=-b*Q/p, PB=a*Q/p; o[0]=Math.exp(-a*b/p*Q*Q);
    for(let i=0;i<=la;i++){
      if(i>0){ const s=(i-1)*EJ*ET, d=i*EJ*ET; for(let t=0;t<=i;t++) o[d+t]=(t>0?h*o[s+t-1]:0)+(t<i?PA*o[s+t]:0)+(t+1<i?(t+1)*o[s+t+1]:0); }
      for(let j=1;j<=lb;j++){ const s=(i*EJ+j-1)*ET, d=(i*EJ+j)*ET, m=i+j;
        for(let t=0;t<=m;t++) o[d+t]=(t>0?h*o[s+t-1]:0)+(t<m?PB*o[s+t]:0)+(t+1<m?(t+1)*o[s+t+1]:0); } }
  }
  const EXa=new Float64Array(ESZ), EYa=new Float64Array(ESZ), EZa=new Float64Array(ESZ), DT=new Float64Array(343);
  /* per primitive pair of two shells: the Hermite expansion of every product of functions, stored sparsely */
  function mkPair(sa,sb,thr){
    const L=sa.L+sb.L, w=L+1, nf=sa.nf*sb.nf, prims=[], hp=HP[L], ABx=sa.c[0]-sb.c[0], ABy=sa.c[1]-sb.c[1], ABz=sa.c[2]-sb.c[2];
    for(let i=0;i<sa.np;i++) for(let j=0;j<sb.np;j++){ const a=sa.exps[i], b=sb.exps[j], p=a+b;
      if(a*b/p*(ABx*ABx+ABy*ABy+ABz*ABz)>90) continue;
      hermE(sa.L,sb.L,ABx,a,b,EXa); hermE(sa.L,sb.L,ABy,a,b,EYa); hermE(sa.L,sb.L,ABz,a,b,EZa);
      const off=new Int32Array(nf+1), idx=[], val=[]; let mx=0, q=0;
      for(const fa of sa.f) for(const fb of sb.f){ DT.fill(0,0,w*w*w);
        for(const pa of fa.parts) for(const pb of fb.parts){ const cc=pa.co[i]*pb.co[j]; if(cc===0) continue;
          for(const ta of pa.terms) for(const tb of pb.terms){ const c=cc*ta[3]*tb[3], ox=(ta[0]*EJ+tb[0])*ET, oy=(ta[1]*EJ+tb[1])*ET, oz=(ta[2]*EJ+tb[2])*ET, nx=ta[0]+tb[0], ny=ta[1]+tb[1], nz=ta[2]+tb[2];
            for(let t=0;t<=nx;t++){ const ex=c*EXa[ox+t]; for(let u=0;u<=ny;u++){ const exy=ex*EYa[oy+u], o=(t*w+u)*w; for(let v=0;v<=nz;v++) DT[o+v]+=exy*EZa[oz+v]; } } } }
        for(let t=0;t<=L;t++) for(let u=0;u<=L-t;u++) for(let v=0;v<=L-t-u;v++){ const x=DT[(t*w+u)*w+v]; if(x!==0&&Math.abs(x)>1e-18){ idx.push(t*RB2+u*RB+v); val.push(x); if(Math.abs(x)>mx) mx=Math.abs(x); } }
        off[++q]=idx.length; }
      if(mx<=thr) continue;
      const ia=Int32Array.from(idx);
      prims.push({p,Px:(a*sa.c[0]+b*sb.c[0])/p,Py:(a*sa.c[1]+b*sb.c[1])/p,Pz:(a*sa.c[2]+b*sb.c[2])/p,off,idx:ia,pos:ia.map(k=>hp[k]),val:Float64Array.from(val),
        sval:Float64Array.from(val,(x,k)=>{ const g=idx[k]; return ((Math.floor(g/RB2)+Math.floor(g/RB)%RB+g%RB)&1)?-x:x; }),mx}); }
    return {L,nf,nfa:sa.nf,nfb:sb.nf,prims};
  }
  /* overlap, kinetic energy, nuclear attraction and dipole integrals */
  function oneElG(B,atoms){
    const n=B.n, S=new Float64Array(n*n), T=new Float64Array(n*n), V=new Float64Array(n*n), DP=[new Float64Array(n*n),new Float64Array(n*n),new Float64Array(n*n)], sh=B.shells, RT=RTG;
    for(let ia=0;ia<sh.length;ia++) for(let ib=0;ib<=ia;ib++){ const sa=sh[ia], sb=sh[ib], nfb=sb.nf, bs=new Float64Array(sa.nf*nfb), bt=new Float64Array(sa.nf*nfb), bv=new Float64Array(sa.nf*nfb), bd=[0,1,2].map(()=>new Float64Array(sa.nf*nfb));
      const ABx=sa.c[0]-sb.c[0], ABy=sa.c[1]-sb.c[1], ABz=sa.c[2]-sb.c[2];
      for(let i=0;i<sa.np;i++) for(let j=0;j<sb.np;j++){ const a=sa.exps[i], b=sb.exps[j], p=a+b, pf=Math.pow(PI/p,1.5);
        hermE(sa.L,sb.L+2,ABx,a,b,EXa); hermE(sa.L,sb.L+2,ABy,a,b,EYa); hermE(sa.L,sb.L+2,ABz,a,b,EZa);
        const k1=(E,la,lb)=>b*(2*lb+1)*E[(la*EJ+lb)*ET]-2*b*b*E[(la*EJ+lb+2)*ET]-(lb>1?0.5*lb*(lb-1)*E[(la*EJ+lb-2)*ET]:0);
        sa.f.forEach((fa,qa)=>sb.f.forEach((fb,qb)=>{ let s=0, t=0;
          for(const pa of fa.parts) for(const pb of fb.parts){ const cc=pa.co[i]*pb.co[j]*pf;
            for(const ta of pa.terms) for(const tb of pb.terms){ const c=cc*ta[3]*tb[3], sx=EXa[(ta[0]*EJ+tb[0])*ET], sy=EYa[(ta[1]*EJ+tb[1])*ET], sz=EZa[(ta[2]*EJ+tb[2])*ET];
              s+=c*sx*sy*sz; t+=c*(k1(EXa,ta[0],tb[0])*sy*sz+sx*k1(EYa,ta[1],tb[1])*sz+sx*sy*k1(EZa,ta[2],tb[2])); } }
          bs[qa*nfb+qb]+=s; bt[qa*nfb+qb]+=t; })); }
      const P=mkPair(sa,sb,0), L=P.L;
      for(const X of P.prims){ const pf=Math.pow(PI/X.p,1.5), c=[X.Px,X.Py,X.Pz];
        for(let q=0;q<P.nf;q++){ let e0=0; const e1=[0,0,0];
          for(let k=X.off[q];k<X.off[q+1];k++){ const g=X.idx[k]; if(g===0) e0=X.val[k]; else if(g===RB2) e1[0]=X.val[k]; else if(g===RB) e1[1]=X.val[k]; else if(g===1) e1[2]=X.val[k]; }
          for(let d=0;d<3;d++) bd[d][q]+=pf*(e1[d]+c[d]*e0); }
        for(const at of atoms){ rTab(L,X.p,X.Px-at.x,X.Py-at.y,X.Pz-at.z); const f=-at.Z*2*PI/X.p;
          for(let q=0;q<P.nf;q++){ let s=0; for(let k=X.off[q];k<X.off[q+1];k++) s+=X.val[k]*RT[X.idx[k]]; bv[q]+=f*s; } } }
      for(let qa=0;qa<sa.nf;qa++) for(let qb=0;qb<nfb;qb++){ const m=sa.f[qa].idx, v=sb.f[qb].idx, q=qa*nfb+qb;
        S[m*n+v]=S[v*n+m]=bs[q]; T[m*n+v]=T[v*n+m]=bt[q]; V[m*n+v]=V[v*n+m]=bv[q]; for(let d=0;d<3;d++) DP[d][m*n+v]=DP[d][v*n+m]=bd[d][q]; } }
    return {S,T,V,DP};
  }
  /* one shell quartet: acc[i*ncd+j] += (function pair i of AB | function pair j of CD) */
  const QTMP=new Float64Array(84);
  function quartet(AB,CD,acc){
    const nab=AB.nf, ncd=CD.nf, L=AB.L+CD.L, hl=HL[AB.L], nh=hl.length, RT=RTG, TMP=QTMP;
    for(const X of AB.prims){ const p=X.p, xo=X.off, xv=X.val, xp=X.pos;
      for(const Y of CD.prims){ const q=Y.p, pref=2*Math.pow(PI,2.5)/(p*q*Math.sqrt(p+q));
        if(pref*X.mx*Y.mx<1e-15) continue;
        rTab(L,p*q/(p+q),X.Px-Y.Px,X.Py-Y.Py,X.Pz-Y.Pz);
        const yo=Y.off, ys=Y.sval, yi=Y.idx;
        for(let j=0;j<ncd;j++){ const o0=yo[j], o1=yo[j+1]; if(o0===o1) continue;
          for(let h=0;h<nh;h++){ const hb=hl[h]; let s=0; for(let m=o0;m<o1;m++) s+=ys[m]*RT[hb+yi[m]]; TMP[h]=s*pref; }
          for(let i=0;i<nab;i++){ let s=0; for(let k=xo[i],e=xo[i+1];k<e;k++) s+=xv[k]*TMP[xp[k]]; acc[i*ncd+j]+=s; } } } }
  }
  /* all two-electron integrals, stored once per symmetry-unique quartet: G[ij(ij+1)/2+kl], ij=i(i+1)/2+j */
  function eriG(B,progress){
    const n=B.n, sh=B.shells, ns=sh.length, np=n*(n+1)/2, G=new Float64Array(np*(np+1)/2), pd=[], Q=[];
    if(!BT) boysTable();
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const P=mkPair(sh[a],sh[b],1e-16); pd.push(P);
      const acc=new Float64Array(P.nf*P.nf); quartet(P,P,acc); let m=0; for(let i=0;i<P.nf;i++) m=Math.max(m,Math.abs(acc[i*P.nf+i])); Q.push(Math.sqrt(m)); }
    let done=0; const total=ns*(ns+1)/2; let acc=new Float64Array(1296);
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const ab=a*(a+1)/2+b, AB=pd[ab], fa=sh[a].f, fb=sh[b].f, nfb=fb.length;
      if(progress&&(done++%8===0)) progress(done/total);
      if(!AB.prims.length) continue;
      for(let c=0;c<=a;c++) for(let d=0;d<=c;d++){ const cd=c*(c+1)/2+d; if(cd>ab) continue;
        if(Q[ab]*Q[cd]<1e-12) continue;
        const CD=pd[cd], fc=sh[c].f, fd=sh[d].f, nfd=fd.length, ncd=CD.nf, tot=AB.nf*ncd;
        if(acc.length<tot) acc=new Float64Array(tot); else acc.fill(0,0,tot);
        quartet(AB,CD,acc);
        for(let i1=0;i1<fa.length;i1++){ const m=fa[i1].idx; for(let i2=0;i2<nfb;i2++){ const v=fb[i2].idx, mn=m>=v?m*(m+1)/2+v:v*(v+1)/2+m, o=(i1*nfb+i2)*ncd;
          for(let i3=0;i3<fc.length;i3++){ const l=fc[i3].idx; for(let i4=0;i4<nfd;i4++){ const s=fd[i4].idx, ls=l>=s?l*(l+1)/2+s:s*(s+1)/2+l;
            G[mn>=ls?mn*(mn+1)/2+ls:ls*(ls+1)/2+mn]=acc[o+i3*nfd+i4]; } } } }
      } }
    return G;
  }
  /* Coulomb matrix of Dj and exchange matrices of each density in Dk, from the packed integrals */
  function jkG(G,n,Dj,Dk){
    const np=n*(n+1)/2, dp=new Float64Array(np), jp=new Float64Array(np), J=new Float64Array(n*n), K=Dk.map(()=>new Float64Array(n*n));
    for(let i=0,ij=0;i<n;i++) for(let j=0;j<=i;j++,ij++) dp[ij]=Dj[i*n+j]*(i===j?1:2);
    for(let ij=0,q=0;ij<np;ij++){ let s=0; const dij=dp[ij]; for(let kl=0;kl<ij;kl++){ const g=G[q++]; s+=g*dp[kl]; jp[kl]+=g*dij; } jp[ij]+=s+G[q++]*dij; }
    for(let i=0,ij=0;i<n;i++) for(let j=0;j<=i;j++,ij++) J[i*n+j]=J[j*n+i]=jp[ij];
    if(Dk.length){ const nk=Dk.length; let q=0;
      for(let i=0;i<n;i++) for(let j=0;j<=i;j++) for(let k=0;k<=i;k++){ const lm=k===i?j:k;
        for(let l=0;l<=lm;l++){ let g=G[q++]; if(g===0) continue;
          if(i===j) g*=0.5; if(k===l) g*=0.5; if(i===k&&j===l) g*=0.5;
          for(let d=0;d<nk;d++){ const D=Dk[d], Kd=K[d]; Kd[i*n+k]+=D[j*n+l]*g; Kd[j*n+k]+=D[i*n+l]*g; Kd[i*n+l]+=D[j*n+k]*g; Kd[j*n+l]+=D[i*n+k]*g; } } }
      for(const Kd of K) for(let i=0;i<n;i++) for(let j=0;j<=i;j++){ const s=Kd[i*n+j]+Kd[j*n+i]; Kd[i*n+j]=Kd[j*n+i]=s; } }
    return {J,K};
  }
  /* symmetric eigenproblem by Householder reduction and implicit QL (after EISPACK tred2 and tql2) */
  function eigSym(Ain,n){
    const V=Float64Array.from(Ain), d=new Float64Array(n), e=new Float64Array(n);
    for(let j=0;j<n;j++) d[j]=V[(n-1)*n+j];
    for(let i=n-1;i>0;i--){ let scale=0, h=0; for(let k=0;k<i;k++) scale+=Math.abs(d[k]);
      if(scale===0){ e[i]=d[i-1]; for(let j=0;j<i;j++){ d[j]=V[(i-1)*n+j]; V[i*n+j]=0; V[j*n+i]=0; } }
      else{ for(let k=0;k<i;k++){ d[k]/=scale; h+=d[k]*d[k]; }
        let f=d[i-1], g=Math.sqrt(h); if(f>0) g=-g; e[i]=scale*g; h-=f*g; d[i-1]=f-g; for(let j=0;j<i;j++) e[j]=0;
        for(let j=0;j<i;j++){ f=d[j]; V[j*n+i]=f; g=e[j]+V[j*n+j]*f; for(let k=j+1;k<=i-1;k++){ g+=V[k*n+j]*d[k]; e[k]+=V[k*n+j]*f; } e[j]=g; }
        f=0; for(let j=0;j<i;j++){ e[j]/=h; f+=e[j]*d[j]; }
        const hh=f/(h+h); for(let j=0;j<i;j++) e[j]-=hh*d[j];
        for(let j=0;j<i;j++){ f=d[j]; g=e[j]; for(let k=j;k<=i-1;k++) V[k*n+j]-=f*e[k]+g*d[k]; d[j]=V[(i-1)*n+j]; V[i*n+j]=0; } }
      d[i]=h; }
    for(let i=0;i<n-1;i++){ V[(n-1)*n+i]=V[i*n+i]; V[i*n+i]=1; const h=d[i+1];
      if(h!==0){ for(let k=0;k<=i;k++) d[k]=V[k*n+i+1]/h;
        for(let j=0;j<=i;j++){ let g=0; for(let k=0;k<=i;k++) g+=V[k*n+i+1]*V[k*n+j]; for(let k=0;k<=i;k++) V[k*n+j]-=g*d[k]; } }
      for(let k=0;k<=i;k++) V[k*n+i+1]=0; }
    for(let j=0;j<n;j++){ d[j]=V[(n-1)*n+j]; V[(n-1)*n+j]=0; } V[(n-1)*n+n-1]=1; e[0]=0;
    for(let i=1;i<n;i++) e[i-1]=e[i]; e[n-1]=0;
    let f=0, tst1=0; const eps=2.220446049250313e-16;
    for(let l=0;l<n;l++){ tst1=Math.max(tst1,Math.abs(d[l])+Math.abs(e[l])); let m=l; while(m<n-1){ if(Math.abs(e[m])<=eps*tst1) break; m++; }
      if(m>l){ let iter=0;
        do{ iter++; let g=d[l], p=(d[l+1]-g)/(2*e[l]), r=Math.hypot(p,1); if(p<0) r=-r;
          d[l]=e[l]/(p+r); d[l+1]=e[l]*(p+r); const dl1=d[l+1]; let h=g-d[l]; for(let i=l+2;i<n;i++) d[i]-=h; f+=h;
          p=d[m]; let c=1, c2=1, c3=1, s=0, s2=0; const el1=e[l+1];
          for(let i=m-1;i>=l;i--){ c3=c2; c2=c; s2=s; g=c*e[i]; h=c*p; r=Math.hypot(p,e[i]); e[i+1]=s*r; s=e[i]/r; c=p/r; p=c*d[i]-s*g; d[i+1]=h+s*(c*g+s*d[i]);
            for(let k=0;k<n;k++){ h=V[k*n+i+1]; V[k*n+i+1]=s*V[k*n+i]+c*h; V[k*n+i]=c*V[k*n+i]-s*h; } }
          p=-s*s2*c3*el1*e[l]/dl1; e[l]=s*p; d[l]=c*p;
        }while(Math.abs(e[l])>eps*tst1&&iter<200); }
      d[l]+=f; e[l]=0; }
    const ord=[...Array(n).keys()].sort((i,j)=>d[i]-d[j]), w=new Float64Array(n), U=new Float64Array(n*n);
    ord.forEach((o,k)=>{ w[k]=d[o]; for(let i=0;i<n;i++) U[i*n+k]=V[i*n+o]; });
    return {w,U};
  }
  /* rectangular products: A is ra x ca, B is ca x cb */
  function mm(A,B,ra,ca,cb){ const C=new Float64Array(ra*cb); for(let i=0;i<ra;i++) for(let k=0;k<ca;k++){ const a=A[i*ca+k]; if(a===0) continue; const o=i*cb, p=k*cb; for(let j=0;j<cb;j++) C[o+j]+=a*B[p+j]; } return C; }
  function tp(A,r,c){ const C=new Float64Array(r*c); for(let i=0;i<r;i++) for(let j=0;j<c;j++) C[j*r+i]=A[i*c+j]; return C; }
  const dot=(A,B)=>{ let s=0; for(let i=0;i<A.length;i++) s+=A[i]*B[i]; return s; };
  /* ---- self-consistent field ---- */
  const XCDEF={ hf:{cx:1,label:"Hartree-Fock"}, lda:{cx:0,f:[["slater",1],["vwn5",1]],label:"LDA (Slater exchange, VWN5 correlation)"},
    pbe:{cx:0,gga:1,f:[["pbex",1],["pbec",1]],label:"PBE"}, b3lyp:{cx:0.2,gga:1,f:[["slater",0.08],["b88",0.72],["vwnrpa",0.19],["lyp",0.81]],label:"B3LYP (VWN-RPA form)"} };
  const NBF_MAX=128;
  function orthX(S,n){ const es=eigSym(S,n), keep=[]; for(let k=0;k<n;k++) if(es.w[k]>1e-7) keep.push(k); const m=keep.length, X=new Float64Array(n*m);
    keep.forEach((k,c)=>{ const f=1/Math.sqrt(es.w[k]); for(let i=0;i<n;i++) X[i*m+c]=es.U[i*n+k]*f; }); return {X,m}; }
  function diagF(F,X,n,m){ const Fp=mm(mm(tp(X,n,m),F,m,n,n),X,m,n,m), ef=eigSym(Fp,m); return {eps:ef.w,C:mm(X,ef.U,n,m,m)}; }
  function densOf(C,n,m,occ){ const D=new Float64Array(n*n);
    for(let i=0;i<occ.length;i++){ const f=occ[i]; if(!f) continue; for(let a=0;a<n;a++){ const ca=C[a*m+i]*f; if(ca===0) continue; const o=a*n; for(let b=0;b<n;b++) D[o+b]+=ca*C[b*m+i]; } } return D; }
  /* starting density: each atom solved alone with its ground configuration spread evenly over the subshell (spherical atom) */
  const AUF=[[1,0],[2,0],[2,1],[3,0],[3,1],[4,0],[3,2],[4,1],[5,0],[4,2],[5,1],[6,0]], atomCache={};
  function atomGuess(Z,name,pure){
    const key=name+"|"+Z+"|"+(pure?1:0); if(atomCache[key]) return atomCache[key];
    const at=[{Z,x:0,y:0,z:0}], B=buildBasisG(at,name,true), n=B.n, I=oneElG(B,at), G=eriG(B), {X,m}=orthX(I.S,n), H=new Float64Array(n*n);
    for(let i=0;i<n*n;i++) H[i]=I.T[i]+I.V[i];
    const ne=[0,0,0]; let left=Z; for(const [,l] of AUF){ const c=Math.min(left,2*(2*l+1)); ne[l]+=c; left-=c; if(!left) break; }
    let D=new Float64Array(n*n), F=H;
    for(let it=0;it<80;it++){ const {C}=diagF(F,X,n,m), occ=new Float64Array(m), rem=ne.slice(), cnt=[0,0,0], share=[0,0,0];
      for(let i=0;i<m;i++){ let best=0, l=0; for(let a=0;a<n;a++){ const c=Math.abs(C[a*m+i]); if(c>best){ best=c; l=B.funcs[a].l; } }
        if(cnt[l]%(2*l+1)===0){ share[l]=Math.min(2,rem[l]/(2*l+1)); rem[l]-=share[l]*(2*l+1); } cnt[l]++; occ[i]=share[l]; }
      const Dn=densOf(C.map((c,q)=>c*Math.sqrt(occ[q%m])),n,m,Array(m).fill(1)); let ch=0;
      for(let i=0;i<n*n;i++){ const v=it?0.5*D[i]+0.5*Dn[i]:Dn[i]; ch=Math.max(ch,Math.abs(v-D[i])); D[i]=v; }
      if(ch<1e-7) break;
      const jk=jkG(G,n,D,[D]); F=new Float64Array(n*n); for(let i=0;i<n*n;i++) F[i]=H[i]+jk.J[i]-0.5*jk.K[0][i]; }
    let out=D, no=n;
    if(!pure&&B.funcs.some(f=>f.l===2)){ const Bc=buildBasisG(at,name,false); no=Bc.n; const Tm=new Float64Array(no*n);   // pure functions written in the Cartesian ones
      let pi=0, ci=0;
      B.shells.forEach((sp,si)=>{ const sc=Bc.shells[si]; sp.cols.forEach((col,k)=>{ const cc=sc.cols[k];
        if(col.l<2){ for(let q=0;q<2*col.l+1;q++) Tm[(ci+q)*n+pi+q]=1; pi+=2*col.l+1; ci+=2*col.l+1; }
        else{ const f=col.co[0]/cc.co[0]; ANG.dp.forEach((terms,q)=>{ for(const t of terms){ const k2=ANG.dc.findIndex(c=>c[0][0]===t[0]&&c[0][1]===t[1]&&c[0][2]===t[2]); Tm[(ci+k2)*n+pi+q]=t[3]*f/ANG.dc[k2][0][3]; } }); pi+=5; ci+=6; } }); });
      out=mm(mm(Tm,D,no,n,n),tp(Tm,no,n),no,n,no); }
    return atomCache[key]={D:out,n:no};
  }
  function sadGuess(atoms,B){ const n=B.n, D=new Float64Array(n*n); let o=0;
    for(const at of atoms){ const g=atomGuess(at.Z,B.name,B.pure); for(let i=0;i<g.n;i++) for(let j=0;j<g.n;j++) D[(o+i)*n+o+j]=g.D[i*g.n+j]; o+=g.n; } return D; }
  function solveLinF(M,rhs,m){ return solveLin(M,rhs,m); }
  function parseMethod(opts,atoms){
    let method=String(opts.method||"hf").toLowerCase(), mp2=false, unres=opts.unrestricted;
    if(method==="rhf"){ method="hf"; if(unres===undefined) unres=false; } else if(method==="uhf"){ method="hf"; unres=true; }
    else if(method==="mp2"||method==="rmp2"){ method="hf"; mp2=true; } else if(method==="ump2"){ method="hf"; mp2=true; unres=true; }
    else if(method==="svwn"||method==="lsda") method="lda";
    const xc=XCDEF[method]; if(!xc) throw new Error("unknown method "+opts.method);
    const charge=opts.charge|0, Ne=atoms.reduce((a,x)=>a+x.Z,0)-charge; if(Ne<1) throw new Error("no electrons");
    const mult=opts.mult||(Ne%2?2:1), na=(Ne+mult-1)/2, nb=Ne-na;
    if(mult<1||na!==Math.floor(na)||nb<0) throw new Error("spin multiplicity "+mult+" is impossible with "+Ne+" electrons");
    if(unres===undefined) unres=na!==nb; if(!unres&&na!==nb) throw new Error("open shell: the restricted method needs paired electrons");
    return {method,mp2,unres,xc,charge,Ne,mult,na,nb};
  }
  function solveG(atoms,opts,progress){
    opts=opts||{}; const name=String(opts.basis||"sto-3g").toLowerCase(), pm=parseMethod(opts,atoms), {method,unres,xc,Ne,na,nb}=pm, cx=xc.cx;
    const B=buildBasisG(atoms,name,opts.pure), n=B.n;
    if(n>(opts.maxBasis||NBF_MAX)) throw new Error("too large: "+n+" basis functions (limit "+(opts.maxBasis||NBF_MAX)+")");
    if(!BT) boysTable();
    const pInt=xc.f?0.3:0.8, t0=Date.now(), {S,T,V,DP}=oneElG(B,atoms), G=eriG(B,progress?f=>progress(f*pInt):null), t1=Date.now();   // progress: integrals first, then the iterations
    const H=new Float64Array(n*n); for(let i=0;i<n*n;i++) H[i]=T[i]+V[i];
    let Enuc=0; for(let i=0;i<atoms.length;i++) for(let j=0;j<i;j++) Enuc+=atoms[i].Z*atoms[j].Z/Math.hypot(atoms[i].x-atoms[j].x,atoms[i].y-atoms[j].y,atoms[i].z-atoms[j].z);
    const {X,m}=orthX(S,n), Xt=tp(X,n,m); if(na>m) throw new Error("not enough basis functions for the electrons");
    const grid=xc.f?makeGrid(atoms,opts.grid===undefined?GRID_DEFAULT:opts.grid):null;
    const occA=Array(na).fill(1), occB=Array(nb).fill(1), d0=opts.D0;
    let Da, Db, Ca=null, Cb=null, epsA=null, epsB=null;
    if(d0&&d0.Da&&d0.Da.length===n*n){ Da=Float64Array.from(d0.Da); Db=Float64Array.from(d0.Db||d0.Da); }
    else{ const D=sadGuess(atoms,B); Da=D.map(v=>0.5*v); Db=Da; }
    let still=0, Fa=null, Fb=null, Eold=0, Etot=0, E1=0, EJ=0, EK=0, Exc=0, nelGrid=null, conv=false, iters=0, first=!(d0&&d0.Da); const hist=[], maxit=opts.maxit||150, etol=opts.etol||1e-9, dtol=opts.dtol||1e-6;
    const fock=()=>{ const Dt=new Float64Array(n*n); for(let i=0;i<n*n;i++) Dt[i]=Da[i]+Db[i];
      const jk=jkG(G,n,Dt,cx?(unres?[Da,Db]:[Da]):[]), Ka=cx?jk.K[0]:null, Kb=cx?(unres?jk.K[1]:Ka):null;
      let Va=null, Vb=null; Exc=0; if(grid){ const r=xcBuild(B,grid,Da,unres?Db:null,xc); Exc=r.E; Va=r.Va; Vb=r.Vb; nelGrid=r.N; }
      Fa=new Float64Array(n*n); Fb=unres?new Float64Array(n*n):Fa;
      for(let i=0;i<n*n;i++){ const f=H[i]+jk.J[i]; Fa[i]=f-(cx?cx*Ka[i]:0)+(Va?Va[i]:0); if(unres) Fb[i]=f-(cx?cx*Kb[i]:0)+(Vb?Vb[i]:0); }
      E1=dot(Dt,H); EJ=0.5*dot(Dt,jk.J); EK=cx?-0.5*cx*(dot(Da,Ka)+dot(Db,Kb)):0; Etot=E1+EJ+EK+Exc+Enuc; };
    const errOf=(F,D)=>{ const FDS=mm(mm(F,D,n,n,n),S,n,n,n), e=new Float64Array(n*n); for(let i=0;i<n;i++) for(let j=0;j<n;j++) e[i*n+j]=FDS[i*n+j]-FDS[j*n+i]; return mm(mm(Xt,e,m,n,n),X,m,n,m); };
    /* shift: raise the empty orbitals by this much (hartree) before each diagonalisation, F + shift (S - S D S), and do not
       extrapolate: the rescue for a field that has not settled (level shifting, Saunders and Hillier, Int. J. Quantum Chem. 7, 699 (1973)) */
    const shifted=(F,Ds,b)=>{ const SDS=mm(mm(S,Ds,n,n,n),S,n,n,n), o=new Float64Array(n*n); for(let i=0;i<n*n;i++) o[i]=F[i]+b*(S[i]-SDS[i]); return o; };
    const iterate=(maxit,shift)=>{
    for(let it=0;it<maxit;it++){ iters++; fock(); if(progress) progress(pInt+(1-pInt)*(it+1)/(it+4));
      const ea=errOf(Fa,Da), eb=unres?errOf(Fb,Db):null; let emax=0; for(let i=0;i<m*m;i++){ emax=Math.max(emax,Math.abs(ea[i])); if(eb) emax=Math.max(emax,Math.abs(eb[i])); }
      if(opts.trace) opts.trace(it,Etot,emax);
      /* converged when energy and orbital gradient are both steady; with a grid a spatially degenerate open shell keeps a small residual, so a steady energy over three steps is accepted too */
      const dE=Math.abs(Etot-Eold); still=dE<etol?still+1:0;
      if(!first&&dE<etol&&(emax<dtol||(still>=3&&emax<30*dtol))){ conv=true; break; } Eold=Etot;
      let Ga=Fa, Gb=Fb;
      if(!first&&!shift){ hist.push({Fa,Fb,ea,eb}); if(hist.length>8) hist.shift();
        for(;;){ const k=hist.length; if(k<2) break; const M=[], rhs=[]; let sc=0;
          for(let i=0;i<k;i++){ M.push([]); for(let j=0;j<k;j++) M[i].push(dot(hist[i].ea,hist[j].ea)+(eb?dot(hist[i].eb,hist[j].eb):0)); sc=Math.max(sc,M[i][i]); }
          for(let i=0;i<k;i++){ for(let j=0;j<k;j++) M[i][j]/=sc; M[i].push(-1); rhs.push(0); }
          M.push(Array(k).fill(-1).concat([0])); rhs.push(-1); const c=solveLin(M,rhs,k+1);
          if(!c||c.slice(0,k).some(v=>!(Math.abs(v)<50))){ hist.shift(); continue; }       // ill-conditioned: forget the oldest step and try again
          Ga=new Float64Array(n*n); Gb=unres?new Float64Array(n*n):Ga; for(let i=0;i<k;i++){ const h=hist[i], ci=c[i]; for(let q=0;q<n*n;q++){ Ga[q]+=ci*h.Fa[q]; if(unres) Gb[q]+=ci*h.Fb[q]; } }
          break; } }
      if(shift){ Ga=shifted(Ga,Da,shift); Gb=unres?shifted(Gb,Db,shift):Ga; }
      let r=diagF(Ga,X,n,m); Ca=r.C; epsA=r.eps;
      if(unres){ r=diagF(Gb,X,n,m); Cb=r.C; epsB=r.eps;
        if(first&&opts.mix&&na===nb&&na<m){ const h=na-1, l=na, c=Math.SQRT1_2;       // break the spin symmetry: mix the highest filled and lowest empty orbital, opposite ways for the two spins
          Ca=Float64Array.from(Ca); Cb=Float64Array.from(Cb);
          for(let a=0;a<n;a++){ const x=Ca[a*m+h], y=Ca[a*m+l]; Ca[a*m+h]=c*(x+y); Ca[a*m+l]=c*(y-x); const u=Cb[a*m+h], w=Cb[a*m+l]; Cb[a*m+h]=c*(u-w); Cb[a*m+l]=c*(w+u); } } }
      else{ Cb=Ca; epsB=epsA; }
      Da=densOf(Ca,n,m,occA); Db=unres?densOf(Cb,n,m,occB):Da; first=false; } };
    iterate(maxit,0);
    if(!conv&&!opts.noRescue){ hist.length=0; still=0; iterate(400,0.5);      // not settled: start again from where it got to, with the empty orbitals shifted up
      if(conv){ const off=(F,Ds,occ)=>{ const d=densOf(diagF(F,X,n,m).C,n,m,occ); let e=0; for(let i=0;i<n*n;i++) e=Math.max(e,Math.abs(d[i]-Ds[i])); return e; };      // a shifted field can settle with an empty level below a filled one:
        if(off(Fa,Da,occA)>1e-4||(unres&&off(Fb,Db,occB)>1e-4)) conv=false; } }      // then the density is not the lowest filling of its own field, and the solution does not count

    const t2=Date.now();
    if(opts.light&&!pm.mp2) return {Etot,conv,n,D0:{Da,Db},Da,Db,B,S};
    /* orbitals and energies of the final, unextrapolated Fock matrix */
    let r=diagF(Fa,X,n,m); Ca=r.C; epsA=r.eps; if(unres){ r=diagF(Fb,X,n,m); Cb=r.C; epsB=r.eps; } else{ Cb=Ca; epsB=epsA; }
    const D=new Float64Array(n*n); for(let i=0;i<n*n;i++) D[i]=Da[i]+Db[i];
    const R={B,n,m,nocc:na,nalpha:na,nbeta:nb,Ne,charge:pm.charge,mult:pm.mult,unrestricted:unres,method,basis:name,C:Ca,Cb,D,Da,Db,D0:{Da,Db},eps:epsA,epsB,Etot,Escf:Etot,Enuc,E1,EJ,EK,Exc,conv,iters,S,
      tInt:t1-t0,tScf:t2-t1,general:true,label:(xc.f?(unres?"unrestricted ":"")+xc.label:(unres?"unrestricted ":"restricted ")+xc.label)+" / "+BASIS[name].name};
    if(grid){ R.gridPoints=grid.n; R.gridElectrons=nelGrid; }
    properties(R,atoms,DP);
    if(pm.mp2){ if(!conv) throw new Error("did not converge"); const e=mp2G(G,R); R.Emp2=e.E; R.Emp2ss=e.ss; R.Emp2os=e.os; R.Etot=R.Escf+e.E; R.label=(unres?"unrestricted ":"")+"MP2 / "+BASIS[name].name; R.method="mp2"; R.tMp2=Date.now()-t2; }
    if(opts.light) return {Etot:R.Etot,conv,n,D0:{Da,Db},Da,Db,B,S};      // MP2: the light result carries the MP2 energy too
    if(opts.keepG) R.G=G;
    return R;
  }
  /* Mulliken charges and spin populations, orbital make-up, dipole moment, <S^2> */
  function properties(R,atoms,DP){
    const {B,n,m,C,Cb,D,Da,Db,S,nalpha:na,nbeta:nb}=R, charges=atoms.map(a=>a.Z), spins=atoms.map(()=>0), DS=mm(D,S,n,n,n), DSs=mm(Da.map((v,i)=>v-Db[i]),S,n,n,n);
    for(let a=0;a<n;a++){ charges[B.funcs[a].atom]-=DS[a*n+a]; spins[B.funcs[a].atom]+=DSs[a*n+a]; }
    const compOf=Cm=>{ const SC=mm(S,Cm,n,n,m), comp=[]; for(let i=0;i<m;i++){ const by={}; for(let a=0;a<n;a++){ const f=B.funcs[a], k=f.atom+"|"+f.lab; by[k]=(by[k]||0)+Cm[a*m+i]*SC[a*m+i]; } comp.push(by); } return comp; };
    R.charges=charges; R.spins=spins; R.comp=compOf(C); if(R.unrestricted) R.compB=compOf(Cb);
    const dv=[0,0,0]; atoms.forEach(a=>{ dv[0]+=a.Z*a.x; dv[1]+=a.Z*a.y; dv[2]+=a.Z*a.z; });
    for(let d=0;d<3;d++) dv[d]-=dot(D,DP[d]);
    R.dipoleVec=dv.map(v=>v*2.541746); R.dipole=Math.hypot(dv[0],dv[1],dv[2])*2.541746;
    const mq=[0,0,0]; atoms.forEach((a,i)=>{ mq[0]+=charges[i]*a.x; mq[1]+=charges[i]*a.y; mq[2]+=charges[i]*a.z; }); R.dipoleQ=mq.map(v=>v*2.541746);      // the Mulliken charges as point charges
    const sz=(na-nb)/2; let s2=sz*(sz+1)+nb;
    if(R.unrestricted){ const SCb=mm(S,Cb,n,n,m); for(let i=0;i<na;i++) for(let j=0;j<nb;j++){ let o=0; for(let a=0;a<n;a++) o+=C[a*m+i]*SCb[a*m+j]; s2-=o*o; } } else s2=0;
    R.S2=s2;
  }
  /* ---- numerical integration grid for density functional theory ----
     Radial points: Treutler and Ahlrichs, J. Chem. Phys. 102, 346 (1995), mapping M4. Angular points: Lebedev and Laikov,
     Doklady Mathematics 59, 477 (1999). Atomic cells: Becke, J. Chem. Phys. 88, 2547 (1988), with the size adjustment of
     Treutler and Ahlrichs on Bragg-Slater radii (Slater, J. Chem. Phys. 41, 3199 (1964)). Fewer angular points near the
     nucleus, by the rule used in NWChem and PySCF. Levels 0 to 3 are the same grids as PySCF levels 0 to 3. */
  const GRID_DEFAULT="auto";     // level 1 for H to Ne, level 2 for Na to Ar, level 3 beyond: keeps the grid error of the total energy near 1e-5 hartree
  const RADG=[[10,15,20,30,35],[30,40,50,60,65],[40,60,65,75,80],[50,75,80,90,95]], ANGG=[[50,86,110,110,110],[110,194,194,194,194],[194,302,302,302,302],[302,302,434,434,434]];
  const LEBN=[38,50,74,86,110,146,170,194,230,266,302,350,434], PRUNE=[[0.25,0.5,1.0,4.5],[0.1667,0.5,0.9,3.5],[0.1,0.4,0.8,2.5]], lebCache={};
  function lebedev(nang){ if(lebCache[nang]) return lebCache[nang]; const o=LEBEDEV[nang], pts=[]; if(!o) throw new Error("no angular grid with "+nang+" points");
    for(let k=0;k<o.length;k+=3){ const a=o[k], b=o[k+1], w=o[k+2], c2=1-a*a-b*b, c=c2<1e-13?0:Math.sqrt(c2), seen=new Set();
      for(const p of [[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]]) for(let s=0;s<8;s++){ const x=(s&1?-1:1)*p[0]+0, y=(s&2?-1:1)*p[1]+0, z=(s&4?-1:1)*p[2]+0, key=x.toFixed(9)+","+y.toFixed(9)+","+z.toFixed(9);
        if(!seen.has(key)){ seen.add(key); pts.push(x,y,z,w); } } }
    return lebCache[nang]=Float64Array.from(pts); }
  const periodOf=Z=>Z<=2?0:Z<=10?1:Z<=18?2:Z<=36?3:4;
  function makeGrid(atoms,spec){
    const fixed=typeof spec==="number"?Math.max(0,Math.min(3,spec|0)):null, auto=spec==="auto"||spec==null, xs=[], ys=[], zs=[], ws=[], own=[], na=atoms.length;
    atoms.forEach((at,ia)=>{ const per=periodOf(at.Z), lvl=auto?Math.min(3,Math.max(1,per)):fixed, nr=lvl!==null?RADG[lvl][per]:spec.rad, nang=lvl!==null?ANGG[lvl][per]:spec.ang, prune=lvl!==null||!!spec.prune;
      const step=PI/(nr+1), ln2=TAXI[at.Z]/Math.LN2, idx=LEBN.indexOf(nang), lebL=nang===50?[1,2,2,2,1]:[1,3,idx-1,idx,idx-1], al=PRUNE[Math.min(per,2)], rat=BRAGG[at.Z];
      for(let i=0;i<nr;i++){ const x=Math.cos((i+1)*step), r=-ln2*Math.pow(1+x,0.6)*Math.log((1-x)/2), dr=step*Math.sin((i+1)*step)*ln2*Math.pow(1+x,0.6)*(-0.6/(1+x)*Math.log((1-x)/2)+1/(1-x));
        let ang=nang; if(prune&&nang>=50){ let pl=0; for(let k=0;k<4;k++) if(r/rat>al[k]) pl++; ang=LEBN[lebL[pl]]; }
        const lg=lebedev(ang), vol=4*PI*r*r*dr;
        for(let k=0;k<lg.length;k+=4){ xs.push(at.x+r*lg[k]); ys.push(at.y+r*lg[k+1]); zs.push(at.z+r*lg[k+2]); ws.push(vol*lg[k+3]); own.push(ia); } } });
    const n=ws.length, x=Float64Array.from(xs), y=Float64Array.from(ys), z=Float64Array.from(zs), w=Float64Array.from(ws);
    if(na>1){ const A=new Float64Array(na*na), Rinv=new Float64Array(na*na), P=new Float64Array(na), dist=new Float64Array(na), rad=atoms.map(a=>Math.sqrt(BRAGG[a.Z]));
      for(let i=0;i<na;i++) for(let j=0;j<na;j++) if(i!==j){ A[i*na+j]=Math.max(-0.5,Math.min(0.5,0.25*(rad[j]/rad[i]-rad[i]/rad[j]))); Rinv[i*na+j]=1/Math.hypot(atoms[i].x-atoms[j].x,atoms[i].y-atoms[j].y,atoms[i].z-atoms[j].z); }
      for(let p=0;p<n;p++){ for(let i=0;i<na;i++){ P[i]=1; dist[i]=Math.hypot(x[p]-atoms[i].x,y[p]-atoms[i].y,z[p]-atoms[i].z); }
        for(let i=1;i<na;i++) for(let j=0;j<i;j++){ let g=(dist[i]-dist[j])*Rinv[i*na+j]; g+=A[i*na+j]*(1-g*g); g=(3-g*g)*g*0.5; g=(3-g*g)*g*0.5; g=(3-g*g)*g*0.5; P[i]*=0.5*(1-g); P[j]*=0.5*(1+g); }
        let s=0; for(let i=0;i<na;i++) s+=P[i]; w[p]*=P[own[p]]/s; } }
    return {n,x,y,z,w};
  }
  /* basis functions and their gradients at a point; returns how many are not negligible and lists them in sig */
  const EXPB=new Float64Array(32);
  function shellCut(B){ for(const sh of B.shells){ let r=40; for(;r>0.5;r-=0.25){ let b=0; for(const col of sh.cols){ let s=0; for(let k=0;k<sh.np;k++) s+=Math.abs(col.co[k])*Math.exp(-sh.exps[k]*r*r); b=Math.max(b,s*Math.pow(r,col.l)); } if(b>1e-10) break; } sh.rc2=(r+0.25)*(r+0.25); } B.cut=true; }
  function aoPoint(B,x,y,z,chi,gx,gy,gz,sig){
    let ns=0; const shs=B.shells, pure=B.pure, r3=1/S3;
    for(let s=0;s<shs.length;s++){ const sh=shs[s], dx=x-sh.c[0], dy=y-sh.c[1], dz=z-sh.c[2], r2=dx*dx+dy*dy+dz*dz; if(r2>sh.rc2) continue;
      const ex=sh.exps, np=sh.np, cols=sh.cols; for(let k=0;k<np;k++) EXPB[k]=Math.exp(-ex[k]*r2);
      let i=sh.i0;
      for(let c=0;c<cols.length;c++){ const col=cols[c], co=col.co; let R=0, dR=0; for(let k=0;k<np;k++){ const t=co[k]*EXPB[k]; R+=t; dR-=2*ex[k]*t; }
        if(col.l===0){ chi[i]=R; gx[i]=dR*dx; gy[i]=dR*dy; gz[i]=dR*dz; sig[ns++]=i++; }
        else if(col.l===1){ const a=dR*dx, b=dR*dy, d=dR*dz;
          chi[i]=R*dx; gx[i]=R+a*dx; gy[i]=a*dy; gz[i]=a*dz; sig[ns++]=i++;
          chi[i]=R*dy; gx[i]=b*dx; gy[i]=R+b*dy; gz[i]=b*dz; sig[ns++]=i++;
          chi[i]=R*dz; gx[i]=d*dx; gy[i]=d*dy; gz[i]=R+d*dz; sig[ns++]=i++; }
        else{ const put=(f,fx,fy,fz)=>{ const g=dR*f; chi[i]=R*f; gx[i]=R*fx+g*dx; gy[i]=R*fy+g*dy; gz[i]=R*fz+g*dz; sig[ns++]=i++; };
          if(pure){ put(dx*dy,dy,dx,0); put(dy*dz,0,dz,dy); put((2*dz*dz-dx*dx-dy*dy)*0.5*r3,-dx*r3,-dy*r3,2*dz*r3); put(dx*dz,dz,0,dx); put(0.5*(dx*dx-dy*dy),dx,-dy,0); }
          else{ put(dx*dx*r3,2*dx*r3,0,0); put(dx*dy,dy,dx,0); put(dx*dz,dz,0,dx); put(dy*dy*r3,0,2*dy*r3,0); put(dy*dz,0,dz,dy); put(dz*dz*r3,0,0,2*dz*r3); } } } }
    return ns;
  }
  /* ---- exchange-correlation functionals, spin-polarised. o = [energy per volume, d/d rho_a, d/d rho_b, d/d sigma_aa, d/d sigma_ab, d/d sigma_bb]
     Slater exchange: Dirac, Proc. Camb. Phil. Soc. 26, 376 (1930). VWN: Vosko, Wilk and Nusair, Can. J. Phys. 58, 1200 (1980)
     (form V, and the RPA fit used inside B3LYP). PW92: Perdew and Wang, Phys. Rev. B 45, 13244 (1992).
     PBE: Perdew, Burke and Ernzerhof, Phys. Rev. Lett. 77, 3865 (1996). B88: Becke, Phys. Rev. A 38, 3098 (1988).
     LYP: Lee, Yang and Parr, Phys. Rev. B 37, 785 (1988), in the form of Miehlich, Savin, Stoll and Preuss, Chem. Phys. Lett. 157, 200 (1989).
     B3LYP: Stephens, Devlin, Chabalowski and Frisch, J. Phys. Chem. 98, 11623 (1994). ---- */
  const CXS=1.5*Math.cbrt(3/(4*PI)), FZD=2*Math.cbrt(2)-2, FZ2=1.709920934161365617563962776245, ZMAX=1-1e-12;
  function fSlater(w,ra,rb,o){ if(ra>1e-20){ const c=Math.cbrt(ra); o[0]-=w*CXS*ra*c; o[1]-=w*CXS*4/3*c; } if(rb>1e-20){ const c=Math.cbrt(rb); o[0]-=w*CXS*rb*c; o[2]-=w*CXS*4/3*c; } }
  const VWN5P=[[0.0310907,-0.10498,3.72744,12.9352],[0.01554535,-0.325,7.06042,18.0578],[-1/(6*PI*PI),-0.0047584,1.13107,13.0045]];
  const VWNRP=[[0.0310907,-0.409286,13.0720,42.7198],[0.01554535,-0.743294,20.1231,101.578]];
  const VW=[0,0];
  function vwnG(P,x){ const A=P[0], x0=P[1], b=P[2], c=P[3], X=x*x+b*x+c, X0=x0*x0+b*x0+c, Q=Math.sqrt(4*c-b*b), at=Math.atan(Q/(2*x+b)), k=b*x0/X0, qq=Q*Q+(2*x+b)*(2*x+b);
    VW[0]=A*(Math.log(x*x/X)+2*b/Q*at-k*(Math.log((x-x0)*(x-x0)/X)+2*(b+2*x0)/Q*at));
    VW[1]=A*(2/x-(2*x+b)/X-4*b/qq-k*(2/(x-x0)-(2*x+b)/X-4*(b+2*x0)/qq)); }
  function fVWN(w,rpa,ra,rb,o){
    const rho=ra+rb, rs=Math.cbrt(3/(4*PI*rho)), x=Math.sqrt(rs), z=Math.max(-ZMAX,Math.min(ZMAX,(ra-rb)/rho)), P=rpa?VWNRP:VWN5P;
    vwnG(P[0],x); const eP=VW[0], dP=VW[1]; vwnG(P[1],x); const eF=VW[0], dF=VW[1];
    const op=Math.cbrt(1+z), om=Math.cbrt(1-z), fz=((1+z)*op+(1-z)*om-2)/FZD, dfz=4/3*(op-om)/FZD, z3=z*z*z, z4=z3*z; let ec, dx, dz;
    if(rpa){ ec=eP+(eF-eP)*fz; dx=dP+(dF-dP)*fz; dz=(eF-eP)*dfz; }
    else{ vwnG(P[2],x); const ac=VW[0], dac=VW[1], f2=4/(9*(Math.cbrt(2)-1));
      ec=eP+ac*fz/f2*(1-z4)+(eF-eP)*fz*z4; dx=dP+dac*fz/f2*(1-z4)+(dF-dP)*fz*z4; dz=ac/f2*(dfz*(1-z4)-4*z3*fz)+(eF-eP)*(dfz*z4+4*z3*fz); }
    const drs=dx/(2*x); o[0]+=w*rho*ec; o[1]+=w*(ec-rs/3*drs+(1-z)*dz); o[2]+=w*(ec-rs/3*drs-(1+z)*dz);
  }
  const PWP=[[0.0310907,0.21370,7.5957,3.5876,1.6382,0.49294],[0.01554535,0.20548,14.1189,6.1977,3.3662,0.62517],[0.0168869,0.11125,10.357,3.6231,0.88026,0.49671]];
  function pwG(P,rs){ const A=P[0], a1=P[1], x=Math.sqrt(rs), q0=-2*A*(1+a1*rs), q1=2*A*(P[2]*x+P[3]*rs+P[4]*rs*x+P[5]*rs*rs), q1p=A*(P[2]/x+2*P[3]+3*P[4]*x+4*P[5]*rs), lg=Math.log(1+1/q1);
    VW[0]=q0*lg; VW[1]=-2*A*a1*lg-q0*q1p/(q1*q1+q1); }
  const PBE_B=0.06672455060314922, PBE_G=(1-Math.LN2)/(PI*PI), PBE_K=0.804, PBE_MU=PBE_B*PI*PI/3;
  function fPBEc(w,ra,rb,sig,o){
    const rho=ra+rb, rs=Math.cbrt(3/(4*PI*rho)), z=Math.max(-ZMAX,Math.min(ZMAX,(ra-rb)/rho));
    pwG(PWP[0],rs); const e0=VW[0], d0=VW[1]; pwG(PWP[1],rs); const e1=VW[0], d1=VW[1]; pwG(PWP[2],rs); const ac=-VW[0], dac=-VW[1];
    const op=Math.cbrt(1+z), om=Math.cbrt(1-z), fz=((1+z)*op+(1-z)*om-2)/FZD, dfz=4/3*(op-om)/FZD, z3=z*z*z, z4=z3*z;
    const u=e0+ac*fz/FZ2*(1-z4)+(e1-e0)*fz*z4, urs=d0+dac*fz/FZ2*(1-z4)+(d1-d0)*fz*z4, uz=ac/FZ2*(dfz*(1-z4)-4*z3*fz)+(e1-e0)*(dfz*z4+4*z3*fz);
    const phi=0.5*(op*op+om*om), dphi=(1/op-1/om)/3, g3=PBE_G*phi*phi*phi, bg=PBE_B/PBE_G, kF=Math.cbrt(3*PI*PI*rho);
    const Ts=PI/(16*phi*phi*kF*rho*rho), Tt=sig*Ts, ex=Math.exp(-u/g3), A=bg/(ex-1), N=1+A*Tt, Dn=1+A*Tt+A*A*Tt*Tt, W=Tt*N/Dn, Hh=g3*Math.log(1+bg*W);
    const HW=PBE_B*phi*phi*phi/(1+bg*W), WT=((1+2*A*Tt)*Dn-Tt*N*(A+2*A*A*Tt))/(Dn*Dn), WA=(Tt*Tt*Dn-Tt*N*(Tt+2*A*Tt*Tt))/(Dn*Dn);
    const Au=bg*ex/((ex-1)*(ex-1)*g3), Aphi=-bg*ex/((ex-1)*(ex-1))*3*u/(PBE_G*phi*phi*phi*phi);
    const Hu=HW*WA*Au, Hphi=3*PBE_G*phi*phi*Math.log(1+bg*W)+HW*WA*Aphi+HW*WT*(-2*Tt/phi), HT=HW*WT;
    const common=u+Hh+(1+Hu)*(-rs/3*urs)+HT*(-7/3*Tt), zpart=(1+Hu)*uz+Hphi*dphi;
    o[0]+=w*rho*(u+Hh); o[1]+=w*(common+(1-z)*zpart); o[2]+=w*(common-(1+z)*zpart);
    const vs=w*rho*HT*Ts; o[3]+=vs; o[4]+=2*vs; o[5]+=vs;
  }
  function fPBEx1(w,r,s,o,ir,is){ if(r<1e-20) return; const nn=2*r, c=Math.cbrt(3*PI*PI*nn), exu=-0.75*Math.cbrt(3/PI)*Math.cbrt(nn), den=1/(c*c*nn*nn), s2=s*den, q=1/(1+PBE_MU*s2/PBE_K), F=1+PBE_K-PBE_K*q, Fp=PBE_MU*q*q;
    o[0]+=w*0.5*nn*exu*F; o[ir]+=w*4/3*exu*(F-2*s2*Fp); o[is]+=w*0.5*nn*exu*Fp*den; }
  function fB881(w,r,s,o,ir,is){ if(r<1e-20) return; const be=0.0042, c=Math.cbrt(r), r43=r*c, x=Math.sqrt(s)/r43, as=Math.asinh(x), Dn=1+6*be*x*as, g=x*x/Dn, gpx=(2*Dn-x*(6*be*as+6*be*x/Math.sqrt(1+x*x)))/(Dn*Dn);
    o[0]-=w*r43*(CXS+be*g); o[ir]-=w*4/3*c*(CXS+be*(g-x*x*gpx)); o[is]-=w*be*gpx/(2*r43); }
  function fLYP(w,ra,rb,saa,sab,sbb,o){
    const a=0.04918, b=0.132, c=0.2533, d=0.349, rho=ra+rb, r=1/Math.cbrt(rho), den=1+d*r, CF=0.3*Math.pow(3*PI*PI,2/3), c83=Math.pow(2,11/3)*CF;
    const om=Math.exp(-c*r)/den*Math.pow(rho,-11/3), dl=c*r+d*r/den, omp=om*(c*r+d*r/den-11)/(3*rho), dlp=-r/(3*rho)*(c+d/(den*den));
    const sg=saa+2*sab+sbb, F1=4*ra*rb/(rho*den), mix=(ra*saa+rb*sbb)/rho;
    const Br=c83*(Math.pow(ra,8/3)+Math.pow(rb,8/3))+(47/18-7*dl/18)*sg-(2.5-dl/18)*(saa+sbb)-(dl-11)/9*mix;
    const K=ra*rb*Br-2/3*rho*rho*sg+(2/3*rho*rho-ra*ra)*sbb+(2/3*rho*rho-rb*rb)*saa;
    const dB=dlp*(-7*sg/18+(saa+sbb)/18-mix/9), Bra=c83*8/3*Math.pow(ra,5/3)+dB-(dl-11)/9*(saa/rho-mix/rho), Brb=c83*8/3*Math.pow(rb,5/3)+dB-(dl-11)/9*(sbb/rho-mix/rho);
    const Ka=rb*Br+ra*rb*Bra-4/3*rho*sg+(4/3*rho-2*ra)*sbb+4/3*rho*saa, Kb=ra*Br+ra*rb*Brb-4/3*rho*sg+(4/3*rho-2*rb)*saa+4/3*rho*sbb;
    const F1c=F1*(-1/rho+d*r/(3*rho*den));
    o[0]+=w*(-a*F1-a*b*om*K); o[1]+=w*(-a*(4*rb/(rho*den)+F1c)-a*b*(omp*K+om*Ka)); o[2]+=w*(-a*(4*ra/(rho*den)+F1c)-a*b*(omp*K+om*Kb));
    o[3]+=w*(-a*b*om*(ra*rb*(1/9-dl/3-(dl-11)/9*ra/rho)-rb*rb)); o[5]+=w*(-a*b*om*(ra*rb*(1/9-dl/3-(dl-11)/9*rb/rho)-ra*ra)); o[4]+=w*(-a*b*om*(2*ra*rb*(47/18-7*dl/18)-4/3*rho*rho));
  }
  function xcPoint(xc,ra,rb,saa,sab,sbb,o){ o[0]=o[1]=o[2]=o[3]=o[4]=o[5]=0;
    for(const [k,w] of xc.f){
      if(k==="slater") fSlater(w,ra,rb,o); else if(k==="vwn5") fVWN(w,false,ra,rb,o); else if(k==="vwnrpa") fVWN(w,true,ra,rb,o);
      else if(k==="pbex"){ fPBEx1(w,ra,saa,o,1,3); fPBEx1(w,rb,sbb,o,2,5); } else if(k==="pbec") fPBEc(w,ra,rb,saa+2*sab+sbb,o);
      else if(k==="b88"){ fB881(w,ra,saa,o,1,3); fB881(w,rb,sbb,o,2,5); } else if(k==="lyp") fLYP(w,ra,rb,saa,sab,sbb,o); } }
  /* exchange-correlation energy and its matrices for the two spins, by quadrature */
  function xcBuild(B,grid,Da,Db,xc){
    if(!B.cut) shellCut(B);
    const n=B.n, unres=!!Db, gga=!!xc.gga, Va=new Float64Array(n*n), Vb=unres?new Float64Array(n*n):null;
    const chi=new Float64Array(n), gx=new Float64Array(n), gy=new Float64Array(n), gz=new Float64Array(n), sig=new Int32Array(n), cs=new Float64Array(n), ga=new Float64Array(n), gb=new Float64Array(n), o=new Float64Array(6);
    let E=0, N=0; const X=grid.x, Y=grid.y, Zc=grid.z, W=grid.w;
    for(let p=0;p<grid.n;p++){ const ns=aoPoint(B,X[p],Y[p],Zc[p],chi,gx,gy,gz,sig); if(!ns) continue;
      for(let i=0;i<ns;i++) cs[i]=chi[sig[i]];
      let ra=0, ax=0, ay=0, az=0, rb=0, bx=0, by=0, bz=0;
      for(let i=0;i<ns;i++){ const mi=sig[i], row=mi*n; let t=0; for(let j=0;j<ns;j++) t+=Da[row+sig[j]]*cs[j]; ra+=t*cs[i]; if(gga){ ax+=t*gx[mi]; ay+=t*gy[mi]; az+=t*gz[mi]; } }
      if(unres){ for(let i=0;i<ns;i++){ const mi=sig[i], row=mi*n; let t=0; for(let j=0;j<ns;j++) t+=Db[row+sig[j]]*cs[j]; rb+=t*cs[i]; if(gga){ bx+=t*gx[mi]; by+=t*gy[mi]; bz+=t*gz[mi]; } } }
      else{ rb=ra; bx=ax; by=ay; bz=az; }
      if(ra+rb<1e-11||Math.abs(W[p])<1e-15) continue; if(ra<0) ra=0; if(rb<0) rb=0;
      ax*=2; ay*=2; az*=2; bx*=2; by*=2; bz*=2;
      xcPoint(xc,ra,rb,ax*ax+ay*ay+az*az,ax*bx+ay*by+az*bz,bx*bx+by*by+bz*bz,o);
      const w=W[p]; E+=w*o[0]; N+=w*(ra+rb);
      if(gga){ const px=w*(2*o[3]*ax+o[4]*bx), py=w*(2*o[3]*ay+o[4]*by), pz=w*(2*o[3]*az+o[4]*bz), h=0.5*w*o[1]; for(let i=0;i<ns;i++){ const mi=sig[i]; ga[i]=h*cs[i]+px*gx[mi]+py*gy[mi]+pz*gz[mi]; } }
      else{ const h=0.5*w*o[1]; for(let i=0;i<ns;i++) ga[i]=h*cs[i]; }
      for(let i=0;i<ns;i++){ const row=sig[i]*n, c=cs[i], g=ga[i]; for(let j=0;j<=i;j++) Va[row+sig[j]]+=g*cs[j]+c*ga[j]; }
      if(unres){
        if(gga){ const px=w*(2*o[5]*bx+o[4]*ax), py=w*(2*o[5]*by+o[4]*ay), pz=w*(2*o[5]*bz+o[4]*az), h=0.5*w*o[2]; for(let i=0;i<ns;i++){ const mi=sig[i]; gb[i]=h*cs[i]+px*gx[mi]+py*gy[mi]+pz*gz[mi]; } }
        else{ const h=0.5*w*o[2]; for(let i=0;i<ns;i++) gb[i]=h*cs[i]; }
        for(let i=0;i<ns;i++){ const row=sig[i]*n, c=cs[i], g=gb[i]; for(let j=0;j<=i;j++) Vb[row+sig[j]]+=g*cs[j]+c*gb[j]; } } }
    for(const Vm of unres?[Va,Vb]:[Va]) for(let i=0;i<n;i++) for(let j=0;j<i;j++) Vm[j*n+i]=Vm[i*n+j];
    return {E,N,Va,Vb:unres?Vb:Va};
  }
  /* ---- second-order Moller-Plesset correlation energy (Moller and Plesset, Phys. Rev. 46, 618 (1934)), all electrons correlated ---- */
  function ovov(G,n,C1,o1,v1,m1,C2,o2,v2,m2){   // (i a | j b): i,a from set 1 (o1 filled, v1 empty, columns of C1), j,b from set 2
    const np=n*(n+1)/2, nov=o2*v2, half=new Float64Array(np*nov), row=new Float64Array(n*n), t1=new Float64Array(n*o2);
    for(let mu=0,mn=0;mu<n;mu++) for(let nu=0;nu<=mu;nu++,mn++){
      for(let la=0,ls=0;la<n;la++) for(let si=0;si<=la;si++,ls++){ const g=G[mn>=ls?mn*(mn+1)/2+ls:ls*(ls+1)/2+mn]; row[la*n+si]=g; row[si*n+la]=g; }
      t1.fill(0); for(let la=0;la<n;la++) for(let si=0;si<n;si++){ const g=row[la*n+si]; if(g===0) continue; for(let j=0;j<o2;j++) t1[si*o2+j]+=g*C2[la*m2+j]; }
      const o=mn*nov; for(let si=0;si<n;si++) for(let j=0;j<o2;j++){ const t=t1[si*o2+j]; if(t===0) continue; for(let b=0;b<v2;b++) half[o+j*v2+b]+=t*C2[si*m2+o2+b]; } }
    const out=new Float64Array(o1*v1*nov), t2=new Float64Array(n*o1), sq=new Float64Array(n*n);
    for(let q=0;q<nov;q++){ for(let mu=0,mn=0;mu<n;mu++) for(let nu=0;nu<=mu;nu++,mn++){ const g=half[mn*nov+q]; sq[mu*n+nu]=g; sq[nu*n+mu]=g; }
      t2.fill(0); for(let mu=0;mu<n;mu++) for(let nu=0;nu<n;nu++){ const g=sq[mu*n+nu]; if(g===0) continue; for(let i=0;i<o1;i++) t2[nu*o1+i]+=g*C1[mu*m1+i]; }
      for(let nu=0;nu<n;nu++) for(let i=0;i<o1;i++){ const t=t2[nu*o1+i]; if(t===0) continue; for(let a=0;a<v1;a++) out[(i*v1+a)*nov+q]+=t*C1[nu*m1+o1+a]; } }
    return out;
  }
  const MP2_MAX=90;
  function mp2G(G,R){
    const {n,m,C,Cb,eps,epsB,nalpha:na,nbeta:nb}=R; if(n>MP2_MAX) throw new Error("too large for MP2: "+n+" basis functions (limit "+MP2_MAX+")");
    let ss=0, os=0;
    if(!R.unrestricted){ const o=na, v=m-o, I=ovov(G,n,C,o,v,m,C,o,v,m), nov=o*v;
      for(let i=0;i<o;i++) for(let j=0;j<o;j++) for(let a=0;a<v;a++) for(let b=0;b<v;b++){ const x=I[(i*v+a)*nov+j*v+b], y=I[(i*v+b)*nov+j*v+a], d=eps[i]+eps[j]-eps[o+a]-eps[o+b]; os+=x*x/d; ss+=x*(x-y)/d; }
    }else{ const va=m-na, vb=m-nb;
      const same=(Cm,e,o,v)=>{ if(o<2||v<2) return 0; const I=ovov(G,n,Cm,o,v,m,Cm,o,v,m), nov=o*v; let s=0;
        for(let i=0;i<o;i++) for(let j=0;j<o;j++) for(let a=0;a<v;a++) for(let b=0;b<v;b++){ const x=I[(i*v+a)*nov+j*v+b], y=I[(i*v+b)*nov+j*v+a]; s+=0.5*x*(x-y)/(e[i]+e[j]-e[o+a]-e[o+b]); } return s; };
      ss=same(C,eps,na,va)+same(Cb,epsB,nb,vb);
      if(nb>0&&vb>0&&va>0){ const I=ovov(G,n,C,na,va,m,Cb,nb,vb,m), nov=nb*vb;
        for(let i=0;i<na;i++) for(let a=0;a<va;a++) for(let j=0;j<nb;j++) for(let b=0;b<vb;b++){ const x=I[(i*va+a)*nov+j*vb+b]; os+=x*x/(eps[i]+epsB[j]-eps[na+a]-epsB[nb+b]); } } }
    return {E:ss+os,ss,os};
  }
  /* ---- the general engine behind the same entry points: run(), mdStart(), scf() take it when the message names a basis or a method ---- */
  const isGen=o=>!!o&&(o.basis!==undefined||o.method!==undefined||o.charge!==undefined||o.mult!==undefined||o.unrestricted!==undefined);
  const genOpts=o=>({basis:o.basis,method:o.method,charge:o.charge,mult:o.mult,unrestricted:o.unrestricted,grid:o.grid,mix:o.mix,maxBasis:o.maxBasis});
  function aoVal(B,x,y,z,chi,sig){
    let ns=0; const shs=B.shells, pure=B.pure, r3=1/S3;
    for(let s=0;s<shs.length;s++){ const sh=shs[s], dx=x-sh.c[0], dy=y-sh.c[1], dz=z-sh.c[2], r2=dx*dx+dy*dy+dz*dz; if(r2>sh.rc2) continue;
      const ex=sh.exps, np=sh.np, cols=sh.cols; for(let k=0;k<np;k++) EXPB[k]=Math.exp(-ex[k]*r2);
      let i=sh.i0;
      for(let c=0;c<cols.length;c++){ const col=cols[c], co=col.co; let R=0; for(let k=0;k<np;k++) R+=co[k]*EXPB[k];
        if(col.l===0){ chi[i]=R; sig[ns++]=i++; }
        else if(col.l===1){ chi[i]=R*dx; sig[ns++]=i++; chi[i]=R*dy; sig[ns++]=i++; chi[i]=R*dz; sig[ns++]=i++; }
        else if(pure){ chi[i]=R*dx*dy; sig[ns++]=i++; chi[i]=R*dy*dz; sig[ns++]=i++; chi[i]=R*(2*dz*dz-dx*dx-dy*dy)*0.5*r3; sig[ns++]=i++; chi[i]=R*dx*dz; sig[ns++]=i++; chi[i]=R*0.5*(dx*dx-dy*dy); sig[ns++]=i++; }
        else{ chi[i]=R*dx*dx*r3; sig[ns++]=i++; chi[i]=R*dx*dy; sig[ns++]=i++; chi[i]=R*dx*dz; sig[ns++]=i++; chi[i]=R*dy*dy*r3; sig[ns++]=i++; chi[i]=R*dy*dz; sig[ns++]=i++; chi[i]=R*dz*dz*r3; sig[ns++]=i++; } } }
    return ns;
  }
  /* the orbitals a cloud is drawn from: every filled orbital (both spins when unrestricted), or one chosen orbital */
  function orbList(R,solo,soloSpin){ const L=[];
    if(solo!=null){ L.push({C:soloSpin==="b"?R.Cb:R.C,i:solo,s:soloSpin==="b"?-1:1}); return L; }
    for(let i=0;i<R.nalpha;i++) L.push({C:R.C,i,s:1}); if(R.unrestricted) for(let i=0;i<R.nbeta;i++) L.push({C:R.Cb,i,s:-1}); return L; }
  function densFn(R,L){ const B=R.B, n=R.n, m=R.m, nm=L.length, chi=new Float64Array(n), sig=new Int32Array(n), psi=new Float64Array(nm); if(!B.cut) shellCut(B);
    const f=(x,y,z)=>{ const ns=aoVal(B,x,y,z,chi,sig); let d=0; for(let k=0;k<nm;k++){ const C=L[k].C, i=L[k].i; let s=0; for(let q=0;q<ns;q++){ const a=sig[q]; s+=C[a*m+i]*chi[a]; } psi[k]=s; d+=s*s; } return d; };
    return {f,psi}; }
  function nearest(atoms,x,y,z){ let bi=0, bd=1e99; for(let q=0;q<atoms.length;q++){ const t=(x-atoms[q].x)**2+(y-atoms[q].y)**2+(z-atoms[q].z)**2; if(t<bd){ bd=t; bi=q; } } return bi; }
  /* Metropolis sampling of the density, the same scheme as sample() above. Each point carries the orbital it was drawn from and its spin. */
  function sampleG(R,atoms,K,solo,soloSpin){
    const L=orbList(R,solo,soloSpin), nm=L.length, {f:dens,psi}=densFn(R,L), keep=new Float64Array(nm);
    const gauss=()=>{ let u=0; for(let i=0;i<6;i++) u+=Math.random(); return (u-3)*1.4142; };
    const W=Math.min(4000,Math.max(400,K>>4)), burn=70, thin=3;
    const pos=new Float32Array(K*3), mo=new Uint8Array(K), sgn=new Int8Array(K), rho=new Float32Array(K), near=new Uint8Array(K), wid=new Uint16Array(K), spin=new Int8Array(K);
    let out=0;
    for(let w=0;w<W&&out<K;w++){
      const a=atoms[(Math.random()*atoms.length)|0]; let x=a.x+gauss()*0.6, y=a.y+gauss()*0.6, z=a.z+gauss()*0.6, d=dens(x,y,z);
      keep.set(psi);
      const quota=Math.ceil((K-out)/(W-w)), steps=burn+quota*thin;
      for(let s=1;s<=steps&&out<K;s++){
        const sg=Math.random()<0.7?0.45:0.07, nx=x+gauss()*sg, ny=y+gauss()*sg, nz=z+gauss()*sg, nd=dens(nx,ny,nz);
        if(nd>=d||Math.random()*d<nd){ x=nx; y=ny; z=nz; d=nd; keep.set(psi); }
        if(s>burn&&(s-burn)%thin===0){
          let u=Math.random()*d, k=0; for(;k<nm-1;k++){ u-=keep[k]*keep[k]; if(u<=0) break; }
          pos[out*3]=x; pos[out*3+1]=y; pos[out*3+2]=z; mo[out]=L[k].i; spin[out]=L[k].s; sgn[out]=keep[k]<0?-1:1; rho[out]=d; near[out]=nearest(atoms,x,y,z); wid[out]=w; out++; }
      }
    }
    return {pos,mo,sgn,rho,near,wid,spin};
  }
  function walkG(R,atoms,st){
    const L=orbList(R,null), {f:dens}=densFn(R,L), P=st.wpos, K=P.length/3, rho=new Float32Array(K), near=new Uint8Array(K);
    const g=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.732;
    for(let w=0;w<K;w++){ let x=P[w*3], y=P[w*3+1], z=P[w*3+2], d=dens(x,y,z);
      for(let s=0;s<2;s++){ const sg=s?0.1:0.4, nx=x+g()*sg, ny=y+g()*sg, nz=z+g()*sg, nd=dens(nx,ny,nz); if(nd>=d||Math.random()*d<nd){ x=nx; y=ny; z=nz; d=nd; } }
      P[w*3]=x; P[w*3+1]=y; P[w*3+2]=z; rho[w]=d; near[w]=nearest(atoms,x,y,z); }
    return {rho,near};
  }
  const pack=R=>({n:R.n,nocc:R.nocc,nalpha:R.nalpha,nbeta:R.nbeta,Ne:R.Ne,charge:R.charge,mult:R.mult,unrestricted:R.unrestricted,method:R.method,basis:R.basis,label:R.label,general:true,
    eps:Array.from(R.eps),epsB:R.unrestricted?Array.from(R.epsB):null,Etot:R.Etot,Escf:R.Escf,Emp2:R.Emp2,Enuc:R.Enuc,Exc:R.Exc,conv:R.conv,iters:R.iters,charges:R.charges,spins:R.spins,comp:R.comp,compB:R.compB||null,
    dipole:R.dipole,dipoleVec:R.dipoleVec,dipoleQ:R.dipoleQ,S2:R.S2,gridPoints:R.gridPoints||0,gridElectrons:R.gridElectrons,tInt:R.tInt,tScf:R.tScf,tMp2:R.tMp2||0});
  const cacheG={};
  function runG(msg,progress){
    const atoms=msg.atoms, o=genOpts(msg), key=JSON.stringify(o)+atoms.map(a=>a.Z+":"+a.x.toFixed(5)+","+a.y.toFixed(5)+","+a.z.toFixed(5)).join(";");
    let R=cacheG[key]; if(!R){ R=cacheG[key]=solveG(atoms,o,progress); const ks=Object.keys(cacheG); if(ks.length>4) delete cacheG[ks[0]]; }
    const out=pack(R); out.id=msg.id; out.solo=msg.solo; out.soloSpin=msg.soloSpin||null;
    if(msg.K>0){ const S=sampleG(R,atoms,msg.K,msg.solo,msg.soloSpin); out.pos=S.pos; out.mo=S.mo; out.sgn=S.sgn; out.rho=S.rho; out.near=S.near; out.wid=S.wid; out.spin=S.spin; }
    return out;
  }
  /* dynamics on the energy surface of the chosen method */
  function forcesG(st){
    if(parseMethod(st.opts,st.atoms).mp2){        // MP2: central differences of the MP2 energy
      const o=Object.assign({},st.opts,{D0:st.D,light:true}), h=0.012, F=new Float64Array(st.atoms.length*3), ks=["x","y","z"];
      for(let i=0;i<st.atoms.length;i++) for(let d=0;d<3;d++){ const a=st.atoms[i], k=ks[d], x0=a[k];
        a[k]=x0+h; const ep=solveG(st.atoms,o); a[k]=x0-h; const em=solveG(st.atoms,o); a[k]=x0;
        F[i*3+d]=(ep.conv&&em.conv)?-(ep.Etot-em.Etot)/(2*h):0; }
      return F; }
    /* Hartree-Fock and density functionals: analytic forces (gradAnalytic below); the solution is kept for the frame */
    const R=solveG(st.atoms,Object.assign({},st.opts,{D0:st.D,etol:1e-10,dtol:1e-7})), F=new Float64Array(st.atoms.length*3); st.D=R.D0; st.R=R; st.Rkey=st.atoms.map(a=>a.x+","+a.y+","+a.z).join(";");
    if(R.conv){ const g=gradAnalytic(st.atoms,R,st.opts.grid); for(let i=0;i<F.length;i++) F[i]=-g[i]; }
    return F;
  }
  function mdFrameG(st){
    const R=st.R&&st.Rkey===st.atoms.map(a=>a.x+","+a.y+","+a.z).join(";")?st.R:solveG(st.atoms,Object.assign({},st.opts,{D0:st.D})); st.D=R.D0;
    if(!st.wpos||st.wmo.some((v,k)=>v>=(st.wspin[k]<0?R.nbeta:R.nalpha))){ const S=sampleG(R,st.atoms,st.K,null); st.wpos=S.pos; st.wmo=S.mo; st.wspin=S.spin; }
    const W=walkG(R,st.atoms,st), out=pack(R);
    return Object.assign(out,{id:st.id,md:true,start:st.start||null,atoms:st.atoms.map(a=>[a.x,a.y,a.z]),time:st.time,ekin:st.ekin||0,temp:st.temp||0,solo:null,pos:st.wpos.slice(),mo:st.wmo,spin:st.wspin,rho:W.rho,near:W.near});
  }
  function mdStartG(msg){ md={id:msg.id,gen:true,opts:genOpts(msg),atoms:msg.atoms.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),m:msg.atoms.map(a=>a.m),v:new Float64Array(msg.atoms.length*3),
    dt:msg.dt,T:msg.T,gamma:msg.gamma,K:msg.K,time:0,D:null,F:null,hold:null}; mdRelax(md,msg); const R=solveG(md.atoms,Object.assign({},md.opts,{light:true})); md.D=R.D0; return md; }
  /* what the page can ask before it runs anything. Citations as listed by the Basis Set Exchange for each set
     (Pritchard, Altarawy, Didier, Gibson and Windus, J. Chem. Inf. Model. 59, 4814 (2019)); exponents and coefficients are unchanged. */
  const BASIS_CITE={
    "sto-3g":"Hehre, Stewart and Pople, J. Chem. Phys. 51, 2657 (1969); Hehre, Ditchfield, Stewart and Pople, J. Chem. Phys. 52, 2769 (1970); Pietro, Levi, Hehre and Stewart, Inorg. Chem. 19, 2225 (1980); Pietro, Blurock, Hout, Hehre, DeFrees and Stewart, Inorg. Chem. 20, 3650 (1981); Pietro and Hehre, J. Comput. Chem. 4, 241 (1983)",
    "3-21g":"Binkley, Pople and Hehre, J. Am. Chem. Soc. 102, 939 (1980); Gordon, Binkley, Pople, Pietro and Hehre, J. Am. Chem. Soc. 104, 2797 (1982); Dobbs and Hehre, J. Comput. Chem. 7, 359 (1986) and 8, 861 (1987)",
    "6-31g":"Ditchfield, Hehre and Pople, J. Chem. Phys. 54, 724 (1971); Hehre, Ditchfield and Pople, J. Chem. Phys. 56, 2257 (1972); Dill and Pople, J. Chem. Phys. 62, 2921 (1975); Binkley and Pople, J. Chem. Phys. 66, 879 (1977); Gordon et al., J. Am. Chem. Soc. 104, 2797 (1982); Francl et al., J. Chem. Phys. 77, 3654 (1982); Rassolov, Pople, Ratner and Windus, J. Chem. Phys. 109, 1223 (1998); Rassolov, Ratner, Pople, Redfern and Curtiss, J. Comput. Chem. 22, 976 (2001)",
    "6-31g*":"6-31G of Ditchfield, Hehre and Pople, J. Chem. Phys. 54, 724 (1971) and Hehre, Ditchfield and Pople, J. Chem. Phys. 56, 2257 (1972), with the polarisation functions of Hariharan and Pople, Theor. Chim. Acta 28, 213 (1973) and Francl et al., J. Chem. Phys. 77, 3654 (1982)",
    "def2-svp":"Weigend and Ahlrichs, Phys. Chem. Chem. Phys. 7, 3297 (2005)" };
  const METHODS=[
    {id:"hf",name:"Hartree-Fock",kind:"solved",open:"unrestricted",forces:"analytic",cite:"Roothaan, Rev. Mod. Phys. 23, 69 (1951); Pople and Nesbet, J. Chem. Phys. 22, 571 (1954)"},
    {id:"lda",name:"DFT: LDA",kind:"published model",open:"unrestricted",forces:"analytic (integration grid held fixed)",cite:"Slater exchange (Dirac 1930) with the correlation of Vosko, Wilk and Nusair, Can. J. Phys. 58, 1200 (1980), form V"},
    {id:"pbe",name:"DFT: PBE",kind:"published model",open:"unrestricted",forces:"analytic (integration grid held fixed)",cite:"Perdew, Burke and Ernzerhof, Phys. Rev. Lett. 77, 3865 (1996)"},
    {id:"b3lyp",name:"DFT: B3LYP",kind:"published model",open:"unrestricted",forces:"analytic (integration grid held fixed)",cite:"Becke, J. Chem. Phys. 98, 5648 (1993); Lee, Yang and Parr, Phys. Rev. B 37, 785 (1988); Stephens, Devlin, Chabalowski and Frisch, J. Phys. Chem. 98, 11623 (1994); with the RPA correlation fit of Vosko, Wilk and Nusair, as in Gaussian and PySCF"},
    {id:"mp2",name:"MP2",kind:"solved",open:"unrestricted",forces:"finite differences",cite:"Moller and Plesset, Phys. Rev. 46, 618 (1934)"}];
  const basisSets=()=>Object.keys(BASIS).map(k=>({id:k,name:BASIS[k].name,zmax:BASIS[k].zmax,d:BASIS[k].pure?"pure (5 d functions)":"Cartesian (6 d functions)",cite:BASIS_CITE[k]}));
  function countBasis(atoms,name){ name=String(name||"sto-3g").toLowerCase(); const bs=BASIS[name]; if(!bs) return null; let n=0;
    for(const a of atoms){ if(!basisHas(name,a.Z)) return null; for(const e of basisShells(a.Z,name)) for(const lt of e[0]) n+=lt==="s"?1:lt==="p"?3:bs.pure?5:6; } return n; }
  /*MOLOPT-BEGIN*/
  /* ======================================================================================================
     GEOMETRY OPTIMISATION AND VIBRATIONS on the energy surface of the general engine above.
     Forces: analytic first derivatives of the Hartree-Fock and Kohn-Sham energy (Pulay, Mol. Phys. 17, 197 (1969)),
     with derivative integrals by the McMurchie-Davidson scheme; the derivative of a Gaussian with respect to its centre
     is a pair of Gaussians one higher and one lower in angular momentum. For density functionals the change of
     the integration grid (points and weights) as the atoms move is left out (the usual choice, also PySCF's default).
     MP2: central differences of the energy.
     ====================================================================================================== */
  /* derivative of every function of a shell with respect to its own centre: function d*nf+k is d/d(direction d) of function k */
  function derivShell(sh){
    const f=[];
    for(let d=0;d<3;d++) for(const fn of sh.f){ const parts=[];
      for(const pt of fn.parts){
        parts.push({co:pt.co.map((c,q)=>2*sh.exps[q]*c),terms:pt.terms.map(t=>{ const u=t.slice(); u[d]++; return u; })});
        const dn=pt.terms.filter(t=>t[d]>0).map(t=>{ const u=t.slice(); u[3]=-t[d]*t[3]; u[d]--; return u; });
        if(dn.length) parts.push({co:pt.co,terms:dn}); }
      f.push({parts}); }
    return {c:sh.c,atom:sh.atom,exps:sh.exps,np:sh.np,L:sh.L+1,nf:f.length,f};
  }
  /* overlap and kinetic-energy integrals between the functions of any two shells: bs, bt[qa*nfb+qb] */
  function stBlock(sa,sb,bs,bt){
    const nfb=sb.nf, ABx=sa.c[0]-sb.c[0], ABy=sa.c[1]-sb.c[1], ABz=sa.c[2]-sb.c[2]; bs.fill(0,0,sa.nf*nfb); bt.fill(0,0,sa.nf*nfb);
    for(let i=0;i<sa.np;i++) for(let j=0;j<sb.np;j++){ const a=sa.exps[i], b=sb.exps[j], p=a+b, pf=Math.pow(PI/p,1.5);
      if(a*b/p*(ABx*ABx+ABy*ABy+ABz*ABz)>90) continue;
      hermE(sa.L,sb.L+2,ABx,a,b,EXa); hermE(sa.L,sb.L+2,ABy,a,b,EYa); hermE(sa.L,sb.L+2,ABz,a,b,EZa);
      const k1=(E,la,lb)=>b*(2*lb+1)*E[(la*EJ+lb)*ET]-2*b*b*E[(la*EJ+lb+2)*ET]-(lb>1?0.5*lb*(lb-1)*E[(la*EJ+lb-2)*ET]:0);
      for(let qa=0;qa<sa.nf;qa++){ const fa=sa.f[qa]; for(let qb=0;qb<nfb;qb++){ const fb=sb.f[qb]; let s=0, t=0;
        for(const pa of fa.parts) for(const pb of fb.parts){ const cc=pa.co[i]*pb.co[j]*pf; if(cc===0) continue;
          for(const ta of pa.terms) for(const tb of pb.terms){ const c=cc*ta[3]*tb[3], sx=EXa[(ta[0]*EJ+tb[0])*ET], sy=EYa[(ta[1]*EJ+tb[1])*ET], sz=EZa[(ta[2]*EJ+tb[2])*ET];
            s+=c*sx*sy*sz; t+=c*(k1(EXa,ta[0],tb[0])*sy*sz+sx*k1(EYa,ta[1],tb[1])*sz+sx*sy*k1(EZa,ta[2],tb[2])); } }
        bs[qa*nfb+qb]+=s; bt[qa*nfb+qb]+=t; } } }
  }
  /* basis functions with first and second derivatives at a point, any angular type. H holds xx xy xz yy yz zz. */
  function aoPoint2(B,x,y,z,chi,gx,gy,gz,H,sig,second){
    let ns=0; const shs=B.shells, pure=B.pure;
    for(let s=0;s<shs.length;s++){ const sh=shs[s], dx=x-sh.c[0], dy=y-sh.c[1], dz=z-sh.c[2], r2=dx*dx+dy*dy+dz*dz; if(r2>sh.rc2) continue;
      const ex=sh.exps, np=sh.np, cols=sh.cols; for(let k=0;k<np;k++) EXPB[k]=Math.exp(-ex[k]*r2);
      let i=sh.i0;
      for(let c=0;c<cols.length;c++){ const col=cols[c], co=col.co; let R=0, R1=0, R2=0; for(let k=0;k<np;k++){ const t=co[k]*EXPB[k]; R+=t; R1-=2*ex[k]*t; R2+=4*ex[k]*ex[k]*t; }
        const angs=col.l===0?ANG.s:col.l===1?ANG.p:pure?ANG.dp:ANG.dc;
        for(let a=0;a<angs.length;a++){ const terms=angs[a]; let P=0, Px=0, Py=0, Pz=0, Pxx=0, Pxy=0, Pxz=0, Pyy=0, Pyz=0, Pzz=0;
          for(let q=0;q<terms.length;q++){ const t=terms[q], ti=t[0], tj=t[1], tk=t[2], cf=t[3];
            const X0=ti===0?1:ti===1?dx:dx*dx, X1=ti===0?0:ti===1?1:2*dx, X2=ti===2?2:0, Y0=tj===0?1:tj===1?dy:dy*dy, Y1=tj===0?0:tj===1?1:2*dy, Y2=tj===2?2:0, Z0=tk===0?1:tk===1?dz:dz*dz, Z1=tk===0?0:tk===1?1:2*dz, Z2=tk===2?2:0;
            P+=cf*X0*Y0*Z0; Px+=cf*X1*Y0*Z0; Py+=cf*X0*Y1*Z0; Pz+=cf*X0*Y0*Z1;
            if(second){ Pxx+=cf*X2*Y0*Z0; Pxy+=cf*X1*Y1*Z0; Pxz+=cf*X1*Y0*Z1; Pyy+=cf*X0*Y2*Z0; Pyz+=cf*X0*Y1*Z1; Pzz+=cf*X0*Y0*Z2; } }
          chi[i]=R*P; gx[i]=R1*dx*P+R*Px; gy[i]=R1*dy*P+R*Py; gz[i]=R1*dz*P+R*Pz;
          if(second){ const o=i*6, RP=R2*P, a1=R1*P;
            H[o]=RP*dx*dx+a1+2*R1*dx*Px+R*Pxx; H[o+1]=RP*dx*dy+R1*(dx*Py+dy*Px)+R*Pxy; H[o+2]=RP*dx*dz+R1*(dx*Pz+dz*Px)+R*Pxz;
            H[o+3]=RP*dy*dy+a1+2*R1*dy*Py+R*Pyy; H[o+4]=RP*dy*dz+R1*(dy*Pz+dz*Py)+R*Pyz; H[o+5]=RP*dz*dz+a1+2*R1*dz*Pz+R*Pzz; }
          sig[ns++]=i++; } } }
    return ns;
  }
  /* exchange-correlation part of the forces, added to g */
  function xcGrad(B,grid,Da,Db,xc,g){
    if(!B.cut) shellCut(B);
    const n=B.n, unres=Db!==Da, gga=!!xc.gga, own=B.funcs.map(f=>f.atom*3);
    const chi=new Float64Array(n), gx=new Float64Array(n), gy=new Float64Array(n), gz=new Float64Array(n), H=new Float64Array(6*n), sig=new Int32Array(n), cs=new Float64Array(n), ca=new Float64Array(n), cb=new Float64Array(n), u=new Float64Array(n), o=new Float64Array(6);
    const X=grid.x, Y=grid.y, Zc=grid.z, W=grid.w;
    for(let p=0;p<grid.n;p++){ const ns=aoPoint2(B,X[p],Y[p],Zc[p],chi,gx,gy,gz,H,sig,gga); if(!ns) continue;
      for(let i=0;i<ns;i++) cs[i]=chi[sig[i]];
      let ra=0, ax=0, ay=0, az=0, rb=0, bx=0, by=0, bz=0;
      for(let i=0;i<ns;i++){ const mi=sig[i], row=mi*n; let t=0; for(let j=0;j<ns;j++) t+=Da[row+sig[j]]*cs[j]; ca[i]=t; ra+=t*cs[i]; if(gga){ ax+=t*gx[mi]; ay+=t*gy[mi]; az+=t*gz[mi]; } }
      if(unres){ for(let i=0;i<ns;i++){ const mi=sig[i], row=mi*n; let t=0; for(let j=0;j<ns;j++) t+=Db[row+sig[j]]*cs[j]; cb[i]=t; rb+=t*cs[i]; if(gga){ bx+=t*gx[mi]; by+=t*gy[mi]; bz+=t*gz[mi]; } } }
      else{ rb=ra; bx=ax; by=ay; bz=az; }
      if(ra+rb<1e-11||Math.abs(W[p])<1e-15) continue; if(ra<0) ra=0; if(rb<0) rb=0;
      ax*=2; ay*=2; az*=2; bx*=2; by*=2; bz*=2;
      xcPoint(xc,ra,rb,ax*ax+ay*ay+az*az,ax*bx+ay*by+az*bz,bx*bx+by*by+bz*bz,o);
      const w=W[p];
      for(let sp=0;sp<(unres?2:1);sp++){ const D=sp?Db:Da, cv=sp?cb:ca, v=w*o[1+sp], f=unres?2:4;
        let px=0, py=0, pz=0;
        if(gga){ const os=sp?o[5]:o[3]; px=w*(2*os*(sp?bx:ax)+o[4]*(sp?ax:bx)); py=w*(2*os*(sp?by:ay)+o[4]*(sp?ay:by)); pz=w*(2*os*(sp?bz:az)+o[4]*(sp?az:bz));
          for(let i=0;i<ns;i++){ const mi=sig[i]; cs[i]=px*gx[mi]+py*gy[mi]+pz*gz[mi]; }
          for(let i=0;i<ns;i++){ const row=sig[i]*n; let t=0; for(let j=0;j<ns;j++) t+=D[row+sig[j]]*cs[j]; u[i]=t; }
          for(let i=0;i<ns;i++) cs[i]=chi[sig[i]]; }
        for(let i=0;i<ns;i++){ const mi=sig[i], A=own[mi], c=cv[i]; let q=v*c;
          if(gga){ q+=u[i]; const h=mi*6; g[A]-=f*c*(H[h]*px+H[h+1]*py+H[h+2]*pz); g[A+1]-=f*c*(H[h+1]*px+H[h+3]*py+H[h+4]*pz); g[A+2]-=f*c*(H[h+2]*px+H[h+4]*py+H[h+5]*pz); }
          g[A]-=f*q*gx[mi]; g[A+1]-=f*q*gy[mi]; g[A+2]-=f*q*gz[mi]; } } }
  }
  /* derivative shell quartets contracted with the two-particle density on the fly. P1 (and P2) hold derivative function pairs of
     the nq plain pairs of one shell pair, KET is a plain pair, Gm[q*nk+j] the density factor; out[0..2] (and [3..5]) collect the sums */
  let ZD=new Float64Array(4096); const PREF0=2*Math.pow(PI,2.5), PTHR=1e-12, QTHR=1e-10;       // screening of primitive and of shell quartets: forces good to about 1e-8
  function quartetD(P1,P2,KET,Gm,nq,out){
    const nk=KET.nf, L=P1.L+KET.L, hl=HL[P1.L], nh=hl.length, RT=RTG, TMP=QTMP, np=P2?2:1, nc=3*np, zs=nc*nk*nh, nfun=3*nq;
    if(ZD.length<zs) ZD=new Float64Array(zs);
    const Z=ZD;
    if(KET.bnd===undefined){ let b=0; for(const Y of KET.prims) b=Math.max(b,Y.mx/(Y.p*Math.sqrt(Y.p))); KET.bnd=b; }
    for(let x=0;x<P1.prims.length;x++){ const X=P1.prims[x], p=X.p; let xm=X.mx; if(P2&&P2.prims[x].mx>xm) xm=P2.prims[x].mx;
      if(PREF0/p*xm*KET.bnd<PTHR) continue;
      Z.fill(0,0,zs);
      for(let s=0;s<np;s++){ const Pp=s?P2:P1, Xs=Pp.prims[x], xo=Xs.off, xv=Xs.val, xp=Xs.pos, md=Pp.md, mq=Pp.mq; 
        for(let f=0;f<nfun;f++){ const zb=(s*3+md[f])*nk, gq=mq[f]*nk;
          for(let k=xo[f],e=xo[f+1];k<e;k++){ const h=xp[k], v=xv[k]; for(let j=0;j<nk;j++) Z[(zb+j)*nh+h]+=v*Gm[gq+j]; } } }
      for(const Y of KET.prims){ const q=Y.p, pref=2*Math.pow(PI,2.5)/(p*q*Math.sqrt(p+q));
        if(pref*xm*Y.mx<PTHR) continue;
        rTab(L,p*q/(p+q),X.Px-Y.Px,X.Py-Y.Py,X.Pz-Y.Pz);
        const yo=Y.off, ys=Y.sval, yi=Y.idx;
        for(let j=0;j<nk;j++){ const o0=yo[j], o1=yo[j+1]; if(o0===o1) continue;
          for(let h=0;h<nh;h++){ const hb=hl[h]; let s=0; for(let m=o0;m<o1;m++) s+=ys[m]*RT[hb+yi[m]]; TMP[h]=s*pref; }
          for(let c=0;c<nc;c++){ let s=0; const zo=(c*nk+j)*nh; for(let h=0;h<nh;h++) s+=TMP[h]*Z[zo+h]; out[c]+=s; } } } }
  }
  /* forces of a converged Hartree-Fock or Kohn-Sham solution R (a full result of solveG): returns dE/dx, hartree per bohr.
     A generator: it yields now and then so that a job can be stopped part-way. */
  function* gradGen(atoms,R,gridSpec){
    const B=R.B, n=R.n, m=R.m, sh=B.shells, ns=sh.length, nat=atoms.length, g=new Float64Array(3*nat), xc=XCDEF[R.method==="mp2"?"hf":R.method], cx=xc.cx, unres=R.unrestricted;
    const Da=R.Da, Db=R.Db, Dt=R.D, RT=RTG;
    for(let i=0;i<nat;i++) for(let j=0;j<i;j++){ const a=atoms[i], b=atoms[j], dx=a.x-b.x, dy=a.y-b.y, dz=a.z-b.z, r=Math.hypot(dx,dy,dz), f=-a.Z*b.Z/(r*r*r);
      g[i*3]+=f*dx; g[i*3+1]+=f*dy; g[i*3+2]+=f*dz; g[j*3]-=f*dx; g[j*3+1]-=f*dy; g[j*3+2]-=f*dz; }
    /* energy-weighted density */
    const Wm=new Float64Array(n*n), wOf=(C,e,no,f)=>{ for(let i=0;i<no;i++){ const ei=e[i]*f; for(let a=0;a<n;a++){ const ca=C[a*m+i]*ei; if(ca===0) continue; const o=a*n; for(let b=0;b<n;b++) Wm[o+b]+=ca*C[b*m+i]; } } };
    if(unres){ wOf(R.C,R.eps,R.nalpha,1); wOf(R.Cb,R.epsB,R.nbeta,1); } else wOf(R.C,R.eps,R.nalpha,2);
    const dsh=sh.map(derivShell);
    /* overlap and kinetic energy */
    { let mf=1; for(const s of sh) mf=Math.max(mf,s.nf); const bs=new Float64Array(3*mf*mf), bt=new Float64Array(3*mf*mf);
      for(let a=0;a<ns;a++) for(let b=0;b<ns;b++){ const sa=sh[a], sb=sh[b]; if(sa.atom===sb.atom) continue; stBlock(dsh[a],sb,bs,bt); const A=sa.atom*3, nfa=sa.nf, nfb=sb.nf;
        for(let d=0;d<3;d++){ let s=0; for(let i1=0;i1<nfa;i1++){ const mu=sa.f[i1].idx*n, o=(d*nfa+i1)*nfb; for(let i2=0;i2<nfb;i2++){ const k=mu+sb.f[i2].idx; s+=Dt[k]*bt[o+i2]-Wm[k]*bs[o+i2]; } } g[A+d]+=2*s; } } }
    /* shell pairs: plain, and with the first or the second shell differentiated */
    const pd=[], dP=[], Pd=[], Q=[], dmT=[], dmS=[];
    if(!BT) boysTable();
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const P=mkPair(sh[a],sh[b],1e-16); pd.push(P);
      const acc=new Float64Array(P.nf*P.nf); quartet(P,P,acc); let mq=0; for(let i=0;i<P.nf;i++) mq=Math.max(mq,Math.abs(acc[i*P.nf+i])); Q.push(Math.sqrt(mq));
      const nab=P.nf, nfb=sh[b].nf, p1=mkPair(dsh[a],sh[b],-1), p2=mkPair(sh[a],dsh[b],-1); p1.md=new Int32Array(3*nab); p1.mq=new Int32Array(3*nab); p2.md=new Int32Array(3*nab); p2.mq=new Int32Array(3*nab);
      for(let f=0;f<3*nab;f++){ p1.md[f]=Math.floor(f/nab); p1.mq[f]=f%nab; const i1=Math.floor(f/(3*nfb)), r=f%(3*nfb); p2.md[f]=Math.floor(r/nfb); p2.mq[f]=i1*nfb+r%nfb; }
      dP.push(p1); Pd.push(p2);
      let mt=0, ms=0; for(const fa of sh[a].f) for(const fb of sh[b].f){ const k=fa.idx*n+fb.idx; mt=Math.max(mt,Math.abs(Dt[k])); ms=Math.max(ms,Math.abs(Da[k]),Math.abs(Db[k])); } dmT.push(mt); dmS.push(ms); }
    /* nuclear attraction: the functions move, and the nucleus moves (minus the sum of the other two, by translation) */
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const ab=a*(a+1)/2+b, sa=sh[a], sb=sh[b], nfa=sa.nf, nfb=sb.nf, nab=nfa*nfb, fac=a===b?1:2, A=sa.atom*3, Bq=sb.atom*3;
      const dm=new Float64Array(nab); for(let i1=0;i1<nfa;i1++) for(let i2=0;i2<nfb;i2++) dm[i1*nfb+i2]=fac*Dt[sa.f[i1].idx*n+sb.f[i2].idx];
      for(let side=0;side<2;side++){ const P=side?Pd[ab]:dP[ab], own=side?Bq:A;
        for(const X of P.prims){ for(let c=0;c<nat;c++){ const at=atoms[c]; if(sa.atom===sb.atom&&c===sa.atom) continue; rTab(P.L,X.p,X.Px-at.x,X.Py-at.y,X.Pz-at.z); const f=-at.Z*2*PI/X.p, C3=c*3;
          for(let d=0;d<3;d++){ let tot=0;
            for(let i1=0;i1<nfa;i1++) for(let i2=0;i2<nfb;i2++){ const q=side?i1*3*nfb+d*nfb+i2:(d*nfa+i1)*nfb+i2; let s=0; for(let k=X.off[q];k<X.off[q+1];k++) s+=X.val[k]*RT[X.idx[k]]; tot+=s*dm[i1*nfb+i2]; }
            tot*=f; g[own+d]+=tot; g[C3+d]-=tot; } } } } }
    let tick=Date.now();
    /* electron repulsion: every symmetry-unique shell quartet, differentiated on three centres, the fourth by translation */
    let Gm=new Float64Array(1296), GT=new Float64Array(1296); const o6=new Float64Array(6); const total=ns*(ns+1)/2; let done=0;
    const kf=unres?0.5*cx:cx;   // restricted: Da = Db, counted once with twice the weight
    for(let a=0;a<ns;a++) for(let b=0;b<=a;b++){ const ab=a*(a+1)/2+b, AB=pd[ab], fa=sh[a].f, fb=sh[b].f, nfa=fa.length, nfb=fb.length, nab=nfa*nfb, A=sh[a].atom, Bt=sh[b].atom;
      done++; if(Date.now()-tick>250){ yield {sub:0.5+0.5*done/total}; tick=Date.now(); }       // a breathing point about four times a second
      if(!AB.prims.length) continue;
      for(let c=0;c<=a;c++) for(let d=0;d<=c;d++){ const cd=c*(c+1)/2+d; if(cd>ab) continue;
        const Ct=sh[c].atom, Dq=sh[d].atom; if(A===Bt&&A===Ct&&A===Dq) continue;
        const CD=pd[cd]; if(!CD.prims.length) continue;
        const ac=a>=c?a*(a+1)/2+c:c*(c+1)/2+a, bd=b>=d?b*(b+1)/2+d:d*(d+1)/2+b, ad=a>=d?a*(a+1)/2+d:d*(d+1)/2+a, bc=b>=c?b*(b+1)/2+c:c*(c+1)/2+b;
        if(Q[ab]*Q[cd]*Math.max(dmT[ab]*dmT[cd],cx?dmS[ac]*dmS[bd]:0,cx?dmS[ad]*dmS[bc]:0)<QTHR) continue;
        const fc=sh[c].f, fd=sh[d].f, nfc=fc.length, nfd=fd.length, ncd=nfc*nfd, tot=nab*ncd, fac=0.5*(a===b?1:2)*(c===d?1:2)*(ab===cd?1:2);
        if(Gm.length<tot){ Gm=new Float64Array(tot); GT=new Float64Array(tot); }
        for(let i1=0;i1<nfa;i1++){ const mu=fa[i1].idx*n; for(let i2=0;i2<nfb;i2++){ const nu=fb[i2].idx*n, dab=Dt[mu+fb[i2].idx], o=(i1*nfb+i2)*ncd;
          for(let i3=0;i3<nfc;i3++){ const la=fc[i3].idx; for(let i4=0;i4<nfd;i4++){ const si=fd[i4].idx; let v=dab*Dt[la*n+si];
            if(cx){ v-=kf*(Da[mu+la]*Da[nu+si]+Da[mu+si]*Da[nu+la]); if(unres) v-=kf*(Db[mu+la]*Db[nu+si]+Db[mu+si]*Db[nu+la]); }
            v*=fac; Gm[o+i3*nfd+i4]=v; GT[(i3*nfd+i4)*nab+i1*nfb+i2]=v; } } } }
        o6.fill(0); quartetD(dP[ab],Pd[ab],CD,Gm,nab,o6);
        const ax=o6[0], ay=o6[1], az=o6[2], bx=o6[3], by=o6[4], bz=o6[5];
        o6.fill(0); quartetD(dP[cd],null,AB,GT,ncd,o6);
        const cx3=o6[0], cy=o6[1], cz=o6[2];
        g[A*3]+=ax; g[A*3+1]+=ay; g[A*3+2]+=az; g[Bt*3]+=bx; g[Bt*3+1]+=by; g[Bt*3+2]+=bz; g[Ct*3]+=cx3; g[Ct*3+1]+=cy; g[Ct*3+2]+=cz;
        g[Dq*3]-=ax+bx+cx3; g[Dq*3+1]-=ay+by+cy; g[Dq*3+2]-=az+bz+cz; } }
    if(xc.f) xcGrad(B,makeGrid(atoms,gridSpec===undefined?GRID_DEFAULT:gridSpec),Da,unres?Db:Da,xc,g);
    return g;
  }
  const drain=gen=>{ for(;;){ const r=gen.next(); if(r.done) return r.value; } };
  const gradAnalytic=(atoms,R,gridSpec)=>drain(gradGen(atoms,R,gridSpec));
  /* ---- energy and forces at one geometry. Generators, so that a long job can be advanced piece by piece and stopped in between ---- */
  const optsOf=o=>{ const g=genOpts(o||{}); if(g.basis===undefined) g.basis="sto-3g"; if(g.method===undefined) g.method="hf"; return g; };
  const setXYZ=(atoms,x)=>atoms.map((a,i)=>({Z:a.Z,x:x[i*3],y:x[i*3+1],z:x[i*3+2]}));
  const FD_STEP=0.005;       // bohr: step of the central differences (MP2 forces, and second derivatives of every method)
  function* forceGen(atoms,o,D0,tight){
    const pm=parseMethod(o,atoms), so=Object.assign({},o,{D0,etol:tight?1e-11:1e-10,dtol:tight?1e-8:1e-7}), bad=()=>{ throw new Error("the self-consistent field did not converge at this geometry"); };
    if(!pm.mp2){ const R=solveG(atoms,so); if(!R.conv) bad(); yield {sub:0.5};
      const g=yield* gradGen(atoms,R,o.grid);
      return {E:R.Etot,g,D0:R.D0,mu:R.dipoleVec.map(v=>v/PC.DEBYE),R,analytic:true}; }
    const R=solveG(atoms,so); if(!R.conv) bad(); const n3=atoms.length*3, g=new Float64Array(n3), x=new Float64Array(n3); atoms.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    const lo=Object.assign({},so,{D0:R.D0,light:true,etol:1e-11,dtol:1e-8});
    for(let k=0;k<n3;k++){ const x0=x[k]; x[k]=x0+FD_STEP; const ep=solveG(setXYZ(atoms,x),lo); x[k]=x0-FD_STEP; const em=solveG(setXYZ(atoms,x),lo); x[k]=x0; if(!ep.conv||!em.conv) bad();
      g[k]=(ep.Etot-em.Etot)/(2*FD_STEP); yield {sub:(k+1)/n3}; }
    return {E:R.Etot,g,D0:R.D0,mu:null,R,analytic:false};
  }
  function gradient(atoms,opts){ const r=drain(forceGen(atoms,optsOf(opts),opts&&opts.D0,!!(opts&&opts.tight)));
    return {E:r.E,grad:r.g,forces:r.g.map(v=>-v),analytic:r.analytic,D0:r.D0,dipoleVec:r.R.dipoleVec,label:r.R.label,n:r.R.n}; }
  /* ---- rigid motions: orthonormal vectors spanning the translations and rotations (weights w = 1, or square roots of the masses) ---- */
  function rigidBasis(x,w){
    const nat=x.length/3, n3=3*nat, c=[0,0,0]; let wt=0; for(let i=0;i<nat;i++){ const m=w[i]*w[i]; wt+=m; for(let d=0;d<3;d++) c[d]+=m*x[i*3+d]; } for(let d=0;d<3;d++) c[d]/=wt;
    const out=[], I=new Float64Array(9);
    for(let d=0;d<3;d++){ const v=new Float64Array(n3); for(let i=0;i<nat;i++) v[i*3+d]=w[i]/Math.sqrt(wt); v.shift=d; v.len=Math.sqrt(wt); out.push(v); }
    for(let i=0;i<nat;i++){ const r=[x[i*3]-c[0],x[i*3+1]-c[1],x[i*3+2]-c[2]], r2=r[0]*r[0]+r[1]*r[1]+r[2]*r[2], m=w[i]*w[i]; for(let d=0;d<3;d++) for(let e=0;e<3;e++) I[d*3+e]+=m*((d===e?r2:0)-r[d]*r[e]); }
    const es=eigSym(I,3);       // turns about the principal axes; a straight molecule (smallest moment below 1e-4 of the largest) has only two
    for(let k=0;k<3;k++){ if(!(es.w[k]>LINEAR_TOL*es.w[2])||es.w[2]<=0) continue; const ax=[es.U[k],es.U[3+k],es.U[6+k]], v=new Float64Array(n3);
      for(let i=0;i<nat;i++){ const r=[x[i*3]-c[0],x[i*3+1]-c[1],x[i*3+2]-c[2]]; v[i*3]=w[i]*(ax[1]*r[2]-ax[2]*r[1]); v[i*3+1]=w[i]*(ax[2]*r[0]-ax[0]*r[2]); v[i*3+2]=w[i]*(ax[0]*r[1]-ax[1]*r[0]); }
      for(let pass=0;pass<2;pass++) for(const u of out){ const t=dot(u,v); for(let i=0;i<n3;i++) v[i]-=t*u[i]; }
      const nv=Math.sqrt(dot(v,v)); if(nv<1e-12) continue; for(let i=0;i<n3;i++) v[i]/=nv; v.axis=ax; v.len=nv; v.centre=c; out.push(v); }
    return out;
  }
  const LINEAR_TOL=1e-4;
  const projectOut=(v,T)=>{ for(const u of T){ const s=dot(u,v); for(let i=0;i<v.length;i++) v[i]-=s*u[i]; } return v; };
  /* ---- starting curvature for the optimiser: springs on bonds (0.5), bond angles (0.2) and twists (0.03 hartree per bohr^2 or rad^2), a small floor,
     bonds found from the Bragg-Slater radii. A numerical starting guess only: it is replaced by measured curvature (BFGS) as the
     search goes, and the geometry found does not depend on it. ---- */
  function bondList(atoms){
    const nat=atoms.length, d=(i,j)=>Math.hypot(atoms[i].x-atoms[j].x,atoms[i].y-atoms[j].y,atoms[i].z-atoms[j].z), nb=atoms.map(()=>[]), bonds=[];
    const add=(i,j,k)=>{ nb[i].push(j); nb[j].push(i); bonds.push([i,j,k]); };
    for(let i=0;i<nat;i++) for(let j=0;j<i;j++) if(d(i,j)<1.5*((BRAGG[atoms[i].Z]||3)+(BRAGG[atoms[j].Z]||3))) add(i,j,0.5);
    for(;;){ const comp=new Int32Array(nat).fill(-1); let nc=0;        // join separate pieces by their closest contact
      for(let s=0;s<nat;s++){ if(comp[s]>=0) continue; const st=[s]; comp[s]=nc; while(st.length){ const i=st.pop(); for(const j of nb[i]) if(comp[j]<0){ comp[j]=nc; st.push(j); } } nc++; }
      if(nc<2) break; let best=1e99, bi=0, bj=0; for(let i=0;i<nat;i++) for(let j=0;j<i;j++) if(comp[i]!==comp[j]&&(comp[i]===0||comp[j]===0)&&d(i,j)<best){ best=d(i,j); bi=i; bj=j; }
      add(bi,bj,0.1); }
    return {bonds,nb};
  }
  /* bond lengths, bond angles and twists of a geometry, as functions of the coordinate array x, with their derivative rows */
  function internalsOf(atoms){
    const nat=atoms.length, x=new Float64Array(3*nat); atoms.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    const {bonds,nb}=bondList(atoms), list=[], straight=new Set();
    const ang=(i,j,k)=>{ let s=0, a=0, b=0; for(let d=0;d<3;d++){ const u=x[i*3+d]-x[j*3+d], v=x[k*3+d]-x[j*3+d]; s+=u*v; a+=u*u; b+=v*v; } return Math.acos(Math.max(-1,Math.min(1,s/Math.sqrt(a*b)))); };
    const tor=(i,j,k,l)=>{ const b1=[0,1,2].map(d=>x[j*3+d]-x[i*3+d]), b2=[0,1,2].map(d=>x[k*3+d]-x[j*3+d]), b3=[0,1,2].map(d=>x[l*3+d]-x[k*3+d]), cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], n1=cr(b1,b2), n2=cr(b2,b3), m1=cr(n1,b2), l2=Math.hypot(b2[0],b2[1],b2[2]);
      return Math.atan2((m1[0]*n2[0]+m1[1]*n2[1]+m1[2]*n2[2])/l2,n1[0]*n2[0]+n1[1]*n2[1]+n1[2]*n2[2]); };
    const dist=(i,j)=>Math.hypot(x[i*3]-x[j*3],x[i*3+1]-x[j*3+1],x[i*3+2]-x[j*3+2]);
    for(const [i,j,k] of bonds) list.push({idx:[i,j],fn:()=>dist(i,j),k});
    const bent=(i,j,k)=>{ const a=ang(i,j,k); return a>0.26&&a<2.88; };       // 15 to 165 degrees
    for(let j=0;j<nat;j++) for(let p=0;p<nb[j].length;p++) for(let q=0;q<p;q++){ const i=nb[j][p], k=nb[j][q]; if(bent(i,j,k)) list.push({idx:[i,j,k],fn:()=>ang(i,j,k),k:0.2}); else straight.add(i).add(j).add(k); }
    for(const [j,k] of bonds) for(const i of nb[j]) for(const l of nb[k]){ if(i===k||l===j||i===l) continue; if(bent(i,j,k)&&bent(j,k,l)) list.push({idx:[i,j,k,l],fn:()=>tor(i,j,k,l),k:0.03,wrap:true}); }
    for(let j=0;j<nat;j++){ const m=nb[j]; if(m.length!==3) continue; const [a,b,c]=m; if(bent(a,b,c)&&bent(b,c,j)) list.push({idx:[a,b,c,j],fn:()=>tor(a,b,c,j),k:0.05,wrap:true}); }       // centre of three bonds: lift out of the plane of its neighbours
    const wrapd=(q,df)=>q.wrap?(df>PI?df-2*PI:df<-PI?df+2*PI:df):df;
    const row=q=>{ const b=new Float64Array(q.idx.length*3), h=1e-4; q.idx.forEach((i,r)=>{ for(let d=0;d<3;d++){ const p=i*3+d, x0=x[p]; x[p]=x0+h; const fp=q.fn(); x[p]=x0-h; const fm=q.fn(); x[p]=x0; b[r*3+d]=wrapd(q,fp-fm)/(2*h); } }); return b; };
    return {x,list,row,wrapd,straight};
  }
  function modelHessian(atoms){
    const n3=3*atoms.length, H=new Float64Array(n3*n3), I=internalsOf(atoms);
    for(const q of I.list){ const b=I.row(q); q.idx.forEach((i,r)=>q.idx.forEach((j,t)=>{ for(let d=0;d<3;d++) for(let e=0;e<3;e++) H[(i*3+d)*n3+j*3+e]+=q.k*b[r*3+d]*b[t*3+e]; })); }
    for(let i=0;i<n3;i++) H[i*n3+i]+=0.005;
    for(const i of I.straight) for(let d=0;d<3;d++) H[(i*3+d)*n3+i*3+d]+=0.1;       // atoms of a straight chain: sideways motion has no angle coordinate here
    return H;
  }
  /* a straight Cartesian step bends bonds when a group turns. Take the step along the curved path instead: the bond lengths,
     angles and twists change by what the step asks for to first order, and the atoms are placed to match (a few Newton iterations). */
  function curvedStep(atoms,x0,s){
    const nat=atoms.length, n3=3*nat, I=internalsOf(setXYZ(atoms,x0)), nq=I.list.length; if(!nq) return null;
    const B=()=>I.list.map(q=>({q,b:I.row(q)})), rows0=B(), q0=I.list.map(q=>q.fn()), target=rows0.map(({q,b},k)=>{ let t=0; q.idx.forEach((i,r)=>{ for(let d=0;d<3;d++) t+=b[r*3+d]*s[i*3+d]; }); return t; });
    for(let i=0;i<n3;i++) I.x[i]=x0[i]+s[i];
    let prev=1e99;
    for(let it=0;it<8;it++){ const rows=it?B():rows0, dq=I.list.map((q,k)=>target[k]-I.wrapd(q,q.fn()-q0[k])), err=Math.sqrt(dot(dq,dq));
      if(err<1e-6) break; if(it===7||(err>prev*0.9&&it>1)) return null; prev=err;
      const M=new Float64Array(n3*n3), rhs=new Float64Array(n3);
      rows.forEach(({q,b},k)=>{ q.idx.forEach((i,r)=>{ for(let d=0;d<3;d++){ rhs[i*3+d]+=b[r*3+d]*dq[k]; q.idx.forEach((j,t)=>{ for(let e=0;e<3;e++) M[(i*3+d)*n3+j*3+e]+=b[r*3+d]*b[t*3+e]; }); } }); });
      const es=eigSym(M,n3), dx=new Float64Array(n3);
      for(let k=0;k<n3;k++){ if(es.w[k]<1e-6) continue; let c=0; for(let i=0;i<n3;i++) c+=es.U[i*n3+k]*rhs[i]; c/=es.w[k]; for(let i=0;i<n3;i++) dx[i]+=c*es.U[i*n3+k]; }
      for(let i=0;i<n3;i++) I.x[i]+=dx[i]; }
    let bs=0, bn=0; for(let i=0;i<nat;i++){ bs=Math.max(bs,Math.hypot(s[i*3],s[i*3+1],s[i*3+2])); bn=Math.max(bn,Math.hypot(I.x[i*3]-x0[i*3],I.x[i*3+1]-x0[i*3+1],I.x[i*3+2]-x0[i*3+2])); }
    return bn>1.5*bs+1e-3?null:I.x.slice();        // no curved path found close to the straight one: the caller takes the straight step
  }
  /* ---- geometry optimisation to a minimum: quasi-Newton steps in Cartesian coordinates with the rigid motions projected out,
     rational-function step (Banerjee, Adhikari, Shepard and Simons, J. Phys. Chem. 89, 52 (1985)), BFGS update of the curvature,
     and a trust radius on the largest atomic displacement. Converged by the usual four tests on forces and on the predicted step. ---- */
  const OPT_DEF={gmax:4.5e-4,grms:3.0e-4,dmax:1.8e-3,drms:1.2e-3,maxSteps:60,trust:0.3};
  function* optGen(atoms0,opts){
    opts=opts||{}; const o=optsOf(opts), nat=atoms0.length, n3=3*nat, C=Object.assign({},OPT_DEF); for(const k in C) if(opts[k]>0) C[k]=opts[k];
    const x=new Float64Array(n3); atoms0.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    const ones=new Float64Array(nat).fill(1), xyz=v=>{ const r=[]; for(let i=0;i<nat;i++) r.push([v[i*3],v[i*3+1],v[i*3+2]]); return r; }, amax=v=>{ let m=0; for(let i=0;i<v.length;i++) m=Math.max(m,Math.abs(v[i])); return m; }, rms=v=>Math.sqrt(dot(v,v)/v.length);
    let cur=yield* forceGen(setXYZ(atoms0,x),o,opts.D0,false), evals=1, trust=C.trust, lastdE=null, converged=false, reason="step limit";
    const energies=[cur.E], g0=Math.max(amax(cur.g),1e-12);
    let H=nat>1?modelHessian(setXYZ(atoms0,x)):null, step=0;
    const frame=(extra)=>Object.assign({job:"opt",step,E:cur.E,atoms:xyz(x),dE:lastdE,trust,evaluations:evals,label:cur.R.label},extra);
    if(nat<2){ yield frame({done:true,converged:true,steps:0,gmax:0,grms:0,dmax:0,drms:0,reason:"a single atom has no geometry to optimise",energies,grad:[0,0,0],dipole:cur.R.dipole,dipoleVec:cur.R.dipoleVec,progress:1}); return; }
    for(;;){
      const T=rigidBasis(x,ones), g=projectOut(Float64Array.from(cur.g),T);
      /* step: curvature restricted to the internal motions, rational-function shift, then cut to the trust radius */
      const Hp=new Float64Array(n3*n3), col=new Float64Array(n3);
      for(let j=0;j<n3;j++){ col.fill(0); col[j]=1; projectOut(col,T); const hc=new Float64Array(n3); for(let i=0;i<n3;i++){ let s=0; for(let k=0;k<n3;k++) s+=H[i*n3+k]*col[k]; hc[i]=s; } projectOut(hc,T); for(let i=0;i<n3;i++) Hp[i*n3+j]=hc[i]; }
      for(let i=0;i<n3;i++) for(let j=0;j<i;j++) Hp[i*n3+j]=Hp[j*n3+i]=0.5*(Hp[i*n3+j]+Hp[j*n3+i]);
      const es=eigSym(Hp,n3), keep=[]; for(let k=0;k<n3;k++){ const v=new Float64Array(n3); for(let i=0;i<n3;i++) v[i]=es.U[i*n3+k]; let ov=0; for(const u of T){ const s=dot(u,v); ov+=s*s; } if(ov<0.5) keep.push({w:es.w[k],v,gv:dot(v,g)}); }
      const nk=keep.length, s=new Float64Array(n3);
      if(nk){ const Aug=new Float64Array((nk+1)*(nk+1)); keep.forEach((m,i)=>{ Aug[i*(nk+1)+i]=m.w; Aug[i*(nk+1)+nk]=Aug[nk*(nk+1)+i]=m.gv; });
        const lam=Math.min(eigSym(Aug,nk+1).w[0],0);
        for(const m of keep){ let den=m.w-lam; if(den<1e-4) den=1e-4; const c=-m.gv/den; for(let i=0;i<n3;i++) s[i]+=c*m.v[i]; }
        let big=0; for(let i=0;i<nat;i++) big=Math.max(big,Math.hypot(s[i*3],s[i*3+1],s[i*3+2])); if(big>trust){ const f=trust/big; for(let i=0;i<n3;i++) s[i]*=f; }
 }
      const gmax=amax(g), grms=rms(g), dmax=amax(s), drms=rms(s);
      converged=gmax<C.gmax&&grms<C.grms&&((dmax<C.dmax&&drms<C.drms)||gmax<C.gmax*0.01);
      const prog=Math.max(0,Math.min(0.99,Math.log(g0/gmax)/Math.log(g0/C.gmax)||0));
      if(converged){ reason="converged"; break; }
      if(step>=C.maxSteps) break;
      yield frame({gmax,grms,dmax,drms,accepted:true,progress:prog});
      /* try the step; if the energy goes up, shorten the trust radius and try again from the same point */
      for(let tries=0;;tries++){
        let xn=opts.straight?null:curvedStep(atoms0,x,s); if(!xn) xn=x.map((v,i)=>v+s[i]);
        const sc=xn.map((v,i)=>v-x[i]); projectOut(sc,T); for(let i=0;i<n3;i++){ xn[i]=x[i]+sc[i]; s[i]=sc[i]; }
        const nw=yield* forceGen(setXYZ(atoms0,xn),o,cur.D0,false); evals++;
        const y=projectOut(nw.g.map((v,i)=>v-cur.g[i]),T), ys=dot(y,s), Hs=new Float64Array(n3); for(let i=0;i<n3;i++){ let t=0; for(let k=0;k<n3;k++) t+=H[i*n3+k]*s[k]; Hs[i]=t; } const sHs=dot(s,Hs), pred=dot(g,s)+0.5*sHs;
        if(ys>1e-10&&sHs>1e-12) for(let i=0;i<n3;i++) for(let j=0;j<n3;j++) H[i*n3+j]+=y[i]*y[j]/ys-Hs[i]*Hs[j]/sHs;
        const dE=nw.E-cur.E, big=(()=>{ let b=0; for(let i=0;i<nat;i++) b=Math.max(b,Math.hypot(s[i*3],s[i*3+1],s[i*3+2])); return b; })();
        if(dE>1e-6&&big>1e-4&&tries<6){        // back along the step to the lowest point of the cubic through both energies and both slopes
          const c0=dot(g,s), c1=dot(projectOut(Float64Array.from(nw.g),T),s), ca=c0+c1-2*dE, cb=3*dE-2*c0-c1, disc=cb*cb-3*ca*c0; let tq=Math.abs(ca)>1e-14&&disc>=0?(-cb+Math.sqrt(disc))/(3*ca):NaN; if(!(tq>0.1&&tq<0.8)) tq=1/3;
          trust=big*tq; for(let i=0;i<n3;i++) s[i]*=tq; step++;
          yield frame({gmax,grms,dmax:amax(s),drms:rms(s),accepted:false,progress:prog}); if(step>=C.maxSteps) break; continue; }
        const ratio=pred<-1e-12?dE/pred:1;
        if(ratio<0.25) trust=Math.max(0.02,big/2); else if(ratio>0.75&&big>0.8*trust) trust=Math.min(0.6,2*trust);
        x.set(xn); cur=nw; lastdE=dE; energies.push(cur.E); step++; break; }
    }
    const T=rigidBasis(x,ones), g=projectOut(Float64Array.from(cur.g),T);
    yield frame({done:true,converged,steps:step,gmax:amax(g),grms:rms(g),reason,energies,grad:Array.from(cur.g),dipole:cur.R.dipole,dipoleVec:cur.R.dipoleVec,D0:cur.D0,analytic:cur.analytic,progress:1,criteria:C});
  }
  /* ---- harmonic vibrations ---- */
  const massesOf=(atoms,opts)=>atoms.map((a,i)=>{ const m=opts&&opts.masses?opts.masses[i]:a.m!==undefined?a.m/PC.AMU:MASS_AVG[a.Z]; if(!(m>0)) throw new Error("no mass for element "+a.Z); return m; });
  /* second derivatives of the energy and first derivatives of the dipole moment, by central differences of the forces.
     Only the 3N-6 (3N-5) internal directions are displaced: moving or turning the whole molecule costs no energy, and what
     it does to the dipole moment is known exactly (a charge is carried along, a dipole is turned). */
  function* hessGen(atoms0,opts){
    opts=opts||{}; const o=optsOf(opts), nat=atoms0.length, n3=3*nat, h=opts.fdStep>0?opts.fdStep:FD_STEP, x=new Float64Array(n3); atoms0.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    const ref=yield* forceGen(setXYZ(atoms0,x),o,opts.D0,true), H=new Float64Array(n3*n3), dmu=ref.mu?new Float64Array(3*n3):null;
    const T=rigidBasis(x,new Float64Array(nat).fill(1)), Pm=new Float64Array(n3*n3); for(let i=0;i<n3;i++) Pm[i*n3+i]=1; for(const u of T) for(let i=0;i<n3;i++) for(let j=0;j<n3;j++) Pm[i*n3+j]-=u[i]*u[j];
    const es=eigSym(Pm,n3), V=[]; for(let k=0;k<n3;k++) if(es.w[k]>0.5){ const v=new Float64Array(n3); for(let i=0;i<n3;i++) v[i]=es.U[i*n3+k]; V.push(v); }
    const nv=V.length, total=2*nv, HV=[], dV=[]; let done=0;
    yield {job:"freq",phase:"second derivatives",i:0,total,progress:0.5/(total+1),E:ref.E,label:ref.R.label};
    for(let k=0;k<nv;k++){ const v=V[k];
      const p=yield* forceGen(setXYZ(atoms0,x.map((c,i)=>c+h*v[i])),o,ref.D0,true); done++; yield {job:"freq",phase:"second derivatives",i:done,total,progress:(done+0.5)/(total+1)};
      const m=yield* forceGen(setXYZ(atoms0,x.map((c,i)=>c-h*v[i])),o,ref.D0,true); done++;
      HV.push(p.g.map((c,i)=>(c-m.g[i])/(2*h))); if(dmu) dV.push([0,1,2].map(c=>(p.mu[c]-m.mu[c])/(2*h)));
      if(k<nv-1) yield {job:"freq",phase:"second derivatives",i:done,total,progress:(done+0.5)/(total+1)}; }
    let asym=0; const A=new Float64Array(nv*nv);
    for(let k=0;k<nv;k++) for(let l=0;l<nv;l++) A[k*nv+l]=dot(V[k],HV[l]);
    for(let k=0;k<nv;k++) for(let l=0;l<k;l++){ asym=Math.max(asym,Math.abs(A[k*nv+l]-A[l*nv+k])); A[k*nv+l]=A[l*nv+k]=0.5*(A[k*nv+l]+A[l*nv+k]); }
    for(let k=0;k<nv;k++) for(let l=0;l<nv;l++){ const a=A[k*nv+l], vk=V[k], vl=V[l]; for(let i=0;i<n3;i++){ const c=a*vk[i]; if(c===0) continue; const r=i*n3; for(let j=0;j<n3;j++) H[r+j]+=c*vl[j]; } }
    if(dmu){ const Q=parseMethod(o,atoms0).charge, mu=ref.mu;
      for(let k=0;k<nv;k++) for(let c=0;c<3;c++) for(let j=0;j<n3;j++) dmu[c*n3+j]+=dV[k][c]*V[k][j];
      for(const u of T){ let d;
        if(u.shift!==undefined){ d=[0,0,0]; d[u.shift]=Q/u.len; }
        else{ const a=u.axis, r=[mu[0]-Q*u.centre[0],mu[1]-Q*u.centre[1],mu[2]-Q*u.centre[2]]; d=[(a[1]*r[2]-a[2]*r[1])/u.len,(a[2]*r[0]-a[0]*r[2])/u.len,(a[0]*r[1]-a[1]*r[0])/u.len]; }
        for(let c=0;c<3;c++) for(let j=0;j<n3;j++) dmu[c*n3+j]+=d[c]*u[j]; } }
    return {H,dmu,E:ref.E,grad:ref.g,mu:ref.mu,R:ref.R,asym,step:h,analytic:ref.analytic,evaluations:total+1};
  }
  /* normal modes from the second derivatives: mass-weight, project out translations and rotations, diagonalise.
     Method as in Wilson, Decius and Cross, Molecular Vibrations (1955). hess: 3N x 3N, hartree per bohr^2. dmu: 3 x 3N, e. */
  function normalModes(atoms,hess,dmu,opts){
    const nat=atoms.length, n3=3*nat, mass=massesOf(atoms,opts), w=mass.map(m=>Math.sqrt(m*PC.AMU)), x=new Float64Array(n3); atoms.forEach((a,i)=>{ x[i*3]=a.x; x[i*3+1]=a.y; x[i*3+2]=a.z; });
    const T=rigidBasis(x,w), Hm=new Float64Array(n3*n3), col=new Float64Array(n3);
    for(let j=0;j<n3;j++){ col.fill(0); col[j]=1; projectOut(col,T); const hc=new Float64Array(n3); for(let i=0;i<n3;i++){ let s=0; for(let k=0;k<n3;k++) s+=hess[i*n3+k]/(w[(i/3)|0]*w[(k/3)|0])*col[k]; hc[i]=s; } projectOut(hc,T); for(let i=0;i<n3;i++) Hm[i*n3+j]=hc[i]; }
    for(let i=0;i<n3;i++) for(let j=0;j<i;j++) Hm[i*n3+j]=Hm[j*n3+i]=0.5*(Hm[i*n3+j]+Hm[j*n3+i]);
    const es=eigSym(Hm,n3), modes=[];
    for(let k=0;k<n3;k++){ const v=new Float64Array(n3); for(let i=0;i<n3;i++) v[i]=es.U[i*n3+k]; let ov=0; for(const u of T){ const s=dot(u,v); ov+=s*s; } if(ov>0.5) continue;
      const lam=es.w[k], om=Math.sqrt(Math.abs(lam)), l=v.map((c,i)=>c/w[(i/3)|0]), ln=Math.sqrt(dot(l,l)), freq=(lam<0?-1:1)*om*PC.CM;
      const md={freq,imaginary:lam<0&&om*PC.CM>1,vector:Array.from(l,c=>c/ln),reducedMass:1/(ln*ln*PC.AMU),forceConstant:lam/(ln*ln),amplitude:om>1e-9?ln/Math.sqrt(om):0,ir:null,dipoleDerivative:null};
      if(dmu){ const d=[0,0,0]; for(let c=0;c<3;c++){ let s=0; for(let i=0;i<n3;i++) s+=dmu[c*n3+i]*l[i]; d[c]=s; } md.dipoleDerivative=d; md.ir=PC.IRKM*(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]); }
      modes.push(md); }
    modes.sort((a,b)=>a.freq-b.freq);
    let zpe=0; for(const m of modes) if(m.freq>0) zpe+=0.5*m.freq/PC.CM;
    return {modes,freqs:modes.map(m=>m.freq),ir:dmu?modes.map(m=>m.ir):null,zpe,nImaginary:modes.filter(m=>m.imaginary).length,linear:T.length===5,rigid:T.length,masses:mass};
  }
  /* ---- how many proper rotations map the molecule onto itself (the symmetry number of the rotational entropy) ---- */
  function symmetryNumber(atoms,tol){
    tol=tol||0.05; const nat=atoms.length, mass=atoms.map(a=>MASS_AVG[a.Z]||1); let mt=0; const c=[0,0,0];
    atoms.forEach((a,i)=>{ mt+=mass[i]; c[0]+=mass[i]*a.x; c[1]+=mass[i]*a.y; c[2]+=mass[i]*a.z; });
    const P=atoms.map(a=>[a.x-c[0]/mt,a.y-c[1]/mt,a.z-c[2]/mt]), len=v=>Math.hypot(v[0],v[1],v[2]), cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], dt=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
    if(nat<2) return 1;
    let ia=-1, ib=-1, best=0; for(let i=0;i<nat;i++) for(let j=0;j<nat;j++){ const s=len(cr(P[i],P[j])); if(s>best){ best=s; ia=i; ib=j; } }
    const maps=R=>P.every((p,i)=>{ const q=[dt(R[0],p),dt(R[1],p),dt(R[2],p)]; return P.some((r,j)=>atoms[j].Z===atoms[i].Z&&Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])<tol); });
    if(best<tol){ return maps([[-1,0,0],[0,-1,0],[0,0,-1]])?2:1; }       // linear: two ways round if the ends are alike
    const frame=(a,b)=>{ const e1=a.map(v=>v/len(a)), t=cr(a,b), e3=t.map(v=>v/len(t)), e2=cr(e3,e1); return [e1,e2,e3]; }, F=frame(P[ia],P[ib]); let count=0;
    for(let i=0;i<nat;i++){ if(atoms[i].Z!==atoms[ia].Z||Math.abs(len(P[i])-len(P[ia]))>tol) continue;
      for(let j=0;j<nat;j++){ if(j===i||atoms[j].Z!==atoms[ib].Z||Math.abs(len(P[j])-len(P[ib]))>tol||Math.abs(dt(P[i],P[j])-dt(P[ia],P[ib]))>tol*(len(P[ia])+len(P[ib]))) continue;
        if(len(cr(P[i],P[j]))<1e-6) continue; const G=frame(P[i],P[j]), R=[[0,0,0],[0,0,0],[0,0,0]];
        for(let r=0;r<3;r++) for(let q=0;q<3;q++) for(let k=0;k<3;k++) R[r][q]+=G[k][r]*F[k][q];
        if(maps(R)) count++; } }
    return Math.max(1,count);
  }
  /* ---- ideal-gas thermochemistry: rigid rotor and harmonic oscillators (McQuarrie, Statistical Mechanics (1976), chapters 5, 6 and 8) ---- */
  function thermo(atoms,freqs,opts){
    opts=opts||{}; const T=opts.T>0?opts.T:298.15, P=opts.P>0?opts.P:101325, nat=atoms.length, mass=massesOf(atoms,opts), kT=PC.KB*T, kJ=PC.KJ, Rg=PC.KB*kJ*1000;   // gas constant, J/(mol K)
    let mt=0; const c=[0,0,0]; atoms.forEach((a,i)=>{ mt+=mass[i]; c[0]+=mass[i]*a.x; c[1]+=mass[i]*a.y; c[2]+=mass[i]*a.z; });
    const I=new Float64Array(9); atoms.forEach((a,i)=>{ const r=[a.x-c[0]/mt,a.y-c[1]/mt,a.z-c[2]/mt], r2=r[0]*r[0]+r[1]*r[1]+r[2]*r[2]; for(let d=0;d<3;d++) for(let e=0;e<3;e++) I[d*3+e]+=mass[i]*PC.AMU*((d===e?r2:0)-r[d]*r[e]); });
    const mom=Array.from(eigSym(I,3).w), linear=nat>1&&mom[0]<LINEAR_TOL*mom[2], rot=mom.filter(v=>v>LINEAR_TOL*Math.max(mom[2],1e-30)).map(v=>0.5/v);   // rotational constants, hartree
    const sigma=opts.sigma>0?opts.sigma:symmetryNumber(atoms), mult=opts.mult>0?opts.mult:1;
    const mkg=mt*PC.AMU_KG, kTsi=PC.KB_SI*T, qt=Math.pow(2*PI*mkg*kTsi/(PC.PLANCK*PC.PLANCK),1.5)*kTsi/P;
    const St=Rg*(Math.log(qt)+2.5), Et=1.5*kT;
    let Sr=0, Er=0; if(nat>1){ if(linear){ Sr=Rg*(Math.log(kT/(sigma*rot[rot.length-1]))+1); Er=kT; } else{ Sr=Rg*(Math.log(Math.sqrt(PI*kT*kT*kT/(rot[0]*rot[1]*rot[2]))/sigma)+1.5); Er=1.5*kT; } }
    let Sv=0, Ev=0, zpe=0, used=0, skipped=0;
    let Cv=Rg*(1.5+(nat>1?(linear?1:1.5):0));
    for(const f of freqs){ if(!(f>1)){ skipped++; continue; } used++; const e=f/PC.CM, u=e/kT, ex=Math.exp(-u); zpe+=0.5*e; Ev+=e*ex/(1-ex); Sv+=Rg*(u*ex/(1-ex)-Math.log(1-ex)); Cv+=Rg*u*u*ex/((1-ex)*(1-ex)); }
    const Se=Rg*Math.log(mult), S=St+Sr+Sv+Se, U=Et+Er+Ev+zpe, Hc=U+kT, Sh=S/(kJ*1000), Gc=Hc-T*Sh, E=typeof opts.E==="number"?opts.E:null;
    return {T,P,sigma,mult,linear,mass:mt,zpe,rotationalConstants:rot.map(v=>v*PC.CM),moments:mom.map(v=>v/PC.AMU*PC.BOHR*PC.BOHR),
      Etrans:Et,Erot:Er,Evib:Ev+zpe,thermalEnergy:U,enthalpyCorrection:Hc,gibbsCorrection:Gc,
      S,Strans:St,Srot:Sr,Svib:Sv,Selec:Se,Cv,Cp:Cv+Rg,
      E,E0:E===null?null:E+zpe,U:E===null?null:E+U,H:E===null?null:E+Hc,G:E===null?null:E+Gc,
      modesUsed:used,modesSkipped:skipped,kJ};
  }
  /* ---- infrared spectrum as data: one stick per vibration, and the same sticks broadened to Lorentzian lines ---- */
  function irSpectrum(freqs,ir,opts){
    opts=opts||{}; const fwhm=opts.fwhm>0?opts.fwhm:20, sc=opts.scale>0?opts.scale:1, sticks=[]; let top=0;
    freqs.forEach((f,i)=>{ if(f>1&&ir&&ir[i]!=null){ sticks.push({freq:f*sc,intensity:ir[i],mode:i}); top=Math.max(top,f*sc); } });
    const lo=opts.min>=0?opts.min:0, hi=opts.max>0?opts.max:Math.max(4000,Math.ceil((top+200)/100)*100), st=opts.step>0?opts.step:2, n=Math.floor((hi-lo)/st)+1, xs=new Float32Array(n), ys=new Float32Array(n), hw=fwhm/2;
    for(let k=0;k<n;k++){ const v=lo+k*st; let s=0; for(const p of sticks){ const d=v-p.freq; s+=p.intensity*hw/(PI*(d*d+hw*hw)); } xs[k]=v; ys[k]=s; }
    return {x:xs,y:ys,sticks,fwhm,scale:sc,shape:"Lorentzian",xUnit:"cm-1",yUnit:"km/mol per cm-1",stickUnit:"km/mol"};
  }
  function* freqGen(atoms,opts){
    opts=opts||{}; const hs=yield* hessGen(atoms,opts), nm=normalModes(atoms,hs.H,hs.dmu,opts), T=rigidBasis(Float64Array.from(atoms.flatMap(a=>[a.x,a.y,a.z])),new Float64Array(atoms.length).fill(1)), g=projectOut(Float64Array.from(hs.grad),T);
    let gmax=0; for(const v of g) gmax=Math.max(gmax,Math.abs(v));
    const pm=parseMethod(optsOf(opts),atoms), th=thermo(atoms,nm.freqs,{T:opts.T,P:opts.P,sigma:opts.sigma,mult:pm.mult,masses:nm.masses,E:hs.E});
    yield {job:"freq",done:true,progress:1,E:hs.E,label:hs.R.label,atoms:atoms.map(a=>[a.x,a.y,a.z]),freqs:nm.freqs,ir:nm.ir,modes:nm.modes,zpe:nm.zpe,nImaginary:nm.nImaginary,linear:nm.linear,masses:nm.masses,
      gmax,stationary:gmax<OPT_DEF.gmax*2,isMinimum:nm.nImaginary===0&&gmax<OPT_DEF.gmax*2,thermo:th,spectrum:nm.ir?irSpectrum(nm.freqs,nm.ir,opts):null,
      hessian:hs.H,dipoleDerivatives:hs.dmu,fdStep:hs.step,evaluations:hs.evaluations,hessianAsymmetry:hs.asym,analyticForces:hs.analytic,dipole:hs.R.dipole,dipoleVec:hs.R.dipoleVec};
  }
  /* ---- long jobs, advanced one piece at a time: jobStart(msg), then jobTick() until a frame has done:true; jobStop() abandons it ---- */
  let job=null;
  function* jobGen(msg){
    const kind=msg.job||"opt";
    if(kind==="grad"){ const r=yield* forceGen(msg.atoms.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),optsOf(msg),msg.D0,false); yield {job:"grad",done:true,progress:1,E:r.E,grad:Array.from(r.g),analytic:r.analytic,label:r.R.label,dipole:r.R.dipole,dipoleVec:r.R.dipoleVec}; return; }
    if(kind==="freq"){ yield* freqGen(msg.atoms,msg); return; }
    if(kind!=="opt"&&kind!=="optfreq") throw new Error("unknown job "+kind);
    let last=null; const both=kind==="optfreq";
    let at=msg.atoms, D0=msg.D0, steps=0, energies=[], followed=0;
    for(;;){
      for(const f of optGen(at,Object.assign({},msg,{D0}))){ if(f.busy===undefined&&f.sub===undefined){ f.step+=steps; if(f.done){ last=f; steps=f.steps=f.step; energies=f.energies=energies.concat(f.energies); f.followed=followed; if(both&&f.converged){ f.done=false; f.optDone=true; } } if(both&&f.progress!==undefined) f.progress*=0.3; } yield f; }
      if(!both||!last.converged) return;
      at=msg.atoms.map((a,i)=>Object.assign({},a,{x:last.atoms[i][0],y:last.atoms[i][1],z:last.atoms[i][2]})); D0=last.D0; let fin=null;
      for(const f of freqGen(at,Object.assign({},msg,{D0}))){ if(f.progress!==undefined) f.progress=0.3+0.7*f.progress; if(f.done){ fin=f; break; } yield f; }
      fin.opt={converged:last.converged,steps,E:last.E,energies,gmax:last.gmax,grms:last.grms,reason:last.reason,followed};
      /* a saddle point, and the caller asked to go on: step off along the mode with the imaginary frequency and optimise again */
      if(msg.follow&&fin.nImaginary>0&&followed<3){ followed++; const v=fin.modes[0].vector; let big=0; for(let i=0;i<at.length;i++) big=Math.max(big,Math.hypot(v[i*3],v[i*3+1],v[i*3+2]));
        yield {job:"freq",saddle:true,followed,freqs:fin.freqs,imaginary:fin.freqs[0],progress:0.3,E:fin.E,atoms:fin.atoms};
        at=displaceAlong(at,v,0.15/big); continue; }
      yield fin; return; }
  }
  function jobStart(msg){ job={id:msg.id,kind:msg.job||"opt",gen:jobGen(msg),t0:Date.now()}; return job; }
  function jobTick(){ if(!job) return null; const j=job, r=j.gen.next(); if(r.done){ if(job===j) job=null; return null; }
    const f=r.value; f.id=j.id; if(f.job===undefined){ f.job=j.kind; f.busy=true; } f.ms=Date.now()-j.t0; if(f.done&&job===j) job=null; return f; }
  function jobStop(){ job=null; }
  /* the same jobs in one call. onFrame(frame) is called for every frame; returning false stops the job. */
  function runJob(msg,onFrame){ const gen=jobGen(msg); let last=null; for(const f of gen){ if(f.job===undefined){ f.job=msg.job||"opt"; f.busy=true; } if(!f.busy) last=f; if(onFrame&&onFrame(f)===false) return Object.assign({cancelled:true},last||{}); } return last; }
  const optimise=(atoms,opts,onFrame)=>runJob(Object.assign({},opts,{atoms,job:"opt"}),onFrame);
  const vibrations=(atoms,opts,onFrame)=>runJob(Object.assign({},opts,{atoms,job:"freq"}),onFrame);
  const displaceAlong=(atoms,vector,amount)=>atoms.map((a,i)=>Object.assign({},a,{x:a.x+amount*vector[i*3],y:a.y+amount*vector[i*3+1],z:a.z+amount*vector[i*3+2]}));
  /*MOLOPT-DATA-BEGIN  generated by tools/molopt-data.py from the tables inside PySCF 2.15.1 (CODATA 2018); do not edit by hand */
  const MASS_AVG=[0.0,1.008,4.002602,6.94,9.0121831,10.81,12.011,14.007,15.999,18.998403163,20.1797,22.98976928,24.305,26.9815385,28.085,30.973761998,32.06,35.45,39.948,39.0983,40.078,44.955908,47.867,50.9415,51.9961,54.938044,55.845,58.933194,58.6934,63.546,65.38,69.723,72.63,74.921595,78.971,79.904,83.798,85.4678,87.62,88.90584,91.224,92.90637,95.95,97.90721,101.07,102.9055,106.42,107.8682,112.414,114.818,118.71,121.76,127.6,126.90447,131.293];
  const PC={AMU:1822.8884858012984,CM:219474.63111558527,KB:3.166810518619021e-06,KJ:2625.4996352210997,DEBYE:2.5417464157449032,BOHR:0.52917721092,IRKM:1777097.7573321008,HART_J:4.359744644911914e-18,PLANCK:6.62607004e-34,KB_SI:1.38064852e-23,AMU_KG:1.660539040427164e-27,BOHR_M:5.2917721092e-11,NA:6.022140857e+23};
  /*MOLOPT-DATA-END*/
  const MOLOPT={gradient,optimise,vibrations,normalModes,thermo,irSpectrum,symmetryNumber,displaceAlong,jobStart,jobTick,jobStop,runJob,gradAnalytic,modelHessian};
  /*MOLOPT-END*/
  /*MOLCHEM-DATA-BEGIN  generated by tools/molchem-data.py from basis_set_exchange 0.12 and PySCF 2.15.1; do not edit by hand */
const BASIS={"sto-3g":{name:"STO-3G",pure:1,zmax:54,el:{1:[["s",[3.425250914,.6239137298,.168855404],[.1543289673,.5353281423,.4446345422]]],2:[["s",[6.362421394,1.158922999,.3136497915],[.1543289673,.5353281423,.4446345422]]],3:[["s",[16.11957475,2.936200663,.794650487],[.1543289673,.5353281423,.4446345422]],["sp",[.6362897469,.1478600533,.0480886784],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],4:[["s",[30.16787069,5.495115306,1.487192653],[.1543289673,.5353281423,.4446345422]],["sp",[1.31483311,.3055389383,.0993707456],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],5:[["s",[48.79111318,8.887362172,2.40526704],[.1543289673,.5353281423,.4446345422]],["sp",[2.236956142,.5198204999,.16906176],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],6:[["s",[71.61683735,13.04509632,3.53051216],[.1543289673,.5353281423,.4446345422]],["sp",[2.941249355,.6834830964,.2222899159],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],7:[["s",[99.10616896,18.05231239,4.885660238],[.1543289673,.5353281423,.4446345422]],["sp",[3.780455879,.8784966449,.2857143744],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],8:[["s",[130.7093214,23.80886605,6.443608313],[.1543289673,.5353281423,.4446345422]],["sp",[5.033151319,1.169596125,.38038896],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],9:[["s",[166.679134,30.36081233,8.216820672],[.1543289673,.5353281423,.4446345422]],["sp",[6.464803249,1.502281245,.4885884864],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],10:[["s",[207.015607,37.70815124,10.20529731],[.1543289673,.5353281423,.4446345422]],["sp",[8.24631512,1.916266291,.6232292721],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]]],11:[["s",[250.77243,45.67851117,12.36238776],[.1543289673,.5353281423,.4446345422]],["sp",[12.04019274,2.797881859,.909958017],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.478740622,.4125648801,.1614750979],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],12:[["s",[299.2374137,54.50646845,14.75157752],[.1543289673,.5353281423,.4446345422]],["sp",[15.12182352,3.513986579,1.142857498],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.395448293,.3893265318,.1523797659],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],13:[["s",[351.4214767,64.01186067,17.32410761],[.1543289673,.5353281423,.4446345422]],["sp",[18.89939621,4.391813233,1.42835397],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.395448293,.3893265318,.1523797659],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],14:[["s",[407.7975514,74.28083305,20.10329229],[.1543289673,.5353281423,.4446345422]],["sp",[23.19365606,5.389706871,1.752899952],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.478740622,.4125648801,.1614750979],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],15:[["s",[468.3656378,85.31338559,23.08913156],[.1543289673,.5353281423,.4446345422]],["sp",[28.03263958,6.514182577,2.118614352],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.743103231,.4863213771,.1903428909],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],16:[["s",[533.1257359,97.1095183,26.28162542],[.1543289673,.5353281423,.4446345422]],["sp",[33.32975173,7.745117521,2.518952599],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.029194274,.5661400518,.2215833792],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],17:[["s",[601.3456136,109.5358542,29.64467686],[.1543289673,.5353281423,.4446345422]],["sp",[38.96041889,9.053563477,2.944499834],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.129386495,.5940934274,.232524141],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],18:[["s",[674.4465184,122.8512753,33.24834945],[.1543289673,.5353281423,.4446345422]],["sp",[45.16424392,10.495199,3.413364448],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.621366518,.731354605,.2862472356],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]]],19:[["s",[771.5103681,140.5315766,38.03332899],[.1543289673,.5353281423,.4446345422]],["sp",[52.40203979,12.1771071,3.960373165],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[3.651583985,1.018782663,.3987446295],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]],["sp",[.5039822505,.1860011465,.08214006743],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]]],20:[["s",[854.0324951,155.5630851,42.10144179],[.1543289673,.5353281423,.4446345422]],["sp",[59.56029944,13.8405327,4.501370797],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[4.374706256,1.220531941,.4777079296],[-.219620369,.2255954336,.900398426],[.01058760429,.5951670053,.462001012]],["sp",[.4558489757,.168236941,.07429520696],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]]],21:[["s",[941.662425,171.5249862,46.42135516],[.1543289673,.5353281423,.4446345422]],["sp",[67.17668771,15.61041754,5.076992278],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[4.698159231,1.433088313,.5529300235],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.6309328384,.2328538976,.1028307363],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[.5517000679,.1682861055,.0649300112],[.2197679508,.6555473627,.286573259]]],22:[["s",[1033.571245,188.2662926,50.95220601],[.1543289673,.5353281423,.4446345422]],["sp",[75.2512046,17.48676162,5.687237606],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[5.395535474,1.645810296,.6350047773],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.7122640246,.2628702203,.1160862609],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[1.645981194,.5020767279,.1937168103],[.2197679508,.6555473627,.286573259]]],23:[["s",[1130.762517,205.9698041,55.74346711],[.1543289673,.5353281423,.4446345422]],["sp",[83.78385011,19.46956493,6.332106784],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[6.141151276,1.873246881,.7227568825],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.7122640246,.2628702203,.1160862609],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[2.964817927,.9043639676,.3489317337],[.2197679508,.6555473627,.286573259]]],24:[["s",[1232.32045,224.4687082,60.74999251],[.1543289673,.5353281423,.4446345422]],["sp",[92.77462423,21.55882749,7.01159981],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[6.899488096,2.104563782,.8120061343],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.7547780537,.2785605708,.1230152851],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[4.241479241,1.29378636,.4991829993],[.2197679508,.6555473627,.286573259]]],25:[["s",[1337.153266,243.5641365,65.91796062],[.1543289673,.5353281423,.4446345422]],["sp",[102.0220021,23.70771923,7.710486098],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[7.701960922,2.349343572,.9064497869],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.6709822861,.2476346626,.1093580779],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[5.426950461,1.655392868,.6387020316],[.2197679508,.6555473627,.286573259]]],26:[["s",[1447.400411,263.6457916,71.35284019],[.1543289673,.5353281423,.4446345422]],["sp",[111.9194891,26.00768236,8.45850549],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[8.548569754,2.60758625,1.00608784],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.5921156814,.2185279254,.0965042359],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[6.411803475,1.955804428,.7546101508],[.2197679508,.6555473627,.286573259]]],27:[["s",[1560.83467,284.3079835,76.94483567],[.1543289673,.5353281423,.4446345422]],["sp",[122.2751047,28.41410473,9.241148731],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[9.43931459,2.879291816,1.110920295],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.5921156814,.2185279254,.0965042359],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[7.664527389,2.337925151,.9020442052],[.2197679508,.6555473627,.286573259]]],28:[["s",[1679.771028,305.9723896,82.80806943],[.1543289673,.5353281423,.4446345422]],["sp",[132.8588899,30.87354878,10.04103627],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[10.33074335,3.151206003,1.215833241],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.6309328384,.2328538976,.1028307363],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[8.627722755,2.631730438,1.015403419],[.2197679508,.6555473627,.286573259]]],29:[["s",[1801.80673,328.201345,88.82409228],[.1543289673,.5353281423,.4446345422]],["sp",[144.1212184,33.49067173,10.89220588],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[11.30775402,3.449225397,1.330818388],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.6309328384,.2328538976,.1028307363],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[9.64791193,2.942920654,1.135470278],[.2197679508,.6555473627,.286573259]]],30:[["s",[1929.432301,351.4485021,95.11568021],[.1543289673,.5353281423,.4446345422]],["sp",[155.8416755,36.21425391,11.77799934],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[12.28152744,3.746257327,1.445422541],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366]],["sp",[.8897138854,.328360379,.1450074055],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["d",[10.94737077,3.339297018,1.288404602],[.2197679508,.6555473627,.286573259]]],31:[["s",[2061.424532,375.4910517,101.6225324],[.1543289673,.5353281423,.4446345422]],["sp",[167.761868,38.98425028,12.67888813],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.7985243736,.2947057141,.1301451506],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[12.6150552,3.847993927,1.484675684],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],32:[["s",[2196.384229,400.0741292,108.2756726],[.1543289673,.5353281423,.4446345422]],["sp",[180.389038,41.91853304,13.63320795],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.98583256,.363834215,.1606730254],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[14.19665619,4.33043264,1.670815538],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],33:[["s",[2337.065673,425.6994298,115.210879],[.1543289673,.5353281423,.4446345422]],["sp",[193.1970535,44.8948404,14.60119548],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.107681464,.4088041239,.1805322114],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[15.87163584,4.841354819,1.867945198],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],34:[["s",[2480.626814,451.8492708,122.2880464],[.1543289673,.5353281423,.4446345422]],["sp",[206.157878,47.90665727,15.5807318],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.214644297,.4482801363,.1979652346],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[17.63999414,5.380760465,2.076064666],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],35:[["s",[2629.997471,479.0573224,129.651607],[.1543289673,.5353281423,.4446345422]],["sp",[219.8350255,51.08493222,16.61440546],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.396037488,.5152256318,.2275290713],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[19.50173109,5.948649577,2.29517394],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],36:[["s",[2782.160055,506.773927,137.1528019],[.1543289673,.5353281423,.4446345422]],["sp",[233.9514118,54.36527681,17.68127533],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[1.590049336,.5868282053,.2591495227],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["spd",[21.45684671,6.545022156,2.525273021],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],37:[["s",[2938.601529,535.2699368,144.8649342],[.1543289673,.5353281423,.4446345422]],["sp",[248.5070369,57.74769105,18.78134142],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.24779682,.8295783935,.3663505653],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["sp",[.4869939919,.2622161565,.1158254875],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[23.50534097,7.169878201,2.766361909],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],38:[["s",[3100.983951,564.8480978,152.8699389],[.1543289673,.5353281423,.4446345422]],["sp",[263.5019007,61.23217493,19.91460372],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.461032403,.9082757342,.4011041407],[-.3088441214,.01960641165,1.131034442],[-.12154686,.5715227604,.5498949471]],["sp",[.4370804803,.2353408164,.1039541771],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[25.57886692,7.802369707,3.010396794],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]]],39:[["s",[3266.026869,594.9108712,161.0060986],[.1543289673,.5353281423,.4446345422]],["sp",[277.9377244,64.58674989,21.00561561],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.527274884,.9841077401,.4332066499],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4370804803,.2353408164,.1039541771],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[28.96238417,8.834450311,3.408605577],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[.4576323918,.1781996813,.07844393842],[.1250662138,.6686785577,.3052468245]]],40:[["s",[3435.348677,625.7530498,169.3531958],[.1543289673,.5353281423,.4446345422]],["sp",[293.7830292,68.26885797,22.20315144],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[2.827607815,1.101055827,.4846874856],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4869939919,.2622161565,.1158254875],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[30.73293103,9.374523538,3.616982618],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[.8878301887,.3457164736,.1521852428],[.1250662138,.6686785577,.3052468245]]],41:[["s",[3610.742864,657.7013201,177.9996445],[.1543289673,.5353281423,.4446345422]],["sp",[310.0675728,72.05303569,23.43388348],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[3.14479843,1.224568208,.5390579399],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4869939919,.2622161565,.1158254875],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[33.01997858,10.07214594,3.886147028],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[1.344878866,.5236888594,.2305291251],[.1250662138,.6686785577,.3052468245]]],42:[["s",[3788.666115,690.1102623,186.7707691],[.1543289673,.5353281423,.4446345422]],["sp",[326.4309567,75.8555342,24.67057401],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[3.496895188,1.361672861,.5994117456],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.5129625081,.276198597,.1220017773],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[35.46948129,10.81932234,4.174430912],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[1.702112315,.6627937127,.291763424],[.1250662138,.6686785577,.3052468245]]],43:[["s",[3970.868257,723.2986098,195.7528311],[.1543289673,.5353281423,.4446345422]],["sp",[343.5846323,79.84167952,25.96699219],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[3.829752708,1.491285854,.656467704],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4616999826,.2485968963,.1098096207],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[38.08991983,11.61863962,4.482832367],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[2.101373228,.8182638428,.360201758],[.1250662138,.6686785577,.3052468245]]],44:[["s",[4159.27421,757.6169894,205.0407239],[.1543289673,.5353281423,.4446345422]],["sp",[360.7986561,83.84184843,27.26797127],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[4.197516371,1.634491118,.7195070139],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4131354848,.2224479167,.09825915662],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[40.71751678,12.42014044,4.792076302],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[2.390895761,.9310024167,.4098295558],[.1250662138,.6686785577,.3052468245]]],45:[["s",[4350.077794,792.3721005,214.4468133],[.1543289673,.5353281423,.4446345422]],["sp",[378.4334264,87.93978981,28.60074899],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[4.540857408,1.768186338,.7783599789],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4131354848,.2224479167,.09825915662],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[43.52179455,13.27553454,5.122113939],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[2.779066094,1.082153932,.476366825],[.1250662138,.6686785577,.3052468245]]],46:[["s",[4545.160269,827.9066168,224.0638402],[.1543289673,.5353281423,.4446345422]],["sp",[396.4889433,92.13550365,29.96532535],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[4.919104589,1.91547383,.8431962954],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4370804803,.2353408164,.1039541771],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[46.41945097,14.15941211,5.463141383],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[3.025977448,1.178299934,.5186905316],[.1250662138,.6686785577,.3052468245]]],47:[["s",[4744.521634,864.2205383,233.8918045],[.1543289673,.5353281423,.4446345422]],["sp",[414.9652069,96.42898995,31.36170035],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[5.29023045,2.059988316,.9068119281],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.4370804803,.2353408164,.1039541771],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[49.41048605,15.07177314,5.815158634],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[3.283395668,1.278537254,.5628152469],[.1250662138,.6686785577,.3052468245]]],48:[["s",[4950.261905,901.6963856,244.0342313],[.1543289673,.5353281423,.4446345422]],["sp",[433.4469385,100.7237469,32.75848861],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[5.674851796,2.209757875,.9727408566],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204]],["sp",[.5949150981,.320325,.1414931855],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[52.59279235,16.042478,6.189686744],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["d",[3.642963976,1.41855129,.62444977],[.1250662138,.6686785577,.3052468245]]],49:[["s",[5158.224714,939.5770707,254.2862231],[.1543289673,.5353281423,.4446345422]],["sp",[452.3313223,105.1120716,34.18570799],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.5669230612,.3052530187,.1348356264],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[55.97539769,17.07428044,6.587788204],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[5.04854918,1.965878882,.8653847237],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]],50:[["s",[5370.466413,978.2371611,264.7491522],[.1543289673,.5353281423,.4446345422]],["sp",[472.0515322,109.6946243,35.67609636],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.623581642,.3357601616,.1483111678],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[59.15141188,18.043066,6.96157579],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[5.583138529,2.174045204,.9570200509],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]],51:[["s",[5586.987002,1017.676657,275.4230189],[.1543289673,.5353281423,.4446345422]],["sp",[492.1924888,114.3749494,37.19828336],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.6529226928,.3515585034,.1552895732],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[62.52179775,19.07114112,7.358239131],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[6.120693149,2.383366187,1.049163663],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]],52:[["s",[5810.061591,1058.309972,286.4199797],[.1543289673,.5353281423,.4446345422]],["sp",[512.754192,119.1530471,38.752269],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.7012713483,.3775912653,.166788702],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[65.98556227,20.1276997,7.765892279],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[6.707956921,2.612043655,1.149828048],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]],53:[["s",[6035.183623,1099.316231,297.5178737],[.1543289673,.5353281423,.4446345422]],["sp",[533.7366418,124.0289171,40.33805328],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.7900364582,.4253857892,.1879003836],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[69.54270545,21.21274175,8.184535234],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[7.295991196,2.841021154,1.250624506],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]],54:[["s",[6264.584546,1141.101895,308.8267052],[.1543289673,.5353281423,.4446345422]],["sp",[555.1398381,129.0025597,41.9556362],[-.09996722919,.3995128261,.7001154689],[.155916275,.6076837186,.3919573931]],["sp",[.8910101433,.4797538759,.2119157236],[-.3842642608,-.1972567438,1.375495512],[-.3481691526,.629032369,.6662832743]],["spd",[73.07773504,22.29103845,8.600575622],[-.2277635023,.2175436044,.9166769611],[.004951511155,.5777664691,.4846460366],[.2197679508,.6555473627,.286573259]],["spd",[7.90872828,3.079617799,1.355655337],[-.3306100626,.05761095338,1.115578745],[-.1283927634,.5852047641,.543944204],[.1250662138,.6686785577,.3052468245]]]}},
"3-21g":{name:"3-21G",pure:0,zmax:36,el:{1:[["s",[5.447178,.82454724],[.1562849787,.9046908767]],["s",[.18319158],[1.0]]],2:[["s",[13.6267,1.99935],[.1752298718,.8934823465]],["s",[.382993],[1.0]]],3:[["s",[36.8382,5.48172,1.11327],[.06966866381,.3813463493,.6817026244]],["sp",[.540205,.102255],[-.2631264058,1.143387418],[.1615459708,.9156628347]],["sp",[.0285645],[1.0],[1.0]]],4:[["s",[71.8876,10.7289,2.22205],[.06442630975,.3660960554,.6959341053]],["sp",[1.29548,.268881],[-.4210640659,1.224070192],[.2051319237,.8825276719]],["sp",[.0773501],[1.0],[1.0]]],5:[["s",[116.434,17.4314,3.68016],[.06296046589,.3633038032,.6972546223]],["sp",[2.28187,.465248],[-.3686634773,1.199444806],[.2311519023,.8667636337]],["sp",[.124328],[1.0],[1.0]]],6:[["s",[172.256,25.9109,5.53335],[.06176690738,.3587940429,.7007130837]],["sp",[3.66498,.770545],[-.3958951621,1.215834356],[.2364599466,.8606188057]],["sp",[.195857],[1.0],[1.0]]],7:[["s",[242.766,36.4851,7.81449],[.05986570051,.352955003,.706513006]],["sp",[5.42522,1.14915],[-.4133000774,1.224417267],[.2379720162,.8589530586]],["sp",[.283205],[1.0],[1.0]]],8:[["s",[322.037,48.4308,10.4206],[.05923939339,.3514999608,.707657921]],["sp",[7.40294,1.5762],[-.4044535832,1.221561761],[.244586107,.8539553735]],["sp",[.373684],[1.0],[1.0]]],9:[["s",[413.801,62.2446,13.434],[.05854830293,.3493080175,.7096320355]],["sp",[9.77759,2.08617],[-.4073262777,1.223137831],[.2466800032,.852321011]],["sp",[.482383],[1.0],[1.0]]],10:[["s",[515.724,77.6538,16.8136],[.05814303044,.3479511822,.7107143721]],["sp",[12.483,2.66451],[-.4099223208,1.224310958],[.2474599836,.8517429435]],["sp",[.60625],[1.0],[1.0]]],11:[["s",[547.613,82.0678,17.6917],[.06749111801,.393505105,.6656051776]],["sp",[17.5407,3.79398,.906441],[-.111937029,.2546540659,.8444172187],[.1282330093,.4715330341,.6042730437]],["sp",[.501824,.0609458],[-.2196604975,1.089122467],[.009066487958,.9972017754]],["sp",[.0244349],[1.0],[1.0]]],12:[["s",[652.841,98.3805,21.2996],[.06759814295,.3917776694,.6666604374]],["sp",[23.3727,5.19953,1.31508],[-.1102459524,.1841189206,.8963986133],[.1210138991,.462809614,.6069064938]],["sp",[.611349,.141841],[-.3611025933,1.215055361],[.0242633092,.9866733739]],["sp",[.0464011],[1.0],[1.0]]],13:[["s",[775.737,116.952,25.3326],[.06683469647,.3890609795,.6694679647]],["sp",[29.4796,6.63314,1.72675],[-.1079020233,.1462450316,.9237301994],[.1175739856,.4611739433,.6055349256]],["sp",[.94616,.202506],[-.3203269091,1.184119664],[.05193828087,.9726596417]],["sp",[.0639088],[1.0],[1.0]]],14:[["s",[910.655,137.336,29.7601],[.06608223959,.3862286469,.6723793854]],["sp",[36.6716,8.31729,2.21645],[-.1045110359,.1074100369,.9514463269],[.1133550147,.4575780593,.6074270787]],["sp",[1.07913,.302422],[-.3761078795,1.251649599],[.06710299112,.9568828734]],["sp",[.0933392],[1.0],[1.0]]],15:[["s",[1054.9,159.195,34.5304],[.06554071355,.3840360794,.6745411394]],["sp",[44.2866,10.1019,2.73997],[-.1021300535,.08159224271,.9697885076],[.1108510025,.4564950104,.6069360139]],["sp",[1.21865,.395546],[-.3714960219,1.270993496],[.09158231022,.9349241043]],["sp",[.122811],[1.0],[1.0]]],16:[["s",[1210.62,182.747,39.6673],[.06500708187,.3820398935,.6765448113]],["sp",[52.2236,11.9629,3.28911],[-.1003099399,.06508766099,.9814544117],[.1096459702,.4576488757,.6042608359]],["sp",[1.22384,.457303],[-.2860888537,1.228059372],[.1647769947,.8708549722]],["sp",[.142269],[1.0],[1.0]]],17:[["s",[1376.4,207.857,45.1554],[.06458270228,.3803630134,.6781900239]],["sp",[60.8014,13.9765,3.8871],[-.09876395275,.05113382731,.9913375295],[.1085980585,.4586822471,.6019623243]],["sp",[1.35299,.526955],[-.2224014841,1.182522574],[.2192157972,.8223202393]],["sp",[.166714],[1.0],[1.0]]],18:[["s",[1553.71,234.678,51.0121],[.06417071258,.3787970742,.6797521332]],["sp",[70.0453,16.1473,4.53492],[-.09746613989,.03905691599,.9999164093],[.1076190408,.4595761744,.6000412277]],["sp",[1.54209,.607267],[-.1768655685,1.146897202],[.255687013,.7898420401]],["sp",[.195373],[1.0],[1.0]]],19:[["s",[1721.1755,260.01633,56.624554],[.06487469617,.3808592775,.67736806]],["sp",[71.5572,15.4389424,4.47455105],[-.1093428919,.1130640319,.9462575025],[.1339654251,.5302672723,.5117991842]],["sp",[4.12127529,1.18862064,.375673835],[-.2699729532,.3646322562,.8107532645],[.0199492229,.4340213019,.6453225709]],["sp",[.244576558,.0389717494],[-.2688250168,1.128982555],[.000308103547,.999878716]],["sp",[.0160625463],[1.0],[1.0]]],20:[["s",[1915.4348,289.53324,63.106352],[.06462369791,.3798375877,.6783293781]],["sp",[80.397442,17.3307503,5.0836238],[-.10930278,.108899576,.9492767537],[.135433159,.5372214579,.5018043829]],["sp",[4.78222942,1.46255792,.479222956],[-.2816073771,.3410510241,.8381044043],[.01900927729,.4360377329,.6386709258]],["sp",[.439682424,.0591304016],[-.269704857,1.11329271],[.000308110507,.9998964139]],["sp",[.0238970117],[1.0],[1.0]]],21:[["s",[2119.8874,320.42986,69.898928],[.06442079848,.3791602911,.678962884]],["sp",[89.7645031,19.3850955,5.73142309],[-.109383705,.105069872,.952204546],[.1363278069,.5418597835,.4950550715]],["sp",[5.49193764,1.74374151,.566227342],[-.28521074,.324155542,.8565920529],[.01761355971,.4336448242,.6425506952]],["sp",[.516801508,.0672140384],[-.2626779794,1.108078977],[.0003270566751,.9998935093]],["sp",[.0259845179],[1.0],[1.0]],["d",[5.7222148,1.3608495],[.2652364479,.8558605398]],["d",[.32265162],[1.0]]],22:[["s",[2335.0198,353.04415,77.058452],[.06421660118,.3784120069,.6796813125]],["sp",[99.5738705,21.5467063,6.41396547],[-.109471907,.101942671,.9546223767],[.137296603,.5458753479,.4890680879]],["sp",[6.23827944,1.99610751,.646489872],[-.286137163,.32182776,.8595510999],[.0192366508,.440442159,.635619507]],["sp",[.573284881,.073119423],[-.2424499988,1.100074629],[.0002920157911,.9999066954]],["sp",[.0265379378],[1.0],[1.0]],["d",[7.0836661,1.7096341],[.2629209951,.8557720832]],["d",[.41412248],[1.0]]],23:[["s",[2563.8772,387.53404,84.598229],[.06394750087,.3775940051,.6805421093]],["sp",[109.793821,23.7692126,7.12296144],[-.109835531,.100707039,.9556327203],[.138420969,.550489417,.482416532]],["sp",[6.98120403,2.2198392,.719803015],[-.2884588118,.3364356998,.8481903234],[.0218207543,.4567615759,.6186749609]],["sp",[.631261952,.0800616624],[-.236489879,1.097720655],[.000189953582,.9999396449]],["sp",[.0288648917],[1.0],[1.0]],["d",[8.3429169,2.0329441],[.264062,.8539664831]],["d",[.49571154],[1.0]]],24:[["s",[2798.2944,423.13696,92.438861],[.06382379506,.3770839708,.6809888473]],["sp",[120.280562,26.0372708,7.84417248],[-.117779001,.101431123,.9571981377],[.139878183,.5559834482,.4748183482]],["sp",[7.79327565,2.49719613,.805141892],[-.2888567131,.3351146841,.8502480973],[.0221847092,.4616249951,.6145386131]],["sp",[.703920564,.0861619533],[-.2322507691,1.093671325],[.000179964484,.9999447611]],["sp",[.0321988193],[1.0],[1.0]],["d",[9.6253386,2.3622643],[.26559591,.8521556801]],["d",[.5770944],[1.0]]],25:[["s",[3041.6859,460.09006,100.59577],[.06374489896,.3767489939,.6812473889]],["sp",[131.767314,28.5691521,8.66050106],[-.110296367,.09818963362,.9576594692],[.1404540159,.5578022288,.4715006178]],["sp",[8.56908067,2.76817845,.88728821],[-.291713546,.3439630141,.8451974601],[.02422378882,.4686597613,.6074211264]],["sp",[.767442616,.0920252674],[-.2300038851,1.091450305],[.0003078885511,.9999073623]],["sp",[.0332648975],[1.0],[1.0]],["d",[11.068839,2.7307068],[.2652718099,.8517944796]],["d",[.66850948],[1.0]]],26:[["s",[3299.1837,499.08856,109.16137],[.06358589971,.3762015983,.6817844969]],["sp",[143.465173,31.1685754,9.4836124],[-.110551719,.09684680919,.9587974389],[.141100612,.5603873671,.467644354]],["sp",[9.4645649,3.10037344,.986493009],[-.2920555188,.3375235918,.8519416294],[.023762013,.4689112821,.6083112671]],["sp",[.853412341,.098812218],[-.227944113,1.08828738],[-.0004262652045,1.000123759]],["sp",[.0364421376],[1.0],[1.0]],["d",[12.3544893,3.0556053],[.2686109881,.8492716654]],["d",[.73859089],[1.0]]],27:[["s",[3564.7622,539.39085,118.04489],[.06348660328,.3758181194,.6821217353]],["sp",[155.438248,33.8156136,10.3332342],[-.110986721,.09676741612,.9589921222],[.142064159,.5634438691,.4630244281]],["sp",[10.3815241,3.38271434,1.07695385],[-.2922621778,.3432507278,.8469634444],[.0263132605,.4769170349,.5991542759]],["sp",[.909015549,.10504056],[-.2174599202,1.084998461],[.00022844284,.999933738]],["sp",[.0372565763],[1.0],[1.0]],["d",[13.740698,3.4089829],[.2709549812,.8473420555]],["d",[.81864095],[1.0]]],28:[["s",[3848.0051,582.03069,127.36744],[.06326609847,.3751709909,.6828237835]],["sp",[168.289583,36.6563304,11.2321236],[-.111115076,.09532380108,.9601612858],[.14249049,.565546996,.459992587]],["sp",[11.3587731,3.73884622,1.1824627],[-.2920603921,.3375407231,.8525329813],[.0261376246,.4765979969,.6003798419]],["sp",[.988903841,.111024964],[-.2136872217,1.081932884],[.000294351409,.9999170232]],["sp",[.0392582249],[1.0],[1.0]],["d",[15.220694,3.7860201],[.272605966,.845927907]],["d",[.90455739],[1.0]]],29:[["s",[4134.3022,625.49122,136.95556],[.06318780134,.374844808,.6831002145]],["sp",[181.496033,39.5743119,12.1624638],[-.111319839,.09448678911,.9608790191],[.1430844431,.5677561013,.4567141082]],["sp",[12.3511149,4.04965102,1.27922538],[-.2922230629,.3429908579,.8479462667],[.02772713539,.4835244178,.5929778748]],["sp",[1.04829994,.117118022],[-.2054980895,1.079158637],[.000198490005,.9999443279]],["sp",[.0405449869],[1.0],[1.0]],["d",[16.759376,4.1789769],[.2741125481,.8446244862]],["d",[.99432704],[1.0]]],30:[["s",[4432.2885,670.66012,146.90245],[.06309280449,.3745038267,.6834160486]],["sp",[195.004187,42.5688915,13.1214345],[-.1116283369,.09433552835,.9611002465],[.143805463,.5700018768,.4533118549]],["sp",[13.4023055,4.39990638,1.38514757],[-.2917811139,.3426145478,.8482839836],[.02870528232,.4862514674,.5902352525]],["sp",[1.12155801,.12294364],[-.2023706257,1.077034778],[.0003440940799,.9999052838]],["sp",[.0421932724],[1.0],[1.0]],["d",[18.368202,4.5913041],[.2753856309,.8434772897]],["d",[1.0902026],[1.0]]],31:[["s",[4751.8979,718.92054,157.44592],[.06283960439,.3736112261,.6843626478]],["sp",[209.583438,45.6917133,14.1329688],[-.111516157,.09269636382,.9622870572],[.1442658399,.5731775198,.4490857768]],["sp",[14.599539,4.86084213,1.5491107],[.291029241,-.323187587,-.864391051],[.0265618596,.483313663,.592430382]],["sp",[1.26794277,.188399538],[-.2851306292,1.128022057],[.03018346401,.9884658284]],["sp",[.0572367557],[1.0],[1.0]],["d",[21.29253,5.3931662,1.3338828],[.1619895026,.5116739083,.5898732096]]],32:[["s",[5073.7499,767.72417,168.18881],[.06272490086,.3731671051,.6847867093]],["sp",[224.436027,48.9554285,15.1837051],[-.111514985,.0912002136,.963449085],[.144639531,.5753795618,.4459948609]],["sp",[15.9125715,5.44143679,1.74260323],[-.2895652279,.2938828279,.8891993228],[.02297302161,.4732446592,.6032778983]],["sp",[1.46653846,.263093359],[-.3967339034,1.190669835],[.02789293999,.9874900937]],["sp",[.0848207176],[1.0],[1.0]],["d",[24.321421,6.2238135,1.5887375],[.1577984994,.511492198,.5857702977]]],33:[["s",[5407.6138,818.17436,179.26569],[.06260110038,.3727790022,.6851842041]],["sp",[237.778288,54.2566227,16.3280291],[-.112838429,.0872274379,.968188275],[.149679775,.5623222652,.4593234971]],["sp",[17.1018532,5.80514411,1.90208419],[-.2914536779,.2969618919,.8865791037],[.02568559179,.4833968069,.5887853959]],["sp",[1.67540361,.341655706],[-.5057609655,1.251764524],[.02528246599,.9874328358]],["sp",[.113630312],[1.0],[1.0]],["d",[27.437209,7.084044,1.8558226],[.1544952053,.5114318176,.5821935201]]],34:[["s",[5751.3215,870.25721,190.72949],[.0624934024,.3723683143,.6855799263]],["sp",[255.016396,55.5765398,17.3566122],[-.1119076329,.09099935806,.9636681735],[.146148811,.5813713921,.437459745]],["sp",[18.4456756,6.32875867,2.09675763],[-.2917925089,.2846211839,.8973051926],[.02442140969,.4833648278,.5879038048]],["sp",[1.87263333,.417473644],[-.5677638749,1.29412662],[.028255485,.9849059642]],["sp",[.137090693],[1.0],[1.0]],["d",[30.627464,7.9712764,2.1348097],[.1519857962,.5116402873,.5786935856]]],35:[["s",[6103.2899,923.69743,202.52031],[.06241750453,.372041427,.6858728498]],["sp",[270.601506,58.2535743,18.4693267],[-.1121486999,.09314450925,.9616793735],[.147751384,.601055694,.412870385]],["sp",[19.7614258,6.82175178,2.29162883],[-.293870389,.280266302,.9020357111],[.02500708519,.4866098019,.5824233508]],["sp",[2.13120558,.499353714],[-.6518030629,1.336012176],[.02870833401,.9840695395]],["sp",[.164763663],[1.0],[1.0]],["d",[33.965097,8.9008312,2.428436],[.1496665998,.5117474993,.5759147992]]],36:[["s",[6446.6307,976.8757,214.47955],[.06253980013,.3721075008,.6856107014]],["sp",[287.644625,62.6200873,19.6917438],[-.112060714,.09013913269,.9643301108],[.1475279021,.5868918503,.4295067732]],["sp",[21.1232128,7.30328552,2.48884989],[-.295817324,.279216683,.9037303051],[.0260695487,.492249755,.574273749]],["sp",[2.36137376,.586016049],[-.7202454254,1.376846015],[.0287751776,.9833390701]],["sp",[.194447348],[1.0],[1.0]],["d",[37.368103,9.8543131,2.7327955],[.1479466054,.5121719185,.5729498207]]]}},
"6-31g":{name:"6-31G",pure:0,zmax:36,el:{1:[["s",[18.73113696,2.825394365,.6401216923],[.03349460434,.2347269535,.8137573261]],["s",[.1612777588],[1.0]]],2:[["s",[38.421634,5.77803,1.241774],[.04013973935,.261246097,.7931846246]],["s",[.297964],[1.0]]],3:[["s",[642.418915,96.7985153,22.0911212,6.20107025,1.93511768,.636735789],[.00214260781,.0162088715,.0773155725,.245786052,.470189004,.345470845]],["sp",[2.324918408,.6324303556,.07905343475],[-.03509174574,-.1912328431,1.083987795],[.008941508043,.141009464,.9453636953]],["sp",[.03596197175],[1.0],[1.0]]],4:[["s",[1264.58569,189.936806,43.159089,12.0986627,3.80632322,1.2728903],[.00194475759,.014835052,.07209054629,.23715415,.4691986519,.3565202279]],["sp",[3.196463098,.7478133038,.2199663302],[-.1126487285,-.2295064079,1.186916764],[.0559801998,.261550611,.7939723389]],["sp",[.0823099007],[1.0],[1.0]]],5:[["s",[2068.88225,310.64957,70.683033,19.8610803,6.29930484,2.12702697],[.00186627459,.0142514817,.0695516185,.232572933,.467078712,.36343144]],["sp",[4.727971071,1.190337736,.3594116829],[-.1303937974,-.1307889514,1.130944484],[.07459757992,.3078466771,.7434568342]],["sp",[.1267512469],[1.0],[1.0]]],6:[["s",[3047.52488,457.369518,103.948685,29.2101553,9.28666296,3.16392696],[.001834737132,.01403732281,.06884262226,.2321844432,.4679413484,.3623119853]],["sp",[7.86827235,1.88128854,.544249258],[-.1193324198,-.1608541517,1.143456438],[.06899906659,.316423961,.7443082909]],["sp",[.1687144782],[1.0],[1.0]]],7:[["s",[4173.51146,627.457911,142.902093,40.2343293,12.8202129,4.39043701],[.00183477216,.013994627,.06858655181,.232240873,.4690699481,.3604551991]],["sp",[11.62636186,2.716279807,.7722183966],[-.1149611817,-.1691174786,1.145851947],[.06757974388,.3239072959,.7408951398]],["sp",[.2120314975],[1.0],[1.0]]],8:[["s",[5484.67166,825.234946,188.046958,52.9645,16.8975704,5.79963534],[.00183107443,.0139501722,.0684450781,.232714336,.470192898,.358520853]],["sp",[15.53961625,3.599933586,1.01376175],[-.1107775495,-.1480262627,1.130767015],[.07087426823,.3397528391,.7271585773]],["sp",[.2700058226],[1.0],[1.0]]],9:[["s",[7001.71309,1051.36609,239.28569,67.3974453,21.5199573,7.4031013],[.001819616901,.01391607961,.06840532453,.2331857601,.4712674392,.3566185462]],["sp",[20.8479528,4.80830834,1.34406986],[-.1085069751,-.1464516581,1.128688581],[.07162872424,.3459121027,.7224699564]],["sp",[.358151393],[1.0],[1.0]]],10:[["s",[8425.85153,1268.5194,289.621414,81.859004,26.2515079,9.09472051],[.00188434805,.0143368994,.07010962331,.237373266,.4730071261,.348401241]],["sp",[26.532131,6.10175501,1.69627153],[-.1071182872,-.1461638213,1.127773503],[.07190958851,.349513372,.7199405121]],["sp",[.4458187],[1.0],[1.0]]],11:[["s",[9993.2,1499.89,341.951,94.6796,29.7345,10.0063],[.001937659277,.01480699448,.07270547288,.2526289058,.493241816,.3131688832]],["sp",[150.963,35.5878,11.1683,3.90201,1.38177,.466382],[-.003542083504,-.04395884348,-.1097521086,.1873981854,.6466996397,.3060583027],[.00500165971,.03551089794,.1428249917,.3386199803,.4515789738,.2732709841]],["sp",[.497966,.0843529,.066635],[-.2485031593,-.1317040844,1.233520791],[-.02302250043,.9503590176,.05985790111]],["sp",[.0259544],[1.0],[1.0]]],12:[["s",[11722.8,1759.93,400.846,112.807,35.9997,12.1828],[.001977829317,.01511399478,.07391077448,.249190914,.4879278316,.3196618896]],["sp",[189.18,45.2119,14.3563,5.13886,1.90652,.705887],[-.003237170471,-.04100790597,-.1126000164,.1486330216,.6164970898,.3648290531],[.004928129921,.03498879944,.1407249977,.3336419947,.4449399929,.2692539957]],["sp",[.92934,.269035,.117379],[-.2122908985,-.107985457,1.175844977],[-.02241918123,.192270839,.8461802916]],["sp",[.0421061],[1.0],[1.0]]],13:[["s",[13983.1,2098.75,477.705,134.36,42.8709,14.5189],[.001942669947,.01485989959,.072849398,.2468299932,.4872579866,.3234959911]],["sp",[239.668,57.4419,18.2859,6.59914,2.49049,.944545],[-.002926190028,-.03740830036,-.1144870011,.1156350011,.6125950058,.3937990037],[.004602845582,.03319896813,.1362818692,.3304756828,.4491455689,.265703745]],["sp",[1.2779,.39759,.160095],[-.2276069245,.001445835873,1.092794439],[-.01751260189,.2445330264,.8049340867]],["sp",[.0556577],[1.0],[1.0]]],14:[["s",[16115.9,2425.58,553.867,156.34,50.0683,17.0178],[.001959480216,.01492880164,.07284780801,.2461300271,.4859140535,.3250020358]],["sp",[292.718,69.8731,22.3363,8.15039,3.13458,1.22543],[-.002780941415,-.03571461817,-.1149850585,.0935634476,.6030173068,.4189592131],[.004438264521,.03266793328,.1347211372,.3286783348,.449640458,.2613722662]],["sp",[1.72738,.572922,.222192],[-.2446310042,.004315737717,1.098184508],[-.01779510605,.2535390863,.8006692724]],["sp",[.0778369],[1.0],[1.0]]],15:[["s",[19413.3,2909.42,661.364,185.759,59.1943,20.031],[.001851598923,.01420619174,.06999945928,.2400788603,.484761718,.335199805]],["sp",[339.478,81.0101,25.878,9.45221,3.66566,1.46746],[-.002782170105,-.03604990135,-.1166310044,.09683280364,.6144180231,.4037980152],[.004564616191,.03369357188,.1397548834,.3393617168,.4509206237,.2385858009]],["sp",[2.15623,.748997,.283145],[-.2529241139,.03285184468,1.081254762],[-.01776531273,.2740581964,.785421563]],["sp",[.0998317],[1.0],[1.0]]],16:[["s",[21917.1,3301.49,754.146,212.711,67.9896,23.0515],[.001869240849,.01423030646,.06969623166,.2384871083,.4833072195,.3380741536]],["sp",[423.735,100.71,32.1599,11.8079,4.6311,1.87025],[-.002376770499,-.03169300665,-.1133170238,.05609001177,.5922551243,.4550060955],[.004061009982,.03068129986,.1304519994,.3272049985,.452850998,.2560419989]],["sp",[2.61584,.922167,.341287],[-.2503731142,.0669567631,1.054506269],[-.01451048955,.3102627765,.7544824565]],["sp",[.117167],[1.0],[1.0]]],17:[["s",[25180.1,3780.35,860.474,242.145,77.3349,26.247],[.001832959848,.01403419883,.06909739426,.2374519803,.4830339599,.3398559718]],["sp",[491.765,116.984,37.4153,13.7834,5.45215,2.22588],[-.002297391417,-.03071371894,-.1125280694,.04501632776,.5893533634,.4652062868],[.003989400879,.03031770668,.1298800286,.3279510723,.4535271,.2521540556]],["sp",[3.18649,1.14427,.420377],[-.251828028,.06158925141,1.060184328],[-.01429931472,.3235723331,.7435077653]],["sp",[.142657],[1.0],[1.0]]],18:[["s",[28348.3,4257.62,969.857,273.263,87.3695,29.6867],[.001825260192,.01396860147,.06870730723,.2362040249,.4822140508,.342043036]],["sp",[575.891,136.816,43.8098,16.2094,6.46084,2.65114],[-.002159720895,-.02907751206,-.110827046,.02769991148,.5776132395,.4886882026],[.003806649842,.02923049879,.1264669948,.3235099866,.4548959811,.2566299894]],["sp",[3.86028,1.41373,.516646],[-.2555929604,.03780674206,1.08056406],[-.0159196904,.3246458042,.7439895512]],["sp",[.173888],[1.0],[1.0]]],19:[["s",[31594.42,4744.33,1080.419,304.2338,97.24586,33.02495],[.001828009922,.0139940294,.06887128707,.2369759899,.4829039794,.3404794855]],["sp",[622.7625,147.8839,47.32735,17.51495,6.922722,2.768277],[-.002502975932,-.0331554991,-.1226386967,.05353642855,.6193859832,.4345877882],[.004094636754,.03145198811,.1351557919,.3390499796,.4629454722,.2242637865]],["sp",[11.84802,4.079211,1.763481,.788927,.350387,.146344],[.01277689027,.2098767044,-.003095274065,-.5593884117,-.5134760107,-.06598035138],[-.01221377161,-.006900537911,.2007466265,.4281332565,.3970156524,.1104718146]],["sp",[.716801,.233741,.038675],[-.05237766157,-.2798499878,1.141545727],[.03164300053,-.04046160068,1.012029017]],["sp",[.016521],[1.0],[1.0]],["d",[9.029078,2.285045,.663892],[.08747672,.3795635,.7180393]],["d",[.179389],[1.0]]],20:[["s",[35264.86,5295.503,1206.02,339.6839,108.6264,36.92103],[.001813501124,.01388493095,.06836162469,.2356188162,.4820639331,.3429819235]],["sp",[706.3096,167.8187,53.82558,20.01638,7.970279,3.212059],[.002448225082,.03241504109,.1226219041,-.04316965145,-.6126995206,-.4487540151],[.004020370978,.03100600983,.1337278993,.3367982982,.4631280975,.2257531988]],["sp",[14.19518,4.880828,2.16039,.987899,.449517,.187387],[.01084500055,.2088333107,.03150338161,-.5526518282,-.5437997277,-.0666934234],[-.01289621138,-.0102519811,.1959781209,.4357933466,.3996452427,.09713637038]],["sp",[1.032271,.381171,.065131],[-.04439718086,-.3284561584,1.163009499],[-.4298620974,.006935828957,.970593294]],["sp",[.02601],[1.0],[1.0]],["d",[10.11067,2.558769,.74342],[.08747672,.3795635,.7180393]],["d",[.200878],[1.0]]],21:[["s",[39088.98,5869.792,1336.91,376.6031,120.4679,40.98032],[.001803262955,.01380768965,.06800395829,.2347098941,.4815689879,.3445651913]],["sp",[786.2852,186.887,60.00935,22.25883,8.885149,3.609211],[.002451863032,.03259579042,.1238242016,-.04359890057,-.617718108,-.4432823058],[.004039529691,.03122569761,.1349832897,.3424792738,.4623112646,.2177523833]],["sp",[29.84355,9.542383,4.05679,1.704703,.706234,.279536],[-.002586302031,.07188424085,.250326003,-.2991003035,-.7446818088,-.1799776021],[-.006096652719,-.0262888431,.05091001601,.3798097448,.517088361,.1829772216]],["sp",[1.065609,.425933,.07632],[.06482978223,.3253756112,-1.17080604],[-.2938439989,.09235322967,.9847929965]],["sp",[.029594],[1.0],[1.0]],["d",[11.14701,2.821043,.81962],[.08747672298,.3795635129,.7180393244]],["d",[.221468],[1.0]]],22:[["s",[43152.95,6479.571,1475.675,415.6991,133.0006,45.27222],[.001791871976,.01372391982,.06762829911,.2337641969,.4810695937,.3462279954]],["sp",[874.6826,207.9785,66.87918,24.87347,9.968441,4.063826],[.002431008053,.03233027071,.1242520027,-.03903905085,-.6171789135,-.4473097098],[.004017679296,.0311396623,.13490771,.3431672253,.4625760341,.2154603159]],["sp",[33.64363,10.87565,4.628225,1.950126,.809452,.320474],[-.002940357957,.07163102894,.2528914963,-.2966400956,-.743221489,-.1853519973],[-.006311620001,-.02697638,.05316847001,.3845549,.5127662001,.1811135]],["sp",[1.224148,.484263,.084096],[.06351460717,.3151401875,-1.162594216],[-.2112070099,.07771998364,.9898214464]],["sp",[.032036],[1.0],[1.0]],["d",[13.69085,3.513154,1.040434],[.0858941788,.3784670947,.71612389]],["d",[.286962],[1.0]]],23:[["s",[47354.33,7110.787,1619.591,456.3379,146.0606,49.75791],[.001784512997,.01366753998,.06736121989,.2330551996,.4806315992,.3474801994]],["sp",[968.1484,230.2821,74.14591,27.64107,11.11475,4.543113],[.002410599011,.03207243014,.1245942006,-.03482177015,-.6167374027,-.450984402],[.003995005174,.03104061135,.1347747059,.343727915,.4628759202,.2135547093]],["sp",[37.6405,12.28238,5.233366,2.20895,.91788,.363412],[-.003233199384,.07130744847,.2543820302,-.2933887348,-.7415695881,-.1909410227],[-.006494056098,-.02753453042,.05516284083,.3879672059,.5090258077,.1803840027]],["sp",[1.392781,.543913,.091476],[.06139702133,.3061129568,-1.154889837],[-.1891264918,.08005452654,.9877398574]],["sp",[.034312],[1.0],[1.0]],["d",[16.05025,4.160063,1.243265],[.08599899166,.3802996074,.7127659138]],["d",[.344277],[1.0]]],24:[["s",[51789.81,7776.849,1771.385,499.1588,159.7982,54.47021],[.001776181956,.01360475966,.06706924832,.2323103942,.480240988,.3487652913]],["sp",[1064.328,253.2138,81.60924,30.48193,12.29439,5.037722],[.002399669027,.03194886035,.1250868014,-.03221866036,-.6172284069,-.452593605],[.003986996969,.03104661976,.1350517989,.3448864973,.4628570964,.2110425984]],["sp",[41.56291,13.67627,5.84439,2.471609,1.028308,.40725],[-.003454215978,.07218427953,.2544819984,-.2934533981,-.7385454952,-.1947156987],[-.006722497017,-.02806471007,.05820028015,.391698801,.5047823013,.1790290005]],["sp",[1.571464,.60558,.098561],[.0589222146,.2976056242,-1.147506479],[-.193010008,.09605620398,.9817609407]],["sp",[.036459],[1.0],[1.0]],["d",[18.4193,4.812661,1.446447],[.08650816335,.3826699148,.7093772274]],["d",[.400413],[1.0]]],25:[["s",[56347.14,8460.943,1927.325,543.2343,173.9905,59.36005],[.001771579986,.01357080989,.06690604948,.2318540982,.4799045963,.3495736973]],["sp",[1165.412,277.3276,89.47278,33.48256,13.54037,5.557972],[.002388751027,.03181708036,.1254670014,-.02955431033,-.617516007,-.4544458051],[.003977317926,.03103111942,.1351893975,.3457386935,.4629204913,.2090591961]],["sp",[45.83532,15.18777,6.50071,2.751583,1.145404,.453687],[-.003665856137,.07231971269,.2544486095,-.2910380108,-.7359860274,-.1997617074],[-.006887577902,-.02846815959,.06031831914,.3938960944,.5013768928,.1792263974]],["sp",[1.757999,.667022,.105129],[.05628573186,.289749161,-1.14065324],[-.5035023825,.2345010919,.9141256682]],["sp",[.038418],[1.0],[1.0]],["d",[20.94355,5.510486,1.665038],[.08672702314,.3841883139,.7069071256]],["d",[.461733],[1.0]]],26:[["s",[61132.62,9179.342,2090.857,589.2479,188.7543,64.44629],[.001766110976,.01353037982,.0667312791,.2314822969,.4797057935,.3501975953]],["sp",[1259.98,299.8761,96.84917,36.3102,14.72996,6.066075],[.002438014027,.03224048035,.1265724014,-.03139902035,-.6207593068,-.450291405],[.004028018665,.03144646739,.1368316886,.348723571,.4617930616,.204305783]],["sp",[50.43485,16.83929,7.192086,3.05342,1.273643,.504091],[-.003873255984,.07196597971,.255659099,-.2882836988,-.734282197,-.2049352992],[-.00701712788,-.02877659951,.06181382895,.3954945933,.4989058915,.1791250969]],["sp",[1.950316,.736721,.114177],[.05694869031,.2882915015,-1.138159006],[-.4593796163,.2852139102,.9076485323]],["sp",[.041148],[1.0],[1.0]],["d",[23.14994,6.122368,1.846601],[.08876935479,.389631921,.7014816379]],["d",[.504361],[1.0]]],27:[["s",[66148.99,9933.077,2262.816,637.9154,204.4122,69.82538],[.001759787106,.01348162081,.06649342399,.2307939139,.4792919288,.3514097211]],["sp",[1378.841,328.2694,106.0946,39.83275,16.18622,6.667788],[.002376276103,.03167450137,.1262888054,-.02584552112,-.6183491267,-.4567008197],[.00397148814,.03108174109,.1357439048,.3476827122,.4626340163,.2051632072]],["sp",[54.52355,18.29783,7.867348,3.340534,1.393756,.551326],[-.00399300386,.0740966274,.2541999911,-.2921656898,-.7318702744,-.2040783929],[-.007290771623,-.02926026849,.06564149661,.4000651793,.4950235744,.1758239909]],["sp",[2.151947,.811063,.121017],[.05379840456,.2759969695,-1.129691466],[-.2165495935,.1240487963,.9724063708]],["sp",[.043037],[1.0],[1.0]],["d",[25.59306,6.80099,2.051647],[.09004748403,.3931703176,.6976844312]],["d",[.555671],[1.0]]],28:[["s",[71396.35,10720.84,2442.129,688.4265,220.6153,75.39373],[.001753002902,.01343121925,.06627040631,.2302507872,.4790185733,.3523443804]],["sp",[1492.532,355.4013,114.9534,43.22043,17.5971,7.257765],[.002370713841,.03160565787,.1266334915,-.02417036837,-.6187774584,-.4576769692],[.003967554145,.03109479114,.135951705,.3485136127,.4625498169,.2035186074]],["sp",[59.35261,20.02181,8.614561,3.660531,1.528111,.604057],[-.004162002046,.07425111082,.2541360028,-.2903477032,-.730212108,-.2076057023],[-.007421451709,-.02953409884,.06731851736,.4016659842,.4926622807,.1756892931]],["sp",[2.379276,.885839,.128529],[.0515789054,.2707612333,-1.124770554],[-.1887663036,.1015199019,.9790906185]],["sp",[.045195],[1.0],[1.0]],["d",[28.19147,7.523584,2.271228],[.09098880504,.3958207784,.6947153621]],["d",[.611603],[1.0]]],29:[["s",[76794.38,11530.7,2626.575,740.4903,237.3528,81.15818],[.001748161083,.01339602064,.06610885315,.229826511,.4787675228,.3530739168]],["sp",[1610.814,383.6367,124.1733,46.74678,19.06569,7.871567],[.002364054998,.03153634997,.1269451999,-.02262839998,-.6192079994,-.4585392996],[.003963306847,.0311022288,.1361349948,.3492913866,.4624779822,.2020101922]],["sp",[64.45732,21.85212,9.405343,3.999168,1.670297,.659627],[-.004331075387,.07412307662,.2542108227,-.2874843257,-.7291436651,-.2113951189],[-.007523724515,-.02975686808,.06849653559,.4027140741,.4908489684,.1759267887]],["sp",[2.600088,.963094,.136161],[.05027577003,.2650040002,-1.120155001],[-.170291095,.09310132728,.9814335714]],["sp",[.047332],[1.0],[1.0]],["d",[30.85341,8.264985,2.495332],[.09199905385,.3985021167,.6917897289]],["d",[.667658],[1.0]]],30:[["s",[82400.94,12372.55,2818.351,794.5717,254.7232,87.1388],[.001743328988,.01335965991,.06594364956,.2294150985,.4785452968,.3537752977]],["sp",[1732.569,412.7149,133.678,50.38585,20.58358,8.50594],[.002361459089,.03150177119,.1272774048,-.02145928081,-.6197652235,-.4590180174],[.003963125053,.03113411042,.1363931018,.3501266047,.4623179062,.2004995027]],["sp",[69.36492,23.62082,10.18471,4.334082,1.810918,.714841],[-.004440098182,.07505253308,.2533111104,-.2881897118,-.7267052298,-.2133439088],[-.007689261805,-.02997981924,.07082410821,.4046140897,.4882324876,.1751969956]],["sp",[2.823842,1.039543,.143264],[.04898545031,.2592794075,-1.115711463],[-.1586762981,.08379326898,.9840546881]],["sp",[.049296],[1.0],[1.0]],["d",[33.70764,9.061106,2.738383],[.09262647815,.400297992,.6896607863]],["d",[.730294],[1.0]]],31:[["s",[88284.61,13256.06,3019.649,851.4222,272.9997,93.42593],[.001736921,.01331136,.06571709,.2287932,.4781507,.3549154]],["sp",[1877.68,447.4374,145.1401,54.84977,22.44351,9.286622],[.002316733,.0309057,.1264173,-.01429714,-.6132855,-.4703598],[.003896102,.03066136,.1344509,.3470761,.4635435,.2039435]],["sp",[80.05681,27.57856,11.71717,5.054113,2.172525,.904184],[-.005056378,.06117037,.2575692,-.2150754,-.7213703,-.2785244],[-.006947816,-.02938902,.05377307,.3764511,.4923913,.2073613]],["sp",[1.112438,.328722,.130552],[.1970334,-.2497645,-.8749447],[-.009151867,.3111786,.7436549]],["sp",[.047589],[1.0],[1.0]],["d",[39.11406,10.61218,3.273033],[.08790043,.39156,.695699]],["d",[.91566],[1.0]]],32:[["s",[94281.32,14156.42,3224.935,909.4821,291.7149,99.89074],[.001732993,.01328181,.06557319,.2283712,.4778104,.3557135]],["sp",[2016.629,480.6599,156.0616,59.07914,24.22346,10.04418],[.002299186,.03068823,.1262906,-.01105405,-.6103659,-.4755387],[.003872605,.03051218,.1338971,.3462496,.4635741,.2047879]],["sp",[87.28112,30.2823,12.85367,5.587437,2.438461,1.040324],[-.005330845,.05874495,.2598349,-.1926917,-.719057,-.2995181],[-.006893957,-.02954252,.05042291,.3699366,.4933147,.2116445]],["sp",[1.34496,.443662,.176082],[.2338815,-.2189617,-.9242006],[-.01976804,.3028906,.7562828]],["sp",[.064665],[1.0],[1.0]],["d",[44.63105,12.20184,3.823423],[.08431036,.3847726,.7003323]],["d",[1.108831],[1.0]]],33:[["s",[100595.5,15104.82,3440.884,970.3961,311.2852,106.6284],[.00172675,.01323462,.06535848,.2278042,.4774525,.3567619]],["sp",[2166.679,516.5414,167.8674,63.64638,26.13673,10.85439],[.002271761,.03033475,.1259057,-.006687172,-.6065306,-.4823144],[.003832156,.03023558,.1328632,.3447648,.4640368,.2064824]],["sp",[95.06989,33.18087,14.06773,6.153288,2.721712,1.185334],[-.005587423,.05632506,.2625835,-.1718349,-.7175645,-.3184598],[-.006816583,-.02970303,.04704335,.3645042,.4945157,.214983]],["sp",[1.615315,.55133,.222762],[.2645372,-.1952737,-.95954],[-.02574061,.3072764,.7537368]],["sp",[.082923],[1.0],[1.0]],["d",[50.30227,13.84166,4.393458],[.08144711,.3792908,.7040401]],["d",[1.310755],[1.0]]],34:[["s",[107027.3,16070.76,3661.226,1032.673,331.3339,113.547],[.001722646,.01320324,.06520494,.2273787,.4771451,.3575553]],["sp",[2313.54,551.6849,179.4401,68.13044,28.03062,11.66572],[.002261924,.03019493,.1258828,-.004373809,-.6043277,-.48612],[.003818409,.03015145,.1325614,.3443419,.4639237,.2068198]],["sp",[101.5754,35.61545,15.13135,6.646923,2.972805,1.316707],[-.005752618,.05675608,.2651243,-.1670582,-.7188737,-.3221907],[-.006942389,-.03014441,.04776411,.3663827,.4940086,.2100109]],["sp",[1.846991,.647159,.257987],[.2823156,-.2129616,-.9545384],[-.0265392,.3357291,.7301815]],["sp",[.094107],[1.0],[1.0]],["d",[56.18544,15.54808,4.989394],[.07904963,.3746449,.7071645]],["d",[1.523844],[1.0]]],35:[["s",[113718.2,17074.44,3889.576,1097.096,352.0624,120.7002],[.001717696,.01316744,.06504553,.2269505,.4768357,.3583677]],["sp",[2471.138,589.3838,191.8738,72.95339,30.05839,12.52927],[.002243687,.02994853,.1256009,-.0009832786,-.6013141,-.4913983],[.003790182,.02995979,.1318228,.3432708,.4642345,.2079387]],["sp",[109.6411,38.58948,16.37818,7.221836,3.263697,1.465499],[-.005975683,.05542122,.26812,-.1543606,-.7206306,-.3316437],[-.006907483,-.03041432,.04602725,.3650689,.4949232,.2090394]],["sp",[2.103651,.754705,.300514],[.3029029,-.2152659,-.9633941],[-.02826714,.3503065,.7182446]],["sp",[.109071],[1.0],[1.0]],["d",[62.25514,17.31284,5.607915],[.07704229,.3707384,.7097628]],["d",[1.746486],[1.0]]],36:[["s",[120552.4,18102.25,4124.126,1163.472,373.4612,128.0897],[.00171405,.01313805,.06490006,.2265185,.4764961,.3591952]],["sp",[2634.681,628.4533,204.7081,77.90827,32.13816,13.41845],[.002225111,.02971122,.1253926,.001947058,-.5987388,-.4958972],[.003761911,.02977531,.1311878,.3425019,.4644938,.2087284]],["sp",[117.5107,41.52553,17.6529,7.818313,3.571775,1.62375],[-.006157662,.05464841,.2706994,-.1426136,-.7216781,-.3412008],[-.006922855,-.03069239,.0448026,.3636775,.4952412,.208634]],["sp",[2.37456,.869193,.347473],[.3251184,-.2141533,-.9755083],[-.03009554,.3598893,.7103098]],["sp",[.126479],[1.0],[1.0]],["d",[68.53888,19.14333,6.251213],[.07530705,.3673551,.7120146]],["d",[1.979236],[1.0]]]}},
"6-31g*":{name:"6-31G*",pure:0,zmax:18,base:"6-31g",el:{1:[],2:[],3:[["d",[.2],[1.0]]],4:[["d",[.4],[1.0]]],5:[["d",[.6],[1.0]]],6:[["d",[.8],[1.0]]],7:[["d",[.8],[1.0]]],8:[["d",[.8],[1.0]]],9:[["d",[.8],[1.0]]],10:[["d",[.8],[1.0]]],11:[["d",[.175],[1.0]]],12:[["d",[.175],[1.0]]],13:[["d",[.325],[1.0]]],14:[["d",[.45],[1.0]]],15:[["d",[.55],[1.0]]],16:[["d",[.65],[1.0]]],17:[["d",[.75],[1.0]]],18:[["d",[.85],[1.0]]]}},
"def2-svp":{name:"def2-SVP",pure:1,zmax:18,el:{1:[["s",[13.010701,1.9622572,.44453796],[.019682158,.13796524,.47831935]],["s",[.12194962],[1.0]],["p",[.8],[1.0]]],2:[["s",[38.354936737,5.7689081479,1.2399407035],[.023814288905,.15490906777,.46998096633]],["s",[.29757815953],[1.0]],["p",[1.0],[1.0]]],3:[["s",[266.27785516,40.069783447,9.0559944389,2.4503009051,.72209571855],[.0064920150325,.047747863215,.20268796111,.48606574817,.43626977955]],["s",[.052810884721],[1.0]],["s",[.020960948798],[1.0]],["p",[1.45,.3],[.2586,1.0]],["p",[.082],[1.0]]],4:[["s",[515.18616125,77.511037595,17.552481693,4.8028940596,1.4516214316],[.0055615307983,.041190068062,.17913378108,.44736716455,.4200958192]],["s",[.1328163362],[1.0]],["s",[.045837372213],[1.0]],["p",[3.6316917145,.71695694366,.1954193286],[-.029033998305,-.16877854032,-.51403419628]],["p",[.06051546589],[1.0]]],5:[["s",[839.31830086,126.26464843,28.620600763,7.879372271,2.4088857172],[-.0055929201074,-.041565520771,-.18299816983,-.46540391866,-.44173884791]],["s",[.25105109036],[1.0]],["s",[.083648866069],[1.0]],["p",[6.0332223619,1.2499157866,.3387167635],[-.035603672456,-.19895775769,-.50850202618]],["p",[.096415632351],[1.0]],["d",[.5],[1.0]]],6:[["s",[1238.4016938,186.29004992,42.251176346,11.676557932,3.5930506482],[.0054568832082,.040638409211,.18025593888,.46315121755,.44087173314]],["s",[.40245147363],[1.0]],["s",[.13090182668],[1.0]],["p",[9.4680970621,2.0103545142,.54771004707],[.038387871728,.21117025112,.51328172114]],["p",[.15268613795],[1.0]],["d",[.8],[1.0]]],7:[["s",[1712.8415853,257.64812677,58.458245853,16.198367905,5.0052600809],[-.0053934125305,-.040221581118,-.1793114499,-.46376317823,-.44171422662]],["s",[.58731856571],[1.0]],["s",[.18764592253],[1.0]],["p",[13.571470233,2.9257372874,.79927750754],[-.040072398852,-.21807045028,-.51294466049]],["p",[.21954348034],[1.0]],["d",[1.0],[1.0]]],8:[["s",[2266.1767785,340.87010191,77.363135167,21.47964494,6.6589433124],[-.0053431809926,-.03989003923,-.17853911985,-.46427684959,-.44309745172]],["s",[.80975975668],[1.0]],["s",[.25530772234],[1.0]],["p",[17.721504317,3.863550544,1.0480920883],[.043394573193,.23094120765,.51375311064]],["p",[.27641544411],[1.0]],["d",[1.2],[1.0]]],9:[["s",[2894.832599,435.4193912,98.843328866,27.485198001,8.5405498171],[-.0053408255515,-.039904258866,-.17912768038,-.46758090825,-.4465313102]],["s",[1.0654578038],[1.0]],["s",[.33247346748],[1.0]],["p",[22.696633924,4.9872339257,1.3491613954],[-.045212874436,-.23754317067,-.51287353587]],["p",[.34829881977],[1.0]],["d",[1.4],[1.0]]],10:[["s",[3598.9736625,541.32073112,122.90450062,34.216617022,10.650584124],[-.0053259297003,-.039817417969,-.17914358188,-.46893582977,-.44782537577]],["s",[1.354595396],[1.0]],["s",[.41919362639],[1.0]],["p",[28.424053785,6.2822510953,1.6978715079],[-.046031944795,-.23993183041,-.50871724964]],["p",[.43300700172],[1.0]],["d",[1.888],[1.0]]],11:[["s",[4098.2003908,616.49374031,139.96644001,39.073441051,11.929847205],[-.0058535911879,-.043647161872,-.19431465884,-.48685065731,-.41881705137]],["s",[20.65996603,1.9838860978,.64836323942],[.085949689854,-.56359144041,-.51954009048]],["s",[.052443967404],[1.0]],["s",[.028048160742],[1.0]],["p",[75.401862017,17.274818978,5.1842347425,1.6601211973,.51232528958],[.0154353625324,.099738293184,.312095939659,.492956748074,.32420398318]],["p",[.052],[1.0]],["d",[.131],[1.0]]],12:[["s",[4953.8339196,745.18044154,169.21604972,47.300672019,14.461336973],[-.0057778967498,-.043124761082,-.19268216987,-.48641439116,-.42550894077]],["s",[24.768174789,2.4940945349,.87807584533],[.087956969984,-.55165058128,-.53443294833]],["s",[.087212782497],[1.0]],["s",[.03359929378],[1.0]],["p",[98.053010494,22.586932277,6.8391509842,2.2332843818,.71606599387],[-.014480564601,-.095495750787,-.30787672651,-.49936292886,-.31503476213]],["p",[.18914796195],[1.0]],["p",[.053768755187],[1.0]],["d",[.101],[1.0]]],13:[["s",[5887.572703,885.61225996,201.13604899,56.284974674,17.229551243],[.0013483347987,.010071576809,.045132454056,.11461268043,.10159608943]],["s",[29.340249922,3.043963042,1.1285539518],[.069347454208,-.42528117679,-.4144983221]],["s",[.1423417516],[1.0]],["s",[.054400192313],[1.0]],["p",[145.11918809,33.717894833,10.369863083,3.5135616036,1.1980050273],[.0063963373134,.044189359965,.15581575993,.28635286951,.22921423248]],["p",[.26583005913],[1.0]],["p",[.071003361994],[1.0]],["d",[.3],[1.0]]],14:[["s",[6903.7118686,1038.4346419,235.8758148,66.069385169,20.247945761],[.0013373962995,.0099966546241,.044910165101,.1146363854,.10280063858]],["s",[34.35348173,3.6370788192,1.4002048599],[.07083728501,-.43028836252,-.41382774969]],["s",[.20484414805],[1.0]],["s",[.077994095468],[1.0]],["p",[179.83907373,41.907258846,12.955294367,4.4383267393,1.5462247904],[.0061916656462,.043399431982,.15632019351,.29419996982,.23536823814]],["p",[.35607612302],[1.0]],["p",[.10008513762],[1.0]],["d",[.35],[1.0]]],15:[["s",[8002.4795106,1203.681359,273.44227031,76.655541517,23.516927435],[.0057503489302,.043007628959,.19363986252,.49651693399,.44983262479]],["s",[39.791683439,4.2770343323,1.6940256888],[.095188129789,-.57649840368,-.54239583865]],["s",[.27567674644],[1.0]],["s",[.10495590099],[1.0]],["p",[219.50755823,51.27415503,15.921595892,5.5069913481,1.9537719426],[.0092100565257,.065409765745,.24033730279,.46318321788,.37392563382]],["p",[.47803397932],[1.0]],["p",[.13657952621],[1.0]],["d",[.45],[1.0]]],16:[["s",[9184.930301,1381.5105503,313.8714758,88.053870623,27.039914905],[-.0022294387756,-.016683029937,-.075262436116,-.19376827038,-.17718020803]],["s",[45.648731303,4.9664522326,2.0116242047],[-.10736062573,.65066293018,.59712155354]],["s",[.35661077013],[1.0]],["s",[.13507221477],[1.0]],["p",[261.98233439,61.306894736,19.103729887,6.6567720378,2.3959635161],[-.0092729929822,-.066547669241,-.24828595903,-.48703847402,-.39337850312]],["p",[.61776161679],[1.0]],["p",[.16993376871],[1.0]],["d",[.55],[1.0]]],17:[["s",[10449.827566,1571.7365221,357.12065523,100.25185935,30.812727554],[.0019708362484,.014754727977,.066679112875,.17228924084,.158837861]],["s",[51.923789434,5.7045760975,2.3508376809],[-.10009298909,.60841752753,.54352153355]],["s",[.44605124672],[1.0]],["s",[.1684885619],[1.0]],["p",[307.66790569,72.102015515,22.532680262,7.8991765444,2.8767268321],[-.0087801484118,-.063563355471,-.24016428276,-.47798866557,-.38515850005]],["p",[.77459363955],[1.0]],["p",[.21037699698],[1.0]],["d",[.65],[1.0]]],18:[["s",[11797.119765,1774.3522753,403.18875733,113.24933999,34.835298193],[.0020214479973,.015139852688,.068525400873,.17762929207,.16496495001]],["s",[58.614775042,6.4922045078,2.7117014403],[-.10343394,.63133365899,.54887572301]],["s",[.54412974538],[1.0]],["s",[.20517411136],[1.0]],["p",[356.28707256,83.593132866,26.186704029,9.2257275925,3.3922754954],[-.0087321783271,-.063680317444,-.24311906886,-.48956069653,-.3922919004]],["p",[.9474053401],[1.0]],["p",[.25659135062],[1.0]],["d",[.696],[1.0]]]}}};
const LEBEDEV={50:[1.0,0.0,0.0126984126984127,0.7071067811865476,0.7071067811865476,0.02257495590828924,0.5773502691896257,0.5773502691896257,0.02109375,0.9045340337332909,0.3015113445777636,0.02017333553791887],
74:[1.0,0.0,0.0005130671797338464,0.7071067811865476,0.7071067811865476,0.01660406956574204,0.5773502691896257,0.5773502691896257,-0.02958603896103896,0.7337993857053428,0.4803844614152614,0.02657620708215946,0.9471562213625879,0.3207726489807764,0.01652217099371571],
86:[1.0,0.0,0.01154401154401154,0.5773502691896257,0.5773502691896257,0.01194390908585628,0.8525183117012676,0.3696028464541502,0.0111105557106034,0.6943540066026664,0.6943540066026664,0.01187650129453714,0.9273306571511725,0.3742430390903412,0.01181230374690448],
110:[1.0,0.0,0.003828270494937162,0.5773502691896257,0.5773502691896257,0.009793737512487513,0.9651240350865941,0.1851156353447362,0.008211737283191111,0.6904210483822922,0.6904210483822922,0.009942814891178103,0.8287699812525923,0.3956894730559419,0.009595471336070962,0.8781589106040661,0.4783690288121502,0.009694996361663029],
170:[1.0,0.0,0.005544842902037365,0.7071067811865476,0.7071067811865476,0.006071332770670752,0.5773502691896257,0.5773502691896257,0.006383674773515093,0.9326425903126906,0.2551252621114134,0.00518338758774779,0.6743601460362766,0.6743601460362766,0.006317929009813725,0.7917955593934921,0.431891069671941,0.006201670006589077,0.9652324219764484,0.2613931360335988,0.005477143385137348,0.8544158046846588,0.4990453161796037,0.005968383987681156],
194:[1.0,0.0,0.001782340447244611,0.7071067811865476,0.7071067811865476,0.005716905949977102,0.5773502691896257,0.5773502691896257,0.005573383178848738,0.6712973442695226,0.6712973442695226,0.005608704082587997,0.9125090968674737,0.2892465627575439,0.005158237711805383,0.7774932193147671,0.4446933178717437,0.005518771467273614,0.9829723027072532,0.1299335447650067,0.004106777028169394,0.9383192181375916,0.3457702197611283,0.005051846064614808,0.8360360154824589,0.525118572443642,0.005530248916233094],
266:[1.0,0.0,-0.001313769127326952,0.7071067811865476,0.7071067811865476,-0.002522728704859336,0.5773502691896257,0.5773502691896257,0.004186853881700583,0.7039373391585475,0.7039373391585475,0.005315167977810885,0.9896948074629054,0.1012526248572414,0.004047142377086219,0.7536739392508157,0.4647448726420539,0.00411248239440699,0.8860983449974991,0.3277420654971629,0.003595584899758782,0.6620338663699974,0.6620338663699974,0.004256131351428158,0.8506508083520399,0.5257311121191337,0.00422958270064724,0.9392279297499158,0.3233484542692899,0.004080914225780505,0.8193433888191203,0.5244939240922365,0.004071467593830964],
302:[1.0,0.0,0.0008545911725128148,0.5773502691896257,0.5773502691896257,0.003599119285025571,0.8676436245440834,0.3515640345570105,0.003449788424305883,0.6566329410219612,0.6566329410219612,0.003604822601419882,0.7434520429875557,0.4729054132581005,0.003576729661743367,0.9907056213794081,0.09618308522614784,0.002352101413689164,0.9494543172264431,0.2219645236294178,0.003108953122413675,0.7011766416089545,0.7011766416089545,0.003650045807677255,0.964408914879206,0.2644152887060663,0.002982344963171804,0.8203264198277593,0.5718955891878961,0.00360082093221646,0.8000727494073951,0.5448677372580774,0.003571540554273387,0.9024425295330004,0.4127724083168531,0.00339231220500617],
350:[1.0,0.0,0.003006796749453936,0.5773502691896257,0.5773502691896257,0.003050627745650771,0.7068965463912316,0.7068965463912316,0.001621104600288991,0.7349968505877456,0.4794682625712025,0.003005701484901752,0.9621290551360144,0.1927533154878019,0.002990992529653774,0.6930357961327123,0.6930357961327123,0.002982170644107595,0.860001812127547,0.3608302115520091,0.002721564237310992,0.6498486161496169,0.6498486161496169,0.003033513795811141,0.9811407828432572,0.1932945013230339,0.003007949555218533,0.924966152698679,0.3800494919899303,0.002881964603055307,0.7934537856582315,0.5351230477182762,0.002958357626535696,0.8280801506686862,0.5521820743493993,0.003036020026407088,0.9074658265305127,0.37800918987448673,0.002832187403926303],
434:[1.0,0.0,0.0005265897968224436,0.7071067811865476,0.7071067811865476,0.002548219972002607,0.5773502691896257,0.5773502691896257,0.002512317418927307,0.6909346307509111,0.6909346307509111,0.002530403801186355,0.9679871587914728,0.1774836054609158,0.002014279020918528,0.7190165010408435,0.4914342637784746,0.002501725168402936,0.6456664707424256,0.6456664707424256,0.002513267174597564,0.9144728011208725,0.2861289010307638,0.002302694782227416,0.9942559126312779,0.07568084367178018,0.001462495621594614,0.8315844004192323,0.3927259763368002,0.00244537343731298,0.8818132877794288,0.471598691151316,0.002417442375638981,0.9776428111182649,0.2102725228573068,0.001910951282179532,0.8689460322872412,0.4502330382582625,0.002416930044324775,0.7999278543857286,0.5905157048925271,0.002512236854563495,0.7717462626915901,0.5550152361076807,0.002496644054553086,0.9371809858553722,0.3344363145343455,0.002236607760437849]};
const BRAGG=[3.779450,0.661404,2.645617,2.740103,1.984212,1.606267,1.322808,1.228322,1.133836,0.944863,2.834589,3.401507,2.834589,2.362158,2.078699,1.889726,1.889726,1.889726,3.401507,4.157397,3.401507,3.023562,2.645617,2.551130,2.645617,2.645617,2.645617,2.551130,2.551130,2.551130,2.551130,2.456644,2.362158,2.173185,2.173185,2.173185,3.590480,4.440856,3.779452,3.401507,2.929075,2.740103,2.740103,2.551130,2.456644,2.551130,2.645617,3.023562,2.929075,2.929075,2.740103,2.740103,2.645617,2.645617,3.968425];
const TAXI=[1,0.8,0.9,1.8,1.4,1.3,1.1,0.9,0.9,0.9,0.9,1.4,1.3,1.3,1.2,1.1,1,1,1,1.5,1.4,1.3,1.2,1.2,1.2,1.2,1.2,1.2,1.1,1.1,1.1,1.1,1,0.9,0.9,0.9,0.9,2,1.7,1.5,1.5,1.35,1.35,1.25,1.2,1.25,1.3,1.5,1.5,1.3,1.2,1.2,1.15,1.15,1.15];
/*MOLCHEM-DATA-END*/
  return {run,scf:(atoms,progress,opts)=>isGen(opts)?solveG(atoms,opts,progress):scf(atoms,progress,opts),supported,mdStart,mdTick,mdSet,mdStop,
    solve:solveG,supports:basisHas,countBasis,basisSets,methods:()=>METHODS.map(x=>Object.assign({},x)),limits:{basisFunctions:NBF_MAX,mp2BasisFunctions:MP2_MAX,gridDefault:GRID_DEFAULT},
    _test:{evalBasis,sample,walk,get md(){ return md; },buildBasisG,oneElG,eriG,jkG,eigSym,xcPoint,makeGrid,XCDEF,sampleG,walkG,aoVal,scfLegacy:scf},...MOLOPT};
}
if(typeof module!=="undefined") module.exports=molEngine;
