'use strict';
/* InnerPeace – game data (from the planning doc) */

const WTYPES = {
  bow:     { name: '활',     interval: 1.00, kind: 'ranged', job: 'archer' },
  sword:   { name: '검',     interval: 1.05, kind: 'melee',  job: 'sword' },
  knuckle: { name: '너클',   interval: 0.69, kind: 'melee',  job: 'fighter' },
  staff:   { name: '지팡이', interval: 1.39, kind: 'magic',  job: 'mage' },
};
const WTYPE_KEYS = ['bow', 'sword', 'knuckle', 'staff'];

// [name, atkLo, atkHi]
const WEAPONS = {
  bow: {
    n: [['나무 단궁',8,12],['사냥꾼의 활',18,26],['참나무 장궁',30,46],['은빛 복합궁',46,70],['바람결 장궁',67,101],['숲지기의 활',93,139],['달그림자 장궁',125,187],['천공의 활',164,246]],
    r: [['바람사냥꾼의 활',22,31],['은결 장궁',55,84],['숲바람 수호궁',112,167],['월광 천궁',197,295]],
    u: [['아리에의 활',69,105],['세레니엘의 활',246,369]],
    l: [['천궁 아스라',320,480]],
  },
  sword: {
    n: [['견습 기사의 검',9,13],['강철 롱소드',19,29],['기사단 장검',34,50],['은빛 바스타드소드',51,77],['서리칼날',74,110],['용비늘 대검',102,154],['황혼의 검',138,206],['천공의 검',181,271]],
    r: [['맹세의 강철검',23,35],['은빛 기사단검',61,92],['서리용의 대검',122,185],['황혼천공검',217,325]],
    u: [['카르덴의 검',76,115],['발하르트의 검',271,406]],
    l: [['멸천검 그라운델',352,528]],
  },
  knuckle: {
    n: [['가죽 붕대너클',6,9],['철제 너클',13,20],['가시 너클',23,34],['강철 건틀릿',35,52],['화염 주먹',50,76],['맹수의 발톱',70,104],['폭풍 건틀릿',94,140],['천공의 주먹',123,185]],
    r: [['투견의 너클',16,24],['가시철 건틀릿',42,62],['불꽃맹수 발톱',84,125],['폭풍천공 건틀릿',148,222]],
    u: [['브룬가의 너클',53,78],['타이로스의 너클',185,278]],
    l: [['굉천권 바르가스',241,361]],
  },
  staff: {
    n: [['견습생의 지팡이',11,17],['떡갈나무 지팡이',25,37],['수정 지팡이',42,64],['현자의 지팡이',65,97],['비전 스태프',94,142],['정령의 지팡이',130,194],['심연의 지팡이',174,262],['천공의 지팡이',230,344]],
    r: [['새싹 현자의 지팡이',30,44],['수정 현자의 지팡이',78,116],['정령 비전 스태프',156,233],['심연천공 지팡이',276,413]],
    u: [['메르시아의 지팡이',98,145],['아스트라엘의 지팡이',345,516]],
    l: [['성좌장 오르비스',449,671]],
  },
};

const GRADES = {
  n: { name: '일반',   color: '#e9eef5', glow: 'rgba(255,255,255,.55)' },
  r: { name: '레어',   color: '#ff5a5a', glow: 'rgba(255,90,90,.65)' },
  u: { name: '유니크', color: '#4fa8ff', glow: 'rgba(79,168,255,.75)' },
  l: { name: '레전드', color: '#ffc23a', glow: 'rgba(255,194,58,.85)' },
};
const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];

// options: stat = flat, otherwise percent
const OPTS = [
  { k: 'str', n: '힘', lo: 2, hi: 12, stat: true },
  { k: 'dex', n: '민첩', lo: 2, hi: 12, stat: true },
  { k: 'vit', n: '체력', lo: 2, hi: 12, stat: true },
  { k: 'int', n: '지능', lo: 2, hi: 12, stat: true },
  { k: 'luk', n: '행운', lo: 1, hi: 6, stat: true },
  { k: 'melee', n: '근거리 공격력', lo: 3, hi: 15 },
  { k: 'ranged', n: '원거리 공격력', lo: 3, hi: 15 },
  { k: 'magic', n: '마법 공격력', lo: 3, hi: 15 },
  { k: 'acc', n: '명중률', lo: 2, hi: 10 },
  { k: 'crit', n: '치명타 확률', lo: 1, hi: 8 },
  { k: 'critd', n: '치명타 피해', lo: 5, hi: 30 },
  { k: 'aspd', n: '공격 속도', lo: 2, hi: 10 },
  { k: 'hpl', n: '체력 흡수', lo: 1, hi: 5 },
  { k: 'mpl', n: '마력 흡수', lo: 1, hi: 5 },
  { k: 'eva', n: '회피', lo: 1, hi: 6 },
  { k: 'move', n: '이동 속도', lo: 2, hi: 8 },
];
const OPT_BY_KEY = Object.fromEntries(OPTS.map(o => [o.k, o]));

const STAT_NAMES = { str: '힘', dex: '민첩', vit: '체력', int: '지능', luk: '행운' };

const JOBS = {
  archer:  { name: '궁수',   weapon: 'bow',     stats: { str: 3, dex: 9, vit: 5, int: 3, luk: 2 }, range: 175, main: ['dex'],
             desc: '멀리서 쏘는 안전한 직업. 관통 화살로 여러 마리를 한 번에 맞혀요.' },
  sword:   { name: '검사',   weapon: 'sword',   stats: { str: 9, dex: 3, vit: 7, int: 1, luk: 2 }, range: 50, main: ['str'],
             desc: '단단한 근접 전사. 철벽으로 큰 피해를 버텨요.' },
  fighter: { name: '격투가', weapon: 'knuckle', stats: { str: 6, dex: 6, vit: 6, int: 2, luk: 2 }, range: 42, main: ['str', 'dex'],
             desc: '가장 빠르고 센 주먹. 대신 몬스터에 붙어야 해서 가장 위험해요.' },
  mage:    { name: '마법사', weapon: 'staff',   stats: { str: 1, dex: 3, vit: 5, int: 11, luk: 2 }, range: 165, main: ['int'],
             desc: '범위가 가장 넓은 마법. 스킬에 MP를 써요.' },
};
const JOB_KEYS = ['archer', 'sword', 'fighter', 'mage'];

const SKILLS = {
  archer: [
    { name: '관통 화살', short: '관통', lv: 1, cd: 6, kind: 'pierce', mult: 2.8 },
    { name: '화살비', short: '화살비', lv: 5, cd: 12, kind: 'rain', mult: 1.0, hits: 3, radius: 62 },
    { name: '바람 걸음', short: '바람', lv: 10, cd: 15, kind: 'aspd', val: 25, dur: 4, dash: -70 },
  ],
  sword: [
    { name: '일섬', short: '일섬', lv: 1, cd: 7, kind: 'dash', mult: 3.4, dist: 100 },
    { name: '회전베기', short: '회전', lv: 5, cd: 10, kind: 'spin', mult: 1.3, hits: 2, radius: 66 },
    { name: '철벽', short: '철벽', lv: 10, cd: 18, kind: 'def', val: 40, dur: 5 },
  ],
  fighter: [
    { name: '연환권', short: '연환', lv: 1, cd: 6, kind: 'combo', mult: 0.6, hits: 5 },
    { name: '진각', short: '진각', lv: 5, cd: 12, kind: 'quake', mult: 1.6, radius: 66, stun: 1 },
    { name: '투기 개방', short: '투기', lv: 10, cd: 18, kind: 'aspd', val: 30, dur: 6 },
  ],
  mage: [
    { name: '화염구', short: '화염', lv: 1, cd: 6, kind: 'fireball', mult: 3.0, radius: 40, mp: 10 },
    { name: '낙뢰', short: '낙뢰', lv: 5, cd: 14, kind: 'rain', mult: 0.8, hits: 4, radius: 68, mp: 20, bolt: true },
    { name: '마나 보호막', short: '보호막', lv: 10, cd: 20, kind: 'shield', dur: 6 },
  ],
};

// zones → areas. tiers = weapon tiers that drop there
const ZONES = [
  { id: 'forest', name: '요정의 숲', emoji: '🌿', dir: '남', color: '#8ee07a',
    areas: [
      { id: 'f1', name: '꽃 초원', lv: [1, 9], tiers: [1, 1], mobs: ['slimeG', 'mush'] },
      { id: 'f2', name: '깊은 숲', lv: [10, 19], tiers: [1, 2], mobs: ['slimeG', 'mush'], boss: 'queen' },
    ] },
  { id: 'snow', name: '거인의 설원', emoji: '❄️', dir: '동', color: '#ffffff',
    areas: [
      { id: 's1', name: '얼음 호수', lv: [20, 29], tiers: [2, 3], mobs: ['slimeB', 'batIce'] },
      { id: 's2', name: '눈보라 고개', lv: [30, 39], tiers: [3, 4], mobs: ['slimeB', 'batIce', 'golemI'], boss: 'giant' },
    ] },
  { id: 'canyon', name: '피닉스의 협곡', emoji: '🔥', dir: '서', color: '#ff9a6a',
    areas: [
      { id: 'c1', name: '붉은 협곡', lv: [40, 49], tiers: [4, 5], mobs: ['slimeR', 'golemR'] },
      { id: 'c2', name: '불꽃 둥지', lv: [50, 59], tiers: [5, 6], mobs: ['slimeR', 'golemR', 'batFire'], boss: 'phoenix' },
    ] },
  { id: 'spire', name: '드래곤의 첨탑', emoji: '🐉', dir: '북', color: '#bcd6f0',
    areas: [
      { id: 'd1', name: '무너진 성채', lv: [60, 69], tiers: [6, 7], mobs: ['batDark', 'golemS'] },
      { id: 'd2', name: '천공의 탑', lv: [70, 79], tiers: [7, 8], mobs: ['batDark', 'golemS'], boss: 'dragon' },
    ] },
];
const AREAS = {};
ZONES.forEach(z => z.areas.forEach((a, i) => { a.zone = z; a.idx = i; AREAS[a.id] = a; }));

/* boss dungeon: the four zone bosses, back 30s after each kill */
const DUNGEON_ZONE = { id: 'dungeon', name: '시련의 던전', emoji: '⚔️', dir: '북서', color: '#b48cff', areas: [] };
const DUNGEON = { id: 'dg', name: '보스의 방', lv: [70, 90], tiers: [5, 8], mobs: [], dungeon: true, zone: DUNGEON_ZONE, idx: 0,
  bosses: ['queen', 'giant', 'phoenix', 'dragon'], spots: [[150, 330], [450, 330], [150, 750], [450, 750]], respawn: 180,
  bossLv: 85, minLv: 70,
  /* every dungeon boss is Lv 85; each has its own character */
  traits: {
    queen:   { hp: 0.85, atk: 1, speed: 1.5, slam: 6.5, tier: 5, tip: '빠름' },
    giant:   { hp: 1.6,  atk: 1, speed: 0.8, slam: 6.5, tier: 6, tip: '체력 높음' },
    phoenix: { hp: 1,    atk: 1, speed: 1,   slam: 3.5, tier: 7, tip: '강타 자주' },
    dragon:  { hp: 1,    atk: 1.25, speed: 1, slam: 6.5, tier: 8, tip: '공격력 높음' },
  } };
DUNGEON_ZONE.areas.push(DUNGEON);
AREAS.dg = DUNGEON;
const bossHome = key => Object.values(AREAS).find(a => a.boss === key);

const MOBS = {
  slimeG:  { name: '초록 슬라임', sprite: 'slimeG', speed: 34 },
  mush:    { name: '버섯돌이',    sprite: 'mush',   speed: 30 },
  slimeB:  { name: '얼음 슬라임', sprite: 'slimeB', speed: 36 },
  batIce:  { name: '서리 박쥐',   sprite: 'batIce', speed: 52, fly: true },
  golemI:  { name: '얼음 골렘',   sprite: 'golemI', speed: 26 },
  slimeR:  { name: '용암 슬라임', sprite: 'slimeR', speed: 38 },
  golemR:  { name: '바위 골렘',   sprite: 'golemR', speed: 28 },
  batFire: { name: '불꽃 박쥐',   sprite: 'batFire', speed: 56, fly: true },
  batDark: { name: '그림자 박쥐', sprite: 'batDark', speed: 58, fly: true },
  golemS:  { name: '첨탑 수호석', sprite: 'golemS', speed: 30 },
};
const BOSSES = {
  queen:   { name: '요정 여왕', sprite: 'queen',   speed: 40 },
  giant:   { name: '서리 거인', sprite: 'giant',   speed: 30 },
  phoenix: { name: '불사조',    sprite: 'phoenix', speed: 48, fly: true },
  dragon:  { name: '고룡',      sprite: 'dragon',  speed: 36 },
};

const BOSS_RESPAWN = 180; // seconds
const INV_MAX = 40;

/* accessories: dropped by dungeon bosses (10%). one main option + 0~2 random lines */
const ACC_MAX = 20;
const ACC_DROP = 10; // %
const ACC_SLOTS = { ring: '반지', neck: '목걸이' };
const ACCS = {
  queen:   { name: '요정 여왕의 목걸이', slot: 'neck', main: ['eva', 3, 6],      color: '#ffb4e6' },
  giant:   { name: '서리 거인의 반지',   slot: 'ring', main: ['vit', 8, 15],     color: '#bfe9ff' },
  phoenix: { name: '불사조의 반지',      slot: 'ring', main: ['hpl', 3, 5],      color: '#ff9a5a' },
  dragon:  { name: '고룡의 목걸이',      slot: 'neck', main: ['critd', 15, 30],  color: '#ffd65c' },
};
const ACC_KEYS = ['queen', 'giant', 'phoenix', 'dragon'];

/* pickup pet: bought in the plaza shop, follows you and fetches drops */
const PET_PRICE = 30000, PET_RANGE = 150;
const PETS = {
  slime:  { name: '아기 슬라임', sprite: 'slimeG', scale: 2 },
  bat:    { name: '꼬마 박쥐',   sprite: 'batIce', scale: 2, fly: true },
  dragon: { name: '아기 용',     sprite: 'dragon', scale: 1.5 },
};
const PET_KEYS = ['slime', 'bat', 'dragon'];
/* pet option stone: 50% to roll new options (1~3 lines, about half a weapon option); fail keeps the old ones */
const PET_STONE_PRICE = 2000, PET_STONE_MAX = 100, PET_STONE_RATE = 50;

/* ---------- formulas ---------- */
const F = {
  needExp: L => Math.round(80 * Math.pow(1.12, L) + 25 * L),
  mobHp: L => Math.round(30 * Math.pow(1.078, L - 1)),
  mobAtk: L => Math.round(3 * Math.pow(1.058, L - 1) + 2),
  mobExp: L => Math.max(1, Math.round(6 * Math.pow(1.075, L - 1))),
  skillLv: L => Math.floor(L / 5) + 1,
  // early "새싹 보너스"
  early: L => L < 20 ? { exp: 2, drop: 15, own: 60, label: '새싹 보너스 · 경험치 ×2' }
            : L < 30 ? { exp: 1.5, drop: 10, own: 55, label: '새싹 보너스 · 경험치 ×1.5' }
            : { exp: 1, drop: 0, own: 40, label: '' },
};

function reqLevel(g, i) {
  if (g === 'n') return i === 1 ? 1 : (i - 1) * 10;
  if (g === 'r') return (2 * i - 1) * 10;
  if (g === 'u') return i === 1 ? 30 : 70;
  return 70;
}
function weaponDef(it) { return WEAPONS[it.type][it.g][it.i - 1]; }
function itemName(it) { return weaponDef(it)[0]; }
function itemAtk(it) { const d = weaponDef(it); return [d[1], d[2]]; }
function gradeLabel(it) {
  if (it.g === 'n') return it.i + '차';
  if (it.g === 'l') return '레전드';
  return GRADES[it.g].name + ' ' + ROMAN[it.i];
}
function optText(k, v) { const o = OPT_BY_KEY[k]; return o.n + ' +' + v + (o.stat ? '' : '%'); }

// merge partner rules: normal (2k-1,2k) → rare k; rare (1,2)→u1, (3,4)→u2; unique (1,2) → legend
function mergeResult(a, b) {
  if (!a || !b || a.u === b.u || a.type !== b.type || a.g !== b.g) return null;
  const lo = Math.min(a.i, b.i), hi = Math.max(a.i, b.i);
  if (a.g === 'n' && hi === lo + 1 && lo % 2 === 1) return { g: 'r', i: hi / 2 };
  if (a.g === 'r' && hi === lo + 1 && lo % 2 === 1) return { g: 'u', i: hi / 2 };
  if (a.g === 'u' && lo === 1 && hi === 2) return { g: 'l', i: 1 };
  return null;
}
function partnerIndex(g, i) {
  if (g === 'l') return 0;
  if (g === 'u') return i === 1 ? 2 : 1;
  return i % 2 === 1 ? i + 1 : i - 1;
}
function mergeOpts(a, b) {
  const o = { ...a.o };
  for (const k in b.o) o[k] = (o[k] || 0) + b.o[k];
  return o;
}
