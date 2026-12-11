// Validate a maze document. Zero dependencies: this mirrors schema/maze-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, ORIENTATIONS } from './papers.mjs';
import { charCount } from './text.mjs';
import { SHAPES, DIFFICULTIES, DEFAULT_DIFFICULTY, SIZES, MASK_MAX, GRID_MAX, maskParts } from './shapes.mjs';

export const LIMITS = { title: 80, subtitle: 120, footer: 120 };
export const MAZE_LIMITS = { title: 60, start: 24, finish: 24 };
export const LABEL_LIMIT = 24;
export const LABEL_KEYS = ['start', 'finish', 'solution', 'solutions', ...DIFFICULTIES];
export const REQUIRED = ['title', 'mazes'];
export const MAX_MAZES = 60;
export const MAX_FIELDS = 3;
export const LAYOUTS = [1, 2, 4, 6];
export const SOLUTIONS = ['end', 'page', 'none'];
const FIELDS = ['$schema', 'title', 'subtitle', 'footer', 'fields', 'layout', 'solutions', 'cover', 'orientation', 'theme', 'paper', 'lang', 'labels', 'mazes'];
const MAZE_FIELDS = ['shape', 'difficulty', 'seed', 'title', 'start', 'finish', 'rings', 'columns', 'rows', 'mask'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const MASK_ROW = /^[#SsFf. ]*$/;

const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

function checkMaze(maze, where, errors, warnings, layout) {
  if (!maze || typeof maze !== 'object' || Array.isArray(maze)) {
    errors.push(`${where} must be an object such as { "shape": "circle", "difficulty": "easy" }`);
    return;
  }
  for (const key of Object.keys(maze)) {
    if (!MAZE_FIELDS.includes(key)) errors.push(`${where}: unknown field "${key}" (allowed: ${MAZE_FIELDS.join(', ')})`);
  }
  if (!SHAPES.includes(maze.shape)) {
    errors.push(`${where}: "shape" is ${JSON.stringify(maze.shape ?? null)}; use one of: ${SHAPES.join(', ')}`);
  }
  if (maze.difficulty !== undefined && !DIFFICULTIES.includes(maze.difficulty)) {
    errors.push(`${where}: "difficulty" is ${JSON.stringify(maze.difficulty)}; use one of: ${DIFFICULTIES.join(', ')}`);
  }
  if (maze.seed !== undefined) {
    const ok = (Number.isSafeInteger(maze.seed) && maze.seed >= 0) || (typeof maze.seed === 'string' && maze.seed !== '' && charCount(maze.seed) <= 40);
    if (!ok) errors.push(`${where}: "seed" must be a whole number from 0, or text of 1 to 40 characters`);
  }
  for (const [key, max] of Object.entries(MAZE_LIMITS)) {
    if (maze[key] === undefined) continue;
    if (typeof maze[key] !== 'string') errors.push(`${where}: "${key}" must be text`);
    else if (charCount(maze[key]) > max) errors.push(`${where}: "${key}" has ${charCount(maze[key])} characters; the limit is ${max}`);
  }
  const only = (key, shape, min, max) => {
    if (maze[key] === undefined) return;
    if (maze.shape !== shape) errors.push(`${where}: "${key}" works only with the ${shape} shape; remove it`);
    else if (!isInt(maze[key], min, max)) errors.push(`${where}: "${key}" must be a whole number from ${min} to ${max}`);
  };
  only('rings', 'circle', 3, 24);
  only('columns', 'rectangle', 4, 60);
  only('rows', 'rectangle', 4, 60);
  const level = Math.max(0, DIFFICULTIES.indexOf(maze.difficulty ?? DEFAULT_DIFFICULTY));
  if (maze.shape === 'mask') {
    const mask = maze.mask;
    if (!Array.isArray(mask) || !mask.length || mask.some((row) => typeof row !== 'string')) {
      errors.push(`${where}: a mask shape needs "mask": a list of text rows, with # for a cell and . for empty space`);
    } else if (mask.length > MASK_MAX || mask.some((row) => charCount(row) > MASK_MAX)) {
      errors.push(`${where}: "mask" is larger than ${MASK_MAX} by ${MASK_MAX} characters; draw it smaller`);
    } else if (mask.some((row) => !MASK_ROW.test(row))) {
      errors.push(`${where}: "mask" may hold only # (cell), S (start), F (finish), . and space (empty)`);
    } else {
      const count = (re) => mask.join('').match(re)?.length ?? 0;
      if (count(/[Ss]/g) > 1 || count(/[Ff]/g) > 1) errors.push(`${where}: "mask" may hold one S and one F at most`);
      const { parts, cells } = maskParts(mask);
      if (cells < 4) errors.push(`${where}: "mask" has ${cells} cells; draw 4 or more`);
      else if (parts > 1) errors.push(`${where}: "mask" has ${parts} separate parts; join them so every cell touches another by a side`);
      const scale = SIZES.mask[level];
      const side = Math.max(mask.length, ...mask.map((row) => charCount(row))) * scale;
      if (side > GRID_MAX) {
        errors.push(`${where}: this mask at "${DIFFICULTIES[level]}" is ${side} cells across; the limit is ${GRID_MAX}. Use a lower difficulty or a smaller mask`);
      }
    }
  } else if (maze.mask !== undefined) {
    errors.push(`${where}: "mask" works only with the mask shape; remove it or set "shape": "mask"`);
  }
  if (level === 3 && layout >= 4) {
    warnings.push(`${where}: an expert maze is small at ${layout} per page. Use "layout": 1 or 2 for it.`);
  }
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'footer', 'theme', 'paper', 'lang', 'orientation', 'solutions']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
    }
  }
  const oneOf = (key, allowed) => {
    if (typeof doc[key] === 'string' && !allowed.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${allowed.join(', ')}`);
  };
  oneOf('theme', THEME_IDS);
  oneOf('paper', PAPER_IDS);
  oneOf('orientation', ORIENTATIONS);
  oneOf('solutions', SOLUTIONS);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) {
    errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  }
  if (doc.layout !== undefined && !LAYOUTS.includes(doc.layout)) {
    errors.push(`"layout" is ${JSON.stringify(doc.layout)}; use ${LAYOUTS.join(', ')} (mazes per page)`);
  }
  if (doc.cover !== undefined && typeof doc.cover !== 'boolean') errors.push('"cover" must be true or false');
  if (doc.fields !== undefined) {
    if (!Array.isArray(doc.fields) || doc.fields.length > MAX_FIELDS || doc.fields.some((f) => typeof f !== 'string' || f.trim() === '' || charCount(f) > LABEL_LIMIT)) {
      errors.push(`"fields" must be a list of up to ${MAX_FIELDS} short labels (${LABEL_LIMIT} characters each), such as ["Name", "Date"]`);
    }
  }
  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must be an object such as { "start": "Go", "finish": "Home" }');
    else {
      for (const [key, value] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(key)) errors.push(`"labels": unknown label "${key}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof value !== 'string' || value.trim() === '' || charCount(value) > LABEL_LIMIT) {
          errors.push(`"labels.${key}" must be text of 1 to ${LABEL_LIMIT} characters`);
        }
      }
    }
  }
  if (!Array.isArray(doc.mazes) || doc.mazes.length === 0) {
    errors.push('"mazes" is required: a list with one entry per maze, such as [{ "shape": "circle", "difficulty": "easy" }]');
  } else if (doc.mazes.length > MAX_MAZES) {
    errors.push(`"mazes" has ${doc.mazes.length} entries; the limit is ${MAX_MAZES}`);
  } else {
    doc.mazes.forEach((maze, i) => checkMaze(maze, `mazes[${i}]`, errors, warnings, doc.layout ?? 1));
  }
  return { errors, warnings };
}
