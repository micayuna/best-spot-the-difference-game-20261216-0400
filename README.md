# 🐉 Lentera Naga — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/micayuna/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/micayuna/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

An emerald-and-gold dragon curls over a floating lantern city at dusk —
pagodas with lit windows, hundreds of paper lanterns, waterfall islands,
boats, fireworks and a huge moon. Somewhere in the scene, **7 big things
changed**. Find them all.

## The 12 giant creatures

| # | Scene | # | Scene |
|---|-------|---|-------|
| 1 | 🐉 Dragon of the Lantern City | 7 | 🦊 Fox of the Snow Aurora |
| 2 | 🎏 Koi of the Cloud Sea | 8 | 🦚 Peacock of the Rose Garden |
| 3 | 🐢 Turtle Island | 9 | 🐙 Octopus of the Coral Reef |
| 4 | 🔥 Phoenix of the Ember Peak | 10 | 🦌 Stag of the Aurora Pines |
| 5 | 🐋 Whale of the Sky Falls | 11 | 🐼 Panda of the Bamboo Falls |
| 6 | 🦉 Owl of the Moonwood | 12 | 🐯 Tiger of the Lantern Jungle |

Every scene is painted entirely in code on `<canvas>` — gradients, dragon
scale patterns, horns, whiskers and claws, tiled pagoda roofs, layered
clouds, aurora ribbons, coral, bamboo and water reflections. No image
assets, no flat colour blobs.

## How to play

- 👆 Click a difference on **either** panel (ORIGINAL or CHANGED).
- 🟢 Found differences get a green ring + ✓ badge; the giant red
  **LEFT** counter ticks down from 7.
- Differences are **large and fair**: an object missing or appearing, a
  bold colour swap, changed sign text, a size change, or dots ↔ stripes —
  never a tiny fleck.
- ⚡ Fast consecutive finds build a **combo ×1 → ×4**. Wrong clicks cost
  **−40 pts** (and **−5s** in Timed) and break the combo.

## Features (all working)

- ⏱ **Timed 120s** with time bonus, and 🌙 **Relax** mode
- 💡 **3 hints** per level — pulsing ring on a hidden difference (−30 pts)
- 🔍 **2.2× zoom lens** that follows your cursor over either panel
- 📅 **Daily challenge** — seeded by date, same scene for everyone all day
- 🗺 **Level map** — 12 live canvas thumbnails, ★ ratings, best scores, locks
- 🏆 Win screen with stars, score, time, mistakes and best
- ⏸ Pause, 🔊 WebAudio sound (synthesised, no audio files)
- 💾 Progress, unlocks and best scores in `localStorage`
- ⌨️ Keys: `H` hint · `Z` zoom · `M` map · `Esc` close/resume

## Run it

```bash
bun serve.ts          # → http://localhost:8123/
```

Or open `game/index.html` through any static server (ES modules need http).

Deterministic demo states (used for the dossier screenshots):

- `?demo=cover` — dragon scene, 3 found, LEFT 4, combo ×3, 1:47 left
- `?demo=map` — the 12-scene level map
- `?demo=zoom` — zoom lens parked over the dragon's head
- `?demo=win` — win screen, ★★★

## Structure

```
main.ts            make.fun kit entrypoint (copies game/ + screenshots/, writes dossier.json)
serve.ts           tiny static server for local play
game/index.html    HUD strip + two giant panels + overlays
game/style.css     indigo / gold / emerald theme, HUD protects the play area
game/src/scenes.js data: 12 levels, palettes, 7 defined differences each
game/src/render.js all canvas painting (seeded, layered, shaded)
game/src/game.js   rules & state (combo, timer, hints, stars, saves)
game/src/hud.js    DOM counters, toasts, level map, win sheet
game/src/audio.js  WebAudio synth sound effects
game/src/main.js   input, animation loop, zoom lens, demo modes
```

Logic and rendering are fully separated: `render.js` is a pure function of
(level, side, state) with seeded props, so the two panels are identical
except for the 7 defined differences.

## License

MIT — see [LICENSE](LICENSE).
