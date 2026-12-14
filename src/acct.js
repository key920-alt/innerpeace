'use strict';
/* Accounts without a login service: ID + password -> a save slot in Firebase.
   saves/{sha256(id:pw)} holds the whole store; ids/{sha256(id)} marks the ID as taken. */
const ACCT = {
  key: null, id: null, cloudT: null, REM: 'innerpeace.acct',

  async hash(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
  },
  norm: id => String(id || '').trim().toLowerCase(),
  async keys(id, pw) { const n = this.norm(id); return { idk: await this.hash('ip-id:' + n), key: await this.hash('ip-save:' + n + ':' + pw) }; },
  ready() { return MP.on && MP.db && window.crypto && crypto.subtle; },
  withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); },
  clean(d) {
    const s = d && typeof d === 'object' ? d : {};
    const chars = [0, 1, 2].map(i => (s.chars && s.chars[i]) || null);
    chars.forEach(c => { if (c) { c.inv = c.inv || []; c.o = c.o || {}; c.alloc = c.alloc || {}; c.codex = c.codex || {}; c.inv.forEach(it => { it.o = it.o || {}; }); c.accs = Array.isArray(c.accs) ? c.accs.filter(Boolean) : []; c.accs.forEach(a => { a.o = a.o || {}; }); } });
    return Object.assign({ sound: true }, s, { chars });
  },
  remembered() { try { return JSON.parse(localStorage.getItem(this.REM)); } catch (e) { return null; } },
  remember() { try { localStorage.setItem(this.REM, JSON.stringify({ id: this.id, key: this.key })); } catch (e) {} },

  /* returns {ok} or {err: message} */
  async login(id, pw) {
    if (!this.ready()) return { err: '서버에 연결할 수 없어요' };
    const { idk, key } = await this.keys(id, pw);
    try {
      const s = await this.withTimeout(MP.db.ref('saves/' + key).get(), 9000);
      if (s.exists()) return this.use(String(id).trim(), key, s.val().data);
      const t = await this.withTimeout(MP.db.ref('ids/' + idk).get(), 9000);
      return { err: t.exists() ? '비밀번호가 맞지 않아요' : '없는 아이디예요. 새 계정 만들기를 눌러 주세요' };
    } catch (e) { return { err: '서버 응답이 없어요. 잠시 후 다시 해 주세요' }; }
  },
  async create(id, pw) {
    if (!this.ready()) return { err: '서버에 연결할 수 없어요' };
    const { idk, key } = await this.keys(id, pw);
    try {
      const r = await this.withTimeout(MP.db.ref('ids/' + idk).transaction(v => v ? undefined : { t: MP.now() }), 9000);
      if (!r.committed) return { err: '이미 있는 아이디예요. 다른 아이디를 써 주세요' };
      const local = store && !store.acct ? store : null;
      const moved = local ? local.chars.filter(Boolean).length : 0;
      const data = this.clean(local || {}); data.gold = data.gold | 0;
      await this.withTimeout(MP.db.ref('saves/' + key).set({ t: MP.now(), data: JSON.parse(JSON.stringify(data)) }), 9000);
      const out = this.use(String(id).trim(), key, data);
      out.moved = moved; return out;
    } catch (e) { return { err: '서버 응답이 없어요. 잠시 후 다시 해 주세요' }; }
  },
  async resume() {
    const r = this.remembered();
    if (!r || !r.key || !this.ready()) return { err: 'none' };
    try {
      const s = await this.withTimeout(MP.db.ref('saves/' + r.key).get(), 9000);
      if (s.exists()) return this.use(r.id, r.key, s.val().data);
      return { err: 'none' };
    } catch (e) {
      /* offline: keep playing from this device's copy if it belongs to the same account */
      if (store && store.acct === r.key) { this.id = r.id; this.key = r.key; return { ok: true, offline: true }; }
      return { err: '서버 응답이 없어요. 잠시 후 다시 해 주세요' };
    }
  },
  use(id, key, data) {
    this.id = id; this.key = key;
    store = this.clean(data); store.acct = key;
    if (!store.gift2) { store.gold = (store.gold | 0) + 10000; store.gift2 = true; store.goldInit = true; ECON.granted = true; this.key = key; this.queue(); }
    try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch (e) {}
    this.remember();
    return { ok: true };
  },
  logout() {
    this.flush();
    this.id = this.key = null;
    try { localStorage.removeItem(this.REM); localStorage.removeItem(SKEY); } catch (e) {}
    store = { chars: [null, null, null], sound: store ? store.sound : true };
  },
  push() {
    if (!this.key || !this.ready()) return;
    try { MP.db.ref('saves/' + this.key).set({ t: MP.now(), data: JSON.parse(JSON.stringify(store)) }); } catch (e) {}
  },
  queue() { if (!this.key) return; clearTimeout(this.cloudT); this.cloudT = setTimeout(() => this.push(), 1500); },
  flush() { if (this.cloudT) { clearTimeout(this.cloudT); this.cloudT = null; this.push(); } },
};

/* every save now also goes to the account (replaces the local-only version in game.js) */
function saveStore() {
  if (CH && P) { CH.x = Math.round(P.x); CH.y = Math.round(P.y); }
  let ok = false;
  try { localStorage.setItem(SKEY, JSON.stringify(store)); ok = true; } catch (e) {}
  if (ACCT.key) { ACCT.queue(); ok = true; }
  return ok;
}

/* ---------- ranking: rank/{key} = one row per character ---------- */
const RANK = {
  lastT: 0, lastLv: 0, lastKey: '', rows: null,
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  owner() { return ACCT.key ? 'a' + ACCT.key.slice(0, 16) : MP.pid ? 'p' + MP.pid : null; },
  keyOf(slot) { const o = this.owner(); return o ? o + '_' + slot : null; },
  row(c) {
    return { n: String(c.name).slice(0, 8), j: c.job, lv: c.lv | 0, xp: Math.round(c.exp || 0), t: firebase.database.ServerValue.TIMESTAMP };
  },
  report(force) {
    if (!MP.on || !MP.db || !CH) return;
    const slot = store.chars.indexOf(CH), key = this.keyOf(slot); if (slot < 0 || !key) return;
    const now = Date.now();
    if (!force && key === this.lastKey && CH.lv === this.lastLv && now - this.lastT < 30000) return;
    this.lastT = now; this.lastLv = CH.lv; this.lastKey = key;
    try { MP.db.ref('rank/' + key).set(this.row(CH)); } catch (e) {}
    /* drop rows of characters deleted from this account */
    store.chars.forEach((c, i) => { if (!c) { const k = this.keyOf(i); if (k) try { MP.db.ref('rank/' + k).remove(); } catch (e) {} } });
  },
  async load() {
    if (!MP.on || !MP.db) return null;
    try { const s = await ACCT.withTimeout(MP.db.ref('rank').get(), 9000); const v = s.val() || {}; return Object.keys(v).map(k => Object.assign({ key: k }, v[k])); }
    catch (e) { return null; }
  },
  sorted() {
    return (this.rows || []).filter(r => r && r.n).slice().sort((a, b) => b.lv - a.lv || b.xp - a.xp).slice(0, 50);
  },
  render() {
    const body = document.querySelector('#sh-body'), mine = CH ? this.keyOf(store.chars.indexOf(CH)) : null;
    if (this.rows === null) { body.innerHTML = '<div class="plate small" style="padding:14px;text-align:center">랭킹을 불러오는 중…</div>'; return; }
    if (!MP.on) { body.innerHTML = '<div class="plate small" style="padding:14px">서버에 연결되지 않아서 랭킹을 볼 수 없어요.</div>'; return; }
    const list = this.sorted(), medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
    const rows = list.map((r, i) => `<div class="row" style="padding:8px 10px;margin-bottom:5px;background:${r.key === mine ? '#13263a' : 'var(--ink2)'};border:2px solid ${r.key === mine ? 'var(--ice)' : i < 3 ? '#ffd65c66' : 'var(--iron)'}">
      <b style="width:30px;text-align:center;font-size:${i < 3 ? 20 : 14}px">${medal(i)}</b>
      <div style="flex:1;min-width:0"><b style="font-size:14px">${this.esc(r.n)}${r.key === mine ? ' <span class="small" style="color:var(--ice)">(나)</span>' : ''}</b><div class="small">${JOBS[r.j] ? JOBS[r.j].name : ''}</div></div>
      <b style="font-size:15px;color:#bfe9ff;white-space:nowrap">Lv ${r.lv}</b></div>`).join('');
    const myRank = mine ? list.findIndex(r => r.key === mine) : -1;
    body.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="small">레벨 순위 · 전체 ${this.rows.length}명 중 상위 50위</span><span class="small">${myRank >= 0 ? `내 순위 <b style="color:var(--ice)">${myRank + 1}위</b>` : ''}</span></div>` +
      (rows || '<div class="plate small" style="padding:14px">아직 랭킹에 오른 캐릭터가 없어요.</div>');
  },
  async open() {
    this.report(true);
    document.querySelector('#sh-title').textContent = '🏆 랭킹';
    document.querySelector('#sh-extra').innerHTML = '<button class="sq" id="rk-re" aria-label="새로고침" style="background:#151d2a">↻</button>';
    document.querySelector('#sheet').classList.add('on');
    input.attackHeld = false; input.jx = input.jy = 0;
    this.rows = null; this.render();
    document.querySelector('#rk-re').onclick = () => this.open();
    const rows = await this.load(); this.rows = rows || []; this.render();
  },
};

/* rank rows go up with the regular saves */
const _saveStore = saveStore;
saveStore = function () { const ok = _saveStore(); try { RANK.report(); } catch (e) {} return ok; };

/* trophy button under the menu button */
(() => {
  const b = document.createElement('button');
  b.id = 'b-rank'; b.setAttribute('aria-label', '랭킹'); b.textContent = '🏆';
  b.style.cssText = 'position:absolute;right:10px;top:calc(230px + env(safe-area-inset-top));width:44px;height:44px;background:rgba(13,18,27,.82);border:2px solid var(--iron);font-size:18px;padding:0';
  b.onclick = () => { try { sfx('ui'); } catch (e) {} RANK.open(); };
  const menu = document.querySelector('#b-menu'); if (menu) menu.after(b);
  /* back arrow on the ranking sheet just closes it */
  const back = document.querySelector('#sh-back');
  if (back) back.addEventListener('click', e => {
    if (document.querySelector('#sh-title').textContent !== '🏆 랭킹') return;
    e.stopImmediatePropagation(); document.querySelector('#sheet').classList.remove('on');
    try { refreshHudStatic(); } catch (err) {}
  });
})();

/* ---------- gold, selling, potions ---------- */
const ECON = {
  POT_PRICE: 50, POT_MAX: 100, POT_CD: 3000, granted: false,
  until: { r: 0, b: 0 },
  gold() { return store.gold | 0; },
  addGold(n) { store.gold = Math.max(0, (store.gold | 0) + Math.round(n)); },
  fmt: n => (n | 0).toLocaleString('ko-KR'),
  /* sale price: normal 10 doubling per tier; rare 3,000 / unique 12,000 (+25% per step); legend 50,000; +10% per option line */
  price(it) {
    const base = it.g === 'n' ? 10 * 2 ** (it.i - 1) : it.g === 'r' ? 3000 * (1 + 0.25 * (it.i - 1)) : it.g === 'u' ? 12000 * (1 + 0.25 * (it.i - 1)) : 50000;
    return Math.round(base * (1 + 0.1 * Object.keys(it.o || {}).length));
  },
  sell(list) {
    const ids = new Set(list.map(it => it.u)); let got = 0;
    list.forEach(it => { if (it.u !== CH.equip) got += this.price(it); });
    CH.inv = CH.inv.filter(it => !ids.has(it.u) || it.u === CH.equip);
    this.addGold(got); try { sfx('drop'); } catch (e) {}
    return got;
  },
  /* accessory sale price: 5,000 + 10% per option line */
  accPrice(a) { return Math.round(5000 * (1 + 0.1 * Object.keys(a.o || {}).length)); },
  sellAcc(a) {
    if (!a || CH.ring === a.u || CH.neck === a.u) return 0;
    const got = this.accPrice(a);
    CH.accs = accsOf(CH).filter(x => x.u !== a.u);
    this.addGold(got); try { sfx('drop'); } catch (e) {}
    return got;
  },
  pots() { const p = store.pot || (store.pot = { r: 0, b: 0 }); p.r = p.r | 0; p.b = p.b | 0; return p; },
  canBuy(k) { return Math.max(0, Math.min(this.POT_MAX - this.pots()[k], Math.floor(this.gold() / this.POT_PRICE))); },
  buy(k, n) {
    n = Math.min(n, this.canBuy(k)); if (n <= 0) return 0;
    this.pots()[k] += n; this.addGold(-n * this.POT_PRICE); saveStore(); return n;
  },
  cdLeft(k) { return Math.max(0, this.until[k] - performance.now()); },
  use(k, auto) {
    if (!P || P.dead || !S) return false;
    const p = this.pots(); if (p[k] <= 0) { if (!auto) toast(k === 'r' ? '빨강 물약이 없어요 · 광장 상점에서 살 수 있어요' : '파랑 물약이 없어요 · 광장 상점에서 살 수 있어요'); return false; }
    if (this.cdLeft(k) > 0) return false;
    const full = k === 'r' ? P.hp >= S.hpMax : P.mp >= S.mpMax; if (full) { if (!auto) toast(k === 'r' ? 'HP가 가득 차 있어요' : 'MP가 가득 차 있어요'); return false; }
    p[k]--; this.until[k] = performance.now() + this.POT_CD;
    if (k === 'r') { const v = Math.round(S.hpMax * 0.3); P.hp = Math.min(S.hpMax, P.hp + v); addText(P.x, P.y - 52, '+' + v + ' HP', 'sk'); }
    else { const v = Math.round(S.mpMax * 0.3); P.mp = Math.min(S.mpMax, P.mp + v); addText(P.x, P.y - 52, '+' + v + ' MP', 'sk'); }
    try { sfx('skill'); } catch (e) {}
    return true;
  },
  /* called every frame from the HUD: auto mode drinks at 30% */
  tick() {
    if (!autoMode || !P || P.dead || !S || !W || W.isPlaza) return;
    if (P.hp / S.hpMax <= 0.3) this.use('r', true);
    if (P.mp / S.mpMax <= 0.3) this.use('b', true);
  },
};

/* shop + forge signs on the plaza (render.js loads after this file) */
window.addEventListener('DOMContentLoaded', () => {
const _drawPortal = drawPortal;
drawPortal = function (p, T) {
  _drawPortal(p, T);
  if (!W || !W.isPlaza || p !== W.portals[0]) return;
  const sign = (x, y, label, col) => {
    ctx.font = 'bold 12px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(13,18,27,.82)'; ctx.fillRect(x - tw / 2, y - 13, tw, 19);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(x - tw / 2 + 0.5, y - 12.5, tw - 1, 18);
    ctx.fillStyle = '#e3eaf5'; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 1);
  };
  sign(PLAZA.forge.x, PLAZA.forge.y + 38, '🔨 합성 화로', '#7ee0ff');
  sign(PLAZA.storage.x, PLAZA.storage.y + 38, '💰 상점', '#ffd65c');
};
});

/* ---------- skill icons (12x12 pixel art, outlined) ---------- */
const SKILL_ICON_MAPS = {
  archer: [
`........wyy.
.......wwyy.
......nwww..
.....nn.w...
....nn......
...nn.......
..nn........
cnn.........
cc..........
c.c.........
............
............`,
`.n...n...n..
.n...n...n..
.n...n...n..
.n...n...n..
wyw.wyw.wyw.
.w...w...w..
............
..c..c..c...
.c.c..c..c..
c...c..c....
............
gggggggggggg`,
`............
..cccccc....
.c......c...
........c...
..ccccc.c...
.c.....cc...
.c..ccc.....
..cc...cccc.
..........c.
.cccccccccc.
............
............`],
  sword: [
`...........w
..........wc
.........wc.
........wc..
.......wc...
......wc....
.....wc.....
....wc......
..yy........
.yny........
..n.........
.n..........`,
`....wwww....
..ww....ww..
.w...gg...w.
.w..gwwg..w.
w..gw..wg..w
w..g....g..w
w..g....g..w
w..gw..wg..w
.w..gwwg..w.
.w...gg...w.
..ww....ww..
....wwww....`,
`..yyyyyyyy..
.yggggggggy.
.ygwwggwwgy.
.ygwwggwwgy.
.yggggggggy.
.ygwwggwwgy.
.ygwwggwwgy.
..ygggggggy.
..ygggggy...
...ygggy....
....yyy.....
............`],
  fighter: [
`............
...oooooo...
..owowowoo..
..owowowowo.
..oooooooo..
..oooooooo..
..ooooooo...
...ooooo....
...rrrrr....
...rrrrr....
............
............`,
`............
.y...y...y..
..y..y..y...
...y.y.y....
............
.....o......
oooo.oo.oooo
nnnno.oonnnn
nnnn.o.onnnn
nnn.o.o.nnnn
nnnn.o..nnnn
nnnnnnnnnnnn`,
`.....r......
....rr...r..
.r..ror..r..
.rr.ooo.rr..
.rorooyoor..
..oooyyoo...
..ooyyyyo...
..oyywwyo...
...yywwy....
...yywwy....
....yyy.....
............`],
  mage: [
`............
........yo..
......yoor..
.....oyyo...
...oooyywo..
..ooyyywwo..
..oyywwwwo..
..oyywwwyo..
..ooyyyyoo..
...ooooor...
....rrrr....
............`,
`......yyyy..
.....yyyy...
....yyyy....
...yyyy.....
..yyyyyyy...
.....yyyy...
....yyyy....
...yyy......
..yy........
.yw.........
.w..........
............`,
`....pppp....
..pp....pp..
.p..cc....p.
.p.c......p.
p..........p
p.....b....p
p....bbb...p
p...bbbbb..p
.p...bbb..p.
.p....b...p.
..pp....pp..
....pppp....`],
};
const STONE_ICON_MAP = `.....cc.....
....cwwc....
...cwwbbc...
..cwwbbbbc..
.cwwbbbbbpc.
cwwbbbbbppc.
.cbbbbbbpc..
..cbbbbpc...
...cbbpc....
....cpc.....
.....c......
............`;
const ICON_PAL = { k: '#0b1220', w: '#ffffff', y: '#ffd65c', o: '#ff9a3c', r: '#e0483c', b: '#6cc4ff', c: '#bff0ff', g: '#9aa8bc', p: '#b48cff', n: '#a0673a' };
const _iconCache = {};
function pixelIcon(map) {
  if (_iconCache[map]) return _iconCache[map];
  const rows = map.split('\n'), h = rows.length, w = rows[0].length;
  const cv = document.createElement('canvas'); cv.width = w + 2; cv.height = h + 2;
  const x = cv.getContext('2d'), on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
  /* outline pass first, then colour */
  x.fillStyle = ICON_PAL.k;
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) x.fillRect(i + 1, j + 1, 1, 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) { x.fillStyle = ICON_PAL[rows[j][i]] || '#fff'; x.fillRect(i + 1, j + 1, 1, 1); }
  return (_iconCache[map] = cv.toDataURL());
}
const skillIcon = (job, i) => pixelIcon(SKILL_ICON_MAPS[job][i]);
const stoneIcon = () => pixelIcon(STONE_ICON_MAP);

/* ---------- skill enhancement ---------- */
const ENH = {
  PRICE: 1000, MAX_STONES: 100, MAX: 9,
  RATES: [70, 55, 40, 30, 20, 10, 7, 5, 3],   /* chance (%) to reach +1 … +9 */
  stones() { return store.stones | 0; },
  levels(c) { c = c || CH; if (!c.enh) c.enh = [0, 0, 0]; c.enh = [0, 1, 2].map(i => c.enh[i] | 0); return c.enh; },
  lv(i) { return CH ? this.levels()[i] : 0; },
  isAttack: sk => !!sk.mult,
  /* attack skills x1.1 per level; buff skills +15% per level; every skill's cooldown -5% per level */
  factor(sk, n) { return this.isAttack(sk) ? 1.1 ** n : 1 + 0.15 * n; },
  cdMul(n) { return Math.max(0.5, 1 - 0.05 * n); },
  effectLabel(sk) { return this.isAttack(sk) ? '공격력' : sk.kind === 'aspd' ? '공격 속도 효과' : '지속 시간'; },
  canBuy() { return Math.max(0, Math.min(this.MAX_STONES - this.stones(), Math.floor(ECON.gold() / this.PRICE))); },
  buy(n) { n = Math.min(n, this.canBuy()); if (n <= 0) return 0; store.stones = this.stones() + n; ECON.addGold(-n * this.PRICE); saveStore(); return n; },
  /* returns 'ok' | 'fail' | reason */
  tryUp(i) {
    const lv = this.levels();
    if (lv[i] >= this.MAX) return 'max';
    if (this.stones() <= 0) return 'none';
    store.stones = this.stones() - 1;
    const ok = Math.random() * 100 < this.RATES[lv[i]];
    if (ok) lv[i]++;
    refreshStats(); saveStore();
    return ok ? 'ok' : 'fail';
  },
};

/* ---------- pet option stones ---------- */
const PETOPT = {
  stones() { return store.petStones | 0; },
  canBuy() { return Math.max(0, Math.min(PET_STONE_MAX - this.stones(), Math.floor(ECON.gold() / PET_STONE_PRICE))); },
  buy(n) { n = Math.min(n, this.canBuy()); if (n <= 0) return 0; store.petStones = this.stones() + n; ECON.addGold(-n * PET_STONE_PRICE); saveStore(); return n; },
  opts(c) { c = c || CH; return c && c.petOpt && typeof c.petOpt === 'object' ? c.petOpt : {}; },
  roll() {
    const r = Math.random() * 100, lines = r < 60 ? 1 : r < 90 ? 2 : 3, o = {};
    OPTS.map(x => x.k).sort(() => Math.random() - 0.5).slice(0, lines).forEach(k => {
      const d = OPT_BY_KEY[k], v = d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1));
      o[k] = Math.max(1, Math.round(v / 2));
    });
    return o;
  },
  /* returns 'ok' | 'fail' | reason */
  use() {
    if (!PET.has()) return 'nopet';
    if (this.stones() <= 0) return 'none';
    store.petStones = this.stones() - 1;
    const ok = Math.random() * 100 < PET_STONE_RATE;
    if (ok) CH.petOpt = this.roll();
    refreshStats(); saveStore();
    return ok ? 'ok' : 'fail';
  },
};

/* skill damage now includes enhancement */
const _skillMult = skillMult;
skillMult = function (sk) {
  const base = _skillMult(sk);
  if (!CH) return base;
  const i = SKILLS[CH.job].indexOf(sk);
  return i < 0 ? base : base * ENH.factor(sk, ENH.lv(i));
};
/* buff skills: longer shield / wall, faster attack speed */
const _useSkill = useSkill;
useSkill = function (i) {
  const before = P && P.cds ? P.cds[i] : 0;
  _useSkill(i);
  if (!CH || !P || !(P.cds[i] > before)) return;
  const sk = SKILLS[CH.job][i], n = ENH.lv(i); if (!n || ENH.isAttack(sk)) return;
  const f = ENH.factor(sk, n), b = P.buffs;
  if (sk.kind === 'aspd' && b.aspd) b.aspd.val = Math.round(b.aspd.val * f);
  if (sk.kind === 'def' && b.def) b.def.until = NOW + (b.def.until - NOW) * f;
  if (sk.kind === 'shield' && b.shield) b.shield.until = NOW + (b.shield.until - NOW) * f;
};

/* skill cooldown shortened by enhancement level */
{
  const baseUse = useSkill;
  useSkill = i => {
    const before = P && P.cds ? P.cds[i] : 0;
    baseUse(i);
    const sk = CH && SKILLS[CH.job][i];
    if (sk && before <= 0 && P.cds[i] === sk.cd) P.cds[i] = sk.cd * ENH.cdMul(ENH.lv(i));
  };
}
/* melee basic attacks hit harder: mobs are knocked back further, bigger slash */
{
  const baseAtk = basicAttack;
  basicAttack = t => {
    const melee = S.wt.kind === 'melee', hp0 = t.hp;
    baseAtk(t);
    if (!melee || !(t.hp < hp0 || t.dead)) return;
    const a = Math.atan2(t.y - P.y, t.x - P.x), fist = CH.job === 'fighter', push = t.boss ? 1.2 : 7;
    t.kx += Math.cos(a) * push; t.ky += Math.sin(a) * push;
    addFx('slash', t.x - Math.cos(a) * 8, t.y - 18, { a: fist ? a : a - 0.4, fist, big: true, dur: 0.26 });
    addFx('spark', t.x, t.y - 16, {});
    shake(2.5, 0.08);
  };
}
/* 10,000 gold gift: once per account or per device-only save (gift2 marks it) */
if (store && !store.acct && !store.gift2) {
  store.gold = (store.gold | 0) + 10000; store.gift2 = true; ECON.granted = true;
  try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch (e) {}
}

/* add-on file with newer content (new zones etc.) */
window.addEventListener('DOMContentLoaded', () => { const s = document.createElement('script'); s.src = 'g.js'; s.onload = () => { const h = document.createElement('script'); h.src = 'h.js'; h.onload = () => { const i = document.createElement('script'); i.src = 'i.js'; document.body.appendChild(i); }; document.body.appendChild(h); }; document.body.appendChild(s); });
