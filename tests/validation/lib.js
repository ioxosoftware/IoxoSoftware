// Shared by every area of the validation suite: a table of rows with the same seven columns everywhere
//   case | quantity | value (this app) | reference | difference | tolerance | result
// result is "pass", "FAIL" or "info" (a number reported for the reader, with no limit set on it).
const path=require('path'), fs=require('fs');
const ROOT=path.join(__dirname,'..','..');
const ex=(v,d)=>v==null||!isFinite(v)?String(v):v===0?'0':v.toExponential(d===undefined?1:d);
const tx=t=>(+t.toPrecision(3)).toExponential().replace('e+','e');
// a number with enough digits to see the stated difference
function num(v,dp){ if(v==null) return '-'; if(typeof v==='string') return v; if(!isFinite(v)) return String(v);
  if(dp!==undefined) return v.toFixed(dp); const a=Math.abs(v); if(a===0) return '0'; if(a>=1e-3&&a<1e9) return String(+v.toPrecision(10)); return v.toExponential(6); }

class Table{
  constructor(title,o){ o=o||{}; this.title=title; this.reference=o.reference||''; this.notes=o.note?[].concat(o.note):[]; this.rows=[]; }
  note(t){ this.notes.push(t); return this; }
  _push(c,q,v,r,d,t,res){ this.rows.push({c:String(c),q:String(q),v:String(v),r:String(r),d:String(d),t:String(t),res}); return res!=='FAIL'; }
  // numeric comparison: |value - reference| <= tol   (o.rel: |value/reference - 1| <= tol;  o.dp: decimals shown)
  cmp(c,q,value,ref,tol,o){ o=o||{}; const d=o.rel?Math.abs(value/ref-1):Math.abs(value-ref), ok=isFinite(value)&&d<=tol;
    return this._push(c,q,num(value,o.dp),num(ref,o.dp),ex(d)+(o.rel?' rel':''),'<= '+tx(tol)+(o.rel?' rel':''),ok?'pass':'FAIL'); }
  // the worst of many numbers (for example every orbital energy of one molecule): shows the value and reference of the worst one
  worst(c,q,pairs,tol,o){ o=o||{}; let w=-1,k=-1; pairs.forEach((p,i)=>{ const d=Math.abs(p[0]-p[1]); if(!(d<=w)){ w=d; k=i; } });
    if(k<0) return this._push(c,q,'none','none','-','<= '+tx(tol),'FAIL');
    return this._push(c,q+' (worst of '+pairs.length+')',num(pairs[k][0],o.dp),num(pairs[k][1],o.dp),ex(w),'<= '+tx(tol),w<=tol?'pass':'FAIL'); }
  // a difference that was computed elsewhere (value and reference given as text or numbers)
  diff(c,q,value,ref,d,tol,o){ o=o||{}; return this._push(c,q,num(value,o.dp),num(ref,o.dp),ex(d),'<= '+tx(tol),isFinite(d)&&d<=tol?'pass':'FAIL'); }
  // a yes/no check: value and reference are shown as text
  ok(c,q,value,ref,pass,d,t){ return this._push(c,q,value,ref,d===undefined?(pass?'none':'differs'):d,t===undefined?'exact':t,pass?'pass':'FAIL'); }
  // reported, not judged
  info(c,q,value,ref,d,o){ o=o||{}; return this._push(c,q,num(value,o.dp),ref==null?'-':num(ref,o.dp),d==null?'-':(typeof d==='number'?ex(d):d),'-','info'); }
}
class Area{
  constructor(id,title){ this.id=id; this.title=title; this.tables=[]; this.notes=[]; this.t0=Date.now(); }
  table(title,o){ const t=new Table(title,o); this.tables.push(t); return t; }
  note(t){ this.notes.push(t); }
  toJSON(){ return {id:this.id,title:this.title,notes:this.notes,seconds:(Date.now()-this.t0)/1000,tables:this.tables.map(t=>({title:t.title,reference:t.reference,notes:t.notes,rows:t.rows}))}; }
}
const HEAD=['case','quantity','value','reference','difference','tolerance','result'], KEYS=['c','q','v','r','d','t','res'];
function count(a){ let pass=0,fail=0,info=0,known=0; for(const t of a.tables) for(const r of t.rows){ if(r.res==='pass') pass++; else if(r.res==='FAIL') fail++; else if(r.res==='FAIL*') known++; else info++; } return {pass,fail,info,known}; }
// Known failures: rows listed in tests/validation/known-failures.json keep failing visibly, marked FAIL*, with the reason on record.
// An entry that no longer fails is itself reported, so the list cannot go stale unnoticed.
function applyKnown(a,list){ const used=new Set(); for(const t of a.tables){ let cs=''; for(const r of t.rows){ if(r.c) cs=r.c; if(r.res!=='FAIL') continue;
      const k=list.findIndex(e=>e.area===a.id&&t.title.startsWith(e.table)&&cs.includes(e.case)&&r.q.includes(e.quantity)); if(k>=0){ r.res='FAIL*'; r.known=list[k].id; used.add(k); } } }
  return list.map((e,k)=>e.area===a.id&&!used.has(k)?e:null).filter(Boolean); }
function printTable(t,log,onlyFailures){ const rows=onlyFailures?t.rows.filter(r=>r.res==='FAIL'||r.res==='FAIL*'):t.rows; if(onlyFailures&&!rows.length) return;
  const clip=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s, MAX=[44,64,46,46,12,14,6];
  const cells=rows.map(r=>KEYS.map((k,i)=>clip(r[k],MAX[i]))), w=HEAD.map((h,i)=>Math.max(h.length,...cells.map(c=>c[i].length)));
  log('\n  '+t.title); if(t.reference) log('  reference: '+t.reference);
  log('  '+HEAD.map((h,i)=>h.padEnd(w[i])).join('  ')); log('  '+w.map(n=>'-'.repeat(n)).join('  '));
  for(const c of cells) log('  '+c.map((x,i)=>x.padEnd(w[i])).join('  ').trimEnd());
  if(!onlyFailures) for(const n of t.notes) log('  note: '+n); }
function markdown(a){ const esc=s=>String(s).replace(/\|/g,'\\|').replace(/\n/g,' '); let o='## '+a.title+'\n\n'; for(const n of a.notes) o+=n+'\n\n';
  for(const t of a.tables){ o+='### '+t.title+'\n\n'; if(t.reference) o+='Reference: '+t.reference+'\n\n'; o+='| '+HEAD.join(' | ')+' |\n|'+HEAD.map(()=>'---').join('|')+'|\n';
    for(const r of t.rows) o+='| '+KEYS.map(k=>esc(r[k])).join(' | ')+' |\n'; o+='\n'; for(const n of t.notes) o+='Note: '+n+'\n\n'; }
  return o; }
const loadJSON=(...p)=>JSON.parse(fs.readFileSync(path.join(ROOT,...p),'utf8'));
// which code and version produced a reference file (stamped into every file by tools/validation-references.py)
function versions(ref,keys){ const v=ref&&ref.versions||{}; return keys.map(k=>k+' '+(v[k]||'?')).join(', '); }
const SYM="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
module.exports={ROOT,applyKnown,Area,Table,ex,num,count,printTable,markdown,loadJSON,versions,SYM,HEAD,KEYS};
