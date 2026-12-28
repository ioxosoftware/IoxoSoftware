import type { Registry, System } from '../content/types';
import type { City } from './city';
import { census } from './commute';

/** Daily taxable value of a resident, and again of a job held. */
const TAXABLE = 10;

/** What a day brings in and costs at the city's present state. */
export function budget(city: City, reg: Registry): { income: number; expenses: number } {
  const { population, employed } = census(city, reg);
  let expenses = 0;
  for (const road of city.roads) if (road !== null) expenses += reg.roads.get(road)!.upkeep;
  for (const b of city.buildings.values()) expenses += reg.buildings.get(b.def)!.upkeep;
  return { income: city.taxRate * (population + employed) * TAXABLE, expenses };
}

/** Upkeep is always paid, even into debt. */
export const economySystem: System = {
  id: 'economy',
  run(city, reg) {
    const { income, expenses } = budget(city, reg);
    city.money += income - expenses;
  },
};
