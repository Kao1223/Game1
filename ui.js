'use strict';
// ───────── หน้าจอทั้งหมดที่เป็น HTML: หมู่บ้าน HUD และกล่องข้อความ ─────────
const $ = id => document.getElementById(id);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICON = {
  potion: '<path d="M12 3h8v5l5 9a7 7 0 0 1-6 11h-6a7 7 0 0 1-6-11l5-9z" fill="currentColor"/><path d="M9.5 18h13l1 3a4.500 4.500 0 0 1-4 5h-7a4.500 4.500 0 0 1-4-5z" fill="#3fae7f"/><path d="M11 2h10v4H11z" fill="#8a4f28"/>',
  whet: '<path d="M4 20 22 8l6 5-18 13z" fill="currentColor"/><path d="M4 20l6 6v3l-6-5z" fill="#9a8a78"/><path d="M8 7l3 3M14 3l1 4M4 13h4" stroke="#ffe39a" stroke-width="2.200"/>',
  bomb: '<rect x="7" y="10" width="18" height="18" rx="4" fill="#d8322b"/><path d="M7 15h18M7 22h18" stroke="#ecb840" stroke-width="2.500"/><path d="M16 10c0-5 3-6 7-6" stroke="currentColor" stroke-width="2.500" fill="none"/><circle cx="24" cy="4" r="3" fill="#ffd45a"/>',
  trap: '<ellipse cx="16" cy="22" rx="13" ry="6" fill="#ecb840"/><ellipse cx="16" cy="22" rx="8" ry="3.500" fill="#3d0a12"/><path d="M6 21 8 9l4 11M13 19l3-13 3 13M20 20l4-11 2 12" fill="currentColor"/>',
  hide: '<path d="M16 3C8 6 5 12 6 20c3 0 5 2 10 9 5-7 7-9 10-9 1-8-2-14-10-17z" fill="currentColor"/><path d="M16 8v15M11 12l5 4 5-4M10 17l6 4 6-4" stroke="#24060b" stroke-opacity=".45" stroke-width="1.800" fill="none"/>',
  fang: '<path d="M6 5c10-3 19 4 20 23C20 19 13 17 6 15z" fill="currentColor"/><path d="M6 5v10" stroke="#ecb840" stroke-width="4"/>',
  tail: '<path d="M7 29c-3-12 2-16 8-18 5-2 6-5 7-10 6 9 5 16-1 20-4 3-9 2-14 8z" fill="currentColor"/>',
  core: '<circle cx="16" cy="16" r="11" fill="currentColor"/><circle cx="16" cy="16" r="6" fill="#fff" fill-opacity=".55"/><circle cx="12" cy="11" r="2.600" fill="#fff"/>',
  ore: '<path d="m4 24 5-14 5 5 4-12 5 10 5 11z" fill="currentColor"/><path d="m18 3-1 21M9 10l2 14" stroke="#fff" stroke-opacity=".6" stroke-width="1.600"/>',
  coin: '<circle cx="16" cy="16" r="12" fill="#ecb840"/><circle cx="16" cy="16" r="8.500" fill="none" stroke="#8a5a14" stroke-width="2"/><path d="M12 19c0-6 8-6 8 0" stroke="#8a5a14" stroke-width="2.500" fill="none"/>',
  ngao: '<path d="M3 29 19 13" stroke="#c98a4a" stroke-width="3"/><path d="M17 11 21 15C28 13 30 8 29 2c-4 3-9 2-12 9z" fill="currentColor"/>',
  daab: '<path d="M5 28 9 24C5 16 7 8 5 3c7 5 10 12 8 19M27 28l-4-4C27 16 25 8 27 3c-7 5-10 12-8 19" fill="currentColor"/><path d="m3 29 5-5M29 29l-5-5" stroke="#c98a4a" stroke-width="3.500"/>',
  bow: '<path d="M8 3c16 3 16 23 0 26" fill="none" stroke="currentColor" stroke-width="3.500"/><path d="M8 3v26" stroke="currentColor" stroke-width="1.200"/><path d="M3 16h24m0 0-5-4m5 4-5 4" stroke="#ecb840" stroke-width="2.500" fill="none"/>',
  armor: '<path d="M10 4 3 9l3 8 3-2v13h14V15l3 2 3-8-7-5c-2 4-10 4-12 0z" fill="currentColor"/>',
  roll: '<path d="M26 16a10 10 0 1 1-4-8" fill="none" stroke="currentColor" stroke-width="3.500"/><path d="m20 2 5 7-8 1z" fill="currentColor"/>',
  lock: '<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 2v8M16 22v8M2 16h8M22 16h8" stroke="currentColor" stroke-width="3"/>',
  flame: '<path d="M12 30C3 24 6 15 13 11c5-3 6-6 7-10 7 9 6 15 1 19-4 3-1 6 1 10z" fill="currentColor"/>',
  heavy: '<path d="m16 2 3 9 9-3-5 8 7 6-9 1-1 8-5-6-7 5 1-9-8-3 8-5-2-8 7 4z" fill="currentColor"/>',
  hand: '<path d="M8 16V8a2 2 0 0 1 4 0v6-9a2 2 0 0 1 4 0v9-8a2 2 0 0 1 4 0v9-5a2 2 0 0 1 4 0v9c0 7-3 10-9 10-5 0-7-3-11-10 0-3 3-3 4 0z" fill="currentColor"/>',
  pause: '<path d="M9 6h5v20H9zM18 6h5v20h-5z" fill="currentColor"/>',
  life: '<path d="M16 3C10 9 7 14 9 20c1 5 4 8 7 9 3-1 6-4 7-9 2-6-1-11-7-17z" fill="currentColor"/>',
  map: '<path d="M3 7l8-3 10 3 8-3v21l-8 3-10-3-8 3z" fill="currentColor"/><path d="M11 4v21M21 7v21" stroke="#3d0a12" stroke-width="1.800"/><path d="M5 20c4-6 7 2 11-4s6-2 10-6" stroke="#d8322b" stroke-width="2.200" fill="none" stroke-dasharray="3 2"/>',
  horse: '<path d="M7 29c0-9 1-13 6-16l-1-5 4 2c6 0 9 4 12 11l-3 3-6-3c-1 3 1 5 2 8z" fill="currentColor"/><path d="M12 8C7 9 4 15 4 23" stroke="#e0523c" stroke-width="3" fill="none"/><circle cx="19" cy="14.500" r="1.500" fill="#3d0a12"/>',
  home: '<path d="M16 3 2 15l3 2v12h8v-8h6v8h8V17l3-2z" fill="currentColor"/>',
  paw: '<ellipse cx="16" cy="21" rx="8" ry="6.500" fill="currentColor"/><ellipse cx="6.500" cy="14" rx="3" ry="4" fill="currentColor"/><ellipse cx="13" cy="8.500" rx="3" ry="4" fill="currentColor"/><ellipse cx="20" cy="8.500" rx="3" ry="4" fill="currentColor"/><ellipse cx="26" cy="14" rx="3" ry="4" fill="currentColor"/>',
  sun: '<circle cx="16" cy="16" r="7" fill="currentColor"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.500 3.500M22.500 22.500 26 26M26 6l-3.500 3.500M9.500 22.500 6 26" stroke="currentColor" stroke-width="3"/>',
  moon: '<path d="M21 4a13 13 0 1 0 7 17A11 11 0 0 1 21 4z" fill="currentColor"/>',
  close: '<path d="M7 7l18 18M25 7 7 25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  key: '<path d="M8 14V10a8 8 0 0 1 16 0v4h3v15H5V14zm4 0h8v-4a4 4 0 0 0-8 0z" fill="currentColor"/>',
};
const ic = (n, s = 24, c = '') => `<svg viewBox="0 0 32 32" width="${s}" height="${s}" aria-hidden="true"${c ? ` style="color:${c}"` : ''}>${ICON[n]}</svg>`;
const mat = (id, s = 22) => ic(MATS[id][1], s, MATS[id][2]);
const far = d => (d >= 1000 ? (d / 1000).toFixed(1) + ' กม.' : Math.round(d / 10) * 10 + ' ม.');
const mmss = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };

class UI {
  constructor(g) {
    this.g = g; this.tab = 'quest'; this.cat = g.S.type; this.thumb = {};
    $('go').onclick = () => { g.audio.start(); g.audio.ui(4); $('title').hidden = true; g.enterTown(); };
    $('howto').onclick = () => { g.audio.start(); this.sheet(`<h2>วิธีเล่น</h2>${this.guide()}<div class="row"><button class="gold" id="ok">เข้าใจแล้ว</button></div>`); $('ok').onclick = () => this.close(); };
    $('pauseBtn').innerHTML = ic('pause', 22);
    $('items').innerHTML = [['potion', '1', 'ยา'], ['whet', '2', 'หินลับ'], ['bomb', '3', 'ระเบิด'], ['trap', '4', 'กับดัก']].map(([a, k, n]) => `<button data-act="${a}" aria-label="${n}"><kbd>${k}</kbd>${ic(a, 30)}<span></span></button>`).join('');
    $('pads').innerHTML = [['light', 84, 0, 16, 'sword', 'โจมตี'], ['heavy', 60, 92, 0, 'heavy', 'หนัก'], ['roll', 62, 90, 68, 'roll', 'หลบ'], ['special', 54, 14, 110, 'flame', 'วิชา'], ['lock', 44, 156, 82, 'lock', 'ล็อก']].map(([a, s, r, b, i, n]) => `<button data-act="${a}" aria-label="${n}" style="--s:${s};--r:${r};--b:${b}">${i === 'sword' ? `<span id="atkIc">${ic('ngao', 40)}</span>` : ic(i, s * 0.5)}</button>`).join('');
    $('tools').innerHTML = [['ride', 'X', 'horse', 'เรียกม้านิลมังกร'], ['map', 'M', 'map', 'แผนที่'], ['home', 'H', 'home', 'กลับหมู่บ้าน']].map(([a, k, i, n]) => `<button data-act="${a}" aria-label="${n}" title="${n}"><kbd>${k}</kbd>${ic(i, 28)}</button>`).join('');
    document.body.classList.toggle('touch', g.input.touch); g.input.bindTouch();
    addEventListener('keydown', e => { if (g.mapOpen && (e.code === 'KeyM' || e.code === 'Escape') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.map(false); } }, true);
    $('map').onclick = e => { const b = e.target.closest('[data-m]'); if (performance.now() - this.mapAt < 400) return; // นิ้วเดิมที่เพิ่งกดเปิด
      if (e.target === $('map')) return this.map(false); if (!b) return; const v = b.dataset.m; if (v === 'x') this.map(false); else if (v === 'home') g.goHome(); else if (v === 'near' || v === 'all') { this.near = v === 'near'; g.audio.ui(3); this.drawMap(); } else g.travel(+v); };
    $('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t === 'x') { g.audio.ui(1); g.visit(null); } else this.open(b.dataset.t); };
    addEventListener('keydown', e => { if (g.panel && (e.code === 'Escape' || e.code === 'KeyE') && !e.repeat && $('modal').hidden) { e.preventDefault(); e.stopImmediatePropagation(); g.visit(null); } }, true);
    $('tags').innerHTML = STATIONS.map(s => `<span>${s.name}</span>`).join('');
    $('page').onclick = e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) this.act(b.dataset.do, b.dataset.v); };
    $('depart').onclick = e => { if (e.target.closest('#start')) { g.audio.start(); this.leave(); } };
    addEventListener('keydown', e => { if (e.code === 'Enter' && g.mode === 'title' && g.world && $('modal').hidden && document.activeElement === document.body) $('go').click(); });
    this.E = { hp: document.querySelector('.bar.hp'), hpF: document.querySelector('.hp .fill'), hpR: document.querySelector('.hp .red'), st: document.querySelector('.sta .fill'), sp: document.querySelector('.bar.spi'), spF: document.querySelector('.spi .fill'), foe: $('foe'), foeB: document.querySelector('#foe b'), foeS: document.querySelector('#foe em'), foeF: document.querySelector('.foe .fill'), time: document.querySelector('#clock time') };
  }
  title() { $('load').hidden = true; $('titleBtns').hidden = false; }
  // ── หมู่บ้าน ──
  town() {
    const g = this.g; $('title').hidden = true; $('hub').hidden = true; $('banner').hidden = true; $('hud').hidden = false; document.body.classList.add('intown'); $('prompt').hidden = true; $('notes').innerHTML = ''; $('loot').innerHTML = ''; $('foe').hidden = true; this.last = {}; this.close();
    if (!this.greet) { this.greet = true; this.hint(g.input.touch ? 'เดินไปหาป้ายชื่อเพื่อคุย รับภารกิจที่บอร์ด แล้วออกล่าได้เลย' : 'เดินไปหาป้ายชื่อแล้วกด E คุย รับภารกิจที่บอร์ด แล้วออกล่าได้เลย', 9); } else if (this.tip) this.hint(this.tip, 7); this.tip = null;
  }
  // ป้ายชื่อร้านลอยเหนือหัว ปุ่มพูดคุย เวลา และเงิน
  townTick() {
    const g = this.g, T = g.world.isl.town, P = g.player.pos, el = $('tags').children, v = this._v || (this._v = V()), show = !g.panel; $('tags').hidden = !show;
    if (show) STATIONS.forEach((s, i) => { v.set(T.x + s.x + (s.x > 5 ? 3 : s.x < -5 ? -4 : 0), T.y + s.y, T.z + s.z + (s.id === 'gate' ? 4 : s.id === 'board' ? -2.4 : 0)); const d = Math.hypot(v.x - P.x, v.z - P.z); v.project(g.cam); const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 0.98 && d < 46; el[i].style.display = on ? '' : 'none'; if (on) { el[i].style.transform = `translate(-50%,-100%) translate(${((v.x * 0.5 + 0.5) * g.w).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * g.h).toFixed(1)}px)`; el[i].style.opacity = clamp(1.25 - d / 46, 0.35, 1).toFixed(2); } });
    const n = show && g.player.state === 'free' ? g.nearest() : null; this.set('pr', n ? n.label : '', q => { $('prompt').hidden = !q; if (q) $('prompt').innerHTML = `<kbd>E</kbd>${ic('hand', 22)}${q}`; });
    this.set('tod', clockText(g.world.tod) + '|' + g.S.money, () => { $('tod').innerHTML = `${ic(g.world.night > 0.5 ? 'moon' : 'sun', 17, g.world.night > 0.5 ? '#bcd0ff' : '#ffd45a')}${clockText(g.world.tod)}<i></i>${ic('coin', 17)}${g.S.money.toLocaleString('th-TH')}`; });
  }
  thumbs() { // ภาพใบหน้าอสูรจากโมเดลจริง
    if (this.thumb.gaja) return; const R = this.g.R, N = 208, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100), px = new Uint8Array(N * N * 4);
    rt.texture.encoding = THREE.sRGBEncoding; const sun = new THREE.DirectionalLight('#fff1d0', 0.95); sun.position.set(3, 8, 9); sc.add(sun, new THREE.HemisphereLight('#ffffff', '#8a6a5a', 0.6));
    const bg = { gaja: '#3f8f6a', hera: '#d8b46a', hatsa: '#d8607a', kala: '#7a1420' }, at = { gaja: [0, 3.6, 3.0, 9.2], hera: [0, 3.55, 4.1, 8.4], hatsa: [0, 5.6, 2.3, 8], kala: [0, 4, 2.9, 9] };
    for (const id of BEAST_IDS) {
      const b = buildBeast(id), [x, y, z, d] = at[id]; poseBeast(b, {}, { t: 0 }); sc.add(b.group); sc.background = C(bg[id]); cam.position.set(x + d * 0.62, y + 0.6, z + d * 0.75); cam.lookAt(x, y, z);
      R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null); sc.remove(b.group); b.dispose();
      const c = document.createElement('canvas'); c.width = c.height = N; const k = c.getContext('2d'), im = k.createImageData(N, N); for (let r = 0; r < N; r++) im.data.set(px.subarray((N - 1 - r) * N * 4, (N - r) * N * 4), r * N * 4); k.putImageData(im, 0, 0); this.thumb[id] = c.toDataURL();
    }
    rt.dispose();
  }
  open(t) {
    const g = this.g, was = this.tab; this.tab = t; $('hub').hidden = false; $('hud').hidden = true; $('tags').hidden = true;
    $('tabs').innerHTML = [['quest', 'ภารกิจ'], ['forge', 'โรงตีเหล็ก'], ['meal', 'ครัว'], ['bag', 'คลังของ']].map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === t}">${n}</button>`).join('') + `<button data-t="x" aria-label="กลับสู่หมู่บ้าน">${ic('close', 20)}</button>`;
    const st = STATIONS.find(s => s.tab === t); if (st && g.panel && g.panel !== st) { g.panel = st; if (st.stand) { const T = g.world.isl.town, P = g.player; P.pos.set(T.x + st.stand[0], 0, T.z + st.stand[1]); P.yaw = st.stand[2]; } } if (was !== t) g.audio.ui(2);
    this.draw(); $('page').scrollTop = 0; g.shiftView();
  }
  unlocked(i) { return i === 0 || !!this.g.S.clear[BEAST_IDS[i - 1]]; }
  draw() {
    const S = this.g.S, P = $('page'), y = P.scrollTop;
    P.innerHTML = this[this.tab](); P.scrollTop = y; const isle = $('isle');
    if (isle) { const m = this.g.mapCv, c = isle.getContext('2d'); isle.width = isle.height = 220; c.imageSmoothingEnabled = true; c.drawImage(m, 0, 0, 220, 220); const t = this.g.world.isl.lands[S.quest].camp, k = 220 / WORLD_SIZE; c.beginPath(); c.arc((t.x + HALF) * k, (t.z + HALF) * k, 11, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#3d0a12'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#ffe39a'; c.stroke(); }
    const q = QUESTS[S.quest], w = WEAPONS[S.type], t = S.weapon[S.type];
    $('depart').innerHTML = `<div><b>${w.tiers[t]}${S.plus[S.type + t] ? ' +' + S.plus[S.type + t] : ''}</b>${ARMORS[S.armor]} · ${MEALS.find(m => m.id === S.meal).name}</div><button id="start" class="gold big">ออกล่า${BEASTS[q.m].name}</button>`;
  }
  quest() {
    const S = this.g.S, q = QUESTS[S.quest], D = BEASTS[q.m], hard = S.hard && S.clear.kala, r = (hard ? S.legend : S.clear)[q.m];
    return `${S.clear.kala ? `<div class="seg" style="margin-bottom:12px"><button data-do="hard" data-v="0" aria-pressed="${!hard}">ระดับปกติ</button><button data-do="hard" data-v="1" aria-pressed="${!!hard}">ระดับตำนาน<small>อสูรแกร่งขึ้น ของรางวัลมากขึ้น</small></button></div>` : ''}
      <div class="isle"><canvas id="isle" role="img" aria-label="แผนที่เกาะรอบนี้"></canvas><div><b>${this.g.world.isl.name}</b><p>เกาะสุ่มใหม่ทุกครั้งที่ออกล่า กว้าง 20 กม. มีอสูรอยู่ครบ 4 ตัว</p></div></div>
      ${QUESTS.map((k, i) => { const ok = this.unlocked(i), b = BEASTS[k.m]; return `<button class="quest" data-do="quest" data-v="${i}" aria-pressed="${i === S.quest}" ${ok ? '' : 'disabled'}>${ok ? `<img src="${this.thumb[k.m]}" alt="">` : `<div class="lk">${ic('key', 30)}</div>`}<div><b>${ok ? b.name : 'ยังไม่ปลดล็อก'}</b><span>${ok ? k.name : `ล่า${BEASTS[QUESTS[i - 1].m].name}ให้สำเร็จก่อน`}</span></div><i aria-label="ความยาก ${i + 1}">${ic('flame', 17).repeat(i + 1)}</i></button>`; }).join('')}
      <div class="brief"><p>${q.text}</p><dl><dt>พื้นที่</dt><dd>${BIOMES[BIO[S.quest]].name}</dd><dt>จุดอ่อน</dt><dd>${D.weak}</dd><dt>รางวัล</dt><dd>${Math.round(q.money * (hard ? 2.2 : 1)).toLocaleString('th-TH')} เบี้ย</dd>${r ? `<dt>สถิติ</dt><dd>ล่าแล้ว ${r.n} ครั้ง เร็วสุด ${mmss(r.best)}</dd>` : ''}</dl></div>
      <h3>อาวุธ</h3><div class="seg">${WTYPES.map(t => `<button data-do="type" data-v="${t}" aria-pressed="${t === S.type}">${ic(t, 28)}${WEAPONS[t].name}</button>`).join('')}</div><p style="font-size:14.5px;color:var(--dim);margin-top:6px">${WEAPONS[S.type].desc}</p>`;
  }
  meal() { const S = this.g.S; return `<h2>อาหารก่อนออกล่า</h2><p style="color:var(--dim);margin-bottom:12px">เลือกได้หนึ่งอย่าง ผลอยู่ตลอดการล่าครั้งถัดไป</p>${MEALS.map(m => `<button class="dish" data-do="meal" data-v="${m.id}" aria-pressed="${m.id === S.meal}"><b>${m.name}</b><span>${m.fx}</span></button>`).join('')}`; }
  cost(r) { const S = this.g.S; return `<div class="cost">${Object.entries(r.mats).map(([k, n]) => `<span class="${(S.mats[k] || 0) < n ? 'no' : ''}">${mat(k, 20)}${MATS[k][0]} ${S.mats[k] || 0}/${n}</span>`).join('')}<span class="${S.money < r.money ? 'no' : ''}">${ic('coin', 20)}${r.money.toLocaleString('th-TH')} เบี้ย</span></div>`; }
  can(r) { const S = this.g.S; return S.money >= r.money && Object.entries(r.mats).every(([k, n]) => (S.mats[k] || 0) >= n); }
  pay(r) { const S = this.g.S; S.money -= r.money; for (const k in r.mats) S.mats[k] -= r.mats[k]; }
  forge() {
    const S = this.g.S, c = this.cat, A = c === 'armor';
    const rows = (A ? ARMORS : WEAPONS[c].tiers).map((n, i) => {
      const own = A ? S.ownedA.includes(i) : S.owned[c].includes(i), on = own && (A ? S.armor === i : S.type === c && S.weapon[c] === i), pl = A ? 0 : S.plus[c + i] || 0, r = recipe(A ? 'a' : 'w', c, i), v = A ? A_DEF[i] : Math.round(W_ATK[i] * (1 + pl * PLUS_ATK)), mx = A ? 128 : 262 * 1.2;
      const up = own && !A && pl < PLUS_MAX ? plusCost(i, pl) : null;
      return `<div class="gear ${on ? 'on' : ''}"><b>${n}${pl ? ` <em>+${pl}</em>` : ''}</b><div class="st">${A ? 'ป้องกัน' : 'โจมตี'}<u><i style="width:${Math.max(2, v / mx * 100)}%"></i></u><b>${v}</b></div><p>${(A ? A_TRAIT : W_TRAIT)[i]}</p>
        <div class="act">${own ? (on ? '<span>ใช้อยู่</span>' : `<button class="gold" data-do="wear" data-v="${i}">ใช้ชิ้นนี้</button>`) : `<button class="gold" data-do="make" data-v="${i}" ${this.can(r) ? '' : 'disabled'}>ตีขึ้น</button>`}${up ? `<button class="gold" data-do="plus" data-v="${i}" ${this.can(up) ? '' : 'disabled'}>เสริม +${pl + 1}</button>` : ''}</div>${own ? (up ? this.cost(up) : '') : this.cost(r)}</div>`;
    }).join('');
    return `<div class="seg">${[...WTYPES, 'armor'].map(t => `<button data-do="cat" data-v="${t}" aria-pressed="${t === c}">${ic(t, 26)}${t === 'armor' ? 'ชุดเกราะ' : WEAPONS[t].name}</button>`).join('')}</div>${rows}`;
  }
  bag() { const S = this.g.S; return `<h2 style="display:flex;align-items:center;gap:10px">${ic('coin', 34)}${S.money.toLocaleString('th-TH')} เบี้ย</h2><div class="bag">${Object.keys(MATS).map(k => `<div class="${S.mats[k] ? '' : 'z'}">${mat(k, 30)}<b>${S.mats[k] || 0}</b>${MATS[k][0]}</div>`).join('')}</div>`; }
  guide() {
    const t = this.g.input.touch, k = (a, b) => `<dt>${a.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</dt><dd>${b}</dd>`;
    return `${t ? '<p>คันโยกซ้ายเดิน ลากออกไปไกลเพื่อวิ่ง ปุ่มใหญ่ขวาคือโจมตี ลากที่ว่างเพื่อหมุนกล้อง ปุ่มใต้นาฬิกาคือม้าและแผนที่</p>' : `<dl class="keys">${k('W A S D', 'เดิน')}${k('Shift', 'วิ่ง (ใช้แรง)')}${k('เมาส์', 'หมุนกล้อง')}${k('คลิกซ้าย J', 'โจมตี / น้าวธนู (กดค้าง)')}${k('คลิกขวา K', 'โจมตีหนัก / ชาร์จง้าว (กดค้าง)')}${k('Space', 'ม้วนหลบ')}${k('F', 'ท่าวิชา เมื่อเกจแดงถึงครึ่ง')}${k('Q', 'ล็อกเป้า')}${k('X', 'เรียก / ลงจากม้านิลมังกร')}${k('M', 'แผนที่และเดินทางด่วน')}${k('E', 'ตรวจรอยเท้า / เก็บของ / แล่ชิ้นส่วน')}${k('1 2 3 4', 'ยา / หินลับ / ระเบิด / กับดัก')}${k('Esc', 'หยุดเกม')}</dl>`}
      <h3>เคล็ดพราน</h3><ul class="tips"><li><b>แกะรอยเท้า</b> เข็มทิศชี้รอยแรกให้ ตรวจครบ 4 รอยจะรู้ตำแหน่งอสูร ละอองทองลอยนำทางไปรอยถัดไป</li><li><b>กลางวันกลางคืน</b> หนึ่งวันในเกมราว 12 นาที กลางคืนมีเห็ดและผลึกเรืองแสงส่องทาง</li><li><b>เกาะใหญ่มาก</b> ขี่ม้าข้ามไบโอม หรือเปิดแผนที่แตะแคมป์เพื่อไปทันที ในเกาะเดียวล่าได้ครบ 4 ตัว</li><li><b>ดูท่าก่อนฟัน</b> อสูรง้างตัวทุกครั้งก่อนโจมตี ม้วนหลบผ่านท่าได้ถ้าจังหวะตรง และได้พลังวิชาเพิ่ม</li><li><b>ทำลายชิ้นส่วน</b> หัว ลำตัว ปีก และหางได้วัตถุดิบแน่นอน ฟันขาหรือยิงตอนบินให้ล้ม</li><li><b>ล่อให้ชนหิน</b> คชสีห์กับกาฬสีหะที่พุ่งชนหินจะมึนไปพักใหญ่</li><li><b>จับเป็น</b> วางกับดักตอนพลังชีวิตเหลือน้อยกว่า 16% ได้รางวัลมากกว่าฆ่า</li><li><b>ตามไปที่รัง</b> อสูรใกล้ตายจะหนีไปนอน การโจมตีแรกแรง 3 เท่า วางระเบิดปลุกได้</li><li><b>ลับคม</b> สีใบดาบเปลี่ยนเป็นแดงเมื่อไร ความเสียหายจะตกลงมาก</li></ul>`;
  }
  act(a, v) {
    const g = this.g, S = g.S; let re = false, dress = false;
    if (a === 'quest') { S.quest = +v; re = true; } else if (a === 'hard') S.hard = v === '1'; else if (a === 'meal') S.meal = v;
    else if (a === 'type') { S.type = v; this.cat = v; dress = true; } else if (a === 'cat') this.cat = v;
    else if (a === 'wear') { if (this.cat === 'armor') S.armor = +v; else { S.weapon[this.cat] = +v; S.type = this.cat; } dress = true; }
    else if (a === 'make') { const A = this.cat === 'armor', r = recipe(A ? 'a' : 'w', this.cat, +v); if (!this.can(r)) return; this.pay(r); if (A) { S.ownedA.push(+v); S.armor = +v; } else { S.owned[this.cat].push(+v); S.weapon[this.cat] = +v; S.type = this.cat; } dress = true; g.audio.forge(); this.shout((A ? ARMORS : WEAPONS[this.cat].tiers)[+v]); }
    else if (a === 'plus') { const k = this.cat + v, r = plusCost(+v, S.plus[k] || 0); if (!this.can(r)) return; this.pay(r); S.plus[k] = (S.plus[k] || 0) + 1; g.audio.forge(); }
    if (a !== 'make' && a !== 'plus') g.audio.ui(a === 'quest' ? 0 : 3);
    g.persist(); this.draw(); if (re) { g.monster = g.monsters[S.quest]; g.monster.cry(1); } else if (dress) { const p = g.player.pos.clone(), y = g.player.yaw; g.makeHunter(); g.player.pos.copy(p); g.player.yaw = y; g.player.sheath(this.tab !== 'forge'); if (a === 'make') g.player.go('cheer'); }
  }
  leave() { $('hub').hidden = true; $('tags').hidden = true; return this.g.hunt(); }
  loading(t, f = 0) { const L = $('loading'); L.hidden = t === null; if (t === null) return; L.firstChild.textContent = t; L.querySelector('i').style.transform = `scaleX(${f})`; }
  // ── แผนที่ ──
  map(on, quiet) {
    const g = this.g; if (on === !!g.mapOpen) return; g.mapOpen = on; g.paused = on; $('map').hidden = !on; g.input.clear();
    if (on) { this.mapAt = performance.now(); g.input.active = false; g.input.release(); if (this.near === undefined) this.near = true; g.audio.ui(2); this.drawMap(); } else if (g.mode === 'hunt') { g.input.active = true; if (!quiet) g.input.capture(g.canvas); }
  }
  drawMap() {
    const g = this.g, I = g.world.isl, P = g.player.pos, near = this.near, span = near ? 1100 : WORLD_SIZE, cx = near ? P.x : 0, cz = near ? P.z : 0, pct = (x, z) => [((x - cx) / span + 0.5) * 100, ((z - cz) / span + 0.5) * 100], at = (x, z, c, h, extra = '') => { const [l, t] = pct(x, z); return l < 0 || l > 100 || t < 0 || t > 100 ? '' : `<span class="mk ${c}" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%${extra}">${h}</span>`; };
    let h = '';
    for (const t of I.lands) {
      const f = g.tracks.info[t.id], m = g.monsters.find(q => q.id === t.id), T = t.trail, open = T.clues.find(c => !c.found);
      if (near) { h += T.clues.filter(c => c.found).map(c => at(c.x, c.z, 'pt', ic('paw', 15))).join(''); if (open && !f.sure) { const w = 150 / span * 100; h += at(open.x + 18 * Math.sin(t.b * 9 + open.k), open.z + 18 * Math.cos(t.b * 9 + open.k), 'zone', '', `;width:${w}%;height:${w}%`); } }
      const [l, q] = pct(t.camp.x, t.camp.z); if (l > 1 && l < 99 && q > 1 && q < 99) h += `<button class="mk cp" data-m="${t.b}" style="left:${l.toFixed(2)}%;top:${q.toFixed(2)}%" aria-label="ไปแคมป์${BIOMES[BIO[t.b]].name}">${!near && f.sure && m && !m.gone ? `<img src="${this.thumb[t.id]}" alt="">` : ic('home', 20)}<b>${near ? 'แคมป์' : BIOMES[BIO[t.b]].name}</b></button>`;
      if (near && f.sure && m && !m.gone) h += at(m.pos.x, m.pos.z, 'mn' + (m.dead ? ' dd' : ''), `<img src="${this.thumb[t.id]}" alt="${BEASTS[t.id].name}">`);
    }
    if (!near) h += at(I.town.x, I.town.z, 'tw', '<b>หมู่บ้าน</b>');
    const by = !near && I.lands.some(t => Math.hypot(t.camp.x - P.x, t.camp.z - P.z) < 900); // ภาพทั้งเกาะ: อย่าบังป้ายแคมป์
    h += at(P.x, P.z, by ? 'me up' : 'me', `<svg viewBox="0 0 20 20" width="26" height="26" style="transform:rotate(${(180 - g.player.yaw * 180 / PI).toFixed(0)}deg)"><path d="M10 1l6 17-6-4-6 4z" fill="#ffe39a" stroke="#3d0a12" stroke-width="2"/></svg>`);
    $('map').innerHTML = `<div id="chart"><header><h2>${I.name}</h2><div class="seg"><button data-m="near" aria-pressed="${near}">รอบตัว</button><button data-m="all" aria-pressed="${!near}">ทั้งเกาะ</button></div><button class="plain" data-m="x" aria-label="ปิดแผนที่">ปิด</button></header><div id="land"><canvas></canvas>${h}</div><p>${near ? 'วงสีทองคือบริเวณที่น่าจะพบรอยเท้า' : 'แตะแคมป์เพื่อเดินทางไปทันที'}</p>${g.won ? '<button class="gold" data-m="home">กลับหมู่บ้าน</button>' : ''}</div>`;
    const cv = $('land').firstChild; if (near) { // แผนที่ใกล้ตัว + เสาหินปูนเป็นจุดสังเกต
      I.drawMap(cv, 220, cx, cz, span); const x = cv.getContext('2d'), k = 220 / span, n = Math.ceil(span / 640) + 1, a = Math.floor(cx / 320), b = Math.floor(cz / 320);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const q = I.karst(a + i, b + j); if (!q) continue; x.beginPath(); x.arc((q.x - cx) * k + 110, (q.z - cz) * k + 110, q.r * k * 1.3 + 1, 0, TAU); x.fillStyle = '#d9d2c0'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#4a2a2a'; x.stroke(); }
    } else { cv.width = cv.height = g.mapCv.width; cv.getContext('2d').drawImage(g.mapCv, 0, 0); }
  }
  compass() {
    const g = this.g, c = $('compass'), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; const cw = Math.round(w * d), ch = Math.round(h * d); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const x = c.getContext('2d'), P = g.player.pos; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const px = a => { const q = -angDiff(g.cy, a) / 1.25; return Math.abs(q) > 1 ? null : w / 2 + q * (w / 2 - 14); }; x.textAlign = 'center'; x.fillStyle = 'rgba(61,10,18,.82)'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, 24, 8) : x.rect(0, 0, w, 24); x.fill(); x.font = "600 14px 'Bai Jamjuree', sans-serif"; x.fillStyle = '#fbeed0';
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24, p = px(a); if (p === null) continue; const n = { 0: 'ใต้', 6: 'ออก', 12: 'เหนือ', 18: 'ตก' }[i]; if (n) x.fillText(n, p, 17); else x.fillRect(p - 0.75, 14, 1.5, 6); }
    const mark = (o, hex, big) => { const D = Math.hypot(o.x - P.x, o.z - P.z), p = px(Math.atan2(o.x - P.x, o.z - P.z)), q = p === null ? (-angDiff(g.cy, Math.atan2(o.x - P.x, o.z - P.z)) > 0 ? w - 9 : 9) : p, r = big ? 8 : 6; x.fillStyle = hex; x.strokeStyle = '#24060b'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(q, 12 - r); x.lineTo(q + r, 12); x.lineTo(q, 12 + r); x.lineTo(q - r, 12); x.closePath(); x.stroke(); x.fill(); if (big && p !== null) { x.font = "700 14px 'Bai Jamjuree', sans-serif"; x.lineWidth = 4; x.strokeText(far(D), clamp(p, 30, w - 30), 40); x.fillStyle = '#fbeed0'; x.fillText(far(D), clamp(p, 30, w - 30), 40); } };
    let camp = null, cd = 1e9; for (const t of g.world.isl.lands) { const D = Math.hypot(t.camp.x - P.x, t.camp.z - P.z); if (D < cd) { cd = D; camp = t.camp; } } if (cd > 12) mark(camp, '#9af5b5');
    const T = g.tracks.target() || (() => { let b = null, bd = 900; for (const t of g.world.isl.lands) for (const c of t.trail.clues) if (!c.found) { const D = Math.hypot(c.x - P.x, c.z - P.z); if (D < bd) { bd = D; b = c; } } return b; })(); if (T) mark(T, g.tracks.guide && g.tracks.info[g.tracks.guide].sure ? '#ff6a4a' : '#ffd45a', true);
  }

  // ── ระหว่างล่า ──
  hunt() {
    const g = this.g, m = g.monster; document.body.classList.remove('intown'); $('tags').hidden = true; $('hud').hidden = false; $('foe').hidden = true; $('banner').hidden = true; $('tools').lastChild.hidden = true; $('notes').innerHTML = ''; $('loot').innerHTML = ''; this.carts(); this.last = {};
    $('atkIc').innerHTML = ic(g.S.type, 42); $('items').children[1].hidden = g.S.type === 'bow'; $('prompt').hidden = true;
    setTimeout(() => { if (g.mode !== 'hunt') return; this.note(`ตามรอยเท้า${BEASTS[g.quest.m].name}`); this.hint(g.input.touch ? 'เข็มทิศชี้ไปที่รอยเท้า เดินไปหาละอองทองแล้วกดตรวจ' : 'เข็มทิศชี้ไปที่รอยเท้า เดินไปหาละอองทองแล้วกด E ตรวจ · M แผนที่ · X เรียกม้า', 9); }, 1500);
  }
  set(k, v, fn) { if (this.last[k] !== v) { this.last[k] = v; fn(v); } }
  tick() {
    const g = this.g, P = g.player, m = g.monster, E = this.E, sc = (el, k) => v => { el.style.transform = `scaleX(${v})`; }, r = x => Math.round(clamp(x, 0, 1) * 400) / 400;
    this.set('hp', r(P.hp / P.maxHp), sc(E.hpF)); this.set('red', r(P.red / P.maxHp), sc(E.hpR)); this.set('st', r(P.sta / 100), sc(E.st)); this.set('sp', r(P.spirit / 100), sc(E.spF));
    this.set('hc', P.poison > 0 ? 'psn' : P.hp < P.maxHp * 0.3 ? 'low' : '', v => { E.hp.className = 'bar hp ' + v; });
    this.set('rdy', P.spirit >= 50, v => { E.sp.classList.toggle('rdy', v); document.querySelector('#pads [data-act=special]').classList.toggle('rdy', v); });
    this.set('sh', P.type === 'bow' ? 3 : P.sharp > 50 ? 2 : P.sharp >= 20 ? 1 : 0, v => { $('sharp').innerHTML = v > 2 ? '' : ic(P.type, 26, ['#ff6a4a', '#ffd45a', '#9af5b5'][v]); });
    const show = !!m.seen && !m.dead && !m.gone && m.dist(P) < 95; this.set('foe', show, v => { $('foe').hidden = !v; $('compass').style.visibility = v ? 'hidden' : ''; }); this.set('fn', m.id, () => { E.foeB.textContent = (g.hard ? 'ตำนาน ' : '') + m.D.name; });
    if (!show && (this.cf = (this.cf || 0) + 1) % 2 === 0) this.compass(); this.set('won', g.won, v => { $('tools').lastChild.hidden = !v; }); this.set('fh', r(m.hp / m.maxHp), sc(E.foeF));
    const s = m.dead ? '' : m.state === 'sleep' ? 'หลับ' : m.state === 'flee' ? 'กำลังหนี' : m.state === 'stun' ? 'มึน' : m.state === 'topple' ? 'ล้ม' : m.state === 'trap' ? 'ติดกับดัก' : m.rage > 0 ? 'โกรธ' : m.tired > 0 ? 'เหนื่อย' : m.hp < m.maxHp * 0.16 ? 'ใกล้ตาย จับเป็นได้' : ''; this.set('fs', s, v => { E.foeS.textContent = v; E.foeS.className = v === 'โกรธ' ? 'bad' : ''; });
    this.set('tod', clockText(g.world.tod), v => { $('tod').innerHTML = ic(g.world.night > 0.5 ? 'moon' : 'sun', 17, g.world.night > 0.5 ? '#bcd0ff' : '#ffd45a') + v; });
    this.set('tm', mmss(g.left), v => { E.time.textContent = v; });
    const it = $('items').children; [P.items.potion, '∞', P.items.bomb, P.items.trap].forEach((n, i) => this.set('i' + i, n, v => { it[i].lastElementChild.textContent = v; it[i].classList.toggle('z', v === 0); }));
    const n = P.state === 'free' || (P.state === 'ride' && g.tracks.clueNear(P.pos)) ? g.nearest() : null; this.set('pr', n ? n.label : '', v => { $('prompt').hidden = !v; if (v) $('prompt').innerHTML = `<kbd>E</kbd>${ic('hand', 22)}${v}`; });
    this.set('aim', P.type === 'bow' && !g.locked && P.state !== 'ride' && !P.sheathed, v => { $('aim').hidden = !v; });
  }
  carts() { const n = MAX_CARTS - this.g.carts; $('carts').innerHTML = [0, 1, 2].map(i => `<span class="${i < n ? '' : 'x'}">${ic('life', 22, '#ff8a5a')}</span>`).join(''); $('carts').setAttribute('aria-label', `เหลือ ${n} ครั้ง`); }
  note(t, c = '') { const p = document.createElement('p'); p.textContent = t; p.className = c; const N = $('notes'); while (N.children.length > 2) N.firstChild.remove(); N.append(p); setTimeout(() => p.remove(), 2800); }
  got(id, n) { const p = document.createElement('p'); p.innerHTML = `${mat(id, 24)}${MATS[id][0]} ×${n}`; $('loot').append(p); setTimeout(() => p.remove(), 4000); }
  hint(t, s = 3) { const h = $('hint'); h.textContent = t; h.classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => h.classList.remove('on'), s * 1000); }
  shout(t) { const s = $('shout'); s.textContent = t; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); }
  banner(h, p) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.children[0].textContent = h; b.children[1].textContent = p; b.hidden = false; clearTimeout(this.bt); this.bt = setTimeout(() => { b.hidden = true; }, 3200); }
  flash(hex, a) { if (CALM) return; const f = $('flash'); f.style.transition = 'none'; f.style.background = `radial-gradient(circle, transparent 30%, ${hex})`; f.style.opacity = a * 1.6; void f.offsetWidth; f.style.transition = 'opacity .45s'; f.style.opacity = 0; }
  fade(fn) { const f = $('fade'); f.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { f.style.opacity = 0; }, 150); }, 480); }
  sheet(html) { $('sheet').innerHTML = html; $('modal').hidden = false; $('sheet').scrollTop = 0; const b = $('sheet').querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  close() { $('modal').hidden = true; }
  pause(on) {
    const g = this.g; if (!on) return this.close();
    this.sheet(`<h2>หยุดพัก</h2><div class="row" style="margin:12px 0 16px"><button class="gold" id="res">${g.mode === 'hub' ? 'กลับสู่หมู่บ้าน' : 'ล่าต่อ'}</button>${g.mode === 'hub' ? '' : '<button class="plain" id="quit">ยกเลิกภารกิจ</button>'}</div>
      <label class="set">เสียง<input type="checkbox" id="snd" ${g.S.snd ? 'checked' : ''}></label><div class="set"><span>คุณภาพภาพ</span><div class="seg" id="gfx">${[['auto', 'อัตโนมัติ'], ['high', 'สูง'], ['mid', 'กลาง'], ['low', 'ต่ำ']].map(([k, n]) => `<button data-g="${k}" aria-pressed="${k === (g.S.gfx || 'auto')}">${n}</button>`).join('')}</div></div><label class="set">หยุดเวลาไว้ตอนกลางวัน<input type="checkbox" id="noon" ${g.S.noon ? 'checked' : ''}></label><label class="set">ความไวกล้อง<input type="range" id="sens" min="0.3" max="2.5" step="0.1" value="${+g.S.sens || 1}"></label><h3>ปุ่มควบคุม</h3>${this.guide()}`);
    $('res').onclick = () => g.pause(false); if ($('quit')) $('quit').onclick = e => { const b = e.currentTarget; if (b.dataset.y) g.abandon(); else { b.dataset.y = 1; b.textContent = 'กดอีกครั้งเพื่อยืนยัน'; } };
    $('gfx').onclick = e => { const b = e.target.closest('button'); if (!b) return; g.S.gfx = b.dataset.g; for (const q of $('gfx').children) q.setAttribute('aria-pressed', q === b); g.applyGfx(); g.persist(); }; $('noon').onchange = e => { g.S.noon = e.target.checked; g.applyTime(); g.persist(); };
    $('snd').onchange = e => { g.S.snd = e.target.checked; g.audio.toggle(g.S.snd); g.persist(); }; $('sens').oninput = e => { g.S.sens = g.input.sens = +e.target.value; g.persist(); };
  }
  result(win, money) {
    const g = this.g, first = win && !g.hard && g.S.clear[g.quest.m].n === 1, others = g.kills.filter(k => !k.goal), L = Object.entries(g.loot), next = first ? QUESTS[QUESTS.indexOf(g.quest) + 1] : null;
    $('hud').hidden = true;
    this.sheet(`<h2>${win ? (g.kills.find(k => k.goal).caught ? 'จับเป็นสำเร็จ' : 'ล่าสำเร็จ') : 'ภารกิจล้มเหลว'}</h2><p>${win ? `${BEASTS[g.quest.m].name}${g.hard ? ' ระดับตำนาน' : ''}${others.length ? ' และ' + others.map(k => BEASTS[k.id].name).join(' ') : ''} · ${g.world.isl.name}` : 'วัตถุดิบที่เก็บได้ยังเป็นของคุณ ลองตีเกราะหรือเปลี่ยนอาหารก่อนออกล่าใหม่'}</p>
      <div class="sum"><div>${g.record && win ? 'เวลา (สถิติใหม่)' : 'เวลา'}<b>${mmss(win ? g.stats.time : TIME_LIMIT - g.left)}</b></div><div>ความเสียหาย<b>${Math.round(g.stats.dmg).toLocaleString('th-TH')}</b></div><div>เบี้ยรางวัล<b>${money.toLocaleString('th-TH')}</b></div></div>
      <h3>วัตถุดิบที่ได้</h3><div class="bag">${L.length ? L.map(([k, n]) => `<div>${mat(k, 30)}<b>×${n}</b>${MATS[k][0]}</div>`).join('') : '<p>ไม่ได้อะไรกลับมาเลย</p>'}</div>
      ${next ? `<h3>ปลดล็อกภารกิจใหม่: ${BEASTS[next.m].name}</h3>` : win && !g.hard && g.quest.m === 'kala' && g.S.clear.kala.n === 1 ? '<h3>ปลดล็อกระดับตำนานแล้ว</h3>' : ''}
      <div class="row"><button class="gold big" id="home">กลับหมู่บ้าน</button>${win ? '' : '<button class="plain" id="again">ล่าอีกครั้ง</button>'}</div>`);
    $('home').onclick = () => { if (next) g.S.quest = QUESTS.indexOf(next); this.tip = L.length ? 'มีวัตถุดิบใหม่แล้ว แวะหาช่างตีเหล็กเพื่อตีอาวุธหรือชุดเกราะ' : null; g.persist(); g.toHub(); }; if ($('again')) $('again').onclick = () => { this.close(); g.newIsland(); g.hunt(); };
  }
}
