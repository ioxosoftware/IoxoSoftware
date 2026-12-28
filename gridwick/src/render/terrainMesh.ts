import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4,
  Mesh, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3, type Material, type Object3D,
} from 'three';
import type { City } from '../sim/city';

export interface Instance {
  x: number;
  y: number;
  z: number;
  color: Color;
  scaleX?: number;
  scaleZ?: number;
  /** Turn about the vertical axis, in radians. */
  turn?: number;
}

const UP = new Vector3(0, 1, 0);

/** One instanced mesh that is refilled as the city changes and grows when it runs out of room. */
export class InstancePool {
  private mesh: InstancedMesh | null = null;

  constructor(
    private readonly parent: Object3D,
    private readonly geometry: BufferGeometry,
    private readonly material: Material,
  ) {}

  fill(items: Instance[]): void {
    if (!this.mesh || this.mesh.instanceMatrix.count < items.length) this.grow(items.length);
    const mesh = this.mesh!;
    const matrix = new Matrix4();
    const position = new Vector3();
    const rotation = new Quaternion();
    const scale = new Vector3();
    items.forEach((item, i) => {
      position.set(item.x, item.y, item.z);
      rotation.setFromAxisAngle(UP, item.turn ?? 0);
      scale.set(item.scaleX ?? 1, 1, item.scaleZ ?? 1);
      mesh.setMatrixAt(i, matrix.compose(position, rotation, scale));
      mesh.setColorAt(i, item.color);
    });
    mesh.count = items.length;
    mesh.visible = items.length > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private grow(needed: number): void {
    if (this.mesh) {
      this.parent.remove(this.mesh);
      this.mesh.dispose();
    }
    this.mesh = new InstancedMesh(this.geometry, this.material, Math.max(64, needed * 2));
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    // The instances move about, so a bounding sphere worked out once would be wrong.
    this.mesh.frustumCulled = false;
    this.parent.add(this.mesh);
  }
}

/** A square of side 1 lying flat, facing up. */
export function flatQuad(): BufferGeometry {
  return new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}

const WATER_LEVEL = -0.18;
const BOARD_DEPTH = -1.2;
const GRASS = new Color(0x93b275);
const SHORE = new Color(0x8a7658);
const WATER = new Color(0x3d7f99);
const EDGE = new Color(0x5d4c3c);

/** The ground: a slab with a slightly different shade per tile and the water sunk into it. */
export function createTerrain(city: City): Mesh {
  const { size, water, seed } = city;
  const positions: number[] = [];
  const colors: number[] = [];
  const half = size / 2;
  /** Two triangles over four corners given in order round the face. */
  const face = (color: Color, ...c: [number, number, number][]) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      positions.push(...c[k]);
      colors.push(color.r, color.g, color.b);
    }
  };
  const isWater = (x: number, y: number) => water[y * size + x] === 1;
  const shade = new Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const x0 = x - half;
      const z0 = y - half;
      const x1 = x0 + 1;
      const z1 = z0 + 1;
      const wet = isWater(x, y);
      const h = wet ? WATER_LEVEL : 0;
      // A faint checker shows where tiles lie; the noise keeps it from looking printed.
      const noise = ((Math.imul(x * 374761 + y * 668265 + seed, 2246822519) >>> 24) / 255 - 0.5) * 0.07;
      shade.copy(wet ? WATER : GRASS).multiplyScalar(1 + noise + ((x + y) % 2 ? 0.025 : -0.025));
      face(shade, [x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]);

      // Banks where land meets water, and the sides of the board.
      const sides: [number, number, [number, number], [number, number]][] = [
        [x - 1, y, [x0, z0], [x0, z1]],
        [x + 1, y, [x1, z1], [x1, z0]],
        [x, y - 1, [x1, z0], [x0, z0]],
        [x, y + 1, [x0, z1], [x1, z1]],
      ];
      for (const [nx, ny, [ax, az], [bx, bz]] of sides) {
        const outside = nx < 0 || ny < 0 || nx >= size || ny >= size;
        if (outside) face(EDGE, [ax, h, az], [bx, h, bz], [bx, BOARD_DEPTH, bz], [ax, BOARD_DEPTH, az]);
        else if (!wet && isWater(nx, ny)) {
          face(SHORE, [ax, 0, az], [bx, 0, bz], [bx, WATER_LEVEL, bz], [ax, WATER_LEVEL, az]);
        }
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
}
