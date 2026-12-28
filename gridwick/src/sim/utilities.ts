import type { Amounts, Registry, System } from '../content/types';
import { roadNeighbours } from './actions';
import type { Building, City } from './city';
import { roadComponents } from './network';

export interface Supply {
  /** The road components beside a building, or beside where one would stand. */
  beside(b: Pick<Building, 'def' | 'x' | 'y'>): number[];
  /** What is left in each road component, indexed by component id. */
  spare: Amounts[];
  /** Ids of the buildings that got everything they consume. */
  supplied: Set<number>;
}

/** The first of the components with everything in `consumes` to spare, or -1 if none has. */
export function findSupply(spare: Amounts[], components: number[], consumes: Amounts): number {
  const needs = Object.entries(consumes);
  return components.find((c) => needs.every(([id, amount]) => (spare[c][id] ?? 0) >= amount)) ?? -1;
}

/**
 * Takes everything in `consumes` from the first component that has all of it. Takes nothing
 * and returns false if none does. Needing nothing always succeeds, even away from a road.
 */
export function drawSupply(spare: Amounts[], components: number[], consumes: Amounts): boolean {
  const needs = Object.entries(consumes);
  if (needs.length === 0) return true;
  const from = findSupply(spare, components, consumes);
  if (from === -1) return false;
  for (const [id, amount] of needs) spare[from][id] = (spare[from][id] ?? 0) - amount;
  return true;
}

/**
 * Pools what is produced on each road component and hands it out in building id order.
 * A producer beside several components feeds the largest, so nothing is counted twice.
 */
export function surveySupply(city: City, reg: Registry): Supply {
  const component = roadComponents(city);
  const length: number[] = [];
  for (const c of component) if (c !== -1) length[c] = (length[c] ?? 0) + 1;
  const spare: Amounts[] = length.map(() => ({}));
  const beside: Supply['beside'] = (b) => [...new Set(roadNeighbours(city, b, reg).map((i) => component[i]))];

  // The map keeps insertion order, which is id order unless a loader inserts them otherwise.
  const buildings = [...city.buildings.values()].sort((a, b) => a.id - b.id);
  for (const b of buildings) {
    const produces = Object.entries(reg.buildings.get(b.def)!.produces);
    const touching = beside(b);
    if (produces.length === 0 || touching.length === 0) continue;
    const into = touching.reduce((best, c) => (length[c] > length[best] ? c : best));
    for (const [id, amount] of produces) spare[into][id] = (spare[into][id] ?? 0) + amount;
  }

  const supplied = new Set<number>();
  for (const b of buildings) {
    if (drawSupply(spare, beside(b), reg.buildings.get(b.def)!.consumes)) supplied.add(b.id);
  }
  return { beside, spare, supplied };
}

export interface ResourceUse {
  id: string;
  /** What every building wants, whether it gets it or not. */
  used: number;
  /** What producers beside a road make. */
  made: number;
  /** `short`: a building goes without. `none-spare`: nothing more can grow on it. */
  state: 'ok' | 'none-spare' | 'short';
}

/** How each resource the content defines stands across the city. */
export function supplyReport(city: City, reg: Registry): ResourceUse[] {
  const { beside, spare, supplied } = surveySupply(city, reg);
  const buildings = [...city.buildings.values()];
  const zoned = [...reg.buildings.values()].filter((def) => def.category === 'zoned');
  const waiting = city.zones.some((zone) => zone !== null);
  return [...reg.resources.keys()].map((id) => {
    let used = 0;
    let made = 0;
    let wentWithout = false;
    for (const b of buildings) {
      const def = reg.buildings.get(b.def)!;
      const need = def.consumes[id] ?? 0;
      const touching = beside(b);
      used += need;
      if (touching.length > 0) made += def.produces[id] ?? 0;
      // Away from a road is a matter of where it stands, not of too little being made.
      if (need > 0 && !supplied.has(b.id) && touching.length > 0) {
        wentWithout ||= touching.every((c) => (spare[c][id] ?? 0) < need);
      }
    }
    const smallest = Math.min(...zoned.map((def) => def.consumes[id] || Infinity));
    const full = smallest !== Infinity && (made > 0 || waiting)
      && spare.every((left) => (left[id] ?? 0) < smallest);
    const state = wentWithout || used > made ? 'short' : full ? 'none-spare' : 'ok';
    return { id, used, made, state };
  });
}

export interface PlacementProblem {
  /** Whether any road runs beside the building. */
  road: boolean;
  /** Resources its roads cannot give it. */
  lacks: string[];
}

/** What stops a building from working where it stands, or null if nothing does. */
export function placementProblem(city: City, reg: Registry, b: Building): PlacementProblem | null {
  const def = reg.buildings.get(b.def)!;
  const needs = Object.entries(def.consumes);
  if (roadNeighbours(city, b, reg).length === 0) {
    const idle = needs.length === 0 && Object.keys(def.produces).length === 0 && !def.coverage;
    return idle ? null : { road: false, lacks: [] };
  }
  const { beside, spare, supplied } = surveySupply(city, reg);
  if (supplied.has(b.id)) return null;
  const touching = beside(b);
  const lacks = needs.filter(([id, amount]) => touching.every((c) => (spare[c][id] ?? 0) < amount));
  // If each is to be had, but never all from one road, all of them are named.
  return { road: true, lacks: (lacks.length > 0 ? lacks : needs).map(([id]) => id) };
}

export const utilitiesSystem: System = {
  id: 'utilities',
  run(city, reg) {
    const { supplied } = surveySupply(city, reg);
    for (const b of city.buildings.values()) b.supplied = supplied.has(b.id);
  },
};
