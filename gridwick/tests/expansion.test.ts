import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { ContentPack } from '../src/content/types';
import { buildRoad, linePath, placeBuilding, zoneTiles } from '../src/sim/actions';
import { createCity } from '../src/sim/city';
import { stats, tick } from '../src/sim/tick';

/** A made-up expansion that touches everything a pack can add. */
const seen: number[] = [];
const dataPack: ContentPack = {
  id: 'data', version: 1,
  resources: [{ id: 'data', name: 'Data' }],
  zones: [{ id: 'office', name: 'Office', color: 0x8844aa, demand: 'industrial' }],
  buildings: [
    {
      id: 'relay', name: 'Relay', category: 'utility', size: [1, 1], cost: 100, upkeep: 1,
      produces: { data: 20 }, consumes: { power: 2 }, residents: 0, jobs: 1, model: { color: 0, height: 2 },
    },
    {
      id: 'studio', name: 'Studio', category: 'zoned', zone: 'office', size: [1, 1], cost: 0, upkeep: 0,
      produces: {}, consumes: { power: 2, data: 5 }, residents: 0, jobs: 8, model: { color: 0, height: 2 },
    },
  ],
  systems: [{ id: 'data-log', run: (city) => { seen.push(city.day); } }],
};

describe('an expansion pack', () => {
  const reg = createRegistry([basePack, dataPack]);

  it('grows and runs with no core change', () => {
    const city = createCity(32, 1);
    city.water.fill(0);
    buildRoad(city, reg, 'street', linePath({ x: 0, y: 10 }, { x: 20, y: 10 }));
    placeBuilding(city, reg, 'wind-turbine', 0, 9);
    placeBuilding(city, reg, 'water-pump', 1, 9);
    placeBuilding(city, reg, 'relay', 2, 9);
    zoneTiles(city, reg, 'res', linePath({ x: 0, y: 11 }, { x: 9, y: 11 }));
    zoneTiles(city, reg, 'office', linePath({ x: 10, y: 11 }, { x: 19, y: 11 }));
    for (let day = 0; day < 60; day++) tick(city, reg);
    const studios = [...city.buildings.values()].filter((b) => b.def === 'studio');
    // 20 data feeds four studios at 5 each, so the new resource limits growth.
    expect(studios).toHaveLength(4);
    expect(studios.every((b) => b.supplied)).toBe(true);
    expect(studios.some((b) => b.workers > 0)).toBe(true);
    expect(stats(city, reg).population).toBeGreaterThan(20);
    expect(seen).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  });
});
