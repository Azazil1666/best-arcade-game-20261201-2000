// The run state and the rules that change it: score, comet banking, a hit, the end of a run.
// Simulation modules read and write this one object; rendering only ever reads it.

import {
  COMETS_TO_WIN,
  LIVES,
  MAX_MULT,
  PLAYER,
  QUOTA_PER_WAVE,
  RUN_SECONDS,
  SCORE,
} from './config.js';
import { createRandom } from './random.js';

export function createState(seed, best = 0) {
  const state = {
    seed: seed >>> 0,
    best,
    clock: 0,
    runIndex: 0,
    events: [],
    rng: createRandom(seed),
  };
  resetRun(state);
  state.mode = 'title';
  return state;
}

/** Start a fresh run: three hulls, every clock reset, a new deterministic debris pattern. */
export function resetRun(state) {
  state.runIndex += 1;
  state.rng = createRandom((state.seed + state.runIndex * 7919) >>> 0);
  state.mode = 'play';
  state.elapsed = 0;
  state.stormLeft = RUN_SECONDS;
  state.wave = 1;
  state.score = 0;
  state.comets = 0;
  state.lives = LIVES;
  state.mult = 1;
  state.chain = 0;
  state.chainTime = 0;
  state.maxMult = 1;
  state.quotaMet = false;
  state.over = false;
  state.victory = false;
  state.victoryBonus = 0;
  state.deathReason = '';
  state.hitReason = '';
  state.hitReasonTime = 0;
  state.hitFlash = 0;
  state.flash = 0;
  state.shake = 0;
  state.overdrive = 0;
  state.overdriveArmed = true;
  state.storm = false;
  state.banner = null;
  state.nearest = { dist: 999, hazard: null };
  state.hazardClock = 0.7;
  state.cometClock = 1.0;
  state.shower = null;
  state.player = {
    x: PLAYER.startX,
    y: PLAYER.startY,
    tilt: 0,
    invuln: 0,
    alive: true,
  };
  state.hazards = [];
  state.pickups = [];
  state.cargo = [];
  state.particles = [];
  state.rings = [];
  state.texts = [];
  state.events.length = 0;
}

export function quotaTarget(wave) {
  return wave * QUOTA_PER_WAVE;
}

export function bankComet(state) {
  const value = SCORE.comet * state.mult;
  state.comets += 1;
  state.score += value;
  state.events.push({ type: 'bank', value, mult: state.mult, comets: state.comets });
  if (state.comets >= COMETS_TO_WIN) winRun(state);
  return value;
}

export function checkQuota(state) {
  if (state.quotaMet) return;
  if (state.score < quotaTarget(state.wave)) return;
  state.quotaMet = true;
  state.score += SCORE.quota;
  state.events.push({ type: 'quota', wave: state.wave, bonus: SCORE.quota });
}

/** A collision: lose a hull, print why, drop the risk chain to x1. Returns the reason, or null. */
export function takeHit(state, hazard) {
  if (state.over || state.victory || state.player.invuln > 0) return null;
  const name = hazard.kind === 'shard' ? 'SHARD' : 'ASTEROID';
  state.lives -= 1;
  state.chain = 0;
  state.mult = 1;
  state.chainTime = 0;
  state.overdrive = 0;
  state.overdriveArmed = true;
  state.player.invuln = PLAYER.invulnTime;
  state.hitFlash = 1;
  state.shake = 18;
  state.hitReason = `HIT — ${name}, MULTIPLIER LOST`;
  state.hitReasonTime = 1.9;
  state.events.push({ type: 'hit', reason: state.hitReason, lives: state.lives, x: hazard.x, y: hazard.y });
  if (state.lives <= 0) {
    state.lives = 0;
    state.player.alive = false;
    endRun(state, `HULL DESTROYED — ${name} IMPACT`);
  }
  return state.hitReason;
}

export function endRun(state, reason) {
  if (state.over || state.victory) return;
  state.over = true;
  state.mode = 'over';
  state.player.alive = false;
  state.deathReason = reason;
  state.events.push({ type: 'over', reason, score: state.score });
}

export function winRun(state) {
  if (state.over || state.victory) return;
  state.victory = true;
  state.mode = 'victory';
  state.victoryBonus = Math.ceil(state.stormLeft) * SCORE.timeBonus;
  state.score += state.victoryBonus;
  state.deathReason = `ALL ${COMETS_TO_WIN} COMETS BANKED`;
  state.events.push({ type: 'victory', score: state.score, bonus: state.victoryBonus });
}

/** The multiplier a chain of `chain` grazes is worth, capped at x8. */
export function multiplierFor(chain) {
  return Math.min(MAX_MULT, 1 + chain);
}
