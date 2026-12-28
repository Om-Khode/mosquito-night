// The page around the night: start, cards, clock, walking, saving, main loop.
'use strict';
const $ = q => document.querySelector(q), TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, GEAR = Rules.GEAR, TOUCH = matchMedia('(pointer:coarse)').matches;
let g = null, mode = 'wait';
const icon = k => { const G = GEAR[k]; return 'pics/icon-' + (G && G.big ? Object.keys(G.needs)[0] : k === 'splash' || k === 'slide' ? 'water' : k) + '.webp'; };

// ---------- what is remembered between visits ----------
const KEY = 'mosquito-night', { NIGHTS, GOALS } = Nights, PEOPLE = Rules.PEOPLE; let save = Nights.fresh(); try { save = Nights.mend(JSON.parse(localStorage.getItem(KEY))); } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

// ---------- short messages ----------
function say(t, ms = 1600, does = '') { if (!t) return; const n = $('#news'); n.textContent = t; if (does) { const s = document.createElement('small'); s.textContent = does; n.append(s); } n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), ms); }
function hint(t) { const n = $('#tip'); if (t && n.textContent !== t) n.textContent = t; n.classList.toggle('on', !!t); }
function events() { for (const e of g.ev.splice(0)) { Draw.react(e); Sound.react(e); if (e.k === 'news') { say(e.a.text, e.a.does ? 5200 : 2200, e.a.does); if (e.a.last) now.push({ text: e.a.text, does: e.a.does, from: g.t, last: e.a.last }); } else if (e.k === 'splash') e.a.eggs > Rules.JACKPOT ? say('Jackpot', 2800, 'That water was full of eggs: about five times the loot.') : say('Tipped over', 900); else if (e.k === 'die' && e.a.kind === 'queen') say('Got her'); else if (e.k === 'shake') { if (e.a.wet) save.knows.slide = 1; if (e.a.n) save.knows.shake = 1; } else if (e.k === 'lost' || e.k === 'sun') finish(); } }

// ---------- goals: a small sign in the corner when one is reached ----------
const nameOf = q => q.who ? PEOPLE[q.key].name : GEAR[q.key].name, opens = q => q.who ? `${nameOf(q)} can sleep on the roof now.` : `${nameOf(q)} can turn up on your cards now.`;
let reached = [], signs = [];
function face(q, size = 96) { if (!q.who) { const i = new Image; i.src = icon(q.key); i.alt = ''; return i; } const c = document.createElement('canvas'); c.width = c.height = size; Draw.portrait(q.key, c); return c; }
function goals() { const l = Nights.check(save, g); if (!l.length) return; g.shut = Nights.shut(save); reached.push(...l); signs.push(...l); keep(); if (!goals.t) sign(); }
function sign() { const q = signs.shift(), n = $('#goal'); goals.t = 0; n.classList.remove('on'); if (!q) return; const d = document.createElement('div'); d.innerHTML = `<strong>New: ${nameOf(q)}</strong><span>${q.text}: done</span>`; n.replaceChildren(face(q), d); n.classList.add('on'); Sound.goal(); goals.t = setTimeout(sign, 4200); }

// what is going on right now, under the clock, with a line that runs out
let now = [], nowOld = '';
function showNow() { now = now.filter(n => g.t < n.from + n.last); const key = now.map(n => n.text).join(); if (key !== nowOld) { nowOld = key; $('#now').innerHTML = now.map(n => `<div title="${n.does}">${n.text}<i></i></div>`).join(''); } now.forEach((n, i) => { $('#now').children[i].lastChild.style.width = (1 - (g.t - n.from) / n.last) * 100 + '%'; }); }

// ---------- the clock, a real bedside one ----------
const SEG = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f], led = $('#led').getContext('2d'); let ledOld = '';
const clock = t => { const m = Math.floor(clamp(t, 0, g ? g.last : Rules.NIGHT) / Rules.NIGHT * 390) + 23 * 60, H = Math.floor(m / 60) % 24; return [(H % 12) || 12, m % 60, H >= 12 ? 'PM' : 'AM']; }, spoken = t => { const [H, M, a] = clock(t); return `${H}:${String(M).padStart(2, '0')} ${a}`; };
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
  const l = Rules.BIG.filter(b => k in GEAR[b].needs && !g.gear[b] && Rules.reachable(g, b, k)), full = b => Object.keys(GEAR[b].needs)[0], other = b => Object.keys(GEAR[b].needs).find(n => n !== k), mine = l.filter(b => full(b) === k || g.gear[full(b)]);
  if (mine.length) return mine.slice(0, 2).map(b => `Full ${GEAR[full(b)].name} and ${GEAR[Object.keys(GEAR[b].needs)[1]].name} make ${GEAR[b].name}`).join('<br>'); return l.length ? 'Goes well with ' + l.map(b => GEAR[other(b)].name).join(' and ') : '';
}
let cardsAt = 0;
function cards(again) {   // again: other cards for the same pick
  mode = 'cards'; $('#news').classList.remove('on'); hint(''); cardsAt = performance.now(); Sound.calm(true); if (!again) Sound.level(); $('#cards h2').textContent = { gift: 'It dropped something. Pick one.', trunk: 'In the old trunk. Pick one.', early: 'Before you go out. Pick one.' }[g.why] || 'Pick one';
  $('#row').innerHTML = g.choices.map(k => {
    const G = GEAR[k], l = g.gear[k] || 0, em = G.big || k === 'water' ? '' : leads(k);
    return `<button class="card ${G.big ? 'big' : ''}"><img src="${icon(k)}" alt=""><strong>${G.name}</strong>${G.max < 9 && !G.big ? `<u>${Array.from({ length: G.max }, (_, j) => `<i class="${j < l ? 'f' : j === l ? 'n' : ''}"></i>`).join('')}</u>` : ''}<span>${k === 'water' ? G.text[0] : G.text[l]}</span>${em ? `<em>${em}</em>` : ''}</button>`;
  }).join(''); $('#cards').hidden = false; stopStick();
  $('#roll').innerHTML = `Other cards<small>${g.rolls} left</small>${TOUCH ? '' : '<kbd>R</kbd>'}`; $('#roll').disabled = !Rules.canReroll(g); $('#pass').innerHTML = `Skip, get ${Rules.SIPPED} blood<small>${g.skips} left</small>${TOUCH ? '' : '<kbd>Q</kbd>'}`; $('#pass').disabled = !g.skips;
}
const early = () => mode !== 'cards' || performance.now() - cardsAt < 220;   // so that a click meant for something else does not count
function picked() { events(); if (g.choices) { cards(); return; } $('#cards').hidden = true; mode = 'play'; Sound.calm(false); hud(); }
$('#roll').onclick = () => { if (early() || !Rules.reroll(g)) return; events(); cards(true); }; $('#pass').onclick = () => { if (!early() && Rules.skip(g)) picked(); };
function take(i) { if (early() || !g.choices || !g.choices[i]) return; Rules.choose(g, g.choices[i]); picked(); }
$('#row').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) take([...$('#row').children].indexOf(b)); });

const BY = { splash: 'Tipped water', slide: 'Sliding', truck: 'Fogging truck', cat: 'The cat' };
function finish() {
  mode = 'over'; hint(''); now = []; showNow(); goals(); const won = g.over === 'sunrise', next = Nights.won(save, g), sum = Object.values(g.by).reduce((a, b) => a + b, 0) || 1, by = Object.entries(g.by).sort((a, b) => b[1] - a[1]).filter(([, v]) => v / sum > .005), name = PEOPLE[g.who].name;
  save.tries.push({ night: g.night, won, who: g.who, t: Math.round(g.t), at: spoken(g.t), level: g.level, kills: g.kills, tipped: g.tipped, opened: g.opened, seen: g.plan.filter(p => p.on).map(p => p.k), gear: Object.entries(g.gear).filter(([k]) => k !== 'water').map(([k, l]) => GEAR[k].name + (GEAR[k].big ? '' : ' ' + l)).join(', ') }); save.tries = save.tries.slice(-50); keep();
  setTimeout(() => {
    mode = 'end'; $('#news').classList.remove('on'); noSigns(); const all = won && g.night === NIGHTS.length; $('#end h2').textContent = all ? 'Seven sunrises.' : won ? 'Sunrise.' : `Bitten out at ${spoken(g.t).replace(' ', '\u00a0')}`;
    $('#end p').textContent = all ? `${name} made it through the longest night. The heat breaks today. Go back to bed.` : won ? `${name} made it through night ${g.night}. Sleep: none. They still drank ${Math.round(g.lost)} ml.` : `They drank ${Math.round(g.lost)} ml of you. Sunrise was ${Math.ceil(g.last - g.t)} seconds away.`;
    $('#nums').innerHTML = [[g.kills.toLocaleString('en'), 'mosquitoes killed'], [g.level, 'level'], [g.tipped, g.tipped === 1 ? 'water tipped over' : 'waters tipped over'], [g.opened, g.opened === 1 ? 'trunk opened' : 'trunks opened']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
    news(next); $('#by').innerHTML = by.map(([k, v]) => `<div>${BY[k] && k !== 'splash' && k !== 'slide' ? '<span></span>' : `<img src="${icon(k)}" alt="">`}<span>${BY[k] || GEAR[k].name}</span><i style="width:${v / by[0][1] * 100}%"></i><s>${Math.round(v / sum * 100)}%</s></div>`).join(''); $('#copy').textContent = 'Copy my results'; $('#end').className = won ? 'veil won' : 'veil'; $('#end').hidden = false; $('#end').scrollTop = 0; $('#hud').hidden = true;
    const on = won && g.night < NIGHTS.length; $('#next').hidden = !on; $('#next').textContent = `Night ${g.night + 1}`; $('#again').className = on ? 'quiet' : 'go';
  }, won ? 4600 : 1900);
}
function news(next) {   // what this night opened, or how close it came to the nearest goal
  const n = $('#fresh'); n.replaceChildren(); const many = +!!next + reached.length > 2, line = (pic, title, text) => { const d = document.createElement('div'), s = document.createElement('div'); s.innerHTML = `<strong>${title}</strong><span>${text}</span>`; d.append(pic, s); n.append(d); };
  if (next) { const b = document.createElement('b'); b.textContent = g.night + 1; many ? line(b, `Night ${g.night + 1}`, NIGHTS[g.night].name) : line(b, `Night ${g.night + 1}: ${NIGHTS[g.night].name}`, NIGHTS[g.night].text); } n.className = !many ? '' : +!!next + reached.length > 6 ? 'many lots' : 'many'; for (const q of reached) line(face(q), nameOf(q), !many ? opens(q) : q.who ? 'New person' : 'New weapon'); if (n.children.length) return;
  const near = Object.values(GOALS).filter(q => !save.done.includes(q.key)).map(q => [Math.min(q.of, q.now(g)) / q.of, q]).filter(([v]) => v >= .3).sort((a, b) => b[0] - a[0])[0]; if (near) { const q = near[1]; line(face(q), q.text, `This night: ${far(q, q.now(g))}. It opens: ${nameOf(q)}.`); n.lastChild.className = 'near'; }
}
const far = (q, v) => q.clock ? `you got to ${spoken(v)}` : `${Math.floor(v)} of ${q.of}`;
$('#copy').onclick = async () => { const r = save.tries[save.tries.length - 1], t = `Mosquito Night, night ${r.night}, ${PEOPLE[r.who].name}\n${r.won ? 'Survived until sunrise' : `Bitten out at ${r.at} (${r.t} s)`}, level ${r.level}, ${r.kills.toLocaleString('en')} killed, ${r.tipped} water${r.tipped === 1 ? '' : 's'}, ${r.opened} trunk${r.opened === 1 ? '' : 's'}\n${r.gear}\nhttps://om-khode.github.io/mosquito-night/`; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } $('#copy').textContent = 'Copied'; };

// ---------- start page: which night, and who ----------
const LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>';
let lookN = 1, lookW = 'sleeper';   // what you are looking at; it may still be closed
const bar = (q, v) => `<i class="bar"><b style="width:${clamp(v / q.of, 0, 1) * 100}%"></b></i>`;
function choice() {
  const open = Nights.nightsOpen(save), people = Nights.peopleOpen(save), q = NIGHTS[lookN - 1], shutN = lookN > open, p = PEOPLE[lookW], shutW = !people.includes(lookW), goal = GOALS[lookW];
  [...$('#nights').children].forEach((b, i) => b.setAttribute('aria-checked', i + 1 === lookN)); for (const b of $('#who').children) b.setAttribute('aria-checked', b.dataset.k === lookW);
  $('#rule').innerHTML = shutN ? `<strong>Night ${lookN}</strong><p>Closed. Survive night ${lookN - 1} first.</p>` : `<strong>${q.name}</strong><p>${q.text}${lookN > 2 ? ' All rules of the nights before stay.' : ''}${save.won[lookN - 1].length ? ` <em>Survived as ${save.won[lookN - 1].map(k => PEOPLE[k].name).join(', ')}.</em>` : ''}</p>`;
  $('#about').innerHTML = shutW ? `<strong>${p.name}</strong><span>Closed</span><p>${goal.text}. ${goal.of > 1 ? `Best so far: ${save.best[lookW] || 0} of ${goal.of}.` : ''}</p>${goal.of > 1 ? bar(goal, save.best[lookW] || 0) : ''}` : `<strong>${p.name}</strong><span>Starts with: ${GEAR[p.first].name}</span><p>${p.text}</p>`;
  $('#go').disabled = shutN || shutW; $('#go').textContent = shutN || shutW ? 'Still closed' : 'Get out of bed'; $('#list').textContent = `Goals ${save.done.length} of ${Object.keys(GOALS).length}`;
}
function menu() {
  lookN = save.night; lookW = save.who; const open = Nights.nightsOpen(save), people = Nights.peopleOpen(save); $('#story').hidden = save.tries.length > 0;
  $('#nights').innerHTML = NIGHTS.map((q, i) => `<button role="radio" class="${i >= open ? 'shut' : save.won[i].length ? 'won' : ''}" aria-label="Night ${i + 1}${i >= open ? ', closed' : ': ' + q.name}">${i + 1}${i >= open ? LOCK : save.won[i].length ? SUN : ''}</button>`).join('');
  $('#who').innerHTML = Object.entries(PEOPLE).map(([k, p]) => `<button role="radio" class="${people.includes(k) ? '' : 'shut'}" aria-label="${p.name}${people.includes(k) ? '' : ', closed'}" data-k="${k}"><canvas width="208" height="208"></canvas>${people.includes(k) ? '' : LOCK}</button>`).join(''); for (const b of $('#who').children) Draw.portrait(b.dataset.k, b.firstChild); choice();
}
$('#nights').onclick = e => { const b = e.target.closest('button'); if (!b) return; lookN = [...$('#nights').children].indexOf(b) + 1; if (lookN <= Nights.nightsOpen(save)) { save.night = lookN; keep(); title(); } choice(); };
$('#who').onclick = e => { const b = e.target.closest('button'); if (!b) return; lookW = b.dataset.k; if (Nights.peopleOpen(save).includes(lookW)) { save.who = lookW; keep(); title(); } choice(); };
function title() {   // the picture behind the start page
  g = Rules.start({ seed: 7, who: save.who, night: save.night }); g.x = 15.9; g.y = 10.6; g.face = 2.2; const wide = innerWidth > 760; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.6 + i * .19, b = Rules.bug(g, i % 5 === 4 ? 'tiger' : i % 3 === 2 ? 'quick' : 'gnat', g.x + Math.cos(a) * r * 1.2, g.y + Math.sin(a) * r); b.dir = a + Math.PI + .5; } Draw.reset(g, wide ? 11.3 : 15.6, wide ? 10.2 : 13.5); mode = 'title';
}
function page(head, fill) { $('#page h2').textContent = head; $('#body').replaceChildren(); $('#body').className = fill === goalList ? 'goals' : 'help'; fill($('#body')); $('#start').hidden = true; $('#page').hidden = false; $('#page').scrollTop = 0; }
function goalList(n) { for (const q of Object.values(GOALS)) { const done = save.done.includes(q.key), v = done ? q.of : save.best[q.key] || 0, d = document.createElement('div'), s = document.createElement('div'); d.className = done ? 'done' : ''; s.innerHTML = `<strong>${nameOf(q)}</strong><span>${q.text}</span>${done || q.of === 1 ? '' : `${bar(q, v)}<small>${v ? `Best so far: ${far(q, v)}` : 'Nothing yet'}</small>`}`; d.append(face(q, 128), s); if (done) { const c = document.createElement('u'); c.textContent = 'Open'; d.append(c); } n.append(d); } }
function helpList(n) { n.innerHTML = `<ul>${[TOUCH ? 'Drag anywhere to walk. Everything you own hits by itself.' : 'Walk with WASD, arrow keys, or drag. Everything you own hits by itself.', TOUCH ? 'Tap the blanket button to shake off the ones that sit on you. On a wet floor it makes you slide.' : 'Space shakes the blanket: it throws off the ones that sit on you. On a wet floor it makes you slide.', 'Standing water breeds more of them. Tip it over early to stay safe, or late for much more loot.', 'Red drops from full ones give your blood back.', 'Stand next to an old trunk for three seconds and you get a free pick. It will not be quiet.', 'A full weapon and its partner make a big form. The cards tell you which go together.', 'You can carry four weapons and three other things. The table fan counts as a weapon.', 'No good card? Three times a night you can ask for others, and twice you can skip and get some blood back.', 'Each sunrise opens the next night. There are seven.'].map(t => `<li>${t}</li>`).join('')}</ul>`; }
$('#list').onclick = () => page('Goals', goalList); $('#help').onclick = () => page('How to play', helpList); $('#back').onclick = home;
function noSigns() { signs = []; clearTimeout(goals.t); goals.t = 0; $('#goal').classList.remove('on'); }
function home() { keep(); noSigns(); $('#end').hidden = $('#hud').hidden = $('#cards').hidden = $('#page').hidden = $('#leave').hidden = true; $('#news').classList.remove('on'); hint(''); now = []; title(); showNow(); menu(); $('#start').hidden = false; }
function begin() {
  Sound.start(); Sound.hush(false); g = Rules.start({ seed: Math.random() * 4294967296 >>> 0, who: save.who, night: save.night, shut: Nights.shut(save) }); Draw.reset(g); hudOld = ledOld = ''; now = []; reached = []; owed = 0; pace.rest(); $('#start').hidden = $('#end').hidden = $('#cards').hidden = true; $('#hud').hidden = false; mode = 'play'; hint(''); $('#news').classList.remove('on'); if (g.night > 1) say(`Night ${g.night}: ${NIGHTS[g.night - 1].name}`, 5200, NIGHTS[g.night - 1].text); hud();
}
$('#go').onclick = begin; $('#again').onclick = begin; $('#other').onclick = $('#leave').onclick = home; $('#next').onclick = () => { save.night = Math.min(Nights.nightsOpen(save), g.night + 1); keep(); begin(); };
function pause(on) { if (on && mode === 'play') { mode = 'pause'; say('Paused', 1e9); hint(TOUCH ? 'Tap to go on' : 'Press P or click to go on'); $('#leave').hidden = false; } else if (!on && mode === 'pause') { mode = 'play'; $('#news').classList.remove('on'); hint(''); $('#leave').hidden = true; } Sound.hush(mode === 'pause'); }
$('#stop').onclick = e => { pause(mode !== 'pause'); e.currentTarget.blur(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
function speaker() { $('#snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${save.mute ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>'}</svg>`; Sound.mute = save.mute; } $('#snd').onclick = () => { save.mute = !save.mute; keep(); speaker(); $('#snd').blur(); };

// ---------- walking and shaking ----------
const keys = new Set, MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }; let grip = null, wants = 0; const stopStick = () => { grip = null; }, shakeIt = () => { if (mode === 'play') wants = performance.now(); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space' && (mode === 'play' || mode === 'over')) { e.preventDefault(); if (!e.repeat) shakeIt(); } else if (/^(Digit|Numpad)[123]$/.test(e.code)) take(+e.code.slice(-1) - 1); else if (mode === 'cards' && (e.code === 'KeyR' || e.code === 'KeyQ')) { if (!e.repeat) $(e.code === 'KeyR' ? '#roll' : '#pass').click(); } else if (e.code === 'Escape' && !$('#page').hidden) home(); else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) pause(mode !== 'pause'); else if (e.code === 'KeyM' && !e.repeat) $('#snd').click(); else if (e.code === 'Enter' && !e.repeat && !(document.activeElement instanceof HTMLButtonElement && document.activeElement.offsetParent)) { const b = [...document.querySelectorAll('#page:not([hidden]) .go, #start:not([hidden]) .go, #end:not([hidden]) .go')].find(q => !q.hidden && !q.disabled); if (b) b.click(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stopStick(); pause(true); });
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
const SPEED = /[?&]speed\b/.test(location.search); let prev = 0, owed = 0, beat = 0, work = 0, shown = 0; const pace = Pace(); const frozen = () => mode === 'pause' || mode === 'cards';   // then the last picture simply stays: nothing trembles, and the graphics card rests
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000), from = performance.now(); prev = now; if (!g) return;
  if (mode === 'play') {
    owed = Math.min(owed + dt, Rules.DT * 4); const [mx, my] = push();
    while (owed >= Rules.DT && mode === 'play' && !g.choices) { owed -= Rules.DT; Draw.mark(); const s = wants && now - wants < 350; Rules.step(g, mx, my, s); if (s && g.shakeIn > Rules.SHAKE - .1) wants = 0; events(); }
    Sound.zaps(Draw.takeZaps()); hud(); if (g.choices && mode === 'play') cards(); if (mode === 'play') { coach(); if (g.tick % 6 === 0) goals(); }
  } else if (mode === 'over') {
    for (const b of g.bugs) { const sun = g.over === 'sunrise', d = sun ? Math.atan2(b.y - g.y, b.x - g.x) : Math.atan2(g.y - b.y, g.x - b.x) + Math.sin(Draw.time * 3 + b.ph) * .9, v = sun ? 4.5 : 1.6; b.mode = 'fly'; b.stun = 0; b.dir = d; b.x += Math.cos(d) * v * dt; b.y += Math.sin(d) * v * dt; } showClock(g.t, true);
  }
  if (!frozen()) Draw.frame(dt, mode, mode === 'play' ? owed / Rules.DT : 1); if (mode === 'play' && grip && !grip.mouse) Draw.joystick(grip); if ((beat += dt) > .1) { beat = 0; Sound.tick(g, mode === 'play', Draw.dawn); }
  if (mode === 'play' && dt < .09) { const q = pace.feed(dt); if (q) Draw.quality(q); }
  if (SPEED) { work += (performance.now() - from - work) * .03; if (now - shown > 1000) { shown = now; $('#speed').textContent = `${Math.round(1 / (pace.each || dt))} pictures a second, ${Draw.sharp}, ${work.toFixed(1)} ms work, ${g.bugs.length} mosquitoes`; } }   // open the page with ?speed to see how your phone is doing
}
function resize() { if (mode === 'wait') return; Draw.size(); if (frozen()) Draw.frame(0, mode, clamp(owed / Rules.DT, 0, 1)); } addEventListener('resize', resize);
cv.addEventListener('contextrestored', () => { if (mode === 'wait') return; Draw.prepare(); ledOld = ''; resize(); if (!$('#start').hidden) menu(); });   // after sleep or a driver restart all prepared pictures are empty
let lost = false; Promise.all([Draw.load(cv, k => { if (!lost) $('#wait').textContent = `Night is falling… ${Math.round(k * 100)}%`; }), document.fonts.load('700 20px Schibsted').catch(() => 0)]).then(() => { Draw.prepare(); Draw.size(); speaker(); home(); $('#wait').hidden = true; requestAnimationFrame(t => { prev = t; frame(t); }); }).catch(e => { lost = true; console.error(e); $('#wait').innerHTML = '<div><p>Some pictures did not arrive. Check your connection.</p><button class="go">Try again</button></div>'; $('#wait button').onclick = () => location.reload(); });
window.M = { get g() { return g; }, get mode() { return mode; }, get save() { return save; }, take, push, begin, home, shakeIt };   // for the tests
