import type { BuildingDef, Registry, System } from '../content/types';
import type { Building, City } from './city';
import { unemployment } from './commute';

const BASE = 0.6;
const MAX_COVERAGE = 0.4;
const NORMAL_TAX = 0.09;
const TAX_WEIGHT = 3;
const UNSUPPLIED = 0.3;
const MAX_CONGESTION = 0.2;
const MAX_UNEMPLOYMENT = 0.2;

function centre(def: BuildingDef, b: Building): [number, number] {
  return [b.x + (def.size[0] - 1) / 2, b.y + (def.size[1] - 1) / 2];
}

export const happinessSystem: System = {
  id: 'happiness',
  run(city, reg) {
    const services = [...city.buildings.values()].flatMap((b) => {
      const def = reg.buildings.get(b.def)!;
      return def.coverage && b.supplied ? [{ def, coverage: def.coverage, at: centre(def, b) }] : [];
    });
    const taxes = (city.taxRate - NORMAL_TAX) * TAX_WEIGHT;

    for (const b of city.buildings.values()) {
      const def = reg.buildings.get(b.def)!;
      if (def.residents === 0) continue;
      const [x, y] = centre(def, b);
      // A second service of one kind adds nothing. Bonuses are given in hundredths.
      const bonuses = new Map<string, number>();
      for (const service of services) {
        if (Math.hypot(service.at[0] - x, service.at[1] - y) <= service.coverage.radius) {
          bonuses.set(service.def.id, service.coverage.bonus / 100);
        }
      }
      const coverage = Math.min(MAX_COVERAGE, [...bonuses.values()].reduce((sum, bonus) => sum + bonus, 0));
      const happiness = BASE + coverage - taxes
        - (b.supplied ? 0 : UNSUPPLIED)
        - MAX_CONGESTION * Math.min(1, b.congestion)
        - MAX_UNEMPLOYMENT * unemployment(b);
      // Rounded so that float noise cannot push a home across a threshold.
      b.happiness = Math.round(Math.max(0, Math.min(1, happiness)) * 1000) / 1000;
    }
  },
};
