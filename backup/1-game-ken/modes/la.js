'use strict';
/* ล่าผีในตำนาน: สู้หัวหน้าผีสามตน ชนะแล้วได้พลังของมันไปใช้ในคืนผีแตกดง */
(() => {
const N = NH, { T, PI, cl, mix, rr, G, SFX } = N, X = MO;
N.MAPS.laa = { b: .16, f: 5, w: 40, B: { z: 0, r: 17 }, like: 'dong', gn: 700, gi: 1, bn: 0, pal: ['#625f58', '#514e48', '#474f3c', '#3f4636'], rk: [[-11, -8, 1.3, 1], [12, 5, 1.5, 1.1], [8, -13, 1.2, .9]],
  mk(at) { const { PR, SP } = N; PR.san(at(0, -15), -15, 0); for (const [x, z] of [[-9, 9], [10, -5], [-13, -2], [5, 13], [-4, -13], [13, 10]]) { SP.at(at(x, z), z, x); SP.add(new T.ConeGeometry(.75, .8, 9), '#7a5a40', [0, .3, 0]); SP.box(.1, 1.2, .1, '#4a3222', [0, .8, -.5]); SP.box(.5, .1, .06, '#4a3222', [0, 1.15, -.5]) } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = Math.sin(a) * 15.5, z = Math.cos(a) * 15.5; SP.at(at(x, z), z); SP.cyl(.06, .08, 1.5, '#4a3222', [0, .75, 0]); SP.add(new T.SphereGeometry(.13, 8, 6), '#ffb14a', [0, 1.6, 0], [0, 0, 0], [1, 1.7, 1], 1) } } };
const BOSS = {
  pob: { n: 'ปอบเสือหาญ', s: 'ไวและหายตัวได้ แพ้แสงบั้งไฟ', pw: 'เล็บปอบ', c: 'claw' },
  kra: { n: 'กระสือแม่นาง', s: 'ลอยวนแล้วพุ่งใส่ พุ่งพลาดจะหมดแรง', pw: 'ไส้กระสือ', c: 'gut' },
  pre: { n: 'เปรตวัดร้าง', s: 'สูงเท่าต้นตาล กระทืบพื้นกับกรีดร้อง', pw: 'ตีนเปรต', c: 'foot' } };
const ICON = { pob: '<path d="M6 36Q8 14 18 4q-2 16-5 32zM17 36Q19 14 29 4q-2 16-5 32zM28 36Q30 18 38 10q-1 14-4 26z" fill="#ff8a7a"/>', kra: '<circle cx="20" cy="12" r="9" fill="#e8c49a"/><path d="M17 20q-6 8 1 12t2 7M23 20q6 8-1 12" stroke="#ff4a2e" stroke-width="4" fill="none"/>', pre: '<path d="M14 2h12v18q10 4 12 14H10q-4-8 4-14z" fill="#8a9a86"/>' };
/* ร่างผีตัวใหญ่: รูปเดียวกับในคืนผีแตกดง ขยับด้วยการยืด หด และเอน */
const bodyOf = (k, s, glow) => { const g = X.ghost(k), m = N.toon({ rim: 3 }); m.emissive.set(glow); const o = new T.Group(), q = new T.Mesh(g, m); q.castShadow = true; q.add(new T.Mesh(g, N.LINE2)); q.scale.setScalar(s); o.add(q); return { o, q, m } };
const ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const turn = (e, a, k) => e.a += cl(N.wrap(a - e.a), -k, k);
const base = (e, dt, w) => { e.t = (e.t || 0) + dt; e.fl = Math.max(0, e.fl - dt * 5); w.m.emissive.copy(w.em).lerp(WHITE, e.fl * .28); const f = Math.exp(-6 * dt); e.x += e.vx * dt; e.z += e.vz * dt; e.vx *= f; e.vz *= f; const q = Math.hypot(e.x, e.z); if (q > 16) { e.x *= 16 / q; e.z *= 16 / q } };
const WHITE = new T.Color('#fff');
const gone = (e, dt, w, h) => { e.dt = (e.dt || 0) + dt; w.o.scale.set(1 + e.dt * .5, Math.max(.05, 1 - e.dt * .9), 1 + e.dt * .5); w.o.rotation.z = Math.sin(e.dt * 40) * .1; N.puffs(e.x, rr(.3, h), e.z, 2, { s: .9, a: .6, c: [.5, .8, .7], u: 2 }); if (e.dt > 1.1) e.gone = 1 };

const kra = m => {
  const w = bodyOf('kra', 1.7, '#3a0a02'), [x, z] = N.at(0, -9); w.em = w.m.emissive.clone();
  return N.thing(w.o, x, z, { hp: 1350, n: 'กระสือแม่นาง', lv: 33, s: 1.2 }, (e, dt) => {
    const P = N.P; base(e, dt, w); if (e.dead) return gone(e, dt, w, 2.4); const d = N.D2(e, P), ap = ang(e, P), hot = e.hp < e.mx * .5; e.cd = (e.cd ?? 1.6) - dt; let y = 1.1 + Math.sin(e.t * 2.4) * .25, tilt = 0;
    if (hot && !e.p2) { e.p2 = 1; N.toast('ไส้มันลุกเป็นไฟแล้ว!', 2); SFX.gong(); N.shake(.4) }
    if (e.stu > 0) { e.stu -= dt; y = .1; tilt = .7; if (Math.random() < dt * 8) N.pop(e.x, 2.4, e.z, 'แฮ่ก...', '#cfe3ee') }
    else if (e.md === 'w') { e.wind = e.tm -= dt; turn(e, ap, dt * 5); y = 2; tilt = -.5; if (e.tm < .28 && !e.gl) { e.gl = 1; N.vfx(3, e.x, 3, e.z, 1.2, .3, '#ffef9a', .4); SFX.glint() } if (e.tm <= 0) { e.md = 'c'; e.tm = .75; e.hh = 0; SFX.dodge() } }
    else if (e.md === 'c') { e.tm -= dt; tilt = .9; y = .5; e.x += Math.sin(e.a) * 17 * dt; e.z += Math.cos(e.a) * 17 * dt; N.fire.add({ x: e.x + rr(-.4, .4), y: rr(.5, 1.6), z: e.z + rr(-.4, .4), vx: 0, vy: .5, vz: 0, s0: .9, s1: .2, a: .8, life: .5, c: [1, .5, .2], c2: [.8, .05, .02] }); if (d < 1.6 && !e.hh) { e.hh = 1; N.hurtP(17, e.a, 9) } if (e.tm <= 0) { e.md = ''; e.wind = 0; e.n = (e.n || 0) + 1; if (e.n < (hot ? 3 : 2) && !e.hh) { e.md = 'w'; e.tm = .5; e.gl = 0 } else { e.stu = e.hh ? .5 : 2.3; e.n = 0; e.cd = 1.6 } } }
    else { turn(e, ap, dt * 4); const q = 6.2, k = d > q ? 1 : -1; e.sd = e.sd || 1; if (Math.random() < dt * .3) e.sd *= -1; e.x += (Math.sin(ap) * k * Math.min(1, Math.abs(d - q)) * 4 + Math.cos(ap) * e.sd * 3.4) * dt; e.z += (Math.cos(ap) * k * Math.min(1, Math.abs(d - q)) * 4 - Math.sin(ap) * e.sd * 3.4) * dt;
      if (e.cd < 0 && !P.dead) { if (Math.random() < .6) { e.md = 'w'; e.tm = .85; e.gl = 0; SFX.gong() } else { e.cd = 2.6; N.pop(e.x, 3.6, e.z, 'ไส้ฟาด!', '#ff9a7a'); for (let i = 0; i < (hot ? 5 : 3); i++) { const a = i ? rr(0, 6.28) : 0, r = i ? rr(2, 4.5) : 0, tx = P.x + Math.sin(a) * r, tz = P.z + Math.cos(a) * r, T0 = 1 + i * .16; N.mark(tx, tz, 1.9, T0); N.later(T0, () => { if (e.dead) return; N.boom(tx, tz, 1.9, 13, 1) }) } } } }
    if (hot && !(e.stu > 0) && Math.random() < dt * 20) N.fire.add({ x: e.x + rr(-.3, .3), y: rr(1.4, 2.2), z: e.z, vx: 0, vy: 1, vz: 0, s0: .5, s1: .1, a: .7, life: .5, c: [1, .6, .2], c2: [.8, .1, .02] });
    e.y9 = mix(e.y9 ?? y, y, Math.min(1, dt * 6)); e.tl = mix(e.tl || 0, tilt, Math.min(1, dt * 8)); w.o.position.set(e.x, N.hgt(e.x, e.z) + e.y9 - 1, e.z); w.o.rotation.set(e.tl, e.a, Math.sin(e.t * 3) * .08, 'YXZ');
  }, { bs: 1 });
};
const pre = m => {
  const w = bodyOf('pre', 1.55, '#040604'), [x, z] = N.at(0, -9); w.em = w.m.emissive.clone();
  return N.thing(w.o, x, z, { hp: 1750, n: 'เปรตวัดร้าง', lv: 40, s: 1.6 }, (e, dt) => {
    const P = N.P; base(e, dt, w); if (e.dead) return gone(e, dt, w, 6); const d = N.D2(e, P), ap = ang(e, P), hot = e.hp < e.mx * .5; e.cd = (e.cd ?? 1.6) - dt; let sp = 0, hop = 0, sx = 1, sy = 1, tilt = 0;
    if (hot && !e.p2) { e.p2 = 1; N.toast('เปรตโมโหแล้ว!', 2); SFX.gong() }
    if (e.stu > 0) { e.stu -= dt; tilt = .35; sy = .9 }
    else if (e.md === 'st') { e.wind = e.tm -= dt; hop = Math.sin(cl(1 - e.tm / e.T0, 0, 1) * PI) * 4.5; const k = Math.min(1, dt * 3.4); e.x += (e.h.x - e.x) * k; e.z += (e.h.z - e.z) * k; if (e.tm <= 0) { const { x, z } = e.h; SFX.boom(); N.shake(.8); N.vfx(2, x, N.hgt(x, z) + .1, z, 4.6, .5, '#ffd9a0'); N.puffs(x, .2, z, 26, { s: 1, v: 6, w: 3 }); if (N.D2(P, e.h) < 3) N.hurtP(22, ang(e.h, P), 11); e.n = (e.n || 0) + 1; if (e.n < (hot ? 3 : 1)) stomp(e, .85); else { e.n = 0; e.md = ''; e.wind = 0; e.stu = 1.9; e.cd = 1.4 } } }
    else if (e.md === 'cry') { e.wind = e.tm -= dt; sy = 1.08; sx = 1 + Math.sin(e.t * 50) * .03; if (e.tm <= 0) { e.md = 'ring'; e.r = 1; e.hh = 0; SFX.moo(); N.smp && N.ok() && N.smp(N.MX, N.MX.a, N.MX.wo, N.ac.currentTime + .02, 3.1, .3, 1, 0); N.FX.ln = .8; N.shake(.6) } }
    else if (e.md === 'ring') { const r0 = e.r; e.r += dt * 11; if ((e.vt = (e.vt || 0) - dt) < 0) { e.vt = .09; N.vfx(2, e.x, N.hgt(e.x, e.z) + .15, e.z, e.r * 1.02, .16, '#d8ffb0') } if (!e.hh && d > r0 - .5 && d < e.r + .3) { if (P.inv > 0) { e.hh = 1; N.pop(P.x, 2.4, P.z, 'กลิ้งลอดเสียง!', '#8fe0ff') } else { e.hh = 1; N.hurtP(15, ap, 7) } } if (e.r > 14) { e.md = ''; e.wind = 0; e.cd = hot ? .6 : 1.3 } }
    else { turn(e, ap, dt * 3); if (d > 3.4) sp = hot ? 3 : 2.2; if (e.cd < 0 && !P.dead) { if (Math.random() < .58) stomp(e, 1.2); else { e.md = 'cry'; e.tm = 1.05; N.toast('มันจะกรีดร้อง!', 1.2, 'กลิ้งหลบตอนคลื่นมาถึงตัว'); SFX.glint() } } }
    e.x += Math.sin(e.a) * sp * dt; e.z += Math.cos(e.a) * sp * dt; if (d < 1.5 && d > .01) { P.x += (P.x - e.x) / d * (1.5 - d); P.z += (P.z - e.z) / d * (1.5 - d) } e.ph = (e.ph || 0) + dt * sp * 1.6; e.tl = mix(e.tl || 0, tilt, Math.min(1, dt * 7));
    w.o.scale.set(sx, sy, sx); w.o.position.set(e.x, N.hgt(e.x, e.z) + hop + Math.abs(Math.sin(e.ph)) * .16, e.z); w.o.rotation.set(e.tl, e.a, Math.sin(e.ph) * .07, 'YXZ');
  }, { bs: 1 });
  function stomp(e, t) { const P = N.P; e.md = 'st'; e.tm = e.T0 = t; e.h = { x: P.x, z: P.z }; N.mark(P.x, P.z, 3, t) }
};
const pob = m => { const e = N.spawn('pob', 0, { at: [0, -8] }); e.hp = e.mx = 1500; m.tick = () => { if (e.hp < e.mx * .5 && !e.p2 && !e.dead) { e.p2 = 1; N.toast('แยกร่าง!', 1.8, 'ร่างจริงมีเงา ร่างลวงฟันทีเดียวหาย'); for (let i = 0; i < 3; i++) N.later(i * .3, () => { const f = N.spawn('fake', i); f.hp = f.mx = 24 }) } }; return e };
const MK = { pob, kra, pre };

X.add('la', { n: 'ล่าผีในตำนาน', s: 'ล้มผีหัวหน้าสามตน แล้วยึดพลังมาใช้', how: 'เลือกผีที่จะล่า แล้วสู้เต็มรูปแบบ\nวงแดงบนพื้นคือจุดที่จะโดน กลิ้งหลบให้ทัน\nชนะแล้วได้พลังของผีตนนั้นไปใช้ในคืนผีแตกดง',
  map: 'laa', mood: 'night', p: [0, 9], btn: 'ADEKRFY', cls: 'nomap', th: 'boss', unit: v => v + ' คะแนน',
  /* กล้องล็อกหัวหน้าผี ถอยไกลขึ้นตามความสูงของมัน */
  cam(dt, m) { const P = N.P, e = m.e, tall = N.W < N.H, big = m.k === 'pre' ? 1 : 0, live = e && !e.gone; if (live) N.yaw += N.wrap(ang(e, P) - N.yaw) * Math.min(1, dt * 3); const y = N.yaw, d = live ? N.D2(e, P) : 6, r = (big ? 8.5 : 6.2) * (tall ? 1.12 : 1), k = 1 - Math.exp(-8 * dt), g = N.hgt(P.x, P.z), f = live ? Math.min(.45, 2.6 / Math.max(2, d)) : 0; m.ce = m.ce || new T.Vector3(P.x + Math.sin(y) * r, g + 4, P.z + Math.cos(y) * r); m.ce.lerp(N.V(P.x + Math.sin(y) * r, Math.max(g, N.hgt(P.x + Math.sin(y) * r, P.z + Math.cos(y) * r)) + (big ? 3.4 : 2.9), P.z + Math.cos(y) * r), k); m.cl = m.cl || N.V(P.x, g + 1.4, P.z); m.cl.lerp(N.V(live ? mix(P.x, e.x, f) : P.x, g + (big ? 2.6 : 1.3), live ? mix(P.z, e.z, f) : P.z), k); N.cam.position.copy(m.ce); N.cam.lookAt(m.cl); N.setFov(tall ? 62 : 54) },
  start(m) { N.lamp.intensity = 6; N.P.rage = 60 },
  async flow(m) {
    const P = N.P, ks = Object.keys(BOSS), k = m.o.seed ? X.one(ks) : ks[await X.pickPw('จะล่าตัวไหน', ks.map(k => ({ n: BOSS[k].n, s: `${BOSS[k].s} ได้พลัง "${BOSS[k].pw}"`, i: ICON[k], l: X.D.pw[k] ? 'ล่าแล้ว' : '' })))]; if (X.run !== m) return; N.playOn(); N.btns('ADEKRFY'); m.k = k; N.goal('ล่าผีในตำนาน', () => `${BOSS[k].n} · ใช้ไป ${Math.floor(m.f || 0)} วินาที`); N.toast(BOSS[k].n, 2.4, BOSS[k].s); SFX.gong(); m.e = MK[k](m); m.f = 0;
  },
  up(dt, m) { if (!m.e) return; m.f += dt; m.tick && m.tick(); if (m.e.dead && !m.w) { m.w = 1; const P = N.P, nw = !X.D.pw[m.k]; for (const e of G.en) if (e !== m.e && !e.dead) { e.gone = 1; N.puffs(e.x, 1, e.z, 12, { s: .5 }) } X.D.pw[m.k] = 1; m.score = Math.max(100, Math.round(2000 - m.f * 8 + P.hp * 5)); m.coin += nw ? 150 : 70; m.winT = 'ล่าสำเร็จ!'; N.later(2.6, () => X.end(1, nw ? `ได้พลัง "${BOSS[m.k].pw}" ไว้ใช้ในคืนผีแตกดง` : `ล้ม${BOSS[m.k].n}ได้อีกครั้ง`)) } } });
})();
