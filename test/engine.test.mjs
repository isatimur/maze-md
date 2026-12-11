// Engine tests: validation, rendering, pages, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, MAZE_LIMITS, REQUIRED, LAYOUTS, SOLUTIONS, LABEL_KEYS, MAX_MAZES } from '../skills/maze-md/scripts/lib/validate.mjs';
import { renderMazes, renderPreview, pageCount, previewThemes } from '../skills/maze-md/scripts/lib/render.mjs';
import { textDir, langDir, esc } from '../skills/maze-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS, ORIENTATIONS } from '../skills/maze-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../skills/maze-md/scripts/themes/index.mjs';
import { SHAPES, DIFFICULTIES } from '../skills/maze-md/scripts/lib/shapes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Two mazes', mazes: [{ shape: 'circle', difficulty: 'easy' }, { shape: 'heart', difficulty: 'easy' }] };
const withMaze = (maze) => ({ title: 'T', mazes: [maze] });
const count = (html, re) => (html.match(re) || []).length;

test('there are five or more examples, every one is valid, and together they use every shape and theme', () => {
  assert.ok(examples.length >= 5);
  const shapes = new Set();
  const themes = new Set();
  for (const f of examples) {
    const doc = load(f);
    assert.deepEqual(validate(doc).errors, [], f);
    doc.mazes.forEach((m) => shapes.add(m.shape));
    themes.add(doc.theme);
  }
  assert.deepEqual([...shapes].sort(), [...SHAPES].sort());
  assert.deepEqual([...themes].sort(), [...THEME_IDS].sort());
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ mazes: base.mazes }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"mazes" is required/);
  assert.match(validate({ title: 'x', mazes: [] }).errors.join(), /"mazes" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ ...base, orientation: 'sideways' }).errors.join(), /"orientation"/);
  assert.match(validate({ ...base, solutions: 'maybe' }).errors.join(), /"solutions"/);
  assert.match(validate({ ...base, layout: 3 }).errors.join(), /"layout" is 3/);
  assert.match(validate({ ...base, cover: 'yes' }).errors.join(), /"cover"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, footer: 5 }).errors.join(), /"footer" must be text/);
  assert.match(validate({ ...base, fields: ['a', 'b', 'c', 'd'] }).errors.join(), /"fields"/);
  assert.match(validate({ ...base, labels: { go: 'x' } }).errors.join(), /unknown label "go"/);
  assert.match(validate({ ...base, labels: { start: '' } }).errors.join(), /labels\.start/);
  assert.match(validate({ ...base, mazes: Array(MAX_MAZES + 1).fill({ shape: 'circle' }) }).errors.join(), /limit is 60/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: each maze', () => {
  const err = (maze) => validate(withMaze(maze)).errors.join();
  assert.equal(err({ shape: 'star' }), '');
  assert.match(err({ shape: 'triangle' }), /"shape" is "triangle"; use one of/);
  assert.match(err({}), /"shape" is null/);
  assert.match(err('circle'), /must be an object/);
  assert.match(err({ shape: 'circle', difficulty: 'brutal' }), /"difficulty" is "brutal"/);
  assert.match(err({ shape: 'circle', seed: 1.5 }), /"seed"/);
  assert.match(err({ shape: 'circle', seed: -1 }), /"seed"/);
  assert.equal(err({ shape: 'circle', seed: 'pond' }), '');
  assert.match(err({ shape: 'circle', size: 3 }), /unknown field "size"/);
  assert.match(err({ shape: 'circle', title: 'x'.repeat(61) }), /61 characters; the limit is 60/);
  assert.match(err({ shape: 'circle', start: 7 }), /"start" must be text/);
  assert.match(err({ shape: 'heart', rings: 5 }), /"rings" works only with the circle shape/);
  assert.match(err({ shape: 'circle', rings: 2 }), /from 3 to 24/);
  assert.match(err({ shape: 'rectangle', columns: 100 }), /from 4 to 60/);
  assert.match(err({ shape: 'circle', mask: ['##'] }), /"mask" works only with the mask shape/);
  assert.equal(validate({ title: 'T', layout: 4, mazes: [{ shape: 'circle', difficulty: 'expert' }] }).warnings.length, 1);
});

test('validate: masks must be drawn with the right characters, in one part, and not too large', () => {
  const err = (mask, difficulty) => validate(withMaze({ shape: 'mask', mask, difficulty })).errors.join();
  assert.equal(err(['S##', '###', '##F']), '');
  assert.match(err(undefined), /needs "mask"/);
  assert.match(err(['##', 5]), /needs "mask"/);
  assert.match(err(['#X#', '###']), /may hold only #/);
  assert.match(err(['##..##', '##..##']), /2 separate parts/);
  assert.match(err(['#.', '.#', '#.', '.#']), /4 separate parts/);
  assert.match(err(['##']), /has 2 cells; draw 4 or more/);
  assert.match(err(['SS#', '###']), /one S and one F/);
  assert.match(err(['#'.repeat(41), '#'.repeat(41)]), /larger than 40 by 40/);
  assert.match(err(Array(30).fill('#'.repeat(30)), 'expert'), /120 cells across; the limit is 80/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, title: '🌀'.repeat(80) }).errors, []);
  assert.equal(validate({ ...base, title: '🌀'.repeat(81) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/maze-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/maze-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/maze-md.schema.json to skills/maze-md/schema.json');
  const schema = JSON.parse(a);
  const maze = schema.properties.mazes.items;
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.equal(schema.properties.theme.default, DEFAULT_THEME);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.orientation.enum, ORIENTATIONS);
  assert.deepEqual(schema.properties.layout.enum, LAYOUTS);
  assert.deepEqual(schema.properties.solutions.enum, SOLUTIONS);
  assert.deepEqual(Object.keys(schema.properties.labels.properties), LABEL_KEYS);
  assert.equal(schema.properties.mazes.maxItems, MAX_MAZES);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(maze.properties.shape.enum, SHAPES);
  assert.deepEqual(maze.properties.difficulty.enum, DIFFICULTIES);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
  for (const [k, max] of Object.entries(MAZE_LIMITS)) assert.equal(maze.properties[k].maxLength, max, k);
});

test('render: the right page size, theme CSS, fit script, one puzzle per maze', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const html = renderMazes(base, { theme, paper });
      const p = PAPERS[paper];
      assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
      assert.equal(count(html, /<svg class="mz-svg mz-puzzle"/g), 2);
      assert.equal(count(html, /<svg class="mz-svg mz-solution"/g), 2);
      assert.match(html, new RegExp(`class="page theme-${theme}"`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Two mazes<\/title>/);
    }
  }
  assert.match(renderMazes(base, { orientation: 'landscape' }), /@page\{size:297mm 210mm/);
});

test('pages: cover, puzzle pages by layout, solutions at the end, on the page, or none', () => {
  const ten = { title: 'T', mazes: Array.from({ length: 10 }, () => ({ shape: 'rectangle', difficulty: 'easy' })) };
  const pagesOf = (doc) => count(renderMazes(doc), /<section class="page /g);
  for (const [doc, want] of [
    [ten, 10 + 2],
    [{ ...ten, layout: 4 }, 3 + 2],
    [{ ...ten, layout: 6, cover: true }, 1 + 2 + 2],
    [{ ...ten, layout: 2, solutions: 'page' }, 5],
    [{ ...ten, layout: 2, solutions: 'none' }, 5],
  ]) {
    assert.equal(pageCount(doc), want);
    assert.equal(pagesOf(doc), want);
  }
  const none = renderMazes({ ...ten, solutions: 'none' });
  assert.equal(count(none, /mz-solution/g), 0);
  assert.equal(count(none, /class="mz-path"/g), 0);
  const onPage = renderMazes({ ...ten, layout: 2, solutions: 'page' });
  assert.equal(count(onPage, /<aside class="pg-sol">/g), 5);
  assert.equal(count(onPage, /class="mz-path"/g), 10);
  assert.match(renderMazes({ ...ten, cover: true }), /<section class="page theme-tomato cover"/);
});

test('the same document renders the same bytes; another seed changes the maze', () => {
  const doc = withMaze({ shape: 'hexagon', seed: 3 });
  assert.equal(renderMazes(doc), renderMazes(JSON.parse(JSON.stringify(doc))));
  assert.notEqual(renderMazes(doc), renderMazes(withMaze({ shape: 'hexagon', seed: 4 })));
});

test('labels: defaults, document labels, and a label on one maze', () => {
  assert.match(renderMazes(base), />Start<\/text>/);
  assert.match(renderMazes(base), /<p class="pg-badge" dir="auto">Easy<\/p>/);
  const doc = { ...base, solutions: 'page', labels: { start: 'Go', solution: 'Answer', easy: 'Gentle' }, mazes: [{ shape: 'circle', difficulty: 'easy', finish: 'Cake' }] };
  const html = renderMazes(doc);
  assert.match(html, />Go<\/text>/);
  assert.match(html, />Cake<\/text>/);
  assert.match(html, />Answer<\/p>/);
  assert.match(html, />Gentle<\/p>/);
  const mixed = renderMazes({ title: 'T', mazes: [{ shape: 'circle', difficulty: 'easy' }, { shape: 'circle', difficulty: 'hard' }], layout: 2 });
  assert.doesNotMatch(mixed, /pg-badge"/, 'no badge when a page mixes levels');
});

test('fields make a worksheet: one write-in line per field', () => {
  const html = renderMazes({ ...base, fields: ['Name', 'Date'] });
  assert.equal(count(html, /<span class="pg-field">/g), 2 * pageCount(base) - 2, 'on puzzle pages only');
});

test('options override the document; unknown theme throws', () => {
  assert.match(renderMazes({ ...base, theme: 'arcade' }), /class="page theme-arcade"/);
  assert.match(renderMazes({ ...base, theme: 'arcade' }, { theme: 'gazette' }), /class="page theme-gazette"/);
  assert.throws(() => renderMazes(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderMazes(base, { paper: 'a3' }), /unknown paper/);
  assert.doesNotMatch(renderMazes(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderMazes(base), /fonts\.googleapis/);
});

test('preview: three themes side by side by default, the first puzzle page of each', () => {
  const html = renderPreview(base);
  assert.equal(count(html, /<figure class="preview">/g), 3);
  assert.deepEqual(previewThemes({ theme: 'arcade' }), ['arcade', 'tomato', 'gazette']);
  for (const id of previewThemes(base)) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal(count(renderPreview(base, { themes: THEME_IDS }), /<figure class="preview"/g), THEME_IDS.length);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids stay unique across themes');
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { title: 'متاهات نهاية الأسبوع', lang: 'ar', labels: { start: 'البداية' }, mazes: [{ shape: 'star', title: 'النجمة' }] };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderMazes(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="pg-title" dir="auto">متاهات نهاية الأسبوع<\/h1>/);
  assert.match(html, /<span class="mz-name" dir="auto">النجمة<\/span>/);
  assert.match(html, />البداية<\/text>/);
  assert.match(html, /\.mz-svg\{[^}]*direction:ltr/, 'the drawing keeps its coordinates in a right-to-left page');
  const jp = renderMazes({ title: '週末の迷路', mazes: [{ shape: 'circle', start: 'スタート', finish: 'ゴール' }] });
  assert.match(jp, /週末の迷路/);
  assert.match(jp, />スタート<\/text>/);
  assert.match(jp, /<html lang="en" dir="ltr"/);
  const he = renderMazes({ title: 'מבוך', lang: 'he', mazes: [{ shape: 'heart' }] });
  assert.match(he, /<html lang="he" dir="rtl"/);
});

test('five themes, each with an id, label, mood, fonts of its own, a wall weight and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  const fonts = new Set();
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    assert.ok(!fonts.has(t.fonts[0]), `${id}: its own display face`);
    fonts.add(t.fonts[0]);
    assert.ok(t.wall > 0.05 && t.wall < 0.4);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
