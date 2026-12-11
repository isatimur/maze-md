// Arcade: a cabinet screen. Neon green walls on near-black, pixel letters,
// square wall ends, and the solution in hot pink.

const NIGHT = '#0d0b1e';
const GREEN = '#3dff8f';
const PINK = '#ff3fb4';
const PIXEL = '"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","Courier New",monospace';

export default {
  id: 'arcade',
  label: 'Arcade',
  mood: 'A cabinet screen: neon green walls on near-black, pixel letters, square corners. The solution is hot pink.',
  fonts: ['Press+Start+2P', 'VT323'],
  wall: 0.2,
  css: `
.theme-arcade{--paper:${NIGHT};--ink:${GREEN};--accent:${PINK};--rule:.7mm;--display:"Press Start 2P",${PIXEL};--body:"VT323",${PIXEL};font-size:14pt;line-height:1.05}
.theme-arcade .pg-head{align-items:center}
.theme-arcade .pg-title{font-weight:400;font-size:14.5pt;line-height:1.35;color:#ffffff}
.theme-arcade .pg-sub{font-size:13pt;letter-spacing:.14em;margin-top:1.4mm}
.theme-arcade .pg-badge{border:0;border-radius:0;background:${PINK};color:${NIGHT};font-weight:400;font-size:9pt;letter-spacing:.02em;padding:2.2mm 3mm 1.8mm}
.theme-arcade .mz-walls{stroke-linecap:square;stroke-linejoin:miter}
.theme-arcade .mz-label{font-family:"VT323",${PIXEL};font-weight:400;letter-spacing:.12em;text-transform:uppercase;fill:#ffffff}
.theme-arcade .mz-arrow{stroke:#ffffff}
.theme-arcade .mz-head{fill:#ffffff}
.theme-arcade .mz-no{background:${GREEN};color:${NIGHT};border-radius:0;font-weight:400;font-size:7pt}
.theme-arcade .mz-cap{font-weight:400;font-size:15pt;text-transform:uppercase;letter-spacing:.08em;color:#ffffff}
.theme-arcade .pg-sol-label{font-weight:400;font-size:8pt;letter-spacing:.02em;color:#ffffff}
.theme-arcade .pg-field{font-weight:400;text-transform:uppercase;letter-spacing:.1em;color:#ffffff}
.theme-arcade .pg-foot{font-size:13pt;text-transform:uppercase;letter-spacing:.12em}
.theme-arcade .pg-no{font-style:normal;font-size:13pt;color:#ffffff}
.theme-arcade .cv-title{font-weight:400;font-size:30pt;line-height:1.4;color:#ffffff}
.theme-arcade .cv-sub{font-size:17pt;letter-spacing:.2em;color:${PINK}}
.theme-arcade .cv-foot{font-size:14pt;text-transform:uppercase;letter-spacing:.12em}
`,
};
