// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/maze-md/scripts/maze-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'maze-md.mjs');
const ENGINE = path.join(root, 'skills', 'maze-md', 'scripts', 'maze-md.mjs');
const example = path.join(root, 'examples', 'lost-on-purpose.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'maze-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const small = { title: 'T', mazes: [{ shape: 'circle', difficulty: 'easy' }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /Shapes:\s+rectangle, circle, hexagon, heart, star, mask/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', theme: 'neon', extra: 1, mazes: [{ shape: 'blob' }] })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(small))]);
  assert.equal(bom.status, 0, bom.stderr);
  const warn = run(['validate', write('warn.json', { ...small, layout: 6, mazes: [{ shape: 'circle', difficulty: 'expert' }] })]);
  assert.equal(warn.status, 0);
  assert.match(warn.stderr, /warning: mazes\[0\]: an expert maze is small/);
});

test('render writes the HTML file; theme, paper and orientation flags apply', () => {
  const out = path.join(tmp, 'out', 'mazes.html');
  const r = run(['render', example, '--theme', 'gazette', '--paper', 'letter', '--orientation', 'portrait', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /2 mazes on 1 page, theme gazette, paper US Letter portrait/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="page theme-gazette"/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
});

test('render is repeatable: two runs write the same bytes', () => {
  const a = path.join(tmp, 'a.html');
  const b = path.join(tmp, 'b.html');
  assert.equal(run(['render', example, '--out', a]).status, 0);
  assert.equal(run(['render', example, '--out', b]).status, 0);
  assert.equal(fs.readFileSync(a, 'utf8'), fs.readFileSync(b, 'utf8'));
});

test('render defaults the output next to the input file', () => {
  const input = write('pond.json', small);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'pond.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders three themes by default, the chosen ones, or all', () => {
  const out = path.join(tmp, 'prev.html');
  const figures = () => (fs.readFileSync(out, 'utf8').match(/<figure class="preview"/g) || []).length;
  assert.equal(run(['preview', example, '--out', out]).status, 0);
  assert.equal(figures(), 3);
  const r = run(['preview', example, '--themes', 'blueprint,arcade', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(figures(), 2);
  assert.equal(run(['preview', example, '--themes', 'all', '--out', out]).status, 0);
  assert.equal(figures(), 5);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--orientation', 'sideways']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
