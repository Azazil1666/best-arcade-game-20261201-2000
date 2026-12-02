/**
 * COMET RUSH — canvas rendering: background, ship, hazards, comets, particles,
 * HUD (score, lives, wave, RISK multiplier, near-miss chain, danger distance,
 * banked points, comet count, storm timer), overdrive flash, death/victory screens.
 * Reads the shared state object; never writes it.
 */

import { FIELD, PALETTE, COMET, HAZARD, GRAZE, SCORE, RUN_SECONDS, COMETS_TO_WIN, LIVES, FONT } from './config.js';
import { multiplierFor } from './state.js';
import { sparkBurst, cometBurst, hitBurst, addRing, floatText } from './effects.js';

const CANVAS_W = 1280;
const CANVAS_H = 720;

export function renderCanvas(state, input) {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // --- Resize canvas to field logical size, scaled to window ---
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H, 1);
  canvas.width = CANVAS_W * scale;
  canvas.height = CANVAS_H * scale;
  ctx.scale(scale, scale);
  // fixed logical coords: 1280x720

  // --- Background gradient ---
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, PALETTE.backdrop1);
  grad.addColorStop(1, PALETTE.backdrop0);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // --- Stars ---
  ctx.fillStyle = PALETTE.white;
  for (let i = 0; i < 120; i++) {
    const x = (state.rng ? state.rng() : Math.random()) * CANVAS_W;
    const y = (state.rng ? state.rng() : Math.random()) * CANVAS_H;
    const r = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Draw ships (lives) in bottom-left ---
  const shipSize = 18;
  ctx.fillStyle = PALETTE.hull;
  const livesLeft = state.lives || 0;
  for (let i = 0; i < livesLeft; i++) {
    const sx = 40 + i * (shipSize + 8);
    const sy = CANVAS_H - 40;
    // simple triangle ship
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - shipSize, sy - shipSize);
    ctx.lineTo(sx + shipSize, sy - shipSize);
    ctx.closePath();
    ctx.fill();
  }

  // --- Draw hazards (asteroids/shards) ---
  const shipRadius = 16;
  for (const h of state.hazards) {
    const dx = h.x - CANVAS_W / 2;
    const dy = h.y - CANVAS_H / 2;
    const dist = Math.hypot(dx, dy);
    // only draw hazards on or approaching the field
    if (h.y > 30 && h.y < CANVAS_H - 30) {
      ctx.fillStyle = h.kind === 'shard' ? PALETTE.red : PALETTE.cyan;
      ctx.beginPath();
      // draw a simplified polygon from the hazard's verts
      if (h.verts && h.verts.length > 0) {
        const verts = h.verts;
        ctx.moveTo(h.x + verts[0].f * h.r * Math.cos(h.verts[0].a + h.rot), h.y + verts[0].f * h.r * Math.sin(h.verts[0].a + h.rot));
        for (let j = 1; j < verts.length; j++) {
          ctx.lineTo(h.x + verts[j].f * h.r * Math.cos(verts[j].a + h.rot), h.y + verts[j].f * h.r * Math.sin(verts[j].a + h.rot));
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // fallback circle
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // --- Draw comets (with tails) ---
  for (const p of state.pickups) {
    if (p.r === COMET.radius) { // comet (not magnetized cargo)
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      // tail line
      ctx.moveTo(p.x + 20, p.y + 20);
      ctx.lineTo(p.x - 20, p.y + 20);
      ctx.stroke();
      // comet head
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(p.x, p.y, COMET.radius, 0, Math.PI * 2);
      ctx.fill();
      // cyan tail flick
      ctx.strokeStyle = PALETTE.cyanSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 20, p.y + 20);
      ctx.lineTo(p.x - 40, p.y + 40);
      ctx.stroke();
    }
  }

  // --- Draw cargo (magnetized comets under hull) ---
  ctx.fillStyle = PALETTE.gold;
  for (const c of state.cargo) {
    ctx.beginPath();
    ctx.arc(c.x, c.y - 8, COMET.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Draw particles (sparks) ---
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // --- Draw rings (expanding outlines) ---
  for (const ring of state.rings) {
    const alpha = Math.max(0, ring.life / ring.maxLife);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // --- Draw floating texts ---
  for (const t of state.texts) {
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.globalAlpha = alpha;
    ctx.font = t.size + 'px ' + FONT;
    ctx.textBaseline = 'top';
    ctx.fillText(t.text, t.x, t.y);
    ctx.globalAlpha = 1;
  }

  // --- Draw player ship ---
  const ship = state.player;
  if (!ship || !ship.alive) {
    // ship not drawn when dead
  } else {
    ctx.fillStyle = PALETTE.hull;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.tilt);
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(-16, 18);
  ctx.lineTo(16, 18);
  ctx.closePath();
  ctx.fill();
  // engine wake
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.arc(0, 16, 8, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
  }

  // --- HUD ---
  ctx.fillStyle = PALETTE.white;
  ctx.font = '20px ' + FONT;
  ctx.textBaseline = 'top';

  // Score at top
  ctx.fillText(`SCORE: ${state.score}`, 20, 20);

  // Near-miss chain count
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`CHAIN: ${state.chain}`, 20, 50);
  ctx.fillStyle = PALETTE.white;

  // Wave number (top-left, below CHAIN, clear of the centred storm timer)
  ctx.fillText(`WAVE ${state.wave}/10`, 20, 70);

  // RISK multiplier
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`MULT: x${state.mult}`, CANVAS_W - 150, 20);
  ctx.fillStyle = PALETTE.white;

  // Danger distance
  if (state.nearest && state.nearest.hazard) {
    const d = Math.round(state.nearest.dist);
    ctx.fillStyle = PALETTE.red;
    ctx.fillText(`DIST: ${d}px`, 20, 105);
    ctx.fillStyle = PALETTE.white;
  }

  // Banked points vs wave target
  const waveTarget = state.wave * 700;
  ctx.fillText(`BANKED: ${state.comets}/${COMETS_TO_WIN}`, CANVAS_W - 150, 50);
  ctx.fillText(`/${waveTarget}+`, CANVAS_W - 150, 70);

  // Storm timer (big, top-centre)
  const totalSeconds = Math.floor(state.stormLeft);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  ctx.textAlign = 'center';
  ctx.fillStyle = state.stormLeft < 15 ? PALETTE.red : PALETTE.cyan;
  ctx.font = 'bold 36px ' + FONT;
  ctx.fillText(`${minutes}:${seconds.toString().padStart(2, '0')}`, CANVAS_W / 2, 20);
  ctx.textAlign = 'start';
  ctx.font = '20px ' + FONT;

  // Overdrive flash when mult maxed
  if (state.mult >= 8 && state.overdrive > 0) {
    ctx.fillStyle = 'rgba(255, 200, 0, 0.4)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Game-over panel
  if (state.mode === 'over') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 56px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', CANVAS_W / 2, CANVAS_H / 2 - 60);
    ctx.fillStyle = PALETTE.white;
    ctx.font = 'bold 32px ' + FONT;
    ctx.fillText('FINAL SCORE: ' + state.score, CANVAS_W / 2, CANVAS_H / 2 - 10);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText(state.deathReason || 'GAME OVER', CANVAS_W / 2, CANVAS_H / 2 + 30);
    ctx.fillStyle = PALETTE.white;
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('Press R to restart', CANVAS_W / 2, CANVAS_H / 2 + 70);
    ctx.textAlign = 'start';
  }

  // Victory screen
  if (state.mode === 'victory') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 48px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY', CANVAS_W / 2, CANVAS_H / 2 - 40);
    ctx.fillText(`FINAL SCORE: ${state.score}`, CANVAS_W / 2, CANVAS_H / 2 + 20);
    ctx.fillText('Press R to restart', CANVAS_W / 2, CANVAS_H / 2 + 60);
    ctx.textAlign = 'start';
  }

  // --- Banner (wave start / overdrive intro) ---
  if (state.banner && state.mode !== 'over' && state.mode !== 'victory') {
    ctx.fillStyle = `rgba(${state.banner.tone === 'cyan' ? '57' : state.banner.tone === 'gold' ? '255' : '255'}, ${
      state.banner.tone === 'cyan' ? '231' : state.banner.tone === 'gold' ? '202' : '255'
    }, ${
      state.banner.tone === 'cyan' ? '255' : state.banner.tone === 'gold' ? '154' : '255'
    }, 0.9)`;
    // simplified: just draw the title
    ctx.fillStyle = state.banner.tone === 'cyan' ? PALETTE.cyan : state.banner.tone === 'gold' ? PALETTE.gold : PALETTE.orange;
    ctx.font = 'bold 32px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.title, CANVAS_W / 2, CANVAS_H / 2 - 40);
    ctx.font = '20px ' + FONT;
    ctx.fillText(state.banner.sub, CANVAS_W / 2, CANVAS_H / 2 + 4);
    ctx.textAlign = 'start';
  }
}