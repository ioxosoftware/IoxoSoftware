#!/usr/bin/env node
/* The per-treatment columns the page shows for every element: first ionisation energy and outer-orbital radius of all
   118 neutral atoms in each of the radial solver's four treatments, and the singly charged cation each one ionises to.

     node tools/atom-modes-table.js            # rewrites ELD columns 8 and 9, "const ELM=..." and "const ION1=..." in src/data.js
     node tools/atom-modes-table.js --check    # recomputes and compares with what src/data.js holds; non-zero exit if they differ

   Treatments: "" spins paired, non-relativistic (the original solver: ELD columns 8 and 9); s spin-polarised (LSDA);
   r scalar-relativistic; sr both (the page's default). Each is computed exactly as the page computes it:
   ie  eV  E(+1 ion) - E(atom): two self-consistent total energies with the plain functional, options as the page's etotOpt()
           ({latter:false, lda:true}, plus accurate:true and the treatment's switches for s, r and sr). Hydrogen has one
           electron and is solved exactly: -Z^2/2 non-relativistically, the Dirac 1s energy with relativity.
           The +1 ion is the LOWEST cation in that treatment among: the cation of groundConfig(Z,1), one electron taken from
           each occupied valence subshell of the atom (the subshells outside its noble-gas core), and the groundConfig
           cation with one electron moved between the outer s and the d shell below it (Ni+ 3d9, V+ 3d4, Lu+ 4f14 6s2).
           Where that is not the groundConfig cation, ION1[treatment][Z] records the change from the neutral atom's
           configuration ("4s-2 3d+1"), and the page shows and solves that configuration for the +1 ion.
   rp  A   where the density of the outermost occupied subshell (highest n, then highest l) peaks, from the solve the page
           itself makes for the neutral atom (Latter tail on), the number the Radius tile shows.
   "measured" in the summary is column 3 of ELD, the measured first ionisation energy (mendeleev ionenergies[1]).
   Nothing is typed in. */
const path=require('path'), fs=require('fs');
const file=path.join(__dirname,'..','src','data.js'), dat=fs.readFileSync(file,'utf8');
const S=require(path.join(__dirname,'..','solver.js'))(), cf=S.groundConfig, HA=27.2114, A0=0.529177, LET="spdf";
const ELD=new Function(dat.slice(dat.indexOf('const ELD='),dat.indexOf('];',dat.indexOf('const ELD='))+2)+' return ELD;')();
const MODES={"":{},s:{spin:true},r:{rel:true},sr:{spin:true,rel:true}};
const k=x=>x.n+LET[x.l];
const etOpt=m=>Object.keys(m).length?Object.assign({latter:false,lda:true,accurate:true},m):{latter:false,lda:true};   // the page's etotOpt()
function cations(Z){ const out={}; S.cationCandidates(Z).forEach(c=>out[c.map(x=>k(x)+x.occ).join(' ')]=c); return {list:out,def:Object.keys(out)[0]}; }   // solver.js cationCandidates()
function delta(Z,c){ const n0={}; cf(Z,0).forEach(x=>n0[k(x)]=x.occ); const c1={}; c.forEach(x=>c1[k(x)]=x.occ); const parts=[];
  for(const key of new Set([...Object.keys(n0),...Object.keys(c1)])){ const d=(c1[key]||0)-(n0[key]||0); if(d) parts.push(key+(d>0?'+':'')+d); }
  return parts.join(' '); }
const out={}, ion1={};
for(const mk in MODES){ const m=MODES[mk], ie=[], rp=[], c1={};
  for(let Z=1;Z<=118;Z++){
    const sub=cf(Z,0), one=Z===1, spOpt=Object.assign({},m); if(one) delete spOpt.spin;
    const sp=mk?S.solve(Z,sub,[],spOpt):S.solve(Z,sub,[]), sh=(sp.shells||sp.orbs).filter(o=>!o.virtual).reduce((b,o)=>(!b||o.n>b.n||(o.n===b.n&&o.l>b.l))?o:b,null);
    if(!sp.ok||!sp.converged) throw new Error('no solution for Z='+Z+' in mode '+mk);
    let e;
    if(one) e=-sh.E*HA;       // one electron: its level is the whole energy
    else{ const opt=etOpt(m), a=S.solve(Z,sub,[],opt); if(!(a.ok&&a.converged)) throw new Error('no total energy for Z='+Z+' in mode '+mk);
      const C=cations(Z); let best=null, bestKey='', eDef=NaN;
      for(const key in C.list){ const b=S.solve(Z,C.list[key],[],opt); if(!(b.ok&&b.converged)) continue; if(key===C.def) eDef=b.Etot;
        if(!best||b.Etot<best-1e-7) { best=b.Etot; bestKey=key; } }
      if(!isFinite(eDef)) throw new Error('no total energy for the cation of Z='+Z+' in mode '+mk);
      if(bestKey!==C.def&&best<eDef-1e-7) c1[Z]=delta(Z,C.list[bestKey]); else best=eDef;
      e=(best-a.Etot)*HA; }
    ie.push(+e.toFixed(2)); rp.push(+(sh.rpeak*A0).toFixed(3));
  }
  out[mk]={ie,rp}; ion1[mk]=c1; }
const ELM={s:out.s,r:out.r,sr:out.sr};
const line='const ELM='+JSON.stringify(ELM)+';', line1='const ION1='+JSON.stringify(ion1)+';   /* the lowest +1 ion where it is not the one groundConfig() gives: change from the neutral configuration, per treatment (tools/atom-modes-table.js) */';
const mean=(col,lim)=>{ let s=0,n=0; for(let Z=1;Z<=(lim||118);Z++){ const m=ELD[Z-1][3]; if(m==null) continue; s+=Math.abs(col(Z)-m); n++; } return (s/n).toFixed(3)+' eV over '+n+' elements'; };
console.log('mean |computed - measured| first ionisation energy (measured = ELD column 3)');
for(const mk of ["","s","r","sr"]) console.log('  '+(mk||'paired')+': '+mean(Z=>out[mk].ie[Z-1]));
for(const mk of ["","s","r","sr"]) console.log('  +1 ions changed from groundConfig in '+(mk||'paired')+': '+Object.entries(ion1[mk]).map(([Z,d])=>Z+' '+d).join(', '));
const show=Z=>'  Z='+Z+': measured '+ELD[Z-1][3]+' | paired '+out[""].ie[Z-1]+' | spin '+out.s.ie[Z-1]+' | rel '+out.r.ie[Z-1]+' | both '+out.sr.ie[Z-1]+' eV ; outer-orbital peak '+out[""].rp[Z-1]+' -> '+out.sr.rp[Z-1]+' A';
[1,7,8,22,23,26,27,28,71,72,79,80,89,96].forEach(Z=>console.log(show(Z)));
// ELD columns 8 and 9 hold the paired, non-relativistic treatment
const a=dat.indexOf('const ELD='), b=dat.indexOf('];',a)+2, eld=ELD.map((r,i)=>{ const x=r.slice(); x[8]=out[""].ie[i]; x[9]=out[""].rp[i]; return x; });
let next=dat.slice(0,a)+'const ELD='+JSON.stringify(eld)+';'+dat.slice(b);
const oldM=(next.match(/^const ELM=.*$/m)||[''])[0]; next=oldM?next.replace(oldM,()=>line):next.replace(/\s*$/,'\n')+line+'\n';
const oldI=(next.match(/^const ION1=.*$/m)||[''])[0]; next=oldI?next.replace(oldI,()=>line1):next.replace(/\s*$/,'\n')+line1+'\n';
if(process.argv.includes('--check')){ if(next!==dat){ console.log('DIFFERS from src/data.js'); process.exit(1); } console.log('src/data.js holds exactly these numbers'); }
else{ fs.writeFileSync(file,next); console.log('wrote ELD columns 8 and 9, const ELM and const ION1 to src/data.js'); }
