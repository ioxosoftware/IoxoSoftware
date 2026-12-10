# Atom Terminal

A laboratory for matter, from one nucleus to a whole virus. It runs entirely in the browser and is laid out like a trading terminal.

Open `index.html` in a browser. There is nothing to install and no server.

A showcase video of the main view (3 min 41 s) is in `demo/atom-terminal-showcase.mp4`.

## The six modes

The mode row at the top of the page chooses what the left column lists. Loading a scene also sets the top tiles, the charts and the open settings to suit that kind of scene.

| Mode | What it holds |
|---|---|
| Tours | 17 guided simulations with captions. Each one loads scenes and works the same controls you can use yourself. |
| Atom | Any of the 118 elements or its ions, alone or in a row of atoms to compare radii. Orbitals, energies and radii are solved. The zoom goes about 30,000-fold down to the nucleus, drawn from its measured charge density. |
| Molecule | 31 molecules at measured bond lengths and angles. 22 of them, made of hydrogen to neon atoms, are solved as a whole, with molecular orbitals, partial charges, dipoles and quantum forces on the nuclei. The larger or heavier ones are drawn as separate atoms. |
| Crystal | 13 lattices at measured lattice constants, from sodium chloride to graphene and a carbon nanotube. Press Run to heat or melt them. |
| Sandbox | 13 boxes of up to 6,000 atoms that condense, crystallise, melt and react under forces solved from their own electron clouds, with rules you can edit. |
| Life | 40 measured structures from the Protein Data Bank: the 20 amino acids, the DNA and RNA nucleotides, ATP, haem, a DNA double helix, proteins from insulin to haemoglobin, and a complete virus particle of 175,440 atoms. |

## The layout

| Area | What it holds |
|---|---|
| Top bar | The name Atom Terminal (click it to Start again: back to one iron atom), the mode row, the scene name with one line of detail, four tiles, and the Library, Settings, Save, Help, Import, Export and Focus view buttons. A dot marks the mode the scene on screen belongs to. The tiles follow a fixed set per kind of scene, and the line under a number says where it comes from: solved, measured or estimated. Click or tap a tile, or press Enter on it, to open a note under the bar that says in plain words what the number means. |
| Left column | The scene list of the current mode, Your structures (Import a file, and the structures imported so far), the Element picker (a periodic table with heat maps and a box to find an element by name or symbol), and a table of the atoms in the scene with counts and charges, with Undo beside it |
| View (centre) | The electron cloud, the Spin switch and the zoom levels (Scene, Atom, Nucleus), pens to add, erase, collect, push, heat and cool (a row across the top of the view on a phone), and one line at the bottom that says what the dots are and how they are coloured |
| Playback bar (under the view) | Run, Reset, Kick, Spark, temperature and the Thermostat, with a status line on its own row. A tick on the temperature slider marks the measured melting point of the loaded crystal where there is one. The bar is hidden where forces cannot run: a single atom and Life structures. The tally of what exists sits at the bottom of the view. |
| Charts (under the view) | Radial distribution or molecular energy levels, periodic trends against measured data, energy trace, composition over time. Only the charts that apply to the scene are offered. |
| Settings (right column) | Orbital book and quantum numbers, Look, World and physics, Interaction rules, Standard Model constants, Save and share, How the model works |

In the view, drag to rotate, scroll or pinch to zoom, Shift + drag or right-drag to pan, and double-click (or press the lit zoom level again) to re-centre and straighten. A click on an atom selects and names it. The slow rotation (Spin) is on by default and is held, not switched off, where it would mislead: while a pen is selected, for a flat sheet, for a row of atoms side by side and while a molecule moves under quantum forces.

Pens act once per click and keep acting while held or dragged; the lit Add button and the ring name the element it drops. With a pen selected, right-drag or Alt + drag still rotates, and Esc puts the pen down. The Heat and Cool pens show the mean temperature of the atoms under the ring.

Pause (or Space) is a real pause for scenes on pair forces: Run carries on from the same positions, velocities, bonds, clock and energy trace. A molecule on quantum forces starts again from rest. For a crystal that cannot form bonds, such as sodium chloride, the fourth tile reads Moved from lattice: the mean distance the atoms have moved from where they started, which stays small in a solid and keeps climbing once it melts.

A tour can be paused (Pause or Space holds the atoms, the captions and any temperature ramp together), stepped through with Back and Next or the left and right arrow keys, or jumped by clicking its progress line. End tour (Esc) leaves the scene loaded and running. When a tour finishes its caption stays, with Play again and the next tour on offer; nothing starts by itself.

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

- **Where it goes.** A molecule of up to 14 hydrogen-to-neon atoms with paired electrons is solved as a whole, like the built-in ones. A file with a repeating cell becomes a crystal: the cell is outlined and repeated with Cells per side (up to 60,000 atoms). Proteins, nucleic acids and anything above 6,000 atoms are shown as a fixed structure with the large-structure renderer. Everything else is drawn as separate atoms. Show as, under Import, overrides the choice.
- **The label.** An imported scene says "imported · not verified" with the file name wherever a built-in scene says measured, and its tooltip adds: "Atom positions are as given in the file; Atom Terminal has not checked where they come from."
- **Forces** are offered as for built-in scenes and refused with the reason otherwise: above 6,000 atoms, or when a carbon-based structure lists no hydrogen atoms.
- **What is changed on the way in**, each with a note under Import: formal charges that add up to zero are dropped for a molecule; partial charges are rounded to whole charges; ions outside −1 to +4 make every atom neutral; the first of several alternative positions is used; a CIF that names a space group without listing operators is not expanded.
- **By identifier.** Fetch downloads one entry from the Protein Data Bank (mmCIF) or PubChem (SDF with a 3D shape that PubChem computes). This is the only part of the page that uses the network. Without a connection, or where the page is not allowed to use one, it says so and points to Choose a file.

### Export

Export (top bar) opens one section with everything that can be saved.

| What | Details |
|---|---|
| Picture | PNG of the view at screen size, 1920 px or 3840 px (4K) wide. Larger sizes are drawn again at that size. Optional caption strip (scene, method, source, scale bar) and optional light background for print: lightness inverted, hues kept. Atom labels are included where the view shows them. |
| Video | WebM from the browser's recorder (`MediaRecorder` on the canvas), with Record and Stop and a limit of 10, 30 or 60 s. The view only, at its on-screen size. Where the browser has no recorder the button says so. |
| Chart as CSV | The chart on screen: radial density, orbital energies, periodic trend, energy trace or tally. Lines starting with `#` give scene, method and source. |
| Scene as JSON | Atoms in ångströms, results on screen, a provenance block and a setup code. Importing the file restores the scene with its settings. |
| Structure file | XYZ (extended XYZ with the cell for an imported crystal), PDB, MOL, and CIF for an imported crystal or one cell of a built-in cubic lattice. Method and source are written into each file. An untouched imported structure keeps its residues, chains and bonds. |
| Solved molecule | Electron density or one orbital on a 0.2 bohr grid as a Gaussian cube file; atoms, basis set and all orbitals as a Molden file. Made in the molecule worker, with progress and Cancel. |

A MOL file needs bonds. When the scene has none from a file, they are guessed by distance (closer than the sum of covalent radii, Cordero et al., Dalton Trans. 2008, 2832, plus 0.45 Å) and written as single bonds: a drawing rule, and the file and the page both say so.

Downloads can be blocked without the page being told, for example inside a sandboxed viewer. Every export therefore stays at hand under Export: Copy puts the text or picture on the clipboard, and the text, picture or video can be shown in the page and taken from there. When the page runs inside another page it shows the result straight away and says why.

Any underlined number can be typed over: slider readouts, atom counts, charges, electron counts, orbital fillings (including excited states), neutron counts, particle masses and the fine-structure constant. Click or tap it, or Tab to it and press Enter; Enter again keeps the new value and Esc leaves the old one.

Save and share also offers Save to file and Open file, and Help (or the ? key) brings back the first note and opens the in-page guide at its list of keys.

### Keyboard, screen reader and touch

Everything can be reached without a mouse. Tab moves between controls; Enter or Space selects a row of the scene table or the orbital book, opens an underlined number and opens a tile's note. The periodic table is one tab stop: arrow keys move between elements, Home and End go to the ends of a row, Enter chooses. With the view focused, the arrow keys turn it, + and − zoom, 0 or Home straightens it and 1, 2, 3 choose Scene, Atom and Nucleus. Space runs and pauses, Esc ends a tour, puts a pen down or leaves Focus view, Ctrl + Z is Undo, F is Focus view and ? is Help.

Greyed buttons (Kick, Spark, the × of the last row) stay reachable and say what they need when pressed. Run state, tour captions and messages are announced to a screen reader, and the view carries a text description of the scene.

On a tablet or phone the page stacks: the scene list first, then the view, then the Element picker, the scene table and the settings. Choosing a scene brings the view on screen. On a touch screen the controls are at least 36 px tall, the periodic table slides sideways, and the pens sit in a row across the top of the view with their options one tap away.

## What is real here

Every number in the app is one of three things: solved, measured or estimated. The same breakdown is in the app under Settings, How the model works.

**Solved**

- Single atoms and ions: self-consistent Kohn-Sham (local density approximation, VWN correlation) on a 1,300-point radial grid. Total energies match the NIST reference values for this method to about one part in 100,000, and ionisation energies are within about 0.6 eV of measured on average.
- Small molecules of hydrogen to neon atoms: restricted Hartree-Fock in the STO-3G basis, with McMurchie-Davidson integrals. Total energies match published STO-3G values for H2, H2O, NH3, CH4, N2, CO2, HF, CO and benzene.
- Forces between separate atoms (pair forces): the Gordon-Kim electron-gas model applied to the solved densities. An argon pair settles at 3.70 A (measured 3.76) and Na+ Cl- at 2.46 A (measured 2.36).
- Changed constants: lengths scale as 1 / (lepton mass x electromagnetic strength) and energies as mass x strength squared, which is exact for a non-relativistic model.

**Measured**

- Life structures use atom positions measured by X-ray crystallography, and nothing else. Amino acids are cut from lysozyme (1AKI), nucleotides from DNA (1BNA) and transfer RNA (1EHZ), and small molecules are taken as measured bound in a crystal. X-rays do not see hydrogen atoms, so only the virus file lists any. The structures are not solved as a whole, and forces are not offered. Each atom is drawn with its own solved cloud.
- The nucleus is drawn from its measured charge density: an exponential for the proton, a Gaussian for the lightest nuclei and a Fermi shape (flat core, soft skin) for the rest, sized by the measured charge radius. For most nuclei the radius is an estimate from a fit to measured radii, good to about 1%, and the app labels it as estimated.
- Molecules use measured bond lengths and angles, and crystals use measured lattice constants.
- Measured ionisation energies, atomic radii, electronegativities and dipoles are shown beside the solved values.

**Estimated**

- Bonds while forces run: valence from the periodic table, bond strengths and lengths from measured radii, electronegativities and melting points. Bonds form, break and swap partners, with energy tracked through each change.
- Proton and neutron masses, and the stability verdicts, when the constants are changed.

**Not drawn**

Nothing on screen is invented. Earlier versions drew several things that had no data behind them, and they have been removed:

- Quarks, gluons and photons as moving dots. They are still listed with their measured properties, but they have no positions to draw.
- Drifting sample points and electrons hopping between neighbouring atoms. Points now stay where they were sampled. The only motion is the probability current of orbitals with m not equal to 0, and the atoms themselves when forces run.
- The to-scale bacterium, which was a schematic.
- Molecules built from typical rather than measured geometry, and computed "ideal" coordinates for the small biological molecules.
- The option to over-weight outer shells, and the scripted simulations that ran under rules no universe has.

## Verification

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
| Argon box, Thermostat set to 300 K | mean 298 K |
| Argon box (600 atoms), Thermostat off | total energy changes by 0.001 eV in 1.3 ps |
| Drawn nuclei against simulated positions, while forces run | within about 0.7 px (rounding) |
| Each atom's drawn cloud centred on its nucleus, while forces run | median 0.6 px, 90th percentile 1.5 px in a view 536 px tall; median 0.7 px, 90th percentile 2 to 2.6 px in the 686 px view of the test's 1560 × 1000 window |
| Water molecule while forces run: brightest part of the cloud against the oxygen nucleus | within 1 px in a view 536 px tall; up to 1.5 px in the 686 px view |

The pixel figures grow with the view, because a taller view draws the same scene larger. `tests/page-accuracy.js` runs in a 1560 × 1000 window, where the view is 686 px tall.

A still molecule is drawn directly from its sampled points.

`tests/page-io.js` drives Import and Export through the page's own controls in Chromium (60 checks): every way in, the crystal cell and supercell, refusals with reasons, setup codes in a fresh page, pictures at screen size and 4K, a recorded video that plays back, each CSV, the JSON round trip, structure files read back with `io.js`, and the blocked-download fallback inside a sandboxed frame. `tools/io-check-page.py` then checks the files the page itself downloaded against PySCF 2.15.1:

| Check | Result |
|---|---|
| Hartree-Fock energy rebuilt by PySCF from the page's Molden file for water, against the energy on screen | equal to nine decimal places (hartree) |
| Independent PySCF RHF/STO-3G at the same geometry | within 4e-7 hartree |
| Density cube against the PySCF density at each of 82,135 grid points | within 5e-6 relative (the file keeps six figures) |
| Radial density CSV of an oxygen atom, integrated | 7.99 of 8 electrons |

The readers and writers themselves are checked by `tests/io-test.js` (126 checks against ASE, gemmi, Biopython, RDKit and PySCF reference answers) and `tools/io-check-writers.py`.

Not measured here: this machine has no GPU, so the 4K picture was drawn by a software renderer and no frame rate was taken while recording. Fetch by identifier was tested against a stub server and with the network cut, not against the real Protein Data Bank or PubChem, which cannot be reached from the build machine.

## Known gaps

- Import reads text formats only (no BinaryCIF, MMTF or trajectory binaries) and does not expand a CIF from its space-group name alone. Bonds in a file are kept for export but not drawn.
- A setup code carries an imported structure only up to 20,000 atoms.
- Pictures and video show the view, not the charts or tiles. Bond lines stay one pixel wide in a 4K picture. Video has no caption strip.
- Cube and Molden files are written for restricted solutions in Cartesian basis functions.

- No relativity, so heavy atoms such as gold come out too large, and no spin polarisation.
- The molecular basis is minimal: shapes are right, but ionisation energies can be off by a few eV.
- Quantum forces are limited to molecules of about the size of CO2. Larger scenes run with pair forces.
- Electric forces between ions fade out beyond 16 A in large boxes.
- Reactions are slow at this scale. Hydrogen and oxygen burn steadily, not explosively.

## Files

- `index.html` is the built, self-contained page.
- `src/page.html` is the page source: markup, styles, interface and rendering.
- `solver.js` solves one atom or ion.
- `mol.js` solves small molecules and runs their quantum dynamics.
- `gk.js` computes pair forces between atoms from their electron clouds.
- `io.js` reads and writes structure files (XYZ, PDB, mmCIF, CIF, MOL/SDF, LAMMPS data, cube, Molden, CSV, scene JSON).
- `src/ioui.js` is the page side of Import and Export; `build.py` inlines it into the page script.
- `geom.js` builds the extra molecules from measured bond lengths, angles and symmetry, and holds their measured dipoles.
- `src/data.js` holds per-element reference data and precomputed values.
- `src/bio.js` holds the Life structures.
- `build.py` assembles the pieces into `index.html` and fails if the page script does not parse.
- `tests/` holds the accuracy checks described above.

## Build

```bash
python3 build.py
```

Life structures come from the RCSB Protein Data Bank, whose data is in the public domain: entries 1BNA (DNA), 1EHZ (transfer RNA), 1CRN (crambin), 3I40 (insulin), 1AKI (lysozyme), 4HHB (haemoglobin) and 1A34 (satellite tobacco mosaic virus), and, for the small molecules, the coordinates its chemical component dictionary records from entries 1GU3 (glucose), 1B0U (ATP), 1C1D (NAD), 1LIE (palmitic acid), 1LRI (cholesterol), 3IA3 (haem), 1JB0 (chlorophyll) and 1GFZ (caffeine). `tools/make-bio-data.py` rebuilds `src/bio.js` from the downloaded files.

Element reference data (masses, electronegativities, measured ionisation energies and radii) comes from the `periodic-table` npm package, version 0.0.8.
