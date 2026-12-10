# Lesson 4 · The covalent bond

**Ages** 16 to 19 and first-year university · **Time** 45 minutes · **Mode** Molecule · **In the page** Tours › Classroom › 4 · The covalent bond · **Worksheet** [print/04-covalent-bonding-and-molecular-orbitals.html](print/04-covalent-bonding-and-molecular-orbitals.html)

Starting scene: a hydrogen molecule, H₂, solved as a whole, with the Energy levels chart under the view.

## Learning objectives

Students will be able to:

1. Describe a covalent bond as electrons shared between two nuclei, with electron density piled up between them.
2. Distinguish a bonding from an antibonding molecular orbital and say which is filled in H₂.
3. Explain why a bond has a preferred length, using an energy–distance curve they have measured.
4. Relate equal and unequal sharing to the dipole moment.
5. (University) State one thing the simplest quantum-chemical method gets wrong, and why.

## Prior knowledge

Atomic orbitals and the 1s cloud of hydrogen (lesson 1); the idea of a shared pair; energy in electronvolts. For objective 5: the idea that a wavefunction can be built from atomic orbitals.

## Where the numbers come from

| On the page | Label |
|---|---|
| The cloud, the orbitals and their energies, the total energy, the dipole | solved here; the method is named in the status line and under Method (restricted Hartree–Fock in the STO-3G basis set to begin with) |
| "H–H 0.741 Å" under the name; "measured …" under tiles | measured |
| HOMO–LUMO gap | solved and labelled **overstated**: Hartree–Fock in a small basis set makes it too large |
| Motion after Run | forces solved again at every step ("quantum forces" in the status line) |

## Activity

**Step 1 · One cloud for two atoms (6 min).** The view shows two labels, H and H, inside one cloud. The cloud is densest around and between the nuclei. Tiles: **Atoms and electrons** 2 atoms, 2 e⁻, all paired; **Ionisation energy** 15.7 eV (measured 15.4 eV); **Dipole** 0.00 D (measured 0 D); **HOMO–LUMO gap** 34.0 eV (overstated). Click **Atoms and electrons**: the note gives "Total energy −30.4 eV".

**Step 2 · Two orbitals (8 min).** **Molecular orbitals** (right column) has two rows: **1 · HOMO**, filled 2/2, −15.7 eV, and **2 · LUMO**, empty, +18.2 eV, each "made of H 1s 100%". First, in **Look**, set **Colour by** to **Orbital**: blue and orange then mark opposite signs of the wavefunction. Click row 1: the bonding orbital, one lobe of one colour covering both nuclei. Click row 2: the antibonding orbital, two lobes of opposite colour with a gap, a node, midway between the nuclei (rotate the view until the H–H axis lies across the screen). **Show whole molecule** under the table brings all electrons back. The **Energy levels** chart shows the same two levels: filled below, empty above.

**Step 3 · Energy against distance (12 min).** Open **World and physics** (click its header). **Spacing** stretches or squeezes the molecule; ×1 is the measured bond length, 0.741 Å. Click the number beside the slider, type a value and press Enter. For ×0.6, ×0.8, ×1, ×1.2, ×1.5, click the **Atoms and electrons** tile and record the total energy; students plot energy against distance (0.741 Å × the factor). The curve has a minimum close to ×1. (Away from ×1 the name line reads "Custom molecule": it is no longer the measured shape.)

**Step 4 · Let go (8 min).** Set Spacing to ×2 and press **Run**. The nuclei are pulled together, overshoot and swing; the status line shows the time in femtoseconds and "quantum forces". Open the **Energy trace** chart tab. Press **Pause**. The bond behaves like a spring because of the curve from step 3.

**Step 5 · With and without sharing (4 min).** In World and physics, beside **Molecule**, press **Separate atoms**: each atom keeps its own round cloud and the tiles change to those of a pair of atoms. Press **Solved as a whole** to bring the shared cloud back.

**Step 6 · More electrons, unequal sharing (7 min).** From the Molecule list load **N₂** and then **HF**. Record the number of filled orbitals (in the name line and the header of Molecular orbitals) and the Dipole tile. In HF, **In the scene** shows the share of charge on each atom.

## Questions

1. Where is the electron density highest in H₂? How does that hold two positive nuclei together?
2. Describe the difference between the HOMO and the LUMO of H₂. Which is occupied?
3. From your table: at which distance is the energy lowest? What happens to the energy when the nuclei are pushed closer than that? Why?
4. Two separate hydrogen atoms have a total energy of 2 × (−13.6) = −27.2 eV (lesson 1). Use your lowest energy to estimate how much energy is released when the bond forms. Why is this only an estimate?
5. Why does the molecule vibrate, instead of simply stopping at the best distance, after you press Run?
6. N₂ has 14 electrons. How many orbitals are filled? Why that number?
7. H₂ and N₂ have zero dipole; HF does not. Explain.
8. (University) Set Spacing to ×3 and record the total energy. Compare it with −27.2 eV. What has gone wrong?

## Answer key

Recorded values (total energy from the Atoms and electrons note):

| Spacing | ×0.5 | ×0.6 | ×0.7 | ×0.8 | ×0.9 | ×1 | ×1.1 | ×1.2 | ×1.5 | ×2 | ×3 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Distance, Å | 0.37 | 0.44 | 0.52 | 0.59 | 0.67 | 0.74 | 0.82 | 0.89 | 1.11 | 1.48 | 2.22 |
| Total energy, eV | −22.8 | −26.7 | −28.8 | −29.9 | −30.3 | −30.4 | −30.2 | −29.8 | −28.1 | −24.9 | −20.2 |
| HOMO, eV | −20.7 | −19.6 | −18.5 | −17.5 | −16.6 | −15.7 | −14.9 | −14.2 | −12.3 | −9.77 | −6.57 |

1. Around each nucleus and in the region between them. Both nuclei are attracted towards the negative charge between them.
2. The HOMO (bonding) has one sign everywhere and builds up density between the nuclei; it holds both electrons. The LUMO (antibonding) changes sign between the nuclei, so there is a plane of zero density there; it is empty. Putting electrons in it would weaken the bond.
3. Lowest near ×1 (−30.4 eV at 0.74 Å; ×0.9 gives −30.3 eV). Closer in, the energy rises steeply (−22.8 eV at ×0.5): the two nuclei repel each other and the electrons are squeezed.
4. About 30.4 − 27.2 = 3.2 eV per molecule. It is an estimate because the atom's energy is exact while the molecule's comes from an approximate method in a very small basis set, and because the molecule also keeps some vibrational energy. Students can compare with the measured bond energy of H₂ in a data book.
5. Released from ×2 it arrives at the minimum with kinetic energy, overshoots, is pushed back, and so on: energy passes between motion and the bond, as in a spring.
6. Seven: each molecular orbital holds two electrons of opposite spin.
7. In H₂ and N₂ the two atoms are identical and share equally. In HF fluorine attracts the shared electrons more strongly (electronegativity 3.98 against 2.20 for hydrogen), so the fluorine end is negative. Recorded for HF: dipole 1.29 D solved (measured 1.83 D), charges F −0.21, H +0.21.
8. Recorded: −20.2 eV, which is 7 eV above two separate atoms. Real hydrogen atoms far apart have exactly the energy of two atoms. Restricted Hartree–Fock forces both electrons into the same orbital spread over both atoms; at large distance that orbital describes "both electrons on one atom" as often as "one on each", which is wrong. This is a well-known failure of restricted Hartree–Fock; correcting it needs a method that lets the two electrons separate, one onto each atom.

For step 6: N₂, 7 filled orbitals, ionisation energy 14.7 eV solved (15.6 measured), dipole 0.00 D. HF, 5 filled orbitals, dipole 1.29 D solved (1.83 measured).

## Common misconceptions

- **"A bond is a stick between atoms."** The page draws no sticks in Molecule mode: the bond is the shared cloud.
- **"The shared electrons sit exactly between the atoms."** Most of the density is still near each nucleus; the bond is the extra density between them.
- **"Antibonding orbitals are just empty space."** They are real solutions with real energies; they matter as soon as a molecule absorbs light or gains electrons.
- **"Atoms bond to get a full shell."** The page's evidence is energy: the molecule's energy is lower than that of the separate atoms, and lowest at one particular distance.
- **"The solved numbers are exact because the computer did them."** Ionisation energy: 15.7 solved against 15.4 measured. The gap is labelled overstated. Asking the page to optimise the bond length with this method gives 0.712 Å against the measured 0.741 Å.

## Extension tasks

- **The method's own bond length.** Reload H₂ and press **Optimise geometry** under Method. The report gives "H–H 0.741 → 0.712 Å": the equilibrium distance of this method. Is that consistent with your curve?
- **A better method.** Under Method choose **6-31G** or **def2-SVP** as the basis set, or **B3LYP** as the method, and repeat the optimisation. Which combination comes closest to 0.741 Å? Recorded: Hartree–Fock / STO-3G 0.712 Å; Hartree–Fock / 6-31G 0.730 Å; Hartree–Fock / def2-SVP 0.747 Å; B3LYP / STO-3G 0.728 Å; MP2 / 6-31G 0.738 Å; B3LYP / 6-31G\* 0.742 Å. More functions and a better treatment of the electrons describe the bond better; none is exact. Set Method back to Hartree–Fock and STO-3G afterwards.
- **Why helium makes no He₂.** Two helium atoms would have four electrons, filling both the bonding and the antibonding orbital. Argue from step 2 why that gives no bond. (The page has no He₂ in its list; this is a paper exercise.)
- **Triple bond.** Load N₂ and click through its top filled orbitals; then play the tour **Molecule gallery**, which shows the sideways orbitals of acetylene's triple bond.
- **Tour.** **Two atoms make a bond** plays step 4 with captions.

## Limits to mention

Restricted Hartree–Fock in a minimal basis set: energies and lengths are rough, and stretched bonds are wrong (question 8). The comparison in question 4 mixes an exact atom with an approximate molecule.
