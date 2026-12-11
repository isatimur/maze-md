# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `maze-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Six shapes: rectangle, circle with rings, hexagon, heart, star and text-art masks. Four difficulties. Seeded and repeatable.
- Perfect mazes: one path from start to finish, and the solution never crosses a wall. Tests check every example and random seeds.
- Worksheets, puzzle books (1, 2, 4 or 6 mazes a page, a cover) and a solutions section. A4 and US Letter, portrait and landscape.
- Five themes: `tomato`, `gazette`, `storybook`, `blueprint` and `arcade`.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/maze-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/maze-md/releases/tag/v0.1.0
