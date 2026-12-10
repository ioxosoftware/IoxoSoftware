// Gordon-Kim pair forces (gk.js): pair energies from the atoms' own electron clouds, and the dynamics that use them.
const path=require('path'), L=require('../lib.js');
exports.title='Gordon-Kim pair forces: independent re-evaluation, internal consistency, energy conservation';
exports.references=['tests/validation/ref/gordon-kim.json (independent evaluation of the same model with libxc functionals and SciPy/NumPy quadrature)'];
exports.run=function(A,opts){
  const S=require(path.join(L.ROOT,'solver.js'))(), G=require(path.join(L.ROOT,'gk.js'))(), FF=require(path.join(L.ROOT,'ff.js'))(), MD=require(path.join(L.ROOT,'md.js'))(FF), species=require('../species.js')(S);
  let REF=null; try{ REF=L.loadJSON('tests','validation','ref','gordon-kim.json'); }catch(e){}
  const SP={}, sp=(Z,q)=>SP[Z+'_'+q]||(SP[Z+'_'+q]=species(Z,q)), o2=[0,0], ev=(T,R)=>{ G.evalPair(T,R,o2); return [o2[0],o2[1]]; };
  const NT=56, DL=Math.log(G.RMAX/G.RMIN)/(NT-1);
  A.note('The model: R. G. Gordon and Y. S. Kim, J. Chem. Phys. 56, 3122 (1972). Two frozen atom densities are overlapped; the energy is the electrostatics of the overlapping clouds plus the change in kinetic, exchange and correlation energy of a uniform electron gas. Atomic units (hartree, bohr).');
  A.note('What is validated here is that gk.js evaluates this published model correctly from the densities the atom solver gives it. Whether the model describes a given pair of atoms is a different question: it has no covalent or metallic bonding and no dispersion beyond the electron-gas correlation, and the page says so.');

  /* 1 */
  { const t=A.table('1. Pair energies against an independent evaluation of the same model (hartree)',{reference:REF?'tools/validation-ref-gk.py: libxc energy densities (lda_k_tf, lda_x, lda_c_vwn) through '+L.versions(REF,['pyscf'])+'; SciPy '+(REF.versions&&REF.versions.scipy||'?')+' splines; composite Gauss-Legendre quadrature on about 1.7 million points (gk.js: 1,320)':'MISSING'});
    if(!REF) t.ok('reference file','tests/validation/ref/gordon-kim.json','missing','present',false);
    else{ // the densities stored in the reference must be the ones the solver gives now, or the comparison means nothing
      let same=true, n=0; for(const d of REF.species){ const s=sp(d.Z,d.q); n++; if(s.N!==d.N||Math.abs(s.h-d.h)>1e-15||d.tot.some((v,i)=>v!==s.tot[i])) same=false; }
      t.ok(n+' atoms and ions','densities stored with the reference are the densities solver.js gives now (32-bit values, every grid point)',same?'identical':'differ','identical',same);
      t.ok('table grid','gk.js tabulates on the grid the reference used',G.RMIN+' to '+G.RMAX+' bohr, '+G.table(sp(2,0),sp(2,0)).E.length+' points',REF.grid.RMIN+' to '+REF.grid.RMAX+' bohr, '+REF.grid.NT+' points',G.RMIN===REF.grid.RMIN&&G.RMAX===REF.grid.RMAX&&G.table(sp(2,0),sp(2,0)).E.length===REF.grid.NT);
      for(const p of REF.pairs){ const a=sp(p.a[0],p.a[1]), b=sp(p.b[0],p.b[1]), T=G.table(a,b), ionic=Math.abs(p.qq)>0.5, Q=Math.abs(p.qq);
        // limits: 1% of the energy (5% of the force) plus a small floor; for two ions the scale of the energy includes their Coulomb energy
        const tolE=(e,R)=>5e-6+1e-2*(Math.abs(e)+Q/R), tolF=(f,R)=>1e-5+5e-2*(Math.abs(f)+Q/(R*R)); let w=0, wk=0; p.table.forEach((r,k)=>{ const d=Math.abs(T.E[k]-r[1])/tolE(r[1],r[0]); if(d>w){ w=d; wk=k; } });
        t.diff(p.name,'energy at the 56 table distances: worst, at R = '+p.table[wk][0].toFixed(3)+' bohr',T.E[wk],p.table[wk][1],Math.abs(T.E[wk]-p.table[wk][1]),tolE(p.table[wk][1],p.table[wk][0]));
        // the well (neutral pairs) or the contact minimum (ion pairs): depth and place on the table grid
        let k0=0, k1=0; for(let k=0;k<NT;k++){ if(T.E[k]<T.E[k0]) k0=k; if(p.table[k][1]<p.table[k1][1]) k1=k; }
        if(T.E[k0]<-1e-6&&p.table[k1][1]<-1e-6&&!(p.qq>0.5)){ t.cmp('',ionic?'deepest table energy (ion pair)':'well depth',T.E[k0],p.table[k1][1],5e-6+1e-2*Math.abs(p.table[k1][1])); t.ok('','table distance of the minimum (bohr)',p.table[k0][0].toFixed(3),p.table[k1][0].toFixed(3),k0===k1); }
        let we=0, wf=0, ke=0, kf=0; const be=p.between.map(r=>[r,ev(T,r[0])]);
        be.forEach(([r,g],k)=>{ const d=Math.abs(g[0]-r[1])/tolE(r[1],r[0]); if(d>we){ we=d; ke=k; } const f=Math.abs(g[1]-r[2])/tolF(r[2],r[0]); if(f>wf){ wf=f; kf=k; } });
        t.diff('','energy between table points (interpolated): worst, at R = '+be[ke][0][0].toFixed(3),be[ke][1][0],be[ke][0][1],Math.abs(be[ke][1][0]-be[ke][0][1]),tolE(be[ke][0][1],be[ke][0][0]));
        t.diff('','force between table points against the slope of the reference energy: worst, at R = '+be[kf][0][0].toFixed(3),be[kf][1][1],be[kf][0][2],Math.abs(be[kf][1][1]-be[kf][0][2]),tolF(be[kf][0][2],be[kf][0][0]));
        t.cmp('','product of net charges',T.qq,p.qq,1e-6,{dp:8});
        t.info('','uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged',L.ex(Math.max(...p.table.filter(r=>r[0]>=2).map(r=>r[2])))+' / '+L.ex(p.swap_err),null,null); }
      t.note('Limits: 5e-6 Ha + 1% for energies and 1e-5 Ha/bohr + 5% for forces, where for two ions the size of the energy includes their Coulomb energy q1 q2 / R. gk.js is deliberately light (1,320 quadrature points, linear interpolation of the density, 56 table points whose slopes come from neighbouring points), so it is held to one per cent, not to rounding error. The differences shown are the real size of those approximations for neutral pairs: about half a per cent.');
      t.note('The reference uncertainty in the last row of each pair is taken for distances of 2 bohr and more; closer in, the energies are tens of hartree and its quadrature is good to about 1e-8 of them.'); } }

  /* 2 */
  { const t=A.table('2. Internal consistency of the pair tables',{reference:'none needed: properties any pair energy must have'});
    const pairs=[[[18,0],[18,0],'Ar Ar'],[[10,0],[36,0],'Ne Kr'],[[11,1],[17,-1],'Na+ Cl-'],[[17,-1],[17,-1],'Cl- Cl-'],[[3,1],[9,-1],'Li+ F-']];
    for(const [ka,kb,name] of pairs){ const a=sp(...ka), b=sp(...kb), T=G.table(a,b), U=G.table(b,a);
      // force = -dE/dR of the interpolant, 400 distances, central difference
      let w=0, wR=0, fm=0; for(let k=0;k<400;k++){ const R=G.RMIN*Math.exp((k+0.37)/400*(NT-1)*DL*0.999), h=1e-5*R, f=ev(T,R)[1], num=-(ev(T,R+h)[0]-ev(T,R-h)[0])/(2*h), d=Math.abs(f-num)/(1e-9+1e-6*Math.abs(f)); if(d>w){ w=d; wR=R; } }
      { const f=ev(T,wR)[1], h=1e-5*wR, num=-(ev(T,wR+h)[0]-ev(T,wR-h)[0])/(2*h); t.diff(name,'force against minus the slope of the interpolated energy, 400 distances: worst, at R = '+wR.toFixed(3),f,num,Math.abs(f-num),1e-9+1e-6*Math.abs(f)); }
      // energy and force continuous across every table point
      let je=0, jf=0; for(let k=1;k<NT-1;k++){ const R=G.RMIN*Math.exp(k*DL), lo=ev(T,R*(1-1e-12)), hi=ev(T,R*(1+1e-12)); je=Math.max(je,Math.abs(hi[0]-lo[0])/(1e-12+Math.abs(lo[0]))); jf=Math.max(jf,Math.abs(hi[1]-lo[1])/(1e-12+Math.abs(lo[1]))); }
      t.diff('','largest relative jump of the energy / of the force across a table point',je,0,Math.max(je,jf),1e-8);
      // A-B against B-A: the formula treats the two atoms differently, the answer must not
      const Q=Math.abs(T.qq), tolE=(e,R)=>5e-6+1e-2*(Math.abs(e)+Q/R); let ws=0, kk=0; for(let k=0;k<NT;k++){ const d=Math.abs(T.E[k]-U.E[k])/tolE(T.E[k],G.RMIN*Math.exp(k*DL)); if(d>ws){ ws=d; kk=k; } }
      t.diff('','E(A,B) against E(B,A): worst, at R = '+(G.RMIN*Math.exp(kk*DL)).toFixed(3),T.E[kk],U.E[kk],Math.abs(T.E[kk]-U.E[kk]),tolE(T.E[kk],G.RMIN*Math.exp(kk*DL)));
      // hand-over to the plain Coulomb tail at RMAX
      const inside=ev(T,G.RMAX*(1-1e-9)), outside=ev(T,G.RMAX*(1+1e-9)); t.diff('','step of the energy where the table hands over to q1 q2 / R at '+G.RMAX+' bohr',inside[0],outside[0],Math.abs(inside[0]-outside[0]),5e-6+1e-2*Q/G.RMAX);
      t.diff('','step of the force at the same place',inside[1],outside[1],Math.abs(inside[1]-outside[1]),1e-5+5e-2*Q/(G.RMAX*G.RMAX)); }
    { const a=sp(18,0), T=G.table(a,a), e1=ev(T,0.5), e2=ev(T,0.6); t.info('Ar Ar below the table (R < '+G.RMIN+' bohr = 0.37 A)','the energy is held at its first table value while the force stays on: energy at 0.5 and 0.6 bohr; force there',e1[0].toFixed(3)+', '+e2[0].toFixed(3)+'; '+e1[1].toFixed(1),null,null);
      t.note('Last row: closer than 0.37 A the force is no longer the slope of the energy. Reaching that distance costs '+ev(T,G.RMIN)[0].toFixed(0)+' hartree for two argon atoms (about '+(ev(T,G.RMIN)[0]*27.2114/1000).toFixed(1)+' keV), so no run on the page gets there; it is recorded as a limit, not as a failure.'); }
    t.note('The force is the exact derivative of one cubic per table interval, so the first row tests arithmetic only (limit 1e-6 relative). The hand-over rows test that the table meets the point-charge energy q1 q2 / R at 18 bohr, where the page switches to it, within the same 1% and 5% as table 1. A step in the energy there feeds or drains energy every time a pair crosses 18 bohr.'); }

  /* 3 */
  { const t=A.table('3. Energy conservation with Gordon-Kim tables from the real atoms, thermostat off',{reference:'none: the total energy must stay put. Departure per atom in units of kT. Run by md.js, the engine the page uses for large scenes'});
    const cube=(kind,a,rep)=>{ const f=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]], b=kind==='fcc'?f.map(v=>[...v,0]):[...f.map(v=>[...v,0]),...[[.5,0,0],[0,.5,0],[0,0,.5],[.5,.5,.5]].map(v=>[...v,1])], pos=[], ty=[], Lb=a*rep;
      for(let i=0;i<rep;i++) for(let j=0;j<rep;j++) for(let k=0;k<rep;k++) for(const v of b){ pos.push((i+v[0])*a-Lb/2,(j+v[1])*a-Lb/2,(k+v[2])*a-Lb/2); ty.push(v[3]); } return {x:Float64Array.from(pos),type:Int32Array.from(ty),L:Lb,n:ty.length}; };
    const AMU=FF.constants.amu_me, KBA=3.166811e-6, MASS=require(path.join(L.ROOT,'io.js'))().MASSES, mAr=MASS[17], mNa=MASS[10], mCl=MASS[16];      // atomic weights from the app's own table
    const run=(name,o,s,masses,T,dt,steps,wall,lim)=>{ if(opts.quick) steps=Math.round(steps/3); const pot=MD.gk(o), m=Float64Array.from(s.type,q=>masses[q]*AMU);
      const sim=MD.create({pot,n:s.n,x:s.x,type:s.type,mass:m,box:{L:wall==='none'?s.L*6:s.L,wall},dt,T,seed:3}); sim.thermalise(2*T); sim.step(100); const e0=sim.etot, E=[]; for(let k=0;k<steps;k++){ sim.step(1); E.push(sim.etot); }
      const kT=KBA*Math.max(sim.temp,1), mm=Math.max(1,Math.floor(steps/10)), mean=a=>a.reduce((p,q)=>p+q,0)/a.length, wander=Math.max(...E.map(e=>Math.abs(e-e0)))/s.n/kT, drift=(mean(E.slice(-mm))-mean(E.slice(0,mm)))/s.n/kT;
      const cs=name+' ('+s.n+' atoms, '+steps+' steps of '+(dt*0.0241888).toFixed(2)+' fs at '+sim.temp.toFixed(0)+' K)'; t.diff(cs,'largest departure from the starting energy',wander,0,wander,lim); t.diff('','drift: mean of the last tenth minus mean of the first tenth',drift,0,Math.abs(drift),lim); };
    const ar=sp(18,0), na=sp(11,1), cl=sp(17,-1), TA=G.table(ar,ar), TN=[G.table(na,na),G.table(na,cl),G.table(cl,na),G.table(cl,cl)];
    run('argon crystal, wrap-around box, cutoff 16 bohr',{ns:1,tabs:[TA],rc:16},cube('fcc',10.0,4),[mAr],60,40,1500,'wrap',2e-3);
    run('argon cluster in open space, no cutoff',{ns:1,tabs:[TA],rc:16},cube('fcc',10.0,3),[mAr],40,40,1500,'none',2e-3);
    run('rock-salt cluster of Na+ and Cl- in open space, no cutoff',{ns:2,tabs:TN,rc:30},cube('rocksalt',10.4,3),[mNa,mCl],300,20,1500,'none',2e-3);
    // diagnosis of the row above: the same run with every table made to meet q1 q2 / R smoothly (short-range part faded out between 10 and 16 bohr)
    const joined=T=>{ const E=new Float64Array(NT), F=new Float64Array(NT), r=k=>G.RMIN*Math.exp(k*DL); for(let k=0;k<NT;k++){ const R=r(k), u=(16-R)/6, w=R<10?1:R>16?0:u*u*(3-2*u); E[k]=T.qq/R+(T.E[k]-T.qq/R)*w; }
      for(let k=0;k<NT;k++){ const k0=Math.max(0,k-1), k1=Math.min(NT-1,k+1); F[k]=-(E[k1]-E[k0])/(r(k1)-r(k0)); } return {E,F,qq:T.qq}; };
    run('diagnosis: the same cluster, tables altered here to meet q1 q2 / R smoothly',{ns:2,tabs:TN.map(joined),rc:30},cube('rocksalt',10.4,3),[mNa,mCl],300,20,1500,'none',2e-3);
    t.note('Same limit as for the published force fields: 0.002 kT per atom. Up to 6,000 atoms the page integrates these forces on its own thread with its own copy of the loop; that copy is compared with md.js inside the built page by tests/forcefield-browser.js (area "page").');
    t.note('The estimated reactive bond model that the page can add on top of these forces is not validated here: it is the page\'s own estimate, labelled as such in the page, and it keeps energy only approximately (tests/forcefield-md.js, area "scripts", holds it to 0.5 kT per atom).'); }
};
