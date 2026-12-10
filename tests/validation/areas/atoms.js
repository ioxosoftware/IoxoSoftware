// Atoms: the radial Kohn-Sham solver (solver.js) in each of its treatments.
//   paired non-relativistic (LDA)   spin-polarised (LSDA)   scalar-relativistic   both
const path=require('path'), fs=require('fs'), L=require('../lib.js');
const HA=27.211386, PURE={latter:false,lda:true};
exports.title='Atoms: radial Kohn-Sham solver in every treatment';
exports.references=['tests/atomphys-ref-pyscf.json (PySCF, libxc)','tests/atomphys-ref-gpaw.json (GPAW all-electron atom)','tests/atomphys-ref-scipy.json (SciPy DOP853)','tests/atomphys-baseline.json (the solver at commit 8f413ef)','src/data.js (measured first ionisation energies the page ships)'];
exports.run=function(A,opts){
  const S=require(path.join(L.ROOT,'solver.js'))(), cf=S.groundConfig;
  const PY=L.loadJSON('tests','atomphys-ref-pyscf.json'), GP=L.loadJSON('tests','atomphys-ref-gpaw.json'), SC=L.loadJSON('tests','atomphys-ref-scipy.json'), BASE=L.loadJSON('tests','atomphys-baseline.json');
  const label=(Z,q)=>L.SYM[Z-1]+(q>0?(q>1?q:'')+'+':q<0?'-':'');
  const orbPairs=(res,ref,spin)=>{ const p=[]; let miss=0; for(const o of ref){ if(!(o.occ>0)) continue; const m=res.orbs.find(x=>!x.virtual&&x.n===o.n&&x.l===o.l&&(spin?x.s===o.s:true)); if(!m){ miss++; continue; } p.push([m.E,o.E]); } return {p,miss}; };

  /* 1 */
  { const t=A.table('1. Exchange-correlation functionals, point by point (hartree)',{reference:'libxc through '+L.versions(PY,['pyscf'])+' (lda_x, lda_c_vwn, lda_c_pw); 50 densities, rs 0.01 to 200, polarisation 0 to 1'});
    for(const key of ['vwn','pw92']){ const pe=[],pv=[]; let w=0;
      for(const p of PY.xc_points){ const n=3/(4*Math.PI*Math.pow(p.rs,3)), nu=n*(1+p.zeta)/2, nd=n*(1-p.zeta)/2, g=S.xcPoint(nu,nd,key), got=[g.exc,g.vUp,g.vDown], ref=[0,1,2].map(k=>p.x[k]+p[key][k]);
        pe.push([got[0],ref[0]]); pv.push([got[1],ref[1]]); if(p.zeta!==1) pv.push([got[2],ref[2]]);       // the potential of an empty spin channel is not defined
        for(let k=0;k<3;k++){ if(p.zeta===1&&k===2) continue; w=Math.max(w,Math.abs(got[k]-ref[k])/(1+Math.abs(ref[k]))); } }
      const lim=key==='vwn'?2e-7:2e-6;
      t.worst('exchange + '+(key==='vwn'?'VWN5':'PW92'),'energy per electron',pe,lim*(1+Math.max(...pe.map(x=>Math.abs(x[1])))));
      t.worst('','potential, spin up and spin down',pv,lim*(1+Math.max(...pv.map(x=>Math.abs(x[1])))));
      t.diff('','largest |difference| / (1 + |reference|), all three',w,0,w,lim); }
    t.note('PW92 limit is ten times wider: the published PW92 parameters are rounded to fewer digits than libxc keeps.'); }

  /* 2 */
  { const t=A.table('2. One-electron ions against closed formulas (hartree)',{reference:'-Z^2/2n^2 (Schroedinger) and the Dirac energy of an s level with a point nucleus; no reference code needed'}); const c=S.C;
    for(const Z of [1,2,10,29,47,79,92,100,118]){
      const dirac=n=>{ const g=Math.sqrt(1-Z*Z/(c*c)); return c*c*(1/Math.sqrt(1+Math.pow(Z/c/(n-1+g),2))-1); };
      const nr=S.solve(Z,[{n:1,l:0,occ:1}],[{n:2,l:0},{n:2,l:1},{n:3,l:2}],{accurate:true}), sr=S.solve(Z,[{n:1,l:0,occ:1}],[{n:2,l:0}],{rel:true}), E=(r,n,l)=>r.orbs.find(o=>o.n===n&&o.l===l).E;
      t.worst('Z = '+Z+' ('+L.SYM[Z-1]+')','non-relativistic 1s 2s 2p 3d',[[1,0],[2,0],[2,1],[3,2]].map(([n,l])=>[E(nr,n,l),-Z*Z/(2*n*n)]),2e-9*Z*Z);
      t.cmp('','scalar-relativistic 1s against Dirac',E(sr,1,0),dirac(1),2e-8*Z*Z); t.cmp('','scalar-relativistic 2s against Dirac',E(sr,2,0),dirac(2),2e-8*Z*Z); }
    t.note('An s level has no spin-orbit splitting, so the scalar-relativistic equation must reproduce the Dirac value. Tolerances scale with Z^2.'); }

  /* 3 */
  { const t=A.table('3. Treatment options off: the original solver, bit for bit',{reference:'solver.js at commit '+BASE.from+' ('+(BASE.generator||'tools/atomphys-baseline.js')+')'});
    const fp=(Z,q,opt)=>{ const r=S.solve(Z,cf(Z,q),[{n:7,l:0},{n:5,l:3}],opt); let sum=0; for(const o of r.orbs) for(let k=0;k<o.P.length;k++) sum+=o.P[k]*(k+1); return [r.Etot,r.iters,r.converged?1:0,sum].concat(r.orbs.map(o=>o.E),r.orbs.map(o=>o.rmean)); };
    const keys=Object.keys(BASE.cases).filter((k,i)=>!opts.quick||i%7===0), bad=[]; let nn=0;
    for(const k of keys){ const [Z,q,kind]=k.split('_'), got=fp(+Z,+q,kind==='pure'?PURE:undefined), ref=BASE.cases[k]; nn+=ref.length; if(got.length!==ref.length||got.some((v,i)=>!(v===ref[i]||(Number.isNaN(v)&&ref[i]===null)))) bad.push(k); }
    t.ok(keys.length+' atoms and ions, Z 1 to 118, charges -1, 0, +1','total energy, iteration count, every orbital energy and radius, checksum of every orbital density ('+nn+' numbers)',bad.length?bad.length+' cases differ: '+bad.slice(0,6).join(' '):'identical','identical',!bad.length,bad.length?'differs':'0','0 (bit for bit)'); }

  /* 4 */
  { const t=A.table('4. Non-relativistic total and orbital energies: paired (LDA) and spin-polarised (LSDA), VWN5 (hartree)',{reference:'PySCF spherically averaged Kohn-Sham atoms in a large uncontracted even-tempered basis, '+L.versions(PY,['pyscf'])});
    for(const a of Object.values(PY.atoms)){ const r=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({accurate:true,spin:a.spin},PURE)), o=orbPairs(r,a.orbs,a.spin), c=label(a.Z,a.q)+' '+(a.spin?'LSDA':'LDA');
      if(!(r.ok&&r.converged)){ t.ok(c,'converged','no','yes',false); continue; }
      t.cmp(c,'total energy',r.Etot,a.Etot,5e-6+5e-9*Math.abs(a.Etot));
      if(o.miss) t.ok('','every occupied level found',o.miss+' missing','all',false); t.worst('','occupied orbital energies',o.p,5e-6+1e-8*Math.abs(a.Etot)); }
    t.note('Tolerance 5e-6 Ha + 5e-9 |E| (orbitals: 5e-6 + 1e-8 |E total|). A finite basis is variational, so PySCF lies slightly above the solver and the gap grows with Z; the relative term allows for that basis-set error of the reference, not for an error of the solver.'); }

  /* 5 */
  { const t=A.table('5. Scalar-relativistic and non-relativistic energies with PW92 correlation, paired and spin-polarised (hartree)',{reference:'GPAW all-electron atom (gpaw.atom.aeatom), '+L.versions(GP,['gpaw'])});
    const TOLA=[2e-6,5e-8], TOLS=[2e-6,2e-5], TOLO=[5e-6,2e-8]; let loose=0;
    for(const k of Object.keys(GP.atoms).filter(k=>k.endsWith('_sr'))){ const a=GP.atoms[k], b=GP.atoms[k.replace(/_sr$/,'_nr')]; if(!b) continue;
      const o={accurate:true,spin:a.spin,xc:'pw92'}, rs=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({rel:true},o,PURE)), rn=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({},o,PURE));
      const K=Math.min(a.inner_grid_factor,b.inner_grid_factor), f=400/K, c=label(a.Z,a.q)+' '+(a.spin?'LSDA':'LDA')+(f>1?' *'+Math.round(f):''); if(f>1) loose++;
      if(!(rs.ok&&rs.converged&&rn.ok&&rn.converged)){ t.ok(c,'converged','no','yes',false); continue; }
      t.cmp(c,'total energy, scalar-relativistic',rs.Etot,a.Etot,f*(TOLA[0]+TOLA[1]*Math.abs(a.Etot)));
      t.cmp('','total energy, non-relativistic',rn.Etot,b.Etot,f*(TOLA[0]+TOLA[1]*Math.abs(b.Etot)));
      t.cmp('','relativistic shift of the total energy',rs.Etot-rn.Etot,a.Etot-b.Etot,TOLS[0]+TOLS[1]*Math.abs(a.Etot-b.Etot));
      t.worst('','scalar-relativistic orbital energies',orbPairs(rs,a.orbs,a.spin).p,f*(TOLO[0]+TOLO[1]*Math.abs(a.Etot))); }
    t.note('Closed-shell atoms appear once: with every shell full the spin-polarised calculation is the same calculation.');
    t.note('Rows marked *N ('+loose+' of them): GPAW converged only with an inner radial grid N times coarser than its finest, and its own error grows with it (its deepest levels come out about 1e-5 of their value too high on its default grid). The tolerance on absolute energies is widened N times for those rows. That is a limit of the reference, stated here so nobody reads it as agreement to 2e-6 Ha for heavy atoms. GPAW error largely cancels in the relativistic shift, whose tolerance (2e-6 Ha + 2e-5 of the shift) is the same for every row. Table 6 checks the heavy-atom levels without this handicap.'); }

  /* 6 */
  { const t=A.table('6. Every scalar-relativistic level of Ne, Xe, Au, U and Og in a fixed potential (hartree)',{reference:'independent solution of the second-order Koelling-Harmon equation with SciPy DOP853, '+L.versions(SC,['scipy'])+'; same potential (stored in the file), same speed of light'});
    for(const a of SC.atoms){ const V=Float64Array.from(a.V), P=[]; let w=0;
      for(const lv of a.levels){ const e=S.levelIn(a.Z,V,lv.n,lv.l,{rel:true,c:SC.c}); P.push([e,lv.E]); w=Math.max(w,Math.abs(e-lv.E)/(1e-7+1e-8*Math.abs(lv.E))); }
      t.worst(L.SYM[a.Z-1],'levels 1s to '+a.levels[a.levels.length-1].n+'spdf'[a.levels[a.levels.length-1].l]+', absolute',P,1e-7+1e-8*Math.max(...P.map(x=>Math.abs(x[1]))));
      t.diff('','largest |difference| / (1e-7 Ha + 1e-8 |E|)',w,0,w,1); } }

  /* 13: the orbital energies the page shows come from potentials with the Latter tail correction, which PySCF and GPAW do not have */
  if(SC.tail){ const t=A.table('13. Levels in the tail-corrected potentials of the treatment the page opens with (spin-polarised, scalar-relativistic, Latter tail; hartree)',{reference:'the same independent SciPy DOP853 solution, '+L.versions(SC,['scipy'])+'; spin-up and spin-down potentials stored in the file'});
    const seen={};
    for(const a of SC.tail){ const V=Float64Array.from(a.V), P=[]; let w=0;
      if(!seen[a.Z]) seen[a.Z]=S.solve(a.Z,cf(a.Z,0),[],{spin:true,rel:true,keepV:true}); const now=seen[a.Z].V[a.spin==='down'?1:0]; let dv=0; for(let i=0;i<V.length;i++) dv=Math.max(dv,Math.abs(V[i]-now[i])/(1+Math.abs(V[i])));
      t.diff(L.SYM[a.Z-1]+', spin-'+a.spin,'the stored potential is the one the solver gives now: largest relative difference',dv,0,dv,1e-9);
      for(const lv of a.levels){ const e=S.levelIn(a.Z,V,lv.n,lv.l,{rel:true,c:SC.c}); P.push([e,lv.E]); w=Math.max(w,Math.abs(e-lv.E)/(1e-7+1e-8*Math.abs(lv.E))); }
      t.worst('','occupied levels 1s to '+a.levels[a.levels.length-1].n+'spdf'[a.levels[a.levels.length-1].l]+', absolute',P,1e-7+1e-8*Math.max(...P.map(x=>Math.abs(x[1]))));
      t.diff('','largest |difference| / (1e-7 Ha + 1e-8 |E|)',w,0,w,1); }
    for(const Z of Object.keys(seen).map(Number)){ const off=S.solve(Z,cf(Z,0),[],{spin:true,rel:true,latter:false}), top=r=>Math.max(...r.orbs.filter(o=>!o.virtual&&o.occ>0).map(o=>o.E));
      t.info(L.SYM[Z-1],'what the tail correction does: highest occupied level with it against without it (eV)',top(seen[Z])*HA,top(off)*HA,Math.abs(top(seen[Z])-top(off))*HA,{dp:2}); }
    t.note('The tail correction (R. Latter, Phys. Rev. 99, 510 (1955)) replaces the potential far from the atom by -(q+1)/r. Every atom on the page is solved with it; the reference comparisons of tables 4, 5, 7 and 8 are made with it switched off (the plain functional), because PySCF and GPAW have no such correction. This table checks the levels the page shows in the same tail-corrected potentials; it does not check the self-consistency of those potentials against another code.');
    t.note('The ionisation energy on the page\'s tile is not an orbital energy: it is a difference of two total energies with the plain functional (table 12).'); }

  /* 14: with both treatment switches off the page runs the original integrator; how far is it from the newer one? */
  { const t=A.table('14. The original integrator (both treatment switches off) against the newer one, same model with the tail correction (hartree)',{reference:'solver.js with accurate:true, the integrator that tables 4 and 5 validate against PySCF and GPAW'});
    for(const Z of opts.quick?[10,18]:[10,18,36,54]){ const a=S.solve(Z,cf(Z,0),[]), b=S.solve(Z,cf(Z,0),[],{accurate:true}); let w=0; for(const o of a.orbs){ if(o.virtual) continue; const m=b.orbs.find(x=>!x.virtual&&x.n===o.n&&x.l===o.l); if(m) w=Math.max(w,Math.abs(o.E-m.E)); }
      t.diff(L.SYM[Z-1],'total energy: original integrator against newer one',a.Etot,b.Etot,Math.abs(a.Etot-b.Etot),5e-6*Math.abs(b.Etot));
      t.diff('','largest difference in an occupied orbital energy',w,0,w,1.5e-3); }
    t.note('Table 3 shows that the paired, non-relativistic treatment still returns the numbers of the original solver bit for bit. That is a regression check, not a validation: the original integrator is coarser than the one compared with PySCF and GPAW. This table gives its numerical error: up to 0.02 hartree in the total energy of xenon (3 parts in a million) and up to 0.001 hartree (0.02 eV) in an orbital energy.'); }

  /* 7 */
  { const t=A.table('7. What "scalar-relativistic" leaves out: shifts against the four-component equation (hartree)',{reference:'PySCF four-component Dirac-Kohn-Sham in an uncontracted cc-pVTZ basis, '+L.versions(PY,['pyscf'])});
    for(const [sym,d] of Object.entries(PY.dirac)){ if(!d.converged){ t.info(sym,'reference did not converge','-',null,null); continue; } const Z=d.Z, a=S.solve(Z,cf(Z,0),[],Object.assign({accurate:true},PURE)), b=S.solve(Z,cf(Z,0),[],Object.assign({rel:true},PURE));
      const sh=b.Etot-a.Etot, shD=d.Etot_dirac-d.Etot_nr, s1=b.orbs[0].E-a.orbs[0].E, l1=d.levels.find(x=>x.n===1), s1D=l1.E_dirac_javerage-l1.E_nr;
      t.cmp(sym,'relativistic shift of the total energy',sh,shD,0.03*Math.abs(shD)); t.cmp('','relativistic shift of the 1s level',s1,s1D,5e-6+0.05*Math.abs(s1D));
      const x=PY.x2c&&PY.x2c[sym+'_0_lda_x2c'], nr=PY.atoms[sym+'_0_lda_nr']; if(x&&nr) t.info('','for comparison: spin-free one-electron X2C shift (PySCF)',sh,x.Etot-nr.Etot,Math.abs(sh-(x.Etot-nr.Etot))); }
    t.note('Only He and Ne: PySCF four-component calculations did not converge for Be or Ar in this basis. The small basis limits the reference to about one per cent, hence the 3% tolerance. X2C is a different, cruder approximation and is shown, not used as a reference.'); }

  /* 8 */
  { const t=A.table('8. Negative ions (eV)',{reference:'PySCF with aug-cc-pV5Z, '+L.versions(PY,['pyscf'])});
    const Fm=S.solve(9,cf(9,-1),[],PURE); t.ok('F-','plain LDA does not bind the tenth electron: reported as unbound, not returned as a solution','ok='+Fm.ok+', unbound='+Fm.unbound,'ok=false, unbound=true',Fm.unbound===true&&!Fm.ok);
    for(const [k,a] of Object.entries(PY.anions)){ if(a.q!==-1||!k.endsWith('_aug5z')) continue; const a0=PY.anions[k.replace('_-1_','_0_')]; if(!a0) continue;
      const ion=S.solve(a.Z,cf(a.Z,-1),[],{accurate:true,spin:a.spin}), at=S.solve(a.Z,cf(a.Z,0),[],Object.assign({accurate:true,spin:a.spin},PURE)), c=label(a.Z,-1)+' '+(a.spin?'LSDA':'LDA');
      if(!(ion.ok&&ion.converged)){ t.info(c,'not bound even with the Latter tail in this treatment','-',(a0.Etot-a.Etot)*HA,null); continue; }
      t.cmp(c,'electron affinity E(atom) - E(ion), ion held by the Latter tail',(at.Etot-ion.Etot)*HA,(a0.Etot-a.Etot)*HA,0.25,{dp:3}); }
    const fb=['augtz','aug5z','et','etdiffuse'].map(x=>PY.anions['F_-1_lda_'+x]).filter(Boolean); if(fb.length>1){ const e=fb.map(x=>x.Etot*HA); t.info('F-','spread of the reference itself over four basis sets (total energy)',Math.max(...e)-Math.min(...e),null,null,{dp:3}); }
    const Cl=S.solve(17,cf(17,-1),[],PURE), Br=S.solve(35,cf(35,-1),[],PURE); t.ok('Cl-, Br-','hold their electron in the plain functional and are solved',(Cl.ok&&Cl.converged)+', '+(Br.ok&&Br.converged),'true, true',!!(Cl.ok&&Cl.converged&&Br.ok&&Br.converged));
    t.note('In plain LDA the extra electron of most negative ions is not bound at all. A basis-set code holds it with its basis, the solver with the Latter tail; neither is "the" LDA answer, so the tolerance is a loose 0.25 eV and the row above shows how far the reference moves with its own basis.'); }

  /* 9 */
  if(!opts.quick){ const t=A.table('9. Convergence of every element and ion in every treatment',{reference:'none: each run must converge, or report a negative ion as unbound'});
    const modes=[['non-relativistic',{accurate:true}],['spin-polarised',{spin:true}],['scalar-relativistic',{rel:true}],['spin-polarised + scalar-relativistic',{spin:true,rel:true}]];
    for(const [name,m] of modes){ let n=0,unb=0; const fails=[];
      for(let Z=1;Z<=118;Z++) for(const q of [-1,0,1]){ if(Z-q<1) continue; for(const pure of [0,1]){ let r; try{ r=S.solve(Z,cf(Z,q),[],Object.assign({},m,pure?PURE:{})); }catch(e){ r={ok:false}; }
        n++; if(r.unbound&&q<0){ unb++; continue; } if(!r.ok||!r.converged||!isFinite(r.Etot)||r.unbound) fails.push(label(Z,q)+(pure?' plain':' Latter')); } }
      t.ok(name,n+' runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail',fails.length?fails.length+' failed: '+fails.slice(0,8).join(', '):'all converged ('+unb+' negative ions reported unbound)','all converge',!fails.length,String(fails.length),'0 failures'); } }
  else A.note('QUICK RUN: table 9 (convergence of all 118 elements in four treatments) and the ionisation-energy statistics over every element were skipped.');

  /* 10 */
  if(!opts.quick){ const T=require(path.join(L.ROOT,'tools','atomphys-table.js'));
    const t=A.table('10. First ionisation energy against measurement: accuracy statistics, not pass/fail (eV)',{reference:'the measured first ionisation energies the page ships (src/data.js, column 3)'});
    const names={lda:'paired, non-relativistic (LDA)',lsda:'spin-polarised (LSDA)',sr:'scalar-relativistic','sr+lsda':'spin-polarised + scalar-relativistic'}, rows=[], every=[];
    for(let Z=1;Z<=118;Z++){ const r=T.row(Z); every.push(r); if(r.measured!=null) rows.push(r); }
    // the statistics use the numbers the page shows: the columns stored in src/data.js (table 12 checks that they are what the solver gives)
    const dat=fs.readFileSync(path.join(L.ROOT,'src','data.js'),'utf8'), ELD=new Function(dat.slice(dat.indexOf('const ELD='),dat.indexOf('];',dat.indexOf('const ELD='))+2)+' return ELD;')(), ELM=JSON.parse(dat.match(/^const ELM=(.*);\s*$/m)[1]);
    const shown=(k,Z)=>k==='lda'?ELD[Z-1][8]:ELM[{lsda:'s',sr:'r','sr+lsda':'sr'}[k]].ie[Z-1];
    const blocks=[['all',r=>true],['Z 1-18',r=>r.Z<=18],['Z 19-54',r=>r.Z>18&&r.Z<=54],['Z 55-86',r=>r.Z>54&&r.Z<=86],['Z 87+',r=>r.Z>86]];
    for(const k of Object.keys(names)){ const e=rows.filter(r=>shown(k,r.Z)!=null).map(r=>({r,d:shown(k,r.Z)-r.measured})); const abs=e.map(x=>Math.abs(x.d)).sort((a,b)=>a-b), worst=e.reduce((b,x)=>Math.abs(x.d)>Math.abs(b.d)?x:b,e[0]);
      t.info(names[k],'mean |computed - measured| over '+e.length+' elements',abs.reduce((a,b)=>a+b,0)/abs.length,null,null,{dp:3});
      t.info('','median |error|',abs[abs.length>>1],null,null,{dp:3}); t.info('','root mean square error',Math.sqrt(e.reduce((s,x)=>s+x.d*x.d,0)/e.length),null,null,{dp:3}); t.info('','mean signed error (computed - measured)',e.reduce((s,x)=>s+x.d,0)/e.length,null,null,{dp:3});
      t.info('','largest error: '+worst.r.sym,shown(k,worst.r.Z),worst.r.measured,Math.abs(worst.d),{dp:2});
      t.info('','mean |error| by rows of the table: '+blocks.slice(1).map(b=>b[0]).join(' / '),blocks.slice(1).map(b=>{ const s=e.filter(x=>b[1](x.r)); return s.length?(s.reduce((q,x)=>q+Math.abs(x.d),0)/s.length).toFixed(2):'-'; }).join(' / '),null,null); }
    for(const Z of [1,2,7,8,26,29,79,80,82,92]){ const r=rows.find(x=>x.Z===Z); if(r) t.info(r.sym,'LDA / LSDA / relativistic / both',['lda','lsda','sr','sr+lsda'].map(k=>shown(k,r.Z)==null?'-':shown(k,r.Z).toFixed(2)).join(' / '),r.measured,null,{dp:2}); }
    t.note('The values are the ones the page shows for each treatment (stored in src/data.js). They are E(ion) - E(atom) from two self-consistent total energies with the plain functional; hydrogen, with one electron, is solved exactly. These are errors of the model (the local density approximation for a spherical atom), not of the numerics, which tables 1 to 6 bound at a millionth of this size. Relativity alone makes the average worse; the two options together give the smallest mean error.');
    { const t3=A.table('11. Trends the treatments must reproduce',{reference:'the measured ionisation energies shipped in src/data.js; the direction of each effect is textbook physics'});
      const g=Z=>rows.find(x=>x.Z===Z), au=g(79), hg=g(80), N=g(7), O=g(8), mae=k=>{ const e=rows.filter(r=>shown(k,r.Z)!=null); return e.reduce((s,r)=>s+Math.abs(shown(k,r.Z)-r.measured),0)/e.length; };
      for(const [r,nm] of [[au,'gold'],[hg,'mercury']]){ t3.ok(nm,'relativity contracts the 6s shell by more than 10% (mean radius, A)',r.lda.r.toFixed(3)+' -> '+r.sr.r.toFixed(3)+' ('+((r.sr.r/r.lda.r-1)*100).toFixed(1)+'%)','shrinks by > 10%',r.sr.r<0.9*r.lda.r,((1-r.sr.r/r.lda.r)*100).toFixed(1)+'%','> 10%');
        t3.ok('','and brings the ionisation energy closer to the measured '+r.measured+' eV',r.lda.ie.toFixed(2)+' -> '+r['sr+lsda'].ie.toFixed(2),String(r.measured),Math.abs(r['sr+lsda'].ie-r.measured)<Math.abs(r.lda.ie-r.measured),Math.abs(r['sr+lsda'].ie-r.measured).toFixed(2),'< '+Math.abs(r.lda.ie-r.measured).toFixed(2)); }
      t3.ok('nitrogen and oxygen','spin polarisation restores IE(N) > IE(O), which the paired treatment gets backwards (eV)','paired '+N.lda.ie.toFixed(2)+' / '+O.lda.ie.toFixed(2)+', spin '+N.lsda.ie.toFixed(2)+' / '+O.lsda.ie.toFixed(2),N.measured+' / '+O.measured,N.lsda.ie>O.lsda.ie&&N.lda.ie<O.lda.ie,'-','order');
      t3.ok('all elements','both options together give the smallest mean error (eV): paired / spin / relativistic / both',['lda','lsda','sr','sr+lsda'].map(k=>mae(k).toFixed(3)).join(' / '),'both is smallest',mae('sr+lsda')<=Math.min(mae('lda'),mae('lsda'),mae('sr')),'-','smallest'); }
    // the numbers the page itself shows are stored in src/data.js: they must be what the solver gives today
    { const t2=A.table('12. The ionisation energies stored in the page for each treatment equal what the solver computes now (eV)',{reference:'recomputed here with solver.js; stored values are rounded to 0.01 eV'});
      for(const k of Object.keys(names)){ const all=[];
        for(let Z=2;Z<=118;Z++){ let ie=every[Z-1][k].ie;
          if(k==='lda'){ const a=S.solve(Z,cf(Z,0),[],PURE), b=T.lowest(Z,PURE); ie=a.ok&&b.ok?(b.Etot-a.Etot)*HA:null; }      // the paired column was stored from the original integrator, to the lowest +1 ion
          if(ie!=null&&shown(k,Z)!=null) all.push([shown(k,Z),ie]); }
        t2.worst(names[k],'stored value against recomputation, Z 2 to 118'+(k==='lda'?' (original integrator, as stored)':''),all,0.006,{dp:4}); }
      { const all=[]; for(let Z=2;Z<=118;Z++){ const a=S.solve(Z,cf(Z,0),[],PURE), b=S.solve(Z,cf(Z,1),[],PURE); if(!(a.ok&&b.ok)) continue;      // the same two configurations (atom and groundConfig cation) in both integrators
          const ACC=Object.assign({accurate:true},PURE), a2=S.solve(Z,cf(Z,0),[],ACC), b2=S.solve(Z,cf(Z,1),[],ACC); if(a2.ok&&b2.ok) all.push([(b.Etot-a.Etot)*HA,(b2.Etot-a2.Etot)*HA]); }
        t2.worst('paired: the two integrators of the solver against each other','ionisation energy from the original integrator against the newer one, Z 2 to 118',all,0.002,{dp:4}); }
      const one=S.solve(1,[{n:1,l:0,occ:1}],[],{accurate:true}), oneR=S.solve(1,[{n:1,l:0,occ:1}],[],{rel:true});
      t2.worst('hydrogen','stored value (all four treatments) against the one-electron level solved without a functional',[[shown('lda',1),-one.orbs[0].E*HA],[shown('lsda',1),-one.orbs[0].E*HA],[shown('sr',1),-oneR.orbs[0].E*HA],[shown('sr+lsda',1),-oneR.orbs[0].E*HA]],0.006,{dp:4});
      t2.note('Limit 0.006 eV: half a unit of the last stored digit, plus 0.001 for the rounding of the hartree-to-eV factor.'); } }
};
