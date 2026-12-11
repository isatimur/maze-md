// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/shots/hero.png                    the hero page: the first example in the default theme
//   site/shots/<theme>.jpg                 one page per theme, for the gallery
//   site/shots/ex-<example>.jpg            one page per example
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMazes } from '../skills/maze-md/scripts/lib/render.mjs';
import { validate } from '../skills/maze-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/maze-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/maze-md/';
const HERO = 'lost-on-purpose';
// The page each shot shows: [example, page number from 1].
const GALLERY = {
  tomato: ['weekend-arabic', 1],
  gazette: ['classroom-worksheet', 1],
  storybook: ['rainy-day-book', 2],
  blueprint: ['night-shift', 2],
  arcade: ['pixel-quest', 1],
};
const EXAMPLE_PAGE = {
  'lost-on-purpose': 1, 'rainy-day-book': 1, 'classroom-worksheet': 1, 'night-shift': 1, 'pixel-quest': 2, 'weekend-arabic': 2,
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
const own = {};
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  own[name] = doc.theme;
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderMazes(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  const file = (name, theme) => path.join(exDir, `${name}-${theme}.html`);
  const shots = [
    { src: file(HERO, own[HERO]), nth: 1, target: 'hero.png', type: 'png' },
    ...THEME_IDS.map((theme) => ({ src: file(GALLERY[theme][0], theme), nth: GALLERY[theme][1], target: `${theme}.jpg` })),
    ...Object.keys(own).map((name) => ({ src: file(name, own[name]), nth: EXAMPLE_PAGE[name] ?? 1, target: `ex-${name}.jpg` })),
  ];
  await withBrowser(async ({ page, open }) => {
    // The four hero cards: three puzzle pages and one solved maze, cropped from the real hero document.
    const heroOut = path.join(exDir, 'hero-cards.html');
    writeFileSync(heroOut, renderMazes(JSON.parse(readFileSync(path.join(root, 'scripts', 'hero.json'), 'utf8')), {}));
    await open(heroOut);
    const crops = [['card-rectangle', 0, [0, 0, 1, 0.9]], ['card-circle', 1, [0, 0, 1, 0.9]], ['card-heart', 2, [0, 0, 1, 0.9]], ['card-solution', 3, [0, 0, 0.49, 0.39]]];
    for (const [target, nth, [fx, fy, fw, fh]] of crops) {
      const sheet = page.locator('.page').nth(nth);
      await sheet.evaluate((el) => { el.style.boxShadow = 'none'; });
      const b = await sheet.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
      await page.screenshot({ path: path.join(shotDir, `${target}.png`), fullPage: true, clip: { x: b.x + b.width * fx, y: b.y + b.height * fy, width: b.width * fw, height: b.height * fh } });
      console.log(`shot site/shots/${target}.png`);
    }
    rmSync(heroOut);
    for (const s of shots) {
      await open(s.src);
      const fit = await page.evaluate(() => document.documentElement.dataset.fit);
      if (fit !== 'ok') throw new Error(`${s.src}: the content does not fit the page`);
      const sheet = page.locator('.page').nth(s.nth - 1);
      await sheet.evaluate((el) => { el.style.boxShadow = 'none'; });
      await sheet.screenshot(s.type === 'png' ? { path: path.join(shotDir, s.target) } : { path: path.join(shotDir, s.target), type: 'jpeg', quality: 86 });
      console.log(`shot site/shots/${s.target}`);
    }
  }, { viewport: { width: 1300, height: 1300 }, deviceScaleFactor: 1.5 });
}
