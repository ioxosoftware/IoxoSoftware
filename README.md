# Atom Terminal

A laboratory for matter at three scales, running entirely in the browser and laid out like a trading terminal.

- **Inside one atom.** Any of the 118 elements or its ions: orbitals, energies and sizes from a real quantum solve, and a zoom that goes five orders of magnitude down to the quarks in one proton.
- **A solved molecule.** Small molecules of hydrogen to neon atoms are solved as a whole, with molecular orbitals, partial charges, dipoles, and nuclei that move under quantum forces.
- **A box of atoms.** Up to 6,000 atoms that condense, crystallise, melt and react under forces computed from their own electron clouds, with rules you can edit.
- **The molecules of life.** Measured structures from the Protein Data Bank: the 20 amino acids, the DNA and RNA bases, ATP, haem, a DNA double helix, proteins from insulin to haemoglobin, and a complete virus particle of 175,440 atoms, plus a bacterium drawn to scale.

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

- Biological structures use atom positions measured by X-ray crystallography. Each atom is drawn with its own solved cloud. The molecule as a whole is not solved, and the large crystal structures contain no hydrogen atoms, so forces are not offered for them. Small ones (the amino acids up to alanine's size) are solved as a whole like any other molecule.

**Estimated from measured data**

- Chemical bonds while forces run: valence from the periodic table, bond strengths and lengths from measured radii, electronegativities and melting points. Bonds form, break and swap partners, with energy tracked through each change.
- Proton and neutron masses, and the stability verdicts, when the constants are changed.

**Illustrative only**

- The motion of the sample points, except the circulation of orbitals with m not equal to 0, which is a real probability current.
- Electrons passing between neighbouring atoms in solids.
- Positions and paths of nucleons, quarks, gluons and photons. Their counts, sizes and properties are real.
- The bacterium. Its size, parts and rough counts are measured; the positions are random and each point stands for a whole molecule, not an atom.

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

One known rendering error remains: in a still molecule the points glide between sampled positions, which draws the cloud about 3% tighter than the true density.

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

Biological structures come from the RCSB Protein Data Bank, whose data is in the public domain: entries 1BNA (DNA), 1EHZ (transfer RNA), 1CRN (crambin), 3I40 (insulin), 1AKI (lysozyme), 4HHB (haemoglobin) and 1A34 (satellite tobacco mosaic virus), and the ideal coordinates of its chemical components for the small molecules.

Element reference data (masses, electronegativities, measured ionization energies and radii) comes from the `periodic-table` npm package, version 0.0.8.
