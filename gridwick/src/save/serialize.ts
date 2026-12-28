import type { Registry } from '../content/types';
import { addBuilding, inBounds, type Building, type City } from '../sim/city';

const FORMAT = 1;

export type LoadResult =
  | { ok: true; city: City }
  | { ok: false; reason: 'corrupt' | 'newer-version' | 'missing-pack' };

/** The city as text, with the packs it was built from. */
export function serialize(city: City, reg: Registry): string {
  // The building-per-tile index is left out: the buildings say where they stand.
  const { buildingAt, water, buildings, ...rest } = city;
  return JSON.stringify({
    format: FORMAT,
    packs: reg.packs,
    city: { ...rest, water: Array.from(water), buildings: [...buildings.values()] },
  });
}

/** Damage found while reading; `deserialize` reports it as `corrupt`. */
function check(ok: boolean): asserts ok {
  if (!ok) throw new Error('corrupt save');
}

function record(value: unknown): Record<string, unknown> {
  check(typeof value === 'object' && value !== null && !Array.isArray(value));
  return value as Record<string, unknown>;
}

function list<T>(value: unknown, item: (v: unknown) => T, length?: number): T[] {
  check(Array.isArray(value) && (length === undefined || value.length === length));
  return value.map(item);
}

function number(value: unknown): number {
  check(typeof value === 'number' && Number.isFinite(value));
  return value;
}

/** A whole number, 0 or more. */
function count(value: unknown): number {
  const n = number(value);
  check(Number.isInteger(n) && n >= 0);
  return n;
}

function text(value: unknown): string {
  check(typeof value === 'string');
  return value;
}

function flag(value: unknown): boolean {
  check(typeof value === 'boolean');
  return value;
}

function known(value: unknown, defs: Map<string, unknown>): string {
  const id = text(value);
  check(defs.has(id));
  return id;
}

function readCity(data: unknown, reg: Registry): City {
  const saved = record(data);
  const size = count(saved.size);
  const tiles = size * size;
  check(size > 0);

  // Arrays are read first, so a wrong size is found before anything that large is made.
  const water = list(saved.water, count, tiles);
  check(water.every((w) => w <= 1));
  const tile = (defs: Map<string, unknown>) => (v: unknown) => (v === null ? null : known(v, defs));
  const city: City = {
    size,
    seed: number(saved.seed),
    rng: count(saved.rng),
    water: Uint8Array.from(water),
    roads: list(saved.roads, tile(reg.roads), tiles),
    zones: list(saved.zones, tile(reg.zones), tiles),
    buildingAt: new Int32Array(tiles).fill(-1),
    buildings: new Map(),
    nextId: 1,
    money: number(saved.money),
    taxRate: number(saved.taxRate),
    day: count(saved.day),
    demand: Object.fromEntries(
      Object.entries(record(saved.demand)).map(([id, v]) => [known(id, reg.zones), number(v)]),
    ),
    load: list(saved.load, number, tiles),
    // What a pack keeps here is for the pack to make sense of.
    ext: saved.ext === undefined ? {} : record(saved.ext),
  };

  const nextId = count(saved.nextId);
  for (const item of list(saved.buildings, record)) {
    const building: Building = {
      id: count(item.id),
      def: known(item.def, reg.buildings),
      x: count(item.x),
      y: count(item.y),
      residents: count(item.residents),
      workers: count(item.workers),
      employed: count(item.employed),
      congestion: number(item.congestion),
      supplied: flag(item.supplied),
      happiness: number(item.happiness),
    };
    const { id, x, y } = building;
    check(id > 0 && id < nextId && !city.buildings.has(id));
    const def = reg.buildings.get(building.def)!;
    for (let dy = 0; dy < def.size[1]; dy++) {
      for (let dx = 0; dx < def.size[0]; dx++) {
        check(inBounds(city, x + dx, y + dy) && city.buildingAt[(y + dy) * size + x + dx] === -1);
      }
    }
    // Added the way the simulation adds one, then given its saved id and state.
    city.nextId = id;
    Object.assign(addBuilding(city, def, x, y), building);
  }
  city.nextId = nextId;
  return city;
}

/** Reads what `serialize` wrote. Never throws: a save that cannot be used gives the reason. */
export function deserialize(saveText: string, reg: Registry): LoadResult {
  try {
    const data = record(JSON.parse(saveText));
    // Versions are looked at first, since a newer save may not have today's shape.
    if (number(data.format) > FORMAT) return { ok: false, reason: 'newer-version' };
    check(data.format === FORMAT);
    for (const pack of list(data.packs, record)) {
      const id = text(pack.id);
      const version = number(pack.version);
      const here = reg.packs.find((p) => p.id === id);
      if (!here) return { ok: false, reason: 'missing-pack' };
      if (version > here.version) return { ok: false, reason: 'newer-version' };
    }
    return { ok: true, city: readCity(data.city, reg) };
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
}
