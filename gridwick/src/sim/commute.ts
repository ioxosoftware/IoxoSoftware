import type { Registry, System } from '../content/types';
import { roadNeighbours } from './actions';
import type { Building, City } from './city';
import { NearestJobs, UNREACHABLE } from './nearestJobs';
import { adjacentRoads } from './network';

/** How many of a home's residents look for work: half of them. */
const workforceOf = (b: Building) => Math.floor(b.residents / 2);

/** People move into a supplied home this happy. */
const MOVE_IN = 0.5;
/** A home this happy keeps everyone. Below it fewer will stay, and at EMPTY nobody will. */
const CONTENT = 0.4;
const EMPTY = 0.1;
const MOVES_PER_DAY = 2;

/** Fills and empties homes according to how happy they were last found to be. */
function moveResidents(city: City, reg: Registry): void {
  for (const b of city.buildings.values()) {
    const room = reg.buildings.get(b.def)!.residents;
    const share = Math.max(0, Math.min(1, (b.happiness - EMPTY) / (CONTENT - EMPTY)));
    const willStay = Math.round(room * share);
    if (b.residents > willStay) b.residents = Math.max(willStay, b.residents - MOVES_PER_DAY);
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
  /** Where the way lies in the shared list of tiles walked. */
  start: number;
  end: number;
  count: number;
}

interface Commutes {
  routes: Route[];
  walked: number[];
}

/** Four road tiles beside each road tile, -1 where there is none. */
function roadGraph(city: City): Int32Array {
  const graph = new Int32Array(city.size * city.size * 4).fill(-1);
  for (let i = 0; i < city.roads.length; i++) {
    if (city.roads[i] === null) continue;
    let k = i * 4;
    for (const next of adjacentRoads(city, i)) graph[k++] = next;
  }
  return graph;
}

/**
 * Homes take turns in id order, each filling the nearest open jobs by road. Sets workers,
 * employed and the road load, and returns the ways taken.
 */
function assignJobs(city: City, reg: Registry): Commutes {
  city.load.fill(0);
  const buildings = [...city.buildings.values()].sort((a, b) => a.id - b.id);

  /** An employer's unfilled jobs and the road tiles it can be reached from. */
  interface Employer {
    building: Building;
    open: number;
    doors: number[];
  }
  const atTile = new Map<number, Employer[]>();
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
    const employer: Employer = { building: b, open: jobs, doors };
    for (const tile of doors) {
      const here = atTile.get(tile);
      if (here) here.push(employer);
      else atTile.set(tile, [employer]);
    }
  }

  const nearest = new NearestJobs(roadGraph(city), atTile.keys());
  const routes: Route[] = [];
  const walked: number[] = [];
  const hasRoom = (e: Employer) => e.open > 0;
  for (const home of buildings) {
    let seeking = workforceOf(home);
    if (seeking === 0 || openJobs === 0) continue;
    const doors = roadNeighbours(city, home, reg);
    while (seeking > 0 && openJobs > 0) {
      let tile = -1;
      for (const door of doors) {
        const d = nearest.distance[door];
        if (d !== UNREACHABLE && (tile === -1 || d < nearest.distance[tile])) tile = door;
      }
      if (tile === -1) break;

      const start = walked.length;
      walked.push(tile);
      for (let next = nearest.step(tile); next !== -1; next = nearest.step(next)) {
        walked.push(next);
        tile = next;
      }
      const employer = atTile.get(tile)!.find(hasRoom)!;
      const count = Math.min(seeking, employer.open);
      employer.open -= count;
      employer.building.workers += count;
      home.employed += count;
      seeking -= count;
      openJobs -= count;
      for (let i = start; i < walked.length; i++) city.load[walked[i]] += count;
      routes.push({ home, start, end: walked.length, count });

      if (employer.open === 0) {
        const spent = employer.doors.filter((door) => !atTile.get(door)!.some(hasRoom));
        if (spent.length > 0 && openJobs > 0) nearest.remove(spent);
      }
    }
  }
  return { routes, walked };
}

/** Needs every way already loaded, so it follows the job assignment. */
function measureCongestion(city: City, reg: Registry, { routes, walked }: Commutes): void {
  const over = new Float64Array(city.load.length);
  for (let i = 0; i < over.length; i++) {
    if (city.load[i] > 0) over[i] = Math.max(0, city.load[i] / reg.roads.get(city.roads[i]!)!.capacity - 1);
  }
  const travelled = new Map<Building, { over: number; tiles: number }>();
  for (const { home, start, end, count } of routes) {
    const sum = travelled.get(home) ?? { over: 0, tiles: 0 };
    for (let i = start; i < end; i++) sum.over += count * over[walked[i]];
    sum.tiles += count * (end - start);
    travelled.set(home, sum);
  }
  for (const [home, sum] of travelled) home.congestion = sum.over / sum.tiles;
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
