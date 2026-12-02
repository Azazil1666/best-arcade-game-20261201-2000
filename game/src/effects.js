// Sparks, shock rings and floating callouts: spawned by gameplay, moved here, drawn by render.js.
// Everything is a plain object in the state's pools, so effects cost no allocation per frame beyond
// the few a single event makes, and they freeze with the rest of the frame on the end screens.

import { PALETTE } from './config.js';

const MAX_PARTICLES = 420;
const MAX_TEXTS = 24;

export function sparkBurst(state, x, y, color, count = 10, speed = 260, size = 3.2) {
  const random = state.rng;
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const velocity = speed * (0.35 + random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.28 + random() * 0.42,
      maxLife: 0.7,
      size: size * (0.5 + random()),
      color,
      drag: 2.4,
      streak: random() < 0.35,
    });
  }
  if (state.particles.length > MAX_PARTICLES) state.particles.splice(0, state.particles.length - MAX_PARTICLES);
}

export function cometBurst(state, x, y) {
  sparkBurst(state, x, y, PALETTE.gold, 16, 230, 3.4);
  sparkBurst(state, x, y, PALETTE.cyan, 10, 180, 2.6);
  addRing(state, x, y, 12, 460, 0.42, PALETTE.gold, 3);
}

export function hitBurst(state, x, y) {
  sparkBurst(state, x, y, PALETTE.orange, 22, 420, 4.4);
  sparkBurst(state, x, y, PALETTE.red, 16, 300, 3.4);
  sparkBurst(state, x, y, PALETTE.white, 8, 520, 2.2);
  addRing(state, x, y, 20, 680, 0.5, PALETTE.red, 4);
}

export function addRing(state, x, y, radius, growth, life, color, width = 2) {
  state.rings.push({ x, y, r: radius, growth, life, maxLife: life, color, width });
}

export function floatText(state, x, y, text, color, size = 18, life = 0.9, weight = 800) {
  state.texts.push({ x, y, text, color, size, life, maxLife: life, vy: -42, weight });
  if (state.texts.length > MAX_TEXTS) state.texts.shift();
}

export function updateEffects(state, dt) {
  const particles = state.particles;
  let write = 0;
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    const drag = Math.max(0, 1 - p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    particles[write++] = p;
  }
  particles.length = write;

  const rings = state.rings;
  write = 0;
  for (let i = 0; i < rings.length; i += 1) {
    const ring = rings[i];
    ring.life -= dt;
    if (ring.life <= 0) continue;
    ring.r += ring.growth * dt;
    rings[write++] = ring;
  }
  rings.length = write;

  const texts = state.texts;
  write = 0;
  for (let i = 0; i < texts.length; i += 1) {
    const text = texts[i];
    text.life -= dt;
    if (text.life <= 0) continue;
    text.y += text.vy * dt;
    texts[write++] = text;
  }
  texts.length = write;

  state.hitFlash = Math.max(0, state.hitFlash - dt * 1.8);
  state.flash = Math.max(0, state.flash - dt * 2.2);
  state.shake = Math.max(0, state.shake - dt * 42);
  state.overdrive = Math.max(0, state.overdrive - dt);
  state.hitReasonTime = Math.max(0, state.hitReasonTime - dt);
  if (state.banner !== null) {
    state.banner.age += dt;
    if (state.banner.age > state.banner.life) state.banner = null;
  }
}
