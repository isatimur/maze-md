// Tomato: white paper, heavy black walls, rounded letters, and the way out in tomato red.

const INK = '#141414';
const RED = '#e8322c';
const FALLBACK = '"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","Hiragino Sans","Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif';

export default {
  id: 'tomato',
  label: 'Tomato',
  mood: 'White paper, heavy black walls, round friendly letters. The solution runs in tomato red.',
  fonts: ['Fredoka:wght@400;500;600;700'],
  wall: 0.2,
  css: `
.theme-tomato{--paper:#ffffff;--ink:${INK};--accent:${RED};--rule:.6mm;--display:"Fredoka",${FALLBACK};--body:"Fredoka",${FALLBACK};font-weight:500}
.theme-tomato .pg-title{font-size:27pt;letter-spacing:-.012em}
.theme-tomato .pg-sub{font-weight:500;letter-spacing:.09em}
.theme-tomato .mz-label{text-transform:uppercase;font-weight:600}
.theme-tomato .mz-no{background:${RED};color:#fff}
.theme-tomato .pg-no{font-style:italic;font-weight:500}
.theme-tomato.cover{--paper:${RED};--ink:#ffffff}
.theme-tomato .cv-title{font-size:64pt;letter-spacing:-.02em}
.theme-tomato .cv-sub{font-weight:600}
`,
};
