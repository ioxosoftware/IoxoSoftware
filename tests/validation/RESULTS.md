# Atom Terminal validation suite: full tables

Written by `node tests/validation/run.js --md` on 2026-12-10 with Node v22.23.5. Columns: case, quantity, value from this app, reference, difference, tolerance, result. "info" rows are reported for the reader and have no limit.

| area | pass | FAIL | known failures (FAIL*) | reported |
|---|---|---|---|---|
| Atoms: radial Kohn-Sham solver in every treatment | 434 | 0 | 0 | 41 |
| Molecules: energies, orbital energies and dipoles for every method and basis set | 474 | 0 | 0 | 5 |
| Optimised geometries, vibrational frequencies, infrared intensities, thermochemistry | 321 | 0 | 0 | 0 |
| Published force fields: energies, forces, crystals and dynamics | 318 | 0 | 0 | 13 |
| Gordon-Kim pair forces: independent re-evaluation, internal consistency, energy conservation | 109 | 0 | 0 | 14 |
| Files: parsers and writers against reference readers, round trips | 157 | 0 | 0 | 0 |
| Engine scripts from development, run whole (behaviour checks; second writing of the comparisons) | 6 | 0 | 0 | 0 |
| Page level: the built page in a browser (rendering, controls, downloads) | 47 | 0 | 0 | 0 |

## Atoms: radial Kohn-Sham solver in every treatment

### 1. Exchange-correlation functionals, point by point (hartree)

Reference: libxc through pyscf 2.15.1 (lda_x, lda_c_vwn, lda_c_pw); 50 densities, rs 0.01 to 200, polarisation 0 to 1

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| exchange + VWN5 | energy per electron (worst of 50) | -0.004045723209 | -0.004045723237 | 2.8e-11 | <= 1.18e-5 | pass |
|  | potential, spin up and spin down (worst of 90) | -0.005338707854 | -0.00533870791 | 5.5e-11 | <= 1.56e-5 | pass |
|  | largest \|difference\| / (1 + \|reference\|), all three | 5.510421e-11 | 0 | 5.5e-11 | <= 2e-7 | pass |
| exchange + PW92 | energy per electron (worst of 50) | -55.09846209 | -55.09846209 | 6.8e-10 | <= 1.18e-4 | pass |
|  | potential, spin up and spin down (worst of 90) | -28.91662427 | -28.91662428 | 8.3e-9 | <= 1.56e-4 | pass |
|  | largest \|difference\| / (1 + \|reference\|), all three | 2.065690e-9 | 0 | 2.1e-9 | <= 2e-6 | pass |

Note: PW92 limit is ten times wider: the published PW92 parameters are rounded to fewer digits than libxc keeps.

### 2. One-electron ions against closed formulas (hartree)

Reference: -Z^2/2n^2 (Schroedinger) and the Dirac energy of an s level with a point nucleus; no reference code needed

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Z = 1 (H) | non-relativistic 1s 2s 2p 3d (worst of 4) | -0.1250000001 | -0.125 | 1.4e-10 | <= 2e-9 | pass |
|  | scalar-relativistic 1s against Dirac | -0.5000066566 | -0.5000066566 | 3.9e-13 | <= 2e-8 | pass |
|  | scalar-relativistic 2s against Dirac | -0.1250020802 | -0.1250020802 | 1.9e-12 | <= 2e-8 | pass |
| Z = 2 (He) | non-relativistic 1s 2s 2p 3d (worst of 4) | -0.5000000007 | -0.5 | 6.8e-10 | <= 8e-9 | pass |
|  | scalar-relativistic 1s against Dirac | -2.000106514 | -2.000106514 | 6.8e-13 | <= 8e-8 | pass |
|  | scalar-relativistic 2s against Dirac | -0.5000332858 | -0.5000332858 | 1.1e-12 | <= 8e-8 | pass |
| Z = 10 (Ne) | non-relativistic 1s 2s 2p 3d (worst of 4) | -12.50000002 | -12.5 | 2.4e-8 | <= 2e-7 | pass |
|  | scalar-relativistic 1s against Dirac | -50.06674202 | -50.06674202 | 2.9e-12 | <= 2e-6 | pass |
|  | scalar-relativistic 2s against Dirac | -12.52085966 | -12.52085966 | 9.2e-11 | <= 2e-6 | pass |
| Z = 29 (Cu) | non-relativistic 1s 2s 2p 3d (worst of 4) | -105.1250003 | -105.125 | 2.6e-7 | <= 1.68e-6 | pass |
|  | scalar-relativistic 1s against Dirac | -425.3164269 | -425.3164269 | 1.8e-11 | <= 1.68e-5 | pass |
|  | scalar-relativistic 2s against Dirac | -106.63185 | -106.63185 | 1.0e-9 | <= 1.68e-5 | pass |
| Z = 47 (Ag) | non-relativistic 1s 2s 2p 3d (worst of 4) | -276.1250007 | -276.125 | 7.4e-7 | <= 4.42e-6 | pass |
|  | scalar-relativistic 1s against Dirac | -1139.044765 | -1139.044765 | 1.2e-10 | <= 4.42e-5 | pass |
|  | scalar-relativistic 2s against Dirac | -286.9536129 | -286.9536129 | 3.0e-9 | <= 4.42e-5 | pass |
| Z = 79 (Au) | non-relativistic 1s 2s 2p 3d (worst of 4) | -780.1250023 | -780.125 | 2.3e-6 | <= 1.25e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -3434.586775 | -3434.586775 | 5.3e-9 | <= 1.25e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -879.2295288 | -879.2295288 | 8.4e-9 | <= 1.25e-4 | pass |
| Z = 92 (U) | non-relativistic 1s 2s 2p 3d (worst of 4) | -1058.000003 | -1058 | 3.2e-6 | <= 1.69e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -4861.197904 | -4861.197904 | 4.1e-8 | <= 1.69e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -1257.395852 | -1257.395852 | 9.1e-9 | <= 1.69e-4 | pass |
| Z = 100 (Fm) | non-relativistic 1s 2s 2p 3d (worst of 4) | -1250.000004 | -1250 | 3.9e-6 | <= 2e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -5939.195192 | -5939.195192 | 1.7e-7 | <= 2e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -1548.656112 | -1548.656112 | 2.9e-9 | <= 2e-4 | pass |
| Z = 118 (Og) | non-relativistic 1s 2s 2p 3d (worst of 4) | -1740.500006 | -1740.5 | 5.6e-6 | <= 2.78e-5 | pass |
|  | scalar-relativistic 1s against Dirac | -9230.626712 | -9230.6267 | 1.2e-5 | <= 2.78e-4 | pass |
|  | scalar-relativistic 2s against Dirac | -2470.112002 | -2470.112001 | 8.4e-7 | <= 2.78e-4 | pass |

Note: An s level has no spin-orbit splitting, so the scalar-relativistic equation must reproduce the Dirac value. Tolerances scale with Z^2.

### 3. Treatment options off: the original solver, bit for bit

Reference: solver.js at commit 8f413ef (tools/atomphys-baseline.js)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 588 atoms and ions, Z 1 to 118, charges -1, 0, +1 | total energy, iteration count, every orbital energy and radius, checksum of every orbital density (17818 numbers) | identical | identical | 0 | 0 (bit for bit) | pass |

### 4. Non-relativistic total and orbital energies: paired (LDA) and spin-polarised (LSDA), VWN5 (hartree)

Reference: PySCF spherically averaged Kohn-Sham atoms in a large uncontracted even-tempered basis, pyscf 2.15.1

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He LDA | total energy | -2.834835623 | -2.834835624 | 6.8e-10 | <= 5.01e-6 | pass |
|  | occupied orbital energies (worst of 2) | -0.5704250224 | -0.5704247238 | 3.0e-7 | <= 5.03e-6 | pass |
| He LSDA | total energy | -2.834835623 | -2.834835624 | 6.8e-10 | <= 5.01e-6 | pass |
|  | occupied orbital energies (worst of 2) | -0.5704250224 | -0.5704247238 | 3.0e-7 | <= 5.03e-6 | pass |
| Li LDA | total energy | -7.335195187 | -7.335195182 | 5.3e-9 | <= 5.04e-6 | pass |
|  | occupied orbital energies (worst of 4) | -1.878563435 | -1.878563737 | 3.0e-7 | <= 5.07e-6 | pass |
| Li LSDA | total energy | -7.343956688 | -7.343956684 | 3.2e-9 | <= 5.04e-6 | pass |
|  | occupied orbital energies (worst of 3) | -0.1163049093 | -0.1163050572 | 1.5e-7 | <= 5.07e-6 | pass |
| Be LDA | total energy | -14.44720947 | -14.44720947 | 6.1e-9 | <= 5.07e-6 | pass |
|  | occupied orbital energies (worst of 4) | -3.856410784 | -3.85641059 | 1.9e-7 | <= 5.14e-6 | pass |
| Be LSDA | total energy | -14.44720947 | -14.44720947 | 6.1e-9 | <= 5.07e-6 | pass |
|  | occupied orbital energies (worst of 4) | -3.856410784 | -3.85641059 | 1.9e-7 | <= 5.14e-6 | pass |
| C LDA | total energy | -37.42574853 | -37.42574848 | 5.8e-8 | <= 5.19e-6 | pass |
|  | occupied orbital energies (worst of 6) | -9.947718448 | -9.947717648 | 8.0e-7 | <= 5.37e-6 | pass |
| C LSDA | total energy | -37.47003065 | -37.4700306 | 5.8e-8 | <= 5.19e-6 | pass |
|  | occupied orbital energies (worst of 5) | -9.905802921 | -9.905802349 | 5.7e-7 | <= 5.37e-6 | pass |
| N LDA | total energy | -54.02501614 | -54.02501608 | 5.7e-8 | <= 5.27e-6 | pass |
|  | occupied orbital energies (worst of 6) | -0.2662968197 | -0.2662967846 | 3.5e-8 | <= 5.54e-6 | pass |
| N LSDA | total energy | -54.13679866 | -54.1367986 | 5.7e-8 | <= 5.27e-6 | pass |
|  | occupied orbital energies (worst of 5) | -13.93055944 | -13.93055818 | 1.3e-6 | <= 5.54e-6 | pass |
| N+ LDA | total energy | -53.52008158 | -53.52008152 | 5.9e-8 | <= 5.27e-6 | pass |
|  | occupied orbital energies (worst of 6) | -14.63467184 | -14.63467147 | 3.7e-7 | <= 5.54e-6 | pass |
| N+ LSDA | total energy | -53.58540734 | -53.58540728 | 6.0e-8 | <= 5.27e-6 | pass |
|  | occupied orbital energies (worst of 5) | -14.58417125 | -14.5841707 | 5.5e-7 | <= 5.54e-6 | pass |
| O LDA | total energy | -74.4730768 | -74.47307669 | 1.1e-7 | <= 5.37e-6 | pass |
|  | occupied orbital energies (worst of 6) | -18.75824505 | -18.75824515 | 9.9e-8 | <= 5.74e-6 | pass |
| O LSDA | total energy | -74.52740981 | -74.5274097 | 1.1e-7 | <= 5.37e-6 | pass |
|  | occupied orbital energies (worst of 6) | -18.71369378 | -18.71369262 | 1.2e-6 | <= 5.75e-6 | pass |
| O+ LDA | total energy | -73.86313825 | -73.86313813 | 1.2e-7 | <= 5.37e-6 | pass |
|  | occupied orbital energies (worst of 6) | -19.4511866 | -19.45118619 | 4.2e-7 | <= 5.74e-6 | pass |
| O+ LSDA | total energy | -74.01672124 | -74.01672113 | 1.2e-7 | <= 5.37e-6 | pass |
|  | occupied orbital energies (worst of 5) | -19.3584441 | -19.35844332 | 7.8e-7 | <= 5.74e-6 | pass |
| F LDA | total energy | -99.0996481 | -99.0996479 | 2.0e-7 | <= 5.5e-6 | pass |
|  | occupied orbital energies (worst of 6) | -24.18939127 | -24.18939118 | 9.5e-8 | <= 5.99e-6 | pass |
| F LSDA | total energy | -99.11419153 | -99.11419132 | 2.0e-7 | <= 5.5e-6 | pass |
|  | occupied orbital energies (worst of 6) | -24.17008547 | -24.17008476 | 7.0e-7 | <= 5.99e-6 | pass |
| Ne LDA | total energy | -128.2334813 | -128.2334809 | 3.5e-7 | <= 5.64e-6 | pass |
|  | occupied orbital energies (worst of 6) | -30.3058548 | -30.30585465 | 1.4e-7 | <= 6.28e-6 | pass |
| Ne LSDA | total energy | -128.2334813 | -128.2334809 | 3.5e-7 | <= 5.64e-6 | pass |
|  | occupied orbital energies (worst of 6) | -30.3058548 | -30.30585465 | 1.4e-7 | <= 6.28e-6 | pass |
| Na LDA | total energy | -161.4400603 | -161.44006 | 2.6e-7 | <= 5.81e-6 | pass |
|  | occupied orbital energies (worst of 8) | -37.71997484 | -37.71997529 | 4.5e-7 | <= 6.61e-6 | pass |
| Na LSDA | total energy | -161.4476254 | -161.4476251 | 2.6e-7 | <= 5.81e-6 | pass |
|  | occupied orbital energies (worst of 7) | -37.71542506 | -37.71542553 | 4.6e-7 | <= 6.61e-6 | pass |
| Na+ LDA | total energy | -161.2503399 | -161.2503396 | 2.5e-7 | <= 5.81e-6 | pass |
|  | occupied orbital energies (worst of 6) | -2.347376727 | -2.347376359 | 3.7e-7 | <= 6.61e-6 | pass |
| Na+ LSDA | total energy | -161.2503399 | -161.2503396 | 2.5e-7 | <= 5.81e-6 | pass |
|  | occupied orbital energies (worst of 6) | -2.347376727 | -2.347376359 | 3.7e-7 | <= 6.61e-6 | pass |
| Si LDA | total energy | -288.1983966 | -288.1983962 | 4.5e-7 | <= 6.44e-6 | pass |
|  | occupied orbital energies (worst of 10) | -65.18442566 | -65.18442699 | 1.3e-6 | <= 7.88e-6 | pass |
| Si LSDA | total energy | -288.2229448 | -288.2229444 | 4.5e-7 | <= 6.44e-6 | pass |
|  | occupied orbital energies (worst of 9) | -3.501186977 | -3.50118668 | 3.0e-7 | <= 7.88e-6 | pass |
| P LDA | total energy | -339.946219 | -339.9462183 | 6.4e-7 | <= 6.7e-6 | pass |
|  | occupied orbital energies (worst of 10) | -76.06189622 | -76.06189701 | 7.9e-7 | <= 8.4e-6 | pass |
| P LSDA | total energy | -340.0057943 | -340.0057936 | 6.4e-7 | <= 6.7e-6 | pass |
|  | occupied orbital energies (worst of 9) | -0.4501728581 | -0.4501725479 | 3.1e-7 | <= 8.4e-6 | pass |
| Cl LDA | total energy | -458.6641795 | -458.6641783 | 1.2e-6 | <= 7.29e-6 | pass |
|  | occupied orbital energies (worst of 10) | -100.3692282 | -100.3692287 | 5.1e-7 | <= 9.59e-6 | pass |
| Cl LSDA | total energy | -458.6714631 | -458.6714619 | 1.2e-6 | <= 7.29e-6 | pass |
|  | occupied orbital energies (worst of 10) | -100.3710142 | -100.3710145 | 2.9e-7 | <= 9.59e-6 | pass |
| Ar LDA | total energy | -525.946195 | -525.9461933 | 1.7e-6 | <= 7.63e-6 | pass |
|  | occupied orbital energies (worst of 10) | -10.79417244 | -10.79417224 | 2.1e-7 | <= 1.03e-5 | pass |
| Ar LSDA | total energy | -525.946195 | -525.9461933 | 1.7e-6 | <= 7.63e-6 | pass |
|  | occupied orbital energies (worst of 10) | -10.79417244 | -10.79417224 | 2.1e-7 | <= 1.03e-5 | pass |
| Fe LDA | total energy | -1261.093056 | -1261.093054 | 2.6e-6 | <= 1.13e-5 | pass |
|  | occupied orbital energies (worst of 14) | -254.2255031 | -254.2255037 | 5.8e-7 | <= 1.76e-5 | pass |
| Fe LSDA | total energy | -1261.223291 | -1261.223288 | 2.6e-6 | <= 1.13e-5 | pass |
|  | occupied orbital energies (worst of 14) | -254.20366 | -254.2036618 | 1.9e-6 | <= 1.76e-5 | pass |
| Cu LDA | total energy | -1637.785861 | -1637.785857 | 4.1e-6 | <= 1.32e-5 | pass |
|  | occupied orbital energies (worst of 14) | -320.7885174 | -320.7885182 | 8.4e-7 | <= 2.14e-5 | pass |
| Cu LSDA | total energy | -1637.793358 | -1637.793354 | 4.1e-6 | <= 1.32e-5 | pass |
|  | occupied orbital energies (worst of 13) | -33.47830977 | -33.47830835 | 1.4e-6 | <= 2.14e-5 | pass |
| Zn LDA | total energy | -1776.57385 | -1776.573846 | 4.8e-6 | <= 1.39e-5 | pass |
|  | occupied orbital energies (worst of 14) | -41.53132292 | -41.53132268 | 2.5e-7 | <= 2.28e-5 | pass |
| Zn LSDA | total energy | -1776.57385 | -1776.573846 | 4.8e-6 | <= 1.39e-5 | pass |
|  | occupied orbital energies (worst of 14) | -41.53132292 | -41.53132266 | 2.6e-7 | <= 2.28e-5 | pass |
| Kr LDA | total energy | -2750.147942 | -2750.147935 | 6.4e-6 | <= 1.88e-5 | pass |
|  | occupied orbital energies (worst of 16) | -509.9829863 | -509.9829868 | 5.2e-7 | <= 3.25e-5 | pass |
| Kr LSDA | total energy | -2750.147942 | -2750.147935 | 6.4e-6 | <= 1.88e-5 | pass |
|  | occupied orbital energies (worst of 16) | -509.9829863 | -509.9829868 | 5.2e-7 | <= 3.25e-5 | pass |
| Ag LDA | total energy | -5195.031219 | -5195.031205 | 1.4e-5 | <= 3.1e-5 | pass |
|  | occupied orbital energies (worst of 20) | -900.3245744 | -900.3245757 | 1.4e-6 | <= 5.7e-5 | pass |
| Ag LSDA | total energy | -5195.037356 | -5195.037342 | 1.4e-5 | <= 3.1e-5 | pass |
|  | occupied orbital energies (worst of 19) | -900.3230141 | -900.3230145 | 4.1e-7 | <= 5.7e-5 | pass |
| Xe LDA | total energy | -7228.856114 | -7228.856088 | 2.6e-5 | <= 4.11e-5 | pass |
|  | occupied orbital energies (worst of 22) | -1208.688988 | -1208.688986 | 1.8e-6 | <= 7.73e-5 | pass |
| Xe LSDA | total energy | -7228.856114 | -7228.856088 | 2.6e-5 | <= 4.11e-5 | pass |
|  | occupied orbital energies (worst of 22) | -1208.688988 | -1208.688986 | 1.8e-6 | <= 7.73e-5 | pass |
| Cs LDA | total energy | -7550.557718 | -7550.557689 | 2.9e-5 | <= 4.28e-5 | pass |
|  | occupied orbital energies (worst of 24) | -1256.738788 | -1256.738779 | 8.3e-6 | <= 8.05e-5 | pass |
| Au LDA | total energy | -17860.79097 | -17860.79092 | 5.6e-5 | <= 9.43e-5 | pass |
|  | occupied orbital energies (worst of 28) | -2683.508237 | -2683.508235 | 1.7e-6 | <= 1.84e-4 | pass |
| Au LSDA | total energy | -17860.7966 | -17860.79655 | 5.6e-5 | <= 9.43e-5 | pass |
|  | occupied orbital energies (worst of 27) | -22.07673288 | -22.07673166 | 1.2e-6 | <= 1.84e-4 | pass |
| Hg LDA | total energy | -18404.27425 | -18404.27419 | 5.8e-5 | <= 9.7e-5 | pass |
|  | occupied orbital energies (worst of 28) | -2755.022628 | -2755.022625 | 3.1e-6 | <= 1.89e-4 | pass |
| Rn LDA | total energy | -21861.34691 | -21861.34683 | 8.2e-5 | <= 1.14e-4 | pass |
|  | occupied orbital energies (worst of 30) | -3204.756277 | -3204.756271 | 5.9e-6 | <= 2.24e-4 | pass |
| U LDA | total energy | -25658.41794 | -25658.41783 | 1.1e-4 | <= 1.33e-4 | pass |
|  | occupied orbital energies (worst of 36) | -3689.355129 | -3689.355116 | 1.3e-5 | <= 2.62e-4 | pass |

Note: Tolerance 5e-6 Ha + 5e-9 |E| (orbitals: 5e-6 + 1e-8 |E total|). A finite basis is variational, so PySCF lies slightly above the solver and the gap grows with Z; the relative term allows for that basis-set error of the reference, not for an error of the solver.

### 5. Scalar-relativistic and non-relativistic energies with PW92 correlation, paired and spin-polarised (hartree)

Reference: GPAW all-electron atom (gpaw.atom.aeatom), gpaw 26.11.0

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He LDA | total energy, scalar-relativistic | -2.834586164 | -2.834586051 | 1.1e-7 | <= 2.14e-6 | pass |
|  | total energy, non-relativistic | -2.83445518 | -2.834455131 | 4.8e-8 | <= 2.14e-6 | pass |
|  | relativistic shift of the total energy | -1.309840e-4 | -1.309199e-4 | 6.4e-8 | <= 2e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 1) | -0.5702741686 | -0.5702738094 | 3.6e-7 | <= 5.06e-6 | pass |
| Li LDA | total energy, scalar-relativistic | -7.335400843 | -7.335400676 | 1.7e-7 | <= 2.37e-6 | pass |
|  | total energy, non-relativistic | -7.334610163 | -7.33461001 | 1.5e-7 | <= 2.37e-6 | pass |
|  | relativistic shift of the total energy | -7.906798e-4 | -7.906666e-4 | 1.3e-8 | <= 2.02e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 2) | -1.878377693 | -1.878377951 | 2.6e-7 | <= 5.15e-6 | pass |
| Li LSDA | total energy, scalar-relativistic | -7.34407583 | -7.344075665 | 1.7e-7 | <= 2.37e-6 | pass |
|  | total energy, non-relativistic | -7.343284222 | -7.343284083 | 1.4e-7 | <= 2.37e-6 | pass |
|  | relativistic shift of the total energy | -7.916079e-4 | -7.915820e-4 | 2.6e-8 | <= 2.02e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -1.867025562 | -1.867026165 | 6.0e-7 | <= 5.15e-6 | pass |
| Be LDA | total energy, scalar-relativistic | -14.44930201 | -14.44930169 | 3.2e-7 | <= 2.72e-6 | pass |
|  | total energy, non-relativistic | -14.44647348 | -14.44647319 | 2.9e-7 | <= 2.72e-6 | pass |
|  | relativistic shift of the total energy | -0.002828534125 | -0.002828506388 | 2.8e-8 | <= 2.06e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 2) | -3.856719478 | -3.85671916 | 3.2e-7 | <= 5.29e-6 | pass |
| C LDA | total energy, scalar-relativistic | -37.44059694 | -37.44059616 | 7.8e-7 | <= 3.87e-6 | pass |
|  | total energy, non-relativistic | -37.4243739 | -37.42437314 | 7.6e-7 | <= 3.87e-6 | pass |
|  | relativistic shift of the total energy | -0.01622304151 | -0.01622302092 | 2.1e-8 | <= 2.32e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -9.951970342 | -9.951969755 | 5.9e-7 | <= 5.75e-6 | pass |
| C LSDA | total energy, scalar-relativistic | -37.48447057 | -37.48446979 | 7.8e-7 | <= 3.87e-6 | pass |
|  | total energy, non-relativistic | -37.46825718 | -37.4682564 | 7.8e-7 | <= 3.87e-6 | pass |
|  | relativistic shift of the total energy | -0.01621339159 | -0.01621339082 | 7.7e-10 | <= 2.32e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -9.909985676 | -9.909984766 | 9.1e-7 | <= 5.75e-6 | pass |
| N LDA | total energy, scalar-relativistic | -54.05457194 | -54.05457088 | 1.1e-6 | <= 4.7e-6 | pass |
|  | total energy, non-relativistic | -54.0231684 | -54.02316731 | 1.1e-6 | <= 4.7e-6 | pass |
|  | relativistic shift of the total energy | -0.03140353963 | -0.03140356705 | 2.7e-8 | <= 2.63e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -14.02021439 | -14.02021368 | 7.1e-7 | <= 6.08e-6 | pass |
| N LSDA | total energy, scalar-relativistic | -54.16576726 | -54.16576612 | 1.1e-6 | <= 4.71e-6 | pass |
|  | total energy, non-relativistic | -54.13438674 | -54.13438566 | 1.1e-6 | <= 4.71e-6 | pass |
|  | relativistic shift of the total energy | -0.03138051488 | -0.03138046823 | 4.7e-8 | <= 2.63e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -13.93911323 | -13.93911197 | 1.3e-6 | <= 6.08e-6 | pass |
| N+ LDA | total energy, scalar-relativistic | -53.5499714 | -53.54997033 | 1.1e-6 | <= 4.68e-6 | pass |
|  | total energy, non-relativistic | -53.51835988 | -53.51835879 | 1.1e-6 | <= 4.68e-6 | pass |
|  | relativistic shift of the total energy | -0.0316115173 | -0.03161153769 | 2.0e-8 | <= 2.63e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -14.6432226 | -14.64322174 | 8.6e-7 | <= 6.07e-6 | pass |
| N+ LSDA | total energy, scalar-relativistic | -53.61497129 | -53.61497018 | 1.1e-6 | <= 4.68e-6 | pass |
|  | total energy, non-relativistic | -53.58336588 | -53.58336478 | 1.1e-6 | <= 4.68e-6 | pass |
|  | relativistic shift of the total energy | -0.03160541508 | -0.03160539817 | 1.7e-8 | <= 2.63e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -14.5926486 | -14.59264754 | 1.1e-6 | <= 6.07e-6 | pass |
| O LDA | total energy, scalar-relativistic | -74.52633416 | -74.52633274 | 1.4e-6 | <= 5.73e-6 | pass |
|  | total energy, non-relativistic | -74.4706922 | -74.47069074 | 1.5e-6 | <= 5.72e-6 | pass |
|  | relativistic shift of the total energy | -0.05564195987 | -0.05564199492 | 3.5e-8 | <= 3.11e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -18.77404807 | -18.77404721 | 8.5e-7 | <= 6.49e-6 | pass |
| O LSDA | total energy, scalar-relativistic | -74.58046414 | -74.58046271 | 1.4e-6 | <= 5.73e-6 | pass |
|  | total energy, non-relativistic | -74.5248303 | -74.52482884 | 1.5e-6 | <= 5.73e-6 | pass |
|  | relativistic shift of the total energy | -0.05563383734 | -0.05563386512 | 2.8e-8 | <= 3.11e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 6) | -18.72943838 | -18.72943669 | 1.7e-6 | <= 6.49e-6 | pass |
| O+ LDA | total energy, scalar-relativistic | -73.91686008 | -73.91685866 | 1.4e-6 | <= 5.7e-6 | pass |
|  | total energy, non-relativistic | -73.86091795 | -73.86091646 | 1.5e-6 | <= 5.69e-6 | pass |
|  | relativistic shift of the total energy | -0.05594213477 | -0.05594219138 | 5.7e-8 | <= 3.12e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -19.46682444 | -19.46682338 | 1.1e-6 | <= 6.48e-6 | pass |
| O+ LSDA | total energy, scalar-relativistic | -74.07000476 | -74.07000328 | 1.5e-6 | <= 5.7e-6 | pass |
|  | total energy, non-relativistic | -74.01407235 | -74.01407084 | 1.5e-6 | <= 5.7e-6 | pass |
|  | relativistic shift of the total energy | -0.05593240701 | -0.05593243972 | 3.3e-8 | <= 3.12e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -19.3739219 | -19.37392048 | 1.4e-6 | <= 6.48e-6 | pass |
| F LDA | total energy, scalar-relativistic | -99.1888838 | -99.18888228 | 1.5e-6 | <= 6.96e-6 | pass |
|  | total energy, non-relativistic | -99.09668587 | -99.09668418 | 1.7e-6 | <= 6.95e-6 | pass |
|  | relativistic shift of the total energy | -0.0921979285 | -0.09219810609 | 1.8e-7 | <= 3.84e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -24.21580955 | -24.2158087 | 8.5e-7 | <= 6.98e-6 | pass |
| F LSDA | total energy, scalar-relativistic | -99.20339183 | -99.20338997 | 1.9e-6 | <= 6.96e-6 | pass |
|  | total energy, non-relativistic | -99.1111951 | -99.1111934 | 1.7e-6 | <= 6.96e-6 | pass |
|  | relativistic shift of the total energy | -0.09219673153 | -0.09219657341 | 1.6e-7 | <= 3.84e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 6) | -24.19648949 | -24.19648804 | 1.5e-6 | <= 6.98e-6 | pass |
| Ne LDA | total energy, scalar-relativistic | -128.3748641 | -128.3748621 | 2.0e-6 | <= 8.42e-6 | pass |
|  | total energy, non-relativistic | -128.2299172 | -128.229915 | 2.2e-6 | <= 8.41e-6 | pass |
|  | relativistic shift of the total energy | -0.1449469135 | -0.1449471055 | 1.9e-7 | <= 4.9e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -30.34743868 | -30.34743763 | 1.1e-6 | <= 7.57e-6 | pass |
| Na LDA | total energy, scalar-relativistic | -161.6556277 | -161.6556253 | 2.4e-6 | <= 1.01e-5 | pass |
|  | total energy, non-relativistic | -161.436188 | -161.436185 | 3.0e-6 | <= 1.01e-5 | pass |
|  | relativistic shift of the total energy | -0.2194396995 | -0.2194402618 | 5.6e-7 | <= 6.39e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 4) | -37.7818969 | -37.78189636 | 5.4e-7 | <= 8.23e-6 | pass |
| Na LSDA | total energy, scalar-relativistic | -161.6630818 | -161.6630792 | 2.6e-6 | <= 1.01e-5 | pass |
|  | total energy, non-relativistic | -161.443632 | -161.4436291 | 3.0e-6 | <= 1.01e-5 | pass |
|  | relativistic shift of the total energy | -0.2194497885 | -0.2194501093 | 3.2e-7 | <= 6.39e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 7) | -37.77605942 | -37.7760586 | 8.2e-7 | <= 8.23e-6 | pass |
| Na+ LDA | total energy, scalar-relativistic | -161.4655711 | -161.4655685 | 2.6e-6 | <= 1.01e-5 | pass |
|  | total energy, non-relativistic | -161.2464158 | -161.2464128 | 3.0e-6 | <= 1.01e-5 | pass |
|  | relativistic shift of the total energy | -0.2191553375 | -0.2191557647 | 4.3e-7 | <= 6.38e-6 | pass |
|  | scalar-relativistic orbital energies (worst of 3) | -38.06730678 | -38.06730511 | 1.7e-6 | <= 8.23e-6 | pass |
| Si LDA | total energy, scalar-relativistic | -288.8215842 | -288.8215795 | 4.7e-6 | <= 1.64e-5 | pass |
|  | total energy, non-relativistic | -288.1937353 | -288.1937301 | 5.2e-6 | <= 1.64e-5 | pass |
|  | relativistic shift of the total energy | -0.6278488578 | -0.6278493626 | 5.0e-7 | <= 1.46e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -65.35727858 | -65.35727669 | 1.9e-6 | <= 1.08e-5 | pass |
| Si LSDA | total energy, scalar-relativistic | -288.8456571 | -288.8456525 | 4.7e-6 | <= 1.64e-5 | pass |
|  | total energy, non-relativistic | -288.2178126 | -288.2178074 | 5.2e-6 | <= 1.64e-5 | pass |
|  | relativistic shift of the total energy | -0.6278445352 | -0.6278450697 | 5.3e-7 | <= 1.46e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 9) | -65.34431757 | -65.34431564 | 1.9e-6 | <= 1.08e-5 | pass |
| P LDA | total energy, scalar-relativistic | -340.7885439 | -340.7885382 | 5.7e-6 | <= 1.9e-5 | pass |
|  | total energy, non-relativistic | -339.9412012 | -339.9411952 | 6.0e-6 | <= 1.9e-5 | pass |
|  | relativistic shift of the total energy | -0.8473426943 | -0.8473430906 | 4.0e-7 | <= 1.89e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -76.29387221 | -76.29386997 | 2.2e-6 | <= 1.18e-5 | pass |
| P LSDA *4 | total energy, scalar-relativistic | -340.8473887 | -340.8473626 | 2.6e-5 | <= 7.62e-5 | pass |
|  | total energy, non-relativistic | -340.0000523 | -340.0000244 | 2.8e-5 | <= 7.6e-5 | pass |
|  | relativistic shift of the total energy | -0.8473364096 | -0.8473382233 | 1.8e-6 | <= 1.89e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 9) | -76.26873669 | -76.26872469 | 1.2e-5 | <= 4.73e-5 | pass |
| Cl LDA *4 | total energy, scalar-relativistic | -460.1171511 | -460.1171215 | 3.0e-5 | <= 1e-4 | pass |
|  | total energy, non-relativistic | -458.6582824 | -458.6582459 | 3.6e-5 | <= 9.97e-5 | pass |
|  | relativistic shift of the total energy | -1.458868672 | -1.458875635 | 7.0e-6 | <= 3.12e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -100.7640314 | -100.7640182 | 1.3e-5 | <= 5.68e-5 | pass |
| Cl LSDA | total energy, scalar-relativistic | -460.1243794 | -460.1243729 | 6.6e-6 | <= 2.5e-5 | pass |
|  | total energy, non-relativistic | -458.66551 | -458.6655022 | 7.8e-6 | <= 2.49e-5 | pass |
|  | relativistic shift of the total energy | -1.458869397 | -1.458870688 | 1.3e-6 | <= 3.12e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 10) | -100.7591925 | -100.7591898 | 2.7e-6 | <= 1.42e-5 | pass |
| Ar LDA | total energy, scalar-relativistic | -527.8091936 | -527.809187 | 6.5e-6 | <= 2.84e-5 | pass |
|  | total energy, non-relativistic | -525.9397935 | -525.9397846 | 8.9e-6 | <= 2.83e-5 | pass |
|  | relativistic shift of the total energy | -1.869400137 | -1.869402449 | 2.3e-6 | <= 3.94e-5 | pass |
|  | scalar-relativistic orbital energies (worst of 5) | -114.3030733 | -114.3030707 | 2.6e-6 | <= 1.56e-5 | pass |
| Fe LDA *4 | total energy, scalar-relativistic | -1270.189082 | -1270.18901 | 7.2e-5 | <= 2.62e-4 | pass |
|  | total energy, non-relativistic | -1261.08296 | -1261.082868 | 9.2e-5 | <= 2.6e-4 | pass |
|  | relativistic shift of the total energy | -9.10612206 | -9.106141688 | 2.0e-5 | <= 1.84e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 7) | -256.6303326 | -256.6302986 | 3.4e-5 | <= 1.22e-4 | pass |
| Fe LSDA *16 | total energy, scalar-relativistic | -1270.318176 | -1270.317843 | 3.3e-4 | <= 1.05e-3 | pass |
|  | total energy, non-relativistic | -1261.212957 | -1261.212571 | 3.9e-4 | <= 1.04e-3 | pass |
|  | relativistic shift of the total energy | -9.105218632 | -9.10527144 | 5.3e-5 | <= 1.84e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -256.6076423 | -256.6074857 | 1.6e-4 | <= 4.87e-4 | pass |
| Cu LDA *16 | total energy, scalar-relativistic | -1652.263508 | -1652.263096 | 4.1e-4 | <= 1.35e-3 | pass |
|  | total energy, non-relativistic | -1637.773902 | -1637.77342 | 4.8e-4 | <= 1.34e-3 | pass |
|  | relativistic shift of the total energy | -14.48960543 | -14.4896754 | 7.0e-5 | <= 2.92e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 7) | -324.6199602 | -324.6197664 | 1.9e-4 | <= 6.09e-4 | pass |
| Cu LSDA *16 | total energy, scalar-relativistic | -1652.270808 | -1652.270395 | 4.1e-4 | <= 1.35e-3 | pass |
|  | total energy, non-relativistic | -1637.781183 | -1637.780697 | 4.9e-4 | <= 1.34e-3 | pass |
|  | relativistic shift of the total energy | -14.48962507 | -14.48969771 | 7.3e-5 | <= 2.92e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 13) | -324.6180289 | -324.6178344 | 1.9e-4 | <= 6.09e-4 | pass |
| Zn LDA *4 | total energy, scalar-relativistic | -1793.320225 | -1793.320132 | 9.3e-5 | <= 3.67e-4 | pass |
|  | total energy, non-relativistic | -1776.561478 | -1776.561354 | 1.2e-4 | <= 3.63e-4 | pass |
|  | relativistic shift of the total energy | -16.75874603 | -16.75877768 | 3.2e-5 | <= 3.37e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 7) | -349.3834594 | -349.383415 | 4.4e-5 | <= 1.63e-4 | pass |
| Kr LDA *16 | total energy, scalar-relativistic | -2786.842983 | -2786.842352 | 6.3e-4 | <= 2.26e-3 | pass |
|  | total energy, non-relativistic | -2750.133307 | -2750.132553 | 7.5e-4 | <= 2.23e-3 | pass |
|  | relativistic shift of the total energy | -36.70967517 | -36.70979901 | 1.2e-4 | <= 7.36e-4 | pass |
|  | scalar-relativistic orbital energies (worst of 8) | -519.4775833 | -519.4772866 | 3.0e-4 | <= 9.72e-4 | pass |
| Ag LDA *16 | total energy, scalar-relativistic | -5311.134445 | -5311.133378 | 1.1e-3 | <= 4.28e-3 | pass |
|  | total energy, non-relativistic | -5195.011745 | -5195.010414 | 1.3e-3 | <= 4.19e-3 | pass |
|  | relativistic shift of the total energy | -116.1226995 | -116.1229636 | 2.6e-4 | <= 2.32e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 10) | -929.7205051 | -929.7200067 | 5.0e-4 | <= 1.78e-3 | pass |
| Ag LSDA *16 | total energy, scalar-relativistic | -5311.140365 | -5311.139294 | 1.1e-3 | <= 4.28e-3 | pass |
|  | total energy, non-relativistic | -5195.017691 | -5195.01636 | 1.3e-3 | <= 4.19e-3 | pass |
|  | relativistic shift of the total energy | -116.1226747 | -116.1229346 | 2.6e-4 | <= 2.32e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 19) | -929.7191457 | -929.7186459 | 5.0e-4 | <= 1.78e-3 | pass |
| Xe LDA *16 | total energy, scalar-relativistic | -7441.362072 | -7441.360671 | 1.4e-3 | <= 5.99e-3 | pass |
|  | total energy, non-relativistic | -7228.834171 | -7228.832387 | 1.8e-3 | <= 5.82e-3 | pass |
|  | relativistic shift of the total energy | -212.5279012 | -212.5282838 | 3.8e-4 | <= 4.25e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 11) | -1261.818235 | -1261.817584 | 6.5e-4 | <= 2.46e-3 | pass |
| Cs LDA *67 | total energy, scalar-relativistic | -7780.833602 | -7780.827192 | 6.4e-3 | <= 2.61e-2 | pass |
|  | total energy, non-relativistic | -7550.535495 | -7550.52764 | 7.9e-3 | <= 2.53e-2 | pass |
|  | relativistic shift of the total energy | -230.2981072 | -230.299552 | 1.4e-3 | <= 4.61e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 12) | -1314.214609 | -1314.211659 | 2.9e-3 | <= 1.07e-2 | pass |
| Cs LSDA *67 | total energy, scalar-relativistic | -7780.837745 | -7780.831335 | 6.4e-3 | <= 2.61e-2 | pass |
|  | total energy, non-relativistic | -7550.539519 | -7550.531659 | 7.9e-3 | <= 2.53e-2 | pass |
|  | relativistic shift of the total energy | -230.2982258 | -230.2996769 | 1.5e-3 | <= 4.61e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 23) | -1314.212584 | -1314.209635 | 2.9e-3 | <= 1.07e-2 | pass |
| Gd LDA *67 | total energy, scalar-relativistic | -11263.56616 | -11263.55751 | 8.7e-3 | <= 3.77e-2 | pass |
|  | total energy, non-relativistic | -10816.6275 | -10816.61672 | 1.1e-2 | <= 3.62e-2 | pass |
|  | relativistic shift of the total energy | -446.938655 | -446.9407815 | 2.1e-3 | <= 8.94e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -1839.582573 | -1839.578635 | 3.9e-3 | <= 1.54e-2 | pass |
| Gd LSDA *67 | total energy, scalar-relativistic | -11263.91094 | -11263.90229 | 8.7e-3 | <= 3.77e-2 | pass |
|  | total energy, non-relativistic | -10816.98902 | -10816.97823 | 1.1e-2 | <= 3.62e-2 | pass |
|  | relativistic shift of the total energy | -446.9219242 | -446.9240596 | 2.1e-3 | <= 8.94e-3 | pass |
|  | scalar-relativistic orbital energies (worst of 26) | -1839.542933 | -1839.538995 | 3.9e-3 | <= 1.54e-2 | pass |
| W LDA *67 | total energy, scalar-relativistic | -16133.09603 | -16133.08431 | 1.2e-2 | <= 5.39e-2 | pass |
|  | total energy, non-relativistic | -15283.41777 | -15283.40318 | 1.5e-2 | <= 5.11e-2 | pass |
|  | relativistic shift of the total energy | -849.6782595 | -849.6811362 | 2.9e-3 | <= 1.7e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -2551.862534 | -2551.857278 | 5.3e-3 | <= 2.18e-2 | pass |
| W LSDA *67 | total energy, scalar-relativistic | -16133.17115 | -16133.15943 | 1.2e-2 | <= 5.39e-2 | pass |
|  | total energy, non-relativistic | -15283.49524 | -15283.48064 | 1.5e-2 | <= 5.11e-2 | pass |
|  | relativistic shift of the total energy | -849.675912 | -849.678788 | 2.9e-3 | <= 1.7e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 27) | -2551.849764 | -2551.844508 | 5.3e-3 | <= 2.18e-2 | pass |
| Au LDA *67 | total energy, scalar-relativistic | -19001.36474 | -19001.3512 | 1.4e-2 | <= 6.35e-2 | pass |
|  | total energy, non-relativistic | -17860.75752 | -17860.74081 | 1.7e-2 | <= 5.97e-2 | pass |
|  | relativistic shift of the total energy | -1140.607221 | -1140.610394 | 3.2e-3 | <= 2.28e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -2966.539515 | -2966.533485 | 6.0e-3 | <= 2.57e-2 | pass |
| Au LSDA *67 | total energy, scalar-relativistic | -19001.37005 | -19001.35651 | 1.4e-2 | <= 6.35e-2 | pass |
|  | total energy, non-relativistic | -17860.76297 | -17860.74623 | 1.7e-2 | <= 5.97e-2 | pass |
|  | relativistic shift of the total energy | -1140.60708 | -1140.610283 | 3.2e-3 | <= 2.28e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 27) | -2966.538667 | -2966.532637 | 6.0e-3 | <= 2.57e-2 | pass |
| Au+ LDA *67 | total energy, scalar-relativistic | -19001.0058 | -19000.99234 | 1.3e-2 | <= 6.35e-2 | pass |
|  | total energy, non-relativistic | -17860.47798 | -17860.46127 | 1.7e-2 | <= 5.97e-2 | pass |
|  | relativistic shift of the total energy | -1140.527813 | -1140.531061 | 3.2e-3 | <= 2.28e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 13) | -2966.854492 | -2966.848484 | 6.0e-3 | <= 2.57e-2 | pass |
| Hg LDA *400 | total energy, scalar-relativistic | -19611.97603 | -19611.88416 | 9.2e-2 | <= 3.93e-1 | pass |
|  | total energy, non-relativistic | -18404.24048 | -18404.13693 | 1.0e-1 | <= 3.69e-1 | pass |
|  | relativistic shift of the total energy | -1207.735554 | -1207.747227 | 1.2e-2 | <= 2.42e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -3054.671724 | -3054.630879 | 4.1e-2 | <= 1.59e-1 | pass |
| Hg+ LDA *67 | total energy, scalar-relativistic | -19611.57026 | -19611.55633 | 1.4e-2 | <= 6.55e-2 | pass |
|  | total energy, non-relativistic | -18403.90925 | -18403.89208 | 1.7e-2 | <= 6.15e-2 | pass |
|  | relativistic shift of the total energy | -1207.661002 | -1207.664244 | 3.2e-3 | <= 2.42e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 14) | -3055.008208 | -3055.00201 | 6.2e-3 | <= 2.65e-2 | pass |
| Hg+ LSDA *67 | total energy, scalar-relativistic | -19611.57663 | -19611.5627 | 1.4e-2 | <= 6.55e-2 | pass |
|  | total energy, non-relativistic | -18403.91601 | -18403.89886 | 1.7e-2 | <= 6.15e-2 | pass |
|  | relativistic shift of the total energy | -1207.660612 | -1207.663835 | 3.2e-3 | <= 2.42e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 27) | -3055.007649 | -3055.001452 | 6.2e-3 | <= 2.65e-2 | pass |
| Pb LDA *67 | total energy, scalar-relativistic | -20870.69353 | -20870.67876 | 1.5e-2 | <= 6.97e-2 | pass |
|  | total energy, non-relativistic | -19518.95888 | -19518.94082 | 1.8e-2 | <= 6.52e-2 | pass |
|  | relativistic shift of the total energy | -1351.734652 | -1351.737941 | 3.3e-3 | <= 2.7e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 15) | -3236.487957 | -3236.481405 | 6.6e-3 | <= 2.82e-2 | pass |
| Pb LSDA *400 | total energy, scalar-relativistic | -20870.71131 | -20870.61355 | 9.8e-2 | <= 4.18e-1 | pass |
|  | total energy, non-relativistic | -19518.97607 | -19518.86707 | 1.1e-1 | <= 3.91e-1 | pass |
|  | relativistic shift of the total energy | -1351.735239 | -1351.746486 | 1.1e-2 | <= 2.7e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 29) | -3236.482855 | -3236.439508 | 4.3e-2 | <= 1.69e-1 | pass |
| Rn LDA *67 | total energy, scalar-relativistic | -23544.36425 | -23544.34767 | 1.7e-2 | <= 7.86e-2 | pass |
|  | total energy, non-relativistic | -21861.31137 | -21861.29142 | 2.0e-2 | <= 7.3e-2 | pass |
|  | relativistic shift of the total energy | -1683.052876 | -1683.056249 | 3.4e-3 | <= 3.37e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 15) | -3622.650391 | -3622.643076 | 7.3e-3 | <= 3.17e-2 | pass |
| U LDA *400 | total energy, scalar-relativistic | -27965.10293 | -27964.96886 | 1.3e-1 | <= 5.6e-1 | pass |
|  | total energy, non-relativistic | -25658.38038 | -25658.24195 | 1.4e-1 | <= 5.14e-1 | pass |
|  | relativistic shift of the total energy | -2306.722558 | -2306.726904 | 4.3e-3 | <= 4.61e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 18) | -4263.827709 | -4263.768944 | 5.9e-2 | <= 2.26e-1 | pass |
| U LSDA *400 | total energy, scalar-relativistic | -27965.1544 | -27965.0203 | 1.3e-1 | <= 5.6e-1 | pass |
|  | total energy, non-relativistic | -25658.4368 | -25658.29837 | 1.4e-1 | <= 5.14e-1 | pass |
|  | relativistic shift of the total energy | -2306.717607 | -2306.721926 | 4.3e-3 | <= 4.61e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 34) | -4263.818767 | -4263.759992 | 5.9e-2 | <= 2.26e-1 | pass |
| Fm LDA *400 | total energy, scalar-relativistic | -34716.86626 | -34716.69078 | 1.8e-1 | <= 6.95e-1 | pass |
|  | total energy, non-relativistic | -31276.60183 | -31276.43727 | 1.6e-1 | <= 6.26e-1 | pass |
|  | relativistic shift of the total energy | -3440.264423 | -3440.253512 | 1.1e-2 | <= 6.88e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 17) | -5251.101034 | -5251.024806 | 7.6e-2 | <= 2.8e-1 | pass |
| Fm LSDA *400 | total energy, scalar-relativistic | -34716.88574 | -34716.7103 | 1.8e-1 | <= 6.95e-1 | pass |
|  | total energy, non-relativistic | -31276.62288 | -31276.45832 | 1.6e-1 | <= 6.26e-1 | pass |
|  | relativistic shift of the total energy | -3440.26286 | -3440.251988 | 1.1e-2 | <= 6.88e-2 | pass |
|  | scalar-relativistic orbital energies (worst of 34) | -5251.099657 | -5251.023443 | 7.6e-2 | <= 2.8e-1 | pass |
| Og LDA *400 | total energy, scalar-relativistic | -54465.23599 | -54465.07663 | 1.6e-1 | <= 1.09e0 | pass |
|  | total energy, non-relativistic | -46316.38994 | -46316.15803 | 2.3e-1 | <= 9.27e-1 | pass |
|  | relativistic shift of the total energy | -8148.846056 | -8148.9186 | 7.3e-2 | <= 1.63e-1 | pass |
|  | scalar-relativistic orbital energies (worst of 19) | -8301.061154 | -8300.999778 | 6.1e-2 | <= 4.38e-1 | pass |

Note: Closed-shell atoms appear once: with every shell full the spin-polarised calculation is the same calculation.

Note: Rows marked *N (31 of them): GPAW converged only with an inner radial grid N times coarser than its finest, and its own error grows with it (its deepest levels come out about 1e-5 of their value too high on its default grid). The tolerance on absolute energies is widened N times for those rows. That is a limit of the reference, stated here so nobody reads it as agreement to 2e-6 Ha for heavy atoms. GPAW error largely cancels in the relativistic shift, whose tolerance (2e-6 Ha + 2e-5 of the shift) is the same for every row. Table 6 checks the heavy-atom levels without this handicap.

### 6. Every scalar-relativistic level of Ne, Xe, Au, U and Og in a fixed potential (hartree)

Reference: independent solution of the second-order Koelling-Harmon equation with SciPy DOP853, scipy 1.18.1; same potential (stored in the file), same speed of light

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

### 13. Levels in the tail-corrected potentials of the treatment the page opens with (spin-polarised, scalar-relativistic, Latter tail; hartree)

Reference: the same independent SciPy DOP853 solution, scipy 1.18.1; spin-up and spin-down potentials stored in the file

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

Note: The tail correction (R. Latter, Phys. Rev. 99, 510 (1955)) replaces the potential far from the atom by -(q+1)/r. Every atom on the page is solved with it; the reference comparisons of tables 4, 5, 7 and 8 are made with it switched off (the plain functional), because PySCF and GPAW have no such correction. This table checks the levels the page shows in the same tail-corrected potentials; it does not check the self-consistency of those potentials against another code.

Note: The ionisation energy on the page's tile is not an orbital energy: it is a difference of two total energies with the plain functional (table 12).

### 14. The original integrator (both treatment switches off) against the newer one, same model with the tail correction (hartree)

Reference: solver.js with accurate:true, the integrator that tables 4 and 5 validate against PySCF and GPAW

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

Note: Table 3 shows that the paired, non-relativistic treatment still returns the numbers of the original solver bit for bit. That is a regression check, not a validation: the original integrator is coarser than the one compared with PySCF and GPAW. This table gives its numerical error: up to 0.02 hartree in the total energy of xenon (3 parts in a million) and up to 0.001 hartree (0.02 eV) in an orbital energy.

### 7. What "scalar-relativistic" leaves out: shifts against the four-component equation (hartree)

Reference: PySCF four-component Dirac-Kohn-Sham in an uncontracted cc-pVTZ basis, pyscf 2.15.1

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| He | relativistic shift of the total energy | -1.310134e-4 | -1.295047e-4 | 1.5e-6 | <= 3.89e-6 | pass |
|  | relativistic shift of the 1s level | -1.789531e-5 | -1.519906e-5 | 2.7e-6 | <= 5.76e-6 | pass |
|  | for comparison: spin-free one-electron X2C shift (PySCF) | -1.310134e-4 | -1.026212e-4 | 2.8e-5 | - | info |
| Ne | relativistic shift of the total energy | -0.1449476088 | -0.1443627657 | 5.8e-4 | <= 4.33e-3 | pass |
|  | relativistic shift of the 1s level | -0.04166843294 | -0.04047687458 | 1.2e-3 | <= 2.03e-3 | pass |
|  | for comparison: spin-free one-electron X2C shift (PySCF) | -0.1449476088 | -0.136706969 | 8.2e-3 | - | info |

Note: Only He and Ne: PySCF four-component calculations did not converge for Be or Ar in this basis. The small basis limits the reference to about one per cent, hence the 3% tolerance. X2C is a different, cruder approximation and is shown, not used as a reference.

### 8. Negative ions (eV)

Reference: PySCF with aug-cc-pV5Z, pyscf 2.15.1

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

Note: In plain LDA the extra electron of most negative ions is not bound at all. A basis-set code holds it with its basis, the solver with the Latter tail; neither is "the" LDA answer, so the tolerance is a loose 0.25 eV and the row above shows how far the reference moves with its own basis.

### 9. Convergence of every element and ion in every treatment

Reference: none: each run must converge, or report a negative ion as unbound

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| non-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (169 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| spin-polarised | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (170 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| scalar-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (189 negative ions reported unbound) | all converge | 0 | 0 failures | pass |
| spin-polarised + scalar-relativistic | 706 runs: Z 1 to 118, charges -1, 0, +1, with and without the Latter tail | all converged (192 negative ions reported unbound) | all converge | 0 | 0 failures | pass |

### 10. First ionisation energy against measurement: accuracy statistics, not pass/fail (eV)

Reference: the measured first ionisation energies the page ships (src/data.js, column 3)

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

Note: The values are the ones the page shows for each treatment (stored in src/data.js). They are E(ion) - E(atom) from two self-consistent total energies with the plain functional; hydrogen, with one electron, is solved exactly. These are errors of the model (the local density approximation for a spherical atom), not of the numerics, which tables 1 to 6 bound at a millionth of this size. Relativity alone makes the average worse; the two options together give the smallest mean error.

### 11. Trends the treatments must reproduce

Reference: the measured ionisation energies shipped in src/data.js; the direction of each effect is textbook physics

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| gold | relativity contracts the 6s shell by more than 10% (mean radius, A) | 1.753 -> 1.501 (-14.4%) | shrinks by > 10% | 14.4% | > 10% | pass |
|  | and brings the ionisation energy closer to the measured 9.226 eV | 7.61 -> 9.92 | 9.226 | 0.69 | < 1.62 | pass |
| mercury | relativity contracts the 6s shell by more than 10% (mean radius, A) | 1.627 -> 1.417 (-12.9%) | shrinks by > 10% | 12.9% | > 10% | pass |
|  | and brings the ionisation energy closer to the measured 10.438 eV | 9.01 -> 10.87 | 10.438 | 0.43 | < 1.43 | pass |
| nitrogen and oxygen | spin polarisation restores IE(N) > IE(O), which the paired treatment gets backwards (eV) | paired 13.74 / 16.60, spin 15.00 / 13.90 | 14.534 / 13.618 | - | order | pass |
| all elements | both options together give the smallest mean error (eV): paired / spin / relativistic / both | 0.713 / 0.579 / 0.588 / 0.314 | both is smallest | - | smallest | pass |

### 12. The ionisation energies stored in the page for each treatment equal what the solver computes now (eV)

Reference: recomputed here with solver.js; stored values are rounded to 0.01 eV

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| paired, non-relativistic (LDA) | stored value against recomputation, Z 2 to 118 (original integrator, as stored) (worst of 117) | 8.5600 | 8.5550 | 5.0e-3 | <= 6e-3 | pass |
| spin-polarised (LSDA) | stored value against recomputation, Z 2 to 118 (worst of 117) | 8.6900 | 8.6950 | 5.0e-3 | <= 6e-3 | pass |
| scalar-relativistic | stored value against recomputation, Z 2 to 118 (worst of 117) | 8.5200 | 8.5150 | 5.0e-3 | <= 6e-3 | pass |
| spin-polarised + scalar-relativistic | stored value against recomputation, Z 2 to 118 (worst of 117) | 6.4000 | 6.3950 | 5.0e-3 | <= 6e-3 | pass |
| paired: the two integrators of the solver against each other | ionisation energy from the original integrator against the newer one, Z 2 to 118 (worst of 117) | 9.5262 | 9.5277 | 1.6e-3 | <= 2e-3 | pass |
| hydrogen | stored value (all four treatments) against the one-electron level solved without a functional (worst of 4) | 13.6100 | 13.6057 | 4.3e-3 | <= 6e-3 | pass |

Note: Limit 0.006 eV: half a unit of the last stored digit, plus 0.001 for the rounding of the hartree-to-eV factor.


## Molecules: energies, orbital energies and dipoles for every method and basis set

### 1. Coverage: every method with every basis set, closed shell and open shell

Reference: the lists the engine itself reports (methods() and basisSets())

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Hartree-Fock | 5 basis sets x closed and open shell | 44 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: LDA | 5 basis sets x closed and open shell | 15 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: PBE | 5 basis sets x closed and open shell | 20 cases, every combination present | every combination | 0 | 0 missing | pass |
| DFT: B3LYP | 5 basis sets x closed and open shell | 18 cases, every combination present | every combination | 0 | 0 missing | pass |
| MP2 | 5 basis sets x closed and open shell | 18 cases, every combination present | every combination | 0 | 0 missing | pass |

### 2. Hartree-Fock: total energy (hartree), orbital energies (hartree), dipole (debye)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2 / sto-3g, 2 functions | total energy | -1.11675931 | -1.11675931 | 1.8e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 2) | 0.671143 | 0.671143 | 6.2e-14 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.8e-15 | <= 5e-4 | pass |
| H2 / 6-31g, 4 functions | total energy | -1.12675531 | -1.12675531 | 7.7e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 4) | 1.404412 | 1.404411 | 5.1e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 4.0e-15 | <= 5e-4 | pass |
| H2O / sto-3g, 7 functions | total energy | -74.96302316 | -74.96302316 | 1.5e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -20.241862 | -20.241863 | 8.1e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.72531 | 1.72531 | 4.1e-6 | <= 5e-4 | pass |
| H2O / 3-21g, 13 functions | total energy | -75.58540889 | -75.58540889 | 7.2e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -20.428275 | -20.428274 | 3.4e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.43563 | 2.43563 | 3.8e-6 | <= 5e-4 | pass |
| H2O / 6-31g, 13 functions | total energy | -75.98397447 | -75.98397447 | 2.8e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -20.560521 | -20.560521 | 4.6e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.63100 | 2.63101 | 6.4e-6 | <= 5e-4 | pass |
| H2O / 6-31g*, 19 functions | total energy | -76.01050500 | -76.01050500 | 6.6e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -20.560507 | -20.560507 | 1.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.22602 | 2.22602 | 5.8e-6 | <= 5e-4 | pass |
| H2O / def2-svp, 24 functions | total energy | -75.96098399 | -75.96098399 | 7.7e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -0.498066 | -0.498066 | 2.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 2.13347 | 2.13347 | 1.9e-6 | <= 5e-4 | pass |
| NH3 / 6-31g*, 21 functions | total energy | -56.18388312 | -56.18388312 | 1.7e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 21) | -15.540240 | -15.540240 | 6.9e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.98110 | 1.98110 | 1.6e-6 | <= 5e-4 | pass |
| CH4 / def2-svp, 34 functions | total energy | -40.16917738 | -40.16917738 | 1.7e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 34) | 2.955962 | 2.955962 | 1.5e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.7e-14 | <= 5e-4 | pass |
| HF / 6-31g*, 17 functions | total energy | -100.00286265 | -100.00286265 | 8.5e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 17) | -26.278663 | -26.278663 | 1.4e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.98270 | 1.98270 | 5.1e-7 | <= 5e-4 | pass |
| N2 / 6-31g*, 30 functions | total energy | -108.94262280 | -108.94262280 | 1.6e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 30) | -15.696733 | -15.696732 | 1.4e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 5.0e-14 | <= 5e-4 | pass |
| CO / def2-svp, 28 functions | total energy | -112.64594615 | -112.64594615 | 9.2e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 28) | -20.666971 | -20.666970 | 1.1e-6 | <= 2e-5 | pass |
|  | dipole moment | 0.22576 | 0.22577 | 3.8e-6 | <= 5e-4 | pass |
| C2H4 / 6-31g*, 38 functions | total energy | -78.03074400 | -78.03074400 | 9.4e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 38) | -11.228512 | -11.228512 | 7.9e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.9e-13 | <= 5e-4 | pass |
| H2CO / 6-31g, 22 functions | total energy | -113.80725672 | -113.80725672 | 1.7e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 22) | -20.595306 | -20.595306 | 7.2e-8 | <= 2e-5 | pass |
|  | dipole moment | 3.00099 | 3.00099 | 1.3e-6 | <= 5e-4 | pass |
| LiH / 6-31g*, 17 functions | total energy | -7.98067275 | -7.98067275 | 7.9e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 17) | -2.450505 | -2.450506 | 2.4e-7 | <= 2e-5 | pass |
|  | dipole moment | 5.90239 | 5.90239 | 3.7e-6 | <= 5e-4 | pass |
| HCl / 6-31g*, 21 functions | total energy | -460.05992538 | -460.05992538 | 4.5e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 21) | -104.835638 | -104.835638 | 1.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.50831 | 1.50831 | 1.9e-6 | <= 5e-4 | pass |
| H2S / 6-31g*, 23 functions | total energy | -398.66707025 | -398.66707025 | 3.3e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 23) | -91.951761 | -91.951761 | 2.3e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.39237 | 1.39238 | 5.4e-6 | <= 5e-4 | pass |
| SiH4 / def2-svp, 38 functions | total energy | -291.15392711 | -291.15392711 | 4.7e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 38) | -68.754548 | -68.754548 | 4.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 7.8e-15 | <= 5e-4 | pass |
| PH3 / 3-21g, 19 functions | total energy | -340.70392803 | -340.70392803 | 6.9e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | 1.217412 | 1.217412 | 2.6e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.18346 | 1.18349 | 2.8e-5 | <= 5e-4 | pass |
| NaCl / 6-31g*, 38 functions | total energy | -621.39945451 | -621.39945451 | 2.4e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 38) | -104.690044 | -104.690044 | 4.3e-7 | <= 2e-5 | pass |
|  | dipole moment | 9.38002 | 9.38000 | 1.4e-5 | <= 5e-4 | pass |
| SO2 / 6-31g*, 49 functions | total energy | -547.16795335 | -547.16795334 | 6.4e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 49) | -92.186117 | -92.186117 | 7.8e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.21035 | 2.21036 | 9.3e-6 | <= 5e-4 | pass |
| Cl2 / def2-svp, 36 functions | total energy | -918.65867759 | -918.65867757 | 2.4e-8 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 36) | -10.614283 | -10.614282 | 6.3e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.6e-12 | <= 5e-4 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy | -75.38214266 | -75.38214266 | 1.5e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | -0.550929 | -0.550929 | 8.6e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.89155 | 1.89155 | 2.5e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.755340 | 0.755340 | 6.8e-10 | <= 1e-4 | pass |
| O2 / 6-31g* (open shell), 30 functions | total energy | -149.61471132 | -149.61471132 | 4.3e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 60) | -20.711039 | -20.711039 | 1.6e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.1e-11 | <= 5e-4 | pass |
|  | <S^2> | 2.034719 | 2.034719 | 1.5e-9 | <= 1e-4 | pass |
| CH3 / 6-31g* (open shell), 21 functions | total energy | -39.55890253 | -39.55890253 | 2.2e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 42) | -11.206616 | -11.206615 | 2.3e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00002 | 0.00002 | 1.6e-9 | <= 5e-4 | pass |
|  | <S^2> | 0.761808 | 0.761808 | 2.9e-8 | <= 1e-4 | pass |
| NH2 / def2-svp (open shell), 24 functions | total energy | -55.51745375 | -55.51745375 | 6.4e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 48) | -0.498142 | -0.498142 | 2.9e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.04615 | 2.04615 | 2.4e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.757798 | 0.757798 | 1.4e-8 | <= 1e-4 | pass |
| H2O+ / 6-31g* (open shell), 19 functions | total energy | -75.61217940 | -75.61217940 | 6.0e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | -1.134450 | -1.134450 | 9.4e-9 | <= 2e-5 | pass |
|  | dipole moment | 2.39286 | 2.39286 | 3.2e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.756598 | 0.756598 | 1.2e-9 | <= 1e-4 | pass |
| Li / 6-31g* (open shell), 15 functions | total energy | -7.43137234 | -7.43137234 | 8.3e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 30) | -2.461696 | -2.461696 | 7.4e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 4.1e-15 | <= 5e-4 | pass |
|  | <S^2> | 0.750002 | 0.750002 | 2.0e-12 | <= 1e-4 | pass |
| N / 6-31g* (open shell), 15 functions | total energy | -54.38544242 | -54.38544242 | 0 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 30) | -15.677363 | -15.677363 | 3.1e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.0e-16 | <= 5e-4 | pass |
|  | <S^2> | 3.755051 | 3.755051 | 9.9e-10 | <= 1e-4 | pass |
| Cl- / 6-31g*, 19 functions | total energy | -459.52599697 | -459.52599697 | 5.7e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -104.467307 | -104.467307 | 1.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.4e-15 | <= 5e-4 | pass |
| H2 stretched / 6-31g, 4 functions | total energy | -0.85689596 | -0.85689596 | 5.3e-15 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 4) | 1.051500 | 1.051500 | 8.1e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.1e-14 | <= 5e-4 | pass |
| H2 stretched / 6-31g (open shell, broken symmetry), 4 functions | total energy | -0.99740787 | -0.99740787 | 1.1e-15 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 8) | 1.136220 | 1.136220 | 4.1e-9 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 6.8e-15 | <= 5e-4 | pass |
|  | <S^2> | 0.978623 | 0.978623 | 6.5e-9 | <= 1e-4 | pass |
| HBr / sto-3g, 19 functions | total energy | -2545.22819442 | -2545.22819442 | 4.5e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -484.483527 | -484.483527 | 4.5e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.29361 | 1.29363 | 1.6e-5 | <= 5e-4 | pass |
| HBr / 3-21g, 25 functions | total energy | -2560.62063654 | -2560.62063654 | 4.1e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 25) | 0.812284 | 0.812284 | 1.8e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.32161 | 1.32161 | 1.4e-6 | <= 5e-4 | pass |
| HBr / 6-31g, 31 functions | total energy | -2572.62373602 | -2572.62373602 | 4.5e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 31) | 0.451739 | 0.451739 | 6.2e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.43538 | 1.43538 | 1.1e-7 | <= 5e-4 | pass |
| ZnH2 / sto-3g, 20 functions | total energy | -1758.25142860 | -1758.25142861 | 9.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 20) | -3.699736 | -3.699736 | 1.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.4e-13 | <= 5e-4 | pass |
| ZnH2 / 6-31g, 33 functions | total energy | -1778.60208400 | -1778.60208400 | 3.4e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 33) | -353.302039 | -353.302039 | 1.3e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 5.3e-13 | <= 5e-4 | pass |
| HI / sto-3g, 28 functions | total energy | -6851.25469912 | -6851.25469912 | 1.6e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 28) | -1164.438077 | -1164.438077 | 7.7e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.33270 | 1.33270 | 1.2e-8 | <= 5e-4 | pass |
| Xe / sto-3g, 27 functions | total energy | -7162.10420964 | -7162.10420964 | 1.2e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 27) | -1211.196847 | -1211.196847 | 3.4e-12 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.6e-16 | <= 5e-4 | pass |
| KF / 6-31g, 38 functions | total energy | -698.57755621 | -698.57755621 | 2.2e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 38) | -0.382337 | -0.382337 | 4.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 8.45018 | 8.45018 | 7.6e-7 | <= 5e-4 | pass |
| OH / sto-3g (open shell), 6 functions | total energy | -74.36266922 | -74.36266922 | 8.5e-14 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 12) | -20.285711 | -20.285711 | 2.2e-10 | <= 2e-5 | pass |
|  | dipole moment | 1.27847 | 1.27847 | 1.8e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.753262 | 0.753262 | 6.4e-11 | <= 1e-4 | pass |
| OH / 3-21g (open shell), 11 functions | total energy | -74.97001332 | -74.97001332 | 8.1e-13 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | -20.463976 | -20.463976 | 2.7e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.98670 | 1.98669 | 5.8e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.753089 | 0.753089 | 3.1e-9 | <= 1e-4 | pass |
| OH / 6-31g (open shell), 11 functions | total energy | -75.36316825 | -75.36316825 | 6.2e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | -0.642215 | -0.642216 | 5.6e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.14645 | 2.14643 | 1.3e-5 | <= 5e-4 | pass |
|  | <S^2> | 0.753774 | 0.753774 | 4.0e-8 | <= 1e-4 | pass |
| OH / def2-svp (open shell), 19 functions | total energy | -75.32510009 | -75.32510009 | 3.4e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | -0.551242 | -0.551242 | 2.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.85695 | 1.85695 | 5.3e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.754814 | 0.754814 | 3.5e-8 | <= 1e-4 | pass |

Note: Open-shell rows are unrestricted Hartree-Fock; the reference follows instabilities to the lowest unrestricted solution.

### 2. DFT LDA: total energy (hartree), orbital energies (hartree), dipole (debye)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / 6-31g*, 19 functions | total energy (grid level 3) | -75.84438475 | -75.84438475 | 2.9e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -18.598860 | -18.598859 | 1.6e-6 | <= 5e-5 | pass |
|  | dipole moment | 2.12672 | 2.12672 | 1.3e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.84436454 | -75.84438470 | 2.0e-5 | <= 5e-5 | pass |
| N2 / 6-31g*, 30 functions | total energy (grid level 3) | -108.64001623 | -108.64001623 | 3.5e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 30) | -13.976517 | -13.976517 | 7.4e-8 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 3.4e-11 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -108.64001016 | -108.64001595 | 5.8e-6 | <= 5e-5 | pass |
| LiH / 3-21g, 11 functions | total energy (grid level 3) | -7.85959189 | -7.85959189 | 3.8e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 11) | 1.125516 | 1.125517 | 7.1e-7 | <= 5e-5 | pass |
|  | dipole moment | 5.50440 | 5.50442 | 1.5e-5 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -7.85959749 | -7.85959246 | 5.0e-6 | <= 5e-5 | pass |
| SiH4 / 6-31g*, 27 functions | total energy (grid level 3) | -290.64181980 | -290.64181980 | 3.8e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 27) | -65.110007 | -65.110006 | 1.6e-6 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.9e-13 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -290.64180998 | -290.64182027 | 1.0e-5 | <= 5e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy (grid level 3) | -75.15207649 | -75.15207649 | 5.0e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | 0.829821 | 0.829821 | 6.3e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.78769 | 1.78769 | 3.2e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.751546 | 0.751546 | 7.6e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.15207900 | -75.15207649 | 2.5e-6 | <= 5e-5 | pass |
| Li / 6-31g* (open shell), 15 functions | total energy (grid level 3) | -7.34099813 | -7.34099813 | 9.0e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 30) | 0.091587 | 0.091587 | 1.0e-9 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.7e-14 | <= 5e-4 | pass |
|  | <S^2> | 0.750002 | 0.750002 | 6.2e-15 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -7.34099815 | -7.34099813 | 2.6e-8 | <= 5e-5 | pass |
| KF / sto-3g, 18 functions | total energy (grid level 3) | -689.68808759 | -689.68808759 | 3.8e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 18) | -23.561176 | -23.561179 | 3.7e-6 | <= 5e-5 | pass |
|  | dipole moment | 3.38694 | 3.38717 | 2.3e-4 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -689.68808732 | -689.68806858 | 1.9e-5 | <= 5e-5 | pass |
| H2O / sto-3g, 7 functions | total energy (grid level 3) | -74.73203884 | -74.73203884 | 1.8e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -18.270869 | -18.270869 | 3.1e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.72877 | 1.72877 | 1.5e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -74.73201349 | -74.73203856 | 2.5e-5 | <= 5e-5 | pass |
| OH / sto-3g (open shell), 6 functions | total energy (grid level 3) | -74.07395714 | -74.07395715 | 5.9e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 12) | -0.055922 | -0.055922 | 1.1e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.25168 | 1.25168 | 1.7e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.750953 | 0.750953 | 3.3e-11 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -74.07393939 | -74.07395708 | 1.8e-5 | <= 5e-5 | pass |
| H2O / 3-21g, 13 functions | total energy (grid level 3) | -75.40743727 | -75.40743727 | 2.3e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -18.448998 | -18.448998 | 5.2e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.31511 | 2.31511 | 5.1e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.40746288 | -75.40743730 | 2.6e-5 | <= 5e-5 | pass |
| OH / 3-21g (open shell), 11 functions | no solution with levels filled from the bottom exists (reference has an occupied level above an empty one): the engine must report "not converged" | reports not converged after 162 iterations | reports not converged | none | exact | pass |
|  | total energy where the engine stopped, against the reference solution | -74.73189161 | -74.73189161 | 1.8e-9 | - | info |
| H2O / 6-31g, 13 functions | total energy (grid level 3) | -75.81793017 | -75.81793017 | 2.7e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -18.589922 | -18.589921 | 1.1e-6 | <= 5e-5 | pass |
|  | dipole moment | 2.52701 | 2.52702 | 5.1e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.81790626 | -75.81793014 | 2.4e-5 | <= 5e-5 | pass |
| OH / 6-31g (open shell), 11 functions | no solution with levels filled from the bottom exists (reference has an occupied level above an empty one): the engine must report "not converged" | reports not converged after 162 iterations | reports not converged | none | exact | pass |
|  | total energy where the engine stopped, against the reference solution | -75.13515861 | -75.13515861 | 4.6e-10 | - | info |
| H2O / def2-svp, 24 functions | total energy (grid level 3) | -75.79517994 | -75.79517994 | 2.8e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -18.579105 | -18.579104 | 3.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.02472 | 2.02473 | 2.0e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.79514529 | -75.79517967 | 3.4e-5 | <= 5e-5 | pass |
| OH / def2-svp (open shell), 19 functions | total energy (grid level 3) | -75.09715098 | -75.09715098 | 5.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | 0.858934 | 0.858934 | 1.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.74250 | 1.74250 | 2.7e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.751483 | 0.751483 | 6.6e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.09714850 | -75.09715096 | 2.5e-6 | <= 5e-5 | pass |

Note: 2 case(s) have no self-consistent solution with whole electrons filled from the bottom: in the reference an occupied level lies above an empty one of the same spin, a state PySCF reaches only with its second-order solver (the generator falls back to it). The engine has no such solver; it stops and reports that it did not converge, which is the correct report. A limit of the engine, listed in VALIDATION.md.

Note: Both codes use the same published functional and the same kind of grid; the last row of each case shows what the engine's own default grid costs against a grid near the limit.

### 2. DFT PBE: total energy (hartree), orbital energies (hartree), dipole (debye)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / 6-31g*, 19 functions | total energy (grid level 3) | -76.32184525 | -76.32184525 | 2.2e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -18.753694 | -18.753694 | 1.5e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.03936 | 2.03936 | 1.2e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.32182488 | -76.32184538 | 2.0e-5 | <= 5e-5 | pass |
| H2O / def2-svp, 24 functions | total energy (grid level 3) | -76.27200096 | -76.27200096 | 2.8e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -18.734693 | -18.734693 | 2.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.93616 | 1.93616 | 1.1e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.27196180 | -76.27200084 | 3.9e-5 | <= 5e-5 | pass |
| NH3 / 6-31g*, 21 functions | total energy (grid level 3) | -56.47020250 | -56.47020250 | 1.9e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 21) | 0.870126 | 0.870125 | 2.6e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.88511 | 1.88511 | 7.7e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -56.47018910 | -56.47020259 | 1.3e-5 | <= 5e-5 | pass |
| C2H4 / 6-31g, 26 functions | total energy (grid level 3) | -78.45318028 | -78.45318028 | 3.2e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 26) | -9.887459 | -9.887459 | 2.5e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.6e-12 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -78.45316655 | -78.45318026 | 1.4e-5 | <= 5e-5 | pass |
| HCl / def2-svp, 23 functions | total energy (grid level 3) | -460.46096112 | -460.46096112 | 4.7e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 23) | -100.632363 | -100.632362 | 7.3e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.31156 | 1.31156 | 9.6e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -460.46096066 | -460.46096110 | 4.4e-7 | <= 5e-5 | pass |
| PH3 / 6-31g*, 25 functions | total energy (grid level 3) | -342.94712117 | -342.94712117 | 3.9e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 25) | -76.314362 | -76.314362 | 1.2e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.11099 | 1.11100 | 3.7e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -342.94711408 | -342.94712114 | 7.1e-6 | <= 5e-5 | pass |
| SO2 / 6-31g*, 49 functions | total energy (grid level 3) | -548.26597415 | -548.26597414 | 6.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 49) | -18.827761 | -18.827760 | 1.6e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.46657 | 1.46658 | 1.4e-5 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -548.26597720 | -548.26597320 | 4.0e-6 | <= 5e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy (grid level 3) | -75.63644366 | -75.63644329 | 3.7e-7 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | 0.860742 | 0.860737 | 5.5e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.71313 | 1.71314 | 4.5e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.751633 | 0.751634 | 4.8e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.63644464 | -75.63644315 | 1.5e-6 | <= 5e-5 | pass |
| O2 / def2-svp (open shell), 28 functions | total energy (grid level 3) | -150.06573355 | -150.06573355 | 2.4e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 56) | -18.869491 | -18.869491 | 1.1e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 5.0e-9 | <= 5e-4 | pass |
|  | <S^2> | 2.003106 | 2.003106 | 1.7e-11 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -150.06573609 | -150.06573501 | 1.1e-6 | <= 5e-5 | pass |
| CH3 / 6-31g* (open shell), 21 functions | total energy (grid level 3) | -39.76808090 | -39.76808090 | 1.3e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 42) | -9.903104 | -9.903104 | 4.4e-8 | <= 5e-5 | pass |
|  | dipole moment | 0.00002 | 0.00002 | 5.5e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.753639 | 0.753639 | 2.0e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -39.76808447 | -39.76808094 | 3.5e-6 | <= 5e-5 | pass |
| N / 6-31g* (open shell), 15 functions | total energy (grid level 3) | -54.51279365 | -54.51279365 | 1.7e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 30) | -14.064750 | -14.064750 | 1.2e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.3e-15 | <= 5e-4 | pass |
|  | <S^2> | 3.751640 | 3.751640 | 3.6e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -54.51278680 | -54.51279366 | 6.9e-6 | <= 5e-5 | pass |
| H2 stretched / 6-31g (open shell, broken symmetry), 4 functions | total energy (grid level 3) | -0.99758417 | -0.99758417 | 1.5e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 8) | 0.954793 | 0.954793 | 1.6e-8 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.4e-14 | <= 5e-4 | pass |
|  | <S^2> | 0.951250 | 0.951250 | 2.8e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -0.99756941 | -0.99758361 | 1.4e-5 | <= 5e-5 | pass |
| HBr / 6-31g, 31 functions | total energy (grid level 3) | -2573.98515444 | -2573.98515445 | 2.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 31) | -480.963689 | -480.963688 | 5.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.41054 | 1.41055 | 1.3e-5 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -2573.98515891 | -2573.98515464 | 4.3e-6 | <= 5e-5 | pass |
| H2O / sto-3g, 7 functions | total energy (grid level 3) | -75.22556673 | -75.22556673 | 1.7e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -18.443892 | -18.443892 | 7.2e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.65759 | 1.65759 | 8.9e-8 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.22553086 | -75.22556654 | 3.6e-5 | <= 5e-5 | pass |
| OH / sto-3g (open shell), 6 functions | total energy (grid level 3) | -74.57224983 | -74.57224981 | 1.8e-8 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 12) | -18.460660 | -18.460660 | 8.0e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.19241 | 1.19241 | 2.4e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.750849 | 0.750849 | 4.0e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -74.57223089 | -74.57224822 | 1.7e-5 | <= 5e-5 | pass |
| H2O / 3-21g, 13 functions | total energy (grid level 3) | -75.88267210 | -75.88267210 | 2.4e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -18.614926 | -18.614926 | 3.3e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.22618 | 2.22618 | 4.8e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.88269348 | -75.88267232 | 2.1e-5 | <= 5e-5 | pass |
| OH / 3-21g (open shell), 11 functions | total energy (grid level 3) | -75.21245216 | -75.21245247 | 3.1e-7 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | 1.395311 | 1.395318 | 7.5e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.77756 | 1.77756 | 8.6e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.750850 | 0.750850 | 1.3e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.21244352 | -75.21245306 | 9.5e-6 | <= 5e-5 | pass |
| H2O / 6-31g, 13 functions | total energy (grid level 3) | -76.29810557 | -76.29810557 | 2.3e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -18.749417 | -18.749415 | 1.1e-6 | <= 5e-5 | pass |
|  | dipole moment | 2.42367 | 2.42368 | 2.3e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.29808171 | -76.29810572 | 2.4e-5 | <= 5e-5 | pass |
| OH / 6-31g (open shell), 11 functions | total energy (grid level 3) | -75.62125064 | -75.62125064 | 5.8e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | 0.858678 | 0.858678 | 7.9e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.94323 | 1.94323 | 2.3e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.750984 | 0.750984 | 5.6e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.62125120 | -75.62125048 | 7.2e-7 | <= 5e-5 | pass |
| OH / def2-svp (open shell), 19 functions | total energy (grid level 3) | -75.58119275 | -75.58119296 | 2.2e-7 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | 0.890610 | 0.890613 | 2.7e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.66866 | 1.66866 | 1.3e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.751544 | 0.751544 | 3.0e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.58118644 | -75.58119291 | 6.5e-6 | <= 5e-5 | pass |

Note: Both codes use the same published functional and the same kind of grid; the last row of each case shows what the engine's own default grid costs against a grid near the limit.

### 2. DFT B3LYP: total energy (hartree), orbital energies (hartree), dipole (debye)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; same integration grid in both codes (PySCF level 3) for the main rows

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O / 6-31g*, 19 functions | total energy (grid level 3) | -76.40873075 | -76.40873075 | 7.7e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -19.135842 | -19.135842 | 1.5e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.07904 | 2.07904 | 1.6e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.40871539 | -76.40873079 | 1.5e-5 | <= 5e-5 | pass |
| CH4 / 6-31g, 17 functions | total energy (grid level 3) | -40.51061154 | -40.51061154 | 1.1e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 17) | -10.158467 | -10.158467 | 9.1e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.3e-14 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -40.51064732 | -40.51060788 | 3.9e-5 | <= 5e-5 | pass |
| CO / def2-svp, 28 functions | total energy (grid level 3) | -113.22499892 | -113.22499892 | 1.7e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 28) | -19.247009 | -19.247009 | 6.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 0.22644 | 0.22644 | 2.9e-8 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -113.22500463 | -113.22499944 | 5.2e-6 | <= 5e-5 | pass |
| H2CO / 6-31g*, 34 functions | total energy (grid level 3) | -114.50043740 | -114.50043740 | 1.6e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 34) | -19.169156 | -19.169156 | 1.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.17929 | 2.17929 | 7.4e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -114.50044284 | -114.50043794 | 4.9e-6 | <= 5e-5 | pass |
| H2S / 6-31g*, 23 functions | total energy (grid level 3) | -399.38522381 | -399.38522381 | 5.3e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 23) | -88.882827 | -88.882827 | 3.3e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.43276 | 1.43276 | 6.6e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -399.38522053 | -399.38522398 | 3.5e-6 | <= 5e-5 | pass |
| NaCl / 6-31g, 26 functions | total energy (grid level 3) | -622.55047947 | -622.55047947 | 8.8e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 26) | -101.409024 | -101.409024 | 3.9e-7 | <= 5e-5 | pass |
|  | dipole moment | 9.04778 | 9.04777 | 6.3e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -622.55047229 | -622.55047755 | 5.3e-6 | <= 5e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy (grid level 3) | -75.72330758 | -75.72330773 | 1.5e-7 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | 0.880545 | 0.880543 | 1.4e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.75477 | 1.75477 | 5.2e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.751914 | 0.751914 | 1.4e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.72331219 | -75.72330796 | 4.2e-6 | <= 5e-5 | pass |
| O2 / 6-31g* (open shell), 30 functions | total energy (grid level 3) | -150.31997512 | -150.31997512 | 1.3e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 60) | -19.281912 | -19.281912 | 4.4e-8 | <= 5e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 4.2e-9 | <= 5e-4 | pass |
|  | <S^2> | 2.006557 | 2.006557 | 2.1e-10 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -150.31998268 | -150.31997574 | 6.9e-6 | <= 5e-5 | pass |
| NH2 / 6-31g (open shell), 13 functions | total energy (grid level 3) | -55.85232640 | -55.85232640 | 7.1e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 26) | -14.339325 | -14.339325 | 1.9e-7 | <= 5e-5 | pass |
|  | dipole moment | 2.30810 | 2.30810 | 2.2e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.752027 | 0.752027 | 5.3e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -55.85232494 | -55.85232643 | 1.5e-6 | <= 5e-5 | pass |
| H2O+ / 6-31g* (open shell), 19 functions | total energy (grid level 3) | -75.95294251 | -75.95294251 | 5.2e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | -19.693691 | -19.693691 | 9.3e-8 | <= 5e-5 | pass |
|  | dipole moment | 2.29041 | 2.29042 | 2.2e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.752336 | 0.752336 | 1.9e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.95293082 | -75.95294253 | 1.2e-5 | <= 5e-5 | pass |
| H2O / sto-3g, 7 functions | total energy (grid level 3) | -75.31252191 | -75.31252191 | 5.9e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -18.835212 | -18.835212 | 5.6e-9 | <= 5e-5 | pass |
|  | dipole moment | 1.67847 | 1.67847 | 8.6e-8 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.31249255 | -75.31252181 | 2.9e-5 | <= 5e-5 | pass |
| OH / sto-3g (open shell), 6 functions | total energy (grid level 3) | -74.65828647 | -74.65828646 | 2.8e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 12) | 0.024154 | 0.024153 | 1.2e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.21410 | 1.21410 | 7.6e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.750996 | 0.750996 | 1.4e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -74.65827414 | -74.65828645 | 1.2e-5 | <= 5e-5 | pass |
| H2O / 3-21g, 13 functions | total energy (grid level 3) | -75.97151752 | -75.97151752 | 5.2e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -18.995097 | -18.995097 | 2.0e-8 | <= 5e-5 | pass |
|  | dipole moment | 2.25572 | 2.25572 | 4.8e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.97153067 | -75.97151755 | 1.3e-5 | <= 5e-5 | pass |
| OH / 3-21g (open shell), 11 functions | total energy (grid level 3) | -75.30141501 | -75.30141501 | 5.9e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | 2.540002 | 2.540002 | 5.3e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.81080 | 1.81081 | 1.4e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.751032 | 0.751032 | 2.8e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.30140291 | -75.30141450 | 1.2e-5 | <= 5e-5 | pass |
| H2O / 6-31g, 13 functions | total energy (grid level 3) | -76.38495092 | -76.38495092 | 7.7e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -19.133115 | -19.133115 | 1.9e-8 | <= 5e-5 | pass |
|  | dipole moment | 2.46082 | 2.46082 | 8.8e-7 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.38493345 | -76.38495097 | 1.8e-5 | <= 5e-5 | pass |
| OH / 6-31g (open shell), 11 functions | total energy (grid level 3) | -75.70795579 | -75.70795577 | 2.2e-8 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | 0.913751 | 0.913751 | 3.0e-7 | <= 5e-5 | pass |
|  | dipole moment | 1.98415 | 1.98415 | 1.7e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.751255 | 0.751255 | 7.3e-9 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.70795930 | -75.70795590 | 3.4e-6 | <= 5e-5 | pass |
| H2O / def2-svp, 24 functions | total energy (grid level 3) | -76.35814183 | -76.35814183 | 6.3e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -19.117677 | -19.117677 | 9.7e-8 | <= 5e-5 | pass |
|  | dipole moment | 1.98193 | 1.98193 | 5.1e-6 | <= 5e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -76.35811331 | -76.35814167 | 2.8e-5 | <= 5e-5 | pass |
| OH / def2-svp (open shell), 19 functions | total energy (grid level 3) | -75.66732617 | -75.66732587 | 3.0e-7 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | 0.946394 | 0.946388 | 6.2e-6 | <= 5e-5 | pass |
|  | dipole moment | 1.71450 | 1.71449 | 4.4e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.751799 | 0.751799 | 6.6e-8 | <= 1e-4 | pass |
|  | total energy on the engine's default grid against a near-converged grid (PySCF level 7) | -75.66732618 | -75.66732573 | 4.6e-7 | <= 5e-5 | pass |

Note: Both codes use the same published functional and the same kind of grid; the last row of each case shows what the engine's own default grid costs against a grid near the limit.

### 2. MP2: total energy (hartree), orbital energies (hartree), dipole (debye)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2 / 6-31g*, 4 functions | total energy | -1.14413657 | -1.14413657 | 7.7e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 4) | 1.404412 | 1.404411 | 5.1e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 4.0e-15 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.01738126 | -0.01738126 | 7.7e-10 | <= 1e-5 | pass |
| H2O / 6-31g*, 19 functions | total energy | -76.19902661 | -76.19902661 | 2.7e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 19) | -20.560507 | -20.560507 | 1.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.22602 | 2.22602 | 5.8e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.18852161 | -0.18852161 | 2.7e-9 | <= 1e-5 | pass |
| H2O / def2-svp, 24 functions | total energy | -76.16458278 | -76.16458278 | 6.6e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 24) | -0.498066 | -0.498066 | 2.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 2.13347 | 2.13347 | 1.9e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.20359879 | -0.20359879 | 6.6e-10 | <= 1e-5 | pass |
| HF / 6-31g*, 17 functions | total energy | -100.18384769 | -100.18384769 | 4.7e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 17) | -26.278663 | -26.278663 | 1.4e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.98270 | 1.98270 | 5.1e-7 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.18098503 | -0.18098503 | 4.7e-10 | <= 1e-5 | pass |
| N2 / 6-31g*, 30 functions | total energy | -109.25906379 | -109.25906378 | 1.4e-8 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 30) | -15.696733 | -15.696732 | 1.4e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 5.0e-14 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.31644099 | -0.31644097 | 1.4e-8 | <= 1e-5 | pass |
| HCl / 6-31g*, 21 functions | total energy | -460.20213386 | -460.20213386 | 4.4e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 21) | -104.835638 | -104.835638 | 1.0e-8 | <= 2e-5 | pass |
|  | dipole moment | 1.50831 | 1.50831 | 1.9e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.14220848 | -0.14220848 | 4.4e-10 | <= 1e-5 | pass |
| Cl2 / 6-31g, 26 functions | total energy | -918.95424279 | -918.95424279 | 5.0e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 26) | -104.882971 | -104.882971 | 2.2e-9 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 3.6e-13 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.09252392 | -0.09252392 | 5.1e-11 | <= 1e-5 | pass |
| OH / 6-31g* (open shell), 17 functions | total energy | -75.52313285 | -75.52313285 | 8.0e-11 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 34) | -0.550929 | -0.550929 | 8.6e-9 | <= 2e-5 | pass |
|  | dipole moment | 1.89155 | 1.89155 | 2.5e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.755340 | 0.755340 | 6.8e-10 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.14099019 | -0.14099019 | 8.1e-11 | <= 1e-5 | pass |
| O2 / 6-31g* (open shell), 30 functions | total energy | -149.95258706 | -149.95258706 | 1.2e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 60) | -20.711039 | -20.711039 | 1.6e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 2.1e-11 | <= 5e-4 | pass |
|  | <S^2> | 2.034719 | 2.034719 | 1.5e-9 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.33787575 | -0.33787575 | 1.2e-10 | <= 1e-5 | pass |
| CH3 / def2-svp (open shell), 29 functions | total energy | -39.66230176 | -39.66230176 | 3.5e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 58) | -11.215353 | -11.215353 | 3.2e-7 | <= 2e-5 | pass |
|  | dipole moment | 0.00002 | 0.00002 | 2.0e-9 | <= 5e-4 | pass |
|  | <S^2> | 0.761084 | 0.761084 | 1.6e-8 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.12934649 | -0.12934648 | 3.5e-9 | <= 1e-5 | pass |
| N / 6-31g* (open shell), 15 functions | total energy | -54.45945012 | -54.45945012 | 9.4e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 30) | -15.677363 | -15.677363 | 3.1e-8 | <= 2e-5 | pass |
|  | dipole moment | 0.00000 | 0.00000 | 1.0e-16 | <= 5e-4 | pass |
|  | <S^2> | 3.755051 | 3.755051 | 9.9e-10 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.07400770 | -0.07400770 | 9.4e-12 | <= 1e-5 | pass |
| H2O / sto-3g, 7 functions | total energy | -74.99856881 | -74.99856882 | 6.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 7) | -20.241862 | -20.241863 | 8.1e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.72531 | 1.72531 | 4.1e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.03554565 | -0.03554565 | 6.3e-9 | <= 1e-5 | pass |
| OH / sto-3g (open shell), 6 functions | total energy | -74.37848006 | -74.37848006 | 2.7e-12 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 12) | -20.285711 | -20.285711 | 2.2e-10 | <= 2e-5 | pass |
|  | dipole moment | 1.27847 | 1.27847 | 1.8e-7 | <= 5e-4 | pass |
|  | <S^2> | 0.753262 | 0.753262 | 6.4e-11 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.01581084 | -0.01581084 | 2.6e-12 | <= 1e-5 | pass |
| H2O / 3-21g, 13 functions | total energy | -75.70785701 | -75.70785700 | 7.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -20.428275 | -20.428274 | 3.4e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.43563 | 2.43563 | 3.8e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.12244811 | -0.12244811 | 7.3e-9 | <= 1e-5 | pass |
| OH / 3-21g (open shell), 11 functions | total energy | -75.05621372 | -75.05621373 | 2.3e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | -20.463976 | -20.463976 | 2.7e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.98670 | 1.98669 | 5.8e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.753089 | 0.753089 | 3.1e-9 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.08620040 | -0.08620040 | 2.3e-9 | <= 1e-5 | pass |
| H2O / 6-31g, 13 functions | total energy | -76.11282538 | -76.11282538 | 3.1e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty (worst of 13) | -20.560521 | -20.560521 | 4.6e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.63100 | 2.63101 | 6.4e-6 | <= 5e-4 | pass |
|  | MP2 correlation energy | -0.12885091 | -0.12885091 | 3.1e-9 | <= 1e-5 | pass |
| OH / 6-31g (open shell), 11 functions | total energy | -75.45234880 | -75.45234879 | 9.0e-9 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 22) | -0.642215 | -0.642216 | 5.6e-7 | <= 2e-5 | pass |
|  | dipole moment | 2.14645 | 2.14643 | 1.3e-5 | <= 5e-4 | pass |
|  | <S^2> | 0.753774 | 0.753774 | 4.0e-8 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.08918055 | -0.08918054 | 9.0e-9 | <= 1e-5 | pass |
| OH / def2-svp (open shell), 19 functions | total energy | -75.47571472 | -75.47571472 | 9.4e-10 | <= 1e-5 | pass |
|  | orbital energies, occupied and empty, both spins (worst of 38) | -0.551242 | -0.551242 | 2.0e-7 | <= 2e-5 | pass |
|  | dipole moment | 1.85695 | 1.85695 | 5.3e-6 | <= 5e-4 | pass |
|  | <S^2> | 0.754814 | 0.754814 | 3.5e-8 | <= 1e-4 | pass |
|  | MP2 correlation energy | -0.15061464 | -0.15061464 | 9.4e-10 | <= 1e-5 | pass |

### 3. The original STO-3G path is unchanged

Reference: the molecule engine at commit 40e47ba (tools/molchem-baseline.js)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2 | total energy, dipole, every orbital energy and atomic charge | -1.1167591984941547 | -1.1167591984941547 | 0 | 0 (bit for bit) | pass |
| H2O | total energy, dipole, every orbital energy and atomic charge | -74.96292801487914 | -74.96292801487914 | 0 | 0 (bit for bit) | pass |
| NH3 | total energy, dipole, every orbital energy and atomic charge | -55.454540338553535 | -55.454540338553535 | 0 | 0 (bit for bit) | pass |
| CH4 | total energy, dipole, every orbital energy and atomic charge | -39.7267237979045 | -39.7267237979045 | 0 | 0 (bit for bit) | pass |
| HF | total energy, dipole, every orbital energy and atomic charge | -98.57077945046309 | -98.57077945046309 | 0 | 0 (bit for bit) | pass |
| N2 | total energy, dipole, every orbital energy and atomic charge | -107.4959738025205 | -107.4959738025205 | 0 | 0 (bit for bit) | pass |
| C2H4 | total energy, dipole, every orbital energy and atomic charge | -77.07208703152986 | -77.07208703152986 | 0 | 0 (bit for bit) | pass |
| LiH | total energy, dipole, every orbital energy and atomic charge | -7.861992353375792 | -7.861992353375792 | 0 | 0 (bit for bit) | pass |
| H2O | general engine with STO-3G from the Basis Set Exchange against the original path (hartree) | -74.96292843 | -74.96292801 | 4.2e-7 | <= 1e-4 | pass |

Note: The last row compares two roundings of the same basis set (the original engine carries its own STO-3G table), so agreement to about 1e-5 Ha is expected, not identity.

### 4. Internal consistency: the sampled electron cloud and the dynamics

Reference: the engine's own density integrated on a grid; energy conservation; no outside code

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

Note: The cloud the page draws is a correlated random sample (200,000 points here): its moments are held to 0.05 bohr^2 of the integrated density at first and 0.03 after the walkers have mixed. The grid integral itself misses the oxygen 1s cusp by about 0.02 electron at this spacing. The sampler is seeded here so the table is the same on every run.

Note: The run starts 0.13 A from equilibrium, so its frequency lies below the harmonic value (anharmonicity): the 4% tolerance allows for that. A drift limit of one ten-thousandth of the vibration energy and a ripple that falls fourfold when the step is halved are what a time-reversible second-order integrator with consistent forces must show.


## Optimised geometries, vibrational frequencies, infrared intensities, thermochemistry

### 1. Forces at a distorted start, and the optimised structure (hartree, bohr; distances in angstrom)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/sto-3g | energy at the starting geometry | -74.96284200 | -74.96284200 | 2.7e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | -0.0015027 | -0.0015027 | 1.0e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (4 steps) | -74.96590122 | -74.96590122 | 4.3e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 1.51613 | 1.51616 | 3.5e-5 | <= 2e-3 | pass |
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
| NH3 HF/6-31g* | energy at the starting geometry | -56.18394672 | -56.18394672 | 7.8e-14 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | 0.0101094 | 0.0101093 | 2.1e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (5 steps) | -56.18435634 | -56.18435634 | 5.4e-12 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.61364 | 1.61364 | 3.0e-6 | <= 2e-3 | pass |
| NH3 PBE/6-31g | energy at the starting geometry | -56.45162778 | -56.45162778 | 1.7e-11 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | -0.0054258 | -0.0054257 | 9.7e-8 | <= 3e-5 | pass |
|  | energy of the optimised structure (8 steps) | -56.45428816 | -56.45428816 | 2.7e-9 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.71641 | 1.71642 | 1.3e-5 | <= 2e-3 | pass |
| CH4 HF/sto-3g | energy at the starting geometry | -39.72628814 | -39.72628814 | 1.7e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 15) | 0.0005693 | 0.0005693 | 1.8e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (3 steps) | -39.72686368 | -39.72686368 | 2.9e-12 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 10) | 1.76855 | 1.76855 | 4.5e-6 | <= 2e-3 | pass |
| CO2 HF/6-31g | energy at the starting geometry | -187.49862793 | -187.49862793 | 4.0e-9 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | 0.0890379 | 0.0890378 | 4.6e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (7 steps) | -187.51495300 | -187.51495300 | 2.3e-12 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 2.32202 | 2.32202 | 1.2e-7 | <= 2e-3 | pass |
| HCN HF/6-31g* | energy at the starting geometry | -92.86376710 | -92.86376710 | 9.1e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | 0.0006418 | 0.0006419 | 1.3e-7 | <= 3e-6 | pass |
|  | energy of the optimised structure (5 steps) | -92.87519749 | -92.87519749 | 5.6e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 2.19155 | 2.19154 | 9.1e-6 | <= 2e-3 | pass |
| H2CO HF/3-21g | energy at the starting geometry | -113.21759722 | -113.21759722 | 2.0e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | 0.0018069 | 0.0018071 | 1.7e-7 | <= 3e-6 | pass |
|  | energy of the optimised structure (7 steps) | -113.22182001 | -113.22182001 | 8.4e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.82662 | 1.82660 | 2.1e-5 | <= 2e-3 | pass |
| H2CO B3LYP/6-31g | energy at the starting geometry | -114.46008157 | -114.46008157 | 1.6e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | -0.0256816 | -0.0256814 | 2.3e-7 | <= 3e-5 | pass |
|  | energy of the optimised structure (7 steps) | -114.46113639 | -114.46113639 | 5.5e-9 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 2.04399 | 2.04399 | 7.2e-6 | <= 2e-3 | pass |
| C2H4 HF/sto-3g | energy at the starting geometry | -77.07122691 | -77.07122691 | 4.3e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 18) | -0.0435119 | -0.0435119 | 1.6e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (6 steps) | -77.07395478 | -77.07395478 | 3.5e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 15) | 2.45844 | 2.45841 | 2.8e-5 | <= 2e-3 | pass |
| H2O2 HF/6-31g | energy at the starting geometry | -150.69372502 | -150.69372502 | 3.5e-12 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | -0.0823991 | -0.0823991 | 2.0e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (21 steps) | -150.71000734 | -150.71000734 | 4.4e-12 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.89482 | 1.89482 | 2.7e-6 | <= 2e-3 | pass |
| HF HF/def2-svp | energy at the starting geometry | -99.92999781 | -99.92999781 | 6.0e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | 0.0571948 | 0.0571948 | 1.0e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (4 steps) | -99.93283169 | -99.93283169 | 8.4e-13 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 0.90058 | 0.90058 | 5.6e-7 | <= 2e-3 | pass |
| HF MP2/6-31g* | energy at the starting geometry | -100.18389756 | -100.18389756 | 2.0e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | -0.0169965 | -0.0170049 | 8.4e-6 | <= 1e-5 | pass |
|  | energy of the optimised structure (3 steps) | -100.18416137 | -100.18416137 | 7.9e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 0.93390 | 0.93389 | 9.0e-6 | <= 2e-3 | pass |
| H2S HF/6-31g* | energy at the starting geometry | -398.66709011 | -398.66709011 | 1.1e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 9) | 0.0009431 | 0.0009431 | 3.9e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (4 steps) | -398.66732286 | -398.66732286 | 3.3e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 3) | 1.94592 | 1.94591 | 7.3e-6 | <= 2e-3 | pass |
| CH3OH HF/sto-3g | energy at the starting geometry | -113.53762640 | -113.53762640 | 1.6e-9 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 18) | -0.1400305 | -0.1400303 | 1.9e-7 | <= 3e-6 | pass |
|  | energy of the optimised structure (10 steps) | -113.54919329 | -113.54919329 | 9.9e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 15) | 2.31633 | 2.31634 | 6.0e-6 | <= 2e-3 | pass |
| LiH HF/6-31g | energy at the starting geometry | -7.97847933 | -7.97847933 | 1.8e-15 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | -0.0128125 | -0.0128125 | 1.9e-9 | <= 3e-6 | pass |
|  | energy of the optimised structure (4 steps) | -7.97951272 | -7.97951272 | 4.7e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 1.63960 | 1.63962 | 2.0e-5 | <= 2e-3 | pass |
| N2 LDA/6-31g* | energy at the starting geometry | -108.63676043 | -108.63676043 | 3.4e-11 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | 0.0974200 | 0.0974200 | 7.4e-9 | <= 3e-5 | pass |
|  | energy of the optimised structure (4 steps) | -108.64050574 | -108.64050574 | 3.4e-11 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 1.11119 | 1.11119 | 7.1e-9 | <= 2e-3 | pass |
| OH HF/6-31g* (open shell) | energy at the starting geometry | -75.38197429 | -75.38197429 | 6.3e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | -0.0173710 | -0.0173712 | 1.2e-7 | <= 3e-6 | pass |
|  | energy of the optimised structure (3 steps) | -75.38227528 | -75.38227528 | 9.9e-14 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 0.95847 | 0.95847 | 1.0e-7 | <= 2e-3 | pass |
| OH B3LYP/6-31g (open shell) | energy at the starting geometry | -75.70819427 | -75.70819441 | 1.4e-7 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | 0.0037593 | 0.0037589 | 4.0e-7 | <= 3e-5 | pass |
|  | energy of the optimised structure (3 steps) | -75.70854812 | -75.70854823 | 1.1e-7 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 0.99687 | 0.99688 | 9.4e-7 | <= 2e-3 | pass |
| CH3 HF/6-31g (open shell) | energy at the starting geometry | -39.54648773 | -39.54648773 | 5.0e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | 0.0021088 | 0.0021086 | 2.3e-7 | <= 3e-6 | pass |
|  | energy of the optimised structure (6 steps) | -39.54666363 | -39.54666363 | 1.1e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.85616 | 1.85615 | 1.3e-5 | <= 2e-3 | pass |
| O2 PBE/6-31g (open shell) | energy at the starting geometry | -150.13276410 | -150.13276410 | 8.3e-10 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 6) | -0.0275968 | -0.0275968 | 1.4e-8 | <= 3e-5 | pass |
|  | energy of the optimised structure (3 steps) | -150.13338239 | -150.13338239 | 5.0e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 1) | 1.27441 | 1.27441 | 6.1e-6 | <= 2e-3 | pass |
| H3O+ HF/6-31g | energy at the starting geometry | -76.25925928 | -76.25925928 | 4.1e-13 | <= 2e-6 | pass |
|  | force components at the starting geometry (worst of 12) | 0.0774562 | 0.0774561 | 8.9e-8 | <= 3e-6 | pass |
|  | energy of the optimised structure (7 steps) | -76.27633636 | -76.27633636 | 2.7e-10 | <= 2e-6 | pass |
|  | interatomic distances of the optimised structure (worst of 6) | 1.66742 | 1.66741 | 1.0e-5 | <= 2e-3 | pass |

Note: Tolerances: forces 3e-6 Ha/bohr (Hartree-Fock), 3e-5 (DFT: the two codes treat the motion of the integration grid differently), 1e-5 (MP2, by finite differences here); energies 2e-6 Ha; distances 0.002 A.

### 2. Harmonic frequencies (cm-1) and infrared intensities (km/mol)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1; analytic Hessian for Hartree-Fock, central differences of analytic gradients (step 0.005 bohr) for DFT and MP2; intensities from dipole derivatives along the normal modes

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/sto-3g | frequencies at the reference geometry, same masses (worst of 3) | 4390.78 | 4390.67 | 1.1e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 29.966 | 29.926 | 3.9e-2 | <= 4.49e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 4139.89 | 4139.64 | 2.5e-1 | <= 6e0 | pass |
| H2O HF/6-31g* | frequencies at the reference geometry, same masses (worst of 3) | 4188.49 | 4188.33 | 1.6e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 18.207 | 18.214 | 7.2e-3 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 4188.48 | 4188.33 | 1.5e-1 | <= 6e0 | pass |
| H2O B3LYP/6-31g* | frequencies at the reference geometry, same masses (worst of 3) | 3848.91 | 3848.67 | 2.3e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 19.385 | 19.332 | 5.3e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 3848.91 | 3848.67 | 2.4e-1 | <= 6e0 | pass |
| H2O MP2/6-31g | frequencies at the reference geometry, same masses (worst of 3) | 3832.98 | 3832.85 | 1.3e-1 | <= 2.5e0 | pass |
| NH3 HF/6-31g* | frequencies at the reference geometry, same masses (worst of 6) | 3822.18 | 3822.11 | 7.2e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 42.658 | 42.620 | 3.8e-2 | <= 6.39e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 3822.14 | 3822.09 | 4.6e-2 | <= 6e0 | pass |
| NH3 PBE/6-31g | frequencies at the reference geometry, same masses (worst of 6) | 423.34 | 423.46 | 1.2e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 11.501 | 11.491 | 1.0e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 423.30 | 423.46 | 1.7e-1 | <= 6e0 | pass |
| CH4 HF/sto-3g | frequencies at the reference geometry, same masses (worst of 9) | 1675.49 | 1675.51 | 2.7e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 1.403 | 1.402 | 1.3e-3 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 9) | 3525.66 | 3525.61 | 4.9e-2 | <= 6e0 | pass |
| CO2 HF/6-31g | frequencies at the reference geometry, same masses (worst of 4) | 2373.64 | 2373.59 | 5.3e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 918.076 | 918.001 | 7.5e-2 | <= 1.38e1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 4) | 2373.64 | 2373.59 | 5.5e-2 | <= 6e0 | pass |
| HCN HF/6-31g* | frequencies at the reference geometry, same masses (worst of 4) | 2437.76 | 2437.68 | 7.9e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 11.750 | 11.746 | 4.0e-3 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 4) | 2437.74 | 2437.68 | 5.8e-2 | <= 6e0 | pass |
| H2CO HF/3-21g | frequencies at the reference geometry, same masses (worst of 6) | 3162.01 | 3161.98 | 3.3e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 6) | 21.606 | 21.664 | 5.8e-2 | <= 3.25e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 1692.45 | 1692.49 | 4.0e-2 | <= 6e0 | pass |
| H2CO B3LYP/6-31g | frequencies at the reference geometry, same masses (worst of 6) | 1273.40 | 1273.61 | 2.1e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 6) | 17.444 | 17.388 | 5.7e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 1273.40 | 1273.61 | 2.1e-1 | <= 6e0 | pass |
| C2H4 HF/sto-3g | frequencies at the reference geometry, same masses (worst of 12) | 947.40 | 947.43 | 3.3e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 12) | 34.669 | 34.605 | 6.4e-2 | <= 5.19e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 12) | 1277.07 | 1277.10 | 3.0e-2 | <= 6e0 | pass |
| H2O2 HF/6-31g | frequencies at the reference geometry, same masses (worst of 6) | 1274.21 | 1274.31 | 9.6e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 6) | 151.800 | 151.667 | 1.3e-1 | <= 2.28e0 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 65.33 | 65.02 | 3.1e-1 | <= 6e0 | pass |
| HF HF/def2-svp | frequencies at the reference geometry, same masses (worst of 1) | 4493.36 | 4493.10 | 2.6e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 185.895 | 185.935 | 4.0e-2 | <= 2.79e0 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 4493.36 | 4493.10 | 2.7e-1 | <= 6e0 | pass |
| HF MP2/6-31g* | frequencies at the reference geometry, same masses (worst of 1) | 4040.82 | 4040.60 | 2.3e-1 | <= 2.5e0 | pass |
| H2S HF/6-31g* | frequencies at the reference geometry, same masses (worst of 3) | 2919.46 | 2919.41 | 4.7e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 3) | 13.680 | 13.691 | 1.1e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 3) | 1367.51 | 1367.53 | 2.1e-2 | <= 6e0 | pass |
| CH3OH HF/sto-3g | frequencies at the reference geometry, same masses (worst of 12) | 3714.76 | 3714.73 | 3.0e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 12) | 6.701 | 6.715 | 1.5e-2 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 12) | 1722.87 | 1722.89 | 2.2e-2 | <= 6e0 | pass |
| LiH HF/6-31g | frequencies at the reference geometry, same masses (worst of 1) | 1400.95 | 1400.93 | 1.6e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 203.006 | 203.057 | 5.1e-2 | <= 3.05e0 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 1400.99 | 1400.93 | 6.0e-2 | <= 6e0 | pass |
| N2 LDA/6-31g* | frequencies at the reference geometry, same masses (worst of 1) | 2400.92 | 2400.86 | 6.1e-2 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 0.000 | 0.000 | 1.1e-9 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 2400.92 | 2400.86 | 6.1e-2 | <= 6e0 | pass |
| OH HF/6-31g* (open shell) | frequencies at the reference geometry, same masses (worst of 1) | 3996.80 | 3996.59 | 2.0e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 18.073 | 18.077 | 3.1e-3 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 3996.80 | 3996.59 | 2.0e-1 | <= 6e0 | pass |
| OH B3LYP/6-31g (open shell) | frequencies at the reference geometry, same masses (worst of 1) | 3466.61 | 3466.49 | 1.2e-1 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 3.223 | 3.223 | 7.8e-5 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 3466.62 | 3466.49 | 1.3e-1 | <= 6e0 | pass |
| CH3 HF/6-31g (open shell) | frequencies at the reference geometry, same masses (worst of 6) | 485.40 | 485.49 | 8.7e-2 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 26.722 | 26.776 | 5.4e-2 | <= 4.02e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 485.61 | 485.49 | 1.2e-1 | <= 6e0 | pass |
| O2 PBE/6-31g (open shell) | frequencies at the reference geometry, same masses (worst of 1) | 1346.71 | 1346.68 | 3.7e-2 | <= 2.5e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 1) | 0.000 | 0.000 | 1.7e-9 | <= 3e-1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 1) | 1346.74 | 1346.68 | 6.6e-2 | <= 6e0 | pass |
| H3O+ HF/6-31g | frequencies at the reference geometry, same masses (worst of 6) | 3932.36 | 3932.25 | 1.1e-1 | <= 1e0 | pass |
|  | infrared intensity (degenerate modes summed; worst of 4) | 1449.563 | 1449.772 | 2.1e-1 | <= 2.17e1 | pass |
|  | frequencies at the engine's own optimised geometry (worst of 6) | 1826.73 | 1826.80 | 6.9e-2 | <= 6e0 | pass |

Note: Tolerances: 1 cm-1 with an analytic reference Hessian, 2.5 cm-1 where the reference Hessian is itself by finite differences, 6 cm-1 when the engine uses its own optimised geometry instead of the reference geometry; intensities 0.3 km/mol or 1.5%, whichever is larger. MP2 frequencies are checked at the reference geometry only.

Note: These are harmonic frequencies of the stated method and basis. They are checked against the same method in PySCF, not against measured band positions: how far a method and basis lie from experiment is a property of the method, not something this table measures.

### 3. Thermochemistry at 298.15 K and 101325 Pa (hartree; entropy and heat capacity in hartree per kelvin)

Reference: PySCF, pyscf 2.15.1, basis_set_exchange 0.12; optimiser geomeTRIC 1.1.1 (pyscf.hessian.thermo)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O HF/sto-3g | zero-point energy | 0.0243772 | 0.0243768 | 4.3e-7 | <= 1e-5 | pass |
|  | enthalpy H | -74.9377470 | -74.9377474 | 4.3e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -74.9592623 | -74.9592627 | 4.3e-7 | <= 1e-5 | pass |
|  | internal energy U | -74.9386912 | -74.9386916 | 4.3e-7 | <= 1e-5 | pass |
|  | entropy S | 7.216264e-5 | 7.216264e-5 | 1.4e-13 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.510279e-6 | 9.510278e-6 | 1.2e-12 | <= 3e-8 | pass |
| H2O HF/6-31g* | zero-point energy | 0.0229755 | 0.0229749 | 6.3e-7 | <= 1e-5 | pass |
|  | enthalpy H | -75.9839930 | -75.9839936 | 6.3e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -76.0053684 | -76.0053690 | 6.3e-7 | <= 1e-5 | pass |
|  | internal energy U | -75.9849372 | -75.9849378 | 6.3e-7 | <= 1e-5 | pass |
|  | entropy S | 7.169328e-5 | 7.169328e-5 | 6.0e-13 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.537032e-6 | 9.537028e-6 | 4.1e-12 | <= 3e-8 | pass |
| H2O B3LYP/6-31g* | zero-point energy | 0.0211609 | 0.0211608 | 1.5e-7 | <= 1e-5 | pass |
|  | enthalpy H | -76.3840143 | -76.3840144 | 1.5e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -76.4054609 | -76.4054610 | 1.5e-7 | <= 1e-5 | pass |
|  | internal energy U | -76.3849584 | -76.3849586 | 1.5e-7 | <= 1e-5 | pass |
|  | entropy S | 7.193227e-5 | 7.193226e-5 | 1.5e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.556153e-6 | 9.556144e-6 | 9.5e-12 | <= 3e-8 | pass |
| H2O MP2/6-31g | zero-point energy | 0.0208504 | 0.0208502 | 2.5e-7 | <= 1e-5 | pass |
|  | enthalpy H | -76.0895823 | -76.0895825 | 2.6e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -76.1110215 | -76.1110218 | 2.6e-7 | <= 1e-5 | pass |
|  | internal energy U | -76.0905265 | -76.0905267 | 2.6e-7 | <= 1e-5 | pass |
|  | entropy S | 7.190746e-5 | 7.190746e-5 | 1.9e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.567330e-6 | 9.567318e-6 | 1.2e-11 | <= 3e-8 | pass |
| NH3 HF/6-31g* | zero-point energy | 0.0369992 | 0.0369991 | 1.1e-7 | <= 1e-5 | pass |
|  | enthalpy H | -56.1435620 | -56.1435621 | 1.2e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -56.1663881 | -56.1663882 | 1.1e-7 | <= 1e-5 | pass |
|  | internal energy U | -56.1445061 | -56.1445063 | 1.2e-7 | <= 1e-5 | pass |
|  | entropy S | 7.655929e-5 | 7.655927e-5 | 1.1e-11 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.885138e-6 | 9.885089e-6 | 4.8e-11 | <= 3e-8 | pass |
| NH3 PBE/6-31g | zero-point energy | 0.0333250 | 0.0333247 | 3.1e-7 | <= 1e-5 | pass |
|  | enthalpy H | -56.4168936 | -56.4168941 | 4.2e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -56.4401458 | -56.4401460 | 2.4e-7 | <= 1e-5 | pass |
|  | internal energy U | -56.4178378 | -56.4178382 | 4.2e-7 | <= 1e-5 | pass |
|  | entropy S | 7.798805e-5 | 7.798743e-5 | 6.3e-10 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.190723e-5 | 1.190683e-5 | 4.1e-10 | <= 3e-8 | pass |
| CH4 HF/sto-3g | zero-point energy | 0.0540329 | 0.0540330 | 1.2e-7 | <= 1e-5 | pass |
|  | enthalpy H | -39.6690453 | -39.6690451 | 1.2e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -39.6914339 | -39.6914338 | 1.2e-7 | <= 1e-5 | pass |
|  | internal energy U | -39.6699894 | -39.6699893 | 1.2e-7 | <= 1e-5 | pass |
|  | entropy S | 7.509204e-5 | 7.509204e-5 | 2.7e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.746694e-6 | 9.746677e-6 | 1.7e-11 | <= 3e-8 | pass |
| CO2 HF/6-31g | zero-point energy | 0.0116040 | 0.0116039 | 1.5e-7 | <= 1e-5 | pass |
|  | enthalpy H | -187.4997740 | -187.4997742 | 1.7e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -187.5240483 | -187.5240485 | 1.5e-7 | <= 1e-5 | pass |
|  | internal energy U | -187.5007182 | -187.5007183 | 1.7e-7 | <= 1e-5 | pass |
|  | entropy S | 8.141660e-5 | 8.141653e-5 | 6.7e-11 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.100260e-5 | 1.100252e-5 | 7.7e-11 | <= 3e-8 | pass |
| HCN HF/6-31g* | zero-point energy | 0.0179865 | 0.0179861 | 4.0e-7 | <= 1e-5 | pass |
|  | enthalpy H | -92.8537937 | -92.8537941 | 3.9e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -92.8765275 | -92.8765279 | 4.0e-7 | <= 1e-5 | pass |
|  | internal energy U | -92.8547379 | -92.8547383 | 3.9e-7 | <= 1e-5 | pass |
|  | entropy S | 7.624963e-5 | 7.624965e-5 | 2.2e-11 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.562484e-6 | 9.562538e-6 | 5.4e-11 | <= 3e-8 | pass |
| H2CO HF/3-21g | zero-point energy | 0.0289733 | 0.0289732 | 9.5e-8 | <= 1e-5 | pass |
|  | enthalpy H | -113.1890491 | -113.1890492 | 9.5e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -113.2144775 | -113.2144776 | 9.4e-8 | <= 1e-5 | pass |
|  | internal energy U | -113.1899933 | -113.1899934 | 9.5e-8 | <= 1e-5 | pass |
|  | entropy S | 8.528715e-5 | 8.528715e-5 | 3.0e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.977080e-6 | 9.977066e-6 | 1.3e-11 | <= 3e-8 | pass |
| H2CO B3LYP/6-31g | zero-point energy | 0.0268394 | 0.0268395 | 4.5e-8 | <= 1e-5 | pass |
|  | enthalpy H | -114.4304856 | -114.4304856 | 3.3e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -114.4559869 | -114.4559869 | 4.8e-8 | <= 1e-5 | pass |
|  | internal energy U | -114.4314298 | -114.4314298 | 3.3e-8 | <= 1e-5 | pass |
|  | entropy S | 8.553179e-5 | 8.553174e-5 | 5.0e-11 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.022776e-5 | 1.022756e-5 | 2.0e-10 | <= 3e-8 | pass |
| C2H4 HF/sto-3g | zero-point energy | 0.0600282 | 0.0600283 | 7.2e-8 | <= 1e-5 | pass |
|  | enthalpy H | -77.0100441 | -77.0100440 | 6.3e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -77.0353980 | -77.0353979 | 7.4e-8 | <= 1e-5 | pass |
|  | internal energy U | -77.0109882 | -77.0109882 | 6.3e-8 | <= 1e-5 | pass |
|  | entropy S | 8.503737e-5 | 8.503733e-5 | 4.0e-11 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.144881e-5 | 1.144868e-5 | 1.3e-10 | <= 3e-8 | pass |
| H2O2 HF/6-31g | zero-point energy | 0.0273745 | 0.0273745 | 6.4e-8 | <= 1e-5 | pass |
|  | enthalpy H | -150.6780029 | -150.6780028 | 7.7e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -150.7053396 | -150.7053405 | 9.3e-7 | <= 1e-5 | pass |
|  | internal energy U | -150.6789470 | -150.6789470 | 7.7e-8 | <= 1e-5 | pass |
|  | entropy S | 9.168786e-5 | 9.169125e-5 | 3.4e-9 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.354003e-5 | 1.354003e-5 | 6.7e-12 | <= 3e-8 | pass |
| HF HF/def2-svp | zero-point energy | 0.0102366 | 0.0102360 | 5.9e-7 | <= 1e-5 | pass |
|  | enthalpy H | -99.9192904 | -99.9192910 | 5.9e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -99.9389569 | -99.9389575 | 5.9e-7 | <= 1e-5 | pass |
|  | internal energy U | -99.9202346 | -99.9202352 | 5.9e-7 | <= 1e-5 | pass |
|  | entropy S | 6.596164e-5 | 6.596164e-5 | 3.3e-17 | <= 3e-8 | pass |
|  | heat capacity Cv | 7.917027e-6 | 7.917027e-6 | 6.5e-16 | <= 3e-8 | pass |
| HF MP2/6-31g* | zero-point energy | 0.0092057 | 0.0092052 | 5.2e-7 | <= 1e-5 | pass |
|  | enthalpy H | -100.1716510 | -100.1716516 | 5.2e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -100.1913861 | -100.1913866 | 5.2e-7 | <= 1e-5 | pass |
|  | internal energy U | -100.1725952 | -100.1725958 | 5.2e-7 | <= 1e-5 | pass |
|  | entropy S | 6.619165e-5 | 6.619165e-5 | 2.3e-16 | <= 3e-8 | pass |
|  | heat capacity Cv | 7.917030e-6 | 7.917030e-6 | 4.1e-15 | <= 3e-8 | pass |
| H2S HF/6-31g* | zero-point energy | 0.0164436 | 0.0164435 | 1.4e-7 | <= 1e-5 | pass |
|  | enthalpy H | -398.6470940 | -398.6470941 | 1.5e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -398.6703999 | -398.6704001 | 1.4e-7 | <= 1e-5 | pass |
|  | internal energy U | -398.6480381 | -398.6480383 | 1.5e-7 | <= 1e-5 | pass |
|  | entropy S | 7.816856e-5 | 7.816856e-5 | 3.5e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 9.689651e-6 | 9.689635e-6 | 1.6e-11 | <= 3e-8 | pass |
| CH3OH HF/sto-3g | zero-point energy | 0.0603846 | 0.0603845 | 8.1e-8 | <= 1e-5 | pass |
|  | enthalpy H | -113.4846776 | -113.4846777 | 8.0e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -113.5114903 | -113.5114904 | 8.0e-8 | <= 1e-5 | pass |
|  | internal energy U | -113.4856218 | -113.4856219 | 8.0e-8 | <= 1e-5 | pass |
|  | entropy S | 8.993030e-5 | 8.993030e-5 | 8.7e-13 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.279280e-5 | 1.279280e-5 | 3.1e-12 | <= 3e-8 | pass |
| LiH HF/6-31g | zero-point energy | 0.0031916 | 0.0031916 | 3.7e-8 | <= 1e-5 | pass |
|  | enthalpy H | -7.9730091 | -7.9730091 | 3.6e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -7.9924289 | -7.9924289 | 3.7e-8 | <= 1e-5 | pass |
|  | internal energy U | -7.9739533 | -7.9739533 | 3.6e-8 | <= 1e-5 | pass |
|  | entropy S | 6.513425e-5 | 6.513425e-5 | 1.9e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 8.085112e-6 | 8.085122e-6 | 9.3e-12 | <= 3e-8 | pass |
| N2 LDA/6-31g* | zero-point energy | 0.0054697 | 0.0054696 | 1.4e-7 | <= 1e-5 | pass |
|  | enthalpy H | -108.6317313 | -108.6317314 | 1.4e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -108.6534961 | -108.6534962 | 1.4e-7 | <= 1e-5 | pass |
|  | internal energy U | -108.6326755 | -108.6326756 | 1.4e-7 | <= 1e-5 | pass |
|  | entropy S | 7.299945e-5 | 7.299945e-5 | 1.0e-13 | <= 3e-8 | pass |
|  | heat capacity Cv | 7.920978e-6 | 7.920978e-6 | 9.6e-13 | <= 3e-8 | pass |
| OH HF/6-31g* (open shell) | zero-point energy | 0.0091054 | 0.0091049 | 4.6e-7 | <= 1e-5 | pass |
|  | enthalpy H | -75.3698653 | -75.3698657 | 4.6e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -75.3900649 | -75.3900653 | 4.6e-7 | <= 1e-5 | pass |
|  | internal energy U | -75.3708094 | -75.3708099 | 4.6e-7 | <= 1e-5 | pass |
|  | entropy S | 6.774989e-5 | 6.774989e-5 | 2.5e-16 | <= 3e-8 | pass |
|  | heat capacity Cv | 7.917031e-6 | 7.917031e-6 | 4.3e-15 | <= 3e-8 | pass |
| OH B3LYP/6-31g (open shell) | zero-point energy | 0.0078975 | 0.0078972 | 2.7e-7 | <= 1e-5 | pass |
|  | enthalpy H | -75.6973462 | -75.6973463 | 1.8e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -75.7176200 | -75.7176202 | 1.8e-7 | <= 1e-5 | pass |
|  | internal energy U | -75.6982904 | -75.6982905 | 1.8e-7 | <= 1e-5 | pass |
|  | entropy S | 6.799875e-5 | 6.799875e-5 | 1.7e-15 | <= 3e-8 | pass |
|  | heat capacity Cv | 7.917074e-6 | 7.917074e-6 | 2.5e-14 | <= 3e-8 | pass |
| CH3 HF/6-31g (open shell) | zero-point energy | 0.0312947 | 0.0312948 | 1.2e-7 | <= 1e-5 | pass |
|  | enthalpy H | -39.5113488 | -39.5113487 | 5.5e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -39.5351498 | -39.5351496 | 1.6e-7 | <= 1e-5 | pass |
|  | internal energy U | -39.5122929 | -39.5122929 | 5.5e-8 | <= 1e-5 | pass |
|  | entropy S | 7.982912e-5 | 7.982875e-5 | 3.7e-10 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.175127e-5 | 1.175094e-5 | 3.2e-10 | <= 3e-8 | pass |
| O2 PBE/6-31g (open shell) | zero-point energy | 0.0030680 | 0.0030680 | 8.5e-8 | <= 1e-5 | pass |
|  | enthalpy H | -150.1270005 | -150.1270005 | 8.4e-8 | <= 1e-5 | pass |
|  | Gibbs energy G | -150.1503858 | -150.1503859 | 8.6e-8 | <= 1e-5 | pass |
|  | internal energy U | -150.1279446 | -150.1279447 | 8.4e-8 | <= 1e-5 | pass |
|  | entropy S | 7.843477e-5 | 7.843478e-5 | 5.6e-12 | <= 3e-8 | pass |
|  | heat capacity Cv | 8.118956e-6 | 8.118981e-6 | 2.5e-11 | <= 3e-8 | pass |
| H3O+ HF/6-31g | zero-point energy | 0.0364163 | 0.0364157 | 5.6e-7 | <= 1e-5 | pass |
|  | enthalpy H | -76.2360270 | -76.2360275 | 5.4e-7 | <= 1e-5 | pass |
|  | Gibbs energy G | -76.2573212 | -76.2573218 | 5.7e-7 | <= 1e-5 | pass |
|  | internal energy U | -76.2369712 | -76.2369717 | 5.4e-7 | <= 1e-5 | pass |
|  | entropy S | 7.142125e-5 | 7.142135e-5 | 1.1e-10 | <= 3e-8 | pass |
|  | heat capacity Cv | 1.090417e-5 | 1.090433e-5 | 1.6e-10 | <= 3e-8 | pass |

### 4. Rotational symmetry numbers

Reference: point groups found by PySCF (pyscf 2.15.1)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H2O (C2v) | symmetry number | 2 | 2 | none | exact | pass |
| NH3 (C3v) | symmetry number | 3 | 3 | none | exact | pass |
| CH4 (Td) | symmetry number | 12 | 12 | none | exact | pass |
| CO2 (Dooh) | symmetry number | 2 | 2 | none | exact | pass |
| HCN (Coov) | symmetry number | 1 | 1 | none | exact | pass |
| N2 (Dooh) | symmetry number | 2 | 2 | none | exact | pass |
| C2H4 (D2h) | symmetry number | 4 | 4 | none | exact | pass |
| H2O2 (C2) | symmetry number | 2 | 2 | none | exact | pass |
| C6H6 (D6h) | symmetry number | 12 | 12 | none | exact | pass |
| C2H6 (D3d) | symmetry number | 6 | 6 | none | exact | pass |
| CH3Cl (C3v) | symmetry number | 3 | 3 | none | exact | pass |
| BF3 (D3h) | symmetry number | 6 | 6 | none | exact | pass |
| SF6 (Oh) | symmetry number | 24 | 24 | none | exact | pass |


## Published force fields: energies, forces, crystals and dynamics

### 1. Energies (eV) and forces (eV/A) of test configurations

Reference: LAMMPS 2025.7.22.4.0 (PyPI wheel), reading the potential files shipped with it

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-Ar-fcc (lj-opls, 256 atoms) | potential energy | -17.3153968 | -17.3153968 | 0 rel | <= 1e-10 rel | pass |
|  | force components; largest force 0.4 (worst of 768) | -0.332962 | -0.332962 | 7.8e-16 | <= 1e-9 | pass |
|  | energy from the tables used while running, against the exact formula | -17.3153968 | -17.3153968 | 0 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 768) | 0.352977 | 0.352977 | 7.8e-16 | <= 2e-7 | pass |
| lj-mix-fcc (lj-opls, 500 atoms) | potential energy | -16.6510417 | -16.6510417 | 4.2e-15 rel | <= 1e-10 rel | pass |
|  | force components; largest force 2.7 (worst of 1500) | 0.411117 | 0.411117 | 4.1e-15 | <= 2.73e-9 | pass |
|  | energy from the tables used while running, against the exact formula | -16.6510417 | -16.6510417 | 2.2e-16 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 1500) | 1.860616 | 1.860616 | 1.8e-15 | <= 5.45e-7 | pass |
| lj-shiftedforce-Kr (lj-opls, 256 atoms) | potential energy | -15.8455408 | -15.8455408 | 8.9e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 0.8 (worst of 768) | 0.818231 | 0.818231 | 1.8e-15 | <= 1e-9 | pass |
|  | energy from the tables used while running, against the exact formula | -15.8455408 | -15.8455408 | 6.5e-12 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 768) | 0.269076 | 0.269076 | 3.0e-9 | <= 2e-7 | pass |
| lj-Xe-cluster (lj-opls, 97 atoms, free cluster) | potential energy | -7.7019113 | -7.7019113 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 0.8 (worst of 291) | 0.444550 | 0.444550 | 8.3e-16 | <= 1e-9 | pass |
|  | energy from the tables used while running, against the exact formula | -7.7019113 | -7.7019113 | 3.3e-16 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 291) | -0.632326 | -0.632326 | 8.9e-16 | <= 2e-7 | pass |
| ion-NaCl (ions-opls, 1000 atoms) | potential energy | -3806.9987331 | -3806.9952975 | 9.0e-7 rel | <= 3e-6 rel | pass |
|  | force components; largest force 17.9 (worst of 3000) | 0.181612 | 0.181613 | 3.8e-7 | <= 3.59e-4 | pass |
|  | energy from the tables used while running, against the exact formula | -3806.9987331 | -3806.9987331 | 7.5e-12 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 3000) | 15.997937 | 15.997938 | 6.0e-7 | <= 3.59e-6 | pass |
| ion-mixed-halides (ions-opls, 512 atoms) | potential energy | -1302.1618925 | -1302.1606505 | 9.5e-7 rel | <= 3e-6 rel | pass |
|  | force components; largest force 63.8 (worst of 1536) | -4.709407 | -4.709407 | 3.9e-7 | <= 1.28e-3 | pass |
|  | energy from the tables used while running, against the exact formula | -1302.1618926 | -1302.1618925 | 1.7e-11 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 1536) | -60.919346 | -60.919347 | 1.2e-6 | <= 1.28e-5 | pass |
| ion-KBr-cluster (ions-opls, 78 atoms, free cluster) | potential energy | -205.5386263 | -205.5385149 | 5.4e-7 rel | <= 3e-6 rel | pass |
|  | force components; largest force 5.5 (worst of 234) | -5.481506 | -5.481507 | 4.3e-7 | <= 1.1e-4 | pass |
|  | energy from the tables used while running, against the exact formula | -205.5386263 | -205.5386263 | 2.9e-12 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 234) | -5.481507 | -5.481506 | 9.2e-8 | <= 1.1e-6 | pass |
| ion-NaCl-rc9 (ions-opls, 512 atoms) | potential energy | -1947.5363609 | -1947.5351621 | 6.2e-7 rel | <= 3e-6 rel | pass |
|  | force components; largest force 14.3 (worst of 1536) | -7.068248 | -7.068249 | 5.5e-7 | <= 2.87e-4 | pass |
|  | energy from the tables used while running, against the exact formula | -1947.5363609 | -1947.5363609 | 1.9e-12 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 1536) | 14.078059 | 14.078059 | 2.1e-7 | <= 2.87e-6 | pass |
| bmh-form-check (bmh, 1000 atoms) | potential energy | -4050.3252987 | -4050.3252987 | 3.4e-14 rel | <= 3e-6 rel | pass |
|  | force components; largest force 2.0 (worst of 3000) | 1.079816 | 1.079816 | 4.7e-15 | <= 4.06e-5 | pass |
|  | energy from the tables used while running, against the exact formula | -4050.3252987 | -4050.3252987 | 8.0e-13 rel | <= 1e-8 rel | pass |
|  | forces from the tables used while running, against the exact formula (worst of 3000) | -1.392632 | -1.392632 | 1.1e-8 | <= 4.06e-7 | pass |
| sw-Si-diamond (sw-si, 216 atoms) | potential energy | -751.1985692 | -751.1985692 | 1.1e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 30.3 (worst of 648) | 9.397111 | 9.397111 | 3.7e-14 | <= 3.03e-8 | pass |
| sw-Si-cluster (sw-si, 104 atoms, free cluster) | potential energy | -250.5095259 | -250.5095259 | 4.4e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 18.2 (worst of 312) | 18.169719 | 18.169719 | 1.8e-14 | <= 1.82e-8 | pass |
| sw-mW-ice (sw-mw, 216 atoms) | potential energy | -57.3930053 | -57.3930053 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 14.6 (worst of 648) | -10.211023 | -10.211023 | 5.3e-15 | <= 1.46e-8 | pass |
| sw-mW-dense (sw-mw, 256 atoms) | potential energy | -77.8218422 | -77.8218422 | 1.4e-15 rel | <= 1e-10 rel | pass |
|  | force components; largest force 3.0 (worst of 768) | -0.608649 | -0.608649 | 3.1e-15 | <= 2.99e-9 | pass |
| tersoff-C-diamond (tersoff-sic, 512 atoms) | potential energy | -3290.5317273 | -3290.5317273 | 2.2e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 44.7 (worst of 1536) | 11.965304 | 11.965304 | 1.1e-13 | <= 4.47e-7 | pass |
| tersoff-Si-diamond (tersoff-sic, 216 atoms) | potential energy | -793.4202673 | -793.4202673 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 22.9 (worst of 648) | 2.201020 | 2.201020 | 4.1e-13 | <= 2.29e-7 | pass |
| tersoff-SiC (tersoff-sic, 216 atoms) | potential energy | -880.5694682 | -880.5694682 | 8.9e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 43.9 (worst of 648) | -15.087175 | -15.087175 | 5.7e-13 | <= 4.39e-7 | pass |
| tersoff-SiC-antisite (tersoff-sic, 216 atoms) | potential energy | -340.1386984 | -340.1386984 | 1.3e-15 rel | <= 1e-10 rel | pass |
|  | force components; largest force 182.9 (worst of 648) | 30.860764 | 30.860764 | 6.3e-13 | <= 1.83e-6 | pass |
| tersoff-graphene (tersoff-sic, 96 atoms, free cluster) | potential energy | -617.5056070 | -617.5056070 | 3.3e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 61.7 (worst of 288) | 4.342237 | 4.342237 | 5.3e-13 | <= 6.17e-7 | pass |
| tersoff-C-cluster (tersoff-sic, 159 atoms, free cluster) | potential energy | -732.5829553 | -732.5829553 | 3.3e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 75.8 (worst of 477) | 17.471419 | 17.471419 | 3.0e-13 | <= 7.58e-7 | pass |
| tersoff88-Si (tersoff-si-1988, 216 atoms) | potential energy | -796.4552730 | -796.4552730 | 0 rel | <= 1e-10 rel | pass |
|  | force components; largest force 28.3 (worst of 648) | -12.612730 | -12.612730 | 8.5e-14 | <= 2.83e-7 | pass |
| tersoff-Ge (tersoff-ge, 216 atoms) | potential energy | -561.4513530 | -561.4513530 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 30.8 (worst of 648) | 11.018152 | 11.018152 | 7.6e-13 | <= 3.08e-7 | pass |
| eam-Cu-fcc (eam-fbd, 256 atoms) | potential energy | -850.1766783 | -850.1766783 | 5.6e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 8.8 (worst of 768) | 1.191973 | 1.191973 | 2.8e-14 | <= 8.81e-9 | pass |
| eam-Ag-fcc (eam-fbd, 256 atoms) | potential energy | -678.7787598 | -678.7787598 | 4.6e-15 rel | <= 1e-10 rel | pass |
|  | force components; largest force 4.2 (worst of 768) | 0.644943 | 0.644943 | 1.3e-14 | <= 4.21e-9 | pass |
| eam-Au-fcc (eam-fbd, 256 atoms) | potential energy | -964.4120915 | -964.4120915 | 1.1e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 4.3 (worst of 768) | 0.747635 | 0.747635 | 1.0e-14 | <= 4.27e-9 | pass |
| eam-Ni-fcc (eam-fbd, 256 atoms) | potential energy | -1042.2535571 | -1042.2535571 | 2.2e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 11.4 (worst of 768) | 0.110098 | 0.110098 | 7.0e-15 | <= 1.14e-8 | pass |
| eam-Pd-fcc (eam-fbd, 256 atoms) | potential energy | -943.9330683 | -943.9330683 | 1.1e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 4.7 (worst of 768) | 0.831251 | 0.831251 | 6.6e-15 | <= 4.72e-9 | pass |
| eam-Pt-fcc (eam-fbd, 256 atoms) | potential energy | -1418.5719017 | -1418.5719017 | 1.8e-15 rel | <= 1e-10 rel | pass |
|  | force components; largest force 4.4 (worst of 768) | -1.240796 | -1.240796 | 1.2e-14 | <= 4.44e-9 | pass |
| eam-alloy-6 (eam-fbd, 256 atoms) | potential energy | -975.9903208 | -975.9903208 | 6.7e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 6.2 (worst of 768) | 0.327161 | 0.327161 | 6.5e-14 | <= 6.21e-9 | pass |
| eam-Cu-cluster (eam-fbd, 189 atoms, free cluster) | potential energy | -547.5909735 | -547.5909735 | 4.4e-16 rel | <= 1e-10 rel | pass |
|  | force components; largest force 9.8 (worst of 567) | 8.437761 | 8.437761 | 5.3e-15 | <= 9.84e-9 | pass |
| eam-Al-fcc (eam-al, 256 atoms) | potential energy | -820.7898740 | -820.7898740 | 2.0e-14 rel | <= 1e-10 rel | pass |
|  | force components; largest force 3.9 (worst of 768) | 1.216532 | 1.216532 | 1.4e-14 | <= 3.89e-9 | pass |
| eamfs-Fe-bcc (eam-fe, 250 atoms) | potential energy | -985.0729261 | -985.0729259 | 2.2e-10 rel | <= 2e-6 rel | pass |
|  | force components; largest force 4.2 (worst of 750) | 3.011516 | 3.012492 | 9.8e-4 | <= 2.09e-3 | pass |
| eamfs-Fe-cluster (eam-fe, 157 atoms, free cluster) | potential energy | -540.7274455 | -540.7274454 | 2.5e-10 rel | <= 2e-6 rel | pass |
|  | force components; largest force 4.1 (worst of 471) | 1.232618 | 1.232659 | 4.1e-5 | <= 2.04e-3 | pass |
| coverage | every model in the catalogue has at least one configuration | 11 models, 32 configurations | all | none | exact | pass |

Note: Tolerances by model: analytic forms (Lennard-Jones, Stillinger-Weber, Tersoff, embedded atom from the published tables) 1e-10 relative in energy; ions 3e-6, because LAMMPS evaluates the complementary error function of the damped Coulomb sum with a 7-digit polynomial inside its pair loop; iron 2e-6 in energy and 5e-4 eV/A in force, because the page stores the Mendelev table at one tenth of the published resolution to keep the page small (LAMMPS reads the full table). The last is an approximation of this app and is stated in its provenance text.

Note: "bmh-form-check" uses arbitrary parameters and is not a material: it checks the Born-Mayer-Huggins formula only.

### 2. Force is minus the slope of the energy (eV/A)

Reference: central differences of the model's own energy on six coordinates per configuration; no outside code

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-Ar-fcc (lj-opls, 256 atoms) | force against -dE/dx (worst of 6) | 0.090742 | 0.090742 | 5.5e-10 | <= 2e-6 | pass |
| lj-mix-fcc (lj-opls, 500 atoms) | force against -dE/dx (worst of 6) | -0.010012 | -0.010012 | 3.7e-10 | <= 2e-6 | pass |
| lj-shiftedforce-Kr (lj-opls, 256 atoms) | force against -dE/dx (worst of 6) | 0.012031 | 0.012031 | 4.3e-10 | <= 2e-6 | pass |
| lj-Xe-cluster (lj-opls, 97 atoms, free cluster) | force against -dE/dx (worst of 6) | 0.012241 | 0.012241 | 1.5e-10 | <= 2e-6 | pass |
| ion-NaCl (ions-opls, 1000 atoms) | force against -dE/dx (worst of 6) | 1.722294 | 1.722293 | 1.6e-7 | <= 3.46e-6 | pass |
| ion-mixed-halides (ions-opls, 512 atoms) | force against -dE/dx (worst of 6) | -2.983268 | -2.983268 | 1.3e-8 | <= 1.64e-5 | pass |
| ion-KBr-cluster (ions-opls, 78 atoms, free cluster) | force against -dE/dx (worst of 6) | 0.560952 | 0.560952 | 2.4e-9 | <= 2.39e-6 | pass |
| ion-NaCl-rc9 (ions-opls, 512 atoms) | force against -dE/dx (worst of 6) | 0.505182 | 0.505182 | 4.5e-8 | <= 3.28e-6 | pass |
| bmh-form-check (bmh, 1000 atoms) | force against -dE/dx (worst of 6) | 0.499839 | 0.499839 | 8.4e-8 | <= 2e-6 | pass |
| sw-Si-diamond (sw-si, 216 atoms) | force against -dE/dx (worst of 6) | -3.202543 | -3.202543 | 3.3e-8 | <= 9.54e-6 | pass |
| sw-Si-cluster (sw-si, 104 atoms, free cluster) | force against -dE/dx (worst of 6) | 1.266764 | 1.266764 | 5.0e-9 | <= 6.44e-6 | pass |
| sw-mW-ice (sw-mw, 216 atoms) | force against -dE/dx (worst of 6) | -0.451520 | -0.451520 | 4.5e-10 | <= 2.43e-6 | pass |
| sw-mW-dense (sw-mw, 256 atoms) | force against -dE/dx (worst of 6) | -0.121631 | -0.121631 | 3.2e-9 | <= 2e-6 | pass |
| tersoff-C-diamond (tersoff-sic, 512 atoms) | force against -dE/dx (worst of 6) | 4.753428 | 4.753428 | 4.8e-8 | <= 2.4e-5 | pass |
| tersoff-Si-diamond (tersoff-sic, 216 atoms) | force against -dE/dx (worst of 6) | -0.057447 | -0.057447 | 1.2e-8 | <= 1.31e-5 | pass |
| tersoff-SiC (tersoff-sic, 216 atoms) | force against -dE/dx (worst of 6) | -10.171982 | -10.171982 | 2.4e-8 | <= 3.54e-5 | pass |
| tersoff-SiC-antisite (tersoff-sic, 216 atoms) | force against -dE/dx (worst of 6) | -4.105929 | -4.105929 | 9.8e-9 | <= 1.89e-5 | pass |
| tersoff-graphene (tersoff-sic, 96 atoms, free cluster) | force against -dE/dx (worst of 6) | 13.160855 | 13.160855 | 1.8e-8 | <= 3.96e-5 | pass |
| tersoff-C-cluster (tersoff-sic, 159 atoms, free cluster) | force against -dE/dx (worst of 6) | 38.453433 | 38.453433 | 3.4e-8 | <= 7.69e-5 | pass |
| tersoff88-Si (tersoff-si-1988, 216 atoms) | force against -dE/dx (worst of 6) | -18.973264 | -18.973264 | 1.1e-8 | <= 3.79e-5 | pass |
| tersoff-Ge (tersoff-ge, 216 atoms) | force against -dE/dx (worst of 6) | -1.149691 | -1.149691 | 1.5e-8 | <= 4.2e-5 | pass |
| eam-Cu-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | 0.148116 | 0.148116 | 5.8e-8 | <= 7.37e-6 | pass |
| eam-Ag-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | 1.936409 | 1.936409 | 4.2e-8 | <= 3.87e-6 | pass |
| eam-Au-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | 1.242842 | 1.242842 | 8.0e-8 | <= 2.56e-6 | pass |
| eam-Ni-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | 1.119676 | 1.119676 | 7.0e-8 | <= 6.27e-6 | pass |
| eam-Pd-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | -1.385149 | -1.385149 | 4.6e-8 | <= 3.84e-6 | pass |
| eam-Pt-fcc (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | 0.620791 | 0.620791 | 1.9e-7 | <= 5.4e-6 | pass |
| eam-alloy-6 (eam-fbd, 256 atoms) | force against -dE/dx (worst of 6) | -0.364739 | -0.364739 | 9.3e-8 | <= 4.19e-6 | pass |
| eam-Cu-cluster (eam-fbd, 189 atoms, free cluster) | force against -dE/dx (worst of 6) | 0.695080 | 0.695080 | 2.6e-8 | <= 1.06e-5 | pass |
| eam-Al-fcc (eam-al, 256 atoms) | force against -dE/dx (worst of 6) | -1.887430 | -1.887431 | 1.9e-7 | <= 3.99e-6 | pass |
| eamfs-Fe-bcc (eam-fe, 250 atoms) | force against -dE/dx (worst of 6) | -0.384787 | -0.384787 | 8.9e-8 | <= 5.14e-6 | pass |
| eamfs-Fe-cluster (eam-fe, 157 atoms, free cluster) | force against -dE/dx (worst of 6) | 0.792902 | 0.792902 | 1.9e-8 | <= 4.97e-6 | pass |

### 3. Perfect crystals: lattice constant (A) and cohesive energy per atom (eV) at the energy minimum

Reference: LAMMPS 2025.7.22.4.0 (PyPI wheel), reading the potential files shipped with it, minimised with SciPy

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-Ne-fcc (lj-opls) | lattice constant | 4.303991 | 4.303987 | 3.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0236128 | -0.0236128 | 4.2e-13 | <= 1e-9 | pass |
| ljshift-Ne-fcc (lj-opls) | lattice constant | 4.331240 | 4.331236 | 3.3e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0199098 | -0.0199098 | 4.6e-13 | <= 1e-9 | pass |
| lj3-Ne-fcc (lj-opls) | lattice constant | 4.284939 | 4.284934 | 4.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0244893 | -0.0244893 | 8.8e-13 | <= 1e-9 | pass |
| lj-Ar-fcc (lj-opls) | lattice constant | 5.265420 | 5.265418 | 2.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0800441 | -0.0800441 | 6.4e-13 | <= 1e-9 | pass |
| ljshift-Ar-fcc (lj-opls) | lattice constant | 5.298756 | 5.298754 | 2.7e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0674914 | -0.0674914 | 7.0e-13 | <= 1e-9 | pass |
| lj3-Ar-fcc (lj-opls) | lattice constant | 5.242112 | 5.242108 | 3.5e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0830152 | -0.0830152 | 1.3e-12 | <= 1e-9 | pass |
| lj-Kr-fcc (lj-opls) | lattice constant | 5.610668 | 5.610666 | 2.6e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.1084821 | -0.1084821 | 6.7e-13 | <= 1e-9 | pass |
| ljshift-Kr-fcc (lj-opls) | lattice constant | 5.646190 | 5.646187 | 2.5e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.0914698 | -0.0914698 | 7.4e-13 | <= 1e-9 | pass |
| lj3-Kr-fcc (lj-opls) | lattice constant | 5.585831 | 5.585828 | 3.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.1125089 | -0.1125089 | 1.4e-12 | <= 1e-9 | pass |
| lj-Xe-fcc (lj-opls) | lattice constant | 6.092157 | 6.092155 | 2.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.1481790 | -0.1481790 | 6.5e-13 | <= 1e-9 | pass |
| ljshift-Xe-fcc (lj-opls) | lattice constant | 6.130727 | 6.130725 | 2.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.1249414 | -0.1249414 | 7.2e-13 | <= 1e-9 | pass |
| lj3-Xe-fcc (lj-opls) | lattice constant | 6.065189 | 6.065186 | 3.1e-6 | <= 5e-6 | pass |
|  | energy per atom | -0.1536793 | -0.1536793 | 1.4e-12 | <= 1e-9 | pass |
| ion-LiF-rocksalt (ions-opls) | lattice constant | 4.354069 | 4.354066 | 3.1e-6 | <= 2e-5 | pass |
|  | energy per atom | -5.5412919 | -5.5412930 | 1.1e-6 | <= 8.31e-5 | pass |
| ion-NaCl-rocksalt (ions-opls) | lattice constant | 6.006788 | 6.006786 | 1.7e-6 | <= 2e-5 | pass |
|  | energy per atom | -4.0262818 | -4.0262778 | 4.0e-6 | <= 6.04e-5 | pass |
| ion-KCl-rocksalt (ions-opls) | lattice constant | 6.734982 | 6.734980 | 1.4e-6 | <= 2e-5 | pass |
|  | energy per atom | -3.5353907 | -3.5353880 | 2.7e-6 | <= 5.3e-5 | pass |
| ion-KBr-rocksalt (ions-opls) | lattice constant | 6.975533 | 6.975531 | 1.3e-6 | <= 2e-5 | pass |
|  | energy per atom | -3.4309580 | -3.4309559 | 2.1e-6 | <= 5.15e-5 | pass |
| ion-NaF-rocksalt (ions-opls) | lattice constant | 5.096573 | 5.096570 | 3.7e-6 | <= 2e-5 | pass |
|  | energy per atom | -4.6423377 | -4.6423377 | 1.6e-9 | <= 6.96e-5 | pass |
| ion-CsI-rocksalt (ions-opls) | lattice constant | 8.177285 | 8.177289 | 3.9e-6 | <= 2e-5 | pass |
|  | energy per atom | -2.9225453 | -2.9225441 | 1.2e-6 | <= 4.38e-5 | pass |
| sw-Si-diamond (sw-si) | lattice constant | 5.430950 | 5.430950 | 7.4e-7 | <= 5e-6 | pass |
|  | energy per atom | -4.3366000 | -4.3366000 | 9.6e-13 | <= 2.17e-9 | pass |
| sw-mW-diamond (sw-mw) | lattice constant | 6.201875 | 6.201875 | 6.2e-7 | <= 5e-6 | pass |
|  | energy per atom | -0.5367609 | -0.5367609 | 7.2e-14 | <= 1e-9 | pass |
| tersoff-C-diamond (tersoff-sic) | lattice constant | 3.565628 | 3.565627 | 1.7e-6 | <= 5e-6 | pass |
|  | energy per atom | -7.3705142 | -7.3705142 | 1.4e-11 | <= 3.69e-9 | pass |
| tersoff-Si-diamond (tersoff-sic) | lattice constant | 5.432006 | 5.432005 | 1.2e-6 | <= 5e-6 | pass |
|  | energy per atom | -4.6295950 | -4.6295950 | 2.7e-12 | <= 2.31e-9 | pass |
| tersoff-SiC-zincblende (tersoff-sic) | lattice constant | 4.321062 | 4.321060 | 1.4e-6 | <= 5e-6 | pass |
|  | energy per atom | -6.1646623 | -6.1646623 | 6.9e-12 | <= 3.08e-9 | pass |
| tersoff-graphene (tersoff-sic) | bond length | 1.460514 | 1.460511 | 3.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -7.3955191 | -7.3955191 | 4.1e-10 | <= 3.7e-9 | pass |
| tersoff88-Si-diamond (tersoff-si-1988) | lattice constant | 5.431232 | 5.431231 | 1.3e-6 | <= 5e-6 | pass |
|  | energy per atom | -4.6304122 | -4.6304122 | 3.2e-12 | <= 2.32e-9 | pass |
| tersoff-Ge-diamond (tersoff-ge) | lattice constant | 5.656749 | 5.656747 | 1.3e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.8505996 | -3.8505996 | 2.2e-12 | <= 1.93e-9 | pass |
| eam-Cu-fcc (eam-fbd) | lattice constant | 3.615002 | 3.615000 | 1.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.5400000 | -3.5400000 | 1.2e-11 | <= 1.77e-9 | pass |
| eam-Ag-fcc (eam-fbd) | lattice constant | 4.090002 | 4.090000 | 1.9e-6 | <= 5e-6 | pass |
|  | energy per atom | -2.8500000 | -2.8500000 | 1.1e-11 | <= 1.43e-9 | pass |
| eam-Au-fcc (eam-fbd) | lattice constant | 4.080002 | 4.080000 | 1.9e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.9300000 | -3.9300000 | 2.0e-11 | <= 1.97e-9 | pass |
| eam-Ni-fcc (eam-fbd) | lattice constant | 3.520002 | 3.520000 | 1.8e-6 | <= 5e-6 | pass |
|  | energy per atom | -4.4500000 | -4.4500000 | 1.6e-11 | <= 2.23e-9 | pass |
| eam-Pd-fcc (eam-fbd) | lattice constant | 3.890002 | 3.890000 | 2.2e-6 | <= 5e-6 | pass |
|  | energy per atom | -3.9100000 | -3.9100000 | 2.5e-11 | <= 1.96e-9 | pass |
| eam-Pt-fcc (eam-fbd) | lattice constant | 3.920002 | 3.920000 | 2.3e-6 | <= 5e-6 | pass |
|  | energy per atom | -5.7700000 | -5.7700000 | 3.6e-11 | <= 2.88e-9 | pass |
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

Note: These are properties of each published model as truncated in this app, compared with the same model in LAMMPS. They are not compared with measured lattice constants here: how close a model comes to the real material is a property of the model, stated by its authors.

### 4. Complementary error function of the Coulomb sum

Reference: Python math.erfc

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| erfc(x), 12 values of x from 0 to 6 | relative error (worst of 12) | 1.00000000000010 | 1.00000000000000 | 1.0e-13 | <= 1e-12 | pass |

### 5. Catalogue: every model carries its citation and limits

Reference: the catalogue itself

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-opls | citation, provenance text, stated approximation, parameter source | present: W. L. Jorgensen, D. S. Maxwell and J. Tirado-Rives, J. Am. C | present | none | exact | pass |
| ions-opls | citation, provenance text, stated approximation, parameter source | present: W. L. Jorgensen, D. S. Maxwell and J. Tirado-Rives, J. Am. C | present | none | exact | pass |
| bmh | citation, provenance text, stated approximation, parameter source | present: Born-Mayer-Huggins functional form (LAMMPS pair style born/c | present | none | exact | pass |
| sw-si | citation, provenance text, stated approximation, parameter source | present: F. H. Stillinger and T. A. Weber, Phys. Rev. B 31, 5262 (198 | present | none | exact | pass |
| sw-mw | citation, provenance text, stated approximation, parameter source | present: V. Molinero and E. B. Moore, J. Phys. Chem. B 113, 4008 (200 | present | none | exact | pass |
| tersoff-sic | citation, provenance text, stated approximation, parameter source | present: J. Tersoff, Phys. Rev. B 39, 5566 (1989); erratum Phys. Rev. | present | none | exact | pass |
| tersoff-si-1988 | citation, provenance text, stated approximation, parameter source | present: J. Tersoff, Phys. Rev. B 37, 6991 (1988) | present | none | exact | pass |
| tersoff-ge | citation, provenance text, stated approximation, parameter source | present: J. Tersoff, Phys. Rev. B 39, 5566 (1989) | present | none | exact | pass |
| eam-fbd | citation, provenance text, stated approximation, parameter source | present: S. M. Foiles, M. I. Baskes and M. S. Daw, Phys. Rev. B 33, 7 | present | none | exact | pass |
| eam-al | citation, provenance text, stated approximation, parameter source | present: K. W. Jacobsen, J. K. Norskov and M. J. Puska, Phys. Rev. B  | present | none | exact | pass |
| eam-fe | citation, provenance text, stated approximation, parameter source | present: M. I. Mendelev, S. Han, D. J. Srolovitz, G. J. Ackland, D. Y | present | none | exact | pass |
| C + Si | which model covers this pair of elements | tersoff-sic | tersoff-sic | none | exact | pass |
| Cu + Au | which model covers this pair of elements | eam-fbd | eam-fbd | none | exact | pass |
| Na + Cl | which model covers this pair of elements | ions-opls | ions-opls | none | exact | pass |
| Al + Cu | which model covers this pair of elements | (none) | (none) | none | exact | pass |

### 6. Molecular dynamics, thermostat off: the same start integrated here and by LAMMPS

Reference: LAMMPS 2025.7.22.4.0, fix nve (velocity Verlet)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-opls Ar (256 atoms, 200 steps of 5 fs, about 60 K) | atomic masses the model uses by default (u) (worst of 1) | 39.9480 | 39.9480 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -20.3853917 | -20.3853917 | 1.4e-14 | <= 2.04e-8 | pass |
|  | kinetic energy at the start (eV) | 1.8405124 | 1.8405123 | 1.0e-7 | <= 3.68e-7 | pass |
|  | positions after the run, largest difference (A) | -2.7645249 | -2.7645248 | 7.4e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000001 | 0.000000 | 6.3e-7 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -18.5445728 | -18.5445729 | 1.0e-7 | <= 3.28e-7 | pass |
| lj-opls Ne+Ar+Kr+Xe (256 atoms, 200 steps of 4 fs, about 120 K) | atomic masses the model uses by default (u) (worst of 4) | 20.1797 | 20.1797 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -17.6918070 | -17.6918070 | 6.4e-14 | <= 1.77e-8 | pass |
|  | kinetic energy at the start (eV) | 3.9485713 | 3.9485711 | 2.2e-7 | <= 7.9e-7 | pass |
|  | positions after the run, largest difference (A) | -10.4482617 | -10.4482619 | 1.3e-7 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000001 | 0.000000 | 7.1e-7 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -13.7431891 | -13.7431893 | 2.2e-7 | <= 5.96e-7 | pass |
| ions-opls NaCl (1000 atoms, 100 steps of 2 fs, about 300 K) | atomic masses the model uses by default (u) (worst of 2) | 22.9898 | 22.9898 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -4021.0816919 | -4021.0775598 | 4.1e-3 | <= 1.21e-2 | pass |
|  | kinetic energy at the start (eV) | 38.2659860 | 38.2659839 | 2.1e-6 | <= 7.65e-6 | pass |
|  | positions after the run, largest difference (A) | -12.0009350 | -12.0009349 | 1.9e-7 | <= 2e-5 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000006 | 0.000000 | 5.9e-6 | <= 1e-2 | pass |
|  | total energy after the run (eV) | -3982.7949592 | -3982.7908498 | 4.1e-3 | <= 1.2e-2 | pass |
| sw-si (216 atoms, 200 steps of 1 fs, about 800 K) | atomic masses the model uses by default (u) (worst of 1) | 28.0850 | 28.0850 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -931.4018059 | -931.4018059 | 5.7e-13 | <= 9.31e-7 | pass |
|  | kinetic energy at the start (eV) | 22.3250255 | 22.3250243 | 1.2e-6 | <= 4.47e-6 | pass |
|  | positions after the run, largest difference (A) | -6.7355121 | -6.7355120 | 6.9e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000005 | 0.000000 | 5.1e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -909.0643830 | -909.0643842 | 1.2e-6 | <= 3.7e-6 | pass |
| sw-mw water (216 atoms, 200 steps of 5 fs, about 250 K) | atomic masses the model uses by default (u) (worst of 1) | 18.0200 | 18.0200 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -115.3988850 | -115.3988850 | 8.5e-14 | <= 1.15e-7 | pass |
|  | kinetic energy at the start (eV) | 6.7594039 | 6.7594039 | 2.2e-9 | <= 1.35e-6 | pass |
|  | positions after the run, largest difference (A) | 7.5935547 | 7.5935547 | 1.2e-9 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000000 | 0.000000 | 4.0e-8 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -108.6183523 | -108.6183523 | 2.1e-9 | <= 8.64e-7 | pass |
| tersoff-sic diamond (512 atoms, 200 steps of 0.5 fs, about 1000 K) | atomic masses the model uses by default (u) (worst of 1) | 12.0110 | 12.0110 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -3730.6798037 | -3730.6798037 | 1.4e-12 | <= 3.73e-6 | pass |
|  | kinetic energy at the start (eV) | 64.1113526 | 64.1113490 | 3.5e-6 | <= 1.28e-5 | pass |
|  | positions after the run, largest difference (A) | -0.8958223 | -0.8958224 | 7.6e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000015 | 0.000000 | 1.5e-5 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -3666.5522741 | -3666.5522777 | 3.5e-6 | <= 1.45e-5 | pass |
| tersoff-sic SiC (216 atoms, 200 steps of 0.25 fs, about 1000 K) | atomic masses the model uses by default (u) (worst of 2) | 28.0850 | 28.0850 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -1319.4987687 | -1319.4987687 | 4.5e-13 | <= 1.32e-6 | pass |
|  | kinetic energy at the start (eV) | 27.9556553 | 27.9556538 | 1.5e-6 | <= 5.59e-6 | pass |
|  | positions after the run, largest difference (A) | -3.2322638 | -3.2322638 | 2.8e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000006 | 0.000000 | 5.6e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -1291.5409795 | -1291.5409811 | 1.5e-6 | <= 5.8e-6 | pass |
| tersoff-si-1988 (216 atoms, 200 steps of 1 fs, about 800 K) | atomic masses the model uses by default (u) (worst of 1) | 28.0850 | 28.0850 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -996.0493650 | -996.0493650 | 1.1e-13 | <= 9.96e-7 | pass |
|  | kinetic energy at the start (eV) | 22.9332125 | 22.9332113 | 1.3e-6 | <= 4.59e-6 | pass |
|  | positions after the run, largest difference (A) | 4.1183648 | 4.1183649 | 7.6e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000005 | 0.000000 | 4.9e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -973.1068391 | -973.1068404 | 1.3e-6 | <= 3.9e-6 | pass |
| tersoff-ge (216 atoms, 200 steps of 1 fs, about 600 K) | atomic masses the model uses by default (u) (worst of 1) | 72.6300 | 72.6300 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -827.8632675 | -827.8632675 | 3.4e-13 | <= 8.28e-7 | pass |
|  | kinetic energy at the start (eV) | 18.3167375 | 18.3167365 | 1.0e-6 | <= 3.66e-6 | pass |
|  | positions after the run, largest difference (A) | 0.0319155 | 0.0319155 | 3.3e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000002 | 0.000000 | 1.9e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -809.5424401 | -809.5424411 | 1.0e-6 | <= 2.89e-6 | pass |
| eam-fbd Cu (256 atoms, 200 steps of 2 fs, about 600 K) | atomic masses the model uses by default (u) (worst of 1) | 63.5500 | 63.5500 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -903.5947799 | -903.5947799 | 2.5e-12 | <= 9.04e-7 | pass |
|  | kinetic energy at the start (eV) | 18.0048514 | 18.0048504 | 9.9e-7 | <= 3.6e-6 | pass |
|  | positions after the run, largest difference (A) | -3.4789353 | -3.4789354 | 6.5e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000003 | 0.000000 | 2.5e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -885.5820048 | -885.5820059 | 1.1e-6 | <= 2.83e-6 | pass |
| eam-fbd Cu+Ag+Au+Ni+Pd+Pt (256 atoms, 200 steps of 2 fs, about 600 K) | atomic masses the model uses by default (u) (worst of 6) | 63.5500 | 63.5500 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -1041.2994175 | -1041.2994175 | 0 | <= 1.04e-6 | pass |
|  | kinetic energy at the start (eV) | 18.7359316 | 18.7359306 | 1.0e-6 | <= 3.75e-6 | pass |
|  | positions after the run, largest difference (A) | -5.8966945 | -5.8966946 | 7.6e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000003 | 0.000000 | 2.6e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -1022.5607595 | -1022.5607605 | 1.0e-6 | <= 3.75e-6 | pass |
| eam-al (256 atoms, 200 steps of 2 fs, about 500 K) | atomic masses the model uses by default (u) (worst of 1) | 26.9820 | 26.9820 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -865.4716978 | -865.4716978 | 1.1e-13 | <= 8.65e-7 | pass |
|  | kinetic energy at the start (eV) | 16.7738333 | 16.7738324 | 9.3e-7 | <= 3.35e-6 | pass |
|  | positions after the run, largest difference (A) | -3.8255428 | -3.8255427 | 9.9e-8 | <= 1e-6 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000005 | 0.000000 | 5.2e-6 | <= 1e-3 | pass |
|  | total energy after the run (eV) | -848.6854678 | -848.6854687 | 9.6e-7 | <= 2.91e-6 | pass |
| eam-fe (250 atoms, 200 steps of 2 fs, about 600 K) | atomic masses the model uses by default (u) (worst of 1) | 55.8450 | 55.8450 | 0 | <= 1e-3 | pass |
|  | potential energy at the start (eV) | -1027.1734957 | -1027.1734959 | 2.8e-7 | <= 2.05e-3 | pass |
|  | kinetic energy at the start (eV) | 20.1494043 | 20.1494032 | 1.1e-6 | <= 4.03e-6 | pass |
|  | positions after the run, largest difference (A) | -4.2632572 | -4.2632605 | 3.3e-6 | <= 2e-5 | pass |
|  | velocities after the run, largest difference (A/ps) | 0.000092 | 0.000000 | 9.2e-5 | <= 1e-2 | pass |
|  | total energy after the run (eV) | -1007.0091360 | -1007.0091360 | 4.3e-8 | <= 2.04e-3 | pass |
| coverage | every published model has a trajectory | 10 models | all | none | exact | pass |

Note: Two correct integrators started from the same state drift apart only through rounding, which chaos amplifies slowly: after 100 to 200 steps the positions must still agree to a millionth of an angstrom. Ions and iron are held to 2e-5 A because their forces differ from LAMMPS by the stated amounts of table 1 (error-function polynomial; thinned iron table). Kinetic energies differ by 6 parts in 100 million throughout: the app takes its unit conversions from CODATA 2014 (through ASE), LAMMPS metal units carry a slightly older rounded constant.

### 7. Energy conservation with the thermostat off, every model

Reference: none: the total energy of an isolated system must stay put. Departure per atom in units of kT

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| lj-opls Ar (256 atoms, 1500 steps of 5 fs at 64 K) | largest departure from the starting energy | 1.425198e-4 | 0 | 1.4e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -5.858556e-6 | 0 | 5.9e-6 | <= 2e-3 | pass |
| lj-opls Ne+Ar+Kr+Xe (256 atoms, 1500 steps of 4 fs at 156 K) | largest departure from the starting energy | 8.116715e-5 | 0 | 8.1e-5 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 4.494397e-6 | 0 | 4.5e-6 | <= 2e-3 | pass |
| lj-opls Ar, shifted-force cutoff (256 atoms, 1000 steps of 5 fs at 67 K) | largest departure from the starting energy | 1.238360e-4 | 0 | 1.2e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -2.515772e-5 | 0 | 2.5e-5 | <= 2e-3 | pass |
| ions-opls NaCl, cutoff 9 A (512 atoms, 600 steps of 2 fs at 308 K) | largest departure from the starting energy | 3.924478e-4 | 0 | 3.9e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -1.336631e-5 | 0 | 1.3e-5 | <= 2e-3 | pass |
| ions-opls NaCl, default cutoff (1000 atoms, 200 steps of 2 fs at 286 K) | largest departure from the starting energy | 1.947903e-4 | 0 | 1.9e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 7.979381e-5 | 0 | 8.0e-5 | <= 2e-3 | pass |
| ions-opls Li Na K F Cl (512 atoms, 500 steps of 1 fs at 1816 K) | largest departure from the starting energy | 7.158670e-4 | 0 | 7.2e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 9.904622e-5 | 0 | 9.9e-5 | <= 2e-3 | pass |
| sw-si (216 atoms, 2000 steps of 1 fs at 901 K) | largest departure from the starting energy | 7.326407e-4 | 0 | 7.3e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -5.293193e-5 | 0 | 5.3e-5 | <= 2e-3 | pass |
| sw-mw water (216 atoms, 2000 steps of 5 fs at 239 K) | largest departure from the starting energy | 0.001862888647 | 0 | 1.9e-3 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -5.787606e-5 | 0 | 5.8e-5 | <= 2e-3 | pass |
| tersoff-sic diamond (512 atoms, 2000 steps of 0.5 fs at 1076 K) | largest departure from the starting energy | 0.00127986564 | 0 | 1.3e-3 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -1.286760e-5 | 0 | 1.3e-5 | <= 2e-3 | pass |
| tersoff-sic SiC (216 atoms, 4000 steps of 0.25 fs at 1011 K) | largest departure from the starting energy | 0.001004383864 | 0 | 1.0e-3 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -5.291882e-4 | 0 | 5.3e-4 | <= 2e-3 | pass |
| tersoff-sic graphene (96 atoms, 4000 steps of 0.25 fs at 667 K) | largest departure from the starting energy | 4.618415e-4 | 0 | 4.6e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 2.679785e-5 | 0 | 2.7e-5 | <= 2e-3 | pass |
| tersoff-si-1988 (216 atoms, 2000 steps of 1 fs at 756 K) | largest departure from the starting energy | 5.292346e-4 | 0 | 5.3e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -2.280983e-5 | 0 | 2.3e-5 | <= 2e-3 | pass |
| tersoff-ge (216 atoms, 2000 steps of 1 fs at 648 K) | largest departure from the starting energy | 2.676222e-4 | 0 | 2.7e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 2.161627e-5 | 0 | 2.2e-5 | <= 2e-3 | pass |
| eam-fbd Cu (256 atoms, 1500 steps of 2 fs at 636 K) | largest departure from the starting energy | 4.204207e-4 | 0 | 4.2e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 1.856930e-4 | 0 | 1.9e-4 | <= 2e-3 | pass |
| eam-fbd six-metal alloy (256 atoms, 1500 steps of 2 fs at 698 K) | largest departure from the starting energy | 1.485944e-4 | 0 | 1.5e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -6.018542e-5 | 0 | 6.0e-5 | <= 2e-3 | pass |
| eam-al (256 atoms, 1500 steps of 2 fs at 508 K) | largest departure from the starting energy | 7.230136e-4 | 0 | 7.2e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | -7.201023e-5 | 0 | 7.2e-5 | <= 2e-3 | pass |
| eam-fe (250 atoms, 1500 steps of 2 fs at 612 K) | largest departure from the starting energy | 3.419338e-4 | 0 | 3.4e-4 | <= 2e-3 | pass |
|  | drift: mean of the last tenth minus mean of the first tenth | 3.352678e-5 | 0 | 3.4e-5 | <= 2e-3 | pass |

Note: Limit 0.002 kT per atom for both the largest excursion and the drift. Time steps are the ones the page uses for each model.

### 8. Thermostat, units and atom reordering

Reference: none: target temperature; the same run in two unit systems; the same run with and without internal reordering

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Langevin thermostat, argon | mean temperature over 1,500 steps, target 40 K | 39.84 | 40.00 | 1.6e-1 | <= 2e0 | pass |
|  | after the target is changed to 15 K | 14.96 | 15.00 | 4.1e-2 | <= 1e0 | pass |
| atoms reordered in memory against not reordered | largest position difference after 60 steps (A), 7 neighbour-list rebuilds | 3.552714e-15 | 0 | 3.6e-15 | <= 1e-8 | pass |
|  | total energy (eV) | -55.72520479 | -55.72520479 | 6.4e-14 | <= 1e-8 | pass |
| copper run in atomic units (as the page calls it) against eV and angstrom | total energy after 50 steps (eV) | -895.7606693 | -895.7606693 | 2.3e-13 | <= 8.96e-7 | pass |
|  | elapsed time (fs) | 100.000000 | 100.000000 | 1.4e-14 | <= 1e-7 | pass |


## Gordon-Kim pair forces: independent re-evaluation, internal consistency, energy conservation

The model: R. G. Gordon and Y. S. Kim, J. Chem. Phys. 56, 3122 (1972). Two frozen atom densities are overlapped; the energy is the electrostatics of the overlapping clouds plus the change in kinetic, exchange and correlation energy of a uniform electron gas. Atomic units (hartree, bohr).

What is validated here is that gk.js evaluates this published model correctly from the densities the atom solver gives it. Whether the model describes a given pair of atoms is a different question: it has no covalent or metallic bonding and no dispersion beyond the electron-gas correlation, and the page says so.

### 1. Pair energies against an independent evaluation of the same model (hartree)

Reference: tools/validation-ref-gk.py: libxc energy densities (lda_k_tf, lda_x, lda_c_vwn) through pyscf 2.15.1; SciPy 1.18.1 splines; composite Gauss-Legendre quadrature on about 1.7 million points (gk.js: 1,320)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 10 atoms and ions | densities stored with the reference are the densities solver.js gives now (32-bit values, every grid point) | identical | identical | none | exact | pass |
| table grid | gk.js tabulates on the grid the reference used | 0.7 to 18 bohr, 56 points | 0.7 to 18 bohr, 56 points | none | exact | pass |
| He He | energy at the 56 table distances: worst, at R = 3.878 bohr | 8.799257e-4 | 8.784841e-4 | 1.4e-6 | <= 1.38e-5 | pass |
|  | well depth | -1.884671e-4 | -1.884429e-4 | 2.4e-8 | <= 6.88e-6 | pass |
|  | table distance of the minimum (bohr) | 4.911 | 4.911 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 4.760 | -1.773429e-4 | -1.766514e-4 | 6.9e-7 | <= 6.77e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | 1.276596e-4 | 1.406492e-4 | 1.3e-5 | <= 1.7e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 2.5e-23 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 3.5e-9 / 0 | - | - | - | info |
| Ne Ne | energy at the 56 table distances: worst, at R = 5.210 bohr | 2.172685e-4 | 2.156660e-4 | 1.6e-6 | <= 7.16e-6 | pass |
|  | well depth | -1.950029e-4 | -1.949371e-4 | 6.6e-8 | <= 6.95e-6 | pass |
|  | table distance of the minimum (bohr) | 6.220 | 6.220 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -1.804182e-4 | -1.795775e-4 | 8.4e-7 | <= 6.8e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | 0.004789054909 | 0.004899867079 | 1.1e-4 | <= 2.55e-4 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 1.2e-21 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 2.9e-8 / 0 | - | - | - | info |
| Ar Ar | energy at the 56 table distances: worst, at R = 6.220 bohr | -3.118720e-6 | -7.082936e-6 | 4.0e-6 | <= 5.07e-6 | pass |
|  | well depth | -6.059057e-4 | -6.064593e-4 | 5.5e-7 | <= 1.11e-5 | pass |
|  | table distance of the minimum (bohr) | 6.999 | 6.999 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -2.966073e-4 | -2.948881e-4 | 1.7e-6 | <= 7.95e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.0012271321 | 0.001282858127 | 5.6e-5 | <= 7.41e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 9.2e-22 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 7.1e-8 / 0 | - | - | - | info |
| Kr Kr | energy at the 56 table distances: worst, at R = 5.210 bohr | 0.01778192386 | 0.01772851817 | 5.3e-5 | <= 1.82e-4 | pass |
|  | well depth | -8.383922e-4 | -8.389434e-4 | 5.5e-7 | <= 1.34e-5 | pass |
|  | table distance of the minimum (bohr) | 7.425 | 7.425 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | 5.343024e-4 | 5.429176e-4 | 8.6e-6 | <= 1.04e-5 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.003749025428 | 0.003877751519 | 1.3e-4 | <= 2.04e-4 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 8.3e-21 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 4.7e-8 / 0 | - | - | - | info |
| Xe Xe | energy at the 56 table distances: worst, at R = 5.863 bohr | 0.009457356603 | 0.009508260121 | 5.1e-5 | <= 1e-4 | pass |
|  | well depth | -0.001442143088 | -0.001436978114 | 5.2e-6 | <= 1.94e-5 | pass |
|  | table distance of the minimum (bohr) | 7.876 | 7.876 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | 0.002173048887 | 0.002185237174 | 1.2e-5 | <= 2.69e-5 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 0.008199687278 | 0.008387882136 | 1.9e-4 | <= 4.29e-4 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 8.3e-21 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 3.9e-7 / 0 | - | - | - | info |
| He Ar | energy at the 56 table distances: worst, at R = 5.210 bohr | 2.700902e-4 | 2.679209e-4 | 2.2e-6 | <= 7.68e-6 | pass |
|  | well depth | -2.868793e-4 | -2.869523e-4 | 7.3e-8 | <= 7.87e-6 | pass |
|  | table distance of the minimum (bohr) | 6.220 | 6.220 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -2.720683e-4 | -2.712452e-4 | 8.2e-7 | <= 7.71e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | -1.223931e-4 | -1.142249e-4 | 8.2e-6 | <= 1.57e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 2.8e-22 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 1.1e-8 / 9.3e-9 | - | - | - | info |
| Ne Kr | energy at the 56 table distances: worst, at R = 5.210 bohr | 0.005162223694 | 0.005145371147 | 1.7e-5 | <= 5.65e-5 | pass |
|  | well depth | -2.965691e-4 | -2.968719e-4 | 3.0e-7 | <= 7.97e-6 | pass |
|  | table distance of the minimum (bohr) | 6.999 | 6.999 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 6.395 | -9.486375e-5 | -9.122934e-5 | 3.6e-6 | <= 5.91e-6 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 6.395 | 7.844565e-4 | 8.305134e-4 | 4.6e-5 | <= 5.15e-5 | pass |
|  | product of net charges | 0.00000000 | 0.00000000 | 3.8e-21 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 7.1e-8 / 6.6e-8 | - | - | - | info |
| Na+ Cl- | energy at the 56 table distances: worst, at R = 3.063 bohr | 0.01156270325 | 0.01139626128 | 1.7e-4 | <= 3.38e-3 | pass |
|  | deepest table energy (ion pair) | -0.1812221935 | -0.1812394663 | 1.7e-5 | <= 1.82e-3 | pass |
|  | table distance of the minimum (bohr) | 4.630 | 4.630 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 2.638 | 0.2832281652 | 0.2830425079 | 1.9e-4 | <= 6.63e-3 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | -0.006288232135 | -0.006006453619 | 2.8e-4 | <= 2.52e-3 | pass |
|  | product of net charges | -1.00000003 | -1.00000003 | 1.8e-15 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 5.9e-8 / 3.3e-7 | - | - | - | info |
| Li+ F- | energy at the 56 table distances: worst, at R = 1.600 bohr | 0.3691235247 | 0.3689199438 | 2.0e-4 | <= 9.95e-3 | pass |
|  | deepest table energy (ion pair) | -0.2571380105 | -0.2571557988 | 1.8e-5 | <= 2.58e-3 | pass |
|  | table distance of the minimum (bohr) | 3.063 | 3.063 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 1.462 | 0.6545572576 | 0.654354423 | 2.0e-4 | <= 1.34e-2 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 2.638 | 0.08586327526 | 0.0866614497 | 8.0e-4 | <= 1.15e-2 | pass |
|  | product of net charges | -1.00000002 | -1.00000002 | 4.4e-16 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 2.1e-8 / 1.2e-7 | - | - | - | info |
| K+ Cl- | energy at the 56 table distances: worst, at R = 3.249 bohr | 0.03068764108 | 0.0305041049 | 1.8e-4 | <= 3.39e-3 | pass |
|  | deepest table energy (ion pair) | -0.1737562066 | -0.1737742877 | 1.8e-5 | <= 1.74e-3 | pass |
|  | table distance of the minimum (bohr) | 4.911 | 4.911 | none | exact | pass |
|  | energy between table points (interpolated): worst, at R = 3.543 | -0.06269541946 | -0.06280518949 | 1.1e-4 | <= 3.46e-3 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 4.760 | 0.009144505091 | 0.009516869601 | 3.7e-4 | <= 2.69e-3 | pass |
|  | product of net charges | -0.99999996 | -0.99999996 | 5.3e-14 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 2.3e-7 / 3.6e-7 | - | - | - | info |
| Na+ Na+ | energy at the 56 table distances: worst, at R = 1.697 bohr | 2.191582192 | 2.190648951 | 9.3e-4 | <= 2.78e-2 | pass |
|  | energy between table points (interpolated): worst, at R = 1.963 | 1.296580291 | 1.296111903 | 4.7e-4 | <= 1.81e-2 | pass |
|  | force between table points against the slope of the reference energy: worst, at R = 2.638 | 0.4893269246 | 0.491788531 | 2.5e-3 | <= 3.18e-2 | pass |
|  | product of net charges | 1.00000001 | 1.00000001 | 4.6e-14 | <= 1e-6 | pass |
|  | uncertainty of the reference itself (Ha): largest change when its quadrature is doubled / when A and B are exchanged | 8.6e-8 / 0 | - | - | - | info |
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

Note: Limits: 5e-6 Ha + 1% for energies and 1e-5 Ha/bohr + 5% for forces, where for two ions the size of the energy includes their Coulomb energy q1 q2 / R. gk.js is deliberately light (1,320 quadrature points, linear interpolation of the density, 56 table points whose slopes come from neighbouring points), so it is held to one per cent, not to rounding error. The differences shown are the real size of those approximations for neutral pairs: about half a per cent.

Note: The reference uncertainty in the last row of each pair is taken for distances of 2 bohr and more; closer in, the energies are tens of hartree and its quadrature is good to about 1e-8 of them.

### 2. Internal consistency of the pair tables

Reference: none needed: properties any pair energy must have

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Ar Ar | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 6.583 | 7.807571e-4 | 7.807571e-4 | 1.3e-11 | <= 1.78e-9 | pass |
|  | largest relative jump of the energy / of the force across a table point | 8.855000e-9 | 0 | 8.9e-9 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 0.700 | 65.18159297 | 65.18159297 | 0 | <= 6.52e-1 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | 1.041792e-16 | 1.041792e-16 | 4.4e-24 | <= 5e-6 | pass |
|  | step of the force at the same place | 6.405654e-16 | 5.787732e-18 | 6.3e-16 | <= 1e-5 | pass |
| Ne Kr | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 6.583 | 5.051287e-4 | 5.051287e-4 | 9.3e-12 | <= 1.51e-9 | pass |
|  | largest relative jump of the energy / of the force across a table point | 1.921248e-10 | 0 | 1.9e-10 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 6.220 | 9.531465e-5 | 9.713562e-5 | 1.8e-6 | <= 5.95e-6 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | 1.063974e-16 | 1.063974e-16 | 1.5e-24 | <= 5e-6 | pass |
|  | step of the force at the same place | 2.042970e-16 | 5.910965e-18 | 2.0e-16 | <= 1e-5 | pass |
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
| Li+ F- | force against minus the slope of the interpolated energy, 400 distances: worst, at R = 3.047 | 4.289803e-4 | 4.289804e-4 | 1.3e-10 | <= 1.43e-9 | pass |
|  | largest relative jump of the energy / of the force across a table point | 4.451340e-9 | 0 | 4.5e-9 | <= 1e-8 | pass |
|  | E(A,B) against E(B,A): worst, at R = 1.800 | 0.09889906753 | 0.09904049237 | 1.4e-4 | <= 6.55e-3 | pass |
|  | step of the energy where the table hands over to q1 q2 / R at 18 bohr | -0.05555555665 | -0.05555555653 | 1.1e-10 | <= 5.61e-4 | pass |
|  | step of the force at the same place | -0.003086419817 | -0.003086419804 | 1.2e-11 | <= 1.64e-4 | pass |
| Ar Ar below the table (R < 0.7 bohr = 0.37 A) | the energy is held at its first table value while the force stays on: energy at 0.5 and 0.6 bohr; force there | 65.182, 65.182; 229.8 | - | - | - | info |

Note: Last row: closer than 0.37 A the force is no longer the slope of the energy. Reaching that distance costs 65 hartree for two argon atoms (about 1.8 keV), so no run on the page gets there; it is recorded as a limit, not as a failure.

Note: The force is the exact derivative of one cubic per table interval, so the first row tests arithmetic only (limit 1e-6 relative). The hand-over rows test that the table meets the point-charge energy q1 q2 / R at 18 bohr, where the page switches to it, within the same 1% and 5% as table 1. A step in the energy there feeds or drains energy every time a pair crosses 18 bohr.

### 3. Energy conservation with Gordon-Kim tables from the real atoms, thermostat off

Reference: none: the total energy must stay put. Departure per atom in units of kT. Run by md.js, the engine the page uses for large scenes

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

Note: Same limit as for the published force fields: 0.002 kT per atom. Up to 6,000 atoms the page integrates these forces on its own thread with its own copy of the loop; that copy is compared with md.js inside the built page by tests/forcefield-browser.js (area "page").

Note: The estimated reactive bond model that the page can add on top of these forces is not validated here: it is the page's own estimate, labelled as such in the page, and it keeps energy only approximately (tests/forcefield-md.js, area "scripts", holds it to 0.5 kT per atom).


## Files: parsers and writers against reference readers, round trips

### 1. Readers against reference readers (positions in angstrom)

Reference: the reader named in each row; versions: ase 3.30.0, gemmi 0.7.5, rdkit 2026.09.3, pyscf 2.15.1

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| xyz H2O (ASE G2 set) | largest position error; 3 atoms | 3.2e-6 A | ASE 3.30.0 | 3.2e-6 | <= 2e-4 | pass |
| xyz C6H6 (ASE G2 set) | largest position error; 12 atoms | 4.0e-6 A | ASE 3.30.0 | 4.0e-6 | <= 2e-4 | pass |
| xyz CH3CH2OH (ASE G2 set) | largest position error; 9 atoms | 5.8e-6 A | ASE 3.30.0 | 5.8e-6 | <= 2e-4 | pass |
| xyz SiH4 (ASE G2 set) | largest position error; 5 atoms | 8.7e-6 A | ASE 3.30.0 | 8.7e-6 | <= 2e-4 | pass |
| xyz LiF (ASE G2 set) | largest position error; 2 atoms | 5.0e-6 A | ASE 3.30.0 | 5.0e-6 | <= 2e-4 | pass |
| xyz CRLF line ends and tabs | largest position error; 3 atoms | 3.2e-6 A | ASE 3.30.0 (intact file) | 3.2e-6 | <= 2e-4 | pass |
| xyz atomic numbers instead of symbols | largest position error; 12 atoms | 4.0e-6 A | ASE 3.30.0 (intact file) | 4.0e-6 | <= 2e-4 | pass |
| xyz upper-case labels, Fortran D exponents, extra columns | largest position error; 12 atoms | 4.0e-6 A | ASE 3.30.0 (intact file) | 4.0e-6 | <= 2e-4 | pass |
| xyz no count line, comma separated | largest position error; 3 atoms, warned | 3.2e-6 A | ASE 3.30.0 (intact file) | 3.2e-6 | <= 2e-4 | pass |
| xyz cut short (12 promised, 7 present) | largest position error; 7 atoms, warned | 4.0e-6 A | ASE 3.30.0 (intact file, first 7 atoms) | 4.0e-6 | <= 2e-4 | pass |
| xyz blank lines and a dummy atom | largest position error; 3 atoms, warned | 3.2e-6 A | ASE 3.30.0 (intact file) | 3.2e-6 | <= 2e-4 | pass |
| xyz trajectory frame 1 of 4 | largest position error; 9 atoms | 5.8e-6 A | ASE 3.30.0 | 5.8e-6 | <= 2e-4 | pass |
| xyz trajectory frame 4 of 4 | largest position error; 9 atoms | 6.1e-6 A | ASE 3.30.0 | 6.1e-6 | <= 2e-4 | pass |
| extxyz fcc Cu supercell with Lattice | largest position error; 16 atoms, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 2e-4 | pass |
| extxyz triclinic, columns reordered, charges | largest position error; 4 atoms, charges, cell | 5.8e-6 A | ASE 3.30.0 | 5.8e-6 | <= 2e-4 | pass |
| mol V2000 aspirin | largest position error; 21 atoms, charges, 21 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 aspirin | largest position error; 21 atoms, charges, 21 bonds | 5.9e-5 A | RDKit 2026.09.3 | 5.9e-5 | <= 2e-4 | pass |
| mol V2000 caffeine | largest position error; 24 atoms, charges, 25 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 caffeine | largest position error; 24 atoms, charges, 25 bonds | 7.0e-5 A | RDKit 2026.09.3 | 7.0e-5 | <= 2e-4 | pass |
| mol V2000 glycine_zwitterion | largest position error; 10 atoms, charges, 9 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 glycine_zwitterion | largest position error; 10 atoms, charges, 9 bonds | 6.8e-5 A | RDKit 2026.09.3 | 6.8e-5 | <= 2e-4 | pass |
| mol V2000 acetonitrile | largest position error; 6 atoms, charges, 5 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 acetonitrile | largest position error; 6 atoms, charges, 5 bonds | 6.5e-5 A | RDKit 2026.09.3 | 6.5e-5 | <= 2e-4 | pass |
| mol V2000 sulfate | largest position error; 5 atoms, charges, 4 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 sulfate | largest position error; 5 atoms, charges, 4 bonds | 7.3e-5 A | RDKit 2026.09.3 | 7.3e-5 | <= 2e-4 | pass |
| mol V2000 heavy_water | largest position error; 3 atoms, charges, 2 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol V3000 heavy_water | largest position error; 3 atoms, charges, 2 bonds | 5.0e-5 A | RDKit 2026.09.3 | 5.0e-5 | <= 2e-4 | pass |
| bonds guessed by distance: aspirin | largest position error; 21 atoms, charges, 21 bonds | 0.0e+0 A | RDKit 2026.09.3 (connectivity) | 0 | <= 2e-4 | pass |
| bonds guessed by distance: caffeine | largest position error; 24 atoms, charges, 25 bonds | 0.0e+0 A | RDKit 2026.09.3 (connectivity) | 0 | <= 2e-4 | pass |
| bonds guessed by distance: glycine_zwitterion | largest position error; 10 atoms, charges, 9 bonds | 0.0e+0 A | RDKit 2026.09.3 (connectivity) | 0 | <= 2e-4 | pass |
| bonds guessed by distance: acetonitrile | largest position error; 6 atoms, charges, 5 bonds | 0.0e+0 A | RDKit 2026.09.3 (connectivity) | 0 | <= 2e-4 | pass |
| sdf V2000 record 1 of 3 | largest position error; 21 atoms, charges, 21 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| sdf V2000 record 3 of 3 | largest position error; 5 atoms, charges, 4 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| sdf V3000 record 1 of 3 | largest position error; 21 atoms, charges, 21 bonds | 5.9e-5 A | RDKit 2026.09.3 | 5.9e-5 | <= 2e-4 | pass |
| sdf V3000 record 3 of 3 | largest position error; 5 atoms, charges, 4 bonds | 7.3e-5 A | RDKit 2026.09.3 | 7.3e-5 | <= 2e-4 | pass |
| mol V3000 with 1022 atoms | largest position error; 1022 atoms, charges, 1021 bonds | 0.0e+0 A | RDKit 2026.09.3 | 0 | <= 2e-4 | pass |
| mol without M END, CRLF | largest position error; 21 atoms, charges, 21 bonds, warned | 0.0e+0 A | RDKit 2026.09.3 (intact file) | 0 | <= 2e-4 | pass |
| mol cut off inside the bond table | largest position error; 21 atoms, charges, 5 bonds, warned | 0.0e+0 A | RDKit 2026.09.3 (intact file, first 5 bonds) | 0 | <= 2e-4 | pass |
| mol with free-format (not column-aligned) tables | largest position error; 21 atoms, charges, 21 bonds | 0.0e+0 A | RDKit 2026.09.3 (intact file) | 0 | <= 2e-4 | pass |
| mol with an R-group placeholder atom | largest position error; 5 atoms, charges, 1 bonds, warned | 0.0e+0 A | RDKit 2026.09.3 (intact file, minus the placeholder) | 0 | <= 2e-4 | pass |
| pdb peptide: model 1, altlocs, ligands, ions, cell | largest position error; 140 atoms, charges, name, res, chain, resSeq, hetero, cell | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| pdb peptide: same file read by Biopython | largest position error; 140 atoms | 0.0e+0 A | Biopython 1.88 | 0 | <= 2e-3 | pass |
| pdb peptide: model 2 | largest position error; 140 atoms, name, res, chain, resSeq | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| pdb peptide: biological assembly from REMARK 350 | largest position error; 266 atoms | 7.3e-15 A | gemmi 0.7.5 (make_assembly) | 7.3e-15 | <= 2e-3 | pass |
| pdb without element columns (elements from atom names) | largest position error; 140 atoms, warned | 0.0e+0 A | gemmi 0.7.5 (intact file) | 0 | <= 2e-3 | pass |
| pdb with columns not aligned (space separated) | largest position error; 140 atoms, resSeq, chain, warned | 0.0e+0 A | gemmi 0.7.5 (intact file) | 0 | <= 2e-3 | pass |
| pdb with CRLF, unknown records, no END | largest position error; 140 atoms | 0.0e+0 A | gemmi 0.7.5 (intact file) | 0 | <= 2e-3 | pass |
| pdb small molecule with CONECT bonds | largest position error; 21 atoms, 21 bonds | 0.0e+0 A | RDKit 2026.09.3 (CONECT only) | 0 | <= 2e-3 | pass |
| mmcif written by gemmi: model 1, altlocs, quoted names | largest position error; 140 atoms, charges, name, res, chain, resSeq, hetero, cell | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| mmcif written by gemmi: read by Biopython | largest position error; 140 atoms | 0.0e+0 A | Biopython 1.88 | 0 | <= 2e-3 | pass |
| mmcif written by gemmi: model 2 | largest position error; 140 atoms, charges | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| mmcif biological assembly (pdbx_struct_assembly_gen) | largest position error; 266 atoms | 7.3e-15 A | gemmi 0.7.5 (make_assembly) | 7.3e-15 | <= 2e-3 | pass |
| mmcif written by Biopython, read by gemmi | largest position error; 140 atoms | 0.0e+0 A | gemmi 0.7.5 | 0 | <= 2e-3 | pass |
| mmcif with multi-line text, comments, CRLF | largest position error; 140 atoms | 0.0e+0 A | gemmi 0.7.5 (intact file) | 0 | <= 2e-3 | pass |
| cif halite (F m -3 m, 192 operators) -> 8 atoms | largest position error; 8 atoms, cell | 0.0e+0 A | ASE 3.30.0 and gemmi 0.7.5 | 0 | <= 5e-3 | pass |
| cif rutile (P 42/m n m, 16 operators) -> 6 atoms | largest position error; 6 atoms, cell | 2.5e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 2.5e-6 | <= 5e-3 | pass |
| cif quartz (P 32 2 1, 6 operators) -> 9 atoms | largest position error; 9 atoms, cell | 6.7e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 6.7e-6 | <= 5e-3 | pass |
| cif calcite (R -3 c, 36 operators) -> 30 atoms | largest position error; 30 atoms, cell | 4.9e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 4.9e-6 | <= 5e-3 | pass |
| cif diamond (F d -3 m, 192 operators) -> 8 atoms | largest position error; 8 atoms, cell | 0.0e+0 A | ASE 3.30.0 and gemmi 0.7.5 | 0 | <= 5e-3 | pass |
| cif wurtzite (P 63 m c, 12 operators) -> 4 atoms | largest position error; 4 atoms, cell | 2.0e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 2.0e-6 | <= 5e-3 | pass |
| cif monoclinic (P 1 21/c 1, 4 operators) -> 16 atoms | largest position error; 16 atoms, cell | 6.9e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 6.9e-6 | <= 5e-3 | pass |
| cif triclinic (P -1, 2 operators) -> 5 atoms | largest position error; 5 atoms, cell | 7.2e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 7.2e-6 | <= 5e-3 | pass |
| cif perovskite (P m -3 m, 48 operators) -> 5 atoms | largest position error; 5 atoms, cell | 0.0e+0 A | ASE 3.30.0 and gemmi 0.7.5 | 0 | <= 5e-3 | pass |
| cif corundum (R -3 c, 36 operators) -> 30 atoms | largest position error; 30 atoms, cell | 6.4e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 6.4e-6 | <= 5e-3 | pass |
| cif ice_Ih_like (P 63/m m c, 24 operators) -> 4 atoms | largest position error; 4 atoms, cell | 8.1e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 8.1e-6 | <= 5e-3 | pass |
| cif spinel (F d -3 m, 192 operators) -> 56 atoms | largest position error; 56 atoms, cell | 6.9e-6 A | ASE 3.30.0 and gemmi 0.7.5 | 6.9e-6 | <= 5e-3 | pass |
| cif quartz repeated 2 x 3 x 1 | largest position error; 54 atoms, cell | 6.7e-6 A | ASE 3.30.0 | 6.7e-6 | <= 5e-3 | pass |
| cif written by ASE: ase_Fe_bcc | largest position error; 2 atoms, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 2e-3 | pass |
| cif written by ASE: ase_Si | largest position error; 8 atoms, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 2e-3 | pass |
| cif written by ASE: ase_ZnO | largest position error; 4 atoms, cell | 3.7e-6 A | ASE 3.30.0 | 3.7e-6 | <= 2e-3 | pass |
| cif written by ASE: ase_Mg_hcp | largest position error; 2 atoms, cell | 4.4e-6 A | ASE 3.30.0 | 4.4e-6 | <= 2e-3 | pass |
| cif naming a space group but listing no operators | largest position error; 2 atoms, warned | 0.0e+0 A | the two listed sites (no reference expands without operators) | 0 | <= 2e-4 | pass |
| cif with a mixed-occupancy site and an unlocated hydrogen | largest position error; 1 atoms, warned | 0.0e+0 A | by construction: the 0.7-occupancy species | 0 | <= 2e-4 | pass |
| cif cut off inside the last table row | largest position error; 2 atoms, warned | 0.0e+0 A | ASE 3.30.0 (intact file, Ti sites only) | 0 | <= 5e-3 | pass |
| lammps data, atom style atomic | largest position error; 8 atoms, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, atom style charge | largest position error; 8 atoms, charges, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, atom style full | largest position error; 8 atoms, charges, cell | 0.0e+0 A | ASE 3.30.0 | 0 | <= 1e-3 | pass |
| lammps data, triclinic box with tilt factors | largest position error; 4 atoms, charges, cell | 5.8e-6 A | ASE 3.30.0 | 5.8e-6 | <= 1e-3 | pass |
| lammps data without masses (elements unknown) | refused: "The file does not say which chemical element atom type(s) 1,..." | as expected | no reference: must refuse with a plain message | none | exact | pass |
| lammps data without masses, elements supplied | largest position error; 8 atoms | 0.0e+0 A | ASE 3.30.0 (intact file) | 0 | <= 1e-3 | pass |
| cube written by ASE | 7x6x5 grid, worst value error 9.2e-10, atoms 4.7e-6 A | as expected | ASE 3.30.0 | none | exact | pass |

### 2. Format detection

Reference: stated in each row

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| format from content alone, 66 files | all recognised | as expected | fixture formats | none | exact | pass |
| format from content and name, 66 files | all recognised | as expected | fixture formats | none | exact | pass |
| unrelated text is refused | unknown -> plain error | as expected | - | none | exact | pass |

### 3. Round trips: write with io.js, read back with io.js

Reference: stated in each row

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

### 4. Density and orbital grids, cube and Molden files from the molecule solver

Reference: stated in each row

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| electron density on a grid integrates to the electron count (LiH) | 3.99978 electrons on a 191x161x161 grid (the rest lies outside the 8 bohr margin) | as expected | exact: 4 electrons | none | exact | pass |
| sampled orbitals are orthonormal (HOMO, LUMO of H2O) | <h\|h>=1.0000 <l\|l>=1.0003 <h\|l>=3.8e-19 | as expected | exact: 1, 1, 0 | none | exact | pass |
| basis functions match mol.js evalBasis at 200 points | worst difference 2.4e-20 | as expected | mol.js | none | exact | pass |
| Molden file has every section | 7 orbitals, 2448 characters | as expected | format | none | exact | pass |

### 5. Damaged and foreign input

Reference: stated in each row

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 1945 damaged or foreign inputs: cut, shuffled, garbled, empty | no exception; each returns atoms or a plain error | as expected | must return a record, never throw | none | exact | pass |

### 6. Embedded element tables

Reference: ASE 3.30.0 and PySCF 2.15.1 data tables

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 118 element symbols | identical | as expected | ASE 3.30.0 | none | exact | pass |
| atomic weights (IUPAC 2013 via ASE) | identical to 4 decimals | as expected | ASE 3.30.0 | none | exact | pass |
| covalent radii (Cordero 2008 via ASE), Z 1-96 | identical | as expected | ASE 3.30.0 | none | exact | pass |
| bohr radius | 0.52917721092 A | as expected | PySCF 2.15.1 | none | exact | pass |

### 7. What the importer says about a structure

Reference: stated in each row

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| aspirin: formula, hydrogens, too big for the solver | C9 H8 O4; Shown as separate atoms in the sandbox, because it has 21 atoms and the molecule solver takes at most 14. | as expected | by hand: C9H8O4, 21 atoms | none | exact | pass |
| water and LiF fit the molecule solver; SiH4 does not (Si) | it contains Si, beyond the solver's elements (up to Ne) | as expected | solver limits H-Ne, 14 atoms | none | exact | pass |
| peptide file is recognised as biological | The file describes a biological molecule (9 residues in 2 chains, with 5 ligand or ion atoms and 2 water molecules), shown as a measured structure. | as expected | 8 residues + ligands | none | exact | pass |
| quartz is recognised as a crystal | O6 Si3; The file gives a repeating unit cell, so it is shown as a crystal. | as expected | has a unit cell | none | exact | pass |
| OH radical: odd electron count is reported | it has an odd number of electrons (9) and the solver handles paired electrons only | as expected | 9 electrons | none | exact | pass |
| operator text parsed (4 forms) | x-y,x,z+1/3 etc.; bad text refused | as expected | by hand | none | exact | pass |

### 8. Edge cases

Reference: stated in each row

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| asking for model 8 of 2 gives a plain error | The file holds 2 model(s); number 8 was asked for. | as expected | - | none | exact | pass |
| alternative positions: first (default), all, or a named one | 140 / 153 / 140 atoms | as expected | 13 atoms of residue 3 listed twice | none | exact | pass |
| parseAll returns every model | 2 models | as expected | 2 models | none | exact | pass |
| V3000 continuation line (ending in "-") | charge read from the continued line | as expected | by hand | none | exact | pass |
| CIF with fractions written as 1/3 and angles left out (taken as 90) | x = 1.3333 A | as expected | by hand | none | exact | pass |
| CIF with expand:false keeps only the listed sites | 2 atoms | as expected | 2 sites | none | exact | pass |
| PDB export says P 1 for an expanded crystal, keeps the group for a deposited entry | expanded: P 1; peptide: P 1 21 1 | as expected | CRYST1 record | none | exact | pass |
| CIF export of a molecule is refused unless a box is asked for | refused; with vacuum: boxed and labelled as not a measured cell | as expected | - | none | exact | pass |
| file name alone decides when the content is empty | 7 extensions | as expected | - | none | exact | pass |

### 9. Files written by io.js, read back by reference programs

Reference: tools/io-check-writers.py: ase 3.30.0, gemmi 0.7.5, biopython 1.88, rdkit 2026.9.3, pyscf 2.15.1; verdicts recorded when the reference file was made

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 22 sample files: every kind of export | io.js writes today exactly the bytes the reference programs read (SHA-256 of each file) | identical | identical | 0 | 0 files differ | pass |
| XYZ (aspirin) | 21 atoms, worst 0.0e+00 A | as expected | ASE | none | exact | pass |
| extended XYZ (triclinic cell, charges) | cell worst 3.1e-09 A, charges kept, periodic | as expected | ASE | none | exact | pass |
| PDB (peptide: names, residues, chains, HETATM, charges, cell) | 140 atoms, every field equal | as expected | gemmi | none | exact | pass |
| PDB (peptide) | 140 atoms, elements equal | as expected | Biopython | none | exact | pass |
| PDB (built-in haemoglobin, 4,558 atoms without names) | 4558, 4558 and 4558 atoms read | as expected | Biopython, ASE, gemmi | none | exact | pass |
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
| Molden (N2 cc-pVTZ, Cartesian d and f, odd normalisation in) | orbitals orthonormal to 8e-10; energy rebuilt from the file -108.98364765 vs -108.98364765 Ha (diff 5e-12) | as expected | PySCF molden.load | none | exact | pass |
| CSV (commas, quotes and line breaks inside cells) | 4 rows read back exactly | as expected | Python csv | none | exact | pass |
| CSV with provenance comment lines | 2 comment lines, then the same table | as expected | Python csv | none | exact | pass |
| scene record | valid JSON, provenance block present, 140 atoms | as expected | Python json | none | exact | pass |

Note: The first row ties the recorded verdicts to today's code: if io.js wrote a single different byte the row fails and the reference must be regenerated with Python (python3 tools/validation-references.py io-writers). The Molden and cube files made from PySCF calculations with d and f functions cannot be rewritten without Python and are covered by the recorded verdicts only.


## Engine scripts from development, run whole (behaviour checks; second writing of the comparisons)

### Scripts run to the end and report no failure

Reference: the exit code and closing line of each script

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| node tests/forcefield-md.js | md.js: energy conservation, thermostat, walls, flat mode, held atom, pens, speed cap, worker protocol | all passed (70 checks) (exit 0, 35 s) | exit 0 | none | exact | pass |
| node tests/forcefield-accuracy.js | ff.js against LAMMPS | all passed (209 checks) (exit 0, 48 s) | exit 0 | none | exact | pass |
| node tests/io-test.js | io.js against reference readers | 126 of 126 checks pass   (reference versions:  (exit 0, 4 s) | exit 0 | none | exact | pass |
| node tests/molchem-accuracy.js --quick | mol.js energies against PySCF (cases up to 40 basis functions) | ALL PASSED (exit 0, 80 s) | exit 0 | none | exact | pass |
| node tests/atomphys-accuracy.js --quick | solver.js treatments against PySCF, GPAW, SciPy (without the sweep over all elements) | all 22 checks passed (exit 0, 39 s) | exit 0 | none | exact | pass |
| node tests/molopt-accuracy.js | mol.js optimisation and vibrations against PySCF | ALL PASSED (exit 0, 158 s) | exit 0 | none | exact | pass |


## Page level: the built page in a browser (rendering, controls, downloads)

### 0. Prerequisites

Reference: -

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| Playwright | the playwright package with Chromium can be loaded | found | found | none | exact | pass |
| index.html | the page has been built (python3 build.py) | found | found | none | exact | pass |
| index.html | not older than its sources | up to date | up to date | none | exact | pass |

### 1. Sampled atom clouds against exact values (the page's own sampler, 300,000 points; bohr)

Reference: closed formulas for hydrogen orbitals; for iron, the mean radius of the solved orbitals

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| H 1s | <r> | 1.501 | 1.500 | 1.0e-3 | <= 1e-2 | pass |
|  | <r^2> | 3.003 | 3.000 | 3.0e-3 | <= 4e-2 | pass |
|  | share of points inside 1 bohr (%), exact 1 - 5/e^2 | 32.35 | 32.33 | 1.8e-2 | <= 3e-1 | pass |
| H 2p m=0 | <r> | 4.999 | 5.000 | 1.0e-3 | <= 2e-2 | pass |
|  | <cos^2 of the polar angle> | 0.5999 | 0.6000 | 1.0e-4 | <= 3e-3 | pass |
| H 2p m=1 | <r> | 5.004 | 5.000 | 4.0e-3 | <= 2e-2 | pass |
|  | <cos^2 of the polar angle> | 0.2008 | 0.2000 | 8.0e-4 | <= 3e-3 | pass |
| H 3d m=2 | <r> | 10.515 | 10.500 | 1.5e-2 | <= 4e-2 | pass |
|  | <cos^2 of the polar angle> | 0.1429 | 0.1429 | 4.3e-5 | <= 3e-3 | pass |
| Fe, all 26 electrons | <r> | 0.8485 | 0.8492 | 7.0e-4 | <= 4e-3 | pass |

Note: Tolerances are three to five standard errors of a 300,000-point sample.

### 2. Pair dynamics in the page (argon box)

Reference: the thermostat target; conservation of energy

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| 40 argon atoms, thermostat at 300 K | mean temperature over 12 readings (K) | 303 | 300 | 3.0e+0 | <= 4.5e1 | pass |
| thermostat off | change of the total energy over 20725 fs (eV); kinetic energy 23.1 eV | 13.491 | 13.474 | 1.7e-2 | <= 2.31e-1 | pass |

Note: 40 atoms: single temperature readings scatter by about 13%, so the mean of 12 is held to 15%. Energy change is held to 1% of the kinetic energy.

### 3. Is what is drawn where the simulation says it is? (screen pixels)

Reference: positions projected by the page's own camera, compared with the centroids of what WebGL actually drew (framebuffer read back)

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| running argon box, nuclei, reading 1 | median error (100 atoms, 99 separate dots) | 0.72 | 0.00 | 7.2e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.74 | 0.00 | 7.4e-1 | <= 1.5e0 | pass |
| running argon box, nuclei, reading 2 | median error (100 atoms, 100 separate dots) | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.74 | 0.00 | 7.4e-1 | <= 1.5e0 | pass |
| running argon box, nuclei, reading 3 | median error (100 atoms, 100 separate dots) | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.75 | 0.00 | 7.5e-1 | <= 1.5e0 | pass |
| running argon box, cloud centres, reading 1 | median distance from cloud centre to its nucleus (cloud radius about 22 px) | 0.65 | 0.00 | 6.5e-1 | <= 2e0 | pass |
| running argon box, cloud centres, reading 2 | median distance from cloud centre to its nucleus (cloud radius about 22 px) | 0.69 | 0.00 | 6.9e-1 | <= 2e0 | pass |
| running copper crystal | nuclei, median error | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | 90th percentile | 0.74 | 0.00 | 7.4e-1 | <= 1.5e0 | pass |
| water, still | nuclei, worst error | 0.73 | 0.00 | 7.3e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 3.53 | 0.00 | 3.5e+0 | <= 6e0 | pass |
|  | brightness not clipped | 730 of 765 | below 765 | none | exact | pass |
| water, running, reading 1 | nuclei, worst error | 0.71 | 0.00 | 7.1e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 0.94 | 0.00 | 9.4e-1 | <= 6e0 | pass |
|  | brightness not clipped | 730 of 765 | below 765 | none | exact | pass |
| water, running, reading 2 | nuclei, worst error | 0.72 | 0.00 | 7.2e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 0.96 | 0.00 | 9.6e-1 | <= 6e0 | pass |
|  | brightness not clipped | 730 of 765 | below 765 | none | exact | pass |
| water, running, reading 3 | nuclei, worst error | 0.75 | 0.00 | 7.5e-1 | <= 1e0 | pass |
|  | drawn cloud centre against the mean of its points | 1.00 | 0.00 | 1.0e+0 | <= 6e0 | pass |
|  | brightness not clipped | 730 of 765 | below 765 | none | exact | pass |
| water, running | oxygen nucleus to the brightest part of its cloud, worst of 6 readings | 1.0 | 0.0 | 1.0e+0 | <= 4e0 | pass |
| console | errors and WebGL warnings during the script | none | none | none | exact | pass |

Note: A dot drawn at a pixel centre for a position anywhere inside that pixel gives up to 0.71 px by itself. Cloud centres are brightness-weighted centroids of what was drawn, compared with the plain mean of the sampled points. Brightness is not proportional to density where points pile up, so the two differ by a few pixels for a cloud tens of pixels across; they are held to 6 px.

Note: Rendered by SwiftShader (software WebGL) when no GPU is present. WebGPU is not used by the page.

### 4. Feature scripts: every control drives its engine and shows its numbers

Reference: each script compares the page with the engines in Node and with the reference files; exit code and closing lines

| case | quantity | value | reference | difference | tolerance | result |
|---|---|---|---|---|---|---|
| node tests/page-io.js | Import and Export through the page's controls; downloaded files read back | 60 of 60 checks pass (exit 0, 90 s) | exit 0 | none | exact | pass |
| node tests/page-quantum.js | Method controls: atom treatments, molecule methods and basis sets, optimisation, vibrations | 56 of 56 checks pass (exit 0, 76 s) | exit 0 | none | exact | pass |
| node tests/page-sandbox.js | Forces from: published force fields, the worker engine, large scenes | 69 of 69 checks pass (exit 0, 73 s) | exit 0 | none | exact | pass |
| node tests/forcefield-browser.js | md.js in the page: same numbers as Node and as the page's own loop; worker stays responsive | all passed (exit 0, 26 s) | exit 0 | none | exact | pass |
| node tests/molchem-browser.js | the general molecule engine in a Web Worker as the page builds it | ALL PASSED (exit 0, 3 s) | exit 0 | none | exact | pass |
| node tests/molopt-browser.js | optimisation and vibration jobs in a Web Worker | ALL PASSED (exit 0, 5 s) | exit 0 | none | exact | pass |
| node tests/page-classroom.js | Classroom: every lesson loads its scene and steps through its instructions | checks passed: 124 failed: 0 (exit 0, 24 s) | exit 0 | none | exact | pass |
| node tests/page-fixes.js | defects found in the final review: nothing loaded from the network, interrupted calculations, damaged files, lessons and their documents, neutral salt blocks, PDB atom names, the laptop layout | 64 of 64 checks pass (exit 0, 127 s) | exit 0 | none | exact | pass |

Note: These scripts run the browser on a software renderer here, and a check that waits for a frame can miss it. A script that fails is therefore run a second time; a row that passed only on the second attempt says so and shows the line that failed first. In this run no script needed it.

