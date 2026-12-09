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
    return {B,n,nocc,Ne,C,D,eps,Etot,Enuc,conv,iters,charges,comp,dipole:Math.hypot(dv[0],dv[1],dv[2])*2.541746};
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
    const atoms=msg.atoms, key=atoms.map(a=>a.Z+":"+a.x.toFixed(5)+","+a.y.toFixed(5)+","+a.z.toFixed(5)).join(";");
    let R=cache[key]; if(!R){ R=cache[key]=scf(atoms,progress); const ks=Object.keys(cache); if(ks.length>6) delete cache[ks[0]]; }
    const S=sample(R,atoms,msg.K,msg.solo);
    return {id:msg.id,n:R.n,nocc:R.nocc,Ne:R.Ne,eps:Array.from(R.eps),Etot:R.Etot,Enuc:R.Enuc,conv:R.conv,iters:R.iters,charges:R.charges,comp:R.comp,dipole:R.dipole,solo:msg.solo,
      pos:S.pos,mo:S.mo,sgn:S.sgn,rho:S.rho,near:S.near,wid:S.wid};
  }
  /* ---- dynamics: nuclei move on the Hartree-Fock energy surface (forces by central differences) ---- */
  const KB=3.166811e-6, gauss1=()=>{ let u=0; for(let i=0;i<12;i++) u+=Math.random(); return u-6; };
  let md=null;
  function energyAt(atoms,D0){ const r=scf(atoms,null,{D0,light:true}); return r; }
  function forces(st){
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
    const R=scf(st.atoms,null,{D0:st.D}); st.D=R.D;
    if(!st.wpos||st.wmo.some(v=>v>=R.nocc)){ const S=sample(R,st.atoms,st.K,null); st.wpos=S.pos; st.wmo=S.mo; }
    const W=walk(R,st.atoms,st);
    return {id:st.id,md:true,atoms:st.atoms.map(a=>[a.x,a.y,a.z]),time:st.time,ekin:st.ekin||0,temp:st.temp||0,
      n:R.n,nocc:R.nocc,Ne:R.Ne,eps:Array.from(R.eps),Etot:R.Etot,Enuc:R.Enuc,conv:R.conv,iters:R.iters,charges:R.charges,comp:R.comp,dipole:R.dipole,solo:null,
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
  function mdStart(msg){ md={id:msg.id,atoms:msg.atoms.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),m:msg.atoms.map(a=>a.m),v:new Float64Array(msg.atoms.length*3),
    dt:msg.dt,T:msg.T,gamma:msg.gamma,K:msg.K,time:0,D:null,F:null,hold:null}; const R=scf(md.atoms,null,{}); md.D=R.D; return md; }
  function mdTick(){ if(!md) return null; mdStep(md); return mdFrame(md); }
  function mdSet(msg){ if(!md) return; if(msg.T!==undefined) md.T=msg.T; if(msg.gamma!==undefined) md.gamma=msg.gamma; if(msg.K!==undefined) md.K=msg.K;
    if(msg.kick){ for(let i=0;i<md.atoms.length;i++) for(let d=0;d<3;d++) md.v[i*3+d]+=Math.sqrt(KB*msg.kick/md.m[i])*gauss1(); }
    if(msg.hold!==undefined) md.hold=msg.hold;
    if(msg.move){ const a=md.atoms[msg.move.i]; a.x=msg.move.p[0]; a.y=msg.move.p[1]; a.z=msg.move.p[2]; md.F=null; } }
  function mdStop(){ md=null; }
  return {run,scf,supported,mdStart,mdTick,mdSet,mdStop,_test:{evalBasis,sample,walk,get md(){ return md; }}};
}
if(typeof module!=="undefined") module.exports=molEngine;
