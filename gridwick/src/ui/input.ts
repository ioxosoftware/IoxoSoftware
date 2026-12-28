import type { Registry } from '../content/types';
import type { CityView } from '../render/scene';
import { buildRoad, bulldoze, linePath, placeBuilding, zoneTiles, type Result, type Tile } from '../sim/actions';
import type { Building, City } from '../sim/city';

/** Splits `kind:id`; the id may itself hold a colon. */
function parse(toolId: string): [kind: string, id: string] {
  const at = toolId.indexOf(':');
  return at === -1 ? [toolId, ''] : [toolId.slice(0, at), toolId.slice(at + 1)];
}

function rectangle(a: Tile, b: Tile): Tile[] {
  const tiles: Tile[] = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) {
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) tiles.push({ x, y });
  }
  return tiles;
}

/** The tiles a tool would act on when dragged from one tile to another. Buildings go where the drag ends. */
export function toolTiles(reg: Registry, toolId: string, from: Tile, to: Tile): Tile[] {
  const [kind, id] = parse(toolId);
  if (kind === 'road') return linePath(from, to);
  if (kind !== 'building') return rectangle(from, to);
  const [width, height] = reg.buildings.get(id)!.size;
  return rectangle(to, { x: to.x + width - 1, y: to.y + height - 1 });
}

export function applyTool(city: City, reg: Registry, toolId: string, from: Tile, to: Tile): Result {
  const [kind, id] = parse(toolId);
  if (kind === 'road') return buildRoad(city, reg, id, linePath(from, to));
  if (kind === 'zone') return zoneTiles(city, reg, id, rectangle(from, to));
  if (kind === 'building') return placeBuilding(city, reg, id, to.x, to.y);
  bulldoze(city, rectangle(from, to));
  return { ok: true, cost: 0 };
}

/** What `applyTool` would say, found by running it on a copy of everything it can change. */
export function trialTool(city: City, reg: Registry, toolId: string, from: Tile, to: Tile): Result {
  const copy: City = {
    ...city,
    roads: city.roads.slice(),
    zones: city.zones.slice(),
    buildingAt: city.buildingAt.slice(),
    buildings: new Map(city.buildings),
    load: city.load.slice(),
  };
  return applyTool(copy, reg, toolId, from, to);
}

export interface InputHost {
  view: CityView;
  reg: Registry;
  city(): City;
  tool(): string;
  /** Called after a tool has been used, whether or not it was refused, with any building it placed. */
  done(result: Result, placed?: Building): void;
}

export interface ToolInput {
  /** Redraws the preview. Pass true when the city or the tool has changed. */
  refresh(changed?: boolean): void;
  /** Drops any drag, without acting. */
  cancel(): void;
}

/** Gives the left mouse button to the picked tool: press, drag to size, release to act. Escape cancels. */
export function attachInput(canvas: HTMLCanvasElement, host: InputHost): ToolInput {
  let pointer: { x: number; y: number } | null = null;
  let start: Tile | null = null;
  let end: Tile | null = null;
  let shown = '';

  const refresh = (changed = false) => {
    // The camera may have moved under a still pointer, so the tile is picked again.
    const under = pointer && host.view.pickTile(pointer.x, pointer.y);
    // A drag that leaves the map keeps its last tile.
    end = under ?? (start ? end : null);
    const key = JSON.stringify([start, end, host.tool()]);
    if (key === shown && !changed) return;
    shown = key;
    if (!end) return host.view.preview([], true);
    const from = start ?? end;
    const ok = trialTool(host.city(), host.reg, host.tool(), from, end).ok;
    host.view.preview(toolTiles(host.reg, host.tool(), from, end), ok);
  };

  const cancel = () => {
    start = null;
    refresh(true);
  };

  const finish = () => {
    refresh();
    if (!start || !end) return;
    const from = start;
    start = null;
    const city = host.city();
    const next = city.nextId;
    const result = applyTool(city, host.reg, host.tool(), from, end);
    host.done(result, city.buildings.get(next));
    refresh(true);
  };

  canvas.addEventListener('pointerdown', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    start = host.view.pickTile(e.clientX, e.clientY);
    refresh();
  });
  canvas.addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    // With another button still held, releasing the left one only shows up as a move.
    if (start && !(e.buttons & 1)) finish();
    else refresh();
  });
  canvas.addEventListener('pointerup', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (e.button === 0) finish();
  });
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('pointerleave', () => {
    if (start) return;
    pointer = null;
    refresh();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cancel();
  });
  window.addEventListener('blur', cancel);

  return { refresh, cancel };
}
