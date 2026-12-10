// Geometry optimisation, harmonic vibrations, infrared intensities and thermochemistry of the molecule engine (mol.js).
const path=require('path'), L=require('../lib.js');
exports.title='Optimised geometries, vibrational frequencies, infrared intensities, thermochemistry';
exports.references=['tests/molopt-ref.json (PySCF gradients, Hessians and thermochemistry; geomeTRIC optimiser)'];
exports.run=function(A,opts){
  const eng=require(path.join(L.ROOT,'mol.js'))(), ref=L.loadJSON('tests','molopt-ref.json'), BOHR=0.52917721092;
  const TOL={gradHF:3e-6,gradDFT:3e-5,gradMP2:1e-5,Estart:2e-6,Eopt:2e-6,dist:2e-3,freqSame:1.0,freqSameFD:2.5,freqOwn:6,irAbs:0.3,irRel:0.015,thermoE:1e-5,S:3e-8};
  const vers='PySCF, '+L.versions(ref,['pyscf','basis_set_exchange'])+'; optimiser '+ref.optimiser;
  const groups=f=>{ const g=[]; f.forEach((v,i)=>{ if(i&&Math.abs(v-f[i-1])<1.5) g[g.length-1].push(i); else g.push([i]); }); return g; };
  const T1=A.table('1. Forces at a distorted start, and the optimised structure (hartree, bohr; distances in angstrom)',{reference:vers});
  const T2=A.table('2. Harmonic frequencies (cm-1) and infrared intensities (km/mol)',{reference:vers+'; analytic Hessian for Hartree-Fock, central differences of analytic gradients (step '+ref.fdStep+' bohr) for DFT and MP2; intensities from dipole derivatives along the normal modes'});
  const T3=A.table('3. Thermochemistry at 298.15 K and 101325 Pa (hartree; entropy and heat capacity in hartree per kelvin)',{reference:vers+' (pyscf.hessian.thermo)'});
  let skipped=0;
  for(const c of ref.cases){ if(opts.quick&&(c.nbf>24||c.method==='mp2')){ skipped++; continue; }
    const id=c.mol+' '+c.method.toUpperCase()+'/'+c.basis+(c.mult>1?' (open shell)':''), o={basis:c.basis,method:c.method,charge:c.charge,mult:c.mult}; if(c.grid!=null) o.grid=c.grid;
    const at=x=>c.Z.map((Z,i)=>({Z,x:x[i][0],y:x[i][1],z:x[i][2]})), kind=c.method==='mp2'?'MP2':c.grid!=null?'DFT':'HF';
    try{
      const g=eng.gradient(at(c.start),Object.assign({tight:true},o)), rg=c.startGrad.flat();
      T1.cmp(id,'energy at the starting geometry',g.E,c.startE,TOL.Estart,{dp:8});
      T1.worst('','force components at the starting geometry',rg.map((v,i)=>[g.grad[i],v]),TOL['grad'+kind],{dp:7});
      const op=eng.optimise(at(c.start),Object.assign({gmax:1.5e-5,grms:1e-5,dmax:3e-4,drms:2e-4,maxSteps:120},o));
      if(!op.converged) T1.ok('','optimisation converged','no, after '+op.steps+' steps','yes',false);
      T1.cmp('','energy of the optimised structure ('+op.steps+' steps)',op.E,c.optE,TOL.Eopt,{dp:8});
      const n=c.Z.length, d=(x,i,j)=>Math.hypot(x[i][0]-x[j][0],x[i][1]-x[j][1],x[i][2]-x[j][2])*BOHR, dp=[]; for(let i=0;i<n;i++) for(let j=0;j<i;j++) dp.push([d(op.atoms,i,j),d(c.opt,i,j)]);
      T1.worst('','interatomic distances of the optimised structure',dp,TOL.dist,{dp:5});
      const v=eng.vibrations(at(c.opt),Object.assign({masses:c.masses,sigma:c.thermo.sigma},o));
      if(v.freqs.length!==c.freq.length) T2.ok(id,'number of modes',String(v.freqs.length),String(c.freq.length),false);
      T2.worst(id,'frequencies at the reference geometry, same masses',c.freq.map((f,i)=>[v.freqs[i],f]),kind==='HF'?TOL.freqSame:TOL.freqSameFD,{dp:2});
      if(c.ir){ let w=-1, wa=0, wb=0, wt=0; for(const gr of groups(c.freq)){ const a=gr.reduce((s,i)=>s+c.ir[i],0), b=gr.reduce((s,i)=>s+v.ir[i],0), tol=Math.max(TOL.irAbs,TOL.irRel*a), e=Math.abs(a-b)/tol; if(e>w){ w=e; wa=a; wb=b; wt=tol; } }
        T2.cmp('','infrared intensity (degenerate modes summed; worst of '+groups(c.freq).length+')',wb,wa,wt,{dp:3}); }
      if(kind!=='MP2'){ const w=eng.vibrations(at(op.atoms),Object.assign({masses:c.masses},o)); T2.worst('','frequencies at the engine\'s own optimised geometry',c.freq.map((f,i)=>[w.freqs[i],f]),TOL.freqOwn,{dp:2}); if(w.nImaginary) T2.ok('','no imaginary mode at the optimised structure',w.nImaginary+' imaginary','0',false); }
      const th=v.thermo, R=c.thermo;
      T3.cmp(id,'zero-point energy',th.zpe,R.ZPE,TOL.thermoE,{dp:7}); T3.cmp('','enthalpy H',th.H,R.H,TOL.thermoE,{dp:7}); T3.cmp('','Gibbs energy G',th.G,R.G,TOL.thermoE,{dp:7}); T3.cmp('','internal energy U',th.U,R.U,TOL.thermoE,{dp:7});
      T3.cmp('','entropy S',th.S/(th.kJ*1000),R.S,TOL.S); T3.cmp('','heat capacity Cv',th.Cv/(th.kJ*1000),R.Cv,TOL.S);
    }catch(e){ T1.ok(id,'ran to the end','stopped: '+e.message,'completes',false); } }
  if(skipped) A.note('QUICK RUN: '+skipped+' of '+ref.cases.length+' cases (MP2, or more than 24 basis functions) were skipped.');
  T1.note('Tolerances: forces 3e-6 Ha/bohr (Hartree-Fock), 3e-5 (DFT: the two codes treat the motion of the integration grid differently), 1e-5 (MP2, by finite differences here); energies 2e-6 Ha; distances 0.002 A.');
  T2.note('Tolerances: 1 cm-1 with an analytic reference Hessian, 2.5 cm-1 where the reference Hessian is itself by finite differences, 6 cm-1 when the engine uses its own optimised geometry instead of the reference geometry; intensities 0.3 km/mol or 1.5%, whichever is larger. MP2 frequencies are checked at the reference geometry only.');
  T2.note('These are harmonic frequencies of the stated method and basis. They are checked against the same method in PySCF, not against measured band positions: how far a method and basis lie from experiment is a property of the method, not something this table measures.');
  { const t=A.table('4. Rotational symmetry numbers',{reference:'point groups found by PySCF ('+L.versions(ref,['pyscf'])+')'});
    for(const s of ref.symmetry){ const got=eng.symmetryNumber(s.Z.map((Z,i)=>({Z,x:s.xyz[i][0],y:s.xyz[i][1],z:s.xyz[i][2]}))); t.ok(s.mol+' ('+s.group+')','symmetry number',String(got),String(s.sigma),got===s.sigma); } }
};
