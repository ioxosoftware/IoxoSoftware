// Fingerprint of the original molecule engine (mol.js at git commit 40e47ba, before the general engine was added).
// Run: node tools/molchem-baseline.js   -> writes tests/molchem-baseline.json
const {execSync}=require('child_process'), fs=require('fs'), path=require('path'), os=require('os');
const src=execSync('git show 40e47ba:mol.js',{cwd:path.join(__dirname,'..'),maxBuffer:1e8}).toString(), tmp=path.join(os.tmpdir(),'mol-40e47ba-'+process.pid+'.js');
fs.writeFileSync(tmp,src); const M=require(tmp)(); fs.unlinkSync(tmp);
const A=1/0.529177, at=(l)=>l.map(a=>({Z:a[0],x:a[1]*A,y:a[2]*A,z:a[3]*A}));
const mols={H2:at([[1,0.37,0,0],[1,-0.37,0,0]]),H2O:at([[8,0,0.293,0],[1,0.7568,-0.293,0],[1,-0.7568,-0.293,0]]),NH3:at([[7,0,0,0.1173],[1,0,0.9377,-0.2737],[1,0.8121,-0.4689,-0.2737],[1,-0.8121,-0.4689,-0.2737]]),
  CH4:at([[6,0,0,0],[1,0.629,0.629,0.629],[1,-0.629,-0.629,0.629],[1,-0.629,0.629,-0.629],[1,0.629,-0.629,-0.629]]),HF:at([[1,0,0,0],[9,0,0,0.917]]),N2:at([[7,0,0,0],[7,0,0,1.098]]),
  C2H4:at([[6,0,0,0.6695],[6,0,0,-0.6695],[1,0,0.9289,1.2321],[1,0,-0.9289,1.2321],[1,0,0.9289,-1.2321],[1,0,-0.9289,-1.2321]]),LiH:at([[3,0,0,0],[1,0,0,1.596]])};
const cases=Object.keys(mols).map(name=>{ const R=M.scf(mols[name]); return {name,atoms:mols[name],Etot:R.Etot,dipole:R.dipole,eps:Array.from(R.eps),charges:R.charges,iters:R.iters}; });
fs.writeFileSync(path.join(__dirname,'..','tests','molchem-baseline.json'),JSON.stringify({generator:'tools/molchem-baseline.js',commit:'40e47ba',cases}));
console.log('wrote',cases.length,'molecules');
