'use strict';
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
