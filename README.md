# maze-md

[![CI](https://github.com/isatimur/maze-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/maze-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/maze-md)](https://github.com/isatimur/maze-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/maze-md/)

Ask for mazes, get printable puzzle pages with their solutions.

![Four printed maze pages: a rectangle, a circle, a heart and a solved maze](site/shots/hero.png)

maze-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/maze-md/

## What it does

- Turns a request into a small JSON file, and the JSON into print-ready maze pages.
- Draws six shapes: rectangle, circle with rings, hexagon, heart, star, and any shape you draw as text art.
- Sets the cell count from a difficulty (easy to expert). A seed makes every maze repeatable.
- Draws only perfect mazes: exactly one path from start to finish. The solution path never crosses a wall. Tests check both on every example and on random seeds.
- Prints worksheets (write-in lines), puzzle books (1, 2, 4 or 6 mazes a page, a cover) and a solutions section.
- Ships five themes, escapes all user text, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/maze-md
/plugin install maze-md@maze-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/maze-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/maze-md render mazes.json --out mazes.html
```

## Ask your agent

> Make a rainy-day maze book: eight mazes, easy to hard, with a heart and a star. Add Name and Date lines.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file next to your files.
3. Validate it and fix every problem it finds.
4. Show three themes side by side, so you can pick one.
5. Render the pages and open them for you to print.

## Themes

| | | |
| --- | --- | --- |
| ![Tomato theme](site/shots/tomato.jpg) **tomato**: heavy walls, round letters | ![Gazette theme](site/shots/gazette.jpg) **gazette**: newspaper serif, fine walls | ![Storybook theme](site/shots/storybook.jpg) **storybook**: chunky walls, sunny sticker |
| ![Blueprint theme](site/shots/blueprint.jpg) **blueprint**: white lines on drafting blue | ![Arcade theme](site/shots/arcade.jpg) **arcade**: neon walls, pixel letters | |

More in [skills/maze-md/references/themes.md](skills/maze-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/maze-md.mjs <command>`.

```text
maze-md validate <mazes.json>
maze-md render   <mazes.json> [--theme tomato|gazette|storybook|blueprint|arcade] [--paper a4|letter] [--orientation portrait|landscape] [--out mazes.html]
maze-md preview  <mazes.json> [--themes a,b,c|all] [--out previews.html]
maze-md pdf      <mazes.html> [--out mazes.pdf]    # only when Playwright is installed
maze-md themes
```

The input format is in [skills/maze-md/references/schema.md](skills/maze-md/references/schema.md) and [schema/maze-md.schema.json](schema/maze-md.schema.json). The files in [examples/](examples/) are fictional.

## Develop

Run `npm install` once. It fetches [skill-kit](https://github.com/isatimur/skill-kit), which runs the checks below.

```bash
npm test             # engine, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on the planned pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
