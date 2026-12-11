# Lesson 7 · States of matter

**Ages** 14 to 19 · **Time** 45 minutes · **Modes** Sandbox, then Crystal · **In the page** Tours › Classroom › 7 · States of matter · **Worksheet** [print/07-states-of-matter-and-temperature.html](print/07-states-of-matter-and-temperature.html)

Starting scene: 600 argon atoms as a gas in a box at 300 K, already running, with the Energy trace chart under the view. The lesson sets this gas up itself (atoms 12 Å apart on average, 0.032 g/cm³, about 20 times the density of argon in a room); the Argon box in the Sandbox list is a much denser fluid.

## Learning objectives

Students will be able to:

1. Describe temperature as a measure of the average kinetic energy of particles.
2. Describe solids, liquids and gases by the arrangement and motion of their particles.
3. Explain condensation and melting as a contest between thermal motion and the attraction between particles.
4. Collect data from a simulation, state its limits, and compare with a measured melting point.

## Prior knowledge

The particle model; kelvin; that attractive forces act between particles.

## Where the numbers come from

| On the page | Label |
|---|---|
| Forces between argon atoms | published model: Lennard-Jones with the OPLS-AA values (Jorgensen and others 1996), named in the status line and under World and physics › Forces from |
| Forces between copper atoms | published model: embedded atom (Foiles, Baskes and Daw 1986) |
| Temperature tile | computed from the atoms' speeds at that moment; "set …" under it is the thermostat's target |
| Energy tile | computed: change in interaction energy since the run began |
| Moved from lattice | computed: mean distance of the atoms from where they started, after taking away any drift or turn of the block as a whole |
| "bulk crystal melts 1,358 K" tick on the slider; copper's lattice constant | measured |

A published model is a formula with fitted parameters. It is not a measurement and it is not solved from the electrons; the page says so under Forces from.

## Activity

**Step 1 · A gas (5 min).** Argon atoms fly in straight lines between collisions and bounce off the walls of the box (outlined). At this density an atom flies on average about 40 Å, a dozen atom widths, between collisions (mean free path 1/(√2 n π σ²) with the model's atom size σ = 3.4 Å). The status line under the view reads, for example, "4.00 ps · 297 K · published model: Lennard-Jones (OPLS-AA)". 1 ps is 10⁻¹² s. The **Temperature** tile jitters around the set value because it is worked out from only 600 atoms.

**Step 2 · Hotter (6 min).** Drag the **Temperature** slider to 600 K (it moves in steps of 50 K). The **Thermostat** (lit button beside the slider) speeds the atoms up until the Temperature tile reads about 600 K, which takes about a picosecond. In a gas this thin the Energy tile, which counts only the attraction between atoms, hardly moves. Then set 300 K again.

**Step 3 · Colder (8 min).** Set 100 K, then 50 K, letting about 20 ps pass on the status line at each; then 0 K for another 20 ps. The **Energy** tile falls: each time two slow atoms end up side by side, energy is released, and the thermostat removes it. Argon boils at 87 K and freezes at 84 K, so below those temperatures the gas condenses, but in a gas this thin the atoms meet seldom, and in a few tens of picoseconds only pairs and small clumps form. At 0 K the atoms come to rest where they are. Students record the Energy tile at each setting. Zoom in (scroll) to find pairs and small clumps.

**Step 4 · A solid (8 min).** Press **Crystal**, then **Cu**. 172 copper atoms sit on a face-centred cubic lattice (a = 3.62 Å). Press **Run**. Record the **Moved from lattice** tile when the status line reaches about 10 ps and again at 20 ps, then press **Pause**. In the first few picoseconds the tile rises to about 1 Å: the block starts as a cube cut from the crystal, and its 172 atoms, most of them at or near a surface, settle into a rounder shape of lower energy (the Energy tile falls by several eV as they do). After that it stays level: each atom shivers about its new place.

**Step 5 · Heat the solid (12 min).** Press **Reset**. Set **Temperature** to 1,000 K, press **Run** and record **Moved from lattice** at the same two times. Repeat at 2,000 K and 3,000 K. A tick on the slider marks "bulk crystal melts 1,358 K · measured". At 300 K the atoms can be seen in rows and planes; at 1,000 K and above the rows are gone, the block is a disordered, churning droplet and the tile keeps climbing.

**Step 6 · Summarise (6 min).** Students describe gas, liquid and solid in terms of what they saw. If time allows, play the tours **Melt a crystal** and **Argon condenses** (Tours). The lesson's instructions return when the tour's caption is closed.

## Questions

1. What changes about the atoms when the temperature setting is raised?
2. Why does the Temperature tile not sit exactly at the set value?
3. Why does the energy fall when cold argon atoms come together?
4. At 300 K the argon atoms do not stick together even when they collide. Why not?
5. In the copper crystal at 300 K, are the atoms still? How do you know?
6. Compare the readings at 10 ps and 20 ps for each temperature. At which temperatures does the tile keep climbing, and what does that tell you?
7. Copper's measured melting point is 1,358 K. Give two reasons why this simulation cannot be used to find it accurately.
8. Describe a solid, a liquid and a gas by the arrangement and movement of particles.

## Answer key

Recorded values. These come from running simulations and will differ from run to run and with the time waited; the pattern is what matters.

Argon, 600 atoms, the lesson's gas (Energy tile, change since the start), in the order of steps 2 and 3:

| Temperature set | 300 K | 600 K | 100 K | 50 K | 0 K |
|---|---|---|---|---|---|
| Energy, eV (after 10 to 20 ps at each) | about −0.5 | about 0 to −0.4 | about −0.8 to −1.0 | about −1.5 to −1.6 | about −4.2 to −5.1 |
| Neighbours within 4.5 Å per atom | 0.1 | 0.1 | 0.3 | 0.6 | 1.6 to 1.9 |

At 0 K the largest clump held 14 atoms after 20 ps. The Energy tile counts only the attraction between atoms, not their motion.

Copper, 172 atoms, a fresh block for each temperature (Reset, set the temperature, Run):

| Temperature set | 300 K | 1,000 K | 2,000 K | 3,000 K |
|---|---|---|---|---|
| Moved from lattice at 10 ps, Å | 1.2 to 1.3 | 2.4 | 6.0 | 7.2 |
| Moved from lattice at 20 ps, Å | 1.2 to 1.4 | 3.6 | 7.1 | 8.0 |
| Energy tile at 20 ps, eV | −7 to −9 | −1.7 | +4.4 | +20 |

At 300 K nearly all of the movement comes in the first 2 to 3 ps, while the cut cube settles into a rounder shape (in one run atoms in the inner quarter of the block moved 0.7 Å and those in the outer quarter 1.9 Å); between 10 and 20 ps it hardly changes.

1. They move faster on average; the pattern of motion (straight flights and collisions in the gas) is the same.
2. Temperature is an average over the atoms. With only 600 atoms the average fluctuates by a few kelvin; a real sample has about 10²³ atoms and its fluctuations are far too small to notice.
3. Argon atoms attract each other weakly at short range. Two atoms side by side have lower energy than two apart; the difference is released as they settle (and carried away by the thermostat).
4. Their kinetic energy is much larger than the depth of the attraction, so they bounce apart again.
5. No: the Temperature tile reads about 300 K, so the atoms move. Moved from lattice is about 1 Å, but almost all of that came in the first few picoseconds, as the 172 atoms of this tiny cube, most of them at or near a surface, settled into a rounder shape (the Energy tile fell as they did). Between 10 and 20 ps it stays level: the atoms vibrate about fixed places, as atoms in a solid do.
6. At 300 K the tile stays level between 10 and 20 ps: a solid. At 1,000 K, 2,000 K and 3,000 K it keeps climbing and the atoms wander further than the distance between neighbours: the block has melted. That it melts already at 1,000 K, below copper's measured 1,358 K, is question 7.
7. Any two of: the block has only 172 atoms and most are at or near a surface, where they are held less strongly, so it melts below the bulk melting point (this block is already liquid at 1,000 K, as real nanoclusters melt below the bulk value); the run lasts picoseconds, far too short to wait for melting close to the melting point; the forces are a published model with its own melting point; the thermostat and box are artificial.
8. Solid: particles in a regular arrangement, vibrating about fixed places. Liquid: particles close together but disordered, sliding past one another. Gas: particles far apart, moving freely and fast, colliding.

Note for question 5: the nearest-neighbour distance in copper is a/√2 = 3.62/1.414 = 2.56 Å, from the measured lattice constant shown on the page.

## Common misconceptions

- **"Particles in a solid do not move."** Step 4.
- **"Heating makes the atoms themselves bigger or hotter."** The atoms are unchanged (their clouds look the same at every temperature). Only their motion changes.
- **"At the melting point all bonds break."** In the liquid droplet the copper atoms are still close together and still attract; what is lost is the order.
- **"Gas particles stop when they get cold."** They slow; at 0 K in this model they stop. In reality quantum mechanics forbids complete rest (see zero-point energy in lesson 6), which this classical motion leaves out.
- **"The simulation found the melting point."** It cannot (question 7). The tick on the slider is the measured value.

## Extension tasks

- **Heat without a thermostat.** In the argon box at 50 K switch **Thermostat** off and use the **Heat** pen (left edge of the view) on one corner. Watch the Temperature tile and the atoms near the ring: how does the energy spread?
- **Compare metals.** Repeat step 5 for **Au** (tick at 1,337 K) and **Fe** (1,811 K). Does the order of the measured melting points show in your data?
- **A bigger sample.** Load **Cu block** under Crystals (16 cells per side, run in a background worker) and heat it. Is the surface effect smaller? The status line reports atoms and steps per second.
- **Pressure.** In the argon box at 300 K, lower **Box size** under World and physics. What happens to how often atoms hit the walls?
- **Two dimensions.** Under World and physics set **Dimensions** to 2D and cool the argon: with every atom in one plane, pairs and clumps are easier to see. How do the atoms in a clump arrange themselves?
- **Salt.** Heat the NaCl crystal as in lesson 3 (tick at 1,074 K) and compare with copper: which needs more heat to disorder, and what holds each together?

## Limits to mention

Classical motion of atoms under a force model; tiny samples; picosecond times; temperature settings in steps of 50 K (typing 85 gives 100). Condensation of argon into a visible droplet needs far longer than a lesson: the energy trace is the evidence.
