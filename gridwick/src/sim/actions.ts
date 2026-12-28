import type { Registry } from '../content/types';
import { addBuilding, inBounds, type Building, type City } from './city';

export interface Tile {
  x: number;
  y: number;
}

export type Result =
  | { ok: true; cost: number }
  | { ok: false; reason: 'water' | 'occupied' | 'money' | 'bounds' };

/** An L-shaped run of tiles from a to b, along x first. */
export function linePath(a: Tile, b: Tile): Tile[] {
  const path: Tile[] = [{ x: a.x, y: a.y }];
  let { x, y } = a;
  while (x !== b.x) {
    x += Math.sign(b.x - x);
    path.push({ x, y });
  }
  while (y !== b.y) {
    y += Math.sign(b.y - y);
    path.push({ x, y });
  }
  return path;
}

function lookup<T>(map: Map<string, T>, id: string, kind: string): T {
  const def = map.get(id);
  if (!def) throw new Error(`Unknown ${kind} id "${id}"`);
  return def;
}

/** Why nothing can be built on this tile, if anything stops it. Existing roads do not count. */
function obstacle(city: City, { x, y }: Tile): 'bounds' | 'water' | 'occupied' | null {
  if (!inBounds(city, x, y)) return 'bounds';
  const i = y * city.size + x;
  if (city.water[i]) return 'water';
  return city.buildingAt[i] === -1 ? null : 'occupied';
}

function pay(city: City, cost: number): Result {
  // Something free is allowed even when the city is in debt.
  if (cost > 0 && cost > city.money) return { ok: false, reason: 'money' };
  city.money -= cost;
  return { ok: true, cost };
}

/**
 * Lays one road type along the tiles, or nothing at all. Tiles that already have it, or a
 * road with more capacity, are left alone and cost nothing. Other roads are replaced at full price.
 */
export function buildRoad(city: City, reg: Registry, roadId: string, tiles: Tile[]): Result {
  const road = lookup(reg.roads, roadId, 'road');
  const changed = new Set<number>();
  for (const tile of tiles) {
    const reason = obstacle(city, tile);
    if (reason) return { ok: false, reason };
    const i = tile.y * city.size + tile.x;
    const old = city.roads[i];
    if (old === null || (old !== roadId && lookup(reg.roads, old, 'road').capacity <= road.capacity)) {
      changed.add(i);
    }
  }
  const result = pay(city, changed.size * road.cost);
  if (result.ok) {
    for (const i of changed) {
      city.roads[i] = roadId;
      city.zones[i] = null;
    }
  }
  return result;
}

/**
 * Zoning is free. Water, roads, buildings and tiles off the map are passed over; if that
 * leaves nothing, the first tile's reason is returned.
 */
export function zoneTiles(city: City, reg: Registry, zoneId: string, tiles: Tile[]): Result {
  lookup(reg.zones, zoneId, 'zone');
  let zoned = false;
  let refusal: Result | null = null;
  for (const tile of tiles) {
    const i = tile.y * city.size + tile.x;
    const reason = obstacle(city, tile) ?? (city.roads[i] !== null ? 'occupied' : null);
    if (reason) {
      refusal ??= { ok: false, reason };
    } else {
      city.zones[i] = zoneId;
      zoned = true;
    }
  }
  return !zoned && refusal ? refusal : { ok: true, cost: 0 };
}

/** Places a building with its top-left tile at x,y. */
export function placeBuilding(city: City, reg: Registry, defId: string, x: number, y: number): Result {
  const def = lookup(reg.buildings, defId, 'building');
  const footprint: number[] = [];
  for (let dy = 0; dy < def.size[1]; dy++) {
    for (let dx = 0; dx < def.size[0]; dx++) {
      const tile = { x: x + dx, y: y + dy };
      const i = tile.y * city.size + tile.x;
      const reason = obstacle(city, tile) ?? (city.roads[i] !== null ? 'occupied' : null);
      if (reason) return { ok: false, reason };
      footprint.push(i);
    }
  }
  const result = pay(city, def.cost);
  if (result.ok) {
    addBuilding(city, def, x, y);
    for (const i of footprint) city.zones[i] = null;
  }
  return result;
}

/** Clears road, zone and building from the tiles. Nothing is refunded. */
export function bulldoze(city: City, tiles: Tile[]): void {
  const doomed = new Set<number>();
  for (const { x, y } of tiles) {
    if (!inBounds(city, x, y)) continue;
    const i = y * city.size + x;
    city.roads[i] = null;
    city.zones[i] = null;
    city.load[i] = 0;
    if (city.buildingAt[i] !== -1) doomed.add(city.buildingAt[i]);
  }
  if (doomed.size === 0) return;
  for (const id of doomed) city.buildings.delete(id);
  city.buildingAt.forEach((id, i) => {
    if (doomed.has(id)) city.buildingAt[i] = -1;
  });
}

/** Indices of the road tiles that share an edge with the building's footprint. */
export function roadNeighbours(city: City, b: Pick<Building, 'def' | 'x' | 'y'>, reg: Registry): number[] {
  const [width, height] = lookup(reg.buildings, b.def, 'building').size;
  const found: number[] = [];
  const check = (x: number, y: number) => {
    if (inBounds(city, x, y) && city.roads[y * city.size + x] !== null) found.push(y * city.size + x);
  };
  for (let x = b.x; x < b.x + width; x++) {
    check(x, b.y - 1);
    check(x, b.y + height);
  }
  for (let y = b.y; y < b.y + height; y++) {
    check(b.x - 1, y);
    check(b.x + width, y);
  }
  return found;
}
