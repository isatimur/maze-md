// Blueprint: a drafting-office sheet. White lines on Prussian blue, a faint
// grid, monospace captions, and the solution in highlighter yellow.

const BLUE = '#17479e';
const LINE = '#f2f7ff';
const MARK = '#ffd84a';
const MONO = '"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","SF Mono",Menlo,Consolas,"Courier New",monospace';

export default {
  id: 'blueprint',
  label: 'Blueprint',
  mood: 'A drafting sheet: fine white lines on deep blue, a faint grid, monospace captions. The solution is highlighter yellow.',
  fonts: ['IBM+Plex+Mono:wght@400;600'],
  wall: 0.11,
  css: `
.theme-blueprint{--paper:${BLUE};--ink:${LINE};--accent:${MARK};--rule:.3mm;--display:"IBM Plex Mono",${MONO};--body:"IBM Plex Mono",${MONO};font-size:9pt;
  background-image:linear-gradient(rgba(255,255,255,.075) .25mm,transparent .25mm),linear-gradient(90deg,rgba(255,255,255,.075) .25mm,transparent .25mm);background-size:5mm 5mm;background-position:2mm 2mm}
.theme-blueprint::before{content:"";position:absolute;inset:6mm;border:.3mm solid ${LINE};pointer-events:none}
.theme-blueprint .pg-title{font-weight:600;font-size:17pt;text-transform:uppercase;letter-spacing:.08em;line-height:1.15}
.theme-blueprint .pg-sub{letter-spacing:.16em;font-size:7.6pt}
.theme-blueprint .pg-badge{border:.3mm solid ${LINE};border-radius:0;font-weight:600;font-size:9.5pt;letter-spacing:.16em;padding:1.6mm 3.4mm 1.4mm}
.theme-blueprint .mz-label{font-weight:600;letter-spacing:.1em;text-transform:uppercase}
.theme-blueprint .mz-no{background:none;color:${LINE};border:.3mm solid ${LINE};border-radius:0;font-weight:600;font-size:8.5pt}
.theme-blueprint .mz-cap{font-weight:400;text-transform:uppercase;letter-spacing:.1em;font-size:8.6pt}
.theme-blueprint .pg-sol-label{font-weight:600;font-size:9pt;letter-spacing:.16em}
.theme-blueprint .pg-field{font-weight:400;text-transform:uppercase;letter-spacing:.1em}
.theme-blueprint .pg-foot{text-transform:uppercase;letter-spacing:.1em;font-size:7.6pt}
.theme-blueprint .pg-no{font-style:normal;font-size:8.6pt}
.theme-blueprint .cv-title{font-weight:600;font-size:40pt;text-transform:uppercase;letter-spacing:.06em;line-height:1.08}
.theme-blueprint .cv-sub{font-size:9.5pt;letter-spacing:.2em}
.theme-blueprint .cv-foot{text-transform:uppercase;letter-spacing:.1em;font-size:8.6pt}
`,
};
