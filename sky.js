'use strict';
// ───────── ท้องฟ้า เวลาของวัน แสงจากของเรืองแสง และอนุภาคบรรยากาศ ─────────
const SKY_FRAG = `varying vec3 vP; ${SKYENV_GLSL} uniform sampler2D uN; uniform float uT, uSunVis; uniform vec3 uSun, uMoon, uDusk;
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 d = normalize(vP); float h = max(d.y, 0.0), sd = max(dot(d, uSun), 0.0);
  vec3 k = mix(uSkyC, uSkyB, smoothstep(0.0, 0.24, h)); k = mix(k, uSkyA, smoothstep(0.18, 0.75, h));
  // แสงเช้า/เย็นเข้มเฉพาะด้านที่ดวงอาทิตย์อยู่
  float az = max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4)), 0.0); k += uDusk * (pow(az, 3.0) * exp(-h * 5.5) + 0.25 * exp(-h * 9.0));
  if (uNight > 0.02) {
    vec3 q = d * 150.0, c = floor(q); float r = h31(c), tw = 0.86 + 0.14 * sin(uT * (0.4 + 0.8 * fract(r * 57.0)) + r * 90.0), sw = max(0.0, length(fwidth(d)) * 150.0);
    float st = step(0.9972, r) * (1.0 - smoothstep(0.1, 0.34 + 0.16 * min(sw, 1.0), length(fract(q) - 0.5))) * tw * (1.0 - smoothstep(0.7, 1.6, sw));
    float bd = dot(d, normalize(vec3(0.5, 0.35, -0.79))) * 3.6, band = exp(-bd * bd) * texture2D(uN, d.xz / (d.y + 0.6) * 0.35).g;          // ทางช้างเผือก
    k += uNight * smoothstep(0.02, 0.3, h) * (vec3(0.8, 0.9, 1.2) * st * 1.7 + vec3(0.16, 0.15, 0.3) * band * band * 0.9);
    float md = dot(d, uMoon); vec3 mr = normalize(cross(uMoon, vec3(0.0, 1.0, 0.01))); vec2 mu = vec2(dot(d, mr), dot(d, cross(mr, uMoon))) * 16.0;
    float disc = smoothstep(0.99895, 0.9991, md); k = mix(k, vec3(1.5, 1.45, 1.25) * (0.72 + 0.4 * texture2D(uN, mu * 0.22 + 0.3).r), disc * uNight); k += uNight * vec3(0.3, 0.36, 0.55) * (0.5 * pow(max(md, 0.0), 220.0) + 0.16 * pow(max(md, 0.0), 24.0));
  }
  // เมฆบางลากยาวด้วย noise ที่บิดแล้ว
  vec2 q = d.xz / (d.y + 0.22), w = texture2D(uN, q * 0.05 + uT * 0.0006).rg - 0.5;
  float ws = texture2D(uN, vec2(q.x * 0.055, q.y * 0.2) + w * 0.16 + uT * vec2(0.0011, 0.0)).g, band = smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.55, 0.95, h));
  k = mix(k, mix(uSkyC, uSkyB, 0.25) + uDusk * 0.4 * az, (smoothstep(0.62, 0.66, ws) * 0.3 + smoothstep(0.8, 0.84, ws) * 0.3) * band);
  k += uSunC * uSunVis * (0.3 * pow(sd, 10.0) + 0.6 * pow(sd, 260.0)); k = mix(k, uSunC * 9.0, smoothstep(0.99885, 0.9991, sd) * uSunVis);
  gl_FragColor = vec4(k, 1.0);
  #include <encodings_fragment>
}`;

// สีของพลบค่ำและกลางคืน (กลางวันใช้สีของแต่ละไบโอม)
const TIMES = {
  night: { a: '#081230', b: '#13265a', c: '#2b4478', fog: '#1d3160', sun: '#a9c2ff', h0: '#6f8ed8', h1: '#232c4e', wat: '#123050', c2: null, c3: null, cl: '#33456f' },
  dusk: { a: '#33306e', b: '#b5588a', c: '#ff9f5a', fog: '#d9806c', sun: '#ff8540', h0: '#d99ab0', h1: '#5c4048', wat: '#5a4676', c2: null, c3: null, cl: '#ff9f86' },
};
for (const k in TIMES) for (const c in TIMES[k]) if (TIMES[k][c]) TIMES[k][c] = C(TIMES[k][c]);
const DAY_LEN = 12 * 60; // หนึ่งวันในเกม = 12 นาที (กลางคืนเดินเร็วกว่ากลางวันเล็กน้อย)
const clockText = h => { const m = Math.floor((h % 24) * 60 / 10) * 10; return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; };
const partOfDay = h => (h < 5 || h >= 19 ? 'กลางคืน' : h < 7 ? 'รุ่งเช้า' : h < 17 ? 'กลางวัน' : 'พลบค่ำ');

// แสงจริงจากสิ่งที่เรืองแสง: ไฟแคมป์ เห็ด ผลึก ลาวา อสูรไฟ ระเบิด — ใช้หลอดจำนวนคงที่ ย้ายไปหาแหล่งที่สำคัญสุด
class Glows {
  constructor(n, group) { this.pool = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 16, 2); l.key = null; l.k = 0; group.add(l); return l; }); this.want = []; this.bursts = []; this.t = 0; }
  add(key, x, y, z, hex, power, dist, score) { this.want.push({ key, x, y, z, hex, power, dist, score }); }
  flash(p, hex, power, dist = 18, ttl = 0.4) { this.bursts.push({ x: p.x, y: p.y + 1, z: p.z, hex, power, dist, ttl, t: ttl }); if (this.bursts.length > 6) this.bursts.shift(); }
  update(dt, f) {
    this.t += dt; for (let i = this.bursts.length - 1; i >= 0; i--) { const b = this.bursts[i]; b.t -= dt; if (b.t <= 0) { this.bursts.splice(i, 1); continue; } this.add(b, b.x, b.y, b.z, b.hex, b.power * (b.t / b.ttl), b.dist, 50); }
    const W = this.want.map(w => ({ ...w, s: w.score / (1 + Math.hypot(w.x - f.x, w.z - f.z) * 0.12) })).sort((a, b) => b.s - a.s).slice(0, this.pool.length); this.want.length = 0;
    const free = []; for (const l of this.pool) { const w = W.find(q => q.key === l.key); if (w) { w.l = l; } else free.push(l); }
    for (const w of W) { const l = w.l || free.pop(); if (!w.l) { l.key = w.key; l.k = 0; } l.position.set(w.x, w.y, w.z); l.color.copy(C(w.hex)); l.distance = w.dist; l.k = damp(l.k, 1, 10, dt); l.intensity = w.power * l.k; }
    for (const l of free) { l.key = null; l.k = damp(l.k, 0, 10, dt); l.intensity *= Math.exp(-10 * dt); }
  }
}

// อนุภาคบรรยากาศบน GPU: ตำแหน่งทั้งหมดคำนวณใน vertex shader แล้ววนรอบกล้อง CPU ไม่ต้องแตะ
class Motes {
  constructor(n, group) {
    const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    this.u = { uF: { value: new THREE.Vector3() }, uH: _num(600), uMix: { value: new THREE.Vector4() }, uDust: _num(0.6), uT: ENV.uT, uN: ENV.uN, uSunC: ENV.uSunC, uNight: ENV.uNight, uAmb: ENV.uAmb, uPet: _col() };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: `attribute vec4 sd; uniform vec3 uF, uSunC, uPet; uniform vec4 uMix; uniform float uT, uH, uNight, uAmb, uDust; uniform sampler2D uN; varying vec4 vC; varying float vK;
        void main(){
          vec3 B = vec3(44.0, 17.0, 44.0); float r = sd.w, t = uT; vec3 v = vec3(0.35, 0.05, 0.2), col = uSunC; float size = 0.05, a = uDust * 0.5, k = 0.0;
          float c1 = uMix.x, c2 = c1 + uMix.y, c3 = c2 + uMix.z, c4 = c3 + uMix.w;
          if (r < c1) { v = vec3(1.3, -0.75, 0.7); col = uPet * uAmb; size = 0.13; a = 0.95; k = 1.0; }                                   // กลีบดอก
          else if (r < c2) { v = vec3(0.25, 0.06, -0.2); col = vec3(0.75, 1.0, 0.3) * 2.2; size = 0.12; float bl = 0.5 + 0.5 * sin(t * (0.5 + sd.x * 0.6) + sd.y * 40.0); a = bl * bl; }  // หิ่งห้อย
          else if (r < c3) { v = vec3(0.5, 1.5 + sd.y, 0.3); col = vec3(1.0, 0.32 + 0.3 * sd.x, 0.06) * 4.0; size = 0.1; a = 0.9; }        // สะเก็ดไฟ
          else if (r < c4) { v = vec3(1.6, -1.5 - sd.y, 0.8); col = vec3(0.95, 0.98, 1.0) * uAmb; size = 0.12; a = 0.9; k = 2.0; }          // หิมะ
          vec3 p = sd.xyz * B + v * t; vec2 fl = texture2D(uN, p.xz / 70.0 + t * 0.01).rg - 0.5; p.xz += fl * 5.0; p.y += sin(t * 0.8 + sd.x * 30.0) * 0.5;
          p = mod(p - uF + B * 0.5, B) - B * 0.5; float ed = 1.0 - smoothstep(0.75, 1.0, max(abs(p.x) / 22.0, abs(p.z) / 22.0)); p += uF + vec3(0.0, 4.5, 0.0);
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(size * uH / max(0.3, -mv.z), 40.0); vC = vec4(col, a * ed * smoothstep(r < c2 && r >= c1 ? 2.5 : 0.3, r < c2 && r >= c1 ? 7.0 : 1.6, -mv.z)); vK = k + sd.x * 0.9;
        }`,
      fragmentShader: `varying vec4 vC; varying float vK; void main(){ vec2 u = gl_PointCoord * 2.0 - 1.0; float k = floor(vK), an = fract(vK) * 6.0, a; if (k == 1.0) { u = mat2(cos(an), sin(an), -sin(an), cos(an)) * u; u.x *= 1.9; a = 1.0 - smoothstep(0.75, 0.95, length(u)); } else if (k == 2.0) a = 1.0 - smoothstep(0.4, 1.0, length(u)); else a = pow(max(0.0, 1.0 - length(u)), 2.0);
        a *= vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * a, a * (k == 0.0 ? 0.0 : 1.0));
        #include <encodings_fragment>
      }`,
    });
    this.p = new THREE.Points(g, m); this.p.frustumCulled = false; this.p.renderOrder = 6; group.add(this.p);
  }
}
