// Molecules: the quantum-chemistry engine (mol.js), every method with every basis set, closed and open shells.
const path=require('path'), L=require('../lib.js');
exports.title='Molecules: energies, orbital energies and dipoles for every method and basis set';
exports.references=['tests/molchem-ref.json (PySCF: libcint integrals, libxc functionals; basis sets from basis_set_exchange)','tests/molchem-baseline.json (the engine at commit 40e47ba)'];
exports.run=function(A,opts){
  const M=require(path.join(L.ROOT,'mol.js'))(), ref=L.loadJSON('tests','molchem-ref.json'), base=L.loadJSON('tests','molchem-baseline.json');
  const TOL={E:1e-5,Egrid:1e-5,Edefault:5e-5,eps:2e-5,epsDft:5e-5,dip:5e-4,S2:1e-4,mp2:1e-5};
  const vers=L.versions(ref,['pyscf','basis_set_exchange']);
  const NAME={hf:'Hartree-Fock',lda:'DFT LDA',pbe:'DFT PBE',b3lyp:'DFT B3LYP',mp2:'MP2'};
  // coverage: every method x basis x (closed, open) must have at least one case
  { const t=A.table('1. Coverage: every method with every basis set, closed shell and open shell',{reference:'the lists the engine itself reports (methods() and basisSets())'});
    const have={}; for(const c of ref.cases){ const k=c.method+'|'+c.basis+'|'+(c.mult>1||(c.opt&&c.opt.unrestricted)?'open':'closed'); have[k]=(have[k]||0)+1; }
    for(const m of M.methods()){ const miss=[], got=[]; for(const b of M.basisSets()) for(const s of ['closed','open']){ const n=have[m.id+'|'+b.id+'|'+s]; if(n) got.push(n); else miss.push(b.id+' '+s); }
      t.ok(m.name,M.basisSets().length+' basis sets x closed and open shell',miss.length?'missing: '+miss.join(', '):got.reduce((a,b)=>a+b,0)+' cases, every combination present','every combination',!miss.length,miss.length?String(miss.length):'0','0 missing'); } }
  for(const method of ['hf','lda','pbe','b3lyp','mp2']){
    const dftm=method!=='hf'&&method!=='mp2';
    const t=A.table('2. '+NAME[method]+': total energy (hartree), orbital energies (hartree), dipole (debye)',{reference:'PySCF, '+vers+(dftm?'; same integration grid in both codes (PySCF level 3) for the main rows':'')});
    let skipped=0, noAuf=0;
    for(const c of ref.cases){ if(c.method!==method) continue; if(opts.quick&&c.nbf>40){ skipped++; continue; }
      const atoms=c.atoms.map(a=>({Z:a[0],x:a[1],y:a[2],z:a[3]})), dftc=c.grid!==undefined, o=Object.assign({basis:c.basis,method:c.method,charge:c.charge,mult:c.mult},c.opt||{}); if(dftc) o.grid=c.grid;
      const open=c.mult>1||(c.opt&&c.opt.unrestricted), cs=c.mol+' / '+c.basis+(open?' (open shell'+(c.opt&&c.opt.mix?', broken symmetry':'')+')':'')+', '+c.nbf+' functions';
      let R; try{ R=M.solve(atoms,o); }catch(e){ t.ok(cs,'solved','stopped: '+e.message,'a solution',false); continue; }
      // A reference solution with an occupied level above an empty one of the same spin cannot be reached by filling levels from the bottom
      // (PySCF gets there with its second-order solver). There the engine must say that it did not converge; its numbers are reported, not judged.
      const nonAufbau=(c.eps[c.nalpha-1]>c.eps[c.nalpha])||(!!c.epsB&&c.nbeta>0&&c.epsB[c.nbeta-1]>c.epsB[c.nbeta]);
      if(nonAufbau){ noAuf++; t.ok(cs,'no solution with levels filled from the bottom exists (reference has an occupied level above an empty one): the engine must report "not converged"',R.conv?'claims convergence':'reports not converged after '+R.iters+' iterations','reports not converged',!R.conv);
        t.info('','total energy where the engine stopped, against the reference solution',R.Etot,c.E,Math.abs(R.Etot-c.E),{dp:8}); continue; }
      if(!R.conv) t.ok(cs,'self-consistency reached','no','yes',false);
      if(R.nalpha!==c.nalpha||R.nbeta!==c.nbeta||R.n!==c.nbf) t.ok(cs,'electron and function counts',R.nalpha+','+R.nbeta+','+R.n,c.nalpha+','+c.nbeta+','+c.nbf,false);
      t.cmp(cs,'total energy'+(dftc?' (grid level '+c.grid+')':''),R.Etot,c.E,dftc?TOL.Egrid:TOL.E,{dp:8});
      const P=[]; for(let i=0;i<c.eps.length;i++) P.push([R.eps[i],c.eps[i]]); if(c.epsB) for(let i=0;i<c.epsB.length;i++) P.push([R.epsB[i],c.epsB[i]]);
      t.worst('','orbital energies, occupied and empty'+(c.epsB?', both spins':''),P,dftc?TOL.epsDft:TOL.eps,{dp:6});
      t.cmp('','dipole moment',R.dipole,c.dipole,TOL.dip,{dp:5});
      if(c.S2!==undefined) t.cmp('','<S^2>',R.S2,c.S2,TOL.S2,{dp:6});
      if(c.Emp2!==undefined) t.cmp('','MP2 correlation energy',R.Emp2,c.Emp2,TOL.mp2,{dp:8});
      if(dftc){ const Rd=M.solve(atoms,Object.assign({},o,{grid:undefined})); t.cmp('','total energy on the engine\'s default grid against a near-converged grid (PySCF level '+c.fineGrid+')',Rd.Etot,c.Efine,TOL.Edefault,{dp:8}); } }
    if(skipped) t.note('QUICK RUN: '+skipped+' cases with more than 40 basis functions were skipped.');
    if(noAuf) t.note(noAuf+' case(s) have no self-consistent solution with whole electrons filled from the bottom: in the reference an occupied level lies above an empty one of the same spin, a state PySCF reaches only with its second-order solver (the generator falls back to it). The engine has no such solver; it stops and reports that it did not converge, which is the correct report. A limit of the engine, listed in VALIDATION.md.');
    if(method==='hf') t.note('Open-shell rows are unrestricted Hartree-Fock; the reference follows instabilities to the lowest unrestricted solution.');
    if(dftm) t.note('Both codes use the same published functional and the same kind of grid; the last row of each case shows what the engine\'s own default grid costs against a grid near the limit.'); }
  { const t=A.table('3. The original STO-3G path is unchanged',{reference:'the molecule engine at commit '+base.commit+' (tools/molchem-baseline.js)'});
    for(const b of base.cases){ const R=M.scf(b.atoms), ok=R.Etot===b.Etot&&R.dipole===b.dipole&&R.eps.every((v,i)=>v===b.eps[i])&&R.charges.every((v,i)=>v===b.charges[i]);
      t.ok(b.name,'total energy, dipole, every orbital energy and atomic charge',String(R.Etot),String(b.Etot),ok,ok?'0':L.ex(Math.abs(R.Etot-b.Etot)),'0 (bit for bit)'); }
    const b=base.cases.find(x=>x.name==='H2O'), R=M.solve(b.atoms,{basis:'sto-3g'}); t.cmp('H2O','general engine with STO-3G from the Basis Set Exchange against the original path (hartree)',R.Etot,b.Etot,1e-4,{dp:8});
    t.note('The last row compares two roundings of the same basis set (the original engine carries its own STO-3G table), so agreement to about 1e-5 Ha is expected, not identity.'); }
  { // self-consistency of what the page draws and animates (from tests/engine-accuracy.js, with limits added)
    const t=A.table('4. Internal consistency: the sampled electron cloud and the dynamics',{reference:'the engine\'s own density integrated on a grid; energy conservation; no outside code'});
    const T=M._test, ANG=1/0.529177, mom=(pos,n)=>{ let m=[0,0,0,0,0,0]; for(let i=0;i<n;i++){ const a=pos[i*3],b=pos[i*3+1],c=pos[i*3+2]; m[0]+=a;m[1]+=b;m[2]+=c;m[3]+=a*a;m[4]+=b*b;m[5]+=c*c; } return m.map(v=>v/n); };
    const seedRandom=()=>{ let s=123456789; Math.random=()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)+0.5)/4294967296; }; };
    const rnd=Math.random; seedRandom();
    for(const [name,atoms] of [['H2',[{Z:1,x:0.7,y:0,z:0},{Z:1,x:-0.7,y:0,z:0}]],['H2O',[{Z:8,x:0,y:0.293*ANG,z:0},{Z:1,x:0.7568*ANG,y:-0.293*ANG,z:0},{Z:1,x:-0.7568*ANG,y:-0.293*ANG,z:0}]]]){
      const R=M.scf(atoms), n=R.n, chi=new Float64Array(n), Lg=9, h=0.12; let N=0, m=[0,0,0,0,0,0];
      for(let x=-Lg;x<=Lg;x+=h) for(let y=-Lg;y<=Lg;y+=h) for(let z=-Lg;z<=Lg;z+=h){ T.evalBasis(R.B,x,y,z,chi); let d=0; for(let i=0;i<R.nocc;i++){ let s=0; for(let k=0;k<n;k++) s+=R.C[k*n+i]*chi[k]; d+=2*s*s; } N+=d; m[0]+=d*x;m[1]+=d*y;m[2]+=d*z;m[3]+=d*x*x;m[4]+=d*y*y;m[5]+=d*z*z; }
      m=m.map(v=>v/N); N*=h*h*h;
      t.cmp(name,'electrons in the Hartree-Fock density integrated on a '+h+' bohr grid',N,R.Ne,name==='H2'?2e-3:3e-2,{dp:4});
      const K=200000, Smp=T.sample(R,atoms,K,null), ms=mom(Smp.pos,K), lab=['<x>','<y>','<z>','<x^2>','<y^2>','<z^2>'];
      t.worst('','200,000 sampled cloud points: first and second moments against the integrated density (bohr, bohr^2)',ms.map((v,i)=>[v,m[i]]),0.05,{dp:4});
      const st={wpos:Smp.pos.slice(),wmo:Smp.mo}; for(let k=0;k<40;k++) T.walk(R,atoms,st); const mw=mom(st.wpos,K);
      t.worst('','the same after 40 animation frames of walking',mw.map((v,i)=>[v,m[i]]),0.03,{dp:4}); }
    Math.random=rnd;
    const mH=1837.47, Eat=R=>M.scf([{Z:1,x:R/2,y:0,z:0},{Z:1,x:-R/2,y:0,z:0}]).Etot; let R0=1.35; for(let k=0;k<30;k++){ const hh=0.01, g=(Eat(R0+hh)-Eat(R0-hh))/(2*hh), c=(Eat(R0+hh)-2*Eat(R0)+Eat(R0-hh))/(hh*hh); R0-=g/c; }
    const Emin=Eat(R0), mean=a=>a.reduce((x,y)=>x+y)/a.length, MEV=27211.386;
    const runH2=dt=>{ M.mdStart({id:1,atoms:[{Z:1,x:0.42*ANG,y:0,z:0,m:mH},{Z:1,x:-0.42*ANG,y:0,z:0,m:mH}],dt,T:0,gamma:0,K:500}); const E=[],d=[],tt=[], n=340*12/dt; for(let i=0;i<n;i++){ const fr=M.mdTick(); E.push(fr.Etot+fr.ekin); d.push(fr.atoms[0][0]-fr.atoms[1][0]); tt.push(fr.time); }
      const per=Math.round(21*12/dt); return {E,d,tt,spread:(Math.max(...E)-Math.min(...E))*MEV,drift:(mean(E.slice(-per))-mean(E.slice(0,per)))*MEV,vib:(E[0]-Emin)*MEV}; };
    const r12=runH2(12), r6=runH2(6), E=r12.E, d=r12.d, tt=r12.tt;
    t.info('H2 dynamics, thermostat off','energy of the vibration in the run (meV): H2 released 0.13 A beyond its equilibrium length',r12.vib,null,null,{dp:1});
    t.diff('','drift of the total energy: mean over the last period minus mean over the first, 16 periods, steps of 0.29 fs (meV)',r12.drift,0,Math.abs(r12.drift),1e-4*r12.vib,{dp:5});
    t.info('','ripple of the total energy within a period, steps of 0.29 fs (meV)',r12.spread,null,null,{dp:2});
    t.info('','ripple with steps of 0.145 fs (meV)',r6.spread,null,null,{dp:2});
    t.cmp('','ripple ratio when the step is halved (4 for a second-order integrator)',r12.spread/r6.spread,4,1,{dp:2});
    const dm=d.reduce((a,b)=>a+b)/d.length, cross=[]; for(let i=1;i<d.length;i++) if(d[i-1]<dm&&d[i]>=dm) cross.push(tt[i-1]+(dm-d[i-1])/(d[i]-d[i-1])*(tt[i]-tt[i-1]));
    const period=(cross[cross.length-1]-cross[0])/(cross.length-1), wn=1/(period*2.4188843e-17*2.99792458e10);
    const hh=0.01, kf=(Eat(R0+hh)-2*Eat(R0)+Eat(R0-hh))/(hh*hh), wnH=Math.sqrt(kf/(mH/2))/(2*Math.PI*2.4188843e-17*2.99792458e10);
    t.cmp('','vibration frequency seen in the run against the harmonic value from the curvature of the same energy surface (cm-1)',wn,wnH,0.04*wnH,{dp:0});
    t.note('The cloud the page draws is a correlated random sample (200,000 points here): its moments are held to 0.05 bohr^2 of the integrated density at first and 0.03 after the walkers have mixed. The grid integral itself misses the oxygen 1s cusp by about 0.02 electron at this spacing. The sampler is seeded here so the table is the same on every run.');
    t.note('The run starts 0.13 A from equilibrium, so its frequency lies below the harmonic value (anharmonicity): the 4% tolerance allows for that. A drift limit of one ten-thousandth of the vibration energy and a ripple that falls fourfold when the step is halved are what a time-reversible second-order integrator with consistent forces must show.'); }
};
