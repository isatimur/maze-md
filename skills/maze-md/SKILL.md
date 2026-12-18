---
name: maze-md
description: "Make printable maze pages with their solutions: worksheets, a puzzle book (one to six mazes per page) and a solutions section, as one HTML file the user prints or saves as PDF. Use when the user wants mazes, a maze worksheet, a maze book for kids, a puzzle page, a heart, star, hexagon or circle maze, or a maze drawn from text art."
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/maze-md/
  repository: https://github.com/isatimur/maze-md
---

# maze-md

Turn the user's request into maze pages: each maze has a shape, a difficulty and a seed. The output is one HTML file with the puzzles and a solutions section. The user opens it and prints it, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/maze-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/maze-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/maze-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/maze-md.mjs`.

## Rules

- **The user's words.** Titles, labels and names on the page come from the user. Do not invent a school, a child or a prize.
- **Every maze is perfect.** The engine draws exactly one path from start to finish. Never edit the HTML by hand to "fix" a maze; change the seed.
- **Seeds repeat.** The same file gives the same mazes. To get a new maze, change `seed`. To keep one, keep its seed.
- **New files beside theirs.** Write the JSON and HTML as new files; the user's own files stay as they are.
- **The user's language.** Set `lang` and `labels` so the page speaks it. Arabic, Hebrew, Persian and Urdu set the page right to left.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet: how many mazes, their shapes (rectangle, circle, hexagon, heart, star, or a text-art mask), the difficulty (easy, medium, hard, expert), a title, and whether the user wants a worksheet (write-in lines such as Name and Date) or a book (a cover page). Ask about paper only if it matters (default A4; US Letter is the other option).

If the user says "no questions", take the defaults: theme `tomato`, A4 portrait, one maze per page, medium difficulty, solutions at the end. Say which defaults you took.

Done when: you know the shapes, the count and the difficulty, or the user chose the defaults.

### 2. Write the JSON

Write `mazes.json` next to the user's files. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Saturday Maze Club",
  "subtitle": "Find the way from Start to Finish",
  "theme": "tomato",
  "layout": 2,
  "solutions": "end",
  "fields": ["Name", "Date"],
  "mazes": [
    { "shape": "rectangle", "difficulty": "easy", "seed": 1 },
    { "shape": "heart", "difficulty": "medium", "seed": 2, "title": "Heart maze" },
    { "shape": "mask", "difficulty": "hard", "seed": 3,
      "mask": ["#####", "#S#F#", "#####"] }
  ]
}
```

A `mask` is text art: `#` is a cell, `S` the start, `F` the finish. Keep it in one connected piece.

Done when: `mazes.json` exists and lists every maze the user asked for.

### 3. Validate

```bash
node "ENGINE" validate mazes.json
```

Fix every error and run it again. Read the warnings too.

Done when: validate reports no errors, and you have noted each warning for the report.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview mazes.json --out mazes-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

Done when: the user has picked a theme.

### 5. Render and open

```bash
node "ENGINE" render mazes.json --theme tomato --paper a4 --out mazes.html
```

Open `mazes.html`. To print: margins "None", "Background graphics" on, scale 100%.

`node "ENGINE" pdf mazes.html --out mazes.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

Done when: `mazes.html` exists and is open for the user.

## Report back

Tell the user the output path, the theme, the paper, how many pages it has, and any warnings. Keep it short.

## Troubleshooting

- **A maze is too easy or too hard.** Change `difficulty`, or set `rings`, `columns` and `rows` by hand.
- **A maze is not the one you liked.** Change the `seed` and render again.
- **A mask is rejected.** Use only `#`, `S`, `F`, `.` and spaces, in one connected piece.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past maze-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/maze-md.

- `sudoku-md`, when the puzzle book needs logic puzzles: `/plugin install sudoku-md@artifacts`
- `worksheet-md`, when the mazes go onto class worksheets: `/plugin install worksheet-md@artifacts`
- `hunt-md`, when the maze is part of a treasure hunt: `/plugin install hunt-md@artifacts`
