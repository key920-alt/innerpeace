'use strict';
/* Procedural pixel maps for the 8 hunting areas, plus the plaza image. */
const MAP_SCALE = 3;          // 1 map pixel = 3 css px
const AREA_BW = 200, AREA_BH = 400; // base pixels → 600 x 1200 world

function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const THEMES = {
  forest: { g: ['#70c458', '#64b850', '#82d264'], path: ['#c4a068', '#b48e5e'], edge: '#968a5a' },
  snow:   { g: ['#e6eef6', '#dae6f0', '#f4f8fc'], path: ['#c4d2e0', '#b6c6d6'], edge: '#a8b8c8' },
  canyon: { g: ['#c8643c', '#b8582f', '#d4744a'], path: ['#8c4a2e', '#7c3e26'], edge: '#6a3420' },
  spire:  { g: ['#8a96a8', '#808c9e', '#96a2b4'], path: ['#b4bccb', '#a6aebf'], edge: '#6a7484' },
};

function buildAreaMap(area) {
  const W = AREA_BW, H = AREA_BH, zone = area.zone.id, th = THEMES[zone];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const R = rng(area.id + 'ip');
  const img = x.createImageData(W, H); const d = img.data;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const G = th.g.map(hex);
  for (let i = 0; i < W * H; i++) {
    const r = R(); const col = r < 0.08 ? G[2] : r < 0.36 ? G[1] : G[0];
    d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    if (zone === 'spire') { const px = i % W, py = (i / W) | 0; if (px % 12 === 0 || py % 12 === 0) { d[i * 4] -= 18; d[i * 4 + 1] -= 18; d[i * 4 + 2] -= 16; } }
  }
  x.putImageData(img, 0, 0);
  const P = (col, px, py, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px | 0, py | 0, w, h); };
  const disc = (cx, cy, r, col) => { x.fillStyle = col; for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(r * r - yy * yy)); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
  const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(1 - (yy * yy) / (ry * ry))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };

  // winding path bottom → top
  let px = W / 2;
  for (let y = H; y >= 0; y--) {
    px += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); px = Math.max(W * 0.3, Math.min(W * 0.7, px));
    P(th.edge, px - 9, y, 18, 1); P(th.path[(y >> 2) % 2 ? 0 : 1], px - 8, y, 16, 1);
  }

  const spots = [];
  const free = (sx, sy, r) => Math.abs(sx - W / 2) > 18 + r && spots.every(s => Math.hypot(s[0] - sx, s[1] - sy) > s[2] + r + 2);
  const place = (r, fn, n) => { for (let k = 0, tries = 0; k < n && tries < 400; tries++) { const sx = 8 + R() * (W - 16), sy = 30 + R() * (H - 60); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0); k++; } } };

  if (zone === 'forest') {
    place(16, (cx, cy) => { oval(cx, cy, 15, 10, '#36784a'); oval(cx, cy, 13, 8, '#4a96d6'); oval(cx - 2, cy - 1, 9, 5, '#62acea'); P('#c8ecff', cx - 5, cy - 2, 4, 1); P('#c8ecff', cx + 2, cy + 2, 3, 1); }, area.idx ? 1 : 2);
    const tree = (cx, cy) => { oval(cx + 1, cy + 7, 7, 3, '#3c7838'); P('#6e4c2c', cx - 1, cy + 2, 3, 6); disc(cx, cy, 8, OUT); disc(cx, cy - 1, 7, '#3a8c46'); disc(cx - 1, cy - 2, 5, '#50a854'); disc(cx - 3, cy - 4, 2, '#7ec86e'); };
    place(9, tree, area.idx ? 46 : 26);
    place(4, (cx, cy) => { P(OUT, cx - 3, cy - 1, 7, 4); P(OUT, cx - 2, cy - 2, 5, 6); P('#a8a89c', cx - 2, cy - 1, 5, 3); P('#d4d4c8', cx - 2, cy - 1, 2, 1); P('#7c7c70', cx - 1, cy + 2, 3, 1); }, 10);
    for (let i = 0; i < 260; i++) { const sx = R() * W | 0, sy = R() * H | 0; if (Math.abs(sx - W / 2) > 14) P(['#ffffff', '#ffd65c', '#ffa0be', '#408f40'][R() * 4 | 0], sx, sy); }
  } else if (zone === 'snow') {
    place(15, (cx, cy) => { oval(cx, cy, 15, 9, '#7ab4dc'); oval(cx, cy, 13, 7, '#9fd0f0'); oval(cx - 3, cy - 1, 6, 3, '#c8e8fa'); P('#ffffff', cx + 3, cy + 2, 4, 1); }, area.idx ? 2 : 3);
    const pine = (cx, cy) => { oval(cx + 1, cy + 8, 6, 2, '#b4c4d4'); P('#5a3e28', cx - 1, cy + 4, 2, 5); for (let k = 0; k < 9; k++) { P(OUT, cx - k / 1.4 - 1, cy - 7 + k, k * 1.4 + 3, 1); P(k % 3 === 0 ? '#ffffff' : '#2f6a48', cx - k / 1.4, cy - 7 + k, k * 1.4 + 1, 1); } };
    place(8, pine, area.idx ? 44 : 30);
    place(4, (cx, cy) => { P(OUT, cx - 3, cy - 1, 7, 4); P(OUT, cx - 2, cy - 2, 5, 6); P('#9aa6b4', cx - 2, cy - 1, 5, 3); P('#ffffff', cx - 2, cy - 2, 4, 1); P('#6c7888', cx - 1, cy + 2, 3, 1); }, 14);
    for (let i = 0; i < 180; i++) P('#ffffff', R() * W, R() * H);
  } else if (zone === 'canyon') {
    place(13, (cx, cy) => { oval(cx, cy, 12, 7, '#7a2e1e'); oval(cx, cy, 10, 5, '#ff7a2a'); oval(cx - 1, cy, 6, 3, '#ffd25a'); }, area.idx ? 4 : 2);
    const pillar = (cx, cy) => { oval(cx + 2, cy + 6, 7, 3, '#8c3e24'); P(OUT, cx - 6, cy - 12, 12, 18); P('#9a4a2c', cx - 5, cy - 11, 10, 16); P('#b8603a', cx - 5, cy - 11, 4, 16); P('#7a3420', cx + 2, cy - 11, 3, 16); P('#c87048', cx - 5, cy - 11, 10, 2); };
    place(9, pillar, area.idx ? 26 : 30);
    for (let i = 0; i < 40; i++) { let sx = R() * W, sy = R() * H; for (let k = 0; k < 8; k++) { P('#6a2a18', sx, sy); sx += R() * 2 - 1; sy += 1; } }
    for (let i = 0; i < 120; i++) P(R() < .5 ? '#ffb070' : '#a04a2a', R() * W, R() * H);
  } else {
    for (let y = 0; y < H; y++) { const e = 10 + Math.round(4 * Math.sin(y / 9) + 3 * Math.sin(y / 23)); P('#bcdcf2', 0, y, e, 1); P('#bcdcf2', W - e, y, e, 1); P('#6a7484', e, y, 1, 1); P('#6a7484', W - e - 1, y, 1, 1); }
    for (let i = 0; i < 14; i++) { const cy = R() * H | 0; oval(R() < .5 ? 6 : W - 6, cy, 8, 3, '#ffffff'); }
    const col = (cx, cy) => { oval(cx + 1, cy + 6, 7, 2, '#6a7484'); P(OUT, cx - 5, cy - 14, 10, 20); P('#c2cad6', cx - 4, cy - 13, 8, 18); P('#a2acba', cx + 1, cy - 13, 3, 18); P('#dfe5ee', cx - 4, cy - 13, 2, 18); P('#c2cad6', cx - 6, cy - 14 - (R() * 4 | 0), 5, 3); };
    place(8, col, area.idx ? 24 : 20);
    place(4, (cx, cy) => { P(OUT, cx - 2, cy - 6, 5, 9); P('#7ee0ff', cx - 1, cy - 5, 3, 7); P('#e0fbff', cx - 1, cy - 5, 1, 3); }, 18);
  }
  return c;
}


// plaza (130 x 282 map pixels → 390 x 846 world px)
function buildPlazaMap() {
  const W = 200, H = 330, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = rng('plaza2'), img = x.createImageData(W, H), d = img.data;
  const G = [[112, 196, 88], [100, 184, 80], [130, 210, 100]];
  for (let i = 0; i < W * H; i++) { const r = R(), col = r < 0.08 ? G[2] : r < 0.35 ? G[1] : G[0]; d.set([col[0], col[1], col[2], 255], i * 4); }
  x.putImageData(img, 0, 0);
  const rect = (x0, y0, x1, y1, col) => { x.fillStyle = col; x.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); };
  const ell = (x0, y0, x1, y1, col) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 0.5, ry = (y1 - y0) / 2 + 0.5; x.fillStyle = col;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1) x.fillRect(xx, yy, 1, 1); };
  const poly = (pts, col) => { x.fillStyle = col; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let yy = Math.min(...ys); yy <= Math.max(...ys); yy++) for (let xx = Math.min(...xs); xx <= Math.max(...xs); xx++) {
      let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > yy + 0.5) !== (yj > yy + 0.5) && xx + 0.5 < (xj - xi) * (yy + 0.5 - yi) / (yj - yi) + xi) ins = !ins; }
      if (ins) x.fillRect(xx, yy, 1, 1); } };
  const x0 = 10, y0 = 62, x1 = 189, y1 = 262, k = 12;
  poly([[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]], '#968a70');
  poly([[x0 + k + 1, y0 + 1], [x1 - k - 1, y0 + 1], [x1 - 1, y0 + k + 1], [x1 - 1, y1 - k - 1], [x1 - k - 1, y1 - 1], [x0 + k + 1, y1 - 1], [x0 + 1, y1 - k - 1], [x0 + 1, y0 + k + 1]], '#d6c6a0');
  const pd = x.getImageData(0, 0, W, H), p = pd.data;
  const is = (i, col) => p[i] === col[0] && p[i + 1] === col[1] && p[i + 2] === col[2];
  const T = [214, 198, 160], cx = 100, cy = 162;
  for (let yy = y0 + 2; yy < y1 - 1; yy++) for (let xx = x0 + 2; xx < x1 - 1; xx++) {
    const i = (yy * W + xx) * 4; if (!is(i, T)) continue;
    const road = Math.abs(yy - cy) <= 6 || Math.abs(xx - cx) <= 6;
    const ring = Math.abs(Math.hypot(xx - cx, (yy - cy) * 1.1) - 34) < 3;
    const col = road || ring ? ((xx + yy) % 9 ? [232, 220, 190] : [222, 208, 174]) : ((xx - x0) % 8 === 0 || (yy - y0) % 8 === 0) ? [196, 180, 142] : R() < 0.05 ? [226, 212, 178] : T;
    p[i] = col[0]; p[i + 1] = col[1]; p[i + 2] = col[2];
  }
  x.putImageData(pd, 0, 0);
  // fountain
  ell(cx - 17, cy - 14, cx + 17, cy + 16, OUT); ell(cx - 16, cy - 13, cx + 16, cy + 14, '#96a0b0'); ell(cx - 13, cy - 11, cx + 13, cy + 11, '#4a96d6'); ell(cx - 11, cy - 9, cx + 11, cy + 8, '#60ace6');
  rect(cx - 3, cy - 10, cx + 3, cy + 3, OUT); rect(cx - 2, cy - 9, cx + 2, cy + 2, '#bec6d2'); ell(cx - 5, cy - 13, cx + 5, cy - 7, '#7ec8f0');
  rect(cx - 1, cy - 12, cx - 1, cy - 12, '#e6faff'); rect(cx + 2, cy - 11, cx + 2, cy - 11, '#e6faff');
  for (const [a, b] of [[cx - 8, cy + 3], [cx + 7, cy - 2], [cx - 6, cy - 5], [cx + 5, cy + 5]]) rect(a, b, a + 3, b, '#d2f0ff');
  const portal = (px, py, base, glow = ['#50bef0', '#7ee0ff', '#dcfaff'], frame = ['#828ca0', '#aab4c4']) => { rect(px - 9, py + 8, px + 9, py + 11, base); rect(px - 9, py - 10, px + 9, py + 9, OUT); rect(px - 8, py - 9, px + 8, py + 8, frame[0]);
    rect(px - 8, py - 9, px + 8, py - 7, frame[1]); rect(px - 5, py - 5, px + 5, py + 8, OUT); rect(px - 4, py - 4, px + 4, py + 8, glow[0]); rect(px - 3, py - 2, px + 3, py + 8, glow[1]); rect(px - 1, py, px + 1, py + 6, glow[2]); };
  portal(100, 76, '#9cc6e6'); portal(100, 248, '#50a046'); portal(24, 162, '#c85a3c'); portal(176, 162, '#f0f6fa');
  portal(40, 90, '#5a3c7a', ['#7a48c8', '#b48cff', '#efe0ff'], ['#4a4458', '#6a6478']);
  // forge (lower left)
  const fx = 26, fy = 196;
  rect(fx, fy, fx + 28, fy + 24, OUT); rect(fx + 1, fy + 9, fx + 27, fy + 23, '#6e7684');
  poly([[fx - 1, fy + 10], [fx + 14, fy], [fx + 29, fy + 10]], OUT); poly([[fx + 1, fy + 9], [fx + 14, fy + 1], [fx + 27, fy + 9]], '#3c465c');
  rect(fx + 20, fy - 4, fx + 24, fy + 4, '#3c465c'); rect(fx + 20, fy - 8, fx + 24, fy - 5, '#4aa8e8'); rect(fx + 21, fy - 10, fx + 21, fy - 10, '#bef0ff');
  rect(fx + 9, fy + 14, fx + 19, fy + 23, '#141a24'); rect(fx + 11, fy + 16, fx + 17, fy + 23, '#4aa8e8');
  rect(fx + 30, fy + 18, fx + 37, fy + 21, OUT); rect(fx + 31, fy + 18, fx + 36, fy + 20, '#969eaa');
  rect(fx + 10, fy + 24, fx + 18, fy + 27, '#c8b48c');
  // shop (lower right)
  const wx = 146, wy = 196;
  rect(wx, wy + 8, wx + 28, wy + 24, OUT); rect(wx + 1, wy + 9, wx + 27, wy + 23, '#b08250');
  for (let yy = wy + 11; yy < wy + 23; yy += 3) rect(wx + 1, yy, wx + 27, yy, '#966c40');
  poly([[wx - 1, wy + 10], [wx + 14, wy], [wx + 29, wy + 10]], OUT); poly([[wx + 1, wy + 9], [wx + 14, wy + 1], [wx + 27, wy + 9]], '#964632');
  rect(wx + 10, wy + 15, wx + 18, wy + 23, '#604024'); rect(wx + 16, wy + 19, wx + 16, wy + 19, '#ffd65c');
  rect(wx + 3, wy + 12, wx + 8, wy + 17, OUT); rect(wx + 4, wy + 13, wx + 7, wy + 16, '#ffe9a8');
  rect(wx + 20, wy + 12, wx + 25, wy + 17, OUT); rect(wx + 21, wy + 13, wx + 24, wy + 16, '#ffe9a8');
  rect(wx + 10, wy + 24, wx + 18, wy + 27, '#c8b48c');
  for (const [bx, by] of [[wx - 8, wy + 16], [wx - 6, wy + 11]]) { rect(bx, by, bx + 6, by + 6, OUT); rect(bx + 1, by + 1, bx + 5, by + 5, '#c4965a'); }
  for (const [lx, ly] of [[52, 112], [148, 112], [72, 198], [128, 198], [52, 236], [148, 236]]) { rect(lx, ly, lx + 1, ly + 8, '#3c4250'); rect(lx - 1, ly - 3, lx + 2, ly, '#ffd65c'); }
  for (const [bx, by] of [[64, 122], [128, 122], [64, 206], [128, 206]]) { rect(bx, by, bx + 8, by + 3, OUT); rect(bx + 1, by + 1, bx + 7, by + 2, '#a07040'); }
  const tree = (tx, ty, r = 7) => { ell(tx - r + 1, ty + r - 2, tx + r + 1, ty + r + 3, '#3c7838'); rect(tx - 1, ty + 2, tx + 1, ty + r + 1, '#6e4c2c');
    ell(tx - r - 1, ty - r - 1, tx + r + 1, ty + r - 1, OUT); ell(tx - r, ty - r, tx + r, ty + r - 2, '#3a8c46'); ell(tx - r + 1, ty - r + 1, tx + r - 3, ty + r - 5, '#50a854'); ell(tx - r + 3, ty - r + 2, tx - 1, ty - 2, '#7ec86e'); };
  for (const [tx, ty] of [[10, 30], [34, 22], [62, 34], [138, 34], [166, 22], [190, 30], [12, 52], [188, 52], [10, 284], [32, 300], [60, 290], [140, 290], [168, 300], [190, 284], [44, 320], [80, 316], [120, 316], [156, 320]]) tree(tx, ty);
  for (const [fx2, fy2] of [[70, 140], [124, 140], [70, 180], [124, 180], [30, 120], [164, 120]]) { rect(fx2, fy2, fx2 + 6, fy2 + 4, '#60462c'); for (let q = 0; q < 5; q++) { const a = fx2 + 1 + (R() * 5 | 0), b = fy2 + 1 + (R() * 3 | 0); rect(a, b, a, b, ['#ffa0be', '#ffd65c', '#ffffff'][R() * 3 | 0]); } }
  return c;
}

/* boss dungeon: dark stone hall with four rune circles */
function buildDungeonMap() {
  const W = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = rng('dungeon'), img = x.createImageData(W, H), d = img.data;
  const G = [[58, 52, 74], [52, 46, 66], [66, 60, 84]];
  for (let i = 0; i < W * H; i++) { const r = R(), col = r < 0.08 ? G[2] : r < 0.36 ? G[1] : G[0]; const px = i % W, py = (i / W) | 0; const line = px % 10 === 0 || py % 10 === 0; d.set([col[0] - (line ? 14 : 0), col[1] - (line ? 14 : 0), col[2] - (line ? 12 : 0), 255], i * 4); }
  x.putImageData(img, 0, 0);
  const rect = (x0, y0, w, h, col) => { x.fillStyle = col; x.fillRect(x0, y0, w, h); };
  const ring = (cx, cy, r, col, th = 1) => { x.fillStyle = col; for (let yy = -r - th; yy <= r + th; yy++) for (let xx = -r - th; xx <= r + th; xx++) { const dd = Math.hypot(xx, yy); if (dd >= r - th && dd <= r + th) x.fillRect(cx + xx, cy + yy, 1, 1); } };
  // carpet up the middle
  rect(90, 0, 20, H, '#3a1c2c'); rect(92, 0, 16, H, '#7a2a3c'); for (let yy = 0; yy < H; yy += 6) rect(99, yy, 2, 3, '#c8a040');
  const SPOTS = [[50, 110, '#8ee07a'], [150, 110, '#bff0ff'], [50, 250, '#ff9a6a'], [150, 250, '#bcd6f0']];
  for (const [cx, cy, col] of SPOTS) {
    ring(cx, cy, 26, '#1a1626', 2); ring(cx, cy, 24, col, 1); ring(cx, cy, 16, col, 0);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; rect(Math.round(cx + Math.cos(a) * 20) - 1, Math.round(cy + Math.sin(a) * 20) - 1, 3, 3, col); }
  }
  // pillars with torches
  for (const [px, py] of [[14, 40], [186, 40], [14, 180], [186, 180], [14, 320], [186, 320]]) {
    rect(px - 6, py - 4, 12, 24, OUT); rect(px - 5, py - 3, 10, 22, '#6a6478'); rect(px - 5, py - 3, 10, 3, '#8a849a');
    rect(px - 1, py - 9, 3, 5, '#3c3448'); rect(px - 1, py - 13, 3, 4, '#ff9a3c'); rect(px, py - 14, 1, 2, '#ffe680');
  }
  for (let i = 0; i < 140; i++) rect(R() * W | 0, R() * H | 0, 1, 1, ['#2a2438', '#4a4060', '#6a3c4a'][R() * 3 | 0]);
  return c;
}

// plaza layout (600 x 990 world px = 200 x 330 map px x3)
const PLAZA = {
  w: 600, h: 990,
  spawn: [300, 570],
  portals: [
    { x: 300, y: 228, zone: 'spire' },
    { x: 300, y: 744, zone: 'forest' },
    { x: 72, y: 486, zone: 'canyon' },
    { x: 528, y: 486, zone: 'snow' },
    { x: 120, y: 270, zone: 'dungeon' },
  ],
  /* where you land when you come back from each zone */
  back: { spire: [300, 296], forest: [300, 684], canyon: [136, 486], snow: [464, 486], dungeon: [160, 330] },
  forge: { x: 120, y: 636, door: [120, 668] },
  storage: { x: 480, y: 636, door: [480, 668] },
  blockers: [
    { c: [300, 486, 50] },
    { r: [76, 586, 88, 74] }, { r: [436, 586, 88, 74] },
  ],
};
