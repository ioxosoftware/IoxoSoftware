import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { ContentPack, Registry } from '../src/content/types';
import { buildRoad, linePath, placeBuilding, zoneTiles } from '../src/sim/actions';
import { addBuilding, createCity, type City } from '../src/sim/city';
import { growthSystem } from '../src/sim/growth';
import { roadComponents } from '../src/sim/network';
import { drawSupply, utilitiesSystem } from '../src/sim/utilities';

const reg = createRegistry([basePack]);

function dryCity(): City {
  const city = createCity(32, 1);
  city.water.fill(0);
  city.demand = { res: 1, com: 1, ind: 1 };
  return city;
}
const at = (city: City, x: number, y: number) => y * city.size + x;
const road = (city: City, y: number, from: number, to: number) =>
  buildRoad(city, reg, 'street', linePath({ x: from, y }, { x: to, y }));
const zone = (city: City, y: number, from: number, to: number, id = 'res') =>
  zoneTiles(city, reg, id, linePath({ x: from, y }, { x: to, y }));
const grown = (city: City) => [...city.buildings.values()].filter((b) => ['house', 'shop', 'workshop'].includes(b.def));
function live(city: City, days: number, registry: Registry = reg): void {
  for (let day = 0; day < days; day++) {
    utilitiesSystem.run(city, registry);
    growthSystem.run(city, registry);
  }
}
function house(city: City, x: number, y: number) {
  return addBuilding(city, reg.buildings.get('house')!, x, y);
}

/** A road along y=10 with a turbine and a pump above it and zoned tiles below it. */
function town({ power = true, water = true } = {}): City {
  const city = dryCity();
  road(city, 10, 0, 9);
  if (power) placeBuilding(city, reg, 'wind-turbine', 0, 9);
  if (water) placeBuilding(city, reg, 'water-pump', 1, 9);
  zone(city, 11, 0, 9);
  return city;
}

describe('roadComponents', () => {
  it('numbers connected runs of road, without wrapping or joining diagonals', () => {
    const city = dryCity();
    road(city, 0, 0, 2);
    road(city, 1, 3, 4);
    city.roads[at(city, 31, 5)] = 'street';
    city.roads[at(city, 0, 6)] = 'street';
    const found = roadComponents(city);
    expect([found[0], found[1], found[2]]).toEqual([0, 0, 0]);
    expect(found[at(city, 3, 1)]).toBe(found[at(city, 4, 1)]);
    expect(new Set([0, at(city, 3, 1), at(city, 31, 5), at(city, 0, 6)].map((i) => found[i])).size).toBe(4);
    expect(found[at(city, 10, 10)]).toBe(-1);
  });
});

describe('growth', () => {
  it('grows empty buildings on zones with road, power and water', () => {
    const city = town();
    live(city, 100);
    expect(grown(city)).toHaveLength(10);
    expect(grown(city).every((b) => b.def === 'house' && b.residents === 0 && b.supplied)).toBe(true);
  });

  it('marks a building supplied on the day it appears', () => {
    const city = town();
    growthSystem.run(city, reg);
    expect(grown(city).length).toBeGreaterThan(0);
    expect(grown(city).every((b) => b.supplied)).toBe(true);
  });

  it('builds the kind that matches the zone', () => {
    const city = town();
    zone(city, 11, 0, 9, 'com');
    live(city, 100);
    expect(grown(city).map((b) => b.def)).toEqual(Array(10).fill('shop'));
  });

  it('fills about a quarter of the eligible tiles in a day', () => {
    const city = dryCity();
    road(city, 10, 0, 29);
    for (let x = 0; x < 6; x++) {
      placeBuilding(city, reg, 'wind-turbine', x, 9);
      placeBuilding(city, reg, 'water-pump', x + 6, 9);
    }
    zone(city, 11, 0, 29);
    growthSystem.run(city, reg);
    expect(grown(city).length).toBeGreaterThan(2);
    expect(grown(city).length).toBeLessThan(15);
  });

  it.each([0, -1])('does nothing when demand is %i', (demand) => {
    const city = town();
    city.demand = { res: demand };
    live(city, 100);
    expect(grown(city)).toHaveLength(0);
  });

  it('does nothing without a road beside the zone', () => {
    const city = town();
    city.zones.fill(null);
    zone(city, 12, 0, 9);
    live(city, 100);
    expect(grown(city)).toHaveLength(0);
  });

  it.each([{ power: false }, { water: false }])('does nothing with %o', (supply) => {
    const city = town(supply);
    live(city, 100);
    expect(grown(city)).toHaveLength(0);
  });

  it('stops at capacity, even within one day', () => {
    const city = dryCity();
    road(city, 10, 0, 31);
    placeBuilding(city, reg, 'wind-turbine', 0, 9);
    placeBuilding(city, reg, 'water-pump', 1, 9);
    zone(city, 11, 0, 31);
    live(city, 100);
    // 40 power, less 4 for the pump, feeds 18 houses at 2 each.
    expect(grown(city)).toHaveLength(18);
    utilitiesSystem.run(city, reg);
    expect(grown(city).every((b) => b.supplied)).toBe(true);
  });

  it('gives a footprint larger than one tile only a whole free plot', () => {
    const block: ContentPack = {
      id: 'test', version: 1,
      zones: [{ id: 'tower', name: 'Tower', color: 0, demand: 'residential' }],
      buildings: [{
        id: 'block', name: 'Block', category: 'zoned', zone: 'tower', size: [2, 2], cost: 0, upkeep: 0,
        produces: {}, consumes: { power: 2 }, residents: 20, jobs: 0, model: { color: 0, height: 3 },
      }],
    };
    const packed = createRegistry([basePack, block]);
    const city = town();
    city.demand = { tower: 1 };
    zoneTiles(city, packed, 'tower', [11, 12].flatMap((y) => linePath({ x: 0, y }, { x: 4, y })));
    live(city, 100, packed);
    const blocks = [...city.buildings.values()].filter((b) => b.def === 'block');
    expect(blocks).toHaveLength(2);
    expect(city.buildingAt.filter((id) => blocks.some((b) => b.id === id))).toHaveLength(8);
    expect(blocks.every((b) => b.y === 11 && b.x <= 3)).toBe(true);
  });
});

describe('utilities', () => {
  it('does not share supply between disconnected networks', () => {
    const city = town();
    road(city, 20, 0, 9);
    const far = house(city, 0, 21);
    const near = house(city, 0, 11);
    zone(city, 19, 0, 9);
    live(city, 100);
    expect(near.supplied).toBe(true);
    expect(far.supplied).toBe(false);
    expect(grown(city).filter((b) => b.y === 19)).toHaveLength(0);
  });

  it('hands supply out in building id order', () => {
    const city = dryCity();
    road(city, 10, 0, 31);
    placeBuilding(city, reg, 'wind-turbine', 0, 9);
    placeBuilding(city, reg, 'water-pump', 1, 9);
    const houses = Array.from({ length: 19 }, (_, x) => house(city, x, 11));
    utilitiesSystem.run(city, reg);
    expect(houses.map((b) => b.supplied)).toEqual([...Array(18).fill(true), false]);
  });

  it('needs every consumed resource, and takes nothing for a building it cannot supply', () => {
    const city = town({ water: false });
    const dry = house(city, 0, 11);
    utilitiesSystem.run(city, reg);
    expect(dry.supplied).toBe(false);
  });

  it('clears the flag when the road is gone', () => {
    const city = town();
    const home = house(city, 0, 11);
    utilitiesSystem.run(city, reg);
    expect(home.supplied).toBe(true);
    city.roads.fill(null);
    utilitiesSystem.run(city, reg);
    expect(home.supplied).toBe(false);
  });

  it('supplies a building between two networks from the one that has enough', () => {
    const city = dryCity();
    road(city, 8, 0, 9);
    road(city, 10, 0, 9);
    // Below the y=10 road, so that the producers do not touch the y=8 one.
    placeBuilding(city, reg, 'wind-turbine', 0, 11);
    placeBuilding(city, reg, 'water-pump', 1, 11);
    // Its first road neighbour is on the empty y=8 network.
    const between = house(city, 5, 9);
    utilitiesSystem.run(city, reg);
    expect(between.supplied).toBe(true);
  });

  it('keeps spare a number when nothing is needed of an absent resource', () => {
    const spare = [{ power: 4 }];
    expect(drawSupply(spare, [0], { power: 2, water: 0 })).toBe(true);
    expect(spare).toEqual([{ power: 2, water: 0 }]);
  });

  it('feeds the larger network from a producer between two', () => {
    const city = dryCity();
    road(city, 8, 0, 0);
    road(city, 10, 0, 9);
    placeBuilding(city, reg, 'wind-turbine', 0, 9);
    placeBuilding(city, reg, 'water-pump', 1, 9);
    const home = house(city, 5, 11);
    utilitiesSystem.run(city, reg);
    expect(home.supplied).toBe(true);
  });
});
