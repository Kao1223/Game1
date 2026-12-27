'use strict';
// ───────── รอยเท้า: ภาพนูนต่ำจาก normal map วางแนบพื้น + ระบบแกะรอย ─────────
const TRACK_ID = { gaja: 0, hera: 1, hatsa: 2, kala: 3 };
const TRACK_LOOK = { gaja: { s: 1.15, w: 0.62 }, hera: { s: 1.05, w: 0.95 }, hatsa: { s: 1.5, w: 0.5 }, kala: { s: 1.35, w: 0.68 } };
const TRACK_NEED = 4; // ตรวจกี่รอยจึงรู้ตำแหน่ง

function trackAtlas() {
  const N = 128, cv = document.createElement('canvas'); cv.width = N * 4; cv.height = N; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N * 4, N); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
  const el = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); }, ln = (x0, y0, x1, y1, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  // ด้านบนของภาพ = ทิศที่เดินไป
  g.save(); el(64, 82, 27, 21); [[34, 50, -0.35], [53, 36, -0.1], [75, 36, 0.1], [94, 50, 0.35]].forEach(([x, y, r]) => el(x, y, 9.5, 13, r)); g.restore();
  g.save(); g.translate(N, 0); el(64, 80, 19, 24); [[-0.75, 40], [-0.28, 50], [0.22, 50], [0.7, 40]].forEach(([a, l]) => { ln(64 + Math.sin(a) * 14, 70 - Math.cos(a) * 10, 64 + Math.sin(a) * l, 70 - Math.cos(a) * l, 9); ln(64 + Math.sin(a) * l, 70 - Math.cos(a) * l, 64 + Math.sin(a) * (l + 8), 70 - Math.cos(a) * (l + 8), 4); }); g.restore();
  g.save(); g.translate(N * 2, 0); el(64, 76, 10, 10); [[-0.62, 50, 8], [0, 58, 9], [0.62, 50, 8], [PI, 30, 7]].forEach(([a, l, w]) => { ln(64, 76, 64 + Math.sin(a) * l, 76 - Math.cos(a) * l, w); ln(64 + Math.sin(a) * l, 76 - Math.cos(a) * l, 64 + Math.sin(a) * (l + 7), 76 - Math.cos(a) * (l + 7), 3.5); }); g.restore();
  g.save(); g.translate(N * 3, 0); el(64, 84, 29, 21); [[31, 54, -0.4], [52, 40, -0.12], [76, 40, 0.12], [97, 54, 0.4]].forEach(([x, y, r]) => { el(x, y, 10, 12, r); ln(x + Math.sin(r) * 16, y - 16, x + Math.sin(r) * 25, y - 26, 4.5); }); g.restore();
  const src = g.getImageData(0, 0, N * 4, N).data, W = N * 4, L = W * N; let m = new Float32Array(L); for (let i = 0; i < L; i++) m[i] = src[i * 4] / 255;
  const blur = (a, r) => { for (let p = 0; p < 2; p++) { const b = new Float32Array(L); for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; const c = x / N | 0; for (let k = -r; k <= r; k++) { const X = p ? x : x + k, Y = p ? y + k : y; if (X < c * N || X >= (c + 1) * N || Y < 0 || Y >= N) { n++; continue; } s += a[Y * W + X]; n++; } b[y * W + x] = s / n; } a = b; } return a; };
  m = blur(m, 2); const wide = blur(blur(m, 5), 4), out = new Uint8Array(L * 4), h = i => -m[i] + Math.max(0, wide[i] - m[i]) * 0.9; // กดลง + ขอบดินนูน
  for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) { const i = y * W + x, dx = h(y * W + Math.min(W - 1, x + 1)) - h(y * W + Math.max(0, x - 1)), dy = h(Math.min(N - 1, y + 1) * W + x) - h(Math.max(0, y - 1) * W + x), nx = -dx * 2.6, ny = -dy * 2.6, l = 1 / Math.hypot(nx, ny, 1); out[i * 4] = (nx * l * 0.5 + 0.5) * 255; out[i * 4 + 1] = (ny * l * 0.5 + 0.5) * 255; out[i * 4 + 2] = m[i] * 255; out[i * 4 + 3] = clamp(wide[i] * 2.4, 0, 1) * 255; }
  const t = new THREE.DataTexture(out, W, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

class Tracks {
  constructor(g) {
    this.g = g; this.cap = g.low ? 130 : 240; const geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), n = this.cap;
    this.aK = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.aF = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); geo.setAttribute('aK', this.aK); geo.setAttribute('aF', this.aF);
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 }), env = g.world.env, tex = { value: trackAtlas() };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFP: tex, uT: env.uT, uC3: env.uC3 });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; attribute vec2 aF; varying vec2 vU, vF; varying mat3 vB;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = vec2((uv.x * 0.98 + 0.01 + aK) / 4.0, uv.y); vF = aF; mat3 im = normalMatrix * mat3(instanceMatrix); vB = mat3(normalize(im[0]), normalize(im[1]), normalize(im[2]));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU, vF; varying mat3 vB; uniform sampler2D uFP; uniform float uT; uniform vec3 uC3;')
        .replace('#include <color_fragment>', 'vec4 fp = texture2D(uFP, vU); if (fp.a < 0.03) discard;\ndiffuseColor = vec4(mix(uC3 * 0.8, uC3 * 0.26, fp.b), fp.a * 0.9 * vF.x);')
        .replace('#include <normal_fragment_begin>', 'vec2 fn = fp.rg * 2.0 - 1.0; vec3 normal = normalize(vB[1] + (vB[0] * fn.x - vB[2] * fn.y) * 1.7); vec3 geometryNormal = normal;')
        .replace('#include <output_fragment>', 'outgoingLight = mix(outgoingLight, vec3(1.0, 0.72, 0.2), vF.y * smoothstep(0.2, 0.9, fp.b) * (0.45 + 0.35 * sin(uT * 4.0)));\n#include <output_fragment>');
    };
    this.mesh = new THREE.InstancedMesh(geo, m, n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.count = 0; g.scene.add(this.mesh); this.reset();
  }
  reset() { this.dyn = []; this.at = null; this.dirty = true; this.info = {}; for (const id of BEAST_IDS) this.info[id] = { n: 0, sure: false }; this.guide = null; this.guideT = 0; }
  // รอยสดจากอสูรที่เดินอยู่จริง
  step(id, x, z, yaw, side) { const isl = this.g.world.isl; if (isl.height(x, z) < -0.05) return; this.dyn.push(this.make(id, x, z, yaw, side, 1)); if (this.dyn.length > 160) this.dyn.shift(); this.dirty = true; }
  make(id, x, z, yaw, side, fresh) {
    const L = TRACK_LOOK[id], I = this.g.world.isl; x -= Math.cos(yaw) * L.w * side; z += Math.sin(yaw) * L.w * side; const h = I.height(x, z), up = V(h - I.height(x + 1, z), 1, h - I.height(x, z + 1)).normalize(), f = V(Math.sin(yaw), 0, Math.cos(yaw)); f.addScaledVector(up, -f.dot(up)).normalize(); const r = V().crossVectors(up, f), k = L.s * 1.55, m = new Float32Array(16);
    m.set([r.x * k * side, r.y * k * side, r.z * k * side, 0, up.x, up.y, up.z, 0, f.x * k, f.y * k, f.z * k, 0, x, h + 0.05, z, 1]); return { x, z, m, k: TRACK_ID[id], f: fresh };
  }
  update(dt, P) {
    const g = this.g, I = g.world.isl;
    if (this.dirty || !this.at || Math.hypot(P.x - this.at.x, P.z - this.at.z) > 5) {
      this.dirty = false; this.at = { x: P.x, z: P.z }; let n = 0; const A = this.mesh.instanceMatrix.array, O = this.mesh.position; O.set(Math.round(P.x / 256) * 256, 0, Math.round(P.z / 256) * 256);
      const put = (q, glow) => { if (n >= this.cap) return; const o = n * 16; A.set(q.m, o); A[o + 12] -= O.x; A[o + 14] -= O.z; this.aK.array[n] = q.k; this.aF.array[n * 2] = q.f; this.aF.array[n * 2 + 1] = glow; n++; };
      for (let i = this.dyn.length - 1; i >= 0; i--) { const q = this.dyn[i]; if (Math.hypot(q.x - P.x, q.z - P.z) < 80) put(q, 0); }
      for (const t of I.lands) { const T = t.trail, C = new Set(T.clues.filter(c => !c.found).map(c => c.i)); T.pts.forEach((p, i) => { if (Math.abs(p.x - P.x) > 80 || Math.abs(p.z - P.z) > 80) return; if (!p.q) p.q = this.make(t.id, p.x, p.z, p.yaw, i % 2 ? 1 : -1, 0.7 + 0.3 * i / T.pts.length); put(p.q, C.has(i) || C.has(i + 1) ? 1 : 0); }); }
      this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = this.aK.needsUpdate = this.aF.needsUpdate = true;
    }
    if (g.mode !== 'hunt') return;
    // ละอองทองเหนือรอยที่ยังไม่ได้ตรวจ และสายละอองนำทางหลังตรวจแล้ว
    for (const t of I.lands) for (const c of t.trail.clues) if (!c.found && Math.abs(c.x - P.x) < 70 && Math.abs(c.z - P.z) < 70 && Math.random() < dt * 9) g.fx.p(c.x + rnd(-0.6, 0.6), I.height(c.x, c.z) + rnd(0.1, 0.5), c.z + rnd(-0.6, 0.6), rnd(-0.1, 0.1), rnd(0.7, 1.5), rnd(-0.1, 0.1), '#ffd45a', rnd(0.12, 0.26), 1.6, { kind: 1, drag: 0.2 });
    const G = this.target(); this.guideT -= dt;
    if (G && g.player && !(g.monster && g.monster.aware && !g.monster.dead) && (this.guideT > 0 || Math.sin(g.time * 0.9) > 0.72) && Math.random() < dt * 26) {
      const a = Math.atan2(G.x - P.x, G.z - P.z), d = Math.hypot(G.x - P.x, G.z - P.z); if (d > 4) { const q = rnd(1.5, Math.min(d, 11)), x = P.x + Math.sin(a) * q + rnd(-0.4, 0.4), z = P.z + Math.cos(a) * q + rnd(-0.4, 0.4); g.fx.p(x, Math.max(0, I.height(x, z)) + rnd(0.5, 1.3), z, Math.sin(a) * 5, 0.3, Math.cos(a) * 5, pick(['#ffd45a', '#fff0b0']), 0.24, 0.9, { kind: 1, drag: 0.6 }); }
    }
  }
  // จุดที่ควรไปต่อ: รอยถัดไปของอสูรที่กำลังตาม หรือตัวอสูรเองเมื่อรู้ตำแหน่งแล้ว
  target() {
    const g = this.g, id = this.guide; if (!id) return null; const m = g.monsters.find(q => q.id === id); if (!m || m.dead) return null; if (this.info[id].sure) return m.pos;
    return g.world.isl.lands[TRACK_ID[id]].trail.clues.find(c => !c.found) || m.pos;
  }
  clueNear(P) { for (const t of this.g.world.isl.lands) for (const c of t.trail.clues) if (!c.found && Math.hypot(c.x - P.x, c.z - P.z) < 2.6) return { t, c }; return null; }
  examine({ t, c }) {
    const g = this.g, I = this.info[t.id], m = g.monsters.find(q => q.id === t.id); for (const q of t.trail.clues) if (q.k <= c.k) q.found = true; I.n++; this.guide = t.id; this.guideT = 9; this.dirty = true; const last = !t.trail.clues.some(q => !q.found), name = BEASTS[t.id].name;
    g.audio.gather(); g.fx.burst(V(c.x, g.world.height(c.x, c.z) + 0.4, c.z), 16, ['#ffd45a', '#fff0b0'], { sp: 2.4, up: 2, size: 0.26, ttl: 0.8, kind: 1 });
    if (!I.sure && (I.n >= TRACK_NEED || last)) { I.sure = true; g.ui.note(`รู้ตำแหน่ง${name}แล้ว ดูบนเข็มทิศ`, 'good'); g.audio.level(2); } else g.ui.note(I.n === 1 ? `รอยเท้า${name} ตามละอองทองไป` : `รอยเท้า${name} ${I.n}/${TRACK_NEED}`);
    if (Math.random() < 0.3 && m && !m.dead) g.gain(t.id + '_hide');
  }
}

// ───────── ม้านิลมังกร พาหนะข้ามเกาะ ─────────
function buildHorse() {
  const R = new Rig(), P = { body: '#2c3a5e', belly: '#6f86b0', mane: '#e0523c', mane2: '#f0a83c', hoof: '#e8b13a' };
  R.bone('body', null, 0, 1.45, 0); R.bone('neck', 'body', 0, 1.75, 0.85); R.bone('neck2', 'neck', 0, 2.2, 1.2); R.bone('head', 'neck2', 0, 2.6, 1.4); R.bone('jaw', 'head', 0, 2.5, 1.5); R.bone('hornL', 'head', 0.1, 2.75, 1.4); R.bone('hornR', 'head', -0.1, 2.75, 1.4);
  const T = [[0, 1.7, -0.95], [0, 1.72, -1.35], [0, 1.5, -1.75], [0, 1.3, -2.15]]; T.forEach((p, i) => R.bone('tail' + (i + 1), i ? 'tail' + i : 'body', ...p));
  R.loft([[0, 1.5, -1.1, 0.26, 0.3], [0, 1.48, -0.8, 0.42, 0.44], [0, 1.42, -0.1, 0.4, 0.42], [0, 1.48, 0.6, 0.42, 0.48], [0, 1.75, 0.95, 0.27, 0.36], [0, 2.2, 1.22, 0.19, 0.26], [0, 2.58, 1.4, 0.18, 0.2]], ['body', 'neck', 'neck2', 'head'], P.body, { belly: P.belly, seg: 13, glow: 2 });
  R.loft([[0, 2.64, 1.32, 0.19, 0.19], [0, 2.6, 1.62, 0.16, 0.16], [0, 2.5, 1.95, 0.11, 0.11], [0, 2.47, 2.1, 0.09, 0.08]], ['head'], P.body, { seg: 9, glow: 2 }); R.loft([[0, 2.5, 1.5, 0.12, 0.06], [0, 2.42, 1.8, 0.09, 0.045], [0, 2.4, 2.0, 0.06, 0.035]], ['jaw'], P.belly, { seg: 7 });
  eye(R, 'head', 0.15, 0.08, 0.2, 0.05, '#ffd23c', P.body);
  for (const s of [1, -1]) { const h = s > 0 ? 'hornL' : 'hornR'; R.loft([[0.09 * s, 2.76, 1.4, 0.035, 0.035], [0.17 * s, 2.95, 1.25, 0.03, 0.03], [0.2 * s, 3.05, 1.02, 0.008, 0.008]], [h], GOLD, { seg: 6, to: GOLD2 }); blade(R, 'head', [0.12 * s, 0.1, 0.02], 0.26, 0.6, 0.5, -0.5 * s, P.body, P.mane); blade(R, 'head', [0.14 * s, -0.08, 0.05], 0.3, 0.9, 1.2, -1.5 * s, P.mane, P.mane2, { twist: 0.9 }); }
  for (let i = 0; i < 9; i++) { const t = i / 8, b = t < 0.35 ? 'neck' : t < 0.75 ? 'neck2' : 'head', y = lerp(2.15, 2.84, t), z = lerp(0.72, 1.34, t), a = R.abs[b]; blade(R, b, [0, y - a[1], z - a[2]], 0.62 - Math.abs(t - 0.5) * 0.3, 0.8, 0.95, i % 2 ? 0.25 : -0.25, i % 2 ? P.mane2 : P.mane, i % 2 ? GOLD2 : P.mane2); }
  R.loft([[0, 1.66, -0.85, 0.12, 0.12], ...T.map((p, i) => [p[0], p[1], p[2], 0.1 - i * 0.018, 0.1 - i * 0.018])], ['body', 'tail1', 'tail2', 'tail3', 'tail4'], P.body, { seg: 7 }); for (let i = 0; i < 6; i++) blade(R, 'tail' + (2 + i % 3), [0, 0.02, 0], 0.8, 0.7, 2.0 - (i % 3) * 0.15, (i - 2.5) * 0.45, i % 2 ? P.mane2 : P.mane, GOLD2);
  for (const s of [1, -1]) { const f = s > 0 ? 'l' : 'r'; legChain(R, 'f' + f, s, [[0.26, 1.35, 0.62], [0.28, 0.78, 0.6], [0.28, 0.24, 0.56]], [0.19, 0.095, 0.065], P.body, { glow: 2 }); legChain(R, 'b' + f, s, [[0.26, 1.38, -0.72], [0.29, 0.85, -0.62], [0.29, 0.3, -0.9]], [0.25, 0.11, 0.065], P.body, { glow: 2 }); for (const q of ['f', 'b']) { const b = q + f + 3; R.loft([[R.abs[b][0], 0.28, R.abs[b][2], 0.065, 0.065], [R.abs[b][0], 0.1, R.abs[b][2] + 0.03, 0.06, 0.06]], [b], P.body, { up: [0, 0, 1], seg: 7 }); R.add(GEO.taper, P.hoof, { bone: b, p: [0, 0.07 - R.abs[b][1], 0.04], s: [0.09, 0.14, 0.1] }); blade(R, b, [0, 0.05, -0.05], 0.3, 0.8, 1.2, 0, P.mane, P.mane2); } }
  R.add(GEO.box, '#8e1f2a', { bone: 'body', p: [0, 0.38, -0.05], s: [0.62, 0.1, 0.72] }); R.add(GEO.torus, GOLD, { bone: 'body', p: [0, 0.02, -0.05], s: [0.44, 0.45, 0.5] }); R.add(GEO.torus, GOLD, { bone: 'neck', p: [0, 0.02, 0.12], s: [0.27, 0.33, 0.5], r: [0.9, 0, 0] });
  const u = charUniforms(); u.uPat.value = 2; u.uPatCol.value.copy(C('#1a2440')); u.uNT.value = normalTexture('scales', 'fur'); u.uNP.value.set(0.7, 0.7, 0, 0);
  return R.build({ u, outline: 0.02, nmap: true });
}
const RIDE = { cruise: 26, dash: 46, seat: 0.98 };
class Mount {
  constructor(g) { this.g = g; this.rig = buildHorse(); g.scene.add(this.rig.group); this.rig.group.visible = false; this.pos = V(); this.yaw = 0; this.pose = {}; this.t = 0; this.ph = 0; this.sp = 0; this.on = false; this.fade = 0; this.pit = 0; }
  call(P) { this.on = true; this.fade = 1; this.pos.copy(P.pos); this.yaw = P.yaw; this.sp = 0; this.rig.group.visible = true; this.g.fx.dust(P.pos, 18); this.g.audio.neigh(); }
  leave() { if (!this.on) return; this.on = false; this.fade = 1.6; }
  update(dt) {
    this.t += dt; if (!this.on) { if (this.fade > 0) { this.fade -= dt; this.sp = damp(this.sp, 14, 2, dt); this.pos.x += Math.sin(this.yaw) * this.sp * dt; this.pos.z += Math.cos(this.yaw) * this.sp * dt; if (this.fade <= 0) { this.rig.group.visible = false; this.g.fx.burst(V(this.pos.x, this.pos.y + 1.2, this.pos.z), 26, ['#fff0b0', '#e0523c', '#ffd45a'], { sp: 4, up: 2, size: 0.3, kind: 1, ttl: 0.7, spread: 0.8 }); return; } } else return; }
    const W = this.g.world, s = this.sp, o = {}, w = clamp(s / 6, 0, 1), run = smooth((s - 8) / 16); this.ph += dt * (2.2 + Math.min(s, 30) * 0.42) * (s > 0.4 ? 1 : 0); const p = this.ph, A = lerp(0.45, 0.95, run), B = lerp(0.7, 1.5, run), leg = (L, f) => { o['l' + L] = Math.sin(p + f) * A * w; o['k' + L] = Math.max(0, -Math.cos(p + f)) * B * w; };
    leg('fl', 0); leg('fr', lerp(PI, 0.7, run)); leg('bl', lerp(PI, PI + 0.4, run)); leg('br', lerp(0, PI + 1.1, run)); o.by = Math.abs(Math.sin(p)) * lerp(0.03, 0.16, run) * w + Math.sin(this.t * 2) * 0.01; o.bp = Math.sin(p + 0.6) * 0.09 * run; o.np = run * 0.45 + Math.sin(p) * 0.06 * w; o.ta = 0.5 - run * 1.6; o.ts = Math.sin(this.t * 1.7) * 0.3;
    blendPose(this.pose, o, 16, dt); this.pos.y = Math.max(W.height(this.pos.x, this.pos.z), -0.6); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); this.pit = damp(this.pit, -Math.atan((W.height(this.pos.x + fx, this.pos.z + fz) - W.height(this.pos.x - fx, this.pos.z - fz)) / 2), 9, dt);
    const G = this.rig.group; G.position.copy(this.pos); G.rotation.set(this.pit, this.yaw, 0, 'YXZ'); poseBeast(this.rig, this.pose, this); G.updateMatrixWorld(true);
    if (s > 12 && Math.random() < dt * s * 0.7) this.g.fx.p(this.pos.x - fx, this.pos.y + 0.2, this.pos.z - fz, rnd(-1, 1), rnd(0.5, 1.6), rnd(-1, 1), W.wet(this.pos.x, this.pos.z) ? '#d8fff4' : '#d8c39a', rnd(0.4, 0.9), 0.6, { kind: 3, grow: 1.2 });
    const st = Math.floor(p / PI); if (st !== this.ls) { this.ls = st; if (s > 2) this.g.audio.step(0.28 + run * 0.2, 0); }
  }
}
