// Files: every reader and writer of io.js. Readers against reference readers (ASE, gemmi, Biopython, RDKit, PySCF);
// writers by round trip and by reading the written files with the same reference programs.
// The checks of sections A to F are those of tests/io-test.js (label "io"), reported here in the suite's uniform columns.
const fs=require('fs'), path=require('path'), os=require('os'), crypto=require('crypto'), cp=require('child_process'), L=require('../lib.js');
exports.title='Files: parsers and writers against reference readers, round trips';
exports.references=['tests/io-fixtures/reference.json and 66 fixture files (ASE, gemmi, Biopython, RDKit, PySCF)','tests/validation/ref/io-writers.json (files written by io.js, read back by the same programs)'];
exports.run=function(A,opts){
  const root=L.ROOT, FIX=path.join(root,'tests','io-fixtures');
  const io=require(path.join(root,'io.js'))(), REF=JSON.parse(fs.readFileSync(path.join(FIX,'reference.json'),'utf8'));
  const TITLES={read:'1. Readers against reference readers (positions in angstrom)',detect:'2. Format detection','round trip':'3. Round trips: write with io.js, read back with io.js',volume:'4. Density and orbital grids, cube and Molden files from the molecule solver',write:'4. Density and orbital grids, cube and Molden files from the molecule solver',damage:'5. Damaged and foreign input',tables:'6. Embedded element tables',describe:'7. What the importer says about a structure',symmetry:'7. What the importer says about a structure',edge:'8. Edge cases'};
  const REFS={read:'the reader named in each row; versions: '+Object.entries(REF.versions).filter(e=>!/python|node|numpy/.test(e[0])).map(e=>e.join(' ')).join(', '),tables:'ASE '+REF.versions.ase+' and PySCF '+REF.versions.pyscf+' data tables'};
  const tabs={}; let lastTol=null;
  const row=(group,name,by,ok,detail)=>{ const title=TITLES[group]||group, t=tabs[title]||(tabs[title]=A.table(title,{reference:REFS[group]||'stated in each row'}));
    const m=/worst (?:position error )?([0-9.e+-]+) A/.exec(detail||''), tol=lastTol; lastTol=null;
    if(group==='read'&&m&&tol!=null) t.diff(name,'largest position error; '+String(detail).replace(/, worst [0-9.e+-]+ A/,''),m[1]+' A',by,+m[1],tol); else t.ok(name,detail||'',ok?'as expected':'differs',by,ok); };
  const read=f=>fs.readFileSync(path.join(FIX,f),'utf8');
  const cellPar=c=>[c.a,c.b,c.c,c.alpha,c.beta,c.gamma];
  const parOfVectors=v=>cellPar(io.cellFromVectors(v));
  const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  /* ---- A. parsers against reference readers ---- */
  function compare(c,s){
    const ref=c.ref, ex=c.expect||{}, at=s.atoms, P=at.map(a=>[a.x,a.y,a.z]); let worst=0;
    if(ex.error) return [!!s.error&&at.length===0&&/element/.test(s.error),'refused: "'+(s.error||'').slice(0,60)+'..."'];
    if(s.error) return [false,'error: '+s.error];
    if(at.length!==ref.Z.length) return [false,'atom count '+at.length+' vs reference '+ref.Z.length];
    if(ref.gemmi_count!=null&&!c.opts.supercell&&ref.gemmi_count!==at.length) return [false,'atom count '+at.length+' vs gemmi '+ref.gemmi_count];
    if(c.match==='ordered'){ for(let i=0;i<at.length;i++){ if(at[i].Z!==ref.Z[i]) return [false,'element of atom '+(i+1)+': '+at[i].Z+' vs '+ref.Z[i]]; worst=Math.max(worst,d3(P[i],ref.pos[i])); } }
    else { const used=new Uint8Array(at.length); let inv=null, V=null;
      if(c.match==='lattice'&&s.cell){ V=s.cell.vectors; const a=V[0],b=V[1],cc=V[2], cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], vol=a[0]*cr(b,cc)[0]+a[1]*cr(b,cc)[1]+a[2]*cr(b,cc)[2]; inv=[cr(b,cc),cr(cc,a),cr(a,b)].map(u=>u.map(x=>x/vol)); }
      const dist=(p,q)=>{ if(!inv) return d3(p,q); const d=[p[0]-q[0],p[1]-q[1],p[2]-q[2]], f=inv.map(r=>r[0]*d[0]+r[1]*d[1]+r[2]*d[2]).map(x=>x-Math.round(x)); return Math.hypot(f[0]*V[0][0]+f[1]*V[1][0]+f[2]*V[2][0],f[0]*V[0][1]+f[1]*V[1][1]+f[2]*V[2][1],f[0]*V[0][2]+f[1]*V[1][2]+f[2]*V[2][2]); };
      for(let i=0;i<ref.Z.length;i++){ let best=-1, bd=1e9; for(let j=0;j<at.length;j++){ if(used[j]||at[j].Z!==ref.Z[i]) continue; const d=dist(P[j],ref.pos[i]); if(d<bd){ bd=d; best=j; } } if(best<0||bd>c.tol) return [false,'no partner for reference atom '+(i+1)+' (Z='+ref.Z[i]+'), nearest '+bd.toFixed(4)+' A']; used[best]=1; worst=Math.max(worst,bd); } }
    if(worst>c.tol) return [false,'worst position error '+worst.toExponential(2)+' A'];
    let extra='';
    if(ref.charge&&c.match==='ordered'&&!(ex.fields&&!ex.fields.includes('charge')&&c.format!=='mol'&&c.format!=='sdf'&&c.format!=='xyz'&&c.format!=='lammps')){ for(let i=0;i<at.length;i++) if(Math.abs((at[i].charge||0)-ref.charge[i])>1e-4) return [false,'charge of atom '+(i+1)+': '+(at[i].charge||0)+' vs '+ref.charge[i]]; extra+=', charges'; }
    for(const f of ex.fields||[]){ if(f==='charge') continue; for(let i=0;i<at.length;i++){ const mine=f==='hetero'?(at[i].hetero?1:0):at[i][f]; if(mine!==ref[f][i]) return [false,f+' of atom '+(i+1)+': '+JSON.stringify(mine)+' vs '+JSON.stringify(ref[f][i])]; } extra+=', '+f; }
    if(ref.bonds){ const B=c.opts._guessBonds?io.guessBonds(s):(s.bonds||[]), key=b=>Math.min(b[0],b[1])+'-'+Math.max(b[0],b[1])+(c.opts._guessBonds?'':':'+b[2]), mine=new Set(B.map(b=>key([b.i,b.j,b.order]))), theirs=new Set(ref.bonds.map(key));
      if(mine.size!==theirs.size||[...theirs].some(k=>!mine.has(k))) return [false,'bonds differ: '+mine.size+' vs '+theirs.size+' (missing '+[...theirs].filter(k=>!mine.has(k)).slice(0,3)+', extra '+[...mine].filter(k=>!theirs.has(k)).slice(0,3)+')']; extra+=', '+theirs.size+' bonds'; }
    if(ref.cell||(ref.cellpar&&ex.cell)){ if(!s.cell) return [false,'no cell read']; const a=cellPar(s.cell), b=ref.cellpar||parOfVectors(ref.cell); for(let k=0;k<6;k++) if(Math.abs(a[k]-b[k])>2e-3) return [false,'cell parameter '+k+': '+a[k]+' vs '+b[k]]; extra+=', cell'; }
    else if(ex.cell&&!s.cell) return [false,'no cell read'];
    if(ex.count&&s.meta.count!==ex.count) return [false,'entry count '+s.meta.count+' vs '+ex.count];
    if(ex.title&&s.title!==ex.title) return [false,'title "'+s.title+'" vs "'+ex.title+'"'];
    if(ex.props) for(const k in ex.props) if(!s.meta.props||s.meta.props[k]!==ex.props[k]) return [false,'data field '+k+' differs'];
    if(ex.warn&&s.warnings.length<ex.warn) return [false,'expected a warning, got '+s.warnings.length];
    if(!ex.warn&&s.warnings.filter(w=>!/length unit|worked out from the masses|models; model|alternative positions|partly occupied|atom style/.test(w)).length) return [false,'unexpected warning: '+s.warnings[0]];
    return [true,at.length+' atoms, worst '+worst.toExponential(1)+' A'+extra+(ex.warn?', warned':'')];
  }
  for(const c of REF.cases){
    const text=read(c.file); let s, res;
    try{
      if(c.format==='cube'){ const q=io.parseCube(text), r=c.ref, B=io.BOHR; let w=0; q.atoms.forEach((a,i)=>{ w=Math.max(w,d3([a.x*B,a.y*B,a.z*B],r.pos[i])); });
        let dw=0; for(let i=0;i<r.data.length;i++) dw=Math.max(dw,Math.abs(q.data[i]-r.data[i])); const ok=q.n.join()===r.n.join()&&q.data.length===r.data.length&&w<c.tol&&dw<2e-7&&q.atoms.every((a,i)=>a.Z===r.Z[i])&&q.origin.every((v,k)=>Math.abs(v*B-r.origin_ang[k])<1e-5);
        res=[ok,q.n.join('x')+' grid, worst value error '+dw.toExponential(1)+', atoms '+w.toExponential(1)+' A']; }
      else { const o=Object.assign({},c.opts,{format:c.format}); delete o._guessBonds; s=io.parse(text,o); res=compare(c,s); }
    }catch(e){ res=[false,'threw '+e.message]; }
    lastTol=(res[0]&&c.format!=='cube')?c.tol:null; row('read',c.name,c.by,res[0],res[1]);
  }

  /* ---- B. format detection: from content alone, and with the file name ---- */
  { const files=[...new Set(REF.cases.map(c=>c.file))], want={}; for(const c of REF.cases) want[c.file]=c.format==='sdf'?'sdf':c.format; let bad=[], bad2=[];
    for(const f of files){ const t=read(f), a=io.detectFormat(t), b=io.detectFormat(t,f); const w=want[f]; const eq=(x)=>x===w||(w==='mol'&&x==='sdf')||(w==='sdf'&&x==='mol'); if(!eq(a)) bad.push(f+'->'+a); if(!eq(b)) bad2.push(f+'->'+b); }
    row('detect','format from content alone, '+files.length+' files','fixture formats',bad.length<=0,bad.length?bad.join(' '):'all recognised');
    row('detect','format from content and name, '+files.length+' files','fixture formats',!bad2.length,bad2.length?bad2.join(' '):'all recognised');
    row('detect','unrelated text is refused','-',io.detectFormat('hello world\nthis is not a structure\n')==='unknown'&&!!io.parse('hello world').error,'unknown -> plain error'); }

  /* ---- C. round trips: write, read back, compare ---- */
  function same(a,b,tol,opt){ opt=opt||{}; if(a.atoms.length!==b.atoms.length) return 'atom count '+a.atoms.length+' -> '+b.atoms.length; let w=0;
    for(let i=0;i<a.atoms.length;i++){ const p=a.atoms[i], q=b.atoms[i]; if(p.Z!==q.Z) return 'element of atom '+(i+1); w=Math.max(w,d3([p.x,p.y,p.z],[q.x,q.y,q.z])); if(opt.charge&&Math.abs((p.charge||0)-(q.charge||0))>1e-6) return 'charge of atom '+(i+1);
      for(const f of opt.fields||[]) if((p[f]||'')!==(q[f]||'')&&!(p[f]===undefined&&opt.defaults)) return f+' of atom '+(i+1)+': '+p[f]+' -> '+q[f]; }
    if(w>tol) return 'position error '+w.toExponential(2);
    if(opt.bonds){ const k=s=>(s.bonds||[]).map(b=>Math.min(b.i,b.j)+'-'+Math.max(b.i,b.j)+':'+b.order).sort().join(); if(k(a)!==k(b)) return 'bonds differ'; }
    if(opt.cell){ if(!b.cell) return 'cell lost'; const x=cellPar(a.cell), y=cellPar(b.cell); for(let k=0;k<6;k++) if(Math.abs(x[k]-y[k])>opt.cell) return 'cell parameter '+k; }
    return ''; }
  const S={ aspirin:io.parse(read('aspirin_v2000.mol')), big:io.parse(read('alkane_1022_v3000.mol')), zwit:io.parse(read('glycine_zwitterion_v2000.mol')), pep:io.parse(read('peptide.pdb')), quartz:io.parse(read('x_quartz.cif')), tri:io.parse(read('triclinic_charges.extxyz')), cu:io.parse(read('cu.extxyz')), hw:io.parse(read('heavy_water_v2000.mol')) };
  const rt=(name,src,text,opts,tol,cmp)=>{ let r; try{ const back=io.parse(text,opts); r=back.error||same(src,back,tol,cmp); }catch(e){ r='threw '+e.message; } row('round trip',name,'io.js writer -> io.js reader',!r,r||src.atoms.length+' atoms identical within '+tol+' A'); };
  rt('XYZ',S.aspirin,io.writeXYZ(S.aspirin),{format:'xyz'},1e-6);
  rt('extended XYZ with cell and charges',S.tri,io.writeXYZ(S.tri),{},1e-6,{cell:1e-6,charge:true});
  { const single=Object.assign({},S.aspirin,{bonds:S.aspirin.bonds.map(b=>({i:b.i,j:b.j,order:1}))}); rt('PDB small molecule with CONECT bonds (PDB keeps no bond orders)',single,io.writePDB(S.aspirin),{},9e-4,{bonds:true}); }
  rt('PDB peptide: names, residues, chains, charges, cell',S.pep,io.writePDB(S.pep),{},9e-4,{fields:['name','res','chain','resSeq','hetero'],charge:true,cell:2e-3});
  rt('MOL V2000 with bonds and charges',S.zwit,io.writeMOL(S.zwit),{},6e-5,{bonds:true,charge:true});
  rt('MOL V3000 (forced)',S.zwit,io.writeMOL(S.zwit,{v3000:true}),{},1e-5,{bonds:true,charge:true});
  rt('MOL above 999 atoms switches to V3000',S.big,io.writeMOL(S.big),{},1e-5,{bonds:true});
  rt('MOL isotopes (heavy water)',S.hw,io.writeMOL(S.hw),{},6e-5,{bonds:true,fields:['isotope']});
  { const t=io.writeSDF([S.aspirin,S.zwit],{props:{note:'two\nlines'}}), all=io.parseAll(t); const r=all.length!==2?'record count '+all.length:same(S.zwit,all[1],6e-5,{bonds:true,charge:true})||(all[0].meta.props.note!=='two\nlines'?'data field lost':''); row('round trip','SDF, two records with a data field','io.js writer -> io.js reader',!r,r||'2 records identical'); }
  rt('CIF crystal',S.quartz,io.writeCIF(S.quartz),{},2e-5,{cell:1e-4});
  rt('CIF triclinic',S.tri,io.writeCIF(S.tri),{},2e-5,{cell:1e-3});
  rt('LAMMPS data, orthogonal',S.cu,io.writeLAMMPS(S.cu),{},1e-6,{cell:1e-6});
  { const t=io.writeLAMMPS(S.tri), b=io.parse(t), a=io.parse(io.writeCIF(S.tri)); const r=b.error||same(a,b,3e-5,{cell:1e-3})||(b.atoms.some((x,i)=>(x.charge||0)!==(S.tri.atoms[i].charge||0))?'charges changed':''); row('round trip','LAMMPS data, triclinic with charges','io.js writer -> io.js reader',!r,r||'4 atoms identical in the LAMMPS orientation'); }
  { const rec={structure:S.pep,provenance:{appVersion:'test',date:'2026-12-10',method:'measured structure',basis:'',sources:['PDB test file']},scene:{mode:'life',zoom:2},results:{energy:-1.5}}, t=io.writeScene(rec), back=io.parseScene(t), s2=io.parse(t);
    const r=back.error||same(S.pep,back.structure,1e-5,{fields:['name','res','chain','resSeq','hetero'],charge:true,cell:1e-6})||(back.provenance.date!=='2026-12-10'||back.provenance.app!=='Atom Terminal'||back.scene.zoom!==2||back.results.energy!==-1.5?'provenance or scene block changed':'')||(s2.format!=='scene'||s2.atoms.length!==S.pep.atoms.length?'parse() did not recognise the scene':'');
    row('round trip','scene record (JSON) with provenance','io.js writer -> io.js reader',!r,r||'structure, cell, provenance, scene and results preserved'); }
  { const g=io.toGroups(S.aspirin), b=io.fromGroups(g), n=g.reduce((t,x)=>t+x[2].length,0), e=io.toBio(S.pep), f=io.fromBio(e); let w=0; f.atoms.forEach((a,i)=>{ const p=S.pep.atoms[i]; w=Math.max(w,d3([a.x,a.y,a.z],[p.x,p.y,p.z])); });
    row('round trip','app shapes: geom.js groups and bio.js entries','io.js',n===S.aspirin.atoms.length&&b.atoms.length===n&&w<0.0087&&e.z.length*3===e.p.length&&Array.isArray(e.c),'groups '+g.length+', bio rounding '+w.toFixed(4)+' A (stored in hundredths)'); }
  { const t=io.writeCSV({columns:['t (fs)','E, total','note'],rows:[[0,-1.5,'a "quoted" word'],[0.5,NaN,'line\nbreak'],[1,1e-7,null]]},{comments:['Atom Terminal','solved: RHF/STO-3G']});
    const want='# Atom Terminal\n# solved: RHF/STO-3G\nt (fs),"E, total",note\n0,-1.5,"a ""quoted"" word"\n0.5,,"line\nbreak"\n1,1e-7,\n'; row('round trip','CSV quoting (RFC 4180)','expected text',t===want,t===want?'commas, quotes, line breaks, empty cells':JSON.stringify(t)); }

  /* ---- D. cube and Molden from the molecule solver ---- */
  { const M=require(path.join(root,'mol.js'))(), A=1/io.BOHR;
    const atoms=[{Z:8,x:0,y:0.2217*A,z:0},{Z:1,x:0.7568*A,y:-0.3643*A,z:0},{Z:1,x:-0.7568*A,y:-0.3643*A,z:0}], R=M.scf(atoms), n=R.n;
    const grid=io.makeGrid(atoms,{margin:6,step:0.12,maxPoints:3e6}), dv=grid.axes[0][0]*grid.axes[1][1]*grid.axes[2][2];
    { const lih=[{Z:3,x:0,y:0,z:0},{Z:1,x:1.596*A,y:0,z:0}], RL=M.scf(lih), g=io.makeGrid(lih,{margin:8,step:0.1,maxPoints:6e6}), rho=io.sampleOrbitals(RL.B,RL.C,{nocc:RL.nocc},g); let N=0; for(let i=0;i<rho.length;i++) N+=rho[i]; N*=g.axes[0][0]*g.axes[1][1]*g.axes[2][2];
      row('volume','electron density on a grid integrates to the electron count (LiH)','exact: 4 electrons',Math.abs(N-4)<1e-3,N.toFixed(5)+' electrons on a '+g.n.join('x')+' grid (the rest lies outside the 8 bohr margin)'); }
    const h=io.sampleOrbitals(R.B,R.C,{orbital:R.nocc-1},grid), l=io.sampleOrbitals(R.B,R.C,{orbital:R.nocc},grid); let hh=0,ll=0,hl=0; for(let i=0;i<h.length;i++){ hh+=h[i]*h[i]; ll+=l[i]*l[i]; hl+=h[i]*l[i]; }
    row('volume','sampled orbitals are orthonormal (HOMO, LUMO of H2O)','exact: 1, 1, 0',Math.abs(hh*dv-1)<5e-3&&Math.abs(ll*dv-1)<5e-3&&Math.abs(hl*dv)<1e-4,'<h|h>='+(hh*dv).toFixed(4)+' <l|l>='+(ll*dv).toFixed(4)+' <h|l>='+(hl*dv).toExponential(1));
    /* the sampler agrees with the solver's own basis-function evaluator */
    const chi=new Float64Array(n), ev=io.basisEvaluator(R.B), chi2=new Float64Array(n); let w=0; for(let k=0;k<200;k++){ const p=[Math.sin(k)*3,Math.cos(k*1.7)*3,Math.sin(k*0.3)*2]; M._test.evalBasis(R.B,p[0],p[1],p[2],chi); ev(p[0],p[1],p[2],chi2); for(let q=0;q<n;q++) w=Math.max(w,Math.abs(chi[q]-chi2[q])); }
    row('volume','basis functions match mol.js evalBasis at 200 points','mol.js',w<1e-12,'worst difference '+w.toExponential(1));
    const small=io.makeGrid(atoms,{margin:3,step:0.4}), d2=io.sampleOrbitals(R.B,R.C,{nocc:R.nocc},small), cube=io.writeCube({atoms,origin:small.origin,n:small.n,axes:small.axes,data:d2,title:'H2O density',comment:'RHF/STO-3G'}), back=io.parseCube(cube); let cw=0; for(let i=0;i<d2.length;i++) cw=Math.max(cw,Math.abs(back.data[i]-d2[i])/(Math.abs(d2[i])+1e-12));
    row('round trip','cube file','io.js writer -> io.js reader',back.n.join()===small.n.join()&&cw<1e-5&&back.atoms.length===3&&Math.abs(back.atoms[1].x-atoms[1].x)<1e-6,'grid '+small.n.join('x')+', worst relative error '+cw.toExponential(1)+' (6 significant figures written)');
    const ob=io.parseCube(io.writeCube({atoms,origin:small.origin,n:small.n,axes:small.axes,data:d2,orbital:5})); row('round trip','cube file with orbital header','io.js writer -> io.js reader',ob.orbitals&&ob.orbitals[0]===5&&ob.data.length===d2.length,'orbital number kept');
    const mt=io.writeMolden({atoms,basis:R.B,C:R.C,eps:Array.from(R.eps),nocc:R.nocc,title:'H2O'}); row('write','Molden file has every section','format',/\[Molden Format\]/.test(mt)&&/\[Atoms\] AU/.test(mt)&&/\[GTO\]/.test(mt)&&(mt.match(/Ene=/g)||[]).length===n,n+' orbitals, '+mt.length+' characters'); }

  /* ---- E. damaged input never throws ---- */
  { let n=0, threw=[], seed=12345; const rnd=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
    const direct={xyz:io.parseXYZAll,pdb:io.parsePDBAll,mmcif:io.parseMMCIFAll,cif:io.parseCIF,mol:io.parseSDFAll,sdf:io.parseSDFAll,lammps:io.parseLAMMPS,cube:io.parseCube};
    const files=[...new Set(REF.cases.map(c=>c.file))], fmt={}; for(const c of REF.cases) fmt[c.file]=c.format;
    for(const f of files){ const t=read(f), L=t.split('\n'); const variants=[t.slice(0,Math.floor(t.length*rnd())),t.slice(Math.floor(t.length*rnd())),L.filter(()=>rnd()>0.2).join('\n'),L.map(l=>rnd()<0.1?l.slice(0,Math.floor(l.length*rnd())):l).join('\n'),L.map(l=>rnd()<0.1?l.replace(/\d/g,'x'):l).join('\n'),t.replace(/[.]/g,()=>rnd()<0.05?',':'.'),L.sort(()=>rnd()-0.5).join('\n'),'',' \n\n','\u0000\u0001\u0002'+t.slice(0,300)];
      for(const v of variants) for(const k of Object.keys(direct)){ if(k!==fmt[f]&&rnd()>0.25) continue; n++; try{ const r=direct[k](v,{}); const one=Array.isArray(r)?r[0]:r; if(!one||!(one.atoms||one.data)) threw.push(f+' as '+k+': no record'); }catch(e){ threw.push(f+' as '+k+': '+e.stack.split('\n').slice(0,3).join(' @ ')); } } }
    for(const junk of [null,undefined,42,'{"format":"atom-terminal-scene","structure":{"Z":[1,2],"xyz":[0]}}','{bad json','data_\nloop_\n','loop_\n_atom_site_fract_x\n','ATOM','HETATM    1',"0\n\n","-5\n\nH 0 0 0\n",'1\n\nH nan nan nan\n','  3  2  0  0  0  0  0  0  0  0999 V2000\n','M  V30 BEGIN ATOM\nM  V30 1 C 0 0 0 0 -\n','1 atoms\n1 atom types\n0 1 xlo xhi\nAtoms\n\n1 1 0 0 0\n'])
      for(const k of Object.keys(direct)){ n++; try{ direct[k](junk,{}); }catch(e){ threw.push('junk as '+k+': '+e.message); } }
    for(const junk of [null,undefined,'','{bad json','\u0000']){ n++; try{ const s=io.parse(junk); if(!s.error) threw.push('parse(junk) gave no error'); io.parseScene(junk); io.describe(s); }catch(e){ threw.push('parse(junk): '+e.message); } }
    row('damage',n+' damaged or foreign inputs: cut, shuffled, garbled, empty','must return a record, never throw',!threw.length,threw.length?threw.length+' failures, e.g. '+threw.slice(0,3).join(' | '):'no exception; each returns atoms or a plain error'); }

  /* ---- F. embedded tables and helper facts ---- */
  { const T=REF.tables, eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
    row('tables','118 element symbols','ASE '+REF.versions.ase,eq(io.SYMBOLS,T.sym),'identical');
    row('tables','atomic weights (IUPAC 2013 via ASE)','ASE '+REF.versions.ase,eq(io.MASSES,T.mass),'identical to 4 decimals');
    row('tables','covalent radii (Cordero 2008 via ASE), Z 1-96','ASE '+REF.versions.ase,eq(io.COVALENT_RADII,T.rcov),'identical');
    row('tables','bohr radius','PySCF '+REF.versions.pyscf,io.BOHR===REF.bohr_pyscf,String(io.BOHR)+' A');
    const d=io.describe(S.aspirin), dp=io.describe(S.pep), dq=io.describe(S.quartz), dw=io.describe(io.parse(read('g2_H2O.xyz'))), dl=io.describe(io.parse(read('g2_LiF.xyz'))), ds=io.describe(io.parse(read('g2_SiH4.xyz')));
    row('describe','aspirin: formula, hydrogens, too big for the solver','by hand: C9H8O4, 21 atoms',d.formula==='C9 H8 O4'&&d.hasH&&!d.molSolver.ok&&d.suggest.mode==='sandbox'&&d.electrons===94,d.formula+'; '+d.suggest.why);
    row('describe','water and LiF fit the molecule solver; SiH4 does not (Si)','solver limits H-Ne, 14 atoms',dw.molSolver.ok&&dw.suggest.mode==='molecule'&&dl.molSolver.ok&&!ds.molSolver.ok&&/Si/.test(ds.molSolver.reasons[0]),ds.molSolver.reasons[0]);
    row('describe','peptide file is recognised as biological','8 residues + ligands',dp.isBio&&dp.suggest.mode==='life'&&dp.waters===2&&dp.chains.length===4,dp.suggest.why);
    row('describe','quartz is recognised as a crystal','has a unit cell',dq.hasCell&&dq.suggest.mode==='crystal'&&dq.formula==='O6 Si3'&&S.quartz.atoms.length===9,dq.formula+'; '+dq.suggest.why);
    const rad=io.describe({atoms:[{Z:8,x:0,y:0,z:0},{Z:1,x:0.97,y:0,z:0}]}); row('describe','OH radical: odd electron count is reported','9 electrons',!rad.molSolver.ok&&/odd/.test(rad.molSolver.reasons[0]),rad.molSolver.reasons[0]);
    const ops=[['x,y,z',[1,0,0,0,0,1,0,0,0,0,1,0]],['-x+1/2, y, -z+3/4',[-1,0,0,0.5,0,1,0,0,0,0,-1,0.75]],['x-y,x,z+1/3',[1,-1,0,0,1,0,0,0,0,0,1,1/3]],['1/2+X, -Y, 0.25+z',[1,0,0,0.5,0,-1,0,0,0,0,1,0.25]]];
    row('symmetry','operator text parsed (4 forms)','by hand',ops.every(([t,m])=>{ const p=io.parseSymop(t); return p&&p.every((v,i)=>Math.abs(v-m[i])<1e-12); })&&io.parseSymop('x,y')===null&&io.parseSymop('x,y,q')===null,'x-y,x,z+1/3 etc.; bad text refused'); }

  /* ---- F2. edge cases of the front door ---- */
  { const pdb=read('peptide.pdb'), far=io.parse(pdb,{index:7}); row('edge','asking for model 8 of 2 gives a plain error','-',!!far.error&&/2 model/.test(far.error),far.error||'no error');
    const allAlt=io.parse(pdb,{altloc:'all'}), bAlt=io.parse(pdb,{altloc:'B'}), first=io.parse(pdb); row('edge','alternative positions: first (default), all, or a named one','13 atoms of residue 3 listed twice',allAlt.atoms.length===first.atoms.length+13&&bAlt.atoms.length===first.atoms.length&&bAlt.atoms.some(a=>a.alt==='B')&&!first.atoms.some(a=>a.alt==='B'),first.atoms.length+' / '+allAlt.atoms.length+' / '+bAlt.atoms.length+' atoms');
    const both=io.parseAll(pdb,{all:true}); row('edge','parseAll returns every model','2 models',both.length===2&&both[1].atoms.length===first.atoms.length&&Math.abs(both[1].atoms[0].x-both[0].atoms[0].x-1.5)<1e-9,both.length+' models');
    const v3='\n  x\n\n  0  0  0  0  0  0  0  0  0  0999 V3000\nM  V30 BEGIN CTAB\nM  V30 COUNTS 2 1 0 0 0\nM  V30 BEGIN ATOM\nM  V30 1 N 0 0 0 0 -\nM  V30 CHG=1\nM  V30 2 H 1.02 0 0 0\nM  V30 END ATOM\nM  V30 BEGIN BOND\nM  V30 1 1 1 2\nM  V30 END BOND\nM  V30 END CTAB\nM  END\n', m=io.parse(v3);
    row('edge','V3000 continuation line (ending in "-")','by hand',m.atoms.length===2&&m.atoms[0].charge===1&&m.bonds.length===1,'charge read from the continued line');
    const fr=io.parse('data_x\n_cell_length_a 4\n_cell_length_b 4\n_cell_length_c 4\nloop_\n_atom_site_label\n_atom_site_fract_x\n_atom_site_fract_y\n_atom_site_fract_z\nZn1 1/3 2/3 0\n'); row('edge','CIF with fractions written as 1/3 and angles left out (taken as 90)','by hand',fr.atoms.length===1&&Math.abs(fr.atoms[0].x-4/3)<1e-12&&fr.cell.alpha===90&&/90 degrees was assumed/.test(fr.warnings.join()),'x = '+fr.atoms[0].x.toFixed(4)+' A');
    const q=io.parse(read('x_quartz.cif'),{expand:false}); row('edge','CIF with expand:false keeps only the listed sites','2 sites',q.atoms.length===2,q.atoms.length+' atoms');
    const pc=io.parse(read('x_halite.cif')), w=io.writePDB(pc), w2=io.writePDB(first); row('edge','PDB export says P 1 for an expanded crystal, keeps the group for a deposited entry','CRYST1 record',/CRYST1.* P 1 /.test(w)&&/P 1 21 1/.test(w2)&&pc.atoms[0].charge===1,'expanded: P 1; peptide: P 1 21 1');
    let threw=''; try{ io.writeCIF(S.aspirin); }catch(e){ threw=e.message; } const boxed=io.parse(io.writeCIF(S.aspirin,{vacuum:5})); row('edge','CIF export of a molecule is refused unless a box is asked for','-',/no unit cell/.test(threw)&&boxed.atoms.length===21&&/not a measured unit cell/.test(io.writeCIF(S.aspirin,{vacuum:5})),'refused; with vacuum: boxed and labelled as not a measured cell');
    const names=[['a.xyz','xyz'],['b.PDB','pdb'],['c.ent','pdb'],['d.sdf','sdf'],['e.mol','mol'],['f.lmp','lammps'],['g.cube','cube']].every(([n,f])=>io.detectFormat('',n)===f); row('edge','file name alone decides when the content is empty','-',names,'7 extensions'); }


  /* ---- 9. files written by io.js, read by reference programs ---- */
  { let W=null; try{ W=L.loadJSON('tests','validation','ref','io-writers.json'); }catch(e){}
    const t=A.table('9. Files written by io.js, read back by reference programs',{reference:W?'tools/io-check-writers.py: '+L.versions(W,['ase','gemmi','biopython','rdkit','pyscf'])+'; verdicts recorded when the reference file was made':'MISSING'});
    if(!W) t.ok('reference file','tests/validation/ref/io-writers.json','missing','present',false);
    else{ // 1: io.js must still write exactly the bytes those programs read
      const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'at-io-')); const r=cp.spawnSync(process.execPath,[path.join(root,'tests','io-write-samples.js'),tmp],{encoding:'utf8'});
      if(r.status!==0) t.ok('sample files','tests/io-write-samples.js ran','stopped: '+String(r.stderr).slice(0,200),'writes '+Object.keys(W.files).length+' files',false);
      else{ const changed=[]; for(const f of Object.keys(W.files)){ let h=''; try{ h=crypto.createHash('sha256').update(fs.readFileSync(path.join(tmp,f))).digest('hex'); }catch(e){} if(h!==W.files[f]) changed.push(f); }
        t.ok(Object.keys(W.files).length+' sample files: every kind of export','io.js writes today exactly the bytes the reference programs read (SHA-256 of each file)',changed.length?'changed: '+changed.join(', '):'identical','identical',!changed.length,changed.length?String(changed.length):'0','0 files differ'); }
      try{ fs.rmSync(tmp,{recursive:true,force:true}); }catch(e){}
      // 2: what those programs found
      for(const c of W.checks) t.ok(c.name,c.detail,c.result==='pass'?'as expected':'differs',c.by,c.result==='pass');
      t.note('The first row ties the recorded verdicts to today\'s code: if io.js wrote a single different byte the row fails and the reference must be regenerated with Python (python3 tools/validation-references.py io-writers). The Molden and cube files made from PySCF calculations with d and f functions cannot be rewritten without Python and are covered by the recorded verdicts only.'); } }
};
