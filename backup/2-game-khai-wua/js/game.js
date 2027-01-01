'use strict';
{
  const $ = id => document.getElementById(id), { fmt, clamp, fair, BREEDS, FEEDS } = Haggle, V3 = THREE.Vector3;
  const GOAL = 100000, KEY = 'naihoy-khai-wua-1', baht = n => '฿' + fmt(n);
  const pick = a => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- ตัวละคร ----------
     pay = สู้ราคาแค่ไหน, temper = หัวร้อนแค่ไหน, give = ยอมขยับราคาง่ายแค่ไหน */
  const BUYERS = [
    { n: 'นายฮ้อยสมหมาย', likes: 'w', pay: 0.96, temper: 1, give: 1, hint: 'มองหาวัวตัวใหญ่น้ำหนักดี', look: { shirt: 1, must: true, belly: 1.15 } },
    { n: 'เจ๊แดงเขียงเนื้อ', likes: 'w', pay: 0.93, temper: 1.3, give: 1.25, hint: 'ใจร้อน คิดราคาตามน้ำหนัก', look: { shirt: 2, woman: true, hat: 'ngop' } },
    { n: 'เสี่ยต้อม', likes: 'beauty', pay: 1.02, temper: 1.15, give: 0.9, hint: 'เงินถึง ชอบวัวทรงสวย', look: { shirt: 3, hat: 'cap', belly: 1.35, skin: '#e3b184' } },
    { n: 'พ่อใหญ่คำ', likes: 'tame', pay: 0.95, temper: 0.7, give: 0.8, hint: 'ใจเย็น ชอบวัวเชื่อง', look: { shirt: 5, hair: '#d5d0c8', must: true, hat: 'ngop' } },
    { n: 'ครูบุญ', likes: 'beauty', pay: 0.98, temper: 0.85, give: 1, hint: 'หาวัวทรงสวยไปทำพันธุ์', look: { shirt: 0, skin: '#d9a273' } },
    { n: 'ลุงมีขี้ถี่', likes: 'tame', pay: 0.9, temper: 0.6, give: 0.7, hint: 'ขี้เหนียว แต่อดทนคุย', look: { shirt: 4, hair: '#a9a39a' } },
  ];
  const SELLERS = [
    { n: 'บักเขียว', pay: 0.95, temper: 1.1, give: 1.1, look: { shirt: 2, hat: 'cap' } }, { n: 'แม่ใหญ่สี', pay: 0.97, temper: 0.8, give: 0.8, look: { shirt: 3, woman: true, hat: 'ngop', hair: '#c9c3ba' } },
    { n: 'อ้ายทอง', pay: 0.94, temper: 1, give: 1, look: { shirt: 4, must: true } }, { n: 'พ่อเคน', pay: 0.96, temper: 0.9, give: 0.9, look: { shirt: 5, hair: '#a9a39a', belly: 1.2 } },
    { n: 'น้าแหวน', pay: 0.93, temper: 1.3, give: 1.2, look: { shirt: 1, woman: true } }, { n: 'ผู้ใหญ่เดช', pay: 0.98, temper: 0.8, give: 0.9, look: { shirt: 0, belly: 1.3, must: true } },
  ];
  const NAMES = ['เจ้าแดง', 'เจ้าด่าง', 'เจ้าโทน', 'บุญมี', 'เจ้าแก้ว', 'ทองดี', 'เจ้าเพชร', 'คำปุ้ย', 'เจ้าขุน', 'มะลิ', 'เจ้าโชค', 'สายฟ้า', 'บักโม', 'เจ้าขวัญ'];
  const RANKS = ['นายฮ้อยมือใหม่', 'นายฮ้อยฝึกหัด', 'นายฮ้อยมีชื่อ', 'นายฮ้อยใหญ่', 'นายฮ้อยร้อยเอ็ดหัวเมือง'];
  const level = () => Math.min(4, Math.floor(S.deals / 4));

  /* ---------- สถานะเกม ---------- */
  let S = null, uid = 1;
  function makeCow(breed, w, o = {}) {
    return { id: Date.now() + uid++, name: pick(NAMES), breed, w: Math.round(w), beauty: 1 + Math.floor(Math.random() * 5), tame: 1 + Math.floor(Math.random() * 5), health: Math.round(rand(72, 98)), cost: 0, feed: 1, ...o };
  }
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  function newMarket() {
    S.rate = Math.round(clamp(S.rate + rand(-7, 7), 82, 102));
    const breeds = shuffle(['native', 'brahman', 'charolais', 'buffalo']);
    S.market = {
      sellers: shuffle([...SELLERS.keys()]).slice(0, 4).map((who, i) => ({ who, done: false, cow: makeCow(breeds[i], breeds[i] === 'native' ? rand(150, 270) : rand(190, 430)) })),
      buyers: shuffle([...BUYERS.keys()]).slice(0, 3).map(who => ({ who, done: false })),
    };
    // ให้มีวัวตัวเล็กราคาเบาๆ อยู่ในตลาดเสมอ
    S.market.sellers[Math.floor(Math.random() * 4)].cow.w = Math.round(rand(140, 175));
  }
  function newGame() {
    S = { v: 1, money: 12450, week: 1, deals: 0, debt: 0, won: false, rate: 92, lead: 0, herd: [makeCow('brahman', 420, { name: 'เจ้าทองคำ', beauty: 4, tame: 4, health: 92, cost: 29000 })], tips: {} };
    newMarket();
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* เล่นต่อได้แม้บันทึกไม่ได้ */ } };
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && Array.isArray(d.herd) ? d : null; } catch { return null; } }

  /* ---------- เสียง (สังเคราะห์สด) ---------- */
  let ac = null, muted = false;
  function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } }
  function tone(f0, f1, dur, vol, type = 'triangle', delay = 0, lp = 4000) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    l.type = 'lowpass'; l.frequency.value = lp;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(l).connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol, freq) {
    if (!ac || muted) return;
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start();
  }
  const sfx = {
    tap: () => tone(520, 640, 0.07, 0.08), moo: () => tone(170, 105, 1.1, 0.13, 'sawtooth', 0, 520), slap: () => { noise(0.22, 1, 1500); noise(0.1, 0.8, 500); },
    coin: () => { tone(980, 990, 0.12, 0.1); tone(1310, 1320, 0.3, 0.1, 'triangle', 0.09); }, bad: () => tone(240, 130, 0.4, 0.12, 'square', 0, 700), good: () => tone(560, 840, 0.16, 0.09),
    step: () => noise(0.07, 0.07, 340), bell: () => { tone(740, 730, 0.25, 0.03); tone(1190, 1180, 0.18, 0.02); },
  };

  /* ---------- เครื่องวาดภาพ ---------- */
  const cv = $('cv');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch { $('fail').hidden = false; $('play').disabled = true; }
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400), { scene, SELL, BUY, TRUCK } = World;
  let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2);
  if (R) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; }
  function resize() { W = innerWidth; H = innerHeight; fit(); }
  // วาดเฉพาะส่วนที่แผงควบคุมไม่บัง และเว้นด้านบนไว้ให้กล่องคำพูด
  let clear = 1;
  function fit() {
    if (!R) return;
    const p = $('panel'), r = p.hidden ? null : p.getBoundingClientRect(), side = r && r.width < W * 0.75;
    const w = side ? Math.ceil(r.left) + 3 : W, h = r && !side ? Math.max(120, Math.ceil(r.top) + 3) : H, top = !r || side ? 0 : Math.min(h * 0.4, mode === 'farm' ? 50 : 118);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    R.setPixelRatio(ratio); R.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = W < H && !r ? 58 : 46; clear = 1 - top / h;
    if (top) cam.setViewOffset(w, h, 0, -top / 2, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    Models.ink.uniforms.px.value = 4.4 / h; Models.ink.uniforms.aspect.value = cam.aspect;
  }
  addEventListener('resize', resize);

  /* ---------- ตัวละครในฉาก ---------- */
  const me = Models.person({ shirt: 6, sashOn: true, hat: 'ngop', skin: '#d69a6a', pants: '#2f3440' });
  scene.add(me.g);
  let myCow = null, folk = [], farmCows = [];
  const walkers = [[-1.6, 1, 3, 'cap'], [1.9, -1, 1, 'straw'], [0.6, 1, 5, 'straw']].map(([x, d, shirt, hat], i) => {
    const o = Models.person({ shirt, hat, must: i === 1 }); o.dir = d; o.v = rand(0.8, 1.2); o.g.position.set(x, 0, rand(-14, 14)); scene.add(o.g);
    if (i < 2) { o.cow = Models.cow({ breed: ['native', 'buffalo'][i], w: [300, 470][i] }); scene.add(o.cow.g); o.cow.g.position.copy(o.g.position); o.cow.g.position.z -= d * 2.4; }
    return o;
  });
  // เชือกจูง: ปล้องสั้นๆ ต่อกัน
  const ropeOf = () => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 5), Models.toon({ color: '#f1dfa8' }), 8); m.frustumCulled = false; scene.add(m); return m; };
  const ropes = [ropeOf(), ropeOf(), ropeOf()], ra = new V3(), rb = new V3(), rc = new V3(), rq = new THREE.Quaternion(), rm = new THREE.Matrix4(), YY = new V3(0, 1, 0);
  function drawRope(m, person, cow, arm) {
    person.g.updateMatrixWorld(); cow.g.updateMatrixWorld();
    const h = arm.fore.localToWorld(new V3(0, -0.33, 0)), z = Models.muzzleAt(cow, new V3()), sag = clamp(0.75 - h.distanceTo(z) * 0.25, 0.08, 0.5);
    const pt = (u, out) => { out.lerpVectors(h, z, u); out.y = Math.max(0.05, out.y - Math.sin(u * Math.PI) * sag); return out; };
    for (let i = 0; i < 8; i++) {
      pt(i / 8, ra); pt((i + 1) / 8, rb); rc.subVectors(rb, ra); const L = rc.length();
      rq.setFromUnitVectors(YY, rc.normalize()); rm.compose(ra.add(rb).multiplyScalar(0.5), rq, rc.set(1, L * 1.05, 1)); m.setMatrixAt(i, rm);
    }
    m.instanceMatrix.needsUpdate = true; m.visible = true;
  }

  function setMyCow() {
    if (myCow) { Models.dispose(myCow.g); myCow = null; }
    S.lead = clamp(S.lead, 0, Math.max(0, S.herd.length - 1));
    const c = S.herd[S.lead];
    if (!c) return;
    myCow = Models.cow(c); scene.add(myCow.g);
    const p = me.g.position, a = me.g.rotation.y;
    myCow.g.position.set(p.x - Math.sin(a) * 2.3 + Math.cos(a) * 0.7, 0, p.z - Math.cos(a) * 2.3 - Math.sin(a) * 0.7); myCow.g.rotation.y = a;
  }
  function buildMarket() {
    for (const f of folk) { if (f.o) Models.dispose(f.o.g); if (f.cow) Models.dispose(f.cow.g); }
    $('labels').innerHTML = ''; folk = [];
    const add = (f, spot, look) => {
      f.spot = spot; f.o = Models.person(look); f.o.g.position.set(spot.x, 0, spot.z); f.o.g.rotation.y = spot.ry; scene.add(f.o.g);
      f.x = spot.x + spot.side * 1.12; f.z = spot.z; f.y = 2.25; folk.push(f); label(f);
    };
    S.market.sellers.forEach((d, i) => {
      const f = { kind: 'buy', d, who: SELLERS[d.who] }; add(f, SELL[i], f.who.look);
      if (!d.sold) { f.cow = Models.cow(d.cow); f.cow.g.position.set(SELL[i].x + 0.5, 0, SELL[i].z - 1.75); f.cow.g.rotation.y = Math.PI / 2; scene.add(f.cow.g); }
    });
    S.market.buyers.forEach((d, i) => { const f = { kind: 'sell', d, who: BUYERS[d.who] }; add(f, BUY[i], f.who.look); });
    const t = { kind: 'home', x: TRUCK.x - 0.9, z: TRUCK.z, y: 2.6, spot: TRUCK, d: {} }; folk.push(t); label(t);
  }
  function label(f) {
    const b = f.el = document.createElement('button'); b.className = f.kind;
    b.onclick = () => { sfx.tap(); near() === f ? act() : goal = f; };
    $('labels').append(b); relabel(f);
  }
  function relabel(f) {
    const c = f.d.cow;
    f.el.innerHTML = f.kind === 'home' ? 'รถกลับบ้าน' : f.d.done ? `${f.who.n}<small>${f.d.sold ? 'ตกลงกันแล้ว' : 'วันนี้ไม่คุยแล้ว'}</small>`
      : f.kind === 'buy' ? `${f.who.n}<small>ขาย${BREEDS[c.breed].name} ${c.w} กก.</small>` : `${f.who.n} รับซื้อ<small>${f.who.hint}</small>`;
    f.el.style.opacity = f.d.done ? 0.6 : 1;
  }

  /* ---------- หน้าจอ ---------- */
  let mode = 'title';
  function setMode(m) { mode = m; document.body.dataset.mode = m; keys.clear(); stick.x = stick.y = 0; stick.id = null; knob(); goal = null; hud(); fit(); }
  function panel(html, long) {
    const p = $('panel'); p.hidden = !html; p.innerHTML = html || ''; p.classList.toggle('long', !!long); p.scrollTop = 0;
    if (html) document.body.dataset.panel = ''; else delete document.body.dataset.panel;
    fit();
  }
  const COL = { native: ['#a9552a', '#6d3218'], brahman: ['#b8622c', '#7e3a18'], charolais: ['#ead9b8', '#cdb48a'], buffalo: ['#5a5559', '#302d31'] };
  function icon(b) {
    const [c, d] = COL[b], horn = b === 'buffalo' ? 'M15 15C6 15 2 8 4 3c2 6 8 7 14 8M33 15c9 0 13-7 11-12-2 6-8 7-14 8' : 'M17 13c-4-2-5-6-4-9 1 4 4 5 7 6M31 13c4-2 5-6 4-9-1 4-4 5-7 6';
    return `<svg viewBox="0 0 48 48" stroke="#1b0e0b" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path fill="#f1e2bd" d="${horn}"/><path fill="${d}" d="M14 17 3 20c1 6 7 7 11 4zM34 17l11 3c-1 6-7 7-11 4z"/><path fill="${c}" d="M14 13c3-5 17-5 20 0l-1 15c0 5-1 13-9 13s-9-8-9-13z"/><path fill="${d}" d="M16 32c4-3 12-3 16 0 1 7-2 11-8 11s-9-4-8-11z"/><path d="M19 20v4M29 20v4" stroke-width="3.5"/></svg>`;
  }
  const dots = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  const facts = c => `ทรง ${dots(c.beauty)}<br>เชื่อง ${dots(c.tame)}<br>สุขภาพ ${c.health}%`;
  function hud() {
    if (!S) return;
    $('money').textContent = baht(S.money); $('week').textContent = `สัปดาห์ ${S.week}`;
    const c = S.herd[S.lead], card = $('cowcard'); card.hidden = !c;
    if (c) card.innerHTML = icon(c.breed) + `<span><b>${c.name}${S.herd.length > 1 ? ` (${S.lead + 1}/${S.herd.length})` : ''}</b>${BREEDS[c.breed].name} ${c.w} กก.<br>ราคากลาง ${baht(fair(c, S.rate))}</span>`;
    const left = S.market.buyers.some(b => !b.done);
    $('mission').textContent = !S.tips.sold ? 'พาเจ้าทองคำไปหาคนรับซื้อฝั่งขวา แตะป้ายชื่อให้เดินไปเองได้'
      : !S.tips.bought ? 'หาซื้อวัวจากคอกฝั่งซ้าย ซื้อต่ำกว่าราคากลางคือกำไร'
      : S.herd.length && !left ? 'วันนี้คนซื้อหมดแล้ว กลับไปขุนวัวที่บ้าน' : S.won ? '' : `เก็บเงินดาวน์รถขนวัว ${baht(S.money)} / ${baht(GOAL)}`;
  }
  let toastT = 0;
  function toast(t) { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').textContent = ''; }, 3600); }

  /* ---------- บังคับเดิน ---------- */
  const keys = new Set(), stick = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, yaw: 0, free: 0 };
  let goal = null, yaw = Math.PI, balk = 0, balkIn = 12, stepT = 0;
  function knob() { $('stick').firstElementChild.style.transform = `translate(${stick.x * 36}px,${stick.y * 36}px)`; }
  const center = () => { const r = $('stick').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function moveStick(e) { const [x, y] = center(), dx = (e.clientX - x) / 46, dy = (e.clientY - y) / 46, L = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / L; stick.y = dy / L; knob(); }
  cv.addEventListener('pointerdown', e => {
    audio();
    if (mode !== 'market') return;
    const [x, y] = center();
    if (stick.id === null && Math.hypot(e.clientX - x, e.clientY - y) < 105) { stick.id = e.pointerId; goal = null; moveStick(e); }
    else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* ไม่จำเป็นต้องจับได้ทุกเครื่อง */ }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === stick.id) moveStick(e);
    else if (e.pointerId === look.id) { yaw -= (e.clientX - look.x) * 0.007; look.x = e.clientX; look.free = 2.5; }
  });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob(); } if (e.pointerId === look.id) look.id = null; };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  addEventListener('keydown', e => { if (mode !== 'market') return; if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); goal = null; e.preventDefault(); } if (e.code === 'KeyE') act(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const key = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);

  function near() {
    let best = null, d = 1.9; const p = me.g.position;
    for (const f of folk) { const q = Math.hypot(f.x - p.x, f.z - p.z); if (q < d) { d = q; best = f; } }
    return best;
  }
  function blocked(x, z) {
    if (Math.abs(x) > 11 || z < -22 || z > 24) return true;
    for (const [a, b, c, d] of World.solids) if (x > a - 0.3 && x < b + 0.3 && z > c - 0.3 && z < d + 0.3) return true;
    for (const f of folk) if (f.o && (Math.hypot(x - f.spot.x, z - f.spot.z) < 0.6 || (f.cow && Math.abs(x - f.cow.g.position.x) < 1.5 && Math.abs(z - f.cow.g.position.z) < 0.6))) return true;
    return false;
  }
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  function act() {
    if (mode !== 'market') return;
    audio();
    if (balk > 0) { balk--; sfx.tap(); if (!balk) { sfx.moo(); toast('ยอมเดินแล้ว'); } return; }
    const f = near();
    if (!f) return;
    if (f.kind === 'home') return goHome();
    if (f.d.done) return toast(f.d.sold ? 'ตกลงกันไปแล้ว' : 'วันนี้เขาไม่คุยด้วยแล้ว ไว้สัปดาห์หน้า');
    if (f.kind === 'sell' && !S.herd.length) return toast('ยังไม่มีวัวให้ขาย ไปดูคอกฝั่งซ้ายก่อน');
    if (f.kind === 'buy' && S.herd.length >= 4) return toast('รถบรรทุกได้ 4 ตัว ขายออกก่อนนะ');
    openTalk(f);
  }

  function stepMarket(dt) {
    let x = stick.x + key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'), z = stick.y + key('ArrowDown', 'KeyS') - key('ArrowUp', 'KeyW');
    let L = Math.hypot(x, z), dx = 0, dz = 0; const p = me.g.position;
    if (L > 0.12) {
      x /= Math.max(1, L); z /= Math.max(1, L); L = Math.min(1, L);
      dx = -x * Math.cos(yaw) - z * Math.sin(yaw); dz = x * Math.sin(yaw) - z * Math.cos(yaw);
    } else if (goal) {
      const gx = goal.x - p.x, gz = goal.z - p.z, d = Math.hypot(gx, gz);
      if (d < 0.25) { const f = goal; goal = null; if (f.spot) me.g.rotation.y = Math.atan2(f.spot.x - p.x, f.spot.z - p.z); }
      else {
        // เดินกลางถนนก่อน แล้วค่อยเลี้ยวเข้าหาเป้าหมาย
        const lane = Math.abs(gz) > 2.2 && Math.abs(p.x) > 2.6, tx = Math.abs(gz) > 2.2 ? clamp(goal.x, -2.2, 2.2) - p.x : gx;
        const tz = lane ? 0 : gz, q = Math.hypot(tx, tz) || 1; dx = tx / q; dz = tz / q; L = 1;
      }
    }
    const moving = Math.hypot(dx, dz) > 0.05, tame = myCow ? S.herd[S.lead].tame : 5;
    let sp = moving ? (myCow ? 2.9 : 3.7) * L : 0;
    if (moving && myCow && tame <= 2 && !balk && (balkIn -= dt) < 0) { balk = 3; balkIn = rand(10, 16); sfx.moo(); toast(`${S.herd[S.lead].name}ดื้อ ไม่ยอมเดิน กระตุกเชือก 3 ที!`); }
    if (balk) sp = 0;
    if (sp) {
      const nx = p.x + dx * sp * dt, nz = p.z + dz * sp * dt;
      if (!blocked(nx, p.z)) p.x = nx; if (!blocked(p.x, nz)) p.z = nz;
      me.g.rotation.y = turn(me.g.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
      if ((stepT -= dt * sp) < 0) { stepT = 1.25; sfx.step(); if (myCow && Math.random() < 0.4) sfx.bell(); }
    }
    look.free -= dt;
    if (sp && look.free < 0 && look.id === null) yaw = turn(yaw, me.g.rotation.y, 1 - Math.exp(-(goal ? 2.2 : 1.1) * dt));
    Models.walkPose(me, dt, sp);
    if (myCow) {
      const c = myCow.g.position, a = me.g.rotation.y, tx = p.x + Math.cos(a) * 0.75 - c.x, tz = p.z - Math.sin(a) * 0.75 - c.z, d = Math.hypot(tx, tz), want = 2.15;
      let v = 0;
      if (d > want) { v = Math.min((d - want) * 6, 4.5); c.x += tx / d * v * dt; c.z += tz / d * v * dt; myCow.g.rotation.y = turn(myCow.g.rotation.y, Math.atan2(tx, tz), 1 - Math.exp(-5 * dt)); }
      Models.cowPose(myCow, dt, v / 2);
      Models.swing(me.R, balk ? 0.9 : 0.15, balk ? 0.5 : 0.6, -0.12);
      drawRope(ropes[0], me, myCow, me.R);
    }
    const f = near(), b = $('act'); b.hidden = !(f || balk);
    const t = balk ? `กระตุกเชือก (${balk})` : !f ? '' : f.kind === 'home' ? 'กลับบ้านไปขุนวัว' : f.kind === 'buy' ? 'ต่อราคาซื้อ' : 'เสนอขายวัว';
    if (b.textContent !== t) b.textContent = t;
    const back = W < H ? 7.6 : 6, hgt = W < H ? 3.5 : 2.7;
    camTo(ra.set(p.x - Math.sin(yaw) * back, hgt, p.z - Math.cos(yaw) * back), rb.set(p.x + Math.sin(yaw) * 2.4, 1.25, p.z + Math.cos(yaw) * 2.4), dt, 7);
  }
  const camLook = new V3();
  let cut = true;
  function camTo(p, l, dt, k) { const a = cut ? 1 : 1 - Math.exp(-k * dt); cut = false; cam.position.lerp(p, a); camLook.lerp(l, a); cam.lookAt(camLook); }

  function stepWalkers(dt) {
    walkers.forEach((o, i) => {
      const p = o.g.position, q = me.g.position, ahead = (q.z - p.z) * o.dir;
      const stop = mode !== 'title' && Math.abs(q.x - p.x) < 1.4 && ahead > -0.5 && ahead < 2.6, v = stop ? 0 : o.v;
      p.z += o.dir * v * dt; if (Math.abs(p.z + 1) > 17) o.dir = p.z > 0 ? -1 : 1;
      o.g.rotation.y = turn(o.g.rotation.y, o.dir > 0 ? 0 : Math.PI, 1 - Math.exp(-4 * dt)); Models.walkPose(o, dt, v);
      // ตอนต่อราคา ไม่ให้คนเดินผ่านมาบังกล้อง
      const show = mode === 'title' ? Math.abs(p.z - 4) > 6 : talk ? Math.abs(p.z - talk.f.spot.z - 1) > 5.5 : p.distanceTo(cam.position) > 6.2; o.g.visible = show;
      if (o.cow) {
        const c = o.cow.g, tx = p.x + 0.5 - c.position.x, tz = p.z - c.position.z, d = Math.hypot(tx, tz); let u = 0;
        if (d > 2.2) { u = Math.min((d - 2.2) * 5, 2.5); c.position.x += tx / d * u * dt; c.position.z += tz / d * u * dt; c.rotation.y = turn(c.rotation.y, Math.atan2(tx, tz), 1 - Math.exp(-4 * dt)); }
        Models.cowPose(o.cow, dt, u / 1.6); c.visible = show; if (show) drawRope(ropes[i + 1], o, o.cow, o.R); ropes[i + 1].visible = show;
      }
    });
  }

  function stepLabels() {
    const placed = [];
    const list = folk.map(f => { ra.set(f.spot.x, f.y, f.spot.z); return { f, d: ra.distanceTo(cam.position), v: ra.project(cam).clone() }; }).sort((a, b) => a.d - b.d);
    for (const { f, d, v } of list) {
      const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2, w = f.el.offsetWidth / 2 || 60;
      const ok = v.z < 1 && d < 27 && x > 20 && x < W - 20 && y > 96 && y < H * 0.8 && (y > 185 || (x > 265 && x < W - 110)) && !placed.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 46);
      f.el.style.visibility = ok ? '' : 'hidden';
      if (ok) { placed.push([x, y, w]); f.el.style.transform = `translate(${clamp(x, w + 6, W - w - 6) - w}px,${y - 46}px)`; }
    }
  }
  const mc = $('map').getContext('2d');
  function drawMap() {
    const c = mc, p = me.g.position, k = 3.4; c.clearRect(0, 0, 168, 168); c.save(); c.translate(84, 84);
    c.fillStyle = '#d98f5c'; c.fillRect(-90, -90, 180, 180); c.fillStyle = '#8a5a35';
    for (const [a, b, d, e] of World.solids) c.fillRect((a - p.x) * k, (d - p.z) * k, (b - a) * k, (e - d) * k);
    c.strokeStyle = '#1b0e0b'; c.lineWidth = 3;
    for (const f of folk) { c.fillStyle = f.d.done ? '#b7a78f' : { buy: '#f7c331', sell: '#58c46b', home: '#ffffff' }[f.kind]; let x = (f.spot.x - p.x) * k, y = (f.spot.z - p.z) * k; const L = Math.hypot(x, y); if (L > 68) { x *= 68 / L; y *= 68 / L; } c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.stroke(); }
    c.rotate(Math.PI - me.g.rotation.y); c.fillStyle = '#c4302b'; c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 9); c.lineTo(0, 4); c.lineTo(-9, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  /* ---------- ฉากต่อราคา ---------- */
  let talk = null;
  const TR = { w: ['อวดน้ำหนัก', 'ติว่าตัวเล็ก'], beauty: ['อวดทรงสวย', 'ติว่าทรงไม่งาม'], tame: ['อวดว่าเชื่อง', 'ติว่าดื้อ'] };
  function openTalk(f) {
    const s = f.kind === 'sell' ? 1 : -1, cow = s > 0 ? S.herd[S.lead] : f.d.cow;
    // ถอยออกมาก่อนเปิดราคาแล้วกลับไปใหม่ ต้องเจอราคาเดิม ไม่ใช่สุ่มใหม่
    const h = (f.kept ??= {})[cow.id] ??= Haggle.start({ s, cow, who: f.who, rate: S.rate, level: level() });
    talk = { f, h, s, ask: Math.round((s > 0 ? h.v * 1.1 : h.O * 0.8) / 100) * 100, tick: 0, t: 0, end: 0, menu: false };
    const sp = f.spot, d = sp.side;
    me.g.position.set(sp.x + d * 1.12, 0, sp.z); me.g.rotation.y = sp.ry + Math.PI;
    if (myCow) { if (s > 0) { myCow.g.position.set(sp.x + d * 0.55, 0, sp.z - 1.75); myCow.g.rotation.y = Math.PI / 2; } else { myCow.g.position.set(sp.x + d * 3.6, 0, sp.z - 1.4); myCow.g.rotation.y = -Math.PI / 2; } }
    setMode('haggle'); $('talk').hidden = false; $('who').textContent = f.who.n; drawTalk(); cut = true; sfx.moo();
  }
  function drawTalk() {
    const { h, s, menu } = talk, sell = s > 0, i = sell ? 0 : 1, c = h.cow;
    $('say').textContent = h.say;
    const lo = sell ? (h.O ?? Math.round(h.v * 0.6 / 100) * 100) : Math.round(h.v * 0.5 / 100) * 100, hi = sell ? (h.P ?? Math.round(h.v * 1.5 / 100) * 100) : h.O;
    const min = sell ? lo : (h.P ?? lo), max = hi; talk.ask = clamp(talk.ask, min, max); talk.min = min; talk.max = max;
    const poor = !sell && h.O > S.money;
    panel(`
      <div class="two"><p class="price them">${sell ? 'เขาให้' : 'เขาเรียก'}<b>${h.O === null ? 'รอฟังราคา' : baht(h.O)}</b></p>
        <p class="price us">${sell ? 'เราเรียก' : 'เราให้'}<b id="ask"></b></p></div>
      <div class="meter"><span>ความอดทน</span><div><i id="pat"></i></div></div>
      ${menu ? `<p class="hint">${sell ? `${h.who.hint} พูดเกินจริงเขาจะโกรธ` : 'ติให้ตรงความจริง เขาจะยอมลด ถ้าหาเรื่องเขาจะโกรธ'}</p>
        <p class="hint">${c.w} กก.<br>${facts(c)}</p>
        <div class="three">${Object.keys(TR).map(k => `<button data-t="${k}" ${h.used[k] ? 'disabled' : ''}>${TR[k][i]}</button>`).join('')}</div>
        <button data-a="menu">กลับไปต่อราคา</button>`
      : `<div class="adj"><button data-a="less">−500</button><input id="rng" type="range" min="${min}" max="${max}" step="100" value="${talk.ask}" aria-label="ราคาที่เราเสนอ"><button data-a="more">+500</button></div>
        <div class="two"><button class="go" data-a="offer"></button><button class="gold" data-a="shake" ${h.O === null || poor ? 'disabled' : ''}>จับมือปิด<br>${h.O === null ? 'ราคา' : baht(h.O)}</button></div>
        <div class="three"><button data-a="menu">${sell ? 'อวดวัว' : 'ติวัว'}</button><button data-a="read" ${h.O === null || h.reads > 1 || (!sell && h.P === null) ? 'disabled' : ''}>ดูท่าที</button>
        ${h.P === null ? '<button data-a="quit">ยังไม่คุย</button>' : h.bluffed ? '<button data-a="quit">เลิกคุย</button>' : `<button data-a="bluff">${sell ? 'ทำท่าจูงกลับ' : 'ทำท่าไม่เอา'}</button>`}</div>
        <p class="hint">${h.hint || `ราคากลางวันนี้ ${baht(h.v)} (${S.rate} บาท/กก.)`}${poor ? `<br>เรามีเงิน ${baht(S.money)}` : ''}</p>`}`);
    paintTalk();
    const r = $('rng'); if (r) r.oninput = () => { talk.ask = +r.value; paintTalk(); };
  }
  function paintTalk() {
    const { h, ask, s } = talk, p = $('pat'); $('ask').textContent = baht(ask);
    if (p) { p.style.width = h.patience + '%'; p.className = h.patience < 28 ? 'low' : h.patience < 55 ? 'mid' : ''; }
    const b = document.querySelector('[data-a=offer]'); if (b) { b.innerHTML = `${h.P === null && s > 0 ? 'เปิดราคา' : 'ยื่นราคา'}<br>${baht(ask)}`; b.disabled = s < 0 && ask > S.money; }
    if ($('rng')) $('rng').value = ask;
  }
  $('panel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    audio(); sfx.tap();
    if (b.dataset.f) return setFeed(b);
    if (b.dataset.go) return go[b.dataset.go]();
    if (!talk || talk.h.over) return;
    const h = talk.h, a = b.dataset.a, before = h.mood || 0;
    if (b.dataset.t) { Haggle.appeal(h, b.dataset.t); talk.menu = false; }
    else if (a === 'less' || a === 'more') { talk.ask = clamp(talk.ask + (a === 'more' ? 500 : -500), talk.min, talk.max); return paintTalk(); }
    else if (a === 'menu') { talk.menu = !talk.menu; return drawTalk(); }
    else if (a === 'offer') { h.hint = ''; Haggle.propose(h, talk.ask); talk.pump = 0.5; }
    else if (a === 'shake') Haggle.accept(h);
    else if (a === 'read') Haggle.read(h);
    else if (a === 'bluff') { h.hint = ''; Haggle.bluff(h); talk.away = 0.9; }
    else if (a === 'quit') { if (h.P !== null) talk.f.d.done = true; return backToMarket(); }
    if (h.mood !== before) h.mood < 0 ? sfx.bad() : sfx.good();
    h.over ? endTalk() : drawTalk();
  });
  function endTalk() {
    const { h } = talk; $('say').textContent = h.say; if ($('pat')) $('pat').style.width = h.patience + '%';
    document.querySelectorAll('#panel button,#panel input').forEach(b => { b.disabled = true; });
    talk.end = 0.001; talk.f.d.done = true;
    if (h.over === 'walk') sfx.bad();
    settle();
  }
  // บันทึกผลทันทีที่ตกลง เผื่อผู้เล่นปิดหน้าไประหว่างฉากจับมือ
  function settle() {
    const { h, s, f } = talk, c = h.cow;
    if (h.over === 'deal') {
      S.deals++; f.d.sold = true;
      if (s > 0) {
        S.money += h.price; talk.profit = h.price - c.cost; S.herd.splice(S.herd.indexOf(c), 1); S.lead = 0; S.tips.sold = true;
        if (S.debt) { const pay = Math.min(S.debt, h.price); S.debt -= pay; S.money -= pay; talk.paid = pay; }
        if (!S.won && S.money >= GOAL) { S.won = true; talk.win = true; }
      } else { S.money -= h.price; c.cost = h.price; S.herd.push(c); S.tips.bought = true; }
    }
    save();
  }
  function showResult() {
    const { h, s, f } = talk, deal = h.over === 'deal', sell = s > 0, c = h.cow, diff = Math.abs(h.L - h.price), gap = diff / h.v;
    $('talk').hidden = true; setMode('result');
    panel(!deal ? `<h2>${f.who.n}${sell ? 'เดินไปดูตัวอื่นแล้ว' : 'ไม่ขายแล้ว'}</h2><p>${h.P !== null && s * (h.P - h.L) > 0 ? `เราเสนอ ${baht(h.P)} แต่เขา${sell ? 'สู้ได้ไม่เกิน' : 'ยอมลดได้ถึงแค่'} ${baht(h.L)}` : `เขายัง${sell ? 'ขึ้น' : 'ลง'}ได้ถึง ${baht(h.L)} เกือบได้แล้ว`}</p><button class="go" data-go="market">กลับเข้าตลาด</button>`
      : `<h2>${talk.win ? 'ได้เงินดาวน์รถขนวัวแล้ว!' : sell ? `ขาย${c.name}แล้ว` : `ได้${c.name}มาแล้ว`}</h2>
        <p class="big">${baht(h.price)}</p>
        <p>${sell ? `${talk.profit >= 0 ? 'กำไร' : 'ขาดทุน'} ${baht(Math.abs(talk.profit))} (ทุนรวมค่าอาหาร ${baht(c.cost)})` : `${h.price <= h.v ? 'ถูกกว่า' : 'แพงกว่า'}ราคากลาง ${baht(Math.abs(h.v - h.price))}`}</p>
        <p>${gap < 0.02 ? 'ต่อได้เกือบสุดทาง ฝีมือระดับนายฮ้อยใหญ่' : `จริงๆ เขา${sell ? 'สู้ได้ถึง' : 'ยอมลดได้ถึง'} ${baht(h.L)}`}</p>
        ${talk.paid ? `<p>หักคืนเงินยืมกำนัน ${baht(talk.paid)}</p>` : ''}${talk.win ? `<p>ใช้เวลา ${S.week} สัปดาห์ จะเล่นต่อก็ได้</p>` : ''}
        ${S.deals % 4 === 0 && S.deals <= 16 ? `<p>เลื่อนขั้นเป็น${RANKS[level()]} คนในตลาดใจเย็นกับเรามากขึ้น</p>` : ''}
        <button class="go" data-go="market">กลับเข้าตลาด</button>`);
    if (deal) sfx.coin();
  }
  function backToMarket() {
    const f = talk && talk.f; talk = null; $('talk').hidden = true; panel('');
    if (f) { if (f.d.sold && f.cow) { Models.dispose(f.cow.g); f.cow = null; } relabel(f); Models.face(f.o, 0); }
    setMyCow(); yaw = me.g.rotation.y = Math.PI; cut = true; setMode('market'); helpBroke(); save();
  }
  // ไม่ให้เกมตัน: เงินหมดและไม่มีวัว กำนันให้ยืม
  function helpBroke() {
    if (S.herd.length) return;
    const min = Math.min(...S.market.sellers.filter(x => !x.done).map(x => fair(x.cow, S.rate) * 0.95));
    if (S.money < (isFinite(min) ? min : 16000)) { S.money += 15000; S.debt += 15000; hud(); save(); toast('ทุนเหลือน้อย กำนันให้ยืม ฿15,000 คืนตอนขายวัวได้'); }
  }

  const hand = new V3(), hand2 = new V3();
  function stepTalk(dt) {
    const { h, f } = talk, o = f.o, sp = f.spot, d = sp.side, t = talk.t += dt;
    if (!h.over && !talk.menu && !document.hidden) { Haggle.tick(h, dt); if ((talk.tick += dt) > 0.4) { talk.tick = 0; paintTalk(); } if (h.over) endTalk(); }
    talk.pump = Math.max(0, (talk.pump || 0) - dt); talk.away = Math.max(0, (talk.away || 0) - dt);
    const mx = sp.x + d * 0.56; hand.set(mx, 1.06 + Math.sin(t * 2.2) * 0.012 + Math.sin(talk.pump * 25) * 0.07 * (talk.pump > 0), sp.z); hand2.copy(hand);
    const lean = o.g.rotation, base = sp.ry;
    me.g.position.y = o.g.position.y = 0;
    let hold = true;
    if (h.over === 'deal') {
      const e = talk.end += dt, up = e < 0.42 ? Math.sin(Math.min(1, e / 0.34) * Math.PI / 2) : Math.max(0, 1 - (e - 0.42) / 0.09);
      hand.y += up * 0.5; hand.x += d * up * 0.24; hand2.y += up * 0.5; hand2.x -= d * up * 0.24;
      if (e > 0.51 && !talk.hit) { talk.hit = true; $('slap').hidden = false; sfx.slap(); if (navigator.vibrate) navigator.vibrate(40); }
      if (e > 0.51 && e < 0.7) cam.position.y += Math.sin(e * 90) * 0.02;
      if (e > 1.5) { $('slap').hidden = true; showResult(); }
    } else if (h.over === 'walk') {
      const e = talk.end += dt; hold = false; lean.y = turn(lean.y, base + 2.2, 1 - Math.exp(-5 * dt)); if (e > 1.5) showResult();
    }
    const aw = talk.away > 0; me.g.rotation.y = turn(me.g.rotation.y, sp.ry + Math.PI + (aw ? 1.3 : 0), 1 - Math.exp(-9 * dt));
    if (hold && !aw) { Models.reach(me, me.R, hand); Models.reach(o, o.R, hand2); } else { Models.swing(me.R, 0.1, 0.3, -0.1); Models.swing(o.R, 0.1, 0.4, -0.1); }
    Models.swing(me.L, 0.2, 0.9, 0.12); Models.swing(o.L, h.mood < -0.4 ? 1 : 0.1, h.mood < -0.4 ? 1.9 : 0.5, 0.15);
    for (const l of [...me.legs, ...o.legs]) l.rotation.x = 0;
    const m = h.mood || 0; o.face = (o.face || 0) + (m - (o.face || 0)) * Math.min(1, dt * 8); Models.face(o, o.face); Models.face(me, 0.4);
    o.head.rotation.set(0.05 + Math.sin(t * 1.3) * 0.03, -0.75 * d + (m < -0.6 ? Math.sin(t * 9) * 0.2 * Math.max(0, 1 - (t % 4)) : 0), 0); me.head.rotation.set(0.04, 0.5 * d, 0);
    if (f.cow) Models.cowPose(f.cow, dt, 0);
    if (myCow) { Models.cowPose(myCow, dt, 0); if (talk.s > 0) drawRope(ropes[0], me, myCow, me.L); else ropes[0].visible = false; } else ropes[0].visible = false;
    frameTalk(mx, sp.z, dt, d);
  }
  function frameTalk(mx, z, dt, d) {
    // ถอยกล้องให้เห็นทั้งสองคนพอดีในส่วนที่ไม่ถูกบัง
    const half = Math.tan(cam.fov * Math.PI / 360), wide = 1.12 / (half * cam.aspect), tall = 0.86 / (half * clear), dist = clamp(Math.max(wide, tall), 2.6, 7);
    camTo(ra.set(mx + d * dist * 0.3, 1.62, z + dist * 0.95), rb.set(mx, 1.34, z), dt, 5);
  }

  /* ---------- บ้านนา ---------- */
  function goHome() {
    for (const c of farmCows) Models.dispose(c.g);
    farmCows = S.herd.map((c, i) => { const o = Models.cow(c); o.g.position.copy(World.farmSlot(i)); o.g.rotation.y = 0.75 - i * 0.4; scene.add(o.g); return o; });
    setMode('farm'); drawFarm(); cut = true; sfx.moo();
  }
  const bill = () => S.herd.reduce((n, c) => n + FEEDS[c.feed].cost, 0);
  function drawFarm() {
    const n = bill();
    panel(`<h2>${S.herd.length ? 'สัปดาห์นี้ให้กินอะไรดี' : 'คอกว่าง'}</h2>
      ${S.herd.map((c, i) => `<div class="row">${icon(c.breed)}<div><b>${c.name}</b> ${c.w} กก. สุขภาพ ${c.health}%<small>ราคากลาง ${baht(fair(c, S.rate))} ทุน ${baht(c.cost)}</small></div>
        <div class="three">${FEEDS.map((f, k) => `<button class="opt" data-f="${i},${k}" aria-pressed="${c.feed === k}">${f.name}<br>${f.cost ? baht(f.cost) : 'ฟรี'}</button>`).join('')}</div></div>`).join('') || '<p>ไปหาซื้อวัวในตลาดนัดรอบหน้ากัน</p>'}
      ${n > S.money ? '<p>เงินไม่พอค่าอาหาร เปลี่ยนบางตัวเป็นปล่อยทุ่งก่อน</p>' : ''}
      <button class="go" data-go="next" ${n > S.money ? 'disabled' : ''}>เลี้ยง 1 สัปดาห์ แล้วไปตลาด${n ? `<br>ค่าอาหาร ${baht(n)}` : ''}</button>`, S.herd.length > 1);
  }
  function setFeed(b) { const [i, k] = b.dataset.f.split(','), y = $('panel').scrollTop; S.herd[i].feed = +k; drawFarm(); $('panel').scrollTop = y; save(); }
  function stepFarm(dt) {
    for (const c of farmCows) Models.cowPose(c, dt, 0);
    const half = Math.tan(cam.fov * Math.PI / 360), dist = clamp([2.9, 2.9, 3.4, 6, 6.3][farmCows.length] / (half * cam.aspect), 8, 17);
    camTo(ra.set(World.FARM_X + 1.5, 1.6 + dist * 0.2, dist), rb.set(World.FARM_X, 1, -1), dt, 4);
  }
  const go = {
    market: backToMarket,
    next() {
      S.money -= bill(); let kg = 0;
      for (const c of S.herd) { c.cost += FEEDS[c.feed].cost; kg += Haggle.feed(c, c.feed); }
      const n = S.herd.length, old = S.rate; S.week++; newMarket(); enter();
      toast(`${n ? `วัวหนักขึ้นรวม ${kg} กก. ` : ''}ราคาตลาด ${old} → ${S.rate} บาท/กก.`);
    },
  };
  function enter() {
    talk = null; panel(''); buildMarket(); me.g.position.set(1.2, 0, 19); me.g.rotation.y = yaw = Math.PI; balk = 0; balkIn = 12;
    setMyCow(); cut = true; setMode('market'); helpBroke(); save();
  }

  /* ---------- หน้าแรก ---------- */
  $('slap').querySelector('path').setAttribute('d', 'M' + Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283, r = i % 2 ? 0.66 : 0.95 - (i % 4) * 0.05; return `${(Math.cos(a) * 98 * r).toFixed(1)} ${(Math.sin(a) * 68 * r).toFixed(1)}`; }).join('L') + 'Z');
  $('act').onclick = act;
  $('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? 'เสียง: ปิด' : 'เสียง: เปิด'; $('snd').setAttribute('aria-pressed', !muted); audio(); sfx.tap(); };
  $('cowcard').onclick = () => { if (mode !== 'market' || S.herd.length < 2) return; S.lead = (S.lead + 1) % S.herd.length; setMyCow(); balk = 0; hud(); save(); sfx.moo(); };
  $('play').onclick = () => { audio(); sfx.moo(); enter(); };
  let sure = false;
  $('fresh').onclick = () => { if (!sure) { sure = true; $('fresh').textContent = 'แตะอีกครั้งเพื่อลบเกมเดิม'; return; } newGame(); audio(); enter(); };
  const old = load();
  if (old) { S = old; $('play').textContent = `เล่นต่อ สัปดาห์ ${S.week}`; $('fresh').hidden = false; } else newGame();

  buildMarket(); setMyCow(); hud();
  let tt = 0;
  function stepTitle(dt) {
    tt += dt; me.g.position.set(0.9, 0, 3); me.g.rotation.y = 0.35; Models.walkPose(me, dt, 0);
    if (myCow) { myCow.g.position.set(-0.75, 0, 2.2); myCow.g.rotation.y = 0.25; Models.cowPose(myCow, dt, 0); Models.swing(me.R, 0.5, 0.8, -0.2); drawRope(ropes[0], me, myCow, me.R); }
    camTo(ra.set(0.4 + Math.sin(tt * 0.2) * 0.7, 1.5, W < H ? 9.6 : 7.6), rb.set(0, W < H ? 1.75 : 1.5, 0), dt, 3);
  }

  let last = 0, slow = 0, frames = 0;
  function step(dt, draw = true) {
    if (mode === 'title') stepTitle(dt); else if (mode === 'market') stepMarket(dt); else if (mode === 'farm') stepFarm(dt);
    else if (mode === 'haggle') stepTalk(dt); else if (talk) frameTalk(talk.f.spot.x + talk.f.spot.side * 0.56, talk.f.spot.z, dt, talk.f.spot.side);
    if (mode === 'farm') ropes.forEach(r => { r.visible = false; }); else stepWalkers(dt);
    if (mode === 'market') { if (!myCow) ropes[0].visible = false; for (const f of folk) { if (f.o) f.o.head.rotation.y = Math.sin(performance.now() / 1300 + f.x + f.z) * 0.3; if (f.o && !f.posed) { Models.swing(f.o.R, 0.4, 1.4, 0.25); Models.swing(f.o.L, 0.4, 1.5, -0.25); } if (f.cow) Models.cowPose(f.cow, dt, 0); } }
    if (mode !== 'farm') World.herdStep(dt);
    World.light(mode === 'farm' ? rb.set(World.FARM_X, 0, 0) : me.g.position); scene.userData.sky.position.copy(cam.position);
    if (draw) R.render(scene, cam);
    if (mode === 'market') { stepLabels(); if (frames % 3 === 0) drawMap(); }
  }
  function loop(t) {
    requestAnimationFrame(loop);
    const ms = t - last; last = t; frames++;
    // เครื่องที่วาดไม่ทันจะลดความละเอียดลงเอง
    if (ms < 200) { slow = slow * 0.97 + ms * 0.03; if (frames > 150 && slow > 27 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); frames = 0; slow = 16; resize(); } }
    step(Math.min(0.05, ms / 1000));
  }
  if (R) { resize(); if (location.hash !== '#still') requestAnimationFrame(loop); }
  // ช่องให้ชุดทดสอบเลื่อนเวลาเอง
  window.NaiHoy = { step, get S() { return S; }, get mode() { return mode; }, get talk() { return talk; }, folk: () => folk, me, info: () => R.info.render, walkTo: f => { goal = f; }, goHome };
}
