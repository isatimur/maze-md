// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count.
// Every example x theme x paper must print on exactly the pages the engine planned,
// in its own orientation, and every example must also fit the other orientation.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMazes, pageCount } from '../skills/maze-md/scripts/lib/render.mjs';
import { validate } from '../skills/maze-md/scripts/lib/validate.mjs';
import { PAPER_IDS } from '../skills/maze-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/maze-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function* cases() {
  const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
  for (const file of examples) {
    const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
    const name = path.basename(file, '.json');
    const pages = pageCount(doc);
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        yield { name: `${name}-${theme}-${paper}`, html: renderMazes(doc, { theme, paper }), pages };
      }
    }
    // The other orientation, in the example's own theme.
    const turned = doc.orientation === 'landscape' ? 'portrait' : 'landscape';
    for (const paper of PAPER_IDS) {
      yield { name: `${name}-${turned}-${paper}`, html: renderMazes(doc, { paper, orientation: turned }), pages };
    }
  }
}

/** Every maze sits inside its page, and every puzzle is large enough to solve with a pencil. */
export async function measure(page) {
  const found = await page.evaluate(() => {
    const mm = 96 / 25.4;
    let outside = 0;
    let small = 0;
    let smallest = Infinity;
    for (const sheet of document.querySelectorAll('.page')) {
      const box = sheet.getBoundingClientRect();
      for (const svg of sheet.querySelectorAll('.mz-svg')) {
        const walls = svg.querySelector('.mz-walls, use').getBoundingClientRect();
        if (walls.left < box.left - 1 || walls.right > box.right + 1 || walls.top < box.top - 1 || walls.bottom > box.bottom + 1) outside++;
        if (svg.classList.contains('mz-puzzle')) {
          const size = Math.max(walls.width, walls.height) / mm;
          smallest = Math.min(smallest, size);
          if (size < 45) small++;
        }
      }
    }
    return { outside, small, smallest: Math.round(smallest) };
  });
  return { ok: found.outside === 0 && found.small === 0, note: `mazes inside their pages, smallest puzzle ${found.smallest} mm` };
}
