import type { BuildingDef, System } from '../content/types';
import { addBuilding, inBounds, type City } from './city';
import { nextRandom } from './rng';
import { drawSupply, findSupply, surveySupply } from './utilities';

/** Chance per day that an eligible tile gets a building. */
const GROWTH_CHANCE = 0.25;

/** Whether the whole footprint is on the map, zoned for this building and empty. */
function fits(city: City, def: BuildingDef, x: number, y: number): boolean {
  for (let dy = 0; dy < def.size[1]; dy++) {
    for (let dx = 0; dx < def.size[0]; dx++) {
      if (!inBounds(city, x + dx, y + dy)) return false;
      const i = (y + dy) * city.size + x + dx;
      // Roads and water are never zoned, so only buildings need checking.
      if (city.zones[i] !== def.zone || city.buildingAt[i] !== -1) return false;
    }
  }
  return true;
}

export const growthSystem: System = {
  id: 'growth',
  run(city, reg) {
    const zoned = [...reg.buildings.values()].filter((def) => def.category === 'zoned');
    // Surveyed afresh, so buildings added since the utilities ran are already counted.
    const supply = surveySupply(city, reg);
    for (let i = 0; i < city.zones.length; i++) {
      const zone = city.zones[i];
      if (zone === null || city.buildingAt[i] !== -1 || !((city.demand[zone] ?? 0) > 0)) continue;
      const x = i % city.size;
      const y = Math.floor(i / city.size);
      // Each candidate is a building that could stand here, with what would be left after it.
      const candidates = zoned.flatMap((def) => {
        if (def.zone !== zone || !fits(city, def, x, y)) return [];
        const beside = supply.beside({ def: def.id, x, y });
        return findSupply(supply.spare, beside, def.consumes) === -1 ? [] : [{ def, beside }];
      });
      if (candidates.length === 0 || nextRandom(city) >= GROWTH_CHANCE) continue;
      const { def, beside } = candidates.length === 1
        ? candidates[0]
        : candidates[Math.floor(nextRandom(city) * candidates.length)];
      drawSupply(supply.spare, beside, def.consumes);
      addBuilding(city, def, x, y).supplied = true;
    }
  },
};
