/* ---------- Method: how atoms and molecules are solved, and what can be computed from a solved molecule ----------
   Atom: two switches for the radial solver (solver.js): spin polarisation and scalar relativity.
   Molecule: method and basis set of the general engine in mol.js, charge and unpaired electrons, geometry optimisation,
   harmonic vibrations with infrared intensities, and ideal-gas thermochemistry at the playback temperature.
   Published models and data used here, with their sources (the same text is shown to the user under Method):
     basis sets STO-3G, 3-21G, 6-31G, 6-31G*, def2-SVP: data from the Basis Set Exchange (Pritchard et al., J. Chem. Inf. Model. 59, 4814 (2019));
       the citation of each set is carried by mol.js (basisSets()[i].cite) and shown in the basis button's tooltip and the provenance line
     LDA: Slater exchange with Vosko, Wilk and Nusair, Can. J. Phys. 58, 1200 (1980); PBE: Perdew, Burke and Ernzerhof, Phys. Rev. Lett. 77, 3865 (1996);
     B3LYP: Becke, J. Chem. Phys. 98, 5648 (1993) with Lee, Yang and Parr, Phys. Rev. B 37, 785 (1988); MP2: Moller and Plesset, Phys. Rev. 46, 618 (1934)
     thermochemistry: ideal gas, rigid rotor, harmonic oscillator (McQuarrie, Statistical Mechanics, 1976)
   Nothing here is a reference value: every number shown is computed by the engines at the time. */
const QENG=molEngine();      // a copy on the main thread for the tables and the instant functions (basis counts, normal modes, thermochemistry, spectrum)
const QBAS={}, QMETH={}; QENG.basisSets().forEach(b=>QBAS[b.id]=b); QENG.methods().forEach(m=>QMETH[m.id]=m);
const Q_NAME={hf:"Hartree–Fock",lda:"LDA",pbe:"PBE",b3lyp:"B3LYP",mp2:"MP2"};
const Q_HINT={
  hf:"<b>Hartree–Fock</b>, solved here: each electron moves in the average field of the others. The fastest method; correlation between electrons is left out.",
  lda:"<b>LDA</b>, a published density functional solved here (Slater exchange, Vosko–Wilk–Nusair correlation 1980): the energy of the electrons is worked out from their density at each point.",
  pbe:"<b>PBE</b>, a published density functional solved here (Perdew, Burke and Ernzerhof 1996): like LDA, and it also uses how fast the density changes from place to place.",
  b3lyp:"<b>B3LYP</b>, a published hybrid density functional solved here (Becke 1993; Lee, Yang and Parr 1988), in the form that uses the RPA fit of Vosko, Wilk and Nusair: it mixes a share of Hartree–Fock exchange into a functional. The slowest functional here.",
  mp2:"<b>MP2</b>, solved here (Møller and Plesset 1934): Hartree–Fock plus a second-order estimate of the correlation between electrons. It corrects the energy only: the cloud and the orbitals drawn are the Hartree–Fock ones."};
const Q_BHINT={
  "sto-3g":"<b>STO-3G</b>: the smallest standard basis set, one function for each atomic orbital. Fastest; shapes are right, numbers are rough. Hydrogen to xenon.",
  "3-21g":"<b>3-21G</b>: two functions for each outer orbital, so the cloud can swell or shrink in a bond. Hydrogen to krypton.",
  "6-31g":"<b>6-31G</b>: two functions for each outer orbital, fitted more carefully than 3-21G. Hydrogen to krypton.",
  "6-31g*":"<b>6-31G*</b>: 6-31G plus d functions on every atom heavier than helium, which let the cloud lean towards a bond. Hydrogen to argon.",
  "def2-svp":"<b>def2-SVP</b>: two functions for each outer orbital plus leaning functions on every atom, hydrogen included. Hydrogen to argon."};
$("mMethSeg").innerHTML=["hf","lda","pbe","b3lyp","mp2"].map(k=>`<button class="btn" data-mmeth="${k}" title="${plain(Q_HINT[k]).replace(/"/g,"&quot;")} · ${esc(QMETH[k].cite)}">${Q_NAME[k]}</button>`).join("");
$("mBasisSeg").innerHTML=["sto-3g","3-21g","6-31g","6-31g*","def2-svp"].map(k=>`<button class="btn" data-mbasis="${k}">${QBAS[k].name}</button>`).join("");

/* what would be sent to the molecule engine for the scene as it is, and why not if it cannot be solved. Cached: it is asked for on every drawn frame. */
const QM={sig:null,st:null};
function molSetup(){
  const sig=S.groups.map(g=>g.Z+":"+g.sites.length+":"+g.q).join(",")+"|"+S.mmeth+"|"+S.mbasis+"|"+S.mq+"|"+S.munp; if(QM.sig===sig) return QM.st;
  const method=QMETH[S.mmeth]?S.mmeth:"hf", basis=QBAS[S.mbasis]?S.mbasis:"sto-3g", charge=Math.max(-3,Math.min(3,S.mq|0)), atoms=[];
  let ne=-charge, n=0, zmax=0, legNb=0, neutral=true;
  S.groups.forEach(g=>{ const k=g.sites.length; ne+=g.Z*k; n+=k; zmax=Math.max(zmax,g.Z); legNb+=(g.Z>2?5:1)*k; if(g.q!==0) neutral=false; if(atoms.length<400) for(let i=0;i<k&&atoms.length<400;i++) atoms.push({Z:g.Z,x:0,y:0,z:0}); });
  const unp=S.munp==null?((ne%2)+2)%2:Math.max(0,S.munp|0), mult=unp+1, lim=method==="mp2"?QENG.limits.mp2BasisFunctions:QENG.limits.basisFunctions; let why="", nbf=null;
  const fits=b=>S.groups.every(g=>QENG.supports(b,g.Z));
  if(!neutral) why="the atoms must each be neutral; give the whole molecule a charge under Method instead";
  else if(ne<1) why="no electrons are left at this charge";
  else if(unp>ne||(ne-unp)%2) why=fmtCountOf(ne,"electron","electrons")+" cannot have "+unp+" unpaired";
  else{ const bad=S.groups.find(g=>!QENG.supports(basis,g.Z));
    if(bad){ const alt=["sto-3g","3-21g","6-31g","6-31g*","def2-svp"].filter(fits).map(b=>QBAS[b].name);
      why=alt.length?"the "+QBAS[basis].name+" basis set has no data for "+NAME[bad.Z-1].toLowerCase()+"; choose "+alt.join(" or ")+" under Method":"no basis set here covers "+NAME[bad.Z-1].toLowerCase()+" (they stop at xenon)"; }
    else if(n>400) why="there are too many atoms to solve as a whole";
    else{ nbf=QENG.countBasis(atoms,basis); if(nbf==null) why="the "+QBAS[basis].name+" basis set does not cover every atom here";
      else if(nbf>lim){ const small=basis!=="sto-3g"&&fits("sto-3g")?QENG.countBasis(atoms,"sto-3g"):null;
        why="it needs "+fmtCount(nbf)+" basis functions with "+QBAS[basis].name+", and the most that can be solved as a whole is "+lim+(method==="mp2"?" for MP2":"")+(small!=null&&small<=lim?"; choose a smaller basis set under Method":""); } } }
  const legacy=!why&&method==="hf"&&basis==="sto-3g"&&charge===0&&mult===1&&zmax<=10&&n<=14&&legNb<=40;      // the original restricted Hartree-Fock path: same numbers as before
  const un=mult>1, label=method==="mp2"?"MP2 / "+QBAS[basis].name:(method==="hf"?(un?"unrestricted":"restricted")+" Hartree–Fock":(un?"unrestricted ":"")+Q_NAME[method])+" / "+QBAS[basis].name;
  QM.sig=sig; return QM.st={why,method,basis,charge,mult,unp,ne,n,nbf,legNb,legacy,label,gen:legacy||why?null:{method,basis,charge,mult},sig:legacy?"":"|"+method+"|"+basis+"|"+charge+"|"+mult};
}
/* can the molecule be solved again at every step while forces run? Sizes from the timings in the engine's notes: a fraction of a second per step. */
function molLive(){ const st=molSetup(); if(st.why) return false; if(st.legacy) return st.legNb<=16; return st.nbf<=(st.method==="hf"?30:st.method==="mp2"?13:24); }
/* waiting times, estimated from the engine's timings in a browser worker on a 4-core desktop (tools/molchem-bench.js, tools/molopt-bench.js): shown as estimates */
function qmEnergyMs(st){ const n=st.nbf||st.legNb||10, hf=40+4e-5*n*n*n*n; return st.method==="hf"?hf:st.method==="mp2"?2*hf:150+5*hf; }
function qmForceMs(st){ const e=qmEnergyMs(st); return st.method==="hf"?4*e:st.method==="mp2"?6*st.n*e:1.5*e; }
const qmVibForces=st=>2*Math.max(1,3*st.n-6)+1;
const fmtWait=ms=>ms<1500?"about a second or less":ms<55000?"about "+fmtSig(ms/1000,ms<9500?1:2)+" s":"about "+fmtSig(ms/60000,2)+" min";
const molCand=()=>nAtoms>1&&nAtoms<=400&&S.bond&&(S.recipe.kind==="mol"||S.recipe.kind==="custom"||S.recipe.kind==="bio")&&!(bioOf()&&bioOf().noH)&&!impNoH();
const molKeyNow=()=>VIB.on?VIB.key0:molKeyOf(molAtoms())+molSetup().sig;      // while a vibration swings, the molecule is still the resting one

/* ---- the atom switches ---- */
const ieMean=mk=>{ let s=0,n=0; for(let Z=1;Z<=118;Z++){ const m=ELD[Z-1][3]; if(m==null) continue; s+=Math.abs(modelIE(Z,mk)-m); n++; } return [s/n,n]; };
const IE_MEAN={}; ["","s","r","sr"].forEach(k=>IE_MEAN[k]=ieMean(k));
let QM_DELTA=null;      // what the switch just pressed changed, for the selected atom: shown under the switches until the atom or the treatment changes again
function atomModeSet(k,v){ if(S[k]===v) return; const g=S.groups[S.active], Z=g.Z, ok=g.q===0&&!g.sp.custom&&!altered()&&g.sp.Ne>1, k0=modeKey(atomMode()), ie0=ok?modelIE(Z,k0):0, rp0=ok?modelRp(Z,k0):0;
  S[k]=v; const k1=modeKey(atomMode());
  QM_DELTA=ok&&k1!==k0?{Z,key:k1,text:(k==="arel"?"Relativity ":"Spin polarisation ")+(v?"switched on":"switched off")+": ionisation energy "+fmtEnergy(ie0)+" → "+fmtEnergy(modelIE(Z,k1))+" eV, outer orbital peak "+fmtLen(rp0)+" → "+fmtLen(modelRp(Z,k1))+"."}:null;
  say(""); if(!resolveSpecies()) refreshUI(); dirty=true; }
document.querySelectorAll("[data-apol]").forEach(b=>b.onclick=()=>atomModeSet("apol",b.dataset.apol==="1"));
document.querySelectorAll("[data-arel]").forEach(b=>b.onclick=()=>atomModeSet("arel",b.dataset.arel==="1"));
function methAtomUI(){
  const g=S.groups[S.active], sp=g.sp, m=atomMode(), mk=modeKey(m), Z=g.Z, d=ELD[Z-1], held=S.arel&&!m.rel;
  document.querySelectorAll("[data-apol]").forEach(b=>{ const on=(b.dataset.apol==="1")===!!S.apol; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
  document.querySelectorAll("[data-arel]").forEach(b=>{ const on=(b.dataset.arel==="1")===!!S.arel; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
  let line="";
  if(held) line="<b>Relativity is set aside while Electromagnetism is changed</b>: the scaling rule of the constants is exact for the non-relativistic atom only. ";
  if(sp.Ne===1) line+="One electron: solved exactly, with no functional"+(m.rel?" (the Dirac energy)":"")+".";
  else if(g.q===0&&!sp.custom&&!altered()) line+="<b>"+NAME[Z-1]+"</b>, solved "+(mk?"this way":"with both switched off")+": ionisation energy "+fmtEnergy(modelIE(Z,mk))+" eV"+(mk?" ("+fmtEnergy(modelIE(Z,""))+" eV with both switched off":"")+(d[3]!=null?(mk?"; ":" (")+"measured "+fmtEnergy(d[3])+" eV)":mk?")":"")+", outer orbital peak at "+fmtLen(modelRp(Z,mk))+(mk?" ("+fmtLen(modelRp(Z,""))+")":"")+".";
  else line+="Solved "+MODE_SHORT[mk].replace(" · ",", ")+".";
  if(QM_DELTA&&QM_DELTA.Z===Z&&QM_DELTA.key===mk&&g.q===0&&!sp.custom&&!altered()) line="<b class=\"strong\">"+esc(QM_DELTA.text)+"</b> "+line;
  if(nAtoms>1) line+=" Applies to every atom drawn with its own cloud, and to the pair forces worked out from those clouds.";
  setHTML($("methAtomLine"),line);
  let t="<b>Solved here:</b> "+esc(atomMethod(m))+". ";
  if(m.spin) t+="Each subshell is taken as round, with as many parallel spins as Hund's rule allows; the splitting into terms and spin–orbit coupling are not included. ";
  if(m.rel) t+="Relativity enters as the mass increase of fast electrons and the Darwin term; spin–orbit splitting is averaged out and the nucleus is a point. ";
  const f=k=>fmtNum(IE_MEAN[k][0],2);
  t+="Over the "+IE_MEAN[""][1]+" elements with a measured first ionisation energy, the solved value misses it by "+f(mk)+" eV on average this way ("+f("sr")+" with both switches on, "+f("s")+" with spin only, "+f("r")+" with relativity only, "+f("")+" with neither). Relativity on its own does not improve ionisation energies; it corrects the size and the inner levels of heavy atoms. ";
  t+="<b>Tail correction.</b> Far from the atom the potential is replaced by −(q+1)/r, the pull an outer electron really feels there (R. Latter, Phys. Rev. 99, 510, 1955). This lowers the orbital energies shown in the orbital book by about 1 to 5 eV compared with the plain functional. The ionisation energy on the tile is worked out differently: from the total energies of the atom and its ion, with the plain functional and no tail correction. ";
  t+="The functional is an approximation. The plain functional is checked against the independent programs PySCF and GPAW and the exact one-electron formulas; the tail-corrected levels shown here are checked against an independent SciPy solution in the same potential (VALIDATION.md). ";
  setHTML($("methAtomNote"),t);
}

/* ---- the molecule controls ---- */
function molMethodSet(k,v){ if(S[k]===v) return; S[k]=v; MOL.solo=null; MOL.soloB=false; say(""); jobCancel(true); structural(false); }
$("mMethSeg").addEventListener("click",e=>{ const b=e.target.closest("[data-mmeth]"); if(b) molMethodSet("mmeth",b.dataset.mmeth); });
$("mBasisSeg").addEventListener("click",e=>{ const b=e.target.closest("[data-mbasis]"); if(b){ S.mbasisBy=null; molMethodSet("mbasis",b.dataset.mbasis); } });      // a basis set chosen here stays chosen
document.querySelectorAll("[data-mq]").forEach(b=>b.onclick=()=>{ const q=Math.max(-2,Math.min(2,(S.mq|0)+(+b.dataset.mq))); if(q===S.mq){ say("The charge of the molecule can be set from −2 to +2 here.",{bad:true}); return; } S.munp=null; molMethodSet("mq",q); });
document.querySelectorAll("[data-munp]").forEach(b=>b.onclick=()=>{ const st=molSetup(), ne=st.ne, par=((ne%2)+2)%2, u=Math.max(par,Math.min(Math.min(ne,6),st.unp+(+b.dataset.munp)));
  if(u===st.unp){ say(u===par?"With "+fmtCountOf(ne,"electron","electrons")+", "+(par?"one is always left unpaired.":"none need be unpaired."):"At most six unpaired electrons can be asked for here.",{bad:true}); return; } molMethodSet("munp",u===par?null:u); });
function methMolUI(){
  const st=molSetup(), shown=molShown(), r=shown?MOL.res:null;
  document.querySelectorAll("[data-mmeth]").forEach(b=>{ const on=b.dataset.mmeth===st.method; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
  document.querySelectorAll("[data-mbasis]").forEach(b=>{ const k=b.dataset.mbasis, on=k===st.basis, bad=S.groups.find(g=>!QENG.supports(k,g.Z)); b.classList.toggle("on",on); b.setAttribute("aria-pressed",on);
    b.setAttribute("aria-disabled",!!bad&&!on); b.title=plain(Q_BHINT[k])+(bad?" · It has no data for "+NAME[bad.Z-1].toLowerCase()+", which is in this scene.":"")+" · "+QBAS[k].cite; });
  $("mqOut").textContent=fmtChargeNum(st.charge); $("munpOut").textContent=st.unp; $("munpOut").title=["all electrons paired (a singlet)","one unpaired electron (a doublet, a radical)","two unpaired electrons (a triplet)","three unpaired electrons (a quartet)","four unpaired electrons (a quintet)"][st.unp]||st.unp+" unpaired electrons";
  let line;
  if(st.why) line="<b>Not solved as a whole:</b> "+esc(st.why[0].toUpperCase()+st.why.slice(1))+".";
  else line="<b>"+esc(st.label)+"</b>: "+fmtCount(st.legacy?st.legNb:st.nbf)+" basis functions, "+fmtCountOf(st.ne,"electron","electrons")+(st.unp?", "+st.unp+" unpaired (spin-up and spin-down electrons get their own orbitals)":"")+". Solving takes "+fmtWait(qmEnergyMs(st)+500)+", an estimate. "+(molLive()?"Quick enough to be solved again at every step, so Run moves the atoms on quantum forces.":simLiveQuick()?"Too slow to solve again at every step, so Run is not offered with this method: Hartree–Fock with STO-3G is quick enough for this molecule.":"Too slow to solve again at every step: to run forces, set Molecule to Separate atoms (World and physics).");
  setHTML($("methMolLine"),line);
  setHTML($("methMolNote"),Q_HINT[st.method]+" "+Q_BHINT[st.basis]+" Waiting times are estimated from timings in a browser on a 4-core desktop.");
  let pv="";
  if(r){ const dft=/^(lda|pbe|b3lyp)$/.test(r.method||"");
    pv="<b>"+esc(molLabel(r))+"</b> · total energy "+fmtNum(r.Etot,6)+" hartree in "+fmtCountOf(r.iters,"cycle","cycles")+". Basis set "+QBAS[r.basis||"sto-3g"].name+": published; data from the Basis Set Exchange (Pritchard et al. 2019). ";
    if(dft) pv+="Integrated on "+fmtCount(r.gridPoints)+" grid points, which hold "+fmtNum(r.gridElectrons,5)+" of the "+r.Ne+" electrons. ";
    if(moUn(r)){ const u=r.nalpha-r.nbeta; pv+="Unrestricted: ⟨S²⟩ = "+fmtNum(r.S2,3)+"; a pure state with "+u+" unpaired has "+fmtNum(u/2*(u/2+1),3)+(r.S2-u/2*(u/2+1)>0.1?", so other spin states are mixed in":"")+". "; }
    pv+="A finite basis set and an approximate method: energies, dipoles and gaps are estimates whose quality depends on both. Not relativistic. Checked against PySCF, an independent quantum-chemistry program: total energies agree to 0.000001 hartree for the same method and basis set"+(dft?" on the same grid; the grid adds less than 0.00005 hartree":"")+"."; }
  setHTML($("methProv"),pv); $("methProv").hidden=!pv; $("methProv").title=r?QBAS[r.basis||"sto-3g"].cite+(QMETH[r.method||"hf"]?" · "+QMETH[r.method||"hf"].cite:""):"";
  jobUI();
}
function methUI(){
  const cand=molCand(), act=molActive(), st=cand?molSetup():null;
  $("methMol").hidden=!cand; $("methAtom").hidden=act;
  $("sumMeth").textContent=act?(molShown()?molLabel(MOL.res):st.label):MODE_SHORT[modeKey(atomMode())];
  if(!act) methAtomUI(); if(cand) methMolUI();
}

/* ---- geometry optimisation and vibrations: jobs in their own worker, so Cancel is instant and the cloud worker stays free ---- */
const JOB={id:0,w:null,on:false,kind:"",phase:"",prog:0,t0:0,est:0,queue:[],play:false,busy:false,nPlayed:0,start:null,E0:0,opt:null,vib:null,note:"",pend:null,final:null};
const VIB={on:false,k:-1,u:0.5,base:null,disp:null,t0:0,per:2,A:0,key0:""};
function jobWorker(){
  if(JOB.w) return JOB.w;
  try{ const src="const eng=("+molEngine.toString()+")();let jlive=0;function jtick(id){if(jlive!==id)return;let f;try{f=eng.jobTick();}catch(err){jlive=0;postMessage({id,job:true,error:String(err&&err.message||err)});return;}if(!f){jlive=0;return;}postMessage(f);if(f.done){jlive=0;return;}setTimeout(()=>jtick(id),0);}"+
      "onmessage=e=>{const d=e.data;try{if(d.type==='job'){eng.jobStart(d);jlive=d.id;jtick(d.id);}else if(d.type==='jobStop'){jlive=0;eng.jobStop();}}catch(err){postMessage({id:d.id,job:true,error:String(err&&err.message||err)});}};";
    JOB.w=new Worker(URL.createObjectURL(new Blob([src],{type:"text/javascript"}))); JOB.w.onmessage=e=>jobFrame(e.data); JOB.w.onerror=()=>jobFail("the background worker stopped");
  }catch(e){ JOB.w=null; }
  return JOB.w;
}
function jobWhy(kind){ const st=molSetup();
  if(!molCand()||st.why) return "it needs a molecule that can be solved as a whole"+(st.why&&molCand()?" ("+st.why+")":"");
  if(altered()) return "the constants are changed; these calculations are offered for our universe";
  if(st.method==="mp2"&&st.n>(kind==="opt"?4:3)) return "MP2 has no direct formula for the forces here, so each one costs many energies: "+(kind==="opt"?"optimisation is offered up to 4 atoms":"vibrations are offered up to 3 atoms")+" with MP2. Choose another method";
  if(typeof Worker==="undefined") return "this browser gave the page no background worker";
  return ""; }
function jobEst(kind){ const st=molSetup(), f=qmForceMs(st); return kind==="opt"?7*f:(JOB.opt&&JOB.opt.key===molKeyNow()&&JOB.opt.converged?0:7*f)+qmVibForces(st)*f; }
function jobBegin(kind,sure){
  const why=jobWhy(kind); if(why){ say("Not offered here: "+why+".",{bad:true}); return; }
  if(JOB.on||JOB.play){ say("One calculation is still running. Wait for it, or press Cancel under Method."); return; }
  const est=jobEst(kind);
  if(est>20000&&!sure){ JOB.ask={kind,est,key:molKeyNow(),long:est>300000}; say(""); refreshUI(); try{ $("jobAsk").scrollIntoView({block:"nearest"}); }catch(e){} return; }      // asked under the buttons, and it waits there: a passing message could be missed
  JOB.ask=null;
  if(SIM.on) simStop(false); vibStop(); if(MOL.solo!=null){ MOL.solo=null; MOL.soloB=false; }
  const w=jobWorker(); if(!w){ say("Not offered here: this browser gave the page no background worker.",{bad:true}); return; }
  const st=molSetup(), atoms=molAtoms().map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})), had=JOB.opt&&JOB.opt.key===molKeyNow()&&JOB.opt.converged, job=kind==="opt"?"opt":had?"freq":"optfreq";
  Object.assign(JOB,{id:JOB.id+1,gen:(JOB.gen||0)+1,on:true,kind,job,phase:job==="freq"?"vibrations":"optimising",prog:0,t0:performance.now(),est,queue:[],play:false,busy:false,nPlayed:0,start:atoms,E0:NaN,note:"",pend:null,final:null,groups:molAtoms().map(a=>a.g)});
  if(kind==="opt"||!had) JOB.opt=null; JOB.vib=null;
  w.postMessage(Object.assign({type:"job",job,id:JOB.id,atoms,follow:true,T:S.temp>0?S.temp:298.15,fwhm:20,max:4500},{method:st.method,basis:st.basis,charge:st.charge,mult:st.mult}));
  say(""); refreshUI();
}
function jobFail(msg){ if(!JOB.on) return; JOB.on=false; if(JOB.w){ try{ JOB.w.terminate(); }catch(e){} JOB.w=null; } say("The calculation stopped: "+msg+".",{bad:true}); jobSettle(); }
function jobCancel(silent){
  const was=JOB.on||JOB.play; if(JOB.on&&JOB.w){ try{ JOB.w.terminate(); }catch(e){} JOB.w=null; }      // ending the worker stops it at once; the next job makes a new one
  JOB.on=false; JOB.queue=[]; JOB.final=null; JOB.pend=null; JOB.gen=(JOB.gen||0)+1;
  JOB.ask=null;
  if(JOB.play){ JOB.play=false; JOB.busy=false; if(MOL.staged){ MOL.staged=null; MOL.id++; MOL.pending=false; }
    if(S.groups.every(g=>g.pos)) requestMol(); }      // while another scene is being loaded its atoms have no positions yet: the loader asks for the solve itself
  if(was&&!silent){ say(JOB.nPlayed?"Cancelled. The atoms stay at the last step reached; Undo brings back the starting shape.":"Cancelled. Nothing was changed."); refreshUI(); }
}
function jobFrame(f){
  if(!f||f.id!==JOB.id||!JOB.on) return;
  if(f.error){ jobFail(String(f.error).replace(/\.$/,"")); return; }
  if(f.progress!==undefined) JOB.prog=f.progress;
  if(f.job==="opt"&&f.atoms&&f.E!==undefined&&!f.done&&!f.optDone){ if(isNaN(JOB.E0)) JOB.E0=f.E; JOB.E1=f.E; if(f.accepted!==false) JOB.queue.push({atoms:f.atoms,E:f.E,step:f.step}); JOB.phase="optimising · step "+f.step; }
  if(f.job==="opt"&&(f.done||f.optDone)){ JOB.pend={converged:!!f.converged,steps:f.steps,reason:f.reason,energies:f.energies?Array.from(f.energies):[],label:f.label,gmax:f.gmax};
    if(f.E!==undefined) JOB.E1=f.E; if(f.atoms) JOB.queue.push({atoms:f.atoms,E:f.E,last:true}); JOB.phase=f.done?"":"vibrations"; }
  if(f.job==="freq"&&f.saddle){ JOB.note="The first shape found was a saddle point (an imaginary frequency of "+fmtCount(Math.abs(f.imaginary))+"i cm⁻¹), so the atoms were moved off it and optimised again."; JOB.phase="optimising again"; }
  if(f.job==="freq"&&f.phase){ JOB.phase="vibrations · "+f.phase+(f.total?" "+f.i+" of "+f.total:""); }
  if(f.job==="freq"&&f.done){ JOB.final=f; if(f.opt) JOB.pend=Object.assign(JOB.pend||{},{converged:f.opt.converged,steps:f.opt.steps,reason:f.opt.reason,energies:Array.from(f.opt.energies||[]),label:f.label,gmax:f.opt.gmax}); if(f.atoms&&JOB.job!=="freq") JOB.queue.push({atoms:f.atoms,E:f.E,last:true}); }
  if(f.done){ JOB.on=false; }
  jobPump(); jobUI(); hud();
}
/* the atoms are moved through the real intermediate geometries: each step is shown only once its own cloud has been solved */
const jobLater=ms=>{ const g=JOB.gen; setTimeout(()=>{ if(g===JOB.gen) jobPump(); },ms); };      // a step scheduled before a cancel or a new job must not run after it
function jobPump(){
  if(JOB.busy) return;
  if(!JOB.queue.length){ if(!JOB.on) jobSettle(); return; }
  const st=molSetup(), slow=qmEnergyMs(st)>1800; let fr=JOB.queue.shift();
  if(slow||JOB.queue.length>10) while(JOB.queue.length){ fr=JOB.queue.shift(); if(!slow&&JOB.queue.length<=8) break; }      // a slow molecule, or a long path: skip ahead, always ending on the last geometry
  if(!JOB.on) while(JOB.queue.length&&JOB.queue[0].last&&fr.last) fr=JOB.queue.shift();
  if(!S.groups.every(g=>g.pos)){ jobCancel(true); return; }
  const lastOne=!JOB.on&&!JOB.queue.length, at0=molAtoms(); if(fr.atoms.length!==at0.length||!JOB.start||at0.some((a,i)=>!JOB.start[i]||a.Z!==JOB.start[i].Z)){ jobCancel(true); return; }      // the scene is no longer the molecule this job was started for
  let c=[0,0,0]; fr.atoms.forEach(p=>{ c[0]+=p[0]; c[1]+=p[1]; c[2]+=p[2]; }); c=c.map(v=>v/fr.atoms.length);
  const pos=fr.atoms.map(p=>[p[0]-c[0],p[1]-c[1],p[2]-c[2]]), atoms=at0.map((a,i)=>({Z:a.Z,x:pos[i][0],y:pos[i][1],z:pos[i][2]}));
  if(Math.max(...pos.map((p,i)=>Math.hypot(p[0]-at0[i].x,p[1]-at0[i].y,p[2]-at0[i].z)))<2e-4&&molShown()){ if(lastOne) jobSettle(); else jobLater(0); return; }      // nothing to move
  if(!JOB.nPlayed) undoPush(JOB.kind==="opt"?"optimised the geometry":"optimised the geometry for its vibrations");
  JOB.play=true; JOB.busy=true; const key=molKeyOf(atoms)+st.sig, id=++MOL.id, K=Math.min(300000,S.count*1000,lastOne?1e9:60000);
  molWorker(); clearTimeout(MOL.timer); MOL.pending=true; MOL.progress=0; MOL.err=""; MOL.want=key;
  molMsg=Object.assign({id,atoms,K,solo:null,key,groups:at0.map(a=>a.g)},st.gen||{});
  MOL.staged={apply(){ if(molAtoms().length!==pos.length){ JOB.busy=false; jobCancel(true); return; } let i=0; const M=S.recipe.kind==="mol"?MOLS[S.recipe.id]:null, old=S.recipe.opt;
      S.groups.forEach(g=>{ g.pos.forEach(p=>{ const q=pos[i++]; p[0]=q[0]; p[1]=q[1]; p[2]=q[2]; }); g.sites=g.pos; }); S.spacing=1;
      if(S.recipe.kind!=="bio"){ const nm=old?old.name:M?M.label.split(" · ")[0]:"", sy=old?old.sym:M&&!M.imp?M.name:""; S.recipe={kind:"custom",opt:{name:nm,sym:sy,label:st.label,steps:0}}; label=(nm||"Molecule")+" · computed geometry"; }
      simAfterMove(); JOB.nPlayed++; JOB.busy=false; jobLater(lastOne?0:reduce?0:320); },
    fail(){ JOB.busy=false; jobCancel(true); }};
  molSend(); hud();
}
function jobGeom(atoms){ const A=1/ANG, at=atoms.map(a=>({Z:a.Z,x:a.x*A,y:a.y*A,z:a.z*A})); return {at,bonds:IO.guessBonds({atoms:at}).map(b=>[b.i,b.j])}; }
function jobSettle(){ // the job is over and every step has been played: write the report
  JOB.play=false; JOB.busy=false; const st=molSetup(), key=molKeyNow(), now=molAtoms(), P=JOB.pend;
  if(P){ const a=jobGeom(JOB.start), b=jobGeom(now), ch=[], d=(g,i,j)=>Math.hypot(g.at[i].x-g.at[j].x,g.at[i].y-g.at[j].y,g.at[i].z-g.at[j].z), sy=i=>SYM[now[i].Z-1];
    const ang=(g,i,j,k)=>{ const u=[g.at[i].x-g.at[j].x,g.at[i].y-g.at[j].y,g.at[i].z-g.at[j].z], v=[g.at[k].x-g.at[j].x,g.at[k].y-g.at[j].y,g.at[k].z-g.at[j].z]; return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/Math.hypot(...u)/Math.hypot(...v))))*180/Math.PI; };
    const seen={}; b.bonds.forEach(([i,j])=>{ const t=sy(i)+"–"+sy(j), d0=d(a,i,j), d1=d(b,i,j), k=t+":"+d0.toFixed(3)+":"+d1.toFixed(3); if(seen[k]) return; seen[k]=1; ch.push({w:Math.abs(d1-d0)*40,t:t+" "+fmtNum(d0,3)+" → "+fmtNum(d1,3)+" Å"}); });
    const nb=now.map(()=>[]); b.bonds.forEach(([i,j])=>{ nb[i].push(j); nb[j].push(i); });
    nb.forEach((l,j)=>{ for(let x=0;x<l.length;x++) for(let y=x+1;y<l.length;y++){ const a0=ang(a,l[x],j,l[y]), a1=ang(b,l[x],j,l[y]), t=sy(l[x])+"–"+sy(j)+"–"+sy(l[y]), k=t+":"+a0.toFixed(1)+":"+a1.toFixed(1); if(seen[k]) continue; seen[k]=1; ch.push({w:Math.abs(a1-a0),t:t+" "+fmtNum(a0,1)+"° → "+fmtNum(a1,1)+"°"}); } });
    ch.sort((p,q)=>q.w-p.w); const E=P.energies, dE=isFinite(JOB.E0)&&isFinite(JOB.E1)?(JOB.E1-JOB.E0)*HA:0;
    JOB.opt={key,converged:P.converged,steps:P.steps,label:st.label,gmax:P.gmax,dE,changes:ch.slice(0,4).map(c=>c.t),note:JOB.note,energies:E};
    if(S.recipe.opt){ S.recipe.opt.steps=P.steps; S.recipe.opt.label=st.label; } }
  if(JOB.final){ const f=JOB.final; JOB.vib={key,f,label:st.label,atoms:now.map(a=>({Z:a.Z,x:a.x,y:a.y,z:a.z})),thermoT:null,thermo:null}; if(chartTab()!=="ir"&&!RUN.scn){ S.tab="ir"; if(chartHidden()&&S.chartOff==null) S.chartOff=false; } }
  JOB.pend=null; JOB.final=null; JOB.queue=[];
  const o=JOB.opt&&JOB.opt.key===key?JOB.opt:null;
  say(JOB.vib&&JOB.vib.key===key?"Vibrations found: "+fmtCountOf(JOB.vib.f.freqs.length,"mode","modes")+". Pick one under Method, or in the Infrared spectrum chart, to see it swing.":o?(o.converged?"Geometry optimised in "+fmtCountOf(o.steps,"step","steps")+". Undo brings back the starting shape.":"The optimisation stopped before the forces were small enough."):"");
  if(!molShown()) requestMol(); refreshUI(); buildTags(); dirty=true;
}
$("jobOpt").onclick=()=>jobBegin("opt"); $("jobVib").onclick=()=>jobBegin("vib"); $("jobCancel").onclick=()=>jobCancel();
$("jobAskGo").onclick=()=>{ const a=JOB.ask; if(!a) return; JOB.ask=null; jobBegin(a.kind,true); };
$("jobAskNo").onclick=()=>{ JOB.ask=null; refreshUI(); };
$("simFix").onclick=()=>{ if(!simLiveQuick()) return; undoPush("changed the method"); S.mmeth="hf"; S.mbasis="sto-3g"; MOL.solo=null; MOL.soloB=false; jobCancel(true); structural(false);
  say("Method set to Hartree–Fock with STO-3G, the quickest here. Press Run to watch the molecule move.",{act:"Undo",run:undoRun}); };
function jobUI(){
  const st=molSetup(), busy=JOB.on||JOB.play, key=st.why?"":molKeyNow(), wo=jobWhy("opt"), wv=jobWhy("vib");
  $("jobOpt").setAttribute("aria-disabled",!!wo||busy); $("jobVib").setAttribute("aria-disabled",!!wv||busy);
  $("jobOpt").title="Optimise geometry · move the atoms downhill until the forces on them vanish"+(wo?" · not offered here: "+wo:""); $("jobVib").title="Vibrations · every way the molecule can vibrate, how strongly each absorbs infrared light, and the thermochemistry"+(wv?" · not offered here: "+wv:"");
  $("jobBusy").hidden=!busy;
  if(JOB.ask&&(busy||(JOB.ask.kind==="opt"?wo:wv)||JOB.ask.key!==key)) JOB.ask=null;      // the molecule or the method changed: the question no longer applies
  { const a=JOB.ask; $("jobAsk").hidden=!a; $("jobVib").classList.toggle("on",!!a&&a.kind==="vib"); $("jobOpt").classList.toggle("on",!!a&&a.kind==="opt");
    if(a){ const nm=a.kind==="opt"?"Optimise geometry":"Vibrations"; setHTML($("jobAskTxt"),"<b>Not started yet.</b> "+nm+" will take "+fmtWait(a.est)+" here (an estimate)"+(a.long?": a smaller basis set or a faster method would be quicker":"")+". It runs in the background and can be cancelled."); setText($("jobAskGo"),"Start · "+fmtWait(a.est).replace(/^about /,"")); } }
  if(busy){ const el=(performance.now()-JOB.t0)/1000; setText($("jobBusyTxt"),(JOB.on?(JOB.phase||"working"):"showing the steps")+" · "+fmtCount(el)+" s"); $("jobBar").style.width=Math.round(100*Math.max(0.02,Math.min(1,JOB.on?JOB.prog:1)))+"%"; }
  setHTML($("jobNote"),wo&&wv?"Not offered here: "+esc(wo)+".":
    "<b>Optimise geometry</b> moves the atoms downhill until the forces on them vanish, showing each step: "+fmtWait(jobEst("opt"))+". <b>Vibrations</b> "+(JOB.opt&&JOB.opt.key===key&&JOB.opt.converged?"uses this optimised shape":"optimises first")+", then finds every vibration, its infrared strength and the thermochemistry: "+fmtWait(jobEst("vib"))+". Estimates."+(wv&&!wo?" Vibrations are not offered here: "+esc(wv)+".":""));
  const o=JOB.opt&&JOB.opt.key===key&&!busy?JOB.opt:null; $("optOut").hidden=!o;
  if(o){ const dft=/^(LDA|PBE|B3LYP|unrestricted (LDA|PBE|B3LYP))/.test(o.label), mp2=/^MP2/.test(o.label);
    setHTML($("optOut"),(o.converged?"<b>Solved here:</b> geometry optimised on the "+esc(o.label)+" energy surface in "+fmtCountOf(o.steps,"step","steps")+"; largest remaining force "+fmtNum(o.gmax,5)+" hartree/bohr. ":"<b>Stopped after "+fmtCountOf(o.steps,"step","steps")+"</b> before the forces were small enough: the shape shown is not yet the equilibrium shape. ")+
      "The energy fell by "+fmtEnergy(Math.abs(o.dE))+" eV. "+(o.changes.length?"Largest changes: "+o.changes.map(esc).join("; ")+". ":"")+(o.note?esc(o.note)+" ":"")+
      "This is the equilibrium shape for this method and basis set, not the measured one. "+(mp2?"Forces from energy differences (no direct MP2 formula here).":dft?"Forces: derivatives of the energy; the small change of the integration grid as atoms move is left out.":"Forces: exact derivatives of the energy.")); }
  vibUI(key,busy);
}
/* ---- the list of vibrations, the swing of one mode, thermochemistry ---- */
const vibNow=key=>JOB.vib&&JOB.vib.key===(key===undefined?(molSetup().why?"":molKeyNow()):key)?JOB.vib:null;
const fsOf=cm=>33356.41/Math.abs(cm);      // period of one swing in femtoseconds: 1 / (speed of light × wavenumber)
const freqText=v=>v<0?fmtCount(-v)+"i":fmtCount(v);
function vibUI(key,busy){
  const V=busy?null:vibNow(key); $("vibBox").hidden=!V; if(!V){ return; }
  const f=V.f, n=f.freqs.length;
  setText($("vibMeta"),fmtCountOf(n,"mode","modes")+" · "+V.label+" · harmonic");
  setHTML($("vibRows"),f.freqs.map((v,k)=>`<tr data-vib="${k}" tabindex="0" class="${VIB.on&&VIB.k===k?"on":""}"${VIB.on&&VIB.k===k?' aria-current="true"':""} title="${v<0?"Imaginary frequency: along this motion the energy falls, so the shape is a saddle point":TAP+" to see this vibration swing"}"><td><span class="orb"><i style="--c:${v<0?"var(--down)":"var(--accent)"}"></i>${k+1}</span></td><td>${freqText(v)}</td><td>${f.ir?fmtNum(f.ir[k],1):NA}</td><td>${v?fmtSig(fsOf(v),3)+" fs":NA}</td></tr>`).join(""));
  document.querySelectorAll("[data-vamp]").forEach(b=>{ const on=+b.dataset.vamp===S.vamp; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
  $("vibStopBtn").setAttribute("aria-disabled",!VIB.on);
  let t="";
  if(VIB.on){ const v=f.freqs[VIB.k]; t+="<b>Mode "+(VIB.k+1)+", "+freqText(v)+" cm⁻¹.</b> The nuclei follow the computed mode. Swing shown: "+S.vamp+" × the zero-point amplitude ("+fmtLen(VIB.A/S.vamp*A0)+" along the mode)"+(S.vamp>1?", exaggerated so it can be seen":"")+". One swing takes "+fmtNum(VIB.per,1)+" s here and "+fmtSig(fsOf(v),3)+" fs in reality. The cloud is the solved cloud of the resting shape, each point carried along with its nearest atom: it is not solved again during the swing. "; }
  t+="<b>Solved here:</b> harmonic vibrations of "+esc(V.label)+", from second derivatives of the energy. Measured bands differ, usually lying lower: real bonds are anharmonic and the method is approximate. ";
  t+=f.ir?"Infrared strength in km/mol, from how much each vibration changes the dipole moment (double-harmonic approximation). ":"MP2: frequencies only, no infrared strengths. ";
  if(f.stationary===false) t+="<b>The forces are not zero at this geometry, so these frequencies are not meaningful: optimise the geometry first.</b> ";
  if(f.nImaginary>0) t+="<b>"+(f.nImaginary===1?"One imaginary frequency":f.nImaginary+" imaginary frequencies")+": this shape is a saddle point (the top of a barrier), not a minimum.</b> ";
  { const dft=/(LDA|PBE|B3LYP)/.test(V.label);
    t+="Checked against PySCF, an independent quantum-chemistry program: frequencies agree to 0.5 cm⁻¹ and strengths to 0.3 km/mol for the same method, basis set and geometry"+(dft?", on the same integration grid. The grid used here is coarser than a converged one, which moves the frequencies of a density functional by up to about 3 cm⁻¹":"")+". The geometry found here with the default stopping rule is within about 0.001 Å of the one an independent optimiser finds."; }
  setHTML($("vibNote"),t);
  const T=S.temp; if(V.thermoT!==T){ V.thermoT=T; V.thermo=null; try{ V.thermo=QENG.thermo(V.atoms,Array.from(f.freqs),{T:T>0?T:298.15,P:101325,E:f.E,masses:f.masses?Array.from(f.masses):undefined,mult:molSetup().mult}); }catch(e){ V.thermo=null; } }
  const th=V.thermo, kJ=2625.4996, kv=[];
  if(th){ kv.push(["Zero-point energy",fmtNum(th.zpe*kJ,1)+" kJ/mol"]);
    if(T>0){ kv.push(["Enthalpy above the energy at rest",fmtNum(th.enthalpyCorrection*kJ,1)+" kJ/mol"],["Gibbs energy above the energy at rest",fmtNum(th.gibbsCorrection*kJ,1)+" kJ/mol"],["Entropy",fmtNum(th.S,1)+" J/(mol K)"],["Heat capacity at constant pressure",fmtNum(th.Cp,1)+" J/(mol K)"]); }
    kv.push(["Rotational symmetry number",String(th.sigma)]); }
  setHTML($("thermoOut"),kv.map(x=>`<span>${x[0]}</span><span>${x[1]}</span>`).join(""));
  setHTML($("thermoNote"),th?"<b>Published model:</b> ideal gas, rigid rotor, harmonic oscillator (McQuarrie 1976), "+(T>0?"at "+fmtTemp(T)+" (the Temperature slider) and 101,325 Pa":"zero-point energy only at 0 K: raise Temperature for the rest")+". Slow twisting motions are treated as vibrations, which overestimates their entropy. Atomic masses: standard atomic weights. The symmetry number (in how many ways the molecule can be turned so that it looks the same) is found from the shape.":"");
}
function vibBake(){ // one buffer holding both turning points of the swing; the view glides between them (the same drawing path as a molecule on quantum forces)
  const r=MOL.res, n=r.pos.length/3, d=new Float32Array(n*ST2), solo=r.solo!=null, cp=rgb("#338ced"), cn=rgb("#e76624"), mc=[]; for(let i=0;i<r.nocc;i++) mc.push(moColor(i,r.nocc));
  for(let i=0;i<n;i++){ const o=i*ST2, a=r.near[i]*3, dx=VIB.disp[a], dy=VIB.disp[a+1], dz=VIB.disp[a+2], x=r.pos[i*3], y=r.pos[i*3+1], z=r.pos[i*3+2];
    d[o]=x+dx; d[o+1]=y+dy; d[o+2]=z+dz; const c=S.color==="elem"||S.color==="part"?rgb(groupHex(r.groups[r.near[i]])):solo?(r.sgn[i]>0?cp:cn):mc[Math.min(r.mo[i],r.nocc-1)];
    d[o+3]=c[0]; d[o+4]=c[1]; d[o+5]=c[2]; d[o+6]=MOL.rank[i]; d[o+7]=MOL.spin[i*4]; d[o+8]=MOL.spin[i*4+1]; d[o+9]=MOL.spin[i*4+2]; d[o+10]=MOL.spin[i*4+3]; d[o+11]=x-dx; d[o+12]=y-dy; d[o+13]=z-dz; }
  MOL.n=n; MOL.run=true; if(gl){ if(!MOL.vbo) MOL.vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,MOL.vbo); gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW); }
}
function vibPlay(k){
  const V=vibNow(); if(!V||!(k>=0&&k<V.f.modes.length)) return;
  if(VIB.on&&VIB.k===k){ vibStop(); refreshUI(); return; }
  if(JOB.on||JOB.play||SIM.on){ say(SIM.on?"Pause the forces first: a vibration is shown on the resting molecule.":"Wait for the calculation to finish.",{bad:true}); return; }
  if(!molShown()){ say("The atoms have moved since these vibrations were computed. Press Vibrations again.",{bad:true}); return; }
  const key0=molKeyNow(); if(VIB.on) vibStop(false,true);
  const m=V.f.modes[k], at=molAtoms(), A=m.amplitude*S.vamp; VIB.key0=key0; if(!(A>0)||!MOL.res||!MOL.res.near){ say("This mode has no computed amplitude to show.",{bad:true}); return; }
  VIB.base=at.map(a=>[a.x,a.y,a.z]); VIB.disp=new Float32Array(at.length*3); for(let i=0;i<at.length*3;i++) VIB.disp[i]=m.vector[i]*A;
  VIB.k=k; VIB.A=A; VIB.per=Math.max(0.6,Math.min(3,3000/Math.max(1,Math.abs(m.freq)))); VIB.t0=performance.now(); VIB.u=0.5; VIB.on=true; vibBake(); refreshUI();
}
function vibTick(now){
  const s=Math.sin(2*Math.PI*(now-VIB.t0)/1000/VIB.per); VIB.u=0.5-0.5*s; let i=0;
  S.groups.forEach(g=>g.pos.forEach(p=>{ const b=VIB.base[i]; if(b){ p[0]=b[0]+VIB.disp[i*3]*s; p[1]=b[1]+VIB.disp[i*3+1]*s; p[2]=b[2]+VIB.disp[i*3+2]*s; } i++; })); simAfterMove();
}
function vibStop(quiet,keep){ // back to rest; quiet: the caller redraws everything itself; keep: another mode starts at once
  if(!VIB.on) return; VIB.on=false; let i=0; S.groups.forEach(g=>{ if(g.pos) g.pos.forEach(p=>{ const b=VIB.base[i++]; if(b){ p[0]=b[0]; p[1]=b[1]; p[2]=b[2]; } }); });      // groups just replaced by a loader have no positions yet
  MOL.run=false; VIB.k=-1; if(keep) return; if(MOL.res&&MOL.res.pos) bakeMol(); if(!quiet){ simAfterMove(); dirty=true; } }
$("vibRows").addEventListener("click",e=>{ const tr=e.target.closest("[data-vib]"); if(tr) vibPlay(+tr.dataset.vib); });
$("vibStopBtn").onclick=()=>{ if(!VIB.on){ say("No vibration is being shown. Pick a row above.",{bad:true}); return; } vibStop(); refreshUI(); };
document.querySelectorAll("[data-vamp]").forEach(b=>b.onclick=()=>{ S.vamp=+b.dataset.vamp; if(VIB.on){ const k=VIB.k; vibStop(false,true); vibPlay(k); } else refreshUI(); });
/* ---- the infrared spectrum chart ---- */
function drawIR(){
  const V=vibNow(), B=chartBase(), {W,H,m,pw,ph}=B, msg=t=>{ ctx.fillStyle=THEME.dim; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(t,m.l+pw/2,m.t+ph/2); };
  if(!V){ $("chartLegend").innerHTML=chartTitle("Infrared spectrum",sceneTitle); msg(JOB.on||JOB.play?"computing the vibrations…":"press Vibrations under Method to compute this molecule's infrared spectrum"); CH={kind:"ir",B,hit:null,V:null}; return; }
  const f=V.f, fr=Array.from(f.freqs), top=Math.max(4000,Math.ceil((Math.max(...fr,0)+250)/500)*500), X=v=>m.l+(top-v)/top*pw;      // chemists' convention: high wavenumbers on the left
  if(f.ir&&V.spTop!==top){ V.spTop=top; try{ V.sp=QENG.irSpectrum(fr,Array.from(f.ir),{fwhm:20,min:0,max:top,step:2}); }catch(e){ V.sp=f.spectrum; } }      // the curve over the whole axis: an instant sum of the computed lines
  const sp=f.ir?V.sp:null;
  $("chartLegend").innerHTML=chartTitle(sp?"Infrared absorption, km/mol per cm⁻¹":"Vibration frequencies",sceneTitle+" · "+V.label+" · harmonic, unscaled")+(sp?`<span><i class="sw line" style="--c:var(--s)"></i>each line drawn 20 cm⁻¹ wide, a display choice</span><span><i class="sw" style="--c:var(--accent)"></i>computed lines</span>`:`<span>MP2: frequencies only, no strengths</span>`);
  let ymax=0; if(sp) for(let i=0;i<sp.y.length;i++) if(sp.x[i]<=top&&sp.y[i]>ymax) ymax=sp.y[i]; const flat=!(ymax>1e-6); if(flat) ymax=1;      // no infrared-active vibration (N₂, H₂ ...): strengths are zero to rounding, and an axis scaled to that rounding noise would never finish drawing
  const step=niceStep(ymax/4); ymax=Math.ceil(ymax/step-1e-9)*step; const Y=v=>m.t+ph-(v/ymax)*ph; if(sp) yAxis(B,ymax,step,Y);
  ctx.textAlign="center"; ctx.textBaseline="top";
  for(let v=0;v<=top;v+=500){ const x=Math.round(X(v))+.5; ctx.strokeStyle=THEME.grid; ctx.beginPath(); ctx.moveTo(x,m.t); ctx.lineTo(x,m.t+ph); ctx.stroke(); ctx.fillStyle=THEME.dim; ctx.fillText(fmtCount(v),x,m.t+ph+5); }
  ctx.textAlign="left"; ctx.fillStyle=THEME.faint; ctx.fillText("wavenumber, cm⁻¹  ·  click a line to see that vibration swing",m.l,H-15);
  const imax=f.ir?Math.max(...Array.from(f.ir),1e-9):1, sticks=fr.map((v,k)=>({k,v,x:X(Math.max(0,v)),h:v<0?0:f.ir?Math.max(3,f.ir[k]/imax*ph*0.92):ph*0.5,im:v<0}));
  if(sp){ ctx.beginPath(); let pen=false; for(let i=0;i<sp.x.length;i++){ if(sp.x[i]>top) break; const x=X(sp.x[i]), y=Y(sp.y[i]); pen?ctx.lineTo(x,y):ctx.moveTo(x,y); pen=true; } ctx.strokeStyle=THEME.s; ctx.lineWidth=1.5; ctx.lineJoin="round"; ctx.stroke(); }
  let hit=null; if(hoverX!==null){ let best=10; for(const s of sticks){ const dd=Math.abs(s.x-hoverX); if(dd<best){ best=dd; hit=s.k; } } }
  sticks.forEach(s=>{ const on=VIB.on&&VIB.k===s.k; if(s.im) return; ctx.strokeStyle=on?THEME.text:THEME.accent; ctx.lineWidth=on||hit===s.k?3:1.5; ctx.globalAlpha=sp?0.85:1; ctx.beginPath(); ctx.moveTo(Math.round(s.x)+.5,m.t+ph); ctx.lineTo(Math.round(s.x)+.5,m.t+ph-s.h); ctx.stroke(); ctx.globalAlpha=1; });
  if(sp&&flat){ ctx.fillStyle=THEME.dim; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("no computed vibration changes the dipole moment, so no infrared absorption is predicted",m.l+pw/2,m.t+ph/2); }
  const nIm=sticks.filter(s=>s.im).length; if(nIm){ ctx.fillStyle=THEME.dim; ctx.textAlign="right"; ctx.textBaseline="top"; ctx.fillText(nIm+" imaginary "+(nIm>1?"frequencies":"frequency")+" not drawn: a saddle point",W-m.r,m.t+2); }
  CH={kind:"ir",B,hit,V,sticks};
}
function irTip(){ const c=CH; if(!c||c.hit==null||!c.V) return ""; const f=c.V.f, k=c.hit, v=f.freqs[k];
  return `<div class="h"><span>Mode ${k+1}</span><span>${freqText(v)} cm⁻¹</span></div>`+(f.ir?`<div><span>infrared strength</span><b>${fmtNum(f.ir[k],1)} km/mol</b></div>`:"")+`<div><span>one swing</span><span>${fmtSig(fsOf(v),3)} fs</span></div><div><span>reduced mass</span><span>${fmtNum(f.modes[k].reducedMass,2)} u</span></div>`; }
