# Atom Terminal

A laboratory for matter, from one nucleus to a whole virus. It runs entirely in the browser and is laid out like a trading terminal.

Open `index.html` in a browser. There is nothing to install and no server.

A showcase video of the main view (3 min 41 s) is in `demo/atom-terminal-showcase.mp4`. It was recorded before the accuracy revision of December 2026; some names and numbers on screen have changed since.

## The six modes

The mode row at the top of the page chooses what the left column lists. Loading a scene also sets the top tiles, the charts and the open settings to suit that kind of scene.

| Mode | What it holds |
|---|---|
| Tours | 17 guided simulations with captions. Each one loads scenes and works the same controls you can use yourself. A tour whose atoms move runs on simulated time: its temperature ramps and captions follow the simulation's clock, so what a caption says has happened in the simulation, on a fast or a slow computer, and its outcome captions carry a live reading (temperature, neighbours, the tally). Below them, Classroom lists ten lessons. |
| Atom | Any of the 118 elements or its ions, alone or in a row of atoms to compare radii (a ring on each atom marks its outer-orbital peak, the number on the Radius tile). Orbitals, energies and radii are solved, spin-polarised and scalar-relativistic by default (two switches under Method). The zoom goes about 30,000-fold down to the nucleus, drawn as a model charge density sized by its measured charge radius where one exists. |
| Molecule | 43 molecules: 29 at measured geometries (buckminsterfullerene built from its two measured bond lengths) and 14 at computed geometries, each labelled with its method: the 12 second-row molecules and radicals, hydrogen peroxide and naphthalene. 41 of them are solved as a whole with molecular orbitals, partial charges and dipoles; Method chooses Hartree-Fock, LDA, PBE, B3LYP or MP2 and one of five basis sets, optimises the geometry and finds the vibrations, the infrared spectrum and the thermochemistry. Buckminsterfullerene and uranium hexafluoride are drawn as separate atoms; under Run the status line gives the bond length now beside the loaded one (uranium hexafluoride on the estimated bond rules: U–F 1.996 Å loaded, about 2.3 Å while it runs). |
| Crystal | 13 lattices at measured lattice constants, from sodium chloride to graphene and a carbon nanotube. Press Run to heat or melt them; caesium chloride, calcium fluoride, zinc sulfide and strontium titanate are shown as measured structures only, because no force model in the page keeps them (the status line says so). Copper opens at 5 cells per side (666 atoms) and gold at 6 (1,099): on their embedded-atom forces a 3-cell cube of 172 atoms does not keep its shape at 300 K (checked in LAMMPS with the same potential files). |
| Sandbox | 14 boxes of atoms that condense, crystallise, melt and react. Forces come from a published model where one covers the atoms (noble gases, copper, carbon), otherwise from the atoms' own electron clouds with rules you can edit. A few hundred atoms to start with; up to 80,000 in a background worker. |
| Life | 40 measured structures from the Protein Data Bank: the 20 amino acids, the DNA and RNA nucleotides, ATP, haem, a DNA double helix, proteins from insulin to haemoglobin, and the protein shell of a virus with the ordered pieces of its RNA, 156,120 atoms as the crystal shows it. The Size tile is the largest distance between two atom centres. |

### Classroom

Under Tours, **Classroom** lists ten lessons of 40 to 50 minutes for ages roughly 14 to 19 and first-year university: atoms and orbitals, periodic trends, ions and the salt crystal, the covalent bond, shape and polarity, vibrations and infrared, states of matter, hydrogen burning, the molecules of life, and what would change if the constants were different. Pressing a lesson loads its starting scene and shows its instructions in the caption bar under the view, one step at a time with Back and Next. Nothing plays by itself: the learner works the ordinary controls, loading other scenes keeps the lesson open, and a tour played meanwhile hands the bar back when it is closed. The instructions are inside the page, so lessons work offline. Every lesson's answer key was recorded with the methods the page opens with, so pressing a lesson sets Method back to them (Undo brings the earlier choice back) and the message says so. While a lesson is open the bar has **Worksheet** and **Teacher notes**, which open the lesson's one-page student worksheet and its teacher page with the answer key in a new tab with a Print button; **Teacher guide** under the lesson list opens the guide the same way. These documents are carried inside the page (`build.py` copies them in), so a teacher who has only `index.html` has all of them. When a step names a section of the settings column, the page opens that section and outlines it for a moment.

The full material is in [`docs/classroom`](docs/classroom/README.md): a teacher guide (what is solved, measured, taken from a published model or estimated, and why that matters in class; devices and projectors; offline use; limits; troubleshooting), a page per lesson with objectives, activity, questions, answer key, misconceptions and extensions, a one-page printable worksheet per lesson, and a suggested mapping to NGSS, AP Chemistry, GCSE, A-level and IB Chemistry (written by the authors, not endorsed by those bodies). Every control name and number in it was taken from the running page. `node tests/page-classroom.js` checks in Chromium that every lesson loads its scene and steps through its instructions, and that the page carries every worksheet, the teacher notes and the guide (124 checks), and `node tests/page-fixes.js` that a lesson resets Method and that the worksheet, the teacher notes and the guide open from the page.

## The layout

| Area | What it holds |
|---|---|
| Top bar | The name Atom Terminal (click it to Start again: back to one iron atom), the mode row, the scene name with one line of detail, four tiles, and the Library, Settings, Save, Help, Import, Export and Focus view buttons. A dot marks the mode the scene on screen belongs to. The tiles follow a fixed set per kind of scene, and the line under a number says where it comes from: solved, measured, published model or estimated. Click or tap a tile, or press Enter on it, to open a note under the bar that says in plain words what the number means. |
| Left column | The scene list of the current mode, Your structures (Import a file, and the structures imported so far; in Atom mode it sits below the Element picker so that the whole periodic table fits a 1366 × 768 screen), the Element picker (a periodic table with heat maps and a box to find an element by name or symbol), and a table of the atoms in the scene with counts and charges, with Undo beside it |
| View (centre) | The electron cloud, the Spin switch and the zoom levels (Scene, Atom, Nucleus), pens to add, erase, collect, push, heat and cool (a row across the top of the view on a phone), and one line at the bottom that says what the dots are and how they are coloured |
| Playback bar (under the view) | Run, Reset, Kick, Spark, temperature and the Thermostat, with a status line on its own row. A tick on the temperature slider marks the measured melting point of a large crystal of the loaded kind ("bulk crystal melts … · measured"); the block on screen is a few hundred atoms on model forces, and a small cluster loosens from its surface below that value, as real nanoclusters do. The slider runs to 6,000 K. The bar is hidden where forces cannot run: a single atom and Life structures. For the four crystals no force model here keeps (CsCl, CaF₂, ZnS, SrTiO₃) Run is greyed and the status line says why. The tally of what exists sits at the bottom of the view. |
| Charts (under the view) | Radial distribution or molecular energy levels, periodic trends against measured data, energy trace, composition over time, and the infrared spectrum of a molecule once its vibrations are computed. Only the charts that apply to the scene are offered. The energy trace draws the last 900 samples; the Energy tile and the exported trace count from the run's first sample however long the run (from the moment Forces from was last changed, if it was). |
| Settings (right column) | Method (how the atoms or the molecule are solved; Optimise geometry and Vibrations; in Atom mode it is one line naming the treatment until it is clicked open, so the orbital book and the quantum-number sliders stay on a laptop screen), Orbital book and quantum numbers, Look, World and physics, Interaction rules, Standard Model constants, Save and share, How the model works |

In the view, drag to rotate, scroll or pinch to zoom, Shift + drag or right-drag to pan, and double-click (or press the lit zoom level again) to re-centre and straighten. A click on an atom selects and names it. The slow rotation (Spin) is on by default and is held, not switched off, where it would mislead: while a pen is selected, for a flat sheet, for a row of atoms side by side and while a molecule moves under quantum forces.

Pens act once per click and keep acting while held or dragged; the lit Add button and the ring name the element it drops. With a pen selected, right-drag or Alt + drag still rotates, and Esc puts the pen down. The Heat and Cool pens show the mean temperature of the atoms under the ring.

Pause (or Space) is a real pause for scenes on pair forces: Run carries on from the same positions, velocities, bonds, clock and energy trace. A molecule on quantum forces starts again from rest. A library molecule at its library shape is first moved to the resting shape of the method that moves it (the optimiser, in the background worker) and starts with Maxwell-Boltzmann velocities for the set temperature, since the library shape (measured or computed) is not the method's own minimum and starting there would pour the difference into heat; the status line gives both bond lengths (F₂ with Hartree-Fock/STO-3G: F–F 1.31 Å, measured 1.41 Å). While a header shows a moved molecule it reads "started at" with the starting bond length, and measured values are no longer put beside the solved ones. If the self-consistent field jumps to another solution between two steps (the energy changes by more than 0.05 eV beyond the work of the forces), the run stops and says so: nitric oxide with unrestricted Hartree-Fock/STO-3G does this. For a crystal that cannot form bonds, such as sodium chloride, the fourth tile reads Moved from lattice: the mean distance the atoms have moved from where they started, after taking away any drift or turn of the block as a whole, which stays small in a solid and keeps climbing once it melts.

A tour can be paused (Pause or Space holds the atoms, the captions and any temperature ramp together; a tour that waits for something, a solve to finish or a crystal to melt, holds its caption until it has happened), stepped through with Back and Next or the left and right arrow keys, or jumped by clicking its progress line. End tour (Esc) leaves the scene loaded and running. When a tour finishes its caption stays, with Play again and the next tour on offer; nothing starts by itself.

Focus view (the button or the F key) hides both columns and the chart and enlarges the text in the view for a projector; Esc leaves it. From Focus view, Library or Settings brings back that one column only.

Undo (the button under the scene table, or Ctrl + Z) takes back the last change: a loaded scene, a tour, an element change, a pen stroke, a rebuilt box or a Reset. The last eight changes are kept, and the message that reports a change carries its own Undo button.

The Element picker does one of three things. In Atom mode over a larger scene it shows the clicked element as one atom. With the Add pen selected it only chooses what the pen drops. Otherwise it changes the selected row of the scene table to that element.

Save and share keeps a setup (the scene, every setting, edited rules and changed constants) in three ways: under a name in the browser, where it survives a reload (up to eight); as a file, atom-terminal-setup.txt; or as a setup code to paste anywhere. A setup carries an imported structure along when it has 20,000 atoms or fewer.

### Import: your own structure

Import (top bar), Import a file (left column, Your structures), a file dropped anywhere on the page, or the text of a file pasted while no text box has the focus, all do the same thing. The Import section in the settings column also takes pasted text and shows what was read.

| Format | What is read |
|---|---|
| XYZ, extended XYZ | atoms, trajectory frames (Back and Next step through them), cell, per-atom charges |
| PDB, mmCIF | atoms with residues and chains, models, the cell, the biological assembly on request |
| CIF (crystals) | the cell, with the listed symmetry operators applied to fill it |
| MOL, SDF | V2000 and V3000, charges, bonds, several records |
| LAMMPS data | atomic, charge, molecular and full styles; if the file does not say which element a type is, the page asks |
| Gaussian cube | the atoms (the grid of values is not drawn) |
| Atom Terminal scene (JSON) | the scene with every setting, as Export wrote it |

A file may be gzipped. Reading is done by `io.js`; files above about 2 MB are read in a background worker. The limit is 500,000 atoms.

- **Where it goes.** A molecule small enough for the method and basis set chosen under Method (up to 128 basis functions, elements up to xenon with STO-3G) is solved as a whole, like the built-in ones. A file with a repeating cell becomes a crystal: the cell is outlined and repeated with Cells per side (up to 60,000 atoms). Proteins, nucleic acids and anything above 6,000 atoms are shown as a fixed structure with the large-structure renderer. Everything else is drawn as separate atoms. Show as, under Import, overrides the choice.
- **The label.** An imported scene says "imported · not verified" with the file name wherever a built-in scene says measured, and its tooltip adds: "Atom positions are as given in the file, moved as a whole so that their centre is the origin; Atom Terminal has not checked where they come from." (A crystal is not moved.) Exported files of a molecule or fixed structure therefore hold the centred positions, with every distance unchanged, and leave out the file's cell, which would no longer hold the atoms where it says.
- **What is refused.** A cell that encloses no volume, an atom more than 100,000 Å from the origin, and (in XYZ, MOL, SDF, LAMMPS and cube files) atoms lying on top of one another: each is refused in plain words and the scene on screen is left as it is. So is a damaged Atom Terminal scene file or setup code, which is checked in full before anything is touched.
- **Forces** are offered as for built-in scenes and refused with the reason otherwise: above the largest scene its forces can run (10,000 to 80,000 atoms, see Forces from), or when a carbon-based structure lists no hydrogen atoms.
- **What is changed on the way in**, each with a note under Import: formal charges that add up to zero are dropped for a molecule; partial charges are rounded to whole charges; ions outside −1 to +4 make every atom neutral; the first of several alternative positions is used; a CIF that names a space group without listing operators is not expanded.
- **By identifier.** Fetch downloads one entry from the Protein Data Bank (mmCIF) or PubChem (SDF with a 3D shape that PubChem computes). This is the only part of the page that uses the network: the typefaces (IBM Plex Mono and IBM Plex Sans Condensed, SIL Open Font License, in `src/fonts`) are carried inside the page, and `build.py` refuses to build a page that would load anything from elsewhere. Without a connection, or where the page is not allowed to use one, it says so and points to Choose a file.

### Export

Export (top bar) opens one section with everything that can be saved.

| What | Details |
|---|---|
| Picture | PNG of the view at screen size, 1920 px or 3840 px (4K) wide. Larger sizes are drawn again at that size. Optional caption strip (scene, method, source, scale bar) and optional light background for print: lightness inverted, hues kept. Atom labels are included where the view shows them. |
| Video | WebM from the browser's recorder (`MediaRecorder` on the canvas), with Record and Stop and a limit of 10, 30 or 60 s. The view at its on-screen size, with the atom labels and, when Caption strip is on, the same strip of scene, method, source and scale bar as a picture. Where the browser has no recorder the button says so. |
| Chart as CSV | The chart on screen: radial density, orbital energies, periodic trend, energy trace or tally. Lines starting with `#` give scene, method and source. |
| Scene as JSON | Atoms in ångströms, results on screen, a provenance block and a setup code. Importing the file restores the scene with its settings. |
| Structure file | XYZ (extended XYZ with the cell for an imported crystal), PDB, MOL, SDF, LAMMPS data, and CIF for an imported crystal (the file's own cell) or one cell of a built-in cubic lattice. Method and source are written into each file. An untouched imported structure keeps its residues, chains and bonds. Built-in structures carry no residue names: in a PDB file their atoms are written as residues named UNL, with a new residue number whenever the atom names of one element run out, so that every atom keeps a name of its own (Biopython reads all 4,556 atoms of the built-in haemoglobin back). |
| Solved molecule | Electron density or one orbital on a 0.2 bohr grid as a Gaussian cube file; atoms, basis set and all orbitals as a Molden file. Made in the molecule worker, with progress and Cancel. With MP2 these are the Hartree-Fock orbitals and density, and each file says so. |

A MOL file needs bonds. When the scene has none from a file, they are guessed by distance (closer than the sum of covalent radii, Cordero et al., Dalton Trans. 2008, 2832, plus 0.45 Å) and written as single bonds: a drawing rule, and the file and the page both say so.

Downloads can be blocked without the page being told, for example inside a sandboxed viewer. Every export therefore stays at hand under Export: Copy puts the text or picture on the clipboard, and the text, picture or video can be shown in the page and taken from there. When the page runs inside another page it shows the result straight away and says why.

Any underlined number can be typed over: slider readouts, atom counts, charges, electron counts, orbital fillings (including excited states), neutron counts, particle masses and the fine-structure constant. Click or tap it, or Tab to it and press Enter; Enter again keeps the new value and Esc leaves the old one.

Save and share also offers Save to file and Open file, and Help (or the ? key) brings back the first note and opens the in-page guide at its list of keys.

### Forces from: published models, the page's own forces, and large scenes

World and physics has a control named **Forces from**. It offers up to three kinds of force for the scene on screen, and each is labelled wherever it is used: in the control, in the note under it, in the status line under the view and in the settings summary.

| Choice | Label | What it is |
|---|---|---|
| Published model · *name* | published model | A force field from the literature, offered when it covers every atom in the scene. Parameters are read from files shipped with LAMMPS and moltemplate, never typed in, and each model is checked against LAMMPS. Not measured, and not solved from the electrons. |
| Electron clouds | solved here | Pair forces from the overlap of the two atoms' own solved electron clouds, by the published electron-gas model of R. G. Gordon and Y. S. Kim, J. Chem. Phys. 56, 3122 (1972). The model was made for closed-shell atoms and ions (noble gases, salts) and is approximate there too; it has no covalent or metallic bonding. The note under the control gives its measured limits for ions. |
| Electron clouds + bond rules | estimated | The same pair forces plus this page's own bond rules. Not a published reactive force field: it shows which bonds can form and roughly how much energy that releases; rates and products are not quantitative. |

A newly loaded scene starts on the best-founded choice available, and the status line says which is active.

| Scene | Starts on | Citation |
|---|---|---|
| Diamond, graphene, nanotube, carbon vapour, a buckyball as separate atoms | Tersoff carbon | J. Tersoff, Phys. Rev. B 39, 5566 (1989); erratum 41, 3248 (1990) |
| Silicon, Si block | Stillinger-Weber (Tersoff 1989 and 1988 also offered) | F. H. Stillinger and T. A. Weber, Phys. Rev. B 31, 5262 (1985) |
| Copper, gold, copper vapour, Cu block (also silver, nickel, palladium, platinum and their alloys) | embedded atom | S. M. Foiles, M. I. Baskes and M. S. Daw, Phys. Rev. B 33, 7983 (1986) |
| Iron | embedded atom | M. I. Mendelev and others, Philos. Mag. 83, 3977 (2003) |
| Aluminium, germanium (your own scenes) | embedded atom; Tersoff | K. W. Jacobsen, J. K. Norskov and M. J. Puska, Phys. Rev. B 35, 7423 (1987); J. Tersoff, Phys. Rev. B 39, 5566 (1989), read from the Ge entry of LAMMPS `SiCGe.tersoff` (not from `Ge.tersoff`, which is a 2017 re-fit for germanene) |
| Argon, noble mix, Argon × 40,000 | Lennard-Jones, OPLS-AA values | W. L. Jorgensen, D. S. Maxwell and J. Tirado-Rives, J. Am. Chem. Soc. 118, 11225 (1996), parameter file of July 2008 |
| Salt vapour, ion soup, NaCl | electron clouds (solved here); the OPLS-AA ion values are offered | same OPLS-AA file |
| Everything with hydrogen, nitrogen or oxygen, the five-metal alloy | the page's own forces; between closed molecules of H, C, N, O (and argon in Air), published Lennard-Jones values (OPLS-AA, COMPASS) | moltemplate 2.23.0 `oplsaa2008.lt`, `compass_published.lt` |
| CsCl, CaF2, ZnS, SrTiO3 | none: shown as measured structures, Run refused | no force model here keeps these lattices |

Things to know:

- **Salt is not on a published model by default.** The usual choice for alkali halides is the Tosi-Fumi table, but no package this project can reach ships it and nothing here is entered from memory. The published ion values that are available (OPLS-AA) were fitted for ions in water. `tools/sandbox-ion-check.js` settles the rock-salt crystal in the page at 0 K under both choices: the Na-Cl distance comes out at 2.848 A (343 ions) and 2.843 A (729 ions) with the page's own forces and 2.99 A with the OPLS-AA values, against the measured 2.820 A, that is 1.0% and 0.8% too wide against 6.0%. (Before the pair tables were corrected and every pair of ions was summed, the page's own forces gave 2.86 and 2.93 A.) LAMMPS gives the same 6.5% for the infinite OPLS-AA crystal. The OPLS-AA values stay on offer under Forces from, with this caveat in the note.
- **No published reactive force field.** ReaxFF was not ported. Reactions use the page's own estimated bond rules and say so.
- **Edited constants switch published models off**, because they describe the real world; the page's own forces follow the constants. A scene with a hand-edited electron configuration does the same.
- **Wrap-around walls** need a box at least 2.2 times as wide as the model's reach; in a smaller one the forces fall back to the electron clouds and the note says so.
- **Bond lines under Tersoff and Stillinger-Weber** join atoms closer than 1.18 times the sum of their covalent radii (Cordero 2008, from measured bond lengths). They are drawn and counted for the eye; the model has no bond list. Embedded-atom metals show none.
- **The Add pen** will not drop an atom closer to another than the distance at which the model's own two-atom energy has risen by 0.5 eV, so a dropped atom is not fired out. If atoms are forced together anyway (a box squeezed into a sphere, say), their speed is capped at 0.4 A a step while they separate, and the page says so.
- **An element the model does not cover**, added with the pen, moves the scene to the page's own forces, and the page says so.
- **Reactions** (the switch below Forces from) belongs to the page's own bond rules. Pressed under a published model, it switches to Electron clouds + bond rules.
- Changing Forces from keeps the atoms where they are and how fast they move. Undo brings the previous choice back, and a setup code carries the choice.

**Large scenes.** Every published model, and the page's own forces above 6,000 atoms, run in a Web Worker (`md.js`): cell and neighbour lists in typed arrays, velocity Verlet with the same thermostat, walls, 2D mode, held atom and pens as before. The page keeps drawing while the worker computes. One worker, one processor core; there is no WebGPU path (none could be tested here, so none is shipped). Where a browser gives the page no worker, the same engine runs on the page thread.

Largest scene offered for each source of force. The engine columns are from `tools/forcefield-bench.js` (md.js in a Chromium worker with frames posted, and single-core LAMMPS on the same 4-core 2.1 GHz machine as the yardstick). The last column is the pace the built page itself reached at or near the limit on that machine, where the view is drawn in software and competes with the worker for the processor; a computer with a graphics card will differ.

| Forces | Limit (atoms) | md.js at about 55,000 atoms (ms per step) | LAMMPS, one core | In the page here, at the limit (steps per second) |
|---|---|---|---|---|
| Lennard-Jones (noble gases) | 80,000 | 63 | 32 | 18 (argon gas, 80,000) |
| Tersoff | 60,000 | 82 (diamond) | 97 | 10 (diamond, 57,096); 27 (carbon vapour, 60,000) |
| Stillinger-Weber | 60,000 | 74 (silicon) | 55 | 13 (silicon, 57,096) |
| Embedded atom | 40,000 | 115 (copper) | 79 | 17 (copper, 34,461); 35 (copper vapour, 40,000); 26 (iron, 17,261) |
| OPLS-AA ions | 20,000 | 244 | not timed | 63 (salt vapour, 20,000) |
| Electron clouds, neutral atoms | 60,000 | 77 (Node) | - | 23 (argon gas, 60,000) |
| Electron clouds, ions | 10,000 | not timed | - | 11 (rock salt, 9,261); 6 (calcium fluoride, 9,262) |
| Electron clouds + bond rules | 20,000 | not timed | - | 18 to 27 (four gases at 30,000); 4 (five-metal alloy, 29,660) |

The limits are set so that a gas runs at well over 10 steps a second and the densest library crystal still moves at about 5. A scene's first frame arrived 1.0 to 1.4 seconds after it was asked for at these sizes (2.7 s for the alloy), which includes starting the worker.

The view and the status line's tooltip show the atom count and the steps per second actually reached, whichever engine runs. Above 6,000 atoms a scene is drawn with two to eight points per atom, each taken from that element's own solved cloud; when the atoms move, only their centres are sent to the graphics card again. An undo step copies every position up to 20,000 atoms; a larger scene is rebuilt from its recipe.

Three library scenes show the scale: **Argon × 40,000** (Sandboxes), and **Cu block** (17,969 atoms) and **Si block** (14,585 atoms) under Crystals. Cells per side goes to 20 and the Atoms slider to 80,000; Run is refused, with the reason and the limit, when the scene is larger than its forces can run.

### Keyboard, screen reader and touch

Everything can be reached without a mouse. Tab moves between controls; Enter or Space selects a row of the scene table or the orbital book, opens an underlined number and opens a tile's note. The periodic table is one tab stop: arrow keys move between elements, Home and End go to the ends of a row, Enter chooses. With the view focused, the arrow keys turn it, + and − zoom, 0 or Home straightens it and 1, 2, 3 choose Scene, Atom and Nucleus. Space runs and pauses, Esc ends a tour, puts a pen down or leaves Focus view, Ctrl + Z is Undo, F is Focus view and ? is Help.

Greyed buttons (Kick, Spark, the × of the last row) stay reachable and say what they need when pressed. Run state, tour captions and messages are announced to a screen reader, and the view carries a text description of the scene.

On a tablet or phone the page stacks: the scene list first, then the view, then the Element picker, the scene table and the settings. Choosing a scene brings the view on screen. On a touch screen the controls are at least 36 px tall, the periodic table slides sideways, and the pens sit in a row across the top of the view with their options one tap away.

## What is real here

Every number in the app is one of four things: solved, measured, taken from a published model, or estimated. The same breakdown is in the app under Settings, How the model works.

**Solved**

- Single atoms and ions: self-consistent Kohn-Sham on a 1,300-point radial grid, with two switches under Method that are both on when the page opens.
  - **Spin-polarised**: the local spin density approximation (Slater exchange, Vosko-Wilk-Nusair 1980 correlation) with Hund's-rule occupations, each subshell taken as round. The orbital book gives every energy for spin-up and spin-down electrons.
  - **Scalar-relativistic**: the radial equation of Koelling and Harmon (1977): mass increase and Darwin term, spin-orbit splitting averaged out, point nucleus.
  - With both off, the original solver runs and returns its original numbers. Its integrator is coarser than the newer one that the other treatments use and that is compared with PySCF and GPAW: the two differ by up to 0.02 hartree in the total energy of xenon and 0.001 hartree in an orbital energy (table 14 of the validation suite). One-electron atoms are solved exactly (the Dirac 1s energy with relativity on).
  - **Tail correction.** In every treatment the potential far from the atom is replaced by −(q+1)/r (R. Latter, Phys. Rev. 99, 510 (1955)). It lowers the orbital energies shown in the orbital book by about 1 to 5 eV compared with the plain functional (helium 1s: −20.7 against −15.5 eV; gold 6s: −7.5 against −6.3 eV). The ionisation energy on the tile is not an orbital energy: it is the difference between the total energies of the atom and its ion with the plain functional and no tail correction. The page says this under Method. The comparisons with PySCF and GPAW below are for the plain functional, which those codes share; the tail-corrected levels are checked against an independent SciPy solution in the same potentials.
  - Every atom number says which treatment produced it, and the measured value stays beside it. Relativity is set aside while the electromagnetic strength is changed, because the scaling rule below is exact only without it.
- Molecules: restricted Hartree-Fock in the STO-3G basis set by default (the original path, unchanged numbers). Method offers Hartree-Fock, the published density functionals LDA, PBE and B3LYP, and MP2, in the published basis sets STO-3G (hydrogen to xenon), 3-21G and 6-31G (to krypton), 6-31G* and def2-SVP (to argon), with McMurchie-Davidson integrals up to d functions, up to 128 basis functions (90 for MP2). A molecule can carry a charge and unpaired electrons; radicals and triplets are solved unrestricted. Each choice shows a plain description, its size and an estimated waiting time.
- Optimise geometry: quasi-Newton steps on the chosen energy surface with analytic forces (energy differences for MP2), played as the real intermediate geometries. The result is labelled computed, not measured.
- Vibrations: harmonic frequencies from second derivatives of the energy at the optimised shape, infrared strengths in the double-harmonic approximation, zero-point energy, and thermochemistry from the ideal-gas, rigid-rotor, harmonic-oscillator model at the playback temperature. A chosen mode can be shown swinging at 1, 3 or 10 times its zero-point amplitude; the nuclei follow the computed mode and the cloud drawn is the resting cloud carried with the nearest atom.
- Forces between separate atoms (pair forces, "Electron clouds · solved here" under Forces from): the Gordon-Kim electron-gas model (J. Chem. Phys. 56, 3122 (1972)) applied to the solved densities. An argon pair settles at 3.73 A (measured 3.76) and Na+ Cl- at 2.45 A (measured 2.36), the same with either atom treatment. The potential of each atom is split into a short-range part, integrated numerically, and its point charge, added in closed form, so an ion pair meets the Coulomb law exactly where the clouds no longer overlap; `gk.js` agrees with an independent evaluation of the model within 1% of the energy for every pair tested, ions included. Up to 2,500 ions every pair is summed with no cutoff. A block of ionic crystal is cut so that it is neutral (CsCl and CaF2 to whole unit cells, which leaves their opposite faces different). Rock salt keeps its lattice on these forces (its ions have moved 0.3 A on average after 1 ps at 300 K); the CsCl and CaF2 blocks do not (1.2 and 1.8 A after about 1 ps: they rearrange), and the note under Forces from says so for those scenes.
- Changed constants: lengths scale as 1 / (lepton mass x electromagnetic strength) and energies as mass x strength squared, which is exact for a non-relativistic model.

**Measured**

- Life structures use atom positions measured by X-ray crystallography, and nothing else. Amino acids are cut from lysozyme (1AKI) as residues of the chain (the free amino acid has one more oxygen, lost as water when the chain forms), nucleotides from DNA (1BNA) and transfer RNA (1EHZ) as links of the chain, and small molecules are taken as measured bound in a crystal. X-rays do not see hydrogen atoms; only the virus file lists any, at positions its authors calculated from the other atoms. The virus is what the crystal shows of the particle: the whole protein shell (each copy missing the first 12 of its 159 residues) and the ordered pieces of its RNA. The structures are not solved as a whole, and forces are not offered. Each atom is drawn with its own solved cloud.
- The nucleus shown is the element's most abundant natural isotope (for an element with none, its longest-lived isotope; mendeleev's isotope table), and the neutron count can be set to any isotope that table lists (iron: Fe-45 to Fe-76). It is drawn from a model charge density: an exponential for the proton, a Gaussian for the lightest nuclei and a Fermi model (flat core, one typical measured skin thickness) for the rest, sized by the measured rms charge radius where one exists (I. Angeli and K. P. Marinova, At. Data Nucl. Data Tables 99, 69 (2013), for the default isotope of 88 elements; CODATA 2018 for the proton) and otherwise by a fit to measured radii, good to about 1%, which the app labels estimated.
- Molecules use measured bond lengths and angles wherever a measured geometry is embedded, and crystals use measured lattice constants. Buckminsterfullerene is built from its two measured bond lengths (1.40 and 1.45 Å, the experimental values quoted in ASE). Fourteen molecules start from computed geometries, each labelled "computed geometry" with its method: the list "Heavier atoms and radicals" (HCl, H2S, PH3, SiH4, OH, CH3 and NO2 at the MP2(full)/6-31G(d) geometries of the G2/97 test set, Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997), as shipped in ASE; O2, Cl2 and NaCl from CCSD(T)/cc-pVQZ, NO from CCSD(T)/cc-pVTZ and SO2 from PBE0/def2-QZVPP, computed with PySCF for this page by `tools/qm-geometry-ref.py`), hydrogen peroxide (CCSD(T)/cc-pVTZ) and naphthalene (B3LYP/def2-SVP). Ionisation energies and dipole moments shown as measured are measured (NIST CCCBDB, through ASE and the `chemicals` package); a measured ionisation energy is the adiabatic one, while minus the top orbital energy estimates the vertical one. `tools/qm-library.py` regenerates the list. LiH, H2S, PH3, HCl and SO2 open with the 6-31G* basis set, because STO-3G gives their partial charges the wrong sign; partial charges are left uncoloured wherever, as point charges, they would point the dipole the wrong way.
- Measured first ionisation energies (mendeleev, to lawrencium), covalent radii (Cordero et al., Dalton Trans. 2008, 2832; none shown for the noble gases: helium, neon and argon form no stable compounds, krypton, xenon and radon only a few), ionic radii of ions in crystals (Shannon, Acta Cryst. A32, 751 (1976), six-coordinate), electronegativities and dipoles are shown beside the solved values. Configurations, categories and states of the elements from rutherfordium (Z 104) on are predictions and say so; an element with no natural isotope shows the mass number of its longest-lived isotope in brackets ("[97]" for technetium) instead of an atomic weight.

**Published model**

- Forces from a force field in the literature, where one covers every atom of the scene: Tersoff (carbon, silicon, silicon carbide, germanium), Stillinger-Weber (silicon), embedded-atom models (copper, silver, gold, nickel, palladium, platinum and their alloys; aluminium; iron), Lennard-Jones with OPLS-AA values (noble gases), and OPLS-AA ions with a pairwise damped-shifted-force Coulomb sum. The citations are in the table under "Forces from" above, in `ff.js`, and beside the control in the page. These are fitted formulas: not measured, and not solved from the electrons here.

**Estimated**

- Lines and the tally under a published model: Tersoff and Stillinger-Weber have no bond list, so atoms closer than 1.18 times the sum of their covalent radii (Cordero 2008, from measured bond lengths) are drawn joined and counted, for the eye only.
- Bonds while forces run (Electron clouds + bond rules): valence from the periodic table, bond strengths and lengths from measured radii, electronegativities and melting points, except the bonds the gas scenes are made of, which use measured values: H-H, O-H, C-H, N-H, O=O, N≡N, C=O, C≡O, N=O and C≡N (electronic dissociation energies from the G2 atomization energies in ASE, lengths from the page's measured molecules). Carbon monoxide closes as C≡O; no bond closes a three-membered ring. Bonds form, break and swap partners at the end of a time step, and the energy of each change goes exactly into the motion of the atoms involved, with momentum kept (a new bond between two atoms that meet hands its energy to the nearest third atom within 3 Å, as in a three-body collision); a change the atoms cannot pay for does not happen. Between closed molecules the pair forces are published Lennard-Jones values (OPLS-AA for H, C and Ar; COMPASS for N and O; water keeps the electron-cloud tail and has no hydrogen bond).
- Thermostat: a gentle Langevin thermostat, friction 2.4e-5 per atomic unit of time (about 1 ps to bring the atoms to the set temperature), so a gas still flies between collisions. A run starts with Maxwell-Boltzmann speeds and no net momentum, for a temperature raised by the share the bonds take (a crystal starts at twice the set temperature). A crystal, or a molecule run as separate atoms, starts from its loaded shape, which is not the force model's own resting shape, and the difference in energy would turn into heat (CrMnFeCoNi on the bond rules reached 1,650 K with the gentle thermostat, UF₆ about 7,000 K, set 300 K); so for the first picosecond of such a run the Thermostat holds firmly (friction 0.002 per atomic unit, about 12 fs) and the Temperature tile reads "settling". Measured on the page at 300 K: from 0.3 ps on, every crystal reads 270 to 340 K (silicon once 416 K at 2.2 ps as its surface atoms pair up). Sandbox boxes start without it: their heat is the chemistry. The Collect and Push pens grip the atoms under them with their own friction, so they steer atoms as before.
- Proton and neutron masses, and the stability verdicts, when the constants are changed.

**Not drawn**

Nothing on screen is invented. Earlier versions drew several things that had no data behind them, and they have been removed:

- Quarks, gluons and photons as moving dots. They are still listed with their measured properties, but they have no positions to draw.
- Drifting sample points and electrons hopping between neighbouring atoms. Points now stay where they were sampled. The only motion is the probability current of orbitals with m not equal to 0, and the atoms themselves when forces run.
- The to-scale bacterium, which was a schematic.
- Molecules built from typical rather than measured geometry, and computed "ideal" coordinates for the small biological molecules.
- The option to over-weight outer shells, and the scripted simulations that ran under rules no universe has.

## Verification

One command runs every check: `npm test` (the same as `node tests/validation/run.js`). It compares each engine with stored reference values from PySCF, GPAW, LAMMPS, SciPy, ASE, gemmi, Biopython and RDKit, prints value, reference, difference, tolerance and result for every row, and exits non-zero on failure. [VALIDATION.md](VALIDATION.md) says what is checked against which code and version, shows the current results, records the defects the suite found (now fixed) and lists the limits. The sections below describe the individual scripts the suite is built from.

Two scripts check that the simulation is right and that what is drawn is where the simulation says it is.

```bash
node tests/engine-accuracy.js
```

```bash
node tests/page-accuracy.js
```

The second needs Playwright with Chromium and a built `index.html`. Results at the time of writing:

| Check | Result |
|---|---|
| Hydrogen cloud points against exact values (mean radius, angular shape for 1s, 2p, 3d) | within 0.1% |
| Iron cloud mean radius against its solved orbitals | within 0.1% |
| Molecule cloud points against the integrated Hartree-Fock density (H2, H2O second moments) | within about 1% |
| Molecule while forces run: same points after 40 frames of following the density | still within about 1% |
| H2 vibration while forces run against the curvature of the same energy surface | 5,399 against 5,481 cm-1 (the run is at large amplitude) |
| H2 total energy with the Thermostat off | wobbles by 10 meV over 100 fs |
| Argon box (now on its published Lennard-Jones model, in the worker), Thermostat set to 300 K | mean 299 and 304 K in two runs of 12 readings |
| Argon box (600 atoms), Thermostat off | total energy changes by 0.004 and 0.011 eV in 17 ps |
| Drawn nuclei against simulated positions, while forces run | within about 0.7 px (rounding) |
| Each atom's drawn cloud centred on its nucleus, while forces run | median 0.6 px, 90th percentile 1.5 px in a view 536 px tall; median 0.7 px, 90th percentile 2 to 2.6 px in the 686 px view of the test's 1560 × 1000 window |
| Water molecule while forces run: brightest part of the cloud against the oxygen nucleus | within 1 px in a view 536 px tall; up to 1.5 px in the 686 px view |

The pixel figures grow with the view, because a taller view draws the same scene larger. `tests/page-accuracy.js` runs in a 1560 × 1000 window, where the view is 686 px tall.

A still molecule is drawn directly from its sampled points.

`tests/page-sandbox.js` drives Forces from and the worker engine through the page's own controls in Chromium (70 checks): the starting forces of every library scene, the labels and citations, switching forces with the motion kept, the thermostat, every wall setting and 2D in the worker, each pen, an element the model does not cover, the tally and composition chart under Tersoff, pause and resume, Undo, setup codes, changed constants, the three large scenes, the page's own forces and Spark above 6,000 atoms, and the refusal above a limit.

| Check | Result |
|---|---|
| Published models against LAMMPS 22 Jul 2025 on 32 configurations (`tests/forcefield-accuracy.js`, 209 checks) | energies within 3e-14 relative and forces within 6e-13 eV/A, with two exceptions: the ionic model (1e-6 and 6e-7 eV/A, which is LAMMPS's own 7-digit erfc) and iron (3e-10 and 1e-3 eV/A, because its table is stored at one tenth of its resolution) |
| Lattice constants, md.js against LAMMPS | equal to 2e-6 A: argon 5.2654, diamond 3.5656, silicon 5.4310 (Stillinger-Weber), copper 3.6150, iron 2.8553 A |
| Energy conservation with the Thermostat off, every model (`tests/forcefield-md.js`, 70 checks) | wander below 2e-3 kT per atom |
| md.js port of the page's own forces and bond rules against the running page, 8 sandboxes (`tests/forcefield-browser.js`) | forces within 1e-6 hartree/bohr, energies to 6 decimals |
| Argon on the published model in the page, Thermostat set to 200 K | mean 200.1 K |
| The same, Thermostat off | total energy changes by 7e-7 eV per atom over 2.4 ps |
| Rock salt settled at 0 K in the page: Na-Cl distance, measured 2.820 A (`tools/sandbox-ion-check.js`) | page's own forces 2.848 A (343 ions), 2.843 A (729 ions); OPLS-AA ions 2.992 and 2.988 A |

`tests/page-io.js` drives Import and Export through the page's own controls in Chromium (60 checks): every way in, the crystal cell and supercell, refusals with reasons, setup codes in a fresh page, pictures at screen size and 4K, a recorded video that plays back, each CSV, the JSON round trip, structure files read back with `io.js`, and the blocked-download fallback inside a sandboxed frame. `tools/io-check-page.py` then checks the files the page itself downloaded against PySCF 2.15.1:

| Check | Result |
|---|---|
| Hartree-Fock energy rebuilt by PySCF from the page's Molden file for water, against the energy on screen | equal to nine decimal places (hartree) |
| Independent PySCF RHF/STO-3G at the same geometry | within 4e-7 hartree |
| Density cube against the PySCF density at each of 82,135 grid points | within 5e-6 relative (the file keeps six figures) |
| Radial density CSV of an oxygen atom, integrated | 7.99 of 8 electrons |

The readers and writers themselves are checked by `tests/io-test.js` (126 checks against ASE, gemmi, Biopython, RDKit and PySCF reference answers) and `tools/io-check-writers.py`.

Not measured here: this machine has no GPU, so the 4K picture was drawn by a software renderer and no frame rate was taken while recording. Fetch by identifier was tested against a stub server and with the network cut, not against the real Protein Data Bank or PubChem, which cannot be reached from the build machine.

### Force fields against LAMMPS

```bash
node tests/forcefield-accuracy.js    # ff.js against LAMMPS: energies, forces, lattice constants (209 checks)
node tests/forcefield-md.js          # md.js: energy conservation, thermostat, walls, 2D, worker protocol, Kick, pens, links, speed cap (70 checks)
node tests/forcefield-browser.js     # md.js against the page's running sandbox, and the worker in Chromium (26 checks)
node tests/page-sandbox.js           # Forces from and large scenes in the built page (70 checks)
node tools/sandbox-ion-check.js      # rock salt settled in the page under the page's own forces and the OPLS-AA ions
```

The LAMMPS reference values and the data block of `ff.js` are written by `tools/forcefield-ref.py` (pip packages lammps 2025.7.22, mpich, moltemplate 2.23.0, ase), which reads every parameter from the files those packages ship. The results are in the table under Verification above.

### Atoms and molecules against reference codes

```bash
node tests/atomphys-accuracy.js      # the atom solver's spin and relativity against PySCF, GPAW, SciPy and exact formulas
node tests/molchem-accuracy.js       # molecule energies, 115 cases against PySCF
node tests/molopt-accuracy.js        # forces, optimised geometries, frequencies, intensities, thermochemistry against PySCF
node tests/page-quantum.js           # the Method controls in the built page (56 checks), then:
python3 tools/quantum-check-page.py  # what the page showed, against PySCF
```

Reference values are never typed in: they are computed by the reference code in `tools/*-ref.py` (PySCF 2.15.1, GPAW 26.11.0, SciPy 1.18.1) or, for the last script, at the moment it runs. Results at the time of writing:

| Check | Result |
|---|---|
| Atom solver, both switches off, 588 atoms and ions | identical to the solver before the switches existed |
| One-electron ions, Z = 1 to 118: 1s and 2s with relativity against the Dirac formula | within 9e-10 Z² hartree |
| Total energy, LDA and LSDA, 50 cases over 24 elements, against PySCF in a large basis | 7e-10 hartree (He) to 1.1e-4 (U), always below PySCF |
| Relativistic shift of the total energy, 56 cases over 29 elements, against GPAW's all-electron atom | within 1e-5 of the shift |
| All 65 scalar-relativistic levels of Ne, Xe, Au, U and Og in a fixed potential, against an independent SciPy solution | within 4e-7 hartree up to U; 3e-5 hartree for the 1s of Og |
| The occupied levels of He, Na, Fe and Au in the tail-corrected spin-up and spin-down potentials of the default treatment (what the orbital book shows), against the same SciPy solution | within 6e-8 hartree (the 1s of gold, at −2,967 hartree); within 1e-8 for He, Na and Fe |
| Original integrator (both switches off) against the newer one, Ne, Ar, Kr, Xe | total energy within 5e-4, 1.8e-3, 9.4e-3 and 2.3e-2 hartree; orbital energies within 8e-4 hartree |
| First ionisation energy against measurement (mendeleev), mean over the 103 elements with a measured value, to the lowest +1 ion in each treatment (`tools/atom-modes-table.js`) | 0.31 eV spin-polarised and relativistic (the default); 0.58 eV spin only; 0.59 eV relativity only; 0.71 eV neither |
| Next ionisation energy of an ion, 92 ions (+1 to +3) whose configuration pymatgen tabulates, against mendeleev | mean error 2.8 % by default; 7.5 % spin only; 4.1 % relativity only; 8.6 % neither |
| Nitrogen and oxygen | paired: 13.74 and 16.60 eV, the wrong order; spin-polarised and relativistic: 15.00 and 13.89 eV (measured 14.53 and 13.62) |
| Gold | ionisation energy 7.61 eV with both off, 9.92 eV by default (measured 9.23); its 6s density peak moves from 1.47 to 1.23 Å |
| Molecule total energies, 81 cases (Hartree-Fock, LDA, PBE, B3LYP, MP2; five basis sets; closed and open shells) against PySCF | within 2.3e-7 hartree |
| Forces, 24 cases against PySCF | within 4e-7 hartree/bohr (8.4e-6 for MP2, by energy differences) |
| Optimised geometries against PySCF with geomeTRIC, both with tight stopping rules | interatomic distances within 0.00004 Å |
| The same with the page's default stopping rule and grid, against pyberny (`tools/molopt-default-check.js` and `.py`) | within 0.0002 Å (ammonia, Hartree-Fock/6-31G) and 0.0008 Å (water, B3LYP/6-31G*) |
| Harmonic frequencies and infrared intensities at the same geometry, on the same integration grid | within 0.31 cm-1 and 0.20 km/mol |
| Frequencies on the page's default grid against PySCF on a fine grid (level 5), same geometry | Hartree-Fock: within 0.1 cm-1 (no grid); B3LYP/6-31G* water: 1709.6, 3727.6, 3848.4 against 1712.0, 3726.8, 3849.3 cm-1, up to 2.5 cm-1 |
| In the page: total energy on screen against PySCF at the same geometry, seven cases (water with Hartree-Fock/STO-3G, Hartree-Fock/6-31G and B3LYP/6-31G*, triplet oxygen, hydroxyl radical, water cation, hydrogen chloride with MP2/6-31G*) | within 3.4e-7 hartree; ⟨S²⟩ equal to six decimals |
| In the page: water optimised with Hartree-Fock/STO-3G | PySCF's largest force at that geometry 3.5e-5 hartree/bohr; frequencies 2169.7, 4139.7, 4390.8 against 2169.7, 4139.6, 4390.7 cm-1; zero-point energy, enthalpy and entropy at 300 K equal to the figures shown |
| In the page: Hartree-Fock energy rebuilt by PySCF from the 6-31G Molden file | equal to nine decimal places (hartree) |

Not measured here: waiting times on other machines (the estimates under Method come from one 4-core desktop), phones, and browsers other than Chromium. Relativity on its own makes ionisation energies worse on average, as the table shows; it corrects the sizes and inner levels of heavy atoms.

## Known gaps

- Atoms: no spin-orbit splitting and no term splittings; a point nucleus; an approximate functional. Negative ions that are unbound in reality or in this model (N⁻, Ar⁻, for example) are refused. Relativity is set aside while the electromagnetic strength is changed.
- Molecules: no relativity, no f functions, no excited states. MP2 corrects the energy only (the cloud and orbitals are the Hartree-Fock ones); its forces come from energy differences, so MP2 optimisation is offered up to 4 atoms and MP2 vibrations up to 3. Harmonic frequencies are unscaled and usually lie above measured bands.
- The optimiser finds the nearest resting shape downhill: no transition states, no constraints, no conformer search. Floppy molecules converge slowly and their lowest frequencies are rough.
- A vibration is shown with the resting cloud carried along by the atoms; the cloud is not solved again during the swing.
- The charge of a molecule is set under Method (−2 to +2); charged atoms in an imported molecule are not turned into a molecular charge.
- Import reads text formats only (no BinaryCIF, MMTF or trajectory binaries) and does not expand a CIF from its space-group name alone. Bonds in a file are kept for export but not drawn.
- A setup code carries an imported structure only up to 20,000 atoms.
- Pictures and video show the view, not the charts or tiles. Bond lines stay one pixel wide in a 4K picture.
- Built-in Life structures are exported without residue and chain records (the page stores their atoms by element); an imported PDB or mmCIF file keeps them.
- The largest imports and exports hold the page for about a second: building the buffers for 500,000 imported atoms, and writing a 500,000-atom file, are done on the page thread.
- Cube and Molden files are written for restricted solutions in Cartesian basis functions: not for radicals and triplets, and not for def2-SVP or STO-3G beyond calcium, whose d functions are spherical.
- Quantum forces at every step are limited to small molecules (about 30 basis functions with Hartree-Fock, 24 with a density functional). Larger scenes run with pair forces.
- Electric forces between ions (the page's own forces) are summed over every pair up to 2,500 ions; in larger scenes and with wrap-around walls they fade out between 12 and 16 A, which makes a salt block settle wider and give off heat when it first runs. The published ion model uses a damped pairwise sum out to 12 A, not an Ewald sum: its forces differ from Ewald forces by about 0.05 eV/A (root mean square) in a warm rock-salt crystal.
- Published models cover a short list of materials (see Forces from). There is no Tosi-Fumi salt, no atomistic water, no ReaxFF, no CaF2, ZnS, SrTiO3 or caesium chloride model that keeps the lattice; those four crystals are shown as measured structures and Run is refused. Tersoff has no forces between graphene sheets or between nanotubes. The Lennard-Jones forces are cut off smoothly at 2.5 sigma, which costs solid argon about 8% of its binding.
- Large scenes: one worker on one core, no WebGPU, no pressure control, cubic boxes only. Above 20,000 atoms Undo rebuilds a scene from its recipe instead of restoring every position. Above 6,000 atoms each atom is drawn with a few points, and a click no longer selects single atoms.
- The Gordon-Kim model behind the page's own forces is approximate for ions: rock salt left to settle comes out about 1% wider than measured (numbers under Forces from, above). Beyond 15 bohr the small remaining overlap energy of two ions is faded into the Coulomb law (it is below 1e-4 hartree there). A cube of CsCl or CaF2 cannot be neutral and have six faces alike; those blocks are cut neutral, with unlike ends. No force model here keeps their lattice (on the page's own forces their ions moved more than 1 A on average within a picosecond), so they are shown as measured structures and Run is refused with that reason.
- Reactions are slow at this scale. Hydrogen and oxygen burn steadily, not explosively.

## Files

- `index.html` is the built, self-contained page.
- `src/page.html` is the page source: markup, styles, interface and rendering.
- `solver.js` solves one atom or ion.
- `mol.js` solves small molecules and runs their quantum dynamics.
- `gk.js` computes pair forces between atoms from their electron clouds.
- `ff.js` holds the published force fields and the neighbour lists; its data block is written by `tools/forcefield-ref.py` from files shipped with LAMMPS and moltemplate.
- `md.js` is the molecular dynamics core for published models and large scenes, with a port of the page's own forces and bond rules; the page starts it in a Web Worker from its own source text.
- `src/mdui.js` is the page side of Forces from: the choice of forces, the worker, limits and provenance text.
- `io.js` reads and writes structure files (XYZ, PDB, mmCIF, CIF, MOL/SDF, LAMMPS data, cube, Molden, CSV, scene JSON).
- `src/ioui.js` is the page side of Import and Export; `build.py` inlines it into the page script.
- `src/qmui.js` is the page side of Method: the atom switches, the molecule method and basis set, Optimise geometry, Vibrations, the infrared chart and thermochemistry.
- `geom.js` builds the extra molecules from measured bond lengths, angles and symmetry, or holds their computed coordinates (hydrogen peroxide, naphthalene; `tools/qm-geometry-ref.py`), and their measured dipoles and ionisation energies. Its block of second-row molecules and radicals at computed geometries is written by `tools/qm-library.py`.
- `src/data.js` holds the element data. Its measured columns and the line `ELX` (default isotope, known isotope range, measured charge radii, ionic radii, unbound anions) are written by `tools/element-data.py` from mendeleev and nucleardatapy; the solved columns (ionisation energy and outer-orbital radius of every element in each atom treatment, and the lowest +1 ion, `ION1`) by `tools/atom-modes-table.js`.
- `src/data.js` holds per-element reference data and precomputed values.
- `src/bio.js` holds the Life structures.
- `src/classroom.js` holds the Classroom lessons as the page shows them: each one's starting scene and step-by-step instructions.
- `docs/classroom/` holds the full classroom material; `tools/classroom-print.py` turns its worksheets into printable pages and `tools/classroom-print-check.js` checks that each prints on one sheet. `build.py` copies the worksheets, each lesson's teacher notes and the teacher guide into the page.
- `src/fonts/` holds the two typefaces (IBM Plex Mono and IBM Plex Sans Condensed, Latin subset, three weights each) with their licence, the SIL Open Font License 1.1; `build.py` inlines them, so the page fetches no font.
- `build.py` assembles the pieces into `index.html` and fails if the page script does not parse or if the page would load anything from the network.
- `tests/` holds the accuracy checks described above. `tests/page-fixes.js` holds the page-level checks added in the final review: nothing loaded from the network, a calculation interrupted by a scene change, damaged scene files and setup codes, the question before a long calculation, lessons and their documents, neutral salt blocks, atom names in large PDB files, the 1366 × 768 layout and degenerate input files (45 checks).

## Build

```bash
python3 build.py
```

Life structures come from the RCSB Protein Data Bank, whose data is in the public domain: entries 1BNA (DNA), 1EHZ (transfer RNA), 1CRN (crambin), 3I40 (insulin), 1AKI (lysozyme), 4HHB (haemoglobin) and 1A34 (satellite tobacco mosaic virus), and, for the small molecules, the coordinates its chemical component dictionary records from entries 1GU3 (glucose), 1B0U (ATP), 1C1D (NADH, which that entry holds in its reduced form), 1LIE (palmitic acid), 1LRI (cholesterol), 1JB0 (chlorophyll) and 1GFZ (caffeine); haem is cut from 4HHB (residue HEM A 142). Each source line gives the entry's resolution. The two PO4 records of 4HHB, which hold only their phosphorus atom, are left out. In the virus, the protein and U5P take all 60 symmetry copies, while the RNA duplex (chains B and C), which lies on a twofold axis, is placed once per site (30 copies) and the sulfate on a fivefold axis once per site (12 copies), so that no two copies overlap. `tools/make-bio-data.py` rebuilds `src/bio.js` from the downloaded files.

Element reference data: masses, electronegativities, densities, categories and states from the `periodic-table` npm package, version 0.0.8, with the corrections listed in VALIDATION.md (Accuracy revision); measured first ionisation energies, covalent radii (Cordero 2008), ionic radii (Shannon 1976), isotopes and electron affinities from the Python package mendeleev 1.4.0; nuclear charge radii from Angeli and Marinova (2013) through the Python package nucleardatapy.
