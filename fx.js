'use strict';
// ───────── อนุภาค รอยดาบ วงเตือน และตัวเลขความเสียหาย ─────────
class FX {
  constructor(scene, max = 1400) {
    this.scene = scene; this.max = max; this.n = 0; this.head = 0;
    const g = this.geo = new THREE.BufferGeometry(), A = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(max * s), s); a.usage = THREE.DynamicDrawUsage; g.setAttribute(n, a); return a.array; };
    this.pos = A('position', 3); this.col = A('color', 4); this.sz = A('size', 1); this.kind = A('kind', 1);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.ttl = new Float32Array(max); this.s0 = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.grow = new Float32Array(max); this.add = new Float32Array(max);
    this.scale = { value: 600 };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { h: this.scale, uAmb: ENV.uAmb },
      vertexShader: 'attribute vec4 color; attribute float size; attribute float kind; varying vec4 c; varying float k; uniform float h; void main(){ c=color; k=kind; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_PointSize=min(size*h/max(0.1,-p.z),220.0); }',
      // kind: 0 กลมทึบ, 1 เรืองแสงนุ่ม, 2 กลีบ/ประกาย, 3 ควันก้อน
      fragmentShader: `varying vec4 c; varying float k; uniform float uAmb; void main(){ vec2 u=gl_PointCoord*2.0-1.0; float d=length(u), a;
        if(k<0.5) a=1.0-smoothstep(0.86,0.95,d);
        else if(k<1.5) a=pow(max(0.0,1.0-d),1.6);
        else if(k<2.5) a=1.0-smoothstep(0.9,1.0,pow(abs(u.x),0.6)+pow(abs(u.y),0.6));
        else a=(1.0-smoothstep(0.7,0.95,d))*0.75;
        a*=c.a; if(a<0.01) discard; float add=(k>0.5&&k<2.5)?0.75:0.0;
        vec3 rgb=c.rgb*(k>2.5?(0.82+0.18*smoothstep(0.2,-0.6,u.y))*(0.25+0.75*uAmb):k>0.5?1.7:1.15); // ประกายและไฟสว่างเกิน 1 เพื่อให้ฟุ้ง ฝุ่นมืดตามเวลา
        gl_FragColor=vec4(rgb*a, a*(1.0-add));
        #include <encodings_fragment>
        }`,
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 5; scene.add(this.points);
    this.rings = []; this.trails = []; this.nums = [];
    this.layer = document.getElementById('nums');
  }
  p(x, y, z, vx, vy, vz, hex, size, ttl, { kind = 0, grav = 0, drag = 1.5, grow = 0 } = {}) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    const c = C(hex);
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([c.r, c.g, c.b, 1], i * 4);
    this.s0[i] = size; this.life[i] = this.ttl[i] = ttl; this.grav[i] = grav; this.drag[i] = drag; this.grow[i] = grow; this.kind[i] = kind;
  }
  burst(p, n, hexes, { sp = 4, up = 1, size = 0.16, ttl = 0.5, spread = 0.2, ...o } = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd(TAU), e = rnd(-0.4, 1), s = sp * rnd(0.35, 1);
      this.p(p.x + rnd(-spread, spread), p.y + rnd(-spread, spread), p.z + rnd(-spread, spread), Math.cos(a) * s, e * s * 0.7 + up, Math.sin(a) * s, Array.isArray(hexes) ? pick(hexes) : hexes, size * rnd(0.6, 1.4), ttl * rnd(0.6, 1.3), o);
    }
  }
  dust(p, n = 8, hex = '#d8c39a', size = 0.55) { this.burst(p, n, hex, { sp: 3.2, up: 0.9, size, ttl: 0.75, kind: 3, drag: 2.5, grow: 1.1, spread: 0.4 }); }
  hit(p, big, hexes) {
    this.burst(p, big ? 16 : 7, hexes, { sp: big ? 9 : 6, up: 1.5, size: big ? 0.2 : 0.14, ttl: 0.42, grav: 14, drag: 1 });
    this.burst(p, big ? 9 : 4, ['#fff6cf', '#ffd45a'], { sp: big ? 10 : 7, up: 0.5, size: big ? 0.42 : 0.28, ttl: 0.24, kind: 2, drag: 4 });
    this.p(p.x, p.y, p.z, 0, 0, 0, '#fff3c4', big ? 2.6 : 1.5, 0.13, { kind: 1 });
  }
  // วงบนพื้น: เตือนภัยหรือคลื่นกระแทก
  ring(x, y, z, r, hex, ttl, { grow = 0, fill = false, w = 0.14, fade = true } = {}) {
    const g = fill ? new THREE.CircleGeometry(1, 40) : new THREE.RingGeometry(1 - w, 1, 48);
    const m = new THREE.Mesh(g.rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: C(hex), transparent: true, opacity: fill ? 0.35 : 0.9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.position.set(x, y + 0.12, z); m.scale.setScalar(Math.max(0.01, r)); m.renderOrder = 3; this.scene.add(m);
    const o = { m, r, grow, t: 0, ttl, fade, o0: m.material.opacity }; this.rings.push(o); return o;
  }
  trail(hex, n = 14) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), al = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: C(hex).clone() } }, vertexShader: 'attribute float al; varying float a; varying float e; void main(){ a=al; e=mod(float(gl_VertexID),2.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying float a; varying float e; uniform vec3 c; void main(){ float k=a*smoothstep(0.0,0.7,e); gl_FragColor=vec4(mix(c,vec3(1.0),smoothstep(0.75,1.0,e)*0.8),k*0.85);\n#include <encodings_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m);
    const T = { m, n, hist: [], on: false, push: (a, b) => { T.hist.unshift([a.clone(), b.clone(), 1]); if (T.hist.length > n) T.hist.pop(); } };
    this.trails.push(T); return T;
  }
  dropTrail(T) { this.scene.remove(T.m); T.m.geometry.dispose(); T.m.material.dispose(); this.trails.splice(this.trails.indexOf(T), 1); }
  num(p, text, cls) {
    if (!this.layer) return;
    if (this.nums.length > 22) this.nums.shift().el.remove();
    const el = document.createElement('b'); el.textContent = text; el.className = cls || ''; this.layer.append(el);
    this.nums.push({ el, p: V(p.x + rnd(-0.4, 0.4), p.y + rnd(0, 0.5), p.z + rnd(-0.4, 0.4)), t: 0, vx: rnd(-0.5, 0.5) });
  }
  update(dt, cam, w, h) {
    const { pos, vel, life, ttl, col, sz } = this;
    for (let i = 0; i < this.max; i++) {
      if (life[i] <= 0) { sz[i] = 0; continue; }
      life[i] -= dt; const j = i * 3, f = Math.max(0, 1 - this.drag[i] * dt);
      vel[j] *= f; vel[j + 1] = vel[j + 1] * f - this.grav[i] * dt; vel[j + 2] *= f;
      pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      const t = Math.max(0, life[i] / ttl[i]);
      col[i * 4 + 3] = Math.min(1, t * 2.2); sz[i] = this.s0[i] * (this.grow[i] ? 1 + this.grow[i] * (1 - t) : 0.4 + 0.6 * t);
    }
    for (const n of ['position', 'color', 'size', 'kind']) this.geo.attributes[n].needsUpdate = true;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const o = this.rings[i]; o.t += dt; o.r += o.grow * dt; o.m.scale.setScalar(Math.max(0.01, o.r));
      if (o.fade) o.m.material.opacity = o.o0 * clamp(1 - o.t / o.ttl, 0, 1); else o.m.material.opacity = o.o0 * (0.65 + 0.35 * Math.sin(o.t * 14));
      if (o.t >= o.ttl) { this.scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); this.rings.splice(i, 1); }
    }
    for (const T of this.trails) {
      const P = T.m.geometry.attributes.position, A = T.m.geometry.attributes.al;
      for (const q of T.hist) q[2] -= dt * 5.5;
      while (T.hist.length && T.hist[T.hist.length - 1][2] <= 0) T.hist.pop();
      for (let i = 0; i < T.n; i++) { const q = T.hist[Math.min(i, T.hist.length - 1)]; if (!q) { A.setX(i * 2, 0); A.setX(i * 2 + 1, 0); continue; } P.setXYZ(i * 2, q[0].x, q[0].y, q[0].z); P.setXYZ(i * 2 + 1, q[1].x, q[1].y, q[1].z); const a = i < T.hist.length ? Math.max(0, q[2]) : 0; A.setX(i * 2, a); A.setX(i * 2 + 1, a); }
      T.m.visible = T.hist.length > 1; P.needsUpdate = A.needsUpdate = true;
    }
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const o = this.nums[i]; o.t += dt;
      if (o.t > 0.9) { o.el.remove(); this.nums.splice(i, 1); continue; }
      o.p.y += dt * (1.6 - o.t * 1.5); o.p.x += o.vx * dt;
      const q = V().copy(o.p).project(cam);
      o.el.style.display = q.z < 1 ? '' : 'none';
      o.el.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(1)}px,${((1 - q.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%) scale(${(o.t < 0.1 ? 1.5 - o.t * 5 : 1).toFixed(2)})`;
      o.el.style.opacity = clamp((0.9 - o.t) * 4, 0, 1);
    }
  }
  clear() {
    this.life.fill(0);
    for (const o of this.rings) { this.scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); } this.rings = [];
    for (const o of this.nums) o.el.remove(); this.nums = [];
  }
}
