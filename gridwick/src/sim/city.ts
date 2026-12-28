export interface Building {
  id: number;
  def: string;
  x: number;
  y: number;
  residents: number;
  workers: number;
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
}
