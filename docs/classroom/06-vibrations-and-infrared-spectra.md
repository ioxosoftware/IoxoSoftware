# Lesson 6 · Vibrations and infrared

**Ages** 16 to 19 and first-year university · **Time** 50 minutes · **Mode** Molecule · **In the page** Tours › Classroom › 6 · Vibrations and infrared · **Worksheet** [print/06-vibrations-and-infrared-spectra.html](print/06-vibrations-and-infrared-spectra.html)

Starting scene: a carbon dioxide molecule, with the Infrared spectrum chart under the view (empty until Vibrations is pressed).

## Learning objectives

Students will be able to:

1. Describe the vibrations of a small molecule as stretches and bends, and count them (3N − 5 for a linear molecule of N atoms, 3N − 6 otherwise).
2. State that a vibration absorbs infrared light only if it changes the molecule's dipole moment.
3. Read a simple infrared spectrum: position in wavenumbers (cm⁻¹), strength of each line.
4. Explain why CO₂ and H₂O absorb infrared radiation while N₂ and O₂ do not.
5. Distinguish a computed harmonic spectrum from a measured one.

## Prior knowledge

Molecular shape and polarity (lesson 5); a bond behaves like a spring (lesson 4); the electromagnetic spectrum and wavenumber as 1 / wavelength.

## Where the numbers come from

| On the page | Label |
|---|---|
| Wavenumbers, infrared strengths, periods | solved here: harmonic vibrations from second derivatives of the energy, for the method and basis set named in the table header and the chart legend. The page adds that it checked this calculation against PySCF, an independent quantum-chemistry program, for the same method, basis set and geometry (0.5 cm⁻¹, 0.3 km/mol). For a density functional such as B3LYP that holds on the same integration grid; the grid the page uses is coarser than a converged one, which moves those frequencies by up to about 3 cm⁻¹. |
| The curve on the chart | each computed line drawn 20 cm⁻¹ wide, "a display choice" |
| The swinging motion | the computed mode, exaggerated by the factor under **Swing shown** |
| Zero-point energy, entropy and the rest under the table | published model (ideal gas, rigid rotor, harmonic oscillator; McQuarrie 1976) fed with the solved frequencies |

There are **no measured infrared bands** on the page. The page says: "Measured bands differ, usually lying lower: real bonds are anharmonic and the method is approximate." If you want the comparison, bring measured band positions from your own data book.

## Activity

**Step 1 · Compute (5 min).** Under **Method** press **Vibrations**. A progress line reads "optimising", then "vibrations · second derivatives …". After a few seconds the molecule has its resting shape for this method (C–O 1.160 → 1.188 Å), a **Vibrations** table appears under Method, and the chart fills in. The message reads "Vibrations found: 4 modes."

**Step 2 · The table (8 min).** Columns: **Mode**, **cm⁻¹**, **Infrared** (strength in km/mol) and **Period** (the time of one swing). Recorded for CO₂: 566 (strength 34.0), 566 (34.0), 1,435 (0.0), 2,535 (342.0). Click a row: the nuclei swing along that mode and a note says, for example, "One swing takes … s here and 13.2 fs in reality." **Swing shown** ×1, ×3, ×10 sets the exaggeration; **Stop** ends the motion.

**Step 3 · Name the modes (10 min).** Students watch each mode and name it. The two at 566 cm⁻¹ are the same bend in two perpendicular planes. 1,435 is the symmetric stretch: both oxygens move out together and back, the carbon stays still. 2,535 is the asymmetric stretch: one bond lengthens while the other shortens and the carbon moves. Ask which has strength 0.0 and what its motion does to the balance of charge.

**Step 4 · The spectrum (7 min).** The **Infrared spectrum** chart has wavenumber on the horizontal axis, high values on the left as chemists draw it, and absorption vertically. Two features appear: a strong line at 2,535 and a weaker one at 566 (two modes on top of each other). At 1,435 the curve stays flat: only a small marker shows that a mode exists there. Click a line or marker to start its vibration. Read the legend: "harmonic, unscaled".

**Step 5 · Two more molecules (12 min).** Load **N₂** and press **Vibrations**: one mode at 2,669 cm⁻¹ with strength 0.0, and the chart says no infrared absorption is predicted. Load **H₂O** and press **Vibrations**: three modes, 2,170 (7.2), 4,140 (44.3), 4,391 (30.0): a bend and two stretches, all active.

**Step 6 · Method matters (8 min).** With water loaded choose **B3LYP** and **6-31G\*** under Method and press **Vibrations** again (the page estimates about 8 s; it took 14 s on the authors' test machine). Recorded: 1,710 (75.9), 3,728 (1.7), 3,848 (19.6). Every wavenumber fell, the stretches by about 400 to 550 cm⁻¹. Set Method back to **Hartree–Fock** and **STO-3G**.

## Questions

1. How many vibrations do CO₂, N₂ and H₂O have? Check each against 3N − 5 or 3N − 6.
2. Describe the motion of each CO₂ mode in a sketch with arrows.
3. Which CO₂ mode has zero infrared strength? Explain using the dipole moment.
4. CO₂ has no dipole moment (lesson 5), yet it absorbs infrared light. How?
5. Why does N₂ absorb no infrared light? What about O₂?
6. Air is mostly N₂ and O₂ with a little CO₂ and H₂O. Which of these gases can absorb the infrared radiation given off by the warm ground? What is this effect called?
7. Stretches have higher wavenumbers than bends in both CO₂ and H₂O. Suggest why.
8. The period of the 2,535 cm⁻¹ mode is 13.2 fs. Check this from frequency = speed of light × wavenumber.
9. Water's three wavenumbers changed by hundreds of cm⁻¹ when the method changed. Which set should you quote, and how?

## Answer key

Recorded values:

| Molecule, method | Mode | cm⁻¹ | Infrared, km/mol | Period, fs | Motion |
|---|---|---|---|---|---|
| CO₂, Hartree–Fock / STO-3G | 1, 2 | 566 | 34.0 each | 58.9 | bend (two directions) |
| | 3 | 1,435 | 0.0 | 23.2 | symmetric stretch |
| | 4 | 2,535 | 342.0 | 13.2 | asymmetric stretch |
| N₂, Hartree–Fock / STO-3G | 1 | 2,669 | 0.0 | 12.5 | stretch |
| H₂O, Hartree–Fock / STO-3G | 1 | 2,170 | 7.2 | 15.4 | bend |
| | 2 | 4,140 | 44.3 | 8.06 | symmetric stretch |
| | 3 | 4,391 | 30.0 | 7.6 | asymmetric stretch |
| H₂O, B3LYP / 6-31G\* | 1 | 1,710 | 75.9 | 19.5 | bend |
| | 2 | 3,728 | 1.7 | 8.95 | symmetric stretch |
| | 3 | 3,848 | 19.6 | 8.67 | asymmetric stretch |

1. CO₂: 4 = 3 × 3 − 5 (linear). N₂: 1 = 3 × 2 − 5. H₂O: 3 = 3 × 3 − 6 (bent).
2. Bend: carbon one way, both oxygens the other, across the axis. Symmetric stretch: oxygens out and in together. Asymmetric stretch: both oxygens one way along the axis, carbon the other.
3. The symmetric stretch (1,435 cm⁻¹). The two C=O bond dipoles stay equal and opposite throughout, so the molecule's dipole stays zero: nothing for the light's electric field to push on.
4. A permanent dipole is not needed. The bend and the asymmetric stretch make the molecule lopsided for part of each swing, so its dipole changes as it vibrates, and that is what absorbs.
5. Its only vibration stretches a bond between two identical atoms, and the dipole stays zero throughout. The same holds for O₂ and any molecule of two identical atoms.
6. CO₂ and H₂O absorb; N₂ and O₂ do not. The greenhouse effect.
7. Stretching a bond works directly against the strong bond "spring"; bending changes an angle, which is a softer motion. A stiffer spring vibrates faster.
8. f = 2.998 × 10¹⁰ cm/s × 2,535 cm⁻¹ = 7.60 × 10¹³ Hz; period = 1/f = 1.32 × 10⁻¹⁴ s = 13.2 fs.
9. Neither is "the" answer. Quote the measured band if you want the molecule's property; quote a computed value together with its method and the word harmonic. The better method is closer to experiment, and both lie above it, as the page warns.

More recorded values for class use (Hartree–Fock / STO-3G): HCl 3,374 (27.9) (HCl opens with the 6-31G* basis set, as the message on loading it says, so choose STO-3G under Method first for this value); HF 4,477 (38.2); CO 2,462 (40.9); H₂ 5,479 (0.0); NH₃ six modes: 1,412 (80.9), 2,076 twice (1.7), 3,832 (8.0), 4,107 twice (5.0); CH₄ nine modes: 1,676 three times (6.6), 1,904 twice (0.0), 3,523 (0.0), 3,784 three times (0.5).

## Common misconceptions

- **"Molecules are rigid."** Every molecule vibrates, even at absolute zero: the table under the modes lists a zero-point energy (30.5 kJ/mol for CO₂ with this method).
- **"Only polar molecules absorb infrared."** CO₂ and CH₄ are non-polar and absorb strongly. What matters is whether the dipole changes during the vibration.
- **"The computed spectrum is what a spectrometer would show."** It is a set of harmonic lines for one isolated molecule with one method. A measured spectrum has shifted positions, overtones, rotational structure and broadening. The 20 cm⁻¹ width on the chart is a drawing choice.
- **"The molecule on screen is really moving that much."** The swing is exaggerated (×3 to begin with) and slowed by a factor of about 10¹⁴: one swing takes about a second on screen and femtoseconds in reality. The note under the table states both.
- **"Greenhouse gases trap heat because they are heavy or dense."** It is their infrared-active vibrations.

## Extension tasks

- **Methane.** Load CH₄ and press Vibrations: nine modes in four groups. Which groups are infrared-active? Methane is a strong greenhouse gas.
- **Mass and frequency.** Compare HF (4,477) and HCl (3,374), and H₂ (5,479). Light atoms on stiff bonds vibrate fastest. Sketch the argument from a mass on a spring.
- **Bond order.** Compare N₂ (2,669, triple bond) with O₂ (2,088, double bond) and F₂ (1,678, single bond) after computing them; all three have infrared strength 0.0. What does the wavenumber say about bond stiffness?
- **Thermochemistry (university).** With a spectrum computed, move the **Temperature** slider and watch the entropy and heat capacity under the table change. Read the note: which model produces these numbers, and what does it leave out?
- **Export.** **Export › Chart as CSV** saves the spectrum; overlay a measured spectrum from a database in a spreadsheet.
- **Functional groups.** Compute methanol (CH₃OH, twelve modes from 399 to 4,228 cm⁻¹) and formaldehyde (H₂CO, six modes from 1,279 to 3,645 cm⁻¹). Find the O–H stretch in one and the C=O stretch in the other by clicking lines and watching which atoms move. This is how infrared spectroscopy identifies groups.

## Limits to mention

Harmonic only; no overtones, no rotation, one molecule in a vacuum. With MP2 the page gives frequencies without infrared strengths. Larger molecules or larger basis sets take longer; the page estimates the wait before starting and can be cancelled.
