import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { ContentPack } from '../src/content/types';
import { deserialize, serialize } from '../src/save/serialize';
import { loadFromStorage, saveToStorage } from '../src/save/storage';
import { buildRoad, bulldoze, linePath, placeBuilding, zoneTiles } from '../src/sim/actions';
import { createCity, type City } from '../src/sim/city';
import { tick } from '../src/sim/tick';

const reg = createRegistry([basePack]);
const row = (y: number, from: number, to: number) => linePath({ x: from, y }, { x: to, y });

function run(city: City, days: number): void {
  for (let day = 0; day < days; day++) tick(city, reg);
}

/** A lived-in city with water, a building larger than one tile and a gap in the building ids. */
function town(): City {
  const city = createCity(32, 3);
  for (let y = 8; y < 24; y++) city.water.fill(0, y * city.size, y * city.size + 24);
  buildRoad(city, reg, 'street', row(10, 0, 20));
  placeBuilding(city, reg, 'wind-turbine', 0, 9);
  placeBuilding(city, reg, 'water-pump', 1, 9);
  placeBuilding(city, reg, 'park', 2, 9);
  placeBuilding(city, reg, 'clinic', 3, 8);
  bulldoze(city, [{ x: 2, y: 9 }]);
  zoneTiles(city, reg, 'res', row(11, 0, 9));
  zoneTiles(city, reg, 'ind', row(11, 10, 14));
  zoneTiles(city, reg, 'com', row(9, 10, 14));
  run(city, 40);
  city.buildings.get(1)!.congestion = 0.375;
  return city;
}

/** The saved text of a town after `change` has had its way with the parsed data. */
function damaged(change: (data: any) => void): string {
  const data = JSON.parse(serialize(town(), reg));
  change(data);
  return JSON.stringify(data);
}

const refused = (reason: string) => ({ ok: false, reason });

describe('serialize and deserialize', () => {
  it('writes the format and the packs in use', () => {
    const data = JSON.parse(serialize(town(), reg));
    expect(data.format).toBe(1);
    expect(data.packs).toEqual([{ id: 'base', version: 1 }]);
  });

  it('gives back an equal city that carries on the same way', () => {
    const city = town();
    expect(city.water).toContain(1);
    expect([...city.buildings.values()].some((b) => b.employed > 0)).toBe(true);
    const loaded = deserialize(serialize(city, reg), reg);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.city).toEqual(city);
    expect(loaded.city.water).toBeInstanceOf(Uint8Array);
    expect(loaded.city.buildingAt).toBeInstanceOf(Int32Array);
    zoneTiles(city, reg, 'res', row(9, 15, 20));
    zoneTiles(loaded.city, reg, 'res', row(9, 15, 20));
    run(city, 30);
    run(loaded.city, 30);
    expect(loaded.city).toEqual(city);
  });

  it('keeps the state packs hold in ext', () => {
    expect(createCity(32, 1).ext).toEqual({});
    const city = town();
    city.ext.base = { ships: [1, 2], open: true, name: 'dock', none: null };
    const loaded = deserialize(serialize(city, reg), reg);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.city.ext).toEqual(city.ext);
  });

  it('gives a save without ext an empty one', () => {
    const loaded = deserialize(damaged((d) => { delete d.city.ext; }), reg);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.city.ext).toEqual({});
  });

  it.each([[null], [7], ['x'], [[]]])('calls an ext of %j corrupt', (ext) => {
    expect(deserialize(damaged((d) => { d.city.ext = ext; }), reg)).toEqual(refused('corrupt'));
  });

  it('loads with an extra pack present', () => {
    const extra: ContentPack = {
      id: 'extra', version: 1, zones: [{ id: 'office', name: 'Office', color: 0, demand: 'industrial' }],
    };
    const city = town();
    const loaded = deserialize(serialize(city, reg), createRegistry([basePack, extra]));
    expect(loaded).toEqual({ ok: true, city });
  });

  it('loads a save made with an older version of a pack', () => {
    const city = town();
    const newer = createRegistry([{ ...basePack, version: 2 }]);
    expect(deserialize(serialize(city, reg), newer)).toEqual({ ok: true, city });
  });

  it('refuses a newer format or pack version', () => {
    expect(deserialize(damaged((d) => { d.format = 2; }), reg)).toEqual(refused('newer-version'));
    expect(deserialize(damaged((d) => { d.packs[0].version = 2; }), reg)).toEqual(refused('newer-version'));
    // A newer save may hold things this version cannot make sense of.
    expect(deserialize('{"format":2}', reg)).toEqual(refused('newer-version'));
  });

  it('refuses a save that needs a pack that is not here', () => {
    const text = damaged((d) => { d.packs.push({ id: 'harbour', version: 1 }); });
    expect(deserialize(text, reg)).toEqual(refused('missing-pack'));
  });

  it.each(['', 'not json', 'null', '7', '[]', '{}', '{"format":1}'])('calls %j corrupt', (text) => {
    expect(deserialize(text, reg)).toEqual(refused('corrupt'));
  });

  it('calls a cut-off save corrupt', () => {
    const text = serialize(town(), reg);
    expect(deserialize(text.slice(0, text.length / 2), reg)).toEqual(refused('corrupt'));
  });

  it.each<[string, (d: any) => void]>([
    ['a format that is not a number', (d) => { d.format = '1'; }],
    ['no pack list', (d) => { delete d.packs; }],
    ['a truncated water array', (d) => { d.city.water.pop(); }],
    ['a truncated road array', (d) => { d.city.roads.pop(); }],
    ['a truncated zone array', (d) => { d.city.zones.pop(); }],
    ['a truncated load array', (d) => { d.city.load.pop(); }],
    ['a size that does not match', (d) => { d.city.size = 33; }],
    ['an unknown road id', (d) => { d.city.roads[0] = 'monorail'; }],
    ['an unknown zone id', (d) => { d.city.zones[0] = 'office'; }],
    ['an unknown building id', (d) => { d.city.buildings[0].def = 'castle'; }],
    ['an unknown demand id', (d) => { d.city.demand.office = 1; }],
    ['a missing number', (d) => { delete d.city.money; }],
    ['a number written as null', (d) => { d.city.buildings[0].happiness = null; }],
    ['a missing building field', (d) => { delete d.city.buildings[0].employed; }],
    ['a building off the map', (d) => { d.city.buildings[0].x = 32; }],
    ['two buildings on one tile', (d) => { d.city.buildings.push({ ...d.city.buildings[0], id: 999 }); d.city.nextId = 1000; }],
    ['two buildings with one id', (d) => { d.city.buildings[1].id = d.city.buildings[0].id; }],
    ['a next id that is already taken', (d) => { d.city.nextId = 1; }],
  ])('calls %s corrupt', (_, change) => {
    expect(deserialize(damaged(change), reg)).toEqual(refused('corrupt'));
  });
});

describe('storage', () => {
  function memory(): Pick<Storage, 'getItem' | 'setItem'> {
    const items = new Map<string, string>();
    return {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => { items.set(key, value); },
    };
  }

  it('saves under one key and loads it back', () => {
    const storage = memory();
    const city = town();
    expect(saveToStorage(storage, city, reg)).toBe(true);
    expect(storage.getItem('gridwick.save')).toBe(serialize(city, reg));
    expect(loadFromStorage(storage, reg)).toEqual({ ok: true, city });
  });

  it('gives null when nothing is saved and the reason when the save is bad', () => {
    const storage = memory();
    expect(loadFromStorage(storage, reg)).toBeNull();
    storage.setItem('gridwick.save', '{');
    expect(loadFromStorage(storage, reg)).toEqual(refused('corrupt'));
  });

  it('returns false when the storage refuses the save', () => {
    const full = { setItem: () => { throw new Error('quota exceeded'); } };
    expect(saveToStorage(full, town(), reg)).toBe(false);
  });

  it('gives null when the storage cannot be read', () => {
    const blocked = { getItem: (): string | null => { throw new Error('access denied'); } };
    expect(loadFromStorage(blocked, reg)).toBeNull();
  });
});
