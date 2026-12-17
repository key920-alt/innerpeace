'use strict';
/* ====================================================================================
12/17 j.js — ① 설정(config.json) 시스템  ② 바다 지역 「푸른 심연」 Lv121~140  ③ 직업 맞춤 옵션 드랍
i.js 끝에서 불러옴. 모든 숫자 조정은 config.json에서 (없거나 잘못된 값이면 아래 기본값 사용)
==================================================================================== */

/* ---------- ① 설정 ---------- */
window.CFG = {
  xp: { lv121_130: 1.5, lv131_140: 2 },
  gm: { manualMinMin: 8, manualMaxMin: 12, touchGraceMs: 4000, plazaStreak: 3 },
  dg3: { gold: 8000, mats: 3 },
  ocean: {
    minLv: 120,
    xk: { o1: 1.8, o2: 2.0, o3: 2.3, o4: 2.6 },
    bossGold: 10000, mobGoldPerLv: 3, stoneRate: 0.03, pearlRate: 0.02, pearlBoss: 3, otherMatBoss: 1, accRate: 0.1,
    rareRate: 0.01,
    pressure: { every: 4.5, range: 350, radius: 55, delay: 1.0, dmg: 1.2 },
  },
  /* 최고 레벨 100 이상 사냥터·던전(탑·전직의 시련 제외): 일반 장비 없음, 레어만. 보스의 일반 무기 → 레어 */
  drop: { rareOnlyMinLv: 100, bossRare: 1, rareTierWeights: [25, 25, 25, 25], excludeZones: ['tower', 'trial'], includeAreas: ['dg'] },
  pet: { range: 300 },   /* 펫이 주워 오는 거리 (플레이어 기준 px) */
  optRoll: { core: 60, sub: 30, other: 10, boostMax: 15 },
  jobOpts: {
    bow: { core: ['dex', 'ranged', 'crit', 'critd'], sub: ['acc', 'aspd', 'eva', 'move'] },
    sword: { core: ['str', 'melee', 'critd', 'hpl'], sub: ['vit', 'crit', 'aspd', 'acc'] },
    knuckle: { core: ['str', 'dex', 'melee', 'aspd'], sub: ['crit', 'critd', 'hpl', 'eva'] },
    staff: { core: ['int', 'magic', 'mpl', 'critd'], sub: ['crit', 'aspd', 'vit', 'luk'] },
  },
  tables: {},
  vars: {},
};
const CFGX = { text: '', ok: false, at: 0, warn: [] };
{
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const same = (a, b) => typeof a === typeof b && (typeof b !== 'number' || isFinite(b));
  /* 기존 구조에 있는 칸만, 같은 타입일 때만 덮어씀 → 오타·잘못된 값은 무시 */
  const merge = (dst, src, path) => {
    if (Array.isArray(dst) && Array.isArray(src)) {
      for (let i = 0; i < src.length; i++) {
        const d = dst[i], s = src[i], p = path + '[' + i + ']';
        if (i >= dst.length) { if (dst.length && same(dst[0], s) && !isObj(s) && !Array.isArray(s)) dst[i] = s; else CFGX.warn.push(p); continue; }
        if ((isObj(d) && isObj(s)) || (Array.isArray(d) && Array.isArray(s))) merge(d, s, p);
        else if (same(d, s)) dst[i] = s; else CFGX.warn.push(p);
      }
      return;
    }
    for (const k in src) {
      const p = path + '.' + k;
      if (!(k in dst)) { CFGX.warn.push(p); continue; }
      const d = dst[k], s = src[k];
      if ((isObj(d) && isObj(s)) || (Array.isArray(d) && Array.isArray(s))) merge(d, s, p);
      else if (same(d, s) && typeof d !== 'function') dst[k] = s; else CFGX.warn.push(p);
    }
  };
  /* 게임 전체 표(기존 코드의 상수 객체)를 config.json의 tables로 덮어쓸 수 있게 */
  const G = n => { try { return eval(n); } catch (e) { return undefined; } };   /* eslint-disable-line no-eval */
  const TABLES = ['MYTH', 'SLOT_C', 'MAC', 'GM', 'DUNGEON3', 'JOB_GUARD', 'JOB_POWER', 'JOB_HP', 'JOB_LS', 'JOB_EVA', 'LEAP', 'WEEK_PRIZE', 'ENH', 'OPTS', 'JOBS', 'WEAPONS', 'SKY_AREAS', 'OCEAN_AREAS', 'ACCS'];
  const VARS = { SKY_RARE: v => { SKY_RARE = v; } };
  const after = () => {
    try { SLOT_C.forEach(([k, , pay]) => { const s = SLOT.SYM.find(x => x.k === k); if (s) s.pay = pay; }); } catch (e) {}
    try { for (const t in WEAPONS) { const l = WEAPONS[t].l[0], d = [MYTH.NAMES[t] || '신화 ' + l[0], Math.round(l[1] * 1.4), Math.round(l[2] * 1.4)]; WEAPONS[t].m = [d, d]; } } catch (e) {}
    try { OCEAN_AREAS.forEach(a => { const x = CFG.ocean.xk[a.id]; if (x > 0) a.xk = x; }); } catch (e) {}
  };
  window.cfgApply = raw => {
    CFGX.warn = [];
    const c = JSON.parse(raw);
    for (const k in c) { if (k === 'tables' || k === 'vars' || k[0] === '_') continue; if (isObj(CFG[k]) && isObj(c[k])) merge(CFG[k], c[k], k); }
    if (isObj(c.tables)) for (const n in c.tables) { if (!TABLES.includes(n)) { CFGX.warn.push('tables.' + n); continue; } const t = G(n); if (t && typeof t === 'object') merge(t, c.tables[n], n); }
    if (isObj(c.vars)) for (const n in c.vars) { const v = c.vars[n]; if (VARS[n] && typeof v === 'number' && isFinite(v)) VARS[n](v); else CFGX.warn.push('vars.' + n); }
    after();
    if (CFGX.warn.length) console.warn('[config] 무시한 값:', CFGX.warn.join(', '));
  };
  const load = async () => {
    try {
      const r = await fetch('config.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const t = await r.text(); if (t === CFGX.text) return;
      cfgApply(t); CFGX.text = t; CFGX.ok = true; CFGX.at = Date.now();
    } catch (e) { console.warn('[config] 불러오기 실패 — 기본값 사용', e); }
  };
  window.cfgLoad = load;
  /* 게임 표 현재값 내보내기 (config.json 만들 때 사용) */
  window.cfgDump = () => {
    const pick = (o, ks) => Object.fromEntries(ks.filter(k => k in o).map(k => [k, o[k]]));
    return {
      MYTH: pick(MYTH, ['NEED', 'STONES', 'GOLD', 'UP_MAT', 'UP_ST', 'MAX', 'STEP', 'RATES']),
      SLOT_C: SLOT_C, MAC: pick(MAC, ['FREEZE']), GM: pick(GM, ['LIMIT']),
      DUNGEON3: pick(DUNGEON3, ['bossLv', 'minLv', 'respawn', 'traits']),
      JOB_GUARD, JOB_POWER, JOB_HP, JOB_LS, JOB_EVA, LEAP: pick(LEAP, ['min', 'max', 'cd', 'time']), WEEK_PRIZE,
      ENH: pick(ENH, ['PRICE', 'MAX_STONES', 'MAX', 'RATES']),
      OPTS: OPTS.map(o => ({ lo: o.lo, hi: o.hi })),
      JOBS: Object.fromEntries(Object.entries(JOBS).map(([k, j]) => [k, { stats: j.stats, range: j.range }])),
      WEAPONS,
      SKY_AREAS: SKY_AREAS.map(a => ({ xk: a.xk })),
      ACCS: Object.fromEntries(Object.entries(ACCS).map(([k, a]) => [k, { main: a.main }])),
    };
  };
  load();
  setInterval(load, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
}

/* ---------- ③ 직업 맞춤 옵션 ---------- */
function rollOptsFit(type, tier, n) {
  const J = CFG.jobOpts[type], R = CFG.optRoll;
  if (!J) return rollOpts(tier, n);
  const all = OPTS.map(o => o.k), core = J.core.filter(k => OPT_BY_KEY[k]), sub = J.sub.filter(k => OPT_BY_KEY[k] && !core.includes(k));
  const other = all.filter(k => !core.includes(k) && !sub.includes(k)), keys = [];
  const take = list => { const l = list.filter(k => !keys.includes(k)); if (!l.length) return false; keys.push(l[Math.floor(Math.random() * l.length)]); return true; };
  if (core.length) take(core);
  const tw = Math.max(0, R.core) + Math.max(0, R.sub) + Math.max(0, R.other) || 1;
  for (let guard = 0; keys.length < n && guard < 40; guard++) {
    const r = Math.random() * tw;
    if (!(r < R.core ? take(core) : r < R.core + R.sub ? take(sub) : take(other))) take(all);
  }
  const f = 0.45 + 0.55 * (tier / 8), o = {};
  keys.forEach(k => {
    const d = OPT_BY_KEY[k], boost = 1 + Math.random() * Math.max(0, R.boostMax) / 100;
    o[k] = Math.max(d.lo, Math.round((d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1) * f)) * boost));
  });
  return o;
}

/* ---------- ② 바다 지역 「푸른 심연」 ---------- */
Object.assign(SPR, {
  crab: [
    '.OO........OO.',
    'ORRO......ORRO',
    'ORLO.O..O.OLRO',
    '.OOO.E..E.OOO.',
    '...OOOOOOOO...',
    '..ORRLLLLRRO..',
    '.ORRRRRRRRRRO.',
    '.ORRRRRRRRRRO.',
    '..ORRRRRRRRO..',
    '.O.OO.OO.OO.O.',
  ],
  jelly: [
    '..OOOOOO..',
    '.OLLHHHHO.',
    'OLHHEHHEHO',
    'OHHHHHHHHO',
    'OOOOOOOOOO',
    '.OD.OD.OD.',
    '.D.D.OD.D.',
    '..D.D..D..',
    '.D...D...D',
  ],
  fish: [
    '......OO......',
    '.....ORO......',
    'OO..ORRRROOO..',
    'ORO.ORRRRRRROO',
    'ORROORRRRRRERO',
    'ORRRRRRRRRRRRO',
    'ORROOLLLLLLLLO',
    'ORO..OOLLLLLO.',
    'OO.....OOOOO..',
  ],
  angler: [
    '.........YY...',
    '........YYO...',
    '.......O..O...',
    'OO..OOOOOO.O..',
    'ORO.ORRRRRRO..',
    'ORROORRRRERRO.',
    'ORRRRRRRRRRRRO',
    'ORROOWLWLWLWRO',
    'ORO..OOLLLLLO.',
    'OO.....OOOOO..',
  ],
  seahorse: [
    '..OOO...',
    '.ORRRO..',
    'ORERRRO.',
    '.OOORRO.',
    '...ORRO.',
    '..ORLLRO',
    '..ORLLRO',
    '...ORRO.',
    '..ORRO..',
    '..ORO...',
    '...ORO..',
    '....OO..',
  ],
  tentacle: [
    '...OO.....',
    '..ORRO....',
    '..ORLRO...',
    '...ORRO...',
    '....ORRO..',
    '...ORLRO..',
    '..ORRRO...',
    '.ORLRO....',
    'ORRRRO....',
    'OOOOOO....',
  ],
  serpent: [
    '..........OOO.',
    '.........ORRRO',
    '..OOO...ORERRO',
    '.ORRRO..ORRRO.',
    'ORLLRRO.ORRO..',
    'ORO.ORRRRRO...',
    'OO...ORLLO....',
    '......OO......',
  ],
});
Object.assign(MOBPAL, {
  crabS: { R: '#ff7a5c', L: '#ffc0a0', E: '#ffffff' },
  jellyR: { L: '#ffffff', H: '#ff9ae6', D: '#b48cff', E: '#5a2a7a' },
  ghostS: { W: '#bff0e6', E: '#7ee0ff', A: '#3a6a6a', S: '#e6fff8' },
  sharkB: { R: '#7a8aa0', L: '#e6ecf4', E: '#ff5a5a' },
  angler: { R: '#2a3a5a', L: '#5a6a8a', W: '#ffffff', E: '#ffe680', Y: '#ffe680' },
  seaknight: { R: '#3ab4c8', L: '#bff0ff', E: '#ffe680' },
  tentA: { R: '#5a2a7a', L: '#c87eff' },
  serpentA: { R: '#1e6a5a', L: '#7ee0c8', E: '#ff5a5a' },
  crabking: { R: '#e0483c', L: '#ffb08a', E: '#ffffff' },
  captain: { W: '#cfe8e0', E: '#7effd8', A: '#2a3a3a', S: '#ffd65c' },
  seadragon: { G: '#14406a', H: '#3a8ac0', E: '#ffe680', T: '#ffffff', W: '#1e5a8a', B: '#7ee0ff' },
  siren: { W: '#2a1e4a', G: '#7ee0ff', H: '#ffffff', S: '#cfe0f0', E: '#ff8ae0', D: '#3a2a6a' },
});
Object.assign(MOB_SHAPE, { crabS: 'crab', jellyR: 'jelly', ghostS: 'skel', sharkB: 'fish', angler: 'angler', seaknight: 'seahorse', tentA: 'tentacle', serpentA: 'serpent', crabking: 'crab', captain: 'skel', seadragon: 'dragon', siren: 'queen' });
Object.assign(MOBS, {
  crabS: { name: '산호게', sprite: 'crabS', speed: 30 },
  jellyR: { name: '무지개 해파리', sprite: 'jellyR', speed: 34, fly: true },
  ghostS: { name: '유령 선원', sprite: 'ghostS', speed: 42 },
  sharkB: { name: '해골 상어', sprite: 'sharkB', speed: 50, fly: true },
  angler: { name: '등불 아귀', sprite: 'angler', speed: 36, fly: true },
  seaknight: { name: '심해 해마기사', sprite: 'seaknight', speed: 40, fly: true },
  tentA: { name: '심연 촉수', sprite: 'tentA', speed: 22 },
  serpentA: { name: '바다뱀', sprite: 'serpentA', speed: 52, fly: true },
});
Object.assign(BOSSES, {
  crabking: { name: '거대 집게왕', sprite: 'crabking', speed: 30 },
  captain: { name: '망령 선장', sprite: 'captain', speed: 38 },
  seadragon: { name: '심해의 군주 해룡', sprite: 'seadragon', speed: 40, fly: true },
  siren: { name: '심연의 세이렌', sprite: 'siren', speed: 36, fly: true },
});
Object.assign(ACCS, {
  crabking: { name: '집게왕의 반지', slot: 'ring', main: ['hpl', 3, 6], color: '#ff7a5c' },
  captain: { name: '선장의 목걸이', slot: 'neck', main: ['crit', 6, 10], color: '#7effd8' },
  seadragon: { name: '해룡의 반지', slot: 'ring', main: ['magic', 8, 15], color: '#3a8ac0' },
  siren: { name: '세이렌의 목걸이', slot: 'neck', main: ['aspd', 8, 14], color: '#ff8ae0' },
});
ACC_KEYS.push('crabking', 'captain', 'seadragon', 'siren');
const OCEAN_ZONE = { id: 'ocean', name: '푸른 심연', emoji: '🌊', dir: '남서', color: '#3ec8e8', areas: [] };
const OCEAN_AREAS = [
  { id: 'o1', name: '산호 해변', lv: [121, 125], mobs: ['crabS', 'jellyR', 'sharkB'], boss: 'crabking', theme: 'oc0', xk: 1.8 },
  { id: 'o2', name: '난파선 해역', lv: [126, 130], mobs: ['ghostS', 'sharkB', 'crabS'], boss: 'captain', theme: 'oc1', xk: 2.0 },
  { id: 'o3', name: '심해', lv: [131, 135], mobs: ['angler', 'seaknight', 'jellyR'], boss: 'seadragon', theme: 'oc2', xk: 2.3 },
  { id: 'o4', name: '해구의 끝', lv: [136, 140], mobs: ['tentA', 'serpentA', 'angler'], boss: 'siren', theme: 'oc3', xk: 2.6 },
];
OCEAN_AREAS.forEach((a, i) => {
  a.tiers = [8, 8]; a.ocean = true; a.depth = i; a.last = i === OCEAN_AREAS.length - 1; a.mat = 'pearl'; a.idx = 0;
  const z = { id: 'ocean', name: '푸른 심연', emoji: '🌊', dir: '남서', color: '#3ec8e8', areas: [a, OCEAN_AREAS[i + 1] || a] };
  a.zone = z; AREAS[a.id] = a; OCEAN_ZONE.areas.push(a);
});
ZONES.push(OCEAN_ZONE);
PLAZA.portals.push({ x: 90, y: 735, zone: 'ocean' });
PLAZA.back.ocean = [140, 700];
const inOcean = () => !!(W && W.area && W.area.ocean);
const OCEAN_MOBS = { crabS: { hp: 1.4, r: 16 }, jellyR: { hp: 0.8 }, ghostS: { hp: 1 }, sharkB: { hp: 1.1 }, angler: { hp: 0.9 }, seaknight: { hp: 1.2 }, tentA: { hp: 1.6, r: 16 }, serpentA: { hp: 1 } };
const OCEAN_BOSSES = ['crabking', 'captain', 'seadragon', 'siren'];
const oceanXk = () => (W && W.area && W.area.xk) || 1.8;
{
  const baseBM = buildMob;
  buildMob = (key, lv, x, y) => {
    const m = baseBM(key, lv, x, y), d = OCEAN_MOBS[key];
    if (!d) return m;
    m.hp = m.max = Math.round(voidHp(lv) * d.hp); m.atk = voidAtk(lv); m.exp = Math.round(F.mobExp(95) * oceanXk() * (d.exp || 1));
    if (d.r) m.r = d.r;
    m.oT = 1 + Math.random() * 2.5; m.shotT = 1 + Math.random() * 2;
    return m;
  };
  const baseSB = spawnBoss;
  spawnBoss = () => {
    baseSB();
    const b = W.boss; if (!b || !OCEAN_BOSSES.includes(b.key)) return;
    b.hp = b.max = fieldBossHp(b.lv); b.atk = voidAtk(b.lv) * 2; b.exp = Math.round(F.mobExp(95) * oceanXk() * 30);
    b.slamEvery = 7; b.slamT = 6; b.pA = 4; b.pB = 7; b.prT = 3;
  };
  const baseTry = MP.trySpawn.bind(MP);
  MP.trySpawn = function (id) {
    const a = AREAS[id];
    if (!a || !a.ocean) return baseTry(id);
    const lv = a.lv[1] + 2, n = Math.max(1, this.list(id).length + (W && W.id === id ? 1 : 0)), max = Math.round(fieldBossHp(lv) * (1 + 0.6 * (n - 1))), sNow = this.now();
    this.db.ref('bosses/' + id).transaction(cur => { if (cur && (cur.alive || sNow < cur.next)) return; return { alive: true, hp: max, max, sid: Math.random().toString(36).slice(2, 8), next: 0, born: sNow }; });
  };
}
/* 바다 맵 */
const OC_PAL = {
  oc0: { g: ['#ecdcaa', '#e0cf9c', '#f6e8bc'], water: ['#3ec8d8', '#7ee6f0'], edge: '#2a9ab0', path: ['#fff2cc', '#f4e4b4'], coral: ['#ff7a8a', '#ffb0a0', '#ff5a7a'], rock: ['#9a8a7a', '#c4b4a0'], weed: '#3aa06a', dots: ['#ffffff', '#ffe9a8', '#ff9ab0'] },
  oc1: { g: ['#6e8e8a', '#628480', '#7c9c98'], water: ['#1e6a88', '#2a7e9a'], edge: '#14506a', path: ['#a8b8a0', '#98a890'], coral: ['#c87a6a', '#e0a08a', '#a05a5a'], rock: ['#4e5e5e', '#6e7e7e'], weed: '#2a7a5a', dots: ['#bff0e6', '#ffe9a8', '#8ac0b8'] },
  oc2: { g: ['#1e3456', '#1a2e4c', '#243c60'], water: ['#0c1a34', '#122440'], edge: '#081428', path: ['#2e4870', '#28406a'], coral: ['#3a6aa0', '#5a8ac0', '#2a4a80'], rock: ['#14243e', '#22385a'], weed: '#1e5a6a', dots: ['#7ee0ff', '#ffe680', '#5a8ac0'] },
  oc3: { g: ['#0e1626', '#0c1220', '#121c30'], water: ['#04080f', '#070c16'], edge: '#02040a', path: ['#18243a', '#141e32'], coral: ['#5a2a7a', '#7a3a9a', '#3a1a5a'], rock: ['#0a101c', '#16203a'], weed: '#2a1a4a', dots: ['#7ee0ff', '#c87eff', '#3a6aa0'] },
};
{
  const baseMap = buildAreaMap;
  buildAreaMap = area => {
    if (!area || !area.ocean) return baseMap(area);
    const T = OC_PAL[area.theme], Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng(area.id + 'ocean');
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const r = R(); px(r < 0.08 ? T.g[2] : r < 0.36 ? T.g[1] : T.g[0], xx, yy); }
    /* 양옆: 물결 */
    for (let yy = 0; yy < H; yy++) {
      const e1 = 8 + Math.round(3 * Math.sin(yy * 0.07) + 2 * Math.sin(yy * 0.21)), e2 = 8 + Math.round(3 * Math.cos(yy * 0.06) + 2 * Math.sin(yy * 0.17));
      px(T.water[(yy >> 3) & 1], 0, yy, e1, 1); px(T.edge, e1, yy, 2, 1); px(T.water[(yy >> 3) & 1], Wd - e2, yy, e2, 1); px(T.edge, Wd - e2 - 2, yy, 2, 1);
    }
    let pp = Wd / 2;
    for (let y = H; y >= 0; y--) { pp += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); pp = Math.max(Wd * 0.3, Math.min(Wd * 0.7, pp)); px(T.edge, pp - 9, y, 18, 1); px((y >> 2) % 2 ? T.path[0] : T.path[1], pp - 8, y, 16, 1); }
    const spots = [], free = (sx, sy, r) => Math.abs(sx - Wd / 2) > 18 + r && sx > 16 + r && sx < Wd - 16 - r && spots.every(s => Math.hypot(s[0] - sx, s[1] - sy) > s[2] + r + 2);
    const place = (r, fn, n) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const sx = 8 + R() * (Wd - 16), sy = 30 + R() * (H - 60); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0); k++; } } };
    /* 물웅덩이 */
    place(13, (cx, cy) => { oval(cx, cy, 13, 7, T.edge); oval(cx, cy, 11, 5, T.water[0]); oval(cx - 3, cy - 2, 4, 1, T.water[1]); }, 4);
    /* 산호 */
    place(6, (cx, cy) => { px(OUT, cx - 1, cy - 9, 3, 11); const col = T.coral[R() * 3 | 0]; px(col, cx, cy - 8, 1, 9); px(OUT, cx - 4, cy - 6, 3, 2); px(col, cx - 3, cy - 6, 3, 1); px(col, cx - 3, cy - 9, 1, 3); px(OUT, cx + 2, cy - 4, 3, 2); px(col, cx + 2, cy - 4, 3, 1); px(col, cx + 4, cy - 7, 1, 3); }, area.theme === 'oc0' ? 22 : 10);
    /* 바위 */
    place(7, (cx, cy) => { oval(cx, cy, 7, 5, OUT); oval(cx, cy, 6, 4, T.rock[0]); oval(cx - 2, cy - 2, 3, 2, T.rock[1]); }, 10);
    /* 해초 */
    place(4, (cx, cy) => { for (let k = -2; k <= 2; k += 2) for (let yy = 0; yy < 10; yy++) px(T.weed, cx + k + Math.round(Math.sin(yy * 0.6 + k) * 1), cy - yy); }, area.theme === 'oc3' ? 8 : 18);
    /* 난파선 조각 · 상자 */
    if (area.theme === 'oc1') {
      place(14, (cx, cy) => { px(OUT, cx - 14, cy - 4, 28, 9); px('#7a5a3a', cx - 13, cy - 3, 26, 7); px('#5a3e26', cx - 13, cy, 26, 1); px(OUT, cx - 2, cy - 22, 3, 18); px('#8a6a4a', cx - 1, cy - 21, 1, 17); px('#d8d0c0', cx + 1, cy - 20, 8, 6); }, 4);
      place(5, (cx, cy) => { px(OUT, cx - 5, cy - 5, 11, 9); px('#8a6a3a', cx - 4, cy - 4, 9, 7); px('#ffd65c', cx - 1, cy - 2, 3, 2); }, 6);
    }
    /* 빛나는 점 (깊은 곳) */
    if (area.depth >= 2) place(3, (cx, cy) => { px(T.dots[0], cx, cy, 2, 2); px(T.dots[1], cx + 3, cy - 2, 1, 1); }, 30);
    for (let i = 0; i < 160; i++) px(T.dots[R() * 3 | 0], R() * Wd, R() * H);
    return c;
  };
}
/* 입장: Lv120 이상, 마지막 구역은 다음 구역 포털 없음 */
{
  const baseEnter = enterArea;
  enterArea = (id, at) => {
    const a0 = AREAS[id], need = CFG.ocean.minLv;
    if (a0 && a0.ocean && CH && CH.lv < need) { toast(`🌊 푸른 심연은 Lv${need}부터 들어갈 수 있어요`); if (W) return; id = 'plaza'; }
    const r = baseEnter(id, at);
    const a = W && W.area;
    if (a && a.ocean && a.last) W.portals = W.portals.filter(p => p.kind !== 'area');
    if (a && a.ocean) OCX.bub = [];
    return r;
  };
  const baseChooser = window.openPortalChooser;
  window.openPortalChooser = z => {
    if (z === 'ocean' && CH && CH.lv < CFG.ocean.minLv) {
      openSheetG('🌊 푸른 심연', `<div class="card" style="gap:8px;border-color:#3ec8e8"><b style="font-size:16px">🌊 깊은 바다로</b><div class="small">푸른 심연은 <b style="color:#7ee6f0">Lv${CFG.ocean.minLv}부터</b> 들어갈 수 있어요. 지금 Lv ${CH.lv}.</div>
<div class="small">${OCEAN_AREAS.map(a => `${a.name} (Lv ${a.lv[0]}~${a.lv[1]})`).join(' → ')}</div></div>`);
      return;
    }
    return baseChooser(z);
  };
}
/* 몬스터 행동 */
function oceanMobTick(m, dt, d) {
  m.oT -= dt;
  switch (m.key) {
    case 'crabS': if (m.oT <= 0 && d < 90) { m.oT = 3.5; tele(m, P.x, P.y, 36, 0.6, m.atk * 1.2, '#ff8a5c', ''); } break;
    case 'jellyR': if (m.oT <= 0) { m.oT = 3.2; tele(m, m.x, m.y, 46, 0.9, m.atk * 1.1, '#ff9ae6', ''); } break;
    case 'ghostS':
      if (m.oT <= 0 && d < 300) {
        m.oT = 6; addFx('poof', m.x, m.y - 10, {});
        m.x = clamp(P.x - P.face * 52, 20, W.w - 20); m.y = clamp(P.y + 4, 60, W.h - 20); m.face = P.x >= m.x ? 1 : -1;
        addText(m.x, m.y - m.spr.h * m.scale - 10, '스르륵', 'warn'); tele(m, P.x, P.y, 40, 0.6, m.atk * 1.2, '#7ee0ff', '');
      }
      break;
    case 'sharkB': case 'serpentA': case 'seaknight':
      if (m.oT <= 0 && d < 260 && d > 40) {
        m.oT = m.key === 'seaknight' ? 4 : 5; const a = Math.atan2(P.y - m.y, P.x - m.x), sp = m.key === 'serpentA' ? 520 : 460;
        m.mdash = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.45, hit: false, k: 1.3 };
        addText(m.x, m.y - m.spr.h * m.scale - 10, m.key === 'seaknight' ? '창 돌격!' : '돌진!', 'warn');
      }
      break;
    case 'angler':
      if (d < 150) { const a = Math.atan2(m.y - P.y, m.x - P.x); m.x = clamp(m.x + Math.cos(a) * m.speed * 1.2 * dt, 16, W.w - 16); m.y = clamp(m.y + Math.sin(a) * m.speed * 1.2 * dt, 60, W.h - 20); }
      m.shotT -= dt; if (m.shotT <= 0 && d < 330) { m.shotT = 2.6; shootE(m, m.atk * 1.1); }
      break;
    case 'tentA':
      if (d < 90) P.slowU = Math.max(P.slowU || 0, NOW + 0.2);
      if (m.oT <= 0 && d < 200) { m.oT = 5; tele(m, P.x, P.y, 40, 0.8, m.atk * 1.3, '#c87eff', '휘감기!'); }
      break;
  }
}
function oceanBossTick(m, dt, d) {
  m.pA -= dt; m.pB -= dt;
  if (m.key === 'crabking') {
    if (m.pA <= 0) { m.pA = 5; tele(m, P.x, P.y, 50, 0.9, m.atk * 1.4, '#ff7a5c', '집게 내려찍기!'); W.timers.push({ t: 0.5, fn: () => { if (!m.dead && P && !P.dead) tele(m, P.x, P.y, 45, 0.8, m.atk * 1.2, '#ff7a5c', ''); } }); }
    if (m.pB <= 0) { m.pB = 12; summon('crabS', m.lv - 2, 2, m); }
  } else if (m.key === 'captain') {
    if (m.pA <= 0) { m.pA = 6; for (let k = 0; k < 4; k++) W.timers.push({ t: k * 0.35, fn: () => { if (!m.dead && P && !P.dead) tele(m, clamp(P.x + (Math.random() * 2 - 1) * 70, 20, W.w - 20), clamp(P.y + (Math.random() * 2 - 1) * 55, 80, W.h - 30), 45, 0.9, m.atk * 1.3, '#ffd65c', k ? '' : '일제 포격!'); } }); }
    if (m.pB <= 0) { m.pB = 12; addText(m.x, m.y - m.spr.h * m.scale - 34, '선원들, 일어나라!', 'warn'); summon('ghostS', m.lv - 2, 2, m); }
  } else if (m.key === 'seadragon') {
    if (m.pA <= 0) {
      m.pA = 6.5; const a = Math.atan2(P.y - m.y, P.x - m.x), L = 300;
      m.mdash = { vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, t: L / 520, hit: false, k: 1.4 };
      for (let i = 1; i <= 5; i++) tele(m, clamp(m.x + Math.cos(a) * L * i / 5, 20, W.w - 20), clamp(m.y + Math.sin(a) * L * i / 5, 80, W.h - 30), 40, 0.9 + i * 0.08, m.atk * 1.3, '#7ee0ff', i === 1 ? '해류 돌진!' : '');
    }
    if (m.pB <= 0) { m.pB = 9; m.pull = 0.7; tele(m, m.x, m.y, 95, 1.0, m.atk * 1.6, '#3a8ac0', '소용돌이!'); }
  } else if (m.key === 'siren') {
    if (m.pA <= 0) { m.pA = 7; for (let k = 0; k < 5; k++) tele(m, clamp(P.x + (k ? (Math.random() * 2 - 1) * 100 : 0), 20, W.w - 20), clamp(P.y + (k ? (Math.random() * 2 - 1) * 80 : 0), 80, W.h - 30), 48, 1.2, m.atk * 1.4, '#ff8ae0', k ? '' : '물거품!'); }
    if (m.pB <= 0) { m.pB = 9; m.pull = 0.8; tele(m, m.x, m.y, 95, 1.0, m.atk * 1.6, '#c87eff', '유혹의 노래!'); }
    if (!m.cloned && m.hp < m.max * 0.5) { m.cloned = true; addText(m.x, m.y - m.spr.h * m.scale - 34, '심연이 깨어난다!', 'warn'); summon('tentA', m.lv, 2, m); }
  }
  if (m.pull > 0 && !P.dead) { m.pull -= dt; const dx = m.x - P.x, dy = m.y - P.y, dd = Math.hypot(dx, dy) || 1; if (dd > 40) { P.x += dx / dd * 240 * dt; P.y += dy / dd * 240 * dt; } }
}
const OCX = { prT: 3, bub: [] };
{
  const baseMobs = updateMobs;
  updateMobs = dt => {
    baseMobs(dt);
    if (!P || !inOcean()) return;
    for (const m of W.mobs) {
      if (m.dead || m.remote || !m.aggro || m.stunU > NOW) continue;
      const d = Math.hypot(P.x - m.x, P.y - m.y);
      if (m.boss) oceanBossTick(m, dt, d); else oceanMobTick(m, dt, d);
    }
    /* 해구의 끝: 보스 근처 수압 */
    const b = W.boss, pr = CFG.ocean.pressure;
    if (W.area.last && b && !b.dead && !P.dead && !SYNC.following && Math.hypot(P.x - b.x, P.y - b.y) < pr.range) {
      OCX.prT -= dt;
      if (OCX.prT <= 0) { OCX.prT = pr.every; tele(b, P.x, P.y, pr.radius, pr.delay, voidAtk(b.lv) * pr.dmg, '#3a6aff', '수압!'); }
    } else OCX.prT = Math.min(OCX.prT, 2);
  };
}
/* 보상 · 드랍 */
{
  /* 레어 차수: config drop.rareTierWeights = [Ⅰ, Ⅱ, Ⅲ, Ⅳ] 비율 */
  const rareTier = () => {
    const w = (CFG.drop.rareTierWeights || []).slice(0, 4).map(v => (typeof v === 'number' && v > 0 ? v : 0)), t = w.reduce((a, b) => a + b, 0);
    if (!t) return 1 + Math.floor(Math.random() * 4);
    let r = Math.random() * t; for (let i = 0; i < 4; i++) { if ((r -= w[i]) < 0) return i + 1; } return 4;
  };
  const rare = (x, y, boss) => {
    const ri = rareTier(), type = JOBS[CH.job].weapon;
    const o = mergeOpts({ o: rollOptsFit(type, 2 * ri - 1, rollCount(boss)) }, { o: rollOptsFit(type, 2 * ri, rollCount(boss)) });
    const it = makeItem(CH, type, 'r', ri, o);
    W.drops.push({ x: x + Math.random() * 20 - 10, y: y + Math.random() * 10, it, t: 0, life: 180, n: 4, rare: true });
    try { sfx('merge'); } catch (e) {}
    toast(`✨ ${gradeLabel(it)} 무기를 떨어뜨렸어요!`);
    log(`✨ ${itemName(it)} (${gradeLabel(it)})이 떨어졌어요!`, 'gold');
  };
  const baseDI = dropItem;
  dropItem = (x, y, boss, home) => {
    const D = CFG.drop, A = W && W.area, z = A && A.zone && A.zone.id, ref = A && A.lv ? A.lv[1] : 0;   /* 사냥터·던전의 최고 레벨 기준 */
    const inc = A && (D.includeAreas || []).includes(A.id);   /* 목록에 넣은 곳(던전 1층 등)은 레벨과 상관없이 레어만 */
    if (OCX.kLv > 0 && (inc || ref >= D.rareOnlyMinLv) && !(D.excludeZones || []).includes(z)) {
      if (boss && D.bossRare && CH) rare(x, y, true);
      return;
    }
    return baseDI(x, y, boss, home);
  };
  const baseKill = killMob;
  killMob = m => {
    OCX.kLv = m && !m.remote ? m.lv | 0 : 0;
    try { baseKill(m); } finally { OCX.kLv = 0; }
    if (m && m.mini && !m.boss && W && inOcean()) { const tm = W.timers, rt = tm[tm.length - 2]; if (rt && rt.t > 5) { tm.splice(tm.length - 2, 1); W.pendingSpawn--; } }
    if (!m || m.remote || !CH || !W || !inOcean() || SYNC.following) return;
    const O = CFG.ocean;
    ECON.addGold(m.boss ? O.bossGold : Math.round(m.lv * O.mobGoldPerLv));
    if (Math.random() < (m.boss ? 1 : O.stoneRate)) { const w = Math.random() < 0.5; if (w) store.wstones = (store.wstones | 0) + 1; else store.stones = (store.stones | 0) + 1; log(`💎 ${w ? '무기' : '스킬'} 강화석을 주웠어요!`, 'gold'); }
    if (m.boss || Math.random() < O.pearlRate) addMat('pearl', m.boss ? O.pearlBoss : 1);
    if (m.boss && O.otherMatBoss > 0) { const k = ['shard', 'core', 'dust'][Math.floor(Math.random() * 3)]; addMat(k, O.otherMatBoss); }
    if (m.boss && Math.random() < O.accRate) dropAcc(m.x - 30, m.y + 10, m.key);
    if (!m.boss && !m.mini && Math.random() < O.rareRate) rare(m.x, m.y, false);
  };
}
/* 화면: 깊이별 어두워짐 · 거품 · 촉수 둔화 표시 · 광장 포털 물결 */
{
  const baseRender = render;
  render = () => {
    baseRender();
    if (!inOcean() || !ctx) return;
    const dep = W.area.depth | 0, T = NOW;
    ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const tint = [0.0, 0.10, 0.22, 0.34][dep];
    if (tint > 0) { ctx.fillStyle = `rgba(4,20,48,${tint})`; ctx.fillRect(0, 0, VW, VH); }
    if (dep >= 2) {
      const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * (dep === 3 ? 0.22 : 0.32), VW / 2, VH / 2, Math.max(VW, VH) * 0.65);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,4,12,${dep === 3 ? 0.85 : 0.55})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    const B = OCX.bub;
    if (B.length < 26 && Math.random() < 0.25) B.push({ x: Math.random() * VW, y: VH + 10, r: 1.5 + Math.random() * 3, v: 25 + Math.random() * 40, ph: Math.random() * 6 });
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i]; b.y -= b.v / 60; if (b.y < -10) { B.splice(i, 1); continue; }
      const bx = b.x + Math.sin(T * 2 + b.ph) * 6;
      ctx.strokeStyle = 'rgba(200,240,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, b.y, b.r, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(bx - b.r * 0.4, b.y - b.r * 0.5, 1, 1);
    }
    ctx.restore();
  };
  const baseDP = drawPortal;
  drawPortal = (p, T) => {
    if (W && W.isPlaza && p.zone === 'ocean') {
      /* 바다 문: 산호빛 테두리 + 물결 */
      const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(p.x + x, p.y + y, w, h); };
      f('#3ec8e8', -32, 20, 64, 12); f('#7ee6f0', -32, 20, 64, 3);
      f(OUT, -29, -32, 58, 56); f('#2a6a8a', -26, -29, 52, 50); f('#7ee6f0', -26, -29, 52, 7);
      f('#ff7a8a', -26, -36, 6, 8); f('#ffb0a0', 20, -38, 6, 10); f('#ff5a7a', -4, -40, 8, 9);
      f(OUT, -16, -17, 32, 41); f('#0e3a5a', -13, -14, 26, 38);
      ctx.save(); ctx.strokeStyle = '#bff4ff'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = -11; i <= 11; i += 2) { const y = p.y - 6 + k * 9 + Math.sin(i * 0.5 + T * 3 + k) * 1.5; i === -11 ? ctx.moveTo(p.x + i, y) : ctx.lineTo(p.x + i, y); } ctx.stroke(); }
      ctx.restore();
    }
    baseDP(p, T);
  };
}
/* 월드맵: 푸른 심연 */
{
  const btn = a => {
    const here = W && W.id === a.id, t = bossNext[a.id], lock = !CH || CH.lv < CFG.ocean.minLv;
    const boss = t && t > NOW ? `<span style="color:#93a3b8">👑 ${Math.floor((t - NOW) / 60)}:${String(Math.ceil(t - NOW) % 60).padStart(2, '0')} 뒤</span>` : `<span style="color:var(--gold)">👑 ${BOSSES[a.boss].name}</span>`;
    return `<button class="area" data-ogo="${a.id}" style="${here ? 'border-color:var(--ice)' : ''}${lock ? ';opacity:.55' : ''}"><b style="font-size:14px">${lock ? '🔒 ' : ''}${escH(a.name)}${here ? ' · 여기' : ''}</b>
<span class="small">Lv ${a.lv[0]}~${a.lv[1]} · 🌊 심해의 진주</span><span style="font-size:11px">${boss}</span></button>`;
  };
  new MutationObserver(() => {
    const t = document.querySelector('#sh-title'), body = document.querySelector('#sh-body');
    if (!t || !body || t.textContent !== '월드맵' || body.querySelector('#ocean-zone')) return;
    const first = body.querySelector('.zone'); if (!first) return;
    const html = `<div class="zone" id="ocean-zone" style="border-color:#3ec8e888;background:linear-gradient(#0e2a3e,#0a1824)"><b style="color:#7ee6f0">🌊 푸른 심연 <span class="small">· 광장 남서쪽 · Lv${CFG.ocean.minLv} 이상 · 최고 Lv ${MAX_LV}</span></b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">${OCEAN_AREAS.map(btn).join('')}</div><div class="small" style="margin-top:6px">깊이 내려갈수록 어두워져요 · 해구의 끝 보스 근처는 <b style="color:#7ee6f0">수압</b> 주의!</div></div>`;
    const sky = body.querySelector('#sky-zone');
    if (sky) sky.insertAdjacentHTML('beforebegin', html); else first.parentElement.insertAdjacentHTML('afterbegin', html);
    body.querySelectorAll('[data-ogo]').forEach(b => b.onclick = () => {
      if (!CH || CH.lv < CFG.ocean.minLv) { toast(`🌊 푸른 심연은 Lv${CFG.ocean.minLv}부터 들어갈 수 있어요`); return; }
      try { sfx('ui'); } catch (e) {} closeSheetG(); if (!W || W.id !== b.dataset.ogo) enterArea(b.dataset.ogo);
    });
  }).observe(document.querySelector('#sh-body'), { childList: true, subtree: true });
}

/* ---------- 펫 줍기 거리: config pet.range (기존 150px 고정 → 설정값) ---------- */
{
  const petR = () => { const v = CFG.pet && CFG.pet.range; return typeof v === 'number' && v > 0 ? v : PET_RANGE; };
  PET.tick = function (dt) {
    if (!this.has() || !P || !W) { this.st = null; return; }
    if (!this.st) this.st = { x: P.x - 26, y: P.y + 4, tgt: null, face: 1, t: 0, moving: false };
    const s = this.st, R = petR(); s.t += dt;
    if (s.tgt && !W.drops.includes(s.tgt)) s.tgt = null;
    if (s.tgt && bagFull(s.tgt)) { s.tgt.petT = 0; s.tgt = null; }
    if (!s.tgt && !P.dead) {
      let best = null, bd = R;
      for (const d of W.drops) { if (d.t < 0.4 || !canTake(d) || bagFull(d)) continue; const dd = Math.hypot(d.x - P.x, d.y - P.y); if (dd < bd) { bd = dd; best = d; } }
      if (best) { s.tgt = best; best.petT = 1; }
    }
    let tx, ty, sp;
    if (s.tgt) { tx = s.tgt.x; ty = s.tgt.y; sp = 280 * Math.max(1, R / 150 * 0.75); }
    else { tx = P.x - P.face * 26; ty = P.y + 4; sp = Math.max(110, Math.hypot(tx - s.x, ty - s.y) * 4); }
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    if (d > 2) { const step = Math.min(d, sp * dt); s.x += dx / d * step; s.y += dy / d * step; if (Math.abs(dx) > 1) s.face = dx > 0 ? 1 : -1; }
    s.moving = d > 4;
    if (s.tgt && d < 12) { const t = s.tgt, i = W.drops.indexOf(t); t.petT = 0; s.tgt = null; if (i >= 0) takeDrop(i); }
    if (Math.hypot(P.x - s.x, P.y - s.y) > Math.max(420, R + 150)) { s.x = P.x - 26; s.y = P.y + 4; if (s.tgt) { s.tgt.petT = 0; s.tgt = null; } }
  };
  /* 펫 설명 문구의 "주변 150px"도 설정값으로 */
  const fix = n => { if (!n || n.nodeType !== 1) return; const r = petR(); if (r === PET_RANGE) return; const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (t.nodeValue.includes(`주변 ${PET_RANGE}px`)) t.nodeValue = t.nodeValue.split(`주변 ${PET_RANGE}px`).join(`주변 ${r}px`); };
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(fix); }).observe(document.body, { childList: true, subtree: true });
}
