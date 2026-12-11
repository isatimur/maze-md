// The promises a maze makes:
//   1. it is perfect: exactly one way joins the start and the finish;
//   2. the drawn solution never crosses a wall;
//   3. the same seed gives the same maze.
// Checked on every example, on every shape at every difficulty, and on random seeds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMaze, SHAPES, DIFFICULTIES, SIZES } from '../skills/maze-md/scripts/lib/shapes.mjs';
import { isPerfect, solve, carve, rng, hashSeed } from '../skills/maze-md/scripts/lib/maze.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MASK = ['..##....##..', '.####..####.', 'S##########F', '.##########.', '..########..', '....####....', '.....##.....'];

/** Count the simple paths from a to b, stopping at 2. Written apart from the engine's solver. */
function countPaths(n, passages, a, b) {
  const next = Array.from({ length: n }, () => []);
  for (const [x, y] of passages) {
    next[x].push(y);
    next[y].push(x);
  }
  const seen = new Uint8Array(n);
  let found = 0;
  // An explicit stack: expert mazes are too deep for recursion.
  const stack = [[a, 0]];
  seen[a] = 1;
  while (stack.length && found < 2) {
    const top = stack[stack.length - 1];
    const [cell, i] = top;
    if (cell === b) {
      found++;
      seen[cell] = 0;
      stack.pop();
      continue;
    }
    if (i >= next[cell].length) {
      seen[cell] = 0;
      stack.pop();
      continue;
    }
    top[1]++;
    const d = next[cell][i];
    if (!seen[d]) {
      seen[d] = 1;
      stack.push([d, 0]);
    }
  }
  return found;
}

/** True when segments p-q and a-b cross at a point inside both. */
function crosses(px, py, qx, qy, ax, ay, bx, by) {
  const side = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  const d1 = side(ax, ay, bx, by, px, py);
  const d2 = side(ax, ay, bx, by, qx, qy);
  const d3 = side(px, py, qx, qy, ax, ay);
  const d4 = side(px, py, qx, qy, bx, by);
  return d1 * d2 < -1e-12 && d3 * d4 < -1e-12;
}

function wallCrossings(m) {
  let hits = 0;
  const s = m.solution;
  for (const wall of [...m.walls, ...m.inner]) {
    for (let w = 0; w + 3 < wall.length; w += 2) {
      for (let i = 0; i + 3 < s.length; i += 2) {
        if (crosses(s[i], s[i + 1], s[i + 2], s[i + 3], wall[w], wall[w + 1], wall[w + 2], wall[w + 3])) hits++;
      }
    }
  }
  return hits;
}

function assertSound(m, label) {
  assert.ok(m.cells >= 4, `${label}: has cells`);
  assert.ok(isPerfect(m.cells, m.passages), `${label}: every cell is reached and no passage closes a loop`);
  assert.notEqual(m.start, m.finish, `${label}: start and finish differ`);
  assert.equal(countPaths(m.cells, m.passages, m.start, m.finish), 1, `${label}: exactly one path`);
  assert.equal(m.route[0], m.start, label);
  assert.equal(m.route[m.route.length - 1], m.finish, label);
  const open = new Set(m.passages.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
  for (let i = 1; i < m.route.length; i++) {
    assert.ok(open.has(`${Math.min(m.route[i - 1], m.route[i])}-${Math.max(m.route[i - 1], m.route[i])}`), `${label}: the route uses passages only`);
  }
  assert.equal(wallCrossings(m), 0, `${label}: the solution crosses no wall`);
  for (const v of [...m.walls, ...m.inner, m.solution].flat()) assert.ok(Number.isFinite(v), `${label}: finite coordinates`);
}

test('every maze in every example is perfect and its solution crosses no wall', () => {
  for (const f of fs.readdirSync(path.join(root, 'examples')).filter((x) => x.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
    doc.mazes.forEach((spec, i) => assertSound(buildMaze(spec, i), `${f} maze ${i + 1}`));
  }
});

test('every shape at every difficulty, on several seeds', () => {
  for (const shape of SHAPES) {
    for (const difficulty of DIFFICULTIES) {
      for (const seed of [0, 1, 2, 'abc']) {
        assertSound(buildMaze({ shape, difficulty, seed, mask: MASK }), `${shape}/${difficulty}/${seed}`);
      }
    }
  }
});

test('property: 240 random seeds across the shapes stay perfect', () => {
  const SEED = 20261205;
  const r = rng(SEED);
  for (let i = 0; i < 240; i++) {
    const shape = SHAPES[i % SHAPES.length];
    const difficulty = DIFFICULTIES[Math.floor(r() * 3)]; // expert is covered above; this keeps the run short
    const seed = Math.floor(r() * 1e9);
    assertSound(buildMaze({ shape, difficulty, seed, mask: MASK }), `seed ${SEED}, case ${i}: ${shape}/${difficulty}/${seed}`);
  }
});

test('circle rings and rectangle sizes can be set by hand', () => {
  for (const rings of [3, 9, 24]) assertSound(buildMaze({ shape: 'circle', rings, seed: rings }), `rings ${rings}`);
  for (const [columns, rows] of [[4, 4], [60, 4], [7, 31], [60, 60]]) {
    const m = buildMaze({ shape: 'rectangle', columns, rows, seed: 9 });
    assert.equal(m.cells, columns * rows);
    assertSound(m, `${columns}x${rows}`);
  }
});

test('masks: S and F set the ends; a mask with no free side falls back to dots', () => {
  const m = buildMaze({ shape: 'mask', difficulty: 'easy', mask: ['###', '#S#', '#F#', '###'], seed: 1 });
  assertSound(m, 'walled-in S and F');
  assert.equal(m.marks.start.kind, 'dot');
  assert.equal(m.marks.finish.kind, 'dot');
  const open = buildMaze({ shape: 'mask', difficulty: 'medium', mask: MASK, seed: 1 });
  assert.equal(open.marks.start.kind, 'open');
  assert.ok(open.marks.start.x <= 1, 'S sits on the left edge');
  assert.ok(open.marks.finish.x >= open.w - 2, 'F sits at the right end');
  assert.equal(open.cells, 4 * MASK.join('').replace(/[. ]/g, '').length, 'medium doubles the mask each way');
});

test('a higher difficulty has more cells', () => {
  for (const shape of SHAPES) {
    const cells = DIFFICULTIES.map((difficulty) => buildMaze({ shape, difficulty, mask: MASK }).cells);
    for (let i = 1; i < cells.length; i++) assert.ok(cells[i] > cells[i - 1], `${shape}: ${cells.join(' < ')}`);
    assert.equal(SIZES[shape].length, DIFFICULTIES.length);
  }
});

test('seeded and repeatable: same seed, same maze; the default seed is the position', () => {
  for (const shape of SHAPES) {
    const spec = { shape, difficulty: 'medium', seed: 'pond', mask: MASK };
    assert.deepEqual(buildMaze(spec), buildMaze({ ...spec }), shape);
    assert.notDeepEqual(buildMaze(spec).passages, buildMaze({ ...spec, seed: 'lake' }).passages, shape);
    assert.deepEqual(buildMaze({ shape, mask: MASK }, 2), buildMaze({ shape, mask: MASK, seed: 3 }), shape);
  }
  assert.equal(hashSeed('pond'), hashSeed('pond'));
  assert.notEqual(hashSeed(1), hashSeed(2));
});

test('the checks themselves catch a broken maze', () => {
  const adj = [[1, 2], [0, 3], [0, 3], [1, 2]];
  const tree = carve(4, adj, rng(1));
  assert.ok(isPerfect(4, tree));
  assert.equal(countPaths(4, tree, 0, 3), 1);
  const loop = [[0, 1], [1, 3], [3, 2], [2, 0]];
  assert.equal(isPerfect(4, loop), false);
  assert.equal(countPaths(4, loop, 0, 3), 2);
  assert.equal(isPerfect(4, [[0, 1], [2, 3]]), false);
  assert.equal(solve(4, [[0, 1], [2, 3]], 0, 3), null);
  const m = buildMaze({ shape: 'rectangle', difficulty: 'easy', seed: 1 });
  m.solution = [-1, 0.5, m.w + 1, 0.5]; // straight through the outer walls
  assert.ok(wallCrossings(m) > 0);
});
