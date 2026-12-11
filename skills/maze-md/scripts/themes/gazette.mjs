// Gazette: the puzzle page of a morning paper. High-contrast serif headline,
// fine walls, double rules, and the solution in ballpoint blue.

const INK = '#1b1a17';
const PEN = '#1f4fd8';
const PAPER = '#f4f2ec';
const SERIF = '"Noto Naskh Arabic","Noto Serif Hebrew","Noto Serif JP","Hiragino Mincho ProN",Georgia,"Times New Roman",serif';

export default {
  id: 'gazette',
  label: 'Gazette',
  mood: 'A newspaper puzzle page: serif headline, fine walls, double rules. The solution is in ballpoint blue.',
  fonts: ['Playfair+Display:ital,wght@0,700;0,900;1,700', 'Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400'],
  wall: 0.11,
  css: `
.theme-gazette{--paper:${PAPER};--ink:${INK};--accent:${PEN};--rule:.25mm;--display:"Playfair Display",${SERIF};--body:"Source Serif 4",${SERIF}}
.theme-gazette .pg-head{border-bottom:1.1mm double currentColor;border-top:.25mm solid currentColor;padding-top:3mm;align-items:center}
.theme-gazette .pg-title{font-weight:900;font-size:25pt;letter-spacing:-.01em}
.theme-gazette .pg-sub{font-style:italic;text-transform:none;letter-spacing:.01em;font-size:10.5pt}
.theme-gazette .pg-badge{border:0;border-radius:0;padding:0;font-style:italic;font-size:15pt;text-transform:none;letter-spacing:0}
.theme-gazette .pg-badge::before{content:"№ ";font-style:normal;font-size:.8em}
.theme-gazette .mz-label{font-style:italic;letter-spacing:.01em}
.theme-gazette .mz-no{background:none;color:${INK};border:.3mm solid ${INK};font-weight:700}
.theme-gazette .mz-name{font-family:"Playfair Display",${SERIF};font-style:italic;font-size:12pt}
.theme-gazette .pg-sol{border-top:1.1mm double currentColor}
.theme-gazette .pg-sol-label{font-style:italic;text-transform:none;letter-spacing:0;font-size:14pt}
.theme-gazette .pg-foot{border-top:.25mm solid currentColor;margin-top:1mm}
.theme-gazette .pg-field{font-weight:600;font-style:italic}
.theme-gazette.cover{text-align:center}
.theme-gazette .cv-title{font-weight:900;border-block:1.1mm double currentColor;padding:6mm 0 7mm;margin-top:6mm}
.theme-gazette .cv-sub{font-style:italic;text-transform:none;letter-spacing:.02em;font-size:14pt}
.theme-gazette .cv-foot{border-top:.25mm solid currentColor;font-style:italic}
`,
};
