'use strict';
/* Screens, HUD and panels */
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let selSlot = 0;
/* weapon enhancement: +1..+10, adds % to the weapon's base attack */
const WE = {
  PRICE: 2000, MAX_STONES: 100, MAX: 10,
  STEP: [3, 3, 3, 3, 3, 4, 4, 4, 6, 7],
  RATES: [90, 80, 70, 60, 50, 35, 25, 15, 8, 4],
  pct(n) { let t = 0; for (let i = 0; i < n; i++) t += this.STEP[i]; return t; },
  stones() { return store.wstones | 0; },
  canBuy() { return Math.max(0, Math.min(this.MAX_STONES - this.stones(), Math.floor(ECON.gold() / this.PRICE))); },
  buy(n) { n = Math.min(n, this.canBuy()); if (n <= 0) return 0; store.wstones = this.stones() + n; ECON.addGold(-n * this.PRICE); saveStore(); return n; },
  tryUp(it) {
    const n = it.e | 0; if (n >= this.MAX) return 'max'; if (this.stones() <= 0) return 'none';
    store.wstones = this.stones() - 1;
    const ok = Math.random() * 100 < this.RATES[n];
    if (ok) it.e = n + 1;
    refreshStats(); saveStore(); return ok ? 'ok' : 'fail';
  },
};
{
  const baseAtk = itemAtk, baseName = itemName, basePrice = ECON.price.bind(ECON);
  itemAtk = it => { const r = baseAtk(it), n = it && it.e | 0; if (!n) return r; const f = 1 + WE.pct(n) / 100; return [Math.round(r[0] * f), Math.round(r[1] * f)]; };
  itemName = it => (it && it.e ? '+' + it.e + ' ' : '') + baseName(it);
  ECON.price = it => Math.round(basePrice(it) * (1 + 0.1 * (it.e | 0)));
}
const wStoneIcon = () => pixelIcon(STONE_ICON_MAP.replace(/b/g, 'r').replace(/p/g, 'o'));
MP.init();
drawEmblem($('#t-em')); drawWordmark($('#t-wm'));
{ const tb = $('#title-bg'), src = getAreaMap('f1'); tb.width = 130; tb.height = 282; const x = tb.getContext('2d'); x.drawImage(src, 35, 40, 130, 282, 0, 0, 130, 282); }

function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function spriteCanvas(cv, sp, rows) {
  cv.width = sp.w; cv.height = rows || sp.h;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(sp.c, 0, 0);
}
{
  const st = document.createElement('style');
  st.textContent = `.skb .cd,.pot .cd{position:absolute;inset:-2px;border-radius:50%;pointer-events:none;-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))}
  .skb.cool .t,.pot.cool .t{opacity:.45}
  .pot{position:absolute;width:48px;height:48px;border-radius:50%;border:2px solid var(--iron2);padding:0;touch-action:none;font-weight:900;color:#fff}
  .pot .t{position:relative;font-size:18px;line-height:1}
  .pot .n{position:absolute;right:-6px;bottom:-6px;min-width:22px;height:18px;padding:0 3px;font-size:10px;line-height:14px;background:#0b1220;border:2px solid var(--iron2);border-radius:9px}
  .pot.empty{filter:grayscale(1);opacity:.55}
.skb .ic{position:absolute;left:50%;top:50%;width:32px;height:32px;transform:translate(-50%,-50%);image-rendering:pixelated;pointer-events:none}
.skb.lock .ic{filter:grayscale(1) brightness(.6)}
.skb.cool .ic{opacity:.55}
.skb .t{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);font-size:11px;text-shadow:0 0 3px #000,0 0 2px #000;pointer-events:none}
.skb .en{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);font-size:9px;font-weight:900;line-height:11px;padding:0 3px;border-radius:5px;background:rgba(11,18,32,.85);color:#ffd65c;pointer-events:none}`;
  document.head.appendChild(st);
  const g = document.querySelector('#s-game');
  g.insertAdjacentHTML('beforeend', `<button class="pot" data-pot="r" aria-label="빨강 물약" style="right:14px;bottom:calc(252px + env(safe-area-inset-bottom));background:radial-gradient(circle at 40% 35%,#ff8a8a,#c8282e 70%)"><span class="cd"></span><span class="t">♥</span><span class="n"></span></button>
  <button class="pot" data-pot="b" aria-label="파랑 물약" style="right:14px;bottom:calc(312px + env(safe-area-inset-bottom));background:radial-gradient(circle at 40% 35%,#8ad2ff,#2a62c8 70%)"><span class="cd"></span><span class="t">✦</span><span class="n"></span></button>`);
  document.querySelector('.chips').insertAdjacentHTML('afterbegin', '<span id="chip-gold" style="background:rgba(120,90,10,.88)"></span>');
  /* gold chip adds a row on the right: move the menu and ranking buttons down */
  document.querySelector('#b-menu').style.top = 'calc(204px + env(safe-area-inset-top))';
  const rk = document.querySelector('#b-rank'); if (rk) rk.style.top = 'calc(256px + env(safe-area-inset-top))';
  document.querySelectorAll('.pot').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); ECON.use(b.dataset.pot); }));
}
const areaLabel = id => id === 'plaza' || !AREAS[id] ? '이너피스 광장' : AREAS[id].zone.name + ' · ' + AREAS[id].name;

/* ---------- title ---------- */
const goBox = $('#s-title .go'), inp = 'height:48px;padding:0 12px;background:#0a0f17;border:2px solid var(--iron2);color:var(--txt);font:16px \'Noto Sans KR\',sans-serif;user-select:text;-webkit-user-select:text;width:100%';
function enterSelect() { audioInit(); sfx('ui'); renderSelect(); show('s-select'); if (ECON.granted) { ECON.granted = false; giftNote(); } }
function giftNote() { toast('🎁 골드 출시 기념 10,000골드 지급!'); }
function titleWelcome() {
  goBox.innerHTML = `<div style="text-align:center;font-size:14px;text-shadow:0 1px 0 #000"><b style="color:#bfe9ff">${esc(ACCT.id)}</b> 님으로 접속했어요</div>
    <button class="btn pri" id="b-start" style="height:56px;font-size:17px">게임 시작</button>
    <button class="btn" id="b-other" style="min-height:40px;font-size:13px;background:rgba(13,18,27,.7)">다른 계정으로 접속</button>`;
  $('#b-start').onclick = enterSelect;
  $('#b-other').onclick = () => { sfx('ui'); ACCT.logout(); titleLogin(); };
}
function titleLogin(msg) {
  const off = !ACCT.ready();
  goBox.innerHTML = `<input id="l-id" maxlength="12" placeholder="아이디 (2~12자)" autocomplete="username" style="${inp}">
    <input id="l-pw" type="password" maxlength="20" placeholder="비밀번호 (4자 이상)" autocomplete="current-password" style="${inp}">
    <div class="small" id="l-msg" style="text-align:center;min-height:18px;color:#ffb4b4;text-shadow:0 1px 0 #000">${msg || (off ? '서버에 연결할 수 없어요 · 이 기기에만 저장하며 할 수 있어요' : '')}</div>
    <div style="display:flex;gap:8px"><button class="btn" id="l-new" style="flex:1" ${off ? 'disabled' : ''}>새 계정 만들기</button><button class="btn pri" id="l-go" style="flex:1.3;height:52px;font-size:16px" ${off ? 'disabled' : ''}>접속하기</button></div>
    ${off ? '<button class="btn" id="l-solo" style="min-height:40px">이 기기에서만 하기</button>' : '<div class="small" style="text-align:center;color:#b3c1d4">아이디와 비밀번호만 알면 어느 기기에서든 이어서 해요</div>'}`;
  const msgEl = $('#l-msg');
  const run = async make => {
    const id = $('#l-id').value.trim(), pw = $('#l-pw').value;
    if (id.length < 2) { msgEl.textContent = '아이디는 2~12자로 써 주세요'; return; }
    if (pw.length < 4) { msgEl.textContent = '비밀번호는 4자 이상이에요'; return; }
    audioInit(); sfx('ui');
    $('#l-go').disabled = $('#l-new').disabled = true; msgEl.style.color = '#bfe9ff'; msgEl.textContent = make ? '계정을 만드는 중…' : '접속하는 중…';
    const r = await (make ? ACCT.create(id, pw) : ACCT.login(id, pw));
    if (r.err) { $('#l-go').disabled = $('#l-new').disabled = false; msgEl.style.color = '#ffb4b4'; msgEl.textContent = r.err; return; }
    if (make) toast(r.moved ? `계정을 만들고 캐릭터 ${r.moved}개를 옮겼어요` : '계정을 만들었어요');
    else toast(ACCT.id + ' 님 어서 오세요');
    titleWelcome(); enterSelect();
  };
  $('#l-go').onclick = () => run(false);
  $('#l-new').onclick = () => run(true);
  $('#l-pw').onkeydown = e => { if (e.key === 'Enter') run(false); };
  const solo = $('#l-solo'); if (solo) solo.onclick = enterSelect;
}
goBox.innerHTML = '<div class="small" style="text-align:center;color:#bfe9ff;text-shadow:0 1px 0 #000">접속 정보를 확인하는 중…</div>';
ACCT.resume().then(r => { if (r.ok) titleWelcome(); else titleLogin(r.err === 'none' ? '' : r.err); });

/* ---------- select ---------- */
function renderSelect() {
  const n = store.chars.filter(Boolean).length;
  $('#sel-count').textContent = (ACCT.key ? ACCT.id + ' 님의 캐릭터 ' : '이 기기에 저장된 캐릭터 ') + n + ' / 3';
  if (!store.chars[selSlot]) { const f = store.chars.findIndex(Boolean); if (f >= 0) selSlot = f; }
  $('#slots').innerHTML = store.chars.map((c, i) => c ? `
    <button class="slot ${i === selSlot ? 'sel' : ''}" data-i="${i}" aria-pressed="${i === selSlot}">
      <canvas data-c="${i}"></canvas>
      <span style="display:flex;flex-direction:column;gap:2px">
        <b style="font-size:18px">${esc(c.name)}</b>
        <span style="font-size:13px;color:#bfe9ff">${JOBS[c.job].name} · Lv ${c.lv}</span>
        <span class="small">마지막 위치 · ${esc(areaLabel(c.area))}</span>
        <span class="small" style="color:#b3c1d4">${(() => { const w = equipped(c); return w ? esc(itemName(w)) + ' 장착' : '무기 없음'; })()}</span>
      </span></button>` : `
    <button class="slot empty" data-new="${i}"><span style="font-size:28px;line-height:1">+</span><b>새 캐릭터 만들기</b><span class="small">직업 → 외형 → 이름</span></button>`).join('');
  document.querySelectorAll('#slots canvas').forEach(cv => { const c = store.chars[+cv.dataset.c]; spriteCanvas(cv, charSprite(c.job, c.hair, c.cloth)); });
  $('#b-play').disabled = !store.chars[selSlot];
  $('#b-del').disabled = !store.chars[selSlot];
  $('#b-del').textContent = '삭제';
}
$('#slots').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; sfx('ui');
  if (b.dataset.new != null) { openCreate(+b.dataset.new); return; }
  selSlot = +b.dataset.i; renderSelect();
};
$('#b-del').onclick = () => {
  const b = $('#b-del');
  if (b.dataset.armed) { store.chars[selSlot] = null; saveStore(); delete b.dataset.armed; renderSelect(); return; }
  b.dataset.armed = 1; b.textContent = '정말?';
  setTimeout(() => { delete b.dataset.armed; if (b.textContent === '정말?') b.textContent = '삭제'; }, 2500);
};
$('#b-play').onclick = () => { if (store.chars[selSlot]) startGame(selSlot); };

/* ---------- create ---------- */
const NAMES_A = ['은빛', '바람', '푸른', '달빛', '새벽', '별빛', '불꽃', '서리', '고요', '하늘'];
const NAMES_B = { archer: ['궁수', '사냥꾼', '화살'], sword: ['기사', '검객', '칼날'], fighter: ['주먹', '투사', '권사'], mage: ['마법사', '현자', '별지기'] };
let cr = { slot: 0, job: 'archer', hair: 0, cloth: 0 };
function openCreate(slot) {
  cr = { slot, job: 'archer', hair: 0, cloth: 0 };
  $('#c-name').value = ''; randName(); renderCreate(); show('s-create');
}
function randName() { const b = NAMES_B[cr.job]; $('#c-name').value = NAMES_A[Math.random() * NAMES_A.length | 0] + b[Math.random() * b.length | 0]; checkName(); }
function checkName() {
  const v = $('#c-name').value.trim(), ok = v.length >= 2 && v.length <= 8;
  $('#c-name-msg').textContent = ok ? '✓ 쓸 수 있는 이름이에요 · 2 ~ 8자' : '이름은 2 ~ 8자로 지어 주세요';
  $('#c-name-msg').style.color = ok ? '#9fe8a8' : '#ff9a9a'; $('#b-make').disabled = !ok; return ok;
}
function renderCreate() {
  const j = JOBS[cr.job];
  $('#c-jobs').innerHTML = JOB_KEYS.map(k => `<button class="job ${k === cr.job ? 'on' : ''}" data-j="${k}" aria-pressed="${k === cr.job}"><canvas data-cj="${k}"></canvas><b style="font-size:13px">${JOBS[k].name}</b><span class="small" style="font-size:10px">${WTYPES[JOBS[k].weapon].name}</span></button>`).join('');
  document.querySelectorAll('[data-cj]').forEach(cv => spriteCanvas(cv, charSprite(cv.dataset.cj, cr.hair, cr.cloth)));
  spriteCanvas($('#c-prev'), charSprite(cr.job, cr.hair, cr.cloth));
  $('#c-jobline').textContent = `${j.name} · ${WTYPES[j.weapon].name} · ${j.main.map(k => STAT_NAMES[k]).join(' + ')}`;
  $('#c-desc').textContent = j.desc;
  $('#c-stats').innerHTML = Object.keys(STAT_NAMES).map(k => `<div>${STAT_NAMES[k]}<b style="${j.main.includes(k) ? 'color:#7ee0ff' : ''}">${j.stats[k]}</b></div>`).join('');
  $('#c-hair').innerHTML = HAIRS.map((h, i) => `<button class="sw ${i === cr.hair ? 'on' : ''}" data-h="${i}" aria-label="머리색 ${h.n}" style="background:${h.c}"></button>`).join('');
  $('#c-cloth').innerHTML = CLOTHS.map((h, i) => `<button class="sw ${i === cr.cloth ? 'on' : ''}" data-cl="${i}" aria-label="옷 색 ${h.n}" style="background:${h.c}"></button>`).join('');
}
$('#s-create').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.j) { cr.job = b.dataset.j; sfx('ui'); renderCreate(); }
  else if (b.dataset.h) { cr.hair = +b.dataset.h; sfx('ui'); renderCreate(); }
  else if (b.dataset.cl) { cr.cloth = +b.dataset.cl; sfx('ui'); renderCreate(); }
});
$('#c-name').addEventListener('input', checkName);
$('#b-rand').onclick = () => { sfx('ui'); randName(); };
$('#b-create-back').onclick = () => { renderSelect(); show('s-select'); };
$('#b-make').onclick = () => {
  if (!checkName()) return;
  store.chars[cr.slot] = newChar($('#c-name').value.trim(), cr.job, cr.hair, cr.cloth);
  selSlot = cr.slot; saveStore(); startGame(cr.slot);
};

/* ---------- game start ---------- */
let imgReady = null;
function loadPlaza() { if (!plazaImg) plazaImg = buildPlazaMap(); return Promise.resolve(); }
async function startGame(slot) {
  audioInit();
  await loadPlaza();
  CH = store.chars[slot]; selSlot = slot;
  makePlayer();
  show('s-game');
  if (!cv) setupCanvas();
  const area = CH.area && (CH.area === 'plaza' || AREAS[CH.area]) ? CH.area : 'plaza';
  enterArea(area, CH.area === area ? [CH.x, CH.y] : null);
  refreshHudStatic();
  $('#logbox').innerHTML = '';
  MP.join(); onNetChange();
  log(`${CH.name}, 이너피스에 온 걸 환영해요!`, 'cyan');
  log(`💰 보유 골드 ${ECON.fmt(ECON.gold())} · 광장 상점에서 물약을 살 수 있어요`, 'gold');
  if (CH.kills === 0 && CH.lv === 1) log('남쪽 포탈 → 요정의 숲에서 사냥을 시작해 보세요', '');
  if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(loop); }
}

/* ---------- HUD ---------- */
const hud = { hp: $('#h-hp'), mp: $('#h-mp'), xp: $('#h-xp'), hpt: $('#h-hpt'), mpt: $('#h-mpt') };
let mmT = 0, netT = 0;
window.onNetChange = function () {
  const c = $('#chip-net'); if (!c) return;
  if (!MP.on) { c.textContent = '혼자 하기 모드'; c.style.background = 'rgba(80,80,90,.85)'; return; }
  if (!MP.connected) { c.textContent = '서버 연결 중…'; c.style.background = 'rgba(140,90,20,.85)'; return; }
  const here = W ? MP.list(W.id).length : 0;
  c.textContent = `🟢 접속 ${MP.count()}명${here ? ` · 여기 ${here + 1}명` : ''}`; c.style.background = 'rgba(30,90,60,.85)';
};
/* chat */
function openChat() {
  const bar = $('#chatbar'); bar.style.display = 'flex'; const i = $('#chat-in'); i.value = ''; i.focus();
  input.keys = {}; input.attackHeld = false;
}
function closeChat() { $('#chatbar').style.display = 'none'; $('#chat-in').blur(); }
function sendChat() { const v = $('#chat-in').value; if (v.trim()) { MP.say(v); sfx('ui'); } closeChat(); }
$('#b-chat').onclick = () => { sfx('ui'); openChat(); };
$('#chat-send').onclick = sendChat;
$('#chat-in').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } else if (e.key === 'Escape') closeChat(); });
$('#chat-x').onclick = closeChat;
window.refreshHudStatic = function () {
  if (!CH) return;
  $('#h-name').textContent = CH.name; $('#h-lv').textContent = 'Lv ' + CH.lv;
  const fc = $('#face'); const sp = charSprite(CH.job, CH.hair, CH.cloth); spriteCanvas(fc, sp, 8);
  const w = equipped(CH);
  $('#b-wpn').innerHTML = w ? weaponIcon(w.type, GRADES[w.g].color, 26) : '—';
  $('#b-wpn').style.borderColor = w ? GRADES[w.g].color : '';
  $('#bag-n').textContent = CH.inv.length;
  $('#pts-n').style.display = CH.pts > 0 ? 'block' : 'none'; $('#pts-n').textContent = CH.pts;
  const e = F.early(CH.lv);
  $('#chip-bonus').textContent = e.label; $('#chip-bonus').style.display = e.label ? '' : 'none';
  refreshSkillButtons();
};
window.onAreaChanged = function () {
  const pill = $('#pill');
  if (W.isPlaza) pill.innerHTML = '이너피스 광장 <span style="color:#9fe8a8;font-weight:400">· 안전지역</span>';
  else pill.innerHTML = `${esc(W.area.zone.name)} <span style="color:#93a3b8;font-weight:400">· ${esc(W.area.name)} · Lv ${W.area.lv[0]}~${W.area.lv[1]}</span>`;
  pill.style.borderColor = W.isPlaza ? 'var(--ice)' : 'var(--iron)';
  $('#b-auto').disabled = W.isPlaza;
  $('#atk').classList.toggle('portal', W.isPlaza);
  $('#atk').textContent = W.isPlaza ? '지도' : '공격';
  document.querySelectorAll('.skb,.pot').forEach(b => b.style.display = W.isPlaza ? 'none' : '');
  setAuto(autoMode && !W.isPlaza, true);
  toast(W.isPlaza ? '🏛️ 이너피스 광장' : `${W.area.zone.emoji} ${W.area.zone.name} · ${W.area.name}`);
};
window.refreshSkillButtons = function () {
  if (!CH) return;
  document.querySelectorAll('.skb').forEach(b => {
    const sk = SKILLS[CH.job][+b.dataset.sk], lock = CH.lv < sk.lv;
    b.classList.toggle('lock', lock);
    if (!b.querySelector('.ic')) b.insertAdjacentHTML('beforeend', '<img class="ic" alt=""><span class="en"></span>');
    const ic = b.querySelector('.ic'), src = skillIcon(CH.job, +b.dataset.sk); if (ic.getAttribute('src') !== src) ic.src = src;
    b.querySelector('.t').textContent = lock ? 'Lv' + sk.lv : '';
    const n = ENH.lv(+b.dataset.sk), en = b.querySelector('.en'); en.textContent = n ? '+' + n : ''; en.style.display = n ? '' : 'none';
    b.setAttribute('aria-label', sk.name + (n ? ` +${n}` : '') + (lock ? ` (Lv ${sk.lv}에 열림)` : ''));
  });
};
window.hudTick = function () {
  hud.hp.style.width = (P.hp / S.hpMax * 100) + '%'; hud.hpt.textContent = Math.ceil(P.hp) + ' / ' + S.hpMax;
  hud.mp.style.width = (P.mp / S.mpMax * 100) + '%'; hud.mpt.textContent = Math.floor(P.mp) + ' / ' + S.mpMax;
  hud.xp.style.width = Math.min(100, CH.exp / F.needExp(CH.lv) * 100) + '%';
  document.querySelectorAll('.skb').forEach(b => {
    const i = +b.dataset.sk, sk = SKILLS[CH.job][i], cd = P.cds[i];
    b.querySelector('.cd').style.background = cd > 0 ? ring(1 - cd / sk.cd, '#7ee0ff') : 'none';
    b.classList.toggle('cool', cd > 0);
  });
  const pots = ECON.pots();
  document.querySelectorAll('.pot').forEach(b => {
    const k = b.dataset.pot, left = ECON.cdLeft(k);
    b.querySelector('.cd').style.background = left > 0 ? ring(1 - left / ECON.POT_CD, k === 'r' ? '#ffb0b0' : '#b0e0ff') : 'none';
    b.classList.toggle('cool', left > 0); b.classList.toggle('empty', pots[k] <= 0);
    const n = b.querySelector('.n'); if (n.textContent !== String(pots[k])) n.textContent = pots[k];
  });
  const gc = $('#chip-gold'), gt = '💰 ' + ECON.fmt(ECON.gold()); if (gc.textContent !== gt) gc.textContent = gt;
  ECON.tick();
  const bb = $('#bossbar');
  if (W.boss && !W.boss.dead && Math.hypot(W.boss.x - P.x, W.boss.y - P.y) < 560) {
    bb.style.display = 'block'; $('#boss-name').textContent = `👑 ${W.boss.name} · Lv ${W.boss.lv}`; $('#boss-hp').style.width = (W.boss.hp / W.boss.max * 100) + '%';
  } else bb.style.display = 'none';
  if (W.isPlaza) {
    const t = nearForge() ? '화로' : nearShop() ? '상점' : '지도'; if (atk.textContent !== t) atk.textContent = t;
    const door = atDoor();
    if (door && door !== doorLatch && !$('#sheet').classList.contains('on')) { doorLatch = door; sfx('ui'); door === 'forge' ? openForge() : openShop(); }
    else if (!door) doorLatch = null;
  }
  if ((netT -= 1) <= 0) { netT = 30; onNetChange(); }
  $('#chip-mode').textContent = W.isPlaza ? '전투 없음 · 안전지역' : autoMode ? '자동 사냥 중' : '수동 조작 중';
  if ((mmT -= 1) <= 0) { mmT = 10; drawMinimap($('#mm')); }
};

/* cooldown ring: filled part grows clockwise as the cooldown runs out */
const ring = (f, col) => `conic-gradient(${col} ${Math.max(0, Math.min(1, f)) * 360}deg, rgba(5,8,13,.75) 0)`;

/* log + toast */
window.log = function (msg, tone) {
  const box = $('#logbox'); const d = document.createElement('div');
  d.textContent = msg; d.style.color = { gold: '#ffd65c', cyan: '#9fe8ff', dim: '#93a3b8', chat: '#ffffff', me: '#bff0ff' }[tone] || '#e3eaf5';
  if (tone === 'chat' || tone === 'me') { d.style.background = 'rgba(30,45,70,.78)'; d.style.fontWeight = '700'; }
  box.appendChild(d); while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => { d.style.opacity = '0.35'; }, 9000);
};
let toastT;
window.toast = function (msg) { const t = $('#toast'); const sh = $('#sheet').classList.contains('on'); t.style.top = sh ? 'auto' : '38%'; t.style.bottom = sh ? 'calc(24px + env(safe-area-inset-bottom))' : 'auto'; t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, 1600); };
window.showDeath = on => { $('#death').style.display = on ? 'flex' : 'none'; };
window.bumpBag = () => { $('#bag-n').textContent = CH.inv.length; const b = $('#b-bag'); b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 250 }); };
window.setAuto = function (on, silent) {
  autoMode = !!on && W && !W.isPlaza;
  const b = $('#b-auto'); b.classList.toggle('on', autoMode); b.setAttribute('aria-pressed', autoMode);
  b.textContent = autoMode ? 'AUTO ON' : 'AUTO';
  if (!silent) toast(autoMode ? '자동 사냥 시작' : '수동 조작');
  else if (!on && autoMode === false && silent === true && W && !W.isPlaza && running) { /* manual by joystick */ }
};

const nearForge = () => W && W.isPlaza && Math.hypot(P.x - PLAZA.forge.x, P.y - PLAZA.forge.y) < 80;
const nearShop = () => W && W.isPlaza && Math.hypot(P.x - PLAZA.storage.x, P.y - PLAZA.storage.y) < 80;
/* standing in a building's doorway: [x, y] of the door step */
let doorLatch = null;
const atDoor = () => {
  if (!W || !W.isPlaza || P.dead) return null;
  for (const [k, b] of [['forge', PLAZA.forge], ['shop', PLAZA.storage]]) if (Math.abs(P.x - b.door[0]) < 22 && P.y > b.door[1] - 14 && P.y < b.door[1] + 14) return k;
  return null;
};
/* ---------- controls ---------- */
const joy = $('#joy'), knob = $('#joy-k'); let joyId = null, jcx = 0, jcy = 0;
const homeJoy = () => { joy.style.left = '22px'; joy.style.top = ''; joy.style.bottom = 'calc(84px + env(safe-area-inset-bottom))'; knob.style.transform = ''; };
$('#joyzone').addEventListener('pointerdown', e => {
  audioInit(); joyId = e.pointerId; e.target.setPointerCapture(e.pointerId);
  const r = $('#app').getBoundingClientRect(); jcx = e.clientX; jcy = e.clientY;
  joy.style.left = (e.clientX - r.left - 52) + 'px'; joy.style.top = (e.clientY - r.top - 52) + 'px'; joy.style.bottom = 'auto';
  if (autoMode) setAuto(false);
});
$('#joyzone').addEventListener('pointermove', e => {
  if (e.pointerId !== joyId) return;
  let dx = e.clientX - jcx, dy = e.clientY - jcy; const d = Math.hypot(dx, dy), m = 44;
  if (d > m) { dx = dx / d * m; dy = dy / d * m; }
  knob.style.transform = `translate(${dx}px,${dy}px)`; input.jx = dx / m; input.jy = dy / m;
});
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; input.jx = input.jy = 0; homeJoy(); };
$('#joyzone').addEventListener('pointerup', joyEnd); $('#joyzone').addEventListener('pointercancel', joyEnd);

const atk = $('#atk');
atk.addEventListener('pointerdown', e => {
  audioInit(); e.preventDefault();
  if (W.isPlaza) { if (nearForge()) openForge(); else if (nearShop()) openShop(); else openWorldMap(); return; }
  input.attackHeld = true; input.attackTap = 0.35; atk.setPointerCapture(e.pointerId);
});
const atkUp = () => { input.attackHeld = false; };
atk.addEventListener('pointerup', atkUp); atk.addEventListener('pointercancel', atkUp);
document.querySelectorAll('.skb').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); useSkill(+b.dataset.sk); }));
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.key === 'Enter' && running && $('#s-game').classList.contains('on') && !$('#sheet').classList.contains('on')) { openChat(); e.preventDefault(); return; }
  if (!running || $('#sheet').classList.contains('on') || !$('#s-game').classList.contains('on')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  input.keys[k] = true;
  if (k === ' ') { input.attackHeld = true; input.attackTap = 0.35; e.preventDefault(); }
  if (k === '1' || k === '2' || k === '3') useSkill(+k - 1);
  if (k === 'q') setAuto(!autoMode);
  if (k === '4') ECON.use('r');
  if (k === '5') ECON.use('b');
  if (k.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; input.keys[k] = false; if (k === ' ') input.attackHeld = false; });
window.addEventListener('blur', () => { input.keys = {}; input.attackHeld = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (CH) saveStore(); ACCT.flush(); } });
window.addEventListener('pagehide', () => { if (CH) saveStore(); ACCT.flush(); });

$('#b-auto').onclick = () => { audioInit(); sfx('ui'); setAuto(!autoMode); };
$('#mm-btn').onclick = () => { sfx('ui'); openWorldMap(); };
$('#b-bag').onclick = () => { sfx('ui'); openBag(); };
$('#b-forge').onclick = () => { sfx('ui'); openForge(); };
$('#b-stat').onclick = () => { sfx('ui'); openStats(); };
$('#b-wpn').onclick = () => { sfx('ui'); openEquip(); };
$('#b-menu').onclick = () => { sfx('ui'); openMenu(); };

/* ---------- sheet ---------- */
let sheetBack = null;
function openSheet(title, html, back, extra = '') {
  $('#sh-title').textContent = title; $('#sh-body').innerHTML = html; $('#sh-extra').innerHTML = extra;
  sheetBack = back || null; $('#sheet').classList.add('on'); $('#sh-body').scrollTop = 0;
  input.attackHeld = false; input.jx = input.jy = 0; homeJoy();
}
function closeSheet() { $('#sheet').classList.remove('on'); refreshHudStatic(); }
$('#sh-back').onclick = () => { sfx('ui'); if (sheetBack) sheetBack(); else closeSheet(); };

/* item helpers */
const optRows = o => Object.keys(o).length ? OPTS.filter(d => o[d.k]).map(d => `<div class="kv"><span>${d.n}</span><b>+${o[d.k]}${d.stat ? '' : '%'}</b></div>`).join('') : '<div class="small">옵션 없음</div>';
function cellHtml(it, extra = '') {
  const g = GRADES[it.g], own = it.type === JOBS[CH.job].weapon, n = Object.keys(it.o).length;
  const tl = it.g === 'n' ? it.i + '차' : it.g === 'l' ? '★' : ROMAN[it.i];
  return `<button class="cell ${own ? '' : 'other'} ${extra}" data-u="${it.u}" style="border-color:${g.color};${it.g !== 'n' ? `box-shadow:0 0 8px ${g.glow}` : ''}" aria-label="${esc(itemName(it))}">
    <span class="tl" style="color:${g.color}">${tl}</span>${it.u === CH.equip ? '<span class="eq">E</span>' : ''}${it.fav ? '<span style="position:absolute;left:3px;bottom:1px;font-size:11px;line-height:1;color:#ff6a8a;text-shadow:0 0 2px #000">♥</span>' : ''}${it.e ? `<span style="position:absolute;right:3px;bottom:1px;font-size:10px;font-weight:900;line-height:1;color:#ffd65c;text-shadow:0 0 2px #000,0 0 2px #000">+${it.e}</span>` : ''}
    ${weaponIcon(it.type, own ? g.color : '#93a3b8', 24)}
    <span class="dots">${'<i></i>'.repeat(Math.min(n, 8))}</span></button>`;
}
/* accessories */
const findAny = u => CH.inv.find(x => x.u === u) || accsOf(CH).find(x => x.u === u) || null;
const accWornBy = a => CH.ring === a.u ? 'ring' : CH.neck === a.u ? 'neck' : null;
function accIcon(key, size = 24) {
  const d = ACCS[key] || { slot: 'ring', color: '#ff78dc' }, c = d.color;
  const s = `width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke-linecap="square" aria-hidden="true"`;
  if (d.slot === 'ring') return `<svg ${s}><circle cx="16" cy="19" r="8" stroke="#ffd65c" stroke-width="3"/><rect x="11" y="4" width="10" height="8" fill="${c}" stroke="#0b1220" stroke-width="1.5"/></svg>`;
  return `<svg ${s}><path d="M6 5c0 9 4 13 10 13s10-4 10-13" stroke="#ffd65c" stroke-width="2.4"/><path d="M16 17l6 6-6 6-6-6z" fill="${c}" stroke="#0b1220" stroke-width="1.5"/></svg>`;
}
function accCell(a, extra = '') {
  const d = ACCS[a.acc] || { color: '#ff78dc' }, n = Object.keys(a.o).length;
  return `<button class="cell ${extra}" data-u="${a.u}" style="border-color:${d.color};box-shadow:0 0 8px ${d.color}88" aria-label="${esc(accName(a))}">
    ${accWornBy(a) ? '<span class="eq">E</span>' : ''}${accIcon(a.acc, 24)}<span class="dots">${'<i></i>'.repeat(Math.min(n, 8))}</span></button>`;
}
function accPanel(a) {
  const d = ACCS[a.acc], worn = accWornBy(a), other = accWorn(CH, d.slot);
  const opts = OPTS.filter(o => a.o[o.k]).map(o => `<div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${o.n}${o.k === d.main[0] ? ' <span class="small" style="color:#ffd65c">고정</span>' : ''}</span><b style="color:#9fd4ff">+${a.o[o.k]}${o.stat ? '' : '%'}</b></div>`).join('');
  return `<div class="card" style="padding:10px;gap:7px;border-color:${d.color};box-shadow:0 0 14px ${d.color}88">
    <div class="row"><div style="width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid ${d.color};background:#0a0f17">${accIcon(a.acc, 30)}</div>
    <div style="flex:1"><div class="title" style="font-size:19px;color:${d.color};line-height:1.15">${esc(d.name)}</div>
    <div class="small" style="color:#d8e4f0">악세사리 · ${ACC_SLOTS[d.slot]} · 시련의 던전 ${BOSSES[a.acc].name}</div></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:14px;row-gap:2px">${opts}</div>
    ${!worn && other ? `<div class="small">지금 낀 ${ACC_SLOTS[d.slot]}: ${esc(accName(other))} → 바꿔 껴요</div>` : ''}
    <div class="row">
      <button class="btn pri" id="b-eq" style="flex:1;min-height:42px">${worn ? '빼기' : ACC_SLOTS[d.slot] + ' 끼기'}</button>
      <button class="btn" id="b-drop" style="width:118px;min-height:42px;line-height:1.15;color:#ffd65c" ${worn ? 'disabled' : ''}>팔기<br><span style="font-size:11px">💰 ${ECON.fmt(ECON.accPrice(a))}</span></button>
    </div></div>`;
}
function wornSlots() {
  return `<div class="row" style="gap:8px;margin-bottom:8px">${['ring', 'neck'].map(slot => { const a = accWorn(CH, slot);
    return `<div class="plate row" style="flex:1;padding:6px 8px;gap:6px;min-width:0">${a ? accIcon(a.acc, 22) : `<span style="width:22px;text-align:center;opacity:.4">${slot === 'ring' ? '💍' : '📿'}</span>`}
      <div style="min-width:0"><div class="small">${ACC_SLOTS[slot]}</div><div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${a ? 'color:' + ACCS[a.acc].color : 'color:#93a3b8'}">${a ? esc(accName(a)) : '비어 있음'}</div></div></div>`; }).join('')}</div>`;
}
function sortInv() {
  const own = JOBS[CH.job].weapon, gr = { l: 0, u: 1, r: 2, n: 3 };
  CH.inv.sort((a, b) => (a.type === own ? 0 : 1) - (b.type === own ? 0 : 1) || gr[a.g] - gr[b.g] || b.i - a.i || Object.keys(b.o).length - Object.keys(a.o).length);
}

/* bag */
let bagSel = 0, bagScroll = 0;
function itemPanel(it) {
  if (!it) return '<div class="plate small" style="padding:14px;text-align:center">무기를 누르면 여기에 정보가 나와요</div>';
  if (it.acc) return accPanel(it);
  const g = GRADES[it.g], [lo, hi] = itemAtk(it), req = reqLevel(it.g, it.i), own = it.type === JOBS[CH.job].weapon;
  const isEq = it.u === CH.equip, can = canEquip(CH, it), n = Object.keys(it.o).length;
  let pair = '';
  if (it.g !== 'l') {
    const pdef = WEAPONS[it.type][it.g][partnerIndex(it.g, it.i) - 1];
    const have = CH.inv.some(x => x.u !== it.u && mergeResult(it, x));
    const ng = it.g === 'n' ? 'r' : it.g === 'r' ? 'u' : 'l';
    const res = ng === 'l' ? WEAPONS[it.type].l[0][0] : WEAPONS[it.type][ng][Math.ceil(it.i / 2) - 1][0];
    pair = `<div style="font-size:12px;padding-top:6px;border-top:1px solid #1f2a3a">짝 <b>${esc(pdef[0])}</b> ${have ? '<span style="color:#9fe8a8">✓ 있음</span>' : '<span class="small">없음</span>'} → <b style="color:${GRADES[ng].color}">${esc(res)}</b></div>`;
  }
  const opts = n ? OPTS.filter(d => it.o[d.k]).map(d => `<div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${d.n}</span><b style="color:#9fd4ff">+${it.o[d.k]}${d.stat ? '' : '%'}</b></div>`).join('') : '<div class="small">옵션 없음</div>';
  return `<div class="card" style="padding:10px;gap:7px;border-color:${g.color};box-shadow:0 0 14px ${g.glow}">
    <div class="row"><div style="width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid ${g.color};background:#0a0f17">${weaponIcon(it.type, g.color, 28)}</div>
      <div style="flex:1"><div class="title" style="font-size:19px;color:${g.color};line-height:1.15">${esc(itemName(it))}</div>
      <div class="small" style="color:#d8e4f0">${it.g === 'n' ? '일반 · ' + it.i + '차' : gradeLabel(it)} · ${WTYPES[it.type].name}${own ? '' : ` (${JOBS[WTYPES[it.type].job].name})`}</div></div></div>
    <div style="font-size:12.5px">공격력 <b>${lo}~${hi}</b> · 요구 <b style="color:${CH.lv >= req ? '#e3eaf5' : '#ff8a8a'}">Lv ${req}</b> · 간격 ${WTYPES[it.type].interval.toFixed(2)}초</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:14px;row-gap:2px">${opts}</div>
    ${pair}
    <div class="row">
      <button class="btn pri" id="b-eq" style="flex:1;min-height:42px" ${isEq || !can ? 'disabled' : ''}>${isEq ? '장착 중' : !own ? '다른 직업 무기' : CH.lv < req ? `Lv ${req}부터` : '장착하기'}</button>
      <button class="btn" id="b-fav" aria-pressed="${!!it.fav}" aria-label="찜" style="width:52px;min-height:42px;padding:0;font-size:20px;color:${it.fav ? '#ff6a8a' : '#93a3b8'};${it.fav ? 'border-color:#ff6a8a' : ''}">${it.fav ? '♥' : '♡'}</button>
      <button class="btn" id="b-drop" style="width:100px;min-height:42px;line-height:1.15;color:#ffd65c" ${isEq || it.fav ? 'disabled' : ''}>${it.fav ? '찜한 무기' : '팔기'}<br><span style="font-size:11px">${it.fav ? '못 팔아요' : '💰 ' + ECON.fmt(ECON.price(it))}</span></button>
    </div></div>`;
}
function openBag(selU) {
  sortInv();
  if (selU != null) bagSel = selU;
  if (!findAny(bagSel)) bagSel = CH.equip;
  const sel = findAny(bagSel);
  const accs = accsOf(CH).slice().sort((a, b) => (accWornBy(b) ? 1 : 0) - (accWornBy(a) ? 1 : 0) || ACC_KEYS.indexOf(a.acc) - ACC_KEYS.indexOf(b.acc));
  const sellable = it => !it.fav && it.u !== CH.equip;
  const others = CH.inv.filter(it => it.type !== JOBS[CH.job].weapon && sellable(it)).length;
  const rest = CH.inv.filter(sellable), favN = CH.inv.filter(it => it.fav).length;
  const cells = CH.inv.map(it => cellHtml(it, it.u === bagSel ? 'pick' : '')).join('') + '<div class="cell" style="opacity:.35"></div>'.repeat(Math.max(0, INV_MAX - CH.inv.length));
  const keep = $('#sheet').classList.contains('on') && $('#sh-title').textContent === '가방' ? $('#sh-body').scrollTop : 0;
  openSheet('가방', `
    <div id="bag-detail" style="position:sticky;top:-12px;z-index:2;background:var(--ink);padding:0 0 8px;margin-top:-12px;padding-top:12px">${itemPanel(sel)}</div>
    <div class="row" style="justify-content:space-between;margin:2px 0 8px"><span class="small">칸을 누르면 위에 바로 보여요</span><b>${CH.inv.length} / ${INV_MAX}</b></div>
    <div class="grid5" id="bag">${cells}</div>
    <div class="row" style="justify-content:space-between;margin:14px 0 6px"><b style="font-size:14px;color:#ffb4e6">💍 악세사리</b><b>${accs.length} / ${ACC_MAX}</b></div>
    ${wornSlots()}
    ${accs.length ? `<div class="grid5" id="accbag">${accs.map(a => accCell(a, a.u === bagSel ? 'pick' : '')).join('')}</div>` : '<div class="plate small" style="padding:10px">아직 악세사리가 없어요. 시련의 던전 보스가 가끔 떨어뜨려요.</div>'}
    <button class="btn" id="b-skip" style="width:100%;margin-top:12px;min-height:44px" aria-pressed="${store.skipOther !== false}">${store.skipOther !== false ? '☑' : '☐'} 다른 직업 무기는 줍지 않기</button>
    <button class="btn gold" id="b-dumpall" style="width:100%;margin-top:8px;min-height:46px" ${rest.length ? '' : 'disabled'}>♡ 찜 안 한 무기 ${rest.length}개 한번에 팔기${rest.length ? ` · 💰 ${ECON.fmt(rest.reduce((a, it) => a + ECON.price(it), 0))}` : ''}</button>
    <div class="small" style="text-align:center;margin-top:4px">${favN ? `♥ 찜한 무기 ${favN}개와 장착 중인 무기는 팔지 않아요` : '무기를 눌러 ♡를 누르면 찜할 수 있어요 · 장착 중인 무기는 팔지 않아요'}</div>
    <div class="row" style="margin-top:8px"><button class="btn" id="b-dump" style="flex:1" ${others ? '' : 'disabled'}>다른 직업 무기 ${others}개 팔기${others ? ` · 💰 ${ECON.fmt(CH.inv.filter(it => it.type !== JOBS[CH.job].weapon && sellable(it)).reduce((a, it) => a + ECON.price(it), 0))}` : ''}</button></div>
    <p class="small">팔면 골드를 받아요 (등급·차수가 높고 옵션이 많을수록 비싸요). 흐린 칸은 다른 직업 무기예요. 같은 무기 짝(1+2차, 3+4차 …)을 모으면 광장의 합성 화로에서 합칠 수 있어요.</p>`, null, `<b style="color:#ffd65c;font-size:14px;white-space:nowrap">💰 ${ECON.fmt(ECON.gold())}</b>`);
  $('#sh-body').scrollTop = keep;
  const pickCell = e => {
    const b = e.target.closest('[data-u]'); if (!b) return; sfx('ui');
    bagSel = +b.dataset.u;
    document.querySelectorAll('#bag .pick, #accbag .pick').forEach(c => c.classList.remove('pick')); b.classList.add('pick');
    $('#bag-detail').innerHTML = itemPanel(findAny(bagSel)); bindItemBtns();
  };
  $('#bag').onclick = pickCell;
  const ab = $('#accbag'); if (ab) ab.onclick = pickCell;
  bindItemBtns();
  $('#b-skip').onclick = () => { store.skipOther = store.skipOther === false; saveStore(); openBag(); };
  const d = $('#b-dump'); d.onclick = () => {
    if (!d.dataset.armed) { d.dataset.armed = 1; d.textContent = '한 번 더 누르면 팔아요'; return; }
    const got = ECON.sell(CH.inv.filter(it => it.type !== JOBS[CH.job].weapon && sellable(it))); saveStore(); openBag(); toast(`💰 ${ECON.fmt(got)}골드에 팔았어요`);
  };
  const da = $('#b-dumpall'); da.onclick = () => {
    if (!da.dataset.armed) { da.dataset.armed = 1; da.textContent = `한 번 더 누르면 ${rest.length}개를 팔아요`; return; }
    const n = CH.inv.filter(sellable).length, got = ECON.sell(CH.inv.filter(sellable));
    if (!CH.inv.some(x => x.u === bagSel)) bagSel = CH.equip;
    saveStore(); bumpBag(); openBag(); toast(`💰 무기 ${n}개를 ${ECON.fmt(got)}골드에 팔았어요`);
  };
}
function bindItemBtns() {
  const it = findAny(bagSel); if (!it) return;
  const eq = $('#b-eq'), dr = $('#b-drop');
  if (it.acc) {
    const slot = ACCS[it.acc].slot;
    if (eq) eq.onclick = () => { const on = CH[slot] !== it.u; CH[slot] = on ? it.u : 0; refreshStats(); saveStore(); sfx('pick'); toast(on ? accName(it) + ' 장착!' : accName(it) + ' 뺐어요'); openBag(); };
    if (dr) dr.onclick = () => {
      if (!dr.dataset.armed) { dr.dataset.armed = 1; dr.innerHTML = '한 번 더<br><span style="font-size:11px">누르면 팔아요</span>'; return; }
      const got = ECON.sellAcc(it); bagSel = CH.equip; saveStore(); openBag(); toast(`💰 ${ECON.fmt(got)}골드에 팔았어요`);
    };
    return;
  }
  if (eq) eq.onclick = () => { CH.equip = it.u; refreshStats(); saveStore(); sfx('pick'); toast(itemName(it) + ' 장착!'); openBag(); };
  const fv = $('#b-fav'); if (fv) fv.onclick = () => { if (it.fav) delete it.fav; else it.fav = 1; saveStore(); sfx('ui'); toast(it.fav ? '♥ 찜했어요 · 한번에 팔기에서 빠져요' : '찜을 풀었어요'); openBag(); };
  if (dr) dr.onclick = () => {
    if (it.fav) return;
    if (!dr.dataset.armed) { dr.dataset.armed = 1; dr.innerHTML = '한 번 더<br><span style="font-size:11px">누르면 팔아요</span>'; return; }
    const idx = CH.inv.findIndex(x => x.u === it.u);
    const got = ECON.sell([it]);
    const next = CH.inv[Math.min(idx, CH.inv.length - 1)]; bagSel = next ? next.u : CH.equip;
    saveStore(); bumpBag(); openBag(); toast(`💰 ${ECON.fmt(got)}골드에 팔았어요`);
  };
}
function openItem(u) { openBag(u); }
/* equipment: what is worn right now (weapon, ring, necklace, pet) - separate from the bag */
function openEquip() {
  const w = equipped(CH), rows = o => optRows(o || {});
  const slotCard = (label, color, icon, title, sub, body, btn) => `<div class="card" style="gap:6px;border-color:${color}">
    <div class="row"><div style="width:48px;height:48px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid ${color};background:#0a0f17">${icon}</div>
    <div style="flex:1;min-width:0"><div class="small">${label}</div><b style="font-size:16px;color:${color}">${title}</b>${sub ? `<div class="small">${sub}</div>` : ''}</div></div>
    ${body}${btn || ''}</div>`;
  const wCard = w ? (() => { const g = GRADES[w.g], [lo, hi] = itemAtk(w); return slotCard('무기', g.color, weaponIcon(w.type, g.color, 28), esc(itemName(w)),
    `${w.g === 'n' ? '일반 · ' + w.i + '차' : gradeLabel(w)} · 공격력 ${lo}~${hi}`, rows(w.o), '<button class="btn" data-eq-bag="w" style="min-height:40px">가방에서 바꾸기</button>'); })()
    : slotCard('무기', '#93a3b8', '—', '없음', '', '', '<button class="btn" data-eq-bag="w" style="min-height:40px">가방 열기</button>');
  const accCard = slot => { const a = accWorn(CH, slot);
    return a ? slotCard(ACC_SLOTS[slot], ACCS[a.acc].color, accIcon(a.acc, 28), esc(accName(a)), '', rows(a.o), `<button class="btn" data-eq-bag="${slot}" style="min-height:40px">가방에서 바꾸기</button>`)
      : slotCard(ACC_SLOTS[slot], '#93a3b8', `<span style="opacity:.45;font-size:20px">${slot === 'ring' ? '💍' : '📿'}</span>`, '비어 있음', '시련의 던전 보스가 가끔 떨어뜨려요', '', accsOf(CH).length ? `<button class="btn" data-eq-bag="${slot}" style="min-height:40px">가방에서 끼기</button>` : ''); };
  const petCard = PET.has()
    ? slotCard('펫', '#9fe8a8', `<img src="${petIcon(CH.pet)}" alt="" style="height:28px;image-rendering:pixelated">`, PETS[CH.pet].name, `주변 ${PET_RANGE}px 안의 드랍을 주워 와요`,
        `<div class="plate" style="padding:8px 10px"><b style="font-size:13px">펫 옵션</b>${petOptRows(PETOPT.opts())}</div>`,
        `<button class="btn pri" id="eq-petopt" style="min-height:42px">🐾 펫 옵션 붙이기 (옵션석 ${PETOPT.stones()}개)</button>`)
    : slotCard('펫', '#93a3b8', '<span style="opacity:.45;font-size:20px">🐾</span>', '없음', `광장 상점에서 ${ECON.fmt(PET_PRICE)}골드에 데려올 수 있어요`, '');
  /* every option from worn gear added together */
  const total = {};
  [w && w.o, accWorn(CH, 'ring') && accWorn(CH, 'ring').o, accWorn(CH, 'neck') && accWorn(CH, 'neck').o, PET.has() ? PETOPT.opts() : null]
    .forEach(o => { if (o) for (const k in o) if (OPT_BY_KEY[k]) total[k] = (total[k] || 0) + o[k]; });
  openSheet('장비', `
    <div style="display:flex;flex-direction:column;gap:10px">
    ${wCard}${accCard('ring')}${accCard('neck')}${petCard}
    <div class="card" style="gap:6px"><b>장비 옵션 합계</b><div class="small">무기 · 반지 · 목걸이 · 펫 옵션을 모두 더한 값이에요</div>${Object.keys(total).length ? rows(total) : '<div class="small">옵션 없음</div>'}</div>
    </div>`);
  document.querySelectorAll('[data-eq-bag]').forEach(b => b.onclick = () => {
    sfx('ui'); const k = b.dataset.eqBag, a = k === 'w' ? w : accWorn(CH, k);
    openBag(a ? a.u : undefined);
  });
  const po = $('#eq-petopt'); if (po) po.onclick = () => { sfx('ui'); openPetOpt(openEquip); };
}

/* shop (plaza) */
function openShop() {
  if (!W.isPlaza) { toast('상점은 이너피스 광장에 있어요'); return; }
  const pots = ECON.pots(), g = ECON.gold();
  const card = (k, name, desc, bg) => {
    const can = ECON.canBuy(k);
    const btn = (n, label) => `<button class="btn ${n === 'max' ? 'gold' : ''}" data-buy="${k}" data-n="${n === 'max' ? can : n}" style="flex:1;min-height:44px;padding:0 4px;font-size:13px" ${(n === 'max' ? can : n) > 0 && can >= (n === 'max' ? 1 : n) ? '' : 'disabled'}>${label}</button>`;
    return `<div class="card" style="gap:8px">
      <div class="row"><div style="width:52px;height:52px;flex:none;border-radius:50%;border:2px solid #0b1220;background:${bg};display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;font-weight:900">${k === 'r' ? '♥' : '✦'}</div>
      <div style="flex:1"><b style="font-size:16px">${name}</b><div class="small">${desc} · 쿨타임 3초</div><div style="font-size:13px">개당 <b style="color:#ffd65c">💰 50</b> · 보유 <b>${pots[k]}</b> / ${ECON.POT_MAX}</div></div></div>
      <div class="row">${btn(1, '1개')}${btn(10, '10개')}${btn('max', can ? `최대 ${can}개` : '최대')}</div></div>`;
  };
  openSheet('💰 상점', `
    <div class="plate row" style="justify-content:space-between;padding:10px 12px;margin-bottom:10px"><span>보유 골드</span><b style="color:#ffd65c;font-size:18px">💰 ${ECON.fmt(g)}</b></div>
    <div style="display:flex;flex-direction:column;gap:10px">
    ${card('r', '빨강 물약', 'HP 30% 회복', 'radial-gradient(circle at 40% 35%,#ff8a8a,#c8282e 70%)')}
    ${card('b', '파랑 물약', 'MP 30% 회복', 'radial-gradient(circle at 40% 35%,#8ad2ff,#2a62c8 70%)')}
${stoneCard()}
${wStoneCard()}
${renameCard()}
${petCard()}
    </div>
    <p class="small">물약은 종류마다 최대 100개까지 가질 수 있어요. 사냥터에서 오른쪽 물약 버튼을 누르면 마시고, AUTO 중에는 HP·MP가 30% 이하가 되면 알아서 마셔요. 골드는 가방에서 무기를 팔아서 모을 수 있어요.</p>`);
  document.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => {
    const k = b.dataset.pet; if (!PETS[k]) return;
    if (!PET.has()) {
      if (ECON.gold() < PET_PRICE) { toast('골드가 부족해요'); return; }
      if (!b.dataset.armed) { b.dataset.armed = 1; b.querySelector('.pl').textContent = '한 번 더 누르면 사요'; return; }
      ECON.addGold(-PET_PRICE); CH.pet = k; sfx('level'); toast(`🐾 ${PETS[k].name}를 데려왔어요!`); log(`🐾 ${PETS[k].name}가 이제 드랍을 주워 줘요`, 'cyan');
    } else { if (CH.pet === k) return; CH.pet = k; sfx('pick'); toast(`🐾 ${PETS[k].name}로 바꿨어요`); }
    PET.st = null; saveStore(); if (MP.joined) MP.writeMe(false); openShop();
  });
  document.querySelectorAll('[data-stone]').forEach(b => b.onclick = () => {
    const n = ENH.buy(+b.dataset.stone);
    if (n) { sfx('pick'); toast(`스킬 강화석 ${n}개를 샀어요`); }
    openShop();
  });
$('#b-enh').onclick = () => { sfx('ui'); openEnhance(openShop); };
bindWStoneBuy(openShop);
const rn = $('#b-rename'); if (rn) rn.onclick = () => { sfx('ui'); openRename(openShop); };
  const po = $('#b-petopt'); if (po) po.onclick = () => { sfx('ui'); openPetOpt(openShop); };
  document.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const n = ECON.buy(b.dataset.buy, +b.dataset.n);
    if (n) { sfx('pick'); toast(`${b.dataset.buy === 'r' ? '빨강' : '파랑'} 물약 ${n}개를 샀어요`); }
    openShop();
  });
}

const petImg = {};
const petIcon = k => petImg[k] || (petImg[k] = mobSprite(PETS[k].sprite).c.toDataURL());
function petCard() {
  const has = PET.has(), poor = ECON.gold() < PET_PRICE;
  const opt = k => `<button class="btn" data-pet="${k}" style="flex:1;min-height:76px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;gap:3px;${CH.pet === k ? 'border-color:var(--ice);background:#13263a' : ''}" ${!has && poor ? 'disabled' : ''}>
    <img src="${petIcon(k)}" alt="" style="height:26px;image-rendering:pixelated"><b style="font-size:12px">${PETS[k].name}</b><span class="pl small" style="font-size:10px">${has ? (CH.pet === k ? '함께하는 중' : '바꾸기 (무료)') : '데려오기'}</span></button>`;
  return `<div class="card" style="gap:8px;border-color:#9fe8a8">
    <div><b style="font-size:16px">🐾 줍줍 펫</b><div class="small">옆을 따라다니며 주변 ${PET_RANGE}px 안의 드랍을 주워 와요 · 이 캐릭터에게 영구</div>
    <div style="font-size:13px">${has ? `<b style="color:#9fe8a8">보유 중 · ${PETS[CH.pet].name}</b> · 종류는 언제든 무료로 바꿔요` : `가격 <b style="color:#ffd65c">💰 ${ECON.fmt(PET_PRICE)}</b>${poor ? ' · <span style="color:#ff8a8a">골드 부족</span>' : ''}`}</div></div>
    <div class="row" style="gap:6px">${PET_KEYS.map(opt).join('')}</div>
    ${has ? `<div class="plate" style="padding:8px 10px"><div class="row" style="justify-content:space-between"><b style="font-size:13px">펫 옵션</b><span class="small">옵션석 ${PETOPT.stones()}개</span></div>${petOptRows(PETOPT.opts())}</div>
    <button class="btn pri" id="b-petopt" style="min-height:44px">🐾 펫 옵션 붙이기</button>` : ''}</div>`;
}
const petStoneIcon = () => pixelIcon(STONE_ICON_MAP.replace(/b/g, 'y').replace(/p/g, 'o'));
const petOptRows = o => Object.keys(o).length ? OPTS.filter(d => o[d.k]).map(d => `<div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${d.n}</span><b style="color:#9fe8a8">+${o[d.k]}${d.stat ? '' : '%'}</b></div>`).join('') : '<div class="small">아직 옵션이 없어요</div>';
function petStoneBuyRow() {
  const can = PETOPT.canBuy(), btn = (n, label, cls = '') => `<button class="btn ${cls}" data-pstone="${n}" style="flex:1;min-height:44px;padding:0 4px;font-size:13px" ${n > 0 && can >= n ? '' : 'disabled'}>${label}</button>`;
  return `<div class="row">${btn(1, '1개')}${btn(10, '10개')}${btn(can, can ? `최대 ${can}개` : '최대', 'gold')}</div>`;
}
function bindPetStoneBuy(again) {
  document.querySelectorAll('[data-pstone]').forEach(b => b.onclick = () => {
    const n = PETOPT.buy(+b.dataset.pstone);
    if (n) { sfx('pick'); toast(`펫 옵션석 ${n}개를 샀어요`); }
    again();
  });
}
/* pet option stones: 50% to roll new options; only the new ones are shown */
function openPetOpt(back, result) {
  if (!PET.has()) { toast('먼저 상점에서 펫을 데려와 주세요'); return; }
  const stones = PETOPT.stones(), cur = PETOPT.opts(), again = r => openPetOpt(back, r);
  openSheet('🐾 펫 옵션', `
    <div class="card" style="gap:8px;border-color:#9fe8a8">
      <div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#13263a"><img src="${petIcon(CH.pet)}" alt="" style="height:30px;image-rendering:pixelated"></div>
      <div style="flex:1"><b style="font-size:16px">${PETS[CH.pet].name}</b><div class="small">옵션은 펫 종류를 바꿔도 그대로 유지돼요</div></div></div>
      ${result ? `<div class="plate" style="padding:10px;border-color:#ffd65c;box-shadow:0 0 14px rgba(255,214,92,.5)"><b style="color:#ffd65c">✨ 새 옵션</b>${petOptRows(result)}</div>`
        : `<div class="plate" style="padding:10px"><b style="font-size:13px">지금 옵션</b>${petOptRows(cur)}</div>`}
    </div>
    <div class="card" style="gap:8px;margin-top:10px;border-color:#ffd65c">
      <div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#2a2210"><img src="${petStoneIcon()}" alt="" style="width:40px;height:40px;image-rendering:pixelated"></div>
      <div style="flex:1"><b style="font-size:16px">펫 옵션석</b><div class="small">성공 확률 <b style="color:#ffd65c">${PET_STONE_RATE}%</b> · 성공하면 옵션 1~3줄이 새로 붙어요</div>
      <div style="font-size:13px">개당 <b style="color:#ffd65c">💰 ${ECON.fmt(PET_STONE_PRICE)}</b> · 보유 <b>${stones}</b> / ${PET_STONE_MAX}</div></div></div>
      ${petStoneBuyRow()}
      <button class="btn gold" id="b-petroll" style="min-height:50px;font-size:16px" ${stones ? '' : 'disabled'}>${stones ? '🐾 옵션석 사용하기' : '옵션석이 없어요'}</button>
    </div>
    <p class="small">성공하면 지금 옵션은 사라지고 새 옵션으로 바뀌어요. 실패하면 옵션석만 사라지고 지금 옵션은 그대로예요. 펫 옵션은 무기·악세사리 옵션에 더해져요.</p>`,
    back || null, `<span class="small" style="color:#ffd65c;white-space:nowrap">💰 ${ECON.fmt(ECON.gold())}</span>`);
  bindPetStoneBuy(() => again());
  $('#b-petroll').onclick = () => {
    const r = PETOPT.use();
    if (r === 'ok') { sfx('level'); toast('✨ 성공! 새 옵션이 붙었어요'); log('🐾 펫 옵션 변경 성공!', 'gold'); again(PETOPT.opts()); }
    else if (r === 'fail') { sfx('hit'); toast('실패… 옵션석만 사라졌어요'); again(); }
  };
}
const RENAME_PRICE = 3000;
function renameCard() {
const poor = ECON.gold() < RENAME_PRICE;
return `<div class="card" style="gap:8px;border-color:#b48cff">
<div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#1e1830;font-size:26px">📜</div>
<div style="flex:1"><b style="font-size:16px">이름 변경권</b><div class="small">지금 캐릭터(${esc(CH.name)})의 이름을 바꿔요 · 2~8자</div><div style="font-size:13px">가격 <b style="color:#ffd65c">💰 ${ECON.fmt(RENAME_PRICE)}</b>${poor ? ' · <span style="color:#ff8a8a">골드 부족</span>' : ''}</div></div></div>
<button class="btn pri" id="b-rename" style="min-height:44px" ${poor ? 'disabled' : ''}>📜 이름 바꾸러 가기</button></div>`;
}
function openRename(back) {
openSheet('📜 이름 변경', `
<div class="card" style="gap:10px;border-color:#b48cff">
<div class="small">지금 이름</div><b style="font-size:20px">${esc(CH.name)}</b>
<div class="small">새 이름 (2~8자)</div>
<input id="rn-in" maxlength="8" placeholder="새 이름" autocomplete="off" style="${inp}">
<div class="small" id="rn-msg" style="min-height:18px"></div>
<button class="btn gold" id="rn-go" style="min-height:50px;font-size:16px" disabled>💰 ${ECON.fmt(RENAME_PRICE)}골드로 이름 바꾸기</button>
</div>
<p class="small">골드는 이름을 실제로 바꿀 때만 나가요. 바꾸면 머리 위 이름, 캐릭터 선택 화면, 랭킹, 다른 플레이어에게 보이는 이름이 모두 바뀌어요.</p>`,
back || null, `<span class="small" style="color:#ffd65c;white-space:nowrap">💰 ${ECON.fmt(ECON.gold())}</span>`);
const i = $('#rn-in'), msg = $('#rn-msg'), go = $('#rn-go');
const check = () => {
const v = i.value.trim(); let ok = false;
if (v.length < 2) msg.textContent = '이름은 2~8자로 지어 주세요';
else if (v === CH.name) msg.textContent = '지금 이름과 같아요';
else if (ECON.gold() < RENAME_PRICE) msg.textContent = '골드가 부족해요';
else { msg.textContent = `✓ "${v}"(으)로 바꿀 수 있어요`; ok = true; }
msg.style.color = ok ? '#9fe8a8' : '#ff9a9a'; go.disabled = !ok;
return ok;
};
i.addEventListener('input', () => { delete go.dataset.armed; go.textContent = `💰 ${ECON.fmt(RENAME_PRICE)}골드로 이름 바꾸기`; check(); });
go.onclick = () => {
if (!check()) return;
const v = i.value.trim();
if (!go.dataset.armed) { go.dataset.armed = 1; go.textContent = `한 번 더 누르면 "${v}"(으)로 바꿔요`; return; }
const old = CH.name;
ECON.addGold(-RENAME_PRICE); CH.name = v;
saveStore(); refreshHudStatic();
try { if (MP.joined) MP.writeMe(false); } catch (e) {}
try { RANK.report(true); } catch (e) {}
sfx('level'); toast(`📜 ${old} → ${v} 이름을 바꿨어요`); log(`📜 이제 이름은 ${v}예요`, 'cyan');
(back || closeSheet)();
};
setTimeout(() => i.focus(), 50);
}
function wStoneBuyRow() {
const can = WE.canBuy(), btn = (n, label, cls = '') => `<button class="btn ${cls}" data-wstone="${n}" style="flex:1;min-height:44px;padding:0 4px;font-size:13px" ${n > 0 && can >= n ? '' : 'disabled'}>${label}</button>`;
return `<div class="row">${btn(1, '1개')}${btn(10, '10개')}${btn(can, can ? `최대 ${can}개` : '최대', 'gold')}</div>`;
}
function bindWStoneBuy(again) {
document.querySelectorAll('[data-wstone]').forEach(b => b.onclick = () => {
const n = WE.buy(+b.dataset.wstone);
if (n) { sfx('pick'); toast(`무기 강화석 ${n}개를 샀어요`); }
again();
});
}
function wStoneCard() {
return `<div class="card" style="gap:8px;border-color:#ff8a5c">
<div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#2a1610"><img src="${wStoneIcon()}" alt="" style="width:40px;height:40px;image-rendering:pixelated"></div>
<div style="flex:1"><b style="font-size:16px">무기 강화석</b><div class="small">광장 합성 화로의 강화 탭에서 사용 · 최대 +10 (공격력 +40%)</div><div style="font-size:13px">개당 <b style="color:#ffd65c">💰 ${ECON.fmt(WE.PRICE)}</b> · 보유 <b>${WE.stones()}</b> / ${WE.MAX_STONES}</div></div></div>
${wStoneBuyRow()}</div>`;
}
function stoneCard() {
  const can = ENH.canBuy(), btn = (n, label, cls = '') => `<button class="btn ${cls}" data-stone="${n}" style="flex:1;min-height:44px;padding:0 4px;font-size:13px" ${n > 0 && can >= n ? '' : 'disabled'}>${label}</button>`;
  return `<div class="card" style="gap:8px;border-color:#6cc4ff">
    <div class="row"><div style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid #0b1220;background:#13263a"><img src="${stoneIcon()}" alt="" style="width:40px;height:40px;image-rendering:pixelated"></div>
    <div style="flex:1"><b style="font-size:16px">스킬 강화석</b><div class="small">스킬 하나를 골라 강화 · 최대 +9</div><div style="font-size:13px">개당 <b style="color:#ffd65c">💰 1,000</b> · 보유 <b>${ENH.stones()}</b> / ${ENH.MAX_STONES}</div></div></div>
    <div class="row">${btn(1, '1개')}${btn(10, '10개')}${btn(can, can ? `최대 ${can}개` : '최대', 'gold')}</div>
    <button class="btn pri" id="b-enh" style="min-height:44px">💎 스킬 강화하러 가기</button></div>`;
}

/* skill enhancement */
function openEnhance(back) {
  const sks = SKILLS[CH.job], lv = ENH.levels(), stones = ENH.stones();
  const fx = (sk, n) => ENH.isAttack(sk) ? '×' + ENH.factor(sk, n).toFixed(2) : '+' + Math.round((ENH.factor(sk, n) - 1) * 100) + '%';
  const rows = sks.map((sk, i) => {
    const n = lv[i], max = n >= ENH.MAX, rate = max ? 0 : ENH.RATES[n];
    return `<div class="card" style="gap:8px;${max ? 'border-color:#ffd65c' : ''}">
      <div class="row"><div style="position:relative;width:52px;height:52px;flex:none;border-radius:50%;border:2px solid var(--iron2);background:#151d2a;display:flex;align-items:center;justify-content:center"><img src="${skillIcon(CH.job, i)}" alt="" style="width:34px;height:34px;image-rendering:pixelated">${n ? `<span style="position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:900;color:#ffd65c;background:#0b1220;padding:0 4px;border-radius:6px">+${n}</span>` : ''}</div>
      <div style="flex:1"><b style="font-size:16px">${sk.name} <span style="color:#ffd65c">+${n}</span></b><div class="small">${CH.lv < sk.lv ? `Lv ${sk.lv}에 열려요 · ` : ''}${ENH.effectLabel(sk)} ${fx(sk, n)}${max ? ' · 최대 강화' : ` → <b style="color:#9fe8a8">${fx(sk, n + 1)}</b>`}</div>
      <div style="font-size:13px">${max ? '<b style="color:#ffd65c">★ 최대 강화 완료</b>' : `성공 확률 <b style="color:${rate >= 40 ? '#9fe8a8' : rate >= 10 ? '#ffd65c' : '#ff8a8a'}">${rate}%</b> · 실패하면 강화석만 사라져요`}</div></div></div>
      <button class="btn ${max ? '' : 'gold'}" data-enh="${i}" style="min-height:46px" ${max || !stones ? 'disabled' : ''}>${max ? '최대 강화' : stones ? `💎 강화하기 (+${n} → +${n + 1})` : '강화석이 없어요'}</button></div>`;
  }).join('');
  openSheet('💎 스킬 강화', `
    <div class="plate row" style="justify-content:space-between;padding:10px 12px;margin-bottom:10px"><span class="row" style="gap:6px"><img src="${stoneIcon()}" alt="" style="width:22px;height:22px;image-rendering:pixelated">보유 강화석</span><b style="font-size:18px;color:#bff0ff">${stones}개</b></div>
    <div style="display:flex;flex-direction:column;gap:10px">${rows}</div>
    <p class="small">공격 스킬은 강화할 때마다 공격력이 1.1배씩 늘어나고, 모든 스킬의 쿨타임이 5%씩 짧아져요. 방어막·철벽은 지속 시간이, 바람 걸음·투기 개방은 공격 속도 효과가 단계마다 15%씩 늘어나요. 강화석은 광장 상점에서 1,000골드에 살 수 있어요.</p>`,
    back || null, `<span class="small" style="color:#ffd65c;white-space:nowrap">💰 ${ECON.fmt(ECON.gold())}</span>`);
  document.querySelectorAll('[data-enh]').forEach(b => b.onclick = () => {
    const i = +b.dataset.enh, sk = sks[i], r = ENH.tryUp(i);
    if (r === 'ok') { sfx('level'); toast(`✨ 강화 성공! ${sk.name} +${ENH.lv(i)}`); log(`💎 ${sk.name} +${ENH.lv(i)} 강화 성공!`, 'gold'); }
    else if (r === 'fail') { sfx('hit'); toast('강화 실패… 강화석이 사라졌어요'); }
    refreshSkillButtons(); openEnhance(back);
  });
}

/* forge */
let fA = null, fB = null, fTab = 'm', fE = null;
const forgeTabs = () => `<div class="row" style="gap:6px;margin-bottom:10px"><button class="btn ${fTab === 'm' ? 'pri' : ''}" data-ftab="m" style="flex:1;min-height:42px">🔨 합성</button><button class="btn ${fTab === 'e' ? 'pri' : ''}" data-ftab="e" style="flex:1;min-height:42px">💎 강화</button></div>`;
const bindTabs = () => document.querySelectorAll('[data-ftab]').forEach(b => b.onclick = () => { if (fTab === b.dataset.ftab) return; sfx('ui'); fTab = b.dataset.ftab; fTab === 'e' ? renderWEnh() : renderForge(); });
function renderWEnh(r) {
if (!fE || !CH.inv.includes(fE)) fE = equipped(CH) || CH.inv[0] || null;
const list = CH.inv.slice().sort((a, b) => (b.u === CH.equip) - (a.u === CH.equip) || (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.e | 0) - (a.e | 0));
const st = WE.stones();
let top = '<div class="plate small" style="padding:12px">가방에 무기가 없어요.</div>', can = false;
if (fE) {
const g = GRADES[fE.g], n = fE.e | 0, max = n >= WE.MAX, [lo, hi] = itemAtk(fE), rate = max ? 0 : WE.RATES[n];
let nxt = '';
if (!max) { fE.e = n + 1; const [nl, nh] = itemAtk(fE); if (n) fE.e = n; else delete fE.e; nxt = ` → <b style="color:#9fe8a8">${nl}~${nh}</b>`; }
can = !max && st > 0;
top = `<div class="card" style="gap:6px;border-color:${g.color};box-shadow:0 0 14px ${g.glow}">
<div class="title" style="font-size:20px;color:${g.color}">${esc(itemName(fE))}</div>
<div style="font-size:13px">공격력 <b>${lo}~${hi}</b>${nxt}</div>
<div style="font-size:13px">강화 <b style="color:#ffd65c">+${n}</b> (공격력 +${WE.pct(n)}%)${max ? ' · <b style="color:#ffd65c">★ 최대 강화</b>' : ` → <b style="color:#9fe8a8">+${n + 1} (+${WE.pct(n + 1)}%)</b>`}</div>
${max ? '' : `<div style="font-size:13px">성공 확률 <b style="color:${rate >= 40 ? '#9fe8a8' : rate >= 10 ? '#ffd65c' : '#ff8a8a'}">${rate}%</b> · 실패하면 강화석만 사라져요</div>`}</div>`;
}
const res = r === 'ok' ? `<div class="card" style="margin-top:10px;border-color:#ffd65c;box-shadow:0 0 20px rgba(255,214,92,.5);text-align:center"><div class="title" style="font-size:22px;color:#ffd65c">✨ 강화 성공! +${fE.e | 0}</div></div>`
: r === 'fail' ? '<div class="plate" style="margin-top:10px;text-align:center;color:#ff9a9a">강화 실패… 강화석만 사라졌어요</div>' : '';
openSheet('합성 화로', `${forgeTabs()}
<div class="forge-fire" id="fire">${fE ? `<div class="fslot" style="border:2px solid ${GRADES[fE.g].color}">${weaponIcon(fE.type, GRADES[fE.g].color, 28)}<span>+${fE.e | 0}</span></div>` : '<div class="fslot"><span class="small">무기를 골라요</span></div>'}</div>
${res}
<div style="margin-top:10px">${top}</div>
<div class="plate row" style="justify-content:space-between;margin-top:10px;padding:8px 10px"><span class="row" style="gap:6px"><img src="${wStoneIcon()}" alt="" style="width:22px;height:22px;image-rendering:pixelated">무기 강화석</span><b>${st} / ${WE.MAX_STONES}</b></div>
<div style="margin-top:6px">${wStoneBuyRow()}</div>
<button class="btn gold" id="b-wenh" style="width:100%;height:56px;margin-top:10px;font-size:17px" ${can ? '' : 'disabled'}>${!fE ? '무기가 없어요' : (fE.e | 0) >= WE.MAX ? '최대 강화' : st ? '🔨 강화하기' : '강화석이 없어요 · 위에서 사세요'}</button>
<div class="row" style="justify-content:space-between;margin:12px 0 6px"><b style="font-size:13px">강화할 무기</b><span class="small">장착 · 찜한 무기가 먼저 보여요</span></div>
${list.length ? `<div class="grid5" id="elist">${list.map(it => cellHtml(it, fE && it.u === fE.u ? 'pick' : '')).join('')}</div>` : ''}
<p class="small">강화 단계마다 무기 공격력이 올라요: +1~+5 각 3%, +6~+8 각 4%, +9 6%, +10 7% (최대 +40%). 합성하면 두 재료 중 높은 강화의 절반이 남아요.</p>`,
null, `<span class="small" style="color:#ffd65c;white-space:nowrap">💰 ${ECON.fmt(ECON.gold())}</span>`);
bindTabs(); bindWStoneBuy(() => renderWEnh());
const el = $('#elist'); if (el) el.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; sfx('ui'); fE = CH.inv.find(x => x.u === +b.dataset.u); renderWEnh(); };
$('#b-wenh').onclick = () => {
if (!fE) return;
const btn = $('#b-wenh'); btn.disabled = true; $('#fire').classList.add('hit'); sfx('merge');
setTimeout(() => {
const r = WE.tryUp(fE);
if (r === 'ok') { sfx('level'); toast(`✨ 강화 성공! ${itemName(fE)}`); if ((fE.e | 0) >= 6) log(`💎 ${itemName(fE)} 강화 성공!`, 'gold'); }
else if (r === 'fail') { sfx('hit'); toast('강화 실패… 강화석만 사라졌어요'); }
refreshHudStatic(); renderWEnh(r);
}, 700);
};
}
function openForge() {
  if (!W.isPlaza) {
    openSheet('합성 화로', `<div class="card" style="align-items:center;text-align:center"><div class="title" style="font-size:22px">합성 화로는 광장에 있어요</div>
      <p class="small">이너피스 광장의 화로 앞에서 무기를 합칠 수 있어요. 지금 바로 돌아갈까요?</p>
      <button class="btn pri" id="b-home" style="width:100%">🏛️ 광장으로 귀환</button></div>`);
    $('#b-home').onclick = () => { closeSheet(); enterArea('plaza', [PLAZA.forge.x + 60, PLAZA.forge.y + 40]); };
    return;
  }
fA = null; fB = null; fTab === 'e' ? renderWEnh() : renderForge();
}
function renderForge(result) {
  const pairs = CH.inv.filter(a => CH.inv.some(b => mergeResult(a, b)));
  const list = fA ? CH.inv.filter(b => mergeResult(fA, b)) : pairs;
  const res = fA && fB ? mergeResult(fA, fB) : null;
  let prev = '';
  if (res) {
    const tmp = { type: fA.type, g: res.g, i: res.i, o: mergeOpts(fA, fB) }, gg = GRADES[res.g], [lo, hi] = itemAtk(tmp);
    prev = `<div class="card" style="border-color:${gg.color};box-shadow:0 0 16px ${gg.glow}">
      <div class="small" style="color:${gg.color}">결과 미리보기 · ${gg.name}${res.g === 'l' ? '' : ' ' + ROMAN[res.i]}</div>
      <div class="title" style="font-size:22px;color:${gg.color}">${esc(itemName(tmp))}</div>
      <div class="small">요구 Lv ${reqLevel(res.g, res.i)} · 공격력 <b style="color:#e3eaf5">${lo} ~ ${hi}</b></div>
      <div><div class="small">옵션이 모두 모여요 · 같은 옵션은 더해져요</div>${optRows(tmp.o)}</div></div>`;
  }
  const slot = (it, n) => it ? `<button class="fslot" data-clear="${n}" style="border:2px solid ${GRADES[it.g].color}">${weaponIcon(it.type, GRADES[it.g].color, 28)}<span>${esc(itemName(it))}</span></button>` : `<div class="fslot"><span class="small">${n === 1 ? '첫 번째' : '두 번째'} 재료</span></div>`;
  const matCard = it => {
    const g = GRADES[it.g], [lo, hi] = itemAtk(it);
    const rows = Object.keys(it.o).length ? OPTS.filter(d => it.o[d.k]).map(d => `<div style="display:flex;justify-content:space-between;font-size:11.5px"><span>${d.n}</span><b style="color:#9fd4ff">+${it.o[d.k]}${d.stat ? '' : '%'}</b></div>`).join('') : '<div class="small">옵션 없음</div>';
    return `<div class="plate" style="flex:1;padding:8px;border-color:${g.color}"><div style="font-size:12.5px;font-weight:700;color:${g.color};line-height:1.25">${esc(itemName(it))}</div><div class="small" style="margin-bottom:4px">${it.g === 'n' ? it.i + '차' : gradeLabel(it)} · 공격 ${lo}~${hi}</div>${rows}</div>`;
  };
  const mats = fA ? `<div class="row" style="align-items:stretch;margin-top:10px">${matCard(fA)}${fB ? matCard(fB) : '<div class="plate small" style="flex:1;padding:8px;display:flex;align-items:center;justify-content:center;text-align:center">아래에서 짝을 고르면 여기에 옵션이 보여요</div>'}</div>` : '';
openSheet('합성 화로', `${forgeTabs()}
<div class="forge-fire" id="fire">${slot(fA, 1)}<span style="font-size:24px">+</span>${slot(fB, 2)}</div>
    ${mats}
    ${result ? `<div class="card" style="margin-top:10px;border-color:${GRADES[result.g].color};box-shadow:0 0 24px ${GRADES[result.g].glow};text-align:center"><div class="small">합성 성공!</div><div class="title" style="font-size:26px;color:${GRADES[result.g].color}">${esc(itemName(result))}</div><div class="small">${GRADES[result.g].name} · 옵션 ${Object.keys(result.o).length}줄 · 가방에 넣었어요</div></div>` : ''}
    <div style="margin-top:10px">${prev}</div>
    <div class="row" style="justify-content:space-between;margin:12px 0 6px"><b style="font-size:13px">${fA ? '짝이 되는 무기' : '합성할 수 있는 무기'}</b><span class="small">${list.length}개</span></div>
    ${list.length ? `<div class="grid5" id="flist">${list.map(it => cellHtml(it, (fA && it.u === fA.u) || (fB && it.u === fB.u) ? 'pick' : '')).join('')}</div>`
      : `<div class="plate small" style="padding:12px">${fA ? '가방에 짝이 되는 무기가 없어요.' : '아직 합칠 수 있는 짝이 없어요. 1차+2차, 3차+4차처럼 같은 종류의 짝을 모아 보세요.'}</div>`}
    <button class="btn gold" id="b-hammer" style="width:100%;height:56px;margin-top:14px;font-size:17px" ${res ? '' : 'disabled'}>🔨 망치질 시작</button>`,
    null, `<button class="btn" id="b-codex" style="min-height:40px;padding:0 10px;border-color:var(--ice);color:var(--ice);font-size:13px">📖 도감</button>`);
bindTabs();
$('#b-codex').onclick = () => { sfx('ui'); openCodex(() => renderForge()); };
  const fl = $('#flist'); if (fl) fl.onclick = e => {
    const b = e.target.closest('[data-u]'); if (!b) return; sfx('ui');
    const it = CH.inv.find(x => x.u === +b.dataset.u);
    if (!fA || (fA && fB)) { fA = it; fB = null; } else if (it.u === fA.u) { fA = null; } else fB = it;
    renderForge();
  };
  document.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => { if (b.dataset.clear === '1') { fA = null; fB = null; } else fB = null; renderForge(); });
  $('#b-hammer').onclick = () => {
    if (!res) return;
    const btn = $('#b-hammer'); btn.disabled = true; $('#fire').classList.add('hit'); sfx('merge');
    setTimeout(() => {
      const out = makeItem(CH, fA.type, res.g, res.i, mergeOpts(fA, fB));
if (fA.fav || fB.fav) out.fav = 1;
const ke = Math.floor(Math.max(fA.e | 0, fB.e | 0) / 2); if (ke) out.e = ke;
      const wasEq = CH.equip === fA.u || CH.equip === fB.u;
      CH.inv = CH.inv.filter(x => x.u !== fA.u && x.u !== fB.u); CH.inv.push(out); codexMark(CH, out);
      if (wasEq) { if (canEquip(CH, out)) CH.equip = out.u; else { const alt = CH.inv.filter(x => canEquip(CH, x)).sort((a, b) => itemAtk(b)[1] - itemAtk(a)[1])[0]; CH.equip = alt ? alt.u : 0; } }
      refreshStats(); saveStore();
      log(`🔨 합성 성공 · ${itemName(out)} (${GRADES[out.g].name})`, out.g === 'l' ? 'gold' : 'cyan');
      if (out.g === 'u' || out.g === 'l') sfx('boss');
      fA = null; fB = null; renderForge(out);
    }, 900);
  };
}

/* codex */
function openCodex(back) {
  const type = JOBS[CH.job].weapon, Wd = WEAPONS[type];
  const rows = [];
  const add = (g, i, d, mat) => { const got = CH.codex[type + ':' + g + ':' + i]; rows.push({ g, i, d, mat, got }); };
  Wd.n.forEach((d, k) => add('n', k + 1, d)); Wd.r.forEach((d, k) => add('r', k + 1, d, `${2 * k + 1}차+${2 * k + 2}차`));
  Wd.u.forEach((d, k) => add('u', k + 1, d, k ? '레어 Ⅲ+Ⅳ' : '레어 Ⅰ+Ⅱ')); add('l', 1, Wd.l[0], '유니크 Ⅰ+Ⅱ');
  const got = rows.filter(r => r.got).length;
  const sec = (g, label, note) => `<div class="row" style="justify-content:space-between;margin:12px 0 4px"><b class="title" style="font-size:17px;color:${GRADES[g].color}">${label}</b><span class="small">${note}</span></div>` +
    rows.filter(r => r.g === g).map(r => `<div class="row" style="height:40px;padding:0 10px;margin-bottom:4px;border:2px solid ${GRADES[g].color};background:${g === 'l' ? 'linear-gradient(#2a2210,#161208)' : 'var(--ink2)'};opacity:${r.got ? 1 : .45}">
      <b style="flex:1;font-size:13px;color:${g === 'n' ? '#fff' : GRADES[g].color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g === 'n' ? r.i + '차 ' : ''}${esc(r.d[0])}</b>
      <span class="small">${r.mat || 'Lv ' + reqLevel(g, r.i)}</span><span style="width:70px;text-align:right;font-size:12px">${r.d[1]} ~ ${r.d[2]}</span>
      <span style="width:42px;text-align:right;font-size:10px;font-weight:700;color:${r.got ? '#7ee0ff' : '#93a3b8'}">${r.got ? '✓ 모음' : '미획득'}</span></div>`).join('');
  openSheet('무기 도감', `
    <div class="row" style="justify-content:space-between"><span class="small">${JOBS[CH.job].name} · ${WTYPES[type].name}</span><b>${got} / ${rows.length}</b></div>
    <div class="bar" style="height:8px;margin:6px 0"><i style="width:${got / rows.length * 100}%;background:var(--ice)"></i></div>
    ${sec('n', '일반', '1 ~ 8차 · 몬스터 드랍')}${sec('r', '레어', '일반 2개 합성')}${sec('u', '유니크', '레어 2개 합성')}${sec('l', '레전드', '유니크 2개 합성')}
    <div class="row" style="justify-content:space-between;margin:12px 0 4px"><b class="title" style="font-size:17px;color:#ffb4e6">악세사리</b><span class="small">시련의 던전 보스 · ${ACC_DROP}%</span></div>
    ${ACC_KEYS.map(k => { const d = ACCS[k], got = CH.codex['acc:' + k], m = OPT_BY_KEY[d.main[0]]; return `<div class="row" style="height:40px;padding:0 10px;margin-bottom:4px;gap:8px;border:2px solid ${d.color};background:var(--ink2);opacity:${got ? 1 : .45}">
      ${accIcon(k, 20)}<b style="flex:1;font-size:13px;color:${d.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.name)}</b>
      <span class="small">${m.n} +${d.main[1]}~${d.main[2]}${m.stat ? '' : '%'}</span>
      <span style="width:42px;text-align:right;font-size:10px;font-weight:700;color:${got ? '#7ee0ff' : '#93a3b8'}">${got ? '✓ 모음' : '미획득'}</span></div>`; }).join('')}`, back || closeSheet);
}

/* stats */
function openStats() {
  const j = JOBS[CH.job];
  const rows = Object.keys(STAT_NAMES).map(k => {
    const base = j.stats[k] + CH.alloc[k], opt = S[k] - base;
    return `<div class="stat"><b style="width:44px">${STAT_NAMES[k]}</b><span style="flex:1;font-size:18px;font-weight:900;${j.main.includes(k) ? 'color:#7ee0ff' : ''}">${S[k]}</span>
      <span class="small">${opt ? `장비 +${opt}` : ''}</span><button class="plus" data-k="${k}" ${CH.pts ? '' : 'disabled'} aria-label="${STAT_NAMES[k]} 올리기">+</button></div>`;
  }).join('');
  const help = { str: '힘 · 검사·격투가 공격력', dex: '민첩 · 궁수·격투가 공격력, 공격 속도', vit: '체력 · 최대 HP', int: '지능 · 마법사 공격력, 최대 MP', luk: '행운 · 치명타, 드랍 확률' };
  openSheet('스탯', `
    <div class="row" style="justify-content:space-between;margin-bottom:8px"><span>남은 포인트 <b style="color:var(--gold);font-size:20px">${CH.pts}</b></span>
      <button class="btn" id="b-autopts" ${CH.pts ? '' : 'disabled'} style="min-height:40px">주 스탯에 모두</button></div>
    <div style="display:flex;flex-direction:column;gap:6px">${rows}</div>
    <div class="card" style="margin-top:12px">
      <div class="kv"><span>공격력</span><b>${Math.round(S.lo)} ~ ${Math.round(S.hi)}</b></div>
      <div class="kv"><span>공격 간격</span><b>${attackInterval().toFixed(2)}초</b></div>
      <div class="kv"><span>치명타 확률 · 피해</span><b>${S.crit.toFixed(1)}% · ${S.critd}%</b></div>
      <div class="kv"><span>최대 HP · MP</span><b>${S.hpMax} · ${S.mpMax}</b></div>
      <div class="kv"><span>스킬 레벨</span><b>${F.skillLv(CH.lv)}</b></div>
      <div class="kv"><span>처치한 몬스터</span><b>${CH.kills || 0}</b></div>
    </div>
    <p class="small">${Object.values(help).join('<br>')}</p>`);
  document.querySelectorAll('.plus').forEach(b => b.onclick = () => { if (CH.pts <= 0) return; CH.alloc[b.dataset.k]++; CH.pts--; refreshStats(); sfx('ui'); saveStore(); openStats(); });
  $('#b-autopts').onclick = () => { const m = j.main; let i = 0; while (CH.pts > 0) { CH.alloc[m[i++ % m.length]]++; CH.pts--; } refreshStats(); saveStore(); sfx('level'); openStats(); };
}

/* world map + portal chooser */
function bossState(a) {
  if (!a.boss) return '';
  const t = bossNext[a.id];
  if (t && t > NOW) { const s = Math.ceil(t - NOW); return `<span style="color:#93a3b8">👑 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} 뒤</span>`; }
  return `<span style="color:var(--gold)">👑 ${BOSSES[a.boss].name} 출현 중</span>`;
}
function areaBtn(a) {
  const here = W && W.id === a.id;
  return `<button class="area" data-go="${a.id}" style="${here ? 'border-color:var(--ice)' : ''}"><b style="font-size:14px">${esc(a.name)}${here ? ' · 여기' : ''}</b>
    <span class="small">Lv ${a.lv[0]}~${a.lv[1]} · ${a.tiers[0] === a.tiers[1] ? a.tiers[0] : a.tiers[0] + '~' + a.tiers[1]}차 드랍</span><span style="font-size:11px">${bossState(a)}</span></button>`;
}
function openWorldMap() {
  const order = ['spire', 'canyon', 'snow', 'forest'];
  openSheet('월드맵', `
    <p class="small" style="margin-top:0">구역을 누르면 바로 이동해요. 모든 구역이 처음부터 열려 있고, 권장 레벨은 안내예요.</p>
    <div style="display:flex;flex-direction:column;gap:8px">
    ${order.map(id => { const z = ZONES.find(z => z.id === id); return `<div class="zone" style="border-color:${z.color}55"><b style="color:${z.color}">${z.emoji} ${z.name} <span class="small">· ${z.dir}쪽</span></b><div class="row">${z.areas.map(areaBtn).join('')}</div></div>`; }).join('')}
    <div class="zone" style="border-color:#b48cff88;background:linear-gradient(#1e1830,#111824)"><b style="color:#b48cff">⚔️ 시련의 던전 <span class="small">· 광장 북서쪽</span></b>
      <button class="area" data-go="dg" style="${W && W.id === 'dg' ? 'border-color:var(--ice)' : 'border-color:#b48cff'}"><b style="font-size:14px">보스의 방${W && W.id === 'dg' ? ' · 여기' : ''}</b>
      <span class="small">권장 Lv ${DUNGEON.minLv}+ · 보스 4종 모두 Lv ${DUNGEON.bossLv} · 5~8차 무기 확정</span><span style="font-size:11px;color:#ffd65c">👑 쓰러지면 3분 뒤 다시 · 💍 악세사리 ${ACC_DROP}% 드랍</span></button></div>
    </div>
    <button class="btn pri" id="b-plaza" style="width:100%;margin-top:12px" ${W && W.isPlaza ? 'disabled' : ''}>🏛️ 이너피스 광장으로 귀환</button>
    ${friendList()}`);
  bindGo();
  document.querySelectorAll('[data-warp]').forEach(b => b.onclick = () => { const o = MP.others[b.dataset.warp]; if (!o) return; sfx('ui'); closeSheet(); enterArea(o.area, [o.x + 24, o.y]); toast(o.name + ' 옆으로 왔어요'); });
  const p = $('#b-plaza'); if (p) p.onclick = () => { closeSheet(); enterArea('plaza'); };
}
function friendList() {
  if (!MP.on) return '<p class="small">지금은 혼자 하기 모드예요. 서버에 연결되면 같이 하는 친구가 여기에 보여요.</p>';
  const ks = Object.keys(MP.others).filter(k => MP.now() - (MP.others[k].t || 0) < 20000);
  return `<div class="row" style="justify-content:space-between;margin:16px 0 6px"><b>같이 접속한 친구</b><span class="small">${ks.length}명</span></div>` +
    (ks.length ? ks.map(k => { const o = MP.others[k]; return `<div class="row plate" style="padding:8px 10px;margin-bottom:6px"><div style="flex:1"><b>${esc(o.name)}</b> <span class="small">${JOBS[o.job] ? JOBS[o.job].name : ''} · Lv ${o.lv}</span><div class="small">${esc(areaLabel(o.area))}</div></div><button class="btn pri" data-warp="${k}" style="min-height:40px">친구에게 가기</button></div>`; }).join('')
      : '<div class="plate small" style="padding:12px">아직 아무도 없어요. 게임 링크를 친구에게 보내 보세요!</div>');
}
function bindGo() { document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { sfx('ui'); const id = b.dataset.go; closeSheet(); if (!W || W.id !== id) enterArea(id); }); }
window.openPortalChooser = function (zoneId) {
  const z = ZONES.find(z => z.id === zoneId);
  openSheet(z.emoji + ' ' + z.name, `<p class="small" style="margin-top:0">어디로 갈까요?</p><div style="display:flex;flex-direction:column;gap:8px">${z.areas.map(areaBtn).join('')}</div>`);
  bindGo();
};

/* menu */
function openMenu() {
  openSheet('메뉴', `
    <div style="display:flex;flex-direction:column;gap:8px">
      <button class="btn" id="m-sound">${store.sound ? '🔊 효과음 켜짐' : '🔇 효과음 꺼짐'}</button>
      <button class="btn" id="m-codex">📖 무기 도감</button>
      <button class="btn" id="m-enh">💎 스킬 강화 (강화석 ${ENH.stones()}개)</button>
      ${PET.has() ? `<button class="btn" id="m-pet">🐾 펫 옵션 (옵션석 ${PETOPT.stones()}개)</button>` : ''}
    <button class="btn" id="m-save">💾 지금 저장하기</button>
      <button class="btn" id="m-char">캐릭터 고르기로</button>
      ${ACCT.key ? '<button class="btn" id="m-out">로그아웃</button>' : ''}
    </div>
    <div class="card" style="margin-top:14px"><b>조작</b>
      <div class="small">왼쪽 아래를 누른 채 끌면 이동 · 공격 버튼을 누르고 있으면 가까운 몬스터를 공격 · 스킬은 오른쪽 작은 버튼 · AUTO는 자동 사냥 (조이스틱을 만지면 바로 수동으로)<br>키보드: 방향키/WASD 이동 · 스페이스 공격 · 1 2 3 스킬 · 4 5 물약 · Q 자동 사냥</div>
      <b>같이 하기</b><div class="small">같은 지역에 있는 친구가 화면에 보이고, 💬 버튼(또는 엔터)으로 채팅해요. 같은 사냥터의 몬스터와 보스는 같이 잡고, 1% 이상 때린 사람은 각자 경험치와 드랍을 받아요. 줍줍 펫(광장 상점)이 있으면 주변 드랍을 알아서 주워 와요. ${ACCT.key ? '캐릭터와 가방은 계정(' + esc(ACCT.id) + ')에 저장돼서 다른 기기에서도 이어서 해요.' : '지금은 이 기기에만 저장돼요.'}</div></div>`);
  $('#m-sound').onclick = () => { store.sound = !store.sound; saveStore(); openMenu(); };
  $('#m-codex').onclick = () => openCodex(openMenu);
  $('#m-enh').onclick = () => openEnhance(openMenu);
  const mp = $('#m-pet'); if (mp) mp.onclick = () => openPetOpt(openMenu);
  $('#m-save').onclick = () => { const ok = saveStore(); ACCT.flush(); toast(ok ? (ACCT.key ? '계정에 저장했어요' : '이 기기에 저장했어요') : '이 브라우저에선 저장이 안 돼요'); };
  const mo = $('#m-out'); if (mo) mo.onclick = () => { MP.leave(); saveStore(); ACCT.flush(); running = false; closeSheet(); setAuto(false, true); CH = null; ACCT.logout(); titleLogin('로그아웃했어요'); show('s-title'); };
  $('#m-char').onclick = () => { MP.leave(); saveStore(); running = false; closeSheet(); setAuto(false, true); CH = null; renderSelect(); show('s-select'); };
}
}
