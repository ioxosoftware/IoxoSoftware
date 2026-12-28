import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import { addBuilding, createCity } from '../src/sim/city';
import { commuteSystem } from '../src/sim/commute';
import { NearestJobs } from '../src/sim/nearestJobs';
import { nextRandom } from '../src/sim/rng';

const reg = createRegistry([basePack]);

describe('NearestJobs', () => {
  it('matches a fresh search however its sources run out', () => {
    const size = 16;
    for (let seed = 1; seed <= 40; seed++) {
      const city = createCity(size, seed);
      const road = Array.from({ length: size * size }, () => nextRandom(city) < 0.65);
      const neighbours = new Int32Array(size * size * 4).fill(-1);
      road.forEach((isRoad, i) => {
        if (!isRoad) return;
        const x = i % size;
        const beside = [x > 0 ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size];
        neighbours.set(beside.filter((n) => road[n]), i * 4);
      });
      const sources = road.flatMap((isRoad, i) => (isRoad && nextRandom(city) < 0.15 ? [i] : []));
      const kept = new NearestJobs(neighbours, sources);
      while (sources.length > 0) {
        const count = 1 + Math.floor(nextRandom(city) * 3);
        const spent = sources.splice(Math.floor(nextRandom(city) * sources.length), count);
        kept.remove(spent);
        expect(kept.distance).toEqual(new NearestJobs(neighbours, sources).distance);
      }
    }
  });
});

describe('commute speed', () => {
  it('handles 6,000 homes short of jobs, with one job out of reach, well inside a second', () => {
    const city = createCity(128, 1);
    city.water.fill(0);
    // Streets on every third row, joined by every eighth column.
    const plots: [number, number][] = [];
    for (let y = 0; y < 125; y++) {
      for (let x = 0; x < 128; x++) {
        if (y % 3 === 0 || x % 8 === 0) city.roads[y * 128 + x] = 'street';
        else plots.push([x, y]);
      }
    }
    const put = (id: string, [x, y]: [number, number]) => {
      const building = addBuilding(city, reg.buildings.get(id)!, x, y);
      building.supplied = true;
      return building;
    };
    // The homes fill one side, and the jobs for four in five of their workers the other.
    plots.sort((a, b) => a[0] - b[0]);
    for (const plot of plots.slice(0, 6000)) {
      const home = put('house', plot);
      home.residents = 6;
      home.happiness = 0.4; // Nobody moves in or out.
    }
    for (const plot of plots.slice(6000, 8400)) put('workshop', plot);
    city.roads[127 * 128] = 'street';
    put('workshop', [1, 127]);

    const started = performance.now();
    commuteSystem.run(city, reg);
    // Takes well under 100 ms; the room is for slow test machines.
    expect(performance.now() - started).toBeLessThan(750);
    let employed = 0;
    for (const b of city.buildings.values()) employed += b.employed;
    expect(employed).toBe(2400 * 6);
  });
});
