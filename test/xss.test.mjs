// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, in every theme;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMazes, renderPreview } from '../skills/maze-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/maze-md/scripts/themes/index.mjs';
import { LABEL_KEYS } from '../skills/maze-md/scripts/lib/validate.mjs';
import { SHAPES } from '../skills/maze-md/scripts/lib/shapes.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><b onmouseover=alert(1)>label</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const MASK = ['S###', '####', '###F'];

/** A document with one attack string in every place user text can go. */
function hostile(text, shape = 'circle') {
  return {
    title: text,
    subtitle: text,
    footer: text,
    fields: [text, text],
    cover: true,
    solutions: 'page',
    layout: 2,
    labels: Object.fromEntries(LABEL_KEYS.map((k) => [k, text])),
    mazes: [
      { shape, difficulty: 'easy', title: text, start: text, finish: text, seed: text, mask: shape === 'mask' ? MASK : undefined },
      { shape: 'heart', difficulty: 'easy', title: text },
    ],
  };
}

/** The only <script> in a page is the fit script; no tag carries an on* handler; the only tags are ours. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b)\b/i, `${label}: injected tag`);
  assert.equal((html.match(/<svg\b/gi) || []).length, (html.match(/<svg class="mz-svg mz-(puzzle|solution|art)" viewBox="[-\d. ]+" role="img"/g) || []).length, `${label}: every svg is ours`);
}

test('attack strings in every text field, theme and shape are escaped', () => {
  for (const attack of ATTACKS) {
    for (const theme of THEME_IDS) assertSafe(renderMazes(hostile(attack), { theme }), `${theme}: ${attack}`);
    for (const shape of SHAPES) assertSafe(renderMazes(hostile(attack, shape)), `${shape}: ${attack}`);
    for (const solutions of ['end', 'none']) assertSafe(renderMazes({ ...hostile(attack), solutions }), `${solutions}: ${attack}`);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderMazes({ title: 'T', lang: 'en" onload="alert(1)', mazes: [{ shape: 'circle' }] });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview(hostile(ATTACKS[0]), { themes: THEME_IDS }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', 'svg', ' ', '\n', 'مرحبا', 'שלום', '種', '🌀', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261205;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = hostile('x', SHAPES[i % SHAPES.length]);
    doc.title = text(12);
    doc.subtitle = text(16);
    doc.footer = text(16);
    doc.fields = [text(4)];
    doc.labels = { start: text(5), finish: text(5), solution: text(5), easy: text(5) };
    doc.mazes[0].title = text(10);
    doc.mazes[1].finish = text(5);
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderMazes(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
