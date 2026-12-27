// The page around the night: start, cards, clock, walking, saving, main loop.
'use strict';
const $ = q => document.querySelector(q), TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, GEAR = Rules.GEAR, TOUCH = matchMedia('(pointer:coarse)').matches;
let g = null, mode = 'wait';
const icon = k => { const G = GEAR[k]; return 'pics/icon-' + (G && G.big ? Object.keys(G.needs)[0] : k === 'splash' || k === 'slide' ? 'water' : k) + '.webp'; };

// ---------- what is remembered between visits ----------
const KEY = 'mosquito-night'; let save = { tries: [], who: 'sleeper', mute: false, knows: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { if (Array.isArray(s.tries)) save.tries = s.tries.filter(t => t && typeof t === 'object').slice(-50); if (Rules.PEOPLE[s.who]) save.who = s.who; save.mute = s.mute === true; if (s.knows && typeof s.knows === 'object') save.knows = { ...s.knows }; } } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

// ---------- short messages ----------
function say(t, ms = 1600, does = '') { if (!t) return; const n = $('#news'); n.textContent = t; if (does) { const s = document.createElement('small'); s.textContent = does; n.append(s); } n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), ms); }
function hint(t) { const n = $('#tip'); if (t && n.textContent !== t) n.textContent = t; n.classList.toggle('on', !!t); }
function events() { for (const e of g.ev.splice(0)) { Draw.react(e); Sound.react(e); if (e.k === 'news') { say(e.a.text, e.a.does ? 5200 : 2200, e.a.does); if (e.a.last) now.push({ text: e.a.text, does: e.a.does, from: g.t, last: e.a.last }); } else if (e.k === 'splash') say(e.a.eggs > 4.5 ? 'Jackpot' : 'Tipped over', 900); else if (e.k === 'die' && e.a.kind === 'queen') say('Got her'); else if (e.k === 'shake') { if (e.a.wet) save.knows.slide = 1; if (e.a.n) save.knows.shake = 1; } else if (e.k === 'lost' || e.k === 'sun') finish(); } }

// what is going on right now, under the clock, with a line that runs out
let now = [], nowOld = '';
function showNow() { now = now.filter(n => g.t < n.from + n.last); const key = now.map(n => n.text).join(); if (key !== nowOld) { nowOld = key; $('#now').innerHTML = now.map(n => `<div title="${n.does}">${n.text}<i></i></div>`).join(''); } now.forEach((n, i) => { $('#now').children[i].lastChild.style.width = (1 - (g.t - n.from) / n.last) * 100 + '%'; }); }

// ---------- the clock, a real bedside one ----------
const SEG = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f], led = $('#led').getContext('2d'); let ledOld = '';
const clock = t => { const m = Math.floor(clamp(t / Rules.NIGHT, 0, 1) * 390) + 23 * 60, H = Math.floor(m / 60) % 24; return [(H % 12) || 12, m % 60, H >= 12 ? 'PM' : 'AM']; }, spoken = t => { const [H, M, a] = clock(t); return `${H}:${String(M).padStart(2, '0')} ${a}`; };
function showClock(t, on) {
  const [H, M, ap] = clock(t), key = [H, M, on].join(); if (key === ledOld) return; ledOld = key; const x = led; x.clearRect(0, 0, 336, 104); x.save(); x.transform(1, 0, -.09, 1, 22, 0); x.shadowColor = '#ff2a14';
  const digit = (d, ox) => { const s = SEG[d], W = 42, H2 = 33, q = (b, px, py, v) => { const lit = d >= 0 && s >> b & 1; x.fillStyle = lit && on ? '#ff4a33' : lit ? '#6b1a12' : '#1d0a09'; x.shadowBlur = lit && on ? 12 : 0; x.beginPath(); if (v) { x.moveTo(px, py + 3); x.lineTo(px + 4.5, py + 8); x.lineTo(px + 4.5, py + H2 - 6); x.lineTo(px, py + H2 - 1); x.lineTo(px - 4.5, py + H2 - 6); x.lineTo(px - 4.5, py + 8); } else { x.moveTo(px + 3, py); x.lineTo(px + 8, py - 4.5); x.lineTo(px + W - 8, py - 4.5); x.lineTo(px + W - 3, py); x.lineTo(px + W - 8, py + 4.5); x.lineTo(px + 8, py + 4.5); } x.fill(); }; q(0, ox, 18, 0); q(1, ox, 18, 1); q(2, ox + W, 18, 1); q(3, ox, 18 + H2, 0); q(4, ox, 18 + H2, 1); q(5, ox + W, 18 + H2, 1); q(6, ox, 18 + 2 * H2, 0); };
  digit(H > 9 ? 1 : -1, 8); digit(H % 10, 68); digit(M / 10 | 0, 146); digit(M % 10, 206); x.fillStyle = on ? '#ff4a33' : '#6b1a12'; x.shadowBlur = on ? 10 : 0; for (const y of [36, 68]) { x.beginPath(); x.arc(128, y, 5, 0, TAU); x.fill(); } x.shadowBlur = 0; x.restore(); x.fillStyle = on ? '#ff4a33' : '#6b1a12'; x.font = '800 23px Schibsted'; x.fillText(ap, 282, 88);
}

// ---------- around the picture ----------
let hudOld = '';
function hud() {
  $('#xp i').style.width = clamp(g.xp / g.need, 0, 1) * 100 + '%'; showClock(g.t, g.power); const K = Object.keys(g.gear).filter(k => k !== 'water'), key = K.map(k => k + g.gear[k]).join();
  if (key !== hudOld) { hudOld = key; $('#gear').innerHTML = K.map(k => `<div class="${GEAR[k].big ? 'big' : ''}"><img src="${icon(k)}" alt="${GEAR[k].name}"><b>${GEAR[k].big ? '' : '<i></i>'.repeat(g.gear[k])}</b></div>`).join(''); }
  showNow(); const n = g.kills.toLocaleString('en'); if ($('#kills').dataset.n !== n) { $('#kills').dataset.n = n; $('#kills').innerHTML = n + '<small>killed</small>'; }
  const s = $('#shake'), k = 1 - g.shakeIn / Rules.SHAKE; s.style.setProperty('--k', k.toFixed(3)); s.classList.toggle('ready', k >= 1); s.classList.toggle('now', k >= 1 && g.sitting >= 3);
}
function leads(k) {   // what this pick can grow into, in one or two short lines
  const l = Rules.BIG.filter(b => k in GEAR[b].needs && !g.gear[b]), full = b => Object.keys(GEAR[b].needs)[0], other = b => Object.keys(GEAR[b].needs).find(n => n !== k), mine = l.filter(b => full(b) === k || g.gear[full(b)]);
  if (mine.length) return mine.slice(0, 2).map(b => `Full ${GEAR[full(b)].name} and ${GEAR[Object.keys(GEAR[b].needs)[1]].name} make ${GEAR[b].name}`).join('<br>'); return l.length ? 'Goes well with ' + l.map(b => GEAR[other(b)].name).join(' and ') : '';
}
let cardsAt = 0;
function cards() {
  mode = 'cards'; $('#news').classList.remove('on'); cardsAt = performance.now(); Sound.level(); $('#cards h2').textContent = { gift: 'It dropped something. Pick one.', trunk: 'In the old trunk. Pick one.' }[g.why] || 'Pick one';
  $('#row').innerHTML = g.choices.map(k => {
    const G = GEAR[k], l = g.gear[k] || 0, em = G.big || k === 'water' ? '' : leads(k);
    return `<button class="card ${G.big ? 'big' : ''}"><img src="${icon(k)}" alt=""><strong>${G.name}</strong>${G.max < 9 && !G.big ? `<u>${Array.from({ length: G.max }, (_, j) => `<i class="${j < l ? 'f' : j === l ? 'n' : ''}"></i>`).join('')}</u>` : ''}<span>${k === 'water' ? G.text[0] : G.text[l]}</span>${em ? `<em>${em}</em>` : ''}</button>`;
  }).join(''); $('#cards').hidden = false; stopStick();
}
function take(i) { if (mode !== 'cards' || performance.now() - cardsAt < 220 || !g.choices || !g.choices[i]) return; Rules.choose(g, g.choices[i]); events(); if (g.choices) { cards(); return; } $('#cards').hidden = true; mode = 'play'; hud(); }
$('#row').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) take([...$('#row').children].indexOf(b)); });

const BY = { splash: 'Tipped water', slide: 'Sliding', truck: 'Fogging truck', cat: 'The cat' };
function finish() {
  mode = 'over'; hint(''); now = []; showNow(); const won = g.over === 'sunrise', sum = Object.values(g.by).reduce((a, b) => a + b, 0) || 1, by = Object.entries(g.by).sort((a, b) => b[1] - a[1]).filter(([, v]) => v / sum > .005), name = Rules.PEOPLE[g.who].name;
  save.tries.push({ won, who: g.who, t: Math.round(g.t), at: spoken(g.t), level: g.level, kills: g.kills, tipped: g.tipped, opened: g.opened, seen: g.plan.filter(p => p.on).map(p => p.k), gear: Object.entries(g.gear).filter(([k]) => k !== 'water').map(([k, l]) => GEAR[k].name + (GEAR[k].big ? '' : ' ' + l)).join(', ') }); save.tries = save.tries.slice(-50); keep();
  setTimeout(() => {
    mode = 'end'; $('#end h2').textContent = won ? 'Sunrise.' : `Bitten out at ${spoken(g.t).replace(' ', '\u00a0')}`; $('#end p').textContent = won ? `${name} made it. Sleep: none. They still drank ${Math.round(g.lost)} ml.` : `They drank ${Math.round(g.lost)} ml of you. Sunrise was ${Math.ceil(Rules.NIGHT - g.t)} seconds away.`;
    $('#nums').innerHTML = [[g.kills.toLocaleString('en'), 'mosquitoes killed'], [g.level, 'level'], [g.tipped, g.tipped === 1 ? 'water tipped over' : 'waters tipped over'], [g.opened, g.opened === 1 ? 'trunk opened' : 'trunks opened']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
    $('#by').innerHTML = by.map(([k, v]) => `<div>${BY[k] && k !== 'splash' && k !== 'slide' ? '<span></span>' : `<img src="${icon(k)}" alt="">`}<span>${BY[k] || GEAR[k].name}</span><i style="width:${v / by[0][1] * 100}%"></i><s>${Math.round(v / sum * 100)}%</s></div>`).join(''); $('#copy').textContent = 'Copy my results'; $('#end').className = won ? 'veil won' : 'veil'; $('#end').hidden = false; $('#hud').hidden = true;
  }, won ? 4600 : 1900);
}
$('#copy').onclick = async () => { const t = 'Mosquito Night, test 3\n' + save.tries.map((r, i) => `Try ${i + 1}, ${Rules.PEOPLE[r.who] ? Rules.PEOPLE[r.who].name : ''}: ${r.won ? 'survived until sunrise' : `bitten out at ${r.at} (${r.t} s)`}, level ${r.level}, ${r.kills} killed, ${r.tipped} waters, ${r.opened} trunk${r.opened === 1 ? '' : 's'}. ${r.gear}`).join('\n'); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } $('#copy').textContent = 'Copied'; };

// ---------- start, pause ----------
function about() { const p = Rules.PEOPLE[save.who]; $('#about').innerHTML = `<strong>${p.name}</strong><span>Starts with: ${GEAR[p.first].name}</span><p>${p.text}</p>`; }
function people() { about(); $('#who').innerHTML = Object.entries(Rules.PEOPLE).map(([k, p]) => `<button role="radio" aria-checked="${k === save.who}" aria-label="${p.name}" data-k="${k}"><canvas width="208" height="208"></canvas></button>`).join(''); for (const b of $('#who').children) Draw.portrait(b.dataset.k, b.firstChild); }
$('#who').onclick = e => { const b = e.target.closest('button'); if (!b) return; save.who = b.dataset.k; keep(); for (const o of $('#who').children) o.setAttribute('aria-checked', o === b); about(); title(); };
function title() {   // the picture behind the start page
  g = Rules.start({ seed: 7, who: save.who }); g.x = 15.9; g.y = 10.6; g.face = 2.2; const wide = innerWidth > 760; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.6 + i * .19, b = Rules.bug(g, i % 5 === 4 ? 'tiger' : i % 3 === 2 ? 'quick' : 'gnat', g.x + Math.cos(a) * r * 1.2, g.y + Math.sin(a) * r); b.dir = a + Math.PI + .5; } Draw.reset(g, wide ? 11.3 : 15.6, wide ? 10.2 : 13.5); mode = 'title';
}
function home() { $('#end').hidden = $('#hud').hidden = $('#cards').hidden = true; title(); $('#start').hidden = false; }
function begin() { Sound.start(); g = Rules.start({ seed: Math.random() * 4294967296 >>> 0, who: save.who }); Draw.reset(g); hudOld = ledOld = ''; now = []; owed = 0; $('#start').hidden = $('#end').hidden = $('#cards').hidden = true; $('#hud').hidden = false; mode = 'play'; hint(''); hud(); }
$('#go').onclick = begin; $('#again').onclick = begin; $('#other').onclick = home;
function pause(on) { if (on && mode === 'play') { mode = 'pause'; say('Paused', 1e9); hint('Press P or tap to go on'); } else if (!on && mode === 'pause') { mode = 'play'; $('#news').classList.remove('on'); hint(''); } Sound.hush(mode === 'pause'); }
$('#stop').onclick = e => { pause(mode !== 'pause'); e.currentTarget.blur(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
function speaker() { $('#snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${save.mute ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>'}</svg>`; Sound.mute = save.mute; } $('#snd').onclick = () => { save.mute = !save.mute; keep(); speaker(); $('#snd').blur(); };

// ---------- walking and shaking ----------
const keys = new Set, MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }; let grip = null, wants = 0; const stopStick = () => { grip = null; }, shakeIt = () => { if (mode === 'play') wants = performance.now(); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space' && (mode === 'play' || mode === 'over')) { e.preventDefault(); if (!e.repeat) shakeIt(); } else if (/^(Digit|Numpad)[123]$/.test(e.code)) take(+e.code.slice(-1) - 1); else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) pause(mode !== 'pause'); else if (e.code === 'KeyM' && !e.repeat) $('#snd').click(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stopStick(); });
const cv = $('#c'); cv.addEventListener('pointerdown', e => { if (mode === 'pause') { pause(false); return; } if (mode !== 'play') return; if (e.button === 2) { shakeIt(); return; } if (grip) { shakeIt(); return; } cv.setPointerCapture(e.pointerId); grip = { id: e.pointerId, x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, mouse: e.pointerType === 'mouse' }; });
cv.addEventListener('pointermove', e => { if (!grip || e.pointerId !== grip.id) return; grip.nx = e.clientX; grip.ny = e.clientY; if (!grip.mouse) { const dx = grip.nx - grip.x, dy = grip.ny - grip.y, l = Math.hypot(dx, dy), m = 58; if (l > m) { grip.x += dx * (1 - m / l); grip.y += dy * (1 - m / l); } } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (grip && e.pointerId === grip.id) stopStick(); }); addEventListener('contextmenu', e => e.preventDefault()); $('#shake').addEventListener('pointerdown', e => { e.preventDefault(); shakeIt(); });
function push() { let x = 0, y = 0; for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; } if (x || y) { const l = Math.hypot(x, y); return [x / l, y / l]; } if (!grip) return [0, 0]; const [dx, dy] = grip.mouse ? Draw.toWorld(grip.nx, grip.ny) : [grip.nx - grip.x, grip.ny - grip.y], l = Math.hypot(dx, dy); if (l < 7) return [0, 0]; const v = Math.min(1, l / 46); return [dx / l * v, dy / l * v]; }

// ---------- help, each line only until it was understood once ----------
function coach() {
  const k = save.knows, near = g.water.some(q => q.full && Math.hypot(q.x - g.x, q.y - g.y) < 2), shakeWord = TOUCH ? 'Tap the blanket' : 'Press Space'; let t = '';
  if (g.t < 5 && save.tries.length < 3) t = 'Everything you own hits by itself. Just walk.'; else if (!k.shake && g.sitting >= 2 && !g.shakeIn) t = `They sit on you and drink. ${shakeWord} to shake them off.`; else if (g.tipped === 0 && g.t > 9 && g.t < 40 && !k.water) t = near ? 'Stay close to tip it over' : 'Drop signs at the edge point to standing water. Tip it over.';
  else if (!k.trunk && g.trunks.some(q => !q.open && Math.hypot(q.x - g.x, q.y - g.y) < 5)) t = 'Stand next to the trunk for three seconds. It will not be quiet.'; else if (!k.slide && k.shake && !g.shakeIn && Rules.isWet(g, g.x, g.y)) t = `Wet floor. ${shakeWord} here and you slide.`;
  if (!t && g.box && !k.box && g.t > 12 && !g.box.off && !g.box.wait) t = Math.hypot(g.box.x - g.x, g.box.y - g.y) < 3 ? 'Stand at the box for a second: lights out' : 'Green sign: the power box. Dark makes you stronger.';
  if (g.box && g.box.off) k.box = 1; if (g.tipped > 1) k.water = 1; if (g.opened) k.trunk = 1; hint(t);
}

// ---------- main loop ----------
let prev = 0, owed = 0, beat = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (!g) return;
  if (mode === 'play') {
    if (Math.abs(dt - Rules.DT) < .0035) owed = Math.max(owed, 0) * .5 + Rules.DT; else owed += dt; let n = 0; const [mx, my] = push();
    while (owed >= Rules.DT * .98 && n < 4 && mode === 'play') { owed -= Rules.DT; n++; const s = wants && now - wants < 350; Rules.step(g, mx, my, s); if (s && g.shakeIn > Rules.SHAKE - .1) wants = 0; events(); } if (n === 4) owed = 0;
    Sound.zaps(Draw.takeZaps()); hud(); if (g.choices && mode === 'play') cards(); if (mode === 'play') coach();
  } else if (mode === 'over') {
    for (const b of g.bugs) { const sun = g.over === 'sunrise', d = sun ? Math.atan2(b.y - g.y, b.x - g.x) : Math.atan2(g.y - b.y, g.x - b.x) + Math.sin(Draw.time * 3 + b.ph) * .9, v = sun ? 4.5 : 1.6; b.mode = 'fly'; b.stun = 0; b.dir = d; b.x += Math.cos(d) * v * dt; b.y += Math.sin(d) * v * dt; } showClock(g.t, true);
  }
  Draw.frame(mode === 'pause' || mode === 'cards' ? 0 : dt, mode); if (mode === 'play' && grip && !grip.mouse) Draw.joystick(grip); if ((beat += dt) > .1) { beat = 0; Sound.tick(g, mode === 'play', Draw.dawn); }
  if (mode === 'play' && dt < .09) { slow += dt; if (++frames === 90) { if (slow / 90 > .0215) Draw.slower(); slow = 0; frames = 0; } }   // keeps it smooth on weak machines: fewer pixels
}
addEventListener('resize', () => { if (mode !== 'wait') Draw.size(); });
if (TOUCH) $('#walk').textContent = 'Drag anywhere to walk. Everything you own hits by itself.';
$('#how').textContent = TOUCH ? 'Tap the blanket button to shake off the ones that sit on you. On a wet floor it makes you slide.' : 'Space shakes the blanket: it throws off the ones that sit on you. On a wet floor it makes you slide.';
Promise.all([Draw.load(cv, k => { $('#wait').textContent = `Night is falling… ${Math.round(k * 100)}%`; }), document.fonts.load('700 20px Schibsted')]).then(() => { Draw.prepare(); Draw.size(); speaker(); people(); home(); $('#wait').hidden = true; requestAnimationFrame(t => { prev = t; frame(t); }); }).catch(e => { $('#wait').textContent = 'Could not load the pictures: ' + (e.message || e); });
window.M = { get g() { return g; }, get mode() { return mode; }, get save() { return save; }, take, push, begin, home, shakeIt };   // for the tests
