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
| Top bar | The mode row, the scene name with one line of detail, and four tiles. The tiles follow a fixed set per kind of scene, and the line under a number says where it comes from: solved, measured or estimated. |
| Left column | The scene list of the current mode, the Element picker (a periodic table with heat maps), and a table of the atoms in the scene with counts and charges |
| View (centre) | The electron cloud, the zoom levels (Scene, Atom, Nucleus), and pens to add, erase, collect, push, heat and cool |
| Playback bar (under the view) | Run, Reset, Kick, Spark, temperature and the Thermostat. It is hidden where forces cannot run: a single atom and Life structures. The tally of what exists sits at the bottom of the view. |
| Charts (under the view) | Radial distribution or molecular energy levels, periodic trends against measured data, energy trace, composition over time. Only the charts that apply to the scene are offered. |
| Settings (right column) | Orbital book and quantum numbers, Look, World and physics, Interaction rules, Standard Model constants, Save and share, How the model works |

Any underlined number can be clicked and typed over: slider readouts, electron counts, orbital fillings (including excited states), neutron counts, particle masses and the fine-structure constant.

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
| Drawn nuclei against simulated positions, while forces run | within half a pixel (rounding) |
| Each atom's drawn cloud centred on its nucleus, while forces run | median 0.6 px, 90th percentile 1.5 px in a view 536 px tall; median 0.7 px, 90th percentile 2 to 2.6 px in the 686 px view of the test's 1560 × 1000 window |
| Water molecule while forces run: brightest part of the cloud against the oxygen nucleus | within 1 px in a view 536 px tall; up to 1.5 px in the 686 px view |

The pixel figures grow with the view, because a taller view draws the same scene larger. `tests/page-accuracy.js` runs in a 1560 × 1000 window, where the view is 686 px tall.

A still molecule is drawn directly from its sampled points.

## Known gaps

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
