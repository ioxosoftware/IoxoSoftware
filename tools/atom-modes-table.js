#!/usr/bin/env node
/* The per-treatment columns the page shows for every element: first ionisation energy and outer-orbital radius of all
   118 neutral atoms with the radial solver's spin-polarised (s), scalar-relativistic (r) and combined (sr) treatments.

     node tools/atom-modes-table.js            # rewrites the line "const ELM=..." in src/data.js and prints a summary
     node tools/atom-modes-table.js --check    # recomputes and compares with what src/data.js holds; non-zero exit if they differ

   ie  eV  E(ion) - E(atom): two self-consistent total energies with the plain functional (latter:false, lda:true,
           accurate:true) in the same treatment, ground configurations from groundConfig(Z,q). Hydrogen has one electron
           and is solved exactly (no functional): -Z^2/2 non-relativistically, the Dirac 1s energy with relativity.
   rp  A   where the density of the outermost occupied subshell (highest n, then highest l) peaks, from the species
           solve the page itself makes (Latter tail on), the same definition as column 9 of ELD.
   The paired, non-relativistic treatment is not written here: it is columns 8 and 9 of ELD, made with the original solver.
   "measured" in the summary is column 3 of ELD, the measured first ionisation energy the page ships. Nothing is typed in. */
const path=require('path'), fs=require('fs');
const file=path.join(__dirname,'..','src','data.js'), dat=fs.readFileSync(file,'utf8');
const S=require(path.join(__dirname,'..','solver.js'))(), cf=S.groundConfig, HA=27.2114, A0=0.529177;
const ELD=new Function(dat.slice(dat.indexOf('const ELD='),dat.indexOf('];',dat.indexOf('const ELD='))+2)+' return ELD;')();
const MODES={s:{spin:true},r:{rel:true},sr:{spin:true,rel:true}};
const out={};
for(const k in MODES){ const m=MODES[k], ie=[], rp=[];
  for(let Z=1;Z<=118;Z++){
    const sub=cf(Z,0), one=Z===1, spOpt=Object.assign({},m); if(one) delete spOpt.spin;
    const sp=S.solve(Z,sub,[],spOpt), sh=(sp.shells||sp.orbs).filter(o=>!o.virtual).reduce((b,o)=>(!b||o.n>b.n||(o.n===b.n&&o.l>b.l))?o:b,null);
    if(!sp.ok||!sp.converged) throw new Error('no solution for Z='+Z+' in mode '+k);
    let e;
    if(one) e=-sh.E*HA;       // one electron: its level is the whole energy
    else{ const opt=Object.assign({latter:false,lda:true,accurate:true},m), a=S.solve(Z,sub,[],opt), b=S.solve(Z,cf(Z,1),[],opt);
      if(!(a.ok&&a.converged&&b.ok&&b.converged)) throw new Error('no total energy for Z='+Z+' in mode '+k); e=(b.Etot-a.Etot)*HA; }
    ie.push(+e.toFixed(2)); rp.push(+(sh.rpeak*A0).toFixed(3));
  }
  out[k]={ie,rp}; }
const line='const ELM='+JSON.stringify(out)+';';
const mean=col=>{ let s=0,n=0; for(let Z=1;Z<=118;Z++){ const m=ELD[Z-1][3]; if(m==null) continue; s+=Math.abs(col(Z)-m); n++; } return (s/n).toFixed(2)+' eV over '+n+' elements'; };
console.log('mean |computed - measured| first ionisation energy');
console.log('  paired, non-relativistic (ELD column 8, original solver): '+mean(Z=>ELD[Z-1][8]));
console.log('  spin-polarised:                                           '+mean(Z=>out.s.ie[Z-1]));
console.log('  scalar-relativistic:                                      '+mean(Z=>out.r.ie[Z-1]));
console.log('  spin-polarised and scalar-relativistic:                   '+mean(Z=>out.sr.ie[Z-1]));
const show=Z=>'  '+['H','N','O','Fe','Au','Hg'][[1,7,8,26,79,80].indexOf(Z)]+': measured '+ELD[Z-1][3]+' | paired '+ELD[Z-1][8]+' | spin '+out.s.ie[Z-1]+' | rel '+out.r.ie[Z-1]+' | both '+out.sr.ie[Z-1]+' eV ; outer-orbital peak '+ELD[Z-1][9]+' -> '+out.sr.rp[Z-1]+' A';
[1,7,8,26,79,80].forEach(Z=>console.log(show(Z)));
const old=(dat.match(/^const ELM=.*$/m)||[''])[0];
if(process.argv.includes('--check')){ if(old!==line){ console.log('DIFFERS from src/data.js'); process.exit(1); } console.log('src/data.js holds exactly these numbers'); }
else{ fs.writeFileSync(file,old?dat.replace(old,line):dat.replace(/\s*$/,'\n')+line+'\n'); console.log('wrote const ELM to src/data.js ('+line.length+' bytes)'); }
