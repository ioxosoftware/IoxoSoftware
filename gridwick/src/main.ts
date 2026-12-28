import { basePack } from './content/base';
import { createRegistry } from './content/registry';
import { advance, type Speed } from './loop';
import { CityView } from './render/scene';
import { loadFromStorage, saveToStorage } from './save/storage';
import { createCity, type City } from './sim/city';
import { stats, tick } from './sim/tick';
import { mountHud, REFUSALS } from './ui/hud';
import { attachInput } from './ui/input';
import { mountToolbar } from './ui/toolbar';

const MAP_SIZE = 96;
const AUTOSAVE_DAYS = 30;

const LOAD_FAILURES = {
  corrupt: 'The saved city is damaged and could not be loaded.',
  'newer-version': 'The saved city is from a newer version of Gridwick.',
  'missing-pack': 'The saved city needs an expansion pack that is not installed.',
};
const AUTOSAVE_OFF = 'Autosave is off until you press Save.';
const BLOCKED = 'This browser is blocking storage, so cities cannot be saved or loaded here.';

/** The browser's storage, or null if it refuses even to be read. */
function openStorage(): Storage | null {
  try {
    window.localStorage.getItem('gridwick.probe');
    return window.localStorage;
  } catch {
    return null;
  }
}

function start(): void {
  const reg = createRegistry([basePack]);
  const canvas = document.body.appendChild(document.createElement('canvas'));
  let view: CityView;
  try {
    view = new CityView(canvas, reg);
  } catch (error) {
    console.error(error);
    const message = document.createElement('p');
    message.className = 'fatal';
    message.textContent = 'Gridwick needs WebGL to draw the city, and this browser could not start it. '
      + 'Try turning on hardware acceleration, or use a current desktop browser.';
    document.body.replaceChildren(message);
    return;
  }

  const freshCity = () => createCity(MAP_SIZE, Date.now() >>> 0);
  const storage = openStorage();
  const loaded = storage && loadFromStorage(storage, reg);
  let city: City = loaded?.ok ? loaded.city : freshCity();
  // A save that could not be read is not overwritten until the player asks for it.
  let autosave = !loaded || loaded.ok;
  let speed: Speed = 1;
  let acc = 0;
  let toolId = '';
  /** When the last frame ran: time since then has not been played yet. */
  let last = performance.now();

  const save = (): boolean => storage !== null && saveToStorage(storage, city, reg);

  /** Shows the city as it now is. */
  const redraw = () => {
    view.sync(city);
    hud.update(city, stats(city, reg));
    input.refresh(true);
  };

  const replaceCity = (next: City) => {
    input.cancel();
    city = next;
    acc = 0;
    redraw();
  };

  const hud = mountHud(document.body, reg, {
    speed(next) {
      speed = next;
      hud.setSpeed(speed);
    },
    tax(rate) {
      city.taxRate = rate;
      hud.update(city, stats(city, reg));
    },
    save() {
      if (!storage) return hud.say(BLOCKED);
      if (!save()) return hud.say('Could not save: browser storage is full or blocked.');
      autosave = true;
      hud.say('City saved.');
    },
    load() {
      if (!storage) return hud.say(BLOCKED);
      const result = loadFromStorage(storage, reg);
      if (!result) return hud.say('There is no saved city yet.');
      if (!result.ok) {
        // As at startup: what could not be read is left as it is.
        autosave = false;
        return hud.say(`${LOAD_FAILURES[result.reason]} ${AUTOSAVE_OFF}`);
      }
      autosave = true;
      replaceCity(result.city);
      hud.say('City loaded.');
    },
    newCity() {
      const after = autosave && storage ? ', and autosave will replace the old save' : '';
      const confirmed = window.confirm(`Start a new city? Anything unsaved is lost${after}.`);
      // The game stood still while the question was open, so that time is not played.
      last = performance.now();
      if (confirmed) replaceCity(freshCity());
    },
  });

  const input = attachInput(canvas, {
    view,
    reg,
    city: () => city,
    tool: () => toolId,
    done(result) {
      if (!result.ok) return hud.say(REFUSALS[result.reason]);
      redraw();
    },
  });
  mountToolbar(document.body, reg, (id) => {
    toolId = id;
    input.cancel();
  });

  hud.setSpeed(speed);
  redraw();
  if (!storage) hud.say(BLOCKED);
  else if (loaded && !loaded.ok) {
    hud.say(`${LOAD_FAILURES[loaded.reason]} A new city was started. ${AUTOSAVE_OFF}`);
  }

  const frame = (now: number) => {
    // A frame's time can be before `last`: at the start, and after a question that was
    // asked as the frame began. The clock must not go back, or that time is counted later.
    const dt = Math.max(0, now - last);
    last = Math.max(last, now);
    const due = advance(acc, dt, speed);
    acc = due.acc;
    for (let i = 0; i < due.days; i++) {
      tick(city, reg);
      view.sync(city);
      if (autosave && storage && city.day % AUTOSAVE_DAYS === 0 && !save()) {
        hud.say('Autosave failed: browser storage is full or blocked.');
      }
    }
    if (due.days > 0) hud.update(city, stats(city, reg));
    input.refresh(due.days > 0);
    view.frame(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start();
