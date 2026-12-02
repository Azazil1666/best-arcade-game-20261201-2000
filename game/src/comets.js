// Comets: the countable goal. A comet drifts down with a gold-cyan tail, magnets toward a nearby
// ship, and once grabbed rides under the hull for a beat before it BANKS at the current RISK
// multiplier. Twelve banked comets end the run in victory before the 90-second storm expires.

import { COMET, FIELD, PALETTE } from './config.js';
import { bankComet } from './state.js';
import { addRing, cometBurst, floatText, sparkBurst } from './effects.js';

export function spawnComet(state, options = {}) {
  const random = state.rng;
  const x = options.x ?? 90 + random() * (FIELD.width - 180);
  const y = options.y ?? -34 - random() * 40;
  const fall = COMET.fall + state.wave * 5 + random() * 36;
  state.pickups.push({
    x,
    y,
    baseX: x,
    r: COMET.radius,
    vy: options.vy ?? fall,
    drift: options.drift ?? 18 + random() * 44,
    phase: random() * Math.PI * 2,
    wobble: 1.6 + random() * 1.4,
    magnetized: false,
  });
}

/** One comet of a shower: a wide, fast curtain of them, so several can be banked in a row. */
export function spawnShowerComet(state) {
  spawnComet(state, {
    x: 70 + state.rng() * (FIELD.width - 140),
    y: -30 - state.rng() * 220,
    vy: 190 + state.rng() * 80,
    drift: 10 + state.rng() * 34,
  });
}

export function updatePickups(state, dt) {
  const ship = state.player;
  const kept = [];

  for (let i = 0; i < state.pickups.length; i += 1) {
    const pickup = state.pickups[i];
    pickup.y += pickup.vy * dt;

    const dx = ship.x - pickup.x;
    const dy = ship.y - pickup.y;
    const dist = Math.hypot(dx, dy);

    if (ship.alive && dist < COMET.magnet) {
      pickup.magnetized = true;
      const step = COMET.magnetSpeed * dt;
      const k = Math.min(1, step / Math.max(dist, 0.01));
      pickup.x += dx * k;
      pickup.y += dy * k;
    } else if (!pickup.magnetized) {
      pickup.x = pickup.baseX + Math.sin(pickup.phase + state.elapsed * pickup.wobble) * pickup.drift;
    }

    if (ship.alive && dist < COMET.grab + pickup.r) {
      state.cargo.push({ t: COMET.bankHold, total: COMET.bankHold, phase: state.rng() * Math.PI * 2 });
      sparkBurst(state, pickup.x, pickup.y, PALETTE.gold, 10, 220, 2.6);
      sparkBurst(state, pickup.x, pickup.y, PALETTE.cyanSoft, 6, 160, 2);
      state.events.push({ type: 'pickup' });
      continue;
    }

    if (pickup.y < FIELD.height + 60) kept.push(pickup);
  }
  state.pickups = kept;

  const cargo = state.cargo;
  let write = 0;
  for (let i = 0; i < cargo.length; i += 1) {
    const pod = cargo[i];
    pod.t -= dt;
    if (pod.t > 0) {
      cargo[write++] = pod;
      continue;
    }
    const value = bankComet(state);
    cometBurst(state, ship.x, ship.y - 8);
    addRing(state, ship.x, ship.y, 16, 420, 0.4, PALETTE.gold, 3);
    floatText(state, ship.x, ship.y - 38, `BANK +${value}`, PALETTE.gold, 24, 1.0, 900);
    state.flash = Math.max(state.flash, 0.16);
    if (state.victory) break;
  }
  cargo.length = write;
}
