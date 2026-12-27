'use strict';
// ───────── อันตรายในสนาม: คลื่น วงระเบิด กระสุน ลมหมุน บ่อพิษ ─────────
class Hazards {
  constructor(g) { this.g = g; this.waves = []; this.marks = []; this.lobs = []; this.storms = []; this.pools = []; }
  // เรียก fn กับทุกเป้าหมาย (พราน + เจ้าจ๋อ)
  victims(fn) { fn(this.g.player); if (this.g.ally) fn(this.g.ally); }
  wave(p, max, speed, dmg, src, kind) {
    const y = this.g.world.height(p.x, p.z);
    this.g.fx.ring(p.x, y, p.z, 0.6, kind === 'fire' ? '#ff7a26' : '#fff0c4', max / speed, { grow: speed, w: 0.1 });
    this.waves.push({ x: p.x, z: p.z, r: 0.6, max, speed, dmg, src, kind, hit: new Set() });
  }
  mark(x, z, r, delay, dmg, kind, src, o = {}) {
    const y = this.g.world.height(x, z), hex = { fire: '#ff3a1a', wind: '#ffe08a', poison: '#a04ad0', dive: '#fff0c4' }[kind] || '#ff3a1a';
    this.g.fx.ring(x, y, z, r, hex, delay, { fill: true, fade: false });
    this.g.fx.ring(x, y, z, r, hex, delay, { fade: false, w: 0.07 });
    this.marks.push({ x, z, r, t: delay, dmg, kind, src, ...o });
  }
  lob(from, to, T, kind, r, dmg, src) {
    const G = 16, v = V((to.x - from.x) / T, (to.y - from.y) / T + G * T / 2, (to.z - from.z) / T);
    this.lobs.push({ p: from.clone(), v, G, t: T, kind });
    this.mark(to.x, to.z, r, T, dmg, kind, src, { quiet: true });
  }
  storm(p, yaw, src) { this.storms.push({ x: p.x, z: p.z, yaw, t: 2.6, src, hit: new Set(), a: 0 }); }
  pool(x, z) {
    const g = this.g, m = new THREE.Mesh(new THREE.CircleGeometry(2.1, 22).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: C('#7a2fb0'), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.position.set(x, g.world.height(x, z) + 0.1, z); m.renderOrder = 2; g.scene.add(m); this.pools.push({ x, z, m, t: 9 });
  }
  boom(x, z, r, kind) {
    const g = this.g, y = g.world.height(x, z), p = V(x, y + 0.4, z);
    if (kind === 'fire') { g.fx.burst(p, 26, ['#ff5a14', '#ffc23c', '#ffe9a0'], { sp: 8, up: 4, size: 0.8, ttl: 0.6, kind: 0, spread: r * 0.4 }); g.fx.burst(p, 10, ['#5a2a2a', '#3a2028'], { sp: 5, up: 3, size: 1.1, ttl: 0.9, kind: 3, grow: 1 }); g.audio.boom(0.7); }
    else if (kind === 'poison') { g.fx.burst(p, 20, ['#a04ad0', '#d48aff', '#6a2a90'], { sp: 5, up: 3, size: 0.4, ttl: 0.6, grav: 9 }); g.audio.splash(); }
    else if (kind === 'wind') { g.fx.burst(p, 22, ['#fff6da', '#bff0dc'], { sp: 9, up: 3, size: 0.4, ttl: 0.5, kind: 2 }); g.audio.boom(0.35); }
    if (kind === 'fire' || kind === 'wind') g.world.glows.flash(p, kind === 'fire' ? '#ff7a2a' : '#c8ffe8', kind === 'fire' ? 5 : 2, 22, 0.55);
    g.fx.ring(x, y, z, r * 0.4, kind === 'poison' ? '#c88aff' : '#ffe9b0', 0.35, { grow: r * 2.4 });
    g.shake(0.22, x, z);
  }
  update(dt) {
    const g = this.g;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]; w.r += w.speed * dt;
      if (w.kind === 'fire') for (let k = 0; k < 5; k++) { const a = rnd(TAU), x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r; g.fx.p(x, g.world.height(x, z) + 0.2, z, 0, rnd(2, 5), 0, pick(['#ff5a14', '#ffc23c']), rnd(0.5, 1), 0.4, { kind: k % 2 }); }
      else for (let k = 0; k < 3; k++) { const a = rnd(TAU), x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r; g.fx.p(x, g.world.height(x, z) + 0.2, z, 0, rnd(1, 3), 0, '#d8c39a', rnd(0.4, 0.8), 0.4, { kind: 3, grow: 1 }); }
      this.victims(v => { const d = Math.hypot(v.pos.x - w.x, v.pos.z - w.z); if (!w.hit.has(v) && Math.abs(d - w.r) < 0.8 && v.hurt(w.dmg, w, { kb: 7, kind: w.kind })) w.hit.add(v); });
      if (w.r >= w.max) this.waves.splice(i, 1);
    }
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i]; m.t -= dt;
      if (m.meteor && m.t < 0.55 && !m.fx) { m.fx = true; this.lobs.push({ p: V(m.x + 5, g.world.height(m.x, m.z) + 26, m.z + 3), v: V(-5 / 0.55, -26 / 0.55, -3 / 0.55), G: 0, t: 0.55, kind: 'fire', big: true }); }
      if (m.t > 0) continue;
      this.marks.splice(i, 1);
      if (m.kind === 'dive') continue;
      this.boom(m.x, m.z, m.r, m.kind);
      this.victims(v => { if (Math.hypot(v.pos.x - m.x, v.pos.z - m.z) < m.r + 0.3) v.hurt(m.dmg, m, { kb: 7, big: m.dmg > 30, kind: m.kind }); });
      if (m.kind === 'poison') this.pool(m.x, m.z);
    }
    for (let i = this.lobs.length - 1; i >= 0; i--) {
      const l = this.lobs[i]; l.t -= dt; l.v.y -= l.G * dt; l.p.addScaledVector(l.v, dt);
      const cs = { fire: ['#ff5a14', '#ffc23c'], poison: ['#a04ad0', '#d48aff'], wind: ['#fff6da', '#8fe0c4'] }[l.kind];
      g.fx.p(l.p.x, l.p.y, l.p.z, 0, 0, 0, cs[1], l.big ? 2.2 : 1.1, 0.12, { kind: 1 });
      for (let k = 0; k < (l.big ? 4 : 2); k++) g.fx.p(l.p.x + rnd(-0.2, 0.2), l.p.y + rnd(-0.2, 0.2), l.p.z + rnd(-0.2, 0.2), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), pick(cs), l.big ? 1.1 : 0.5, 0.45, { kind: l.kind === 'wind' ? 1 : 0 });
      if (l.t <= 0) this.lobs.splice(i, 1);
    }
    for (let i = this.storms.length - 1; i >= 0; i--) {
      const s = this.storms[i], P = g.player.pos; s.t -= dt; s.a += dt * 14;
      s.yaw = turnTo(s.yaw, Math.atan2(P.x - s.x, P.z - s.z), 0.5 * dt); s.x += Math.sin(s.yaw) * 9.5 * dt; s.z += Math.cos(s.yaw) * 9.5 * dt;
      const y = g.world.height(s.x, s.z);
      for (let k = 0; k < 7; k++) { const h = rnd(3.4), a = s.a + h * 1.6 + k, q = 0.35 + h * 0.36; g.fx.p(s.x + Math.cos(a) * q, y + h, s.z + Math.sin(a) * q, -Math.sin(a) * 6, 1.5, Math.cos(a) * 6, pick(['#ffffff', '#ffe9c4', '#bfe8d8']), 0.34, 0.26, { kind: 2, drag: 0 }); }
      this.victims(v => { if (!s.hit.has(v) && Math.hypot(v.pos.x - s.x, v.pos.z - s.z) < 1.35 && v.hurt(26, s, { kb: 8, big: 1 })) s.hit.add(v); });
      if (s.t <= 0) this.storms.splice(i, 1);
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i]; p.t -= dt; p.m.material.opacity = 0.62 * Math.min(1, p.t);
      if (Math.random() < dt * 10) g.fx.p(p.x + rnd(-1.6, 1.6), p.m.position.y + 0.1, p.z + rnd(-1.6, 1.6), 0, rnd(0.6, 1.4), 0, '#c88aff', rnd(0.15, 0.35), 0.7);
      if (Math.hypot(g.player.pos.x - p.x, g.player.pos.z - p.z) < 2.1) g.player.addPoison(2.5);
      if (p.t <= 0) { this.drop(p); this.pools.splice(i, 1); }
    }
  }
  drop(p) { this.g.scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }
  clear() { this.pools.forEach(p => this.drop(p)); this.waves = []; this.marks = []; this.lobs = []; this.storms = []; this.pools = []; }
}
