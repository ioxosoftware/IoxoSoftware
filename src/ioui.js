/* ---------- import and export: your own structures in, pictures, video, data and standard files out ----------
   The reading and writing of file formats is io.js (IO); this is the page side. An imported structure is registered beside the built-in
   molecules, crystals or Life structures under an id of its own, so every list, tile, undo step and setup treats it like any other scene.
   It is always labelled "imported · not verified": the page shows what the file says and cannot know where the positions come from. */
const IMP={seq:0,items:[],raw:null,opt:null,last:null,src:"pdb",job:null}, IMPV={cellN:0,cellBuf:null};
const IMP_MAX=500000,      // atoms: the most an imported structure may hold
  IMP_KEEP=20000,          // atoms: the most a setup code carries along
  IMP_CELLS=60000,         // atoms: the most a repeated imported unit cell may reach
  IMP_WORKER=2e6;          // characters: larger files are read in a worker
const ioClean=t=>String(t==null?"":t).replace(/[<>&"'`·\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,60);
const ioNum=(v,d)=>String(+(+v).toFixed(d===undefined?3:d));
function impEntry(rec){ const D=rec&&(rec.kind==="mol"?MOLS:rec.kind==="xtal"?XTAL:rec.kind==="bio"?BIO:null), e=D&&D[rec.id]; return e&&e.imp?e:null; }
function impItem(){ const e=impEntry(S.recipe); return e?e.imp:null; }
function impKnown(rec){ return !!impEntry(rec); }
function impNoH(){ const it=impItem(); return !!(it&&it.mode!=="life"&&it.noH); }
function impCells(it,n){ const n0=it.s.atoms.length; let k=Math.max(1,Math.min(6,n|0)); while(k>1&&n0*k*k*k>IMP_CELLS) k--; return k; }
const cellText=c=>"cell a = "+ioNum(c.a)+" Å, b = "+ioNum(c.b)+" Å, c = "+ioNum(c.c)+" Å, α = "+ioNum(c.alpha,2)+"°, β = "+ioNum(c.beta,2)+"°, γ = "+ioNum(c.gamma,2)+"°"+(c.spaceGroup?", space group "+ioClean(c.spaceGroup):"");
/* the outline of the repeated cells of an imported crystal, in the frame the atoms are drawn in */
function cellLines(){
  IMPV.cellN=0; const X=S.recipe.kind==="xtal"?XTAL[S.recipe.id]:null; if(!gl||!X||!X.imp||!X.imp.s.cell||!X.imp.cen) return;
  const it=X.imp, c=it.s.cell, k=impCells(it,S.cells); if(nAtoms!==it.s.atoms.length*k*k*k||(SIM.on&&S.wall==="wrap")) return;      // edited, or wrapped into another box: the outline would no longer fit the atoms
  const o=c.origin||[0,0,0], v=c.vectors, f=ANG*S.spacing, P=(i,j,l)=>[0,1,2].map(d=>(o[d]+i*v[0][d]+j*v[1][d]+l*v[2][d]-it.cen[d])*f), seg=[];
  for(let i=0;i<=k;i++) for(let j=0;j<=k;j++){ const edge=(i===0||i===k)&&(j===0||j===k)?1:0.38; seg.push([P(0,i,j),P(k,i,j),edge],[P(i,0,j),P(i,k,j),edge],[P(i,j,0),P(i,j,k),edge]); }
  const d=new Float32Array(seg.length*2*ST); let q=0;
  for(const sg of seg) for(let e=0;e<2;e++){ d[q]=sg[e][0]; d[q+1]=sg[e][1]; d[q+2]=sg[e][2]; d[q+3]=0.62*sg[2]; d[q+4]=0.58*sg[2]; d[q+5]=0.44*sg[2]; q+=ST; }
  if(!IMPV.cellBuf) IMPV.cellBuf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,IMPV.cellBuf); gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); IMPV.cellN=seg.length*2;
}
/* register a structure record as a scene the lists can load; returns its item */
function impRegister(s0,o){
  o=o||{}; const d=IO.describe(s0), mode=o.mode, file=ioClean(o.file)||"pasted text", fmt=IO.FORMAT_NAMES[s0.format]||"structure", notes=[];
  let s=s0;
  if(mode!=="life"&&s0.atoms.some(a=>a.charge)){      // charges: formal ones that cancel are book-keeping, not ions; partial ones cannot be drawn as such
    const frac=s0.atoms.some(a=>a.charge&&Math.abs(a.charge-Math.round(a.charge))>1e-6), net=Math.round(s0.atoms.reduce((t,a)=>t+(a.charge||0),0));
    if(!frac&&net===0&&mode==="molecule"&&(s0.bonds||/^(mol|sdf|pdb|mmcif)$/.test(s0.format))){ s=Object.assign({},s0,{atoms:s0.atoms.map(a=>{ const b=Object.assign({},a); delete b.charge; return b; })}); notes.push("The formal charges in the file add up to zero, so the molecule is shown as neutral atoms."); }
    else if(frac) notes.push("Partial charges in the file are rounded to whole charges: this page draws atoms and whole ions only.");
    const out=[]; s.atoms.forEach(a=>{ const q=Math.round(a.charge||0); if(q&&clampQ(a.Z,q)!==q){ const t=plain(symQ(a.Z,q)); if(out.indexOf(t)<0) out.push(t); } });      // ions outside what the atom solver holds: better all neutral than half the charges
    if(out.length){ s=Object.assign({},s,{atoms:s.atoms.map(a=>{ const b=Object.assign({},a); delete b.charge; return b; })}); notes.push("The file names ions this page cannot solve ("+out.slice(0,4).join(", ")+"; it holds charges from −1 to +4), so every atom is shown neutral."); }
  }
  let sum=0; s.atoms.forEach((a,i)=>{ sum=(sum+Math.round(a.x*1000)*(i%97+1)+Math.round(a.y*1000)*3+Math.round(a.z*1000)*7+a.Z*13)%2147483647; });
  const sig=[mode,file,s.atoms.length,sum,s.cell?ioNum(s.cell.volume,2):""].join("|"), old=IMP.items.find(x=>x.sig===sig); if(old){ old.hidden=false; return old; }
  const id="imp"+(++IMP.seq), base=file.replace(/\.(gz|txt)$/i,"").replace(/\.[A-Za-z0-9]{1,7}$/,"")||file, title=ioClean(o.title||(/^(lammps|cube)$/.test(s0.format)&&o.file?base:s0.title))||base, short=title.length>24?title.slice(0,23)+"…":title, pdbId=s0.meta&&s0.meta.id?ioClean(s0.meta.id).slice(0,12):"";
  const prov="Imported from "+file+" ("+fmt+" file"+(o.via?", "+o.via:"")+(pdbId&&/^(pdb|mmcif)$/.test(s0.format)?"; PDB entry "+pdbId+" as stated in the file":"")+"). Atom positions are as given in the file"+(mode==="crystal"?"":", moved as a whole so that their centre is the origin")+"; Atom Terminal has not checked where they come from.";
  const it={id,mode,s,s0,d,file,format:fmt,title,short,prov,sig,notes,noH:!!d.likelyMissingH,hidden:false,via:o.via||""}, tail=" · imported · not verified · ";
  if(mode==="crystal"){ const sp=[], seen={}; s.atoms.forEach(a=>{ const q=Math.round(a.charge||0), k=a.Z+"_"+q; if(!seen[k]){ seen[k]=1; sp.push([a.Z,q]); } });
    XTAL[id]={name:short,label:title+tail+cellText(s.cell)+" · "+file,sp,imp:it}; it.kind="xtal"; }
  else if(mode==="life"){ const E=IO.toBio(s,{name:short,sym:"",label:title+tail+file,grp:"import"}); E.src=""; if(it.noH) E.noH=1; else delete E.noH; E.imp=it; BIO[id]=E; it.kind="bio"; }
  else{ MOLS[id]={name:short,label:title+tail+file,g:IO.toGroups(s),imp:it}; it.kind="mol"; }
  IMP.items.push(it); impListUI(); return it;
}
function impListUI(){ const el=$("impList"), list=IMP.items.filter(x=>!x.hidden);
  setHTML(el,list.map(it=>`<button class="btn" data-${it.kind}="${it.id}" title="${esc(it.title)} · imported, not verified · ${esc(it.file)} (${esc(it.format)} file)">${esc(it.short)}</button>`).join(""));
  setText($("sumImp"),list.length?fmtCountOf(list.length,"structure","structures")+" imported":"a file, pasted text or an identifier"); }
/* a setup carries its imported structure along where size allows: element numbers and positions to 0.001 Å */
const rle=a=>{ const o=[]; for(let i=0;i<a.length;i++){ if(o.length&&o[o.length-2]===a[i]) o[o.length-1]++; else o.push(a[i],1); } return o; }, unrle=a=>{ const o=[]; for(let i=0;i+1<a.length;i+=2) for(let k=0;k<a[i+1];k++) o.push(a[i]); return o; };
function impAttach(d){
  const e=impEntry(d.recipe); if(!e) return; const it=e.imp, s=it.s, n=s.atoms.length;
  if(n>IMP_KEEP){ d.impLost=it.title; return; }
  const o={m:it.mode,t:it.title,f:it.file,k:s.format,z:rle(s.atoms.map(a=>a.Z)),p:[]}, q={}; let nq=0;
  s.atoms.forEach((a,i)=>{ o.p.push(Math.round(a.x*1000),Math.round(a.y*1000),Math.round(a.z*1000)); const c=Math.round(a.charge||0); if(c){ q[i]=c; nq++; } });
  if(nq) o.q=q; if(it.kind==="bio"&&BIO[it.id].c) o.c=rle(BIO[it.id].c); if(it.noH) o.h=1; if(it.via) o.v=it.via;
  if(s.cell) o.cell={v:s.cell.vectors.map(r=>r.map(x=>+x.toFixed(5))),o:s.cell.origin||undefined,g:s.cell.spaceGroup||undefined};
  d.imp=o;
}
function impUnpack(o){
  try{ const Z=unrle(o.z), n=Z.length; if(!n||!o.p||o.p.length!==n*3||n>IMP_MAX) return null; const ch=o.c?unrle(o.c):null;
    const s={title:ioClean(o.t),format:IO.FORMAT_NAMES[o.k]?o.k:"unknown",atoms:[],warnings:[],meta:{count:1,index:0}};
    for(let i=0;i<n;i++){ const z=Z[i]|0; if(!(z>=1&&z<=118)) return null; const a={Z:z,x:o.p[i*3]/1000,y:o.p[i*3+1]/1000,z:o.p[i*3+2]/1000}; if(!isFinite(a.x+a.y+a.z)) return null; if(o.q&&o.q[i]) a.charge=o.q[i]|0; if(ch) a.chain=String(ch[i]); s.atoms.push(a); }
    if(o.cell&&o.cell.v){ s.cell=IO.cellFromVectors(o.cell.v); if(o.cell.o) s.cell.origin=o.cell.o; if(o.cell.g) s.cell.spaceGroup=ioClean(o.cell.g); s.cell.expanded=true; }
    const mode=o.m==="crystal"&&s.cell?"crystal":o.m==="life"?"life":"molecule", it=impRegister(s,{mode,file:o.f,title:o.t,via:o.v});
    if(it.kind==="bio"){ if(o.h) BIO[it.id].noH=1; it.noH=!!o.h; } else it.noH=!!o.h;
    return it.id; }catch(e){ return null; }
}

/* ---- reading: a file, pasted or dropped text, or a fetched entry all come through impText ---- */
const impBusy=t=>{ $("impBusy").hidden=!t; if(t) setText($("impBusyTxt"),t); };
function impFile(file){
  if(!file) return; const name=file.name||"file";
  if(file.size>80e6){ impFail("That file is "+ioNum(file.size/1e6,0)+" MB, more than this page reads (80 MB)."); return; }
  impBusy("Reading "+ioClean(name)+"…"); const fail=()=>{ impBusy(""); impFail("That file could not be read."); };
  try{ let p;
    if(/\.gz$/i.test(name)){ if(typeof DecompressionStream==="undefined"){ impBusy(""); impFail("This browser cannot unpack .gz files. Unpack the file first, then import it."); return; }
      p=new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).text(); }
    else p=file.text();
    p.then(text=>impText(text,{name}),fail); }catch(e){ fail(); }
}
function impText(text,o){ o=o||{}; IMP.raw={text:String(text||""),name:o.name||"pasted text",via:o.via||""}; IMP.opt={index:0,assembly:false,typeMap:null,as:null}; impParse(); }
function impFail(msg){ say(msg,{bad:true}); IMP.last={error:msg}; impInfoUI(); }
function impParse(){
  const raw=IMP.raw, op=IMP.opt; if(!raw) return; const text=raw.text;
  if(!text.trim()){ impBusy(""); impFail("There is no text to read. Paste the text of a structure file, or choose a file."); return; }
  if(/^AT1\.[A-Za-z0-9+/=\s]+$/.test(text.trim())){ impBusy(""); loadCode(text); return; }      // a setup code pasted here is loaded as a setup
  const opts={name:raw.name,index:op.index}; if(op.assembly) opts.assembly=true; if(op.typeMap) opts.typeMap=op.typeMap;
  const done=s=>{ IMP.job=null; impBusy(""); const n0=UNDO.length;
    try{ impGot(s); }catch(e){ try{ if(UNDO.length>n0) undoRun(); }catch(_){} impFail("That structure could not be shown, so the scene was put back as it was. The file may be damaged."); } };
  if(IMP.job){ try{ IMP.job.terminate(); }catch(e){} IMP.job=null; }
  if(text.length>IMP_WORKER&&window.Worker){
    try{ const w=new Worker(URL.createObjectURL(new Blob(["const IO=("+ioLib.toString()+")();onmessage=e=>{postMessage(IO.parse(e.data.text,e.data.opts));};"],{type:"text/javascript"})));
      IMP.job=w; impBusy("Reading "+ioClean(raw.name)+" ("+ioNum(text.length/1e6,1)+" MB)…");
      w.onmessage=e=>{ w.terminate(); done(e.data); }; w.onerror=()=>{ w.terminate(); impBusy("Reading "+ioClean(raw.name)+"…"); setTimeout(()=>done(IO.parse(text,opts)),30); };
      w.postMessage({text,opts}); return; }catch(e){ IMP.job=null; }
  }
  done(IO.parse(text,opts));
}
$("impCancel").onclick=()=>{ if(IMP.job){ try{ IMP.job.terminate(); }catch(e){} IMP.job=null; } if(IMP.fetch){ try{ IMP.fetch.abort(); }catch(e){} } impBusy(""); say("Import cancelled."); };
function impGot(s){
  const raw=IMP.raw, op=IMP.opt, fmt=IO.FORMAT_NAMES[s.format]||"structure";
  if(s.format==="scene"){ let ps=null; try{ ps=IO.parseScene(raw.text); }catch(e){}      // a scene saved by this page: its setup brings the settings back too
    const hasSetup=!!(ps&&ps.scene&&typeof ps.scene.setup==="string"&&/^AT1\./.test(ps.scene.setup)), atomsOK=!s.error&&Array.isArray(s.atoms)&&s.atoms.length>0;
    if(atomsOK&&hasSetup&&loadCode(ps.scene.setup,"Scene file loaded with its settings.")){ IMP.last=null; impInfoUI(); return; }
    if(!atomsOK){ impFail("This scene file is damaged: "+(s.error?String(s.error).replace(/\.$/,"")+". ":"it holds no readable list of atoms. ")+"The scene on screen was left as it is."); openImp(); return; }      // nothing on screen is touched unless the file's atoms are whole
    if(hasSetup) s.warnings=(s.warnings||[]).concat(["The settings saved in this scene file could not be read, so only its atoms were imported."]); }
  if(s.error){ IMP.last={s,error:s.error,types:s.meta&&s.meta.unmappedTypes}; say(s.error,{bad:true}); impInfoUI(); openImp(); return; }
  const n=s.atoms.length;
  if(n>IMP_MAX){ impFail("That file holds "+fmtCount(n)+" atoms, more than this page can show (limit "+fmtCount(IMP_MAX)+")."); return; }
  const d=IO.describe(s), sug=d.suggest.mode==="sandbox"?"molecule":d.suggest.mode; let mode=op.as||sug; if(mode==="crystal"&&!s.cell) mode=sug;
  const it=impRegister(s,{mode,file:raw.name,via:raw.via});
  if(IMP.last&&IMP.last.it&&IMP.last.raw===raw&&IMP.last.it!==it) IMP.last.it.hidden=true;      // the same file read again with other choices replaces its entry in the list
  it.hidden=false; it.via=raw.via; IMP.last={s,d,it,raw,sug}; impListUI(); impShow(it,true); impInfoUI();
}
function impShow(it,fresh){
  const s=it.s, n=s.atoms.length, set={}; let how;
  if(it.kind==="xtal"){ let k=3; while(k>1&&n*k*k*k>6000) k--; set.cells=k; how="a crystal: its unit cell repeated "+k+" × "+k+" × "+k+" (Cells per side, under Crystal, changes that)"; }
  else if(it.kind==="bio") how=n>6000?"a fixed structure, drawn with a few points for each atom":"a fixed structure";
  else{ if(!it.noH) set.bond=true; how=""; }
  loadScene({kind:it.kind,id:it.id},{set,name:it.short});
  const mw=it.kind==="mol"?molWhyNot():""; if(!how) how=mw?"separate atoms":"a molecule, solved as a whole ("+molSetup().label+")";      // the method and basis set chosen under Method decide what can be solved
  if(fresh){ const why=simWhy(), extra=it.kind==="mol"&&mw?" It is not solved as a whole because "+mw+".":"";
    say("Imported "+it.short+": "+fmtCountOf(n,"atom","atoms")+", shown as "+how+"."+extra+(why&&nAtoms>1?" Forces are not offered: "+why+".":"")+" Not verified.",{act:"Undo",run:undoRun}); }
}
const IMP_AS={molecule:"Molecule",crystal:"Crystal",life:"Fixed structure"}, IMP_UNIT={xyz:"Frame",pdb:"Model",mmcif:"Model",sdf:"Record",cif:"Data block"};
function impInfoUI(){
  const L=IMP.last, el=$("impInfo"); if(!L){ el.hidden=true; setHTML(el,""); return; } el.hidden=false;
  if(L.error&&!L.it){ let h=`<p class="prose" style="color:var(--down)">${esc(L.error)}</p>`;
    if(L.types&&L.types.length) h+=`<div class="row"><span class="label wide">Element of each atom type</span><input class="field grow" id="impTypes" aria-label="Element of each atom type" placeholder="${esc(L.types.map((t,i)=>t+"="+["Na","Cl","O","H"][i%4]).join(" "))}" autocomplete="off" spellcheck="false"><button class="btn" data-impdo="types">Read again</button></div><p class="prose">This LAMMPS file does not say which element each atom type is. Type one pair for each type, such as 1=Na 2=Cl.</p>`;
    setHTML(el,h); return; }
  const {s,d,it,sug}=L, op=IMP.opt, m=s.meta||{}, kv=[], row=(a,b)=>kv.push(`<span>${a}</span><span>${b}</span>`), unit=IMP_UNIT[s.format];
  row("Source",esc(it.file)+(it.via?" · "+esc(it.via):"")); row("Format",esc(it.format)); row("Name",esc(it.title));
  row("Atoms",fmtCount(d.nAtoms)+(d.formula&&d.formula.length<=40?" · "+(impItem()===it&&it.kind==="mol"?formulaHTML():esc(d.formula).split(" ").map(t=>t.replace(/\d+$/,m=>"<sub>"+m+"</sub>")).join("")):"")); row("Size",d.size.map(v=>ioNum(v,1)).join(" × ")+" Å");
  if(d.isBio) row("Chains",fmtCountOf(d.polymerResidues,"residue","residues")+" in "+fmtCountOf(d.polymerChains||1,"chain","chains"));
  if(s.cell) row("Unit cell",esc(cellText(s.cell).replace(/^cell /,"")));
  if(m.symops) row("Symmetry",fmtCountOf(m.sites||0,"atom site","atom sites")+" × "+fmtCountOf(m.symops,"operator","operators")+" listed in the file");
  let h=`<div class="kv">${kv.join("")}</div>`;
  if(unit&&m.count>1) h+=`<div class="row"><span class="label">${unit}</span><span class="seg"><button class="btn" data-impdo="prev" title="The ${unit.toLowerCase()} before" ${op.index<=0?"disabled":""}>Back</button><button class="btn" data-impdo="next" title="The next ${unit.toLowerCase()}" ${op.index>=m.count-1?"disabled":""}>Next</button></span><span class="help grow">${op.index+1} of ${fmtCount(m.count)} in the file</span></div>`;
  if(m.assemblies&&m.assemblies.length&&/^(pdb|mmcif)$/.test(s.format)) h+=`<div class="row"><span class="label">Assembly</span><button class="btn btn-toggle ${op.assembly?"on":""}" data-impdo="asm" aria-pressed="${!!op.assembly}" title="Biological assembly · build the complete assembly from the copies the file describes">Biological assembly</button><span class="help grow">${op.assembly?"built from the file's symmetry copies":fmtCountOf(m.assemblies[0].copies||1,"copy","copies")+" described in the file"}</span></div>`;
  h+=`<div class="row"><span class="label">Show as</span><span class="seg">${["molecule","crystal","life"].map(k=>`<button class="btn ${it.mode===k?"on":""}" data-impas="${k}" aria-pressed="${it.mode===k}" ${k==="crystal"&&!s.cell?'disabled title="Crystal · the file gives no repeating cell"':`title="${IMP_AS[k]}${k===sug?" · suggested for this file":""}"`}>${IMP_AS[k]}</button>`).join("")}</span></div>`;
  { let why=d.suggest.why.replace("shown as a measured structure","shown as a fixed structure").replace("in the sandbox","under Molecule");
    if(it.kind==="mol"){ const here=impItem()===it, mw=here?molWhyNot():"";      // what the page itself decided, from the method and basis set chosen now: the same source as the message
      why=!here?"Shown under Molecule.":mw?"Shown as separate atoms under Molecule, because "+mw+".":"Solved as a whole under Molecule ("+molSetup().label+")."; }
    h+=`<p class="prose">${esc(why)}</p>`; }
  const warn=(s.warnings||[]).concat(it.notes||[]); if(s.meta&&s.meta.volume) warn.push("The grid of values in the cube file is not drawn; only its atoms are shown.");
  if(it.noH) warn.push("The file lists no hydrogen atoms, so the structure is incomplete: it is not solved as a whole and forces are not offered.");
  if(warn.length) h+=`<ul class="prose iolist">${warn.slice(0,8).map(w=>"<li>"+esc(w)+"</li>").join("")}${warn.length>8?"<li>and "+(warn.length-8)+" more notes of the same kind</li>":""}</ul>`;
  h+=`<p class="prose"><b>Imported, not verified.</b> ${esc(it.prov)}</p>`;
  setHTML(el,h);
}
$("impInfo").addEventListener("click",e=>{ const b=e.target.closest("[data-impdo],[data-impas]"); if(!b||b.disabled||!IMP.raw) return; const op=IMP.opt;
  if(b.dataset.impas){ op.as=b.dataset.impas; impParse(); return; }
  const k=b.dataset.impdo; if(k==="prev"){ op.index=Math.max(0,op.index-1); impParse(); } else if(k==="next"){ op.index++; impParse(); } else if(k==="asm"){ op.assembly=!op.assembly; impParse(); }
  else if(k==="types"){ const map={}; let bad=""; String($("impTypes").value).split(/[\s,;]+/).filter(Boolean).forEach(t=>{ const m=/^([^=:]+)[=:]([A-Za-z]{1,2})$/.exec(t); if(m&&IO.symbolToZ(m[2])) map[m[1]]=m[2][0].toUpperCase()+m[2].slice(1).toLowerCase(); else bad=t; });
    if(bad||!Object.keys(map).length){ say("Type one pair for each atom type, such as 1=Na 2=Cl."+(bad?" “"+ioClean(bad)+"” is not a pair this page understands.":""),{bad:true}); return; } op.typeMap=map; impParse(); } });
$("impInfo").addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.id==="impTypes"){ const b=$("impInfo").querySelector('[data-impdo="types"]'); if(b) b.click(); } });
function openImp(){ openSection("imp"); }
$("impBtn").onclick=openImp; $("impMore").onclick=()=>{ openImp(); try{ $("impText").focus({preventScroll:true}); }catch(e){} };
$("impOpen").onclick=$("impFileBtn").onclick=()=>$("impFile").click();
$("impFile").onchange=e=>{ const f=e.target.files&&e.target.files[0]; e.target.value=""; if(f) impFile(f); };
$("impRead").onclick=()=>impText($("impText").value,{name:"pasted text"});
/* fetch by identifier: a convenience only. It needs a network connection and a server that allows it; when either is missing the message says what to do instead. */
const IMP_SRC={
  pdb:{name:"the Protein Data Bank",hint:"four characters, such as 1CRN",ok:v=>/^[0-9][A-Za-z0-9]{3}$/.test(v),bad:"A Protein Data Bank entry ID has four characters and starts with a digit, such as 1CRN.",
    url:v=>"https://files.rcsb.org/download/"+v.toUpperCase()+".cif",file:v=>v.toUpperCase()+".cif",via:v=>"fetched from the Protein Data Bank, entry "+v.toUpperCase()},
  pubchem:{name:"PubChem",hint:"a compound number (CID), such as 2244",ok:v=>/^[0-9]{1,10}$/.test(v),bad:"A PubChem compound number (CID) is a whole number, such as 2244.",
    url:v=>"https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/"+v+"/SDF?record_type=3d",file:v=>"pubchem-"+v+".sdf",via:v=>"fetched from PubChem, compound "+v+"; a 3D shape computed by PubChem, not a measurement"}
};
function impSrcUI(){ document.querySelectorAll("[data-impsrc]").forEach(b=>{ const on=b.dataset.impsrc===IMP.src; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); }); $("impId").placeholder=IMP_SRC[IMP.src].hint; }
document.querySelectorAll("[data-impsrc]").forEach(b=>b.onclick=()=>{ IMP.src=b.dataset.impsrc; impSrcUI(); });
$("impId").addEventListener("keydown",e=>{ if(e.key==="Enter") $("impFetch").click(); });
$("impFetch").onclick=()=>{
  const src=IMP_SRC[IMP.src], v=$("impId").value.trim(); if(!src.ok(v)){ say(src.bad,{bad:true}); return; }
  const offline="Download the file yourself and use Choose a file: importing from a file works without a network.";
  if(typeof fetch!=="function"||typeof AbortController==="undefined"){ impFail("This browser cannot fetch from "+src.name+". "+offline); return; }
  if(IMP.fetch){ try{ IMP.fetch.abort(); }catch(e){} } const ac=IMP.fetch=new AbortController(), timer=setTimeout(()=>ac.abort(),20000);
  impBusy("Fetching "+v+" from "+src.name+"…");
  fetch(src.url(v),{signal:ac.signal,credentials:"omit",cache:"no-store"}).then(r=>{ if(!r.ok) throw {status:r.status}; return r.text(); })
    .then(text=>{ clearTimeout(timer); IMP.fetch=null; impText(text,{name:src.file(v),via:src.via(v)}); },
      err=>{ clearTimeout(timer); const mine=IMP.fetch===ac; IMP.fetch=null; if(!mine) return; impBusy("");
        impFail(err&&err.status===404?src.name[0].toUpperCase()+src.name.slice(1)+" has no entry "+ioClean(v)+(IMP.src==="pubchem"?", or no 3D shape for it":"")+".":err&&err.status?"The server of "+src.name+" answered with an error ("+err.status+"). "+offline:"Could not reach "+src.name+": there is no network connection, or this page is not allowed to use it here. "+offline); });
};
/* drop a file anywhere on the page; drop text on the view; paste a file or the text of one when no field has the focus */
{ let depth=0; const hint=$("dropHint"), has=(e,t)=>!!e.dataTransfer&&[].slice.call(e.dataTransfer.types||[]).indexOf(t)>=0, mine=e=>has(e,"Files")||(has(e,"text/plain")&&!anyField(e.target)&&view.contains(e.target));
  document.addEventListener("dragenter",e=>{ if(!mine(e)) return; e.preventDefault(); depth++; hint.classList.add("show"); });
  document.addEventListener("dragover",e=>{ if(!mine(e)) return; e.preventDefault(); try{ e.dataTransfer.dropEffect="copy"; }catch(_){} });
  document.addEventListener("dragleave",e=>{ if(depth>0&&--depth===0) hint.classList.remove("show"); });
  document.addEventListener("drop",e=>{ depth=0; hint.classList.remove("show"); if(!mine(e)) return; e.preventDefault();
    const f=e.dataTransfer.files&&e.dataTransfer.files[0]; if(f){ impFile(f); return; } const t=e.dataTransfer.getData("text/plain"); if(t&&t.trim()) impText(t,{name:"dropped text"}); });
  document.addEventListener("paste",e=>{ if(anyField(e.target)||!e.clipboardData) return; const f=e.clipboardData.files&&e.clipboardData.files[0]; if(f){ e.preventDefault(); impFile(f); return; }
    const t=e.clipboardData.getData("text/plain")||""; if(t.trim().length<8) return;
    if(/^AT1\./.test(t.trim())||IO.detectFormat(t)!=="unknown"){ e.preventDefault(); impText(t,{name:"pasted text"}); }
    else if(t.length>40) say("The pasted text is not a structure file this page can read (XYZ, PDB, mmCIF, CIF, MOL, SDF, LAMMPS data, cube).",{bad:true}); }); }

/* ---------- export ---------- */
const EXP={px:0,cap:true,light:false,rec:30,id:0,busy:null,out:null,recOn:null};
let FRAMED=false; try{ FRAMED=window.self!==window.top; }catch(e){ FRAMED=true; }      // inside another page (an artifact viewer, an embed): downloads may be blocked without a word
const ioBytes=n=>n>=1e6?ioNum(n/1e6,1)+" MB":n>=1000?ioNum(n/1000,0)+" kB":n+" bytes";
/* what is on screen, in words: every exported file carries these */
function geomState(){ const r=S.recipe, M=r.kind==="mol"?MOLS[r.id]:null, bx=bioOf(), out=[];
  const edited=M?!(M.g.length===S.groups.length&&M.g.every((x,i)=>S.groups[i]&&S.groups[i].Z===x[0]&&S.groups[i].sites.length===x[2].length)):r.kind==="xtal"?recipeEdited()||(XTAL[r.id]&&XTAL[r.id].imp?nAtoms!==XTAL[r.id].imp.s.atoms.length*impCells(XTAL[r.id].imp,S.cells)**3:false):bx?bioEdited(bx):false;
  if(edited) out.push("edited since it was loaded"); if(Math.abs(S.spacing-1)>1e-6) out.push("spacing scaled ×"+ioNum(S.spacing,2));
  if(SIM.on||SIM.resume||SIM.time>0||r.kind==="custom"&&r.start) out.push("after simulated motion"+(SIM.time>0?" ("+fmtTime(SIM.time*DER.fsPerAu)+")":""));
  return out; }
function provNow(){
  const kind=sceneKind(), it=impItem(), r=S.recipe, bx=bioOf(), st=geomState(), lda="Kohn–Sham density-functional theory, "+atomMethod(null,true)+", solved by Atom Terminal";
  let method, basis="", source, forces="", short;
  if(kind==="atom") method="single atoms: "+lda;
  else if(molShown()){ if(MOL.res.label) method=MOL.res.label+", solved by Atom Terminal"; else{ method="restricted Hartree–Fock, solved by Atom Terminal"; basis="STO-3G"; } }
  else method="each atom drawn with its own electron cloud ("+lda+"); the structure is not solved as a whole";
  if(SIM.on||SIM.trace.length>1) forces=SIM.mode==="quantum"?(MOL.res&&MOL.res.label?"quantum forces: derivatives of the "+molLabel(MOL.res)+" energy":"quantum forces from Hartree–Fock energy differences"):(SIM.plan&&SIM.plan.id?"forces from a published model, run by Atom Terminal: "+SIM.plan.entry.provenance.replace(/^Published model: /,"").replace(/\.$/,""):"pair forces from the overlap of the atoms' electron clouds (Gordon–Kim model)"+(SIM.chem&&canBond()?" plus an estimated bond model":""));
  if(it){ source=it.prov; short="imported from "+it.file+", not verified"; }
  else if(r.kind==="mol"&&MOLS[r.id]&&MOLS[r.id].calc){ const M=MOLS[r.id]; source="built-in geometry computed with "+M.calc+" ("+(M.src||M.calc)+"); not measured"; short="computed geometry ("+M.calc+"), not measured"; }
  else if(r.kind==="mol"&&MOLS[r.id]&&MOLS[r.id].prov){ source="built-in geometry: "+MOLS[r.id].prov; short=MOLS[r.id].prov; }      // C60: built from its two measured bond lengths
  else if(r.kind==="mol"){ source="built-in geometry at measured bond lengths and angles"; short="measured bond lengths and angles"; }
  else if(r.kind==="custom"&&r.opt){ source="geometry optimised by Atom Terminal on the "+r.opt.label+" energy surface; computed, not measured"; short="geometry optimised here ("+r.opt.label+"), not measured"; }
  else if(r.kind==="xtal"){ source="built-in lattice at its measured lattice constant"; short="measured lattice constant"; }
  else if(r.kind==="bio"&&bx){ source="measured structure"+(bx.src?": "+bx.src:""); short="measured structure"+(bx.src?", "+bx.src.split(",")[0]:""); }
  else if(r.kind==="box"){ source="atoms placed at random in a box by Atom Terminal"; short="random start in a box"; }
  else if(r.kind==="row"){ source="separate atoms side by side; no molecular geometry"; short="separate atoms"; }
  else{ source="atoms arranged by hand in Atom Terminal"; short="arranged by hand"; }
  if(st.length){ source+=" Positions now: "+st.join(", ")+"."; short+="; "+st.join(", "); }
  return {scene:sceneTitle||"Scene",detail:$("qCfg").textContent.trim(),kind,method,basis,forces,source,short,note:altered()?"physical constants changed from their real values":"",
    line:(method+(basis?", "+basis+" basis":"")+(forces?"; "+forces:"")).replace(/\s+/g," ")}; }
/* the atoms on screen as a structure record in ångströms. An untouched imported structure keeps everything its file said (names, residues, bonds, cell). */
function sceneStruct(){
  if(SIM.on&&SIM.X) SIM.atoms.forEach((a,i)=>{ a.p[0]=SIM.X[i*3]; a.p[1]=SIM.X[i*3+1]; a.p[2]=SIM.X[i*3+2]; });
  const it=impItem(), pv=provNow(), pristine=it&&!geomState().length;
  if(pristine){ const k=it.kind==="xtal"?impCells(it,S.cells):1, s=it.kind==="xtal"?(k>1?IO.supercell(it.s,[k,k,k]):it.s):IO.centre(it.s0), o=Object.assign({},s,{title:pv.scene});
    if(it.kind!=="xtal"&&o.cell){ delete o.cell; }      // shown as a molecule or fixed structure, the atoms were moved to the centre: the file's cell would no longer hold them where it says
    return o; }
  const s={title:pv.scene,format:"scene",atoms:[],warnings:[],meta:{}};
  S.groups.forEach(g=>g.pos.forEach(p=>{ const a={Z:g.Z,x:p[0]*A0,y:p[1]*A0,z:p[2]*A0}; if(g.q) a.charge=g.q; s.atoms.push(a); }));
  return s; }
/* one conventional cell of a built-in cubic lattice, for a CIF */
function builtinCell(){ const r=S.recipe, X=r.kind==="xtal"?XTAL[r.id]:null; if(!X||X.imp||!X.a||!X.basis||X.alloy||geomState().length) return null;
  const s={title:X.name,format:"scene",atoms:[],warnings:[],meta:{},cell:IO.cellFromParams(X.a,X.a,X.a,90,90,90)}; X.basis.forEach((B,i)=>B.forEach(b=>{ const a={Z:S.groups[i].Z,x:b[0]*X.a,y:b[1]*X.a,z:b[2]*X.a}; if(S.groups[i].q) a.charge=S.groups[i].q; s.atoms.push(a); })); return s; }
/* send a file to the downloads, and keep it at hand: where the download is blocked, Copy and the text or picture shown here still work */
function expSend(){ const o=EXP.out; if(!o) return false; try{ const a=document.createElement("a"); a.href=o.url; a.download=o.name; a.rel="noopener"; document.body.appendChild(a); a.click(); a.remove(); return true; }catch(e){ return false; } }
function deliver(o){ // {name, what, text | blob, mime, note}
  if(EXP.out&&EXP.out.url) try{ URL.revokeObjectURL(EXP.out.url); }catch(e){}
  o.blob=o.blob||new Blob([o.text],{type:o.mime||"text/plain"}); o.url=URL.createObjectURL(o.blob); o.kind=o.text!==undefined?"text":/^image\//.test(o.blob.type)?"image":"video"; EXP.out=o;
  o.sent=expSend(); o.open=FRAMED||!o.sent; expOutUI(); openSection("exp"); try{ $("expOut").scrollIntoView({block:"nearest"}); }catch(e){}
  say(o.sent?o.what+" saved as "+o.name+(FRAMED?", if this viewer allows downloads; it is also under Export.":"."):"This browser could not start a download. "+o.what+" is under Export, to copy.",{bad:!o.sent}); }
function expOutUI(){
  const o=EXP.out, box=$("expOut"); box.hidden=!o; if(!o) return; const text=o.kind==="text", big=text&&o.text.length>300000, noun=o.kind==="image"?"picture":o.kind==="video"?"video":"text";
  setText($("expOutMsg"),(o.sent?o.what+(FRAMED?" handed to the browser to download as ":" sent to your downloads as ")+o.name+" ("+ioBytes(o.blob.size)+"). ":"This browser could not start a download of "+o.name+". ")+(o.note?o.note+" ":"")+
    (FRAMED?"This page is running inside another page, which can block downloads without saying so. If no file arrived, "+(o.kind==="video"?"play the video below and save it from its menu.":"use Copy, or take the "+noun+" below."):
      o.kind==="video"?"If no file arrived, Show the video and save it from its menu.":"If no file arrived, the download was blocked: use Copy"+(text?" or Show the text.":", or Show the picture and save it from its menu.")));
  $("expCopy").hidden=o.kind==="video"; setText($("expCopy"),text?"Copy text":"Copy picture"); setText($("expShow"),o.open?"Hide the "+noun:"Show the "+noun);
  const ta=$("expText"), im=$("expImg"), vd=$("expVid"); ta.hidden=!(text&&o.open); im.hidden=!(o.kind==="image"&&o.open); vd.hidden=!(o.kind==="video"&&o.open);
  if(!ta.hidden){ const v=big?o.text.slice(0,300000)+"\n… the first 300,000 characters are shown; Copy text takes all "+fmtCount(o.text.length)+".":o.text; if(ta.value!==v) ta.value=v; } else ta.value="";
  if(!im.hidden){ if(im.src!==o.url) im.src=o.url; } else im.removeAttribute("src");
  if(!vd.hidden){ if(vd.src!==o.url) vd.src=o.url; } else{ try{ vd.pause(); }catch(e){} vd.removeAttribute("src"); }
}
$("expShow").onclick=()=>{ if(EXP.out){ EXP.out.open=!EXP.out.open; expOutUI(); } };
$("expOutX").onclick=()=>{ if(EXP.out&&EXP.out.url) try{ URL.revokeObjectURL(EXP.out.url); }catch(e){} EXP.out=null; expOutUI(); };
$("expAgain").onclick=()=>{ if(!EXP.out) return; EXP.out.sent=expSend(); expOutUI(); };
$("expCopy").onclick=()=>{ const o=EXP.out; if(!o) return;
  if(o.kind==="image"){ const no=()=>{ o.open=true; expOutUI(); say("This browser would not copy the picture. It is shown under Export: press and hold or right-click it to save or copy it.",{bad:true}); };
    try{ navigator.clipboard.write([new ClipboardItem({[o.blob.type]:o.blob})]).then(()=>say("Picture copied."),no); }catch(e){ no(); } return; }
  const done=()=>say(o.what+" copied as text ("+fmtCount(o.text.length)+" characters)."), old=()=>{ o.open=true; expOutUI(); const ta=$("expText"); let ok=false; try{ ta.value=o.text; ta.focus(); ta.select(); ok=document.execCommand("copy"); }catch(e){} if(ok) done(); else say("The text is shown under Export, selected: copy it from there."); };
  try{ navigator.clipboard.writeText(o.text).then(done,old); }catch(e){ old(); } };
const expName=(suffix,ext)=>IO.fileName((sceneTitle||"atom-terminal")+(suffix?"-"+suffix:""),"x").replace(/\.x$/,"."+ext);
const expStamp=()=>new Date().toISOString().slice(0,19)+"Z";
const ioAscii=t=>String(t).replace(/[–—]/g,"-").replace(/·/g,"-").replace(/Å/g,"A").replace(/×/g,"x").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,"...").replace(/[^\x20-\x7e\n]/g,"?");      // the old file formats are plain ASCII
const ioWrap=(lines,w)=>{ const o=[]; lines.forEach(l=>{ let cur=""; l.split(" ").forEach(x=>{ if(cur&&(cur+" "+x).length>w){ o.push(cur); cur="  "+x; } else cur=cur?cur+" "+x:x; }); if(cur) o.push(cur); }); return o; };
/* ---- picture: the view is drawn once more, at the size asked for, and read back in the same breath, so the drawing buffer never has to be kept between frames ---- */
function shot(W){
  if(!gl) return null; const d0=dpr, cw=canvas.width, ch=canvas.height; let lim=4096; try{ const mv=gl.getParameter(gl.MAX_VIEWPORT_DIMS); lim=Math.min(8192,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||4096,mv?Math.min(mv[0],mv[1]):4096); }catch(e){}
  let w=W||cw, h=Math.max(1,Math.round(w*ch/cw)); if(Math.max(w,h)>lim){ const f=lim/Math.max(w,h); w=Math.floor(w*f); h=Math.floor(h*f); }
  const k=w/cw, c=document.createElement("canvas"); let ok=true;
  try{ if(k!==1){ canvas.width=w; canvas.height=h; gl.viewport(0,0,w,h); dpr=d0*k; PXK=k; if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h) ok=false; }
    if(ok){ draw(); c.width=w; c.height=h; c.getContext("2d").drawImage(canvas,0,0); } }catch(e){ ok=false; }
  if(k!==1){ canvas.width=cw; canvas.height=ch; gl.viewport(0,0,cw,ch); dpr=d0; PXK=1; } draw(); dirty=true;
  return ok?{c,w,h,k:w/vw}:null; }
/* the atom labels of a small scene, drawn as the view shows them; k = picture pixels for each CSS pixel of the view */
function tagsDraw(x,k,light){ const fs=Math.max(9,Math.round(11*k)), fam=getComputedStyle(document.body).fontFamily||"monospace"; x.font=fs+"px "+fam; x.textAlign="center"; x.textBaseline="middle";
  for(const e of tagEls){ if(e.t.style.display==="none") continue; const t=e.t.textContent, px=parseFloat(e.t.style.left)*k, py=parseFloat(e.t.style.top)*k; if(!isFinite(px+py)) continue; const tw=x.measureText(t).width+Math.round(8*k), th=Math.round(fs*1.5);
    x.fillStyle=light?"rgba(255,255,255,.85)":"rgba(16,24,35,.88)"; x.fillRect(px-tw/2,py-th,tw,th); x.strokeStyle=light?"#7b8798":"#2a3a50"; x.lineWidth=Math.max(1,Math.round(k)); x.strokeRect(px-tw/2,py-th,tw,th); x.fillStyle=light?"#11151c":"#d6dee9"; x.fillText(t,px,py-th/2); }
  x.textAlign="left"; }
/* the caption strip under a picture or a video frame: scene, method, source and the scale bar. It is drawn below y = h and is capStripH(k) tall. */
const capStripH=k=>{ const fs=Math.max(10,Math.round(12*k)); return Math.round(10*k)*2+Math.round(fs*1.45)*3; };
function capStripDraw(y,w,h,k,light,pv){ const fs=Math.max(10,Math.round(12*k)), pad=Math.round(10*k), lh=Math.round(fs*1.45), H=pad*2+lh*3;
  y.fillStyle=light?"#ffffff":"#0b1017"; y.fillRect(0,h,w,H); y.fillStyle=light?"#c9d1dc":"#1b2636"; y.fillRect(0,h,w,Math.max(1,Math.round(k)));
  const ink=light?"#11151c":"#d6dee9", dim=light?"#4a5668":"#8c9bae", fam=getComputedStyle(document.body).fontFamily||"monospace"; y.textBaseline="top"; y.textAlign="left";
  const bar=parseFloat($("scaleBar").style.width)||0, barTxt=$("scaleTxt").textContent, rightW=Math.max(bar*k,0)+pad;
  const fit=(t,max)=>{ if(y.measureText(t).width<=max) return t; let a=t; while(a.length>4&&y.measureText(a+"…").width>max) a=a.slice(0,-1); return a+"…"; };
  y.font="500 "+fs+"px "+fam; y.fillStyle=ink; y.fillText(fit(pv.scene+(pv.detail?" · "+pv.detail:""),w-2*pad-rightW-pad),pad,h+pad);
  y.font=fs+"px "+fam; y.fillStyle=dim; y.fillText(fit("Method: "+pv.line,w-2*pad),pad,h+pad+lh); y.fillText(fit("Source: "+pv.short+(pv.note?" · "+pv.note:"")+" · Atom Terminal",w-2*pad),pad,h+pad+2*lh);
  if(bar>0){ y.fillStyle=ink; y.fillRect(w-pad-bar*k,h+pad+Math.round(fs*0.9),bar*k,Math.max(2,Math.round(2*k))); y.textAlign="right"; y.fillStyle=dim; y.fillText(barTxt,w-pad,h+pad-Math.round(fs*0.25)); y.textAlign="left"; } }
function expPicture(){
  if(!gl){ say("This browser could not start WebGL, so there is no picture of the view to save.",{bad:true}); return; }
  let sh=shot(EXP.px), small=false; if(!sh&&EXP.px){ sh=shot(0); small=true; } if(!sh){ say("The view could not be read back as a picture in this browser.",{bad:true}); return; }
  const {c,w,h,k}=sh, x=c.getContext("2d"), pv=provNow(), light=EXP.light;
  if(light){ const im=x.getImageData(0,0,w,h), p=im.data; for(let i=0;i<p.length;i+=4){ const r=Math.max(0,p[i]-5), g=Math.max(0,p[i+1]-8), b=Math.max(0,p[i+2]-13), add=255-Math.max(r,g,b)-Math.min(r,g,b); p[i]=r+add; p[i+1]=g+add; p[i+2]=b+add; } x.putImageData(im,0,0); }   // lightness inverted, hue kept
  tagsDraw(x,k,light);
  let out=c;
  if(EXP.cap){ const H=capStripH(k); out=document.createElement("canvas"); out.width=w; out.height=h+H; const y=out.getContext("2d");
    y.fillStyle=light?"#ffffff":"#0b1017"; y.fillRect(0,0,w,h+H); y.drawImage(c,0,0); capStripDraw(y,w,h,k,light,pv); }
  const note=(small?"This browser could not draw the view at "+EXP.px+" pixels, so the picture is at screen size. ":"")+out.width+" × "+out.height+" pixels"+(light?", light background: lightness is inverted and hues are kept, so bright cores print dark.":".");
  try{ out.toBlob(b=>{ if(!b){ say("This browser could not make a PNG of the view.",{bad:true}); return; } deliver({name:expName(light?"figure":"",EXP.px?"png":"png"),what:"Picture",blob:b,note}); },"image/png"); }catch(e){ say("This browser could not make a PNG of the view.",{bad:true}); }
}
$("expPng").onclick=expPicture;
document.querySelectorAll("[data-px]").forEach(b=>b.onclick=()=>{ EXP.px=+b.dataset.px; ioUI(); });
$("expCap").onclick=()=>{ EXP.cap=!EXP.cap; ioUI(); }; $("expLight").onclick=()=>{ EXP.light=!EXP.light; ioUI(); };
/* ---- video: the browser's own recorder. Each frame is the view as it is drawn, copied to a second canvas with the atom labels and (Caption strip on)
        the same strip of scene, method, source and scale bar as a picture, so a clip says what it shows. Where that canvas cannot be recorded, the view alone is. ---- */
const REC_TYPE=(()=>{ if(!canvas.captureStream||typeof MediaRecorder==="undefined") return null; const ok=t=>{ try{ return MediaRecorder.isTypeSupported(t); }catch(e){ return false; } };
  for(const t of ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"]) if(ok(t)) return {mime:t,ext:"webm",name:"WebM"}; if(ok("video/mp4")) return {mime:"video/mp4",ext:"mp4",name:"MP4"}; return null; })();
function recStop(){ const R=EXP.recOn; if(!R) return; clearInterval(R.tick); try{ if(R.rec.state!=="inactive") R.rec.stop(); }catch(e){ recEnd(); } }
function recEnd(){ const R=EXP.recOn; if(!R) return; EXP.recOn=null; clearInterval(R.tick); try{ R.stream.getTracks().forEach(t=>t.stop()); }catch(e){} $("recBadge").classList.remove("show"); ioUI();
  const blob=new Blob(R.chunks,{type:REC_TYPE.mime.split(";")[0]}); if(!blob.size){ say("The recording came out empty: this browser did not deliver any video from the view.",{bad:true}); return; }
  deliver({name:expName("",REC_TYPE.ext),what:"Video",blob,note:ioNum((performance.now()-R.t0)/1000,1)+" s of the view as it was drawn"+(R.plain?"":", with its atom labels"+(R.cap?" and the caption strip":""))+", "+R.w+" × "+R.h+" pixels, "+REC_TYPE.name+"."}); }
function recStart(){
  if(!REC_TYPE||!gl){ say("This browser cannot record the view: it offers no video recorder for a canvas. Use a screen recorder instead.",{bad:true}); return; }
  try{ const cap=EXP.cap, k=canvas.width/Math.max(1,vw), comp=document.createElement("canvas"); let cx=null, plain=false; comp.width=canvas.width; comp.height=canvas.height+(cap?capStripH(k):0);
    try{ cx=comp.getContext("2d"); if(!comp.captureStream) cx=null; }catch(e){ cx=null; } if(!cx) plain=true;
    const frame=()=>{ if(plain) return; try{ draw(); cx.drawImage(canvas,0,0); tagsDraw(cx,k,false); if(cap) capStripDraw(cx,comp.width,canvas.height,k,false,provNow()); }catch(e){} };      // drawn and copied in one breath, as for a picture: the view's buffer is not kept between frames
    frame(); const stream=(plain?canvas:comp).captureStream(30), rec=new MediaRecorder(stream,{mimeType:REC_TYPE.mime,videoBitsPerSecond:8e6}), R={stream,rec,chunks:[],t0:performance.now(),limit:EXP.rec,plain,cap:cap&&!plain,w:plain?canvas.width:comp.width,h:plain?canvas.height:comp.height};
    rec.ondataavailable=e=>{ if(e.data&&e.data.size) R.chunks.push(e.data); }; rec.onstop=recEnd; rec.onerror=()=>{ say("The recording stopped: the browser's recorder reported an error.",{bad:true}); recStop(); };
    R.tick=setInterval(()=>{ dirty=true; frame(); const t=(performance.now()-R.t0)/1000; setText($("recTime"),"Recording · "+Math.floor(t)+" s of "+R.limit+" s"); if(t>=R.limit) recStop(); },33);
    EXP.recOn=R; rec.start(500); setText($("recTime"),"Recording · 0 s of "+R.limit+" s"); $("recBadge").classList.add("show"); ioUI();
    say("Recording the view for up to "+R.limit+" s. Stop is at the bottom of the view and under Export.");
  }catch(e){ EXP.recOn=null; say("This browser would not start recording the view. Use a screen recorder instead.",{bad:true}); }
}
$("expRec").onclick=()=>{ if(EXP.recOn) recStop(); else recStart(); }; $("recStop").onclick=recStop; $("recStop").onpointerdown=e=>e.stopPropagation();
document.querySelectorAll("[data-rec]").forEach(b=>b.onclick=()=>{ EXP.rec=+b.dataset.rec; if(EXP.recOn) EXP.recOn.limit=EXP.rec; ioUI(); });
/* ---- chart data ---- */
function expChart(){
  drawChart(); const c=CH, pv=provNow(), meta=["Atom Terminal · "+pv.scene+(pv.detail?" · "+pv.detail:""),"Method: "+pv.line,"Source: "+pv.source+(pv.note?" · "+pv.note:""),"Exported "+expStamp()]; let columns, rows=[], what, suffix;
  if(!c){ say("There is no chart to export.",{bad:true}); return; }
  if(c.kind==="radial"){ const sp=c.sp; what="Radial density of "+plain(symQ(S.groups[S.active].Z,S.groups[S.active].q)); suffix="radial"; columns=["r (Å)","all electrons (e/Å)"].concat(c.subs.map(s=>s.id+(s.virtual&&!s.occ?" empty, as if 1 e":"")+" (e/Å)"));
    for(let i=c.i0;i<=c.i0+c.n;i++) rows.push([+(sp.r[i]*A0).toPrecision(6),+(sp.tot[i]/A0).toPrecision(6)].concat(c.subs.map(s=>+(c.val(s,i)/A0).toPrecision(6))));
    meta.push("Electrons per ångström of radius, against distance from the nucleus; solved (Kohn–Sham, "+atomMethod(sp.mode,true)+")"); }
  else if(c.kind==="levels"){ const r=c.r, un=moUn(r); what="Orbital energies"; suffix="levels"; columns=["orbital"].concat(un?["spin"]:[],["energy (eV)","electrons","label","made of"]);
    for(const b of (un?[false,true]:[false])) for(let i=0;i<r.n;i++) rows.push([i+1].concat(un?[b?"down":"up"]:[],[+(moEps(r,b)[i]*HA).toFixed(4),i<moNocc(r,b)?(un?1:2):0,moTag(r,i,b),plain(moComp(r,i,b))])); meta.push(r.method==="mp2"?"Hartree-Fock orbital energies of the solved molecule: the reference for the MP2 energy ("+molLabel(r)+"; MP2 corrects the total energy only)":"Orbital energies of the solved molecule ("+molLabel(r)+")"); }
  else if(c.kind==="ir"){ const V=c.V; if(!V){ say("There is no spectrum yet: press Vibrations under Method first, then export it.",{bad:true}); return; } const f=V.f; what="Vibrations and infrared strengths"; suffix="vibrations"; columns=["mode","wavenumber (cm-1)","infrared strength (km/mol)","period (fs)","reduced mass (u)"];
    f.freqs.forEach((v,k)=>rows.push([k+1,+(+v).toFixed(2),f.ir?+(+f.ir[k]).toFixed(3):null,v?+fsOf(v).toFixed(3):null,+(+f.modes[k].reducedMass).toFixed(4)]));
    meta.push("Harmonic vibrations of "+V.label+", computed by Atom Terminal from second derivatives of the energy; unscaled; a negative wavenumber is an imaginary frequency (a saddle point). Infrared strengths: double-harmonic approximation"); }
  else if(c.kind==="trend"){ const P=c.P, u=P.unit?" ("+P.unit+")":""; what="Periodic trend: "+P.name; suffix="trend"; columns=["Z","symbol","element"].concat(P.model?[P.name+", solved"+u]:[],[P.name+", "+P.measName+u]);
    for(let Z=1;Z<=118;Z++){ const m=P.meas(Z); rows.push([Z,SYM[Z-1],NAME[Z-1]].concat(P.model?[+(+P.model(Z)).toPrecision(6)]:[],[m==null?null:m])); } meta.push("Solved: Kohn–Sham, "+atomMethod(null,true)+". "+P.measName[0].toUpperCase()+P.measName.slice(1)+": the reference data built into Atom Terminal; an empty cell means no measurement"); }
  else if(c.kind==="energy"){ const T=SIM.trace; if(T.length<2){ say("The energy trace is empty: press Run first, then export it.",{bad:true}); return; } what="Energy trace"; suffix="energy"; columns=["time (fs)","energy change (eV)"]; const e0=T.e0!==undefined?T.e0:T[0][1]; T.forEach(p=>rows.push([+(+p[0]).toFixed(3),+(p[1]-e0).toFixed(6)]));
    meta.push((SIM.mode==="quantum"?"Total electronic energy":"Interaction energy")+" relative to "+(T.since?"the moment the forces were last changed":"the start of the run")+(T.length>=900?"; the trace keeps the last 900 samples":"")); }
  else if(c.kind==="comp"){ const T=SIM.comp; if(T.length<2){ say("The tally is empty: press Run with Reactions on first, then export it.",{bad:true}); return; } what="Tally over time"; suffix="tally"; columns=["time (fs)"].concat(SIM.compKeys); T.forEach(r=>rows.push([+(+r.t).toFixed(3)].concat(SIM.compKeys.map(k=>r.c[k]||0))));
    meta.push("How many of each atom or bonded group exist; bonds follow the estimated bond model"); }
  else{ say("This chart has no data to export.",{bad:true}); return; }
  deliver({name:expName(suffix,"csv"),what:what+" (CSV)",text:IO.writeCSV({columns,rows},{comments:meta}),mime:IO.MIME.csv,note:fmtCountOf(rows.length,"row","rows")+"; lines starting with # say what the numbers are."});
}
$("expCsv").onclick=expChart;
/* ---- the scene as JSON, with provenance ---- */
function expScene(){
  const pv=provNow(), g=S.groups[S.active], results={};
  if(pv.kind==="atom"){ const sp=g.sp, ie=ionization(sp); results.atom={element:SYM[g.Z-1],protons:g.Z,charge:g.q,electrons:sp.Ne,configuration:sp.cfg,ionisation_energy_eV:ie==null?null:+(ie*HA/27.2114).toFixed(4),outer_radius_A:+(sp.out.rpeak*A0).toFixed(4),
    subshells:sp.subs.map(s=>({id:s.id,electrons:s.occ,energy_eV:+(s.E*HA).toFixed(4),mean_radius_A:+(s.r*A0).toFixed(4),spin_up_electrons:sp.pol?s.up:undefined,spin_down_electrons:sp.pol?s.dn:undefined,spin_up_energy_eV:sp.pol?+(s.Eup*HA).toFixed(4):undefined,spin_down_energy_eV:sp.pol?+(s.Edn*HA).toFixed(4):undefined})),unpaired_electrons:sp.unpaired,status:"solved (Kohn–Sham, "+atomMethod(sp.mode,true)+")"}; }
  if(molShown()){ const r=MOL.res; results.molecule={total_energy_hartree:r.Etot,filled_orbitals:r.nocc,orbital_energies_hartree:Array.from(r.eps),spin_down_orbital_energies_hartree:r.epsB?Array.from(r.epsB):undefined,filled_spin_down_orbitals:r.epsB?r.nbeta:undefined,charge:r.charge||0,unpaired_electrons:r.epsB?r.nalpha-r.nbeta:0,S2:r.epsB?r.S2:undefined,mulliken_charges:Array.from(r.charges),dipole_debye:+(r.dipole*A0/0.529177).toFixed(4),status:"solved ("+(r.label||"restricted Hartree–Fock, STO-3G basis")+")"};
    const o=JOB.opt&&JOB.opt.key===molKeyNow()?JOB.opt:null, V=vibNow(); if(o) results.optimisation={converged:o.converged,steps:o.steps,largest_force_hartree_per_bohr:o.gmax,energy_change_eV:+o.dE.toFixed(6),status:"geometry optimised by Atom Terminal ("+o.label+"); computed, not measured"};
    if(V) results.vibrations={wavenumbers_cm1:Array.from(V.f.freqs,v=>+(+v).toFixed(2)),infrared_km_per_mol:V.f.ir?Array.from(V.f.ir,v=>+(+v).toFixed(3)):null,zero_point_energy_hartree:V.f.zpe,imaginary_modes:V.f.nImaginary,status:"harmonic vibrations computed by Atom Terminal ("+V.label+"), unscaled; a negative wavenumber is an imaginary frequency"}; }
  if(SIM.trace.length>1){ const T=SIM.trace; results.run={time_fs:+(SIM.time*DER.fsPerAu).toFixed(3),temperature_K:+(+SIM.temp).toFixed(1),energy_change_eV:+(T[T.length-1][1]-T[0][1]).toFixed(6),forces:pv.forces,status:SIM.mode==="quantum"?"solved":SIM.plan&&SIM.plan.id?"published model, not measured and not solved from the electrons":"pair forces solved from electron clouds; bonds estimated"}; }
  const text=IO.writeScene({structure:sceneStruct(),provenance:{appVersion:"",date:expStamp(),method:pv.line,basis:pv.basis,sources:[pv.source],note:pv.note||undefined},scene:{title:pv.scene,detail:pv.detail,kind:pv.kind,mode:S.mode,setup:setupCode()},results},{indent:1});
  deliver({name:expName("scene","json"),what:"Scene (JSON)",text,mime:IO.MIME.scene,note:"It holds the atoms in ångströms, the results on screen, where each comes from, and a setup code that Import reads back with every setting."});
}
$("expScene").onclick=expScene;
/* ---- structure files ---- */
function expFmtWhy(k){ const r=S.recipe, it=impItem(), xt=r.kind==="xtal";
  if(k==="cif") return (it&&it.kind==="xtal"&&!geomState().length)||builtinCell()?"":xt?"a CIF describes a repeating cell, and this crystal has been edited, moved or is not a simple lattice":"a CIF describes a repeating cell, and this scene is not a crystal";
  if(k==="mol"||k==="sdf") return xt?"a "+k.toUpperCase()+" file describes one molecule, not a crystal":nAtoms>20000?"there are too many atoms for a "+k.toUpperCase()+" file":"";
  return ""; }
function expStruct(k){
  const why=expFmtWhy(k); if(why){ say("Not offered here: "+why+".",{bad:true}); return; }
  const pv=provNow(), lines=["Scene: "+pv.scene+(pv.detail?" · "+pv.detail:""),"Method: "+pv.line,"Source: "+pv.source+(pv.note?" · "+pv.note:""),"Written by Atom Terminal "+expStamp()].map(ioAscii), one=lines.join(" | ").replace(/[\r\n]+/g," ");
  let s=sceneStruct(), text, note="", what;
  try{
    if(k==="xyz"){ text=IO.writeXYZ(s,{comment:one}); what=s.cell?"Extended XYZ file":"XYZ file"; note="Positions in ångströms"+(s.cell?", with the cell on the second line":"")+"."; }
    else if(k==="pdb"){ const r=IO.writePDB(s,{title:ioAscii(pv.scene),remarks:ioWrap(lines,66),report:true}); text=r.text; what="PDB file"; note=(r.warnings&&r.warnings.length?r.warnings.join(" ")+" ":"")+"Method and source are in its REMARK lines."; }
    else if(k==="mol"){ let guessed=false; if(!s.bonds){ s=Object.assign({},s,{bonds:IO.guessBonds(s)}); guessed=true; } text=IO.writeMOL(s,{title:ioAscii(pv.scene),comment:ioAscii((guessed?"Bonds guessed by distance: a drawing rule. ":"")+"Positions "+pv.short).slice(0,80)}); what="MOL file";
      note=guessed?IO.PROVENANCE.bonds+" All are written as single bonds.":"Bonds are those the imported file listed."; }
    else if(k==="sdf"){ let guessed=false; if(!s.bonds){ s=Object.assign({},s,{bonds:IO.guessBonds(s)}); guessed=true; } text=IO.writeSDF(s,{title:ioAscii(pv.scene),comment:ioAscii((guessed?"Bonds guessed by distance: a drawing rule. ":"")+"Positions "+pv.short).slice(0,80),props:{"Method":lines[1].replace(/^Method: /,""),"Source":lines[2].replace(/^Source: /,""),"Written by":"Atom Terminal "+expStamp()}}); what="SDF file";
      note=(guessed?IO.PROVENANCE.bonds+" All are written as single bonds.":"Bonds are those the imported file listed.")+" Method and source are in its data fields."; }
    else if(k==="lammps"){ text=IO.writeLAMMPS(s,{title:ioAscii(one).replace(/#/g," ").slice(0,200)}); what="LAMMPS data file";
      note="Atom style "+(s.atoms.some(a=>a.charge)?"charge":"atomic")+", lengths in ångströms; each element is one atom type, named in the Masses section. "+(s.cell?"The box is the cell of the structure.":"The box is the extent of the atoms plus 10 Å on each side: it is not a periodic cell, so set the boundaries to suit before running."); }
    else{ const it=impItem(), c=it&&it.kind==="xtal"?Object.assign({},it.s,{title:pv.scene}):builtinCell(); text=IO.writeCIF(c,{dataName:ioAscii(pv.scene),comment:lines.join("\n")}); what="CIF file"; note=it?"The unit cell of the imported file with every atom in it, at the positions the file gives, written with no symmetry (P 1).":"One conventional cell of the built-in lattice, written with no symmetry (P 1)."; s=c; }
  }catch(e){ say("That file could not be written ("+String(e&&e.message||e).slice(0,120)+").",{bad:true}); return; }
  deliver({name:expName("",IO.FILE_EXT[k]),what,text,mime:IO.MIME[k],note:fmtCountOf(s.atoms.length,"atom","atoms")+". "+note});
}
document.querySelectorAll("[data-expfmt]").forEach(b=>b.onclick=()=>expStruct(b.dataset.expfmt));
/* ---- a solved molecule on a grid (cube) or as basis and orbitals (Molden). The same job runs in the molecule worker, or here in slices when there is no worker. ---- */
async function expJob(eng,IO,d,post,alive){
  try{ const gen=d.gen&&Object.keys(d.gen).length?d.gen:null, R=gen?eng.solve(d.atoms,gen):eng.scf(d.atoms);
    if(!R||R.conv===false) throw new Error("the molecule did not converge");
    if(R.unrestricted) throw new Error("orbital files are not offered for solutions with separate orbitals for the two spins");
    if(R.B&&R.B.shells&&R.B.shells.length&&R.B.shells[0].f[0].parts){      // the general engine's basis: one Cartesian term per function is what the writers take
      if(R.m!==undefined&&R.m!==R.n) throw new Error("this basis set lost functions to linear dependence, which the file writers do not cover");
      R.B={n:R.B.n,shells:R.B.shells.map(sh=>({c:sh.c,atom:sh.atom,exps:Array.from(sh.exps),f:sh.f.map(f=>{ if(f.parts.length!==1||f.parts[0].terms.length!==1) throw new Error("this basis set uses spherical d functions, which the cube and Molden writers do not cover"); const t=f.parts[0].terms[0]; return {l:[t[0],t[1],t[2]],co:Array.from(f.parts[0].co,v=>v*t[3]),idx:f.idx}; })}))}; }
    if(d.what==="molden"){ post({id:d.id,exp:true,text:IO.writeMolden({atoms:d.atoms,basis:R.B,C:R.C,eps:R.eps,nocc:R.nocc,title:d.title})}); return; }
    const r6=v=>Math.round(v*1e6)/1e6, g=IO.makeGrid(d.atoms,{margin:d.margin,step:d.step,maxPoints:d.maxPoints}); g.origin=g.origin.map(r6); g.axes=g.axes.map(a=>a.map(r6));      // the file header keeps six decimals: sample exactly the points it will describe
    const nx=g.n[0], ny=g.n[1], nz=g.n[2], data=new Float32Array(nx*ny*nz), what=d.what==="density"?{nocc:R.nocc}:{orbital:d.orbital}, slab=Math.max(1,Math.floor(30000/(ny*nz)));
    for(let ix=0;ix<nx;ix+=slab){ const k=Math.min(slab,nx-ix), sub={n:[k,ny,nz],origin:[0,1,2].map(c=>g.origin[c]+ix*g.axes[0][c]),axes:g.axes};
      data.set(IO.sampleOrbitals(R.B,R.C,what,sub),ix*ny*nz); post({id:d.id,exp:true,progress:0.9*(ix+k)/nx}); await new Promise(r=>setTimeout(r,0)); if(!alive()) return; }
    const text=IO.writeCube({atoms:d.atoms,origin:g.origin,n:g.n,axes:g.axes,data,title:d.title,comment:d.comment,orbital:d.what==="orbital"?d.orbital+1:undefined});
    if(alive()) post({id:d.id,exp:true,text,n:g.n,step:g.axes[0][0]});
  }catch(err){ post({id:d.id,exp:true,error:String(err&&err.message||err)}); }
}
const EXPW_SRC="const IO=("+ioLib.toString()+")();let expLive=0;"+expJob.toString()+"function expRun(d){expLive=d.id;expJob(eng,IO,d,m=>postMessage(m),()=>expLive===d.id);}";
function expMolWhy(){ if(!molShown()) return "it needs a molecule solved as a whole: load one under Molecule"; if(altered()) return "the constants are changed, and these files are written in the units of our universe";
  const r=MOL.res, bs=r.basis||"sto-3g"; if(moUn(r)) return "this molecule has unpaired electrons, and these files are written for paired electrons only";
  if(S.groups.some(g=>(bs==="def2-svp"&&g.Z>2)||(bs==="sto-3g"&&g.Z>20))) return "this basis set uses spherical d functions, which these file writers do not cover; choose 3-21G, 6-31G or 6-31G* under Method";
  return ""; }
function expOrbital(){ const r=MOL.res; return MOL.solo!=null&&MOL.solo<r.n?MOL.solo:r.nocc-1; }
function expMol(what){
  const why=expMolWhy(); if(why){ say("Not offered here: "+why+".",{bad:true}); return; } if(EXP.busy){ say("One file is still being made. Wait for it, or press Cancel under Export."); return; }
  const r=MOL.res, pv=provNow(), atoms=molAtoms().map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})), orb=expOrbital(), tag=moTag(r,orb), id=++EXP.id, gen={};
  ["basis","method","charge","mult","unrestricted","mix","grid"].forEach(k=>{ if(molMsg&&molMsg[k]!==undefined) gen[k]=molMsg[k]; });
  const label=what==="density"?"Electron density":what==="orbital"?"Orbital "+(orb+1)+(tag&&tag!=="empty"?" ("+tag+")":tag==="empty"?" (empty)":""):"Basis and orbitals";
  const mp2=r.method==="mp2", hfNote=mp2?"Hartree-Fock orbitals and density (the reference for the MP2 energy; MP2 corrects the energy only); ":"";
  const d={type:"export",id,what,orbital:orb,atoms,gen,step:0.2,margin:4,maxPoints:1e6,title:(pv.scene+" · "+label+(mp2?" · Hartree-Fock orbitals (reference for MP2)":"")+" · Atom Terminal").replace(/[^\x20-\x7e]+/g," "),
    comment:(what==="density"?"Electron density, electrons per cubic bohr":"Orbital amplitude, bohr^-3/2")+"; "+(hfNote+pv.line+"; grid and atoms in bohr; "+pv.source).replace(/[^\x20-\x7e]+/g,"-")};
  EXP.busy={id,what,label,pv,orb}; $("expBusy").hidden=false; setText($("expBusyTxt"),"Making the "+(what==="molden"?"Molden":"cube")+" file…"); $("expBar").style.width="0";
  if(MOL.worker) MOL.worker.postMessage(d); else expJob(MOL.inline||molEngine(),IO,d,expResult,()=>!!EXP.busy&&EXP.busy.id===id);
}
function expResult(m){
  const B=EXP.busy; if(!B||m.id!==B.id) return;
  if(m.progress!==undefined&&m.text===undefined&&!m.error){ $("expBar").style.width=Math.round(m.progress*100)+"%"; return; }
  EXP.busy=null; $("expBusy").hidden=true;
  if(m.error){ say("That file could not be made: "+m.error+".",{bad:true}); return; }
  const method=B.pv.line;
  if(B.what==="molden") deliver({name:expName("","molden"),what:"Molden file",text:m.text,mime:IO.MIME.molden,note:"Atoms, basis set and every orbital with its energy ("+method+")."+(MOL.res&&MOL.res.method==="mp2"?" These are the Hartree–Fock orbitals: MP2 corrects the energy only.":"")+" Lengths in bohr, energies in hartree."});
  else deliver({name:expName(B.what==="density"?"density":"orbital-"+(B.orb+1),"cube"),what:B.label+" (cube file)",text:m.text,mime:IO.MIME.cube,
    note:"Grid "+m.n.join(" × ")+" points, "+ioNum(m.step,3)+" bohr apart, 4 bohr around the atoms ("+method+"). "+(B.what==="density"?"Values are electrons per cubic bohr.":"Values are the orbital's amplitude, with its sign.")+(MOL.res&&MOL.res.method==="mp2"?" This is the Hartree–Fock "+(B.what==="density"?"density":"orbital")+": MP2 corrects the energy only.":"")});
}
$("expCubeD").onclick=()=>expMol("density"); $("expCubeO").onclick=()=>expMol("orbital"); $("expMolden").onclick=()=>expMol("molden");
$("expCancel").onclick=()=>{ if(!EXP.busy) return; if(MOL.worker) MOL.worker.postMessage({type:"exportStop"}); EXP.busy=null; $("expBusy").hidden=true; say("Cancelled: no file was made."); };
$("expBtn").onclick=()=>openSection("exp");
/* what the two sections show follows the scene; called from refreshUI, so it only touches what changed */
function ioUI(){
  const press=(sel,attr,v)=>document.querySelectorAll(sel).forEach(b=>{ const on=b.dataset[attr]===String(v); if(b.classList.contains("on")!==on) b.classList.toggle("on",on); if(b.getAttribute("aria-pressed")!==String(on)) b.setAttribute("aria-pressed",on); });
  press("[data-px]","px",EXP.px); press("[data-rec]","rec",EXP.rec);
  [["expCap",EXP.cap],["expLight",EXP.light]].forEach(([id,on])=>{ const b=$(id); if(b.classList.contains("on")!==on) b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
  const recB=$("expRec"); setText(recB,EXP.recOn?"Stop":"Record"); recB.classList.toggle("on",!!EXP.recOn); recB.setAttribute("aria-disabled",!REC_TYPE); recB.title=!REC_TYPE?"Record · this browser offers no video recorder for the view":EXP.recOn?"Stop · end the recording and keep the video":"Record · start recording the view";
  setText($("expRecNote"),REC_TYPE?"Records the view as it is drawn, with its atom labels and (Caption strip on) the same strip of scene, method, source and scale bar as a picture, until Stop or the time limit. The file is "+REC_TYPE.name+(REC_TYPE.ext==="mp4"?", the only kind this browser records.":"."):"This browser cannot record the view: it offers no video recorder for a canvas. A screen recorder will do the same job.");
  const tab=chartTab(), tn=tab==="radial"?(molShown()?"orbital energies":"radial density"):tab==="trend"?"periodic trend":tab==="energy"?"energy trace":tab==="ir"?"vibrations and infrared strengths":"tally over time"; $("expCsv").title="Chart as CSV · the "+tn+" shown in the chart, as a table";
  document.querySelectorAll("[data-expfmt]").forEach(b=>{ const k=b.dataset.expfmt, why=expFmtWhy(k), t=({xyz:"XYZ · element and position of every atom, in ångströms",pdb:"PDB · the atoms in Protein Data Bank layout",mol:"MOL · one molecule with its bonds",sdf:"SDF · one molecule with its bonds, with method and source as data fields",cif:"CIF · a crystal's cell and the atoms in it",lammps:"LAMMPS data · atoms, types and box for the LAMMPS simulation program"})[k]+(why?" · not offered here: "+why:""); if(b.title!==t) b.title=t; b.setAttribute("aria-disabled",!!why); });
  const mw=expMolWhy(); ["expCubeD","expCubeO","expMolden"].forEach(id=>$(id).setAttribute("aria-disabled",!!mw));
  if(!mw){ const r=MOL.res, o=expOrbital(), tag=moTag(r,o); setText($("expCubeO"),"Orbital "+(o+1)+" cube"); $("expCubeO").title="Orbital cube · orbital "+(o+1)+(tag?" ("+tag+")":"")+" on a grid, with its sign";
    setText($("expMolNote"),"From the solved molecule ("+(r.label||"restricted Hartree–Fock, STO-3G basis")+"): the electron density or one orbital on a grid of points 0.2 bohr apart, as a Gaussian cube file, or the basis set and every orbital as a Molden file. Other programs read both. The orbital is the one picked under Molecular orbitals, or the highest filled one."); }
  else{ setText($("expCubeO"),"Orbital cube"); $("expCubeO").title="Orbital cube · not offered here: "+mw; setText($("expMolNote"),/^it needs /.test(mw)?"Density and orbital files are offered when "+mw.replace(/^it needs /,"there is ")+".":"Density and orbital files are not offered here: "+mw+"."); }
  $("expCubeD").title="Density cube · the electron density on a grid"+(mw?" · not offered here: "+mw:""); $("expMolden").title="Molden file · atoms, basis set and orbitals"+(mw?" · not offered here: "+mw:"");
  setText($("sumExp"),EXP.recOn?"recording…":EXP.busy?"making a file…":"picture · video · data · files");
}
impSrcUI(); impListUI();
Object.assign(window.__AT,{IO,io:{IMP,EXP,importText:impText,importFile:impFile,struct:sceneStruct,prov:provNow,shot,chart:()=>CH,cellN:()=>IMPV.cellN,mega:()=>MEGA.on,framed:v=>{ FRAMED=!!v; }}});
