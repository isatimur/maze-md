// Maze shapes. Each builder returns the same geometry, in cell units:
//   w, h        size of the maze
//   cells       cell count; passages: the carved tree, pairs of cell ids
//   start, finish, route   cell ids; route is the one way from start to finish
//   walls       polylines [x0, y0, x1, y1, ...] drawn as they are
//   inner       polylines drawn inside `clip` (a closed polygon), or []
//   solution    the route as one polyline, opening to opening
//   marks       where the start and finish labels go
// One cell is 1 unit wide: a grid square, a ring of the circle, or the
// distance between two honeycomb centres.

import { carve, solve, hashSeed, rng } from './maze.mjs';

export const SHAPES = ['rectangle', 'circle', 'hexagon', 'heart', 'star', 'mask'];
export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];
export const DEFAULT_DIFFICULTY = 'medium';

/** What a difficulty means for each shape. */
export const SIZES = {
  rectangle: [10, 16, 24, 34], // columns and rows
  circle: [5, 8, 12, 17], // rings around the centre
  hexagon: [4, 6, 9, 13], // honeycomb cells from the centre to an edge
  heart: [13, 19, 27, 37], // grid columns across the heart
  star: [15, 21, 29, 39], // grid columns across the star
  mask: [1, 2, 3, 4], // maze cells per mask character, each way
};
export const MASK_MAX = 40; // characters per side
export const GRID_MAX = 80; // maze cells per side

const TAU = Math.PI * 2;
const UP = [0, -1];
const DOWN = [0, 1];
const LEFT = [-1, 0];
const RIGHT = [1, 0];

// ---------- square grids: rectangle and mask ----------

/** Wall runs of a square grid. `owner` says which room a cell belongs to (-1: no cell). */
function gridWalls(cols, rows, owner, isOpen, boundary, openings) {
  const walls = [];
  const at = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i);
  const wall = (a, b, edge) => {
    const oa = a < 0 ? -1 : owner[a];
    const ob = b < 0 ? -1 : owner[b];
    if (oa < 0 && ob < 0) return false;
    if (oa < 0 || ob < 0) return boundary && !openings.has(edge);
    if (oa === ob) return false;
    return !isOpen(a, b);
  };
  for (let i = 0; i <= cols; i++) {
    let from = -1;
    for (let j = 0; j <= rows; j++) {
      const w = j < rows && wall(at(i - 1, j), at(i, j), `v${i},${j}`);
      if (w && from < 0) from = j;
      if (!w && from >= 0) {
        walls.push([i, from, i, j]);
        from = -1;
      }
    }
  }
  for (let j = 0; j <= rows; j++) {
    let from = -1;
    for (let i = 0; i <= cols; i++) {
      const w = i < cols && wall(at(i, j - 1), at(i, j), `h${i},${j}`);
      if (w && from < 0) from = i;
      if (!w && from >= 0) {
        walls.push([from, j, i, j]);
        from = -1;
      }
    }
  }
  return walls;
}

/** Number the real cells and list their neighbours. */
function gridGraph(cols, rows, real, passable) {
  const n = cols * rows;
  const gid = new Int32Array(n).fill(-1);
  const cellOf = [];
  for (let c = 0; c < n; c++) {
    if (real[c]) {
      gid[c] = cellOf.length;
      cellOf.push(c);
    }
  }
  const adj = cellOf.map(() => []);
  for (const c of cellOf) {
    const i = c % cols;
    for (const d of [i + 1 < cols ? c + 1 : -1, c + cols < n ? c + cols : -1]) {
      if (d >= 0 && real[d] && passable(c, d)) {
        adj[gid[c]].push(gid[d]);
        adj[gid[d]].push(gid[c]);
      }
    }
  }
  return { gid, cellOf, adj };
}

function maskGrid(cols, rows, real, startCells, finishCells, rand) {
  const n = cols * rows;
  const owner = new Int32Array(n);
  for (let c = 0; c < n; c++) owner[c] = real[c] ? c : -1;
  const { gid, cellOf, adj } = gridGraph(cols, rows, real, () => true);
  const passages = carve(cellOf.length, adj, rand);
  const open = new Set(passages.map(([a, b]) => Math.min(cellOf[a], cellOf[b]) * n + Math.max(cellOf[a], cellOf[b])));
  const isOpen = (a, b) => open.has(Math.min(a, b) * n + Math.max(a, b));

  const free = (c, [dx, dy]) => {
    const i = (c % cols) + dx;
    const j = Math.floor(c / cols) + dy;
    return i < 0 || j < 0 || i >= cols || j >= rows || !real[j * cols + i];
  };
  const pick = (cands, dirs, not) => {
    for (const dir of dirs) for (const c of cands) if (c !== not && free(c, dir)) return { c, dir };
    return { c: cands.find((c) => c !== not) ?? cands[0], dir: null };
  };
  const s = pick(startCells, [UP, LEFT, RIGHT, DOWN], -1);
  const f = pick(finishCells, [DOWN, RIGHT, LEFT, UP], s.c);
  const openings = new Set();
  const mark = ({ c, dir }) => {
    const i = c % cols;
    const j = Math.floor(c / cols);
    if (!dir) return { x: i + 0.5, y: j + 0.5, kind: 'dot' };
    const [dx, dy] = dir;
    openings.add(dx ? `v${i + (dx > 0 ? 1 : 0)},${j}` : `h${i},${j + (dy > 0 ? 1 : 0)}`);
    return { x: i + 0.5 + dx / 2, y: j + 0.5 + dy / 2, nx: dx, ny: dy, kind: 'open' };
  };
  const marks = { start: mark(s), finish: mark(f) };
  const route = solve(cellOf.length, passages, gid[s.c], gid[f.c]);
  const solution = [];
  if (marks.start.kind === 'open') solution.push(marks.start.x, marks.start.y);
  for (const g of route) solution.push((cellOf[g] % cols) + 0.5, Math.floor(cellOf[g] / cols) + 0.5);
  if (marks.finish.kind === 'open') solution.push(marks.finish.x, marks.finish.y);
  return {
    w: cols, h: rows, cells: cellOf.length, passages, start: gid[s.c], finish: gid[f.c], route,
    walls: gridWalls(cols, rows, owner, isOpen, true, openings), inner: [], clip: null, solution, marks,
  };
}

/** Read a text-art mask. Returns the scaled cell grid and the S and F cells. */
export function readMask(lines, scale) {
  const rows0 = lines.length;
  const cols0 = Math.max(...lines.map((l) => [...l].length));
  const cols = cols0 * scale;
  const rows = rows0 * scale;
  const real = new Uint8Array(cols * rows);
  const start = [];
  const finish = [];
  lines.forEach((line, j0) => {
    [...line].forEach((ch, i0) => {
      if (ch === '.' || ch === ' ') return;
      for (let b = 0; b < scale; b++) {
        for (let a = 0; a < scale; a++) {
          const c = (j0 * scale + b) * cols + i0 * scale + a;
          real[c] = 1;
          if (ch === 'S' || ch === 's') start.push(c);
          if (ch === 'F' || ch === 'f') finish.push(c);
        }
      }
    });
  });
  return { cols, rows, real, start, finish };
}

/** Count the separate parts of a mask (cells joined by their sides). */
export function maskParts(lines) {
  const { cols, rows, real } = readMask(lines, 1);
  const seen = new Uint8Array(cols * rows);
  let parts = 0;
  let cells = 0;
  for (let c = 0; c < cols * rows; c++) {
    if (!real[c] || seen[c]) continue;
    parts++;
    const stack = [c];
    seen[c] = 1;
    while (stack.length) {
      const x = stack.pop();
      cells++;
      const i = x % cols;
      for (const d of [i > 0 ? x - 1 : -1, i + 1 < cols ? x + 1 : -1, x - cols, x + cols]) {
        if (d >= 0 && d < cols * rows && real[d] && !seen[d]) {
          seen[d] = 1;
          stack.push(d);
        }
      }
    }
  }
  return { parts, cells };
}

// ---------- outline shapes on a square grid: heart and star ----------

function heartPolygon(count = 240) {
  const pts = [];
  for (let k = 0; k < count; k++) {
    const t = (k / count) * TAU;
    pts.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
  }
  return { pts, start: 0, finish: count / 2 }; // the notch and the tip
}

function starPolygon() {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 0.54 : 1;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  return { pts, start: 0, finish: 5 }; // the top point and the notch between the feet
}

const PAD = 0.2;

function outlineGrid({ pts: raw, start: startAt, finish: finishAt }, cols, rand) {
  // Fit the polygon into `cols` columns.
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const k = (cols - 2 * PAD) / (Math.max(...xs) - minX);
  const height = (Math.max(...ys) - minY) * k;
  const rows = Math.ceil(height + 2 * PAD);
  const offY = (rows - height) / 2;
  const pts = raw.map(([x, y]) => [(x - minX) * k + PAD, (y - minY) * k + offY]);
  const P = pts.length;
  const inside = (x, y) => {
    let hit = false;
    for (let a = 0, b = P - 1; a < P; b = a++) {
      const [xa, ya] = pts[a];
      const [xb, yb] = pts[b];
      if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) hit = !hit;
    }
    return hit;
  };

  // How much of each cell and of each grid edge lies inside the outline.
  const n = cols * rows;
  const K = 5;
  const E = 8;
  const frac = new Float32Array(n);
  const vEdge = new Float32Array((cols + 1) * rows);
  const hEdge = new Float32Array(cols * (rows + 1));
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let hits = 0;
      for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) if (inside(i + (a + 0.5) / K, j + (b + 0.5) / K)) hits++;
      frac[j * cols + i] = hits / (K * K);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= cols; i++) {
      let hits = 0;
      for (let e = 0; e < E; e++) if (inside(i, j + (e + 0.5) / E)) hits++;
      vEdge[j * (cols + 1) + i] = hits / E;
    }
  }
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < cols; i++) {
      let hits = 0;
      for (let e = 0; e < E; e++) if (inside(i + (e + 0.5) / E, j)) hits++;
      hEdge[j * cols + i] = hits / E;
    }
  }
  /** Inside share of the edge between two neighbour cells. */
  const shared = (a, b) => {
    const lo = Math.min(a, b);
    const i = lo % cols;
    const j = Math.floor(lo / cols);
    return Math.abs(a - b) === 1 ? vEdge[j * (cols + 1) + i + 1] : hEdge[(j + 1) * cols + i];
  };
  const neighbours = (c) => {
    const i = c % cols;
    return [i > 0 ? c - 1 : -1, i + 1 < cols ? c + 1 : -1, c - cols, c + cols].filter((d) => d >= 0 && d < n);
  };

  // A real cell holds a corridor. Two real cells can join when the edge between them is clear.
  const real = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    real[c] = frac[c] >= 0.45 && inside((c % cols) + 0.5, Math.floor(c / cols) + 0.5) ? 1 : 0;
  }
  const passable = (a, b) => {
    if (shared(a, b) < 0.75) return false;
    const ax = (a % cols) + 0.5;
    const ay = Math.floor(a / cols) + 0.5;
    const bx = (b % cols) + 0.5;
    const by = Math.floor(b / cols) + 0.5;
    for (const t of [0.25, 0.5, 0.75]) if (!inside(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    return true;
  };
  // Keep the largest connected group of real cells.
  const group = new Int32Array(n).fill(-1);
  let best = -1;
  let bestSize = 0;
  for (let c = 0; c < n; c++) {
    if (!real[c] || group[c] >= 0) continue;
    const stack = [c];
    group[c] = c;
    let size = 0;
    while (stack.length) {
      const x = stack.pop();
      size++;
      for (const d of neighbours(x)) {
        if (real[d] && group[d] < 0 && passable(x, d)) {
          group[d] = c;
          stack.push(d);
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = c;
    }
  }
  for (let c = 0; c < n; c++) if (group[c] !== best) real[c] = 0;

  // Every partial cell at the outline joins the room of the nearest real cell,
  // so the space between the grid and the outline never links two corridors.
  const owner = new Int32Array(n).fill(-1);
  const queue = [];
  for (let c = 0; c < n; c++) {
    if (real[c]) {
      owner[c] = c;
      queue.push(c);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q];
    for (const d of neighbours(c)) {
      if (owner[d] < 0 && shared(c, d) > 0) {
        owner[d] = owner[c];
        queue.push(d);
      }
    }
  }
  for (let c = 0; c < n; c++) {
    if (owner[c] < 0 && (frac[c] > 0 || neighbours(c).some((d) => shared(c, d) > 0))) owner[c] = n + c;
  }

  const { gid, cellOf, adj } = gridGraph(cols, rows, real, passable);
  const passages = carve(cellOf.length, adj, rand);
  const open = new Set(passages.map(([a, b]) => Math.min(cellOf[a], cellOf[b]) * n + Math.max(cellOf[a], cellOf[b])));
  const isOpen = (a, b) => real[a] && real[b] && open.has(Math.min(a, b) * n + Math.max(a, b));

  // Walk the outline by distance, to cut the two openings.
  const cum = [0];
  for (let a = 0; a < P; a++) {
    const [x0, y0] = pts[a];
    const [x1, y1] = pts[(a + 1) % P];
    cum.push(cum[a] + Math.hypot(x1 - x0, y1 - y0));
  }
  const total = cum[P];
  const wrap = (s) => ((s % total) + total) % total;
  const segmentAt = (s) => {
    let lo = 0;
    let hi = P - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= s) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const at = (s0) => {
    const s = wrap(s0);
    const a = segmentAt(s);
    const [x0, y0] = pts[a];
    const [x1, y1] = pts[(a + 1) % P];
    const len = cum[a + 1] - cum[a] || 1;
    const t = (s - cum[a]) / len;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    let nx = -(y1 - y0) / len;
    let ny = (x1 - x0) / len;
    if (!inside(x + nx * 0.05, y + ny * 0.05)) {
      nx = -nx;
      ny = -ny;
    }
    return { x, y, nx, ny }; // the normal points into the shape
  };
  const ownerAt = (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : owner[j * cols + i];
  };
  const GAP = 0.4;
  /** An opening at distance s works when the gap and the way to the cell centre stay in one room. */
  const tryOpening = (s, not) => {
    const p = at(s);
    const qx = p.x + p.nx * 0.08;
    const qy = p.y + p.ny * 0.08;
    if (!inside(qx, qy)) return null;
    const c = ownerAt(qx, qy);
    if (c < 0 || c >= n || !real[c] || c === not) return null;
    for (let t = -GAP; t <= GAP + 1e-9; t += 0.04) {
      const r = at(s + t);
      const rx = r.x + r.nx * 0.08;
      const ry = r.y + r.ny * 0.08;
      if (!inside(rx, ry) || ownerAt(rx, ry) !== c) return null;
    }
    const cx = (c % cols) + 0.5;
    const cy = Math.floor(c / cols) + 0.5;
    for (let t = 0; t <= 16; t++) {
      const x = cx + ((qx - cx) * t) / 16;
      const y = cy + ((qy - cy) * t) / 16;
      if (!inside(x, y) || ownerAt(x, y) !== c) return null;
    }
    return { s: wrap(s), c, x: p.x, y: p.y };
  };
  const findOpening = (vertex, not) => {
    for (let step = 0; step * 0.05 < total / 2; step++) {
      for (const sign of step ? [1, -1] : [1]) {
        const found = tryOpening(cum[vertex] + sign * step * 0.05, not);
        if (found) return found;
      }
    }
    throw new Error('no place for an opening on this outline');
  };
  const s = findOpening(startAt, -1);
  const f = findOpening(finishAt, s.c);

  /** The outline from distance a forward to distance b. */
  const piece = (a0, b0) => {
    const line = [];
    const a = wrap(a0);
    const b = wrap(b0);
    const end = b > a ? b : b + total;
    const first = at(a);
    line.push(first.x, first.y);
    for (let v = segmentAt(a) + 1; ; v++) {
      const d = cum[v % P] + Math.floor(v / P) * total;
      if (d >= end) break;
      if (d > a) line.push(pts[v % P][0], pts[v % P][1]);
    }
    const last = at(b);
    line.push(last.x, last.y);
    return line;
  };
  const walls = [piece(s.s + GAP, f.s - GAP), piece(f.s + GAP, s.s - GAP)];

  const route = solve(cellOf.length, passages, gid[s.c], gid[f.c]);
  const solution = [s.x, s.y];
  for (const g of route) solution.push((cellOf[g] % cols) + 0.5, Math.floor(cellOf[g] / cols) + 0.5);
  solution.push(f.x, f.y);
  return {
    w: cols, h: rows, cells: cellOf.length, passages, start: gid[s.c], finish: gid[f.c], route,
    walls, inner: gridWalls(cols, rows, owner, isOpen, false, new Set()), clip: pts.flat(), solution,
    marks: {
      // `clear`: how far the label must lift to stand outside the shape (the heart's notch is deep).
      start: { x: s.x, y: s.y, nx: 0, ny: -1, kind: 'open', clear: s.y },
      finish: { x: f.x, y: f.y, nx: 0, ny: 1, kind: 'open', clear: 0 },
    },
  };
}

// ---------- circle: rings around a centre room ----------

function arc(r, a0, a1, cx, cy, out = []) {
  const steps = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 60)));
  for (let k = 0; k <= steps; k++) {
    const a = a0 + ((a1 - a0) * k) / steps;
    out.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return out;
}

function circleMaze(rings, rand) {
  const r0 = Math.max(1.3, 0.28 * rings); // the centre room
  const R = r0 + rings;
  const counts = [1];
  const base = [0];
  for (let k = 1; k <= rings; k++) {
    let c = k === 1 ? 6 : counts[k - 1];
    while ((TAU * (r0 + k - 1)) / c > 1.6) c *= 2;
    counts.push(c);
    base.push(base[k - 1] + counts[k - 1]);
  }
  const n = base[rings] + counts[rings];
  const id = (k, i) => base[k] + (((i % counts[k]) + counts[k]) % counts[k]);
  const parent = (k, i) => (k === 1 ? 0 : id(k - 1, Math.floor((i * counts[k - 1]) / counts[k])));
  const adj = Array.from({ length: n }, () => []);
  const join = (a, b) => {
    adj[a].push(b);
    adj[b].push(a);
  };
  for (let k = 1; k <= rings; k++) {
    for (let i = 0; i < counts[k]; i++) {
      join(id(k, i), id(k, i + 1));
      join(id(k, i), parent(k, i));
    }
  }
  const passages = carve(n, adj, rand);
  const open = new Set(passages.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b)));
  const isOpen = (a, b) => open.has(Math.min(a, b) * n + Math.max(a, b));

  const step = (k) => TAU / counts[k];
  const zero = -Math.PI / 2 - step(rings) / 2; // the top of the circle is the middle of an outer cell
  const walls = [];
  const gap = Math.min(step(rings) * 0.4, 0.42 / R);
  walls.push(arc(R, -Math.PI / 2 + gap, -Math.PI / 2 + TAU - gap, R, R));
  for (let k = 1; k <= rings; k++) {
    const inner = r0 + k - 1;
    const st = step(k);
    let from = -1;
    for (let i = 0; i <= counts[k]; i++) {
      const w = i < counts[k] && !isOpen(id(k, i), parent(k, i));
      if (w && from < 0) from = i;
      if (!w && from >= 0) {
        walls.push(arc(inner, zero + from * st, zero + i * st, R, R));
        from = -1;
      }
    }
    for (let i = 0; i < counts[k]; i++) {
      if (isOpen(id(k, i - 1), id(k, i))) continue;
      const a = zero + i * st;
      walls.push([R + inner * Math.cos(a), R + inner * Math.sin(a), R + (inner + 1) * Math.cos(a), R + (inner + 1) * Math.sin(a)]);
    }
  }

  const start = id(rings, 0);
  const route = solve(n, passages, start, 0);
  const where = (cell) => {
    if (cell === 0) return { k: 0, r: 0, a: 0 };
    let k = 1;
    while (k < rings && cell >= base[k + 1]) k++;
    return { k, r: r0 + k - 0.5, a: zero + (cell - base[k] + 0.5) * step(k) };
  };
  /** The short way round from angle a to angle b. */
  const turn = (a, b) => {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  const solution = [R, 0];
  let here = where(start);
  solution.push(R + here.r * Math.cos(here.a), R + here.r * Math.sin(here.a));
  for (let q = 1; q < route.length; q++) {
    const next = where(route[q]);
    if (next.k === 0) solution.push(R, R);
    else if (here.k === 0) solution.push(R + next.r * Math.cos(next.a), R + next.r * Math.sin(next.a));
    else if (next.k === here.k) arc(here.r, here.a, here.a + turn(here.a, next.a), R, R, solution);
    else if (next.k < here.k) {
      solution.push(R + next.r * Math.cos(here.a), R + next.r * Math.sin(here.a));
      arc(next.r, here.a, here.a + turn(here.a, next.a), R, R, solution);
    } else {
      arc(here.r, here.a, here.a + turn(here.a, next.a), R, R, solution);
      solution.push(R + next.r * Math.cos(next.a), R + next.r * Math.sin(next.a));
    }
    here = next;
  }
  return {
    w: 2 * R, h: 2 * R, cells: n, passages, start, finish: 0, route, walls, inner: [], clip: null, solution,
    marks: { start: { x: R, y: 0, nx: 0, ny: -1, kind: 'open' }, finish: { x: R, y: R, r: r0, kind: 'centre' } },
  };
}

// ---------- hexagon: a honeycomb ----------

function hexMaze(radius, rand) {
  const side = 1 / Math.sqrt(3);
  const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const index = new Map();
  const cells = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      index.set(`${q},${r}`, cells.length);
      cells.push([q, r]);
    }
  }
  const n = cells.length;
  const ox = 1.5 * side * radius + side;
  const oy = radius + 0.5;
  const centre = ([q, r]) => [ox + 1.5 * side * q, oy + r + q / 2];
  const near = (c, d) => index.get(`${cells[c][0] + dirs[d][0]},${cells[c][1] + dirs[d][1]}`) ?? -1;
  const adj = cells.map((_, c) => dirs.map((_, d) => near(c, d)).filter((x) => x >= 0));
  const passages = carve(n, adj, rand);
  const open = new Set(passages.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b)));
  const start = index.get(`0,${-radius}`);
  const finish = index.get(`0,${radius}`);
  const walls = [];
  cells.forEach((cell, c) => {
    const [cx, cy] = centre(cell);
    dirs.forEach(([dq, dr], d) => {
      const other = near(c, d);
      if (other >= 0 && (other < c || open.has(Math.min(c, other) * n + Math.max(c, other)))) return;
      if (other < 0 && ((c === start && d === 2) || (c === finish && d === 5))) return;
      const a = Math.atan2(dr + dq / 2, 1.5 * side * dq);
      walls.push([
        cx + side * Math.cos(a - Math.PI / 6), cy + side * Math.sin(a - Math.PI / 6),
        cx + side * Math.cos(a + Math.PI / 6), cy + side * Math.sin(a + Math.PI / 6),
      ]);
    });
  });
  const route = solve(n, passages, start, finish);
  const solution = [ox, 0];
  for (const c of route) solution.push(...centre(cells[c]));
  solution.push(ox, 2 * oy);
  return {
    w: 2 * ox, h: 2 * oy, cells: n, passages, start, finish, route, walls, inner: [], clip: null, solution,
    marks: { start: { x: ox, y: 0, nx: 0, ny: -1, kind: 'open' }, finish: { x: ox, y: 2 * oy, nx: 0, ny: 1, kind: 'open' } },
  };
}

// ---------- one entry point ----------

/** The seed a maze uses when it names none: its position in the list, from 1. */
export const defaultSeed = (index) => index + 1;

/**
 * Build one maze from its entry in the document. The same entry gives the same maze, always.
 * @param {object} spec  { shape, difficulty, seed, rings, columns, rows, mask }
 * @param {number} index position in the list (the default seed)
 */
export function buildMaze(spec, index = 0) {
  const shape = spec.shape;
  const level = Math.max(0, DIFFICULTIES.indexOf(spec.difficulty ?? DEFAULT_DIFFICULTY));
  const rand = rng(hashSeed(`${shape}:${spec.seed ?? defaultSeed(index)}`));
  const size = SIZES[shape]?.[level];
  let maze;
  if (shape === 'rectangle') {
    const cols = spec.columns ?? size;
    const rows = spec.rows ?? size;
    maze = maskGrid(cols, rows, new Uint8Array(cols * rows).fill(1), [0], [cols * rows - 1], rand);
  } else if (shape === 'mask') {
    const m = readMask(spec.mask, size);
    const all = [];
    for (let c = 0; c < m.real.length; c++) if (m.real[c]) all.push(c);
    maze = maskGrid(m.cols, m.rows, m.real, m.start.length ? m.start : all, m.finish.length ? m.finish : all.slice().reverse(), rand);
  } else if (shape === 'circle') maze = circleMaze(spec.rings ?? size, rand);
  else if (shape === 'hexagon') maze = hexMaze(size, rand);
  else if (shape === 'heart') maze = outlineGrid(heartPolygon(), size, rand);
  else if (shape === 'star') maze = outlineGrid(starPolygon(), size, rand);
  else throw new Error(`unknown shape "${shape}"; use one of: ${SHAPES.join(', ')}`);
  return { shape, ...maze };
}
