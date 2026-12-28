import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import { buildRoad, bulldoze, linePath, placeBuilding, roadNeighbours, zoneTiles } from '../src/sim/actions';
import { createCity, type City } from '../src/sim/city';
import { nextRandom } from '../src/sim/rng';

const reg = createRegistry([basePack]);

/** A city with no water, so that each test places its own. */
function dryCity(): City {
  const city = createCity(32, 1);
  city.water.fill(0);
  return city;
}
const at = (city: City, x: number, y: number) => y * city.size + x;
const snapshot = (city: City) => structuredClone(city);

describe('createCity', () => {
  it('starts with money, a tax rate and an empty map', () => {
    const city = createCity(32, 5);
    expect(city).toMatchObject({ size: 32, seed: 5, money: 20000, taxRate: 0.09, day: 0, nextId: 1 });
    expect(city.roads).toHaveLength(1024);
    expect(city.zones).toHaveLength(1024);
    expect(city.load).toHaveLength(1024);
    expect(city.buildingAt.every((id) => id === -1)).toBe(true);
    expect(city.buildings.size).toBe(0);
  });

  it('makes the same terrain from the same seed', () => {
    expect(createCity(64, 7).water).toEqual(createCity(64, 7).water);
    expect(createCity(64, 7).water).not.toEqual(createCity(64, 8).water);
  });

  it.each([0, 1, 2, 3, 42, 1234567])('has land, water and a dry centre for seed %i', (seed) => {
    const city = createCity(64, seed);
    expect(city.water).toContain(0);
    expect(city.water).toContain(1);
    for (let y = 24; y < 40; y++) {
      for (let x = 24; x < 40; x++) expect(city.water[at(city, x, y)]).toBe(0);
    }
  });
});

describe('nextRandom', () => {
  it('repeats for one seed, stays in [0,1) and keeps its state in the city', () => {
    const a = createCity(32, 9);
    const b = createCity(32, 9);
    const first = Array.from({ length: 100 }, () => nextRandom(a));
    expect(Array.from({ length: 100 }, () => nextRandom(b))).toEqual(first);
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(new Set(first).size).toBe(100);
    const copy = snapshot(a);
    expect(nextRandom(copy)).toBe(nextRandom(a));
  });
});

describe('linePath', () => {
  it('runs along x first, then y, visiting the corner once', () => {
    expect(linePath({ x: 1, y: 1 }, { x: 3, y: 3 })).toEqual([
      { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 },
    ]);
  });

  it('runs backwards and handles a single tile', () => {
    const path = linePath({ x: 5, y: 4 }, { x: 2, y: 1 });
    expect(path).toHaveLength(7);
    expect(path[0]).toEqual({ x: 5, y: 4 });
    expect(path[3]).toEqual({ x: 2, y: 4 });
    expect(path[6]).toEqual({ x: 2, y: 1 });
    expect(linePath({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([{ x: 2, y: 2 }]);
  });
});

describe('buildRoad', () => {
  const row = linePath({ x: 0, y: 5 }, { x: 9, y: 5 });

  it('charges the road cost for each tile', () => {
    const city = dryCity();
    expect(buildRoad(city, reg, 'street', row)).toEqual({ ok: true, cost: 100 });
    expect(city.money).toBe(19900);
    expect(city.roads[at(city, 9, 5)]).toBe('street');
  });

  it('charges only for tiles that change', () => {
    const city = dryCity();
    buildRoad(city, reg, 'street', row);
    const cross = linePath({ x: 4, y: 3 }, { x: 4, y: 7 });
    expect(buildRoad(city, reg, 'street', [...cross, ...cross])).toEqual({ ok: true, cost: 40 });
    expect(buildRoad(city, reg, 'avenue', row)).toEqual({ ok: true, cost: 250 });
    expect(city.roads[at(city, 0, 5)]).toBe('avenue');
  });

  it('never downgrades a road with more capacity', () => {
    const city = dryCity();
    buildRoad(city, reg, 'avenue', [{ x: 4, y: 5 }]);
    zoneTiles(city, reg, 'res', [{ x: 5, y: 5 }]);
    expect(buildRoad(city, reg, 'street', row)).toEqual({ ok: true, cost: 90 });
    expect(city.roads[at(city, 4, 5)]).toBe('avenue');
    expect(city.roads[at(city, 5, 5)]).toBe('street');
  });

  it('removes zoning under the road', () => {
    const city = dryCity();
    zoneTiles(city, reg, 'res', row);
    buildRoad(city, reg, 'street', row);
    expect(city.zones[at(city, 0, 5)]).toBeNull();
  });

  it.each<[string, (city: City) => void]>([
    ['water', (city) => { city.water[at(city, 4, 5)] = 1; }],
    ['occupied', (city) => { placeBuilding(city, reg, 'park', 4, 5); }],
  ])('refuses the whole path for %s and changes nothing', (reason, obstruct) => {
    const city = dryCity();
    obstruct(city);
    const before = snapshot(city);
    expect(buildRoad(city, reg, 'street', row)).toEqual({ ok: false, reason });
    expect(city).toEqual(before);
  });

  it.each([{ x: -1, y: 5 }, { x: 32, y: 5 }, { x: 5, y: -1 }, { x: 5, y: 32 }])(
    'refuses a path leaving the map at %o', (outside) => {
      const city = dryCity();
      const before = snapshot(city);
      expect(buildRoad(city, reg, 'street', [{ x: 5, y: 5 }, outside])).toEqual({ ok: false, reason: 'bounds' });
      expect(city).toEqual(before);
    });

  it('refuses a path the city cannot pay for', () => {
    const city = dryCity();
    city.money = 5;
    expect(buildRoad(city, reg, 'street', row)).toEqual({ ok: false, reason: 'money' });
    expect(city.money).toBe(5);
    expect(city.roads.every((r) => r === null)).toBe(true);
  });

  it('throws on an unknown road id', () => {
    expect(() => buildRoad(dryCity(), reg, 'canal', row)).toThrow('"canal"');
  });
});

describe('zoneTiles', () => {
  it('zones usable tiles for free and skips the rest', () => {
    const city = dryCity();
    city.water[at(city, 1, 0)] = 1;
    city.roads[at(city, 2, 0)] = 'street';
    placeBuilding(city, reg, 'park', 3, 0);
    city.money = -50;
    const tiles = [-1, 0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));
    expect(zoneTiles(city, reg, 'res', tiles)).toEqual({ ok: true, cost: 0 });
    expect(city.money).toBe(-50);
    expect(city.zones.slice(0, 5)).toEqual(['res', null, null, null, 'res']);
    expect(city.zones.filter((z) => z !== null)).toHaveLength(2);
  });

  it.each<[string, { x: number; y: number }[]]>([
    ['bounds', [{ x: -1, y: 0 }, { x: 1, y: 0 }]],
    ['water', [{ x: 1, y: 0 }, { x: 2, y: 0 }]],
    ['occupied', [{ x: 2, y: 0 }, { x: 1, y: 0 }]],
    ['occupied', [{ x: 3, y: 0 }]],
  ])('refuses with the first reason, %s, when no tile can be zoned', (reason, tiles) => {
    const city = dryCity();
    city.water[at(city, 1, 0)] = 1;
    city.roads[at(city, 2, 0)] = 'street';
    placeBuilding(city, reg, 'park', 3, 0);
    const before = snapshot(city);
    expect(zoneTiles(city, reg, 'res', tiles)).toEqual({ ok: false, reason });
    expect(city).toEqual(before);
  });

  it('throws on an unknown zone id', () => {
    expect(() => zoneTiles(dryCity(), reg, 'farm', [{ x: 0, y: 0 }])).toThrow('"farm"');
  });
});

describe('placeBuilding', () => {
  it('takes the whole footprint, charges once and clears zoning', () => {
    const city = dryCity();
    zoneTiles(city, reg, 'res', [{ x: 3, y: 3 }]);
    expect(placeBuilding(city, reg, 'coal-plant', 2, 2)).toEqual({ ok: true, cost: 4000 });
    expect(city.money).toBe(16000);
    expect(city.buildings.get(1)).toEqual({
      id: 1, def: 'coal-plant', x: 2, y: 2, residents: 0, workers: 0, employed: 0, congestion: 0, supplied: false, happiness: 0.6,
    });
    expect(city.nextId).toBe(2);
    expect(city.buildingAt.filter((id) => id === 1)).toHaveLength(9);
    expect(city.buildingAt[at(city, 4, 4)]).toBe(1);
    expect(city.zones[at(city, 3, 3)]).toBeNull();
  });

  it.each<[string, (city: City) => void]>([
    ['water', (city) => { city.water[at(city, 3, 3)] = 1; }],
    ['occupied', (city) => { buildRoad(city, reg, 'street', [{ x: 3, y: 3 }]); }],
    ['occupied', (city) => { placeBuilding(city, reg, 'park', 3, 3); }],
    ['money', (city) => { city.money = 5; }],
  ])('refuses for %s and changes nothing', (reason, obstruct) => {
    const city = dryCity();
    obstruct(city);
    const before = snapshot(city);
    expect(placeBuilding(city, reg, 'clinic', 2, 2)).toEqual({ ok: false, reason });
    expect(city).toEqual(before);
  });

  it.each([[-1, 0], [31, 0], [0, 31]])('refuses a footprint off the map at %i,%i', (x, y) => {
    const city = dryCity();
    const before = snapshot(city);
    expect(placeBuilding(city, reg, 'clinic', x, y)).toEqual({ ok: false, reason: 'bounds' });
    expect(city).toEqual(before);
  });

  it('throws on an unknown building id', () => {
    expect(() => placeBuilding(dryCity(), reg, 'castle', 0, 0)).toThrow('"castle"');
  });
});

describe('bulldoze', () => {
  it('removes a whole building from any footprint tile, with no refund', () => {
    const city = dryCity();
    placeBuilding(city, reg, 'coal-plant', 2, 2);
    bulldoze(city, [{ x: 4, y: 3 }]);
    expect(city.buildings.size).toBe(0);
    expect(city.buildingAt.every((id) => id === -1)).toBe(true);
    expect(city.money).toBe(16000);
  });

  it('removes roads and zones, keeps other buildings and ignores tiles off the map', () => {
    const city = dryCity();
    placeBuilding(city, reg, 'park', 0, 0);
    buildRoad(city, reg, 'street', [{ x: 1, y: 0 }]);
    zoneTiles(city, reg, 'res', [{ x: 2, y: 0 }]);
    city.load[at(city, 1, 0)] = 3;
    bulldoze(city, [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 1 }, { x: 32, y: 0 }]);
    expect(city.roads[at(city, 1, 0)]).toBeNull();
    expect(city.zones[at(city, 2, 0)]).toBeNull();
    expect(city.load[at(city, 1, 0)]).toBe(0);
    expect(city.buildings.size).toBe(1);
    expect(city.buildingAt[0]).toBe(1);
  });
});

describe('roadNeighbours', () => {
  it('lists road tiles beside the footprint, not diagonal ones', () => {
    const city = dryCity();
    placeBuilding(city, reg, 'clinic', 4, 4);
    for (const [x, y] of [[4, 3], [6, 5], [3, 4], [5, 6], [3, 3], [6, 6], [4, 8]]) {
      city.roads[at(city, x, y)] = 'street';
    }
    const found = roadNeighbours(city, city.buildings.get(1)!, reg);
    expect(found.sort((a, b) => a - b)).toEqual([at(city, 4, 3), at(city, 3, 4), at(city, 6, 5), at(city, 5, 6)]);
  });

  it('does not wrap around the map edge', () => {
    const city = dryCity();
    placeBuilding(city, reg, 'park', 0, 1);
    city.roads[at(city, 31, 0)] = 'street';
    expect(roadNeighbours(city, city.buildings.get(1)!, reg)).toEqual([]);
  });
});
