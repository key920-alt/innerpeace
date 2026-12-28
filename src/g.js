'use strict';
/* add-ons loaded after the main game (f.js appends this file on DOMContentLoaded) */

/* ---------- levels (12/10): Lv80+ x1.03/lv, Lv90~99 back to that speed, Lv100+ = Lv99 x2 then x1.1/lv (was x10), max level 120 ---------- */
const MAX_LV = 160;   /* 12/28: 만렙 160 (121~130: Lv119 필요량 x1.5, 131~140: x2, 141~150·151~160: config.json xp) */
{
  const baseNeed = F.needExp;
  const n80 = L => Math.round(baseNeed(L) * 1.03 ** (L - 79));
  const N99 = n80(99);
  const N119 = Math.round(N99 * 2 * 1.1 ** 19), xpk = L => { const c = window.CFG && CFG.xp || {}, g = (k, d) => (c[k] > 0 ? c[k] : d); return L >= 150 ? g('lv151_160', 2) : L >= 140 ? g('lv141_150', 2) : L >= 130 ? g('lv131_140', 2) : g('lv121_130', 1.5); };
  F.needExp = L => L >= MAX_LV ? Infinity : L >= 120 ? Math.round(N119 * xpk(L)) : L >= 100 ? Math.round(N99 * 2 * 1.1 ** (L - 100)) : L >= 80 ? n80(L) : baseNeed(L);
  const baseGain = gainExp;
  gainExp = v => { if (CH && CH.lv >= MAX_LV) { CH.exp = 0; return false; } const r = baseGain(v); if (CH.lv >= MAX_LV) CH.exp = 0; return r; };
  /* Lv90~99 used to need 2x then x1.2/lv: keep each character's progress bar where it was (no level compensation) */
  const oldNeed = L => Math.round(n80(L) * 2 * 1.2 ** (L - 90));
  const baseMake = makePlayer;
  makePlayer = () => {
    if (CH && !CH.xv2) { if (CH.lv >= 90 && CH.lv < 100 && CH.exp > 0) CH.exp = Math.floor(Math.min(1, CH.exp / oldNeed(CH.lv)) * F.needExp(CH.lv) * 0.999); CH.xv2 = 1; }
    /* Lv100+ used to need Lv99 x10: keep the progress bar where it was */
    if (CH && !CH.xv3) { if (CH.lv >= 100 && CH.lv < MAX_LV && CH.exp > 0) CH.exp = Math.floor(Math.min(1, CH.exp / Math.round(N99 * 10 * 1.1 ** (CH.lv - 100))) * F.needExp(CH.lv) * 0.999); CH.xv3 = 1; }
    baseMake();
  };
}

/* ---------- balance patch (12/8): damage taken by job, archer + fighter skills ---------- */
const JOB_GUARD = { sword: 0.3, fighter: 0.35, archer: 0.25, mage: 0 };
const JOB_POWER = { fighter: 1.45, archer: 1.15 };
const JOB_HP = { sword: 1.4, fighter: 1.3 };
const JOB_LS = { sword: 3, fighter: 5 };   /* % of damage dealt healed back */
const JOB_EVA = { archer: 10 };
{
  const baseCalc = calc;
  calc = c => {
    const r = baseCalc(c), k = JOB_POWER[c.job];
    if (k) { r.lo *= k; r.hi *= k; }
    if (JOB_HP[c.job]) r.hpMax = Math.round(r.hpMax * JOB_HP[c.job]);
    if (JOB_LS[c.job]) r.hpl += JOB_LS[c.job] * 4;   /* the game heals hpl/4 % of each hit */
    if (JOB_EVA[c.job]) r.eva = Math.min(40, r.eva + JOB_EVA[c.job]);
    return r;
  };
}
SKILLS.archer[1].mult = 1.3;
SKILLS.fighter[0].mult = 0.8;
SKILLS.fighter[1].mult = 2.2;
SKILLS.mage[0].mult = 2.6;
SKILLS.mage[1].mult = 0.7;
SKILLS.archer[2].dash = 0;   /* 바람 걸음: no backward hop (it could land the archer in a portal) */

/* ---------- 근접 도약 공격 (12/10): sword + fighter leap onto a target 50~150 away, once every 2s ---------- */
const LEAP = { min: 50, max: 150, cd: 2, time: 0.12 };
const LEAP_COL = { sword: ['rgba(230,240,255,', '#e6f0ff'], fighter: ['rgba(255,150,60,', '#ff9a3c'] };
{
  const leapTarget = () => {
    if (S.wt.kind !== 'melee' || P.dead || P.dash || !W || W.isPlaza || (P.leapCd || 0) > 0 || P.atkT > 0) return null;
    const want = autoMode || input.attackHeld || input.attackTap > 0;
    if (!want) return null;
    const t = autoMode && P.target && !P.target.dead ? P.target : nearestMob(P.x, P.y, LEAP.max);
    if (!t || t.dead) return null;
    const d = Math.hypot(t.x - P.x, t.y - P.y);
    return d > Math.max(LEAP.min, JOBS[CH.job].range + 8) && d <= LEAP.max ? t : null;
  };
  const basePlayer0 = updatePlayer;
  updatePlayer = dt => {
    if (P.leapCd > 0) P.leapCd -= dt;
    const t = leapTarget();
    if (t) {
      const a = Math.atan2(t.y - P.y, t.x - P.x), stop = JOBS[CH.job].range * 0.6, d = Math.hypot(t.x - P.x, t.y - P.y) - stop;
      P.leap = { t, x0: P.x, y0: P.y, born: NOW, ghostT: 0, ghosts: [] };
      P.dash = { vx: Math.cos(a) * d / LEAP.time, vy: Math.sin(a) * d / LEAP.time, t: LEAP.time };
      P.face = Math.cos(a) >= 0 ? 1 : -1; P.leapCd = LEAP.cd; P.target = t; P.portalLock = Math.max(P.portalLock || 0, 0.5);
      addFx('poof', P.x, P.y - 4, {});
      try { sfx('ui'); } catch (e) {}
    }
    basePlayer0(dt);
    const L = P.leap;
    if (!L) return;
    if (P.dash) { L.ghostT -= dt; if (L.ghostT <= 0) { L.ghostT = LEAP.time / 4; L.ghosts.push({ x: P.x, y: P.y, face: P.face, born: NOW }); } return; }
    if (!L.done) {
      L.done = true; L.x1 = P.x; L.y1 = P.y; L.land = NOW;
      const m = L.t;
      if (m && !m.dead) {
        basicAttack(m); P.atkT = attackInterval();
        const a = Math.atan2(m.y - P.y, m.x - P.x), push = m.boss ? 1.5 : 10;
        m.kx += Math.cos(a) * push; m.ky += Math.sin(a) * push;
        addFx('ring', P.x + Math.cos(a) * 16, P.y - 10, { r: 34, col: LEAP_COL[CH.job] ? LEAP_COL[CH.job][1] : '#fff', thick: true });
        if (CH.job === 'fighter') addFx('poof', m.x, m.y - 2, {});
        shake(3, 0.08);
      }
    }
    if (NOW - L.land > 0.3) P.leap = null;
  };
  /* afterimages + speed lines, drawn under the player */
  const baseDrawP = drawPlayer;
  drawPlayer = T => {
    const L = P.leap;
    if (L) {
      const col = (LEAP_COL[CH.job] || LEAP_COL.sword)[0], sp = charSprite(CH.job, CH.hair, CH.cloth);
      const x1 = L.done ? L.x1 : P.x, y1 = L.done ? L.y1 : P.y, fade = L.done ? Math.max(0, 1 - (NOW - L.land) / 0.25) : 1;
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 7;
        ctx.strokeStyle = col + (0.55 * fade) + ')'; ctx.lineWidth = i === 1 ? 4 : 2;
        ctx.beginPath(); ctx.moveTo(L.x0, L.y0 - 20 + off); ctx.lineTo(x1, y1 - 20 + off); ctx.stroke();
      }
      L.ghosts.forEach((g, i) => {
        const age = NOW - g.born, al = Math.max(0, 0.5 - age / 0.5) * (0.4 + 0.15 * i);
        if (al > 0.02) drawSprite(sp, g.x, g.y, 3, g.face < 0, false, al);
      });
    }
    baseDrawP(T);
  };
}

/* ---------- new zone: 공허의 균열 (Lv80~99) ---------- */
SPR.skel = [
  '...OOOOO....',
  '..OWWWWWO...',
  '..OWEWEWO...',
  '..OWWWWWO.O.',
  '...OWOWO.OSO',
  '..OOOOOOOOSO',
  '.OAOWWWOAOSO',
  '.OAOWOWOAOSO',
  '..OOWWWOO.O.',
  '...OAOAO....',
  '...OWOWO....',
  '...OO.OO....',
];
Object.assign(MOBPAL, {
  slimeV: { L: '#f0d8ff', H: '#9a5ce0', D: '#5e2c9c', E: '#ffe0ff', M: '#2c1048' },
  slimeVm: { L: '#f0d8ff', H: '#b07ef0', D: '#6e3cac', E: '#ffe0ff', M: '#2c1048' },
  batV: { W: '#c8b8ff', B: '#4a3878', E: '#7effe0' },
  golemV: { R: '#3c2c5a', L: '#c87eff', E: '#ff5ad0' },
  skel: { W: '#e8e2d0', E: '#ff4a6a', A: '#4a4060', S: '#b4bece' },
  lord: { W: '#4a2c6e', G: '#b48cff', H: '#2a1838', S: '#cfc6e6', E: '#ff4a6a', D: '#8a5cd6' },
});
Object.assign(MOB_SHAPE, { slimeV: 'slime', slimeVm: 'slime', batV: 'bat', golemV: 'golem', skel: 'skel', lord: 'queen' });
Object.assign(MOBS, {
  slimeV: { name: '공허 슬라임', sprite: 'slimeV', speed: 40 },
  slimeVm: { name: '꼬마 공허 슬라임', sprite: 'slimeVm', speed: 60 },
  batV: { name: '망령 박쥐', sprite: 'batV', speed: 66, fly: true },
  golemV: { name: '심연 골렘', sprite: 'golemV', speed: 24 },
  skel: { name: '해골 기사', sprite: 'skel', speed: 34 },
});
BOSSES.lord = { name: '공허의 군주', sprite: 'lord', speed: 42 };
ACCS.lord = { name: '공허의 반지', slot: 'ring', main: ['crit', 4, 8], color: '#c89aff' };
ACC_KEYS.push('lord');

const VOID_ZONE = { id: 'void', name: '공허의 균열', emoji: '🌌', dir: '북동', color: '#c89aff',
  areas: [
    { id: 'v1', name: '그림자 습지', lv: [80, 89], tiers: [8, 8], mobs: ['slimeV', 'batV'] },
    { id: 'v2', name: '공허의 왕좌', lv: [90, 99], tiers: [8, 8], mobs: ['batV', 'golemV', 'skel'], boss: 'lord' },
  ] };
ZONES.push(VOID_ZONE);
VOID_ZONE.areas.forEach((a, i) => { a.zone = VOID_ZONE; a.idx = i; AREAS[a.id] = a; });
PLAZA.portals.push({ x: 480, y: 270, zone: 'void' });
PLAZA.back.void = [440, 330];

/* ---------- more Lv90~99 hunting grounds: 화산 심장부, 가라앉은 신전 ---------- */
Object.assign(SPR, {
  lizard: [
    '............',
    '.OOO........',
    'OLELO..OOO..',
    'OLLLLOOLLLO.',
    '.OLLLLLLLLLO',
    '..OLOO.OLO.O',
    '..OO...OO...',
  ],
  jelly: [
    '..OOOOOO..',
    '.OJJJJJJO.',
    'OJLJJJJLJO',
    'OJJEJJEJJO',
    'OJJJJJJJJO',
    '.OOOOOOOO.',
    '.OJ.OJ.OJ.',
    '.J..J..J..',
    '..J..J..J.',
    '.J..J..J..',
  ],
  kraken: [
    '....OOOOOO....',
    '...OKKKKKKO...',
    '..OKKKKKKKKO..',
    '..OKEKKKKEKO..',
    '..OKKKKKKKKO..',
    '...OKKKKKKO...',
    '..OKOKOOKOKO..',
    '.OKO.OKKO.OKO.',
    'OKO..OKKO..OKO',
    'OKO.OKO.OKO.OK',
    '.O..OKO.OKO..O',
    '.....O...O....',
  ],
});
Object.assign(MOBPAL, {
  magma: { R: '#5a2a1a', L: '#ff8a2a', E: '#ffe04a' },
  fspirit: { W: '#ffd04a', B: '#ff5a1a', E: '#ffffff' },
  lizard: { L: '#e0542a', E: '#ffe04a' },
  deepSlime: { L: '#d8fbff', H: '#3aa8c8', D: '#1a6a8a', E: '#0b1220', M: '#0a3048' },
  deepSlimeM: { L: '#d8fbff', H: '#5ac0d8', D: '#2a7a9a', E: '#0b1220', M: '#0a3048' },
  jelly: { J: '#c88aff', L: '#ffffff', E: '#2a1048' },
  merm: { W: '#7ec8d8', E: '#ffe04a', A: '#2a6a8a', S: '#e0c060' },
  yeomje: { G: '#8a2a10', H: '#ffc04a', E: '#ffffff', T: '#ffe04a', W: '#e0542a', B: '#ff8a4a' },
  kraken: { K: '#8a3a6a', E: '#ffe04a' },
});
Object.assign(MOB_SHAPE, { magma: 'golem', fspirit: 'bat', lizard: 'lizard', deepSlime: 'slime', deepSlimeM: 'slime', jelly: 'jelly', merm: 'skel', yeomje: 'dragon', kraken: 'kraken' });
Object.assign(MOBS, {
  magma: { name: '마그마 골렘', sprite: 'magma', speed: 24 },
  fspirit: { name: '화염 정령', sprite: 'fspirit', speed: 50, fly: true },
  lizard: { name: '용암 도마뱀', sprite: 'lizard', speed: 74 },
  deepSlime: { name: '심해 슬라임', sprite: 'deepSlime', speed: 40 },
  deepSlimeM: { name: '꼬마 심해 슬라임', sprite: 'deepSlimeM', speed: 60 },
  jelly: { name: '해파리', sprite: 'jelly', speed: 36, fly: true },
  merm: { name: '인어 전사', sprite: 'merm', speed: 36 },
});
BOSSES.yeomje = { name: '염제', sprite: 'yeomje', speed: 38 };
BOSSES.kraken = { name: '크라켄', sprite: 'kraken', speed: 30 };
ACCS.yeomje = { name: '염제의 목걸이', slot: 'neck', main: ['aspd', 4, 8], color: '#ff8a4a' };
ACC_KEYS.push('yeomje');

/* each new ground is its own little zone (one area) but shows up under 공허의 균열 */
const subZone = () => ({ id: 'void', name: '공허의 균열', emoji: '🌌', dir: '북동', color: '#c89aff', areas: [] });
const FIRE_ZONE = subZone(), SEA_ZONE = subZone();
const v3 = { id: 'v3', name: '화산 심장부', lv: [90, 99], tiers: [8, 8], mobs: ['magma', 'fspirit', 'lizard'], boss: 'yeomje', theme: 'fire', mat: 'core' };
const v4 = { id: 'v4', name: '가라앉은 신전', lv: [90, 99], tiers: [8, 8], mobs: ['deepSlime', 'jelly', 'merm'], boss: 'kraken', theme: 'sea', mat: 'pearl' };
AREAS.v2.mat = 'shard';
[[v3, FIRE_ZONE], [v4, SEA_ZONE]].forEach(([a, z]) => { a.zone = z; a.idx = 0; z.areas = [a, a]; AREAS[a.id] = a; VOID_ZONE.areas.push(a); });
const VOIDISH = new Set([VOID_ZONE, FIRE_ZONE, SEA_ZONE]);
const isVoid = () => !!(W && W.area && VOIDISH.has(W.area.zone));
const MATS = { shard: '공허의 파편', core: '화염 핵', pearl: '심해의 진주' };
const mats = () => { if (!CH.mats || typeof CH.mats !== 'object') CH.mats = {}; return CH.mats; };
const addMat = (k, n) => { const m = mats(); m[k] = (m[k] | 0) + n; log(`🧪 ${MATS[k]} ${n > 1 ? n + '개를' : '을'} 얻었어요!`, 'gold'); };

/* ---------- 무한의 탑 (zone object, one private area per player) ---------- */
const TOWER_ZONE = { id: 'tower', name: '무한의 탑', emoji: '🗼', dir: '남동', color: '#ffd65c', areas: [] };
ZONES.push(TOWER_ZONE);
PLAZA.portals.push({ x: 510, y: 735, zone: 'tower' });
PLAZA.back.tower = [455, 700];
const myTowerId = () => 'tw_' + (MP.pid || 'solo');
const ensureTower = () => {
  const id = myTowerId();
  if (!AREAS[id]) { const a = { id, name: '1~100층', lv: [80, 179], tiers: [8, 8], mobs: ['batV'], theme: 'tower', zone: TOWER_ZONE, idx: 0 }; AREAS[id] = a; TOWER_ZONE.areas = [a, a]; }
  return id;
};
const inTower = () => !!(W && W.area && W.area.zone === TOWER_ZONE);
const twToast = t => { if (P) addText(P.x, P.y - 96, t, 'lvl'); };
{ const baseTop = SYNC.topUp; SYNC.topUp = function () { if (inTower() || inTrial()) return; return baseTop.call(this); }; }

/* ---------- maps ---------- */
const THEME_PAL = {
  void0: { g: ['#1a1e2c', '#22283a', '#2c3448'], edge: '#120c1c', path: ['#3c3050', '#463a5c'], pool: ['#120c1c', '#3a1c5a', '#6a3c9c', '#c89aff'], spike: ['#7a4cc8', '#c89aff', '#f0d8ff'], post: '#4a3c5a', dots: ['#c89aff', '#7effe0', '#5e2c9c'] },
  void1: { g: ['#1e1430', '#2a1c42', '#3a2858'], edge: '#120c1c', path: ['#3c3050', '#463a5c'], pool: ['#120c1c', '#3a1c5a', '#6a3c9c', '#c89aff'], spike: ['#7a4cc8', '#c89aff', '#f0d8ff'], post: '#4a3c5a', dots: ['#c89aff', '#7effe0', '#5e2c9c'], bones: true },
  fire: { g: ['#2a1410', '#3a1c14', '#4c2418'], edge: '#140806', path: ['#5a3020', '#643828'], pool: ['#3a0c04', '#8a2a10', '#ff6a2a', '#ffc04a'], spike: ['#2a1a1a', '#ff6a2a', '#ffe04a'], post: '#2a1a1a', dots: ['#ff8a2a', '#ffc04a', '#8a2a10'] },
  sea: { g: ['#0e2230', '#123040', '#1a4054'], edge: '#06121a', path: ['#2a4a5a', '#325666'], pool: ['#06121a', '#0a3a5a', '#2a7aa0', '#7ee0ff'], spike: ['#c84a6a', '#ff8aa0', '#ffd0dc'], post: '#8ab0b8', dots: ['#7ee0ff', '#ffffff', '#2a7aa0'] },
};
{
  const baseMap = buildAreaMap;
  buildAreaMap = area => {
    const tower = area.zone === TOWER_ZONE;
    if (!VOIDISH.has(area.zone) && !tower) return baseMap(area);
    const Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng(area.id.slice(0, 3) + 'void');
    const P = (col, px, py, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px | 0, py | 0, w, h); };
    if (tower) {
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) P((xx >> 3) + (yy >> 3) & 1 ? '#2a2e3a' : '#323848', xx, yy);
      for (let i = 0; i < 400; i++) P(R() < 0.5 ? '#3c4458' : '#22262f', R() * Wd, R() * H);
      for (let k = 0; k < 6; k++) { const yy = 40 + k * 62; [14, Wd - 22].forEach(px => { P(OUT, px - 1, yy - 1, 10, 24); P('#5d6d84', px, yy, 8, 22); P('#8a9ab0', px, yy, 2, 22); P('#ffd65c', px + 3, yy - 4, 2, 3); }); }
      return c;
    }
    const T = THEME_PAL[area.theme || ('void' + area.idx)];
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const r = R(); P(r < 0.08 ? T.g[2] : r < 0.36 ? T.g[1] : T.g[0], xx, yy); }
    let px = Wd / 2;
    for (let y = H; y >= 0; y--) {
      px += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); px = Math.max(Wd * 0.3, Math.min(Wd * 0.7, px));
      P(T.edge, px - 9, y, 18, 1); P((y >> 2) % 2 ? T.path[0] : T.path[1], px - 8, y, 16, 1);
    }
    const spots = [], free = (sx, sy, r) => Math.abs(sx - Wd / 2) > 18 + r && spots.every(s => Math.hypot(s[0] - sx, s[1] - sy) > s[2] + r + 2);
    const place = (r, fn, n) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const sx = 8 + R() * (Wd - 16), sy = 30 + R() * (H - 60); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0); k++; } } };
    const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(1 - (yy * yy) / (ry * ry))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    place(15, (cx, cy) => { oval(cx, cy, 15, 9, T.pool[0]); oval(cx, cy, 13, 7, T.pool[1]); oval(cx - 3, cy - 1, 6, 3, T.pool[2]); P(T.pool[3], cx + 3, cy + 2, 3, 1); }, area.theme ? 6 : area.idx ? 2 : 5);
    place(6, (cx, cy) => { P(OUT, cx - 3, cy - 9, 7, 12); P(T.spike[0], cx - 2, cy - 8, 5, 10); P(T.spike[1], cx - 1, cy - 7, 2, 7); P(T.spike[2], cx - 1, cy - 7, 1, 2); }, area.idx || area.theme ? 26 : 16);
    place(7, (cx, cy) => { P(OUT, cx - 2, cy - 10, 4, 14); P(T.post, cx - 1, cy - 9, 2, 12); P(T.post, cx - 5, cy - 7, 4, 1); P(T.post, cx + 1, cy - 5, 5, 1); P(T.post, cx - 5, cy - 8, 1, 2); P(T.post, cx + 5, cy - 6, 1, 2); }, area.theme ? 12 : area.idx ? 14 : 24);
    if (T.bones) place(4, (cx, cy) => { P('#d8d0bc', cx - 3, cy, 7, 1); P('#d8d0bc', cx - 4, cy - 1, 2, 3); P('#d8d0bc', cx + 3, cy - 1, 2, 3); }, 18);
    for (let i = 0; i < 160; i++) P(T.dots[R() * 3 | 0], R() * Wd, R() * H);
    return c;
  };
}

/* ---------- monsters ---------- */
const voidHp = lv => Math.round(F.mobHp(79) * (1 + 0.04 * (lv - 79)));
const voidAtk = lv => Math.round(F.mobAtk(79) * (1 + 0.03 * (lv - 79)));
const NEW_MOBS = ['slimeV', 'slimeVm', 'batV', 'golemV', 'skel', 'magma', 'fspirit', 'lizard', 'deepSlime', 'deepSlimeM', 'jelly', 'merm'];
const VOID_BOSSES = ['lord', 'yeomje', 'kraken'];
const SPLIT = { slimeV: 'slimeVm', deepSlime: 'deepSlimeM' };
const setupMob = m => {
  m.hp = m.max = voidHp(m.lv); m.atk = voidAtk(m.lv);
  if (m.key === 'golemV' || m.key === 'magma') { m.hp = m.max = Math.round(m.hp * 1.6); m.r = 18; m.slamT = 3 + Math.random() * 3; }
  if (m.key === 'slimeVm' || m.key === 'deepSlimeM') { m.hp = m.max = Math.round(m.hp * 0.35); m.exp = Math.round(m.exp * 0.3); m.scale = 2; m.r = 10; m.mini = true; }
  if (m.key === 'skel' || m.key === 'merm') m.dashT = 2 + Math.random() * 2;
  if (m.key === 'fspirit') m.fireT = 2 + Math.random() * 2;
};
const setupBoss = b => { b.slamEvery = 5; b.tpT = 6; b.rainT = 4; b.tentT = 5; };
{
  const baseBuild = buildMob;
  buildMob = (key, lv, x, y) => { const m = baseBuild(key, lv, x, y); if (NEW_MOBS.includes(key)) setupMob(m); return m; };
  const baseBoss = spawnBoss;
  spawnBoss = () => {
    baseBoss();
    const b = W.boss; if (!b || !VOID_BOSSES.includes(b.key)) return;
    b.hp = b.max = voidHp(b.lv) * 15; b.atk = voidAtk(b.lv) * 2; setupBoss(b);
  };
}
const tele = (m, x, y, r, dur, atk, col, word) => {
  const tl = { x, y, r, t: 0, dur, id: SYNC.newId(), atk };
  W.tele.push(tl); if (word) addText(m.x, m.y - m.spr.h * m.scale - 12, word, 'warn');
  const w = W;
  w.timers.push({ t: dur, fn: () => { const i = w.tele.indexOf(tl); if (i >= 0) w.tele.splice(i, 1); if (W !== w) return;
    addFx('ring', tl.x, tl.y, { r: tl.r, col, thick: true }); shake(4, 0.15); sfx('boom');
    if (!P.dead && Math.hypot(P.x - tl.x, P.y - tl.y) < tl.r) hurtPlayer(tl.atk, m); } });
};

/* split, dodge, slam, dash, fireballs, teleport, fire rain, tentacles, slow */
{
  const baseHit = hitMob;
  hitMob = (m, mult, o) => {
    if (m && !m.dead && m.key === 'batV' && Math.random() < 0.15) { addText(m.x, m.y - m.spr.h * m.scale - 4, '회피!', 'miss'); return; }
    /* tower bosses are private: never routed to the shared boss HP on the server */
    if (m && m.tw && m.boss && MP.on) { MP.on = false; try { return baseHit(m, mult, o); } finally { MP.on = true; } }
    return baseHit(m, mult, o);
  };
  const baseHurt = hurtPlayer;
  hurtPlayer = (dmg, src) => {
    if (P.dead) return;
    /* 바람 걸음 (궁수): while its buff is up, 30% extra dodge */
    if (CH.job === 'archer' && P.buffs.aspd && P.buffs.aspd.until > NOW && Math.random() < 0.3) { addText(P.x, P.y - 50, '회피', 'miss'); return; }
    dmg *= 1 - (JOB_GUARD[CH.job] || 0);
    baseHurt(dmg, src);
    if (src && src.key === 'jelly' && !P.dead) { if (!(P.slowU > NOW)) addText(P.x, P.y - 70, '둔화!', 'warn'); P.slowU = NOW + 2; }
  };
  const basePlayer = updatePlayer;
  updatePlayer = dt => {
    const x0 = P.x, y0 = P.y;
    if (P.dash) P.portalLock = Math.max(P.portalLock || 0, 0.5);   /* a skill dash never carries the player through a portal */
    basePlayer(dt);
    if (P.slowU > NOW && W && !W.isPlaza) { P.x = x0 + (P.x - x0) * 0.5; P.y = y0 + (P.y - y0) * 0.5; }
    /* after a portal fired, it stays quiet until the player has stepped off it (closing its menu while standing on it must not reopen it) */
    if (P.portalLock > 0 && W && W.portals.some(p => Math.hypot(p.x - P.x, p.y - P.y) < 40)) P.portalLock = Math.max(P.portalLock, 0.4);
  };
  const baseKill = killMob;
  killMob = m => {
    const tw = inTower();
    if (tw && m.boss) { const L = log; log = () => {}; try { baseKill(m); } finally { log = L; } log(`👑 ${m.name} 처치!`, 'gold'); }
    else baseKill(m);
    if (!isVoid() && !tw) return;
    /* minis and tower mobs do not respawn */
    if ((m.mini || tw) && !m.boss) { const tm = W.timers, rt = tm[tm.length - 2]; if (rt && rt.t > 5) { tm.splice(tm.length - 2, 1); W.pendingSpawn--; } }
    if (SPLIT[m.key] && !m.remote && !SYNC.following) {
      for (let k = 0; k < 2; k++) { const s = buildMob(SPLIT[m.key], m.lv, m.x + (k ? 18 : -18), m.y + 6); s.aggro = true; if (tw) { s.hp = s.max = Math.round(m.max * 0.35); s.atk = m.atk; s.tw = true; } W.mobs.push(s); }
      addFx('poof', m.x, m.y - 8, {});
    }
    if (m.remote || tw) return;
    const a = W.area, sea = a.theme === 'sea', fire = a.theme === 'fire';
    ECON.addGold((m.boss ? 5000 : m.lv * 3) * (sea ? 2 : 1));
    if (Math.random() < (m.boss ? 1 : fire ? 0.06 : 0.03)) {
      const w = Math.random() < 0.5; if (w) store.wstones = (store.wstones | 0) + 1; else store.stones = (store.stones | 0) + 1;
      log(`💎 ${w ? '무기' : '스킬'} 강화석을 주웠어요!`, 'gold');
    }
    if (a.mat && (m.boss || Math.random() < 0.02)) addMat(a.mat, m.boss ? 3 : 1);
    if ((m.key === 'lord' || m.key === 'yeomje') && Math.random() < 0.1) dropAcc(m.x - 30, m.y + 10, m.key);
  };
  const baseMobs = updateMobs;
  updateMobs = dt => {
    baseMobs(dt);
    const tw = inTower();
    if (!isVoid() && !tw) return;
    for (const m of W.mobs) {
      if (m.dead || m.remote || !m.aggro || m.stunU > NOW) continue;
      const d = Math.hypot(P.x - m.x, P.y - m.y);
      if (m.key === 'golemV' || m.key === 'magma') {
        m.slamT -= dt;
        if (m.slamT <= 0 && d < 140) { m.slamT = 6; tele(m, m.x, m.y, 70, 1, m.atk * 1.5, m.key === 'magma' ? '#ff6a2a' : '#c87eff', '내려찍기!'); }
      }
      if (m.key === 'fspirit') {
        m.fireT -= dt;
        if (m.fireT <= 0 && d < 320) { m.fireT = 4; tele(m, P.x, P.y, 38, 0.9, m.atk * 1.3, '#ff8a2a', '불덩이!'); }
      }
      if (m.key === 'skel' || m.key === 'merm') {
        if (m.dash > 0) { m.dash -= dt; m.x += m.dvx * dt; m.y += m.dvy * dt; m.x = clamp(m.x, 16, W.w - 16); m.y = clamp(m.y, 60, W.h - 20); continue; }
        m.dashT -= dt;
        if (m.dashT <= 0 && d > 90 && d < 280) {
          m.dashT = 4; m.dash = 0.35; m.dvx = (P.x - m.x) / d * 420; m.dvy = (P.y - m.y) / d * 420; m.face = m.dvx >= 0 ? 1 : -1;
          addText(m.x, m.y - m.spr.h * m.scale - 10, '돌진!', 'warn'); addFx('streak', m.x, m.y - 18, { x1: m.x + m.dvx * 0.35, y1: m.y - 18 + m.dvy * 0.35 });
        }
      }
      if (m.key === 'lord') {
        m.tpT -= dt;
        if (m.tpT <= 0) {
          m.tpT = 7; addFx('poof', m.x, m.y - 20, { big: true });
          const a = Math.random() * 6.28; m.x = clamp(P.x + Math.cos(a) * 110, 40, W.w - 40); m.y = clamp(P.y + Math.sin(a) * 80, 120, W.h - 80);
          addFx('ring', m.x, m.y, { r: 60, col: '#c89aff', thick: true }); addText(m.x, m.y - m.spr.h * m.scale - 18, '순간이동!', 'warn');
        }
      }
      if (m.key === 'yeomje') {
        m.rainT -= dt;
        if (m.rainT <= 0) { m.rainT = 6; for (let k = 0; k < 3; k++) tele(m, clamp(P.x + (k ? (Math.random() * 2 - 1) * 90 : 0), 20, W.w - 20), clamp(P.y + (k ? (Math.random() * 2 - 1) * 70 : 0), 80, W.h - 30), 50, 1.1, m.atk * 1.4, '#ff6a2a', k ? '' : '불비!'); }
      }
      if (m.key === 'kraken') {
        m.tentT -= dt;
        if (m.tentT <= 0) { m.tentT = 7; [[95, 0], [-95, 0], [0, 75], [0, -75]].forEach(([ox, oy], k) => tele(m, clamp(m.x + ox, 20, W.w - 20), clamp(m.y + oy, 80, W.h - 30), 55, 1.2, m.atk * 1.4, '#7ee0ff', k ? '' : '촉수!')); }
      }
    }
    if (tw) towerTick(dt);
  };
}

/* ---------- tower run ---------- */
const TW = { on: false, floor: 0, t: 0, wait: 0 };
const TOWER_POOL = ['slimeV', 'batV', 'golemV', 'skel', 'magma', 'fspirit', 'lizard', 'deepSlime', 'jelly', 'merm'];
const BOSS_FLOORS = { 10: ['queen'], 20: ['giant'], 30: ['phoenix'], 40: ['dragon'], 50: ['lord'], 60: ['yeomje'], 70: ['kraken'], 80: ['dragon', 'phoenix'], 90: ['kraken', 'lord'], 100: ['yeomje', 'lord'] };
const weekKey = () => Math.floor(((MP.on ? MP.now() : Date.now()) + 9 * 3600e3 - Date.UTC(2026, 0, 5)) / (7 * 864e5));
const towerWeek = () => {
  const k = weekKey();
  if (!CH.towerWk || CH.towerWk.k !== k) { if (CH.towerWk && CH.towerWk.f) CH.towerPrev = { k: CH.towerWk.k, f: CH.towerWk.f }; CH.towerWk = { k, f: 0 }; }
  return CH.towerWk;
};
/* tower records live inside each ranking row (rank/{key}/tw): the database only accepts the game's known paths */
const TWDB = { ok: false, tried: false };
const twRow = () => { const wk = towerWeek(), p = CH.towerPrev || {}; return { k: wk.k, f: wk.f, b: CH.towerMax | 0, pk: p.k | 0, pf: p.f | 0 }; };
{
  const baseRow = RANK.row.bind(RANK), baseReport = RANK.report.bind(RANK);
  RANK.row = c => { const r = baseRow(c); if (TWDB.ok && c === CH) r.tw = twRow(); return r; };
  RANK.report = force => { baseReport(force); if (!TWDB.ok && !TWDB.tried && CH) { TWDB.tried = true; towerReport(); } };
}
const twHud = document.createElement('div');
twHud.id = 'tw-hud';
twHud.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(116px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,18,27,.88);border:2px solid #ffd65c;font-size:13px;font-weight:900;color:#ffd65c;white-space:nowrap;pointer-events:none;display:none;z-index:4';
document.querySelector('#s-game').appendChild(twHud);
const twQuit = document.createElement('button');
twQuit.id = 'tw-quit'; twQuit.textContent = '🚪 나가기';
twQuit.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(200px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,18,27,.88);border:2px solid #93a3b8;font-size:12px;font-weight:900;color:#e3eaf5;display:none;z-index:4;font-family:inherit';
document.querySelector('#s-game').appendChild(twQuit);
let quitArmT = 0;
twQuit.addEventListener('pointerdown', e => e.stopPropagation());
twQuit.addEventListener('click', e => {
  e.stopPropagation();
  if (!TW.on) return;
  if (NOW > quitArmT) { quitArmT = NOW + 3; twQuit.textContent = '한 번 더 누르면 나가요'; twQuit.style.borderColor = '#ff6a6a'; return; }
  towerFail('포기');
});
const showTowerUi = on => { twHud.style.display = on ? 'block' : 'none'; twQuit.style.display = on ? 'block' : 'none'; if (!on) { quitArmT = 0; twQuit.textContent = '🚪 나가기'; twQuit.style.borderColor = '#93a3b8'; } };
function towerSpawn() {
  const f = TW.floor, k = 1 + 0.06 * (f - 1), cx = W.w / 2;
  W.mobs = []; W.tele = []; P.x = W.w / 2; P.y = W.h / 2 + 120;
  if (BOSS_FLOORS[f]) {
    BOSS_FLOORS[f].forEach((key, i, all) => {
      const def = BOSSES[key], hp = Math.round(voidHp(80) * 12 * k), x = all.length > 1 ? cx + (i ? 110 : -110) : cx;
      const b = { id: SYNC.newId(), key, name: def.name, spr: mobSprite(def.sprite), x, y: P.y - 260, lv: 79 + f, hp, max: hp, atk: Math.round(voidAtk(80) * 1.8 * k), exp: F.mobExp(80) * 10,
        speed: def.speed, fly: def.fly, scale: 5, r: 30, atkT: 1.5, hitT: 0, stunU: 0, aggro: true, wanderT: 1, tx: x, ty: P.y - 260, kx: 0, ky: 0, face: 1, ph: 0, boss: true, slamT: 5, tw: true };
      setupBoss(b); W.mobs.push(b); addFx('ring', b.x, b.y, { r: 80, col: '#ffd65c', thick: true });
    });
    W.boss = W.mobs[0];
  } else {
    const n = 6 + Math.min(6, f / 10 | 0);
    for (let i = 0; i < n; i++) {
      const key = TOWER_POOL[Math.floor(Math.random() * TOWER_POOL.length)];
      const a = Math.random() * 6.28, d = 150 + Math.random() * 200, m = buildMob(key, 80, clamp(P.x + Math.cos(a) * d, 40, W.w - 40), clamp(P.y + Math.sin(a) * d, 100, W.h - 60));
      m.hp = m.max = Math.round(m.max * k); m.atk = Math.round(m.atk * k); m.exp = Math.round(F.mobExp(80) * 0.5); m.aggro = true; m.tw = true;
      W.mobs.push(m);
    }
    W.boss = null;
  }
  TW.t = 60;
  twToast(`🗼 ${f}층${BOSS_FLOORS[f] ? ' · 보스층!' : ''}`);
}
function towerClear() {
  const f = TW.floor;
  if (f > (CH.towerMax | 0)) {
    CH.towerMax = f;
    const gold = 100 * f; ECON.addGold(gold);
    let extra = '';
    if (f % 5 === 0) { store.wstones = (store.wstones | 0) + 1; extra += ' · 무기 강화석 1'; }
    if (f % 10 === 0) { store.petStones = (store.petStones | 0) + 2; store.stones = (store.stones | 0) + 1; extra += ' · 펫 옵션석 2 · 스킬 강화석 1'; }
    if (f === 50 || f === 100) { CH.titles = Array.isArray(CH.titles) ? CH.titles : []; const t = f === 50 ? '탑의 정복자' : '무한의 지배자'; if (!CH.titles.includes(t)) CH.titles.push(t); extra += ` · 칭호 "${t}"`; }
    if (f === 100) { const m = mats(); ['shard', 'core', 'pearl'].forEach(k => { m[k] = (m[k] | 0) + 5; }); extra += ' · 신화 재료 각 5개'; }
    log(`🗼 ${f}층 첫 클리어 보상: 💰${ECON.fmt(gold)}${extra}`, 'gold');
  }
  const wk = towerWeek();
  if (f > wk.f) wk.f = f;
  towerReport();
  saveStore(); sfx('level');
  if (f >= 100) { TW.on = false; twToast('🏆 무한의 탑 100층 정복!'); W.timers.push({ t: 3, fn: () => enterArea('plaza', PLAZA.back.tower) }); return; }
  twToast(`✨ ${f}층 클리어!`); TW.wait = 2;
}
function towerFail(why) {
  TW.on = false; showTowerUi(false);
  twToast(`🗼 ${why} · ${TW.floor}층에서 멈췄어요`); log(`🗼 무한의 탑 ${TW.floor}층 도전 종료 (${why}) · 이번 주 최고 ${towerWeek().f}층`, 'cyan');
  const w = W; w.timers.push({ t: 2, fn: () => { if (W === w) enterArea('plaza', PLAZA.back.tower); } });
}
function towerTick(dt) {
  if (!TW.on) return;
  if (P.dead) { towerFail('쓰러짐'); return; }
  W.mobs.forEach(m => { if (!m.dead) m.aggro = true; });
  if (!W.boss || W.boss.dead) W.boss = W.mobs.find(m => m.boss && !m.dead) || null;
  if (TW.wait > 0) { TW.wait -= dt; if (TW.wait <= 0) { TW.floor++; towerSpawn(); } }
  else {
    TW.t -= dt;
    const left = W.mobs.filter(m => !m.dead).length;
    if (!left) towerClear();
    else if (TW.t <= 0) { towerFail('시간 초과'); return; }
  }
  const left = W.mobs.filter(m => !m.dead).length, s = Math.max(0, Math.ceil(TW.t));
  twHud.textContent = TW.wait > 0 ? `🗼 ${TW.floor}층 클리어! 다음 층 준비 중…` : `🗼 ${TW.floor}층 · 남은 몬스터 ${left} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  twHud.style.borderColor = TW.t < 10 && TW.wait <= 0 ? '#ff6a6a' : '#ffd65c';
  if (quitArmT && NOW > quitArmT) { quitArmT = 0; twQuit.textContent = '🚪 나가기'; twQuit.style.borderColor = '#93a3b8'; }
}
function towerReport() {
  if (!MP.on || !MP.db || !CH) return;
  const key = RANK.keyOf(store.chars.indexOf(CH)); if (!key) return;
  try { ACCT.withTimeout(MP.db.ref('rank/' + key + '/tw').set(twRow()), 9000).then(() => { TWDB.ok = true; }).catch(() => {}); } catch (e) {}
}
/* floor reached by a ranking row in week k (this week's record or the one kept from the week before) */
const rowFloor = (r, k) => !r.tw ? 0 : r.tw.k === k ? r.tw.f | 0 : r.tw.pk === k ? r.tw.pf | 0 : 0;
function startTower(from) {
  const id = ensureTower();
  document.querySelector('#sheet').classList.remove('on');
  enterArea(id);
  TW.on = true; TW.floor = from; TW.wait = 0; showTowerUi(true);
  towerSpawn();
  log(`🗼 무한의 탑 ${from}층부터 도전! 층마다 60초 안에 모두 처치하세요`, 'cyan');
}

/* entering / leaving areas */
{
  const baseEnter = enterArea;
  enterArea = (id, at) => {
    if (/^tw_/.test(id) && !AREAS[id]) id = 'plaza';
    baseEnter(id, at);
    const a = W.area;
    if (a && (a.zone === FIRE_ZONE || a.zone === SEA_ZONE)) W.portals = W.portals.filter(p => p.kind !== 'area');
    if (a && a.zone === TOWER_ZONE) W.portals = [];
    if (a && a.zone === TOWER_ZONE) { W.mobs = []; W.boss = null; W.timers = []; }
    else { TW.on = false; showTowerUi(false); }
  };
}

/* ---------- sheets: tower menu, world map section, materials in the bag ---------- */
/* 스탯 초기화권 (shop): gives back every point this character has spent */
const RESET_PRICE = 10000;
const spentPts = () => CH ? Object.values(CH.alloc || {}).reduce((a, v) => a + (v | 0), 0) : 0;
const STAT_TIP = { archer: '민첩 위주', sword: '힘 위주 + 민첩 조금', fighter: '민첩 114 이상, 나머지 힘·민첩', mage: '지능 위주' };
function resetCardHtml() {
  const n = spentPts(), poor = ECON.gold() < RESET_PRICE;
  return `<div class="card" id="reset-card" style="gap:8px;border-color:#7ee0ff">
<div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#10283a;font-size:26px">🔄</div>
<div style="flex:1"><b style="font-size:16px">스탯 초기화권</b><div class="small">${escH(CH.name)}가 찍은 스탯 포인트 ${n}개를 모두 돌려받아요</div><div style="font-size:13px">가격 <b style="color:#ffd65c">💰 ${ECON.fmt(RESET_PRICE)}</b>${poor ? ' <span style="color:#ff9a9a">· 골드 부족</span>' : ''}</div></div></div>
<div class="small">💡 ${JOBS[CH.job].name} 추천: ${STAT_TIP[CH.job] || ''} · 자주 죽으면 체력 20~40</div>
<button class="btn pri" id="b-reset" style="min-height:44px" ${poor || !n ? 'disabled' : ''}>${n ? '🔄 스탯 초기화하기' : '찍은 스탯이 없어요'}</button></div>`;
}
function bindReset() {
  const b = document.querySelector('#b-reset'); if (!b) return;
  b.onclick = () => {
    const n = spentPts();
    if (!n || ECON.gold() < RESET_PRICE) return;
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = `한 번 더 누르면 포인트 ${n}개를 되돌려요`; return; }
    ECON.addGold(-RESET_PRICE);
    for (const k in CH.alloc) CH.alloc[k] = 0;
    CH.pts = (CH.pts | 0) + n;
    refreshStats(); saveStore(); refreshHudStatic();
    try { sfx('level'); } catch (e) {}
    log(`🔄 스탯을 초기화했어요 · 포인트 ${n}개를 다시 찍을 수 있어요 (스탯 화면)`, 'cyan');
    if (window.toast) window.toast(`🔄 스탯 포인트 ${n}개를 돌려받았어요`);
    const card = document.querySelector('#reset-card');
    if (card) { card.outerHTML = resetCardHtml(); bindReset(); }
    const g = shBody.querySelector('.plate b'); if (g) g.textContent = `💰 ${ECON.fmt(ECON.gold())}`;
  };
}
const shBody = document.querySelector('#sh-body'), shTitle = document.querySelector('#sh-title');
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WEEK_PRIZE = [[50000, 3, 3], [30000, 2, 2], [20000, 1, 1]];
function claimWeekly() {
  if (!MP.on || !MP.db || !CH) return;
  const prev = weekKey() - 1, key = RANK.keyOf(store.chars.indexOf(CH));
  if (!key || (CH.towerPaid | 0) >= prev) return;
  RANK.load().then(all => {
    if (!all || (CH.towerPaid | 0) >= prev) return;
    const rows = all.filter(r => r && r.n && rowFloor(r, prev) > 0).sort((a, b) => rowFloor(b, prev) - rowFloor(a, prev));
    CH.towerPaid = prev;
    const i = rows.slice(0, 3).map(r => r.key).indexOf(key);
    if (i >= 0) {
      const [g, ws, ss] = WEEK_PRIZE[i];
      ECON.addGold(g); store.wstones = (store.wstones | 0) + ws; store.stones = (store.stones | 0) + ss;
      log(`🏆 지난주 무한의 탑 ${i + 1}위 보상! 💰${ECON.fmt(g)} · 무기 강화석 ${ws} · 스킬 강화석 ${ss}`, 'gold');
    }
    saveStore();
  }).catch(() => {});
}
function openTower() {
  if (!CH) return;
  const wk = towerWeek(), best = CH.towerMax | 0, cp = Math.floor(wk.f / 10) * 10 + 1;
  shTitle.textContent = '🗼 무한의 탑'; document.querySelector('#sh-extra').innerHTML = '';
  shBody.innerHTML = `<div class="card" style="gap:8px;border-color:#ffd65c">
<div class="row" style="justify-content:space-between"><span>이번 주 최고</span><b style="color:#ffd65c;font-size:18px">${wk.f}층</b></div>
<div class="row" style="justify-content:space-between"><span>첫 클리어 기록 (평생)</span><b>${best}층 / 100층</b></div>
${Array.isArray(CH.titles) && CH.titles.length ? `<div class="small">칭호: ${CH.titles.map(escH).join(', ')}</div>` : ''}
<button class="btn gold" id="tw-1" style="min-height:52px;font-size:16px">🗼 1층부터 도전</button>
${cp > 1 ? `<button class="btn pri" id="tw-cp" style="min-height:46px">${cp}층부터 도전 (이번 주 체크포인트)</button>` : ''}
</div>
<p class="small">혼자서만 들어가요. 층마다 60초 안에 몬스터를 모두 잡으면 다음 층으로 올라가요. 10층마다 보스층이에요. 실패해도 벌칙은 없어요. 층을 처음 깨면 골드, 5층마다 무기 강화석, 10층마다 펫 옵션석과 스킬 강화석을 받아요(평생 한 번). 50층·100층은 칭호, 100층은 신화 재료도 줘요. 주간 랭킹은 매주 월요일에 초기화되고, 지난주 1~3위는 다음에 탑 메뉴를 열 때 보상을 받아요.</p>
<div class="row" style="justify-content:space-between;margin:10px 0 6px;gap:6px"><b>🏆 랭킹</b><span class="small" id="tw-n" style="flex:1"></span><button class="btn" id="tw-tab-w" style="min-height:32px;padding:0 10px">이번 주</button><button class="btn" id="tw-tab-a" style="min-height:32px;padding:0 10px">역대 최고</button></div>
<div id="tw-rank"><div class="plate small" style="padding:12px;text-align:center">불러오는 중…</div></div>`;
  document.querySelector('#sheet').classList.add('on');
  input.attackHeld = false; input.jx = input.jy = 0;
  document.querySelector('#tw-1').onclick = () => { try { sfx('ui'); } catch (e) {} startTower(1); };
  const c2 = document.querySelector('#tw-cp'); if (c2) c2.onclick = () => { try { sfx('ui'); } catch (e) {} startTower(cp); };
  const box = document.querySelector('#tw-rank');
  claimWeekly();
  if (!MP.on || !MP.db) { box.innerHTML = '<div class="plate small" style="padding:12px">서버에 연결되지 않아 랭킹을 볼 수 없어요.</div>'; return; }
  const mine = RANK.keyOf(store.chars.indexOf(CH)), wkNow = weekKey();
  let all = null, tab = 'w';
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  const draw = () => {
    if (shTitle.textContent !== '🗼 무한의 탑' || !all) return;
    document.querySelector('#tw-tab-w').className = 'btn' + (tab === 'w' ? ' gold' : '');
    document.querySelector('#tw-tab-a').className = 'btn' + (tab === 'a' ? ' gold' : '');
    const val = r => tab === 'w' ? rowFloor(r, wkNow) : (r.tw && r.tw.b) | 0;
    const rows = all.filter(r => r && r.n && val(r) > 0).sort((a, b) => val(b) - val(a) || (b.lv | 0) - (a.lv | 0));
    document.querySelector('#tw-n').textContent = rows.length + '명';
    box.innerHTML = rows.length ? rows.slice(0, 20).map((r, i) => `<div class="row" style="padding:7px 10px;margin-bottom:5px;background:${r.key === mine ? '#13263a' : 'var(--ink2)'};border:2px solid ${r.key === mine ? 'var(--ice)' : i < 3 ? '#ffd65c66' : 'var(--iron)'}">
<b style="width:30px;text-align:center">${medal(i)}</b><div style="flex:1;min-width:0"><b>${escH(r.n)}</b> <span class="small">${JOBS[r.j] ? JOBS[r.j].name : ''} · Lv ${r.lv | 0}</span></div><b style="color:#ffd65c">${val(r)}층</b></div>`).join('')
      : `<div class="plate small" style="padding:12px">${tab === 'w' ? '이번 주엔 아직 기록이 없어요. 첫 기록의 주인공이 되어 보세요!' : '아직 기록이 없어요.'}</div>`;
  };
  document.querySelector('#tw-tab-w').onclick = () => { tab = 'w'; draw(); };
  document.querySelector('#tw-tab-a').onclick = () => { tab = 'a'; draw(); };
  towerReport();
  RANK.load().then(v => { if (!v) throw 0; all = v; draw(); })
    .catch(() => { if (shTitle.textContent === '🗼 무한의 탑') box.innerHTML = '<div class="plate small" style="padding:12px">랭킹을 불러오지 못했어요.</div>'; });
}
{
  const baseChooser = window.openPortalChooser;
  window.openPortalChooser = z => z === 'tower' ? openTower() : baseChooser(z);
  /* back arrow on the tower sheet closes it (capture: runs before the bag/shop back handler) */
  document.querySelector('#sheet').addEventListener('click', e => {
    if (!e.target.closest('#sh-back') || shTitle.textContent !== '🗼 무한의 탑') return;
    e.stopPropagation(); document.querySelector('#sheet').classList.remove('on'); try { refreshHudStatic(); } catch (err) {}
  }, true);
  const areaHtml = a => {
    const here = W && W.id === a.id, t = bossNext[a.id];
    const boss = !a.boss ? '' : t && t > NOW ? `<span style="color:#93a3b8">👑 ${Math.floor((t - NOW) / 60)}:${String(Math.ceil(t - NOW) % 60).padStart(2, '0')} 뒤</span>` : `<span style="color:var(--gold)">👑 ${BOSSES[a.boss].name} 출현 중</span>`;
    const perk = a.theme === 'fire' ? '강화석 2배' : a.theme === 'sea' ? '골드 2배' : '8차 · 강화석';
    return `<button class="area" data-vgo="${a.id}" style="${here ? 'border-color:var(--ice)' : ''}"><b style="font-size:14px">${escH(a.name)}${here ? ' · 여기' : ''}</b>
<span class="small">Lv ${a.lv[0]}~${a.lv[1]} · ${perk}</span><span style="font-size:11px">${boss}</span></button>`;
  };
  const inject = () => {
    const t = shTitle.textContent;
    if (t === '월드맵' && !shBody.querySelector('#void-zone')) {
      const z = VOID_ZONE, list = shBody.querySelector('.zone') && shBody.querySelector('.zone').parentElement;
      if (!list) return;
      list.insertAdjacentHTML('afterbegin', `<div class="zone" id="void-zone" style="border-color:${z.color}88;background:linear-gradient(#1e1430,#111824)"><b style="color:${z.color}">${z.emoji} ${z.name} <span class="small">· 광장 ${z.dir}쪽 · 최고 Lv ${MAX_LV}</span></b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${z.areas.map(areaHtml).join('')}</div></div>
<div class="zone" id="tower-zone" style="border-color:#ffd65c88;background:linear-gradient(#2a2210,#111824)"><b style="color:#ffd65c">🗼 무한의 탑 <span class="small">· 광장 남동쪽 · 100층 · 주간 랭킹</span></b><button class="area" id="tw-open"><b style="font-size:14px">탑에 도전하기</b><span class="small">이번 주 최고 ${CH ? towerWeek().f : 0}층 · 첫 클리어 ${CH ? CH.towerMax | 0 : 0}층</span></button></div>`);
      shBody.querySelectorAll('[data-vgo]').forEach(b => b.onclick = () => {
        try { sfx('ui'); } catch (e) {}
        document.querySelector('#sheet').classList.remove('on'); refreshHudStatic();
        if (!W || W.id !== b.dataset.vgo) enterArea(b.dataset.vgo);
      });
      shBody.querySelector('#tw-open').onclick = () => { try { sfx('ui'); } catch (e) {} if (W && W.isPlaza) openTower(); else { document.querySelector('#sheet').classList.remove('on'); enterArea('plaza', PLAZA.back.tower); twToast('🗼 광장 남동쪽 탑 입구로 왔어요'); } };
    }
    if (t === '가방' && CH && !shBody.querySelector('#mats-box')) {
      const m = mats();
      shBody.insertAdjacentHTML('beforeend', `<div class="plate" id="mats-box" style="padding:10px;margin-top:10px"><b style="font-size:13px;color:#ffd65c">🧪 신화 재료</b>
<div class="row" style="justify-content:space-between;font-size:13px;margin-top:4px"><span>🌌 ${MATS.shard} <b>${m.shard | 0}</b></span><span>🌋 ${MATS.core} <b>${m.core | 0}</b></span><span>🌊 ${MATS.pearl} <b>${m.pearl | 0}</b></span></div>
<div class="small">공허의 왕좌·화산 심장부·가라앉은 신전에서 얻어요. 신화 무기 제작에 쓸 예정이에요.</div></div>`);
    }
    if (t === '스탯' && CH && !shBody.querySelector('#guard-line')) {
      const g = JOB_GUARD[CH.job] || 0;
      shBody.insertAdjacentHTML('beforeend', `<div class="plate small" id="guard-line" style="padding:8px 10px;margin-top:8px">🛡️ 직업 특성 · ${g ? `받는 피해 <b style="color:#9fe8a8">-${Math.round(g * 100)}%</b>` : '마나 보호막으로 버텨요'}${JOB_POWER[CH.job] ? ` · 공격력 +${Math.round((JOB_POWER[CH.job] - 1) * 100)}%` : ''}${JOB_HP[CH.job] ? ` · 최대 HP +${Math.round((JOB_HP[CH.job] - 1) * 100)}%` : ''}${JOB_LS[CH.job] ? ` · 흡혈 ${JOB_LS[CH.job]}%` : ''}${JOB_EVA[CH.job] ? ` · 회피 +${JOB_EVA[CH.job]}%` : ''}${CH.job === 'archer' ? ' · 바람 걸음 중 회피 +30%' : ''}</div>`);
    }
    if (t === '💰 상점' && CH && !shBody.querySelector('#reset-card')) {
      const anchor = shBody.querySelector('#b-rename');
      if (anchor) { anchor.closest('.card').insertAdjacentHTML('afterend', resetCardHtml()); bindReset(); }
    }
  };
  new MutationObserver(inject).observe(shBody, { childList: true });
}

/* gate frames for the plaza portals added here (the plaza picture only has the original ones) */
{
  const GATE = { void: ['#5a3c7a', '#4a4458', '#6a6478', '#9a6ae0'], tower: ['#8a6a2a', '#7a6a4a', '#c8a85a', '#ffd65c'] };
  const baseDraw = drawPortal;
  drawPortal = (p, T) => {
    const g = W && W.isPlaza && p.kind === 'zone' && GATE[p.zone];
    if (g) {
      const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(p.x + x, p.y + y, w, h); };
      f(g[0], -30, 22, 60, 12);
      f(OUT, -29, -32, 58, 56); f(g[1], -26, -29, 52, 50); f(g[2], -26, -29, 52, 7);
      f(OUT, -16, -17, 32, 41); f(g[3], -13, -14, 26, 38);
      if (p.zone === 'tower') { f(OUT, -6, -50, 12, 20); f('#c8a85a', -4, -48, 8, 18); f('#ffd65c', -1, -56, 2, 6); }
    }
    baseDraw(p, T);
  };
}

/* ====================================================================================
   12/10 대형 업데이트: 최고 Lv120 · 2차 전직 · 시련의 던전 2층 · 하늘섬
   ==================================================================================== */
const tagN = (v, o) => Object.assign(new Number(v), o);
const sheetOn = () => document.querySelector('#sheet').classList.contains('on');
const nearMobs = (x, y, r) => W.mobs.filter(m => !m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r);
let BASIC = false;
let FIGHTER_TUGI_DEF = 0.55;
let HSHIELD = { sword: 3, fighter: 3, archer: 3 };   /* 검사·격투가·궁수: 3rd-skill shield (x max HP), lasts until the skill is ready again */
let ASPD_CAP = 70;   /* gear + stat attack speed cap (%); buffs go above it */
let MANA_SHIELD = 0.9;   /* share of each hit the 마나 보호막 takes from MP */
let SKILL_K = { fighter: 1.1, archer: 0.9 };   /* skill damage per job (basic attacks excluded) */
/* sheets from here (the game's own openSheet/closeSheet live inside its UI block) */
let mySheet = null;
const openSheetG = (title, html, back) => {
  document.querySelector('#sh-title').textContent = title; document.querySelector('#sh-body').innerHTML = html; document.querySelector('#sh-extra').innerHTML = '';
  document.querySelector('#sheet').classList.add('on'); document.querySelector('#sh-body').scrollTop = 0;
  input.attackHeld = false; input.jx = input.jy = 0; mySheet = { title, back: back || null };
};
const closeSheetG = () => { document.querySelector('#sheet').classList.remove('on'); try { refreshHudStatic(); } catch (e) {} };
document.querySelector('#sheet').addEventListener('click', e => {
  if (!e.target.closest('#sh-back') || !mySheet || document.querySelector('#sh-title').textContent !== mySheet.title) return;
  e.stopPropagation(); const b = mySheet.back; if (b) b(); else closeSheetG();
}, true);   /* true while a 전직 character's basic attack lands (for the +10%) */
/* field-boss HP as players meet it in multiplayer (Lv101 void boss = 822k), scaled by level */
const fieldBossHp = lv => Math.round(F.mobHp(101) * 15 * voidHp(lv) / voidHp(101));

/* ---------- 2차 전직: the eight branches ---------- */
const BRANCH = {
  blade:  { job: 'sword', name: '검성', col: '#e6f0ff', intro: '검이 닿지 않는 곳까지 벤다', rec: '혼자 빠르게 사냥',
    passive: '검기: 기본 공격이 검기로 날아가요 (사거리 50→120, 뒤 1마리 관통 70%)',
    skill: { name: '천검난무', icon: '⚔️', cd: 12, desc: '앞쪽 넓은 부채꼴을 3번 연속 베어요 (1.6배 ×3)' } },
  holy:   { job: 'sword', name: '성기사', col: '#ffd65c', intro: '빛의 이름으로, 모여드는 적을 막아선다', rec: '몹을 모아 잡기, 파티 지키기',
    passive: '신성한 의지: 주변 몹 1마리당 받는 피해 -5% (최대 -40%), 맞으면 10% 확률로 주변 반격',
    skill: { name: '성역', icon: '✨', cd: 14, desc: '주변을 빛으로 2번 내려쳐요 (2.0배 ×2), 8초간 받는 피해 -20%' } },
  fist:   { job: 'fighter', name: '권성', col: '#ff9a3c', intro: '쓰러뜨린 순간, 이미 다음 적 앞에', rec: '쉴 틈 없는 속도감',
    passive: '순보: 처치하면 200 안의 다음 몹 옆으로 순간 이동, 2초간 공격력 +20%',
    skill: { name: '백열권', icon: '👊', cd: 10, desc: '10연타 (0.45배씩) + 마지막 폭발 (2.0배, 범위)' } },
  rage:   { job: 'fighter', name: '투귀', col: '#ff5a4a', intro: '맞을수록 강해지는 싸움꾼', rec: '적 한가운데서 싸우기',
    passive: '충격파: 기본 공격마다 주변 50에 45% 피해 (흡혈 적용)',
    skill: { name: '분노 폭발', icon: '💢', cd: 12, desc: '주변 범위 일격 4.0배, HP가 낮을수록 강해져 30% 이하면 7.0배' } },
  hawk:   { job: 'archer', name: '신궁', col: '#7ee0ff', intro: '멀수록 정확하고, 정확할수록 치명적이다', rec: '멀리서 한 방씩 확실하게',
    passive: '매의 눈: 멀리 있는 적일수록 피해 증가 (거리 50 이하 0% ~ 175에서 +25%)',
    skill: { name: '저격', icon: '🎯', cd: 14, desc: '사거리 350 일직선 관통 일격 (4.0배)' } },
  ranger: { job: 'archer', name: '레인저', col: '#8ee07a', intro: '다가오기 전에 끝낸다', rec: '여러 마리를 묶어두고 안전하게',
    passive: '둔화 화살: 기본 공격에 맞은 적이 1.5초간 40% 느려져요',
    skill: { name: '폭풍 화살', icon: '🌪️', cd: 14, desc: '부채꼴로 관통 화살 5발 (1.1배씩)' } },
  dark:   { job: 'mage', name: '흑마법사', col: '#b48cff', intro: '금지된 힘으로 모든 것을 삼킨다', rec: '큰 범위를 한 번에 쓸어버리기',
    passive: '어둠의 계약: 스킬 피해 +10%',
    skill: { name: '메테오', icon: '☄️', cd: 20, mp: 40, desc: '1초 집중(이동 불가) 후 넓은 범위에 운석 (7.5배)' } },
  spirit: { job: 'mage', name: '정령술사', col: '#5ee0c8', intro: '혼자가 아닌 마법사', rec: '안정적으로 오래 사냥',
    passive: '정령 교감: MP 회복 +30%',
    skill: { name: '정령 소환', icon: '🧚', cd: 30, mp: 30, desc: '10초간 정령이 함께 싸워요 (초당 0.8배, 주변 적 40% 느려짐)' } },
};
const BR_OF = { sword: ['blade', 'holy'], fighter: ['fist', 'rage'], archer: ['hawk', 'ranger'], mage: ['dark', 'spirit'] };
const myBr = () => (CH && CH.cls && BRANCH[CH.cls] && BRANCH[CH.cls].job === CH.job) ? BRANCH[CH.cls] : null;
const myCls = () => myBr() ? CH.cls : '';
const CHANGE_PRICE = 50000;
const applyCls = () => { JOBS.sword.range = myCls() === 'blade' ? 120 : 50; };
{ const baseMake2 = makePlayer; makePlayer = () => { baseMake2(); applyCls(); if (P) P.cd4 = 0; }; }

/* ---------- 시련 state (used by the damage hooks below) ---------- */
const TR = { on: false, t: 0, sealU: 0 };
const TRIAL_ZONE = { id: 'trial', name: '전직의 시련', emoji: '⚔️', dir: '남', color: '#ffd65c', areas: [] };
const inTrial = () => !!(W && W.area && W.area.zone === TRIAL_ZONE);
const sealed = () => TR.sealU > NOW && inTrial();

/* ---------- damage hooks: basic +10%, passives, monster guards ---------- */
const mobGuard = m => {
  let k = 1;
  const dx = P.x - m.x, dy = P.y - m.y, dl = Math.hypot(dx, dy) || 1;
  const front = (sx, sy) => (dx * sx + dy * sy) / dl > 0.5;
  const blocked = (kk, word) => { if (!(m.blkT > NOW)) { m.blkT = NOW + 0.6; addText(m.x, m.y - m.spr.h * m.scale - 4, word, 'miss'); } return kk; };
  if (m.key === 'knight' && m.sx != null && front(m.sx, m.sy)) k *= blocked(0.5, '방패!');
  if (m.instr === 'sword' && m.guardU > NOW && front(m.gx, m.gy)) k *= blocked(0.1, '막음!');
  if (m.instr === 'fighter' && W.mobs.some(x => x.minion && !x.dead)) k *= 0.5;
  if (m.instr === 'mage' && TR.sealU > NOW) k *= 1.3;
  return k;
};
{
  const baseBasic = basicAttack;
  basicAttack = t => {
    const c = myCls();
    if (!c) return baseBasic(t);
    if (c === 'blade') {
      P.face = t.x >= P.x ? 1 : -1;
      SYNC.ev(['a', 'melee', Math.round(P.x), Math.round(P.y), Math.round(t.x), Math.round(t.y)]);
      const a = Math.atan2(t.y - P.y, t.x - P.x), ca = Math.cos(a), sa = Math.sin(a);
      addFx('streak', P.x + ca * 14, P.y - 20, { x1: t.x, y1: t.y - 20, dur: 0.2 });
      addFx('slash', t.x, t.y - 18, { a });
      BASIC = true; try { hitMob(t, 1); } finally { BASIC = false; }
      /* the sword wave carries on into one monster behind */
      let best = null, bd = 1e9;
      for (const m of W.mobs) {
        if (m.dead || m === t) continue;
        const along = (m.x - t.x) * ca + (m.y - t.y) * sa;
        if (along <= 0 || along > 90 || segDist(m.x, m.y, t.x, t.y, t.x + ca * 90, t.y + sa * 90) > m.r + 18) continue;
        if (along < bd) { bd = along; best = m; }
      }
      if (best) { addFx('slash', best.x, best.y - 18, { a }); BASIC = true; try { hitMob(best, 0.7); } finally { BASIC = false; } }
      sfx('slash'); return;
    }
    const n0 = W.projs.length, tx = t.x, ty = t.y;
    BASIC = true; try { baseBasic(t); } finally { BASIC = false; }
    for (let i = n0; i < W.projs.length; i++) { const p = W.projs[i]; if (!p.ghost && +p.mult === 1) p.mult = tagN(1.1, { slow: c === 'ranger' }); }
    if (c === 'rage') {
      addFx('ring', tx, ty - 6, { r: 50, col: '#ff6a4a' });
      for (const m of nearMobs(tx, ty, 50)) if (m !== t) hitMob(m, 0.45);
    }
  };
  const baseHit3 = hitMob;
  hitMob = (m, mult, o) => {
    if (!m || m.dead || !P) return baseHit3(m, mult, o);
    const c = myCls();
    let k = BASIC && c ? 1.1 : 1;
    if (P.buffs.pow && P.buffs.pow.until > NOW) k *= 1 + P.buffs.pow.val / 100;
    if (c === 'hawk') k *= 1 + 0.25 * clamp((Math.hypot(m.x - P.x, m.y - P.y) - 50) / 125, 0, 1);
    if (mult && mult.slow) m.slowU = NOW + 1.5;
    k *= mobGuard(m);
    return baseHit3(m, (+mult) * k, o);
  };
  const baseHurt3 = hurtPlayer;
  hurtPlayer = (dmg, src) => {
    if (!P || P.dead) return;
    const c = myCls();
    if (P.buffs.wind && P.buffs.wind.until > NOW && Math.random() < 0.3) { addText(P.x, P.y - 50, '회피', 'miss'); return; }
    if (c === 'holy') {
      const n = W.mobs.filter(m => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 120).length;
      dmg *= 1 - Math.min(0.4, 0.05 * n);
      if (Math.random() < 0.1) { addFx('ring', P.x, P.y - 6, { r: 80, col: '#ffd65c', thick: true }); for (const m of nearMobs(P.x, P.y, 80)) hitMob(m, 1); }
    }
    if (P.buffs.sanct && P.buffs.sanct.until > NOW) dmg *= 0.8;
    /* 격투가 투기 개방: like 철벽, it also hardens the body while it lasts */
    if (CH.job === 'fighter' && P.buffs.aspd && P.buffs.aspd.until > NOW) dmg *= 1 - FIGHTER_TUGI_DEF;
    const hs = P.hshield;
    if (hs && hs.until > NOW && hs.left > 0) {
      const g = 1 - (JOB_GUARD[CH.job] || 0), post = dmg * g, ab = Math.min(post, hs.left);
      hs.left -= ab; dmg = (post - ab) / g;
      addFx('shieldhit', P.x, P.y - 24);
      if (dmg < 0.5) { addText(P.x, P.y - 50, '보호막', 'miss'); return; }
    }
    /* 마나 보호막: absorbs MANA_SHIELD of each hit, 1 MP per 1 HP; the rest hits HP */
    const ms = P.buffs.shield;
    if (ms && ms.until > NOW) {
      if (!sealed() && P.mp > 0) { const ab = Math.min(dmg * MANA_SHIELD, P.mp); P.mp -= ab; dmg -= ab; if (ab > 0) addFx('shieldhit', P.x, P.y - 24); }
      delete P.buffs.shield; try { baseHurt3(dmg, src); } finally { P.buffs.shield = ms; } return;
    }
    baseHurt3(dmg, src);
  };
  /* 1~3 skills: seal, 흑마법사 +10%, 궁수 바람 걸음 + 공격력 +20% */
  const baseUse = useSkill;
  useSkill = i => {
    if (i === 3) return useSkill4();
    if (sealed()) { toast('🔒 마법이 봉인됐어요! 기본 공격으로 싸우세요'); return; }
    const c = myCls(), cd0 = P.cds[i], sk = SKILLS[CH.job][i];
    let r;
    if (c === 'dark' && sk && sk.mult) { const m0 = sk.mult; sk.mult = m0 * 1.1; try { r = baseUse(i); } finally { sk.mult = m0; } }
    else r = baseUse(i);
    /* 검사·격투가·궁수: the 3rd skill also raises a shield worth 30% of max HP for 6s */
    if (CH.job !== 'mage' && i === 2 && P.cds[i] > cd0) { P.hshield = { left: Math.round(S.hpMax * (HSHIELD[CH.job] || 0)), until: NOW + Math.max(6, P.cds[i] + 1) }; addFx('shieldhit', P.x, P.y - 24); }
    if (CH.job === 'archer' && c && i === 2 && P.cds[i] > cd0 && P.buffs.aspd) {
      P.buffs.pow = { val: 20, until: P.buffs.aspd.until };   /* 전직 궁수: 바람 걸음 keeps its attack speed and adds 공격력 +20% */
    }
    return r;
  };
  /* 권성 순보 + 1초 쿨 */
  const baseKill2 = killMob;
  killMob = m => {
    baseKill2(m);
    if (myCls() !== 'fist' || m.remote || P.dead || !W || W.isPlaza || (P.sunboT || 0) > NOW) return;
    let best = null, bd = 200;
    for (const o of W.mobs) { if (o.dead || o === m) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; best = o; } }
    if (!best) return;
    P.sunboT = NOW + 1;
    const a = Math.atan2(P.y - best.y, P.x - best.x), x0 = P.x, y0 = P.y;
    P.x = clamp(best.x + Math.cos(a) * 30, 16, W.w - 16); P.y = clamp(best.y + Math.sin(a) * 22, 40, W.h - 12);
    P.portalLock = Math.max(P.portalLock || 0, 0.6); P.target = best; P.face = best.x >= P.x ? 1 : -1;
    addFx('streak', x0, y0 - 20, { x1: P.x, y1: P.y - 20 }); addFx('poof', x0, y0 - 4, {});
    P.buffs.pow = { val: 20, until: NOW + 2 };
    addText(P.x, P.y - 66, '순보!', 'sk');
  };
}

/* ---------- 4th skill ---------- */
function useSkill4() {
  const br = myBr();
  if (!br || !P || P.dead || !W || W.isPlaza) return;
  if (sealed()) { toast('🔒 마법이 봉인됐어요!'); return; }
  if (P.cd4 > 0) return;
  const sk = br.skill, c = CH.cls;
  if (sk.mp && P.mp < sk.mp) { toast('MP가 부족해요'); return; }
  const reach = c === 'hawk' ? 360 : c === 'fist' ? 200 : 260;
  const t = (P.target && !P.target.dead && distTo(P.target) < reach) ? P.target : nearestMob(P.x, P.y, reach);
  if (['fist', 'hawk'].includes(c) && !t) { toast('가까운 몬스터가 없어요'); return; }
  const sm = skillMult(), w = W;
  if (t) P.face = t.x >= P.x ? 1 : -1;
  const dir = t ? Math.atan2(t.y - P.y, t.x - P.x) : (P.face > 0 ? 0 : Math.PI);
  switch (c) {
    case 'blade':
      for (let k = 0; k < 3; k++) w.timers.push({ t: k * 0.15, fn: () => {
        if (W !== w || P.dead) return;
        addFx('slash', P.x + Math.cos(dir) * 46, P.y - 18 + Math.sin(dir) * 30, { a: dir + (k - 1) * 0.35, big: true, dur: 0.25 });
        for (const m of nearMobs(P.x, P.y, 110)) { const da = Math.abs(((Math.atan2(m.y - P.y, m.x - P.x) - dir + 9.42) % 6.283) - 3.14); if (da <= 1.05) hitMob(m, 1.6 * sm, { sound: 'slash' }); }
        shake(4, 0.1); sfx('slash');
      } });
      break;
    case 'holy':
      P.buffs.sanct = { until: NOW + 8 };
      addFx('aura', P.x, P.y, { col: '#ffd65c', dur: 8 });
      for (let k = 0; k < 2; k++) w.timers.push({ t: k * 0.4, fn: () => {
        if (W !== w || P.dead) return;
        addFx('ring', P.x, P.y - 6, { r: 100, col: '#ffd65c', thick: true }); addFx('boom', P.x, P.y - 4, { r: 70 });
        for (const m of nearMobs(P.x, P.y, 100)) hitMob(m, 2.0 * sm);
        shake(5, 0.15); sfx('boom');
      } });
      break;
    case 'fist': {
      if (distTo(t) > 60) { const a = Math.atan2(P.y - t.y, P.x - t.x), x0 = P.x, y0 = P.y; P.x = clamp(t.x + Math.cos(a) * 30, 16, W.w - 16); P.y = clamp(t.y + Math.sin(a) * 22, 40, W.h - 12); P.portalLock = Math.max(P.portalLock || 0, 0.6); addFx('streak', x0, y0 - 20, { x1: P.x, y1: P.y - 20 }); }
      let lx = t.x, ly = t.y;
      for (let k = 0; k < 10; k++) w.timers.push({ t: k * 0.08, fn: () => { if (W !== w || t.dead) return; lx = t.x; ly = t.y; addFx('slash', t.x + (Math.random() * 20 - 10), t.y - 14 - Math.random() * 16, { a: Math.random() * 6, fist: true }); hitMob(t, 0.45 * sm); } });
      w.timers.push({ t: 0.88, fn: () => { if (W !== w) return; addFx('boom', lx, ly - 6, { r: 70 }); addFx('ring', lx, ly, { r: 70, col: '#ff9a3c', thick: true }); shake(7, 0.2); sfx('boom'); for (const m of nearMobs(lx, ly, 70)) hitMob(m, 2.0 * sm); } });
      break; }
    case 'rage': {
      const hpPct = P.hp / S.hpMax, mult = 4 + 3 * clamp((1 - hpPct) / 0.7, 0, 1);
      addFx('ring', P.x, P.y - 4, { r: 90, col: '#ff4a3a', thick: true }); addFx('boom', P.x, P.y - 6, { r: 90 });
      for (const m of nearMobs(P.x, P.y, 90)) hitMob(m, mult * sm);
      shake(8, 0.25); sfx('boom'); if (mult > 4.5) addText(P.x, P.y - 86, '분노 MAX!', 'warn');
      break; }
    case 'hawk': {
      const L = 350, sp = 1100;
      W.projs.push({ kind: 'pierce', x: P.x, y: P.y - 22, a: dir, sp, mult: 4.0 * sm, life: L / sp, hit: new Set() });
      addFx('streak', P.x, P.y - 22, { x1: P.x + Math.cos(dir) * L, y1: P.y - 22 + Math.sin(dir) * L, dur: 0.35 });
      shake(3, 0.1); sfx('crit');
      break; }
    case 'ranger':
      for (let k = -2; k <= 2; k++) W.projs.push({ kind: 'pierce', x: P.x, y: P.y - 22, a: dir + k * 0.26, sp: 620, mult: 1.1 * sm, life: 0.45, hit: new Set() });
      sfx('bow');
      break;
    case 'dark': {
      const tx = t ? t.x : clamp(P.x + P.face * 120, 20, W.w - 20), ty = t ? t.y : P.y;
      P.castU = NOW + 1;
      addFx('circle', tx, ty, { r: 130, dur: 1.1, col: '#b48cff' });
      addText(P.x, P.y - 86, '집중…', 'sk');
      METEORS.push({ x: tx, y: ty, born: NOW, w });
      w.timers.push({ t: 1, fn: () => { if (W !== w) return; addFx('boom', tx, ty, { r: 130 }); addFx('ring', tx, ty, { r: 130, col: '#b48cff', thick: true }); shake(10, 0.35); hitstop(0.06); sfx('boom'); for (const m of nearMobs(tx, ty, 130)) hitMob(m, 7.5 * 1.1 * sm, { sound: 'zap' }); } });
      break; }
    case 'spirit':
      P.spirit = { x: P.x - P.face * 24, y: P.y - 30, until: NOW + 10, tickT: 0.5, w, mult: 0.8 * sm, born: NOW };
      addFx('ring', P.x, P.y, { r: 50, col: '#5ee0c8', thick: true });
      break;
  }
  if (sk.mp) P.mp -= sk.mp;
  P.cd4 = sk.cd;
  sfx('skill'); addText(P.x, P.y - 70, sk.name, 'sk');
  updateSk4();
}
const METEORS = [];
function spiritTick(dt) {
  const s = P.spirit; if (!s) return;
  if (s.until < NOW || !W || W.isPlaza || s.w !== W || P.dead) { P.spirit = null; return; }
  const tgt = nearestMob(P.x, P.y, 280), tx = tgt ? tgt.x : P.x - P.face * 26, ty = tgt ? tgt.y - 14 : P.y - 34;
  const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  if (d > 2) { const st = Math.min(d, 220 * dt); s.x += dx / d * st; s.y += dy / d * st; }
  for (const m of nearMobs(s.x, s.y + 14, 80)) m.slowU = Math.max(m.slowU || 0, NOW + 0.25);
  s.tickT -= dt;
  if (s.tickT <= 0) { s.tickT = 1; addFx('ring', s.x, s.y + 14, { r: 60, col: '#5ee0c8' }); for (const m of nearMobs(s.x, s.y + 14, 60)) hitMob(m, s.mult, { sound: 'zap' }); }
}
function autoSkill4(t) {
  const br = myBr(); if (!br || !t || t.dead || P.cd4 > 0 || sealed() || P.castU > NOW) return;
  const sk = br.skill; if (sk.mp && P.mp < sk.mp + 5) return;
  const d = distTo(t), c = CH.cls;
  const lim = { blade: 100, holy: 80, fist: 190, rage: 70, hawk: 330, ranger: 240, dark: 240, spirit: 260 }[c];
  if (d < lim) useSkill4();
}

/* the 4th skill button: gold ring, above the other three */
const sk4 = document.createElement('button');
sk4.id = 'skb4';
sk4.style.cssText = 'position:absolute;right:112px;bottom:calc(210px + env(safe-area-inset-bottom));width:54px;height:54px;border-radius:50%;background:#1c1a10;border:3px solid #ffd65c;box-shadow:0 0 10px #ffd65c88;padding:0;touch-action:none;display:none;font-size:24px;line-height:1;z-index:3;overflow:hidden';
sk4.innerHTML = '<span class="cd4" style="position:absolute;inset:0;border-radius:50%;pointer-events:none;-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))"></span><span class="ic" style="position:relative;pointer-events:none"></span>';
document.querySelector('#s-game').appendChild(sk4);
sk4.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audioInit(); } catch (err) {} useSkill4(); });
window.addEventListener('keydown', e => { if ((e.key === 'e' || e.key === 'E') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') && running) useSkill4(); });
function updateSk4() {
  const b = myBr(), on = !!(b && W && !W.isPlaza);
  sk4.style.display = on ? '' : 'none';
  if (!b) return;
  const ic = sk4.querySelector('.ic'); if (ic.textContent !== b.skill.icon) ic.textContent = b.skill.icon;
  sk4.setAttribute('aria-label', b.skill.name + ' (E)');
}
{
  const baseStatic = window.refreshHudStatic;
  window.refreshHudStatic = function () { baseStatic(); updateSk4(); };
  const baseArea = window.onAreaChanged;
  window.onAreaChanged = function () { baseArea(); updateSk4(); };
  const baseTick = window.hudTick;
  window.hudTick = function () {
    baseTick();
    const b = myBr();
    if (b && sk4.style.display !== 'none') {
      const cd = P.cd4 || 0, f = 1 - cd / b.skill.cd;
      sk4.querySelector('.cd4').style.background = cd > 0 ? `conic-gradient(#ffd65c ${Math.max(0, Math.min(1, f)) * 360}deg, rgba(5,8,13,.75) 0)` : 'none';
      sk4.style.opacity = cd > 0 || sealed() ? 0.6 : 1;
    }
    const sl = sealed();
    document.querySelectorAll('.skb').forEach(el => { el.style.filter = sl ? 'grayscale(1) brightness(.5)' : ''; });
    if (sl) sk4.style.filter = 'grayscale(1) brightness(.5)'; else sk4.style.filter = '';
  };
}

/* movement lock while casting, 4th cooldown, spirit, MP regen, slowed monsters */
{
  const basePl = updatePlayer;
  updatePlayer = dt => {
    /* the dungeon gate asks which floor */
    if (W && W.isPlaza && !P.dead && (P.portalLock || 0) <= 0) {
      const p = W.portals.find(q => q.kind === 'dungeon' && Math.hypot(q.x - P.x, q.y - P.y) < 24);
      if (p) { P.portalLock = 1.5; openDgChooser(); }
    }
    if (P.castU > NOW) { const x = P.x, y = P.y; basePl(dt); P.x = x; P.y = y; P.moving = false; return; }
    basePl(dt);
  };
  const baseUpd = update;
  update = dt => {
    baseUpd(dt);
    if (!P || !W) return;
    if (P.cd4 > 0) P.cd4 = Math.max(0, P.cd4 - dt);
    if (myCls() === 'spirit' && !P.dead) P.mp = Math.min(S.mpMax, P.mp + S.mpMax * (W.isPlaza ? 0.2 : 0.025) * 0.3 * dt);
    spiritTick(dt);
    teacherTick();
    trialTick(dt);
    eprojTick(dt);
    for (let i = METEORS.length - 1; i >= 0; i--) if (NOW - METEORS[i].born > 1.2) METEORS.splice(i, 1);
  };
  const baseAI = attackInterval;
  /* 공속: gear+stat attack speed caps at ASPD_CAP; buff attack speed always adds on top */
  attackInterval = () => {
    const buf = P.buffs.aspd && P.buffs.aspd.until > NOW ? P.buffs.aspd.val : 0;
    const a = Math.min(ASPD_CAP, S.aspdBase) + buf;
    return S.wt.interval / (1 + a / 100) * (P.gravU > NOW ? 1.3 : 1);
  };
  const baseBrain = autoBrain;
  autoBrain = () => { const r = baseBrain(); try { autoSkill4(r.t); } catch (e) {} return r; };
}

/* ---------- name tags + auras ---------- */
const drawAura = (x, y, col, T) => {
  ctx.save();
  ctx.globalAlpha = 0.28 + 0.14 * Math.sin(T * 3);
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, 24, 9, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.7; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 24 + 3 * Math.sin(T * 3), 9, 0, 0, 7); ctx.stroke();
  for (let i = 0; i < 4; i++) { const k = ((T * 0.8 + i * 0.25) % 1); ctx.globalAlpha = 0.8 * (1 - k); ctx.fillRect(x + Math.sin(T * 2 + i * 1.7) * 16 - 1, y - 4 - k * 44, 3, 3); }
  ctx.restore();
};
const muteText = (skip, fn) => { const o = outlineText; outlineText = function (t) { if (t === skip) return; return o.apply(this, arguments); }; try { fn(); } finally { outlineText = o; } };
const drawTag = (pre, rest, x, y, c1, c2) => {
  const font = 'bold 12px system-ui, sans-serif'; ctx.font = font;
  const w1 = ctx.measureText(pre + ' ').width, w2 = ctx.measureText(rest).width, x0 = x - (w1 + w2) / 2;
  outlineText(pre, x0 + ctx.measureText(pre).width / 2, y, font, c1);
  ctx.font = font; outlineText(rest, x0 + w1 + w2 / 2, y, font, c2);
};
{
  const baseDP2 = drawPlayer;
  drawPlayer = T => {
    const b = myBr();
    if (!b) return baseDP2(T);
    drawAura(P.x, P.y, b.col, T);
    muteText(CH.name, () => baseDP2(T));
    drawTag(`[${b.name}]`, CH.name, P.x, P.y - 50, b.col, '#bff0ff');
  };
  const baseDO = drawOther;
  drawOther = (o, T) => {
    const b = o.c && BRANCH[o.c] && BRANCH[o.c].job === o.job ? BRANCH[o.c] : null;
    if (!b) return baseDO(o, T);
    drawAura(o.rx, o.ry, b.col, T);
    const label = o.name + ' Lv' + o.lv;
    muteText(label, () => baseDO(o, T));
    drawTag(`[${b.name}]`, label, o.rx, o.ry - 50, b.col, '#ffffff');
  };
  /* presence: the branch rides in its own field (players/{pid}/c) */
  const baseWrite = MP.writeMe.bind(MP); let sentC;
  MP.writeMe = function (full) {
    baseWrite(full);
    if (!this.joined || !this.me || !P || !W) return;
    const c = myCls() || null;
    if (full || c !== sentC) { sentC = c; try { this.me.child('c').set(c); } catch (e) {} }
  };
  /* ranking rows carry the branch too, once the server has taken a write to rank/{key}/c */
  const CLSDB = { ok: false, tried: false };
  window.clsReport = () => {
    if (!MP.on || !MP.db || !CH) return;
    const key = RANK.keyOf(store.chars.indexOf(CH)); if (!key) return;
    try { ACCT.withTimeout(MP.db.ref('rank/' + key + '/c').set(myCls() || null), 9000).then(() => { CLSDB.ok = true; }).catch(() => {}); } catch (e) {}
  };
  const baseRow = RANK.row.bind(RANK), baseRep = RANK.report.bind(RANK);
  RANK.row = c => { const r = baseRow(c); if (CLSDB.ok && c === CH && myCls()) r.c = myCls(); return r; };
  RANK.report = force => { baseRep(force); if (!CLSDB.tried && CH && myCls()) { CLSDB.tried = true; clsReport(); } };
  const baseRR = RANK.render.bind(RANK);
  RANK.render = function () {
    baseRR();
    try {
      const list = this.sorted(), rows = [...document.querySelector('#sh-body').children].filter(e => e.classList.contains('row')).slice(1);
      list.forEach((r, i) => { const b = r.c && BRANCH[r.c] && BRANCH[r.c].job === r.j ? BRANCH[r.c] : null; if (!b || !rows[i]) return; const s = rows[i].querySelector('div.small'); if (s) { s.textContent = b.name; s.style.color = b.col; } });
    } catch (e) {}
  };
}

/* ---------- plaza: 전직의 뜰 (south, +240px) with the trainer ---------- */
PLAZA.h = 1410;
const TEACH = { x: 300, y: 1112, back: [300, 1056], latch: false };
{
  const fp = PLAZA.portals.find(p => p.zone === 'forest'); if (fp) { fp.x = 150; fp.y = 1152; }
  PLAZA.back.forest = [198, 1120];
  PLAZA.blockers.push({ c: [TEACH.x, TEACH.y - 4, 20] }, { c: [186, 1084, 12] }, { c: [414, 1084, 12] });
  const basePlaza = buildPlazaMap;
  buildPlazaMap = () => {
    const c0 = basePlaza(), Wd = 200, H = 470, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng('plaza-court');
    x.drawImage(c0, 0, 0);
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    const ell = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    const G = ['#70c458', '#64b850', '#82d264'];
    for (let yy = 264; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const r = R(); px(r < 0.08 ? G[2] : r < 0.35 ? G[1] : G[0], xx, yy); }
    /* the old south gate becomes plain road, and the road runs on south */
    for (let yy = 236; yy <= 262; yy++) for (let xx = 90; xx <= 110; xx++) px((xx + yy) % 9 ? '#e8dcbe' : '#ded0ae', xx, yy);
    for (let yy = 263; yy <= 292; yy++) { px('#968a70', 92, yy); px('#968a70', 108, yy); for (let xx = 93; xx <= 107; xx++) px((xx + yy) % 9 ? '#e8dcbe' : '#ded0ae', xx, yy); }
    /* courtyard */
    const x0 = 34, y0 = 292, x1 = 165, y1 = 400, k = 10;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const cut = Math.min(xx - x0, x1 - xx) + Math.min(yy - y0, y1 - yy) < k;
      if (cut) continue;
      const edge = xx === x0 || xx === x1 || yy === y0 || yy === y1 || Math.min(xx - x0, x1 - xx) + Math.min(yy - y0, y1 - yy) === k;
      px(edge ? '#5a566a' : (xx - x0) % 8 === 0 || (yy - y0) % 8 === 0 ? '#a49fb4' : R() < 0.05 ? '#c8c4d4' : '#b8b4c4', xx, yy);
    }
    for (let yy = y0; yy <= 292; yy++) for (let xx = 93; xx <= 107; xx++) px('#e8dcbe', xx, yy);
    /* red carpet to the dais */
    for (let yy = 293; yy <= 358; yy++) { px('#ffd65c', 94, yy); px('#ffd65c', 106, yy); for (let xx = 95; xx <= 105; xx++) px(yy % 6 ? '#a83a3a' : '#943030', xx, yy); }
    /* dais */
    px(OUT, 74, 354, 53, 36); px('#c8b47a', 75, 355, 51, 34); px('#e8dcae', 78, 358, 45, 26); px('#d8c890', 78, 380, 45, 4); px('#b8a46a', 75, 386, 51, 3);
    for (let xx = 80; xx <= 120; xx += 10) px('#f4ecc8', xx, 360, 4, 1);
    /* braziers */
    for (const bx of [62, 138]) { px(OUT, bx - 4, 356, 9, 12); px('#5a4a3a', bx - 3, 357, 7, 10); px(OUT, bx - 5, 352, 11, 5); px('#7a6a5a', bx - 4, 353, 9, 3); }
    /* pillars */
    for (const [cx, cy] of [[44, 302], [155, 302], [44, 340], [155, 340], [44, 378], [155, 378]]) { px(OUT, cx - 4, cy - 2, 9, 16); px('#e6e2f0', cx - 3, cy - 1, 7, 14); px('#c8c4d8', cx + 2, cy - 1, 2, 14); px('#f8f6ff', cx - 4, cy - 3, 9, 2); }
    /* new forest gate pad, south-west corner */
    px('#50a046', 40, 390, 21, 5);
    /* trees around */
    const tree = (tx, ty, r = 7) => { ell(tx + 1, ty + r, r, 3, '#3c7838'); px('#6e4c2c', tx - 1, ty + 2, 3, r); ell(tx, ty - 1, r + 1, r + 1, OUT); ell(tx, ty - 1, r, r - 1, '#3a8c46'); ell(tx - 1, ty - 2, r - 2, r - 3, '#50a854'); ell(tx - 3, ty - 4, 2, 2, '#7ec86e'); };
    for (const [tx, ty] of [[10, 280], [26, 296], [12, 318], [22, 346], [10, 372], [22, 398], [190, 280], [174, 296], [188, 318], [178, 346], [190, 372], [178, 398], [60, 278], [140, 278], [70, 412], [130, 412], [100, 416], [14, 426], [40, 440], [76, 436], [120, 440], [160, 432], [188, 444], [24, 462], [100, 458], [176, 466], [60, 466], [140, 464]]) tree(tx, ty);
    for (let i = 0; i < 40; i++) { const a = R() * Wd | 0, b = 266 + R() * 200 | 0; if (a > x0 - 2 && a < x1 + 2 && b > y0 - 2) continue; px(['#ffa0be', '#ffd65c', '#ffffff'][R() * 3 | 0], a, b); }
    return c;
  };
  if (plazaImg) { plazaImg = buildPlazaMap(); if (W && W.isPlaza) { W.img = plazaImg; W.h = PLAZA.h; } }
}
function teacherTick() {
  if (!W || !W.isPlaza || P.dead) { TEACH.latch = false; return; }
  const d = Math.hypot(P.x - TEACH.x, P.y - TEACH.y);
  if (d < 52 && !TEACH.latch && !sheetOn()) { TEACH.latch = true; try { sfx('ui'); } catch (e) {} openTrainer(); }
  else if (d > 84) TEACH.latch = false;
}
const TEACH_SPR = () => charSprite('mage', 0, 5);
function drawCourtyard(T) {
  /* brazier flames */
  for (const bx of [186, 414]) {
    for (let i = 0; i < 3; i++) {
      const fl = 6 + 4 * Math.sin(T * 9 + i * 2 + bx);
      ctx.fillStyle = ['#ff6a2a', '#ff9a3c', '#ffe680'][i];
      ctx.fillRect(bx - 7 + i * 3, 1056 - fl - i * 3, 14 - i * 5, fl + 6);
    }
  }
  /* the trainer */
  const sp = TEACH_SPR(), bob = Math.round(Math.sin(T * 2) * 1.2);
  ctx.fillStyle = 'rgba(255,214,92,.18)'; ctx.beginPath(); ctx.ellipse(TEACH.x, TEACH.y, 30, 11, 0, 0, 7); ctx.fill();
  drawShadow(TEACH.x, TEACH.y, 16);
  drawSprite(sp, TEACH.x, TEACH.y + bob, 4, false, false);
  outlineText('🎓 전직 교관', TEACH.x, TEACH.y - sp.h * 4 - 8, 'bold 13px system-ui, sans-serif', '#ffd65c');
  if (CH && P && Math.hypot(P.x - TEACH.x, P.y - TEACH.y) < 200) {
    const msg = CH.lv < 100 ? 'Lv100이 되면 다시 오게' : myBr() ? `${myBr().name}의 길은 어떤가?` : CH.trialPass ? '길을 고를 시간일세' : '시련을 받을 준비가 됐나?';
    drawBubble(msg, TEACH.x, TEACH.y - sp.h * 4 - 26);
  }
}
{
  const GATE2 = { forest: ['#50a046', '#828ca0', '#aab4c4', '#50bef0'], sky: ['#9fd8ff', '#d8e6f4', '#ffffff', '#7ec8f0'] };
  const baseDP3 = drawPortal;
  drawPortal = (p, T) => {
    if (W && W.isPlaza && p === W.portals[0]) drawCourtyard(T);
    const g = W && W.isPlaza && p.kind === 'zone' && GATE2[p.zone];
    if (g) {
      const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(p.x + x, p.y + y, w, h); };
      f(g[0], -30, 22, 60, 12);
      f(OUT, -29, -32, 58, 56); f(g[1], -26, -29, 52, 50); f(g[2], -26, -29, 52, 7);
      f(OUT, -16, -17, 32, 41); f(g[3], -13, -14, 26, 38);
      if (p.zone === 'sky') { ctx.fillStyle = '#ffffff'; for (const [cx, cy, r] of [[-30, -30, 10], [-18, -38, 12], [0, -40, 13], [18, -38, 12], [30, -30, 10]]) { ctx.beginPath(); ctx.ellipse(p.x + cx, p.y + cy, r, r * 0.7, 0, 0, 7); ctx.fill(); } }
    }
    baseDP3(p, T);
  };
}

/* ---------- 전직 교관 / 갈래 선택 ---------- */
const INSTR = {
  sword:   { name: '강철의 검귀', hair: 1, cloth: 4, speed: 46, first: 4, hpK: 1.35, hint: '5초마다 2초간 방패로 정면을 막고, 막은 방향으로 돌진해요. 방패를 들면 옆이나 뒤로 돌아가서 때리세요!' },
  fighter: { name: '바람의 권사', hair: 0, cloth: 2, speed: 52, first: 3, hpK: 0.8, hint: '6초마다 순간 이동하고 졸개 3마리를 불러요. 졸개가 살아 있으면 본체가 받는 피해가 절반이에요. 졸개부터 정리하세요!' },
  archer:  { name: '그림자 사냥꾼', hair: 1, cloth: 4, speed: 40, first: 3, hpK: 1.6, hint: '거리가 벌어지면 돌진해 오고, 4초마다 발밑에 장판을 깔아요. 장판을 피하며 거리를 유지하세요!' },
  mage:    { name: '봉인의 현자', hair: 0, cloth: 3, speed: 34, first: 6, hpK: 2.0, hint: '10초마다 3초간 마법을 봉인해요 (스킬·마나 보호막 불가). 대신 봉인 중엔 현자가 받는 피해가 30% 늘어요. 기본 공격으로 몰아치세요!' },
};
const TRIAL_WAIT = 3600e3;
const trialWait = () => Math.max(0, (CH.trialAt || 0) - Date.now());
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function openTrainer() {
  if (!CH) return;
  const b = myBr(), ins = INSTR[CH.job], wait = trialWait();
  let body;
  if (CH.lv < 100) {
    body = `<div class="card" style="gap:8px;border-color:#ffd65c"><b style="font-size:16px">🎓 "아직 이르네. Lv100이 되면 다시 오게."</b>
<div class="small">Lv100이 되면 시련을 받고 2차 전직을 할 수 있어요. 지금 Lv ${CH.lv}.</div></div>
<p class="small">${JOBS[CH.job].name}의 두 갈래: ${BR_OF[CH.job].map(k => `<b style="color:${BRANCH[k].col}">${BRANCH[k].name}</b> (${BRANCH[k].intro})`).join(' · ')}</p>`;
  } else if (b) {
    body = `<div class="card" style="gap:8px;border-color:${b.col}"><b style="font-size:16px">🎓 "${b.name}의 길은 어떤가?"</b>
<div class="small">패시브 · ${b.passive}</div><div class="small">${b.skill.icon} ${b.skill.name} · ${b.skill.desc}</div>
<button class="btn" id="tr-change" style="min-height:46px">🔄 갈래 바꾸기 (💰 ${ECON.fmt(CHANGE_PRICE)})</button></div>`;
  } else if (CH.trialPass) {
    body = `<div class="card" style="gap:8px;border-color:#ffd65c"><b style="font-size:16px">🎓 "시련을 통과했군. 이제 길을 고르게."</b>
<button class="btn gold" id="tr-pick" style="min-height:52px;font-size:16px">✨ 갈래 고르기</button></div>`;
  } else {
    body = `<div class="card" style="gap:8px;border-color:#ffd65c"><b style="font-size:16px">🎓 "${josa(JOBS[CH.job].name, '이여', '여')}, 시련을 받겠나?"</b>
<div class="row" style="gap:10px"><canvas id="tr-ins" width="64" height="76" style="width:64px;height:76px;image-rendering:pixelated;flex:none;background:#0b1220;border:2px solid #263244"></canvas>
<div style="flex:1"><b style="font-size:15px;color:#ff9a9a">교관 · ${ins.name}</b><div class="small">${ins.hint}</div></div></div>
<div class="small">혼자 들어가서 90초 안에 교관을 쓰러뜨리면 통과예요. 실패하거나 쓰러지면 1시간 뒤에 다시 도전할 수 있어요.</div>
<button class="btn gold" id="tr-go" style="min-height:52px;font-size:16px" ${wait > 0 ? 'disabled' : ''}>${wait > 0 ? `⏳ 재도전까지 ${mmss(wait)}` : '⚔️ 시련 시작'}</button></div>`;
  }
  openSheetG('🎓 전직 교관', body + `<p class="small">2차 전직을 하면 새 스킬(금색 4번째 버튼, 키보드 E), 패시브, 기본 공격 +10%, 이름표 [직업]과 발밑 오라가 생겨요.</p>`);
  const cv = document.querySelector('#tr-ins');
  if (cv) { const x = cv.getContext('2d'), sp = charSprite(CH.job, ins.hair, ins.cloth); x.imageSmoothingEnabled = false; x.drawImage(sp.c, (64 - sp.w * 3) / 2, 76 - sp.h * 3 - 4, sp.w * 3, sp.h * 3); }
  const go = document.querySelector('#tr-go'); if (go) go.onclick = () => { try { sfx('ui'); } catch (e) {} startTrial(); };
  const pk = document.querySelector('#tr-pick'); if (pk) pk.onclick = () => openBranchPick(false);
  const ch = document.querySelector('#tr-change'); if (ch) ch.onclick = () => { if (ECON.gold() < CHANGE_PRICE) { toast('골드가 부족해요'); return; } openBranchPick(true); };
  if (wait > 0 && go) { const tick = setInterval(() => { if (!document.body.contains(go)) { clearInterval(tick); return; } const w = trialWait(); if (w <= 0) { clearInterval(tick); openTrainer(); } else go.textContent = `⏳ 재도전까지 ${mmss(w)}`; }, 1000); }
}
function openBranchPick(paid) {
  let sel = null, armed = false;
  const cards = BR_OF[CH.job].filter(k => !paid || k !== CH.cls).map(k => { const b = BRANCH[k]; return `<div class="card" role="button" tabindex="0" data-br="${k}" style="gap:6px;border-color:${b.col}55;cursor:pointer">
<div class="row" style="gap:10px"><canvas class="br-pv" data-k="${k}" width="72" height="84" style="width:72px;height:84px;image-rendering:pixelated;flex:none;background:#0b1220;border:2px solid #263244"></canvas>
<div style="flex:1;min-width:0"><b style="font-size:19px;color:${b.col}">${b.name}</b><div style="font-size:13px">${b.intro}</div><div class="small">추천 · ${b.rec}</div></div></div>
<div class="small">🛡️ 패시브 · ${b.passive}</div><div class="small">${b.skill.icon} 새 스킬 · <b style="color:#e3eaf5">${b.skill.name}</b> (쿨타임 ${b.skill.cd}초${b.skill.mp ? ' · MP ' + b.skill.mp : ''}) · ${b.skill.desc}</div></div>`; }).join('');
  openSheetG(paid ? '🔄 갈래 바꾸기' : '✨ 전직 · 길을 고르세요', `<p class="small" style="margin-top:0">${paid ? `💰 ${ECON.fmt(CHANGE_PRICE)}을 내고 갈래를 바꿔요.` : '카드를 눌러 살펴보고, 아래 버튼을 두 번 눌러 확정해요.'} 전직하면 기본 공격 +10%${CH.job === 'archer' ? ', 바람 걸음에 공격력 +20%가 더해져요' : ''}.</p>
<div style="display:flex;flex-direction:column;gap:10px">${cards}</div>
<button class="btn gold" id="br-go" style="min-height:54px;width:100%;margin-top:12px;font-size:16px" disabled>갈래를 골라 주세요</button>`, openTrainer);
  const drawPv = () => document.querySelectorAll('.br-pv').forEach(cv => {
    const k = cv.dataset.k, b = BRANCH[k], x = cv.getContext('2d'), sp = charSprite(CH.job, CH.hair, CH.cloth), on = sel === k;
    x.clearRect(0, 0, 72, 84); x.imageSmoothingEnabled = false;
    if (on) { x.globalAlpha = 0.45; x.fillStyle = b.col; x.beginPath(); x.ellipse(36, 76, 28, 7, 0, 0, 7); x.fill(); x.globalAlpha = 1; x.strokeStyle = b.col; x.lineWidth = 2; x.beginPath(); x.ellipse(36, 76, 28, 7, 0, 0, 7); x.stroke(); for (let i = 0; i < 6; i++) x.fillRect(10 + i * 10, 20 + (i * 17) % 40, 3, 3); }
    x.drawImage(sp.c, (72 - sp.w * 3) / 2, 78 - sp.h * 3, sp.w * 3, sp.h * 3);
    cv.parentElement.parentElement.style.borderColor = on ? b.col : b.col + '55';
    cv.parentElement.parentElement.style.background = on ? '#1a2434' : '';
  });
  drawPv();
  const go = document.querySelector('#br-go');
  document.querySelectorAll('[data-br]').forEach(el => el.onclick = () => {
    try { sfx('ui'); } catch (e) {}
    sel = el.dataset.br; armed = false; drawPv();
    go.disabled = false; go.textContent = `${BRANCH[sel].skill.icon} ${josa(BRANCH[sel].name, '의', '의')} 길로 간다`.replace('의의', '의');
  });
  go.onclick = () => {
    if (!sel) return;
    if (!armed) { armed = true; go.textContent = `한 번 더 누르면 ${josa(BRANCH[sel].name, '으로', '로')} 전직해요`; return; }
    doClassChange(sel, paid);
  };
}
function flashScreen(col) {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;inset:0;background:${col};opacity:.85;pointer-events:none;z-index:60;transition:opacity .9s ease-out`;
  document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 0; }));
  setTimeout(() => d.remove(), 1100);
}
function doClassChange(k, paid) {
  const b = BRANCH[k]; if (!b || b.job !== CH.job) return;
  if (paid) { if (ECON.gold() < CHANGE_PRICE) { toast('골드가 부족해요'); return; } ECON.addGold(-CHANGE_PRICE); }
  CH.cls = k; CH.trialPass = 0;
  CH.titles = Array.isArray(CH.titles) ? CH.titles : [];
  const tt = b.name + '의 길'; if (!CH.titles.includes(tt)) CH.titles.push(tt);
  applyCls(); refreshStats(); saveStore(); closeSheetG();
  if (P) { P.cd4 = 0; P.pillar = { until: NOW + 1.8, col: b.col }; addFx('level', P.x, P.y); addText(P.x, P.y - 74, `${b.skill.icon} ${josa(b.name, '으로', '로')} 전직!`, 'lvl'); }
  flashScreen(b.col);
  try { sfx('level'); setTimeout(() => sfx('boss'), 250); } catch (e) {}
  toast(`✨ ${josa(b.name, '으로', '로')} 전직했어요! 새 스킬은 금색 버튼 (키보드 E)`);
  log(`✨ ${b.name} 전직 · 칭호 "${tt}" · 새 스킬 ${b.skill.name}`, 'gold');
  if (!paid) { try { MP.say(`🎉 ${CH.name}님이 ${josa(b.name, '으로', '로')} 전직했어요!`); } catch (e) {} }
  try { clsReport(); } catch (e) {}
  try { MP.writeMe(false); } catch (e) {}
  refreshHudStatic();
}

/* ---------- 전직의 시련 (private room, 90 seconds) ---------- */
const myTrialId = () => 'tr_' + (MP.pid || 'solo');
const ensureTrial = () => {
  const id = myTrialId();
  if (!AREAS[id]) { const a = { id, name: '교관의 방', lv: [100, 100], tiers: [8, 8], mobs: ['batV'], zone: TRIAL_ZONE, idx: 0 }; AREAS[id] = a; TRIAL_ZONE.areas = [a, a]; }
  return id;
};
const trHud = document.createElement('div');
trHud.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(116px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,18,27,.88);border:2px solid #ffd65c;font-size:13px;font-weight:900;color:#ffd65c;white-space:nowrap;pointer-events:none;display:none;z-index:4';
document.querySelector('#s-game').appendChild(trHud);
const trQuit = document.createElement('button');
trQuit.textContent = '🏳️ 포기';
trQuit.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(200px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,18,27,.88);border:2px solid #93a3b8;font-size:12px;font-weight:900;color:#e3eaf5;display:none;z-index:4;font-family:inherit';
document.querySelector('#s-game').appendChild(trQuit);
let trArm = 0;
trQuit.addEventListener('pointerdown', e => e.stopPropagation());
trQuit.addEventListener('click', e => { e.stopPropagation(); if (!TR.on) return; if (NOW > trArm) { trArm = NOW + 3; trQuit.textContent = '한 번 더 누르면 포기해요 (1시간 뒤 재도전)'; trQuit.style.borderColor = '#ff6a6a'; return; } trialFail('포기'); });
const showTrUi = on => { trHud.style.display = on ? 'block' : 'none'; trQuit.style.display = on ? 'block' : 'none'; if (!on) { trArm = 0; trQuit.textContent = '🏳️ 포기'; trQuit.style.borderColor = '#93a3b8'; } };
const estDps = () => { const avg = (S.lo + S.hi) / 2 * (1 + Math.min(80, S.crit) / 100 * (S.critd / 100 - 1)); return avg / attackInterval() * 0.95; };
function startTrial() {
  if (!CH || CH.lv < 100 || myBr() || CH.trialPass || trialWait() > 0) return;
  closeSheetG();
  enterArea(ensureTrial());
  TR.on = true; TR.t = 90; TR.sealU = 0; showTrUi(true);
  const ins = INSTR[CH.job], hp = Math.max(50000, Math.round(estDps() * 65 * 1.35 * ins.hpK));
  P.x = W.w / 2; P.y = W.h / 2 + 170;
  const x = W.w / 2, y = P.y - 250;
  const b = { id: SYNC.newId(), key: 'instr', name: ins.name, spr: charSprite(CH.job, ins.hair, ins.cloth), x, y, lv: 100, hp, max: hp, atk: Math.round(voidAtk(100) * 0.4), exp: 0,
    speed: ins.speed, scale: 5, r: 26, atkT: 1.5, hitT: 0, stunU: 0, aggro: true, wanderT: 1, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: 0, boss: true, slamT: 999, slamEvery: 999, tw: true, instr: CH.job, patT: ins.first, dashCd: 0 };
  W.mobs = [b]; W.boss = b;
  addFx('ring', x, y, { r: 90, col: '#ffd65c', thick: true });
  twToast(`⚔️ 전직의 시련 · ${ins.name}`);
  log(`⚔️ 전직의 시련 시작! 90초 안에 ${josa(ins.name, '을', '를')} 쓰러뜨리세요`, 'cyan');
}
function trialFail(why) {
  if (!TR.on) return;
  TR.on = false; TR.sealU = 0; showTrUi(false);
  CH.trialAt = Date.now() + TRIAL_WAIT; saveStore();
  twToast(`⚔️ 시련 실패 (${why})`); log(`⚔️ 전직의 시련 실패 (${why}) · 1시간 뒤에 다시 도전할 수 있어요`, 'cyan');
  const w = W; if (!P.dead) w.timers.push({ t: 2, fn: () => { if (W === w) enterArea('plaza', TEACH.back); } });
}
function trialWin() {
  TR.on = false; TR.sealU = 0; showTrUi(false);
  CH.trialPass = 1; saveStore();
  twToast('🎉 시련 통과!'); log('🎉 전직의 시련 통과! 이제 길을 고르세요', 'gold'); sfx('boss'); shake(8, 0.3);
  const w = W; w.timers.push({ t: 2.2, fn: () => { if (W !== w) return; enterArea('plaza', TEACH.back); TEACH.latch = true; openBranchPick(false); } });
}
function trialTick(dt) {
  if (!TR.on) return;
  if (!inTrial()) { TR.on = false; TR.sealU = 0; showTrUi(false); return; }
  if (P.dead) { trialFail('쓰러짐'); return; }
  const b = W.mobs.find(m => m.instr);
  if (!b || b.dead) { trialWin(); return; }
  TR.t -= dt;
  if (TR.t <= 0) { trialFail('시간 초과'); return; }
  const s = Math.max(0, Math.ceil(TR.t)), sl = TR.sealU > NOW;
  trHud.textContent = `⚔️ ${b.name} · ${Math.round(b.hp / b.max * 100)}% · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${sl ? ' · 🔒 봉인' : ''}`;
  trHud.style.borderColor = TR.t < 15 || sl ? '#ff6a6a' : '#ffd65c';
  if (trArm && NOW > trArm) { trArm = 0; trQuit.textContent = '🏳️ 포기'; trQuit.style.borderColor = '#93a3b8'; }
}
/* instructor patterns: returns how to fix up its movement after the base AI ran */
function instrTick(m, dt, d) {
  m.patT -= dt;
  if (m.instr === 'sword') {
    if (m.guardU > NOW) return 'hold';
    if (m.gStart && NOW >= m.guardU) { m.gStart = false; m.dashU = NOW + 0.4; m.dvx = m.gx * 470; m.dvy = m.gy * 470; m.dashHit = false; addText(m.x, m.y - m.spr.h * m.scale - 10, '돌진!', 'warn'); addFx('streak', m.x, m.y - 30, { x1: m.x + m.dvx * 0.4, y1: m.y - 30 + m.dvy * 0.4 }); }
    if (m.dashU > NOW) { if (!m.dashHit && d < m.r + 24) { m.dashHit = true; hurtPlayer(m.atk * 1.3, m); } return 'dash'; }
    if (m.patT <= 0) { m.patT = 5 + 2.4; m.guardU = NOW + 2; m.gStart = true; const a = Math.atan2(P.y - m.y, P.x - m.x); m.gx = Math.cos(a); m.gy = Math.sin(a); m.face = m.gx >= 0 ? 1 : -1; addText(m.x, m.y - m.spr.h * m.scale - 10, '방패!', 'warn'); return 'hold'; }
  } else if (m.instr === 'fighter') {
    if (m.patT <= 0) {
      m.patT = 6; addFx('poof', m.x, m.y - 20, { big: true });
      const a = Math.random() * 6.28; m.x = clamp(P.x + Math.cos(a) * 130, 40, W.w - 40); m.y = clamp(P.y + Math.sin(a) * 90, 120, W.h - 80);
      addFx('ring', m.x, m.y, { r: 60, col: '#7ee0ff', thick: true }); addText(m.x, m.y - m.spr.h * m.scale - 10, '분신술!', 'warn');
      for (let k = 0; k < 3; k++) {
        const aa = k * 2.09, s = buildMob('skel', 100, clamp(m.x + Math.cos(aa) * 60, 30, W.w - 30), clamp(m.y + Math.sin(aa) * 40, 100, W.h - 40));
        s.hp = s.max = Math.round(voidHp(100) * 0.3); s.atk = Math.round(voidAtk(100) * 0.12); s.exp = 0; s.aggro = true; s.tw = true; s.minion = true; s.name = '권사의 졸개';
        W.mobs.push(s);
      }
    }
  } else if (m.instr === 'archer') {
    m.dashCd -= dt;
    if (m.dashU > NOW) return 'dash';
    if (d > 200 && m.dashCd <= 0) { m.dashCd = 3; m.dashU = NOW + 0.35; const a = Math.atan2(P.y - m.y, P.x - m.x); m.dvx = Math.cos(a) * 480; m.dvy = Math.sin(a) * 480; m.dashHit = true; addText(m.x, m.y - m.spr.h * m.scale - 10, '돌진!', 'warn'); return 'dash'; }
    if (m.patT <= 0) { m.patT = 4; tele(m, P.x, P.y, 60, 1.0, m.atk * 1.4, '#7a5cff', '장판!'); }
  } else if (m.instr === 'mage') {
    if (m.patT <= 0) { m.patT = 10; TR.sealU = NOW + 3; addText(P.x, P.y - 80, '🔒 마법 봉인!', 'warn'); addFx('ring', P.x, P.y, { r: 60, col: '#b48cff', thick: true }); try { sfx('zap'); } catch (e) {} }
  }
  return '';
}

/* ---------- 시련의 던전 2층 ---------- */
ACCS.kraken = { name: '심해의 반지', slot: 'ring', main: ['hpl', 4, 7], color: '#7ee0ff' };
ACC_KEYS.push('kraken');
const DUNGEON2 = { id: 'dg2', name: '보스의 방 2층', lv: [95, 105], tiers: [8, 8], mobs: [], dungeon: true, zone: DUNGEON_ZONE, idx: 1, void: true,
  bosses: ['lord', 'yeomje', 'kraken'], spots: [[300, 330], [150, 780], [450, 780]], respawn: 180, bossLv: 105, minLv: 95,
  traits: { lord: { hp: 1, atk: 1, speed: 1, tip: '균형' }, yeomje: { hp: 1, atk: 1.25, speed: 1, tip: '공격력 높음' }, kraken: { hp: 1.4, atk: 1, speed: 0.9, tip: '체력 높음' } } };
DUNGEON_ZONE.areas.push(DUNGEON2);
AREAS.dg2 = DUNGEON2;
const DG2_MAT = { lord: 'shard', yeomje: 'core', kraken: 'pearl' };
{
  const baseBuildDg = buildDgBoss;
  buildDgBoss = k => {
    const a = W && W.area && W.area.dungeon ? W.area : DUNGEON;
    if (!a.void) return baseBuildDg(k);
    const key = a.bosses[k], def = BOSSES[key], tr = a.traits[key], lv = a.bossLv, [x, y] = a.spots[k];
    const hp = Math.round(fieldBossHp(lv) * tr.hp);
    return { id: SYNC.newId(), key, name: def.name, spr: mobSprite(def.sprite), x, y, lv, hp, max: hp, atk: Math.round(voidAtk(lv) * 2 * tr.atk), exp: Math.round(F.mobExp(95) * 1.4 * 30),
      speed: def.speed * tr.speed, fly: def.fly, scale: 5, r: 30, atkT: 1.5, hitT: 0, stunU: 0, aggro: false, wanderT: 1, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: 0,
      boss: true, slamT: 5, slamEvery: 6, dg: k, home: { tiers: [8, 8] }, homeX: x, homeY: y, tpT: 6, rainT: 4, tentT: 5, dg2: true };
  };
  spawnDgBoss = k => {
    if (SYNC.following || !W || !W.area || !W.area.dungeon) return;
    const b = buildDgBoss(k); W.mobs.push(b);
    addFx('ring', b.x, b.y, { r: 70, col: W.area.void ? '#c89aff' : '#b48cff', thick: true });
  };
  scheduleDgBoss = k => {
    const w = W; if (!w || w.dgPending[k]) return; w.dgPending[k] = 1;
    const a = w.area;
    w.timers.push({ t: a.respawn, fn: () => { delete w.dgPending[k]; if (W === w && !SYNC.following && !W.mobs.some(b => b.dg === k && !b.dead)) { spawnDgBoss(k); log(`👑 ${josa(BOSSES[a.bosses[k]].name, '이', '가')} 다시 나타났다!`, 'gold'); } } });
  };
  const baseGetMap = getAreaMap;
  getAreaMap = id => id === 'dg2' ? (mapCache.dg2 || (mapCache.dg2 = buildDg2Map())) : baseGetMap(id);
}
function buildDg2Map() {
  const Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
  const x = c.getContext('2d'), R = rng('dg2-void');
  const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const tile = ((xx >> 3) + (yy >> 3)) & 1; px(R() < 0.06 ? '#3a2c52' : tile ? '#1e1830' : '#241c3a', xx, yy); }
  for (let yy = 0; yy < H; yy += 8) px('#14101e', 0, yy, Wd, 1);
  for (let xx = 0; xx < Wd; xx += 8) px('#14101e', xx, 0, 1, H);
  for (const [sx, sy] of DUNGEON2.spots) {
    const cx = sx / 3, cy = sy / 3;
    for (let a = 0; a < 6.283; a += 0.02) { px('#c89aff', cx + Math.cos(a) * 26, cy + Math.sin(a) * 16); px('#6a3c9c', cx + Math.cos(a) * 22, cy + Math.sin(a) * 13); }
    for (let k = 0; k < 6; k++) { const a = k * 1.047; px('#f0d8ff', cx + Math.cos(a) * 26 - 1, cy + Math.sin(a) * 16 - 1, 3, 3); }
  }
  for (let k = 0; k < 7; k++) { const yy = 30 + k * 52; for (const xx of [12, Wd - 18]) { px(OUT, xx - 1, yy - 1, 8, 24); px('#4a3c5a', xx, yy, 6, 22); px('#c89aff', xx + 2, yy - 4, 2, 3); } }
  for (let i = 0; i < 160; i++) px(['#c89aff', '#7effe0', '#5e2c9c'][R() * 3 | 0], R() * Wd, R() * H);
  return c;
}
function openDgChooser() {
  const a1 = DUNGEON, a2 = DUNGEON2;
  openSheetG('⚔️ 시련의 던전', `<p class="small" style="margin-top:0">몇 층으로 갈까요?</p><div style="display:flex;flex-direction:column;gap:8px">
<button class="area" data-dgo="dg" style="border-color:#b48cff"><b style="font-size:15px">1층 · 보스의 방</b><span class="small">보스 4종 · 모두 Lv ${a1.bossLv} · 권장 Lv ${a1.minLv}+ · 5~8차 무기</span><span style="font-size:11px;color:#ffd65c">💍 악세사리 ${ACC_DROP}%</span></button>
<button class="area" data-dgo="dg2" style="border-color:#c89aff;background:linear-gradient(#241a3a,#151d2a)"><b style="font-size:15px;color:#c89aff">2층 · 공허의 보스</b><span class="small">공허의 군주 · 염제 · 크라켄 · 모두 Lv ${a2.bossLv} · 권장 Lv ${a2.minLv}+</span><span style="font-size:11px;color:#ffd65c">8차 무기 · 신화 재료 3개 · 💍 악세사리 ${ACC_DROP}%</span></button></div>`);
  document.querySelectorAll('[data-dgo]').forEach(b => b.onclick = () => { try { sfx('ui'); } catch (e) {} closeSheetG(); enterArea(b.dataset.dgo); });
}
function voidBossTick(m, dt) {
  if (m.key === 'lord') {
    m.tpT -= dt;
    if (m.tpT <= 0 && Math.hypot(P.x - m.homeX, P.y - m.homeY) < 280) {
      m.tpT = 7; addFx('poof', m.x, m.y - 20, { big: true });
      const a = Math.random() * 6.28; m.x = clamp(P.x + Math.cos(a) * 110, 40, W.w - 40); m.y = clamp(P.y + Math.sin(a) * 80, 120, W.h - 80);
      addFx('ring', m.x, m.y, { r: 60, col: '#c89aff', thick: true }); addText(m.x, m.y - m.spr.h * m.scale - 18, '순간이동!', 'warn');
    }
  }
  if (m.key === 'yeomje') { m.rainT -= dt; if (m.rainT <= 0) { m.rainT = 6; for (let k = 0; k < 3; k++) tele(m, clamp(P.x + (k ? (Math.random() * 2 - 1) * 90 : 0), 20, W.w - 20), clamp(P.y + (k ? (Math.random() * 2 - 1) * 70 : 0), 80, W.h - 30), 50, 1.1, m.atk * 1.4, '#ff6a2a', k ? '' : '불비!'); } }
  if (m.key === 'kraken') { m.tentT -= dt; if (m.tentT <= 0) { m.tentT = 7; [[95, 0], [-95, 0], [0, 75], [0, -75]].forEach(([ox, oy], k) => tele(m, clamp(m.x + ox, 20, W.w - 20), clamp(m.y + oy, 80, W.h - 30), 55, 1.2, m.atk * 1.4, '#7ee0ff', k ? '' : '촉수!')); } }
}

/* ---------- 하늘섬 (Lv100~119, four areas) ---------- */
Object.assign(MOBPAL, {
  meteor: { W: '#ffe9a8', B: '#7a5cff', E: '#ffffff' },
  ray: { W: '#e6f4ff', B: '#6a9ed0', E: '#1e3a6a' },
  cslime: { L: '#ffffff', H: '#bfe6ff', D: '#7ab4e0', E: '#2a4a7a', M: '#3a6a9a' },
  knight: { W: '#f4f0e0', E: '#ffd65c', A: '#c8a85a', S: '#e0e8f4' },
  archerS: { W: '#c8d8ff', E: '#7ee0ff', A: '#3a4a8a', S: '#ffe9a8' },
  ngolem: { R: '#3a2a6a', L: '#ff8ae0', E: '#7ee0ff' },
  shade: { W: '#2a2440', E: '#ffe9a8', A: '#14101e', S: '#7a6aa8' },
  rayking: { R: '#3a5a9a', Y: '#ffe680', E: '#ffffff' },
  commander: { W: '#f4f0e0', G: '#ffd65c', H: '#ffffff', S: '#f0d8b8', E: '#1e325a', D: '#c8a85a' },
  titan: { R: '#2a1e5a', L: '#c87eff', E: '#7ee0ff' },
  devourer: { G: '#1a1430', H: '#7a6aa8', E: '#ffe680', T: '#ffffff', W: '#3a2a6a', B: '#b48cff' },
});
Object.assign(MOB_SHAPE, { meteor: 'bat', ray: 'bat', cslime: 'slime', knight: 'skel', archerS: 'skel', ngolem: 'golem', shade: 'skel', rayking: 'phoenix', commander: 'queen', titan: 'golem', devourer: 'dragon' });
Object.assign(MOBS, {
  meteor: { name: '유성 정령', sprite: 'meteor', speed: 48, fly: true },
  ray: { name: '구름 가오리', sprite: 'ray', speed: 56, fly: true },
  cslime: { name: '하늘 슬라임', sprite: 'cslime', speed: 40 },
  knight: { name: '천공 기사', sprite: 'knight', speed: 34 },
  archerS: { name: '별빛 사수', sprite: 'archerS', speed: 38 },
  ngolem: { name: '성운 골렘', sprite: 'ngolem', speed: 24 },
  shade: { name: '별 그림자', sprite: 'shade', speed: 44 },
  devourerC: { name: '별의 분신', sprite: 'devourer', speed: 40 },
});
Object.assign(BOSSES, {
  rayking: { name: '뇌운의 가오리왕', sprite: 'rayking', speed: 46, fly: true },
  commander: { name: '천공 기사단장', sprite: 'commander', speed: 36 },
  titan: { name: '성운 거신', sprite: 'titan', speed: 26 },
  devourer: { name: '별을 삼킨 자', sprite: 'devourer', speed: 34 },
});
Object.assign(ACCS, {
  rayking: { name: '뇌운의 목걸이', slot: 'neck', main: ['move', 6, 10], color: '#9fd8ff' },
  commander: { name: '천공의 반지', slot: 'ring', main: ['melee', 8, 15], color: '#ffd65c' },
  titan: { name: '성운의 반지', slot: 'ring', main: ['ranged', 8, 15], color: '#c87eff' },
  devourer: { name: '별의 목걸이', slot: 'neck', main: ['critd', 25, 45], color: '#ffe680' },
});
ACC_KEYS.push('rayking', 'commander', 'titan', 'devourer');
MATS.dust = '별가루';
const SKY_ZONE = { id: 'sky', name: '하늘섬', emoji: '☁️', dir: '북', color: '#9fd8ff', areas: [] };
const SKY_AREAS = [
  { id: 'k1', name: '구름 나루', lv: [100, 104], mobs: ['meteor', 'ray', 'cslime'], boss: 'rayking', theme: 'sky0', xk: 1.2 },
  { id: 'k2', name: '하늘섬 성벽', lv: [105, 109], mobs: ['knight', 'ray', 'meteor'], boss: 'commander', theme: 'sky1', xk: 1.35 },
  { id: 'k3', name: '공중 정원', lv: [110, 114], mobs: ['archerS', 'ngolem', 'knight'], boss: 'titan', theme: 'sky2', xk: 1.5 },
  { id: 'k4', name: '구름 위 제단', lv: [115, 119], mobs: ['archerS', 'ngolem', 'shade'], boss: 'devourer', theme: 'sky3', xk: 1.65 },
];
const SKY_SUB = new Set();
SKY_AREAS.forEach((a, i) => {
  a.tiers = [8, 8]; a.sky = true; a.last = i === SKY_AREAS.length - 1; a.mat = 'dust'; a.idx = 0;
  const z = { id: 'sky', name: '하늘섬', emoji: '☁️', dir: '북', color: '#9fd8ff', areas: [a, SKY_AREAS[i + 1] || a] };
  a.zone = z; SKY_SUB.add(z); AREAS[a.id] = a; SKY_ZONE.areas.push(a);
});
ZONES.push(SKY_ZONE);
PLAZA.portals.push({ x: 392, y: 226, zone: 'sky' });
PLAZA.back.sky = [392, 290];
const inSky = () => !!(W && W.area && W.area.sky);
const SKY_MOBS = { meteor: { hp: 0.8 }, ray: { hp: 1 }, cslime: { hp: 0.6, exp: 0.6 }, knight: { hp: 1.2 }, archerS: { hp: 0.8 }, ngolem: { hp: 1.6, r: 18 }, shade: { hp: 1 }, devourerC: { hp: 5, exp: 0.5 } };
const SKY_BOSSES = ['rayking', 'commander', 'titan', 'devourer'];
const skyXk = () => (W && W.area && W.area.xk) || 1.2;
{
  const baseBM = buildMob;
  buildMob = (key, lv, x, y) => {
    const m = baseBM(key, lv, x, y), d = SKY_MOBS[key];
    if (!d) return m;
    m.hp = m.max = Math.round(voidHp(lv) * d.hp); m.atk = voidAtk(lv); m.exp = Math.round(F.mobExp(95) * skyXk() * (d.exp || 1));
    if (d.r) m.r = d.r;
    if (key === 'devourerC') { m.scale = 4; m.r = 24; m.mini = true; }
    m.zapT = 1 + Math.random() * 2; m.shotT = 1 + Math.random() * 2; m.tpT = 3 + Math.random() * 3; m.sdT = 0;
    return m;
  };
  const baseSB = spawnBoss;
  spawnBoss = () => {
    baseSB();
    const b = W.boss; if (!b || !SKY_BOSSES.includes(b.key)) return;
    b.hp = b.max = fieldBossHp(b.lv); b.atk = voidAtk(b.lv) * 2; b.exp = Math.round(F.mobExp(95) * skyXk() * 30);
    b.slamEvery = 7; b.slamT = 6; b.pA = 4; b.pB = 7;
  };
  /* shared HP on the server for the 하늘섬 bosses */
  const baseTry = MP.trySpawn.bind(MP);
  MP.trySpawn = function (id) {
    const a = AREAS[id];
    if (!a || (!a.sky)) return baseTry(id);
    const lv = a.lv[1] + 2, n = Math.max(1, this.list(id).length + (W && W.id === id ? 1 : 0)), max = Math.round(fieldBossHp(lv) * (1 + 0.6 * (n - 1))), sNow = this.now();
    this.db.ref('bosses/' + id).transaction(cur => { if (cur && (cur.alive || sNow < cur.next)) return; return { alive: true, hp: max, max, sid: Math.random().toString(36).slice(2, 8), next: 0, born: sNow }; });
  };
}
/* maps for 하늘섬 + the trial room */
Object.assign(THEME_PAL, {
  sky0: { g: ['#dfeefa', '#d2e6f6', '#eef6fe'], edge: '#9ab8d4', path: ['#c8b89a', '#bca98a'], pool: ['#5a8cc0', '#7ab4e0', '#bfe6ff', '#ffffff'], spike: ['#9ab8d4', '#e6f4ff', '#ffffff'], post: '#a08a6a', dots: ['#ffffff', '#bfe6ff', '#ffe9a8'] },
  sky1: { g: ['#d6e2ee', '#cad8e6', '#e4ecf4'], edge: '#8a9ab0', path: ['#e8e4d8', '#dcd6c6'], pool: ['#5a8cc0', '#7ab4e0', '#bfe6ff', '#ffffff'], spike: ['#c8a85a', '#ffd65c', '#fff3c0'], post: '#e8e4d8', dots: ['#ffffff', '#ffd65c', '#c8d8ff'] },
  sky2: { g: ['#cfe8d8', '#c0e0cc', '#e0f4e6'], edge: '#8ab4a0', path: ['#e8dcc8', '#dccfb6'], pool: ['#4a90c0', '#7ec8f0', '#bfe9ff', '#ffffff'], spike: ['#ff8ae0', '#ffc8f0', '#ffffff'], post: '#6a9a7a', dots: ['#ff8ae0', '#ffffff', '#ffe680'] },
  sky3: { g: ['#2a2a5a', '#323268', '#3c3c78'], edge: '#14143a', path: ['#5a5a8a', '#646496'], pool: ['#14143a', '#3a3a8a', '#7a7ae0', '#ffffff'], spike: ['#b48cff', '#e0d0ff', '#ffffff'], post: '#8a8ab4', dots: ['#ffffff', '#ffe680', '#b48cff'] },
});
{
  const baseMap2 = buildAreaMap;
  buildAreaMap = area => {
    if (area.zone === TRIAL_ZONE) return buildTrialMap();
    if (!area.sky) return baseMap2(area);
    const T = THEME_PAL[area.theme], Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng(area.id + 'sky');
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const r = R(); px(r < 0.08 ? T.g[2] : r < 0.36 ? T.g[1] : T.g[0], xx, yy); }
    /* the island edge: open sky on both sides */
    const sky = area.theme === 'sky3' ? ['#0a0a24', '#14143a'] : ['#7ab4e0', '#9fd0f4'];
    for (let yy = 0; yy < H; yy++) { const e1 = 7 + Math.round(3 * Math.sin(yy * 0.09) + 2 * Math.sin(yy * 0.23)), e2 = 7 + Math.round(3 * Math.cos(yy * 0.08) + 2 * Math.sin(yy * 0.19)); px(sky[(yy >> 3) & 1], 0, yy, e1, 1); px(T.edge, e1, yy, 2, 1); px(sky[(yy >> 3) & 1], Wd - e2, yy, e2, 1); px(T.edge, Wd - e2 - 2, yy, 2, 1); }
    let pp = Wd / 2;
    for (let y = H; y >= 0; y--) { pp += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); pp = Math.max(Wd * 0.3, Math.min(Wd * 0.7, pp)); px(T.edge, pp - 9, y, 18, 1); px((y >> 2) % 2 ? T.path[0] : T.path[1], pp - 8, y, 16, 1); }
    const spots = [], free = (sx, sy, r) => Math.abs(sx - Wd / 2) > 18 + r && sx > 16 + r && sx < Wd - 16 - r && spots.every(s => Math.hypot(s[0] - sx, s[1] - sy) > s[2] + r + 2);
    const place = (r, fn, n) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const sx = 8 + R() * (Wd - 16), sy = 30 + R() * (H - 60); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0); k++; } } };
    /* cloud holes */
    place(14, (cx, cy) => { oval(cx, cy, 14, 8, T.pool[0]); oval(cx, cy, 12, 6, T.pool[1]); oval(cx - 4, cy - 2, 5, 2, T.pool[2]); px(T.pool[3], cx + 3, cy + 2, 4, 1); }, 4);
    /* crystals */
    place(6, (cx, cy) => { px(OUT, cx - 3, cy - 9, 7, 12); px(T.spike[0], cx - 2, cy - 8, 5, 10); px(T.spike[1], cx - 1, cy - 7, 2, 7); px(T.spike[2], cx - 1, cy - 7, 1, 2); }, area.theme === 'sky2' ? 10 : 16);
    /* pillars / wall pieces */
    place(7, (cx, cy) => { px(OUT, cx - 4, cy - 12, 9, 16); px(T.post, cx - 3, cy - 11, 7, 14); px('#ffffff', cx - 3, cy - 11, 2, 14); px(OUT, cx - 5, cy - 13, 11, 2); }, area.theme === 'sky1' ? 22 : 10);
    /* flowers in the garden, stars on the altar */
    if (area.theme === 'sky2') place(4, (cx, cy) => { for (let q = 0; q < 6; q++) px(T.dots[q % 3], cx - 3 + (R() * 7 | 0), cy - 2 + (R() * 5 | 0)); }, 40);
    if (area.theme === 'sky3') { place(10, (cx, cy) => { for (let a = 0; a < 6.28; a += 0.05) px('#b48cff', cx + Math.cos(a) * 10, cy + Math.sin(a) * 6); px('#ffe680', cx - 1, cy - 1, 3, 3); }, 6); }
    /* little clouds */
    place(9, (cx, cy) => { oval(cx, cy, 9, 4, '#ffffff'); oval(cx - 5, cy - 2, 5, 3, '#ffffff'); oval(cx + 4, cy - 3, 5, 3, '#f4faff'); px(T.edge, cx - 8, cy + 4, 17, 1); }, area.theme === 'sky3' ? 3 : 8);
    for (let i = 0; i < 160; i++) px(T.dots[R() * 3 | 0], R() * Wd, R() * H);
    return c;
  };
}
function buildTrialMap() {
  const Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
  const x = c.getContext('2d'), R = rng('trial-room');
  const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) px(((xx >> 3) + (yy >> 3)) & 1 ? '#262018' : '#1e1a14', xx, yy);
  for (let i = 0; i < 400; i++) px(R() < 0.5 ? '#3a3020' : '#16120c', R() * Wd, R() * H);
  const cx = Wd / 2, cy = H / 2 + 6;
  for (let a = 0; a < 6.283; a += 0.01) { px('#c8a85a', cx + Math.cos(a) * 70, cy + Math.sin(a) * 44); px('#8a6a2a', cx + Math.cos(a) * 62, cy + Math.sin(a) * 39); }
  for (let k = 0; k < 5; k++) { const a1 = -1.571 + k * 2.513, a2 = a1 + 2.513 * 2; for (let t = 0; t <= 1; t += 0.01) px('#a08040', cx + Math.cos(a1) * 62 * (1 - t) + Math.cos(a2) * 62 * t, cy + Math.sin(a1) * 39 * (1 - t) + Math.sin(a2) * 39 * t); }
  for (let k = 0; k < 6; k++) { const yy = 40 + k * 62; [14, Wd - 22].forEach(xx => { px(OUT, xx - 1, yy - 1, 10, 24); px('#5a4a3a', xx, yy, 8, 22); px('#ffd65c', xx + 3, yy - 4, 2, 3); px('#ff9a3c', xx + 2, yy - 6, 4, 2); }); }
  return c;
}
/* enter / leave: Lv100 gate, trial room, last sky area */
{
  const baseEnter2 = enterArea;
  enterArea = (id, at) => {
    if (/^tr_/.test(id) && !AREAS[id]) id = 'plaza';
    const a0 = AREAS[id];
    if (a0 && a0.sky && CH && CH.lv < 100) { toast('☁️ 하늘섬은 Lv100부터 들어갈 수 있어요'); if (W) return; id = 'plaza'; }
    baseEnter2(id, at);
    const a = W.area;
    if (a && a.zone === TRIAL_ZONE) { W.portals = []; W.mobs = []; W.boss = null; W.timers = []; W.pendingSpawn = 0; }
    else if (TR.on) { TR.on = false; TR.sealU = 0; showTrUi(false); }
    if (a && a.sky && a.last) W.portals = W.portals.filter(p => p.kind !== 'area');
    W.eprojs = [];
    if (P) P.spirit = null;
    updateSk4();
  };
  const baseChooser2 = window.openPortalChooser;
  window.openPortalChooser = z => {
    if (z === 'sky' && CH && CH.lv < 100) {
      openSheetG('☁️ 하늘섬', `<div class="card" style="gap:8px;border-color:#9fd8ff"><b style="font-size:16px">☁️ 구름 너머의 섬</b><div class="small">하늘섬은 <b style="color:#9fd8ff">Lv100부터</b> 들어갈 수 있어요. 지금 Lv ${CH.lv}.</div>
<div class="small">${SKY_AREAS.map(a => `${a.name} (Lv ${a.lv[0]}~${a.lv[1]})`).join(' → ')}</div></div>`);
      return;
    }
    return baseChooser2(z);
  };
}
/* sky monsters: behaviours */
function shootE(m, atk) {
  const a = Math.atan2(P.y - 20 - (m.y - 20), P.x - m.x);
  (W.eprojs = W.eprojs || []).push({ x: m.x, y: m.y - 20, a, sp: 300, atk, life: 1.6, src: m });
  try { sfx('bow'); } catch (e) {}
}
function eprojTick(dt) {
  const L = W && W.eprojs; if (!L) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i]; p.life -= dt; p.x += Math.cos(p.a) * p.sp * dt; p.y += Math.sin(p.a) * p.sp * dt;
    if (!P.dead && Math.hypot(P.x - p.x, P.y - 20 - p.y) < 16) { L.splice(i, 1); hurtPlayer(p.atk, p.src); continue; }
    if (p.life <= 0) L.splice(i, 1);
  }
}
const summon = (key, lv, n, m, hpK) => {
  if (SYNC.following) return;
  for (let k = 0; k < n; k++) {
    const aa = Math.random() * 6.28, s = buildMob(key, lv, clamp(m.x + Math.cos(aa) * 70, 30, W.w - 30), clamp(m.y + Math.sin(aa) * 50, 100, W.h - 40));
    if (hpK) { s.hp = s.max = Math.round(s.max * hpK); }
    s.aggro = true; s.mini = true; s.exp = Math.round(s.exp * 0.3); W.mobs.push(s);
  }
  addFx('ring', m.x, m.y, { r: 80, col: '#ffe680', thick: true });
};
function skyMobTick(m, dt, d) {
  switch (m.key) {
    case 'ray': m.zapT -= dt; if (m.zapT <= 0) { m.zapT = 3.2; tele(m, m.x, m.y, 40, 0.9, m.atk * 1.2, '#ffe680', ''); } break;
    case 'archerS':
      if (d < 150) { const a = Math.atan2(m.y - P.y, m.x - P.x); m.x = clamp(m.x + Math.cos(a) * m.speed * 1.25 * dt, 16, W.w - 16); m.y = clamp(m.y + Math.sin(a) * m.speed * 1.25 * dt, 60, W.h - 20); }
      m.shotT -= dt; if (m.shotT <= 0 && d < 330) { m.shotT = 2.4; shootE(m, m.atk * 1.1); }
      break;
    case 'ngolem': if (d < 90) P.slowU = Math.max(P.slowU || 0, NOW + 0.2); break;
    case 'shade':
      m.tpT -= dt;
      if (m.tpT <= 0 && d < 300) {
        m.tpT = 5.5; addFx('poof', m.x, m.y - 10, {});
        m.x = clamp(P.x - P.face * 52, 20, W.w - 20); m.y = clamp(P.y + 4, 60, W.h - 20); m.face = P.x >= m.x ? 1 : -1;
        addText(m.x, m.y - m.spr.h * m.scale - 10, '기습!', 'warn'); tele(m, P.x, P.y, 42, 0.55, m.atk * 1.3, '#b48cff', '');
      }
      break;
    case 'knight': m.sdT -= dt; if (m.sdT <= 0 || m.sx == null) { m.sdT = 1.5; const a = Math.atan2(P.y - m.y, P.x - m.x); m.sx = Math.cos(a); m.sy = Math.sin(a); } break;
  }
}
function skyBossTick(m, dt, d) {
  m.pA -= dt; m.pB -= dt;
  if (m.key === 'rayking') {
    if (m.pA <= 0) {
      m.pA = 6.5; const a = Math.atan2(P.y - m.y, P.x - m.x), L = 300;
      m.mdash = { vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, t: L / 520, hit: false, k: 1.3 };
      for (let i = 1; i <= 5; i++) tele(m, clamp(m.x + Math.cos(a) * L * i / 5, 20, W.w - 20), clamp(m.y + Math.sin(a) * L * i / 5, 80, W.h - 30), 40, 0.9 + i * 0.08, m.atk * 1.3, '#ffe680', i === 1 ? '번개 돌진!' : '');
    }
    if (m.pB <= 0) { m.pB = 8; for (let i = 0; i < 3; i++) W.timers.push({ t: i * 0.45, fn: () => { if (!m.dead && P && !P.dead) tele(m, P.x, P.y, 45, 0.8, m.atk * 1.2, '#ffe680', i === 0 ? '낙뢰!' : ''); } }); }
  } else if (m.key === 'commander') {
    if (m.pA <= 0) { m.pA = 6; const a = Math.atan2(P.y - m.y, P.x - m.x); m.mdash = { vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, t: 0.45, hit: false, k: 1.5 }; addText(m.x, m.y - m.spr.h * m.scale - 18, '방패 돌진!', 'warn'); addFx('streak', m.x, m.y - 30, { x1: m.x + Math.cos(a) * 216, y1: m.y - 30 + Math.sin(a) * 216 }); }
    if (m.pB <= 0) { m.pB = 12; addText(m.x, m.y - m.spr.h * m.scale - 34, '기사단, 앞으로!', 'warn'); summon('knight', m.lv, 2, m); }
  } else if (m.key === 'titan') {
    if (d < 130) { P.slowU = Math.max(P.slowU || 0, NOW + 0.2); P.gravU = NOW + 0.2; }
    if (m.pA <= 0) { m.pA = 5; tele(m, P.x, P.y, 50, 1.0, m.atk * 1.5, '#c87eff', '바위!'); }
    if (m.pB <= 0) { m.pB = 15; summon('archerS', m.lv - 2, 2, m); }
  } else if (m.key === 'devourer') {
    if (m.pA <= 0) { m.pA = 6; for (let k = 0; k < 5; k++) tele(m, clamp(P.x + (k ? (Math.random() * 2 - 1) * 100 : 0), 20, W.w - 20), clamp(P.y + (k ? (Math.random() * 2 - 1) * 80 : 0), 80, W.h - 30), 50, 1.2, m.atk * 1.4, '#ffe680', k ? '' : '유성 낙하!'); }
    if (m.pB <= 0) { m.pB = 9; m.pull = 0.6; tele(m, m.x, m.y, 95, 1.0, m.atk * 1.6, '#b48cff', '중력!'); }
    if (m.pull > 0 && !P.dead) { m.pull -= dt; const dx = m.x - P.x, dy = m.y - P.y, dd = Math.hypot(dx, dy) || 1; if (dd > 40) { P.x += dx / dd * 240 * dt; P.y += dy / dd * 240 * dt; } }
    if (!m.cloned && m.hp < m.max * 0.5) { m.cloned = true; addText(m.x, m.y - m.spr.h * m.scale - 34, '분신!', 'warn'); summon('devourerC', m.lv, 2, m); }
  }
}
/* outermost monster update: slows, instructor, 2층 bosses, sky monsters, enemy arrows */
{
  const baseMobs2 = updateMobs;
  updateMobs = dt => {
    const pre = new Map();
    for (const m of W.mobs) if (!m.dead && !m.remote && (m.slowU > NOW || m.instr || m.mdash)) pre.set(m, [m.x, m.y, m.face]);
    baseMobs2(dt);
    if (!P) return;
    for (const m of W.mobs) {
      if (m.dead || m.remote) continue;
      const p0 = pre.get(m), d = Math.hypot(P.x - m.x, P.y - m.y);
      if (m.instr) {
        const how = instrTick(m, dt, d);
        if (how === 'hold' && p0) { m.x = p0[0]; m.y = p0[1]; m.face = p0[2]; }
        if (how === 'dash' && p0) { m.x = clamp(p0[0] + m.dvx * dt, 30, W.w - 30); m.y = clamp(p0[1] + m.dvy * dt, 80, W.h - 30); }
        continue;
      }
      if (m.mdash && m.mdash.t > 0 && p0) {
        const s = m.mdash; s.t -= dt; m.x = clamp(p0[0] + s.vx * dt, 20, W.w - 20); m.y = clamp(p0[1] + s.vy * dt, 80, W.h - 30); m.face = s.vx >= 0 ? 1 : -1;
        if (!s.hit && d < m.r + 24) { s.hit = true; hurtPlayer(m.atk * s.k, m); }
        if (s.t <= 0) m.mdash = null;
      } else if (p0 && m.slowU > NOW) { m.x = p0[0] + (m.x - p0[0]) * 0.6; m.y = p0[1] + (m.y - p0[1]) * 0.6; }
      if (!m.aggro || m.stunU > NOW) continue;
      if (m.dg2) voidBossTick(m, dt);
      else if (inSky()) { if (m.boss) skyBossTick(m, dt, d); else skyMobTick(m, dt, d); }
    }
  };
}
/* kills: rewards in 하늘섬 / 2층, meteor blasts, no respawn for summons and the trial */
{
  const baseKill3 = killMob;
  killMob = m => {
    const tr = inTrial();
    if (tr && m.boss) { const L = log; log = () => {}; try { baseKill3(m); } finally { log = L; } }
    else baseKill3(m);
    /* tower / trial bosses are private: never leave a field-boss respawn timer behind */
    if (m.boss && (tr || inTower()) && W) { delete bossNext[W.id]; delete bossAnnounced[W.id]; }
    if ((tr || m.mini) && !m.boss && (inSky() || tr)) { const tm = W.timers, rt = tm[tm.length - 2]; if (rt && rt.t > 5) { tm.splice(tm.length - 2, 1); W.pendingSpawn--; } }
    if (m.remote || tr) return;
    if (m.dg2) {
      ECON.addGold(5000); addMat(DG2_MAT[m.key], 3);
      store.wstones = (store.wstones | 0) + 1; log('💎 무기 강화석을 주웠어요!', 'gold');
    }
    if (!inSky()) return;
    const a = W.area;
    ECON.addGold(m.boss ? 8000 : m.lv * 3);
    if (Math.random() < (m.boss ? 1 : 0.03)) { const w = Math.random() < 0.5; if (w) store.wstones = (store.wstones | 0) + 1; else store.stones = (store.stones | 0) + 1; log(`💎 ${w ? '무기' : '스킬'} 강화석을 주웠어요!`, 'gold'); }
    if (m.boss || Math.random() < 0.02) addMat('dust', m.boss ? 3 : 1);
    if (m.boss && Math.random() < 0.1) dropAcc(m.x - 30, m.y + 10, m.key);
    if (m.key === 'meteor') {
      const x = m.x, y = m.y, w = W;
      w.timers.push({ t: 0.35, fn: () => {
        if (W !== w) return;
        addFx('boom', x, y - 6, { r: 60 }); addFx('ring', x, y, { r: 70, col: '#ffe9a8', thick: true }); shake(4, 0.12); try { sfx('boom'); } catch (e) {}
        for (const o of nearMobs(x, y, 70)) hitMob(o, 2.0);
        if (!P.dead && Math.hypot(P.x - x, P.y - y) < 55) hurtPlayer(voidAtk(a.lv[0]) * 0.8, m);
      } });
    }
  };
}

/* ---------- overlay drawn on top of the world ---------- */
function drawOverlay() {
  const T = NOW;
  for (const p of (W.eprojs || [])) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.fillStyle = 'rgba(126,224,255,.45)'; ctx.fillRect(-20, -3, 18, 6);
    ctx.fillStyle = OUT; ctx.fillRect(-12, -2, 14, 4); ctx.fillStyle = '#e6f4ff'; ctx.fillRect(-11, -1, 12, 2); ctx.fillStyle = '#ffe680'; ctx.fillRect(0, -2, 4, 4);
    ctx.restore();
  }
  for (const m of W.mobs) {
    if (m.dead) continue;
    if (m.key === 'ngolem' || m.key === 'titan') {
      const r = m.key === 'titan' ? 130 : 90;
      ctx.save(); ctx.strokeStyle = `rgba(200,126,255,${0.35 + 0.15 * Math.sin(T * 4)})`; ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.lineDashOffset = -T * 20;
      ctx.beginPath(); ctx.ellipse(m.x, m.y, r, r * 0.6, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    const shield = (sx, sy, col) => { ctx.save(); ctx.translate(m.x + sx * 22, m.y - 20 + sy * 14); ctx.rotate(Math.atan2(sy, sx)); ctx.fillStyle = OUT; ctx.fillRect(-4, -16, 9, 32); ctx.fillStyle = col; ctx.fillRect(-3, -15, 7, 30); ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -15, 2, 30); ctx.restore(); };
    if (m.key === 'knight' && m.sx != null) shield(m.sx, m.sy, '#ffd65c');
    if (m.instr === 'sword' && m.guardU > NOW) { shield(m.gx, m.gy, '#c8d4e4'); ctx.save(); ctx.strokeStyle = 'rgba(255,214,92,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, m.y - 30, 46, Math.atan2(m.gy, m.gx) - 1, Math.atan2(m.gy, m.gx) + 1); ctx.stroke(); ctx.restore(); }
    if (m.instr === 'fighter' && W.mobs.some(x => x.minion && !x.dead)) { ctx.save(); ctx.strokeStyle = `rgba(126,224,255,${0.5 + 0.3 * Math.sin(T * 6)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(m.x, m.y - 34, 40, 48, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  }
  if (P.hshield && P.hshield.until > NOW && P.hshield.left > 0) {
    const k = Math.min(1, P.hshield.left / (S.hpMax * (HSHIELD[CH.job] || 1)));
    ctx.save(); ctx.strokeStyle = `rgba(255,240,180,${0.35 + 0.45 * k})`; ctx.lineWidth = 2 + 2 * k; ctx.beginPath(); ctx.ellipse(P.x, P.y - 22, 26, 31, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = `rgba(255,240,180,${0.08 + 0.1 * k})`; ctx.fill(); ctx.restore();
  }
  if (P.spirit) {
    const s = P.spirit, fade = Math.min(1, (s.until - NOW) / 0.5);
    ctx.save(); ctx.globalAlpha = 0.25 * fade; ctx.fillStyle = '#5ee0c8'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 14, 80, 48, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = fade; const r = 9 + Math.sin(T * 8) * 2, g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r * 2.2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#5ee0c8'); g.addColorStop(1, 'rgba(94,224,200,0)'); ctx.fillStyle = g; ctx.fillRect(s.x - r * 2.2, s.y - r * 2.2, r * 4.4, r * 4.4);
    for (let i = 0; i < 4; i++) { const a = T * 4 + i * 1.57; ctx.fillStyle = '#e0fff8'; ctx.fillRect(s.x + Math.cos(a) * 14 - 1, s.y + Math.sin(a) * 8 - 1, 3, 3); }
    ctx.restore();
  }
  for (const mt of METEORS) {
    if (mt.w !== W) continue;
    const k = Math.min(1, (NOW - mt.born) / 1);
    if (k >= 1) continue;
    const x = mt.x + 160 * (1 - k), y = mt.y - 360 * (1 - k), r = 10 + 12 * k;
    ctx.save(); ctx.strokeStyle = 'rgba(255,140,60,.6)'; ctx.lineWidth = r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 50, y - 110); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#5a2a6a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, 7); ctx.fill(); ctx.restore();
  }
  if (P.pillar && P.pillar.until > NOW) {
    const k = (P.pillar.until - NOW) / 1.8, w = 46 * Math.min(1, k * 2);
    ctx.save(); const g = ctx.createLinearGradient(P.x - w / 2, 0, P.x + w / 2, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, P.pillar.col); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = g; ctx.fillRect(P.x - w / 2, P.y - 900, w, 900);
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha *= 0.7; ctx.fillRect(P.x - w / 8, P.y - 900, w / 4, 900); ctx.restore();
  }
  if (sealed()) { ctx.save(); ctx.strokeStyle = `rgba(180,140,255,${0.6 + 0.3 * Math.sin(T * 10)})`; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(P.x, P.y - 24, 28, 34, 0, 0, 7); ctx.stroke(); ctx.restore(); outlineText('🔒', P.x, P.y - 72, 'bold 16px system-ui', '#b48cff'); }
}
{
  const baseRender2 = render;
  render = () => {
    baseRender2();
    if (!W || !P) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.translate(-Math.round(camX), -Math.round(camY));
    try { drawOverlay(); } catch (e) {}
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
}

/* ---------- sheets: world map (하늘섬, 던전 2층), bag (별가루), stats (전직) ---------- */
{
  const skyBtn = a => {
    const here = W && W.id === a.id, t = bossNext[a.id], lock = !CH || CH.lv < 100;
    const boss = t && t > NOW ? `<span style="color:#93a3b8">👑 ${Math.floor((t - NOW) / 60)}:${String(Math.ceil(t - NOW) % 60).padStart(2, '0')} 뒤</span>` : `<span style="color:var(--gold)">👑 ${BOSSES[a.boss].name}</span>`;
    return `<button class="area" data-sgo="${a.id}" style="${here ? 'border-color:var(--ice)' : ''}${lock ? ';opacity:.55' : ''}"><b style="font-size:14px">${lock ? '🔒 ' : ''}${escH(a.name)}${here ? ' · 여기' : ''}</b>
<span class="small">Lv ${a.lv[0]}~${a.lv[1]} · 별가루</span><span style="font-size:11px">${boss}</span></button>`;
  };
  const inject2 = () => {
    const t = shTitle.textContent;
    if (t === '월드맵' && !shBody.querySelector('#sky-zone')) {
      const list = shBody.querySelector('.zone') && shBody.querySelector('.zone').parentElement;
      if (!list) return;
      list.insertAdjacentHTML('afterbegin', `<div class="zone" id="sky-zone" style="border-color:#9fd8ff88;background:linear-gradient(#1a2a40,#111824)"><b style="color:#9fd8ff">☁️ 하늘섬 <span class="small">· 광장 북쪽 · Lv100 이상 · 최고 Lv ${MAX_LV}</span></b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${SKY_AREAS.map(skyBtn).join('')}</div></div>`);
      shBody.querySelectorAll('[data-sgo]').forEach(b => b.onclick = () => {
        if (!CH || CH.lv < 100) { toast('☁️ 하늘섬은 Lv100부터 들어갈 수 있어요'); return; }
        try { sfx('ui'); } catch (e) {} closeSheetG(); if (!W || W.id !== b.dataset.sgo) enterArea(b.dataset.sgo);
      });
      const g1 = shBody.querySelector('[data-go="dg"]');
      if (g1 && !shBody.querySelector('[data-dg2]')) {
        const here = W && W.id === 'dg2';
        g1.insertAdjacentHTML('afterend', `<button class="area" data-dg2="1" style="margin-top:8px;border-color:${here ? 'var(--ice)' : '#c89aff'};background:linear-gradient(#241a3a,#151d2a)"><b style="font-size:14px;color:#c89aff">2층 · 공허의 보스${here ? ' · 여기' : ''}</b><span class="small">공허의 군주 · 염제 · 크라켄 · 모두 Lv ${DUNGEON2.bossLv} · 권장 Lv ${DUNGEON2.minLv}+</span><span style="font-size:11px;color:#ffd65c">8차 무기 · 신화 재료 · 💍 ${ACC_DROP}%</span></button>`);
        const b2 = shBody.querySelector('[data-dg2]'); b2.onclick = () => { try { sfx('ui'); } catch (e) {} closeSheetG(); if (!W || W.id !== 'dg2') enterArea('dg2'); };
      }
    }
    if (t === '가방' && CH && !shBody.querySelector('#dust-line')) {
      const box = shBody.querySelector('#mats-box');
      if (box) box.insertAdjacentHTML('beforeend', `<div class="row" id="dust-line" style="font-size:13px;margin-top:4px"><span>✨ ${MATS.dust} <b>${mats().dust | 0}</b></span><span class="small">하늘섬에서 얻어요</span></div>`);
    }
    if (t === '스탯' && CH && !shBody.querySelector('#cls-line')) {
      const b = myBr();
      shBody.insertAdjacentHTML('beforeend', b ? `<div class="plate small" id="cls-line" style="padding:8px 10px;margin-top:8px;border-color:${b.col}">✨ 2차 전직 · <b style="color:${b.col}">${b.name}</b> · 기본 공격 +10%<br>패시브 · ${b.passive}<br>${b.skill.icon} ${b.skill.name} · ${b.skill.desc}</div>`
        : `<div class="plate small" id="cls-line" style="padding:8px 10px;margin-top:8px">✨ 2차 전직 · ${CH.lv >= 100 ? '광장 남쪽 전직의 뜰에서 교관을 만나세요' : 'Lv100부터 (광장 남쪽 전직의 뜰)'}</div>`);
    }
  };
  new MutationObserver(inject2).observe(shBody, { childList: true });
}
/* ====================================================================================
12/10 공속·직업 밸런스: 공속 버프 강화 배율, 직업별 스킬 피해
==================================================================================== */
{
  /* 공속 버프 (바람 걸음·투기 개방): +5.6% per enhancement level (x1.5 at +9) instead of +15% */
  const baseFactor = ENH.factor.bind(ENH);
  ENH.factor = (sk, n) => sk && sk.kind === 'aspd' ? 1 + n / 18 : baseFactor(sk, n);
  /* tell basic attacks apart from skills: synchronous hits inside basicAttack, and arrows it fires */
  let inBasic = 0;
  const baseBA = basicAttack;
  basicAttack = t => {
    const n0 = W.projs.length;
    inBasic++;
    try { return baseBA(t); }
    finally {
      inBasic--;
      for (let i = n0; i < W.projs.length; i++) { const p = W.projs[i]; if (!p.ghost) p.mult = tagN(+p.mult, { slow: !!(p.mult && p.mult.slow), basic: true }); }
    }
  };
  const baseHM = hitMob;
  hitMob = (m, mult, o) => {
    const k = CH && SKILL_K[CH.job];
    if (!k || !mult || inBasic || mult.basic) return baseHM(m, mult, o);
    return baseHM(m, tagN(+mult * k, { slow: !!mult.slow }), o);
  };
  const fixText = () => {
    const el = [...shBody.querySelectorAll('p.small')].find(e => e.textContent.includes('공격 속도 효과가 단계마다 15%씩'));
    if (el) el.textContent = el.textContent.replace('방어막·철벽은 지속 시간이, 바람 걸음·투기 개방은 공격 속도 효과가 단계마다 15%씩 늘어나요.', '방어막·철벽은 지속 시간이 단계마다 15%씩, 바람 걸음·투기 개방은 공격 속도 효과가 단계마다 약 5.6%씩 늘어나요.');
  };
  new MutationObserver(fixText).observe(shBody, { childList: true });
}
/* ====================================================================================
12/10 사냥터 포탈: 직접 걸어 들어갈 때만 이동 (자동 사냥·스킬 이동·도약·끌려감으로는 안 나가짐)
==================================================================================== */
{
  const manualMove = () => {
    const k = input.keys; let mx = input.jx, my = input.jy;
    if (k.ArrowLeft || k.a) mx -= 1; if (k.ArrowRight || k.d) mx += 1; if (k.ArrowUp || k.w) my -= 1; if (k.ArrowDown || k.s) my += 1;
    return Math.hypot(mx, my) > 0.15;
  };
  const basePU = updatePlayer;
  updatePlayer = dt => {
    if (W && !W.isPlaza && P && !P.dead && (!manualMove() || P.dash || P.leap)) P.portalLock = Math.max(P.portalLock || 0, 0.2);
    basePU(dt);
  };
}
/* ====================================================================================
12/10 하늘섬 드롭 개편: 일반 무기 없음 · 일반 몹 1% 내 직업 레어 Ⅰ~Ⅳ · 금빛 빛기둥
==================================================================================== */
let SKY_RARE = 0.01;
{
  const dropSkyRare = (x, y) => {
    const ri = 1 + Math.floor(Math.random() * 4);   /* 레어 Ⅰ~Ⅳ, 25% each */
    const o = mergeOpts({ o: rollOpts(2 * ri - 1, rollCount(false)) }, { o: rollOpts(2 * ri, rollCount(false)) });
    const it = makeItem(CH, JOBS[CH.job].weapon, 'r', ri, o);
    W.drops.push({ x: x + Math.random() * 20 - 10, y: y + Math.random() * 10, it, t: 0, life: 180, n: 4, rare: true });
    try { sfx('merge'); } catch (e) {}
    toast(`✨ ${gradeLabel(it)} 무기를 떨어뜨렸어요!`);
    log(`✨ ${itemName(it)} (${gradeLabel(it)})이 떨어졌어요!`, 'gold');
  };
  /* 하늘섬: 일반 무기는 일반 몹·보스 모두 떨어뜨리지 않는다 */
  const baseDI = dropItem;
  dropItem = (x, y, boss, home) => { if (inSky()) return; return baseDI(x, y, boss, home); };   /* 하늘섬: 일반 무기는 몹·보스 모두 안 나옴 */
  const baseKR = killMob;
  killMob = m => {
    baseKR(m);
    if (!m || m.boss || m.mini || m.remote || !CH || !W || !inSky() || SYNC.following) return;
    if (Math.random() < SKY_RARE) dropSkyRare(m.x, m.y);
  };
  const baseRender3 = render;
  render = () => {
    baseRender3();
    if (!W || !P || !W.drops) return;
    const rares = W.drops.filter(d => d.rare);
    if (!rares.length) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.translate(-Math.round(camX), -Math.round(camY));
    for (const d of rares) {
      const w = 30 + 6 * Math.sin(NOW * 4), g = ctx.createLinearGradient(d.x - w / 2, 0, d.x + w / 2, 0);
      g.addColorStop(0, 'rgba(255,150,20,0)'); g.addColorStop(0.3, 'rgba(255,170,30,.55)'); g.addColorStop(0.5, 'rgba(255,200,60,.9)'); g.addColorStop(0.7, 'rgba(255,170,30,.55)'); g.addColorStop(1, 'rgba(255,150,20,0)');
      ctx.save(); ctx.fillStyle = g; ctx.fillRect(d.x - w / 2, d.y - 420, w, 420);
      ctx.globalAlpha = 0.5; ctx.strokeStyle = '#c86a00'; ctx.lineWidth = 1; ctx.strokeRect(d.x - w / 4, d.y - 420, w / 2, 420); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,170,30,.45)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 26, 9, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(NOW * 6); ctx.fillStyle = '#fff6c8'; ctx.fillRect(d.x - 2, d.y - 420, 4, 420);
      for (let i = 0; i < 5; i++) { const k = (NOW * 0.7 + i * 0.2) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffe680'; ctx.fillRect(d.x + Math.sin(NOW * 3 + i * 1.3) * 10 - 1, d.y - 10 - k * 160, 3, 3); }
      ctx.restore();
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
}
