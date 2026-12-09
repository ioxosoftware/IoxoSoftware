# Atom Terminal

A laboratory for matter at three scales, running entirely in the browser and laid out like a trading terminal.

- **Inside one atom.** Any of the 118 elements or its ions: orbitals, energies and sizes from a real quantum solve, and a zoom that goes five orders of magnitude down to the quarks in one proton.
- **A solved molecule.** Small molecules of hydrogen to neon atoms are solved as a whole, with molecular orbitals, partial charges, dipoles, and nuclei that move under quantum forces.
- **A box of atoms.** Up to 6,000 atoms that condense, crystallise, melt and react under forces computed from their own electron clouds, with rules you can edit.

Open `index.html` in a browser. There is nothing to install and no server.

A three-minute showcase video of the main view is in `demo/atom-terminal-showcase.mp4`.

## What you can do

| Area | What it holds |
|---|---|
| Library (left) | 15 scripted simulations with captions, atoms side by side, 11 molecules, 8 crystals, 8 sandboxes |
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

**Estimated from measured data**

- Chemical bonds while forces run: valence from the periodic table, bond strengths and lengths from measured radii, electronegativities and melting points. Bonds form, break and swap partners, with energy tracked through each change.
- Proton and neutron masses, and the stability verdicts, when the constants are changed.

**Illustrative only**

- The motion of the sample points, except the circulation of orbitals with m not equal to 0, which is a real probability current.
- Electrons passing between neighbouring atoms in solids.
- Positions and paths of nucleons, quarks, gluons and photons. Their counts, sizes and properties are real.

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
- `src/data.js` holds per-element reference data and precomputed values.
- `build.py` assembles the pieces into `index.html` and fails if the page script does not parse.

## Build

```bash
python3 build.py
```

Element reference data (masses, electronegativities, measured ionization energies and radii) comes from the `periodic-table` npm package, version 0.0.8.
