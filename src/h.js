'use strict';
/* ====================================================================================
12/11 유흥가 (광장 남쪽): 💍 금은방 · 🎰 카지노 (슬롯머신·하이로우) · 🐌 슬라임 경기장
==================================================================================== */
const FUN = { top: 1236, door: { jewel: [132, 1462], casino: [462, 1462], race: [300, 1552] } };
const JOB_ATKK = { sword: 'melee', fighter: 'melee', archer: 'ranged', mage: 'magic' };
const ATK_KEYS = ['melee', 'ranged', 'magic'];
const BETS = [1000, 5000, 10000, 50000];
const nowS = () => (MP.on ? MP.now() : Date.now());
const fmtG = n => ECON.fmt(Math.round(n));
const sprURL = (() => { const c = {}; return id => c[id] || (c[id] = mobSprite(id).c.toDataURL()); })();
const myBet = () => { const b = store.funBet | 0; return BETS.includes(b) ? b : 1000; };

/* ---------- notices: a banner under the HUD + the log; server-wide ones ride the chat ---------- */
const funNote = document.createElement('div');
funNote.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(116px + env(safe-area-inset-top));max-width:92%;padding:6px 14px;background:rgba(24,14,34,.92);border:2px solid #ffd65c;font-size:13px;font-weight:900;color:#ffe9a8;text-align:center;pointer-events:none;display:none;z-index:6;box-shadow:0 0 14px #ffd65c66';
document.querySelector('#s-game').appendChild(funNote);
const noteQ = []; let noteBusy = false;
const showNote = () => {
  if (noteBusy || !noteQ.length) return;
  noteBusy = true; funNote.textContent = noteQ.shift(); funNote.style.display = 'block';
  setTimeout(() => { funNote.style.display = 'none'; noteBusy = false; showNote(); }, 4500);
};
function notice(text) { try { log(text, 'gold'); } catch (e) {} noteQ.push(text); if (noteQ.length > 4) noteQ.shift(); showNote(); }
function sysSay(text) {
  text = String(text).slice(0, 60);
  if (!MP.on || !MP.joined || !MP.db) { notice(text); return; }
  const row = { name: '📢 공지', pid: MP.pid, area: 'plaza', text, t: firebase.database.ServerValue.TIMESTAMP };
  try { MP.db.ref('chat').push({ ...row, sys: 1 }).catch(() => { try { MP.db.ref('chat').push(row).catch(() => notice(text)); } catch (e) { notice(text); } }); }
  catch (e) { notice(text); }
}
{
  const baseOnChat = MP.onChat;
  MP.onChat = function (c) {
    if (c && (c.sys || c.name === '📢 공지')) { if (this.now() - (c.t || 0) < 20000) notice(c.text); else try { log(c.text, 'gold'); } catch (e) {} return; }
    return baseOnChat.call(this, c);
  };
}

/* ---------- map: the district south of the trainer's courtyard ---------- */
PLAZA.h = 2100;
PLAZA.blockers.push({ r: [66, 1322, 132, 112] }, { r: [378, 1310, 168, 124] }, { r: [264, 1484, 72, 44] });
{
  const baseMap = buildPlazaMap;
  buildPlazaMap = () => {
    const c0 = baseMap(), Wd = 200, H = 700, c = document.createElement('canvas'); c.width = Wd; c.height = H;
    const x = c.getContext('2d'), R = rng('plaza-fun');
    x.drawImage(c0, 0, 0);
    const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
    const ell = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
    const G = ['#70c458', '#64b850', '#82d264'];
    for (let yy = 404; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const r = R(); px(r < 0.08 ? G[2] : r < 0.35 ? G[1] : G[0], xx, yy); }
    // path from the courtyard down to the arch
    for (let yy = 400; yy <= 434; yy++) { px('#968a70', 92, yy); px('#968a70', 108, yy); for (let xx = 93; xx <= 107; xx++) px((xx + yy) % 9 ? '#e8dcbe' : '#ded0ae', xx, yy); }
    // district floor: warm cobbles with cut corners
    const x0 = 10, y0 = 432, x1 = 189, y1 = 686, k = 10;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const e = Math.min(xx - x0, x1 - xx) + Math.min(yy - y0, y1 - yy);
      if (e < k) continue;
      const edge = xx === x0 || xx === x1 || yy === y0 || yy === y1 || e === k;
      const brick = ((yy - y0) % 6 === 0) || ((xx + (((yy - y0) / 6 | 0) % 2) * 4) % 8 === 0);
      px(edge ? '#6a4a3a' : brick ? '#b89a7a' : R() < 0.06 ? '#e2cbb0' : '#d4b898', xx, yy);
    }
    // red carpet street down the middle
    for (let yy = y0; yy <= 488; yy++) { px('#ffd65c', 93, yy); px('#ffd65c', 107, yy); for (let xx = 94; xx <= 106; xx++) px(yy % 6 ? '#b8323c' : '#a02a34', xx, yy); }
    // arch pillars + beam (the sign is drawn live)
    for (const ax of [82, 112]) { px(OUT, ax - 1, 410, 8, 24); px('#c8a85a', ax, 411, 6, 22); px('#ffe9a8', ax, 411, 2, 22); px('#8a6a2a', ax + 4, 411, 2, 22); }
    px(OUT, 79, 404, 42, 9); px('#7a2a5a', 80, 405, 40, 7); px('#ffd65c', 80, 405, 40, 1); px('#ffd65c', 80, 411, 40, 1);
    // 💍 jewelry shop (left)
    { const bx = 22, by = 440;
      px(OUT, bx - 1, by + 7, 46, 32); px('#f0e6d0', bx, by + 8, 44, 30); px('#d8ccb0', bx, by + 34, 44, 4);
      for (let i = 0; i < 46; i += 2) px(i % 4 ? '#2a6a7a' : '#3a8a9a', bx - 1 + i, by, 2, 9);
      px(OUT, bx - 2, by - 1, 48, 2); px('#ffd65c', bx - 1, by + 8, 46, 1);
      px(OUT, bx + 17, by + 22, 10, 16); px('#5a3a2a', bx + 18, by + 23, 8, 15); px('#ffd65c', bx + 24, by + 30, 1, 1);
      for (const wx of [bx + 4, bx + 30]) { px(OUT, wx - 1, by + 16, 12, 12); px('#bfe9ff', wx, by + 17, 10, 10); px('#ffffff', wx + 1, by + 18, 3, 1);
        px('#ff78dc', wx + 2, by + 23, 2, 2); px('#7ee0ff', wx + 5, by + 22, 2, 3); px('#ffd65c', wx + 7, by + 24, 2, 2); }
      px('#c8b48c', bx + 16, by + 38, 12, 4); }
    // 🎰 casino (right)
    { const bx = 126, by = 436;
      px(OUT, bx - 1, by + 5, 58, 40); px('#3a1c4a', bx, by + 6, 56, 38); px('#4a2a5e', bx, by + 6, 56, 3);
      for (let i = 0; i < 56; i += 4) { px('#ff5ad0', bx + i, by + 10, 2, 1); px('#ffd65c', bx + i + 2, by + 10, 2, 1); }
      px(OUT, bx + 4, by - 2, 48, 9); px('#2a1238', bx + 5, by - 1, 46, 7);
      px(OUT, bx + 21, by + 24, 14, 20); px('#14080e', bx + 22, by + 25, 12, 19); px('#ffd65c', bx + 22, by + 25, 12, 1);
      for (const wx of [bx + 5, bx + 41]) { px(OUT, wx - 1, by + 18, 12, 14); px('#ff9a3c', wx, by + 19, 10, 12); px('#ffe680', wx + 2, by + 21, 6, 2); }
      for (let yy = by + 44; yy <= by + 52; yy++) for (let xx = bx + 22; xx <= bx + 33; xx++) px(yy % 4 ? '#b8323c' : '#a02a34', xx, yy); }
    // 🐌 slime track (bottom): dirt oval, grass infield, white rails, finish line
    { const cx = 100, cy = 560;
      ell(cx, cy, 78, 42, '#f4f0e0'); ell(cx, cy, 76, 40, '#c8a070');
      for (let i = 0; i < 260; i++) { const a = R() * 6.283, rr = 0.75 + R() * 0.22; px('#b48a5a', cx + Math.cos(a) * 76 * rr, cy + Math.sin(a) * 40 * rr); }
      ell(cx, cy, 52, 22, '#f4f0e0'); ell(cx, cy, 50, 20, '#5aa84a');
      for (let i = 0; i < 80; i++) px(R() < 0.5 ? '#6cbc5a' : '#4a9a3a', cx - 46 + R() * 92, cy - 16 + R() * 32);
      for (let yy = cy + 20; yy <= cy + 41; yy++) for (let xx = cx - 2; xx <= cx + 1; xx++) px(((xx + yy) & 1) ? '#ffffff' : '#1a1a1a', xx, yy);
      // booth
      const bx = 88, by = 494;
      px(OUT, bx - 1, by - 1, 26, 18); for (let i = 0; i < 24; i += 4) { px('#e04a5a', bx + i, by, 2, 6); px('#ffffff', bx + i + 2, by, 2, 6); }
      px('#8a5a3a', bx, by + 6, 24, 10); px('#ffd65c', bx, by + 6, 24, 1); px('#f4e6c8', bx + 4, by + 9, 16, 4); }
    // lamps, planters and trees around the edges
    for (const [lx, ly] of [[74, 440], [126, 440], [74, 500], [126, 500], [18, 520], [182, 520], [18, 600], [182, 600]]) { px('#3c4250', lx, ly, 2, 9); px(OUT, lx - 2, ly - 4, 6, 5); px('#ffd65c', lx - 1, ly - 3, 4, 3); }
    for (const [fx, fy] of [[70, 470], [124, 470], [30, 500], [164, 500], [60, 640], [96, 650], [132, 640]]) { px('#60462c', fx, fy, 7, 5); for (let q = 0; q < 5; q++) px(['#ffa0be', '#ffd65c', '#ffffff'][R() * 3 | 0], fx + 1 + (R() * 5 | 0), fy + 1 + (R() * 3 | 0)); }
    const tree = (tx, ty, r = 7) => { ell(tx + 1, ty + r, r, 3, '#3c7838'); px('#6e4c2c', tx - 1, ty + 2, 3, r); ell(tx, ty - 1, r + 1, r + 1, OUT); ell(tx, ty - 1, r, r - 1, '#3a8c46'); ell(tx - 1, ty - 2, r - 2, r - 3, '#50a854'); ell(tx - 3, ty - 4, 2, 2, '#7ec86e'); };
    for (const [tx, ty] of [[12, 414], [34, 420], [60, 414], [140, 414], [166, 420], [188, 414], [4, 470], [196, 470], [4, 560], [196, 560], [4, 640], [196, 640], [14, 694], [44, 698], [80, 696], [120, 696], [156, 698], [186, 694]]) tree(tx, ty);
    return c;
  };
  if (plazaImg) { plazaImg = buildPlazaMap(); if (W && W.isPlaza) { W.img = plazaImg; W.h = PLAZA.h; } }
}

/* ---------- live district drawing: signs, neon, NPCs, race slimes ---------- */
const FUN_NPC = { jewel: charSprite('sword', 2, 6 % CLOTHS.length), casino: charSprite('mage', 1, 1), race: charSprite('archer', 0, 2) };
function drawSign(x, y, text, col, bg) {
  ctx.font = 'bold 12px system-ui, sans-serif'; const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = OUT; ctx.fillRect(x - w / 2 - 2, y - 11, w + 4, 22); ctx.fillStyle = bg; ctx.fillRect(x - w / 2, y - 9, w, 18);
  outlineText(text, x, y + 4, 'bold 12px system-ui, sans-serif', col);
}
function drawDistrict(T) {
  if (camY + VH < 480 && P.y < 900) return;
  // fountain signpost
  ctx.fillStyle = OUT; ctx.fillRect(339, 524, 5, 30); ctx.fillStyle = '#8a6a4a'; ctx.fillRect(340, 525, 3, 28);
  drawSign(342, 520, '↓ 유흥가', '#ffd65c', '#5a3a2a');
  if (camY + VH < FUN.top - 60) return;
  const blink = (Math.sin(T * 4) + 1) / 2;
  drawSign(300, FUN.top - 10, '🎪 유흥가', `rgb(255,${200 + 55 * blink | 0},92)`, '#7a2a5a');
  drawSign(132, 1312, '💍 금은방', '#bff0ff', '#1e4a5a');
  ctx.save(); ctx.shadowColor = '#ff5ad0'; ctx.shadowBlur = 8 + 6 * blink; drawSign(462, 1306, '🎰 CASINO', blink > 0.5 ? '#ffe680' : '#ff9ae6', '#2a1238'); ctx.restore();
  drawSign(300, 1470, '🐌 슬라임 경기장', '#ffffff', '#a02a34');
  const bob = Math.round(Math.sin(T * 2) * 1.2);
  for (const [k, sp, nx, ny, label] of [['jewel', FUN_NPC.jewel, 186, 1444, '보석상 루비'], ['casino', FUN_NPC.casino, 412, 1446, '딜러 비숍'], ['race', FUN_NPC.race, 348, 1536, '진행자 폴짝']]) {
    drawShadow(nx, ny, 12); drawSprite(sp, nx, ny + bob, 3, k !== 'jewel', false);
    outlineText(label, nx, ny - sp.h * 3 - 6, 'bold 11px system-ui, sans-serif', '#ffd65c');
  }
  raceDraw(T);
  if (P && P.y > FUN.top - 40) {
    const near = Object.entries(FUN.door).find(([, d]) => Math.hypot(P.x - d[0], P.y - d[1]) < 120);
    if (near) drawBubble({ jewel: '악세사리 두 개로 새 악세사리를!', casino: '행운을 시험해 보시죠', race: raceBubble() }[near[0]], near[1][0], near[1][1] - 74);
  }
}
{
  const baseDP = drawPortal;
  drawPortal = (p, T) => { if (W && W.isPlaza && p === W.portals[0]) { try { drawDistrict(T); } catch (e) {} } baseDP(p, T); };
}
/* walk up to a door → its sheet opens (like the trainer) */
const FUN_LATCH = {};
function funDoors() {
  if (!W || !W.isPlaza || !P || P.dead) { for (const k in FUN_LATCH) FUN_LATCH[k] = false; return; }
  for (const k in FUN.door) {
    const [dx, dy] = FUN.door[k], d = Math.hypot(P.x - dx, P.y - dy);
    if (d < 40 && !FUN_LATCH[k] && !sheetOn()) { FUN_LATCH[k] = true; try { sfx('ui'); } catch (e) {} ({ jewel: openJewel, casino: () => openCasino(), race: openRace })[k](); }
    else if (d > 76) FUN_LATCH[k] = false;
  }
}

/* ====================================================================================
💍 금은방: same-slot accessories ×2 + 50,000 gold → a new one of that slot
==================================================================================== */
const jwWorn = a => CH.ring === a.u || CH.neck === a.u;
function jwIcon(key, size = 24) {
  const d = ACCS[key] || { slot: 'ring', color: '#ff78dc' }, c = d.color;
  const s = `width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke-linecap="square" aria-hidden="true"`;
  if (d.slot === 'ring') return `<svg ${s}><circle cx="16" cy="19" r="8" stroke="#ffd65c" stroke-width="3"/><rect x="11" y="4" width="10" height="8" fill="${c}" stroke="#0b1220" stroke-width="1.5"/></svg>`;
  return `<svg ${s}><path d="M6 5c0 9 4 13 10 13s10-4 10-13" stroke="#ffd65c" stroke-width="2.4"/><path d="M16 17l6 6-6 6-6-6z" fill="${c}" stroke="#0b1220" stroke-width="1.5"/></svg>`;
}
const JW = { PRICE: 50000, STONES: 10, P: 0.03, PS: 0.05, slot: 'ring', sel: [], view: 0, arm: false, stones: false, busy: false };
function jewelRoll(a, b, useSt) {
  const slot = ACCS[a.acc].slot, pool = ACC_KEYS.filter(k => ACCS[k] && ACCS[k].slot === slot);
  ECON.addGold(-JW.PRICE); if (useSt) store.wstones = (store.wstones | 0) - JW.STONES;
  CH.accs = accsOf(CH).filter(x => x.u !== a.u && x.u !== b.u);
  const key = pool[Math.floor(Math.random() * pool.length)], d = ACCS[key], [mk, lo, hi] = d.main;
  const o = { [mk]: lo + Math.floor(Math.random() * (hi - lo + 1)) };
  const extra = 1 + (Math.random() < 0.5 ? 0 : 1);
  OPTS.map(x => x.k).filter(k => k !== mk && !ATK_KEYS.includes(k)).sort(() => Math.random() - 0.5).slice(0, extra).forEach(k => { const od = OPT_BY_KEY[k]; o[k] = od.lo + Math.floor(Math.random() * (od.hi - od.lo + 1)); });
  const jk = JOB_ATKK[CH.job]; let jack = 0;
  if (mk !== jk && Math.random() < (useSt ? JW.PS : JW.P)) { jack = 3 + Math.floor(Math.random() * 13); o[jk] = jack; }
  const it = { u: CH.uid++, acc: key, o };
  CH.accs.push(it); CH.codex = CH.codex || {}; CH.codex['acc:' + key] = 1;
  saveStore();
  return { it, jack, jk, pool };
}
const optLine = (k, v, hot) => `<div class="jw-opt" style="display:flex;justify-content:space-between;font-size:13px;${hot ? 'color:#ffd65c;font-weight:900' : ''}"><span>${OPT_BY_KEY[k].n}</span><b style="color:${hot ? '#ffd65c' : '#9fd4ff'}">+${v}${OPT_BY_KEY[k].stat ? '' : '%'}</b></div>`;
const optsText = a => OPTS.filter(o => a.o[o.k] != null).map(o => `<span style="${ATK_KEYS.includes(o.k) ? 'color:#ffd65c;font-weight:900' : ''}">${o.n} +${a.o[o.k]}${o.stat ? '' : '%'}</span>`).join(' · ');
const goodAcc = a => Object.keys(a.o).some(k => ATK_KEYS.includes(k) && k !== ACCS[a.acc].main[0]) || Object.keys(a.o).length >= 3;
function openJewel() {
  if (!CH) return;
  const list = accsOf(CH).filter(a => ACCS[a.acc] && ACCS[a.acc].slot === JW.slot && !jwWorn(a));
  JW.sel = JW.sel.filter(u => list.some(a => a.u === u));
  if (JW.view && !list.some(a => a.u === JW.view)) JW.view = 0;
  const cnt = s => accsOf(CH).filter(a => ACCS[a.acc] && ACCS[a.acc].slot === s && !jwWorn(a)).length;
  const st = store.wstones | 0, gold = ECON.gold(), can = JW.sel.length === 2 && gold >= JW.PRICE && (!JW.stones || st >= JW.STONES);
  const mats = JW.sel.map(u => list.find(a => a.u === u));
  const warn = mats.some(a => a && goodAcc(a));
  const slotBox = i => { const a = mats[i];
    if (!a) return `<div class="plate" style="flex:1;min-height:74px;padding:8px;display:flex;align-items:center;justify-content:center;border-style:dashed"><span class="small">재료 ${i + 1} · 비어 있음</span></div>`;
    const d = ACCS[a.acc];
    return `<button data-jout="${a.u}" style="flex:1;min-height:74px;padding:6px 8px;text-align:left;background:#1a1410;border:2px solid ${goodAcc(a) ? '#ff6a6a' : d.color}"><div class="row" style="gap:6px">${jwIcon(a.acc, 22)}<b style="font-size:12px;color:${d.color}">재료 ${i + 1} · ${escH(d.name)}</b></div><div style="font-size:11.5px;margin-top:3px;line-height:1.35">${optsText(a)}</div><div class="small" style="margin-top:2px">눌러서 빼기</div></button>`; };
  const cell = a => { const d = ACCS[a.acc], on = JW.sel.includes(a.u), vw = JW.view === a.u;
    return `<button data-ju="${a.u}" style="display:flex;gap:8px;padding:6px 8px;text-align:left;background:${vw ? '#1c2a3e' : on ? '#13263a' : 'var(--ink2)'};border:2px solid ${vw ? '#ffffff' : on ? 'var(--ice)' : d.color + '88'}">${jwIcon(a.acc, 24)}<span style="flex:1;min-width:0"><b style="display:block;font-size:12.5px;color:${d.color}">${escH(d.name)}${on ? ' <span style="color:var(--ice)">· 재료</span>' : ''}</b><span style="display:block;font-size:11.5px;line-height:1.35">${optsText(a)}</span></span></button>`; };
  const va = JW.view && list.find(a => a.u === JW.view);
  const detail = va ? (() => { const d = ACCS[va.acc], on = JW.sel.includes(va.u), full = JW.sel.length >= 2 && !on;
    return `<div class="card" style="gap:4px;margin-top:8px;border-color:${d.color};box-shadow:0 0 12px ${d.color}66"><div class="row" style="gap:8px">${jwIcon(va.acc, 30)}<b style="font-size:16px;color:${d.color}">${escH(d.name)}</b></div>
${OPTS.filter(o => va.o[o.k] != null).map(o => optLine(o.k, va.o[o.k], ATK_KEYS.includes(o.k))).join('')}
${goodAcc(va) ? '<div style="font-size:12px;color:#ff9a9a;font-weight:900">⚠️ 좋은 옵션이 있어요. 정말 재료로 쓸지 확인하세요</div>' : ''}
<div class="row" style="gap:6px;margin-top:4px"><button class="btn${on ? '' : ' pri'}" id="j-put" style="flex:1;min-height:42px" ${full ? 'disabled' : ''}>${on ? '재료에서 빼기' : full ? '재료 칸이 가득 찼어요' : '⬆ 재료로 넣기'}</button><button class="btn" id="j-close" style="width:80px;min-height:42px">닫기</button></div></div>`; })() : '';
  const label = JW.sel.length < 2 ? `재료를 넣어 주세요 (${JW.sel.length}/2)` : gold < JW.PRICE ? '골드가 부족해요' : JW.arm ? '⚠️ 한 번 더 누르면 재료 두 개가 사라져요' : `💍 돌리기 · 💰 ${fmtG(JW.PRICE)}`;
  openSheetG('💍 금은방', `<div class="card" style="gap:6px;border-color:#7ee0ff">
<b style="font-size:14px">💎 보석상 루비 "필요 없는 악세사리 두 개를 골라 주시면 녹여서 새것으로 만들어 드려요."</b>
<div class="small">아래 목록에서 눌러 옵션을 확인하고 [재료로 넣기]를 눌러요. 같은 부위끼리만 돼요. 결과는 그 부위 악세사리 중 랜덤, 옵션은 새로 굴려요(추가 옵션 최소 1줄). <b style="color:#ffd65c">대박</b>이면 ${OPT_BY_KEY[JOB_ATKK[CH.job]].n} +3~15%가 한 줄 더 붙어요.</div></div>
<div class="row" style="gap:6px;margin-top:8px">${slotBox(0)}${slotBox(1)}</div>
${warn ? '<div style="font-size:12px;color:#ff9a9a;font-weight:900;margin-top:4px">⚠️ 재료에 공격력 옵션이나 옵션 3줄짜리가 있어요</div>' : ''}
<label class="plate row" style="gap:8px;padding:8px 10px;margin-top:8px;cursor:pointer"><input type="checkbox" id="j-st" ${JW.stones ? 'checked' : ''} ${st < JW.STONES ? 'disabled' : ''} style="width:20px;height:20px"><span style="flex:1;font-size:13px">무기 강화석 ${JW.STONES}개 함께 넣기 · 대박 <b>3% → 5%</b></span><span class="small">보유 ${st}</span></label>
<div id="j-stage"></div>
<button class="btn gold" id="j-go" style="width:100%;min-height:54px;margin-top:8px;font-size:16px;${JW.arm ? 'background:linear-gradient(#ff8a6a,#c8402a);border-color:#ffc0a8;color:#fff' : ''}" ${can ? '' : 'disabled'}>${label}</button>
<div class="small" style="text-align:center;margin-top:4px">보유 💰 ${fmtG(gold)}</div>
<div id="j-pick"><div class="row" style="gap:6px;margin:12px 0 6px">${['ring', 'neck'].map(s => `<button class="btn${JW.slot === s ? ' gold' : ''}" data-jslot="${s}" style="flex:1;min-height:38px">${s === 'ring' ? '💍 반지' : '📿 목걸이'} (${cnt(s)})</button>`).join('')}</div>
${detail}
<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${list.length ? list.map(cell).join('') : `<div class="plate small" style="padding:12px">${ACC_SLOTS[JW.slot]}가 없어요. 끼고 있는 건 재료로 못 써요.</div>`}</div></div>`);
  const re = () => { JW.arm = false; try { sfx('ui'); } catch (e) {} openJewel(); };
  document.querySelectorAll('[data-jslot]').forEach(b => b.onclick = () => { if (JW.slot !== b.dataset.jslot) { JW.slot = b.dataset.jslot; JW.sel = []; JW.view = 0; } re(); });
  document.querySelectorAll('[data-ju]').forEach(b => b.onclick = () => { const u = +b.dataset.ju; JW.view = JW.view === u ? 0 : u; re(); });
  document.querySelectorAll('[data-jout]').forEach(b => b.onclick = () => { const u = +b.dataset.jout; JW.sel = JW.sel.filter(x => x !== u); re(); });
  const put = document.querySelector('#j-put'); if (put) put.onclick = () => { const u = JW.view; if (JW.sel.includes(u)) JW.sel = JW.sel.filter(x => x !== u); else if (JW.sel.length < 2) { JW.sel = [...JW.sel, u]; JW.view = 0; } re(); };
  const cl = document.querySelector('#j-close'); if (cl) cl.onclick = () => { JW.view = 0; re(); };
  const cb = document.querySelector('#j-st'); if (cb) cb.onchange = () => { JW.stones = cb.checked; re(); };
  document.querySelector('#j-go').onclick = () => {
    if (JW.busy) return;
    const a = accsOf(CH).find(x => x.u === JW.sel[0]), b = accsOf(CH).find(x => x.u === JW.sel[1]);
    if (!a || !b || ACCS[a.acc].slot !== ACCS[b.acc].slot || jwWorn(a) || jwWorn(b) || ECON.gold() < JW.PRICE) return;
    if (!JW.arm) { JW.arm = true; try { sfx('ui'); } catch (e) {} openJewel(); return; }
    JW.arm = false;
    const useSt = JW.stones && (store.wstones | 0) >= JW.STONES;
    const r = jewelRoll(a, b, useSt); JW.sel = []; JW.view = 0;
    jewelShow(r);
  };
}
function jewelShow(r) {
  JW.busy = true;
  const stage = document.querySelector('#j-stage'), go = document.querySelector('#j-go');
  document.querySelectorAll('[data-ju],[data-jslot],[data-jout],#j-st,#j-put').forEach(e => { e.disabled = true; });
  go.disabled = false; go.textContent = '돌아가는 중… (탭하면 건너뛰기)'; go.style.background = go.style.borderColor = go.style.color = '';
const pick = document.querySelector('#j-pick'); if (pick) pick.style.display = 'none';
document.querySelectorAll('[data-jout]').forEach(e => { e.style.opacity = 0.45; });
  const CW = 56, N = 34, strip = [];
  for (let i = 0; i < N; i++) strip.push(r.pool[Math.floor(Math.random() * r.pool.length)]);
  strip[N - 4] = r.it.acc;
  stage.innerHTML = `<div id="j-wheel" style="position:relative;margin-top:10px;height:76px;overflow:hidden;background:radial-gradient(#3a2a10,#120c06);border:3px solid #ffd65c;box-shadow:inset 0 0 18px #000">
<div id="j-strip" style="position:absolute;left:0;top:10px;display:flex;will-change:transform">${strip.map(k => `<div style="width:${CW}px;height:56px;display:flex;align-items:center;justify-content:center">${jwIcon(k, 40)}</div>`).join('')}</div>
<div style="position:absolute;left:50%;top:0;bottom:0;width:${CW}px;transform:translateX(-50%);border-left:3px solid #ffe9a8;border-right:3px solid #ffe9a8;box-shadow:0 0 12px #ffd65c"></div></div><div id="j-res"></div>`;
  const wheel = document.querySelector('#j-wheel'), el = document.querySelector('#j-strip'), vw = wheel.clientWidth || 320;
  const end = (N - 4) * CW - (vw / 2 - CW / 2), dur = 2400, t0 = performance.now();
  let skip = false, lastI = -1, done = false;
  stage.onclick = () => { skip = true; };
  go.onclick = () => { skip = true; };
  const ease = t => 1 - Math.pow(1 - t, 3.2);
  const finish = () => {
    if (done) return; done = true;
    el.style.transform = `translateX(${-end}px)`;
    try { sfx('drop'); } catch (e) {}
    jewelReveal(r, () => skip);
  };
  const step = now => {
    if (done || !document.body.contains(el)) { JW.busy = false; return; }
    const t = Math.min(1, (now - t0) / dur), p = skip ? 1 : ease(t), xx = end * p;
    el.style.transform = `translateX(${-xx}px)`;
    const i = Math.floor((xx + vw / 2) / CW);
    if (i !== lastI) { lastI = i; try { sfx('pick'); } catch (e) {} }
    if (p >= 1) finish(); else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function jewelReveal(r, skipped) {
  const box = document.querySelector('#j-res'), d = ACCS[r.it.acc], go = document.querySelector('#j-go');
  const lines = OPTS.filter(o => r.it.o[o.k] != null && o.k !== r.jk).map(o => o.k);
  lines.sort((a, b) => (a === d.main[0] ? -1 : b === d.main[0] ? 1 : 0));
  box.innerHTML = `<div class="card" id="j-card" style="margin-top:10px;gap:4px;border-color:${d.color};box-shadow:0 0 18px ${d.color}88;transition:box-shadow .4s,border-color .4s">
<div class="row" style="gap:8px">${jwIcon(r.it.acc, 34)}<b class="title" style="font-size:19px;color:${d.color}">${escH(d.name)}</b></div><div id="j-lines"></div></div>`;
  const L = document.querySelector('#j-lines');
  let i = 0;
  const next = () => {
    if (!document.body.contains(L)) { JW.busy = false; return; }
    if (i < lines.length) { L.insertAdjacentHTML('beforeend', optLine(lines[i], r.it.o[lines[i]])); i++; try { sfx('drop'); } catch (e) {} setTimeout(next, skipped() ? 0 : 320); return; }
    if (r.jack) return jewelJackpot(r, L, skipped);
    jewelDone(r);
  };
  next();
}
function jewelJackpot(r, L, skipped) {
  const card = document.querySelector('#j-card');
  const dim = document.createElement('div');
  dim.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.6);pointer-events:none;z-index:5;transition:opacity .4s';
  document.querySelector('#sheet').appendChild(dim);
  card.style.position = 'relative'; card.style.zIndex = 6; card.style.borderColor = '#ffd65c'; card.style.boxShadow = '0 0 36px #ffd65c';
  L.insertAdjacentHTML('beforeend', `<div style="text-align:center;font-weight:900;color:#ffd65c;margin-top:4px">✨ 대박! ✨</div>`);
  L.insertAdjacentHTML('beforeend', optLine(r.jk, 3, true));
  const num = L.lastElementChild.querySelector('b');
  let v = 3; const target = r.jack;
  const tick = () => {
    if (!document.body.contains(num)) { dim.remove(); JW.busy = false; return; }
    if (skipped()) v = target;
    num.textContent = `+${v}%`;
    try { sfx('pick'); } catch (e) {}
    if (v >= target) {
      try { sfx('boss'); } catch (e) {} flashScreen('#ffd65c'); shake(6, 0.25);
      setTimeout(() => { dim.style.opacity = 0; setTimeout(() => dim.remove(), 400); }, 900);
      sysSay(`💍 ${CH.name}님 금은방 대박! ${OPT_BY_KEY[r.jk].n} +${target}% 👏👏👏`);
      jewelDone(r); return;
    }
    v++;
    setTimeout(tick, 70 + (v - 3) * (v - 3) * 4 + (target - v < 2 ? 260 : 0));
  };
  setTimeout(tick, skipped() ? 0 : 500);
}
function jewelDone(r) {
  JW.busy = false;
  const go = document.querySelector('#j-go'); if (!go) return;
  const ge = go.nextElementSibling; if (ge) ge.textContent = `보유 💰 ${fmtG(ECON.gold())}`;
  log(`💍 금은방에서 ${accName(r.it)}을 얻었어요${r.jack ? ` · 대박! ${OPT_BY_KEY[r.jk].n} +${r.jack}%` : ''}`, r.jack ? 'gold' : 'cyan');
  const left = accsOf(CH).filter(a => ACCS[a.acc] && ACCS[a.acc].slot === JW.slot && !jwWorn(a)).length;
  go.disabled = false;
  go.textContent = left >= 2 && ECON.gold() >= JW.PRICE ? '🔁 한 번 더 (재료 다시 고르기)' : '확인';
  go.onclick = () => { try { sfx('ui'); } catch (e) {} openJewel(); };
}

/* ====================================================================================
🎰 카지노: 슬롯머신 (서버 잭팟) · 🃏 하이로우 (딜러 비숍)
==================================================================================== */
const SLOT = {
  SYM: [
    { k: 'S', w: 9, pay: 6, pair: 1, img: () => sprURL('slimeG'), n: '슬라임' },
    { k: 'B', w: 7, pay: 10, pair: 1.3, img: () => sprURL('batDark'), n: '박쥐' },
    { k: 'G', w: 5, pay: 20, pair: 2, img: () => sprURL('golemS'), n: '골렘' },
    { k: 'K', w: 4, pay: 40, pair: 3, img: () => sprURL('skel'), n: '해골 기사' },
    { k: 'D', w: 2, pay: 100, pair: 5, img: () => sprURL('dragon'), n: '고룡' },
    { k: 'L', w: 1, pay: 0, pair: 5, img: null, n: '레전드 무기' },
  ],
  SEED: 500000, CUT: 0.01, pool: null, listening: false, busy: false,
};
const symHtml = (s, size = 44) => s.k === 'L' ? weaponIcon(JOBS[CH.job].weapon, '#ffc23a', size) : `<img src="${s.img()}" alt="" style="width:${size}px;height:${size}px;object-fit:contain;image-rendering:pixelated">`;
const slotPick = () => { const t = SLOT.SYM.reduce((a, s) => a + s.w, 0); let r = Math.random() * t; for (const s of SLOT.SYM) { if ((r -= s.w) < 0) return s; } return SLOT.SYM[0]; };
function jackpotListen() {
  if (SLOT.listening) return;
  if (!MP.on || !MP.db) { SLOT.pool = store.jackpot || SLOT.SEED; return; }
  SLOT.listening = true;
  try { MP.db.ref('casino/jackpot').on('value', s => { SLOT.pool = s.val() || SLOT.SEED; const e = document.querySelector('#c-jp'); if (e) e.textContent = fmtG(SLOT.pool); }, () => { SLOT.listening = false; SLOT.pool = store.jackpot || SLOT.SEED; }); } catch (e) { SLOT.listening = false; }
}
function jackpotAdd(bet) {
  if (MP.on && MP.db && SLOT.listening) { try { MP.db.ref('casino/jackpot').transaction(c => (c || SLOT.SEED) + Math.round(bet * SLOT.CUT)); } catch (e) {} return; }
  store.jackpot = (store.jackpot || SLOT.SEED) + Math.round(bet * SLOT.CUT); SLOT.pool = store.jackpot;
}
function jackpotWin(bet, cb) {
  const share = bet / BETS[BETS.length - 1];
  if (MP.on && MP.db && SLOT.listening) {
    let took = 0;
    try { MP.db.ref('casino/jackpot').transaction(c => { const cur = c || SLOT.SEED; took = Math.floor(cur * share); return Math.max(SLOT.SEED, cur - took); }, (err, ok) => cb(!err && ok ? took : 0)); } catch (e) { cb(0); }
    return;
  }
  const cur = store.jackpot || SLOT.SEED, took = Math.floor(cur * share); store.jackpot = Math.max(SLOT.SEED, cur - took); SLOT.pool = store.jackpot; cb(took);
}
const HL = { PAY: 0.9, MAXW: 8, CAP: 1000000 };
const hlState = () => (store.hl && store.hl.on ? store.hl : null);
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const hlPay = (c, side) => { const k = side === 'hi' ? 13 - c : c - 1; return k > 0 ? Math.floor(HL.PAY * 12 / k * 100) / 100 : 0; };
const hlDraw = () => 1 + Math.floor(Math.random() * 13);
const hlFirst = () => { let c; do c = hlDraw(); while (c === 1 || c === 13); return c; };
const cardHtml = (c, suit, id) => { const red = suit === '♥' || suit === '♦'; return `<div ${id ? `id="${id}"` : ''} style="width:74px;height:104px;background:#fbf7ee;border:3px solid #0b1220;box-shadow:0 4px 0 #0b122088;display:flex;flex-direction:column;justify-content:space-between;padding:4px 6px;color:${red ? '#c8283c' : '#1a1a2a'};font-weight:900;transition:transform .18s"><span style="font-size:18px;line-height:1">${RANKS[c]}</span><span style="font-size:30px;text-align:center;line-height:1">${suit}</span><span style="font-size:18px;line-height:1;text-align:right;transform:rotate(180deg)">${RANKS[c]}</span></div>`; };
const cardBack = id => `<div ${id ? `id="${id}"` : ''} style="width:74px;height:104px;background:repeating-linear-gradient(45deg,#7a2a5a 0 6px,#5a1c44 6px 12px);border:3px solid #0b1220;box-shadow:0 4px 0 #0b122088;transition:transform .18s;display:flex;align-items:center;justify-content:center;color:#ffd65c;font-size:24px">✦</div>`;
const SUITS = ['♠', '♥', '♦', '♣'], suitR = () => SUITS[Math.floor(Math.random() * 4)];
let casTab = 'slot';
function openCasino(tab) {
  if (!CH) return;
  if (tab) casTab = tab;
  if (hlState()) casTab = 'hl';
  jackpotListen();
  const bet = myBet(), gold = ECON.gold();
  const tabs = `<div class="row" style="gap:6px;margin-bottom:8px">${[['slot', '🎰 슬롯머신'], ['hl', '🃏 하이로우']].map(([k, n]) => `<button class="btn${casTab === k ? ' gold' : ''}" data-ctab="${k}" style="flex:1;min-height:40px">${n}</button>`).join('')}</div>`;
  const bets = `<div class="row" style="gap:4px;align-items:center"><span class="small" style="width:40px">판돈</span>${BETS.map(b => `<button class="btn${b === bet ? ' pri' : ''}" data-cbet="${b}" style="flex:1;min-height:36px;padding:0 4px;font-size:13px" ${hlState() ? 'disabled' : ''}>${b >= 10000 ? b / 10000 + '만' : b / 1000 + '천'}</button>`).join('')}</div>`;
  const head = `<div class="plate row" style="justify-content:space-between;padding:6px 10px;margin-bottom:8px"><span class="small">보유</span><b id="c-gold" style="color:#ffd65c">💰 ${fmtG(gold)}</b></div>`;
  let body;
  if (casTab === 'slot') {
    body = `<div class="card" style="gap:8px;border-color:#ff5ad0;background:linear-gradient(#2a1238,#120a18)">
<div style="text-align:center"><span class="small">서버 잭팟 (최대 판돈이면 전액)</span><div style="font-size:24px;font-weight:900;color:#ffd65c;text-shadow:0 0 10px #ffd65c88">💰 <span id="c-jp">${fmtG(SLOT.pool || SLOT.SEED)}</span></div></div>
<div class="row" style="gap:6px;justify-content:center">${[0, 1, 2].map(i => `<div id="c-r${i}" style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;background:#fbf7ee;border:3px solid #ffd65c;box-shadow:inset 0 0 10px #0004">${symHtml(SLOT.SYM[i], 52)}</div>`).join('')}</div>
<div id="c-msg" style="text-align:center;font-weight:900;min-height:22px"></div>
${bets}
<button class="btn gold" id="c-spin" style="min-height:54px;font-size:17px" ${gold < bet ? 'disabled' : ''}>${gold < bet ? '골드가 부족해요' : `🎰 돌리기 · ${fmtG(bet)}`}</button></div>
<div class="plate" style="padding:8px 10px;margin-top:8px;font-size:12px">${SLOT.SYM.map(s => `<div class="row" style="justify-content:space-between;gap:6px"><span class="row" style="gap:4px">${symHtml(s, 18)}${symHtml(s, 18)}${symHtml(s, 18)} ${s.n}</span><b style="color:#ffd65c">${s.k === 'L' ? '잭팟!' : '×' + s.pay}</b></div>`).join('')}
<div class="small" style="margin-top:4px">앞 두 칸만 같아도 ×${SLOT.SYM.map(s => s.pair).join('/')} (위 순서) · 판돈의 1%는 잭팟에 쌓여요</div></div>`;
  } else {
    const h = hlState();
    if (!h) body = `<div class="card" style="gap:8px;border-color:#ffd65c;background:linear-gradient(#123a24,#0a1a10)">
<b>🃏 딜러 비숍 "다음 카드가 높을지 낮을지만 맞히시면 됩니다."</b>
<div class="small">A~K 13장. 맞히면 배당만큼 불어나고, 틀리면 전부 잃어요. 같은 숫자는 무승부. 맞힐 때마다 챙길지 계속할지 골라요. 최대 ${HL.MAXW}연승 · 한 판 최대 ${fmtG(HL.CAP)}골드.</div>
<div class="row" style="justify-content:center;gap:10px;margin:6px 0">${cardBack()}${cardBack()}</div>
${bets}
<button class="btn gold" id="h-start" style="min-height:54px;font-size:17px" ${gold < bet ? 'disabled' : ''}>${gold < bet ? '골드가 부족해요' : `🃏 시작 · ${fmtG(bet)}`}</button></div>`;
    else body = `<div class="card" style="gap:8px;border-color:#ffd65c;background:linear-gradient(${h.streak >= 5 ? '#4a1414,#1a0808' : h.streak >= 3 ? '#3a2a14,#1a1008' : '#123a24,#0a1a10'})">
<div class="row" style="justify-content:space-between"><span>🔥 ${h.streak}연승</span><b style="color:#ffd65c;font-size:18px">💰 ${fmtG(h.pot)}</b></div>
<div class="row" style="justify-content:center;gap:10px;margin:4px 0">${cardHtml(h.card, h.suit, 'h-cur')}${cardBack('h-next')}</div>
<div id="h-msg" style="text-align:center;font-weight:900;min-height:22px">${h.msg || '다음 카드는?'}</div>
<div class="row" style="gap:6px">
<button class="btn pri" id="h-hi" style="flex:1;min-height:56px;font-size:16px">⬆ 하이 ×${hlPay(h.card, 'hi')}</button>
<button class="btn pri" id="h-lo" style="flex:1;min-height:56px;font-size:16px">⬇ 로우 ×${hlPay(h.card, 'lo')}</button></div>
${h.streak > 0 ? `<button class="btn gold" id="h-take" style="min-height:48px">💰 챙기기 · ${fmtG(h.pot)}</button>` : ''}</div>`;
  }
  openSheetG('🎰 카지노', head + tabs + body);
  document.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => { if (SLOT.busy || HLB.busy) return; casTab = b.dataset.ctab; try { sfx('ui'); } catch (e) {} openCasino(); });
  document.querySelectorAll('[data-cbet]').forEach(b => b.onclick = () => { if (SLOT.busy) return; store.funBet = +b.dataset.cbet; try { sfx('ui'); } catch (e) {} openCasino(); });
  const sp = document.querySelector('#c-spin'); if (sp) sp.onclick = slotSpin;
  const hs = document.querySelector('#h-start'); if (hs) hs.onclick = hlStart;
  const hh = document.querySelector('#h-hi'); if (hh) hh.onclick = () => hlGuess('hi');
  const hlb = document.querySelector('#h-lo'); if (hlb) hlb.onclick = () => hlGuess('lo');
  const ht = document.querySelector('#h-take'); if (ht) ht.onclick = hlTake;
}
function slotSpin() {
  const bet = myBet();
  if (SLOT.busy || ECON.gold() < bet) return;
  SLOT.busy = true;
  ECON.addGold(-bet); jackpotAdd(bet);
  const res = [slotPick(), slotPick(), slotPick()];
  const tri = res[0] === res[1] && res[1] === res[2], pair = !tri && res[0] === res[1];
  const win = tri ? (res[0].k === 'L' ? 0 : bet * res[0].pay) : pair ? bet * res[0].pair : 0;
  if (win) ECON.addGold(win);
  saveStore();
  const gEl = document.querySelector('#c-gold'); if (gEl) gEl.textContent = `💰 ${fmtG(ECON.gold())}`;
  const btn = document.querySelector('#c-spin'), msg = document.querySelector('#c-msg');
  btn.disabled = true; btn.textContent = '돌아가는 중…'; msg.textContent = '';
  const reels = [0, 1, 2].map(i => document.querySelector('#c-r' + i));
  const stopAt = [800, 1250, res[0] === res[1] ? 2500 : 1700], t0 = performance.now(), stopped = [false, false, false];
  const iv = setInterval(() => {
    if (!document.body.contains(reels[0])) { clearInterval(iv); SLOT.busy = false; if (tri && res[0].k === 'L') slotJackpot(bet); return; }
    const t = performance.now() - t0;
    for (let i = 0; i < 3; i++) {
      if (stopped[i]) continue;
      if (t >= stopAt[i]) { stopped[i] = true; reels[i].innerHTML = symHtml(res[i], 52); reels[i].style.borderColor = '#ffe9a8'; try { sfx('drop'); } catch (e) {} if (i === 1 && res[0] === res[1]) { reels[2].style.boxShadow = '0 0 18px #ff5ad0'; msg.textContent = '두 개 맞았다…!'; } }
      else { reels[i].innerHTML = symHtml(SLOT.SYM[Math.floor(Math.random() * 6)], 52); }
    }
    if (!stopped[2]) { try { sfx('pick'); } catch (e) {} return; }
    clearInterval(iv); SLOT.busy = false;
    reels[2].style.boxShadow = 'inset 0 0 10px #0004';
    if (tri && res[0].k === 'L') { msg.textContent = '🎉 잭팟!!!'; slotJackpot(bet); }
    else if (win) { msg.innerHTML = `<span style="color:#ffd65c">+${fmtG(win)} 골드! (×${win / bet})</span>`; try { sfx(win >= bet * 20 ? 'boss' : 'merge'); } catch (e) {} if (win >= bet * 20) flashScreen('#ffd65c'); }
    else msg.innerHTML = '<span style="color:#93a3b8">꽝…</span>';
    btn.disabled = ECON.gold() < bet; btn.textContent = ECON.gold() < bet ? '골드가 부족해요' : `🎰 돌리기 · ${fmtG(bet)}`;
  }, 70);
}
function slotJackpot(bet) {
  jackpotWin(bet, got => {
    if (got > 0) { ECON.addGold(got); saveStore(); sysSay(`🎰 ${CH.name}님 잭팟 당첨! ${fmtG(got)}골드 👏👏👏`); }
    try { sfx('boss'); } catch (e) {} flashScreen('#ffd65c'); shake(8, 0.3);
    const m = document.querySelector('#c-msg'); if (m) m.innerHTML = `<span style="color:#ffd65c">🎉 잭팟! +${fmtG(got)} 골드</span>`;
    const g = document.querySelector('#c-gold'); if (g) g.textContent = `💰 ${fmtG(ECON.gold())}`;
  });
}
const HLB = { busy: false };
function hlStart() {
  const bet = myBet(); if (hlState() || ECON.gold() < bet) return;
  ECON.addGold(-bet);
  store.hl = { on: 1, bet, pot: bet, streak: 0, card: hlFirst(), suit: suitR(), msg: '' };
  saveStore(); try { sfx('ui'); } catch (e) {}
  openCasino('hl');
}
function hlGuess(side) {
  const h = hlState(); if (!h || HLB.busy) return;
  HLB.busy = true;
  const nx = hlDraw(), ns = suitR(), pay = hlPay(h.card, side);
  const res = nx === h.card ? 'tie' : (side === 'hi' ? nx > h.card : nx < h.card) ? 'win' : 'lose';
  // settle now (the animation is only for show)
  let msg;
  if (res === 'tie') { msg = '무승부! 같은 숫자예요'; h.card = nx; h.suit = ns; }
  else if (res === 'lose') { msg = ''; store.hl = null; }
  else {
    h.pot = Math.min(HL.CAP, Math.floor(h.pot * pay)); h.streak++; h.card = nx; h.suit = ns;
    msg = `맞혔다! ×${pay}`;
    if (h.card === 1 || h.card === 13) { h.card = hlFirst(); h.suit = suitR(); msg += ' · A/K라 딜러가 새로 깔았어요'; }
  }
  if (res !== 'lose') h.msg = msg;
  const auto = res === 'win' && (h.streak >= HL.MAXW || h.pot >= HL.CAP);
  const pot = h.pot, streak = h.streak;
  if (auto) { ECON.addGold(pot); store.hl = null; }
  saveStore();
  const back = document.querySelector('#h-next'), hm = document.querySelector('#h-msg');
  ['#h-hi', '#h-lo', '#h-take'].forEach(s => { const e = document.querySelector(s); if (e) e.disabled = true; });
  if (!back) { HLB.busy = false; return; }
  if (hm) hm.textContent = '…';
  let wob = 0;
  const wv = setInterval(() => { if (!document.body.contains(back)) { clearInterval(wv); return; } back.style.transform = `rotate(${wob++ % 2 ? 3 : -3}deg)`; }, 90);
  setTimeout(() => {
    clearInterval(wv);
    if (!document.body.contains(back)) { HLB.busy = false; return; }
    back.style.transform = 'scaleX(0)';
    setTimeout(() => {
      back.outerHTML = cardHtml(nx, ns, 'h-next');
      try { sfx(res === 'lose' ? 'hurt' : res === 'tie' ? 'pick' : 'drop3'); } catch (e) {}
      setTimeout(() => {
        HLB.busy = false;
        if (res === 'lose') {
          if (hm) hm.innerHTML = `<span style="color:#ff6a6a">틀렸어요… ${fmtG(pot)}골드가 딜러에게 쓸려가요</span>`;
          setTimeout(() => { if (document.querySelector('#h-msg')) openCasino('hl'); }, 1300);
          return;
        }
        if (auto) {
          if (hm) hm.innerHTML = `<span style="color:#ffd65c">🏆 ${streak}연승! +${fmtG(pot)}골드 자동으로 챙겼어요</span>`;
          try { sfx('boss'); } catch (e) {} flashScreen('#ffd65c');
          if (streak >= HL.MAXW) sysSay(`🃏 ${CH.name}님 하이로우 ${streak}연승! ${fmtG(pot)}골드 👏👏👏`);
          setTimeout(() => { if (document.querySelector('#h-msg')) openCasino('hl'); }, 1600);
          return;
        }
        openCasino('hl');
      }, 650);
    }, 180);
  }, 700);
}
function hlTake() {
  const h = hlState(); if (!h || HLB.busy || !h.streak) return;
  ECON.addGold(h.pot); store.hl = null; saveStore();
  try { sfx('merge'); } catch (e) {} flashScreen('#ffd65c');
  log(`🃏 하이로우 ${h.streak}연승 · ${fmtG(h.pot)}골드를 챙겼어요`, 'gold');
  openCasino('hl');
}

/* ====================================================================================
🐌 슬라임 경기장: 10분마다 한 경기, 서버 시각으로 정해져서 모두 같은 경기를 본다
  0:00 출전표·베팅 → 4:00 "5분 후" 공지 → 8:00 "1분 후" 공지 → 9:00 경주 30초 → 9:30 결과
==================================================================================== */
const RC = { CYC: 600, BET_END: 540, RUN: 30, BASE: 1 / 260, MC: 3000, cache: {}, ref: null, refId: -1, cheers: {}, said: {} };
const RACERS = [
  { n: '말랑이', pal: ['#dcffc8', '#78d25a', '#46963c'], intro: '느긋하지만 꾸준한 노장', s: [1.00, 0, 0, 0.3, 1] },
  { n: '불꽃방울', pal: ['#ffdcb4', '#f06e3c', '#be3c28'], intro: '출발은 제일 빠른데 뒷심이 약해', s: [0.99, 1, -0.8, 0.5, 1] },
  { n: '출렁이', pal: ['#e6f5ff', '#6ebef0', '#3c82c8'], intro: '기분 좋은 날엔 아무도 못 말려', s: [0.985, 0, 0, 0.6, 1.8] },
  { n: '보라젤리', pal: ['#f0d8ff', '#9a5ce0', '#5e2c9c'], intro: '변덕쟁이. 꼴찌 아니면 1등', s: [0.98, 0, 0, 1.2, 1] },
  { n: '방울왕자', pal: ['#fff3c0', '#ffd65c', '#c8a040'], intro: '왕관이 무거워 출발은 느리지만 막판이 무섭다', s: [1.0, -0.8, 1, 0.4, 1] },
  { n: '젤리곰', pal: ['#f0d8c0', '#b0784a', '#7a4a2a'], intro: '힘이 장사, 웬만해선 안 밀린다', s: [1.005, 0.2, 0.2, 0.25, 1] },
  { n: '민트초코', pal: ['#e0fff4', '#5ee0c8', '#3a8a7a'], intro: '호불호 갈리는 신예. 기록이 들쭉날쭉', s: [0.995, 0.3, 0.3, 0.9, 1] },
  { n: '솜사탕', pal: ['#ffe6f4', '#ff9ad0', '#c85a96'], intro: '관중석 인기 1위. 실력은 글쎄?', s: [0.975, 0.2, 0, 0.7, 1] },
  { n: '먹구름', pal: ['#d8dce6', '#8a94a8', '#4a5468'], intro: '조용히 따라가다 막판에 치고 나온다', s: [0.99, -0.3, 0.6, 0.5, 1] },
  { n: '번개똥', pal: ['#fffbd0', '#ffe04a', '#c8a020'], intro: '짧고 굵게! 초반 스퍼트의 제왕', s: [0.985, 1.4, -1, 0.6, 1] },
];
RACERS.forEach((r, i) => { MOBPAL['rs' + i] = { L: r.pal[0], H: r.pal[1], D: r.pal[2], E: '#1c241e', M: shade(r.pal[2], 0.6) }; MOB_SHAPE['rs' + i] = 'slime'; });
const CONDS = [
  { k: '최상', e: '😆', m: 1.035, w: 10, c: ['몸이 날아갈 것 같대요!', '아침에 젤리를 두 그릇 먹었대요', '오늘은 눈빛부터 달라요'] },
  { k: '좋음', e: '🙂', m: 1.015, w: 25, c: ['푹 자고 왔대요', '트랙이 마음에 든대요', '응원 소리에 신났어요'] },
  { k: '보통', e: '😐', m: 1, w: 35, c: ['평소랑 똑같대요', '별생각 없어 보여요', '그럭저럭이래요'] },
  { k: '나쁨', e: '😣', m: 0.985, w: 20, c: ['어젯밤 늦게까지 놀았대요', '살짝 말랑함이 부족해요', '배가 좀 아프대요'] },
  { k: '최악', e: '🤢', m: 0.965, w: 10, c: ['감기 기운이 있대요', '출발 직전까지 졸고 있어요', '오늘은 하기 싫대요'] },
];
const raceClock = () => { const t = nowS() / 1000; return { id: Math.floor(t / RC.CYC), ph: t % RC.CYC }; };
function raceLineup(id) {
  const R = rng('race' + id + 'lineup'), idx = RACERS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, 5).map(k => { let r = R() * 100, c = 0; while (r >= CONDS[c].w) { r -= CONDS[c].w; c++; } return { k, c, cm: Math.floor(R() * 3) }; });
}
/* arithmetic only (no Math.sin etc.) so every browser gets the same race */
function raceRun(L, R, rec) {
  const n = L.length, pos = new Array(n).fill(0), no = new Array(n).fill(0), fin = new Array(n).fill(-1), tr = rec ? L.map(() => []) : null;
  for (let s = 0; s < 420; s++) {
    let done = 0;
    for (let i = 0; i < n; i++) {
      const d = RACERS[L[i].k].s, u = pos[i] < 1 ? pos[i] : 1;
      const f = 1 + 0.06 * d[1] * (0.5 - u) + 0.06 * d[2] * (u - 0.5);
      no[i] = no[i] * 0.95 + (R() - 0.5) * 0.16 * (0.5 + d[3]);
      const cm = 1 + (CONDS[L[i].c].m - 1) * d[4];
      let v = RC.BASE * d[0] * cm * (f + no[i]); if (v < RC.BASE * 0.3) v = RC.BASE * 0.3;
      const p0 = pos[i]; pos[i] += v;
      if (fin[i] < 0 && pos[i] >= 1) fin[i] = s + (1 - p0) / v;
      if (fin[i] >= 0) done++;
      if (tr) tr[i].push(pos[i]);
    }
    if (done === n) break;
  }
  let w = 0; for (let i = 1; i < n; i++) if (fin[i] < fin[w]) w = i;
  return { w, fin, tr };
}
function raceInfo(id) {
  if (RC.cache[id]) return RC.cache[id];
  const L = raceLineup(id), R = rng('race' + id + 'mc'), cnt = new Array(5).fill(0);
  for (let k = 0; k < RC.MC; k++) cnt[raceRun(L, R).w]++;
  const odds = cnt.map(c => Math.max(1.1, Math.floor(0.9 / Math.max(c, 1) * RC.MC * 10) / 10));
  const run = raceRun(L, rng('race' + id + 'run'), true);
  const order = [0, 1, 2, 3, 4].sort((a, b) => run.fin[a] - run.fin[b]);
  const info = { id, L, odds, run, order, end: Math.max(...run.fin) + 4 };
  const ks = Object.keys(RC.cache); if (ks.length > 6) delete RC.cache[ks[0]];
  return (RC.cache[id] = info);
}
const racerName = (info, i) => `${i + 1}번 ${RACERS[info.L[i].k].n}`;
function raceBubble() {
  const { ph } = raceClock();
  if (ph < RC.BET_END) { const s = Math.ceil(RC.BET_END - ph); return `다음 경기까지 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}!`; }
  return ph < RC.BET_END + RC.RUN ? '달려라 달려~!' : '결과 발표!';
}
/* cheer counts (who bet on whom) for the current race, shared through the server */
function raceWatch(id) {
  if (!MP.on || !MP.db || RC.refId === id) return;
  try { if (RC.ref) RC.ref.off(); } catch (e) {}
  RC.refId = id; RC.cheers = {};
  try { RC.ref = MP.db.ref('race/' + id); RC.ref.on('value', s => { RC.cheers = s.val() || {}; raceSheetTick(true); }, () => {}); } catch (e) { RC.ref = null; }
}
const cheerCount = i => Object.values(RC.cheers || {}).filter(v => v && v.s === i).length;
function raceSettle() {
  const b = store.raceBet; if (!b) return;
  const { id, ph } = raceClock();
  if (b.id > id || (b.id === id && ph < RC.BET_END + RC.RUN)) return;
  const info = raceInfo(b.id), won = info.run.w === b.s;
  store.raceBet = null;
  if (won) {
    const got = Math.floor(b.a * b.o); ECON.addGold(got);
    const fresh = b.id === id && ph < RC.CYC;
    log(`🐌 ${racerName(info, b.s)} 1등 적중! 당첨금 ${fmtG(got)}골드`, 'gold');
    if (fresh) sysSay(`🎉 ${CH.name}님 ${racerName(info, b.s)} 1등 적중! 당첨금 ${fmtG(got)}골드 축하합니다 👏👏👏`);
    else notice(`🐌 지난 경기 ${racerName(info, b.s)} 1등 적중! +${fmtG(got)}골드`);
    try { sfx('level'); } catch (e) {}
  } else log(`🐌 아쉬워요… ${racerName(info, b.s)}는 ${info.order.indexOf(b.s) + 1}등 (우승 ${racerName(info, info.run.w)})`, 'cyan');
  saveStore();
}
function raceTick() {
  if (!CH || !running) return;
  const { id, ph } = raceClock(), said = RC.said[id] || (RC.said[id] = {});
  const once = (k, at, fn) => { if (ph >= at && !said[k]) { said[k] = 1; if (ph < at + 20) fn(); } };
  once('a', 240, () => notice('📢 5분 후 슬라임 경기가 시작됩니다!'));
  once('b', 480, () => notice('📢 1분 후 슬라임 경기 시작! 베팅을 서두르세요 🐌'));
  once('c', RC.BET_END, () => notice('🏁 슬라임 경기 시작! 광장 남쪽 경기장에서 지켜보세요'));
  once('d', RC.BET_END + RC.RUN, () => {
    const info = raceInfo(id), w = info.run.w;
    notice(`🏁 우승: ${racerName(info, w)} (×${info.odds[w]})`);
    if (MP.on && MP.db) { try { MP.db.ref('race/' + id).once('value', s => { const v = s.val() || {}; if (Object.keys(v).length && !Object.values(v).some(x => x && x.s === w)) notice('😢 이번 경기는 적중자가 없어요'); }); } catch (e) {} }
  });
  raceSettle();
  if (W && W.isPlaza && P && P.y > FUN.top - 200) raceWatch(id);
  for (const k in RC.said) if (+k < id - 2) delete RC.said[k];
}
/* in-world: the five slimes on the oval (start line at the bottom) */
function raceDraw(T) {
  if (camY + VH < 1500) return;
  const { id, ph } = raceClock(), info = raceInfo(id), run = info.run;
  const cx = 300, cy = 1680, t = ph - RC.BET_END;
  for (let i = 0; i < 5; i++) {
    let f = 0;
    if (t >= 0) { const st = Math.min(t, RC.RUN) / RC.RUN * info.end, a = Math.floor(st), tr = run.tr[i]; const p0 = tr[Math.min(a, tr.length - 1)] || 0, p1 = tr[Math.min(a + 1, tr.length - 1)] || p0; f = Math.min(1.02, p0 + (p1 - p0) * (st - a)); }
    const rx = 168 + i * 13, ry = 74 + i * 9, ang = Math.PI / 2 + f * Math.PI * 2;
    const x = cx + Math.cos(ang) * rx, y = cy + Math.sin(ang) * ry, hop = t >= 0 && t < RC.RUN && f < 1 ? Math.abs(Math.sin(T * 11 + i * 1.3)) * 6 : 0;
    const sp = mobSprite('rs' + info.L[i].k);
    drawShadow(x, y, 9);
    drawSprite(sp, x, y - hop, 2, t >= 0 && Math.sin(ang) > 0, false);
    outlineText(String(i + 1), x, y - sp.h * 2 - 4 - hop, 'bold 11px system-ui, sans-serif', '#ffffff');
  }
  if (t >= RC.RUN) {
    const w = run.w, txt = `🏆 ${racerName(info, w)} 우승!`;
    drawSign(cx, cy - 4, txt, '#ffd65c', '#2a1a04');
  } else if (t < 0) {
    const s = Math.ceil(-t); drawSign(cx, cy - 4, `다음 경기 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, '#ffffff', '#5a2a1a');
  } else drawSign(cx, cy - 4, `🏁 경주 중!  ${Math.ceil(RC.RUN - t)}초`, '#ffe680', '#a02a34');
}
function openRace() {
  if (!CH) return;
  raceSettle();
  const { id, ph } = raceClock(), info = raceInfo(id), bet = myBet(), b = store.raceBet && store.raceBet.id === id ? store.raceBet : null;
  raceWatch(id);
  const open = ph < RC.BET_END;
  const prev = raceInfo(id - 1), pw = prev.run.w;
  const rows = info.L.map((r, i) => { const R = RACERS[r.k], C = CONDS[r.c], mine = b && b.s === i;
    return `<div class="card" style="gap:4px;padding:8px 10px;border-color:${mine ? 'var(--ice)' : R.pal[1] + '99'};background:${mine ? '#13263a' : ''}">
<div class="row" style="gap:8px"><img src="${sprURL('rs' + r.k)}" alt="" style="width:34px;height:34px;object-fit:contain;image-rendering:pixelated"><div style="flex:1;min-width:0"><b style="font-size:15px;color:${R.pal[1]}">${i + 1}번 ${R.n}</b> <span style="font-size:13px">${C.e} ${C.k}</span><div class="small">${R.intro}</div></div>
<div style="text-align:right"><b style="font-size:17px;color:#ffd65c">×${info.odds[i]}</b><div class="small" data-cheer="${i}">응원 ${cheerCount(i)}명</div></div></div>
<div class="row" style="gap:6px"><span class="small" style="flex:1">💬 ${C.c[r.cm]}</span>${open && !b ? `<button class="btn pri" data-rbet="${i}" style="min-height:36px;padding:0 12px" ${ECON.gold() < bet ? 'disabled' : ''}>${fmtG(bet)} 걸기</button>` : mine ? '<b style="color:var(--ice)">내가 건 슬라임</b>' : ''}</div></div>`; }).join('');
  openSheetG('🐌 슬라임 경기장', `<div class="plate row" style="justify-content:space-between;padding:8px 10px"><b id="r-clock" style="color:#ffd65c">…</b><span class="small">보유 💰 ${fmtG(ECON.gold())}</span></div>
<div class="small" style="margin:6px 2px">🎤 진행자 폴짝 "10분마다 한 경기! 1등을 맞히면 배당만큼 받아요. 한 경기에 한 마리만 걸 수 있어요."</div>
${b ? `<div class="plate" style="padding:8px 10px;margin-bottom:6px;border-color:var(--ice)">🎫 ${racerName(info, b.s)}에 ${fmtG(b.a)}골드 (×${b.o}) · 맞히면 <b style="color:#ffd65c">${fmtG(Math.floor(b.a * b.o))}골드</b></div>` : open ? `<div class="row" style="gap:4px;align-items:center;margin-bottom:6px"><span class="small" style="width:40px">판돈</span>${BETS.map(x => `<button class="btn${x === bet ? ' pri' : ''}" data-rb="${x}" style="flex:1;min-height:34px;padding:0 4px;font-size:13px">${x >= 10000 ? x / 10000 + '만' : x / 1000 + '천'}</button>`).join('')}</div>` : ''}
<div style="display:flex;flex-direction:column;gap:6px">${rows}</div>
<div class="small" style="margin-top:8px">지난 경기 우승: <b style="color:${RACERS[prev.L[pw].k].pal[1]}">${racerName(prev, pw)}</b> (×${prev.odds[pw]})</div>`);
  document.querySelectorAll('[data-rb]').forEach(x => x.onclick = () => { store.funBet = +x.dataset.rb; try { sfx('ui'); } catch (e) {} openRace(); });
  document.querySelectorAll('[data-rbet]').forEach(x => x.onclick = () => {
    const i = +x.dataset.rbet, c = raceClock();
    if (c.id !== id || c.ph >= RC.BET_END || store.raceBet || ECON.gold() < bet) { openRace(); return; }
    ECON.addGold(-bet); store.raceBet = { id, s: i, a: bet, o: info.odds[i] }; saveStore();
    if (MP.on && MP.db && MP.pid) { try { MP.db.ref('race/' + id + '/' + MP.pid).set({ s: i, a: bet, n: CH.name }).catch(() => {}); } catch (e) {} }
    try { sfx('drop3'); } catch (e) {}
    log(`🎫 ${racerName(info, i)}에 ${fmtG(bet)}골드를 걸었어요 (×${info.odds[i]})`, 'cyan');
    openRace();
  });
  RC.sheetId = id; RC.sheetOpen = ph < RC.BET_END;
  raceSheetTick(true);
}
function raceSheetTick(force) {
  const el = document.querySelector('#r-clock'); if (!el || !sheetOn() || document.querySelector('#sh-title').textContent !== '🐌 슬라임 경기장') return;
  const { id, ph } = raceClock();
  if (id !== RC.sheetId || (RC.sheetOpen && ph >= RC.BET_END)) { openRace(); return; }
  const s = Math.ceil(RC.BET_END - ph), mm = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  el.textContent = ph < RC.BET_END ? `⏱ 베팅 마감까지 ${mm(s)}` : ph < RC.BET_END + RC.RUN ? `🏁 경주 중! ${Math.ceil(RC.BET_END + RC.RUN - ph)}초` : `🏆 우승 ${racerName(raceInfo(id), raceInfo(id).run.w)} · 다음 경기 ${mm(Math.ceil(RC.CYC - ph))}`;
  if (force) document.querySelectorAll('[data-cheer]').forEach(e => { e.textContent = `응원 ${cheerCount(+e.dataset.cheer)}명`; });
}
setInterval(() => { try { raceSheetTick(false); } catch (e) {} }, 1000);

/* ---------- world map shortcut + frame hooks ---------- */
{
  const go = (x, y) => { closeSheetG(); enterArea('plaza', [x, y]); };
  const inject3 = () => {
    if (shTitle.textContent !== '월드맵' || shBody.querySelector('#fun-zone')) return;
    const list = shBody.querySelector('.zone') && shBody.querySelector('.zone').parentElement; if (!list) return;
    list.insertAdjacentHTML('afterbegin', `<div class="zone" id="fun-zone" style="border-color:#ff5ad088;background:linear-gradient(#2a1238,#111824)"><b style="color:#ff9ae6">🎪 유흥가 <span class="small">· 광장 남쪽 · 금은방 · 카지노 · 슬라임 경기장</span></b>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${[['jewel', '💍 금은방'], ['casino', '🎰 카지노'], ['race', '🐌 경기장']].map(([k, n]) => `<button class="area" data-fgo="${k}" style="min-height:48px"><b style="font-size:13px">${n}</b></button>`).join('')}</div></div>`);
    shBody.querySelectorAll('[data-fgo]').forEach(b => b.onclick = () => { try { sfx('ui'); } catch (e) {} const d = FUN.door[b.dataset.fgo]; go(d[0], d[1] + 50); });
  };
  new MutationObserver(inject3).observe(shBody, { childList: true });
  const baseUpd = update;
  update = dt => { baseUpd(dt); try { funDoors(); raceTick(); } catch (e) {} };
}
/* ====================================================================================
12/12 검성 색 · 갈래 바꾸기 50만 골드 · 가방 추가 (50만 골드, 최대 3개, 탭)
==================================================================================== */
BRANCH.blade.col = '#ff9ecb';   /* 검성: 거의 흰색이던 이름표·오라를 벚꽃 핑크로 */
const CHANGE_PRICE2 = 500000;
{
  const baseDCC = doClassChange;
  doClassChange = (k, paid) => {
    if (paid) { if (ECON.gold() < CHANGE_PRICE2) { toast('골드가 부족해요'); return; } ECON.addGold(-(CHANGE_PRICE2 - CHANGE_PRICE)); }
    return baseDCC(k, paid);
  };
  const fixPrice = () => {
    const t = shTitle.textContent;
    if (t !== '🎓 전직 교관' && t !== '🔄 갈래 바꾸기') return;
    const from = ECON.fmt(CHANGE_PRICE), to = ECON.fmt(CHANGE_PRICE2);
    const walk = document.createTreeWalker(shBody, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) if (n.nodeValue.includes(from)) n.nodeValue = n.nodeValue.split(from).join(to);
    const ch = document.querySelector('#tr-change');
    if (ch) ch.onclick = () => { if (ECON.gold() < CHANGE_PRICE2) { toast('골드가 부족해요'); return; } openBranchPick(true); };
  };
  new MutationObserver(fixPrice).observe(shBody, { childList: true });
}
const BAG = { PER: INV_MAX, MAX: 3, PRICE: 500000, tab: 0, selIdx: 0, quiet: false };
const bagVisible = () => [...document.querySelectorAll('#bag [data-u]')].filter(c => c.style.display !== 'none');
{
  const st = document.createElement('style');
  st.textContent = '#bag .cell.pick,#accbag .cell.pick{outline:3px solid #7ee0ff;outline-offset:1px;box-shadow:0 0 14px #7ee0ffcc!important;position:relative;z-index:1}';
  document.head.appendChild(st);
  const baseSfx = sfx; sfx = (...a) => { if (BAG.quiet && a[0] === 'ui') return; return baseSfx(...a); };
}
const bagsOf = c => Math.max(1, Math.min(BAG.MAX, (c && c.bags) | 0 || 1));
const invCap = () => BAG.PER * bagsOf(CH);
/* which bag each weapon sits in: favourites fill the last bag first, the rest fill from bag 1 */
function bagLayout() {
  const n = bagsOf(CH), out = Array.from({ length: n }, () => []), fav = [], rest = [];
  CH.inv.forEach(it => (it.fav ? fav : rest).push(it));
  const room = out.map(() => BAG.PER);
  fav.forEach(it => { let b = n - 1; while (b > 0 && room[b] <= 0) b--; out[b].push(it.u); room[b]--; });
  rest.forEach(it => { let b = 0; while (b < n - 1 && room[b] <= 0) b++; out[b].push(it.u); room[b]--; });
  return out;
}
{
  takeDrop = (base => i => {
    const d = W.drops[i];
    if (d && !d.acc && CH.inv.length >= invCap()) { if (!d.warned) { d.warned = 1; toast('가방이 모두 가득 찼어요'); } return false; }
    if (d && !d.acc && CH.inv.length >= INV_MAX) {   /* base refuses past 40: do its job here */
      CH.inv.push(d.it); codexMark(CH, d.it); W.drops.splice(i, 1);
      const own = d.it.type === JOBS[CH.job].weapon;
      log(`획득 · ${itemName(d.it)} (${d.it.i}차, 옵션 ${d.n})${own ? '' : ' · 다른 직업 무기'}`, d.n >= 4 ? 'gold' : d.n >= 3 ? 'cyan' : '');
      sfx('pick'); bumpBag(); return true;
    }
    return base(i);
  })(takeDrop);
  bagFull = d => d.acc ? accsOf(CH).length >= ACC_MAX : CH.inv.length >= invCap();
}
function bagTabs() {
  const grid = document.querySelector('#bag'); if (!grid || shTitle.textContent !== '가방') return;
  const n = bagsOf(CH), lay = bagLayout();
  if (BAG.tab >= n) BAG.tab = 0;
  const pick = document.querySelector('#bag .pick');
  if (!grid.dataset.tabbed) {
    grid.dataset.tabbed = 1;
    grid.addEventListener('click', e => { const c = e.target.closest('[data-u]'); if (c) BAG.selIdx = bagVisible().indexOf(c); }, true);
    const bar = document.createElement('div');
    bar.id = 'bag-tabs'; bar.className = 'row'; bar.style.cssText = 'gap:6px;margin:0 0 8px';
    grid.before(bar);
    const cnt = grid.previousElementSibling && grid.previousElementSibling.previousElementSibling;
    if (cnt) cnt.id = 'bag-cnt';
  }
  const mine = new Set(lay[BAG.tab]);
  grid.querySelectorAll('[data-u]').forEach(c => { c.style.display = mine.has(+c.dataset.u) ? '' : 'none'; });
  grid.querySelectorAll('.cell:not([data-u])').forEach(c => c.remove());
  grid.insertAdjacentHTML('beforeend', '<div class="cell" style="opacity:.35"></div>'.repeat(Math.max(0, BAG.PER - lay[BAG.tab].length)));
  /* the picked weapon went to another bag (sold, moved by ♥): stay on this bag and pick its next weapon */
  if (pick && !mine.has(+pick.dataset.u)) {
    const vis = bagVisible(), eq = grid.querySelector(`[data-u="${CH.equip}"]`);
    const next = vis.length ? vis[Math.min(BAG.selIdx | 0, vis.length - 1)] : eq;
    if (next && next !== pick) { BAG.quiet = true; try { next.click(); } finally { BAG.quiet = false; } }
  } else if (pick) BAG.selIdx = bagVisible().indexOf(pick);
  const bar = document.querySelector('#bag-tabs');
  bar.innerHTML = lay.map((l, i) => `<button class="btn${i === BAG.tab ? ' gold' : ''}" data-btab="${i}" style="flex:1;min-height:36px;padding:0 4px;font-size:13px">🎒 가방 ${i + 1}${i === n - 1 && n > 1 ? ' ♥' : ''} <span style="font-size:11px">${l.length}/${BAG.PER}</span></button>`).join('')
    + (n < BAG.MAX ? `<button class="btn" data-bbuy style="width:64px;min-height:36px;padding:0;font-size:12px;color:#93a3b8">➕ 가방</button>` : '');
  bar.querySelectorAll('[data-btab]').forEach(b => b.onclick = () => { BAG.tab = +b.dataset.btab; try { sfx('ui'); } catch (e) {} bagTabs(); });
  const bb = bar.querySelector('[data-bbuy]'); if (bb) bb.onclick = () => toast(`광장 상점에서 가방을 더 살 수 있어요 (💰 ${ECON.fmt(BAG.PRICE)})`);
  const cnt = document.querySelector('#bag-cnt');
  if (cnt) { const b = cnt.querySelector('b'); if (b) b.textContent = `${CH.inv.length} / ${invCap()}`; const s = cnt.querySelector('.small'); if (s) s.textContent = n > 1 ? '♥ 찜한 무기는 마지막 가방에 모여요' : '칸을 누르면 위에 바로 보여요'; }
}
new MutationObserver(bagTabs).observe(shBody, { childList: true });
/* shop card */
function bagCardHtml() {
  const n = bagsOf(CH), full = n >= BAG.MAX, poor = ECON.gold() < BAG.PRICE;
  return `<div class="card" id="bagbuy-card" style="gap:8px;border-color:#c8a070">
<div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#2a1e10;font-size:26px">🎒</div>
<div style="flex:1"><b style="font-size:16px">가방 추가</b><div class="small">무기 가방이 하나 늘어요 (가방마다 ${BAG.PER}칸 · 최대 ${BAG.MAX}개). 찜한 무기는 마지막 가방에 모여요.</div><div style="font-size:13px">지금 <b>${n} / ${BAG.MAX}</b>개 · 가격 <b style="color:#ffd65c">💰 ${ECON.fmt(BAG.PRICE)}</b>${!full && poor ? ' <span style="color:#ff9a9a">· 골드 부족</span>' : ''}</div></div></div>
<button class="btn pri" id="b-bagbuy" style="min-height:44px" ${full || poor ? 'disabled' : ''}>${full ? '가방을 모두 샀어요' : `🎒 가방 ${n + 1} 사기`}</button></div>`;
}
function bindBagBuy() {
  const b = document.querySelector('#b-bagbuy'); if (!b) return;
  b.onclick = () => {
    const n = bagsOf(CH); if (n >= BAG.MAX || ECON.gold() < BAG.PRICE) return;
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = `한 번 더 누르면 💰 ${ECON.fmt(BAG.PRICE)}으로 사요`; return; }
    ECON.addGold(-BAG.PRICE); CH.bags = n + 1; saveStore();
    try { sfx('level'); } catch (e) {}
    toast(`🎒 가방 ${n + 1}이 생겼어요! 이제 무기 ${invCap()}칸`); log(`🎒 가방 추가 · 무기 ${invCap()}칸`, 'gold');
    const card = document.querySelector('#bagbuy-card'); if (card) { card.outerHTML = bagCardHtml(); bindBagBuy(); }
    const g = shBody.querySelector('.plate b'); if (g) g.textContent = `💰 ${ECON.fmt(ECON.gold())}`;
  };
}
new MutationObserver(() => {
  if (shTitle.textContent !== '💰 상점' || !CH || shBody.querySelector('#bagbuy-card')) return;
  const anchor = shBody.querySelector('#reset-card') || (shBody.querySelector('#b-rename') && shBody.querySelector('#b-rename').closest('.card'));
  if (anchor) { anchor.insertAdjacentHTML('afterend', bagCardHtml()); bindBagBuy(); }
}).observe(shBody, { childList: true });
/* ====================================================================================
12/14 매크로 감지: 같은 픽셀을 반복해서 누르면 광장으로 보내고 서버 공지
  터치 = 같은 픽셀(±1px) 연속 10번 · 마우스 = 커서가 떠났다가 같은 픽셀로 돌아와 누르기 연속 10번 (제자리 연타는 제외)
==================================================================================== */
const MACRO = { N: 10, x: -99, y: -99, n: 0, away: false, last: 0 };
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && Math.hypot(e.clientX - MACRO.x, e.clientY - MACRO.y) > 3) MACRO.away = true;
}, { capture: true, passive: true });
document.addEventListener('pointerdown', e => {
  if (!CH || !running) return;
  const same = Math.abs(e.clientX - MACRO.x) <= 1 && Math.abs(e.clientY - MACRO.y) <= 1;
  if (e.pointerType === 'mouse') { if (same) { if (MACRO.away) MACRO.n++; } else MACRO.n = 1; }
  else MACRO.n = same ? MACRO.n + 1 : 1;
  MACRO.x = e.clientX; MACRO.y = e.clientY; MACRO.away = false;
  if (MACRO.n >= MACRO.N) { MACRO.n = 0; macroCaught(); }
}, { capture: true, passive: true });
function macroCaught() {
  const now = Date.now(); if (now - MACRO.last < 5000) return; MACRO.last = now;
  try { closeSheetG(); } catch (e) {}
  try { enterArea('plaza', [300, 560]); } catch (e) {}
  try { setAuto(false); } catch (e) {}
  sysSay(`📢 ${CH.name}님이 매크로 사용으로 광장으로 이동합니다`);
  if (MP.on && MP.db) {
    const who = ACCT.key ? 'a' + ACCT.key.slice(0, 16) : 'p' + (MP.pid || 'solo');
    try { MP.db.ref('macro/' + who).push({ n: CH.name, lv: CH.lv | 0, t: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); } catch (e) {}
  }
}
