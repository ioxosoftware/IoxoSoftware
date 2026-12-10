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
# the typefaces, inlined as data so the page never asks the network for them (IBM Plex, SIL Open Font License 1.1: see src/fonts/)
import base64
def font_css():
    out=[]
    for fam,stem in [("IBM Plex Mono","ibm-plex-mono"),("IBM Plex Sans Condensed","ibm-plex-sans-condensed")]:
        for w in (400,500,600):
            b=(r/"src/fonts"/f"{stem}-latin-{w}-normal.woff2").read_bytes()
            out.append("@font-face{font-family:\""+fam+"\";font-style:normal;font-weight:"+str(w)+";font-display:swap;src:url(data:font/woff2;base64,"+base64.b64encode(b).decode()+") format(\"woff2\")}")
    return "\n".join(out)
assert "/*__FONTS__*/" in s; s=s.replace("/*__FONTS__*/",font_css())
assert "/*__DATA__*/" in s and "/*__SOLVER__*/" in s and "/*__IO__*/" in s and "/*__IOUI__*/" in s and "/*__QMUI__*/" in s
# The classroom documents travel inside the page too, so a teacher who has only index.html can open and print them:
# the ten worksheets (docs/classroom/print/*.html, made by tools/classroom-print.py), each lesson's teacher notes with its answer key,
# and the teacher guide (docs/classroom/*.md, turned into plain HTML here; only the Markdown these files use is understood).
import html as _html, json as _json, re as _re
def md_inline(t):
    t=_html.escape(t,quote=False)
    t=_re.sub(r"\[([^\]]+)\]\(([^)]+)\)",lambda m:m.group(1) if _re.match(r"^[\w./-]+$",m.group(1)) else m.group(1),t)      # links to other files become their text: the page carries the files itself
    t=_re.sub(r"`([^`]+)`",r"<code>\1</code>",t); t=_re.sub(r"\*\*(.+?)\*\*",r"<b>\1</b>",t)
    return _re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])",r"<i>\1</i>",t)
def md_html(md):
    out=[]; L=md.split("\n"); i=0
    cells=lambda ln:[c.strip() for c in ln.strip().strip("|").split("|")]
    while i<len(L):
        ln=L[i]
        if not ln.strip(): i+=1; continue
        m=_re.match(r"^(#{1,4}) (.*)$",ln)
        if m: out.append("<h%d>%s</h%d>"%(len(m.group(1)),md_inline(m.group(2).strip()),len(m.group(1)))); i+=1; continue
        if ln.lstrip().startswith("|"):
            rows=[]
            while i<len(L) and L[i].lstrip().startswith("|"): rows.append(cells(L[i])); i+=1
            body=rows[2:] if len(rows)>1 and set("".join(rows[1]))<=set("-: ") else rows[1:]
            out.append("<table><thead><tr>%s</tr></thead><tbody>%s</tbody></table>"%("".join("<th>%s</th>"%md_inline(c) for c in rows[0]),"".join("<tr>%s</tr>"%"".join("<td>%s</td>"%md_inline(c) for c in r_) for r_ in body))); continue
        m=_re.match(r"^(\s*)(-|\d+\.) (.*)$",ln)
        if m:
            tag="ul" if m.group(2)=="-" else "ol"; items=[]
            while i<len(L):
                m2=_re.match(r"^\s*(-|\d+\.) (.*)$",L[i])
                if m2: items.append(m2.group(2)); i+=1
                elif L[i].strip() and L[i].startswith("  ") and items: items[-1]+=" "+L[i].strip(); i+=1
                else: break
            out.append("<%s>%s</%s>"%(tag,"".join("<li>%s</li>"%md_inline(x) for x in items),tag)); continue
        para=[]
        while i<len(L) and L[i].strip() and not _re.match(r"^(#{1,4} |\s*(-|\d+\.) )",L[i]) and not L[i].lstrip().startswith("|"): para.append(L[i].strip()); i+=1
        out.append("<p>%s</p>"%md_inline(" ".join(para)))
    return "\n".join(out)
def cls_docs():
    d=r/"docs/classroom"; out={"ws":{},"notes":{},"guide":md_html((d/"teacher-guide.md").read_text())}
    for f in sorted((d/"print").glob("*.html")): out["ws"][f.stem]=f.read_text()
    for f in sorted(d.glob("[0-9][0-9]-*.md")): out["notes"][f.stem]=md_html(f.read_text())
    assert len(out["ws"])==10 and len(out["notes"])==10
    return _json.dumps(out,ensure_ascii=False,separators=(",",":")).replace("</","<\\/")
assert "/*__CLSDOCS__*/" in s; s=s.replace("/*__CLSDOCS__*/","const CLS_DOCS="+cls_docs()+";")
cls=(r/"src/classroom.js").read_text()                                                           # the Classroom lessons: their starting scenes and step-by-step instructions (page code; the full lessons are in docs/classroom)
assert "/*__CLASSROOM__*/" in s and "</script>" not in cls
assert "/*__FF__*/" in s and "/*__MD__*/" in s and "/*__MDUI__*/" in s
assert "</script>" not in io and "</script>" not in ioui and "</script>" not in qmui and "</script>" not in ff and "</script>" not in md and "</script>" not in mdui
s=s.replace("/*__DATA__*/",dat).replace("/*__SOLVER__*/",sol).replace("/*__MOL__*/",mol).replace("/*__GK__*/",gk).replace("/*__BIO__*/",bio).replace("/*__GEOM__*/",geo).replace("/*__IO__*/",io).replace("/*__FF__*/",ff).replace("/*__MD__*/",md).replace("/*__MDUI__*/",mdui).replace("/*__QMUI__*/",qmui).replace("/*__IOUI__*/",ioui).replace("/*__CLASSROOM__*/",cls)
(r/"index.html").write_text(s)
print(len(s),"bytes")
# one self-contained page: nothing in it may be loaded from elsewhere
import re
ext=re.findall(r'<(?:link|script|img|iframe|source|video|audio)\b[^>]*\b(?:href|src)\s*=\s*["\']?(?:https?:)?//[^"\' >]+',s)+re.findall(r'@import\s+[^;]+;|url\(\s*["\']?(?:https?:)?//[^)]+\)',s)
if ext: raise SystemExit("the page would load from the network:\n"+"\n".join(ext[:10]))
import subprocess,tempfile,os
js=s[s.index("<script>")+8:s.rindex("</script>")]
f=tempfile.NamedTemporaryFile("w",suffix=".js",delete=False); f.write(js); f.close()
r=subprocess.run(["node","--check",f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: raise SystemExit("page script does not parse:\n"+r.stderr[:600])
print("script parses")
