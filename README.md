# Starfall Sentry

[![best arcade game bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jirolu16/starfall-sentry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jirolu16/starfall-sentry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Starfall Sentry is a wave-based arcade defence shooter. You are the sentry cannon on a platform at the bottom of a starfield, and waves of falling drones are coming down. Shoot them before they cross the red line.

## What's inside

12 waves, 3 bosses (waves 4, 8 and 12), 5 drone types (drifter, weaver, diver, carrier, shielded), 4 power-ups (rapid fire, spread shot, shield, bomb), a combo multiplier that grows with chained kills, escalating speed and density per wave, and synthesized WebAudio sound effects with a toggleable bass loop.

## How to play

- **Mouse** aims the cannon, **click or hold** fires.
- **A / D** or **arrow keys** nudge the cannon along the platform.
- **M** toggles the music.
- Drones that cross the red line or ram the cannon cost a life. You start with 3.
- Catch falling power-ups with the cannon: **R** rapid fire, **S** spread shot, **H** shield, **B** bomb (clears the screen).
- Chained kills raise the combo multiplier up to x8; a drone crossing the line resets it.
- Clear all 12 waves to win. **R** or click restarts after game over.

## How it is put together

Plain ES modules, no libraries and no network requests. `game/src/` splits the game into one clear job per file: `config` (every tunable number), `random` (seeded RNG), `input` (keyboard + mouse), `sound` (synthesized WebAudio), `entities` (drones, boss, shots, power-ups, particles), `waves` (formations and the wave director), `player` (the cannon), `render` (all drawing), `shots` (the screenshot scenes), `main` (the game loop). `main.ts` hands the game in with the vendored `vendor/makefun-game.ts` dossier builder.

Screenshots in `screenshots/` are staged through the game's own systems with `?shot=<scene>&seed=<n>`; see `shots.json` for the four scenes.

Serve it locally with `node serve.ts`, then open http://localhost:8080.

Built by [@j12o](https://make.fun/@j12o) for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Referral code: [77d34c9m](https://make.fun/r/77d34c9m).
