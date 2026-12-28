import type { City } from './city';

/** The next number in [0,1). The state lives in the city, so a saved city carries on the same way. */
export function nextRandom(city: City): number {
  city.rng = (city.rng + 0x6d2b79f5) >>> 0;
  let t = city.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
