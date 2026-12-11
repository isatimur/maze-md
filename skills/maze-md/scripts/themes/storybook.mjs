// Storybook: a rainy-day activity page. Chunky navy walls, hand-drawn letters,
// a sunny sticker for the level, and a dashed orange trail for the solution.

const NAVY = '#26336e';
const ORANGE = '#ff7a1a';
const SUN = '#ffd23f';
const SKY = '#eef7ff';
const HAND = '"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","Hiragino Maru Gothic ProN","Comic Sans MS","Chalkboard SE",cursive,sans-serif';

export default {
  id: 'storybook',
  label: 'Storybook',
  mood: 'A children\'s activity page: chunky navy walls, hand-drawn letters, a sunny sticker and a dashed orange trail.',
  fonts: ['Chewy', 'Patrick+Hand'],
  wall: 0.25,
  css: `
.theme-storybook{--paper:${SKY};--ink:${NAVY};--accent:${ORANGE};--rule:0mm;--display:"Chewy",${HAND};--body:"Patrick Hand",${HAND};font-size:12.5pt}
.theme-storybook::before{content:"";position:absolute;inset:5.5mm;border:.9mm dashed ${NAVY};border-radius:7mm;opacity:.3;pointer-events:none}
.theme-storybook .pg-head{align-items:center;padding-bottom:2mm}
.theme-storybook .pg-title{font-weight:400;font-size:30pt;letter-spacing:.01em}
.theme-storybook .pg-sub{text-transform:none;letter-spacing:0;font-size:13pt;margin-top:.6mm}
.theme-storybook .pg-badge{border:0;background:${SUN};border-radius:50%;padding:3.6mm 4.4mm;transform:rotate(-7deg);font-weight:400;font-size:13pt;box-shadow:.8mm .8mm 0 ${NAVY}}
.theme-storybook .mz-label{font-weight:400;letter-spacing:.04em}
.theme-storybook .mz-no{background:${ORANGE};color:#fff;font-weight:400;font-size:11pt}
.theme-storybook .mz-cap{font-weight:400;font-size:13.5pt}
.theme-storybook .mz-path{stroke-dasharray:1 5.2}
.theme-storybook .pg-sol{border-top:.9mm dashed ${NAVY}}
.theme-storybook .pg-sol-label{font-weight:400;text-transform:none;font-size:15pt;letter-spacing:.02em;border-inline-end:.9mm dashed ${NAVY}}
.theme-storybook .pg-field i{border-bottom:.6mm dotted ${NAVY}}
.theme-storybook .pg-field{font-weight:400;font-size:14pt}
.theme-storybook .pg-foot{font-size:11pt}
.theme-storybook .pg-no{font-style:normal;font-family:"Chewy",${HAND};font-size:11pt}
.theme-storybook.cover{--paper:${SUN};text-align:center}
.theme-storybook .cv-title{font-weight:400;font-size:66pt}
.theme-storybook .cv-sub{text-transform:none;letter-spacing:0;font-size:18pt}
.theme-storybook .cv-foot{font-size:14pt}
`,
};
