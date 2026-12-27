# Mosquito Night

Too hot inside, so you slept on the roof. They found you. Stay alive until sunrise.

**Play it in your browser: https://om-khode.github.io/mosquito-night/**

![Grandma on a dark roof inside a ring of oil lamps, smacking a bunch of mosquitoes with a giant slipper](preview.jpg)

You only walk. Everything you own hits by itself, and every level lets you pick something new: an electric racket, a mosquito coil, a pet gecko, a pressure cooker. A full weapon and its partner grow into something much bigger.

- **They drink.** Mosquitoes sit on you and take blood. Shake the blanket to throw them off.
- **They breed.** Standing water makes more of them. Tip it over early to be safe, or late for more loot.
- **The night has its own plans.** Power cuts, rain, wind, fireworks, a fogging truck and a hungry cat.
- **Seven nights**, about five minutes each. Every sunrise opens the next one and adds a rule.
- **Five people** who play differently. The electrician likes the dark, Grandma hits hardest when she stands still.

Works on a computer (WASD, arrow keys or mouse, Space to shake) and on a phone (drag, tap the blanket). Everything is kept in your browser: no account, no server, no tracking.

## Run it yourself

There is nothing to install. Open `index.html`. For the tests:

```
npm test
node test/compare.js 20 week
```

The second line lets a computer player play every night twenty times and counts how often it sees the sun rise. That is how the nights were made hard, but fair.

The rules (`rules.js`, `gear.js`, `people.js`, `nights.js`) know nothing about the page, so whole nights run in Node. `draw.js`, `sound.js` and `app.js` are the page. All sound is made in the browser, nothing is recorded. After changing a script or the style, run `python tools/stamp.py`, so that browsers fetch the new files.

The pictures are made in Blender, with free models and surfaces from [Poly Haven](https://polyhaven.com). The font is Schibsted Grotesk. Licences are in [licenses.txt](licenses.txt).

Made with [Claude Code](https://claude.com/claude-code).
