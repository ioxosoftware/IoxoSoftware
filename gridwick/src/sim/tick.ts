import type { Registry } from '../content/types';
import type { City } from './city';
import { census } from './commute';
import { budget } from './economy';
import { supplyReport, type ResourceUse } from './utilities';

/** One day: every system of every pack, in order. */
export function tick(city: City, reg: Registry): void {
  city.day += 1;
  for (const system of reg.systems) system.run(city, reg);
}

export interface Stats {
  population: number;
  jobs: number;
  employed: number;
  income: number;
  expenses: number;
  /** The mean over homes. */
  happiness: number;
  resources: ResourceUse[];
}

export function stats(city: City, reg: Registry): Stats {
  const { population, jobs, employed } = census(city, reg);
  const homes = [...city.buildings.values()].filter((b) => reg.buildings.get(b.def)!.residents > 0);
  // A city with no homes reads as content rather than miserable.
  const happiness = homes.length === 0 ? 0.6 : homes.reduce((sum, b) => sum + b.happiness, 0) / homes.length;
  return { population, jobs, employed, ...budget(city, reg), happiness, resources: supplyReport(city, reg) };
}
