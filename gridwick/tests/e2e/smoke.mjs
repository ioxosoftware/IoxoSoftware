// Plays the built game in Chromium through its UI. Run with `npm run smoke`.
// CHROMIUM sets the browser to use; SHOTS sets a folder to keep screenshots in.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PerspectiveCamera, Vector3 } from 'three';
import { preview } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));
const VIEW = { width: 1280, height: 800 };
const SYSTEM_CHROMIUM = '/opt/pw-browsers/chromium';

// The game's opening camera (see CityView), to find where a tile is on screen.
const camera = new PerspectiveCamera(40, VIEW.width / VIEW.height, 0.5, 2000);
camera.position.set(13.5, 21, 18);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
function onScreen(x, y) {
  const at = new Vector3(x + 0.5 - 48, 0, y + 0.5 - 48).project(camera);
  return [((at.x + 1) / 2) * VIEW.width, ((1 - at.y) / 2) * VIEW.height];
}

const server = await preview({ root, preview: { port: 4517 }, logLevel: 'error' });
const executablePath = process.env.CHROMIUM ?? (existsSync(SYSTEM_CHROMIUM) ? SYSTEM_CHROMIUM : undefined);
const browser = await chromium.launch({ executablePath });

try {
  const page = await browser.newPage({ viewport: VIEW });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  const figure = async (name) => (await page.textContent(`[data-figure="${name}"]`)).trim();
  const number = async (name) => Number((await figure(name)).replace('−', '-').replace(/[^0-9-]/g, ''));
  const press = (name) => page.getByRole('button', { name, exact: true }).click();
  const notice = () => page.textContent('.notice');
  const stored = () => page.evaluate(() => localStorage.getItem('gridwick.save'));
  const shot = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  };
  const waitForDay = (day) => page.waitForFunction(
    (d) => Number(document.querySelector('[data-figure="day"]').textContent) >= d, day, { timeout: 60_000 },
  );
  /** Drags the picked tool from one map tile to another. */
  async function drag(from, to = from) {
    for (const tile of [from, to]) {
      const [x, y] = onScreen(...tile);
      const bare = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.tagName, [x, y]);
      assert.equal(bare, 'CANVAS', `tile ${tile} is under a panel`);
    }
    await page.mouse.move(...onScreen(...from));
    await page.mouse.down();
    await page.mouse.move(...onScreen(...to), { steps: 8 });
    await page.mouse.up();
  }
  async function use(tab, tool, from, to) {
    await press(tab);
    await page.click(`button[data-tool="${tool}"]`);
    await drag(from, to);
  }

  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('[data-figure="funds"]');
  // Opening and leaving keeps nothing, even once some days have passed.
  await waitForDay(2);
  await page.reload();
  await page.waitForSelector('[data-figure="funds"]');
  assert.equal(await stored(), null, 'an untouched city was saved');
  await press('Pause');
  const startFunds = await number('funds');
  assert.ok(await page.isVisible('.guide'), 'the getting-started card is shown');
  await press('Got it');
  assert.ok(!await page.isVisible('.guide'));

  // Placing something away from any road says so.
  await use('Utilities', 'building:wind-turbine', [42, 44]);
  assert.match(await notice(), /Wind Turbine has no road/);
  page.once('dialog', (dialog) => dialog.accept());
  await press('New city');
  await use('Roads', 'road:street', [42, 48], [44, 48]);
  // A road built while paused survives a reload.
  await page.reload();
  await page.waitForSelector('[data-figure="funds"]');
  await press('Pause');
  // A day may pass before the pause, taking a little upkeep.
  assert.ok(Math.abs(await number('funds') - (startFunds - 30)) <= 1, 'the paused road survived the reload');
  assert.ok(!await page.isVisible('.guide'), 'the card stays closed');
  page.once('dialog', (dialog) => dialog.accept());
  await press('New city');

  // The middle 16 by 16 tiles of the map (40 to 55) are always land.
  await use('Roads', 'road:street', [42, 48], [53, 48]);
  assert.equal(await number('funds'), startFunds - 120, 'twelve tiles of street were charged');
  await use('Utilities', 'building:wind-turbine', [42, 47]);
  await use('Utilities', 'building:water-pump', [43, 47]);
  assert.equal(await number('funds'), startFunds - 1520, 'the turbine and pump were charged');
  await use('Zones', 'zone:res', [42, 49], [49, 49]);
  await use('Zones', 'zone:ind', [50, 49], [53, 49]);
  await use('Zones', 'zone:com', [49, 47], [53, 47]);

  await press('3×');
  await page.waitForFunction(
    () => Number(document.querySelector('[data-figure="residents"]').textContent.replace(/,/g, '')) > 0,
    null, { timeout: 60_000 },
  );
  await waitForDay(12);
  await press('Pause');
  await shot('town');

  // Save, reload, let the city move on, and Load it back.
  await press('Save');
  assert.match(await notice(), /City saved/);
  const saved = { day: await number('day'), funds: await figure('funds') };
  assert.ok(saved.day < 27, 'too close to the next autosave for the check below');
  await page.reload();
  await page.waitForSelector('[data-figure="funds"]');
  await waitForDay(saved.day + 2);
  await press('Pause');
  page.once('dialog', (dialog) => dialog.accept());
  await press('Load');
  assert.match(await notice(), /City loaded/);
  assert.deepEqual({ day: await number('day'), funds: await figure('funds') }, saved);
  assert.ok(await number('residents') > 0, 'residents came back with the save');
  assert.match(await page.textContent('[data-resource="power"]'), /Power\d+ \/ 40/);

  /** Presses New city, leaves the question open for a while, then says no. */
  async function declineNewCity(waitMs = 0) {
    let message = '';
    page.once('dialog', async (dialog) => {
      message = dialog.message();
      await sleep(waitMs);
      await dialog.dismiss();
    });
    await press('New city');
    return message;
  }

  // Time spent looking at the question is not played afterwards. The day is read in the page,
  // as the question is asked and shortly after, so that the test's own delays do not count.
  await page.evaluate(() => {
    const ask = window.confirm.bind(window);
    const day = () => Number(document.querySelector('[data-figure="day"]').textContent);
    window.confirm = (message) => {
      const asked = day();
      const answer = ask(message);
      setTimeout(() => { window.dayJump = day() - asked; }, 200);
      window.confirm = ask;
      return answer;
    };
  });
  await press('3×');
  assert.match(await declineNewCity(3000), /autosave will replace the old save/);
  const jump = await (await page.waitForFunction(() => window.dayJump !== undefined && [window.dayJump])).jsonValue();
  assert.ok(jump[0] <= 1, `${jump[0]} days passed while the question was open`);

  // A save that cannot be read turns autosave off, so it survives past the next autosave day.
  await press('Pause');
  await page.evaluate(() => localStorage.setItem('gridwick.save', 'not a city'));
  await press('Load');
  assert.match(await notice(), /damaged.*[Aa]utosave is off/);
  const message = await declineNewCity();
  assert.doesNotMatch(message, /autosave/i);
  await press('3×');
  await waitForDay(31);
  assert.equal(await stored(), 'not a city', 'autosave overwrote the unreadable save');

  // Saving by hand turns autosave back on.
  await press('Save');
  assert.match(await declineNewCity(), /autosave will replace the old save/);

  await shot('end');
  assert.deepEqual(errors, [], 'the page logged errors');
  console.log('smoke: ok');
} finally {
  await browser.close();
  await server.close();
}
