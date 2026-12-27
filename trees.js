'use strict';
// ───────── ต้นไม้และก้อนผา: ปั้นจากกฎ 3 ระดับความละเอียด (0 ใกล้, 1 กลาง, 2 ไกลลิบ) ─────────
GEO.blob = new THREE.SphereGeometry(1, 5, 3); GEO.leaf2 = new THREE.IcosahedronGeometry(1, 2);
// ใบทางปาล์ม/เฟิร์น: แถบโค้งพับกลาง ขอบหยักเป็นใบย่อย ชี้ไปทาง +x
function frondGeo(len, rise, droop, wid, n = 7) {
  const P = [], pt = (t, s) => { const w = wid * Math.pow(Math.sin(PI * Math.min(0.98, t * 0.93 + 0.06)), 0.7) * (s ? 1 : 0); return [len * t * (1 - 0.12 * t), rise * t - droop * t * t - Math.abs(s) * w * 0.45, s * w]; };
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, m = (a + b) / 2; for (const s of [1, -1]) { const A = pt(a, 0), B = pt(b, 0), C = pt(m + 0.45 / n, s), D = pt(a, s * 0.45), t = s > 0 ? [A, D, C, A, C, B] : [A, C, D, A, B, C]; for (const q of t) P.push(...q); for (let k = t.length - 1; k >= 0; k--) P.push(...t[k]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const LEAFLET = frondGeo(1, 0.1, 0.35, 0.16, 2), PETAL = frondGeo(1, 0.3, 0.5, 0.24, 1), FROND = {};
const frond = (k, n) => FROND[k + n] || (FROND[k + n] = frondGeo(...{ palm: [1, 0.35, 0.95, 0.17], nipa: [1, 1.15, 0.75, 0.13], tall: [1, 0.8, 1.0, 0.12] }[k], n));

class Tree extends Rig {
  constructor(seed, lo, trunk, L) { super(); this.r = rng(seed); this.lo = lo; this.tc = trunk; this.L = L; this.seed = seed; }
  // ลำต้น/กิ่งใหญ่: จุด [x,y,z,รัศมี]
  bark(p, o = {}) { const lo = this.lo; if (lo > 1 && p.length > 2) p = [p[0], p[p.length - 1]]; return this.loft(p.map(q => [q[0], q[1], q[2], q[3], q[3]]), [], o.c || this.tc, { up: [0.21, 0.1, 1], to: o.to, seg: lo > 1 ? 3 : lo ? 4 : (o.seg || 7) + 2, sub: lo ? 1 : 4, glow: 2, mat: [0, 0.9, 0], disp: lo ? 0 : o.disp === undefined ? 0.05 : o.disp, freq: 2.4, paint: o.paint }); }
  // กิ่งแตกแบบ recursive: สั้นลง เรียวลง แล้วแตกต่ออีกสองกิ่ง; คืนปลายกิ่งทั้งหมด
  branch(p, a, tilt, len, rad, depth, out = []) {
    const r = this.r, q = [p[0] + Math.cos(a) * Math.sin(tilt) * len, p[1] + Math.cos(tilt) * len, p[2] + Math.sin(a) * Math.sin(tilt) * len], m = [(p[0] + q[0]) / 2 + (r() - 0.5) * len * 0.25, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + (r() - 0.5) * len * 0.25];
    if (this.lo < 2) this.loft([[...p, rad, rad], [...m, rad * 0.75, rad * 0.75], [...q, rad * 0.42, rad * 0.42]], [], this.tc, { up: [0.31, 0.1, 1], seg: this.lo ? 3 : depth > 1 ? 6 : 4, sub: this.lo ? 1 : 2, glow: 2, mat: [0, 0.9, 0] });
    if (depth > 1) for (const s of [-1, 1]) this.branch(q, a + s * (0.5 + r() * 0.5), Math.min(1.5, tilt + (r() - 0.35) * 0.6), len * 0.66, rad * 0.45, depth - 1, out); else out.push(q); return out;
  }
  // พุ่มใบ: ก้อนกลมบุบด้วย noise displacement
  puff(x, y, z, q, sy = 0.74, c = this.L, sx = 1) { return this.add(this.lo > 1 ? GEO.blob : this.lo ? GEO.tiny : LOWPOLY ? GEO.leaf2 : GEO.leafy, c[0], { p: [x, y, z], s: [q * sx, q * sy, q], to: c[1 + (this.r() * (c.length - 1) | 0)], jit: 0.07, disp: this.lo ? 0 : 0.26 * q, freq: 1.5 / q, mat: [0, 0.68, 0], r: this.lo ? [0, this.r() * 3, 0] : [0, 0, 0] }); }
  frond(kind, p, a, len, tilt = 0, c = this.L, wide = 1) { const x = new THREE.Color(), c2 = C(c[c.length - 1]); return this.add(frond(kind, this.lo > 1 ? 2 : this.lo ? 3 : 8), c[0], { p, s: [len, len, len * wide], r: [0, a, tilt], ord: 'YZX', jit: 0.06, mat: [0, 0.55, 0], paint: (v, n, k) => { const d = Math.hypot(v.x - p[0], v.y - p[1], v.z - p[2]) / len; k.lerp(x.copy(c2), clamp(d * 0.85, 0, 1)); } }); }
  spray(p, n, len, c, up = 0.4, g = LEAFLET) { for (let i = 0; i < n; i++) this.add(g, c[0], { p, s: [len * (0.7 + this.r() * 0.6), len, len], r: [0, i / n * TAU + this.r(), up + (this.r() - 0.5) * 0.9], ord: 'YZX', to: c[1], jit: 0.08, mat: [0, 0.55, 0] }); return this; }
}

// b = ไบโอม, r = รัศมีชน, w = น้ำหนัก, c = ค่ากลางของ noise ดงไม้ (ชนิดเดียวกันจึงขึ้นเป็นดง), g = ระยะห่าง
const SPECIES = {
  sal0: { b: 0, r: 0.75, w: 2.6, c: 0.5, f: (T, l) => broad(T, l) }, sal1: { b: 0, r: 0.75, w: 2.6, c: 0.62, seed: 5, f: (T, l) => broad(T, l) },
  tabaek: { b: 0, r: 0.7, w: 1.5, c: 0.36, seed: 9, L: ['#a8488e', '#e08ac8', '#ffc4e4'], f: (T, l) => broad(T, l, 0.92) },
  // ยางนา: ต้นสูงชะลูด โคนมีพูพอน เรือนยอดอยู่บนสุด
  yang: { b: 0, r: 1.0, w: 2.6, c: 0.72, g: 5, trunk: '#9a8a72', f(T, l) {
    T.bark([[0, -0.5, 0, 0.8], [0, 1.2, 0, 0.5], [0.12, 6, 0, 0.4], [0, 11, 0.1, 0.3], [0.05, 14, 0, 0.1]]);
    if (!l) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; T.loft([[Math.cos(a) * 1.9, -0.4, Math.sin(a) * 1.9, 0.09, 0.14], [Math.cos(a) * 0.95, 0.75, Math.sin(a) * 0.95, 0.1, 0.55], [Math.cos(a) * 0.4, 2.9, Math.sin(a) * 0.4, 0.1, 0.4]], [], T.tc, { up: [-Math.sin(a), 0, Math.cos(a)], seg: 6, glow: 2, mat: [0, 0.9, 0] }); }
    if (l < 2) for (let i = 0; i < 5; i++) T.branch([0, 10 + i * 0.6, 0.05], i * 2.5, 0.95, 2, 0.16, l ? 1 : 2);
    if (l > 1) { T.puff(0.3, 13.6, 0, 3.4, 0.62); T.puff(-1.3, 12, 0.6, 2.2, 0.6); } else for (let i = 0; i < 9; i += l ? 2 : 1) { const a = i * 2.4, d = i < 6 ? 2.4 : 0.8; T.puff(Math.cos(a) * d, (i < 6 ? 12.4 : 14.2) + T.r(), Math.sin(a) * d, 1.7 + T.r() * 0.6, 0.62); }
  } },
  // ไทร: ลำต้นพันกันหลายเส้น รากอากาศห้อยลงดิน เรือนยอดแผ่กว้าง
  sai: { b: 0, r: 1.7, w: 1.0, c: 0.55, g: 9, trunk: '#7a6652', f(T, l) {
    if (l > 1) { T.bark([[0, -0.4, 0, 1.2], [0, 5, 0, 0.7]]); T.puff(0, 6.8, 0, 5.4, 0.42); T.puff(2.6, 6, 1.6, 3, 0.5); return; }
    for (let i = 0; i < (l ? 3 : 7); i++) { const a = i * TAU / (l ? 3 : 7), k = 0.75; T.bark([[Math.cos(a) * 1.7, -0.5, Math.sin(a) * 1.7, 0.42], [Math.cos(a + 0.5) * k, 1.6, Math.sin(a + 0.5) * k, 0.5], [Math.cos(a + 0.9) * 0.7, 3.2, Math.sin(a + 0.9) * 0.7, 0.42], [Math.cos(a + 1) * 2.8, 5.4, Math.sin(a + 1) * 2.8, 0.16]], { disp: 0.09 }); }
    for (let i = 0; i < 17; i += l ? 3 : 1) { const a = i * 2.4, d = i < 11 ? 3.9 : 1.6; T.puff(Math.cos(a) * d, (i < 11 ? 5.9 : 7.6) + T.r() * 0.8, Math.sin(a) * d, (l ? 2.4 : 1.6) + T.r() * 0.7, 0.62); }
    if (!l) for (let i = 0; i < 15; i++) { const a = T.r() * TAU, d = 1.6 + T.r() * 2.9; T.loft([[Math.cos(a) * d, 5.6, Math.sin(a) * d, 0.06, 0.06], [Math.cos(a) * d * 1.02, 2.8, Math.sin(a) * d, 0.045, 0.045], [Math.cos(a) * d * 0.98, i % 3 ? -0.4 : 1.8, Math.sin(a) * d, 0.05, 0.05]], [], T.tc, { up: [0.2, 0, 1], seg: 4, sub: 2, glow: 2 }); }
  } },
  // กอไผ่
  phai: { b: 0, r: 0.95, w: 2.6, c: 0.9, g: 4, trunk: '#7a9a3e', L: ['#4f8f3a', '#a8cc52', '#d0dc74'], f(T, l) {
    const n = l > 1 ? 4 : l ? 7 : 17; for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = 0.2 + (i / n) * 0.75, x = Math.cos(a), z = Math.sin(a), h = 6.5 + T.r() * 3.4, o = 0.9 + T.r() * 2.2, w = l > 1 ? 0.13 : l ? 0.12 : 0.085;
      T.loft([[x * d, -0.3, z * d, w, w], [x * (d + o * 0.18), h * 0.55, z * (d + o * 0.18), w * 0.9, w * 0.9], [x * (d + o * 0.6), h * 0.9, z * (d + o * 0.6), w * 0.55, w * 0.55], [x * (d + o), h * 0.96, z * (d + o), 0.02, 0.02]], [], T.tc, { up: [-z, 0, x], seg: l ? 3 : 5, sub: l ? 1 : 3, glow: 0, to: '#c4cf6a', mat: [0, 0.4, 0], paint: (v, q, c) => { if (!l && ((v.y * 1.6 + i) % 1) < 0.14) c.multiplyScalar(0.72); } });
      if (l > 1) T.puff(x * (d + o * 0.6), h * 0.84, z * (d + o * 0.6), 1.3, 0.8); else for (let k = 0; k < (l ? 1 : 3); k++) { const t = 0.52 + k * 0.18 + T.r() * 0.08, e = o * t * t; if (l) T.puff(x * (d + e), h * 0.82, z * (d + e), 1.0, 0.7); else T.spray([x * (d + e * 0.9), h * Math.min(0.95, t + 0.04), z * (d + e * 0.9)], 6, 1.25, T.L, 0.05, PETAL); }
    }
  } },
  // ราชพฤกษ์: ช่อดอกเหลืองห้อยระย้า
  khun: { b: 0, r: 0.6, w: 1.5, c: 0.22, L: ['#7a9a34', '#ffd23a', '#ffe988'], f(T, l) {
    T.bark([[0, -0.4, 0, 0.42], [0.15, 1.4, 0, 0.27], [-0.1, 3, 0.1, 0.22], [0.1, 4.4, 0, 0.08]]); if (l < 2) for (let i = 0; i < 4; i++) T.branch([0, 2.4 + i * 0.4, 0.05], i * 1.8, 0.9, 1.4, 0.13, l ? 1 : 2);
    if (l > 1) { T.puff(0, 4.6, 0, 2.5, 0.7, ['#d8b02e', '#ffd23a']); return; } for (let i = 0; i < 8; i += l ? 2 : 1) { const a = i * 2.4, d = i < 6 ? 1.6 : 0.5; T.puff(Math.cos(a) * d, (i < 6 ? 4.2 : 5.3) + T.r() * 0.5, Math.sin(a) * d, (l ? 1.35 : 1.0) + T.r() * 0.3, 0.7, i % 3 ? ['#d8a82a', '#ffd84a', '#ffe988'] : T.L); }
    if (!l) for (let i = 0; i < 30; i++) { const a = T.r() * TAU, d = 0.7 + T.r() * 2; T.add(GEO.spike, '#ffc21f', { p: [Math.cos(a) * d, 4.1 + T.r() * 0.4, Math.sin(a) * d], s: [0.13, 0.9 + T.r() * 0.9, 0.13], r: [PI, 0, 0], to: '#fff0a0', jit: 0.05 }); }
  } },
  kongkang0: { b: 1, r: 0.75, w: 2, c: 0.4, h: -0.75, f: (T, l) => mangrove(T, l) }, kongkang1: { b: 1, r: 0.75, w: 2, c: 0.55, h: -0.75, seed: 5, f: (T, l) => mangrove(T, l) },
  // เสม็ดขาว: ลำต้นขาวหลายลำ เรือนยอดแคบ
  samet: { b: 1, r: 0.6, w: 3.2, c: 0.72, h: -0.6, trunk: '#d6cfbe', f(T, l) {
    for (let i = 0; i < (l > 1 ? 1 : 3); i++) { const a = i * 2.1, o = 0.35 + i * 0.2; T.bark([[Math.cos(a) * 0.25, -0.6, Math.sin(a) * 0.25, 0.2], [Math.cos(a) * o * 0.8, 3, Math.sin(a) * o * 0.8, 0.15], [Math.cos(a) * o * 1.6, 6.4 + i * 0.6, Math.sin(a) * o * 1.6, 0.06]], { seg: 6, paint: (v, n, c) => { if (noise3(v.x * 3, v.y * 1.2, v.z * 3) > 0.12) c.multiplyScalar(0.62); } }); if (l > 1) T.puff(0, 6.2, 0, 1.7, 1.35); else for (let k = 0; k < (l ? 2 : 4); k++) T.puff(Math.cos(a) * o * 1.3 + (T.r() - 0.5), 4.7 + i * 0.5 + k * (l ? 1.4 : 0.8), Math.sin(a) * o * 1.3 + (T.r() - 0.5), 0.95 - k * 0.1, 0.8); }
  } },
  // จาก: ปาล์มไร้ลำต้นริมน้ำ
  jaak: { b: 1, r: 0.7, w: 3.2, c: 0.2, h: -0.8, hx: 0.7, L: ['#3f7a3a', '#9ac45a'], f(T, l) { const n = l > 1 ? 4 : l ? 6 : 12; for (let i = 0; i < n; i++) T.frond('nipa', [0, -0.3, 0], i * 2.4, (3.6 + T.r() * 1.6) * (l > 1 ? 1.1 : 1), (T.r() - 0.3) * 0.5, T.L, l ? 1.5 : 1.1); } },
  // ต้นตายกลางบึง มอสห้อย
  taay: { b: 1, r: 0.6, w: 1.1, c: 0.45, h: -0.8, trunk: '#6e6456', f(T, l) {
    T.bark([[0, -0.8, 0, 0.7], [0.1, 1.2, 0, 0.36], [-0.25, 3.6, 0.1, 0.26], [0.3, 6, -0.1, 0.05]], { disp: 0.09 }); if (l > 1) return; const tips = []; for (let i = 0; i < 5; i++) T.branch([-0.1, 2.4 + i * 0.65, 0.05], i * 2.3, 1.05, 1.7 - i * 0.12, 0.13, l ? 1 : 3, tips);
    if (!l) for (const q of tips) if (T.r() < 0.7) T.add(GEO.spike, '#6f8a4a', { p: q, s: [0.07, 0.8 + T.r(), 0.07], r: [PI, 0, 0], to: '#a8b86a' });
  } },
  // ลำพู: กิ่งใบห้อยเป็นม่าน
  lamphu: { b: 1, r: 0.7, w: 1.7, c: 0.85, h: -0.3, L: ['#3a6e46', '#6fa454', '#a9c868'], f(T, l) {
    T.bark([[0, -0.4, 0, 0.55], [0.35, 1.6, 0, 0.36], [0.1, 3.4, 0.2, 0.28], [0.3, 4.8, 0, 0.1]]); if (l > 1) { T.puff(0.2, 5, 0, 2.9, 0.62); return; } for (let i = 0; i < 4; i++) T.branch([0.15, 2.9 + i * 0.4, 0.1], i * 1.7, 0.95, 1.8, 0.15, l ? 1 : 2);
    for (let i = 0; i < 8; i += l ? 2 : 1) { const a = i * 2.4, d = i < 6 ? 1.9 : 0.6; T.puff(Math.cos(a) * d, (i < 6 ? 4.9 : 5.9) + T.r() * 0.4, Math.sin(a) * d, 1.35, 0.55); }
    for (let i = 0; i < (l ? 9 : 34); i++) { const a = i * 2.4, d = 1.5 + T.r() * 1.7; T.add(GEO.spike, T.L[1], { p: [Math.cos(a) * d, 4.9, Math.sin(a) * d], s: [l ? 0.3 : 0.12, 1.8 + T.r() * 2, l ? 0.3 : 0.12], r: [PI, 0, 0], to: T.L[0], jit: 0.08, mat: [0, 0.65, 0] }); }
  } },
  son0: { b: 2, r: 0.75, w: 2, c: 0.4, f: (T, l) => cloudPine(T, l) }, son1: { b: 2, r: 0.75, w: 1.8, c: 0.55, seed: 5, L: ['#a8622a', '#e09a3a', '#f4c45a'], f: (T, l) => cloudPine(T, l) },
  // สนสามใบ: ทรงกรวยเป็นชั้น
  son3: { b: 2, r: 0.7, w: 3, c: 0.78, s: 1.05, trunk: '#5a4034', L: ['#2f5a48', '#5a8f5a', '#8ab06a'], f(T, l) {
    T.bark([[0, -0.4, 0, 0.42], [0, 4, 0, 0.28], [0, 10.6, 0, 0.05]]); const n = l > 1 ? 2 : l ? 4 : 8; if (l > 1) { T.add(new THREE.ConeGeometry(1, 1, 5, 1), T.L[0], { p: [0, 6.2, 0], s: [2.4, 9, 2.4], to: T.L[1], mat: [0, 0.7, 0] }); return; }
    for (let i = 0; i < n; i++) { const t = i / (n - 1), q = lerp(2.7, 0.65, t), y = lerp(2.4, 9.6, t), g = new THREE.ConeGeometry(1, 1, l ? 6 : 14, l ? 1 : 3); if (!l) { const P = g.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) < 0.45) { const a = Math.atan2(P.getZ(k), P.getX(k)), j = 1 + 0.2 * Math.sin(a * 7 + i * 2); P.setX(k, P.getX(k) * j); P.setZ(k, P.getZ(k) * j); P.setY(k, P.getY(k) - 0.12 * (j - 1) * 5); } g.computeVertexNormals(); } T.add(g, T.L[0], { p: [0, y, 0], s: [q, l ? 3 : 1.9, q], r: [0, i, 0], to: T.L[1 + (i & 1)], jit: 0.07, disp: l ? 0 : 0.16, freq: 1.4, mat: [0, 0.7, 0] }); }
  } },
  // จันทน์ผา: กิ่งแตกโปร่ง ปลายเป็นกระจุกใบแหลม ขึ้นตามหน้าผา
  janpha: { b: 2, r: 0.6, w: 2.2, c: 0.2, s: 1.15, trunk: '#b09a80', L: ['#4f8f4a', '#b8d06a'], f(T, l) {
    T.bark([[0, -0.4, 0, 0.38], [0.15, 1.2, 0, 0.27], [0, 2.4, 0.1, 0.2]]); const tips = []; for (let i = 0; i < 4; i++) T.branch([0.02, 1.9 + i * 0.15, 0.08], i * 1.6 + 0.4, 0.55, 1.5, 0.15, l > 1 ? 1 : 2, tips);
    for (const q of tips) if (l > 1) T.puff(q[0], q[1], q[2], 0.95, 0.7); else if (l) T.add(GEO.spike, T.L[0], { p: [q[0], q[1] - 0.2, q[2]], s: [0.8, 0.9, 0.8], r: [PI * 0.02, 0, 0], to: T.L[1] }); else T.spray(q, 15, 1.0, T.L, 0.55);
  } },
  maple: { b: 2, r: 0.65, w: 2.3, c: 0.66, seed: 13, L: ['#a82a22', '#e0562a', '#ffb04a'], f: (T, l) => broad(T, l, 0.85) },
  lom: { b: 2, r: 0.55, w: 1.1, c: 0.05, s: 1.0, trunk: '#6a5248', f(T, l) { T.bark([[0, -0.4, 0, 0.5], [0.4, 1.3, 0, 0.32], [1.3, 2.8, 0.1, 0.22], [2.6, 3.9, 0, 0.06]], { disp: 0.08 }); if (l > 1) { T.puff(2.4, 3.9, 0, 1.2, 0.4); return; } for (let i = 0; i < 4; i++) for (const q of T.branch([0.6 + i * 0.45, 1.7 + i * 0.6, 0.05], (T.r() - 0.5) * 1.6, 1.0, 1.4, 0.11, l ? 1 : 2)) if (T.r() < 0.55) T.puff(q[0], q[1], q[2], 0.6, 0.35); } },
  phlerng0: { b: 3, r: 0.75, w: 2, c: 0.4, f: (T, l) => burnt(T, l) }, phlerng1: { b: 3, r: 0.75, w: 1.6, c: 0.55, seed: 5, f: (T, l) => burnt(T, l) },
  // ตอไหม้: ลำต้นถ่านแตก เห็นไฟข้างใน
  than: { b: 3, r: 0.8, w: 2.2, c: 0.72, trunk: '#1c1218', f(T, l) {
    T.bark([[0, -0.5, 0, 0.85], [0.1, 1.6, 0, 0.5], [-0.2, 5, 0.1, 0.4], [0.1, 8.6, 0, 0.26], [0.35, 10, 0, 0.05]], { disp: 0.12 }); if (l > 1) return; for (let i = 0; i < 5; i++) T.branch([0, 3.6 + i * 1.1, 0.05], i * 2.2, 1.0, 1.5 - i * 0.14, 0.15, l ? 1 : 2);
    if (!l) for (let i = 0; i < 6; i++) { const a = i * 1.05, y = 0.4 + i * 1.1, q = 0.52 - i * 0.03; T.loft([[Math.cos(a) * q, y, Math.sin(a) * q, 0.05, 0.05], [Math.cos(a + 0.35) * q * 0.96, y + 0.8, Math.sin(a + 0.35) * q * 0.96, 0.09, 0.09], [Math.cos(a - 0.1) * q * 0.86, y + 1.9, Math.sin(a - 0.1) * q * 0.86, 0.02, 0.02]], [], '#ff5a1a', { up: [0, 0, 1], seg: 4, sub: 2, to: '#ffc04a', glow: 0.8 }); }
  } },
  // ตาลเพลิง
  taan: { b: 3, r: 0.6, w: 2.2, c: 0.22, trunk: '#33202a', L: ['#6e1a1e', '#ff7a2a'], f(T, l) { T.bark([[0, -0.4, 0, 0.42], [0.1, 2, 0, 0.26], [0.35, 5.2, 0, 0.2], [0.5, 7.6, 0, 0.2]], { paint: (v, n, c) => { if (!l && (v.y * 2.2 % 1) < 0.25) c.multiplyScalar(0.6); } }); const n = l > 1 ? 4 : l ? 6 : 13; for (let i = 0; i < n; i++) T.frond('palm', [0.5, 7.6, 0], i * 2.4, 2.7 + T.r() * 0.5, (T.r() - 0.4) * 0.9, T.L, l ? 1.9 : 1.5); } },
  // หนามยักษ์โค้ง
  naam: { b: 3, r: 0.8, w: 1.7, c: 0.92, trunk: '#3a1c28', f(T, l) { for (let i = 0; i < (l ? 2 : 4); i++) { const a = i * 1.7, x = Math.cos(a), z = Math.sin(a), h = 4.6 - i * 0.5, o = 2.8 + i * 0.3, P = [[x * 0.3, -0.5, z * 0.3, 0.45], [x * 0.9, h * 0.6, z * 0.9, 0.34], [x * o * 0.75, h, z * o * 0.75, 0.22], [x * o * 1.1, h * 0.72, z * o * 1.1, 0.03]]; T.bark(P, { disp: 0.04, to: '#7a2a30' }); if (!l) for (let k = 0; k < 9; k++) { const t = 0.12 + k * 0.085, u = t * 3, j = Math.min(2, u | 0), f = u - j, q = [0, 1, 2].map(m => lerp(P[j][m], P[j + 1][m], f)); T.add(GEO.spike, '#c8502a', { p: q, s: [0.1, 0.75, 0.1], r: [(k % 2 ? 1 : -1) * (0.9 + T.r()), a, 0.6 * (k % 3 - 1)], to: '#ffcf8a', glow: 0.12 }); } } } },
  // ชายหาด
  mapraw: { r: 0.6, w: 0, trunk: '#8a7258', L: ['#3f8a45', '#a8d068'], f(T, l) { T.bark([[0, -0.4, 0, 0.36], [0.35, 1.9, 0, 0.2], [1.0, 4.4, 0.1, 0.16], [1.9, 7, 0.2, 0.14]], { paint: (v, n, c) => { if (!l && (v.y * 2.5 % 1) < 0.2) c.multiplyScalar(0.7); } }); const n = l > 1 ? 4 : l ? 7 : 13; for (let i = 0; i < n; i++) T.frond('palm', [1.9, 7, 0.2], i * 2.4, 3 + T.r() * 0.6, (T.r() - 0.45) * 0.9, T.L, l ? 1.8 : 1.3); if (!l) for (let i = 0; i < 4; i++) T.add(GEO.lowball, '#7a8a3a', { p: [1.9 + Math.cos(i * 1.6) * 0.24, 6.7, 0.2 + Math.sin(i * 1.6) * 0.24], s: 0.2, to: '#5a3a22' }); } },
  toei: { r: 0.5, w: 0, L: ['#4f8a4a', '#c0d07a'], trunk: '#8a7258', f(T, l) { for (let i = 0; i < (l > 1 ? 1 : 4); i++) { const a = i * 1.8, q = [Math.cos(a) * 0.8, 1.3 + i * 0.35, Math.sin(a) * 0.8]; if (l < 2) T.bark([[0, -0.3, 0, 0.14], [q[0] * 0.6, q[1] * 0.6, q[2] * 0.6, 0.12], [...q, 0.1]]); if (l) T.puff(...q, 1.1, 0.7); else T.spray(q, 13, 1.5, T.L, 0.45); } } },
};
function broad(T, l, k = 1) {
  T.bark([[0, -0.4, 0, 0.75 * k], [0.1, 0.9, 0, 0.42 * k], [-0.15, 2.6, 0.1, 0.34 * k], [0.2, 4.2, 0, 0.26 * k], [0.1, 5.4, 0, 0.1]]);
  if (l > 1) { T.puff(0, 5.1, 0, 2.9 * k, 0.72); T.puff(1.5, 4.5, 0.8, 1.7 * k, 0.8); return; }
  if (!l) for (let i = 0; i < 4; i++) T.branch([0.02, 2.5 + i * 0.45, 0.03], i * 1.7 + T.seed, 0.75 + T.r() * 0.35, 1.5, 0.17 * k, 2);
  for (let i = 0; i < 9; i += l ? 2 : 1) { const a = i * 2.4 + T.seed, d = (i < 6 ? 1.75 : 0.7) * k; T.puff(Math.cos(a) * d, (i < 6 ? 4.5 : 5.9) + T.r() * 0.6, Math.sin(a) * d, (1.15 + T.r() * 0.5) * k); }
}
function mangrove(T, l) {
  T.bark([[0, 1.2, 0, 0.3], [0.2, 2.8, 0, 0.26], [-0.2, 4.6, 0.2, 0.2], [0.1, 5.8, 0, 0.08]]);
  for (let i = 0; i < (l > 1 ? 3 : l ? 4 : 7); i++) { const a = i * TAU / (l > 1 ? 3 : l ? 4 : 7) + T.r() * 0.5, q = 1.1 + T.r() * 0.6; T.bark([[0, 1.9, 0, 0.12], [Math.cos(a) * q * 0.6, 1.2, Math.sin(a) * q * 0.6, 0.1], [Math.cos(a) * q, -0.7, Math.sin(a) * q, 0.07]], { seg: 5 }); }
  if (l > 1) { T.puff(0, 5.6, 0, 2.8, 0.55); return; }
  if (!l) for (let i = 0; i < 3; i++) T.branch([0, 3.6 + i * 0.5, 0.1], i * 2.2 + T.seed, 0.9 + T.r() * 0.3, 1.4, 0.13, 2);
  for (let i = 0; i < 7; i += l ? 2 : 1) { const a = i * 2.4 + T.seed; T.puff(Math.cos(a) * 1.9, 5.0 + T.r() * 1.1, Math.sin(a) * 1.9, 1.0 + T.r() * 0.5); }
}
function cloudPine(T, l) {
  T.bark([[0, -0.4, 0, 0.5], [0.35, 1.6, 0, 0.32], [-0.2, 3.4, 0.2, 0.26], [0.7, 5.2, 0, 0.18], [0.8, 6.4, 0, 0.06]]);
  for (const [x, y, z, q] of [[1.3, 3.5, 0.3, 1.25], [-1.2, 4.3, -0.2, 1.35], [1.5, 5.4, -0.3, 1.2], [0.5, 6.5, 0.1, 1.3]]) for (let i = l ? 1 : 0; i < (l ? 2 : 3); i++) T.add(l > 1 ? GEO.blob : l ? GEO.tiny : GEO.leafy, T.L[0], { p: [x + (i - 1) * q * 0.55, y + (i === 1 ? 0.22 : 0), z + (T.r() - 0.5) * 0.7], s: [q * (l ? 1.15 : 0.75), q * 0.32, q * 0.72], to: T.L[1 + (i & 1)], jit: 0.07, disp: l ? 0 : 0.2 * q, freq: 1.7 / q, mat: [0, 0.68, 0] });
}
function burnt(T, l) {
  T.bark([[0, -0.4, 0, 0.55], [0.2, 1.4, 0, 0.32], [-0.3, 3.2, 0.2, 0.22], [0.2, 5.0, 0, 0.1], [0.5, 6.2, 0.2, 0.03]]);
  for (let i = 0; i < 6; i += l > 1 ? 2 : 1) { const a = i * 2.2 + T.seed, y = 2.4 + i * 0.5, q = 1.7 - i * 0.14; T.bark([[0, y, 0, 0.12], [Math.cos(a) * q * 0.6, y + 0.7, Math.sin(a) * q * 0.6, 0.08], [Math.cos(a) * q, y + 1.7, Math.sin(a) * q, 0.02]], { seg: 4 }); T.add(l ? GEO.spike : GEO.kranok, T.L[1], { p: [Math.cos(a) * q, y + 1.6, Math.sin(a) * q], s: l ? [0.22, 0.75, 0.14] : [0.5, 0.7, 0.8], r: [0, a, 0], to: T.L[2], glow: 0.9 }); }
}
function buildSpecies(k, l) { const S = SPECIES[k], B = BIOMES[BIO[S.b || 0]], T = new Tree(S.seed || 1, l, S.trunk || B.trunk, S.L || B.leaf); Rig.thin = LOWPOLY && !l ? 0.75 : 1; S.f(T, l); Rig.thin = 1; return T.geometry(false); }

// ก้อนผาใหญ่: หินซ้อนชั้น สูงท่วมหัว บังสายตาและต้องเดินอ้อม
function makeCrag(B, seed, l) {
  const R = new Rig(), r = rng(seed), geo = new THREE.IcosahedronGeometry(1, l > 1 ? 0 : l ? 1 : 5), g2 = new THREE.IcosahedronGeometry(1, l ? 1 : 3);
  const lump = (g, x, y, z, sx, sy, sz) => R.add(g, B.rock, { p: [x, y, z], s: [sx, sy, sz], r: [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3], to: B.rock2, jit: 0.04, glow: 2, disp: l ? 0 : 0.42 * Math.min(sx, 2.4), freq: 0.8 / Math.min(sx, 2.4), mat: [0, 0.78, 0], paint: (v, n, c) => { c.multiplyScalar(0.9 + 0.16 * Math.sin(v.y * 3.1 + noise3(v.x * 0.5, v.y * 0.4, v.z * 0.5) * 3)); if (n.y > 0.5 && noise3(v.x * 0.9, v.y, v.z * 0.9 + seed) > -0.05) c.lerp(C(B.karst[1]), 0.8); } });
  lump(geo, 0, 2.4, 0, 2.7, 4.4, 2.3); lump(geo, 1.9, 1.2, 0.7, 1.9, 2.7, 1.8); if (l < 2) { lump(g2, -1.9, 0.9, 0.4, 1.8, 1.9, 2.0); lump(g2, 0.2, 0.4, 2.1, 1.5, 1.1, 1.2); lump(g2, -0.6, 0.5, -2.1, 1.7, 1.4, 1.3); }
  return R.geometry(false);
}
// ขอนไม้ล้มมีมอส
function makeLog(B, l) { const T = new Tree(4, l, B.trunk, B.leaf); T.bark([[-2.6, 0.35, 0.1, 0.42], [-1, 0.42, -0.1, 0.46], [1.2, 0.36, 0.1, 0.4], [2.9, 0.3, 0, 0.3]], { up: [0, 1, 0], disp: 0.08, paint: (v, n, c) => { if (n.y > 0.35 && noise3(v.x * 1.3, v.y, v.z * 2) > -0.1) c.lerp(C(B.leaf[1]), 0.75); } }); if (!l) { T.branch([-0.6, 0.6, 0], 1, 0.7, 0.9, 0.13, 2); for (let i = 0; i < 6; i++) T.add(GEO.lowball, '#d8a05a', { p: [-1.8 + i * 0.55, 0.62 + 0.06 * (i % 2), 0.32], s: [0.17, 0.06, 0.14], to: '#f4dcae' }); } return T.geometry(false); }
