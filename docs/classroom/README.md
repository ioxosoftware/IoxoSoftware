# Atom Terminal in the classroom

Ten lessons of 40 to 50 minutes built on Atom Terminal, for ages roughly 14 to 19 and first-year university. Each lesson has a page for the teacher (objectives, prior knowledge, activity, questions, answer key, misconceptions, extensions) and a one-page worksheet for the student.

Everything here was written while driving the page itself, so the control names are the ones on screen and the numbers quoted are the ones the page showed (December 2026 build, default settings). Where a number comes from a running simulation it changes from run to run, and the lesson says so.

## Start here

1. Open `index.html` (double-click it; no installation, no network, no account).
2. Press **Tours** in the mode row at the top left and scroll the left column down to **Classroom**.
3. Press a lesson. It loads the lesson's starting scene and shows the first instruction in the bar under the view. **Next** and **Back** step through the instructions; **End lesson** puts them away. Nothing plays by itself: students do the work with the ordinary controls, and loading other scenes during a lesson keeps the lesson open.
4. Hand out the worksheet for that lesson.

## Files

| File | What it is |
|---|---|
| [teacher-guide.md](teacher-guide.md) | What the tool is, what is solved, measured, taken from a published model or estimated, devices and projectors, offline use, limits, troubleshooting |
| [curriculum-map.md](curriculum-map.md) | Suggested alignment with NGSS, AP Chemistry, GCSE, A-level and IB Chemistry (written by the authors, not endorsed by those bodies) |
| `01` to `10` | The ten lessons (teacher pages, with answer keys) |
| [worksheets/](worksheets/) | The ten student worksheets as text (Markdown) |
| [print/](print/) | The same worksheets as self-contained pages to print: open one in a browser and print it, one sheet of A4 or Letter each |

**All of this is also inside the page.** A teacher who has only `index.html` needs no folder: while a lesson is open, the lesson bar under the view has **Worksheet** (the one-page student sheet) and **Teacher notes** (the lesson's teacher page with its answer key), and **Teacher guide** is under the lesson list in Tours › Classroom. Each opens in a new browser tab with a Print button. `build.py` copies these files into the page, so the page and this folder always say the same.

## The lessons

| No. | Lesson | Ages | Minutes | Starts in | Teacher page | Worksheet |
|---|---|---|---|---|---|---|
| 1 | Atoms and orbitals | 14 to 19 | 40 | Atom: hydrogen | [01](01-atomic-structure-and-orbitals.md) | [print](print/01-atomic-structure-and-orbitals.html) |
| 2 | Periodic trends | 14 to 19 | 45 | Atom: lithium, Periodic trend chart | [02](02-periodic-trends.md) | [print](print/02-periodic-trends.html) |
| 3 | Ions and the salt crystal | 14 to 19 | 45 | Atom: Na · Na⁺ | [03](03-ions-and-ionic-bonding.md) | [print](print/03-ions-and-ionic-bonding.html) |
| 4 | The covalent bond | 16 to 19, university | 45 | Molecule: H₂ | [04](04-covalent-bonding-and-molecular-orbitals.md) | [print](print/04-covalent-bonding-and-molecular-orbitals.html) |
| 5 | Shape and polarity | 14 to 19 | 45 | Molecule: H₂O | [05](05-molecular-shape-and-polarity.md) | [print](print/05-molecular-shape-and-polarity.html) |
| 6 | Vibrations and infrared | 16 to 19, university | 50 | Molecule: CO₂, Infrared spectrum chart | [06](06-vibrations-and-infrared-spectra.md) | [print](print/06-vibrations-and-infrared-spectra.html) |
| 7 | States of matter | 14 to 19 | 45 | Sandbox: Argon | [07](07-states-of-matter-and-temperature.md) | [print](print/07-states-of-matter-and-temperature.html) |
| 8 | Hydrogen burns | 14 to 19 | 45 | Sandbox: H₂ + O₂ | [08](08-reaction-and-energy-hydrogen-burning.md) | [print](print/08-reaction-and-energy-hydrogen-burning.html) |
| 9 | Molecules of life | 14 to 19 | 40 | Life: alanine | [09](09-structure-of-biological-molecules.md) | [print](print/09-structure-of-biological-molecules.html) |
| 10 | What if the constants were different? | 16 to 19, university | 45 | Atom: hydrogen, Standard Model open | [10](10-what-if-the-constants-were-different.md) | [print](print/10-what-if-the-constants-were-different.html) |

The lessons stand alone and can be taught in any order. A natural sequence for a chemistry course is 1, 2, 3, 4, 5, 6, 7, 8, then 9 and 10 as enrichment.

## Conventions used in the lessons

- **Bold** words are controls or labels exactly as they appear on the page.
- "Solved", "measured", "published model" and "estimated" are used as the page uses them; the teacher guide explains each.
- "Recorded value" in an answer key means the number the authors read from the page. Every answer key was recorded with the methods the page opens with (atoms: spin-polarised and scalar-relativistic; molecules: Hartree–Fock with STO-3G). Pressing a lesson under Tours › Classroom sets **Method** back to these and says so, whatever was chosen before. If your students read something different by more than the last digit later in a lesson, check that Method still shows these choices (a lesson's last step may ask them to change it), or press the lesson again.
- The printable worksheets are made from the Markdown ones by `tools/classroom-print.py`.
