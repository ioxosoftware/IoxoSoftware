import {
  Color, DirectionalLight, HemisphereLight, MeshBasicMaterial, MeshLambertMaterial, MOUSE,
  PerspectiveCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Mesh,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Registry } from '../content/types';
import type { Tile } from '../sim/actions';
import type { City } from '../sim/city';
import { BuildingView } from './buildings';
import { Cars } from './cars';
import { tileCentre, worldToTile } from './picking';
import { RoadView } from './roads';
import { createTerrain, flatQuad, InstancePool, type Instance } from './terrainMesh';

/** Which way each key moves the view: [right, forward]. */
const PAN_KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0],
};
/** Where typing belongs to the page rather than the camera. */
const TYPING = 'textarea, select, [contenteditable], input:not([type=range], [type=button], [type=checkbox])';
const CAN = new Color(0x7dff8a);
const CANNOT = new Color(0xff5348);

/** Draws a city. It only reads the city; call `sync` after anything changes it. */
export class CityView {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(40, 1, 0.5, 2000);
  private readonly controls: OrbitControls;
  private readonly zones: InstancePool;
  private readonly marks: InstancePool;
  private readonly roads: RoadView;
  private readonly buildings: BuildingView;
  private readonly cars: Cars;
  private readonly keys = new Set<string>();
  private terrain: Mesh | null = null;
  private water: Uint8Array | null = null;
  private size = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly reg: Registry) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene.background = new Color(0xbfd3dc);
    const sun = new DirectionalLight(0xfff1dc, 2.2);
    sun.position.set(0.5, 1, 0.3);
    this.scene.add(new HemisphereLight(0xe4f0ff, 0x8a7d6a, 1.9), sun);

    this.controls = new OrbitControls(this.camera, canvas);
    // The left button belongs to the tools.
    this.controls.mouseButtons = { LEFT: null, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE };
    this.controls.screenSpacePanning = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.15;
    this.controls.maxPolarAngle = 1.3;
    this.controls.minDistance = 4;
    // Stops the middle button from starting the browser's autoscroll.
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault();
    });

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) this.keys.clear();
      else if (e.code in PAN_KEYS && !(e.target as Element).closest?.(TYPING)) this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    // A key released while the window is elsewhere is never heard of.
    window.addEventListener('blur', () => this.keys.clear());

    this.zones = new InstancePool(this.scene, flatQuad(), new MeshLambertMaterial({
      transparent: true, opacity: 0.55, depthWrite: false,
    }));
    // Drawn over everything, so a refusal shows even where a building stands.
    this.marks = new InstancePool(this.scene, flatQuad(), new MeshBasicMaterial({
      transparent: true, opacity: 0.45, depthTest: false, depthWrite: false,
    }));
    this.roads = new RoadView(this.scene, reg);
    this.buildings = new BuildingView(this.scene, reg);
    this.cars = new Cars(this.scene, reg);
  }

  sync(city: City): void {
    if (city.water !== this.water) this.setGround(city);
    const zoned: Instance[] = [];
    city.zones.forEach((id, i) => {
      if (id === null) return;
      zoned.push({
        x: tileCentre(i % city.size, city.size),
        y: 0.012,
        z: tileCentre(Math.floor(i / city.size), city.size),
        color: new Color(this.reg.zones.get(id)!.color),
        scaleX: 0.92,
        scaleZ: 0.92,
      });
    });
    this.zones.fill(zoned);
    this.roads.sync(city);
    this.buildings.sync(city);
    this.cars.sync(city);
  }

  pickTile(clientX: number, clientY: number): Tile | null {
    const box = this.canvas.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return null;
    this.resize();
    const at = new Vector2(
      ((clientX - box.left) / box.width) * 2 - 1,
      1 - ((clientY - box.top) / box.height) * 2,
    );
    this.camera.updateMatrixWorld();
    const ray = new Raycaster();
    ray.setFromCamera(at, this.camera);
    const hit = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3());
    return hit && worldToTile(hit.x, hit.z, this.size);
  }

  /** Marks the tiles a tool would act on, green or red. An empty list clears the marks. */
  preview(tiles: Tile[], ok: boolean): void {
    const onMap = ({ x, y }: Tile) => x >= 0 && y >= 0 && x < this.size && y < this.size;
    this.marks.fill(tiles.filter(onMap).map(({ x, y }) => ({
      x: tileCentre(x, this.size),
      y: 0.06,
      z: tileCentre(y, this.size),
      color: ok ? CAN : CANNOT,
    })));
  }

  frame(dtMs: number): void {
    // A long gap, such as a tab left in the background, must not fling things across the map.
    const dt = Math.min(dtMs, 100);
    this.resize();
    this.panByKeys(dt);
    this.controls.update();
    this.keepOverMap();
    this.cars.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  private setGround(city: City): void {
    if (this.terrain) {
      this.scene.remove(this.terrain);
      this.terrain.geometry.dispose();
    }
    this.terrain = createTerrain(city);
    this.scene.add(this.terrain);
    this.water = city.water;
    this.marks.fill([]);
    if (city.size === this.size) return;
    this.size = city.size;
    this.controls.maxDistance = city.size * 1.5;
    const distance = Math.min(city.size * 0.9, 30);
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(distance * 0.45, distance * 0.7, distance * 0.6);
    this.controls.update();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === 0 || height === 0) return;
    const current = this.renderer.getSize(new Vector2());
    if (current.x === width && current.y === height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private panByKeys(dtMs: number): void {
    let right = 0;
    let forward = 0;
    for (const key of this.keys) {
      right += PAN_KEYS[key][0];
      forward += PAN_KEYS[key][1];
    }
    if (right === 0 && forward === 0) return;
    // "Forward" is the way the camera looks, flattened onto the ground.
    const ahead = this.controls.target.clone().sub(this.camera.position).setY(0).normalize();
    const step = new Vector3(
      ahead.x * forward - ahead.z * right,
      0,
      ahead.z * forward + ahead.x * right,
    ).normalize();
    // Further out, faster, so the map crosses the screen at the same rate.
    step.multiplyScalar(this.camera.position.distanceTo(this.controls.target) * (dtMs / 1000) * 0.8);
    this.camera.position.add(step);
    this.controls.target.add(step);
  }

  /** Keeps the point the camera circles on the map, so the city cannot be lost. */
  private keepOverMap(): void {
    const { target } = this.controls;
    const half = this.size / 2;
    const x = Math.min(half, Math.max(-half, target.x));
    const z = Math.min(half, Math.max(-half, target.z));
    this.camera.position.x += x - target.x;
    this.camera.position.z += z - target.z;
    target.x = x;
    target.z = z;
  }
}
