# turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rajupramana370/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rajupramana370/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run — you are the turkey, and tonight you are the main course. Sprint across a farm at sunset while the farmer chases you from behind: jump the hay bales, the fences and the glowing oven, duck under the swinging carving knife, grab corn for points and the rare golden feather, and reach the forest gate at 1,000 m before your three hearts — and your head start on the farmer — run out. Every stumble lets the farmer close in; three stumbles and you are dinner. A complete, original game that plays offline in a desktop browser from its own static files, with a title screen, a live HUD of score, distance, speed and lives, and caught / escaped end screens with restart.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is static files under `game/`, and all sound is synthesised live with WebAudio.

## Controls

- **Space / ↑ / W / tap** — jump (press again mid-air for a double jump)
- **↓ / S / hold bottom of screen** — duck under the carving knife
- **M** — mute the sound

## How to win

Time your jumps: hay bales and fences clear with one jump, the oven needs a good double jump, and the knife can only be ducked. Corn trails mark the safe jumping line — follow them. The farmer drifts back while you run clean, so a clean stretch buys you room; a stumble costs a heart and 62 px of your lead. Reach the forest gate at 1,000 m to escape.

---

<sub>Entered on [make.fun](https://make.fun/?ref=raju-pramana&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
