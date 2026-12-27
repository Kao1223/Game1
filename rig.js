'use strict';
// ───────── เส้นขอบหมึก และตัวปั้นโมเดลที่มีกระดูก ─────────
const colCache = {};
function C(hex) { return colCache[hex] || (colCache[hex] = new THREE.Color(hex).convertSRGBToLinear()); }

function outlinePatch(shader) {
  Object.assign(shader.uniforms, { uTh: this.userData.th, uT: ENV.uT, uAmb: ENV.uAmb, uSway: this.userData.sway || _num(0) });
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAmb;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uAmb * uAmb;'); // หมึกมืดลงตามแสง
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 aOut; uniform float uTh, uT, uSway;')
    .replace('#include <begin_vertex>', 'vec3 transformed = position + aOut * uTh;\n' + SWAY_GLSL);
}
function outlineMat(th, hex = '#2a0d12', sway) {
  const m = new THREE.MeshBasicMaterial({ color: C(hex), side: THREE.BackSide });
  m.userData.th = { value: th };
  if (sway) { m.defines = { SWAY: '' }; m.userData.sway = sway; }
  m.onBeforeCompile = outlinePatch;
  return m;
}

// ───────── รูปทรงพื้นฐาน ─────────
const GEO = {
  ball: new THREE.SphereGeometry(1, 14, 10),
  mid: new THREE.SphereGeometry(1, 11, 7),
  leafy: new THREE.IcosahedronGeometry(1, 3),
  tiny: new THREE.SphereGeometry(1, 6, 4),
  lowball: new THREE.SphereGeometry(1, 9, 7),
  cone: new THREE.ConeGeometry(1, 1, 8, 1).translate(0, 0.5, 0),
  spike: new THREE.ConeGeometry(1, 1, 5, 1).translate(0, 0.5, 0),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10, 1),
  taper: new THREE.CylinderGeometry(0.7, 1, 1, 10, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.16, 6, 16),
};
// กนก: เปลวลายไทยปลายงอน สูง 1 หน่วย
GEO.kranok = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0);
  s.bezierCurveTo(-0.46, 0.32, -0.3, 0.58, -0.02, 0.7);
  s.bezierCurveTo(0.16, 0.78, 0.22, 0.88, 0.3, 1.06);
  s.bezierCurveTo(0.42, 0.78, 0.34, 0.58, 0.16, 0.46);
  s.bezierCurveTo(0.04, 0.36, 0.12, 0.18, 0.22, 0);
  s.lineTo(-0.2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1, curveSegments: 5 });
  return g.translate(0, 0, -0.05);
})();
// ขนนก: ใบเรียวยาวไปตาม +x
GEO.feather = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.1);
  s.bezierCurveTo(0.3, -0.24, 0.75, -0.2, 1, 0);
  s.bezierCurveTo(0.8, 0.12, 0.3, 0.14, 0, 0.1);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false, curveSegments: 5 });
  return g.rotateX(-PI / 2);
})();

// ขนนกห้อยลงตาม -y หน้าขนหันไปด้านหลัง
GEO.plume = GEO.feather.clone().applyMatrix4(new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)));

const _v = V(), _n = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3();

// Noise displacement: ดันผิวเข้าออกด้วย noise 3 มิติ แล้วคำนวณ normal ใหม่จากรูปทรงจริง
const noise3 = (x, y, z) => (gnoise(x + 7.3, y + 1.7) + gnoise(y + 31.1, z + 9.2) + gnoise(z + 57.7, x + 3.9)) * 0.62;
function displace(pos, nor, amp, freq, cx, cy, cz) {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], n = (noise3(x * freq, y * freq, z * freq) + 0.5 * noise3(x * freq * 2.3 + 11, y * freq * 2.3, z * freq * 2.3)) * amp;
    let a = nor[i], b = nor[i + 1], c = nor[i + 2]; if (cx !== undefined) { a = x - cx; b = y - cy; c = z - cz; const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; }
    pos[i] += a * n; pos[i + 1] += b * n; pos[i + 2] += c * n;
  }
}

class Rig {
  constructor() {
    this.b = {}; this.names = []; this.abs = {}; this.parent = {};
    this.look = {}; this.M = []; this.F = []; this.P = []; this.N = []; this.K = []; this.G = []; this.O = []; this.SI = []; this.SW = [];
  }
  // ตำแหน่งเป็นพิกัดของโมเดล (ไม่ใช่เทียบกับกระดูกแม่) เพื่อให้ปั้นง่าย
  bone(name, parent, x, y, z) {
    const b = new THREE.Bone();
    b.name = name;
    const p = parent ? this.abs[parent] : [0, 0, 0];
    b.position.set(x - p[0], y - p[1], z - p[2]);
    b.userData.rest = b.position.clone();
    this.abs[name] = [x, y, z];
    this.b[name] = b;
    this.parent[name] = parent;
    this.names.push(name);
    if (parent) this.b[parent].add(b); else this.root = b;
    return b;
  }
  // วางชิ้นส่วนแข็งติดกระดูกเดียว: p/r/s เทียบกับจุดหมุนของกระดูกนั้น
  add(geo, color, { bone, p = [0, 0, 0], r = [0, 0, 0], s = 1, to = null, glow = 0, flat = false, jit = 0.04, paint = null, ord = 'XYZ', disp = 0, freq = 1.2, mat = null } = {}) {
    const o = bone ? this.abs[bone] : [0, 0, 0];
    const sc = Array.isArray(s) ? s : [s, s, s];
    _m.compose(V(o[0] + p[0], o[1] + p[1], o[2] + p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2], ord)), V(sc[0], sc[1], sc[2]));
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pa = g.attributes.position, na = g.attributes.normal;
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, yr = Math.max(1e-5, g.boundingBox.max.y - y0);
    _nm.getNormalMatrix(_m);
    const bi = bone ? this.names.indexOf(bone) : 0;
    const pos = [], nor = [], col = [];
    const flip = _m.determinant() < 0;
    const c1 = C(color), c2 = to ? C(to) : c1, c = new THREE.Color();
    for (let t = 0; t < pa.count; t += 3) {
      const j = 1 + (Math.random() - 0.5) * jit * 2;
      for (let q = 0; q < 3; q++) {
        const i = t + (flip ? 2 - q : q);
        _v.fromBufferAttribute(pa, i);
        c.copy(c1).lerp(c2, clamp((_v.y - y0) / yr, 0, 1)).multiplyScalar(j);
        _v.applyMatrix4(_m);
        _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
        if (paint) paint(_v, _n, c);
        pos.push(_v.x, _v.y, _v.z); nor.push(_n.x, _n.y, _n.z); col.push(c.r, c.g, c.b);
      }
    }
    if (disp) displace(pos, nor, disp, freq, o[0] + p[0], o[1] + p[1], o[2] + p[2]);
    this._push(pos, nor, col, glow, flat, () => [bi, 0, 1, 0], mat || this.matter(color), !!disp);
    return this;
  }
  // ท่อเนื้อโค้งตามจุด [x,y,z,rx,ry] ผูกกับโซ่กระดูกแบบไล่น้ำหนัก ใช้ปั้นลำตัว คอ งวง หาง ขา
  loft(points, chain, color, { up = [0, 1, 0], seg = 12, sub = 3, to = null, belly = null, bellyY = -0.35, paint = null, glow = 0, jit = 0.03, blend = 0.45, disp = 0, freq = 1.2, mat = null } = {}) {
    seg = Math.max(3, Math.round(seg * Rig.thin)); if (Rig.thin < 1 && sub > 2) sub--;
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const pts = [], n = points.length, full = points.map(p => (p.length > 4 ? p : [p[0], p[1], p[2], p[3], p[3]]));
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) {
      const t = k / sub, A = full[Math.max(0, i - 1)], B = full[i], D = full[i + 1], E = full[Math.min(n - 1, i + 2)];
      pts.push([0, 1, 2, 3, 4].map(j => (j > 2 ? Math.max(0.005, cr(A[j], B[j], D[j], E[j], t)) : cr(A[j], B[j], D[j], E[j], t))));
    }
    pts.push(full[n - 1]);
    const m = pts.length, U = V(...up), rings = [], nrm = [], w = [];
    for (let i = 0; i < m; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      const T = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const R = V().crossVectors(U, T).normalize(), W = V().crossVectors(T, R);
      const ring = [], rn = [];
      const slope = (a[4] - b[4]) / Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
      for (let k = 0; k < seg; k++) {
        const th = (k / seg) * TAU, cx = Math.cos(th), sy = Math.sin(th);
        ring.push(V(p[0], p[1], p[2]).addScaledVector(R, cx * p[3]).addScaledVector(W, sy * p[4]));
        rn.push(V().addScaledVector(R, cx / Math.max(0.05, p[3])).addScaledVector(W, sy / Math.max(0.05, p[4])).normalize().addScaledVector(T, clamp(slope, -1.5, 1.5)).normalize());
      }
      rings.push(ring); nrm.push(rn); w.push(this._weight(p, chain, blend));
    }
    const pos = [], nor = [], col = [], ws = [];
    const c1 = C(color), c2 = to ? C(to) : c1, cb = belly && C(belly), c = new THREE.Color();
    const put = (v, nn, i, j) => {
      c.copy(c1).lerp(c2, i / (m - 1));
      if (cb && nn.y < bellyY) c.lerp(cb, smooth((bellyY - nn.y) / 0.18));
      c.multiplyScalar(j);
      if (paint) paint(v, nn, c, i / (m - 1));
      pos.push(v.x, v.y, v.z); nor.push(nn.x, nn.y, nn.z); col.push(c.r, c.g, c.b); ws.push(w[i]);
    };
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg, j = 1 + (Math.random() - 0.5) * jit * 2;
      for (const [ii, kk] of [[i, k], [i, k2], [i + 1, k2], [i, k], [i + 1, k2], [i + 1, k]]) put(rings[ii][kk], nrm[ii][kk], ii, j);
    }
    for (const [i, dir] of [[0, -1], [m - 1, 1]]) {
      const a = pts[i], b = pts[i - dir], T = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
      const tip = V(a[0], a[1], a[2]).addScaledVector(T, Math.min(a[3], a[4]) * 0.45);
      for (let k = 0; k < seg; k++) {
        const k2 = (k + 1) % seg, A = dir > 0 ? k : k2, B = dir > 0 ? k2 : k;
        put(rings[i][A], nrm[i][A], i, 1); put(rings[i][B], nrm[i][B], i, 1); put(tip, T, i, 1);
      }
    }
    if (disp) displace(pos, nor, disp, freq);
    this._push(pos, nor, col, glow, false, i => ws[i], mat || this.matter(color), !!disp);
    return this;
  }
  _weight(p, chain, blend) {
    if (chain.length === 1) return [this.names.indexOf(chain[0]), 0, 1, 0];
    const J = chain.map(n => this.abs[n]);
    let best = 1e9, bs = 0;
    for (let i = 0; i < J.length - 1; i++) {
      const a = J[i], b = J[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
      const raw = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L;
      const t = clamp(raw, i === 0 ? -1 : 0, i === J.length - 2 ? 2 : 1);
      const D = Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
      if (D < best - 1e-6) { best = D; bs = i + t; }
    }
    const id = i => this.names.indexOf(chain[clamp(i, 0, chain.length - 1)]);
    const near = Math.round(bs), off = bs - near;
    if (near < 1 || near > chain.length - 1 || Math.abs(off) > blend) return [id(Math.floor(bs)), 0, 1, 0];
    const f = smooth((off + blend) / (2 * blend));
    return [id(near - 1), id(near), 1 - f, f];
  }
  matter(hex) { return this.look[hex] || MATTER[hex] || DEFAULT_MATTER; }
  _push(pos, nor, col, glow, flat, weight, mt = DEFAULT_MATTER, renorm = false) {
    const n = pos.length / 3, acc = new Map(), key = i => `${Math.round(pos[i * 3] * 500)},${Math.round(pos[i * 3 + 1] * 500)},${Math.round(pos[i * 3 + 2] * 500)}`;
    if (flat || renorm) for (let i = 0; i < n; i += 3) {
      const a = V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), b = V(pos[i * 3 + 3], pos[i * 3 + 4], pos[i * 3 + 5]).sub(a), c = V(pos[i * 3 + 6], pos[i * 3 + 7], pos[i * 3 + 8]).sub(a);
      b.cross(c); if (flat) b.normalize();
      for (let q = 0; q < 3; q++) { nor[(i + q) * 3] = b.x; nor[(i + q) * 3 + 1] = b.y; nor[(i + q) * 3 + 2] = b.z; }
    }
    const keys = [];
    for (let i = 0; i < n; i++) {
      const k = keys[i] = key(i), v = acc.get(k) || acc.set(k, [0, 0, 0]).get(k);
      v[0] += nor[i * 3]; v[1] += nor[i * 3 + 1]; v[2] += nor[i * 3 + 2];
    }
    for (let i = 0; i < n; i++) {
      const v = acc.get(keys[i]), l = Math.hypot(v[0], v[1], v[2]) || 1, w = weight(i);
      this.O.push(v[0] / l, v[1] / l, v[2] / l); if (renorm && !flat) { nor[i * 3] = v[0] / l; nor[i * 3 + 1] = v[1] / l; nor[i * 3 + 2] = v[2] / l; }
      this.M.push(mt[0], mt[1]); this.F.push(mt[2]);
      this.G.push(glow); this.SI.push(w[0], w[1], 0, 0); this.SW.push(w[2], w[3], 0, 0);
    }
    for (const x of pos) this.P.push(x);
    for (const x of nor) this.N.push(x);
    for (const x of col) this.K.push(x);
  }
  geometry(skinned) {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', this.P, 3); f('normal', this.N, 3); f('color', this.K, 3); f('aGlow', this.G, 1); f('aOut', this.O, 3); f('aMR', this.M, 2); f('aSf', this.F, 1);
    if (skinned) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4)); f('skinWeight', this.SW, 4); }
    return g;
  }
  // คืนกลุ่มพร้อมใช้: ตัวโมเดล + เส้นขอบ ใช้กระดูกชุดเดียวกัน
  build({ u, outline = 0.03, ink, nmap } = {}) {
    const grp = new THREE.Group(), g = this.geo || this.geometry(true);
    grp.add(this.root);
    grp.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(this.names.map(n => this.b[n]));
    this.u = u || charUniforms();
    const mats = [pbrMat(this.u, nmap)];
    if (outline) mats.push(outlineMat(outline, ink));
    this.meshes = mats.map((mat, i) => {
      const m = new THREE.SkinnedMesh(g, mat);
      m.frustumCulled = false;
      m.castShadow = i === 0; m.receiveShadow = i === 0;
      grp.add(m);
      m.bind(skel, new THREE.Matrix4());
      return m;
    });
    this.group = grp;
    return this;
  }
  // โมเดลแข็ง ไม่มีกระดูก (อาวุธ ก้อนหิน ฯลฯ)
  static({ u, outline = 0.02, ink, nmap = 2 } = {}) {
    const grp = new THREE.Group(), g = this.geometry(false), m = new THREE.Mesh(g, pbrMat(u, nmap));
    m.castShadow = true; m.receiveShadow = true;
    grp.add(m);
    if (outline) grp.add(new THREE.Mesh(g, outlineMat(outline, ink)));
    return grp;
  }
  world(name, off, out = V()) { return out.set(off ? off[0] : 0, off ? off[1] : 0, off ? off[2] : 0).applyMatrix4(this.b[name].matrixWorld); }
  dispose() {
    for (const m of this.meshes) { if (!this.geo) m.geometry.dispose(); m.material.dispose(); }
    this.meshes[0].skeleton.dispose();
  }
}
Rig.thin = 1;
