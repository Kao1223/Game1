'use strict';
// ───────── คีย์บอร์ด เมาส์ และจอสัมผัส ─────────
// ใช้ e.code จึงกดได้ปกติแม้แป้นพิมพ์เป็นภาษาไทย
const KEYMAP = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'roll', KeyJ: 'light', KeyK: 'heavy', KeyF: 'special', KeyL: 'special', KeyQ: 'lock', KeyE: 'interact',
  KeyX: 'ride', KeyM: 'map', KeyH: 'home', KeyR: 'potion', Digit1: 'potion', Digit2: 'whet', Digit3: 'bomb', Digit4: 'trap', Escape: 'pause', KeyP: 'pause',
  ArrowLeft: 'camL', ArrowRight: 'camR', ArrowUp: 'camU', ArrowDown: 'camD',
};
class Input {
  constructor(canvas) {
    this.h = {}; this.p = {}; this.cam = { x: 0, y: 0 }; this.joy = { x: 0, y: 0, far: false }; this.yaw = 0; this.mag = 0; this.sens = 1; this.free = false; this.edge = 0; this.active = false;
    this.touch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad/.test(navigator.userAgent));
    // บางเครื่องไม่รายงานว่าเป็นจอสัมผัส (มีปากกา/เมาส์ต่ออยู่) จึงเชื่อการแตะจริงครั้งแรกแทน ไม่ว่าจะแตะตรงไหน
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') this.setTouch(true); }, true);
    addEventListener('touchstart', () => this.setTouch(true), { capture: true, passive: true });
    addEventListener('keydown', e => {
      const a = KEYMAP[e.code]; if (!a || !this.active) return;
      if (e.target.closest && e.target.closest('input,select')) return;
      e.preventDefault(); if (e.repeat) return; this.press(a);
    });
    addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) this.h[a] = false; });
    addEventListener('blur', () => { this.h = {}; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => {
      if (!this.active) return;
      if (e.pointerType !== 'mouse') { this.setTouch(true); if (this.look === undefined) { this.look = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; } return; }
      this.setTouch(false);
      if (!this.locked && !this.free) { this.capture(canvas); return; }
      this.press(e.button === 2 ? 'heavy' : e.button === 1 ? 'lock' : 'light');
    });
    addEventListener('pointerup', e => { if (e.pointerId === this.look) this.look = undefined; if (e.pointerType === 'mouse') { if (e.button === 2) this.h.heavy = false; if (e.button === 0) this.h.light = false; } });
    addEventListener('pointercancel', e => { if (e.pointerId === this.look) this.look = undefined; });
    addEventListener('pointermove', e => {
      if (!this.active) return;
      if (e.pointerType !== 'mouse') { if (e.pointerId === this.look) { this.cam.x += (e.clientX - this.lx) * 0.0075 * this.sens; this.cam.y += (e.clientY - this.ly) * 0.005 * this.sens; this.lx = e.clientX; this.ly = e.clientY; } return; }
      if (this.locked || this.free) { this.cam.x += clamp(e.movementX || 0, -120, 120) * 0.0026 * this.sens; this.cam.y += clamp(e.movementY || 0, -120, 120) * 0.0021 * this.sens; }
      if (this.free) { const x = e.clientX / innerWidth; this.edge = x < 0.06 ? -1 : x > 0.94 ? 1 : 0; }
    });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (this.locked) { this.ever = true; this.free = false; } const own = this.own; if (!this.locked) this.own = false; if (was && !this.locked && !own && this.active && this.onUnlock) this.onUnlock(); });
    document.addEventListener('pointerlockerror', () => this.noLock());
    addEventListener('wheel', e => { if (this.active && this.onZoom) this.onZoom(Math.sign(e.deltaY)); }, { passive: true });
  }
  setTouch(v) { if (this.touch !== v) { this.touch = v; document.body.classList.toggle('touch', v); } }
  capture(canvas) {
    if (this.touch) return;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => this.noLock()); } catch (e) { this.noLock(); }
  }
  // ล็อกเมาส์ไม่ได้เลย → ใช้โหมดหมุนกล้องด้วยการเลื่อนเมาส์; ถ้าเคยล็อกได้ (เช่นเพิ่งกด Esc) รอคลิกถัดไป
  noLock() { if (!this.ever) this.free = true; }
  // own = เกมปล่อยเมาส์เอง (เปิดแผนที่/เมนู) ไม่ใช่ผู้เล่นกด Esc; สัญญาณอาจมาช้ากว่าการปิดแผนที่
  release() { if (document.pointerLockElement) { this.own = true; document.exitPointerLock(); } }
  press(a) { this.h[a] = true; this.p[a] = performance.now(); if (a === 'pause' && this.onPause) this.onPause(); if (a === 'map' && this.onMap) this.onMap(); if (a === 'home' && this.onHome) this.onHome(); }
  held(a) { return !!this.h[a]; }
  peek(a) { return this.p[a] !== undefined && performance.now() - this.p[a] < 320; }
  take(a) { const r = this.peek(a); delete this.p[a]; return r; }
  clear() { this.p = {}; this.h = {}; this.cam.x = this.cam.y = 0; this.joy.x = this.joy.y = 0; }
  bindTouch() {
    const pad = document.getElementById('joy'), nub = pad.firstElementChild; let id, cx, cy, R;
    const mv = e => { const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R); this.joy.x = dx / d * k; this.joy.y = dy / d * k; this.joy.far = d > R * 1.45; nub.style.transform = `translate(${this.joy.x * R}px,${this.joy.y * R}px)`; pad.classList.toggle('run', this.joy.far); };
    pad.addEventListener('pointerdown', e => { id = e.pointerId; const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.36; pad.setPointerCapture(id); this.setTouch(true); mv(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    const end = e => { if (e.pointerId === id) { id = undefined; this.joy.x = this.joy.y = 0; this.joy.far = false; nub.style.transform = ''; pad.classList.remove('run'); } };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    for (const b of document.querySelectorAll('[data-act]')) {
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.press(b.dataset.act); b.classList.add('dn'); });
      const up = () => { this.h[b.dataset.act] = false; b.classList.remove('dn'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
  }
  // รวมทิศเดินเทียบกับมุมกล้อง
  frame(dt, camYaw) {
    const h = this.h; let x = (h.right ? 1 : 0) - (h.left ? 1 : 0) + this.joy.x, y = (h.down ? 1 : 0) - (h.up ? 1 : 0) + this.joy.y;
    this.mag = Math.min(1, Math.hypot(x, y)); if (this.mag > 0.05) this.yaw = camYaw + Math.atan2(-x, -y);
    this.sprint = !!h.sprint || this.joy.far;
    this.cam.x += ((h.camR ? 1 : 0) - (h.camL ? 1 : 0) + (this.free ? this.edge : 0)) * 2.4 * dt; this.cam.y += ((h.camD ? 1 : 0) - (h.camU ? 1 : 0)) * 1.4 * dt;
  }
}
const NO_INPUT = { mag: 0, yaw: 0, sprint: false, held: () => false, peek: () => false, take: () => false };
