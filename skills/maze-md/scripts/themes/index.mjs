// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import tomato from './tomato.mjs';
import gazette from './gazette.mjs';
import storybook from './storybook.mjs';
import blueprint from './blueprint.mjs';
import arcade from './arcade.mjs';

export const THEMES = Object.fromEntries([tomato, gazette, storybook, blueprint, arcade].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'tomato';
