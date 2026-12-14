'use strict';
/* Pixel sprites drawn from character maps. O = outline. */
const OUT = '#1c241e';
const SPR = {
  archer: [
    "....OOOO....",
    "..OOHHHHOO..",
    ".OHHHhHHHHO.",
    ".OHHHHHHHHOW",
    ".OHSSSSSSHOW",
    "OSOSESSESOSW",
    ".OOSSSSSSOOW",
    "..OCTTTTCO.W",
    ".OCTTGTTTCOW",
    ".OCTTTTTTCO.",
    "..OTTTTTTO..",
    "..OPPOOPPO..",
    "..OBBO.OBBO.",
    "..OOO...OOO.",
  ],
  sword: [
    "....OOOO....",
    "..OOHHHHOO..",
    ".OHHhHHHHHO.",
    ".OHHHHHHHHO.",
    ".OHSSSSSSHO.",
    "..OSESSESO..",
    "..OOSSSSOO..",
    "..OATTTTAO.L",
    ".OATTGTTTAOL",
    ".OSTTTTTTSOL",
    "..OTTTTTTO.L",
    "..OPPOOPPO.K",
    "..OBBO.OBBO.",
    "..OOO...OOO.",
  ],
  fighter: [
    "....OOOO....",
    "..OOHHHHOO..",
    ".OHHHhHHHHO.",
    ".ORRRRRRRRO.",
    ".OHSSSSSSHOR",
    "..OSESSESO.R",
    "..OOSSSSOO..",
    ".OKOTTTTOKO.",
    "OKKSTTGTSKKO",
    ".OOSTTTTSOO.",
    "..OTTTTTTO..",
    "..OPPOOPPO..",
    "..OBBO.OBBO.",
    "..OOO...OOO.",
  ],
  mage: [
    "....OOOO....",
    "...OHHHHO...",
    "..OHHHHHHO..",
    ".OHHHHHHHHO.",
    "OOOOOOOOOOOO",
    "..OSESSESO..",
    "..OOSSSSOO.Q",
    "..OTTTTTTO.R",
    ".OTTTGTTTTOR",
    ".OTTTTTTTTOR",
    ".OTTTTTTTTOR",
    "..OTTTTTTO.R",
    "...OBO.OBO..",
    "...OO...OO..",
  ],
  slime: [
    "...OOOO...",
    "..OLLHHO..",
    ".OLHHHHHO.",
    "OHHEHHEHHO",
    "OHHHHHHHHO",
    "OHHHMMHHHO",
    "ODDDDDDDDO",
    ".OOOOOOOO.",
  ],
  mush: [
    "...OOOO...",
    ".OORRRROO.",
    "ORRWRRRWRO",
    "ORRRRWRRRO",
    "OOOOOOOOOO",
    "..OCCCCO..",
    "..OCECEO..",
    "..OCCCCO..",
    "..OO..OO..",
  ],
  bat: [
    "O..........O",
    "OO..OOOO..OO",
    "OWO.OBBO.OWO",
    "OWWOBEEBOWWO",
    "OWWWBBBBWWWO",
    ".OWWOBBOWWO.",
    "..OO.OO.OO..",
  ],
  golem: [
    "...OOOOOO...",
    "..ORRRRRRO..",
    "..ORERRERO..",
    "..ORRRRRRO..",
    "OOOORRRROOOO",
    "ORRORLLRORRO",
    "ORRORLLRORRO",
    "OOOORRRROOOO",
    "...ORRRRO...",
    "..ORO..ORO..",
    "..ORO..ORO..",
    "..OOO..OOO..",
  ],
  queen: [
    "......GG......",
    ".....GGGG.....",
    "WW...OHHO...WW",
    "WWW.OHHHHO.WWW",
    "WWWWOESSEOWWWW",
    "WWWWOSSSSOWWWW",
    ".WWW.ODDO.WWW.",
    "..WWODDDDOWW..",
    "...ODDGDDDO...",
    "..ODDDDDDDDO..",
    ".ODDDDDDDDDDO.",
    ".OOOOOOOOOOOO.",
  ],
  phoenix: [
    "......OO......",
    ".....ORRO.....",
    "....OREERO....",
    "OO...ORRO...OO",
    "ORO..ORRO..ORO",
    "ORYO.ORRO.OYRO",
    "ORYYOORROOYYRO",
    ".ORYYYRRYYYRO.",
    "..OORYRRYROO..",
    "....ORYYRO....",
    "...OYOYYOYO...",
    "...O.O..O.O...",
  ],
  dragon: [
    "...O........O...",
    "..OHO......OHO..",
    "..OHHOOOOOOHHO..",
    "...OGGGGGGGGO...",
    "..OGGEGGGGEGGO..",
    "..OGGGGGGGGGGO..",
    "OO.OGGTTTTGGO.OO",
    "OWO.OGGGGGGO.OWO",
    "OWWOOGGGGGGOOWWO",
    "OWWWOGGBBGGOWWWO",
    ".OWWOGGBBGGOWWO.",
    "..OOOGGGGGGOOO..",
    ".....OGGGGO.....",
    "......OGGO......",
  ],
};

const BASEPAL = { O: OUT, S: '#f6d6ba', E: '#1e325a', B: '#5c402a', P: '#2c364c', G: '#e8c668', W: '#966838' };
const HAIRS = [
  { n: '은발', c: '#c8d6ec' }, { n: '검정', c: '#2a2a3a' }, { n: '갈색', c: '#8c4632' },
  { n: '금발', c: '#f0cc6a' }, { n: '분홍', c: '#f0a0c0' }, { n: '하늘', c: '#7ec8f0' },
];
const CLOTHS = [
  { n: '파랑', c: '#3d7fb3' }, { n: '빨강', c: '#b04040' }, { n: '초록', c: '#3f8a4a' },
  { n: '보라', c: '#6a4a9a' }, { n: '검정', c: '#2e3440' }, { n: '흰색', c: '#e3e8ef' },
];
const MOBPAL = {
  slimeG: { L: '#dcffc8', H: '#78d25a', D: '#46963c', E: '#1c241e', M: '#285a28' },
  slimeB: { L: '#e6f5ff', H: '#6ebef0', D: '#3c82c8', E: '#1c241e', M: '#1e4678' },
  slimeR: { L: '#ffdcb4', H: '#f06e3c', D: '#be3c28', E: '#1c241e', M: '#6e1e14' },
  mush:   { R: '#d25046', W: '#ffecdc', C: '#f0dec4', E: '#1c241e' },
  batIce: { W: '#aadcfa', B: '#5a8cc8', E: '#ffffff' },
  batFire:{ W: '#ffb05a', B: '#c0402a', E: '#fff2a0' },
  batDark:{ W: '#6e5a8c', B: '#3c3250', E: '#ff5050' },
  golemI: { R: '#b4d4ee', L: '#ffffff', E: '#3c8cdc' },
  golemR: { R: '#aa5a3c', L: '#ffb446', E: '#ffdc78' },
  golemS: { R: '#828c9b', L: '#7ee0ff', E: '#7ee0ff' },
  giant:  { R: '#bedcf5', L: '#ffffff', E: '#3c8cdc' },
  queen:  { W: '#ffc8e6', G: '#ffd65c', H: '#faeaa8', S: '#f6d6ba', E: '#1e325a', D: '#be78e6' },
  phoenix:{ R: '#e6502a', Y: '#ffc846', E: '#ffffff' },
  dragon: { G: '#465a8c', H: '#dcdce6', E: '#ff503c', T: '#ffffff', W: '#6e82b4', B: '#a0b4dc' },
};
const MOB_SHAPE = {
  slimeG: 'slime', slimeB: 'slime', slimeR: 'slime', mush: 'mush',
  batIce: 'bat', batFire: 'bat', batDark: 'bat',
  golemI: 'golem', golemR: 'golem', golemS: 'golem', giant: 'golem',
  queen: 'queen', phoenix: 'phoenix', dragon: 'dragon',
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * f))); g = Math.max(0, Math.min(255, Math.round(g * f))); b = Math.max(0, Math.min(255, Math.round(b * f)));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function drawMap(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, i) => {
    if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); }
  }));
  const wc = document.createElement('canvas'); wc.width = w; wc.height = h;
  const wx = wc.getContext('2d'); wx.drawImage(c, 0, 0);
  wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, w, h);
  return { c, white: wc, w, h };
}

const SPRITE_CACHE = {};
function charSprite(job, hair, cloth) {
  const key = job + hair + cloth;
  if (SPRITE_CACHE[key]) return SPRITE_CACHE[key];
  const hc = HAIRS[hair].c, cc = CLOTHS[cloth].c;
  const pal = { ...BASEPAL, H: hc, h: shade(hc, .78), T: cc, C: shade(cc, .6) };
  if (job === 'sword') Object.assign(pal, { A: '#b4bece', L: '#dce4f0', K: '#785a32' });
  if (job === 'fighter') Object.assign(pal, { R: '#dc3c3c', K: '#c83c3c' });
  if (job === 'mage') Object.assign(pal, { T: cc, Q: '#7ee0ff', R: '#966838' });
  return (SPRITE_CACHE[key] = drawMap(SPR[job], pal));
}
function mobSprite(id) {
  if (SPRITE_CACHE[id]) return SPRITE_CACHE[id];
  return (SPRITE_CACHE[id] = drawMap(SPR[MOB_SHAPE[id]], { O: OUT, ...MOBPAL[id] }));
}

/* weapon icons (inline SVG) */
function weaponIcon(type, color, size = 26) {
  const s = `width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"`;
  if (type === 'bow') return `<svg ${s}><path d="M9 4c9 5 9 19 0 24"/><line x1="9" y1="4" x2="9" y2="28" stroke-width="1.4"/><line x1="5" y1="16" x2="27" y2="16"/><path d="M23 12l4 4-4 4"/></svg>`;
  if (type === 'sword') return `<svg ${s}><line x1="7" y1="25" x2="25" y2="7"/><line x1="5" y1="19" x2="13" y2="27"/><line x1="4" y1="28" x2="8" y2="24"/></svg>`;
  if (type === 'knuckle') return `<svg ${s}><rect x="6" y="9" width="20" height="10" rx="2"/><line x1="11" y1="9" x2="11" y2="19"/><line x1="16" y1="9" x2="16" y2="19"/><line x1="21" y1="9" x2="21" y2="19"/><path d="M8 19v6h16v-6"/></svg>`;
  return `<svg ${s}><line x1="9" y1="28" x2="21" y2="8"/><circle cx="23" cy="6" r="3.2" fill="${color}" fill-opacity=".35"/></svg>`;
}
