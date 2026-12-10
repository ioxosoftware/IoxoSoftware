// Run with: node tests/molchem-accuracy.js            (add --quick to skip the slowest cases, --verbose for every orbital energy check)
// Accuracy of the general molecule engine in mol.js (basis sets with s, p and d functions; restricted and unrestricted
// Hartree-Fock; LDA, PBE and B3LYP on a grid; MP2) against PySCF. Reference values: tests/molchem-ref.json, written by
// tools/molchem-ref.py. Also checks that the original STO-3G path gives the same numbers as before (tests/molchem-baseline.json,
// written by tools/molchem-baseline.js from the engine as it was before this work). Exits non-zero if any check fails.
const path=require('path'), M=require(path.join(__dirname,'..','mol.js'))(), ref=require('./molchem-ref.json'), base=require('./molchem-baseline.json');
const quick=process.argv.includes('--quick');
const TOL={E:1e-5,Egrid:1e-5,Edefault:5e-5,eps:2e-5,epsDft:5e-5,dip:5e-4,S2:1e-4,mp2:1e-5};
let fail=0, rows=0, worst={E:0,eps:0,dip:0,grid:0}; const pad=(s,n)=>String(s).padEnd(n), e2=x=>x==null?'       ':x.toExponential(1).padStart(7);
console.log('PySCF '+ref.pyscf+', basis_set_exchange '+ref.basis_set_exchange+'. Energies in hartree, dipoles in debye.');
console.log(pad('molecule',13)+pad('method',9)+pad('basis',9)+pad('nbf',4)+pad('E (this engine)',17)+pad('E (PySCF)',17)+pad('|dE|',8)+pad('|d eps|',8)+pad('|d dip|',8)+pad('|d S2|',8)+pad('default grid',13)+'ms');
for(const c of ref.cases){
  if(quick&&c.nbf>40) continue;
  const atoms=c.atoms.map(a=>({Z:a[0],x:a[1],y:a[2],z:a[3]})), dftc=c.grid!==undefined, t=Date.now();
  const o=Object.assign({basis:c.basis,method:c.method,charge:c.charge,mult:c.mult},c.opt||{}); if(dftc) o.grid=c.grid;
  let R, msg='';
  try{ R=M.solve(atoms,o); }catch(err){ console.log(pad(c.mol,13)+pad(c.method,9)+pad(c.basis,9)+'FAILED: '+err.message); fail++; continue; }
  // A reference with an occupied level above an empty one of the same spin has no solution that fills levels from the bottom (PySCF reaches it
  // with its second-order solver). The engine must then report that it did not converge; its numbers are shown, not judged. See VALIDATION.md.
  if((c.eps[c.nalpha-1]>c.eps[c.nalpha])||(c.epsB&&c.nbeta>0&&c.epsB[c.nbeta-1]>c.epsB[c.nbeta])){ rows++; if(R.conv){ fail++; }
    console.log(pad(c.mol,13)+pad((R.unrestricted?'U':'R')+c.method.toUpperCase(),9)+pad(c.basis,9)+pad(R.n,4)+pad(R.Etot.toFixed(8),17)+pad(c.E.toFixed(8),17)+e2(Math.abs(R.Etot-c.E))+'  no aufbau solution exists; engine '+(R.conv?'claims convergence: FAIL':'reports "not converged": ok')); continue; }
  const ms=Date.now()-t, dE=Math.abs(R.Etot-c.E); let dEps=0;
  const cmp=(a,b)=>{ for(let i=0;i<b.length;i++) dEps=Math.max(dEps,Math.abs(a[i]-b[i])); };
  cmp(R.eps,c.eps); if(c.epsB) cmp(R.epsB,c.epsB);
  const dDip=Math.abs(R.dipole-c.dipole), dS2=c.S2!==undefined?Math.abs(R.S2-c.S2):null;
  let dG=null; if(dftc){ const Rd=M.solve(atoms,Object.assign({},o,{grid:undefined})); dG=Math.abs(Rd.Etot-c.Efine); if(!(dG<TOL.Edefault)||!Rd.conv) msg+=' default-grid'; worst.grid=Math.max(worst.grid,dG); }
  if(!R.conv) msg+=' not-converged'; if(!(dE<(dftc?TOL.Egrid:TOL.E))) msg+=' energy';
  if(!(dEps<(dftc?TOL.epsDft:TOL.eps))) msg+=' orbital-energies'; if(!(dDip<TOL.dip)) msg+=' dipole'; if(dS2!==null&&!(dS2<TOL.S2)) msg+=' S2';
  if(c.Emp2!==undefined&&!(Math.abs(R.Emp2-c.Emp2)<TOL.mp2)) msg+=' mp2-correlation';
  if(R.nalpha!==c.nalpha||R.nbeta!==c.nbeta||R.n!==c.nbf) msg+=' counts';
  worst.E=Math.max(worst.E,dE); worst.eps=Math.max(worst.eps,dEps); worst.dip=Math.max(worst.dip,dDip); rows++; if(msg) fail++;
  const name=(R.unrestricted?'U':'R')+c.method.toUpperCase()+(c.opt&&c.opt.mix?'*':'');
  console.log(pad(c.mol,13)+pad(name,9)+pad(c.basis,9)+pad(R.n,4)+pad(R.Etot.toFixed(8),17)+pad(c.E.toFixed(8),17)+e2(dE)+' '+e2(dEps)+' '+e2(dDip)+' '+e2(dS2)+' '+pad(dG===null?'':e2(dG),13)+pad(ms,6)+(msg?' FAIL:'+msg:' ok'));
}
console.log('\n'+rows+' cases. Worst differences: energy '+worst.E.toExponential(1)+' Ha, orbital energy '+worst.eps.toExponential(1)+' Ha, dipole '+worst.dip.toExponential(1)+' D; default grid against a near-converged grid '+worst.grid.toExponential(1)+' Ha.');
console.log('Limits used: energy '+TOL.E+' Ha (same grid for DFT), default grid '+TOL.Edefault+' Ha, orbital energies '+TOL.eps+' Ha (DFT '+TOL.epsDft+'), dipole '+TOL.dip+' D. "*" marks a broken-symmetry start.');
// the original path must be untouched
let same=0; for(const b of base.cases){ const R=M.scf(b.atoms), ok=R.Etot===b.Etot&&R.dipole===b.dipole&&R.eps.every((v,i)=>v===b.eps[i])&&R.charges.every((v,i)=>v===b.charges[i]); if(ok) same++; else{ fail++; console.log('original STO-3G path changed for '+b.name+': '+R.Etot+' was '+b.Etot); } }
console.log('Original STO-3G restricted path: '+same+' of '+base.cases.length+' molecules give bit-for-bit the numbers of the engine before this work.');
// the general engine at STO-3G against the original path (different rounding of the same basis: agreement to about 1e-5 Ha expected)
{ const b=base.cases.find(x=>x.name==='H2O'), R=M.solve(b.atoms,{basis:'sto-3g'}); console.log('H2O, general engine with STO-3G from the Basis Set Exchange minus original path: '+(R.Etot-b.Etot).toExponential(2)+' Ha'); if(Math.abs(R.Etot-b.Etot)>1e-4) fail++; }
console.log(fail?('FAILED: '+fail+' check(s)'):'ALL PASSED'); process.exit(fail?1:0);
