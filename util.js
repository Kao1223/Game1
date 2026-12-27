'use strict';
// ───────── คณิตศาสตร์และตัวช่วยทั่วไป ─────────
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const turnTo = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[(Math.random() * a.length) | 0];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function pickWeighted(list) {
  let s = 0;
  for (const e of list) s += e.w;
  let r = Math.random() * s;
  for (const e of list) if ((r -= e.w) <= 0) return e;
  return list[list.length - 1];
}

function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────── คลิปแอนิเมชันแบบคีย์เฟรม ─────────
// keys: [[เวลา, {ช่อง: ค่า}, การไล่จังหวะ]]  's' นุ่ม | 'o' พุ่งออกเร็ว | 'i' ค่อยๆ เร่ง | 'l' คงที่
function clip(keys) {
  const tr = {};
  for (const [t, pose, e] of keys) for (const k in pose) (tr[k] = tr[k] || []).push([t, pose[k], e || 's']);
  for (const k in tr) if (tr[k][0][0] > 0) tr[k].unshift([0, 0, 's']);
  return tr;
}
const EASE = {
  s: smooth, l: t => t,
  o: t => 1 - (1 - t) ** 3,
  i: t => t * t * t,
};
function sampleClip(tr, t, out) {
  for (const k in tr) {
    const a = tr[k];
    let i = 0;
    while (i < a.length - 1 && a[i + 1][0] <= t) i++;
    if (i >= a.length - 1) { out[k] = a[a.length - 1][1]; continue; }
    const [t0, v0] = a[i], [t1, v1, e] = a[i + 1];
    out[k] = v0 + (v1 - v0) * EASE[e](clamp((t - t0) / (t1 - t0), 0, 1));
  }
  return out;
}
// ผสมท่าปัจจุบันเข้าหาท่าเป้าหมาย: ช่องที่ไม่ได้กำหนดจะกลับไปศูนย์
function blendPose(cur, target, k, dt) {
  const f = 1 - Math.exp(-k * dt);
  for (const c in cur) if (!(c in target)) cur[c] += (0 - cur[c]) * f;
  for (const c in target) cur[c] = (cur[c] || 0) + (target[c] - (cur[c] || 0)) * f;
}
