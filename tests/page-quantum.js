/* The Method controls in the built page, driven through its own controls in Chromium (Playwright): atom treatment (spin, relativity),
   molecule method and basis set, open shells, geometry optimisation, vibrations, the infrared chart, thermochemistry, exports.
   Needs index.html (python3 build.py). Run: node tests/page-quantum.js [--shots dir]   Exits non-zero when a check fails; ends with "errors: [...]".
   It leaves what the page showed (energies, the optimised geometry, frequencies, a Molden file) in <temp>/at-quantum-out, and
   tools/quantum-check-page.py then compares those numbers with PySCF. */
const {chromium}=require("playwright"), fs=require("fs"), path=require("path"), os=require("os");
const ROOT=path.join(__dirname,".."), URL_="file://"+path.join(ROOT,"index.html"), OUT=path.join(os.tmpdir(),"at-quantum-out");
const SOLVER=require(path.join(ROOT,"solver.js"))();
const si=process.argv.indexOf("--shots"), SHOTS=si>0?process.argv[si+1]:null, W=+(process.argv[process.argv.indexOf("--width")+1])||1366, H=W===1560?1000:768;
const out=[], fails=[]; const chk=(name,ok,detail)=>{ out.push((ok?"pass  ":"FAIL  ")+name+(detail!==undefined?"  ["+String(detail).slice(0,170)+"]":"")); if(!ok) fails.push(name); };
(async()=>{
  fs.mkdirSync(OUT,{recursive:true}); if(SHOTS) fs.mkdirSync(SHOTS,{recursive:true});
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
  const ctx=await b.newContext({viewport:{width:W,height:H},acceptDownloads:true});
  const pg=await ctx.newPage(), errs=[]; pg.on("pageerror",e=>errs.push(String(e)+" "+String(e.stack||"").split("\n").slice(1,3).join(" | "))); pg.on("console",m=>{ if(m.type()==="error"||m.text().includes("WebGL: INVALID")) errs.push(m.text().slice(0,200)); });
  await pg.goto(URL_); await pg.waitForFunction(()=>window.__AT&&window.__AT.groups().length>0); await pg.waitForTimeout(800);
  const T=id=>pg.evaluate(i=>document.getElementById(i).textContent,id), ck=sel=>pg.evaluate(s=>document.querySelector(s).click(),sel), num=t=>parseFloat(String(t).replace(/−/g,"-").replace(/,/g,""));
  const shot=async n=>{ if(SHOTS){ await pg.waitForTimeout(250); await pg.screenshot({path:path.join(SHOTS,W+"_"+n+".png")}); } };
  const pick=async sym=>{ await pg.evaluate(s=>[...document.querySelectorAll("#pt button")].find(x=>x.textContent===s).click(),sym); await pg.waitForTimeout(450); };
  const solved=t=>pg.waitForFunction(()=>{ const A=window.__AT; return A.MOL.res&&A.MOL.key===A.MOL.want&&!A.MOL.pending&&document.getElementById("hudN").textContent.includes("solved"); },null,{timeout:t||90000});
  const jobDone=t=>pg.waitForFunction(()=>{ const A=window.__AT; return !A.JOB.on&&!A.JOB.play; },null,{timeout:t||180000});
  const res=()=>pg.evaluate(()=>{ const r=window.__AT.MOL.res, A=0.529177; const at=[]; window.__AT.S.groups.forEach(g=>g.pos.forEach(p=>at.push([g.Z,p[0]*A,p[1]*A,p[2]*A])));
    return {label:r.label||"restricted Hartree-Fock / STO-3G (original path)",Etot:r.Etot,Escf:r.Escf,Emp2:r.Emp2,eps:Array.from(r.eps),epsB:r.epsB?Array.from(r.epsB):null,S2:r.S2,nalpha:r.nalpha,nbeta:r.nbeta,nocc:r.nocc,dipole:r.dipole,method:r.method||"hf",basis:r.basis||"sto-3g",charge:r.charge||0,mult:r.mult||1,general:!!r.general,atoms:at}; });
  const save=(name,obj)=>fs.writeFileSync(path.join(OUT,name),typeof obj==="string"?obj:JSON.stringify(obj,null,1));
  const dl=async act=>{ const [d]=await Promise.all([pg.waitForEvent("download",{timeout:90000}),act()]); const p=path.join(OUT,d.suggestedFilename()); await d.saveAs(p); return {name:d.suggestedFilename(),text:fs.readFileSync(p,"utf8")}; };

  /* ================= ATOM ================= */
  await ck('[data-modetab="atom"]'); await pg.waitForTimeout(400);
  chk("Method section is in the settings with both switches on by default",await pg.isVisible("#methPanel")&&/spin-polarised · scalar-relativistic/.test(await T("sumMeth")),await T("sumMeth"));
  { const cfg=SOLVER.groundConfig, HA=27.2114, opt={latter:false,lda:true,accurate:true,spin:true,rel:true}, a=SOLVER.solve(26,cfg(26,0),[],opt), c=SOLVER.solve(26,cfg(26,1),[],opt), ie=(c.Etot-a.Etot)*HA;
    chk("iron: ionisation energy on the tile is the solver's spin-polarised relativistic value",Math.abs(num(await T("tI"))-ie)<0.006,(await T("tI"))+" vs "+ie.toFixed(3)+" eV; "+(await T("tI2")));
    chk("iron: 4 unpaired electrons, and the measured value stays beside the solved one",/4 unpaired/.test(await T("tE2"))&&/measured 7\.90 eV/.test(await T("tI2")),await T("tE2"));
    const book=await pg.evaluate(()=>[...document.querySelectorAll("#book tr")].map(r=>r.textContent.replace(/\s+/g," ")).slice(0,3));
    chk("iron: orbital book gives spin-up and spin-down fillings and energies",/5↑ 1↓/.test(book.join("|"))&&/↑ −?[\d.,]+ ?↓ −?[\d.,]+/.test(book[0]),book[1]);
    const sp=SOLVER.solve(26,cfg(26,0),[],{spin:true,rel:true}), d3=sp.shells.find(s=>s.n===3&&s.l===2), pe=await pg.evaluate(()=>{ const s=window.__AT.groups()[0].sp.orbs.find(o=>o.id==="3d"); return [s.Eup,s.Edn,s.up,s.dn]; });
    chk("iron 3d: the page's two spin energies are the solver's",Math.abs(pe[0]-d3.Eup)<1e-9&&Math.abs(pe[1]-d3.Edn)<1e-9&&pe[2]===5&&pe[3]===1,(pe[0]*HA).toFixed(3)+" / "+(pe[1]*HA).toFixed(3)+" eV"); }
  await shot("atom_fe");
  await pick("Ne"); chk("neon (closed shells): no spin split shown",!/↑/.test(await T("book"))&&/0 unpaired/.test(await T("tE2")),await T("tE2"));
  await pick("Au"); const auOn=[num(await T("tI")),num(await T("tR"))]; chk("gold: provenance line names the treatment and both values",/Gold.*9\.92 eV.*7\.61 eV.*measured 9\.23 eV/.test(await T("methAtomLine")),await T("methAtomLine")); await shot("atom_au");
  await ck('[data-arel="0"]'); await pg.waitForTimeout(500); const auNr=[num(await T("tI")),num(await T("tR"))];
  chk("gold: relativity raises the ionisation energy and shrinks the 6s orbital",auOn[0]>auNr[0]+1.5&&auOn[1]<auNr[1]*0.9,"IE "+auNr[0]+" → "+auOn[0]+" eV, 6s peak "+auNr[1]+" → "+auOn[1]+" Å");
  await ck('[data-apol="0"]'); await pg.waitForTimeout(500);
  chk("both switches off: the original solver's numbers and label come back",num(await T("tI"))===7.61&&/spins paired · non-relativistic/.test(await T("sumMeth")),(await T("tI"))+" "+(await T("sumMeth")));
  await pick("N"); const nOff=num(await T("tI")); await pick("O"); const oOff=num(await T("tI")); await ck('[data-apol="1"]'); await ck('[data-arel="1"]'); await pg.waitForTimeout(500); const oOn=num(await T("tI")); await pick("N"); const nOn=num(await T("tI"));
  chk("nitrogen and oxygen: spin polarisation puts their ionisation energies in the measured order",nOff<oOff&&nOn>oOn,"paired N "+nOff+" < O "+oOff+"; spin-polarised N "+nOn+" > O "+oOn+" (measured 14.53 > 13.62)");
  await ck('[data-tab="trend"]'); await ck('[data-tm="ie"]'); await pg.waitForTimeout(300);
  chk("periodic trend and table legend say which treatment the solved line is",/solved · spin-polarised · scalar-relativistic/.test(await T("chartLegend"))&&/solved \(spin-polarised · scalar-relativistic\)/.test(await T("ptLegend")),await T("ptLegend")); await shot("atom_trend");
  await ck('[data-tm="block"]'); await ck('[data-tab="radial"]');
  await pick("H"); const hIE=await pg.evaluate(()=>window.__AT.groups()[0].sp.subs[0].E*-27.2114);
  { const cA=137.035999084, dirac=(1-Math.sqrt(1-1/(cA*cA)))*cA*cA*27.2114; chk("hydrogen: one electron is exact, the Dirac 1s energy with relativity on",Math.abs(hIE-dirac)<2e-6&&/exact for one electron \(Dirac value\)/.test(await pg.evaluate(()=>document.querySelector(".tile").title)),hIE.toFixed(6)+" vs "+dirac.toFixed(6)+" eV"); }
  await pick("N"); await ck('#sceneRows [data-dq="-1"]'); await pg.waitForTimeout(500);
  chk("N⁻, which this model does not bind, is refused in plain words",/does not hold together in this model/.test(await T("msg"))&&await pg.evaluate(()=>window.__AT.groups()[0].q===0),await T("msg"));
  await pick("F"); await ck('#sceneRows [data-dq="-1"]'); await pg.waitForTimeout(600); chk("F⁻ is solved",await pg.evaluate(()=>window.__AT.groups()[0].q===-1&&window.__AT.groups()[0].sp.Ne===10)); await ck('#sceneRows [data-dq="1"]');
  await pick("Au"); await pg.evaluate(()=>{ const c=document.getElementById("smAlpha"); c.value=0.1; c.dispatchEvent(new Event("input")); }); await pg.waitForTimeout(700);
  chk("changed Electromagnetism: relativity is set aside and the page says so",/Relativity is set aside while Electromagnetism is changed/.test(await T("methAtomLine"))&&await pg.evaluate(()=>window.__AT.groups()[0].sp.mk==="s"),(await T("methAtomLine")).slice(0,90));
  await ck("#smReset"); await pg.waitForTimeout(600); chk("constants reset: relativity is back",await pg.evaluate(()=>window.__AT.groups()[0].sp.mk==="sr")&&num(await T("tI"))===9.92,await T("tI"));
  { const r=await pg.evaluate(()=>{ const A=window.__AT, S=A.S, scan=(a,b)=>{ const T=A.PAIR.table(a,b), o=[0,0]; let best=[0,1e9]; for(let R=3;R<12;R+=0.002){ A.PAIR.evalPair(T,R,o); if(o[0]<best[1]) best=[R,o[0]]; } return (best[0]*0.529177).toFixed(2); };
      const one=()=>({ar:scan(A.species(18,0),A.species(18,0)),nacl:scan(A.species(11,1),A.species(17,-1))}); const on=one(); S.apol=false; S.arel=false; const off=one(); S.apol=true; S.arel=true; return {on,off}; });
    console.log("pair-force minima from the atoms' clouds: argon pair "+r.on.ar+" Å, Na⁺ Cl⁻ "+r.on.nacl+" Å with the default treatment; "+r.off.ar+" and "+r.off.nacl+" Å with both switches off");
    chk("pair forces: the default treatment leaves closed-shell pairs where they were",Math.abs(r.on.ar-r.off.ar)<=0.02&&Math.abs(r.on.nacl-r.off.nacl)<=0.02,JSON.stringify(r)); }
  await ck('[data-modetab="crystal"]'); await ck('[data-xtal="au"]'); await pg.waitForTimeout(1200);
  chk("a crystal shows the atom switches and no molecule controls",await pg.evaluate(()=>document.getElementById("methMol").hidden&&!document.getElementById("methAtom").hidden)&&/scalar-relativistic/.test(await T("sumMeth")));

  /* ================= MOLECULE ================= */
  const cases={};
  await ck('[data-modetab="molecule"]'); await ck('[data-mol="h2o"]'); await solved();
  { const r=await res(); cases.h2o_default=r; chk("water opens on the original restricted Hartree–Fock / STO-3G path",!r.general&&/Hartree–Fock/.test(await T("hudN"))&&/measured 12\.6 eV/.test(await T("tI2")),await T("hudN"));
    chk("Method lists five methods and five basis sets with a size and a time estimate",await pg.evaluate(()=>document.querySelectorAll("[data-mmeth]").length===5&&document.querySelectorAll("[data-mbasis]").length===5)&&/7 basis functions, 10 electrons.*about a second or less, an estimate/.test(await T("methMolLine")),await T("methMolLine")); }
  await shot("mol_h2o");
  await ck('[data-mbasis="6-31g*"]'); await ck('[data-mmeth="b3lyp"]'); await solved();
  { const r=await res(); cases.h2o_b3lyp_631gs=r; await pg.evaluate(()=>{ document.querySelector("#methMol details").open=true; }); const pv=await T("methProv");
    chk("water B3LYP / 6-31G*: tiles, header and status line name the method",/B3LYP/.test(await T("hudN"))&&/B3LYP.*6-31G\*/.test(await T("qCfg"))&&/B3LYP/.test(await pg.evaluate(()=>document.querySelector(".tile").title)),await T("hudN"));
    chk("provenance: basis source, grid points and electrons on the grid, PySCF check",/Basis Set Exchange/.test(pv)&&/10,124 grid points, which hold 9\.9999\d of the 10 electrons/.test(pv)&&/Checked against PySCF/.test(pv),pv.slice(0,120));
    chk("the basis button carries its citation",/Hariharan/.test(await pg.evaluate(()=>document.querySelector('[data-mbasis="6-31g*"]').title))); await shot("mol_b3lyp"); await pg.evaluate(()=>{ document.querySelector("#methMol details").open=false; }); }
  await ck('[data-mmeth="hf"]'); await ck('[data-mbasis="6-31g"]'); await solved(); cases.h2o_hf_631g=await res();
  { await ck("#expBtn"); await pg.waitForTimeout(200); const m=await dl(()=>ck("#expMolden")); save("water_631g.molden",m.text);
    chk("Molden export reflects the chosen basis set",/\[GTO\]/.test(m.text)&&/6-31G/.test(await T("expOutMsg")),(await T("expOutMsg")).slice(0,110)); await ck("#expOutX").catch(()=>{}); }
  /* open shells */
  await ck('[data-mbasis="sto-3g"]'); await ck('[data-mol="o2"]'); await solved();
  { const r=await res(); cases.o2_triplet=r; chk("oxygen loads as a triplet and is solved unrestricted",r.mult===3&&r.nalpha===9&&r.nbeta===7&&/2 unpaired/.test(await T("tE2"))&&/unrestricted Hartree–Fock/.test(await T("hudN")),(await T("tE2"))+" · ⟨S²⟩ "+r.S2.toFixed(4));
    chk("orbital list has spin-up and spin-down rows with one electron each",await pg.evaluate(()=>document.querySelectorAll('#book tr[data-mob="1"]').length>=7&&/1\/1/.test(document.getElementById("book").textContent)&&/↑/.test(document.getElementById("book").textContent)));
    chk("geometry is labelled computed, with the measured ionisation energy beside the solved one",/computed geometry/.test(await T("qCfg"))&&/measured 12\.1 eV/.test(await T("tI2")),await T("qCfg"));
    await ck('[data-tab="radial"]'); await pg.waitForTimeout(300); chk("energy-level chart draws both spins",/1 electron/.test(await T("chartLegend"))); await shot("mol_o2");
    await ck('#book tr[data-mob="1"]'); await solved(); chk("a spin-down orbital can be shown alone",await pg.evaluate(()=>window.__AT.MOL.res.soloSpin==="b"&&window.__AT.MOL.res.solo!=null)); await ck('[data-m="exitmo"]'); await solved(); }
  await ck('[data-mol="oh"]'); await solved(); cases.oh=await res();
  await ck("#simRun"); await pg.waitForFunction(()=>window.__AT.SIM.on&&window.__AT.SIM.trace.length>8,null,{timeout:60000});
  chk("a radical runs on quantum forces of the general engine",/quantum forces/.test(await T("simNote"))&&/unrestricted/.test(await T("hudN")),await T("simNote")); await ck("#simRun"); await pg.waitForTimeout(600);
  await ck('[data-mol="hcl"]'); await ck('[data-mbasis="6-31g*"]'); await ck('[data-mmeth="mp2"]'); await solved();
  { const r=await res(); cases.hcl_mp2_631gs=r; chk("hydrogen chloride (second row) with MP2 / 6-31G*: the tile gives both parts of the energy",/MP2 correlation estimate/.test(await pg.evaluate(()=>document.querySelector(".tile").title))&&r.Emp2<0,"E(MP2 part) "+r.Emp2.toFixed(6)+" Ha");
    await ck('[data-mol="ch4"]'); await solved(); await ck("#jobVib"); await pg.waitForTimeout(300); chk("MP2 vibrations for five atoms are refused with the reason",/MP2 has no direct formula for the forces/.test(await T("msg")),await T("msg")); }
  const code=await pg.evaluate(()=>{ document.getElementById("codeCopy").click(); return document.getElementById("codeIn").value; });
  await ck('[data-mmeth="hf"]'); await ck('[data-mbasis="sto-3g"]');
  /* what cannot be solved says why */
  await ck('[data-mol="uf6"]'); await pg.waitForTimeout(900); chk("uranium hexafluoride: not solved, with the reason",/No basis set here covers uranium/.test(await T("methMolLine")),await T("methMolLine"));
  await ck('[data-mol="c60"]'); await pg.waitForTimeout(900); chk("C60: not solved, with the size and the limit",/300 basis functions with STO-3G.*128/.test(await T("methMolLine")),await T("methMolLine"));
  await ck('[data-mol="ccl4"]'); await solved(); chk("carbon tetrachloride, beyond the old hydrogen-to-neon limit, is solved as a whole",/5 atoms 74 e⁻/.test((await T("tE")).replace(/\s+/g," ")),await T("tE"));
  await ck('[data-mbasis="def2-svp"]'); await solved(); chk("a larger basis set on it reports its size",/basis functions/.test(await T("methMolLine")),(await T("methMolLine")).slice(0,80)); await ck('[data-mbasis="sto-3g"]');
  await ck('[data-mol="h2o"]'); await solved(); await ck('[data-mq="1"]'); await solved();
  { const r=await res(); cases.h2o_cation=r; chk("a charged molecule: H₂O⁺ has 9 electrons, one unpaired",r.charge===1&&r.nalpha===5&&r.nbeta===4&&/charge \+1 · 1 unpaired/.test(await T("tE2")),await T("tE2")); await ck('[data-mq="-1"]'); await solved(); }

  /* geometry optimisation */
  await ck("#jobOpt"); await pg.waitForFunction(()=>window.__AT.JOB.on||window.__AT.JOB.play||window.__AT.JOB.opt,null,{timeout:10000}); await jobDone(); await solved();
  { const o=await pg.evaluate(()=>{ const J=window.__AT.JOB.opt; return J&&{c:J.converged,steps:J.steps,dE:J.dE,played:window.__AT.JOB.nPlayed,ch:J.changes,k:window.__AT.S.recipe.kind,opt:!!window.__AT.S.recipe.opt}; }), r=await res(); cases.h2o_opt=r;
    chk("Optimise geometry: converges, plays its steps and reports the change",!!o&&o.c&&o.played>=2&&o.dE<0&&/O–H 0\.957 → 0\.9\d\d Å/.test(await T("optOut"))&&/not the measured one/.test(await T("optOut")),(await T("optOut")).slice(0,150));
    chk("the optimised molecule is labelled computed, not measured, and no measured value is put beside it",/optimised/.test(await T("qName"))&&/computed geometry.*not measured/.test(await T("qCfg"))&&!/measured/.test(await T("tI2")),(await T("qName"))+" · "+(await T("qCfg")).slice(0,60)); await shot("mol_opt"); }
  /* vibrations */
  await ck("#jobVib"); await pg.waitForFunction(()=>window.__AT.JOB.on||window.__AT.JOB.vib,null,{timeout:10000}); await jobDone(); await pg.waitForTimeout(300);
  { const v=await pg.evaluate(()=>{ const V=window.__AT.JOB.vib; return V&&{freqs:Array.from(V.f.freqs),ir:V.f.ir&&Array.from(V.f.ir),zpe:V.f.zpe,E:V.f.E,T:V.thermoT,th:V.thermo&&{H:V.thermo.enthalpyCorrection,G:V.thermo.gibbsCorrection,S:V.thermo.S,Cp:V.thermo.Cp,sigma:V.thermo.sigma},min:V.f.isMinimum,amp:V.f.modes.map(m=>m.amplitude)}; }); cases.h2o_vib=v;
    chk("Vibrations: three real modes for water, listed with frequency, infrared strength and period",!!v&&v.freqs.length===3&&v.freqs.every(x=>x>1500)&&v.min&&await pg.evaluate(()=>document.querySelectorAll("#vibRows tr").length===3),v&&v.freqs.map(x=>x.toFixed(0)).join(" ")+" cm⁻¹; IR "+v.ir.map(x=>x.toFixed(1)).join(" ")+" km/mol");
    chk("the chart switches to the infrared spectrum",/Infrared absorption/.test(await T("chartLegend"))&&/harmonic, unscaled/.test(await T("chartLegend")),(await T("chartLegend")).slice(0,90));
    chk("thermochemistry at the playback temperature, with its model named",/Zero-point energy[\d.]+ kJ\/mol/.test(await T("thermoOut"))&&/Entropy/.test(await T("thermoOut"))&&/at 300 K \(the Temperature slider\)/.test(await T("thermoNote"))&&/McQuarrie 1976/.test(await T("thermoNote")),await T("thermoOut")); await shot("mol_vib");
    await pg.evaluate(()=>{ const c=document.getElementById("temp"); c.value=1000; c.dispatchEvent(new Event("input")); c.dispatchEvent(new Event("change")); }); await pg.waitForTimeout(700);
    const S1000=await pg.evaluate(()=>window.__AT.JOB.vib.thermo&&window.__AT.JOB.vib.thermo.S); chk("moving Temperature recomputes the thermochemistry",/at 1,000 K/.test(await T("thermoNote"))&&S1000>v.th.S,"S "+v.th.S.toFixed(1)+" → "+(S1000||0).toFixed(1)+" J/(mol K)");
    cases.h2o_vib.S1000=S1000; await pg.evaluate(()=>{ const c=document.getElementById("temp"); c.value=300; c.dispatchEvent(new Event("input")); c.dispatchEvent(new Event("change")); }); await pg.waitForTimeout(300);
    const base=await pg.evaluate(()=>window.__AT.groups().map(g=>g.pos.map(p=>p.slice())));
    await ck('#vibRows tr[data-vib="2"]'); await pg.waitForTimeout(500); const m1=await pg.evaluate(()=>window.__AT.groups().map(g=>g.pos.map(p=>p.slice()))); await pg.waitForTimeout(210); const m2=await pg.evaluate(()=>window.__AT.groups().map(g=>g.pos.map(p=>p.slice())));
    const dmax=(a,c)=>Math.max(...a.flatMap((g,i)=>g.flatMap((p,j)=>p.map((x,k)=>Math.abs(x-c[i][j][k])))));
    const A3=await pg.evaluate(()=>window.__AT.VIB.A); chk("a chosen mode swings: the nuclei move, by 3 × its zero-point amplitude, and the page says so",await pg.evaluate(()=>window.__AT.VIB.on)&&dmax(m1,m2)>1e-3&&Math.abs(A3-3*v.amp[2])<1e-9&&/Swing shown: 3 × the zero-point amplitude/.test(await T("vibNote"))&&/not solved again during the swing/.test(await T("vibNote")),"largest move between two frames "+(dmax(m1,m2)*0.529177).toFixed(4)+" Å"); await shot("mol_swing");
    await ck('[data-vamp="10"]'); await pg.waitForTimeout(300); chk("×10 changes the amplitude and the label",Math.abs(await pg.evaluate(()=>window.__AT.VIB.A)-10*v.amp[2])<1e-9&&/Swing shown: 10 ×/.test(await T("vibNote"))); await ck('[data-vamp="3"]');
    await ck("#vibStopBtn"); await pg.waitForTimeout(300); const back=await pg.evaluate(()=>window.__AT.groups().map(g=>g.pos.map(p=>p.slice()))); chk("Stop puts every nucleus back exactly",!await pg.evaluate(()=>window.__AT.VIB.on)&&dmax(base,back)===0);
    await pg.focus("#vibRows tr"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(400); const kOn=await pg.evaluate(()=>window.__AT.VIB.on&&window.__AT.VIB.k===0); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300); chk("keyboard: Enter on a row starts and stops its swing",kOn&&!await pg.evaluate(()=>window.__AT.VIB.on));
    const csv=await dl(()=>ck("#expCsv")); chk("Chart as CSV gives the modes with their units",/wavenumber \(cm-1\)/.test(csv.text)&&csv.text.split("\n").filter(l=>/^\d/.test(l)).length===3,csv.name); await ck("#expOutX").catch(()=>{});
    const js=await dl(()=>ck("#expScene")), sc=JSON.parse(js.text); chk("Scene JSON carries the optimisation and the vibrations with their status",!!(sc.results&&sc.results.vibrations&&sc.results.optimisation&&/computed, not measured/.test(sc.results.optimisation.status)&&sc.results.vibrations.wavenumbers_cm1.length===3)); await ck("#expOutX").catch(()=>{}); }
  await ck("#undoBtn"); await pg.waitForTimeout(400); await solved(); chk("Undo brings back the measured starting shape",/O–H 0\.957 Å/.test(await T("qCfg"))&&/measured 12\.6 eV/.test(await T("tI2")),await T("qCfg"));
  /* cancel */
  await ck('[data-mol="ch3oh"]'); await ck('[data-mbasis="6-31g"]'); await solved(); await ck("#jobVib"); await pg.waitForFunction(()=>window.__AT.JOB.on,null,{timeout:10000}); await pg.waitForTimeout(1500); chk("a running job shows its phase, a bar and Cancel",await pg.isVisible("#jobCancel")&&/optimising|vibrations/.test(await T("jobBusyTxt")),await T("jobBusyTxt")); await shot("mol_busy");
  chk("the job is still running when Cancel is pressed",await pg.evaluate(()=>window.__AT.JOB.on)); await ck("#jobCancel"); await pg.waitForTimeout(900); chk("Cancel stops it at once",await pg.evaluate(()=>!window.__AT.JOB.on&&!window.__AT.JOB.play&&document.getElementById("jobBusy").hidden)&&/Cancelled/.test(await T("msg")),await T("msg"));
  await ck('[data-mbasis="sto-3g"]'); await solved(); await ck("#jobOpt"); await pg.waitForFunction(()=>window.__AT.JOB.on||window.__AT.JOB.opt,null,{timeout:10000}); await jobDone(); chk("the worker starts again after a cancel",await pg.evaluate(()=>!!window.__AT.JOB.opt&&window.__AT.JOB.opt.converged),(await T("optOut")).slice(0,90));
  /* a second-row molecule and a radical through the whole chain */
  await ck('[data-mol="oh"]'); await solved(); await ck("#jobVib"); await pg.waitForFunction(()=>window.__AT.JOB.on||window.__AT.JOB.vib,null,{timeout:10000}); await jobDone(); await solved();
  cases.oh_vib=Object.assign(await res(),{freqs:await pg.evaluate(()=>Array.from(window.__AT.JOB.vib.f.freqs))}); chk("hydroxyl radical: optimised and one vibration found (unrestricted)",cases.oh_vib.freqs.length===1&&cases.oh_vib.freqs[0]>3000,cases.oh_vib.freqs[0].toFixed(1)+" cm⁻¹");
  /* a setup code carries the method, in a fresh page */
  { const p2=await ctx.newPage(); await p2.goto(URL_); await p2.waitForFunction(()=>window.__AT&&window.__AT.groups().length>0); await p2.evaluate(c=>{ document.getElementById("codeIn").value=c; document.getElementById("codeLoad").click(); },code);
    await p2.waitForFunction(()=>{ const A=window.__AT; return A.MOL.res&&A.MOL.key===A.MOL.want&&!A.MOL.pending; },null,{timeout:90000}); const lab=await p2.evaluate(()=>document.getElementById("hudN").textContent);
    chk("a setup code restores the method and basis set in a fresh page",/MP2 \/ 6-31G\*/.test(lab),lab); await p2.close(); }
  save("cases.json",cases);
  console.log(out.join("\n")); console.log(out.length-fails.length+" of "+out.length+" checks pass"+(fails.length?"; FAILED: "+fails.join(" | "):"")); console.log("page output for tools/quantum-check-page.py is in "+OUT);
  console.log("errors:",errs); await b.close(); process.exit(fails.length||errs.length?1:0);
})().catch(e=>{ console.log(out.join("\n")); console.error(e); process.exit(2); });
