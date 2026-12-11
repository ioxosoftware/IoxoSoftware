# Lesson 8 · Hydrogen burns

**Ages** 14 to 19 · **Time** 45 minutes · **Mode** Sandbox · **In the page** Tours › Classroom › 8 · Hydrogen burns · **Worksheet** [print/08-reaction-and-energy-hydrogen-burning.html](print/08-reaction-and-energy-hydrogen-burning.html)

Starting scene: 200 hydrogen molecules and 100 oxygen molecules in a box at 1,500 K, running, with the Composition chart under the view.

## Learning objectives

Students will be able to:

1. Describe a chemical reaction as bonds breaking and new bonds forming.
2. Explain why a mixture of hydrogen and oxygen needs a spark (activation energy).
3. Describe how the radicals a spark makes keep the reaction going.
4. Relate the energy released to the difference between bonds made and bonds broken, and to a rise in temperature.
5. Judge what an estimated model can and cannot show.

## Prior knowledge

Covalent bonds; the equation 2H₂ + O₂ → 2H₂O; exothermic and endothermic; temperature as particle motion (lesson 7).

## Where the numbers come from

This lesson rests on the least certain part of the page, and the page says so. The status line reads "electron-cloud forces + bond rules (estimated)", and **World and physics › Forces from** reads "Electron clouds + bond rules · estimated". The note under it says that how many bonds an atom makes, and how strong and long they are, is estimated from measured radii, electronegativities and melting points, except the bonds of H₂, O₂, N₂, H₂O, CH₄, NH₃, CO, CO₂, NO and HCN, which have measured energies and lengths; that atoms of closed molecules meet on published Lennard-Jones values; that every bond change passes its energy exactly into the motion of the atoms; and that rates and products are not quantitative.

| On the page | Label |
|---|---|
| Which bonds form and break, how strong they are | the page's own rules: estimated from measured radii, electronegativities and melting points, except the H–H, O=O and O–H bonds (and a few others) used here, whose energies and lengths are measured |
| The tally, the Bonds tile, the Composition chart | counted from the running simulation |
| Temperature and Energy tiles | computed from the running simulation |

So: the kinds of event are right (molecules, radicals, the steps from one to the next, heat). Rates, yields and exact energies are not to be trusted.

## Activity

**Step 1 · Nothing happens (6 min).** The tally at the bottom of the view reads "H₂ ×200 O₂ ×100" and the **Bonds** tile 300. Molecules collide constantly at 1,500 K and bounce apart. Ask why. Every atom already has all the bonds it can make (hydrogen one, oxygen two), and no collision here is hard enough to break one.

**Step 2 · Spark (6 min).** Press **Spark** (under the view). The message reads, for example, "Spark broke 31 bonds into loose atoms": about one in ten (27 to 39 bonds in the runs recorded for this guide). The tally now lists **H•** and **O•**: single atoms with an unused bond, called radicals. The **Energy** tile jumps upwards: breaking bonds costs energy, which the spark supplies (it also leaves the gas hotter, about 3,400 to 3,700 K).

**Step 3 · Keep the heat (4 min).** The thermostat has been holding 1,500 K by removing heat. Switch **Thermostat** off (the lit button beside the Temperature slider), so that the heat the reaction releases stays in the gas. Watch the **Temperature** tile from now on.

**Step 4 · The reaction (14 min).** Let it run to about 10 ps on the status line. Students copy the tally every 2 ps. New species appear: **OH** and **HO₂** first, then **H₂O** and **H₂O₂**. A radical that meets a molecule can take one of its atoms and leave a new radical behind, so the reaction passes itself on. The **Composition** chart draws each species' count against time. The Temperature tile climbs: the reaction is exothermic and the gas now keeps its heat. Hotter gas reacts faster, which releases more heat: this feedback is what an explosion is.

**Step 5 · Energy (6 min).** Open the **Energy trace** chart tab. The spark is a step up (bonds broken). After it the trace drifts down as stronger bonds form: with the Thermostat off, the energy the new bonds release is not lost but turns into faster motion, which the Temperature tile shows.

**Step 6 · How far to trust it (7 min).** Students open **World and physics** and read the line under **Forces from**, then click the **Bonds** tile and read its note ("Bonds between atoms now, estimated"). Discuss what the simulation shows reliably and what it does not.

## Questions

1. Before the spark, molecules collide but do not react. Why?
2. What does the spark do? What is a radical?
3. List the new species in the order they appeared in your run.
4. Write a step in which a radical reacts with a molecule and produces another radical. How can a few radicals convert many molecules?
5. Write the overall equation. If the reaction went to completion in this box, how many water molecules would form?
6. After 10 ps, how many water molecules had formed in your run? Suggest why so few.
7. What happened to the temperature with the thermostat off? What does that tell you about the reaction?
8. Making water from hydrogen and oxygen breaks H–H and O=O bonds and makes O–H bonds. Using bond enthalpies from your data book, show that the reaction is exothermic.
9. Name one conclusion from this simulation you would trust and one you would not, and say why.

## Answer key

Recorded tallies from one run by the authors, with the Thermostat switched off just after the spark (yours will differ in detail):

| Time after Spark | Tally |
|---|---|
| before | H₂ ×200, O₂ ×100 |
| at once | H₂ ×175, O₂ ×86, H• ×50, O• ×28 (the spark broke 39 bonds) |
| 1 ps | H₂ ×171, O₂ ×60, O• ×24, H• ×23, OH• ×17, HO₂• ×14, H₂O ×2, and a few O₂•, O₃• |
| 2 ps | H₂ ×169, O₂ ×62, O• ×27, OH• ×24, H• ×21, HO₂• ×9, H₂O ×3, H₂O₂ ×1 |
| 4 ps | H₂ ×158, O₂ ×54, OH• ×36, H• ×19, O• ×18, HO₂• ×9, H₂O ×7, H₂O₂ ×2, O₃• ×2, H₂O₃ ×1 |
| 6 ps | H₂ ×150, O₂ ×50, OH• ×49, O• ×17, H• ×16, H₂O ×11, HO₂• ×7, H₂O₂ ×3 |
| 8 ps | H₂ ×136, OH• ×48, O₂ ×45, H₂O ×23, H• ×18, HO₂• ×11, O• ×10, H₂O₂ ×2 |
| 10 ps | H₂ ×130, OH• ×43, O₂ ×43, H₂O ×27, H• ×17, O• ×10, H₂O₂ ×9, HO₂• ×8 |

A second run (31 bonds broken) gave 27 water molecules at 10 ps as well, the temperature rising from about 3,400 to 3,700 K just after the spark to 4,100 to 4,700 K. A third run, recorded after the Energy tile was corrected to count from the start of the run however long it lasts (29 bonds broken), gave 18 water molecules at 10 ps and 3,100 to 3,950 K; its Energy tile read +18 eV before the spark, +162 eV just after it, +176 eV 1 ps later, then fell to +154 (4 ps), +129 (7 ps) and +109 eV (10 ps). How fast the reaction runs differs from run to run; the pattern, a jump at the spark and a slow fall as bonds form, does not. With the Thermostat left on instead, water forms far more slowly: one molecule 3 ps after the spark in the authors' run.

1. All bonds are full and the bonds are strong. A collision at 1,500 K seldom has enough energy to break one: the reaction has an activation energy.
2. It breaks some bonds, supplying the activation energy for those molecules. A radical is an atom or group with an unpaired electron, able to make another bond (written with a dot).
3. Typically H• and O• at once; then OH and HO₂; then H₂O and H₂O₂.
4. For example H• + O₂ → OH• + O•, or O• + H₂ → OH• + H•, or OH• + H₂ → H₂O + H•. Each step uses up one radical and makes another, so one spark's radicals can convert many molecules.
5. 2H₂ + O₂ → 2H₂O. 200 H₂ and 100 O₂ would give 200 H₂O.
6. About 27 in the authors' runs, out of a possible 200. The simulated time is only 10 ps; each step needs a well-aimed, energetic collision; and many hydrogen and oxygen atoms are still tied up in radicals (OH, HO₂, H, O) that have not yet met a partner. Real flames take microseconds to milliseconds, millions of times longer.
7. It rose, by about 500 to 1,000 K in 10 ps after the spark. The reaction gives out energy (exothermic), which becomes motion of the particles.
8. Bonds broken: 2 × (H–H) + 1 × (O=O). Bonds made: 4 × (O–H). With data-book values the energy released in making four O–H bonds exceeds the energy needed to break two H–H and one O=O, so the reaction is exothermic. (Students insert their data-book numbers; the page's own bond strengths are estimates and are not shown as a table.)
9. Trust: a spark is needed; radicals appear first and keep the reaction going; intermediates such as HO and HO₂ exist; heat is released and feeds back. Do not trust: how fast it goes, how much water forms in a given time, the exact energy, or the occasional odd species (an H₂O₃ or O₃ in the tally). The bond rules are estimated, not a published reaction model, and the page says so.

## Common misconceptions

- **"Hydrogen and oxygen react as soon as they touch."** Step 1: at 1,500 K the molecules collide constantly and the tally does not change.
- **"Breaking bonds releases energy."** The spark breaks bonds and the Energy tile goes up. Energy is released when bonds form.
- **"The reaction happens in one step, as the equation is written."** No collision of two H₂ and one O₂ makes two H₂O. The equation is the sum of many radical steps.
- **"A catalyst or spark is used up" / "the spark supplies the energy of the explosion."** The spark supplies a little energy to start; the energy released comes from the new bonds.
- **"If it is on a computer it is what really happens."** The label on this scene is "estimated". Step 6 is part of the lesson, not an afterthought.

## Extension tasks

- **Another fuel.** Load **CH₄ + O₂** (Sandbox) and spark it. Which carbon-containing species appear? (In the authors' run, 3 ps after the spark with the Thermostat on: CH₃• ×23 and a few CH₂•, HCO•, H₂CO• and CH₃O• beside O•, HO₂• and OH•.)
- **Collision theory.** Reload the scene (press the lesson again), set **Temperature** to 3,000 K before sparking, and compare the tally after 5 ps with the 1,500 K run. Why would a real rate rise with temperature?
- **No spark at all.** Reload and simply raise the temperature to 3,000 K without Spark. Does anything react? (In the authors' run of 5 ps the tally stayed at H₂ ×200, O₂ ×100.) What does that say about the size of the activation energy in this model?
- **Other reactions.** **N₂ + H₂** (the Haber mixture) and **Iron + O₂** behave differently after a spark; the tours **Iron meets oxygen** and **Atoms find partners** narrate two of them.
- **Tour.** **Hydrogen burns** plays this lesson's steps with captions and a live water count.

## Limits to mention

Estimated bond rules; a few picoseconds; a few hundred molecules; very high temperature and density compared with a flame; no light emission, no electronic excitation. Use it for the story of the mechanism, and a data book for the numbers.
