# The Lighthouse Keeper's Last Light

[![Make the best point and click game](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/mamamuda-wikwik/point-and-click-game-01/rank.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/mamamuda-wikwik/point-and-click-game-01/reward.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)

A complete point-and-click adventure in one painted scene. Dusk is falling, the fog is
rolling in, and the great lamp has gone dark — with ships already on their way home.
Help Old Bram, the lighthouse keeper, relight the lamp before the night swallows the sea.

## The puzzle

1. **Take the brass oil can** from the shelf — it goes into your inventory.
2. **Open the drawer** in the chest — inside is the brass winding key.
3. **Use the great lamp**: pour in the oil, wind the wick with the key, then light it.

The lamp tells you what it still needs: dry without oil, jammed without the key.
When the light catches, the beam sweeps the sea, the ship turns safely home, and the
victory screen shows your time.

## The room

Everything is painted in code — no images, no libraries, no network. A lamp room at
dusk: warm amber lamplight, a deep blue sea through the round window, wooden floors and
shelves, dust motes drifting in the light, and Miri the cat asleep on the rug. Click
Old Bram for his story, the window for the fog, the logbook for his last entry — or the
cat, if you want a purr.

## How to play

- **Mouse:** hover a hotspot to see its name, click to use it. Glowing hotspots are
  usable; the lamp, the oil can and the drawer pulse gold.
- **Tab** cycles the hotspots, **Enter** uses the focused one.
- **M** mutes the sound, **R** restarts.
- The inventory strip along the bottom holds the two objects you collect.

All sound is synthesised with Web Audio (clicks, a pickup chime, pouring, winding,
ignition, waves, a victory arpeggio) — there are no audio files.

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any static server).
It runs fully offline.

Deterministic scenes for screenshots: `?shot=start`, `?shot=play` and `?shot=end`
(with `&seed=N` to fix the dust, waves and fog).

## Files

- `game/index.html` + `game/src/*.js` — the game (config, random, world, input, audio,
  render, shots, main)
- `main.ts` — builds the entry dossier (`dossier.json`) from `game/` and `screenshots/`
- `screenshots/` — title, mid-puzzle and victory renders of the game itself
- `shots.json` — what each screenshot shows and how its state is reached

## License

MIT — see [LICENSE](LICENSE).
