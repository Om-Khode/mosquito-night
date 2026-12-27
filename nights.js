// The week: seven nights that each add one rule, the goals that open people and weapons, and what is remembered between visits. Rules only, no page and no storage.
const Nights = ((Gear, People) => {
  const { GEAR, BIG, WEAPONS } = Gear, { PEOPLE } = People, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // late: how much tougher they get towards the morning. bite: how much blood each bite costs. Measured with test/compare.js week, so that each night is a bit harder than the one before
  const NIGHTS = [
    { name: "The first night", text: "Nothing special yet. That is bad enough.", rules: {} },
    { name: "It rained all day", text: "Wet floor all night: every shake is a long slide. Tipped water fills up twice as fast.", rules: { wet: true, refill: 31, late: 4, bite: 1.2 } },
    { name: "Two by two", text: "The big ones hunt in pairs. Twice the danger, twice the loot.", rules: { pairs: true, late: 4.2, bite: 1.2 } },
    { name: "Bad wiring", text: "Three power cuts instead of one.", rules: { cuts: 3, late: 4.8, bite: 1.25 } },
    { name: "They tell the others", text: "One that drinks from you and gets away comes back as a tiger.", rules: { turn: true, late: 4.9, bite: 1.2 } },
    { name: "Two mothers", text: "One comes early. Her sister comes later.", rules: { mothers: 2, late: 4.3, bite: 1.1 } },
    { name: "The longest night", text: "The sun comes up one hour later.", rules: { longer: 46, late: 4.6, bite: 1.1 } },
  ];
  const nr = n => clamp(Math.round(n) || 1, 1, NIGHTS.length), rulesFor = n => Object.assign({}, ...NIGHTS.slice(0, nr(n)).map(q => q.rules));

  // now: how far this night got you. of: how far you have to get, all in one night
  const GOALS = {
    guard: { who: true, of: 10, text: "Tip over 10 waters in one night", now: g => g.tipped },
    electrician: { who: true, of: 500, text: "Kill 500 of them in the dark in one night", now: g => g.darkKills },
    sweet: { who: true, of: 1, text: "Live to see the sun rise", now: g => g.over === "sunrise" ? 1 : 0 },
    cooker: { of: 2, text: "Open 2 old trunks in one night", now: g => g.opened },
    net: { of: 5, text: "Shake off 5 of them at once", now: g => g.shookMost },
    plate: { of: 1, text: "Tip over a water that is full of eggs: a jackpot", now: g => g.jackpots },
    bat: { of: 185, text: "Stay alive until 3 in the morning", now: g => g.t, clock: true },
    vacuum: { of: 1, text: "Make a big form out of a full weapon and its partner", now: g => BIG.some(k => g.gear[k]) ? 1 : 0 },
  };
  for (const k of Object.keys(GOALS)) GOALS[k].key = k;
  const CLOSED = Object.keys(GOALS).filter(k => !GOALS[k].who), FREE = Object.keys(PEOPLE).filter(k => !GOALS[k]);

  const fresh = () => ({ tries: [], who: "sleeper", night: 1, mute: false, knows: {}, done: [], best: {}, won: NIGHTS.map(() => []) });
  const peopleOpen = s => Object.keys(PEOPLE).filter(k => FREE.includes(k) || s.done.includes(k)), shut = s => CLOSED.filter(k => !s.done.includes(k));
  const nightsOpen = s => { let n = 0; s.won.forEach((l, i) => { if (l.length) n = i + 1; }); return Math.min(NIGHTS.length, n + 1); };
  function check(s, g) {   // call it while playing: gives back the goals that were reached just now
    const out = []; for (const q of Object.values(GOALS)) { if (s.done.includes(q.key)) continue; const v = Math.min(q.of, Math.floor(q.now(g))); if (v > (s.best[q.key] || 0)) s.best[q.key] = v; if (v >= q.of) { s.done.push(q.key); out.push(q); } } return out;
  }
  function won(s, g) {   // after a sunrise. True when it opened a new night
    if (g.over !== "sunrise") return false; const before = nightsOpen(s), l = s.won[g.night - 1]; if (!l.includes(g.who)) l.push(g.who); return nightsOpen(s) > before;
  }

  // ---------- reading a save that may be old, half gone or nonsense ----------
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (v, top = 1e9) => Number.isFinite(v) && v >= 0 ? Math.min(v, top) : 0, text = v => typeof v === "string" ? v.replace(/[<>&"'`]/g, "").slice(0, 400) : "", who = v => typeof v === "string" && Object.hasOwn(PEOPLE, v);
  const KNOWS = ["water", "shake", "trunk", "slide", "box"];
  function mend(raw) {
    const r = obj(raw), s = fresh(); s.mute = r.mute === true; for (const k of KNOWS) if (obj(r.knows)[k]) s.knows[k] = 1;
    if (Array.isArray(r.tries)) s.tries = r.tries.filter(t => Number.isFinite(obj(t).t) && who(t.who)).slice(-50).map(t => ({ night: nr(t.night), won: t.won === true, who: t.who, t: num(t.t), at: text(t.at), level: num(t.level), kills: num(t.kills), tipped: num(t.tipped), opened: num(t.opened), seen: Array.isArray(t.seen) ? t.seen.map(text).slice(0, 9) : [], gear: text(t.gear) }));
    if (Array.isArray(r.won)) r.won.slice(0, NIGHTS.length).forEach((l, i) => { if (Array.isArray(l)) s.won[i] = [...new Set(l.filter(who))]; });
    if (Array.isArray(r.done)) s.done = [...new Set(r.done.filter(k => typeof k === "string" && Object.hasOwn(GOALS, k)))]; else if (s.tries.length) credit(s);
    for (const k of Object.keys(GOALS)) { const v = num(obj(r.best)[k], GOALS[k].of); if (v && !(k in s.best)) s.best[k] = v; }
    if (who(r.who) && peopleOpen(s).includes(r.who)) s.who = r.who; s.night = clamp(Number.isInteger(r.night) ? r.night : 1, 1, nightsOpen(s)); return s;
  }
  function credit(s) {   // a save from the play tests, before there were goals: whatever was done or played there counts
    const names = BIG.map(k => GEAR[k].name), has = new Set; for (const t of s.tries) { if (GOALS[t.who]) has.add(t.who); if (t.tipped >= GOALS.guard.of) has.add("guard"); if (t.opened >= GOALS.cooker.of) has.add("cooker"); if (t.t >= GOALS.bat.of) has.add("bat"); if (names.some(n => t.gear.includes(n))) has.add("vacuum"); if (t.won) { has.add("sweet"); if (!s.won[0].includes(t.who)) s.won[0].push(t.who); } }
    s.done = Object.keys(GOALS).filter(k => has.has(k));
  }
  return { NIGHTS, GOALS, rulesFor, nr, fresh, mend, peopleOpen, shut, nightsOpen, check, won };
})(typeof require !== "undefined" ? require("./gear.js") : Gear, typeof require !== "undefined" ? require("./people.js") : People);
if (typeof module !== "undefined") module.exports = Nights;
