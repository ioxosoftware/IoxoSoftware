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

/** The kinds of building the view knows how to draw. */
export type ModelShape = 'pitched' | 'storefront' | 'works' | 'turbine' | 'garden' | 'plant' | 'civic';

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
  /** Without a shape, one is guessed from the rest of the definition. */
  model: { color: number; height: number; shape?: ModelShape };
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
