const test = require("node:test"), assert = require("node:assert"), N = require("../rules.js"), W = require("../nights.js"), E = require("./expert.js");
const run = (g, sec, mx = 0, my = 0, shake = false, each) => { for (let i = 0; i < sec * 60 && !g.over; i++) { if (g.choices) N.choose(g, g.choices[0]); N.step(g, mx, my, shake); if (each) each(g); } return g; };
const quiet = (o = {}) => { const g = N.start({ seed: 5, ...o }); g.plan = []; g.trunkPlan = []; g.calmNight = true; for (const w of g.water) w.due = 1e9; g.gear = {}; g.hp = g.hpMax = 1e6; g.need = 1e9; return g; };
const waves = (g, kind, sec) => { g.gear = {}; g.plan = []; g.trunkPlan = []; g.hp = g.hpMax = 1e9; g.need = 1e9; g.mod.flow = 0; const at = [], old = new Set; run(g, sec, 0, 0, false, g => { for (const b of g.bugs) if (b.kind === kind && !old.has(b)) { old.add(b); at.push(g.t); b.hp = 1e9; } g.ev.length = 0; for (const b of g.bugs) if (b.kind !== kind) b.hp = 0; }); return at; };

// ---------- the seven nights ----------
test("seven nights, each with a name and its own rule in words", () => { assert.strictEqual(W.NIGHTS.length, 7); for (const n of W.NIGHTS) assert.ok(n.name && n.text && n.text.length < 90, n.name); assert.strictEqual(new Set(W.NIGHTS.map(n => n.name)).size, 7); });
test("the first night is the night everyone knows", () => { const a = run(N.start({ seed: 9 }), 20, 1, 0), b = run(N.start({ seed: 9, night: 1 }), 20, 1, 0); assert.deepStrictEqual([a.x, a.kills, a.bugs.length, a.mod], [b.x, b.kills, b.bugs.length, b.mod]); });
test("every night keeps the rules of the ones before it", () => { for (let n = 2; n <= 7; n++) { const a = W.rulesFor(n - 1), b = W.rulesFor(n); for (const k of Object.keys(a)) assert.ok(k in b, n + k); assert.ok(Object.keys(b).length > Object.keys(a).length, "night " + n + " adds something"); } });
test("a night number that does not exist is the nearest one that does", () => { assert.deepStrictEqual(W.rulesFor(99), W.rulesFor(7)); assert.deepStrictEqual(W.rulesFor(-3), W.rulesFor(1)); assert.deepStrictEqual(W.rulesFor(NaN), W.rulesFor(1)); });
test("night 2: the whole floor stays wet, and tipped water is back in half the time", () => {
  const g = quiet({ night: 2 }); assert.ok(N.isWet(g, 20, 15)); run(g, 60, 0, 0); assert.ok(N.isWet(g, 20, 15)); assert.ok(!N.isWet(quiet({ night: 1 }), 20, 15));
  const back = night => { const g = quiet({ night }), w = g.water[0]; g.x = w.x - .9; g.y = w.y; run(g, 1.2); assert.ok(!w.full); g.x = 15; g.y = 12; const t = g.t; run(g, 90, 0, 0, false, g => { if (w.full) g.over = "stop"; }); return g.t - t; }; assert.ok(back(2) < back(1) * .6);
});
test("night 3: the big ones come in pairs", () => { const at = night => waves(N.start({ seed: 4, night }), "roach", 90); assert.strictEqual(at(2).length, 1); assert.strictEqual(at(3).length, 2); });
test("night 4: three power cuts, and no two surprises at once", () => {
  for (let s = 1; s < 60; s++) { const g = N.start({ seed: s, night: 4 }), p = g.plan.slice().sort((a, b) => a.at - b.at); assert.strictEqual(p.filter(q => q.k === "cut").length, 3); assert.ok(p.length >= 5); for (let i = 1; i < p.length; i++) assert.ok(p[i].at >= p[i - 1].at + p[i - 1].last + 5, "seed " + s); assert.ok(p[p.length - 1].at + p[p.length - 1].last < N.NIGHT); assert.ok(p[0].at > 25); }
  assert.strictEqual(N.start({ seed: 3, night: 3 }).plan.filter(q => q.k === "cut").length, 1);
});
test("night 5: one that drinks and gets away comes back as a tiger", () => {
  const go = (night, dry) => { const g = quiet({ night }); if (dry) for (const w of g.water) { w.full = false; w.wait = 1e9; } const w = g.water[1], b = N.bug(g, "gnat", dry ? .5 : w.x + 1.5, dry ? 12 : w.y); b.mode = "home"; b.full = true; b.to = dry ? null : w; b.out = Math.PI; run(g, 8); return g.bugs.filter(b => b.kind === "tiger" && !b.full).length; };
  assert.deepStrictEqual([go(4), go(5), go(5, true)], [0, 1, 1]);
});
test("night 5: a tiger that gets away is gone, so they do not come back for ever", () => { const g = quiet({ night: 5 }), w = g.water[1], b = N.bug(g, "tiger", w.x + 1, w.y); b.mode = "home"; b.full = true; b.to = w; run(g, 5); assert.strictEqual(g.bugs.length, 0); });
test("night 6: a second mother", () => { assert.strictEqual(waves(N.start({ seed: 4, night: 5 }), "queen", 298).length, 1); const at = waves(N.start({ seed: 4, night: 6 }), "queen", 298); assert.strictEqual(at.length, 2); assert.ok(at[0] < 190); });
test("night 7: the sun comes up one hour later by the clock", () => {
  const len = night => { const g = quiet({ night }); run(g, 400, 0, 0, false, g => { g.ev.length = 0; }); assert.strictEqual(g.over, "sunrise"); return g.t; }; assert.ok(Math.abs(len(6) - 300) < .1); assert.ok(Math.abs(len(7) - 346) < 1); assert.strictEqual(N.start({ night: 7 }).last, 346);
});
test("night 7: they keep coming during the extra hour", () => { const g = N.start({ seed: 2, night: 7 }), n = g.waves.filter(w => w.at > 300).length; assert.ok(n >= 3); assert.strictEqual(N.start({ seed: 2, night: 6 }).waves.filter(w => w.at > 305).length, 0); });
// ---------- closed weapons ----------
test("closed weapons are never offered, unless you started with one", () => {
  for (const who of ["sleeper", "sweet"]) { const g = N.start({ seed: 1, who, shut: ["plate", "bat", "net"] }); let got = new Set; for (let i = 0; i < 300; i++) for (const k of N.offer(g)) got.add(k); assert.ok(!got.has("bat") && !got.has("net")); assert.strictEqual(got.has("plate"), who === "sweet"); assert.ok(got.has("racket")); }
  const g = N.start({ seed: 1 }); let got = new Set; for (let i = 0; i < 300; i++) for (const k of N.offer(g)) got.add(k); assert.ok(got.has("bat"));
});

// ---------- goals ----------
const fresh = () => W.fresh(), names = l => l.map(q => q.key);
test("at the start: two people, six weapons, one night", () => { const s = fresh(); assert.deepStrictEqual(W.peopleOpen(s), ["sleeper", "grandma"]); assert.deepStrictEqual(W.shut(s).sort(), ["bat", "cooker", "net", "plate", "vacuum"]); assert.strictEqual(W.nightsOpen(s), 1); });
test("every person and every closed weapon has exactly one goal, told in a few words", () => { const keys = Object.keys(W.GOALS); assert.deepStrictEqual(keys.slice().sort(), ["bat", "cooker", "electrician", "guard", "net", "plate", "sweet", "vacuum"]); for (const k of keys) { const q = W.GOALS[k]; assert.ok(q.text && q.of >= 1); assert.ok(q.who ? N.PEOPLE[k] : N.GEAR[k].weapon, k); } });
test("goals are reached during the night, once, and stay reached", () => {
  const s = fresh(), g = N.start({ seed: 1 }); assert.deepStrictEqual(W.check(s, g), []); g.tipped = 9; assert.deepStrictEqual(W.check(s, g), []); assert.strictEqual(s.best.guard, 9); g.tipped = 10; assert.deepStrictEqual(names(W.check(s, g)), ["guard"]); assert.deepStrictEqual(W.check(s, g), []); assert.ok(W.peopleOpen(s).includes("guard"));
  g.darkKills = 499; assert.deepStrictEqual(W.check(s, g), []); g.darkKills = 500; assert.deepStrictEqual(names(W.check(s, g)), ["electrician"]);
  const next = N.start({ seed: 2 }); W.check(s, next); assert.strictEqual(s.best.electrician, 500); assert.ok(W.peopleOpen(s).includes("electrician"));
});
test("weapon goals: trunks, shaking, a jackpot, staying alive, a big form", () => {
  const got = f => { const s = fresh(), g = N.start({ seed: 1 }); f(g); const l = names(W.check(s, g)); for (const k of l) assert.ok(!W.shut(s).includes(k)); return l; };
  assert.deepStrictEqual(got(g => { g.opened = 2; }), ["cooker"]); assert.deepStrictEqual(got(g => { g.gear.thunder = 1; }), ["vacuum"]); assert.deepStrictEqual(got(g => { g.t = 185; }), ["bat"]);
  const g = quiet(); for (let i = 0; i < 6; i++) { const b = N.bug(g, "gnat", g.x, g.y); b.mode = "land"; b.wait = 9; } run(g, .1); run(g, .1, 0, 0, true); const s = fresh(); assert.deepStrictEqual(names(W.check(s, g)), ["net"]);
  const h = quiet(), w = h.water[0]; w.eggs = 5; h.x = w.x - .9; h.y = w.y; run(h, 1.2); assert.deepStrictEqual(names(W.check(fresh(), h)), ["plate"]);
});
test("a sunrise opens the next night and Sweet blood, and is remembered for that person", () => {
  const s = fresh(), g = N.start({ seed: 1, night: 1, who: "grandma" }); g.over = "sunrise"; assert.ok(names(W.check(s, g)).includes("sweet")); assert.strictEqual(W.won(s, g), true); assert.strictEqual(W.nightsOpen(s), 2); assert.deepStrictEqual(s.won[0], ["grandma"]); assert.strictEqual(W.won(s, g), false); assert.deepStrictEqual(s.won[0], ["grandma"]);
  const lost = N.start({ seed: 1, night: 2 }); lost.over = "bitten"; assert.strictEqual(W.won(s, lost), false); assert.strictEqual(W.nightsOpen(s), 2); const last = N.start({ seed: 1, night: 7 }); last.over = "sunrise"; W.won(s, last); assert.ok(W.nightsOpen(s) <= 7);
});
test("winning an early night again does not open a later one", () => { const s = fresh(); for (const who of ["sleeper", "grandma"]) { const g = N.start({ seed: 1, night: 1, who }); g.over = "sunrise"; W.won(s, g); } assert.strictEqual(W.nightsOpen(s), 2); });

// ---------- what is saved ----------
test("a save survives being written and read", () => { const s = fresh(), g = N.start({ seed: 1, night: 1 }); g.over = "sunrise"; g.tipped = 12; W.check(s, g); W.won(s, g); s.who = "guard"; s.night = 2; s.mute = true; s.knows.water = 1; s.tries.push({ night: 1, won: true, who: "guard", t: 300, at: "5:30 AM", level: 30, kills: 9000, tipped: 12, opened: 1, seen: ["cut"], gear: "Torch 5" }); assert.deepStrictEqual(W.mend(JSON.parse(JSON.stringify(s))), s); });
test("a broken save never stops the game: what cannot be read is dropped, the rest is kept", () => {
  for (const bad of [null, undefined, 7, "x", [], {}, { tries: 5 }, { done: {}, won: "x", best: 4, who: 9, night: "z", knows: [] }, { tries: [null, 4, {}, { won: true }] }, { won: [null, 5, { a: 1 }], night: 1e9 }, { done: ["guard", "guard", "nobody", null, 3], best: { guard: NaN, net: "9", bat: -4, x: 1 } }, { won: [["sleeper"], [], [], [], [], [], [], ["sleeper"]] }]) {
    const s = W.mend(bad); assert.deepStrictEqual(Object.keys(s).sort(), Object.keys(fresh()).sort()); assert.strictEqual(s.won.length, 7); assert.ok(W.peopleOpen(s).includes(s.who)); assert.ok(s.night >= 1 && s.night <= W.nightsOpen(s) && s.night % 1 === 0); assert.ok(Object.values(s.best).every(v => Number.isFinite(v) && v >= 0)); assert.ok(N.start({ who: s.who, night: s.night, shut: W.shut(s) }).hp > 0); for (const t of s.tries) assert.ok(typeof t.gear === "string" && Number.isFinite(t.kills));
  }
  const s = W.mend({ done: ["guard", "nobody"], who: "guard", won: "x", mute: true }); assert.deepStrictEqual([s.done, s.who, s.mute], [["guard"], "guard", true]);
});
test("text in a save is never trusted as page code", () => { const s = W.mend({ done: [], tries: [{ won: false, who: "<img>", gear: "<script>x</script>", at: "<b>", t: 1, level: 1, kills: 1, tipped: 1, opened: 1 }] }); assert.ok(!JSON.stringify(s).includes("<")); });
test("what was done in the play tests counts", () => {
  const s = W.mend({ who: "sweet", mute: false, knows: { water: 1 }, tries: [{ won: false, who: "sleeper", t: 246, at: "4:19 AM", level: 24, kills: 8195, tipped: 11, opened: 3, seen: ["cut"], gear: "Mosquito coil 5, Smoke storm, Thunder racket" }, { won: true, who: "electrician", t: 300, at: "5:30 AM", level: 31, kills: 15748, tipped: 10, opened: 3, gear: "Brass band" }, { won: false, who: "sweet", t: 73, at: "12:34 AM", level: 13, kills: 1533, tipped: 2, opened: 1, gear: "Bat 2" }] });
  assert.deepStrictEqual(s.done.slice().sort(), ["bat", "cooker", "electrician", "guard", "sweet", "vacuum"]); assert.strictEqual(W.nightsOpen(s), 2); assert.deepStrictEqual(s.won[0], ["electrician"]); assert.strictEqual(s.who, "sweet"); assert.strictEqual(s.tries.length, 3); assert.strictEqual(s.tries[0].night, 1); assert.deepStrictEqual(W.shut(s).sort(), ["net", "plate"]);
});
