[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-f/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-f/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

# CLOCKWORK DASH

A wind-up beetle arcade game. TICK is a brass beetle in a golden-hour clockwork city. **Hold W to wind the spring (TICK slows), release to DASH — speed is the multiplier.** Stop on a spinning gear and you die.

- **WIND-UP DASH** — wind longer, dash farther, multiplier up to ×8 (×16 on OVERWIND). The spring is fuel: every dash drains it, eating gears refills it.
- **THREE RISK-VS-SCORE DECISIONS** — [W] wind longer vs dash now · [O] spend 1 GEAR to oil a jammed gate open · [X] OVERWIND for a mega-dash ×16, risking a broken spring (−1 life).
- **BOSS: THE CLOCKWORK KING** — TICK → GRIND → SLAM. Dash his dropped gears during SLAM to hurt him (HP 5/7).
- **SECOND THREAT: RUST MITES** — 6 swarming, 7m away, spreading.
- **NINE NAMED WAVES** — FIRST TICK → GEAR RAIN → THE KING → DOUBLE TIME → THE WALL → RUST STORM → BRASS STORM → THE KING RETURNS → HIGH NOON.
- **PICK-1-OF-3** between waves: LONGER SPRING / +1 GEAR / FASTER WIND.
- **Instant restart** — press R, no menu, no loading.

## Play

Serve locally (`node serve.ts`) and open http://localhost:8083/ — arrows steer, hold W to wind, release to dash, O oils a gate, X overwinds, R restarts instantly, P pauses.

## Files

- `game/index.html` — canvas + HUD skin
- `game/src/config.js` — constants (field, player, gears, boss, waves)
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — state + rules (wind, dash, oil, overwind, waves, boss, death)
- `game/src/input.js` — keyboard + mouse, read every frame
- `game/src/render.js` — painting only (golden-hour city + HUD in one brass skin)
- `game/src/audio.js` — synthesised WebAudio (no audio files)
- `game/src/shots.js` — deterministic staging of the 4 screenshots
- `game/src/main.js` — boot + 60fps loop + screens
- `main.ts` — entrypoint: copies game/ + screenshots/ to the output and writes dossier.json
