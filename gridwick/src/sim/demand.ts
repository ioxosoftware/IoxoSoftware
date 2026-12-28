import type { DemandKind, System } from '../content/types';
import { census } from './commute';

/** This many jobs or people one way or the other is full demand. */
const FULL_DEMAND = 10;
/** New homes wanted regardless of jobs, until the city has this many people. */
const SETTLER_BONUS = 10;
const SETTLERS_UNTIL = 50;
/** Work from outside the city, so that industry always leads growth a little. */
const OUTSIDE_ORDERS = 5;
/** Shop jobs that the residents can keep busy, per resident. */
const SHOP_JOBS_PER_RESIDENT = 0.2;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export const demandSystem: System = {
  id: 'demand',
  run(city, reg) {
    const { population, workforce, employed, openJobs } = census(city, reg);
    const spareJobs = openJobs - (workforce - employed);
    // Counted whether supplied or not, so that dark shops are not built over and over.
    let shopJobs = 0;
    for (const b of city.buildings.values()) {
      const def = reg.buildings.get(b.def)!;
      if (def.zone !== undefined && reg.zones.get(def.zone)!.demand === 'commercial') shopJobs += def.jobs;
    }

    const wanted: Record<DemandKind, number> = {
      residential: spareJobs + (population < SETTLERS_UNTIL ? SETTLER_BONUS : 0),
      commercial: population * SHOP_JOBS_PER_RESIDENT - shopJobs,
      industrial: OUTSIDE_ORDERS - spareJobs,
    };
    for (const zone of reg.zones.values()) city.demand[zone.id] = clamp(wanted[zone.demand] / FULL_DEMAND);
  },
};
