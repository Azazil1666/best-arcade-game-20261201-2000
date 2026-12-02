// The wave clock: ten escalating waves on the run clock, each opening with a named banner and some
// with a comet shower. Wave 8 is ASTEROID SURGE; wave 10 is the storm, when the field turns red and
// the debris comes fastest. Nothing here spawns anything: world.js reads the wave and asks
// hazards.js / comets.js for what that wave throws.

import { WAVES } from './config.js';

export function waveAt(elapsed) {
  let current = WAVES[0];
  for (let i = 0; i < WAVES.length; i += 1) {
    if (elapsed >= WAVES[i].at) current = WAVES[i];
    else break;
  }
  return current;
}

/** Advance the wave if the run clock crossed the next threshold; open its banner and shower. */
export function updateWaves(state) {
  const def = waveAt(state.elapsed);
  if (def.wave === state.wave) return;
  state.wave = def.wave;
  state.quotaMet = state.score >= state.wave * 700;
  state.banner = { title: def.label, sub: def.sub, tone: def.tone, age: 0, life: 2.7 };
  state.events.push({ type: 'wave', wave: def.wave, label: def.label, storm: Boolean(def.storm) });
  if (def.shower) {
    state.shower = { left: def.shower, clock: 0 };
  }
  if (def.storm) {
    state.storm = true;
    state.flash = 0.5;
  }
}

/** The current wave's tuning. */
export function waveDef(state) {
  return waveAt(state.elapsed);
}
