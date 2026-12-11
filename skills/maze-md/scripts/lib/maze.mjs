// The maze as a graph: a seeded random generator, a spanning-tree carver,
// a solver and the check that the result is a perfect maze.

/** Turn any seed (number or text) into a 32-bit integer (FNV-1a). */
export function hashSeed(seed) {
  const s = String(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: small, fast and the same on every machine. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Carve a spanning tree over the cells (a "growing tree": mostly the newest
 * cell, sometimes a random one, which adds side branches to long corridors).
 * @param {number} n       cell count
 * @param {number[][]} adj neighbours of each cell
 * @returns {number[][]} passages, n - 1 pairs [a, b]
 */
export function carve(n, adj, rand, branch = 0.14) {
  const seen = new Uint8Array(n);
  const passages = [];
  const first = Math.floor(rand() * n);
  seen[first] = 1;
  const active = [first];
  while (active.length) {
    const k = rand() < branch ? Math.floor(rand() * active.length) : active.length - 1;
    const c = active[k];
    const open = adj[c].filter((d) => !seen[d]);
    if (!open.length) {
      active.splice(k, 1);
      continue;
    }
    const d = open[Math.floor(rand() * open.length)];
    seen[d] = 1;
    passages.push([c, d]);
    active.push(d);
  }
  return passages;
}

function links(n, passages) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of passages) {
    out[a].push(b);
    out[b].push(a);
  }
  return out;
}

/** The cells on the way from start to finish, both included. Null when there is no way. */
export function solve(n, passages, start, finish) {
  const next = links(n, passages);
  const from = new Int32Array(n).fill(-1);
  from[start] = start;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    if (c === finish) break;
    for (const d of next[c]) {
      if (from[d] === -1) {
        from[d] = c;
        queue.push(d);
      }
    }
  }
  if (from[finish] === -1) return null;
  const path = [finish];
  while (path[path.length - 1] !== start) path.push(from[path[path.length - 1]]);
  return path.reverse();
}

/** A perfect maze is a tree: every cell reached, and exactly n - 1 passages. */
export function isPerfect(n, passages) {
  if (passages.length !== n - 1) return false;
  const next = links(n, passages);
  const seen = new Uint8Array(n);
  seen[0] = 1;
  const queue = [0];
  for (let i = 0; i < queue.length; i++) {
    for (const d of next[queue[i]]) {
      if (!seen[d]) {
        seen[d] = 1;
        queue.push(d);
      }
    }
  }
  return queue.length === n;
}
