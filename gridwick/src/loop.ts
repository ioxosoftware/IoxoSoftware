/** How long a day lasts at speed 1. */
const DAY_MS = 1000;
/** The most days run in one go, so that a tab left in the background does not leap ahead. */
const MAX_DAYS = 5;

export type Speed = 0 | 1 | 3;

/** How many days are now due, and the time left over towards the next one. */
export function advance(acc: number, dtMs: number, speed: Speed): { days: number; acc: number } {
  const total = acc + dtMs * speed;
  const days = Math.floor(total / DAY_MS);
  // Days beyond the limit are dropped, not owed.
  if (days > MAX_DAYS) return { days: MAX_DAYS, acc: 0 };
  return { days, acc: total - days * DAY_MS };
}
