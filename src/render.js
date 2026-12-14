'use strict';
/* Canvas renderer */
let cv, ctx, VW = 390, VH = 844, DPR = 1, camX = 0, camY = 0;

function setupCanvas() {
  cv = document.getElementById('cv'); ctx = cv.getContext('2d');
  const fit = () => {
    const r = cv.parentElement.getBoundingClientRect();
    VW = Math.round(r.width); VH = Math.round(r.height); DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = VW * DPR; cv.height = VH * DPR; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  };
  fit(); window.addEventListener('resize', fit);
}

function drawSprite(sp, x, y, scale, flip, white, alpha) {
  const w = sp.w * scale, h = sp.h * scale;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sp.c, -w / 2, -h, w, h);
  if (white) { ctx.globalAlpha = 0.85; ctx.drawImage(sp.white, -w / 2, -h, w, h); }
  ctx.restore();
}
function outlineText(t, x, y, font, fill, stroke = '#0b1220', lw = 3) {
  ctx.font = font; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(t, x, y);
  ctx.fillStyle = fill; ctx.fillText(t, x, y);
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d121b'; ctx.fillRect(0, 0, VW, VH);
  // camera
  const tx = W.w <= VW ? (W.w - VW) / 2 : clamp(P.x - VW / 2, 0, W.w - VW);
  const ty = W.h <= VH ? (W.h - VH) / 2 : clamp(P.y - VH * 0.55, 0, W.h - VH);
  camX += (tx - camX) * 0.25; camY += (ty - camY) * 0.25;
  if (Math.abs(tx - camX) > 400 || Math.abs(ty - camY) > 400) { camX = tx; camY = ty; }
  let sx = 0, sy = 0; if (shakeAmt > 0) { sx = (Math.random() * 2 - 1) * shakeAmt; sy = (Math.random() * 2 - 1) * shakeAmt; }
  const ox = -Math.round(camX) + sx, oy = -Math.round(camY) + sy;
  ctx.translate(ox, oy);

  // map
  if (W.img) {
    const s = W.scale, x0 = Math.max(0, Math.floor(camX / s)), y0 = Math.max(0, Math.floor(camY / s));
    const w = Math.min(W.img.width - x0, Math.ceil(VW / s) + 2), h = Math.min(W.img.height - y0, Math.ceil(VH / s) + 2);
    if (w > 0 && h > 0) ctx.drawImage(W.img, x0, y0, w, h, x0 * s, y0 * s, w * s, h * s);
  }
  const T = NOW;
  // portals
  for (const p of W.portals) drawPortal(p, T);
  // telegraphs
  for (const tl of W.tele) {
    const k = tl.t / tl.dur;
    ctx.fillStyle = `rgba(255,60,40,${0.12 + 0.18 * k})`; ctx.strokeStyle = 'rgba(255,90,60,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(tl.x, tl.y, tl.r, tl.r * 0.6, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tl.x, tl.y, tl.r * k, tl.r * 0.6 * k, 0, 0, 7); ctx.fillStyle = 'rgba(255,90,60,.25)'; ctx.fill();
  }
  // ground fx
  for (const f of W.fx) if (f.type === 'circle' || f.type === 'aura') drawFx(f);
  // drops
  for (const d of W.drops) drawDrop(d, T);

  // entities (y-sorted)
  const ents = W.mobs.filter(m => !m.dead || m.hitT > -0.5);
  ents.push(P);
  const others = MP.on ? MP.list(W.id) : [];
  for (const o of others) { ents.push({ other: o, y: o.ry }); if (o.pet && PETS[o.pet] && o.px != null) ents.push({ pet: o.pet, x: o.px, y: o.py, f: o.pf || 1, mv: o.pmv }); }
  if (PET.st && PET.has()) ents.push({ pet: CH.pet, x: PET.st.x, y: PET.st.y, f: PET.st.face, mv: PET.st.moving, mine: true });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e === P ? drawPlayer(T) : e.other ? drawOther(e.other, T) : e.pet ? drawPet(e, T) : drawMob(e, T);
  for (const o of others) if (o.bubT > 0) drawBubble(o.bub, o.rx, o.ry - 66);
  if (MP.myBubT > 0) drawBubble(MP.myBub, P.x, P.y - 66);

  for (const p of W.projs) drawProj(p);
  for (const f of W.fx) if (f.type !== 'circle' && f.type !== 'aura') drawFx(f);
  for (const t of W.texts) drawText(t);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (P.hurtT > 0) { ctx.fillStyle = `rgba(255,40,40,${P.hurtT * 0.6})`; ctx.fillRect(0, 0, VW, VH); }
}

function drawPortal(p, T) {
  const pulse = 0.6 + 0.4 * Math.sin(T * 3 + p.x);
  if (!W.isPlaza) {
    ctx.fillStyle = OUT; ctx.fillRect(p.x - 27, p.y - 30, 54, 48);
    ctx.fillStyle = '#828ca0'; ctx.fillRect(p.x - 24, p.y - 27, 48, 42);
    ctx.fillStyle = '#aab4c4'; ctx.fillRect(p.x - 24, p.y - 27, 48, 6);
    ctx.fillStyle = OUT; ctx.fillRect(p.x - 15, p.y - 15, 30, 33);
  }
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
  g.addColorStop(0, `rgba(220,250,255,${0.9 * pulse})`); g.addColorStop(0.4, `rgba(126,224,255,${0.55 * pulse})`); g.addColorStop(1, 'rgba(126,224,255,0)');
  ctx.fillStyle = g; ctx.fillRect(p.x - 36, p.y - 36, 72, 72);
  if (!W.isPlaza) { ctx.fillStyle = `rgba(126,224,255,${0.6 + 0.3 * pulse})`; ctx.fillRect(p.x - 12, p.y - 12, 24, 30); }
  for (let i = 0; i < 3; i++) { const a = T * 2 + i * 2.1; ctx.fillStyle = '#e0fbff'; ctx.fillRect(Math.round(p.x + Math.cos(a) * 16) - 1, Math.round(p.y - 8 + Math.sin(a) * 10) - 1, 3, 3); }
  let label = '';
  if (p.kind === 'zone') { const z = ZONES.find(z => z.id === p.zone); label = z.emoji + ' ' + z.name; }
  else if (p.kind === 'dungeon') label = '⚔️ 시련의 던전';
  else if (p.kind === 'plaza') label = '🏛️ 광장으로';
  else label = '→ ' + AREAS[p.to].name;
  const ly = W.isPlaza ? (p.y < 300 ? p.y - 48 : p.y + 40) : (p.kind === 'plaza' ? p.y - 40 : p.y + 34);
  ctx.font = 'bold 12px system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(13,18,27,.82)'; ctx.fillRect(p.x - tw / 2, ly - 13, tw, 19);
  ctx.strokeStyle = '#7ee0ff'; ctx.lineWidth = 1.5; ctx.strokeRect(p.x - tw / 2 + 0.5, ly - 12.5, tw - 1, 18);
  ctx.fillStyle = '#e3eaf5'; ctx.textAlign = 'center'; ctx.fillText(label, p.x, ly + 1);
}

function drawShadow(x, y, w) { ctx.fillStyle = 'rgba(20,30,20,.28)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.35, 0, 0, 7); ctx.fill(); }

function drawPlayer(T) {
  const sp = charSprite(CH.job, CH.hair, CH.cloth);
  const bob = P.moving ? (Math.floor(P.walkT * 8) % 2) * -3 : Math.round(Math.sin(T * 2) * 0.6);
  drawShadow(P.x, P.y, 15);
  // buff auras under
  if (P.buffs.shield && P.buffs.shield.until > NOW) { ctx.strokeStyle = 'rgba(180,140,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(P.x, P.y - 22, 26, 30, 0, 0, 7); ctx.stroke(); }
  drawSprite(sp, P.x, P.y + bob, 3, P.face < 0, P.hurtT > 0.15, P.dead ? 0.4 : null);
  if (P.buffs.def && P.buffs.def.until > NOW) { ctx.strokeStyle = 'rgba(255,214,92,.8)'; ctx.lineWidth = 2; ctx.strokeRect(P.x - 22, P.y - 48, 44, 50); }
  outlineText(CH.name, P.x, P.y - 50, 'bold 12px system-ui, sans-serif', '#bff0ff');
}

function drawOther(o, T) {
  const sp = charSprite(JOBS[o.job] ? o.job : 'archer', HAIRS[o.hair] ? o.hair : 0, CLOTHS[o.cloth] ? o.cloth : 0);
  const bob = o.m ? (Math.floor(o.walkT * 8) % 2) * -3 : 0, lunge = o.atkT > 0 ? (o.f < 0 ? -1 : 1) * 5 * Math.sin(o.atkT / 0.18 * Math.PI) : 0;
  drawShadow(o.rx, o.ry, 15);
  drawSprite(sp, o.rx + lunge, o.ry + bob, 3, o.f < 0, false);
  outlineText(o.name + ' Lv' + o.lv, o.rx, o.ry - 50, 'bold 12px system-ui, sans-serif', '#ffffff');
}
function drawPet(e, T) {
  const d = PETS[e.pet]; if (!d) return;
  const sp = mobSprite(d.sprite), hop = d.fly ? Math.sin(T * 7 + e.x) * 3 - 12 : e.mv ? -Math.abs(Math.sin(T * 12)) * 4 : Math.sin(T * 3) * 0.8;
  drawShadow(e.x, e.y, 8);
  drawSprite(sp, e.x, e.y + hop, d.scale, e.f < 0, false);
}
function drawBubble(text, x, y) {
  ctx.font = '600 12px system-ui, sans-serif';
  const w = Math.min(180, ctx.measureText(text).width + 16), h = 22;
  const bx = clamp(x - w / 2, camX + 4, camX + VW - w - 4);
  ctx.fillStyle = '#1c241e'; ctx.fillRect(bx - 2, y - h - 2, w + 4, h + 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, y - h, w, h);
  ctx.fillRect(x - 4, y, 8, 4); ctx.fillStyle = '#1c241e'; ctx.fillRect(x - 5, y + 4, 10, 2);
  ctx.fillStyle = '#1c241e'; ctx.textAlign = 'center';
  let t = text; while (ctx.measureText(t).width > w - 12 && t.length > 1) t = t.slice(0, -1);
  ctx.fillText(t === text ? t : t + '…', bx + w / 2, y - 7);
}
function drawMob(m, T) {
  const scale = m.scale, fly = m.fly ? Math.sin(T * 6 + m.ph) * 4 - 10 : 0;
  const squash = !m.fly && !m.boss ? 1 + Math.sin(T * 5 + m.ph) * 0.04 : 1;
  drawShadow(m.x, m.y, m.r);
  if (m.dead) { drawSprite(m.spr, m.x, m.y + fly, scale, m.face < 0, true, Math.max(0, 0.6 - (m.hitT < 0 ? -m.hitT : 0))); m.hitT -= 0.016; return; }
  ctx.save(); ctx.translate(m.x, m.y + fly); ctx.scale(1, squash); ctx.translate(-m.x, -(m.y + fly));
  drawSprite(m.spr, m.x, m.y + fly, scale, m.face < 0, m.hitT > 0);
  ctx.restore();
  const top = m.y + fly - m.spr.h * scale - 6;
  if (m.boss) {
    outlineText('👑 ' + m.name + (m.dg != null ? ' Lv' + m.lv : ''), m.x, top - 10, 'bold 13px system-ui, sans-serif', '#ffd65c');
  } else if (m.hp < m.max || m.aggro) {
    ctx.fillStyle = '#1c241e'; ctx.fillRect(m.x - 14, top, 28, 5);
    ctx.fillStyle = '#e0566a'; ctx.fillRect(m.x - 13, top + 1, 26 * m.hp / m.max, 3);
    if (m.lv) { ctx.font = 'bold 9px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('Lv' + m.lv, m.x, top - 3); }
  }
  if (m.stunU > NOW) outlineText('★', m.x, top - 2, 'bold 12px system-ui', '#ffe680');
}

function drawDrop(d, T) {
  if (!canTake(d)) { ctx.globalAlpha = 0.35; drawDrop2(d, T); ctx.globalAlpha = 1; return; }
  drawDrop2(d, T);
}
function drawDrop2(d, T) {
  const c = d.acc ? '255,120,220' : d.n >= 4 ? '255,194,58' : d.n >= 3 ? '126,224,255' : '255,255,255';
  const fade = d.life - d.t < 10 ? (Math.floor(d.t * 6) % 2 ? 0.4 : 1) : 1;
  const h = 46 + Math.sin(T * 4 + d.x) * 4;
  const g = ctx.createLinearGradient(0, d.y - h, 0, d.y);
  g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${0.55 * fade})`);
  ctx.fillStyle = g; ctx.fillRect(d.x - 4, d.y - h, 8, h);
  const bounce = d.t < 0.4 ? -Math.sin(d.t / 0.4 * Math.PI) * 16 : 0;
  if (d.acc) {
    /* a little ring / pendant instead of the diamond */
    ctx.save(); ctx.translate(d.x, d.y - 9 + bounce);
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd65c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.stroke();
    ctx.fillStyle = OUT; ctx.fillRect(-4, -11, 8, 7); ctx.fillStyle = ACCS[d.it.acc] ? ACCS[d.it.acc].color : '#ff78dc'; ctx.fillRect(-3, -10, 6, 5);
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(d.x, d.y - 8 + bounce); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = OUT; ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = `rgb(${c})`; ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  if (d.n >= 3 || d.acc) for (let i = 0; i < 2; i++) { const a = T * 3 + i * 3; ctx.fillStyle = `rgb(${c})`; ctx.fillRect(d.x + Math.cos(a) * 10, d.y - 14 + Math.sin(a) * 6, 2, 2); }
}

function drawProj(p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
  if (p.kind === 'arrow' || p.kind === 'pierce') {
    const l = p.kind === 'pierce' ? 26 : 16;
    if (p.kind === 'pierce') { ctx.fillStyle = 'rgba(126,224,255,.45)'; ctx.fillRect(-l - 18, -3, 18, 6); }
    ctx.fillStyle = OUT; ctx.fillRect(-l, -2, l, 4);
    ctx.fillStyle = p.kind === 'pierce' ? '#bff0ff' : '#e6d0a0'; ctx.fillRect(-l + 1, -1, l - 2, 2);
    ctx.fillStyle = '#e3eaf5'; ctx.fillRect(-3, -3, 5, 6);
  } else if (p.kind === 'bolt') {
    ctx.fillStyle = 'rgba(126,224,255,.35)'; ctx.fillRect(-14, -4, 14, 8);
    ctx.fillStyle = '#7ee0ff'; ctx.fillRect(-6, -4, 9, 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -2, 5, 4);
  } else {
    ctx.fillStyle = 'rgba(255,120,40,.4)'; ctx.fillRect(-20, -6, 20, 12);
    ctx.fillStyle = '#ff7a2a'; ctx.fillRect(-8, -7, 14, 14); ctx.fillStyle = '#ffd25a'; ctx.fillRect(-4, -4, 8, 8);
  }
  ctx.restore();
}

function drawFx(f) {
  const k = f.t / f.dur;
  switch (f.type) {
    case 'spark': {
      const n = f.crit ? 10 : 6, r = (f.crit ? 26 : 16) * k;
      ctx.fillStyle = f.crit ? '#7ee0ff' : '#ffffff';
      for (let i = 0; i < n; i++) { const a = i / n * 6.28; ctx.fillRect(f.x + Math.cos(a) * r - 1.5, f.y + Math.sin(a) * r - 1.5, f.crit ? 4 : 3, f.crit ? 4 : 3); }
      if (k < 0.4) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(f.x - 5, f.y - 5, 10, 10); }
      break; }
    case 'poof': {
      const r = (f.big ? 60 : 22) * k;
      ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4; ctx.fillRect(f.x + Math.cos(a) * r - 3, f.y + Math.sin(a) * r * 0.7 - 3, 6, 6); }
      break; }
    case 'slash': {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalAlpha = 1 - k;
      if (f.big) {
        const g = 1 + k * 0.6;
        if (f.fist) {
          ctx.fillStyle = '#ffb84a'; for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i / 8 * 6.28); ctx.fillRect(10 * g, -3, 16 * g, 6); ctx.restore(); }
          ctx.fillStyle = '#ffe2a8'; ctx.fillRect(-12 * g, -12 * g, 24 * g, 24 * g); ctx.fillStyle = '#fff'; ctx.fillRect(-6 * g, -6 * g, 12 * g, 12 * g);
        } else {
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(126,224,255,.55)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(-10, 0, 36 * g, -1.3, 1.3); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-10, 0, 36 * g, -1.2, 1.2); ctx.stroke();
          ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-16, 0, 30 * g, -1, 1); ctx.stroke();
        }
      }
      else if (f.fist) { ctx.fillStyle = '#ffd0a0'; ctx.fillRect(-6, -6, 12, 12); ctx.fillStyle = '#fff'; ctx.fillRect(-3, -3, 6, 6); }
      else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, 0, 20, -1.1, 1.1); ctx.stroke(); ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-9, 0, 20, -1, 1); ctx.stroke(); }
      ctx.restore(); break; }
    case 'ring': {
      ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = f.thick ? 5 : 3;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.3 + 0.7 * k), f.r * 0.6 * (0.3 + 0.7 * k), 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; break; }
    case 'circle': {
      ctx.strokeStyle = f.col; ctx.globalAlpha = 0.7 * (1 - k * 0.5); ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * 0.6, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; break; }
    case 'aura': {
      ctx.strokeStyle = f.col; ctx.globalAlpha = 0.5 * (1 - k); ctx.lineWidth = 2;
      const r = 18 + (f.t * 30) % 14, ax = f.who ? f.who.rx : P.x, ay = f.who ? f.who.ry : P.y; ctx.beginPath(); ctx.ellipse(ax, ay, r, r * 0.45, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; break; }
    case 'level': {
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ffd65c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, P.y, 50 * k + 10, (50 * k + 10) * 0.45, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff3c0'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; ctx.fillRect(P.x + Math.cos(a) * 30, P.y - 20 - k * 60 - (i % 3) * 8, 3, 6); }
      ctx.globalAlpha = 1; break; }
    case 'streak': {
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 8 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x1, f.y1); ctx.stroke();
      ctx.strokeStyle = `rgba(126,224,255,${1 - k})`; ctx.lineWidth = 2; ctx.stroke(); break; }
    case 'arrowfall': {
      const y = f.y - 60 * (1 - k);
      ctx.fillStyle = OUT; ctx.fillRect(f.x - 1, y - 16, 3, 16); ctx.fillStyle = '#bff0ff'; ctx.fillRect(f.x, y - 15, 1, 14);
      if (k > 0.8) { ctx.fillStyle = '#fff'; ctx.fillRect(f.x - 4, f.y - 2, 8, 3); } break; }
    case 'bolt': {
      ctx.strokeStyle = `rgba(255,240,140,${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); let x = f.x, y = f.y - 140; ctx.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x = f.x + (Math.random() * 2 - 1) * 10; y += 23; ctx.lineTo(x, y); } ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = `rgba(255,240,140,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, 20, 8, 0, 0, 7); ctx.fill(); break; }
    case 'boom': {
      const r = f.r * (0.4 + 0.6 * k);
      ctx.fillStyle = `rgba(255,${120 + 100 * (1 - k) | 0},40,${0.7 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r * 0.7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,240,180,${1 - k})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, r * 0.5, r * 0.35, 0, 0, 7); ctx.fill(); break; }
    case 'shieldhit': {
      ctx.strokeStyle = `rgba(200,170,255,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(f.x, f.y, 26 + k * 6, 30 + k * 6, 0, 0, 7); ctx.stroke(); break; }
  }
}

function drawText(t) {
  const k = t.t / t.dur, y = t.y - k * (t.cls === 'lvl' ? 30 : 26);
  ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
  const pop = k < 0.15 ? 1 + (0.15 - k) * 3 : 1;
  switch (t.cls) {
    case 'crit':
      outlineText('치명타!', t.x, y - 18, `900 ${Math.round(12 * pop)}px system-ui, sans-serif`, '#7ee0ff');
      outlineText(t.txt, t.x, y, `900 ${Math.round(22 * pop)}px ui-monospace, monospace`, '#ffffff', '#0b2a55', 4); break;
    case 'dmg': outlineText(t.txt, t.x, y, `800 ${Math.round(15 * pop)}px ui-monospace, monospace`, '#ffffff'); break;
    case 'hurt': outlineText(t.txt, t.x, y, '800 15px ui-monospace, monospace', '#ff7070'); break;
    case 'miss': outlineText(t.txt, t.x, y, '800 12px system-ui, sans-serif', '#b3c1d4'); break;
    case 'lvl': outlineText(t.txt, t.x, y, `900 ${Math.round(22 * pop)}px system-ui, sans-serif`, '#ffd65c', '#3a2410', 4); break;
    case 'sk': outlineText(t.txt, t.x, y, '800 13px system-ui, sans-serif', '#bff0ff'); break;
    case 'warn': outlineText(t.txt, t.x, y, '900 14px system-ui, sans-serif', '#ff8a6a'); break;
case 'odmg': outlineText(t.txt, t.x, y, '700 13px ui-monospace, monospace', '#c8d4e4'); break;
case 'ocrit': outlineText(t.txt, t.x, y, `900 ${Math.round(17 * pop)}px ui-monospace, monospace`, '#9fe8ff', '#0b2a55', 3); break;
  }
  ctx.globalAlpha = 1;
}

/* minimap */
function drawMinimap(mc) {
  const x = mc.getContext('2d'); const w = mc.width, h = mc.height;
  x.imageSmoothingEnabled = false; x.fillStyle = '#0a0f17'; x.fillRect(0, 0, w, h);
  const s = Math.min(w / W.w, h / W.h), ox = (w - W.w * s) / 2, oy = (h - W.h * s) / 2;
  if (W.img) x.drawImage(W.img, 0, 0, W.img.width, W.img.height, ox, oy, W.w * s, W.h * s);
  for (const p of W.portals) { x.fillStyle = '#7ee0ff'; x.fillRect(ox + p.x * s - 2, oy + p.y * s - 2, 4, 4); }
  for (const d of W.drops) { x.fillStyle = '#ffffff'; x.fillRect(ox + d.x * s - 1, oy + d.y * s - 1, 2, 2); }
  for (const m of W.mobs) { if (m.dead) continue; x.fillStyle = m.boss ? '#ffd65c' : '#e0566a'; const r = m.boss ? 5 : 3; x.fillRect(ox + m.x * s - r / 2, oy + m.y * s - r / 2, r, r); }
  if (MP.on) for (const o of MP.list(W.id)) { x.fillStyle = '#ffffff'; x.fillRect(ox + o.rx * s - 2.5, oy + o.ry * s - 2.5, 5, 5); }
  x.fillStyle = '#7ee0ff'; x.fillRect(ox + P.x * s - 3, oy + P.y * s - 3, 6, 6); x.strokeStyle = '#0b1220'; x.strokeRect(ox + P.x * s - 3, oy + P.y * s - 3, 6, 6);
  x.strokeStyle = 'rgba(255,255,255,.5)'; x.strokeRect(ox + camX * s, oy + camY * s, VW * s, VH * s);
}
