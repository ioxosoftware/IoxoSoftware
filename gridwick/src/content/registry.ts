import type { ContentPack, Registry } from './types';

function add<T extends { id: string }>(map: Map<string, T>, items: T[] | undefined, kind: string): void {
  for (const item of items ?? []) {
    if (map.has(item.id)) throw new Error(`Duplicate ${kind} id "${item.id}"`);
    map.set(item.id, item);
  }
}

/** Merges packs in order and checks that every reference between them resolves. */
export function createRegistry(packs: ContentPack[]): Registry {
  const reg: Registry = {
    resources: new Map(),
    zones: new Map(),
    roads: new Map(),
    buildings: new Map(),
    systems: [],
    packs: [],
  };
  const packIds = new Map<string, ContentPack>();
  const systems = new Map<string, Registry['systems'][number]>();

  add(packIds, packs, 'pack');
  for (const pack of packs) {
    add(reg.resources, pack.resources, 'resource');
    add(reg.zones, pack.zones, 'zone');
    add(reg.roads, pack.roads, 'road');
    add(reg.buildings, pack.buildings, 'building');
    add(systems, pack.systems, 'system');
    reg.packs.push({ id: pack.id, version: pack.version });
  }
  reg.systems = [...systems.values()];

  for (const def of reg.buildings.values()) {
    if (def.zone !== undefined && !reg.zones.has(def.zone)) {
      throw new Error(`Building "${def.id}" refers to unknown zone "${def.zone}"`);
    }
    for (const id of Object.keys({ ...def.produces, ...def.consumes })) {
      if (!reg.resources.has(id)) {
        throw new Error(`Building "${def.id}" refers to unknown resource "${id}"`);
      }
    }
  }
  return reg;
}
