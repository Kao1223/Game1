'use strict';
// ───────── พราน: การเคลื่อนที่ คอมโบ ไอเท็ม และการรับความเสียหาย ─────────
const SPEED = { ngao: 4.5, daab: 5.7, bow: 5.3 };
const _p0 = V(), _p1 = V(), _s = V();

class Player {
  constructor(g, S) {
    this.g = g; this.S = S; this.type = S.type; this.wt = S.weapon[S.type]; this.plus = S.plus[S.type + this.wt] || 0; this.ar = S.armor;
    this.rig = buildHunter(this.ar); g.scene.add(this.rig.group);
    this.pos = V(); this.vel = V(); this.pv = V(); this.yaw = 0; this.pose = {}; this.t = 0; this.st = 0; this.ph = 0; this.state = 'free';
    const meal = S.meal;
    this.maxHp = this.hp = this.red = 100 + (this.ar === 1 ? 25 : 0) + (meal === 'gaiyang' ? 25 : 0);
    this.maxSt = this.sta = 100; this.staWait = 0; this.sharp = 100; this.spirit = 0; this.poison = 0; this.inv = 0;
    this.atk = W_ATK[this.wt] * (1 + this.plus * PLUS_ATK) * (meal === 'tomyam' ? 1.1 : 1) * (this.ar === 4 ? 1.12 : 1);
    this.def = A_DEF[this.ar]; this.staRegen = meal === 'somtam' ? 1.45 : 1;
    this.items = { potion: 8, bomb: 2, trap: 1 };
    this.arm();
    this.sheathed = false; this.sheath(true);
    this.trails = this.type === 'bow' ? [] : this.wp.map(() => g.fx.trail(this.wt === 4 ? '#ff7a26' : this.wt === 2 ? '#7ff0b8' : this.wt === 3 ? '#8fe8c4' : '#fff0c4', 16));
    this.sync();
  }
  arm() {
    this.wp = this.type === 'daab' ? [buildWeapon('daab', this.wt), buildWeapon('daab', this.wt)] : [buildWeapon(this.type, this.wt)];
    this.prev = this.wp.map(() => [V(), V()]);
  }
  sheath(on) {
    if (on === this.sheathed) return; this.sheathed = on;
    const b = this.rig.b;
    this.wp.forEach((w, i) => {
      w.position.set(0, 0, 0); w.rotation.set(0, 0, 0);
      if (!on) b[this.type === 'bow' || i ? 'handL' : 'handR'].add(w);
      else {
        b.back.add(w);
        if (this.type === 'ngao') { w.rotation.set(-PI / 2, 0, 0.6, 'ZXY'); w.position.set(0.32, -0.45, -0.04); }
        else if (this.type === 'daab') { w.rotation.set(PI / 2 + 0.1, 0, i ? -0.5 : 0.5, 'ZXY'); w.position.set(i ? 0.26 : -0.26, 0.38, -0.03 - i * 0.04); }
        else { w.rotation.set(0, -PI / 2, 0.55, 'ZXY'); w.position.set(0, -0.05, -0.02); }
      }
    });
  }
  go(state) { if (this.state === 'ride' && state !== 'ride') this.g.mount.leave(); this.state = state; this.st = 0; this.norm(); }
  norm() { for (const k of ['hyaw', 'hp']) if (this.pose[k]) this.pose[k] -= Math.round(this.pose[k] / TAU) * TAU; }
  get home() { return this.g.time - this.lastHit > 6 && this.g.world.isl.lands.some(t => Math.hypot(this.pos.x - t.camp.x, this.pos.z - t.camp.z) < 14); }
  use(n) { this.sta = Math.max(0, this.sta - n); this.staWait = 0.55; }
  aimYaw() { const m = this.g.monster; return m && !m.dead && this.g.locked ? Math.atan2(m.pos.x - this.pos.x, m.pos.z - this.pos.z) : null; }
  // ทิศโจมตี: ปุ่มเดิน > ล็อกเป้า > ช่วยเล็งอสูรที่อยู่ใกล้
  face(I) {
    const m = this.g.monster;
    if (I.mag > 0.3) { let y = I.yaw; if (m && !m.dead && m.dist(this) < 7 && !this.g.locked) { const a = Math.atan2(m.pos.x - this.pos.x, m.pos.z - this.pos.z); if (Math.abs(angDiff(y, a)) < 0.6) y = a; } return y; }
    const a = this.aimYaw(); if (a !== null) return a;
    if (m && !m.dead && m.dist(this) < 7.5) { const b = Math.atan2(m.pos.x - this.pos.x, m.pos.z - this.pos.z); if (Math.abs(angDiff(this.yaw, b)) < 1.2) return b; }
    return this.yaw;
  }

  update(dt, I) {
    const g = this.g; this.t += dt; this.st += dt; this.I = I;
    if (this.inv > 0) this.inv -= dt;
    if (this.staWait > 0) this.staWait -= dt; else if (this.state !== 'draw') this.sta = Math.min(this.maxSt, this.sta + 30 * this.staRegen * dt);
    if (this.hp < this.red && this.state !== 'faint' && this.poison <= 0) this.hp = Math.min(this.red, this.hp + 1.6 * dt);
    if (this.poison > 0 && this.state !== 'faint') { this.poison -= dt; this.hp = Math.max(1, this.hp - 2.2 * dt); if (Math.random() < dt * 6) g.fx.p(this.pos.x + rnd(-0.3, 0.3), this.pos.y + rnd(0.8, 1.7), this.pos.z + rnd(-0.3, 0.3), 0, 0.8, 0, '#b46ae0', 0.14, 0.6); }
    this.vel.set(0, 0, 0);
    let tgt = {}, k = 14;
    const S = this.state;
    if (S === 'free') tgt = this.free(dt, I);
    else if (S === 'attack') { tgt = this.attacking(dt, I); k = 34; }
    else if (S === 'charge') { tgt = this.charging(dt, I); k = 20; }
    else if (S === 'draw') { tgt = this.drawing(dt, I); k = 20; }
    else if (S === 'shot') { sampleClip(CLIPS[this.shotClip], this.st, tgt); k = 30; this.shotTick(I); }
    else if (S === 'roll') { sampleClip(CLIPS.roll, this.st, tgt); k = 40; const f = this.st < 0.42 ? 9.8 : 9.8 * clamp((0.68 - this.st) / 0.26, 0, 1) * 0.6; this.walk(this.yaw, f, dt); if (this.st > 0.5 && this.chainAny(I, true)) return this.finish(dt, tgt, k); if (this.st > 0.64) this.go('free'); }
    else if (S === 'flinch') { sampleClip(CLIPS.flinch, this.st, tgt); k = 30; if (this.st > 0.48) this.go('free'); }
    else if (S === 'knock') { sampleClip(CLIPS.knock, this.st, tgt); k = 26; if (this.st > 1.55) { this.inv = 0.8; this.go('free'); } }
    else if (S === 'cover') { sampleClip(CLIPS.cover, this.st, tgt); k = 26; if (this.st > 1.2) this.go('free'); }
    else if (S === 'faint') { sampleClip(CLIPS.faint, this.st, tgt); k = 16; }
    else if (S === 'cheer') { sampleClip(CLIPS.cheer, this.st, tgt); k = 14; if (this.st > 1.8) this.go('free'); }
    else if (S === 'act') { tgt = this.acting(dt, I); k = 16; }
    else if (S === 'ride') { tgt = this.riding(dt, I); k = 16; if (this.state !== 'ride') tgt = this.base(0); }
    this.finish(dt, tgt, k);
  }
  finish(dt, tgt, k) {
    const g = this.g, m = g.monster;
    if (this.pv.lengthSq() > 0.01) { this.pos.addScaledVector(this.pv, dt); this.pv.multiplyScalar(Math.exp(-5 * dt)); }
    if (m && !this.home0 && m.state !== 'caught') this.pushOut(m, dt);
    if (this.state !== 'ride') g.world.collide(this.pos, 0.38);
    const y = g.world.height(this.pos.x, this.pos.z), ride = this.state === 'ride'; this.pos.y = Math.max(y, -0.6); if (ride) this.pos.copy(g.mount.pos);
    blendPose(this.pose, tgt, k, dt); this.norm2();
    this.rig.u.uFlash.value = damp(this.rig.u.uFlash.value, 0, 10, dt);
    this.sync(); this.blades(dt);
  }
  norm2() { if (this.state === 'free') this.norm(); }
  sync() {
    const G = this.rig.group; G.position.copy(this.pos); G.rotation.y = this.yaw; poseHunter(this.rig, this.pose); G.updateMatrixWorld(true);
    if (this.sheathed) return;
    if (this.type === 'ngao' && !['act', 'cover', 'knock', 'faint', 'roll'].includes(this.state)) { ikArm(this.rig, 'L', this.wp[0].localToWorld(_p0.set(0, 0, 0.45)), this.state === 'free' && this.move0 ? 0.9 : 1); G.updateMatrixWorld(true); }
    if (this.type === 'bow') {
      const u = this.wp[0].userData, d = this.state === 'draw' ? clamp(this.st / 0.3, 0, 1) * 0.52 : 0; this.dr = d ? d : 0;
      u.string.setXYZ(1, 0, 0, -0.1 - this.dr); u.string.needsUpdate = true; u.arrow.visible = this.dr > 0.05; u.arrow.position.z = -0.1 - this.dr;
      if (this.dr > 0.02) { ikArm(this.rig, 'R', this.wp[0].localToWorld(_p0.set(0, 0, -0.1 - this.dr)), clamp(this.dr * 4, 0, 1)); G.updateMatrixWorld(true); }
    }
  }
  pushOut(m, dt) {
    const down = m.state === 'topple' || m.dead; if (m.a && m.a.hide && m.at > 0.8 && m.at < 2.7) return;
    for (const [bn, r, off] of PUSH[m.D.gait]) {
      const p = m.bone(bn, off); if (p.y - r * m.D.scale > this.pos.y + 1.7) continue;
      const dx = this.pos.x - p.x, dz = this.pos.z - p.z, d = Math.hypot(dx, dz) || 0.01, R = (r * (down ? 0.85 : 1)) * m.D.scale + 0.36;
      if (d < R) { const f = (R - d) * Math.min(1, 14 * dt); this.pos.x += dx / d * f; this.pos.z += dz / d * f; }
    }
  }
  // เดินขึ้นเนินช้าลง ชันเกินราว 53 องศาขึ้นไม่ได้ ลุยน้ำช้าลง
  grade(yaw, d = 0.7) { const W = this.g.world, { x, z } = this.pos, h = W.height(x, z), s = (W.height(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d) - h) / d; return clamp(1 - Math.max(0, s - 0.5) * 1.2, 0, 1) * (h < -0.3 ? 0.78 : 1); }
  walk(yaw, sp, dt) { sp *= this.grade(yaw); this.vel.set(Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp); this.pos.addScaledVector(this.vel, dt); }

  // ── ขี่ม้านิลมังกร ──
  mountUp() {
    const g = this.g, m = g.monster; if (m && m.aware && !m.dead && m.dist(this) < 45) return g.ui.hint('อสูรอยู่ใกล้เกินไป เรียกม้าไม่ได้'), g.audio.no();
    this.sheath(true); g.mount.call(this); this.go('ride'); this.dash = false;
  }
  riding(dt, I) {
    const g = this.g, M = g.mount, W = g.world;
    if (I.take('ride') || I.take('roll')) { this.inv = 0.4; this.go('free'); return {}; }
    if (I.peek('light') || I.peek('heavy') || I.peek('special')) { this.inv = 0.4; this.go('free'); this.chainAny(I); return {}; }
    if (I.take('interact')) { const c = g.tracks.clueNear(this.pos); if (c) g.tracks.examine(c); }
    const want = I.mag > 0.15 ? (I.sprint ? RIDE.dash : RIDE.cruise) * Math.min(1, I.mag * 1.1) : 0; if (I.mag > 0.15) { const turn = lerp(4.2, 1.5, clamp(M.sp / RIDE.dash, 0, 1)); M.yaw = turnTo(M.yaw, I.yaw, turn * dt); }
    this.pos.copy(M.pos); const f = this.grade(M.yaw, 1.6), off = I.mag > 0.15 ? Math.cos(clamp(angDiff(M.yaw, I.yaw), -1.4, 1.4)) : 1; M.sp = damp(M.sp, want * f * (0.35 + 0.65 * off), want > M.sp ? 1.3 : 2.6, dt); if (M.sp < 0.2) M.sp = 0;
    M.pos.x += Math.sin(M.yaw) * M.sp * dt; M.pos.z += Math.cos(M.yaw) * M.sp * dt; if (W.collide(M.pos, 0.85) && M.sp > 9) M.sp *= Math.exp(-7 * dt);
    this.yaw = M.yaw; this.vel.set(Math.sin(M.yaw) * M.sp, 0, Math.cos(M.yaw) * M.sp); M.update(dt); this.pos.copy(M.pos);
    const run = clamp(M.sp / RIDE.dash, 0, 1), b = M.pose.by || 0; return { hy: RIDE.seat + b, hp: M.pit * 0.6, tx: 0.12 + run * 0.4, hdx: -run * 0.2, lx: -1.15, mx: -1.15, lz: 0.42, mz: 0.42, kx: 1.15, nx: 1.15, ax: -0.75 - run * 0.2, ex: -0.75, bx: -0.75 - run * 0.2, fx: -0.75, ay: 0.25, by: -0.25 };
  }
  // ── เดินอิสระ ──
  free(dt, I) {
    if (this.chainAny(I)) return this.base(0);
    if (this.items_(I)) return this.base(0);
    const spr = I.sprint && I.mag > 0.4 && this.sta > 1 && !this.tiredRun; if (this.sta <= 1) this.tiredRun = true; if (this.sta > 30 || !I.sprint) this.tiredRun = false;
    if (spr) { this.sheath(true); if (this.g.mode === 'hunt') this.sta = Math.max(0, this.sta - 13 * dt); this.staWait = 0.35; }
    let sp = 0;
    if (I.mag > 0.12) {
      sp = (spr ? 9.0 : this.sheathed ? 6.5 : SPEED[this.type]) * Math.min(1, I.mag * 1.15);
      this.yaw = turnTo(this.yaw, I.yaw, 13 * dt); this.walk(this.yaw, sp, dt);
    }
    this.move0 = sp > 0.5; return this.base(sp, dt);
  }
  base(sp, dt = 0) {
    const o = this.sheathed ? {} : { ...STANCE[this.type] }, w = clamp(sp / 3, 0, 1), run = clamp((sp - 5) / 4, 0, 1);
    const b = Math.sin(this.t * 2.1) * 0.02; o.hy = (o.hy || 0) + b * 0.4; o.tx = (o.tx || 0) + b;
    if (sp > 0.2) {
      this.ph += dt * sp * (1.95 - run * 0.35); const p = this.ph, A = lerp(0.62, 1.0, run), s = Math.sin(p), c = Math.cos(p);
      o.lx = s * A * w - 0.08; o.kx = 0.15 + Math.max(0, -c) * (1.0 + run * 0.7) * w; o.mx = -s * A * w - 0.08; o.nx = 0.15 + Math.max(0, c) * (1.0 + run * 0.7) * w; o.lz = o.mz = 0;
      o.hy = -0.05 + Math.abs(c) * 0.06 * w; o.tx = (this.sheathed ? 0.14 : 0.2) + run * 0.25; o.hr = s * 0.04;
      if (this.sheathed) { o.ax = -s * (0.6 + run * 0.4) * w; o.ex = -0.7 - run * 0.7; o.bx = s * (0.6 + run * 0.4) * w; o.fx = -0.7 - run * 0.7; o.ty = s * 0.16; }
      const st = Math.floor(p / PI); if (st !== this.ls) { this.ls = st; this.g.audio.foot(run); const q = this.g.world, wet = q.wet(this.pos.x, this.pos.z); if (wet) this.g.fx.burst(this.pos, 4, '#d8fff4', { sp: 2, up: 2, size: 0.16, ttl: 0.4, grav: 10 }); else if (run > 0.4) this.g.fx.p(this.pos.x, this.pos.y + 0.1, this.pos.z, 0, 0.6, 0, '#d8c39a', 0.4, 0.5, { kind: 3, grow: 1 }); }
    }
    return o;
  }
  // รับคำสั่งถัดไป (ใช้ทั้งตอนยืนและตอนต่อคอมโบ)
  chainAny(I, fromRoll) {
    if (I.take('roll') && this.sta > 6) return this.roll(I), true;
    if (this.g.mode !== 'hunt' && !this.g.practice) return false;
    if (I.take('special')) { if (this.spirit >= 50) return this.special(I), true; this.g.ui.hint('พลังวิชาไม่พอ ฟันให้โดนเพื่อสะสม'); this.g.audio.no(); }
    if (I.take('heavy')) return this.heavy(I), true;
    if (I.take('light')) return this.light(I), true;
    return false;
  }
  roll(I) {
    this.use(20 * (this.ar === 3 ? 0.65 : 1)); this.yaw = I.mag > 0.3 ? I.yaw : this.yaw; this.go('roll'); this.dodged = false; this.g.audio.roll();
    this.g.fx.dust(V(this.pos.x, this.pos.y + 0.1, this.pos.z), 5, undefined, 0.4); this.trailsOff();
  }
  light(I) { this.sheath(false); if (this.type === 'bow') { this.go('draw'); this.lvl = -1; return; } this.start(this.type + '1', I); }
  heavy(I) {
    this.sheath(false);
    if (this.type === 'ngao') { this.yaw = this.face(I); this.go('charge'); this.lvl = -1; }
    else if (this.type === 'daab') { if (this.sta < 12) return this.go('free'); this.start('daabSpin', I); }
    else { if (this.sta < 14) return this.go('free'); this.use(24); this.yaw = this.face(I); this.go('draw'); this.triple = true; this.lvl = -1; }
  }
  special(I) {
    this.spirit -= 50; this.sheath(false); this.g.audio.special(); this.g.world.glows.flash(this.pos, '#ffd45a', 3.5, 16, 0.8); this.g.ui.shout(WEAPONS[this.type].sp); this.g.fx.ring(this.pos.x, this.pos.y, this.pos.z, 0.5, '#ffd45a', 0.4, { grow: 7 });
    if (this.type === 'bow') { this.yaw = this.face(I); this.go('shot'); this.shotClip = 'bowSp'; this.shotEv = 0.98; this.shotEnd = 1.65; this.inv = 0.6; } else this.start(this.type + 'Sp', I);
  }
  start(id, I, mv) {
    const M = MOVES[id]; if (M.st) this.use(M.st);
    this.yaw = this.face(I); this.mv = M; this.id = id; this.mvx = mv; this.go('attack'); this.done = {}; if (M.inv) this.inv = M.inv[1]; this.swung = {};
  }
  attacking(dt, I) {
    const M = this.mv, t = this.st, o = sampleClip(CLIPS[this.id], t, {}), last = M.hits[M.hits.length - 1][1];
    if (M.adv && t > M.adv[0] && t < M.adv[1]) { const m = this.g.monster, near = m && m.dist(this) < 1.6; if (!near) this.walk(this.yaw, M.adv[2] / (M.adv[1] - M.adv[0]), dt); }
    M.hits.forEach((h, i) => { if (t >= h[0] && !this.swung[i]) { this.swung[i] = 1; this.g.audio.slash(h[3], this.type); } });
    if (this.id.endsWith('Sp') && t < last && Math.random() < 0.7) { const p = this.pos; this.g.fx.p(p.x + rnd(-0.6, 0.6), p.y + rnd(0.2, 2), p.z + rnd(-0.6, 0.6), 0, 2, 0, '#ffd45a', 0.35, 0.4, { kind: 1 }); }
    if (['ngaoRelease', 'ngao3', 'ngaoSp', 'daabSp', 'ngao1'].includes(this.id) && t > last - 0.1 && !this.gnd) { this.gnd = true; const f = this.type === 'ngao' ? 2.2 : 1.3, x = this.pos.x + Math.sin(this.yaw) * f, z = this.pos.z + Math.cos(this.yaw) * f; this.g.fx.dust(V(x, this.g.world.height(x, z) + 0.15, z), this.id === 'ngao1' ? 5 : 12); if (this.id !== 'ngao1') this.g.shake(0.25); }
    const active = M.hits.some(h => t >= h[0] && t <= h[1]);
    if (!active && !(M.inv && t < M.inv[1]) && I.peek('roll') && this.sta > 6) { I.take('roll'); this.gnd = false; this.roll(I); return o; }
    if (t > M.chain) {
      if (I.take('light')) { this.gnd = false; this.start(M.next, I); return o; }
      if (I.peek('heavy') || I.peek('special')) { this.gnd = false; this.chainAny(I); return o; }
      if (I.mag > 0.5 && t > M.chain + 0.1) { this.gnd = false; this.go('free'); return o; }
    }
    if (t >= M.dur) { this.gnd = false; this.go('free'); }
    return o;
  }
  charging(dt, I) {
    const o = sampleClip(CLIPS.ngaoCharge, this.st, {}), g = this.g, L = this.st > 1.45 ? 2 : this.st > 0.85 ? 1 : this.st > 0.32 ? 0 : -1;
    if (I.mag > 0.4) this.yaw = turnTo(this.yaw, I.yaw, 2.2 * dt); else { const a = this.aimYaw(); if (a !== null) this.yaw = turnTo(this.yaw, a, 2.5 * dt); }
    const p = this.wp[0].localToWorld(_p0.set(0, 0, 1.5));
    if (L > this.lvl) { this.lvl = L; if (L > 0) { g.audio.level(L); g.fx.ring(this.pos.x, this.pos.y, this.pos.z, 0.4, L > 1 ? '#ff5a3a' : '#ffd45a', 0.35, { grow: 6 }); this.rig.u.uFlash.value = 0.35; } }
    if (L > 0) for (let i = 0; i < L + 1; i++) g.fx.p(p.x + rnd(-0.4, 0.4), p.y + rnd(-0.4, 0.4), p.z + rnd(-0.4, 0.4), 0, 1, 0, L > 1 ? '#ff5a3a' : '#ffd45a', 0.35, 0.3, { kind: 1 });
    o.tz = Math.sin(this.t * 40) * 0.012 * (L + 1);
    if (I.take('roll')) { this.roll(I); return o; }
    if ((!I.held('heavy') && this.st > 0.3) || this.st > 2.3) this.start('ngaoRelease', I, CHARGE_MV[Math.max(0, this.lvl)]);
    return o;
  }
  // ── ธนู ──
  aim() {
    const g = this.g, m = g.monster, from = this.rig.world('handL'), to = _s;
    if (m && !m.dead && g.locked) { to.copy(m.bone(m.D.parts[0].at[0][0])); if (m.state === 'attack' && m.a.hide) to.copy(m.pos); }
    else { const c = g.cam; c.getWorldDirection(to); to.multiplyScalar(34).add(c.position); }
    return { from, dir: to.clone().sub(from).normalize() };
  }
  drawing(dt, I) {
    const o = sampleClip(CLIPS.bowDraw, this.st, {}), A = this.aim(), yaw = Math.atan2(A.dir.x, A.dir.z), T = this.triple ? [0.3, 9, 9] : BOW_T, g = this.g;
    this.yaw = turnTo(this.yaw, yaw, 14 * dt);
    const el = Math.asin(clamp(A.dir.y, -1, 1)); o.tx = (o.tx || 0) - el * 0.5; o.bx -= el * 0.5;
    if (I.mag > 0.2) { this.pos.x += Math.sin(I.yaw) * 2.9 * dt; this.pos.z += Math.cos(I.yaw) * 2.9 * dt; this.vel.set(Math.sin(I.yaw) * 2.9, 0, Math.cos(I.yaw) * 2.9); this.ph += dt * 6; o.lx = 0.25 + Math.sin(this.ph) * 0.35; o.mx = -0.25 - Math.sin(this.ph) * 0.35; }
    this.sta = Math.max(0, this.sta - (this.triple ? 0 : 7) * dt); this.staWait = 0.4;
    const L = this.st > T[2] ? 2 : this.st > T[1] ? 1 : this.st > T[0] ? 0 : -1;
    if (L > this.lvl) { this.lvl = L; if (!this.triple) { g.audio.level(L); this.rig.u.uFlash.value = 0.12 + L * 0.1; } }
    if (L > 0) { const p = this.wp[0].localToWorld(_p0.set(0, 0, 0.45)); g.fx.p(p.x, p.y, p.z, rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(-0.5, 0.5), L > 1 ? '#ff5a3a' : '#ffd45a', 0.3, 0.2, { kind: 1 }); }
    if (I.take('roll') && this.sta > 6) { this.triple = false; this.roll(I); return o; }
    const rel = this.triple ? this.st > 0.32 : (!I.held('light') && this.st > 0.2) || this.sta <= 0;
    if (rel) {
      if (this.triple) for (const a of [-0.1, 0, 0.1]) this.fire(A, 24, a); else this.fire(A, BOW_MV[this.lvl + 1], 0, { lv: this.lvl });
      this.triple = false; this.go('shot'); this.shotClip = 'bowShot'; this.shotEv = 0; this.shotEnd = 0.36;
    }
    return o;
  }
  fire(A, mv, off = 0, o = {}) {
    const yaw = Math.atan2(A.dir.x, A.dir.z) + off, h = Math.hypot(A.dir.x, A.dir.z), v = V(Math.sin(yaw) * h, A.dir.y, Math.cos(yaw) * h).multiplyScalar(o.pierce ? 62 : 46);
    this.g.shoot(A.from.clone().addScaledVector(A.dir, 0.4), v, mv, { tier: this.wt, ...o }); this.g.audio.bow(o.pierce ? 2 : (o.lv || 0) / 2);
  }
  shotTick(I) {
    if (this.shotEv) {
      const A = this.aim(); this.yaw = turnTo(this.yaw, Math.atan2(A.dir.x, A.dir.z), 0.2);
      if (this.st < this.shotEv) { const p = this.rig.world('handL', [0, 0, 0.3]); for (let i = 0; i < 2; i++) { const a = rnd(TAU); this.g.fx.p(p.x + Math.cos(a), p.y + rnd(-0.7, 0.7), p.z + Math.sin(a), -Math.cos(a) * 4, 0, -Math.sin(a) * 4, '#ffd45a', 0.3, 0.25, { kind: 1, drag: 0 }); } }
      else { this.shotEv = 0; this.fire(A, 40, 0, { pierce: 6 }); this.g.shake(0.6); this.pv.set(-Math.sin(this.yaw) * 5, 0, -Math.cos(this.yaw) * 5); }
    } else if (this.st > this.shotEnd - 0.08 && this.chainAny(I)) return;
    if (this.st > this.shotEnd) this.go('free');
  }
  // ── ไอเท็มและการเก็บของ ──
  items_(I) {
    const g = this.g;
    if (I.take('ride')) { if (g.mode === 'hunt') this.mountUp(); return this.state !== 'free'; }
    if (I.take('interact')) { const n = g.nearest(); if (n && n.now) { n.fn(); return false; } if (n) { this.act('kneel', n.time, 0.9 * n.time, n.fn, n.pos); return true; } }
    if (g.mode !== 'hunt') return false;
    if (I.take('potion')) {
      if (this.items.potion <= 0) return g.ui.hint('ยาหมดแล้ว หาว่านยาในป่าเพิ่ม'), g.audio.no(), false;
      if (this.hp >= this.maxHp && this.poison <= 0) return g.ui.hint('พลังชีวิตเต็มอยู่แล้ว'), false;
      this.act('drink', 1.2, 0.8, () => { this.items.potion--; const h = 45 * (this.ar === 2 ? 1.35 : 1); this.heal(h); }); return true;
    }
    if (I.take('whet')) { if (this.type === 'bow') return g.ui.hint('ธนูไม่ต้องลับคม'), false; this.act('kneel', 1.7, 1.45, () => { this.sharp = 100; g.audio.level(1); g.fx.burst(this.rig.world('handR'), 12, '#fff6cf', { sp: 4, kind: 2, size: 0.3, ttl: 0.3 }); }); this.sharpening = true; return true; }
    if (I.take('bomb')) { if (this.items.bomb <= 0) return g.ui.hint('ระเบิดหมดแล้ว'), g.audio.no(), false; this.act('place', 0.8, 0.42, () => { this.items.bomb--; g.placeBomb(this.ahead(1.1)); }); return true; }
    if (I.take('trap')) { if (this.items.trap <= 0) return g.ui.hint('กับดักหมดแล้ว'), g.audio.no(), false; this.act('place', 1.0, 0.7, () => { this.items.trap--; g.placeTrap(this.ahead(0.8)); }, null, 0.8); return true; }
    return false;
  }
  ahead(d) { return V(this.pos.x + Math.sin(this.yaw) * d, 0, this.pos.z + Math.cos(this.yaw) * d); }
  heal(h) { this.hp = Math.min(this.maxHp, this.hp + h); this.red = Math.max(this.red, this.hp); this.poison = 0; this.g.audio.heal(); this.g.fx.burst(V(this.pos.x, this.pos.y + 0.6, this.pos.z), 16, ['#8ff0a0', '#e8ffd0'], { sp: 1.5, up: 2.2, size: 0.3, ttl: 0.8, kind: 1, spread: 0.5 }); this.g.fx.num(V(this.pos.x, this.pos.y + 1.9, this.pos.z), '+' + Math.round(h), 'heal'); }
  act(c, dur, at, fn, look, rate = 1) { this.sheath(true); if (look) this.yaw = Math.atan2(look.x - this.pos.x, look.z - this.pos.z); this.go('act'); this.ac = { c, dur, at, fn, rate }; this.sharpening = false; }
  acting(dt, I) {
    const a = this.ac, o = sampleClip(CLIPS[a.c], this.st * a.rate, {});
    if (a.c === 'drink') { if (I.mag > 0.2) { this.yaw = turnTo(this.yaw, I.yaw, 7 * dt); this.walk(this.yaw, 2.4, dt); this.ph += dt * 5; o.lx = Math.sin(this.ph) * 0.4; o.mx = -o.lx; } }
    if (a.c === 'kneel') { o.ax += Math.sin(this.t * 14) * 0.25; if (this.sharpening && Math.random() < 0.3) { this.g.fx.p(this.pos.x + Math.sin(this.yaw) * 0.5, this.pos.y + 0.6, this.pos.z + Math.cos(this.yaw) * 0.5, rnd(-2, 2), rnd(1, 3), rnd(-2, 2), '#ffe9a0', 0.12, 0.3, { kind: 2, grav: 8 }); if (Math.random() < 0.25) this.g.audio.whet(); } }
    if (I.peek('roll') && this.st > 0.12) { I.take('roll'); this.roll(I); return o; }
    if (this.st >= a.at && a.fn) { const f = a.fn; a.fn = null; f(); }
    if (this.state === 'act' && this.st >= a.dur) this.go('free');
    return o;
  }
  // ── การฟันโดน ──
  trailsOff() { this.gnd = false; }
  blades(dt) {
    if (this.type === 'bow' || this.sheathed) return;
    const W = WTYPE[this.type], atk = this.state === 'attack', M = this.mv, t = this.st;
    const win = atk ? M.hits.findIndex((h, i) => t >= h[0] && t <= h[1] && !this.done[i]) : -1, show = atk && M.hits.some(h => t >= h[0] - 0.05 && t <= h[1] + 0.03);
    let best = null, bp = null;
    this.wp.forEach((w, i) => {
      const a = w.localToWorld(_p0.set(0, 0, W.base)), b = w.localToWorld(_p1.set(0, 0.02, W.tip)), P = this.prev[i];
      if (show) this.trails[i].push(a, b);
      const m = this.g.monster;
      if (win >= 0 && m && !m.dead) for (let s = 1; s <= 4; s++) for (let q = 0; q <= 4; q++) {
        const f = s / 4, u = q / 4;
        _s.set(lerp(lerp(P[0].x, a.x, f), lerp(P[1].x, b.x, f), u), lerp(lerp(P[0].y, a.y, f), lerp(P[1].y, b.y, f), u), lerp(lerp(P[0].z, a.z, f), lerp(P[1].z, b.z, f), u));
        const h = m.probe(_s, 0.34); if (h && (!best || h.part.hz > best.part.hz)) { best = h; bp = _s.clone(); }
      }
      P[0].copy(a); P[1].copy(b);
    });
    if (best) { const h = M.hits[win]; this.done[win] = 1; this.strike(best.part, bp, this.mvx && win === 0 ? this.mvx : h[2], h[3]); }
  }
  strike(q, at, mv, heavy, o = {}) {
    const g = this.g, m = g.monster, blunt = this.type !== 'bow' && this.sharp < 20, sh = this.type === 'bow' ? 1 : this.sharp > 50 ? 1.1 : this.sharp >= 20 ? 1 : 0.7;
    const crit = Math.random() < W_CRIT[this.wt], anger = this.ar === 4 && this.hp < this.maxHp * 0.4 ? 1.28 : 1;
    let d = this.atk * mv / 100 * q.hz * sh * (crit ? 1.3 : 1) * anger * rnd(0.96, 1.04) * (this.wt === 4 ? 1.18 : 1);
    d = m.hit(q, d, { stag: this.wt === 1 ? 1.35 : 1, poison: this.wt === 2 ? mv * 0.42 : 0, big: heavy });
    if (this.type !== 'bow') this.sharp = Math.max(0, this.sharp - (this.type === 'daab' ? 0.55 : 1.3));
    if (blunt && !this.warned) { this.warned = true; g.ui.hint('อาวุธทื่อแล้ว ลับคมด้วยหินลับ'); setTimeout(() => { this.warned = false; }, 12000); }
    if (!this.id || !this.id.endsWith('Sp') || this.state !== 'attack') this.spirit = Math.min(100, this.spirit + mv * (this.type === 'bow' ? 0.24 : 0.17));
    g.fx.hit(at, heavy > 0, this.wt === 4 ? ['#ff7a26', '#ffd45a', '#c4242f'] : q.hz > 0.8 ? ['#c4242f', '#ff6a5a', '#ffd45a'] : ['#c4242f', '#8e1f2a', '#f0a83c']);
    g.fx.num(at, d, (crit ? 'crit' : q.hz > 0.8 ? 'weak' : '') + (heavy > 1 ? ' big' : ''));
    blunt ? g.audio.clang() : g.audio.hit(heavy, q.hz > 0.8); g.stop(o.light ? 0.02 : [0.035, 0.07, 0.12][heavy || 0]); g.shake([0.06, 0.18, 0.42][heavy || 0]);
    g.stats.dmg += d; g.stats.hits++; this.lastHit = g.time;
  }
  // ── โดนโจมตี ── คืน true เมื่อโดนจริง
  hurt(dmg, src, o = {}) {
    const g = this.g; if (this.state === 'faint' || g.mode !== 'hunt') return false;
    if (this.state === 'roll' && this.st < (this.ar === 3 ? 0.5 : 0.38)) { if (!this.dodged) { this.dodged = true; this.spirit = Math.min(100, this.spirit + 9); g.fx.num(V(this.pos.x, this.pos.y + 1.9, this.pos.z), 'หลบ!', 'dodge'); g.audio.dodge(); g.slow(0.12); } return false; }
    if (this.inv > 0 || this.state === 'knock') return false;
    this.lastHit = g.time;
    const d = Math.round(dmg * 100 / (100 + this.def) * rnd(0.94, 1.06)); this.hp -= d; this.red = Math.max(this.hp, 0) + d * 0.35;
    g.audio.hurt(o.big); g.shake(o.big ? 0.9 : 0.45); g.stop(o.big ? 0.1 : 0.05); g.flash('#c4142a', o.big ? 0.42 : 0.26); this.rig.u.uFlash.value = 0.8;
    g.fx.burst(V(this.pos.x, this.pos.y + 1.1, this.pos.z), 10, ['#c4242f', '#8e1f2a'], { sp: 5, up: 1, size: 0.14, ttl: 0.4, grav: 12 });
    const a = Math.atan2(this.pos.x - src.x, this.pos.z - src.z), kb = o.kb || 5; this.triple = false; this.trailsOff();
    if (this.hp <= 0) { this.hp = 0; this.yaw = a; this.go('faint'); g.onFaint(); return true; }
    this.pv.set(Math.sin(a) * kb, 0, Math.cos(a) * kb); this.yaw = a + PI; this.go(o.big ? 'knock' : 'flinch'); if (!o.big) this.inv = 0.7;
    if (o.kind === 'poison') this.addPoison(6);
    return true;
  }
  addPoison(t) { if (this.ar === 2 || this.state === 'roll' && this.st < 0.35) return; if (this.poison <= 0) this.g.ui.hint('ติดพิษ ดื่มยาเพื่อถอนพิษ'); this.poison = Math.max(this.poison, t); }
  stunRoar() { if (this.inv > 0 || (this.state === 'roll' && this.st < 0.45) || ['knock', 'faint', 'flinch'].includes(this.state)) return; this.triple = false; this.trailsOff(); this.go('cover'); }
  push(yaw, s) { if (this.state === 'roll') return; this.pv.x += Math.sin(yaw) * s; this.pv.z += Math.cos(yaw) * s; }
  dispose() { this.g.scene.remove(this.rig.group); this.rig.dispose(); this.trails.forEach(t => this.g.fx.dropTrail(t)); this.wp.forEach(w => w.traverse(o => { if (o.geometry) o.geometry.dispose(); })); }
}

// ───────── เจ้าจ๋อ ─────────
class Ally {
  constructor(g) { this.g = g; this.rig = buildMonkey(); g.scene.add(this.rig.group); this.pos = V(); this.yaw = 0; this.pose = {}; this.t = 0; this.st = 0; this.state = 'follow'; this.cd = 3; this.healCd = 20; this.ph = 0; this.jy = 0; }
  get down() { return this.state === 'down'; }
  go(s) { this.state = s; this.st = 0; }
  hurt(d, src) { if (this.state === 'down' || this.inv > 0) return false; this.go('down'); this.pv = Math.atan2(this.pos.x - src.x, this.pos.z - src.z); this.g.fx.burst(V(this.pos.x, this.pos.y + 0.6, this.pos.z), 8, '#f7efe2', { sp: 4, ttl: 0.4 }); this.g.audio.squeak(0.7); return true; }
  update(dt) {
    const g = this.g, P = g.player, m = g.monster; this.t += dt; this.st += dt; this.cd -= dt; this.healCd -= dt; this.inv = (this.inv || 0) - dt;
    const o = {}, B = V(P.pos.x - Math.sin(P.yaw + 0.8) * 1.9, 0, P.pos.z - Math.cos(P.yaw + 0.8) * 1.9);
    const run = (x, z, stop, sp) => { const d = Math.hypot(x - this.pos.x, z - this.pos.z); if (d > stop) { this.yaw = turnTo(this.yaw, Math.atan2(x - this.pos.x, z - this.pos.z), 10 * dt); const s = Math.min(sp, d * 3); this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; this.ph += dt * s * 3; const q = Math.sin(this.ph); Object.assign(o, { lx: q, mx: -q, kx: 0.4 + Math.max(0, -Math.cos(this.ph)), nx: 0.4 + Math.max(0, Math.cos(this.ph)), ax: -q, bx: q, tx: 0.35, hy: Math.abs(q) * 0.08 }); } return d; };
    this.jy = damp(this.jy, 0, 6, dt);
    if (P.state === 'ride') { // ซ้อนท้ายม้า
      const M = g.mount, G = this.rig.group; this.state = 'follow'; this.yaw = M.yaw; this.pos.set(M.pos.x - Math.sin(M.yaw) * 0.55, M.pos.y, M.pos.z - Math.cos(M.yaw) * 0.55); blendPose(this.pose, { lx: -1.3, mx: -1.3, lz: 0.5, mz: 0.5, kx: 1.2, nx: 1.2, ax: -1.2, bx: -1.2, tx: 0.2 }, 14, dt);
      G.position.set(this.pos.x, this.pos.y + 1.52 + (M.pose.by || 0), this.pos.z); G.rotation.y = this.yaw; poseHunter(this.rig, this.pose); G.updateMatrixWorld(true); return;
    }
    if (this.state === 'down') { Object.assign(o, { hp: -1.5, hy: -0.32, ax: -0.5, bx: -0.5, lx: -0.4, mx: 0.2 }); if (this.st < 0.4) { this.pos.x += Math.sin(this.pv) * 7 * dt; this.pos.z += Math.cos(this.pv) * 7 * dt; } if (this.st > 5) { this.inv = 1.5; this.go('follow'); } }
    else if (this.state === 'leap') { const T = 0.5; if (this.st < T) { const f = this.st / T; this.pos.lerpVectors(this.from, this.to, f); this.jy = Math.sin(f * PI) * 1.4 + f * this.ty; Object.assign(o, { ax: -2.8, bx: -2.8, tx: -0.2, lx: 0.6, kx: 1, mx: 0.4, nx: 1 }); } else if (!this.hitd) { this.hitd = true; if (m && !m.dead) { const q = m.probe(V(this.pos.x, this.pos.y + this.jy + 0.5, this.pos.z), 1.6); if (q) { const d = m.hit(q.part, W_ATK[P.wt] * 0.17 * q.part.hz, {}); g.fx.num(q.at, d, 'ally'); g.fx.hit(q.at, false, ['#ffd45a', '#fff6cf']); g.audio.hit(0); } } } else { Object.assign(o, { ax: -0.4, tx: 0.7 }); const a = this.yaw + PI; this.pos.x += Math.sin(a) * 6 * dt; this.pos.z += Math.cos(a) * 6 * dt; if (this.st > 0.95) { this.cd = rnd(2.4, 4.5); this.go('follow'); } } }
    else if (this.state === 'heal') { Object.assign(o, { bx: -2.4, fx: -1.2, hdx: -0.5, tx: -0.25 }); if (this.st > 1 && !this.hitd) { this.hitd = true; g.audio.conch(); g.fx.ring(this.pos.x, this.pos.y, this.pos.z, 0.4, '#8ff0a0', 0.7, { grow: 9 }); if (P.state !== 'faint') P.heal(28); g.ui.hint('เจ้าจ๋อเป่าสังข์ฟื้นพลังให้'); } if (this.st > 1.7) this.go('follow'); }
    else {
      const far = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z), fight = m && !m.dead && m.aware && far < 16 && P.state !== 'faint';
      if (far > 30) { this.pos.copy(B); }
      if (this.healCd < 0 && P.hp < P.maxHp * 0.5 && far < 14 && P.state !== 'faint' && g.mode === 'hunt') { this.healCd = 45; this.hitd = false; this.go('heal'); }
      else if (fight && !m.fly) { const d = Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z); if (this.cd < 0 && d < 6.5) { this.hitd = false; this.from = this.pos.clone(); const f = Math.max(0, d - 1.9) / d; this.to = V(lerp(this.pos.x, m.pos.x, f), 0, lerp(this.pos.z, m.pos.z, f)); this.ty = 0.6; this.yaw = Math.atan2(m.pos.x - this.pos.x, m.pos.z - this.pos.z); this.go('leap'); g.audio.squeak(1.2); } else if (d > 5.5) run(m.pos.x, m.pos.z, 5, 7.5); else this.yaw = turnTo(this.yaw, Math.atan2(m.pos.x - this.pos.x, m.pos.z - this.pos.z), 6 * dt); }
      else run(B.x, B.z, 0.9, 9.5);
      if (!('lx' in o)) { o.hy = -0.03 + Math.abs(Math.sin(this.t * 3)) * 0.03; o.ax = -0.5; o.ex = -0.6; o.bx = -0.2; o.fx = -0.5; o.hdy = Math.sin(this.t * 0.9) * 0.4; }
    }
    g.world.collide(this.pos, 0.3); this.pos.y = Math.max(g.world.height(this.pos.x, this.pos.z), -0.3);
    blendPose(this.pose, o, 16, dt); const G = this.rig.group; G.position.set(this.pos.x, this.pos.y + this.jy, this.pos.z); G.rotation.y = this.yaw; poseHunter(this.rig, this.pose);
    for (let i = 1; i < 5; i++) this.rig.b['tail' + i].rotation.set(Math.sin(this.t * 3 - i * 0.6) * 0.15, 0, Math.sin(this.t * 2.2 - i * 0.7) * 0.25);
    G.updateMatrixWorld(true);
  }
  dispose() { this.g.scene.remove(this.rig.group); this.rig.dispose(); }
}
