import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { BuildingDef, ContentPack } from '../src/content/types';

const hut: BuildingDef = {
  id: 'hut', name: 'Hut', category: 'service', size: [1, 1], cost: 1, upkeep: 0,
  produces: {}, consumes: {}, residents: 0, jobs: 0, model: { color: 0, height: 1 },
};
const extra = (over: Partial<ContentPack>): ContentPack => ({ id: 'extra', version: 2, ...over });

describe('base pack', () => {
  const reg = createRegistry([basePack]);

  it('holds the base ids', () => {
    expect([...reg.resources.keys()]).toEqual(['power', 'water']);
    expect([...reg.zones.keys()]).toEqual(['res', 'com', 'ind']);
    expect([...reg.roads.keys()]).toEqual(['street', 'avenue']);
    expect([...reg.buildings.keys()]).toEqual([
      'house', 'shop', 'workshop',
      'wind-turbine', 'coal-plant', 'water-pump',
      'park', 'clinic', 'school', 'police', 'fire',
    ]);
    expect(reg.packs).toEqual([{ id: 'base', version: 1 }]);
  });

  it('has the given road costs and capacities', () => {
    expect(reg.roads.get('street')).toMatchObject({ cost: 10, capacity: 40 });
    expect(reg.roads.get('avenue')).toMatchObject({ cost: 25, capacity: 100 });
  });

  it('ties each zoned building to its zone', () => {
    expect(reg.buildings.get('house')).toMatchObject({ category: 'zoned', zone: 'res' });
    expect(reg.buildings.get('shop')).toMatchObject({ category: 'zoned', zone: 'com' });
    expect(reg.buildings.get('workshop')).toMatchObject({ category: 'zoned', zone: 'ind' });
  });
});

describe('expansion packs', () => {
  it('adds content and systems after the base pack', () => {
    const system = { id: 'weather', run: () => {} };
    const reg = createRegistry([basePack, extra({ buildings: [hut], systems: [system] })]);
    expect(reg.buildings.get('hut')).toBe(hut);
    expect(reg.buildings.has('house')).toBe(true);
    expect(reg.systems).toContain(system);
    expect(reg.packs).toEqual([{ id: 'base', version: 1 }, { id: 'extra', version: 2 }]);
  });

  it('accepts a reference to content from a later pack', () => {
    const reg = createRegistry([
      extra({ buildings: [{ ...hut, consumes: { gas: 1 } }] }),
      { id: 'gas', version: 1, resources: [{ id: 'gas', name: 'Gas' }] },
    ]);
    expect(reg.buildings.has('hut')).toBe(true);
  });

  it.each<[string, Partial<ContentPack>]>([
    ['power', { resources: [{ id: 'power', name: 'x' }] }],
    ['res', { zones: [{ id: 'res', name: 'x', color: 0, demand: 'residential' }] }],
    ['street', { roads: [{ id: 'street', name: 'x', cost: 1, upkeep: 0, capacity: 1 }] }],
    ['house', { buildings: [{ ...hut, id: 'house' }] }],
    ['twice', { systems: [{ id: 'twice', run: () => {} }, { id: 'twice', run: () => {} }] }],
    ['base', { id: 'base' }],
  ])('rejects the duplicate id %s', (id, content) => {
    expect(() => createRegistry([basePack, extra(content)])).toThrow(`"${id}"`);
  });

  it('rejects a building with an unknown zone', () => {
    const pack = extra({ buildings: [{ ...hut, zone: 'farm' }] });
    expect(() => createRegistry([basePack, pack])).toThrow(/hut.*unknown zone "farm"/);
  });

  it.each(['produces', 'consumes'] as const)('rejects a building that %s an unknown resource', (field) => {
    const pack = extra({ buildings: [{ ...hut, [field]: { gas: 1 } }] });
    expect(() => createRegistry([basePack, pack])).toThrow(/hut.*unknown resource "gas"/);
  });
});
