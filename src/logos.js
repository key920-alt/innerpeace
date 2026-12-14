'use strict';
const LOGO_EMBLEM = { w: 48, pal: {"a": "#0c121e", "b": "#7ee0ff", "c": "#ffffff", "d": "#d6e0ee", "e": "#5a82b4", "f": "#96683c", "g": "#96bee6", "h": "#c4965a", "i": "#406896", "j": "#122846", "k": "#1e4874", "l": "#2c6092", "m": "#ffecf4", "n": "#ffaac8", "o": "#ffd65c", "p": "#e678a0", "q": "#50aae6", "r": "#96d2fa"}, rle: [
"48.",
"48.",
"48.",
"39.7a2.",
"39.a5ba2.",
"7.a31.abc3ba2.",
"6.2ad30.a5ba2.",
"5.2adcd10.9a10.a5ba2.",
"6.3dcd7.3a7e3a7.fa5ba2.",
"7.3dcd4.2a2e4gc3g3e2a4.fh7a2.",
"8.3dcd.2a2e3g7i2g3e2a.fh3f7.",
"9.3dc2ae2g13ig2e2ah3f8.",
"10.2da2e2g4i7a4ig3ea2f9.",
"11.a2eg4i2a3ja3j2a4i3ea10.",
"10.2aeg3i2a3j2ka2k3j2a3i2e2a9.",
"10.aeg3i2a2j3k3a3k2j2a3i2ea9.",
"9.ae2g2ia2j4klamal4k2ja2ig2ea8.",
"9.aeg2i2aj4k2laca2l4kj2a2i2ea8.",
"8.aeg3ia2j3k3l2ma3l3k2ja3i2ea7.",
"8.aeg2ia2ja2k3la3ma3l2ka2ja2i2ea7.",
"7.2a2g2ia2j2a4la3ma4l2a2ja2ige2a6.",
"7.aeg2ia2jkna4l4ma4lnak2ja2i2ea6.",
"7.aeg2ia2jknma2la4m2a2lnmak2ja2i2ea6.",
"7.aeg2ia2jk2n2alam3omala2nak2ja2i2ea6.",
"7.aec2ia2jk3nal2m3omal3nak2ja2icea6.",
"7.aeg2iapj2k3na2m3om2a2na2kp2a2i2ea6.",
"7.aeg2i2apak3na2m3om2a2nakp3a2i2ea6.",
"7.aeg2iajn2p3n3m3o2ma2na2pnja2i2ea6.",
"7.2aeg2i2a2p3n8ma2nap3a2i2e2a6.",
"8.aeg2iaj2p15apaja2i2ea7.",
"8.a2e3i21a3i2ea7.",
"9.aegi23qi2ea8.",
"9.a2eg23q3ea8.",
"10.a2e3i6r5j6r3i2e2a8.",
"10.2a2e3i2a11j2a3i2e3a8.",
"11.a3e4i2a7j2a4i3e3a8.",
"10.fha3eg4i7a4i4e4a8.",
"9.fh2f2a3e13i3e6a8.",
"8.fh3f.2a4eg7i5e7ad7.",
"7.fh3f4.2a13e9acd6.",
"6.5f7.3a7e3a7.5d5.",
"5.2a3f10.9a10.3d2a4.",
"6.2af31.d2a5.",
"7.a33.a6.",
"48.",
"48.",
"48.",
"48."] };
function drawEmblem(cv) {
  cv.width = 48; cv.height = 48; const x = cv.getContext('2d');
  LOGO_EMBLEM.rle.forEach((row, y) => {
    let px = 0; const re = /(\d*)(.)/g; let m;
    while ((m = re.exec(row)) && m[0]) { const n = +(m[1] || 1); if (m[2] !== '.') { x.fillStyle = LOGO_EMBLEM.pal[m[2]]; x.fillRect(px, y, n, 1); } px += n; }
  });
}
const GLYPH = {
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  N: ['10001', '11001', '11101', '10111', '10011', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
};
function drawWordmark(cv) {
  const word = 'INNERPEACE', B = 3, gap = 3, ext = 3, pad = 4, gw = 5 * B, gh = 7 * B;
  const W = pad * 2 + word.length * gw + (word.length - 1) * gap + 2, H = pad * 2 + gh + ext + 2;
  cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const on = new Uint8Array(W * H);
  let ox = pad + 1;
  for (const ch of word) { GLYPH[ch].forEach((row, r) => [...row].forEach((v, c) => { if (v === '1') for (let dy = 0; dy < B; dy++) for (let dx = 0; dx < B; dx++) on[(pad + 1 + r * B + dy) * W + ox + c * B + dx] = 1; })); ox += gw + gap; }
  const isOn = (a, b) => a >= 0 && b >= 0 && a < W && b < H && on[b * W + a];
  const fill = new Array(W * H).fill(null);
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (!isOn(a, b)) for (let k = 1; k <= ext; k++) if (isOn(a, b - k)) { fill[b * W + a] = k < ext ? '#223c68' : '#14223e'; break; }
  const solid = (a, b) => isOn(a, b) || (a >= 0 && b >= 0 && a < W && b < H && fill[b * W + a]);
  const edge = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (!solid(a, b) && (solid(a + 1, b) || solid(a - 1, b) || solid(a, b + 1) || solid(a, b - 1))) edge.push(b * W + a);
  edge.forEach(i => { fill[i] = '#0a101c'; });
  const stops = [[0, [255, 248, 210]], [0.35, [255, 214, 96]], [0.7, [240, 160, 50]], [1, [200, 108, 36]]];
  const grad = t => { for (let i = 0; i < 3; i++) { const [a, ca] = stops[i], [b, cb] = stops[i + 1]; if (t <= b) { const f = (t - a) / (b - a); return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * f)).join(',')})`; } } return 'rgb(200,108,36)'; };
  const top = pad + 1, bot = pad + gh;
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    let c = fill[b * W + a];
    if (isOn(a, b)) c = isOn(a, b - 1) ? grad(Math.max(0, Math.min(1, (b - top) / (bot - top)))) : '#fffff0';
    if (c) { x.fillStyle = c; x.fillRect(a, b, 1, 1); }
  }
}
