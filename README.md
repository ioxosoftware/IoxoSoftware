# Atom Terminal

An interactive 3D atom, molecule and particle simulator that runs entirely in the browser, laid out like a trading terminal.

- `index.html` is the built, self-contained page. Open it directly in a browser.
- `src/page.html` is the page source (markup, styles, UI and rendering code).
- `solver.js` solves a single atom or ion (self-consistent Kohn-Sham LDA on a radial grid).
- `mol.js` solves small molecules (restricted Hartree-Fock, STO-3G) and runs their quantum dynamics.
- `gk.js` computes pair forces between atoms from their electron clouds (Gordon-Kim model).
- `src/data.js` holds per-element reference data and precomputed values.
- `build.py` assembles the pieces into `index.html`.

A three-minute showcase video of the main view is in `demo/atom-terminal-showcase.mp4`.

Layout: the Library (left) loads simulations, molecules, crystals and sandboxes; playback controls sit under the view; settings (right) are grouped into collapsible sections.

Build:

```bash
python3 build.py
```
