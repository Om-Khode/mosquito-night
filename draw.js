// Everything you see of the night: the roof in three kinds of light, sprites, smoke, water, sparks. Reads the rules' state and leaves it as it was.
const Draw = (() => {
  'use strict';
  const TAU = Math.PI * 2, T = Math.cos(35 * Math.PI / 180), Z = Math.sin(35 * Math.PI / 180), L0 = -2, T0 = -3, BW = 34, BH = 25.5, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const { W: RW, H: RH, CELL, GX, GY, KIND, lvl } = Rules, INFO = PICS.info, I = {};
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let cv, ctx, g = null, mode = 'wait', w = 1, h = 1, P = 100, camX = 15, camY = 10, quality = 1, shake = 0, pw = 1, dawn = 0, red = 0, time = 0, soak = 0, flare = 0, settle = 0;

  // ---------- pictures ----------
  async function fetched(src, tries = 3) { for (;;) { const i = new Image; i.src = src; try { await i.decode(); return i; } catch { if (!--tries) throw new Error(src); await new Promise(r => setTimeout(r, 600)); } } }   // a weak connection gets two more chances
  async function load(canvas, progress) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false }); const all = Object.entries(PICS.files), mem = navigator.deviceMemory, touch = matchMedia('(pointer:coarse)').matches, less = k => !touch ? 1 : k.startsWith('wet_') ? .62 : mem >= 4 ? 1 : mem ? .62 : .8; let n = 0;   // phones with little memory get a smaller roof; some do not say how much they have
    await Promise.all(all.map(async ([k, f]) => { const i = await fetched('pics/' + f), small = /^(roof|wet)_/.test(k) ? less(k) : 1; I[k] = await createImageBitmap(i, small < 1 ? { resizeWidth: Math.round(i.naturalWidth * small), resizeHeight: Math.round(i.naturalHeight * small), resizeQuality: 'high' } : {}); progress(++n / all.length); }));
  }
  // light: colours that the neutral pictures are multiplied by. 0 is moon only, LV-1 is right under a bulb
  const LV = 6, MOON = [.30, .40, .62], WARM = [.95, .56, .26], DAY = [1, .80, .62];
  const shade = (k, d = 0) => MOON.map((m, i) => mix(Math.min(1, m + WARM[i] * k), DAY[i], d)), css = c => `rgb(${c.map(v => Math.round(clamp(v, 0, 1) * 255)).join()})`;
  function dye(img, color) { const c = make(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0); return c; }
  const sheets = {}, glow = {}, tint = {}, BULBS = [], WIRES = []; let lamp, decal, dx2, smokeCv, smokeCx, smokePx, fog, fogCx, grain, piece, pieceCx;
  function blob(size, stops) { const c = make(size, size), x = c.getContext('2d'), r = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [p, col] of stops) r.addColorStop(p, col); x.fillStyle = r; x.fillRect(0, 0, size, size); return c; }
  function bead(c1, c2, c3) { const c = make(48, 48), x = c.getContext('2d'); let r = x.createRadialGradient(24, 24, 0, 24, 24, 24); r.addColorStop(0, c3); r.addColorStop(1, 'transparent'); x.fillStyle = r; x.fillRect(0, 0, 48, 48); r = x.createRadialGradient(21, 20, 1, 24, 24, 9); r.addColorStop(0, c1); r.addColorStop(1, c2); x.fillStyle = r; x.beginPath(); x.ellipse(24, 25, 8.5, 7, 0, 0, TAU); x.fill(); x.fillStyle = '#fffc'; x.beginPath(); x.ellipse(21, 21.5, 2.2, 1.4, -.5, 0, TAU); x.fill(); return c; }
  function noise(size, lo, gain) { const c = make(size, size), x = c.getContext('2d'), d = x.createImageData(size, size), N = [8, 16, 32, 64].map(n => [n, Array.from({ length: n * n }, Math.random)]); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { let v = 0, a = .5; for (const [n, q] of N) { const u = i / size * n, s = j / size * n, p = u | 0, r = s | 0, e = u - p, f = s - r, E = e * e * (3 - 2 * e), F = f * f * (3 - 2 * f), A = (b, c) => q[(c % n) * n + b % n]; v += a * mix(mix(A(p, r), A(p + 1, r), E), mix(A(p, r + 1), A(p + 1, r + 1), E), F); a *= .55; } d.data[(j * size + i) * 4 + 3] = clamp((v - lo) * gain, 0, 1) * 255; } x.putImageData(d, 0, 0); return c; }
  function prepare() {   // once at the start, and again when the graphics card forgot everything
    WIRES.length = BULBS.length = 0;
    for (const n of ['bugs', 'racket', 'slipper']) { sheets[n] = []; for (let i = 0; i < LV; i++) sheets[n].push(dye(I[n], css(shade(i / (LV - 1))))); sheets[n].push(dye(I[n], css(DAY))); sheets[n].push(I[n]); } sheets.dead = dye(I.bugs, '#6e5c52');
    for (const [[x0, y0], [x1, y1]] of PICS.strings) { const wire = []; for (let i = 0; i <= 40; i++) { const t = i / 40; wire.push([mix(x0, x1, t), mix(y0, y1, t), PICS.high - .3 * Math.abs(Math.sin(t * TAU))]); } WIRES.push(wire); for (let i = 0; i < PICS.each; i++) { const t = (i + .5) / PICS.each; BULBS.push({ x: mix(x0, x1, t), y: mix(y0, y1, t), z: PICS.high - .3 * Math.abs(Math.sin(t * TAU)), ph: rnd(9) }); } }
    lamp = new Float32Array(GX * GY); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = (i + .5) * CELL, y = (j + .5) * CELL; let s = 0; for (const b of BULBS) s += Math.pow(1 + ((x - b.x) ** 2 + (y - b.y) ** 2) / 3.2, -1.5); lamp[j * GX + i] = Math.min(1, .10 + s); }
    const half = color => { const c = make(I.roof_dawn.width / 2 | 0, I.roof_dawn.height / 2 | 0), x = c.getContext('2d'); x.drawImage(I.roof_dawn, 0, 0, c.width, c.height); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; };
    tint.warm = half('#ffc27a'); tint.blue = half('#8fc4ff'); tint.rose = half('#ff7a9a'); tint.green = half('#8dffa0'); tint.gold = half('#ffd25a');
    decal = make(1440, Math.round(960 * T)); dx2 = decal.getContext('2d'); smokeCv = make(GX, GY); smokeCx = smokeCv.getContext('2d'); smokePx = smokeCx.createImageData(GX, GY); fog = make(8, 8); fogCx = fog.getContext('2d'); piece = make(256, 256); pieceCx = piece.getContext('2d'); kept.clear(); room = 0; grain = noise(256, .42, 2.6);
    glow.shadow = blob(64, [[0, 'rgba(0,0,0,.62)'], [.45, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,0)']]); glow.warm = blob(128, [[0, 'rgba(255,226,170,1)'], [.12, 'rgba(255,186,98,.62)'], [.4, 'rgba(255,140,50,.16)'], [1, 'rgba(255,120,30,0)']]); glow.blue = blob(128, [[0, 'rgba(255,255,255,1)'], [.10, 'rgba(190,226,255,.85)'], [.35, 'rgba(80,150,255,.25)'], [1, 'rgba(40,90,255,0)']]); glow.ember = blob(64, [[0, 'rgba(255,170,90,1)'], [.25, 'rgba(255,80,20,.6)'], [1, 'rgba(255,40,0,0)']]);
    glow.dust = blob(64, [[0, 'rgba(214,196,170,.5)'], [1, 'rgba(214,196,170,0)']]); glow.steam = blob(96, [[0, 'rgba(240,244,250,.62)'], [.45, 'rgba(226,232,242,.26)'], [1, 'rgba(220,228,240,0)']]); glow.hot = blob(96, [[0, 'rgba(255,196,150,.55)'], [.45, 'rgba(255,140,90,.22)'], [1, 'rgba(255,110,60,0)']]); glow.mask = blob(256, [[0, '#fff'], [.3, 'rgba(255,255,255,.62)'], [.65, 'rgba(255,255,255,.18)'], [1, 'transparent']]); glow.round = blob(256, [[0, '#fff'], [.62, '#fff'], [1, 'transparent']]); glow.xp = blob(48, [[0, 'rgba(255,255,236,1)'], [.13, 'rgba(247,255,190,.95)'], [.22, 'rgba(214,240,110,.5)'], [.5, 'rgba(170,215,60,.16)'], [1, 'rgba(150,200,40,0)']]); glow.red = bead('#ff8a80', '#9b0711', 'rgba(255,40,40,.5)');
    glow.pool = blob(256, [[0, '#fff'], [.5, '#fff'], [.9, 'transparent'], [1, 'transparent']]); { const x = glow.pool.getContext('2d'); x.globalCompositeOperation = 'destination-out'; x.drawImage(noise(256, .5, 5), 0, 0); x.globalCompositeOperation = 'destination-over'; x.globalAlpha = .9; x.drawImage(blob(256, [[0, '#fff'], [.4, '#fff'], [.74, 'transparent'], [1, 'transparent']]), 0, 0); }
    for (const [k, c] of [['fireRose', '255,90,130'], ['fireGreen', '110,255,140'], ['fireGold', '255,205,90'], ['fireBlue', '110,180,255']]) glow[k] = blob(64, [[0, '#fff'], [.18, `rgba(${c},.95)`], [.5, `rgba(${c},.25)`], [1, `rgba(${c},0)`]]);
  }
  function size() { const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(2.3e6 / (W * H))) * quality; w = cv.width = Math.round(W * k); h = cv.height = Math.round(H * k); P = Math.sqrt(w * h / 122); fog.width = Math.ceil(w / 3); fog.height = Math.ceil(h / 3);
    curls = [[2.6, .30, .10, .75], [1.1, -.16, .22, .5]].map(([s, vx, vy, a]) => { const S = Math.max(8, Math.round(s * P * fog.width / w)), c = make(S, S), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(grain, 0, 0, S, S); return [fogCx.createPattern(c, 'repeat'), S, vx, vy, a]; }); }

  // ---------- helpers: world metres to screen ----------
  const X = x => (x - camX) * P + w / 2, Y = (y, z = 0) => ((y - camY) * T - z * Z) * P + h / 2;
  const spotAt = (x, y) => { const q = g.torch; if (!q) return 0; const d = (x - q.x) ** 2 + (y - q.y) ** 2; return d < 4 ? .95 * (1 - d / 4) : 0; };
  const cell = (x, y) => clamp(y / CELL | 0, 0, GY - 1) * GX + clamp(x / CELL | 0, 0, GX - 1), lightAt = (x, y) => lamp[cell(x, y)] * pw + torch(x, y) + spotAt(x, y), level = (x, y) => dawn > .55 ? LV : Math.round(clamp(lightAt(x, y), 0, 1) * (LV - 1));
  let torchR = 0; const torch = (x, y) => { if (!torchR) return 0; const d = Math.sqrt((x - g.x) ** 2 + (y - g.y) ** 2); return d < torchR * 1.5 ? .75 * (1 - d / (torchR * 1.5)) : 0; };
  const add = on => { ctx.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
  function stick(img, x, y, z, size, a = 1) { ctx.globalAlpha = a; ctx.drawImage(img, X(x) - size * P / 2, Y(y, z) - size * P / 2, size * P, size * P); }
  function flat(img, x, y, z, size, a = 1) { ctx.globalAlpha = a; ctx.drawImage(img, X(x) - size * P / 2, Y(y, z) - size * P * T / 2, size * P, size * P * T); }
  function oval(x, y, r, width, color, a, from = 0, to = TAU) { ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width * P; ctx.beginPath(); ctx.ellipse(X(x), Y(y), r * P, r * P * T, 0, from, to); ctx.stroke(); }
  const col = (dir, n = 16) => ((Math.round(dir / TAU * n) % n) + n) % n;
  function put(name, c, r, x, y, z, scale, a = 1, extra = 0, squash = 1) {   // one picture out of a sheet, coloured by the light where it stands
    const q = INFO[name], p = q.px, lit = Math.round(clamp(lightAt(x, y) + extra, 0, 1.4) * 20), day = Math.round(dawn * 25);
    const pic = keep(`${name} ${c} ${r} ${lit} ${day}`, p, o => { o.drawImage(I[name], c * p, r * p, p, p, 0, 0, p, p); o.globalCompositeOperation = 'multiply'; o.fillStyle = css(shade(lit / 20, day / 25)); o.fillRect(0, 0, p, p); o.globalCompositeOperation = 'destination-in'; o.drawImage(I[name], c * p, r * p, p, p, 0, 0, p, p); });
    const s = q.cell * scale * P; ctx.globalAlpha = a; ctx.drawImage(pic, X(x) - s / 2, Y(y, z) - s * squash / 2, s, s * squash);
  }
  // Small pictures that are put together once and then kept, the longest unused go first. Painting them anew for every frame took most of the time on phones
  const kept = new Map(); let room = 0; const ROOM = 8e6;   // dots, about 32 MB
  function keep(key, s, paint) {
    let c = kept.get(key); if (c) { kept.delete(key); kept.set(key, c); return c; } room += s * s; for (const [k, o] of kept) { if (room <= ROOM) break; kept.delete(k); room -= o.width * o.width; if (!c && o.width === s) c = o; }
    c = c || make(s, s); const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; paint(x); kept.set(key, c); return c;
  }
  // shows a piece of another picture of the same roof through a soft hole: real light on the floor, or a real puddle
  function through(img, mask, x, y, r, a, bright) {
    if (X(x) + r * P < 0 || X(x) - r * P > w || Y(y) + r * P < 0 || Y(y) - r * P > h) return; const s = 256, k = img.width / BW, sw = r * 2 * k; pieceCx.globalCompositeOperation = 'copy'; pieceCx.drawImage(mask, 0, 0); pieceCx.globalCompositeOperation = 'source-in'; pieceCx.drawImage(img, (x - L0 - r) * k, (y - T0) * T * k - r * T * k, sw, sw * T, 0, 0, s, s);
    add(bright); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(piece, X(x) - r * P, Y(y) - r * P * T, 2 * r * P, 2 * r * P * T); add(false);
  }
  function puddle(name, p, a) {
    const img = I[name], r = p.r * 1.25, grow = .35 + (26 - p.left) * 1.6; if (grow < 1) { through(img, glow.pool, p.x, p.y, r * grow, a); return; } if (X(p.x) + r * P < 0 || X(p.x) - r * P > w || Y(p.y) + r * P < 0 || Y(p.y) - r * P > h) return;
    const k = img.width / BW, pic = keep(`${name} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`, 256, o => { o.drawImage(glow.pool, 0, 0); o.globalCompositeOperation = 'source-in'; o.drawImage(img, (p.x - L0 - r) * k, (p.y - T0 - r) * T * k, r * 2 * k, r * 2 * k * T, 0, 0, 256, 256); }); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(pic, X(p.x) - r * P, Y(p.y) - r * P * T, 2 * r * P, 2 * r * P * T);
  }
  const shine = (img, x, y, r, a) => through(img, glow.mask, x, y, r, a, true);
  function roof(dt) {
    const k0 = I.roof_moon.width / BW, lay = (pic, a) => { if (a <= .004) return; const k = pic.width / BW; ctx.globalAlpha = a; ctx.drawImage(pic, (camX - w / 2 / P - L0) * k, ((camY - T0) * T - h / 2 / P) * k, w / P * k, h / P * k, 0, 0, w, h); };
    ctx.globalAlpha = 1; ctx.fillStyle = '#050912'; ctx.fillRect(0, 0, w, h); const each = f => { if (pw < 1 && dawn < 1) f('moon', 1); if (dawn < 1) f('bulbs', pw); f('dawn', dawn); };
    each((n, a) => lay(I['roof_' + n], a)); if (soak > .01) { if (pw < .5) lay(I.wet_moon, soak); else lay(I.wet_bulbs, soak * (dawn < 1 ? 1 : 0)); lay(I.wet_dawn, soak * dawn); }
    if (soak < .97) for (const p of g.wet) { const a = clamp(p.left / 5, 0, 1) * (1 - soak); puddle(pw < .5 ? 'wet_moon' : 'wet_bulbs', p, a * .95); if (dawn > .02) puddle('wet_dawn', p, a * dawn); }
    const damp = soak > .1 || g.wet.length; for (const q of g.water) if (q.gone > 0) each((n, a) => { const p = I['tipped_' + q.kind + '_' + n], s = p.width / k0 * (I.roof_moon.width / (PICS.full || I.roof_moon.width)), t = s * p.height / p.width; if (a <= .004) return; if (!damp) { ctx.globalAlpha = a * q.gone; ctx.drawImage(p, X(q.x) - s * P / 2, Y(q.y) - t * P / 2, s * P, t * P); return; } const pic = keep(`tipped ${q.kind} ${n}`, 256, o => { o.drawImage(glow.round, 28, 28, 200, 200); o.globalCompositeOperation = 'source-in'; o.drawImage(p, 0, 0, 256, 256); }); ctx.globalAlpha = a * q.gone; ctx.drawImage(pic, X(q.x) - s * P / 2, Y(q.y) - t * P / 2, s * P, t * P); });
  }
  let thick = false, curls = [];
  function smoke(fresh) {
    if (fresh) { thick = false; const d = smokePx.data, s = g.smoke; for (let k = 0, o = 0; k < s.length; k++, o += 4) { const v = s[k]; if (v < .012) { d[o + 3] = 0; continue; } thick = true; const l = lamp[k] * pw + .12, D = dawn; d[o] = mix(88 + 190 * l, 235, D); d[o + 1] = mix(106 + 130 * l, 205, D); d[o + 2] = mix(140 + 70 * l, 180, D); d[o + 3] = 235 * (1 - Math.exp(-v * (g.fog ? 1.05 : 1.75))); } if (thick) smokeCx.putImageData(smokePx, 0, 0); } if (!thick) return;
    const f = fog.width / w, p = P * f; fogCx.globalCompositeOperation = 'copy'; fogCx.imageSmoothingQuality = 'high'; fogCx.drawImage(smokeCv, X(0) * f, Y(0) * f, RW * p, RH * T * p); fogCx.globalCompositeOperation = 'destination-out';
    for (const [tile, S, vx, vy, a] of curls) { const ox = (X(0) * f + time * vx * p) % S, oy = (Y(0) * f + time * vy * p) % S; fogCx.globalAlpha = a; fogCx.fillStyle = tile; fogCx.setTransform(1, 0, 0, 1, ox, oy); fogCx.fillRect(-ox, -oy, fog.width, fog.height); } fogCx.setTransform(1, 0, 0, 1, 0, 0);
    fogCx.globalAlpha = 1; ctx.globalAlpha = .92; ctx.drawImage(fog, 0, 0, w, h);
  }

  // ---------- things that fly around for a moment ----------
  let fx = [], bits = [], falling = [], flashes = [], swings = [], orbit = 0, streaks = [], lines = [], drops = [], sky = [];
  const bit = (x, y, z, vx, vy, vz, life, size, color, bright) => { if (bits.length < 420) bits.push({ x, y, z, vx, vy, vz, t: 0, life, size, color, bright }); };
  const flash = (x, y, r, a, life, img) => { if (flashes.length >= 7) flashes.shift(); flashes.push({ x, y, r, a, life, t: 0, img }); };
  const ROW = { gnat: 0, quick: 2, tiger: 4 }, LEN = { gnat: .44, quick: .44, tiger: .70 };
  function stamp(e) {   // stays on the floor all night
    const k = decal.width / RW, s = (LEN[e.kind] || .5) * 1.15 * k * .95, x = e.x * k, y = e.y * T * k; if (e.x < 0 || e.y < 0 || e.x > RW || e.y > RH) return;
    if (e.full) { dx2.globalAlpha = .75; dx2.fillStyle = '#4a0508'; for (let i = 0; i < 7; i++) { const a = rnd(TAU), d = rnd(.2) * k, r = rnd(.02, .075) * k; dx2.beginPath(); dx2.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * T, r, r * T, 0, 0, TAU); dx2.fill(); } }
    dx2.globalAlpha = e.flat ? .85 : .6; const p = INFO.bugs.px, c = rnd(16) | 0; dx2.drawImage(sheets.dead, c * p, (e.full ? 6 : ROW[e.kind] || 0) * p, p, p, x - s / 2, y - s / 2 * (e.flat ? .8 : 1), s, s * (e.flat ? .8 : 1));
  }
  const spray = (x, y, n, dir, wide, v, z = .4) => { for (let i = 0; i < n; i++) { const q = dir + rnd(-1, 1) * wide, s = rnd(v * .2, v); bit(x, y, z, Math.cos(q) * s, Math.sin(q) * s, rnd(v * .2, v * .8), rnd(.3, .65), rnd(.008, .02), pw > .5 ? '#cdbfa6' : '#8fb0dc', 2); } };
  let zaps = 0, puffs = [], clang = 0, spun = 0;
  const SEE = {   // what each thing that happens looks like
    die(x, y, a) {
      if (a.kind === 'roach' || a.kind === 'queen') { fx.push({ k: 'burst', x, y, t: 0, life: .6 }); for (let i = 0; i < 26; i++) bit(x, y, .7, rnd(-3, 3), rnd(-3, 3), rnd(1, 4), rnd(.4, .9), rnd(.03, .07), '#5a2a12'); shake = .35; return; }
      if (a.by === 'gecko') return; if (a.by === 'slipper' || falling.length > 140) stamp({ x, y, kind: a.kind, full: a.full, flat: a.by === 'slipper' }); else falling.push({ x, y, z: .5, vx: rnd(-.8, .8), vy: rnd(-.8, .8), vz: rnd(.3, 1.6), kind: a.kind, full: a.full, dir: rnd(TAU), spin: rnd(-14, 14), burnt: a.by === 'racket' });
      if (a.full) for (let i = 0; i < 5; i++) bit(x, y, .5, rnd(-1.4, 1.4), rnd(-1.4, 1.4), rnd(.5, 2), .45, rnd(.02, .045), '#b40d18');
    },
    zap(x, y) { zaps++; fx.push({ k: 'zap', x, y, t: 0, life: rnd(.09, .17), s: rnd(9) }); for (let i = 0; i < 3; i++) bit(x, y, .5, rnd(-3, 3), rnd(-3, 3), rnd(-1, 3), rnd(.12, .3), .022, '#bfe0ff', 1); },
    arc(x, y, a) { fx.push({ k: 'arc', x, y, x2: a.x, y2: a.y, t: 0, life: .14 }); zaps++; },
    swing(x, y, a) { swings.push({ dir: a.dir, reach: a.reach, t: 0, side: g.tick % 2 ? -1 : 1 }); },
    smack(x, y, a) { fx.push({ k: 'smack', x, y, r: a.r, dir: Math.atan2(y - g.y, x - g.x), t: 0, life: .34 }); for (let i = 0; i < 9; i++) { const q = rnd(TAU); bit(x + Math.cos(q) * a.r * .7, y + Math.sin(q) * a.r * .7, .05, Math.cos(q) * 2.4, Math.sin(q) * 2.4, rnd(.3, 1.2), .4, .03, '#cdb48e'); } shake = Math.max(shake, .10 + a.r * .09); },
    bite() { red = Math.min(.8, red + .2); }, slam() { red = 1; shake = .4; },
    splash(x, y, a) { spray(x, y, 46, a.dir, 1.1, 5); fx.push({ k: 'wave', x, y, t: 0, life: .6 }); shake = .22; },
    shake(x, y, a) { flare = .42; fx.push({ k: 'wave', x, y, t: 0, life: .4 }); shake = Math.max(shake, .12); if (a.wet) spray(x, y, 26, a.dir + Math.PI, .8, 4, .05); else for (let i = 0; i < 12; i++) { const q = rnd(TAU); bit(x, y, .1, Math.cos(q) * 2, Math.sin(q) * 2, rnd(.2, 1), .45, .03, '#cdb48e'); } },
    stream(x, y, a) { lines.push({ x, y, dir: a.dir, wide: a.wide, t: 0, life: 1.25 }); },
    open(x, y) { fx.push({ k: 'burst', x, y, t: 0, life: .7 }); flash(x, y, 5, .9, .9, tint.gold); for (let i = 0; i < 24; i++) bit(x, y, .4, rnd(-2, 2), rnd(-2, 2), rnd(2, 5), rnd(.5, 1), .03, '#ffd98a', 1); },
    burst(x, y, a) { const c = ['Rose', 'Green', 'Gold', 'Blue'][a * 4 | 0], n = 38, r = rnd(1.8, 2.8), ex = Math.max(0, w / P / 2 - 1.6), ey = Math.max(0, h / P / T / 2 - 1.8); x = clamp(x, camX - ex, camX + ex); y = clamp(y, camY - ey, camY + ey); sky.push({ x, y, z: rnd(0, .8), t: 0, life: 1.5, c: glow['fire' + c], dots: Array.from({ length: n }, (_, i) => { const u = rnd(-1, 1), q = rnd(TAU), s = Math.sqrt(1 - u * u); return [Math.cos(q) * s * r, Math.sin(q) * s * r, u * r]; }) }); flash(mix(x, g.x, .45), mix(y, g.y, .45), 11, .75 * (1 - dawn), .8, tint[{ Rose: 'rose', Green: 'green', Gold: 'gold', Blue: 'blue' }[c]]); },
    pot(x, y) { for (let i = 0; i < 5; i++) bit(x, y, .05, rnd(-1, 1), rnd(-1, 1), rnd(.2, .8), .3, .025, '#cdb48e'); },
    whistle(x, y, n) { for (let i = 0; i < 5 + n * 2; i++) puffs.push({ x, y, z: .55, vx: rnd(-.25, .25), vy: rnd(-.25, .25), vz: rnd(1, 2.4), t: 0, life: rnd(.4, .8), r: .35 }); },
    blast(x, y, a) { fx.push({ k: 'blast', x, y, r: a.r, t: 0, life: .55 }); flash(x, y, a.r * 1.5, .5 * (1 - dawn), .3, tint.warm); shake = Math.max(shake, .26); for (let i = 0; i < 34; i++) { const q = rnd(TAU), v = rnd(1, a.r * 2.4); puffs.push({ x, y, z: rnd(.1, .6), vx: Math.cos(q) * v, vy: Math.sin(q) * v, vz: rnd(.2, 1.6), t: 0, life: rnd(.5, 1), r: rnd(.7, 1.3) }); } },
    net(x, y) { for (let i = 0; i < 4; i++) bit(x, y, .1, rnd(-1.2, 1.2), rnd(-1.2, 1.2), rnd(.2, .8), .3, .025, '#cdb48e'); },
    nip(x, y) { if (Math.random() < .5) bit(x, y, .7, rnd(-1.5, 1.5), rnd(-1.5, 1.5), rnd(.5, 2), .35, .025, '#b9a890'); },
    bang(x, y, a) { clang = .16; for (let i = 0; i < 3; i++) fx.push({ k: 'ring', x, y, r: a.r, t: -i * .07, life: .42 }); shake = Math.max(shake, .09); },
    spit(x, y, a) { fx.push({ k: 'burst', x, y, t: 0, life: .35 }); shake = Math.max(shake, .05 + a.n * .003); },
    thud(x, y) { fx.push({ k: 'wave', x, y, t: 0, life: .22 }); },
    burst2(x, y, a) { fx.push({ k: 'burst', x, y, t: 0, life: .6 }); if (a.r) { fx.push({ k: 'ring', x, y, r: a.r, t: 0, life: .4 }); shake = Math.max(shake, .15); } for (let i = 0; i < 10 + a.n / 2; i++) if (falling.length < 160) falling.push({ x, y, z: .4, vx: rnd(-3, 3), vy: rnd(-3, 3), vz: rnd(.5, 3), kind: 'gnat', full: false, dir: rnd(TAU), spin: rnd(-14, 14) }); },
    turn(x, y) { fx.push({ k: 'wave', x, y, t: 0, life: .5 }); for (let i = 0; i < 10; i++) bit(x, y, .4, rnd(-2, 2), rnd(-2, 2), rnd(.5, 2.5), rnd(.3, .6), .035, '#b40d18'); },
    paw(x, y) { for (let i = 0; i < 4; i++) bit(x, y, .1, rnd(-1.5, 1.5), rnd(-1.5, 1.5), rnd(.5, 1.6), .35, .028, '#cdb48e'); },
  };
  function react(e) { if (SEE[e.k]) SEE[e.k](e.x, e.y, e.a); }
  function takeZaps() { const n = zaps; if (n) { flash(g.x + rnd(-.5, .5), g.y + rnd(-.5, .5), 2.6 + Math.min(1.6, n * .12), (.32 + .03 * Math.min(12, n)) * (1 - dawn), .13, tint.blue); zaps = 0; } return n; }

  // ---------- the picture, every frame ----------
  // The rules move 60 times a second, many screens show 120 pictures. So everything that moves is drawn between its last two places, k of the way, and then put back. Without this you shiver when you slide
  const moving = f => { f(g); for (const b of g.bugs) f(b); for (const d of g.drops) if (d.on) f(d); for (const l of [g.geckos, g.bats, g.balls]) for (const e of l) f(e); if (g.cat) f(g.cat); if (g.torch) f(g.torch); };
  const mark = () => moving(o => { o.ox = o.x; o.oy = o.y; });   // to be called before each step of the rules
  function frame(dt, m, k = 1) {
    if (k >= 1) { picture(dt, m); return; } moving(o => { o.tx = o.x; o.ty = o.y; if (o.ox !== undefined) { o.x += (o.ox - o.x) * (1 - k); o.y += (o.oy - o.y) * (1 - k); } }); picture(dt, m); moving(o => { o.x = o.tx; o.y = o.ty; });
  }
  let lastTick = -1, me = [0, 0];
  function picture(dt, m) {
    mode = m; time += dt; const t = g.t, vw = w / P, vh = h / P / T, hold = () => { camX = vw >= BW ? 15 : clamp(camX, L0 + vw / 2, L0 + BW - vw / 2); camY = vh >= BH ? 9.75 : clamp(camY, T0 + vh / 2, T0 + BH - vh / 2); };
    let want = g.power ? 1 : 0; for (const p of g.plan) if (p.k === 'cut') { if (t > p.at - 1.6 && t < p.at) want = Math.random() < .35 ? .25 : 1; if (t >= p.at + p.last && t < p.at + p.last + .9) want = Math.random() < .4 ? .1 : .9; } pw += (want - pw) * Math.min(1, dt * (want < pw ? 26 : 18));
    if (g.over !== 'sunrise') dawn = clamp((t - g.last + 32) / 32, 0, 1) * .42; else dawn = Math.min(1, dawn + dt * .28);
    shake = Math.max(0, shake - dt * 1.6); red = Math.max(0, red - dt * 1.7); flare = Math.max(0, flare - dt); soak = g.raining || g.mod.wet ? Math.min(1, soak + dt * .3) : Math.min(soak, clamp(g.damp / 7, 0, 1)); for (const q of g.water) q.gone = clamp((q.gone || 0) + (q.full ? -dt * 1.2 : dt * 9), 0, 1);
    if (mode === 'title') for (const b of g.bugs) { b.dir += Math.sin(time * 1.3 + b.ph) * dt * 1.4; b.x += Math.cos(b.dir) * dt * .25; b.y += Math.sin(b.dir) * dt * .25; } else { camX += (g.x - camX) * Math.min(1, dt * 7); camY += (g.y - .4 - camY) * Math.min(1, dt * 7); } hold(); const cx = camX, cy = camY; if (shake > 0) { camX += rnd(-1, 1) * shake * .16; camY += rnd(-1, 1) * shake * .16; hold(); }
    const ring = lvl(g, 'candle') ? Rules.candleRing(g) : 0; torchR = ring;
    roof(dt); ctx.globalAlpha = .9; ctx.drawImage(decal, X(0), Y(0), RW * P, RH * T * P);
    if (ring) shine(tint.warm, g.x, g.y, ring * 2.1, (.20 + .45 * (1 - pw)) * (.9 + .06 * Math.sin(time * 11) + .05 * Math.sin(time * 17.3)) * (1 - dawn));
    if (g.fog) { const x = g.fog.side ? RW : 0; for (let i = 0; i < 3; i++) { const a = Math.max(0, Math.sin(time * 5 + i * .4)) ** 2; shine(tint.gold, x, 3 + i * 6.5, 7.5, a); } }   // the truck's lamp, turning down in the street
    for (const f of flashes) { f.t += dt; if (f.t < f.life) shine(f.img, f.x, f.y, f.r, f.a * (1 - f.t / f.life)); } flashes = flashes.filter(f => f.t < f.life);
    rings(); warnings(dt);
    for (const c of g.coils) { const a = Math.min(1, c.left * 2, (c.all - c.left) * 4); put('coil', 0, 0, c.x, c.y, .06, 3.3, a); add(1); flat(glow.ember, c.x - .17, c.y + .12, .1, .5, a * (.75 + .25 * Math.sin(time * 7 + c.x * 9))); add(0); }
    for (const red of [false, true]) { add(!red); for (const d of g.drops) { if (!d.heal === red) continue; const x = X(d.x), y = Y(d.y); if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue; const s = (d.heal ? .5 : .42 + Math.min(.3, d.xp * .04)) * P * Math.min(1, .4 + d.age * 5); ctx.globalAlpha = d.heal ? .96 : .8 + .2 * Math.sin(time * 5 + d.x * 7); ctx.drawImage(d.heal ? glow.red : glow.xp, x - s / 2, y - s / 2 - (d.on ? .3 * P : 0), s, s); } } add(0);
    for (const q of g.trunks) { flat(glow.shadow, q.x, q.y + .05, 0, 2.1, .9); put('trunk', 0, q.open ? 1 : 0, q.x + (q.k > 0 && !q.open ? rnd(-.02, .02) : 0), q.y, INFO.trunk.up, 1.0, 1, q.open ? .1 : .25); if (!q.open) { add(1); stick(glow.warm, q.x, q.y, .45, 1.7 + .2 * Math.sin(time * 3), .35); add(0); } }
    floorThings();
    const near = [], far = []; for (const b of g.bugs) { const x = X(b.x), y = Y(b.y); if (x < -60 || y < -60 || x > w + 60 || y > h + 90) continue; const s = (b.kind === 'queen' ? 1.5 : b.kind === 'roach' ? 1 : b.kind === 'tiger' ? .55 : .36) * P; ctx.globalAlpha = b.mode === 'land' ? 0 : .5; ctx.drawImage(glow.shadow, x - s / 2 + .1 * P, y - s * T / 2, s, s * T); (b.mode === 'land' || b.y > g.y + .05 || KIND[b.kind].hp > 90 ? near : far).push(b); }
    flat(glow.shadow, g.x + .05, g.y + .02, 0, flare ? 1.7 : 1.15, .95); for (const e of g.geckos) flat(glow.shadow, e.x, e.y, 0, .7, .55);
    const huge = lvl(g, 'lizard'); for (const e of g.geckos) { if (huge) flat(glow.shadow, e.x, e.y, 0, 2.2, .7); put(huge ? 'monitor' : 'gecko', col(e.dir), (e.run * (huge ? 3 : 7) | 0) % 4, e.x, e.y, .05, huge ? 2.1 : .82, 1, huge ? .22 : 0); if (e.lick > 0) { ctx.globalAlpha = 1; ctx.strokeStyle = '#e0787a'; ctx.lineWidth = (huge ? .11 : .045) * P; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(e.x + Math.cos(e.dir) * (huge ? 1.1 : .36)), Y(e.y + Math.sin(e.dir) * (huge ? 1.1 : .36), .1)); ctx.lineTo(X(e.lx), Y(e.ly, .45)); ctx.stroke(); } }
    if (g.box) switchBox(); falls(dt); swarm(far); if (g.cat && g.cat.y <= g.y) cat();
    const back = Math.sin(g.face) < -.25; if (back) hands(dt); you(1); if (!back) hands(dt); if (g.cat && g.cat.y > g.y) cat();
    if (ring) { orbit += dt * .8; const many = lvl(g, 'lamps'), n = many ? 18 : 3 + (lvl(g, 'candle') >> 1); for (let i = 0; i < n; i++) { const a = orbit + i / n * TAU, x = g.x + Math.cos(a) * ring * .82, y = g.y + Math.sin(a) * ring * .82; flat(glow.shadow, x, y, 0, .4, .5); if (many) put('diya', 0, 0, x, y, .06, 2.6, 1, .5); else put('jar', 0, 0, x, y, .17, 2.9, 1, .5); add(1); stick(glow.warm, x + (many ? .1 : 0), y, many ? .2 : .34, (many ? .75 : 1.0) + .12 * Math.sin(time * 13 + i * 4), .8); add(0); } }
    swarm(near); { let n = 0; for (const b of near) if (Math.abs(b.x - g.x) < .6 && b.y - g.y < 1.2) n++; if (n > 7) you(Math.min(.5, n * .02)); }
    above(dt);
    smoke(g.tick !== lastTick); lastTick = g.tick; if (g.fog) { add(1); for (let i = 0; i < 3; i++) flat(glow.warm, g.fog.side ? RW + .5 : -.5, 3 + i * 6.5, 0, 9, .8 * Math.max(0, Math.sin(time * 5 + i * .4)) ** 2); add(0); } slippers(); effects(dt); if (dawn < 1) strings(); weather(dt); fireworks(dt);
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .38, w / 2, h / 2, Math.hypot(w, h) * .56); v.addColorStop(0, 'rgba(2,4,10,0)'); v.addColorStop(1, `rgba(2,4,10,${mix(.62, .86, 1 - pw) * (1 - dawn)})`); ctx.globalAlpha = 1; ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);   // dark edges, red when bitten
    const low = g.hp / g.hpMax < .3 && !g.over ? .30 + .15 * Math.sin(time * 6) : 0, R = Math.max(red * .34, low); if (R > .01) { const q = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .6, w / 2, h / 2, Math.hypot(w, h) * .6); q.addColorStop(0, 'rgba(150,0,8,0)'); q.addColorStop(1, `rgba(150,0,8,${R})`); ctx.fillStyle = q; ctx.fillRect(0, 0, w, h); }
    if (mode === 'play' || mode === 'cards' || mode === 'pause') { bar(); arrows(); } camX = cx; camY = cy;
  }
  function you(a) {
    me = [w / 2 - X(g.x), h / 2 - Y(g.y)];
    const s = Math.hypot(g.slide[0], g.slide[1]), step = g.moving && mode === 'play' ? Math.floor(g.t * 7.4 * PEOPLE_PACE()) % 4 : 3, row = flare > .30 ? 4 : flare > .10 || s > 3 ? 5 : flare > 0 || s > 1.5 ? 4 : g.moving ? step : 3, up = INFO[g.who].up, breathe = row === 3 ? 1 + .008 * Math.sin(time * 2.2) : 1;
    put(g.who, col(g.face), row, g.x, g.y, up + (row < 3 && step % 2 ? .02 : 0), 1, a, red * .4, breathe);
    if (a === 1 && s > 1.5 && Rules.isWet(g, g.x, g.y) && Math.random() < .8) spray(g.x, g.y, 3, Math.atan2(-g.slide[1], -g.slide[0]), .7, 2.6, .03);
  }
  const PEOPLE_PACE = () => Rules.speedOf(g) / 2.75;
  function cat() { const c = g.cat; flat(glow.shadow, c.x, c.y, 0, 1.1, .8); put('cat', col(c.dir), (c.run * 2.6 | 0) % 6, c.x, c.y, INFO.cat.up * 1.7, 1.75, 1, .12); }
  function rings() {   // a ring that fills while you tip water or open a trunk; and Grandma settling down
    const ring = (x, y, r, k, warm, near) => { ctx.setLineDash([.12 * P, .10 * P]); oval(x, y, r, .03, warm ? '#ffdca0' : '#cfe3ff', near * .5); ctx.setLineDash([]); if (k > 0) oval(x, y, r, .085, warm ? '#ffcf7a' : '#cfe3ff', 1, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); };
    for (const q of g.water) if (q.full) { const d = Math.hypot(q.x - g.x, q.y - g.y); if (d < 3.2) ring(q.x, q.y, .92, q.tip, false, clamp(3.2 - d, 0, 1)); }
    for (const q of g.trunks) if (!q.open) ring(q.x, q.y, 1.15, q.k / Rules.OPEN, true, clamp(5 - Math.hypot(q.x - g.x, q.y - g.y), .5, 1));
    if (g.who === 'grandma' && g.rest > .15 && !g.over) { const k = Math.min(1, g.rest); oval(g.x, g.y, .62 + (k === 1 ? .04 * Math.sin(time * 9) : 0), .05, '#ffb765', .75 * k, -Math.PI / 2, -Math.PI / 2 + TAU * k); if (k === 1) { add(1); flat(glow.warm, g.x, g.y, 0, 2.3, .30); add(0); } }
  }
  function warnings(dt) {   // where big ones and streams are about to fly
    for (const b of g.bugs) if (b.mode === 'aim') beam(b.x, b.y, b.dir, 0, 6.5, b.kind === 'queen' ? .55 : .34, .5 + .4 * Math.sin(time * 26));
    for (const l of lines) { l.t += dt; const k = l.t / l.life; if (k >= 1) continue; const a = Math.min(1, k * 6) * (1 - k ** 4); ctx.save(); ctx.translate(X(l.x), Y(l.y)); ctx.scale(1, T); ctx.rotate(l.dir); const n = 13 * P, e = l.wide * P; ctx.globalAlpha = a * .24; ctx.fillStyle = '#ff5a3c'; ctx.fillRect(-n, -e, n * 2, e * 2); ctx.globalAlpha = a * .8; ctx.strokeStyle = '#ff8a6a'; ctx.lineWidth = .06 * P; const move = (time * 9 % 1.4) * P; ctx.beginPath(); for (let x = -n; x < n; x += 1.4 * P) { ctx.moveTo(x + move, -e * .55); ctx.lineTo(x + move + e * .5, 0); ctx.lineTo(x + move, e * .55); } ctx.stroke(); ctx.restore(); } lines = lines.filter(l => l.t < l.life);
  }
  function beam(x, y, dir, from, l, wide, a) { ctx.save(); ctx.translate(X(x), Y(y)); ctx.scale(1, T); ctx.rotate(dir); const r = ctx.createLinearGradient(0, 0, l * P, 0); r.addColorStop(0, 'rgba(255,60,40,0)'); r.addColorStop(.12, 'rgba(255,60,40,.5)'); r.addColorStop(1, 'rgba(255,60,40,0)'); ctx.globalAlpha = a; ctx.fillStyle = r; const q = wide * P; ctx.beginPath(); ctx.moveTo(0, -q * .55); ctx.lineTo(l * P, -q * 1.1); ctx.lineTo(l * P, q * 1.1); ctx.lineTo(0, q * .55); ctx.fill(); ctx.restore(); }
  function swarm(list) {
    const p = INFO.bugs.px, S7 = sheets.bugs; for (let i = 0; i < list.length; i++) {
      const b = list[i]; if (b.kind === 'roach' || b.kind === 'queen') { boss(b); continue; } if (b.mode === 'pass' && b.wait > 0 && Math.random() < .5) continue;
      const z = b.mode === 'land' ? .95 : .5 + .10 * Math.sin(time * 5 + b.ph), s = (b.full ? .52 : LEN[b.kind]) * 1.15 * P, sheet = b.hurt > 0 ? S7[LV + 1] : S7[level(b.x, b.y)]; ctx.globalAlpha = 1; ctx.drawImage(sheet, col(b.stun > 0 ? b.ph + time * 16 : b.dir) * p, ((b.full ? 6 : ROW[b.kind]) + ((time * 30 + i | 0) & 1)) * p, p, p, X(b.x) - s / 2, Y(b.y, z) - s / 2, s, s);
    }
  }
  function boss(b) { const n = b.kind, big = n === 'queen', z = .7 + .08 * Math.sin(time * 4); put(n, col(b.dir), (time * 30 | 0) & 1, b.x + (b.mode === 'aim' ? rnd(-.03, .03) : 0), b.y, z, big ? 1.75 : 1.05, 1, b.hurt > 0 ? 1 : .15); const l = big ? 1.5 : .8, x = X(b.x) - l * P / 2, y = Y(b.y, z) - (big ? .85 : .6) * P; ctx.globalAlpha = .9; ctx.fillStyle = '#0009'; ctx.fillRect(x, y, l * P, .06 * P); ctx.fillStyle = '#ff8a5c'; ctx.fillRect(x, y, l * P * clamp(b.hp / b.max, 0, 1), .06 * P); }
  function falls(dt) { for (const e of falling) { e.vz -= 9 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.dir += e.spin * dt; const p = INFO.bugs.px, s = (LEN[e.kind] || .5) * 1.15 * P; ctx.globalAlpha = 1; ctx.drawImage(e.burnt ? sheets.bugs[0] : sheets.bugs[level(e.x, e.y)], col(e.dir) * p, (e.full ? 6 : ROW[e.kind]) * p, p, p, X(e.x) - s / 2, Y(e.y, e.z) - s / 2, s, s); if (e.z <= 0) stamp(e); } falling = falling.filter(e => e.z > 0); }
  function hands(dt) {   // what you carry: racket and fan
    for (const s of swings) s.t += dt; swings = swings.filter(s => s.t < .17); const im = sheets.racket[level(g.x, g.y)], hold = (a, len, al) => { const s = 1.7 * len / .78 * P; ctx.save(); ctx.translate(X(g.x), Y(g.y, .85)); ctx.scale(1, T); ctx.rotate(a); ctx.globalAlpha = al; ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore(); };
    if (lvl(g, 'racket')) { if (swings.length) for (const s of swings) { const k = s.t / .17, e = 1 - (1 - k) * (1 - k); for (let i = 4; i >= 0; i--) hold(s.dir + s.side * mix(-1.25, 1.25, clamp(e - i * .07, 0, 1)), s.reach * .98, i ? .13 : 1); } else hold(g.face + .55 + .06 * Math.sin(time * 3), .95, 1); if (!g.power && !swings.length) { add(1); stick(glow.ember, g.x + Math.cos(g.face + .55) * .3, g.y + Math.sin(g.face + .55) * .3, .85, .22, .7); add(0); } }
    if (lvl(g, 'plate')) { clang = Math.max(0, clang - dt); const a = g.face + .9, x = g.x + Math.cos(a) * .42, y = g.y + Math.sin(a) * .42; put('plate', 0, clang > 0 ? 1 : 0, x + (clang > 0 ? rnd(-.02, .02) : 0), y, 1.05, 1.9, 1, .15); }
    if (lvl(g, 'vacuum')) hoover(dt);
    if (lvl(g, 'fan')) { const a = g.face - .35, x = g.x + Math.cos(a) * .5, y = g.y + Math.sin(a) * .5; put('fan', col(g.face), g.fanOn ? (time * 30 | 0) & 1 : 0, x, y, .62, 1.35); if (g.fanOn && mode === 'play') { const wd = Rules.fanWide(g), rr = Rules.fanReach(g); for (let i = 0; i < 2; i++) if (streaks.length < 70) streaks.push({ x, y, a: g.face + rnd(-1, 1) * Math.atan(wd), t: 0, life: rr / 7.5, l: rnd(.3, .7) }); } }
    ctx.strokeStyle = '#dbe9ff'; ctx.lineWidth = .014 * P; ctx.lineCap = 'round'; for (const s of streaks) { s.t += dt; const d = .35 + s.t * 7.5, c = Math.cos(s.a), q = Math.sin(s.a); ctx.globalAlpha = .30 * Math.max(0, 1 - s.t / s.life); ctx.beginPath(); ctx.moveTo(X(s.x + c * d), Y(s.y + q * d, .45)); ctx.lineTo(X(s.x + c * (d + s.l)), Y(s.y + q * (d + s.l), .45)); ctx.stroke(); } streaks = streaks.filter(s => s.t < s.life);
  }
  function slipperAt(x, y, z, r, dir, a) { const s = .34 / .285 * 2.15 * r * P * (1 + z * .12); ctx.save(); ctx.translate(X(x), Y(y, z)); ctx.scale(1, T); ctx.rotate(dir); ctx.globalAlpha = a; ctx.drawImage(sheets.slipper[level(x, y)], -s / 2, -s / 2, s, s); ctx.restore(); }
  function slippers() { for (const c of g.smacks) if (c.in < .24) { const k = clamp(c.in / .24, 0, 1), d = Math.atan2(c.y - g.y, c.x - g.x); flat(glow.shadow, c.x, c.y, 0, c.r * mix(2.6, 1.6, k), .9 * (1 - k)); if (c.from) slipperAt(mix(c.x, c.from[0], k), mix(c.y, c.from[1], k), Math.sin(k * Math.PI) * 1.3, c.r, d + k * 5, 1); else slipperAt(c.x, c.y, k * k * 2.8, c.r, d - k * 1.1, Math.min(1, (1 - k) * 3)); } }
  function effects(dt) {
    for (const e of fx) {
      e.t += dt; const k = e.t / e.life; if (k >= 1) continue;
      if (e.k === 'smack') { flat(glow.dust, e.x, e.y, .05, e.r * mix(1.8, 4, k), (1 - k) * .9); slipperAt(e.x, e.y, k < .4 ? 0 : (k - .4) * 2.2, e.r, e.dir, k < .4 ? 1 : 1 - (k - .4) / .6); oval(e.x, e.y, e.r * mix(1, 1.9, k), .05 * (1 - k), '#ffe9c4', (1 - k) * .55); }
      else if (e.k === 'zap') { add(1); stick(glow.blue, e.x, e.y, .5, mix(1.25, .5, k), 1 - k * .6); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#d8ecff'; ctx.lineWidth = .022 * P; for (let i = 0; i < 3; i++) { const a = e.s + i * 2.1; jag(e.x, e.y, e.x + Math.cos(a) * .42, e.y + Math.sin(a) * .42, .5, .09); } add(0); }
      else if (e.k === 'arc') { add(1); ctx.globalAlpha = (1 - k) * .5; ctx.strokeStyle = '#5fa4ff'; ctx.lineWidth = .11 * P; jag(e.x, e.y, e.x2, e.y2, .5, .16); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#f0f8ff'; ctx.lineWidth = .03 * P; jag(e.x, e.y, e.x2, e.y2, .5, .16); stick(glow.blue, e.x2, e.y2, .5, .9, 1 - k); add(0); }
      else if (e.k === 'ring') { if (k > 0) { oval(e.x, e.y, e.r * (.15 + .85 * k), .07 * (1 - k * .6), '#fff3d8', (1 - k) * .75); } } else if (e.k === 'blast') { oval(e.x, e.y, e.r * Math.sqrt(k), .16 * (1 - k), '#ffffff', (1 - k) * .8); flat(glow.steam, e.x, e.y, .2, e.r * (1.6 + k), (1 - k)); }
      else if (e.k === 'wave') oval(e.x, e.y, mix(.5, 2.4, k), .07 * (1 - k), '#cfe0f5', (1 - k) * .7); else if (e.k === 'burst') flat(glow.dust, e.x, e.y, .3, mix(1, 4.5, k), 1 - k);
    } fx = fx.filter(e => e.t < e.life);
    for (const b of bits) { b.t += dt; b.vz -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.t < b.life) { ctx.globalAlpha = 1 - (b.t / b.life) ** 2; if (b.bright === 2) { ctx.globalAlpha *= .55; ctx.strokeStyle = b.color; ctx.lineWidth = b.size * 2 * P; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y, b.z)); ctx.lineTo(X(b.x - b.vx * .035), Y(b.y - b.vy * .035, Math.max(0, b.z - b.vz * .035))); ctx.stroke(); continue; } if (b.bright) add(1); ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y, b.z), b.size * P, 0, TAU); ctx.fill(); if (b.bright) add(0); } } bits = bits.filter(b => b.t < b.life);
  }
  function floorThings() {   // torch light, pressure cookers and the steam they leave
    const q = g.torch; if (q) { const f = .94 + .06 * Math.sin(time * 23) * Math.sin(time * 7); shine(I.roof_dawn, q.x, q.y, 2.5, .85 * f * (1 - dawn)); shine(tint.warm, mix(g.x, q.x, .55), mix(g.y, q.y, .55), 1.4, .4 * f * (1 - dawn)); const px = Math.cos(q.dir + 1.57), py = Math.sin(q.dir + 1.57), hx = g.x + Math.cos(q.dir) * .3, hy = g.y + Math.sin(q.dir) * .3; add(1); const r = ctx.createLinearGradient(X(hx), Y(hy, .8), X(q.x), Y(q.y)); r.addColorStop(0, 'rgba(255,236,196,.34)'); r.addColorStop(1, 'rgba(255,236,196,0)'); ctx.globalAlpha = 1 - dawn; ctx.fillStyle = r; ctx.beginPath(); ctx.moveTo(X(hx), Y(hy, .85)); ctx.lineTo(X(q.x + px * 1.0), Y(q.y + py * 1.0)); ctx.lineTo(X(q.x - px * 1.0), Y(q.y - py * 1.0)); ctx.fill(); add(0); }
    for (const p of g.pots) { const L = lvl(g, 'cooker'), r = L >= 2 ? 2.6 : 2, k = clamp(p.t / 2.8, 0, 1), wild = p.t > .7 && p.blown < (L >= 5 ? 2 : 1) ? .012 + .03 * k : 0; ctx.setLineDash([.16 * P, .12 * P]); oval(p.x, p.y, r, .035, '#ffd9b0', .22 + .5 * k * (p.blown ? .4 : 1)); ctx.setLineDash([]); flat(glow.shadow, p.x, p.y + .03, 0, 1.0, .9); put('cooker', 0, 0, p.x + rnd(-wild, wild), p.y + rnd(-wild, wild), INFO.cooker.up * 2.1, 2.1, Math.min(1, p.t * 6, ((L >= 5 ? 4.2 : 3.4) - p.t) * 4)); if (p.t > .5 && !p.blown && Math.random() < .3 + .5 * k) puffs.push({ x: p.x, y: p.y, z: .55, vx: rnd(-.1, .1), vy: rnd(-.1, .1), vz: rnd(.5, 1), t: 0, life: .5, r: .2 }); }
    for (const c of g.clouds) { const a = Math.min(1, c.left, (c.all - c.left) * 3); for (let i = 0; i < 7; i++) { const u = i * 2.4 + time * .25, d = c.r * .5 * (i ? 1 : 0); flat(i % 2 ? glow.steam : glow.hot, c.x + Math.cos(u) * d, c.y + Math.sin(u) * d, .15, c.r * 1.5, a * .8); } }
  }
  function above(dt) {   // nets over the swarm, steam, bats, the flying ball
    for (const n of g.nets) { const fall = clamp(n.in / .35, 0, 1), a = Math.min(1, n.left * 3); put('net', 0, 0, n.x, n.y + .05, INFO.net.up * n.r + fall * fall * 2.2, n.r * (1 + fall * .25), a * (1 - fall * .4) * .7, .16); }
    if (g.hung) put('canopy', 0, 0, g.x, g.y + .04, INFO.canopy.up * 1.08 + clamp((g.hung - 2.9) / .3, 0, 1) * 1.6, 1.08, Math.min(.72, g.hung * 3), .25);
    for (const p of puffs) { p.t += dt; const k = p.t / p.life; if (k >= 1) continue; const s = Math.exp(-3 * dt); p.vx *= s; p.vy *= s; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; stick(glow.steam, p.x, p.y, p.z, p.r * (.6 + k), (1 - k) * .75); } puffs = puffs.filter(p => p.t < p.life); if (puffs.length > 160) puffs.splice(0, puffs.length - 160);
    for (const q of g.balls) { flat(glow.shadow, q.x, q.y, 0, q.r * 2.6, .8); spun += dt * 14; const s = INFO.ball.cell * q.r / .27 * P; ctx.save(); ctx.translate(X(q.x), Y(q.y, .35)); ctx.rotate(spun); ctx.globalAlpha = 1; ctx.drawImage(I.ball, -s / 2, -s / 2, s, s); ctx.restore(); if (Math.random() < .6) bit(q.x, q.y, .3, rnd(-1, 1), rnd(-1, 1), rnd(0, 1), .3, .02, '#8a7a66'); }
    for (const c of g.bats) { flat(glow.shadow, c.x, c.y, 0, 1.3, .9); put('bat', col(c.dir), Math.floor(c.flap * 11) % 4, c.x, c.y, 1.0 + .1 * Math.sin(c.flap * 9), 1.4, 1, .62); }
  }
  function hoover(dt) {   // the vacuum cleaner in your hand, and air rushing in
    const V = g.vac, c = Math.cos(V.dir), s = Math.sin(V.dir), x = g.x + c * .42, y = g.y + s * .42, R = lvl(g, 'cyclone') ? 3.8 : lvl(g, 'vacuum') >= 2 ? 3.6 : 2.7, sh = V.on ? .012 : 0; put('vacuum', col(V.dir), 0, x + rnd(-sh, sh), y + rnd(-sh, sh), .72, 1.75, 1, .12);
    if (!V.on || mode !== 'play') return; ctx.strokeStyle = '#dfe8f5'; ctx.lineCap = 'round'; ctx.lineWidth = .016 * P; const nx = g.x + c * .7, ny = g.y + s * .7, wide = lvl(g, 'cyclone') ? Math.PI : .85; for (let i = 0; i < 16; i++) { const a = V.dir + ((i * .618 + .13) % 1 * 2 - 1) * wide, k = 1 - (time * 1.9 + i * .37) % 1, d = .3 + k * (R - .5), e = d + .32 * k + .08; ctx.globalAlpha = .42 * (1 - k) + .06; ctx.beginPath(); ctx.moveTo(X(nx + Math.cos(a) * d), Y(ny + Math.sin(a) * d, .6)); ctx.lineTo(X(nx + Math.cos(a) * e), Y(ny + Math.sin(a) * e, .6)); ctx.stroke(); }
  }
  function switchBox() {
    const b = g.box, ready = !b.off && !b.wait && !g.cutOn, near = clamp(5 - Math.hypot(b.x - g.x, b.y - g.y), 0, 1); flat(glow.shadow, b.x, b.y + .05, 0, 1.4, .8); put('box', 0, 0, b.x, b.y, INFO.box.up, 1.05, 1, .25); add(1); stick(ready ? glow.fireGreen : glow.ember, b.x + .16, b.y + .02, 1.22, .5 + .06 * Math.sin(time * 5), .95); add(0);
    if (ready && near) { ctx.setLineDash([.12 * P, .10 * P]); oval(b.x, b.y, 1.3, .03, '#9dffb0', near * .5); ctx.setLineDash([]); if (b.k) oval(b.x, b.y, 1.3, .085, '#9dffb0', 1, -Math.PI / 2, -Math.PI / 2 + TAU * b.k); }
  }
  function jag(x1, y1, x2, y2, z, amp) { const n = 5; ctx.beginPath(); ctx.moveTo(X(x1), Y(y1, z)); for (let i = 1; i < n; i++) { const k = i / n; ctx.lineTo(X(mix(x1, x2, k) + rnd(-amp, amp)), Y(mix(y1, y2, k) + rnd(-amp, amp), z)); } ctx.lineTo(X(x2), Y(y2, z)); ctx.stroke(); }
  function strings() {
    const sway = g.gust ? .22 * Math.sin(time * 5) + .2 : .02 * Math.sin(time); ctx.globalAlpha = .85 * (1 - dawn * .4); ctx.strokeStyle = '#06070a'; ctx.lineWidth = Math.max(1, .022 * P); for (const q of WIRES) { ctx.beginPath(); q.forEach(([x, y, z], i) => { const s = sway * Math.sin(i / 40 * Math.PI); i ? ctx.lineTo(X(x + s), Y(y + s, z)) : ctx.moveTo(X(x), Y(y, z)); }); ctx.stroke(); }
    for (const b of BULBS) { const s = sway * Math.sin(b.x / RW * Math.PI), x = X(b.x + s), y = Y(b.y + s, b.z); if (x < -150 || y < -150 || x > w + 150 || y > h + 150) continue; const k = pw * (1 - dawn * .8); ctx.globalAlpha = 1; ctx.fillStyle = k > .3 ? '#ffe9bd' : '#2a2520'; ctx.beginPath(); ctx.ellipse(x, y + .05 * P, .055 * P, .075 * P, 0, 0, TAU); ctx.fill(); if (k > .02) { add(1); stick(glow.warm, b.x + s, b.y + s, b.z - .08, 1.7, .85 * k); add(0); ctx.fillStyle = '#fff3d6'; for (let i = 0; i < 2; i++) { const a = time * (2.6 + i) + b.ph * 3 + i * 2; ctx.globalAlpha = .55 * k; ctx.beginPath(); ctx.arc(x + Math.cos(a) * .24 * P * (1 + .4 * Math.sin(a * 2.7)), y + Math.sin(a * 1.3) * .2 * P, .018 * P, 0, TAU); ctx.fill(); } } }
  }
  let wet = 0;
  function weather(dt) {   // rain falls in front of everything; wind carries dust and leaves
    wet += ((g.raining ? 1 : 0) - wet) * Math.min(1, dt * 1.6); if (wet > .02) {
      const n = Math.round(w * h / 5200 * wet); ctx.strokeStyle = pw > .5 ? '#f3dfbd' : '#b9d0f2'; ctx.lineWidth = Math.max(1, .012 * P); ctx.globalAlpha = .26 * wet; ctx.beginPath(); for (let i = 0; i < n; i++) { const x = rnd(-60, w), y = rnd(-60, h), l = rnd(.35, .75) * P; ctx.moveTo(x, y); ctx.lineTo(x + l * .10, y + l); } ctx.stroke();
      for (let i = 0; i < 5; i++) if (drops.length < 90) drops.push({ x: camX + rnd(-.5, .5) * w / P, y: camY + rnd(-.5, .5) * h / P / T, t: 0 }); ctx.globalAlpha = .06 * wet; ctx.fillStyle = '#6f8fc0'; ctx.fillRect(0, 0, w, h);
    }
    for (const d of drops) { d.t += dt * 3.2; oval(d.x, d.y, .04 + d.t * .16, .012, '#d6e4f7', .5 * (1 - d.t)); } drops = drops.filter(d => d.t < 1);
    if (g.gust && mode === 'play') for (let i = 0; i < 2; i++) if (dust.length < 90) dust.push({ x: camX - g.gust[0] * w / P * .55 + rnd(-.6, .6) * w / P, y: camY - g.gust[1] * h / P / T * .55 + rnd(-.6, .6) * h / P / T, z: rnd(.05, 1.6), vx: g.gust[0] * rnd(8, 14), vy: g.gust[1] * rnd(8, 14), t: 0, leaf: Math.random() < .22, a: rnd(TAU) });
    for (const d of dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; const a = Math.min(1, d.t * 5, (1.6 - d.t) * 3), x = X(d.x), y = Y(d.y, d.z + .2 * Math.sin(d.t * 7 + d.a)); if (d.leaf) { ctx.save(); ctx.translate(x, y); ctx.rotate(d.a + d.t * 9); ctx.globalAlpha = a; ctx.fillStyle = css(shade(clamp(lightAt(clamp(d.x, 0, 29), clamp(d.y, 0, 19)), 0, 1), dawn).map((v, i) => v * [.55, .5, .2][i])); ctx.beginPath(); ctx.ellipse(0, 0, .09 * P, .04 * P * Math.abs(Math.cos(d.t * 8 + d.a)) + 1, 0, 0, TAU); ctx.fill(); ctx.restore(); } else { ctx.globalAlpha = a * .28; ctx.strokeStyle = '#d8dfec'; ctx.lineWidth = .014 * P; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.vx * .05 * P, y - d.vy * .05 * P * T); ctx.stroke(); } } dust = dust.filter(d => d.t < 1.6);
  }
  let dust = [];
  function fireworks(dt) { add(1); for (const s of sky) { s.t += dt; const k = s.t / s.life; if (k >= 1) continue; const e = 1 - (1 - Math.min(1, k * 1.6)) ** 3, a = k < .5 ? 1 : 1 - (k - .5) * 2; if (k < .14) stick(s.c, s.x, s.y, s.z, 5 * (1 - k * 5), .9); for (const d of s.dots) stick(s.c, s.x + d[0] * e, s.y + d[1] * e, s.z + d[2] * e - k * k * 1.4, (.42 - .2 * k), a * (Math.random() < .25 && k > .35 ? .25 : 1)); } add(0); sky = sky.filter(s => s.t < s.life); }
  function label(text, dy, color = '#eef4ff') { ctx.globalAlpha = 1; ctx.font = `700 ${.2 * P | 0}px Schibsted`; ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText(text, X(g.x), dy); ctx.shadowBlur = 0; }
  function bar() {
    const x = X(g.x) - .5 * P, y = Y(g.y) + .24 * P, k = clamp(g.hp / g.hpMax, 0, 1), c = g.shakeIn / Rules.SHAKE; ctx.globalAlpha = .92; ctx.fillStyle = '#0a0508'; ctx.beginPath(); ctx.roundRect(x - 2, y - 2, P + 4, .105 * P + 4, 99); ctx.fill(); if (k > .02) { ctx.fillStyle = k < .3 ? '#ff4646' : '#d3202a'; ctx.beginPath(); ctx.roundRect(x, y, P * k, .105 * P, 99); ctx.fill(); }
    if (c > 0) { ctx.globalAlpha = .7; ctx.fillStyle = '#0a0508'; ctx.fillRect(x + .1 * P, y + .15 * P, .8 * P, .035 * P); ctx.fillStyle = '#cfe3ff'; ctx.fillRect(x + .1 * P, y + .15 * P, .8 * P * (1 - c), .035 * P); }
    const sat = g.bugs.some(b => b.mode === 'land'); if (g.napping && g.hp < g.hpMax) { label('Zzz', y + .40 * P, '#ffd9a0'); } else if (g.hidden && !sat) label('Hidden', y + .40 * P);
  }
  function arrows() {   // where standing water and trunks are, when they are off the screen
    const m = .42 * P; const at = (x0, y0, f) => { const x = X(x0), y = Y(y0); if (x > m && y > m && x < w - m && y < h - m) return; const dx = x - w / 2, dy = y - h / 2, k = Math.min((w / 2 - m) / Math.abs(dx || 1), (h / 2 - m * 1.1) / Math.abs(dy || 1)), ax = w / 2 + dx * k, ay = Math.max(h / 2 + dy * k, ax < w * .16 || ax > w * .84 ? .155 * h : .95 * P); ctx.save(); ctx.translate(ax, ay); f(Math.atan2(dy, dx)); ctx.restore(); }, tip = (a, s) => { ctx.rotate(a); ctx.beginPath(); ctx.moveTo(s * 2.1, 0); ctx.lineTo(s * 1.4, -s * .5); ctx.lineTo(s * 1.4, s * .5); ctx.fill(); };
    for (const q of g.water) if (q.full) at(q.x, q.y, a => { const hot = q.eggs >= 3, s = (.12 + .022 * q.eggs) * P; ctx.globalAlpha = hot ? .7 + .3 * Math.sin(time * 6) : .6; ctx.fillStyle = hot ? '#ff6a55' : '#a9cdf5'; ctx.beginPath(); ctx.moveTo(0, -s * 1.35); ctx.bezierCurveTo(s * .9, -s * .1, s, s * .35, 0, s); ctx.bezierCurveTo(-s, s * .35, -s * .9, -s * .1, 0, -s * 1.35); ctx.fill(); tip(a, s); });
    for (const q of g.trunks) if (!q.open) at(q.x, q.y, a => { const s = .17 * P; ctx.globalAlpha = .75 + .25 * Math.sin(time * 5); ctx.fillStyle = '#ffcf7a'; ctx.fillRect(-s, -s * .3, s * 2, s * 1.1); ctx.beginPath(); ctx.roundRect(-s * 1.08, -s * .9, s * 2.16, s * .5, s * .15); ctx.fill(); tip(a, s); });
    if (g.box && !g.box.off && !g.box.wait && !g.cutOn) at(g.box.x, g.box.y, a => { const s = .16 * P; ctx.globalAlpha = .85; ctx.fillStyle = '#9dffb0'; ctx.beginPath(); for (const [x, y] of [[.25, -1.2], [-.65, .15], [-.05, .15], [-.25, 1.2], [.65, -.2], [.05, -.2]]) ctx.lineTo(x * s, y * s); ctx.fill(); tip(a, s); });
  }
  function joystick(grip) { const k = w / innerWidth; ctx.globalAlpha = .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(grip.x * k, grip.y * k, 58 * k, 0, TAU); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(grip.nx * k, grip.ny * k, 22 * k, 0, TAU); ctx.fill(); }
  function portrait(who, canvas, dir = 4) { const q = INFO[who], p = q.px, s = canvas.width, k = .62, x = canvas.getContext('2d'); x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, s, canvas.height); x.drawImage(I[who], (dir + (1 - k) / 2) * p, (3 + (1 - k) / 2 - .02) * p, k * p, k * p, 0, 0, s, s); }
  function reset(game, lookX, lookY) { g = game; for (const q of g.water) q.gone = 0; fx = []; bits = []; falling = []; flashes = []; swings = []; streaks = []; lines = []; drops = []; dust = []; sky = []; puffs = []; clang = 0; dx2.clearRect(0, 0, decal.width, decal.height); pw = 1; dawn = red = shake = soak = flare = wet = zaps = 0; if (g.mod.wet) soak = 1; lastTick = -1; camX = lookX ?? g.x; camY = lookY ?? g.y; }
  return { load, prepare, size, frame, mark, get me() { return me; }, react, takeZaps, joystick, portrait, reset, get dawn() { return dawn; }, get time() { return time; }, quality(q) { quality = q; size(); }, get sharp() { return `${w} x ${h}, ${Math.round(quality * 100)} %`; }, toWorld: (cx, cy) => { const k = innerWidth / w; return [cx - X(g.x) * k, (cy - Y(g.y, .7) * k) / T]; } };
})();
