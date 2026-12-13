# dawnlight-angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/z1ef/dawnlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/z1ef/dawnlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Dawnlight Angler is an original fishing game for the desktop browser: a dawn-to-lantern-light day on a quiet lake, three fishing spots, seven species that keep their own hours, a bite you have to read, and a tension fight you win by riding the green band instead of mashing. Every catch is weighed, priced, logged and counted toward the day's quests; coins buy rods, bait and line in the tackle shop.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8094 in a desktop browser. No network requests, no build step — `game/` is plain static files. To produce the entry output: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## How to play

- **Mouse / ← →** aim the cast · **hold & release SPACE or click** to charge and cast (release in the green)
- Watch the shadow under the bobber: nibbles first, then the big dip and the **!** — **press** to strike
- **Hold** to reel, **release** to ease off: keep the tension needle in the green band. Red strains the line until it snaps; slack lets the fish shake free
- **1 / 2 / 3** fishing spots (Reed Shallows, The Deep Drop, Old Pier End) · **L** catch log & species collection · **B** tackle shop · **H** help · **M** mute · **Enter** confirm
- Species keep hours — perch at dawn, carp at midday, catfish and the legendary Old Mossback after dark — and spots change what bites. Finish the day's three quests, gear up from a twig rod to the Moonlit Rod, and fill the collection before the lanterns come on at 21:30.

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored library
- `game/index.html` + `game/style.css` — page, HUD, panels and cards
- `game/src/config.js` — species, spots, day phases, shop stock, quest templates
- `game/src/fish.js` — species draw, weight roll, and the per-species fish painter
- `game/src/render.js` — sky, hills, lake, dock, angler, rod, line, splashes
- `game/src/world.js` — day clock, coins, gear, catch log, collection, quests
- `game/src/main.js` — the cast → bite → reel loop and input
- `game/src/ui.js` — status bar, meters, log, shop, catch and day-end cards
- `game/src/sound.js` — synthesized WebAudio effects, no audio files
- `game/src/shots.js` — staged scenes for the dossier screenshots (`?shot=cover|catch|shop|dusk`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
