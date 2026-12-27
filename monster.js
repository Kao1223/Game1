'use strict';
// ───────── สมองและร่างกายของอสูร ─────────
const DOWN = { // ท่าล้มและท่านอน ตามรูปร่าง
  quad: { fall: { br: 1.35, by: -1.45, np: 0.2 }, sleep: { by: -1.5, np: 0.55, hp: 0.45, ny: 0.5, lfl: -1.25, lfr: -1.25, kfl: 2.1, kfr: 2.1, lbl: -1.2, lbr: -1.2, kbl: 2.0, kbr: 2.0, ta: 1.2, ts: 0.8 } },
  croc: { fall: { br: 2.6, by: -0.35, np: -0.2, jw: 0.4 }, sleep: { by: -0.5, np: 0.75, hp: -0.25, ny: 0.5, ts: 1.1, lfl: 0.5, lfr: 0.5, lbl: 0.5, lbr: 0.5 } },
  bird: { fall: { br: 1.15, by: -2.2, np: 0.2, wo: 0.8, wf: 0.3, lfl: -0.7, lfr: -0.4 }, sleep: { by: -2.0, np: 0.5, hp: 0.5, ny: 0.7, lfl: -1.35, lfr: -1.35, kfl: 2.4, kfr: 2.4 } },
};
const PUSH = {
  quad: [['body', 1.2, [0, 0, 0.9]], ['body', 1.1, [0, 0, -1.0]], ['head', 0.75, [0, 0, 0.2]]],
  croc: [['body', 1.15, [0, 0, 1.1]], ['body', 1.15, [0, 0, -1.0]], ['tail1', 0.8], ['tail3', 0.6], ['neck2', 0.6]],
  bird: [['fl2', 0.5], ['fr2', 0.5]],
};

class Monster {
  constructor(g, id, legend, terr) {
    const D = BEASTS[id];
    Object.assign(this, { g, id, D, legend, rig: buildBeast(id), pos: V(), yaw: 0, state: 'roam', st: 0, pose: {}, t: rnd(10), ph: 0, spd: 0, alt: 0, fly: false, airN: 0, terr, si: terr.start, mig: rnd(70, 130), pit: 0, rol: 0, carves: 0, avoid: 0, side: 1 });
    const s0 = terr.spots[this.si]; this.pos.set(s0.x, 0, s0.z); this.yaw = rnd(TAU);
    this.dmgMul = legend ? LEGEND.atk : 1;
    this.maxHp = this.hp = Math.round(D.hp * (legend ? LEGEND.hp : 1));
    this.parts = D.parts.map(p => ({ ...p, hp: p.hp * (legend ? 1.4 : 1), acc: 0, lv: 0, broken: false }));
    this.rage = 0; this.rageAcc = 0; this.tired = 0; this.poison = 0; this.poisonAcc = 0; this.cd = {}; this.rest = 0; this.fled = false; this.trapRes = 0;
    this.rig.group.scale.setScalar(D.scale); this.uRim0 = this.rig.u.uRimCol.value.clone();
    g.scene.add(this.rig.group);
    this.way = null; this.sync();
  }
  get dead() { return this.state === 'dead' || this.state === 'caught'; }
  get target() { const a = this.g.ally; return this.aggro > 0 && a && !a.down ? a : this.g.player; }
  set(state, t = 0) { this.state = state; this.st = t; this.a = null; if (state !== 'attack') this.normalize(); }
  normalize() { for (const k of ['byaw', 'br']) if (this.pose[k]) this.pose[k] -= Math.round(this.pose[k] / TAU) * TAU; }
  dist(o = this.target) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  bearing(o = this.target) { return angDiff(this.yaw, Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z)); }
  front(d) { return V(this.pos.x + Math.sin(this.yaw) * d * this.D.scale, 0, this.pos.z + Math.cos(this.yaw) * d * this.D.scale); }
  bone(n, off) { return this.rig.world(n, off); }
  say(k, o) { this.g.ui.note(k, o); }

  // ── ท่อนเอฟเฟกต์ที่ท่าโจมตีเรียกใช้ ──
  roar() {
    const g = this.g; g.audio.roar(this.id, 1); g.shake(0.7, this.pos.x, this.pos.z);
    const y = g.world.height(this.pos.x, this.pos.z) + 1;
    for (let i = 0; i < 3; i++) g.later(i * 0.12, () => g.fx.ring(this.pos.x, y, this.pos.z, 1.5, '#fff6da', 0.6, { grow: 24, w: 0.06 }));
    if (this.dist(g.player) < 13) g.player.stunRoar(this);
    if (this.pendingRage) { this.pendingRage = false; this.rage = 48; g.ui.note(`${this.D.name}โกรธจัด!`, 'bad'); g.audio.setMood('rage'); }
  }
  cry(p) { this.g.audio.roar(this.id, 0.55, p); }
  paw() { this.g.fx.dust(this.bone('fr3', [0, -0.3, -0.4]), 7); this.g.audio.step(1); }
  slam(bone, yo, r, dmg) { const p = this.bone(bone); this.g.fx.dust(V(p.x, this.g.world.height(p.x, p.z) + 0.2, p.z), 16); this.g.shake(0.5, p.x, p.z); this.g.audio.boom(0.5); this.g.haz.wave(p, r, 11, dmg * this.dmgMul, this); }
  wave(p, max, sp, dmg, kind) { this.g.fx.dust(V(p.x, this.g.world.height(p.x, p.z) + 0.2, p.z), 22, undefined, 0.8); this.g.shake(0.75, p.x, p.z); this.g.audio.boom(0.9); this.g.haz.wave(p, max, sp, dmg * this.dmgMul, this, kind); }
  snap() { this.g.audio.snap(); this.g.fx.burst(this.bone('head', [0, -0.2, 1.4]), 5, '#fff6da', { sp: 5, size: 0.2, ttl: 0.2, kind: 2 }); }
  dustTail() { const p = this.bone('tail3'); this.g.fx.dust(V(p.x, this.g.world.height(p.x, p.z) + 0.2, p.z), 12); }
  inhale(hex) { this.glowFx = { hex, t: 0.8 }; this.g.audio.charge(); }
  splash() {
    const w = this.g.world, y = w.height(this.pos.x, this.pos.z), hex = w.wet(this.pos.x, this.pos.z) || w.b === 1 ? ['#9fe8f0', '#e8fff8', '#4f8a78'] : ['#a08a5a', '#d8c39a'];
    this.g.fx.burst(V(this.pos.x, y + 0.3, this.pos.z), 40, hex, { sp: 8, up: 7, size: 0.45, ttl: 0.9, grav: 16, spread: 1.6 }); this.g.fx.dust(V(this.pos.x, y + 0.3, this.pos.z), 14); this.g.audio.splash(1); this.g.shake(0.5, this.pos.x, this.pos.z);
  }
  // ตามตำแหน่งเป้าหมายใต้ดิน/กลางอากาศ แล้วล็อกจุดก่อนโผล่
  track(T, air) { this.tr = { t: T, air, lock: 0.55 }; }
  lob(kind, n) {
    const from = this.bone(this.rig.b.trunk4 ? 'trunk4' : 'head', [0, 0, 0.8]), P = this.target.pos, T = kind === 'wind' ? 0.75 : 0.95;
    this.g.audio.spit();
    for (let i = 0; i < n; i++) {
      const lead = i === 0 ? 0.35 : 0, a = i * 2.4 + rnd(1), q = i ? 3.4 : 0, x = P.x + (this.target.vel ? this.target.vel.x * lead : 0) + Math.cos(a) * q, z = P.z + (this.target.vel ? this.target.vel.z * lead : 0) + Math.sin(a) * q;
      this.g.haz.lob(from, V(x, this.g.world.height(x, z), z), T + i * 0.14, kind, kind === 'wind' ? 2.4 : 2.1, (kind === 'wind' ? 30 : 20) * this.dmgMul, this);
    }
  }
  tornado(a) { this.g.audio.whoosh(0.25); this.g.haz.storm(this.front(2.5), this.yaw + a, this); }
  gustPush() { const g = this.g, P = g.player; if (this.dist(P) < 13 && Math.abs(this.bearing(P)) < 0.9) P.push(this.yaw, 9); for (let i = 0; i < 24; i++) { const a = this.yaw + rnd(-0.6, 0.6), p = this.front(1); g.fx.p(p.x, g.world.height(p.x, p.z) + rnd(0.3, 3), p.z, Math.sin(a) * 18, rnd(-0.5, 0.5), Math.cos(a) * 18, '#fff6e4', 0.3, 0.5, { kind: 2 }); } }
  lift() { this.fly = true; this.airN = 2 + (Math.random() * 2 | 0); this.g.fx.dust(V(this.pos.x, this.g.world.height(this.pos.x, this.pos.z) + 0.2, this.pos.z), 24, undefined, 0.9); this.g.audio.whoosh(0.2); }
  meteors() {
    const P = this.g.player.pos;
    for (let i = 0; i < 9; i++) this.g.later(i * 0.2, () => { if (this.dead) return; const a = rnd(TAU), q = i % 3 === 0 ? 0 : rnd(2, 9), x = P.x + Math.cos(a) * q, z = P.z + Math.sin(a) * q; if (!this.g.world.wet(x, z)) this.g.haz.mark(x, z, 2.6, 1.25, 36 * this.dmgMul, 'fire', this, { meteor: true }); });
  }
  novaTell(r, t) { const y = this.g.world.height(this.pos.x, this.pos.z); this.g.fx.ring(this.pos.x, y, this.pos.z, r, '#ff3a1a', t, { fill: true, fade: false }); this.g.fx.ring(this.pos.x, y, this.pos.z, r, '#ffd45a', t, { fade: false, w: 0.025 }); this.nova = t; this.g.audio.charge(2.4); this.g.ui.note('ไฟกัลป์กำลังปะทุ วิ่งออกจากวง!', 'bad'); }
  novaBlast(r, dmg) {
    const g = this.g, p = this.pos, y = g.world.height(p.x, p.z); this.nova = 0;
    for (let i = 0; i < 160; i++) { const a = rnd(TAU), s = rnd(6, 24); g.fx.p(p.x, y + rnd(0.3, 2), p.z, Math.cos(a) * s, rnd(1, 9), Math.sin(a) * s, pick(['#ff5a14', '#ffc23c', '#ffe9a0', '#d8280f']), rnd(0.6, 1.9), rnd(0.4, 0.9), { kind: i % 4 ? 0 : 1, drag: 2 }); }
    g.fx.ring(p.x, y, p.z, 2, '#ffe9a0', 0.5, { grow: 24 }); g.shake(1.4, p.x, p.z); g.audio.boom(1.3); g.flash('#ff7a26', 0.5); g.world.glows.flash(p, '#ff7a2a', 12, 60, 1.1);
    g.haz.victims(v => { if (this.dist(v) < r) v.hurt(dmg * this.dmgMul, this.pos, { kb: 15, big: 1, kind: 'fire', huge: true }); });
  }

  // ── เลือกท่า ──
  choose() {
    const d = this.dist(), a = Math.abs(this.bearing()), hpf = this.hp / this.maxHp, list = [];
    for (const k in this.D.atk) {
      const A = this.D.atk[k];
      if (!!A.air !== this.fly || (this.cd[k] || 0) > this.t || (A.below && hpf > A.below)) continue;
      if (this.fly && this.airN <= 0 !== !!A.land) continue;
      if (d < A.range[0] || d > A.range[1]) continue;
      if (A.rear ? a < 1.9 : a > (A.ang || 3.2)) continue;
      list.push({ w: A.w * (k === this.last ? 0.3 : 1), A });
    }
    return list.length ? pickWeighted(list).A : null;
  }
  begin(A) {
    if (this.fly) this.airN--;
    this.last = A.id; if (A.cd) this.cd[A.id] = this.t + A.cd;
    this.normalize(); this.state = 'attack'; this.a = A; this.st = 0; this.at = 0; this.lv = 0; this.done = {}; this.wallHit = false;
    if (A.side) this.sideDir = this.bearing() > 0 ? 1 : -1;
    if (Math.random() < 0.22 && this.g.ally && !this.g.ally.down && A.id !== 'roar') this.aggro = A.dur + 0.4;
  }
  startRoar() { this.begin(ROAR); }

  update(dt) {
    const g = this.g, D = this.D;
    this.t += dt; this.st += dt;
    if (this.aggro > 0) this.aggro -= dt;
    const tgt = {}, sp = (this.rage > 0 ? 1.16 : this.tired > 0 ? 0.82 : 1) * (this.legend ? 1.06 : 1);
    let speed = 0, k = 9, gaitK = 1;
    if (this.rage > 0 && !this.dead && (this.rage -= dt) <= 0) { this.tired = 14; g.ui.note(`${D.name}เริ่มเหนื่อย ได้จังหวะแล้ว`, 'good'); g.audio.setMood('battle'); }
    if (this.tired > 0) this.tired -= dt;
    if (this.poison > 0 && !this.dead) { this.poison -= dt; this.hurtRaw(this.maxHp * 0.0022 * dt); if (Math.random() < dt * 8) { const p = this.bone('body', [rnd(-1, 1), 1, rnd(-1.5, 1.5)]); g.fx.p(p.x, p.y, p.z, 0, 1, 0, '#b46ae0', 0.3, 0.7); } }

    if (this.state === 'roam') speed = this.roam(dt);
    else if (this.state === 'fight') speed = this.fight(dt, sp);
    else if (this.state === 'attack') { this.attack(dt * sp, tgt); k = 26; if (this.runNow) { speed = 14; gaitK = 1.1; } }
    else if (this.state === 'stagger') { Object.assign(tgt, { np: -0.55, hp: -0.3, hr: 0.4, br: 0.16 * Math.sin(this.st * 9), by: -0.25, jw: 0.5, bp: -0.08, lfl: -0.3, lbr: 0.3 }); k = 16; if (this.st > 1.5) this.toFight(0.3); }
    else if (this.state === 'stun') { Object.assign(tgt, { np: 0.5 + 0.12 * Math.sin(this.st * 5), ny: 0.4 * Math.sin(this.st * 4), hr: 0.3 * Math.sin(this.st * 5), by: -0.55, lfl: -0.3, lfr: -0.25, kfl: 0.5, kfr: 0.5 }); if (this.st > 3.2) this.toFight(0.4); }
    else if (this.state === 'topple' || this.state === 'trap') {
      const f = this.state === 'topple' ? DOWN[D.gait].fall : { by: D.gait === 'bird' ? -1.0 : -0.8, np: -0.4 + 0.3 * Math.sin(this.st * 9), ny: 0.5 * Math.sin(this.st * 7), jw: 0.4, wo: 0.7, wf: 0.4 * Math.sin(this.st * 12) };
      Object.assign(tgt, f); const w = Math.sin(this.st * 11);
      for (const L of LEGS) { tgt['l' + L] = (f['l' + L] || 0) + 0.45 * Math.sin(this.st * 10 + L.charCodeAt(1)); tgt['k' + L] = 0.5 + 0.3 * w; }
      tgt.ny = (tgt.ny || 0) + 0.25 * w; tgt.ts = 0.7 * Math.sin(this.st * 6); k = 12;
      if (this.st > this.downT) { if (this.state === 'trap') g.endTrap(); this.toFight(0.5); }
    } else if (this.state === 'flee') speed = this.flee(dt);
    else if (this.state === 'sleep') { Object.assign(tgt, DOWN[D.gait].sleep); tgt.by += Math.sin(this.t * 1.6) * 0.06; k = 4; this.hp = Math.min(this.maxHp * 0.4, this.hp + this.maxHp * 0.003 * dt); if (Math.random() < dt * 1.4) { const p = this.bone('head', [0.3, 0.8, 0.3]); g.fx.num(p, 'z', 'zz'); } }
    else if (this.dead) { Object.assign(tgt, this.state === 'caught' ? DOWN[D.gait].sleep : { ...DOWN[D.gait].fall, np: 0.45, hp: 0.2, jw: 0.35, lfl: -0.5, lfr: -0.2, lbl: 0.3, lbr: 0.5 }); k = 5; }

    // เดิน/วิ่ง และหายใจ
    this.spd = damp(this.spd, speed, 8, dt);
    if (!this.dead && this.state !== 'topple' && this.state !== 'trap' && this.state !== 'sleep') this.gait(tgt, dt * (this.state === 'attack' ? sp : 1), gaitK);
    if (this.fly) for (const [c, v] of [['wo', 1], ['wf', Math.sin(this.t * 7.5) * 0.7 + 0.05], ['lfl', 0.6], ['lfr', 0.5], ['kfl', 0.5], ['kfr', 0.6], ['bp', -0.12], ['by', Math.sin(this.t * 7.5 + 2) * 0.18]]) if (!(c in tgt)) tgt[c] = v; else if (c === 'by') tgt.by += v;
    blendPose(this.pose, tgt, k, dt);

    this.alt = damp(this.alt, this.fly ? 4.3 : 0, this.fly ? 2.6 : 9, dt); if (this.alt < 0.02) this.alt = 0;
    if (!this.dead && this.state !== 'attack') { const h = g.world.collide(this.pos, D.radius); if (h && (this.state === 'roam' || this.state === 'flee') && this.avoid <= 0) { this.avoid = 1.6; this.side = Math.random() < 0.5 ? 1 : -1; } }
    if (this.avoid > 0) this.avoid -= dt;
    { const d = this.dist(g.player); this.rig.group.visible = !this.gone && d < 420; this.rig.meshes[1].visible = d < (LOWPOLY ? 45 : 110); this.rig.meshes[0].castShadow = d < 60 || !LOWPOLY; }
    // แสงตามอารมณ์
    const u = this.rig.u, rageK = this.rage > 0 ? 1 : 0;
    u.uFlash.value = damp(u.uFlash.value, 0, 14, dt);
    u.uRim.value = damp(u.uRim.value, rageK ? 1.3 + 0.4 * Math.sin(this.t * 6) : 0.35, 4, dt);
    u.uRimCol.value.lerp(rageK ? C('#ff4a26') : this.uRim0, 1 - Math.exp(-4 * dt));
    if (this.id === 'kala') u.uGlow.value = damp(u.uGlow.value, this.dead ? 0 : this.nova ? 1.6 + 0.6 * Math.sin(this.t * 24) : rageK ? 1.35 : this.tired > 0 ? 0.35 : 0.85, 3, dt);
    if (rageK && Math.random() < dt * 22) { const p = this.bone('head', [rnd(-0.6, 0.6), -0.2, 1.2]); g.fx.p(p.x, p.y, p.z, rnd(-1, 1), rnd(0.5, 1.5), rnd(-1, 1), '#fff0e0', 0.5, 0.6, { kind: 3, grow: 1.5 }); }
    if (this.glowFx) { this.glowFx.t -= dt; const p = this.bone('head', [0, -0.1, 1.2]); for (let i = 0; i < 3; i++) { const a = rnd(TAU), b = rnd(TAU); g.fx.p(p.x + Math.cos(a) * 1.6, p.y + Math.sin(b) * 1.3, p.z + Math.sin(a) * 1.6, -Math.cos(a) * 5, -Math.sin(b) * 4, -Math.sin(a) * 5, this.glowFx.hex, 0.45, 0.3, { kind: 1, drag: 0 }); } if (this.glowFx.t <= 0) this.glowFx = null; }
    if (this.id === 'kala' && !this.dead && this.rig.group.visible) { const p = this.bone('neck', [0, 1, 0.6]); g.world.glows.add('kala', p.x, p.y, p.z, '#ff6a2a', (1.2 + 2 * g.world.night) * u.uGlow.value, 20, 30); }
    if (this.id === 'kala' && !this.dead && Math.random() < dt * 14) { const p = this.bone('neck', [rnd(-0.9, 0.9), rnd(0, 1.3), rnd(-0.8, 0.6)]); g.fx.p(p.x, p.y, p.z, rnd(-0.4, 0.4), rnd(1.5, 3), rnd(-0.4, 0.4), pick(['#ff7a26', '#ffc23c']), rnd(0.12, 0.3), 0.9, { kind: 1 }); }
    this.sync();
    if (this.state === 'attack' && this.a) this.strikes();
  }
  sync() {
    const G = this.rig.group; G.position.set(this.pos.x, this.g.world.height(this.pos.x, this.pos.z) + this.alt, this.pos.z);
    // เอนตัวตามความลาดของพื้น
    const W = this.g.world, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), { x, z } = this.pos, fl = this.fly ? 0 : 1, a = 1.8;
    this.pit += (-Math.atan((W.height(x + fx * a, z + fz * a) - W.height(x - fx * a, z - fz * a)) / (2 * a)) * 0.85 * fl - this.pit) * 0.16; this.rol += (Math.atan((W.height(x + fz * a, z - fx * a) - W.height(x - fz * a, z + fx * a)) / (2 * a)) * 0.6 * fl - this.rol) * 0.16;
    G.rotation.set(this.pit, this.yaw, this.rol, 'YXZ');
    poseBeast(this.rig, this.pose, this); G.updateMatrixWorld(true);
  }
  gait(o, dt, gk) {
    const s = this.spd, D = this.D; if (this.fly) return;
    this.ph += s * dt * (D.gait === 'croc' ? 1.5 : D.gait === 'bird' ? 1.25 : 1.05) * gk;
    const w = clamp(s / D.walk, 0, 1), run = smooth((s - D.walk) / (D.run - D.walk)), p = this.ph, limp = this.state === 'flee' ? 0.35 : 0;
    const add = (c, v) => { o[c] = (o[c] || 0) + v; };
    const leg = (L, off, A, B) => { const q = p + off; add('l' + L, Math.sin(q) * A * w); add('k' + L, Math.max(0, -Math.cos(q)) * B * w); };
    if (D.gait === 'bird') { leg('fl', 0, 0.5 + run * 0.3, 1.0); leg('fr', PI, 0.5 + run * 0.3, 1.0); add('np', Math.sin(p * 2) * 0.1 * w + run * 0.25); add('by', Math.abs(Math.sin(p)) * 0.12 * w); add('br', Math.sin(p) * 0.06 * w); add('bp', run * 0.2); add('wo', run * 0.35); }
    else {
      const A = lerp(0.42, 0.8, run), B = lerp(0.6, 1.2, run);
      leg('fl', 0, A, B); leg('fr', lerp(PI, 0.6, run), A, B); leg('bl', lerp(PI, PI + 0.3, run), A, B); leg('br', lerp(0, PI + 0.9, run), A, B);
      if (D.gait === 'croc') { add('byaw', Math.sin(p) * 0.1 * w); add('ts', -Math.sin(p - 0.6) * 0.7 * w); add('ny', -Math.sin(p) * 0.12 * w); }
      else { add('by', (Math.abs(Math.sin(p)) * lerp(0.08, 0.3, run) - run * 0.05) * w); add('bp', Math.sin(p + 0.5) * 0.12 * run); add('br', Math.sin(p) * 0.04 * w); add('np', run * 0.2 + Math.sin(p + 1) * 0.05 * w); }
      if (limp) { add('br', 0.1 * Math.sin(p)); add('by', -0.25 - 0.18 * Math.max(0, Math.sin(p))); add('np', 0.35); }
    }
    const step = Math.floor(p / PI); if (step !== this.lastStep) { this.lastStep = step; if (s > 1.2 && this.g.mode === 'hunt') this.g.tracks.step(this.id, this.pos.x, this.pos.z, this.yaw, step % 2 ? 1 : -1); if (s > 1.5) { this.g.audio.step(clamp(s / 10, 0.3, 1), this.dist(this.g.player)); const f = this.bone(step % 2 ? 'fl3' : 'fr3'); if (s > 5) { this.g.fx.dust(V(f.x, this.g.world.height(f.x, f.z) + 0.15, f.z), 4); this.g.shake(0.1, this.pos.x, this.pos.z); } } }
    const br = Math.sin(this.t * (this.tired > 0 ? 4.2 : 2)); add('by', br * 0.035); add('np', br * 0.03 + (this.tired > 0 ? 0.28 : 0)); add('tp', br * 0.12 + Math.sin(this.t * 0.9) * 0.25); add('ty', Math.sin(this.t * 1.1) * 0.35); if (this.tired > 0) add('jw', 0.3); add('wf', br * 0.03);
    if (this.state === 'fight' && !this.g.cine) { add('ny', clamp(this.bearing(), -0.9, 0.9) * 0.7); if (this.rage > 0) add('jw', 0.25); }
  }
  step(dt, ang, spd, rate) { this.yaw = turnTo(this.yaw, ang, rate * dt); this.pos.x += Math.sin(this.yaw) * spd * dt; this.pos.z += Math.cos(this.yaw) * spd * dt; }
  // เดินลาดตระเวนในลาน แล้วย้ายไปลานอื่นเป็นระยะ ทิ้งรอยเท้าไว้ตามทาง
  roam(dt) {
    if (this.g.cine) return 0;
    const S = this.terr.spots[this.si], far = Math.hypot(S.x - this.pos.x, S.z - this.pos.z) > 20;
    if ((this.mig -= dt) < 0) { this.mig = rnd(90, 160); this.si = (this.si + 1 + (Math.random() * 2 | 0)) % 3; this.way = null; this.wait = 0; }
    if (this.sees()) return this.notice(), 0;
    if (!this.way || Math.hypot(this.way.x - this.pos.x, this.way.z - this.pos.z) < 2.5 || (this.st > 16 && !far)) {
      if (this.wait === undefined) this.wait = rnd(1.5, 5); if ((this.wait -= dt) > 0) return 0;
      this.wait = undefined; this.st = 0; const a = rnd(TAU), q = rnd(3, 13), T = this.terr.spots[this.si]; this.way = { x: T.x + Math.cos(a) * q, z: T.z + Math.sin(a) * q };
    }
    const v = far ? this.D.walk * 1.7 : this.D.walk; this.step(dt, Math.atan2(this.way.x - this.pos.x, this.way.z - this.pos.z) + (this.avoid > 0 ? 1.25 * this.side : 0), v, 1.4); return v;
  }
  sees() { const P = this.g.player; if (P.state === 'faint' || this.g.mode !== 'hunt') return false; const d = this.dist(P); return d < 9 || (d < 23 && Math.abs(this.bearing(P)) < 1.15); }
  notice() { this.g.spotted(this); this.startRoar(); this.aware = true; }
  toFight(rest) { this.set('fight'); this.rest = rest; if (!this.aware) { this.aware = true; this.g.spotted(this); } }
  fight(dt, sp) {
    const g = this.g, d = this.dist(), b = this.bearing(), D = this.D;
    if (g.player.state === 'faint' || g.player.home || this.dist(g.player) > 85) { this.set('roam'); this.aware = false; this.mig = rnd(60, 110); g.lost(this); return 0; }
    this.rest -= dt * sp;
    if (this.pendingRage && !this.fly) return this.startRoar(), 0;
    if (!this.fled && !this.fly && this.rage <= 0 && this.hp < this.maxHp * 0.22) { this.fled = true; this.set('flee'); g.ui.note(`${D.name}กะเผลกหนีกลับรัง ตามไป!`, 'good'); return 0; }
    if (this.rest <= 0) { const A = this.choose(); if (A) { this.begin(A); return 0; } if (this.rest < -4.5) this.rest = 0; }
    const want = d > D.prefer + 1.2, far = d > 11, spd = want ? (far || this.rage > 0 ? D.run : D.walk * 1.5) * sp : 0, face = Math.abs(b) < 0.9;
    if (this.fly) { this.step(dt, this.yaw + b, d > 9 ? 6 : d < 5 ? -3 : 0, D.turn * 1.4); return 0; }
    this.step(dt, this.yaw + b, face ? spd : spd * 0.3, D.turn * sp * (Math.abs(b) > 1.6 ? 1.3 : 1));
    return Math.max(face ? spd : 0, Math.abs(b) > 0.35 ? D.walk * 0.8 : 0);
  }
  flee(dt) {
    const N = this.terr.den, d = Math.hypot(this.pos.x - N.x, this.pos.z - N.z);
    if (d < 3) { this.set('sleep'); this.g.ui.note(`${this.D.name}หลับแล้ว ฟันครั้งแรกแรง 3 เท่า`, 'good'); this.g.audio.setMood('explore'); return 0; }
    this.si = 2; const v = this.dist(this.g.player) > 16 ? 5.2 : 7; this.step(dt, Math.atan2(N.x - this.pos.x, N.z - this.pos.z) + (this.avoid > 0 ? 1.25 * this.side : 0), v, 1.8); return v;
  }
  attack(dt, tgt) {
    const A = this.a, t = (this.at += dt);
    const g = this.g, T = this.target; this.runNow = A.run && t > A.run[0] && t < A.run[1];
    sampleClip(A.clip, t, tgt);
    if (A.aim && t > A.aim[0] && t < A.aim[1]) this.yaw = turnTo(this.yaw, this.yaw + this.bearing(), A.aim[2] * dt);
    if (A.move) for (const [a, b, s, turn] of A.move) if (t > a && t < b) {
      if (turn) this.yaw = turnTo(this.yaw, this.yaw + this.bearing(), turn * dt);
      this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt;
      const hit = !this.fly && g.world.collide(this.pos, this.D.radius);
      if (hit && A.wall && (hit.rock || hit.wall) && !this.wallHit && t > a + 0.15) { this.wallHit = true; g.shake(1, this.pos.x, this.pos.z); g.audio.boom(1); g.fx.dust(this.bone('head'), 24, '#b9ae94', 0.8); if (hit.rock) { this.set('stun'); this.runNow = false; g.ui.note('ชนหินเต็มแรง มึนไปเลย!', 'good'); this.damagePart('head', 160); return; } }
      if (A.fire && Math.random() < 0.8) { const p = this.bone('body', [rnd(-0.8, 0.8), -1.8, -1]); g.fx.p(p.x, p.y, p.z, 0, 2, 0, pick(['#ff5a14', '#ffc23c']), 1.1, 0.6, { kind: 1 }); }
    } else if (t > b && t < b + 0.3 && A.run) { const f = (1 - (t - b) / 0.3) * s * 0.4 * dt; this.pos.x += Math.sin(this.yaw) * f; this.pos.z += Math.cos(this.yaw) * f; if (Math.random() < 0.5) g.fx.dust(this.bone('fl3'), 2); }
    if (A.side && t > A.side[0] && t < A.side[1]) { const y = this.yaw + PI / 2 * this.sideDir, s = A.side[2] * dt; this.pos.x += Math.sin(y) * s; this.pos.z += Math.cos(y) * s; tgt.br *= -this.sideDir; g.world.collide(this.pos, this.D.radius); if (Math.random() < 0.4) g.fx.dust(V(this.pos.x, g.world.height(this.pos.x, this.pos.z) + 0.2, this.pos.z), 3); } else if (A.side && tgt.br) tgt.br *= -this.sideDir;
    if (A.leap && t > A.leap[0] && t < A.leap[1]) { if (!this.lv) this.lv = clamp(this.dist() - 2.6, 1, 17) / (A.leap[1] - A.leap[0]); this.pos.x += Math.sin(this.yaw) * this.lv * dt; this.pos.z += Math.cos(this.yaw) * this.lv * dt; g.world.collide(this.pos, this.D.radius); }
    if (this.tr) {
      const r = this.tr; r.t -= dt;
      if (r.t > r.lock) { const f = 1 - Math.exp(-6 * dt); this.pos.x += (T.pos.x - this.pos.x) * f; this.pos.z += (T.pos.z - this.pos.z) * f; if (!r.air && Math.random() < 0.5) g.fx.dust(V(this.pos.x, g.world.height(this.pos.x, this.pos.z) + 0.1, this.pos.z), 2); }
      else if (!r.mk) { r.mk = true; g.haz.mark(this.pos.x, this.pos.z, 3.1, r.t + 0.1, 0, 'dive', this); g.audio.rumble(); }
      if (r.t <= 0) { this.tr = null; this.yaw += this.bearing() * 0.9; }
    }
    if (A.ev) A.ev.forEach(([et, fn], i) => { if (t >= et && !this.done['e' + i]) { this.done['e' + i] = 1; if (this.a === A) fn(this); } });
    if (this.a !== A) return;
    if (A.land && t > 1.22) this.fly = false;
    if (A.breath && t > A.breath[0] && t < A.breath[1]) this.breath(A.breath[2]);
    if (t >= A.dur) {
      this.runNow = false;
      if (A.turnBy) { this.yaw += A.turnBy; this.pose.byaw = (this.pose.byaw || 0) - A.turnBy; }
      if (A.tire) { this.tired = Math.max(this.tired, A.tire); this.rage = 0; g.ui.note(`${this.D.name}หมดแรงจากไฟกัลป์ ลุยเลย!`, 'good'); }
      const [a, b] = this.D.rest; this.toFight(A.id === 'roar' ? 0.35 : rnd(a, b) * (this.tired > 0 ? 2.1 : this.rage > 0 ? 0.6 : 1));
    }
  }
  breath(B) {
    const g = this.g, m = this.bone('head', [0, -0.25, B.kind === 'water' ? 2.0 : 1.3]), a = this.yaw + (this.pose.byaw || 0) + (this.pose.ny || 0) + (this.pose.hy || 0), gy = g.world.height(m.x, m.z);
    const down = (gy + 0.4 - m.y) / (B.len * 0.55), water = B.kind === 'water', S = water ? 34 : 17;
    for (let i = 0; i < (water ? 7 : 6); i++) { const q = a + rnd(-B.half, B.half) * (water ? 0.5 : 0.9), f = rnd(0, water ? 0.6 : 0.2); g.fx.p(m.x + Math.sin(q) * f, m.y, m.z + Math.cos(q) * f, Math.sin(q) * S, down * S * rnd(0.8, 1.1), Math.cos(q) * S, water ? pick(['#9fe8f0', '#e8ffff', '#5fc0dc']) : pick(['#ff5a14', '#ffc23c', '#ffe9a0', '#d8280f']), water ? rnd(0.3, 0.7) : rnd(0.7, 1.5), B.len / S, { kind: water || i % 3 ? 0 : 1, drag: water ? 0.1 : 0.9, grow: water ? 0.6 : 1.4 }); }
    if (water) { const x = m.x + Math.sin(a) * B.len * 0.6, z = m.z + Math.cos(a) * B.len * 0.6; g.fx.burst(V(x, g.world.height(x, z) + 0.2, z), 2, '#e8ffff', { sp: 4, up: 3, size: 0.4, ttl: 0.4, grav: 12 }); }
    if (!water) g.world.glows.add('breath', m.x + Math.sin(a) * 4, m.y, m.z + Math.cos(a) * 4, '#ff7a2a', 5, 26, 60);
    if ((this.brT = (this.brT || 0) + 1) % 5 === 0) g.audio.breath(water);
    g.haz.victims(v => { if (this.done['b' + (v === g.player)]) return; const dx = v.pos.x - m.x, dz = v.pos.z - m.z, d = Math.hypot(dx, dz); if (d < B.len && Math.abs(angDiff(a, Math.atan2(dx, dz))) < B.half + 0.5 / Math.max(1, d) && v.hurt(B.dmg * this.dmgMul, { x: m.x, z: m.z }, { kb: B.kb, big: 1, kind: B.kind })) this.done['b' + (v === g.player)] = 1; });
  }
  strikes() {
    const A = this.a, t = this.at; if (!A.hits) return;
    A.hits.forEach(([t0, t1, dmg, list, o], i) => {
      if (t < t0 || t > t1) return;
      this.g.haz.victims(v => {
        const key = 'h' + i + (v === this.g.player); if (this.done[key]) return;
        for (const [bn, r, off] of list) {
          const p = this.bone(bn, off), R = (r * this.D.scale) + 0.42, dy = clamp(p.y, v.pos.y + 0.3, v.pos.y + 1.5) - p.y;
          if ((p.x - v.pos.x) ** 2 + (p.z - v.pos.z) ** 2 + dy * dy < R * R) { if (v.hurt(dmg * this.dmgMul * (this.rage > 0 ? 1.15 : 1), this.pos, o)) this.done[key] = 1; break; }
        }
      });
    });
  }

  // ── ฝั่งโดนโจมตี ──
  // จุดโดนที่ใกล้ที่สุดกับทรงกลม p รัศมี r
  probe(p, r) {
    if (this.a && this.a.hide && this.at > this.a.hide[0] && this.at < this.a.hide[1]) return null;
    let best = null, bd = 1e9;
    for (const q of this.parts) for (let i = 0; i < q.at.length; i++) {
      if (q.cut && q.broken && i >= q.cut - 1) break;
      const [bn, br, off] = q.at[i], w = this.bone(bn, off), d = w.distanceTo(p) - br * this.D.scale - r;
      const score = d - (q.hz > 0.6 ? 0.25 : 0);
      if (d < 0 && score < bd) { bd = score; best = { part: q, at: w }; }
    }
    return best;
  }
  damagePart(id, n) { const q = this.parts.find(p => p.id === id); if (q) this.wear(q, n); }
  hurtRaw(n) { this.hp -= n; if (this.hp <= 0 && !this.dead) this.die(); }
  hit(q, dmg, o = {}) {
    if (this.dead) return 0;
    const g = this.g; let sleep = false;
    if (this.state === 'sleep') { dmg *= 3; sleep = true; }
    if (this.state === 'topple' || this.state === 'trap' || this.state === 'stun') dmg *= 1.1;
    dmg = Math.max(1, Math.round(dmg));
    this.rig.u.uFlash.value = Math.max(this.rig.u.uFlash.value, o.big ? 0.4 : 0.22);
    this.hp -= dmg; this.rageAcc += dmg;
    if (this.rage <= 0 && this.tired <= 0 && this.rageAcc > this.maxHp * 0.17) { this.rageAcc = 0; this.pendingRage = true; }
    if (o.poison && this.poison <= 0 && (this.poisonAcc += o.poison) > 100 * (1 + this.trapRes * 0.5)) { this.poisonAcc = 0; this.poison = 22; g.ui.note('อสูรติดพิษ', 'good'); }
    if (this.hp <= 0) { this.die(); return dmg; }
    if (sleep) { this.set('stagger'); g.audio.roar(this.id, 0.7, 1.2); g.audio.setMood('battle'); }
    else if (this.state === 'roam') { this.notice(); }
    this.wear(q, dmg * (o.stag || 1));
    return dmg;
  }
  wear(q, n) {
    const g = this.g;
    q.acc += n; if (q.acc < q.hp || this.dead) return;
    q.acc = 0; q.lv++; q.hp *= 1.25;
    if (q.brk && !q.broken && q.lv >= q.brk) this.breakPart(q);
    if (this.state === 'trap' || this.state === 'topple') return;
    if (this.a && this.a.hide && this.at > this.a.hide[0] - 0.3 && this.at < this.a.hide[1] + 0.3) return;
    this.tr = null; this.nova = 0; this.runNow = false; this.glowFx = null;
    if (this.fly && this.airN >= 0) { this.fly = false; this.fall(5.5); g.ui.note(`${this.D.name}ร่วงลงมาแล้ว!`, 'good'); g.audio.boom(0.8); g.shake(0.9, this.pos.x, this.pos.z); }
    else if (q.topple) { this.fall(4.6); g.ui.note(`${this.D.name}ล้มลง รุมเลย!`, 'good'); }
    else { this.set('stagger'); g.audio.roar(this.id, 0.45, 1.35); }
  }
  fall(t) { this.set('topple'); this.downT = t; this.g.audio.roar(this.id, 0.5, 1.4); this.g.later(0.25, () => this.g.fx.dust(V(this.pos.x, this.g.world.height(this.pos.x, this.pos.z) + 0.3, this.pos.z), 24, undefined, 0.9)); }
  breakPart(q) {
    const b = this.rig.b, g = this.g; q.broken = true;
    const p = this.bone(q.at[Math.min(q.at.length - 1, 1)][0]); g.fx.hit(p, true, ['#ffd45a', '#fff6cf', '#c4242f']); g.audio.crack(); g.stop(0.16);
    if (q.id === 'head') { b.hornL.scale.setScalar(0.42); b.hornR.scale.setScalar(0.62); g.ui.note(this.id === 'kala' ? 'เขาหัก!' : 'งาหัก!', 'brk'); }
    else if (q.id === 'tail') {
      const n = 'tail' + q.cut, w = this.bone(n); b[n].scale.setScalar(0.001);
      g.dropTail(this, w); g.ui.note('ตัดหางขาด!', 'brk');
    } else if (q.id === 'wing') { b.wingL3.scale.setScalar(0.55); b.wingR3.scale.setScalar(0.55); g.ui.note('ปีกหัก!', 'brk'); }
    else g.ui.note(`${q.name}แตก!`, 'brk');
    g.onBreak(q.id);
  }
  tryTrap() {
    if (this.dead || this.fly || this.state === 'trap' || (this.a && this.a.hide && this.at > 0.6 && this.at < 3.2)) return false;
    if (this.hp < this.maxHp * 0.16) { this.set('caught'); this.hp = Math.max(1, this.hp); this.g.monsterDown(this, true); return true; }
    this.set('trap'); this.runNow = false; this.tr = null; this.downT = Math.max(3.5, 8 - this.trapRes * 1.8); this.trapRes++; return true;
  }
  die() { this.hp = 0; this.fly = false; this.set('dead'); this.rage = 0; this.poison = 0; this.nova = 0; this.tr = null; this.runNow = false; this.g.monsterDown(this, false); }
  dispose() { this.g.scene.remove(this.rig.group); this.rig.dispose(); }
}
