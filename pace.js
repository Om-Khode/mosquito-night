// Sharp or smooth? Watches how long pictures take and says how many dots the game should draw. Fewer dots help only where dots are the trouble: so after each step it looks whether it helped, and takes the step back if not. When all is calm for a while it tries more dots again, and waits twice as long each time that goes wrong.
const Pace = (() => {
  'use strict';
  const MANY = 90, SLOW = .0215, STEP = .8, LEAST = .5, HELPS = .9, CALM = 10;
  return () => {
    let quality = 1, sum = 0, n = 0, each = 0, calm = 0, need = CALM, raised = false, leave = 0, wait = 8, tried = null; const to = q => { quality = q; n = -12; calm = 0; return q; };   // the first pictures after a change are always slow
    return {
      get quality() { return quality; }, get each() { return each; },
      rest() { n = -60; tried = null; },   // a night begins: loading and first pictures do not count
      feed(dt) {   // seconds the last picture took. Gives the new quality when it changes, otherwise 0
        if (++n <= 0) { sum = 0; return 0; } sum += dt; if (n < MANY) return 0; each = sum / MANY; sum = 0; n = 0; const before = tried; tried = null;
        if (each <= SLOW) { if (leave) leave--; if (++calm < need || quality === 1) return 0; raised = true; return to(Math.min(1, quality / STEP)); }
        calm = 0; if (before && each > before.each * HELPS) { leave = wait; wait *= 2; return to(before.quality); }
        if (leave) { leave--; return 0; } const less = Math.max(LEAST, quality * STEP); if (less === quality) return 0; if (raised) { raised = false; need *= 2; } tried = { each, quality }; return to(less);
      },
    };
  };
})();
if (typeof module !== 'undefined') module.exports = Pace;
