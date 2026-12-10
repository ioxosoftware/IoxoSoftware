// Helper for tools/io-check-writers.py: writes one file of every export kind into the folder given as the first argument.
// Usage: node tests/io-write-samples.js <outdir> [basis.json from PySCF]
const fs=require('fs'), path=require('path'), root=path.join(__dirname,'..'), FIX=path.join(__dirname,'io-fixtures');
const io=require(path.join(root,'io.js'))(), M=require(path.join(root,'mol.js'))(), out=process.argv[2], put=(f,t)=>fs.writeFileSync(path.join(out,f),t), read=f=>fs.readFileSync(path.join(FIX,f),'utf8');
const asp=io.parse(read('aspirin_v2000.mol')), zw=io.parse(read('glycine_zwitterion_v2000.mol')), big=io.parse(read('alkane_1022_v3000.mol')), pep=io.parse(read('peptide.pdb')), quartz=io.parse(read('x_quartz.cif')), tri=io.parse(read('triclinic_charges.extxyz')), cu=io.parse(read('cu.extxyz')), spinel=io.parse(read('x_spinel.cif'),{supercell:2});
put('aspirin.xyz',io.writeXYZ(asp)); put('tri.extxyz',io.writeXYZ(tri)); put('peptide.pdb',io.writePDB(pep)); put('aspirin.pdb',io.writePDB(asp));
put('zwit_v2000.mol',io.writeMOL(zw)); put('zwit_v3000.mol',io.writeMOL(zw,{v3000:true})); put('big_v3000.mol',io.writeMOL(big)); put('two.sdf',io.writeSDF([asp,zw],{props:{source:'Atom Terminal test'}}));
put('quartz.cif',io.writeCIF(quartz)); put('tri.cif',io.writeCIF(tri)); put('spinel222.cif',io.writeCIF(spinel)); put('cu.lmp',io.writeLAMMPS(cu)); put('tri.lmp',io.writeLAMMPS(tri)); put('aspirin_box.lmp',io.writeLAMMPS(asp));
const A=1/io.BOHR, atoms=[{Z:8,x:0,y:0.2217*A,z:0},{Z:1,x:0.7568*A,y:-0.3643*A,z:0},{Z:1,x:-0.7568*A,y:-0.3643*A,z:0}], R=M.scf(atoms);
const g=io.makeGrid(atoms,{margin:3,step:0.25}), rho=io.sampleOrbitals(R.B,R.C,{nocc:R.nocc},g), homo=io.sampleOrbitals(R.B,R.C,{orbital:R.nocc-1},g);
put('h2o_density.cube',io.writeCube({atoms,origin:g.origin,n:g.n,axes:g.axes,data:rho,title:'H2O electron density',comment:'RHF/STO-3G, Atom Terminal'}));
put('h2o_homo.cube',io.writeCube({atoms,origin:g.origin,n:g.n,axes:g.axes,data:homo,title:'H2O HOMO',comment:'RHF/STO-3G, Atom Terminal',orbital:R.nocc}));
put('h2o.molden',io.writeMolden({atoms,basis:R.B,C:R.C,eps:Array.from(R.eps),nocc:R.nocc,title:'H2O RHF/STO-3G'}));
const meta={h2o:{atoms,Etot:R.Etot,eps:Array.from(R.eps),nocc:R.nocc,n:R.n}};
if(process.argv[3]){ const J=JSON.parse(fs.readFileSync(process.argv[3],'utf8')); for(const k in J){ const c=J[k]; put(k+'.molden',io.writeMolden({atoms:c.atoms,basis:c.basis,C:c.C,eps:c.eps,nocc:c.nocc,title:k}));
    const gg=io.makeGrid(c.atoms,{margin:3,step:0.3}); put(k+'_density.cube',io.writeCube({atoms:c.atoms,origin:gg.origin,n:gg.n,axes:gg.axes,data:io.sampleOrbitals(c.basis,c.C,{nocc:c.nocc},gg),title:k})); } }
// large structures whose atoms bring no names of their own: the PDB writer must still give every atom a name of its own within its residue
{ const BIO=new Function(fs.readFileSync(path.join(root,'src','bio.js'),'utf8')+';return BIO;')(), H=BIO.hemoglobin, hb={title:'Haemoglobin (built-in structure, atoms without names)',format:'scene',atoms:H.z.map((Z,i)=>({Z,x:H.p[i*3]/100,y:H.p[i*3+1]/100,z:H.p[i*3+2]/100})),warnings:[],meta:{}};
  put('hemoglobin_builtin.pdb',io.writePDB(hb));
  const cuB={title:'Copper block, 12 cells per side',format:'scene',atoms:[],warnings:[],meta:{}}, a=3.615; for(let i=0;i<12;i++) for(let j=0;j<12;j++) for(let k=0;k<12;k++) for(const b of [[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]]) cuB.atoms.push({Z:29,x:(i+b[0])*a,y:(j+b[1])*a,z:(k+b[2])*a});
  put('cu_block.pdb',io.writePDB(cuB)); }
const table={columns:['time (fs)','energy, total (Ha)','note'],rows:[[0,-74.9659,'start'],[0.5,-74.9661,'a "quoted" note'],[1,null,'multi\nline']]};
put('chart.csv',io.writeCSV(table,{comments:['Atom Terminal test','solved: RHF/STO-3G']})); put('chart_plain.csv',io.writeCSV(table));
put('scene.json',io.writeScene({structure:pep,provenance:{appVersion:'test',date:'2026-12-10',method:'Measured structure',basis:'',sources:['test peptide']},scene:{mode:'life'}}));
put('meta.json',JSON.stringify(meta));
