'use strict';
// ───────── หมู่บ้านพราน: ล็อบบี้ที่เดินได้ ─────────
// พิกัดในเมือง: จัตุรัสอยู่ที่ (0,0), บอร์ดภารกิจทาง -z, ซุ้มประตูออกล่าทาง +z
const STATIONS = [
  { id: 'board', name: 'บอร์ดภารกิจ', act: 'ดูบอร์ดภารกิจ', tab: 'quest', x: 0, z: -10, r: 4.4, y: 4.9, stand: [-3.7, -8.6, 2.55], cam: [0.1, 2.6, -4.6], at: [-0.1, 2.35, -12] },
  { id: 'smith', name: 'ช่างตีเหล็ก', act: 'คุยกับช่างตีเหล็ก', tab: 'forge', x: -13.4, z: 1.6, r: 5.2, y: 4.7, stand: [-10.8, 2.2, 1.45], hero: true },
  { id: 'store', name: 'คลังของ', act: 'เปิดคลังของ', tab: 'bag', x: 13.6, z: 0.6, r: 5.2, y: 4.6, stand: [13.3, 3.6, 1.9], cam: [8.9, 2.5, 1.6], at: [17, 1.7, 0.4] },
  { id: 'cook', name: 'ครัวป้าพริก', act: 'สั่งอาหาร', tab: 'meal', x: 12, z: -12.7, r: 5, y: 4.4, stand: [12.6, -9.8, 2.7], cam: [7.4, 2.5, -7.6], at: [13.2, 1.7, -14.2] },
  { id: 'gate', name: 'ประตูออกล่า', act: '', x: 0, z: 29, r: 4.2, y: 8.2 },
];
const FOLK_LOOK = {
  smith: { cloth: '#3a2a26', cloth2: '#8e1f2a', vest: '#6b4630', trim: '#5a4a44', style: 'folk', skin: '#a86a44', beard: true },
  chief: { cloth: '#27407a', cloth2: '#e8b13a', vest: '#efe6d2', trim: '#d8a94a', style: 'folk', skin: '#c98a5e', hair: '#b8b2aa', beard: true },
  seller: { cloth: '#0d5f53', cloth2: '#e8577a', vest: '#f3d0da', trim: '#f0bf45', style: 'folk', skin: '#d8a078', bun: true },
  cook: { cloth: '#8e1f2a', cloth2: '#f0a83c', vest: '#fbeed0', trim: '#c98a5e', style: 'folk', skin: '#c98a5e', bun: true },
  a: { cloth: '#5a3f7a', cloth2: '#e8b13a', vest: '#cfa860', trim: '#8a4f28', style: 'folk', skin: '#b87a50', hat: true },
  b: { cloth: '#2f6a4a', cloth2: '#e0523c', vest: '#dcd0b0', trim: '#8a4f28', style: 'folk', skin: '#d09468', hat: true },
  c: { cloth: '#8a4a2a', cloth2: '#3f8f9a', vest: '#e8c8a0', trim: '#d8a94a', style: 'folk', skin: '#c98a5e', bun: true },
};

// หลังคาทรงไทย: ผืนโค้งแอ่น ซ้อนชั้น หน้าบัน ช่อฟ้า และปั้นลมทอง
const ROOF_CURVE = (h, v) => h * Math.pow(1 - v, 1.45) + 0.14 * Math.pow(v, 6);
function thaiRoof(R, x, y, z, w, h, L, c1, c2, tiers = 2, trim = GOLD) {
  for (let k = 0; k < tiers; k++) {
    const q = 1 - k * 0.24, W = w * q, H = h * (1 - k * 0.1), l = L * (1 - k * 0.22), Y = y + k * h * 0.27, mt = [0, 0.5, 1];
    for (const s of [1, -1]) {
      R.add(surfGeo(6, 7, (u, v) => [s * v * W, ROOF_CURVE(H, v), (u - 0.5) * 2 * l * (1 + 0.05 * v)], 0.07), c1, { p: [x, Y, z], mat: mt, paint: (v, n, c) => { c.lerp(C(c2), ((v.y * 2.1) % 1 + 1) % 1 > 0.62 ? 0.4 : 0); } });
      for (const e of [1, -1]) {
        const E = z + e * (l * 1.02 + 0.04), pt = v => [x + s * v * W * 1.01, Y + ROOF_CURVE(H, v) + 0.08, E + e * l * 0.05 * v]; R.loft([0, 0.25, 0.55, 0.8, 1].map(v => [...pt(v), 0.06, 0.13]), [], trim, { up: [0, 0, 1], seg: 5, sub: 2, to: GOLD2 });
        for (const v of [0.3, 0.6]) { const p = pt(v); R.add(GEO.kanok, trim, { p: [p[0], p[1] + 0.05, p[2]], s: [0.3 * s, 0.42, 0.6], r: [0, 0, -0.35 * s], to: GOLD2 }); } const p = pt(1); R.add(GEO.kanok, trim, { p: [p[0], p[1] - 0.05, p[2]], s: [0.7 * s, 0.85, 0.8], r: [0, 0, -0.95 * s], to: GOLD2 });
      }
    }
    for (const e of [1, -1]) { R.add(surfGeo(4, 5, (u, v) => [(u - 0.5) * 2 * v * W * 0.95, ROOF_CURVE(H, v) - 0.08, 0], 0.05), k ? c2 : '#8e2a26', { p: [x, Y, z + e * (l - 0.22)], mat: [0, 0.55, 2] }); R.add(GEO.kanok, trim, { p: [x, Y + H - 0.05, z + e * l * 1.02], s: [0.75, 1.25, 0.9], r: [0, e > 0 ? -PI / 2 : PI / 2, 0], to: GOLD2 }); if (!k) { R.add(GEO.curl, trim, { p: [x - 0.32, Y + H * 0.32, z + e * (l - 0.13)], s: [0.28, 0.28, 0.3] }); R.add(GEO.curl, trim, { p: [x + 0.32, Y + H * 0.32, z + e * (l - 0.13)], s: [-0.28, 0.28, 0.3] }); } }
  }
}
const WOOD = '#8a5a38', WOOD2 = '#5e3a26', beam = (R, a, b, r, c = WOOD2) => R.loft([[...a, r, r], [...b, r, r]], [], c, { up: [0.13, 0.2, 1], seg: 6, sub: 1, mat: [0, 0.72, 2] }), box = (R, x, y, z, w, h, d, c = WOOD, o = {}) => R.add(GEO.box, c, { p: [x, y, z], s: [w, h, d], mat: [0, 0.75, 2], jit: 0.05, ...o });
const lantern = (R, x, y, z, k = 1) => { R.add(GEO.lowball, '#ff9a3a', { p: [x, y, z], s: [0.2 * k, 0.27 * k, 0.2 * k], to: '#ffe08a', glow: 0.95 }); for (const e of [0.24, -0.24]) R.add(GEO.box, '#8e1f2a', { p: [x, y + e * k, z], s: [0.2 * k, 0.06 * k, 0.2 * k] }); R.add(GEO.spike, '#c4242f', { p: [x, y - 0.28 * k, z], s: [0.05 * k, 0.3 * k, 0.05 * k], r: [PI, 0, 0] }); };

// เรือนไทยใต้ถุนสูง
function makeHouse(v) {
  const R = new Rig(), rf = v ? ['#3f6e5a', '#2f5546'] : ['#a8452e', '#7e2e24'], w = 2.7, d = 2.3;
  for (const x of [-w, 0, w]) for (const z of [-d, d]) beam(R, [x, -0.3, z], [x * 0.96, 2.4, z * 0.96], 0.17); box(R, 0, 2.35, 0.7, 6.4, 0.2, 6.6, '#7a4c30'); for (let i = 0; i < 6; i++) box(R, -2.65 + i * 1.06, 2.47, 3.1, 1.0, 0.07, 1.8, i % 2 ? '#94643f' : '#865836');
  // ฝาปะกน
  for (let i = 0; i < 5; i++) for (const z of [-d, d - 0.6]) { const x = -2.1 + i * 1.05; if (z > 0 && i === 2) { box(R, x, 3.4, z, 0.95, 1.95, 0.1, '#4a2a1c'); box(R, x - 0.62, 3.35, z + 0.3, 0.1, 1.8, 0.62, WOOD); continue; } box(R, x, 3.5, z, 1.0, 2.15, 0.12, i % 2 ? '#96653f' : '#8a5a38'); if (i % 2) { box(R, x, 3.75, z + (z > 0 ? 0.08 : -0.08), 0.56, 0.75, 0.06, '#3a2018'); R.add(GEO.box, '#ffb45a', { p: [x, 3.75, z + (z > 0 ? 0.12 : -0.12)], s: [0.44, 0.62, 0.02], glow: 0.7 }); } }
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) box(R, s * 2.62, 3.5, -1.85 + i * 1.05, 0.12, 2.15, 1.0, i % 2 ? '#8a5a38' : '#96653f'); for (const x of [-2.62, 2.62]) for (const z of [-d, d - 0.6]) box(R, x, 3.5, z, 0.2, 2.3, 0.2, WOOD2);
  thaiRoof(R, 0, 4.5, -0.3, 3.7, 3.4, 3.3, rf[0], rf[1], 2); // ระเบียง บันได โอ่ง
  for (const s of [1, -1]) { box(R, s * 3.0, 3.0, 3.2, 0.09, 0.1, 1.7, WOOD2); for (let i = 0; i < 4; i++) box(R, s * 3.0, 2.75, 2.5 + i * 0.5, 0.07, 0.55, 0.07, WOOD); box(R, s * 2.0, 3.0, 3.95, 2.0, 0.1, 0.09, WOOD2); for (let i = 0; i < 4; i++) box(R, s * (1.15 + i * 0.6), 2.75, 3.95, 0.07, 0.55, 0.07, WOOD); } for (let i = 0; i < 7; i++) box(R, 0, 2.2 - i * 0.33, 4.15 + i * 0.28, 1.5, 0.09, 0.34, i % 2 ? WOOD : '#94643f'); for (const s of [1, -1]) beam(R, [s * 0.78, 2.4, 3.95], [s * 0.78, 0, 6.05], 0.07);
  lantern(R, 1.75, 4.2, 3.0); lantern(R, -1.75, 4.2, 3.0); for (const [x, z, k] of [[2.5, 4.6, 0.55], [3.2, 4.2, 0.42]]) { R.loft([[x, 0, z, k * 0.6, k * 0.6], [x, k * 0.7, z, k, k], [x, k * 1.5, z, k * 0.75, k * 0.75], [x, k * 1.75, z, k * 0.62, k * 0.62]], [], '#7a3a26', { up: [0, 0, 1], seg: 12, to: '#a8623a', mat: [0, 0.35, 0] }); }
  return { R, solid: [[0, 0.4, 3.3], [-1.9, 1.2, 2.2], [1.9, 1.2, 2.2], [0, 4.6, 1.2]], h: 8, lamps: [[1.75, 4.1, 3.4]] };
}
// โรงตีเหล็ก
function makeForge() {
  const R = new Rig(), st = '#7e766c', st2 = '#5c5650', fire = '#ff7a1f';
  for (const x of [-3.6, 3.6]) for (const z of [-2.8, 2.8]) { box(R, x, 0.25, z, 0.8, 0.6, 0.8, st, { mat: [0, 0.85, 0], glow: 2 }); beam(R, [x, 0.4, z], [x * 0.97, 3.9, z * 0.97], 0.21); beam(R, [x, 2.7, z], [x * 0.72, 3.85, z], 0.1); } for (const z of [-2.8, 2.8]) beam(R, [-4, 3.8, z], [4, 3.8, z], 0.16); for (const x of [-3.6, 3.6]) beam(R, [x, 3.85, -3.2], [x, 3.85, 3.2], 0.16);
  thaiRoof(R, 0, 3.75, 0, 4.7, 2.9, 3.9, '#54433f', '#8e3a28', 2);
  // เตาหลอมอิฐและปล่องไฟ
  const r = rng(3); for (let y = 0; y < 5; y++) for (let i = 0; i < 6; i++) for (const z of [-2.55, -1.25]) { if (z > -2 && y < 3 && y > 0 && i > 1 && i < 4) continue; R.add(GEO.box, i + y & 1 ? '#8e4a34' : '#7a4030', { p: [-2.35 + i * 0.52 + (y & 1 ? 0.12 : 0), 0.22 + y * 0.4, z], s: [0.5, 0.37, 0.46 + r() * 0.05], mat: [0, 0.9, 0], jit: 0.1, glow: 2 }); } box(R, -1.05, 1.0, -1.95, 2.9, 1.95, 1.0, '#4a3630', { mat: [0, 0.9, 0], glow: 2 }); box(R, -1.05, 2.12, -1.9, 3.4, 0.26, 2.0, st, { mat: [0, 0.85, 0], glow: 2 });
  R.add(GEO.box, fire, { p: [-1.05, 0.98, -1.4], s: [0.95, 1.0, 0.14], to: '#ffd46a', glow: 0.95 }); for (let i = 0; i < 9; i++) R.add(GEO.lowball, i % 3 ? '#ff5a14' : '#2a1a18', { p: [-1.4 + (i % 5) * 0.18, 0.56 + (i / 5 | 0) * 0.12, -1.16 + (i % 2) * 0.12], s: 0.13, glow: i % 3 ? 0.9 : 0 });
  R.loft([[-1.05, 2.1, -2.1, 0.95, 0.75], [-1.05, 3.2, -2.2, 0.62, 0.55], [-1.05, 6.0, -2.2, 0.5, 0.46], [-1.05, 8.0, -2.2, 0.44, 0.42]], [], '#7a4030', { up: [0, 0, 1], seg: 8, to: '#4a302a', mat: [0, 0.9, 0], disp: 0.05, freq: 2, glow: 2 }); box(R, -1.05, 8.05, -2.2, 1.15, 0.22, 1.1, st2, { mat: [0, 0.85, 0], glow: 2 });
  // สูบลม ทั่ง ถังน้ำ หินลับ แร่
  R.loft([[0.9, 1.0, -1.7, 0.2, 0.2], [1.4, 1.0, -1.7, 0.5, 0.42], [2.0, 1.0, -1.7, 0.52, 0.44], [2.4, 1.0, -1.7, 0.18, 0.16]], [], '#6b3d22', { up: [0, 1, 0], seg: 10, mat: [0, 0.6, 2] }); beam(R, [2.3, 1.1, -1.7], [3.1, 1.9, -1.7], 0.05); box(R, 1.7, 0.4, -1.7, 0.9, 0.7, 0.6, WOOD2);
  R.add(GEO.taper, '#6e4a30', { p: [1.0, 0.4, 1.7], s: [0.55, 0.8, 0.55], mat: [0, 0.8, 2] }); const an = '#6e7680'; for (const [y, w, h, d] of [[0.88, 0.62, 0.14, 0.42], [1.02, 0.34, 0.2, 0.28], [1.2, 0.95, 0.2, 0.38]]) R.add(GEO.box, an, { p: [1.0, y, 1.7], s: [w, h, d], mat: [0.9, 0.35, 4] }); R.add(GEO.cone, an, { p: [1.46, 1.21, 1.7], s: [0.15, 0.55, 0.1], r: [0, 0, -PI / 2], mat: [0.9, 0.35, 4] }); R.add(GEO.box, '#ff8a2a', { p: [0.85, 1.33, 1.7], s: [0.62, 0.05, 0.09], to: '#ffd46a', glow: 0.95 });
  R.add(GEO.cyl, '#6b4630', { p: [2.6, 0.45, 1.2], s: [0.5, 0.9, 0.5], mat: [0, 0.7, 2] }); for (const y of [0.18, 0.72]) R.add(GEO.ring, '#5a5a62', { p: [2.6, y, 1.2], s: [0.52, 0.52, 0.5], r: [PI / 2, 0, 0], mat: [0.9, 0.4, 4] }); R.add(GEO.cyl, '#2f6f78', { p: [2.6, 0.9, 1.2], s: [0.45, 0.03, 0.45], mat: [0, 0.08, 0] });
  R.add(GEO.cyl, st, { p: [-3.0, 0.85, 1.6], s: [0.55, 0.2, 0.55], r: [0, 0, PI / 2], mat: [0, 0.8, 0], glow: 2 }); for (const s of [1, -1]) beam(R, [-3.0 + s * 0.25, 0, 1.2], [-3.0 + s * 0.2, 0.9, 1.6], 0.07); for (let i = 0; i < 12; i++) R.add(GEO.spike, i % 3 ? '#5fd3e8' : st2, { p: [2.7 + (r() - 0.5) * 1.1, 0.05, -0.4 + (r() - 0.5) * 0.9], s: [0.12, 0.35 + r() * 0.3, 0.12], r: [(r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2], glow: i % 3 ? 0.4 : 0, flat: true });
  // ราวอาวุธ: ดาบ ง้าว โล่
  box(R, 3.45, 1.7, 0, 0.12, 0.12, 3.6, WOOD2); box(R, 3.45, 0.8, 0, 0.12, 0.12, 3.6, WOOD2); for (let i = 0; i < 5; i++) { const z = -1.5 + i * 0.75, c = BLADE_COL[i]; R.add(GEO.cyl, c.w, { p: [3.3, 0.75, z], s: [0.03, 1.1, 0.03], mat: [0, 0.5, 2] }); R.add(DAAB, c.m, { p: [3.3, 1.3, z], s: [1.3, 1.5, 1.2], r: [-PI / 2, 0, 0], to: c.e, mat: BLADE_MAT[i], glow: i === 4 ? 0.7 : 0 }); R.add(GEO.cyl, c.t, { p: [3.3, 1.29, z], s: [0.08, 0.05, 0.08], mat: [0.9, 0.3, 4] }); }
  // ป้ายดาบไขว้
  box(R, 0, 3.45, 3.05, 2.4, 0.85, 0.12, '#5a1019'); for (const s of [1, -1]) { R.add(DAAB, '#c9d2da', { p: [-0.72 * s, 3.2, 3.15 + 0.03 * s], s: [1.0, 1.5, 1.45], r: [0, PI / 2 * s, 0.32 * s], ord: 'ZYX', to: '#f4fbff', mat: BLADE_MAT[0] }); beam(R, [-1.0 * s, 3.11, 3.15 + 0.03 * s], [-0.72 * s, 3.2, 3.15 + 0.03 * s], 0.035, '#8a5a38'); } R.add(GEO.ring, GOLD, { p: [0, 3.45, 3.14], s: [0.42, 0.34, 0.6] }); lantern(R, -3.2, 3.2, 3.2); lantern(R, 3.2, 3.2, 3.2);
  return { R, solid: [[-1.05, -1.9, 1.9], [1.8, -1.7, 1.0], [1.0, 1.7, 0.75], [2.6, 1.2, 0.6], [-3.0, 1.6, 0.6], [3.5, 0, 0.6], [3.5, -1.4, 0.6], [3.5, 1.4, 0.6], [-3.6, 2.8, 0.4], [3.6, 2.8, 0.4], [-3.6, -2.8, 0.5]], h: 0, lamps: [] };
}
// บอร์ดภารกิจ: หลังคาเล็ก ใบประกาศซ้อนกัน และโต๊ะผู้ใหญ่บ้าน
function makeBoard() {
  const R = new Rig(), r = rng(9); for (const s of [1, -1]) { R.add(GEO.box, '#8d8576', { p: [2.75 * s, 0.2, 0], s: [0.85, 0.5, 0.85], mat: [0, 0.85, 0], glow: 2 }); R.loft([[2.75 * s, 0.4, 0, 0.24, 0.24], [2.75 * s, 2.2, 0, 0.2, 0.2], [2.72 * s, 4.1, 0, 0.17, 0.17]], [], '#a8322c', { up: [0, 0, 1], seg: 10, mat: [0, 0.4, 2] }); for (const y of [0.62, 3.9]) R.add(GEO.ring, GOLD, { p: [2.75 * s, y, 0], s: [0.26, 0.26, 0.8], r: [PI / 2, 0, 0] }); }
  box(R, 0, 2.35, 0, 5.3, 2.7, 0.16, '#6e4630'); for (let i = 0; i < 6; i++) box(R, 0, 1.2 + i * 0.46, 0.09, 5.2, 0.42, 0.05, i % 2 ? '#94643f' : '#865836'); for (const y of [0.98, 3.72]) box(R, 0, y, 0.06, 5.5, 0.16, 0.3, '#5a1019'); for (const s of [1, -1]) box(R, 2.62 * s, 2.35, 0.06, 0.14, 2.7, 0.3, '#5a1019'); thaiRoof(R, 0, 4.0, 0, 1.5, 1.35, 3.3, '#2f7a5a', '#1f5a44', 2);
  for (let i = 0; i < 16; i++) { const x = -2.35 + (i % 8) * 0.66 + (r() - 0.5) * 0.25, y = i < 8 ? 3.35 + (r() - 0.5) * 0.2 : 1.32 + (r() - 0.5) * 0.18, a = (r() - 0.5) * 0.35; R.add(GEO.box, i % 3 ? '#efe2c0' : '#dcc79a', { p: [x, y, 0.15 + i * 0.002], s: [0.36 + r() * 0.12, 0.44 + r() * 0.1, 0.012], r: [0, 0, a], mat: [0, 0.9, 3] }); for (let k = 0; k < 3; k++) R.add(GEO.box, '#6a4a3a', { p: [x, y + 0.08 - k * 0.08, 0.162 + i * 0.002], s: [0.24, 0.018, 0.008], r: [0, 0, a] }); R.add(GEO.blob, '#c4242f', { p: [x + 0.1, y - 0.16, 0.165 + i * 0.002], s: [0.045, 0.045, 0.02] }); }
  lantern(R, 2.1, 3.62, 0.85, 1.1); lantern(R, -2.1, 3.62, 0.85, 1.1); // โต๊ะรับงาน
  box(R, 4.4, 0.85, 1.6, 1.9, 0.12, 0.9, '#94643f'); for (const x of [-0.8, 0.8]) for (const z of [-0.3, 0.3]) box(R, 4.4 + x, 0.4, 1.6 + z, 0.11, 0.8, 0.11, WOOD2); for (let i = 0; i < 4; i++) R.add(GEO.cyl, '#efe2c0', { p: [4.0 + i * 0.13, 0.97, 1.5 + (i % 2) * 0.12], s: [0.05, 0.5, 0.05], r: [PI / 2, 0, 0.2 * i] }); R.add(GEO.ball, '#2a2a32', { p: [4.95, 0.98, 1.6], s: [0.09, 0.07, 0.09], mat: [0, 0.2, 0] }); R.add(GEO.plume, '#17a58a', { p: [4.95, 1.38, 1.6], s: [0.45, 0.42, 0.5], r: [0.2, 0.4, 0.2] });
  return { R, solid: [[-2.75, 0, 0.6], [-1.4, 0, 0.75], [0, 0, 0.75], [1.4, 0, 0.75], [2.75, 0, 0.6], [4.4, 1.6, 0.9]], h: 0, lamps: [[0, 3.4, 1.6]] };
}
// ร้านคลังของ
function makeStore() {
  const R = new Rig(), r = rng(21); for (const x of [-3, 3]) for (const z of [-2, 2]) beam(R, [x, -0.1, z], [x, z > 0 ? 3.0 : 3.7, z], 0.13);
  for (let i = 0; i < 9; i++) R.add(surfGeo(1, 5, (u, v) => [-3.4 + (i + u) * 0.756, 3.75 - v * 0.75 - 0.2 * Math.sin(v * PI), -2.3 + v * 5.1], 0.03), i % 2 ? '#fbeed0' : '#17897a', { mat: [0, 0.85, 3] }); for (let i = 0; i < 18; i++) R.add(PETAL, i % 2 ? '#e8577a' : '#f0bf45', { p: [-3.3 + i * 0.39, 2.95, 2.82], s: [0.4, 0.3, 0.7], r: [0, 0, -PI / 2] });
  box(R, 0, 0.95, 1.2, 4.6, 0.14, 1.1, '#94643f'); box(R, 0, 0.5, 1.5, 4.4, 0.8, 0.1, '#7a4c30'); for (const x of [-2.1, 2.1]) box(R, x, 0.45, 1.2, 0.14, 0.9, 1.0, WOOD2);
  for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.72, c = ['#3fae7f', '#8e1f2a', '#5fd3e8', '#ecb840', '#b46ae0', '#e0523c'][i]; R.loft([[x, 1.02, 1.15, 0.12, 0.12], [x, 1.2, 1.15, 0.17, 0.17], [x, 1.38, 1.15, 0.07, 0.07], [x, 1.5, 1.15, 0.08, 0.08]], [], c, { up: [0, 0, 1], seg: 9, mat: [0.1, 0.12, 0], glow: 0.12 }); }
  for (const [x, y, z, k] of [[-2.4, 0.4, -1.1, 0.8], [-1.5, 0.35, -1.3, 0.7], [-2.1, 1.1, -1.2, 0.65], [2.5, 0.4, -1.2, 0.8]]) { box(R, x, y, z, k, k, k, '#a8763f'); for (const q of [-1, 1]) box(R, x, y + q * k * 0.42, z + k * 0.51, k, k * 0.12, 0.04, WOOD2); } const chest = [1.1, 0.4, -1.2]; box(R, chest[0], 0.35, chest[2], 1.4, 0.7, 0.85, '#8a4f28'); R.add(GEO.cyl, '#a8642f', { p: [chest[0], 0.85, chest[2] - 0.38], s: [0.42, 1.4, 0.42], r: [0, 0, PI / 2], mat: [0, 0.6, 2] }); for (const x of [-0.5, 0, 0.5]) box(R, chest[0] + x, 0.4, chest[2] + 0.02, 0.1, 0.78, 0.9, GOLD, { mat: [0.8, 0.3, 4] }); for (let i = 0; i < 14; i++) R.add(GEO.blob, i % 4 ? '#ffd45a' : '#5fd3e8', { p: [chest[0] - 0.55 + r() * 1.1, 0.76 + r() * 0.08, chest[2] - 0.2 + r() * 0.5], s: 0.09, glow: 0.25 });
  for (let i = 0; i < 4; i++) { const x = 3.6 + (i % 2) * 0.75, z = -1.4 + i * 0.75, k = 0.42 + r() * 0.16; R.loft([[x, 0, z, k * 0.6, k * 0.6], [x, k * 0.75, z, k, k], [x, k * 1.6, z, k * 0.72, k * 0.72], [x, k * 1.85, z, k * 0.6, k * 0.6]], [], '#6a3426', { up: [0, 0, 1], seg: 12, to: '#a8623a', mat: [0, 0.3, 0] }); }
  for (let i = 0; i < 5; i++) { const x = -3.7 - (i % 2) * 0.6, z = -0.8 + i * 0.5; R.add(GEO.ball, '#c8a870', { p: [x, 0.3, z], s: [0.42, 0.36, 0.38], mat: [0, 0.95, 3], disp: 0.05, freq: 3 }); } for (let i = 0; i < 7; i++) R.add(GEO.plume, ['#17a58a', '#e8577a', '#d8432f'][i % 3], { p: [-2.2 + i * 0.7, 2.75, 1.7], s: [0.55, 0.6, 0.8], r: [0, i, 0] }); lantern(R, -2.7, 2.55, 2.2); lantern(R, 2.7, 2.55, 2.2);
  return { R, solid: [[-1.6, 1.2, 0.9], [0, 1.2, 0.9], [1.6, 1.2, 0.9], [-2, -1.2, 1.1], [1.6, -1.2, 1.2], [3.9, -0.4, 1.1], [-3.8, 0.2, 0.9]], h: 0, lamps: [[0, 2.5, 2.4]] };
}
// ครัว: เตา หม้อต้มยำ ไก่ย่าง ครกส้มตำ
function makeKitchen() {
  const R = new Rig(); for (const x of [-2.6, 2.6]) for (const z of [-1.8, 1.8]) beam(R, [x, -0.1, z], [x, 3.0, z], 0.14); thaiRoof(R, 0, 2.95, 0, 3.4, 2.0, 2.5, '#c89a50', '#a8763a', 1, '#8a5a2a');
  box(R, -0.9, 0.42, 0.4, 2.4, 0.84, 1.1, '#8e5a42', { mat: [0, 0.9, 0], glow: 2 }); for (const x of [-1.5, -0.4]) { R.add(GEO.box, '#ff7a1f', { p: [x, 0.35, 0.97], s: [0.42, 0.34, 0.05], to: '#ffd46a', glow: 0.95 }); } R.loft([[-1.5, 0.85, 0.4, 0.3, 0.3], [-1.5, 1.05, 0.4, 0.48, 0.48], [-1.5, 1.32, 0.4, 0.46, 0.46], [-1.5, 1.38, 0.4, 0.52, 0.52]], [], '#4a4a54', { up: [0, 0, 1], seg: 14, mat: [0.85, 0.35, 4] }); R.add(GEO.cyl, '#d8481e', { p: [-1.5, 1.36, 0.4], s: [0.44, 0.03, 0.44], mat: [0, 0.15, 0] }); for (let i = 0; i < 5; i++) R.add(GEO.blob, i % 2 ? '#ff9a7a' : '#6fae4a', { p: [-1.5 + Math.cos(i * 1.3) * 0.24, 1.38, 0.4 + Math.sin(i * 1.3) * 0.24], s: [0.09, 0.05, 0.07] });
  for (let i = 0; i < 6; i++) box(R, -0.4, 0.9, 0.05 + i * 0.14, 0.95, 0.03, 0.03, '#5a5a62', { mat: [0.9, 0.4, 4] }); for (let i = 0; i < 3; i++) { R.add(GEO.ball, '#c8702a', { p: [-0.65 + i * 0.27, 1.02, 0.4], s: [0.12, 0.1, 0.22], to: '#e8a04a', mat: [0, 0.3, 0] }); R.add(GEO.cyl, '#d8b070', { p: [-0.65 + i * 0.27, 1.0, 0.75], s: [0.015, 0.5, 0.015], r: [PI / 2, 0, 0] }); }
  box(R, 1.55, 0.8, 0.9, 1.7, 0.1, 1.0, '#94643f'); for (const x of [0.85, 2.25]) box(R, x, 0.4, 0.9, 0.1, 0.8, 0.8, WOOD2); R.loft([[1.3, 0.85, 0.9, 0.1, 0.1], [1.3, 1.0, 0.9, 0.18, 0.18], [1.3, 1.18, 0.9, 0.22, 0.22]], [], '#8a6a4a', { up: [0, 0, 1], seg: 10, mat: [0, 0.8, 0] }); beam(R, [1.3, 1.05, 0.9], [1.45, 1.6, 0.85], 0.045, '#6b4630'); for (let i = 0; i < 3; i++) { R.add(GEO.cyl, '#f4ecd8', { p: [1.8 + (i % 2) * 0.35, 0.88, 0.65 + i * 0.24], s: [0.17, 0.05, 0.17], mat: [0, 0.2, 0] }); R.add(GEO.blob, ['#7fae4a', '#f4ecd8', '#e0723a'][i], { p: [1.8 + (i % 2) * 0.35, 0.93, 0.65 + i * 0.24], s: [0.12, 0.07, 0.12] }); }
  for (let i = 0; i < 6; i++) { const x = -2.2 + i * 0.36; R.add(GEO.spike, ['#c4242f', '#ecb840', '#5a8f3a'][i % 3], { p: [x, 2.7, 1.75], s: [0.06, 0.4, 0.06], r: [PI, 0, 0], jit: 0.1 }); } for (const [x, z] of [[-0.9, 3.0], [0.9, 3.2]]) { R.add(GEO.cyl, WOOD, { p: [x, 0.25, z], s: [0.32, 0.5, 0.32], mat: [0, 0.8, 2] }); } lantern(R, -2.2, 2.35, 2.2); lantern(R, 2.2, 2.35, 2.2);
  return { R, solid: [[-1.5, 0.4, 0.8], [-0.4, 0.4, 0.8], [1.5, 0.9, 0.95]], h: 0, lamps: [] };
}
function makeStable() {
  const R = new Rig(); for (const x of [-2.6, 0, 2.6]) for (const z of [-2.2, 2.2]) beam(R, [x, -0.1, z], [x, 3.2, z], 0.15); thaiRoof(R, 0, 3.15, 0, 3.3, 2.1, 3.1, '#8a6a3a', '#6a4e2a', 1, '#6b4630'); for (const y of [0.7, 1.35]) { for (const x of [-2.6, 2.6]) box(R, x, y, 0, 0.1, 0.16, 4.4, WOOD); box(R, 0, y, -2.2, 5.2, 0.16, 0.1, WOOD); }
  const r = rng(5); for (let i = 0; i < 40; i++) R.add(GEO.cyl, i % 2 ? '#d8b860' : '#b8943f', { p: [-1.8 + r() * 1.1, 0.1 + r() * 0.5, -1.6 + r() * 1.0], s: [0.035, 0.9, 0.035], r: [r() * 3, r() * 3, r() * 3] }); box(R, 1.6, 0.45, 1.5, 1.4, 0.5, 0.5, '#7a4c30'); R.add(GEO.box, '#2f7f8a', { p: [1.6, 0.68, 1.5], s: [1.25, 0.04, 0.36], mat: [0, 0.08, 0] }); return { R, solid: [[-2.6, 0, 1.0], [2.6, 0, 1.0], [0, -2.2, 1.0], [-1.4, -1.2, 0.9], [1.6, 1.5, 0.8]], h: 0, lamps: [] };
}
function makeChedi() {
  const R = new Rig(), w = '#efe6d2', g = { mat: [0.72, 0.3, 4] }; for (let i = 0; i < 4; i++) { const q = 4.6 - i * 0.62; R.add(new THREE.CylinderGeometry(1, 1.04, 1, 8), w, { p: [0, 0.35 + i * 0.62, 0], s: [q, 0.62, q], r: [0, PI / 8, 0], flat: true, mat: [0, 0.6, 0] }); R.add(new THREE.CylinderGeometry(1, 1, 1, 8), GOLD, { p: [0, 0.68 + i * 0.62, 0], s: [q * 1.03, 0.08, q * 1.03], r: [0, PI / 8, 0], flat: true }); }
  R.loft([[0, 2.8, 0, 2.75, 2.75], [0, 3.3, 0, 2.55, 2.55], [0, 4.6, 0, 2.15, 2.15], [0, 5.8, 0, 1.45, 1.45], [0, 6.5, 0, 1.15, 1.15]], [], w, { up: [0, 0, 1], seg: 24, sub: 4, mat: [0, 0.45, 0], to: '#f7e7b8' }); R.add(GEO.box, GOLD, { p: [0, 6.75, 0], s: [1.7, 0.6, 1.7], ...g }); for (let i = 0; i < 9; i++) R.add(GEO.ring, GOLD, { p: [0, 7.2 + i * 0.32, 0], s: [0.85 - i * 0.075, 0.85 - i * 0.075, 1.6], r: [PI / 2, 0, 0], to: GOLD2 }); R.loft([[0, 7.0, 0, 0.8, 0.8], [0, 9.6, 0, 0.26, 0.26], [0, 11.4, 0, 0.1, 0.1], [0, 13.4, 0, 0.02, 0.02]], [], GOLD, { up: [0, 0, 1], seg: 12, to: GOLD2 }); R.add(GEO.ball, '#fff0a0', { p: [0, 13.4, 0], s: 0.16, glow: 0.9 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a); R.add(GEO.box, '#8e2a26', { p: [s * 2.55, 3.7, c * 2.55], s: [1.15, 1.5, 0.5], r: [0, a, 0] }); R.add(GEO.box, '#ffb45a', { p: [s * 2.8, 3.6, c * 2.8], s: [0.6, 1.0, 0.08], r: [0, a, 0], glow: 0.8 }); R.add(GEO.kanok, GOLD, { p: [s * 2.8, 4.4, c * 2.8], s: [0.95, 1.2, 1], r: [0, a, 0], to: GOLD2 }); } return { R, solid: [[0, 0, 4.9]], h: 13, lamps: [[0, 3.6, 4]] };
}
// พื้นหินจัตุรัส ทางเดิน กระถางไฟกลางลาน เสาโคม ธงราว และรั้ว
function makePlaza() {
  const R = new Rig(), r = rng(17), stone = (x, z, w, d, a) => R.add(GEO.box, ['#a89c88', '#b8ab94', '#978c7a'][r() * 3 | 0], { p: [x, -0.02 + r() * 0.015, z], s: [w, 0.12, d], r: [0, a, 0], jit: 0.08, mat: [0, 0.82, 0], glow: 2 });
  for (let k = 0; k < 6; k++) { const q = 2.7 + k * 1.72, n = Math.round(TAU * q / 1.95); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * 0.5) / n * TAU; stone(Math.sin(a) * q, Math.cos(a) * q, TAU * q / n - 0.12, 1.58, a); } }
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) stone(s * 0.98, 13.3 + i * 1.6, 1.85, 1.48, (r() - 0.5) * 0.05); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) for (const z of [-0.9, 0.9]) stone(s * (13.4 + i * 1.6), z + 0.8, 1.5, 1.7, 0);
  // กลีบบัวทองรอบกระถางไฟ
  R.add(GEO.cyl, '#8d8576', { p: [0, 0.2, 0], s: [1.5, 0.45, 1.5], mat: [0, 0.8, 0], glow: 2 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; inlay0(R, GEO.kanok, GOLD, [Math.sin(a) * 1.25, 0.38, Math.cos(a) * 1.25], a, [0.6, 0.75, 0.8]); } R.loft([[0, 0.4, 0, 0.35, 0.35], [0, 0.9, 0, 0.28, 0.28], [0, 1.15, 0, 0.8, 0.8], [0, 1.42, 0, 1.0, 1.0]], [], GOLD, { up: [0, 0, 1], seg: 18, sub: 3, to: GOLD2 }); for (let i = 0; i < 9; i++) R.add(GEO.lowball, i % 2 ? '#ff5a14' : '#3a2018', { p: [Math.sin(i * 0.7) * 0.5, 1.42, Math.cos(i * 0.7) * 0.5], s: [0.26, 0.16, 0.26], glow: i % 2 ? 0.9 : 0 });
  const L = [[-9.5, 9.5], [9.5, 9.5], [-9.5, -8.5], [6.4, -12.6], [-3.4, 22], [3.4, 22], [-16, -9], [16.5, 8.5]]; for (const [x, z] of L) { R.add(GEO.box, '#8d8576', { p: [x, 0.15, z], s: [0.6, 0.4, 0.6], mat: [0, 0.85, 0], glow: 2 }); beam(R, [x, 0.2, z], [x, 3.6, z], 0.1, '#8e2a26'); R.add(GEO.kanok, GOLD, { p: [x, 3.55, z], s: [0.5, 0.7, 0.7], to: GOLD2 }); beam(R, [x - 0.5, 3.35, z], [x + 0.5, 3.35, z], 0.05, '#8e2a26'); lantern(R, x - 0.45, 3.0, z); lantern(R, x + 0.45, 3.0, z); }
  const rope = (a, b) => { const P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([lerp(a[0], b[0], t), 3.5 - 0.9 * Math.sin(t * PI) + 0, lerp(a[1], b[1], t), 0.018, 0.018]); } R.loft(P, [], '#5a3a28', { up: [0.1, 0.2, 1], seg: 3, sub: 1 }); const n = 9, an = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let i = 1; i < n; i++) { const t = i / n; R.add(PETAL, ['#c4242f', '#ecb840', '#17897a', '#fbeed0'][i % 4], { p: [lerp(a[0], b[0], t), 3.47 - 0.9 * Math.sin(t * PI), lerp(a[1], b[1], t)], s: [0.55, 0.3, 0.75], r: [0, an - PI / 2, -PI / 2], ord: 'YZX', mat: [0, 0.8, 3] }); } }; rope(L[0], L[1]); rope(L[0], L[2]); rope(L[1], L[3]); rope(L[4], L[5]); rope(L[1], L[5]); rope(L[0], L[4]);
  for (let i = 0; i < 108; i++) { const a = i / 108 * TAU, d = angDiff(0, a); if (Math.abs(d) < 0.13) continue; const x = Math.sin(a) * 44.5, z = Math.cos(a) * 44.5; R.add(GEO.box, i % 2 ? '#7a4c30' : '#865836', { p: [x, 0.7, z], s: [0.26, 1.9 + (i % 3) * 0.12, 0.26], r: [0, a, 0], mat: [0, 0.8, 2] }); for (const y of [0.6, 1.25]) R.add(GEO.box, WOOD, { p: [Math.sin(a + 0.029) * 44.5, y, Math.cos(a + 0.029) * 44.5], s: [2.7, 0.13, 0.09], r: [0, a + 0.029, 0], mat: [0, 0.8, 2] }); }
  return { R, solid: [[0, 0, 1.6], ...L.map(([x, z]) => [x, z, 0.35])], h: 0, lamps: L.map(([x, z]) => [x, 3, z]) };
}
const inlay0 = (R, geo, c, p, a, s) => R.add(geo, c, { p, r: [0.55, a, 0], ord: 'YXZ', s, to: GOLD2 });

// ── ชาวบ้าน ──
class Folk {
  constructor(group, look, role, x, z, yaw, path) {
    Object.assign(this, { role, x, z, yaw, yaw0: yaw, path, i: 0, wait: 1, pose: {}, t: Math.random() * 9, ph: 0, k0: 0 }); this.rig = thinly(true, () => buildHunter(0, FOLK_LOOK[look])); group.add(this.rig.group);
    if (role === 'smith') { const H = new Rig(); H.add(GEO.cyl, '#6b4630', { p: [0, 0, 0.25], s: [0.025, 0.7, 0.025], r: [PI / 2, 0, 0], mat: [0, 0.6, 2] }); H.add(GEO.box, '#7a828c', { p: [0, 0, 0.6], s: [0.13, 0.3, 0.15], mat: [0.9, 0.35, 4] }); const h = H.static({ outline: 0.01 }); h.rotation.x = 0.35; this.rig.b.handR.add(h); }
    if (role === 'cook') { const H = new Rig(); H.add(GEO.cyl, '#8a5a38', { p: [0, 0, 0.3], s: [0.02, 0.8, 0.02], r: [PI / 2, 0, 0] }); H.add(GEO.ball, '#c9d2da', { p: [0, 0, 0.72], s: [0.09, 0.05, 0.09], mat: [0.9, 0.3, 4] }); const h = H.static({ outline: 0.008 }); h.rotation.x = 1.0; this.rig.b.handR.add(h); }
  }
  update(dt, P, town) {
    this.t += dt; const g = town.g, o = {}, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz), t = this.t; let sp = 0;
    o.hy = Math.sin(t * 1.9) * 0.008; o.tx = Math.sin(t * 1.9) * 0.015; o.ax = 0.05; o.bx = 0.05;
    if (this.role === 'smith') { const k = (t / 1.25) % 1; Object.assign(o, k < 0.5 ? { ax: lerp(-0.9, -2.6, smooth(k * 2)), ex: -1.0, tx: -0.08, ty: -0.25 } : { ax: lerp(-2.6, -0.95, smooth((k - 0.5) / 0.12)), ex: -0.35, tx: 0.42, ty: 0.12 }, { bx: -0.95, fx: -0.6, by: -0.3, lx: 0.22, mx: -0.22, nx: 0.2, lz: 0.08, mz: 0.08 }); if (k > 0.6 && this.k0 <= 0.6 && g) { const q = town.at(-17.3, 1.36, 0.6); if (d < 30) { g.fx.burst(q, 9, ['#ffe9a0', '#ff9a3a'], { sp: 5, up: 3, size: 0.14, ttl: 0.4, kind: 2, grav: 12 }); g.audio.anvil(clamp(1 - d / 26, 0, 1)); } } this.k0 = k; }
    else if (this.role === 'cook') { o.ax = -1.0 + Math.sin(t * 2.6) * 0.12; o.ay = Math.cos(t * 2.6) * 0.3; o.ex = -0.7; o.bx = -0.5; o.fx = -1.3; o.tx = 0.18; }
    else if (this.role === 'chief') { o.ax = 0.45; o.ex = -0.5; o.ay = 0.5; o.bx = 0.45; o.fx = -0.5; o.by = -0.5; }
    else if (this.role === 'seller') { o.bx = -0.7; o.fx = -1.2; const w = smooth(Math.sin(t * 0.7) * 3 - 1.8); o.ax = -2.5 * w; o.ex = -0.5 * w; o.az = -0.35 * w * (1 + Math.sin(t * 9) * 0.5); }
    else if (this.path) {
      if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.i = (this.i + 1) % this.path.length; } else if (d > 1.5) { const [x, z] = this.path[this.i], ex = x - this.x, ez = z - this.z, e = Math.hypot(ex, ez); if (e < 0.4) this.wait = 1.5 + Math.random() * 5; else { this.yaw = turnTo(this.yaw, Math.atan2(ex, ez), 4 * dt); sp = 1.7; this.x += Math.sin(this.yaw) * sp * dt; this.z += Math.cos(this.yaw) * sp * dt; } }
      if (sp) { this.ph += dt * sp * 2.1; const s = Math.sin(this.ph), c = Math.cos(this.ph); Object.assign(o, { lx: s * 0.45 - 0.05, mx: -s * 0.45 - 0.05, kx: 0.12 + Math.max(0, -c) * 0.7, nx: 0.12 + Math.max(0, c) * 0.7, ax: -s * 0.4, bx: s * 0.4, ex: -0.4, fx: -0.4, tx: 0.08, hy: -0.03 + Math.abs(c) * 0.03 }); }
    }
    if (d < 5.5 && this.role !== 'smith') { const a = angDiff(this.yaw, Math.atan2(dx, dz)); if (!sp && Math.abs(a) > 0.9) this.yaw = turnTo(this.yaw, Math.atan2(dx, dz), 3 * dt); o.hdy = clamp(a, -1, 1) * 0.9; } else { if (!this.path) this.yaw = turnTo(this.yaw, this.yaw0, 2 * dt); o.hdy = this.role === 'smith' ? 0 : Math.sin(t * 0.5) * 0.4; }
    blendPose(this.pose, o, this.role === 'smith' ? 26 : 10, dt); const G = this.rig.group; G.position.set(this.x, 0.03, this.z); G.rotation.y = this.yaw; poseHunter(this.rig, this.pose);
  }
}

class Town {
  constructor(low, group) {
    this.low = low; this.group = new THREE.Group(); group.add(this.group); this.u = charUniforms(); this.u.uRim.value = 0.12; this.solids = []; this.lamps = []; this.t = 0; const cache = {};
    const put = (key, fn, x, z, a, k = 1) => { const B = cache[key] || (cache[key] = thinly(low, fn)), g = B.g ? B.g.clone() : (B.g = B.R.static({ u: this.u, outline: 0.024 })); g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(k); this.group.add(g); const c = Math.cos(a) * k, s = Math.sin(a) * k, T = (px, pz) => [x + px * c + pz * s, z - px * s + pz * c]; for (const [px, pz, r] of B.solid) this.solids.push([...T(px, pz), r * k, B.h * k]); for (const [px, py, pz] of B.lamps) { const q = T(px, pz); this.lamps.push([q[0], py * k, q[1]]); } return g; }, face = (x, z) => Math.atan2(-x, -z);
    put('plaza', makePlaza, 0, 0, 0); put('board', makeBoard, 0, -12, 0); put('forge', makeForge, -18.6, 1.6, PI / 2); put('store', makeStore, 17.4, 0.6, -PI / 2); put('kitchen', makeKitchen, 13.6, -14.4, face(13.6, -14.4)); put('stable', makeStable, -15.5, -17.5, face(-15.5, -17.5)); put('chedi', makeChedi, 0, -33, 0);
    [[-29, -9, 0], [-30.5, 12, 1], [30, 13, 0], [31, -8, 1], [-25, -30, 1], [23, -31, 0], [-19, 27, 0], [20, 28, 1]].forEach(([x, z, v]) => put('house' + v, () => makeHouse(v), x, z, face(x, z)));
    const gate = thinly(low, makeGate), G = this.gate = gate.static({ u: this.u, outline: 0.03 }); G.scale.setScalar(1.45); G.position.set(0, 0, 33); this.group.add(G); for (const s of [3.8, -3.8]) this.solids.push([s, 33, 1.0, 0]); this.lamps.push([0, 5, 31]);
    this.folk = [new Folk(this.group, 'smith', 'smith', -17.0, 1.6, -PI / 2 + 0.55), new Folk(this.group, 'chief', 'chief', 4.5, -11.4, 0), new Folk(this.group, 'seller', 'seller', 17.0, 0.2, -PI / 2), new Folk(this.group, 'cook', 'cook', 13.7, -14.9, face(13.6, -14.4)), new Folk(this.group, 'a', 'walk', -6, 8, 0, [[-6, 8], [-7, 20], [-13, 12], [-21, 12], [-9, 6]]), ...(low ? [] : [new Folk(this.group, 'b', 'walk', 8, 6, 0, [[8, 6], [20, 9], [11, 18], [5, 25], [5, 8]]), new Folk(this.group, 'c', 'walk', 7, -20, 0, [[7, -20], [-6, -22], [-7, -13], [8, -8]])])];
    this.horse = thinly(true, buildHorse); this.horse.group.position.set(-14.6, 0, -16.4); this.horse.group.rotation.y = face(-15, -17); this.group.add(this.horse.group); this.group.visible = false;
  }
  // ใบประกาศล่า: ภาพจากโมเดลจริงของอสูรแต่ละตัว
  posters(thumb) {
    if (this.posted) return; this.posted = true; QUESTS.forEach((q, i) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 344; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const im = new Image(), draw = () => { x.fillStyle = '#ead9b0'; x.fillRect(0, 0, 256, 344); x.strokeStyle = '#8e1f2a'; x.lineWidth = 7; x.strokeRect(11, 11, 234, 322); x.lineWidth = 2; x.strokeRect(20, 20, 216, 304); if (im.width) x.drawImage(im, 32, 34, 192, 192); x.textAlign = 'center'; x.fillStyle = '#5a1019'; x.font = "400 38px Chonburi, 'Bai Jamjuree', serif"; x.fillText(BEASTS[q.m].name, 128, 268, 210); x.font = "700 24px 'Bai Jamjuree', sans-serif"; x.fillText(q.money.toLocaleString('th-TH') + ' เบี้ย', 128, 306, 200); t.needsUpdate = true; };
      im.onload = draw; im.src = thumb[q.m]; draw(); if (document.fonts && document.fonts.load) document.fonts.load("38px Chonburi", 'คชสีห์').then(draw, () => {});
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.37), new THREE.MeshLambertMaterial({ map: t })); m.position.set(-1.83 + i * 1.22, 2.34 + (i % 2 ? 0.05 : -0.04), -11.82); m.rotation.z = [0.03, -0.025, 0.02, -0.035][i]; m.receiveShadow = true; this.group.add(m);
    });
  }
  at(x, y, z) { return V(this.O.x + x, this.O.y + y, this.O.z + z); }
  place(I, flora) {
    const T = this.O = I.town, r = rng(I.seed + 5); this.group.position.set(T.x, T.y, T.z); for (const [x, z, q, h] of this.solids) flora.solid(T.x + x, T.z + z, q, h);
    const tree = (k, x, z, s) => { const o = flora.item(k, T.x + x, T.y, T.z + z, s, r() * TAU, SPECIES[k] ? SPECIES[k].r * s : 0); flora.plant(o); };
    for (const [k, x, z, s] of [['khun', -7.5, 27, 1.05], ['khun', 7.5, 27, 1.0], ['khun', -10, -27, 1.1], ['khun', 10, -26, 1.0], ['tabaek', -36, -21, 1.2], ['tabaek', 36, -22, 1.15], ['sai', -39, 1.5, 0.95], ['mapraw', 38, 2, 1.1], ['mapraw', 36.5, 5, 0.95], ['mapraw', -26, 21, 1.05], ['phai', -34, 27, 1.0], ['yang', 12, 40, 1.1], ['yang', -12, 40, 1.15], ['sal0', 38, 24, 1.1], ['phai', 27, 21, 0.85], ['tabaek', -33, -36 + 14, 0.9]]) tree(k, x, z, s);
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 22 + r() * 21, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 3.5 || this.solids.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1)) continue; tree(['flowerA', 'flowerB', 'flowerC', 'bush', 'fern'][r() * 5 | 0], x, z, 0.7 + r() * 0.5); }
  }
  near(P) { const x = P.x - this.O.x, z = P.z - this.O.z; let b = null, bd = 1; for (const s of STATIONS) { const d = Math.hypot(s.x - x, s.z - z) / s.r; if (d < bd) { bd = d; b = s; } } return b; }
  update(dt, f, W) {
    const O = this.O, d = Math.hypot(f.x - O.x, f.z - O.z); this.group.visible = d < 800; if (!this.group.visible) return; this.t += dt; const n = Math.max(W.night, W.dusk * 0.8), g = this.g; this.u.uGlow.value = 0.35 + 0.65 * n; this.live = d < 90; const E = W.flora.uEye.value, ir = this.low ? 24 : 60; for (const c of this.group.children) if (c.children.length === 2 && c.children[1].isMesh && !c.children[1].isSkinnedMesh) c.children[1].visible = Math.hypot(c.position.x + O.x - E.x, c.position.z + O.z - E.z) < ir + (c === this.gate ? 6 : 0) || c === this.group.children[0]; for (const p of this.folk) { p.rig.group.visible = this.live; p.rig.meshes[1].visible = Math.hypot(p.x + O.x - E.x, p.z + O.z - E.z) < ir; } this.horse.group.visible = this.live; if (!this.live) return;
    const P = { x: f.x - O.x, z: f.z - O.z }; for (const p of this.folk) p.update(dt, P, this); { const t = this.t, H = this.horse; H.group.position.y = 0.02; poseBeast(H, { np: 0.25 + Math.sin(t * 0.6) * 0.25, hp: Math.sin(t * 0.9) * 0.08, ta: 0.4, ts: Math.sin(t * 1.4) * 0.5, by: Math.sin(t * 1.8) * 0.01, kfl: Math.max(0, Math.sin(t * 0.45) - 0.93) * 6, lfl: -Math.max(0, Math.sin(t * 0.45) - 0.93) * 4 }, { t }); }
    W.glows.add('forge', O.x - 16.6, O.y + 1.4, O.z + 2.6, '#ff8a3a', (1.0 + 1.9 * n) * (1 + 0.12 * Math.sin(this.t * 9)), 15, 9); if (n > 0.1) { let b = null, bd = 1e9; for (const l of this.lamps) { const e = Math.hypot(l[0] - P.x, l[2] - P.z); if (e < bd) { bd = e; b = l; } } if (b) W.glows.add(b, O.x + b[0], O.y + b[1], O.z + b[2], '#ffb45a', 1.6 * n, 14, 8); }
    if (g && Math.random() < dt * 5) { const p = this.at(-20.8, 8.4, 2.6); g.fx.p(p.x, p.y, p.z, rnd(0.2, 0.7), rnd(0.8, 1.4), rnd(-0.2, 0.2), '#8a8480', 0.7, 2.6, { kind: 3, grow: 0.9 }); } if (g && Math.random() < dt * 6) { const p = this.at(12.8 + rnd(-0.2, 0.2), 1.5, -13.2 + rnd(-0.2, 0.2)); g.fx.p(p.x, p.y, p.z, 0, rnd(0.5, 0.9), 0, '#f4f0e6', 0.35, 1.3, { kind: 3, grow: 0.5 }); }
  }
}
