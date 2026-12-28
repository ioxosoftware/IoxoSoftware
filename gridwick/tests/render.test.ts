import { BoxGeometry, Color, InstancedMesh, MeshLambertMaterial, Object3D } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { BuildingDef } from '../src/content/types';
import { shapeFor } from '../src/render/buildings';
import { Cars } from '../src/render/cars';
import { InstancePool } from '../src/render/terrainMesh';
import { buildRoad, bulldoze, linePath } from '../src/sim/actions';
import { createCity } from '../src/sim/city';

const reg = createRegistry([basePack]);

/** A city with one straight, busy road. */
function busyRoad() {
  const city = createCity(32, 1);
  const tiles = linePath({ x: 10, y: 16 }, { x: 20, y: 16 });
  buildRoad(city, reg, 'street', tiles);
  for (const { x, y } of tiles) city.load[y * city.size + x] = 40;
  return { city, tiles };
}

describe('Cars', () => {
  it('survives a road being bulldozed before the next sync', () => {
    const { city, tiles } = busyRoad();
    const cars = new Cars(new Object3D(), reg);
    cars.sync(city);
    bulldoze(city, tiles.slice(0, 6));
    expect(() => cars.update(16)).not.toThrow();
    expect(cars.count).toBeGreaterThan(0);
  });

  it('never respawns a car on a bulldozed road that no car was on', () => {
    const city = createCity(32, 1);
    const lone = linePath({ x: 10, y: 14 }, { x: 10, y: 14 });
    const other = linePath({ x: 10, y: 18 }, { x: 11, y: 18 });
    for (const [tiles, load] of [[lone, 4], [other, 2]] as const) {
      buildRoad(city, reg, 'street', tiles);
      for (const { x, y } of tiles) city.load[y * city.size + x] = load;
    }
    const cars = new Cars(new Object3D(), reg);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      cars.sync(city); // One car, on the lone tile.
      bulldoze(city, other);
      // The end of the load totals, where the bulldozed tiles were.
      random.mockReturnValue(0.99);
      expect(() => cars.update(16)).not.toThrow();
      expect(cars.count).toBe(1);
    } finally {
      random.mockRestore();
    }
  });

  it('has no cars left once every road is gone', () => {
    const { city, tiles } = busyRoad();
    const cars = new Cars(new Object3D(), reg);
    cars.sync(city);
    bulldoze(city, tiles);
    expect(() => cars.update(16)).not.toThrow();
    expect(cars.count).toBe(0);
  });
});

describe('InstancePool', () => {
  it('hides its mesh while it has nothing to draw', () => {
    const parent = new Object3D();
    const pool = new InstancePool(parent, new BoxGeometry(), new MeshLambertMaterial());
    const mesh = () => parent.children[0] as InstancedMesh;
    pool.fill([]);
    expect(mesh().visible).toBe(false);
    pool.fill([{ x: 0, y: 0, z: 0, color: new Color() }]);
    expect(mesh().visible).toBe(true);
    pool.fill([]);
    expect(mesh().visible).toBe(false);
  });
});

describe('shapeFor', () => {
  const tower: BuildingDef = {
    id: 'tower', name: 'Water Tower', category: 'utility', size: [1, 1], cost: 0, upkeep: 0,
    produces: {}, consumes: {}, residents: 0, jobs: 0, model: { color: 0, height: 3 },
  };

  it('uses the shape a definition names', () => {
    expect(shapeFor({ ...tower, model: { ...tower.model, shape: 'plant' } }, reg)).toBe('plant');
  });

  it('guesses from the definition when none is named', () => {
    const guess = (changes: Partial<BuildingDef>) => shapeFor({ ...tower, ...changes }, reg);
    expect(guess({})).toBe('turbine');
    expect(guess({ model: { color: 0, height: 1 } })).toBe('plant');
    expect(guess({ model: { color: 0, height: 0.2 } })).toBe('garden');
    expect(guess({ category: 'service', model: { color: 0, height: 1 } })).toBe('civic');
    expect(guess({ category: 'zoned', zone: 'res' })).toBe('pitched');
    expect(guess({ category: 'zoned', zone: 'com' })).toBe('storefront');
    expect(guess({ category: 'zoned', zone: 'ind' })).toBe('works');
  });

  it('is named by every building in the base pack', () => {
    const named = Object.fromEntries(basePack.buildings!.map((d) => [d.id, d.model.shape]));
    expect(named).toEqual({
      house: 'pitched', shop: 'storefront', workshop: 'works', 'wind-turbine': 'turbine',
      'coal-plant': 'plant', 'water-pump': 'plant', park: 'garden', clinic: 'civic',
      school: 'civic', police: 'civic', fire: 'civic',
    });
  });
});
