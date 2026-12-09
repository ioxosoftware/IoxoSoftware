import pathlib
r=pathlib.Path(__file__).parent
s=(r/"src/page.html").read_text()
sol=(r/"solver.js").read_text().replace('if(typeof module!=="undefined") module.exports=atomSolver;','')
dat=(r/"src/data.js").read_text()
gk=(r/"gk.js").read_text().replace('if(typeof module!=="undefined") module.exports=pairEngine;','')
mol=(r/"mol.js").read_text().replace('if(typeof module!=="undefined") module.exports=molEngine;','')
assert "/*__DATA__*/" in s and "/*__SOLVER__*/" in s
s=s.replace("/*__DATA__*/",dat).replace("/*__SOLVER__*/",sol).replace("/*__MOL__*/",mol).replace("/*__GK__*/",gk)
(r/"index.html").write_text(s)
print(len(s),"bytes")
