'use strict';
/* แกนกลางของโหมดเสริม: กระเป๋าเงิน ของอัปเกรด การเข้าออกโหมด และเครื่องมือที่ทุกโหมดใช้
   โหมดหนึ่ง = MO.add(id,{n,s,how,map,mood,p,btn,cls,joy,cam,th,start,up,off}) อยู่ไฟล์ละโหมด
   ของเอนจินทั้งหมดอยู่ใน NH (ส่งออกไว้ท้าย fight.html) */
self.MO = (() => {
const N = self.NH, { T, $, V, PI, cl, mix, rr, G, SFX } = N;

/* ---------- เซฟของหมู่บ้าน แยกจากเซฟเนื้อเรื่อง ---------- */
const KEY = 'naihoi-vil';
const D0 = () => ({ v: 1, coin: 0, best: {}, n: {}, up: {}, pw: {}, book: {}, day: {}, chon: 0, nak: 0 });
let D = D0();
try { D = { ...D0(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)) } catch (e) {} };

/* ---------- สุ่มแบบกำหนดเมล็ดได้ (โหมดท้าเพื่อนต้องออกเหมือนกันทุกเครื่อง) ---------- */
let seed = 0, run = null;
const r = () => { if (!seed) return Math.random(); seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const rnd = (a, b) => a + r() * (b - a), one = l => l[Math.floor(r() * l.length)];
const shuffle = l => { const a = [...l]; for (let i = a.length; i > 1;) { const j = Math.floor(r() * i--);[a[i], a[j]] = [a[j], a[i]] } return a };

/* ---------- ของอัปเกรดที่ใช้ร่วมกันทุกโหมด ---------- */
const UP = {
  hp: { g: 'เคน', n: 'กายแกร่ง', d: 'เลือดเพิ่ม 15 ต่อขั้น', c: 60, m: 6 },
  dmg: { g: 'เคน', n: 'คมดาบ', d: 'ตีแรงขึ้น 8% ต่อขั้น', c: 70, m: 6 },
  spd: { g: 'เคน', n: 'ตีนไว', d: 'วิ่งเร็วขึ้น 4% ต่อขั้น', c: 60, m: 5 },
  tu1: { g: 'บักตู้', n: 'คอหนา', d: 'ชนแรงขึ้น ใช้ในควายแตกฝูงและควายชน', c: 60, m: 6 },
  tu2: { g: 'บักตู้', n: 'ปอดใหญ่', d: 'วิ่งและยันได้นานขึ้น', c: 60, m: 6 },
  tu3: { g: 'บักตู้', n: 'ตาไว', d: 'จังหวะสวนกว้างขึ้น เลี้ยวคล่องขึ้น', c: 60, m: 5 },
  rk1: { g: 'บั้งไฟ', n: 'ดินปืนสูตรลับ', d: 'พุ่งได้นานขึ้น', c: 50, m: 8 },
  rk2: { g: 'บั้งไฟ', n: 'หางยาว', d: 'เลี้ยวไวขึ้น', c: 45, m: 5 },
  rk3: { g: 'บั้งไฟ', n: 'ลำไผ่หนา', d: 'ทนชนเพิ่มอีก 1 ครั้งต่อขั้น', c: 70, m: 4 },
  vil: { g: 'หมู่บ้าน', n: 'แต่งหมู่บ้าน', d: 'บ้านเมืองครึกครื้นขึ้น ได้เงินทุกโหมดเพิ่ม 10% ต่อขั้น', c: 120, m: 5 },
};
/* ด่านท้าเพื่อนไม่นับของอัปเกรด ทุกเครื่องจะได้เท่ากัน */
const lv = k => run && run.o && run.o.seed ? 0 : D.up[k] || 0, cost = k => Math.round(UP[k].c * 1.55 ** lv(k) / 5) * 5;
const buy = k => { const c = cost(k); if (D.coin < c || lv(k) >= UP[k].m) return false; D.coin -= c; D.up[k] = lv(k) + 1; save(); SFX.coin(); return true };

/* ---------- วาดของซ้ำๆ จำนวนมากในครั้งเดียว ---------- */
/* รวมชิ้นรูปทรงเป็นชิ้นเดียว: [รูปทรง,สี,ตำแหน่ง,มุม,สเกล,ความหนาเส้น] แบบเดียวกับ wm ของเกมหลัก */
const geo = l => { const o = new T.Object3D(); return N.dye(N.join(l.map(([g, c, p = [0, 0, 0], q, s, w]) => { o.position.set(...p); o.rotation.set(...(q || [0, 0, 0])); o.scale.set(...(s || [1, 1, 1])); o.updateMatrix(); return { g: g.clone().applyMatrix4(o.matrix), c, w } }))) };
const _o = new T.Object3D(), _c = new T.Color();
class Inst {
  constructor(g, n, o = {}) {
    this.n = n; this.i = 0;
    const m = o.mat || N.toon({ rim: o.rim ?? 1 }); if (o.glow) m.emissive.set(o.glow);
    this.m = new T.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.m.castShadow = !!o.sh; this.m.receiveShadow = !o.glow; this.m.count = 0;
    if (o.tint) { this.m.setColorAt(0, _c.set('#fff')); this.tint = 1 }
    N.sc.add(this.m);
    if (o.line !== 0) { this.l = new T.InstancedMesh(g, o.lmat || N.LINE2, n); this.l.instanceMatrix = this.m.instanceMatrix; this.l.frustumCulled = false; this.l.count = 0; N.sc.add(this.l) }
    bag.push(this);
  }
  put(x, y, z, ry = 0, s = 1, rx = 0, rz = 0, col) {
    if (this.i >= this.n) return; _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz, 'YXZ'); s.length ? _o.scale.set(...s) : _o.scale.setScalar(s); _o.updateMatrix(); this.m.setMatrixAt(this.i, _o.matrix);
    if (this.tint) this.m.setColorAt(this.i, _c.set(col || '#ffffff')); this.i++;
  }
  done() { this.m.count = this.i; if (this.l) this.l.count = N.Q > 0 ? this.i : 0; this.m.instanceMatrix.needsUpdate = true; if (this.tint) this.m.instanceColor.needsUpdate = true; this.i = 0 }
  free() { N.sc.remove(this.m); this.m.dispose(); this.m.geometry.dispose(); if (this.l) { N.sc.remove(this.l); this.l.dispose() } }
}
/* ของที่ต้องเก็บกวาดตอนออกจากโหมด */
let bag = [], els = [];
const own = o => { N.sc.add(o); bag.push({ free: () => N.sc.remove(o) }); return o };
const sweep = () => { for (const b of bag) b.free(); bag = []; for (const e of els) e.remove(); els = []; tags = [] };
/* เงากลมใต้ตัว */
const blobs = n => new Inst(blobs.g = blobs.g || new T.CircleGeometry(1, 16).rotateX(-PI / 2), n, { mat: blobs.m = blobs.m || new T.MeshBasicMaterial({ color: '#120a06', transparent: true, opacity: .34, depthWrite: false }), line: 0 });

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const css = document.createElement('style');
css.textContent = `
#game.nomap #map,#game.nomap #me{display:none}#game.nome #me{display:none}
#game.nostick #stick{display:none}#game.nofoe #foe{display:none}
#mo{position:absolute;inset:0;pointer-events:none}#game.talk #mo .run,#game.pn #mo .run{visibility:hidden}
#mo .btn{position:absolute;width:84px;height:84px;border-radius:50%;border:2px solid var(--gold);background:var(--dark);pointer-events:auto;font:700 18px/1.15 Sarabun,sans-serif;padding:0;overflow:hidden;touch-action:none}
#mo .btn u{position:absolute;inset:0;background:#000a;transform-origin:50% 100%;transform:scaleY(0)}#mo .btn.on{background:#7a2a20}#mo .btn.full{background:#a36a12;border-color:#fff}
#mo .tag{position:absolute;left:0;top:0;padding:2px 11px;border-radius:14px;border:1.5px solid var(--gold);background:#2b1a0fe6;font:600 14px/1.5 Sarabun,sans-serif;white-space:nowrap}#mo .tag.hot{background:var(--red);border-color:#fff}
#mo .meter{position:absolute;left:50%;transform:translateX(-50%);width:min(330px,80vw);text-align:center;font-weight:700;font-size:17px;text-shadow:0 1px 4px #000,0 0 8px #000}
#mo .meter div{position:relative;height:18px;margin-top:4px;border:2px solid var(--gold);border-radius:10px;background:#1a120cdd;overflow:hidden}#mo .meter i{position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(#ffe07a,#e08a2a)}
#mo .meter b{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #1a120c}#mo .meter em{position:absolute;top:0;bottom:0;background:#5fbf62}
#mo .big{position:absolute;left:50%;transform:translateX(-50%);font:400 40px/1.15 Chonburi,serif;color:#ffe07a;text-shadow:0 2px 0 #7a1d12,0 4px 8px #000;text-align:center;white-space:nowrap}
#mo canvas{position:absolute;left:0;bottom:0;width:100%}
#pw{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:10px;padding:14px;background:#120a06c4;overflow:auto}#pw[hidden]{display:none}
#pw h2{font-size:28px;color:#ffe07a;text-shadow:0 2px 0 #7a1d12}#pw .row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:760px}
#pw button{display:grid;grid-template-columns:54px 1fr;gap:0 12px;align-items:center;width:min(352px,88vw);min-height:88px;padding:10px 14px 10px 10px;text-align:left;border:2px solid var(--gold);border-radius:10px;background:#2b1a0f;touch-action:manipulation}
#pw svg{grid-row:span 2;width:54px;height:54px;padding:7px;border-radius:50%;background:#120a06;border:1.5px solid #8a6a3c}#pw b{font-size:19px;line-height:1.3;align-self:end}#pw b i{font-style:normal;font-size:14px;color:#ffd27a;margin-left:6px}#pw small{font-size:15px;line-height:1.35;color:#ffe9c4;align-self:start}#pw button.evo{background:#7a2a20;border-color:#fff}
#over.list{background:#160c06f0;place-content:start center;padding-top:20px}#over.list h1{font-size:34px}#over.list #mnu{width:min(420px,92vw)}#over.list #mnu button{text-align:left;font-size:18px;white-space:pre-line;line-height:1.35;background:#2b1a0f}#over.list #mnu button:last-child{text-align:center;background:var(--red)}#over.list #mnu button:disabled{opacity:.5}#over.list #otx{font-size:16px}
#over.fin{background:linear-gradient(#1a0e06b0,#1a0e06e8)}#over.fin #otx{font-size:19px;line-height:1.6}
#mo input{pointer-events:auto}
@media(max-height:460px){#mo .meter{width:min(300px,38vw);font-size:14px}#mo .meter.mt{top:12px!important;bottom:auto!important}#mo .meter.mb{bottom:var(--b)!important}#mo .big{font-size:30px!important}#mo .btn{width:72px;height:72px;font-size:16px}#pw .row{flex-wrap:nowrap}#pw button{width:auto;flex:1;grid-template-columns:44px 1fr}#pw svg{width:44px;height:44px}#pw h2{font-size:22px}}`;
document.head.append(css);
const layer = document.createElement('div'); layer.id = 'mo'; $('btn').after(layer);
const pw = document.createElement('div'); pw.id = 'pw'; pw.hidden = true; $('over').before(pw);
const el = (tag, cls, txt = '', st = {}) => { const e = document.createElement(tag); e.className = cls; if (txt) e.textContent = txt; Object.assign(e.style, st); layer.append(e); els.push(e); return e };
/* ปุ่มกลมของโหมด: คืน {el, cd(0..1), label} กดค้างดูจาก .held */
const btn = (txt, st, fn) => {
  const e = el('button', 'btn run', '', st), u = document.createElement('u'), s = document.createElement('span'); s.textContent = txt; s.style.position = 'relative'; e.append(u, s); const o = { el: e, held: 0, cd: k => u.style.transform = `scaleY(${cl(k, 0, 1)})`, label: t => { if (s.textContent !== t) s.textContent = t } };
  e.addEventListener('pointerdown', ev => { ev.preventDefault(); if (G.st !== 'run') return; o.held = 1; e.classList.add('on'); fn && fn() }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => { o.held = 0; e.classList.remove('on') }); return o
};
/* ปุ่มลัดบนคีย์บอร์ดของโหมด */
const keys = {}; addEventListener('keydown', e => { if (!e.repeat && G.st === 'run' && G.mode && keys[e.code]) keys[e.code]() });
const meter = (st, t = '') => { const e = el('div', 'meter run', '', st); e.style.setProperty('--b', Math.max(14, parseInt(st.bottom || 0) - 150) + 'px'); e.classList.add(st.top ? 'mt' : 'mb'); const p = document.createElement('span'), d = document.createElement('div'), z = document.createElement('em'), i = document.createElement('i'), b = document.createElement('b'); p.textContent = t; d.append(z, i, b); e.append(p, d); b.style.display = z.style.display = 'none'; return { el: e, txt: s => { if (p.textContent !== s) p.textContent = s }, fill: k => i.style.transform = `scaleX(${cl(k, 0, 1)})`, needle: k => { b.style.display = ''; b.style.left = k * 100 + '%' }, zone: (a, w) => { z.style.display = ''; i.style.display = 'none'; z.style.left = a * 100 + '%'; z.style.width = w * 100 + '%' }, col: c => i.style.background = c } };
/* ป้ายชื่อลอยเหนือของในฉาก */
let tags = []; const tag = (o, t, y = 2.6) => { const e = el('div', 'tag run', t); tags.push({ o, e, y }); return e };
const upTags = () => { const used = []; for (const t of tags) { const d = Math.hypot(t.o.x - N.P.x, t.o.z - N.P.z), q = d < 26 && !t.o.off && N.prj(t.o.x, N.hgt(t.o.x, t.o.z) + t.y, t.o.z); t.e.style.display = q ? '' : 'none'; if (q) { const w = (t.w = t.w || t.e.offsetWidth) / 2 + 4; const X_ = cl(q[0], w, N.W - w); let Y_ = cl(q[1], 70, N.H - 20); for (let k = 0; k < 6; k++) { const c = used.find(u => Math.abs(u[0] - X_) < u[2] + w && Math.abs(u[1] - Y_) < 29); if (!c) break; Y_ = c[1] - 30 } used.push([X_, Y_, w]); t.e.style.transform = `translate(${X_}px,${Y_}px) translate(-50%,-50%)`; t.e.style.opacity = cl(1.5 - d / 20, .25, 1) } } };

/* เลือกพลัง: [{n,s,i:ไอคอน svg,l:ป้ายขั้น,evo}] คืนลำดับที่เลือก เกมหยุดรอ */
const pickPw = (h, l) => new Promise(done => {
  G.st = 'talk'; N.ui('talk'); const t = document.createElement('h2'), row = document.createElement('div'); t.textContent = h; row.className = 'row';
  const born = performance.now(); $('msg').style.opacity = 0;
  l.forEach((o, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'), v = document.createElement('i'); b.innerHTML = `<svg viewBox="0 0 40 40" fill="none">${o.i || ''}</svg>`; n.textContent = o.n; if (o.l) { v.textContent = o.l; n.append(v) } s.textContent = o.s; b.append(n, s); if (o.evo) b.className = 'evo'; b.onclick = () => { if (performance.now() - born < 260) return; SFX.tick(); pw.hidden = true; N.playOn(); done(i) }; row.append(b) });
  pw.replaceChildren(t, row); pw.hidden = false;
});

/* ---------- เข้าออกโหมด ---------- */
const modes = {};
const add = (id, o) => { modes[id] = o; o.id = id };
/* ชุดของติดตัวเคนระหว่างอยู่ในโหมด ไม่แตะเซฟเนื้อเรื่อง */
const kitS = () => ({ ...N.S0(), hom: 1, call: 0, yan: 1, eye: 0, bow: 1, doll: 1, fon: 1, sp: 'bow', kn: 1, rkp: 1, tc: 1, tf: 1, hpk: 1, tab: 0 });
const start = async (id, o = {}) => {
  aud0(); const M = modes[id]; if (M.open) return M.open(); const k = N.halt(); pw.hidden = true; G.free = 1; seed = 0; sweep(); for (const q in keys) delete keys[q];
  N.S = kitS(); await N.scene({ map: M.map, mood: M.mood, p: M.p || [0, 4], a: M.a, herd: null, rage: 0 }); if (N.RUN !== k) return;
  if (o.seed) seed = o.seed; G.free = 1; G.h0 = 0; const P = N.P, m = run = { id, M, o, t: 0, score: 0, coin: 0 };
  G.pd = 1 + lv('dmg') * .08; if (!M.joy) G.slk = 5.3 * (1 + lv('spd') * .04); P.mh = P.hp = 100 + lv('hp') * 15; N.S.fsw = 0; P.o.visible = true;
  G.mode = { id, n: M.n, cls: M.cls, joy: M.joy, th: M.th, mute: M.mute, cam: M.cam && (dt => M.cam(dt, m)), tick: M.tick && (dt => M.tick(dt, m)), tap: M.tap && (e => M.tap(e, m)), lose: w => end(0, w), pause, off() { M.off && M.off(m); sweep(); G.slk = 0; G.pd = 0; pw.hidden = true; N.P.o.visible = true; N.P.o.scale.setScalar(1); if (run === m) run = null } };
  N.btns(M.btn || ''); await M.start(m); if (N.RUN !== k) return;
  if (!D.n[id] && M.how) await new Promise(go => { G.st = 'talk'; N.ui('talk'); $('fade').style.opacity = 0; N.panel(M.n, M.how, [['เริ่มเลย', () => { $('over').hidden = true; go() }], ['กลับหมู่บ้าน', hub]], 'fin') });
  if (N.RUN !== k) return; D.n[id] = (D.n[id] || 0) + 1; save(); G.t = 0; N.playOn(); N.btns(M.btn || ''); if (M.up) G.up = dt => { m.t += dt; M.up(dt, m); upTags() }; if (M.hint) N.toast(M.n, 2.4, M.hint); await N.fade(0, .4); if (M.flow) M.flow(m);
};
const hub = () => modes.hub && start('hub');
const again = () => run && start(run.id, run.o);
const bonus = () => 1 + lv('vil') * .1;
/* จบรอบ: สรุปคะแนน จ่ายเงิน จำสถิติ */
const end = (win, why = '', extra = []) => {
  if (G.st !== 'run' && G.st !== 'talk' || !run) return; const m = run; G.st = 'end'; if (m.done) return; m.done = 1; const id = m.id, sc = Math.round(m.score), b0 = D.best[id] || 0, c = Math.round(m.coin * bonus()); D.coin += c; if (sc > b0) D.best[id] = sc; save(); if (m.M.end) m.M.end(m, win);
  N.later(win ? .9 : .5, () => { if (run !== m) return; N.ui('talk'); if (m.o.done) return m.o.done(sc, m); win ? SFX.spell() : SFX.gong(); if (c) SFX.coin(); N.panel(win ? (m.winT || 'สุดยอด!') : (m.loseT || 'จบรอบแล้ว'), `${why ? why + '\n' : ''}${m.M.unit ? m.M.unit(sc) : sc + ' คะแนน'}${sc > b0 && b0 ? ' · สถิติใหม่!' : b0 ? ' · ดีที่สุด ' + (m.M.unit ? m.M.unit(Math.max(b0, sc)) : Math.max(b0, sc)) : ''}\nได้เงิน ${c} บาท · มีทั้งหมด ${D.coin} บาท`, [['อีกรอบ', again], ...extra, ['กลับหมู่บ้าน', hub]], 'fin') });
};
const pause = back => { const m = run; N.ui('talk'); N.panel('พักก่อน', m ? m.M.n + (m.M.how && m.id !== 'hub' ? '\n' + m.M.how : '') : '', [['เล่นต่อ', back], ...(m && m.id !== 'hub' ? [['เริ่มใหม่', again], ['กลับหมู่บ้าน', hub]] : []), ['วิธีเล่นและตั้งค่า', () => N.help(() => pause(back))], ['หน้าแรก', N.title]], 'fin') };
const aud0 = () => { try { N.aud() } catch (e) {} };

/* ---------- เคนในโหมดเสริม ---------- */
/* โดนตีแบบไม่ล็อกตัว ใช้ในโหมดที่ศัตรูเยอะ */
const hurt = (d, inv = .55) => { const P = N.P; if (P.dead || P.inv > 0 || G.st !== 'run') return false; P.hp = Math.max(0, P.hp - d); P.inv = inv; P.fl = 1; SFX.hit(); N.shake(.3); N.buzz(20); $('hurt').style.opacity = .7; if (P.hp <= 0) { P.dead = 1; P.act = 'die'; P.at = 0; SFX.ow(); N.later(1.1, () => end(0, 'เคนล้มแล้ว')) } return true };
/* เล่นท่าโดยยังเดินได้ */
const pose = (a, t = .32, as = 1) => { const P = N.P; if (P.dead) return; P.act = a; P.at = 0; P.as = as; P.aw = t };
/* กล้องมองจากบน หันทิศเดิมตลอด */
const top = (dt, o = {}) => { const P = o.at || N.P, tall = N.W < N.H, h = (o.h || 12) * (tall ? 1.18 : 1), d = (o.d || 8.5) * (tall ? 1.05 : 1), k = 1 - Math.exp(-(o.k || 7) * dt); N.yaw = 0; const c = top.c = top.c && Math.hypot(top.c.x - P.x, top.c.z - P.z) < 14 ? top.c : { x: P.x, z: P.z }; c.x += (P.x - c.x) * k; c.z += (P.z - c.z) * k; const y = N.hgt(c.x, c.z) * .5; N.cam.position.set(c.x, y + h, c.z + d); N.cam.lookAt(c.x, y + .6, c.z - (tall ? .4 : 1.2)); N.setFov(o.fov || (tall ? 56 : 46)) };
/* กล้องตามหลัง สำหรับควายและยาน */
const chase = (dt, o, c = {}) => { const tall = N.W < N.H, y = N.yaw, r = (c.r || 6.5) * (tall ? 1.15 : 1), h = c.h || 3, g = N.hgt(o.x, o.z) + (o.y || 0), k = 1 - Math.exp(-9 * dt), e = V(o.x + Math.sin(y) * r, Math.max(g + h, N.hgt(o.x + Math.sin(y) * r, o.z + Math.cos(y) * r) + .6), o.z + Math.cos(y) * r); if (!chase.e || chase.e.distanceTo(e) > 20) chase.e = e; chase.e.lerp(e, k); N.cam.position.copy(chase.e); N.cam.lookAt(o.x - Math.sin(y) * 2, g + (c.l || 1.3), o.z - Math.cos(y) * 2); N.setFov(c.fov || N.fov0()) };
/* บักตู้: โครงควายตัวเอกของโหมดที่ขี่หรือเล่นเป็นควาย */
const tu = () => { const b = G.bf[0]; b.lost = 1; b.o.visible = true; bag.push({ free: () => { b.o.visible = false; b.o.scale.setScalar(1); b.o.rotation.set(0, 0, 0) } }); return b };
const RIDE = { hip: [.08, 0, 0], tL: [-1.05, 0, .72], tR: [-1.05, 0, -.72], sL: [1.15, 0, 0], sR: [1.15, 0, 0], ftL: [-.1, 0, 0], ftR: [-.1, 0, 0], sp: [.16, 0, 0], uL: [-.85, 0, -.1], fL: [-.75, 0, -.25], uR: [-.85, 0, .1], fR: [-.75, 0, .25] };

/* ควายฉบับเบาสำหรับวาดทีละเป็นร้อย: รูปเดียวรวมเขา ขาขยับในการ์ดจอ */
const tuGeo = () => {
  if (tuGeo.g) return tuGeo.g; const a = N.buffGeo(.115), hs = N.hornGeo(), P = [], Nn = [], C = [], U = [], M = [], I = []; let o = 0;
  for (const [g, dy, dz] of [[a, 0, 0], ...hs.map(h => [h, 1.22, 1.12])]) { const A = g.attributes, n = A.position.count; for (let i = 0; i < n; i++) { P.push(A.position.getX(i), A.position.getY(i) + dy, A.position.getZ(i) + dz); Nn.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); C.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); U.push(0, 0); M.push(0, 1) } const x = g.index.array; for (let i = 0; i < x.length; i++) I.push(x[i] + o); o += n }
  const g = new T.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['uv', U, 2], ['mt', M, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n)); g.setIndex(I); return tuGeo.g = g };
const LEGS = `{float up=smoothstep(.98,.55,position.y);float ph=tm*15.+float(gl_InstanceID)*1.7;float s=position.z>0.?(position.x>0.?0.:.6):(position.x>0.?3.1:3.7);float a=sin(ph+s)*.62*up*step(position.z,.95);float h=.95-position.y;transformed.z+=sin(a)*h;transformed.y+=(1.-cos(a))*h+max(0.,cos(ph+s))*.22*smoothstep(.5,.1,position.y)*step(position.z,.95);transformed.y+=.07*sin(ph-.6)*(1.-up);}`;
const tuMat = glow => { const m = N.toon(); if (glow) m.emissive.set(glow); const f = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { f(s, q); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LEGS) }; m.customProgramCacheKey = () => 'tuI'; return m };
const tuLine = () => { const m = N.LINE2.clone(), f = N.LINE2.onBeforeCompile; m.onBeforeCompile = (s, q) => { f(s, q); s.uniforms.tm = N.TIME; s.vertexShader = 'uniform float tm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LEGS) }; m.customProgramCacheKey = () => 'tuL'; return m };

/* จบเนื้อเรื่อง: เงินที่เหลือเข้ากระเป๋าหมู่บ้าน */
const story = S => { D.coin += Math.max(0, S.gold | 0); D.st = 1; save() };
return { get D() { return D }, save, r, rnd, one, shuffle, seed: v => seed = v, UP, lv, cost, buy, geo, Inst, own, tuGeo, tuMat, tuLine, blobs, el, btn, keys, meter, tag, pickPw, modes, add, start, hub, again, end, hurt, pose, top, chase, tu, RIDE, story, bonus, get run() { return run }, reset() { D = D0(); save() } };
})();
