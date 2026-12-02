// The RISK multiplier: one rule, learned in ten seconds. Every asteroid or shard grazed without a
// hit adds a chain link and lifts the multiplier one step (x1 to x8). A hit resets it to x1; an
// idle chain cools a link at a time. Comets are worth COMET points times whatever it is right now,
// so the whole scoring system pays for flying closer than is comfortable.

import { GRAZE, MAX_MULT, PALETTE } from './config.js';
import { multiplierFor } from './state.js';
import { addRing, floatText, sparkBurst } from './effects.js';

/** Register a near miss on `hazard` at point (x, y): chain +1, multiplier up, a little score. */
export function graze(state, hazard, x, y) {
  hazard.grazed = true;
  state.chain += 1;
  state.mult = multiplierFor(state.chain);
  state.chainTime = 0;
  state.maxMult = Math.max(state.maxMult, state.mult);
  state.score += GRAZE.points * state.mult;

  sparkBurst(state, x, y, PALETTE.cyanSoft, 8, 250, 2.4);
  sparkBurst(state, x, y, PALETTE.gold, 5, 170, 2);
  addRing(state, x, y, 8, 300, 0.3, PALETTE.cyan, 2);
  floatText(state, x, y - 16, `+${GRAZE.points * state.mult}`, PALETTE.cyanSoft, 14, 0.6, 700);
  if (state.chain % 5 === 0) {
    floatText(state, x, y - 44, `NEAR MISS ×${state.chain}`, PALETTE.gold, 22, 1.0, 900);
  }
  state.events.push({ type: 'graze', chain: state.chain, mult: state.mult });

  if (state.mult >= MAX_MULT && state.overdriveArmed) {
    state.overdriveArmed = false;
    state.overdrive = 1.4;
    state.flash = 0.35;
    state.banner = { title: 'OVERDRIVE', sub: 'RISK MAXED ×8 — BANK NOW', tone: 'gold', age: 0, life: 1.8 };
    state.events.push({ type: 'overdrive' });
  }
}

/** The chain cools if no asteroid is grazed for GRAZE.hold seconds. */
export function updateRisk(state, dt) {
  if (state.chain <= 0) {
    state.chainTime = 0;
    return;
  }
  state.chainTime += dt;
  if (state.chainTime < GRAZE.hold) return;
  state.chain -= 1;
  state.chainTime = 0;
  state.mult = multiplierFor(state.chain);
  if (state.mult < MAX_MULT) state.overdriveArmed = true;
  state.events.push({ type: 'riskdrop', chain: state.chain, mult: state.mult });
}

/** How much of the chain's hold window is left, 0..1, for the HUD bar. */
export function chainHold(state) {
  if (state.chain <= 0) return 0;
  return Math.max(0, 1 - state.chainTime / GRAZE.hold);
}
