# Lesson 8 · Hydrogen burns

**Ages** 14 to 19 · **Time** 45 minutes · **Mode** Sandbox · **In the page** Tours › Classroom › 8 · Hydrogen burns · **Worksheet** [print/08-reaction-and-energy-hydrogen-burning.html](print/08-reaction-and-energy-hydrogen-burning.html)

Starting scene: 200 hydrogen molecules and 100 oxygen molecules in a box at 1,500 K, running, with the Composition chart under the view.

## Learning objectives

Students will be able to:

1. Describe a chemical reaction as bonds breaking and new bonds forming.
2. Explain why a mixture of hydrogen and oxygen needs a spark (activation energy).
3. Describe a chain reaction carried by radicals.
4. Relate the energy released to the difference between bonds made and bonds broken, and to a rise in temperature.
5. Judge what an estimated model can and cannot show.

## Prior knowledge

Covalent bonds; the equation 2H₂ + O₂ → 2H₂O; exothermic and endothermic; temperature as particle motion (lesson 7).

## Where the numbers come from

This lesson rests on the least certain part of the page, and the page says so. The status line reads "electron-cloud forces + bond rules (estimated)". Under **World and physics › Forces from** the text is: "Estimated. Pair forces solved here from the atoms' own electron clouds (Gordon–Kim model), plus this page's own bond rules. Not a published reactive force field."

| On the page | Label |
|---|---|
| Which bonds form and break, how strong they are | estimated: the page's own rules built from measured radii, electronegativities and melting points |
| The tally, the Bonds tile, the Composition chart | counted from the running simulation |
| Temperature and Energy tiles | computed from the running simulation |

So: the kinds of event are right (molecules, radicals, chains, heat). Rates, yields and exact energies are not to be trusted.

## Activity

**Step 1 · Nothing happens (6 min).** The tally at the bottom of the view reads "H₂ ×200 O₂ ×100" and the **Bonds** tile 300. Molecules collide constantly at 1,500 K and bounce apart. Ask why. Every atom already has all the bonds it can make (hydrogen one, oxygen two), and no collision here is hard enough to break one.

**Step 2 · Spark (6 min).** Press **Spark** (under the view). The message reads "Spark broke 30 bonds into loose atoms" (about one in ten). The tally now lists **H•** and **O•**: single atoms with an unused bond, called radicals. The **Energy** tile jumps upwards: breaking bonds costs energy.

**Step 3 · The chain (12 min).** Let it run for one or two minutes. Students copy the tally every 30 seconds. New species appear: **HO₂** and **HO** first, then **H₂O₂** and **H₂O**. A radical that meets a molecule can take one of its atoms and leave a new radical behind, so the reaction passes itself on. The **Composition** chart draws each species' count against time.

**Step 4 · Where does the heat go? (8 min).** The thermostat has been holding 1,500 K by removing heat. Switch **Thermostat** off and press **Spark** again. The **Temperature** tile climbs well above 1,500 K and stays there: the reaction is exothermic and the gas now keeps its heat. Hotter gas reacts faster, which releases more heat: this feedback is what an explosion is.

**Step 5 · Energy (6 min).** Open the **Energy trace** chart tab. Each spark is a step up (bonds broken). Between sparks, with the thermostat on, the trace drifts down as stronger bonds form. Falling energy at constant temperature is energy leaving as heat.

**Step 6 · How far to trust it (7 min).** Students open **World and physics** and read the line under **Forces from**, then click the **Bonds** tile and read its note ("Bonds between atoms now, estimated"). Discuss what the simulation shows reliably and what it does not.

## Questions

1. Before the spark, molecules collide but do not react. Why?
2. What does the spark do? What is a radical?
3. List the new species in the order they appeared in your run.
4. Write a step in which a radical reacts with a molecule and produces another radical. Why is this called a chain reaction?
5. Write the overall equation. If the reaction went to completion in this box, how many water molecules would form?
6. After two minutes, how many water molecules had formed in your run? Suggest why so few.
7. What happened to the temperature with the thermostat off? What does that tell you about the reaction?
8. Making water from hydrogen and oxygen breaks H–H and O=O bonds and makes O–H bonds. Using bond enthalpies from your data book, show that the reaction is exothermic.
9. Name one conclusion from this simulation you would trust and one you would not, and say why.

## Answer key

Recorded tallies from one run by the authors (yours will differ in detail):

| Time after Spark | Tally |
|---|---|
| before | H₂ ×200, O₂ ×100 |
| 1 s | H₂ ×184, O₂ ×86, H• ×32, O• ×28 |
| 15 s | H₂ ×186, O₂ ×91, H• ×25, O• ×12, HO₂ ×3 |
| 30 s | H₂ ×187, O₂ ×88, H• ×17, HO₂ ×8, O• ×7, HO ×1 |
| 45 s | H₂ ×187, O₂ ×87, H• ×12, HO₂ ×7, O• ×5, H₂O₂ ×1, HO ×1, H₂O ×1 (and one H₂O₃) |
| 90 s | H₂ ×180, O₂ ×83, HO₂ ×9, H• ×9, H₂O ×6, H₂O₂ ×4, HO ×2 |
| Thermostat off, second spark, 45 s later | H₂ ×147, O₂ ×52, H• ×40, O• ×32, HO ×24, H₂O ×16, and a few H₂O₂, HO₂, O₃ |

In that run 90 seconds of watching was 5.4 ps of simulated time; the Energy tile went from about +10 eV before the spark to +154 eV just after it and down to between −30 and −50 eV; with the thermostat off the temperature rose to about 2,400 to 2,600 K.

1. All bonds are full and the bonds are strong. A collision at 1,500 K seldom has enough energy to break one: the reaction has an activation energy.
2. It breaks some bonds, supplying the activation energy for those molecules. A radical is an atom or group with an unpaired electron, able to make another bond (written with a dot).
3. Typically H• and O• at once; then HO₂ and HO; then H₂O₂ and H₂O.
4. For example H• + O₂ → HO + O•, or O• + H₂ → HO + H•, or HO + H₂ → H₂O + H•. Each step uses up one radical and makes another, so one spark's radicals can convert many molecules.
5. 2H₂ + O₂ → 2H₂O. 200 H₂ and 100 O₂ would give 200 H₂O.
6. A handful (6 in the authors' run with the thermostat on). The simulated time is a few picoseconds; each step needs a well-aimed, energetic collision; and the thermostat removes the heat that would speed the reaction up. The page says: "Reactions are slow at this scale."
7. It rose by roughly a thousand kelvin. The reaction gives out energy (exothermic), which becomes motion of the particles.
8. Bonds broken: 2 × (H–H) + 1 × (O=O). Bonds made: 4 × (O–H). With data-book values the energy released in making four O–H bonds exceeds the energy needed to break two H–H and one O=O, so the reaction is exothermic. (Students insert their data-book numbers; the page's own bond strengths are estimates and are not shown as a table.)
9. Trust: a spark is needed; radicals appear first and carry a chain; intermediates such as HO and HO₂ exist; heat is released and feeds back. Do not trust: how fast it goes, how much water forms in a given time, the exact energy, or the occasional odd species (an H₂O₃ or O₃ in the tally). The bond rules are estimated, not a published reaction model, and the page says so.

## Common misconceptions

- **"Hydrogen and oxygen react as soon as they touch."** Step 1: at 1,500 K the molecules collide constantly and the tally does not change.
- **"Breaking bonds releases energy."** The spark breaks bonds and the Energy tile goes up. Energy is released when bonds form.
- **"The reaction happens in one step, as the equation is written."** No collision of two H₂ and one O₂ makes two H₂O. The equation is the sum of many radical steps.
- **"A catalyst or spark is used up" / "the spark supplies the energy of the explosion."** The spark supplies a little energy to start; the energy released comes from the new bonds.
- **"If it is on a computer it is what really happens."** The label on this scene is "estimated". Step 6 is part of the lesson, not an afterthought.

## Extension tasks

- **Another fuel.** Load **CH₄ + O₂** (Sandbox) and spark it. Which carbon-containing species appear? (In the authors' run, 40 seconds after the spark: CH₃ and CH₂ beside H•, O•, H₂ and HO₂.)
- **Collision theory.** Reload the scene (press the lesson again), set **Temperature** to 3,000 K before sparking, and compare the tally after one minute with the 1,500 K run. Why would a real rate rise with temperature?
- **No spark at all.** Reload and simply raise the temperature to 3,000 K without Spark. Does anything react? (In the authors' run of 45 seconds, 2.5 ps, the tally stayed at H₂ ×200, O₂ ×100.) What does that say about the size of the activation energy in this model?
- **Other reactions.** **N₂ + H₂** (the Haber mixture) and **Iron + O₂** behave differently after a spark; the tours **Iron meets oxygen** and **Atoms find partners** narrate two of them.
- **Tour.** **Hydrogen burns** plays this lesson's steps with captions and a live water count.

## Limits to mention

Estimated bond rules; a few picoseconds; a few hundred molecules; very high temperature and density compared with a flame; no light emission, no electronic excitation. Use it for the story of the mechanism, and a data book for the numbers.
