import type { Tile } from '../sim/actions';

/** The tile under a point on the ground: one world unit per tile, the map centred on the origin. */
export function worldToTile(px: number, pz: number, size: number): Tile | null {
  const x = Math.floor(px + size / 2);
  const y = Math.floor(pz + size / 2);
  // Written so that NaN fails too.
  return x >= 0 && y >= 0 && x < size && y < size ? { x, y } : null;
}

/** Where the middle of a tile (or tile column, or row) lies on a world axis. */
export function tileCentre(tile: number, size: number): number {
  return tile + 0.5 - size / 2;
}
