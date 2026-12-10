// Published force fields (ff.js) and the molecular-dynamics core that runs them (md.js), against LAMMPS.
const path=require('path'), L=require('../lib.js');
exports.title='Published force fields: energies, forces, crystals and dynamics';
exports.references=['tests/forcefield-ref.json (LAMMPS: energies, forces, lattice constants, cohesive energies)','tests/validation/ref/md-lammps.json (LAMMPS: trajectories)'];
function lattice(kind,a,rep,c,centre){ let b, cell=[a,a,a]; const f=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]];
  if(kind==='fcc') b=f.map(v=>[...v,0]); else if(kind==='bcc') b=[[0,0,0,0],[.5,.5,.5,0]];
  else if(kind==='diamond'||kind==='zincblende') b=[...f.map(v=>[...v,0]),...f.map(v=>[v[0]+.25,v[1]+.25,v[2]+.25,kind==='diamond'?0:1])];
  else if(kind==='rocksalt') b=[...f.map(v=>[...v,0]),...[[.5,0,0],[0,.5,0],[0,0,.5],[.5,.5,.5]].map(v=>[...v,1])];
  else if(kind==='graphene'){ b=[[0,0,.5,0],[1/3,0,.5,0],[.5,.5,.5,0],[5/6,.5,.5,0]]; cell=[3*a,Math.sqrt(3)*a,c||20]; }
  const pos=[], sp=[], Lb=[cell[0]*rep[0],cell[1]*rep[1],cell[2]*rep[2]], o=centre?Lb.map(v=>v/2):[0,0,0];
  for(let i=0;i<rep[0];i++) for(let j=0;j<rep[1];j++) for(let k=0;k<rep[2];k++) for(const v of b){ pos.push((i+v[0])*cell[0]-o[0],(j+v[1])*cell[1]-o[1],(k+v[2])*cell[2]-o[2]); sp.push(v[3]); }
  return {x:Float64Array.from(pos),type:Int32Array.from(sp),L:Lb,n:sp.length}; }
exports.run=function(A,opts){
  const FF=require(path.join(L.ROOT,'ff.js'))(), MD=require(path.join(L.ROOT,'md.js'))(FF), REF=L.loadJSON('tests','forcefield-ref.json'), K=FF.constants, KB=K.kB_eV;
  const lmp='LAMMPS '+(REF.versions&&REF.versions.lammps||REF.lammps)+' (PyPI wheel), reading the potential files shipped with it';
  function potFor(p,species){
    if(p.kind==='lj') return FF.create('lj-opls',{species,rcSigma:p.rcSigma,trunc:p.trunc});
    if(p.kind==='ion') return FF.create('ions-opls',{species,rc:p.rc,alpha:p.alpha});
    if(p.kind==='bmh') return FF.create('bmh',{species,rc:p.rc,alpha:p.alpha,trunc:p.trunc,pairs:p.pairs,charges:p.charges});
    if(p.kind==='sw') return FF.create(p.set==='Si'?'sw-si':'sw-mw',{species});
    if(p.kind==='tersoff') return FF.create({SiC_1989:'tersoff-sic',Si_1988:'tersoff-si-1988',Ge_1989:'tersoff-ge'}[p.set],{species});
    if(p.kind==='eam') return FF.create(species[0]==='Al'?'eam-al':'eam-fbd',{species});
    if(p.kind==='eamfs') return FF.create('eam-fe',{species});
    return null; }
  const LIM={lj:[1e-10,1e-9],ion:[3e-6,2e-5],bmh:[3e-6,2e-5],sw:[1e-10,1e-9],tersoff:[1e-10,1e-8],eam:[1e-10,1e-9],eamfs:[2e-6,5e-4]};

  /* 1, 2 */
  { const t=A.table('1. Energies (eV) and forces (eV/A) of test configurations',{reference:lmp}), t2=A.table('2. Force is minus the slope of the energy (eV/A)',{reference:'central differences of the model\'s own energy on six coordinates per configuration; no outside code'}), covered=new Set();
    for(const c of REF.configs){ const species=[...new Set(c.el)], pot=potFor(c.pot,species), n=c.el.length, x=Float64Array.from(c.pos), type=Int32Array.from(c.el.map(e=>species.indexOf(e))), box={L:c.box,p:c.pbc.map(v=>!!v)}, lim=LIM[c.pot.kind];
      covered.add(pot.id); const r=FF.evaluate(pot,n,x,type,box,true); let fm=0; for(let i=0;i<n*3;i++) fm=Math.max(fm,Math.abs(c.F[i]));
      const cs=c.name+' ('+pot.id+', '+n+' atoms'+(c.pbc.some(v=>!v)?', free cluster':'')+')';
      t.cmp(cs,'potential energy',r.E,c.E,lim[0],{rel:true,dp:7});
      t.worst('','force components; largest force '+fm.toFixed(1),Array.from(r.F,(v,i)=>[v,c.F[i]]),lim[1]*Math.max(1,fm),{dp:6});
      if(pot.computeExact){ const u=FF.evaluate(pot,n,x,type,box,false); t.cmp('','energy from the tables used while running, against the exact formula',u.E,r.E,1e-8,{rel:true,dp:7}); t.worst('','forces from the tables used while running, against the exact formula',Array.from(u.F,(v,i)=>[v,r.F[i]]),2e-7*Math.max(1,fm),{dp:6}); }
      const F=FF.evaluate(pot,n,x,type,box,false).F, h=1e-5, P=[]; let f6=0;
      for(let q=0;q<6;q++){ const k=(q*7919+3)%(n*3), x0=x[k]; x[k]=x0+h; const ep=FF.evaluate(pot,n,x,type,box,false).E; x[k]=x0-h; const em=FF.evaluate(pot,n,x,type,box,false).E; x[k]=x0; P.push([F[k],-(ep-em)/(2*h)]); f6=Math.max(f6,Math.abs(F[k])); }
      t2.worst(cs,'force against -dE/dx',P,2e-6*Math.max(1,f6),{dp:6}); }
    const miss=FF.catalogue.map(c=>c.id).filter(id=>!covered.has(id)); t.ok('coverage','every model in the catalogue has at least one configuration',miss.length?'missing: '+miss.join(', '):FF.catalogue.length+' models, '+REF.configs.length+' configurations','all',!miss.length);
    t.note('Tolerances by model: analytic forms (Lennard-Jones, Stillinger-Weber, Tersoff, embedded atom from the published tables) 1e-10 relative in energy; ions 3e-6, because LAMMPS evaluates the complementary error function of the damped Coulomb sum with a 7-digit polynomial inside its pair loop; iron 2e-6 in energy and 5e-4 eV/A in force, because the page stores the Mendelev table at one tenth of the published resolution to keep the page small (LAMMPS reads the full table). The last is an approximation of this app and is stated in its provenance text.');
    t.note('"bmh-form-check" uses arbitrary parameters and is not a material: it checks the Born-Mayer-Huggins formula only.'); }

  /* 3 */
  { const t=A.table('3. Perfect crystals: lattice constant (A) and cohesive energy per atom (eV) at the energy minimum',{reference:lmp+', minimised with SciPy'});
    const perAtom=(pot,kind,a,c)=>{ const need=2*pot.rc*1.0001, u=lattice(kind,a,[1,1,1],c), rep=[0,1,2].map(d=>kind==='graphene'&&d===2?1:Math.max(1,Math.ceil(need/u.L[d]))), s=lattice(kind,a,rep,c); return FF.evaluate(pot,s.n,s.x,s.type,{L:s.L,p:[true,true,kind!=='graphene']},true).E/s.n; };
    const minimise=(fn,lo,hi)=>{ const g=(Math.sqrt(5)-1)/2; let a=lo,b=hi,c=b-g*(b-a),d=a+g*(b-a),fc=fn(c),fd=fn(d); for(let it=0;it<70;it++){ if(fc<fd){ b=d; d=c; fd=fc; c=b-g*(b-a); fc=fn(c); } else{ a=c; c=d; fc=fd; d=a+g*(b-a); fd=fn(d); } }
      const x0=(a+b)/2, h=2e-3, f0=fn(x0), fm=fn(x0-h), fp=fn(x0+h), xm=x0-h*(fp-fm)/(2*(fp-2*f0+fm)); return [xm,fn(xm)]; };
    for(const c of REF.crystals){ if(/^(ljplain|ionewald)/.test(c.name)) continue; const pot=potFor(c.pot,c.species), r=minimise(a=>perAtom(pot,c.kind,a,c.c),c.a*0.97,c.a*1.03), lim=LIM[c.pot.kind];
      t.cmp(c.name+' ('+pot.id+')',c.kind==='graphene'?'bond length':'lattice constant',r[0],c.a,c.pot.kind==='eamfs'||c.pot.kind==='ion'?2e-5:5e-6,{dp:6}); t.cmp('','energy per atom',r[1],c.E,Math.max(1e-9,5*lim[0]*Math.abs(c.E)),{dp:7}); }
    t.note('These are properties of each published model as truncated in this app, compared with the same model in LAMMPS. They are not compared with measured lattice constants here: how close a model comes to the real material is a property of the model, stated by its authors.');
    for(const el of ['Ne','Ar','Kr','Xe']){ const g=k=>REF.crystals.find(c=>c.name===k+'-'+el+'-fcc'); if(g('ljplain')&&g('lj')) t.info(el+' (LAMMPS only)','what the default cutoff costs: lattice constant with the taper at 2.5 sigma against a plain cutoff at 6 sigma',g('lj').a,g('ljplain').a,Math.abs(g('lj').a-g('ljplain').a),{dp:4}); }
    for(const c of REF.crystals.filter(c=>/^ion-/.test(c.name))){ const e=REF.crystals.find(d=>d.name===c.name.replace('ion-','ionewald-')); if(e) t.info(c.name.slice(4)+' (LAMMPS only)','lattice constant with the damped shifted Coulomb sum used here against an Ewald sum',c.a,e.a,Math.abs(c.a-e.a),{dp:4}); }
    for(const c of REF.coulomb) if(c.method==='dsf'&&c.alpha===0.2&&c.rc===12) t.info('rock salt (LAMMPS only)','Coulomb energy per ion pair: damped shifted force (alpha 0.2/A, cutoff 12 A) against Ewald (eV)',c.E_pair,REF.coulomb[0].E_pair,Math.abs(c.E_pair-REF.coulomb[0].E_pair),{dp:6});
    if(REF.coulomb_force){ const f=REF.coulomb_force; t.info('rock salt, '+f.n+' ions displaced by '+f.displacement_A+' A (LAMMPS only)','Coulomb FORCES: root-mean-square difference between damped shifted force and Ewald, beside the root-mean-square Ewald force (eV/A)',f.rms_dF,f.rms_F_ewald,f.rms_dF,{dp:4});
      t.info('','the same: largest difference in one force component, beside the root-mean-square force of the whole ion model (eV/A)',f.max_dF,f.rms_F_model,f.max_dF,{dp:4}); } }

  /* 4, 5 */
  { const t=A.table('4. Complementary error function of the Coulomb sum',{reference:'Python math.erfc'}); t.worst('erfc(x), 12 values of x from 0 to 6','relative error',REF.erfc.map(([x,v])=>[FF.erfc(x)/v,1]),1e-12,{dp:14}); }
  { const t=A.table('5. Catalogue: every model carries its citation and limits',{reference:'the catalogue itself'});
    for(const c of FF.catalogue){ const ok=!!(c.citation&&c.provenance&&c.approximation&&c.source); t.ok(c.id,'citation, provenance text, stated approximation, parameter source',ok?'present: '+String(c.citation).slice(0,60):'missing','present',ok); }
    for(const [els,want] of [[['C','Si'],'tersoff-sic'],[['Cu','Au'],'eam-fbd'],[['Na','Cl'],'ions-opls'],[['Al','Cu'],'']]){ const got=FF.covering(els).join(','); t.ok(els.join(' + '),'which model covers this pair of elements',got||'(none)',want||'(none)',got===want); } }

  /* 6: dynamics against LAMMPS */
  { let R=null; try{ R=L.loadJSON('tests','validation','ref','md-lammps.json'); }catch(e){}
    const t=A.table('6. Molecular dynamics, thermostat off: the same start integrated here and by LAMMPS',{reference:R?'LAMMPS '+(R.versions&&R.versions.lammps||R.lammps)+', fix nve (velocity Verlet)':'MISSING'});
    if(!R) t.ok('reference file','tests/validation/ref/md-lammps.json','missing','present',false);
    else{ const seen=new Set();
      for(const c of R.cases){ const pot=FF.create(c.ff,{species:c.species}), n=c.type.length, vs=K.fs_per_tu/1000, mass=Float64Array.from(c.type,q=>c.mass[q]); seen.add(c.ff);
        const sim=MD.create({pot,n,x:Float64Array.from(c.x0),v:Float64Array.from(c.v0,v=>v*vs),type:Int32Array.from(c.type),mass,box:{L:c.box,wall:'wrap'},dt:c.dt_fs/K.fs_per_tu,T:0,io:'native',seed:1});
        const pm=c.species.map((s,i)=>[pot.mass[i],c.mass[i]]);
        const cs=c.name+' ('+n+' atoms, '+c.steps+' steps of '+c.dt_fs+' fs, about '+c.T+' K)';
        t.worst(cs,'atomic masses the model uses by default (u)',pm,1e-3,{dp:4});
        const relE=c.ff==='ions-opls'?3e-6:c.ff==='eam-fe'?2e-6:1e-9; t.cmp('','potential energy at the start (eV)',sim.epot,c.pe0,Math.max(1e-9,relE*Math.abs(c.pe0)),{dp:7}); t.cmp('','kinetic energy at the start (eV)',sim.ekin,c.ke0,2e-7*c.ke0,{dp:7});
        sim.step(c.steps); const x=sim.positions(), v=sim.velocities(); let dx=0, dv=0, kx=0; for(let i=0;i<n*3;i++){ let d=Math.abs(x[i]-c.x1[i]); const Lb=c.box[i%3]; if(d>Lb/2) d=Math.abs(d-Lb); if(d>dx){ dx=d; kx=i; } dv=Math.max(dv,Math.abs(v[i]/vs-c.v1[i])); }
        const loose=c.ff==='ions-opls'||c.ff==='eam-fe';
        t.diff('','positions after the run, largest difference (A)',x[kx],c.x1[kx],dx,loose?2e-5:1e-6,{dp:7});
        t.diff('','velocities after the run, largest difference (A/ps)',dv,0,dv,loose?0.01:1e-3,{dp:6});
        t.cmp('','total energy after the run (eV)',sim.epot+sim.ekin,c.pe1+c.ke1,Math.max(1e-9,relE*Math.abs(c.pe1))+2e-7*c.ke1+1e-7,{dp:7}); }
      const miss=FF.catalogue.map(c=>c.id).filter(id=>id!=='bmh'&&!seen.has(id)); t.ok('coverage','every published model has a trajectory',miss.length?'missing: '+miss.join(', '):seen.size+' models','all',!miss.length);
      t.note('Two correct integrators started from the same state drift apart only through rounding, which chaos amplifies slowly: after 100 to 200 steps the positions must still agree to a millionth of an angstrom. Ions and iron are held to 2e-5 A because their forces differ from LAMMPS by the stated amounts of table 1 (error-function polynomial; thinned iron table). Kinetic energies differ by 6 parts in 100 million throughout: the app takes its unit conversions from CODATA 2014 (through ASE), LAMMPS metal units carry a slightly older rounded constant.'); } }

  /* 7: energy conservation */
  { const t=A.table('7. Energy conservation with the thermostat off, every model',{reference:'none: the total energy of an isolated system must stay put. Departure per atom in units of kT'}), fsToTu=fs=>fs/K.fs_per_tu;
    const nve=(name,pot,s,T,dtfs,steps,o)=>{ o=o||{}; if(opts.quick) steps=Math.round(steps/3);
      const sim=MD.create(Object.assign({pot,n:s.n,x:s.x,type:o.type||s.type,box:{L:s.L,wall:'wrap'},dt:fsToTu(dtfs),T,io:'native',seed:7},o.cfg||{})); sim.thermalise(2*T); sim.step(o.warm||100);
      const e0=sim.etot, E=[]; for(let k=0;k<steps;k++){ sim.step(1); E.push(sim.etot); } const kT=KB*Math.max(sim.temp,1), m=Math.max(1,Math.floor(steps/10)), mean=a=>a.reduce((p,q)=>p+q,0)/a.length;
      const wander=Math.max(...E.map(e=>Math.abs(e-e0)))/s.n/kT, drift=(mean(E.slice(-m))-mean(E.slice(0,m)))/s.n/kT, cs=name+' ('+s.n+' atoms, '+steps+' steps of '+dtfs+' fs at '+sim.temp.toFixed(0)+' K)';
      t.diff(cs,'largest departure from the starting energy',wander,0,wander,o.lim||2e-3); t.diff('','drift: mean of the last tenth minus mean of the first tenth',drift,0,Math.abs(drift),o.lim||2e-3); };
    const C=(k,a,r,c)=>lattice(k,a,r,c,true);
    { const s=C('fcc',5.27,[4,4,4]); nve('lj-opls Ar',FF.create('lj-opls',{species:['Ar']}),s,60,5,1500); }
    { const s=C('fcc',5.9,[4,4,4]); nve('lj-opls Ne+Ar+Kr+Xe',FF.create('lj-opls',{species:['Ne','Ar','Kr','Xe']}),s,120,4,1500,{type:s.type.map((_,i)=>i%4)}); }
    { const s=C('fcc',5.3,[4,4,4]); nve('lj-opls Ar, shifted-force cutoff',FF.create('lj-opls',{species:['Ar'],trunc:'shift'}),s,60,5,1000); }
    { const s=C('rocksalt',6.0,[4,4,4]); nve('ions-opls NaCl, cutoff 9 A',FF.create('ions-opls',{species:['Na','Cl'],rc:9,alpha:0.25}),s,300,2,600); }
    { const s=C('rocksalt',6.0,[5,5,5]); nve('ions-opls NaCl, default cutoff',FF.create('ions-opls',{species:['Na','Cl']}),s,300,2,200); }
    { const s=C('rocksalt',6.8,[4,4,4]); nve('ions-opls Li Na K F Cl',FF.create('ions-opls',{species:['Li','Na','K','F','Cl'],rc:9,alpha:0.25}),s,300,1,500,{type:s.type.map((q,i)=>q===0?(i%3):3+(i%2))}); }
    { const s=C('diamond',5.431,[3,3,3]); nve('sw-si',FF.create('sw-si'),s,800,1,2000); }
    { const s=C('diamond',6.2,[3,3,3]); nve('sw-mw water',FF.create('sw-mw'),s,250,5,2000); }
    { const s=C('diamond',3.566,[4,4,4]); nve('tersoff-sic diamond',FF.create('tersoff-sic',{species:['C']}),s,1000,0.5,2000); }
    { const s=C('zincblende',4.321,[3,3,3]); nve('tersoff-sic SiC',FF.create('tersoff-sic',{species:['Si','C']}),s,1000,0.25,4000); }
    { const s=C('graphene',1.4605,[4,6,1],30); nve('tersoff-sic graphene',FF.create('tersoff-sic',{species:['C']}),s,600,0.25,4000); }
    { const s=C('diamond',5.431,[3,3,3]); nve('tersoff-si-1988',FF.create('tersoff-si-1988'),s,800,1,2000); }
    { const s=C('diamond',5.657,[3,3,3]); nve('tersoff-ge',FF.create('tersoff-ge'),s,600,1,2000); }
    { const s=C('fcc',3.615,[4,4,4]); nve('eam-fbd Cu',FF.create('eam-fbd',{species:['Cu']}),s,600,2,1500); }
    { const s=C('fcc',3.9,[4,4,4]); nve('eam-fbd six-metal alloy',FF.create('eam-fbd'),s,600,2,1500,{type:s.type.map((_,i)=>(i*7)%6)}); }
    { const s=C('fcc',3.9876,[4,4,4]); nve('eam-al',FF.create('eam-al'),s,500,2,1500); }
    { const s=C('bcc',2.8553,[5,5,5]); nve('eam-fe',FF.create('eam-fe'),s,600,2,1500); }
    t.note('Limit 0.002 kT per atom for both the largest excursion and the drift. Time steps are the ones the page uses for each model.'+(opts.quick?' QUICK RUN: one third of the steps.':''));
    /* 8 thermostat, units, ordering */
    const t8=A.table('8. Thermostat, units and atom reordering',{reference:'none: target temperature; the same run in two unit systems; the same run with and without internal reordering'});
    { const s=C('fcc',5.27,[4,4,4]), sim=MD.create({pot:FF.create('lj-opls',{species:['Ar']}),n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:'wrap'},dt:fsToTu(5),T:40,thermo:true,io:'native',seed:11});
      sim.step(600); let T=0; for(let k=0;k<1500;k++){ sim.step(1); T+=sim.temp; } t8.cmp('Langevin thermostat, argon','mean temperature over 1,500 steps, target 40 K',T/1500,40,2,{dp:2});
      sim.set({T:15}); sim.step(600); T=0; for(let k=0;k<1000;k++){ sim.step(1); T+=sim.temp; } t8.cmp('','after the target is changed to 15 K',T/1000,15,1,{dp:2}); }
    { const s=C('fcc',5.27,[6,6,6]), Rg=MD.rng(4), perm=[...Array(s.n).keys()]; for(let i=s.n-1;i>0;i--){ const j=Math.floor(Rg.u()*(i+1)), q=perm[i]; perm[i]=perm[j]; perm[j]=q; }
      const x=new Float64Array(s.n*3); perm.forEach((p,i)=>{ x[i*3]=s.x[p*3]; x[i*3+1]=s.x[p*3+1]; x[i*3+2]=s.x[p*3+2]; });
      const mk=sort=>{ const sim=MD.create({pot:FF.create('lj-opls',{species:['Ar']}),n:s.n,x,type:s.type,box:{L:s.L,wall:'wrap'},dt:fsToTu(5),T:60,io:'native',seed:21,sort,sortFrom:10,skin:0.4}); sim.thermalise(120); sim.step(60); return sim; };
      const a=mk(false), b=mk(true), pa=a.positions(), pb=b.positions(); let d=0; for(let i=0;i<pa.length;i++){ let q=Math.abs(pa[i]-pb[i]); if(q>s.L[0]/2) q=Math.abs(q-s.L[0]); d=Math.max(d,q); }
      t8.diff('atoms reordered in memory against not reordered','largest position difference after 60 steps (A), '+b.rebuilds+' neighbour-list rebuilds',d,0,d,1e-8); t8.cmp('','total energy (eV)',b.etot,a.etot,1e-8,{dp:8}); }
    { const s=C('fcc',3.615,[4,4,4]), pot=FF.create('eam-fbd',{species:['Cu']}), B=K.bohr_A, mAu=new Float64Array(s.n).fill(63.55*K.amu_me);
      const nat=MD.create({pot,n:s.n,x:s.x,type:s.type,box:{L:s.L,wall:'wrap'},dt:fsToTu(2),T:300,io:'native',seed:5}); nat.thermalise(300); const v=nat.velocities();
      const tAu=K.bohr_A*Math.sqrt(1/K.amu_me/K.hartree_eV), au=MD.create({pot,n:s.n,x:s.x.map(q=>q/B),v:v.map(q=>q/B*tAu),mass:mAu,type:s.type,box:{L:s.L.map(q=>q/B),wall:'wrap'},dt:fsToTu(2)/tAu,T:300,seed:5});
      nat.step(50); au.step(50); t8.cmp('copper run in atomic units (as the page calls it) against eV and angstrom','total energy after 50 steps (eV)',au.etot*K.hartree_eV,nat.etot,1e-9*Math.abs(nat.etot),{dp:7}); t8.cmp('','elapsed time (fs)',au.fs,nat.fs,1e-9*nat.fs,{dp:6}); } }
};
