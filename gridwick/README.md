# Gridwick

A small, free city builder that runs in a desktop browser. Draw roads, zone land, keep the
lights and taps on, and watch the town fill up. All art is drawn by code. There is no server
and no account: your city is saved in the browser.

## Running it

You need Node.js 22 or newer and a browser with WebGL.

```sh
cd gridwick
npm install
npm run dev       # play at the address it prints
```

`npm run build` writes static files to `dist/`. Serve that folder with any web server
(`npx vite preview` will do). Opening `dist/index.html` straight from disk does not work.

## Controls

| Action | Control |
| --- | --- |
| Use the picked tool | Left button: press, drag to size, release |
| Cancel a drag | Escape |
| Move the view | W, A, S, D, or drag with the middle button |
| Turn and tilt | Drag with the right button |
| Zoom | Mouse wheel |

Pick tools from the box at the top left. The bar at the bottom has Pause, 1× (a day each
second), 3×, the tax rate, Save, Load, New city and Help. Green or red marks show whether the
tool can be used where you point.

On the right are the demand bars, the supply panel (how much of each resource is used and
made, marked when short or when none is spare) and, until you close it, a getting-started
card. Help brings the card back. A notice tells you when something you place has no road
beside it or cannot get enough supply.

The game also saves by itself every 30 days, and when you close, reload or switch away from
the tab after changing something. There is one save slot, so these replace a city you saved
by hand. Load and New city ask before dropping the city on screen. If the saved city
cannot be read, autosave stays off until you press Save, so the old save is not overwritten.

## Getting a town going

1. Draw a street.
2. Place a wind turbine and a water pump touching it. Power and water travel along roads,
   so anything that makes or uses them must be beside a connected road.
3. Zone residential and industrial beside the street. Add commercial as people arrive.
4. Press 3×. Buildings appear on zoned land that has a road, power, water and demand.

One turbine and one pump carry about 18 buildings. Add more as you grow.

The demand bars show what is wanted (right of the middle) and what there is too much of
(left). People move in when their home is happy enough: give them jobs and services, avoid
heavy traffic (avenues carry more than streets), and go easy on tax: the less happy a home
is, the fewer people stay in it. Services cost money every day, so add them as income allows. Upkeep is paid even into debt, and while in debt
you cannot buy anything.

## Not in this version

- No bridges or tunnels: you cannot build over water.
- No music or sound.
- No public transport.
- None of the other expansion-style features: districts and policies, terrain shaping,
  disasters, seasons and weather, tourism, specialised industry, campuses, nightlife,
  airports and harbours, or visual themes.
- No touch or phone controls, multiplayer or user mods.

## Adding a content pack

Roads, zones, resources, buildings and simulation systems all come from content packs. The
base game is one (`src/content/base.ts`); the types are in `src/content/types.ts`.

```ts
// src/content/gardens.ts
import type { ContentPack } from './types';

export const gardensPack: ContentPack = {
  id: 'gardens',
  version: 1,
  buildings: [
    {
      id: 'allotments', name: 'Allotments', category: 'service', size: [2, 2],
      cost: 500, upkeep: 4, produces: {}, consumes: { water: 4 }, residents: 0, jobs: 2,
      coverage: { radius: 7, bonus: 6 }, model: { color: 0x7a9a3c, height: 0.2, shape: 'garden' },
    },
  ],
};
```

Then add it where the registry is made, in `src/main.ts`:

```ts
const reg = createRegistry([basePack, gardensPack]);
```

The new building is now in the toolbar. Things to know:

- A pack may also add `resources`, `zones`, `roads` and `systems`. Ids must be unique
  across all packs.
- `category` is `zoned` (grows by itself on its `zone`), `utility` or `service`.
- A new zone needs at least one zoned building, and a new resource something that makes it.
- `model.shape` is one of the shapes listed as `ModelShape`.
- A system is `{ id, run(city, reg) }`. Systems run once a day, in pack order, after the
  base game's. It may keep JSON data in `city.ext['<pack id>']`, which is saved.
- A save lists the packs it was made with and will not load without them. Raise `version`
  when a pack changes, and keep old ids so that old saves still load.
- `src/content`, `src/sim` and `src/save` must not import `three` or use the page.

## Tests

```sh
npm test          # unit tests
npm run smoke     # build, then play the game in Chromium through its UI
```

The smoke test needs a Chromium. It uses `/opt/pw-browsers/chromium` if that exists,
otherwise Playwright's own (`npx playwright install chromium`). Set `CHROMIUM` to use
another, or `SHOTS=<folder>` to keep screenshots.
