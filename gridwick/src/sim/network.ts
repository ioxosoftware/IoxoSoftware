import type { City } from './city';

/** The road tiles that share an edge with tile i. */
export function adjacentRoads({ size, roads }: City, i: number): number[] {
  const x = i % size;
  const next: number[] = [];
  if (x > 0 && roads[i - 1] !== null) next.push(i - 1);
  if (x < size - 1 && roads[i + 1] !== null) next.push(i + 1);
  if (i >= size && roads[i - size] !== null) next.push(i - size);
  if (i < size * (size - 1) && roads[i + size] !== null) next.push(i + size);
  return next;
}

/** A component id for each road tile, numbered from 0, and -1 off road. */
export function roadComponents(city: City): Int32Array {
  const { size, roads } = city;
  const component = new Int32Array(size * size).fill(-1);
  let next = 0;
  for (let start = 0; start < roads.length; start++) {
    if (roads[start] === null || component[start] !== -1) continue;
    const open = [start];
    component[start] = next;
    while (open.length > 0) {
      for (const i of adjacentRoads(city, open.pop()!)) {
        if (component[i] === -1) {
          component[i] = next;
          open.push(i);
        }
      }
    }
    next++;
  }
  return component;
}
