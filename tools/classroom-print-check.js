// Prints every worksheet in docs/classroom/print to PDF on A4 and on US Letter and reports the number of pages (each must be 1).
// Needs Playwright with Chromium. Run with: node tools/classroom-print-check.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const dir = path.join(__dirname, '..', 'docs', 'classroom', 'print'), b = await chromium.launch(), p = await b.newPage(); let bad = 0;
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.html')).sort()) {
    await p.goto('file://' + path.join(dir, f)); const n = [];
    for (const format of ['A4', 'Letter']) { const pdf = await p.pdf({ format, preferCSSPageSize: false, printBackground: true }); n.push((pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length); }
    if (n[0] !== 1 || n[1] !== 1) bad++; console.log(f, 'A4 pages:', n[0], 'Letter pages:', n[1]);
  }
  console.log(bad ? 'FAILED: ' + bad + ' worksheet(s) do not fit one page' : 'all worksheets fit one page'); await b.close(); process.exit(bad ? 1 : 0);
})();
