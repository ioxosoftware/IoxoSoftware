/* What the page's DEFAULT settings cost in an optimisation and a vibration analysis (the reference comparisons in tests/molopt-accuracy.js
   use tight criteria and matching grids). Step 1 of 2: mol.js optimises and analyses two molecules exactly as the page does (default
   stopping rule, default integration grid) and writes the result to a JSON file; step 2 is tools/molopt-default-check.py, which lets
   PySCF analyse the same geometry on a fine grid and optimise the same start with an independent optimiser (pyberny).
     node tools/molopt-default-check.js /tmp/molopt-default.json && python3 tools/molopt-default-check.py /tmp/molopt-default.json */
const path=require("path"), fs=require("fs"), eng=require(path.join(__dirname,"..","mol.js"))(), A=1/0.529177210903;
const GEOM={h2o:[[8,0,0,0.1173],[1,0,0.7572,-0.4692],[1,0,-0.7572,-0.4692]],nh3:[[7,0,0,0.1],[1,0,0.94,-0.27],[1,0.814,-0.47,-0.27],[1,-0.814,-0.47,-0.27]]};      // starting shapes in angstrom (not reference values)
const cases=[["nh3","hf","6-31g"],["h2o","b3lyp","6-31g*"]], out=[];
(async()=>{ for(const [g,method,basis] of cases){ const atoms=GEOM[g].map(a=>({Z:a[0],x:a[1]*A,y:a[2]*A,z:a[3]*A})); let last=null; const t=Date.now();
    const r=await eng.runJob({job:"optfreq",atoms,method,basis,mult:1},f=>{ if(f.done) last=f; }), f=last||r;
    console.log(g+" "+method+"/"+basis+": "+((Date.now()-t)/1000).toFixed(1)+" s, frequencies "+Array.from(f.freqs).map(v=>v.toFixed(2)).join(" "));
    out.push({g,method,basis,start:GEOM[g],atoms:f.atoms,freqs:Array.from(f.freqs),E:f.E}); }
  fs.writeFileSync(process.argv[2]||"molopt-default.json",JSON.stringify(out)); })();
