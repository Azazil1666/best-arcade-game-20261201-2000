# COMET RUSH for make.fun

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Azazil1666/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Azazil1666/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

COMET RUSH is a complete, original arcade game built for the make.fun bounty "best-arcade-game-20261201-2000". A 10-wave storm run: graze hazards to raise the RISK multiplier, bank comets for multiplied points, and beat the 90-second storm timer.

## Playing

- Graze a hazard to raise the RISK multiplier, from x1 up to x8 — the closer the pass, the bigger the chain.
- Collect a comet to bank multiplied points; a hit resets the multiplier to x1 and costs a ship — you have 3.
- Bank 12 comets before the 90-second storm timer runs out. 12 banked is victory; the timer hitting zero with fewer is the end of the run.
- Named events keep every wave different: COMET RUSH showers, NEAR MISS chains, OVERDRIVE at x8, and ASTEROID SURGE waves.
- Every death shows a clear reason, and pressing R restarts instantly.

## Running

```bash
# Play it in the browser
node serve.ts
# then open http://localhost:8080

# Build the hand-in
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Vanilla canvas 2D, code-drawn art only, no assets, no network at runtime, no build step.

## License

MIT
