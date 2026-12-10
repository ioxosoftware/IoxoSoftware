# Lesson 5 · Shape and polarity

**Ages** 14 to 19 · **Time** 45 minutes · **Mode** Molecule · **In the page** Tours › Classroom › 5 · Shape and polarity · **Worksheet** [print/05-molecular-shape-and-polarity.html](print/05-molecular-shape-and-polarity.html)

Starting scene: a water molecule, coloured by element.

## Learning objectives

Students will be able to:

1. Name the shapes of simple molecules (linear, bent, trigonal planar, pyramidal, tetrahedral) and give their bond angles.
2. Explain shapes by repulsion between electron pairs around the central atom.
3. Decide whether a molecule is polar from its shape and the charges on its atoms.
4. Compare a measured shape with the shape a model predicts.

## Prior knowledge

Covalent bonds as shared pairs; dot-and-cross diagrams; electronegativity (lesson 2).

## Where the numbers come from

| On the page | Label |
|---|---|
| Bond lengths and angles under the molecule's name | measured |
| Dipole (large number) | solved here; "measured …" under it is the laboratory value |
| **Charge** column of In the scene | solved here: the share of charge on each atom by Mulliken's method, one of several ways of dividing the cloud between atoms |
| The shape after **Optimise geometry** | solved here: "the equilibrium shape for this method and basis set, not the measured one" |

The dipole moment is in debye (D). A molecule with 0 D is non-polar.

## Activity

**Step 1 · Water (5 min).** The name line reads "O–H 0.957 Å, 104.5°": measured. Each dot takes the colour of its nearest atom (the key is at the bottom left of the view). Rotate until the bent shape is clear. **Dipole** tile: 1.73 D, measured 1.85 D.

**Step 2 · Who has the electrons? (5 min).** In **In the scene** (left column) the **Charge** column reads O −0.37, H +0.18 (each). Oxygen has pulled electron density away from the hydrogens. Point at a charge to read its tooltip: "Share of the charge on each atom, solved (Mulliken)".

**Step 3 · Six more molecules (15 min).** Students load **CO₂**, **CH₄**, **NH₃**, **HF**, **BeH₂** and **BH₃** from the Molecule list. For each they rotate the view, name the shape, and record the measured angle (where the name line gives one), the dipole (solved and measured) and the charges.

**Step 4 · The puzzle of CO₂ (5 min).** CO₂ has charges of +0.47 on carbon and −0.23 on each oxygen, yet its dipole is 0.00 D. The two C=O bonds are polar, but they point in exactly opposite directions and cancel. The same holds for CH₄, BeH₂ and BH₃.

**Step 5 · Ask the model for the shape (8 min).** Load **H₂O** again. Under **Method** press **Optimise geometry**. The atoms move a little and a report appears under the buttons: "Largest changes: H–O–H 104.5° → 100.0°; O–H 0.957 → 0.989 Å". The model's own answer is close to, and not equal to, the measured shape. Repeat for NH₃ (106.7° → 104.2°) and CH₄ (109.5° → 109.5°). **Undo** brings back the measured shape.

**Step 6 · A better model? (7 min).** With H₂O loaded, under **Method** choose **B3LYP** and the basis set **6-31G\*** and press **Optimise geometry** again (a few seconds). The angle becomes 103.7°, closer to 104.5°. The dipole becomes 2.09 D, further from the measured 1.85 D than the simple method's 1.71 D. Better methods are usually, not always, closer on every number. Set Method back to **Hartree–Fock** and **STO-3G** afterwards.

## Questions

1. Name the shape and give the bond angle of each molecule in your table.
2. Methane, ammonia and water all have four electron pairs around the central atom. Why do their angles differ (109.5°, 106.7°, 104.5°)?
3. BeH₂ is linear and BH₃ is flat. How many electron pairs surround the central atom in each?
4. Which molecules in your table are polar? What do they have in common?
5. CO₂ and H₂O both have two polar bonds. Why is only water polar?
6. Order H, C, N, O, F by electronegativity using the charges you recorded, and check against the Electronegativity table from lesson 2.
7. The model's angle for water is 100.0° with the simple method and 103.7° with the better one; the measured angle is 104.5°. What does this tell you about quoting computed values?

## Answer key

Recorded values (default method, at the measured shape):

| Molecule | Shape | Measured angle | Dipole solved (measured), D | Charges |
|---|---|---|---|---|
| H₂O | bent | 104.5° | 1.73 (1.85) | O −0.37, H +0.18 |
| CO₂ | linear | 180° | 0.00 (0) | C +0.47, O −0.23 |
| CH₄ | tetrahedral | 109.5° | 0.00 (0) | C −0.26, H +0.06 |
| NH₃ | trigonal pyramid | 106.7° | 1.79 (1.47) | N −0.47, H +0.16 |
| HF | linear (two atoms) | none | 1.29 (1.83) | F −0.21, H +0.21 |
| BeH₂ | linear | 180° | 0.00 (0) | Be +0.09, H −0.04 |
| BH₃ | trigonal planar | 120° | 0.00 (0) | B +0.19, H −0.06 |

The name line gives the angle only for H₂O and NH₃. For the others students name the shape from the view; pressing Optimise geometry prints the angle in its report (H–Be–H 180.0°, H–B–H 120.0°, H–C–H 109.5°, O–C–O 180.0°).

1. As in the table.
2. All start from the tetrahedral arrangement of four pairs. A lone pair is held closer to the central atom and repels more than a bonding pair, so one lone pair (NH₃) squeezes the H–N–H angle below 109.5° and two (H₂O) squeeze it further.
3. Two pairs (as far apart as possible: 180°) and three pairs (120°, flat).
4. H₂O, NH₃ and HF. Each has polar bonds that do not cancel: the molecule has a negative end and a positive end.
5. CO₂ is linear, so its two bond dipoles are equal and opposite and cancel. Water is bent, so they add to a net dipole along the line that bisects the angle.
6. In each bond the more electronegative atom carries the negative charge: H is positive against C, N, O and F, and the charge on H grows in the order C (+0.06), N (+0.16), O (+0.18), F (+0.21), matching the Pauling order C 2.55 < N < O 3.44 < F 3.98, with H at 2.20. (In BeH₂ and BH₃ hydrogen is the negative partner: Be and B are less electronegative than H.)
7. A computed value belongs to its method. Quote the method with the number, and prefer measured values where they exist. Improving the method moved the angle towards the measurement; it does not guarantee every property improves together (the dipole here did not).

## Common misconceptions

- **"A molecule with polar bonds is polar."** CO₂, CH₄, BH₃ and BeH₂ all have charged atoms and zero dipole.
- **"Lone pairs are not there because I cannot see atoms on them."** In water's cloud the density on the oxygen side away from the hydrogens is the lone pairs. Clicking orbital 5 · HOMO in Molecular orbitals shows one: "O 2p 100%".
- **"Partial charges are real, fixed numbers."** They depend on the recipe for dividing the cloud. The page uses Mulliken's and says so. In the small starting basis set some come out misleading: lithium hydride shows Li −0.02, H +0.02 although its dipole is 4.86 D. Use charges for comparing similar molecules, and the dipole, which is measurable, as the evidence.
- **"Methane is flat, as drawn on paper."** Rotate it.
- **"The computer knows the true shape."** Step 5.

## Extension tasks

- **Predict, then check.** Before loading them, predict shape and polarity for H₂S, PH₃, SiH₄ and SO₂ (the list "Heavier atoms and radicals · computed geometries"). Note that their starting shapes are computed, not measured; the name line says so.
- **Ozone.** O₃ is bent (116.8°) and slightly polar (0.49 D solved, 0.53 D measured) although all three atoms are oxygen. Why are the three atoms not equivalent?
- **Polar or not, by experiment.** Which of the molecules in the table would be deflected by a charged rod as a thin stream of liquid? Relate to the dipole column.
- **Basis-set study (university).** For water, record angle and dipole after Optimise geometry with Hartree–Fock in STO-3G, 3-21G, 6-31G and 6-31G\*. Is the approach to the measured values smooth?

## Limits to mention

Mulliken charges in a minimal basis set are rough. The default method's angles are a few degrees off. Dipoles are for the isolated molecule; in liquid water the molecules polarise one another.
