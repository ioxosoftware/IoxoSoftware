#!/usr/bin/env node
/* First ionisation energy and outer-orbital radius of every element in each mode of the radial solver.

     node tools/atomphys-table.js                 # tab-separated table on stdout
     node tools/atomphys-table.js --json out.json # the same numbers as JSON

   Columns, per mode (lda = restricted non-relativistic, lsda = spin-polarised, sr = scalar-relativistic,
   sr+lsda = both):
     IE  eV   E(ion) - E(atom) from two self-consistent total energies with the plain functional
              (options latter:false, lda:true), the atom in groundConfig(Z,0) and the lowest +1 ion among
              cationCandidates(Z), as the page shows them
     r   A    mean radius <r> of the outermost occupied subshell (highest n, then highest l) of the neutral
              atom, from the same calculation; in spin modes the occupation-weighted mean of the two spins
   "measured" is the first ionisation energy the page already ships in src/data.js. Nothing is typed in here. */
const path=require('path'), fs=require('fs');
const S=require(path.join(__dirname,'..','solver.js'))(), cf=S.groundConfig, HA=27.211386, A0=0.529177;
const dat=fs.readFileSync(path.join(__dirname,'..','src','data.js'),'utf8');
const ELD=new Function(dat.slice(dat.indexOf('const ELD='),dat.indexOf('];',dat.indexOf('const ELD='))+2)+' return ELD;')();
const SYM="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
const MODES={lda:{},lsda:{spin:true},sr:{rel:true},'sr+lsda':{spin:true,rel:true}};
/* the +1 ion of lowest total energy in this treatment among solver.js cationCandidates(Z), as the page uses (tools/atom-modes-table.js) */
function lowest(Z,opt){ let best=null; for(const c of S.cationCandidates(Z)){ const r=S.solve(Z,c,[],opt); if(r.ok&&r.converged&&(!best||r.Etot<best.Etot-1e-7)){ best=r; best.cfg=c; } } return best||{ok:false}; }   // .cfg: the configuration chosen
function row(Z){ const out={Z,sym:SYM[Z-1],measured:ELD[Z-1][3]};
  for(const k in MODES){ const opt=Object.assign({latter:false,lda:true,accurate:true},MODES[k]);
    const a=S.solve(Z,cf(Z,0),[],opt), b=Z>1?lowest(Z,opt):{ok:true,converged:true,Etot:0};
    const sh=(a.shells||[]).filter(s=>!s.virtual).reduce((x,s)=>(!x||s.n>x.n||(s.n===x.n&&s.l>x.l))?s:x,null);
    out[k]={ie:(a.ok&&a.converged&&b.ok&&b.converged)?(b.Etot-a.Etot)*HA:null,r:sh?sh.rmean*A0:null,outer:sh?sh.n+'spdf'[sh.l]:'',E:a.Etot}; }
  return out; }
module.exports={row,MODES,lowest};
if(require.main===module){
  const rows=[]; for(let Z=1;Z<=118;Z++) rows.push(row(Z));
  const j=process.argv.indexOf('--json'); if(j>0){ fs.writeFileSync(process.argv[j+1],JSON.stringify(rows)); }
  const f=(v,d)=>v===null||v===undefined||!isFinite(v)?'-':v.toFixed(d);
  console.log(['Z','el','outer','IE measured','IE lda','IE lsda','IE sr','IE sr+lsda','r lda','r lsda','r sr','r sr+lsda'].join('\t'));
  for(const r of rows) console.log([r.Z,r.sym,r.lda.outer,f(r.measured,2),f(r.lda.ie,2),f(r.lsda.ie,2),f(r.sr.ie,2),f(r['sr+lsda'].ie,2),f(r.lda.r,3),f(r.lsda.r,3),f(r.sr.r,3),f(r['sr+lsda'].r,3)].join('\t'));
  for(const k in MODES){ let s=0,n=0; for(const r of rows) if(r[k].ie!==null&&r.measured){ s+=Math.abs(r[k].ie-r.measured); n++; } console.log('# mean |IE - measured|, '+k+': '+(s/n).toFixed(3)+' eV over '+n+' elements'); }
}
