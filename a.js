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
