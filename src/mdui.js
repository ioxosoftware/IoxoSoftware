/* ---------- Forces from: published force fields (ff.js), the app's own forces, and the background worker for large scenes (md.js) ----------
   Page code, inlined by build.py inside the page script after the forces code.
   Three sources of force, each labelled where it is shown:
     published model  a force field from the literature (ff.js: parameters read from files shipped with LAMMPS and moltemplate, checked against LAMMPS)
     solved here      pair forces from the two atoms' own solved electron clouds (gk.js, Gordon-Kim electron-gas method)
     estimated        those pair forces plus the page's own bond rules (chemOf / pairChem), which are not a published reactive force field
   Two engines run them:
     "page"  the original code on the page thread (pairStep), for the app's own forces up to PAGE_MAX atoms, unchanged
     "wk"    md.js in a Web Worker, for every published model and for the app's own forces above PAGE_MAX atoms.
             The page keeps mirrors of positions, velocities and bonds (SIM.X, SIM.V, SIM.bN ...) from the frames the worker posts,
             so pens, the tally, charts, undo and pause read the same arrays whichever engine runs. */
const FF=ffLib(), MD=mdEngine(FF);
const PAGE_MAX=6000;      // the app's own forces run on the page thread up to this many atoms, as they always have
const SNAP_MAX=20000;     // an undo step copies every position up to this size; a larger scene is rebuilt from its recipe
/* Largest scene offered with each source of force: rounded down from the sizes that kept about 10 steps a second or more in a Chromium worker on the
   4-core 2.1 GHz test machine (tools/forcefield-bench.js; table in README.md). A dense crystal on the page's own forces is slower at its limit,
   down to about 5 steps a second. The readout in the view gives the pace actually reached. */
const FF_LIMIT={"lj-opls":80000,"ions-opls":20000,"sw-si":60000,"tersoff-sic":60000,"tersoff-si-1988":60000,"tersoff-ge":60000,"eam-fbd":40000,"eam-al":40000,"eam-fe":40000};
const OWN_LIMIT={gk:60000,gkq:10000,bonds:20000};      // electron-cloud forces: neutral atoms, ions (longer reach), with bond rules. Set by the densest library crystals measured in the page (README.md)
/* time step in atomic units of time (1 = 0.0242 fs), within the steps tests/forcefield-md.js shows conserve energy */
const FF_DT={"lj-opls":120,"ions-opls":40,"sw-si":40,"tersoff-sic":20,"tersoff-si-1988":40,"tersoff-ge":40,"eam-fbd":80,"eam-al":80,"eam-fe":80};
const FF_SHORT={"lj-opls":"Lennard-Jones (OPLS-AA)","ions-opls":"OPLS-AA ions","sw-si":"Stillinger–Weber","tersoff-sic":"Tersoff","tersoff-si-1988":"Tersoff 1988","tersoff-ge":"Tersoff","eam-fbd":"embedded atom (Foiles–Baskes–Daw)","eam-al":"embedded atom (Jacobsen–Nørskov–Puska)","eam-fe":"embedded atom (Mendelev)"};
const FF_COVALENT=["sw-si","tersoff-sic","tersoff-si-1988","tersoff-ge"];
/* at and above this temperature the Tersoff models run on a quarter of their time step: carbon vapour set to 5,000 K condenses and heats itself to 10,000 to 16,000 K, where
   the usual step lets the total energy drift by 4e-3 eV per atom in 2 ps with the Thermostat off; a half step was not enough, a quarter gives 2e-4 (VALIDATION.md, accuracy revision B20) */
const TERSOFF_HOT=5000;      // models of covalent networks: near neighbours are drawn joined, for the eye only
/* A published model that is offered but is not the default: the OPLS-AA ion values were fitted for ions in water, and the rock-salt
   crystal they give is 6% to 8% too wide (measured against LAMMPS, see README.md), so ionic scenes start on the app's own forces. */
const FF_ASK=["ions-opls"];
const FFPOT={};
function ffPot(id,syms){ const k=id+"|"+syms.join(","); if(FFPOT[k]===undefined){ try{ FFPOT[k]=FF.create(id,{species:syms}); }catch(e){ FFPOT[k]=null; } } return FFPOT[k]; }
/* how close the Add pen may put a new atom to another one, in bohr. The page's own forces: 1.3 Å, as always. A published model:
   the distance at which its own two-atom energy has risen 0.5 eV above two separate atoms (at most 4 Å), so a dropped atom is never fired out */
const GAPS={};
function penGap(){
  const P=SIM.plan; if(!P||!P.id) return Math.sqrt(6.5); const syms=sceneSyms(), k=P.id+"|"+syms.join(","); if(GAPS[k]) return GAPS[k];
  const pot=ffPot(P.id,syms), box={L:[200,200,200],p:[false,false,false]}; let gap=1.3;
  if(pot) try{ for(let a=0;a<syms.length;a++) for(let b=a;b<syms.length;b++){ const ty=Int32Array.from([a,b]), E=r=>FF.evaluate(pot,2,Float64Array.from([0,0,0,r,0,0]),ty,box).E, far=E(pot.rc*1.01+1); let r=4; while(r>1.3&&E(r-0.05)-far<0.5) r-=0.05; gap=Math.max(gap,r); } }catch(e){ gap=3; }
  return GAPS[k]=gap/A0;
}
const sceneSyms=()=>{ const o=[]; S.groups.forEach(g=>{ const s=SYM[g.Z-1]; if(!o.includes(s)) o.push(s); }); return o; };
/* the published models able to run the scene on screen, in catalogue order */
function ffCover(){
  if(altered()||S.groups.some(g=>g.occ)) return [];      // a published model describes real atoms in our universe
  const syms=sceneSyms(); let ids; try{ ids=FF.covering(syms); }catch(e){ ids=[]; }
  return ids.filter(id=>{ const e=FF.info(id); if(!e.charged) return S.groups.every(g=>g.q===0);
    const pot=ffPot(id,syms); return !!pot&&S.groups.every(g=>pot.charge[syms.indexOf(SYM[g.Z-1])]===g.q); });
}
const boxEdge=()=>SIM.on&&SIM.mode==="pair"&&SIM.box?SIM.box.L:(S.recipe.kind==="box"&&S.recipe.L?S.recipe.L:Math.max(24,2.6*sceneR))*S.bsize;
let planC={k:"",p:null};
/* which forces act on the scene, which engine runs them and how large the scene may be */
function ffPlan(){
  const ready=S.groups.every(g=>g.sp), wrap=S.wall==="wrap"&&S.border==="box", L=wrap?Math.round(boxEdge()*100):0;
  const hot=S.temp>=TERSOFF_HOT, k=[S.ff||"",S.chem,altered(),nAtoms,wrap,L,S.dim,ready,hot,S.groups.map(g=>g.Z+"_"+g.q+(g.occ?"c":"")).join(",")].join("|");
  if(planC.k===k) return planC.p;
  const ids=ffCover(), want=S.ff||"", bondable=ready&&S.groups.some(g=>chemOf(g.sp).val>0), charged=S.groups.some(g=>g.q!==0); let id="", note="";
  if(want.slice(0,4)==="pub:"&&ids.includes(want.slice(4))) id=want.slice(4); else if(!want) id=ids.find(x=>!FF_ASK.includes(x))||"";
  if(id&&wrap){ const pot=ffPot(id,sceneSyms()), need=pot?2.2*pot.rc/A0:0;      // a wrapped box must be wider than twice the model's reach
    if(!pot||boxEdge()<need){ note="With wrap-around walls "+FF_SHORT[id]+" needs a box at least "+fmtLen(need*A0)+" wide, so the forces come from the electron clouds here."; id=""; } }
  if(!id&&!want&&altered()&&S.groups.length) note="Published force fields describe the real world, so they are switched off while constants are edited.";
  const chem=!id&&S.chem, bonds=chem&&bondable, eng=id||nAtoms>PAGE_MAX?"wk":"page", limit=id?FF_LIMIT[id]:bonds?OWN_LIMIT.bonds:charged?OWN_LIMIT.gkq:OWN_LIMIT.gk;
  const half=!!id&&/^tersoff/.test(id)&&hot, p={key:[id,chem,eng,half].join("|"),id,entry:id?FF.info(id):null,ids,chem,bonds,bondable,eng,limit,note,dt:id?FF_DT[id]/(half?4:1):S.groups.some(g=>g.Z<3)?16:40,
    tag:id?"published model":bonds?"estimated":"solved here",
    label:id?"published model: "+FF_SHORT[id]:bonds?"electron-cloud forces + bond rules (estimated)":"electron-cloud forces (solved here)"};
  planC={k,p}; return p;
}
const ffValue=P=>P.id?"pub:"+P.id:P.bonds?"bonds":"gk";
/* the Forces from control, its provenance text and the Reactions switch beside it */
function ffUI(){
  const P=ffPlan(), sel=$("ffSel"); ffListUI();
  const opts=P.ids.map(id=>["pub:"+id,"Published model · "+FF.info(id).name]).concat([["gk","Electron clouds · solved here"]],P.bondable?[["bonds","Electron clouds + bond rules · estimated"]]:[]);
  const h=opts.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join(""); if(sel.__h!==h){ sel.__h=h; sel.innerHTML=h; }
  const v=ffValue(P); if(sel.value!==v) sel.value=v;
  const lim="Up to "+fmtCount(P.limit)+" atoms run with these forces"+(P.eng==="wk"?", in a background worker.":"; above "+fmtCount(PAGE_MAX)+" they run in a background worker.");
  let line, more;
  if(P.id){ const e=P.entry; line="<b class=\"strong\">Published model.</b> "+esc(e.provenance.replace(/^Published model: /,"").replace(/^./,c=>c.toUpperCase()))+" LAMMPS is an independent simulation program. Not measured, and not solved from the electrons.";
    more="<b class=\"strong\">What it leaves out.</b> "+esc(e.approximation)+(FF_COVALENT.includes(P.id)?" Lines join atoms closer than 1.18 times the sum of their covalent radii (Cordero 2008, from measured bond lengths): they are drawn and counted for the eye, the model has no bond list.":"")+" Parameters: "+esc(e.source)+". Time step "+fmtSig(P.dt*DER.fsPerAu,2)+" fs."; }
  else if(P.bonds){ line="<b class=\"strong\">Estimated.</b> Pair forces solved here from the atoms' own electron clouds (Gordon–Kim model), plus this page's own bond rules. Not a published reactive force field.";
    more="How many bonds an atom makes, and how strong and long they are, is estimated from measured radii, electronegativities and melting points, except the bonds of H₂, O₂, N₂, H₂O, CH₄, NH₃, CO, CO₂, NO and HCN, which have measured energies (G2 atomization energies) and lengths. H, C, N, O and argon atoms of closed molecules meet on published Lennard-Jones values (OPLS-AA, COMPASS)"+(S.recipe.kind==="box"&&S.recipe.id==="steam"?"; water keeps the electron-cloud forces and has no hydrogen bond":"")+". Every bond change passes its energy exactly into the motion of the atoms. The rules show which bonds can form and roughly how much energy that releases; rates and products are not quantitative."; }
  else{ line="<b class=\"strong\">Solved here.</b> Pair forces computed from the overlap of the two atoms' own solved electron clouds, by the published electron-gas model of Gordon and Kim (J. Chem. Phys. 56, 3122, 1972). An approximate model: its limits are in the note below.";
    more="The model was made for atoms and ions with closed shells: noble gases and salts. It is approximate there too: ion-pair wells come out 5 to 16% shallower than accurate calculations, and noble-gas wells 60 to 110% deeper than the published Lennard-Jones values. It has no covalent or metallic bonding"+(P.bondable?", so without the bond rules these atoms only attract weakly and repel.":".")+" The page's evaluation of the model is checked against an independent one (energies within 1%).";
    if(S.groups.some(g=>g.q!==0)){ more+=" For ions: a block of rock salt left to settle here comes out about 1% wider than the measured crystal."+(nAtoms>2500||S.wall==="wrap"?" "+(S.wall==="wrap"?"With wrap-around walls":"With more than 2,500 atoms")+" the forces between ions are faded out between 12 and 16 Å, where a research code would sum them to any distance (an Ewald sum); the block then settles wider still and gives off heat when it first runs.":" Up to 2,500 atoms every pair of ions is summed, with no cutoff.");
      const X=S.recipe.kind==="xtal"&&!recipeEdited()?XTAL[S.recipe.id]:null; if(X&&X.polar) more+=" It is cut to whole unit cells so that it carries no net charge; a cube of this lattice cannot be neutral and have six faces alike, so its two ends differ."; } }
  if(P.note) line+=" <span class=\"mark\">"+esc(P.note)+"</span>";
  if(!P.id&&P.ids.length&&!P.note) more+=" A published model is offered for these atoms: "+P.ids.map(id=>esc(FF.info(id).name)).join(", ")+"."+(P.ids.some(id=>FF_ASK.includes(id))&&!S.ff?" It is not the starting choice here: its values were fitted for ions dissolved in water and give a rock-salt crystal 6% to 8% too wide.":"");
  setHTML($("ffLine"),line); setHTML($("ffNote"),more+" "+lim);
  const cb=$("chemBtn"), on=!P.id&&S.chem; cb.classList.toggle("on",on); cb.textContent=on?"On":"Off";
  cb.title=P.id?"Reactions off · "+FF_SHORT[P.id]+" has no bond rules. Press to switch to the electron clouds with this page's estimated bond rules":on?"Reactions on · bonds form, break and swap while forces run":"Reactions off · atoms feel pair forces only";
  return P;
}
/* stop and start again with other forces, keeping where the atoms are and how fast they move */
function simRestart(){
  if(!(SIM.on&&SIM.mode==="pair")){ refreshUI(); return; }
  const st=S.recipe.start; simPause(); const R=SIM.resume; SIM.resume=null; SIM.carry=R?{n:R.n,V:R.V,time:R.time,trace:R.trace,comp:R.comp,compKeys:R.compKeys}:null;
  simStart(); SIM.carry=null; if(st) setStart(S.recipe,st); refreshUI();
}
function ffChoose(v){
  const P0=ffPlan(); if(ffValue(P0)===v) return;
  undoPush("changed the forces"); if(v.slice(0,4)==="pub:") S.ff=v; else{ S.ff="gk"; S.chem=v==="bonds"; }
  const P=ffPlan(); simRestart();
  say("Forces now come from "+(P.id?"the published model "+P.entry.name:P.bonds?"the electron clouds with this page's estimated bond rules":"the electron clouds, solved here")+".",{act:"Undo",run:undoRun});
}
$("ffSel").addEventListener("change",e=>ffChoose(e.target.value));
$("ffSel").addEventListener("pointerdown",e=>e.stopPropagation());

/* ---- the worker ---- */
const WK={w:null,local:false,id:0,pend:null,owed:0,sig:"",tool:false,redo:0,said:false,heard:0,tries:0};
/* without a background worker the same engine runs on the page thread through the same messages */
function wkLocal(){
  const page={onmessage:null,local:true,postMessage(m){ setTimeout(()=>{ if(inner.onmessage) inner.onmessage({data:m}); },0); },terminate(){}};
  const inner={onmessage:null,postMessage(m){ setTimeout(()=>{ if(page.onmessage) page.onmessage({data:m}); },0); }}; MD.workerMain(inner); return page;
}
function wkOpen(){
  if(WK.w) return; let w=null;
  try{ w=MD.spawn(ffLib,mdEngine); w.onerror=e=>{ if(e&&e.preventDefault) e.preventDefault(); if(WK.w!==w) return; try{ w.terminate(); }catch(_){} WK.w=null; WK.local=true; if(SIM.on&&SIM.eng==="wk"){ wkOpen(); wkInit(true); } }; }catch(e){ w=null; }
  if(!w||WK.local){ w=wkLocal(); WK.local=true; }
  w.onmessage=wkOn; WK.w=w;
}
const bondTriples=()=>{ const o=[], n=SIM.atoms.length; if(!SIM.bN) return new Int32Array(0); for(let i=0;i<n;i++) for(let s=0;s<SIM.bN[i];s++){ const j=SIM.bJ[i*NBMAX+s]; if(j>i) o.push(i,j,SIM.bO[i*NBMAX+s]); } return Int32Array.from(o); };
const wkBox=()=>({L:SIM.box.L,wall:S.wall,shape:S.border,flat:SIM.flat});
const wkGamma=()=>firmNow()?FIRM_G:THERMO_G;      // per atomic unit of time
const wkSig=()=>[S.temp,S.thermo,wkGamma(),SIM.box.L,S.wall,S.border,SIM.hold==null?-1:SIM.hold].join("|");
/* start, or start again, from the arrays the page holds. carry: bonds, valences and reaction count come from the page too
   (after a pen changed the atom list, a pause, a spark); otherwise the worker makes the first bond assignment itself */
function wkInit(carry){
  const P=SIM.plan, n=SIM.atoms.length, ns=SIM.ns; wkOpen(); SIM.wkId=++WK.id; SIM.limited=0; WK.heard=Date.now(); if(!carry) WK.said=false; WK.pend=null; WK.owed=0; WK.redo=0; WK.tool=false;
  const cfg={n,x:SIM.X,v:SIM.V,type:SIM.si,mass:SIM.M,box:wkBox(),dmax:P.id?0.4/A0:0,dt:P.dt,T:S.temp,thermo:S.thermo,gamma:wkGamma(),seed:(Math.random()*2147483647)|0,time:SIM.time||0,debt:SIM.debt||0}; let links=null;
  if(P.id){ cfg.pot={ff:P.id,opts:{species:SIM.sps.map(s=>SYM[s.Z-1])}};
    if(SIM.chem){ const pot=ffPot(P.id,sceneSyms()), reach=pot?pot.rc/A0:0; links=new Float64Array(ns*ns);      // joined for the eye: closer than 1.18 times the sum of the covalent radii, and within the model's reach
      for(let k=0;k<ns*ns;k++){ const pc=SIM.pc[k], i=(k/ns)|0, j=k%ns; links[k]=pc&&!(SIM.metal[i]&&SIM.metal[j])?Math.min(pc.r0[0]*1.18,reach):0; } } }
  else{ const g={ns,tabs:SIM.tabs.map(t=>({E:t.E,F:t.F,qq:t.qq})),mul:SIM.mul,RMIN:PAIR.RMIN,RMAX:PAIR.RMAX,rc:SIM.rc,chem:null,lj:SIM.lj?SIM.lj.map(t=>t?{E:t.E,F:t.F,qq:0}:null):null};
    if(SIM.chem){ g.chem={val:SIM.sps.map(s=>chemOf(s).val),ang:SIM.sps.map(s=>chemOf(s).ang),metal:SIM.sps.map(s=>chemOf(s).metal),Z:SIM.sps.map(s=>s.Z),pc:SIM.pc};
      if(carry){ g.bonds=bondTriples(); g.val=SIM.val.slice(); g.reactions=SIM.react||0; g.cool=Float64Array.from(SIM.cool,c=>Math.max(0,c-(SIM.stepN||0))); } }
    cfg.pot={gk:g}; }
  SIM.stepN=0; if(SIM.cool) SIM.cool.fill(0);
  WK.w.postMessage({type:"init",id:SIM.wkId,cfg}); WK.w.postMessage({type:"run",budgetMs:12,maxSteps:10,v:true,links}); WK.sig=wkSig();
}
function wkOn(ev){ const m=ev.data;
  if(m.type==="error"){ if(m.id!==SIM.wkId||!SIM.on||SIM.eng!=="wk") return; simStop(false); say("Forces stopped: "+m.message+".",{bad:true}); refreshUI(); return; }
  if(m.type!=="frame"||m.id!==SIM.wkId||!SIM.on||SIM.eng!=="wk") return;
  if(WK.pend) m.done+=WK.pend.done; WK.pend=m; WK.owed++; WK.heard=Date.now(); WK.tries=0;
}
/* bonds as the worker lists them, into the arrays the tally and the bond lines read */
function wkBonds(tri,val){ const n=SIM.atoms.length; SIM.bN.fill(0); SIM.used.fill(0);
  for(let q=0;q<tri.length;q+=3){ const i=tri[q], j=tri[q+1]; if(i<n&&j<n&&SIM.bN[i]<NBMAX&&SIM.bN[j]<NBMAX) addBond(i,j,tri[q+2]); }
  if(val&&val.length===n) SIM.val.set(val); }
/* once per drawn frame: pass on what changed on the page, take the newest frame */
function wkTick(now){
  if(WK.redo&&now-WK.redo>120){ wkInit(true); return 0; }      // a rule was edited: the worker starts again from the mirrors with the new strengths
  const sig=wkSig(); if(sig!==WK.sig){ WK.sig=sig; WK.w.postMessage({type:"set",T:S.temp,thermo:S.thermo,gamma:wkGamma(),box:wkBox(),hold:SIM.hold==null?null:SIM.hold}); }
  const T=SIM.tool; if(T&&T.sign){ WK.tool=true; WK.w.postMessage({type:"set",tool:{o:T.o,d:T.d,rad:T.rad,k:T.sign*PEN_K*S.pen,g:PEN_G}}); } else if(WK.tool){ WK.tool=false; WK.w.postMessage({type:"set",tool:null}); }
  const m=WK.pend; while(WK.owed>0){ WK.owed--; WK.w.postMessage({type:"ack"}); }
  if(!m){ if(Date.now()-WK.heard>15000){      // the worker has gone silent (a browser may end one without telling the page): start a fresh one once, then give up in plain words
      if(WK.tries++<1&&!WK.local){ try{ WK.w.terminate(); }catch(e){} WK.w=null; wkInit(true); }
      else{ simStop(false); say("Forces stopped: the background worker did not answer. Press Run to try again.",{bad:true}); refreshUI(); } }
    return 0; }
  WK.pend=null; WK.heard=Date.now();      // counted from the last frame used, so a page that was in the background does not look like a silent worker
  const n=SIM.atoms.length; if(m.x.length!==n*3) return 0;
  if(!isFinite(m.temp)||!isFinite(m.epot)){ simStop(false); say("Forces stopped: atoms were pushed so close together that the forces between them could not be followed. Reset rebuilds the scene.",{bad:true}); refreshUI(); return 0; }
  if(m.limited>(SIM.limited||0)&&!WK.said){ WK.said=true; say("Some atoms were closer together than "+FF_SHORT[SIM.plan.id]+" allows. Their speed is capped at 0.4 Å a step while they move apart."); } SIM.limited=m.limited;
  SIM.X=m.x; if(m.v) SIM.V=m.v; SIM.time=m.time; SIM.temp=m.temp; SIM.epot=m.epot; SIM.stepN=m.steps; SIM.pairsN=m.pairs;
  if(m.bonds&&SIM.bN){ wkBonds(m.bonds,m.links?null:m.val); if(!m.links){ SIM.react=m.reactions; SIM.debt=m.debt||0; } }
  const X=SIM.X, hold=SIM.hold; for(let i=0;i<n;i++){ if(i===hold) continue; const p=SIM.atoms[i].p; p[0]=X[i*3]; p[1]=X[i*3+1]; p[2]=X[i*3+2]; }
  return m.done;
}
function wkStop(){ if(WK.w&&SIM.eng==="wk") WK.w.postMessage({type:"pause"}); WK.pend=null; WK.owed=0; }
/* the engine and the forces behind a run that is starting or whose atom list changed; called with SIM.atoms, SIM.si, SIM.X, SIM.V and SIM.M in place */
function engBegin(carry){
  const P=SIM.plan, n=SIM.atoms.length;
  if(P.eng==="wk"){ SIM.eng="wk"; if(!carry){ chemTables(n); SIM.stepN=0; SIM.lineN=0; } SIM.chem=P.id?FF_COVALENT.includes(P.id):S.chem; SIM.linkOnly=!!P.id; if(carry&&SIM.linkOnly){ SIM.bN.fill(0); SIM.used.fill(0); } wkInit(carry&&!SIM.linkOnly); }
  else{ if(SIM.eng==="wk") wkStop(); SIM.eng="page"; SIM.linkOnly=false; if(!carry) chemInit(); else SIM.chem=S.chem; pairForces(); }
}
/* steps per second actually reached, averaged over about a second */
function rateAdd(done,now){ if(!SIM.rateT){ SIM.rateT=now; SIM.rateN=0; } SIM.rateN+=done; const dt=now-SIM.rateT; if(dt>900){ SIM.rate=SIM.rateN*1000/dt; SIM.rateT=now; SIM.rateN=0; } }
const rateText=()=>SIM.on&&SIM.mode==="pair"&&SIM.rate>0?fmtSig(SIM.rate,2)+" steps/s":"";
/* the list of published models in How the model works, written from the catalogue itself so it cannot drift from the code */
function ffListUI(){ const el=$("ffList"); if(el.__done) return; el.__done=true; el.innerHTML="<ul class=\"prose\">"+FF.catalogue.filter(e=>e.elements.length&&e.elements.some(x=>SYM.includes(x))).map(e=>"<li><b>"+esc(e.name)+"</b> · "+esc(e.elements.join(", "))+" · "+esc(e.provenance.replace(/^Published model: /,""))+" "+esc(e.approximation)+" Largest scene "+fmtCount(FF_LIMIT[e.id])+" atoms.</li>").join("")+"</ul>"; }
