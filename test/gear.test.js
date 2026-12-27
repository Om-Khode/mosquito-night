const test = require("node:test"), assert = require("node:assert"), N = require("../rules.js");
const run = (g, sec, mx = 0, my = 0, shake = false, each) => { for (let i = 0; i < sec * 60 && !g.over; i++) { if (g.choices) N.choose(g, g.choices[0]); N.step(g, mx, my, shake); if (each) each(g); } return g; };
const quiet = (o = {}) => { const g = N.start({ seed: 5, ...o }); g.plan = []; g.trunkPlan = []; g.calmNight = true; for (const w of g.water) w.due = 1e9; g.gear = {}; g.hp = g.hpMax = 1e6; g.need = 1e9; return g; };
const seen = (g, k) => g.ev.filter(e => e.k === k);
const crowd = (g, x, y, n, kind = "gnat", hp = 1e4) => { const l = []; for (let i = 0; i < n; i++) { const b = N.bug(g, kind, x + (i % 5) * .12 - .24, y + (i / 5 | 0) * .12 - .2); b.hp = b.max = hp; b.still = true; l.push(b); } return l; };
const lost = l => l.reduce((a, b) => a + b.max - b.hp, 0);

test("every weapon is described for each level, every big form needs a full weapon and a partner", () => {
  assert.deepStrictEqual(N.WEAPONS.slice().sort(), ["bat", "candle", "coil", "cooker", "fan", "gecko", "net", "plate", "racket", "slipper", "torch", "vacuum"]); assert.strictEqual(N.BIG.length, 10);
  for (const [k, G] of Object.entries(N.GEAR)) { assert.ok(G.name, k); if (k !== "water") assert.strictEqual(G.text.length, G.max, k); }
  for (const k of N.BIG) { const [a, b] = Object.keys(N.GEAR[k].needs); assert.strictEqual(N.GEAR[k].needs[a], 5); assert.strictEqual(N.GEAR[a].grows, k, a + " leads to " + k); assert.ok(N.GEAR[b], k); }
});
test("only the guard is offered the torch", () => { for (const [who, want] of [["guard", true], ["sleeper", false]]) { let got = false; for (let s = 0; s < 80; s++) { const g = N.start({ seed: s, who }); got ||= N.offer(g).includes("torch"); } assert.strictEqual(got, want, who); } });

test("the pressure cooker whistles three times, then blows off steam where it stands", () => {
  const g = quiet(); g.gear = { cooker: 1 }; const l = crowd(g, g.x + 1, g.y, 10); let at = [], bang = 0; run(g, 8.5, 0, 0, false, g => { for (const e of g.ev.splice(0)) { if (e.k === "whistle") at.push(g.t); if (e.k === "blast") bang = bang || g.t; } });
  assert.strictEqual(at.filter(t => t < bang).length, 3); assert.ok(bang - at[0] > 1.4 && bang - at[0] < 3); assert.ok(lost(l) >= 100); assert.strictEqual(g.by.cooker > 0, true);
});
test("chilli steam stays and burns whoever flies in later", () => { const go = big => { const g = quiet(); g.gear = { cooker: 5, ...(big ? { steam: 1 } : {}) }; g.cd.cooker = 0; const x = g.x, y = g.y; run(g, 4.2); g.cd.cooker = 99; const l = crowd(g, x + .4, y, 10); run(g, 1); return lost(l); }; assert.strictEqual(go(false), 0); assert.ok(go(true) > 50); });

test("a net holds what it falls on, big ones only get hurt", () => {
  const g = quiet(); g.gear = { net: 1 }; g.cd.net = .1; const l = crowd(g, g.x + 2.4, g.y, 12); l.forEach(b => b.still = false); const q = N.bug(g, "roach", g.x + 2.4, g.y); q.hp = q.max = 1e4; run(g, 1.2); const p = l.map(b => [b.x, b.y]); assert.ok(g.nets.length === 1); run(g, 1.2); const held = l.filter((b, i) => Math.hypot(b.x - p[i][0], b.y - p[i][1]) < .05).length; assert.ok(held >= 8, "held " + held); assert.ok(lost(l) > 10); assert.ok(q.stun <= 0); run(g, 6); g.gear = {}; run(g, 1); assert.ok(l.some((b, i) => Math.hypot(b.x - p[i][0], b.y - p[i][1]) > .3), "free again");
});
test("bed canopy: nothing sits down or bites while it hangs", () => { const g = quiet(); g.gear = { net: 5, canopy: 1 }; g.need = 1e9; let hung = 0, bites = 0; run(g, 24, 0, 0, false, g => { if (g.tick % 12 === 0) { const b = N.bug(g, "quick", g.x + 1.8, g.y); b.hp = 1e4; if (g.bugs.length > 40) g.bugs.shift(); } if (g.hung > 0) { hung++; bites += g.ev.filter(e => e.k === "bite").length; } g.ev.length = 0; }); assert.ok(hung > 200, "hung " + hung); assert.strictEqual(bites, 0); });

test("the bat keeps swooping through them, faster in the dark", () => {
  const go = (L, power) => { const g = quiet(); g.gear = { bat: L }; if (!power) { g.plan = [{ k: "cut", at: 0, last: 99 }]; } const l = [...crowd(g, g.x + 2, g.y, 10), ...crowd(g, g.x - 2, g.y + 1, 10)]; run(g, 10); assert.ok(g.bats.every(b => Math.hypot(b.x - g.x, b.y - g.y) < 9)); return [lost(l), g.bats.length]; };
  const [a] = go(1, true), [b] = go(1, false), [c, n] = go(5, true); assert.ok(a > 60, "light " + a); assert.ok(b > a * 1.1, a + " dark " + b); assert.ok(c > a * 2.5 && n === 3, "full " + c);
});
test("vampire bats bring blood back", () => { const g = quiet(); g.gear = { bat: 5, vampires: 1 }; g.hpMax = 1e6; g.hp = 100; crowd(g, g.x + 2, g.y, 40, "gnat", 1); g.pickup = 0; run(g, 5); assert.ok(g.hp > 102 && g.hp < 125, "blood " + g.hp); assert.strictEqual(g.bats.length, 5); });

test("plate and spoon pushes them away and leaves them dizzy", () => {
  const g = quiet(); g.gear = { plate: 1 }; g.cd.plate = .05; const l = []; for (let i = 0; i < 8; i++) { const b = N.bug(g, "tiger", g.x + Math.cos(i) * 1.2, g.y + Math.sin(i) * 1.2); b.hp = b.max = 1e4; l.push(b); } const far = N.bug(g, "tiger", g.x + 5, g.y); far.hp = far.max = 1e4;
  run(g, .5); assert.strictEqual(seen(g, "bang").length, 1); assert.ok(l.every(b => b.stun > 0 && Math.hypot(b.x - g.x, b.y - g.y) > 1.6)); assert.strictEqual(far.hp, 1e4);
});
test("a full plate throws off the ones that sit on you", () => { const go = L => { const g = quiet(); g.gear = { plate: L }; g.cd.plate = .05; const b = N.bug(g, "gnat", g.x, g.y); b.hp = b.max = 1e4; b.mode = "land"; b.wait = .5; b.ax = b.ay = .1; run(g, .2); return b.mode; }; assert.strictEqual(go(1), "land"); assert.strictEqual(go(5), "fly"); });
test("brass band: three bangs in a row, each further", () => { const g = quiet(); g.gear = { plate: 5, band: 1 }; g.cd.plate = .05; run(g, 1); const r = seen(g, "bang").map(e => e.a.r); assert.strictEqual(r.length, 3); assert.ok(r[0] < r[1] && r[1] < r[2]); });

test("the vacuum cleaner sucks in small ones and spits out a ball that hits what is far", () => {
  const g = quiet(); g.gear = { vacuum: 1 }; g.cd.vacuum = 0; const l = []; for (let i = 0; i < 12; i++) { const b = N.bug(g, "gnat", g.x + 1.6 + i * .05, g.y + (i % 3) * .1); b.hp = b.max = 60; b.stun = 0; l.push(b); } const t = crowd(g, g.x + 4.6, g.y, 5, "tiger"); let ball = 0; run(g, 5, 0, 0, false, g => { ball = Math.max(ball, g.balls.length); });
  assert.ok(l.filter(b => b.hp <= 0).length >= 8); assert.strictEqual(ball, 1); assert.ok(lost(t) > 20, "ball " + lost(t));
});
test("the vacuum cleaner never swallows big ones", () => { const g = quiet(); g.gear = { vacuum: 5, cyclone: 1 }; const q = N.bug(g, "queen", g.x + 1, g.y); q.hp = q.max = 1e6; run(g, 8); assert.ok(q.hp > 9e5); });

test("the torch shines behind the guard and many of them fly to its light", () => {
  const g = quiet({ who: "guard" }); g.gear = { torch: 1 }; g.x = 8; g.y = 11.8; run(g, 1, 1, 0); assert.ok(g.torch.x < g.x - 1.5); for (let i = 0; i < 200; i++) N.bug(g, "gnat", g.x - 4 + (i % 10) * .1, g.y + 3 + (i % 7) * .1).hp = 1e4; run(g, 3.5);
  const at = g.bugs.filter(b => Math.hypot(b.x - g.torch.x, b.y - g.torch.y) < 1.3).length; assert.ok(at > 45 && at < 120, "at the light " + at); assert.ok(g.by.torch > 0);
});
test("in the light of the torch everything hits twice as hard", () => { const g = quiet({ who: "guard" }); g.gear = { torch: 1 }; run(g, .1); const [a] = crowd(g, g.torch.x, g.torch.y, 1), [b] = crowd(g, g.x + 5, g.y + 3, 1); N.hurt(g, a, 10, "x"); N.hurt(g, b, 10, "x"); assert.deepStrictEqual([a.max - a.hp, b.max - b.hp], [20, 10]); });
test("a power cut is good news for the electrician, and bad news for the others", () => { const heard = who => { const g = quiet({ who }); g.plan = [{ k: "cut", at: .1, last: 12 }]; let d = ""; run(g, 1, 0, 0, false, g => { for (const e of g.ev.splice(0)) if (e.k === "news") d = e.a.does; }); return d; }; assert.match(heard("electrician"), /stronger/); assert.match(heard("sleeper"), /Racket weak/); });
test("the electrician switches the power off at the box, and it comes back", () => {
  const g = quiet({ who: "electrician" }); assert.ok(g.box); assert.strictEqual(quiet({ who: "sleeper" }).box, null); g.x = g.box.x; g.y = g.box.y + 1; run(g, .5); assert.strictEqual(g.power, true); run(g, 1); assert.strictEqual(g.power, false); assert.strictEqual(seen(g, "off").length, 1); run(g, 10); assert.strictEqual(g.power, false); run(g, 6); assert.strictEqual(g.power, true); run(g, 4); assert.strictEqual(g.power, true, "the box needs a rest");
});
test("a real power cut and the box do not get in each other's way", () => { const g = quiet({ who: "electrician" }); g.plan = [{ k: "cut", at: 5, last: 30 }]; g.x = g.box.x; g.y = g.box.y + 1; run(g, 25); assert.strictEqual(g.power, false); run(g, 9); assert.strictEqual(g.power, false); run(g, 2, 0, 1); assert.strictEqual(g.power, true); });
test("the electrician is stronger in the dark", () => { const go = (who, dark) => { const g = quiet({ who }); g.gear = { racket: 1 }; if (dark) g.plan = [{ k: "cut", at: 0, last: 99 }]; const l = crowd(g, g.x + .9, g.y, 8); run(g, 12); return lost(l); }; assert.ok(go("electrician", true) > go("electrician", false) * 1.3); assert.ok(go("sleeper", true) < go("sleeper", false)); });
test("Sweet blood meets twice as many", () => { const n = who => { const g = N.start({ seed: 4, who }); g.plan = []; g.gear = {}; g.hp = g.hpMax = 1e6; for (let i = 0; i < 1800; i++) { g.choices = null; g.xp = 0; N.step(g, 0, 0); } return g.bugs.length + g.kills; }; const a = n("sleeper"), b = n("sweet"); assert.ok(b > a * 1.7 && b < a * 3, a + " and " + b); });

test("one of a stream that was knocked about turns on you instead of floating along for ever", () => { const g = quiet(); N.stream(g, 10, 0); run(g, 1.6); run(g, .1, 0, 0, true); run(g, 1.5); assert.ok(g.bugs.every(b => b.mode !== "pass" || Math.hypot(b.vx, b.vy) > 6)); });
test("each surprise says in a few words what it does", () => { for (const k of Object.keys(N.SURPRISE)) { const g = quiet(); g.plan = [{ k, at: 0, last: 5 }]; run(g, .1); const e = seen(g, "news")[0]; assert.ok(e.a.text && e.a.does && e.a.does.length < 80, k); assert.strictEqual(e.a.last, 5); } });

// ---------- other cards, and skipping ----------
const offered = (o = {}) => { const g = N.start({ seed: 3, ...o }); g.plan = []; g.trunkPlan = []; g.xp = g.need; N.step(g, 0, 0, false); assert.ok(g.choices); return g; };
test("other cards: three times a night, and never one of the cards just shown", () => {
  const g = offered(); assert.strictEqual(g.rolls, 3);
  for (let left = 2; left >= 0; left--) { const old = g.choices.slice(), gear = JSON.stringify(g.gear); assert.ok(N.canReroll(g)); assert.ok(N.reroll(g)); assert.strictEqual(g.rolls, left); assert.strictEqual(g.choices.length, 3); assert.ok(g.choices.every(k => !old.includes(k)), old + " / " + g.choices); assert.strictEqual(JSON.stringify(g.gear), gear); }
  const last = g.choices.slice(); assert.ok(!N.canReroll(g)); assert.ok(!N.reroll(g)); assert.deepStrictEqual(g.choices, last); assert.strictEqual(g.rolls, 0);
});
test("other cards never take a big form away", () => { const g = offered(); g.gear = { racket: 5, tea: 1 }; g.choices = N.offer(g); assert.strictEqual(g.choices[0], "thunder"); const old = g.choices.slice(1); assert.ok(N.reroll(g)); assert.strictEqual(g.choices[0], "thunder"); assert.ok(g.choices.slice(1).every(k => !old.includes(k))); });
test("other cards cost nothing when there are no others", () => {
  const g = offered(); g.gear = { racket: 5, coil: 5, slipper: 5, candle: 5, tea: 3, chilli: 3, blanket: 2, thunder: 1, rain: 1, lamps: 1 }; g.choices = N.offer(g); assert.deepStrictEqual(g.choices, ["blanket"]); assert.ok(!N.canReroll(g)); assert.ok(!N.reroll(g)); assert.strictEqual(g.rolls, 3); assert.deepStrictEqual(g.choices, ["blanket"]);
  g.gear.tea = 2; g.choices = ["blanket", "tea"]; assert.ok(!N.canReroll(g)); g.gear.slipper = 4; g.gear.candle = 4; delete g.gear.rain; delete g.gear.lamps; g.choices = ["blanket", "tea", "slipper"]; assert.ok(N.canReroll(g)); assert.ok(N.reroll(g)); assert.ok(g.choices.includes("candle")); assert.strictEqual(new Set(g.choices).size, 3);
});
test("skipping: twice a night, gives a little blood, takes no card", () => {
  const g = offered(); assert.strictEqual(g.skips, 2); g.hp = 50; const gear = JSON.stringify(g.gear); assert.ok(N.skip(g)); assert.strictEqual(g.skips, 1); assert.strictEqual(g.hp, 70); assert.strictEqual(g.choices, null); assert.strictEqual(JSON.stringify(g.gear), gear);
  g.hp = g.hpMax - 5; g.xp = g.need; N.step(g, 0, 0, false); assert.ok(N.skip(g)); assert.ok(g.hp <= g.hpMax); assert.strictEqual(g.skips, 0); g.xp = g.need; N.step(g, 0, 0, false); assert.ok(g.choices); assert.ok(!N.skip(g)); assert.ok(g.choices);
});
test("after skipping, the next pick that is waiting comes up", () => { const g = offered(); g.gift = 1; N.skip(g); assert.ok(g.choices); assert.strictEqual(g.why, "gift"); });
test("no other cards and no skipping while nothing is offered", () => { const g = N.start({ seed: 3 }); assert.ok(!N.canReroll(g)); assert.ok(!N.reroll(g)); assert.ok(!N.skip(g)); assert.strictEqual(g.rolls, 3); assert.strictEqual(g.skips, 2); });

// ---------- which big forms can still be made ----------
const carrying = gear => { const g = N.start({ seed: 5, who: "electrician" }); g.gear = gear; return g; };
test("a big form whose partner is a weapon is out of reach once four other weapons are carried", () => {
  const full = carrying({ racket: 5, net: 5, plate: 5, coil: 3 }); assert.ok(!N.reachable(full, "storm", "coil")); assert.ok(N.reachable(full, "band", "tea")); assert.ok(N.reachable(full, "canopy", "blanket"));
  const three = carrying({ racket: 5, net: 5, coil: 3 }); assert.ok(N.reachable(three, "storm", "coil")); assert.ok(N.reachable(three, "storm", "fan")); assert.ok(!N.reachable(three, "cyclone", "vacuum")); assert.ok(N.reachable(three, "band", "plate"));
});
test("a partner promises nothing for weapons that cannot come any more", () => {
  const g = carrying({ racket: 5, net: 5, plate: 5, coil: 5, blanket: 3, tea: 3 }); for (const b of ["lizard", "vampires"]) assert.ok(!N.reachable(g, b, "straw")); for (const b of ["rain", "steam"]) assert.ok(!N.reachable(g, b, "chilli"));
});
test("three other things carried: a weapon whose partner is missing leads nowhere", () => { const g = carrying({ racket: 5, blanket: 1, tea: 1, straw: 1 }); assert.ok(!N.reachable(g, "rain", "slipper")); assert.ok(N.reachable(g, "lizard", "gecko")); assert.ok(N.reachable(g, "lamps", "candle")); });
test("weapons that are not open yet are never promised", () => { const g = N.start({ seed: 5, shut: ["net", "vacuum"] }); g.gear = { coil: 1 }; assert.ok(!N.reachable(g, "canopy", "blanket")); assert.ok(N.reachable(g, "lamps", "blanket")); assert.ok(!N.reachable(g, "cyclone", "fan")); g.gear.net = 1; assert.ok(N.reachable(g, "canopy", "blanket")); });
test("what is called reachable really can be picked up, and what is not cannot", () => {
  for (let s = 1; s <= 60; s++) { const g = N.start({ seed: s, who: "guard" }); for (let i = 0; i < s % 14; i++) N.take(g, N.offer(g)[0]);
    for (const k of N.offer(g)) for (const b of N.BIG) { if (!(k in N.GEAR[b].needs) || g.gear[b]) continue; const h = { ...g, gear: { ...g.gear } }; N.take(h, k); let ok = true; for (const n of Object.keys(N.GEAR[b].needs)) { if (h.gear[n]) continue; if (N.pool(h).some(([q]) => q === n)) N.take(h, n); else ok = false; } assert.strictEqual(N.reachable(g, b, k), ok, `seed ${s}: ${b} with ${k}, carrying ${Object.keys(g.gear)}`); } }
});
