'use strict';
// ───────── หลังการเรนเดอร์: HDR → แสงฟุ้ง (bloom) → แสง volumetric → tone mapping → color grading ─────────
// ค่าเสีย (NaN/อนันต์) จากพิกเซลเดียวจะลามทั้งจอผ่าน bloom จึงกรองทิ้งก่อนเสมอ
const SAFE_GLSL = `vec3 safe(vec3 c){
  #if __VERSION__ >= 300
  if (any(isnan(c)) || any(isinf(c))) return vec3(0.0);
  #endif
  return c.r + c.g + c.b < 1e5 ? max(c, vec3(0.0)) : vec3(0.0); }
`;
const VS_FULL = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// โทนสีของแต่ละดินแดนและเวลา: ความอิ่ม, คอนทราสต์, สีในเงา, สีในส่วนสว่าง
const GRADE = {
  forest: [1.15, 1.06, [0.0, 0.012, 0.03], [1.03, 1.0, 0.95]], swamp: [0.96, 1.04, [0.0, 0.03, 0.028], [0.98, 1.03, 0.93]], cliff: [1.12, 1.07, [0.035, 0.0, 0.045], [1.06, 0.99, 0.92]], ember: [1.08, 1.12, [0.045, 0.0, 0.035], [1.07, 0.96, 0.88]],
  dusk: [1.12, 1.06, [0.03, 0.005, 0.06], [1.08, 0.98, 0.88]], night: [0.9, 1.08, [0.0, 0.012, 0.055], [0.92, 0.99, 1.1]],
};

class Post {
  constructor(g) {
    this.g = g; const R = g.R, x = R.extensions; this.hdr = R.capabilities.isWebGL2 && (x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float')); this.type = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const M = (fs, u, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS_FULL, fragmentShader: fs, uniforms: u, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th; ${SAFE_GLSL}
      vec4 kar(vec2 p){ vec3 c = min(safe(texture2D(t, p).rgb), vec3(12.0)); float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b))); return vec4(c * w, w); }
      void main(){
      if (th > 0.0) { // ชั้นแรก: ถ่วงน้ำหนักกันจุดสว่างพิกเซลเดียวกลายเป็นแสงฟุ้งกะพริบ
        vec4 s = kar(v) * 2.0 + kar(v + px * vec2(1.0, 1.0)) + kar(v + px * vec2(-1.0, 1.0)) + kar(v + px * vec2(1.0, -1.0)) + kar(v - px); vec3 c = s.rgb / s.w; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(0.0, l - th) / max(l, 1e-4), 1.0); return; }
      vec3 c = texture2D(t, v).rgb * 4.0; c += texture2D(t, v + px * vec2(1.0, 1.0)).rgb + texture2D(t, v + px * vec2(-1.0, 1.0)).rgb + texture2D(t, v + px * vec2(1.0, -1.0)).rgb + texture2D(t, v - px).rgb; c /= 8.0; gl_FragColor = vec4(c, 1.0); }`, { t: _num(null), px: { value: new THREE.Vector2() }, th: _num(0) });
    this.up = M(`varying vec2 v; uniform sampler2D t, b; uniform vec2 px; uniform float k; void main(){
      vec3 c = texture2D(t, v + px * vec2(-1.0, 0.0)).rgb + texture2D(t, v + px * vec2(1.0, 0.0)).rgb + texture2D(t, v + px * vec2(0.0, 1.0)).rgb + texture2D(t, v + px * vec2(0.0, -1.0)).rgb;
      c = c / 6.0 + (texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + px * vec2(1.0, -1.0)).rgb + texture2D(t, v + px * vec2(-1.0, 1.0)).rgb) / 12.0; gl_FragColor = vec4(texture2D(b, v).rgb + c * k, 1.0); }`, { t: _num(null), b: _num(null), px: { value: new THREE.Vector2() }, k: _num(0.8) });
    // แสงเป็นลำ: เดินตามเส้นสายตาทีละช่วง ถามแผนที่เงาว่าจุดนั้นโดนแดดไหม แล้วสะสมแสงที่กระเจิงในหมอก
    this.vol = M(`varying vec2 v; uniform sampler2D tD, uS0, uS1, uN; uniform mat4 uInv, uM0, uM1; uniform vec3 uCam, uSunC, uSunD, uAir; uniform vec4 uGl[3]; uniform vec3 uGc[3]; uniform vec2 uSun; uniform float uT, uDen, uBase, uHas1, uFrame, uShaft;
      #include <packing>
      float lit(sampler2D s, mat4 m, vec3 p, out float inside){ vec4 q = m * vec4(p, 1.0); vec3 c = q.xyz / q.w; vec2 e = abs(c.xy - 0.5); inside = step(max(e.x, e.y), 0.495) * step(c.z, 1.0); return step(c.z - 0.0015, unpackRGBAToDepth(texture2D(s, c.xy))); }
      void main(){
        float dz = texture2D(tD, v).r; vec4 w = uInv * vec4(v * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0); vec3 P = w.xyz / w.w, D = P - uCam; float L = length(D); D /= L; float far = min(L, 190.0);
        float cosT = dot(D, uSunD), ph = 0.25 * (1.0 - 0.36) / pow(1.36 - 1.2 * cosT, 1.5) + 0.1, jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588, vec2(0.06711056, 0.00583715)))); vec3 acc = vec3(0.0);
        #ifdef MARCH
        float sum = 0.0, prev = 0.0; for (int i = 0; i < STEPS; i++) {
          float f = (float(i) + jit) / float(STEPS), s = far * f * f; float ds = s - prev; prev = s; vec3 p = uCam + D * s; float in0, in1, l = lit(uS0, uM0, p, in0);
          if (in0 < 0.5) { l = uHas1 > 0.5 ? lit(uS1, uM1, p, in1) : 1.0; if (uHas1 > 0.5 && in1 < 0.5) l = 1.0; }
          float n = texture2D(uN, p.xz / 85.0 + vec2(uT * 0.006, p.y * 0.012)).r, den = exp(-max(p.y - uBase, 0.0) / 20.0) * (0.25 + 1.3 * n * n); sum += l * den * ds * exp(-s * 0.006);
        }
        acc += uSunC * ph * sum * uDen * 0.03;
        #else
        // เครื่องเบา: ไล่จากพิกเซลไปหาดวงอาทิตย์บนจอ นับว่ามีอะไรบังแค่ไหน
        if (uShaft > 0.0) { vec2 st = (uSun - v) / float(STEPS), q = v + st * jit; float s = 0.0, k = 1.0; for (int i = 0; i < STEPS; i++) { s += step(0.99999, texture2D(tD, q).r) * k * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5); k *= 0.93; q += st; } acc += uSunC * s / float(STEPS) * uShaft * pow(max(cosT, 0.0), 6.0) * 0.55; }
        acc += uSunC * ph * uDen * 0.03 * far * 0.35 * exp(-max(uCam.y - uBase, 0.0) / 20.0);
        #endif
        // แสงฟุ้งในอากาศรอบกองไฟและของเรืองแสง
        for (int i = 0; i < 3; i++) { vec3 o = uGl[i].xyz - uCam; float t = clamp(dot(o, D), 0.0, L), dd = length(o - D * t); acc += uGc[i] * uGl[i].w * 0.05 / (0.35 + dd * dd); }
        gl_FragColor = vec4(acc * (dz > 0.99999 ? 0.55 : 1.0), 1.0);
      }`, { tD: _num(null), uS0: _num(null), uS1: _num(null), uN: ENV.uN, uInv: { value: new THREE.Matrix4() }, uM0: { value: new THREE.Matrix4() }, uM1: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunC: ENV.uSunC, uSunD: ENV.uSunD, uAir: _col(), uGl: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uGc: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uSun: { value: new THREE.Vector2() }, uT: ENV.uT, uDen: _num(1), uBase: _num(0), uHas1: _num(0), uFrame: _num(0), uShaft: _num(0) }, { STEPS: 18 });
    this.fin = M(`varying vec2 v; uniform sampler2D tC, tB, tV; uniform vec2 px; uniform float uExp, uBloom, uSat, uCon, uSeed; uniform vec3 uSh, uHi; ${SAFE_GLSL}
      #ifdef FXAA
      // ลบรอยหยักให้เครื่องที่ไม่ได้เปิด MSAA
      uniform vec2 px2; vec3 at(vec2 p){ vec3 c = safe(texture2D(tC, p).rgb); return c / (1.0 + max(c.r, max(c.g, c.b))); } float lu(vec3 c){ return sqrt(dot(c, vec3(0.3, 0.59, 0.11))); }
      vec3 scene(vec2 p){
        vec3 m = at(p); float a = lu(at(p - px2)), b = lu(at(p + vec2(px2.x, -px2.y))), c = lu(at(p + vec2(-px2.x, px2.y))), d = lu(at(p + px2)), M = lu(m), lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));
        if (hi - lo > 0.035) { vec2 r = vec2(c + d - a - b, a + c - b - d); r = clamp(r / (min(abs(r.x), abs(r.y)) + max((a + b + c + d) * 0.03, 0.008)), -6.0, 6.0) * px2;
          vec3 A = 0.5 * (at(p - r / 6.0) + at(p + r / 6.0)), B = A * 0.5 + 0.25 * (at(p - r * 0.5) + at(p + r * 0.5)); float l = lu(B); m = l < lo || l > hi ? A : B; }
        return m / max(1.0 - max(m.r, max(m.g, m.b)), 0.02); }
      #else
      vec3 scene(vec2 p){ return safe(texture2D(tC, p).rgb); }
      #endif
      vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.74) return c; float d = 0.26, np = 1.0 - d * d / (p + d - 0.74); c *= np / p; return mix(c, vec3(np), 1.0 - 1.0 / (0.045 * (p - np) + 1.0)); }
      void main(){
        vec3 c = scene(v);
        #ifdef VOL
        vec3 g = texture2D(tV, v).rgb * 2.0 + texture2D(tV, v + px * vec2(1.5, 0.5)).rgb + texture2D(tV, v + px * vec2(-1.5, -0.5)).rgb + texture2D(tV, v + px * vec2(-0.5, 1.5)).rgb + texture2D(tV, v + px * vec2(0.5, -1.5)).rgb; c += safe(g / 6.0);
        #endif
        c += safe(texture2D(tB, v).rgb) * uBloom; c = neutral(c * uExp); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat); c = mix(c, c * c * (3.0 - 2.0 * c), (uCon - 1.0) * 2.2);
        c = c * mix(vec3(1.0), uHi, smoothstep(0.25, 0.9, l)) + uSh * (1.0 - smoothstep(0.0, 0.5, l));
        vec2 q = v - 0.5; c *= 1.0 - 0.2 * smoothstep(0.35, 1.05, dot(q, q) * 2.4); c += (fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0;
        gl_FragColor = vec4(c, 1.0); }`, { tC: _num(null), tB: _num(null), tV: _num(null), px: { value: new THREE.Vector2() }, px2: { value: new THREE.Vector2() }, uExp: _num(1), uBloom: _num(0.5), uSat: _num(1), uCon: _num(1), uSeed: _num(0), uSh: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3(1, 1, 1) } }, { VOL: '' });
    this.level = -1; this.f = 0; this.w = this.h = 1;
  }
  // 2 สูง: MSAA 4, bloom 5 ชั้น, volumetric ยิงเรย์ | 1 กลาง: ลำแสงแบบประหยัด | 0 ต่ำ: ความละเอียดบัฟเฟอร์รองลดลง
  set(level) { if (level === this.level) return; this.level = level; const V = this.vol; V.defines = level > 1 ? { MARCH: '', STEPS: 18 } : { STEPS: level ? 14 : 8 }; V.needsUpdate = true; const F = this.fin; F.defines = level > 0 ? { VOL: '' } : { VOL: '', FXAA: '' }; F.needsUpdate = true; this.size(this.w, this.h); }
  free() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.mips.forEach(m => m.dispose()); this.ups.forEach(m => m.dispose()); this.vt.dispose(); this.rt = null; } }
  size(w, h) {
    this.w = w; this.h = h; if (this.level < 0) return; this.free(); const L = this.level, o = { type: this.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, mk = d => new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), o);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: L > 0 ? 4 : 0 }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const s = L > 1 ? 2 : 4, n = L > 1 ? 5 : L ? 4 : 3; this.mips = []; for (let i = 0; i < n; i++) this.mips.push(mk(s << i)); this.ups = []; for (let i = 0; i < n - 1; i++) this.ups.push(mk(s << i)); this.vt = mk(L > 1 ? 2 : 4);
  }
  pass(mat, to) { this.quad.material = mat; this.g.R.setRenderTarget(to); this.g.R.render(this.scene, this.cam); }
  grade(W) {
    const u = this.fin.uniforms, w = W.lastW || [1, 0, 0, 0], a = [0, 0, 0, 0, 0, 0, 0, 0], add = (G, k) => { a[0] += G[0] * k; a[1] += G[1] * k; for (let i = 0; i < 3; i++) { a[2 + i] += G[2][i] * k; a[5 + i] += G[3][i] * k; } };
    const n = W.night * 0.85, d = W.dusk * 0.7 * (1 - n), r = 1 - n - d; add(GRADE.night, n); add(GRADE.dusk, d); for (let b = 0; b < 4; b++) add(GRADE[BIO[b]], r * w[b]);
    u.uSat.value = a[0]; u.uCon.value = a[1]; u.uSh.value.set(a[2], a[3], a[4]); u.uHi.value.set(a[5], a[6], a[7]); u.uExp.value = lerp(1.1, 1.42, W.night) * lerp(1, 1.06, W.dusk); u.uBloom.value = lerp(0.34, 0.62, W.night);
  }
  render(scene, cam) {
    const R = this.g.R, W = this.g.world; if (this.level < 0) { R.setRenderTarget(null); R.render(scene, cam); return; }
    if (!this.rt) this.size(this.w, this.h); R.setRenderTarget(this.rt); R.render(scene, cam); const info = { t: R.info.render.triangles, c: R.info.render.calls }; this.f = (this.f + 1) % 64;
    const V = this.vol.uniforms; V.tD.value = this.rt.depthTexture; V.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); V.uCam.value.copy(cam.position); const s0 = W.sun.shadow, s1 = W.sun2.shadow; V.uS0.value = s0.map ? s0.map.texture : null; V.uM0.value.copy(s0.matrix); V.uHas1.value = W.sun2.castShadow && s1.map ? 1 : 0; V.uS1.value = s1.map ? s1.map.texture : V.uS0.value; V.uM1.value.copy(s1.matrix);
    V.uDen.value = W.mist; V.uBase.value = W.floor; V.uFrame.value = 0; const S = _pv.copy(ENV.uSunD.value).multiplyScalar(1000).add(cam.position).project(cam); V.uSun.value.set(S.x * 0.5 + 0.5, S.y * 0.5 + 0.5); V.uShaft.value = S.z < 1 ? 1 : 0;
    for (let i = 0; i < 3; i++) { const l = W.glows.pool[i]; if (l && l.intensity > 0.01) { V.uGl.value[i].set(l.position.x, l.position.y, l.position.z, l.intensity); V.uGc.value[i].set(l.color.r, l.color.g, l.color.b); } else V.uGl.value[i].w = 0; }
    this.pass(this.vol, this.vt);
    const D = this.down.uniforms, U = this.up.uniforms, m = this.mips; for (let i = 0; i < m.length; i++) { const src = i ? m[i - 1] : this.rt; D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.th.value = i ? 0 : 0.92; this.pass(this.down, m[i]); }
    let last = m[m.length - 1]; for (let i = m.length - 2; i >= 0; i--) { U.t.value = last.texture; U.b.value = m[i].texture; U.px.value.set(1 / last.width, 1 / last.height); this.pass(this.up, this.ups[i]); last = this.ups[i]; }
    this.grade(W); const F = this.fin.uniforms; F.tC.value = this.rt.texture; F.tB.value = last.texture; F.tV.value = this.vt.texture; F.px.value.set(1 / this.vt.width, 1 / this.vt.height); F.px2.value.set(1 / this.rt.width, 1 / this.rt.height); F.uSeed.value = 0; this.pass(this.fin, null); this.info = info;
  }
}
const _pv = new THREE.Vector3();
