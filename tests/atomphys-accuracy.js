// Run with: node tests/atomphys-accuracy.js            (about three minutes)
//           node tests/atomphys-accuracy.js --quick    (skips the sweep over all elements; under a minute)
//           node tests/atomphys-accuracy.js --full     (sweep also covers charges +2 and +3)
// Accuracy checks for the heavy-atom options of the radial solver (solver.js): spin polarisation (LSDA) and the
// scalar-relativistic equation. Every reference number comes from a file made by a reference code here:
//   tests/atomphys-ref-pyscf.json   PySCF + libxc           (tools/atomphys-ref-pyscf.py)
//   tests/atomphys-ref-gpaw.json    GPAW all-electron atom  (tools/atomphys-ref-gpaw.py)
//   tests/atomphys-baseline.json    the solver before these options existed (tools/atomphys-baseline.js)
// or from a closed formula (hydrogen-like levels of the Schroedinger and Dirac equations).
// Exits non-zero if any check fails.
const path=require('path'), fs=require('fs');
const S=require(path.join(__dirname,'..','solver.js'))(), cf=S.groundConfig;
const load=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'));
const PY=load('atomphys-ref-pyscf.json'), GP=load('atomphys-ref-gpaw.json'), BASE=load('atomphys-baseline.json');
const QUICK=process.argv.includes('--quick'), FULL=process.argv.includes('--full');
const SYM="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
const HA=27.211386, A0=0.529177, PURE={latter:false,lda:true};
// limits for the comparison with GPAW: [absolute hartree, relative], for GPAW's finest inner grid (see section 5)
const TOLA=[2e-6,5e-8], TOLS=[2e-6,2e-5], TOLO=[5e-6,2e-8];
const results=[]; let failed=0;
const check=(name,ok,detail)=>{ results.push([ok?'pass':'FAIL',name,detail]); if(!ok) failed++; };
const pad=(s,n)=>String(s).padEnd(n), padl=(s,n)=>String(s).padStart(n), ex=v=>v.toExponential(1);
const label=(Z,q)=>SYM[Z-1]+(q>0?(q>1?q:'')+'+':q<0?'-':'');
const timeit=f=>{ const t=process.hrtime.bigint(); const r=f(); return [r,Number(process.hrtime.bigint()-t)/1e6]; };
// largest difference in occupied orbital energies between a solver result and a reference orbital list
function orbDiff(res,ref,spin){ let dm=0,rel=0,miss=0;
  for(const o of ref){ if(!(o.occ>0)) continue; const m=res.orbs.find(x=>!x.virtual&&x.n===o.n&&x.l===o.l&&(spin?x.s===o.s:true));
    if(!m){ miss++; continue; } const d=Math.abs(m.E-o.E); if(d>dm) dm=d; const rr=d/(5e-6+Math.abs(o.E)); if(rr>rel) rel=rr; }
  return {dm,rel,miss}; }

/* ---------------- 1. the functionals, point by point, against libxc ---------------- */
console.log('--- 1. exchange-correlation functionals against libxc (hartree) ---');
{ const worst={x:0,vwn:0,pw92:0};
  for(const p of PY.xc_points){ const n=3/(4*Math.PI*Math.pow(p.rs,3)), nu=n*(1+p.zeta)/2, nd=n*(1-p.zeta)/2;
    const a=S.xcPoint(nu,nd,'vwn'), b=S.xcPoint(nu,nd,'pw92');
    // libxc gives exchange and correlation separately; the solver returns their sum, so compare the sums
    const cmp=(got,ref,key)=>{ for(let k=0;k<3;k++){ const g=[got.exc,got.vUp,got.vDown][k], r=ref[k]; if(p.zeta===1&&k===2) continue;   // potential of an empty spin channel: not defined
        const d=Math.abs(g-r)/(1+Math.abs(r)); if(d>worst[key]) worst[key]=d; } };
    cmp(a,[p.x[0]+p.vwn[0],p.x[1]+p.vwn[1],p.x[2]+p.vwn[2]],'vwn'); cmp(b,[p.x[0]+p.pw92[0],p.x[1]+p.pw92[1],p.x[2]+p.pw92[2]],'pw92'); }
  console.log('  '+PY.xc_points.length+' points, rs 0.01 to 200, polarisation 0 to 1');
  console.log('  exchange + VWN  : largest difference '+ex(worst.vwn)+'   exchange + PW92 : '+ex(worst.pw92));
  check('functional VWN (energy and both spin potentials) equals libxc',worst.vwn<2e-7,'largest difference '+ex(worst.vwn)+', limit 2e-7');
  check('functional PW92 equals libxc',worst.pw92<2e-6,'largest difference '+ex(worst.pw92)+', limit 2e-6'); }

/* ---------------- 2. one electron: closed formulas ---------------- */
console.log('--- 2. hydrogen-like ions against the exact formulas (hartree) ---');
{ const c=S.C; let wN=0,wR=0; const rows=[];
  for(const Z of [1,2,10,29,47,79,92,100,118]){
    const dirac=(n)=>{ const g=Math.sqrt(1-Z*Z/(c*c)); return c*c*(1/Math.sqrt(1+Math.pow(Z/c/(n-1+g),2))-1); };   // Dirac energy of the ns level (kappa = -1), point nucleus
    const nr=S.solve(Z,[{n:1,l:0,occ:1}],[{n:2,l:0},{n:2,l:1},{n:3,l:2}],{accurate:true}), sr=S.solve(Z,[{n:1,l:0,occ:1}],[{n:2,l:0}],{rel:true});
    const E=(r,n,l)=>r.orbs.find(o=>o.n===n&&o.l===l).E;
    for(const [n,l] of [[1,0],[2,0],[2,1],[3,2]]){ const d=Math.abs(E(nr,n,l)+Z*Z/(2*n*n))/(Z*Z); if(d>wN) wN=d; }
    const d1=Math.abs(E(sr,1,0)-dirac(1))/(Z*Z), d2=Math.abs(E(sr,2,0)-dirac(2))/(Z*Z); wR=Math.max(wR,d1,d2);
    rows.push('  Z='+pad(Z,4)+' 1s scalar-rel. '+padl(E(sr,1,0).toFixed(6),14)+'  Dirac '+padl(dirac(1).toFixed(6),14)+'   2s '+padl(E(sr,2,0).toFixed(6),13)+'  Dirac '+padl(dirac(2).toFixed(6),13)); }
  rows.forEach(r=>console.log(r));
  console.log('  (an s level has no spin-orbit splitting, so the scalar-relativistic equation must give the Dirac value exactly)');
  check('non-relativistic 1s 2s 2p 3d of nine one-electron ions = -Z^2/2n^2',wN<2e-9,'largest error '+ex(wN)+' Z^2, limit 2e-9');
  check('scalar-relativistic 1s and 2s of the same ions = Dirac formula',wR<2e-8,'largest error '+ex(wR)+' Z^2, limit 2e-8'); }

/* ---------------- 3. the default path is unchanged ---------------- */
console.log('--- 3. options off: same numbers as before, bit for bit ---');
{ const fp=(Z,q,opt)=>{ const r=S.solve(Z,cf(Z,q),[{n:7,l:0},{n:5,l:3}],opt); let sum=0; for(const o of r.orbs) for(let k=0;k<o.P.length;k++) sum+=o.P[k]*(k+1);
    return [r.Etot,r.iters,r.converged?1:0,sum].concat(r.orbs.map(o=>o.E),r.orbs.map(o=>o.rmean)); };
  let n=0,bad=[]; const keys=Object.keys(BASE.cases).filter((k,i)=>!QUICK||i%7===0);
  for(const k of keys){ const [Z,q,kind]=k.split('_'); const got=fp(+Z,+q,kind==='pure'?PURE:undefined), ref=BASE.cases[k]; n++;
    if(got.length!==ref.length||got.some((v,i)=>!(v===ref[i]||(Number.isNaN(v)&&ref[i]===null)))) bad.push(k); }
  console.log('  '+n+' atoms and ions (total energy, iteration count, every orbital energy and radius, a checksum of every orbital density)');
  check('default solve() identical to the solver at commit '+BASE.from,bad.length===0,bad.length?('differs for '+bad.slice(0,8).join(' ')):n+' cases, 0 differ'); }

/* ---------------- 4. non-relativistic LDA and LSDA against PySCF ---------------- */
console.log('--- 4. total and orbital energies against PySCF (VWN, large even-tempered basis), hartree ---');
{ console.log('  '+pad('atom',6)+pad('mode',6)+padl('solver',17)+padl('PySCF',17)+padl('difference',12)+padl('orbitals',10));
  let wE=0,wO=0,n=0,miss=0; const els=new Set();
  for(const [k,a] of Object.entries(PY.atoms)){ const r=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({accurate:true,spin:a.spin},PURE)); const od=orbDiff(r,a.orbs,a.spin); n++; els.add(a.Z); miss+=od.miss;
    const d=r.Etot-a.Etot, rel=Math.abs(d)/(5e-6+5e-9*Math.abs(a.Etot)); if(rel>wE) wE=rel; const ro=od.dm/(5e-6+1e-8*Math.abs(a.Etot)); if(ro>wO) wO=ro;
    console.log('  '+pad(label(a.Z,a.q),6)+pad(a.spin?'LSDA':'LDA',6)+padl(r.Etot.toFixed(6),17)+padl(a.Etot.toFixed(6),17)+padl(ex(d),12)+padl(ex(od.dm),10)+(r.ok&&r.converged?'':'  NOT CONVERGED')); }
  console.log('  (PySCF energies lie a little above the solver\'s because a finite basis is variational; the gap grows with Z)');
  check('total energy, '+n+' cases over '+els.size+' elements, within 5e-6 + 5e-9|E| of PySCF',wE<=1&&miss===0,'worst case at '+(wE*100).toFixed(0)+'% of the limit');
  check('occupied orbital energies within 5e-6 + 1e-8|Etot| of PySCF',wO<=1,'worst case at '+(wO*100).toFixed(0)+'% of the limit'); }

/* ---------------- 5. all four modes against GPAW ---------------- */
console.log('--- 5. against GPAW\'s all-electron atom (PW92 correlation in both codes), hartree ---');
{ console.log('  rel. shift = scalar-relativistic minus non-relativistic total energy; orbitals = largest orbital-energy difference in the relativistic run');
  console.log('  '+pad('atom',6)+pad('mode',6)+padl('E solver (rel.)',17)+padl('E GPAW (rel.)',17)+padl('diff',10)+padl('non-rel diff',13)+padl('shift solver',15)+padl('shift GPAW',15)+padl('diff',10)+padl('orbitals',10)+padl('GPAW r1',10));
  let wA=0,wS=0,wO=0,wN=0,n=0; const els=new Set(), heavy=new Set();
  const keys=Object.keys(GP.atoms).filter(k=>k.endsWith('_sr'));
  for(const k of keys){ const a=GP.atoms[k], b=GP.atoms[k.replace(/_sr$/,'_nr')]; if(!b) continue;
    const o={accurate:true,spin:a.spin,xc:'pw92'}; const rs=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({rel:true},o,PURE)), rn=S.solve(a.Z,cf(a.Z,a.q),[],Object.assign({},o,PURE));
    n++; els.add(a.Z); if(a.Z>54) heavy.add(a.Z);
    const dA=rs.Etot-a.Etot, dN=rn.Etot-b.Etot, sh=rs.Etot-rn.Etot, shG=a.Etot-b.Etot, dS=sh-shG, od=orbDiff(rs,a.orbs,a.spin);
    // GPAW's remaining error comes from its first grid point; where it had to fall back to a coarser inner grid the limits are wider
    const K=Math.min(a.inner_grid_factor,b.inner_grid_factor), loose=K<400, f=400/K;
    wA=Math.max(wA,Math.abs(dA)/(f*(TOLA[0]+TOLA[1]*Math.abs(a.Etot)))); wN=Math.max(wN,Math.abs(dN)/(f*(TOLA[0]+TOLA[1]*Math.abs(b.Etot)))); wO=Math.max(wO,od.dm/(f*(TOLO[0]+TOLO[1]*Math.abs(a.Etot))));
    wS=Math.max(wS,Math.abs(dS)/(TOLS[0]+TOLS[1]*Math.abs(shG)));   // GPAW's error largely cancels in the shift: no widening
    console.log('  '+pad(label(a.Z,a.q),6)+pad(a.spin?'LSDA':'LDA',6)+padl(rs.Etot.toFixed(6),17)+padl(a.Etot.toFixed(6),17)+padl(ex(dA),10)+padl(ex(dN),13)+padl(sh.toFixed(6),15)+padl(shG.toFixed(6),15)+padl(ex(dS),10)+padl(ex(od.dm),10)+padl(ex(a.first_grid_point),10)+(loose?' *'+Math.round(f):'')+(rs.ok&&rs.converged&&rn.ok&&rn.converged?'':'  NOT CONVERGED')); }
  console.log('  (closed-shell atoms are listed once: with every shell full the spin-polarised calculation is the same calculation.');
  console.log('   GPAW r1 is its first radial grid point. GPAW\'s own error falls as the square of r1; where it only converged with a coarser');
  console.log('   inner grid the row is marked * with the factor by which the limits on energies are widened: 400 means GPAW\'s default grid,');
  console.log('   which leaves its deepest levels about 1e-5 of their value high. That error largely cancels in the relativistic shift, whose');
  console.log('   limit is the same for every row. Section 5b checks the heavy atoms\' levels to 1e-8 without that handicap.)');
  const lim=(t,u)=>t[0].toExponential(0)+' Ha + '+t[1].toExponential(0)+' '+u;
  check('scalar-relativistic total energy, '+n+' cases over '+els.size+' elements ('+heavy.size+' above Z=54), within '+lim(TOLA,'|E|')+' (times * factor)',wA<=1,'worst case at '+(wA*100).toFixed(0)+'% of the limit');
  check('non-relativistic total energy with PW92, same cases, same limit',wN<=1,'worst case at '+(wN*100).toFixed(0)+'% of the limit');
  check('relativistic shift of the total energy within '+lim(TOLS,'|shift|'),wS<=1,'worst case at '+(wS*100).toFixed(0)+'% of the limit');
  check('scalar-relativistic orbital energies (both spins) within '+lim(TOLO,'|Etot|')+' (times * factor)',wO<=1,'worst case at '+(wO*100).toFixed(0)+'% of the limit'); }

/* ---------------- 5b. the radial equation itself, solved independently ---------------- */
console.log('--- 5b. every level of Ne, Xe, Au, U and Og in a fixed potential against an independent SciPy solution (hartree) ---');
{ const SC=load('atomphys-ref-scipy.json'); let w=0,n=0; const worst={};
  for(const a of SC.atoms){ const V=Float64Array.from(a.V); let wa=0;
    for(const lv of a.levels){ const e=S.levelIn(a.Z,V,lv.n,lv.l,{rel:true,c:SC.c}); const d=Math.abs(e-lv.E); n++; if(!(d<=wa)) wa=d; const rr=d/(1e-7+1e-8*Math.abs(lv.E)); if(!(rr<=w)) w=rr; }
    console.log('  '+pad(SYM[a.Z-1],4)+padl(a.levels.length,3)+' levels (1s '+a.levels[0].E.toFixed(4)+' ... '+a.levels[a.levels.length-1].n+'spdf'[a.levels[a.levels.length-1].l]+' '+a.levels[a.levels.length-1].E.toFixed(6)+')   largest difference '+ex(wa)); }
  console.log('  (SciPy integrates the second-order Koelling-Harmon equation with an adaptive Runge-Kutta method; the solver integrates the');
  console.log('   equivalent pair of first-order equations with its own stepper. Same potential, same speed of light.)');
  check('scalar-relativistic levels of all shells s, p, d, f ('+n+' levels) within 1e-7 Ha + 1e-8|E| of SciPy',w<=1,'worst case at '+(w*100).toFixed(0)+'% of the limit'); }

/* ---------------- 6. what scalar-relativistic leaves out: four-component Dirac-Kohn-Sham ---------------- */
console.log('--- 6. relativistic shifts against the four-component Dirac-Kohn-Sham equation (PySCF), hartree ---');
{ console.log('  '+pad('atom',6)+padl('shift solver',14)+padl('Dirac-KS',14)+padl('ratio',9)+padl('1s solver',13)+padl('1s Dirac-KS',13)+padl('one-electron X2C',18));
  let w=0,w1=0;
  for(const [sym,d] of Object.entries(PY.dirac)){ if(!d.converged) continue; const Z=d.Z, a=S.solve(Z,cf(Z,0),[],Object.assign({accurate:true},PURE)), b=S.solve(Z,cf(Z,0),[],Object.assign({rel:true},PURE));
    const sh=b.Etot-a.Etot, shD=d.Etot_dirac-d.Etot_nr, s1=b.orbs[0].E-a.orbs[0].E, l1=d.levels.find(x=>x.n===1), s1D=l1.E_dirac_javerage-l1.E_nr;
    const x=PY.x2c&&PY.x2c[sym+'_0_lda_x2c'], nr=PY.atoms[sym+'_0_lda_nr'], shX=x&&nr?x.Etot-nr.Etot:NaN;
    w=Math.max(w,Math.abs(sh/shD-1)); w1=Math.max(w1,Math.abs(s1-s1D)/(5e-6+0.05*Math.abs(s1D)));
    console.log('  '+pad(sym,6)+padl(sh.toFixed(6),14)+padl(shD.toFixed(6),14)+padl((sh/shD).toFixed(4),9)+padl(s1.toFixed(6),13)+padl(s1D.toFixed(6),13)+padl(isFinite(shX)?shX.toFixed(6):'-',18)); }
  console.log('  (Dirac-KS shifts are taken in a small uncontracted cc-pVTZ basis, so they are good to about a per cent. The last column is the');
  console.log('   spin-free one-electron X2C Hamiltonian in the large basis: a different, cruder approximation, shown for comparison only.)');
  check('total-energy shift within 3% of four-component Dirac-Kohn-Sham (He, Ne)',w<0.03,'largest deviation '+(w*100).toFixed(2)+'%');
  check('1s level shift within 5e-6 Ha + 5% of four-component Dirac-Kohn-Sham',w1<=1,'worst case at '+(w1*100).toFixed(0)+'% of the limit'); }

/* ---------------- 7. negative ions ---------------- */
console.log('--- 7. negative ions: the old defect, and what the plain functional can and cannot do ---');
{ const F0=S.solve(9,cf(9,0),[],Object.assign({accurate:true},PURE)), Fm=S.solve(9,cf(9,-1),[],PURE), FmL=S.solve(9,cf(9,-1),[],{accurate:true});
  console.log('  F- with the plain functional: '+(Fm.unbound?'reported as not bound (ok:false, unbound:true)':'solved, E = '+Fm.Etot.toFixed(6)));
  console.log('  the solver used to return E(F-) - E(F) = '+((-100.16451061991478+99.09927317429587)*HA).toFixed(1)+' eV there (numbers recorded from the old code)');
  check('F- without the Latter tail is flagged unbound, not returned as a solution',Fm.unbound===true&&!Fm.ok,'ok='+Fm.ok+' unbound='+Fm.unbound);
  console.log('  electron affinity E(atom) - E(ion), ion held by the Latter tail (its potential is not allowed to turn repulsive), eV:');
  console.log('  '+pad('ion',6)+pad('mode',6)+padl('solver',9)+padl('PySCF aug-cc-pV5Z',19)+padl('difference',12)+padl('E ion solver',16)+padl('E ion PySCF',16));
  let w=0,n=0;
  for(const [k,a] of Object.entries(PY.anions)){ if(a.q!==-1||!k.endsWith('_aug5z')) continue; const k0=k.replace('_-1_','_0_'), a0=PY.anions[k0]; if(!a0) continue;
    const ion=S.solve(a.Z,cf(a.Z,-1),[],{accurate:true,spin:a.spin}), at=S.solve(a.Z,cf(a.Z,0),[],Object.assign({accurate:true,spin:a.spin},PURE));
    if(!(ion.ok&&ion.converged)){ console.log('  '+pad(label(a.Z,-1),6)+pad(a.spin?'LSDA':'LDA',6)+'  not bound even with the Latter tail in this mode'); continue; }
    const ea=(at.Etot-ion.Etot)*HA, eaP=(a0.Etot-a.Etot)*HA; n++; w=Math.max(w,Math.abs(ea-eaP));
    console.log('  '+pad(label(a.Z,-1),6)+pad(a.spin?'LSDA':'LDA',6)+padl(ea.toFixed(3),9)+padl(eaP.toFixed(3),19)+padl((ea-eaP).toFixed(3),12)+padl(ion.Etot.toFixed(5),16)+padl(a.Etot.toFixed(5),16)); }
  const fb=['augtz','aug5z','et','etdiffuse'].map(t=>PY.anions['F_-1_lda_'+t]).filter(Boolean);
  if(fb.length) console.log('  F- in PySCF with four basis sets (aug-cc-pVTZ, aug-cc-pV5Z, even-tempered, even-tempered with softer functions): '+fb.map(a=>a.Etot.toFixed(5)).join(', '));
  console.log('  (a basis-set code holds the extra electron with its basis and the solver with the Latter tail; the solver\'s ion lies inside the');
  console.log('   spread of the basis-set answers. Neither is "the" LDA answer, because in plain LDA the electron of F- is not bound at all.)');
  check('electron affinities with the Latter-held ion within 0.25 eV of PySCF aug-cc-pV5Z ('+n+' cases)',n>=4&&w<0.25,'largest difference '+w.toFixed(3)+' eV');
  check('F- now lies a sensible '+((F0.Etot-FmL.Etot)*HA).toFixed(2)+' eV below F (was 29 eV)',(F0.Etot-FmL.Etot)*HA>2&&(F0.Etot-FmL.Etot)*HA<6,'');
  const Cl=S.solve(17,cf(17,-1),[],PURE), Br=S.solve(35,cf(35,-1),[],PURE);
  check('Cl- and Br- do hold their electron in the plain functional and are solved',Cl.ok&&Cl.converged&&Br.ok&&Br.converged,'outer levels '+(Cl.ok?Cl.orbs[Cl.orbs.length-1].E.toFixed(4):'-')+' and '+(Br.ok?Br.orbs[Br.orbs.length-1].E.toFixed(4):'-')+' Ha'); }

/* ---------------- 8. where the new modes move results ---------------- */
console.log('--- 8. first ionisation energy (eV) and outer radius (angstrom) in each mode ---');
{ const T=require(path.join(__dirname,'..','tools','atomphys-table.js'));
  const list=[1,2,3,5,6,7,8,9,10,11,15,16,24,25,26,29,47,55,64,74,78,79,80,81,82,86,92];
  console.log('  '+pad('',5)+padl('measured',9)+padl('LDA',8)+padl('LSDA',8)+padl('rel.',8)+padl('both',8)+'   '+pad('outer',6)+padl('r LDA',8)+padl('r rel.',8)+padl('change',8));
  const rows={}; const err={lda:0,lsda:0,sr:0,'sr+lsda':0}; let n=0;
  for(const Z of list){ const r=rows[Z]=T.row(Z); n++; for(const k in err) err[k]+=Math.abs(r[k].ie-r.measured);
    console.log('  '+pad(r.sym,5)+padl(r.measured.toFixed(2),9)+padl(r.lda.ie.toFixed(2),8)+padl(r.lsda.ie.toFixed(2),8)+padl(r.sr.ie.toFixed(2),8)+padl(r['sr+lsda'].ie.toFixed(2),8)+'   '+pad(r.lda.outer,6)+padl(r.lda.r.toFixed(3),8)+padl(r.sr.r.toFixed(3),8)+padl(((r.sr.r/r.lda.r-1)*100).toFixed(1)+'%',8)); }
  console.log('  mean |computed - measured| over these '+n+': LDA '+(err.lda/n).toFixed(2)+', LSDA '+(err.lsda/n).toFixed(2)+', relativistic '+(err.sr/n).toFixed(2)+', both '+(err['sr+lsda']/n).toFixed(2)+' eV');
  console.log('  ("measured" is the first ionisation energy the page ships in src/data.js)');
  const au=rows[79], hg=rows[80], N=rows[7], O=rows[8];
  check('gold: 6s shell contracts by more than 10% and the ionisation energy rises towards the measured value',au.sr.r<0.9*au.lda.r&&Math.abs(au['sr+lsda'].ie-au.measured)<Math.abs(au.lda.ie-au.measured),'6s <r> '+au.lda.r.toFixed(3)+' -> '+au.sr.r.toFixed(3)+' A, IE '+au.lda.ie.toFixed(2)+' -> '+au['sr+lsda'].ie.toFixed(2)+' eV (measured '+au.measured+')');
  check('mercury: the same',hg.sr.r<0.9*hg.lda.r&&Math.abs(hg['sr+lsda'].ie-hg.measured)<Math.abs(hg.lda.ie-hg.measured),'6s <r> '+hg.lda.r.toFixed(3)+' -> '+hg.sr.r.toFixed(3)+' A, IE '+hg.lda.ie.toFixed(2)+' -> '+hg['sr+lsda'].ie.toFixed(2)+' eV (measured '+hg.measured+')');
  check('nitrogen and oxygen: spin polarisation restores IE(N) > IE(O)',N.lsda.ie>O.lsda.ie&&N.lda.ie<O.lda.ie,'LDA '+N.lda.ie.toFixed(2)+' / '+O.lda.ie.toFixed(2)+', LSDA '+N.lsda.ie.toFixed(2)+' / '+O.lsda.ie.toFixed(2)+' eV (measured '+N.measured+' / '+O.measured+')');
  check('both options together give the smallest mean error against measurement',err['sr+lsda']<=Math.min(err.lda,err.lsda,err.sr),''); }

/* ---------------- 9. every element and ion in every mode ---------------- */
if(!QUICK){
  console.log('--- 9. convergence and timing: all 118 elements, charges '+(FULL?'-1 to +3':'-1, 0, +1')+', four modes, with and without the Latter tail ---');
  const modes=[['non-relativistic (accurate)',{accurate:true}],['spin-polarised',{spin:true}],['scalar-relativistic',{rel:true}],['spin + relativistic',{spin:true,rel:true}]];
  let total=0; const fails=[];
  for(const [name,m] of modes){ let n=0,tm=0,ts=0,zt='',unb=0,itm=0;
    for(let Z=1;Z<=118;Z++) for(const q of (FULL?[-1,0,1,2,3]:[-1,0,1])){ if(Z-q<1) continue;
      for(const pure of [0,1]){ let r,ms; try{ [r,ms]=timeit(()=>S.solve(Z,cf(Z,q),[],Object.assign({},m,pure?PURE:{}))); }catch(e){ r={ok:false,converged:false,err:e.message}; ms=0; }
        n++; total++; ts+=ms; if(ms>tm){ tm=ms; zt=label(Z,q); } if(r.iters>itm) itm=r.iters;
        if(r.unbound&&q<0){ unb++; continue; }                                  // a negative ion that does not hold its electron: reported, not a failure
        if(!r.ok||!r.converged||!isFinite(r.Etot)||r.unbound) fails.push(name+' '+label(Z,q)+(pure?' plain':' Latter')); } }
    console.log('  '+pad(name,28)+padl(n,5)+' runs   mean '+padl((ts/n).toFixed(0),4)+' ms   slowest '+padl(tm.toFixed(0),4)+' ms ('+zt+')   most iterations '+itm+'   negative ions reported unbound: '+unb); }
  check('every atom and positive ion converges in every mode; every negative ion converges or is reported unbound ('+total+' runs)',fails.length===0,fails.slice(0,10).join('; '));
}

console.log('\n=== summary ===');
for(const [s,name,detail] of results) console.log(s+'  '+name+(detail?'  ['+detail+']':''));
console.log(failed?('\n'+failed+' of '+results.length+' checks FAILED'):('\nall '+results.length+' checks passed'));
process.exit(failed?1:0);
