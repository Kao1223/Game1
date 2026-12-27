'use strict';
// ───────── Procedural noise ─────────
// ฝั่ง CPU ใช้ปั้นภูมิประเทศ (gnoise / fbm / ridged / warp)
// ฝั่ง GPU ใช้เทกซ์เจอร์เดียวที่คำนวณไว้ตอนเปิดเกม ต่อขอบได้สนิท ถูกกว่าคำนวณ noise ทุกพิกเซลมาก
const NP = (() => {
  const r = rng(20260), a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  const p = new Uint8Array(512); for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  return p;
})();
const GX = new Float64Array(16), GY = new Float64Array(16);
for (let i = 0; i < 16; i++) { GX[i] = Math.cos(i / 16 * TAU) * Math.SQRT2; GY[i] = Math.sin(i / 16 * TAU) * Math.SQRT2; }

// Gradient noise ค่าประมาณ -1..1; per = คาบการวนซ้ำ (ยกกำลังสอง ไม่เกิน 256)
function gnoise(x, y, per = 256, pery = per) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = per - 1, my = pery - 1;
  const X0 = xi & m, X1 = (xi + 1) & m, Y0 = NP[yi & my], Y1 = NP[(yi + 1) & my];
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = NP[X0 + Y0] & 15, b = NP[X1 + Y0] & 15, c = NP[X0 + Y1] & 15, d = NP[X1 + Y1] & 15;
  const n0 = GX[a] * fx + GY[a] * fy, n1 = GX[b] * (fx - 1) + GY[b] * fy;
  const n2 = GX[c] * fx + GY[c] * (fy - 1), n3 = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  const l = n0 + (n1 - n0) * u;
  return l + (n2 + (n3 - n2) * u - l) * v;
}
// fBm: ซ้อนหลายความถี่ แต่ละชั้นถี่ขึ้น 2 เท่า เบาลงครึ่ง
function fbm(x, y, oct = 4, per = 256, pery = per) {
  let s = 0, a = 0.5;
  for (let i = 0; i < oct; i++) { s += a * gnoise(x + i * 17, y + i * 31, per, pery); x *= 2; y *= 2; per = Math.min(256, per * 2); pery = Math.min(256, pery * 2); a *= 0.5; }
  return s;
}
// Ridged: สันคม 0..1 ใช้กับแนวเขาและรอยแตก
function ridged(x, y, oct = 4, per = 256) {
  let s = 0, a = 0.5, w = 1, t = 0;
  for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(gnoise(x + i * 11, y + i * 23, per)); n *= n; s += a * n * w; t += a; w = Math.min(1, n * 1.6); x *= 2; y *= 2; per = Math.min(256, per * 2); a *= 0.5; }
  return s / t;
}
// Domain warp: บิดพิกัดด้วย noise อีกชั้นก่อนสุ่มค่า ได้ลายไหลเหมือนหมึก
function warped(x, y, k = 1.2, oct = 4, per = 256) {
  return fbm(x + k * fbm(x + 5.2, y + 1.3, 2, per), y + k * fbm(x + 9.7, y + 8.1, 2, per), oct, per);
}

// R = fBm (บิดนิดเดียว), G = fBm ที่บิดแล้ว, B = เส้นสันคม, A = เกรนละเอียด
// ทุกช่องปรับฮิสโทแกรมให้กระจายเท่ากัน ดังนั้น "ค่า > 0.7" จะครอบพื้นที่ 30% พอดี
let _noiseTex = null;
function noiseTexture(size = 512) {
  if (_noiseTex) return _noiseTex;
  const n = size * size, ch = [0, 1, 2, 3].map(() => new Float32Array(n)), P = 4;
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const u = x / size * P, v = y / size * P;
    const wx = fbm(u + 5, v + 1, 2, P), wy = fbm(u + 9, v + 8, 2, P);
    ch[0][i] = fbm(u + 0.7 * wx, v + 0.7 * wy, 5, P); // บิดเล็กน้อยให้ไม่เห็นแนวกริด
    ch[1][i] = fbm(u + 1.5 * wx + 40, v + 1.5 * wy + 40, 5, P);
    ch[2][i] = ridged(u + 0.8 * wx + 80, v + 0.8 * wy + 80, 3, P);
    ch[3][i] = fbm(u * 8, v * 8, 3, P * 8);
  }
  const out = new Uint8Array(n * 4), B = 4096;
  ch.forEach((c, k) => {
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < n; i++) { if (c[i] < mn) mn = c[i]; if (c[i] > mx) mx = c[i]; }
    const h = new Float64Array(B + 1), s = (B - 1) / (mx - mn); for (let i = 0; i < n; i++) h[((c[i] - mn) * s | 0) + 1]++;
    for (let i = 1; i <= B; i++) h[i] += h[i - 1];
    for (let i = 0; i < n; i++) { const q = (c[i] - mn) * s, j = q | 0; out[i * 4 + k] = Math.round((h[j] + (h[Math.min(B, j + 1)] - h[j]) * (q - j)) / n * 255); }
  });
  const t = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return (_noiseTex = t);
}
// ตัวช่วยใน shader: หมุนแกนก่อนสุ่มเพื่อซ่อนการวนซ้ำ และขอบคมที่ไม่กะพริบเมื่ออยู่ไกล
const NOISE_GLSL = `
uniform sampler2D uN; uniform float uT;
vec4 nz(vec2 p, float s){ return texture2D(uN, mat2(0.8,0.6,-0.6,0.8) * p / s); }
vec4 nz2(vec2 p, float s){ return texture2D(uN, mat2(0.28,-0.96,0.96,0.28) * p / s); }
float cloudShade(vec2 p){ return smoothstep(0.52, 0.72, texture2D(uN, p / 150.0 + uT * vec2(0.0042, 0.0026)).r); }
`;
const EDGE_GLSL = `
float edge(float e, float x){ float w = max(fwidth(x), 0.012); return smoothstep(e - w, e + w, x); }
`;

// ───────── Normal map ที่สร้างจากความสูง ─────────
// Worley (เซลล์): ระยะถึงจุดที่ใกล้สุดสองอันดับ ใช้ทำรอยแตกและเหลี่ยมหิน
const _w = [0, 0];
function worley(x, y, per) {
  const xi = Math.floor(x), yi = Math.floor(y), m = per - 1; let a = 9, b = 9;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const h = NP[((xi + i) & m) + NP[(yi + j) & m]], px = xi + i + NP[h] / 255 - x, py = yi + j + NP[h + 91 & 255] / 255 - y, d = Math.sqrt(px * px + py * py);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  _w[0] = a; _w[1] = b; return _w;
}
// พื้นผิว: รับ u,v ใน [0,1) คืนความสูง ทุกตัวต่อขอบได้สนิท
const SURFACE = {
  soil: (u, v) => { const n = fbm(u * 16, v * 16, 4, 16), w = worley(u * 16, v * 16, 16); return n * 0.7 + Math.max(0, 0.3 - w[0]) * 0.9; },
  rock: (u, v) => { const n = fbm(u * 8, v * 8, 4, 8), w = worley(u * 8 + n * 0.5, v * 8 + n * 0.5, 8); return n * 0.7 + Math.min(0.28, w[1] - w[0]) * 1.5; },
  sand: (u, v) => Math.sin(TAU * (v * 9 + 1.1 * fbm(u * 4, v * 4, 3, 4))) * 0.16 + fbm(u * 64, v * 64, 2, 64) * 0.18,
  crust: (u, v) => { const n = fbm(u * 8, v * 8, 3, 8), w = worley(u * 8 + n * 0.7, v * 8 + n * 0.7, 8); return smooth((w[1] - w[0]) / 0.16) * 0.42 + n * 0.35; },
  scales: (u, v) => { let h = 0; for (let k = 0; k < 2; k++) { const y = v * 16 + k, row = Math.floor(y), fy = y - row, fx = ((u * 8 + (row & 1) * 0.5) % 1) - 0.5, d = Math.hypot(fx * 1.05, (k ? fy + 0 : fy) * 0.62); h = Math.max(h, d < 0.56 ? Math.sqrt(1 - (d / 0.56) ** 2) * 0.34 + (k ? 0 : 0.16) * (1 - fy) : 0); } return h; },
  weave: (u, v) => { const a = u * 20, b = v * 20, i = Math.floor(a), j = Math.floor(b), x = a - i - 0.5, y = b - j - 0.5; return ((i + j) & 1 ? Math.cos(x * PI) * (1 - y * y * 1.6) : Math.cos(y * PI) * (1 - x * x * 1.6)) * 0.22 + fbm(u * 64, v * 64, 1, 64) * 0.05; },
  hammer: (u, v) => { const w = worley(u * 8, v * 8, 8); return w[0] * w[0] * 0.75 + fbm(u * 4, v * 64, 2, 4, 64) * 0.07; },
  fur: (u, v) => fbm(u * 32 + 0.8 * gnoise(u * 4, v * 4, 4), v * 4, 3, 32, 4) * 0.5,
};
const _nrm = {};
// รวมผิวสองแบบในเทกซ์เจอร์เดียว: RG = แบบแรก, BA = แบบที่สอง (เก็บ x,y ของ normal ใน tangent space)
function normalTexture(a, b, size = 256, k = 5) {
  const id = a + b + size; if (_nrm[id]) return _nrm[id];
  const n = size * size, out = new Uint8Array(n * 4);
  [a, b].forEach((name, ch) => {
    const h = new Float32Array(n), f = SURFACE[name];
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) h[i] = f(x / size, y / size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = h[y * size + (x + 1) % size] - h[y * size + (x + size - 1) % size], dy = h[(y + 1) % size * size + x] - h[(y + size - 1) % size * size + x];
      const nx = -dx * k, ny = -dy * k, l = 1 / Math.hypot(nx, ny, 1), i = (y * size + x) * 4 + ch * 2;
      out[i] = Math.round((nx * l * 0.5 + 0.5) * 255); out[i + 1] = Math.round((ny * l * 0.5 + 0.5) * 255);
    }
  });
  const t = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return (_nrm[id] = t);
}
