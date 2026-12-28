import type { City } from '../sim/city';

export type Amounts = Record<string, number>;

export interface ResourceDef {
  id: string;
  name: string;
}

/** What makes people want more of a zone: somewhere to live, to shop, or to work. */
export type DemandKind = 'residential' | 'commercial' | 'industrial';

export interface ZoneDef {
  id: string;
  name: string;
  color: number;
  demand: DemandKind;
}

export interface RoadDef {
  id: string;
  name: string;
  cost: number;
  upkeep: number;
  capacity: number;
}

export interface BuildingDef {
  id: string;
  name: string;
  category: 'zoned' | 'utility' | 'service';
  zone?: string;
  size: [number, number];
  cost: number;
  upkeep: number;
  produces: Amounts;
  consumes: Amounts;
  residents: number;
  jobs: number;
  coverage?: { radius: number; bonus: number };
  model: { color: number; height: number };
}

export interface System {
  id: string;
  run(city: City, reg: Registry): void;
}

export interface ContentPack {
  id: string;
  version: number;
  resources?: ResourceDef[];
  zones?: ZoneDef[];
  roads?: RoadDef[];
  buildings?: BuildingDef[];
  systems?: System[];
}

export interface Registry {
  resources: Map<string, ResourceDef>;
  zones: Map<string, ZoneDef>;
  roads: Map<string, RoadDef>;
  buildings: Map<string, BuildingDef>;
  systems: System[];
  packs: { id: string; version: number }[];
}
