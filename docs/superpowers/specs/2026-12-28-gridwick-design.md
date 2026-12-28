# Gridwick (working title): design

## Intent
A free city builder in the genre of Cities: Skylines that runs in one web page.
It is an original game: own name, art, look, maps and music. Nothing is copied.
Large amounts of expansion content will follow, so the first version must be
built to take it.

## First version
- **See:** an angled 3D view of a map with land and water; pan, rotate, zoom.
- **Do:** draw roads; zone residential, commercial and industrial beside them;
  place power plants, water pumps and a few services.
- **Happens:** buildings grow where zones have road access, power and water.
  Residents travel to jobs and shops; cars show where roads are clogged.
- **Challenge:** taxes and upkeep set the budget, demand bars show what the city
  needs, unhappy residents leave.
- **Save:** in the browser, no account.

## Built for expansion
Cities: Skylines gains much of its breadth from paid expansions. The kinds of
breadth we expect to add later, all as original content: public transport,
districts and policies, terrain shaping, disasters, seasons and weather, parks
and tourism, specialised industry, education campuses, nightlife, airports and
harbours, map and building themes.

So from the first version:
- Roads, zones, buildings and services are data entries, not special cases in code.
- The simulation is separate systems that run in a fixed order; a pack can add one.
- Resources a building needs or makes (power, water, ...) are a list, not fixed fields.
- The toolbar and panels are generated from the loaded content.
- The base game is itself the first content pack, so the path is used from day one.
- Save files carry a version and the list of packs, and old saves keep loading.

## Non-goals (first version)
Matching Cities: Skylines feature for feature; the later content above; accounts,
servers, multiplayer; phone-first controls; user mods.

## Anti-goals
Copying another game's assets. A version that needs core rewrites to add content.
Anything paid.

## Constraints
Runs in a current desktop browser, static files only, no server.

## Approaches
1. Canvas 2D isometric: smallest, but no true rotation; rejected.
2. **Three.js with a simulation that has no rendering code (chosen):** real 3D,
   little to maintain, the simulation is testable without a browser.
3. A full game engine exported to web: heavier download and tooling; rejected.

## The how (builder's calls)
TypeScript, Vite, Three.js, Vitest. Lives in `gridwick/`; the existing Atom
Terminal files are not touched. Models and sound are generated in code or made
for this project.

## Left to the builder
Map size, numbers for balance, visual style, UI layout.
