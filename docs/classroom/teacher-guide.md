# Teacher guide

## What Atom Terminal is

Atom Terminal is one web page that draws matter from a single nucleus up to the protein shell of a virus and lets students change it. It is a file, `index.html`. It needs no installation, no network connection, no account and no payment, and it sends nothing anywhere.

The mode row at the top left has six modes:

| Mode | What it holds | Used in lessons |
|---|---|---|
| **Tours** | 17 guided simulations with captions, and the **Classroom** list of lessons | 4, 7, 9 |
| **Atom** | One atom or ion of any of the 118 elements, or a row of atoms side by side, down to the nucleus | 1, 2, 3, 10 |
| **Molecule** | Small molecules solved as a whole: orbitals, dipole, geometry optimisation, vibrations | 4, 5, 6 |
| **Crystal** | Measured lattices that can be heated | 3, 7 |
| **Sandbox** | Hundreds to tens of thousands of atoms in a box that move and react | 7, 8 |
| **Life** | Measured biological structures from the Protein Data Bank | 9 |

The screen has three columns. The left column (**Library**) lists scenes, the **Element picker** and the table **In the scene**. The centre holds the 3D view, the playback bar (**Run**, **Reset**, **Kick**, **Spark**, **Temperature**, **Thermostat**) and a chart. The right column (**Settings**) has collapsible sections: **Method**, **Orbital book** (or **Molecular orbitals**), **Look**, **World and physics**, **Interaction rules**, **Standard Model**, **Import**, **Export**, **Save and share** and **How the model works**. Four tiles across the top give the key numbers for the scene; clicking a tile opens a note that says what the number means and where it comes from.

## Solved, measured, published model, estimated

Every number on the page carries one of these labels, under the tiles and in tooltips. This is the most useful habit the tool can teach, so it is worth ten minutes in the first lesson.

| Label | Meaning | Examples on the page |
|---|---|---|
| **Solved** (or "solved here") | Calculated by the page itself, on the student's device, from a stated physical model. The model is approximate and the page says how. | An atom's orbitals, ionisation energy and outer-orbital radius; a molecule's orbitals, dipole, optimised shape and vibrations; the force between two ions (from the published electron-gas model of Gordon and Kim, with the limits listed below) |
| **Measured** | A laboratory value from the literature, shown beside the solved one so they can be compared | Measured ionisation energies, covalent radii (Cordero 2008) and electronegativities; bond lengths and angles under a molecule's name, where its label says measured (others name the method that computed them); lattice constants; melting points on the Temperature slider; atom positions in **Life** |
| **Published model** | A formula with parameters that other scientists fitted and published. Not measured, and not solved from the electrons here. Each one is named with its citation under **Forces from** | The Lennard-Jones forces for argon, the embedded-atom forces for copper, the thermochemistry model under Vibrations |
| **Estimated** | The page's own rule of thumb, flagged as such | The bond rules that let atoms react in the Sandbox; nuclear radii with no direct measurement; the stability verdicts under changed constants |
| **Overstated** | A solved number known to be too large for a stated reason | The HOMO–LUMO gap from Hartree–Fock |
| **Imported, not verified** | A structure the user brought in; the page cannot know where it came from | Anything loaded through **Import** |

Why it matters in class:

- **A simulation is not an experiment.** When the solved ionisation energy of sodium is 5.38 eV and the measured one is 5.14 eV, the measured one is the fact and the solved one is a model's answer. Students should say which they are quoting.
- **Disagreement is information.** The solved values usually follow the measured trend with an offset. Asking "does the model get the trend right? the number right? why not exactly?" is the scientific skill.
- **Different labels deserve different trust.** A reaction in the Sandbox runs on estimated bond rules. It shows the kind of thing that happens (radicals, chains, heat). It is not a source for a reaction rate. The page says this itself, and lesson 8 makes students find where.
- **The same word can mean different quantities.** The **Radius** tile shows where the outermost orbital's density peaks (solved) and, under it, the covalent radius (Cordero 2008), half a measured bond length, "a different definition of size" in the page's words. They are not expected to be equal.

## Devices, browsers and projectors

- **Any modern browser** on a laptop, desktop, Chromebook or tablet. The 3D view needs WebGL, which every current browser has; if it cannot start, the page says so and the tables and charts still work.
- **Speed varies with the device.** Atoms and molecules are solved in well under a second on a laptop. Simulations with moving atoms run faster on a newer machine, so "run for 30 seconds" gives different amounts of simulated time on different machines. The lessons therefore ask students to read the simulated time from the status line under the view (in fs or ps) where it matters. Tours whose atoms move run on simulated time instead of the clock on the wall: on a slower machine they take longer, but each caption appears at the same point of the simulation, and their cards under Tours give the simulated time they cover.
- **Lighten the load on slow machines**: in **Look**, lower **Points** (for example to 40). The physics is unchanged; only the drawing gets lighter. The **Spin** button at the top right of the view stops the slow rotation.
- **Projector**: press **Focus view** (or the F key). It hides both columns and the chart and enlarges the text in the view. **Library** or **Settings** brings one column back. In a bright room, **Export › Light background** with **Save picture** gives a printable image; the live view itself is always dark.
- **Phones** work (the layout stacks: scene list, view, picker, settings) but the lessons assume a screen at least as large as a tablet.
- **Sharing a setup**: **Save and share › Copy setup code** gives a text code that reproduces the scene and every setting; paste it under **As a code** on another machine. **Save to file** does the same as a file. This is the easiest way to put every student on the same starting point, or for a student to hand in the state they reached.
- **Collecting work**: **Export** saves a picture of the view (PNG), the chart as a table (CSV) and the scene as JSON. Each file says inside itself what the scene is and which method produced it.
- **Keyboard and access**: Tab reaches every control; the periodic table is one stop and arrow keys move inside it; the keys are listed under **Help**. The page honours the system's reduced-motion setting.

## Offline use

Copy `index.html` to each machine or to a shared drive and open it from there. It is one file of about 1.6 MB with nothing to download at run time: its typefaces, the worksheets, the teacher notes and this guide are all inside it. The only feature that uses a network is **Import › By identifier** (fetching a Protein Data Bank or PubChem entry), which no lesson needs. The same documents are plain text files in `docs/classroom`, and the printable worksheets there are single self-contained pages.

## Using the Classroom list

Under **Tours**, below the simulations, **Classroom** lists the ten lessons. Pressing one:

- loads the lesson's starting scene (the same scene a student would get from the ordinary lists),
- shows the first instruction in the caption bar under the view, with **Back**, **Next** and **End lesson**.

The instructions stay open while students load other scenes. If a tour is played during a lesson (lessons 7 and 9 suggest it), the tour takes over the bar and the lesson returns when the tour's caption is closed. **Undo** (under the table In the scene, or Ctrl + Z) takes back the last scene change. The page's instructions are the short form; the worksheets carry the tables to fill in. The lesson bar has **Worksheet** and **Teacher notes** buttons that open the lesson's printable worksheet and its teacher page with the answer key in a new tab, and **Teacher guide** under the lesson list opens this guide: everything is carried inside the page, so a single copy of `index.html` is enough. When a step names a section of the right-hand column (Orbital book, Method, World and physics), the page opens that section and outlines it for a moment.

## Known limits to tell students about

These are stated in the page under **How the model works › Known gaps**; the ones that affect the lessons:

1. **Atoms are solved with an approximate functional.** First ionisation energies miss the measured values by about a third of an electronvolt on average. One-electron atoms are exact.
2. **Molecules start on the simplest method** (restricted Hartree–Fock in the STO-3G basis set). It gets shapes and trends broadly right and numbers only roughly: water's bond angle optimises to 100.0° against the measured 104.5°, and vibration wavenumbers come out well above measured bands. **Method** offers better methods and basis sets at the cost of time. No method here is exact.
3. **Restricted Hartree–Fock cannot pull a bond apart correctly.** Stretching H₂ far beyond its bond length gives an energy that rises above that of two separate atoms. Lesson 4 keeps to the range where the curve is meaningful and says why.
4. **Partial charges are Mulliken charges**, one of several ways of sharing electrons out between atoms. In the small basis set they are sometimes misleading (lithium hydride shows almost no charge separation although its dipole is large). Lesson 5 uses molecules where they behave.
5. **Crystals are small blocks with free surfaces** (666 copper atoms, 343 salt ions) simulated for picoseconds; each run first settles for one picosecond under a firm thermostat, because the measured lattice is not quite the force model's own resting shape. Surfaces disorder below the bulk melting point and nothing can be held long enough to find a melting point. The slider's tick gives the measured melting point for comparison.
6. **Forces between ions are approximate.** They are solved from the ions' electron clouds with the published model of Gordon and Kim (1972), which was made for closed-shell atoms and ions but is not exact: a block of rock salt left to settle comes out about 1% wider than the measured crystal, and it warms a little as it settles. Up to 2,500 ions every pair is summed; above that, and with wrap-around walls, the forces between ions are faded out between 12 and 16 Å. The CsCl and CaF₂ blocks are cut to whole unit cells to stay neutral, so their opposite faces differ; no force model in the page keeps their lattice, so they are shown as still pictures of the measured structure and Run is refused, with the reason on the status line. The note under **World and physics › Forces from** says all of this in the page.
7. **Orbital energies of atoms include a tail correction.** Far from the atom the page replaces the potential by −(q+1)/r (Latter 1955). This lowers every orbital energy in the Orbital book by about 1 to 5 eV compared with the plain functional. The **Ionisation energy** tile is worked out differently, from total energies without the correction, so it is not simply minus the top orbital energy. Method › "What this includes" says so.
8. **Reactions use the page's own bond rules**: the bonds of H₂, O₂, N₂, H₂O, CH₄, NH₃, CO, CO₂, NO and HCN have measured energies and lengths, the rest are estimated. They are slow at this scale and happen at 1,500 K and above. Energy is kept exactly through every bond change, so with the Thermostat off the reaction heat stays in the gas. Treat composition counts as illustrations.
9. **Temperature moves in steps of 50 K**, including when a number is typed. Argon's interesting range (0 to 100 K) therefore has three settings.
10. **Life structures have no hydrogen atoms** (X-rays do not see them), so masses are "without hydrogen" and forces are not offered there. The virus is the exception: its file lists hydrogen atoms, placed by its authors' calculation from the other atoms.
11. **Changed constants** rescale atoms exactly for the non-relativistic model; nuclear masses and the stability verdicts are labelled estimated.

Two more things students notice:

- Changing **Spacing** on a library molecule renames it "Custom molecule", because it is no longer the measured shape. **Undo** or reloading the molecule brings the name back.
- In Atom mode, the charge set with − and + beside **Charge** is kept when another element is picked. Use the **Atoms side by side** rows (Na · Na⁺, Cl · Cl⁻) for clean comparisons, or set the charge back to 0.

## Troubleshooting

| Symptom | What to do |
|---|---|
| The view is black or says WebGL could not start | Update the browser or try another one; on managed machines hardware acceleration may be switched off. Tables and charts still work. |
| Everything is slow or the fan is loud | Lower **Look › Points**, switch **Spin** off, close other tabs. For Sandbox scenes lower **Atoms** under Sandboxes. |
| The numbers differ from the worksheet | Press the lesson again under Tours › Classroom: starting a lesson sets **Method** back to what the answer keys were recorded with (Atom: Spin-polarised and Scalar-relativistic; Molecule: Hartree–Fock and STO-3G) and says so. Five molecules (LiH, HCl, H₂S, PH₃ and SO₂) open with the 6-31G* basis set even then, because their partial charges come out with the wrong sign in STO-3G; the message on loading them says so, and STO-3G stays under Method. In Atom mode the Method section is one line until it is clicked open; its header names the treatment in use. Check also that **Standard Model** says "our universe". **Save and share › Reset every setting** restores all starting values. |
| A long calculation did not start | For a job estimated at more than 20 seconds the page asks first, under the **Optimise geometry** and **Vibrations** buttons: "Not started yet", with **Start** and **Not now**. The question stays there until it is answered. |
| **Run** is greyed for a small molecule | The method chosen under **Method** is too slow to solve the molecule again at every step. The line under Run says so and the button **Use Hartree–Fock / STO-3G** beside it switches to the quickest method. |
| A student changed something and cannot get back | **Undo** (Ctrl + Z) takes back the last eight changes. The name **Atom Terminal** at the top left returns to the start. |
| The lesson's instructions vanished | A tour is playing or its caption is still open: press **End tour** or **Close**. If **End lesson** was pressed, press the lesson again under Tours › Classroom (it reloads the starting scene). |
| A column is missing | Press **Library** or **Settings** in the top bar, or leave **Focus view**. |
| The chart is missing | Press **Show** at the right of the chart tabs. On a short window the chart starts hidden. |
| **Run** is missing or greyed | Some scenes cannot run (one atom; Life structures; the crystals CsCl, CaF₂, ZnS and SrTiO₃, which no force model in the page keeps). Where the bar shows, the status line under the view says why; for Life structures the bar is hidden and the greyed tools at the left of the view say why when pointed at. |
| "Not offered here" after pressing Vibrations | The molecule is too large for the chosen method, or a calculation is still running: the message says which. |
| Kick or Spark does nothing | They need a running scene; Spark also needs **Reactions** on. Pressing them says what is missing. |
| Downloads are blocked (some school viewers) | Use **Copy** or **Show the text** under Export. |

## Assessment ideas

- Collect a worksheet per pair, plus one exported picture with the caption strip on (**Export › Caption strip**, **Save picture**): the strip states the scene, the method and the source, so the picture documents itself.
- Ask for one sentence per number quoted: "solved here by …", "measured", "from the published model …", or "estimated". This can be marked quickly and builds the habit.
- For older students, ask for a limitation paragraph: one thing the model got wrong and the reason the page gives.

## Safety and data

The page stores settings only in the browser's local storage on that device (saved setups, the "Got it" on the first note). It makes no network requests unless a student uses **Import › Fetch**. There is nothing to sign in to.
