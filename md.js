/* Molecular dynamics core for large scenes: cell and neighbour lists in typed arrays, velocity Verlet, Langevin thermostat,
   the sandbox's walls (bounce, wrap around, none; cube or sphere), flat (2D) mode, a held atom and the pointer tool.
   One interface drives every force model: the published potentials of ff.js (angstrom, eV) and the page's own Gordon-Kim pair
   tables with its estimated reactive bond model (atomic units), which is ported here line for line from the page.
   The same code runs on the page thread, in a Web Worker (workerMain / workerSource / spawn) and in Node.
   Usage: const MD=mdEngine(ffLib()); const sim=MD.create({pot:FF.create("lj-opls",{species:["Ar"]}),n,x,type,box:{L,wall:"wrap"},dt,T}); sim.step(10); */
function mdEngine(FF){
  const K=FF.constants, KB_AU=3.166811e-6;
  function rng(seed){ let a=(seed>>>0)||0x9e3779b9, spare=null;
    const u=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
    const g=()=>{ if(spare!==null){ const s=spare; spare=null; return s; } let p,q,s; do{ p=2*u()-1; q=2*u()-1; s=p*p+q*q; }while(s>=1||s===0); const m=Math.sqrt(-2*Math.log(s)/s); spare=q*m; return p*m; };
    return {u,g}; }

  /* conversion factors from the caller's units to the potential's own.
     io "au" (default, what the page uses): bohr, hartree, electron masses, atomic time units.  io "native": the potential's own units. */
  function factors(pot,io){ if(io==="native"||pot.units==="au") return {len:1,en:1,mass:1,time:1,kB:pot.units==="au"?KB_AU:K.kB_eV,fs:pot.units==="au"?K.fs_per_tu*K.bohr_A*Math.sqrt(1/K.amu_me/K.hartree_eV):K.fs_per_tu};
    const len=K.bohr_A, en=K.hartree_eV, mass=1/K.amu_me, time=len*Math.sqrt(mass/en); return {len,en,mass,time,kB:K.kB_eV,fs:K.fs_per_tu*time}; }

  /* ------------------------------------------------------------------ the simulation object
     cfg: pot            a potential (FF.create(...) or MD.gk(...))
          n, x, type     atom count, positions Float64Array(3n) centred on the origin, species index per atom (Int32Array)
          v, mass        optional velocities (3n) and masses (per atom, Float64Array(n)); masses default to the potential's
          box            {L: edge or [lx,ly,lz], wall:"bounce"|"wrap"|"none", shape:"box"|"round", flat:false}
          dt, T, thermo, gamma   time step, target temperature (K; with no v given the run starts at T, Maxwell-Boltzmann), thermostat on/off, friction per time unit (page: 2.4e-5 per atomic time unit, about 1 ps)
          seed, io, skin, kB, sort (false to keep atoms in the caller's order internally), time and debt (to continue an earlier run)
          dmax           optional safety net: the furthest an atom may move in one step (as LAMMPS fix nve/limit). Atoms that would move further
                         are slowed to that and counted in sim.limited; with sensible starting positions it never acts */
  function create(cfg){
    const pot=cfg.pot, n=cfg.n, U=factors(pot,cfg.io), R=rng(cfg.seed||12345);
    const X=new Float64Array(n*3), V=new Float64Array(n*3), F=new Float64Array(n*3), M=new Float64Array(n), type=Int32Array.from(cfg.type), X0=new Float64Array(n*3);
    const order=new Int32Array(n), where=new Int32Array(n); for(let i=0;i<n;i++) order[i]=where[i]=i;      // order[k] = caller's index of the atom stored in slot k
    const sortable=!pot.noSort&&cfg.sort!==false&&n>=(cfg.sortFrom||3000); let tmpF=null, tmpI=null, cellKey=null, cellCount=null;
    for(let i=0;i<n*3;i++){ X[i]=cfg.x[i]*U.len; if(cfg.v) V[i]=cfg.v[i]*U.len/U.time; }
    for(let i=0;i<n;i++) M[i]=cfg.mass?cfg.mass[i]*U.mass:pot.mass[type[i]];
    const S={pot,n,X,V,F,M,type,time:0,steps:0,epot:0,ekin:0,temp:0,hold:-1,tool:null,rebuilds:0,units:U,rng:R,debt:0,dmax:(cfg.dmax||0)*U.len,limited:0,
      dt:(cfg.dt||0)*U.time, T:cfg.T||0, thermo:!!cfg.thermo, gamma:0, kB:cfg.kB||U.kB,
      box:{L:[1,1,1],p:[false,false,false]}, wall:"none", shape:"box", flat:false, nl:null, skin:0, rl:0};
    /* friction: the page's value (2.4e-5 per atomic time unit, a relaxation time of about 1 ps) unless given */
    S.gamma=cfg.gamma!==undefined?cfg.gamma/U.time:2.4e-5/(pot.units==="au"?1:K.bohr_A*Math.sqrt(1/K.amu_me/K.hartree_eV));
    function setBox(b){ const L=typeof b.L==="number"?[b.L,b.L,b.L]:b.L; S.box.L=[L[0]*U.len,L[1]*U.len,L[2]*U.len]; S.wall=b.wall||"none"; S.shape=b.shape||"box"; S.flat=!!b.flat;
      const wrap=S.wall==="wrap"&&S.shape==="box"; S.box.p=[wrap,wrap,wrap&&!S.flat]; S.wrap=wrap;
      if(pot.prepare) pot.prepare(S);
      const rc=pot.rc; let skin=cfg.skin!==undefined?cfg.skin*U.len:Math.min(0.15*rc,pot.units==="au"?1.5:1.0);
      if(wrap) for(let d=0;d<3;d++) if(S.box.p[d]) skin=Math.min(skin,S.box.L[d]/2*(1-1e-9)-rc);
      if(!isFinite(rc)) skin=0; if(skin<0) throw new Error("the box is too small for this force model: with wrap-around walls it must be at least "+(2*rc/U.len).toFixed(1)+" wide (it is "+(Math.min(S.box.L[0],S.box.L[1])/U.len).toFixed(1)+")");
      S.skin=skin; S.rl=rc+skin; S.nl=null; if(wrap) wrapAll(); if(S.flat) for(let i=0;i<n;i++){ X[i*3+2]=0; V[i*3+2]=0; } }
    function wrapAll(){ const L=S.box.L; for(let i=0;i<n;i++) for(let d=0;d<3;d++){ if(!S.box.p[d]) continue; const h=L[d]/2; let v=X[i*3+d]; if(v>=h||v<-h){ v-=L[d]*Math.floor((v+h)/L[d]); X[i*3+d]=v; } } }
    /* keep atoms that are close in space close in memory: every time the neighbour list is rebuilt the atoms are put in cell order.
       Callers never see this: positions(), velocities(), hold and move use the caller's numbering. */
    function reorder(){ const L=S.box.L, P=S.box.p, lo=[0,0,0], sz=[L[0],L[1],L[2]], nc=[1,1,1];
      for(let d=0;d<3;d++){ if(!P[d]){ let a=Infinity,b=-Infinity; for(let i=0;i<n;i++){ const v=X[i*3+d]; if(v<a) a=v; if(v>b) b=v; } lo[d]=a; sz[d]=Math.max(b-a,1e-9)*(1+1e-9); } else lo[d]=-L[d]/2; nc[d]=Math.max(1,Math.min(64,Math.floor(sz[d]/S.rl))); }
      const tot=nc[0]*nc[1]*nc[2]; if(tot<8) return; if(!tmpF){ tmpF=new Float64Array(n*3); tmpI=new Int32Array(n); cellKey=new Int32Array(n); } if(!cellCount||cellCount.length<tot+1) cellCount=new Int32Array(tot+1); cellCount.fill(0,0,tot+1);
      for(let i=0;i<n;i++){ let q=0; for(let d=2;d>=0;d--){ let c=Math.floor((X[i*3+d]-lo[d])/sz[d]*nc[d]); c=c<0?0:c>=nc[d]?nc[d]-1:c; q=q*nc[d]+c; } cellKey[i]=q; cellCount[q+1]++; }
      for(let q=0;q<tot;q++) cellCount[q+1]+=cellCount[q];
      const perm=tmpI; for(let i=0;i<n;i++) perm[cellCount[cellKey[i]]++]=i;      // perm[new slot] = old slot
      for(const A of [X,V]){ for(let t=0;t<n;t++){ const i=perm[t]*3; tmpF[t*3]=A[i]; tmpF[t*3+1]=A[i+1]; tmpF[t*3+2]=A[i+2]; } A.set(tmpF); }
      for(let t=0;t<n;t++) tmpF[t]=M[perm[t]]; M.set(tmpF.subarray(0,n));
      for(let t=0;t<n;t++) cellKey[t]=type[perm[t]]; type.set(cellKey); for(let t=0;t<n;t++) cellKey[t]=order[perm[t]]; order.set(cellKey); for(let t=0;t<n;t++) where[order[t]]=t; }
    function forces(){
      let need=!S.nl;
      if(!need&&isFinite(S.rl)){ if(S.skin<=0) need=true;      // no skin: a fresh list every step
        else{ const lim=0.25*S.skin*S.skin, L=S.box.L, P=S.box.p, hx=P[0]?L[0]/2:Infinity, hy=P[1]?L[1]/2:Infinity, hz=P[2]?L[2]/2:Infinity;
          for(let i=0;i<n;i++){ let dx=X[i*3]-X0[i*3], dy=X[i*3+1]-X0[i*3+1], dz=X[i*3+2]-X0[i*3+2];
            if(dx>hx) dx-=L[0]; else if(dx<-hx) dx+=L[0]; if(dy>hy) dy-=L[1]; else if(dy<-hy) dy+=L[1]; if(dz>hz) dz-=L[2]; else if(dz<-hz) dz+=L[2];
            if(dx*dx+dy*dy+dz*dz>lim){ need=true; break; } } } }
      if(need){ if(sortable&&isFinite(S.rl)) reorder(); S.nl=FF.neighbours(n,X,S.box,S.rl,pot.full,S.nl||undefined); X0.set(X); S.rebuilds++; }
      F.fill(0); S.epot=pot.compute(n,X,type,S.nl,S.box,F,S);
      const T=S.tool; if(T){ const rad=T.rad;       // pointer: pull towards or push away from the line under the cursor (same rule as the page)
        for(let i=0;i<n;i++){ const px=X[i*3]-T.o[0], py=X[i*3+1]-T.o[1], pz=X[i*3+2]-T.o[2], t=px*T.d[0]+py*T.d[1]+pz*T.d[2];
          const vx=T.o[0]+t*T.d[0]-X[i*3], vy=T.o[1]+t*T.d[1]-X[i*3+1], vz=T.o[2]+t*T.d[2]-X[i*3+2], dd=Math.sqrt(vx*vx+vy*vy+vz*vz); if(dd>rad||dd<1e-9) continue;
          const w=T.k*8*(1-0.7*dd/rad)/dd*M[i], gm=(T.g||0)*M[i]; F[i*3]+=w*vx-gm*V[i*3]; F[i*3+1]+=w*vy-gm*V[i*3+1]; F[i*3+2]+=w*vz-gm*V[i*3+2]; } }
      /* bouncing walls are smooth (the page's wallForces): a spring of 10 eV per A^2 past the wall, its energy in the total */
      if(!S.wrap&&S.wall!=="none"){ const kw=pot.units==="au"?0.1029:10, L=S.box.L; let ew=0;      // 10 eV/A^2 in the potential's own units
        if(S.shape==="round"){ const Rr=L[0]/2*1.24; for(let i=0;i<n;i++){ const x=X[i*3], y=X[i*3+1], z=X[i*3+2], r=Math.sqrt(x*x+y*y+z*z); if(r<=Rr) continue; const u=r-Rr, f=kw*u/r; F[i*3]-=f*x; F[i*3+1]-=f*y; F[i*3+2]-=f*z; ew+=0.5*kw*u*u; } }
        else if(S.wall==="bounce") for(let i=0;i<n;i++) for(let d=0;d<3;d++){ const h=L[d]/2, x=X[i*3+d]; if(x>h){ const u=x-h; F[i*3+d]-=kw*u; ew+=0.5*kw*u*u; } else if(x<-h){ const u=-h-x; F[i*3+d]+=kw*u; ew+=0.5*kw*u*u; } }
        S.epot+=ew; } }
    function kinetic(){ let ek=0; for(let i=0;i<n;i++) ek+=0.5*M[i]*(V[i*3]*V[i*3]+V[i*3+1]*V[i*3+1]+V[i*3+2]*V[i*3+2]); S.ekin=ek;
      S.temp=2*ek/(Math.max(1,(S.flat?2:3)*(n-(S.wall==="none"&&S.hold<0?1:0)))*S.kB); return ek; }
    function step(k){ k=k||1; const dt=S.dt, L=S.box.L;
      for(let q=0;q<k;q++){
        const wrap=S.wrap, bounce=S.wall==="bounce"&&S.shape==="box", round=S.shape==="round"&&S.wall!=="none", flat=S.flat, out=pot.units==="au"?3/0.529177:3, hold=S.hold<0?-1:where[S.hold], c=S.thermo?Math.exp(-S.gamma*dt):1, kT=S.kB*S.T;
        const vmax2=S.dmax>0&&dt>0?(S.dmax/dt)*(S.dmax/dt):0;      // optional safety net (cfg.dmax): no atom moves further than dmax in one step
        for(let i=0;i<n;i++){ if(hold===i){ V[i*3]=V[i*3+1]=V[i*3+2]=0; continue; } const a=0.5*dt/M[i];
          if(vmax2){ const vx=V[i*3]+a*F[i*3], vy=V[i*3+1]+a*F[i*3+1], vz=V[i*3+2]+a*F[i*3+2], s2=vx*vx+vy*vy+vz*vz;
            if(!(s2<=vmax2)){ const f=s2>0&&isFinite(s2)?Math.sqrt(vmax2/s2):0; V[i*3]=f?vx*f:0; V[i*3+1]=f?vy*f:0; V[i*3+2]=f?vz*f:0; F[i*3]=F[i*3+1]=F[i*3+2]=0; S.limited++; } }
          for(let d=0;d<3;d++){ const o=i*3+d, h=L[d]/2; V[o]+=a*F[o]; let x=X[o]+dt*V[o];
            if(wrap){ if(S.box.p[d]){ if(x>=h) x-=L[d]; else if(x<-h) x+=L[d]; } }
            else if(bounce){ const H=h+out; if(x>H){ x=Math.max(-H,2*H-x); V[o]=-Math.abs(V[o]); } else if(x<-H){ x=Math.min(H,-2*H-x); V[o]=Math.abs(V[o]); } }      // a last net 3 A behind the soft wall
            X[o]=x; }
          if(flat){ X[i*3+2]=0; V[i*3+2]=0; }
          if(round){ const x=X[i*3], y=X[i*3+1], z=X[i*3+2], r=Math.sqrt(x*x+y*y+z*z), Rr=L[0]/2*1.24+out;       // round wall: turn the outward part of the velocity back in
            if(r>Rr){ const nx=x/r, ny=y/r, nz=z/r, vn=V[i*3]*nx+V[i*3+1]*ny+V[i*3+2]*nz, back=Math.max(Rr*0.5,2*Rr-r)/r; X[i*3]=x*back; X[i*3+1]=y*back; X[i*3+2]=z*back; if(vn>0){ V[i*3]-=2*vn*nx; V[i*3+1]-=2*vn*ny; V[i*3+2]-=2*vn*nz; } } } }
        S.steps++; forces();
        let cx=0, cy=0, cz=0, mt=0;
        const hold2=S.hold<0?-1:where[S.hold];      // the list rebuild may have moved the held atom to another slot
        for(let i=0;i<n;i++){ if(hold2===i) continue; const a=0.5*dt/M[i]; V[i*3]+=a*F[i*3]; V[i*3+1]+=a*F[i*3+1]; V[i*3+2]+=a*F[i*3+2];
          if(vmax2){ const s2=V[i*3]*V[i*3]+V[i*3+1]*V[i*3+1]+V[i*3+2]*V[i*3+2]; if(!(s2<=vmax2)){ const f=s2>0&&isFinite(s2)?Math.sqrt(vmax2/s2):0; V[i*3]=f?V[i*3]*f:0; V[i*3+1]=f?V[i*3+1]*f:0; V[i*3+2]=f?V[i*3+2]*f:0; S.limited++; } }
          if(S.thermo){ const sg=Math.sqrt((1-c*c)*kT/M[i]); V[i*3]=V[i*3]*c+sg*R.g(); V[i*3+1]=V[i*3+1]*c+sg*R.g(); V[i*3+2]=V[i*3+2]*c+sg*R.g(); }
          if(flat) V[i*3+2]=0; cx+=M[i]*V[i*3]; cy+=M[i]*V[i*3+1]; cz+=M[i]*V[i*3+2]; mt+=M[i]; }
        if(hold<0&&S.wall==="none"&&mt>0){ cx/=mt; cy/=mt; cz/=mt; for(let i=0;i<n;i++){ V[i*3]-=cx; V[i*3+1]-=cy; V[i*3+2]-=cz; } }
        if(pot.after&&pot.after()) forces();      // bonds changed (the page's own bond rules): forces and energy of the bonds as they now are
        S.debt=0;      // bond changes settle their energy exactly when they happen: nothing is owed
        S.time+=dt; }
      kinetic(); return S; }
    /* velocities drawn from the Maxwell-Boltzmann distribution at T, total momentum removed */
    function thermalise(T,gen){ const g=gen||R.g; let cx=0,cy=0,cz=0,mt=0; for(let q=0;q<n;q++){ const i=where[q], s=Math.sqrt(S.kB*T/M[i]); V[i*3]=s*g(); V[i*3+1]=s*g(); V[i*3+2]=S.flat?0:s*g(); cx+=M[i]*V[i*3]; cy+=M[i]*V[i*3+1]; cz+=M[i]*V[i*3+2]; mt+=M[i]; }
      for(let i=0;i<n;i++){ V[i*3]-=cx/mt; V[i*3+1]-=cy/mt; V[i*3+2]-=cz/mt; } kinetic(); }
    /* results in the caller's units */
    const out={sim:S, step, thermalise, forces,
      set(o){ if(o.T!==undefined) S.T=o.T; if(o.thermo!==undefined) S.thermo=!!o.thermo; if(o.dt!==undefined) S.dt=o.dt*U.time; if(o.gamma!==undefined) S.gamma=o.gamma/U.time; if(o.box){ setBox(o.box); forces(); }
        if(o.hold!==undefined) S.hold=o.hold===null?-1:o.hold; if(o.move){ const i=where[o.move.i]; X[i*3]=o.move.p[0]*U.len; X[i*3+1]=o.move.p[1]*U.len; X[i*3+2]=o.move.p[2]*U.len; S.nl=null; forces(); }
        if(o.tool!==undefined) S.tool=o.tool?{o:o.tool.o.map(v=>v*U.len),d:o.tool.d,rad:o.tool.rad*U.len,k:o.tool.k/20000*(pot.units==="au"||cfg.io==="native"?1:U.len/(U.time*U.time)),g:(o.tool.g||0)/(cfg.io==="native"?1:U.time)}:null;      // g: the pen's grip, a friction on the atoms under it (per time unit)
        /* the Kick button: every atom gets a random shove worth o.kick kelvin (the page's rule) */
        if(o.kick){ for(let i=0;i<n;i++){ const s=Math.sqrt(S.kB*o.kick/M[i]); V[i*3]+=s*R.g(); V[i*3+1]+=s*R.g(); if(!S.flat) V[i*3+2]+=s*R.g(); } kinetic(); }
        /* the Heat and Cool pens, one application (the page's rule): atoms within rad of the line through o along d are sped up
           (a factor 1+0.003 pen and a random push worth 3 pen kelvin, up to 20,000 K) or slowed down (a factor 1-0.02 pen, at least 0.8) */
        if(o.brush){ const B=o.brush, ox=B.o[0]*U.len, oy=B.o[1]*U.len, oz=B.o[2]*U.len, d=B.d, rad=B.rad*U.len, dims=S.flat?2:3;
          for(let i=0;i<n;i++){ const px=X[i*3]-ox, py=X[i*3+1]-oy, pz=X[i*3+2]-oz, t=px*d[0]+py*d[1]+pz*d[2], qx=px-t*d[0], qy=py-t*d[1], qz=pz-t*d[2]; if(qx*qx+qy*qy+qz*qz>rad*rad) continue;
            if(B.hot&&0.5*M[i]*(V[i*3]*V[i*3]+V[i*3+1]*V[i*3+1]+V[i*3+2]*V[i*3+2])>1.5*S.kB*20000) continue;
            const f=B.hot?1+0.003*B.pen:Math.max(0.8,1-0.02*B.pen), j=B.hot?Math.sqrt(S.kB*3*B.pen/M[i]):0; for(let q=0;q<dims;q++) V[i*3+q]=V[i*3+q]*f+j*R.g(); } kinetic(); } },
      /* pairs closer than a per-species-pair distance, as (i,j,1) triples in the caller's numbering: for drawing and counting only, the forces never use them.
         rr: ns*ns distances in the caller's units (0 = never joined); pairs beyond the neighbour list's reach are not seen */
      links(rr){ const nl=S.nl, ns=pot.ns, out=[]; if(!nl||!rr) return new Int32Array(0); const L=S.box.L, P=S.box.p, hx=P[0]?L[0]/2:Infinity, hy=P[1]?L[1]/2:Infinity, hz=P[2]?L[2]/2:Infinity, s2=U.len*U.len;
        for(let i=0;i<n;i++){ const tb=type[i]*ns; for(let s=nl.start[i];s<nl.end[i];s++){ const j=nl.list[s]; if(pot.full&&j<i) continue; const r=rr[tb+type[j]]; if(!r) continue;
            let dx=X[j*3]-X[i*3], dy=X[j*3+1]-X[i*3+1], dz=X[j*3+2]-X[i*3+2]; if(dx>hx) dx-=L[0]; else if(dx<-hx) dx+=L[0]; if(dy>hy) dy-=L[1]; else if(dy<-hy) dy+=L[1]; if(dz>hz) dz-=L[2]; else if(dz<-hz) dz+=L[2];
            if(dx*dx+dy*dy+dz*dz<r*r*s2) out.push(order[i],order[j],1); } }
        return Int32Array.from(out); },
      positions(arr){ arr=arr||new Float64Array(n*3); const s=1/U.len; for(let t=0;t<n;t++){ const i=order[t]*3; arr[i]=X[t*3]*s; arr[i+1]=X[t*3+1]*s; arr[i+2]=X[t*3+2]*s; } return arr; },
      velocities(arr){ arr=arr||new Float64Array(n*3); const s=U.time/U.len; for(let t=0;t<n;t++){ const i=order[t]*3; arr[i]=V[t*3]*s; arr[i+1]=V[t*3+1]*s; arr[i+2]=V[t*3+2]*s; } return arr; },
      forcesOut(arr){ arr=arr||new Float64Array(n*3); const s=U.len/U.en; for(let t=0;t<n;t++){ const i=order[t]*3; arr[i]=F[t*3]*s; arr[i+1]=F[t*3+1]*s; arr[i+2]=F[t*3+2]*s; } return arr; },
      get time(){ return S.time/U.time; }, get fs(){ return S.time/U.time*U.fs; }, get temp(){ return S.temp; }, get epot(){ return S.epot/U.en; }, get ekin(){ return S.ekin/U.en; }, get etot(){ return (S.epot+S.ekin-S.debt)/U.en; }, get debt(){ return S.debt/U.en; },
      get steps(){ return S.steps; }, get limited(){ return S.limited; }, get pairs(){ return S.nl?S.nl.pairs:0; }, get rebuilds(){ return S.rebuilds; }, n, fsPerTime:U.fs };
    if(cfg.debt) S.debt=cfg.debt*U.en; if(cfg.time) S.time=cfg.time*U.time;
    setBox(cfg.box||{L:1,wall:"none"}); forces();
    if(!cfg.v&&cfg.T>0&&cfg.thermalise!==false) thermalise(cfg.T,rng((cfg.seed||12345)+977).g); else kinetic();      // its own random numbers, so the run's own sequence is the same as without it      // no velocities given: start with thermal speeds at T (Maxwell-Boltzmann, no net momentum)
    return out;
  }

  /* ------------------------------------------------------------------ the page's own forces: Gordon-Kim tables + estimated bond model
     o: ns          number of species
        tabs        ns*ns tables from pairEngine().table(A,B): {E,F,qq}
        mul         ns*ns multipliers (the page's GOD overrides), or null
        RMIN, RMAX  the table range from pairEngine() (0.7 and 18)
        rc          cutoff the page would use: 30 if any species is charged, else 16 (bohr)
        chem        null (reactions off) or {val:[ns], ang:[ns], metal:[ns], Z:[ns], pc:[ns*ns] of null|{D:[3],r0:[3],a,max,cap}}  (the page's chemOf / pairChem)
        bonds, val, cool  optional: Int32Array of (i,j,order) triples and Uint8Array of per-atom valences to start from (as returned by
                    pot.bonds() / pot.valences() or the worker's "state" message) instead of the automatic first assignment; reactions: count so far
     As on the page: a pair that is bonded feels the bond instead of the pair table, repulsion between atoms that can bond is
     scaled by 0.4, forces fade smoothly over the last quarter of the cutoff, and 300 atoms or fewer without wrap-around use no cutoff
     (2,500 or fewer when the scene holds ions, whose Coulomb sum must not be cut: the page passes rc = 30 for those). */
  function gk(o){
    const ns=o.ns, RMIN=o.RMIN||0.7, RMAX=o.RMAX||18, chem=o.chem||null, NB=12, po=[0,0];
    const NTG=o.tabs[0].E.length, DL=Math.log(RMAX/RMIN)/(NTG-1);
    function evalPair(T,R,out){ if(R>=RMAX){ out[0]=T.qq/R; out[1]=T.qq/(R*R); return; }
      const x=Math.max(0,Math.log(R/RMIN)/DL), i=Math.min(NTG-2,x|0), r0=RMIN*Math.exp(i*DL), d=r0*(Math.exp(DL)-1), t=Math.min(1,Math.max(0,(R-r0)/d)), t2=t*t, t3=t2*t;
      const e0=T.E[i], e1=T.E[i+1], m0=-T.F[i]*d, m1=-T.F[i+1]*d;
      out[0]=(2*t3-3*t2+1)*e0+(t3-2*t2+t)*m0+(-2*t3+3*t2)*e1+(t3-t2)*m1;
      out[1]=-((6*t2-6*t)*e0+(3*t2-4*t+1)*m0+(-6*t2+6*t)*e1+(3*t2-2*t)*m1)/d; }
    const mul=k=>o.mul?o.mul[k]:1, pcOf=k=>chem?chem.pc[k]:null;
    /* exact pair energy and slope as the page computes them (out[1] = dE/dR). lj: the two atoms belong to closed molecules and the pair has
       published Lennard-Jones values (o.lj, the page's LJ_PUB tables): those are used, unsoftened */
    function pairFn(k,R,rc,out,lj){ if(R>=rc){ out[0]=out[1]=0; return; } const L=lj&&o.lj&&o.lj[k]; evalPair(L||o.tabs[k],R,out); let e=out[0]*mul(k), f=out[1]*mul(k); if(!L&&chem&&e>0&&pcOf(k)){ const x=Math.exp(-e/0.002); f*=0.4+0.6*x; e=0.4*e+0.0012*(1-x); }
      if(isFinite(rc)&&R>0.75*rc){ const t=1-(R-0.75*rc)/(0.25*rc), sw=t*t*(3-2*t); f=f*sw+e*6*t*(1-t)/(0.25*rc); e*=sw; } out[0]=e; out[1]=-f; }
    /* tables hold the raw pair energy (times its multiplier) on a fine even grid from RMIN to RMAX, one cubic per interval built from
       the page's own energy and slope, so force = minus slope of energy. The 0.4 softening, the fade-out near the cutoff and the
       plain Coulomb tail beyond RMAX are applied in the loop exactly as the page applies them. */
    const NT=o.points||8192, ih=NT/(RMAX-RMIN), soft=new Uint8Array(ns*ns), qqm=new Float64Array(ns*ns), tabs=new Array(ns*ns), ljT=new Array(ns*ns).fill(null); let rc=o.rc||16;
    for(let p=0;p<ns;p++) for(let q=p;q<ns;q++){ const k=p*ns+q, T=new Float64Array(NT*4), h=1/ih, a=[0,0], b=[0,0], m=mul(k);
      for(let i=0;i<NT;i++){ const ra=RMIN+i*h, rb=Math.min(RMAX*(1-1e-15),ra+h); evalPair(o.tabs[k],ra,a); evalPair(o.tabs[k],rb,b); const e0=a[0]*m, m0=-a[1]*m*h, e1=b[0]*m, m1=-b[1]*m*h; T[i*4]=e0; T[i*4+1]=m0; T[i*4+2]=-3*e0-2*m0+3*e1-m1; T[i*4+3]=2*e0+m0-2*e1+m1; }
      tabs[k]=tabs[q*ns+p]=T; soft[k]=soft[q*ns+p]=chem&&pcOf(k)?1:0; qqm[k]=qqm[q*ns+p]=o.tabs[k].qq*m;
      if(chem&&o.lj&&o.lj[k]){ const U=new Float64Array(NT*4);      // the same fine table for the published Lennard-Jones values between closed molecules
        for(let i=0;i<NT;i++){ const ra=RMIN+i*h, rb=Math.min(RMAX*(1-1e-15),ra+h); evalPair(o.lj[k],ra,a); evalPair(o.lj[k],rb,b); const e0=a[0]*m, m0=-a[1]*m*h, e1=b[0]*m, m1=-b[1]*m*h; U[i*4]=e0; U[i*4+1]=m0; U[i*4+2]=-3*e0-2*m0+3*e1-m1; U[i*4+3]=2*e0+m0-2*e1+m1; }
        ljT[k]=ljT[q*ns+p]=U; } }
    const anyLJ=!!(chem&&o.lj&&o.lj.some(t=>t));
    const pot={kind:"gk",units:"au",ns,rc,full:false,mass:null,charge:null,chem:!!chem,noSort:!!chem};      // bonds are kept by atom number, so a scene with reactions is not reordered
    pot.prepare=S=>{ let r=o.rc||16; if(S.wrap) r=Math.min(r,Math.min(S.box.L[0],S.box.L[1],S.flat?Infinity:S.box.L[2])/2*(1-1e-9)); else if(S.n<=((o.rc||16)>16?2500:300)) r=Infinity; rc=pot.rc=r; };      // ions (the long cutoff): every pair is summed up to 2,500 atoms, as the page does
    /* ---- bond state (as SIM.bN, bJ, bO, val, used, cool on the page) ---- */
    let n=0, X, V, M, type, box, bN, bJ, bO, val, used, cool, cand=new Int32Array(8000), nc=0, stepN=0, react=o.reactions||0, started=false, epAcc=0, sim=null;
    const slotOf=(i,j)=>{ const b=i*NB; for(let s=0;s<bN[i];s++) if(bJ[b+s]===j) return s; return -1; };
    const addBond=(i,j,od)=>{ bJ[i*NB+bN[i]]=j; bO[i*NB+bN[i]++]=od; bJ[j*NB+bN[j]]=i; bO[j*NB+bN[j]++]=od; used[i]+=od; used[j]+=od; };
    const setOrder=(i,j,od)=>{ const a=slotOf(i,j), b=slotOf(j,i), d=od-bO[i*NB+a]; bO[i*NB+a]=od; bO[j*NB+b]=od; used[i]+=d; used[j]+=d; };
    const removeBond=(i,j)=>{ for(const [p,q] of [[i,j],[j,i]]){ const s=slotOf(p,q); if(s<0) continue; used[p]-=bO[p*NB+s]; const l=--bN[p]; bJ[p*NB+s]=bJ[p*NB+l]; bO[p*NB+s]=bO[p*NB+l]; } };
    const morseE=(pc,od,R)=>{ const x=Math.exp(-pc.a*(R-pc.r0[od-1])); return pc.D[od-1]*((1-x)*(1-x)-1); };
    const dvec=[0,0,0];
    function delta(i,j){ const L=box.L, P=box.p; let dx=X[i*3]-X[j*3], dy=X[i*3+1]-X[j*3+1], dz=X[i*3+2]-X[j*3+2];
      if(P[0]) dx-=L[0]*Math.round(dx/L[0]); if(P[1]) dy-=L[1]*Math.round(dy/L[1]); if(P[2]) dz-=L[2]*Math.round(dz/L[2]); dvec[0]=dx; dvec[1]=dy; dvec[2]=dz; return Math.sqrt(dx*dx+dy*dy+dz*dz); }
    const pcIJ=(i,j)=>chem.pc[type[i]*ns+type[j]];
    function gkE(i,j){ const R=delta(i,j); if(R>=rc) return 0; pairFn(type[i]*ns+type[j],Math.max(R,1e-6),rc,po,val[i]<=used[i]&&val[j]<=used[j]); return po[0]; }
    const angleOf=(i,nb)=>{ const t=chem.ang[type[i]]; return t>0?t:t<0?(nb===3?2.0943951:nb===4?1.9106332:0):0; };
    function localPE(list){ let e=0;
      for(const a of list){ const nb=bN[a];
        for(let s=0;s<nb;s++){ const j=bJ[a*NB+s]; if(list.includes(j)&&j<a) continue; e+=morseE(pcIJ(a,j),bO[a*NB+s],delta(a,j)); }
        const th0=angleOf(a,nb); if(th0&&nb>=2) for(let s1=0;s1<nb;s1++) for(let s2=s1+1;s2<nb;s2++){ const j=bJ[a*NB+s1], k=bJ[a*NB+s2];
          delta(j,a); const ax=dvec[0], ay=dvec[1], az=dvec[2]; delta(k,a); const bx=dvec[0], by=dvec[1], bz=dvec[2];
          const c=Math.max(-1,Math.min(1,(ax*bx+ay*by+az*bz)/Math.sqrt((ax*ax+ay*ay+az*az)*(bx*bx+by*by+bz*bz)))), d=Math.acos(c)-th0; e+=0.08*d*d; } }
      for(let p=0;p<list.length;p++) for(let q=p+1;q<list.length;q++) if(slotOf(list[p],list[q])<0) e+=gkE(list[p],list[q]);
      if(anyLJ) for(const a of list) for(let b=0;b<n;b++) if(!list.includes(b)&&slotOf(a,b)<0) e+=gkE(a,b);      // opening or closing an atom switches its pairs with every other atom
      return e; }
    const keOf=t=>0.5*M[t]*(V[t*3]*V[t*3]+V[t*3+1]*V[t*3+1]+V[t*3+2]*V[t*3+2]);
    /* exact energy bookkeeping for a bond change, momentum kept (the page's settle): released energy as equal and opposite impulses along
       the line joining the first two atoms, sized by the quadratic; energy taken by scaling the list's velocities about its centre of mass.
       Returns false, changing nothing, when the atoms hold too little: the bond change is then refused. */
    function settle(list,dK){ if(!(Math.abs(dK)>1e-14)) return true;
      if(dK>0){ const i=list[0], j=list[1]; let r=delta(i,j), ux=dvec[0], uy=dvec[1], uz=dvec[2]; if(r<1e-9){ ux=1; uy=0; uz=0; r=1; } ux/=r; uy/=r; uz/=r;
        const mu=M[i]*M[j]/(M[i]+M[j]), w=ux*(V[i*3]-V[j*3])+uy*(V[i*3+1]-V[j*3+1])+uz*(V[i*3+2]-V[j*3+2]), p=mu*(-w+Math.sqrt(w*w+2*dK/mu));
        V[i*3]+=p*ux/M[i]; V[i*3+1]+=p*uy/M[i]; V[i*3+2]+=p*uz/M[i]; V[j*3]-=p*ux/M[j]; V[j*3+1]-=p*uy/M[j]; V[j*3+2]-=p*uz/M[j]; return true; }
      return scaleRel(list,dK); }
    /* a new bond between two atoms that meet: the nearest third atom within 3 A (5.669 bohr) carries the energy off (the page's settleMeet) */
    function settleMeet(i,j,dK){ if(!(dK>0)) return settle([i,j],dK); const mp=M[i]+M[j], R3=5.669, h=sim.hold; let best=-1, bd=R3;
      for(let m=0;m<n;m++){ if(m===i||m===j||m===h) continue; const d=Math.min(delta(m,i),delta(m,j)); if(d<bd){ bd=d; best=m; } }
      if(best<0) return settle([i,j],dK);
      delta(i,best); const ix=dvec[0], iy=dvec[1], iz=dvec[2]; delta(j,best); let ux=(M[i]*ix+M[j]*dvec[0])/mp, uy=(M[i]*iy+M[j]*dvec[1])/mp, uz=(M[i]*iz+M[j]*dvec[2])/mp;
      let r=Math.sqrt(ux*ux+uy*uy+uz*uz); if(r<1e-9){ ux=1; uy=0; uz=0; r=1; } ux/=r; uy/=r; uz/=r;
      const vx=(M[i]*V[i*3]+M[j]*V[j*3])/mp, vy=(M[i]*V[i*3+1]+M[j]*V[j*3+1])/mp, vz=(M[i]*V[i*3+2]+M[j]*V[j*3+2])/mp, mb=M[best], mu=mp*mb/(mp+mb);
      const w=ux*(vx-V[best*3])+uy*(vy-V[best*3+1])+uz*(vz-V[best*3+2]), p=mu*(-w+Math.sqrt(w*w+2*dK/mu));
      for(const t of [i,j]){ V[t*3]+=p*ux/mp; V[t*3+1]+=p*uy/mp; V[t*3+2]+=p*uz/mp; } V[best*3]-=p*ux/mb; V[best*3+1]-=p*uy/mb; V[best*3+2]-=p*uz/mb; return true; }
    function scaleRel(list,dK){ let cx=0,cy=0,cz=0,mt=0; for(const t of list){ cx+=M[t]*V[t*3]; cy+=M[t]*V[t*3+1]; cz+=M[t]*V[t*3+2]; mt+=M[t]; } cx/=mt; cy/=mt; cz/=mt;
      let k=0; for(const t of list) k+=0.5*M[t]*((V[t*3]-cx)**2+(V[t*3+1]-cy)**2+(V[t*3+2]-cz)**2); if(k+dK<0) return false;
      const sc=Math.sqrt(1+dK/k); for(const t of list){ V[t*3]=cx+(V[t*3]-cx)*sc; V[t*3+1]=cy+(V[t*3+1]-cy)*sc; V[t*3+2]=cz+(V[t*3+2]-cz)*sc; } return true; }
    const allAtoms=()=>{ const o=[], h=sim.hold; for(let i=0;i<n;i++) if(i!==h) o.push(i); return o; };      // (sim.hold is the caller's number; chem scenes are never reordered)
    /* carbon monoxide closes: C≡O with nothing else attached leaves neither atom a free valence */
    const isCO=(i,j)=>{ const a=chem.Z[type[i]], b=chem.Z[type[j]]; return (a===6&&b===8)||(a===8&&b===6); };
    function coVal(a){ const Z=chem.Z[type[a]]; if(Z!==6&&Z!==8) return; const base=chem.val[type[a]]; if(!base) return;
      const lone=bN[a]===1&&bO[a*NB]===3&&isCO(a,bJ[a*NB]); val[a]=lone?3:Math.max(base,used[a]); }
    function shareNb(i,j){ for(let s=0;s<bN[i];s++) if(slotOf(j,bJ[i*NB+s])>=0) return true; return false; }      // a bond that would close a three-membered ring is refused
    const canUp=(i,j,od)=>(val[i]>used[i]&&val[j]>used[j])||(od===2&&bN[i]===1&&bN[j]===1&&isCO(i,j));
    function chemStart(nl){ bN=new Uint8Array(n); bJ=new Int32Array(n*NB); bO=new Uint8Array(n*NB); used=new Uint8Array(n); cool=new Float64Array(n); val=new Uint8Array(n);
      for(let i=0;i<n;i++) val[i]=chem.val[type[i]];
      if(o.cool) for(let i=0;i<n&&i<o.cool.length;i++) cool[i]=o.cool[i]||0;      // steps for which an atom freed by a spark may not bond again
      if(o.bonds){ for(let q=0;q<o.bonds.length;q+=3){ const i=o.bonds[q], j=o.bonds[q+1]; if(i<n&&j<n&&pcIJ(i,j)&&bN[i]<NB&&bN[j]<NB) addBond(i,j,o.bonds[q+2]); } if(o.val) val.set(o.val); else for(let i=0;i<n;i++) if(used[i]>val[i]) val[i]=used[i]; return; }
      const list=[];
      for(let i=0;i<n;i++){ if(!val[i]) continue; for(let s=nl.start[i];s<nl.end[i];s++){ const j=nl.list[s], pc=pcIJ(i,j); if(!pc) continue; const R=delta(i,j); if(R<pc.r0[0]*1.3) list.push([R/pc.r0[0],Math.min(i,j),Math.max(i,j)]); } }
      const room=i=>Math.max(val[i],chem.Z[type[i]]>10&&!chem.metal[type[i]]&&val[i]?6:0);
      list.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]); for(const c of list) if(c[0]<1.18&&room(c[1])>used[c[1]]&&room(c[2])>used[c[2]]&&bN[c[1]]<NB&&bN[c[2]]<NB) addBond(c[1],c[2],1);
      for(const c of list) if(val[c[1]]>used[c[1]]&&val[c[2]]>used[c[2]]&&bN[c[1]]<NB&&bN[c[2]]<NB&&slotOf(c[1],c[2])<0) addBond(c[1],c[2],1);
      for(let i=0;i<n;i++) if(used[i]>val[i]) val[i]=used[i];
      for(const c of list){ const i=c[1], j=c[2], s=slotOf(i,j); if(s<0) continue; const pc=pcIJ(i,j); while(bO[i*NB+s]<pc.max&&canUp(i,j,bO[i*NB+s])){ setOrder(i,j,bO[i*NB+s]+1); coVal(i); coVal(j); } } }
    let brkL=[], upL=[];
    function bondForces(F){ const brk=brkL=[], up=upL=[];
      for(let i=0;i<n;i++){ const nb=bN[i]; if(!nb) continue;
        for(let s=0;s<nb;s++){ const j=bJ[i*NB+s]; if(j<i) continue; const od=bO[i*NB+s], pc=pcIJ(i,j), R=delta(i,j)||1e-6, dx=dvec[0], dy=dvec[1], dz=dvec[2];
          const r0=pc.r0[od-1], D=pc.D[od-1], x=Math.exp(-pc.a*(R-r0)); epAcc+=D*((1-x)*(1-x)-1);
          const f=-2*D*pc.a*x*(1-x)/R; F[i*3]+=f*dx; F[i*3+1]+=f*dy; F[i*3+2]+=f*dz; F[j*3]-=f*dx; F[j*3+1]-=f*dy; F[j*3+2]-=f*dz;
          if(R>r0+3.3/pc.a) brk.push(i,j); else if(od<pc.max&&R<pc.r0[0]&&canUp(i,j,od)) up.push(i,j); }
        const th0=angleOf(i,nb); if(th0&&nb>=2) for(let s1=0;s1<nb;s1++) for(let s2=s1+1;s2<nb;s2++){ const j=bJ[i*NB+s1], k=bJ[i*NB+s2];   // bent molecules, flat carbon sheets, tetrahedral carbon
          delta(j,i); const ax=dvec[0], ay=dvec[1], az=dvec[2]; delta(k,i); const bx=dvec[0], by=dvec[1], bz=dvec[2];
          const la=Math.sqrt(ax*ax+ay*ay+az*az), lb=Math.sqrt(bx*bx+by*by+bz*bz), c=Math.max(-1,Math.min(1,(ax*bx+ay*by+az*bz)/(la*lb))), th=Math.acos(c), sn=Math.max(1e-9,Math.sqrt(1-c*c)), g=0.16*(th-th0)/sn;      // the force stays finite at a straight angle: g grows as 1/sin while the direction factor shrinks as sin
          epAcc+=0.08*(th-th0)*(th-th0);
          const jx=g*(bx/(la*lb)-c*ax/(la*la)), jy=g*(by/(la*lb)-c*ay/(la*la)), jz=g*(bz/(la*lb)-c*az/(la*la)), kx=g*(ax/(la*lb)-c*bx/(lb*lb)), ky=g*(ay/(la*lb)-c*by/(lb*lb)), kz=g*(az/(la*lb)-c*bz/(lb*lb));
          F[j*3]+=jx; F[j*3+1]+=jy; F[j*3+2]+=jz; F[k*3]+=kx; F[k*3+1]+=ky; F[k*3+2]+=kz; F[i*3]-=jx+kx; F[i*3+1]-=jy+ky; F[i*3+2]-=jz+kz; } }
    }
    /* bonds that break, gain an order, form or swap: at the end of a step, when positions and velocities belong to the same moment, so the
       energy each change releases or takes balances exactly. Returns how many changed; the caller then works the forces out again. */
    function bondChanges(){ const brk=brkL, up=upL, u=sim.rng.u; let changed=0; brkL=[]; upL=[];
      for(let q=0;q<brk.length;q+=2){ const i=brk[q], j=brk[q+1], sl=slotOf(i,j); if(sl<0) continue; const od=bO[i*NB+sl], b0=localPE([i,j]); removeBond(i,j); coVal(i); coVal(j);
        if(!settle([i,j],b0-localPE([i,j]))){ addBond(i,j,od); coVal(i); coVal(j); } else changed++; }
      for(let q=0;q<up.length;q+=2){ const i=up[q], j=up[q+1], s=slotOf(i,j); if(s>=0&&canUp(i,j,bO[i*NB+s])){ const od=bO[i*NB+s], b0=localPE([i,j]); setOrder(i,j,od+1); coVal(i); coVal(j);
          if(!settle([i,j],b0-localPE([i,j]))){ setOrder(i,j,od); coVal(i); coVal(j); } else changed++; } }
      // meetings: two free hands join; one free hand may take a partner from a weaker bond. No bond closes a three-membered ring.
      for(let q=0;q<nc;q+=2){ let i=cand[q], j=cand[q+1]; if(slotOf(i,j)>=0) continue; const fi=val[i]-used[i], fj=val[j]-used[j], pc=pcIJ(i,j);
        if(fi>0&&fj>0){ if(bN[i]<NB&&bN[j]<NB&&cool[i]<=stepN&&cool[j]<=stepN&&!shareNb(i,j)){ const b0=localPE([i,j]); addBond(i,j,1); coVal(i); coVal(j); if(!settleMeet(i,j,b0-localPE([i,j]))){ removeBond(i,j); coVal(i); coVal(j); } else changed++; } continue; }
        if((fi>0)===(fj>0)||u()>0.5) continue; if(fj>0){ const t=i; i=j; j=t; }            // i has the free hand, j is full
        if(chem.metal[type[j]]) continue; let best=-1, cost=1e9;
        for(let s=0;s<bN[j];s++){ const k=bJ[j*NB+s], od=bO[j*NB+s], p2=pcIJ(j,k), c=od>1?p2.D[od-1]-p2.D[od-2]:p2.D[0]; if(c<cost){ cost=c; best=s; } }
        if(best<0||cool[i]>stepN) continue; const k=bJ[j*NB+best], od=bO[j*NB+best]; if(k===i) continue;
        // a first look: the energy the old bond holds right now against what the new one already gives
        const p2=pcIJ(j,k), Rjk=delta(j,k), eNew=-morseE(pc,1,delta(i,j)), eOld=-morseE(p2,od,Rjk)+(od>1?morseE(p2,od-1,Rjk):0), dK0=eNew-eOld;
        const have=keOf(i)+keOf(j)+keOf(k), allow=pc.D[0]-cost>0.004?0.04:pc.D[0]-cost>-0.004?0.022:0;      // a concerted swap may draw about 1 eV from the whole gas
        if(dK0<-(have*0.9+allow)) continue; const b0=localPE([i,j,k]);
        if(od>1) setOrder(j,k,od-1); else removeBond(j,k); coVal(j); coVal(k);
        if(shareNb(i,j)){ if(od>1) setOrder(j,k,od); else addBond(j,k,od); coVal(j); coVal(k); continue; }
        addBond(i,j,1); const dK=b0-localPE([i,j,k]);
        if(!(dK>=0?settle([i,j,k],dK):scaleRel([i,j,k],dK)||(dK>-allow-1e-12&&scaleRel(allAtoms(),dK)))){ removeBond(i,j); if(od>1) setOrder(j,k,od); else addBond(j,k,od); coVal(j); coVal(k); continue; }
        react++; cool[k]=stepN+60; changed++; }
      nc=0; return changed; }
    pot.compute=(nn,x,ty,nl,bx,F,S)=>{
      n=nn; X=x; type=ty; box=bx; sim=S; V=S.V; M=S.M; if(chem&&!started){ chemStart(nl); started=true; }
      const L=bx.L, P=bx.p, Lx=L[0],Ly=L[1],Lz=L[2], hx=P[0]?Lx/2:Infinity, hy=P[1]?Ly/2:Infinity, hz=P[2]?Lz/2:Infinity, start=nl.start, end=nl.end, list=nl.list, rc2=rc*rc, inf=!isFinite(rc), r34=0.75*rc, r14=0.25*rc; let ep=0; nc=0;
      if(chem&&cand.length<4*n+16) cand=new Int32Array(4*n+16);
      for(let i=0;i<n;i++){ const xi=x[i*3], yi=x[i*3+1], zi=x[i*3+2], tb=ty[i]*ns, e=end[i], bonded=chem?bN[i]:0; let fx=0, fy=0, fz=0;
        for(let s=start[i];s<e;s++){ const j=list[s], k=tb+ty[j]; let dx=x[j*3]-xi, dy=x[j*3+1]-yi, dz=x[j*3+2]-zi;
          if(dx>hx) dx-=Lx; else if(dx<-hx) dx+=Lx; if(dy>hy) dy-=Ly; else if(dy<-hy) dy+=Ly; if(dz>hz) dz-=Lz; else if(dz<-hz) dz+=Lz;
          const r2=dx*dx+dy*dy+dz*dz; if(r2>=rc2) continue; const r=Math.sqrt(r2)||1e-6;
          if(chem){ const pc=chem.pc[k]; if(pc){ if(bonded&&slotOf(i,j)>=0) continue; if(r<pc.cap&&nc<cand.length-2){ cand[nc++]=i; cand[nc++]=j; } } }
          let en, de; const lj=anyLJ&&ljT[k]!==null&&val[i]<=used[i]&&val[j]<=used[j];
          if(r>=RMAX){ en=lj?0:qqm[k]/r; de=-en/r; }
          else{ const T=lj?ljT[k]:tabs[k]; let u=(r-RMIN)*ih; if(u<0){ en=T[0]; de=T[1]*ih; } else{ let q=u|0; if(q>=NT) q=NT-1; u-=q; q*=4; en=T[q]+u*(T[q+1]+u*(T[q+2]+u*T[q+3])); de=(T[q+1]+u*(2*T[q+2]+3*u*T[q+3]))*ih; } }
          if(en>0&&soft[k]===1&&!lj){ const xs=Math.exp(-en/0.002); de*=0.4+0.6*xs; en=0.4*en+0.0012*(1-xs); }      // atoms that can bond are not held apart like closed shells: 40%, reached smoothly (the page's SOFT_E0 = 0.002 hartree)
          if(!inf&&r>r34){ const t=1-(r-r34)/r14, sw=t*t*(3-2*t); de=de*sw-en*6*t*(1-t)/r14; en*=sw; }
          ep+=en;
          de/=r; fx+=de*dx; fy+=de*dy; fz+=de*dz; F[j*3]-=de*dx; F[j*3+1]-=de*dy; F[j*3+2]-=de*dz; }
        F[i*3]+=fx; F[i*3+1]+=fy; F[i*3+2]+=fz; }
      if(chem){ epAcc=0; stepN=S.steps; bondForces(F); ep+=epAcc; }
      return ep; };
    pot.after=()=>chem&&started?bondChanges():0;      // called by step() once the velocities are complete
    /* bonds as (i,j,order) triples, valences and the reaction count, for drawing and for the census on the page */
    pot.bonds=()=>{ if(!chem||!started) return new Int32Array(0); let m=0; for(let i=0;i<n;i++) m+=bN[i]; const out=new Int32Array(m/2*3); let q=0; for(let i=0;i<n;i++) for(let s=0;s<bN[i];s++){ const j=bJ[i*NB+s]; if(j>i){ out[q++]=i; out[q++]=j; out[q++]=bO[i*NB+s]; } } return out; };
    pot.valences=()=>chem&&started?val.slice():new Uint8Array(0);
    pot.reactions=()=>react;
    pot.pairFn=pairFn; pot.evalPair=evalPair;
    return pot;
  }

  /* ------------------------------------------------------------------ worker side
     Messages in:  {type:"init", id, cfg}   cfg as for create(), except pot: {ff:"lj-opls", opts:{species:[...]}} or {gk:{...as MD.gk}}
                   {type:"run", budgetMs:12, maxSteps:10, f32:false, v:false, links:null}   keep stepping; one frame is posted per batch
                                                         (v: velocities in each frame; links: ns*ns distances, see sim.links)
                   {type:"ack"}                          the page has used a frame (at most two frames are ever in flight)
                   {type:"pause"}, {type:"set", ...}     (set takes the fields of sim.set, plus thermalise:T)
                   {type:"steps", k}                     do exactly k steps, then post one frame
                   {type:"state"}                        post {type:"state", x, v, bonds, val} in the caller's units
     Messages out: {type:"ready", id, n, rc, pairs, fsPerTime}, {type:"frame", id, x, time, fs, temp, epot, ekin, etot, steps, done, ms, pairs, bonds?, val?, reactions?}, {type:"error", id, message} */
  function workerMain(port){
    let sim=null, id=0, running=false, credits=2, opt={budgetMs:12,maxSteps:10,f32:false,v:false,links:null}, scheduled=false, potKey="", potKept=null;
    const now=()=>typeof performance!=="undefined"?performance.now():Date.now();
    const chan=typeof MessageChannel!=="undefined"?new MessageChannel():null; if(chan) chan.port1.onmessage=()=>{ scheduled=false; tick(); };
    const later=()=>{ if(scheduled) return; scheduled=true; if(chan) chan.port2.postMessage(0); else setTimeout(()=>{ scheduled=false; tick(); },0); };
    function frame(done,ms){ const x=sim.positions(opt.f32?new Float32Array(sim.n*3):undefined), pot=sim.sim.pot;
      const m={type:"frame",id,x,time:sim.time,fs:sim.fs,temp:sim.temp,epot:sim.epot,ekin:sim.ekin,etot:sim.etot,steps:sim.steps,done,ms,pairs:sim.pairs,limited:sim.limited}, tr=[x.buffer];
      if(pot.bonds&&pot.chem){ m.bonds=pot.bonds(); m.val=pot.valences(); m.reactions=pot.reactions(); m.debt=sim.debt; tr.push(m.bonds.buffer,m.val.buffer); }
      else if(opt.links){ m.bonds=sim.links(opt.links); m.links=true; tr.push(m.bonds.buffer); }
      if(opt.v){ m.v=sim.velocities(); tr.push(m.v.buffer); }
      port.postMessage(m,tr); }
    function tick(){ if(!running||!sim||credits<=0) return; const t0=now(); let k=0;
      try{ do{ sim.step(1); k++; }while(k<opt.maxSteps&&now()-t0<opt.budgetMs); }catch(e){ running=false; port.postMessage({type:"error",id,message:String(e&&e.message||e)}); return; }
      credits--; try{ frame(k,now()-t0); }catch(e){ running=false; port.postMessage({type:"error",id,message:String(e&&e.message||e)}); return; } later(); }
    port.onmessage=ev=>{ const m=ev.data;
      try{
        if(m.type==="init"){ running=false; id=m.id; const c=Object.assign({},m.cfg); const pk=c.pot.ff?JSON.stringify([c.pot.ff,c.pot.opts]):"";      // a published potential's tables are kept from one init to the next
          c.pot=c.pot.ff?(pk===potKey?potKept:FF.create(c.pot.ff,c.pot.opts)):gk(c.pot.gk); potKey=pk; potKept=pk?c.pot:null; opt.links=null; sim=create(c); credits=2;
          port.postMessage({type:"ready",id,n:sim.n,rc:sim.sim.pot.rc/sim.sim.units.len,pairs:sim.pairs,fsPerTime:sim.fsPerTime,epot:sim.epot}); }
        else if(!sim) return;
        else if(m.type==="run"){ Object.assign(opt,m); running=true; credits=2; later(); }
        else if(m.type==="ack"){ credits=Math.min(2,credits+1); if(running) later(); }
        else if(m.type==="pause") running=false;
        else if(m.type==="set"){ sim.set(m); if(m.thermalise!==undefined) sim.thermalise(m.thermalise); }
        else if(m.type==="steps"){ const t0=now(); sim.step(m.k||1); frame(m.k||1,now()-t0); }
        else if(m.type==="state"){ const x=sim.positions(), v=sim.velocities(), pot=sim.sim.pot, r={type:"state",id,x,v,time:sim.time,steps:sim.steps}; if(pot.bonds&&pot.chem){ r.bonds=pot.bonds(); r.val=pot.valences(); r.reactions=pot.reactions(); r.debt=sim.sim.debt; } port.postMessage(r,[x.buffer,v.buffer]); }
      }catch(e){ running=false; port.postMessage({type:"error",id:m.id||id,message:String(e&&e.message||e)}); } };
  }
  /* the text of a worker script: pass the two factory functions themselves (the page has them as globals) */
  const workerSource=(ffFn,mdFn)=>"const ffLib="+ffFn.toString()+";\nconst mdEngine="+mdFn.toString()+";\nmdEngine(ffLib()).workerMain(self);";
  /* start a worker (browser). Returns the Worker; talk to it with the messages listed above. */
  function spawn(ffFn,mdFn){ const url=URL.createObjectURL(new Blob([workerSource(ffFn,mdFn)],{type:"text/javascript"})), w=new Worker(url); setTimeout(()=>URL.revokeObjectURL(url),10000); return w; }
  return {create,gk,workerMain,workerSource,spawn,factors,rng};
}
if(typeof module!=="undefined") module.exports=mdEngine;
