// Everything you can carry, and what it does each step. Rules only, no drawing. rules.js hands over its tools through link().
const Gear = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let near, hurt, say, puff, W, H; const link = A => ({ near, hurt, say, puff, W, H } = A);
  // text: what each level adds, in the player's words
  const GEAR = {
    racket: { name: "Electric racket", max: 5, weapon: true, text: ["Swings by itself at the nearest one. Weak in a power cut.", "Hits harder.", "Longer reach.", "Swings in front and behind.", "Swings much faster."] },
    coil: { name: "Mosquito coil", max: 5, weapon: true, text: ["You drop one now and then. Smoke hurts them, and thick smoke hides you.", "Burns longer.", "Thicker smoke.", "Two coils at a time.", "Smoke hangs in the air much longer."] },
    fan: { name: "Table fan", max: 5, weapon: true, text: ["Blows where you walk. Pushes them away, and your smoke too. Dead in a power cut.", "Blows further.", "Rests less, and the wind hurts them.", "Blows wider.", "Never rests."] },
    slipper: { name: "Flying slipper", max: 5, weapon: true, text: ["Smacks the thickest bunch near you.", "Bigger slipper.", "Smacks more often.", "Two smacks in a row.", "Huge slipper, hits like thunder."] },
    gecko: { name: "Pet gecko", max: 5, weapon: true, text: ["Runs along and eats the biggest one near you.", "Eats faster.", "A second gecko.", "Longer tongue, bigger bite.", "A third gecko."] },
    candle: { name: "Citronella candle", max: 5, weapon: true, text: ["Burns around you: they get slow and singed. Gives light in the dark. Goes out in rain.", "Wider ring.", "Hotter.", "Wider ring.", "Much hotter."] },
    chilli: { name: "Green chilli", max: 3, text: ["Bite it and run faster.", "You run faster still.", "You run like your mouth is on fire."] },
    blanket: { name: "Thicker blanket", max: 3, text: ["Bites hurt less, and you have more blood.", "Bites hurt even less, and more blood again.", "Thick as a mattress: bites hurt least."] },
    tea: { name: "Strong tea", max: 3, text: ["All your weapons work faster.", "All your weapons work faster still.", "Hands shaking. All your weapons fly."] },
    straw: { name: "Long straw", max: 3, text: ["Collect drops from further away.", "Collect drops from even further.", "Collect drops from very far."] },
    thunder: { name: "Thunder racket", max: 1, needs: { racket: 5, tea: 1 }, big: true, text: ["Every hit jumps on to six more."] },
    storm: { name: "Smoke storm", max: 1, needs: { coil: 5, fan: 1 }, big: true, text: ["Coils burn on all sides, and the smoke chokes them twice as fast."] },
    rain: { name: "Slipper rain", max: 1, needs: { slipper: 5, chilli: 1 }, big: true, text: ["Four huge slippers at once, all around you."] },
    water: { name: "Glass of water", max: 99, text: ["Gives back 30 blood."] },
  };
  const WEAPONS = Object.keys(GEAR).filter(k => GEAR[k].weapon), BIG = Object.keys(GEAR).filter(k => GEAR[k].big), REST = Object.keys(GEAR).filter(k => !GEAR[k].weapon && !GEAR[k].big && k !== "water");
  const SLOTS = 4, SLOTS2 = 3;

  const lvl = (g, k) => g.gear[k] || 0, pace = g => (1 - .12 * lvl(g, "tea")) * g.haste;
  const ready = (g, k, every, dt) => { g.cd[k] = Math.min(g.cd[k] ?? every * .4, every * pace(g)) - dt; if (g.cd[k] > 0) return false; g.cd[k] = every * pace(g); return true; };
  const fanReach = g => 3.4 + (lvl(g, "fan") >= 2 ? 1.3 : 0), fanWide = g => lvl(g, "fan") >= 4 ? .75 : .5;
  const candleRing = g => g.raining ? 0 : [0, 1.15, 1.5, 1.5, 1.9, 2.1][lvl(g, "candle")], candleHeat = g => [0, 1.5, 1.5, 2.8, 2.8, 5][lvl(g, "candle")];

  function racket(g, dt) {
    const L = lvl(g, "racket"); if (!L || !ready(g, "racket", (L >= 5 ? .62 : .95) * (g.power ? 1 : 1.45), dt)) return;
    const reach = L >= 3 ? 1.75 : 1.35, dmg = L >= 2 ? 5 : 3; let best = null, bd = 9; near(g, g.x, g.y, reach + .5, (b, d) => { if (d < bd) { bd = d; best = b; } }); if (!best) { g.cd.racket = .1; return; }
    const at = Math.atan2(best.y - g.y, best.x - g.x); let left = 6;
    for (const a of L >= 4 ? [at, at + Math.PI] : [at]) {
      say(g, "swing", g.x, g.y, { dir: a, reach });
      near(g, g.x, g.y, reach, (b, d) => { if (d > .3 && Math.cos(Math.atan2(b.y - g.y, b.x - g.x) - a) < .42) return; say(g, "zap", b.x, b.y, { kind: b.kind }); hurt(g, b, dmg, "racket"); if (lvl(g, "thunder") && left > 0) { left--; chain(g, b, 6, 6, "racket"); } });
    }
  }
  function chain(g, from, n, dmg, by) { const hit = new Set([from]); for (let i = 0; i < n; i++) { let o = null, od = 9; near(g, from.x, from.y, 1.7, (e, d) => { if (!hit.has(e) && d < od) { od = d; o = e; } }); if (!o) break; say(g, "arc", from.x, from.y, { x: o.x, y: o.y }); hit.add(o); hurt(g, o, dmg, by); from = o; } }
  function coil(g, dt) {
    const L = lvl(g, "coil"), storm = lvl(g, "storm"), burns = (L >= 2 ? 11 : 7.5) * (g.who === "sleeper" ? 1.5 : 1);
    if (L && !g.raining && ready(g, "coil", 8.5, dt)) { const n = storm ? 4 : L >= 4 ? 2 : 1; for (let i = 0; i < n; i++) { const a = g.face + Math.PI + i * TAU / n, r = storm ? 1.7 : i ? 1.1 : 0; g.coils.push({ x: clamp(g.x + Math.cos(a) * r, .3, W - .3), y: clamp(g.y + Math.sin(a) * r, .3, H - .3), left: burns, all: burns }); } say(g, "light", g.x, g.y); }
    for (const c of g.coils) { c.left -= dt * (g.raining ? 7 : 1); puff(g, c.x, c.y, (L >= 3 ? 4.6 : 3.1) * dt); } if (g.coils.some(c => c.left <= 0)) g.coils = g.coils.filter(c => c.left > 0);
  }
  function fan(g, dt) { const L = lvl(g, "fan"); if (!L || !g.power) { g.fanOn = 0; return; } if (L >= 5) { g.fanOn = 1; return; } const on = L >= 3 ? 4.5 : 3.2, off = (L >= 3 ? 1.6 : 2.8) * pace(g); g.fanT = ((g.fanT || 0) + dt) % (on + off); g.fanOn = g.fanT < on ? 1 : 0; }
  // the thickest bunches around a spot, best first, never two on top of each other
  function bunches(g, x0, y0, far, r, n, skip = 0) {
    const spots = [], q = Math.ceil(far / .95); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const e = Math.hypot(i, j) * .95, x = x0 + i * .95, y = y0 + j * .95; if (x < 0 || y < 0 || x > W || y > H || e > far || e < skip) continue; let k = 0; near(g, x, y, r, b => k += b.kind === "gnat" || b.kind === "quick" ? 1 : 4); if (k) spots.push([k - e * .32, x, y]); }
    spots.sort((a, b) => b[0] - a[0]); const took = []; for (const s of spots) { if (took.length >= n) break; if (took.every(o => Math.hypot(o[1] - s[1], o[2] - s[2]) > r * 1.3)) took.push(s); } return took;
  }
  function slipper(g, dt) {
    const L = lvl(g, "slipper"), more = []; for (const c of g.smacks) if ((c.in -= dt) <= 0) { const dmg = L >= 5 ? 22 : 10; say(g, "smack", c.x, c.y, { r: c.r, bounce: !!c.bounce }); near(g, c.x, c.y, c.r, b => hurt(g, b, c.bounce ? dmg * .55 : dmg, "slipper")); c.done = true; if (g.who === "grandma" && !c.bounce) for (const s of bunches(g, c.x, c.y, 3, c.r, 1, .9)) { more.push({ x: s[1], y: s[2], r: c.r, in: .24, bounce: true, from: [c.x, c.y] }); say(g, "raise", s[1], s[2], { r: c.r, from: [c.x, c.y] }); } }
    if (g.smacks.length) g.smacks = g.smacks.filter(c => !c.done).concat(more);
    if (!L || !ready(g, "slipper", L >= 3 ? 1.7 : 2.5, dt)) return; const r = L >= 5 ? 1.15 : L >= 2 ? .9 : .65, storm = lvl(g, "rain"), got = bunches(g, g.x, g.y, 3.2, r, storm ? 4 : L >= 4 ? 2 : 1);
    got.forEach((s, i) => { g.smacks.push({ x: s[1], y: s[2], r, in: .22 + (storm ? 0 : i * .28) }); say(g, "raise", s[1], s[2], { r }); }); if (!got.length) g.cd.slipper = .25;
  }
  function gecko(g, dt) {
    const L = lvl(g, "gecko"), want = L >= 5 ? 3 : L >= 3 ? 2 : L ? 1 : 0, reach = L >= 4 ? 1.35 : .95, dmg = L >= 4 ? 26 : 13; while (g.geckos.length < want) g.geckos.push({ x: g.x, y: g.y, dir: 0, cd: .5, lick: 0, run: 0 });
    g.geckos.forEach((e, i) => {
      e.cd -= dt; e.lick = Math.max(0, e.lick - dt); if (!e.to || e.to.hp <= 0 || Math.hypot(e.to.x - g.x, e.to.y - g.y) > 4.6) { e.to = null; let best = -1; near(g, g.x, g.y, 4.2, (b, d) => { const v = b.max * 4 + (b.full ? 30 : 0) - d * 6 - Math.hypot(b.x - e.x, b.y - e.y) * 6 + ((i * 7 + b.ph * 9) % 5); if (v > best) { best = v; e.to = b; } }); }
      const a = i * TAU / 3 + g.t * .3, hx = e.to ? e.to.x : g.x + Math.cos(a) * .9, hy = e.to ? e.to.y : g.y + Math.sin(a) * .9, dx = hx - e.x, dy = hy - e.y, d = Math.hypot(dx, dy) || 1, stop = e.to ? reach * .75 : .15; if (d > stop) { const v = Math.min(5.2, d * 6); e.x += dx / d * v * dt; e.y += dy / d * v * dt; e.dir = Math.atan2(dy, dx); e.run += v * dt; }
      if (e.to && d < reach && e.cd <= 0) { e.cd = (L >= 2 ? .5 : .8) * pace(g); e.lick = .14; e.lx = e.to.x; e.ly = e.to.y; e.dir = Math.atan2(e.to.y - e.y, e.to.x - e.x); say(g, "lick", e.to.x, e.to.y); hurt(g, e.to, dmg, "gecko"); }
    });
  }
  function run(g, dt) { fan(g, dt); coil(g, dt); racket(g, dt); slipper(g, dt); gecko(g, dt); }

  // ---------- what is offered ----------
  function offer(g) {
    const big = BIG.find(k => !lvl(g, k) && Object.entries(GEAR[k].needs).every(([n, l]) => lvl(g, n) >= l)), out = big ? [big] : [], w = WEAPONS.filter(k => lvl(g, k)).length, p = REST.filter(k => lvl(g, k)).length, bag = [];
    for (const k of [...WEAPONS, ...REST]) { const l = lvl(g, k), G = GEAR[k]; if (l >= G.max || (!l && (G.weapon ? w >= SLOTS : p >= SLOTS2))) continue; bag.push([k, l ? 1.5 : G.weapon ? 1.15 : .8]); }
    while (out.length < 3 && bag.length) { let r = g.rnd() * bag.reduce((a, b) => a + b[1], 0), i = 0; while ((r -= bag[i][1]) > 0 && i < bag.length - 1) i++; out.push(bag.splice(i, 1)[0][0]); }
    return out.length ? out : ["water"];
  }
  function take(g, k) { if (k === "water") g.hp = Math.min(g.hpMax, g.hp + 30); else g.gear[k] = lvl(g, k) + 1; if (k === "blanket") { g.hpMax += 15; g.hp += 15; } }
  return { GEAR, WEAPONS, REST, BIG, SLOTS, SLOTS2, link, run, lvl, pace, offer, take, fanReach, fanWide, candleRing, candleHeat };
})();
if (typeof module !== "undefined") module.exports = Gear;
