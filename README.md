# Atom Terminal

A laboratory for matter at three scales, running entirely in the browser and laid out like a trading terminal.

- **Inside one atom.** Any of the 118 elements or its ions: orbitals, energies and sizes from a real quantum solve, and a zoom that goes five orders of magnitude down to the nucleus, drawn from its measured charge density.
- **A solved molecule.** Small molecules of hydrogen to neon atoms are solved as a whole, with molecular orbitals, partial charges, dipoles, and nuclei that move under quantum forces.
- **A box of atoms.** Up to 6,000 atoms that condense, crystallise, melt and react under forces computed from their own electron clouds, with rules you can edit.
- **The molecules of life.** Measured structures from the Protein Data Bank: the 20 amino acids, the DNA and RNA nucleotides, ATP, haem, a DNA double helix, proteins from insulin to haemoglobin, and a complete virus particle of 175,440 atoms.

Open `index.html` in a browser. There is nothing to install and no server.

A showcase video of the main view (3 min 41 s) is in `demo/atom-terminal-showcase.mp4`.

## What you can do

| Area | What it holds |
|---|---|
| Library (left) | 20 scripted simulations with captions, atoms side by side, 37 molecules (28 solved as a whole), 13 crystals and structures including a carbon nanotube, 42 structures from biology, 13 sandboxes |
| Elements and scene (left) | Periodic table with heat maps, the atoms in the scene, charges and counts |
| View (centre) | The electron cloud, zoom ladder (Scene, Atom, Nucleus, Proton), and pens to add, erase, collect, push, heat and cool |
| Playback (under the view) | Run, Reset, Kick, Spark, temperature, thermostat, and a tally of molecules formed |
| Charts (centre) | Radial distribution or molecular energy levels, periodic trends against measured data, energy trace, composition over time |
| Settings (right) | Orbital book and quantum numbers, look, world and physics, interaction rules, Standard Model constants, save and share |

Any underlined number can be clicked and typed over: slider readouts, electron counts, orbital fillings (including excited states), neutron counts, particle masses and the fine-structure constant.

## What is real here

The app is explicit about three levels of truth. The same breakdown is in the app under Settings, How the model works.

**Solved from the equations**

- Single atoms and ions: self-consistent Kohn-Sham (local density approximation, VWN correlation) on a 1,300-point radial grid. Total energies match the NIST reference values for this method to about one part in 100,000, and ionization energies are within about 0.6 eV of measured on average.
- Small molecules of H to Ne: restricted Hartree-Fock in the STO-3G basis, with McMurchie-Davidson integrals. Total energies match published STO-3G values for H2, H2O, NH3, CH4, N2, CO2, HF, CO and benzene.
- Forces between separate atoms: the Gordon-Kim electron-gas model applied to the computed densities. An argon pair settles at 3.70 A (measured 3.76) and Na+ Cl- at 2.46 A (measured 2.36).
- Changed constants: lengths scale as 1 / (lepton mass x electromagnetic strength) and energies as mass x strength squared, which is exact for a non-relativistic model.

**Measured, then drawn**

- Biological structures use atom positions measured by X-ray crystallography, and nothing else. Amino acids are cut from lysozyme (1AKI), nucleotides from DNA (1BNA) and transfer RNA (1EHZ), and small molecules are taken as found bound in a crystal. X-rays do not see hydrogen atoms, so none are shown, the molecules are not solved as a whole, and forces are not offered. Each atom is drawn with its own solved cloud.
- The nucleus is drawn from its measured charge density: an exponential for the proton, a Gaussian for the lightest nuclei and a Fermi shape (flat core, soft skin) for the rest, sized by the measured charge radius or, for most nuclei, a fit to measured radii that is good to about 1%.
- Molecules in the library use measured bond lengths and angles.

**Estimated from measured data**

- Chemical bonds while forces run: valence from the periodic table, bond strengths and lengths from measured radii, electronegativities and melting points. Bonds form, break and swap partners, with energy tracked through each change.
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
| Hydrogen cloud samples against exact values (mean radius, angular shape for 1s, 2p, 3d) | within 0.1% |
| Iron cloud mean radius against its solved orbitals | within 0.1% |
| Molecule cloud samples against the integrated Hartree-Fock density (H2, H2O second moments) | within about 1% |
| Running molecule: same points after 40 frames of following the density | still within about 1% |
| H2 vibration from the live dynamics against the curvature of the same energy surface | 5,399 against 5,481 cm-1 (the run is at large amplitude) |
| H2 total energy with the thermostat off | wobbles by 10 meV over 100 fs |
| Argon box, thermostat set to 300 K | mean 298 K |
| Argon box (600 atoms), thermostat off | total energy changes by 0.001 eV in 1.3 ps |
| Drawn nuclei against simulated positions, while running | within half a pixel (rounding) |
| Each atom's drawn cloud centred on its nucleus, while running | median 0.5 px, 90th percentile 1.5 px |
| Running water molecule: brightest part of the cloud against the oxygen nucleus | within 1 px |

A still molecule is now drawn directly from its sampled points, which removes the 3% tightening that the old gliding motion caused.

## Known gaps

- No relativity, so heavy atoms such as gold come out too large, and no spin polarisation.
- The molecular basis is minimal: shapes are right, but ionization energies can be off by a few eV.
- Live quantum forces are limited to molecules of about the size of CO2.
- Electric forces between ions fade out beyond 16 A in large boxes.
- Reactions are slow at this scale. Hydrogen and oxygen burn steadily, not explosively.

## Files

- `index.html` is the built, self-contained page.
- `src/page.html` is the page source: markup, styles, interface and rendering.
- `solver.js` solves one atom or ion.
- `mol.js` solves small molecules and runs their quantum dynamics.
- `gk.js` computes pair forces between atoms from their electron clouds.
- `geom.js` builds the extra molecules and structures from bond lengths, angles and symmetry.
- `src/data.js` holds per-element reference data and precomputed values.
- `src/bio.js` holds the biological structures.
- `build.py` assembles the pieces into `index.html` and fails if the page script does not parse.
- `tests/` holds the accuracy checks described above.

## Build

```bash
python3 build.py
```

Biological structures come from the RCSB Protein Data Bank, whose data is in the public domain: entries 1BNA (DNA), 1EHZ (transfer RNA), 1CRN (crambin), 3I40 (insulin), 1AKI (lysozyme), 4HHB (haemoglobin) and 1A34 (satellite tobacco mosaic virus), and, for the small molecules, the coordinates its chemical component dictionary records from entries 1GU3 (glucose), 1B0U (ATP), 1C1D (NAD), 1LIE (palmitic acid), 1LRI (cholesterol), 3IA3 (haem), 1JB0 (chlorophyll) and 1GFZ (caffeine). `tools/make-bio-data.py` rebuilds `src/bio.js` from the downloaded files.

Element reference data (masses, electronegativities, measured ionization energies and radii) comes from the `periodic-table` npm package, version 0.0.8.
