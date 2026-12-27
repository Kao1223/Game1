'use strict';
// ───────── ปั้นอสูรหิมพานต์ทั้งสี่ (หันหน้าไปทาง +z เท้าอยู่ที่ y=0) ─────────

// กนกชี้ออกจากแกนลำตัว: phi = มุมรอบคอ, tilt = เอนไปด้านหลัง
function blade(R, bone, p, len, wide, tilt, phi, c, to, o = {}) {
  R.add(GEO.kranok, c, { bone, p, s: [len * wide, len, 0.5], r: [-tilt, PI / 2 - (o.twist || 0) * Math.sign(phi), phi], ord: 'ZXY', to, ...o });
}
function eye(R, bone, x, y, z, r, iris, lid) {
  for (const s of [1, -1]) {
    R.add(GEO.lowball, '#ffe9b8', { bone, p: [x * s, y, z], s: [r * 0.7, r * 0.74, r * 1.05], glow: 0.3 });
    R.add(GEO.lowball, iris, { bone, p: [(x + r * 0.36) * s, y - r * 0.05, z + r * 0.35], s: [r * 0.44, r * 0.6, r * 0.66], glow: 1 });
    R.add(GEO.lowball, '#1a0508', { bone, p: [(x + r * 0.62) * s, y - r * 0.05, z + r * 0.5], s: [r * 0.24, r * 0.52, r * 0.2] });
    R.add(GEO.ball, lid, { bone, p: [(x + r * 0.05) * s, y + r * 0.8, z + r * 0.05], s: [r * 1.0, r * 0.5, r * 1.6], r: [0.5, 0.15 * s, -0.15 * s] });
  }
}
function legChain(R, key, s, pts, radii, color, o = {}) {
  const names = [key + 1, key + 2, key + 3];
  names.forEach((n, i) => R.bone(n, i ? names[i - 1] : 'body', pts[i][0] * s, pts[i][1], pts[i][2]));
  const L = pts.map((p, i) => [p[0] * s, p[1], p[2], radii[i], radii[i]]);
  R.loft(L, names, color, { up: [0, 0, 1], seg: 9, ...o });
  return names;
}
function paw(R, bone, dx, y, dz, r, c, claw, n = 3) {
  const a = R.abs[bone];
  R.add(GEO.ball, c, { bone, p: [dx, y - a[1] + r * 0.55, dz], s: [r, r * 0.62, r * 1.25] });
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    R.add(GEO.lowball, c, { bone, p: [dx + t * r * 1.3, y - a[1] + r * 0.4, dz + r * 1.05], s: r * 0.4 });
    R.add(GEO.spike, claw, { bone, p: [dx + t * r * 1.4, y - a[1] + r * 0.32, dz + r * 1.3], s: [r * 0.17, r * 0.6, r * 0.17], r: [PI / 2 + 0.35, 0, 0] });
  }
}
const GOLD = '#e8b13a', GOLD2 = '#ffe08a', IVORY = '#fbf0d2';

// ── คชสีห์ / กาฬสีหะ: ตัวสิงห์สี่ขา ──
function buildLion(k) {
  const R = new Rig(), P = k.pal, trunked = k.face === 'gaja';
  R.bone('body', null, 0, 2.5, 0);
  R.bone('neck', 'body', 0, 3.0, 1.6);
  R.bone('head', 'neck', 0, 3.75, 2.75);
  R.bone('jaw', 'head', 0, 3.4, 2.95);
  if (trunked) {
    R.bone('trunk1', 'head', 0, 3.6, 3.7); R.bone('trunk2', 'trunk1', 0, 3.0, 4.15);
    R.bone('trunk3', 'trunk2', 0, 2.3, 4.25); R.bone('trunk4', 'trunk3', 0, 1.7, 4.15);
  }
  R.bone('hornL', 'head', 0.45, 3.4, 3.4); R.bone('hornR', 'head', -0.45, 3.4, 3.4);
  const T = [[0, 2.85, -2.0], [0, 3.0, -2.7], [0, 3.4, -3.25], [0, 4.0, -3.55], [0, 4.7, -3.5]];
  T.forEach((p, i) => R.bone('tail' + (i + 1), i ? 'tail' + i : 'body', ...p));

  R.loft([[0, 2.7, -2.35, 0.45, 0.5], [0, 2.65, -1.9, 0.92, 0.98], [0, 2.52, -1.0, 0.92, 0.98], [0, 2.45, 0, 0.9, 0.95], [0, 2.55, 0.95, 1.16, 1.22], [0, 2.9, 1.7, 1.02, 1.15], [0, 3.35, 2.3, 0.78, 0.88], [0, 3.7, 2.8, 0.66, 0.7]],
    ['body', 'neck', 'head'], P.body, { belly: P.belly, seg: 16, glow: 2 });
  // หัว
  R.add(GEO.ball, P.body, { bone: 'head', p: [0, 0.1, 0.25], s: [0.74, 0.74, 0.84], glow: 2 });
  R.add(GEO.ball, P.body, { bone: 'head', p: [0, 0.38, 0.45], s: [0.5, 0.4, 0.5] });
  for (const s of [1, -1]) {
    R.add(GEO.ball, P.body, { bone: 'head', p: [0.36 * s, 0.02, 0.72], s: [0.34, 0.34, 0.4] });
    blade(R, 'head', [0.34 * s, 0.34, 0.85], 0.62, 0.8, 1.1, -0.75 * s, P.mane, P.mane2);
  }
  eye(R, 'head', 0.5, 0.22, 0.84, 0.19, k.eye, P.body);
  if (trunked) {
    R.loft([[0, 3.72, 3.35, 0.42, 0.42], [0, 3.58, 3.75, 0.36, 0.36], [0, 3.0, 4.15, 0.28, 0.28], [0, 2.3, 4.25, 0.22, 0.22], [0, 1.7, 4.15, 0.18, 0.18], [0, 1.32, 4.35, 0.15, 0.15], [0, 1.28, 4.62, 0.16, 0.16]],
      ['head', 'trunk1', 'trunk2', 'trunk3', 'trunk4'], P.body, { up: [1, 0, 0], seg: 10, belly: P.belly, bellyY: -0.6, paint: (v, n, c, t) => { if (t !== undefined && Math.sin(t * 60) > 0.72) c.multiplyScalar(0.8); } });
    for (const s of [1, -1]) {
      R.add(GEO.ball, P.body, { bone: 'head', p: [0.86 * s, 0.12, 0.0], s: [0.16, 0.62, 0.5], r: [0, -0.5 * s, 0.35 * s] });
      R.add(GEO.ball, P.belly, { bone: 'head', p: [0.92 * s, 0.1, 0.08], s: [0.1, 0.46, 0.36], r: [0, -0.5 * s, 0.35 * s] });
    }
    R.add(GEO.ball, P.belly, { bone: 'jaw', p: [0, -0.08, 0.42], s: [0.38, 0.17, 0.52] });
  } else {
    R.add(GEO.ball, P.body, { bone: 'head', p: [0, -0.06, 0.95], s: [0.46, 0.36, 0.52] });
    R.add(GEO.ball, '#120a0e', { bone: 'head', p: [0, 0.14, 1.4], s: [0.2, 0.13, 0.13] });
    R.add(GEO.ball, P.belly, { bone: 'jaw', p: [0, -0.05, 0.6], s: [0.38, 0.17, 0.62] });
    blade(R, 'jaw', [0, -0.15, 0.95], 0.7, 0.8, 0.3, PI, P.mane, P.mane2, { glow: k.fire ? 0.8 : 0 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        R.add(GEO.spike, IVORY, { bone: 'head', p: [(0.34 - i * 0.03) * s, -0.24, 0.72 + i * 0.2], s: [0.06, i === 2 ? 0.36 : 0.2, 0.06], r: [PI, 0, 0] });
        R.add(GEO.spike, IVORY, { bone: 'jaw', p: [(0.3 - i * 0.03) * s, 0.06, 0.55 + i * 0.18], s: [0.05, 0.17, 0.05] });
      }
      R.add(GEO.cone, P.body, { bone: 'head', p: [0.55 * s, 0.6, 0.05], s: [0.22, 0.55, 0.12], r: [-0.2, 0, -0.5 * s] });
    }
  }
  // งา / เขา
  for (const s of [1, -1]) {
    const b = s > 0 ? 'hornL' : 'hornR';
    if (trunked) R.loft([[0.42 * s, 3.42, 3.35, 0.19, 0.19], [0.6 * s, 3.15, 3.95, 0.17, 0.17], [0.62 * s, 3.1, 4.6, 0.12, 0.12], [0.46 * s, 3.42, 5.15, 0.03, 0.03]], [b], IVORY, { seg: 8, to: '#fffaf0' });
    else R.loft([[0.38 * s, 4.25, 3.0, 0.2, 0.2], [0.75 * s, 4.7, 2.7, 0.18, 0.18], [0.95 * s, 5.2, 2.75, 0.12, 0.12], [0.85 * s, 5.75, 3.15, 0.03, 0.03]], [b], '#3b2228', { up: [0, 0, 1], seg: 8, to: '#ff6a1f', glow: 0.35 });
    if (trunked) R.add(GEO.torus, GOLD, { bone: b, p: [0.1 * s, -0.17, 0.38], s: 0.2, r: [0.25, 0.15 * s, 0] });
  }
  // แผงคอลายกนก
  const rings = [['neck', 0, 0.95, 9, 1.35], ['neck', 0.35, 0.92, 9, 1.25], ['neck', 0.72, 0.8, 8, 1.1], ['head', -0.15, 0.62, 7, 0.95]];
  rings.forEach(([bone, dz, rad, n, len], ri) => {
    for (let i = 0; i < n; i++) {
      const phi = lerp(-2.35, 2.35, i / (n - 1)) + (ri % 2 ? 0.12 : 0), up = Math.cos(phi) * 0.5 + 0.5;
      const cy = bone === 'neck' ? 0.02 + dz * 0.62 : 0.05;
      blade(R, bone, [-Math.sin(phi) * rad * 0.86, cy + Math.cos(phi) * rad * 0.86, dz], len * (0.7 + up * 0.45), 0.95, 0.75, phi, ri % 2 ? P.mane2 : P.mane, ri % 2 ? P.mane3 : P.mane2, { glow: k.fire ? 0.75 : 0, twist: Math.min(1, Math.abs(Math.sin(phi))) * 1.0 });
    }
  });
  for (let i = 0; i < 5; i++) blade(R, 'body', [0, 0.92 - i * 0.02, 0.9 - i * 0.68], 0.62 - i * 0.06, 0.9, 0.85, 0, P.mane, P.mane2, { glow: k.fire ? 0.7 : 0 });
  // หาง พู่กนก
  R.loft([[0, 2.8, -1.8, 0.3, 0.3], ...T.map((p, i) => [p[0], p[1], p[2], 0.24 - i * 0.025, 0.24 - i * 0.025]), [0, 5.1, -3.2, 0.1, 0.1]], ['body', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'], P.body, { up: [1, 0, 0], seg: 8 });
  for (let i = 0; i < 6; i++) blade(R, 'tail5', [0, -0.15 + (i % 3) * 0.12, 0], 1.25 - (i % 3) * 0.15, 0.85, 0.35 - i * 0.3 + 0.4, (i % 2 ? 0.4 : -0.4) * (i / 5), i % 2 ? P.mane2 : P.mane, P.mane3, { glow: k.fire ? 0.85 : 0 });
  // ขา
  for (const s of [1, -1]) {
    const f = s > 0 ? 'l' : 'r';
    legChain(R, 'f' + f, s, [[0.82, 2.5, 1.3], [0.98, 1.35, 1.1], [0.98, 0.45, 1.25]], [0.6, 0.36, 0.3], P.body, { glow: 2 });
    legChain(R, 'b' + f, s, [[0.72, 2.5, -1.45], [0.98, 1.45, -1.05], [0.98, 0.65, -1.75]], [0.76, 0.42, 0.24], P.body, { glow: 2 });
    R.add(GEO.ball, P.body, { bone: 'f' + f + 1, p: [0.1 * s, -0.05, 0], s: [0.5, 0.85, 0.65], glow: 2 });
    R.add(GEO.ball, P.body, { bone: 'b' + f + 1, p: [0.08 * s, -0.05, 0.0], s: [0.52, 0.95, 0.8], glow: 2 });
    R.loft([[0.98 * s, 0.7, -1.72, 0.24, 0.24], [0.98 * s, 0.25, -1.5, 0.24, 0.2]], ['b' + f + 3], P.body, { up: [0, 0, 1], seg: 8 });
    paw(R, 'f' + f + 3, 0, 0, 0.15, 0.42, P.sock, IVORY);
    paw(R, 'b' + f + 3, 0, 0, 0.35, 0.4, P.sock, IVORY);
    R.add(GEO.torus, k.fire ? '#ff7a22' : GOLD, { bone: 'f' + f + 3, p: [0, 0.18, -0.02], s: [0.33, 0.33, 0.6], r: [PI / 2, 0, 0], glow: k.fire ? 0.9 : 0 });
    R.add(GEO.torus, k.fire ? '#ff7a22' : GOLD, { bone: 'b' + f + 3, p: [0, 0.12, 0], s: [0.27, 0.27, 0.6], r: [PI / 2, 0, 0], glow: k.fire ? 0.9 : 0 });
    blade(R, 'f' + f + 2, [0.12 * s, 0.05, -0.28], 0.75, 0.9, 1.3, -0.3 * s, P.mane, P.mane2, { glow: k.fire ? 0.7 : 0 });
    blade(R, 'b' + f + 3, [0.05 * s, 0.1, -0.18], 0.62, 0.9, 1.1, -0.2 * s, P.mane, P.mane2, { glow: k.fire ? 0.7 : 0 });
  }
  // สังวาลและยอดมงกุฎทอง
  if (!k.fire) {
    R.add(GEO.torus, GOLD, { bone: 'body', p: [0, 0.12, 0.35], s: [1.08, 1.1, 0.8], r: [0.1, 0, 0], to: GOLD2 });
    R.add(GEO.ball, '#c4242f', { bone: 'body', p: [0, 1.22, 0.42], s: [0.2, 0.14, 0.2] });
  }
  R.add(GEO.cone, k.fire ? '#ff8a2a' : GOLD, { bone: 'head', p: [0, 0.68, 0.45], s: [0.26, 0.6, 0.26], r: [-0.35, 0, 0], to: k.fire ? '#ffe27a' : GOLD2, glow: k.fire ? 0.8 : 0 });
  R.add(GEO.lowball, k.fire ? '#ffd55a' : '#c4242f', { bone: 'head', p: [0, 0.52, 0.92], s: [0.13, 0.17, 0.1], glow: 0.5 });
  return R;
}

// ── หัสดีลิงค์: นกยักษ์หัวช้าง ──
function buildHatsa(k) {
  const R = new Rig(), P = k.pal;
  R.bone('body', null, 0, 3.4, 0);
  R.bone('neck', 'body', 0, 4.1, 1.1);
  R.bone('neck2', 'neck', 0, 5.0, 1.75);
  R.bone('head', 'neck2', 0, 5.75, 2.15);
  R.bone('jaw', 'head', 0, 5.4, 2.45);
  [[5.55, 3.05], [4.95, 3.5], [4.3, 3.6], [3.7, 3.5]].forEach(([y, z], i) => R.bone('trunk' + (i + 1), i ? 'trunk' + i : 'head', 0, y, z));
  R.bone('hornL', 'head', 0.38, 5.4, 2.85); R.bone('hornR', 'head', -0.38, 5.4, 2.85);
  for (let i = 0; i < 4; i++) R.bone('tail' + (i + 1), i ? 'tail' + i : 'body', 0, 3.5 + i * 0.22, -1.5 - i * 1.0);
  R.loft([[0, 3.55, -1.9, 0.4, 0.4], [0, 3.45, -1.2, 0.9, 0.88], [0, 3.35, -0.2, 1.15, 1.15], [0, 3.6, 0.8, 1.05, 1.12], [0, 4.25, 1.35, 0.68, 0.74], [0, 5.0, 1.75, 0.5, 0.52], [0, 5.6, 2.05, 0.48, 0.5]],
    ['body', 'neck', 'neck2', 'head'], P.body, { belly: P.belly, seg: 15, glow: 2 });
  // หัวช้าง
  R.add(GEO.ball, P.skin, { bone: 'head', p: [0, 0.08, 0.28], s: [0.66, 0.68, 0.74] });
  R.add(GEO.ball, P.skin, { bone: 'head', p: [0.2, 0.42, 0.25], s: [0.36, 0.34, 0.42] });
  R.add(GEO.ball, P.skin, { bone: 'head', p: [-0.2, 0.42, 0.25], s: [0.36, 0.34, 0.42] });
  R.loft([[0, 5.75, 2.75, 0.4, 0.4], [0, 5.5, 3.1, 0.33, 0.33], [0, 4.95, 3.5, 0.26, 0.26], [0, 4.3, 3.6, 0.21, 0.21], [0, 3.7, 3.5, 0.17, 0.17], [0, 3.35, 3.7, 0.14, 0.14], [0, 3.32, 3.92, 0.15, 0.15]],
    ['head', 'trunk1', 'trunk2', 'trunk3', 'trunk4'], P.skin, { up: [1, 0, 0], seg: 10, paint: (v, n, c, t) => { if (t !== undefined && Math.sin(t * 60) > 0.72) c.multiplyScalar(0.8); } });
  R.add(GEO.ball, P.skin, { bone: 'jaw', p: [0, -0.02, 0.3], s: [0.3, 0.14, 0.4] });
  for (const s of [1, -1]) {
    const h = s > 0 ? 'hornL' : 'hornR';
    R.loft([[0.34 * s, 5.42, 2.8, 0.15, 0.15], [0.5 * s, 5.15, 3.3, 0.13, 0.13], [0.52 * s, 5.12, 3.85, 0.09, 0.09], [0.4 * s, 5.4, 4.35, 0.02, 0.02]], [h], IVORY, { seg: 8 });
    R.add(GEO.ball, P.skin, { bone: 'head', p: [0.78 * s, 0.1, 0.08], s: [0.13, 0.62, 0.52], r: [0, -0.5 * s, 0.35 * s] });
    R.add(GEO.ball, P.wing3, { bone: 'head', p: [0.85 * s, 0.08, 0.16], s: [0.08, 0.45, 0.36], r: [0, -0.5 * s, 0.35 * s] });
    for (let i = 0; i < 3; i++) blade(R, 'neck2', [0.4 * s, 0.35 - i * 0.35, -0.1 - i * 0.12], 0.8, 0.9, 1.0, (-0.9 - i * 0.25) * s, P.wing, P.wing2, { twist: 1 });
  }
  eye(R, 'head', 0.52, 0.2, 0.66, 0.17, k.eye, P.skin);
  // มงกุฎ
  R.add(GEO.torus, GOLD, { bone: 'head', p: [0, 0.62, 0.2], s: [0.4, 0.42, 0.7], r: [PI / 2 - 0.15, 0, 0] });
  R.add(GEO.cone, GOLD, { bone: 'head', p: [0, 0.62, 0.18], s: [0.34, 0.5, 0.34], r: [-0.15, 0, 0], to: GOLD2 });
  R.add(GEO.cone, GOLD, { bone: 'head', p: [0, 0.98, 0.12], s: [0.17, 0.75, 0.17], r: [-0.15, 0, 0], to: GOLD2 });
  R.add(GEO.lowball, '#c4242f', { bone: 'head', p: [0, 0.62, 0.62], s: [0.1, 0.14, 0.08], glow: 0.4 });
  for (let i = 0; i < 4; i++) blade(R, i < 2 ? 'neck2' : 'neck', [0, i < 2 ? 0.5 - i * 0.45 : 0.75 - (i - 2) * 0.35, -0.45 - (i % 2) * 0.12], 0.85, 0.9, 0.9, 0, i % 2 ? P.wing2 : P.wing, P.wing3);
  R.add(GEO.torus, GOLD, { bone: 'neck', p: [0, 0.2, 0.28], s: [0.72, 0.74, 0.9], r: [0.75, 0, 0], to: GOLD2 });
  // ปีก
  for (const s of [1, -1]) {
    const f = s > 0 ? 'L' : 'R', W = [[0.95, 4.0, 0.55], [2.75, 4.3, 0.7], [4.6, 4.2, 0.25]];
    W.forEach((p, i) => R.bone('wing' + f + (i + 1), i ? 'wing' + f + i : 'body', p[0] * s, p[1], p[2]));
    R.loft([[0.5 * s, 3.8, 0.5, 0.5, 0.42], [1.4 * s, 4.1, 0.6, 0.36, 0.3], [2.75 * s, 4.3, 0.7, 0.26, 0.24], [4.6 * s, 4.2, 0.25, 0.17, 0.16], [5.5 * s, 4.1, -0.15, 0.05, 0.05]], ['body', 'wing' + f + 1, 'wing' + f + 2, 'wing' + f + 3], P.wing, { up: [0, 1, 0], seg: 9 });
    const fe = (bone, dx, dz, len, ang, c, to, y = 0) => R.add(GEO.feather, c, { bone, p: [dx * s, y, dz], s: [len, 1.4, len * 0.62], r: [0, s > 0 ? ang : PI - ang, 0], to, jit: 0.02, paint: (v, n, cc) => { const a = R.abs[bone], d = Math.hypot(v.x - a[0] - dx * s, v.z - a[2] - dz) / len; if (d > 0.62) cc.lerp(C(P.wing3), smooth((d - 0.62) / 0.12)); } });
    for (let i = 0; i < 5; i++) fe('wing' + f + 1, 0.1 + i * 0.4, -0.1, 2.3 + i * 0.12, 1.5 - i * 0.04, i % 2 ? P.wing : P.wing2);
    for (let i = 0; i < 6; i++) fe('wing' + f + 2, 0.05 + i * 0.34, -0.1, 2.7 + i * 0.1, 1.38 - i * 0.09, i % 2 ? P.wing2 : P.wing, undefined, -0.03);
    for (let i = 0; i < 6; i++) fe('wing' + f + 3, i * 0.15, -0.08, 2.9 - i * 0.05, 0.98 - i * 0.17, i % 2 ? P.wing : P.wing2, undefined, 0.02);
    for (let i = 0; i < 5; i++) fe('wing' + f + 1, i * 0.4, 0.1, 1.3, 1.45, P.wing3, undefined, 0.14);
    for (let i = 0; i < 5; i++) fe('wing' + f + 2, i * 0.38, 0.1, 1.4, 1.3 - i * 0.08, P.wing3, undefined, 0.12);
    R.add(GEO.torus, GOLD, { bone: 'wing' + f + 2, p: [0, 0, 0], s: [0.28, 0.28, 0.6], r: [0, PI / 2, 0] });
  }
  // หางยาวแบบหงส์
  R.loft([[0, 3.5, -1.3, 0.5, 0.5], [0, 3.72, -2.5, 0.28, 0.28], [0, 3.95, -3.5, 0.14, 0.14], [0, 4.1, -4.4, 0.05, 0.05]], ['body', 'tail1', 'tail2', 'tail3'], P.body, { seg: 9 });
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - 0.5, b = 'tail' + (1 + (i % 3));
    blade(R, b, [t * 0.5, 0.05, -0.2], 3.2 - Math.abs(t) * 2.2 + (i % 2) * 0.3, 0.5, 1.45 - (i % 2) * 0.15, -t * 2.6, i % 2 ? P.wing : P.wing3, i % 2 ? '#4fd6b0' : GOLD2, { twist: 0.9 });
  }
  for (let i = 0; i < 3; i++) blade(R, 'tail4', [0, 0, 0.1], 2.1 - i * 0.3, 0.55, 1.3 - i * 0.25, (i - 1) * 0.5, P.wing3, GOLD2);
  // ขานก
  for (const s of [1, -1]) {
    const f = s > 0 ? 'l' : 'r';
    legChain(R, 'f' + f, s, [[0.62, 2.9, 0.1], [0.74, 1.75, 0.35], [0.74, 0.55, -0.1]], [0.52, 0.24, 0.17], P.leg);
    R.add(GEO.ball, P.body, { bone: 'f' + f + 1, p: [0.05 * s, -0.15, 0.05], s: [0.5, 0.95, 0.68], glow: 2 });
    R.loft([[0.74 * s, 0.6, -0.08, 0.16, 0.16], [0.74 * s, 0.16, 0.05, 0.18, 0.16]], ['f' + f + 3], P.leg, { up: [0, 0, 1], seg: 8 });
    R.add(GEO.torus, GOLD, { bone: 'f' + f + 3, p: [0, 0.2, 0], s: [0.21, 0.21, 0.8], r: [PI / 2, 0, 0] });
    for (const a of [-0.55, 0, 0.55, PI]) {
      const L = a === PI ? 0.5 : 0.85, sx = Math.sin(a), sz = Math.cos(a), o = R.abs['f' + f + 3];
      R.loft([[o[0], 0.16, o[2] + 0.12, 0.15, 0.13], [o[0] + sx * L * 0.6, 0.14, o[2] + 0.12 + sz * L * 0.6, 0.13, 0.12], [o[0] + sx * L, 0.1, o[2] + 0.12 + sz * L, 0.09, 0.08]], ['f' + f + 3], P.leg, { seg: 7 });
      R.add(GEO.spike, '#2b1a1a', { bone: 'f' + f + 3, p: [sx * L, -0.45, 0.12 + sz * L], s: [0.08, 0.42, 0.08], r: [PI / 2 + 0.4, 0, -a], ord: 'YXZ' });
    }
  }
  return R;
}

// ───────── แปลงช่องท่าทางเป็นการหมุนกระดูก ─────────
// ก้มเป็นบวก (หมุนแกน x), ขา: บวก = เหวี่ยงไปหลัง
const LEGS = ['fl', 'fr', 'bl', 'br'];
function poseBeast(R, p, d) {
  const b = R.b, g = k => p[k] || 0;
  const B = b.body, r0 = B.userData.rest;
  B.position.set(r0.x + g('bx'), r0.y + g('by'), r0.z + g('bz'));
  B.rotation.set(g('bp'), g('byaw'), g('br'), 'YXZ');
  const nk = b.neck2 ? 0.5 : 1;
  b.neck.rotation.set(g('np') * nk, g('ny') * nk, 0, 'YXZ');
  if (b.neck2) b.neck2.rotation.set(g('np') * nk, g('ny') * nk, 0, 'YXZ');
  b.head.rotation.set(g('hp'), g('hy'), g('hr'), 'YXZ');
  b.jaw.rotation.x = Math.max(0, g('jw'));
  for (let i = 1; b['trunk' + i]; i++) b['trunk' + i].rotation.set(g('tp') * 0.4 - g('tc') * 0.5 * (i > 1 ? 1.2 : 0.2), g('ty') * 0.35, 0);
  const n = R.nTail || (R.nTail = R.names.filter(s => s.startsWith('tail')).length);
  for (let i = 1; i <= n; i++) {
    const w = 5 / n;
    b['tail' + i].rotation.set(g('ta') * 0.3 * w + Math.sin(d.t * 1.7 - i * 0.7) * 0.05 * w, g('ts') * 0.34 * w + Math.sin(d.t * 1.3 - i * 0.6) * 0.09 * w, 0);
  }
  for (const L of LEGS) if (b[L + 1]) {
    b[L + 1].rotation.set(g('l' + L), 0, g('s' + L) * (L[1] === 'l' ? 1 : -1));
    b[L + 2].rotation.x = g('k' + L);
    b[L + 3].rotation.x = -(g('l' + L) + g('k' + L)) * 0.85 + g('a' + L);
  }
  if (b.wingL1) for (const [f, s] of [['L', 1], ['R', -1]]) {
    const o = clamp(g('wo'), 0, 1), fold = 1 - o, u = g('wf');
    b['wing' + f + 1].rotation.set(fold * 0.25, (fold * 1.15 + g('ws')) * s, (u - fold * 0.42) * s, 'YZX');
    b['wing' + f + 2].rotation.set(0, (fold * 0.32 + g('ws') * 0.5) * s, (u * 0.65 + fold * 0.1) * s, 'YZX');
    b['wing' + f + 3].rotation.set(0, (fold * 0.16 + g('ws') * 0.4) * s, (u * 0.6) * s, 'YZX');
  }
}

const BEAST_BUILD = { gaja: k => buildGaja(k), kala: buildLion, hera: k => buildHera(k), hatsa: buildHatsa };
const BEAST_LOOK = {
  gaja: { eye: '#8a4a1a', skin: [0, 0.66, 0], pal: { body: '#be9292', belly: '#dcc0b8', mane: '#a4626c', mane2: '#cd8f94', mane3: '#f6d0c8', sock: '#a98082' }, pat: [0, '#000000'], nrm: [['soil', 'fur'], [1.5, 0.26, 0, 0]] },
  hera: { eye: '#ffb02a', skin: [0.12, 0.34, 0], pal: { body: '#1f8055', spot: '#0d4a36', belly: '#e6e6a8', fin: '#17937c', fin2: '#8fe6c4', gold: '#cf9c34' }, pat: [2, '#12583f'], nrm: [['scales', 'fur'], [0.42, 1.15, 0, 0]] },
  hatsa: { eye: '#ffd23c', skin: [0, 0.66, 0], pal: { body: '#f6ead2', belly: '#fffaf0', skin: '#b9a7c4', wing: '#0e7f6c', wing2: '#17a58a', wing3: '#e8577a', leg: '#d99a3a' }, pat: [2, '#c9a77a'], nrm: [['scales', 'fur'], [0.24, 0.6, 0, 0]] },
  kala: { face: 'singha', fire: true, eye: '#ffd23c', skin: [0.3, 0.52, 0], pal: { body: '#2a2130', belly: '#4a2430', mane: '#c4200f', mane2: '#ff5a14', mane3: '#ffc23c', sock: '#17111c' }, pat: [3, '#ff6a1a'], nrm: [['soil', 'rock'], [0.3, 1.0, 1, 0]] },
};
const BEAST_CACHE = {}; let LOWPOLY = false; // เครื่องเบาใช้ทรงกลมและท่อที่เหลี่ยมน้อยลง
const SLIM = { ring: new THREE.TorusGeometry(1, 0.075, 3, 16), torus: new THREE.TorusGeometry(1, 0.16, 4, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 7, 1) };
function thinly(on, fn) { if (!on) return fn(); const old = { ...GEO }; Object.assign(GEO, SLIM, { ball: GEO.mid, lowball: GEO.tiny, kranok: GEO.kanok || GEO.kranok }); Rig.thin = 0.7; try { return fn(); } finally { Object.assign(GEO, old); Rig.thin = 1; } }
function buildBeast(id) {
  const k = BEAST_LOOK[id]; let T = BEAST_CACHE[id];
  if (!T) { // ปั้นครั้งเดียว ครั้งต่อไปใช้ geometry เดิมกับกระดูกชุดใหม่
    MATTER[k.pal.body] = MATTER[k.pal.belly] = k.skin; if (k.pal.sock && k.pal.mane3 && !k.fire) MATTER[k.pal.sock] = k.skin; if (k.pal.gold) MATTER[k.pal.gold] = [0.72, 0.3, 4]; if (k.pal.skin) MATTER[k.pal.skin] = [0, 0.7, 0];
    T = BEAST_CACHE[id] = thinly(LOWPOLY, () => BEAST_BUILD[id](k)); T.geo = T.geometry(true); T.P = T.N = T.K = T.O = T.G = T.M = T.F = T.SI = T.SW = null;
  }
  const R = new Rig(); for (const n of T.names) R.bone(n, T.parent[n], ...T.abs[n]); R.geo = T.geo; const u = charUniforms();
  u.uPat.value = k.pat[0]; u.uPatCol.value.copy(C(k.pat[1]));
  u.uNT.value = normalTexture(...k.nrm[0]); u.uNP.value.set(...k.nrm[1]);
  return R.build({ u, outline: 0.035, nmap: true });
}
