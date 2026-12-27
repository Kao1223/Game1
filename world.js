'use strict';
// ───────── ไบโอม โมเดลฉาก พืชพรรณแบบสตรีม และท้องฟ้า ─────────
const BIOMES = {
  forest: {
    name: 'ป่าหิมพานต์', sky: ['#2f8f9d', '#9fd6c2', '#fdeebf'], fog: '#c9e4c4', fogR: 1500, water: '#2f8f96', dens: 8.4, sun: ['#fff0cf', 0.98, 0.75, 0.62], hemi: ['#d8f0f2', '#5e6b3a', 0.62],
    ground: ['#5f8f3c', '#8bb04a', '#c7a866'], rock: '#8d8576', rock2: '#b9ae94', karst: ['#8c9c8c', '#4f8a55'], leaf: ['#2f7d46', '#5fae4a', '#a7c94c'], trunk: '#6b4630',
    tree: 'round', grass: ['#6aa83c', '#c4e05e'], amb: ['#ffd9e6', 'petal'], ruins: true,
  },
  swamp: {
    name: 'หนองมรกต', sky: ['#24505c', '#7fa88f', '#e6dfa8'], fog: '#a9bf97', fogR: 430, dens: 7.2, sun: ['#fbf0c4', 0.82, 0.9, 0.35], hemi: ['#cfe6d2', '#4a5236', 0.68],
    ground: ['#5a6b35', '#7f8a45', '#8a7748'], rock: '#6e7466', rock2: '#8f9a78', karst: ['#7c8f7e', '#4c7a58'], leaf: ['#3a6b45', '#5f8f4a', '#8fae50'], trunk: '#594634',
    tree: 'mangrove', grass: ['#6f9444', '#c2cc62'], water: '#2f7f78', amb: ['#e8ff9a', 'fly'],
  },
  cliff: {
    name: 'ผาลมโศก', sky: ['#4a3a78', '#e0708a', '#ffcf8a'], fog: '#f0b39a', fogR: 2200, water: '#3f7f96', dens: 4.6, sun: ['#ffd09a', 1.02, 0.42, -0.7], hemi: ['#ffd7d2', '#7a5a5a', 0.6],
    ground: ['#b08a4a', '#cfa860', '#a5785a'], rock: '#a07a6e', rock2: '#d0a08a', karst: ['#a87f86', '#b08a5e'], leaf: ['#b8452f', '#e07a35', '#f2ad4a'], trunk: '#5c3a34',
    tree: 'pine', grass: ['#cf9f48', '#ffdd80'], amb: ['#ffc07a', 'petal'], ruins: true,
  },
  ember: {
    name: 'ป่าเพลิงกัลป์', sky: ['#1a0b1e', '#5a1428', '#e0522a'], fog: '#5c1f28', fogR: 820, water: '#5a3342', dens: 4.4, sun: ['#ffc8a4', 0.92, 0.6, -0.4], hemi: ['#a486a8', '#6a3a30', 0.74],
    ground: ['#38343c', '#56494e', '#6e4034'], rock: '#37303a', rock2: '#71585a', karst: ['#3e2436', '#6e2a2a'], leaf: ['#8e2a1e', '#d8481e', '#ff9a3a'], trunk: '#2b1c24',
    tree: 'burnt', grass: ['#6a3038', '#c85a30'], amb: ['#ff8a3a', 'ember'],
  },
};

function cloudTexture(hexA, hexB) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'), r = rng(7);
  const blobs = [];
  for (let i = 0; i < 7; i++) { const t = i / 6; blobs.push([70 + t * 372, 172 - Math.sin(t * PI) * 62 - r() * 22, 40 + Math.sin(t * PI) * 34 + r() * 12]); }
  for (let i = 0; i < 5; i++) blobs.push([110 + i * 74, 178 - r() * 8, 34 + r() * 16]);
  g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = hexB;
  for (const [x, y, q] of blobs.sort((p, w) => p[1] - w[1])) { // ขดเมฆแบบจิตรกรรมฝาผนัง ก้อนหน้าทับก้อนหลัง
    g.fillStyle = hexB; g.beginPath(); g.arc(x, y, q + 5, 0, TAU); g.fill();
    g.fillStyle = hexA; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
    g.beginPath();
    for (let a = 0; a < 7.5; a += 0.2) { const k = q * (0.66 - a * 0.075); g.lineTo(x + Math.cos(a + 3.4) * k, y + Math.sin(a + 3.4) * k); }
    g.stroke();
  }
  g.globalCompositeOperation = 'destination-out';
  const f = g.createLinearGradient(0, 180, 0, 236); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = f; g.fillRect(0, 176, 512, 80);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}

function makeRock(B, seed, lo) {
  const R = new Rig(), r = rng(seed), geo = new THREE.IcosahedronGeometry(1, lo ? 1 : 4);
  const lump = (x, y, z, sx, sy, sz) => R.add(geo, B.rock, { p: [x, y, z], s: [sx, sy, sz], r: [r(), r() * 3, r() * 0.5], to: B.rock2, jit: 0.04, glow: 2, disp: lo ? 0 : 0.36 * sx, freq: 1.15 / sx, mat: [0, 0.78, 0], paint: (v, n, c) => { if (n.y > 0.55 && noise3(v.x * 1.4, v.y, v.z * 1.4 + seed) > 0.02) c.lerp(C(B.karst[1]), 0.75); } });
  lump(0, 0.8, 0, 1.6, 1.7, 1.4); lump(0.9, 0.4, 0.6, 1.0, 1.0, 0.9); lump(-0.9, 0.3, 0.3, 0.9, 0.8, 1.1);
  return R.geometry(false);
}
function makeKarst(B, seed, lo) {
  const R = new Rig(), r = rng(seed), h = 34 + r() * 26, pts = [];
  for (let i = 0; i <= 7; i++) { const t = i / 7; pts.push([(r() - 0.5) * 3, t * h - 4, (r() - 0.5) * 3, (11 - t * 6.5) * (0.8 + r() * 0.4), (11 - t * 6.5) * (0.8 + r() * 0.4)]); }
  R.loft(pts, [], B.karst[0], { up: [0, 0, 1], seg: lo ? 7 : 22, sub: lo ? 1 : 6, jit: 0.06, glow: 2, mat: [0, 0.8, 0], disp: lo ? 0 : 1.7, freq: 0.17, paint: (v, n, c) => { if (n.y > 0.25 || fbm(v.x * 0.22 + seed, v.y * 0.1 + v.z * 0.1, 3) > 0.11) c.lerp(C(B.karst[1]), 0.8); } });
  for (let i = 0; i < 5; i++) R.add(lo ? GEO.tiny : GEO.leafy, B.karst[1], { disp: lo ? 0 : 0.9, freq: 0.5, mat: [0, 0.75, 0], p: [(r() - 0.5) * 8, h - 4 + r() * 1.5, (r() - 0.5) * 8], s: [2.6 + r() * 1.6, 1.6 + r(), 2.6 + r() * 1.6], jit: 0.08 });
  return R.geometry(false);
}
function lotusGeo(open) {
  const R = new Rig();
  for (const [n, len, tilt, w] of [[8, 1.0, 1.05, 0.9], [7, 0.95, 0.65, 0.85], [5, 0.85, 0.25, 0.8]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU + tilt;
    R.add(GEO.ball, '#ff9ab8', { p: [Math.sin(a) * Math.sin(tilt * open) * len * 0.5, 0.25 + Math.cos(tilt * open) * len * 0.45, Math.cos(a) * Math.sin(tilt * open) * len * 0.5], s: [0.24 * w, len * 0.5, 0.09], r: [tilt * open, a, 0], ord: 'YXZ', to: '#ffe9ee', jit: 0.03 });
  }
  R.add(GEO.ball, '#ffd45a', { p: [0, 0.45, 0], s: [0.2, 0.16, 0.2] });
  return R.geometry(false);
}


function makePillar(B, h, top) {
  const G = new Rig(), st = B.rock2, st2 = B.rock;
  G.add(GEO.box, st2, { p: [0, 0.1, 0], s: [1.7, 0.9, 1.7], flat: true, glow: 2 }); G.add(GEO.box, st, { p: [0, 0.62, 0], s: [1.4, 0.3, 1.4], flat: true, glow: 2 });
  G.add(new THREE.CylinderGeometry(0.82, 1, 1, 8), st, { p: [0, h / 2 + 0.7, 0], s: [0.58, h, 0.58], to: st2, flat: true, glow: 2 });
  if (top) { G.add(GEO.box, st, { p: [0, h + 0.8, 0], s: [1.35, 0.3, 1.35], flat: true, glow: 2 }); G.add(GEO.ball, st, { p: [0, h + 1.2, 0], s: [0.5, 0.42, 0.5], glow: 2 }); for (let i = 0; i < 8; i++) G.add(GEO.kranok, st2, { p: [Math.sin(i * PI / 4) * 0.5, h + 0.95, Math.cos(i * PI / 4) * 0.5], s: [0.4, 0.55, 0.6], r: [0.35, i * PI / 4, 0], ord: 'YXZ' }); }
  else G.add(GEO.box, st2, { p: [0.15, h + 0.75, 0], s: [0.8, 0.3, 0.8], r: [0.2, 0.5, 0.25], flat: true, glow: 2 });
  return G.geometry(false);
}
// พืชพื้นล่าง เห็ด และผลึก: ปั้นจากกฎ + สุ่ม ไม่มีไฟล์โมเดล
function makePlant(kind, seed) {
  const R = new Rig(), r = rng(seed), leaf = (n, len, wid, tilt, c, to, y = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.5, t = tilt + (r() - 0.5) * 0.4; R.add(GEO.feather, c, { p: [0, y, 0], s: [len * (0.75 + r() * 0.4), 1, wid], r: [0, a, t], ord: 'YZX', to, jit: 0.06, mat: [0, 0.6, 0] }); } };
  if (kind === 'fern' || kind === 'fernR') { const c = kind === 'fern' ? ['#2c7338', '#a8d862'] : ['#4a1a24', '#e0622a'], c2 = C(c[1]); for (let i = 0; i < 11; i++) { const l = i < 7 ? 1.05 + r() * 0.35 : 0.6 + r() * 0.2; R.add(frond('nipa', 5), c[0], { p: [0, 0, 0], s: [l, l * 0.62, l * 1.5], r: [0, i * 2.4, i < 7 ? -0.1 : 0.45], ord: 'YZX', jit: 0.07, mat: [0, 0.6, 0], paint: (v, n, k) => k.lerp(c2, clamp(Math.hypot(v.x, v.z) * 0.75, 0, 1)) }); } }
  else if (kind.startsWith('bush')) { const c = { bush: ['#2f7d46', '#7fc04f', '#ffe9f2'], bushO: ['#7a5a2a', '#d8a848', '#ffe6a0'], bushA: ['#241820', '#6a3a40', '#ff8a3a'] }[kind]; for (let i = 0; i < 4; i++) { const a = i * 1.7, q = 0.5 + r() * 0.25; R.add(GEO.leaf2, c[0], { p: [Math.cos(a) * 0.4, 0.32 + r() * 0.2, Math.sin(a) * 0.4], s: [q, q * 0.8, q], to: c[1], disp: 0.2, freq: 3, mat: [0, 0.66, 0], jit: 0.07 }); } for (let i = 0; i < 7; i++) { const a = r() * TAU, d = 0.5 + r() * 0.3; R.add(GEO.tiny, c[2], { p: [Math.cos(a) * d, 0.5 + r() * 0.35, Math.sin(a) * d], s: 0.07 }); } }
  else if (kind.startsWith('flower')) { const c = { flowerA: ['#ff9ac2', '#ffe08a'], flowerB: ['#b8a4ff', '#fff2c4'], flowerC: ['#ffcf4a', '#c4582a'] }[kind]; for (let k = 0; k < 3; k++) { const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, h = 0.35 + r() * 0.35; R.add(GEO.cyl, '#4f9a4a', { p: [x, h / 2, z], s: [0.018, h, 0.018] }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; R.add(PETAL, c[0], { p: [x, h, z], s: [0.21, 0.2, 0.62], r: [0, -a, 0.3], ord: 'YZX', to: c[0], mat: [0, 0.5, 0] }); } R.add(GEO.blob, c[1], { p: [x, h + 0.03, z], s: [0.055, 0.04, 0.055] }); } leaf(4, 0.4, 0.5, 0.5, '#3f8a45', '#8fce5a'); }
  else if (kind === 'reed') { for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.7, h = 1.3 + r() * 0.9, l = (r() - 0.5) * 0.25; R.loft([[x, -0.3, z, 0.025, 0.025], [x + l * 0.4, h * 0.6, z, 0.02, 0.02], [x + l, h, z + l * 0.5, 0.008, 0.008]], [], '#6f8a3e', { up: [0, 0, 1], seg: 4, sub: 1, to: '#c8cc6a' }); if (i % 3 === 0) R.add(GEO.cyl, '#6a3d22', { p: [x + l * 0.85, h * 0.92, z + l * 0.4], s: [0.05, 0.26, 0.05], mat: [0, 0.85, 0] }); } }
  else if (kind === 'mush') { for (let i = 0; i < 5; i++) { const a = i * 1.35 + r(), d = i ? 0.22 + r() * 0.25 : 0, h = (i ? 0.22 : 0.5) + r() * 0.2, q = h * 0.62; R.add(GEO.taper, '#efe6d2', { p: [Math.cos(a) * d, h / 2, Math.sin(a) * d], s: [q * 0.3, h, q * 0.3], mat: [0, 0.5, 0] }); R.add(GEO.ball, '#1fae9a', { p: [Math.cos(a) * d, h, Math.sin(a) * d], s: [q, q * 0.6, q], to: '#8affdc', glow: 0.95, disp: 0.03, freq: 5 }); } }
  else { const e = kind === 'crysE', c = e ? ['#c8361a', '#ffb03a'] : ['#6a4ad8', '#d8c4ff']; for (let i = 0; i < 8; i++) { const a = i * 0.9 + r() * 0.4, t = i ? 0.35 + r() * 0.5 : 0.05, h = (i ? 0.6 : 1.5) + r() * 0.5; R.add(GEO.spike, c[0], { p: [Math.cos(a) * 0.12 * (i ? 1 : 0), -0.05, Math.sin(a) * 0.12 * (i ? 1 : 0)], s: [0.16, h, 0.16], r: [Math.sin(a) * t, 0, -Math.cos(a) * t], to: c[1], glow: 0.85, flat: true, mat: [0.1, 0.12, 0] }); } R.add(new THREE.IcosahedronGeometry(1, 2), '#5a4a5a', { p: [0, -0.02, 0], s: [0.5, 0.25, 0.45], glow: 2, disp: 0.12, freq: 3 }); }
  return R.geometry(false);
}
// ซุ้มประตูป่า: เสาคู่ คานโค้ง หลังคาซ้อนชั้น และช่อฟ้าลายกนก
function makeGate() {
  const G = new Rig(), a = '#a8322c', b = '#6e1f22', st = '#9a8f80';
  for (const s of [1, -1]) { G.add(GEO.box, st, { p: [2.6 * s, 0.1, 0], s: [1.2, 0.9, 1.2], mat: [0, 0.8, 2] }); G.loft([[2.6 * s, 0.4, 0, 0.36, 0.36], [2.6 * s, 2.2, 0, 0.3, 0.3], [2.55 * s, 4.1, 0, 0.27, 0.27]], [], a, { up: [0, 0, 1], seg: 12, mat: [0, 0.42, 2] }); for (const y of [0.75, 3.8]) G.add(GEO.torus, GOLD, { p: [2.6 * s, y, 0], s: [0.36, 0.36, 0.6], r: [PI / 2, 0, 0] }); }
  G.loft([[-3.7, 4.0, 0, 0.22, 0.26], [-2, 4.22, 0, 0.24, 0.3], [0, 4.4, 0, 0.26, 0.32], [2, 4.22, 0, 0.24, 0.3], [3.7, 4.0, 0, 0.22, 0.26]], [], b, { seg: 8, mat: [0, 0.4, 2] });
  for (let k = 0; k < 3; k++) { const y = 4.75 + k * 0.62, w = 3.3 - k * 0.95; for (const s of [1, -1]) { G.loft([[0, y + 0.95 - k * 0.12, 0, 0.09, 0.85 - k * 0.14], [w * 0.55 * s, y + 0.32, 0, 0.09, 0.82 - k * 0.14], [w * s, y, 0, 0.07, 0.75 - k * 0.14]], [], k % 2 ? '#c8622c' : '#2f7a4a', { up: [0, 0, 1], seg: 8, sub: 3, mat: [0, 0.35, 1] }); G.add(GEO.kranok, GOLD, { p: [w * s, y - 0.05, 0], s: [0.7 * s, 0.85, 0.7], r: [0, 0, -0.5 * s], to: GOLD2 }); } }
  G.add(GEO.cone, GOLD, { p: [0, 6.75, 0], s: [0.16, 1.5, 0.16], to: GOLD2 }); G.add(GEO.ball, '#ffcf6a', { p: [0, 3.72, 0], s: [0.22, 0.3, 0.22], glow: 0.9 }); G.add(GEO.cyl, GOLD, { p: [0, 4.08, 0], s: [0.03, 0.4, 0.03] });
  return G;
}
function makeNode(type) {
  const N = new Rig(), B = BIOMES.forest;
  if (type === 'herb') { for (let i = 0; i < 7; i++) { const a = i * 0.9; blade(N, null, [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], 0.75 - (i % 3) * 0.12, 0.6, 0.35, a, '#2f9a5a', '#c8f27a', { r: [0.3, a, 0], ord: 'YXZ' }); } for (let i = 0; i < 4; i++) N.add(GEO.lowball, '#ffd45a', { p: [Math.cos(i * 1.6) * 0.18, 0.6 + (i % 2) * 0.15, Math.sin(i * 1.6) * 0.18], s: 0.08, glow: 0.9 }); }
  else if (type === 'ore') { N.add(new THREE.IcosahedronGeometry(1, 0), B.rock, { p: [0, 0.25, 0], s: [0.75, 0.55, 0.65], flat: true, to: B.rock2, glow: 2 }); for (let i = 0; i < 6; i++) N.add(GEO.spike, '#5fd3e8', { p: [Math.cos(i * 1.05) * 0.3, 0.4, Math.sin(i * 1.05) * 0.3], s: [0.13, 0.7 - (i % 3) * 0.12, 0.13], r: [Math.sin(i * 1.05) * 0.5, 0, -Math.cos(i * 1.05) * 0.5], to: '#e8fcff', glow: 0.7, flat: true }); }
  else { N.add(GEO.box, '#8a4f28', { p: [0, 0.35, 0], s: [1.1, 0.6, 0.7], flat: true }); N.add(GEO.box, '#a8642f', { p: [0, 0.72, 0], s: [1.16, 0.18, 0.76], flat: true }); for (const s of [0.35, -0.35]) N.add(GEO.box, GOLD, { p: [s, 0.45, 0], s: [0.1, 0.84, 0.8] }); N.add(GEO.box, GOLD, { p: [0, 0.6, 0.38], s: [0.18, 0.2, 0.06] }); }
  return N;
}

// ───────── พืช หิน และของเก็บ: คำนวณซ้ำได้จาก seed ทีละช่อง 40 unit ─────────
const WOODS = BIO.map((_, b) => Object.keys(SPECIES).filter(k => SPECIES[k].b === b).map(k => ({ k, w: SPECIES[k].w, c: SPECIES[k].c, v: 0 })));
const CELL = 40, pick2 = (a, r) => a[r() * a.length | 0];
class Flora {
  constructor(low, group, env) {
    Object.assign(this, { low, group, R: low ? 230 : 380, FR: low ? 500 : 1050, nearR: low ? 32 : 48, KR: low ? 1500 : 2800, types: {}, O: { x: 0, z: 0 }, cells: new Map(), woods: new Map(), fq: [], fl: [], used: new Set(), list: [], ks: [] });
    const u = charUniforms(); u.uRim.value = 0; u.uNT.value = normalTexture('soil', 'rock'); u.uNP.value.set(0.34, 1.15, 0, 0.6);
    const u2 = charUniforms(); u2.uRim.value = 0;
    u.uSway.value = 0.0017; u2.uSway.value = 0.0017; const ur = charUniforms(); ur.uRim.value = 0; ur.uNT.value = u.uNT.value; ur.uNP.value.copy(u.uNP.value); const up = this.pu = charUniforms(); up.uRim.value = 0; up.uSway.value = 0.075; up.uNT.value = u.uNT.value; up.uNP.value.set(1.1, 0.8, 0, 0.35);
    this.mat = pbrMat(u, true, true); u2.uNT.value = u.uNT.value; u2.uNP.value.set(0.27, 1.1, 0, 1.0); const u3 = charUniforms(); u3.uRim.value = 0; u3.uNT.value = u.uNT.value; u3.uNP.value.set(0.13, 0.9, 0, 1.15); this.midM = pbrMat(u2, true, true); this.farM = pbrMat(u3, true); // ต้นไม้ไกลใช้ normal map ลายใหญ่ขึ้นตามระยะ จึงยังเห็นเป็นพุ่มใบ
     this.ink = outlineMat(0.045, '#2a161a', u.uSway); this.rockM = pbrMat(ur, true); this.rockI = outlineMat(0.045, '#2a161a'); this.plantM = pbrMat(up, true, true); this.plantI = outlineMat(0.012, '#2a161a', up.uSway);
    const uk = charUniforms(); uk.uRim.value = 0; uk.uNT.value = u.uNT.value; uk.uNP.value.set(0.1, 1.3, 0, 0.8); this.kMat = pbrMat(uk, true); this.kInk = outlineMat(0.16, '#2a161a');
    BIO.forEach((id, b) => {
      const B = BIOMES[id];
      for (const v of [0, 1]) { this.def(`k${b}${v}`, makeKarst(B, v ? 8 : 2), makeKarst(B, v ? 8 : 2, true), { cap: 16, midCap: 90, karst: true }); }
      this.def('r' + b, makeRock(B, 3), makeRock(B, 3, true), { cap: 80, midCap: 260, rock: true }); this.def('c' + b, makeCrag(B, 7 + b, 0), makeCrag(B, 7 + b, 1), { cap: 36, midCap: 170, rock: true, lod: makeCrag(B, 7 + b, 2), farCap: 420 });
    });
    for (const k in SPECIES) this.def(k, buildSpecies(k, 0), buildSpecies(k, 1), { cap: 110, midCap: low ? 420 : 800, lod: buildSpecies(k, 2), farCap: low ? 700 : 2200 });
    for (const b of [0, 1]) this.def('log' + b, makeLog(BIOMES[BIO[b]], 0), makeLog(BIOMES[BIO[b]], 1), { cap: 40, midCap: 120, rock: true });
    this.def('p0', makePillar(BIOMES.forest, 4.2, true), makePillar(BIOMES.forest, 4.2, true), { cap: 30, midCap: 60, rock: true }); this.def('p1', makePillar(BIOMES.cliff, 2.4, false), makePillar(BIOMES.cliff, 2.4, false), { cap: 30, midCap: 60, rock: true });
    this.def('herb', makeNode('herb').geometry(false), null, { cap: 40, plant: true }); this.def('ore', makeNode('ore').geometry(false), null, { cap: 40, rock: true });
    for (const k of ['fern', 'fernR', 'bush', 'bushA', 'bushO', 'flowerA', 'flowerB', 'flowerC', 'reed', 'mush', 'crysC', 'crysE']) this.def(k, makePlant(k, k.length * 7 + k.charCodeAt(4 % k.length)), null, { cap: low ? 150 : 460, plant: true, far: low ? 46 : 84, ink: !low && !['fern', 'fernR', 'reed'].includes(k) && !k.startsWith('flower') });
    const pr = new Rig(); pr.add(new THREE.CylinderGeometry(1, 0.9, 0.08, 14, 1, false, 0.25, TAU - 0.5), '#4f9a52', { to: '#8cc55e' }); this.def('pad', pr.geometry(false), null, { cap: 120 }); this.def('lotus', lotusGeo(1), null, { cap: 40 });
    this.grassInit(env);
  }
  def(name, geo, mid, { lod = null, farCap = 0, cap, midCap = 0, karst = false, rock = false, plant = false, far = 0, ink = true }) {
    const T = { cap, midCap, karst, far }, mk = (g, m, n, sh) => { const I = new THREE.InstancedMesh(g, m, n); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.frustumCulled = false; I.castShadow = I.receiveShadow = sh; I.count = 0; this.group.add(I); return I; };
    T.near = mk(geo, karst ? this.kMat : rock ? this.rockM : plant ? this.plantM : this.mat, cap, true); T.near.castShadow = !plant || ink; if (ink) { T.ink = mk(geo, karst ? this.kInk : rock ? this.rockI : plant ? this.plantI : this.ink, cap, false); T.ink.instanceMatrix = T.near.instanceMatrix; }
    if (mid) { T.mid = mk(mid, this.midM, midCap, false); T.mid.castShadow = !this.low; }
    if (lod) { T.lod = mk(lod, this.farM, farCap, false); T.farCap = farCap; }
    this.types[name] = T;
  }
  reset(isl) {
    this.isl = isl; this.cells.clear(); this.woods.clear(); this.fq = []; this.fl = []; this.fcam = null; this.used.clear(); this.key = null; this.kKey = null; this.gx = null; this.extra = new Map();
    const put = o => { const k = Math.floor(o.x / CELL) * 8192 + Math.floor(o.z / CELL); if (!this.extra.has(k)) this.extra.set(k, []); this.extra.get(k).push(o); }, r = rng(isl.seed + 77);
    for (const t of isl.lands) {
      // หินรอบลานไว้ล่อให้อสูรพุ่งชน
      for (const s of t.spots) { const a0 = r() * TAU; for (let i = 0; i < 5; i++) { const a = a0 + i * TAU / 5 + (r() - 0.5) * 0.5, d = 27 + r() * 11, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, k = 1 + r() * 0.35, pil = i === 4 && (t.b === 0 || t.b === 2); put(this.item(pil ? 'p' + (r() < 0.6 ? 0 : 1) : 'r' + t.b, x, isl.height(x, z), z, k, r() * TAU, pil ? 0.95 : 1.75 * k, true)); } }
      put({ x: t.camp.x + 4.6, z: t.camp.z + 2.2, r: 2, solid: true });
    }
  }
  solid(x, z, r, h = 0) { this.plant({ x, z, r, solid: true, big: h > 0, rh: h }); }
  plant(o) { const k = Math.floor(o.x / CELL) * 8192 + Math.floor(o.z / CELL); if (!this.extra.has(k)) this.extra.set(k, []); this.extra.get(k).push(o); }
  item(t, x, y, z, k, ry, r = 0, rock = false, y0 = -0.1) { const c = Math.cos(ry) * k, s = Math.sin(ry) * k; return { t, x, y: y + y0, z, r, rock, m: new Float32Array([c, 0, -s, 0, 0, k, 0, 0, s, 0, c, 0, 0, 0, 0, 1]) }; }
  // ต้นไม้และก้อนผาของช่องนี้ (แยกจากของชิ้นเล็ก เพราะต้องคิดไกลกว่ามากเพื่อให้เห็นป่าถึงเส้นขอบฟ้า)
  wood(cx, cz) {
    const key = cx * 8192 + cz, C0 = this.woods.get(key); if (C0) return C0;
    const I = this.isl, r = rng(I.seed ^ Math.imul(cx + 9000, 83492791) ^ Math.imul(cz + 9000, 2654435)), out = [], mx = (cx + 0.5) * CELL, mz = (cz + 0.5) * CELL, S = I.s; I.sample(mx, mz); this.woods.set(key, out);
    if (S.h < -4 || S.m > 0.4) return out;
    // ดงทึบสลับที่โล่ง และชนิดไม้เปลี่ยนตามดง
    const w = S.w.slice(), m = S.m, e = S.e, lava = S.l, wild = 0.5 + 1.75 * fbm(mx * 0.0052 + 20, mz * 0.0052, 3), clump = lerp(0.12, 2.0, smooth(wild)), grove = clamp(0.5 + 1.5 * fbm(mx * 0.0068 + 80, mz * 0.0068 + 40, 2), 0, 1), beach = e < 130; let D = 0; for (let b = 0; b < 4; b++) D += w[b] * BIOMES[BIO[b]].dens; D *= clump * (1 - m * 2.2) * (this.low ? 0.8 : 1); if (beach) D = 1.3;
    const pickB = () => { let q = r(); for (let b = 0; b < 4; b++) if ((q -= w[b]) < 0) return b; return 0; };
    const clear = (x, z, a, c, g) => !I.nearLand(x, z, a, Math.max(c, a > 20 ? 21 : c)) && !I.karstNear(x, z, 1.5) && !I.onRoad(x, z, 1.4) && out.every(o => Math.hypot(o.x - x, o.z - z) > Math.max(g, o.g || 3));
    // ก้อนผา: จับกลุ่มกัน เป็นแนวกำบังให้เส้นทางคดเคี้ยว
    const rocky = fbm(mx * 0.0085 + 150, mz * 0.0085 + 60, 2); if (!beach && r() < clamp(0.16 + rocky * 1.6, 0.03, 0.75) * (1 - 0.65 * w[1])) for (let i = 0, n = 1 + (r() * 2.4 | 0); i < n; i++) { const x = (cx + r()) * CELL, z = (cz + r()) * CELL, k = 0.55 + r() * r() * 1.15, h = I.height(x, z); if (h < 0.1 || I.slope(x, z) > 1.1 || !clear(x, z, 50 + 3 * k, 22, 5 * k + 1.5) || I.onRoad(x, z, 3.4 * k)) continue; const o = this.item('c' + pickB(), x, h, z, k, r() * TAU, 3.1 * k, true, -0.5); o.big = true; o.g = 3.6 * k + 1; o.rh = 6 * k; out.push(o); }
    for (let i = 0, n = D + r() | 0; i < n; i++) {
      const x = (cx + r()) * CELL, z = (cz + r()) * CELL, b = pickB(), h = I.height(x, z); let k; if (beach && e < 110) k = r() < 0.7 ? 'mapraw' : 'toei'; else { let T = 0; for (const s of WOODS[b]) T += s.v = s.w * (0.18 + 3 * Math.exp(-(((grove - s.c) / 0.2) ** 2))); let q = r() * T; for (const s of WOODS[b]) if ((q -= s.v) <= 0) { k = s.k; break; } k = k || WOODS[b][0].k; }
      const s = SPECIES[k]; if (h < (beach ? 0.35 : s.h || 0.3) || (s.hx && h > s.hx) || (lava > 0.05) || I.slope(x, z) > (s.s || 0.8) || !clear(x, z, 34, 14, s.g || 3)) continue;
      const o = this.item(k, x, h, z, 0.85 + r() * 0.75, r() * TAU, s.r); o.g = s.g || 3; out.push(o);
    }
    return out;
  }
  cell(cx, cz) {
    const key = cx * 8192 + cz, C0 = this.cells.get(key); if (C0) return C0;
    const I = this.isl, r = rng(I.seed ^ Math.imul(cx + 4000, 73856093) ^ Math.imul(cz + 7000, 19349663)), out = [...(this.extra.get(key) || []), ...this.wood(cx, cz)], mx = (cx + 0.5) * CELL, mz = (cz + 0.5) * CELL, S = I.s; I.sample(mx, mz);
    this.cells.set(key, out); if (S.h < -4 || S.m > 0.4) return out;
    const w = S.w.slice(), clump = clamp(1 + 2.2 * fbm(mx * 0.006 + 20, mz * 0.006, 3), 0.1, 2.2), beach = S.e < 130, lava = S.l;
    const pickB = () => { let q = r(); for (let b = 0; b < 4; b++) if ((q -= w[b]) < 0) return b; return 0; }, spot = () => [(cx + r()) * CELL, (cz + r()) * CELL];
    const clear = (x, z, a, c) => !I.nearLand(x, z, a, Math.max(c, a > 20 ? 21 : c)) && !I.karstNear(x, z, 1.5) && !I.onRoad(x, z, 1) && out.every(o => Math.hypot(o.x - x, o.z - z) > (o.big ? o.r + 2 : 3));
    if (r() < 0.45) { const [x, z] = spot(), b = pickB(), k = 0.8 + r() * 0.8, h = I.height(x, z); if (h > 0.2 && clear(x, z, 44, 16)) out.push(this.item('r' + b, x, h, z, k, r() * TAU, 1.7 * k, true)); }
    if (r() < 0.3 * (w[0] + w[1]) && !beach) { const [x, z] = spot(), h = I.height(x, z); if (h > 0 && I.slope(x, z) < 0.35 && clear(x, z, 40, 18)) out.push(this.item('log' + (w[1] > 0.5 ? 1 : 0), x, h, z, 0.8 + r() * 0.5, r() * TAU, 0.95, true)); }
    if (r() < 0.035 && (w[0] > 0.6 || w[2] > 0.6)) { const [x, z] = spot(), h = I.height(x, z); if (h > 0.8 && clear(x, z, 40, 16)) out.push(this.item('p' + (r() < 0.5 ? 0 : 1), x, h, z, 0.9 + r() * 0.4, r() * TAU, 0.95, true)); }
    for (const [type, p] of [['herb', 0.11], ['ore', 0.075]]) if (r() < p) { const [x, z] = spot(), h = I.height(x, z); if (h > 0.15 && I.slope(x, z) < 0.6 && lava < 0.05 && clear(x, z, 12, 12)) { const o = this.item(type, x, h, z, 1, r() * TAU, 0, false, 0); o.node = type; o.id = `${type}${key}`; out.push(o); } }
    // พืชพื้นล่าง เลือกชนิดตามไบโอม; เห็ดกับผลึกเป็นแหล่งแสงตอนกลางคืน
    const plants = out.plants = [], N = lava > 0.05 ? 0 : Math.round((this.low ? 15 : 42) * clamp(clump, 0.5, 1.5) * (beach ? 0.25 : 1) * (1 - S.m)), KIND = [['fern', 'bush', 'flowerA', 'flowerB', 'fern', 'flowerA'], ['reed', 'fern', 'reed', 'flowerB', 'fern'], ['flowerC', 'bushO', 'flowerC', 'flowerC'], ['fernR', 'bushA', 'crysE', 'fernR', 'bushA']];
    for (let i = 0; i < N; i++) { const [x, z] = spot(), b = pickB(), h = I.height(x, z), k = pick2(KIND[b], r); if (h < (k === 'reed' ? -0.5 : 0.12) || (k === 'reed' && h > 0.7) || I.nearLand(x, z, 0, 7) || I.karstNear(x, z, 0.5) || I.onRoad(x, z, 0)) continue; if (k !== 'reed' && I.slope(x, z) > 0.8) continue; const o = this.item(k, x, h, z, 0.75 + r() * 0.75, r() * TAU, 0, false, -0.03); if (k === 'crysE') { o.lamp = '#ff7a2a'; out.push(o); } else plants.push(o); }
    if (r() < 0.4 * (w[0] + w[1]) || r() < 0.22 * w[2]) { const c = w[2] > 0.5, [x0, z0] = spot(); for (let i = 0; i < 3; i++) { const x = x0 + (r() - 0.5) * 5, z = z0 + (r() - 0.5) * 5, h = I.height(x, z); if (h > 0.1 && I.slope(x, z) < 0.9 && !I.nearLand(x, z, 0, 8)) { const o = this.item(c ? 'crysC' : 'mush', x, h, z, 0.8 + r() * 0.8, r() * TAU, 0, false, -0.03); o.lamp = c ? '#b48aff' : '#5affd0'; out.push(o); } } }
    if (w[1] > 0.6 && !beach) for (let i = 0; i < 5; i++) { const [x, z] = spot(), h = I.height(x, z); if (h < -0.22) out.push(this.item(i === 4 ? 'lotus' : 'pad', x, 0, z, 0.5 + r() * 1.2, r() * TAU, 0, false, 0.04)); }
    return out;
  }
  // หญ้า: ตารางวนรอบตัวผู้เล่น คำนวณใหม่เฉพาะกอที่เพิ่งพ้นขอบ
  grassInit(env) {
    const tuft = new THREE.BufferGeometry(), tp = [], tn = [];
    for (let i = 0; i < 4; i++) { const a = i * 1.7, cx = Math.cos(a), sz = Math.sin(a), w = 0.045, h = 0.42 + (i % 2) * 0.2, l = 0.16; tp.push(cx * 0.08 - sz * w, 0, sz * 0.08 + cx * w, cx * 0.08 + sz * w, 0, sz * 0.08 - cx * w, cx * (0.08 + l), h, sz * (0.08 + l)); for (let q = 0; q < 3; q++) tn.push(0, 1, 0); }
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), O = this.Ou = { value: new THREE.Vector3() }; this.uEye = { value: new THREE.Vector3() }; this.gM = this.low ? 44 : 68; this.gS = this.low ? 1.7 : 1.45; const R = this.gM * this.gS / 2;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, env, { uO: O, uEye: this.uEye });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uO, uEye; uniform vec4 uPush[2];\n' + NOISE_GLSL)
        .replace('#include <begin_vertex>', `vec3 transformed = position; vec2 wp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]) + uO.xz; float ph = wp.x * 0.35 + wp.y * 0.28, gust = texture2D(uN, wp / 70.0 - uT * vec2(0.03, 0.017)).r;
          transformed.xz += (vec2(sin(uT * 1.9 + ph), cos(uT * 1.5 + ph)) * 0.1 + vec2(0.5, 0.28) * gust * gust) * position.y;
          for (int i = 0; i < 2; i++) { vec2 e = wp - uPush[i].xz; float l = length(e), f = 1.0 - smoothstep(uPush[i].w * 0.35, uPush[i].w, l); transformed.xz += e / max(l, 0.05) * f * position.y * 1.1; transformed.y *= 1.0 - 0.55 * f; }   // ลู่ออกจากตัวพรานและอสูร
          transformed *= 1.0 - smoothstep(0.7, 0.98, distance(wp, uEye.xz) / ${R.toFixed(1)});   // เล็กลงก่อนถึงขอบ ไม่เหลือเส้นบางกว่าพิกเซลให้กะพริบ`)
        .replace('#include <color_vertex>', `#include <color_vertex>
          vColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.8, 0.9), cloudShade(vec2(instanceMatrix[3][0], instanceMatrix[3][2]) + uO.xz));`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
    };
    const n = this.gM * this.gM; this.grass = new THREE.InstancedMesh(tuft, m, n); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.grass.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.gc = new Int32Array(n * 2).fill(1e9); this.gRad = R; this.group.add(this.grass);
    this.gCol = BIO.map(b => BIOMES[b].grass.map(c => C(c)));
  }
  grassUpdate(f, all) {
    const { gM: M, gS: S, isl } = this, cx = Math.floor(f.x / S), cz = Math.floor(f.z / S), O = this.O; if (!all && cx === this.gx && cz === this.gz) return; this.gx = cx; this.gz = cz;
    const A = this.grass.instanceMatrix.array, K = this.grass.instanceColor.array, h2 = M >> 1; let ch = false;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const x = cx - h2 + ((i - (cx - h2)) % M + M) % M, z = cz - h2 + ((j - (cz - h2)) % M + M) % M, q = j * M + i; if (!all && this.gc[q * 2] === x && this.gc[q * 2 + 1] === z) continue; this.gc[q * 2] = x; this.gc[q * 2 + 1] = z; ch = true;
      const a = NP[(x & 255) + NP[z & 255]], b = NP[(x + 71 & 255) + NP[z + 13 & 255]], c = NP[a + b & 255], wx = (x + a / 255) * S, wz = (z + b / 255) * S, s = isl.sample(wx, wz), o = q * 16;
      let dens = s.w[0] * 0.8 + s.w[1] * 0.74 + s.w[2] * 0.6 + s.w[3] * 0.5; if (s.e < 150) dens *= smooth((s.e - 40) / 110); dens *= clamp(0.75 + 1.7 * fbm(wx * 0.045, wz * 0.045 + 3, 2), 0, 1.25) * (1 - s.m * 5);
      const on = s.h > 0.08 && s.l < 0.05 && c / 255 < dens && !isl.onRoad(wx, wz, -0.9) && !isl.inTown(wx, wz, -14), k = on ? (0.7 + (b & 63) / 63 * 1.0) * (1 + 1.25 * smooth(2.6 * fbm(wx * 0.009 + 5, wz * 0.009, 2) - 0.1)) : 0, r = a / 255 * TAU, cs = Math.cos(r) * k, sn = Math.sin(r) * k;
      A[o] = cs; A[o + 2] = -sn; A[o + 5] = k * (0.8 + (a & 31) / 62); A[o + 8] = sn; A[o + 10] = cs; A[o + 12] = wx - O.x; A[o + 13] = s.h - 0.04; A[o + 14] = wz - O.z; A[o + 15] = 1;
      if (on) { const t = clamp(0.5 + fbm(wx * 0.05 + 30, wz * 0.05, 2) * 1.6 + (c / 255 - 0.4) * 0.35, 0, 1); let R = 0, G = 0, B = 0; for (let n = 0; n < 4; n++) { const [p, e] = this.gCol[n], w = s.w[n]; R += w * lerp(p.r, e.r, t); G += w * lerp(p.g, e.g, t); B += w * lerp(p.b, e.b, t); } K[q * 3] = R; K[q * 3 + 1] = G; K[q * 3 + 2] = B; }
    }
    if (ch) this.grass.instanceMatrix.needsUpdate = this.grass.instanceColor.needsUpdate = true;
  }
  update(f, cam) {
    const O = this.O, ox = Math.round(f.x / 512) * 512, oz = Math.round(f.z / 512) * 512; let all = this.gx === null;
    if ((ox !== O.x || oz !== O.z) && !all) { // ย้ายจุดอ้างอิง: เลื่อนกอหญ้าเดิมตาม ไม่ต้องคำนวณใหม่ทั้งผืน
      const A = this.grass.instanceMatrix.array, sx = O.x - ox, sz = O.z - oz; for (let i = 12; i < A.length; i += 16) { A[i] += sx; A[i + 2] += sz; }
      this.grass.instanceMatrix.needsUpdate = true; O.x = ox; O.z = oz; this.group.position.set(ox, 0, oz); this.Ou.value.set(ox, 0, oz);
    } else if (all) { O.x = ox; O.z = oz; this.group.position.set(ox, 0, oz); this.Ou.value.set(ox, 0, oz); }
    this.uEye.value.copy(cam.position); this.grassUpdate(f, all);
    const cx = Math.floor(f.x / CELL), cz = Math.floor(f.z / CELL), k = cx * 8192 + cz, n = Math.ceil(this.R / CELL);
    if (k !== this.key) { this.key = k; this.list = []; if (this.cells.size > 1500) this.evict(this.cells, cx, cz, n + 6); if (this.woods.size > 6500) this.evict(this.woods, cx, cz, Math.ceil(this.FR / CELL) + 5); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= n * n + 1) { const L = this.cell(cx + i, cz + j); for (const o of L) if (o.t) this.list.push(o); if (i * i + j * j <= 9 && L.plants) for (const o of L.plants) this.list.push(o); } }
    const kx = Math.floor(f.x / 320), kz = Math.floor(f.z / 320), kk = kx * 8192 + kz;
    if (kk !== this.kKey) { this.kKey = kk; this.ks = []; if (this.isl.kc.size > 9000) this.isl.kc.clear(); const m = Math.ceil(this.KR / 320); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) if (i * i + j * j <= m * m) { const q = this.isl.karst(kx + i, kz + j); if (q) this.ks.push(q.o || (q.o = Object.assign(this.item(`k${q.b}${q.v}`, q.x, q.y, q.z, q.s, q.ry, 0, false, 0), { far: 1 }))); } }
    // คัดเฉพาะที่อยู่ในกรวยสายตา แล้วแยกใกล้ (ละเอียด+เส้นขอบ+เงา) กับไกล (หยาบ)
    const T = this.types, d = cam.getWorldDirection(this._d || (this._d = new THREE.Vector3())), dl = Math.hypot(d.x, d.z) || 1, dx = d.x / dl, dz = d.z / dl, ch = Math.abs(d.y) > 0.62 ? -1 : Math.cos(Math.min(PI / 2, Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) + 0.42)), C0 = cam.position;
    for (const t in T) T[t].a = T[t].b = 0;
    const put = (L, R, near) => { for (const o of L) {
      if (o.id && this.used.has(o.id)) continue; const x = o.x - C0.x, z = o.z - C0.z, D = Math.sqrt(x * x + z * z); if (D > R || (D < 2.1 && !o.r)) continue; if (D > near * 0.75 && x * dx + z * dz < D * ch) continue;
      if (D < 13 && o.r && !o.rock && this.eye) { // ต้นไม้ที่ขวางระหว่างกล้องกับพราน: ซ่อน
        const ex = this.eye.x - C0.x, ez = this.eye.z - C0.z, L = Math.hypot(ex, ez) || 1, k = (x * ex + z * ez) / L; if (k > -1.5 && k < L - 0.6 && Math.abs(x * ez - z * ex) / L < 1.25) continue;
      }
      const t = T[o.t]; let I, i; const far = t.far || near * 1.5; if (D < near || !t.mid) { if ((!t.mid && D > far) || t.a >= t.cap) continue; I = t.near; i = t.a++; } else { if (D > R || t.b >= t.midCap) continue; I = t.mid; i = t.b++; }
      const A = I.instanceMatrix.array, q = i * 16; A.set(o.m, q); const RR = t.mid ? R : far; if (D > RR * 0.86) { const s = (RR - D) / (RR * 0.14); for (const e of [0, 2, 5, 8, 10]) A[q + e] *= s; }
      A[q + 12] = o.x - O.x; A[q + 13] = o.y; A[q + 14] = o.z - O.z;
    } };
    put(this.list, this.R, this.nearR); this.farWood(f, cam, dx, dz, ch); put(this.ks, this.KR, this.low ? 160 : 260);
    for (const t in T) { const q = T[t]; for (const [I, c] of [[q.near, q.a], [q.ink, q.a], [q.mid, q.b]]) if (I) { I.count = c; I.visible = c > 0; if (I !== q.ink) { I.instanceMatrix.updateRange.count = c * 16; I.instanceMatrix.needsUpdate = c > 0; } } }
  }
  // คิดต้นไม้รอบจุดหมายให้เสร็จตั้งแต่หน้าโหลด
  warm(p) { const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL), n = Math.ceil(this.R / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= n * n + 1) this.cell(cx + i, cz + j); }
  // ทิ้งเฉพาะช่องที่อยู่ไกล ไม่ล้างทั้งหมด จะได้ไม่ต้องคิดใหม่ทีเดียวจนกระตุก
  evict(M, cx, cz, r) { for (const k of M.keys()) { const x = Math.round(k / 8192), z = k - x * 8192; if (Math.abs(x - cx) > r || Math.abs(z - cz) > r) M.delete(k); } }
  // ป่าไกลลิบ: ทยอยคิดช่องใหม่ไม่เกินเวลาที่กำหนดต่อเฟรม และจัดชุดวาดใหม่เฉพาะเมื่อขยับหรือหันมากพอ
  farWood(f, cam, dx, dz, ch) {
    const cx = Math.floor(f.x / CELL), cz = Math.floor(f.z / CELL), k = cx * 8192 + cz, F = this.fcam, C0 = cam.position; let re = !F;
    if (k !== this.fkey) { this.fkey = k; const n = Math.ceil(this.FR / CELL), n0 = Math.floor(this.R * 0.8 / CELL); this.fl = []; this.fq = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d = i * i + j * j; if (d > n * n || d < (n0 - 1) * (n0 - 1)) continue; const W = this.woods.get((cx + i) * 8192 + cz + j); if (W) { if (W.length) this.fl.push(W); } else this.fq.push([d, cx + i, cz + j]); } this.fq.sort((a, b) => b[0] - a[0]); re = true; }
    if (this.fq.length) { const t0 = performance.now(), lim = this.rush ? 1e9 : this.low ? 1.6 : 2; while (this.fq.length && performance.now() - t0 < lim) { const [, a, b] = this.fq.pop(), W = this.wood(a, b); if (W.length) this.fl.push(W); } if (!this.fq.length) re = true; }
    if (!re && F.x * dx + F.z * dz > 0.985 && Math.hypot(C0.x - F.px, C0.z - F.pz) < 5 && F.ox === this.O.x && F.oz === this.O.z) return; this.fcam = { x: dx, z: dz, px: C0.x, pz: C0.z, ox: this.O.x, oz: this.O.z };
    const T = this.types, R = this.R, R0 = R * 0.84, FR = this.FR, O = this.O, wide = ch < 0 ? -1 : Math.max(-1, Math.cos(Math.min(PI, Math.acos(ch) + 0.25))); for (const t in T) if (T[t].lod) T[t].c = 0;
    for (const W of this.fl) { const q = W[0], qx = q.x - C0.x, qz = q.z - C0.z, qd = Math.hypot(qx, qz); if (qd > 120 && qx * dx + qz * dz < qd * wide - 45) continue; for (const o of W) {
      const t = T[o.t]; if (!t.lod || t.c >= t.farCap) continue; const x = o.x - C0.x, z = o.z - C0.z, D = Math.sqrt(x * x + z * z); if (D < R0 || D > FR || x * dx + z * dz < D * wide) continue;
      const A = t.lod.instanceMatrix.array, i = t.c++ * 16, s = Math.min(1, (D - R0) / (R * 0.12), (FR - D) / (FR * 0.12)); A.set(o.m, i); if (s < 1) for (const e of [0, 2, 5, 8, 10]) A[i + e] *= s; A[i + 12] = o.x - O.x; A[i + 13] = o.y - 0.3; A[i + 14] = o.z - O.z;
    } }
    for (const t in T) { const L = T[t].lod; if (L) { L.count = T[t].c; L.visible = T[t].c > 0; L.instanceMatrix.updateRange.count = T[t].c * 16; L.instanceMatrix.needsUpdate = T[t].c > 0; } }
  }
  near(x, z, rad, fn) { const a = Math.floor((x - rad) / CELL), b = Math.floor((x + rad) / CELL), c = Math.floor((z - rad) / CELL), d = Math.floor((z + rad) / CELL); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const o of this.cell(i, j)) fn(o); }
}

// ───────── โลก: ฟ้า แสง หมอก แคมป์ รัง ─────────
class World {
  constructor(low) {
    this.low = low; this.group = new THREE.Group(); const col = () => ({ value: new THREE.Color() });
    this.sunDir = ENV.uSunD.value; this.tod = 7; this.flow = 1; ENV.uN.value = noiseTexture(low ? 256 : 512); this.time = ENV.uT; this.env = ENV;
    this.fog = new THREE.Fog(0xffffff, 0.9, 1500);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.6);
    // เงาใกล้คมชัด ±32 unit ตามผู้เล่น และเงาไกล ±270 unit (เครื่องแรงเท่านั้น) อัปเดตทุก 3 เฟรม
    this.sun2 = new THREE.DirectionalLight(0xffffff, 1); this.sh = [32, 270];
    [this.sun, this.sun2].forEach((l, i) => { const S = l.shadow, q = this.sh[i], n = low ? 1024 : 2048; S.mapSize.set(n, n); S.bias = i ? -0.0012 : -0.0006; S.normalBias = i ? 0.35 : 0.05; Object.assign(S.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: i ? 900 : 170 }); });
    this.sun.castShadow = true; this.sun2.castShadow = !low; this.sun2.shadow.autoUpdate = false; this.group.add(this.sun, this.sun.target, this.hemi); if (!low) this.group.add(this.sun2, this.sun2.target); // ดวงแรกต้องมาก่อน: shader ใช้แสงจากดวงแรก และเงาไกลจากดวงที่สอง
    this.glows = new Glows(low ? 2 : 3, this.group); this.motes = new Motes(low ? 420 : 1500, this.group);
    const U = { ...ENV, uSun: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uDusk: col(), uSunVis: _num(1) };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(18000, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: SKY_FRAG }));
    this.sky.renderOrder = 9; this.sky.frustumCulled = false; this.group.add(this.sky);
    this.cloudM = new THREE.MeshBasicMaterial({ map: cloudTexture('#ffffff', '#c9c2c0'), transparent: true, depthWrite: false, fog: false, opacity: 0.92, side: THREE.DoubleSide });
    const r = rng(3); this.clouds = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), this.cloudM), s = 4600 + r() * 4600; m.userData = { a: i / 11 * TAU + r() * 0.4, y: 2300 + r() * 4600, sp: 0.001 + r() * 0.002 }; m.scale.set(s * (r() < 0.5 ? -1 : 1), s, 1); m.renderOrder = -1; this.sky.add(m); return m; });
    // สีของแต่ละไบโอมแปลงไว้ล่วงหน้า แล้วถ่วงน้ำหนักตามจุดที่ยืน
    const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).convertSRGBToLinear();
    this.pal = BIO.map(id => { const B = BIOMES[id]; return { c: { a: C(B.sky[0]), b: C(B.sky[1]), c: C(B.sky[2]), fog: C(B.fog), sun: C(B.sun[0]), h0: C(B.hemi[0]), h1: C(B.hemi[1]), wat: C(B.water), c2: C(B.ground[1]), c3: C(B.ground[2]), cl: mix(B.sky[2], '#ffffff', id === 'ember' ? 0.05 : 0.5) }, si: B.sun[1], hi: B.hemi[2], fr: B.fogR }; });
    this.E = { c: {}, si: 1, hi: 0.6, fr: 1500 }; this.X = {}; for (const k in this.pal[0].c) { this.E.c[k] = new THREE.Color(); this.X[k] = new THREE.Color(); }
    this.terrain = new Terrain(low, this.env); this.floraG = new THREE.Group(); this.flora = new Flora(low, this.floraG, this.env); this.group.add(this.terrain.group, this.floraG);
    this.propsInit(); this.town = new Town(low, this.group); this.B = BIOMES.forest;
  }
  propsInit() {
    const T = new Rig(); T.add(new THREE.ConeGeometry(1, 1, 4, 1).translate(0, 0.5, 0), '#b8322b', { p: [5, 0, 2.5], s: [2.3, 2.6, 2.3], r: [0, PI / 4, 0], to: '#e0523c', flat: true }); T.add(GEO.box, '#f0bf45', { p: [5, 0.12, 2.5], s: [3.35, 0.16, 3.35] });
    T.add(new THREE.ConeGeometry(1, 1, 3, 1).translate(0, 0.5, 0), '#3a1418', { p: [4.15, 0, 1.9], s: [0.75, 1.5, 0.75], r: [0, -2.2, 0] }); T.add(GEO.cone, GOLD, { p: [5, 2.5, 2.5], s: [0.14, 0.7, 0.14], to: GOLD2 });
    for (const [x, z] of [[-4.5, 3], [7.5, -2]]) { T.add(GEO.cyl, '#6b4630', { p: [x, 2.4, z], s: [0.07, 5.2, 0.07] }); T.add(GEO.kranok, '#c4242f', { p: [x + 0.05, 2.9, z], s: [1.2, 1.9, 0.4], to: '#f0a83c' }); T.add(GEO.ball, GOLD, { p: [x, 5.0, z], s: 0.14 }); }
    for (let i = 0; i < 5; i++) T.add(GEO.cyl, '#5a3a28', { p: [-1.5 + Math.cos(i * 1.26) * 0.25, 0.14, 1.5 + Math.sin(i * 1.26) * 0.25], s: [0.08, 0.8, 0.08], r: [Math.sin(i * 1.26) * 1.1, 0, -Math.cos(i * 1.26) * 1.1] }); for (let i = 0; i < 8; i++) T.add(GEO.lowball, '#8d8576', { p: [-1.5 + Math.cos(i * 0.785) * 0.6, 0.06, 1.5 + Math.sin(i * 0.785) * 0.6], s: 0.16 });
    const camp = T.static({ outline: 0.025 }), chest = makeNode('supply').static({ outline: 0.02 }); this.camps = BIO.map(() => { const g = camp.clone(), c = chest.clone(); c.position.set(-4.2, 0, -1.2); g.add(c); g.userData.chest = c; this.group.add(g); return g; });
    const gate = makeGate().static({ outline: 0.03 }); this.gates = BIO.map(() => { const g = gate.clone(); this.group.add(g); return g; });
    this.nests = BIO.map(id => { const B = BIOMES[id], K = new Rig(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; K.add(GEO.cyl, i % 3 ? B.trunk : B.grass[1], { p: [Math.cos(a) * 5.4, 0.18 + (i % 3) * 0.16, Math.sin(a) * 5.4], s: [0.13, 2.2, 0.13], r: [PI / 2, -a + (i % 2 ? 0.3 : -0.3), 0], ord: 'YXZ' }); } for (let i = 0; i < 5; i++) { const a = i * 1.35; K.add(GEO.cyl, IVORY, { p: [Math.cos(a) * 3.6, 0.12, Math.sin(a) * 3.6], s: [0.09, 1, 0.09], r: [PI / 2, a * 2, 0], ord: 'YXZ' }); for (const e of [0.5, -0.5]) K.add(GEO.lowball, IVORY, { p: [Math.cos(a) * 3.6 + Math.sin(a * 2) * e, 0.12, Math.sin(a) * 3.6 + Math.cos(a * 2) * e], s: 0.15 }); } const g = K.static({ outline: 0.025 }); this.group.add(g); return g; });
  }
  newIsland(seed) {
    const I = this.isl = new Island(seed); this.terrain.reset(I); this.flora.reset(I); this.snap = true;
    this.town.place(I, this.flora);
    I.lands.forEach((t, b) => { this.camps[b].position.set(t.camp.x, I.height(t.camp.x, t.camp.z), t.camp.z); this.camps[b].userData.chest.visible = true; { const c = t.trail.clues[0] || t.den, a = Math.atan2(c.x - t.camp.x, c.z - t.camp.z), x = t.camp.x + Math.sin(a) * 15.5, z = t.camp.z + Math.cos(a) * 15.5; this.gates[b].position.set(x, I.height(x, z) - 0.15, z); this.gates[b].rotation.y = a; for (const s of [2.6, -2.6]) this.flora.solid(x + Math.cos(a) * s, z - Math.sin(a) * s, 0.75); } this.nests[b].position.set(t.den.x, I.height(t.den.x, t.den.z), t.den.z); });
    return I;
  }
  // สร้างแผ่นดินรอบจุดหมายให้ครบก่อนย้ายไป; fn(0..1) รายงานความคืบหน้าจากจำนวนแผ่นจริง
  settle(p) { let n = 0; do { this.terrain.select(p); n += this.terrain.work(1e9); } while (!this.terrain.ready); return n; }
  async load(p, fn) {
    let done = 0; for (;;) { this.terrain.select(p); if (this.terrain.ready) break; done += this.terrain.work(40); if (fn) fn(Math.min(0.97, done / (this.low ? 100 : 130))); await new Promise(r => setTimeout(r, 0)); }
    this.snap = true; this.flora.key = null; this.flora.warm(p); if (fn) fn(1);
  }
  height(x, z) { return this.isl.height(x, z); }
  wet(x, z) { return this.isl.height(x, z) < -0.05; }
  // ดันวงกลมออกจากสิ่งกีดขวางและน้ำลึก คืนก้อนที่ชน
  collide(p, rad) {
    let hit = null; const out = (x, z, r, o) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = rad + r; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; hit = o; } };
    this.flora.near(p.x, p.z, rad + 2.8, o => { if (o.r) out(o.x, o.z, o.r, o); }); const k = this.isl.karstNear(p.x, p.z, rad); if (k) out(k.x, k.z, k.r, { rock: true, big: true });
    const h = this.height(p.x, p.z); if (h < -1.05) { const gx = this.height(p.x + 1, p.z) - h, gz = this.height(p.x, p.z + 1) - h, l = Math.hypot(gx, gz) || 1, s = Math.min(0.6, (-1.05 - h) / l + 0.05); p.x += gx / l * s; p.z += gz / l * s; hit = hit || { wall: true }; }
    return hit;
  }
  nodes(x, z, fn) {
    this.flora.near(x, z, 2.6, o => { if (o.node && !this.flora.used.has(o.id) && Math.hypot(o.x - x, o.z - z) < 2.1) fn(o.node, o, () => { this.flora.used.add(o.id); }); });
    this.isl.lands.forEach((t, b) => { const c = this.camps[b].userData.chest, q = { x: t.camp.x - 4.2, y: this.camps[b].position.y, z: t.camp.z - 1.2 }; if (c.visible && Math.hypot(q.x - x, q.z - z) < 2.2) fn('supply', q, () => { c.visible = false; }); });
  }
  // ── เวลาของวัน: ตำแหน่งดวงอาทิตย์/ดวงจันทร์ แล้วไล่สีฟ้า แสง และหมอก กลางวัน ↔ พลบค่ำ ↔ กลางคืน ──
  daylight(dt, w, E) {
    const el0 = Math.sin((this.tod - 6) / 12 * PI); this.tod = (this.tod + dt * this.flow * 24 / DAY_LEN * (el0 < -0.05 ? 1.35 : 0.85)) % 24;
    const a = (this.tod - 6) / 12 * PI, el = Math.sin(a) * 0.93, S = this.sky.material.uniforms.uSun.value.set(Math.cos(a) * 0.92, el, 0.4).normalize(), b = a + PI * 1.02, M = this.sky.material.uniforms.uMoon.value.set(Math.cos(b) * 0.85, Math.sin(b) * 0.85, 0.52).normalize();
    const day = smooth((el - 0.03) / 0.3), dusk = smooth((el + 0.26) / 0.28), sunny = smooth((el + 0.03) / 0.2), moon = smooth((-el - 0.02) / 0.16), night = 1 - smooth((el + 0.12) / 0.26), X = this.X, N = TIMES.night, D = TIMES.dusk, em = w[3] * 0.5;
    for (const k in X) { // ป่าเพลิงยังเรืองแดงแม้กลางคืน; พลบค่ำผสมสีไบโอมไว้ 22%
      const c = E.c[k], n = N[k], d = D[k], x = X[k]; if (!n) { x.copy(c); continue; }
      for (const q of ['r', 'g', 'b']) x[q] = lerp(lerp(lerp(n[q], c[q], em), lerp(d[q], c[q], 0.22), dusk), c[q], day);
    }
    // ใช้หลอดเดียวเป็นทั้งดวงอาทิตย์และดวงจันทร์ สลับกันตอนที่ทั้งคู่มืดพอดี; เงาไม่ยาวเกินไปเมื่อดวงอาทิตย์แตะขอบฟ้า
    const isMoon = moon > sunny, L = isMoon ? M : S; this.sunDir.copy(L); this.sunDir.y = Math.max(this.sunDir.y, 0.2); this.sunDir.normalize(); this.power = isMoon ? 0.4 * moon : E.si * 1.12 * sunny; this.night = night; this.dusk = dusk * (1 - day); this.el = el;
    this.sun.color.copy(X.sun); this.sun2.color.copy(X.sun); this.sun.intensity = this.sun2.intensity = this.power; this.hemi.color.copy(X.h0); this.hemi.groundColor.copy(X.h1); this.hemi.intensity = lerp(0.82 + 0.3 * w[1], lerp(0.72, E.hi * 1.2, day), dusk);
    const e = ENV; e.uSkyA.value.copy(X.a); e.uSkyB.value.copy(X.b); e.uSkyC.value.copy(X.c); e.uGrd.value.copy(X.h1).multiplyScalar(0.55); e.uSunC.value.copy(X.sun).multiplyScalar(isMoon ? 0.4 * moon : sunny); e.uC2.value.copy(X.c2); e.uC3.value.copy(X.c3); e.uWat.value.copy(X.wat);
    e.uNight.value = night; e.uAmb.value = lerp(0.3, 1, Math.max(day, dusk * 0.75)); e.uEnvI.value = lerp(0.7, 0.9, day); this.sky.material.uniforms.uSunVis.value = isMoon ? 0 : sunny; this.sky.material.uniforms.uDusk.value.copy(D.c).multiplyScalar(this.dusk * 0.75);
    this.flora.pu.uGlow.value = 0.3 + 0.95 * night; this.cloudM.color.copy(X.cl); this.fog.color.copy(X.fog); this.fog.far = E.fr * lerp(0.75, 1, day); this.lastW = w; this.floor = Math.max(0, this.height(this.fx || 0, this.fz || 0));
    // หมอกบางที่รับแสงเป็นลำ: หนาในหนองน้ำและป่าตอนเช้า/เย็น
    this.mist = (0.5 * w[0] + 0.85 * w[1] + 0.4 * w[2] + 0.75 * w[3]) * lerp(1, 1.35, this.dusk) * lerp(1, 0.75, night);
  }
  shadows(f) {
    // ล็อกกล้องเงาให้ขยับทีละพิกเซลของแผนที่เงา ขอบเงาจึงไม่ไต่ตอนเดิน
    const z = this.sunDir, x = V().crossVectors(V(0, 1, 0), z).normalize(), y = V().crossVectors(z, x); this.fr = (this.fr || 0) + 1;
    [this.sun, this.sun2].forEach((l, i) => { if (i && (this.fr % 3 || !l.castShadow)) return; const t = this.sh[i] * 2 / l.shadow.mapSize.x, u = Math.round(f.dot(x) / t) * t, v = Math.round(f.dot(y) / t) * t; l.target.position.set(0, 0, 0).addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, f.dot(z)); l.position.copy(l.target.position).addScaledVector(z, i ? 420 : 90); l.updateMatrixWorld(); l.target.updateMatrixWorld(); if (i) l.shadow.needsUpdate = true; });
    // ต้นไม้ระยะกลางทอดเงาเฉพาะเฟรมที่อัปเดตเงาไกล (เงาใกล้ไม่มีวันเห็นมัน)
    if (!this.low) { const on = this.sun2.castShadow && this.fr % 3 === 0; if (on !== this.midS) { this.midS = on; const T = this.flora.types; for (const k in T) if (T[k].mid) T[k].mid.castShadow = on; } }
  }
  lights(dt, f, s) {
    const G = this.glows, t = this.time.value, n = this.night; if (this.fire) G.add('fire', this.fire.x, this.fire.y + 1.0, this.fire.z, '#ff9a4a', (1.1 + 1.9 * n) * (1 + 0.14 * Math.sin(t * 11) + 0.1 * Math.sin(t * 17.3)), 20, 14);
    if (n > 0.15 || this.b === 3) this.flora.near(f.x, f.z, 22, o => { if (o.lamp) G.add(o, o.x, o.y + 0.8, o.z, o.lamp, 1.5 * Math.max(n, 0.35), 9, 6); });
    G.update(dt, f);
    const m = this.motes.u, w = s.w, day = 1 - n, snow = smooth((s.h - 330) / 120); m.uF.value.copy(f); m.uMix.value.set((0.2 * w[0] + 0.18 * w[2]) * (1 - snow) * (0.25 + 0.75 * day), (0.1 * w[1] * (0.3 + 0.7 * n) + 0.07 * w[0] * n + 0.03 * w[2] * n) * (1 - snow), 0.62 * w[3] * (1 - snow), 0.95 * snow); m.uDust.value = (0.25 + 0.75 * Math.max(this.dusk, 0.35 * day)) * (1 - 0.9 * n); m.uPet.value.copy(C('#ffb3cf')).lerp(C('#ffab5e'), clamp(w[2] * 1.4, 0, 1));
  }
  update(dt, f, cam) {
    this.time.value += dt; this.fx = f.x; this.fz = f.z; const s = this.isl.sample(f.x, f.z), w = s.w.slice(), E = this.E, K = this.snap ? 1 : 1 - Math.exp(-1.4 * dt), t = { si: 0, hi: 0, fr: 0 }, sea = 1 - smooth((s.e + 100) / 400);
    let top = 0; for (let b = 0; b < 4; b++) { if (w[b] > w[top]) top = b; t.si += w[b] * this.pal[b].si; t.hi += w[b] * this.pal[b].hi; t.fr += w[b] * this.pal[b].fr; } t.fr = lerp(t.fr, 2600, Math.max(sea, smooth(s.m * 2)));
    for (const k in E.c) { let r = 0, g = 0, b = 0; for (let i = 0; i < 4; i++) { const c = this.pal[i].c[k]; r += w[i] * c.r; g += w[i] * c.g; b += w[i] * c.b; } const c = E.c[k]; c.r += (r - c.r) * K; c.g += (g - c.g) * K; c.b += (b - c.b) * K; }
    for (const k in t) E[k] += (t[k] - E[k]) * K; this.B = BIOMES[BIO[top]]; this.b = top; this.shore = s.e; this.snap = false;
    this.daylight(dt, w, E);
    this.sky.position.copy(cam.position); for (const m of this.clouds) { m.userData.a += m.userData.sp * dt * 0.6; const { a, y } = m.userData; m.position.set(Math.cos(a) * 14500, y, Math.sin(a) * 14500); m.lookAt(cam.position); }
    this.shadows(f); this.lights(dt, f, s);
    this.terrain.select(cam.position); this.terrain.work(this.low ? 3 : 4); this.flora.update(f, cam);
    const L = this.isl.lands; let best = 1e9; this.fire = null; L.forEach((q, i) => { const d = Math.hypot(q.camp.x - f.x, q.camp.z - f.z); this.camps[i].visible = d < 700; this.gates[i].visible = d < 900; this.nests[i].visible = Math.hypot(q.den.x - f.x, q.den.z - f.z) < 500; if (d < 60 && d < best) { best = d; this.fire = V(q.camp.x - 1.5, this.camps[i].position.y + 0.3, q.camp.z + 1.5); } }); this.town.update(dt, f, this); if (this.town.live) this.fire = this.town.at(0, 1.45, 0);
  }
}
