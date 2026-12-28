import { BoxGeometry, Color, MeshLambertMaterial, type Object3D } from 'three';
import type { Registry } from '../content/types';
import type { City } from '../sim/city';
import { adjacentRoads } from '../sim/network';
import { tileCentre } from './picking';
import { roadWidth } from './roads';
import { InstancePool } from './terrainMesh';

export const MAX_CARS = 400;
/** One car stands for about this much road load. */
const LOAD_PER_CAR = 8;
/** Tiles a second on a clear road. */
const SPEED = 1.5;
const PAINT = [0xf4f1ea, 0xf2c14e, 0x5bc0be, 0xe8736b, 0x9d8df1].map((c) => new Color(c));

interface Car {
  /** The road tile it left and the one it is heading for, as indices. */
  from: number;
  to: number;
  /** How far along, from 0 to 1. */
  t: number;
  color: Color;
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Traffic for show: cars wander the loaded road tiles, thickest where the load is. */
export class Cars {
  private readonly pool: InstancePool;
  private cars: Car[] = [];
  private city: City | null = null;
  private loaded: number[] = [];
  /** Running totals of load over `loaded`, to pick a tile in proportion to its load. */
  private totals: number[] = [];

  constructor(parent: Object3D, private readonly reg: Registry) {
    const body = new BoxGeometry(0.24, 0.1, 0.13).translate(0, 0.05, 0);
    this.pool = new InstancePool(parent, body, new MeshLambertMaterial());
  }

  get count(): number {
    return this.cars.length;
  }

  sync(city: City): void {
    if (city !== this.city) this.cars = [];
    this.city = city;
    this.loaded = [];
    this.totals = [];
    let total = 0;
    for (let i = 0; i < city.roads.length; i++) {
      if (city.roads[i] === null || city.load[i] <= 0) continue;
      total += city.load[i];
      this.loaded.push(i);
      this.totals.push(total);
    }
    const wanted = Math.min(MAX_CARS, Math.ceil(total / LOAD_PER_CAR));
    this.cars = this.cars.filter((car) => this.drivable(car.from) && this.drivable(car.to)).slice(0, wanted);
    while (this.cars.length < wanted) this.cars.push(this.spawn(PAINT[this.cars.length % PAINT.length]));
    this.draw();
  }

  update(dtMs: number): void {
    const city = this.city;
    if (!city) return;
    // A road can go between syncs; no car may be left on it, or be started on it later.
    const gone = (tile: number) => city.roads[tile] === null;
    if (this.loaded.some(gone) || this.cars.some((car) => gone(car.from) || gone(car.to))) this.sync(city);
    for (let k = 0; k < this.cars.length; k++) {
      const car = this.cars[k];
      // Nowhere to go from here: start again somewhere else.
      if (car.to === car.from) this.cars[k] = this.spawn(car.color);
      const capacity = this.reg.roads.get(city.roads[car.to]!)!.capacity;
      const slow = Math.max(1, city.load[car.to] / capacity);
      car.t += (SPEED / slow) * (dtMs / 1000);
      if (car.t < 1) continue;
      const next = this.onward(car.to, car.from);
      car.from = car.to;
      car.to = next;
      car.t %= 1;
    }
    this.draw();
  }

  private drivable(tile: number): boolean {
    return this.city!.roads[tile] !== null && this.city!.load[tile] > 0;
  }

  /** A loaded neighbour, turning back only at a dead end. The tile itself if it has none. */
  private onward(at: number, behind: number): number {
    const open = adjacentRoads(this.city!, at).filter((i) => this.drivable(i));
    const ahead = open.filter((i) => i !== behind);
    if (ahead.length > 0) return pick(ahead);
    return open.length > 0 ? open[0] : at;
  }

  private spawn(color: Color): Car {
    const mark = Math.random() * this.totals[this.totals.length - 1];
    const from = this.loaded[this.totals.findIndex((t) => t > mark)];
    return { from, to: this.onward(from, -1), t: Math.random(), color };
  }

  private draw(): void {
    const city = this.city!;
    const { size } = city;
    this.pool.fill(this.cars.map(({ from, to, t, color }) => {
      const dx = (to % size) - (from % size);
      const dz = Math.floor(to / size) - Math.floor(from / size);
      // Keep to the right of the middle line.
      const lane = roadWidth(this.reg, city.roads[to]!) * 0.22;
      return {
        x: tileCentre(from % size, size) + dx * t - dz * lane,
        y: 0.04,
        z: tileCentre(Math.floor(from / size), size) + dz * t + dx * lane,
        turn: Math.atan2(-dz, dx),
        color,
      };
    }));
  }
}
