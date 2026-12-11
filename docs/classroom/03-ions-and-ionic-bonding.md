# Lesson 3 · Ions and the salt crystal

**Ages** 14 to 19 · **Time** 45 minutes · **Modes** Atom, then Crystal · **In the page** Tours › Classroom › 3 · Ions and the salt crystal · **Worksheet** [print/03-ions-and-ionic-bonding.html](print/03-ions-and-ionic-bonding.html)

Starting scene: a sodium atom beside a sodium ion (Atoms side by side › Na · Na⁺).

## Learning objectives

Students will be able to:

1. Describe what happens to an atom's configuration and size when it loses or gains an electron.
2. Explain ionic bonding as attraction between oppositely charged ions and repulsion between like ones.
3. Describe the structure of sodium chloride as a giant lattice with no molecules.
4. Relate the strength of ionic attraction to a high melting point.

## Prior knowledge

Electron configurations (lesson 1); metals lose electrons and non-metals gain them; like charges repel, opposite charges attract.

## Where the numbers come from

| On the page | Label |
|---|---|
| Configurations, radii and ⟨r⟩ of atoms and ions | solved here |
| The lattice constant a = 5.64 Å and where the ions start | measured |
| The force between two ions (Interaction rules) | solved here from the two ions' electron clouds (the status line reads "electron-cloud forces (solved here)") |
| "bulk crystal melts 1,074 K" on the Temperature slider | measured |
| Moved from lattice | computed from the running simulation |

## Activity

**Step 1 · Sodium loses an electron (7 min).** The view shows Na and Na⁺ at one scale. In the table **In the scene** click each row. Record for each: the configuration (shown after "selected" under the scene name), the **Radius** tile and, in **Orbital book**, the ⟨r⟩ of the top (outermost filled) row. Na is [Ne] 3s¹; Na⁺ is [He] 2s² 2p⁶, the same as neon. Its whole outer shell has gone.

**Step 2 · Chlorine gains one (7 min).** Press **Cl · Cl⁻** under Atoms side by side and record the same three things. Cl⁻ is [Ne] 3s² 3p⁶, the same as argon. The peak of its outer orbital hardly moves (0.75 to 0.76 Å) but its average distance ⟨r⟩ grows from 1.01 to 1.15 Å: the extra electron is repelled by the others and the cloud spreads. Note that the Ionisation energy tile for Na⁺ reads 47.8 eV: removing a second electron from sodium is very hard.

**Step 3 · The crystal (8 min).** Press **Crystal** in the mode row and then **NaCl**. The name line reads "rock-salt lattice · a = 5.64 Å"; the **Atoms** tile reads 343 (Na⁺ 172 · Cl⁻ 171) for the starting 3 × 3 × 3 cells. Drag to rotate until you look straight down a row of ions: the two colours alternate in every direction. Each ion's nearest neighbours are six ions of the other kind.

**Step 4 · The forces (8 min).** Press **Run**. The ions shiver about their places. In **Interaction rules** (right column) a 2 × 2 matrix appears; the legend above it says which colour is attraction (−) and which repulsion (+), with the well depth in eV. Click each cell and read the line under the matrix. For Na⁺ with Cl⁻ it reads "solved well −4.93 eV at 2.45 Å": the pair is most stable 2.45 Å apart and it would cost 4.93 eV to separate it. The like pairs read about +4.5 and +4.2 (repulsion).

**Step 5 · Heat it (10 min).** With the crystal running, raise **Temperature** to 500 K, 1,000 K, 1,500 K, 2,000 K, waiting a little each time. Watch the **Moved from lattice** tile and the **Energy trace** chart. A tick on the slider marks "bulk crystal melts 1,074 K · measured". At high settings the ions at the corners and edges wander first.

**Step 6 · Size and formula (5 min).** Press **Reset**, then move **Cells per side** (left column): 2 gives 125 ions, 5 gives 1,331. The crystal can be any size; the ratio stays one to one.

## Questions

1. Write the configurations of Na, Na⁺, Cl and Cl⁻. What do the two ions have in common with noble gases?
2. Which changes size more on becoming an ion, sodium or chlorine? Why?
3. Removing one electron from Na takes about 5 eV; removing a second takes about 48 eV. Explain the jump.
4. In the crystal, how many nearest neighbours does each ion have, and of which kind?
5. Why does the Interaction rules matrix show attraction for Na⁺ with Cl⁻ and repulsion for the other two pairs?
6. Why is "NaCl" a ratio and not a molecule?
7. Salt melts at 1,074 K (measured); ice melts at 273 K. What does that suggest about the forces holding each solid together?
8. At what temperature setting did the ions in your run stop staying near their lattice places? Give two reasons why this need not equal the measured melting point.

## Answer key

Recorded values:

| | Configuration | Radius tile, Å | ⟨r⟩ outermost, Å | Ionisation energy, eV |
|---|---|---|---|---|
| Na | [Ne] 3s¹ | 1.80 (covalent radius 1.66) | 2.23 (3s) | 5.38 (measured 5.14) |
| Na⁺ | [He] 2s² 2p⁶ | 0.28 (1.02 ionic: Shannon, measured in crystals) | 0.43 (2p) | 47.8 |
| Cl | [Ne] 3s² 3p⁵ | 0.75 (covalent radius 1.02) | 1.01 (3p) | 13.2 (measured 13.0) |
| Cl⁻ | [Ne] 3s² 3p⁶ | 0.76 (1.81 ionic: Shannon, measured in crystals) | 1.15 (3p) | not shown |

1. As in the table. Na⁺ has neon's configuration, Cl⁻ argon's: full outer shells.
2. By the outer-orbital peak shown here sodium changes far more (1.80 to 0.28 Å): it loses its entire outer shell, while chlorine keeps the same shell and only spreads a little (⟨r⟩ 1.01 to 1.15 Å). Data-book radii, defined from distances in crystals, give Na 1.57 to Na⁺ 1.02 Å and Cl 1.02 to Cl⁻ 1.81 Å: the cation shrinks and the anion swells by similar amounts. (Na 1.57 Å is the metallic radius, Cl 1.02 Å the covalent radius, the ions' values Shannon's for six neighbours, all as tabulated in the mendeleev package; the page shows the ionic ones under the Radius tile of an ion.)
3. The first electron comes from the 3s shell, far out and well screened. The second would have to come from the full 2p shell, much closer to the nucleus and much more tightly held.
4. Six, all of the opposite kind.
5. Opposite charges attract and like charges repel (Coulomb's law). At short range the electron clouds also overlap and push back, which is why the attraction has a floor at 2.45 Å instead of pulling the ions into each other.
6. No ion belongs to one partner: each is held equally by six neighbours, and the lattice continues in all directions. The formula gives the ratio 1 : 1.
7. The forces between ions in salt are much stronger than the forces between water molecules in ice.
8. Answers vary with the device and the waiting time. In the authors' runs of about 1.5 ps from a fresh block (Reset, set the temperature, then Run) the mean distance moved was about 0.3 Å at 300 K, 0.7 Å at 1,000 K, 3.2 Å at 2,000 K and 5.8 Å at 3,000 K, the outer ions leaving first. (A run starts the ions at twice the set temperature, because about half of the energy goes into stretching the lattice; the Temperature tile settles to the set value within a picosecond or two.) (Even at 300 K the figure is not zero: besides shivering, the block settles to this model's own spacing, about 1% wider than the measured crystal.) Reasons it need not match 1,074 K: the block is tiny (343 ions) and more than half of its ions are at a surface, where they are less tightly held; the run lasts picoseconds, far too short for a crystal to melt at its melting point; the forces are a model.

## Common misconceptions

- **"A sodium atom gives its electron to one chlorine atom and they form an NaCl molecule."** In the solid there are no pairs. (A single gas-phase NaCl unit does exist and is in the Molecule list under "Heavier atoms and radicals"; it is not what salt is made of.)
- **"Ions are atoms with a charge painted on."** The ion is a different object: Na⁺ is much smaller than Na, and Cl⁻ larger than Cl.
- **"The ionic bond is the transfer of the electron."** The bond is the attraction between the ions afterwards. Transferring the electron costs energy overall; the attraction pays it back.
- **"Anions and cations are the same size as their atoms."** Compare the four rows of the table.
- **"The Radius tile is the ionic radius in my data book."** Its large number is the peak of the outermost orbital. The data-book ionic radius, defined from distances between ions in crystals, is the line under it for an ion; it is larger, especially for anions. The ⟨r⟩ column shows the direction of the change.

## Extension tasks

- **Another lattice.** Load **CsCl** (each ion has eight neighbours) and **CaF₂** (in the endless crystal, two fluorides for each calcium). The Atoms tile counts the ions in the block on screen: 27 Cs⁺ and 27 Cl⁻; 108 Ca²⁺ and 216 F⁻. These two blocks are cut to whole unit cells so that they carry no net charge, which means their opposite faces end in different ions. Use them to look at the two lattices: no force model in the page keeps them, so Run is refused and the status line under the view says why. The NaCl block is cut with all six faces alike, so it has one ion more of one kind (172 and 171). Why can a cube of rock salt have six equal faces and be almost neutral, while a cube of fluorite cannot?
- **Ions in a gas.** Under Tours play **Salt vapour condenses**: a hot vapour of ions cools into a disordered clump in which most ions touch several of the other charge. Ordering into the rock-salt pattern takes far longer than the tour's picoseconds.
- **A published model for comparison.** With NaCl loaded, open **World and physics › Forces from** and choose "Published model · Ions: Lennard-Jones + Coulomb (OPLS-AA)". Read the note under it: what was this model fitted for, and why is it not the default?
- **Other families.** Atoms side by side › **Halide ions** and **Fe · Fe²⁺ · Fe³⁺**: compare sizes along each row.
- **Change the rules.** While the crystal runs, click the Na⁺ with Cl⁻ cell and set **Strength ×** to −1: attraction becomes repulsion. Predict what the crystal does, then watch. **Reset rules** restores the solved forces.

## Limits to mention

The crystal is a small block with free surfaces, in a box; electric forces between ions fade out beyond 16 Å in large boxes; salt runs on the page's own solved pair forces, a model of two-ion forces that leaves out effects of many ions at once.
