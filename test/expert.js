// A computer player meant to be about as good as the owner, who won the rough test on the first try.
// Looks 2 seconds ahead in 20 directions, assuming that everything chases it. Works with the rough test's rules and with the new ones.
const TAU = Math.PI * 2;
const ORDER = ["racket", "tea", "slipper", "chilli", "blanket", "coil", "fan"];
function tasteFor(S, k, seed) {   // wants one weapon and its partner first, everything else in an order that differs from night to night
  const big = k !== "any" && S.GEAR[k].grows, out = k === "any" ? [] : big ? [k, Object.keys(S.GEAR[big].needs)[1]] : [k], rest = [...S.WEAPONS, ...S.REST].filter(o => !out.includes(o)); let s = seed >>> 0; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 >>> 0) / 4294967296; while (rest.length) out.push(rest.splice(r() * rest.length | 0, 1)[0]); return out;
}
function pick(S, g, order = ORDER) {   // big forms first, then finish what is started, in a fixed order of taste
  const v = k => { const G = S.GEAR[k], l = g.gear[k] || 0, i = order.indexOf(k); if (G.big) return 100; let s = i < 0 ? 0 : 20 - i * 2; if (l) s += 8 + l; if (!G.weapon && g.hp < g.hpMax * .5 && k === "blanket") s += 10; return s; };
  return g.choices.slice().sort((a, b) => v(b) - v(a))[0];
}
const dull = (S, g, order = ORDER) => g.choices.every(k => !S.GEAR[k].big && !g.gear[k] && (order.indexOf(k) < 0 || order.indexOf(k) > 4));   // nothing it wants: asks for other cards
function move(S, g, m, o = {}) {   // m: what it remembers between looks. Returns [x, y, shake]
  if (m.wait > 0) { m.wait--; return m.go; } m.wait = 4;
  const speed = S.speedOf ? S.speedOf(g) : 2.9, near = []; let close = 0, sitting = 0, lines = 0;
  for (const b of g.bugs) { const dx = b.x - g.x, dy = b.y - g.y, d = dx * dx + dy * dy; if (b.mode === "land") { sitting++; continue; } if (b.mode === "home" || b.stun > 0) continue; if (b.mode === "pass") { if (d < 150 && lines++ < 60) near.push([b, Math.sqrt(d) * .2, 3]); continue; } if (d < 30) { near.push([b, Math.sqrt(d), b.kind === "queen" || b.kind === "roach" ? 7 : b.kind === "tiger" ? 2 : 1]); if (d < 3) close++; } }
  near.sort((a, b) => a[1] - b[1]); if (near.length > 170) near.length = 170;
  const calm = 1 / (1 + close * .12), low = g.hp / g.hpMax < .45;
  let goal = null, gd = 1e9; for (const w of g.water) if (w.full) { const d = Math.hypot(w.x - g.x, w.y - g.y) - w.eggs * 1.2; if (d < gd) { gd = d; goal = w; } }
  for (const t of g.trunks || []) if (!t.open) { const d = Math.hypot(t.x - g.x, t.y - g.y) - 4; if (!low && d < gd) { gd = d; goal = t; } }
  if (g.box && !g.box.off && !g.box.wait && !g.cutOn && !low) { const d = Math.hypot(g.box.x - g.x, g.box.y - g.y) - 5; if (d < gd) { gd = d; goal = { x: g.box.x, y: g.box.y + .75 }; } }   // the electrician wants it dark
  // plays the chase forward: 16 first directions, each then bending left, right or not at all
  const N = Math.min(near.length, 100), bx = new Float32Array(N), by = new Float32Array(N), DT = .2, STEPS = o.steps || 9, SP = new Float32Array(N), WT = new Float32Array(N), HOW = new Uint8Array(N), AIM = new Float32Array(N); for (let k = 0; k < N; k++) { const b = near[k][0]; SP[k] = S.KIND[b.kind].speed; WT[k] = near[k][2]; HOW[k] = b.mode === "pass" ? 1 : WT[k] === 7 && (b.mode === "aim" || b.mode === "dash") ? 2 : 0; AIM[k] = b.mode === "aim" ? b.wait : 0; }
  let best = -1e9, go = [0, 0];
  const blocked = (x, y) => { if (x < .75 || y < .75 || x > S.W - .75 || y > S.H - .75) return true; for (const [cx, cy, r] of S.BLOCKS) if ((x - cx) ** 2 + (y - cy) ** 2 < (r + .3) ** 2) return true; for (const [cx, cy, bw, bh] of S.BOXES) if (Math.abs(x - cx) < bw + .3 && Math.abs(y - cy) < bh + .3) return true; return false; };
  const pull = (ux, uy) => { let v = 0; if (goal) { const dx = goal.x - g.x, dy = goal.y - g.y, d = Math.hypot(dx, dy) || 1; v += (ux * dx + uy * dy) / d * (o.goal || 1.2) * calm; } let e = 0; for (const d of g.drops) { const dx = d.x - g.x, dy = d.y - g.y, q = dx * dx + dy * dy; if (q < 64 && q > .04) { const l = Math.sqrt(q); e += (ux * dx + uy * dy) / l * Math.min(4, d.xp * .6 + d.heal * (low ? 2 : .6)) / (1.2 + q); } } return v + e * (o.greed || 1.1); };
  for (let i = -1; i < 16; i++) {
    const a0 = i / 16 * TAU, base = i < 0 ? (goal && Math.hypot(goal.x - g.x, goal.y - g.y) < 1 ? 2.2 * calm : g.who === "grandma" && g.rest !== undefined ? .5 * calm : -.3) : pull(Math.cos(a0), Math.sin(a0));
    for (const bend of i < 0 ? [0] : [0, .42, -.42]) {
      let x = g.x, y = g.y, cost = 0; for (let k = 0; k < N; k++) { bx[k] = near[k][0].x; by[k] = near[k][0].y; }
      for (let q = 0; q < STEPS; q++) {
        const a = a0 + bend * q, ux = i < 0 ? 0 : Math.cos(a), uy = i < 0 ? 0 : Math.sin(a), nx = x + ux * speed * DT, ny = y + uy * speed * DT, w = 1.25 - q * .09; if (blocked(nx, ny)) cost += 1.6 * w; else { x = nx; y = ny; }
        const wall = Math.min(x, y, S.W - x, S.H - y); if (wall < 2.4) cost += (2.4 - wall) * .16;
        for (let k = 0; k < N; k++) { const wt = WT[k], how = HOW[k], dx = x - bx[k], dy = y - by[k], d = Math.sqrt(dx * dx + dy * dy) || 1e-3;
          if (how === 1) { const b = near[k][0]; if (q * DT >= b.wait) { bx[k] += b.vx * DT; by[k] += b.vy * DT; } } else if (how === 2) { const b = near[k][0], tq = q * DT - AIM[k]; if (tq >= 0 && tq < .85) { bx[k] += Math.cos(b.dir) * 9 * DT; by[k] += Math.sin(b.dir) * 9 * DT; } } else { bx[k] += dx / d * SP[k] * DT; by[k] += dy / d * SP[k] * DT; }
          const reach = wt === 7 ? 1.0 : .62; if (d < reach) cost += wt * (reach - d) * w * (o.fear || 1.0) * (low ? 1.5 : 1); }
      }
      let v = base - Math.min(cost, 60); if (g.who === "sleeper" && S.smokeAt) { const m = S.smokeAt(g, x, y); if (m > .35) v += (i < 0 ? 1.6 : .5) * (g.hp < g.hpMax * .85 ? 1 : .3); } if (m.go && i >= 0) v += (Math.cos(a0) * m.go[0] + Math.sin(a0) * m.go[1]) * .3; if (v > best) { best = v; go = i < 0 ? [0, 0] : [Math.cos(a0), Math.sin(a0)]; }
    }
  }
  return m.go = [go[0], go[1], sitting >= 3 || (sitting && low)];
}
function night(S, { seed, who, taste, mod, play, night, shut }) { const g = S.start({ seed, who, mod, night, shut }), m = {}; while (!g.over) { if (g.choices) { while (dull(S, g, taste) && S.reroll(g)); S.choose(g, pick(S, g, taste)); continue; } let [x, y, s] = play === "still" ? [0, 0, true] : move(S, g, m); if (play === "noshake") s = false; S.step(g, x, y, s); g.ev.length = 0; } return g; }
module.exports = { pick, move, night, tasteFor, ORDER };
if (require.main === module) {   // node expert.js <rules file> <nights> [seed]
  const S = require(require("path").resolve(process.argv[2])), n = +process.argv[3] || 4, s0 = +process.argv[4] || 1, who = process.argv[5], R = [];
  for (let i = 0; i < n; i++) { const g = S.start(who ? { seed: s0 + i * 7919, who, mod: JSON.parse(process.env.MOD || "{}") } : s0 + i * 7919), m = {}; while (!g.over) { if (g.choices) { S.choose(g, pick(S, g)); continue; } let [x, y, s] = process.env.PLAY === "still" ? [0, 0, true] : move(S, g, m); if (process.env.PLAY === "noshake") s = false; S.step(g, x, y, s); g.ev.length = 0; } R.push([g.over === "sunrise" ? "won" : "lost", g.t.toFixed(0), "level " + g.level, "kills " + g.kills, "tipped " + g.tipped, "hp " + g.hp.toFixed(0), "lost " + g.lost.toFixed(0)].join(" ")); }
  console.log(R.join("\n"));
}
