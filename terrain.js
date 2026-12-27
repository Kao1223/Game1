'use strict';
// ───────── ผืนดินแบบ quadtree LOD: ใกล้ละเอียด 2 unit ไกลหยาบลงเรื่อยๆ ─────────
const LEAF = 80, SEG = 40, ROOT = LEAF * 512, NV = SEG + 1;
const TERR_INDEX = (() => {
  const ix = [], id = (x, z) => z * NV + x;
  for (let z = 0; z < SEG; z++) for (let x = 0; x < SEG; x++) { const a = id(x, z), b = a + 1, c = a + NV, d = c + 1; if ((x + z) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b); }
  // ชายกระโปรงรอบแผ่น ปิดรอยแยกระหว่างแผ่นที่ละเอียดไม่เท่ากัน
  let s = NV * NV; const edge = (f, flip) => { for (let i = 0; i < SEG; i++) { const a = f(i), b = f(i + 1), c = s + i, d = c + 1; if (flip) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); } s += NV; };
  edge(i => id(i, 0), true); edge(i => id(i, SEG), false); edge(i => id(0, i), false); edge(i => id(SEG, i), true);
  return new THREE.BufferAttribute(new Uint16Array(ix), 1);
})();

// แผ่นไกลบนเครื่องเบา: ใช้จุดชุดเดิมแต่ข้ามทีละสอง เหลือสามเหลี่ยมหนึ่งในสี่
const TERR_HALF = (() => {
  const ix = [], id = (x, z) => z * NV + x; for (let z = 0; z < SEG; z += 2) for (let x = 0; x < SEG; x += 2) { const a = id(x, z), b = id(x + 2, z), c = id(x, z + 2), d = id(x + 2, z + 2); if ((x + z) & 2) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b); }
  let s = NV * NV; const edge = (f, flip) => { for (let i = 0; i < SEG; i += 2) { const a = f(i), b = f(i + 2), c = s + i, d = c + 2; if (flip) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); } s += NV; }; edge(i => id(i, 0), true); edge(i => id(i, SEG), false); edge(i => id(0, i), false); edge(i => id(SEG, i), true); return new THREE.BufferAttribute(new Uint16Array(ix), 1);
})();
// ผิวน้ำ: สร้างเฉพาะช่องที่พื้นต่ำกว่าคลื่น ส่วนที่จมอยู่ใต้ดินไม่ต้องวาด
const wetIndex = (pos, st) => { const k = st >= 8 ? 2 : 1, ix = [], y = i => pos[i * 3 + 1]; for (let z = 0; z < SEG; z += k) for (let x = 0; x < SEG; x += k) { const a = z * NV + x, b = a + k, c = a + NV * k, d = c + k; if (Math.min(y(a), y(b), y(c), y(d)) < 0.45) ix.push(a, c, b, b, c, d); } return new THREE.BufferAttribute(new Uint16Array(ix), 1); };

const TERR_COL = {};
function terrPalette() {
  if (TERR_COL.g) return TERR_COL;
  const v = h => { const c = C(h); return [c.r, c.g, c.b]; };
  TERR_COL.g = BIO.map(b => BIOMES[b].ground.map(v)); TERR_COL.r = BIO.map(b => v(BIOMES[b].rock)); TERR_COL.r2 = BIO.map(b => v(BIOMES[b].rock2));
  TERR_COL.sand = v('#ecd9a2'); TERR_COL.earth = v('#b3925f'); TERR_COL.bed = v('#5f8a78'); TERR_COL.snow = v('#f7f4ec'); TERR_COL.meru = v('#8d8798');
  return TERR_COL;
}

class Terrain {
  constructor(low, env) {
    this.low = low; this.k = low ? 0.8 : 1.0; this.group = new THREE.Group(); this.nodes = new Map(); this.queue = []; this.frame = 0; this.pool = [];
    this.ground = this.groundMat(env); this.water = this.waterMat(env);
    this.H = new Float32Array((NV + 2) * (NV + 2)); this.DX = new Float32Array((NV + 2) * (NV + 2)); this.DZ = new Float32Array((NV + 2) * (NV + 2));
  }
  reset(isl) { for (const n of this.nodes.values()) this.drop(n); this.nodes.clear(); this.queue = []; this.isl = isl; }
  drop(n) { if (n.mesh) { this.group.remove(n.mesh); if (n.wet) { this.group.remove(n.wet); n.wet.geometry.dispose(); } n.mesh.geometry.dispose(); n.mesh = n.wet = null; } }
  node(x, z, s) { const k = `${x},${z},${s}`; let n = this.nodes.get(k); if (!n) this.nodes.set(k, n = { k, x, z, s, mesh: null, wet: null, seen: 0, lo: 0, hi: 0 }); return n; }

  // เลือกแผ่นที่จะวาด: แตกย่อยเมื่อใกล้ และลูกทั้งสี่ต้องพร้อมก่อนจึงสลับ จะไม่มีรูโหว่
  select(p) {
    this.frame++; this.queue.length = 0; this.ready = true;
    const visit = n => {
      const dx = Math.max(0, Math.abs(p.x - n.x) - n.s / 2), dz = Math.max(0, Math.abs(p.z - n.z) - n.s / 2), d = Math.hypot(dx, dz); n.seen = this.frame;
      if (!n.mesh) { this.queue.push([-n.s * 1e3, n]); this.ready = false; return; }
      if (n.s > LEAF && d < n.s * this.k) {
        const q = n.s / 4, kids = [this.node(n.x - q, n.z - q, n.s / 2), this.node(n.x + q, n.z - q, n.s / 2), this.node(n.x - q, n.z + q, n.s / 2), this.node(n.x + q, n.z + q, n.s / 2)];
        let ok = true; for (const c of kids) { c.seen = this.frame; if (!c.mesh) { ok = false; this.queue.push([d - n.s, c]); } }
        if (ok) { kids.forEach(visit); return; } this.ready = false;
      }
      n.draw = this.frame;
    };
    visit(this.node(0, 0, ROOT));
    for (const n of this.nodes.values()) if (n.mesh) { const v = n.draw === this.frame; n.mesh.visible = v && n.hi > -4; if (n.wet) n.wet.visible = v; }
    if (this.frame % 240 === 0 && this.nodes.size > 260) for (const n of this.nodes.values()) if (n.seen < this.frame - 900) { this.drop(n); this.nodes.delete(n.k); }
  }
  // สร้างแผ่นที่ค้างอยู่ภายในเวลาที่กำหนด (มิลลิวินาที)
  work(ms) {
    if (!this.queue.length) return 0; const t0 = performance.now(); this.queue.sort((a, b) => a[0] - b[0]); let i = 0;
    for (; i < this.queue.length; i++) { if (i && performance.now() - t0 > ms) break; this.build(this.queue[i][1]); }
    return i;
  }
  build(n) {
    if (n.mesh) return;
    const { isl, H } = this, st = n.s / SEG, W = NV + 2, x0 = n.x - n.s / 2, z0 = n.z - n.s / 2, P = terrPalette(), tot = NV * NV + NV * 4;
    const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), col = new Float32Array(tot * 3), sur = new Float32Array(tot * 4), s = isl.t, wts = [];
    let lo = 1e9, hi = -1e9; isl.coarse = st > 20;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const inner = i > 0 && j > 0 && i <= NV && j <= NV; isl.sample(x0 + (i - 1) * st, z0 + (j - 1) * st, s); H[j * W + i] = s.h; if (inner) wts.push(s.w[0], s.w[1], s.w[2], s.w[3], s.e, s.m, s.l, s.rv); }
    isl.coarse = false;
    // Noise displacement ของหน้าผาและภูเขา: ดันจุดออกด้านข้างด้วย noise 3 มิติ (height field ทำเองไม่ได้) เกิดชะง่อน ร่อง และหินยื่น
    const DX = this.DX, DZ = this.DZ; DX.fill(0); DZ.fill(0); if (st <= 10) for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, a = i ? 1 : 0, b = i < W - 1 ? 1 : 0, c = j ? W : 0, d = j < W - 1 ? W : 0, gx = (H[k + b] - H[k - a]) / ((a + b) * st), gz = (H[k + d] - H[k - c]) / ((c + d) / W * st), g = Math.hypot(gx, gz); if (g < 1.0) continue;
      const x = x0 + (i - 1) * st, z = z0 + (j - 1) * st, y = H[k], q = (noise3(x * 0.085, y * 0.15, z * 0.085) + 0.55 * noise3(x * 0.21 + 9, y * 0.36, z * 0.21)) * 3.3 * smooth((g - 1.0) / 0.7); DX[k] = -gx / g * q; DZ[k] = -gz / g * q;
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
      const q = j * NV + i, k = (j + 1) * W + i + 1, h = H[k], x = x0 + i * st, z = z0 + j * st, a = q * 8, e = wts[a + 4], m = wts[a + 5], lava = wts[a + 6], rv = wts[a + 7], ux = 2 * st + DX[k + 1] - DX[k - 1], uy = H[k + 1] - H[k - 1], uz = DZ[k + 1] - DZ[k - 1], vx = DX[k + W] - DX[k - W], vy = H[k + W] - H[k - W], vz = 2 * st + DZ[k + W] - DZ[k - W];
      let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      pos[q * 3] = x - n.x + DX[k]; pos[q * 3 + 1] = h; pos[q * 3 + 2] = z - n.z + DZ[k]; nor[q * 3] = nx; nor[q * 3 + 1] = ny; nor[q * 3 + 2] = nz; if (h < lo) lo = h; if (h > hi) hi = h;
      const n1 = clamp(0.5 + 1.3 * fbm(x * 0.03 + 9, z * 0.03, 3), 0, 1), n2 = clamp(0.2 + 1.5 * fbm(x * 0.011 + 60, z * 0.011, 2), 0, 1) * 0.7;
      let R = 0, G = 0, B = 0, rr = 0, rg = 0, rb = 0; for (let b = 0; b < 4; b++) { const w = wts[a + b]; if (w < 0.004) continue; const g = P.g[b], r = P.r[b], r2 = P.r2[b]; R += w * lerp(lerp(g[0][0], g[1][0], n1), g[2][0], n2); G += w * lerp(lerp(g[0][1], g[1][1], n1), g[2][1], n2); B += w * lerp(lerp(g[0][2], g[1][2], n1), g[2][2], n2); rr += w * lerp(r[0], r2[0], n1); rg += w * lerp(r[1], r2[1], n1); rb += w * lerp(r[2], r2[2], n1); }
      const steep = smooth((0.93 - ny) / 0.14), sand = (1 - smooth((e - 50) / 90)) * (1 - steep), hiM = smooth((m - 0.1) / 0.16), snow = smooth((h - 430 + 160 * (n1 - 0.5)) / 130) * smooth((ny - 0.5) / 0.2);
      const rock = Math.max(steep, hiM * 0.85); rr = lerp(rr, P.meru[0], hiM); rg = lerp(rg, P.meru[1], hiM); rb = lerp(rb, P.meru[2], hiM);
      if (rock > 0.05) { const y = 0.86 + 0.3 * clamp(0.5 + 1.4 * fbm(h * 0.11 + x * 0.012, z * 0.012 + 33, 2), 0, 1); rr *= y; rg *= y; rb *= y; }   // ชั้นหินตามความสูง
      const mixc = (c, t) => { R = lerp(R, c[0], t); G = lerp(G, c[1], t); B = lerp(B, c[2], t); };
      mixc([rr, rg, rb], rock); mixc(P.sand, Math.max(sand, 0.8 * smooth((rv - 0.72) / 0.2) * (1 - wts[a + 3]) * (1 - wts[a + 1]) * (1 - rock))); mixc(P.snow, snow); if (h < 0) mixc(P.bed, smooth(-h / 0.7) * 0.75);
      if (isl.town && isl.inTown(x, z, 4)) mixc(P.earth, 0.82 * smooth((37 - Math.hypot(x - isl.town.x, z - isl.town.z) + 9 * (n1 - 0.5)) / 9));
      col[q * 3] = R; col[q * 3 + 1] = G; col[q * 3 + 2] = B;
      const E = wts[a + 3], mud = wts[a + 1] * smooth((0.75 - h) / 0.6);
      sur[q * 4] = rock * (1 - snow * 0.6); sur[q * 4 + 1] = Math.max(sand, snow * 0.5); sur[q * 4 + 2] = Math.max(E * (1 - rock), mud) * (1 - sand); sur[q * 4 + 3] = lava > 0.02 ? 1 + lava : E * (1 - sand) * (1 - steep) * smooth((e - 200) / 200);
    }
    const skirt = n.s * 0.03 + 0.6; let q = NV * NV; const cp = i => { for (let c = 0; c < 3; c++) { pos[q * 3 + c] = pos[i * 3 + c]; nor[q * 3 + c] = nor[i * 3 + c]; col[q * 3 + c] = col[i * 3 + c]; } pos[q * 3 + 1] -= skirt; for (let c = 0; c < 4; c++) sur[q * 4 + c] = sur[i * 4 + c]; q++; };
    for (let i = 0; i < NV; i++) cp(i); for (let i = 0; i < NV; i++) cp(SEG * NV + i); for (let i = 0; i < NV; i++) cp(i * NV); for (let i = 0; i < NV; i++) cp(i * NV + SEG);
    const g = new THREE.BufferGeometry(); g.setIndex(this.low && n.s >= LEAF * 4 ? TERR_HALF : TERR_INDEX);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sur, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (lo + hi) / 2, 0), Math.hypot(n.s * 0.7072, (hi - lo) / 2 + skirt));
    n.lo = lo; n.hi = hi; const M = n.mesh = new THREE.Mesh(g, this.ground); M.position.set(n.x, 0, n.z); M.receiveShadow = n.s <= LEAF * 2; M.visible = false; this.group.add(M);
    // น้ำใช้ geometry เดียวกัน: shader กดให้แบนที่ y=0 แล้วใช้ความสูงเดิมเป็นความลึก
    if (lo < 0) { const wg = new THREE.BufferGeometry(); wg.setIndex(wetIndex(pos, st)); wg.setAttribute('position', g.attributes.position); wg.boundingSphere = g.boundingSphere; const w = n.wet = new THREE.Mesh(wg, this.water); w.position.set(n.x, 0, n.z); w.visible = false; w.renderOrder = 1; this.group.add(w); }
  }

  groundMat(env) {
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    gm.onBeforeCompile = s => {
      Object.assign(s.uniforms, env, { uGA: { value: normalTexture('soil', 'rock') }, uGB: { value: normalTexture('sand', 'crust') } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aS; varying vec4 vS, vL; varying vec3 vW, vWN;` + NOISE_GLSL).replace('#include <begin_vertex>', `#include <begin_vertex>
        vS = aS; vWN = normal; vW = (modelMatrix * vec4(position, 1.0)).xyz; vL = vec4(cloudShade(vW.xz), 0.0, 0.0, 0.0);
        if (aS.w > 0.01) { vL.y = min(aS.w, 1.0) * smoothstep(0.42, 0.62, nz2(vW.xz, 130.0).r); vL.zw = (nz2(vW.xz + uT * 0.12, 60.0).rg - 0.5) * 2.2; }`);
      s.fragmentShader = pbrFrag(s.fragmentShader).replace('#include <common>', `#include <common>
        ${SKYENV_GLSL}
        varying vec4 vS, vL; varying vec3 vW, vWN; uniform sampler2D uGA, uGB; uniform vec3 uC2, uC3;` + NOISE_GLSL + EDGE_GLSL)
        // ความหยาบตามชนิดผิว: ดินด้าน หินมันนิดๆ ทรายเปียก/โคลนริมน้ำวาว หิมะกึ่งเงา
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(mix(0.95, 0.74, vS.x), 0.82, vS.y), 0.7, vS.z * 0.6); roughnessFactor = mix(roughnessFactor, 0.2 + 0.2 * uNight, wet * 0.85);')
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vW.xz; float nearK = 1.0 - smoothstep(90.0, 420.0, length(vViewPosition)), soft = 1.0 - max(vS.x, vS.y);
        vec4 bg = nz(p, 46.0); float big = bg.g;
        if (nearK > 0.0) {
          float mid = nz2(p, 21.0).g; vec4 fine = nz(p, 15.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uC2, 0.3 * edge(0.6, mid) * soft * nearK);
          diffuseColor.rgb = mix(diffuseColor.rgb, uC3, 0.18 * edge(0.8, 1.0 - mid) * soft * nearK);
          diffuseColor.rgb *= 1.0 + nearK * (0.09 * edge(0.86, fine.a) - 0.08 * edge(0.86, 1.0 - fine.a));
        }
        diffuseColor.rgb *= 1.0 - 0.12 * edge(0.55, big) - 0.09 * edge(0.8, big);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.8, 0.9), vL.x);
        float wet = nearK * (1.0 - vS.x * 0.6) * (1.0 - smoothstep(0.05, 0.42 + 0.35 * bg.r, vW.y)); diffuseColor.rgb *= 1.0 - 0.42 * wet;
        if (vW.y < -0.05) { // ลายแสงหักเหใต้น้ำตื้น
          vec2 cw = (nz(p + uT * 0.35, 17.0).rg - 0.5) * 2.4; float ca = nz2(p + cw - uT * vec2(0.22, 0.13), 8.0).b * nz(p - cw + uT * 0.2, 9.0).b;
          diffuseColor.rgb += uSunC * diffuseColor.rgb * 1.6 * smoothstep(0.55, 0.9, ca) * exp(vW.y * 0.5) * nearK;
        }`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (nearK > 0.0) { // ผสม normal map ตามชนิดผิว: ดิน ทราย เปลือกแตก หิน (หินบนหน้าผาฉายจากด้านข้าง)
          vec4 A = texture2D(uGA, p / 3.1) * 2.0 - 1.0, B = texture2D(uGB, p / 7.5) * 2.0 - 1.0; A.rg = A.rg * 0.6 + (texture2D(uGA, p.yx / 11.0).rg * 2.0 - 1.0) * 0.4; float so = clamp(1.0 - vS.x - vS.y - vS.z, 0.0, 1.0);
          vec2 t = A.rg * so * 0.42 + B.rg * vS.y * 0.6 + B.ba * vS.z * 0.85; vec3 d = vec3(t.x, 0.0, t.y);
          if (vS.x > 0.02) { vec3 wn = normalize(vWN); bool xx = abs(wn.x) > abs(wn.z); vec2 r = texture2D(uGA, (xx ? vW.zy : vW.xy) / 12.0).ba * 2.0 - 1.0, f = texture2D(uGA, p / 12.0).ba * 2.0 - 1.0; d += vS.x * 1.15 * mix(vec3(f.x, 0.0, f.y), xx ? vec3(0.0, r.y, r.x) : vec3(r.x, r.y, 0.0), smoothstep(0.92, 0.7, wn.y)); }
          normal = normalize(normal + mat3(viewMatrix) * d * nearK);
        }
        if (nearK < 1.0 && vS.x > 0.04) { // ภูเขาไกล: เลือกขนาดลายตามระยะ ลายบนจอจึงละเอียดเท่าเดิมไม่ว่าจะห่างกี่กิโล
          vec3 wn = normalize(vWN); bool xx = abs(wn.x) > abs(wn.z); float lv = log2(max(length(vViewPosition), 60.0) / 60.0), l0 = floor(lv), z0 = 22.0 * exp2(l0); vec2 c = xx ? vW.zy : vW.xy;
          vec2 r = mix(texture2D(uGA, c / z0).ba, texture2D(uGA, c / (z0 * 2.0)).ba, lv - l0) * 2.0 - 1.0; normal = normalize(normal + mat3(viewMatrix) * (xx ? vec3(0.0, r.y, r.x) : vec3(r.x, r.y, 0.0)) * vS.x * (1.0 - nearK) * 1.1);
        }`)
        .replace('#include <output_fragment>', `
        if (vL.y > 0.01) {
          float vein = nz(p + vL.zw, 40.0).b, beat = 0.5 + 0.5 * sin(uT * 1.1 + bg.r * 14.0);
          outgoingLight = mix(outgoingLight, vec3(0.42, 0.035, 0.012), 0.75 * vL.y * smoothstep(0.78, 0.93, vein));
          outgoingLight = mix(outgoingLight, mix(vec3(0.95, 0.16, 0.02), vec3(1.0, 0.5, 0.08), smoothstep(0.955, 0.99, vein)) * (0.85 + 0.55 * beat + 0.3 * uNight), vL.y * edge(0.93, vein));
        }
        if (vS.w > 1.02) { // ธารลาวา: เปลือกดำแตกเป็นแพ ไหลช้าๆ เห็นเนื้อร้อนตามรอยแยก
          vec2 lp = p + vL.zw * 2.0; float fl = smoothstep(1.02, 1.35, vS.w), c1 = nz(lp + uT * vec2(0.3, 0.22), 34.0).b, c2 = nz(p.yx - uT * vec2(0.14, 0.2), 15.0).g, fine = nz(lp + uT * vec2(0.16, 0.1), 5.5).g, crack = nz2(lp + uT * vec2(0.1, 0.06), 9.0).b, hot = smoothstep(0.52, 0.95, c1 * 0.8 + c2 * 0.35 + (fine - 0.5) * 0.45);
          vec3 crust = vec3(0.05, 0.017, 0.02) * (0.5 + uAmb) * (0.6 + 0.9 * fine) + vec3(1.05, 0.2, 0.02) * smoothstep(0.8, 0.97, crack) * (0.35 + 0.65 * smoothstep(0.25, 0.6, c1));
          outgoingLight = mix(outgoingLight, mix(crust, mix(vec3(0.7, 0.075, 0.008), vec3(1.35, 0.55, 0.07), hot * hot * (0.55 + 0.6 * fine)), smoothstep(0.02, 0.4, hot)), fl);
        }
        #include <output_fragment>`);
    };
    return gm;
  }
  // น้ำ: คลื่นจริงจาก noise displacement, normal สองชั้น, fresnel, สะท้อนฟ้า/แดด/จันทร์, แสงทะลุสันคลื่น, ดูดแสงตามความลึก, ฟองริมฝั่ง
  waterMat(env) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...env, uGA: { value: normalTexture('soil', 'rock') } },
      vertexShader: `#include <fog_pars_vertex>
        ${NOISE_GLSL} varying vec2 u; varying float vD, vH; varying vec3 vV;
        void main(){
          vec4 w = modelMatrix * vec4(position.x, 0.0, position.z, 1.0); u = w.xz; vD = -position.y;
          float dist = distance(cameraPosition, w.xyz), amp = smoothstep(0.3, 5.0, vD) * (1.0 - smoothstep(180.0, 520.0, dist));
          vH = (texture2D(uN, u / 64.0 + uT * vec2(0.012, 0.007)).r + texture2D(uN, u.yx / 41.0 - uT * vec2(0.015, 0.01)).r - 1.0) * amp; w.y += vH * 0.75;
          vV = cameraPosition - w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `#include <fog_pars_fragment>
        varying vec2 u; varying float vD, vH; varying vec3 vV; uniform vec3 uWat; uniform sampler2D uGA;${SKYENV_GLSL}${NOISE_GLSL}${EDGE_GLSL}
        void main(){
          float d = vD - 0.02 - 0.1 * nz(u, 11.0).g - 0.02 * sin(uT * 1.3 + u.x * 0.4); if (d < 0.0) discard;   // ริมน้ำเว้าแหว่งและซัดเบาๆ
          float dist = length(vV), nk = 1.0 - smoothstep(60.0, 600.0, dist); vec3 V = vV / dist;
          vec2 n2 = (texture2D(uGA, u / 14.0 + uT * vec2(0.016, 0.011)).rg + texture2D(uGA, u / 23.0 - uT * vec2(0.012, 0.018)).rg - 1.0) * (0.16 + 0.34 * nk);
          vec3 N = normalize(vec3(n2.x, 1.0, n2.y)); float nv = clamp(dot(N, V), 0.0, 1.0), fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
          vec3 body = mix(uWat, uWat * 0.55, smoothstep(0.1, 0.9, vD)); body = mix(body, uWat * vec3(0.22, 0.34, 0.42), smoothstep(1.0, 14.0, vD)); body *= 0.35 + 0.65 * uAmb;
          body += uWat * uSunC * (0.35 * smoothstep(0.05, 0.5, vH) + 0.5 * pow(max(dot(-V, uSunD), 0.0), 4.0) * smoothstep(0.0, 0.4, vH));      // แสงทะลุสันคลื่น
          vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 col = mix(body, skyEnv(R, 0.06), clamp(fr * 1.15, 0.0, 0.92));
          vec3 H = normalize(V + uSunD); float nh = clamp(dot(N, H), 0.0, 1.0), fw = length(fwidth(N.xz)), cl = 1.0 - smoothstep(0.015, 0.09, fw); col += uSunC * (1.6 * pow(nh, mix(60.0, 260.0, cl)) * mix(0.35, 1.0, cl) + 4.0 * smoothstep(0.9986, 0.9996, nh) * cl * (1.0 - 0.6 * uNight)) * (0.4 + 0.6 * nk);
          vec2 w = (nz(u + uT * 0.35, 17.0).rg - 0.5) * 2.4; float net = nz2(u + w - uT * vec2(0.22, 0.13), 13.0).b, shore = 1.0 - smoothstep(0.0, 0.05 + 0.08 * nz2(u - uT * 0.25, 8.0).r, d);
          vec3 foam = (uSkyC * 0.55 + uSunC * 0.5) * (0.25 + 0.75 * uAmb); col = mix(col, foam, 0.32 * edge(0.92, net) * nk * (1.0 - smoothstep(2.0, 9.0, vD)) + 0.6 * edge(0.5, shore) + 0.55 * smoothstep(0.34, 0.5, vH) * edge(0.72, net));
          col *= mix(vec3(1.0), vec3(0.76, 0.82, 0.9), cloudShade(u));
          gl_FragColor = vec4(col, mix(0.42, 0.88, smoothstep(0.0, 0.6, vD)) + 0.12 * smoothstep(1.0, 4.0, vD));
          #include <encodings_fragment>
          #include <fog_fragment>
        }`,
    });
  }
}
