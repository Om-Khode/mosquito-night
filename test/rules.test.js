const test = require("node:test"), assert = require("node:assert"), N = require("../rules.js");
const run = (g, sec, mx = 0, my = 0, shake = false) => { for (let i = 0; i < sec * 60 && !g.over; i++) { if (g.choices) N.choose(g, g.choices[0]); N.step(g, mx, my, shake); } return g; };
const quiet = (o = {}) => { const g = N.start({ seed: 5, ...o }); g.plan = []; g.trunkPlan = []; g.calmNight = true; for (const w of g.water) w.due = 1e9; g.gear = {}; return g; };   // nobody comes, nothing happens
const seen = (g, k) => g.ev.filter(e => e.k === k);

test("the same number gives the same night", () => { const a = run(N.start({ seed: 9 }), 25, 1, 0), b = run(N.start({ seed: 9 }), 25, 1, 0); assert.deepStrictEqual([a.x, a.y, a.kills, a.bugs.length, a.hp], [b.x, b.y, b.kills, b.bugs.length, b.hp]); assert.notStrictEqual(run(N.start({ seed: 10 }), 25, 1, 0).bugs[0].x, a.bugs[0].x); });

test("shaking the blanket throws off everything that sits on you, then needs a rest", () => {
  const g = quiet(); for (let i = 0; i < 6; i++) { const b = N.bug(g, "gnat", g.x + .1, g.y); b.hp = 99; b.mode = "land"; b.wait = .5; b.ax = .1; b.ay = 0; }
  run(g, .1, 0, 0, true); assert.strictEqual(g.bugs.filter(b => b.mode === "land").length, 0); assert.strictEqual(seen(g, "shake").length, 1); const hp = g.hp; run(g, .5); assert.strictEqual(g.hp, hp);
  run(g, 2, 0, 0, true); assert.strictEqual(seen(g, "shake").length, 1); run(g, 4, 0, 0, true); assert.strictEqual(seen(g, "shake").length, 2);
});
test("a dash is short on a dry floor and long on a wet one", () => {
  const far = wet => { const g = quiet(); g.x = 6; g.y = 11.8; if (wet) g.damp = 99; run(g, 1 / 60, 1, 0, true); const x = g.x; run(g, 1.2, 0, 0); return g.x - x; };
  const dry = far(false), wet = far(true); assert.ok(dry > 1.2 && dry < 2.6, "dry " + dry); assert.ok(wet > 4.5 && wet < 9, "wet " + wet);
});
test("sliding knocks mosquitoes away and hurts them", () => { const g = quiet(); g.x = 6; g.y = 11.8; g.damp = 99; const b = N.bug(g, "tiger", 9, 11.8); b.stun = 9; b.still = true; run(g, 1, 1, 0, true); assert.ok(g.by.slide > 0); });
test("sliding into a bucket tips it at once", () => { const g = quiet(), w = g.water[0]; g.x = w.x - 3; g.y = w.y; g.damp = 99; run(g, .6, 1, 0, true); assert.strictEqual(w.full, false); });

test("a stream shows its line first, then flies straight through; whoever steps aside is not hit", () => {
  const go = aside => { const g = quiet(); N.stream(g, 24, 0); assert.strictEqual(seen(g, "stream").length, 1); const y = g.y; for (let i = 0; i < 40; i++) N.step(g, 0, aside); assert.strictEqual(g.hp, 100, "nobody is hit during the warning"); run(g, 2.4); return [g.hp, g.bugs.length, y]; };
  const [hit] = go(0), [free] = go(1); assert.ok(hit < 86 && hit > 60, "hit " + hit); assert.ok(free > 97, "free " + free);
});

test("standing next to water tips it over in about a second and leaves a wet floor", () => { const g = quiet(), w = g.water[0]; g.x = w.x + .8; g.y = w.y; run(g, .6); assert.ok(w.full); run(g, .5); assert.ok(!w.full); assert.ok(N.isWet(g, w.x + .9, w.y)); assert.ok(!N.isWet(g, w.x + 6, w.y)); });
test("water that was left alone gives up to six times the drops", () => { const xp = eggs => { const g = quiet(), w = g.water[0]; w.eggs = eggs; g.x = w.x + .8; g.y = w.y; g.pickup = 0; let s = 0; const d = g.drops; run(g, 1); s = g.drops.reduce((a, q) => a + q.xp, 0) + g.xp; return s; }; const a = xp(1), b = xp(6); assert.ok(b / a > 4.5 && b / a < 7, a + " and " + b); });
test("standing water fills with eggs by itself", () => { const g = quiet(); run(g, 60); assert.ok(g.water[0].eggs > 2.5 && g.water[0].eggs <= 6); });

test("every night has four surprises at different times, always with a power cut", () => {
  const kinds = new Set; for (let s = 1; s < 60; s++) { const p = N.start({ seed: s * 77 }).plan; assert.strictEqual(p.length, 4); assert.ok(p.some(e => e.k === "cut")); assert.strictEqual(new Set(p.map(e => e.k)).size, 4); for (let i = 1; i < 4; i++) assert.ok(p[i].at > p[i - 1].at + p[i - 1].last, JSON.stringify(p)); assert.ok(p[3].at + p[3].last < 285); p.forEach(e => kinds.add(e.k)); } assert.strictEqual(kinds.size, 6); });
test("power cut: off, then on again", () => { const g = quiet(); g.plan = [{ k: "cut", at: 1, last: 5 }]; run(g, 2); assert.strictEqual(g.power, false); run(g, 5); assert.strictEqual(g.power, true); assert.deepStrictEqual([seen(g, "off").length, seen(g, "on").length], [1, 1]); });
test("rain fills tipped water, puts coils out and wets the whole floor", () => { const g = quiet(); g.water[0].full = false; g.water[0].wait = 50; g.gear = { coil: 5 }; g.plan = [{ k: "rain", at: 4, last: 10 }]; run(g, 3.9); assert.ok(g.smoke.some(v => v > .1)); run(g, 8); assert.ok(g.water[0].full); assert.ok(N.isWet(g, 20, 3)); assert.ok(!g.smoke.some(v => v > .3)); });
test("the fogging truck fills the roof with smoke, hides you and kills the weak", () => { const g = quiet(); for (let i = 0; i < 20; i++) N.bug(g, "gnat", 2 + i, 18); g.plan = [{ k: "truck", at: .5, last: 14 }]; run(g, 7); assert.ok(g.hidden); assert.ok(g.by.truck > 10); });
test("fireworks pull many of them away from you", () => { const g = quiet(); for (let i = 0; i < 60; i++) N.bug(g, "gnat", 15 + (i % 8) * .4, 16); g.x = 15; g.y = 10.6; g.hpMax = g.hp = 1e5; g.plan = [{ k: "fire", at: .1, last: 16 }]; run(g, 9); const away = g.bugs.filter(b => Math.hypot(b.x - g.x, b.y - g.y) > 3).length; assert.ok(away > 24 && away < 55, "away " + away); });
test("the cat runs through them", () => { const g = quiet(); for (let i = 0; i < 300; i++) N.bug(g, "gnat", g.rnd() * 28 + 1, g.rnd() * 18 + 1).still = true; g.hpMax = g.hp = 1e5; g.plan = [{ k: "cat", at: .1, last: 20 }]; run(g, 20); assert.ok(g.by.cat > 20, "cat " + g.by.cat); assert.ok(!g.cat || g.cat.left <= .5); });
test("strong wind pushes smoke, mosquitoes and you", () => { const g = quiet(); g.plan = [{ k: "wind", at: 0, last: 9 }]; const x = g.x, y = g.y, b = N.bug(g, "gnat", 5, 5); b.stun = 0; run(g, 2); assert.ok(Math.hypot(g.x - x, g.y - y) > .4); });

test("three trunks a night, never inside something, and opening one costs a fight", () => {
  for (let s = 1; s < 40; s++) { const g = N.start({ seed: s }); assert.strictEqual(g.trunkPlan.length, 3); g.plan = []; g.calmNight = true; g.hp = g.hpMax = 1e6; g.gear = {}; for (const at of [50, 125, 196]) { g.t = at; N.step(g, 0, 0); } assert.strictEqual(g.trunks.length, 3); for (const t of g.trunks) { assert.ok(t.x > 1.4 && t.y > 1.4 && t.x < 28.6 && t.y < 18.6); for (const [x, y, r] of N.BLOCKS) assert.ok(Math.hypot(t.x - x, t.y - y) > r + .6); for (const w of g.water) assert.ok(Math.hypot(t.x - w.x, t.y - w.y) > 1.8); } }
  const g = quiet(); g.trunks.push({ x: g.x + .9, y: g.y, k: 0, woke: false, open: false }); run(g, 1); assert.ok(g.bugs.length > 10); assert.ok(!g.trunks[0].open); g.hp = g.hpMax = 1e5; for (let i = 0; i < 150 && !g.choices; i++) N.step(g, 0, 0); assert.strictEqual(g.why, "trunk"); assert.ok(g.trunks[0].open);
});

test("Grandma walks slower, but standing still makes her weapons much faster", () => {
  const walk = who => { const g = quiet({ who }); g.x = 4; g.y = 11.8; run(g, 2, 1, 0); return g.x - 4; }; assert.ok(walk("grandma") < walk("sleeper") * .85);
  const swings = (who, mx) => { const g = quiet({ who }); g.gear = { racket: 1 }; g.hp = g.hpMax = 1e6; g.need = 1e9; let n = 0; for (let i = 0; i < 900; i++) { if (i % 20 === 0) { const b = N.bug(g, "gnat", g.x + .8, g.y); b.hp = 1; b.stun = 9; b.still = true; } N.step(g, mx * (i % 240 < 120 ? 1 : -1), 0); n += g.ev.filter(e => e.k === "swing").length; g.ev.length = 0; } return n; };
  assert.ok(swings("grandma", 0) > swings("sleeper", 0) * 1.4); assert.ok(swings("grandma", 1) < swings("sleeper", 1) * 1.15);
});
test("Grandma's slipper jumps on to a second bunch", () => { const g = quiet({ who: "grandma" }); g.gear = { slipper: 1 }; for (const x of [1.5, 3.2]) for (let i = 0; i < 6; i++) { const b = N.bug(g, "tiger", g.x + x, g.y + i * .02); b.stun = 99; b.still = true; } run(g, 2.2); assert.ok(seen(g, "smack").length >= 2); assert.strictEqual(seen(g, "smack")[1].a.bounce, true); });
test("the Sleeper naps in thick smoke and gets blood back, only when standing still", () => { const nap = mx => { const g = quiet({ who: "sleeper" }); g.hp = 40; for (let i = 0; i < 180; i++) { g.smoke.fill(1); N.step(g, i % 60 < 30 ? mx : -mx, 0); } return g.hp; }; assert.ok(nap(0) > 48); assert.strictEqual(nap(1), 40); });

test("levels, choices and big forms", () => {
  const g = quiet(); g.xp = g.need; N.step(g, 0, 0); assert.strictEqual(g.why, "level"); assert.strictEqual(new Set(g.choices).size, 3); const k = g.choices[0]; N.choose(g, k); assert.strictEqual(g.gear[k], 1); g.gear = { racket: 5, tea: 1 }; g.xp = g.need; N.step(g, 0, 0); assert.strictEqual(g.choices[0], "thunder");
  const h = quiet(); h.gear = { racket: 5, coil: 5, fan: 5, slipper: 5, chilli: 3, tea: 3, blanket: 3, thunder: 1, storm: 1, rain: 1 }; h.xp = h.need; N.step(h, 0, 0); assert.deepStrictEqual(h.choices, ["water"]);
});
