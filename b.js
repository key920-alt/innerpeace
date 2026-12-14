'use strict';
/* Multiplayer (level 2): see friends in the same area, chat, shared boss HP.
Monsters and drops stay per player. Uses Firebase Realtime Database; falls back to solo play if it can't load. */
const FIREBASE_CONFIG = {
apiKey: 'AIzaSyBjVzCzRnRBB371rVplIIlZglWij_UNQdc',
authDomain: 'innerpeace-67c02.firebaseapp.com',
databaseURL: 'https://innerpeace-67c02-default-rtdb.asia-southeast1.firebasedatabase.app',
projectId: 'innerpeace-67c02',
storageBucket: 'innerpeace-67c02.firebasestorage.app',
messagingSenderId: '935304968419',
appId: '1:935304968419:web:89374401ea41a340e06dd6',
};

const MP = {
on: false, db: null, pid: null, me: null, offset: 0, others: {}, bosses: {}, joined: false, connected: false,
sendT: 0, beatT: 0, last: null, pendingDmg: 0, flushT: 0, joinAt: 0,

init() {
try {
if (!window.firebase || !firebase.initializeApp) return;
firebase.initializeApp(FIREBASE_CONFIG);
this.db = firebase.database();
this.on = true;
let pid = null;
try { pid = localStorage.getItem('innerpeace.pid'); } catch (e) {}
if (!pid) { pid = 'p' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem('innerpeace.pid', pid); } catch (e) {} }
this.pid = pid;
this.db.ref('.info/serverTimeOffset').on('value', s => { this.offset = s.val() || 0; });
this.db.ref('.info/connected').on('value', s => {
this.connected = !!s.val();
if (this.connected && this.joined) this.writeMe(true);
if (window.onNetChange) onNetChange();
});
} catch (e) { console.warn('multiplayer off', e); this.on = false; }
},
now() { return Date.now() + this.offset; },

/* ---- presence ---- */
join() {
if (!this.on || !CH) return;
this.me = this.db.ref('players/' + this.pid);
this.me.onDisconnect().remove();
this.joined = true; this.joinAt = this.now();
this.writeMe(true);
if (!this.listening) {
this.listening = true;
const pl = this.db.ref('players');
pl.on('child_added', s => this.upsert(s.key, s.val()));
pl.on('child_changed', s => this.upsert(s.key, s.val()));
pl.on('child_removed', s => { delete this.others[s.key]; });
this.db.ref('bosses').on('value', s => this.onBosses(s.val() || {}));
this.db.ref('chat').orderByChild('t').limitToLast(15).on('child_added', s => this.onChat(s.val()));
}
},
leave() {
if (!this.on || !this.joined) return;
SYNC.leaveArea();
this.joined = false;
try { this.me.onDisconnect().cancel(); this.me.remove(); } catch (e) {}
},
writeMe(full) {
if (!this.joined || !P || !W) return;
const d = { name: CH.name, job: CH.job, hair: CH.hair, cloth: CH.cloth, lv: CH.lv, area: W.id,
x: Math.round(P.x), y: Math.round(P.y), f: P.face, m: P.moving ? 1 : 0, ae: Math.round(W.ae || 0), pet: CH.pet && PETS[CH.pet] ? CH.pet : '', t: firebase.database.ServerValue.TIMESTAMP };
if (full) this.me.set(d); else this.me.update(d);
this.last = { x: d.x, y: d.y, area: d.area, m: d.m, lv: d.lv };
},
upsert(key, v) {
if (!v || key === this.pid) return;
const o = this.others[key];
if (!o) this.others[key] = { ...v, pid: key, rx: v.x, ry: v.y, walkT: 0, atkT: 0 };
else Object.assign(o, v);
},
tick(dt) {
if (!this.on || !this.joined) return;
this.sendT -= dt; this.beatT -= dt;
const L = this.last, moved = !L || L.area !== W.id || Math.abs(L.x - P.x) > 2 || Math.abs(L.y - P.y) > 2 || L.m !== (P.moving ? 1 : 0) || L.lv !== CH.lv;
if ((moved && this.sendT <= 0) || this.beatT <= 0) { this.sendT = 0.16; this.beatT = 5; this.writeMe(false); }
// smooth others
for (const k in this.others) {
const o = this.others[k];
o.rx += (o.x - o.rx) * Math.min(1, dt * 10); o.ry += (o.y - o.ry) * Math.min(1, dt * 10);
if (o.m) o.walkT += dt;
if (o.bubT > 0) o.bubT -= dt;
if (o.atkT > 0) o.atkT -= dt;
if (o.pet) { const px = o.rx - (o.f < 0 ? -1 : 1) * 26, py = o.ry + 4; if (o.px == null || Math.hypot(px - o.px, py - o.py) > 420) { o.px = px; o.py = py; } const k = Math.min(1, dt * 5); o.pmv = Math.hypot(px - o.px, py - o.py) > 4; if (Math.abs(px - o.px) > 1) o.pf = px > o.px ? 1 : -1; o.px += (px - o.px) * k; o.py += (py - o.py) * k; }
}
if (this.myBubT > 0) this.myBubT -= dt;
// boss damage flush + respawn
this.flushT -= dt;
if (this.flushT <= 0) { this.flushT = 0.3; this.flushDmg(); this.checkRespawn(); }
},
list(area) {
const now = this.now(), out = [];
for (const k in this.others) { const o = this.others[k]; if (now - (o.t || 0) < 20000 && (!area || o.area === area)) out.push(o); }
return out;
},
count() { return this.list().length + 1; },

/* ---- chat ---- */
say(text) {
text = String(text).trim().slice(0, 60); if (!text) return;
if (!this.on || !this.joined) { log(`${CH.name}: ${text}`, 'me'); this.myBub = text; this.myBubT = 4; return; }
this.db.ref('chat').push({ name: CH.name, pid: this.pid, area: W.id, text, t: firebase.database.ServerValue.TIMESTAMP });
},
onChat(c) {
if (!c || !c.text) return;
const fresh = this.now() - (c.t || 0) < 15000;
const where = c.area && c.area !== (W && W.id) ? ` (${c.area === 'plaza' ? '광장' : AREAS[c.area] ? AREAS[c.area].name : ''})` : '';
log(`${c.name}${where}: ${c.text}`, c.pid === this.pid ? 'me' : 'chat');
if (!fresh) return;
if (c.pid === this.pid) { this.myBub = c.text; this.myBubT = 4; }
else if (this.others[c.pid]) { this.others[c.pid].bub = c.text; this.others[c.pid].bubT = 4; }
},

/* ---- shared bosses ---- */
onBosses(all) {
this.bosses = all;
const sNow = this.now();
for (const id in AREAS) {
const a = AREAS[id]; if (!a.boss) continue;
const b = all[id];
const wasAlive = this.prevAlive && this.prevAlive[id];
if (b && b.alive) {
bossNext[id] = 0;
if (this.prevAlive && wasAlive === false) log(`👑 ${a.name}에 ${josa(BOSSES[a.boss].name, '이', '가')} 나타났다!`, 'gold');
} else if (b) {
bossNext[id] = NOW + Math.max(0, (b.next - sNow) / 1000);
if (wasAlive && b.killer) log(`👑 ${b.killer}님 일행이 ${josa(BOSSES[a.boss].name, '을', '를')} 쓰러뜨렸다!`, 'gold');
} else bossNext[id] = 0;
}
this.prevAlive = Object.fromEntries(Object.keys(AREAS).map(id => [id, !!(all[id] && all[id].alive)]));
this.syncLocalBoss();
},
syncLocalBoss() {
if (!W || W.isPlaza || !W.area.boss) return;
const b = this.bosses[W.id];
if (!b) { this.trySpawn(W.id); return; }
if (b.alive) {
if (!W.boss || W.boss.sid !== b.sid) {
if (W.boss) { const i = W.mobs.indexOf(W.boss); if (i >= 0) W.mobs.splice(i, 1); }
spawnBoss(); W.boss.sid = b.sid; W.boss.myDmg = 0; W.boss.max = b.max;
}
W.boss.max = b.max; W.boss.hp = Math.max(1, b.hp - this.pendingDmg);
} else if (W.boss && W.boss.sid === b.sid && !W.boss.dead) {
const m = W.boss;
if (m.myDmg >= m.max * 0.01) { killMob(m); }
else { m.dead = true; addFx('poof', m.x, m.y - 8, { big: true }); W.boss = null; W.timers.push({ t: 0.6, fn: () => { const i = W.mobs.indexOf(m); if (i >= 0) W.mobs.splice(i, 1); } }); }
bossNext[W.id] = NOW + Math.max(0, (b.next - this.now()) / 1000);
}
},
trySpawn(id) {
const a = AREAS[id], lv = a.lv[1] + 2;
const n = Math.max(1, this.list(id).length + (W && W.id === id ? 1 : 0));
const max = Math.round(F.mobHp(lv) * 15 * (1 + 0.6 * (n - 1)));
const sNow = this.now();
this.db.ref('bosses/' + id).transaction(cur => {
if (cur && (cur.alive || sNow < cur.next)) return; // nothing to do
return { alive: true, hp: max, max, sid: Math.random().toString(36).slice(2, 8), next: 0, born: sNow };
});
},
checkRespawn() {
if (!W || W.isPlaza || !W.area.boss) return;
const b = this.bosses[W.id];
if (!b || (!b.alive && this.now() >= b.next)) this.trySpawn(W.id);
},
bossHit(m, d) { m.myDmg = (m.myDmg || 0) + d; this.pendingDmg += d; },
flushDmg() {
if (!this.pendingDmg || !W || !W.boss) { this.pendingDmg = 0; return; }
const d = this.pendingDmg, sid = W.boss.sid, id = W.id, name = CH.name, sNow = this.now();
this.pendingDmg = 0;
this.db.ref('bosses/' + id).transaction(cur => {
if (!cur || !cur.alive || cur.sid !== sid) return;
cur.hp = Math.max(0, cur.hp - d);
if (cur.hp <= 0) { cur.alive = false; cur.next = sNow + BOSS_RESPAWN * 1000; cur.killer = name; }
return cur;
});
},
};
/* InnerPeace – engine: world, combat, monsters, drops, saving */

const SKEY = 'innerpeace.v1';
let store = loadStore();
let CH = null;   // current character (saved)
let S = null;    // derived stats
let P = null;    // player runtime
let W = null;    // current area runtime
const bossNext = {};      // areaId -> time (s) the boss comes back; 0 = alive
const bossAnnounced = {};
let NOW = 0, autoMode = false, running = false, lastSave = 0;

function loadStore() {
try { const s = JSON.parse(localStorage.getItem(SKEY)); if (s && Array.isArray(s.chars)) return s; } catch (e) {}
return { chars: [null, null, null], sound: true };
}
function saveStore() {
if (CH && P) { CH.x = Math.round(P.x); CH.y = Math.round(P.y); }
try { localStorage.setItem(SKEY, JSON.stringify(store)); return true; } catch (e) { return false; }
}

/* ---------- items ---------- */
function rollCount(boss) {
const d = boss ? [15, 35, 35, 15] : [50, 30, 15, 5];
let r = Math.random() * 100;
for (let i = 0; i < 4; i++) { if ((r -= d[i]) < 0) return i + 1; }
return 1;
}
function rollOpts(tier, n) {
const keys = OPTS.map(o => o.k).sort(() => Math.random() - 0.5).slice(0, n);
const f = 0.45 + 0.55 * (tier / 8), o = {};
keys.forEach(k => { const d = OPT_BY_KEY[k]; o[k] = Math.max(d.lo, d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1) * f)); });
return o;
}
function makeItem(c, type, g, i, o) { return { u: c.uid++, type, g, i, o: o || {} }; }
function codexKey(it) { return it.type + ':' + it.g + ':' + it.i; }
function codexMark(c, it) { c.codex[codexKey(it)] = 1; }
function equipped(c) { return c.inv.find(it => it.u === c.equip) || null; }
function canEquip(c, it) { return it.type === JOBS[c.job].weapon && c.lv >= reqLevel(it.g, it.i); }

function newChar(name, job, hair, cloth) {
const c = { name, job, hair, cloth, lv: 1, exp: 0, pts: 0, alloc: { str: 0, dex: 0, vit: 0, int: 0, luk: 0 },
inv: [], equip: 0, accs: [], ring: 0, neck: 0, pet: null, codex: {}, area: 'plaza', x: PLAZA.spawn[0], y: PLAZA.spawn[1], uid: 1, created: Date.now(), kills: 0 };
const w = makeItem(c, JOBS[job].weapon, 'n', 1, rollOpts(1, 1));
c.inv.push(w); c.equip = w.u; codexMark(c, w);
return c;
}

/* ---------- stats ---------- */
function calc(c) {
const j = JOBS[c.job], w = equipped(c), o = { ...(w ? w.o : {}) };
/* worn ring + necklace add their options on top of the weapon's */
for (const slot of ['ring', 'neck']) { const a = accWorn(c, slot); if (a) for (const k in a.o) o[k] = (o[k] || 0) + a.o[k]; }
/* pet options (from pet option stones) */
if (c.pet && PETS[c.pet] && c.petOpt) for (const k in c.petOpt) if (OPT_BY_KEY[k]) o[k] = (o[k] || 0) + c.petOpt[k];
const st = {};
for (const k in STAT_NAMES) st[k] = j.stats[k] + c.alloc[k] + (o[k] || 0);
const wt = WTYPES[j.weapon];
const main = j.main.reduce((a, k) => a + st[k], 0) / j.main.length;
const [lo, hi] = w ? itemAtk(w) : [3, 5];
const mult = (1 + main * 0.015) * (1 + (o[wt.kind] || 0) / 100);
const aspdBase = (o.aspd || 0) + st.dex * 0.5;
return { ...st, main, lo: lo * mult, hi: hi * mult, crit: Math.min(80, 5 + st.luk * 0.5 + (o.crit || 0)), critd: 150 + (o.critd || 0),
acc: o.acc || 0, aspdBase, hpl: o.hpl || 0, mpl: o.mpl || 0, eva: Math.min(40, o.eva || 0), move: 1 + (o.move || 0) / 100,
hpMax: 80 + st.vit * 12 + c.lv * 8, mpMax: 40 + st.int * 6 + c.lv * 3, wt, w };
}
function attackInterval() {
const buf = P.buffs.aspd && P.buffs.aspd.until > NOW ? P.buffs.aspd.val : 0;
const a = Math.min(60, S.aspdBase + buf);
return S.wt.interval / (1 + a / 100);
}
function refreshStats() { S = calc(CH); if (P) { P.hp = Math.min(P.hp, S.hpMax); P.mp = Math.min(P.mp, S.mpMax); } }

/* ---------- world ---------- */
const mapCache = {};
let plazaImg = null;
function getAreaMap(id) { return mapCache[id] || (mapCache[id] = id === 'dg' ? buildDungeonMap() : buildAreaMap(AREAS[id])); }

function enterArea(id, spawnAt) {
SYNC.leaveArea();
const isPlaza = id === 'plaza';
const area = isPlaza ? null : AREAS[id];
W = { id, area, isPlaza, mobs: [], drops: [], projs: [], aoes: [], fx: [], texts: [], timers: [], tele: [], portals: [],
w: isPlaza ? PLAZA.w : AREA_BW * MAP_SCALE, h: isPlaza ? PLAZA.h : AREA_BH * MAP_SCALE,
img: isPlaza ? plazaImg : getAreaMap(id), scale: MAP_SCALE, ae: MP.on ? MP.now() : Date.now(), pendingSpawn: 0, dgPending: {} };
if (isPlaza) {
PLAZA.portals.forEach(p => W.portals.push({ x: p.x, y: p.y, zone: p.zone, kind: p.zone === 'dungeon' ? 'dungeon' : 'zone' }));
} else if (area.dungeon) {
W.portals.push({ x: W.w / 2, y: W.h - 40, kind: 'plaza' });
area.bosses.forEach((_, k) => spawnDgBoss(k));
} else {
W.portals.push({ x: W.w / 2, y: W.h - 40, kind: 'plaza' });
const other = area.zone.areas[1 - area.idx];
W.portals.push({ x: W.w / 2, y: 54, kind: 'area', to: other.id });
const n = area.boss ? 13 : 15;
for (let i = 0; i < n; i++) spawnMob(true);
if (area.boss && !MP.on && !(bossNext[id] > NOW)) spawnBoss();
}
if (spawnAt) { P.x = spawnAt[0]; P.y = spawnAt[1]; }
else if (isPlaza) { P.x = PLAZA.spawn[0]; P.y = PLAZA.spawn[1]; }
else { P.x = W.w / 2; P.y = W.h - 100; }
P.portalLock = 1.2; P.target = null;
CH.area = id;
if (isPlaza) setAuto(false);
if (MP.on) { MP.syncLocalBoss(); if (MP.joined) MP.writeMe(false); }
PET.st = null;
SYNC.enterArea();
onAreaChanged();
if (area && area.dungeon && CH.lv < area.minLv) log(`⚠️ 시련의 던전은 권장 Lv ${area.minLv}+ 예요. 보스가 모두 Lv ${area.bossLv}이라 많이 위험해요!`, 'gold');
saveStore();
}

function randLv(a) { return a.lv[0] + Math.floor(Math.random() * (a.lv[1] - a.lv[0] + 1)); }
function buildMob(key, lv, x, y) {
const def = MOBS[key], hp = F.mobHp(lv);
return { id: SYNC.newId(), key, name: def.name, spr: mobSprite(def.sprite), x, y, lv, hp, max: hp, atk: F.mobAtk(lv), exp: F.mobExp(lv),
speed: def.speed, fly: def.fly, scale: 3, r: 14, atkT: 1, hitT: 0, stunU: 0, aggro: false, wanderT: Math.random() * 2, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: Math.random() * 6 };
}
function spawnMob(initial) {
if (SYNC.following) return;
const a = W.area, key = a.mobs[Math.floor(Math.random() * a.mobs.length)];
let x, y, tries = 0;
do { x = 40 + Math.random() * (W.w - 80); y = 130 + Math.random() * (W.h - 330); tries++; }
while (tries < 30 && P && Math.hypot(x - P.x, y - P.y) < (initial ? 160 : 260));
W.mobs.push(buildMob(key, randLv(a), x, y));
}
function buildDgBoss(k) {
const a = DUNGEON, key = a.bosses[k], def = BOSSES[key], tr = a.traits[key], lv = a.bossLv, [x, y] = a.spots[k];
const hp = Math.round(F.mobHp(lv) * 15 * tr.hp);
/* home: the weapon tier this boss drops (5 / 6 / 7 / 8) */
const home = { tiers: [tr.tier, tr.tier] };
return { id: SYNC.newId(), key, name: def.name, spr: mobSprite(def.sprite), x, y, lv, hp, max: hp, atk: Math.round(F.mobAtk(lv) * 1.8 * tr.atk), exp: F.mobExp(lv) * 30,
speed: def.speed * tr.speed, fly: def.fly, scale: 4, r: 26, atkT: 1.5, hitT: 0, stunU: 0, aggro: false, wanderT: 1, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: 0,
boss: true, slamT: Math.min(5, tr.slam), slamEvery: tr.slam, dg: k, home, homeX: x, homeY: y };
}
function spawnDgBoss(k) {
if (SYNC.following || !W || W.id !== 'dg') return;
const b = buildDgBoss(k);
W.mobs.push(b);
addFx('ring', b.x, b.y, { r: 70, col: '#b48cff', thick: true });
}
function spawnBoss() {
const a = W.area, def = BOSSES[a.boss], lv = a.lv[1] + 2, hp = F.mobHp(lv) * 15;
const b = { key: a.boss, name: def.name, spr: mobSprite(def.sprite), x: W.w / 2, y: 260, lv, hp, max: hp, atk: F.mobAtk(lv) * 2, exp: F.mobExp(lv) * 30,
speed: def.speed, fly: def.fly, scale: 6, r: 34, atkT: 1.5, hitT: 0, stunU: 0, aggro: false, wanderT: 1, tx: W.w / 2, ty: 260, kx: 0, ky: 0, face: 1, ph: 0,
boss: true, slamT: 5 };
W.mobs.push(b); W.boss = b; bossNext[W.id] = 0;
}

/* ---------- player ---------- */
function makePlayer() {
S = calc(CH);
P = { x: CH.x || PLAZA.spawn[0], y: CH.y || PLAZA.spawn[1], hp: S.hpMax, mp: S.mpMax, face: 1, atkT: 0, moving: false, walkT: 0,
buffs: {}, cds: [0, 0, 0], hurtT: 0, lastHit: -99, dead: false, target: null, portalLock: 0, dash: null };
}
function nearestMob(x, y, maxD) {
let best = null, bd = maxD;
for (const m of W.mobs) { if (m.dead) continue; const d = Math.hypot(m.x - x, m.y - y) - m.r; if (d < bd) { bd = d; best = m; } }
return best;
}
function distTo(m) { return Math.hypot(m.x - P.x, m.y - P.y) - m.r; }

/* ---------- combat ---------- */
function rollDmg(mult) {
let d = (S.lo + Math.random() * (S.hi - S.lo)) * mult;
const crit = Math.random() * 100 < S.crit;
if (crit) d *= S.critd / 100;
return { d: Math.max(1, Math.round(d)), crit };
}
function skillMult(sk) { return 1 + 0.08 * (F.skillLv(CH.lv) - 1); }

function hitMob(m, mult, o = {}) {
if (!m || m.dead) return;
const hit = Math.min(100, Math.max(45, 92 + S.acc + (CH.lv - m.lv) * 2));
if (Math.random() * 100 > hit) { addText(m.x, m.y - m.spr.h * m.scale - 4, 'MISS', 'miss'); return; }
const { d, crit } = rollDmg(mult);
m.hp -= d; m.hitT = 0.12; m.aggro = true;
if (m.boss && m.dg == null && MP.on) MP.bossHit(m, d);
else SYNC.myHit(m, d);
SYNC.ev(['d', Math.round(m.x), Math.round(m.y - m.spr.h * m.scale - 6), d, crit ? 1 : 0]);
if (!m.boss) { const a = Math.atan2(m.y - P.y, m.x - P.x); m.kx += Math.cos(a) * (crit ? 9 : 4); m.ky += Math.sin(a) * (crit ? 9 : 4); }
addText(m.x + (Math.random() * 16 - 8), m.y - m.spr.h * m.scale - 6, String(d), crit ? 'crit' : 'dmg');
addFx('spark', m.x, m.y - m.spr.h * m.scale / 2, { crit });
if (crit) { shake(m.boss ? 6 : 4, 0.15); hitstop(0.05); sfx('crit'); } else sfx(o.sound || 'hit');
if (S.hpl) P.hp = Math.min(S.hpMax, P.hp + d * S.hpl / 100 * 0.25);
if (S.mpl) P.mp = Math.min(S.mpMax, P.mp + d * S.mpl / 100 * 0.25);
if (m.hp <= 0) { if (m.remote || (m.boss && m.dg == null && MP.on)) m.hp = 1; else killMob(m); }
}
function killMob(m) {
m.dead = true; m.hp = 0;
addFx('poof', m.x, m.y - 8, { big: m.boss });
const reward = SYNC.killShare(m);
if (reward) {
CH.kills = (CH.kills || 0) + 1;
gainExp(m.exp);
const early = F.early(CH.lv);
const chance = m.boss ? 100 : 30 + S.luk + early.drop;
if (Math.random() * 100 < chance) dropItem(m.x, m.y, m.boss, m.home);
if (m.boss && Math.random() < 0.3) dropItem(m.x + 30, m.y + 10, true, m.home);
if (m.dg != null && Math.random() * 100 < ACC_DROP) dropAcc(m.x - 30, m.y + 10, m.key);
}
if (m.dg != null) {
const k = m.dg, sec = DUNGEON.respawn, when = sec >= 60 && sec % 60 === 0 ? sec / 60 + '분' : sec + '초';
log(reward ? `👑 ${josa(m.name, '을', '를')} 쓰러뜨렸다! ${when} 뒤 다시 나타나요` : `👑 ${m.name} 처치! (기여도가 부족해 보상은 없어요)`, 'gold'); sfx('boss'); shake(10, 0.4);
if (W.boss === m) W.boss = null;
if (!m.remote) scheduleDgBoss(k);
} else if (m.boss) {
bossNext[W.id] = NOW + BOSS_RESPAWN; bossAnnounced[W.id] = false; W.boss = null;
if (!MP.on) log(`👑 ${josa(m.name, '을', '를')} 쓰러뜨렸다! 3분 뒤 다시 나타나요`, 'gold');
else log(`👑 보스 보상을 받았어요!`, 'gold');
sfx('boss');
shake(10, 0.4);
} else if (!m.remote) {
const w = W; w.pendingSpawn = (w.pendingSpawn || 0) + 1;
w.timers.push({ t: 6 + Math.random() * 3, fn: () => { w.pendingSpawn--; if (W === w && !W.isPlaza) spawnMob(false); } });
}
W.timers.push({ t: 0.6, fn: () => { const i = W.mobs.indexOf(m); if (i >= 0) W.mobs.splice(i, 1); } });
}
function scheduleDgBoss(k) {
const w = W; if (w.dgPending[k]) return; w.dgPending[k] = 1;
w.timers.push({ t: DUNGEON.respawn, fn: () => { delete w.dgPending[k]; if (W === w && !SYNC.following && !W.mobs.some(b => b.dg === k && !b.dead)) { spawnDgBoss(k); log(`👑 ${josa(BOSSES[DUNGEON.bosses[k]].name, '이', '가')} 다시 나타났다!`, 'gold'); } } });
}
function dropItem(x, y, boss, home) {
const a = home || W.area, e = F.early(CH.lv);
const tier = boss ? a.tiers[1] : a.tiers[Math.random() < 0.5 ? 0 : 1];
const own = JOBS[CH.job].weapon;
let type = own;
if (!boss && Math.random() * 100 >= e.own) { const others = WTYPE_KEYS.filter(t => t !== own); type = others[Math.floor(Math.random() * others.length)]; }
const n = rollCount(boss);
const it = makeItem(CH, type, 'n', tier, rollOpts(tier, n));
W.drops.push({ x: x + Math.random() * 20 - 10, y: y + Math.random() * 10, it, t: 0, life: 90, n });
sfx(n >= 3 ? 'drop3' : 'drop');
}
/* accessories */
function makeAcc(c, key) {
const d = ACCS[key], [mk, lo, hi] = d.main, o = { [mk]: lo + Math.floor(Math.random() * (hi - lo + 1)) };
const extra = Math.floor(Math.random() * 3);
OPTS.map(x => x.k).filter(k => k !== mk).sort(() => Math.random() - 0.5).slice(0, extra).forEach(k => {
const od = OPT_BY_KEY[k]; o[k] = Math.max(od.lo, od.lo + Math.floor(Math.random() * (od.hi - od.lo + 1)));
});
return { u: c.uid++, acc: key, o };
}
function accsOf(c) { if (!Array.isArray(c.accs)) c.accs = []; return c.accs; }
function accWorn(c, slot) { const u = c[slot]; return u ? accsOf(c).find(a => a.u === u) || null : null; }
function accName(a) { return ACCS[a.acc] ? ACCS[a.acc].name : '악세사리'; }
function dropAcc(x, y, key) {
if (!ACCS[key]) return;
const it = makeAcc(CH, key);
W.drops.push({ x: x + Math.random() * 20 - 10, y: y + Math.random() * 10, it, t: 0, life: 120, n: 4, acc: true });
sfx('drop3'); log(`💍 ${accName(it)}이 떨어졌어요!`, 'gold');
}
/* pick up drop i (player or pet). returns true if taken */
function canTake(d) { return d.acc || store.skipOther === false || d.it.type === JOBS[CH.job].weapon; }
function takeDrop(i) {
const d = W.drops[i];
if (d.acc) {
if (accsOf(CH).length >= ACC_MAX) { if (!d.warned) { d.warned = 1; toast('악세사리 칸이 가득 찼어요'); } return false; }
CH.accs.push(d.it); CH.codex['acc:' + d.it.acc] = 1; W.drops.splice(i, 1);
log(`💍 획득 · ${accName(d.it)} (옵션 ${Object.keys(d.it.o).length})`, 'gold');
sfx('pick'); bumpBag(); return true;
}
if (CH.inv.length >= INV_MAX) { if (!d.warned) { d.warned = 1; toast('가방이 가득 찼어요'); } return false; }
CH.inv.push(d.it); codexMark(CH, d.it); W.drops.splice(i, 1);
const own = d.it.type === JOBS[CH.job].weapon;
log(`획득 · ${itemName(d.it)} (${d.it.i}차, 옵션 ${d.n})${own ? '' : ' · 다른 직업 무기'}`, d.n >= 4 ? 'gold' : d.n >= 3 ? 'cyan' : '');
sfx('pick'); bumpBag(); return true;
}
function bagFull(d) { return d.acc ? accsOf(CH).length >= ACC_MAX : CH.inv.length >= INV_MAX; }

/* pickup pet: follows the player and fetches drops within PET_RANGE */
const PET = {
st: null,
has() { return !!(CH && CH.pet && PETS[CH.pet]); },
tick(dt) {
if (!this.has() || !P || !W) { this.st = null; return; }
if (!this.st) this.st = { x: P.x - 26, y: P.y + 4, tgt: null, face: 1, t: 0, moving: false };
const s = this.st; s.t += dt;
if (s.tgt && !W.drops.includes(s.tgt)) s.tgt = null;
if (s.tgt && bagFull(s.tgt)) { s.tgt.petT = 0; s.tgt = null; }
if (!s.tgt && !P.dead) {
let best = null, bd = PET_RANGE;
for (const d of W.drops) { if (d.t < 0.4 || !canTake(d) || bagFull(d)) continue; const dd = Math.hypot(d.x - P.x, d.y - P.y); if (dd < bd) { bd = dd; best = d; } }
if (best) { s.tgt = best; best.petT = 1; }
}
let tx, ty, sp;
if (s.tgt) { tx = s.tgt.x; ty = s.tgt.y; sp = 280; }
else { tx = P.x - P.face * 26; ty = P.y + 4; sp = Math.max(110, Math.hypot(tx - s.x, ty - s.y) * 4); }
const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
if (d > 2) { const step = Math.min(d, sp * dt); s.x += dx / d * step; s.y += dy / d * step; if (Math.abs(dx) > 1) s.face = dx > 0 ? 1 : -1; }
s.moving = d > 4;
if (s.tgt && d < 12) { const t = s.tgt, i = W.drops.indexOf(t); t.petT = 0; s.tgt = null; if (i >= 0) takeDrop(i); }
if (Math.hypot(P.x - s.x, P.y - s.y) > 420) { s.x = P.x - 26; s.y = P.y + 4; if (s.tgt) { s.tgt.petT = 0; s.tgt = null; } }
},
};

function gainExp(v) {
const e = F.early(CH.lv);
CH.exp += Math.round(v * e.exp);
let up = false;
while (CH.exp >= F.needExp(CH.lv)) { CH.exp -= F.needExp(CH.lv); levelUp(); up = true; }
return up;
}
function levelUp() {
const oldSk = F.skillLv(CH.lv);
CH.lv++; CH.pts += 3; refreshStats();
P.hp = S.hpMax; P.mp = S.mpMax;
addFx('level', P.x, P.y); addText(P.x, P.y - 60, 'LEVEL UP!', 'lvl'); sfx('level');
log(`🎉 레벨 ${CH.lv}! 스탯 포인트 +3`, 'cyan');
if (F.skillLv(CH.lv) > oldSk) { addText(P.x, P.y - 82, '스킬 레벨 업!', 'sk'); }
SKILLS[CH.job].forEach(sk => { if (sk.lv === CH.lv) { log(`✨ 새 스킬: ${sk.name}`, 'cyan'); toast(`새 스킬 ${sk.name}!`); } });
if (CH.lv === 20 || CH.lv === 30) log(CH.lv === 30 ? '새싹 보너스가 끝났어요. 이제 합성과 보스로 성장해요!' : '새싹 보너스가 경험치 ×1.5로 바뀌었어요', 'dim');
if (CH.pts >= 3 && !CH.seenPts) { CH.seenPts = 1; toast('스탯 포인트가 생겼어요 · 아래 스탯 버튼'); }
saveStore(); refreshHudStatic();
}

function hurtPlayer(dmg, src) {
if (P.dead) return;
if (Math.random() * 100 < S.eva) { addText(P.x, P.y - 50, '회피', 'miss'); return; }
if (P.buffs.def && P.buffs.def.until > NOW) dmg *= (1 - P.buffs.def.val / 100);
if (P.buffs.shield && P.buffs.shield.until > NOW && P.mp > 0) {
const absorb = Math.min(dmg, P.mp * 2); P.mp -= absorb / 2; dmg -= absorb;
if (absorb > 0) addFx('shieldhit', P.x, P.y - 24);
}
dmg = Math.round(dmg);
if (dmg <= 0) return;
P.hp -= dmg; P.hurtT = 0.25; P.lastHit = NOW;
addText(P.x + (Math.random() * 10 - 5), P.y - 52, '-' + dmg, 'hurt');
sfx('hurt');
if (P.hp <= 0) die();
}
function die() {
P.hp = 0; P.dead = true; setAuto(false);
showDeath(true);
setTimeout(() => { if (!P) return; P.dead = false; refreshStats(); P.hp = S.hpMax; P.mp = S.mpMax; showDeath(false); enterArea('plaza'); }, 2600);
}

/* attacks */
function basicAttack(t) {
P.face = t.x >= P.x ? 1 : -1;
const kind = S.wt.kind;
SYNC.ev(['a', kind, Math.round(P.x), Math.round(P.y), Math.round(t.x), Math.round(t.y)]);
if (kind === 'melee') {
addFx('slash', (P.x + t.x) / 2, (P.y + t.y) / 2 - 18, { a: Math.atan2(t.y - P.y, t.x - P.x), fist: CH.job === 'fighter' });
hitMob(t, 1);
} else {
const a = Math.atan2(t.y - 20 - (P.y - 22), t.x - P.x);
W.projs.push({ kind: kind === 'magic' ? 'bolt' : 'arrow', x: P.x, y: P.y - 22, a, sp: 460, target: t, mult: 1, life: 1.2 });
sfx(kind === 'magic' ? 'zap' : 'bow');
}
}
function useSkill(i) {
if (P.dead || W.isPlaza) return;
const sk = SKILLS[CH.job][i];
if (CH.lv < sk.lv) { toast(`Lv ${sk.lv}에 열려요`); return; }
if (P.cds[i] > 0) return;
if (sk.mp && P.mp < sk.mp) { toast('MP가 부족해요'); return; }
const t = (P.target && !P.target.dead && distTo(P.target) < 260) ? P.target : nearestMob(P.x, P.y, 260);
const needT = ['pierce', 'rain', 'dash', 'combo', 'fireball'].includes(sk.kind);
if (needT && !t) { toast('가까운 몬스터가 없어요'); return; }
if (sk.kind === 'combo' && distTo(t) > 70) { toast('더 가까이 가야 해요'); return; }
if (sk.mp) P.mp -= sk.mp;
P.cds[i] = sk.cd;
const m = sk.mult ? sk.mult * skillMult(sk) : 0, dur = (sk.dur || 0) + 0.2 * (F.skillLv(CH.lv) - 1);
if (t) P.face = t.x >= P.x ? 1 : -1;
sfx('skill');
{ const ex = sk.kind === 'dash' && t ? (() => { const a = Math.atan2(t.y - P.y, t.x - P.x), dist = Math.min(sk.dist, Math.hypot(t.x - P.x, t.y - P.y) + 30); return [P.x + Math.cos(a) * dist, P.y + Math.sin(a) * dist]; })() : t ? [t.x, t.y] : [P.x, P.y];
SYNC.ev(['s', CH.job, i, Math.round(P.x), Math.round(P.y), Math.round(ex[0]), Math.round(ex[1])]); }
switch (sk.kind) {
case 'pierce': {
const a = Math.atan2(t.y - P.y, t.x - P.x);
W.projs.push({ kind: 'pierce', x: P.x, y: P.y - 22, a, sp: 620, mult: m, life: 0.6, hit: new Set() });
break; }
case 'rain':
W.aoes.push({ x: t.x, y: t.y, r: sk.radius, hits: sk.hits, every: 0.28, next: 0.25, mult: m, bolt: !!sk.bolt });
addFx('circle', t.x, t.y, { r: sk.radius, dur: sk.hits * 0.28 + 0.3, col: sk.bolt ? '#ffe680' : '#bfe9ff' });
break;
case 'aspd':
P.buffs.aspd = { val: sk.val, until: NOW + dur };
if (sk.dash && t) { const a = Math.atan2(P.y - t.y, P.x - t.x); P.dash = { vx: Math.cos(a) * -sk.dash / 0.15, vy: Math.sin(a) * -sk.dash / 0.15, t: 0.15 }; }
addFx('aura', P.x, P.y, { col: '#7ee0ff', dur }); addText(P.x, P.y - 70, sk.name, 'sk');
break;
case 'def':
P.buffs.def = { val: sk.val, until: NOW + dur }; addFx('aura', P.x, P.y, { col: '#ffd65c', dur }); addText(P.x, P.y - 70, sk.name, 'sk');
break;
case 'shield':
P.buffs.shield = { until: NOW + dur }; addFx('aura', P.x, P.y, { col: '#b48cff', dur }); addText(P.x, P.y - 70, sk.name, 'sk');
break;
case 'dash': {
const a = Math.atan2(t.y - P.y, t.x - P.x), dist = Math.min(sk.dist, Math.hypot(t.x - P.x, t.y - P.y) + 30);
const x0 = P.x, y0 = P.y, x1 = clamp(P.x + Math.cos(a) * dist, 20, W.w - 20), y1 = clamp(P.y + Math.sin(a) * dist, 40, W.h - 20);
P.dash = { vx: (x1 - x0) / 0.12, vy: (y1 - y0) / 0.12, t: 0.12 };
addFx('streak', x0, y0 - 20, { x1, y1: y1 - 20 });
for (const mm of W.mobs) if (!mm.dead && segDist(mm.x, mm.y - 10, x0, y0, x1, y1) < mm.r + 22) hitMob(mm, m, { sound: 'slash' });
break; }
case 'spin':
for (let k = 0; k < sk.hits; k++) W.timers.push({ t: k * 0.2, fn: () => { addFx('ring', P.x, P.y - 10, { r: sk.radius, col: '#dce4f0' }); for (const mm of W.mobs) if (!mm.dead && Math.hypot(mm.x - P.x, mm.y - P.y) < sk.radius + mm.r) hitMob(mm, m, { sound: 'slash' }); } });
break;
case 'combo':
for (let k = 0; k < sk.hits; k++) W.timers.push({ t: k * 0.09, fn: () => { if (!t.dead) { addFx('slash', t.x + (Math.random() * 16 - 8), t.y - 16 - Math.random() * 14, { a: Math.random() * 6, fist: true }); hitMob(t, m); } } });
break;
case 'quake':
addFx('ring', P.x, P.y, { r: sk.radius, col: '#ffb070', thick: true }); shake(5, 0.2);
for (const mm of W.mobs) if (!mm.dead && Math.hypot(mm.x - P.x, mm.y - P.y) < sk.radius + mm.r) { hitMob(mm, m); if (!mm.boss) mm.stunU = NOW + sk.stun; }
break;
case 'fireball': {
const a = Math.atan2(t.y - 20 - (P.y - 22), t.x - P.x);
W.projs.push({ kind: 'fireball', x: P.x, y: P.y - 22, a, sp: 380, target: t, mult: m, r: sk.radius, life: 1.4 });
break; }
}
refreshSkillButtons();
}
function segDist(px, py, x0, y0, x1, y1) {
const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l));
return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xac00) % 28 > 0 ? a : b); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* ---------- effects ---------- */
let shakeAmt = 0, shakeT = 0, stopT = 0;
function shake(a, t) { shakeAmt = Math.max(shakeAmt, a); shakeT = Math.max(shakeT, t); }
function hitstop(t) { stopT = Math.max(stopT, t); }
function addFx(type, x, y, o = {}) { W.fx.push({ type, x, y, t: 0, dur: o.dur || ({ spark: 0.25, poof: 0.5, slash: 0.18, ring: 0.35, level: 1.1, streak: 0.25, shieldhit: 0.3, boom: 0.4, bolt: 0.3 }[type] || 0.4), ...o }); }
function addText(x, y, txt, cls) { W.texts.push({ x, y, txt, cls, t: 0, dur: cls === 'lvl' ? 1.4 : cls === 'crit' ? 0.9 : 0.75 }); }

/* ---------- main loop ---------- */
const input = { jx: 0, jy: 0, keys: {}, attackHeld: false, attackTap: 0 };
let lastT = 0;
function loop(ts) {
if (!running) return;
requestAnimationFrame(loop);
let dt = Math.min(0.05, (ts - lastT) / 1000 || 0); lastT = ts;
if (stopT > 0) { stopT -= dt; dt *= 0.08; }
NOW += dt;
update(dt);
render();
hudTick();
if (NOW - lastSave > 10) { lastSave = NOW; saveStore(); }
}

function update(dt) {
// timers
for (let i = W.timers.length - 1; i >= 0; i--) { const tm = W.timers[i]; tm.t -= dt; if (tm.t <= 0) { W.timers.splice(i, 1); tm.fn(); } }
// boss timers across the world
MP.tick(dt);
SYNC.tick(dt);
if (!MP.on) for (const id in bossNext) {
if (bossNext[id] && NOW >= bossNext[id] && !bossAnnounced[id]) {
bossAnnounced[id] = true; const a = AREAS[id];
log(`👑 ${a.name}에 ${josa(BOSSES[a.boss].name, '이', '가')} 나타났다!`, 'gold');
if (W.id === id && !W.boss) spawnBoss(); else bossNext[id] = 0;
}
}
for (let i = 0; i < 3; i++) if (P.cds[i] > 0) P.cds[i] = Math.max(0, P.cds[i] - dt);
if (P.portalLock > 0) P.portalLock -= dt;

if (!P.dead) updatePlayer(dt);
PET.tick(dt);
updateMobs(dt);
updateProjs(dt);
// aoes
for (let i = W.aoes.length - 1; i >= 0; i--) {
const a = W.aoes[i]; a.next -= dt;
if (a.next <= 0) {
a.next = a.every; a.hits--;
for (let k = 0; k < (a.bolt ? 1 : 5); k++) addFx(a.bolt ? 'bolt' : 'arrowfall', a.x + (Math.random() * 2 - 1) * a.r * 0.6, a.y + (Math.random() * 2 - 1) * a.r * 0.4);
if (!a.ghost) for (const m of W.mobs) if (!m.dead && Math.hypot(m.x - a.x, m.y - a.y) < a.r + m.r) hitMob(m, a.mult, { sound: a.bolt ? 'zap' : 'hit' });
if (a.bolt && !a.ghost) shake(3, 0.1);
if (a.hits <= 0) W.aoes.splice(i, 1);
}
}
// drops
for (let i = W.drops.length - 1; i >= 0; i--) {
const d = W.drops[i]; d.t += dt;
if (d.t > d.life) { W.drops.splice(i, 1); continue; }
if (!canTake(d)) continue;
if (!P.dead && d.t > 0.4 && Math.hypot(d.x - P.x, d.y - P.y) < 30) takeDrop(i);
}
for (let i = W.fx.length - 1; i >= 0; i--) { const f = W.fx[i]; f.t += dt; if (f.t > f.dur) W.fx.splice(i, 1); }
for (let i = W.texts.length - 1; i >= 0; i--) { const t = W.texts[i]; t.t += dt; if (t.t > t.dur) W.texts.splice(i, 1); }
if (shakeT > 0) { shakeT -= dt; if (shakeT <= 0) shakeAmt = 0; }

// regen
const calm = NOW - P.lastHit > 4;
const hpR = W.isPlaza ? 0.2 : calm ? 0.03 : 0.006, mpR = W.isPlaza ? 0.2 : 0.025;
if (!P.dead) { P.hp = Math.min(S.hpMax, P.hp + S.hpMax * hpR * dt); P.mp = Math.min(S.mpMax, P.mp + S.mpMax * mpR * dt); }
}

function updatePlayer(dt) {
let mx = input.jx, my = input.jy;
const k = input.keys;
if (k.ArrowLeft || k.a) mx -= 1; if (k.ArrowRight || k.d) mx += 1; if (k.ArrowUp || k.w) my -= 1; if (k.ArrowDown || k.s) my += 1;
const manualMove = Math.hypot(mx, my) > 0.15;
if (manualMove && autoMode) setAuto(false, true);
P.target = P.target && !P.target.dead ? P.target : null;
let wantAttack = false, tgt = null;

if (P.dash) {
P.x += P.dash.vx * dt; P.y += P.dash.vy * dt; P.dash.t -= dt; if (P.dash.t <= 0) P.dash = null;
} else if (autoMode && !W.isPlaza) {
const r = autoBrain();
mx = r.mx; my = r.my; tgt = r.t; wantAttack = r.attack;
} else {
const range = JOBS[CH.job].range;
tgt = nearestMob(P.x, P.y, range + 8);
wantAttack = (input.attackHeld || input.attackTap > 0) && !!tgt;
if ((input.attackHeld || input.attackTap > 0) && !tgt && input.attackTap > 0) { const near = nearestMob(P.x, P.y, 320); if (!near) input.attackTap = 0; }
}
if (input.attackTap > 0) input.attackTap -= dt;

const len = Math.hypot(mx, my);
P.moving = len > 0.15 && !P.dash;
if (P.moving) {
const sp = 100 * S.move * Math.min(1, len);
P.x += mx / len * sp * dt; P.y += my / len * sp * dt;
if (Math.abs(mx) > 0.2) P.face = mx > 0 ? 1 : -1;
P.walkT += dt;
}
P.x = clamp(P.x, 16, W.w - 16); P.y = clamp(P.y, 40, W.h - 12);
if (W.isPlaza) pushOutPlaza();

P.atkT -= dt;
if (tgt) P.target = tgt;
if (wantAttack && tgt && P.atkT <= 0) { basicAttack(tgt); P.atkT = attackInterval(); if (input.attackTap > 0) input.attackTap = 0; }
if (P.hurtT > 0) P.hurtT -= dt;

// portals
if (P.portalLock <= 0) for (const p of W.portals) {
if (Math.hypot(p.x - P.x, p.y - P.y) < 24) {
P.portalLock = 1.5;
if (p.kind === 'zone') openPortalChooser(p.zone);
else if (p.kind === 'dungeon') enterArea('dg');
else if (p.kind === 'plaza') enterArea('plaza', PLAZA.back[W.area.zone.id] || PLAZA.spawn);
else enterArea(p.to, [W.w / 2, W.h - 100]);
break;
}
}
}
function pushOutPlaza() {
for (const b of PLAZA.blockers) {
if (b.c) { const [cx, cy, r] = b.c, d = Math.hypot(P.x - cx, P.y - cy); if (d < r) { const a = Math.atan2(P.y - cy, P.x - cx); P.x = cx + Math.cos(a) * r; P.y = cy + Math.sin(a) * r; } }
else { const [x, y, w, h] = b.r; if (P.x > x && P.x < x + w && P.y > y && P.y < y + h) { const dl = P.x - x, dr = x + w - P.x, dtp = P.y - y, db = y + h - P.y, m = Math.min(dl, dr, dtp, db);
if (m === dl) P.x = x; else if (m === dr) P.x = x + w; else if (m === dtp) P.y = y; else P.y = y + h; } }
}
}

function autoBrain() {
const out = { mx: 0, my: 0, t: null, attack: false };
// dodge boss slam
for (const tl of W.tele) { const d = Math.hypot(P.x - tl.x, P.y - tl.y); if (d < tl.r + 10) { const a = Math.atan2(P.y - tl.y, P.x - tl.x); out.mx = Math.cos(a); out.my = Math.sin(a); return out; } }
// pick up nearby loot
{
let best = null, bd = PET.has() ? 60 : 240;
for (const d of W.drops) { if (d.t < 0.4 || !canTake(d) || bagFull(d) || d.petT) continue; const dd = Math.hypot(d.x - P.x, d.y - P.y); if (dd < bd) { bd = dd; best = d; } }
if (best && !(P.target && !P.target.dead && distTo(P.target) < 60 && P.target.aggro)) { out.mx = best.x - P.x; out.my = best.y - P.y; return out; }
}
let t = P.target && !P.target.dead && distTo(P.target) < 420 ? P.target : nearestMob(P.x, P.y, 2000);
if (!t) return out;
out.t = t;
const range = JOBS[CH.job].range, d = distTo(t);
if (d > range * 0.85) { out.mx = t.x - P.x; out.my = t.y - P.y; }
else if (range > 100 && d < 50) { out.mx = P.x - t.x; out.my = P.y - t.y; out.attack = true; }
out.attack = out.attack || d <= range + 6;
// skills
const sks = SKILLS[CH.job];
for (let i = 0; i < 3; i++) {
const sk = sks[i]; if (CH.lv < sk.lv || P.cds[i] > 0 || (sk.mp && P.mp < sk.mp + 5)) continue;
const buff = ['aspd', 'def', 'shield'].includes(sk.kind);
const close = ['combo', 'spin', 'quake'].includes(sk.kind) ? 60 : Math.max(range, 120);
if (buff ? d < range + 40 : d < close) { useSkill(i); break; }
}
return out;
}

function updateMobs(dt) {
if (W.area && W.area.dungeon) { let bd = 1e9, bb = null; for (const m of W.mobs) if (m.boss && !m.dead) { const dd = Math.hypot(m.x - P.x, m.y - P.y); if (dd < bd) { bd = dd; bb = m; } } W.boss = bb; }
for (const m of W.mobs) {
if (m.dead) continue;
m.ph += dt; if (m.hitT > 0) m.hitT -= dt;
if (m.remote) { SYNC.updateProxy(m, dt); continue; }
m.x += m.kx; m.y += m.ky; m.kx *= 0.6; m.ky *= 0.6;
if (m.stunU > NOW) continue;
const tp = SYNC.targetFor(m);
m.tgt = '';
const d = Math.hypot(tp.x - m.x, tp.y - m.y);
/* dungeon bosses stay near their rune circle */
if (m.dg != null) { const hd = Math.hypot(m.x - m.homeX, m.y - m.homeY); if (hd > 300) { m.leash = true; m.aggro = false; } else if (hd < 30) m.leash = false; }
if (m.leash) { const hx = m.homeX - m.x, hy = m.homeY - m.y, hd = Math.hypot(hx, hy) || 1; m.x += hx / hd * m.speed * 1.6 * dt; m.y += hy / hd * m.speed * 1.6 * dt; m.face = hx >= 0 ? 1 : -1; m.hp = Math.min(m.max, m.hp + m.max * 0.05 * dt); continue; }
if (!tp.dead && (d < (m.boss ? 230 : 95) || m.aggro) && d < 520) {
m.aggro = true; m.tgt = tp.pid;
if (d > m.r + 12) { m.x += (tp.x - m.x) / d * m.speed * dt; m.y += (tp.y - m.y) / d * m.speed * dt; m.face = tp.x >= m.x ? 1 : -1; }
m.atkT -= dt;
if (d < m.r + 16 && m.atkT <= 0) { m.atkT = m.boss ? 1.4 : 1.2; if (tp.me) hurtPlayer(m.atk, m); }
if (m.boss) {
m.slamT -= dt;
if (m.slamT <= 0) {
m.slamT = m.slamEvery || 6.5;
const tl = { x: m.x, y: m.y, r: 92, t: 0, dur: 1.1, id: SYNC.newId(), atk: m.atk * 1.6, shared: m.dg != null };
W.tele.push(tl); addText(m.x, m.y - m.spr.h * m.scale - 18, '강타 준비!', 'warn');
W.timers.push({ t: 1.1, fn: () => { const i = W.tele.indexOf(tl); if (i >= 0) W.tele.splice(i, 1); addFx('ring', tl.x, tl.y, { r: tl.r, col: '#ff6a4a', thick: true }); shake(8, 0.3); sfx('boom');
if (!P.dead && Math.hypot(P.x - tl.x, P.y - tl.y) < tl.r) hurtPlayer(m.atk * 1.6, m); } });
}
}
if (d > 520) m.aggro = false;
} else {
m.wanderT -= dt;
if (m.wanderT <= 0) { m.wanderT = 2 + Math.random() * 3; m.tx = clamp(m.x + (Math.random() * 2 - 1) * 90, 30, W.w - 30); m.ty = clamp(m.y + (Math.random() * 2 - 1) * 90, 120, W.h - 160); }
const dx = m.tx - m.x, dy = m.ty - m.y, dd = Math.hypot(dx, dy);
if (dd > 3) { m.x += dx / dd * m.speed * 0.45 * dt; m.y += dy / dd * m.speed * 0.45 * dt; m.face = dx >= 0 ? 1 : -1; }
}
m.x = clamp(m.x, 16, W.w - 16); m.y = clamp(m.y, 60, W.h - 20);
}
for (const tl of W.tele) tl.t += dt;
}

function updateProjs(dt) {
for (let i = W.projs.length - 1; i >= 0; i--) {
const p = W.projs[i]; p.life -= dt;
if (p.ghost) {
p.x += Math.cos(p.a) * p.sp * dt; p.y += Math.sin(p.a) * p.sp * dt;
if (p.life <= 0) { if (p.kind === 'fireball') addFx('boom', p.x, p.y, { r: p.r || 40 }); else if (p.kind !== 'pierce') addFx('spark', p.x, p.y, {}); W.projs.splice(i, 1); }
continue;
}
if (p.target && !p.target.dead && p.kind !== 'pierce') {
const ty = p.target.y - p.target.spr.h * p.target.scale / 2;
p.a = Math.atan2(ty - p.y, p.target.x - p.x);
if (Math.hypot(p.target.x - p.x, ty - p.y) < 14) {
if (p.kind === 'fireball') explode(p); else hitMob(p.target, p.mult, { sound: p.kind === 'bolt' ? 'zap' : 'hit' });
W.projs.splice(i, 1); continue;
}
}
p.x += Math.cos(p.a) * p.sp * dt; p.y += Math.sin(p.a) * p.sp * dt;
if (p.kind === 'pierce') for (const m of W.mobs) if (!m.dead && !p.hit.has(m) && Math.hypot(m.x - p.x, m.y - 12 - p.y) < m.r + 12) { p.hit.add(m); hitMob(m, p.mult); }
if (p.life <= 0) { if (p.kind === 'fireball') explode(p); W.projs.splice(i, 1); }
}
}
function explode(p) {
addFx('boom', p.x, p.y, { r: p.r }); shake(4, 0.15); sfx('boom');
for (const m of W.mobs) if (!m.dead && Math.hypot(m.x - p.x, m.y - 12 - p.y) < p.r + m.r) hitMob(m, p.mult, { sound: 'zap' });
}

/* ---------- sound (Web Audio, made on the fly) ---------- */
let AC = null, noiseBuf = null;
function audioInit() {
if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
try {
AC = new (window.AudioContext || window.webkitAudioContext)();
noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.3, AC.sampleRate);
const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
} catch (e) { AC = null; }
}
const sfxLast = {};
function sfx(name) {
if (!AC || !store.sound) return;
const now = AC.currentTime;
if (sfxLast[name] && now - sfxLast[name] < 0.035) return; sfxLast[name] = now;
const tone = (f, d, type = 'square', v = 0.08, f2, delay = 0) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + delay); if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + delay + d); g.gain.setValueAtTime(v, now + delay); g.gain.exponentialRampToValueAtTime(0.0001, now + delay + d); o.connect(g).connect(AC.destination); o.start(now + delay); o.stop(now + delay + d + 0.02); };
const noise = (d, v = 0.12, fc = 1800, delay = 0) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = fc; g.gain.setValueAtTime(v, now + delay); g.gain.exponentialRampToValueAtTime(0.0001, now + delay + d); s.connect(f).connect(g).connect(AC.destination); s.start(now + delay); s.stop(now + delay + d + 0.02); };
switch (name) {
case 'hit': noise(0.07, 0.14, 1400); tone(160, 0.08, 'square', 0.05, 70); break;
case 'slash': noise(0.1, 0.12, 3200); tone(420, 0.06, 'sawtooth', 0.03, 200); break;
case 'crit': noise(0.12, 0.2, 900); tone(880, 0.12, 'square', 0.07, 1760); tone(110, 0.18, 'square', 0.08, 50); break;
case 'bow': noise(0.06, 0.06, 4000); tone(700, 0.05, 'triangle', 0.04, 300); break;
case 'zap': tone(1200, 0.08, 'sawtooth', 0.04, 300); noise(0.05, 0.05, 5000); break;
case 'skill': tone(520, 0.12, 'triangle', 0.06, 1040); break;
case 'boom': noise(0.35, 0.25, 300); tone(90, 0.3, 'square', 0.08, 40); break;
case 'drop': tone(990, 0.08, 'triangle', 0.06); tone(1320, 0.12, 'triangle', 0.05, null, 0.07); break;
case 'drop3': [880, 1175, 1480, 1760].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, null, i * 0.06)); break;
case 'pick': tone(1500, 0.05, 'square', 0.03); break;
case 'level': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.05, null, i * 0.07)); break;
case 'hurt': tone(220, 0.12, 'square', 0.06, 90); break;
case 'boss': [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.05, null, i * 0.1)); break;
case 'merge': noise(0.2, 0.2, 2500); [660, 880, 1320, 1760].forEach((f, i) => tone(f, 0.25, 'triangle', 0.06, null, 0.15 + i * 0.08)); break;
case 'ui': tone(880, 0.04, 'square', 0.025); break;
}
}
/* Shared monsters + visible actions between players in the same area.
- The player who entered the area first is the host: it runs the monster AI and publishes
amobs/{area} = { h: hostPid, t, m: { id: [key, x, y, hp, max, lv, targetPid, dgIndex] }, k: { id: [pids] }, tl: [...] } about 4x a second.
- Everyone writes act/{area}/{pid} = { s, t, dm: { mobId: total damage }, ev: [actions] }.
The host turns the damage totals into hits; everyone replays the actions (attacks, skills, damage numbers).
- Alone in an area (or with players on an older version) monsters stay local, as before. */
const SYNC = {
idc: 0, mode: 'solo', hostPid: null, following: false, waitT: 0, gotSnap: false,
dm: {}, dmDirty: false, evq: [], seq: 0, actT: 0, pubT: 0, electT: 0, topT: 0,
seen: {}, lastAct: {}, lastSeq: {}, killed: new Set(), kills: [], teleSeen: new Set(), bad: new Set(),
area: null, actRef: null, snapRef: null, myAct: null, pubRef: null,

newId() { return (MP.pid || 'l') + '_' + (++this.idc).toString(36); },
get hosting() { return this.mode === 'host'; },
get shared() { return this.mode !== 'solo'; },
ok() { return MP.on && MP.joined && W && !W.isPlaza; },

/* ---------- area lifecycle ---------- */
enterArea() {
this.mode = 'solo'; this.following = false; this.hostPid = null; this.gotSnap = false;
this.dm = {}; this.dmDirty = false; this.evq = []; this.seen = {}; this.lastAct = {}; this.lastSeq = {};
this.killed = new Set(); this.kills = []; this.teleSeen = new Set(); this.electT = 0.2;
if (!MP.on || !MP.db || !W || W.isPlaza) return;
this.area = W.id;
try {
this.actRef = MP.db.ref('act/' + W.id);
const onA = s => this.onAct(s.key, s.val());
this.actRef.on('child_added', onA); this.actRef.on('child_changed', onA);
this.snapRef = MP.db.ref('amobs/' + W.id);
this.snapRef.on('value', s => this.onSnap(s.val()));
this.myAct = MP.db.ref('act/' + W.id + '/' + MP.pid);
this.myAct.onDisconnect().remove();
} catch (e) { console.warn('sync off', e); }
},
leaveArea() {
try {
if (this.actRef) this.actRef.off();
if (this.snapRef) this.snapRef.off();
if (this.myAct) { this.myAct.onDisconnect().cancel(); this.myAct.remove(); }
if (this.pubRef) { this.pubRef.onDisconnect().cancel(); if (this.mode === 'host' && this.peers().length === 0) this.pubRef.remove(); }
} catch (e) {}
this.actRef = this.snapRef = this.myAct = this.pubRef = null;
this.mode = 'solo'; this.following = false; this.area = null;
},

/* players (new version) in my area, without me */
peers() { return MP.on && W ? MP.list(W.id).filter(o => o.ae && !this.bad.has(o.pid)) : []; },
elect() {
const all = this.peers().map(o => ({ pid: o.pid, ae: o.ae }));
all.push({ pid: MP.pid, ae: W.ae });
all.sort((a, b) => a.ae - b.ae || (a.pid < b.pid ? -1 : 1));
return { host: all[0].pid, n: all.length };
},

/* ---------- per frame ---------- */
tick(dt) {
if (!this.ok()) return;
this.electT -= dt;
if (this.electT <= 0) { this.electT = 0.3; this.decide(); }
if (this.following && !this.gotSnap) {
this.waitT -= dt;
/* host never published: probably an older version, play on with our own monsters */
if (this.waitT <= 0) { this.bad.add(this.hostPid); this.becomeLocal(); }
}
if (this.mode === 'host') { this.pubT -= dt; if (this.pubT <= 0) { this.pubT = 0.25; this.publish(); } }
if (!this.following) { this.topT -= dt; if (this.topT <= 0) { this.topT = 1; this.topUp(); } }
this.actT -= dt;
if (this.actT <= 0 && (this.evq.length || this.dmDirty)) { this.actT = 0.15; this.sendAct(); }
},
decide() {
const r = this.elect();
if (r.n === 1) { if (this.following) this.becomeLocal(); this.mode = 'solo'; return; }
if (r.host === MP.pid) { if (this.following) this.becomeLocal(); if (this.mode !== 'host') this.startHost(); return; }
if (!this.following || this.hostPid !== r.host) this.startFollow(r.host);
},
startHost() {
this.mode = 'host'; this.pubT = 0;
/* damage the others already sent counts from here on */
for (const pid in this.lastAct) { const v = this.lastAct[pid]; this.seen[pid] = { ...(v && v.dm || {}) }; }
try { this.pubRef = MP.db.ref('amobs/' + W.id); this.pubRef.onDisconnect().remove(); } catch (e) {}
},
startFollow(host) {
const fresh = !this.following;
this.mode = 'follow'; this.following = true; this.hostPid = host; this.gotSnap = false; this.waitT = 4;
if (this.pubRef) { try { this.pubRef.onDisconnect().cancel(); } catch (e) {} this.pubRef = null; }
if (fresh) {
/* drop our own monsters (keep the zone boss, which has its own shared HP) and wait for the host's */
W.mobs = W.mobs.filter(m => m.boss && m.dg == null);
W.pendingSpawn = 0; W.dgPending = {};
if (P.target && !W.mobs.includes(P.target)) P.target = null;
W.projs = W.projs.filter(p => p.ghost);
}
},
/* host left (or never showed up): the monsters we see become ours */
becomeLocal() {
this.following = false; this.mode = 'solo'; this.hostPid = null;
for (const m of W.mobs) if (m.remote) { m.remote = false; m.dmgBy = {}; m.tx = m.x; m.ty = m.y; m.aggro = false; m.atkT = 1; }
for (const pid in this.lastAct) { const v = this.lastAct[pid]; this.seen[pid] = { ...(v && v.dm || {}) }; }
this.topT = 0;
},
/* keep the monster count up when we run the monsters */
topUp() {
if (!W || W.isPlaza || this.following) return;
if (W.area.dungeon) { W.area.bosses.forEach((_, k) => { if (!W.mobs.some(b => b.dg === k && !b.dead) && !W.dgPending[k]) scheduleDgBoss(k); }); return; }
const n = W.area.boss ? 13 : 15, alive = W.mobs.filter(m => !m.dead && !m.boss).length;
for (let i = alive + (W.pendingSpawn || 0); i < n; i++) spawnMob(false);
},

/* ---------- host side ---------- */
sharedMob: m => !(m.boss && m.dg == null),
publish() {
if (!this.pubRef) return;
const m = {}, now = MP.now();
for (const b of W.mobs) if (!b.dead && this.sharedMob(b)) m[b.id] = [b.key, Math.round(b.x), Math.round(b.y), Math.max(1, Math.round(b.hp)), Math.round(b.max), b.lv, b.tgt || '', b.dg == null ? -1 : b.dg];
this.kills = this.kills.filter(k => now - k.t < 4000);
const k = {}; this.kills.forEach(x => { k[x.id] = x.c.length ? x.c : ['-']; });
const tl = W.tele.filter(t => t.shared && t.id).map(t => [t.id, Math.round(t.x), Math.round(t.y), t.r, Math.round((t.dur - t.t) * 1000), Math.round(t.atk)]);
try { this.pubRef.set({ h: MP.pid, t: firebase.database.ServerValue.TIMESTAMP, m, k, tl }); } catch (e) {}
},
/* who a monster chases: nearest living player in the area */
targetFor(m) {
const me = { x: P.x, y: P.y, dead: P.dead, me: true, pid: MP.pid || '' };
if (this.mode !== 'host' || !this.sharedMob(m)) return me;
let best = P.dead ? null : me, bd = P.dead ? 1e9 : Math.hypot(P.x - m.x, P.y - m.y);
for (const o of this.peers()) { const d = Math.hypot(o.rx - m.x, o.ry - m.y); if (d < bd) { bd = d; best = { x: o.rx, y: o.ry, dead: false, me: false, pid: o.pid }; } }
return best || me;
},
/* rewards: everyone who did at least 1% of the monster's HP */
killShare(m) {
if (m.remote) return !!m.myShare;
if (this.mode !== 'host' || !this.sharedMob(m)) return true;
const by = m.dmgBy || {}, c = Object.keys(by).filter(p => by[p] >= m.max * 0.01);
this.kills.push({ id: m.id, c, t: MP.now() });
return c.includes(MP.pid);
},

/* ---------- my damage + actions ---------- */
myHit(m, d) {
if (m.remote) { this.dm[m.id] = (this.dm[m.id] || 0) + d; this.dmDirty = true; return; }
if (this.mode === 'host' && this.sharedMob(m)) { m.dmgBy = m.dmgBy || {}; m.dmgBy[MP.pid] = (m.dmgBy[MP.pid] || 0) + d; }
},
ev(e) { if (this.ok() && this.peers().length) { this.evq.push(e); if (this.evq.length > 40) this.evq.shift(); } },
sendAct() {
if (!this.myAct) { this.evq = []; return; }
const alive = new Set(W.mobs.filter(m => m.remote && !m.dead).map(m => m.id));
for (const k in this.dm) if (!alive.has(k)) delete this.dm[k];
try { this.myAct.set({ s: ++this.seq, t: firebase.database.ServerValue.TIMESTAMP, dm: this.dm, ev: this.evq }); } catch (e) {}
this.evq = []; this.dmDirty = false;
},

/* ---------- incoming ---------- */
onAct(pid, v) {
if (!v || pid === MP.pid || !W || this.area !== W.id) return;
this.lastAct[pid] = v;
/* host: turn damage totals into hits */
if (this.mode === 'host' && v.dm) {
const seen = this.seen[pid] || (this.seen[pid] = {});
for (const k in v.dm) {
const delta = v.dm[k] - (seen[k] || 0); if (delta <= 0) continue;
seen[k] = v.dm[k];
const m = W.mobs.find(b => !b.dead && !b.remote && b.id === k); if (!m) continue;
m.hp -= delta; m.hitT = 0.12; m.aggro = true;
m.dmgBy = m.dmgBy || {}; m.dmgBy[pid] = (m.dmgBy[pid] || 0) + delta;
if (m.hp <= 0) killMob(m);
}
}
/* everyone: replay their attacks */
if ((v.s || 0) <= (this.lastSeq[pid] || 0)) return;
const first = this.lastSeq[pid] == null;
this.lastSeq[pid] = v.s || 0;
if (first && MP.now() - (v.t || 0) > 1500) return;
const o = MP.others[pid];
(v.ev || []).forEach(e => { try { this.play(o, e); } catch (err) {} });
},
onSnap(s) {
if (!s || !this.following || s.h !== this.hostPid || !W || this.area !== W.id) return;
this.gotSnap = true;
const ids = s.m || {};
/* kills first: contributors get their rewards */
for (const k in (s.k || {})) {
if (this.killed.has(k)) continue; this.killed.add(k);
const m = W.mobs.find(b => b.remote && b.id === k);
if (m && !m.dead) { m.myShare = (s.k[k] || []).includes(MP.pid); killMob(m); }
}
if (this.killed.size > 400) this.killed = new Set([...this.killed].slice(-200));
const have = new Map(W.mobs.filter(b => b.remote).map(b => [b.id, b]));
for (const k in ids) {
const [key, x, y, hp, max, lv, tgt, dg] = ids[k];
if (this.killed.has(k)) continue;
let m = have.get(k);
if (!m) {
if (dg >= 0) { if (!W.area.dungeon) continue; m = buildDgBoss(dg); }
else { if (!MOBS[key]) continue; m = buildMob(key, lv, x, y); }
m.id = k; m.remote = true; m.x = x; m.y = y; m.max = max; m.hp = hp; m.atkT = 1;
W.mobs.push(m);
}
m.sx = x; m.sy = y; m.max = max; m.hp = Math.max(1, Math.min(m.hp, hp)); m.tgt = tgt;
have.delete(k);
}
/* gone without a kill record (left behind, despawned): fade out */
for (const [, m] of have) if (!m.dead) { m.dead = true; addFx('poof', m.x, m.y - 8, {}); W.timers.push({ t: 0.6, fn: () => { const i = W.mobs.indexOf(m); if (i >= 0) W.mobs.splice(i, 1); } }); }
/* boss slams from the host */
for (const [id, x, y, r, rem, atk] of (s.tl || [])) {
if (this.teleSeen.has(id) || rem <= 0) continue; this.teleSeen.add(id);
const dur = 1.1, tl = { x, y, r, t: Math.max(0, dur - rem / 1000), dur, remoteTl: true };
W.tele.push(tl);
W.timers.push({ t: rem / 1000, fn: () => { const i = W.tele.indexOf(tl); if (i >= 0) W.tele.splice(i, 1); addFx('ring', x, y, { r, col: '#ff6a4a', thick: true }); shake(6, 0.25); sfx('boom');
if (!P.dead && Math.hypot(P.x - x, P.y - y) < r) hurtPlayer(atk, null); } });
}
if (this.teleSeen.size > 200) this.teleSeen = new Set([...this.teleSeen].slice(-100));
},
/* a monster mirrored from the host: glide to its spot, hit me if it's after me */
updateProxy(m, dt) {
if (m.sx != null) {
const k = Math.min(1, dt * 8), dx = m.sx - m.x;
m.x += dx * k + m.kx; m.y += (m.sy - m.y) * k + m.ky; m.kx *= 0.6; m.ky *= 0.6;
if (Math.abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
}
m.aggro = !!m.tgt;
if (m.tgt === MP.pid && !P.dead) {
m.atkT -= dt;
if (Math.hypot(P.x - m.x, P.y - m.y) < m.r + 18 && m.atkT <= 0) { m.atkT = m.boss ? 1.4 : 1.2; hurtPlayer(m.atk, m); }
}
},

/* replay another player's action on my screen */
play(o, e) {
const type = e[0];
if (type === 'd') { const [, x, y, d, c] = e; addText(x + (Math.random() * 16 - 8), y, String(d), c ? 'ocrit' : 'odmg'); return; }
if (type === 'a') {
const [, kind, x, y, tx, ty] = e, a = Math.atan2(ty - 20 - (y - 22), tx - x);
if (o) { o.f = tx >= x ? 1 : -1; o.atkT = 0.18; }
if (kind === 'melee') addFx('slash', (x + tx) / 2, (y + ty) / 2 - 18, { a: Math.atan2(ty - y, tx - x), fist: o && o.job === 'fighter' });
else this.ghost(kind === 'magic' ? 'bolt' : 'arrow', x, y - 22, tx, ty - 20, 460);
return;
}
if (type === 's') {
const [, job, i, x, y, tx, ty] = e, sk = SKILLS[job] && SKILLS[job][i]; if (!sk) return;
if (o) { o.atkT = 0.25; if (tx !== x) o.f = tx >= x ? 1 : -1; }
addText(x, y - 70, sk.name, 'sk');
const who = o || { rx: x, ry: y };
switch (sk.kind) {
case 'pierce': { const a = Math.atan2(ty - y, tx - x); this.ghost('pierce', x, y - 22, x + Math.cos(a) * 372, y - 22 + Math.sin(a) * 372, 620); break; }
case 'rain':
W.aoes.push({ x: tx, y: ty, r: sk.radius, hits: sk.hits, every: 0.28, next: 0.25, mult: 0, bolt: !!sk.bolt, ghost: true });
addFx('circle', tx, ty, { r: sk.radius, dur: sk.hits * 0.28 + 0.3, col: sk.bolt ? '#ffe680' : '#bfe9ff' });
break;
case 'aspd': addFx('aura', x, y, { col: '#7ee0ff', dur: sk.dur, who }); break;
case 'def': addFx('aura', x, y, { col: '#ffd65c', dur: sk.dur, who }); break;
case 'shield': addFx('aura', x, y, { col: '#b48cff', dur: sk.dur, who }); break;
case 'dash': addFx('streak', x, y - 20, { x1: tx, y1: ty - 20 }); break;
case 'spin': for (let k = 0; k < sk.hits; k++) W.timers.push({ t: k * 0.2, fn: () => addFx('ring', who.rx, who.ry - 10, { r: sk.radius, col: '#dce4f0' }) }); break;
case 'combo': for (let k = 0; k < sk.hits; k++) W.timers.push({ t: k * 0.09, fn: () => addFx('slash', tx + (Math.random() * 16 - 8), ty - 16 - Math.random() * 14, { a: Math.random() * 6, fist: true }) }); break;
case 'quake': addFx('ring', x, y, { r: sk.radius, col: '#ffb070', thick: true }); break;
case 'fireball': this.ghost('fireball', x, y - 22, tx, ty - 20, 380, sk.radius); break;
}
}
},
ghost(kind, x, y, tx, ty, sp, r) {
const a = Math.atan2(ty - y, tx - x), dist = Math.hypot(tx - x, ty - y);
W.projs.push({ ghost: true, kind, x, y, a, sp, r, life: Math.max(0.05, dist / sp) });
},
};
