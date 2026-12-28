/** Width of the square in the middle of the map that is always land. */
const START_AREA = 16;
/** Part of the map outside the start area that is water. */
const WATER_SHARE = 0.2;

/** A fixed number in [0,1) for one lattice point. */
function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(seed, 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smoothly interpolated lattice noise, with lattice points `cell` tiles apart. */
function valueNoise(x: number, y: number, cell: number, seed: number): number {
  const gx = Math.floor(x / cell);
  const gy = Math.floor(y / cell);
  const fade = (t: number) => t * t * (3 - 2 * t);
  const tx = fade(x / cell - gx);
  const ty = fade(y / cell - gy);
  const top = hash(gx, gy, seed) * (1 - tx) + hash(gx + 1, gy, seed) * tx;
  const bottom = hash(gx, gy + 1, seed) * (1 - tx) + hash(gx + 1, gy + 1, seed) * tx;
  return top * (1 - ty) + bottom * ty;
}

/** 1 for water, 0 for land, one entry per tile. The lowest ground outside the start area floods. */
export function generateWater(size: number, seed: number): Uint8Array {
  const from = Math.floor((size - START_AREA) / 2);
  const inStart = (v: number) => v >= from && v < from + START_AREA;
  const open: { index: number; height: number }[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inStart(x) && inStart(y)) continue;
      // Raising the middle keeps shores from hugging the edges of the start area.
      const lift = Math.max(0, 1 - Math.hypot(x - size / 2, y - size / 2) / (size * 0.4)) * 0.5;
      const height = valueNoise(x, y, 16, seed) + 0.4 * valueNoise(x, y, 6, seed + 1) + lift;
      open.push({ index: y * size + x, height });
    }
  }
  open.sort((a, b) => a.height - b.height);
  const water = new Uint8Array(size * size);
  for (const tile of open.slice(0, Math.floor(open.length * WATER_SHARE))) water[tile.index] = 1;
  return water;
}
