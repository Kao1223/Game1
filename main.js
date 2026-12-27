'use strict';
// ───────── ตัวเกม: ฉาก กล้อง ภารกิจ รางวัล และลูปหลัก ─────────
const SAVE_KEY = 'himmapan-hunter-v1';
const NEW_SAVE = () => ({ type: 'ngao', weapon: { ngao: 0, daab: 0, bow: 0 }, owned: { ngao: [0], daab: [0], bow: [0] }, armor: 0, ownedA: [0], plus: {}, mats: {}, money: 200, meal: 'tomyam', clear: {}, legend: {}, quest: 0, hard: false, snd: true, sens: 1, gfx: 'auto', noon: false, tips: 0 });
function loadSave() {
  const s = NEW_SAVE();
  try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (o && o.weapon) Object.assign(s, o, { weapon: { ...s.weapon, ...o.weapon }, owned: { ...s.owned, ...o.owned } }); } catch (e) { /* เริ่มใหม่ถ้าอ่านไม่ได้ */ }
  return s;
}

// ในหมู่บ้านใช้ได้เฉพาะเดิน วิ่ง ม้วน และพูดคุย
const townInput = I => ({ mag: I.mag, yaw: I.yaw, sprint: I.sprint, held: () => false, peek: () => false, take: k => { const v = I.take(k); return v && (k === 'interact' || k === 'roll'); } });
class Game {
  constructor(save) {
    this.S = save; this.canvas = document.getElementById('view');
    this.low = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4;
    LOWPOLY = this.low; const R = this.R = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.pr = Math.min(devicePixelRatio || 1, this.low ? 1.5 : 2); R.setPixelRatio(this.pr);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, 0.25, 30000);
    this.audio = new Sound(); this.audio.on = save.snd; this.input = new Input(this.canvas); this.input.sens = save.sens;
    this.fx = new FX(this.scene, this.low ? 900 : 1500); this.world = new World(this.low); this.scene.add(this.world.group); this.scene.fog = this.world.fog; this.world.town.g = this; this.panel = null;
    this.post = new Post(this); this.applyGfx(); this.tracks = new Tracks(this); this.mount = new Mount(this); this.monsters = []; this.kills = []; this.loading = false; this.trip = 0; this.haz = new Hazards(this);
    this.time = 0; this.timers = []; this.shots = []; this.bombs = []; this.traps = []; this.tails = []; this.loot = {}; this.stats = {};
    this.cy = 0; this.cp = 0.2; this.cd = 6.6; this.sh = 0; this.hs = 0; this.slowT = 0; this.mode = 'title'; this.view = 'beast'; this.paused = false; this.locked = false; this.camPos = V(); this.look = V();
    this.input.onUnlock = () => { if ((this.mode === 'hunt' || (this.mode === 'hub' && !this.panel)) && !this.paused && !this.input.touch) this.pause(true); };
    this.input.onPause = () => { if (this.mode === 'hunt' || (this.mode === 'hub' && !this.panel)) this.pause(!this.paused); };
    this.input.onMap = () => { if (this.mode === 'hunt' && !this.over) this.ui.map(!this.mapOpen); };
    this.input.onHome = () => this.goHome();
    this.input.onZoom = s => { this.cd = clamp(this.cd + s * 0.5, 4.6, 9.5); };
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'hunt' && !this.paused) this.pause(true); });
    this.ui = new UI(this); this.resize();
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); } catch (e) { /* โหมดส่วนตัว: เล่นต่อได้แต่ไม่จำ */ } }
  resize() {
    const w = this.w = innerWidth, h = this.h = innerHeight; this.R.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.fov = w < h ? 68 : 55; this.shiftView();
    this.fx.scale.value = this.world.motes.u.uH.value = h * this.pr / (2 * Math.tan(this.cam.fov * PI / 360)); this.post.size(Math.floor(w * this.pr), Math.floor(h * this.pr));
  }
  // เลื่อนจุดกึ่งกลางภาพให้พ้นแผงเมนู
  shiftView() {
    const { w, h } = this, el = document.getElementById('hub');
    if ((this.mode === 'hub' || this.mode === 'title') && !el.hidden) { const r = el.getBoundingClientRect(); if (r.width > w * 0.8) this.cam.setViewOffset(w, h, 0, (h - r.top) / 2, w, h); else this.cam.setViewOffset(w, h, (w - r.left) / 2, 0, w, h); }
    else if (this.mode === 'title' && w > 900) this.cam.setViewOffset(w, h, -w * 0.17, h * 0.07, w, h);
    else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }

  // ── เกาะและการเดินทาง ──
  // เกาะใหม่ทุกครั้ง: สุ่ม seed แล้ววางอสูรครบทั้ง 4 ตัวในอาณาเขตของมัน
  newIsland(seed = newSeed()) { this.world.newIsland(seed); this.tracks.reset(); this.populate(false); this.mapCv = this.mapCv || document.createElement('canvas'); this.world.isl.drawMap(this.mapCv, this.low ? 256 : 360); this.fresh = true; }
  populate(legend) {
    this.monsters.forEach(m => m.dispose()); this.monster = null; this.legend = legend;
    this.monsters = this.world.isl.lands.map(t => new Monster(this, t.id, legend, t)); this.monster = this.monsters[this.S.quest];
  }
  // จอมืด → สร้างแผ่นดินปลายทางให้เสร็จ → ทำงาน → เปิดจอ
  async goto(pos, text, then) {
    const id = ++this.trip; this.loading = true; this.ui.loading(text, 0); await new Promise(r => setTimeout(r, 30));
    await this.world.load(pos, f => this.ui.loading(text, f)); if (id !== this.trip) return;
    this.loading = false; this.snap = true; this.foc = null; this.last = 0; then(); this.ui.loading(null);
  }
  // อสูรที่เกี่ยวข้องกับผู้เล่นตอนนี้: ตัวที่ใกล้ที่สุด โดยให้น้ำหนักตัวที่กำลังสู้
  pick() {
    let b = null, bd = 1e9; for (const m of this.monsters) { if (m.gone) continue; const d = m.dist(this.player) * (m === this.monster ? 0.7 : 1) * (m.aware && !m.dead ? 0.6 : 1); if (d < bd) { bd = d; b = m; } }
    if (b && b !== this.monster) { this.monster = b; this.locked = false; }
  }
  clearField() {
    this.timers = []; this.haz.clear(); this.fx.clear();
    for (const l of [this.shots, this.bombs, this.traps, this.tails]) { l.forEach(o => this.scene.remove(o.m)); l.length = 0; }
    this.trapOn = null;
  }
  makeHunter() { if (this.player) this.player.dispose(); this.player = new Player(this, this.S); this.player.lastHit = -99; }
  // ── หมู่บ้าน ──
  townPos() { const t = this.world.isl.town; return V(t.x, t.y, t.z); }
  // ยืนที่ลานเมือง หันหน้าเข้าหาบอร์ดภารกิจ
  arrive() {
    const t = this.world.isl.town, W = this.world; this.cine = false; this.clearField(); this.monster = this.monsters[this.S.quest]; for (const m of this.monsters) { m.aware = false; m.state = 'roam'; m.rig.group.visible = false; }
    this.makeHunter(); if (!this.ally) this.ally = new Ally(this); this.mount.on = false; this.mount.fade = 0; this.mount.rig.group.visible = false; this.tracks.mesh.visible = false;
    const P = this.player; P.pos.set(t.x + 2.4, 0, t.z + 12.5); P.yaw = this.cy = PI; this.cp = 0.16; this.foc = null; this.locked = false; this.ally.pos.set(t.x + 4.1, 0, t.z + 13); this.ally.yaw = PI; this.ally.go('follow'); this.snap = true; W.snap = true; this.applyTime(); this.part = partOfDay(W.tod); this.shiftView();
  }
  enterTown() { this.mode = 'hub'; this.paused = false; this.panel = null; this.input.clear(); this.input.active = true; this.audio.setMood('hub'); this.ui.town(); this.arrive(); this.resize(); this.input.capture(this.canvas); }
  toHub() {
    this.mode = 'hub'; this.paused = false; this.mapOpen = false; this.panel = null; this.locked = false; this.input.active = false; this.input.release(); if (!this.fresh) this.newIsland(); this.ui.close();
    return this.goto(this.townPos(), 'กำลังกลับหมู่บ้าน', () => { if (this.world.night > 0.6) this.world.tod = 7; this.enterTown(); });
  }
  // เปิด/ปิดหน้าร้าน: กล้องเข้าไปหาร้านนั้น ผู้เล่นหยุดเดิน
  visit(st) {
    if (this.mode !== 'hub') return; this.panel = st; this.input.clear(); this.input.active = !st; this.snap = false; this.foc = null; const P = this.player, t = this.world.isl.town;
    if (st) { this.input.release(); this.camPos.copy(this.cam.position); if (st.stand) { P.pos.set(t.x + st.stand[0], 0, t.z + st.stand[1]); P.yaw = st.stand[2]; } else P.yaw = Math.atan2(t.x + st.at[0] - P.pos.x, t.z + st.at[2] - P.pos.z); P.go('free'); this.ui.open(st.tab); } else { this.ui.town(); this.cam.fov = 0; this.resize(); this.input.capture(this.canvas); }
  }
  hunt() {
    const S = this.S, q = QUESTS[S.quest]; if (!this.fresh) this.newIsland(); this.fresh = false; this.panel = null; this.quest = q; this.hard = !!(S.hard && S.clear.kala);
    if (this.hard !== this.legend || this.monsters.some(m => m.dead)) this.populate(this.hard); const land = this.world.isl.lands[S.quest];
    this.loot = {}; this.stats = { dmg: 0, hits: 0, breaks: [] }; this.kills = []; this.carts = 0; this.left = TIME_LIMIT; this.won = false; this.over = false; this.mapOpen = false;
    this.input.capture(this.canvas); this.audio.setMood('explore'); this.ui.hunt(); this.persist();
    return this.goto(V(land.camp.x, 0, land.camp.z), 'กำลังล่องเรือไป' + this.world.isl.name, () => {
      this.cine = false; this.clearField(); for (const m of this.monsters) { const p = m.terr.spots[m.si = m.terr.start]; m.pos.set(p.x, 0, p.z); m.state = 'roam'; m.aware = m.seen = false; m.way = null; }
      this.monster = this.monsters[S.quest]; this.makeHunter(); this.spawn(land.camp); this.ally.healCd = 25;
      // เวลาเริ่มล่าสุ่ม ครั้งแรกเริ่มเช้าเสมอ; เลือกหยุดเวลาไว้กลางวันได้ในเมนูหยุดเกม
      const W = this.world; W.tod = Object.keys(S.clear).length ? pick([6.3, 8, 11.5, 15.5, 17, 19.5]) : 6.8; this.applyTime(); this.part = partOfDay(W.tod);
      this.mode = 'hunt'; this.paused = false; this.locked = false; this.input.active = true; this.input.clear(); this.shiftView(); this.resize(); this.world.snap = true;
    });
  }
  spawn(c) { const P = this.player, f = this.world.isl.lands.find(t => t.camp === c).trail.clues[0] || c; const a = Math.atan2(f.x - c.x, f.z - c.z), dx = Math.sin(a), dz = Math.cos(a);
    // ยืนตรงที่แนวกล้องด้านหลัง (ราว 8 unit) ไม่ผ่านเต็นท์ ธง หีบ กองไฟ หรือต้นไม้
    const block = [[5, 2.5, 3.4], [-4.5, 3, 1.7], [7.5, -2, 1.7], [-4.2, -1.2, 1.4], [-1.5, 1.5, 1.2]].map(([x, z, r]) => [c.x + x, c.z + z, r]); this.world.flora.near(c.x, c.z, 24, o => { if (o.r && !o.solid) block.push([o.x, o.z, o.r + 1.3]); });
    let best = null, bs = -1e9; for (const r of [3, 5, 7, 9, 11, 13]) for (const s of [0, 2, -2, 4, -4, 6, -6]) { const x = c.x + dx * r + dz * s, z = c.z + dz * r - dx * s; let m = 9; for (const [bx, bz, br] of block) { const k = clamp((x - bx) * dx + (z - bz) * dz, 0, 8.5); m = Math.min(m, Math.hypot(x - dx * k - bx, z - dz * k - bz) - br); } const v = Math.min(m, 0.4) * 20 - r - Math.abs(s) * 0.5; if (v > bs) { bs = v; best = [x, z, m]; } }
    this.spawnClear = best[2]; P.pos.set(best[0], 0, best[1]); P.yaw = this.cy = Math.atan2(f.x - P.pos.x, f.z - P.pos.z); this.cp = 0.2; this.foc = null; this.ally.pos.set(P.pos.x + 1.5, 0, P.pos.z); this.ally.go('follow'); this.mount.on = false; this.mount.fade = 0; this.mount.rig.group.visible = false; }
  applyTime() { const W = this.world; W.flow = this.S.noon ? 0 : 1; if (this.S.noon) W.tod = 10; }
  busy() { return this.monsters.some(m => m.aware && !m.dead && m.dist(this.player) < 70); }
  // เดินทางด่วนไปแคมป์ (จากแผนที่)
  travel(b) {
    if (this.busy()) return this.ui.hint('หนีอสูรให้พ้นก่อนจึงจะเดินทางได้'), this.audio.no(); if (this.player.state === 'faint') return;
    const c = this.world.isl.lands[b].camp; this.ui.map(false, true); this.player.go('free'); return this.goto(V(c.x, 0, c.z), 'กำลังไปแคมป์' + BIOMES[BIO[b]].name, () => { this.spawn(c); this.world.snap = true; this.input.capture(this.canvas); });
  }
  goHome() { if (this.mode !== 'hunt') return; if (this.won) { this.ui.map(false, true); this.finish(true); } }
  lost(m) { if (m === this.monster) { this.locked = false; this.audio.setMood('explore'); this.ui.note(`${m.D.name}เลิกสนใจแล้ว`); } }
  spotted(m) { if (this.mode !== 'hunt') return; this.monster = m; this.tracks.info[m.id].sure = true; if (!m.seen) { m.seen = true; this.ui.note(`พบ${m.D.name}แล้ว`, 'bad'); } this.locked = true; this.audio.setMood(m.rage > 0 ? 'rage' : 'battle'); }

  // ── ผลของการต่อสู้ ──
  gain(id, n = 1) { this.loot[id] = (this.loot[id] || 0) + n; this.S.mats[id] = (this.S.mats[id] || 0) + n; this.ui.got(id, n); }
  onBreak(id) {
    this.stats.breaks.push(id); const m = this.monster.id;
    this.gain(m + (id === 'head' ? '_fang' : id === 'tail' ? '_tail' : '_hide')); if (Math.random() < 0.3) this.gain(m + '_core');
  }
  dropTail(m, at) {
    const R = new Rig(), P = BEAST_LOOK[m.id].pal;
    R.loft([[0, 0, 1.3, 0.34, 0.34], [0.15, 0.05, 0.4, 0.28, 0.28], [-0.1, 0.05, -0.5, 0.2, 0.2], [0.1, 0.05, -1.3, 0.1, 0.1]], [], P.body, { seg: 9 });
    R.add(GEO.ball, '#a8202c', { p: [0, 0, 1.34], s: [0.3, 0.3, 0.1] });
    for (let i = 0; i < 5; i++) blade(R, null, [0.05, 0.1, -0.9 - i * 0.1], 1.1 - i * 0.1, 0.8, 1.2 - i * 0.2, (i - 2) * 0.5, P.mane || P.fin || P.wing, P.mane2 || P.fin2 || P.wing2);
    const o = R.static({ outline: 0.03 }); o.position.copy(at); o.rotation.y = rnd(TAU); this.scene.add(o); this.tails.push({ id: m.id, m: o, v: V(rnd(-3, 3), 6, rnd(-3, 3)), n: 1 });
  }
  rollMat(m, w) { return m + pickWeighted([{ w: w[0], k: '_hide' }, { w: w[1], k: '_fang' }, { w: w[2], k: '_tail' }, { w: w[3], k: '_core' }]).k; }
  monsterDown(m, caught) {
    const goal = m.id === this.quest.m; this.kills.push({ id: m.id, caught, goal, time: TIME_LIMIT - this.left }); m.aware = false; m.downAt = this.time; m.carves = caught ? 0 : 3; this.locked = false; this.haz.clear();
    this.audio.setMood(null); this.audio.jingle(true); if (!caught) { this.audio.roar(m.id, 0.8, 0.8); this.slow(1.3); this.shake(0.8); this.later(0.7, () => this.audio.boom(0.9)); this.fx.dust(m.pos, 20); } else { this.endTrap(); this.later(5, () => { m.gone = true; this.fx.dust(m.pos, 26, undefined, 0.9); }); }
    if (goal) { this.won = true; this.stats.time = TIME_LIMIT - this.left; }
    this.ui.banner(caught ? 'จับเป็นสำเร็จ' : 'ล่าสำเร็จ', m.D.name); this.later(7, () => { if (this.mode === 'hunt' && !this.busy()) this.audio.setMood('explore'); });
    this.later(3.4, () => this.ui.hint((caught ? '' : 'แล่ชิ้นส่วนจากซากได้ 3 ครั้ง ') + (goal ? (this.input.touch ? 'เสร็จแล้วกดปุ่มกลับหมู่บ้าน หรือล่าตัวอื่นบนเกาะต่อก็ได้' : 'เสร็จแล้วกด H กลับหมู่บ้าน หรือล่าตัวอื่นบนเกาะต่อก็ได้') : ''), 7));
    if (this.player.state === 'free') this.later(1.2, () => { if (this.player.state === 'free') { this.player.sheath(false); this.player.go('cheer'); } });
  }
  onFaint() {
    this.carts++; this.ui.carts(); this.locked = false;
    if (this.carts >= MAX_CARTS) { this.over = true; this.ui.banner('ภารกิจล้มเหลว', 'หมดสติครบ 3 ครั้ง'); this.audio.jingle(false); this.later(3, () => this.finish(false)); return; }
    this.ui.banner('หมดสติ', `เหลืออีก ${MAX_CARTS - this.carts} ครั้ง`); this.audio.setMood('explore');
    this.later(2.4, () => this.ui.fade(() => { if (this.mode !== 'hunt') return; const P = this.player; P.hp = P.red = P.maxHp; P.sta = 100; P.poison = 0; P.pose = {}; P.pv.set(0, 0, 0); P.inv = 3; P.go('free'); P.sheath(true); const c = this.world.isl.lands.map(t => t.camp).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; this.spawn(c); this.world.settle(P.pos); this.world.snap = true; this.haz.clear(); }));
  }
  finish(win) {
    if (this.mode !== 'hunt') return; this.mode = 'end'; this.input.active = false; this.input.release(); this.player.go('free');
    const S = this.S; let money = 0; this.record = false;
    for (const k of this.kills) {
      const i = BEAST_IDS.indexOf(k.id), n = (k.caught ? 6 : 3) + (this.hard ? 3 : 0); for (let q = 0; q < n; q++) this.gain(this.rollMat(k.id, [42, 30, 13, k.caught || this.hard ? 24 : 14]));
      money += QUESTS[i].money * (this.hard ? 2.2 : 1) * (k.goal ? 1 : 0.6); const book = this.hard ? S.legend : S.clear, r = book[k.id] || (book[k.id] = { n: 0, best: 1e9 }); r.n++; if (k.goal && k.time < r.best) { this.record = true; r.best = k.time; }
    }
    money = Math.round(money * (1 - Math.min(2, this.carts) * 0.2)); S.money += money; this.persist(); this.ui.result(win, money);
  }
  abandon() { this.pause(false, true); this.player.go('free'); this.mode = 'end'; this.persist(); this.toHub(); }
  pause(on, quiet) {
    if ((this.mode !== 'hunt' && this.mode !== 'hub') || this.over && this.mode === 'hunt' || this.panel) return; this.paused = on; this.input.clear(); this.input.active = !on;
    if (on) this.input.release(); else if (!quiet) this.input.capture(this.canvas); this.ui.pause(on);
    if (this.audio.ctx) this.audio.mus.gain.setTargetAtTime(on ? 0.12 : 0.34, this.audio.ctx.currentTime, 0.1);
  }

  // ── กระสุน ระเบิด กับดัก ──
  shoot(p, v, mv, o) { const m = buildArrow(o.tier); m.scale.setScalar(o.pierce ? 2 : 1.25); this.scene.add(m); this.shots.push({ m, p, v, mv, t: 1.6, o, hits: 0, cd: 0, d: 0 }); }
  placeBomb(p) {
    const R = new Rig(); R.add(GEO.cyl, '#8e1f2a', { p: [0, 0.42, 0], s: [0.36, 0.8, 0.36], to: '#c4342f' }); for (const y of [0.12, 0.42, 0.72]) R.add(GEO.cyl, GOLD, { p: [0, y, 0], s: [0.39, 0.07, 0.39] }); R.add(GEO.cyl, '#3a2418', { p: [0, 0.95, 0], s: [0.03, 0.3, 0.03] });
    const m = R.static({ outline: 0.02 }), y = this.world.height(p.x, p.z); m.position.set(p.x, y, p.z); this.scene.add(m); this.bombs.push({ m, t: 2.6 });
  }
  placeTrap(p) {
    const R = new Rig(); R.add(GEO.cyl, '#4a2a1c', { p: [0, 0.05, 0], s: [1.5, 0.1, 1.5] }); R.add(GEO.torus, GOLD, { p: [0, 0.12, 0], s: 1.45, r: [PI / 2, 0, 0] }); for (let i = 0; i < 10; i++) R.add(GEO.kranok, GOLD, { p: [Math.sin(i * 0.628) * 1.15, 0.08, Math.cos(i * 0.628) * 1.15], s: [0.4, 0.55, 0.5], r: [-0.4, i * 0.628, 0], ord: 'YXZ', to: '#ffe9a0' }); R.add(GEO.ball, '#5fd3e8', { p: [0, 0.14, 0], s: [0.4, 0.16, 0.4], glow: 0.9 });
    const m = R.static({ outline: 0.025 }), y = this.world.height(p.x, p.z); m.position.set(p.x, y, p.z); this.scene.add(m); this.traps.push({ m, t: 60, arm: 0.5 }); this.audio.level(0);
  }
  endTrap() { this.traps = this.traps.filter(t => { if (t.on) { this.scene.remove(t.m); this.fx.burst(t.m.position, 14, [GOLD, '#4a2a1c'], { sp: 5, up: 4, grav: 12, size: 0.2 }); } return !t.on; }); }
  things(dt) {
    const m = this.monster, P = this.player;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.t -= dt; s.cd -= dt; let gone = s.t <= 0; s.v.y -= (s.o.pierce ? 1 : 5) * dt;
      const n = 5, st = s.v.clone().multiplyScalar(dt / n);
      for (let k = 0; k < n && !gone; k++) {
        s.p.add(st); s.d += st.length();
        if (s.p.y < this.world.height(s.p.x, s.p.z)) { gone = true; this.fx.dust(s.p, 3, undefined, 0.3); break; }
        if (m && !m.dead && s.cd <= 0) { const q = m.probe(s.p, 0.22); if (q) { P.strike(q.part, s.p, s.mv * (s.d > 30 ? 0.7 : 1), s.o.pierce ? 1 : s.o.lv > 1 ? 1 : 0, { light: !s.o.pierce }); s.hits++; s.cd = 0.035; if (s.hits >= (s.o.pierce || 1)) gone = true; } }
        for (const b of this.bombs) if (b.m.position.distanceTo(s.p) < 1) b.t = 0;
      }
      const c = s.o.pierce ? '#ffd45a' : s.o.lv > 1 ? '#ff9a5a' : '#fff0c4'; for (let k = 0; k < (s.o.pierce ? 5 : 1); k++) this.fx.p(s.p.x + rnd(-0.1, 0.1), s.p.y + rnd(-0.1, 0.1), s.p.z + rnd(-0.1, 0.1), 0, 0, 0, c, s.o.pierce ? 0.9 : 0.22, 0.28, { kind: 1 });
      s.m.position.copy(s.p); s.m.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z);
      if (gone) { this.scene.remove(s.m); s.m.traverse(o => o.geometry && o.geometry.dispose()); this.shots.splice(i, 1); }
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i]; b.t -= dt; const p = b.m.position; this.fx.p(p.x, p.y + 1.15, p.z, rnd(-1, 1), rnd(1, 3), rnd(-1, 1), '#ffd45a', 0.2, 0.25, { kind: 2 }); b.m.scale.setScalar(1 + Math.sin(b.t * b.t * 9) * 0.04);
      if (b.t > 0) continue; this.scene.remove(b.m); this.bombs.splice(i, 1);
      this.fx.burst(V(p.x, p.y + 0.8, p.z), 40, ['#ff5a14', '#ffc23c', '#ffe9a0'], { sp: 11, up: 5, size: 1.2, ttl: 0.55, kind: 0, spread: 0.8 }); this.fx.burst(V(p.x, p.y + 0.8, p.z), 14, ['#5a4a44', '#3a3030'], { sp: 6, up: 5, size: 1.6, ttl: 1.2, kind: 3, grow: 1 }); this.fx.ring(p.x, p.y, p.z, 1, '#ffe9a0', 0.4, { grow: 16 }); this.audio.boom(1.2); this.shake(1, p.x, p.z); this.world.glows.flash(p, '#ff8a3a', 8, 34, 0.7);
      if (m && !m.dead) { const q = m.probe(V(p.x, p.y + 0.8, p.z), 3.6); if (q) { const d = m.hit(q.part, 240 + this.S.weapon[this.S.type] * 90, { big: 1 }); this.fx.num(q.at, d, 'big'); this.stats.dmg += d; } }
      if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 3.4) P.hurt(28, p, { kb: 10, big: 1 });
    }
    for (const t of this.traps) { t.t -= dt; t.arm -= dt; if (!t.on && t.arm < 0 && m && !m.dead && !m.fly && m.dist({ pos: t.m.position }) < 2.7 && m.tryTrap()) { t.on = true; this.audio.crack(); this.shake(0.5); this.fx.ring(t.m.position.x, t.m.position.y, t.m.position.z, 0.5, GOLD, 0.5, { grow: 8 }); if (!m.dead) this.ui.note('ติดกับดัก!', 'good'); if (m.state === 'caught') this.endTrap(); } if (t.on && Math.random() < 0.5) this.fx.p(t.m.position.x + rnd(-1.4, 1.4), t.m.position.y + 0.3, t.m.position.z + rnd(-1.4, 1.4), 0, rnd(2, 5), 0, '#8fe8ff', 0.3, 0.3, { kind: 2 }); }
    for (const t of this.tails) { const p = t.m.position, y = this.world.height(p.x, p.z) + 0.3; if (t.v.y || p.y > y) { t.v.y -= 18 * dt; p.addScaledVector(t.v, dt); t.m.rotation.x += dt * 6; if (p.y < y) { p.y = y; t.v.set(0, 0, 0); t.m.rotation.x = 0; this.fx.dust(p, 8); } } }
  }
  // สิ่งที่กดเก็บได้ใกล้ตัว
  nearest() {
    const P = this.player.pos, m = this.monster; if (this.mode === 'hub') { const s = this.world.town.near(P); return s && { label: s.act || 'ออกล่า' + BEASTS[QUESTS[this.S.quest].m].name, now: true, pos: P, fn: () => { this.audio.ui(4); if (s.tab) this.visit(s); else this.ui.leave(); } }; }
    if (m && m.state === 'dead' && m.carves > 0) { let d = 1e9; for (const p of m.parts) for (const a of p.at) { const w = m.bone(a[0], a[2]); d = Math.min(d, Math.hypot(w.x - P.x, w.z - P.z)); } if (d < 2.3) return { label: 'แล่ชิ้นส่วน', time: 1.25, pos: m.pos, fn: () => { m.carves--; this.gain(this.rollMat(m.id, [48, 30, 12, 11])); this.audio.gather(); this.fx.burst(V(P.x, P.y + 0.6, P.z), 8, ['#c4242f', '#8e1f2a'], { sp: 3, up: 2, grav: 9, size: 0.12 }); if (!m.carves) this.ui.hint('แล่ครบแล้ว'); } }; }
    for (const t of this.tails) if (t.n > 0 && Math.hypot(t.m.position.x - P.x, t.m.position.z - P.z) < 2.2) return { label: 'แล่หางที่ขาด', time: 1.25, pos: t.m.position, fn: () => { t.n--; this.gain(this.rollMat(t.id, [5, 0, 70, 25])); this.audio.gather(); this.scene.remove(t.m); } };
    const c = this.tracks.clueNear(P); if (c) return { label: this.tracks.info[c.t.id].n ? 'ตรวจรอยเท้า' + BEASTS[c.t.id].name : 'ตรวจรอยเท้าปริศนา', time: 0.7, pos: c.c, fn: () => this.tracks.examine(c) };
    let got = null; this.world.nodes(P.x, P.z, (type, n, use) => {
      const done = () => { use(); this.audio.gather(); this.fx.burst(V(n.x, n.y + 0.5, n.z), 12, type === 'ore' ? ['#5fd3e8', '#e8fcff'] : ['#c8f27a', '#ffd45a'], { sp: 3, up: 3, size: 0.2, grav: 8 }); };
      if (type === 'herb') got = { label: 'เก็บว่านยา', time: 0.8, pos: n, fn: () => { done(); this.player.items.potion += 2; this.ui.hint('ได้ยาเพิ่ม 2 ขวด'); } };
      else if (type === 'ore') got = { label: 'ขุดแร่', time: 1.0, pos: n, fn: () => { done(); this.gain('ore', 1 + (Math.random() * 2 | 0) + (this.hard ? 1 : 0)); } };
      else got = { label: 'เปิดหีบเสบียง', time: 0.8, pos: n, fn: () => { done(); this.player.items.potion += 2; this.player.items.bomb++; this.player.items.trap++; this.ui.hint('ได้ยา 2 ระเบิด 1 กับดัก 1'); } };
    });
    if (got) return got;
    return null;
  }

  // ── เวลาและแรงสั่น ──
  later(t, fn) { this.timers.push({ t, fn }); }
  shake(v, x, z) { if (CALM) return; if (x !== undefined && this.player) v *= clamp(1.25 - Math.hypot(x - this.player.pos.x, z - this.player.pos.z) / 32, 0.1, 1); this.sh = Math.min(1.4, Math.max(this.sh, v)); }
  stop(t) { this.hs = Math.max(this.hs, t); }
  slow(t) { this.slowT = Math.max(this.slowT, t); }
  flash(hex, a) { this.ui.flash(hex, a); }

  step(dt, I) {
    this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if ((this.timers[i].t -= dt) <= 0) this.timers.splice(i, 1)[0].fn();
    if (!this.monster) return; const P = this.player;
    if (this.mode === 'hub' || this.mode === 'title') { P.update(dt, this.mode === 'hub' && !this.panel ? townInput(I) : NO_INPUT); this.ally.update(dt); ENV.uPush.value[0].set(P.pos.x, 0, P.pos.z, 1.1); const part = partOfDay(this.world.tod); this.part = part; return; }
    if (this.mode === 'hunt') this.pick();
    for (const m of this.monsters) if (!m.gone && (!this.cine || m === this.monster)) m.update(dt); P.update(dt, I); if (P.state !== 'ride') this.mount.update(dt); if (this.ally) this.ally.update(dt); this.haz.update(dt); this.things(dt); this.tracks.update(dt, P.pos);
    { const m = this.monster, u = ENV.uPush.value; u[0].set(P.pos.x, 0, P.pos.z, P.state === 'ride' ? 1.9 : 1.1); u[1].set(m.pos.x, 0, m.pos.z, m.fly ? 0.01 : 3.4 * m.D.scale); } // หญ้าลู่ตามตัว
    if (this.mode !== 'hunt') return;
    const part = partOfDay(this.world.tod); if (part !== this.part) { this.part = part; this.ui.note({ 'กลางคืน': 'ตกกลางคืนแล้ว', 'รุ่งเช้า': 'รุ่งเช้าแล้ว', 'กลางวัน': 'สว่างแล้ว', 'พลบค่ำ': 'ใกล้ค่ำแล้ว' }[part]); }
    for (const m of this.monsters) if (m.state === 'dead' && !m.gone && this.time - m.downAt > 40 && m.dist(P) > 70) { m.gone = true; m.rig.group.visible = false; }
    if (!this.over && (this.left -= dt) <= 0) { this.over = true; if (this.won) this.finish(true); else { this.ui.banner('หมดเวลา', 'อสูรหนีเข้าป่าลึกไปแล้ว'); this.audio.jingle(false); this.later(3, () => this.finish(false)); } }
  }
  ambient(dt) {
    const c = this.look;
    if (this.world.fire && c.distanceTo(this.world.fire) < 40) for (let i = 0; i < 3; i++) this.fx.p(this.world.fire.x + rnd(-0.25, 0.25), this.world.fire.y, this.world.fire.z + rnd(-0.25, 0.25), 0, rnd(1, 2.4), 0, pick(['#ff7a26', '#ffc23c']), rnd(0.4, 0.8), 0.7, { kind: 1 });
  }
  camera(dt) {
    const c = this.cam, P = this.player, m = this.monster, I = this.input;
    if (this.mode === 'title' || this.panel) { // หน้าแรก: มองเมืองจากมุมสูง; หน้าร้าน: กล้องจ่อร้านหรือตัวพราน
      const T = this.world.isl.town, st = this.panel, t = this.time * 0.1, k = this.snap ? 1 : 1 - Math.exp(-4.5 * dt); this.snap = false; let from, at;
      if (!st) { const a = 0.42 + Math.sin(t) * 0.36; from = V(T.x + Math.sin(a) * 31, T.y + 10.5, T.z + Math.cos(a) * 31); at = V(T.x, T.y + 3.4, T.z - 6); }
      else if (st.hero) { const a = P.yaw + 0.35 + Math.sin(t * 1.4) * 0.3, n = this.w < this.h ? 1.25 : 1; from = V(P.pos.x + Math.sin(a) * 4.4 * n, P.pos.y + 1.5, P.pos.z + Math.cos(a) * 4.4 * n); at = V(P.pos.x, P.pos.y + 1.08, P.pos.z); }
      else { from = V(T.x + st.cam[0], T.y + st.cam[1], T.z + st.cam[2]); at = V(T.x + st.at[0], T.y + st.at[1], T.z + st.at[2]); if (this.w < this.h) from.sub(at).multiplyScalar(1.35).add(at); from.x += Math.sin(t * 2) * 0.12; }
      const f = this.w < this.h ? 68 : 55; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } this.look.lerp(at, k); this.camPos.lerp(from, k); c.position.copy(this.camPos); c.position.y = Math.max(c.position.y, this.world.height(c.position.x, c.position.z) + 0.6); c.lookAt(this.look); return;
    }
    if (m && m.dead) this.locked = false;
    if (this.locked) {
      const L = m.bone(m.D.lock), a = Math.atan2(L.x - P.pos.x, L.z - P.pos.z), d = Math.hypot(L.x - P.pos.x, L.z - P.pos.z);
      this.cy += angDiff(this.cy, a) * (1 - Math.exp(-(d < 3 ? 2 : 6.5) * dt)); this.cp = damp(this.cp, clamp(0.2 - Math.atan2(L.y - P.pos.y - 1.5, d + 6) * 0.9, -0.16, 0.36), 4, dt); this.cy += I.cam.x * -0.35;
    } else { this.cy -= I.cam.x; this.cp = clamp(this.cp + I.cam.y, -0.35, 1.1); }
    I.cam.x = I.cam.y = 0;
    const ride = P.state === 'ride', kick = ride ? this.mount.sp / RIDE.dash : 0; this.fk = damp(this.fk || 0, kick, 3, dt); const fov = (this.w < this.h ? 68 : 55) + this.fk * 13; if (Math.abs(fov - c.fov) > 0.05) { c.fov = fov; c.updateProjectionMatrix(); }
    const bow = P.state === 'draw' && !this.locked, dist = (bow ? 3.4 : this.cd + (ride ? 2.4 : 0)) * (this.w < this.h ? 1.18 : 1) + (this.locked && !m.dead ? 1.5 + (m.fly ? 1 : 0) : 0), side = bow ? 0.75 : 0.35;
    this.cdv = damp(this.cdv || dist, dist, 7, dt); this.sdv = damp(this.sdv || 0, side, 7, dt);
    const fx = Math.sin(this.cy), fz = Math.cos(this.cy), cp = Math.cos(this.cp), f = V(P.pos.x - fz * this.sdv, P.pos.y + (ride ? 2.5 : 1.55), P.pos.z + fx * this.sdv);
    this.foc = this.foc && this.foc.distanceTo(f) < 12 ? this.foc.lerp(f, 1 - Math.exp(-(ride ? 34 : 16) * dt)) : f;
    // หดกล้องเข้ามาเมื่อมีตัวอสูรขวางอยู่ด้านหลังพราน
    const D = V(-fx * cp, Math.sin(this.cp), -fz * cp); let far = this.cdv;
    if (m && m.state !== 'roam' && !m.gone && m.dist(P) < 30) for (const q of m.parts) if (q.id === 'body' || q.id === 'head') for (const [bn, r, off] of q.at) { const o = m.bone(bn, off).sub(this.foc), R = r * m.D.scale + 0.35, b = o.dot(D), k = o.lengthSq() - b * b; if (o.lengthSq() > R * R && b > 0 && k < R * R) far = Math.min(far, Math.max(1.6, b - Math.sqrt(R * R - k))); }
    // ก้อนผาและบ้านที่ขวางหลัง: หดกล้องเข้ามา
    { const F = this.foc, h = Math.hypot(D.x, D.z) || 1, ux = D.x / h, uz = D.z / h; this.world.flora.near(F.x, F.z, this.cdv + 6, o => { if (!o.big) return; const R = o.r + 0.4, ox = o.x - F.x, oz = o.z - F.z, b = ox * ux + oz * uz, k = ox * ox + oz * oz - b * b; if (b <= 0 || k >= R * R || ox * ox + oz * oz < R * R) return; const t = (b - Math.sqrt(R * R - k)) / h; if (t < this.cdv && F.y + D.y * t < this.world.height(o.x, o.z) + o.rh) far = Math.min(far, Math.max(1.6, t - 0.15)); }); }
    for (let i = 1; i <= 8; i++) { const s = this.cdv * i / 8; if (this.world.isl.karstNear(this.foc.x + D.x * s, this.foc.z + D.z * s, 0.5)) { far = Math.min(far, Math.max(1.6, this.cdv * (i - 1) / 8)); break; } }
    if (far < this.cdv) this.cdv = far;
    const T = V(this.foc.x - fx * cp * this.cdv, this.foc.y + Math.sin(this.cp) * this.cdv, this.foc.z - fz * cp * this.cdv);
    T.y = Math.max(T.y, this.world.height(T.x, T.z) + 0.5, 0.35); c.position.copy(T); this.look.copy(this.foc);
    this.lift = damp(this.lift || 0, this.locked ? 0.75 : 0.1, 5, dt); c.lookAt(this.foc.x + fx * 2, this.foc.y + this.lift - Math.sin(this.cp) * 2, this.foc.z + fz * 2);
    if (this.sh > 0.005) { const s = this.sh * this.sh * 0.32, t = performance.now() * 0.05; c.position.x += Math.sin(t * 1.7) * s; c.position.y += Math.sin(t * 2.3 + 1) * s; c.rotation.z += Math.sin(t * 1.9) * s * 0.06; this.sh = damp(this.sh, 0, 6, dt); }
  }
  frame(now) {
    const raw = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; if (raw > 0) this.quality(raw);
    if (this.loading || !this.monster) return;
    if (!this.paused) {
      let dt = raw; if (this.hs > 0) { this.hs -= raw; dt *= 0.05; } else if (this.slowT > 0) { this.slowT -= raw; dt *= 0.32; }
      const I = this.input; let act = NO_INPUT;
      const live = this.mode === 'hunt' || (this.mode === 'hub' && !this.panel); if (live) { I.frame(raw, this.cy); act = I; } if (this.mode === 'hunt') { if (I.take('lock') && this.monster && !this.monster.dead) { this.locked = !this.locked; this.ui.hint(this.locked ? 'ล็อกเป้า' : 'ปลดล็อกเป้า'); } }
      const n = Math.max(1, Math.ceil(dt / 0.022)); for (let i = 0; i < n; i++) this.step(dt / n, act);
      this.camera(raw); this.ambient(dt); this.world.flora.eye = live ? this.player.pos : null; this.world.update(dt, this.player && this.mode !== 'title' ? this.player.pos : this.look, this.cam);
      this.cam.updateMatrixWorld(); this.fx.update(dt, this.cam, this.w, this.h); if (this.mode === 'hunt') this.ui.tick(); else if (this.mode === 'hub') this.ui.townTick();
    }
    this.post.render(this.scene, this.cam);
  }
  // ── คุณภาพภาพ: 2 สูง 1 กลาง 0 ต่ำ; แบบอัตโนมัติเริ่มตามชนิดเครื่องแล้วลดเองเมื่อเฟรมตก ──
  applyGfx() {
    const G = this.S.gfx, auto = !['high', 'mid', 'low'].includes(G), W = this.world, base = auto ? (this.low ? 0 : 2) : { high: 2, mid: 1, low: 0 }[G]; this.qa = { t: 0, n: 0, lv: 0 }; this.auto = auto;
    this.pr = Math.min(devicePixelRatio || 1, [this.low ? 1.35 : 1.25, 1.5, 2][base]); this.R.setPixelRatio(this.pr); this.gfx(base); if (this.ui) this.resize();
  }
  gfx(l) { const W = this.world; this.post.set(l); W.sun.castShadow = true; W.sun2.castShadow = l > 1 && !this.low; W.sun.shadow.needsUpdate = true; }
  quality(dt) {
    const q = this.qa; q.t += dt; q.n++; if (q.t < 2.5) return; const ms = q.t / q.n * 1000; q.t = q.n = 0; if (!this.auto || ms < 27 || q.lv > 5 || document.hidden) return; q.lv++;
    if (this.post.level > 0) this.gfx(this.post.level - 1);
    else if (this.pr > 1) { this.pr = 1; } else if (!q.near) { q.near = 1; this.world.flora.R *= 0.7; this.world.flora.key = null; this.world.terrain.k *= 0.85; } else if (this.pr > 0.75) this.pr = 0.75; else this.world.sun.castShadow = false;
    this.R.setPixelRatio(this.pr); this.resize();
  }
}

let game;
async function boot(data) {
  const save = loadSave(); const fail = e => { document.getElementById('load').textContent = 'เครื่องนี้เปิดภาพ 3 มิติ (WebGL) ไม่ได้ ลองเบราว์เซอร์อื่นหรือเปิดการเร่งความเร็วกราฟิก'; throw e; };
  try { game = new Game(save); } catch (e) { fail(e); }
  const pct = document.getElementById('pct'); document.getElementById('load').firstChild.textContent = 'กำลังสร้างเกาะ ';
  game.newIsland(); await game.world.load(game.townPos(), f => { pct.textContent = Math.round(f * 100) + '%'; });
  game.ui.thumbs(); game.world.town.posters(game.ui.thumb); game.world.tod = 7.6; game.arrive(); game.ui.title();
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ hub: game.mode !== 'title' }));
  const loop = t => { requestAnimationFrame(loop); game.frame(t); }; requestAnimationFrame(loop);
  if (data && data.hub) game.enterTown();
}
