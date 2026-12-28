import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute,
  MeshLambertMaterial, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuildingDef, ModelShape, Registry } from '../content/types';
import type { City } from '../sim/city';
import { tileCentre } from './picking';
import { InstancePool, type Instance } from './terrainMesh';

/** How tall one unit of a model's height is drawn. */
const STOREY = 0.7;
/** What is left of a building's colour when it lacks supply. */
const UNLIT = 0.3;

/** Gives a part its brightness relative to the model colour. */
function tint(part: BufferGeometry, brightness: number): BufferGeometry {
  const geometry = part.index ? part.toNonIndexed() : part;
  const count = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new Float32BufferAttribute(new Array(count * 3).fill(brightness), 3));
  return geometry;
}

/** A box standing with its underside at `base`. */
function box(w: number, h: number, d: number, base: number, brightness = 1, x = 0, z = 0): BufferGeometry {
  return tint(new BoxGeometry(w, h, d).translate(x, base + h / 2, z), brightness);
}

function post(top: number, bottom: number, h: number, base: number, brightness: number, x = 0, z = 0): BufferGeometry {
  return tint(new CylinderGeometry(top, bottom, h, 10).translate(x, base + h / 2, z), brightness);
}

/**
 * The shape a definition names. Failing that, a guess from what it says about itself: what its
 * zone is for, how tall it is for its footprint, and whether it is a utility or a service.
 */
export function shapeFor(def: BuildingDef, reg: Registry): ModelShape {
  if (def.model.shape) return def.model.shape;
  if (def.category === 'zoned') {
    const demand = reg.zones.get(def.zone ?? '')?.demand;
    if (demand === 'residential') return 'pitched';
    return demand === 'commercial' ? 'storefront' : 'works';
  }
  const [w, d] = def.size;
  // Much taller than it is wide.
  if (def.model.height >= 2.5 * Math.max(w, d)) return 'turbine';
  // Nearly flat.
  if (def.model.height <= 0.3) return 'garden';
  return def.category === 'utility' ? 'plant' : 'civic';
}

/** The parts of each shape, for a footprint of w by d tiles and a height of h. */
const SHAPES: Record<ModelShape, (w: number, d: number, h: number) => BufferGeometry[]> = {
  pitched(w, d, h) {
    const walls = h * 0.6;
    const roof = tint(new ConeGeometry(Math.SQRT1_2, h * 0.5, 4).rotateY(Math.PI / 4), 0.65)
      .scale(w * 0.72, 1, d * 0.72)
      .translate(0, walls + h * 0.25, 0);
    return [box(w * 0.64, walls, d * 0.64, 0), roof, box(w * 0.14, h * 0.3, d * 0.06, 0, 0.35, 0, d * 0.32)];
  },

  storefront: (w, d, h) => [
    box(w * 0.74, h, d * 0.74, 0),
    box(w * 0.84, 0.06, d * 0.84, h * 0.34, 0.45),
    box(w * 0.78, 0.07, d * 0.78, h, 0.65),
    box(w * 0.3, 0.14, d * 0.2, h + 0.07, 1.15),
  ],

  works: (w, d, h) => [
    box(w * 0.8, h * 0.6, d * 0.66, 0),
    box(w * 0.3, h * 0.18, d * 0.66, h * 0.6, 0.75, -w * 0.2),
    box(w * 0.3, h * 0.18, d * 0.66, h * 0.6, 0.75, w * 0.16),
    post(0.06, 0.08, h * 0.7, h * 0.6, 0.45, w * 0.28, -d * 0.18),
  ],

  // A mast with three blades.
  turbine(_w, _d, h) {
    const parts = [post(0.04, 0.11, h, 0, 0.85), box(0.14, 0.14, 0.24, h - 0.07, 0.65)];
    for (let k = 0; k < 3; k++) {
      const blade = new BoxGeometry(0.07, 0.8, 0.02)
        .translate(0, 0.42, 0)
        .rotateZ((k * Math.PI * 2) / 3)
        .translate(0, h, 0.14);
      parts.push(tint(blade, 1));
    }
    return parts;
  },

  // A planted lot.
  garden(w, d) {
    const parts = [box(w * 0.94, 0.07, d * 0.94, 0, 1.2)];
    for (let ty = 0; ty < d * 2; ty++) {
      for (let tx = 0; tx < w * 2; tx++) {
        if ((tx + ty * 3) % 4 === 2) continue;
        const x = -w / 2 + 0.25 + tx * 0.5;
        const z = -d / 2 + 0.25 + ty * 0.5;
        parts.push(tint(new ConeGeometry(0.15, 0.4, 7).translate(x, 0.33, z), 0.5 + ((tx + ty) % 3) * 0.12));
        parts.push(post(0.025, 0.025, 0.08, 0.07, 0.25, x, z));
      }
    }
    return parts;
  },

  // A hall beside two stacks.
  plant(w, d, h) {
    const radius = Math.min(w, d) * 0.13;
    return [
      box(w * 0.9, 0.08, d * 0.9, 0, 0.6),
      box(w * 0.55, h * 0.6, d * 0.7, 0.08, 1, -w * 0.12),
      post(radius * 0.75, radius, h, 0.08, 1.15, w * 0.28, -d * 0.2),
      post(radius * 0.75, radius, h, 0.08, 1.15, w * 0.28, d * 0.2),
    ];
  },

  // Two wings and a taller block with a marker on the roof.
  civic: (w, d, h) => [
    box(w * 0.86, h * 0.6, d * 0.5, 0, 1, 0, -d * 0.16),
    box(w * 0.36, h, d * 0.8, 0, 0.9, -w * 0.22),
    box(w * 0.4, 0.06, d * 0.84, h, 0.55, -w * 0.22),
    box(w * 0.16, 0.16, d * 0.16, h + 0.06, 1.3, -w * 0.22),
    box(w * 0.42, 0.05, d * 0.26, 0, 0.45, w * 0.2, d * 0.26),
  ],
};

export class BuildingView {
  private readonly pools = new Map<string, InstancePool>();

  constructor(parent: Object3D, private readonly reg: Registry) {
    const material = new MeshLambertMaterial({ vertexColors: true });
    for (const def of reg.buildings.values()) {
      this.pools.set(def.id, new InstancePool(parent, mergeGeometries(SHAPES[shapeFor(def, reg)](...def.size, def.model.height * STOREY)), material));
    }
  }

  sync(city: City): void {
    const items = new Map<string, Instance[]>([...this.pools.keys()].map((id) => [id, []]));
    for (const b of city.buildings.values()) {
      const def = this.reg.buildings.get(b.def)!;
      const [w, d] = def.size;
      const color = new Color(def.model.color);
      if (!b.supplied) color.multiplyScalar(UNLIT);
      items.get(b.def)!.push({
        // The middle of the footprint.
        x: tileCentre(b.x, city.size) + (w - 1) / 2,
        y: 0,
        z: tileCentre(b.y, city.size) + (d - 1) / 2,
        color,
        // Grown buildings face different ways so a street of them is not all alike.
        turn: def.category === 'zoned' && w === d ? ((b.id * 7) % 4) * (Math.PI / 2) : 0,
      });
    }
    for (const [id, pool] of this.pools) pool.fill(items.get(id)!);
  }
}
