'use strict';
/* ฉากตลาดนัดและฉากบ้านนา ตลาดอยู่รอบจุด 0,0 ส่วนบ้านอยู่ที่ x = FARM_X */
const World = (() => {
  const M = Models, { bar, box, rod, ball, lathe } = M, FARM_X = 260;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#cfe6ee', 34, 105);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const around = (a, b) => a + rnd() * (b - a);

  /* ---------- ฟ้าและแสง ---------- */
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const x = cv.getContext('2d');
    ['#3d9bdc', '#58aee4', '#7cc3ea', '#a5d8ef', '#cfe6ee'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 52, 1024, 512); });
    // เมฆแบบการ์ตูน: วงกลมซ้อนกัน สองโทน ฐานเรียบ
    for (let i = 0; i < 13; i++) {
      const cx = i * 80 + around(-20, 20), cy = around(120, 222), k = around(0.5, 1.05), b = [];
      for (let j = 0; j < 7; j++) b.push([cx + (j - 3) * 15 * k, cy - Math.sin((j + 0.5) / 7 * Math.PI) * 16 * k, around(11, 20) * k]);
      x.save(); x.beginPath(); x.rect(0, 0, 1024, cy + 6 * k); x.clip();
      for (const [c, d] of [['#b9d6e6', 0], ['#ffffff', -5]]) { x.fillStyle = c; for (const [u, v, r] of b) { x.beginPath(); x.arc(u + d * 0.6, v + d * k, r, 0, 7); x.fill(); } }
      x.restore();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.name = 'sky'; sky.renderOrder = -1; scene.add(sky); scene.userData.sky = sky;
  }
  scene.add(new THREE.HemisphereLight('#dcefff', '#c98f62', 1.55));
  const sun = new THREE.DirectionalLight('#ffe9c4', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  function light(p) {
    // เลื่อนทีละก้าวเพื่อไม่ให้ขอบเงากะพริบ
    const x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2;
    sun.target.position.set(x, 0, z); sun.position.set(x + 13, 24, z + 11);
  }

  /* ---------- พื้น ---------- */
  function ground(cx, size, colorAt, tint) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
    const blob = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, q = r * (0.75 + 0.35 * Math.sin(a * 3 + x)); c.lineTo(x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q); } c.fill(); };
    for (let i = 0; i < 26; i++) blob(around(40, 470), around(40, 470), around(6, 26), tint);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) { c.strokeStyle = rnd() < 0.6 ? '#fff3c0' : '#c98a5a'; c.lineWidth = around(1.5, 3); const x = around(12, 500), y = around(12, 500), a = around(0, 6.28); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 9, size / 9); t.anisotropy = 8;
    const g = new THREE.PlaneGeometry(size, size, 110, 110).rotateX(-Math.PI / 2), P = g.attributes.position, col = [], k = new THREE.Color();
    for (let i = 0; i < P.count; i++) { k.set(colorAt(P.getX(i), P.getZ(i))); col.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, M.toon({ map: t, vertexColors: true }));
    m.position.x = cx; m.receiveShadow = true; scene.add(m);
  }
  const wob = (x, z) => Math.sin(x * 0.7 + z * 0.3) + Math.sin(z * 0.9 - x * 0.4);
  ground(0, 170, (x, z) => {
    const e = Math.abs(x) + wob(x, z) * 0.6;
    return z < -38 + wob(x, z) || z > 34 + wob(x, z) || e > 21 ? '#7fae4c' : e < 3.4 ? '#d98f5c' : e < 12 ? '#cd7f4d' : '#bd7044';
  }, '#e6b893');
  ground(FARM_X, 170, (x, z) => {
    const e = Math.hypot(x, z * 1.1) + wob(x, z) * 0.5;
    return e < 6.5 ? '#d49360' : Math.abs(z + 26) < 9 || x > 24 ? '#c9c65a' : '#86b550';
  }, '#dfe8b0');

  /* ---------- ชิ้นส่วนฉาก ---------- */
  let parts = [];
  const at = (list, x, z, ry = 0, s = 1, y = 0) => {
    // วางกลุ่มชิ้นส่วนที่ตำแหน่งหนึ่ง โดยอบเป็นก้อนเดียวก่อน
    const g = M.bake(list); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)));
    parts.push(g);
  };
  const flush = () => { const m = new THREE.Mesh(M.joinRaw(parts), M.paint); m.castShadow = m.receiveShadow = true; scene.add(M.outline(m)); parts = []; };

  const bamboo = '#d9ae5a', wood = '#8a5a35';
  function pen(x0, x1, z0, z1) {
    const p = [];
    const side = (a, b) => {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; p.push(bar([x, 0, z], [x, 1.55, z], 0.055, wood)); }
      for (const y of [0.5, 0.92, 1.34]) p.push(bar([a[0], y, a[1]], [b[0], y + 0.04, b[1]], 0.042, bamboo));
    };
    side([x1, z0], [x1, z1]); side([x0, z0], [x1, z0]); side([x0, z1], [x1, z1]); side([x0, z0], [x0, z1]);
    at(p, 0, 0);
  }
  function net(x0, x1, z0, z1, c) { // หลังคาสแลนตกท้องช้าง
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 6, 6).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) / (x1 - x0) * 2, v = P.getZ(i) / (z1 - z0) * 2; P.setY(i, 3 - 0.45 * (1 - u * u) * (1 - v * v)); }
    g.computeVertexNormals();
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, p = [{ g, c }];
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(bar([a * (x1 - x0) / 2, 0, b * (z1 - z0) / 2], [a * (x1 - x0) / 2, 3.1, b * (z1 - z0) / 2], 0.05, wood));
    at(p, cx, cz);
  }
  function tent(x, z, c) {
    const p = [{ g: new THREE.ConeGeometry(2.5, 1.1, 4), c, p: [0, 3, 0], r: [0, Math.PI / 4, 0] }];
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(bar([a * 1.65, 0, b * 1.65], [a * 1.65, 2.5, b * 1.65], 0.04, '#e8e8e8'));
    p.push({ g: box, c: '#b98350', p: [0, 0.8, 0], s: [2.2, 0.07, 1] }, { g: box, c: '#8a5a35', p: [0, 0.4, 0], s: [1.9, 0.75, 0.75] });
    for (let i = 0; i < 5; i++) p.push({ g: ball, c: ['#e8b23c', '#c43b2e', '#5f9c45', '#e8e0c8', '#e07a2f'][i], p: [-0.85 + i * 0.42, 0.93, around(-0.2, 0.2)], s: 0.14 });
    at(p, x, z, around(-0.2, 0.2));
  }
  function truck(x, z, ry, c, cage = true) {
    const sh = new THREE.Shape();
    [[-2.45, 0.55], [2.4, 0.55], [2.45, 0.95], [2.25, 1.12], [1.25, 1.2], [0.65, 1.82], [-0.55, 1.86], [-0.7, 1.2], [-2.45, 1.2]].forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.62, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -0.81); g.rotateY(-Math.PI / 2);
    const glass = '#3b5a6e', p = [{ g, c }];
    for (const s of [1, -1]) {
      p.push({ g: box, c: glass, p: [s * 0.875, 1.5, 0.32], s: [0.02, 0.42, 0.62] }, { g: box, c: glass, p: [s * 0.875, 1.5, -0.33], s: [0.02, 0.42, 0.48] });
      p.push({ g: ball, c: '#fff4cf', p: [s * 0.62, 0.92, 2.44], s: [0.17, 0.1, 0.06] }, { g: box, c: '#c4302b', p: [s * 0.74, 1, -2.52], s: [0.13, 0.26, 0.04] });
      for (const w of [1.5, -1.45]) p.push({ g: rod, c: '#2a2626', p: [s * 0.8, 0.38, w], r: [0, 0, Math.PI / 2], s: [0.38, 0.26, 0.38] }, { g: rod, c: '#d5d5d0', p: [s * 0.86, 0.38, w], r: [0, 0, Math.PI / 2], s: [0.2, 0.18, 0.2] });
    }
    p.push({ g: box, c: glass, p: [0, 1.53, 1.0], r: [0.8, 0, 0], s: [1.45, 0.02, 0.72] }, { g: box, c: '#39393c', p: [0, 0.75, 2.5], s: [1.1, 0.2, 0.05] }, { g: box, c: '#d9d9d6', p: [0, 0.52, 2.5], s: [1.6, 0.14, 0.1] });
    if (cage) {
      for (const y of [1.55, 1.95, 2.35]) for (const s of [1, -1]) p.push(bar([s * 0.8, y, -2.4], [s * 0.8, y, -0.75], 0.025, '#e9edef'));
      for (const y of [1.55, 1.95, 2.35]) p.push(bar([-0.8, y, -2.4], [0.8, y, -2.4], 0.025, '#e9edef'));
      for (const s of [1, -1]) for (const w of [-2.4, -1.85, -1.3, -0.75]) p.push(bar([s * 0.8, 1.2, w], [s * 0.8, 2.4, w], 0.025, '#e9edef'));
    }
    at(p, x, z, ry);
  }
  function motorbike(x, z, ry, c) {
    const wheel = new THREE.TorusGeometry(0.27, 0.05, 6, 16);
    at([{ g: wheel, c: '#26211f', p: [0, 0.32, 0.62], r: [0, Math.PI / 2, 0] }, { g: wheel, c: '#26211f', p: [0, 0.32, -0.6], r: [0, Math.PI / 2, 0] },
      { g: ball, c, p: [0, 0.62, -0.32], s: [0.11, 0.13, 0.42] }, { g: ball, c: '#26211f', p: [0, 0.79, -0.25], s: [0.13, 0.06, 0.42] }, { g: ball, c: '#55504c', p: [0, 0.38, 0], s: [0.13, 0.17, 0.25] },
      bar([0, 0.32, 0.62], [0, 0.98, 0.38], 0.03, '#bdbdb8'), { g: ball, c, p: [0, 0.68, 0.45], s: [0.12, 0.25, 0.1] }, bar([-0.32, 1.02, 0.3], [0.32, 1.02, 0.3], 0.02, '#26211f'), { g: ball, c: '#fff4cf', p: [0, 0.92, 0.47], s: 0.08 }], x, z, ry);
  }
  function tree(x, z, k, tone = 0) {
    const G = [['#4f8f3a', '#6bab45', '#86c257'], ['#3f7d3c', '#579847', '#74b356']][tone], p = [{ g: lathe([[0.24, 0], [0.15, 0.9], [0.13, 2.2]], 7), c: '#7a5236' }];
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? 0.95 : 0; p.push({ g: new THREE.IcosahedronGeometry(1, 1), c: G[i % 3], p: [Math.cos(a) * r, 2.7 + (i ? around(-0.2, 0.5) : 0.8), Math.sin(a) * r], s: around(0.85, 1.25) }); }
    at(p, x, z, around(0, 6), k);
  }
  const hay = (x, z, ry) => at([{ g: box, c: '#e3c063', p: [0, 0.28, 0], s: [1, 0.55, 0.6] }, { g: box, c: '#b98d38', p: [0.25, 0.28, 0], s: [0.04, 0.57, 0.62] }, { g: box, c: '#b98d38', p: [-0.25, 0.28, 0], s: [0.04, 0.57, 0.62] }], x, z, ry);
  const sack = (x, z, ry) => at([{ g: ball, c: '#efe6d0', p: [0, 0.22, 0], s: [0.42, 0.22, 0.28] }, { g: ball, c: '#e2d6ba', p: [0.1, 0.55, 0.02], r: [0, 0.4, 0], s: [0.4, 0.2, 0.27] }], x, z, ry);
  const bucket = (x, z) => at([{ g: lathe([[0.01, 0.02], [0.15, 0.02], [0.21, 0.36], [0.18, 0.36], [0.14, 0.1]], 12), c: '#d5382c' }], x, z);
  const dung = (x, z) => at([{ g: ball, c: '#5c4023', s: [0.2, 0.06, 0.17] }, { g: ball, c: '#6d4d2b', p: [0.02, 0.06, 0], s: [0.13, 0.05, 0.11] }], x, z);

  function sign(text1, text2, w, h, x, y, z) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      const c = cv.getContext('2d'), H = cv.height;
      c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 1024, H); c.strokeStyle = '#c4302b'; c.lineWidth = 16; c.strokeRect(20, 20, 984, H - 40);
      c.textAlign = 'center'; c.fillStyle = '#c4302b'; c.font = `700 ${H * 0.36}px Mitr, sans-serif`; c.fillText(text1, 512, H * 0.5, 920);
      c.fillStyle = '#26348f'; c.font = `600 ${H * 0.2}px Mitr, sans-serif`; c.fillText(text2, 512, H * 0.82, 900); t.needsUpdate = true;
    };
    draw(); if (document.fonts) Promise.all([document.fonts.load('700 40px Mitr', text1), document.fonts.load('600 40px Mitr', text2)]).then(draw, () => {});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.position.set(x, y, z); scene.add(m);
    at([{ g: box, c: '#8a5a35', p: [0, 0, -0.06], s: [w + 0.25, h + 0.25, 0.08] }], x, z, 0, 1, y);
  }
  function flags(a, b, n) {
    const c = ['#e23c32', '#f4c430', '#2f7fd0', '#46a84a', '#ffffff'], p = [], tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.16, 0, 0, 0.16, 0, 0, 0, -0.42, 0], 3)); tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const u = i / n, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * u];
      p.push(bar(prev, q, 0.012, '#4b3a30'), { g: tri, c: c[i % 5], p: q, r: [0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0] }); prev = q;
    }
    at(p, 0, 0);
  }

  /* ---------- จัดวางตลาด ---------- */
  // สี่คอกฝั่งซ้าย: ช่องละ 8 เมตร คนขายยืนหน้าคอก
  const SELL = [12, 4, -4, -12].map(z => ({ x: -4.4, z, ry: Math.PI / 2, side: 1 }));
  const BUY = [8, -2, -12].map(z => ({ x: 4.6, z, ry: -Math.PI / 2, side: -1 }));
  const TRUCK = { x: 5.4, z: 18.5 };
  const solids = [];
  for (const s of SELL) {
    pen(-12.5, -6.6, s.z - 3.5, s.z + 3.5); solids.push([-12.6, -6.4, s.z - 3.7, s.z + 3.7]);
    net(-13, -6.4, s.z - 3.7, s.z + 3.7, ['#3f4a48', '#36513f', '#3f4a48', '#4a4540'][SELL.indexOf(s)]);
    hay(-7.4, s.z - 2.9, 0.1); sack(-6, s.z + 2.9, 0.7); bucket(-5.6, s.z + 2.2);
  }
  BUY.forEach((b, i) => { truck(9.2, b.z + 1.2, -Math.PI / 2 + around(-0.12, 0.12), ['#eceae4', '#c4302b', '#3f6fa8'][i]); solids.push([6.4, 12, b.z, b.z + 2.4]); motorbike(7, b.z - 2.4, around(-0.9, -0.4), ['#c4302b', '#2f5d9c', '#2e8a5c'][i]); tent(12.5, b.z - 4, ['#2f6fc0', '#d94a35', '#2f6fc0'][i]); });
  truck(6.9, 18.5, 0.15, '#4f9a6a'); solids.push([5.8, 8, 15.8, 21.2]);
  for (const [x, z, c] of [[15, 18, '#eceae4'], [17, 9, '#8d2f2b'], [17, -8, '#eceae4'], [15.5, -20, '#c9a13a'], [10, -22, '#3f6fa8'], [-9, 21, '#eceae4']]) truck(x, z, around(-1.8, -1.2), c);
  for (const x of [-4, 4]) at([bar([0, 0, 0], [0, 5.6, 0], 0.09, wood)], x, -19);
  sign('ตลาดนัดโค-กระบือ', 'ซื้อง่าย ขายคล่อง จับมือปิดราคา', 7.6, 2.3, 0, 4.7, -18.9);
  flags([-4, 5.6, -19], [-13, 3.4, -8], 14); flags([4, 5.6, -19], [13, 4, -8], 14); flags([-6.4, 3.2, 8], [6.8, 4.4, 5], 18);
  for (const z of [-6, 5]) at([bar([0, 0, 0], [0, 4.4, 0], 0.05, '#d8d8d2')], 6.8, z);
  for (let i = 0; i < 6; i++) { const z = 30 - i * 13; at([bar([0, 0, 0], [0, 8, 0], 0.11, '#a9a49a'), bar([-0.9, 7.4, 0], [0.9, 7.4, 0], 0.06, '#7a5236')], 19.5, z); if (i) for (const x of [-0.8, 0.8]) at([bar([19.5 + x, 7.5, z], [19.5 + x, 7.5, z + 13], 0.018, '#3a3430')], 0, 0); }
  for (let i = 0; i < 15; i++) dung(around(-5, 5), around(-24, 20));
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = around(36, 58); tree(Math.cos(a) * r * 0.85, Math.sin(a) * r, around(1.2, 2.3), i % 2); }
  for (const [x, z] of [[-16, 17], [-17, 5], [-16, -9], [-15, -20], [14, 2], [21, -14], [-10, -26], [9, -28]]) tree(x, z, around(1.1, 1.6), 0);
  flush();

  // คนและวัวประกอบฉาก
  {
    const sink = new Map(), hats = ['straw', 'ngop', 'cap', 'straw', ''], P = (x, z, ry, i) => M.extra({ shirt: i, hat: hats[i % 5], must: i % 3 === 0, belly: 1 + (i % 4) * 0.08, sashOn: i % 4 === 1, pants: ['#3a3f4a', '#5c4a38', '#2c3550'][i % 3], hair: i % 4 === 2 ? '#a9a39a' : '#2b2320' }, x, z, ry, sink);
    let i = 0;
    for (const b of BUY) { P(6.1, b.z - 1.3, -1.2, i++); P(6.4, b.z + 3, -1.9, i++); P(12, b.z - 2.6, 3, i++); }
    for (const s of SELL) { P(-5.6, s.z + 3.5, 2.2, i++); if (i % 2) P(-9, s.z + 1, 1.4, i++); }
    for (const [x, z, r] of [[-2.3, -21, 0.6], [-1.4, -20.6, -1.4], [2.6, -22, 0], [3.4, -21, -2], [0.4, -26, 3], [-4, -27, 1], [9.5, 15, 2], [10.4, 15.6, -1.6], [-5.4, 18, 1.2], [-6.2, 17, 0.8]]) P(x, z, r, i++);
    for (const [mat, geos] of sink) { const m = new THREE.Mesh(M.joinRaw(geos), mat); m.castShadow = true; m.receiveShadow = mat !== M.facePaint; scene.add(M.outline(m)); }
  }
  const herd = [];
  const B = ['brahman', 'buffalo', 'native', 'charolais'];
  function stand(x, z, ry, b, w) { const c = M.cow({ breed: b, w }); c.g.position.set(x, 0, z); c.g.rotation.y = ry; scene.add(c.g); herd.push(c); }
  SELL.forEach((s, i) => { stand(-8.2, s.z + 1.9, 1.35, B[i % 4], 400); stand(-10.4, s.z - 0.6, 1.8, B[(i + 1) % 4], 330); });
  stand(-1.8, -24, 2.3, 'native', 330); stand(2.2, -25.5, -2.2, 'brahman', 480); stand(10.6, 13.5, -1, 'charolais', 480);

  /* ---------- บ้านนา ---------- */
  {
    const f = FARM_X, p = [];
    for (const a of [-2.6, 0, 2.6]) for (const b of [-1.8, 1.8]) p.push(bar([a, 0, b], [a, 2, b], 0.12, wood));
    p.push({ g: box, c: '#b5793f', p: [0, 2.05, 0], s: [6, 0.16, 4.4] }, { g: box, c: '#c98a4b', p: [0, 3, -0.4], s: [5.2, 1.8, 3.2] }, { g: box, c: '#6d4526', p: [0.6, 2.85, 1.22], s: [0.9, 1.5, 0.06] }, { g: box, c: '#3b5a6e', p: [-1.3, 3.1, 1.22], s: [0.9, 0.7, 0.06] });
    for (const s of [1, -1]) p.push({ g: box, c: s > 0 ? '#c4513b' : '#a63f2e', p: [0, 4.55, s * 1.2 - 0.1], r: [s * 0.62, 0, 0], s: [6.6, 0.12, 3.1] });
    for (let i = 0; i < 6; i++) p.push({ g: box, c: '#8a5a35', p: [2, 0.3 + i * 0.32, 3.7 - i * 0.3], s: [1.1, 0.08, 0.3] });
    at(p, f - 6, -11, 0.35);
    at([{ g: lathe([[1.7, 0], [1.9, 0.7], [1.4, 1.9], [0.4, 3.1], [0.05, 3.6]], 16), c: '#e3c063' }, bar([0, 3, 0], [0, 4.2, 0], 0.06, wood)], f + 7.5, -8);
    pen(f - 6.5, f + 6.5, -4.6, 3.8);
    at([{ g: box, c: wood, p: [0, 0.45, 0], s: [5, 0.1, 0.8] }, { g: box, c: wood, p: [0, 0.6, 0.4], s: [5, 0.4, 0.08] }, { g: box, c: wood, p: [0, 0.6, -0.4], s: [5, 0.4, 0.08] }, { g: ball, c: '#7ab648', p: [0, 0.6, 0], s: [2.3, 0.28, 0.34] }], f, -3.6);
    hay(f + 5, -3, 0.4); hay(f + 5.3, -2.1, 0.2); bucket(f - 5.6, 2.8); truck(f + 10.5, -1, -0.6, '#4f9a6a');
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = around(30, 55); tree(f + Math.cos(a) * r, Math.sin(a) * r, around(1.2, 2.2), i % 2); }
    tree(f - 12, -6, 1.7); tree(f + 13, -12, 1.8, 1); tree(f - 10, 4, 1.2);
    flush();
  }
  const farmSlot = i => new THREE.Vector3(FARM_X + [-1.2, 1.4, -3.8, 4][i], 0, 0);

  const herdStep = dt => { for (const c of herd) M.cowPose(c, dt, 0); };
  return { scene, light, SELL, BUY, TRUCK, solids, farmSlot, FARM_X, herdStep };
})();
