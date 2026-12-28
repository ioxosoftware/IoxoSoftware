import type { City } from './city';

/** A component id for each road tile, numbered from 0, and -1 off road. */
export function roadComponents(city: City): Int32Array {
  const { size, roads } = city;
  const component = new Int32Array(size * size).fill(-1);
  let next = 0;
  for (let start = 0; start < roads.length; start++) {
    if (roads[start] === null || component[start] !== -1) continue;
    const open = [start];
    component[start] = next;
    const visit = (i: number) => {
      if (roads[i] !== null && component[i] === -1) {
        component[i] = next;
        open.push(i);
      }
    };
    while (open.length > 0) {
      const i = open.pop()!;
      const x = i % size;
      if (x > 0) visit(i - 1);
      if (x < size - 1) visit(i + 1);
      if (i >= size) visit(i - size);
      if (i < size * (size - 1)) visit(i + size);
    }
    next++;
  }
  return component;
}
