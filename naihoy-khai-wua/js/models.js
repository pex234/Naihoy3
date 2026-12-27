'use strict';
/* หุ่นสามมิติทั้งหมดปั้นจากโค้ด ไม่มีไฟล์ภาพหรือโมเดลภายนอก */
const Models = (() => {
  const V3 = THREE.Vector3, DOWN = new V3(0, -1, 0);

  /* ---------- เซลเชดดิ้ง: แสงแบ่งเป็นขั้น + เส้นขอบหมึก ---------- */
  const ramp = new THREE.DataTexture(new Uint8Array([158, 158, 158, 255, 255].flatMap(v => [v, v, v, 255])), 5, 1);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const toon = o => new THREE.MeshToonMaterial({ gradientMap: ramp, side: THREE.DoubleSide, ...o });
  const paint = toon({ vertexColors: true }), facePaint = toon({ vertexColors: true }); // หน้าไม่รับเงาปีกหมวก จะได้ไม่มืด
  // ขยายผิวออกตามแนวตั้งฉากแล้ววาดเฉพาะด้านหลัง ความหนาคงที่บนจอ แต่บางลงเมื่ออยู่ไกล
  const ink = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { px: { value: 0.004 }, aspect: { value: 1 } },
    vertexShader: `uniform float px, aspect;
      void main(){
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        vec2 n = (projectionMatrix * vec4(normalize(normalMatrix * normal), 0.)).xy;
        n.x *= aspect; n = normalize(n + 1e-5); n.x /= aspect;
        p.xy += n * px * min(p.w, 7.) ;
        gl_Position = p;
      }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(.105,.055,.045,1.); }',
  });
  function outline(m) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, sum = new Map(), key = [];
    for (let i = 0; i < P.count; i++) {
      const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
      key.push(k);
      const v = sum.get(k) || sum.set(k, [0, 0, 0]).get(k);
      v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i);
    }
    const n = new Float32Array(P.count * 3);
    key.forEach((k, i) => n.set(sum.get(k), i * 3));
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', P); o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.setIndex(g.index);
    m.add(new THREE.Mesh(o, ink));
    return m;
  }

  // รวมชิ้นส่วนหลายชิ้นเป็น geometry เดียว: {g, c: สี|ฟังก์ชัน(x,y,z), p, r, s, uv}
  function bake(parts) {
    const pos = [], nor = [], col = [], uv = [], idx = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (const a of parts) {
      const g = a.g.clone(), s = a.s ?? 1, base = pos.length / 3;
      m.compose(new V3(...(a.p || [0, 0, 0])), q.setFromEuler(e.set(...(a.r || [0, 0, 0]))),
        Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
      g.applyMatrix4(m);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = a.uv || [1, 1];
      if (typeof a.c !== 'function') c.set(a.c ?? '#fff');
      for (let i = 0; i < P.count; i++) {
        if (typeof a.c === 'function') c.set(a.c(P.getX(i), P.getY(i), P.getZ(i)));
        pos.push(P.getX(i), P.getY(i), P.getZ(i));
        nor.push(N.getX(i), N.getY(i), N.getZ(i));
        col.push(c.r, c.g, c.b);
        uv.push(U ? U.getX(i) * k[0] : 0, U ? U.getY(i) * k[1] : 0);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
      else for (let i = 0; i < P.count; i++) idx.push(base + i);
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    out.setIndex(idx);
    return out;
  }

  function mesh(parts, mat = paint, shadow = true) {
    const o = new THREE.Mesh(bake(parts), mat);
    o.castShadow = shadow; o.receiveShadow = mat !== facePaint;
    return shadow ? outline(o) : o;
  }

  // ผิวโค้งต่อเนื่องจากหน้าตัดหลายวงตามแกน z: [z, y, ครึ่งกว้าง, ครึ่งสูง]
  function loft(st, seg = 14) {
    const p = [], ix = [], n = st.length;
    for (const [z, y, w, h] of st)
      for (let j = 0; j < seg; j++) {
        const t = j / seg * Math.PI * 2;
        p.push(Math.cos(t) * w, y + Math.sin(t) * h, z);
      }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * seg + j, b = i * seg + (j + 1) % seg;
        ix.push(a, b, a + seg, b, b + seg, a + seg);
      }
    for (const [ring, z] of [[0, 0], [n - 1, 1]]) {
      const c = p.length / 3;
      p.push(0, st[ring][1], st[ring][0]);
      for (let j = 0; j < seg; j++) {
        const a = ring * seg + j, b = ring * seg + (j + 1) % seg;
        z ? ix.push(a, b, c) : ix.push(b, a, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), seg);
  const ball = new THREE.SphereGeometry(1, 14, 10), box = new THREE.BoxGeometry(1, 1, 1), rod = new THREE.CylinderGeometry(1, 1, 1, 8);
  const tube = (pts, r, seg = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new V3(...a))), seg, r, 6);
  // แท่งจากจุด a ไป b
  function bar(a, b, r, c) {
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    return { g: rod, c, p: A.add(B).multiplyScalar(0.5).toArray(), r: [e.x, e.y, e.z], s: [r, L, r] };
  }

  /* ---------- ผ้าลายตาราง ---------- */
  const cloths = {};
  function plaid(base, dark, light) {
    const key = base + dark + light;
    if (cloths[key]) return cloths[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 64, 64);
    x.globalAlpha = 0.55; x.fillStyle = dark;
    x.fillRect(0, 6, 64, 20); x.fillRect(6, 0, 20, 64);
    x.globalAlpha = 0.8; x.fillStyle = light;
    x.fillRect(0, 44, 64, 5); x.fillRect(44, 0, 5, 64);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return cloths[key] = toon({ map: t });
  }
  const SHIRTS = [['#3f6fa8', '#1f3b66', '#e9eef2'], ['#5b9a8b', '#24564f', '#e6efe0'], ['#a8473f', '#5e1f22', '#f0ddc4'],
    ['#7d5c91', '#3f2b52', '#e5d9e6'], ['#5d8a4a', '#2c4a26', '#eee6b8'], ['#c9b48a', '#7a6138', '#f6efdc'], ['#41598f', '#41598f', '#4a6399']];
  const sash = () => plaid('#b8323a', '#f3e6d8', '#6b1420');

  /* ---------- คน (หันหน้าไป +z) ---------- */
  const UP = 0.3, FORE = 0.3;
  function person({ shirt = 0, skin = '#cf9263', pants = '#3a3f4a', hat = 'straw', hair = '#2b2320', sashOn = false, belly = 1, must = false, woman = false } = {}) {
    const g = new THREE.Group(), cloth = plaid(...SHIRTS[shirt % SHIRTS.length]);
    const torso = mesh([
      { g: lathe([[0.01, 0.76], [0.165, 0.76], [0.175 * belly, 0.86], [0.18 * belly, 1.0], [0.19, 1.18], [0.205, 1.3], [0.17, 1.4], [0.07, 1.45], [0.01, 1.45]], 16), s: [1.05, 1, 0.74], uv: [6, 4] },
    ], cloth);
    g.add(torso);
    if (sashOn) g.add(mesh([
      { g: new THREE.TorusGeometry(1, 0.1, 6, 30).scale(0.17, 0.33, 0.62).rotateY(Math.PI / 2).rotateZ(-0.62), p: [0.01, 1.15, 0], uv: [16, 2] },
      { g: box, p: [-0.2, 0.8, 0.03], r: [0, 0, -0.1], s: [0.045, 0.3, 0.13], uv: [1, 3] },
    ], sash()));

    const head = new THREE.Group(); head.position.y = 1.44; g.add(head);
    const parts = [
      { g: rod, c: skin, p: [0, 0.03, 0], s: [0.062, 0.14, 0.062] },
      { g: ball, c: skin, p: [0, 0.2, 0], s: [0.142, 0.168, 0.15] },
      { g: ball, c: skin, p: [0, 0.125, 0.035], s: [0.105, 0.085, 0.11] },
      { g: ball, c: skin, p: [0.143, 0.19, 0], s: [0.02, 0.04, 0.03] }, { g: ball, c: skin, p: [-0.143, 0.19, 0], s: [0.02, 0.04, 0.03] },
      { g: ball, c: hair, p: [0, 0.24, -0.045], s: [0.152, 0.15, 0.142] },
    ];
    // หน้าไม่มีเส้นขอบ ตาจะได้ไม่ดูเป็นแว่น
    const eyes = [{ g: ball, c: new THREE.Color(skin).multiplyScalar(0.8), p: [0, 0.18, 0.15], s: [0.024, 0.032, 0.026] }];
    for (const s of [1, -1]) eyes.push(
      { g: ball, c: '#fff8ee', p: [s * 0.055, 0.215, 0.131], s: [0.032, 0.03, 0.014] },
      { g: ball, c: '#1c1310', p: [s * 0.053, 0.214, 0.142], s: [0.016, 0.022, 0.008] });
    if (must) parts.push({ g: ball, c: hair, p: [0, 0.15, 0.143], s: [0.055, 0.012, 0.014] });
    if (woman) parts.push({ g: ball, c: hair, p: [0, 0.2, -0.16], s: [0.075, 0.08, 0.07] });
    const straw = (x, y, z) => (Math.floor(Math.hypot(x, z) * 60) % 2 ? '#e2bd72' : '#cfa557');
    if (hat === 'straw') parts.push(
      { g: lathe([[0.33, 0.265], [0.24, 0.27], [0.158, 0.285], [0.15, 0.35], [0.12, 0.395], [0.01, 0.405]], 22), c: straw },
      { g: lathe([[0.161, 0.285], [0.156, 0.32]], 22), c: '#7c2f24' });
    if (hat === 'ngop') parts.push({ g: lathe([[0.35, 0.22], [0.25, 0.3], [0.12, 0.4], [0.01, 0.445]], 22), c: straw });
    if (hat === 'cap') parts.push(
      { g: lathe([[0.16, 0.25], [0.155, 0.32], [0.1, 0.385], [0.01, 0.4]], 16), c: '#a5302b' },
      { g: ball, c: '#8c2622', p: [0, 0.262, 0.17], s: [0.11, 0.012, 0.1] });
    head.add(mesh(parts, facePaint), mesh(eyes, facePaint, false));
    const brows = [1, -1].map(s => {
      const b = mesh([{ g: box, c: hair, s: [0.058, 0.013, 0.014] }], paint, false);
      b.position.set(s * 0.055, 0.252, 0.142); b.userData.s = s; head.add(b); return b;
    });
    const mouth = mesh([{ g: tube([[-0.036, 0, 0], [0, -0.014, 0.01], [0.036, 0, 0]], 0.006, 8), c: '#5e2320' }], paint, false);
    mouth.position.set(0, 0.112, 0.143); head.add(mouth);

    const legs = [1, -1].map(s => {
      const l = mesh([
        { g: lathe([[0.05, -0.74], [0.07, -0.72], [0.074, -0.4], [0.092, -0.06], [0.085, 0.02], [0.01, 0.06]], 10), c: pants },
        { g: ball, c: skin, p: [0, -0.8, 0.045], s: [0.048, 0.035, 0.1] }, { g: box, c: '#3b2a1d', p: [0, -0.835, 0.045], s: [0.095, 0.02, 0.22] },
      ]);
      l.position.set(s * 0.092, 0.845, 0); g.add(l); return l;
    });

    const arm = s => {
      const up = new THREE.Group(), fore = new THREE.Group();
      up.position.set(s * 0.225, 1.345, 0);
      up.add(mesh([{ g: lathe([[0.052, -UP], [0.06, -0.15], [0.07, -0.02], [0.05, 0.05], [0.01, 0.065]], 10), uv: [2.4, 2] }], cloth));
      fore.position.y = -UP;
      fore.add(mesh([{ g: lathe([[0.058, -0.09], [0.055, 0.02], [0.01, 0.045]], 10), uv: [2.4, 1] }], cloth),
        mesh([{ g: lathe([[0.03, -FORE], [0.042, -0.12], [0.046, 0]], 8), c: skin },
          { g: ball, c: skin, p: [0, -FORE - 0.035, 0.005], s: [0.036, 0.058, 0.05] }, { g: ball, c: skin, p: [0, -FORE - 0.01, 0.045], s: [0.015, 0.035, 0.016] }]));
      up.add(fore); g.add(up);
      return { up, fore };
    };
    const L = arm(1), R = arm(-1);
    const o = { g, head, legs, L, R, phase: 0, mood: 0, brows, mouth };
    swing(o.L, 0, 0.15); swing(o.R, 0, 0.15); face(o, 0);
    return o;
  }

  function swing(a, x, bend, out = 0) { a.up.rotation.set(-x, 0, out); a.fore.rotation.set(-bend, 0, 0); }

  function walkPose(o, dt, speed) {
    o.phase += dt * (3 + speed * 2.6);
    const k = Math.min(1, speed / 1.6), s = Math.sin(o.phase) * 0.6 * k;
    o.legs[0].rotation.x = s; o.legs[1].rotation.x = -s;
    swing(o.L, s * 0.8, 0.2 + 0.25 * k, 0.06); swing(o.R, -s * 0.8, 0.2 + 0.25 * k, -0.06);
    o.g.position.y = Math.abs(Math.cos(o.phase)) * 0.025 * k;
  }

  // งอแขนให้มือไปถึงจุด t (พิกัดโลก)
  const a1 = new V3(), a2 = new V3(), a3 = new V3(), qa = new THREE.Quaternion();
  function reach(o, arm, t) {
    o.g.updateMatrixWorld();
    const s = arm.up.position, d = o.g.worldToLocal(a1.copy(t)).sub(s), reachL = FORE + 0.05;
    const L = Math.min(d.length(), UP + reachL - 0.005); d.normalize();
    const cos = Haggle.clamp((UP * UP + L * L - reachL * reachL) / (2 * UP * L), -1, 1), sin = Math.sqrt(1 - cos * cos);
    const pole = a2.set(Math.sign(s.x) * 0.35, -1, -0.2); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const elbow = a3.copy(d).multiplyScalar(cos * UP).addScaledVector(pole, sin * UP);
    arm.up.quaternion.setFromUnitVectors(DOWN, pole.copy(elbow).normalize());
    const f = d.multiplyScalar(L).sub(elbow).normalize();
    arm.fore.quaternion.copy(qa.copy(arm.up.quaternion).invert()).multiply(qa.setFromUnitVectors(DOWN, f));
  }

  function face(o, mood) {
    for (const b of o.brows) { b.rotation.z = b.userData.s * (mood < 0 ? -mood * 0.5 : -mood * 0.18); b.position.y = 0.25 + mood * 0.012; }
    o.mouth.scale.y = mood * 1.7 + (Math.abs(mood) < 0.1 ? 0.15 : 0);
  }

  // คนยืนประกอบฉาก: รวมเหลือสองชิ้นเพื่อให้มือถือไหว
  function extra(opt, x, z, ry, sink) {
    const o = person(opt);
    swing(o.L, 0.5, 1.5, -0.3); swing(o.R, 0.45, 1.5, 0.3);
    o.g.position.set(x, 0, z); o.g.rotation.y = ry; o.g.updateMatrixWorld(true);
    o.g.traverse(m => {
      if (!m.isMesh || m.material === ink) return;
      const g = m.geometry.applyMatrix4(m.matrixWorld);
      if (!sink.has(m.material)) sink.set(m.material, []);
      sink.get(m.material).push(g);
    });
  }
  function joinRaw(geos) {
    const n = { position: [], normal: [], color: [], uv: [] }, idx = [];
    for (const g of geos) {
      const base = n.position.length / 3;
      for (const k in n) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) n[k].push(a[i]); }
      for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    for (const k in n) out.setAttribute(k, new THREE.Float32BufferAttribute(n[k], k === 'uv' ? 2 : 3));
    out.setIndex(idx);
    return out;
  }

  /* ---------- วัวและควาย (หันหน้าไป +z) ---------- */
  const COATS = {
    native: ['#a9552a', '#c98a55', '#6d3218'], brahman: ['#b8622c', '#d79a62', '#7e3a18'],
    charolais: ['#ead9b8', '#f6ecd6', '#cdb48a'], buffalo: ['#4b474b', '#6d666a', '#302d31'],
  };
  const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Haggle.clamp(t, 0, 1));
  function cow({ breed, w }) {
    const [main, light, dark] = COATS[breed], buf = breed === 'buffalo', bra = breed === 'brahman';
    const g = new THREE.Group(), fat = Haggle.clamp(0.86 + (w - 200) / 1100, 0.84, 1.24);
    const coat = (x, y, z) => y < 0.8 ? lerpC(main, light, 0.8) : y > 1.33 ? lerpC(main, dark, 0.45) : main;
    const body = [
      { g: loft([[-1.0, 1.17, 0.06, 0.08], [-0.95, 1.14, 0.18, 0.18], [-0.8, 1.1, 0.29 * fat, 0.28], [-0.55, 1.05, 0.34 * fat, 0.34], [-0.2, 0.99, 0.355 * fat, 0.37 * fat],
        [0.15, 0.97, 0.37 * fat, 0.385 * fat], [0.45, 1.0, 0.34 * fat, 0.38], [0.72, 1.07, 0.27, 0.35], [0.92, 1.17, 0.19, 0.27], [1.1, 1.3, 0.145, 0.2], [1.26, 1.41, 0.12, 0.155], [1.34, 1.46, 0.08, 0.1]], 18), c: coat },
      { g: ball, c: coat, p: [0, 0.99, -0.68], s: [0.33 * fat, 0.33, 0.24] },
      { g: ball, c: coat, p: [0.17, 1.0, 0.62], s: [0.16, 0.3, 0.2] }, { g: ball, c: coat, p: [-0.17, 1.0, 0.62], s: [0.16, 0.3, 0.2] },
    ];
    if (!buf) body.push(
      { g: ball, c: lerpC(main, dark, 0.45), p: [0, bra ? 1.36 : 1.4, 0.53], r: [-0.25, 0, 0], s: bra ? [0.13, 0.2, 0.27] : [0.09, 0.1, 0.18] },
      { g: ball, c: coat, p: [0, 0.94, 0.9], r: [0.75, 0, 0], s: [0.03, 0.34, bra ? 0.17 : 0.1] });
    g.add(mesh(body));

    const head = new THREE.Group(); head.position.set(0, 1.47, 1.26); g.add(head);
    const muzzle = buf ? '#5a5356' : breed === 'charolais' ? '#d9a08e' : '#4a2a20';
    const hp = [
      { g: loft([[-0.1, 0, 0.07, 0.09], [-0.03, 0.01, 0.12, 0.135], [0.1, 0, 0.13, 0.135], [0.24, -0.015, 0.105, 0.11], [0.4, -0.03, 0.078, 0.082], [0.5, -0.035, 0.085, 0.078], [0.56, -0.04, 0.06, 0.05]], 14),
        c: (x, y, z) => z > 0.44 ? muzzle : main },
      { g: ball, c: '#1d1412', p: [0.042, -0.02, 0.555], s: [0.016, 0.014, 0.01] }, { g: ball, c: '#1d1412', p: [-0.042, -0.02, 0.555], s: [0.016, 0.014, 0.01] },
    ];
    for (const s of [1, -1]) {
      hp.push({ g: ball, c: '#fff4e2', p: [s * 0.108, 0.035, 0.14], s: [0.02, 0.028, 0.032] }, { g: ball, c: '#1a100c', p: [s * 0.119, 0.035, 0.146], s: [0.014, 0.022, 0.024] });
      hp.push({ g: ball, c: buf ? dark : light, p: [s * (bra ? 0.18 : 0.21), bra ? -0.08 : 0.02, -0.02], r: [0, s * 0.4, s * (bra ? -1.05 : -0.3)], s: [bra ? 0.17 : 0.12, 0.05, 0.03] });
      hp.push({ g: buf ? tube([[s * 0.08, 0.1, 0], [s * 0.28, 0.13, -0.08], [s * 0.42, 0.2, -0.3], [s * 0.36, 0.3, -0.5]], 0.036)
        : tube([[s * 0.07, 0.1, 0], [s * 0.15, 0.17, 0], [s * 0.18, 0.27, 0.02]], 0.022, 6), c: buf ? '#2d2a2b' : '#d8c6a0' });
    }
    hp.push({ g: new THREE.TorusGeometry(0.098, 0.011, 5, 18), c: '#e8d9a8', p: [0, -0.02, 0.33] }, { g: new THREE.TorusGeometry(0.135, 0.011, 5, 18), c: '#e8d9a8', p: [0, 0, 0.0] });
    const hm = mesh(hp); hm.rotation.x = 0.55; head.add(hm);

    const legs = [[0.17, 0.66, 0], [-0.17, 0.66, 0], [0.19, -0.7, 1], [-0.19, -0.7, 1]].map(([x, z, rear]) => {
      const l = mesh([
        { g: lathe([[0.062, -0.9], [0.066, -0.88], [0.052, -0.8]], 9), c: '#2a1c16' },
        { g: lathe([[0.046, -0.81], [0.04, -0.7], [0.04, -0.55], [0.06, -0.46], [0.062, -0.38], [0.085, -0.2], [0.13, 0], [0.01, 0.12]], 10), c: (a, y) => y < -0.42 ? (buf || breed === 'charolais' ? light : dark) : main },
        ...(rear ? [{ g: ball, c: main, p: [0, -0.02, -0.02], s: [0.12, 0.27, 0.19] }] : []),
      ]);
      l.position.set(x, 0.9, z); g.add(l); return l;
    });
    const tail = mesh([{ g: tube([[0, 0, 0], [0, -0.12, -0.07], [0, -0.45, -0.08], [0, -0.65, -0.07]], 0.02), c: main }, { g: ball, c: dark, p: [0, -0.72, -0.07], s: [0.04, 0.11, 0.04] }]);
    tail.position.set(0, 1.2, -0.97); g.add(tail);
    const o = { g, head, legs, tail, phase: Math.random() * 9, t: Math.random() * 9 };
    resize(o, w, breed);
    return o;
  }
  function resize(o, w, breed) { o.g.scale.setScalar((breed === 'buffalo' ? 1.02 : 1) * Math.cbrt(w / 440)); }
  function cowPose(o, dt, speed) {
    o.t += dt; o.phase += dt * speed * 3.4;
    const k = Math.min(1, speed) * 0.42;
    [0, Math.PI, Math.PI * 0.6, Math.PI * 1.6].forEach((p, i) => { o.legs[i].rotation.x = Math.sin(o.phase + p) * k; });
    o.tail.rotation.z = Math.sin(o.t * 1.7) * 0.35; o.tail.rotation.x = 0.1;
    o.head.rotation.x = Math.sin(o.t * 0.9) * 0.06 + Math.sin(o.phase * 2) * 0.04 * k;
    o.head.rotation.y = Math.sin(o.t * 0.37) * 0.22;
  }
  const muzzleAt = (o, out) => o.head.localToWorld(out.set(0, -0.2, 0.3));

  function dispose(o) { o.traverse(m => m.isMesh && m.geometry.dispose()); o.removeFromParent(); }
  return { paint, facePaint, toon, ink, outline, bake, mesh, loft, lathe, tube, bar, ball, box, rod, person, extra, joinRaw, swing, walkPose, reach, face, cow, resize, cowPose, muzzleAt, dispose, plaid };
})();
