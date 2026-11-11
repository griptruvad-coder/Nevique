// Nivi — NEVIQUE's pixel mascot: a little cushion-cut gem with blush cheeks.
// Drawn as an inline SVG from a pixel map so it stays crisp at any size and needs no image request.
// Edit the map or palette here, then run `npm run build`.

const PALETTE = {
  L: '#f7dfa3', // crown light
  W: '#fffaf0', // shine
  D: '#b8853a', // girdle / shade
  G: '#e0b45f', // body gold
  P: '#ef9fab', // cheeks
  M: '#7a2e3a', // mouth
  F: '#8a5a26'  // feet
};

// 16 × 12. Eyes (E) are drawn separately so they can blink.
const BODY = [
  '....LLLLLLLL....',
  '...LWWLLLLLLL...',
  '..LWLLLLLLLLLL..',
  '.DDDDDDDDDDDDDD.',
  '..GGGGGGGGGGGD..',
  '..GGGGGGGGGGGD..',
  '..GGGGGGGGGGGD..',
  '...PGGGMMGGGPD..',
  '....GGGGGGGD....',
  '.....GGGGGD.....',
  '......GGDD......'
];
// 2×2 eyes with a shine pixel — they blink as one group.
const EYES = [[4, 5], [5, 5], [4, 6], [5, 6], [10, 5], [11, 5], [10, 6], [11, 6]];
const EYE_SHINE = [[4, 5], [10, 5]];
const FEET = [[[5, 11], [6, 11]], [[9, 11], [10, 11]]];
const SPARKLE = [[14, -2], [13, -1], [14, -1], [15, -1], [14, 0]];

function runs(rows) {
  let out = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === '.') { x++; continue; }
      let end = x;
      while (row[end + 1] === c) end++;
      out += `<rect x="${x}" y="${y}" width="${end - x + 1}" height="1" fill="${PALETTE[c]}"/>`;
      x = end + 1;
    }
  });
  return out;
}

const px = (list, fill) => list.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`).join('');

export function niviSvg(className = 'nivi') {
  return `<svg class="${className}" viewBox="-1 -3 18 15" shape-rendering="crispEdges" aria-hidden="true" focusable="false">` +
    `<g class="nv-sparkle">${px(SPARKLE, '#fff4cf')}</g>` +
    `<g class="nv-body">${runs(BODY)}<g class="nv-look"><g class="nv-eyes">${px(EYES, '#2a1518')}${px(EYE_SHINE, '#ffffff')}</g></g></g>` +
    `<g class="nv-foot nv-foot-l">${px(FEET[0], PALETTE.F)}</g><g class="nv-foot nv-foot-r">${px(FEET[1], PALETTE.F)}</g>` +
    `</svg>`;
}

export const NIVI_LAUNCHER = `<a class="stylist-launch nivi-launch" href="catalogue.html" aria-label="Chat with Nivi and browse the NEVIQUE catalogue" aria-haspopup="dialog">${niviSvg('nivi')}<span class="nivi-tip" aria-hidden="true">Peek at the catalogue ✨</span></a>`;
