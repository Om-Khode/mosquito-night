// Who you play as. Each one changes how you play, not only a number. Rules only, no drawing.
const People = (() => {
  const PEOPLE = {
    sleeper: { name: "The Sleeper", first: "coil", speed: 1, text: "His coils burn longer. Stand still in thick smoke to nap: the blood comes back." },
    grandma: { name: "Grandma", first: "slipper", speed: .72, text: "Slow. Stand still for a second and all her weapons work much faster. Her slippers bounce on to a second bunch." },
  };
  const NAP = 5, SETTLED = 1;   // blood a second while napping; seconds of standing still before Grandma gets going
  function tick(g, dt) {   // runs once a step, before the weapons. g.haste: time between two uses of a weapon is multiplied by it
    g.rest = g.moving || Math.hypot(g.slide[0], g.slide[1]) > 1 ? 0 : g.rest + dt; g.haste = 1; g.napping = false;
    if (g.who === "sleeper" && g.hidden && g.rest > .5) { g.napping = true; g.hp = Math.min(g.hpMax, g.hp + NAP * dt); }
    if (g.who === "grandma" && g.rest > SETTLED) g.haste = .62;
  }
  return { PEOPLE, tick, SETTLED };
})();
if (typeof module !== "undefined") module.exports = People;
