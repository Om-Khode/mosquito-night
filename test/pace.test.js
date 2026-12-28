// Sharpness against speed: pretend machines with different limits, and what the game settles on.
const test = require("node:test"), assert = require("node:assert"), Pace = require("../pace.js");
function play(pace, seconds, each) { const seen = []; let q = pace.quality; for (let t = 0; t < seconds;) { const dt = each(q, t); t += dt; q = pace.feed(dt) || q; seen.push([dt, q]); } const all = seen.reduce((a, [dt]) => a + dt, 0); return { q, least: Math.min(...seen.map(s => s[1])), full: seen.reduce((a, [dt, q]) => a + (q === 1 ? dt : 0), 0) / all }; }
test("a fast machine stays sharp", () => assert.strictEqual(play(Pace(), 120, () => 1 / 60).least, 1));
test("too many dots: fewer dots until it is smooth, and no fewer", () => { const each = q => Math.max(1 / 60, .006 + .026 * q * q), r = play(Pace(), 60, each); assert.ok(each(r.q) <= .0215, r.q); assert.ok(r.q > .6, r.q); });
test("fewer dots do not help: the picture gets its sharpness back", () => { const r = play(Pace(), 300, () => .030); assert.strictEqual(r.q, 1); assert.ok(r.full > .88, r.full); });
test("never less than half", () => assert.ok(play(Pace(), 300, q => .01 + .2 * q * q).least >= .5));
test("a slow minute is forgiven", () => { const p = Pace(), slow = q => .008 + .022 * q * q; play(p, 30, slow); assert.ok(p.quality < 1); play(p, 60, () => 1 / 60); assert.strictEqual(p.quality, 1); });
test("no endless up and down on a machine that is just too weak", () => { const p = Pace(); let last = 1, changes = 0; for (let i = 0; i < 600; i++) { play(p, 1, q => Math.max(1 / 60, .008 + .022 * q * q)); if (p.quality !== last) changes++; last = p.quality; } assert.ok(changes <= 14, changes); });
test("the stutter of a beginning night does not count", () => { const p = Pace(); p.rest(); assert.strictEqual(play(p, 60, (q, t) => t < 1.5 ? .05 : 1 / 60).least, 1); });
test("two nights are not compared with each other", () => { const p = Pace(); while (p.quality === 1) p.feed(.03); const q = p.quality; p.rest(); for (let i = 0; i < 60 + 90; i++) p.feed(.029); assert.ok(p.quality <= q); });
