'use strict';
const test = require('node:test'), assert = require('node:assert'), H = require('../js/haggle.js');

const who = { likes: 'w', pay: 0.96, temper: 1, give: 1 };
const cow = (o = {}) => ({ w: 420, breed: 'brahman', beauty: 4, tame: 2, health: 90, ...o });
const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const begin = (s, seed = 5, o) => H.start({ s, cow: cow(o), who, rate: 92, rnd: seeded(seed) });

test('สุ่มกดทุกปุ่ม: ราคาไม่หลุดเส้นตายและไม่ถอยหลัง', () => {
  for (let i = 1; i < 3000; i++) {
    const s = i % 2 ? 1 : -1, h = begin(s, i * 7919), r = seeded(i * 104729);
    let p = h.v * (1 + s * 0.4 * r()), last = null;
    for (let n = 0; n < 40 && !h.over; n++) {
      const k = r();
      if (k < 0.6) { H.propose(h, Math.round(p / 100) * 100); p -= s * h.v * 0.04 * r(); }
      else if (k < 0.75) H.appeal(h, ['w', 'beauty', 'tame'][Math.floor(r() * 3)]);
      else if (k < 0.85) H.read(h);
      else if (k < 0.9) H.bluff(h);
      else H.tick(h, 2);
      if (h.O !== null) {
        assert.ok(s * h.O <= s * h.L + 100, 'เสนอเกินเส้นตาย');
        if (last !== null) assert.ok(s * h.O >= s * last, 'ถอนราคา');
        last = h.O;
      }
      assert.ok(h.patience >= 0 && h.patience <= 100);
    }
    if (h.over === 'deal') assert.ok(h.price > 0 && s * h.price <= s * h.L + 0.08 * h.v);
  }
});

test('ค่อยๆ ลดราคาแล้วปิดได้ ส่วนยืนราคาแข็งแล้วเขาเดินหนี', () => {
  const a = begin(1); let p = a.v * 1.1;
  while (!a.over) { H.propose(a, Math.round(p / 100) * 100); p -= a.v * 0.03; }
  assert.equal(a.over, 'deal');
  const b = begin(1);
  while (!b.over) H.propose(b, Math.round(b.v * 1.3 / 100) * 100);
  assert.equal(b.over, 'walk');
});

test('อวดตามจริงได้ราคาเพิ่ม โม้แล้วเสียความอดทน', () => {
  const h = begin(1), L = h.L;
  H.appeal(h, 'w'); assert.ok(h.L > L);
  const pat = h.patience; H.appeal(h, 'tame'); assert.ok(h.patience < pat);
});

test('จูงกลับได้ผลครั้งเดียว และพลาดเมื่อราคาใกล้สุดแล้ว', () => {
  const h = begin(1); H.propose(h, h.v * 1.1); const o = h.O;
  H.bluff(h); assert.ok(h.O > o); const o2 = h.O; H.bluff(h); assert.equal(h.O, o2);
  const k = begin(1); H.propose(k, k.v * 1.1); k.O = k.L; H.bluff(k); assert.equal(k.over, 'walk');
});

test('อาหารข้นเพิ่มน้ำหนักมากกว่าปล่อยทุ่ง และไม่เกินน้ำหนักสายพันธุ์', () => {
  const a = cow(), b = cow(); assert.ok(H.feed(a, 2) > H.feed(b, 0));
  for (let i = 0; i < 300; i++) H.feed(a, 2);
  assert.ok(a.w <= H.BREEDS.brahman.max);
});
