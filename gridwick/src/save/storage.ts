import type { Registry } from '../content/types';
import type { City } from '../sim/city';
import { deserialize, serialize, type LoadResult } from './serialize';

const KEY = 'gridwick.save';

/** False if the storage would not take it, for example because it is full. */
export function saveToStorage(s: Pick<Storage, 'setItem'>, city: City, reg: Registry): boolean {
  try {
    s.setItem(KEY, serialize(city, reg));
    return true;
  } catch {
    return false;
  }
}

/** The saved city, or null if there is no save or the storage cannot be read. */
export function loadFromStorage(s: Pick<Storage, 'getItem'>, reg: Registry): LoadResult | null {
  let saved: string | null;
  try {
    saved = s.getItem(KEY);
  } catch {
    return null;
  }
  return saved === null ? null : deserialize(saved, reg);
}
