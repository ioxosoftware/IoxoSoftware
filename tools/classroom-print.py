#!/usr/bin/env python3
"""Make the printable student worksheets: docs/classroom/worksheets/*.md -> docs/classroom/print/*.html

Each output is one self-contained page (inline CSS, no fonts, no scripts, no network) laid out to print on a single sheet
of A4 or US Letter. Only the small Markdown subset the worksheets use is understood: one '# ' heading, paragraphs,
**bold**, *italic*, pipe tables, and <br> / &nbsp; passed through. Run from anywhere:  python3 tools/classroom-print.py
tools/classroom-print-check.js then prints each page to PDF with Playwright and reports the page count.
"""
import html, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "docs/classroom/worksheets", ROOT / "docs/classroom/print"

CSS = """
@page{margin:11mm 12mm}
*{box-sizing:border-box}
html{font:10.5pt/1.45 Georgia,'Times New Roman',serif;color:#000;background:#fff}
body{max-width:186mm;margin:0 auto;padding:6mm 0}
h1{font:600 15pt/1.2 Helvetica,Arial,sans-serif;margin:0 0 2mm;border-bottom:1.5pt solid #000;padding-bottom:1.5mm}
p{margin:0 0 2.9mm;overflow-wrap:anywhere}
p.name{font:9pt Helvetica,Arial,sans-serif;margin-bottom:2.5mm}
table{border-collapse:collapse;width:100%;margin:0 0 3mm;table-layout:auto}
th,td{border:.6pt solid #000;padding:.9mm 1.4mm;text-align:left;vertical-align:top;height:8.6mm;font-size:9.6pt}
th{font:600 8.6pt Helvetica,Arial,sans-serif;background:#eee;height:auto}
td:first-child{font-weight:600;white-space:nowrap}
footer{font:7.5pt Helvetica,Arial,sans-serif;color:#444;margin-top:2mm;border-top:.6pt solid #999;padding-top:1mm}
@media screen{body{padding:10mm 6mm}}
@media print{th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
"""

def inline(t):
    t = t.replace("\\*", "\x00")
    keep = []
    def stash(m): keep.append(m.group(0)); return "\x01%d\x01" % (len(keep) - 1)
    t = re.sub(r"<br>|&nbsp;", stash, t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", t)
    t = re.sub(r"\x01(\d+)\x01", lambda m: keep[int(m.group(1))], t)
    return t.replace("\x00", "*")

def cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]

def convert(md, title):
    out, lines, i = [], md.split("\n"), 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip(): i += 1; continue
        if ln.startswith("# "):
            out.append("<h1>%s</h1>" % inline(ln[2:].strip())); i += 1; continue
        if ln.lstrip().startswith("|"):
            rows = []
            while i < len(lines) and lines[i].lstrip().startswith("|"): rows.append(cells(lines[i])); i += 1
            head, body = rows[0], rows[2:] if len(rows) > 1 and set("".join(rows[1])) <= set("-: ") else rows[1:]
            out.append("<table><thead><tr>%s</tr></thead><tbody>%s</tbody></table>" % (
                "".join("<th>%s</th>" % inline(c) for c in head),
                "".join("<tr>%s</tr>" % "".join("<td>%s</td>" % inline(c) for c in r) for r in body)))
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not lines[i].startswith("# ") and not lines[i].lstrip().startswith("|"):
            para.append(lines[i].strip()); i += 1
        text = " ".join(para)
        out.append('<p%s>%s</p>' % (' class="name"' if text.startswith("Name:") else "", inline(text)))
    return ("<!DOCTYPE html>\n<html lang=\"en-GB\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
            "<title>%s</title><style>%s</style></head><body>\n%s\n<footer>Atom Terminal classroom material · print on one sheet (A4 or Letter) · "
            "numbers on the page are labelled solved, measured, published model or estimated</footer>\n</body></html>\n") % (html.escape(title), CSS, "\n".join(out))

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in sorted(SRC.glob("*.md")):
        md = f.read_text(encoding="utf-8")
        title = next((l[2:].strip() for l in md.split("\n") if l.startswith("# ")), f.stem)
        (OUT / (f.stem + ".html")).write_text(convert(md, title), encoding="utf-8")
        print("wrote", (OUT / (f.stem + ".html")).relative_to(ROOT))

if __name__ == "__main__":
    main()
