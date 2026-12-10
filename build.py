import pathlib
r=pathlib.Path(__file__).parent
s=(r/"src/page.html").read_text()
sol=(r/"solver.js").read_text().replace('if(typeof module!=="undefined") module.exports=atomSolver;','')
dat=(r/"src/data.js").read_text()
bio=(r/"src/bio.js").read_text()
gk=(r/"gk.js").read_text().replace('if(typeof module!=="undefined") module.exports=pairEngine;','')
geo=(r/"geom.js").read_text().replace('if(typeof module!=="undefined") module.exports=geomLib;','')
mol=(r/"mol.js").read_text().replace('if(typeof module!=="undefined") module.exports=molEngine;','')
io=(r/"io.js").read_text().replace('if(typeof module!=="undefined") module.exports=ioLib;','')   # reading and writing structure files
ff=(r/"ff.js").read_text().replace('if(typeof module!=="undefined") module.exports=ffLib;','')       # published force fields (parameters from files shipped with LAMMPS and moltemplate)
md=(r/"md.js").read_text().replace('if(typeof module!=="undefined") module.exports=mdEngine;','')    # the molecular dynamics core; the page also starts it in a Web Worker from its own source text
mdui=(r/"src/mdui.js").read_text()                                                               # Forces from, and the worker that runs large scenes (page code)
qmui=(r/"src/qmui.js").read_text()                                                               # the Method controls: atom treatment, molecule method and basis, optimisation, vibrations (page code)
ioui=(r/"src/ioui.js").read_text()                                                               # the Import and Export controls (page code, inlined inside the page script)
assert "/*__DATA__*/" in s and "/*__SOLVER__*/" in s and "/*__IO__*/" in s and "/*__IOUI__*/" in s and "/*__QMUI__*/" in s
cls=(r/"src/classroom.js").read_text()                                                           # the Classroom lessons: their starting scenes and step-by-step instructions (page code; the full lessons are in docs/classroom)
assert "/*__CLASSROOM__*/" in s and "</script>" not in cls
assert "/*__FF__*/" in s and "/*__MD__*/" in s and "/*__MDUI__*/" in s
assert "</script>" not in io and "</script>" not in ioui and "</script>" not in qmui and "</script>" not in ff and "</script>" not in md and "</script>" not in mdui
s=s.replace("/*__DATA__*/",dat).replace("/*__SOLVER__*/",sol).replace("/*__MOL__*/",mol).replace("/*__GK__*/",gk).replace("/*__BIO__*/",bio).replace("/*__GEOM__*/",geo).replace("/*__IO__*/",io).replace("/*__FF__*/",ff).replace("/*__MD__*/",md).replace("/*__MDUI__*/",mdui).replace("/*__QMUI__*/",qmui).replace("/*__IOUI__*/",ioui).replace("/*__CLASSROOM__*/",cls)
(r/"index.html").write_text(s)
print(len(s),"bytes")
import subprocess,tempfile,os
js=s[s.index("<script>")+8:s.rindex("</script>")]
f=tempfile.NamedTemporaryFile("w",suffix=".js",delete=False); f.write(js); f.close()
r=subprocess.run(["node","--check",f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: raise SystemExit("page script does not parse:\n"+r.stderr[:600])
print("script parses")
