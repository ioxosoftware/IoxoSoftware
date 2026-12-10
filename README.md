# Atom Terminal

A laboratory for matter, from one nucleus to a whole virus. It runs entirely in the browser and is laid out like a trading terminal.

Open `index.html` in a browser. There is nothing to install and no server.

A showcase video of the main view (3 min 41 s) is in `demo/atom-terminal-showcase.mp4`.

## The six modes

The mode row at the top of the page chooses what the left column lists. Loading a scene also sets the top tiles, the charts and the open settings to suit that kind of scene.

| Mode | What it holds |
|---|---|
| Tours | 17 guided simulations with captions. Each one loads scenes and works the same controls you can use yourself. |
| Atom | Any of the 118 elements or its ions, alone or in a row of atoms to compare radii. Orbitals, energies and radii are solved, spin-polarised and scalar-relativistic by default (two switches under Method). The zoom goes about 30,000-fold down to the nucleus, drawn from its measured charge density. |
| Molecule | 43 molecules: 31 at measured bond lengths and angles, and 12 second-row molecules and radicals at computed geometries, labelled as such. 41 of them are solved as a whole with molecular orbitals, partial charges and dipoles; Method chooses Hartree-Fock, LDA, PBE, B3LYP or MP2 and one of five basis sets, optimises the geometry and finds the vibrations, the infrared spectrum and the thermochemistry. Buckminsterfullerene and uranium hexafluoride are drawn as separate atoms. |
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
| Charts (under the view) | Radial distribution or molecular energy levels, periodic trends against measured data, energy trace, composition over time, and the infrared spectrum of a molecule once its vibrations are computed. Only the charts that apply to the scene are offered. |
| Settings (right column) | Method (how the atoms or the molecule are solved; Optimise geometry and Vibrations), Orbital book and quantum numbers, Look, World and physics, Interaction rules, Standard Model constants, Save and share, How the model works |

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

- **Where it goes.** A molecule small enough for the method and basis set chosen under Method (up to 128 basis functions, elements up to xenon with STO-3G) is solved as a whole, like the built-in ones. A file with a repeating cell becomes a crystal: the cell is outlined and repeated with Cells per side (up to 60,000 atoms). Proteins, nucleic acids and anything above 6,000 atoms are shown as a fixed structure with the large-structure renderer. Everything else is drawn as separate atoms. Show as, under Import, overrides the choice.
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

- Single atoms and ions: self-consistent Kohn-Sham on a 1,300-point radial grid, with two switches under Method that are both on when the page opens.
  - **Spin-polarised**: the local spin density approximation (Slater exchange, Vosko-Wilk-Nusair 1980 correlation) with Hund's-rule occupations, each subshell taken as round. The orbital book gives every energy for spin-up and spin-down electrons.
  - **Scalar-relativistic**: the radial equation of Koelling and Harmon (1977): mass increase and Darwin term, spin-orbit splitting averaged out, point nucleus.
  - With both off, the original solver runs and returns its original numbers. One-electron atoms are solved exactly (the Dirac 1s energy with relativity on).
  - Every atom number says which treatment produced it, and the measured value stays beside it. Relativity is set aside while the electromagnetic strength is changed, because the scaling rule below is exact only without it.
- Molecules: restricted Hartree-Fock in the STO-3G basis set by default (the original path, unchanged numbers). Method offers Hartree-Fock, the published density functionals LDA, PBE and B3LYP, and MP2, in the published basis sets STO-3G (hydrogen to xenon), 3-21G and 6-31G (to krypton), 6-31G* and def2-SVP (to argon), with McMurchie-Davidson integrals up to d functions, up to 128 basis functions (90 for MP2). A molecule can carry a charge and unpaired electrons; radicals and triplets are solved unrestricted. Each choice shows a plain description, its size and an estimated waiting time.
- Optimise geometry: quasi-Newton steps on the chosen energy surface with analytic forces (energy differences for MP2), played as the real intermediate geometries. The result is labelled computed, not measured.
- Vibrations: harmonic frequencies from second derivatives of the energy at the optimised shape, infrared strengths in the double-harmonic approximation, zero-point energy, and thermochemistry from the ideal-gas, rigid-rotor, harmonic-oscillator model at the playback temperature. A chosen mode can be shown swinging at 1, 3 or 10 times its zero-point amplitude; the nuclei follow the computed mode and the cloud drawn is the resting cloud carried with the nearest atom.
- Forces between separate atoms (pair forces): the Gordon-Kim electron-gas model applied to the solved densities. An argon pair settles at 3.73 A (measured 3.76) and Na+ Cl- at 2.45 A (measured 2.36), the same with either atom treatment.
- Changed constants: lengths scale as 1 / (lepton mass x electromagnetic strength) and energies as mass x strength squared, which is exact for a non-relativistic model.

**Measured**

- Life structures use atom positions measured by X-ray crystallography, and nothing else. Amino acids are cut from lysozyme (1AKI), nucleotides from DNA (1BNA) and transfer RNA (1EHZ), and small molecules are taken as measured bound in a crystal. X-rays do not see hydrogen atoms, so only the virus file lists any. The structures are not solved as a whole, and forces are not offered. Each atom is drawn with its own solved cloud.
- The nucleus is drawn from its measured charge density: an exponential for the proton, a Gaussian for the lightest nuclei and a Fermi shape (flat core, soft skin) for the rest, sized by the measured charge radius. For most nuclei the radius is an estimate from a fit to measured radii, good to about 1%, and the app labels it as estimated.
- Molecules use measured bond lengths and angles, and crystals use measured lattice constants. The exception is the list "Heavier atoms and radicals": twelve second-row molecules and radicals (HCl, H2S, PH3, SiH4, SO2, Cl2, NaCl, OH, NO, O2, CH3, NO2) whose starting geometries are computed, the MP2(full)/6-31G(d) geometries of the G2/97 test set (Curtiss, Raghavachari, Redfern and Pople, J. Chem. Phys. 106, 1063 (1997)) as shipped in ASE. The page labels them "computed geometry". Their ionisation energies shown as measured come with the same data set and are measured. `tools/qm-library.py` regenerates the list.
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

### Atoms and molecules against reference codes

```bash
node tests/atomphys-accuracy.js      # the atom solver's spin and relativity against PySCF, GPAW, SciPy and exact formulas
node tests/molchem-accuracy.js       # molecule energies, 81 cases against PySCF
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
| First ionisation energy against measurement, mean over the 102 elements with a measured value (`tools/atom-modes-table.js`) | 0.35 eV spin-polarised and relativistic (the default); 0.42 eV spin only; 0.70 eV relativity only; 0.55 eV neither |
| Nitrogen and oxygen | paired: 13.74 and 16.60 eV, the wrong order; spin-polarised and relativistic: 15.00 and 13.89 eV (measured 14.53 and 13.62) |
| Gold | ionisation energy 7.61 eV with both off, 9.92 eV by default (measured 9.22); its 6s density peak moves from 1.48 to 1.23 Å |
| Molecule total energies, 81 cases (Hartree-Fock, LDA, PBE, B3LYP, MP2; five basis sets; closed and open shells) against PySCF | within 2.3e-7 hartree |
| Forces, 24 cases against PySCF | within 4e-7 hartree/bohr (8.4e-6 for MP2, by energy differences) |
| Optimised geometries against PySCF with geomeTRIC | interatomic distances within 0.00004 Å |
| Harmonic frequencies and infrared intensities at the same geometry | within 0.31 cm-1 and 0.20 km/mol |
| In the page: total energy on screen against PySCF at the same geometry, seven cases (water with Hartree-Fock/STO-3G, Hartree-Fock/6-31G and B3LYP/6-31G*, triplet oxygen, hydroxyl radical, water cation, hydrogen chloride with MP2/6-31G*) | within 3.4e-7 hartree; ⟨S²⟩ equal to six decimals |
| In the page: water optimised with Hartree-Fock/STO-3G | PySCF's largest force at that geometry 3.5e-5 hartree/bohr; frequencies 2169.7, 4139.7, 4390.8 against 2169.7, 4139.6, 4390.7 cm-1; zero-point energy, enthalpy and entropy at 300 K equal to the figures shown |
| In the page: Hartree-Fock energy rebuilt by PySCF from the 6-31G Molden file | equal to nine decimal places (hartree) |

Not measured here: waiting times on other machines (the estimates under Method come from one 4-core desktop), phones, and browsers other than Chromium. Relativity on its own makes ionisation energies worse on average, as the table shows; it corrects the sizes and inner levels of heavy atoms.

## Known gaps

- Atoms: no spin-orbit splitting and no term splittings; a point nucleus; an approximate functional. Negative ions the model does not bind (N⁻, for one) are refused. Relativity is set aside while the electromagnetic strength is changed.
- Molecules: no relativity, no f functions, no excited states. MP2 corrects the energy only (the cloud and orbitals are the Hartree-Fock ones); its forces come from energy differences, so MP2 optimisation is offered up to 4 atoms and MP2 vibrations up to 3. Harmonic frequencies are unscaled and usually lie above measured bands.
- The optimiser finds the nearest resting shape downhill: no transition states, no constraints, no conformer search. Floppy molecules converge slowly and their lowest frequencies are rough.
- A vibration is shown with the resting cloud carried along by the atoms; the cloud is not solved again during the swing.
- The charge of a molecule is set under Method (−2 to +2); charged atoms in an imported molecule are not turned into a molecular charge.
- Import reads text formats only (no BinaryCIF, MMTF or trajectory binaries) and does not expand a CIF from its space-group name alone. Bonds in a file are kept for export but not drawn.
- A setup code carries an imported structure only up to 20,000 atoms.
- Pictures and video show the view, not the charts or tiles. Bond lines stay one pixel wide in a 4K picture. Video has no caption strip.
- Cube and Molden files are written for restricted solutions in Cartesian basis functions: not for radicals and triplets, and not for def2-SVP or STO-3G beyond calcium, whose d functions are spherical.
- Quantum forces at every step are limited to small molecules (about 30 basis functions with Hartree-Fock, 24 with a density functional). Larger scenes run with pair forces.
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
- `src/qmui.js` is the page side of Method: the atom switches, the molecule method and basis set, Optimise geometry, Vibrations, the infrared chart and thermochemistry.
- `geom.js` builds the extra molecules from measured bond lengths, angles and symmetry, and holds their measured dipoles. Its block of second-row molecules and radicals at computed geometries is written by `tools/qm-library.py`.
- `src/data.js` holds the element data; its last line, the solved ionisation energy and outer-orbital radius of every element for each atom treatment, is written by `tools/atom-modes-table.js`.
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
