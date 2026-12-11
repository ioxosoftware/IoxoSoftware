# Validation

Atom Terminal computes what it shows. This file says how each engine was checked, against which outside code, how closely it agrees, and where it does not.

One command runs everything:

```
npm test                         # the same as: node tests/validation/run.js
```

It prints one section per area. Every row has the same seven columns: case, quantity, value from this app, reference value, difference, tolerance, result. It exits non-zero if any row fails. The engine areas need only Node (no packages). The page-level area also needs Playwright with Chromium and the built `index.html`.

- `npm run test:engines` leaves the browser area out.
- `npm run test:quick` also skips the slowest cases and says which.
- `npm run test:gate` exits zero when the only failures are known ones listed in `tests/validation/known-failures.json`. That list is empty at present; the two defects it once held are described under "Defects found by this suite, and fixed" below.
- `node tests/validation/run.js --area atoms,files` runs chosen areas. `--failures` prints failing rows only. `--json FILE` and `--md FILE` save every row.

Every row of the current run is in [tests/validation/RESULTS.md](tests/validation/RESULTS.md). The tables below are copied from the same run by `tools/validation-summary.js`.

## Current result

<!-- generated:summary -->
Run of 2026-12-11 with Node v22.23.5.

| area | checks passed | failed | known failures (FAIL*) | reported only | time (s) |
|---|---|---|---|---|---|
| Atoms: radial Kohn-Sham solver in every treatment | 434 | 0 | 0 | 41 | 343 |
| Molecules: energies, orbital energies and dipoles for every method and basis set | 474 | 0 | 0 | 5 | 130 |
| Optimised geometries, vibrational frequencies, infrared intensities, thermochemistry | 321 | 0 | 0 | 0 | 205 |
| Published force fields: energies, forces, crystals and dynamics | 318 | 0 | 0 | 13 | 53 |
| Gordon-Kim pair forces: independent re-evaluation, internal consistency, energy conservation | 109 | 0 | 0 | 14 | 5 |
| Files: parsers and writers against reference readers, round trips | 157 | 0 | 0 | 0 | 2 |
| Engine scripts from development, run whole (behaviour checks; second writing of the comparisons) | 6 | 0 | 0 | 0 | 187 |
| Page level: the built page in a browser (rendering, controls, downloads) | 47 | 0 | 0 | 0 | 489 |
| **all** | **1866** | **0** | **0** | **73** | |
<!-- /generated -->

"Reported only" rows carry a number for the reader and no limit, for example the error of a model against measurement. FAIL* marks a known failure: a defect this suite found in an engine and recorded in `tests/validation/known-failures.json`. They count as failures. There are none in this run; the two defects the list once held are described under [Defects found by this suite, and fixed](#defects-found-by-this-suite-and-fixed).

The same result, table by table, with the row that came closest to its limit:

<!-- generated:tables -->
**Atoms: radial Kohn-Sham solver in every treatment**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Exchange-correlation functionals, point by point (hartree) | 6 | 0 | 0 | 0 | 0.1% of its limit: exchange + PW92, largest \|difference\| / (1 + \|reference\|), all three (2.1e-9 against <= 2e-6) |
| 2. One-electron ions against closed formulas (hartree) | 27 | 0 | 0 | 0 | 20% of its limit: Z = 118 (Og), non-relativistic 1s 2s 2p 3d (worst of 4) (5.6e-6 against <= 2.78e-5) |
| 3. Treatment options off: the original solver, bit for bit | 1 | 0 | 0 | 0 | - |
| 4. Non-relativistic total and orbital energies: paired (LDA) and spin-polarised (LSDA), VWN5 (hartree) | 100 | 0 | 0 | 0 | 83% of its limit: U LDA, total energy (1.1e-4 against <= 1.33e-4) |
| 5. Scalar-relativistic and non-relativistic energies with PW92 correlation, paired and spin-polarised (hartree) | 224 | 0 | 0 | 0 | 50% of its limit: Hg LDA *400, relativistic shift of the total energy (1.2e-2 against <= 2.42e-2) |
| 6. Every scalar-relativistic level of Ne, Xe, Au, U and Og in a fixed potential (hartree) | 10 | 0 | 0 | 0 | 43% of its limit: Og, largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) (4.3e-1 against <= 1e0) |
| 13. Levels in the tail-corrected potentials of the treatment the page opens with (spin-polarised, scalar-relativistic, Latter tail; hartree) | 24 | 0 | 0 | 4 | 6.2% of its limit: Au, spin-down, largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) (6.2e-2 against <= 1e0) |
| 14. The original integrator (both treatment switches off) against the newer one, same model with the tail correction (hartree) | 8 | 0 | 0 | 0 | 80% of its limit: Ne, total energy: original integrator against newer one (5.1e-4 against <= 6.41e-4) |
| 7. What "scalar-relativistic" leaves out: shifts against the four-component equation (hartree) | 4 | 0 | 0 | 2 | 59% of its limit: Ne, relativistic shift of the 1s level (1.2e-3 against <= 2.03e-3) |
| 8. Negative ions (eV) | 14 | 0 | 0 | 1 | 84% of its limit: F- LDA, electron affinity E(atom) - E(ion), ion held by the Latter tail (2.1e-1 against <= 2.5e-1) |
| 9. Convergence of every element and ion in every treatment | 4 | 0 | 0 | 0 | - |
| 10. First ionisation energy against measurement: accuracy statistics, not pass/fail (eV) | 0 | 0 | 0 | 34 | - |
| 11. Trends the treatments must reproduce | 6 | 0 | 0 | 0 | - |
| 12. The ionisation energies stored in the page for each treatment equal what the solver computes now (eV) | 6 | 0 | 0 | 0 | 83% of its limit: paired, non-relativistic (LDA), stored value against recomputation, Z 2 to 118 (original integrator, as stored)  (5.0e-3 against <= 6e-3) |

**Molecules: energies, orbital energies and dipoles for every method and basis set**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Coverage: every method with every basis set, closed shell and open shell | 5 | 0 | 0 | 0 | - |
| 2. Hartree-Fock: total energy (hartree), orbital energies (hartree), dipole (debye) | 144 | 0 | 0 | 0 | 5.6% of its limit: PH3 / 3-21g, 19 functions, dipole moment (2.8e-5 against <= 5e-4) |
| 2. DFT LDA: total energy (hartree), orbital energies (hartree), dipole (debye) | 58 | 0 | 0 | 2 | 68% of its limit: H2O / def2-svp, 24 functions, total energy on the engine's default grid against a near-converged grid (PySCF l (3.4e-5 against <= 5e-5) |
| 2. DFT PBE: total energy (hartree), orbital energies (hartree), dipole (debye) | 89 | 0 | 0 | 0 | 78% of its limit: H2O / def2-svp, 24 functions, total energy on the engine's default grid against a near-converged grid (PySCF l (3.9e-5 against <= 5e-5) |
| 2. DFT B3LYP: total energy (hartree), orbital energies (hartree), dipole (debye) | 80 | 0 | 0 | 0 | 78% of its limit: CH4 / 6-31g, 17 functions, total energy on the engine's default grid against a near-converged grid (PySCF l (3.9e-5 against <= 5e-5) |
| 2. MP2: total energy (hartree), orbital energies (hartree), dipole (debye) | 80 | 0 | 0 | 0 | 4.0% of its limit: H2O / sto-3g, 7 functions, orbital energies, occupied and empty (worst of 7) (8.1e-7 against <= 2e-5) |
| 3. The original STO-3G path is unchanged | 9 | 0 | 0 | 0 | 0.4% of its limit: H2O, general engine with STO-3G from the Basis Set Exchange against the original path (4.2e-7 against <= 1e-4) |
| 4. Internal consistency: the sampled electron cloud and the dynamics | 9 | 0 | 0 | 3 | 53% of its limit: H2O, electrons in the Hartree-Fock density integrated on a 0.12 bohr grid (1.6e-2 against <= 3e-2) |

**Optimised geometries, vibrational frequencies, infrared intensities, thermochemistry**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Forces at a distorted start, and the optimised structure (hartree, bohr; distances in angstrom) | 96 | 0 | 0 | 0 | 84% of its limit: HF MP2/6-31g*, force components at the starting geometry (worst of 6) (8.4e-6 against <= 1e-5) |
| 2. Harmonic frequencies (cm-1) and infrared intensities (km/mol) | 68 | 0 | 0 | 0 | 26% of its limit: HF HF/def2-svp, frequencies at the reference geometry, same masses (worst of 1) (2.6e-1 against <= 1e0) |
| 3. Thermochemistry at 298.15 K and 101325 Pa (hartree; entropy and heat capacity in hartree per kelvin) | 144 | 0 | 0 | 0 | 11% of its limit: H2O2 HF/6-31g, entropy S (3.4e-9 against <= 3e-8) |
| 4. Rotational symmetry numbers | 13 | 0 | 0 | 0 | - |

**Published force fields: energies, forces, crystals and dynamics**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Energies (eV) and forces (eV/A) of test configurations | 83 | 0 | 0 | 0 | 47% of its limit: eamfs-Fe-bcc (eam-fe, 250 atoms), force components; largest force 4.2 (worst of 750) (9.8e-4 against <= 2.09e-3) |
| 2. Force is minus the slope of the energy (eV/A) | 32 | 0 | 0 | 0 | 4.8% of its limit: eam-Al-fcc (eam-al, 256 atoms), force against -dE/dx (worst of 6) (1.9e-7 against <= 3.99e-6) |
| 3. Perfect crystals: lattice constant (A) and cohesive energy per atom (eV) at the energy minimum | 68 | 0 | 0 | 13 | 88% of its limit: lj3-Ne-fcc (lj-opls), lattice constant (4.4e-6 against <= 5e-6) |
| 4. Complementary error function of the Coulomb sum | 1 | 0 | 0 | 0 | 10% of its limit: erfc(x), 12 values of x from 0 to 6, relative error (worst of 12) (1.0e-13 against <= 1e-12) |
| 5. Catalogue: every model carries its citation and limits | 15 | 0 | 0 | 0 | - |
| 6. Molecular dynamics, thermostat off: the same start integrated here and by LAMMPS | 79 | 0 | 0 | 0 | 39% of its limit: eam-fbd Cu (256 atoms, 200 steps of 2 fs, about 600 K), total energy after the run (eV) (1.1e-6 against <= 2.83e-6) |
| 7. Energy conservation with the thermostat off, every model | 34 | 0 | 0 | 0 | 95% of its limit: sw-mw water (216 atoms, 2000 steps of 5 fs at 239 K), largest departure from the starting energy (1.9e-3 against <= 2e-3) |
| 8. Thermostat, units and atom reordering | 6 | 0 | 0 | 0 | 47% of its limit: Langevin thermostat, argon, mean temperature over 1,500 steps, target 40 K (9.4e-1 against <= 2e0) |

**Gordon-Kim pair forces: independent re-evaluation, internal consistency, energy conservation**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Pair energies against an independent evaluation of the same model (hartree) | 76 | 0 | 0 | 13 | 89% of its limit: Ne Kr, force between table points against the slope of the reference energy: worst, at  (4.6e-5 against <= 5.15e-5) |
| 2. Internal consistency of the pair tables | 25 | 0 | 0 | 1 | 89% of its limit: Ar Ar, largest relative jump of the energy / of the force across a table point (8.9e-9 against <= 1e-8) |
| 3. Energy conservation with Gordon-Kim tables from the real atoms, thermostat off | 8 | 0 | 0 | 0 | 9.5% of its limit: diagnosis: the same cluster, tables altered here to meet q1 q2 / R smoothly (216 atoms, 1500 steps of 0.48 fs at 477 K), largest departure from the starting energy (1.9e-4 against <= 2e-3) |

**Files: parsers and writers against reference readers, round trips**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 1. Readers against reference readers (positions in angstrom) | 81 | 0 | 0 | 0 | 37% of its limit: mol V3000 sulfate, largest position error; 5 atoms, charges, 4 bonds (7.3e-5 against <= 2e-4) |
| 2. Format detection | 3 | 0 | 0 | 0 | - |
| 3. Round trips: write with io.js, read back with io.js | 18 | 0 | 0 | 0 | - |
| 4. Density and orbital grids, cube and Molden files from the molecule solver | 4 | 0 | 0 | 0 | - |
| 5. Damaged and foreign input | 1 | 0 | 0 | 0 | - |
| 6. Embedded element tables | 4 | 0 | 0 | 0 | - |
| 7. What the importer says about a structure | 6 | 0 | 0 | 0 | - |
| 8. Edge cases | 9 | 0 | 0 | 0 | - |
| 9. Files written by io.js, read back by reference programs | 31 | 0 | 0 | 0 | - |

**Engine scripts from development, run whole (behaviour checks; second writing of the comparisons)**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| Scripts run to the end and report no failure | 6 | 0 | 0 | 0 | - |

**Page level: the built page in a browser (rendering, controls, downloads)**

| table | passed | failed | FAIL* | reported | row closest to its limit |
|---|---|---|---|---|---|
| 0. Prerequisites | 3 | 0 | 0 | 0 | - |
| 1. Sampled atom clouds against exact values (the page's own sampler, 300,000 points; bohr) | 10 | 0 | 0 | 0 | 28% of its limit: Fe, all 26 electrons, <r> (1.1e-3 against <= 4e-3) |
| 2. Pair dynamics in the page (argon box) | 2 | 0 | 0 | 0 | 6.7% of its limit: 40 argon atoms, thermostat at 300 K, mean temperature over 12 readings (K) (3.0e+0 against <= 4.5e1) |
| 3. Is what is drawn where the simulation says it is? (screen pixels) | 24 | 0 | 0 | 0 | 74% of its limit: water, running, reading 1, nuclei, worst error (7.4e-1 against <= 1e0) |
| 4. Feature scripts: every control drives its engine and shows its numbers | 8 | 0 | 0 | 0 | - |
<!-- /generated -->

## What a check is here

Three kinds of evidence are used, in this order of strength.

1. **A reference code.** The same model is solved by an established program and the two numbers are compared. The reference values are stored as JSON files. Each file is written by a generator script in `tools/` and records the versions of the packages that produced it. No reference value was typed in.
2. **A closed formula or an exact property.** Hydrogen-like levels, the Dirac energy of an s level, force equal to minus the slope of the energy, energy conservation with the thermostat off.
3. **The engine as it was.** Where new options were added to an engine, the old path must give the old numbers bit for bit.

Tolerances are stated in every row and explained in a note under each table. Where a tolerance is wide, the note says whether the reason is the reference (a finite basis, a coarse grid) or an approximation in this app.

Model error is a separate matter from numerical error. Whether the local density approximation gives the right ionisation energy, or the Tersoff model the right diamond, is a property of the published model. This suite checks that the app evaluates each published model correctly. Table 10 of the atoms area is the one place where a model is compared with measurement, and it is reported as statistics, not as pass or fail.

## Reference codes and versions

| area | reference file | generator | reference code |
|---|---|---|---|
| atoms | `tests/atomphys-ref-pyscf.json` | `tools/atomphys-ref-pyscf.py` | PySCF 2.15.1 with libxc 7.1.2: spherically averaged Kohn-Sham atoms in a large even-tempered basis; point values of the functionals; four-component Dirac-Kohn-Sham for He and Ne |
| atoms | `tests/atomphys-ref-gpaw.json` | `tools/atomphys-ref-gpaw.py` | GPAW 26.11.0 all-electron atom (`gpaw.atom.aeatom`): scalar-relativistic and non-relativistic, paired and spin-polarised |
| atoms | `tests/atomphys-ref-scipy.json` | `tools/atomphys-ref-scipy.py` | SciPy 1.18.1: the scalar-relativistic radial equation integrated independently with DOP853 |
| atoms | `tests/atomphys-baseline.json` | `tools/atomphys-baseline.js` | `solver.js` at commit 8f413ef, before the treatment options |
| molecules | `tests/molchem-ref.json` | `tools/molchem-ref.py` | PySCF 2.15.1 (libcint integrals, libxc functionals); basis sets from basis_set_exchange 0.12 |
| molecules | `tests/molchem-baseline.json` | `tools/molchem-baseline.js` | `mol.js` at commit 40e47ba, before the general engine |
| vibrations | `tests/molopt-ref.json` | `tools/molopt-ref.py` | PySCF 2.15.1 gradients, Hessians and thermochemistry; geomeTRIC 1.1.1 optimiser |
| force fields | `tests/forcefield-ref.json` | `tools/forcefield-ref.py` | LAMMPS 22 Jul 2025 (PyPI wheel 2025.7.22.4.0), reading the potential files shipped with it and with moltemplate 2.23.0 |
| force fields | `tests/validation/ref/md-lammps.json` | `tools/validation-ref-md.py` | the same LAMMPS: trajectories with `fix nve` |
| Gordon-Kim | `tests/validation/ref/gordon-kim.json` | `tools/validation-ref-gk.py` | an independent evaluation of the model with libxc 7.1.2 energy densities and SciPy and NumPy quadrature (no packaged Gordon-Kim program exists on PyPI) |
| files | `tests/io-fixtures/reference.json` and 66 fixture files | `tools/io-make-reference.py` | ASE 3.30.0, gemmi 0.7.5, Biopython 1.88, RDKit 2026.09.3, PySCF 2.15.1 |
| files | `tests/validation/ref/io-writers.json` | `tools/io-check-writers.py` | the same programs, reading the files `io.js` writes |

`tests/validation/ref/MANIFEST.json` lists every reference file with its generator, package versions, size and SHA-256.

## Atoms

Engine: `solver.js`, the radial Kohn-Sham solver, in four treatments: paired non-relativistic (LDA), spin-polarised (LSDA), scalar-relativistic, and both together.

What is checked:

- The exchange-correlation functionals point by point against libxc.
- One-electron ions against the Schroedinger and Dirac formulas, Z = 1 to 118.
- With every option off, the original solver bit for bit: 588 atoms and ions.
- Non-relativistic total and orbital energies against PySCF, 24 elements from He to U.
- Scalar-relativistic and non-relativistic energies, and the relativistic shift, against GPAW: 34 atoms and ions of 29 elements from He to Og.
- Every level of Ne, Xe, Au, U and Og in a fixed potential against an independent SciPy integration.
- The occupied levels of He, Na, Fe and Au in the tail-corrected spin-up and spin-down potentials of the treatment the page opens with, against the same SciPy integration (table 13). These are the orbital energies the page shows.
- The original integrator, which the page uses when both treatment switches are off, against the newer one (table 14).
- The relativistic shift of He and Ne against the four-component Dirac-Kohn-Sham equation.
- Electron affinities against PySCF.
- Convergence of all 118 elements, three charges, four treatments.
- First ionisation energies against the measured values the page ships: statistics only.
- The per-treatment ionisation energies stored in the page against a fresh calculation.

<!-- generated:atoms -->
*1. Exchange-correlation functionals, point by point (hartree)* Reference: libxc through pyscf 2.15.1 (lda_x, lda_c_vwn, lda_c_pw); 50 densities, rs 0.01 to 200, polarisation 0 to 1.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| exchange + VWN5 | energy per electron (worst of 50) | -0.004045723209 | -0.004045723237 | 2.8e-11 | <= 1.18e-5 | pass |
|  | potential, spin up and spin down (worst of 90) | -0.005338707854 | -0.00533870791 | 5.5e-11 | <= 1.56e-5 | pass |
|  | largest \|difference\| / (1 + \|reference\|), all three | 5.510421e-11 | 0 | 5.5e-11 | <= 2e-7 | pass |
| exchange + PW92 | energy per electron (worst of 50) | -55.09846209 | -55.09846209 | 6.8e-10 | <= 1.18e-4 | pass |
|  | potential, spin up and spin down (worst of 90) | -28.91662427 | -28.91662428 | 8.3e-9 | <= 1.56e-4 | pass |
|  | largest \|difference\| / (1 + \|reference\|), all three | 2.065690e-9 | 0 | 2.1e-9 | <= 2e-6 | pass |

*2. One-electron ions against closed formulas (hartree)* Reference: -Z^2/2n^2 (Schroedinger) and the Dirac energy of an s level with a point nucleus; no reference code needed. Selected rows; 27 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Z = 1 (H) | non-relativistic 1s 2s 2p 3d (worst of 4) | -0.1250000001 | -0.125 | 1.4e-10 | <= 2e-9 | pass |
|  | scalar-relativistic 1s against Dirac | -0.5000066566 | -0.5000066566 | 3.9e-13 | <= 2e-8 | pass |
|  | scalar-relativistic 2s against Dirac | -0.1250020802 | -0.1250020802 | 1.9e-12 | <= 2e-8 | pass |
| Z = 79 (Au) | non-relativistic 1s 2s 2p 3d (worst of 4) | -780.1250023 | -780.125 | 2.3e-6 | <= 1.25e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -3434.586775 | -3434.586775 | 5.3e-9 | <= 1.25e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -879.2295288 | -879.2295288 | 8.4e-9 | <= 1.25e-4 | pass |
| Z = 118 (Og) | non-relativistic 1s 2s 2p 3d (worst of 4) | -1740.500006 | -1740.5 | 5.6e-6 | <= 2.78e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -9230.626712 | -9230.6267 | 1.2e-5 | <= 2.78e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -2470.112002 | -2470.112001 | 8.4e-7 | <= 2.78e-4 | pass |

*3. Treatment options off: the original solver, bit for bit* Reference: solver.js at commit 8f413ef (tools/atomphys-baseline.js).

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 588 atoms and ions, Z 1 to 118, charges -1, 0, +1 | total energy, iteration count, every orbital energy and radius, checksum of every orbital density (17818 numbers) | identical | identical | 0 | 0 (bit for bit) | pass |

*4. Non-relativistic total and orbital energies: paired (LDA) and spin-polarised (LSDA), VWN5 (hartree)* Reference: PySCF spherically averaged Kohn-Sham atoms in a large uncontracted even-tempered basis, pyscf 2.15.1. Selected rows; 100 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He LDA | total energy | -2.834835623 | -2.834835624 | 6.8e-10 | <= 5.01e-6 | pass |
|  | occupied orbital energies (worst of 2) | -0.5704250224 | -0.5704247238 | 3.0e-7 | <= 5.03e-6 | pass |
| N LSDA | total energy | -54.13679866 | -54.1367986 | 5.7e-8 | <= 5.27e-6 | pass |
|  | occupied orbital energies (worst of 5) | -13.93055944 | -13.93055818 | 1.3e-6 | <= 5.54e-6 | pass |
| Ne LDA | total energy | -128.2334813 | -128.2334809 | 3.5e-7 | <= 5.64e-6 | pass |
|  | occupied orbital energies (worst of 6) | -30.3058548 | -30.30585465 | 1.4e-7 | <= 6.28e-6 | pass |
| Fe LSDA | total energy | -1261.223291 | -1261.223288 | 2.6e-6 | <= 1.13e-5 | pass |
|  | occupied orbital energies (worst of 14) | -254.20366 | -254.2036618 | 1.9e-6 | <= 1.76e-5 | pass |
| Xe LDA | total energy | -7228.856114 | -7228.856088 | 2.6e-5 | <= 4.11e-5 | pass |
|  | occupied orbital energies (worst of 22) | -1208.688988 | -1208.688986 | 1.8e-6 | <= 7.73e-5 | pass |
| Au LDA | total energy | -17860.79097 | -17860.79092 | 5.6e-5 | <= 9.43e-5 | pass |
|  | occupied orbital energies (worst of 28) | -2683.508237 | -2683.508235 | 1.7e-6 | <= 1.84e-4 | pass |
| Au LSDA | total energy | -17860.7966 | -17860.79655 | 5.6e-5 | <= 9.43e-5 | pass |
|  | occupied orbital energies (worst of 27) | -22.07673288 | -22.07673166 | 1.2e-6 | <= 1.84e-4 | pass |
| U LDA | total energy | -25658.41794 | -25658.41783 | 1.1e-4 | <= 1.33e-4 | pass |
|  | occupied orbital energies (worst of 36) | -3689.355129 | -3689.355116 | 1.3e-5 | <= 2.62e-4 | pass |

*5. Scalar-relativistic and non-relativistic energies with PW92 correlation, paired and spin-polarised (hartree)* Reference: GPAW all-electron atom (gpaw.atom.aeatom), gpaw 26.11.0. Selected rows; 224 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Ne LDA | total energy, scalar-relativistic | -128.3748641 | -128.3748621 | 2.0e-6 | <= 8.42e-6 | pass |
|  | total energy, non-relativistic | -128.2299172 | -128.229915 | 2.2e-6 | <= 8.41e-6 | pass |
|  | relativistic shift of the total energy | -0.1449469135 | -0.1449471055 | 1.9e-7 | <= 4.9e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -30.34743868 | -30.34743763 | 1.1e-6 | <= 7.57e-6 | pass |
| Ar LDA | total energy, scalar-relativistic | -527.8091936 | -527.809187 | 6.5e-6 | <= 2.84e-5 | pass |
|  | total energy, non-relativistic | -525.9397935 | -525.9397846 | 8.9e-6 | <= 2.83e-5 | pass |
|  | relativistic shift of the total energy | -1.869400137 | -1.869402449 | 2.3e-6 | <= 3.94e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -114.3030733 | -114.3030707 | 2.6e-6 | <= 1.56e-5 | pass |
| Fe LSDA *16 | total energy, scalar-relativistic | -1270.318176 | -1270.317843 | 3.3e-4 | <= 1.05e-3 | pass |
|  | total energy, non-relativistic | -1261.212957 | -1261.212571 | 3.9e-4 | <= 1.04e-3 | pass |
|  | relativistic shift of the total energy | -9.105218632 | -9.10527144 | 5.3e-5 | <= 1.84e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -256.6076423 | -256.6074857 | 1.6e-4 | <= 4.87e-4 | pass |
| Xe LDA *16 | total energy, scalar-relativistic | -7441.362072 | -7441.360671 | 1.4e-3 | <= 5.99e-3 | pass |
|  | total energy, non-relativistic | -7228.834171 | -7228.832387 | 1.8e-3 | <= 5.82e-3 | pass |
|  | relativistic shift of the total energy | -212.5279012 | -212.5282838 | 3.8e-4 | <= 4.25e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 11) | -1261.818235 | -1261.817584 | 6.5e-4 | <= 2.46e-3 | pass |
| Au LSDA *67 | total energy, scalar-relativistic | -19001.37005 | -19001.35651 | 1.4e-2 | <= 6.35e-2 | pass |
|  | total energy, non-relativistic | -17860.76297 | -17860.74623 | 1.7e-2 | <= 5.97e-2 | pass |
|  | relativistic shift of the total energy | -1140.60708 | -1140.610283 | 3.2e-3 | <= 2.28e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 27) | -2966.538667 | -2966.532637 | 6.0e-3 | <= 2.57e-2 | pass |
| U LSDA *400 | total energy, scalar-relativistic | -27965.1544 | -27965.0203 | 1.3e-1 | <= 5.6e-1 | pass |
|  | total energy, non-relativistic | -25658.4368 | -25658.29837 | 1.4e-1 | <= 5.14e-1 | pass |
|  | relativistic shift of the total energy | -2306.717607 | -2306.721926 | 4.3e-3 | <= 4.61e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 34) | -4263.818767 | -4263.759992 | 5.9e-2 | <= 2.26e-1 | pass |
| Og LDA *400 | total energy, scalar-relativistic | -54465.23599 | -54465.07663 | 1.6e-1 | <= 1.09e0 | pass |
|  | total energy, non-relativistic | -46316.38994 | -46316.15803 | 2.3e-1 | <= 9.27e-1 | pass |
|  | relativistic shift of the total energy | -8148.846056 | -8148.9186 | 7.3e-2 | <= 1.63e-1 | pass |
|  | scalar-relativistic orbital energies (worst of 19) | -8301.061154 | -8300.999778 | 6.1e-2 | <= 4.38e-1 | pass |

*6. Every scalar-relativistic level of Ne, Xe, Au, U and Og in a fixed potential (hartree)* Reference: independent solution of the second-order Koelling-Harmon equation with SciPy DOP853, scipy 1.18.1; same potential (stored in the file), same speed of light.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Ne | levels 1s to 2p, absolute (worst of 3) | -1.327431267 | -1.327431268 | 6.8e-10 | <= 4.03e-7 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.005979545085 | 0 | 6.0e-3 | <= 1e0 | pass |
| Xe | levels 1s to 5p, absolute (worst of 11) | -1261.818099 | -1261.818098 | 1.6e-7 | <= 1.27e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.03826911827 | 0 | 3.8e-2 | <= 1e0 | pass |
| Au | levels 1s to 6s, absolute (worst of 14) | -2966.539299 | -2966.539299 | 5.6e-8 | <= 2.98e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.06199955608 | 0 | 6.2e-2 | <= 1e0 | pass |
| U | levels 1s to 7s, absolute (worst of 18) | -4263.827513 | -4263.827513 | 3.5e-7 | <= 4.27e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.07279151336 | 0 | 7.3e-2 | <= 1e0 | pass |
| Og | levels 1s to 7p, absolute (worst of 19) | -8301.060959 | -8301.060928 | 3.0e-5 | <= 8.31e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.4308004907 | 0 | 4.3e-1 | <= 1e0 | pass |

*7. What "scalar-relativistic" leaves out: shifts against the four-component equation (hartree)* Reference: PySCF four-component Dirac-Kohn-Sham in an uncontracted cc-pVTZ basis, pyscf 2.15.1.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He | relativistic shift of the total energy | -1.310134e-4 | -1.295047e-4 | 1.5e-6 | <= 3.89e-6 | pass |
|  | relativistic shift of the 1s level | -1.789531e-5 | -1.519906e-5 | 2.7e-6 | <= 5.76e-6 | pass |
|  | for comparison: spin-free one-electron X2C shift (PySCF) | -1.310134e-4 | -1.026212e-4 | 2.8e-5 | - | info |
| Ne | relativistic shift of the total energy | -0.1449476088 | -0.1443627657 | 5.8e-4 | <= 4.33e-3 | pass |
|  | relativistic shift of the 1s level | -0.04166843294 | -0.04047687458 | 1.2e-3 | <= 2.03e-3 | pass |
|  | for comparison: spin-free one-electron X2C shift (PySCF) | -0.1449476088 | -0.136706969 | 8.2e-3 | - | info |

*8. Negative ions (eV)* Reference: PySCF with aug-cc-pV5Z, pyscf 2.15.1.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| F- | plain LDA does not bind the tenth electron: reported as unbound, not returned as a solution | ok=false, unbound=true | ok=false, unbound=true | none | exact | pass |
| H- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 1.726 | 1.834 | 1.1e-1 | <= 2.5e-1 | pass |
| H- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 0.828 | 0.936 | 1.1e-1 | <= 2.5e-1 | pass |
| O- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.116 | 3.294 | 1.8e-1 | <= 2.5e-1 | pass |
| O- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 2.025 | 2.131 | 1.1e-1 | <= 2.5e-1 | pass |
| F- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 4.331 | 4.544 | 2.1e-1 | <= 2.5e-1 | pass |
| F- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.935 | 4.149 | 2.1e-1 | <= 2.5e-1 | pass |
| S- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 2.844 | 3.026 | 1.8e-1 | <= 2.5e-1 | pass |
| S- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 2.244 | 2.424 | 1.8e-1 | <= 2.5e-1 | pass |
| Cl- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.905 | 4.099 | 1.9e-1 | <= 2.5e-1 | pass |
| Cl- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.706 | 3.900 | 1.9e-1 | <= 2.5e-1 | pass |
| Br- LDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.690 | 3.873 | 1.8e-1 | <= 2.5e-1 | pass |
| Br- LSDA | electron affinity E(atom) - E(ion), ion held by the Latter tail | 3.528 | 3.711 | 1.8e-1 | <= 2.5e-1 | pass |
| F- | spread of the reference itself over four basis sets (total energy) | 0.266 | - | - | - | info |
| Cl-, Br- | hold their electron in the plain functional and are solved | true, true | true, true | none | exact | pass |

*9. Convergence of every element and ion in every treatment* Reference: none: each run must converge, or report a negative ion as unbound.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| non-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (169 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| spin-polarised | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (170 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| scalar-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (189 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| spin-polarised + scalar-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (192 negative ions reported unbound) | all converge | 0 | 0 failures | pass |

*10. First ionisation energy against measurement: accuracy statistics, not pass/fail (eV)* Reference: the measured first ionisation energies the page ships (src/data.js, column 3).

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| paired, non-relativistic (LDA) | mean \|computed - measured\| over 103 elements | 0.713 | - | - | - | info |
|  | median \|error\| | 0.454 | - | - | - | info |
|  | root mean square error | 1.033 | - | - | - | info |
|  | mean signed error (computed - measured) | -0.140 | - | - | - | info |
|  | largest error: Ir | 4.40 | 8.97 | 4.6e+0 | - | info |
|  | mean \|error\| by rows of the table: Z 1-18 / Z 19-54 / Z 55-86 / Z 87+ | 0.78 / 0.55 / 0.80 / 0.81 | - | - | - | info |
| spin-polarised (LSDA) | mean \|computed - measured\| over 103 elements | 0.579 | - | - | - | info |
|  | median \|error\| | 0.287 | - | - | - | info |
|  | root mean square error | 0.870 | - | - | - | info |
|  | mean signed error (computed - measured) | -0.270 | - | - | - | info |
|  | largest error: Ir | 5.10 | 8.97 | 3.9e+0 | - | info |
|  | mean \|error\| by rows of the table: Z 1-18 / Z 19-54 / Z 55-86 / Z 87+ | 0.26 / 0.29 / 0.78 / 1.15 | - | - | - | info |
| scalar-relativistic | mean \|computed - measured\| over 103 elements | 0.588 | - | - | - | info |
|  | median \|error\| | 0.506 | - | - | - | info |
|  | root mean square error | 0.752 | - | - | - | info |
|  | mean signed error (computed - measured) | 0.338 | - | - | - | info |
|  | largest error: O | 16.59 | 13.62 | 3.0e+0 | - | info |
|  | mean \|error\| by rows of the table: Z 1-18 / Z 19-54 / Z 55-86 / Z 87+ | 0.78 / 0.53 / 0.60 / 0.49 | - | - | - | info |
| spin-polarised + scalar-relativistic | mean \|computed - measured\| over 103 elements | 0.314 | - | - | - | info |
|  | median \|error\| | 0.241 | - | - | - | info |
|  | root mean square error | 0.405 | - | - | - | info |
|  | mean signed error (computed - measured) | 0.232 | - | - | - | info |
|  | largest error: Bi | 8.65 | 7.29 | 1.4e+0 | - | info |
|  | mean \|error\| by rows of the table: Z 1-18 / Z 19-54 / Z 55-86 / Z 87+ | 0.25 / 0.33 / 0.36 / 0.25 | - | - | - | info |
| H | LDA / LSDA / relativistic / both | 13.61 / 13.61 / 13.61 / 13.61 | 13.60 | - | - | info |
| He | LDA / LSDA / relativistic / both | 26.49 / 24.30 / 26.49 / 24.30 | 24.59 | - | - | info |
| N | LDA / LSDA / relativistic / both | 13.74 / 15.00 / 13.73 / 15.00 | 14.53 | - | - | info |
| O | LDA / LSDA / relativistic / both | 16.60 / 13.90 / 16.59 / 13.89 | 13.62 | - | - | info |
| Fe | LDA / LSDA / relativistic / both | 6.37 / 8.04 / 6.84 / 8.15 | 7.90 | - | - | info |
| Cu | LDA / LSDA / relativistic / both | 8.18 / 8.39 / 8.43 / 8.63 | 7.73 | - | - | info |
| Au | LDA / LSDA / relativistic / both | 7.61 / 7.76 / 9.77 / 9.92 | 9.23 | - | - | info |
| Hg | LDA / LSDA / relativistic / both | 9.01 / 8.82 / 11.04 / 10.87 | 10.44 | - | - | info |
| Pb | LDA / LSDA / relativistic / both | 6.93 / 7.26 / 6.83 / 7.16 | 7.42 | - | - | info |
| U | LDA / LSDA / relativistic / both | 4.97 / 4.43 / 5.57 / 5.87 | 6.19 | - | - | info |

*11. Trends the treatments must reproduce* Reference: the measured ionisation energies shipped in src/data.js; the direction of each effect is textbook physics.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| gold | relativity contracts the 6s shell by more than 10% (mean radius, A) | 1.753 -> 1.501 (-14.4%) | shrinks by > 10% | 14.4% | > 10% | pass |
|  | and brings the ionisation energy closer to the measured 9.226 eV | 7.61 -> 9.92 | 9.226 | 0.69 | < 1.62 | pass |
| mercury | relativity contracts the 6s shell by more than 10% (mean radius, A) | 1.627 -> 1.417 (-12.9%) | shrinks by > 10% | 12.9% | > 10% | pass |
|  | and brings the ionisation energy closer to the measured 10.438 eV | 9.01 -> 10.87 | 10.438 | 0.43 | < 1.43 | pass |
| nitrogen and oxygen | spin polarisation restores IE(N) > IE(O), which the paired treatment gets backwards (eV) | paired 13.74 / 16.60, spin 15.00 / 13.90 | 14.534 / 13.618 | - | order | pass |
| all elements | both options together give the smallest mean error (eV): paired / spin / relativistic / both | 0.713 / 0.579 / 0.588 / 0.314 | both is smallest | - | smallest | pass |

*12. The ionisation energies stored in the page for each treatment equal what the solver computes now (eV)* Reference: recomputed here with solver.js; stored values are rounded to 0.01 eV.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| paired, non-relativistic (LDA) | stored value against recomputation, Z 2 to 118 (original integrator, as stored) (worst of 117) | 8.5600 | 8.5550 | 5.0e-3 | <= 6e-3 | pass |
| spin-polarised (LSDA) | stored value against recomputation, Z 2 to 118 (worst of 117) | 8.6900 | 8.6950 | 5.0e-3 | <= 6e-3 | pass |
| scalar-relativistic | stored value against recomputation, Z 2 to 118 (worst of 117) | 8.5200 | 8.5150 | 5.0e-3 | <= 6e-3 | pass |
| spin-polarised + scalar-relativistic | stored value against recomputation, Z 2 to 118 (worst of 117) | 6.4000 | 6.3950 | 5.0e-3 | <= 6e-3 | pass |
| paired: the two integrators of the solver against each other | ionisation energy from the original integrator against the newer one, Z 2 to 118 (worst of 117) | 9.5262 | 9.5277 | 1.6e-3 | <= 2e-3 | pass |
| hydrogen | stored value (all four treatments) against the one-electron level solved without a functional (worst of 4) | 13.6100 | 13.6057 | 4.3e-3 | <= 6e-3 | pass |

*13. Levels in the tail-corrected potentials of the treatment the page opens with (spin-polarised, scalar-relativistic, Latter tail; hartree)* Reference: the same independent SciPy DOP853 solution, scipy 1.18.1; spin-up and spin-down potentials stored in the file.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He, spin-up | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 1s, absolute (worst of 1) | -0.7600412265 | -0.7600412263 | 2.1e-10 | <= 1.08e-7 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.001991270228 | 0 | 2.0e-3 | <= 1e0 | pass |
| He, spin-down | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 1s, absolute (worst of 1) | -0.7600412265 | -0.7600412263 | 2.1e-10 | <= 1.08e-7 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.001991270228 | 0 | 2.0e-3 | <= 1e0 | pass |
| Na, spin-up | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 3s, absolute (worst of 4) | -37.80235102 | -37.80235101 | 1.7e-9 | <= 4.78e-7 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.006465125498 | 0 | 6.5e-3 | <= 1e0 | pass |
| Na, spin-down | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 2p, absolute (worst of 3) | -37.80102778 | -37.80102778 | 2.0e-9 | <= 4.78e-7 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.004174675838 | 0 | 4.2e-3 | <= 1e0 | pass |
| Fe, spin-up | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 4s, absolute (worst of 7) | -256.6516458 | -256.6516458 | 9.2e-9 | <= 2.67e-6 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.009708597745 | 0 | 9.7e-3 | <= 1e0 | pass |
| Fe, spin-down | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 4s, absolute (worst of 7) | -256.6509084 | -256.6509084 | 9.6e-9 | <= 2.67e-6 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.009905469701 | 0 | 9.9e-3 | <= 1e0 | pass |
| Au, spin-up | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 6s, absolute (worst of 14) | -2966.582486 | -2966.582486 | 5.6e-8 | <= 2.98e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.0614772509 | 0 | 6.1e-2 | <= 1e0 | pass |
| Au, spin-down | the stored potential is the one the solver gives now: largest relative difference | 0 | 0 | 0 | <= 1e-9 | pass |
|  | occupied levels 1s to 5d, absolute (worst of 13) | -2966.581906 | -2966.581906 | 5.6e-8 | <= 2.98e-5 | pass |
|  | largest \|difference\| / (1e-7 Ha + 1e-8 \|E\|) | 0.061864852 | 0 | 6.2e-2 | <= 1e0 | pass |
| He | what the tail correction does: highest occupied level with it against without it (eV) | -20.68 | -15.52 | 5.2e+0 | - | info |
| Na | what the tail correction does: highest occupied level with it against without it (eV) | -4.93 | -3.08 | 1.8e+0 | - | info |
| Fe | what the tail correction does: highest occupied level with it against without it (eV) | -6.39 | -5.04 | 1.3e+0 | - | info |
| Au | what the tail correction does: highest occupied level with it against without it (eV) | -7.51 | -6.34 | 1.2e+0 | - | info |

*14. The original integrator (both treatment switches off) against the newer one, same model with the tail correction (hartree)* Reference: solver.js with accurate:true, the integrator that tables 4 and 5 validate against PySCF and GPAW.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Ne | total energy: original integrator against newer one | -128.2229827 | -128.2234943 | 5.1e-4 | <= 6.41e-4 | pass |
|  | largest difference in an occupied orbital energy | 4.418850e-5 | 0 | 4.4e-5 | <= 1.5e-3 | pass |
| Ar | total energy: original integrator against newer one | -525.9374091 | -525.9391602 | 1.8e-3 | <= 2.63e-3 | pass |
|  | largest difference in an occupied orbital energy | 1.539581e-4 | 0 | 1.5e-4 | <= 1.5e-3 | pass |
| Kr | total energy: original integrator against newer one | -2750.132268 | -2750.141646 | 9.4e-3 | <= 1.38e-2 | pass |
|  | largest difference in an occupied orbital energy | 3.640379e-4 | 0 | 3.6e-4 | <= 1.5e-3 | pass |
| Xe | total energy: original integrator against newer one | -7228.827554 | -7228.850746 | 2.3e-2 | <= 3.61e-2 | pass |
|  | largest difference in an occupied orbital energy | 7.907882e-4 | 0 | 7.9e-4 | <= 1.5e-3 | pass |
<!-- /generated -->

Limits of this area, stated plainly:

- **Heavy atoms against GPAW are a weak absolute test.** GPAW converged only with coarse inner grids for heavy atoms, and its own error is then far larger than the solver's. Rows marked `*N` have tolerances widened N times. For uranium the two codes differ by 0.13 Ha in a total energy of 27,965 Ha (5 parts in a million) and the widened limit is 0.56 Ha; for gold the difference is 0.014 Ha. What holds for every atom is the relativistic shift, whose limit is not widened (uranium: 0.004 Ha in 2,307 Ha), and table 6, which checks every level of five heavy atoms to 1e-7 Ha + 1e-8 of the level against SciPy. Against PySCF, without relativity, uranium agrees to 1.1e-4 Ha.
- **PySCF lies above the solver** by an amount that grows with Z, because a finite basis is variational. The tolerance allows for it with a term proportional to the energy.
- **Four-component reference for two atoms only.** PySCF's Dirac-Kohn-Sham did not converge for Be or Ar in the basis used.
- **Spin-orbit coupling is not in the solver.** The scalar-relativistic equation leaves it out by definition. The 6p elements show it in table 10.
- **Negative ions.** In plain LDA most do not bind their last electron. The solver reports that, or holds the electron with the Latter tail; the comparison with a basis-set code is held to 0.25 eV only.
- **Nuclei are points.** Both the solver and the references use a point nucleus.
- **The Latter tail.** The atoms the page draws are solved with the tail correction of R. Latter, Phys. Rev. 99, 510 (1955): far from the atom the potential is replaced by −(q+1)/r. It lowers every orbital energy the page shows by about 1 to 5 eV against the plain functional (helium 1s −20.7 against −15.5 eV, gold 6s −7.5 against −6.3 eV: the reported rows of table 13). No reference code used here has that correction, so every comparison with PySCF and GPAW (tables 4, 5, 7, 8) switches it off: **those tables validate the plain functional, not the numbers in the orbital book.** With the tail on, the solver is checked three ways: convergence (table 9), its own earlier version (table 3), and table 13, where an independent SciPy integration finds the same levels in the same tail-corrected potentials to 6e-8 hartree (the 1s of gold, at −2,967 hartree; 1e-8 or better for He, Na and Fe). Table 13 checks the eigenvalue solver in those potentials; the self-consistent potentials themselves have no outside reference. The ionisation energies on the page's tiles are differences of total energies with the plain functional (table 12), so they are covered by the PySCF and GPAW comparisons.
- **The original integrator.** With both treatment switches off the page runs the solver's original code path. Table 3 shows that it still returns its original numbers bit for bit; that is a regression check and not a validation. Table 14 compares it with the newer integrator, the one validated against PySCF and GPAW: it is coarser, by up to 0.02 hartree in the total energy of xenon and 0.001 hartree in an orbital energy.

## Molecules

Engine: `mol.js`. Hartree-Fock, DFT (LDA, PBE, B3LYP) and MP2 with STO-3G, 3-21G, 6-31G, 6-31G* and def2-SVP, restricted and unrestricted.

What is checked: total energy, every orbital energy (occupied and empty, both spins), dipole moment, ⟨S²⟩ for open shells and the MP2 correlation energy, for 115 cases. Every method appears with every basis set at least once for a closed shell (water) and an open shell (the hydroxyl radical); table 1 enforces that. DFT is compared on the same integration grid in both codes, and the engine's own default grid is compared with a grid near the limit. The original STO-3G engine must give its old numbers bit for bit. The sampled electron cloud is compared with the integrated density, and the dynamics must conserve energy.

<!-- generated:molecules -->
*1. Coverage: every method with every basis set, closed shell and open shell* Reference: the lists the engine itself reports (methods() and basisSets()).

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Hartree-Fock | 5 basis sets x closed and open shell | 44 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: LDA | 5 basis sets x closed and open shell | 15 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: PBE | 5 basis sets x closed and open shell | 20 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: B3LYP | 5 basis sets x closed and open shell | 18 cases, every combination present | every combination | 0 | 0 missing | pass |
| MP2 | 5 basis sets x closed and open shell | 18 cases, every combination present | every combination | 0 | 0 missing | pass |

*2. Hartree-Fock: total energy (hartree), orbital energies (hartree), dipole (debye)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12. Selected rows; 144 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / sto-3g, 7 functions | total energy | -74.96302316 | -74.96302316 | 1.5e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -20.241862 | -20.241863 | 8.1e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.72531 | 1.72531 | 4.1e-6 | <= 5e-4 | pass |
| H2O / 6-31g*, 19 functions | total energy | -76.01050500 | -76.01050500 | 6.6e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -20.560507 | -20.560507 | 1.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.22602 | 2.22602 | 5.8e-6 | <= 5e-4 | pass |
| SO2 / 6-31g*, 49 functions | total energy | -547.16795335 | -547.16795334 | 6.4e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 49) | -92.186117 | -92.186117 | 7.8e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.21035 | 2.21036 | 9.3e-6 | <= 5e-4 | pass |
| O2 / 6-31g* (open shell), 30 functions | total energy | -149.61471132 | -149.61471132 | 4.3e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 60) | -20.711039 | -20.711039 | 1.6e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.1e-11 | <= 5e-4 | pass |
|  | <S^2> | 2.034719 | 2.034719 | 1.5e-9 | <= 1e-4 | pass |
| HI / sto-3g, 28 functions | total energy | -6851.25469912 | -6851.25469912 | 1.6e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 28) | -1164.438077 | -1164.438077 | 7.7e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.33270 | 1.33270 | 1.2e-8 | <= 5e-4 | pass |

*2. DFT LDA: total energy (hartree), orbital energies (hartree), dipole (debye)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows. Selected rows; 60 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / 6-31g*, 19 functions | total energy (grid level 3) | -75.84438475 | -75.84438475 | 2.9e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -18.598860 | -18.598859 | 1.6e-6 | <= 5e-5 | pass |
|  | dipole moment | 2.12672 | 2.12672 | 1.3e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.84436454 | -75.84438470 | 2.0e-5 | <= 5e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy (grid level 3) | -75.15207649 | -75.15207649 | 5.0e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | 0.829821 | 0.829821 | 6.3e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.78769 | 1.78769 | 3.2e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.751546 | 0.751546 | 7.6e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.15207900 | -75.15207649 | 2.5e-6 | <= 5e-5 | pass |
| OH / 3-21g (open shell), 11 functions | no solution with levels filled from the bottom exists (reference has an occupied level above an empty one): the engine must report "not converged" | reports not converged after 162 iterations | reports not converged | none | exact | pass |
|  | total energy where the engine stopped, against the reference solution | -74.73189161 | -74.73189161 | 1.8e-9 | - | info |
| OH / 6-31g (open shell), 11 functions | no solution with levels filled from the bottom exists (reference has an occupied level above an empty one): the engine must report "not converged" | reports not converged after 162 iterations | reports not converged | none | exact | pass |
|  | total energy where the engine stopped, against the reference solution | -75.13515861 | -75.13515861 | 4.6e-10 | - | info |

*2. DFT PBE: total energy (hartree), orbital energies (hartree), dipole (debye)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows. Selected rows; 89 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / def2-svp, 24 functions | total energy (grid level 3) | -76.27200096 | -76.27200096 | 2.8e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -18.734693 | -18.734693 | 2.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.93616 | 1.93616 | 1.1e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.27196180 | -76.27200084 | 3.9e-5 | <= 5e-5 | pass |
| SO2 / 6-31g*, 49 functions | total energy (grid level 3) | -548.26597415 | -548.26597414 | 6.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 49) | -18.827761 | -18.827760 | 1.6e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.46657 | 1.46658 | 1.4e-5 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -548.26597720 | -548.26597320 | 4.0e-6 | <= 5e-5 | pass |
| O2 / def2-svp (open shell), 28 functions | total energy (grid level 3) | -150.06573355 | -150.06573355 | 2.4e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 56) | -18.869491 | -18.869491 | 1.1e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 5.0e-9 | <= 5e-4 | pass |
|  | <S^2> | 2.003106 | 2.003106 | 1.7e-11 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -150.06573609 | -150.06573501 | 1.1e-6 | <= 5e-5 | pass |

*2. DFT B3LYP: total energy (hartree), orbital energies (hartree), dipole (debye)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows. Selected rows; 80 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2CO / 6-31g*, 34 functions | total energy (grid level 3) | -114.50043740 | -114.50043740 | 1.6e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 34) | -19.169156 | -19.169156 | 1.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.17929 | 2.17929 | 7.4e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -114.50044284 | -114.50043794 | 4.9e-6 | <= 5e-5 | pass |
| O2 / 6-31g* (open shell), 30 functions | total energy (grid level 3) | -150.31997512 | -150.31997512 | 1.3e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 60) | -19.281912 | -19.281912 | 4.4e-8 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 4.2e-9 | <= 5e-4 | pass |
|  | <S^2> | 2.006557 | 2.006557 | 2.1e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -150.31998268 | -150.31997574 | 6.9e-6 | <= 5e-5 | pass |

*2. MP2: total energy (hartree), orbital energies (hartree), dipole (debye)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12. Selected rows; 80 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / 6-31g*, 19 functions | total energy | -76.19902661 | -76.19902661 | 2.7e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -20.560507 | -20.560507 | 1.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.22602 | 2.22602 | 5.8e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.18852161 | -0.18852161 | 2.7e-9 | <= 1e-5 | pass |
| Cl2 / 6-31g, 26 functions | total energy | -918.95424279 | -918.95424279 | 5.0e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 26) | -104.882971 | -104.882971 | 2.2e-9 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 3.6e-13 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.09252392 | -0.09252392 | 5.1e-11 | <= 1e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy | -75.52313285 | -75.52313285 | 8.0e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | -0.550929 | -0.550929 | 8.6e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.89155 | 1.89155 | 2.5e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.755340 | 0.755340 | 6.8e-10 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.14099019 | -0.14099019 | 8.1e-11 | <= 1e-5 | pass |

*3. The original STO-3G path is unchanged* Reference: the molecule engine at commit 40e47ba (tools/molchem-baseline.js). Selected rows; 9 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O | total energy, dipole, every orbital energy and atomic charge | -74.96292801487914 | -74.96292801487914 | 0 | 0 (bit for bit) | pass |
|  | general engine with STO-3G from the Basis Set Exchange against the original path (hartree) | -74.96292843 | -74.96292801 | 4.2e-7 | <= 1e-4 | pass |

*4. Internal consistency: the sampled electron cloud and the dynamics* Reference: the engine's own density integrated on a grid; energy conservation; no outside code.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2 | electrons in the Hartree-Fock density integrated on a 0.12 bohr grid | 2.0000 | 2.0000 | 7.5e-12 | <= 2e-3 | pass |
|  | 200,000 sampled cloud points: first and second moments against the integrated density (bohr, bohr^2) (worst of 6) | 0.6739 | 0.6868 | 1.3e-2 | <= 5e-2 | pass |
|  | the same after 40 animation frames of walking (worst of 6) | 0.6828 | 0.6868 | 4.0e-3 | <= 3e-2 | pass |
| H2O | electrons in the Hartree-Fock density integrated on a 0.12 bohr grid | 10.0159 | 10.0000 | 1.6e-2 | <= 3e-2 | pass |
|  | 200,000 sampled cloud points: first and second moments against the integrated density (bohr, bohr^2) (worst of 6) | 0.4678 | 0.4524 | 1.5e-2 | <= 5e-2 | pass |
|  | the same after 40 animation frames of walking (worst of 6) | 0.7408 | 0.7319 | 8.9e-3 | <= 3e-2 | pass |
| H2 dynamics, thermostat off | energy of the vibration in the run (meV): H2 released 0.13 A beyond its equilibrium length | 356.9 | - | - | - | info |
|  | drift of the total energy: mean over the last period minus mean over the first, 16 periods, steps of 0.29 fs (meV) | -0.00036 | 0.00000 | 3.6e-4 | <= 3.57e-2 | pass |
|  | ripple of the total energy within a period, steps of 0.29 fs (meV) | 9.70 | - | - | - | info |
|  | ripple with steps of 0.145 fs (meV) | 2.22 | - | - | - | info |
|  | ripple ratio when the step is halved (4 for a second-order integrator) | 4.38 | 4.00 | 3.8e-1 | <= 1e0 | pass |
|  | vibration frequency seen in the run against the harmonic value from the curvature of the same energy surface (cm-1) | 5399 | 5481 | 8.2e+1 | <= 2.19e2 | pass |
<!-- /generated -->

Limits of this area:

- **Two cases have no ordinary self-consistent solution.** For the hydroxyl radical with LDA in the 3-21G and 6-31G basis sets, the reference solution has an occupied level above an empty one of the same spin. PySCF reaches it only with its second-order solver. The engine has no such solver: it stops after 150 iterations, reports "not converged", and its energy is 6e-4 to 7e-4 Ha above the reference. The suite checks that it reports this and does not judge the numbers.
- **Elements.** The cases contain H, Li, C, N, O, F, Na, Si, P, S, Cl, K, Zn, Br, I and Xe. Other elements that the basis sets cover were not run.
- **Size.** The largest case has 49 basis functions. Nothing here measures accuracy for larger molecules.
- **The cloud is a sample.** Its moments are held to 0.05 bohr² of the integrated density, a statistical limit.

## Optimised geometries, vibrations, infrared intensities

Engine: `mol.js` (gradients, optimiser, finite-difference Hessian, normal modes, intensities, thermochemistry). 24 cases: 17 molecules and ions, five methods, closed and open shells, up to 32 basis functions.

What is checked: forces at a deliberately distorted start; the optimised energy and every interatomic distance; harmonic frequencies at the reference geometry and at the engine's own optimised geometry; infrared intensities; zero-point energy, enthalpy, Gibbs energy, entropy and heat capacity at 298.15 K; rotational symmetry numbers.

<!-- generated:vibrations -->
*1. Forces at a distorted start, and the optimised structure (hartree, bohr; distances in angstrom)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1. Selected rows; 96 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/6-31g* | energy at the starting geometry | -76.01053945 | -76.01053945 | 9.9e-14 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | 0.0142808 | 0.0142807 | 5.3e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (3 steps) | -76.01074652 | -76.01074652 | 1.6e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 0.94732 | 0.94732 | 3.9e-6 | <= 2e-3 | pass |
| H2O B3LYP/6-31g* | energy at the starting geometry | -76.40859773 | -76.40859773 | 7.3e-11 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | -0.0155625 | -0.0155625 | 5.2e-8 | <= 3e-5 | pass |
|  | energy of the optimised structure (4 steps) | -76.40895392 | -76.40895392 | 9.1e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 1.52311 | 1.52312 | 7.3e-6 | <= 2e-3 | pass |
| H2O MP2/6-31g | energy at the starting geometry | -76.11228420 | -76.11228419 | 2.2e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | -0.0255170 | -0.0255134 | 3.6e-6 | <= 1e-5 | pass |
|  | energy of the optimised structure (5 steps) | -76.11421194 | -76.11421194 | 4.0e-9 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 1.58967 | 1.58966 | 1.1e-5 | <= 2e-3 | pass |
| CO2 HF/6-31g | energy at the starting geometry | -187.49862793 | -187.49862793 | 4.0e-9 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | 0.0890379 | 0.0890378 | 4.6e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (7 steps) | -187.51495300 | -187.51495300 | 2.3e-12 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 2.32202 | 2.32202 | 1.2e-7 | <= 2e-3 | pass |
| O2 PBE/6-31g (open shell) | energy at the starting geometry | -150.13276410 | -150.13276410 | 8.3e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | -0.0275968 | -0.0275968 | 1.4e-8 | <= 3e-5 | pass |
|  | energy of the optimised structure (3 steps) | -150.13338239 | -150.13338239 | 5.0e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 1.27441 | 1.27441 | 6.1e-6 | <= 2e-3 | pass |

*2. Harmonic frequencies (cm-1) and infrared intensities (km/mol)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1; analytic Hessian for Hartree-Fock, central differences of analytic gradients (step 0.005 bohr) for DFT and MP2; intensities from dipole derivatives along the normal modes. Selected rows; 68 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/6-31g* | frequencies at the reference geometry, same masses (worst of 3) | 4188.49 | 4188.33 | 1.6e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 18.207 | 18.214 | 7.2e-3 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 4188.48 | 4188.33 | 1.5e-1 | <= 6e0 | pass |
| H2O B3LYP/6-31g* | frequencies at the reference geometry, same masses (worst of 3) | 3848.91 | 3848.67 | 2.3e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 19.385 | 19.332 | 5.3e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 3848.91 | 3848.67 | 2.4e-1 | <= 6e0 | pass |
| H2O MP2/6-31g | frequencies at the reference geometry, same masses (worst of 3) | 3832.98 | 3832.85 | 1.3e-1 | <= 2.5e0 | pass |
| NH3 PBE/6-31g | frequencies at the reference geometry, same masses (worst of 6) | 423.34 | 423.46 | 1.2e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 11.501 | 11.491 | 1.0e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 423.30 | 423.46 | 1.7e-1 | <= 6e0 | pass |
| CO2 HF/6-31g | frequencies at the reference geometry, same masses (worst of 4) | 2373.64 | 2373.59 | 5.3e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 918.076 | 918.001 | 7.5e-2 | <= 1.38e1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 4) | 2373.64 | 2373.59 | 5.5e-2 | <= 6e0 | pass |
| O2 PBE/6-31g (open shell) | frequencies at the reference geometry, same masses (worst of 1) | 1346.71 | 1346.68 | 3.7e-2 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 0.000 | 0.000 | 1.7e-9 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 1346.74 | 1346.68 | 6.6e-2 | <= 6e0 | pass |

*3. Thermochemistry at 298.15 K and 101325 Pa (hartree; entropy and heat capacity in hartree per kelvin)* Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1 (pyscf.hessian.thermo). Selected rows; 144 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/6-31g* | zero-point energy | 0.0229755 | 0.0229749 | 6.3e-7 | <= 1e-5 | pass |
|  | enthalpy H | -75.9839930 | -75.9839936 | 6.3e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -76.0053684 | -76.0053690 | 6.3e-7 | <= 1e-5 | pass |
|  | internal energy U | -75.9849372 | -75.9849378 | 6.3e-7 | <= 1e-5 | pass |
|  | entropy S | 7.169328e-5 | 7.169328e-5 | 6.0e-13 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.537032e-6 | 9.537028e-6 | 4.1e-12 | <= 3e-8 | pass |

*4. Rotational symmetry numbers* Reference: point groups found by PySCF (pyscf 2.15.1). Selected rows; 13 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O (C2v) | symmetry number | 2 | 2 | none | exact | pass |
| NH3 (C3v) | symmetry number | 3 | 3 | none | exact | pass |
| CH4 (Td) | symmetry number | 12 | 12 | none | exact | pass |
| CO2 (Dooh) | symmetry number | 2 | 2 | none | exact | pass |
| H2O2 (C2) | symmetry number | 2 | 2 | none | exact | pass |
<!-- /generated -->

Limits of this area:

- Frequencies are harmonic and belong to the stated method and basis. They are compared with the same method in PySCF, not with measured band positions.
- For DFT and MP2 the reference Hessian is itself by finite differences, so the tolerance is 2.5 cm⁻¹ and not 1 cm⁻¹.
- MP2 forces are by finite differences in the engine; MP2 frequencies are checked at the reference geometry only.
- Thermochemistry uses the rigid rotor and harmonic oscillator, as PySCF does.

## Published force fields

Engines: `ff.js` (eleven published models; parameters read from files shipped with LAMMPS and moltemplate) and `md.js` (the dynamics core).

What is checked:

- Energies and forces of 32 test configurations against LAMMPS: crystals with thermal displacement, alloys, free clusters.
- Force against the numerical slope of the energy.
- Lattice constant and cohesive energy of 34 perfect crystals against LAMMPS (10 more LAMMPS-only crystals show what the cutoffs cost).
- Dynamics: 13 systems started from the same positions and velocities here and in LAMMPS must be in the same place after 100 to 200 steps.
- Energy conservation with the thermostat off for every model.
- The thermostat, unit handling and internal atom reordering.
- Every model carries a citation, provenance text and a stated approximation.
- `tools/validation-references.py` also regenerates the parameter block of `ff.js` from the package files and fails if it is not byte-identical to the block in the file.

<!-- generated:forcefields -->
*1. Energies (eV) and forces (eV/A) of test configurations* Reference: LAMMPS 2025.7.22.4.0 (PyPI wheel), reading the potential files shipped with it. Selected rows; 83 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-Ar-fcc (lj-opls, 256 atoms) | potential energy | -17.3153968 | -17.3153968 | 0 rel | <= 1e-10 rel | pass |
|  | force components; largest force 0.4 (worst of 768) | -0.332962 | -0.332962 | 7.8e-16 | <= 1e-9 | pass |
|  | energy from the tables used while running, against the exact formula | -17.3153968 | -17.3153968 | 0 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 768) | 0.352977 | 0.352977 | 7.8e-16 | <= 2e-7 | pass |
| ion-NaCl (ions-opls, 1000 atoms) | potential energy | -3806.9987331 | -3806.9952975 | 9.0e-7 rel | <= 3e-6 rel | pass |
|  | force components; largest force 17.9 (worst of 3000) | 0.181612 | 0.181613 | 3.8e-7 | <= 3.59e-4 | pass |
|  | energy from the tables used while running, against the exact formula | -3806.9987331 | -3806.9987331 | 7.5e-12 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 3000) | 15.997937 | 15.997938 | 6.0e-7 | <= 3.59e-6 | pass |
| sw-Si-diamond (sw-si, 216 atoms) | potential energy | -751.1985692 | -751.1985692 | 1.1e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 30.3 (worst of 648) | 9.397111 | 9.397111 | 3.7e-14 | <= 3.03e-8 | pass |
| sw-mW-ice (sw-mw, 216 atoms) | potential energy | -57.3930053 | -57.3930053 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 14.6 (worst of 648) | -10.211023 | -10.211023 | 5.3e-15 | <= 1.46e-8 | pass |
| tersoff-C-diamond (tersoff-sic, 512 atoms) | potential energy | -3290.5317273 | -3290.5317273 | 2.2e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 44.7 (worst of 1536) | 11.965304 | 11.965304 | 1.1e-13 | <= 4.47e-7 | pass |
| tersoff-SiC (tersoff-sic, 216 atoms) | potential energy | -880.5694682 | -880.5694682 | 8.9e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 43.9 (worst of 648) | -15.087175 | -15.087175 | 5.7e-13 | <= 4.39e-7 | pass |
| tersoff88-Si (tersoff-si-1988, 216 atoms) | potential energy | -796.4552730 | -796.4552730 | 0 rel | <= 1e-10 rel | pass |
|  | force components; largest force 28.3 (worst of 648) | -12.612730 | -12.612730 | 8.5e-14 | <= 2.83e-7 | pass |
| tersoff-Ge (tersoff-ge, 216 atoms) | potential energy | -561.4513530 | -561.4513530 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 30.8 (worst of 648) | 11.018152 | 11.018152 | 7.6e-13 | <= 3.08e-7 | pass |
| eam-Cu-fcc (eam-fbd, 256 atoms) | potential energy | -850.1766783 | -850.1766783 | 5.6e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 8.8 (worst of 768) | 1.191973 | 1.191973 | 2.8e-14 | <= 8.81e-9 | pass |
| eam-alloy-6 (eam-fbd, 256 atoms) | potential energy | -975.9903208 | -975.9903208 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 6.2 (worst of 768) | 0.327161 | 0.327161 | 6.5e-14 | <= 6.21e-9 | pass |
| eam-Al-fcc (eam-al, 256 atoms) | potential energy | -820.7898740 | -820.7898740 | 2.0e-14 rel | <= 1e-10 rel | pass |
|  | force components; largest force 3.9 (worst of 768) | 1.216532 | 1.216532 | 1.4e-14 | <= 3.89e-9 | pass |
| eamfs-Fe-bcc (eam-fe, 250 atoms) | potential energy | -985.0729261 | -985.0729259 | 2.2e-10 rel | <= 2e-6 rel | pass |
|  | force components; largest force 4.2 (worst of 750) | 3.011516 | 3.012492 | 9.8e-4 | <= 2.09e-3 | pass |
| coverage | every model in the catalogue has at least one configuration | 11 models, 32 configurations | all | none | exact | pass |

*3. Perfect crystals: lattice constant (A) and cohesive energy per atom (eV) at the energy minimum* Reference: LAMMPS 2025.7.22.4.0 (PyPI wheel), reading the potential files shipped with it, minimised with SciPy. Selected rows; 81 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-Ar-fcc (lj-opls) | lattice constant | 5.265420 | 5.265418 | 2.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0800441 | -0.0800441 | 6.4e-13 | <= 1e-9 | pass |
| ion-NaCl-rocksalt (ions-opls) | lattice constant | 6.006788 | 6.006786 | 1.7e-6 | <= 2e-5 | pass |
|  | energy per atom | -4.0262818 | -4.0262778 | 4.0e-6 | <= 6.04e-5 | pass |
| sw-Si-diamond (sw-si) | lattice constant | 5.430950 | 5.430950 | 7.4e-7 | <= 5e-6 | pass |
|  | energy per atom | -4.3366000 | -4.3366000 | 9.6e-13 | <= 2.17e-9 | pass |
| tersoff-C-diamond (tersoff-sic) | lattice constant | 3.565628 | 3.565627 | 1.7e-6 | <= 5e-6 | pass |
|  | energy per atom | -7.3705142 | -7.3705142 | 1.4e-11 | <= 3.69e-9 | pass |
| tersoff-graphene (tersoff-sic) | bond length | 1.460514 | 1.460511 | 3.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -7.3955191 | -7.3955191 | 4.1e-10 | <= 3.7e-9 | pass |
| eam-Cu-fcc (eam-fbd) | lattice constant | 3.615002 | 3.615000 | 1.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.5400000 | -3.5400000 | 1.2e-11 | <= 1.77e-9 | pass |
| eam-Au-fcc (eam-fbd) | lattice constant | 4.080002 | 4.080000 | 1.9e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.9300000 | -3.9300000 | 2.0e-11 | <= 1.97e-9 | pass |
| eam-Al-fcc (eam-al) | lattice constant | 3.987560 | 3.987559 | 1.7e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.3876388 | -3.3876388 | 8.1e-12 | <= 1.69e-9 | pass |
| eamfs-Fe-bcc (eam-fe) | lattice constant | 2.855325 | 2.855325 | 1.1e-7 | <= 2e-5 | pass |
|  | energy per atom | -4.1224351 | -4.1224351 | 2.1e-9 | <= 4.12e-5 | pass |
| Ne (LAMMPS only) | what the default cutoff costs: lattice constant with the taper at 2.5 sigma against a plain cutoff at 6 sigma | 4.3040 | 4.2878 | 1.6e-2 | - | info |
| Ar (LAMMPS only) | what the default cutoff costs: lattice constant with the taper at 2.5 sigma against a plain cutoff at 6 sigma | 5.2654 | 5.2457 | 2.0e-2 | - | info |
| Kr (LAMMPS only) | what the default cutoff costs: lattice constant with the taper at 2.5 sigma against a plain cutoff at 6 sigma | 5.6107 | 5.5896 | 2.1e-2 | - | info |
| Xe (LAMMPS only) | what the default cutoff costs: lattice constant with the taper at 2.5 sigma against a plain cutoff at 6 sigma | 6.0922 | 6.0693 | 2.3e-2 | - | info |
| LiF-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 4.3541 | 4.3523 | 1.7e-3 | - | info |
| NaCl-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 6.0068 | 6.0095 | 2.7e-3 | - | info |
| KCl-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 6.7350 | 6.7300 | 5.0e-3 | - | info |
| KBr-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 6.9755 | 6.9701 | 5.4e-3 | - | info |
| NaF-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 5.0966 | 5.0965 | 2.2e-5 | - | info |
| CsI-rocksalt (LAMMPS only) | lattice constant with the damped shifted Coulomb sum used here against an Ewald sum | 8.1773 | 8.1650 | 1.2e-2 | - | info |
| rock salt (LAMMPS only) | Coulomb energy per ion pair: damped shifted force (alpha 0.2/A, cutoff 12 A) against Ewald (eV) | -8.926133 | -8.923515 | 2.6e-3 | - | info |
| rock salt, 1000 ions displaced by 0.1 A (LAMMPS only) | Coulomb FORCES: root-mean-square difference between damped shifted force and Ewald, beside the root-mean-square Ewald force (eV/A) | 0.0462 | 0.2647 | 4.6e-2 | - | info |
|  | the same: largest difference in one force component, beside the root-mean-square force of the whole ion model (eV/A) | 0.1459 | 1.6842 | 1.5e-1 | - | info |

*6. Molecular dynamics, thermostat off: the same start integrated here and by LAMMPS* Reference: LAMMPS 2025.7.22.4.0, fix nve (velocity Verlet). Selected rows; 79 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-opls Ar (256 atoms, 200 steps of 5 fs, about 60 K) | positions after the run, largest difference (A) | -2.7645249 | -2.7645248 | 7.4e-8 | <= 1e-6 | pass |
| lj-opls Ne+Ar+Kr+Xe (256 atoms, 200 steps of 4 fs, about 120 K) | positions after the run, largest difference (A) | -10.4482617 | -10.4482619 | 1.3e-7 | <= 1e-6 | pass |
| ions-opls NaCl (1000 atoms, 100 steps of 2 fs, about 300 K) | positions after the run, largest difference (A) | -12.0009350 | -12.0009349 | 1.9e-7 | <= 2e-5 | pass |
| sw-si (216 atoms, 200 steps of 1 fs, about 800 K) | positions after the run, largest difference (A) | -6.7355121 | -6.7355120 | 6.9e-8 | <= 1e-6 | pass |
| sw-mw water (216 atoms, 200 steps of 5 fs, about 250 K) | positions after the run, largest difference (A) | 7.5935547 | 7.5935547 | 1.2e-9 | <= 1e-6 | pass |
| tersoff-sic diamond (512 atoms, 200 steps of 0.5 fs, about 1000 K) | positions after the run, largest difference (A) | -0.8958223 | -0.8958224 | 7.6e-8 | <= 1e-6 | pass |
| tersoff-sic SiC (216 atoms, 200 steps of 0.25 fs, about 1000 K) | positions after the run, largest difference (A) | -3.2322638 | -3.2322638 | 2.8e-8 | <= 1e-6 | pass |
| tersoff-si-1988 (216 atoms, 200 steps of 1 fs, about 800 K) | positions after the run, largest difference (A) | 4.1183648 | 4.1183649 | 7.6e-8 | <= 1e-6 | pass |
| tersoff-ge (216 atoms, 200 steps of 1 fs, about 600 K) | positions after the run, largest difference (A) | 0.0319155 | 0.0319155 | 3.3e-8 | <= 1e-6 | pass |
| eam-fbd Cu (256 atoms, 200 steps of 2 fs, about 600 K) | positions after the run, largest difference (A) | -3.4789353 | -3.4789354 | 6.5e-8 | <= 1e-6 | pass |
| eam-fbd Cu+Ag+Au+Ni+Pd+Pt (256 atoms, 200 steps of 2 fs, about 600 K) | positions after the run, largest difference (A) | -5.8966945 | -5.8966946 | 7.6e-8 | <= 1e-6 | pass |
| eam-al (256 atoms, 200 steps of 2 fs, about 500 K) | positions after the run, largest difference (A) | -3.8255428 | -3.8255427 | 9.9e-8 | <= 1e-6 | pass |
| eam-fe (250 atoms, 200 steps of 2 fs, about 600 K) | positions after the run, largest difference (A) | -4.2632572 | -4.2632605 | 3.3e-6 | <= 2e-5 | pass |

*7. Energy conservation with the thermostat off, every model* Reference: none: the total energy of an isolated system must stay put. Departure per atom in units of kT. Selected rows; 34 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-opls Ar (256 atoms, 1500 steps of 5 fs at 64 K) | largest departure from the starting energy | 1.425198e-4 | 0 | 1.4e-4 | <= 2e-3 | pass |
| lj-opls Ne+Ar+Kr+Xe (256 atoms, 1500 steps of 4 fs at 156 K) | largest departure from the starting energy | 8.116715e-5 | 0 | 8.1e-5 | <= 2e-3 | pass |
| lj-opls Ar, shifted-force cutoff (256 atoms, 1000 steps of 5 fs at 67 K) | largest departure from the starting energy | 1.238360e-4 | 0 | 1.2e-4 | <= 2e-3 | pass |
| ions-opls NaCl, cutoff 9 A (512 atoms, 600 steps of 2 fs at 308 K) | largest departure from the starting energy | 3.924478e-4 | 0 | 3.9e-4 | <= 2e-3 | pass |
| ions-opls NaCl, default cutoff (1000 atoms, 200 steps of 2 fs at 286 K) | largest departure from the starting energy | 1.947903e-4 | 0 | 1.9e-4 | <= 2e-3 | pass |
| ions-opls Li Na K F Cl (512 atoms, 500 steps of 1 fs at 1816 K) | largest departure from the starting energy | 7.158670e-4 | 0 | 7.2e-4 | <= 2e-3 | pass |
| sw-si (216 atoms, 2000 steps of 1 fs at 901 K) | largest departure from the starting energy | 7.326407e-4 | 0 | 7.3e-4 | <= 2e-3 | pass |
| sw-mw water (216 atoms, 2000 steps of 5 fs at 239 K) | largest departure from the starting energy | 0.001862888647 | 0 | 1.9e-3 | <= 2e-3 | pass |
| tersoff-sic diamond (512 atoms, 2000 steps of 0.5 fs at 1076 K) | largest departure from the starting energy | 0.00127986564 | 0 | 1.3e-3 | <= 2e-3 | pass |
| tersoff-sic SiC (216 atoms, 4000 steps of 0.25 fs at 1011 K) | largest departure from the starting energy | 0.001004383864 | 0 | 1.0e-3 | <= 2e-3 | pass |
| tersoff-sic graphene (96 atoms, 4000 steps of 0.25 fs at 667 K) | largest departure from the starting energy | 4.618415e-4 | 0 | 4.6e-4 | <= 2e-3 | pass |
| tersoff-si-1988 (216 atoms, 2000 steps of 1 fs at 756 K) | largest departure from the starting energy | 5.292346e-4 | 0 | 5.3e-4 | <= 2e-3 | pass |
| tersoff-ge (216 atoms, 2000 steps of 1 fs at 648 K) | largest departure from the starting energy | 2.676222e-4 | 0 | 2.7e-4 | <= 2e-3 | pass |
| eam-fbd Cu (256 atoms, 1500 steps of 2 fs at 636 K) | largest departure from the starting energy | 4.204207e-4 | 0 | 4.2e-4 | <= 2e-3 | pass |
| eam-fbd six-metal alloy (256 atoms, 1500 steps of 2 fs at 698 K) | largest departure from the starting energy | 1.485944e-4 | 0 | 1.5e-4 | <= 2e-3 | pass |
| eam-al (256 atoms, 1500 steps of 2 fs at 508 K) | largest departure from the starting energy | 7.230136e-4 | 0 | 7.2e-4 | <= 2e-3 | pass |
| eam-fe (250 atoms, 1500 steps of 2 fs at 612 K) | largest departure from the starting energy | 3.419338e-4 | 0 | 3.4e-4 | <= 2e-3 | pass |

*8. Thermostat, units and atom reordering* Reference: none: target temperature; the same run in two unit systems; the same run with and without internal reordering.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Langevin thermostat, argon | mean temperature over 1,500 steps, target 40 K | 39.06 | 40.00 | 9.4e-1 | <= 2e0 | pass |
|  | after the target is changed to 15 K | 15.14 | 15.00 | 1.4e-1 | <= 1e0 | pass |
| atoms reordered in memory against not reordered | largest position difference after 60 steps (A), 7 neighbour-list rebuilds | 3.552714e-15 | 0 | 3.6e-15 | <= 1e-8 | pass |
|  | total energy (eV) | -55.72520479 | -55.72520479 | 6.4e-14 | <= 1e-8 | pass |
| copper run in atomic units (as the page calls it) against eV and angstrom | total energy after 50 steps (eV) | -895.7606693 | -895.7606693 | 2.3e-13 | <= 8.96e-7 | pass |
|  | elapsed time (fs) | 100.000000 | 100.000000 | 1.4e-14 | <= 1e-7 | pass |
<!-- /generated -->

Limits of this area:

- **Iron.** The page stores the Mendelev table at one tenth of the published resolution. Forces differ from LAMMPS by up to 1e-3 eV/Å. The page states this.
- **Ions.** Coulomb sums use the damped shifted force method with a 12 Å cutoff, not an Ewald sum. The reported rows show what that costs: lattice constants move by 0.002 to 0.012 Å, the energy of perfect rock salt by 3 parts in 10,000, and the forces in a warm crystal (1,000 ions displaced by 0.1 Å, Coulomb part only) by 0.046 eV/Å root mean square and 0.15 eV/Å at most, where the Coulomb forces themselves are 0.26 eV/Å. The page states the force figure in the note under Forces from.
- **Germanium.** The parameters are Tersoff's own (Phys. Rev. B 39, 5566 (1989)), read from the "Ge Ge Ge" entry of LAMMPS `potentials/SiCGe.tersoff`, whose header cites that paper. An earlier version of this work read `potentials/Ge.tersoff` under the same citation; that file is a different parameter set, a 2017 re-fit for germanene by Mahdizadeh and Akhlamadi (J. Mol. Graph. Model. 72, 1), and gave a diamond lattice constant of 5.553 Å where Tersoff's set gives 5.657 Å. The generator now compares the CITATION field of each Tersoff file with the paper `ff.js` cites and stops if they disagree.
- **Citations that no shipped file carries.** The damped shifted force method and the Born-Mayer-Huggins form are named by what they are and by the LAMMPS pair styles they are checked against (`coul/dsf`, `born/coul/dsf`); no paper is cited for them in `ff.js` or in the page, because no file shipped with the reference packages carries one.
- **Lennard-Jones cutoff.** The default taper at 2.5 σ moves rare-gas lattice constants by about 0.02 Å against a long cutoff. Reported rows show it.
- **Not compared with measurement.** How close each model comes to the real material is the claim of its authors.
- **`bmh` has no parameters of its own** in the catalogue: the form is checked with arbitrary numbers.
- **Time.** Trajectories are compared over 100 to 200 steps. Longer runs of a chaotic system cannot agree between any two codes.

## Gordon-Kim pair forces

Engine: `gk.js`. Pair energies from the frozen electron clouds of two atoms (Gordon and Kim, J. Chem. Phys. 56, 3122 (1972)), tabulated at 56 distances and interpolated.

What is checked:

- 13 pairs (rare gases, mixed rare gases, alkali halide ion pairs, like ions, an atom with an ion) against an independent evaluation of the same model from the same densities.
- Internal consistency: force equal to minus the slope of the energy, continuity across table points, E(A,B) = E(B,A), the hand-over to the Coulomb law at 18 bohr.
- Energy conservation in runs that use tables made from the real atoms.

<!-- generated:gordon-kim -->
*1. Pair energies against an independent evaluation of the same model (hartree)* Reference: tools/validation-ref-gk.py: libxc energy densities (lda_k_tf, lda_x, lda_c_vwn) through pyscf 2.15.1; SciPy 1.18.1 splines; composite Gauss-Legendre quadrature on about 1.7 million points (gk.js: 1,320). Selected rows; 89 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 10 atoms and ions | densities stored with the reference are the densities solver.js gives now (32-bit values, every grid point) | identical | identical | none | exact | pass |
| He He | energy at the 56 table distances: worst, at R = 3.878 bohr | 8.799257e-4 | 8.784841e-4 | 1.4e-6 | <= 1.38e-5 | pass |
|  | well depth | -1.884671e-4 | -1.884429e-4 | 2.4e-8 | <= 6.88e-6 | pass |
|  | table distance of the minimum (bohr) | 4.911 | 4.911 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 4.760 | -1.773429e-4 | -1.766514e-4 | 6.9e-7 | <= 6.77e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | 1.276596e-4 | 1.406492e-4 | 1.3e-5 | <= 1.7e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 2.5e-23 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 3.5e-9 / 0 | - | - | - | info |
| Ar Ar | energy at the 56 table distances: worst, at R = 6.220 bohr | -3.118720e-6 | -7.082936e-6 | 4.0e-6 | <= 5.07e-6 | pass |
|  | well depth | -6.059057e-4 | -6.064593e-4 | 5.5e-7 | <= 1.11e-5 | pass |
|  | table distance of the minimum (bohr) | 6.999 | 6.999 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -2.966073e-4 | -2.948881e-4 | 1.7e-6 | <= 7.95e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.0012271321 | 0.001282858127 | 5.6e-5 | <= 7.41e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 9.2e-22 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 7.1e-8 / 0 | - | - | - | info |
| Xe Xe | energy at the 56 table distances: worst, at R = 5.863 bohr | 0.009457356603 | 0.009508260121 | 5.1e-5 | <= 1e-4 | pass |
|  | well depth | -0.001442143088 | -0.001436978114 | 5.2e-6 | <= 1.94e-5 | pass |
|  | table distance of the minimum (bohr) | 7.876 | 7.876 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | 0.002173048887 | 0.002185237174 | 1.2e-5 | <= 2.69e-5 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.008199687278 | 0.008387882136 | 1.9e-4 | <= 4.29e-4 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 8.3e-21 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 3.9e-7 / 0 | - | - | - | info |
| Na+ Cl- | energy at the 56 table distances: worst, at R = 3.063 bohr | 0.01156270325 | 0.01139626128 | 1.7e-4 | <= 3.38e-3 | pass |
|  | deepest table energy (ion pair) | -0.1812221935 | -0.1812394663 | 1.7e-5 | <= 1.82e-3 | pass |
|  | table distance of the minimum (bohr) | 4.630 | 4.630 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 2.638 | 0.2832281652 | 0.2830425079 | 1.9e-4 | <= 6.63e-3 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | -0.006288232135 | -0.006006453619 | 2.8e-4 | <= 2.52e-3 | pass |
|  | product of net charges | -1.00000003 | -1.00000003 | 1.8e-15 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 5.9e-8 / 3.3e-7 | - | - | - | info |
| K+ Cl- | energy at the 56 table distances: worst, at R = 3.249 bohr | 0.03068764108 | 0.0305041049 | 1.8e-4 | <= 3.39e-3 | pass |
|  | deepest table energy (ion pair) | -0.1737562066 | -0.1737742877 | 1.8e-5 | <= 1.74e-3 | pass |
|  | table distance of the minimum (bohr) | 4.911 | 4.911 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 3.543 | -0.06269541946 | -0.06280518949 | 1.1e-4 | <= 3.46e-3 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | 0.009144505091 | 0.009516869601 | 3.7e-4 | <= 2.69e-3 | pass |
|  | product of net charges | -0.99999996 | -0.99999996 | 5.3e-14 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 2.3e-7 / 3.6e-7 | - | - | - | info |
| Cl- Cl- | energy at the 56 table distances: worst, at R = 16.968 bohr | 0.05892115633 | 0.05887558763 | 4.6e-5 | <= 1.18e-3 | pass |
|  | energy between table points (interpolated): worst, at R = 1.088 | 18.46699798 | 18.47123069 | 4.2e-3 | <= 1.94e-1 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 2.638 | 1.103320187 | 1.109224735 | 5.9e-3 | <= 6.27e-2 | pass |
|  | product of net charges | 1.00000005 | 1.00000005 | 4.3e-14 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 1.7e-7 / 0 | - | - | - | info |
| Ar Cl- | energy at the 56 table distances: worst, at R = 16.968 bohr | -1.300540e-6 | -5.657987e-6 | 4.4e-6 | <= 5.06e-6 | pass |
|  | well depth | -0.001418804373 | -0.001412421498 | 6.4e-6 | <= 1.91e-5 | pass |
|  | table distance of the minimum (bohr) | 6.999 | 6.999 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -8.430301e-4 | -8.333489e-4 | 9.7e-6 | <= 1.33e-5 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.001937381534 | 0.001997799032 | 6.0e-5 | <= 1.1e-4 | pass |
|  | product of net charges | -0.00000004 | -0.00000004 | 1.1e-14 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 2.0e-7 / 1.7e-7 | - | - | - | info |

*2. Internal consistency of the pair tables* Reference: none needed: properties any pair energy must have. Selected rows; 26 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Ar Ar | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 6.583 | 7.807571e-4 | 7.807571e-4 | 1.3e-11 | <= 1.78e-9 | pass |
|  | largest relative jump of the energy / of the force across a table point | 8.855000e-9 | 0 | 8.9e-9 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 0.700 | 65.18159297 | 65.18159297 | 0 | <= 6.52e-1 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | 1.041792e-16 | 1.041792e-16 | 4.4e-24 | <= 5e-6 | pass |
|  | step of the force at the same place | 6.405654e-16 | 5.787732e-18 | 6.3e-16 | <= 1e-5 | pass |
| Na+ Cl- | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 4.608 | 7.127109e-4 | 7.127110e-4 | 9.5e-11 | <= 1.71e-9 | pass |
|  | largest relative jump of the energy / of the force across a table point | 2.254150e-10 | 0 | 5.1e-9 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 1.600 | 3.279037035 | 3.280840639 | 1.8e-3 | <= 3.9e-2 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | -0.05555555724 | -0.05555555713 | 1.1e-10 | <= 5.61e-4 | pass |
|  | step of the force at the same place | -0.00308641985 | -0.003086419838 | 1.2e-11 | <= 1.64e-4 | pass |
| Cl- Cl- | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 2.879 | 0.6909991115 | 0.6909991126 | 1.1e-9 | <= 6.92e-7 | pass |
|  | largest relative jump of the energy / of the force across a table point | 8.045232e-12 | 0 | 1.1e-11 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 0.700 | 59.33752951 | 59.33752951 | 0 | <= 6.08e-1 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | 0.05555555843 | 0.05555555832 | 1.1e-10 | <= 5.61e-4 | pass |
|  | step of the force at the same place | 0.003086419916 | 0.003086419904 | 1.2e-11 | <= 1.64e-4 | pass |
| Ar Ar below the table (R < 0.7 bohr = 0.37 A) | the energy is held at its first table value while the force stays on: energy at 0.5 and 0.6 bohr; force there | 65.182, 65.182; 229.8 | - | - | - | info |

*3. Energy conservation with Gordon-Kim tables from the real atoms, thermostat off* Reference: none: the total energy must stay put. Departure per atom in units of kT. Run by md.js, the engine the page uses for large scenes.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| argon crystal, wrap-around box, cutoff 16 bohr (256 atoms, 1500 steps of 0.97 fs at 60 K) | largest departure from the starting energy | 1.882471e-5 | 0 | 1.9e-5 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -1.058576e-6 | 0 | 1.1e-6 | <= 2e-3 | pass |
| argon cluster in open space, no cutoff (108 atoms, 1500 steps of 0.97 fs at 39 K) | largest departure from the starting energy | 1.433966e-5 | 0 | 1.4e-5 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -7.242204e-6 | 0 | 7.2e-6 | <= 2e-3 | pass |
| rock-salt cluster of Na+ and Cl- in open space, no cutoff (216 atoms, 1500 steps of 0.48 fs at 450 K) | largest departure from the starting energy | 1.663295e-5 | 0 | 1.7e-5 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 2.905262e-6 | 0 | 2.9e-6 | <= 2e-3 | pass |
| diagnosis: the same cluster, tables altered here to meet q1 q2 / R smoothly (216 atoms, 1500 steps of 0.48 fs at 477 K) | largest departure from the starting energy | 1.871044e-4 | 0 | 1.9e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 1.438537e-4 | 0 | 1.4e-4 | <= 2e-3 | pass |
<!-- /generated -->

Neutral pairs agree with the independent evaluation to about half a per cent in energy at the well and on the repulsive wall. Forces interpolated between table points are coarser: within a few per cent where the force is large, and within about 1e-5 Ha/bohr where it is small (He He at 4.76 bohr: 1.28e-4 against 1.41e-4 Ha/bohr, which passes only through the absolute part of the limit). Pairs that involve an ion agree within the same limits (1% of the energy, counting the Coulomb energy of two ions in the scale), in either order of the two atoms, and a rock-salt cluster conserves energy with the thermostat off. They did not when this suite was first run: see "Defects found by this suite, and fixed" below.

Limits of this area:

- **The reference is not a packaged program.** It is a second evaluation written for this suite (`tools/validation-ref-gk.py`) from reference parts: libxc for the gas energy, SciPy splines, a quadrature with about 1.7 million points where `gk.js` uses 1,320. Its own uncertainty is shown in a row for each pair.
- **The densities are input.** Both evaluations use the densities of the app's atom solver, which the atoms area validates.
- **The model itself.** It has no covalent or metallic bonding. This suite does not test how well it describes any pair of real atoms.
- **The estimated bond model** that the page can add on top is the page's own estimate, labelled so in the page. It is not validated here.
- **The page's own loop.** Up to 6,000 atoms the page integrates these forces with its own copy of the loop. That copy is compared with `md.js` in the page area only.
- **Below 0.7 bohr** the energy is held constant while the force stays on. Two argon atoms need 65 hartree to get there.
- **The hand-over to the Coulomb law.** Beyond 18 bohr the engines use q₁q₂/R. What is left of the cloud overlap there is small but not zero for two diffuse negative ions (the independent evaluation puts Cl⁻ Cl⁻ 3.5e-5 hartree below q₁q₂/R at 18 bohr). `gk.js` therefore fades the difference from q₁q₂/R to zero between 15 and 18 bohr with a smooth switch, so energy and force are continuous at the hand-over. This removes at most about 1e-4 hartree of the model's energy in that range (I⁻ I⁻ at 16 bohr: 2e-4), well inside the 1% limit of table 1.
- **Large ionic scenes.** Up to 2,500 ions every pair is summed. Above that, and in a wrap-around box, the page's own forces fade the interaction of two ions out between 22.5 and 30 bohr (12 to 16 Å). A Coulomb sum cut at a fixed distance does not hold a salt lattice at the right size: with that cutoff a 729-ion block settled 5.8% wider than the measured crystal, against 0.8% when every pair is summed (`tools/sandbox-ion-check.js`, run in the page; README, Forces from). The page says so in the note under Forces from.

## Accuracy revision (December 2026)

Every built-in example was audited against a source that can be opened here (a Python package, a Protein Data Bank file or a computation run here) and corrected, relabelled or removed. Each decision is listed with its source and the result measured on the built page. The probe scripts were run with Playwright on `index.html`; `tests/page-fixes.js` (block 10) keeps the main ones as regression checks. Stage A covers atoms and molecules.

### Stage A: atoms and molecules

| ID | Example | What was done | Source | Result on the page |
|---|---|---|---|---|
| A1 | Atom mode, cations +1 to +4 | `configFor()` (page) and `groundConfig()` (`solver.js`) take electrons from the valence subshells (highest n, then highest l: ns, (n-1)d, (n-2)f) before the noble-gas core | pymatgen `periodic_table.json` per-charge electronic structures | 0 of the 118 tabulated cations +1 to +4 differ (20 before: Ce⁴⁺, Pr³⁺ to Yb³⁺, Pu⁴⁺, Am³⁺ to No³⁺). Ce³⁺ → Ce⁴⁺ 38.30 eV (measured 36.91; 51.9 before); Yb³⁺ → Yb⁴⁺ 46.15 eV (63.1 before). No lanthanide or actinide ion opens its 5p or 6p core while 4f or 5f electrons remain. |
| A2 | First ionisation energy and the +1 ion | The +1 ion is the lowest in total energy, in the treatment in use, among the groundConfig cation, one electron taken from each valence subshell, and one electron moved between the outer s and the d shell below (`solver.js` `cationCandidates()`, `tools/atom-modes-table.js`, stored as `ION1`); ELD column 8 and `ELM` regenerated for all four treatments | the solver itself | default treatment: Lu 5.60, Ni 7.27, Co 7.89, Ac 5.37, Cm 5.86, Hf 7.06, Ti 6.74, V 6.24 eV; Ni⁺ shows [Ar] 3d⁹, Lu⁺ [Xe] 4f¹⁴ 6s²; mean \|IE − measured\| over Z 1 to 103: 0.314 eV (0.36 before); the worst elements are now Bi (1.36 eV) and Rn (1.06 eV) |
| A3 | Measured first ionisation energy | ELD column 3 regenerated, Z 1 to 103, three decimals; empty from Z 104 (`tools/element-data.py`) | mendeleev 1.4.0 `ionenergies[1]` | equal to mendeleev within 0.0005 eV for Z 1 to 103 (Ta 7.550, Os 8.438, Th 6.307, He 24.587); Lr shows "measured 4.96 eV"; Z 104 to 118 show no measured line |
| A4 | Default isotope (nucleus tile, legend, zoom) | `massNumber()` reads `ELX.A`: the most abundant natural isotope, or the longest-lived one where there is none | mendeleev isotope abundances and half-lives | 118 of 118 equal the package; Cu-63, Ni-58, Zn-64, Br-79, Pb-208. Technetium: mendeleev gives Tc-97 4.21 Myr against Tc-98 4.2 Myr, so the page shows Tc-97 ("[97]"), not the "[98]" first planned |
| A5 | Neutron-count entry | Refused outside the known isotopes (`ELX.lo`, `ELX.hi`) | mendeleev isotopes | iron: 0 and 65 neutrons refused with "Known iron isotopes run from Fe-45 to Fe-76: 19 to 50 neutrons."; 28 gives Fe-54, 30 gives Fe-56 |
| A6 | Nuclear charge radius and wording | `ELX.R`: rms charge radius of the default isotope where listed; the proton keeps the CODATA 2018 value (0.8414 fm, through scipy), shown to 0.001 fm and tagged measured; others keep the fit, tagged estimated. Legend "model shape, measured (or estimated) radius"; the Measured list and the iron-56 tour caption reworded | I. Angeli and K. P. Marinova, At. Data Nucl. Data Tables 99, 69 (2013), file `2013-Angeli.csv` of nucleardatapy 1.0.2 | 88 elements tagged measured, every one equal to the table within 0.0005 fm (Ne-20 3.006, Fe-56 3.738, Cu-63 3.882 fm); no page text or README line says "measured shape" or "measured charge density" |
| A7 | Negative ions | `species()` refuses q < 0 when the measured electron affinity is zero, negative or absent (`ELX.noAnion`), or when the highest filled level is not below −0.01 eV in the treatment in use; the message says which; "the most it binds is" says Z when −1 is refused | mendeleev `electron_affinity` | He, Be, N, Ne, Mg, Ar, Mn, Zn, Kr, Cd, Xe, Yb, Hg, Rn refused in all four treatments; no accepted anion has its top level above −0.01 eV (anions accepted: 29 default, 35 spin only, 30 relativity only, 37 neither); N with 8 electrons: "the most it binds is 7 (its measured electron affinity is negative)" |
| A8 | Atoms side by side | A dashed ring on each atom at its outer-orbital peak; row spacing in proportion to those radii, widened as a whole until no clouds overlap; heading "compare radii · ring = outer-orbital peak (the Radius tile)" | the solver (the Radius tile) | alkali metals: rings 1.66, 1.80, 2.30, 2.45, 2.69 Å, equal to each Radius tile; gaps between neighbours 6.92, 8.21, 9.51, 10.28 Å |
| A9 | Radius tile of ions | Sub-line "measured ionic radius in crystals" for every ion with a six-coordinate value (`ELX.ion`, high spin where both are listed) | R. D. Shannon, Acta Cryst. A32, 751 (1976), through mendeleev `ionic_radii` | F⁻ 1.33, Cl⁻ 1.81, Br⁻ 1.96, I⁻ 2.20, Na⁺ 1.02, Fe²⁺ 0.78, Fe³⁺ 0.645 Å (shown 0.65), all equal to the package |
| A10 | Ionisation-energy tooltip and Known gaps | States the mean error of the treatment in use | computed here against mendeleev (scratch script over Z 1 to 103 and the 92 ions +1 to +3 whose configuration pymatgen tabulates) | neutral atoms 0.31 / 0.58 / 0.59 / 0.71 eV (default / spin only / relativity only / neither); next ionisation energy of an ion 2.8 / 7.5 / 4.1 / 8.6 %; the tooltip and the Known gaps list carry these numbers |
| A11 | Element details | Ge 72.630, Se 78.971, Mo 95.95, Yb 173.045 u; Xe electronegativity 2.6; melting points Er 1802 K, Bk 1259 K; an element with no natural isotope shows its mass number in brackets | mendeleev (agrees with periodictable for the masses) | the fields equal the package; technetium's header reads "Z 43 · [97]" (see A4) |
| A12 | Elements from Z 104 | "(predicted)" after the configuration, category and state, and in the periodic-table tooltip | — | Rf, Ds, Rg and Og headers carry "(predicted)"; none with Z ≤ 103 does |
| A13 | ELD column 9 | Regenerated from the solve the page makes, in the same run as A2 | the solver | with both switches off, the Radius tile and the column agree within 0.0005 Å for all 118 elements (up to 0.03 Å before) |
| A14 | Measured radius column | ELD column 2 is now the covalent radius of Cordero et al. (Z 1 to 96), empty for the six noble gases, which form no bonds to measure; tile, trend chart and Measured list say "covalent radius (Cordero 2008)" | B. Cordero et al., Dalton Trans. 2008, 2832, through mendeleev `covalent_radius_cordero` | equal to the package within 1 pm; neon shows "no covalent radius (forms no bonds)"; no "measured atomic radius" left in `src/`, `README.md` or `docs/`. The page's estimated bond rules (sandboxes) read the same column, so their bond lengths now follow Cordero's radii |
| A15 | O₂ | O=O 1.208 Å, label "computed geometry (CCSD(T)/cc-pVQZ)" (`tools/qm-library.py`) | CCSD(T)/cc-pVQZ scan with PySCF 2.15.1 (`tools/qm-geometry-ref.py`): r<sub>e</sub> 1.20795 Å | loaded O–O 1.2080 Å; `tools/qm-library.py --check` reproduces the block |
| A16 | SO₂ | PBE0/def2-QZVPP geometry; dipole 1.63 D; opens with 6-31G*; the quantum-run status line adds that STO-3G has no d functions | PySCF/geomeTRIC run; dipole NIST CCCBDB through `chemicals` | S–O 1.4278 Å, O–S–O 119.15°; opens with 6-31G*; −HOMO 13.3 eV (Hartree–Fock/6-31G*); solved in 3.3 s in the test browser |
| A17 | Cl₂, NaCl, NO | Cl–Cl 2.003, Na–Cl 2.376 (CCSD(T), cc-pVQZ; Na cc-pCVTZ), N–O 1.157 Å (CCSD(T)/cc-pVTZ); labels name the method | PySCF scans | loaded 2.0030, 2.3760, 1.1566 Å |
| A18 | H₂O₂ | CCSD(T)/cc-pVTZ coordinates, labelled computed; dipole 1.77 D; ionisation energy 10.58 eV | PySCF/geomeTRIC run; CCCBDB dipole through `chemicals`; CCCBDB ionisation energy through ASE | O–O 1.4481, O–H 0.9635 Å, O–O–H 100.07°, H–O–O–H 111.60°; Dipole tile "measured 1.77 D"; solved Hartree–Fock/STO-3G dipole 1.59 D (recorded, nothing tuned) |
| A19 | C₆₀ | Built from an icosahedron of edge 4.30 Å with one atom on each directed edge 1.45 Å from its start; label "C–C 1.40 and 1.45 Å" | the experimental bond lengths quoted in ASE's `ase/data/extra_molecules.py` | 60 bonds of 1.450 Å, 30 of 1.400 Å, radius 3.5485 Å |
| A20 | LiH, H₂S, PH₃, HCl, SO₂ | Open with 6-31G* (`basis` on the entry; STO-3G stays selectable; the basis set goes back for the next scene unless changed); Mulliken shares uncoloured when all are below 0.05 or when, as point charges, they point the dipole against the solved one | the solved dipole vector (`mol.js` now returns it and the point-charge dipole on every path) | LiH Li +0.17; H₂S S −0.22, −HOMO 10.45 eV; PH₃ shares below 0.05, uncoloured; LiH in STO-3G (Li −0.02) uncoloured |
| A21 | Quantum Run of a library molecule | The worker first moves it to the resting shape of the method that moves it (the optimiser), then starts it with Maxwell–Boltzmann velocities for the set temperature; status line "quantum forces (method) · started at this method's resting shape, F–F 1.31 Å (measured 1.41 Å)"; header "started at …"; measured sub-lines dropped once the atoms move. New: the run stops with a message when the energy changes by more than 0.05 eV beyond the work of the forces in one step (the self-consistent field jumped to another solution). New in `mol.js`: an unconverged field is retried from where it got to with the empty orbitals shifted up by 0.5 hartree and no extrapolation (level shifting, Saunders and Hillier 1973), and the result counts as converged only if its density is the lowest filling of its own field; this lets NO at 1.157 Å converge with unrestricted Hartree–Fock/STO-3G, and OH with LDA/3-21G and 6-31G still reports "not converged" as the PySCF reference requires (`tests/molchem-accuracy.js`) | `mol.js` optimiser and dynamics | F₂, 300 K, Thermostat off, 0.5 ps: mean temperature 176 K (1,479 K before, started at the measured 1.412 Å at rest). With the Thermostat on the mean is 278 to 291 K before and after; the instantaneous value of a two-atom molecule (three ways to move) swings far more than 600 K under the Langevin thermostat's random kicks either way (largest single reading 1.4 to 2.1 thousand K), so the plan's "below 600 K at every frame" is not a meaningful test and was not met. NO with unrestricted Hartree–Fock/STO-3G has several solutions (its lowest rests at 1.31 Å): its run stops within 10 fs with "the self-consistent field jumped to another solution between two steps". O₂, OH, CH₃, NO₂, H₂O, CO and F₂ ran 0.3 ps without a jump |
| A22 | Molecular ionisation energies | LiH 7.90, F₂ 15.70, HCN 13.60, C₂H₂ 11.40, H₂CO 10.88, H₂O₂ 10.58, CH₃OH 10.84, naphthalene 8.14 eV; the tooltip says a measured value is adiabatic and −HOMO estimates the vertical one; elsewhere the sub-line reads "top orbital estimate (Koopmans)" | NIST CCCBDB as shipped in ASE (`ase.data.cccbdb_ip`) | all eight show "measured"; no ionisation tile shows a bare "solved" (27 molecules read) |
| A23 | Dipoles | HCl 1.08, H₂S 0.97, PH₃ 0.58, SO₂ 1.63, NaCl 9.00, NO 0.15, NO₂ 0.32 D; 0 for Cl₂, O₂, SiH₄, CH₃, P₄, CCl₄, SF₆, cubane (CCCBDB), naphthalene (Poling), S₈ and ferrocene (zero by symmetry) | CCCBDB through `chemicals` | all show "measured"; OH has no tabulated value and stays "solved" |
| A24 | Naphthalene | B3LYP/def2-SVP coordinates, made D2h; labelled computed | PySCF run | C–C 1.379, 1.419, 1.424, 1.436 Å; C–H 1.093 and 1.094 Å |
| A25 | Molecules run as separate atoms | Header "started at U–F 1.996 Å · moving on estimated forces" (or the published model's name) while the atoms move | — | UF₆, SF₆ and ferrocene after 0.2 ps: header begins "started at" |
| A26 | Molecule provenance | Caption "Measured or computed geometries; each molecule's label says which"; exports name the method and its source for computed geometries; C₆₀ "measured bond lengths (two kinds)"; README counts recomputed (29 measured, 14 computed) | — | H₂O₂ export: "built-in geometry computed with CCSD(T)/cc-pVTZ … not measured" |
| A27 | UF₆ bond length 1.996 Å | No source for it could be opened here (no package tabulates it; the NIST and PubChem hosts are blocked) | — | unverifiable here; the label is unchanged |
| A28 | Bonds tile names | A bonded group with the loaded molecule's composition takes that molecule's own formula | — | SF₆ run as separate atoms: "SF₆ ×1"; ferrocene: "Fe(C₅H₅)₂ ×1" |

### Stage B: crystals, sandboxes and force models

Probe scripts for this stage were run on the built page in Chromium (Playwright, software rendering), with a copy of the page that adds an evaluation hook, kept outside the project. Times are simulated picoseconds.

| ID | Example | What was done | Source | Result on the page |
|---|---|---|---|---|
| B1 | Thermostat (every sandbox and crystal; `md.js`) | Langevin friction 2.4e-5 per atomic unit of time (about 1 ps) instead of 0.002 (12 fs), in `pairStep` and as the `md.js` default; a run starts with Maxwell-Boltzmann speeds and no net momentum, for a temperature raised by the share bonds take (crystal 2T; molecules (3n + bonds + angles) / 3n); `md.js` `create()` thermalises at T when no velocities are given, from its own random numbers. The Collect and Push pens grip the atoms under them with the old friction (0.002 per au), so they steer as before. Help text: "a gentle Langevin thermostat: about 1 ps". | relaxation time of the gas: audit-sandboxes (mean free time of the argon box about 1 ps) | argon box at 60 K, rms displacement in 1.2 to 1.3 ps: 1.80 and 1.85 Å with the Thermostat on, 2.13 Å off (13% apart; before: 0.30 against 1.78 Å). First frames of H₂ + O₂ (set 1,500 K): 1,477 to 1,615 K; Air (set 300 K): 305 to 329 K over the first 0.08 ps. Collect pen, argon at 300 K, inward movement in 1.2 ps: 4.78 and 4.90 Å before, 5.05 Å now (Thermostat on) and 5.32 Å (off). `tests/forcefield-md.js` speed-cap check now waits 6 ps for the thermostat (64 K) |
| B2 | Energy of bond changes | Bonds break, gain an order, form and swap at the end of a step, when positions and velocities belong to the same moment; the energy each change releases or takes (`localPE`, now including the switch of an atom's pairs with every other atom) goes exactly into the motion: released energy as equal and opposite impulses solved from the quadratic, along the bond, or for a new bond between two atoms that meet, between the pair and the nearest third atom within 3 Å (a three-body collision); taken energy by scaling velocities about the centre of mass of the atoms involved, or of the whole gas for a concerted swap within the old 1 eV allowance. A change that cannot be paid for is refused; the loan (`SIM.debt`) is gone. Forces are worked out again after a change. Also: the 40% softening of the solved repulsion is reached smoothly over 0.05 eV; the angle term has no clamp at a straight angle; bouncing walls are a smooth spring (10 eV/Å²) instead of a reflection; light atoms above 2,500 K move on 8 au steps instead of 16. All in `md.js` too | conservation of energy and momentum | per bond-changing step, energy before and after: 0 of 85 to 184 steps off by more than 0.001 eV; momentum change below 7e-13 au. Thermostat off after Spark, 10 ps: H₂ + O₂ −3.2e-4 eV per atom (2,830 to 4,310 K), CH₄ + O₂ +5.6e-4 eV per atom (3,410 to 4,500 K) (before: 0.06 to 0.18 eV per atom). Air, 10 ps: 8e-5 eV per atom. The tooltip keeps "energy is conserved" |
| B3 | Forces between molecules in bond-rule scenes | Two atoms that are not bonded and both have every valence used meet on published Lennard-Jones values (`LJ_PUB`, tables on the electron-cloud grid, followed to 5 eV of repulsion, faded to zero by 18 bohr); an atom with a free valence still meets others on the softened electron-cloud forces, so radicals can react. Water (Steam) keeps the electron-cloud tail. Shown in the rules matrix as "published model" | moltemplate 2.23.0: OPLS-AA (`oplsaa2008.lt`) H type 85, C type 83, Ar type 60; COMPASS (`compass_published.lt`, 9-6) n1n, o1o; each file's own mixing rule, Lorentz-Berthelot across them. COMPASS h1h was not used: its 1.42 Å minimum puts two H₂ molecules 1.3 Å apart. References: Poling LJ in `chemicals` (N₂ 71.4 K, O₂ 106.7 K, H₂ 59.7 K), S22 (`ase.data.s22`) CH₄ dimer 0.023 eV, water dimer 0.218 eV; second virial coefficients from the reference equations of state in CoolProp 7 | best rigid dimers (scan of orientations): H₂-H₂ 0.0052 eV (1.02 times Poling), CH₄-CH₄ 0.0232 (1.01 times S22), O₂-O₂ 0.0135 (1.47 times), **N₂-N₂ 0.0104 eV (1.67 times: outside the ×1.5 asked)**; B2(300 K) N₂ −14.8 against −4.6 cm³/mol, O₂ −22.2 against −15.5 (before: wells 5 to 15 times too deep). The page's tables equal the analytic forms within 6% of the well depth. Water pair on the electron-cloud forces 0.134 eV: the Steam title says "no hydrogen bonds in this model (water pair 0.13 eV, accurate value 0.22 eV)". Air, Thermostat off for 10 ps after 1 ps on: 287 K at the start, mean 289 K, 293 K at the end; molecule centres within 4.5 Å 0.79 to 0.81 against 0.98 for an ideal gas (before: 1.92) |
| B4 | Bond-rule energies and lengths | `BOND_REF` measured overrides: H-H 4.753/0.741, O-H 5.043/0.957, C-H 4.555/1.087, N-H 4.307/1.012, O=O 5.218/1.208, N≡N 9.908/1.098, C=O 8.440/1.160, C≡O 11.243/1.128, N=O 6.622/1.157, C≡N 9.008/1.156 (eV, Å); the rules matrix says which are measured | De from ASE 3.30 G2 atomization energies (`ase.data.g2_1/g2_2`: −dHf(298) + ZPE + thermal correction), per bond in H₂, H₂O, CH₄, NH₃, O₂, N₂, CO₂, CO, NO, HCN; lengths from the page's molecules (O₂ and NO computed, CCSD(T)); sign of ΔH from `chemicals` Hfg | implied reaction energies equal the ASE values: 2H₂ + O₂ → 2H₂O releases 5.448 eV, CH₄ + 2O₂ → CO₂ + 2H₂O 8.396, N₂ + 3H₂ → 2NH₃ 1.675 (releases, as measured; before −0.27), N₂ + O₂ → 2NO takes 1.882 (endothermic, as measured), 2CO + O₂ → 2CO₂ releases 6.056. In Air during Run: N≡N 1.0975 to 1.0982 Å, O=O 1.2106 to 1.2121 Å |
| B5 | Unreal products | C-O may reach order 3 (11.243 eV, 1.128 Å); C≡O with nothing else attached leaves neither atom a free valence (`coVal`); a bond that would close a three-membered ring is refused (`shareNb`) | — | Loose atoms 5 ps and CH₄ + O₂ after Spark 10 ps: no three-membered ring, no CO with a free valence at rest. **Not met:** products outside the planned list remain (C₂H₃, C₂H₅, CHO₂, H₂O₃, HO₃, CNO, C₃N ...), and in Loose atoms 4 of 67 carbon atoms were in CO or CO₂ after 5 ps (asked: more than half). With exact energy bookkeeping two atoms that meet only stay bound when a third atom carries the energy away, so the gas (at 3,000 K, about 3,600 to 3,900 K once bonds form) is still mostly radicals after 5 ps: H₂ 59, H₂O 33, OH 25, H 24 |
| B6 | Tally names | Conventional formulas by composition (`CONV`: NH₃, NH₂, NH, OH, HCN, CH₃OH, H₂CO, HCO, HO₂, H₂O₂, N₂H₄, HNO, N₂O); a group with a free valence carries • | — | 2 ps of Loose atoms: 83 names, none of "HO", "H₃N", "CHN"; "OH•" shown |
| B7 | Rules matrix wording | Prose: "the weak force between two atoms that are not bonded"; the selected cell gives the published well where it applies, then every bond order the pair may form with its energy, length and "measured" or "estimated", and that the solved repulsion is softened to 40% | — | H with O in H₂ + O₂: "published model (OPLS-AA and COMPASS, mixed): well −0.00210 eV at 3.14 Å … plus a bond: single 5.04 eV at 0.957 Å (measured)" |
| B8 | Electron-cloud well errors | Forces-from note: "ion-pair wells come out 5 to 16% shallower than accurate calculations, and noble-gas wells 60 to 110% deeper than the published Lennard-Jones values"; `gk.js` `summary()` takes the minimum of the interpolated curve (golden-section search) | CCSD(T)/def2-TZVPPD ion pairs (audit-sandboxes); OPLS-AA noble gases in `ff.js` | Xe-Xe 0.0394 eV at 4.05 Å; Ar-Ar 0.0166 at 3.73 (OPLS 0.0101, +64%), Ne 0.00555 (+86%), Kr 0.0228 (+66%), Xe (+110%) |
| B9 | CsCl | Display only: `simWhy()` gives "forces not offered: no force model in this page keeps the caesium chloride lattice (the structure shown is the measured one)"; the hidden sentence in the Forces-from note is gone | audit-crystals: falls apart at 300 K on every model here (real crystal solid to 919 K, `chemicals`) | Run refused, reason on the status line; Cs⁺ 27 · Cl⁻ 27, a = 4.123 Å |
| B10 | CaF₂ | Display only, "… keeps the fluorite lattice" | as B9 (real crystal solid to 1,691 K) | Run refused; Ca²⁺ 108 · F⁻ 216, a = 5.463 Å |
| B11 | ZnS, SrTiO₃ | Every crystal of more than one kind of atom is cut to whole unit cells (rock salt keeps its closed block); display only, "… describes zinc sulfide" / "… strontium titanate" | audit-crystals: ZnS shrank 20% in volume, SrTiO₃ lost its perovskite order | Zn 108 : S 108; Sr 27 : Ti 27 : O 81; Run refused; a unchanged |
| B12 | CrMnFeCoNi | Equal numbers of each metal, placed at random | — | over 10 loads: Cr 20.12, Mn 19.94, Fe 19.94, Co 19.88, Ni 20.12% |
| B13 | Diamond, Si, Si block | Sites with fewer than two neighbours at √3 a/4 are dropped, again until none is left (`trimSites`) | — | diamond and Si 280 → 248 atoms, Si block 14,725 → 14,585; fewest neighbours at load 2 |
| B14 | Melting ticks | Tick reads "bulk crystal melts 1,074 K · measured" (per crystal); title: the measured melting point of a large crystal, the block is n atoms on model forces and a small cluster loosens below the bulk value, as real nanoclusters do; the Cu block adds that melting starts at the surface and takes far longer than a few picoseconds | melting points as before (`chemicals`, mendeleev) | all ticks start "bulk crystal melts" |
| B15 | Graphene, nanotube | Tersoff note adds "Its graphene and nanotube bonds settle at 1.46 Å, 3% longer than the measured 1.42 Å (checked in LAMMPS)"; the sheet's edge atoms with one neighbour are dropped | LAMMPS SiC_1989.tersoff graphene 1.4605 Å; xrayutilities HOPG 1.4210 Å (audit-crystals) | sheet 96 → 82 atoms, every atom has two or more neighbours within 1.6 Å |
| B16 | Air | 78 N₂ : 21 O₂ : 1 Ar (new "ar" template); title "Air · 78 % nitrogen, 21 % oxygen and 1 % argon, compressed about 105 times, at 300 K" | composition: IAPWS-04 dry air in `chemicals` (0.7812, 0.2095, 0.0093); 40.63 mol/m³ at 300 K and 1 atm (Lemmon 2000, `chemicals`) | 236 N₂, 63 O₂, 3 Ar (78.1, 20.9, 1.0%); 4,264 mol/m³ = 104.9 times; first 0.08 ps at 305 to 329 K; B3's Air criterion met |
| B17 | Steam | 700 K; title "Steam · water molecules at 700 K, about 250 atmospheres (above the critical point) · no hydrogen bonds in this model (water pair 0.13 eV, accurate value 0.22 eV)" | IAPWS-95 in `chemicals`: 250.0 atm at 700 K and 128.2 kg/m³; critical point 647.1 K, 217.8 atm | 700 K at load; after 8.1 ps at 726 K: H₂O ×200 |
| B18 | Box titles | Pressures and densities stated (n k T for the box as loaded; Steam from IAPWS-95): H₂ + O₂ about 830 atm, CH₄ + O₂ about 440, Loose atoms about 2,700, N₂ + H₂ about 1,100 ("too hot for ammonia to last, as in reality"), Copper vapour about 2,200 times atmospheric (supersaturated), Iron + O₂ "iron vapour … condenses at once", Salt vapour and Ion soup "ions set apart (real salt vapour is already paired)", Argon about 0.6 g/cm³ and Argon × 40,000 about 0.7 g/cm³ at 60 K "below its 84 K freezing point" | ideal gas from the loaded box (script: atoms, molecules, edge, mass); `chemicals`: argon melts 83.8 K, copper boils 2,833 K, iron 3,134 K; ΔG(2,000 K) of N₂ + 3H₂ → 2NH₃ +305 kJ (Hfg, S0g) | recomputed from boxLoad: 827.6, 441.4, 2,691.5, 1,103.5 atm; copper 2,243 atm; argon 0.599 and 0.679 g/cm³; every stated figure within 10% |
| B19 | Noble mix | No change beyond B1 and B2 | `chemicals`: Ne boils 27 K, Ar 87 K, Kr freezes 116 K, Xe 161 K | at 90 K after 69.7 ps: neighbours within 4.5 Å Ar 5.92, Kr 6.47, Xe 6.39, Ne 3.45 |
| B20 | Carbon vapour | Temperature slider to 6,000 K; at or above 5,000 K Tersoff runs on a quarter of its step (a half step left a drift of 4e-3 eV per atom) | — | slider shows 5,000 at load; Thermostat off for 2 ps (10,000 to 17,000 K: the vapour condenses and heats itself): −5.7e-4 eV per atom (quarter step), against 4.3e-3 (half step) |
| B21 | Iron + O₂ | Covered by B18; Fe-O stays estimated | — | — |

Not done as planned in this stage: B3's N₂-N₂ well (1.67 times Poling's value; no other published per-atom nitrogen value is reachable here), and B5's product list and carbon fraction (above). Both are stated here; the page labels the bond rules "estimated" and the matrix names the published values it uses.

### Stage C: tours, Life and classroom

Probe scripts for this stage are kept outside the project; they drive the built page in Chromium (Playwright, software rendering), some on a copy with an evaluation hook. Tour recordings sample the caption, the simulated time and the live reading once a second. Times are simulated picoseconds unless marked as wall time.

| ID | Example | What was done | Source | Result on the page |
|---|---|---|---|---|
| C1 | Every tour whose atoms move | The tour clock (`RUN.el`, tour seconds) follows simulated time once the atoms move (`x.ps` picoseconds per tour second; `scnClock`), and the wall clock only before that; temperature ramps, captions, the progress bar and Pause all use it. A step may wait for a condition (`st[4]`), holding the clock. Outcome captions carry a live reading measured from the atoms (`tourNb`, `movedNow`, `ringsNow`, `feoNow`, the tally). Cards give the simulated span ("12 ps simulated"). `__AT.tour()` exposes the clock and a log of the simulated time at which each step was shown | — | simulated time at which each caption was shown, normal CPU against 4× throttling (Chrome DevTools `Emulation.setCPUThrottlingRate`): Argon condenses 9.02 / 9.04 and 45.01 / 45.03 ps; Metal clusters 5.022 / 5.026 and 28.022 / 28.026 ps; Two atoms make a bond 0.0441 / 0.0441 and 0.0845 / 0.0842 ps (all within 0.5 %); wall time for Argon condenses 42 s against 107 s |
| C2 | Salt tour | Renamed "Salt vapour condenses"; 300 ions (was 700, which ran at 0.035 ps per wall second here); hold at 2,000 K for 1 ps, ramp to 300 K over 4 ps, outcome at 9.5 ps; captions say real salt vapour is already paired, and the outcome is disordered clumps, not crystal; live temperature, mean opposite-charge contacts within 3.4 Å, largest clump | — | at the outcome caption (9.6 ps) 374 K; at 12 ps 356 K, 4.1 contacts of the other charge per ion, largest clump 159 of 300 ions (a 700-ion run on the fast path: 4.3 and 569 of 700 at 16 ps) |
| C3 | Hydrogen burns | Spark step switches the Thermostat off; captions: nothing happens on this timescale until a spark; radicals keep the reaction going (the radical count does not rise after the spark, so "chain" is not used); live spark count, radicals, water, temperature | — | spark broke 31 to 39 bonds; radicals 62 to 70 from 1.7 to 5.6 ps; water 0 → 1 → 6 → 11 (6.0 ps); 3,600 to 4,600 K. Fast-path runs to 10 ps after the spark: 27 water molecules in both |
| C4 | Melt a crystal | Caption 1 "172 sodium and 171 chloride ions…"; heating ramp over 5 ps; the outcome waits until Moved from lattice exceeds 2.8 Å and says ions leave the drop as vapour, since 3,000 K is above salt's boiling point; live moved, largest clump | `chemicals`: NaCl boils at 1,738 K | outcome shown at 7.5 ps with 7.5 Å moved; at 11 ps 11.5 Å, largest clump 205 of 343 (fast path) |
| C4a | Moved from lattice tile (crystals; melt tour; lessons 3 and 7) | The mean is taken after the best rigid fit of the start onto now (Horn's quaternion method, `latticeMoved`), so a small free block that drifts or turns as a whole does not count; the tile's note says so. Without it a 172-atom copper block read 2.9 Å at 300 K after 20 ps | — | a rotated and shifted copy reads 2e-14; NaCl 343 ions after 1.5 ps: 0.3 Å at 300 K, 0.7 at 1,000 K, 3.2 at 2,000 K, 5.8 at 3,000 K |
| C5 | Iron meets oxygen | Captions as planned, with the page's own bond values (Fe–O 4.6 eV, estimated; O=O 5.2 eV, measured) and two bonds per oxygen; caption 1 adds that some oxygen already reacts before the spark; live Fe–O bond count | page `pairChem` | O₂ 112 → 76 at 1.3 ps before the spark; at 8.8 ps O₂ ×17 and iron–oxygen clusters of 25 to 250+ atoms |
| C6 | Argon tour | Renamed "Argon condenses" (lesson 7, its docs, worksheet and print too); caption 1 gives the density (0.36 g/cm³, a dense fluid above argon's critical temperature of 151 K); the outcome is one large loose solid clump, not small grains; live neighbours within 4.5 Å and largest group | `chemicals`: Tc 150.687 K; mendeleev: melts 83.8 K | 160 K: 1.9 neighbours, largest group 82 of 900; 25 K at 46 to 54 ps: 7.3 to 7.9 neighbours, largest clump 748 to 876 |
| C7 | Copper tour | Renamed "Metal clusters" (one main cluster plus smaller ones forms, not one droplet); caption 1 says the vapour is far denser than any real one and heats itself as it clumps; live neighbours within 3 Å, largest cluster | — | 4,026 K at 2.5 ps; at 28 to 41 ps 9.2 to 9.3 neighbours, largest cluster 357 of 500 |
| C8 | Benzene's shared ring | Captions 1 and 3 as planned | — | — |
| C9 | Molecule gallery | Cubane is announced while it solves; the "solved as a whole" caption waits for the solve; C₆₀ cites 1.40 and 1.45 Å; the nanotube caption "a sheet of three-bonded carbon rolled into a nanotube, 8.1 Å across" | tube diameter measured on the page: 2 × 4.068 Å | the "solved as a whole" caption held its step until the solve was shown (in one normal run until 39.8 s of wall time, against 38 s scheduled; with 4× CPU throttling the step log shows it held to 38.25 tour seconds); the tube reads "8.1 Å across" |
| C10, C11 | Water rings like a bell; Two atoms make a bond | Captions as planned with a live bond length. Both tours had stopped showing what they say: since stage A a stretched molecule was first relaxed to the method's resting shape (Spacing was reset by `freezeLayout()` before the library-shape test), and the fall of two hydrogen atoms from 1.8 Å tripped the new jump detector (0.07 eV trapezoid error on a 1 eV step). Fixed in `simStart` (Spacing read first) and `mol.js` (allowance grows to 25% of the step's energy change; a flagged step counts as a jump only if a fresh self-consistent field lands on a different energy) | — | H₂: 1.78 → 0.96 → 0.74 → 0.72 Å, held at 0.71 Å by 48 fs; water rings between 0.91 and 1.24 Å and settles at 0.99 Å by 60 fs; NO still stops at 5 fs with the jump message; F₂ runs |
| C12 | Scale of life | Alanine as it sits in a chain; haemoglobin 4,556; the virus "a whole virus particle as the crystal shows it … 156,120 atoms, including the hydrogen atoms its authors placed by calculation"; the slice caption says the rest of the RNA is too disordered to see | — | — |
| C13 | STMV symmetry copies | `tools/make-bio-data.py`: protein and U5P take all 60 BIOMT operators; the RNA duplex (chains B and C) is placed once per twofold site (30 operators) and SO4 3001 once per fivefold site (12), the operators chosen by dropping any that put the group's centroid within 2 Å of a kept one; `src/bio.js` carries `mk`/`ms`, which the loader and `bioEdited` honour | PDB 1A34 (re-read from files.rcsb.org) | 156,120 atoms (H 74,400, P 660), 1.18 MDa, 18.3 nm; no heavy-atom pair closer than 1.0 Å between different copies (18,870 before) |
| C14 | STMV wording | Label "the whole protein shell, 60 copies of one protein, with the ordered pieces of its RNA: what the crystal shows of the particle"; heading "A virus particle"; prose says the virus file's hydrogen atoms are calculated; lesson 9 and the guide drop "complete" and say that each copy lacks its first 12 of 159 residues and that the RNA is thirty ten-pair stretches modelled as A·U | PDB 1A34 REMARK 465, SEQRES, COMPND | no "complete virus" in src/ or docs/. "About half the RNA" is not written: the genome length is not in any file opened here |
| C15 | Life Size tile | The largest distance between two atom centres, exact (`widest()`: atoms taken farthest from the centre first, pairs pruned when their two centre distances cannot beat the best); note and glossary reworded | brute force and a convex hull (SciPy) offline | 40 of 40 structures within 0.01 Å of the brute-force maximum, the virus included (182.82 Å; 61 ms in Node). Gly 2.60, Ala 3.52, Cys 4.70, Trp 7.53, adenine nucleotide 10.2, insulin 33.3, DNA 43.7, haemoglobin 70.2 Å |
| C16 | NAD⁺ → NADH | Name, symbol and label NADH; the id stays "nad" | 1C1D residue NAI (1,4-dihydronicotinamide adenine dinucleotide) | header "NADH" |
| C17 | Amino acids, nucleotides, glucose, tRNA, group heading | Labels as planned; headings "The 20 amino acids, as residues in a protein" and "Proteins and nucleic acids"; lesson 9 step 1 | PDB 1AKI, 1BNA, 1EHZ, 1GU3 | — |
| C18 | Haem; resolutions | Haem cut from 4HHB (HEM A 142, 43 atoms); every source line gives the entry's resolution from REMARK 2 (ATP 1B0U 1.50 Å, caffeine 1GFZ 2.30 Å, …) | PDB 4HHB, all entries | haem 43 atoms, 14.9 Å, source "PDB 4HHB, crystal structure, 1.74 Å, residue HEM A 142" |
| C19 | Haemoglobin | The two PO4 records (phosphorus only) left out; io-writers reference regenerated (`tools/io-check-writers.py`, same package versions) | PDB 4HHB | 4,556 atoms, 59.9 kDa; Biopython, ASE and gemmi read 4,556 back |
| C20 | Lesson 6 crash | `vibStop` skips groups without positions; `loadScene` puts a swinging vibration to rest before replacing the atoms; new check in `tests/page-classroom.js` | — | N₂ loads while a CO₂ vibration swings, 3 of 3, no page error |
| C21 | Lesson 7 | Starts its own gas (`clsBox("argon",{T:300,a:12,n:600})`): 0.032 g/cm³, mean free path 41 Å; steps 1 to 5, the answer table and answers 5 and 6 re-recorded; copper is read at 10 and 20 ps | room argon 1.62 kg/m³ (ideal gas at 300 K, 1 atm); σ = 3.401 Å from the page's OPLS-AA argon | argon energies −0.5 (300 K), 0 to −0.4 (600 K), −0.8 to −1.0 (100 K), −1.5 to −1.6 (50 K), −4.2 to −5.1 eV (0 K); copper moved 1.2 to 1.4 Å at 300 K, level from 10 to 20 ps (settling of the cut cube in the first 2 to 3 ps), and climbing at 1,000 K (2.4 → 3.6), 2,000 K (6.0 → 7.1) and 3,000 K (7.2 → 8.0) |
| C22 | Lesson 3 · Na⁺ size | Answer 2 and the misconceptions as planned; the table gives the covalent and ionic radii the tiles now show; answer 8 re-recorded with the new Moved tile | mendeleev: Na metallic 1.57 Å, Cl covalent (Cordero) 1.02 Å, Shannon VI Na⁺ 1.02 Å, Cl⁻ 1.81 Å | — |
| C23 | Lessons 1 to 3 · radius column | Every radius now the page's covalent radius (Cordero 2008), helium and argon "none"; lesson 2's misconception uses fluorine (0.57 against 0.37 Å) | page tiles | each value equals the tile (H 0.31, Li 1.28, Na 1.66, K 2.03, Rb 2.20, Cs 2.44, Mg 1.41, Al 1.21, Si 1.11, P 1.07, S 1.05, Cl 1.02 Å); measured ionisation energies that moved with A3 updated (Be 9.32, Si 8.15, Cs 3.89, Au 9.23 eV) |
| C24 | Lesson 9 and teacher guide | "Pointing at a greyed tool at the left of the view says: …"; guide row for Life | — | — |
| C25 | Lesson 10 | "42.4 eV (10.6 eV solved for our universe; measured 12.6 eV)" in the lesson, worksheet and print | page tiles | 42.4 / 10.6 / 12.6 eV on the page |
| C26 | Lesson 8 | Step 2 "30 to 40 bonds"; a new step switches the Thermostat off after the spark; tallies every 2 ps to 10 ps re-recorded; "chain" wording replaced; extensions re-recorded | — | two runs: 39 and 31 bonds broken; 27 water molecules at 10 ps in both; 4,100 to 4,700 K; no spark at 3,000 K for 5 ps: unchanged |
| C27 | Lesson 9 numbers | Via C13, C15, C19: 156,120 atoms, 1.18 MDa, 183 / 3.52 = 52, about 31,000 times the atoms | — | — |
| C28 | Printed worksheets | Regenerated with `tools/classroom-print.py`; the page carries them | — | `tests/page-classroom.js` 127 checks pass |
| C29 | Tour re-check after the thermostat change | Every moving tour recorded to its end on the new clock; captions rewritten where the live reading contradicted them | — | 11 tours end with their captions true; logs kept with the probe scripts |
| C40 | README, VALIDATION | README lines 7, 15, 20, 43, 45, 88, 184, 367; this section | — | — |

Other pages corrected on the way: lesson 6 says that HCl opens with 6-31G* (stage A20), and the teacher guide names the five molecules that do.

### Final review fixes

Two reviews of the revised page (fidelity, and regressions) found the problems below. Each was checked on the built page (Playwright, Chromium, software rendering; probe scripts kept outside the project) and fixed, relabelled or rejected. Times are simulated picoseconds. `tests/page-fixes.js` block 12 keeps the main ones as regression checks.

| ID | Example | Finding | What was done | Source | Result on the page |
|---|---|---|---|---|---|
| F1 | Energy tile (every crystal and sandbox run; lessons 7 and 8) | The tile said "since the start" but subtracted the first of the 900 samples the chart keeps, so after a few picoseconds it gave the change over a sliding window | The run's first sample is kept as the baseline (`SIM.trace.e0`), which the chart window never drops; chart and CSV export use it too. When Forces from is changed during a run the baseline restarts and the tile reads "since the forces changed" | — | H₂ + O₂, 10 ps after Spark: the tile equals the last sample minus the first (+109 eV at 10 ps in lesson 8, where the windowed tile had read +9 eV); `page-fixes` 12 checks this after the window has slid |
| F2 | Crystals and molecules run as separate atoms | The run starts at the loaded (measured or computed) shape, which is not the force model's resting shape; with the gentle thermostat (B1) the difference became heat for picoseconds: CrMnFeCoNi 1,650 K at 0.2 ps, UF₆ 6,900 K, diamond 720 K, silicon 707 K, nanotube tour 606 K, all set 300 K | For the first picosecond of a fresh crystal or separate-atom molecule run the Thermostat holds firmly (friction 0.002 per au, about 12 fs, the pre-B1 value; `FIRM_G`, page engine and worker); the Temperature tile reads "settling, 300 K" and its tooltip says why. Boxes start without it (their heat is chemistry) | — | set 300 K, from 0.3 ps on: CrMnFeCoNi 290 to 334 K, diamond 278 to 330 K, graphene 269 to 319 K, nanotube 288 to 327 K, NaCl 286 to 335 K, Cu 280 to 334 K, Au 288 to 333 K, silicon 283 to 416 K (its surface atoms pair up after the firm second; 292 to 301 K from 4 ps), UF₆ 153 to 439 K (7 atoms), C₆₀ 269 to 365 K |
| F3 | UF₆ and C₆₀ as separate atoms | Header said only "moving on estimated forces" while the bonds stretched | The status line gives the length now beside the loaded one: mean of every pair of the quoted kinds within 1.25 times the loaded length (`molBondNow`) | — | UF₆ "started at U–F 1.996 Å · U–F 2.31 Å now (mean) · moving on estimated forces" (the bond rules rest about 15% long); C₆₀ "C–C 1.40 and 1.45 Å · C–C 1.49 Å now (mean) · … Tersoff" |
| F4 | Cu and Au crystals | A 3-cell cube (172 atoms) does not keep its shape at 300 K on EAM: Moved from lattice 1.0 to 1.4 Å and climbing, sites with 13 neighbours, against the tooltip | Cu opens at 5 cells per side (666 atoms), Au at 6 (1,099), checked in LAMMPS first; the Moved tooltip adds that a block of two or three cells can keep climbing as its corner and edge atoms rearrange | LAMMPS (Python module, `Cu_u3.eam`, `Au_u3.eam`), Langevin 1 ps, 300 K, rigid fit removed: Cu 3 cells 1.31 Å at 7 ps, 4 cells 1.06, 5 cells 0.26 to 0.28 (level), 6 cells 0.24; Au 3 cells 1.13, 5 cells 0.44 to 0.47 to 9.5 ps then 0.75 at 14 ps, 6 cells 0.34 to 0.38 | page, 300 K: Cu 666 atoms 0.26 to 0.34 Å from 3 to 20 ps; Au 1,099 atoms 0.31 to 0.45 Å from 2 to 15 ps (a slow creep of surface atoms) |
| F5 | Sandbox boxes whose titles name a temperature | Salt vapour, Ion soup, Iron + O₂, Copper vapour, Carbon vapour, Loose atoms run far above the stated temperature for picoseconds | Each title now states the measured transient (the starting states are unchanged: titles already say the ions start apart) | boiling points as in B18 (`chemicals`: Cu 2,833 K, Fe 3,134 K) | Salt vapour 10,144 K at 0.12 ps, 1,043 K at 5.1 ps; Ion soup 9,714 K peak, 1,081 K at 5.8 ps; Iron + O₂ 3,500 to 3,960 K from 2.4 to 5 ps, 2,450 K at 9 ps, 2,000 to 2,200 K at 14 to 15 ps; Copper vapour 4,595 K at 1.5 ps, 2,560 to 2,710 K from 10 to 16 ps; Carbon vapour 9,936 K at 1.2 ps, 5,400 to 5,900 K at 10 ps; Loose atoms 6,035 K at 1.8 ps, 3,050 to 3,300 K from 8 to 15 ps |
| F6 | Energy conservation tooltip (B2) | "passes its energy exactly into the motion" while the drift was not zero | Tooltip: "… (in a burning gas at 3,000 to 4,700 K the total drifts by 0 to 0.003 eV per atom in 10 ps)" | — | H₂ + O₂, Thermostat off after Spark, 10 ps, about 610 atoms, three runs: 0.0, −1.4 and +0.2 eV (0, −2.3e-3 and +3e-4 eV per atom); the hottest run drifts most. B2's −3.2e-4 is one run, not the spread |
| F7 | Radius, Ionisation-energy, Energy and Bonds sub-lines | Cut off on every element and ion (the number could not be read) and on four display-only crystals | Number first, source in the tooltip: "1.66 Å covalent", "1.02 Å ionic", "noble gas: none", "Koopmans est.", "no forces" | — | no sub-line wider than its tile for Z 1 to 118, every Atom preset, molecule and crystal at 1,366 and 390 px (`page-fixes` 12) |
| F8 | Kr, Xe, Rn radius line | "forms no bonds" is false for krypton, xenon and radon | He, Ne, Ar: "forms no stable compound with a bond to measure"; Kr, Xe, Rn: "forms only a few compounds (such as xenon's fluorides), and the page shows no covalent radius for the noble gases". Cordero's noble-gas values are not shown: whether they rest on measured bonds cannot be checked here | mendeleev 1.4.0 `covalent_radius_cordero` lists He 28, Ne 58, Ar 106, Kr 116, Xe 140, Rn 150 pm | — |
| F9 | Electronegativity | Labelled "measured"; Am to Lr all 1.3 | Label "Pauling scale (from bond energies)" in the heat map, export and lesson 2; Am to Lr left empty; Tb 1.1; `tools/element-data.py` writes both | the column (periodic-table npm 0.0.8) equals pymatgen `periodic_table.json` except Kr, Tb, Tl, Rn; mendeleev has no value for Am to Lr | — |
| F10 | Setup codes | A code naming a scene the page does not have said "Setup code loaded." and left another scene | `gone()`: "This setup names “urea”, which this version of the page no longer has. The scene was left as it is." | — | urea, xtal "nope", bio and box "ecoli" refused; the scene unchanged |
| F11 | CsCl, CaF₂, ZnS, SrTiO₃ as custom scenes | An old code taken while CsCl ran loaded as a custom scene that could run | A custom or edited scene whose kinds of atom are exactly those of a display-only crystal is refused Run with the reason | — | "forces not offered: these are the atoms of caesium chloride, and no force model in this page keeps the caesium chloride lattice" |
| F12 | Water rings like a bell | "measured" sub-lines while the molecule was stretched (first frames of the run) | Measured values are left out from the first frame of a quantum run (`SIM.on`), not only once two energies are traced | — | — |
| F13 | Tour captions | Salt caption 1 "fly around at 2,000 K" beside 12,000 K; Iron meets oxygen "at 1,800 K" beside 2,850 K; "Metal clusters" ending in one cluster; "Water keeps forming" while it stalled; nanotube "At 300 K" beside 606 K; methanol and benzene "solved as a whole" while still solving; burn blurb "harmlessly" | Captions reworded to the measured outcome; "Metal clusters" renamed "Copper vapour condenses"; the methanol and benzene captions wait for the solve, as cubane's does; the nanotube's reading adds the temperature (the firm start, F2, holds it); captions are no longer cut to three lines; a step reached with Next in a simulated tour says the atoms have not had the time it assumes | — | recorded to the end on the new page: Salt vapour condenses 8,798 K at 0.11 ps, 5,016 K at 1.1 ps, 373 K and 3.9 opposite-charge contacts at the outcome (9.5 ps), largest clump 201 of 300; Iron meets oxygen 1,932 K at 0.17 ps and 3,140 K at the spark (1.7 ps); Copper vapour condenses 4,815 K at 1.3 ps, 596 K and 8.8 neighbours at the outcome, largest cluster 291 of 500 (earlier runs 357 and 493); Hydrogen burns: water 3, 4, 6, 5 molecules from 3.6 to 6.0 ps; Nanotube under heat 292 to 299 K in step 1, 420 bonds; methanol and benzene captions shown 1 s after loading, once solved; Water rings like a bell 1.06 → 0.98 Å |
| F14 | Lessons 7 and 8 | Energy values recorded with the windowed tile; copper key recorded on the 172-atom cube; "30 to 40 bonds" | Re-recorded on the corrected page: argon energies, the 666-atom copper block at four temperatures, the lesson 8 energy trace; "about 25 to 40 bonds" | — | argon −0.6 to −0.7 (300 K), 0 to −0.5 (600 K), −1.0 to −1.1 (100 K), −2.0 to −2.6 (50 K), −5.6 to −6.4 eV (0 K); copper Moved at 10 / 20 ps: 0.3 / 0.3 (300 K), 2.2 / 3.5 (1,000 K), 6.1 / 8.0 (2,000 K), 8.6 / 10.5 Å (3,000 K); spark 27 to 39 bonds in the recorded runs |
| F15 | Help text | Teacher guide and README listed only one atom and Life structures as scenes that cannot run; "the weak force" for an ionic well; "a measured shape" for computed geometries | Corrected | — | — |

Rejected: none of the findings. Not changed: the tile under Atoms (`tE2`, the list of kinds) in crystal mode and the Life "across n elements" line still clip at 1,366 px on some scenes; they carry the full list in their tooltip and were clipped before this revision too.

## Files

Engine: `io.js`. Readers for XYZ and extended XYZ, PDB, mmCIF, CIF, MOL and SDF (V2000 and V3000), LAMMPS data, Gaussian cube and the scene record; writers for the same formats plus Molden and CSV.

What is checked:

- 81 cases over 66 files read by `io.js` and by a reference reader: every position, element, charge, bond, cell and per-atom field.
- Round trips through every writer.
- Density and orbital grids from the molecule solver.
- About 1,900 damaged or foreign inputs: none may throw.
- Every kind of file `io.js` writes, read back by ASE, gemmi, Biopython, RDKit and PySCF.

<!-- generated:files -->
*1. Readers against reference readers (positions in angstrom)* Reference: the reader named in each row; versions: ase 3.30.0, gemmi 0.7.5, rdkit 2026.09.3, pyscf 2.15.1. Selected rows; 81 in all.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| xyz H2O (ASE G2 set) | largest position error; 3 atoms | 3.2e-6 A | ASE 3.30.0 | 3.2e-6 | <= 2e-4 | pass |
| mol V3000 aspirin | largest position error; 21 atoms, charges, 21 bonds | 5.9e-5 A | RDKit 2026.09.3 | 5.9e-5 | <= 2e-4 | pass |
| pdb peptide: model 1, altlocs, ligands, ions, cell | largest position error; 140 atoms, charges, name, res, chain, resSeq, hetero, cell | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| mmcif written by gemmi: model 1, altlocs, quoted names | largest position error; 140 atoms, charges, name, res, chain, resSeq, hetero, cell | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| cif quartz (P 32 2 1, 6 operators) -> 9 atoms | largest position error; 9 atoms, cell | 6.7e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 6.7e-6 | <= 5e-3 | pass |
| cif quartz repeated 2 x 3 x 1 | largest position error; 54 atoms, cell | 6.7e-6 A | ASE 3.30.0 | 6.7e-6 | <= 5e-3 | pass |
| lammps data, atom style atomic | largest position error; 8 atoms, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, atom style charge | largest position error; 8 atoms, charges, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, atom style full | largest position error; 8 atoms, charges, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, triclinic box with tilt factors | largest position error; 4 atoms, charges, cell | 5.8e-6 A | ASE 3.30.0 | 5.8e-6 | <= 1e-3 | pass |
| lammps data without masses (elements unknown) | refused: "The file does not say which chemical element atom type(s) 1,..." | as expected | no reference: must refuse with a plain message | none | exact | pass |
| lammps data without masses, elements supplied | largest position error; 8 atoms | 0.0e+0 A | ASE 3.30.0 (intact file) | 0 | <= 1e-3 | pass |

*3. Round trips: write with io.js, read back with io.js* Reference: stated in each row.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| XYZ | 21 atoms identical within 0.000001 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| extended XYZ with cell and charges | 4 atoms identical within 0.000001 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| PDB small molecule with CONECT bonds (PDB keeps no bond orders) | 21 atoms identical within 0.0009 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| PDB peptide: names, residues, chains, charges, cell | 140 atoms identical within 0.0009 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| MOL V2000 with bonds and charges | 10 atoms identical within 0.00006 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| MOL V3000 (forced) | 10 atoms identical within 0.00001 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| MOL above 999 atoms switches to V3000 | 1022 atoms identical within 0.00001 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| MOL isotopes (heavy water) | 3 atoms identical within 0.00006 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| SDF, two records with a data field | 2 records identical | as expected | io.js writer -> io.js reader | none | exact | pass |
| CIF crystal | 9 atoms identical within 0.00002 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| CIF triclinic | 4 atoms identical within 0.00002 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| LAMMPS data, orthogonal | 16 atoms identical within 0.000001 A | as expected | io.js writer -> io.js reader | none | exact | pass |
| LAMMPS data, triclinic with charges | 4 atoms identical in the LAMMPS orientation | as expected | io.js writer -> io.js reader | none | exact | pass |
| scene record (JSON) with provenance | structure, cell, provenance, scene and results preserved | as expected | io.js writer -> io.js reader | none | exact | pass |
| app shapes: geom.js groups and bio.js entries | groups 3, bio rounding 0.0077 A (stored in hundredths) | as expected | io.js | none | exact | pass |
| CSV quoting (RFC 4180) | commas, quotes, line breaks, empty cells | as expected | expected text | none | exact | pass |
| cube file | grid 23x19x16, worst relative error 4.9e-6 (6 significant figures written) | as expected | io.js writer -> io.js reader | none | exact | pass |
| cube file with orbital header | orbital number kept | as expected | io.js writer -> io.js reader | none | exact | pass |

*4. Density and orbital grids, cube and Molden files from the molecule solver* Reference: stated in each row.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| electron density on a grid integrates to the electron count (LiH) | 3.99978 electrons on a 191x161x161 grid (the rest lies outside the 8 bohr margin) | as expected | exact: 4 electrons | none | exact | pass |
| sampled orbitals are orthonormal (HOMO, LUMO of H2O) | <h\|h>=1.0000 <l\|l>=1.0003 <h\|l>=3.8e-19 | as expected | exact: 1, 1, 0 | none | exact | pass |
| basis functions match mol.js evalBasis at 200 points | worst difference 2.4e-20 | as expected | mol.js | none | exact | pass |
| Molden file has every section | 7 orbitals, 2448 characters | as expected | format | none | exact | pass |

*5. Damaged and foreign input* Reference: stated in each row.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 1945 damaged or foreign inputs: cut, shuffled, garbled, empty | no exception; each returns atoms or a plain error | as expected | must return a record, never throw | none | exact | pass |

*9. Files written by io.js, read back by reference programs* Reference: tools/io-check-writers.py: ase 3.30.0, gemmi 0.7.5, biopython 1.88, rdkit 2026.9.3, pyscf 2.15.1; verdicts recorded when the reference file was made.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 22 sample files: every kind of export | io.js writes today exactly the bytes the reference programs read (SHA-256 of each file) | identical | identical | 0 | 0 files differ | pass |
| XYZ (aspirin) | 21 atoms, worst 0.0e+00 A | as expected | ASE | none | exact | pass |
| extended XYZ (triclinic cell, charges) | cell worst 3.1e-09 A, charges kept, periodic | as expected | ASE | none | exact | pass |
| PDB (peptide: names, residues, chains, HETATM, charges, cell) | 140 atoms, every field equal | as expected | gemmi | none | exact | pass |
| PDB (peptide) | 140 atoms, elements equal | as expected | Biopython | none | exact | pass |
| PDB (built-in haemoglobin, 4,556 atoms without names) | 4556, 4556 and 4556 atoms read | as expected | Biopython, ASE, gemmi | none | exact | pass |
| PDB (copper block, 6,912 atoms without names) | 6912, 6912 and 6912 atoms read | as expected | Biopython, ASE, gemmi | none | exact | pass |
| PDB (aspirin with CONECT) | 21 atoms, 21 bonds | as expected | RDKit | none | exact | pass |
| MOL V2000 (zwitterion: charges, bond orders) | 10 atoms, 9 bonds, charges [-1, 0, 1] | as expected | RDKit | none | exact | pass |
| MOL V3000 (same) | 10 atoms, 9 bonds, charges [-1, 0, 1] | as expected | RDKit | none | exact | pass |
| MOL V3000 (1022 atoms, chosen automatically) | 1022 atoms, 1021 bonds, charges [0] | as expected | RDKit | none | exact | pass |
| SDF (two records, data field) | 2 records, property read back | as expected | RDKit | none | exact | pass |
| MOL passes RDKit chemistry checks (valence, charges) | no complaint | as expected | RDKit sanitise | none | exact | pass |
| CIF (quartz, written as P1 full cell) | 9 atoms, worst 1.8e-06 A, gemmi sees 9 sites | as expected | ASE and gemmi | none | exact | pass |
| CIF (triclinic) | 4 atoms, worst 4.8e-09 A, gemmi sees 4 sites | as expected | ASE and gemmi | none | exact | pass |
| CIF (spinel repeated 2x2x2, 448 atoms) | 448 atoms, worst 3.1e-15 A, gemmi sees 448 sites | as expected | ASE and gemmi | none | exact | pass |
| LAMMPS data (fcc Cu, style atomic) | 16 atoms, elements from masses | as expected | ASE | none | exact | pass |
| LAMMPS data (triclinic, style charge) | cell lengths and angles, fractional positions, charges equal | as expected | ASE | none | exact | pass |
| LAMMPS data (molecule in a padded box) | 21 atoms | as expected | ASE | none | exact | pass |
| cube file layout (H2O density) | grid 36x29x25, atoms in place | as expected | ASE | none | exact | pass |
| sampled density of the app's RHF/STO-3G water vs PySCF RHF/STO-3G | worst difference 1.5e-03 e/bohr^3 (peak 36.41); file keeps 6 figures | as expected | PySCF 2.15.1 | none | exact | pass |
| sampled HOMO of water vs PySCF (sign is arbitrary) | worst difference 2.5e-06 bohr^-3/2 | as expected | PySCF | none | exact | pass |
| sampled density, h2o_631gs (Cartesian d functions, odd normalisation in) | worst difference 7.8e-03 e/bohr^3 (peak 167.2) | as expected | PySCF | none | exact | pass |
| sampled density, n2_ccpvtz (Cartesian d and f functions, odd normalisation in) | worst difference 1.5e-03 e/bohr^3 (peak 184.2) | as expected | PySCF | none | exact | pass |
| Molden (water, the app's own RHF/STO-3G orbitals) | orbitals orthonormal to 2e-11; energy rebuilt from the file -74.96292796 vs -74.96292796 Ha (diff 3e-11) | as expected | PySCF molden.load | none | exact | pass |
| for information: the app's energy for this water vs PySCF RHF/STO-3G | app -74.9629280, PySCF -74.9629284 Ha (diff 3.9e-07) | as expected | PySCF | none | exact | pass |
| Molden (water 6-31G*, Cartesian d, odd normalisation in) | orbitals orthonormal to 8e-11; energy rebuilt from the file -76.01053094 vs -76.01053094 Ha (diff 2e-10) | as expected | PySCF molden.load | none | exact | pass |
| Molden (N2 cc-pVTZ, Cartesian d and f, odd normalisation in) | orbitals orthonormal to 8e-10; energy rebuilt from the file -108.98364765 vs -108.98364765 Ha (diff 4e-11) | as expected | PySCF molden.load | none | exact | pass |
| CSV (commas, quotes and line breaks inside cells) | 4 rows read back exactly | as expected | Python csv | none | exact | pass |
| CSV with provenance comment lines | 2 comment lines, then the same table | as expected | Python csv | none | exact | pass |
| scene record | valid JSON, provenance block present, 140 atoms | as expected | Python json | none | exact | pass |
<!-- /generated -->

Limits of this area:

- **Writers are checked in two steps.** The reference programs read the written files when `io-writers.json` is generated (that needs Python). The suite then proves with SHA-256 that `io.js` still writes exactly those bytes. The Molden and cube files made from PySCF calculations with d and f functions are covered by the recorded verdicts only.
- **Formats have corners no fixture reaches.** The fixtures cover what the reference programs write and a set of hand-damaged variants.

## Engine scripts from development

The engineers' own test scripts are run whole as a second writing of the comparisons above. They also hold behaviour checks with no reference number: walls, flat mode, held atoms, the Heat and Cool pens, the speed cap and the worker message protocol.

<!-- generated:scripts -->
*Scripts run to the end and report no failure* Reference: the exit code and closing line of each script.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| node tests/forcefield-md.js | md.js: energy conservation, thermostat, walls, flat mode, held atom, pens, speed cap, worker protocol | all passed (70 checks) (exit 0, 57 s) | exit 0 | none | exact | pass |
| node tests/forcefield-accuracy.js | ff.js against LAMMPS | all passed (209 checks) (exit 0, 69 s) | exit 0 | none | exact | pass |
| node tests/io-test.js | io.js against reference readers | 126 of 126 checks pass   (reference versions:  (exit 0, 5 s) | exit 0 | none | exact | pass |
| node tests/molchem-accuracy.js --quick | mol.js energies against PySCF (cases up to 40 basis functions) | ALL PASSED (exit 0, 104 s) | exit 0 | none | exact | pass |
| node tests/atomphys-accuracy.js --quick | solver.js treatments against PySCF, GPAW, SciPy (without the sweep over all elements) | all 22 checks passed (exit 0, 58 s) | exit 0 | none | exact | pass |
| node tests/molopt-accuracy.js | mol.js optimisation and vibrations against PySCF | ALL PASSED (exit 0, 187 s) | exit 0 | none | exact | pass |
<!-- /generated -->

## Page level

The built page in headless Chromium. Three questions: is the sampled cloud the right distribution, is what is drawn where the simulation says it is, and does every control drive its engine and show its numbers.

<!-- generated:page -->
*0. Prerequisites* Reference: -.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Playwright | the playwright package with Chromium can be loaded | found | found | none | exact | pass |
| index.html | the page has been built (python3 build.py) | found | found | none | exact | pass |
|  | not older than its sources | up to date | up to date | none | exact | pass |

*1. Sampled atom clouds against exact values (the page's own sampler, 300,000 points; bohr)* Reference: closed formulas for hydrogen orbitals; for iron, the mean radius of the solved orbitals.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H 1s | <r> | 1.501 | 1.500 | 1.0e-3 | <= 1e-2 | pass |
|  | <r^2> | 3.006 | 3.000 | 6.0e-3 | <= 4e-2 | pass |
|  | share of points inside 1 bohr (%), exact 1 - 5/e^2 | 32.32 | 32.33 | 1.2e-2 | <= 3e-1 | pass |
| H 2p m=0 | <r> | 5.005 | 5.000 | 5.0e-3 | <= 2e-2 | pass |
|  | <cos^2 of the polar angle> | 0.6000 | 0.6000 | 0 | <= 3e-3 | pass |
| H 2p m=1 | <r> | 5.001 | 5.000 | 1.0e-3 | <= 2e-2 | pass |
|  | <cos^2 of the polar angle> | 0.2004 | 0.2000 | 4.0e-4 | <= 3e-3 | pass |
| H 3d m=2 | <r> | 10.502 | 10.500 | 2.0e-3 | <= 4e-2 | pass |
|  | <cos^2 of the polar angle> | 0.1427 | 0.1429 | 1.6e-4 | <= 3e-3 | pass |
| Fe, all 26 electrons | <r> | 0.8503 | 0.8492 | 1.1e-3 | <= 4e-3 | pass |

*2. Pair dynamics in the page (argon box)* Reference: the thermostat target; conservation of energy.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 40 argon atoms, thermostat at 300 K | mean temperature over 12 readings (K) | 303 | 300 | 3.0e+0 | <= 4.5e1 | pass |
| thermostat off | change of the total energy over 20832 fs (eV); kinetic energy 23.9 eV | 14.462 | 14.465 | 3.0e-3 | <= 2.39e-1 | pass |

*3. Is what is drawn where the simulation says it is? (screen pixels)* Reference: positions projected by the page's own camera, compared with the centroids of what WebGL actually drew (framebuffer read back).

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| running argon box, nuclei, reading 1 | median error (100 atoms, 100 separate dots) | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.74 | 0.00 | 7.4e-1 | <= 1.5e0 | pass |
| running argon box, nuclei, reading 2 | median error (100 atoms, 100 separate dots) | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.75 | 0.00 | 7.5e-1 | <= 1.5e0 | pass |
| running argon box, nuclei, reading 3 | median error (100 atoms, 99 separate dots) | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.75 | 0.00 | 7.5e-1 | <= 1.5e0 | pass |
| running argon box, cloud centres, reading 1 | median distance from cloud centre to its nucleus (cloud radius about 22 px) | 0.63 | 0.00 | 6.3e-1 | <= 2e0 | pass |
| running argon box, cloud centres, reading 2 | median distance from cloud centre to its nucleus (cloud radius about 22 px) | 0.66 | 0.00 | 6.6e-1 | <= 2e0 | pass |
| running copper crystal | nuclei, median error | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.73 | 0.00 | 7.3e-1 | <= 1.5e0 | pass |
| water, still | nuclei, worst error | 0.72 | 0.00 | 7.2e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 3.40 | 0.00 | 3.4e+0 | <= 6e0 | pass |
|  | brightness not clipped | 730 of 765 | below 765 | none | exact | pass |
| water, running, reading 1 | nuclei, worst error | 0.74 | 0.00 | 7.4e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 3.63 | 0.00 | 3.6e+0 | <= 6e0 | pass |
|  | brightness not clipped | 699 of 765 | below 765 | none | exact | pass |
| water, running, reading 2 | nuclei, worst error | 0.72 | 0.00 | 7.2e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 3.99 | 0.00 | 4.0e+0 | <= 6e0 | pass |
|  | brightness not clipped | 674 of 765 | below 765 | none | exact | pass |
| water, running, reading 3 | nuclei, worst error | 0.72 | 0.00 | 7.2e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 3.53 | 0.00 | 3.5e+0 | <= 6e0 | pass |
|  | brightness not clipped | 682 of 765 | below 765 | none | exact | pass |
| water, running | oxygen nucleus to the brightest part of its cloud, worst of 6 readings | 1.2 | 0.0 | 1.2e+0 | <= 4e0 | pass |
| console | errors and WebGL warnings during the script | none | none | none | exact | pass |

*4. Feature scripts: every control drives its engine and shows its numbers* Reference: each script compares the page with the engines in Node and with the reference files; exit code and closing lines.

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| node tests/page-io.js | Import and Export through the page's controls; downloaded files read back | 60 of 60 checks pass (exit 0, 86 s) | exit 0 | none | exact | pass |
| node tests/page-quantum.js | Method controls: atom treatments, molecule methods and basis sets, optimisation, vibrations | 56 of 56 checks pass (exit 0, 69 s) | exit 0 | none | exact | pass |
| node tests/page-sandbox.js | Forces from: published force fields, the worker engine, large scenes | 70 of 70 checks pass (exit 0, 74 s) | exit 0 | none | exact | pass |
| node tests/forcefield-browser.js | md.js in the page: same numbers as Node and as the page's own loop; worker stays responsive | all passed (exit 0, 27 s) | exit 0 | none | exact | pass |
| node tests/molchem-browser.js | the general molecule engine in a Web Worker as the page builds it | ALL PASSED (exit 0, 3 s) | exit 0 | none | exact | pass |
| node tests/molopt-browser.js | optimisation and vibration jobs in a Web Worker | ALL PASSED (exit 0, 4 s) | exit 0 | none | exact | pass |
| node tests/page-classroom.js | Classroom: every lesson loads its scene and steps through its instructions | checks passed: 127 failed: 0 (exit 0, 40 s) | exit 0 | none | exact | pass |
| node tests/page-fixes.js | defects found in the final review: nothing loaded from the network, interrupted calculations, damaged files, lessons and their documents, neutral salt blocks, PDB atom names, the laptop layout | 76 of 76 checks pass (exit 0, 145 s) | exit 0 | none | exact | pass |
<!-- /generated -->

Limits of this area:

- **Software rendering.** There was no GPU on the machine of this run. Chromium rendered through SwiftShader. Frame rates and anything that depends on a real GPU were not measured.
- **WebGPU is not used by the page**, so there is nothing to validate there.
- **Timing.** The feature scripts wait on a software-rendered browser, and a check can miss a late frame. A script that fails is run a second time; a row that passed only on the second attempt says so.
- **The tours.** The script that plays all 17 tours end to end is a development script outside the repository and is not part of this suite.
- **Not covered:** the Life structures as data (they are measured coordinates from the Protein Data Bank; only their reading and writing is tested), the Standard Model constants panel, and the classroom material.

## Defects found by this suite, and fixed

The first full run of this suite found two defects in `gk.js`, the engine behind the page's own forces. Both are fixed; `tests/validation/known-failures.json` is empty and `npm test` exits zero. They are recorded here because a sceptic should know what the suite caught.

### GK-1: pair energies that involved an ion were wrong at large separation

The pair integral is done with 44 × 30 quadrature points. That grid does not count the electrons of an atom exactly, and the miscount grows with distance (`node tools/validation-gk-diagnosis.js`: for argon 18.003 electrons at 4 bohr, 18.089 at 18 bohr). The energy contained the miscount times the electrostatic potential of the other atom, which for an ion is q/R. At 18 bohr K⁺ Cl⁻ came out at −0.04961 hartree against −0.05556 (11%), Cl⁻ Cl⁻ at +0.05947 against +0.05552 (7%), Ar next to Cl⁻ had a spurious repulsion of 0.13 eV and a well 31% too shallow, E(Na⁺, Cl⁻) and E(Cl⁻, Na⁺) differed by 4.4e-3 hartree, and a cluster of 216 Na⁺ and Cl⁻ ions wandered by 1.4 kT per atom with the thermostat off.

The fix keeps the light quadrature. The potential of each atom is split into a short-range part, which is zero outside its cloud, and the point charge q/r. Only the short-range part is integrated numerically; the point-charge terms are added in closed form (the charge of B times the potential of A at B's nucleus). An ion pair then meets q₁q₂/R exactly once the clouds no longer overlap, whatever the quadrature. Neutral pairs are unchanged. Every row of tables 1 to 3 above now passes: K⁺ Cl⁻, Cl⁻ Cl⁻ and Ar Cl⁻ agree with the independent evaluation within the limits, the two orders of Na⁺ Cl⁻ agree, and the rock-salt cluster keeps its energy within 0.002 kT per atom.

### GK-2: the force of an ion pair stepped by about 6% at 18 bohr

The slope stored at the first and last table point was a one-sided difference, so it was the slope half an interval inside the table: for a Coulomb tail 6% too large at 18 bohr, where the engines switch to the exact q₁q₂/R². The table now takes one extra distance beyond each end, so every slope is centred, and it ends exactly on the point-charge law in value and slope (see "The hand-over to the Coulomb law" above).

### A third thing found while fixing these: charged crystal blocks

The page built every crystal as a closed block, with the sites on its far faces included. For rock salt that gives 172 ions of one kind and 171 of the other. For caesium chloride it gave 64 Cs⁺ against 27 Cl⁻ (a net charge of +37) and for fluorite 172 Ca²⁺ against 216 F⁻ (+128): blocks that fly apart under any correct force, which is what the CaF₂ scene did. A block of an ionic crystal whose closed form would carry more than one unit of charge is now cut to whole unit cells, which are neutral (27 + 27 and 108 + 216). A cube of either lattice cannot be neutral and have six faces alike, so the opposite faces of these two blocks end in different ions; the page says so in the note under Forces from. Neutral, the two blocks are bound, but they do not keep their lattice on these forces: run in the page at 300 K, the ions of the CsCl block had moved 1.2 Å on average after 1.3 ps and those of the CaF₂ block 1.8 Å after 1.0 ps, against 0.3 Å for rock salt, which stays a crystal. Since the accuracy revision (B9, B10) the page shows these two as measured structures only and refuses Run, saying why on the status line. `tests/page-fixes.js` checks the charges, that rock salt is bound while it runs, and that Run is refused for the other two.

## Limits of the engines recorded by this suite

These are not failures of a check, but a sceptic should know them.

- `mol.js`: no second-order or fractional-occupation fallback when the ordinary iteration cannot converge (the two hydroxyl cases above). The engine reports it.
- `gk.js`: below 0.7 bohr the force is not the slope of the energy (unreachable in practice).
- `md.js`: `sim.step(0)` advances one step, not zero.
- Rock salt in a wrap-around box under the Gordon-Kim forces with the page's 30 bohr cutoff is not stable in `md.js`: 1,728 ions started at 600 K reached about 7,000 K in 0.1 ps while the total energy stayed constant. A Coulomb sum cut at a fixed distance does not hold this lattice. In the page a salt block in a wrap-around box behaves the same way: its potential energy keeps falling as the ions rearrange, and the Thermostat (on by default) removes the heat. Open blocks of up to 2,500 ions are not affected, because every pair is summed there: the 343-ion rock-salt block, run in the page with the Thermostat off, stayed near 20 K with its total energy within 0.8 eV in 1,297 eV over 0.3 ps. The note under Forces from says this.

## Reproducing the reference data

```
pip install pyscf basis_set_exchange gpaw ase scipy numpy lammps mpich moltemplate gemmi biopython rdkit pyberny networkx six
pip download --no-deps --no-binary :all: geometric && tar xzf geometric-*.tar.gz && export GEOMETRIC_PATH=$PWD/geometric-1.1.1
python3 tools/validation-references.py --jobs 3      # every reference file, then the version stamps and the manifest
npm test
```

`python3 tools/validation-references.py --list` names the steps; any step can be run alone. The whole regeneration took about an hour and a half of wall time on four processor cores, most of it the heavy atoms in PySCF and GPAW.

All reference files in this commit were regenerated in one sitting by the author of the suite, not taken over from the engineers who wrote the engines. Compared with the files the engineers had committed:

| reference file | numbers compared | identical | largest difference |
|---|---|---|---|
| `atomphys-baseline.json` | 17,818 | all | 0 |
| `atomphys-ref-scipy.json` | 6,701 | all | 0 |
| `atomphys-ref-pyscf.json` | 5,326 | 4,350 | 2.9e-7 Ha (uranium 1s level) |
| `atomphys-ref-gpaw.json` | 1,586 | 1,503 | 7.3e-7 Ha (Na⁺ total energy) |
| `molchem-baseline.json` | 216 | all | 0 |
| `molchem-ref.json`, the 81 cases already there | 3,820 | 1,427 | total energies 1.4e-7 Ha; occupied orbital energies 9.1e-7 Ha; one empty orbital 1.9e-6 Ha (hydroxyl, PBE/6-31G*) |
| `molopt-ref.json` | 24 cases | not counted | energies 1e-12 Ha; frequencies 0.004 cm⁻¹; optimised coordinates 1.4e-4 bohr (H₃O⁺) |
| `forcefield-ref.json` | 57,391 | all | 0; the parameter block of `ff.js` regenerated byte for byte |
| `io-fixtures/reference.json` | 23,778 | all | 0; the 66 fixture files identical but for the date line ASE writes into one cube file |

Where the numbers are not identical, the reference codes stop their iterations at slightly different points from run to run (threads, starting guesses). Every difference is far inside the tolerance of the rows that use it.

Added for the suite and therefore new: 34 molecule cases (every method with every basis set, closed and open shell), the LAMMPS trajectories, the Gordon-Kim reference and the record of the writer checks.

The atom reference from GPAW was computed in three processes working on different elements (the generator honours `ATOMPHYS_GPAW_OUT` for that) and merged; it is by far the slowest step.

Changed in the final review, and regenerated by the scripts named:

- `forcefield-ref.json` and `md-lammps.json` (`tools/forcefield-ref.py`, `tools/validation-ref-md.py`): the germanium entry is now Tersoff's own 1989 parameters from `SiCGe.tersoff` (see the force-field limits above), so its reference energies, forces, lattice constant (5.6567 Å) and trajectory are new; every other number in the two files is unchanged. A comparison of damped-shifted-force and Ewald Coulomb forces on a displaced 1,000-ion crystal was added (`coulomb_force`).
- `atomphys-ref-scipy.json` (`tools/atomphys-ref-scipy.py --tail`): a second set of potentials and levels, for the tail-corrected default treatment (table 13 of the atoms area). The first set is unchanged.
- `io-writers.json` (`tools/io-check-writers.py`): two large structures whose atoms carry no names (the built-in haemoglobin, a copper block) are now written as PDB files and read back by Biopython, ASE and gemmi, which must each find every atom.
- `tools/molopt-default-check.js` and `.py` are new and are not part of the suite: they measure what the page's default stopping rule and integration grid cost against PySCF on a fine grid and against the independent optimiser pyberny (README, reference table).

## Adding a check

An area is a file in `tests/validation/areas/` that exports `title`, `references` and `run(A, opts)`. Inside, `A.table(title, {reference})` makes a table, and `t.cmp(case, quantity, value, reference, tolerance)` adds a row. `t.worst` takes many pairs and shows the worst, `t.ok` is a yes/no check, `t.info` reports without judging. A new reference file needs a generator in `tools/` and a line in `tools/validation-references.py`.
