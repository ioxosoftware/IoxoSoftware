/* Why ionic scenes start on the page's own electron-cloud forces and not on the published OPLS-AA ion values.
   Loads the rock-salt crystal in the built page, lets it settle at 0 K under each source of force, and prints the mean
   distance between neighbouring Na+ and Cl- ions in the interior against the measured one (half the page's lattice constant).
   Needs index.html (python3 build.py) and Playwright.   Run: node tools/sandbox-ion-check.js */
const {chromium}=require("playwright"), path=require("path");
(async()=>{
  const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]}), p=await b.newPage({viewport:{width:1100,height:700}});
  await p.goto("file://"+path.join(__dirname,"..","index.html")); await p.waitForFunction(()=>window.__AT&&window.__AT.groups().length>0);
  const measure=()=>p.evaluate(()=>{ const A=window.__AT, S=A.SIM, n=S.atoms.length, X=S.X, B=0.529177, q=S.atoms.map(a=>a.g.q); let sum=0, cnt=0, inner=0;
    for(let i=0;i<n;i++){ const d=[]; for(let j=0;j<n;j++){ if(q[j]===q[i]) continue; d.push(Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2])*B); } d.sort((a,b)=>a-b);
      if(d[5]<d[0]*1.25){ inner++; for(let k=0;k<6;k++){ sum+=d[k]; cnt++; } } }      // an interior ion: six unlike neighbours at about the same distance
    return {nn:sum/cnt,inner,T:S.temp,fs:S.time*0.0241888,eng:S.eng,note:document.getElementById("simNote").textContent}; });
  const run=async(cells,v)=>{ await p.evaluate(([cells,v])=>{ const set=(id,x)=>{ const e=document.getElementById(id); e.value=x; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true})); };
      document.querySelector('[data-xtal="nacl"]').click(); set("cells",cells); const e=document.getElementById("ffSel"); if(e.value!==v){ e.value=v; e.dispatchEvent(new Event("change",{bubbles:true})); } set("temp",0); document.getElementById("simRun").click(); },[cells,v]);
    let m; for(let k=0;k<400;k++){ await p.waitForTimeout(1000); m=await measure(); if(m.fs>2500&&m.T<0.5) break; } return m; };      // 0 K with the thermostat on: the motion is damped away
  const a=await p.evaluate(()=>5.640);      // the page's NaCl lattice constant (XTAL.nacl.a, measured)
  console.log("rock salt, measured Na-Cl distance (half the lattice constant "+a.toFixed(3)+" A): "+(a/2).toFixed(3)+" A");
  for(const cells of [3,4]) for(const [v,name] of [["gk","electron clouds (Gordon-Kim), solved here"],["pub:ions-opls","published OPLS-AA ions"]]){ const m=await run(cells,v);
    console.log(cells+" cells per side, "+name+": "+m.nn.toFixed(3)+" A ("+((m.nn/(a/2)-1)*100).toFixed(1)+"% from measured) over "+m.inner+" interior ions, settled to "+m.T.toFixed(2)+" K after "+Math.round(m.fs)+" fs ["+m.note+"]"); }
  await b.close();
})();
