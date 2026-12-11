// Render a maze document to one self-contained HTML file: an optional cover,
// the puzzle pages, and the solutions. The output is print-ready: @page matches
// the paper, every page is a fixed box, and the mazes scale to the room they get.

import { esc, langDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { buildMaze, DEFAULT_DIFFICULTY } from './shapes.mjs';
import { mazeSvg } from './svg.mjs';

export const DEFAULT_LABELS = {
  start: 'Start', finish: 'Finish', solution: 'Solution', solutions: 'Solutions',
  easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert',
};
const SOLUTIONS_PER_PAGE = 6;
export const PREVIEW_THEMES = 3;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9dbde;display:flex;flex-direction:column;align-items:center;gap:32px;padding:32px 16px}
.page{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;display:flex;flex-direction:column;padding:12mm 14mm 9mm;
  background:var(--paper);color:var(--ink);font-family:var(--body);font-size:10pt;line-height:1.25;overflow-wrap:anywhere;box-shadow:0 1px 2px rgba(0,0,0,.1),0 14px 36px rgba(0,0,0,.16)}
.pg-head{flex:none;display:flex;align-items:flex-end;justify-content:space-between;gap:8mm;padding-bottom:3.6mm;border-bottom:var(--rule) solid currentColor}
.pg-titles{min-width:0}
.pg-title{font-family:var(--display);font-size:23pt;line-height:1.02;font-weight:700}
.pg-sub{font-size:8.6pt;letter-spacing:.11em;text-transform:uppercase;margin-top:1.6mm}
.pg-badge{flex:none;border:.75mm solid currentColor;border-radius:2.6mm;padding:1mm 3.6mm .8mm;font-family:var(--display);font-weight:700;font-size:12.5pt;line-height:1.2;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
.pg-fields{flex:none;display:flex;gap:9mm;margin-top:5.5mm}
.pg-field{flex:1;min-width:0;display:flex;align-items:flex-end;gap:2.4mm;font-weight:700}
.pg-field i{flex:1;border-bottom:.35mm solid currentColor;height:1.1em}
.pg-grid{flex:1 1 0;min-height:0;display:grid;gap:5mm 9mm;padding:5mm 0 4mm}
.mz{min-width:0;min-height:0;display:flex;flex-direction:column}
.mz-cap{flex:none;display:flex;align-items:center;gap:2.4mm;margin-bottom:1.5mm;font-size:10.5pt;font-weight:700}
.mz-no{flex:none;min-width:6.4mm;height:6.4mm;padding:0 1.4mm;border-radius:3.2mm;background:var(--ink);color:var(--paper);font-family:var(--display);font-size:9.5pt;display:flex;align-items:center;justify-content:center}
.mz-box{position:relative;flex:1 1 0;min-height:0;min-width:0}
.mz-svg{position:absolute;inset:0;width:100%;height:100%;direction:ltr;overflow:visible}
.mz-walls{fill:none;stroke:var(--ink);stroke-linecap:round;stroke-linejoin:round}
.mz-path{fill:none;stroke:var(--accent);stroke-linecap:round;stroke-linejoin:round}
.mz-end{fill:var(--accent)}
.mz-arrow{fill:none;stroke:var(--ink);stroke-linecap:round}
.mz-head,.mz-dot{fill:var(--ink)}
.mz-ring{fill:none;stroke:var(--ink)}
.mz-label{fill:var(--ink);font-family:var(--display);font-weight:700;letter-spacing:.03em;unicode-bidi:plaintext}
.pg-sol{flex:none;height:16.5%;display:flex;align-items:center;gap:7mm;border-top:var(--rule) solid currentColor;padding-top:3mm}
.pg-sol-label{flex:none;align-self:stretch;display:flex;align-items:center;padding-inline-end:7mm;border-inline-end:.45mm solid currentColor;font-family:var(--display);font-weight:700;font-size:11pt;letter-spacing:.06em;text-transform:uppercase}
.pg-sol-row{flex:1;min-width:0;align-self:stretch;display:flex;gap:6mm}
.pg-sol-row .mz-box{flex:0 1 auto;height:100%;aspect-ratio:1}
.pg-foot{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:8mm;padding-top:2.6mm;font-size:8.6pt}
.pg-foot-text{min-width:0}
.pg-no{flex:none;margin-inline-start:auto;font-style:italic;font-size:10pt}
.cover{padding:20mm 18mm 14mm}
.cv-sub{font-size:11pt;letter-spacing:.14em;text-transform:uppercase}
.cv-title{font-family:var(--display);font-size:56pt;line-height:.98;font-weight:700;margin-top:5mm}
.cv-art{position:relative;flex:1 1 0;min-height:0;margin:12mm 0 10mm}
.cv-foot{font-size:10.5pt;border-top:var(--rule) solid currentColor;padding-top:4mm}
.preview{display:flex;flex-direction:column;align-items:center;gap:14px}
.preview-page{zoom:.5}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
body.previews{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:36px}
@media print{
  body{background:none;padding:0;display:block}
  .page{box-shadow:none;break-after:page}
  .page:last-child{break-after:auto}
}`;

// A page is a fixed box. This checks that nothing spills out of it and that
// every maze got room to draw. It sets data-fit on <html> for the print check.
const FIT_SCRIPT = `(function(){function fit(){var bad=0;document.querySelectorAll('.page').forEach(function(p){if(p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1)bad++;});document.querySelectorAll('.pg-grid .mz-box').forEach(function(b){if(b.clientHeight<60||b.clientWidth<60)bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id, orientation) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return orientation === 'landscape' ? { ...paper, w: paper.h, h: paper.w, wide: true } : { ...paper, wide: false };
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Columns and rows of the maze grid on one page. */
function gridOf(perPage, wide) {
  if (perPage === 1) return [1, 1];
  if (perPage === 2) return wide ? [2, 1] : [1, 2];
  if (perPage === 4) return [2, 2];
  return wide ? [3, 2] : [2, 3];
}

/** How the document splits into pages. */
export function plan(doc) {
  const indices = (doc.mazes || []).map((_, i) => i);
  const solutions = doc.solutions || 'end';
  return {
    cover: doc.cover === true,
    solutions,
    puzzlePages: chunk(indices, doc.layout || 1),
    solutionPages: solutions === 'end' ? chunk(indices, SOLUTIONS_PER_PAGE) : [],
  };
}

/** The number of printed pages. */
export function pageCount(doc) {
  const p = plan(doc);
  return (p.cover ? 1 : 0) + p.puzzlePages.length + p.solutionPages.length;
}

function shell(theme, paper, extra, inner) {
  return `<section class="page theme-${theme.id}${extra}" style="--w:${paper.w}mm;--h:${paper.h}mm">\n${inner}\n</section>`;
}

/** Every page of the document in one theme. All user text is escaped here or in mazeSvg. */
function pages(doc, theme, paper, prefix, only) {
  const labels = { ...DEFAULT_LABELS, ...(doc.labels || {}) };
  const p = plan(doc);
  const mazes = doc.mazes.map((spec, i) => buildMaze(spec, i));
  const id = (i) => `${prefix}m${i}`;
  const difficulty = (i) => doc.mazes[i].difficulty || DEFAULT_DIFFICULTY;
  const alt = (i, what) => `${what} ${i + 1}: ${doc.mazes[i].shape}, ${difficulty(i)}${doc.mazes[i].title ? `, ${doc.mazes[i].title}` : ''}`;
  const caption = (i) => {
    const title = doc.mazes[i].title;
    if (!title && p.solutions !== 'end') return '';
    return `<figcaption class="mz-cap"><span class="mz-no">${i + 1}</span>${title ? `<span class="mz-name" dir="auto">${esc(title)}</span>` : ''}</figcaption>`;
  };
  const solved = (i) => mazeSvg(mazes[i], { id: id(i), mode: 'solution', wall: theme.wall, reuse: true, alt: alt(i, 'Solution') });
  let headings = 0;
  const head = (title, badge) => {
    const tag = headings++ ? 'p' : 'h1';
    return `<header class="pg-head"><div class="pg-titles"><${tag} class="pg-title" dir="auto">${esc(title)}</${tag}>${
      doc.subtitle ? `<p class="pg-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''
    }</div>${badge ? `<p class="pg-badge" dir="auto">${esc(badge)}</p>` : ''}</header>`;
  };
  let number = 0;
  const foot = () =>
    `<footer class="pg-foot">${doc.footer ? `<span class="pg-foot-text" dir="auto">${esc(doc.footer)}</span>` : ''}<span class="pg-no">p. ${String(++number).padStart(2, '0')}</span></footer>`;
  const grid = (perPage) => {
    const [cols, rows] = gridOf(perPage, paper.wide);
    return `style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr))"`;
  };

  const out = [];
  if (p.cover && !only) {
    headings++;
    out.push(shell(theme, paper, ' cover', `${doc.subtitle ? `<p class="cv-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}<h1 class="cv-title" dir="auto">${esc(doc.title)}</h1>
<div class="cv-art mz-box">${mazeSvg(mazes[0], { id: id(0), mode: 'art', wall: theme.wall, reuse: true })}</div>
${doc.footer ? `<p class="cv-foot" dir="auto">${esc(doc.footer)}</p>` : ''}`));
  }
  for (const group of only ? p.puzzlePages.slice(0, 1) : p.puzzlePages) {
    const levels = [...new Set(group.map(difficulty))];
    const fields = (doc.fields || []).map((f) => `<span class="pg-field"><span dir="auto">${esc(f)}</span><i></i></span>`).join('');
    const figures = group
      .map((i) => {
        const label = { start: doc.mazes[i].start || labels.start, finish: doc.mazes[i].finish || labels.finish };
        return `<figure class="mz">${caption(i)}<div class="mz-box">${mazeSvg(mazes[i], { id: id(i), mode: 'puzzle', wall: theme.wall, labels: label, alt: alt(i, 'Maze') })}</div></figure>`;
      })
      .join('\n');
    const strip = p.solutions === 'page'
      ? `<aside class="pg-sol"><p class="pg-sol-label" dir="auto">${esc(labels.solution)}</p><div class="pg-sol-row">${group.map((i) => `<div class="mz-box">${solved(i)}</div>`).join('')}</div></aside>`
      : '';
    out.push(shell(theme, paper, '', `${head(doc.title, levels.length === 1 ? labels[levels[0]] : '')}
${fields ? `<div class="pg-fields">${fields}</div>` : ''}
<div class="pg-grid" ${grid(doc.layout || 1)}>
${figures}
</div>
${strip}
${foot()}`));
  }
  for (const group of only ? [] : p.solutionPages) {
    out.push(shell(theme, paper, ' solutions', `${head(labels.solutions, '')}
<div class="pg-grid" ${grid(SOLUTIONS_PER_PAGE)}>
${group.map((i) => `<figure class="mz">${caption(i)}<div class="mz-box">${solved(i)}</div></figure>`).join('\n')}
</div>
${foot()}`));
  }
  return out;
}

function page({ doc, themes, paper, body, webfonts, bodyClass = '' }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${paper.w}mm ${paper.h}mm;margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Render the whole document. Options override the document's theme, paper and orientation. */
export function renderMazes(doc, { theme, paper, orientation, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER, orientation || doc.orientation);
  return page({ doc, themes: [t], paper: p, body: pages(doc, t, p, '').join('\n'), webfonts });
}

/** The themes a preview shows when the user names none: the document's own, then the next ones. */
export function previewThemes(doc) {
  const first = Math.max(0, THEME_IDS.indexOf(doc.theme || DEFAULT_THEME));
  return Array.from({ length: Math.min(PREVIEW_THEMES, THEME_IDS.length) }, (_, i) => THEME_IDS[(first + i) % THEME_IDS.length]);
}

/** Render the first puzzle page in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes, paper, orientation, webfonts = true } = {}) {
  const list = (themes || previewThemes(doc)).map(pickTheme);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER, orientation || doc.orientation);
  const body = list
    .map((t) => `<figure class="preview"><div class="preview-page">${pages(doc, t, p, `${t.id}-`, true).join('')}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, paper: p, body, webfonts, bodyClass: 'previews' });
}
