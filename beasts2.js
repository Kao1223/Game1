'use strict';
// ───────── คชสีห์และเหรา: รูปร่างสมจริง แผงคอเป็นปอยขน เครื่องทองลายกนก ─────────
// ผิวโค้งสองหน้าจากสูตร fn(u,v) → [x,y,z] ใช้ทำใบหู ครีบ และหลังคา
function surfGeo(nu, nv, fn, th = 0.04) {
  const P = [], G = [], N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(V(...fn(i / nu, j / nv)));
  const at = (i, j) => G[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) N.push(at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))).normalize());
  const p = (i, j, s) => { const k = j * (nu + 1) + i, g = G[k], n = N[k]; return [g.x + n.x * th * s, g.y + n.y * th * s, g.z + n.z * th * s]; }, quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) P.push(...q); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { quad(p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1)); quad(p(i, j, -1), p(i, j + 1, -1), p(i + 1, j + 1, -1), p(i + 1, j, -1)); }
  for (let i = 0; i < nu; i++) { quad(p(i, 0, -1), p(i + 1, 0, -1), p(i + 1, 0, 1), p(i, 0, 1)); quad(p(i, nv, 1), p(i + 1, nv, 1), p(i + 1, nv, -1), p(i, nv, -1)); }
  for (let j = 0; j < nv; j++) { quad(p(0, j, 1), p(0, j + 1, 1), p(0, j + 1, -1), p(0, j, -1)); quad(p(nu, j, -1), p(nu, j + 1, -1), p(nu, j + 1, 1), p(nu, j, 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  // เฉลี่ย normal ของจุดเดียวกันให้ผิวเนียน
  const M = new Map(), n = g.attributes.normal, key = i => `${Math.round(P[i * 3] * 400)},${Math.round(P[i * 3 + 1] * 400)},${Math.round(P[i * 3 + 2] * 400)}`; for (let i = 0; i < n.count; i++) { const k = key(i), v = M.get(k) || M.set(k, V()).get(k); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); } for (let i = 0; i < n.count; i++) { const v = M.get(key(i)), l = v.length() || 1; n.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  return g;
}
GEO.ear = surfGeo(7, 9, (u, v) => { const w = 1.08 * Math.pow(Math.sin(PI * clamp(v * 0.86 + 0.1, 0, 1)), 0.62); return [u * w, lerp(0.74, -0.98, v) * (0.5 + 0.5 * Math.sqrt(u)) + 0.1 * u, -0.42 * u * u + 0.07 * Math.sin(v * 9 + 1) * u]; }, 0.045);
GEO.fan = surfGeo(5, 15, (u, v) => { const a = lerp(-1.15, 1.15, v), r = 0.12 + u * (0.88 - 0.17 * Math.abs(Math.sin(v * PI * 5))); return [-Math.cos(a) * r, Math.sin(a) * r, 0.1 * Math.sin(v * PI * 10) * u * u + 0.12 * u * u]; }, 0.018);
// ก้านขดลายไทย
// กนกแบบเบา: ใช้กับเครื่องประดับที่มีหลายสิบชิ้น
GEO.kanok = (() => { const s = new THREE.Shape(); s.moveTo(-0.2, 0); s.bezierCurveTo(-0.46, 0.32, -0.3, 0.58, -0.02, 0.7); s.bezierCurveTo(0.16, 0.78, 0.22, 0.88, 0.3, 1.06); s.bezierCurveTo(0.42, 0.78, 0.34, 0.58, 0.16, 0.46); s.bezierCurveTo(0.04, 0.36, 0.12, 0.18, 0.22, 0);
  const o = s.getPoints(3), n = o.length, m = [0.02, 0.4], P = [], c = o.map(q => [lerp(q.x, m[0] + 0.12 * q.y, 0.42), lerp(q.y, m[1] * 0.5 + q.y * 0.5, 0.3)]); for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = o[i], b = o[j], p = c[i], q = c[j]; for (const z of [1, -1]) { const A = [a.x, a.y, 0], B = [b.x, b.y, 0], C = [p[0], p[1], 0.085 * z], D = [q[0], q[1], 0.085 * z], t = z > 0 ? [A, C, B, B, C, D] : [A, B, C, B, D, C]; for (const v of t) P.push(...v); } }
  const tri = THREE.ShapeUtils.triangulateShape(c.map(q => new THREE.Vector2(q[0], q[1])), []); for (const t of tri) { for (const k of [t[0], t[1], t[2]]) P.push(c[k][0], c[k][1], 0.085); for (const k of [t[0], t[2], t[1]]) P.push(c[k][0], c[k][1], -0.085); }
  // ให้หน้าหันออกเสมอไม่ว่าเส้นขอบวนทางไหน
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const N = g.attributes.normal, X = g.attributes.position; if (N.getZ(P.length / 3 - 6) < 0) { for (let i = 0; i < X.count; i += 3) { const a = [X.getX(i + 1), X.getY(i + 1), X.getZ(i + 1)]; X.setXYZ(i + 1, X.getX(i + 2), X.getY(i + 2), X.getZ(i + 2)); X.setXYZ(i + 2, ...a); } g.computeVertexNormals(); } return g; })();
GEO.ring = new THREE.TorusGeometry(1, 0.075, 5, 26);
GEO.curl = (() => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = t * TAU * 1.2, r = lerp(1, 0.16, Math.pow(t, 0.8)); return V(Math.cos(a) * r, Math.sin(a) * r, 0); })); return new THREE.TubeGeometry(c, 12, 0.15, 3, false); })();

const _bm = new THREE.Matrix4(), _be = new THREE.Euler();
// วางชิ้นงานแนบผิว: at = จุดบนโมเดล, N = ทิศออกจากผิว, U = ทิศปลายแหลม, rot = บิดรอบ N
function inlay(R, bone, geo, color, at, N, U, s, rot = 0, o = {}) {
  const z = V(...N).normalize(), u = V(...U), x = V().crossVectors(u, z).normalize(), y = V().crossVectors(z, x); if (rot) { const c = Math.cos(rot), q = Math.sin(rot), x2 = x.clone().multiplyScalar(c).addScaledVector(y, q); y.multiplyScalar(c).addScaledVector(x, -q); x.copy(x2); }
  _be.setFromRotationMatrix(_bm.makeBasis(x, y, z)); const a = R.abs[bone]; return R.add(geo, color, { bone, p: [at[0] - a[0], at[1] - a[1], at[2] - a[2]], r: [_be.x, _be.y, _be.z], s: Array.isArray(s) ? s : [s, s, s * 0.55], to: GOLD2, jit: 0.03, ...o });
}
// ช่อกนก: เปลวหลักแผ่เป็นพัดจากก้านขด
function chor(R, bone, at, N, U, s, m = 1, n = 5, gem) {
  const off = (r, a) => { const z = V(...N).normalize(), x = V().crossVectors(V(...U), z).normalize(), y = V().crossVectors(z, x); return [at[0] + (x.x * Math.sin(a) * m + y.x * Math.cos(a)) * r, at[1] + (x.y * Math.sin(a) * m + y.y * Math.cos(a)) * r, at[2] + (x.z * Math.sin(a) * m + y.z * Math.cos(a)) * r]; };
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - 0.5 : 0, a = t * 2.3; inlay(R, bone, GEO.kanok, GOLD, off(s * 0.16, a), N, U, [s * 0.95 * m * (1 - Math.abs(t) * 0.3), s * (1.12 - Math.abs(t) * 0.7), s * 0.6], -a * m); }
  if (n > 4) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.95; inlay(R, bone, GEO.kanok, '#c98f24', off(s * 0.1, a).map((v, q) => v + N[q] * 0.045 * s), N, U, [s * 0.55 * m * (i === 0 ? -1 : 1), s * (0.66 - Math.abs(i - 1) * 0.12), s * 0.55], -a * m); }
  for (const q of [-1, 1]) inlay(R, bone, GEO.curl, GOLD, off(s * 0.3, PI + q * 0.75), N, U, [s * 0.25 * q, s * 0.25, s * 0.25], 0);
  if (gem) inlay(R, bone, GEO.lowball, gem, off(s * 0.02, 0), N, U, [s * 0.14, s * 0.18, s * 0.12], 0, { to: null, glow: 0.35 });
}
// ปอยขน: ท่อแบนเรียวปลาย โค้งตามจุด
const LOCK = [0.5, 1, 0.9, 0.5, 0.05];
const lock = (R, chain, pts, w, N, c, to) => R.loft(pts.map((p, i) => [p[0], p[1], p[2], w * LOCK[i], w * LOCK[i] * 0.42]), chain, c, { up: N, seg: 4, sub: 1, to, jit: 0.1, mat: [0, 0.52, 2] });

// ── คชสีห์: ตัวสิงห์ หัวช้าง แผงคอชมพู เครื่องทอง ──
function buildGaja(k) {
  const R = new Rig(), P = k.pal, mott = (v, n, c) => { const q = noise3(v.x * 2.6, v.y * 2.6, v.z * 2.6); if (q > 0.12) c.lerp(C('#e6c0b2'), Math.min(0.55, (q - 0.12) * 2)); else if (q < -0.2) c.multiplyScalar(0.93); };
  R.bone('body', null, 0, 2.5, 0); R.bone('neck', 'body', 0, 3.0, 1.6); R.bone('head', 'neck', 0, 3.75, 2.75); R.bone('jaw', 'head', 0, 3.4, 2.95);
  R.bone('trunk1', 'head', 0, 3.6, 3.7); R.bone('trunk2', 'trunk1', 0, 3.0, 4.15); R.bone('trunk3', 'trunk2', 0, 2.3, 4.25); R.bone('trunk4', 'trunk3', 0, 1.7, 4.15);
  R.bone('hornL', 'head', 0.45, 3.4, 3.4); R.bone('hornR', 'head', -0.45, 3.4, 3.4);
  const T = [[0, 2.95, -2.15], [0, 2.75, -2.95], [0, 2.4, -3.55], [0, 2.3, -4.2], [0, 2.65, -4.75]]; T.forEach((p, i) => R.bone('tail' + (i + 1), i ? 'tail' + i : 'body', ...p));
  // ลำตัวสิงห์: อกลึก เอวคอด สะโพกแน่น
  R.loft([[0, 2.82, -2.42, 0.42, 0.46], [0, 2.84, -2.0, 0.86, 0.92], [0, 2.78, -1.3, 0.94, 1.0], [0, 2.68, -0.45, 0.82, 0.86], [0, 2.62, 0.35, 0.93, 1.04], [0, 2.74, 1.05, 1.1, 1.3], [0, 3.08, 1.65, 1.04, 1.26], [0, 3.5, 2.15, 0.88, 1.02], [0, 3.82, 2.55, 0.74, 0.84]], ['body', 'neck', 'head'], P.body, { belly: P.belly, seg: 22, sub: 4, glow: 2, paint: mott });
  for (const s of [1, -1]) { // มัดกล้ามไหล่ อก และแนวซี่โครง
    R.add(GEO.ball, P.body, { bone: 'body', p: [0.72 * s, 0.38, 1.05], s: [0.52, 0.86, 0.72], r: [0.25, 0, 0.12 * s], glow: 2, paint: mott }); R.add(GEO.ball, P.body, { bone: 'body', p: [0.42 * s, -0.12, 1.62], s: [0.5, 0.62, 0.42], glow: 2, paint: mott });
    R.add(GEO.ball, P.body, { bone: 'body', p: [0.55 * s, 0.38, -1.72], s: [0.56, 0.74, 0.78], glow: 2, paint: mott }); for (let i = 0; i < 4; i++) R.add(GEO.ball, P.body, { bone: 'body', p: [0.8 * s, 0.05 + i * 0.04, 0.42 - i * 0.3], s: [0.16, 0.52, 0.1], r: [0.35, 0, 0.12 * s], glow: 2 });
  }
  // หัวช้าง: กะโหลกสองโหนก แก้ม โหนกคิ้ว
  R.add(GEO.ball, P.body, { bone: 'head', p: [0, 0.16, 0.18], s: [0.7, 0.78, 0.8], glow: 2, paint: mott });
  for (const s of [1, -1]) {
    R.add(GEO.ball, P.body, { bone: 'head', p: [0.25 * s, 0.6, 0.08], s: [0.42, 0.38, 0.5], glow: 2, paint: mott }); R.add(GEO.ball, P.body, { bone: 'head', p: [0.36 * s, -0.12, 0.56], s: [0.34, 0.44, 0.48], glow: 2, paint: mott }); R.add(GEO.ball, P.body, { bone: 'head', p: [0.46 * s, 0.36, 0.62], s: [0.2, 0.11, 0.3], r: [0, 0, -0.35 * s], glow: 2 });
    R.add(GEO.ear, P.body, { bone: 'head', p: [0.56 * s, 0.32, -0.02], s: [1.05 * s, 1.08, 1], r: [0.1, 0.42 * s, 0.06 * s], glow: 2, paint: (v, n, c) => { mott(v, n, c); if (n.z > 0.15) c.lerp(C('#e59d92'), 0.55); } });
  }
  eye(R, 'head', 0.6, 0.14, 0.72, 0.15, k.eye, '#a8757a');
  // งวง: ปล้องย่นเป็นคลื่นจริง ปลายงอนขึ้น
  { const A = [[0, 3.86, 3.3, 0.5], [0, 3.62, 3.72, 0.42], [0, 3.0, 4.12, 0.33], [0, 2.3, 4.22, 0.26], [0, 1.72, 4.15, 0.21], [0, 1.38, 4.36, 0.175], [0, 1.36, 4.72, 0.16], [0, 1.58, 4.95, 0.13]], pts = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < 7; i++) for (let q = 0; q < 6; q++) { const t = q / 6, a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(7, i + 2)], r = cr(a[3], b[3], c[3], d[3], t) * (q % 2 ? 1.035 : 0.955); pts.push([0, cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), r, r]); } pts.push([0, 1.58, 4.95, 0.13, 0.13]);
    R.loft(pts, ['head', 'trunk1', 'trunk2', 'trunk3', 'trunk4'], P.body, { up: [1, 0, 0], seg: 12, sub: 1, glow: 2, belly: P.belly, bellyY: -0.6, paint: mott }); R.add(GEO.lowball, '#d98f86', { bone: 'trunk4', p: [0, -0.1, 0.83], s: [0.09, 0.06, 0.05], r: [-0.8, 0, 0] }); }
  R.loft([[0, 3.42, 3.0, 0.42, 0.26], [0, 3.22, 3.4, 0.32, 0.16], [0, 3.18, 3.72, 0.16, 0.09]], ['jaw'], P.belly, { seg: 10 }); R.add(GEO.ball, '#a84a52', { bone: 'jaw', p: [0, 0.02, 0.45], s: [0.18, 0.06, 0.34] });
  for (const s of [1, -1]) { const b = s > 0 ? 'hornL' : 'hornR';
    R.loft([[0.4 * s, 3.46, 3.3, 0.17, 0.17], [0.56 * s, 3.14, 3.85, 0.165, 0.165], [0.66 * s, 2.98, 4.5, 0.135, 0.135], [0.62 * s, 3.12, 5.15, 0.085, 0.085], [0.5 * s, 3.45, 5.6, 0.018, 0.018]], [b], IVORY, { seg: 10, sub: 4, to: '#fffaf0' }); for (const z of [0.36, 0.52]) R.add(GEO.ring, GOLD, { bone: b, p: [0.075 * s + (z - 0.36) * 0.25 * s, -0.17 - (z - 0.36) * 0.6, z], s: 0.185, r: [0.55, 0.28 * s, 0] }); }
  // แผงคอ: ปอยขนยาวไหลจากกระหม่อมลงไหล่และอก
  { const r = rng(12), rows = [['head', 4.0, 2.78, 0.62, 0.72, 1.25], ['head', 3.9, 2.4, 0.74, 0.8, 1.4], ['neck', 3.68, 2.1, 0.86, 0.94, 1.45], ['neck', 3.45, 1.78, 0.98, 1.06, 1.5], ['neck', 3.25, 1.42, 1.06, 1.16, 1.4], ['body', 3.05, 1.1, 1.1, 1.18, 1.15]];
    rows.forEach(([b, cy, cz, rx, ry, len], ri) => { const n = ri < 1 ? 13 : 23; for (let i = 0; i < n; i++) {
      const ph = lerp(-2.55, 2.55, (i + (ri % 2) * 0.5) / (n - 0.5)), sn = Math.sin(ph), cs = Math.cos(ph), a = Math.abs(sn); if (ri < 2 && a > 0.72 && cs > -0.55) continue; const L = len * (0.8 + r() * 0.35) * (cs < -0.4 ? 0.8 : 1), x = sn * rx, y = cy + cs * ry * 0.92, z = cz + Math.max(0, -cs) * 0.5, D = [sn * 0.32, -0.32 - a * 0.62 + Math.max(0, cs) * 0.24, -0.82 + a * 0.22 + Math.max(0, -cs) * 0.5], O = [sn * 0.2, cs * 0.2 + 0.05, 0], w = 0.1 + r() * 0.045, j = (r() - 0.5) * 0.5;
      lock(R, [b], [0, 0.24, 0.52, 0.8, 1.05].map((t, q) => { const lift = Math.sin(t * PI) * 0.24, cu = q > 2 ? 0.16 * (t - 0.5) : 0; return [x + D[0] * L * t + O[0] * lift * 3 + j * t * 0.5, y + D[1] * L * t + O[1] * lift * 3 + cu, z + D[2] * L * t + j * t * a]; }), w, [sn, cs, 0.15], ri % 2 ? P.mane2 : P.mane, i % 3 ? P.mane3 : P.mane2);
    } });
    for (let i = 0; i < 11; i++) { const t = (i - 5) * 0.45, h = (r() - 0.5) * 0.14; lock(R, ['head'], [[t * 0.11, 4.58, 2.95], [t * 0.15, 4.82 + h, 2.72], [t * 0.2, 4.84 + h, 2.36], [t * 0.26, 4.62 + h, 1.98], [t * 0.28, 4.36, 1.66]], 0.105, [t * 0.2, 1, 0], P.mane2, P.mane3); } }
  // เครื่องทอง: กระบังหน้า มงกุฎเปลว ทับแก้ม กรองคอ พาหุรัด ปั้นเหน่งสะโพก กำไล
  { const th = 0.42, at = (a, k = 1) => [Math.sin(a) * 0.72 * k, 3.75 + 0.44 + Math.cos(a) * 0.68 * k * Math.sin(th), 2.75 + 0.13 + Math.cos(a) * 0.68 * k * Math.cos(th)]; for (const dy of [0, 0.1]) R.add(GEO.ring, GOLD, { bone: 'head', p: [0, 0.44 + dy, 0.13 - dy * 0.4], s: [0.72, 0.68, 0.7], r: [PI / 2 - th, 0, 0], to: GOLD2 });
    for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.29, q = at(a, 1.0); inlay(R, 'head', GEO.kanok, GOLD, [q[0], q[1] + 0.06, q[2]], [Math.sin(a) * 0.9, 0.3, Math.cos(a)], [Math.sin(a) * 0.35, 1, -0.3], [0.34 * (i < 5 ? -1 : 1), 0.6 - Math.abs(i - 5) * 0.055, 0.45]); } }
  R.add(GEO.cone, GOLD, { bone: 'head', p: [0, 0.95, 0.32], s: [0.12, 0.66, 0.12], r: [-0.28, 0, 0], to: GOLD2 }); R.add(GEO.lowball, '#c4242f', { bone: 'head', p: [0, 0.72, 0.8], s: [0.11, 0.15, 0.08], glow: 0.45 }); chor(R, 'head', [0, 4.2, 3.63], [0, 0.55, 0.85], [0, -0.85, 0.55], 0.42, 1, 3);
  for (const s of [1, -1]) {
    chor(R, 'head', [0.62 * s, 3.55, 3.28], [s, 0.05, 0.35], [0, 0.35, -1], 0.46, s, 3); inlay(R, 'head', GEO.curl, GOLD, [0.33 * s, 4.18, 3.48], [0.45 * s, 0.6, 0.8], [0, 1, 0], [0.12 * s, 0.12, 0.12]); inlay(R, 'head', GEO.curl, GOLD, [0.2 * s, 3.98, 3.6], [0.25 * s, 0.3, 1], [0, 1, 0], [0.085 * s, 0.085, 0.09]);
    chor(R, 'body', [1.3 * s, 2.98, 1.12], [s, 0.12, 0.12], [0, 0.75, -0.65], 1.0, s, 5, '#c4242f'); chor(R, 'body', [1.2 * s, 2.35, 1.5], [s, -0.05, 0.45], [0, 0.55, -0.8], 0.62, s, 5); chor(R, 'body', [0.96 * s, 2.32, 0.72], [s, -0.1, 0], [0, 0.4, -1], 0.5, s, 3);
    chor(R, 'body', [1.06 * s, 2.95, -1.85], [s, 0.2, -0.2], [0, 1, -0.3], 0.78, s, 5, '#c4242f'); chor(R, 'body', [0.98 * s, 2.3, -1.6], [s, -0.1, -0.1], [0, 1, 0.35], 0.42, s, 3);
  }
  for (const q of [0, 0.12]) R.add(GEO.ring, GOLD, { bone: 'neck', p: [0, 0.1 + q * 0.6, 0.42 + q], s: [1.04 - q * 0.5, 1.22 - q * 0.6, 1], r: [-0.62, 0, 0], to: GOLD2 }); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27, x = Math.sin(a) * 0.98; inlay(R, 'neck', GEO.kanok, GOLD, [x, 2.28 + (1 - Math.cos(a)) * 1.0, 2.36 - (1 - Math.cos(a)) * 0.62], [x * 0.7, -0.25, 1], [x * 0.35, -1, -0.12], [0.34 * (i < 5 ? -1 : 1), 0.52 - Math.abs(i - 5) * 0.03, 0.4]); } chor(R, 'neck', [0, 2.28, 2.45], [0, -0.2, 1], [0, 1, 0.2], 0.55, 1, 5, '#c4242f');
  // หางสิงห์เรียว ปลายเป็นพู่
  R.loft([[0, 2.95, -1.95, 0.24, 0.24], ...T.map((p, i) => [p[0], p[1], p[2], 0.17 - i * 0.018, 0.17 - i * 0.018]), [0, 2.95, -5.0, 0.07, 0.07]], ['body', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'], P.body, { up: [1, 0, 0], seg: 9, glow: 2, paint: mott });
  { const r = rng(4); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 0.07 + (i % 3) * 0.05, x = Math.cos(a) * d, y = Math.sin(a) * d, l = 0.85 + r() * 0.4; lock(R, ['tail5'], [[x, 2.62 + y, -4.72], [x * 2.4, 2.86 + y * 2.4, -4.98], [x * 3, 3.14 + y * 2.6, -5.2 - l * 0.1], [x * 2.4, 3.36 + y * 1.8, -5.32 - l * 0.3], [x, 3.3 + l * 0.3, -5.4 - l * 0.45]], 0.085, [Math.cos(a), Math.sin(a), 0.2], i % 2 ? P.mane2 : P.mane, P.mane3); } inlay(R, 'tail5', GEO.ring, GOLD, [0, 2.6, -4.68], [0, 0.55, -0.85], [0, 1, 0], [0.15, 0.15, 0.2]); }
  // ขาสิงห์
  for (const s of [1, -1]) {
    const f = s > 0 ? 'l' : 'r', L = { up: [0, 0, 1], glow: 2, seg: 12, sub: 4, paint: mott };
    legChain(R, 'f' + f, s, [[0.82, 2.5, 1.3], [0.98, 1.35, 1.1], [0.98, 0.45, 1.25]], [0.58, 0.36, 0.28], P.body, L); legChain(R, 'b' + f, s, [[0.72, 2.5, -1.45], [0.98, 1.45, -1.05], [0.98, 0.65, -1.75]], [0.74, 0.42, 0.22], P.body, L);
    R.add(GEO.ball, P.body, { bone: 'f' + f + 1, p: [0.12 * s, -0.12, 0], s: [0.44, 0.92, 0.6], glow: 2, paint: mott }); R.add(GEO.ball, P.body, { bone: 'f' + f + 2, p: [0.03 * s, -0.16, -0.06], s: [0.31, 0.5, 0.36], glow: 2 }); R.add(GEO.ball, P.body, { bone: 'b' + f + 1, p: [0.14 * s, -0.1, 0.06], s: [0.48, 1.0, 0.82], r: [-0.25, 0, 0], glow: 2, paint: mott }); R.add(GEO.ball, P.body, { bone: 'b' + f + 2, p: [0.0, -0.16, -0.22], s: [0.29, 0.52, 0.34], r: [0.6, 0, 0], glow: 2 });
    R.loft([[0.98 * s, 0.7, -1.72, 0.22, 0.24], [0.98 * s, 0.25, -1.5, 0.25, 0.2]], ['b' + f + 3], P.body, { up: [0, 0, 1], seg: 10, glow: 2 });
    paw(R, 'f' + f + 3, 0, 0, 0.2, 0.46, P.sock, IVORY, 4); paw(R, 'b' + f + 3, 0, 0, 0.38, 0.43, P.sock, IVORY, 4);
    for (const [b, y, z, q, m] of [['f' + f + 3, 0.52, 1.24, 0.31, 0.62], ['b' + f + 3, 0.72, -1.72, 0.26, 0.5]]) { for (const dy of [0, 0.13]) inlay(R, b, GEO.ring, GOLD, [0.98 * s, y + dy, z + dy * 0.1], [0, 1, 0], [0, 0, 1], [q, q, 0.4]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = Math.sin(a), w = Math.cos(a); inlay(R, b, GEO.kanok, GOLD, [0.98 * s + x * q * 1.04, y + 0.08, z + w * q * 1.04], [x, 0.15, w], [0, 1, 0], [m * 0.55, m * (i ? 0.75 : 1.05), 0.36]); } }
  }
  return R;
}

// ── เหรา: จระเข้ลำตัวนาค คอชู หงอนทอง ครีบเขียวมรกต ──
function buildHera(k) {
  const R = new Rig(), P = k.pal, scut = (v, n, c, t) => { const q = noise3(v.x * 1.5, v.y * 1.5, v.z * 1.5); c.multiplyScalar(1 + q * 0.22); if (n.y > 0.55) c.lerp(C(P.spot), 0.45); if (t !== undefined && n.y < -0.3) c.multiplyScalar(Math.sin(t * 190) > 0.55 ? 0.62 : 1.04); };
  R.bone('body', null, 0, 1.5, 0); R.bone('neck', 'body', 0, 2.0, 2.1); R.bone('neck2', 'neck', 0, 2.85, 2.85); R.bone('head', 'neck2', 0, 3.7, 3.4); R.bone('jaw', 'head', 0, 3.55, 3.62); R.bone('hornL', 'head', 0.25, 4.05, 3.35); R.bone('hornR', 'head', -0.25, 4.05, 3.35);
  const Tz = [-2.3, -3.3, -4.25, -5.2, -6.1, -6.95, -7.65, -8.05], Ty = [1.5, 1.32, 1.02, 0.74, 0.62, 0.74, 1.15, 1.85], nT = 8; for (let i = 0; i < nT; i++) R.bone('tail' + (i + 1), i ? 'tail' + i : 'body', 0, Ty[i], Tz[i]);
  R.loft([[0, 1.5, -2.6, 0.7, 0.68], [0, 1.66, -1.7, 0.94, 0.9], [0, 1.84, -0.6, 0.98, 0.94], [0, 1.66, 0.5, 1.04, 0.98], [0, 1.68, 1.45, 1.04, 1.04], [0, 2.15, 2.2, 0.82, 0.86], [0, 2.85, 2.78, 0.62, 0.66], [0, 3.4, 3.12, 0.52, 0.56], [0, 3.72, 3.4, 0.46, 0.48]], ['body', 'neck', 'neck2', 'head'], P.body, { belly: P.belly, bellyY: -0.3, seg: 22, sub: 5, glow: 2, paint: scut });
  R.loft([[0, 1.6, -2.0, 0.8, 0.76], ...Ty.map((y, i) => [0, y, Tz[i], lerp(0.68, 0.17, Math.pow(i / 7, 0.85)), lerp(0.66, 0.18, Math.pow(i / 7, 0.85))]), [0, 2.5, -8.05, 0.12, 0.12], [0, 2.95, -7.75, 0.05, 0.05]], ['body', ...Ty.map((_, i) => 'tail' + (i + 1))], P.body, { belly: P.belly, seg: 15, sub: 4, glow: 2, paint: scut });
  // หัวจระเข้: กะโหลกแบน จมูกยาว สันตา ตุ่มเกล็ดเป็นแถว
  R.add(GEO.ball, P.body, { bone: 'head', p: [0, 0.08, 0.12], s: [0.54, 0.44, 0.62], glow: 2, paint: scut });
  R.loft([[0, 3.8, 3.55, 0.5, 0.38], [0, 3.82, 4.0, 0.45, 0.32], [0, 3.74, 4.5, 0.32, 0.23], [0, 3.68, 5.05, 0.255, 0.175], [0, 3.7, 5.5, 0.265, 0.19], [0, 3.7, 5.82, 0.23, 0.17], [0, 3.66, 5.98, 0.12, 0.1]], ['head'], P.body, { seg: 14, sub: 4, glow: 2, paint: scut });
  R.loft([[0, 3.5, 3.6, 0.44, 0.2], [0, 3.4, 4.1, 0.38, 0.17], [0, 3.36, 4.7, 0.26, 0.125], [0, 3.36, 5.25, 0.205, 0.1], [0, 3.4, 5.62, 0.19, 0.095], [0, 3.42, 5.78, 0.09, 0.05]], ['jaw'], P.body, { seg: 12, sub: 3, belly: P.belly, bellyY: -0.2, glow: 2, paint: scut });
  R.add(GEO.ball, '#8e2f3c', { bone: 'jaw', p: [0, 0.0, 0.95], s: [0.27, 0.07, 0.95] }); R.add(GEO.ball, '#d8606a', { bone: 'jaw', p: [0, 0.05, 1.0], s: [0.15, 0.06, 0.7] }); R.add(GEO.ball, '#7a2832', { bone: 'head', p: [0, -0.12, 0.95], s: [0.3, 0.06, 0.95] });
  { const r = rng(8), wid = z => lerp(0.4, 0.2, clamp((z - 0.5) / 1.4, 0, 1)); for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const z = 0.5 + i * 0.15, big = i % 4 === 1 || i === 11; R.add(GEO.spike, IVORY, { bone: 'head', p: [wid(z) * s, -0.02 - (z > 1.3 ? 0.03 : 0), z], s: [0.042, (big ? 0.3 : 0.17) + r() * 0.04, 0.042], r: [PI, 0, 0.1 * s] }); if (i < 12) R.add(GEO.spike, IVORY, { bone: 'jaw', p: [(wid(z) - 0.045) * s, 0.0, z - 0.17], s: [0.04, (i % 4 === 3 ? 0.27 : 0.15) + r() * 0.04, 0.04], r: [0, 0, -0.08 * s] }); } }
  for (const s of [1, -1]) {
    R.add(GEO.ball, P.body, { bone: 'head', p: [0.3 * s, 0.4, 0.42], s: [0.2, 0.17, 0.3], glow: 2 }); R.add(GEO.lowball, P.spot, { bone: 'head', p: [0.11 * s, 0.16, 2.3], s: [0.1, 0.09, 0.12] }); R.add(GEO.lowball, '#0a1a14', { bone: 'head', p: [0.13 * s, 0.21, 2.37], s: [0.05, 0.04, 0.05] });
    for (let i = 0; i < 9; i++) R.add(GEO.lowball, i % 2 ? P.body : P.spot, { bone: 'head', p: [(0.21 - i * 0.012) * s, 0.36 - i * 0.028, 0.75 + i * 0.17], s: [0.065, 0.055, 0.08] });
    chor(R, 'head', [0.47 * s, 3.62, 3.72], [s, 0, 0.1], [0, 0.55, -0.9], 0.4, s, 3);
    // เขา/หงอนทองลู่หลัง
    const h = s > 0 ? 'hornL' : 'hornR'; for (const [x, y, z, l, w, up] of [[0.22, 4.06, 3.5, 1.55, 0.13, 0.85], [0.34, 3.98, 3.3, 1.25, 0.115, 0.55], [0.42, 3.86, 3.12, 1.0, 0.1, 0.22]]) R.loft([[x * s, y, z, w, w * 1.25], [x * 1.25 * s, y + up * 0.5 * l * 0.6, z - 0.38 * l, w * 0.95, w * 1.2], [x * 1.55 * s, y + up * 0.62 * l, z - 0.82 * l, w * 0.6, w * 0.8], [x * 1.45 * s, y + up * 0.98 * l, z - 1.05 * l, 0.014, 0.014]], [h], P.gold, { up: [1, 0, 0], seg: 8, sub: 4, to: GOLD2, mat: [0.72, 0.3, 4] });
    // ครีบพังผืดหลังกราม
    R.add(GEO.fan, P.fin, { bone: 'head', p: [0.42 * s, 0.02, 0.02], s: [1.05, 0.98, 1], r: [0, s > 0 ? -2.214 : -0.927, 0], mat: [0.1, 0.35, 0], paint: (v, n, c) => { const r = Math.hypot(v.y - 3.72, v.z - 3.42, v.x - 0.42 * s); c.lerp(C(P.fin2), clamp(r * 0.95, 0, 1)); if (Math.abs(n.y) + Math.abs(n.z) > 0.93 || r < 0.22) c.copy(C(P.gold)); } });
    // ปีกกนกที่โคนคอและสังวาล
    for (const [y, z, l, q] of [[2.35, 1.95, 1.5, 0.55], [2.05, 1.75, 1.2, 0.25], [2.75, 2.35, 1.05, 0.75]]) { inlay(R, z > 2.2 ? 'neck' : 'body', GEO.kanok, P.gold, [0.72 * s, y, z], [s, 0.1, 0.1], [0.28 * s, q + 0.35, -0.75], [l * 0.95 * s, l, 0.8]); inlay(R, z > 2.2 ? 'neck' : 'body', GEO.kanok, P.fin, [0.78 * s, y - 0.05, z + 0.1], [s, 0.1, 0.1], [0.28 * s, q + 0.35, -0.75], [l * 0.55 * s, l * 0.62, 0.7], 0, { to: P.fin2 }); }
    chor(R, 'body', [1.06 * s, 1.72, 1.35], [s, 0.05, 0.1], [0, 0.6, -0.8], 0.72, s, 5, '#c4242f'); chor(R, 'body', [0.99 * s, 1.72, -1.6], [s, 0.1, 0], [0, 0.55, -0.85], 0.62, s, 5); chor(R, 'tail1', [0.69 * s, 1.5, -2.75], [s, 0.05, 0], [0, 0.2, -1], 0.42, s, 3);
  }
  eye(R, 'head', 0.4, 0.32, 0.5, 0.125, k.eye, P.body);
  for (const [i, z, y, l] of [[0, 3.86, 4.08, 0.62], [1, 3.62, 4.12, 0.95], [2, 3.36, 4.1, 1.25], [3, 3.08, 3.98, 1.2], [4, 2.84, 3.78, 1.0]]) for (const q of [-1, 1]) inlay(R, 'head', GEO.kanok, i % 2 ? P.fin : P.gold, [0.06 * q, y, z], [1, 0, 0], [0.16 * q, 0.78 - i * 0.12, -0.8], [l * 0.55, l, 0.9], 0, { to: i % 2 ? P.fin2 : GOLD2 });
  // สันหลัง: ครีบทองแกมเขียวเรียงถี่ถึงปลายหาง
  { const S = [[0, 3.55, 2.62, 'neck2'], [0, 3.15, 2.3, 'neck2'], [0, 2.78, 1.95, 'neck'], [0, 2.62, 1.5, 'body']]; for (let i = 0; i < 11; i++) { const z = 1.1 - i * 0.36; S.push([0, 2.62 + 0.1 * Math.sin((z + 2.2) * 0.8), z, 'body']); } S.forEach(([x, y, z, b], i) => inlay(R, b, GEO.kanok, i % 2 ? P.fin : P.gold, [x, y - 0.06, z], [1, 0, 0], [0, 0.9, -0.62], [0.5, i % 2 ? 0.42 : 0.62, 0.7], 0, { to: i % 2 ? P.fin2 : GOLD2 }));
    for (let i = 0; i < nT; i++) for (const o of [0.2, -0.28]) { const r = lerp(0.64, 0.17, Math.pow(i / 7, 0.85)), y = lerp(Ty[i], Ty[Math.min(7, i + 1)], o < 0 ? 0.3 : 0), up = i > 5; inlay(R, 'tail' + (i + 1), GEO.kanok, o > 0 ? P.gold : P.fin, up ? [0, y, Tz[i] - r * 0.85] : [0, y + r * 0.92, Tz[i] + o], [1, 0, 0], up ? [0, 0.5, -0.9] : [0, 0.85, -0.65], [0.46, lerp(0.56, 0.4, i / 7), 0.6], 0, { to: o > 0 ? GOLD2 : P.fin2 }); }
    // ปลายหางเปลวทอง
    for (const [a, l] of [[0.1, 1.5], [0.75, 1.15], [-0.6, 1.1], [1.35, 0.8]]) inlay(R, 'tail8', GEO.kanok, P.gold, [0, 2.55, -7.95], [1, 0, 0], [0, Math.cos(a), Math.sin(a) + 0.15], [l * 0.7, l, 0.9]); inlay(R, 'tail8', GEO.ring, GOLD, [0, 2.4, -8.05], [0, 1, 0.12], [0, 0, 1], [0.17, 0.17, 0.3]); }
  // กรองคอทองรอบอก
  for (const [y, z, rx, ry, t] of [[2.25, 2.3, 0.86, 0.86, 0.75], [2.42, 2.44, 0.79, 0.8, 0.8]]) R.add(GEO.ring, GOLD, { bone: 'neck', p: [0, y - 2.0, z - 2.1], s: [rx, ry, 1.3], r: [-t, 0, 0], to: GOLD2 }); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3, x = Math.sin(a) * 0.84; inlay(R, 'neck', GEO.kanok, GOLD, [x, 1.72 + (1 - Math.cos(a)) * 0.8, 2.86 - (1 - Math.cos(a)) * 0.75], [x * 0.8, -0.35, 1], [x * 0.3, -1, -0.3], [0.3 * (i < 4 ? -1 : 1), 0.46 - Math.abs(i - 4) * 0.03, 0.4]); } chor(R, 'neck', [0, 1.82, 2.93], [0, -0.35, 1], [0, 1, 0.35], 0.46, 1, 5, '#2fd08a');
  // ขาจระเข้กล้ามแน่น เล็บคม
  for (const s of [1, -1]) {
    const f = s > 0 ? 'l' : 'r', L = { glow: 2, seg: 12, sub: 4, paint: scut };
    legChain(R, 'f' + f, s, [[0.85, 1.6, 1.4], [1.45, 1.08, 1.2], [1.5, 0.34, 1.55]], [0.48, 0.31, 0.21], P.body, L); legChain(R, 'b' + f, s, [[0.8, 1.55, -1.65], [1.45, 1.12, -1.4], [1.5, 0.34, -1.75]], [0.54, 0.35, 0.22], P.body, L);
    R.add(GEO.ball, P.body, { bone: 'f' + f + 1, p: [0.25 * s, -0.12, 0], s: [0.46, 0.52, 0.5], glow: 2, paint: scut }); R.add(GEO.ball, P.body, { bone: 'b' + f + 1, p: [0.28 * s, -0.08, 0.08], s: [0.52, 0.56, 0.64], glow: 2, paint: scut });
    for (const q of ['f', 'b']) { const b = q + f + 3, a = R.abs[b]; for (let i = 0; i < 4; i++) { const an = (i - 1.5) * 0.42 + 0.15 * s, x = Math.sin(an), z = Math.cos(an); R.loft([[a[0], 0.2, a[2] + 0.02, 0.15, 0.13], [a[0] + x * 0.32, 0.17, a[2] + z * 0.36, 0.095, 0.095], [a[0] + x * 0.52, 0.09, a[2] + z * 0.6, 0.07, 0.07]], [b], P.body, { seg: 7, glow: 2 }); R.add(GEO.spike, IVORY, { bone: b, p: [x * 0.52, 0.1 - a[1], z * 0.6], s: [0.05, 0.27, 0.05], r: [PI / 2 + 0.35, 0, -an], ord: 'YXZ' }); }
      inlay(R, b, GEO.ring, GOLD, [a[0], a[1] + 0.13, a[2] - 0.05], [0, 1, -0.2], [0, 0, 1], [0.23, 0.23, 0.4]); for (let i = 0; i < 4; i++) { const n = (i - 1.5) * 0.7 + (s > 0 ? PI / 2 : -PI / 2); inlay(R, b, GEO.kanok, GOLD, [a[0] + Math.sin(n) * 0.23, a[1] + 0.14, a[2] - 0.05 + Math.cos(n) * 0.23], [Math.sin(n), 0.2, Math.cos(n)], [0, 1, 0], [0.26, 0.44, 0.36]); } blade(R, q + f + 2, [0.05 * s, 0.12, -0.2], 0.66, 0.9, 1.15, -0.5 * s, P.fin, P.fin2); }
  }
  return R;
}
