/** The distance of a road tile with no way to any open job. */
export const UNREACHABLE = 0x7fffffff;

/**
 * How far each road tile is from the nearest tile that still offers a job. It is kept up to
 * date as those tiles run out, at the cost of only the tiles whose distance changes.
 */
export class NearestJobs {
  readonly distance: Int32Array;
  private readonly lost: Uint8Array;

  /** `neighbours` holds four road tiles per tile, -1 where there is none. */
  constructor(private readonly neighbours: Int32Array, sources: Iterable<number>) {
    this.distance = new Int32Array(neighbours.length / 4).fill(UNREACHABLE);
    this.lost = new Uint8Array(neighbours.length / 4);
    const queue: number[] = [];
    for (const tile of sources) {
      this.distance[tile] = 0;
      queue.push(tile);
    }
    this.spread(queue, []);
  }

  /** The next tile on a shortest way to a job, or -1 if this tile offers one. */
  step(tile: number): number {
    const wanted = this.distance[tile] - 1;
    if (wanted < 0) return -1;
    for (let k = tile * 4; k < tile * 4 + 4; k++) {
      const next = this.neighbours[k];
      if (next !== -1 && this.distance[next] === wanted) return next;
    }
    throw new Error(`No way on from tile ${tile}`);
  }

  /** These tiles no longer offer a job. */
  remove(sources: number[]): void {
    const { distance, neighbours, lost } = this;
    // First find every tile left without a neighbour one step nearer, in order of distance.
    const affected: number[] = [];
    const check = [...sources];
    for (let head = 0; head < check.length; head++) {
      const tile = check[head];
      if (lost[tile]) continue;
      const d = distance[tile];
      let held = false;
      for (let k = tile * 4; k < tile * 4 + 4 && !held; k++) {
        const next = neighbours[k];
        held = d > 0 && next !== -1 && !lost[next] && distance[next] === d - 1;
      }
      if (held) continue;
      lost[tile] = 1;
      affected.push(tile);
      for (let k = tile * 4; k < tile * 4 + 4; k++) {
        const next = neighbours[k];
        if (next !== -1 && distance[next] === d + 1) check.push(next);
      }
    }

    // Then measure those again, starting from the tiles around them that did not change.
    for (const tile of affected) distance[tile] = UNREACHABLE;
    const edge: { tile: number; d: number }[] = [];
    for (const tile of affected) {
      let d = UNREACHABLE;
      for (let k = tile * 4; k < tile * 4 + 4; k++) {
        const next = neighbours[k];
        if (next !== -1 && !lost[next] && distance[next] < d - 1) d = distance[next] + 1;
      }
      if (d !== UNREACHABLE) edge.push({ tile, d });
    }
    for (const tile of affected) lost[tile] = 0;
    this.spread([], edge.sort((a, b) => a.d - b.d));
  }

  /**
   * Breadth-first from the tiles in `queue`, whose distances are set, joined by those in
   * `later` (nearest first) once the search has come as far as their distance.
   */
  private spread(queue: number[], later: { tile: number; d: number }[]): void {
    const { distance, neighbours } = this;
    let head = 0;
    let joined = 0;
    while (head < queue.length || joined < later.length) {
      if (joined < later.length && (head === queue.length || later[joined].d <= distance[queue[head]])) {
        const { tile, d } = later[joined++];
        if (d < distance[tile]) {
          distance[tile] = d;
          queue.push(tile);
        }
        continue;
      }
      const tile = queue[head++];
      const d = distance[tile] + 1;
      for (let k = tile * 4; k < tile * 4 + 4; k++) {
        const next = neighbours[k];
        if (next !== -1 && d < distance[next]) {
          distance[next] = d;
          queue.push(next);
        }
      }
    }
  }
}
