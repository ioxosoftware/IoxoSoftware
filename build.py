import pathlib
r=pathlib.Path(__file__).parent
s=(r/"src/page.html").read_text()
sol=(r/"solver.js").read_text().replace('if(typeof module!=="undefined") module.exports=atomSolver;','')
dat=(r/"src/data.js").read_text()
bio=(r/"src/bio.js").read_text()
gk=(r/"gk.js").read_text().replace('if(typeof module!=="undefined") module.exports=pairEngine;','')
geo=(r/"geom.js").read_text().replace('if(typeof module!=="undefined") module.exports=geomLib;','')
mol=(r/"mol.js").read_text().replace('if(typeof module!=="undefined") module.exports=molEngine;','')
assert "/*__DATA__*/" in s and "/*__SOLVER__*/" in s
s=s.replace("/*__DATA__*/",dat).replace("/*__SOLVER__*/",sol).replace("/*__MOL__*/",mol).replace("/*__GK__*/",gk).replace("/*__BIO__*/",bio).replace("/*__GEOM__*/",geo)
(r/"index.html").write_text(s)
print(len(s),"bytes")
import subprocess,tempfile,os
js=s[s.index("<script>")+8:s.rindex("</script>")]
f=tempfile.NamedTemporaryFile("w",suffix=".js",delete=False); f.write(js); f.close()
r=subprocess.run(["node","--check",f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: raise SystemExit("page script does not parse:\n"+r.stderr[:600])
print("script parses")
