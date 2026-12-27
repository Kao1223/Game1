'use strict';
// ───────── เกาะสุ่มจาก seed: 20,000 × 20,000 unit ─────────
// ทุกอย่างคำนวณจากฟังก์ชันของ (x,z) จึงไม่ต้องเก็บแผนที่ทั้งเกาะไว้ในหน่วยความจำ
const WORLD_SIZE = 20000, HALF = WORLD_SIZE / 2, LAND_R = 7300, MERU_R = 2800;
const BIO = ['forest', 'swamp', 'cliff', 'ember'];           // ลำดับเดียวกับ BEAST_IDS
const NAME_A = ['สุวรรณ', 'นิล', 'มรกต', 'รัตน', 'จันทร์', 'สุริย', 'เมฆ', 'บุษรา', 'ไพฑูรย์', 'วารี', 'กาหลง', 'พยับ'];
const NAME_B = ['มาลี', 'คีรี', 'นาคา', 'วนา', 'ธารา', 'มณี', 'พนา', 'สมุทร', 'หมอก', 'ลีลา'];
const newSeed = () => (Math.random() * 0x7fffffff) | 0;

class Island {
  constructor(seed) {
    const r = rng(seed); Object.assign(this, { seed, r, ox: r() * 256, oz: r() * 256 });
    this.name = 'เกาะ' + NAME_A[r() * NAME_A.length | 0] + NAME_B[r() * NAME_B.length | 0];
    const a0 = r() * TAU, ord = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = r() * (i + 1) | 0; [ord[i], ord[j]] = [ord[j], ord[i]]; }
    this.anchor = []; ord.forEach((b, i) => { const a = a0 + i * PI / 2 + (r() - 0.5) * 0.55, d = 4300 + r() * 1100; this.anchor[b] = { x: Math.cos(a) * d, z: Math.sin(a) * d }; });
    this.flats = new Map(); this.gk = new Map(); this.F = new Float64Array(7); this.ci = NaN; this.coarse = false; this.s = this.blank(); this.t = this.blank(); this.kc = new Map();
    this.vol = this.volcano();
    this.lands = [0, 1, 2, 3].map(b => this.territory(b)); this.town = this.village();
    this.kc.clear(); // เขาหินที่คำนวณระหว่างวางอาณาเขตอาจทับลานที่เพิ่งวาง ให้คิดใหม่
    for (const t of this.lands) { for (const [a, b] of [[0, 1], [0, 2]]) this.road(t.spots[a], t.spots[b]); t.trail = this.trail(t); this.pave(t.trail.pts, 2); }
  }
  blank() { return { h: 0, e: 0, m: 0, l: 0, rv: 0, w: [0, 0, 0, 0], raw: 0 }; }

  // ค่าที่เปลี่ยนช้า (ชายฝั่ง น้ำหนักไบโอม ความขรุขระ) คำนวณที่จุดกริดทุก 32 unit แล้วเกลี่ยระหว่างจุด เร็วกว่าคิดทุกพิกเซลหลายเท่า
  low(x, z, F) {
    const ox = this.ox, oz = this.oz, d = Math.hypot(x, z), w = F;
    const wx = x + 2300 * fbm(x * 0.00033 + ox, z * 0.00033 + oz, 3), wz = z + 2300 * fbm(x * 0.00033 + ox + 90, z * 0.00033 + oz + 40, 3);
    // เขตไบโอม: Voronoi รอบจุดยึด 4 จุด บิดด้วย noise ให้แทรกกันเป็นหย่อม
    const p = 3000 * fbm(x * 0.00036 + ox + 30, z * 0.00036 + oz + 70, 3), q = 3000 * fbm(x * 0.00036 + ox + 130, z * 0.00036 + oz + 10, 3);
    let mn = 1e9, sum = 0, near = 1e9; for (let i = 0; i < 4; i++) { const a = this.anchor[i]; near = Math.min(near, Math.hypot(x - a.x, z - a.z)); w[i] = Math.hypot(wx - a.x, wz - a.z) + (i < 2 ? p : q) * (i & 1 ? 1 : -1); if (w[i] < mn) mn = w[i]; }
    // ชายฝั่ง: คลื่นยาวทำอ่าวและแหลม คลื่นสั้นทำรอยเว้า; รอบจุดยึดรับประกันว่าเป็นแผ่นดิน และไม่ล้นขอบ 20,000
    let e = LAND_R + 7200 * fbm(x * 0.00015 + ox + 60, z * 0.00015 + oz + 20, 2) + 1500 * fbm(x * 0.0006 + ox + 160, z * 0.0006 + oz + 120, 4) - d;
    F[4] = Math.min(Math.max(e, 1900 - near + 0.9 * q), 9450 + 500 * fbm(x * 0.0008 + ox, z * 0.0008, 3) - d);
    for (let i = 0; i < 4; i++) sum += (w[i] = Math.exp((mn - w[i]) / 130)); for (let i = 0; i < 4; i++) w[i] /= sum;
    // F[5] = ความขรุขระของย่านนั้น: 0 ทุ่งโล่ง → 1 เขาชันซับซ้อน, F[6] = ความกว้างทางลาดของหน้าผา
    const X = x + ox * 1000, Z = z + oz * 1000; F[5] = smooth(0.55 + 1.9 * fbm(X * 0.0013 + 11, Z * 0.0013, 2)); F[6] = lerp(0.2, 0.95, smooth(0.5 + 2.2 * fbm(X * 0.006 + 3, Z * 0.006 + 8, 2))); return F;
  }
  knot(i, j) { const k = i * 65536 + j; let F = this.gk.get(k); if (!F) { if (this.gk.size > 60000) this.gk.clear(); this.gk.set(k, F = this.low(i * 32, j * 32, new Float64Array(7))); } return F; }
  // ความสูงดิบ + น้ำหนักไบโอม. e = ระยะจากชายฝั่ง (ลบ = ในทะเล), m = ส่วนของเขาพระสุเมรุ, l = ลาวา, rv = ร่องน้ำ
  raw(x, z, o) {
    const ox = this.ox, oz = this.oz, d = Math.hypot(x, z), w = o.w; let F = this.F;
    if (this.coarse) this.low(x, z, F); else {
      const u = x / 32, t = z / 32, i = Math.floor(u), j = Math.floor(t), a = u - i, b = t - j; if (i !== this.ci || j !== this.cj) { this.ci = i; this.cj = j; this.K = [this.knot(i, j), this.knot(i + 1, j), this.knot(i, j + 1), this.knot(i + 1, j + 1)]; }
      const [A, B, C, D] = this.K, p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, s = a * b; for (let n = 0; n < 7; n++) F[n] = A[n] * p + B[n] * q + C[n] * r + D[n] * s;
    }
    const e = o.e = F[4], R = F[5], ramp = F[6]; w[0] = F[0]; w[1] = F[1]; w[2] = F[2]; w[3] = F[3];
    let vd = 9; const v = this.vol; if (v) { vd = Math.hypot(x - v.x, z - v.z) / v.r; if (vd < 1.2) { const t = 1 - smooth((vd - 0.7) / 0.5); for (let i = 0; i < 4; i++) w[i] = i === 3 ? lerp(w[i], 1, t) : w[i] * (1 - t); } }
    o.m = 0; o.l = 0; o.rv = 0; if (e < 0) return (o.h = Math.max(-45, e * 0.055));
    const k = smooth((e - 60) / 520), X = x + ox * 1000, Z = z + oz * 1000; let h = 24 * (1 - Math.exp(-e / 480));
    const step = (y, s, sh) => { const u = y / s, i = Math.floor(u); return s * (i + smooth((u - i - 0.5) / sh + 0.5)); };   // หน้าผาเป็นชั้น เว้นทางลาดไว้เป็นช่วงๆ
    if (w[0] > 0.01) { let y = 38 * fbm(X * 0.0021, Z * 0.0021, 4) + 16 + R * 36 * ridged(X * 0.0047 + 20, Z * 0.0047, 3); y = lerp(y, step(y, 9.5, ramp), smooth(R * 2.2 - 0.5)); h += k * w[0] * (y - 16); }                 // เนินป่า ผาหินเตี้ย
    if (w[2] > 0.01) { let y = 46 + 118 * fbm(X * 0.0015, Z * 0.0015 + 50, 4) + R * 22 * ridged(X * 0.006, Z * 0.006 + 30, 2); y = step(y, 21, Math.max(0.24, ramp * 0.8)); h += k * w[2] * y; }                                                  // เมซาขั้นบันได
    if (w[3] > 0.01) { const u = ridged(X * 0.0026, Z * 0.0026 + 90, 3), s = ridged(X * 0.0085 + 5, Z * 0.0085, 2); h += k * w[3] * smooth(vd) * (10 + 62 * u * u + R * 24 * s * s * s); }                                                      // สันหินคม
    if (w[1] > 0.01) { const y = 0.5 + 3.2 * fbm(X * 0.011, Z * 0.011, 3) + (4 + 6 * R) * smooth((fbm(X * 0.0052 + 60, Z * 0.0061, 3) - 0.04) / 0.2); h = lerp(h, y, w[1] * k); if (w[1] > 0.5) h = Math.max(h, lerp(h, -0.85, k)); }              // บึงตื้นลุยได้ สลับเกาะดอน
    if (vd < 1) { // ภูเขาไฟ: กรวย ร่องน้ำเซาะ ปากปล่อง
      const a = Math.atan2(z - v.z, x - v.x) + 0.5 * fbm(X * 0.0035, Z * 0.0035, 2), g = ridged(Math.cos(a) * 3.1 + ox, Math.sin(a) * 3.1 + vd * 1.3, 3), up = 1 - vd; h += k * v.h * (Math.pow(up, 1.5) + 0.2 * up * vd * 2.4 * (g - 0.5)); if (vd < 0.14) h -= v.h * 0.26 * smooth((0.14 - vd) / 0.07); o.l = 1 - smooth((vd - 0.055) / 0.02);
    }
    // แม่น้ำ: ร่องน้ำคดเคี้ยวกัดผ่านทุกดินแดน (ในป่าเพลิงเป็นธารลาวาที่แข็งตัวบนผิว)
    const rn = Math.abs(fbm(X * 0.0009 + 5, Z * 0.0009 + 70, 3)); if (rn < 0.075 && d > MERU_R * 0.72 && vd > 0.9) {
      const t = rn / 0.075, c = (1 - smooth((t - 0.17) / 0.83)) * smooth((d / MERU_R - 0.72) / 0.3) * smooth((vd - 0.9) / 0.25), bed = lerp(-0.85, 1.2, w[3]); h = lerp(h, Math.min(h, bed), c * (1 - 0.7 * w[1])); o.rv = c; o.l = Math.max(o.l, w[3] * smooth((c - 0.93) / 0.05));
    }
    h += k * (1 - w[1]) * (1 - 0.8 * o.rv) * 1.3 * fbm(X * 0.04, Z * 0.04, 2);
    // ที่สูงทุกแห่งและเขาพระสุเมรุ: noise displacement หลายความถี่ บิดโดเมนก่อน ให้เกิดสันเขา ร่องผา และหินโผล่
    const hi = smooth((h - 42) / 45) * (1 - w[1]); let m = 0;
    if (d < MERU_R) { m = o.m = 1 - d / MERU_R; h += m * m * 1250 * (0.7 + 0.5 * ridged(X * 0.0016, Z * 0.0016, 4)); }
    if (hi > 0.01 || m > 0) {
      const q1 = 60 * fbm(X * 0.007, Z * 0.007 + 20, 2), q2 = 60 * fbm(X * 0.007 + 50, Z * 0.007, 2), A = Math.min(1, m * 3.2), rd = ridged((X + q1) * 0.0068, (Z + q2) * 0.0068, 3) - 0.5, rf = ridged((X + q2) * 0.024, (Z - q1) * 0.024, 2) - 0.5;
      h += Math.max(A * 120, hi * 10) * rd + Math.max(A * 30, hi * 7) * rf + A * 7 * fbm(X * 0.09, Z * 0.09, 2);
    }
    return (o.h = h);
  }
  sample(x, z, o = this.s) {
    let h = this.raw(x, z, o); const L = this.flats.get(((x + 32768) >> 7) * 4096 + ((z + 32768) >> 7));
    if (L) for (const f of L) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r + f.f) h = lerp(h, f.y + f.n * fbm(x * 0.07, z * 0.07 + 7, 2), smooth((f.r + f.f - d) / f.f)); }
    o.h = h; return o;
  }
  height(x, z) { return this.sample(x, z).h; }
  slope(x, z, d = 1.5) { const h = this.height(x, z); return Math.hypot(this.height(x + d, z) - h, this.height(x, z + d) - h) / d; }
  flat(x, z, y, r, f, n = 0.35, road = false) {
    const q = { x, z, y, r, f, n, road }, R = r + f;
    for (let i = (x - R + 32768) >> 7; i <= (x + R + 32768) >> 7; i++) for (let j = (z - R + 32768) >> 7; j <= (z + R + 32768) >> 7; j++) { const k = i * 4096 + j; if (!this.flats.has(k)) this.flats.set(k, []); this.flats.get(k).push(q); }
    return q;
  }
  biomeAt(x, z) { const w = this.sample(x, z, this.t).w; let b = 0; for (let i = 1; i < 4; i++) if (w[i] > w[b]) b = i; return b; }

  // ── อาณาเขตของอสูรหนึ่งตัว: ลาน 3 แห่ง (แห่งที่ 3 คือรัง) กับแคมป์ใกล้ๆ ──
  find(b, cx, cz, r0, r1, far, tries = 90) {
    let best = null, bs = 1e9; const r = this.r;
    for (let i = 0; i < tries; i++) {
      const a = r() * TAU, d = lerp(r0, r1, Math.sqrt(r())), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = this.sample(x, z, this.t), h = s.h;
      if (s.e < 320 || s.m > 0.05) continue;
      let v = (1 - s.w[b]) * 60; if (h < (b === 1 ? 0.1 : 1.2)) v += 25;
      for (const [q, m] of far) { const D = Math.hypot(x - q.x, z - q.z); if (D < m) v += (m - D) * 0.5; }
      for (const [dx, dz] of [[34, 0], [-34, 0], [0, 34], [0, -34]]) v += Math.abs(this.height(x + dx, z + dz) - h) * 0.7;
      if (v < bs) { bs = v; best = { x, z, h }; }
    }
    return best;
  }
  territory(b) {
    const A = this.anchor[b], mk = (p, r, f) => { const y = Math.max(p.h, b === 1 ? 0.5 : 1.3); this.flat(p.x, p.z, y, r, f); return { x: p.x, z: p.z, y }; };
    const s0 = mk(this.find(b, A.x, A.z, 0, 900, []) || { ...A, h: 3 }, 42, 46);
    const s1 = mk(this.find(b, s0.x, s0.z, 150, 230, [[s0, 150]]) || { x: s0.x + 180, z: s0.z, h: s0.y }, 40, 44);
    const s2 = mk(this.find(b, s0.x, s0.z, 150, 240, [[s0, 150], [s1, 140]]) || { x: s0.x, z: s0.z + 180, h: s0.y }, 40, 44);
    const camp = mk(this.find(b, s0.x, s0.z, 320, 430, [[s0, 300], [s1, 200], [s2, 200]]) || { x: s0.x - 340, z: s0.z, h: s0.y }, 11, 26);
    return { b, id: BEAST_IDS[b], spots: [s0, s1, s2], den: s2, camp, start: this.r() * 2 | 0 };
  }
  // หมู่บ้านพราน: ลานราบในป่า ห่างจากอาณาเขตอสูร
  village() {
    const A = this.anchor[0], keep = []; for (const t of this.lands) { for (const s of t.spots) keep.push([s, 520]); keep.push([t.camp, 420]); }
    const p = this.find(0, A.x, A.z, 700, 1700, keep, 60) || { x: A.x + 900, z: A.z, h: 6 }, y = clamp(p.h, 2.4, 40); this.flat(p.x, p.z, y, 47, 58, 0); return { x: p.x, z: p.z, y };
  }
  // ภูเขาไฟหนึ่งลูกในป่าเพลิง ห่างจากอาณาเขตพอให้เห็นเป็นฉากหลัง
  volcano() {
    const A = this.anchor[3], r = this.r; let best = null, bs = -1e9; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 2300 + r() * 500, x = A.x + Math.cos(a) * d, z = A.z + Math.sin(a) * d; this.raw(x, z, this.t); let v = Math.min(this.t.e, 1500) + 500 * this.t.w[3]; if (Math.hypot(x, z) < MERU_R + 1000) v -= 3000; for (let b = 0; b < 3; b++) if (Math.hypot(x - this.anchor[b].x, z - this.anchor[b].z) < 2700) v -= 2500; if (v > bs) { bs = v; best = { x, z }; } }
    return bs > 700 ? { ...best, r: 950, h: 360 + r() * 120 } : null;
  }
  // ปรับแนวทางเดินให้ลาดพอเดินได้เสมอ: เกลี่ยความสูงตามแนวทางจนชันไม่เกิน g โดยตรึงส่วนที่อยู่ในลานและแคมป์ไว้
  pave(pts, every, g = 0.5) {
    const n = pts.length; if (n < 3) return; const fix = pts.map((p, i) => i === 0 || i === n - 1 || this.lands.some(t => Math.hypot(p.x - t.camp.x, p.z - t.camp.z) < 12 || t.spots.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 43)));
    let H = pts.map(p => Math.max(this.height(p.x, p.z), -0.55)), L = pts.map((p, i) => i ? Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 1);
    for (let it = 0; it < 60; it++) { let mx = 0; for (let i = 1; i < n; i++) if (!fix[i] || !fix[i - 1]) mx = Math.max(mx, Math.abs(H[i] - H[i - 1]) / L[i]); if (mx < g) break; for (let q = 0; q < 14; q++) { for (let i = 1; i < n - 1; i++) if (!fix[i]) H[i] = (H[i - 1] + H[i] * 0.4 + H[i + 1]) / 2.4; for (let i = n - 2; i > 0; i--) if (!fix[i]) H[i] = (H[i - 1] + H[i] * 0.4 + H[i + 1]) / 2.4; } }
    const F = []; for (let i = 0; i < n; i += every) if (!fix[i]) F.push([pts[i].x, pts[i].z, H[i]]); for (const [x, z, y] of F) this.flat(x, z, y, 3.4, 7.5, 0.15, true);
  }
  road(a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 7), px = -(b.z - a.z), pz = b.x - a.x, l = Math.hypot(px, pz), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, w = 26 * Math.sin(t * PI) * fbm(t * 3 + a.x, b.z * 0.1, 2); pts.push({ x: lerp(a.x, b.x, t) + px / l * w, z: lerp(a.z, b.z, t) + pz / l * w }); } this.pave(pts, 1); }
  onRoad(x, z, pad = 0) { const L = this.flats.get(((x + 32768) >> 7) * 4096 + ((z + 32768) >> 7)); if (L) for (const f of L) if (f.road && Math.hypot(x - f.x, z - f.z) < f.r + pad) return true; return false; }
  inTown(x, z, pad = 0) { const t = this.town; return !!t && Math.hypot(x - t.x, z - t.z) < 50 + pad; }
  nearLand(x, z, spot, camp) { if ((spot || camp) && this.inTown(x, z)) return true; for (const t of this.lands || []) { for (const s of t.spots) if (Math.hypot(x - s.x, z - s.z) < spot) return true; if (Math.hypot(x - t.camp.x, z - t.camp.z) < camp) return true; } return false; }

  // เสาหินปูนยักษ์: สูงสุดหนึ่งต้นต่อช่อง 320 unit
  karst(cx, cz) {
    const k = cx * 8192 + cz; if (this.kc.has(k)) return this.kc.get(k);
    const r = rng(this.seed ^ Math.imul(cx + 500, 73856093) ^ Math.imul(cz + 500, 19349663)), x = (cx + 0.15 + r() * 0.7) * 320, z = (cz + 0.15 + r() * 0.7) * 320, s = this.sample(x, z, this.t);
    let o = null; const sea = s.e < -90 && s.e > -900, p = sea ? 0.3 : s.w[2] * 0.62 + s.w[0] * 0.34 + s.w[1] * 0.34 + s.w[3] * 0.38, sc = 0.7 + r() * 1.1;
    if (r() < p && (s.e > 160 || sea) && s.m < 0.12 && !this.inTown(x, z, 40) && !this.onRoad(x, z, 12 * sc + 4) && !this.nearLand(x, z, 62 + 12 * sc, 48 + 12 * sc)) o = { x, z, y: s.h - 5, s: sc, ry: r() * TAU, v: r() * 2 | 0, b: this.biomeAt(x, z), r: 9.6 * sc };
    this.kc.set(k, o); return o;
  }
  karstNear(x, z, rad) { const c = Math.floor(x / 320), d = Math.floor(z / 320); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = this.karst(c + i, d + j); if (k && Math.hypot(x - k.x, z - k.z) < k.r + rad) return k; } return null; }

  // รอยเท้าจากใกล้แคมป์ไปถึงลานที่อสูรอยู่ เดินคดเคี้ยว เลี่ยงน้ำลึก หน้าผา และเสาหิน
  trail(t) {
    const r = this.r, to = t.spots[t.start], from = t.camp, dir = Math.atan2(to.x - from.x, to.z - from.z) + (r() - 0.5) * 0.9, d0 = 55 + r() * 40;
    let x = from.x + Math.sin(dir) * d0, z = from.z + Math.cos(dir) * d0; const pts = [], clues = [], step = 2.3; let next = 0;
    let bias = 0;
    for (let i = 0; i < 520; i++) {
      const D = Math.hypot(to.x - x, to.z - z); if (D < 10) break;
      const want = Math.atan2(to.x - x, to.z - z) + 2.6 * fbm(i * 0.022 + t.b * 40, this.seed % 251, 2) * smooth((D - 20) / 60) + bias; let ok = false, yaw = want, nx = x, nz = z;
      for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) {
        yaw = want + o; nx = x + Math.sin(yaw) * step; nz = z + Math.cos(yaw) * step; const h = this.height(nx, nz), g = Math.abs(this.height(x, z) - h) / step;
        if (h > -0.95 && g < 1.5 && !this.karstNear(nx, nz, 2.5)) { ok = true; bias = damp(bias, o * 0.7, 3, 0.1); break; }
      }
      if (!ok) { nx = x + Math.sin(want) * step; nz = z + Math.cos(want) * step; yaw = want; }
      x = nx; z = nz; pts.push({ x, z, yaw });
      if (i >= next) { clues.push({ i, x, z, yaw, found: false, k: clues.length }); next = i + 22 + (r() * 9 | 0); }
    }
    return { pts, clues };
  }

  // ภาพแผนที่จากข้อมูลจริง
  drawMap(cv, size = 320, cx = 0, cz = 0, span = WORLD_SIZE) {
    cv.width = cv.height = size; const g = cv.getContext('2d'), im = g.createImageData(size, size), D = im.data, st = span / size; this.coarse = st > 20; const s = this.t, col = MAP_COL;
    const row = new Float32Array(size);
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
      this.sample(cx + (x + 0.5) * st - span / 2, cz + (y + 0.5) * st - span / 2, s); const up = row[x]; row[x] = s.h; let R, G, B;
      if (s.h < 0) { const t = clamp(1 + s.h / 40, 0, 1); R = 24 + 40 * t; G = 78 + 66 * t; B = 92 + 52 * t; if (s.e > 60) { R = 60; G = 140; B = 130; } }
      else {
        R = G = B = 0; for (let k = 0; k < 4; k++) { R += col[k][0] * s.w[k]; G += col[k][1] * s.w[k]; B += col[k][2] * s.w[k]; }
        const b = 1 - smooth((s.e - 60) / 110); R = lerp(R, 236, b); G = lerp(G, 214, b); B = lerp(B, 160, b);
        if (s.l > 0.3) { R = 226; G = 92; B = 40; }
        if (s.h > 420) { const q = smooth((s.h - 420) / 260); R = lerp(R, 250, q); G = lerp(G, 246, q); B = lerp(B, 238, q); }
        const sh = clamp(1 + (y ? (s.h - up) / st : 0) * 1.1, 0.7, 1.28); R *= sh; G *= sh; B *= sh;
      }
      D[i] = R; D[i + 1] = G; D[i + 2] = B; D[i + 3] = 255;
    }
    this.coarse = false; g.putImageData(im, 0, 0);
  }
}
const MAP_COL = [[112, 158, 70], [104, 122, 66], [206, 160, 92], [122, 58, 62]];
