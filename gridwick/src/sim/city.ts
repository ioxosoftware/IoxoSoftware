import type { BuildingDef } from '../content/types';
import { generateWater } from './terrain';

export interface Building {
  id: number;
  def: string;
  x: number;
  y: number;
  residents: number;
  /** Jobs filled at this building. */
  workers: number;
  /** Residents of this building who have a job. */
  employed: number;
  /** How far over capacity the roads to work are, on average: 0 for clear, 1 for double. */
  congestion: number;
  supplied: boolean;
  happiness: number;
}

export interface City {
  size: number;
  seed: number;
  rng: number;
  water: Uint8Array;
  roads: (string | null)[];
  zones: (string | null)[];
  /** Building id per tile, -1 for none. */
  buildingAt: Int32Array;
  buildings: Map<number, Building>;
  nextId: number;
  money: number;
  taxRate: number;
  day: number;
  demand: Record<string, number>;
  load: number[];
  /** Each pack's own saved state, by pack id. Holds only what JSON can. */
  ext: Record<string, unknown>;
}

export function createCity(size: number, seed: number): City {
  const tiles = size * size;
  return {
    size,
    seed,
    rng: seed >>> 0,
    water: generateWater(size, seed),
    roads: new Array<string | null>(tiles).fill(null),
    zones: new Array<string | null>(tiles).fill(null),
    buildingAt: new Int32Array(tiles).fill(-1),
    buildings: new Map(),
    nextId: 1,
    money: 20000,
    taxRate: 0.09,
    day: 0,
    demand: {},
    load: new Array<number>(tiles).fill(0),
    ext: {},
  };
}

export function inBounds(city: City, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < city.size && y < city.size;
}

/** Puts a new, empty building on the map. The caller has checked that the footprint is free. */
export function addBuilding(city: City, def: BuildingDef, x: number, y: number): Building {
  const building: Building = {
    id: city.nextId++, def: def.id, x, y,
    residents: 0, workers: 0, employed: 0, congestion: 0, supplied: false, happiness: 0.6,
  };
  city.buildings.set(building.id, building);
  for (let dy = 0; dy < def.size[1]; dy++) {
    for (let dx = 0; dx < def.size[0]; dx++) {
      city.buildingAt[(y + dy) * city.size + x + dx] = building.id;
    }
  }
  return building;
}
