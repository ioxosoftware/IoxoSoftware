import type { Registry, System } from '../content/types';
import { roadNeighbours } from './actions';
import type { Building, City } from './city';
import { adjacentRoads } from './network';

/** How many of a home's residents look for work: half of them. */
const workforceOf = (b: Building) => Math.floor(b.residents / 2);

/** People move into a supplied home this happy, and out of one below MOVE_OUT. */
const MOVE_IN = 0.5;
const MOVE_OUT = 0.3;
const MOVES_PER_DAY = 2;

/** Fills and empties homes according to how happy they were last found to be. */
function moveResidents(city: City, reg: Registry): void {
  for (const b of city.buildings.values()) {
    const room = reg.buildings.get(b.def)!.residents;
    if (b.happiness < MOVE_OUT) b.residents = Math.max(0, b.residents - MOVES_PER_DAY);
    else if (b.supplied && b.happiness >= MOVE_IN) b.residents = Math.min(room, b.residents + MOVES_PER_DAY);
  }
}

export interface Census {
  population: number;
  /** Residents who want a job. */
  workforce: number;
  employed: number;
  /** Jobs in supplied buildings. */
  jobs: number;
  /** Jobs among those that nobody holds. */
  openJobs: number;
}

export function census(city: City, reg: Registry): Census {
  const total = { population: 0, workforce: 0, employed: 0, jobs: 0, openJobs: 0 };
  for (const b of city.buildings.values()) {
    total.population += b.residents;
    total.workforce += workforceOf(b);
    total.employed += b.employed;
    if (!b.supplied) continue;
    const { jobs } = reg.buildings.get(b.def)!;
    total.jobs += jobs;
    total.openJobs += Math.max(0, jobs - b.workers);
  }
  return total;
}

/** The workers from one home who all take the same way to work. */
interface Route {
  home: Building;
  tiles: number[];
  count: number;
}

/**
 * Homes take turns in id order, each filling the nearest open jobs by road. Sets workers,
 * employed and the road load, and returns the routes taken.
 */
function assignJobs(city: City, reg: Registry): Route[] {
  city.load.fill(0);
  const buildings = [...city.buildings.values()].sort((a, b) => a.id - b.id);

  // Which employers can be reached from each road tile.
  const employers = new Map<number, Building[]>();
  let openJobs = 0;
  for (const b of buildings) {
    b.workers = 0;
    b.employed = 0;
    b.congestion = 0;
    const { jobs } = reg.buildings.get(b.def)!;
    if (!b.supplied || jobs === 0) continue;
    const doors = roadNeighbours(city, b, reg);
    if (doors.length === 0) continue;
    openJobs += jobs;
    for (const tile of doors) {
      const here = employers.get(tile);
      if (here) here.push(b);
      else employers.set(tile, [b]);
    }
  }

  const routes: Route[] = [];
  /** The tile each road tile was reached from: -1 where a search starts, -2 if unreached. */
  const from = new Int32Array(city.size * city.size);
  for (const home of buildings) {
    let seeking = workforceOf(home);
    if (seeking === 0 || openJobs === 0) continue;
    from.fill(-2);
    const queue = roadNeighbours(city, home, reg);
    for (const tile of queue) from[tile] = -1;
    // The queue grows as it is read, so tiles come out nearest first.
    for (let head = 0; head < queue.length && seeking > 0 && openJobs > 0; head++) {
      const tile = queue[head];
      for (const employer of employers.get(tile) ?? []) {
        const count = Math.min(seeking, reg.buildings.get(employer.def)!.jobs - employer.workers);
        if (count <= 0) continue;
        employer.workers += count;
        home.employed += count;
        seeking -= count;
        openJobs -= count;
        const tiles: number[] = [];
        for (let i = tile; i !== -1; i = from[i]) {
          tiles.push(i);
          city.load[i] += count;
        }
        routes.push({ home, tiles, count });
      }
      for (const next of adjacentRoads(city, tile)) {
        if (from[next] === -2) {
          from[next] = tile;
          queue.push(next);
        }
      }
    }
  }
  return routes;
}

/** Needs every route already loaded, so it follows the job assignment. */
function measureCongestion(city: City, reg: Registry, routes: Route[]): void {
  const travelled = new Map<Building, { over: number; tiles: number }>();
  for (const { home, tiles, count } of routes) {
    const sum = travelled.get(home) ?? { over: 0, tiles: 0 };
    for (const i of tiles) {
      const { capacity } = reg.roads.get(city.roads[i]!)!;
      sum.over += count * Math.max(0, city.load[i] / capacity - 1);
    }
    sum.tiles += count * tiles.length;
    travelled.set(home, sum);
  }
  for (const [home, { over, tiles }] of travelled) home.congestion = over / tiles;
}

/** People move in or out, then those with jobs to reach travel to them. */
export const commuteSystem: System = {
  id: 'commute',
  run(city, reg) {
    moveResidents(city, reg);
    measureCongestion(city, reg, assignJobs(city, reg));
  },
};

/** The share of a home's job seekers who have no job. */
export function unemployment(b: Building): number {
  const seeking = workforceOf(b);
  return seeking === 0 ? 0 : Math.max(0, seeking - b.employed) / seeking;
}
