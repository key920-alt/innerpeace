'use strict';
/* ====================================================================================
12/14 매크로 감지 2탄 (h.js 다음에 로드)
==================================================================================== */
/* 12/14 추가 ① 자동 조종 브라우저(navigator.webdriver) → 광장 밖으로 나가면 계속 광장으로
   ② PC 순간이동 클릭: 직전 클릭과 10px 이상 떨어졌는데 그 사이 커서 이동 기록이 2번 미만 → 최근 20번 중 18번 이상이면 적발 */
MACRO.mv = 0; MACRO.hist = []; MACRO.why = '';
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') MACRO.mv++; }, { capture: true, passive: true });
document.addEventListener('pointerdown', e => {
  if (!CH || !running) return;
  if (e.isTrusted === false) { macroCaught('synthetic'); return; }
  if (e.pointerType !== 'mouse') return;
  const far = Math.hypot(e.clientX - (MACRO.tx ?? -999), e.clientY - (MACRO.ty ?? -999)) > 10;
  if (far) {
    MACRO.hist.push(MACRO.mv < 2 ? 1 : 0);
    if (MACRO.hist.length > 20) MACRO.hist.shift();
    if (MACRO.hist.length >= 20 && MACRO.hist.reduce((a, b) => a + b, 0) >= 18) { MACRO.hist = []; macroCaught('teleport'); }
  }
  MACRO.tx = e.clientX; MACRO.ty = e.clientY; MACRO.mv = 0;
}, { capture: true, passive: true });
setInterval(() => {
  try { if (navigator.webdriver === true && CH && running && W && W.id !== 'plaza') macroCaught('webdriver'); } catch (e) {}
}, 3000);
function macroCaught(why) {
  const now = Date.now(); if (now - MACRO.last < 5000) return; MACRO.last = now;
  MACRO.why = why || 'pixel';
  try { macBan(MACRO.why); } catch (e) {}
  try { closeSheetG(); } catch (e) {}
  try { enterArea('plaza', [300, 560]); } catch (e) {}
  try { setAuto(false); } catch (e) {}
  if (now - (MACRO.said || 0) < 600000) return;
  MACRO.said = now;
  sysSay(`📢 ${CH.name}님이 매크로 사용으로 광장으로 이동합니다`);
  if (MP.on && MP.db) {
    const who = ACCT.key ? 'a' + ACCT.key.slice(0, 16) : 'p' + (MP.pid || 'solo');
    try { MP.db.ref('macro/' + who).push({ n: CH.name, lv: CH.lv | 0, why: MACRO.why, t: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); } catch (e) {}
  }
}
/* ====================================================================================
12/14 ✦ 신화 무기 (9차): 레전드 위 최상위 등급
  승급: 쓰던 레전드(강화·옵션 유지) + 제물 레전드 + 신화 재료 4종 각 100 + 무기 강화석 100 + 100만 골드
  강화: +10까지는 원래 화로 강화, +11~15는 여기서 · 1회 신화 재료 4종 각 5 + 강화석 10 · 실패하면 한 단계 하락
  고유 효과: 검사 10% 주변 베기 · 격투가 5타마다 강타 · 궁수 10% 화살 추가 · 마법사 스킬 쿨 -10%
==================================================================================== */
const MYTH = {
  MATS: [['shard', '🌌'], ['core', '🌋'], ['pearl', '🌊'], ['dust', '✨']],
  NEED: 100, STONES: 100, GOLD: 1000000, UP_MAT: 5, UP_ST: 10, MAX: 15,
  STEP: [6, 6, 7, 8, 10], RATES: [30, 20, 15, 10, 5],
  NAMES: { bow: '창공신궁 아스라', sword: '태초검 그라운델', knuckle: '천신권 바르가스', staff: '창세장 오르비스' },
  FX: { sword: '10% 확률로 주변 적까지 함께 베기', fighter: '5타마다 추가 강타 (×1.5)', archer: '10% 확률로 화살 1발 추가', mage: '스킬 쿨타임 추가 -10%' },
  main: 0, sac: 0, arm: false, tab: 'up', pick: 0, hits: 0, busy: false,
  pct(n) { let t = 0; for (let i = 10; i < n; i++) t += this.STEP[i - 10]; return t; },
};
GRADES.m = { name: '신화', color: '#c77dff', glow: 'rgba(199,125,255,.9)' };
for (const t in WEAPONS) {
  const l = WEAPONS[t].l[0], d = [MYTH.NAMES[t] || '신화 ' + l[0], Math.round(l[1] * 1.4), Math.round(l[2] * 1.4)];
  WEAPONS[t].m = [d, d];
}
{
  const baseLabel = gradeLabel; gradeLabel = it => it && it.g === 'm' ? '신화' : baseLabel(it);
  const baseAtk = itemAtk;
  itemAtk = it => {
    const n = it ? it.e | 0 : 0;
    if (n <= 10) return baseAtk(it);
    const r = baseAtk({ ...it, e: 10 }), f = (140 + MYTH.pct(n)) / 140;
    return [Math.round(r[0] * f), Math.round(r[1] * f)];
  };
}
const wOpts = it => { const l = OPTS.filter(o => it.o && it.o[o.k] != null).map(o => `${o.n} +${it.o[o.k]}${o.stat ? '' : '%'}`); return l.length ? l.join(' · ') : '옵션 없음'; };
const myMats = () => { const m = mats(); return MYTH.MATS.map(([k]) => m[k] | 0); };
const mythOn = () => { const w = CH && equipped(CH); return w && w.g === 'm' && w.type === JOBS[CH.job].weapon ? w : null; };
/* unique effects */
{
  const baseBA = basicAttack;
  basicAttack = t => {
    baseBA(t);
    if (!t || !mythOn()) return;
    const job = CH.job;
    try {
      if (job === 'sword' && Math.random() < 0.1) {
        W.mobs.filter(m => m !== t && !m.dead && Math.hypot(m.x - t.x, m.y - t.y) < 90).slice(0, 6).forEach(m => { addFx('slash', m.x, m.y - 18, { a: Math.atan2(m.y - P.y, m.x - P.x), big: true, dur: 0.26 }); hitMob(m, 0.8); });
        addFx('spark', t.x, t.y - 16, { crit: true });
      } else if (job === 'fighter' && ++MYTH.hits % 5 === 0) {
        setTimeout(() => { if (t.dead || !P || P.dead) return; addFx('slash', t.x, t.y - 18, { a: Math.atan2(t.y - P.y, t.x - P.x), fist: true, big: true, dur: 0.3 }); hitMob(t, 1.5); shake(4, 0.1); }, 120);
      } else if (job === 'archer' && Math.random() < 0.1) {
        const a = Math.atan2(t.y - 20 - (P.y - 22), t.x - P.x);
        setTimeout(() => { if (t.dead) return; W.projs.push({ kind: 'arrow', x: P.x, y: P.y - 22, a: a + 0.06, sp: 460, target: t, mult: 1, life: 1.2 }); try { sfx('bow'); } catch (e) {} }, 90);
      }
    } catch (e) {}
  };
  const baseUse = useSkill;
  useSkill = i => {
    const before = P && P.cds ? P.cds[i] : 0;
    baseUse(i);
    if (CH && CH.job === 'mage' && mythOn() && P && P.cds && P.cds[i] > before) P.cds[i] *= 0.9;
  };
}
/* forge: a ✦ 신화 tab, bag cells show ✦, item sheet drops the merge-partner line */
const mythNames = () => Object.values(WEAPONS).map(w => w.m[0][0]);
new MutationObserver(() => {
  const body = document.querySelector('#sh-body'); if (!body || !CH) return;
  const t = document.querySelector('#sh-title').textContent;
  if (t === '합성 화로' && !body.querySelector('#ftab-myth')) {
    const tabs = body.querySelector('[data-ftab]');
    if (tabs) {
      const b = document.createElement('button');
      b.className = 'btn'; b.id = 'ftab-myth'; b.style.cssText = 'flex:1;min-height:42px;color:#c77dff;border-color:#c77dff'; b.textContent = '✦ 신화';
      b.onclick = () => { try { sfx('ui'); } catch (e) {} MYTH.arm = false; openMyth(); };
      tabs.parentElement.appendChild(b);
    }
  }
  body.querySelectorAll('.cell[data-u]').forEach(c => {
    const it = CH.inv.find(x => x.u === +c.dataset.u);
    if (it && it.g === 'm') { const tl = c.querySelector('.tl'); if (tl && tl.textContent !== '✦') tl.textContent = '✦'; }
  });
  body.querySelectorAll('div').forEach(d => {
    if (d.querySelector('div,button') || !d.innerHTML.includes('NaN%')) return;
    d.innerHTML = d.innerHTML.replace(/\+(\d+)<\/b> \(공격력 \+NaN%\)( · <b[^>]*>★ 최대 강화<\/b>)?/, (x, n) => `+${n}</b> (공격력 +${40 + MYTH.pct(+n)}%) · <b style="color:#c77dff">+11~15는 ✦ 신화 탭에서</b>`);
  });
  const names = mythNames();
  body.querySelectorAll('div').forEach(d => { if (d.textContent.startsWith('짝 ') && d.querySelector('b') && names.includes(d.querySelector('b').textContent)) d.remove(); });
}).observe(document.querySelector('#sh-body'), { childList: true, subtree: true });

function openMyth() {
  if (!CH) return;
  const tabs = `<div class="row" style="gap:6px;margin-bottom:10px">${[['up', '✦ 신화 승급'], ['enh', '✦ 신화 강화 +11~15']].map(([k, n]) => `<button class="btn${MYTH.tab === k ? ' pri' : ''}" data-mtab="${k}" style="flex:1;min-height:42px">${n}</button>`).join('')}</div>`;
  const have = myMats(), st = store.wstones | 0, gold = ECON.gold();
  const matRow = (need, stNeed, gNeed) => `<div class="plate" style="padding:8px 10px;font-size:13px;display:grid;grid-template-columns:1fr 1fr;gap:4px 10px">
${MYTH.MATS.map(([k, ic], i) => `<span>${ic} ${MATS[k]} <b style="color:${have[i] >= need ? '#9fe8a8' : '#ff8a8a'}">${have[i]}</b> / ${need}</span>`).join('')}
<span>🔷 무기 강화석 <b style="color:${st >= stNeed ? '#9fe8a8' : '#ff8a8a'}">${st}</b> / ${stNeed}</span>${gNeed ? `<span>💰 <b style="color:${gold >= gNeed ? '#9fe8a8' : '#ff8a8a'}">${fmtG(gold)}</b> / ${fmtG(gNeed)}</span>` : ''}</div>`;
  const wCell = (it, on, tag) => { const g = GRADES[it.g], [lo, hi] = itemAtk(it);
    return `<button data-mu="${it.u}" style="display:flex;gap:8px;align-items:center;padding:6px 8px;text-align:left;background:${on ? '#241a3a' : 'var(--ink2)'};border:2px solid ${on ? '#c77dff' : g.color + '99'}">${weaponIcon(it.type, g.color, 26)}<span style="flex:1;min-width:0"><b style="display:block;font-size:13px;color:${g.color}">${escH(itemName(it))}${it.u === CH.equip ? ' <span style="color:var(--ice)">· 장착</span>' : ''}${tag ? ` <span style="color:#c77dff">· ${tag}</span>` : ''}</b><span class="small">공격력 ${lo}~${hi}</span><span style="display:block;font-size:11.5px;line-height:1.35;color:#9fd4ff">${wOpts(it)}</span></span></button>`; };
  let body;
  if (MYTH.tab === 'up') {
    const legs = CH.inv.filter(x => x.g === 'l');
    if (!legs.some(x => x.u === MYTH.main)) MYTH.main = 0;
    if (!legs.some(x => x.u === MYTH.sac) || MYTH.sac === MYTH.main) MYTH.sac = 0;
    const main = legs.find(x => x.u === MYTH.main), sac = legs.find(x => x.u === MYTH.sac);
    const ok = main && sac && have.every(v => v >= MYTH.NEED) && st >= MYTH.STONES && gold >= MYTH.GOLD;
    const box = (it, label) => it ? `<button data-mout="${it.u}" class="plate" style="flex:1;min-height:70px;padding:6px;text-align:left;border-color:#c77dff"><div class="small">${label}</div><b style="font-size:12.5px;color:${GRADES.l.color}">${escH(itemName(it))}</b><div style="font-size:11px;line-height:1.35;color:#9fd4ff;margin-top:2px">${wOpts(it)}</div><div class="small">${label === '제물' ? '옵션도 함께 사라져요 · ' : '이 옵션이 그대로 남아요 · '}눌러서 빼기</div></button>`
      : `<div class="plate" style="flex:1;min-height:70px;padding:6px;display:flex;align-items:center;justify-content:center;border-style:dashed"><span class="small">${label} · 비어 있음</span></div>`;
    const res = main ? (() => { const r = { ...main, g: 'm', i: 1 }, [lo, hi] = itemAtk(r); return `<div class="small" style="text-align:center;margin-top:6px">결과 → <b style="color:#c77dff">${escH(itemName(r))}</b> · 공격력 <b>${lo}~${hi}</b> · 옵션 그대로</div>`; })() : '';
    body = `<div class="card" style="gap:6px;border-color:#c77dff;box-shadow:0 0 14px rgba(199,125,255,.5);background:linear-gradient(#241a3a,#120c1c)">
<b style="font-size:14px;color:#e6ccff">✦ 레전드 두 자루를 하나로 녹여 신화 무기를 만들어요</b>
<div class="small">주 무기의 <b>강화 수치와 옵션은 그대로</b> 남고, 공격력은 레전드의 ×1.4가 돼요. 제물 레전드는 사라져요(제물의 강화는 상관없어요). 직업 고유 효과: <b style="color:#e6ccff">${MYTH.FX[CH.job]}</b></div></div>
<div class="row" style="gap:6px;margin-top:8px">${box(main, '주 무기')}${box(sac, '제물')}</div>${res}
<div style="margin-top:8px">${matRow(MYTH.NEED, MYTH.STONES, MYTH.GOLD)}</div>
<button class="btn gold" id="m-go" style="width:100%;min-height:56px;margin-top:8px;font-size:16px;${MYTH.arm ? 'background:linear-gradient(#d08aff,#7a3ac8);border-color:#e6ccff;color:#fff' : ''}" ${ok ? '' : 'disabled'}>${!main || !sac ? `레전드를 넣어 주세요 (${(main ? 1 : 0) + (sac ? 1 : 0)}/2)` : !ok ? '재료가 부족해요' : MYTH.arm ? '⚠️ 한 번 더 누르면 제물 레전드와 재료가 사라져요' : '✦ 신화 승급'}</button>
<div class="row" style="justify-content:space-between;margin:12px 0 6px"><b style="font-size:13px">가방의 레전드</b><span class="small">처음 누른 게 주 무기, 다음이 제물</span></div>
<div style="display:flex;flex-direction:column;gap:6px">${legs.length ? legs.map(it => wCell(it, it.u === MYTH.main || it.u === MYTH.sac, it.u === MYTH.main ? '주 무기' : it.u === MYTH.sac ? '제물' : '')).join('') : '<div class="plate small" style="padding:12px">가방에 레전드 무기가 없어요.</div>'}</div>`;
  } else {
    const myths = CH.inv.filter(x => x.g === 'm');
    if (!myths.some(x => x.u === MYTH.pick)) MYTH.pick = (myths.find(x => x.u === CH.equip) || myths[0] || {}).u || 0;
    const it = myths.find(x => x.u === MYTH.pick);
    let top = '<div class="plate small" style="padding:12px">신화 무기가 없어요. 먼저 승급해 주세요.</div>', can = false;
    if (it) {
      const n = it.e | 0, [lo, hi] = itemAtk(it), max = n >= MYTH.MAX, low = n < 10;
      let nxt = '';
      if (!max && !low) { const [nl, nh] = itemAtk({ ...it, e: n + 1 }); nxt = ` → <b style="color:#9fe8a8">${nl}~${nh}</b>`; }
      can = !max && !low && have.every(v => v >= MYTH.UP_MAT) && st >= MYTH.UP_ST;
      top = `<div class="card" id="m-card" style="gap:6px;border-color:#c77dff;box-shadow:0 0 14px rgba(199,125,255,.6)">
<div class="title" style="font-size:20px;color:#c77dff">${escH(itemName(it))}</div>
<div style="font-size:13px">공격력 <b>${lo}~${hi}</b>${nxt}</div>
${low ? `<div style="font-size:13px;color:#ffd65c">+10까지는 💎 강화 탭에서 올려요 (지금 +${n})</div>` : max ? '<div style="font-size:13px;color:#ffd65c">★ 최대 강화 +15</div>'
      : `<div style="font-size:13px">+${n} → <b style="color:#9fe8a8">+${n + 1}</b> · 성공 확률 <b style="color:${MYTH.RATES[n - 10] >= 15 ? '#ffd65c' : '#ff8a8a'}">${MYTH.RATES[n - 10]}%</b></div><div class="small">실패하면 한 단계 떨어져요 (+10 아래로는 안 떨어져요)</div>`}</div>`;
    }
    body = `${top}<div id="m-res"></div>
<div style="margin-top:8px">${matRow(MYTH.UP_MAT, MYTH.UP_ST, 0)}</div>
<button class="btn gold" id="m-enh" style="width:100%;min-height:56px;margin-top:8px;font-size:16px" ${can ? '' : 'disabled'}>${can ? `✦ 신화 강화 · 재료 각 ${MYTH.UP_MAT} + 강화석 ${MYTH.UP_ST}` : !it ? '신화 무기가 없어요' : (it.e | 0) >= MYTH.MAX ? '최대 강화' : (it.e | 0) < 10 ? '+10을 먼저 만들어요' : '재료가 부족해요'}</button>
${myths.length > 1 ? `<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">${myths.map(x => wCell(x, x.u === MYTH.pick, '')).join('')}</div>` : ''}
<p class="small">+11 ${MYTH.STEP[0]}% · +12 ${MYTH.STEP[1]}% · +13 ${MYTH.STEP[2]}% · +14 ${MYTH.STEP[3]}% · +15 ${MYTH.STEP[4]}% 공격력이 더 올라요 (+15면 총 +${40 + MYTH.pct(15)}%). 성공 확률 ${MYTH.RATES.join(' / ')}%.</p>`;
  }
  openSheetG('✦ 신화 무기', tabs + body);
  document.querySelector('#sh-extra').innerHTML = `<span class="small" style="color:#ffd65c;white-space:nowrap">💰 ${fmtG(ECON.gold())}</span>`;
  const re = () => { try { sfx('ui'); } catch (e) {} openMyth(); };
  document.querySelectorAll('[data-mtab]').forEach(b => b.onclick = () => { if (MYTH.busy) return; MYTH.tab = b.dataset.mtab; MYTH.arm = false; re(); });
  document.querySelectorAll('[data-mout]').forEach(b => b.onclick = () => { const u = +b.dataset.mout; if (MYTH.main === u) MYTH.main = 0; if (MYTH.sac === u) MYTH.sac = 0; MYTH.arm = false; re(); });
  document.querySelectorAll('[data-mu]').forEach(b => b.onclick = () => {
    if (MYTH.busy) return;
    const u = +b.dataset.mu;
    if (MYTH.tab === 'enh') { MYTH.pick = u; return re(); }
    MYTH.arm = false;
    if (MYTH.main === u) MYTH.main = 0; else if (MYTH.sac === u) MYTH.sac = 0;
    else if (!MYTH.main) MYTH.main = u;
    else if (!MYTH.sac) { if (u === CH.equip) { toast('장착 중인 무기는 제물로 못 써요'); return; } MYTH.sac = u; }
    re();
  });
  const go = document.querySelector('#m-go'); if (go) go.onclick = mythPromote;
  const en = document.querySelector('#m-enh'); if (en) en.onclick = mythEnhance;
}
function mythPromote() {
  if (MYTH.busy) return;
  const main = CH.inv.find(x => x.u === MYTH.main && x.g === 'l'), sac = CH.inv.find(x => x.u === MYTH.sac && x.g === 'l');
  if (!main || !sac || main === sac || sac.u === CH.equip) return;
  if (!myMats().every(v => v >= MYTH.NEED) || (store.wstones | 0) < MYTH.STONES || ECON.gold() < MYTH.GOLD) return;
  if (!MYTH.arm) { MYTH.arm = true; try { sfx('ui'); } catch (e) {} openMyth(); return; }
  MYTH.arm = false; MYTH.busy = true;
  const m = mats(); MYTH.MATS.forEach(([k]) => { m[k] = (m[k] | 0) - MYTH.NEED; });
  store.wstones = (store.wstones | 0) - MYTH.STONES; ECON.addGold(-MYTH.GOLD);
  CH.inv = CH.inv.filter(x => x.u !== sac.u);
  main.g = 'm'; main.i = 1;
  CH.codex = CH.codex || {}; CH.codex[main.type + ':m:1'] = 1;
  MYTH.main = MYTH.sac = 0; MYTH.pick = main.u;
  refreshStats(); saveStore();
  const btn = document.querySelector('#m-go'); if (btn) { btn.disabled = true; btn.textContent = '✦ 녹이는 중…'; }
  try { sfx('merge'); } catch (e) {}
  setTimeout(() => {
    MYTH.busy = false;
    try { sfx('boss'); } catch (e) {} flashScreen('#c77dff'); shake(8, 0.3);
    log(`✦ 신화 무기 ${itemName(main)} 탄생!`, 'gold');
    sysSay(`✦ ${CH.name}님이 신화 무기 [${WEAPONS[main.type].m[0][0]}]를 탄생시켰어요! 👏👏👏`);
    if (!document.querySelector('#sh-title') || document.querySelector('#sh-title').textContent !== '✦ 신화 무기') return;
    MYTH.tab = 'up'; openMyth();
    const [lo, hi] = itemAtk(main);
    document.querySelector('#sh-body').insertAdjacentHTML('afterbegin', `<div class="card" style="margin-bottom:10px;border-color:#c77dff;box-shadow:0 0 30px #c77dff;text-align:center"><div class="small">✦ 신화 승급 성공!</div><div class="title" style="font-size:24px;color:#c77dff">${escH(itemName(main))}</div><div class="small">공격력 ${lo}~${hi} · ${MYTH.FX[CH.job] && main.type === JOBS[CH.job].weapon ? MYTH.FX[CH.job] : ''}</div></div>`);
    try { refreshHudStatic(); } catch (e) {}
  }, 1400);
}
function mythEnhance() {
  if (MYTH.busy) return;
  const it = CH.inv.find(x => x.u === MYTH.pick && x.g === 'm'); if (!it) return;
  const n = it.e | 0; if (n < 10 || n >= MYTH.MAX) return;
  if (!myMats().every(v => v >= MYTH.UP_MAT) || (store.wstones | 0) < MYTH.UP_ST) return;
  MYTH.busy = true;
  const m = mats(); MYTH.MATS.forEach(([k]) => { m[k] = (m[k] | 0) - MYTH.UP_MAT; });
  store.wstones = (store.wstones | 0) - MYTH.UP_ST;
  const ok = Math.random() * 100 < MYTH.RATES[n - 10];
  it.e = ok ? n + 1 : Math.max(10, n - 1);
  refreshStats(); saveStore();
  const btn = document.querySelector('#m-enh'); if (btn) { btn.disabled = true; btn.textContent = '✦ 두드리는 중…'; }
  try { sfx('merge'); } catch (e) {}
  setTimeout(() => {
    MYTH.busy = false;
    if (ok) { try { sfx('level'); } catch (e) {} flashScreen('#c77dff'); log(`✦ ${itemName(it)} 강화 성공!`, 'gold'); if (it.e >= 13) sysSay(`✦ ${CH.name}님 신화 무기 +${it.e} 강화 성공! 👏👏👏`); }
    else { try { sfx('hit'); } catch (e) {} }
    try { refreshHudStatic(); } catch (e) {}
    if (document.querySelector('#sh-title').textContent !== '✦ 신화 무기') return;
    openMyth();
    const r = document.querySelector('#m-res');
    if (r) r.innerHTML = ok ? `<div class="card" style="margin-top:8px;border-color:#c77dff;box-shadow:0 0 20px #c77dff;text-align:center"><div class="title" style="font-size:22px;color:#c77dff">✦ 강화 성공! +${it.e}</div></div>`
      : `<div class="plate" style="margin-top:8px;text-align:center;color:#ff9a9a">강화 실패… +${n} → +${it.e}${it.e === n ? ' (더 안 떨어져요)' : ''}</div>`;
  }, 800);
}
/* ====================================================================================
12/14 매크로 대응 3탄
  ① 적발 = 10분 동안 그 자리에서 못 움직임(머리 위 타이머), 계정 저장 데이터에 남아 새로고침해도 유지
  ② 광장에 와서 한 걸음도 안 움직이고 5초 넘게 서 있다가 바로 사냥터로 가기를 3번 연속 → 자리비움 확인
  ③ 자리비움 확인: 사냥 시간 30~40분마다 + 의심될 때, 30초 안에 맞는 슬라임을 못 누르면 적발
  ④ 적발 기록은 랭킹 줄(rank/{key}/mc)에 남김 · ⑤ 버전 체크 + 강제 새로고침
==================================================================================== */
const VER = '2026-12-19a';
/* config.json 값 읽기 (j.js가 window.CFG를 채움 · 없거나 잘못되면 기본값) */
const cfgN = (g, k, d) => { const c = window.CFG && CFG[g], v = c && c[k]; return typeof v === 'number' && isFinite(v) && v >= 0 ? v : d; };
const manualGap = () => { const a = cfgN('gm', 'manualMinMin', 8), b = Math.max(a, cfgN('gm', 'manualMaxMin', 12)); return (a + Math.random() * (b - a)) * 60; };
const MAC = { FREEZE: 10, DAY: 864e5, plazaT: 0, moved: false, streak: 0, lastId: null, hunt: 0, next: 0, afk: null, ok: false, tried: false };
const macState = () => { const m = store.mac && typeof store.mac === 'object' ? store.mac : (store.mac = { n: 0, until: 0, t: 0, why: '' }); return m; };
const banLeft = () => Math.max(0, (macState().until || 0) - Date.now());
const fmtClock = ms => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/* 12/14 B안: 적발될 때마다 10분 동안 그 자리에서 못 움직임 (사냥터 입장 금지 단계는 뺌) */
function macBan(why) {
  const m = macState(), now = Date.now();
  if (now - (m.t || 0) > MAC.DAY) m.n = 0;
  m.n = (m.n | 0) + 1; m.t = now; m.why = why;
  m.until = now + MAC.FREEZE * 60000;
  saveStore(); macReport();
  try { setAuto(false); } catch (e) {}
  setTimeout(() => { try { toast(`⛔ 매크로 적발 · ${MAC.FREEZE}분 동안 움직일 수 없어요`); MP.say('⛔ 매크로 패널티 10분'); } catch (e) {} }, 400);
}
/* frozen: no walking, no auto, no travel (only the catch itself may move you to the plaza) */
{
  const baseEnter = enterArea;
  enterArea = (id, at) => {
    if (banLeft() > 0 && (W && W.isPlaza || id !== 'plaza')) {
      try { toast(`⛔ 매크로 패널티 중이에요 · ${fmtClock(banLeft())} 남음`); } catch (e) {}
      if (!W) return baseEnter('plaza');
      return;
    }
    return baseEnter(id, at);
  };
  const baseUpd = updatePlayer;
  updatePlayer = dt => {
    if (banLeft() > 0) {
      input.jx = input.jy = 0; input.attackHeld = false; input.attackTap = 0;
      for (const k in input.keys) input.keys[k] = false;
      if (autoMode) { try { setAuto(false, true); } catch (e) {} }
      P.moving = false; P.dash = null;
      return;
    }
    return baseUpd(dt);
  };
  const baseDP = drawPortal;
  drawPortal = (p, T) => {
    baseDP(p, T);
    if (!W || p !== W.portals[0] || !P || banLeft() <= 0) return;
    try {
      const txt = `⛔ 매크로 패널티 ${fmtClock(banLeft())}`;
      ctx.font = 'bold 13px system-ui, sans-serif'; const w = ctx.measureText(txt).width + 14, y = P.y - 92;
      ctx.fillStyle = '#0b1220'; ctx.fillRect(P.x - w / 2 - 2, y - 13, w + 4, 24);
      ctx.fillStyle = '#7a1420'; ctx.fillRect(P.x - w / 2, y - 11, w, 20);
      outlineText(txt, P.x, y + 4, 'bold 13px system-ui, sans-serif', '#ffd0d0');
    } catch (e) {}
  };
}
const macRow = () => { const m = macState(); return { n: m.n | 0, w: String(m.why || '').slice(0, 12), t: m.t || 0, u: m.until || 0, v: VER }; };
function macReport() {
  if (!MP.on || !MP.db || !CH) return;
  const key = RANK.keyOf(store.chars.indexOf(CH)); if (!key) return;
  try { ACCT.withTimeout(MP.db.ref('rank/' + key + '/mc').set(macRow()), 9000).then(() => { MAC.ok = true; }).catch(() => {}); } catch (e) {}
}
{
  const baseRow = RANK.row.bind(RANK), baseReport = RANK.report.bind(RANK);
  RANK.row = c => { const r = baseRow(c); if (MAC.ok && c === CH) r.mc = macRow(); return r; };
  RANK.report = force => { baseReport(force); if (!MAC.ok && !MAC.tried && CH) { MAC.tried = true; macReport(); } };
}
/* ②③ watcher */
const afkGap = () => (30 + Math.random() * 10) * 60;
setInterval(() => {
  if (!CH || !running || !W) return;
  if (W.id !== MAC.lastId) {
    const prev = MAC.lastId; MAC.lastId = W.id;
    if (prev === 'plaza' && !W.isPlaza) {
      const stay = (Date.now() - MAC.plazaT) / 1000;
      MAC.streak = !MAC.moved && stay >= 5 ? MAC.streak + 1 : 0;
      if (MAC.streak >= cfgN('gm', 'plazaStreak', 3)) { MAC.streak = 0; setTimeout(() => gmCheck(true), 2500 + Math.random() * 4000); }
    }
    if (W.isPlaza) { MAC.plazaT = Date.now(); MAC.moved = false; }
  }
  if (W.isPlaza) { if (P && P.moving) MAC.moved = true; return; }
  /* 정식 오토(제자리 사냥만, autoMode ON)는 관리자 검사 안 함.
     수동 플레이(autoMode OFF)는 약 10분에 한 번 관리자가 와서 확인 — 대답만 하면 통과. */
  if (!autoMode && !gmPending() && banLeft() <= 0) {
    MAC.manual = (MAC.manual || 0) + 0.5;
    if (!MAC.mnext) MAC.mnext = manualGap();
    if (MAC.manual >= MAC.mnext) { MAC.manual = 0; MAC.mnext = manualGap(); gmCheck(false); }
  }
}, 500);
const AFK_SL = [['slimeG', '초록'], ['slimeB', '파란'], ['slimeR', '빨간'], ['slimeV', '보라']];
function afkCheck(sus) {
  if (MAC.afk || !CH || !running || !W || W.isPlaza) return;
  const opts = AFK_SL.slice().sort(() => Math.random() - 0.5), ans = opts[Math.floor(Math.random() * opts.length)];
  const ov = document.createElement('div');
  ov.id = 'afk-ov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(5,8,14,.82);display:flex;align-items:center;justify-content:center;padding:20px';
  const pad = () => Math.floor(Math.random() * 28);
  ov.innerHTML = `<div class="card" style="width:100%;max-width:340px;gap:10px;border-color:#ffd65c;box-shadow:0 0 24px #ffd65c66;text-align:center">
<b class="title" style="font-size:20px;color:#ffd65c">🧩 자리비움 확인</b>
<div style="font-size:15px">아래에서 <b style="color:#ffd65c">${ans[1]} 슬라임</b>을 눌러 주세요</div>
<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${opts.map(([k]) => `<button data-afk="${k}" style="width:120px;height:96px;padding:${pad()}px ${pad()}px 0 ${pad()}px;background:var(--ink2);border:2px solid var(--iron);display:flex;align-items:flex-start;justify-content:center"><img src="${sprURL(k)}" alt="" style="width:52px;height:52px;object-fit:contain;image-rendering:pixelated;pointer-events:none"></button>`).join('')}</div>
<div class="small" id="afk-t">30초 안에 눌러 주세요</div></div>`;
  document.body.appendChild(ov);
  let left = 30;
  const done = ok => {
    clearInterval(MAC.afk.iv); ov.remove(); MAC.afk = null;
    if (ok) { try { sfx('ui'); toast('확인됐어요. 즐거운 사냥 되세요!'); } catch (e) {} }
    else macroCaught(sus ? 'afk-sus' : 'afk');
  };
  MAC.afk = { iv: setInterval(() => { left--; const t = ov.querySelector('#afk-t'); if (t) t.textContent = `${left}초 안에 눌러 주세요`; if (left <= 0) done(false); }, 1000) };
  ov.querySelectorAll('[data-afk]').forEach(b => b.addEventListener('click', e => { if (!e.isTrusted) return done(false); done(b.dataset.afk === ans[0]); }));
  try { sfx('boss'); } catch (e) {}
}
/* ⑤ version check: a newer deploy → notice → save → reload */
const VCHK = { busy: false, last: 0 };
async function verCheck() {
  if (VCHK.busy || Date.now() - VCHK.last < 20000) return; VCHK.busy = true; VCHK.last = Date.now();
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = (await r.json()).v; if (!v || v === VER) return;
    const k = 'ip.reload.' + v, n = +(sessionStorage.getItem(k) || 0); if (n >= 2) return;
    sessionStorage.setItem(k, n + 1);
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(5,8,14,.88);display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML = `<div class="card" style="max-width:320px;gap:10px;border-color:#7ee0ff;text-align:center"><b class="title" style="font-size:20px;color:#7ee0ff">🔄 새 버전이 나왔어요!</b><div id="v-t" style="font-size:14px">5초 후 자동으로 새로고침해요</div><button class="btn pri" id="v-go" style="min-height:48px">지금 새로고침</button></div>`;
    document.body.appendChild(ov);
    const go = () => { try { saveStore(); ACCT.flush(); } catch (e) {} setTimeout(() => location.reload(), 400); };
    ov.querySelector('#v-go').onclick = go;
    let s = 5; const iv = setInterval(() => { s--; const t = ov.querySelector('#v-t'); if (t) t.textContent = `${s}초 후 자동으로 새로고침해요`; if (s <= 0) { clearInterval(iv); go(); } }, 1000);
  } catch (e) {} finally { VCHK.busy = false; }
}
setInterval(verCheck, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
/* ====================================================================================
12/14 🛡️ [GM] 관리자 NPC: 사냥터(광장 제외)에 나타나 "유저인가요, 매크로 사냥인가요?" 질문
  5분 안에 '유저'가 들어간 말을 채팅에 직접 쳐야 통과. 시간 초과 · 붙여넣기 · 자동 입력이면 처형 스킬 → 광장 → 10분 패널티
  직접 입력 판정: 입력 신호 0번(주입) · 붙여넣기/끌어넣기 · 가짜(스크립트) 이벤트 → 실패
  PC만 추가: 한글인데 조합 과정이 한 번도 없음 · 글자 간격이 기계처럼 일정하고 빠름 → 실패
  확인창(자리비움)은 이걸로 대체. 질문 중인 상태는 저장돼서 새로고침해도 이어짐
==================================================================================== */
const GM = { LIMIT: 300000, x: 0, y: 0, f: 1, lastT: 0, area: null, hint: 0 };
const gmPending = () => store.gmq && store.gmq.until > 0 ? store.gmq : null;
const DESK = (() => { try { return matchMedia('(pointer: fine)').matches && !(navigator.maxTouchPoints > 0); } catch (e) { return false; } })();
/* how the current chat line was produced */
const TYPE = { n: 0, paste: false, fake: false, comp: 0, keys: [] };
const typeReset = () => { TYPE.n = 0; TYPE.paste = false; TYPE.fake = false; TYPE.comp = 0; TYPE.keys = []; };
{
  const ci = document.querySelector('#chat-in');
  ci.addEventListener('focus', () => { if (!ci.value) typeReset(); });
  ci.addEventListener('input', e => {
    if (!ci.value) { typeReset(); return; }
    if (!e.isTrusted) { TYPE.fake = true; return; }
    if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') TYPE.paste = true;
    TYPE.n++;
  });
  ci.addEventListener('paste', () => { TYPE.paste = true; });
  ci.addEventListener('drop', () => { TYPE.paste = true; });
  ci.addEventListener('compositionstart', e => { if (e.isTrusted) TYPE.comp++; });
  ci.addEventListener('keydown', e => {
    if (!e.isTrusted) { TYPE.fake = true; if (e.key === 'Enter') typeJudge(ci.value, false); return; }
    if (e.key && (e.key.length === 1 || e.key === 'Process')) TYPE.keys.push(performance.now());
    if (e.key === 'Enter') typeJudge(ci.value, e.isTrusted);
  }, true);
  document.querySelector('#chat-send').addEventListener('click', e => typeJudge(ci.value, e.isTrusted), true);
}
function typeVerdict(text) {
  if (TYPE.fake) return 'fake';
  if (TYPE.paste) return 'paste';
  if (TYPE.n === 0) return 'inject';
  if (DESK) {
    if (/[가-힣]/.test(text) && TYPE.comp === 0) return 'noime';
    const k = TYPE.keys; if (k.length >= 6) {
      const d = []; for (let i = 1; i < k.length; i++) d.push(k[i] - k[i - 1]);
      const avg = d.reduce((a, b) => a + b, 0) / d.length, sd = Math.sqrt(d.reduce((a, b) => a + (b - avg) ** 2, 0) / d.length);
      if (avg < 45 && sd < 6) return 'robot';
    }
  }
  return 'ok';
}
function typeJudge(text, trusted) {
  text = String(text || '').trim(); if (!text) return;
  const v = trusted ? typeVerdict(text) : 'fake';
  typeReset();
  const q = gmPending(); if (!q) return;
  if (!text.includes('유저')) { if (v === 'ok') { GM.hint = Date.now(); try { toast("🛡️ '유저'가 들어가게 대답해 주세요"); } catch (e) {} } else gmExecute(v); return; }
  if (v === 'ok') gmPass(); else gmExecute(v);
}
/* the check */
function gmCheck(sus) {
  if (gmPending() || !CH || !running || !W || W.isPlaza || P.dead) return;
  try { if (TW && TW.on) return; } catch (e) {}
  store.gmq = { until: Date.now() + GM.LIMIT, sus: !!sus }; saveStore();
  gmSpawn();
  try { sfx('boss'); } catch (e) {}
  log('🛡️ [GM] 관리자: 순찰 중입니다. 유저이신가요, 매크로 사냥인가요? \'유저\'가 들어간 말로 채팅에 직접 대답해 주세요 (5분)', 'gold');
}
function gmSpawn() {
  if (!W || W.isPlaza || !P) return;
  const a = Math.random() * Math.PI * 2;
  GM.x = clamp(P.x + Math.cos(a) * 260, 30, W.w - 30); GM.y = clamp(P.y + Math.sin(a) * 260, 60, W.h - 30); GM.area = W.id; GM.lastT = performance.now();
}
function gmPass() {
  store.gmq = null; saveStore(); gmPanel();
  try { sfx('level'); toast('🛡️ 확인됐습니다. 즐거운 사냥 되세요!'); } catch (e) {}
  log('🛡️ [GM] 관리자: 확인됐습니다. 즐거운 사냥 되세요!', 'gold');
  GM.bye = performance.now();
}
function gmExecute(why) {
  const q = gmPending(); store.gmq = null; saveStore(); gmPanel();
  const name = CH ? CH.name : '';
  try {
    if (W && !W.isPlaza && P && !P.dead) {
      flashScreen('#ffffff'); shake(12, 0.5); sfx('boom');
      addFx('ring', P.x, P.y, { r: 120, col: '#ffe680', thick: true }); addFx('ring', P.x, P.y, { r: 70, col: '#ffffff', thick: true });
      addText(P.x, P.y - 80, '⚡ 관리자의 심판!', 'crit');
      die();
    }
  } catch (e) {}
  macBan('gm-' + why);
  sysSay(`📢 ${name}님이 관리자 검사에 걸려 매크로 패널티를 받았습니다`);
  log(`🛡️ [GM] 관리자: 매크로 확인! (${{ timeout: '시간 초과', paste: '붙여넣기', inject: '자동 입력', fake: '자동 입력', noime: '자동 입력', robot: '자동 입력' }[why] || why})`, 'gold');
}
/* top panel with the question and the clock */
const gmBox = document.createElement('div');
gmBox.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(150px + env(safe-area-inset-top));width:min(92%,360px);padding:8px 12px;background:rgba(24,18,6,.94);border:2px solid #ffd65c;box-shadow:0 0 16px #ffd65c66;font-size:13px;color:#ffe9a8;display:none;z-index:7;text-align:center';
document.querySelector('#s-game').appendChild(gmBox);
function gmPanel() {
  const q = gmPending();
  if (!q) { gmBox.style.display = 'none'; return; }
  const left = q.until - Date.now();
  if (left <= 0) { gmExecute('timeout'); return; }
  const s = Math.ceil(left / 1000), clk = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (gmBox.style.display !== 'block' || !gmBox.querySelector('#gm-clk')) {
    gmBox.innerHTML = `<b style="color:#ffd65c">🛡️ [GM] 관리자</b> <span id="gm-clk" style="font-weight:900;color:#fff"></span><div style="margin-top:3px">유저이신가요, 매크로 사냥인가요?<br><b>'유저'</b>가 들어간 말로 채팅에 <b>직접</b> 대답해 주세요</div><button class="btn pri" id="gm-chat" style="min-height:36px;margin-top:6px;padding:0 14px">💬 대답하기</button>`;
    gmBox.style.display = 'block';
    gmBox.querySelector('#gm-chat').onclick = () => { const b = document.querySelector('#b-chat'); if (b) b.click(); };
  }
  gmBox.querySelector('#gm-clk').textContent = clk;
}
setInterval(() => { try { if (CH && running) gmPanel(); } catch (e) {} }, 250);
/* the GM walks up to you (drawn after the player, only on your screen) */
{
  const GM_SP = (() => { try { return charSprite('sword', 3, 4 % CLOTHS.length); } catch (e) { return null; } })();
  const baseDP = drawPlayer;
  drawPlayer = T => {
    baseDP(T);
    const q = gmPending(), bye = GM.bye && performance.now() - GM.bye < 2500;
    if ((!q && !bye) || !W || W.isPlaza || !P || !GM_SP) return;
    try {
      if (GM.area !== W.id) gmSpawn();
      const now = performance.now(), dt = Math.min(0.05, (now - GM.lastT) / 1000); GM.lastT = now;
      const tx = P.x + (GM.x < P.x ? -56 : 56), ty = P.y + 4, dx = tx - GM.x, dy = ty - GM.y, d = Math.hypot(dx, dy);
      if (d > 4 && !bye) { const sp = Math.min(d, 150 * dt); GM.x += dx / d * sp; GM.y += dy / d * sp; GM.f = dx >= 0 ? 1 : -1; }
      else GM.f = P.x >= GM.x ? 1 : -1;
      const walk = d > 4 && !bye ? (Math.floor(now / 125) % 2) * -3 : 0;
      try { drawAura(GM.x, GM.y, '#ffd65c', T); } catch (e) {}
      drawShadow(GM.x, GM.y, 15);
      drawSprite(GM_SP, GM.x, GM.y + walk, 3, GM.f < 0, false);
      outlineText('[GM] 관리자', GM.x, GM.y - 50, 'bold 12px system-ui, sans-serif', '#ffd65c');
      drawBubble(bye ? '즐거운 사냥 되세요!' : GM.hint && Date.now() - GM.hint < 4000 ? "'유저'가 들어가게!" : '유저인가요, 매크로인가요?', GM.x, GM.y - 66);
    } catch (e) {}
  };
}
/* ====================================================================================
12/14 🎰 슬롯머신 C안: 세 개가 다 맞아야 당첨(두 개는 꽝), 결과를 먼저 정하고 릴을 맞춰 멈춤
  슬라임 25% ×1.5 · 박쥐 10% ×2.5 · 골렘 4% ×4 · 고룡 1% ×10 · 잭팟 1/20000 · 꽝 약 60%  (환급 약 88% + 잭팟 적립 1%)
==================================================================================== */
const SLOT_C = [['S', 0.25, 1.5], ['B', 0.10, 2.5], ['G', 0.04, 4], ['D', 0.01, 10], ['L', 0.00005, 0]];
SLOT.SYM = SLOT.SYM.filter(s => s.k !== 'K');
SLOT_C.forEach(([k, , pay]) => { const s = SLOT.SYM.find(x => x.k === k); if (s) { s.pay = pay; s.pair = 0; } });
function slotRollC() {
  let r = Math.random();
  for (const [k, p] of SLOT_C) { if (r < p) { const s = SLOT.SYM.find(x => x.k === k); return [s, s, s]; } r -= p; }
  const pool = SLOT.SYM.filter(s => s.k !== 'L'), pick = () => pool[Math.floor(Math.random() * pool.length)];
  let a, b, c; do { a = pick(); b = pick(); c = pick(); } while (a === b && b === c);
  return [a, b, c];
}
slotSpin = function () {
  const bet = myBet();
  if (SLOT.busy || ECON.gold() < bet) return;
  SLOT.busy = true;
  ECON.addGold(-bet); jackpotAdd(bet);
  const res = slotRollC();
  const tri = res[0] === res[1] && res[1] === res[2];
  const win = tri && res[0].k !== 'L' ? Math.round(bet * res[0].pay) : 0;
  if (win) ECON.addGold(win);
  saveStore();
  const gEl = document.querySelector('#c-gold'); if (gEl) gEl.textContent = `💰 ${fmtG(ECON.gold())}`;
  const btn = document.querySelector('#c-spin'), msg = document.querySelector('#c-msg');
  btn.disabled = true; btn.textContent = '돌아가는 중…'; msg.textContent = '';
  const reels = [0, 1, 2].map(i => document.querySelector('#c-r' + i));
  const stopAt = [800, 1250, res[0] === res[1] ? 2500 : 1700], t0 = performance.now(), stopped = [false, false, false];
  const N = SLOT.SYM.length;
  const iv = setInterval(() => {
    if (!document.body.contains(reels[0])) { clearInterval(iv); SLOT.busy = false; if (tri && res[0].k === 'L') slotJackpot(bet); return; }
    const t = performance.now() - t0;
    for (let i = 0; i < 3; i++) {
      if (stopped[i]) continue;
      if (t >= stopAt[i]) { stopped[i] = true; reels[i].innerHTML = symHtml(res[i], 52); reels[i].style.borderColor = '#ffe9a8'; try { sfx('drop'); } catch (e) {} if (i === 1 && res[0] === res[1]) { reels[2].style.boxShadow = '0 0 18px #ff5ad0'; msg.textContent = '두 개 맞았다…!'; } }
      else reels[i].innerHTML = symHtml(SLOT.SYM[Math.floor(Math.random() * N)], 52);
    }
    if (!stopped[2]) { try { sfx('pick'); } catch (e) {} return; }
    clearInterval(iv); SLOT.busy = false;
    reels[2].style.boxShadow = 'inset 0 0 10px #0004';
    if (tri && res[0].k === 'L') { msg.textContent = '🎉 잭팟!!!'; slotJackpot(bet); }
    else if (win) { msg.innerHTML = `<span style="color:#ffd65c">×${res[0].pay} 당첨! +${fmtG(win - bet)} 골드</span>`; try { sfx(res[0].pay >= 4 ? 'boss' : 'merge'); } catch (e) {} if (res[0].pay >= 10) flashScreen('#ffd65c'); }
    else msg.innerHTML = `<span style="color:#93a3b8">${res[0] === res[1] ? '아깝다… 두 개는 꽝' : '꽝…'}</span>`;
    btn.disabled = ECON.gold() < bet; btn.textContent = ECON.gold() < bet ? '골드가 부족해요' : `🎰 돌리기 · ${fmtG(bet)}`;
  }, 70);
};
/* pay table: chances + rule line */
new MutationObserver(() => {
  const body = document.querySelector('#sh-body'); if (!body || document.querySelector('#sh-title').textContent !== '🎰 카지노') return;
  body.querySelectorAll('.small').forEach(d => { if (d.textContent.startsWith('앞 두 칸만')) d.textContent = '세 개가 다 맞아야 당첨 (두 개는 꽝) · 당첨 확률 약 40% · 판돈의 1%는 잭팟에 쌓여요'; });
  const pct = { S: '25%', B: '10%', G: '4%', D: '1%', L: '1/2만' };
  body.querySelectorAll('.plate .row b').forEach(b => {
    if (b.dataset.c) return; const row = b.parentElement, n = row.textContent;
    const s = SLOT.SYM.find(x => n.includes(x.n)); if (!s) return;
    b.dataset.c = 1; b.textContent = `${s.k === 'L' ? '잭팟!' : '×' + s.pay} · ${pct[s.k]}`;
  });
}).observe(document.querySelector('#sh-body'), { childList: true, subtree: true });
/* ====================================================================================
12/14 ⚔️ 시련의 던전 3층 · 하늘섬의 보스: 뇌운의 가오리왕 · 천공 기사단장 · 성운 거신 · 별을 삼킨 자 (모두 Lv120, 권장 115+)
  특징: 가오리왕 빠름 · 기사단장 공격력 높음 · 거신 체력 높음 · 별을 삼킨 자 균형(패턴 많음) · 하늘섬 보스 패턴 그대로
  처치 보상: 골드 8,000 · 신화 재료 3개(가오리왕 별가루 · 기사단장 파편 · 거신 진주 · 별을 삼킨 자 핵) · 무기 강화석 1 · 8차 무기 · 하늘섬 악세사리 10%
==================================================================================== */
const DUNGEON3 = { id: 'dg3', name: '보스의 방 3층', lv: [115, 120], tiers: [8, 8], mobs: [], dungeon: true, zone: DUNGEON_ZONE, idx: 2,
  bosses: ['rayking', 'commander', 'titan', 'devourer'], spots: [[150, 330], [450, 330], [150, 760], [450, 760]], respawn: 180, bossLv: 120, minLv: 115,
  traits: { rayking: { hp: 1, atk: 1, speed: 1.3, tip: '빠름' }, commander: { hp: 1, atk: 1.25, speed: 1, tip: '공격력 높음' }, titan: { hp: 1.4, atk: 1, speed: 0.9, tip: '체력 높음' }, devourer: { hp: 1, atk: 1, speed: 1, tip: '균형 · 패턴 많음' } } };
DUNGEON_ZONE.areas.push(DUNGEON3);
AREAS.dg3 = DUNGEON3;
const DG3_MAT = { rayking: 'dust', commander: 'shard', titan: 'pearl', devourer: 'core' };
{
  const baseBuild = buildDgBoss;
  buildDgBoss = k => {
    const a = W && W.area;
    if (!a || a.id !== 'dg3') return baseBuild(k);
    const key = a.bosses[k], def = BOSSES[key], tr = a.traits[key], lv = a.bossLv, [x, y] = a.spots[k];
    const hp = Math.round(fieldBossHp(lv) * tr.hp);
    return { id: SYNC.newId(), key, name: def.name, spr: mobSprite(def.sprite), x, y, lv, hp, max: hp, atk: Math.round(voidAtk(lv) * 2 * tr.atk), exp: Math.round(F.mobExp(95) * 1.8 * 30),
      speed: def.speed * tr.speed, fly: def.fly, scale: 5, r: 30, atkT: 1.5, hitT: 0, stunU: 0, aggro: false, wanderT: 1, tx: x, ty: y, kx: 0, ky: 0, face: 1, ph: 0,
      boss: true, slamT: 6, slamEvery: 7, dg: k, home: { tiers: [8, 8] }, homeX: x, homeY: y, pA: 4, pB: 7, dg3: true };
  };
  const baseMap = getAreaMap;
  getAreaMap = id => id === 'dg3' ? (mapCache.dg3 || (mapCache.dg3 = buildDg3Map())) : baseMap(id);
  /* boss patterns: the 하늘섬 ones; their summons act like 하늘섬 monsters */
  const baseUpd = updateMobs;
  updateMobs = dt => {
    baseUpd(dt);
    if (!W || W.id !== 'dg3' || !P) return;
    for (const m of W.mobs) {
      if (m.dead || m.remote || !m.aggro || m.stunU > NOW) continue;
      const d = Math.hypot(P.x - m.x, P.y - m.y);
      try { if (m.dg3) skyBossTick(m, dt, d); else if (m.mini) skyMobTick(m, dt, d); } catch (e) {}
    }
  };
  const baseKill = killMob;
  killMob = m => {
    baseKill(m);
    if (!W || W.id !== 'dg3' || m.remote) return;
    if (m.mini) { const tm = W.timers, rt = tm[tm.length - 2]; if (rt && rt.t > 5) { tm.splice(tm.length - 2, 1); W.pendingSpawn--; } return; }
    if (m.dg3) {
      ECON.addGold(cfgN('dg3', 'gold', 8000)); addMat(DG3_MAT[m.key], cfgN('dg3', 'mats', 3));
      store.wstones = (store.wstones | 0) + 1; log('💎 무기 강화석을 주웠어요!', 'gold');
    }
  };
}
function buildDg3Map() {
  const Wd = AREA_BW, H = AREA_BH, c = document.createElement('canvas'); c.width = Wd; c.height = H;
  const x = c.getContext('2d'), R = rng('dg3-sky');
  const px = (col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w, h); };
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) { const tile = ((xx >> 3) + (yy >> 3)) & 1; px(R() < 0.05 ? '#3a4a7a' : tile ? '#1a2440' : '#1e2a4a', xx, yy); }
  for (let yy = 0; yy < H; yy += 8) px('#121a30', 0, yy, Wd, 1);
  for (let xx = 0; xx < Wd; xx += 8) px('#121a30', xx, 0, 1, H);
  const cols = ['#ffe680', '#ffd65c', '#c87eff', '#b48cff'];
  DUNGEON3.spots.forEach(([sx, sy], k) => {
    const cx = sx / 3, cy = sy / 3, col = cols[k];
    for (let a = 0; a < 6.283; a += 0.02) { px(col, cx + Math.cos(a) * 26, cy + Math.sin(a) * 16); px('#3a5a9a', cx + Math.cos(a) * 22, cy + Math.sin(a) * 13); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785; px('#ffffff', cx + Math.cos(a) * 26 - 1, cy + Math.sin(a) * 16 - 1, 3, 3); }
  });
  for (let k = 0; k < 7; k++) { const yy = 30 + k * 52; for (const xx of [12, Wd - 18]) { px(OUT, xx - 1, yy - 1, 8, 24); px('#dfe8f8', xx, yy, 6, 22); px('#9fd8ff', xx + 2, yy - 4, 2, 3); } }
  for (let i = 0; i < 40; i++) { const cx = R() * Wd, cy = R() * H; px('#2a3a64', cx, cy, 6 + R() * 8, 2); }
  for (let i = 0; i < 180; i++) px(['#ffe680', '#9fd8ff', '#ffffff'][R() * 3 | 0], R() * Wd, R() * H);
  return c;
}
const dg3Btn = here => `<button class="area" data-dgo="dg3" style="border-color:${here ? 'var(--ice)' : '#9fd8ff'};background:linear-gradient(#1a2a40,#111824)"><b style="font-size:15px;color:#9fd8ff">3층 · 하늘섬의 보스${here ? ' · 여기' : ''}</b><span class="small">가오리왕 · 기사단장 · 거신 · 별을 삼킨 자 · 모두 Lv ${DUNGEON3.bossLv} · 권장 Lv ${DUNGEON3.minLv}+</span><span style="font-size:11px;color:#ffd65c">8차 무기 · 신화 재료 3개 · 💍 하늘섬 악세사리 ${ACC_DROP}%</span></button>`;
{
  const baseChooser = openDgChooser;
  openDgChooser = () => {
    baseChooser();
    const list = document.querySelector('[data-dgo="dg2"]'); if (!list) return;
    list.insertAdjacentHTML('afterend', dg3Btn(W && W.id === 'dg3'));
    document.querySelectorAll('[data-dgo]').forEach(b => b.onclick = () => { try { sfx('ui'); } catch (e) {} closeSheetG(); enterArea(b.dataset.dgo); });
  };
}
new MutationObserver(() => {
  const body = document.querySelector('#sh-body'); if (!body || document.querySelector('#sh-title').textContent !== '월드맵') return;
  const b2 = body.querySelector('[data-dg2]'); if (!b2 || body.querySelector('[data-dgo="dg3"]')) return;
  b2.insertAdjacentHTML('afterend', dg3Btn(W && W.id === 'dg3').replace('style="border', 'style="margin-top:8px;border'));
  const b3 = body.querySelector('[data-dgo="dg3"]');
  b3.onclick = () => { try { sfx('ui'); } catch (e) {} closeSheetG(); if (!W || W.id !== 'dg3') enterArea('dg3'); };
}).observe(document.querySelector('#sh-body'), { childList: true, subtree: true });
/* ====================================================================================
12/14 🤖 "정식 오토가 할 수 없는 행동"을 진짜 터치 없이 하면 매크로
  오토 버튼이 하는 일은 제자리 사냥 + 물약 자동 사용뿐. 사냥터 이동과 상점 물약 '구매'는 오토가 못 함.
  이런 게 최근 4초 내 진짜 손가락 입력(isTrusted) 없이 일어나면 의심 1점. 60초 안에 2점이면 관리자 검사(가서 물어봄).
  → 정식 오토 유저(제자리 사냥만, 또는 직접 터치로 이동/구매)는 절대 안 걸림. 터치 없이 자동으로 돌아다니는 매크로만 걸림.
==================================================================================== */
const HUMAN = { tap: 0, sus: 0, susT: 0 };
document.addEventListener('pointerdown', e => { if (e.isTrusted) HUMAN.tap = Date.now(); }, { capture: true, passive: true });
document.addEventListener('keydown', e => { if (e.isTrusted) HUMAN.tap = Date.now(); }, { capture: true });
function autoOnlySignal() {
  if (!CH || !running || !W || W.isPlaza || P.dead || gmPending() || banLeft() > 0) return;
  if (Date.now() - HUMAN.tap < cfgN('gm', 'touchGraceMs', 4000)) return;              /* 최근에 진짜 터치가 있었으면 사람 → 통과 */
  gmCheck(true);                                          /* 터치 없이 오토가 못 하는 행동 → 관리자 즉시 출동 */
}
{
  const baseEnterA = enterArea;
  enterArea = (id, at) => {
    const was = W && W.id;
    const r = baseEnterA(id, at);
    if (id && id !== 'plaza' && AREAS[id] && !AREAS[id].isPlaza && W && W.id === id && was !== id) autoOnlySignal();
    return r;
  };
  try {
    if (typeof ECON !== 'undefined' && ECON.buy) {
      const baseBuy = ECON.buy.bind(ECON);
      ECON.buy = (k, n) => { const got = baseBuy(k, n); if (got > 0) autoOnlySignal(); return got; };
    }
  } catch (e) {}
}
/* 12/17: 설정(config.json) + 바다 지역은 j.js */
{ const s = document.createElement('script'); s.src = 'j.js?v=' + VER; document.body.appendChild(s); }
