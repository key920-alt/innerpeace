'use strict';
/* ====================================================================================
12/17 j.js — ① 설정(config.json) 시스템  ② 바다 지역 「푸른 심연」 Lv121~140  ③ 직업 맞춤 옵션 드랍
i.js 끝에서 불러옴. 모든 숫자 조정은 config.json에서 (없거나 잘못된 값이면 아래 기본값 사용)
==================================================================================== */

/* ---------- ① 설정 ---------- */
window.CFG = {
  xp: { lv121_130: 1.5, lv131_140: 2, lv141_150: 2, lv151_160: 2 },
  gm: { manualMinMin: 8, manualMaxMin: 12, touchGraceMs: 4000, plazaStreak: 3 },
  dg3: { gold: 8000, mats: 3 },
  castle: {
    minLv: 140,
    xk: { cs1: 2.8, cs2: 3.0, cs3: 3.3, cs4: 3.6 },
    bossGold: 15000, mobGoldPerLv: 4, stoneRate: 0.035, matRate: 0.025, matBoss: 4, accRate: 0.1, rareRate: 0.012,
    curse: { every: 4, range: 360, radius: 58, delay: 1.0, dmg: 1.3 },
  },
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
  optRoll: { core: 60, sub: 30, other: 10, boostMax: 15, rareFloor: 0.7, mainSure: true },
  jobOpts: {
    bow: { main: 'ranged', core: ['dex', 'ranged', 'crit', 'critd'], sub: ['acc', 'aspd', 'eva', 'move'] },
    sword: { main: 'melee', core: ['str', 'melee', 'critd', 'hpl'], sub: ['vit', 'crit', 'aspd', 'acc'] },
    knuckle: { main: 'melee', core: ['str', 'dex', 'melee', 'aspd'], sub: ['crit', 'critd', 'hpl', 'eva'] },
    staff: { main: 'magic', core: ['int', 'magic', 'mpl', 'critd'], sub: ['crit', 'aspd', 'vit', 'luk'] },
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
  const TABLES = ['MYTH', 'SLOT_C', 'MAC', 'GM', 'DUNGEON3', 'JOB_GUARD', 'JOB_POWER', 'JOB_HP', 'JOB_LS', 'JOB_EVA', 'LEAP', 'WEEK_PRIZE', 'ENH', 'OPTS', 'JOBS', 'WEAPONS', 'SKY_AREAS', 'OCEAN_AREAS', 'CASTLE_AREAS', 'ACCS'];
  const VARS = { SKY_RARE: v => { SKY_RARE = v; } };
  const after = () => {
    try { SLOT_C.forEach(([k, , pay]) => { const s = SLOT.SYM.find(x => x.k === k); if (s) s.pay = pay; }); } catch (e) {}
    try { for (const t in WEAPONS) { const l = WEAPONS[t].l[0], d = [MYTH.NAMES[t] || '신화 ' + l[0], Math.round(l[1] * 1.4), Math.round(l[2] * 1.4)]; WEAPONS[t].m = [d, d]; } } catch (e) {}
    try { OCEAN_AREAS.forEach(a => { const x = CFG.ocean.xk[a.id]; if (x > 0) a.xk = x; }); } catch (e) {}
    try { CASTLE_AREAS.forEach(a => { const x = CFG.castle.xk[a.id]; if (x > 0) a.xk = x; }); } catch (e) {}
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
  if (R.mainSure && J.main && OPT_BY_KEY[J.main]) keys.push(J.main);   /* 레어: 직업 주력 공격 옵션 고정 (config optRoll.mainSure) */
  else if (core.length) take(core);
  const tw = Math.max(0, R.core) + Math.max(0, R.sub) + Math.max(0, R.other) || 1;
  for (let guard = 0; keys.length < n && guard < 40; guard++) {
    const r = Math.random() * tw;
    if (!(r < R.core ? take(core) : r < R.core + R.sub ? take(sub) : take(other))) take(all);
  }
  const fl = Math.max(0, Math.min(1, typeof R.rareFloor === 'number' ? R.rareFloor : 0.45)), f = fl + (1 - fl) * (tier / 8), o = {};   /* 레어 옵션 최저 비율 (config optRoll.rareFloor) */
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
  window.RARE_DROP = rare;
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
    const html = `<div class="zone" id="ocean-zone" style="border-color:#3ec8e888;background:linear-gradient(#0e2a3e,#0a1824)"><b style="color:#7ee6f0">🌊 푸른 심연 <span class="small">· 광장 남서쪽 · Lv${CFG.ocean.minLv} 이상 · Lv 121~140</span></b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">${OCEAN_AREAS.map(btn).join('')}</div><div class="small" style="margin-top:6px">깊이 내려갈수록 어두워져요 · 해구의 끝 보스 근처는 <b style="color:#7ee6f0">수압</b> 주의!</div></div>`;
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

/* ====================================================================================
12/18 ⚔️ 그림자 결투 — 다른 유저의 "마지막 접속 때" 캐릭터(무기·옵션·악세·스탯)를 그대로 본뜬 그림자와 1:1
결투하는 사람은 수동만(오토 잠금), 그림자는 자동. 하루 도전권 · 명성 · 주간 그림자 군주. 숫자는 config.json duel
==================================================================================== */
CFG.duel = {
  minLv: 50, tickets: 5, time: 90,
  ttk: 30,          /* 양쪽 체력을 같은 배율로 늘려서, 강한 쪽이 이겨도 최소 이만큼(초)은 걸리게. 원래 수치면 1~2방에 끝나서 */
  shadowK: 1,       /* 그림자 강도(공격력) 배율 */
  fameStart: 1000, fameBase: 20, fameMin: 5, fameMax: 40, fameLose: 10, defFame: 2,
  gold: 5000, wstone: 1, sstone: 1,
  mats: [1, 2, 3], matsRatio: [1.0, 1.3],   /* 상대 전투력/내 전투력이 1.0 이상 2개, 1.3 이상 3개 */
  defStone: 1, defCap: 10, weeklyMats: 10,
};
const DUEL_ZONE = { id: 'duel', name: '그림자 결투장', emoji: '⚔️', dir: '남동', color: '#9a7aff', areas: [] };
ZONES.push(DUEL_ZONE);
PLAZA.portals.push({ x: 510, y: 950, zone: 'duel' });
PLAZA.back.duel = [470, 900];
const DUEL = { K: 1, on: false, t: 0, opp: null, S: null, my: null, list: null, claimT: 0, claimedFor: null, snapT: 0, snapJ: '', arm: 0 };
const inDuel = () => !!(W && W.area && W.area.duel);
const duelKey = () => { try { return RANK.keyOf(store.chars.indexOf(CH)); } catch (e) { return null; } };
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const weekId = (t = Date.now()) => Math.floor((t + 9 * 3600e3 - 4 * 86400e3) / 604800e3);   /* 월요일 0시(한국) 기준 */
const ticketsLeft = () => { const d = CH.duelT; return Math.max(0, CFG.duel.tickets - (d && d.d === kstDay() ? d.n | 0 : 0)); };
const MAT_KEYS = ['shard', 'core', 'pearl', 'dust'];

/* ---------- 결투 기록: 전부 내 랭킹 줄(rank/{key}/du)에 같이 저장 (DB 규칙상 새 경로 불가) ---------- */
const duRec = () => {
  const D = CFG.duel, wk = weekId();
  const r = CH.du = CH.du || { fame: D.fameStart, wk, wf: 0, win: 0, lose: 0, dw: 0, dl: 0, h: [], seen: Date.now() };
  if (r.wk !== wk) { if (r.wk === wk - 1) { r.pw = r.wk; r.pwf = r.wf | 0; } else { r.pw = wk - 1; r.pwf = 0; } r.wk = wk; r.wf = 0; }
  if (!Array.isArray(r.h)) r.h = [];
  return r;
};
const duPub = c => { const r = c.du; return JSON.parse(JSON.stringify({ fame: r.fame | 0, wk: r.wk | 0, wf: r.wf | 0, pw: r.pw | 0, pwf: r.pwf | 0, win: r.win | 0, lose: r.lose | 0, dw: r.dw | 0, dl: r.dl | 0, cw: r.cw | 0, h: (r.h || []).slice(-20) })); };
const duPush = () => { try { saveStore(); RANK.report(true); } catch (e) {} };

/* ---------- 스냅샷: 마지막 접속 때의 전투 상태 ---------- */
const shSnap = c => {
  const w = equipped(c), r = accWorn(c, 'ring'), k = accWorn(c, 'neck');
  return JSON.parse(JSON.stringify({ n: String(c.name).slice(0, 8), j: c.job, lv: c.lv | 0, h: c.hair | 0, c: c.cloth | 0, al: { ...c.alloc }, w: w || null, r: r || null, k: k || null, p: c.pet || null, po: c.petOpt || null, cls: c.cls || null, t: Date.now() }));
};
const shChar = s => {
  const c = { name: s.n, job: s.j, hair: s.h | 0, cloth: s.c | 0, lv: s.lv | 0, alloc: { str: 0, dex: 0, vit: 0, int: 0, luk: 0, ...(s.al || {}) }, inv: [], equip: 0, accs: [], ring: 0, neck: 0, pet: s.p || null, petOpt: s.po || null, cls: s.cls || null };
  if (s.w && s.w.type) { c.inv.push(s.w); c.equip = s.w.u; }
  if (s.r && s.r.key) { c.accs.push(s.r); c.ring = s.r.u; }
  if (s.k && s.k.key) { c.accs.push(s.k); c.neck = s.k.u; }
  return c;
};
const sInterval = s => s.wt.interval / (1 + Math.min(typeof ASPD_CAP === 'number' ? ASPD_CAP : 70, s.aspdBase) / 100);
const sAvg = s => (s.lo + s.hi) / 2 * (1 + Math.min(80, s.crit) / 100 * (s.critd / 100 - 1));
const sPower = s => Math.round(Math.sqrt(Math.max(1, sAvg(s) / sInterval(s)) * Math.max(1, s.hpMax)));
{
  const baseRow = RANK.row.bind(RANK);
  RANK.row = c => { const r = baseRow(c); if (c === CH) { try { r.sh = shSnap(c); if (c.du) r.du = duPub(c); } catch (e) {} } return r; };
  /* 장비를 바꾸면 30초 안에 스냅샷만 따로 갱신 */
  setInterval(() => {
    try {
      if (!MP.on || !MP.db || !CH || inDuel()) return;
      const key = duelKey(); if (!key) return;
      const s = shSnap(CH), j = JSON.stringify({ ...s, t: 0 });
      if (j === DUEL.snapJ) return;
      DUEL.snapJ = j; RANK.report(true);
    } catch (e) {}
  }, 30000);
}
/* 결투 중엔 양쪽 체력이 같은 배율 */
{
  const baseCalcD = calc;
  calc = c => { const r = baseCalcD(c); if (c === CH && inDuel() && DUEL.K > 1) r.hpMax = Math.round(r.hpMax * DUEL.K); return r; };
}

/* ---------- 결투장 ---------- */
const DUEL_HUD = document.createElement('div');
DUEL_HUD.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(116px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,10,27,.9);border:2px solid #9a7aff;font-size:13px;font-weight:900;color:#d8c8ff;white-space:nowrap;pointer-events:none;display:none;z-index:4';
document.querySelector('#s-game').appendChild(DUEL_HUD);
const DUEL_QUIT = document.createElement('button');
DUEL_QUIT.textContent = '🏳️ 포기';
DUEL_QUIT.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(150px + env(safe-area-inset-top));padding:4px 12px;background:rgba(13,10,27,.9);border:2px solid #93a3b8;font-size:12px;font-weight:900;color:#e3eaf5;display:none;z-index:4';
document.querySelector('#s-game').appendChild(DUEL_QUIT);
DUEL_QUIT.addEventListener('pointerdown', e => e.stopPropagation());
DUEL_QUIT.addEventListener('click', e => {
  e.stopPropagation(); if (!DUEL.on) return;
  if (NOW > DUEL.arm) { DUEL.arm = NOW + 3; DUEL_QUIT.textContent = '한 번 더 누르면 포기(패배)'; DUEL_QUIT.style.borderColor = '#ff6a6a'; return; }
  duelEnd(false, '포기');
});
const duelUi = on => { DUEL_HUD.style.display = on ? 'block' : 'none'; DUEL_QUIT.style.display = on ? 'block' : 'none'; DUEL.arm = 0; DUEL_QUIT.textContent = '🏳️ 포기'; DUEL_QUIT.style.borderColor = '#93a3b8'; };
const darkSpr = sp => {
  const cw = sp.c.width, ch = sp.c.height, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.drawImage(sp.c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(28,8,58,0.45)'; x.fillRect(0, 0, cw, ch);
  return { c, white: sp.white, w: sp.w, h: sp.h };
};
const ensureDuelArea = () => {
  const id = 'du_' + (MP.pid || 'solo');
  if (!AREAS[id]) { const a = { id, name: '그림자 결투장', lv: [1, 1], tiers: [1, 1], mobs: ['batV'], zone: DUEL_ZONE, idx: 0, duel: true }; AREAS[id] = a; DUEL_ZONE.areas = [a, a]; }
  return id;
};
const shRoll = (m, mult) => {
  const s = m.S; let d = (s.lo + Math.random() * (s.hi - s.lo)) * mult * Math.max(0.1, CFG.duel.shadowK);
  const crit = Math.random() * 100 < s.crit; if (crit) d *= s.critd / 100;
  return { d: Math.max(1, Math.round(d)), crit };
};
function duelStart(o) {
  /* o = { key, sh, rec } */
  if (!CH || DUEL.on) return;
  const D = CFG.duel;
  if (CH.lv < D.minLv) { toast(`⚔️ 그림자 결투는 Lv${D.minLv}부터예요`); return; }
  if (ticketsLeft() <= 0) { toast('⚔️ 오늘 도전권을 다 썼어요 (자정에 다시 채워져요)'); return; }
  const sc = shChar(o.sh), S2 = calc(sc);
  CH.duelT = { d: kstDay(), n: (CH.duelT && CH.duelT.d === kstDay() ? CH.duelT.n | 0 : 0) + 1 }; saveStore();
  try { closeSheetG(); } catch (e) {}
  try { setAuto(false, true); } catch (e) {}
  DUEL.my = { S: calc(CH), fame: o.myFame || D.fameStart };
  /* 체력 배율: 서로의 초당 피해(상대 방어·회피 반영)로 계산, 양쪽 같은 배율 → 유불리는 그대로 */
  const eff = (a, b, jb) => sAvg(a) / sInterval(a) * (1 - (JOB_GUARD[jb] || 0)) * (1 - Math.min(40, b.eva || 0) / 100);
  const myS = DUEL.my.S, myDps = eff(myS, S2, CH.job), opDps = eff(S2, myS, sc.job) * Math.max(0.1, D.shadowK);
  DUEL.K = Math.max(1, Math.min(5000, Math.max(0, D.ttk) * Math.max(opDps / Math.max(1, myS.hpMax), myDps / Math.max(1, S2.hpMax))));
  enterArea(ensureDuelArea());
  refreshStats(); P.hp = S.hpMax; P.mp = S.mpMax;
  P.x = W.w / 2; P.y = W.h / 2 + 170;
  const x = W.w / 2, y = P.y - 230, hp = Math.round(S2.hpMax * DUEL.K);
  const m = { id: SYNC.newId(), key: 'shadow', name: `${o.sh.n}의 그림자`, spr: darkSpr(charSprite(sc.job, sc.hair % HAIRS.length, sc.cloth % CLOTHS.length)), x, y, lv: sc.lv, hp, max: hp,
    atk: Math.round(sAvg(S2) * Math.max(0.1, D.shadowK)), exp: 0, speed: 100 * S2.move * 0.95, scale: 3, r: 16, atkT: 99, hitT: 0, stunU: 0, aggro: true, wanderT: 1, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: 0,
    boss: true, tw: true, slamT: 999, slamEvery: 999, shadow: sc.job, S: S2, sAtk: 1.2, skT: 4 + Math.random() * 2, leapCd: 1 };
  W.mobs = [m]; W.boss = m;
  DUEL.on = true; DUEL.t = D.time; DUEL.opp = { key: o.key, n: o.sh.n, j: o.sh.j, lv: o.sh.lv, fame: (o.rec && o.rec.fame) || D.fameStart, power: sPower(S2) };
  duelUi(true);
  addFx('ring', x, y, { r: 80, col: '#9a7aff', thick: true });
  try { sfx('boss'); } catch (e) {}
  log(`⚔️ 그림자 결투 시작! ${D.time}초 안에 ${josa(m.name, '을', '를')} 쓰러뜨리세요 (수동 전투)`, 'cyan');
}
/* 그림자 AI: 직업별 기본 공격 + 도약 + 기술 */
function shadowTick(m, dt, d, p0) {
  const s = m.S, job = m.shadow, ranged = s.wt.kind !== 'melee', rng = JOBS[job].range;
  m.atkT = 99;
  if (ranged && p0 && d < rng * 0.65) {   /* 원거리: 거리 벌리기 */
    const a = Math.atan2(m.y - P.y, m.x - P.x);
    m.x = clamp(p0[0] + Math.cos(a) * m.speed * dt, 30, W.w - 30); m.y = clamp(p0[1] + Math.sin(a) * m.speed * dt, 100, W.h - 40); m.face = P.x >= m.x ? 1 : -1;
  }
  m.sAtk -= dt; m.skT -= dt; m.leapCd -= dt;
  /* 근접 도약 (플레이어와 같은 규칙: 50~150 거리, 2초마다) */
  if (!ranged && m.leapCd <= 0 && d > Math.max(50, rng + 8) && d <= 150) {
    m.leapCd = 2; const a = Math.atan2(P.y - m.y, P.x - m.x);
    m.mdash = { vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, t: Math.max(0.05, (d - rng) / 900), hit: true, k: 0 };
  }
  if (m.sAtk <= 0 && d <= rng + m.r + 10) {
    m.sAtk = sInterval(s); m.face = P.x >= m.x ? 1 : -1;
    if (ranged) { const { d: dmg } = shRoll(m, 1); shootE(m, dmg); }
    else {
      const { d: dmg, crit } = shRoll(m, 1), hp0 = P.hp;
      addFx('slash', (P.x + m.x) / 2, (P.y + m.y) / 2 - 18, { a: Math.atan2(P.y - m.y, P.x - m.x), fist: job === 'fighter', big: crit });
      hurtPlayer(dmg, m);
      const dealt = Math.max(0, hp0 - P.hp); if (s.hpl && dealt > 0) m.hp = Math.min(m.max, m.hp + dmg * s.hpl / 100 * 0.25);
    }
  }
  if (m.skT <= 0) {
    if (job === 'sword') { m.skT = 6; tele(m, m.x, m.y, 78, 0.7, shRoll(m, 2.2).d, '#e6f0ff', '회전 베기!'); }
    else if (job === 'fighter') {
      if (d < 90) { m.skT = 5; addText(m.x, m.y - m.spr.h * m.scale - 10, '연타!', 'warn'); for (let k = 0; k < 3; k++) W.timers.push({ t: 0.25 + k * 0.22, fn: () => { if (!m.dead && P && !P.dead && Math.hypot(P.x - m.x, P.y - m.y) < 80) { hurtPlayer(shRoll(m, 0.9).d, m); addFx('slash', P.x, P.y - 18, { a: 0, fist: true }); } } }); }
      else m.skT = 0.5;
    } else if (job === 'archer') {
      m.skT = 6; addText(m.x, m.y - m.spr.h * m.scale - 10, '연발!', 'warn');
      for (let k = -1; k <= 1; k++) { const a = Math.atan2(P.y - 20 - (m.y - 20), P.x - m.x) + k * 0.16; (W.eprojs = W.eprojs || []).push({ x: m.x, y: m.y - 20, a, sp: 320, atk: shRoll(m, 1.3).d, life: 1.6, src: m }); }
      try { sfx('bow'); } catch (e) {}
    } else if (job === 'mage') { m.skT = 5; tele(m, P.x, P.y, 62, 0.9, shRoll(m, 2.6).d, '#b48cff', '마법 폭발!'); }
  }
}
function duelEnd(win, why) {
  if (!DUEL.on) return;
  DUEL.on = false; duelUi(false);
  const D = CFG.duel, o = DUEL.opp, key = duelKey(), myS = DUEL.my.S, myP = sPower(myS);
  let gain = 0;
  const msg = [];
  if (win) {
    gain = Math.round(Math.max(D.fameMin, Math.min(D.fameMax, D.fameBase * (1 + (o.fame - DUEL.my.fame) / 400))));
    ECON.addGold(D.gold);
    store.wstones = (store.wstones | 0) + (D.wstone | 0); store.stones = (store.stones | 0) + (D.sstone | 0);
    const ratio = o.power / Math.max(1, myP), n = ratio >= D.matsRatio[1] ? D.mats[2] : ratio >= D.matsRatio[0] ? D.mats[1] : D.mats[0];
    const got = {};
    for (let i = 0; i < n; i++) { const k = MAT_KEYS[Math.floor(Math.random() * 4)]; addMat(k, 1); got[k] = (got[k] || 0) + 1; }
    saveStore();
    msg.push(`명성 +${gain}`, `💰 ${fmtG(D.gold)}`, `💎 강화석 ${(D.wstone | 0) + (D.sstone | 0)}`, Object.entries(got).map(([k, v]) => `${MATS[k]} ${v}`).join(', '));
    twToast(`🏆 그림자 결투 승리! (명성 +${gain})`); sfx('level'); shake(6, 0.25);
    log(`🏆 ${o.n}의 그림자에게 승리! ${msg.join(' · ')}`, 'gold');
    if (o.power > myP * 1.3) try { sysSay(`⚔️ ${CH.name}님이 ${o.n}의 그림자를 쓰러뜨렸어요!`); } catch (e) {}
  } else {
    gain = -Math.abs(D.fameLose | 0);
    twToast(`⚔️ 그림자 결투 패배 (${why}) · 명성 ${gain}`);
    log(`⚔️ ${o.n}의 그림자에게 패배 (${why}) · 명성 ${gain}`, 'cyan');
  }
  /* 기록: 내 명성 + 상대 방어 기록(내 줄의 h에 남기면 상대가 접속할 때 읽어감) */
  {
    const r = duRec();
    r.fame = Math.max(0, (r.fame | 0) + gain); if (gain > 0) r.wf = (r.wf | 0) + gain;
    if (win) r.win = (r.win | 0) + 1; else r.lose = (r.lose | 0) + 1;
    if (o.key && o.key !== key) { r.h.push({ k: o.key, w: win ? 1 : 0, t: Date.now() }); r.h = r.h.slice(-20); }
    duPush();
  }
  const w = W;
  if (!P.dead) w.timers.push({ t: 2.2, fn: () => { if (W === w) { enterArea('plaza', PLAZA.back.duel); refreshStats(); } } });
}
function duelTick(dt) {
  if (!DUEL.on) return;
  if (!inDuel()) { duelEnd(false, '이탈'); refreshStats(); return; }
  if (P.dead) { duelEnd(false, '쓰러짐'); return; }
  const m = W.mobs.find(x => x.shadow);
  if (!m || m.dead) { duelEnd(true, ''); return; }
  DUEL.t -= dt;
  if (DUEL.t <= 0) { duelEnd(false, '시간 초과'); return; }
  const s = Math.max(0, Math.ceil(DUEL.t));
  DUEL_HUD.textContent = `⚔️ ${m.name} · ${Math.max(0, Math.round(m.hp / m.max * 100))}% · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  DUEL_HUD.style.borderColor = DUEL.t < 15 ? '#ff6a6a' : '#9a7aff';
  if (DUEL.arm && NOW > DUEL.arm) { DUEL.arm = 0; DUEL_QUIT.textContent = '🏳️ 포기'; DUEL_QUIT.style.borderColor = '#93a3b8'; }
}
{
  const baseUpdD = update;
  update = dt => { baseUpdD(dt); if (P && W) duelTick(dt); };
  const baseMobsD = updateMobs;
  updateMobs = dt => {
    if (!inDuel()) return baseMobsD(dt);
    const pre = new Map(); for (const m of W.mobs) if (m.shadow && !m.dead) pre.set(m, [m.x, m.y]);
    baseMobsD(dt);
    if (!P || P.dead) return;
    for (const m of W.mobs) if (m.shadow && !m.dead && !(m.stunU > NOW)) shadowTick(m, dt, Math.hypot(P.x - m.x, P.y - m.y), pre.get(m));
  };
  /* 그림자의 회피 · 직업 방어(가드)도 그대로 */
  const baseHitD = hitMob;
  hitMob = (m, mult, o) => {
    if (!m || !m.shadow || m.dead) return baseHitD(m, mult, o);
    if (Math.random() * 100 < (m.S.eva || 0)) { addText(m.x, m.y - m.spr.h * m.scale - 4, '회피', 'miss'); return; }
    const hp0 = m.hp; baseHitD(m, mult, o);
    const g = JOB_GUARD[m.shadow] || 0; if (g > 0 && !m.dead && m.hp < hp0) m.hp += (hp0 - m.hp) * g;
  };
  const baseKillD = killMob;
  killMob = m => {
    if (m && m.shadow) {
      m.dead = true; m.hp = 0; addFx('poof', m.x, m.y - 20, { big: true }); addFx('ring', m.x, m.y, { r: 70, col: '#9a7aff', thick: true });
      W.mobs = W.mobs.filter(x => x !== m); if (W.boss === m) W.boss = null; return;
    }
    return baseKillD(m);
  };
  /* 결투 중 물약 금지 (수동·자동 물약 모두) */
  const baseUse = ECON.use.bind(ECON);
  ECON.use = (k, auto) => { if (inDuel() && DUEL.on) { if (!auto && NOW > (DUEL.potT || 0)) { DUEL.potT = NOW + 1; toast('⚔️ 그림자 결투 중엔 물약을 쓸 수 없어요'); } return false; } return baseUse(k, auto); };
  /* 결투는 수동만 */
  const baseAuto = window.setAuto;
  window.setAuto = (on, silent) => { if (on && inDuel()) { toast('⚔️ 그림자 결투는 직접 싸워야 해요 (오토 불가)'); return; } return baseAuto(on, silent); };
  const baseGmD = gmCheck;
  gmCheck = sus => { if (inDuel()) return; return baseGmD(sus); };
  const baseEnterD = enterArea;
  enterArea = (id, at) => {
    if (/^du_/.test(id) && !AREAS[id]) id = 'plaza';
    const was = inDuel(), r = baseEnterD(id, at);
    if (W && W.area && W.area.duel) { W.portals = []; W.mobs = []; W.boss = null; W.timers = []; W.pendingSpawn = 0; W.eprojs = []; }
    else if (was) { DUEL.K = 1; refreshStats(); if (P) P.hp = Math.min(P.hp, S.hpMax); }   /* 결투장 밖에선 원래 체력 */
    return r;
  };
}
/* 결투장 바닥 */
{
  const baseMapD = buildAreaMap;
  buildAreaMap = area => {
    if (!area || !area.duel) return baseMapD(area);
    const Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng('duel-arena');
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const t = ((xx >> 3) + (yy >> 3)) & 1; px(R() < 0.05 ? '#2a2444' : t ? '#1c1830' : '#211c38', xx, yy); }
    const cx = Wd / 2, cy = H / 2;
    for (let a = 0; a < 6.283; a += 0.01) { px('#9a7aff', cx + Math.cos(a) * 70, cy + Math.sin(a) * 46); px('#4a3a7a', cx + Math.cos(a) * 66, cy + Math.sin(a) * 43); }
    for (let k = 0; k < 8; k++) { const a = k * 0.785, ex = cx + Math.cos(a) * 84, ey = cy + Math.sin(a) * 56; px(OUT, ex - 3, ey - 12, 7, 15); px('#3a2f5a', ex - 2, ey - 11, 5, 13); px('#c8a8ff', ex - 1, ey - 14, 3, 3); }
    for (let i = 0; i < 120; i++) px(['#9a7aff', '#d8c8ff', '#5a4a9a'][R() * 3 | 0], R() * Wd, R() * H);
    return c;
  };
  const baseDPD = drawPortal;
  drawPortal = (p, T) => {
    if (W && W.isPlaza && p.zone === 'duel') {
      const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(p.x + x, p.y + y, w, h); };
      f('#2a2444', -32, 20, 64, 12); f(OUT, -29, -34, 58, 58); f('#3a2f5a', -26, -31, 52, 52); f('#9a7aff', -26, -31, 52, 6);
      f('#d8c8ff', -30, -40, 8, 8); f('#d8c8ff', 22, -40, 8, 8);
      f(OUT, -16, -19, 32, 43); f('#0e0a1c', -13, -16, 26, 40);
      const g = 0.5 + 0.5 * Math.sin(T * 3); ctx.save(); ctx.globalAlpha = 0.5 + g * 0.4; f('#6a4aaa', -6, -6, 4, 4); f('#6a4aaa', 3, -6, 4, 4); ctx.restore();
    }
    baseDPD(p, T);
  };
  const baseChooserD = window.openPortalChooser;
  window.openPortalChooser = z => z === 'duel' ? openDuel() : baseChooserD(z);
}
/* ---------- 화면: 상대 목록 ---------- */
DUEL.fetch = async () => {
  const rank = (await MP.db.ref('rank').once('value')).val() || {};
  DUEL.rank = rank;
  const me = duelKey();
  return Object.entries(rank).filter(([k, v]) => v && v.sh && v.sh.j && JOBS[v.sh.j]).map(([key, v]) => ({ key, sh: v.sh, rec: key === me && CH.du ? duPub(CH) : (v.du || {}) }));
};
const recWeekFame = (rec, wk) => rec.wk === wk ? rec.wf | 0 : rec.pw === wk ? rec.pwf | 0 : 0;
const champOf = (list, wk) => { let best = null, bf = 0; for (const o of list) { const f = recWeekFame(o.rec, wk); if (f > bf) { bf = f; best = o; } } return best; };
async function openDuel() {
  if (!CH) return;
  const D = CFG.duel;
  if (CH.lv < D.minLv) { openSheetG('⚔️ 그림자 결투장', `<div class="card" style="gap:8px;border-color:#9a7aff"><b>⚔️ 그림자 결투장</b><div class="small">Lv${D.minLv}부터 도전할 수 있어요. 지금 Lv ${CH.lv}.</div></div>`); return; }
  if (!MP.on || !MP.db) { openSheetG('⚔️ 그림자 결투장', `<div class="card" style="gap:8px;border-color:#9a7aff"><b>⚔️ 그림자 결투장</b><div class="small">다른 유저의 그림자와 싸우려면 온라인 접속이 필요해요.</div></div>`); return; }
  openSheetG('⚔️ 그림자 결투장', '<div class="small" style="padding:12px">그림자들을 불러오는 중…</div>');
  let list; try { list = await DUEL.fetch(); } catch (e) { list = null; }
  if (!document.querySelector('#sh-title') || document.querySelector('#sh-title').textContent !== '⚔️ 그림자 결투장') return;
  if (!list) { document.querySelector('#sh-body').innerHTML = '<div class="small" style="padding:12px">불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</div>'; return; }
  const me = duelKey();
  if (me && !list.some(o => o.key === me)) { duRec(); list.push({ key: me, sh: shSnap(CH), rec: duPub(CH) }); DUEL.snapJ = ''; duPush(); }
  renderDuel(list);
}
function renderDuel(list) {
  const D = CFG.duel, me = duelKey(), wk = weekId(), mine = CH.du ? duPub(CH) : {};
  const myFame = mine.fame == null ? D.fameStart : mine.fame, champ = champOf(list, wk - 1);
  const fameOf = o => (o.rec.fame == null ? D.fameStart : o.rec.fame);
  list.sort((a, b) => fameOf(b) - fameOf(a) || (b.sh.lv | 0) - (a.sh.lv | 0));
  const myP = sPower(calc(CH)), left = ticketsLeft(), rankNo = list.findIndex(o => o.key === me) + 1;
  const row = o => {
    const s = calc(shChar(o.sh)), pw = sPower(s), w = o.sh.w, isMe = o.key === me, r = pw / Math.max(1, myP);
    const col = r >= D.matsRatio[1] ? '#ff8a8a' : r >= D.matsRatio[0] ? '#ffd65c' : '#9fe8a8';
    const wn = w ? escH(itemName(w)) : '맨손';
    return `<div class="plate" style="padding:8px 10px;display:flex;gap:8px;align-items:center;${isMe ? 'border-color:#9a7aff' : ''}">
<div style="flex:1;min-width:0"><b style="font-size:14px">${champ && champ.key === o.key ? '👑 ' : ''}${escH(o.sh.n)}</b> <span class="small">${JOBS[o.sh.j].name} · Lv ${o.sh.lv | 0}</span>
<div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">⚔️ ${wn}</div>
<div class="small">🏅 명성 <b>${fameOf(o)}</b></div></div>
${isMe ? '<span class="small" style="color:#9a7aff">나</span>' : `<button class="btn${left > 0 ? ' pri' : ''}" data-duel="${escH(o.key)}" style="min-height:40px;padding:0 12px" ${left > 0 ? '' : 'disabled'}>도전</button>`}</div>`;
  };
  const html = `<div class="card" style="gap:6px;border-color:#9a7aff;background:linear-gradient(#1c1830,#0e0a1c)">
<b style="font-size:15px;color:#d8c8ff">⚔️ 그림자 결투</b>
<div class="small">다른 유저가 <b>마지막으로 접속했을 때</b>의 무기·옵션·악세서리·스탯을 그대로 본뜬 그림자와 싸워요. 결투는 <b>수동 전투</b>만 · ${D.time}초 · 이기면 명성·골드·강화석·신화 재료</div>
<div class="small">🏅 내 명성 <b>${myFame}</b>${rankNo ? ` · ${rankNo}위` : ''} · 이번 주 +${recWeekFame(mine, wk)}</div>
<div class="small">🎟️ 오늘 남은 도전 <b style="color:${left ? '#9fe8a8' : '#ff8a8a'}">${left}/${D.tickets}</b> · 👑 지난주 그림자 군주: <b>${champ ? escH(champ.sh.n) : '없음'}</b></div>
<div class="small" style="color:#93a3b8">강한 상대를 이길수록 명성·재료를 더 받아요</div></div>
<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${list.length ? list.map(row).join('') : '<div class="plate small" style="padding:12px">아직 그림자가 없어요. 유저들이 접속하면 생겨요.</div>'}</div>
${(() => { const rk = DUEL.rank || {}, ks = Object.keys(rk).filter(k => rk[k] && !rk[k].sh && rk[k].n && (rk[k].lv | 0) >= 10).sort((a, b) => (rk[b].lv | 0) - (rk[a].lv | 0));
  return ks.length ? `<div class="small" style="margin:12px 2px 6px;color:#93a3b8">👻 아직 그림자가 없는 유저 (다음 접속 때 생겨요)</div><div class="small" style="display:flex;flex-wrap:wrap;gap:6px">${ks.map(k => `<span class="plate" style="padding:4px 8px;opacity:.6">${escH(rk[k].n)} · Lv ${rk[k].lv | 0}</span>`).join('')}</div>` : ''; })()}`;
  document.querySelector('#sh-body').innerHTML = html;
  document.querySelectorAll('[data-duel]').forEach(b => b.onclick = () => {
    const o = list.find(x => x.key === b.dataset.duel); if (!o) return;
    try { sfx('ui'); } catch (e) {}
    duelStart({ key: o.key, sh: o.sh, rec: o.rec, myFame });
  });
}
/* ---------- 접속하면: 내 그림자 방어 기록 · 지난주 그림자 군주 보상 ---------- */
async function duelClaim() {
  const D = CFG.duel, key = duelKey(); if (!key) return;
  const rank = (await MP.db.ref('rank').once('value')).val() || {};
  const r = duRec(), seen = r.seen || 0; let dw = 0, dl = 0, mx = seen;
  for (const k in rank) {
    if (k === key) continue; const h = rank[k] && rank[k].du && rank[k].du.h; if (!Array.isArray(h)) continue;
    for (const e of h) if (e && e.k === key && e.t > seen) { if (e.w) dl++; else dw++; if (e.t > mx) mx = e.t; }
  }
  let dirty = false;
  if (dw + dl) {
    r.seen = mx; r.dw = (r.dw | 0) + dw; r.dl = (r.dl | 0) + dl; r.fame = (r.fame | 0) + dw * (D.defFame | 0); dirty = true;
    const st = Math.min(D.defCap, dw * (D.defStone | 0));
    for (let i = 0; i < st; i++) { if (Math.random() < 0.5) store.wstones = (store.wstones | 0) + 1; else store.stones = (store.stones | 0) + 1; }
    twToast(`🛡️ 내 그림자 방어: 승리 ${dw} · 패배 ${dl}`);
    log(`🛡️ 그림자 결투 방어 기록: 승리 ${dw} · 패배 ${dl}${st ? ` · 💎 강화석 ${st}개` : ''}`, 'gold');
  }
  /* 지난주 1위 */
  const prev = weekId() - 1; let best = null, bf = 0;
  for (const k in rank) { const du = k === key ? duPub(CH) : (rank[k] && rank[k].du); if (!du) continue; const f = recWeekFame(du, prev); if (f > bf) { bf = f; best = k; } }
  if (best === key && (r.cw | 0) !== prev) {
    r.cw = prev; dirty = true;
    MAT_KEYS.forEach(k => addMat(k, D.weeklyMats | 0)); CH.title = '그림자 군주';
    twToast('👑 지난주 그림자 군주! 신화 재료 4종 ×' + D.weeklyMats); sfx('boss');
    try { sysSay(`👑 ${CH.name}님이 지난주 그림자 군주가 되었어요!`); } catch (e) {}
  }
  if (dirty) duPush();
}
setInterval(() => {
  try {
    if (!CH || !MP.on || !MP.db || !running) return;
    if (DUEL.claimedFor === CH && Date.now() - DUEL.claimT < 600000) return;
    DUEL.claimedFor = CH; DUEL.claimT = Date.now();
    duelClaim().catch(() => {});
  } catch (e) {}
}, 8000);

/* ====================================================================================
12/28 💀 망자의 성 Lv141~160 (만렙 160) — 바다와 같은 구조. 숫자는 config.json castle
==================================================================================== */
Object.assign(SPR, {
  wraith: [
    '...OOOOOO...',
    '..OHHHHHHO..',
    '.OHHDDDDHHO.',
    '.OHDEDDEDHO.',
    '.OHDDDDDDHO.',
    'OHHHDDDDHHHO',
    'OHLHHHHHHLHO',
    'OHHHHHHHHHHO',
    '.OHHHHHHHHO.',
    '.OHOHHOHHOO.',
    '..O.OO.OO...',
  ],
  zombie: [
    '..OOOOO...',
    '.OSSSSSO..',
    '.OSESESO..',
    '.OSSSSSO..',
    '..OSMSO...',
    '.OOCCCCOO.',
    'OSOCCCCOSO',
    'OSOCCCCO.O',
    '..OCCCCO..',
    '..OLOOLO..',
    '..OLO.OLO.',
    '..OO..OO..',
  ],
  dknight: [
    '....OOOOO.....',
    '...OAAAAAO....',
    '...OAEAEAO..O.',
    '...OAAAAAO.OSO',
    '..OOOAAAOOOOSO',
    '.OAAOAAAOAAOSO',
    '.OAOAAAAAOAOSO',
    '.OAOAAHAAOAOSO',
    '..OOAAAAAOOOSO',
    '...OAAAAAO.OYO',
    '...OAAOAAO.OO.',
    '...OAO.OAO....',
    '...OOO.OOO....',
  ],
  lich: [
    '..Y.Y.Y.Y....',
    '..YYYYYYY....',
    '..OWWWWWO..G.',
    '..OWEWEWO.OGO',
    '..OWWWWWO..O.',
    '.OOHHHHHOO.O.',
    'OHHHHHHHHHOO.',
    'OHHDHHHDHHHO.',
    'OHHDHHHDHHOO.',
    '.OHHHHHHHO.O.',
    '.OHHHHHHHO.O.',
    'OHHHHHHHHHOO.',
    'OOOOOOOOOOO..',
  ],
});
Object.assign(MOBPAL, {
  zombieA: { S: '#8aa07a', E: '#ff4a4a', M: '#3a2a2a', C: '#5a4a6a', L: '#4a3a3a' },
  skelA: { W: '#d8d0bc', E: '#7effa0', A: '#3a4a3a', S: '#9aa49a' },
  wraithA: { H: '#7a8aa8', D: '#1a1a2a', E: '#9fe8ff', L: '#b4c4e0' },
  skelK: { W: '#e8e2d0', E: '#ffd65c', A: '#5a3a2a', S: '#c8a06a' },
  gargoyle: { W: '#8a8a94', B: '#4a4a56', E: '#ff5a3a' },
  vampBat: { W: '#c83a5a', B: '#3a0a1a', E: '#ffe680' },
  dknightA: { A: '#3a3a4e', E: '#ff3a3a', H: '#8a2a3a', S: '#c4ccd8', Y: '#6a5a3a' },
  wraithB: { H: '#e6e6f0', D: '#2a0a14', E: '#ff3a5a', L: '#ffffff' },
  lichA: { Y: '#9a8a5a', W: '#d8d0bc', E: '#7effe0', G: '#7effe0', H: '#2a3a4a', D: '#4a6a6a' },
  gravekeeper: { R: '#6a6a5a', L: '#d8d0bc', E: '#7effa0' },
  banshee: { H: '#f0f0ff', D: '#3a0a1a', E: '#ff2a4a', L: '#ffd0e0' },
  lichKing: { Y: '#ffd65c', W: '#f0e8d0', E: '#ff3aff', G: '#ff6aff', H: '#3a1a4a', D: '#8a3aaa' },
  deathLord: { A: '#141420', E: '#ff2a2a', H: '#5a0a1a', S: '#e0e6f0', Y: '#c8a03a' },
});
Object.assign(MOB_SHAPE, { zombieA: 'zombie', skelA: 'skel', wraithA: 'wraith', skelK: 'skel', gargoyle: 'bat', vampBat: 'bat', dknightA: 'dknight', wraithB: 'wraith', lichA: 'lich', gravekeeper: 'golem', banshee: 'wraith', lichKing: 'lich', deathLord: 'dknight' });
Object.assign(MOBS, {
  zombieA: { name: '썩은 망자', sprite: 'zombieA', speed: 26 },
  skelA: { name: '해골 병사', sprite: 'skelA', speed: 44 },
  wraithA: { name: '떠도는 망령', sprite: 'wraithA', speed: 40, fly: true },
  skelK: { name: '해골 궁수', sprite: 'skelK', speed: 36 },
  gargoyle: { name: '석상 가고일', sprite: 'gargoyle', speed: 58, fly: true },
  vampBat: { name: '흡혈 박쥐', sprite: 'vampBat', speed: 70, fly: true },
  dknightA: { name: '죽음의 기사', sprite: 'dknightA', speed: 34 },
  wraithB: { name: '통곡하는 망령', sprite: 'wraithB', speed: 42, fly: true },
  lichA: { name: '리치 사도', sprite: 'lichA', speed: 32 },
});
Object.assign(BOSSES, {
  gravekeeper: { name: '묘지기 거인', sprite: 'gravekeeper', speed: 26 },
  banshee: { name: '통곡의 밴시', sprite: 'banshee', speed: 40, fly: true },
  lichKing: { name: '리치 왕 모르가스', sprite: 'lichKing', speed: 32 },
  deathLord: { name: '죽음의 군주', sprite: 'deathLord', speed: 40 },
});
Object.assign(ACCS, {
  gravekeeper: { name: '묘지기의 반지', slot: 'ring', main: ['hpl', 4, 8], color: '#9aa47a' },
  banshee: { name: '밴시의 목걸이', slot: 'neck', main: ['eva', 5, 9], color: '#ffd0e0' },
  lichKing: { name: '리치 왕의 반지', slot: 'ring', main: ['critd', 20, 35], color: '#ff6aff' },
  deathLord: { name: '군주의 목걸이', slot: 'neck', main: ['crit', 8, 13], color: '#ff2a2a' },
});
ACC_KEYS.push('gravekeeper', 'banshee', 'lichKing', 'deathLord');
const CASTLE_ZONE = { id: 'castle', name: '망자의 성', emoji: '💀', dir: '서', color: '#b48cff', areas: [] };
const CASTLE_AREAS = [
  { id: 'cs1', name: '망자의 묘지', lv: [141, 145], mobs: ['zombieA', 'skelA', 'wraithA'], boss: 'gravekeeper', theme: 'cs0', xk: 2.8 },
  { id: 'cs2', name: '저주받은 성벽', lv: [146, 150], mobs: ['skelK', 'gargoyle', 'zombieA'], boss: 'banshee', theme: 'cs1', xk: 3.0 },
  { id: 'cs3', name: '피의 대전당', lv: [151, 155], mobs: ['vampBat', 'dknightA', 'wraithB'], boss: 'lichKing', theme: 'cs2', xk: 3.3 },
  { id: 'cs4', name: '죽음의 왕좌', lv: [156, 160], mobs: ['lichA', 'dknightA', 'wraithB'], boss: 'deathLord', theme: 'cs3', xk: 3.6 },
];
CASTLE_AREAS.forEach((a, i) => {
  a.tiers = [8, 8]; a.castle = true; a.depth = i; a.last = i === CASTLE_AREAS.length - 1; a.idx = 0;
  const z = { id: 'castle', name: '망자의 성', emoji: '💀', dir: '서', color: '#b48cff', areas: [a, CASTLE_AREAS[i + 1] || a] };
  a.zone = z; AREAS[a.id] = a; CASTLE_ZONE.areas.push(a);
});
ZONES.push(CASTLE_ZONE);
PLAZA.portals.push({ x: 90, y: 950, zone: 'castle' });
PLAZA.back.castle = [130, 900];
const inCastle = () => !!(W && W.area && W.area.castle);
const CASTLE_MOBS = { zombieA: { hp: 1.5, r: 15 }, skelA: { hp: 1 }, wraithA: { hp: 0.9 }, skelK: { hp: 0.9 }, gargoyle: { hp: 1.2 }, vampBat: { hp: 0.8 }, dknightA: { hp: 1.6, r: 16 }, wraithB: { hp: 1 }, lichA: { hp: 1 } };
const CASTLE_BOSSES = ['gravekeeper', 'banshee', 'lichKing', 'deathLord'];
const castleXk = () => (W && W.area && W.area.xk) || 2.8;
const CSX = { cuT: 3, ash: [] };
{
  const baseBM = buildMob;
  buildMob = (key, lv, x, y) => {
    const m = baseBM(key, lv, x, y), d = CASTLE_MOBS[key];
    if (!d) return m;
    m.hp = m.max = Math.round(voidHp(lv) * d.hp); m.atk = voidAtk(lv); m.exp = Math.round(F.mobExp(95) * castleXk() * (d.exp || 1));
    if (d.r) m.r = d.r;
    m.oT = 1 + Math.random() * 2.5; m.shotT = 1 + Math.random() * 2;
    return m;
  };
  const baseSB = spawnBoss;
  spawnBoss = () => {
    baseSB();
    const b = W.boss; if (!b || !CASTLE_BOSSES.includes(b.key)) return;
    b.hp = b.max = fieldBossHp(b.lv); b.atk = voidAtk(b.lv) * 2; b.exp = Math.round(F.mobExp(95) * castleXk() * 30);
    b.slamEvery = 7; b.slamT = 6; b.pA = 4; b.pB = 8;
  };
  const baseTry = MP.trySpawn.bind(MP);
  /* 12/28~12/29 성 구역이 협곡 c1·c2 번호를 같이 써서 남은 성급 보스 기록 정리 (협곡 보스 체력이 비정상이면 지움) */
  const fixed = {}, baseSync = MP.syncLocalBoss.bind(MP);
  MP.syncLocalBoss = function () {
    try {
      const id = W && W.id, a = id && AREAS[id], b = id && this.bosses && this.bosses[id];
      if (a && !a.castle && (id === 'c1' || id === 'c2') && b && !fixed[id]) {
        const lim = F.mobHp(a.lv[1] + 2) * 15 * 6;
        if (b.max > lim) { fixed[id] = 1; this.db.ref('bosses/' + id).transaction(cur => (cur && cur.max > lim) ? null : cur).catch(() => {}); return; }
      }
    } catch (e) {}
    return baseSync();
  };
  MP.trySpawn = function (id) {
    const a = AREAS[id];
    if (!a || !a.castle) return baseTry(id);
    const lv = a.lv[1] + 2, n = Math.max(1, this.list(id).length + (W && W.id === id ? 1 : 0)), max = Math.round(fieldBossHp(lv) * (1 + 0.6 * (n - 1))), sNow = this.now();
    this.db.ref('bosses/' + id).transaction(cur => { if (cur && (cur.alive || sNow < cur.next)) return; return { alive: true, hp: max, max, sid: Math.random().toString(36).slice(2, 8), next: 0, born: sNow }; });
  };
}
/* 성 맵 */
const CS_PAL = {
  cs0: { g: ['#3a4434', '#34402e', '#44503c'], path: ['#5a5a4e', '#525246'], edge: '#262a22', stone: ['#8a8a84', '#b4b4aa'], wood: '#3a2e24', fog: '#c8d4c0', dots: ['#7effa0', '#c8d4c0', '#5a6a4a'] },
  cs1: { g: ['#4a4650', '#42404a', '#54505a'], path: ['#6a6672', '#625e6a'], edge: '#2a2830', stone: ['#7a7684', '#a4a0ae'], wood: '#4a3a2a', fog: '#d8d0e0', dots: ['#ffb05c', '#d8d0e0', '#6a6672'] },
  cs2: { g: ['#3a2a30', '#34262c', '#44303a'], path: ['#8a1a2a', '#7a1424'], edge: '#1e1014', stone: ['#6a5a60', '#968690'], wood: '#3a1a1e', fog: '#ffb0b8', dots: ['#ff5a6a', '#ffd65c', '#6a2a3a'] },
  cs3: { g: ['#1a1622', '#16121e', '#221c2c'], path: ['#2e2440', '#281e3a'], edge: '#0a0810', stone: ['#3a3448', '#5a5070'], wood: '#1a1420', fog: '#c8a8ff', dots: ['#b48cff', '#ff5aff', '#3a2a5a'] },
};
{
  const baseMap = buildAreaMap;
  buildAreaMap = area => {
    if (!area || !area.castle) return baseMap(area);
    const T = CS_PAL[area.theme], Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng(area.id + 'castle');
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    const tiled = area.theme !== 'cs0';
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) {
      const r = R(); let col = r < 0.08 ? T.g[2] : r < 0.36 ? T.g[1] : T.g[0];
      if (tiled && ((xx % 16 === 0) || (yy % 12 === 0 && ((xx >> 4) + (yy / 12 | 0)) % 1 === 0))) col = T.edge;
      px(col, xx, yy);
    }
    /* 양옆 성벽 */
    for (let yy = 0; yy < H; yy++) {
      const e = 10; px(T.stone[0], 0, yy, e, 1); px(T.edge, e, yy, 2, 1); px(T.stone[0], Wd - e, yy, e, 1); px(T.edge, Wd - e - 2, yy, 2, 1);
      if (yy % 10 === 0) { px(T.edge, 0, yy, e, 1); px(T.edge, Wd - e, yy, e, 1); }
      if (yy % 20 < 10) { px(T.edge, 5, yy, 1, 1); px(T.edge, Wd - 5, yy, 1, 1); }
    }
    /* 가운데 길 (대전당·왕좌는 붉은/보라 융단) */
    let pp = Wd / 2;
    for (let y = H; y >= 0; y--) { if (area.theme === 'cs0') { pp += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); pp = Math.max(Wd * 0.3, Math.min(Wd * 0.7, pp)); } px(T.edge, pp - 9, y, 18, 1); px((y >> 2) % 2 ? T.path[0] : T.path[1], pp - 8, y, 16, 1); if (area.theme !== 'cs0') { px('#c8a03a', pp - 7, y, 1, 1); px('#c8a03a', pp + 6, y, 1, 1); } }
    const spots = [], free = (sx, sy, r) => Math.abs(sx - Wd / 2) > 18 + r && sx > 16 + r && sx < Wd - 16 - r && spots.every(s => Math.hypot(s[0] - sx, s[1] - sy) > s[2] + r + 2);
    const place = (r, fn, n) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const sx = 8 + R() * (Wd - 16), sy = 30 + R() * (H - 60); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0); k++; } } };
    if (area.theme === 'cs0') {
      /* 묘비 · 죽은 나무 · 무덤 흙 */
      place(6, (cx, cy) => { px(OUT, cx - 4, cy - 10, 9, 12); px(T.stone[0], cx - 3, cy - 9, 7, 10); px(T.stone[1], cx - 3, cy - 9, 7, 2); px(OUT, cx - 1, cy - 7, 3, 1); px(OUT, cx, cy - 8, 1, 3); px('#2a2a22', cx - 5, cy + 2, 11, 3); }, 22);
      place(9, (cx, cy) => { px(OUT, cx - 1, cy - 18, 3, 20); px(T.wood, cx, cy - 17, 1, 18); for (const [dx, dy, l] of [[-1, -14, -6], [1, -11, 6], [-1, -8, -5], [1, -16, 4]]) for (let k = 0; k < Math.abs(l); k++) px(T.wood, cx + dx + Math.sign(l) * k, cy + dy - (k >> 1)); }, 7);
      place(8, (cx, cy) => { oval(cx, cy, 8, 4, '#2a2a20'); oval(cx, cy - 1, 7, 3, '#3a3a2c'); }, 6);
    } else {
      /* 기둥 · 횃불 */
      place(8, (cx, cy) => { px(OUT, cx - 6, cy - 26, 13, 30); px(T.stone[0], cx - 5, cy - 25, 11, 28); px(T.stone[1], cx - 5, cy - 25, 3, 28); px(OUT, cx - 7, cy - 28, 15, 3); px(OUT, cx - 7, cy + 2, 15, 3); }, area.theme === 'cs1' ? 6 : 10);
      place(4, (cx, cy) => { px(OUT, cx - 1, cy - 10, 3, 11); px(T.wood, cx, cy - 9, 1, 10); const f = area.theme === 'cs3' ? ['#b48cff', '#ff5aff'] : ['#ff8a2a', '#ffd65c']; px(f[0], cx - 2, cy - 15, 5, 5); px(f[1], cx - 1, cy - 14, 3, 3); }, 10);
      if (area.theme === 'cs1') place(10, (cx, cy) => { px(OUT, cx - 10, cy - 6, 21, 9); px(T.stone[0], cx - 9, cy - 5, 19, 7); px(T.edge, cx - 9, cy - 2, 19, 1); px(T.edge, cx - 2, cy - 5, 1, 3); px(T.edge, cx + 4, cy - 1, 1, 3); }, 6);
      if (area.theme === 'cs2') place(7, (cx, cy) => { oval(cx, cy, 7, 3, '#5a0a14'); oval(cx - 1, cy, 4, 2, '#8a1a2a'); }, 12);
      if (area.theme === 'cs3') place(4, (cx, cy) => { px(OUT, cx - 3, cy - 4, 7, 6); px('#e0dcd0', cx - 2, cy - 3, 5, 4); px(OUT, cx - 1, cy - 2, 1, 1); px(OUT, cx + 1, cy - 2, 1, 1); }, 18);
    }
    for (let i = 0; i < 160; i++) px(T.dots[R() * 3 | 0], R() * Wd, R() * H);
    return c;
  };
}
/* 입장: Lv140 이상, 마지막 구역은 다음 구역 포털 없음 */
{
  const baseEnter = enterArea;
  enterArea = (id, at) => {
    const a0 = AREAS[id], need = CFG.castle.minLv;
    if (a0 && a0.castle && CH && CH.lv < need) { toast(`💀 망자의 성은 Lv${need}부터 들어갈 수 있어요`); if (W) return; id = 'plaza'; }
    const r = baseEnter(id, at);
    const a = W && W.area;
    if (a && a.castle && a.last) W.portals = W.portals.filter(p => p.kind !== 'area');
    if (a && a.castle) CSX.ash = [];
    return r;
  };
  const baseChooser = window.openPortalChooser;
  window.openPortalChooser = z => {
    if (z === 'castle' && CH && CH.lv < CFG.castle.minLv) {
      openSheetG('💀 망자의 성', `<div class="card" style="gap:8px;border-color:#b48cff"><b style="font-size:16px">💀 망자의 성</b><div class="small">망자의 성은 <b style="color:#d8c8ff">Lv${CFG.castle.minLv}부터</b> 들어갈 수 있어요. 지금 Lv ${CH.lv}.</div>
<div class="small">${CASTLE_AREAS.map(a => `${a.name} (Lv ${a.lv[0]}~${a.lv[1]})`).join(' → ')}</div></div>`);
      return;
    }
    return baseChooser(z);
  };
}
/* 몬스터 행동 */
function castleMobTick(m, dt, d) {
  m.oT -= dt;
  const say = t => addText(m.x, m.y - m.spr.h * m.scale - 10, t, 'warn');
  switch (m.key) {
    case 'zombieA': if (m.oT <= 0 && d < 80) { m.oT = 3.5; tele(m, P.x, P.y, 38, 0.7, m.atk * 1.2, '#8aa07a', ''); } break;
    case 'skelA':
      if (m.oT <= 0 && d < 220 && d > 40) { m.oT = 4.5; const a = Math.atan2(P.y - m.y, P.x - m.x); m.mdash = { vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, t: 0.4, hit: false, k: 1.2 }; say('돌격!'); }
      break;
    case 'wraithA': case 'wraithB':
      if (m.key === 'wraithB' && m.oT <= 0 && d < 120) { m.oT = 5; say('통곡!'); tele(m, m.x, m.y, 60, 0.9, m.atk * 1.3, '#ff3a5a', ''); W.timers.push({ t: 0.9, fn: () => { if (!m.dead && P && Math.hypot(P.x - m.x, P.y - m.y) < 70) P.slowU = Math.max(P.slowU || 0, NOW + 1.5); } }); }
      else if (m.oT <= 0 && d < 300) {
        m.oT = 6; addFx('poof', m.x, m.y - 10, {});
        m.x = clamp(P.x - P.face * 52, 20, W.w - 20); m.y = clamp(P.y + 4, 60, W.h - 20); m.face = P.x >= m.x ? 1 : -1;
        say('스르륵'); tele(m, P.x, P.y, 40, 0.6, m.atk * 1.2, '#9fe8ff', '');
      }
      break;
    case 'skelK': case 'lichA':
      if (d < 150) { const a = Math.atan2(m.y - P.y, m.x - P.x); m.x = clamp(m.x + Math.cos(a) * m.speed * 1.2 * dt, 16, W.w - 16); m.y = clamp(m.y + Math.sin(a) * m.speed * 1.2 * dt, 60, W.h - 20); }
      m.shotT -= dt; if (m.shotT <= 0 && d < 340) { m.shotT = m.key === 'lichA' ? 3 : 2.4; shootE(m, m.atk * 1.1); }
      if (m.key === 'lichA' && m.oT <= 0 && d < 300) { m.oT = 6; tele(m, P.x, P.y, 50, 1.0, m.atk * 1.5, '#7effe0', '저주!'); }
      break;
    case 'gargoyle': case 'vampBat':
      if (m.oT <= 0 && d < 260 && d > 40) { m.oT = m.key === 'vampBat' ? 3.5 : 5; const a = Math.atan2(P.y - m.y, P.x - m.x), sp = m.key === 'vampBat' ? 520 : 460; m.mdash = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.45, hit: false, k: 1.3 }; say(m.key === 'vampBat' ? '흡혈!' : '급강하!'); if (m.key === 'vampBat') m.hp = Math.min(m.max, m.hp + m.max * 0.05); }
      break;
    case 'dknightA': if (m.oT <= 0 && d < 140) { m.oT = 5.5; tele(m, P.x, P.y, 60, 1.0, m.atk * 1.5, '#ff3a3a', '참격!'); } break;
  }
}
function castleBossTick(m, dt, d) {
  m.pA -= dt; m.pB -= dt;
  const say = t => addText(m.x, m.y - m.spr.h * m.scale - 34, t, 'warn');
  if (m.key === 'gravekeeper') {
    if (m.pA <= 0) {
      m.pA = 6; const a = Math.atan2(P.y - m.y, P.x - m.x);
      for (let i = 1; i <= 4; i++) tele(m, clamp(m.x + Math.cos(a) * 70 * i, 20, W.w - 20), clamp(m.y + Math.sin(a) * 70 * i, 80, W.h - 30), 44, 0.7 + i * 0.15, m.atk * 1.4, '#9aa47a', i === 1 ? '대지 가르기!' : '');
    }
    if (m.pB <= 0) { m.pB = 12; say('일어나라, 망자들이여!'); summon('zombieA', m.lv - 2, 3, m); }
  } else if (m.key === 'banshee') {
    if (m.pA <= 0) { m.pA = 6; for (let k = 0; k < 5; k++) tele(m, clamp(P.x + (k ? (Math.random() * 2 - 1) * 100 : 0), 20, W.w - 20), clamp(P.y + (k ? (Math.random() * 2 - 1) * 80 : 0), 80, W.h - 30), 46, 1.1, m.atk * 1.4, '#ffd0e0', k ? '' : '비명!'); }
    if (m.pB <= 0) { m.pB = 10; tele(m, m.x, m.y, 110, 1.1, m.atk * 1.6, '#ff2a4a', '죽음의 통곡!'); W.timers.push({ t: 1.1, fn: () => { if (!m.dead && P && Math.hypot(P.x - m.x, P.y - m.y) < 130) P.slowU = Math.max(P.slowU || 0, NOW + 2); } }); }
  } else if (m.key === 'lichKing') {
    if (m.pA <= 0) { m.pA = 6.5; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; tele(m, clamp(P.x + Math.cos(a) * 70, 20, W.w - 20), clamp(P.y + Math.sin(a) * 55, 80, W.h - 30), 40, 1.0, m.atk * 1.3, '#ff6aff', k ? '' : '영혼 감옥!'); } tele(m, P.x, P.y, 36, 1.4, m.atk * 1.6, '#ff3aff', ''); }
    if (m.pB <= 0) { m.pB = 12; say('내 종들이여!'); summon('skelA', m.lv - 2, 2, m); }
    if (!m.cloned && m.hp < m.max * 0.5) { m.cloned = true; say('죽음은 끝이 아니다!'); summon('lichA', m.lv, 2, m); }
  } else if (m.key === 'deathLord') {
    if (m.pA <= 0) {
      m.pA = 6.5; const a = Math.atan2(P.y - m.y, P.x - m.x), L = 300;
      m.mdash = { vx: Math.cos(a) * 540, vy: Math.sin(a) * 540, t: L / 540, hit: false, k: 1.4 };
      for (let i = 1; i <= 5; i++) tele(m, clamp(m.x + Math.cos(a) * L * i / 5, 20, W.w - 20), clamp(m.y + Math.sin(a) * L * i / 5, 80, W.h - 30), 42, 0.9 + i * 0.08, m.atk * 1.4, '#ff2a2a', i === 1 ? '죽음의 낫!' : '');
    }
    if (m.pB <= 0) { m.pB = 11; tele(m, P.x, P.y, 70, 2.0, m.atk * 2.4, '#5a0a1a', '사신의 표식!'); }
    if (!m.cloned && m.hp < m.max * 0.5) { m.cloned = true; say('나의 기사들이여!'); summon('dknightA', m.lv, 2, m); }
  }
}
{
  const baseMobs = updateMobs;
  updateMobs = dt => {
    baseMobs(dt);
    if (!P || !inCastle()) return;
    for (const m of W.mobs) {
      if (m.dead || m.remote || !m.aggro || m.stunU > NOW) continue;
      const d = Math.hypot(P.x - m.x, P.y - m.y);
      if (m.boss) castleBossTick(m, dt, d); else castleMobTick(m, dt, d);
    }
    /* 죽음의 왕좌: 보스 근처 죽음의 기운 */
    const b = W.boss, cu = CFG.castle.curse;
    if (W.area.last && b && !b.dead && !P.dead && !SYNC.following && Math.hypot(P.x - b.x, P.y - b.y) < cu.range) {
      CSX.cuT -= dt;
      if (CSX.cuT <= 0) { CSX.cuT = cu.every; tele(b, P.x, P.y, cu.radius, cu.delay, voidAtk(b.lv) * cu.dmg, '#8a3aaa', '죽음의 기운!'); }
    } else CSX.cuT = Math.min(CSX.cuT, 2);
  };
}
/* 보상 (일반 장비 없음·레어만 규칙은 위 dropItem이 그대로 적용) */
{
  const baseKill = killMob;
  killMob = m => {
    const inC = W && inCastle();
    baseKill(m);
    if (m && m.mini && !m.boss && inC) { const tm = W.timers, rt = tm[tm.length - 2]; if (rt && rt.t > 5) { tm.splice(tm.length - 2, 1); W.pendingSpawn--; } }
    if (!m || m.remote || !CH || !inC || SYNC.following) return;
    const O = CFG.castle, MK = ['shard', 'core', 'pearl', 'dust'];
    ECON.addGold(m.boss ? O.bossGold : Math.round(m.lv * O.mobGoldPerLv));
    if (Math.random() < (m.boss ? 1 : O.stoneRate)) { const w = Math.random() < 0.5; if (w) store.wstones = (store.wstones | 0) + 1; else store.stones = (store.stones | 0) + 1; log(`💎 ${w ? '무기' : '스킬'} 강화석을 주웠어요!`, 'gold'); }
    if (m.boss) { for (let i = 0; i < O.matBoss; i++) addMat(MK[Math.floor(Math.random() * 4)], 1); }
    else if (Math.random() < O.matRate) addMat(MK[Math.floor(Math.random() * 4)], 1);
    if (m.boss && Math.random() < O.accRate) dropAcc(m.x - 30, m.y + 10, m.key);
    if (!m.boss && !m.mini && Math.random() < O.rareRate) RARE_DROP(m.x, m.y, false);
  };
}
/* 화면: 안개 · 재 · 어두움, 광장 성문 */
{
  const baseRender = render;
  render = () => {
    baseRender();
    if (!inCastle() || !ctx) return;
    const dep = W.area.depth | 0, T = NOW;
    ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const tint = [0.12, 0.16, 0.2, 0.3][dep], tc = ['20,30,20', '20,16,30', '40,0,10', '16,0,30'][dep];
    ctx.fillStyle = `rgba(${tc},${tint})`; ctx.fillRect(0, 0, VW, VH);
    const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * (dep === 3 ? 0.24 : 0.34), VW / 2, VH / 2, Math.max(VW, VH) * 0.65);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(4,0,10,${0.4 + dep * 0.12})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    const A = CSX.ash, col = dep === 0 ? '200,212,192' : dep === 2 ? '255,140,150' : dep === 3 ? '200,168,255' : '216,208,224';
    if (A.length < 30 && Math.random() < 0.3) A.push({ x: Math.random() * VW, y: -6, v: 18 + Math.random() * 26, ph: Math.random() * 6, s: 1 + Math.random() * 1.5 });
    for (let i = A.length - 1; i >= 0; i--) {
      const a = A[i]; a.y += a.v / 60; if (a.y > VH + 6) { A.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(${col},.55)`; ctx.fillRect(a.x + Math.sin(T * 1.5 + a.ph) * 8, a.y, a.s, a.s);
    }
    ctx.restore();
  };
  const baseDP = drawPortal;
  drawPortal = (p, T) => {
    if (W && W.isPlaza && p.zone === 'castle') {
      const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(p.x + x, p.y + y, w, h); };
      f('#2a2430', -34, 20, 68, 12);
      f(OUT, -31, -36, 62, 60); f('#4a4456', -28, -33, 56, 54); f('#6a6478', -28, -33, 56, 5);
      for (const k of [-30, -18, -6, 6, 18]) { f(OUT, k, -44, 12, 10); f('#5a5468', k + 2, -42, 8, 7); }
      f(OUT, -16, -19, 32, 43); f('#0c0814', -13, -16, 26, 40);
      f('#e0dcd0', -5, -42, 10, 8); f(OUT, -3, -39, 2, 2); f(OUT, 1, -39, 2, 2);
      const g = 0.5 + 0.5 * Math.sin(T * 2.5);
      ctx.save(); ctx.globalAlpha = 0.35 + g * 0.45; f('#b48cff', -7, -4, 4, 4); f('#b48cff', 3, -4, 4, 4); ctx.restore();
      f('#ff8a2a', -38, -20, 4, 6); f('#ffd65c', -37, -19, 2, 3); f('#ff8a2a', 34, -20, 4, 6); f('#ffd65c', 35, -19, 2, 3);
    }
    baseDP(p, T);
  };
}
/* 월드맵: 망자의 성 */
{
  const btn = a => {
    const here = W && W.id === a.id, t = bossNext[a.id], lock = !CH || CH.lv < CFG.castle.minLv;
    const boss = t && t > NOW ? `<span style="color:#93a3b8">👑 ${Math.floor((t - NOW) / 60)}:${String(Math.ceil(t - NOW) % 60).padStart(2, '0')} 뒤</span>` : `<span style="color:var(--gold)">👑 ${BOSSES[a.boss].name}</span>`;
    return `<button class="area" data-cgo="${a.id}" style="${here ? 'border-color:var(--ice)' : ''}${lock ? ';opacity:.55' : ''}"><b style="font-size:14px">${lock ? '🔒 ' : ''}${escH(a.name)}${here ? ' · 여기' : ''}</b>
<span class="small">Lv ${a.lv[0]}~${a.lv[1]} · 🧪 신화 재료</span><span style="font-size:11px">${boss}</span></button>`;
  };
  new MutationObserver(() => {
    const t = document.querySelector('#sh-title'), body = document.querySelector('#sh-body');
    if (!t || !body || t.textContent !== '월드맵' || body.querySelector('#castle-zone')) return;
    const first = body.querySelector('.zone'); if (!first) return;
    const html = `<div class="zone" id="castle-zone" style="border-color:#b48cff88;background:linear-gradient(#241a30,#120e1a)"><b style="color:#d8c8ff">💀 망자의 성 <span class="small">· 광장 서쪽 · Lv${CFG.castle.minLv} 이상 · 최고 Lv ${MAX_LV}</span></b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">${CASTLE_AREAS.map(btn).join('')}</div><div class="small" style="margin-top:6px">깊이 들어갈수록 어두워져요 · 죽음의 왕좌 보스 근처는 <b style="color:#d8c8ff">죽음의 기운</b> 주의!</div></div>`;
    const oc = body.querySelector('#ocean-zone'), sky = body.querySelector('#sky-zone');
    if (oc) oc.insertAdjacentHTML('beforebegin', html); else if (sky) sky.insertAdjacentHTML('beforebegin', html); else first.parentElement.insertAdjacentHTML('afterbegin', html);
    body.querySelectorAll('[data-cgo]').forEach(b => b.onclick = () => {
      if (!CH || CH.lv < CFG.castle.minLv) { toast(`💀 망자의 성은 Lv${CFG.castle.minLv}부터 들어갈 수 있어요`); return; }
      try { sfx('ui'); } catch (e) {} closeSheetG(); if (!W || W.id !== b.dataset.cgo) enterArea(b.dataset.cgo);
    });
  }).observe(document.querySelector('#sh-body'), { childList: true, subtree: true });
}

/* ====================================================================================
12/29 🎨 리디자인 2단계: 캐릭터 2배 해상도 도트 (24x28 그림, 화면 크기·충돌은 그대로 12x14) — 원본: tools/chars.py
==================================================================================== */
{
  const CG = {"archer":["..........OOOOO.........","........OOJJJHHOO.......",".......OJJHHHHHHHO......","......OJHHHHHHHHHhO.....",".....OJHHHhHHHHHHhhO..OO",".....OHHHhHHHHhHHHhO.OWO",".....OHHhHhHHHhHhHhOZOwO",".....OHhShhSSShSShhOZOWO","....OOhSSSSSSSSSSShOZOwO","....OSOSSSSEeSSEeSSOZOWO","....OSOSSSSEESSEESSOZOwO",".....OOskSSSSSSSSksOZOWO","......OsSSSSSMSSSsO.ZOwO",".......OOssSSSssOO..ZOWO","......OCUUUTTTKKCO..ZOwO",".....OCUUTTTKKTTTCO.OSSO","....OSCUTTKKTTTTTCOOOSSO","....OSCTKKTTTTTTTTCOZOwO","....OsOKTTTTTTTTTCO.ZOWO",".....OOyGYGGGGGGGyO.ZOwO","......OCTTTTTTTTCO..ZOWO","......OCCTTTTTTCCO..ZOwO","......OPPPPOOPPPPO...OWO","......OPpPPO.OPpPO....OO","......OPpPO..OPpPO......","......OBBBO..OBBBO......",".....OBBbBO..OBBbBO.....",".....OOOOO...OOOOOO....."],"sword":["..........OOOOO.........","........OOJJJHHOO.......",".......OJJHHHHHHHO......","......OJHHHHHHHHHhO.....",".....OJHHHhHHHHHHhhO....",".....OHHHhHHHHhHHHhO.OO.",".....OHHhHhHHHhHhHhOOLAO",".....OHhShhSSShSShhOOLAO","....OOhSSSSSSSSSSShOOLAO","....OSOSSSSEeSSEeSSOOLAO","....OSOSSSSEESSEESSOOLAO",".....OOskSSSSSSSSksOOLAO","......OsSSSSSMSSSsO.OLAO",".......OOssSSSssOO..OLAO","......OALLTTTTTALO..OLAO",".....OALAUTTYTTTAaO.OLAO","....OSAaUUTYGYTTTaAOOLaO","....OSOTUTTTGTTTTCOOyYGy","....OsOTTTTTTTTTTCO.OSSO",".....OOyGYGGGGGGGyO.OKKO","......OCTTTTTTTTCO..OKKO","......OCCTTTTTTCCO...yO.","......OPPPPOOPPPPO...OO.","......OPpPPO.OPpPO......","......OPpPO..OPpPO......","......OBBBO..OBBBO......",".....OBBbBO..OBBbBO.....",".....OOOOO...OOOOOO....."],"fighter":["..........OOOOO.........","........OOJJJHHOO.......",".......OJJHHHHHHHO......","......OJHHHHHHHHHhO.....",".....ORRRRRRRRRRRRRO.O..",".....OrrrrrrrrrrrrrOORO.",".....OHHhHhHHHhHhHhOORrO",".....OHhShhSSShSShhO.OrO","....OOhSSSSSSSSSSShO..O.","....OSOSSSSEeSSEeSSO....","....OSOSSSSEESSEESSO....",".....OOskSSSSSSSSksO....","......OsSSSSSMSSSsO.....",".......OOssSSSssOO......","....OO.OUUUSSTTTO.OO....","...ORROOUUTSSTTTOORRO...","..ORRRRSUTTSTTTCSRRRRO..","..ORrRRSTTTTTTTCSRRrRO..","...OrrOOTTTTTTTCOOrrO...","....OO.OyGYGGGGyO.OO....","......OCTTTTTTTTCO......","......OCCTTTTTTCCO......","......OPPPPOOPPPPO......","......OPpPPO.OPpPO......","......OPpPO..OPpPO......","......OBBBO..OBBBO......",".....OBBbBO..OBBbBO.....",".....OOOOO...OOOOOO....."],"mage":["...........OO...........","..........OUTO..........",".........OUTTCO.........","........OUTTTCCO.....OO.",".......OUTTTTCCO....OqQO","......OUTTTTTTCCO..OqQQO",".....OUTGYGGGGyCCO.OQQQO","...OOOOOOOOOOOOOOOOOOQOO",".....OJHHSSSSSSShHO.OwO.","....OSOJSSSEeSSEeSO.OWO.","....OSOHSSSEESSEESO.OwO.",".....OOHkSSSSSSSSkO.OWO.","......OhsSSSSMSSSsO.OwO.",".......OOssSSSssOO..OWO.","......OUUUTTTTTTCO..OwO.",".....OUUTTTTGTTTTCO.OWO.","....OSUTTTTTGTTTTCOOSSO.","....OSOTTTTTGTTTTTCOSSO.","....OsOTTTTTTTTTTTCOOWO.",".....OOyGYGGGGGGGyO.OwO.",".....OUTTTTTTTTTTCO.OWO.",".....OUTTTTTTTTTTCCOOwO.","....OUTTTTTTTTTTTTCOOWO.","....OCCCCCCCCCCCCCDO.OO.",".....OOOOOOOOOOOOOO.....","......OBBO...OBBO.......",".....OBBbO...OBBbO......",".....OOOO....OOOOO......"]}, CB = {"O":"#1a1428","S":"#f8dcc2","s":"#dca888","k":"#f4a8a0","E":"#1e325a","e":"#ffffff","M":"#b8605a","G":"#e8c668","Y":"#fff2b0","y":"#a8822e","P":"#2e3850","p":"#1c2436","B":"#6a4a30","b":"#43301e","W":"#b47c44","w":"#7a5028","Z":"#eceef6","A":"#b4bece","L":"#f0f6ff","a":"#6a7488","K":"#785a32","R":"#dc3c3c","r":"#8a2424","Q":"#7ee0ff","q":"#e6fcff"};
  const hls = hex => { const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, l, 0];
    const d = mx - mn, s = l <= .5 ? d / (mx + mn) : d / (2 - mx - mn), rc = (mx - r) / d, gc = (mx - g) / d, bc = (mx - b) / d;
    let h = r === mx ? bc - gc : g === mx ? 2 + rc - bc : 4 + gc - rc; h = ((h / 6) % 1 + 1) % 1; return [h, l, s]; };
  const v = (m1, m2, h) => { h = ((h % 1) + 1) % 1; if (h < 1 / 6) return m1 + (m2 - m1) * h * 6; if (h < .5) return m2; if (h < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - h) * 6; return m1; };
  const rgb = (h, l, s) => { if (!s) return [l, l, l]; const m2 = l <= .5 ? l * (1 + s) : l + s - l * s, m1 = 2 * l - m2; return [v(m1, m2, h + 1 / 3), v(m1, m2, h), v(m1, m2, h - 1 / 3)]; };
  const ramp = hex => { const [h, l, s] = hls(hex); return [1.28, 1, .78, .6].map(k => { const L = Math.max(0, Math.min(.96, k <= 1 ? l * k : l + (1 - l) * (k - 1) * 1.3)), S = Math.min(1, s * (k < 1 ? 1.05 : .95));
    return '#' + rgb(h, L, S).map(x => ('0' + Math.floor(x * 255).toString(16)).slice(-2)).join(''); }); };
  const build = (job, hair, cloth) => {
    const rows = CG[job] || CG.archer, [J, H, h, g] = ramp(HAIRS[hair].c), [U, T, C, D] = ramp(CLOTHS[cloth].c), p = { ...CB, J, H, h, g, U, T, C, D };
    const c = document.createElement('canvas'); c.width = 24; c.height = 28; const x = c.getContext('2d');
    rows.forEach((row, y) => { for (let i = 0; i < row.length; i++) { const col = p[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
    const wc = document.createElement('canvas'); wc.width = 24; wc.height = 28; const wx = wc.getContext('2d'); wx.drawImage(c, 0, 0);
    wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, 24, 28);
    c._hd = 2;
    return { c, white: wc, w: 12, h: 14, hd: 2 };
  };
  const baseChar = charSprite;
  charSprite = (job, hair, cloth) => {
    const key = job + hair + cloth, old = SPRITE_CACHE[key];
    if (old && old.hd) return old;
    if (!CG[job] || !HAIRS[hair] || !CLOTHS[cloth]) return baseChar(job, hair, cloth);
    const n = build(job, hair, cloth);
    if (old) { Object.assign(old, n); return old; }   /* 미리 만들어 둔 NPC 그림 객체도 그대로 새 그림으로 */
    return (SPRITE_CACHE[key] = n);
  };
  /* 이미 캐시된 캐릭터 그림(광장 NPC·관리자 등) 교체 */
  for (const k of Object.keys(SPRITE_CACHE)) { const m = /^(archer|sword|fighter|mage)(\d)(\d)$/.exec(k); if (m) charSprite(m[1], +m[2], +m[3]); }
  /* 미리보기 캔버스(캐릭터 고르기·만들기·얼굴)는 1배 크기로 그리므로, 2배 그림이면 캔버스를 2배로 키워서 그대로 그림 */
  const baseDraw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    const k = img && img._hd;
    if (k && a.length === 2 && this.canvas.width * k === img.width) {
      const cv = this.canvas; cv.width *= k; cv.height *= k; this.imageSmoothingEnabled = false;
      return baseDraw.call(this, img, a[0] * k, a[1] * k);
    }
    return baseDraw.call(this, img, ...a);
  };
}

/* ====================================================================================
12/29 🎨 리디자인 3단계: 몬스터·보스·펫 자동 2배 도트 — 외곽선 1px, 위·왼쪽 하이라이트, 아래·오른쪽 그림자(디더), 눈 반짝임
화면 크기·충돌은 그대로. 손질한 그림은 HDSPR[모양]에 넣으면 자동 대신 그걸 씀
==================================================================================== */
const HDSPR = {};
let EPX_ON = true;
{
  const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
  const HI = [255, 250, 235], SH = [26, 20, 52];
  const lum = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  const hd = (rows, pal, pre) => {
    let w = Math.max(...rows.map(r => r.length)), h = rows.length, W2 = w * 2, H2 = h * 2;
    if (pre) { w = rows[0].length / 2; h = rows.length / 2; W2 = rows[0].length; H2 = rows.length; }
    const at = (x, y) => (x < 0 || y < 0 || x >= W2 || y >= H2) ? '.' : ((rows[y >> 1] || '')[x >> 1] || '.');
    const has = ch => !!pal[ch];
    /* Scale2x(EPX): 계단 모양 대각선을 1px 매끈한 선으로 */
    const o = (x, y) => { const ch = (rows[y] || '')[x]; return ch && has(ch) ? ch : '.'; };
    const lab = []; for (let y = 0; y < H2; y++) lab.push(new Array(W2).fill('.'));
    if (pre) { for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const ch = rows[y][x]; lab[y][x] = has(ch) ? ch : '.'; }
      /* 손질본: 바깥 외곽선 1px 자동 */
      const add = []; for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (lab[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const q = (lab[y + dy] || [])[x + dx]; return q && q !== '.' && q !== 'O'; })) add.push([x, y]);
      add.forEach(([x, y]) => lab[y][x] = 'O'); }
    for (let y = 0; y < (pre ? 0 : h); y++) for (let x = 0; x < w; x++) {
      const P0 = o(x, y), A = o(x, y - 1), Bq = o(x + 1, y), Cq = o(x - 1, y), D = o(x, y + 1);
      let e1 = P0, e2 = P0, e3 = P0, e4 = P0;
      if (EPX_ON) {
        if (Cq === A && Cq !== D && A !== Bq) e1 = A;
        if (A === Bq && A !== Cq && Bq !== D) e2 = Bq;
        if (D === Cq && D !== Bq && Cq !== A) e3 = Cq;
        if (Bq === D && Bq !== A && D !== Cq) e4 = D;
        /* 바깥(투명) 쪽으로만 깎고, 안쪽 무늬는 원본 유지 */
        if (P0 !== '.' && P0 !== 'O') { if (e1 !== 'O' && e1 !== '.') e1 = P0; if (e2 !== 'O' && e2 !== '.') e2 = P0; if (e3 !== 'O' && e3 !== '.') e3 = P0; if (e4 !== 'O' && e4 !== '.') e4 = P0; }
      }
      lab[y * 2][x * 2] = e1; lab[y * 2][x * 2 + 1] = e2; lab[y * 2 + 1][x * 2] = e3; lab[y * 2 + 1][x * 2 + 1] = e4;
    }
    const L = (x, y) => (x < 0 || y < 0 || x >= W2 || y >= H2) ? '.' : lab[y][x];
    /* 외곽선 1px: 바깥과 닿지 않는 안쪽 외곽선 칸은 옆 색으로 */
    const fin = lab.map(r => r.slice());
    for (let y = 0; y < (pre ? 0 : H2); y++) for (let x = 0; x < W2; x++) {
      if (lab[y][x] !== 'O') continue;
      const n = [L(x - 1, y), L(x + 1, y), L(x, y - 1), L(x, y + 1)];
      if (n.includes('.') || n.every(c => c === 'O')) continue;
      const cnt = {}; n.forEach(c => { if (c !== 'O' && c !== '.') cnt[c] = (cnt[c] || 0) + 1; });
      const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; if (best) fin[y][x] = best;
    }
    const F = (x, y) => (x < 0 || y < 0 || x >= W2 || y >= H2) ? '.' : fin[y][x];
    /* 부위별 영역(같은 색 묶음) 범위 → 왼쪽 위 빛 기준 4단 그라데이션 */
    const bb = {};
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const ch = fin[y][x]; if (ch === '.' || ch === 'O') continue; const q = bb[ch] || (bb[ch] = [x, y, x, y, 0]); q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); q[4]++; }
    const BY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const edge = c => c === '.' || c === 'O';
    const c = document.createElement('canvas'); c.width = W2; c.height = H2;
    const ctx2 = c.getContext('2d'), img = ctx2.createImageData(W2, H2), d = img.data;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const ch = fin[y][x]; if (ch === '.') continue;
      let col = hx(pal[ch]);
      if (ch !== 'O') {
        const up = F(x, y - 1), lf = F(x - 1, y), dn = F(x, y + 1), rt = F(x + 1, y);
        const dark = lum(col) < 0.18;
        if (!dark) {
          const q = bb[ch], big = q && q[4] >= 10;
          if (big) {
            const tx = (x - q[0]) / Math.max(1, q[2] - q[0]), ty = (y - q[1]) / Math.max(1, q[3] - q[1]);
            const t = Math.min(.999, Math.max(0, tx * .45 + ty * .55 + (BY[y & 3][x & 3] / 16 - .5) * .16));
            const k = Math.floor(t * 4); col = k === 0 ? mix(col, HI, .22) : k === 2 ? mix(col, SH, .18) : k === 3 ? mix(col, SH, .32) : col;
          }
          if (edge(up) && !edge(dn)) col = mix(col, HI, .22);
          else if (edge(dn) || (edge(rt) && !edge(lf))) col = mix(col, SH, .22);
        }
        /* 눈: 어두운 1칸짜리 부위의 왼쪽 위에 반짝임 */
        if (dark && (x & 1) === 0 && (y & 1) === 0 && ch !== 'O') {
          if (pre) { if (ch === 'E' && F(x - 1, y) !== 'E' && F(x, y - 1) !== 'E') col = [255, 255, 255]; }
          else { const ox = x >> 1, oy = y >> 1, r0 = rows[oy] || '';
          const solo = (r0[ox - 1] || '.') !== ch && (r0[ox + 1] || '.') !== ch;
          if (solo && (ch === 'E' || ch === 'e')) col = [255, 255, 255]; }
        }
      }
      const i = (y * W2 + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    ctx2.putImageData(img, 0, 0);
    const wc = document.createElement('canvas'); wc.width = W2; wc.height = H2; const wx = wc.getContext('2d'); wx.drawImage(c, 0, 0);
    wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, W2, H2);
    c._hd = 2;
    return { c, white: wc, w, h, hd: 2 };
  };
  const fromHand = (shape, pal) => {   /* 손질본: 24x? 원본 그대로 + 같은 팔레트 */
    const rows = HDSPR[shape], w = Math.max(...rows.map(r => r.length)), h = rows.length;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
    const wc = document.createElement('canvas'); wc.width = w; wc.height = h; const wx = wc.getContext('2d'); wx.drawImage(c, 0, 0);
    wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, w, h);
    c._hd = 2; return { c, white: wc, w: w / 2, h: h / 2, hd: 2 };
  };
  window.HD_MOB = hd;
  const mir = half => { const r = half.map(l => l + [...l].reverse().join('')); const W = r[0].length + 2; return ['.'.repeat(W), ...r.map(l => '.' + l + '.'), '.'.repeat(W)].concat(r.length % 2 ? [] : []); };
  /* 좌우 대칭 몸 + 오른쪽 무기 덧그리기: pad=오른쪽 여유 칸, ov=[[x,y,글자]...] (테두리 1칸 포함 좌표) */
  const mirOv = (half, pad, ov) => { const r = mir(half).map(l => l + '.'.repeat(pad)); const g = r.map(l => [...l]); ov.forEach(([x, y, ch]) => { if (g[y] && x < g[y].length) g[y][x] = ch; }); return g.map(l => l.join('')); };
  const vline = (x, y0, y1, ch) => { const o = []; for (let y = y0; y <= y1; y++) o.push([x, y, ch]); return o; };
  HDSPR.kraken = mir([
    "........KKKKKK", "......KKKKKKKK", ".....KKKKOKKKK", "....KKKKKKKKKK", "....KKOKKKKKKK", "...KKKKEEKKKKK", "...KKKKEEKKKKK",
    "...KKKKKKKKKKK", "....KKKKKKKKKK", ".....KKKKKKKKK", "....KK.KKKKKKK", "...KK..KK.KKKK", "..KK...KK..KKK", ".KK...KK...KK.",
    ".KK...KK..KK..", "KK....KK..KK..", "KK...KK...KK..", "KK...KK....KK.", ".KK..KK....KK.", "..K...KK...KK.", "......KK....K.",
    ".......K......", "..............", ".............."]);
  HDSPR.phoenix = mir([
    "............RR", "...........RRR", "..........RRRR", "..........RERR", "...........RRR", "Y..........RRR", "YY.........RRR",
    "YYY.......RRRR", "RYYY.....RRRRR", "RRYYY...RRRRRR", ".RRYYY.RRRRYRR", ".RRRYYYRRRYYRR", "..RRRYYYRRYYRR", "...RRRYYYYYRRR",
    "....RRRYYYYRRR", ".....RRRYYRRRR", "........RYYRRR", ".........RYYRR", "........Y.RYYR", ".......Y..RYY.", "......Y..Y.RY.",
    ".........Y..Y.", "........Y.....", ".............."]);
  HDSPR.crab = mir([
    ".RRR..........", "RRRRR.........", "RRLRR.........", "RR.RR.........", ".R.R.....E....", ".RR......E....", "..RR....OO....",
    "...RR.RRRRRRRR", "....RRRRLLLLLL", "...RRRRRRLLLLL", "..RRRRRRRRRRRR", "..RRRRRRRRRRRR", "..RRRRRRRRRRRR", "...RRRRRRRRRRR",
    "....RRRRRRRRRR", "...R.R.R..R...", "..R..R..R..R..", ".R..R....R....", "..............", ".............."]);
  HDSPR.wraith = mir([
    ".......HHHHH", ".....HHHHHHH", "....HHHHHHHH", "...HHHHDDDDD", "...HHHDDDDDD", "...HHDDEEDDD", "...HHDDEEDDD",
    "...HHDDDDDDD", "..HHHHDDDDDD", "..HHHHHHDDDD", ".HHHHHHHHHHH", "LHHHHHHHHHHH", "LHHHHHHHHHHH", ".LHHHHHHHHHH",
    "..HHHHHHHHHH", "..HHHHHHHHHH", "..HHHHHHHHHH", "...HHHHHHHHH", "...HH.HHH.HH", "...H..HH..HH", "......H....H", "............"]);
  HDSPR.skel = mirOv([
    "........WWWW", ".......WWWWW", "......WWWWWW", "......WWEEWW", "......WWEEWW", ".......WWWWW", "........WOWO",
    ".........WWW", "......AAAAAA", ".....W.AWAWA", "....W..AWAWA", "....W..AAAAA", "....W...WAWA", "...WW...AAAA",
    "........AAAA", "........WW..", "........W...", "........W...", "........W...", ".......WW...", "............", "............"],
    4, [...vline(23, 3, 15, 'S'), ...vline(24, 3, 15, 'S'), [22, 16, 'W'], [23, 16, 'W'], [24, 16, 'W'], [25, 16, 'W'], [23, 17, 'A'], [24, 17, 'A']]);
  HDSPR.lich = mirOv([
    "......Y...Y.", "......YYYYYY", "......YYYYYY", "......WWWWWW", ".....WWEEWWW", ".....WWEEWWW", "......WWWWWW",
    ".......WOWOW", "....HHHHHHHH", "...HHHHHHHHH", "..HHHHDHHHHH", "..HHHHDHHHHH", "..HHHHDHHHHH", "..HHHHDHHHHH",
    "...HHHDHHHHH", "...HHHDHHHHH", "...HHHHHHHHH", "..HHHHHHHHHH", "..HHHHHHHHHH", ".HHHHHHHHHHH", ".HHHHHHHHHHH",
    "HHHHHHHHHHHH", "DDDDDDDDDDDD", "............"],
    4, [...vline(27, 4, 23, 'Y'), [26, 1, 'G'], [27, 1, 'G'], [28, 1, 'G'], [26, 2, 'G'], [27, 2, 'G'], [28, 2, 'G'], [27, 0, 'G'], [27, 3, 'G']]);
  HDSPR.dknight = mirOv([
    ".......AAAAA", "......AAAAAA", "......AAAAAA", "......AAEEAA", "......AAAAAA", ".......AAAAA", "....AAA.AAAA",
    "...AAAAAAAAA", "...AAAAAAAAA", "...AA.AAAAHH", "...AA.AAAAHH", "...AA.AAAAAA", "...AA.AAAAAA", "...HH.AAAAAA",
    "......AAAAAA", "......AHHHHH", "......AAAAAA", "......AAA.AA", "......AAA.AA", "......AAA.AA", ".....AAAA.AA",
    ".....AAAA.AA", "............", "............"],
    4, [...vline(25, 2, 13, 'S'), ...vline(26, 2, 13, 'S'), [23, 14, 'Y'], [24, 14, 'Y'], [25, 14, 'Y'], [26, 14, 'Y'], [27, 14, 'Y'], [25, 15, 'A'], [26, 15, 'A'], [25, 16, 'A'], [26, 16, 'A']]);
  HDSPR.queen = mir([
    ".............G", "..........G..G", "..........GGGG", ".........OHHHH", "WW.......HHHHH", "WWW.....HHSSSS", "WWWW....HSSSSS",
    "WGWWW...HSSESS", "WWGWWW..HSSEES", ".WWGWW..HSSSSS", "..WWGWW..HSSSS", "...WWWW...OSSS", "....WWW..DDDDD", ".....WW.DDDDDD",
    "......WDDDDDDG", "......DDDDDDGG", ".....DDDDDDDDD", ".....DDDDDDDDD", "....DDDDDDDDDD", "....DDDDDDDDDD", "...DDDDDDDDDDD",
    "...DDDDDDDDDDD", "..DDDDDDDDDDDD", "..OOOOOOOOOOOO"]);
  HDSPR.dragon = mir([
    "....H...........", "....HH..........", ".....HH.........", ".....HHH...GGGGG", "......HHGGGGGGGG", "......GGGGGGGGGG",
    ".....GGGGGEEGGGG", ".....GGGGGEEGGGG", ".....GGGGGGGGGGG", "......GGGGTGGTGT", ".......GGGGGGGGG", "H.......GGGGGGGG",
    "WH......GGGGGGGG", "WWH...GGGGGGBBBB", "WWWH.GGGGGGBBBBB", "WWWWHGGGGGBBBBBB", "WWWWWGGGGGBBBBBB", ".WWWWWGGGGBBBBBB",
    "..WWWWGGGGBBBBBB", "...WWWGGGGGBBBBB", "....WWGGGGGGBBBB", ".....GGG.GGGGGGG", ".....GGG..GGGGGG", "....GGGG...GGGGG",
    "............GGGG", ".............GGG", "..............GG", "...............G"]);
  HDSPR.golem = mir([
    "......RRRRRR", ".....RRRRRRR", "....RRRRRRRR", "....RRRRREER", "....RRRRREER", "....RORRRRRR", ".....RRRRRRR",
    "RRRR..RRRRRR", "RRRRR.RORRRR", "RRRRRRRRRRRR", "RRORRRRRRRLL", "RRRR.RRRRLLL", "RRRR.RRRRLLL", "RRRR.RRRORLL",
    "RRR..RRRRRRR", "RRL...RRRRRR", "RR....RRRRRR", ".......RRRRR", "......RRRR..", "......RRRR..", "......RORR..",
    ".....RRRRR..", ".....RRRRR..", "............"]);
  const baseMobSpr = mobSprite;
  mobSprite = id => {
    const old = SPRITE_CACHE[id];
    if (old && old.hd) return old;
    const shape = MOB_SHAPE[id], rows = SPR[shape], pal = MOBPAL[id];
    if (!rows || !pal) return baseMobSpr(id);
    let n; try { n = HDSPR[shape] ? hd(HDSPR[shape], { O: OUT, ...pal }, true) : hd(rows, { O: OUT, ...pal }); } catch (e) { return baseMobSpr(id); }
    if (old) { Object.assign(old, n); return old; }
    return (SPRITE_CACHE[id] = n);
  };
  for (const k of Object.keys(SPRITE_CACHE)) if (MOBPAL[k] && MOB_SHAPE[k]) mobSprite(k);
}

/* ====================================================================================
12/29 🎨 리디자인 6단계: 기본 4지역(숲·설원·협곡·첨탑) 땅·나무·바위 새로 그리기 (배치 방식은 같음)
==================================================================================== */
{
  const BASE4 = { forest: 1, snow: 1, canyon: 1, spire: 1 };
  const T4 = {
    forest: { g: ['#5fae4a', '#6cbc52', '#7ccb5e', '#8fd86a'], dark: '#4a9440', tuft: ['#4f9a42', '#9be07a'], path: ['#c9a46c', '#b8925e', '#d8b884'], edge: '#8c7a4c', peb: '#e6d2a0' },
    snow: { g: ['#dfe9f3', '#e8f0f8', '#f2f7fc', '#ffffff'], dark: '#c6d6e6', tuft: ['#c2d2e2', '#ffffff'], path: ['#bccbdb', '#aebfd1', '#cddae6'], edge: '#98aabe', peb: '#e8f0f8' },
    canyon: { g: ['#b85a34', '#c6673c', '#d27448', '#e08858'], dark: '#9c4a2a', tuft: ['#8a3e22', '#f0a070'], path: ['#7e4228', '#6e3820', '#8e5030'], edge: '#5a2c18', peb: '#b06a40' },
    spire: { g: ['#7e8a9e', '#8894a8', '#94a0b4', '#a2aec2'], dark: '#6a7486', tuft: ['#6e788a', '#c4ccda'], path: ['#b2bccc', '#a4aebf', '#c4ccd8'], edge: '#5e6878', peb: '#d4dae4' },
  };
  const build4 = area => {
    const W = AREA_BW, H = AREA_BH, zone = area.zone.id, T = T4[zone], R = rng(area.id + 'ip6');
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const P = (col, px, py, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px | 0, py | 0, w, h); };
    const disc = (cx, cy, r, col) => { x.fillStyle = col; for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(r * r - yy * yy)); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    /* 1) 땅: 저주파 얼룩 + 디더 */
    const G = T.g.map(hex), img = x.createImageData(W, H), d = img.data, BY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const ph = R() * 9, ph2 = R() * 9;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      let v = 0.5 + 0.28 * Math.sin(px / 17 + ph) * Math.sin(py / 21 + ph2) + 0.18 * Math.sin((px * 0.7 + py) / 29 + ph * 2) + (R() - 0.5) * 0.22;
      if (zone === 'spire') { const tx = px % 16, ty = py % 12, t2 = ((px >> 4) + (py / 12 | 0)) & 1; v = 0.45 + t2 * 0.12 + (R() - .5) * .12; if (tx === 0 || ty === 0) v = 0.02; else if (tx === 1 || ty === 1) v = 0.95; else if (tx === 15 || ty === 11) v = 0.18; }
      const k = Math.max(0, Math.min(3, Math.floor(v * 4 + (BY[py & 3][px & 3] / 16 - .5) * .6)));
      const col = G[k], i = (py * W + px) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    /* 2) 풀·질감 (가는 2~3px 무늬) */
    const tuftN = zone === 'spire' ? 120 : 520;
    for (let i = 0; i < tuftN; i++) {
      const sx = R() * W | 0, sy = R() * H | 0;
      if (zone === 'forest') { P(T.tuft[0], sx, sy + 1); P(T.tuft[0], sx + 2, sy + 1); P(T.tuft[1], sx + 1, sy); }
      else if (zone === 'snow') { P(R() < .5 ? T.tuft[0] : T.tuft[1], sx, sy, 2, 1); }
      else if (zone === 'canyon') { P(T.tuft[0], sx, sy, 1, 2); if (R() < .3) P(T.tuft[1], sx + 1, sy); }
      else { P(T.tuft[R() < .5 ? 0 : 1], sx, sy); }
    }
    /* 3) 길: 흔들리는 테두리 + 바퀴자국 + 자갈 */
    let pp = W / 2; const pathX = [];
    for (let y = H; y >= 0; y--) { pp += (R() < 0.33 ? -1 : R() < 0.5 ? 1 : 0); pp = Math.max(W * 0.3, Math.min(W * 0.7, pp)); pathX[y] = pp; }
    for (let y = 0; y <= H; y++) {
      const p0 = pathX[y], hw = 8 + Math.round(Math.sin(y / 7) * 1.2 + (R() < .15 ? 1 : 0));
      P(T.edge, p0 - hw - 1, y, hw * 2 + 2, 1); P(T.path[0], p0 - hw, y, hw * 2, 1);
      P(T.path[1], p0 - hw, y, 2, 1); P(T.path[2], p0 + hw - 3, y, 2, 1);
      if ((y >> 1) % 3 === 0) { P(T.path[1], p0 - 4, y, 2, 1); P(T.path[1], p0 + 3, y, 2, 1); }
    }
    for (let i = 0; i < 90; i++) { const y = R() * H | 0, px = pathX[y] + (R() * 16 - 8); P(T.peb, px, y); P(T.edge, px, y + 1); }
    /* 4) 장식 배치 */
    const spots = [];
    const free = (sx, sy, r) => Math.abs(sx - (pathX[sy | 0] || W / 2)) > 13 + r && spots.every(q => Math.hypot(q[0] - sx, q[1] - sy) > q[2] + r + 2);
    const place = (r, fn, n) => { for (let k = 0, tries = 0; k < n && tries < 500; tries++) { const sx = 6 + R() * (W - 12), sy = 24 + R() * (H - 48); if (free(sx, sy, r)) { spots.push([sx, sy, r]); fn(sx | 0, sy | 0, R); k++; } } };
    const shadow = (cx, cy, rx, ry) => { x.globalAlpha = 0.28; oval(cx, cy, rx, ry, '#10142a'); x.globalAlpha = 1; };
    const rock = (cx, cy, cs) => { shadow(cx + 2, cy + 3, 6, 2); oval(cx, cy, 6, 4, OUT); oval(cx, cy - 1, 5, 3, cs[1]); oval(cx - 1, cy - 2, 3, 2, cs[2]); P(cs[3], cx - 2, cy - 3, 2, 1); P(cs[0], cx + 1, cy + 1, 4, 1); };
    const pond = (cx, cy, cs) => { oval(cx, cy + 1, 15, 9, OUT); oval(cx, cy, 14, 8, cs[0]); oval(cx, cy, 12, 6, cs[1]); oval(cx - 2, cy - 1, 8, 4, cs[2]); P(cs[3], cx - 6, cy - 2, 4, 1); P(cs[3], cx + 2, cy + 2, 3, 1); P(cs[3], cx + 6, cy - 1, 2, 1); };
    if (zone === 'forest') {
      place(16, (cx, cy) => { pond(cx, cy, ['#2c6a8a', '#3f8cc8', '#5aacea', '#d2f0ff']); oval(cx + 6, cy + 3, 2, 1, '#3e9a44'); oval(cx - 7, cy + 2, 2, 1, '#3e9a44'); P('#ffb0d0', cx + 6, cy + 2); }, area.idx ? 1 : 2);
      const tree = (cx, cy, Rn) => {
        const r = 7 + (Rn() * 3 | 0); shadow(cx + 3, cy + r - 1, r, 3);
        P(OUT, cx - 2, cy + 1, 5, r - 1); P('#7a5432', cx - 1, cy + 2, 3, r - 3); P('#5a3c22', cx + 1, cy + 2, 1, r - 3);
        disc(cx, cy - 2, r + 1, OUT); disc(cx, cy - 2, r, '#2f7a3c'); disc(cx - 1, cy - 3, r - 1, '#3f9446'); disc(cx - 2, cy - 4, r - 3, '#55ac52'); disc(cx - 3, cy - 6, Math.max(1, r - 6), '#7cc86a');
        for (let k = 0; k < 5; k++) P('#9ee08a', cx - r + 2 + (Rn() * r), cy - 2 - r + 2 + (Rn() * r * .8));
        P('#256a32', cx + r - 3, cy, 2, 1); P('#256a32', cx + 1, cy + r - 4, 3, 1);
      };
      place(10, tree, area.idx ? 44 : 26);
      place(5, (cx, cy) => { shadow(cx + 2, cy + 3, 5, 2); oval(cx, cy, 6, 4, OUT); oval(cx, cy - 1, 5, 3, '#3a8a40'); oval(cx - 1, cy - 2, 3, 2, '#58ae52'); P('#ff7aa0', cx + 2, cy - 2); P('#ffffff', cx - 2, cy - 1); }, 14);
      place(4, (cx, cy) => rock(cx, cy, ['#6e6e64', '#a2a296', '#c4c4b8', '#e8e8dc']), 8);
      for (let i = 0; i < 160; i++) { const sx = R() * W | 0, sy = R() * H | 0; if (Math.abs(sx - (pathX[sy] || 0)) > 12) { const fc = ['#ffffff', '#ffd65c', '#ff9ac0', '#b48cff'][R() * 4 | 0]; P(fc, sx, sy); P('#3e8a3a', sx, sy + 1); } }
    } else if (zone === 'snow') {
      place(15, (cx, cy) => { pond(cx, cy, ['#6aa2cc', '#94c8ea', '#bfe2f8', '#ffffff']); P('#ffffff', cx - 4, cy, 1, 1); for (let k = 0; k < 6; k++) P('#7ab0d8', cx + k - 3, cy - 2 + (k & 1)); }, area.idx ? 2 : 3);
      const pine = (cx, cy, Rn) => {
        const hgt = 12 + (Rn() * 4 | 0); shadow(cx + 3, cy + 6, 6, 2); P(OUT, cx - 1, cy + 1, 3, 6); P('#6a4a2e', cx, cy + 2, 1, 4);
        for (let t = 0; t < 3; t++) { const ty = cy - hgt + t * 4 + 2, w = 3 + t * 2;
          for (let k = 0; k < 6; k++) { const ww = Math.round(w * (k + 1) / 6); P(OUT, cx - ww - 1, ty + k, ww * 2 + 3, 1); P('#2e6a4c', cx - ww, ty + k, ww * 2 + 1, 1); P('#3e8a5e', cx - ww, ty + k, Math.max(1, ww), 1); }
          P('#ffffff', cx - w + 1, ty + 5, w * 2 - 1, 1); P('#ffffff', cx - 1, ty + 1, 2, 1); P('#e6f0fa', cx + 1, ty + 4, w - 1, 1); }
      };
      place(8, pine, area.idx ? 44 : 30);
      place(6, (cx, cy) => { oval(cx, cy, 9, 3, '#c6d6e6'); oval(cx - 1, cy - 1, 7, 2, '#ffffff'); }, 16);
      place(4, (cx, cy) => rock(cx, cy, ['#6c7888', '#9aa6b4', '#c0cad6', '#ffffff']), 12);
      for (let i = 0; i < 140; i++) P('#ffffff', R() * W, R() * H);
    } else if (zone === 'canyon') {
      place(13, (cx, cy) => { oval(cx, cy + 1, 13, 8, OUT); oval(cx, cy, 12, 7, '#7a2a18'); oval(cx, cy, 10, 5, '#e8501e'); oval(cx - 1, cy, 7, 3, '#ff9a3a'); oval(cx - 2, cy - 1, 3, 1, '#ffe07a'); P('#fff4c0', cx - 3, cy - 1); }, area.idx ? 4 : 2);
      const mesa = (cx, cy, Rn) => {
        const h = 14 + (Rn() * 6 | 0), w = 6 + (Rn() * 2 | 0); shadow(cx + 4, cy + 5, w + 2, 3);
        P(OUT, cx - w - 1, cy - h - 1, w * 2 + 3, h + 7); P('#a24e2e', cx - w, cy - h, w * 2 + 1, h + 5);
        P('#c46a40', cx - w, cy - h, 3, h + 5); P('#7e3a20', cx + w - 2, cy - h, 3, h + 5);
        for (let k = 3; k < h + 5; k += 4) P('#8c4228', cx - w, cy - h + k, w * 2 + 1, 1);
        P('#d88458', cx - w, cy - h, w * 2 + 1, 2); P('#f0a070', cx - w + 1, cy - h, w, 1);
      };
      place(9, mesa, area.idx ? 26 : 30);
      place(4, (cx, cy) => rock(cx, cy, ['#5a2a18', '#8c4a2e', '#b46a44', '#e09068']), 12);
      for (let i = 0; i < 45; i++) { let sx = R() * W, sy = R() * H; for (let k = 0; k < 9; k++) { P('#6a2a18', sx, sy); P('#e08a5a', sx + 1, sy); sx += R() * 2 - 1; sy += 1; } }
      for (let i = 0; i < 80; i++) P(R() < .5 ? '#ffb070' : '#a04a2a', R() * W, R() * H);
    } else {
      for (let y = 0; y < H; y++) { const e = 10 + Math.round(4 * Math.sin(y / 9) + 3 * Math.sin(y / 23)); P('#cfe6f8', 0, y, e, 1); P('#cfe6f8', W - e, y, e, 1); P('#ffffff', 0, y, e - 3, 1); P('#ffffff', W - e + 3, y, e - 3, 1); P('#5e6878', e, y, 1, 1); P('#5e6878', W - e - 1, y, 1, 1); }
      for (let i = 0; i < 16; i++) { const cy = R() * H | 0, cx = R() < .5 ? 6 : W - 6; oval(cx, cy, 9, 3, '#dfeefa'); oval(cx - 1, cy - 1, 7, 2, '#ffffff'); }
      const col = (cx, cy) => { shadow(cx + 3, cy + 7, 8, 2); P(OUT, cx - 6, cy - 16, 12, 23); P('#c6ced9', cx - 5, cy - 15, 10, 21); P('#e8eef6', cx - 5, cy - 15, 2, 21); P('#9ea8b8', cx + 2, cy - 15, 3, 21);
        P('#aeb8c6', cx - 2, cy - 15, 1, 21); P('#aeb8c6', cx + 1, cy - 15, 1, 21); P(OUT, cx - 8, cy - 18, 16, 4); P('#dfe5ee', cx - 7, cy - 17, 14, 2); P(OUT, cx - 8, cy + 5, 16, 3); P('#b4bccb', cx - 7, cy + 5, 14, 2); };
      place(8, col, area.idx ? 24 : 20);
      place(4, (cx, cy) => { x.globalAlpha = .25; disc(cx, cy - 2, 6, '#7ee0ff'); x.globalAlpha = 1; P(OUT, cx - 3, cy - 8, 7, 11); P('#4ab8e0', cx - 2, cy - 7, 5, 9); P('#7ee0ff', cx - 2, cy - 7, 3, 8); P('#e0fbff', cx - 1, cy - 6, 1, 4); P(OUT, cx - 1, cy - 9, 3, 1); }, 18);
    }
    return c;
  };
  const baseAM6 = buildAreaMap;
  buildAreaMap = area => (area && area.zone && BASE4[area.zone.id] && !area.castle && !area.ocean && T4[area.zone.id]) ? build4(area) : baseAM6(area);
}

/* ====================================================================================
12/29 🎨 리디자인 4단계: 사냥터·광장 배경 마감 — 물체 아래 1px 그림자, 구름 그림자·햇빛 얼룩, 채도 보정 (모든 맵 공통)
==================================================================================== */
{
  const polish = (c, seed) => {
    if (!c || !c.getContext || c._pol) return c;
    try {
      const W0 = c.width, H0 = c.height, x = c.getContext('2d'), img = x.getImageData(0, 0, W0, H0), d = img.data, src = new Uint8ClampedArray(d);
      const L = i => (src[i] * 299 + src[i + 1] * 587 + src[i + 2] * 114) / 255000;
      const s = (seed || 1) * 0.37;
      for (let y = 0; y < H0; y++) for (let x0 = 0; x0 < W0; x0++) {
        const i = (y * W0 + x0) * 4; if (src[i + 3] === 0) continue;
        const l = L(i);
        let k = 1;
        /* 물체 그림자: 왼쪽 위가 어두운 외곽선이면 1px 어둡게 */
        if (l > 0.16 && y > 0 && x0 > 0) {
          const dk = (dx, dy) => { const yy = y - dy, xx = x0 - dx; if (yy < 0 || xx < 0) return false; return L((yy * W0 + xx) * 4) < 0.12; };
          if (dk(1, 1) || dk(0, 1)) k *= 0.72; else if (dk(2, 2) || dk(1, 2)) k *= 0.86;
        }
        /* 구름 그림자·햇빛 얼룩 (부드러운 저주파) */
        const n = Math.sin(x0 / 23 + s) * Math.sin(y / 31 + s * 1.7) + 0.6 * Math.sin((x0 + y) / 47 + s * 2.3);
        k *= 1 + n * 0.075;
        let r = src[i] * k, g = src[i + 1] * k, b = src[i + 2] * k;
        /* 채도 + 색 보정: 밝은 곳은 따뜻하게, 어두운 곳은 차갑게 */
        const m = (r + g + b) / 3; r = m + (r - m) * 1.12; g = m + (g - m) * 1.12; b = m + (b - m) * 1.12;
        const lt = m / 255; r += (lt - 0.45) * 14; b -= (lt - 0.45) * 16;
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
      x.putImageData(img, 0, 0); c._pol = 1;
    } catch (e) {}
    return c;
  };
  const baseAM = buildAreaMap;
  buildAreaMap = area => polish(baseAM(area), area && area.id ? [...area.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) : 1);
  const basePM = buildPlazaMap;
  buildPlazaMap = () => polish(basePM(), 7);
  if (typeof plazaImg !== 'undefined' && plazaImg) { plazaImg = buildPlazaMap(); if (W && W.isPlaza) W.img = plazaImg; }
}
