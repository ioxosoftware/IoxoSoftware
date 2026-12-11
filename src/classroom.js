/* ---------- Classroom: ten lessons, each a starting scene and a short list of instructions ----------
   Page code, inlined by build.py inside the page script after the Import and Export code.
   A lesson is not a tour: nothing plays by itself. Its button (Tours, under Simulations) loads one library scene through the same
   loader every list button uses, and the caption bar under the view then shows one instruction at a time with Back and Next.
   The learner does the work with the page's ordinary controls, so loading other scenes during a lesson keeps the lesson open;
   a tour started meanwhile takes the bar and hands it back when it is closed.
   The text here is the short form. The full lessons (objectives, answer keys, misconceptions, extensions, printable worksheets,
   curriculum mapping) are the Markdown files in docs/classroom, numbered as below. build.py carries the worksheets, each lesson's
   teacher notes and the teacher guide inside the page as CLS_DOCS, so they open and print from the page with no folder beside it.
   The answer keys were recorded with the methods the page opens with (atoms: spin-polarised, scalar-relativistic; molecules:
   Hartree-Fock with STO-3G), so starting a lesson sets Method back to them (LES_METHOD).
   No number is stored here that the page does not show: every step sends the reader to a tile, table or chart for its values. */
var LES={on:null,i:0};
const clsChart=tab=>{ S.tab=tab; if(chartHidden()&&!phone()) S.chartOff=false; };      // a lesson that reads the chart opens it, as a tour does
const clsAtom=Z=>loadScene({kind:"row",id:"one"},{mode:"atom",groups:[mkGroup(Z,0)],name:"one "+NAME[Z-1].toLowerCase()+" atom"});
const clsBox=(id,o)=>{ const B=BOXES[id]; o=o||{}; loadScene({kind:"box",id,name:B.name,mols:B.mols,species:B.species||[],T:o.T!=null?o.T:B.T},{set:Object.assign({boxA:o.a||B.a},o.n?{boxN:o.n}:{})}); };      // o: a lesson's own temperature, spacing and atom count
const LESSONS=[
  {id:"atoms",file:"01-atomic-structure-and-orbitals",name:"Atoms and orbitals",ages:"14 to 19",mins:40,blurb:"One hydrogen atom: the electron cloud, subshells, the quantum numbers n, l and m, and how other atoms fill up.",
    start(){ clsAtom(1); clsChart("radial"); },steps:[
    "One hydrogen atom. Each dot is one place its electron could be found. Read the four tiles above the view; click a tile and a note says what its number means and whether it is solved, measured or estimated.",
    "In Orbital book on the right, click the row 2p. Then press m = +1, m = 0 and m = −1 under the table and sketch each shape. Show whole atom brings the ground state back.",
    "Under Quantum numbers, move the n, l and m sliders one at a time. Which sets the size of the orbital, which its shape, which its direction?",
    "The Radial distribution chart under the view plots how likely the electron is to be found at each distance. Compare where the 1s curve peaks with the Radius tile.",
    "In the Element picker on the left click He, then Li, then Na. For each, record the configuration under the name, the Ionisation energy and Radius tiles, and the energy of 1s in the Orbital book.",
    "Press Nucleus at the top right of the view, then Atom to come back. Click the Nucleus tile: its note says how many times wider the atom is than its nucleus."]},
  {id:"trends",file:"02-periodic-trends",name:"Periodic trends",ages:"14 to 19",mins:45,blurb:"Ionisation energy and radius across periods and down groups: values solved on this page beside measured ones.",
    start(){ clsAtom(3); S.tableMode="ie"; clsChart("trend"); },steps:[
    "Lithium, with the Periodic trend chart under the view. The line is the first ionisation energy solved here for every element; the dots are measured values. Click a point on the chart to select that element.",
    "Click Li, Be, B, C, N, O, F and Ne in the Element picker. Record the Ionisation energy tile each time: the large number is solved here, the line under it is measured.",
    "Across that row the ionisation energy drops twice instead of rising. Find both places and use the configuration under each element's name to explain them.",
    "Above the periodic table press Radius. The table and the chart now show the radius of the outermost orbital. Record it for Li, Na, K, Rb and Cs, then for Na across to Ar.",
    "The Radius tile carries two numbers with different meanings: where the outermost orbital peaks (solved) and the covalent radius (Cordero 2008), half a measured bond length. Click the tile to read the difference. Do the two show the same trends?",
    "Press Electronegativity: these are values on the Pauling scale, worked out from measured bond energies, not measured directly. Which corner of the table holds the highest, and which the lowest?",
    "Under Atoms side by side press Alkali metals, then Noble gases, to see each family drawn at one scale."]},
  {id:"ions",file:"03-ions-and-ionic-bonding",name:"Ions and the salt crystal",ages:"14 to 19",mins:45,blurb:"What losing or gaining an electron does to an atom, and how sodium and chloride ions hold together as rock salt.",
    start(){ loadScene({kind:"row",id:"na"}); S.tab="radial"; },steps:[
    "A sodium atom beside a sodium ion, drawn at one scale. Click each row of In the scene on the left and compare the configuration under the name and the Radius tile.",
    "Under Atoms side by side press Cl · Cl⁻. For all four (Na, Na⁺, Cl, Cl⁻) record the Radius tile and, in the top row of Orbital book, the average distance ⟨r⟩ of the outermost electrons. Which change is larger: sodium losing an electron or chlorine gaining one?",
    "Go to Crystal in the mode row and press NaCl. The Atoms tile counts both ions and the lattice constant a is under the name. Drag the view to turn the crystal and find the alternating pattern.",
    "Press Run. In Interaction rules on the right each cell is the force between one pair of ion types, solved from their electron clouds. Click the cells in turn: which pairs attract, and how deep is the well?",
    "Raise Temperature in steps of 500 K. Watch the Moved from lattice tile and the Energy trace chart. The tick on the slider marks the measured melting point of salt.",
    "Press Reset, then change Cells per side on the left to build a smaller or larger crystal. Why is a formula such as NaCl a ratio and not a molecule?"]},
  {id:"bond",file:"04-covalent-bonding-and-molecular-orbitals",name:"The covalent bond",ages:"16 to 19 and first-year university",mins:45,blurb:"Hydrogen, H₂: a shared pair of electrons, bonding and antibonding orbitals, and how the energy depends on the distance between the nuclei.",
    start(){ loadScene({kind:"mol",id:"h2"}); clsChart("radial"); },steps:[
    "A hydrogen molecule, solved as a whole: two electrons shared by two nuclei. Where is the cloud densest? Click the Atoms and electrons tile: its note gives the total energy.",
    "In Look on the right set Colour by to Orbital. In Molecular orbitals click the row 1 · HOMO, then 2 · LUMO, to see each alone: blue and orange are opposite signs of the wavefunction. Which orbital piles charge between the nuclei, and which has a gap there? Show whole molecule brings all electrons back.",
    "Open World and physics and set Spacing to ×0.6, ×0.8, ×1, ×1.2 and ×1.5 (click the number to type it). Each time click the Atoms and electrons tile and record the total energy. Where is it lowest?",
    "Set Spacing to ×2 and press Run: the forces on the nuclei are solved again at every step. Watch the atoms fall together and swing; open the Energy trace chart. Press Pause to hold them.",
    "In World and physics, beside Molecule, press Separate atoms and then Solved as a whole. What does sharing change in the cloud?",
    "From the Molecule list load N₂ and then HF. How many filled orbitals does each have? What does the Dipole tile say about equal and unequal sharing?"]},
  {id:"shape",file:"05-molecular-shape-and-polarity",name:"Shape and polarity",ages:"14 to 19",mins:45,blurb:"Water, carbon dioxide, methane and ammonia: the shape of a molecule and the charge on each atom decide whether it is polar.",
    start(){ loadScene({kind:"mol",id:"h2o"}); },steps:[
    "Water, coloured by element: each dot takes the colour of its nearest atom. The bond length and angle under the name are measured. Read the Dipole tile: solved here above, measured below.",
    "In the scene, on the left, lists under Charge the share of charge on each atom, solved here. Which atom is negative? Record the charges and the dipole.",
    "Load CO₂, CH₄, NH₃, HF, BeH₂ and BH₃ from the Molecule list in turn. For each, turn the view, name the shape and record the dipole and the charges.",
    "Carbon dioxide has charged atoms and no dipole. Use its shape to explain how both can be true. Which other molecules in your table are like it?",
    "Load H₂O again and press Optimise geometry under Method. The report under the button gives the angle before (measured) and after (this method's own answer). How close are they?",
    "Under Method choose B3LYP and the basis set 6-31G*, then optimise again. Does a more complete method move the angle and the dipole closer to the measured values? Every method here is an approximation."]},
  {id:"vib",file:"06-vibrations-and-infrared-spectra",name:"Vibrations and infrared",ages:"16 to 19 and first-year university",mins:50,blurb:"Carbon dioxide's four vibrations, which of them absorb infrared light and why, and a computed infrared spectrum.",
    start(){ loadScene({kind:"mol",id:"co2"}); clsChart("ir"); },steps:[
    "Carbon dioxide. Under Method press Vibrations. The page first finds the resting shape for this method, then solves every vibration; it takes a few seconds and the bar shows progress.",
    "The Vibrations table lists each mode: its wavenumber in cm⁻¹, its infrared strength and the time one swing takes. Click a row to watch that vibration; Swing shown sets how far it is exaggerated.",
    "Name the four modes: two bends, a symmetric stretch and an asymmetric stretch. Which has infrared strength 0.0? Watch it: what happens to the molecule's dipole as it swings?",
    "The Infrared spectrum chart under the view draws the computed lines; click one to see its vibration. These are harmonic values for the method named in the legend, not measurements: measured bands usually lie lower.",
    "Load N₂ and press Vibrations: one mode and no absorption. Then load H₂O: three modes, all active. State the rule that decides whether a vibration absorbs infrared light.",
    "For water choose Method B3LYP and Basis set 6-31G*, press Vibrations again and compare the three wavenumbers with the first set. Which numbers moved most?"]},
  {id:"states",file:"07-states-of-matter-and-temperature",name:"States of matter",ages:"14 to 19",mins:45,blurb:"Temperature as motion: argon atoms as a gas that condenses when cooled, and a copper crystal heated past its melting point.",
    start(){ clsBox("argon",{T:300,a:12,n:600}); clsChart("energy"); },steps:[
    "600 argon atoms as a gas at 300 K, about 20 times denser than argon in a room: each atom flies about 40 Å, a dozen atom widths, between collisions. The status line under the view names the force model in use and the time that has passed. The Temperature tile is worked out from how fast the atoms move.",
    "Set the Temperature slider to 600 K. The Thermostat steers the atoms to the temperature you set, over about a picosecond. Compare the speed of the atoms and read the Temperature tile and the Energy trace chart. Then set 300 K again.",
    "Now set 50 K and let about 20 ps pass on the status line, then 0 K for another 20 ps. The Energy tile falls as slow atoms settle next to neighbours. Record it at each temperature. Why does a gas condense when it is cooled?",
    "Go to Crystal, press Cu and press Run. Record the Moved from lattice tile when the status line reaches about 10 ps and again at 20 ps, then press Pause. Does it keep climbing, or stay level?",
    "Press Reset, set 1,000 K, press Run and record Moved from lattice at the same two times. Repeat at 2,000 K and 3,000 K. The tick on the slider is copper's measured melting point. In which runs does the tile keep climbing?",
    "Describe a solid, a liquid and a gas by what their atoms do. Then, under Tours, play Melt a crystal and Argon condenses."]},
  {id:"burn",file:"08-reaction-and-energy-hydrogen-burning",name:"Hydrogen burns",ages:"14 to 19",mins:45,blurb:"Hydrogen and oxygen need a spark: bonds break, radicals keep the reaction going, the first water forms and energy is released.",
    start(){ clsBox("burn"); clsChart("comp"); },steps:[
    "Two hydrogen molecules for every oxygen molecule, at 1,500 K. The tally at the bottom of the view lists every species and the Bonds tile counts bonds. Nothing is reacting yet. Why not?",
    "Press Spark under the view. It breaks about one bond in ten (here about 25 to 40 bonds, different in every run), leaving loose atoms (marked •). Watch the tally and the Composition chart: which new species appear first?",
    "Switch the Thermostat off (the lit button beside the Temperature slider), so the heat the reaction releases stays in the gas. Watch the Temperature tile.",
    "Let it run and write down the tally every 2 ps on the status line, up to 10 ps. When does the first H₂O appear? Which species come and go again?",
    "Open the Energy trace chart. The spark lifts the interaction energy; where it then falls, the bonds being made are stronger than the bonds being broken, and with the Thermostat off the energy released stays in the gas as heat.",
    "Under World and physics, Forces from says how these forces are made: electron-cloud forces solved here plus bond rules that are estimated, not a published reaction model. What can this simulation show reliably, and what can it not?"]},
  {id:"life",file:"09-structure-of-biological-molecules",name:"Molecules of life",ages:"14 to 19",mins:40,blurb:"From one amino acid to a protein, DNA and the protein shell of a virus: measured structures from the Protein Data Bank at their real sizes.",
    start(){ loadScene({kind:"bio",id:"aa_ala"}); S.tab="radial"; },steps:[
    "Alanine as a residue in a protein chain, with every atom where X-ray crystallography measured it. X-rays do not see hydrogen atoms, so none is drawn, and the free amino acid has one more oxygen, lost as water when the chain formed. Count the atoms of each element from the Atoms tile.",
    "Under The 20 amino acids, as residues in a protein load Gly, Cys and Trp. Which atoms do all four share, and what differs? Record the Size tile for each.",
    "Under Proteins and nucleic acids load Insulin. In Look on the right, Colour by Chain shows its two chains; Colour by Element shows where its six sulfur atoms sit.",
    "Load DNA double helix. Colour by Chain shows the two strands; with Colour by Element find the phosphorus atoms. Then load Adenine nucleotide to see one letter of the code alone.",
    "Load Haemoglobin and move Clip x in Look to slice it open. With Colour by Element, find the four iron atoms that carry oxygen.",
    "Load Satellite tobacco mosaic virus: its whole protein shell and the ordered pieces of its RNA, what the crystal shows of the particle. Compare its Atoms and Size tiles with alanine's. Then play the tour Scale of life."]},
  {id:"constants",file:"10-what-if-the-constants-were-different",name:"What if the constants were different?",ages:"16 to 19 and first-year university",mins:45,blurb:"Change the electron's mass or the strength of a force and see what happens to the size and energy of atoms.",
    start(){ clsAtom(1); S.tab="radial"; S.accU.sm=true; S.hideR=false; },steps:[
    "Hydrogen in our universe. In Standard Model on the right, the list under the sliders gives the atomic length unit (0.53 Å) and energy unit (13.6 eV). Compare them with the Radius and Ionisation energy tiles.",
    "Beside Orbiting lepton press Muon. Record the Radius and Ionisation energy tiles and read the verdict lines under the list. Press Electron to return.",
    "Click the number beside Electromagnetism ×, type 2 and press Enter. Record the radius and the ionisation energy, then try 0.5. By what factor did each change?",
    "Press Reset constants. With e⁻ selected in the particle grid, set Its mass × to 2. Compare with doubling electromagnetism: which changed the energy more, and which changed the size the same?",
    "Press Reset constants, set Strong force × to 2 and read the verdict lines: what would happen to hydrogen? These verdicts are labelled estimated. Reset again.",
    "Set Electromagnetism × to 2, then load H₂O from Molecule. What happened to its size (the scale bar) and its ionisation energy? Finish with Reset constants in Standard Model."]}
];
LESSONS.forEach((L,k)=>{ L.n=k+1; });
function lessonShown(){ return LES&&LES.on&&!RUN.scn&&!RUN.done?LES.on:null; }      // a tour that is playing, or its finished caption, has the bar first
function lessonCap(){ // the caption bar while a lesson is open: its name and step, Back and Next, and the instruction in full
  const L=LES.on, n=L.steps.length, i=LES.i;
  setText($("capName"),"Lesson "+L.n+" · "+L.name+" · step "+(i+1)+" of "+n);
  $("capPause").hidden=$("capAgain").hidden=$("capNextTour").hidden=true; $("capPrev").hidden=i===0; $("capFwd").hidden=i===n-1;
  setText($("capStop"),"End lesson"); $("capStop").title="End lesson · the scene stays as it is"; $("capSheet").hidden=$("capNotes").hidden=false;
  setText($("capText"),L.steps[i]); $("capBar").style.width=(100*(i+1)/n)+"%";
  document.querySelectorAll("[data-lesson]").forEach(b=>{ const on=b.dataset.lesson===L.id; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
}
function lessonGo(i){ const L=LES.on; if(!L) return; LES.i=Math.max(0,Math.min(L.steps.length-1,i)); capUI(); lessonLook(); }
/* bring the section a step names into view and outline it for a moment, so the reader is not left hunting for it */
const LES_LOOK=[[/Quantum numbers/,"qn"],[/Orbital book|Molecular orbitals/,"orb"],[/Interaction rules/,"rules"],[/Under Method|under Method|Method choose/,"meth"],[/World and physics/,"world"],[/In Look|in Look/,"look"],[/Standard Model/,"sm"]];
function lessonLook(){ const L=lessonShown(); if(!L||phone()) return; const t=L.steps[LES.i], hit=LES_LOOK.find(x=>x[0].test(t)); document.body.classList.toggle("les-qn",L.id==="atoms"&&LES.i===2); if(!hit) return;
  const sec=hit[1]==="qn"?"orb":hit[1], box=document.querySelector('#sideR [data-acc="'+sec+'"]'); if(!box) return;
  try{ openSection(sec); }catch(e){}
  const el=hit[1]==="qn"?($("qnNote").closest(".ph")||box):box; if(!el.offsetParent) return; try{ el.scrollIntoView({block:hit[1]==="qn"?"center":"nearest",behavior:reduce?"auto":"smooth"}); }catch(e){}
  el.classList.remove("les-look"); void el.offsetWidth; el.classList.add("les-look"); setTimeout(()=>el.classList.remove("les-look"),2600); }
function lessonEnd(){ LES.on=null; document.body.classList.remove("les-qn"); document.querySelectorAll("[data-lesson]").forEach(b=>{ b.classList.remove("on"); b.setAttribute("aria-pressed","false"); }); capUI(); }
const LES_METHOD={apol:true,arel:true,mmeth:"hf",mbasis:"sto-3g"};      // what every answer key was recorded with: the methods the page opens with
/* a worksheet, a lesson's teacher notes or the teacher guide, opened in a new tab as a page of its own that prints on paper */
const CLS_CSS="@page{margin:14mm}*{box-sizing:border-box}html{font:11pt/1.5 Georgia,'Times New Roman',serif;color:#000;background:#fff}body{max-width:180mm;margin:0 auto;padding:8mm 5mm}h1,h2,h3,h4{font-family:Helvetica,Arial,sans-serif;line-height:1.25;margin:5mm 0 2mm}h1{font-size:17pt;border-bottom:1.5pt solid #000;padding-bottom:1.5mm;margin-top:0}h2{font-size:13pt}h3,h4{font-size:11pt}p,ul,ol{margin:0 0 3mm}li{margin:0 0 1mm}table{border-collapse:collapse;width:100%;margin:0 0 4mm}th,td{border:.6pt solid #000;padding:1mm 1.6mm;text-align:left;vertical-align:top;font-size:9.6pt}th{font:600 9pt Helvetica,Arial,sans-serif;background:#eee}code{font-size:9.5pt}";
const CLS_BAR="<div class=\"noprint\" style=\"font:10pt Helvetica,Arial,sans-serif;background:#eef2f6;border:.6pt solid #99a;padding:2mm 3mm;margin:0 0 5mm;display:flex;gap:3mm;align-items:center\"><button onclick=\"window.print()\" style=\"font:inherit;padding:1mm 3mm\">Print</button><span>Atom Terminal classroom material, carried inside the page. This bar is not printed.</span></div><style>@media print{.noprint{display:none!important}}</style>";
function clsOpen(kind,file){
  const L=LESSONS.find(x=>x.file===file), what=kind==="ws"?"Worksheet "+(L?L.n:""):kind==="notes"?"Teacher notes for lesson "+(L?L.n:""):"Teacher guide"; let html=kind==="guide"?CLS_DOCS.guide:(CLS_DOCS[kind]||{})[file]; if(!html) return;
  if(kind==="ws") html=html.replace("<body>","<body>"+CLS_BAR);
  else html="<!DOCTYPE html>\n<html lang=\"en-GB\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+esc(what+" · Atom Terminal")+"</title><style>"+CLS_CSS+"</style></head><body>"+CLS_BAR+html+"</body></html>";
  let w=null; try{ w=window.open(URL.createObjectURL(new Blob([html],{type:"text/html"})),"_blank"); }catch(e){}
  if(w) say(what.trim()+" opened in a new tab. Print it from there.");
  else deliver({name:(kind==="guide"?"teacher-guide":(kind==="ws"?"worksheet-":"teacher-notes-")+file)+".html",what:what.trim(),text:html,mime:"text/html",note:"This browser did not open a new tab, so the page was saved instead: open the saved file and print it."});
}
function lessonStart(id){
  const L=LESSONS.find(x=>x.id===id); if(!L) return; LES.on=null; setWide(false); S.hideL=false;
  const was={}, n0=UNDO.length; let moved=false; for(const k in LES_METHOD){ was[k]=S[k]; if(S[k]!==LES_METHOD[k]) moved=true; }
  Object.assign(S,LES_METHOD); if(tileOpen>=0) tileNote(-1);      // the answer key assumes the opening methods; a note left open from another scene would sit over the lesson
  L.start(); if(moved&&UNDO.length>n0) Object.assign(UNDO[UNDO.length-1].d,was);      // start() goes through loadScene, so Undo brings back what was on screen, and the method that was chosen
  LES.on=L; LES.i=0; refreshUI(); capUI(); lessonLook();
  say("Lesson "+L.n+" loaded"+(moved?", and Method set back to what its answer key was recorded with ("+(sceneKind()==="atom"?"spin-polarised, scalar-relativistic":"Hartree–Fock / STO-3G")+")":"")+". Follow the steps under the view; Worksheet and Teacher notes are on the lesson bar.");
}
$("capSheet").onclick=()=>{ const L=lessonShown(); if(L) clsOpen("ws",L.file); }; $("capNotes").onclick=()=>{ const L=lessonShown(); if(L) clsOpen("notes",L.file); };
$("clsGuide").onclick=()=>clsOpen("guide"); $("clsJump").onclick=()=>{ try{ $("clsPanel").scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"}); }catch(e){} const b=$("clsBtns").querySelector("button"); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
$("clsBtns").innerHTML=LESSONS.map(L=>`<button class="btn" data-lesson="${L.id}" aria-pressed="false" title="Lesson ${L.n} · ${L.name} · about ${L.mins} minutes · ages ${L.ages}">${L.n} · ${L.name}</button>`).join("");
const clsDesc=id=>{ const L=LESSONS.find(x=>x.id===id)||lessonShown();
  $("clsDesc").textContent=L?L.blurb+" About "+L.mins+" minutes, ages "+L.ages+". Its worksheet and teacher notes open from the lesson bar.":"A lesson loads its starting scene and shows its instructions under the view, one step at a time. Each lesson's printable worksheet and its teacher notes with the answer key open from the lesson bar under the view; they are carried inside this page."; };
$("clsBtns").addEventListener("mouseover",e=>{ const b=e.target.closest("[data-lesson]"); if(b) clsDesc(b.dataset.lesson); }); $("clsBtns").addEventListener("mouseleave",()=>clsDesc());
$("clsBtns").addEventListener("focusin",e=>{ const b=e.target.closest("[data-lesson]"); if(b) clsDesc(b.dataset.lesson); }); $("clsBtns").addEventListener("focusout",()=>clsDesc());
$("clsBtns").addEventListener("click",e=>{ const b=e.target.closest("[data-lesson]"); if(b){ lessonStart(b.dataset.lesson); clsDesc(); } });
clsDesc();
Object.assign(window.__AT,{cls:{lessons:LESSONS.map(L=>({id:L.id,file:L.file,n:L.n})),docs:CLS_DOCS,open:clsOpen}});      // for the tests: which documents the page carries
