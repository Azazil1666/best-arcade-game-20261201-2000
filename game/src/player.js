// The courier ship: pointer-follow or keyboard steering, kept inside the playfield, with a tilt for
// the turn and a thin engine wake. Input is read by the loop before this runs, so a pressed key
// moves the ship in the same frame it is pressed.

import { FIELD, PALETTE, PLAYER } from './config.js';

export function updatePlayer(state, dt, input) {
  const ship = state.player;
  ship.invuln = Math.max(0, ship.invuln - dt);
  if (!ship.alive) return;

  const axis = input.axis();
  const mouse = input.mouse;
  let vx = 0;

  if (axis.x !== 0 || axis.y !== 0) {
    const length = Math.hypot(axis.x, axis.y) || 1;
    const nx = axis.x / length;
    const ny = axis.y / length;
    ship.x += nx * PLAYER.keySpeed * dt;
    ship.y += ny * PLAYER.keySpeed * 0.82 * dt;
    vx = nx * PLAYER.keySpeed;
  } else if (mouse.active) {
    const dx = mouse.x - ship.x;
    const dy = mouse.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const step = PLAYER.mouseSpeed * dt;
    if (dist > 0.4) {
      const k = Math.min(1, step / dist);
      ship.x += dx * k;
      ship.y += dy * k;
      vx = (dx * k) / Math.max(dt, 0.0001);
    }
  }

  ship.x = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, ship.x));
  ship.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, ship.y));
  const wantedTilt = Math.max(-1, Math.min(1, vx / 1100)) * 0.3;
  ship.tilt += (wantedTilt - ship.tilt) * Math.min(1, dt * 12);

  // A short engine wake, so the hero reads as the fastest thing on screen.
  if (state.rng() < dt * 46) {
    state.particles.push({
      x: ship.x + (state.rng() - 0.5) * 10,
      y: ship.y + 24,
      vx: (state.rng() - 0.5) * 24,
      vy: 120 + state.rng() * 70,
      life: 0.18 + state.rng() * 0.16,
      maxLife: 0.34,
      size: 1.4 + state.rng() * 1.6,
      color: state.rng() < 0.5 ? PALETTE.cyan : PALETTE.gold,
      drag: 0.8,
      streak: false,
    });
  }
}

/** The ship's playfield bounds, shared with the renderer's edge brackets. */
export const PLAY_BOUNDS = {
  left: PLAYER.minX,
  right: PLAYER.maxX,
  top: PLAYER.minY,
  bottom: PLAYER.maxY,
  fieldTop: FIELD.top,
  fieldBottom: FIELD.bottom,
};
