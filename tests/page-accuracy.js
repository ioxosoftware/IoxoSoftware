// Needs Playwright with Chromium. Run with: node tests/page-accuracy.js (after python3 build.py)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1560, height: 1000 } });
  const errs=new Set(); p.on('console', m => { if(m.type()==='error'||m.text().includes('WebGL: INVALID')) errs.add(m.text().slice(0,160)); });
  p.on('pageerror', e => errs.add('PAGEERR '+e.message+' '+(e.stack||'').split('\n')[1]));
  const ck=sel=>p.evaluate(s=>document.querySelector(s).click(),sel);
  const set=(id,v)=>p.evaluate(([i,x])=>{ const c=document.getElementById(i); c.value=x; c.dispatchEvent(new Event('input')); c.dispatchEvent(new Event('change')); },[id,v]);
  await p.goto('file://'+require('path').join(__dirname,'..','index.html')); await p.waitForTimeout(1500);
  // ---------- 1. sampled atom clouds against exact results ----------
  console.log('--- 1. atom clouds: sampled points vs exact values ---');
  console.log(await p.evaluate(()=>{ const A=window.__AT, out=[], K=300000;
    const stats=(g,shape,weight)=>{ A.S.shape=shape; A.S.weight=weight; const d=A.sampleCloud(g,K); let r1=0,r2=0,c2=0,in1=0; for(let i=0;i<K;i++){ const x=d[i*11],y=d[i*11+1],z=d[i*11+2], r=Math.hypot(x,y,z); r1+=r; r2+=r*r; c2+=y*y/(r*r); if(r<1) in1++; } return {r:r1/K,r2:r2/K,c2:c2/K,in1:in1/K}; };
    const H=A.species(1,0); let s=stats({Z:1,q:0,sp:H,solo:null,soloM:null},"sph","true");
    out.push(`H 1s: <r> ${s.r.toFixed(3)} (exact 1.500)  <r2> ${s.r2.toFixed(3)} (3.000)  inside 1 bohr ${(s.in1*100).toFixed(2)}% (32.33%)`);
    s=stats({Z:1,q:0,sp:H,solo:"2p",soloM:0},"orb","true"); out.push(`H 2p m=0: <r> ${s.r.toFixed(3)} (5.000)  <cos2> ${s.c2.toFixed(4)} (0.6000)`);
    s=stats({Z:1,q:0,sp:H,solo:"2p",soloM:1},"orb","true"); out.push(`H 2p m=1: <r> ${s.r.toFixed(3)} (5.000)  <cos2> ${s.c2.toFixed(4)} (0.2000)`);
    s=stats({Z:1,q:0,sp:H,solo:"3d",soloM:2},"orb","true"); out.push(`H 3d m=2: <r> ${s.r.toFixed(3)} (10.500)  <cos2> ${s.c2.toFixed(4)} (0.1429)`);
    const Fe=A.species(26,0); s=stats({Z:26,q:0,sp:Fe,solo:null,soloM:null},"sph","true"); const exp=Fe.subs.reduce((t,o)=>t+o.occ*o.r,0)/26;
    out.push(`Fe all 26 electrons, true share: <r> ${s.r.toFixed(4)} (from the solved orbitals ${exp.toFixed(4)})`);
    s=stats({Z:26,q:0,sp:Fe,solo:null,soloM:null},"sph","boost"); out.push(`Fe with "Boost outer shells": <r> ${s.r.toFixed(3)}  (deliberately not the true density: ${(s.r/exp).toFixed(2)}x too far out)`);
    A.S.shape="orb"; A.S.weight="boost"; return out.join('\n'); }));
  // ---------- 2. pair dynamics: thermostat target and energy ----------
  console.log('--- 2. pair forces ---');
  await set('count',40); await ck('#spin'); await ck('[data-box="argon"]'); await set('temp',300);
  let Ts=[]; await p.waitForTimeout(2500); for(let i=0;i<12;i++){ await p.waitForTimeout(400); Ts.push(await p.evaluate(()=>window.__AT.SIM.temp)); }
  console.log('argon box, thermostat set to 300 K: measured mean', (Ts.reduce((a,b)=>a+b)/Ts.length).toFixed(0),'K over',Ts.length,'readings (min',Math.min(...Ts).toFixed(0)+', max',Math.max(...Ts).toFixed(0)+')');
  await ck('#thermoBtn'); await p.waitForTimeout(500); const e0=await p.evaluate(()=>{ const e=window.__AT.energy(); return [e.ek+e.ep, window.__AT.SIM.time]; }); await p.waitForTimeout(6000);
  const e1=await p.evaluate(()=>{ const e=window.__AT.energy(); return [e.ek+e.ep, window.__AT.SIM.time, e.ek]; });
  console.log('thermostat off: total energy', e0[0].toFixed(3),'->',e1[0].toFixed(3),'eV over',((e1[1]-e0[1])*0.0241888).toFixed(0),'fs (kinetic energy is',e1[2].toFixed(1),'eV)'); await ck('#thermoBtn');
  await p.evaluate(()=>{ const A=window.__AT;
    // draw once with chosen layers, read the framebuffer back in the same task, and return it with the expected screen positions
    A.snap=(layers)=>{ Object.assign(A.DBG,{noCloud:!layers.cloud,noNuc:!layers.nuc,noLines:true,noPh:true}); A.draw(); const gl=A.gl(), W=gl.drawingBufferWidth, H=gl.drawingBufferHeight, px=new Uint8Array(W*H*4); gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);
      Object.assign(A.DBG,{noCloud:false,noNuc:false,noLines:false,noPh:false}); const v=A.view(), C=A.cam.center, bg=[5,8,13];
      const L=new Float32Array(W*H); for(let i=0;i<W*H;i++) L[i]=Math.max(0,px[i*4]-bg[0]-3)+Math.max(0,px[i*4+1]-bg[1]-3)+Math.max(0,px[i*4+2]-bg[2]-3);
      const exp=[]; A.groups().forEach(g=>g.pos.forEach(q=>{ const s=A.project([q[0]-C[0],q[1]-C[1],q[2]-C[2]]); if(s) exp.push({x:s[0]*v.dpr,y:H-s[1]*v.dpr,ext:g.sp.extent*v.vh*v.dpr*A.cam.F/2/A.cam.dist,g}); }));
      return {W,H,L,exp,dpr:v.dpr}; };
    A.blobs=(F)=>{ const {W,H,L}=F, seen=new Uint8Array(W*H), out=[]; for(let i=0;i<W*H;i++){ if(L[i]<40||seen[i]) continue; let sx=0,sy=0,sw=0; const st=[i]; seen[i]=1; while(st.length){ const k=st.pop(), x=k%W, y=(k/W)|0, w=L[k]; sx+=x*w; sy+=y*w; sw+=w;
          for(const n of [k-1,k+1,k-W,k+W]) if(n>=0&&n<W*H&&!seen[n]&&L[n]>=40){ seen[n]=1; st.push(n); } } out.push([sx/sw,sy/sw]); } return out; };
    A.centroid=(F,cx,cy,R)=>{ const {W,H,L}=F; let sx=0,sy=0,sw=0; for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(H,cy+R);y++) for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(W,cx+R);x++){ if((x-cx)**2+(y-cy)**2>R*R) continue; const w=L[y*W+x]; sx+=x*w; sy+=y*w; sw+=w; } return sw?[sx/sw,sy/sw,sw]:null; };
    A.pct=(a,q)=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[Math.min(s.length-1,Math.floor(q*s.length))]:NaN; };
  });
  const run=fn=>p.evaluate(fn);
  await set('count',200); await ck('#spin');
  console.log('--- 3. is what is drawn where the simulation says it is? (errors in screen pixels) ---');
  // A. nuclei of a running box
  await ck('[data-box="argon"]'); await set('boxN',100); await set('temp',400); await p.waitForTimeout(2500);
  for(let k=0;k<3;k++){ await p.waitForTimeout(700); console.log('running argon box, nuclei:', await run(()=>{ const A=window.__AT, F=A.snap({nuc:true}), B=A.blobs(F), e=F.exp.map(q=>Math.min(...B.map(c=>Math.hypot(c[0]-q.x,c[1]-q.y)))/F.dpr);
      return `${F.exp.length} atoms, ${B.length} dots drawn; median error ${A.pct(e,0.5).toFixed(2)} px, 90th percentile ${A.pct(e,0.9).toFixed(2)} px, t = ${(A.SIM.time*0.0241888).toFixed(0)} fs`; })); }
  // B. each atom's cloud centred on its nucleus while running
  for(let k=0;k<2;k++){ await p.waitForTimeout(600); console.log('running argon box, clouds  :', await run(()=>{ const A=window.__AT, F=A.snap({cloud:true}), e=[]; for(const q of F.exp){ const c=A.centroid(F,q.x,q.y,Math.max(4,q.ext*0.45)); if(c) e.push(Math.hypot(c[0]-q.x,c[1]-q.y)/F.dpr); }
      return `cloud centre vs nucleus for ${e.length} atoms: median ${A.pct(e,0.5).toFixed(2)} px, 90th percentile ${A.pct(e,0.9).toFixed(2)} px (cloud radius about ${(F.exp[0].ext/F.dpr).toFixed(0)} px)`; })); }
  // C. a crystal with bonds and shared electrons
  await ck('[data-xtal="cu"]'); await set('cells',2); await ck('#simRun'); await p.waitForTimeout(2500);
  console.log('running copper crystal   :', await run(()=>{ const A=window.__AT, F=A.snap({nuc:true}), B=A.blobs(F), e=F.exp.map(q=>Math.min(...B.map(c=>Math.hypot(c[0]-q.x,c[1]-q.y)))/F.dpr); return `nuclei median error ${A.pct(e,0.5).toFixed(2)} px, 90th percentile ${A.pct(e,0.9).toFixed(2)} px`; }));
  // D. still molecule, then the same molecule running
  await ck('[data-mol="h2o"]'); await p.waitForFunction(()=>document.getElementById('hudN').textContent.includes('Hartree'),null,{timeout:30000}); await ck('[data-color="sm"]'); await p.waitForTimeout(800); /* one colour for every point, so brightness is proportional to density */
  const molCheck=()=>run(()=>{ const A=window.__AT, r=A.MOL.res, n=r.pos.length/3, C=A.cam.center; let m=[0,0,0]; for(let i=0;i<n;i++){ m[0]+=r.pos[i*3]; m[1]+=r.pos[i*3+1]; m[2]+=r.pos[i*3+2]; } m=m.map(v=>v/n);
      A.DBG.dim=0.07; const F=A.snap({cloud:true}); A.DBG.dim=0; let mx=0; for(let i=0;i<F.L.length;i++) if(F.L[i]>mx) mx=F.L[i]; const s=A.project([m[0]-C[0],m[1]-C[1],m[2]-C[2]]), ex=[s[0]*F.dpr,F.H-s[1]*F.dpr], c=A.centroid(F,ex[0],ex[1],F.exp[0].ext*2.5);
      const Fn=A.snap({nuc:true}), B=A.blobs(Fn), e=Fn.exp.map(q=>Math.min(...B.map(c2=>Math.hypot(c2[0]-q.x,c2[1]-q.y)))/Fn.dpr);
      return `peak brightness ${mx} of 765 (unclipped); cloud centre is ${(Math.hypot(c[0]-ex[0],c[1]-ex[1])/F.dpr).toFixed(2)} px from the mean of its ${n.toLocaleString()} points; nuclei worst error ${Math.max(...e).toFixed(2)} px`; });
  console.log('water, still             :', await molCheck());
  await set('spacing',1.25); await p.waitForTimeout(1500); await ck('#simRun'); await p.waitForTimeout(5000);
  for(let k=0;k<3;k++){ await p.waitForTimeout(900); console.log('water, running           :', await molCheck()); }
  // E. does the cloud keep up with the nuclei? distance from the oxygen nucleus to the densest part of the cloud, over time
  console.log('oxygen nucleus to brightest cloud pixel while running:', await run(async()=>{ const A=window.__AT, out=[]; for(let k=0;k<6;k++){ await new Promise(r=>setTimeout(r,350)); A.DBG.dim=0.07; const F=A.snap({cloud:true}), o=F.exp[0]; A.DBG.dim=0; let best=0,bx=0,by=0; const R=F.exp[0].ext;
        for(let y=Math.max(1,Math.floor(o.y-R));y<Math.min(F.H-1,o.y+R);y++) for(let x=Math.max(1,Math.floor(o.x-R));x<Math.min(F.W-1,o.x+R);x++){ let w=0; for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) w+=F.L[(y+dy)*F.W+x+dx]; if(w>best){ best=w; bx=x; by=y; } }
        out.push((Math.hypot(bx-o.x,by-o.y)/F.dpr).toFixed(1)); } return out.join(', ')+' px'; }));
  console.log('errors:', [...errs]); await b.close();
})();
