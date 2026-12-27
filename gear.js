// Everything you can carry, and what it does each step. Rules only, no drawing. rules.js hands over its tools through link().
const Gear = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let near, hurt, say, puff, fling, dizzy, W, H; const link = A => ({ near, hurt, say, puff, fling, dizzy, W, H } = A);
  // text: what each level adds, in the player's words
  const GEAR = {
    racket: { name: "Electric racket", max: 5, weapon: true, text: ["Swings by itself at the nearest one. Weak in a power cut.", "Hits harder.", "Longer reach.", "Swings in front and behind.", "Swings much faster."] },
    coil: { name: "Mosquito coil", max: 5, weapon: true, text: ["You drop one now and then. Smoke hurts them, and thick smoke hides you.", "Burns longer.", "Thicker smoke.", "Two coils at a time.", "Smoke hangs in the air much longer."] },
    fan: { name: "Table fan", max: 5, weapon: true, text: ["Blows where you walk. Pushes them away, and your smoke too. Dead in a power cut.", "Blows further.", "Rests less, and the wind hurts them.", "Blows wider.", "Never rests."] },
    slipper: { name: "Flying slipper", max: 5, weapon: true, text: ["Smacks the thickest bunch near you.", "Bigger slipper.", "Smacks more often.", "Two smacks in a row.", "Huge slipper, hits like thunder."] },
    gecko: { name: "Pet gecko", max: 5, weapon: true, text: ["Runs along and eats the biggest one near you.", "Eats faster.", "A second gecko.", "Longer tongue, bigger bite.", "A third gecko."] },
    candle: { name: "Citronella candle", max: 5, weapon: true, text: ["Burns around you: they get slow and singed. Gives light in the dark. Goes out in rain.", "Wider ring.", "Hotter.", "Wider ring.", "Much hotter."] },
    cooker: { name: "Pressure cooker", max: 5, weapon: true, text: ["You put it down. Three whistles, then it blows off steam. Lead them there.", "Bigger blast.", "Hotter steam.", "Ready sooner.", "Blows off steam twice."] },
    net: { name: "Mosquito net", max: 5, weapon: true, text: ["Falls on a thick bunch and holds them for a while.", "Bigger net.", "Holds them longer and pulls tight.", "Thrown more often.", "Two nets at a time."] },
    bat: { name: "Bat", max: 5, weapon: true, text: ["Swoops through them again and again. Faster in the dark.", "Sharper teeth.", "Flies faster.", "A second bat.", "A third bat."] },
    plate: { name: "Plate and spoon", max: 5, weapon: true, text: ["Bang! Pushes them all away and leaves them dizzy.", "Louder: reaches further.", "Hurts more, and they stay dizzy longer.", "You bang more often.", "Throws off the ones that sit on you, too."] },
    vacuum: { name: "Vacuum cleaner", max: 5, weapon: true, text: ["Sucks in the small ones near you, then spits them out as a hard ball.", "Sucks from further away.", "Holds more of them. Bigger ball.", "Rests less.", "The ball bursts."] },
    torch: { name: "Torch", max: 5, weapon: true, own: "guard", text: ["Shines behind you. Many fly to the light instead of you. In it, everything hits them twice as hard.", "Hotter.", "Brighter: more of them follow.", "Hotter.", "White hot."] },
    chilli: { name: "Green chilli", max: 3, text: ["Bite it and run faster.", "You run faster still.", "You run like your mouth is on fire."] },
    blanket: { name: "Thicker blanket", max: 3, text: ["Bites hurt less, and you have more blood.", "Bites hurt even less, and more blood again.", "Thick as a mattress: bites hurt least."] },
    tea: { name: "Strong tea", max: 3, text: ["All your weapons work faster.", "All your weapons work faster still.", "Hands shaking. All your weapons fly."] },
    straw: { name: "Long straw", max: 3, text: ["Collect drops from further away.", "Collect drops from even further.", "Collect drops from very far."] },
    thunder: { name: "Thunder racket", max: 1, needs: { racket: 5, tea: 1 }, big: true, text: ["Every hit jumps on to six more."] },
    storm: { name: "Smoke storm", max: 1, needs: { coil: 5, fan: 1 }, big: true, text: ["Coils burn on all sides, and the smoke chokes them twice as fast."] },
    rain: { name: "Slipper rain", max: 1, needs: { slipper: 5, chilli: 1 }, big: true, text: ["Four huge slippers at once, all around you."] },
    lizard: { name: "Monitor lizard", max: 1, needs: { gecko: 5, straw: 1 }, big: true, text: ["Your geckos are gone. One huge lizard swallows whole bunches."] },
    lamps: { name: "Hundred lamps", max: 1, needs: { candle: 5, blanket: 1 }, big: true, text: ["A wide, hot ring of oil lamps. Rain cannot put them out."] },
    steam: { name: "Chilli steam", max: 1, needs: { cooker: 5, chilli: 1 }, big: true, text: ["The steam stays in the air and burns whoever flies in."] },
    canopy: { name: "Bed canopy", max: 1, needs: { net: 5, blanket: 1 }, big: true, text: ["Every ten seconds a net hangs around you for three. Nothing gets in."] },
    vampires: { name: "Vampire bats", max: 1, needs: { bat: 5, straw: 1 }, big: true, text: ["Five bats. Every one they kill gives you a little blood."] },
    band: { name: "Brass band", max: 1, needs: { plate: 5, tea: 1 }, big: true, text: ["Three bangs in a row, each one further than the last."] },
    cyclone: { name: "Cyclone", max: 1, needs: { vacuum: 5, fan: 1 }, big: true, text: ["Sucks them in from all sides and hardly ever rests."] },
    water: { name: "Glass of water", max: 99, text: ["Gives back 30 blood."] },
  };
  const WEAPONS = Object.keys(GEAR).filter(k => GEAR[k].weapon), BIG = Object.keys(GEAR).filter(k => GEAR[k].big), REST = Object.keys(GEAR).filter(k => !GEAR[k].weapon && !GEAR[k].big && k !== "water");
  for (const k of BIG) GEAR[Object.keys(GEAR[k].needs)[0]].grows = k;   // which big form a weapon grows into
  const SLOTS = 4, SLOTS2 = 3;

  const lvl = (g, k) => g.gear[k] || 0, pace = g => (1 - .12 * lvl(g, "tea")) * g.haste;
  const ready = (g, k, every, dt) => { g.cd[k] = Math.min(g.cd[k] ?? every * .4, every * pace(g)) - dt; if (g.cd[k] > 0) return false; g.cd[k] = every * pace(g); return true; };
  const fanReach = g => 3.4 + (lvl(g, "fan") >= 2 ? 1.3 : 0), fanWide = g => lvl(g, "fan") >= 4 ? .75 : .5;
  const candleRing = g => lvl(g, "lamps") ? 2.6 : g.raining ? 0 : [0, 1.15, 1.5, 1.5, 1.9, 2.1][lvl(g, "candle")], candleHeat = g => lvl(g, "lamps") ? 7.5 : [0, 1.5, 1.5, 2.6, 2.6, 4.2][lvl(g, "candle")];

  function racket(g, dt) {
    const L = lvl(g, "racket"); if (!L || !ready(g, "racket", (L >= 5 ? .62 : .95) * (g.power || g.who === "electrician" ? 1 : 1.45), dt)) return;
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
    for (const c of g.coils) { c.left -= dt * (g.raining ? 7 : 1); puff(g, c.x, c.y, (L >= 3 ? 4.8 : 3.4) * dt); } if (g.coils.some(c => c.left <= 0)) g.coils = g.coils.filter(c => c.left > 0);
  }
  function fan(g, dt) { const L = lvl(g, "fan"); if (!L || !g.power) { g.fanOn = 0; return; } if (L >= 5) { g.fanOn = 1; return; } const on = L >= 3 ? 4.5 : 3.2, off = (L >= 3 ? 1.6 : 2.8) * pace(g); g.fanT = ((g.fanT || 0) + dt) % (on + off); g.fanOn = g.fanT < on ? 1 : 0; }
  // the thickest bunches around a spot, best first, never two on top of each other
  function bunches(g, x0, y0, far, r, n, skip = 0) {
    const spots = [], q = Math.ceil(far / .95); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const e = Math.hypot(i, j) * .95, x = x0 + i * .95, y = y0 + j * .95; if (x < 0 || y < 0 || x > W || y > H || e > far || e < skip) continue; let k = 0; near(g, x, y, r, b => k += b.kind === "gnat" || b.kind === "quick" ? 1 : 4); if (k) spots.push([k - e * .32, x, y]); }
    spots.sort((a, b) => b[0] - a[0]); const took = []; for (const s of spots) { if (took.length >= n) break; if (took.every(o => Math.hypot(o[1] - s[1], o[2] - s[2]) > r * 1.3)) took.push(s); } return took;
  }
  function slipper(g, dt) {
    const L = lvl(g, "slipper"), more = []; for (const c of g.smacks) if ((c.in -= dt) <= 0) { const dmg = L >= 5 ? 26 : 12; say(g, "smack", c.x, c.y, { r: c.r, bounce: !!c.bounce }); near(g, c.x, c.y, c.r, b => hurt(g, b, c.bounce ? dmg * .55 : dmg, "slipper")); c.done = true; if (g.who === "grandma" && !c.bounce) for (const s of bunches(g, c.x, c.y, 3, c.r, 1, .9)) { more.push({ x: s[1], y: s[2], r: c.r, in: .24, bounce: true, from: [c.x, c.y] }); say(g, "raise", s[1], s[2], { r: c.r, from: [c.x, c.y] }); } }
    if (g.smacks.length) g.smacks = g.smacks.filter(c => !c.done).concat(more);
    if (!L || !ready(g, "slipper", L >= 3 ? 1.6 : 2.2, dt)) return; const r = L >= 5 ? 1.2 : L >= 2 ? .95 : .72, storm = lvl(g, "rain"), got = bunches(g, g.x, g.y, 3.2, r, storm ? 4 : L >= 4 ? 2 : 1);
    got.forEach((s, i) => { g.smacks.push({ x: s[1], y: s[2], r, in: .22 + (storm ? 0 : i * .28) }); say(g, "raise", s[1], s[2], { r }); }); if (!got.length) g.cd.slipper = .25;
  }
  function gecko(g, dt) {
    const L = lvl(g, "gecko"), big = lvl(g, "lizard"), want = big ? 1 : L >= 5 ? 3 : L >= 3 ? 2 : L ? 1 : 0, reach = big ? 1.9 : L >= 4 ? 1.35 : .95, dmg = big ? 50 : L >= 4 ? 28 : 16; if (g.geckos.length > want) g.geckos.length = want; while (g.geckos.length < want) g.geckos.push({ x: g.x, y: g.y, dir: 0, cd: .5, lick: 0, run: 0 });
    g.geckos.forEach((e, i) => {
      e.cd -= dt; e.lick = Math.max(0, e.lick - dt); if (!e.to || e.to.hp <= 0 || Math.hypot(e.to.x - g.x, e.to.y - g.y) > 4.6) { e.to = null; let best = -1; near(g, g.x, g.y, 4.2, (b, d) => { const v = b.max * 4 + (b.full ? 30 : 0) - d * 6 - Math.hypot(b.x - e.x, b.y - e.y) * 6 + ((i * 7 + b.ph * 9) % 5); if (v > best) { best = v; e.to = b; } }); }
      const a = i * TAU / 3 + g.t * .3, hx = e.to ? e.to.x : g.x + Math.cos(a) * .9, hy = e.to ? e.to.y : g.y + Math.sin(a) * .9, dx = hx - e.x, dy = hy - e.y, d = Math.hypot(dx, dy) || 1, stop = e.to ? reach * .75 : .15; if (d > stop) { const v = Math.min(5.2, d * 6); e.x += dx / d * v * dt; e.y += dy / d * v * dt; e.dir = Math.atan2(dy, dx); e.run += v * dt; }
      if (e.to && d < reach && e.cd <= 0) { e.cd = (big ? .38 : L >= 2 ? .4 : .65) * pace(g); e.lick = .14; e.lx = e.to.x; e.ly = e.to.y; e.dir = Math.atan2(e.to.y - e.y, e.to.x - e.x); say(g, "lick", e.to.x, e.to.y); if (big) near(g, e.lx, e.ly, .75, b => hurt(g, b, dmg, "gecko")); else hurt(g, e.to, dmg, "gecko"); }
    });
  }
  function cooker(g, dt) {   // stands where you put it: three whistles, then the blast
    const L = lvl(g, "cooker"), r = L >= 2 ? 2.6 : 2, dmg = L >= 3 ? 46 : 24; if (L && ready(g, "cooker", L >= 4 ? 4.8 : 6.4, dt)) { g.pots.push({ x: clamp(g.x - Math.cos(g.face) * .5, .5, W - .5), y: clamp(g.y - Math.sin(g.face) * .5, .5, H - .5), t: 0, n: 0, blown: 0 }); say(g, "pot", g.x, g.y); }
    for (const p of g.pots) { p.t += dt; if (p.n < 3 && p.t > .7 + p.n * .7) { p.n++; say(g, "whistle", p.x, p.y, p.n); } const due = 2.8 + p.blown * .9; if (p.blown < (L >= 5 ? 2 : 1) && p.t > due) { p.blown++; say(g, "blast", p.x, p.y, { r }); near(g, p.x, p.y, r, b => { hurt(g, b, dmg, "cooker"); if (b.hp > 0) dizzy(g, b, .4); }); if (lvl(g, "steam")) g.clouds.push({ x: p.x, y: p.y, r: r * .9, left: 5, all: 5 }); } if (p.t > (L >= 5 ? 4.2 : 3.4)) p.done = true; }
    if (g.pots.some(p => p.done)) g.pots = g.pots.filter(p => !p.done);
    for (const c of g.clouds) { c.left -= dt; if (g.tick % 6 === 0) near(g, c.x, c.y, c.r, b => hurt(g, b, 14 * dt * 6, "cooker")); } if (g.clouds.some(c => c.left <= 0)) g.clouds = g.clouds.filter(c => c.left > 0);
  }
  function net(g, dt) {
    const L = lvl(g, "net"), r = L >= 2 ? 1.35 : 1, hold = L >= 3 ? 4.2 : 3, dps = L >= 3 ? 11 : 4.5;
    if (L && ready(g, "net", L >= 4 ? 3.4 : 4.8, dt)) { const got = bunches(g, g.x, g.y, 4.2, r, L >= 5 ? 2 : 1, .8); for (const s of got) { g.nets.push({ x: s[1], y: s[2], r, in: .35, left: hold, all: hold }); say(g, "net", s[1], s[2], { r }); } if (!got.length) g.cd.net = .3; }
    for (const n of g.nets) { if (n.in > 0) { n.in -= dt; continue; } n.left -= dt; near(g, n.x, n.y, n.r, b => { hurt(g, b, dps * dt, "net"); if (b.hp > 0 && !b.still) { dizzy(g, b, .1); if (b.stun > 0) b.vx = b.vy = 0; } }); } if (g.nets.some(n => n.left <= 0)) g.nets = g.nets.filter(n => n.left > 0);
    if (lvl(g, "canopy")) { g.hang = (g.hang ?? 1) - dt; if (g.hang <= 0) { g.hang = 10; g.hung = 3.2; say(g, "canopy", g.x, g.y); near(g, g.x, g.y, 1.4, b => fling(g, b, 5, .5)); } } g.hung = Math.max(0, g.hung - dt);
    if (g.hung) near(g, g.x, g.y, 1.35, b => { hurt(g, b, 14 * dt, "net"); if (b.hp > 0) fling(g, b, 1.5, .1); });
  }
  function bats(g, dt) {   // never stops: picks a bunch, swoops through it, turns round
    const L = lvl(g, "bat"), big = lvl(g, "vampires"), want = big ? 5 : L >= 5 ? 3 : L >= 4 ? 2 : L ? 1 : 0, v = (L >= 3 ? 8.8 : 6.8) * (g.power ? 1 : 1.35), dmg = L >= 2 ? 12 : 8; while (g.bats.length < want) g.bats.push({ x: g.x, y: g.y, dir: g.rnd() * TAU, to: null, t: 0, flap: g.rnd() * 9, id: g.bats.length + 1 }); g.fed = Math.max(0, g.fed - dt);
    for (const c of g.bats) {
      c.t -= dt; c.flap += dt; if (!c.to || c.t <= 0 || Math.hypot(c.to[0] - c.x, c.to[1] - c.y) < .45) { let best = -1e9; c.to = null; for (let i = 0; i < 12 && g.bugs.length; i++) { const b = g.bugs[g.rnd() * g.bugs.length | 0], d = Math.hypot(b.x - g.x, b.y - g.y), e = Math.hypot(b.x - c.x, b.y - c.y); if (d > 5.5 || b.hp <= 0) continue; const s = -Math.abs(e - 2.6) - d * .35; if (s > best) { best = s; c.to = [b.x, b.y]; } } c.to = c.to || [g.x + Math.cos(c.flap + c.id * 2) * 2.4, g.y + Math.sin(c.flap + c.id * 2) * 2.4]; c.t = 1; }
      const a = Math.atan2(c.to[1] - c.y, c.to[0] - c.x), turn = Math.atan2(Math.sin(a - c.dir), Math.cos(a - c.dir)); c.dir += clamp(turn, -8 * dt, 8 * dt); c.x += Math.cos(c.dir) * v * dt; c.y += Math.sin(c.dir) * v * dt;
      near(g, c.x, c.y, .5, b => { if (b.bitten[c.id - 1] > g.t) return; b.bitten[c.id - 1] = g.t + .4; hurt(g, b, dmg, "bat"); say(g, "nip", b.x, b.y); if (big && b.hp <= 0 && g.fed < 1) { g.fed += .34; g.hp = Math.min(g.hpMax, g.hp + .8); } });
    }
  }
  function plate(g, dt) {
    const L = lvl(g, "plate"), R = L >= 2 ? 2.9 : 2.1, dmg = L >= 3 ? 6.5 : 3.5; if (L && ready(g, "plate", L >= 4 ? 2.4 : 3, dt)) g.bangs = lvl(g, "band") ? [[0, 1], [.28, 1.3], [.56, 1.6]] : [[0, 1]]; if (!g.bangs.length) return;
    for (const b of g.bangs) b[0] -= dt; while (g.bangs.length && g.bangs[0][0] <= 0) { const r = R * g.bangs.shift()[1]; say(g, "bang", g.x, g.y, { r }); near(g, g.x, g.y, r, (b, d) => { if (b.mode === "land" && L < 5) return; hurt(g, b, dmg, "plate"); if (b.hp > 0) fling(g, b, 5.5 * (1.15 - d / r * .6), L >= 3 ? 1.2 : .8); }); }
  }
  const inside = { gnat: 1, quick: 1, tiger: 3 };
  function vacuum(g, dt) {   // turns to where most of them are, swallows until it is full, then spits out a ball
    const L = lvl(g, "vacuum"), big = lvl(g, "cyclone"), R = big ? 3.8 : L >= 2 ? 3.6 : 2.7, cap = L >= 3 ? 30 : 16, V = g.vac;
    if (L) {
      if (!V.on && ready(g, "vacuum", big ? 1 : L >= 4 ? 1.7 : 2.7, dt)) { V.on = 2.4; V.n = 0; say(g, "suck", g.x, g.y); } let sx = 0, sy = 0; near(g, g.x, g.y, R, (b, d) => { if (!inside[b.kind]) return; sx += (b.x - g.x) / (d + .3); sy += (b.y - g.y) / (d + .3); });
      const want = sx || sy ? Math.atan2(sy, sx) : g.face, turn = Math.atan2(Math.sin(want - V.dir), Math.cos(want - V.dir)); V.dir += clamp(turn, -6 * dt, 6 * dt); const c = Math.cos(V.dir), s = Math.sin(V.dir), nx = g.x + c * .55, ny = g.y + s * .55;
      if (V.on) {
        V.on = Math.max(0, V.on - dt); near(g, g.x, g.y, R, b => { if (!inside[b.kind] || b.still || b.mode === "land" || V.n >= cap) return; const dx = nx - b.x, dy = ny - b.y, d = Math.hypot(dx, dy) || 1, ahead = (b.x - g.x) * c + (b.y - g.y) * s; if (!big && ahead < d * .55) return; if (d < .32) { V.n += inside[b.kind]; hurt(g, b, b.hp + 1, "vacuum"); say(g, "gulp", b.x, b.y); return; } const v = 5.5 * (1.1 - d / R * .7) * dt; b.x += dx / d * v; b.y += dy / d * v; });
        if (!V.on || V.n >= cap) { V.on = 0; if (V.n) { g.balls.push({ x: nx, y: ny, dir: V.dir, v: 10, r: .32 + V.n * .010, n: V.n, dmg: 18 + V.n * 1.7, left: .8, hit: new Set }); say(g, "spit", nx, ny, { n: V.n }); } }
      }
    }
    for (const q of g.balls) { q.left -= dt; q.x += Math.cos(q.dir) * q.v * dt; q.y += Math.sin(q.dir) * q.v * dt; near(g, q.x, q.y, q.r, b => { if (q.hit.has(b)) return; q.hit.add(b); hurt(g, b, q.dmg, "vacuum"); say(g, "thud", b.x, b.y); }); if (q.left <= 0) { say(g, "burst2", q.x, q.y, { r: L >= 5 ? 1.8 : 0, n: q.n }); if (L >= 5) near(g, q.x, q.y, 1.8, b => hurt(g, b, q.dmg, "vacuum")); } } if (g.balls.some(q => q.left <= 0)) g.balls = g.balls.filter(q => q.left > 0);
  }
  function torch(g, dt) {   // the spot of light trails behind you
    const L = lvl(g, "torch"); if (!L) { g.torch = null; return; } if (!g.torch) g.torch = { x: g.x, y: g.y, dir: g.face + Math.PI, share: 0 }; const q = g.torch, want = g.face + Math.PI, turn = Math.atan2(Math.sin(want - q.dir), Math.cos(want - q.dir)), far = g.power ? 2.2 : 2.6; q.dir += clamp(turn, -3.2 * dt, 3.2 * dt); q.x = clamp(g.x + Math.cos(q.dir) * far, .2, W - .2); q.y = clamp(g.y + Math.sin(q.dir) * far, .2, H - .2); q.share = (L >= 3 ? .6 : .48) * TAU;
    if (g.tick % 6 === 0) near(g, q.x, q.y, 1.05, b => hurt(g, b, [0, 4.5, 9, 9, 17, 32][L] * dt * 6, "torch"));
  }
  function run(g, dt) { fan(g, dt); coil(g, dt); racket(g, dt); slipper(g, dt); gecko(g, dt); cooker(g, dt); net(g, dt); bats(g, dt); plate(g, dt); vacuum(g, dt); torch(g, dt); }

  // ---------- what is offered ----------
  function pool(g) {   // everything that could come up now, and how likely each one is
    const w = WEAPONS.filter(k => lvl(g, k)).length, p = REST.filter(k => lvl(g, k)).length, bag = [];
    for (const k of [...WEAPONS, ...REST]) { const l = lvl(g, k), G = GEAR[k]; if (G.own && G.own !== g.who || !l && g.shut.includes(k) || l >= G.max || (!l && (G.weapon ? w >= SLOTS : p >= SLOTS2))) continue; bag.push([k, l ? 1.5 : G.weapon ? 1.15 : .8]); }
    return bag;
  }
  function offer(g, not = []) {   // not: cards that were just shown, they only fill up what is left. A big form that is ready always comes first
    const big = BIG.find(k => !lvl(g, k) && Object.entries(GEAR[k].needs).every(([n, l]) => lvl(g, n) >= l)), out = big ? [big] : [], all = pool(g);
    for (const bag of [all.filter(([k]) => !not.includes(k)), all.filter(([k]) => not.includes(k))]) while (out.length < 3 && bag.length) { let r = g.rnd() * bag.reduce((a, b) => a + b[1], 0), i = 0; while ((r -= bag[i][1]) > 0 && i < bag.length - 1) i++; out.push(bag.splice(i, 1)[0][0]); }
    return out.length ? out : ["water"];
  }
  function reachable(g, b, k) {   // can big form b still be made once you take k? A fifth weapon or a fourth other thing never comes up
    const has = n => n === k || lvl(g, n) > 0, left = Object.keys(GEAR[b].needs).filter(n => !has(n)), fits = (list, max) => left.filter(n => list.includes(n)).length <= max - list.filter(has).length;
    return !left.some(n => g.shut.includes(n)) && fits(WEAPONS, SLOTS) && fits(REST, SLOTS2);
  }
  function take(g, k) { if (k === "water") g.hp = Math.min(g.hpMax, g.hp + 30); else g.gear[k] = lvl(g, k) + 1; if (k === "blanket") { g.hpMax += 15; g.hp += 15; } }
  return { GEAR, WEAPONS, REST, BIG, SLOTS, SLOTS2, link, run, lvl, pace, pool, offer, reachable, take, fanReach, fanWide, candleRing, candleHeat };
})();
if (typeof module !== "undefined") module.exports = Gear;
