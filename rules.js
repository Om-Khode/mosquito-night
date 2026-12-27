// The night itself: swarm, air, water, surprises. Rules only, no drawing, so computer players can run whole nights quickly. Units are metres and seconds.
const Rules = ((Gear, People, Nights) => {
  const W = 30, H = 20, NIGHT = 300, CELL = .25, GX = W / CELL, GY = H / CELL, DT = 1 / 60, TAU = Math.PI * 2, { lvl } = Gear, { PEOPLE } = People;
  const ramp = (t, pts) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + (v - u) * Math.max(0, t - a) / (b - a); } return pts[pts.length - 1][1]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const KIND = {   // what the swarm is made of
    gnat: { hp: 2, speed: 1.75, bite: 3, xp: 1, r: .13 }, quick: { hp: 3, speed: 2.7, bite: 3, xp: 1, r: .12 }, tiger: { hp: 16, speed: 1.55, bite: 7, xp: 4, r: .2 },
    roach: { hp: 110, speed: 2.1, bite: 16, xp: 0, r: .34 }, queen: { hp: 1100, speed: 1.7, bite: 22, xp: 0, r: .55 },
  };
  // things that stand in the way: circles [x, y, r] and boxes [x, y, half width, half height]
  const BLOCKS = [[2.7, 2.7, 1.55], [2.7, 1, 1.55], [1, 2.7, 1.55], [1, 1, 1.9]], BOXES = [[15, 8.6, .62, 1.05]];
  const WATER = [["bucket", 23.6, 4.6], ["tyre", 6.2, 15.2], ["tub", 27.2, 14.2], ["pot", 14.2, 17.2], ["drum", 9.6, 3.6]];
  const SURPRISE = { cut: [26, 34], rain: [18, 24], truck: [15, 17], fire: [15, 18], cat: [16, 20], wind: [12, 16] };   // how long each one lasts
  const NEWS = {   // name, and what it does to you in a few words
    cut: ["Power cut", "Racket weak, fan dead, and more of them come."], rain: ["Rain", "Coils and candles go out. The floor gets slippery, and water fills up again."], truck: ["The fogging truck", "Thick smoke everywhere. It hides you and chokes them."],
    fire: ["Wedding fireworks", "Most of them fly off to watch. Breathe, tip water, open trunks."], cat: ["A cat", "It hunts them. Stay close to it."], wind: ["Strong wind", "Blows smoke, mosquitoes and you the same way."],
  };
  const MOD = { flow: 1, strong: 1, late: 1.6, bite: .9, heal: 1, refill: 62, wet: false, pairs: false, cuts: 1, turn: false, mothers: 1, longer: 0, picks: 0 };   // later nights change these, see nights.js. late: how much tougher they get towards the morning
  const SWITCH = { x: 14.9, y: .5, dark: 14, rest: 26 };   // the electrician's box: how long the power stays off, and how long until it can be used again
  const LIT = 1.25 ** 2, SHAKE = 6, EGGS = 6, JACKPOT = 4.5, OPEN = 3, ROLLS = 3, SKIPS = 2, SIPPED = 20;   // seconds between two shakes; most eggs in one water; seconds to open a trunk; how often a night you can ask for other cards or skip, and the blood you get for skipping

  function start({ seed = 1, who = "sleeper", mod = {}, night = 1, shut = [] } = {}) {   // shut: weapons that are not open yet
    let s = seed >>> 0; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {
      t: 0, tick: 0, rnd, who, night: Nights.nr(night), last: NIGHT, shut, mod: { ...MOD, ...Nights.rulesFor(night), ...mod }, over: null, x: 15, y: 11.2, ox: 15, oy: 11.2, tx: 0, ty: 0, face: 0, moving: false, slide: [0, 0], shakeIn: 0, rest: 0, haste: 1, napping: false, hp: 100, hpMax: 100, level: 1, xp: 0, need: 5, pickup: 1.15, gift: 0, found: 0, choices: null, why: "", rolls: ROLLS, skips: SKIPS, gear: { [PEOPLE[who].first]: 1 }, seen: { x: 15, y: 11.2 }, hidden: false,
      bugs: [], drops: [], coils: [], geckos: [], smacks: [], wet: [], damp: 0, trunks: [], smoke: new Float32Array(GX * GY), spare: new Float32Array(GX * GY), breeze: [0, 0], power: true, raining: false, fog: null, fire: null, cat: null, gust: null, fanOn: 0, cd: {}, sore: 0, force: 1, cutOn: false, box: who === "electrician" ? { x: SWITCH.x, y: SWITCH.y, k: 0, off: 0, wait: 0 } : null, pots: [], clouds: [], nets: [], hung: 0, bats: [], fed: 0, bangs: [], vac: { on: 0, n: 0, dir: 0 }, balls: [], torch: null,
      kills: 0, darkKills: 0, shookMost: 0, jackpots: 0, tipped: 0, opened: 0, lost: 0, by: {}, ev: [], hash: [], queen: null, spawnDue: 0, water: WATER.map(([kind, x, y], i) => ({ kind, x, y, full: true, eggs: 1, tip: 0, wait: 0, due: rnd() * 2, i })),
    };
    g.mod.flow *= PEOPLE[who].flow || 1; g.mod.bite *= PEOPLE[who].bite || 1; g.last += g.mod.longer; g.early = g.mod.picks; if (g.mod.wet) g.damp = 12; for (let i = 0; i < W * H; i++) g.hash.push([]);
    g.plan = plan(g); g.trunkPlan = trunkPlan(g); g.waves = WAVES.filter(([, , only]) => !only || only(g.mod)).map(([at, f]) => ({ at: at + (rnd() - .5) * 12, f })); return g;
  }
  function plan(g) {   // surprises at random times, one after another: four, always with a power cut. With more power cuts, two others
    const others = ["rain", "truck", "fire", "cat", "wind"], ks = Array(g.mod.cuts).fill("cut"), all = Math.max(4, g.mod.cuts + 2); while (ks.length < all) ks.push(others.splice(g.rnd() * others.length | 0, 1)[0]);
    for (let i = all - 1; i > 0; i--) { const j = g.rnd() * (i + 1) | 0; [ks[i], ks[j]] = [ks[j], ks[i]]; } const last = ks.map(k => SURPRISE[k][0] + g.rnd() * (SURPRISE[k][1] - SURPRISE[k][0]));
    const from = 34, to = 282, gap = 14, free = to - from - last.reduce((a, b) => a + b, 0) - gap * (all - 1), cuts = ks.map(() => g.rnd() * free).sort((a, b) => a - b); let used = from;
    return ks.map((k, i) => { const at = used + cuts[i]; used += last[i] + gap; return { k, at, last: last[i] }; });
  }
  function trunkPlan(g) {
    const out = []; for (const [a, b] of [[24, 44], [92, 122], [160, 194]]) { let x, y, tries = 0; do { x = 1.6 + g.rnd() * (W - 3.2); y = 1.6 + g.rnd() * (H - 3.2); } while (tries++ < 500 && (BLOCKS.some(([p, q, r]) => Math.hypot(x - p, y - q) < r + .9) || BOXES.some(([p, q, w, h]) => Math.abs(x - p) < w + .9 && Math.abs(y - q) < h + .9) || WATER.some(([, p, q]) => Math.hypot(x - p, y - q) < 2) || out.some(o => Math.hypot(x - o.x, y - o.y) < 5))); out.push({ at: a + g.rnd() * (b - a), x, y }); }
    return out;
  }
  const say = (g, k, x, y, a) => g.ev.push({ k, x, y, a }), news = (g, text, does, last) => say(g, "news", 0, 0, { text, does, last });
  const speedOf = g => 2.75 * PEOPLE[g.who].speed * (1 + .11 * lvl(g, "chilli"));

  // ---------- air: a slow breeze, a gust now and then, and the fan. Smoke and mosquitoes both ride on it ----------
  const air = [0, 0, 0];   // x, y, and how much of it comes from the fan
  function wind(g, x, y) {
    air[0] = g.breeze[0]; air[1] = g.breeze[1]; air[2] = 0; if (!g.fanOn) return;
    const dx = x - g.x, dy = y - g.y, c = Math.cos(g.face), s = Math.sin(g.face), a = dx * c + dy * s, b = Math.abs(dy * c - dx * s), R = Gear.fanReach(g);
    if (a > -.1 && a < R && b < .35 + a * Gear.fanWide(g)) { const v = 6.2 * (1 - a / R) + 1.2; air[0] += c * v; air[1] += s * v; air[2] = v; }
  }
  function drift(g, dt) {
    const a = g.smoke, b = g.spare, fade = Math.exp(-dt * (g.raining ? 1.6 : lvl(g, "coil") >= 5 ? .10 : .22));
    if (!g.fog && !g.coils.length && !a.some(v => v > .002)) { a.fill(0); return; }   // clean air: nothing to move
    const near2 = g.fanOn ? (Gear.fanReach(g) + 1) ** 2 : 0;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      if (near2 && ((i + .5) * CELL - g.x) ** 2 + ((j + .5) * CELL - g.y) ** 2 < near2 * 3) wind(g, (i + .5) * CELL, (j + .5) * CELL); const u = clamp(i - air[0] * dt / CELL, 0, GX - 1.001), v = clamp(j - air[1] * dt / CELL, 0, GY - 1.001), p = u | 0, q = v | 0, f = u - p, h = v - q, k = q * GX + p;
      b[j * GX + i] = ((a[k] * (1 - f) + a[k + 1] * f) * (1 - h) + (a[k + GX] * (1 - f) + a[k + GX + 1] * f) * h) * fade;
    }
    for (let j = 1; j < GY - 1; j++) for (let i = 1; i < GX - 1; i++) { const k = j * GX + i; a[k] = b[k] * .86 + (b[k - 1] + b[k + 1] + b[k - GX] + b[k + GX]) * .035; }   // spreads out slowly
  }
  const smokeAt = (g, x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : g.smoke[(y / CELL | 0) * GX + (x / CELL | 0)];
  function puff(g, x, y, amount) { const i = x / CELL | 0, j = y / CELL | 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const a = i + p, b = j + q; if (a > 0 && b > 0 && a < GX - 1 && b < GY - 1) { const k = b * GX + a; g.smoke[k] = Math.min(1.6, g.smoke[k] + amount * (p || q ? .5 : 1)); } } }

  // ---------- wet floor ----------
  const isWet = (g, x, y) => { if (g.damp > 0) return true; for (const p of g.wet) if ((x - p.x) ** 2 + (y - p.y) ** 2 < p.r * p.r) return true; return false; };
  function spill(g, w) { const c = Math.cos(w.dir), s = Math.sin(w.dir); for (let i = 0; i < 5; i++) g.wet.push({ x: w.x + c * i * 1.35, y: w.y + s * i * 1.35, r: 1.7 - i * .16, left: 26 - i * 1.5 }); }
  function dry(g, dt) { g.damp = g.raining || g.mod.wet ? 12 : Math.max(0, g.damp - dt); for (const p of g.wet) p.left -= dt; if (g.wet.length && g.wet.some(p => p.left <= 0)) g.wet = g.wet.filter(p => p.left > 0); }

  // ---------- the swarm ----------
  const TOUGH = { gnat: 6, quick: 6, tiger: 4, roach: 4, queen: 4 };
  function bug(g, kind, x, y) {
    const K = KIND[kind], late = Math.max(0, g.t - 70) / 230, hp = K.hp * g.mod.strong * (1 + late * late * TOUGH[kind] * g.mod.late), b = { kind, x, y, ox: x, oy: y, tx: 0, ty: 0, vx: 0, vy: 0, hp, max: hp, mode: "fly", wait: 0, stun: 0, sips: 0, ph: g.rnd() * TAU, sp: K.speed * (.88 + g.rnd() * .24), dir: 0, hurt: 0, ax: 0, ay: 0, full: false, px: 0, py: 0, cough: 0, slow: 1, still: false, to: null, out: 0, slid: 0, struck: false, knock: 0, lay: 3, bitten: [0, 0, 0, 0, 0] };   // every field from the start: that keeps the browser fast
    g.bugs.push(b); return b;
  }
  const near = (g, x, y, r, f) => { const x0 = clamp(x - r | 0, 0, W - 1), x1 = clamp(x + r | 0, 0, W - 1), y0 = clamp(y - r | 0, 0, H - 1), y1 = clamp(y + r | 0, 0, H - 1); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const b of g.hash[j * W + i]) if (b.hp > 0) { const dx = b.x - x, dy = b.y - y, d = dx * dx + dy * dy, q = r + KIND[b.kind].r; if (d < q * q) f(b, Math.sqrt(d)); } };
  function hurt(g, b, n, by) {
    if (b.hp <= 0) return; n *= g.force; if (g.torch && (b.x - g.torch.x) ** 2 + (b.y - g.torch.y) ** 2 < LIT) n *= 2; g.by[by] = (g.by[by] || 0) + Math.min(n, b.hp); b.hp -= n; b.hurt = .12; if (b.hp > 0) return;
    g.kills++; if (!g.power) g.darkKills++; const K = KIND[b.kind]; say(g, "die", b.x, b.y, { kind: b.kind, by, full: b.full, dir: b.dir });
    if (b.kind === "roach") { drop(g, b.x, b.y, 12, 0); g.gift++; } else if (b.kind === "queen") { for (let i = 0; i < 24; i++) drop(g, b.x + (g.rnd() - .5) * 3, b.y + (g.rnd() - .5) * 3, 5, 2); g.queen = null; }
    else drop(g, b.x, b.y, b.full ? K.xp + 2 : K.xp, b.full ? K.bite * .6 * g.mod.heal : 0);
  }
  function drop(g, x, y, xp, heal) { if (g.drops.length > 260) { const d = g.drops[g.rnd() * g.drops.length | 0]; d.xp += xp; d.heal += heal; return; } g.drops.push({ x: clamp(x, .3, W - .3), y: clamp(y, .3, H - .3), xp, heal, on: false, age: 0 }); }
  function harm(g, n) { if (g.hung) return; n *= g.mod.bite; g.hp -= n * (1 - .12 * lvl(g, "blanket")); g.lost += n; if (g.hp <= 0 && !g.over) { g.hp = 0; g.over = "bitten"; say(g, "lost", g.x, g.y); } }
  function fling(g, b, v, stun) { const dx = b.x - g.x, dy = b.y - g.y, d = Math.hypot(dx, dy); const a = d > .02 ? Math.atan2(dy, dx) : g.rnd() * TAU; if (b.kind === "roach" || b.kind === "queen") return; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; dizzy(g, b, stun); }
  function dizzy(g, b, sec) { if (b.kind === "roach" || b.kind === "queen") return; b.stun = Math.max(b.stun, sec); if (b.mode === "land" || b.mode === "pass") b.mode = "fly"; }
  function leave(g, b) { b.full = true; b.mode = "home"; let best = 1e9; b.to = null; for (const w of g.water) if (w.full) { const d = (w.x - b.x) ** 2 + (w.y - b.y) ** 2; if (d < best) { best = d; b.to = w; } } b.out = g.rnd() * TAU; }

  const THIRST = [[0, .5], [60, .65], [120, .9], [180, 1.1], [300, 1.9]];   // how much blood each sip takes as the night goes on
  const SKIN = 8, SIPS = 3, SIP = .5;   // how many fit on you; each one drinks three times unless you shake it off
  function swarm(g, dt) {
    const tx = g.seen.x, ty = g.seen.y, ring = Gear.candleRing(g), foggy = g.fog; let landed = 0; for (const b of g.bugs) if (b.mode === "land") landed++; g.sitting = landed; const thick = 2.1 + 1.3 * (lvl(g, "coil") >= 3), choke = lvl(g, "storm") ? 2 : 1, fanL = lvl(g, "fan"), heat = Gear.candleHeat(g), lure = g.torch;
    for (let n = 0; n < g.bugs.length; n++) {
      const b = g.bugs[n], K = KIND[b.kind]; b.hurt = Math.max(0, b.hurt - dt);
      if (b.stun > 0) { b.stun -= dt; if (!b.still) { const k = 1 - 3 * dt; b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; } continue; }
      if (b.still) continue; if (b.mode === "pass") { pass(g, b, dt); continue; } if (b.kind === "roach" || b.kind === "queen") { boss(g, b, K, dt); continue; }
      if (b.mode === "land") { b.x = g.x + b.ax; b.y = g.y + b.ay; b.wait -= dt; if (b.wait <= 0) { harm(g, K.bite * .5 * ramp(g.t, THIRST)); say(g, "bite", b.x, b.y); b.wait = SIP; b.hp = Math.max(b.hp, K.hp * .5); if (++b.sips >= SIPS) leave(g, b); } continue; }   // sits on the blanket and drinks
      let gx, gy; const dx = g.x - b.x, dy = g.y - b.y, d2 = dx * dx + dy * dy;
      if (b.mode === "home") {   // full of blood: slow, heading for water to lay eggs
        if (b.to && !b.to.full) b.to = null; if (b.to) { gx = b.to.x - b.x; gy = b.to.y - b.y; if (gx * gx + gy * gy < .1) { b.to.eggs = Math.min(EGGS, b.to.eggs + 1); b.hp = 0; say(g, "eggs", b.x, b.y); turn(g, b); continue; } }
        else { gx = Math.cos(b.out); gy = Math.sin(b.out); if (b.x < -1 || b.y < -1 || b.x > W + 1 || b.y > H + 1) { b.hp = 0; turn(g, b); continue; } }
      } else if (g.fire && b.ph < 4.1) { gx = g.fire.x - b.x + Math.cos(b.ph * 9 + g.t) * 2.4; gy = g.fire.y - b.y + Math.sin(b.ph * 7 + g.t * 1.2) * 1.6; }   // two in three stare at the fireworks
      else if (lure && b.ph < lure.share && (lure.x - b.x) ** 2 + (lure.y - b.y) ** 2 < 49) { gx = lure.x - b.x + Math.cos(b.ph * 9 + g.t * 2) * .6; gy = lure.y - b.y + Math.sin(b.ph * 7 + g.t * 2.3) * .6; }   // follows the light
      else if (g.hidden && d2 > 2.2) { gx = tx - b.x + Math.cos(b.ph * 3 + g.t * .7) * 3.5; gy = ty - b.y + Math.sin(b.ph * 5 + g.t * .6) * 3.5; }   // lost sight of you
      else { gx = dx; gy = dy; }
      const l = Math.sqrt(gx * gx + gy * gy) || 1, z = b.kind === "quick" ? Math.sin(g.t * 5 + b.ph) * 1.1 : Math.sin(g.t * 2.3 + b.ph) * .55; gx /= l; gy /= l;
      const sp = b.sp * (b.mode === "home" ? .62 : 1) * (g.raining ? .88 : 1); let vx = (gx - gy * z) * sp, vy = (gy + gx * z) * sp;
      if ((n + g.tick) % 3 === 0) {   // elbow room, smoke and candle
        let px = 0, py = 0; const c = g.hash[clamp(b.y | 0, 0, H - 1) * W + clamp(b.x | 0, 0, W - 1)], step = c.length > 14 ? c.length / 14 | 0 : 1;
        for (let i = n % step; i < c.length; i += step) { const o = c[i]; if (o === b) continue; const ex = b.x - o.x, ey = b.y - o.y, e = ex * ex + ey * ey; if (e < .09 && e > 1e-6) { px += ex / e * .012; py += ey / e * .012; } }
        b.px = clamp(px * 6, -1.6, 1.6); b.py = clamp(py * 6, -1.6, 1.6);
        const m = b.cough = smokeAt(g, b.x, b.y); if (m > .06) hurt(g, b, Math.min(1, m) * thick * choke * dt * 3, foggy ? "truck" : "coil");
        if (ring && d2 < ring * ring) { b.slow = .55; hurt(g, b, heat * dt * 3, "candle"); } else b.slow = 1; if (b.hp <= 0) continue;
      }
      const drag = b.slow * (1 - .45 * Math.min(1, b.cough)); wind(g, b.x, b.y); const w = b.kind === "tiger" ? .45 : .85, blown = air[2] > 2;
      if (blown && fanL >= 3) { hurt(g, b, (fanL >= 5 ? 13 : 7) * dt, "fan"); if (b.hp <= 0) continue; }
      vx = vx * drag + b.px + air[0] * w * (blown ? 1 : .35); vy = vy * drag + b.py + air[1] * w * (blown ? 1 : .35); const k = Math.min(1, dt * 7); b.vx += (vx - b.vx) * k; b.vy += (vy - b.vy) * k;
      b.x += b.vx * dt; b.y += b.vy * dt; b.dir = Math.atan2(b.vy, b.vx);
      if (b.mode === "fly" && d2 < .15 && landed < SKIN && !blown && !g.hung && !g.over) { b.mode = "land"; b.wait = SIP; b.sips = 0; b.ax = -dx * .8; b.ay = -dy * .8; landed++; }
    }
  }
  function turn(g, b) {   // it got away with your blood, and here it is again
    if (!g.mod.turn || b.kind === "tiger") return; if (!g.turned) { g.turned = true; news(g, "It came back", "It drank from you, got away and grew. Shake them off sooner."); } bug(g, "tiger", b.x, b.y); say(g, "turn", b.x, b.y);
  }
  function pass(g, b, dt) {   // part of a stream: waits for its turn, then flies dead straight, and turns on you only once it is far past
    if ((b.wait -= dt) > 0) return; b.x += b.vx * dt; b.y += b.vy * dt; const dx = b.x - g.x, dy = b.y - g.y, d2 = dx * dx + dy * dy;
    if (d2 < .2 && !b.struck && g.t > g.sore) { b.struck = true; g.sore = g.t + .09; harm(g, 4); say(g, "bite", b.x, b.y); } if (dx * b.vx + dy * b.vy > 0 && d2 > 80) b.mode = "fly";
  }
  function stream(g, n, a = g.rnd() * TAU) {
    const c = Math.cos(a), s = Math.sin(a), v = 8; say(g, "stream", g.x, g.y, { dir: a, wide: .6 }); for (let i = 0; i < n; i++) { const back = 9.5 + i * .15, off = (g.rnd() - .5) * .95, b = bug(g, "quick", g.x - c * back - s * off, g.y - s * back + c * off); b.mode = "pass"; b.wait = .8; b.vx = c * v; b.vy = s * v; b.dir = a; }
  }
  function boss(g, b, K, dt) {   // circles, takes aim, then flies straight at you
    const dx = g.x - b.x, dy = g.y - b.y, d = Math.hypot(dx, dy) || 1, big = b.kind === "queen", ring = Gear.candleRing(g), m = smokeAt(g, b.x, b.y); b.wait -= dt; b.knock = Math.max(0, b.knock - dt);
    if (m > .06) hurt(g, b, Math.min(1, m) * 5 * (lvl(g, "storm") ? 2 : 1) * dt, g.fog ? "truck" : "coil"); if (ring && d < ring + .2) hurt(g, b, Gear.candleHeat(g) * 1.6 * dt, "candle"); if (b.hp <= 0) return;
    if (b.mode === "fly") { const side = Math.sin(b.ph) > 0 ? 1 : -1, pull = clamp((d - (big ? 3.6 : 3.1)) * 1.4, -1, 1); b.vx += ((dx / d * pull - dy / d * side * .8) * b.sp - b.vx) * dt * 4; b.vy += ((dy / d * pull + dx / d * side * .8) * b.sp - b.vy) * dt * 4; if (b.wait <= 0 && d < 5.5) { b.mode = "aim"; b.wait = big ? .6 : .75; b.dir = Math.atan2(dy, dx); say(g, "aim", b.x, b.y, { dir: b.dir, kind: b.kind }); } else b.dir = Math.atan2(b.vy, b.vx); }
    else if (b.mode === "aim") { b.vx *= .86; b.vy *= .86; if (b.wait > .25) b.dir = Math.atan2(dy, dx); if (b.wait <= 0) { b.mode = "dash"; b.wait = big ? .85 : .8; b.vx = Math.cos(b.dir) * (big ? 9.5 : 8.6); b.vy = Math.sin(b.dir) * (big ? 9.5 : 8.6); say(g, "dash", b.x, b.y, { kind: b.kind }); } }
    else if (b.wait <= 0) { b.mode = "fly"; b.wait = big ? 1.5 + g.rnd() : 2 + g.rnd() * 1.6; }
    b.x = clamp(b.x + b.vx * dt, -1, W + 1); b.y = clamp(b.y + b.vy * dt, -1, H + 1);
    if (d < K.r + .3 && !b.knock) { b.knock = .9; harm(g, K.bite); say(g, "slam", g.x, g.y); }
    if (big) { b.lay -= dt; if (b.lay <= 0) { b.lay = 3.2; for (let i = 0; i < 7; i++) bug(g, "quick", b.x + (g.rnd() - .5), b.y + (g.rnd() - .5)); } }
  }

  // ---------- arrivals ----------
  const FLOW = [[0, 2], [30, 5], [60, 9], [120, 17], [180, 28], [240, 50], [300, 72]], BREED = [[0, .3], [60, 1.6], [120, 3.2], [180, 5], [240, 8], [300, 11]];   // a second: over the walls, and out of each standing water
  const WAVES = [
    [40, g => ring(g, "gnat", 26)], [64, g => { news(g, "Something big is flying", "It takes aim, then flies straight at you. Step aside."); far(g, "roach", g.mod.pairs ? 2 : 1); }], [100, g => { news(g, "They smell you"); ring(g, "gnat", 46); }], [150, g => far(g, "roach", g.mod.pairs ? 2 : 1)], [178, g => far(g, "roach", g.mod.pairs ? 4 : 2)], [118, g => { news(g, "Get out of the line", "A stream of them flies along the red arrows."); stream(g, 24); }], [164, g => stream(g, 30)], [190, g => { stream(g, 30); stream(g, 30); }], [214, g => stream(g, 40)], [236, g => { stream(g, 34); stream(g, 34); }], [258, g => stream(g, 46)], [268, g => stream(g, 46)], [286, g => { stream(g, 40); stream(g, 40); }],
    [200, g => { news(g, "They smell you"); ring(g, "quick", 60); }], [222, g => far(g, "tiger", 26)], [246, g => { news(g, g.mod.mothers > 1 ? "Her sister" : "The mother of them all", "She keeps laying new ones."); g.queen = far(g, "queen", 1); }], [276, g => ring(g, "quick", 80)],
    [156, g => { news(g, "The mother of them all", "She keeps laying new ones."); const b = g.queen = far(g, "queen", 1); b.hp = b.max *= .4; }, m => m.mothers > 1], [306, g => ring(g, "tiger", 24), m => m.longer], [317, g => { stream(g, 40); stream(g, 40); }, m => m.longer], [328, g => { news(g, "They smell you"); ring(g, "quick", 90); }, m => m.longer], [338, g => { stream(g, 46); stream(g, 46); }, m => m.longer],
  ];
  const spot = (g, a, r) => [clamp(g.x + Math.cos(a) * r, -1.4, W + 1.4), clamp(g.y + Math.sin(a) * r, -1.4, H + 1.4)];
  function ring(g, kind, n, r = 7.5) { for (let i = 0; i < n; i++) bug(g, kind, ...spot(g, i / n * TAU, r)); }
  function far(g, kind, n) { let b; const a0 = g.rnd() * TAU; for (let i = 0; i < n; i++) b = bug(g, kind, ...spot(g, a0 + (n > 4 ? i * .05 : i * 2.4), 8.5)); return b; }
  function kindNow(g, still) { const r = g.rnd(), t = g.t + still * 14; if (t > 75 && r < ramp(t, [[75, .02], [180, .09], [300, .17]])) return "tiger"; if (t > 40 && r < ramp(t, [[40, .12], [180, .42], [300, .55]])) return "quick"; return "gnat"; }
  function arrivals(g, dt) {
    for (const w of g.waves) if (!w.done && g.t >= w.at) { w.done = true; w.f(g); }
    if (g.bugs.length > 1100) return; const more = g.mod.flow * (g.power ? 1 : 1.25) * (g.raining ? .75 : 1);
    g.spawnDue += dt * more * ramp(g.t, FLOW); while (g.spawnDue > 1) { g.spawnDue--; bug(g, kindNow(g, 0), ...spot(g, g.rnd() * TAU, 8 + g.rnd())); }
    for (const w of g.water) if (w.full) { w.due -= dt * more * ramp(g.t, BREED) * (.5 + .5 * w.eggs); while (w.due < 0) { w.due += 1; bug(g, kindNow(g, w.eggs - 1), w.x + (g.rnd() - .5) * .3, w.y + (g.rnd() - .5) * .3); } }
  }

  // ---------- standing water and trunks ----------
  function buckets(g, dt) {
    const rush = Math.hypot(g.slide[0], g.slide[1]) > 2.2;
    for (const w of g.water) {
      if (!w.full) { w.wait -= dt * (g.raining ? 9 : 1); if (w.wait <= 0) { w.full = true; w.eggs = 1; w.tip = 0; w.due = 1; say(g, "refill", w.x, w.y); } continue; }
      w.eggs = Math.min(EGGS, w.eggs + dt / 34); if (Math.hypot(w.x - g.x, w.y - g.y) > 1.05) { w.tip = Math.max(0, w.tip - dt * 1.5); continue; }
      w.tip += rush ? 1 : dt / .9; if (w.tip < 1) continue;
      w.full = false; w.wait = g.mod.refill; g.tipped++; if (w.eggs > JACKPOT) g.jackpots++; w.dir = Math.atan2(w.y - g.y, w.x - g.x); say(g, "splash", w.x, w.y, { dir: w.dir, eggs: w.eggs }); spill(g, w); near(g, w.x, w.y, 2.3, b => hurt(g, b, 30, "splash"));
      for (let i = 0; i < 6; i++) drop(g, w.x + Math.cos(i * 1.05) * .7, w.y + Math.sin(i * 1.05) * .7, g.need * .05 * w.eggs, 1.4 + w.eggs * .3);
    }
  }
  function trunks(g, dt) {
    for (const p of g.trunkPlan) if (!p.done && g.t >= p.at) { p.done = true; g.trunks.push({ x: p.x, y: p.y, k: 0, woke: false, open: false }); say(g, "trunk", p.x, p.y); news(g, "An old trunk", "Follow the arrow and stand next to it for three seconds."); }
    for (const t of g.trunks) { if (t.open) continue; if (Math.hypot(t.x - g.x, t.y - g.y) > 1.3) { t.k = Math.max(0, t.k - dt * .5); continue; } t.k += dt; if (!t.woke && t.k > .4) { t.woke = true; news(g, "It was full of them", "Hold on until it opens."); say(g, "woke", t.x, t.y); ring(g, "gnat", 12 + g.t / 10 | 0, 5); ring(g, "quick", 4 + g.t / 14 | 0, 5.6); } if (t.k >= OPEN) { t.open = true; g.opened++; g.found++; say(g, "open", t.x, t.y); } }
  }

  // ---------- surprises ----------
  const BEGIN = {
    cut: g => { g.cutOn = true; }, rain: g => { g.raining = true; say(g, "rain", 0, 0); },
    truck: g => { g.fog = { side: g.rnd() < .5 ? 0 : 1, at: 0 }; say(g, "truck", 0, 0); }, wind: g => { const a = g.rnd() * TAU; g.gust = [Math.cos(a), Math.sin(a)]; say(g, "wind", 0, 0, a); },
    fire: g => { const left = g.x > W / 2; g.fire = { x: left ? 2.5 : W - 2.5, y: g.y > H / 2 ? 1.5 : H - 1.5, next: 0 }; say(g, "fire", g.fire.x, g.fire.y); },
    cat: (g, p) => { const left = g.rnd() < .5; g.cat = { x: left ? -1 : W + 1, y: 4 + g.rnd() * 12, dir: left ? 0 : Math.PI, run: 0, left: p.last, to: null, leap: 0 }; say(g, "cat", g.cat.x, g.cat.y); },
  }, END = { cut: g => { g.cutOn = false; }, rain: g => { g.raining = false; }, truck: g => { g.fog = null; }, wind: g => { g.gust = null; }, fire: g => { g.fire = null; }, cat: g => { g.cat = null; } };
  function surprises(g, dt) {
    for (const p of g.plan) { if (!p.on && g.t >= p.at) { p.on = true; news(g, NEWS[p.k][0], p.k === "cut" && g.box ? "More of them come, but you are stronger in the dark." : NEWS[p.k][1], p.last); BEGIN[p.k](g, p); } if (p.on && !p.off && g.t >= p.at + p.last) { p.off = true; END[p.k](g); } }
    if (g.fog && g.tick % 2 === 0) {   // a wall of smoke rolls in from the street side
      g.fog.at += dt * 2 * 3.9; for (let i = 1; i < GX - 1; i++) { const x = g.fog.side ? W - i * CELL : i * CELL; if (x < g.fog.at) for (let j = 1; j < GY - 1; j++) { const k = j * GX + i; if (g.smoke[k] < .75) g.smoke[k] += dt * 2 * (.75 - g.smoke[k]) * 1.6; } }
    }
    if (g.fire && (g.fire.next -= dt) <= 0) { g.fire.next = .45 + g.rnd() * .7; say(g, "burst", g.fire.x + (g.rnd() - .5) * 5, g.fire.y + (g.rnd() - .5) * 3, g.rnd()); }
    if (g.cat) cat(g, g.cat, dt); if (g.box) switchBox(g, g.box, dt);
    const power = !g.cutOn && !(g.box && g.box.off > 0); if (power !== g.power) { g.power = power; say(g, power ? "on" : "off", 0, 0); }
  }
  function switchBox(g, b, dt) {   // stand at the box for a second and the whole house goes dark
    if (b.off > 0) { b.off -= dt; if (b.off <= 0) b.wait = SWITCH.rest; return; } b.wait = Math.max(0, b.wait - dt); if (b.wait || g.cutOn || Math.hypot(b.x - g.x, b.y - g.y) > 1.35) { b.k = 0; return; } b.k += dt; if (b.k >= 1) { b.k = 0; b.off = SWITCH.dark; news(g, "Lights out", "You are stronger in the dark.", SWITCH.dark); }
  }
  function cat(g, c, dt) {
    c.left -= dt; c.leap = Math.max(0, c.leap - dt); let tx, ty;
    if (c.left < 2.6) { tx = c.x < W / 2 ? -3 : W + 3; ty = c.y; }
    else { if (!c.to || c.to.hp <= 0 || (c.bored -= dt) < 0) { c.to = null; c.bored = 1.2; let best = 1e9; for (let i = 0; i < 14 && g.bugs.length; i++) { const b = g.bugs[g.rnd() * g.bugs.length | 0], d = Math.hypot(b.x - c.x, b.y - c.y); if (d < best && b.x > 0 && b.x < W && b.y > 0 && b.y < H) { best = d; c.to = b; } } } tx = c.to ? c.to.x : W / 2 + Math.cos(g.t * .6) * 8; ty = c.to ? c.to.y : H / 2 + Math.sin(g.t * .6) * 5; }
    const a = Math.atan2(ty - c.y, tx - c.x), turn = Math.atan2(Math.sin(a - c.dir), Math.cos(a - c.dir)); c.dir += clamp(turn, -7 * dt, 7 * dt); const v = 5.6 * (Math.abs(turn) > 1.2 ? .5 : 1); c.x += Math.cos(c.dir) * v * dt; c.y += Math.sin(c.dir) * v * dt; c.run += v * dt;
    if (!c.leap) { let n = 0; near(g, c.x, c.y, .75, b => { n++; hurt(g, b, 26, "cat"); }); if (n) { c.leap = .16; say(g, "paw", c.x, c.y); } }
  }

  // ---------- picking up and choosing ----------
  function choose(g, k) { Gear.take(g, k); g.choices = null; say(g, "took", g.x, g.y, k); more(g); }
  const canReroll = g => !!g.choices && g.rolls > 0 && Gear.pool(g).some(([k]) => !g.choices.includes(k));
  function reroll(g) { if (!canReroll(g)) return false; g.rolls--; g.choices = Gear.offer(g, g.choices); say(g, "shuffle", g.x, g.y); return true; }
  function skip(g) { if (!g.choices || !g.skips) return false; g.skips--; g.hp = Math.min(g.hpMax, g.hp + SIPPED); g.choices = null; say(g, "skip", g.x, g.y); more(g); return true; }
  function more(g) {
    if (g.choices || g.over) return; if (g.early) { g.early--; g.choices = Gear.offer(g); g.why = "early"; } else if (g.found) { g.found--; g.choices = Gear.offer(g); g.why = "trunk"; } else if (g.gift) { g.gift--; g.choices = Gear.offer(g); g.why = "gift"; }
    else if (g.xp >= g.need) { g.xp -= g.need; g.level++; g.need = Math.round(6 + g.level * 5 + g.level * g.level * 1.15); g.choices = Gear.offer(g); g.why = "level"; }
  }
  function collect(g, dt) {
    const R = g.pickup * (1 + .45 * lvl(g, "straw")); let gone = false;
    for (const d of g.drops) { d.age += dt; const dx = g.x - d.x, dy = g.y - d.y, l = Math.hypot(dx, dy); if (l < R) d.on = true; if (d.on) { const v = Math.min(l, 8 * dt + .02); d.x += dx / (l || 1) * v; d.y += dy / (l || 1) * v; if (l < .28) { d.got = gone = true; g.xp += d.xp; if (d.heal) g.hp = Math.min(g.hpMax, g.hp + d.heal); say(g, "sip", d.x, d.y, d.heal > 0); } } }
    if (gone) g.drops = g.drops.filter(d => !d.got); more(g);
  }

  // ---------- you ----------
  function shakeOff(g, mx, my) {
    const l = Math.hypot(mx, my), a = l > .08 ? Math.atan2(my, mx) : g.face, wet = isWet(g, g.x, g.y), v = wet ? 7.6 : 7.2; let n = 0; g.shakeIn = SHAKE; g.slide = [Math.cos(a) * v, Math.sin(a) * v];
    near(g, g.x, g.y, 1.25, b => { if (b.mode === "land") n++; fling(g, b, 5.5, .9); }); g.shookMost = Math.max(g.shookMost, n); say(g, "shake", g.x, g.y, { n, dir: a, wet });
  }
  function walk(g, mx, my, dt) {
    const l = Math.hypot(mx, my); g.moving = l > .08; if (g.moving) { const v = speedOf(g) * Math.min(1, l); g.face = Math.atan2(my, mx); g.x += mx / l * v * dt; g.y += my / l * v * dt; } if (g.gust) { g.x += g.gust[0] * .5 * dt; g.y += g.gust[1] * .5 * dt; }
    const s = Math.hypot(g.slide[0], g.slide[1]); if (s > .05) {   // a dash stops soon on a dry floor and goes on and on on a wet one
      g.x += g.slide[0] * dt; g.y += g.slide[1] * dt; const k = Math.exp(-dt * (isWet(g, g.x, g.y) ? .75 : 4.4)); g.slide[0] *= k; g.slide[1] *= k; if (s < 1.2) g.slide = [0, 0];
      if (s > 2) near(g, g.x, g.y, .7, b => { if (b.slid > g.t) return; b.slid = g.t + .35; hurt(g, b, 14, "slide"); if (b.hp > 0) fling(g, b, s * 1.1, .7); });
    } else g.slide = [0, 0];
    const x = g.x, y = g.y; g.x = clamp(g.x, .75, W - .75); g.y = clamp(g.y, .75, H - .75);
    for (const [bx, by, r] of BLOCKS) push(g, bx, by, r + .3); for (const w of g.water) push(g, w.x, w.y, .72); for (const t of g.trunks) push(g, t.x, t.y, .68); if (g.box) push(g, g.box.x, g.box.y, .6);
    for (const [bx, by, w, h] of BOXES) { const dx = g.x - bx, dy = g.y - by, px = w + .3 - Math.abs(dx), py = h + .3 - Math.abs(dy); if (px > 0 && py > 0) { if (px < py) g.x += px * (Math.sign(dx) || 1); else g.y += py * (Math.sign(dy) || 1); } }
    if (Math.hypot(g.x - x, g.y - y) > .02) { g.slide[0] *= .8; g.slide[1] *= .8; }   // bumped into something
  }
  function push(g, x, y, q) { const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy) || 1; if (d < q) { g.x = x + dx / d * q; g.y = y + dy / d * q; } }

  function step(g, mx, my, shake) {   // mx, my: where the player pushes, length 0 to 1. shake: button is down
    if (g.over || g.choices) return; const dt = DT; g.t += dt; g.tick++; g.shakeIn = Math.max(0, g.shakeIn - dt);
    for (const c of g.hash) c.length = 0; for (const b of g.bugs) g.hash[clamp(b.y | 0, 0, H - 1) * W + clamp(b.x | 0, 0, W - 1)].push(b);
    if (shake && !g.shakeIn) shakeOff(g, mx, my); walk(g, mx, my, dt); dry(g, dt);
    const k = Math.min(1, dt * 1.5), bx = g.gust ? g.gust[0] * 3.4 : .28 * Math.cos(g.t * .05 + 1), by = g.gust ? g.gust[1] * 3.4 : .2 * Math.sin(g.t * .07); g.breeze[0] += (bx - g.breeze[0]) * k; g.breeze[1] += (by - g.breeze[1]) * k;
    if (g.tick % 2 === 0) drift(g, dt * 2); g.hidden = smokeAt(g, g.x, g.y) > .42; if (!g.hidden) { g.seen.x = g.x; g.seen.y = g.y; }
    People.tick(g, dt); Gear.run(g, dt); swarm(g, dt); if (g.tick % 30 === 0) say(g, "beat", 0, 0);
    surprises(g, dt); g.bugs = g.bugs.filter(b => b.hp > 0); buckets(g, dt); trunks(g, dt); if (!g.calmNight) arrivals(g, dt); collect(g, dt);
    if (g.t >= g.last && !g.over) { g.over = "sunrise"; g.choices = null; say(g, "sun", g.x, g.y); }
  }
  Gear.link({ near, hurt, say, puff, fling, dizzy, W, H });
  return { W, H, NIGHT, CELL, GX, GY, DT, KIND, BLOCKS, BOXES, WATER, SHAKE, EGGS, JACKPOT, OPEN, SURPRISE, NEWS, SWITCH, SIPPED, start, step, choose, canReroll, reroll, skip, bug, hurt, stream, near, smokeAt, isWet, speedOf, PEOPLE, ...Gear };
})(typeof require !== "undefined" ? require("./gear.js") : Gear, typeof require !== "undefined" ? require("./people.js") : People, typeof require !== "undefined" ? require("./nights.js") : Nights);
if (typeof module !== "undefined") module.exports = Rules;
