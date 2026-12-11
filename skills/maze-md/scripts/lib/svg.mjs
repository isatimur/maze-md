// Draw a maze as inline SVG. Walls are vector strokes, so they stay crisp at any size.

import { esc } from './text.mjs';

const S = 10; // SVG units per cell
const num = (v) => String(Math.round(v * S * 10) / 10);

function pathData(lines, close = false) {
  let d = '';
  for (const line of lines) {
    d += `M${num(line[0])} ${num(line[1])}`;
    for (let i = 2; i < line.length; i += 2) d += `L${num(line[i])} ${num(line[i + 1])}`;
    if (close) d += 'Z';
  }
  return d;
}

/** A rough text width in em: wide scripts count more than Latin letters. */
function textWidth(text) {
  let w = 0;
  for (const ch of String(text)) w += ch.codePointAt(0) > 0x2e7f ? 1.05 : 0.72;
  return w;
}

function walls(m, id, wall) {
  const clip = m.clip
    ? `<clipPath id="${id}-c"><path d="${pathData([m.clip], true)}"/></clipPath><path clip-path="url(#${id}-c)" d="${pathData(m.inner)}"/>`
    : '';
  return `<g id="${id}" class="mz-walls" stroke-width="${num(wall)}">${clip}<path d="${pathData(m.walls)}"/></g>`;
}

/** Start and finish: an arrow through each opening and a label beside it. */
function marks(m, labels, L, box) {
  const font = 0.052 * L;
  const grow = (x0, y0, x1, y1) => {
    box.x0 = Math.min(box.x0, x0);
    box.y0 = Math.min(box.y0, y0);
    box.x1 = Math.max(box.x1, x1);
    box.y1 = Math.max(box.y1, y1);
  };
  let out = '';
  for (const which of ['start', 'finish']) {
    const mark = m.marks[which];
    const text = labels[which];
    if (mark.kind === 'dot') {
      const r = which === 'start' ? 0.26 : 0.3;
      out += which === 'start'
        ? `<circle class="mz-dot" cx="${num(mark.x)}" cy="${num(mark.y)}" r="${num(r)}"/>`
        : `<circle class="mz-ring" cx="${num(mark.x)}" cy="${num(mark.y)}" r="${num(r)}" stroke-width="${num(0.12)}"/>`;
      continue;
    }
    if (mark.kind === 'centre') {
      const size = Math.min(font, (2 * mark.r * 0.8) / textWidth(text));
      out += size >= font * 0.5
        ? `<text class="mz-label" x="${num(mark.x)}" y="${num(mark.y + size * 0.35)}" font-size="${num(size)}" text-anchor="middle">${esc(text)}</text>`
        : `<circle class="mz-dot" cx="${num(mark.x)}" cy="${num(mark.y)}" r="${num(mark.r * 0.3)}"/>`;
      continue;
    }
    const { x, y, nx, ny } = mark;
    const near = 0.015 * L;
    const far = Math.max(0.085 * L, (mark.clear || 0) + 0.02 * L);
    const head = 0.024 * L;
    const [tail, tip] = which === 'start' ? [far, near] : [near, far];
    const dir = which === 'start' ? -1 : 1; // the arrow points along the way: in at the start, out at the finish
    const tx = x + nx * tip;
    const ty = y + ny * tip;
    const bx = tx - nx * dir * head * 1.5; // the base of the arrow head
    const by = ty - ny * dir * head * 1.5;
    out += `<path class="mz-arrow" stroke-width="${num(0.011 * L)}" d="M${num(x + nx * tail)} ${num(y + ny * tail)}L${num(bx)} ${num(by)}"/>`;
    out += `<path class="mz-head" d="M${num(tx)} ${num(ty)}L${num(bx - ny * head)} ${num(by + nx * head)}L${num(bx + ny * head)} ${num(by - nx * head)}Z"/>`;
    const width = textWidth(text) * font;
    const reach = far + 0.022 * L + Math.abs(ny) * font * 0.5 + Math.abs(nx) * width * 0.5;
    const cx = x + nx * reach;
    const cy = y + ny * reach;
    out += `<text class="mz-label" x="${num(cx)}" y="${num(cy + font * 0.35)}" font-size="${num(font)}" text-anchor="middle">${esc(text)}</text>`;
    grow(cx - width / 2, cy - font * 0.7, cx + width / 2, cy + font * 0.7);
  }
  return out;
}

/**
 * One maze as an <svg> element.
 * @param {object} m     geometry from buildMaze
 * @param {object} o
 * @param {string} o.id        unique id of the wall group in the document
 * @param {'puzzle'|'solution'|'art'} o.mode
 * @param {number} o.wall      wall thickness, in cells
 * @param {object} [o.labels]  { start, finish } for a puzzle
 * @param {boolean} [o.reuse]  point at walls that another <svg> in the document already drew
 * @param {string} [o.alt]     accessible name
 */
export function mazeSvg(m, { id, mode = 'puzzle', wall = 0.18, labels, reuse = false, alt = '' }) {
  const L = Math.max(m.w, m.h);
  const pad = wall / 2 + 0.012 * L;
  const box = { x0: -pad, y0: -pad, x1: m.w + pad, y1: m.h + pad };
  let body = reuse ? `<use href="#${id}"/>` : walls(m, id, wall);
  if (mode === 'puzzle') {
    body += marks(m, labels, L, box);
    // The same room above and below every puzzle, so mazes side by side line up.
    box.y0 = Math.min(box.y0, -0.2 * L);
    box.y1 = Math.max(box.y1, m.h + 0.2 * L);
    const side = Math.max(-box.x0, box.x1 - m.w);
    box.x0 = -side;
    box.x1 = m.w + side;
  } else if (mode === 'solution') {
    const s = m.solution;
    const r = Math.max(wall * 1.1, 0.24);
    body += `<path class="mz-path" stroke-width="${num(Math.max(wall * 1.25, 0.26))}" d="${pathData([s])}"/>`;
    body += `<circle class="mz-end" cx="${num(s[0])}" cy="${num(s[1])}" r="${num(r)}"/><circle class="mz-end" cx="${num(s[s.length - 2])}" cy="${num(s[s.length - 1])}" r="${num(r)}"/>`;
  }
  const view = `${num(box.x0)} ${num(box.y0)} ${num(box.x1 - box.x0)} ${num(box.y1 - box.y0)}`;
  return `<svg class="mz-svg mz-${mode}" viewBox="${view}" role="img" aria-label="${esc(alt)}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
