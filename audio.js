'use strict';
// ───────── เสียงสังเคราะห์ทั้งหมด ดนตรีใช้บันไดเสียงไทย 7 เสียงเท่า ─────────
const TH = n => 262 * 2 ** (n / 7);
const _ = null;
const SONGS = {
  hub: { bpm: 84, ranat: [[0, _, 2, _, 4, _, 5, 4, 2, _, 4, _, 1, _, 0, _], [4, _, 5, _, 7, _, 9, 7, 5, _, 4, _, 5, 4, 2, _], [7, _, 5, _, 4, 5, 4, 2, 1, _, 2, _, 4, _, 2, _], [0, _, 1, 2, 4, _, 2, 1, 0, _, -2, _, 0, _, _, _]], kong: [0, 4, 2, 0], ching: 8, drum: [1, 0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 2, 0, 0, 2, 0], dv: 0.35 },
  explore: { bpm: 72, ranat: [[0, _, _, _, 2, _, _, _, 4, _, _, 5, _, _, _, _], [_, _, _, _, 5, _, 4, _, 2, _, _, _, _, _, _, _], [-2, _, _, _, 0, _, _, _, 1, _, 2, _, _, _, _, _], [_, _, _, _, 4, _, 2, _, 0, _, _, _, _, _, _, _]], kong: [0, _, -2, _], ching: 16, drum: [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0], dv: 0.25 },
  battle: { bpm: 138, ranat: [[0, 0, 2, 0, 4, 0, 5, 4, 0, 0, 2, 0, 5, 4, 2, 1], [4, 4, 5, 4, 7, 4, 9, 7, 5, 5, 4, 5, 4, 2, 1, 2], [7, 7, 9, 7, 5, 7, 5, 4, 2, 4, 5, 4, 2, 1, 0, 1], [0, 2, 1, 0, -2, 0, 1, 2, 4, 2, 1, 2, 0, _, 0, _]], kong: [0, 0, -2, 1], ching: 4, drum: [1, 0, 2, 1, 0, 1, 2, 0, 1, 0, 2, 2, 1, 0, 2, 3], dv: 0.75, bass: 1 },
  rage: { bpm: 158, ranat: [[0, 0, 1, 0, 4, 0, 1, 0, 5, 0, 4, 0, 1, 0, 4, 5], [7, 7, 5, 7, 8, 7, 5, 4, 5, 5, 4, 5, 7, 5, 4, 1], [7, 8, 7, 5, 4, 5, 4, 1, 0, 1, 4, 5, 7, 8, 9, 11], [12, 11, 9, 8, 7, 5, 4, 1, 0, 0, 1, 1, 0, _, 0, 0]], kong: [0, 1, 0, -2], ching: 2, drum: [1, 3, 2, 1, 3, 1, 2, 3, 1, 3, 2, 2, 1, 3, 2, 2], dv: 1, bass: 1, pi: [7, _, _, _, 8, _, 7, _, 5, _, _, _, 4, _, 5, _] },
};

class Sound {
  constructor() { this.on = true; this.mood = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    try { this.ctx = new X(); } catch (e) { return; }
    const c = this.ctx, comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(comp);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = 0.34; this.mus.connect(this.master);
    // เสียงก้องสั้นๆ
    const L = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, L, c.sampleRate);
    for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
    const rv = c.createConvolver(); rv.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.22; rv.connect(rg); rg.connect(this.master); this.rev = rv; this.mus.connect(rv);
    const N = c.sampleRate * 2, nb = c.createBuffer(1, N, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < N; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb;
    this.next = c.currentTime + 0.1; this.i16 = 0; setInterval(() => this.tick(), 60);
  }
  toggle(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05); }
  setMood(m) { if (this.mood !== m) { this.mood = m; this.i16 = 0; } }
  tone(f, dur, { type = 'sine', v = 0.3, to = null, at = 0, a = 0.004, lp = 0, q = 1, bus = this.sfx, rev = 0, vib = 0 } = {}) {
    const c = this.ctx; if (!c || !this.on) return; const t = Math.max(c.currentTime, at || c.currentTime), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let n = o; if (lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.Q.value = q; o.connect(b); n = b; }
    n.connect(g); g.connect(bus); if (rev) g.connect(this.rev); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { v = 0.3, f = 1000, to = null, type = 'bandpass', q = 1, at = 0, a = 0.003, bus = this.sfx, rev = 0 } = {}) {
    const c = this.ctx; if (!c || !this.on) return; const t = Math.max(c.currentTime, at || c.currentTime), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(b); b.connect(g); g.connect(bus); if (rev) g.connect(this.rev); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // ── ดนตรี ──
  tick() {
    const c = this.ctx, S = SONGS[this.mood]; if (!c || !S) { if (c) this.next = c.currentTime + 0.1; return; }
    if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.18) { this.beat(S, this.i16, this.next); this.next += 60 / S.bpm / 4; this.i16++; }
  }
  beat(S, i, t) {
    const s = i % 16, bar = (i / 16 | 0) % S.ranat.length, B = { bus: this.mus, at: t }, n = S.ranat[bar][s];
    if (n !== _ && n !== undefined) for (const [o, v] of [[0, 0.42], [-7, 0.3]]) { const f = TH(n + o); this.tone(f, 0.32, { ...B, type: 'triangle', v }); this.tone(f * 3.93, 0.07, { ...B, v: v * 0.22 }); }
    if (s === 0 && S.kong[bar] !== _) { const f = TH(S.kong[bar] - 14); for (const [m, v] of [[1, 0.5], [2.01, 0.2], [2.72, 0.12], [4.1, 0.05]]) this.tone(f * m, 1.9, { ...B, v, a: 0.01 }); }
    if (s % S.ching === 0) { const chap = (s / S.ching) % 2; this.tone(3350, chap ? 0.07 : 0.7, { ...B, v: chap ? 0.07 : 0.055 }); this.tone(5120, chap ? 0.05 : 0.5, { ...B, v: 0.03 }); }
    const d = S.drum[s]; if (d === 1) { this.tone(118, 0.32, { ...B, to: 52, v: 0.95 * S.dv }); this.noise(0.03, { ...B, f: 900, v: 0.2 * S.dv }); } else if (d === 2) { this.tone(235, 0.16, { ...B, to: 150, v: 0.5 * S.dv }); this.noise(0.05, { ...B, f: 1900, v: 0.28 * S.dv }); } else if (d === 3) this.noise(0.04, { ...B, f: 2600, v: 0.16 * S.dv });
    if (S.bass && s % 4 === 0) this.tone(TH(S.kong[bar] - 21), 0.36, { ...B, type: 'sawtooth', lp: 320, v: 0.34 });
    if (S.pi && bar > 1 && S.pi[s] !== _) this.tone(TH(S.pi[s] + (bar === 3 ? 2 : 0)), 0.42, { ...B, type: 'sawtooth', lp: 2300, q: 3, v: 0.13, vib: 9, a: 0.03 });
  }
  jingle(win) {
    this.mood = null; const c = this.ctx; if (!c) return; const t = c.currentTime + 0.1;
    (win ? [0, 2, 4, 7, 5, 7, 9, 11, 14] : [4, 2, 1, -2, -5]).forEach((n, i) => { const at = t + i * (win ? 0.13 : 0.32); this.tone(TH(n), 0.6, { type: 'triangle', v: 0.32, at, rev: 1 }); this.tone(TH(n - 7), 0.6, { type: 'triangle', v: 0.22, at }); });
    if (win) for (const m of [1, 2.01, 2.72]) this.tone(TH(-14) * m, 3, { v: 0.4 / m, at: t + 1.2, rev: 1 });
  }
  // ── เอฟเฟกต์ ──
  slash(h, type) { const b = type === 'ngao'; this.noise(b ? 0.28 : 0.14, { f: b ? 500 : 1300, to: b ? 2300 : 4200, v: b ? 0.4 : 0.24, q: 1.4, a: 0.04 }); if (h > 1) this.tone(150, 0.3, { to: 60, v: 0.3 }); }
  whoosh(p = 1) { this.noise(0.45, { f: 260 * p + 90, to: 900 * p + 150, v: 0.55, q: 0.9, a: 0.12 }); }
  hit(h, weak) { this.noise(0.12 + h * 0.05, { type: 'lowpass', f: 2600 - h * 500, to: 300, v: 0.55 + h * 0.12 }); this.tone(h ? 150 : 220, 0.16 + h * 0.07, { type: 'triangle', to: 48, v: 0.6 + h * 0.15 }); if (weak) { this.tone(1250, 0.1, { type: 'square', to: 500, v: 0.07 }); this.noise(0.07, { f: 4200, v: 0.3 }); } }
  clang() { for (const f of [1830, 2470, 3310]) this.tone(f, 0.28, { type: 'square', v: 0.05, lp: 5000 }); this.noise(0.06, { f: 5000, v: 0.25 }); }
  crack() { this.noise(0.3, { type: 'highpass', f: 1500, v: 0.55 }); this.tone(420, 0.35, { type: 'square', to: 60, v: 0.22, lp: 1800 }); this.tone(TH(14), 0.8, { type: 'triangle', v: 0.2, rev: 1 }); this.tone(TH(18), 0.9, { type: 'triangle', v: 0.16, rev: 1, at: this.ctx ? this.ctx.currentTime + 0.08 : 0 }); }
  roar(id, v = 1, p = 1) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, K = { gaja: [118, 1.5, 900], hera: [82, 1.4, 700], hatsa: [250, 1.3, 1700], kala: [68, 1.9, 620] }[id], d = K[1] * (0.5 + v * 0.5), f = K[0] * p;
    const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.75 * v, t + 0.1); g.gain.setValueAtTime(0.7 * v, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(K[2] * 0.5, t); b.frequency.linearRampToValueAtTime(K[2] * 1.4, t + d * 0.3); b.frequency.linearRampToValueAtTime(K[2] * 0.45, t + d);
    const ws = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 3.2); } ws.curve = cv;
    for (const m of [1, 1.503, 0.498]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m * 0.7, t); o.frequency.linearRampToValueAtTime(f * m * 1.35, t + d * 0.25); o.frequency.exponentialRampToValueAtTime(f * m * 0.55, t + d); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 23 + m * 6; lg.gain.value = f * 0.16; l.connect(lg); lg.connect(o.frequency); const og = c.createGain(); og.gain.value = 0.4; o.connect(og); og.connect(b); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); }
    const n = c.createBufferSource(); n.buffer = this.nb; n.loop = true; const ng = c.createGain(); ng.gain.value = 0.5; n.connect(ng); ng.connect(b); n.start(t); n.stop(t + d);
    b.connect(ws); ws.connect(g); g.connect(this.sfx); g.connect(this.rev);
  }
  boom(v = 1) { this.tone(95, 0.5 + v * 0.3, { to: 26, v: Math.min(1, 0.8 * v) }); this.noise(0.3 + v * 0.35, { type: 'lowpass', f: 900, to: 90, v: Math.min(0.9, 0.7 * v), rev: v > 0.8 ? 1 : 0 }); }
  splash(v = 0.6) { this.noise(0.55, { f: 1500, to: 380, v: 0.5 * v, q: 0.6, a: 0.02 }); this.tone(300, 0.2, { to: 90, v: 0.2 * v }); }
  breath(w) { this.noise(0.2, { f: w ? 2200 : 520, v: w ? 0.16 : 0.36, q: 0.5, type: w ? 'highpass' : 'lowpass', a: 0.05 }); }
  charge(d = 0.8) { this.tone(110, d, { type: 'sawtooth', to: 440, v: 0.12, lp: 900, a: d * 0.7 }); this.noise(d, { f: 400, to: 2400, v: 0.12, a: d * 0.8 }); }
  spit() { this.tone(330, 0.2, { to: 90, v: 0.35, type: 'triangle' }); this.noise(0.18, { f: 800, v: 0.3 }); }
  rumble() { this.noise(0.6, { type: 'lowpass', f: 180, v: 0.8, a: 0.2 }); }
  snap() { this.noise(0.05, { f: 1800, v: 0.5 }); this.tone(170, 0.12, { to: 70, v: 0.5, type: 'triangle' }); }
  step(v, d = 0) { const k = clamp(1 - d / 45, 0, 1) * v; if (k > 0.05) { this.tone(70, 0.17, { to: 34, v: 0.6 * k }); this.noise(0.09, { type: 'lowpass', f: 420, v: 0.3 * k }); } }
  foot(r) { this.noise(0.05, { type: 'lowpass', f: 700 + rnd(200), v: 0.06 + r * 0.06 }); }
  roll() { this.noise(0.26, { f: 500, to: 1300, v: 0.22, a: 0.06, q: 0.7 }); }
  dodge() { this.tone(TH(14), 0.35, { type: 'triangle', v: 0.16, rev: 1 }); this.tone(TH(18), 0.4, { type: 'triangle', v: 0.13, rev: 1 }); }
  hurt(b) { this.tone(b ? 130 : 180, 0.25, { type: 'square', to: 50, v: 0.25, lp: 900 }); this.noise(0.16, { type: 'lowpass', f: 1400, v: 0.5 }); }
  special() { [0, 4, 7, 11].forEach((n, i) => this.tone(TH(n + 7), 0.35, { type: 'triangle', v: 0.2, at: this.ctx ? this.ctx.currentTime + i * 0.045 : 0, rev: 1 })); this.noise(0.5, { f: 500, to: 3500, v: 0.2, a: 0.25 }); }
  level(l) { this.tone(TH(7 + l * 3), 0.25, { type: 'triangle', v: 0.2, rev: 1 }); this.tone(TH(14 + l * 3), 0.2, { v: 0.08 }); }
  bow(l) { this.tone(260 + l * 60, 0.16, { type: 'triangle', to: 90, v: 0.32 }); this.noise(0.18 + l * 0.08, { f: 2500, to: 900, v: 0.22 + l * 0.12, q: 1.6 }); }
  heal() { [4, 7, 9, 12].forEach((n, i) => this.tone(TH(n + 2), 0.4, { v: 0.14, type: 'triangle', at: this.ctx ? this.ctx.currentTime + i * 0.07 : 0, rev: 1 })); }
  conch() { this.tone(196, 1.2, { type: 'sawtooth', to: 262, v: 0.16, lp: 800, a: 0.15, vib: 4, rev: 1 }); }
  whet() { this.noise(0.13, { f: 5200, to: 7000, v: 0.12, q: 4 }); }
  neigh() { this.tone(620, 0.7, { type: 'sawtooth', to: 380, v: 0.12, lp: 2200, vib: 60, a: 0.05, rev: 1 }); this.noise(0.4, { f: 1500, to: 500, v: 0.12 }); }
  squeak(p) { this.tone(900 * p, 0.12, { type: 'triangle', to: 1500 * p, v: 0.12 }); }
  gather() { this.noise(0.12, { f: 2400, v: 0.18 }); this.tone(TH(9), 0.3, { type: 'triangle', v: 0.18, rev: 1 }); }
  no() { this.tone(170, 0.14, { type: 'square', v: 0.07, lp: 900 }); }
  ui(k = 0) { this.tone(TH(7 + k), 0.16, { type: 'triangle', v: 0.16 }); }
  anvil(v = 1) { for (const f of [1510, 2290, 3340]) this.tone(f, 0.34, { type: 'square', v: 0.018 * v, lp: 5200, rev: 1 }); this.noise(0.04, { f: 4200, v: 0.09 * v }); }
  forge() { [0, 0.22, 0.44].forEach(d => { const at = this.ctx ? this.ctx.currentTime + d : 0; for (const f of [1400, 2130, 3050]) this.tone(f, 0.3, { type: 'square', v: 0.045, at, lp: 6000, rev: 1 }); this.noise(0.05, { f: 4000, v: 0.3, at }); }); }
}
