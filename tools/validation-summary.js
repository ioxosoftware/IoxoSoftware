#!/usr/bin/env node
/* Condenses a run of the validation suite into the tables of VALIDATION.md.

     node tests/validation/run.js --json run.json --md tests/validation/RESULTS.md
     node tools/validation-summary.js run.json                       # every block as Markdown on stdout
     node tools/validation-summary.js run.json --write VALIDATION.md # replaces the text between <!-- generated:NAME --> and <!-- /generated -->

   Blocks: "summary" (rows passed, failed, known failures and reported per area), "tables" (the same per table, with the
   row that came closest to its limit), and one excerpt per area: rows copied unchanged from the run for the cases named
   in PICK below. Nothing is computed here but counts and the ratio difference / tolerance. Every row of the run is in
   tests/validation/RESULTS.md. */
const fs=require('fs'), J=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
// area -> [start of table title, [text contained in the case, ...] or null for every case, optional text the quantity must contain]
const PICK={
  atoms:[['1.',null],['2.',['Z = 1 ','Z = 79','Z = 118']],['3.',null],['4.',['He LDA','N LSDA','Ne LDA','Fe LSDA','Xe LDA','Au LDA','Au LSDA','U LDA']],['5.',['Ne LDA','Ar LDA','Fe LSDA','Xe LDA','Au LSDA','U LSDA','Og LDA']],['6.',null],['7.',null],['8.',null],['9.',null],['10.',null],['11.',null],['12.',null],['13.',null],['14.',null]],
  molecules:[['1.',null],['2. Hartree-Fock',['H2O / sto-3g','H2O / 6-31g*','SO2 / 6-31g*','O2 / 6-31g*','HI / sto-3g']],['2. DFT LDA',['H2O / 6-31g*','OH / 6-31g* (open','OH / 6-31g (open','OH / 3-21g (open']],['2. DFT PBE',['H2O / def2-svp','SO2 / 6-31g*','O2 / def2-svp']],['2. DFT B3LYP',['H2CO / 6-31g*','O2 / 6-31g*']],['2. MP2',['H2O / 6-31g*','Cl2 / 6-31g','OH / 6-31g* (open']],['3.',['H2O']],['4.',null]],
  vibrations:[['1.',['H2O HF/6-31g*','H2O B3LYP/6-31g*','H2O MP2/6-31g','CO2 HF/6-31g','O2 PBE/6-31g']],['2.',['H2O HF/6-31g*','H2O B3LYP/6-31g*','H2O MP2/6-31g','CO2 HF/6-31g','NH3 PBE/6-31g','O2 PBE/6-31g']],['3.',['H2O HF/6-31g*']],['4.',['H2O','NH3','CH4','CO2']]],
  forcefields:[['1.',['lj-Ar-fcc','ion-NaCl (','sw-Si-diamond','sw-mW-ice','tersoff-C-diamond','tersoff-SiC (','tersoff88-Si','tersoff-Ge','eam-Cu-fcc','eam-alloy-6','eam-Al-fcc','eamfs-Fe-bcc','coverage']],['3.',['lj-Ar-fcc','ion-NaCl-rocksalt','sw-Si-diamond','tersoff-C-diamond','tersoff-graphene','eam-Cu-fcc','eam-Au-fcc','eam-Al-fcc','eamfs-Fe-bcc','(LAMMPS only)']],['6.',null,'positions after the run'],['7.',null,'largest departure'],['8.',null]],
  'gordon-kim':[['1.',['atoms and ions','He He','Ar Ar','Xe Xe','Na+ Cl-','K+ Cl-','Cl- Cl-','Ar Cl-']],['2.',['Ar Ar','Na+ Cl-','Cl- Cl-']],['3.',null]],
  files:[['1.',['xyz H2O (ASE','mol V3000 aspirin','pdb peptide: model 1','mmcif written by gemmi: model 1','cif quartz','lammps']],['3.',null],['4.',null],['5.',null],['9.',null]],
  scripts:[['Scripts',null]],
  page:[['0.',null],['1.',null],['2.',null],['3.',null],['4.',null]]
};
const f=s=>{ const m=/([0-9.]+e[+-]?[0-9]+|[0-9.]+)/.exec(String(s)); return m?+m[1]:NaN; }, esc=s=>String(s).replace(/\|/g,'\\|').replace(/\n/g,' ');
const cnt=rows=>{ const c=[0,0,0,0]; for(const r of rows) c[r.res==='pass'?0:r.res==='FAIL'?1:r.res==='FAIL*'?2:3]++; return c; };
const B={};
{ let o='Run of '+J.date.slice(0,10)+' with Node '+J.node+(J.quick?' (QUICK RUN)':'')+'.\n\n| area | checks passed | failed | known failures (FAIL*) | reported only | time (s) |\n|---|---|---|---|---|---|\n'; const tot=[0,0,0,0];
  for(const a of J.areas){ const c=cnt(a.tables.flatMap(t=>t.rows)); c.forEach((v,i)=>tot[i]+=v); o+='| '+a.title+' | '+c.join(' | ')+' | '+a.seconds.toFixed(0)+' |\n'; }
  B.summary=o+'| **all** | **'+tot.join('** | **')+'** | |\n'; }
{ let o=''; for(const a of J.areas){ o+='\n**'+a.title+'**\n\n| table | passed | failed | FAIL* | reported | row closest to its limit |\n|---|---|---|---|---|---|\n';
    for(const t of a.tables){ let w=-1, wr=null, cs='', wc='';
      for(const r of t.rows){ if(r.c) cs=r.c; if(r.res!=='pass'||!/^<=/.test(r.t)) continue; const d=f(r.d), tol=f(r.t); if(isFinite(d)&&isFinite(tol)&&tol>0&&d/tol>w){ w=d/tol; wr=r; wc=cs; } }
      o+='| '+esc(t.title)+' | '+cnt(t.rows).join(' | ')+' | '+(wr?(w*100).toFixed(w<0.1?1:0)+'% of its limit: '+esc(wc)+', '+esc(wr.q).slice(0,80)+' ('+wr.d+' against '+wr.t+')':'-')+' |\n'; } }
  B.tables=o.trim()+'\n'; }
for(const a of J.areas){ const picks=PICK[a.id]||[]; let o='';
  for(const [tp,cases,qsub] of picks) for(const t of a.tables){ if(!t.title.startsWith(tp)) continue; const rows=[]; let cs='', shown='';
      for(const r of t.rows){ if(r.c) cs=r.c; if(cases&&!cases.some(c=>cs.includes(c))) continue; if(qsub&&!r.q.includes(qsub)) continue; rows.push(Object.assign({},r,{c:cs===shown?'':cs})); shown=cs; }
      if(!rows.length) continue;
      o+='\n*'+esc(t.title)+'*'+(t.reference?' Reference: '+esc(t.reference)+'.':'')+(cases||qsub?' Selected rows; '+t.rows.length+' in all.':'')+'\n\n| case | quantity | value | reference | difference | tolerance | result |\n|---|---|---|---|---|---|---|\n';
      for(const r of rows) o+='| '+[r.c,r.q,r.v,r.r,r.d,r.t,r.res].map(esc).join(' | ')+' |\n'; }
  B[a.id]=o.trim()+'\n'; }
const w=process.argv.indexOf('--write');
if(w<0){ for(const k in B) process.stdout.write('<!-- generated:'+k+' -->\n'+B[k]+'<!-- /generated -->\n\n'); }
else{ let s=fs.readFileSync(process.argv[w+1],'utf8'), n=0; for(const k in B){ const re=new RegExp('(<!-- generated:'+k.replace(/[-]/g,'\\-')+' -->\\n)[\\s\\S]*?(<!-- /generated -->)'); if(re.test(s)){ s=s.replace(re,(m,a,b)=>a+B[k]+b); n++; } }
  fs.writeFileSync(process.argv[w+1],s); console.log('replaced '+n+' of '+Object.keys(B).length+' blocks in '+process.argv[w+1]); }
