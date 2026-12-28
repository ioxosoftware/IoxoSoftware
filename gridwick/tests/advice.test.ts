import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { ContentPack } from '../src/content/types';
import { buildRoad, linePath, placeBuilding, zoneTiles } from '../src/sim/actions';
import { addBuilding, createCity, type City } from '../src/sim/city';
import { placementProblem, supplyReport } from '../src/sim/utilities';
import { problemText } from '../src/ui/hud';

const reg = createRegistry([basePack]);

/** A street along y=10 on dry land. */
function street(): City {
  const city = createCity(32, 1);
  city.water.fill(0);
  buildRoad(city, reg, 'street', linePath({ x: 0, y: 10 }, { x: 20, y: 10 }));
  return city;
}
const add = (city: City, id: string, x: number, y: number) => addBuilding(city, reg.buildings.get(id)!, x, y);

describe('supplyReport', () => {
  it('lists every resource with what is used and made', () => {
    const city = street();
    add(city, 'wind-turbine', 0, 9);
    add(city, 'water-pump', 1, 9);
    add(city, 'house', 2, 11);
    expect(supplyReport(city, reg)).toEqual([
      { id: 'power', used: 6, made: 40, state: 'ok' },
      { id: 'water', used: 2, made: 80, state: 'ok' },
    ]);
  });

  it('marks a resource that a building on a road went without', () => {
    const city = street();
    add(city, 'wind-turbine', 0, 9);
    add(city, 'house', 2, 11);
    expect(supplyReport(city, reg).map((r) => r.state)).toEqual(['ok', 'short']);
  });

  it('marks a shortage on one network even when the totals are enough', () => {
    const city = street();
    buildRoad(city, reg, 'street', linePath({ x: 0, y: 20 }, { x: 5, y: 20 }));
    add(city, 'wind-turbine', 0, 9);
    add(city, 'water-pump', 1, 9);
    add(city, 'house', 2, 21);
    expect(supplyReport(city, reg).map((r) => r.state)).toEqual(['short', 'short']);
  });

  it('says when nothing is left for another building', () => {
    const city = street();
    add(city, 'wind-turbine', 0, 9);
    add(city, 'water-pump', 1, 9);
    for (let x = 0; x < 18; x++) add(city, 'house', x, 11);
    expect(supplyReport(city, reg)[0]).toEqual({ id: 'power', used: 40, made: 40, state: 'none-spare' });
  });

  it('is quiet in an empty city, but not once land is zoned with no supply', () => {
    const city = street();
    expect(supplyReport(city, reg).map((r) => r.state)).toEqual(['ok', 'ok']);
    zoneTiles(city, reg, 'res', [{ x: 2, y: 11 }]);
    expect(supplyReport(city, reg).map((r) => r.state)).toEqual(['none-spare', 'none-spare']);
  });

  it("covers an added pack's resource", () => {
    const pack: ContentPack = { id: 'p', version: 1, resources: [{ id: 'data', name: 'Data' }] };
    const more = createRegistry([basePack, pack]);
    expect(supplyReport(createCity(32, 1), more).map((r) => r.id)).toEqual(['power', 'water', 'data']);
  });
});

describe('placementProblem', () => {
  function place(city: City, id: string, x: number, y: number) {
    const next = city.nextId;
    expect(placeBuilding(city, reg, id, x, y).ok).toBe(true);
    return placementProblem(city, reg, city.buildings.get(next)!);
  }

  it('is null for a building that has what it needs', () => {
    const city = street();
    expect(place(city, 'wind-turbine', 0, 9)).toBeNull();
    expect(place(city, 'water-pump', 1, 9)).toBeNull();
    expect(place(city, 'park', 2, 9)).toBeNull();
  });

  it('reports no road for producers, consumers and services alike', () => {
    const city = street();
    for (const [i, id] of ['wind-turbine', 'water-pump', 'park', 'clinic'].entries()) {
      expect(place(city, id, i * 4, 20)).toEqual({ road: false, lacks: [] });
    }
  });

  it('names what the road network cannot spare', () => {
    const city = street();
    expect(place(city, 'water-pump', 1, 9)).toEqual({ road: true, lacks: ['power'] });
    expect(place(city, 'clinic', 3, 8)).toEqual({ road: true, lacks: ['power'] });
  });

  it('is worded with the names from the content', () => {
    expect(problemText(reg, 'park', { road: false, lacks: [] })).toMatch(/Park.*no road/);
    expect(problemText(reg, 'clinic', { road: true, lacks: ['power', 'water'] })).toMatch(/Clinic.*Power and Water/);
  });
});
