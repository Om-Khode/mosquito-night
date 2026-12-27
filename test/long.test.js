// Whole nights played to their end. In a file of their own so that they run next to the quick tests.
const test = require("node:test"), assert = require("node:assert"), N = require("../rules.js"), W = require("../nights.js"), E = require("./expert.js");
const run = (g, sec, mx = 0, my = 0, shake = false, each) => { for (let i = 0; i < sec * 60 && !g.over; i++) { if (g.choices) N.choose(g, g.choices[0]); N.step(g, mx, my, shake); if (each) each(g); } return g; };

for (const n of [2, 3, 4, 5, 6, 7]) test("night " + n + " can be played to its end without broken numbers", () => { const g = E.night(N, { seed: 40 + n, who: Object.keys(N.PEOPLE)[n % 5], night: n }); assert.ok(g.over); assert.ok([g.x, g.y, g.hp, g.xp, g.kills, ...g.bugs.map(b => b.x + b.y + b.hp)].every(Number.isFinite)); });
test("the whole longest night with somebody who cannot die: never too many of them, no broken numbers", () => {
  const g = N.start({ seed: 8, night: 7, who: "sweet" }); let most = 0; run(g, 400, .3, .2, false, g => { g.hp = g.hpMax; most = Math.max(most, g.bugs.length); g.ev.length = 0; }); assert.strictEqual(g.over, "sunrise"); assert.ok(g.t > 345); assert.ok(most < 1500, "at most " + most); assert.ok([g.x, g.y, g.xp, ...g.bugs.map(b => b.x + b.y + b.hp)].every(Number.isFinite));
});
