import { Color, MeshLambertMaterial, type Object3D } from 'three';
import type { Registry } from '../content/types';
import type { City } from '../sim/city';
import { adjacentRoads } from '../sim/network';
import { tileCentre } from './picking';
import { flatQuad, InstancePool, type Instance } from './terrainMesh';

const ASPHALT = new Color(0x4b4f56);
const JAMMED = new Color(0xd63a2f);
const HEIGHT = 0.03;

/** Roads that carry more are drawn wider, so kinds of road tell apart whatever packs add. */
export function roadWidth(reg: Registry, roadId: string): number {
  const largest = Math.max(...[...reg.roads.values()].map((r) => r.capacity));
  return 0.52 + 0.38 * (reg.roads.get(roadId)!.capacity / largest);
}

/** 0 up to half of what the road can carry, then redder until 1 at half as much again. */
export function jamShade(load: number, capacity: number): number {
  return Math.min(1, Math.max(0, load / capacity - 0.5));
}

export class RoadView {
  private readonly pool: InstancePool;

  constructor(parent: Object3D, private readonly reg: Registry) {
    this.pool = new InstancePool(parent, flatQuad(), new MeshLambertMaterial());
  }

  /** A square in the middle of each road tile and an arm to every road beside it. */
  sync(city: City): void {
    const { size } = city;
    const items: Instance[] = [];
    city.roads.forEach((id, i) => {
      if (id === null) return;
      const width = roadWidth(this.reg, id);
      const color = ASPHALT.clone().lerp(JAMMED, jamShade(city.load[i], this.reg.roads.get(id)!.capacity));
      const x = tileCentre(i % size, size);
      const z = tileCentre(Math.floor(i / size), size);
      items.push({ x, y: HEIGHT, z, color, scaleX: width, scaleZ: width });
      const arm = (1 - width) / 2;
      const offset = width / 2 + arm / 2;
      for (const next of adjacentRoads(city, i)) {
        const dx = (next % size) - (i % size);
        const dz = Math.floor(next / size) - Math.floor(i / size);
        items.push({
          x: x + dx * offset, y: HEIGHT, z: z + dz * offset, color,
          scaleX: dx === 0 ? width : arm, scaleZ: dz === 0 ? width : arm,
        });
      }
    });
    this.pool.fill(items);
  }
}
