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
