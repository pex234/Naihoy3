'use strict';
/* กติกาต่อราคา: ไม่ยุ่งกับภาพหรือหน้าจอ จึงทดสอบด้วย node ได้
   s = +1 เราเป็นคนขาย, s = -1 เราเป็นคนซื้อ
   L = ราคาสุดท้ายที่อีกฝ่ายรับได้ (ซ่อนไว้), O = ราคาที่เขาเสนอ, P = ราคาที่เราเสนอ */
const Haggle = (() => {
  const BREEDS = {
    native: { name: 'โคพื้นเมือง', k: 0.96, max: 380 },
    brahman: { name: 'วัวบราห์มัน', k: 1, max: 620 },
    charolais: { name: 'ชาร์โรเลส์', k: 1.08, max: 700 },
    buffalo: { name: 'ควายไทย', k: 0.98, max: 600 },
  };
  const FEEDS = [
    { name: 'ปล่อยทุ่ง', cost: 0, gain: 6, health: -3 },
    { name: 'หญ้าสด', cost: 350, gain: 16, health: 4 },
    { name: 'อาหารข้น', cost: 900, gain: 34, health: 1 },
  ];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r100 = x => Math.round(x / 100) * 100;
  const pick = (h, a) => a[Math.floor(h.rnd() * a.length)];

  const fair = (cow, rate) =>
    r100(cow.w * rate * BREEDS[cow.breed].k * (1 + 0.05 * (cow.beauty - 3)) * (0.7 + 0.3 * cow.health / 100));

  function feed(cow, i) {
    const f = FEEDS[i], room = clamp((BREEDS[cow.breed].max - cow.w) / 160, 0, 1);
    const gain = Math.round(f.gain * room);
    cow.w += gain;
    cow.health = clamp(cow.health + f.health, 40, 100);
    return gain;
  }

  // จุดเด่น (ตอนขาย) หรือจุดด้อย (ตอนซื้อ) ที่พูดแล้วเป็นความจริง
  const claimTrue = (cow, trait, s) => {
    const v = trait === 'w' ? (cow.w >= 380 ? 5 : cow.w < 260 ? 1 : 3) : cow[trait];
    return s > 0 ? v >= 4 : v <= 2;
  };

  function start({ s, cow, who, rate, level = 0, rnd = Math.random }) {
    const v = fair(cow, rate);
    const h = { s, cow, who, v, rnd, P: null, O: null, patience: 100, level, used: {}, reads: 0, bluffed: false, over: null };
    h.L = r100(v * (s > 0 ? who.pay + rnd() * 0.1 : who.pay - rnd() * 0.08));
    h.open = 0.15 + rnd() * 0.09;
    if (s < 0) h.O = r100(h.L * (1 + h.open));
    h.say = s > 0 ? pick(h, ['ตัวนี้เท่าไหร่ครับ นายฮ้อย?', 'วัวงามอยู่เด้อ เปิดราคามาโลด', 'เอาเท่าไหร่ ว่ามาเลยนายฮ้อย'])
      : pick(h, [`ตัวนี้เรียก ${fmt(h.O)} ลองจับดูก่อนได้`, `${fmt(h.O)} เท่านั้นนายฮ้อย เลี้ยงมาเองกับมือ`]);
    return h;
  }

  const hurt = (h, n) => { h.patience = clamp(h.patience - n * h.who.temper * (1 - 0.07 * h.level), 0, 100); };
  const room = h => h.s * (h.L - h.O) / h.v;
  const finish = (h, over, price, say) => { h.over = over; h.price = price; h.say = say; h.mood = over === 'deal' ? 1 : -1; return h; };
  const walk = h => finish(h, 'walk', 0, pick(h, h.s > 0
    ? ['พอๆ ไปดูตัวอื่นดีกว่า', 'คุยกันบ่ฮู้เรื่อง ไปละเด้อ'] : ['บ่ขายแล้ว เสียเวลา', 'ราคานี้เอาไปเลี้ยงต่อดีกว่า']));

  function propose(h, p) {
    const { s, v } = h;
    if (h.over) return h;
    if (h.O !== null && s * p <= s * h.O) return accept(h);
    const first = h.P === null;
    if (!first && s * p > s * h.P) p = h.P;
    // ราคาเปิดที่สูง (หรือต่ำ) อย่างกล้าๆ ช่วยดึงใจอีกฝ่ายได้เล็กน้อย
    if (first) h.L = r100(h.L * (1 + s * clamp(s * (p / v - 1) * 0.12, -0.01, 0.03)));
    const conceded = first ? 0.05 : s * (h.P - p) / v;
    const over = s * (p - h.L) / v;
    h.P = p;
    hurt(h, 6 + (over > 0 ? Math.min(38, over * 75) : 0) + (conceded < 0.008 ? 12 : 0));
    if (h.patience <= 0) return walk(h);
    if (h.O === null) {
      h.O = r100(h.L * (1 - h.open));
      if (s * p <= s * h.O) return finish(h, 'deal', p, 'เอา! จับมือเลย');
      h.mood = over > 0.2 ? -0.8 : -0.1;
      h.say = over > 0.2 ? `โอ๊ย แพงคัก! ให้ได้ ${fmt(h.O)}` : `ให้ ${fmt(h.O)} ได้บ่?`;
      return h;
    }
    if (over <= 0 && s * (p - h.O) / v < 0.02 + 0.05 * (1 - h.patience / 100))
      return finish(h, 'deal', p, pick(h, ['เอา! ตกลงตามนั้น', 'ได้ๆ จับมือกันเลย']));
    const target = over <= 0 ? p : h.L, last = h.patience < 28;
    const step = last ? 0.9 : clamp(0.22 + conceded * 3, 0.15, 0.55) * h.who.give;
    const before = h.O;
    h.O = r100(h.O + (target - h.O) * step);
    h.mood = last ? -0.9 : over > 0.1 ? -0.5 : 0.2;
    h.say = last ? `สุดท้ายแล้วเด้อ ${fmt(h.O)} บ่ได้ก็บ่เป็นหยัง`
      : h.O === before ? `ยืนที่ ${fmt(h.O)} นายฮ้อย`
      : s > 0 ? pick(h, [`เพิ่มให้เป็น ${fmt(h.O)}`, `เอ้า ${fmt(h.O)} ก็แล้วกัน`])
      : pick(h, [`ลดให้เหลือ ${fmt(h.O)}`, `เอ้า ${fmt(h.O)} ก็แล้วกัน`]);
    return h;
  }

  function accept(h) {
    if (h.over || h.O === null) return h;
    return finish(h, 'deal', h.O, 'ตกลง! จับมือกันเลย');
  }

  function appeal(h, trait) {
    if (h.over || h.used[trait]) return h;
    h.used[trait] = true;
    const { s } = h;
    if (!claimTrue(h.cow, trait, s)) {
      hurt(h, 18);
      if (h.patience <= 0) return walk(h);
      h.mood = -0.7;
      h.say = s > 0 ? pick(h, ['โม้แล้วนายฮ้อย เบิ่งแล้วบ่แม่น', 'ตาบ่บอดเด้อ บ่เห็นเป็นคือว่า']) : 'หาเรื่องติแท้ บ่แม่นจักหน่อย';
      return h;
    }
    const loves = h.who.likes === trait, gain = s < 0 ? 0.04 : loves ? 0.06 : 0.02;
    h.L = r100(h.L + s * h.v * gain);
    if (h.O !== null) h.O = r100(h.O + s * h.v * gain * 0.6);
    h.patience = clamp(h.patience + (loves ? 10 : 3), 0, 100);
    h.mood = loves ? 0.9 : 0.4;
    const now = h.O === null ? '' : ` งั้น ${fmt(h.O)}`;
    h.say = s < 0 ? `เออ อันนั้นก็แม่น${now}` : loves ? `ถูกใจหลาย!${now}` : `อือ ก็ดีอยู่${now}`;
    return h;
  }

  function read(h) {
    if (h.over || h.O === null || h.reads >= 2) return h;
    h.reads++;
    hurt(h, 4);
    if (h.patience <= 0) return walk(h);
    const r = room(h), d = h.s > 0 ? 'ขึ้น' : 'ลง';
    h.hint = r > 0.1 ? `เขายังแอบยิ้ม น่าจะ${d}ได้อีกเยอะ` : r > 0.035 ? `เขาเริ่มลังเล น่าจะ${d}ได้อีกหน่อย` : 'เขากำมือแน่น ราคานี้เกือบสุดแล้ว';
    return h;
  }

  // ทำท่าเลิกคุย: ได้ผลเมื่อเขายังมีช่องให้ขยับและยังไม่หมดความอดทน
  function bluff(h) {
    if (h.over || h.O === null || h.bluffed) return h;
    h.bluffed = true;
    const r = room(h);
    if (r <= 0.035 || h.patience <= 30)
      return finish(h, 'walk', 0, h.s > 0 ? 'เออ จูงกลับไปโลด' : 'บ่เอาก็บ่เป็นหยัง');
    h.O = r100(h.O + (h.L - h.O) * 0.55);
    hurt(h, 14);
    if (h.patience <= 0) return walk(h);
    h.mood = 0.1;
    h.say = `เดี๋ยวๆ อย่าฟ้าว! ${fmt(h.O)} เอาบ่?`;
    return h;
  }

  function tick(h, dt) {
    if (h.over || h.P === null) return h;
    hurt(h, 0.5 * dt);
    return h.patience <= 0 ? walk(h) : h;
  }

  function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ','); }
  return { BREEDS, FEEDS, fair, feed, claimTrue, start, propose, accept, appeal, read, bluff, tick, fmt, clamp };
})();
if (typeof module !== 'undefined') module.exports = Haggle;
