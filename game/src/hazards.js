// Asteroids and shards: spawning, drifting, the red vinyl nearest-threat readout, collisions and
// the near-miss test that feeds risk.js. One hit costs a hull and the whole multiplier; a graze is
// anything that passes within GRAZE.reach of the hull and does not.

import { FIELD, GRAZE, HAZARD, PALETTE, PLAYER } from './config.js';
import { takeHit } from './state.js';
import { graze } from './risk.js';
import { hitBurst } from './effects.js';

/** A ready-made asteroid (also used by the staged screenshot scenes). */
export function makeHazard(state, x, y, r, options = {}) {
  const verts = [];
  const points = 9;
  for (let i = 0; i < points; i += 1) {
    verts.push({
      a: (i / points) * Math.PI * 2,
      f: 0.74 + state.rng() * 0.34,
    });
  }
  return {
    kind: options.kind ?? 'rock',
    x,
    y,
    r,
    vy: options.vy ?? 200,
    vx: options.vx ?? 0,
    rot: options.rot ?? state.rng() * Math.PI * 2,
    spin: options.spin ?? (state.rng() - 0.5) * 2.2,
    grazed: false,
    verts,
  };
}

function spawnOne(state, def) {
  const random = state.rng;
  const shard = random() < HAZARD.shardChance + def.wave * 0.012;
  const surge = def.surge || def.storm;
  const radius = shard
    ? 11 + random() * 6
    : HAZARD.minR + Math.pow(random(), 1.35) * (HAZARD.maxR - HAZARD.minR) * (surge ? 1.15 : 1);
  const margin = 70;
  const x = margin + random() * (FIELD.width - margin * 2);
  const speed = def.speed * (0.86 + random() * 0.34) * (shard ? 1.5 : 1);
  const hazard = makeHazard(state, x, HAZARD.spawnY - random() * 80, radius, {
    kind: shard ? 'shard' : 'rock',
    vy: speed,
    vx: (random() - 0.5) * (shard ? 120 : 54 + def.wave * 4),
    spin: (random() - 0.5) * (shard ? 4 : 2),
  });
  state.hazards.push(hazard);

  const pairChance = HAZARD.pairChance + (surge ? 0.22 : 0) + (def.wave >= 5 ? 0.1 : 0);
  if (!shard && random() < pairChance && state.hazards.length < 36) {
    const dir = random() < 0.5 ? -1 : 1;
    state.hazards.push(makeHazard(state, Math.max(margin, Math.min(FIELD.width - margin, x + dir * (radius * 2.2 + 34))), HAZARD.spawnY - 40 - random() * 90, radius * (0.62 + random() * 0.42), {
      kind: 'rock',
      vy: speed * (0.9 + random() * 0.22),
      vx: dir * (30 + random() * 50),
      spin: (random() - 0.5) * 2.4,
    }));
  }
}

/** Spawn a rock (or a pair, or a fast shard) for the current wave. */
export function spawnHazard(state, def) {
  if (state.hazards.length >= 38) return;
  spawnOne(state, def);
}

export function updateHazards(state, dt) {
  const ship = state.player;
  let nearestDist = 999;
  let nearestHazard = null;
  const kept = [];
  let collided = false;

  for (let i = 0; i < state.hazards.length; i += 1) {
    const hazard = state.hazards[i];
    hazard.x += hazard.vx * dt;
    hazard.y += hazard.vy * dt;
    hazard.rot += hazard.spin * dt;

    if (hazard.x < hazard.r + 30) {
      hazard.x = hazard.r + 30;
      hazard.vx = Math.abs(hazard.vx);
    } else if (hazard.x > FIELD.width - hazard.r - 30) {
      hazard.x = FIELD.width - hazard.r - 30;
      hazard.vx = -Math.abs(hazard.vx);
    }

    if (hazard.y > HAZARD.cullY) continue;

    const dx = ship.x - hazard.x;
    const dy = ship.y - hazard.y;
    const dist = Math.hypot(dx, dy);
    const hitReach = hazard.r + PLAYER.hitRadius * 0.72;
    const onField = hazard.y > FIELD.top - 30 && hazard.y < FIELD.height - 4;

    if (onField && ship.alive) {
      const edge = Math.max(0, dist - hazard.r - PLAYER.hitRadius);
      if (edge < nearestDist) {
        nearestDist = edge;
        nearestHazard = hazard;
      }
    }

    if (ship.alive && !collided && ship.invuln <= 0 && dist < hitReach) {
      const reason = takeHit(state, hazard);
      if (reason !== null) {
        hitBurst(state, hazard.x, hazard.y);
        collided = true;
        continue;
      }
    }

    if (
      ship.alive &&
      ship.invuln <= 0 &&
      !hazard.grazed &&
      onField &&
      dist < hitReach + GRAZE.reach &&
      Math.abs(dy) < hazard.r + 52
    ) {
      const mx = (ship.x + hazard.x) / 2;
      const my = (ship.y + hazard.y) / 2;
      graze(state, hazard, mx, my);
    }

    kept.push(hazard);
  }

  state.hazards = kept;
  state.nearest = { dist: nearestDist, hazard: nearestHazard };
}
