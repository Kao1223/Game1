'use strict';
// ───────── โมเดลพราน อาวุธ และคลังท่าทาง ─────────
const HUNTER_LOOK = [
  { cloth: '#27407a', cloth2: '#b8322b', vest: '#7a4a2a', trim: '#d8a94a', style: 'phran' },
  { cloth: '#7a2f46', cloth2: '#e9b04a', vest: '#d8a8a0', trim: '#e8b13a', style: 'gaja' },
  { cloth: '#0f4a38', cloth2: '#8fe6c4', vest: '#1f8a5c', trim: '#f0c050', style: 'hera' },
  { cloth: '#0d5f53', cloth2: '#e8577a', vest: '#f3ead6', trim: '#f0bf45', style: 'hatsa' },
  { cloth: '#1c1420', cloth2: '#d8380f', vest: '#33263a', trim: '#ff8a2a', style: 'kala' },
];
const SKIN = '#c98a5e', HAIR = '#1b1216';


// ── GLB player rig retarget + procedural game animation ──
let _hunterGLBPromise = null;
function attachRiggedHunter(R) {
  if (!window.THREE || !THREE.GLTFLoader) {
    console.error('GLTFLoader missing; new player model cannot be displayed.');
    return;
  }
  if (!_hunterGLBPromise) {
    _hunterGLBPromise = new Promise((resolve, reject) => {
      new THREE.GLTFLoader().load('white_mesh_rigged.glb', resolve, undefined, reject);
    });
  }
  _hunterGLBPromise.then(gltf => {
    const model = gltf.scene;
    model.name = 'RiggedPlayerModel';
    model.position.set(0, 1.0, 0);
    model.scale.setScalar(1);
    model.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    });
    const bones = {};
    model.traverse(o => { if (o.isBone) bones[o.name] = o; });
    const required = ['Hips','Spine','Chest','Head','L_Shoulder','L_Elbow','L_Wrist','R_Shoulder','R_Elbow','R_Wrist','L_Hip','L_Knee','L_Ankle','R_Hip','R_Knee','R_Ankle'];
    const missing = required.filter(n => !bones[n]);
    if (missing.length) throw new Error('GLB skeleton missing bones: ' + missing.join(', '));
    R.externalBones = bones;
    R.externalModel = model;
    R.group.add(model);
    // Hide the old procedural body only after the GLB has loaded and its skeleton is verified.
    R.meshes.forEach(m => { m.visible = false; });
    const rest = {};
    Object.keys(bones).forEach(n => rest[n] = bones[n].quaternion.clone());
    const q = new THREE.Quaternion();
    const apply = (dst, src, weight = 1) => {
      if (!bones[dst] || !R.b[src]) return;
      q.copy(rest[dst]).multiply(R.b[src].quaternion);
      bones[dst].quaternion.copy(rest[dst]).slerp(q, weight);
    };
    R.syncExternalPose = () => {
      const b = R.b, e = R.externalBones;
      if (!e) return;
      // Keep imported hips rest position and apply game locomotion offsets.
      if (e.Hips) {
        e.Hips.position.y += (b.hips.position.y - b.hips.userData.rest.y) * 0.0;
        apply('Hips','hips');
      }
      apply('Spine','torso',0.55); apply('Chest','torso',0.45); apply('Head','head');
      apply('L_Shoulder','armR'); apply('L_Elbow','foreR'); apply('L_Wrist','handR');
      apply('R_Shoulder','armL'); apply('R_Elbow','foreL'); apply('R_Wrist','handL');
      apply('L_Hip','legR'); apply('L_Knee','shinR'); apply('L_Ankle','footR');
      apply('R_Hip','legL'); apply('R_Knee','shinL'); apply('R_Ankle','footL');
    };
    R.syncExternalPose();
    // Attach weapon meshes to the new hand bones while preserving their world transforms.
    const attach = (source, targetName) => {
      const target = bones[targetName];
      if (!source || !target) return;
      [...source.children].filter(o => !o.isBone && !o.isSkinnedMesh).forEach(o => target.attach(o));
    };
    attach(R.b.handR,'L_Wrist'); attach(R.b.handL,'R_Wrist'); attach(R.b.back,'Chest');
    console.info('Rigged player model loaded; game pose clips are now driving the GLB skeleton.');
  }).catch(err => {
    console.error('Could not load rigged player model:', err);
    R.meshes.forEach(m => { m.visible = true; });
  });
}

function buildHunter(tier, L = HUNTER_LOOK[tier]) {
  const R = new Rig(), SK = L.skin || SKIN, HR = L.hair || HAIR, hot = L.style === 'kala' ? 0.8 : 0;
  // วัสดุของชุดแต่ละแบบ: หนังพราน, หนังขนคชสีห์, เกล็ดเหรา, เกราะขนหัสดี, เกราะเหล็กดำกาฬสีหะ
  R.look = { [L.cloth]: [0, 0.86, 3], [L.cloth2]: [0, 0.6, 3], [L.vest]: [[0, 0.62, 2], [0, 0.7, 2], [0.25, 0.32, 1], [0.1, 0.45, 1], [0.8, 0.38, 4]][tier] }; if (tier === 4) R.look[L.trim] = [0.9, 0.35, 4];
  R.bone('hips', null, 0, 0.95, 0);
  R.bone('torso', 'hips', 0, 1.05, 0);
  R.bone('head', 'torso', 0, 1.52, 0.01);
  R.bone('back', 'torso', 0, 1.3, -0.2);
  for (const [f, s] of [['R', -1], ['L', 1]]) {
    R.bone('arm' + f, 'torso', 0.25 * s, 1.44, 0);
    R.bone('fore' + f, 'arm' + f, 0.27 * s, 1.17, 0);
    R.bone('hand' + f, 'fore' + f, 0.27 * s, 0.9, 0.01);
    R.bone('leg' + f, 'hips', 0.115 * s, 0.93, 0);
    R.bone('shin' + f, 'leg' + f, 0.125 * s, 0.5, 0.01);
    R.bone('foot' + f, 'shin' + f, 0.125 * s, 0.09, 0);
  }
  // ลำตัว
  R.loft([[0, 0.92, 0, 0.17, 0.13], [0, 1.08, 0, 0.165, 0.125], [0, 1.28, 0.01, 0.215, 0.145], [0, 1.44, 0, 0.2, 0.125], [0, 1.52, 0, 0.075, 0.07]], ['hips', 'torso'], L.vest, { up: [0, 0, 1], seg: 12 });
  R.add(GEO.cyl, SK, { bone: 'torso', p: [0, 0.45, 0], s: [0.062, 0.12, 0.062] });
  // ผ้าคาดอก + ผ้าขาวม้าคาดเอว
  R.add(GEO.box, L.cloth2, { bone: 'torso', p: [0, 0.22, 0], s: [0.09, 0.56, 0.32], r: [0, 0, 0.65] });
  R.add(GEO.torus, L.cloth2, { bone: 'hips', p: [0, 0.08, 0], s: [0.165, 0.135, 0.45], r: [PI / 2, 0, 0] });
  R.add(GEO.torus, L.trim, { bone: 'hips', p: [0, 0.03, 0], s: [0.172, 0.14, 0.3], r: [PI / 2, 0, 0] });
  R.add(GEO.kranok, L.cloth2, { bone: 'hips', p: [0.12, 0.05, 0.14], s: [0.2, 0.36, 0.3], r: [PI - 0.1, 0, 0.1], to: L.trim });
  R.add(GEO.kranok, L.cloth2, { bone: 'hips', p: [-0.02, 0.05, -0.15], s: [0.3, 0.5, 0.3], r: [PI + 0.15, 0, 0], to: L.trim });
  // โจงกระเบน
  R.add(GEO.ball, L.cloth, { bone: 'hips', p: [0, -0.04, -0.01], s: [0.2, 0.16, 0.17] });
  for (const [f, s] of [['R', -1], ['L', 1]]) {
    R.loft([[0.115 * s, 0.95, 0, 0.125, 0.13], [0.135 * s, 0.75, 0, 0.142, 0.142], [0.13 * s, 0.56, 0.01, 0.11, 0.11], [0.125 * s, 0.48, 0.01, 0.08, 0.08]], ['leg' + f, 'shin' + f], L.cloth, { up: [0, 0, 1], seg: 9 });
    R.loft([[0.125 * s, 0.52, 0.01, 0.07, 0.07], [0.125 * s, 0.38, -0.01, 0.075, 0.08], [0.125 * s, 0.1, 0, 0.048, 0.05]], ['shin' + f, 'foot' + f], tier ? L.vest : SK, { up: [0, 0, 1], seg: 8 });
    R.add(GEO.torus, L.trim, { bone: 'shin' + f, p: [0, -0.02, 0], s: [0.085, 0.085, 0.3], r: [PI / 2, 0, 0], glow: hot });
    R.add(GEO.torus, L.trim, { bone: 'shin' + f, p: [0, -0.35, 0], s: [0.058, 0.058, 0.3], r: [PI / 2, 0, 0], glow: hot });
    R.add(GEO.ball, tier ? L.cloth : '#5a3520', { bone: 'foot' + f, p: [0, -0.035, 0.05], s: [0.065, 0.055, 0.13] });
    // แขน
    R.add(GEO.ball, tier ? L.vest : SK, { bone: 'arm' + f, p: [0, -0.01, 0], s: 0.085 });
    R.loft([[0.25 * s, 1.44, 0, 0.062, 0.062], [0.262 * s, 1.3, 0, 0.066, 0.066], [0.27 * s, 1.17, 0, 0.05, 0.05], [0.27 * s, 1.06, 0.005, 0.055, 0.055], [0.27 * s, 0.92, 0.01, 0.038, 0.038]], ['arm' + f, 'fore' + f, 'hand' + f], SK, { up: [0, 0, 1], seg: 8 });
    R.add(GEO.ball, SK, { bone: 'hand' + f, p: [0, -0.02, 0.01], s: [0.05, 0.062, 0.055] });
    R.add(GEO.taper, L.vest, { bone: 'fore' + f, p: [0, -0.15, 0], s: [0.062, 0.17, 0.062], r: [PI, 0, 0], to: tier ? L.cloth : '#5a3520' });
    R.add(GEO.torus, L.trim, { bone: 'fore' + f, p: [0, -0.23, 0.005], s: [0.052, 0.052, 0.35], r: [PI / 2, 0, 0], glow: hot });
    R.add(GEO.torus, L.cloth2, { bone: 'arm' + f, p: [0, -0.13, 0], s: [0.068, 0.068, 0.4], r: [PI / 2, 0, 0] });
    if (tier) { // อินทรธนูทรงกนก
      R.add(GEO.ball, L.vest, { bone: 'arm' + f, p: [0.02 * s, 0.03, 0], s: [0.12, 0.09, 0.125], to: L.trim });
      R.add(GEO.kranok, L.cloth2, { bone: 'arm' + f, p: [0.05 * s, 0.05, 0], s: [0.2 * s, 0.28, 0.4], r: [0, 0, -0.75 * s], to: L.trim, glow: hot });
      R.add(GEO.kranok, L.vest, { bone: 'leg' + f, p: [0.1 * s, -0.02, 0], s: [0.22 * s, 0.3, 0.4], r: [PI, 0, 0.25 * s], to: L.trim });
    }
  }
  // หัว
  R.add(GEO.ball, SK, { bone: 'head', p: [0, 0.13, 0.015], s: [0.125, 0.145, 0.135] });
  R.add(GEO.ball, SK, { bone: 'head', p: [0, 0.06, 0.04], s: [0.09, 0.08, 0.1] });
  R.add(GEO.ball, HR, { bone: 'head', p: [0, 0.18, -0.025], s: [0.14, 0.13, 0.14] });
  R.add(GEO.ball, HR, { bone: 'head', p: [0, 0.33, -0.06], s: [0.055, 0.065, 0.055] });
  R.add(GEO.torus, L.trim, { bone: 'head', p: [0, 0.285, -0.05], s: [0.042, 0.042, 0.3], r: [PI / 2, 0, 0] });
  R.add(GEO.torus, L.cloth2, { bone: 'head', p: [0, 0.185, 0.005], s: [0.132, 0.137, 0.22], r: [PI / 2 - 0.12, 0, 0] });
  for (const s of [1, -1]) {
    R.add(GEO.kranok, L.cloth2, { bone: 'head', p: [0.03 * s, 0.17, -0.14], s: [0.1 * s, 0.24, 0.25], r: [PI + 0.6, 0, 0.35 * s] });
    R.add(GEO.lowball, '#fff6e6', { bone: 'head', p: [0.05 * s, 0.115, 0.135], s: [0.024, 0.018, 0.012] });
    R.add(GEO.lowball, '#1a0c0c', { bone: 'head', p: [0.05 * s, 0.115, 0.143], s: [0.013, 0.017, 0.01] });
    R.add(GEO.box, HR, { bone: 'head', p: [0.052 * s, 0.148, 0.142], s: [0.052, 0.011, 0.014], r: [0, 0, 0.2 * s] });
  }
  if (L.style === 'gaja') for (const s of [1, -1]) {
    R.loft([[0.12 * s, 1.72, 0.05, 0.03, 0.03], [0.21 * s, 1.74, 0.16, 0.026, 0.026], [0.19 * s, 1.86, 0.25, 0.006, 0.006]], ['head'], IVORY, { seg: 6 });
    for (let i = 0; i < 3; i++) blade(R, 'head', [0.09 * s, 0.24 - i * 0.05, -0.08], 0.3, 0.8, 0.9, (-0.5 - i * 0.5) * s, '#b8707a', '#f6d0c8', { twist: 0.8 });
  }
  if (L.style === 'hera') {
    blade(R, 'head', [0, 0.27, 0.05], 0.36, 0.8, 0.5, 0, '#17937c', GOLD2);
    for (const s of [1, -1]) blade(R, 'head', [0.12 * s, 0.17, -0.02], 0.26, 0.9, 0.9, -1.1 * s, '#17937c', '#8fe6c4', { twist: 0.9 });
  }
  if (L.style === 'hatsa') {
    R.add(GEO.cone, GOLD, { bone: 'head', p: [0, 0.27, -0.01], s: [0.085, 0.34, 0.085], to: GOLD2 });
    for (const [n, len, y, c, to] of [[5, 0.92, 0.1, '#0e7f6c', '#e8577a'], [4, 0.6, 0.13, '#17a58a', '#ffe08a']]) for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5; R.add(GEO.plume, i % 2 ? c : '#17a58a', { bone: 'back', p: [t * 0.3, y, n > 4 ? -0.02 : -0.055], s: [len * 0.75, len * (1 - Math.abs(t) * 0.25), 1], r: [0.16, 0, t * 0.75], to: c, paint: (v, q, k) => { if (v.y < 1.4 - len * 0.62) k.copy(C(to)); }, jit: 0.02 }); }
  }
  if (L.style === 'kala') for (const s of [1, -1]) {
    R.loft([[0.09 * s, 1.75, 0.04, 0.032, 0.032], [0.19 * s, 1.88, -0.02, 0.026, 0.026], [0.19 * s, 2.05, 0.06, 0.006, 0.006]], ['head'], '#3b2228', { up: [0, 0, 1], seg: 6, to: '#ff6a1f', glow: 0.5 });
    for (let i = 0; i < 3; i++) blade(R, 'head', [0.08 * s, 0.26 - i * 0.06, -0.08], 0.36, 0.8, 0.8, (-0.4 - i * 0.5) * s, '#ff5a14', '#ffc23c', { twist: 0.8, glow: 0.9 });
  }
  if (L.style === 'folk') { MATTER[SK] = [0, 0.58, 0];
    if (L.hat) { R.add(new THREE.ConeGeometry(1, 1, 16, 2), '#d8b870', { bone: 'head', p: [0, 0.32, -0.01], s: [0.36, 0.2, 0.36], to: '#b8904a', mat: [0, 0.9, 3] }); R.add(GEO.torus, '#8a5a2a', { bone: 'head', p: [0, 0.235, -0.01], s: [0.33, 0.33, 0.12], r: [PI / 2, 0, 0] }); }
    if (L.bun) { R.add(GEO.ball, HR, { bone: 'head', p: [0, 0.27, -0.13], s: [0.075, 0.08, 0.07] }); R.add(GEO.lowball, '#ff9ac2', { bone: 'head', p: [0.09, 0.25, -0.08], s: 0.035 }); }
    if (L.beard) { R.add(GEO.ball, HR, { bone: 'head', p: [0, 0.035, 0.085], s: [0.075, 0.07, 0.06] }); for (const q of [1, -1]) R.add(GEO.ball, HR, { bone: 'head', p: [0.035 * q, 0.075, 0.135], s: [0.04, 0.014, 0.018], r: [0, 0, -0.3 * q] }); }
  }
  R.build({ outline: 0.011, nmap: 2 });
  R.u.uRim.value = 0.45;
  attachRiggedHunter(R);
  return R;
}

// ───────── อาวุธ: ใบมีดชี้ไปทาง +z จากมือ ─────────
function flatGeo(draw, depth = 0.02) {
  const s = new THREE.Shape(); draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 1, curveSegments: 7 });
  return g.translate(0, 0, -depth / 2).rotateY(-PI / 2);
}
const NGAO = flatGeo(s => { s.moveTo(0, 0.05); s.bezierCurveTo(0.25, 0.1, 0.6, 0.12, 0.98, 0.3); s.bezierCurveTo(0.86, 0.02, 0.6, -0.16, 0.3, -0.17); s.bezierCurveTo(0.16, -0.17, 0.08, -0.12, 0, -0.05); }, 0.03);
const NGAO_HOOK = flatGeo(s => { s.moveTo(0, 0); s.bezierCurveTo(0.05, 0.14, 0.18, 0.2, 0.34, 0.24); s.bezierCurveTo(0.24, 0.12, 0.2, 0.06, 0.2, 0); }, 0.02);
const DAAB = flatGeo(s => { s.moveTo(0, 0.02); s.bezierCurveTo(0.35, 0.02, 0.65, 0.05, 0.96, 0.14); s.bezierCurveTo(0.9, -0.02, 0.6, -0.075, 0.35, -0.055); s.lineTo(0, -0.03); }, 0.014);
const BLADE_COL = [
  { m: '#c9d2da', e: '#f4fbff', w: '#6b3d22', t: '#d8a94a' },
  { m: '#fff0cc', e: '#ffffff', w: '#8e1f2a', t: '#e8b13a' },
  { m: '#2fae7a', e: '#d0ffe6', w: '#0f4a38', t: '#f0c050', p: '#5fd3c0' },
  { m: '#ffc4d2', e: '#ffffff', w: '#0d5f53', t: '#f0bf45' },
  { m: '#ff7a26', e: '#ffe08a', w: '#1c1420', t: '#ff8a2a', glow: 0.9 },
];
const WTYPE = {
  ngao: { base: 0.95, tip: 2.0, back: true },
  daab: { base: 0.12, tip: 1.08 },
  bow: {},
};
// ใบมีด: เหล็ก, งา, ผลึกเกล็ด, เปลือกชมพูเคลือบ, เหล็กเผาไฟ
const BLADE_MAT = [[0.95, 0.24, 4], [0, 0.28, 2], [0.55, 0.16, 1], [0.35, 0.2, 1], [0.85, 0.34, 4]];
function weaponRig(tier) { const c = BLADE_COL[tier], R = new Rig(); R.look = { [c.m]: BLADE_MAT[tier], [c.w]: [0, 0.5, 2], [c.t]: [0.92, 0.28, 4], '#c4242f': [0, 0.55, 3] }; return R; }
function buildWeapon(type, tier) {
  const c = BLADE_COL[tier], g = c.glow || 0;
  if (type === 'ngao') {
    const R = weaponRig(tier);
    R.add(GEO.cyl, c.w, { p: [0, 0, 0.05], s: [0.028, 1.95, 0.028], r: [PI / 2, 0, 0] });
    for (const z of [-0.9, -0.2, 0.55, 0.98]) R.add(GEO.cyl, c.t, { p: [0, 0, z], s: [0.04, 0.07, 0.04], r: [PI / 2, 0, 0] });
    R.add(GEO.cone, c.t, { p: [0, 0, -0.93], s: [0.04, 0.18, 0.04], r: [-PI / 2, 0, 0] });
    R.add(NGAO, c.m, { p: [0, 0, 1.0], s: [1.25, 1.25, 1.05], to: c.e, glow: g });
    R.add(NGAO_HOOK, c.t, { p: [0, 0.04, 1.02], s: 1.05 });
    if (tier) { blade(R, null, [0, -0.06, 0.95], 0.4, 0.8, -2.3, 0, c.w, c.t); blade(R, null, [0, -0.06, 0.8], 0.3, 0.8, -2.5, 0, '#c4242f', c.t); }
    else R.add(GEO.cone, '#c4242f', { p: [0, 0, 0.92], s: [0.075, 0.22, 0.075], r: [PI, 0, 0] });
    return R.static({ outline: 0.012 });
  }
  if (type === 'daab') {
    const R = weaponRig(tier);
    R.add(GEO.cyl, c.w, { p: [0, 0, -0.08], s: [0.022, 0.34, 0.022], r: [PI / 2, 0, 0] });
    R.add(GEO.cyl, c.t, { p: [0, 0, 0.1], s: [0.05, 0.025, 0.05], r: [PI / 2, 0, 0] });
    R.add(GEO.ball, c.t, { p: [0, 0, -0.26], s: 0.03 });
    R.add(DAAB, c.m, { p: [0, 0, 0.11], s: [1.6, 1.35, 1.0], to: c.e, glow: g });
    if (tier) blade(R, null, [0, 0.03, 0.12], 0.2, 0.9, -0.9, 0, c.w, c.t);
    else R.add(GEO.kranok, '#c4242f', { p: [0, 0, -0.27], s: [0.08, 0.2, 0.2], r: [PI, 0, 0] });
    return R.static({ outline: 0.01 });
  }
  const R = weaponRig(tier);
  for (const s of [1, -1]) {
    R.loft([[0, 0.05 * s, 0.02, 0.03, 0.03], [0, 0.32 * s, 0.1, 0.028, 0.028], [0, 0.62 * s, 0.02, 0.022, 0.022], [0, 0.82 * s, -0.1, 0.015, 0.015], [0, 0.93 * s, -0.06, 0.008, 0.008]], [], c.w, { up: [1, 0, 0], seg: 7, to: tier ? c.m : c.w, glow: 0 });
    R.add(GEO.cyl, c.t, { p: [0, 0.34 * s, 0.1], s: [0.036, 0.05, 0.036] });
    R.add(GEO.kranok, tier ? c.m : c.t, { p: [0, 0.45 * s, 0.1], s: [0.22, 0.3 * s, 0.3], r: [0, -PI / 2, 0], to: c.t, glow: g });
  }
  R.add(GEO.cyl, c.t, { p: [0, 0, 0.02], s: [0.036, 0.16, 0.036] });
  const grp = R.static({ outline: 0.01 });
  const sg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0.82, -0.1, 0, 0, -0.1, 0, -0.82, -0.1], 3));
  const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: '#fff2d0' }));
  grp.add(str);
  const arrow = buildArrow(tier); arrow.visible = false; grp.add(arrow);
  grp.userData = { string: sg.attributes.position, arrow };
  return grp;
}
function buildArrow(tier) {
  const c = BLADE_COL[tier], R = weaponRig(tier);
  R.add(GEO.cyl, c.w, { p: [0, 0, 0.4], s: [0.01, 0.9, 0.01], r: [PI / 2, 0, 0] });
  R.add(GEO.cone, c.e, { p: [0, 0, 0.84], s: [0.03, 0.14, 0.03], r: [PI / 2, 0, 0], glow: 0.6 });
  R.add(GEO.box, '#e0523c', { p: [0, 0, 0.02], s: [0.07, 0.005, 0.12] });
  R.add(GEO.box, '#e0523c', { p: [0, 0, 0.02], s: [0.005, 0.07, 0.12] });
  return R.static({ outline: 0.006 });
}

// ───────── ท่าทาง → กระดูก ─────────
function poseHunter(R, p) {
  const b = R.b, g = k => p[k] || 0;
  b.hips.position.set(g('hx'), b.hips.userData.rest.y + g('hy'), g('hz'));
  b.hips.rotation.set(g('hp'), g('hyaw'), g('hr'), 'YXZ');
  b.torso.rotation.set(g('tx'), g('ty'), g('tz'), 'YXZ');
  b.head.rotation.set(g('hdx') - g('tx') * 0.6, g('hdy') - g('ty') * 0.6, 0, 'YXZ');
  b.armR.rotation.set(g('ax'), g('ay'), -0.08 + g('az'), 'YXZ');
  b.foreR.rotation.set(g('ex') - 0.12, 0, 0);
  b.handR.rotation.set(g('wx'), g('wy'), g('wz'), 'YXZ');
  b.armL.rotation.set(g('bx'), g('by'), 0.08 + g('bz'), 'YXZ');
  b.foreL.rotation.set(g('fx') - 0.12, 0, 0);
  b.handL.rotation.set(g('vx'), g('vy'), g('vz'), 'YXZ');
  b.legR.rotation.set(g('lx'), 0, -g('lz'), 'YXZ'); b.shinR.rotation.x = Math.max(0, g('kx'));
  b.legL.rotation.set(g('mx'), 0, g('mz'), 'YXZ'); b.shinL.rotation.x = Math.max(0, g('nx'));
  b.footR.rotation.x = -(g('lx') + Math.max(0, g('kx'))) * 0.7;
  b.footL.rotation.x = -(g('mx') + Math.max(0, g('nx'))) * 0.7;
  if (R.syncExternalPose) R.syncExternalPose();
}
// ดึงมือไปจับจุดในโลก (สองท่อนแขน) สำหรับถืออาวุธสองมือและน้าวสายธนู
const _ik = { a: V(), b: V(), c: V(), d: V(), q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), dn: V(0, -1, 0), q0: new THREE.Quaternion() };
function ikArm(R, side, target, w) {
  if (w <= 0.01) return;
  const k = _ik, arm = R.b['arm' + side], fore = R.b['fore' + side], s = side === 'L' ? 1 : -1, l1 = 0.27, l2 = 0.3;
  R.b.torso.updateWorldMatrix(true, false);
  const T = k.a.copy(target); R.b.torso.worldToLocal(T).sub(arm.position);
  const d = clamp(T.length(), 0.12, l1 + l2 - 0.005), dir = k.b.copy(T).normalize();
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), h = l1 * Math.sqrt(1 - cosA * cosA);
  const pole = k.c.set(0.7 * s, -1, -0.5); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const elbow = k.d.copy(dir).multiplyScalar(l1 * cosA).addScaledVector(pole, h);
  k.q1.setFromUnitVectors(k.dn, pole.copy(elbow).normalize());
  k.q2.setFromUnitVectors(k.dn, dir.multiplyScalar(d).sub(elbow).normalize());
  k.q2.premultiply(k.q0.copy(k.q1).invert());
  arm.quaternion.slerp(k.q1, w); fore.quaternion.slerp(k.q2, w);
}

// ───────── ท่ายืนและท่าโจมตี ─────────
const STANCE = {
  ngao: { tx: 0.1, ty: -0.35, ax: -0.7, ay: -0.2, ex: -0.8, wx: 1.15, hy: -0.07, lx: 0.3, kx: 0.25, mx: -0.35, nx: 0.35, lz: 0.08, mz: 0.08 },
  daab: { tx: 0.16, ty: -0.2, ax: -0.55, ay: -0.35, ex: -0.95, wx: 1.0, bx: -0.9, by: 0.3, fx: -0.9, vx: 1.2, hy: -0.08, lx: 0.3, kx: 0.3, mx: -0.35, nx: 0.35, lz: 0.1, mz: 0.1 },
  bow: { tx: 0.06, ty: -0.45, bx: -0.75, by: 0.35, fx: -0.35, vx: 1.0, ax: -0.4, ex: -1.0, hy: -0.05, lx: 0.25, kx: 0.2, mx: -0.25, nx: 0.25, lz: 0.08, mz: 0.08 },
};
const S_ = t => STANCE[t];
const CLIPS = {
  // ง้าว
  ngao1: clip([[0, S_('ngao')], [0.3, { tx: -0.35, ty: -0.45, ax: -2.75, ay: -0.1, ex: -0.55, wx: 0.5, hy: 0.02, lx: 0.1, kx: 0.1, mx: -0.45, nx: 0.6 }], [0.44, { tx: 0.6, ty: 0.25, ax: -0.75, ay: 0, ex: -0.1, wx: 0.68, hy: -0.2, lx: 0.65, kx: 0.4, mx: -0.75, nx: 0.75 }, 'i'], [0.66, { tx: 0.55, ty: 0.25, ax: -0.7, ay: 0, ex: -0.1, wx: 0.7, hy: -0.18, lx: 0.6, kx: 0.4, mx: -0.7, nx: 0.7 }], [0.95, S_('ngao')]]),
  ngao2: clip([[0, S_('ngao')], [0.24, { tx: 0.12, ty: -1.15, ax: -1.15, ay: -0.75, ex: -0.35, wx: 1.45, hy: -0.12, lx: 0.4, kx: 0.4, mx: -0.35, nx: 0.4 }], [0.46, { tx: 0.18, ty: 1.1, ax: -1.4, ay: 0.55, ex: -0.05, wx: 1.35, hy: -0.18, lx: 0.55, kx: 0.3, mx: -0.5, nx: 0.6 }, 'o'], [0.62, { tx: 0.15, ty: 1.25, ax: -1.4, ay: 0.7, ex: -0.05, wx: 1.35, hy: -0.15, lx: 0.5, kx: 0.3, mx: -0.45, nx: 0.55 }], [0.92, S_('ngao')]]),
  ngao3: clip([[0, S_('ngao')], [0.25, { hyaw: 0.0, tx: 0.2, ty: 0.9, ax: -1.2, ay: 0.7, ex: -0.3, wx: 1.5, hy: -0.22, lx: 0.4, kx: 0.6, mx: -0.4, nx: 0.7 }], [0.62, { hyaw: -TAU, tx: 0.1, ty: -0.9, ax: -1.45, ay: -0.6, ex: 0, wx: 1.4, hy: -0.1 }, 'l'], [0.78, { hyaw: -TAU, tx: -0.3, ty: -0.4, ax: -2.7, ay: 0, ex: -0.3, wx: 0.6, hy: 0.12, lx: 0.2, mx: -0.6, nx: 0.8 }], [0.9, { hyaw: -TAU, tx: 0.65, ty: 0.3, ax: -0.75, ay: 0, ex: 0, wx: 0.6, hy: -0.28, lx: 0.7, kx: 0.5, mx: -0.85, nx: 0.9 }, 'i'], [1.12, { hyaw: -TAU, tx: 0.6, ty: 0.3, ax: -0.75, ay: 0, ex: 0, wx: 0.62, hy: -0.25, lx: 0.65, kx: 0.5, mx: -0.8, nx: 0.85 }], [1.4, { ...S_('ngao'), hyaw: -TAU }]]),
  ngaoCharge: clip([[0, S_('ngao')], [0.3, { tx: -0.3, ty: -0.85, ax: -2.35, ay: -0.5, ex: -0.8, wx: 0.55, hy: -0.22, lx: 0.45, kx: 0.6, mx: -0.6, nx: 0.75, lz: 0.12, mz: 0.12 }]]),
  ngaoRelease: clip([[0, { tx: -0.35, ty: -0.85, ax: -2.6, ay: -0.4, ex: -0.7, wx: 0.45, hy: -0.1, lx: 0.45, kx: 0.6, mx: -0.6, nx: 0.75 }], [0.12, { tx: -0.2, ty: -0.4, ax: -2.6, ay: 0, ex: -0.4, wx: 0.5, hy: 0.25, lx: 0.4, kx: 0.9, mx: -0.7, nx: 1.1 }], [0.26, { tx: 0.8, ty: 0.35, ax: -0.7, ay: 0, ex: 0, wx: 0.42, hy: -0.35, lx: 0.8, kx: 0.6, mx: -1.0, nx: 1.05 }, 'i'], [0.62, { tx: 0.75, ty: 0.35, ax: -0.7, ay: 0, ex: 0, wx: 0.45, hy: -0.32, lx: 0.75, kx: 0.6, mx: -0.95, nx: 1.0 }], [1.0, S_('ngao')]]),
  ngaoSp: clip([[0, S_('ngao')], [0.25, { ty: 0.9, tx: 0.25, ax: -1.1, ay: 0.7, ex: -0.3, wx: 1.5, hy: -0.35, lx: 0.5, kx: 0.9, mx: -0.6, nx: 1.0 }], [0.75, { hyaw: -2 * TAU, ty: -0.8, tx: 0.1, ax: -1.5, ay: -0.6, ex: 0, wx: 1.45, hy: 0.75, lx: 0.3, kx: 1.0, mx: -0.5, nx: 1.0 }, 'l'], [0.95, { hyaw: -2 * TAU, tx: -0.45, ty: -0.3, ax: -2.8, ay: 0, ex: -0.4, wx: 0.5, hy: 1.1, lx: 0.4, kx: 1.2, mx: -0.7, nx: 1.2 }], [1.1, { hyaw: -2 * TAU, tx: 0.85, ty: 0.3, ax: -0.7, ay: 0, ex: 0, wx: 0.4, hy: -0.38, lx: 0.8, kx: 0.7, mx: -1.05, nx: 1.1 }, 'i'], [1.5, { hyaw: -2 * TAU, tx: 0.8, ty: 0.3, ax: -0.7, ay: 0, ex: 0, wx: 0.42, hy: -0.35, lx: 0.8, kx: 0.7, mx: -1.0, nx: 1.05 }], [1.8, { ...S_('ngao'), hyaw: -2 * TAU }]]),
  // ดาบคู่
  daab1: clip([[0, S_('daab')], [0.12, { tx: 0.05, ty: -0.95, ax: -2.2, ay: -0.5, ex: -0.8, wx: 0.9, bx: -0.8, by: 0.3, fx: -1.0, vx: 1.2, hy: -0.08, lx: 0.3, kx: 0.3, mx: -0.4, nx: 0.4 }], [0.24, { tx: 0.4, ty: 0.75, ax: -0.9, ay: 0.6, ex: -0.1, wx: 1.1, bx: -0.3, by: 0.7, fx: -1.2, vx: 1.2, hy: -0.16, lx: 0.55, kx: 0.4, mx: -0.6, nx: 0.6 }, 'o'], [0.42, S_('daab')]]),
  daab2: clip([[0, S_('daab')], [0.11, { tx: 0.05, ty: 0.95, bx: -2.2, by: 0.5, fx: -0.8, vx: 0.9, ax: -0.6, ay: -0.2, ex: -1.0, wx: 1.1, hy: -0.08, mx: 0.2, nx: 0.3, lx: -0.3, kx: 0.4 }], [0.23, { tx: 0.4, ty: -0.75, bx: -0.9, by: -0.6, fx: -0.1, vx: 1.1, ax: -0.3, ay: -0.7, ex: -1.2, wx: 1.2, hy: -0.16, mx: 0.5, nx: 0.4, lx: -0.6, kx: 0.6 }, 'o'], [0.42, S_('daab')]]),
  daab3: clip([[0, S_('daab')], [0.12, { tx: 0.2, ty: 0.9, ax: -1.3, ay: 0.9, ex: -0.5, wx: 1.5, bx: -1.2, by: -0.3, fx: -0.6, vx: 1.4, hy: -0.15, lx: 0.4, kx: 0.4, mx: -0.4, nx: 0.5 }], [0.28, { tx: 0.12, ty: -0.95, ax: -1.45, ay: -0.8, ex: 0, wx: 1.5, bx: -1.45, by: -0.4, fx: 0, vx: 1.45, hy: -0.1, lx: 0.5, kx: 0.3, mx: -0.5, nx: 0.6 }, 'o'], [0.48, S_('daab')]]),
  daab4: clip([[0, S_('daab')], [0.18, { tx: -0.35, ty: 0, ax: -2.8, ay: -0.45, ex: -0.7, wx: 0.6, bx: -2.8, by: 0.45, fx: -0.7, vx: 0.6, hy: 0.12, lx: 0.2, kx: 0.6, mx: -0.6, nx: 0.9 }], [0.32, { tx: 0.65, ty: 0, ax: -0.8, ay: 0.45, ex: 0, wx: 1.0, bx: -0.8, by: -0.45, fx: 0, vx: 1.0, hy: -0.26, lx: 0.7, kx: 0.5, mx: -0.8, nx: 0.85 }, 'i'], [0.5, { tx: 0.6, ty: 0, ax: -0.8, ay: 0.45, ex: 0, wx: 1.0, bx: -0.8, by: -0.45, fx: 0, vx: 1.0, hy: -0.24, lx: 0.65, kx: 0.5, mx: -0.75, nx: 0.8 }], [0.72, S_('daab')]]),
  daabSpin: clip([[0, S_('daab')], [0.16, { ty: 0.7, tx: 0.2, ax: -1.2, ay: 0.4, ex: -0.4, wx: 1.4, bx: -1.2, by: 0.9, fx: -0.4, vx: 1.4, hy: -0.25, lx: 0.4, kx: 0.7, mx: -0.4, nx: 0.7 }], [0.85, { hyaw: -2 * TAU, ty: 0, tx: 0.15, ax: -1.5, ay: -1.1, ex: 0, wx: 1.5, bx: -1.5, by: 1.1, fx: 0, vx: 1.5, hy: -0.15, lx: 0.3, kx: 0.4, mx: -0.3, nx: 0.4 }, 'l'], [1.1, { ...S_('daab'), hyaw: -2 * TAU }]]),
  daabSp: clip([[0, S_('daab')], [0.2, { tx: -0.2, ax: -2.6, ay: -0.6, ex: -0.8, wx: 0.8, bx: -2.6, by: 0.6, fx: -0.8, vx: 0.8, hy: 0.05 }], ...Array.from({ length: 9 }, (_, i) => [0.32 + i * 0.12, i % 2 ? { tx: 0.45, ty: -0.8, ax: -2.3, ay: -0.6, ex: -0.6, wx: 0.9, bx: -0.8, by: -0.5, fx: 0, vx: 1.1, hy: -0.2, lx: 0.5, kx: 0.5, mx: -0.6, nx: 0.7 } : { tx: 0.45, ty: 0.8, ax: -0.8, ay: 0.5, ex: 0, wx: 1.1, bx: -2.3, by: 0.6, fx: -0.6, vx: 0.9, hy: -0.2, lx: 0.5, kx: 0.5, mx: -0.6, nx: 0.7 }, 'o']), [1.5, { tx: -0.4, ty: 0, ax: -2.9, ay: -0.4, ex: -0.6, wx: 0.6, bx: -2.9, by: 0.4, fx: -0.6, vx: 0.6, hy: 0.2 }], [1.64, { tx: 0.8, ty: 0, ax: -0.7, ay: 0.4, ex: 0, wx: 0.9, bx: -0.7, by: -0.4, fx: 0, vx: 0.9, hy: -0.35, lx: 0.8, kx: 0.6, mx: -1.0, nx: 1.05 }, 'i'], [1.95, { tx: 0.75, ty: 0, ax: -0.7, ay: 0.4, ex: 0, wx: 0.9, bx: -0.7, by: -0.4, fx: 0, vx: 0.9, hy: -0.3, lx: 0.8, kx: 0.6, mx: -1.0, nx: 1.05 }], [2.2, S_('daab')]]),
  // ธนู (มือขวาใช้ IK น้าวสาย)
  bowDraw: clip([[0, S_('bow')], [0.22, { tx: 0, ty: -0.95, bx: -1.5, by: 0.95, fx: 0.1, vx: 1.42, ax: -1.4, ay: 0.4, ex: -1.9, hy: -0.12, lx: 0.45, kx: 0.4, mx: -0.45, nx: 0.45, hdy: 0.4, lz: 0.1, mz: 0.1 }]]),
  bowShot: clip([[0, { tx: 0, ty: -0.95, bx: -1.5, by: 0.95, fx: 0.1, vx: 1.42, ax: -1.4, ay: 0.4, ex: -1.9, hy: -0.12, lx: 0.45, kx: 0.4, mx: -0.45, nx: 0.45, hdy: 0.4 }], [0.08, { tx: -0.12, ty: -1.05, bx: -1.6, by: 1.0, fx: 0.1, vx: 1.42, ax: -1.3, ay: -0.9, ex: -1.0, hy: -0.08, lx: 0.45, kx: 0.4, mx: -0.45, nx: 0.45, hdy: 0.4 }, 'o'], [0.42, S_('bow')]]),
  bowSp: clip([[0, S_('bow')], [0.3, { tx: -0.1, ty: -1.0, bx: -1.55, by: 1.0, fx: 0.1, vx: 1.42, hy: -0.42, lx: 0.9, kx: 1.3, mx: -0.9, nx: 0.95, hdy: 0.4, ax: -1.4, ay: 0.4, ex: -1.9 }], [0.95, { tx: -0.15, ty: -1.05, bx: -1.55, by: 1.0, fx: 0.1, vx: 1.42, hy: -0.46, lx: 0.9, kx: 1.35, mx: -0.95, nx: 1.0, hdy: 0.4, ax: -1.4, ay: 0.4, ex: -1.9 }], [1.03, { tx: -0.35, ty: -1.2, bx: -1.75, by: 1.05, fx: 0.1, vx: 1.42, hy: -0.4, hz: -0.25, lx: 0.9, kx: 1.3, mx: -0.95, nx: 1.0, hdy: 0.4, ax: -1.2, ay: -1.1, ex: -0.8 }, 'o'], [1.7, S_('bow')]]),
  // ทั่วไป
  roll: clip([[0, { hy: -0.15, tx: 0.4 }], [0.09, { hp: 0.7, hy: -0.42, tx: 0.7, hdx: 0.5, ax: -1.2, ex: -1.6, bx: -1.2, fx: -1.6, lx: -1.3, kx: 1.9, mx: -1.3, nx: 1.9 }, 'l'], [0.4, { hp: 5.6, hy: -0.52, tx: 0.7, hdx: 0.5, ax: -1.2, ex: -1.6, bx: -1.2, fx: -1.6, lx: -1.4, kx: 2.0, mx: -1.4, nx: 2.0 }, 'l'], [0.55, { hp: TAU, hy: -0.3, tx: 0.35, hdx: 0, ax: -0.5, ex: -0.8, bx: -0.5, fx: -0.8, lx: 0.5, kx: 0.9, mx: -0.9, nx: 1.0 }], [0.68, { hp: TAU, hy: -0.05, tx: 0.1, lx: 0.2, kx: 0.2, mx: -0.2, nx: 0.2 }]]),
  flinch: clip([[0, {}], [0.1, { tx: -0.45, ty: 0.5, hdx: -0.4, ax: 0.5, az: -0.6, ex: -0.8, bx: 0.4, bz: 0.7, fx: -0.8, hy: -0.12, lx: -0.4, kx: 0.5, mx: 0.35, nx: 0.4 }, 'o'], [0.5, { tx: 0.1, hy: -0.05 }]]),
  knock: clip([[0, {}], [0.12, { hp: -0.6, hy: 0.35, tx: -0.4, ax: -1.6, az: -0.7, bx: -1.6, bz: 0.7, lx: -0.6, kx: 0.6, mx: -0.9, nx: 0.8 }, 'o'], [0.42, { hp: -1.5, hy: -0.72, tx: -0.15, ax: -0.4, az: -1.2, bx: -0.5, bz: 1.2, lx: -0.25, kx: 0.3, mx: -0.5, nx: 0.8 }], [1.0, { hp: -1.52, hy: -0.76, tx: 0, ax: -0.2, az: -1.1, bx: -0.2, bz: 1.1, lx: 0, kx: 0.1, mx: -0.2, nx: 0.4 }], [1.35, { hp: 0.2, hy: -0.45, tx: 0.7, ax: -0.9, ex: -0.2, bx: -0.9, fx: -0.2, lx: 0.6, kx: 1.6, mx: -1.4, nx: 1.7 }], [1.6, { hp: 0, hy: -0.05, tx: 0.1 }]]),
  faint: clip([[0, {}], [0.4, { hy: -0.42, tx: 0.6, hdx: 0.5, lx: 0.1, kx: 1.7, mx: -0.1, nx: 1.8 }], [1.0, { hp: 1.5, hy: -0.78, tx: 0.05, az: -0.9, bz: 0.9, lx: 0.05, kx: 0.1, mx: -0.05, nx: 0.2 }]]),
  drink: clip([[0, {}], [0.25, { bx: -1.5, by: -0.35, fx: -1.95, hdx: -0.35, tx: -0.15 }], [1.0, { bx: -1.65, by: -0.4, fx: -2.0, hdx: -0.5, tx: -0.2 }], [1.25, {  bx: 0, by: 0, fx: 0, hdx: 0, tx: 0 }]]),
  cheer: clip([[0, {}], [0.3, { ax: -3.0, ex: -0.2, wx: 0.3, tx: -0.15, hdx: -0.3, bx: 0.3, bz: 0.5, fx: -1.4 }], [1.6, { ax: -3.0, ex: -0.2, wx: 0.3, tx: -0.15, hdx: -0.3, bx: 0.3, bz: 0.5, fx: -1.4 }], [1.9, { ax: 0, ex: 0, wx: 0, tx: 0, hdx: 0, bx: 0, bz: 0, fx: 0 }]]),
  cover: clip([[0, {}], [0.16, { ax: -2.5, ay: 0.5, ex: -2.0, bx: -2.5, by: -0.5, fx: -2.0, tx: 0.45, hdx: 0.35, hy: -0.22, lx: 0.4, kx: 0.6, mx: -0.45, nx: 0.7 }, 'o'], [1.0, { ax: -2.5, ay: 0.5, ex: -2.0, bx: -2.5, by: -0.5, fx: -2.0, tx: 0.4, hdx: 0.35, hy: -0.2, lx: 0.4, kx: 0.6, mx: -0.45, nx: 0.7 }], [1.2, {}]]),
  kneel: clip([[0, {}], [0.25, { hy: -0.5, tx: 0.45, lx: 0.25, kx: 1.75, mx: -1.45, nx: 1.5, ax: -0.9, ex: -0.7, bx: -0.8, by: -0.2, fx: -0.8 }]]),
  place: clip([[0, {}], [0.28, { hy: -0.42, tx: 0.75, lx: 0.5, kx: 1.5, mx: -1.3, nx: 1.4, ax: -1.0, bx: -1.0, fx: -0.2, ex: -0.2 }], [0.55, { hy: -0.42, tx: 0.75, lx: 0.5, kx: 1.5, mx: -1.3, nx: 1.4, ax: -1.0, bx: -1.0, fx: -0.2, ex: -0.2 }], [0.8, { hy: 0, tx: 0, lx: 0, kx: 0, mx: 0, nx: 0, ax: 0, bx: 0, fx: 0, ex: 0 }]]),
};

// ───────── เจ้าจ๋อ ลิงเผือกคู่ใจ ─────────
function buildMonkey() {
  const R = new Rig(), F = '#f7efe2', S = '#f0b79a'; R.look = { [F]: [0, 0.75, 2], '#c4242f': [0, 0.6, 3] };
  R.bone('hips', null, 0, 0.42, 0);
  R.bone('torso', 'hips', 0, 0.48, 0); R.bone('head', 'torso', 0, 0.78, 0.02); R.bone('back', 'torso', 0, 0.6, -0.1);
  for (const [f, s] of [['R', -1], ['L', 1]]) {
    R.bone('arm' + f, 'torso', 0.13 * s, 0.72, 0); R.bone('fore' + f, 'arm' + f, 0.15 * s, 0.56, 0); R.bone('hand' + f, 'fore' + f, 0.15 * s, 0.4, 0);
    R.bone('leg' + f, 'hips', 0.075 * s, 0.42, 0); R.bone('shin' + f, 'leg' + f, 0.09 * s, 0.23, 0.02); R.bone('foot' + f, 'shin' + f, 0.09 * s, 0.05, 0);
    R.loft([[0.12 * s, 0.73, 0, 0.045, 0.045], [0.15 * s, 0.56, 0, 0.04, 0.04], [0.15 * s, 0.4, 0, 0.035, 0.035]], ['arm' + f, 'fore' + f, 'hand' + f], F, { up: [0, 0, 1], seg: 7 });
    R.loft([[0.07 * s, 0.44, 0, 0.07, 0.07], [0.09 * s, 0.24, 0.02, 0.05, 0.05], [0.09 * s, 0.07, 0, 0.035, 0.035]], ['leg' + f, 'shin' + f, 'foot' + f], F, { up: [0, 0, 1], seg: 7 });
    R.add(GEO.ball, S, { bone: 'hand' + f, p: [0, -0.02, 0.01], s: 0.045 });
    R.add(GEO.ball, S, { bone: 'foot' + f, p: [0, -0.02, 0.05], s: [0.045, 0.035, 0.09] });
    R.add(GEO.ball, S, { bone: 'head', p: [0.155 * s, 0.13, -0.01], s: [0.03, 0.06, 0.05] });
    R.add(GEO.lowball, '#1a0c0c', { bone: 'head', p: [0.05 * s, 0.13, 0.142], s: [0.018, 0.024, 0.01] });
    R.add(GEO.torus, GOLD, { bone: 'fore' + f, p: [0, -0.12, 0], s: [0.042, 0.042, 0.3], r: [PI / 2, 0, 0] });
  }
  R.loft([[0, 0.38, 0, 0.1, 0.09], [0, 0.52, 0.01, 0.12, 0.11], [0, 0.7, 0, 0.11, 0.09], [0, 0.8, 0, 0.05, 0.05]], ['hips', 'torso'], F, { up: [0, 0, 1], seg: 10 });
  R.add(GEO.taper, '#c4242f', { bone: 'torso', p: [0, 0.14, 0.005], s: [0.13, 0.2, 0.115], r: [PI, 0, 0], to: '#e0523c' });
  R.add(GEO.torus, GOLD, { bone: 'torso', p: [0, 0.27, 0], s: [0.09, 0.08, 0.4], r: [PI / 2, 0, 0] });
  R.add(GEO.ball, F, { bone: 'head', p: [0, 0.13, 0], s: [0.15, 0.145, 0.14] });
  R.add(GEO.ball, S, { bone: 'head', p: [0, 0.115, 0.06], s: [0.11, 0.1, 0.09] });
  R.add(GEO.ball, S, { bone: 'head', p: [0, 0.07, 0.11], s: [0.07, 0.05, 0.05] });
  R.add(GEO.torus, GOLD, { bone: 'head', p: [0, 0.2, 0.01], s: [0.135, 0.13, 0.25], r: [PI / 2 - 0.15, 0, 0] });
  R.add(GEO.cone, GOLD, { bone: 'head', p: [0, 0.24, 0], s: [0.06, 0.2, 0.06], to: GOLD2 });
  const T = [[0, 0.42, -0.1], [0, 0.45, -0.28], [0, 0.6, -0.4], [0, 0.8, -0.42]];
  T.forEach((p, i) => R.bone('tail' + (i + 1), i ? 'tail' + i : 'hips', ...p));
  R.loft([...T.map(p => [p[0], p[1], p[2], 0.028, 0.028]), [0, 0.95, -0.33, 0.02, 0.02]], ['tail1', 'tail2', 'tail3', 'tail4'], F, { up: [1, 0, 0], seg: 6 });
  R.build({ outline: 0.0095, nmap: 2 }); R.u.uSfF.value.set(7, 9, 14, 9);
  const W = new Rig();
  W.add(GEO.cyl, '#8a4f28', { p: [0, 0, 0.18], s: [0.02, 0.7, 0.02], r: [PI / 2, 0, 0] });
  for (const z of [-0.17, 0.53]) W.add(GEO.cyl, GOLD, { p: [0, 0, z], s: [0.03, 0.08, 0.03], r: [PI / 2, 0, 0] });
  R.b.handR.add(W.static({ outline: 0.008 }));
  return R;
}
