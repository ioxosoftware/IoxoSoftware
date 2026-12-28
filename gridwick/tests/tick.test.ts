import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import { buildRoad, bulldoze, linePath, placeBuilding, zoneTiles } from '../src/sim/actions';
import { addBuilding, createCity, type City } from '../src/sim/city';
import { commuteSystem } from '../src/sim/commute';
import { demandSystem } from '../src/sim/demand';
import { economySystem } from '../src/sim/economy';
import { happinessSystem } from '../src/sim/happiness';
import { stats, tick } from '../src/sim/tick';
import { utilitiesSystem } from '../src/sim/utilities';

const reg = createRegistry([basePack]);

function dryCity(seed = 1): City {
  const city = createCity(32, seed);
  city.water.fill(0);
  return city;
}
const at = (city: City, x: number, y: number) => y * city.size + x;
const row = (y: number, from: number, to: number) => linePath({ x: from, y }, { x: to, y });
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

function run(city: City, days: number): void {
  for (let day = 0; day < days; day++) tick(city, reg);
}

/** One road with power and water, homes and industry below it and shops above. */
function town(seed = 1): City {
  const city = dryCity(seed);
  buildRoad(city, reg, 'street', row(10, 0, 20));
  placeBuilding(city, reg, 'wind-turbine', 0, 9);
  placeBuilding(city, reg, 'water-pump', 1, 9);
  zoneTiles(city, reg, 'res', row(11, 0, 9));
  zoneTiles(city, reg, 'ind', row(11, 10, 14));
  zoneTiles(city, reg, 'com', row(9, 10, 14));
  return city;
}

/** A powered road along y=10, for buildings placed by hand below it. */
function street(): City {
  const city = dryCity();
  buildRoad(city, reg, 'street', row(10, 0, 20));
  placeBuilding(city, reg, 'wind-turbine', 0, 9);
  placeBuilding(city, reg, 'water-pump', 1, 9);
  return city;
}

function add(city: City, id: string, x: number, y: number, residents = 0) {
  const building = addBuilding(city, reg.buildings.get(id)!, x, y);
  building.residents = residents;
  return building;
}

/** One day of everything but growth, so that only the hand-placed buildings exist. */
function day(city: City): void {
  for (const system of [utilitiesSystem, commuteSystem, happinessSystem]) system.run(city, reg);
}

describe('tick', () => {
  it('runs the base systems in order and counts the day', () => {
    expect(reg.systems.map((s) => s.id)).toEqual(
      ['utilities', 'growth', 'commute', 'happiness', 'demand', 'economy'],
    );
    const city = dryCity();
    run(city, 3);
    expect(city.day).toBe(3);
  });

  it('grows a small serviced town that works and stays solvent', () => {
    const city = town();
    run(city, 60);
    const now = stats(city, reg);
    expect(now.population).toBeGreaterThan(20);
    expect(now.employed).toBeGreaterThan(0);
    expect(now.jobs).toBeGreaterThanOrEqual(now.employed);
    expect(now.income).toBeGreaterThan(now.expenses);
    expect(sum(city.load)).toBeGreaterThan(0);
    const money = city.money;
    run(city, 30);
    expect(city.money).toBeGreaterThan(money);
  });

  it('can comfortably afford one of each service with one small town', () => {
    const city = town();
    buildRoad(city, reg, 'street', row(15, 0, 20));
    buildRoad(city, reg, 'street', linePath({ x: 20, y: 11 }, { x: 20, y: 14 }));
    for (const [i, id] of ['clinic', 'school', 'police', 'fire'].entries()) {
      placeBuilding(city, reg, id, i * 3, 13);
    }
    // Enough power and water for the services as well as the town.
    placeBuilding(city, reg, 'wind-turbine', 2, 9);
    placeBuilding(city, reg, 'water-pump', 3, 9);
    run(city, 60);
    const now = stats(city, reg);
    expect(now.income).toBeGreaterThan(now.expenses * 1.3);
  });

  it('is identical for two runs with one seed', () => {
    const a = town(5);
    const b = town(5);
    run(a, 60);
    run(b, 60);
    expect(a).toEqual(b);
  });

  it('drops employment to nothing within a day of the road being bulldozed', () => {
    const city = town();
    run(city, 60);
    bulldoze(city, row(10, 0, 20));
    run(city, 1);
    expect(stats(city, reg).employed).toBe(0);
    expect(sum(city.load)).toBe(0);
    expect([...city.buildings.values()].every((b) => b.workers === 0)).toBe(true);
  });

  it('loses population under a punishing tax rate', () => {
    const city = town();
    run(city, 60);
    const before = stats(city, reg).population;
    city.taxRate = 0.29;
    run(city, 10);
    expect(stats(city, reg).population).toBeLessThan(before);
  });

  it('keeps running in debt, but refuses to build', () => {
    const city = town();
    run(city, 30);
    city.money = -500;
    expect(buildRoad(city, reg, 'street', row(20, 0, 3))).toEqual({ ok: false, reason: 'money' });
    run(city, 1);
    expect(city.day).toBe(31);
  });
});

describe('residents', () => {
  it('moves two a day into a supplied, content home up to its size', () => {
    const city = street();
    const home = add(city, 'house', 2, 11);
    add(city, 'workshop', 3, 11);
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) {
      day(city);
      seen.push(home.residents);
    }
    expect(seen).toEqual([2, 4, 6, 6]);
  });

  it('moves nobody into an unsupplied home', () => {
    const city = street();
    const home = add(city, 'house', 2, 20);
    day(city);
    day(city);
    expect(home.residents).toBe(0);
    expect(home.happiness).toBeCloseTo(0.3);
  });

  it('moves two a day out of a miserable home', () => {
    const city = street();
    const home = add(city, 'house', 2, 20, 6);
    day(city);
    expect(home.happiness).toBeLessThan(0.3);
    day(city);
    expect(home.residents).toBe(4);
  });
});

describe('leaving', () => {
  /** Six residents in a supplied home with work and no services, after they settle at a tax rate. */
  function stayingAt(taxRate: number): number {
    const city = street();
    const home = add(city, 'house', 5, 11, 6);
    add(city, 'workshop', 2, 11);
    city.taxRate = taxRate;
    for (let i = 0; i < 10; i++) day(city);
    return home.residents;
  }

  it('empties homes by degrees as tax rises, with no cliff', () => {
    const rates = Array.from({ length: 21 }, (_, i) => (9 + i) / 100);
    const staying = rates.map(stayingAt);
    expect(staying[0]).toBe(6);
    expect(staying.at(-1)).toBe(0);
    for (let i = 1; i < staying.length; i++) {
      expect(staying[i - 1] - staying[i]).toBeGreaterThanOrEqual(0);
      expect(staying[i - 1] - staying[i]).toBeLessThanOrEqual(2);
    }
    expect(stayingAt(0.19)).toBeGreaterThan(0);
    expect(stayingAt(0.19)).toBeLessThan(6);
    expect(stayingAt(0.2)).toBeGreaterThan(0);
  });
});

describe('commute', () => {
  it('sends half the residents to work and loads every tile on the way', () => {
    const city = street();
    const home = add(city, 'house', 3, 11, 6);
    const work = add(city, 'workshop', 7, 11);
    home.happiness = 0.4; // Nobody moves in or out.
    utilitiesSystem.run(city, reg);
    // Without the producers' own jobs, which are nearer.
    for (const b of city.buildings.values()) if (b.y === 9) b.supplied = false;
    commuteSystem.run(city, reg);
    expect(work.workers).toBe(3);
    expect(home.employed).toBe(3);
    expect(row(10, 3, 7).map((t) => city.load[at(city, t.x, t.y)])).toEqual([3, 3, 3, 3, 3]);
    expect(sum(city.load)).toBe(15);
  });

  it('fills the nearest jobs by road first and never overfills them', () => {
    const city = street();
    const homes = [2, 3, 4].map((x) => add(city, 'house', x, 11, 6));
    const far = add(city, 'workshop', 12, 11);
    const near = add(city, 'shop', 6, 11);
    for (const home of homes) home.happiness = 0.4;
    // The turbine and pump give one job each, beside tiles 0 and 1.
    for (const b of city.buildings.values()) if (b.y === 9) b.supplied = false;
    for (const b of [...homes, far, near]) b.supplied = true;
    commuteSystem.run(city, reg);
    expect(near.workers).toBe(4);
    expect(far.workers).toBe(5);
    expect(homes.map((h) => h.employed)).toEqual([3, 3, 3]);
  });
});

describe('happiness', () => {
  it('is raised by a supplied park in range, once however many there are', () => {
    const city = street();
    const home = add(city, 'house', 5, 11);
    add(city, 'workshop', 2, 11); // Work for everyone, so only the thing under test counts.
    day(city);
    expect(home.happiness).toBeCloseTo(0.6);
    add(city, 'park', 6, 11);
    day(city);
    expect(home.happiness).toBeCloseTo(0.68);
    add(city, 'park', 7, 11);
    day(city);
    expect(home.happiness).toBeCloseTo(0.68);
  });

  it('ignores a service out of range and caps the total bonus', () => {
    const city = street();
    const home = add(city, 'house', 5, 11);
    add(city, 'workshop', 2, 11); // Work for everyone, so only the thing under test counts.
    add(city, 'park', 15, 11);
    day(city);
    expect(home.happiness).toBeCloseTo(0.6);
    add(city, 'park', 4, 11);
    add(city, 'clinic', 6, 11);
    add(city, 'school', 8, 11);
    add(city, 'police', 10, 11);
    add(city, 'fire', 12, 11);
    add(city, 'wind-turbine', 3, 9);
    add(city, 'water-pump', 4, 9);
    day(city);
    expect(home.happiness).toBeCloseTo(1);
  });

  it('falls with tax above the normal rate and rises below it', () => {
    const city = street();
    const home = add(city, 'house', 5, 11);
    add(city, 'workshop', 2, 11); // Work for everyone, so only the thing under test counts.
    city.taxRate = 0.14;
    day(city);
    expect(home.happiness).toBeCloseTo(0.45);
    city.taxRate = 0.05;
    day(city);
    expect(home.happiness).toBeCloseTo(0.72);
  });

  it('falls by up to 0.2 on a congested route', () => {
    const city = street();
    const homes = Array.from({ length: 10 }, (_, x) => add(city, 'house', x + 2, 11, 6));
    add(city, 'coal-plant', 12, 11);
    add(city, 'coal-plant', 15, 11);
    const quiet = structuredClone(city);
    day(quiet);
    for (const id of city.buildings.keys()) city.buildings.get(id)!.happiness = 0.6;
    const narrow = createRegistry([{ ...basePack, roads: [{ id: 'street', name: 'x', cost: 1, upkeep: 0, capacity: 1 }] }]);
    utilitiesSystem.run(city, narrow);
    commuteSystem.run(city, narrow);
    happinessSystem.run(city, narrow);
    expect(quiet.buildings.get(homes[0].id)!.happiness - homes[0].happiness).toBeCloseTo(0.2);
  });
});

describe('demand', () => {
  it('asks for homes and industry in an empty city, but not yet shops', () => {
    const city = dryCity();
    demandSystem.run(city, reg);
    expect(city.demand.res).toBe(1);
    expect(city.demand.ind).toBeGreaterThan(0);
    expect(city.demand.com).toBe(0);
  });

  it('asks for shops as people arrive and stops once they have enough', () => {
    const city = street();
    for (let x = 2; x < 12; x++) add(city, 'house', x, 11, 6);
    utilitiesSystem.run(city, reg);
    demandSystem.run(city, reg);
    expect(city.demand.com).toBe(1);
    for (let x = 0; x < 5; x++) add(city, 'shop', x + 12, 11);
    demandSystem.run(city, reg);
    expect(city.demand.com).toBeLessThan(0);
  });

  it('turns from homes to industry when people are out of work', () => {
    const city = street();
    for (let x = 2; x < 12; x++) add(city, 'house', x, 11, 6);
    utilitiesSystem.run(city, reg);
    demandSystem.run(city, reg);
    expect(city.demand.res).toBe(-1);
    expect(city.demand.ind).toBe(1);
  });
});

describe('economy', () => {
  it('taxes residents and workers and pays for roads and buildings', () => {
    const city = street();
    const home = add(city, 'house', 3, 11, 6);
    home.employed = 3;
    const money = city.money;
    // Income 0.09 * 9 * 10; upkeep 21 tiles at 0.1, a turbine at 8 and a pump at 6.
    expect(stats(city, reg).income).toBeCloseTo(8.1);
    expect(stats(city, reg).expenses).toBeCloseTo(16.1);
    economySystem.run(city, reg);
    expect(city.money).toBeCloseTo(money - 8);
  });
});
