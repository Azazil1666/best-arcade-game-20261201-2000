// The simulation's one update: clock, wave, ship, spawners, debris, comets, risk, effects, quota and
// the storm deadline, in an order that makes every frame reproducible. main.js calls this in fixed
// 1/60 s steps; the renderer only reads the state left behind.

import { COMET, COMETS_TO_WIN, RUN_SECONDS } from './config.js';
import { checkQuota, endRun } from './state.js';
import { updateWaves, waveDef } from './waves.js';
import { updatePlayer } from './player.js';
import { spawnHazard, updateHazards } from './hazards.js';
import { spawnComet, spawnShowerComet, updatePickups } from './comets.js';
import { updateRisk } from './risk.js';
import { updateEffects } from './effects.js';

export function updateWorld(state, dt, input) {
  state.clock += dt;

  if (state.over || state.victory) {
    updateEffects(state, dt);
    return;
  }

  state.elapsed += dt;
  state.stormLeft = Math.max(0, RUN_SECONDS - state.elapsed);
  updateWaves(state);
  updatePlayer(state, dt, input);

  const def = waveDef(state);

  state.hazardClock -= dt;
  if (state.hazardClock <= 0) {
    spawnHazard(state, def);
    const cadence = def.interval * (state.storm ? 0.82 : 1) * (0.76 + state.rng() * 0.48);
    state.hazardClock = Math.max(0.2, cadence);
  }

  if (state.shower !== null && state.shower.left > 0) {
    state.shower.clock -= dt;
    if (state.shower.clock <= 0) {
      spawnShowerComet(state);
      state.shower.left -= 1;
      state.shower.clock = 0.15 + state.rng() * 0.12;
    }
  }

  state.cometClock -= dt;
  if (state.cometClock <= 0) {
    spawnComet(state);
    state.cometClock = Math.max(1.15, COMET.interval * (0.82 + state.rng() * 0.5) - state.wave * 0.03);
  }

  updateHazards(state, dt);
  if (state.over) {
    updateEffects(state, dt);
    return;
  }

  updatePickups(state, dt);
  updateRisk(state, dt);
  updateEffects(state, dt);
  checkQuota(state);

  if (!state.over && !state.victory && state.stormLeft <= 0) {
    endRun(state, `STORM TIMER EXPIRED — ${state.comets}/${COMETS_TO_WIN} COMETS BANKED`);
  }
}

/** Draw the field and effects for a moment after a run ends, so the death is not a frozen photo. */
export function updateAfterRun(state, dt) {
  state.clock += dt;
  updateEffects(state, dt);
}
