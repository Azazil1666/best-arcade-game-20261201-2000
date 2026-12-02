/**
 * COMET RUSH — deterministic shot scenes honoured by ?shot= query.
 * cover: mid-crisis play with multiplier x6 + near-miss sparks + comet + timer + HUD
 * rush: comet shower event
 * over: game over with final score + death reason
 * surge: wave 8 ASTEROID SURGE event
 */

import { FIELD, PALETTE, COMET, HAZARD, GRAZE, SCORE, RUN_SECONDS, COMETS_TO_WIN, LIVES, WAVES } from './config.js';
import { multiplierFor } from './state.js';
import { sparkBurst, cometBurst, hitBurst, addRing, floatText } from './effects.js';

let shotState = null;
let shotStep = 0;
let shotSeed = 1;

/** Reset to a fresh deterministic state for the given shot type. */
function startShot(type, seed) {
  shotSeed = seed || 1;
  shotState = {
    seed: (shotSeed >>> 0),
    type,
    clock: 0,
    runIndex: 0,
    rng: (function createRandom(s) {
      let a = (s >>> 0) || 0x9e3779b9;
      return function random() {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    })(shotSeed),
    events: [],
    mode: 'play',
    elapsed: 0,
    stormLeft: RUN_SECONDS,
    wave: 1,
    score: 0,
    comets: 0,
    lives: LIVES,
    mult: 1,
    chain: 0,
    chainTime: 0,
    maxMult: 1,
    quotaMet: false,
    over: false,
    victory: false,
    deathReason: '',
    hitReason: '',
    hitReasonTime: 0,
    hitFlash: 0,
    flash: 0,
    shake: 0,
    overdrive: 0,
    overdriveArmed: true,
    storm: false,
    banner: null,
    nearest: { dist: 999, hazard: null },
    hazardClock: 0.7,
    cometClock: 1.0,
    shower: null,
    player: {
      x: FIELD.width / 2,
      y: 530,
      tilt: 0,
      invuln: 0,
      alive: true,
    },
    hazards: [],
    pickups: [],
    cargo: [],
    particles: [],
    rings: [],
    texts: [],
  };
  shotStep = 0;
}

/** Advance one fixed step (1/60 s) of the shot scene. */
function advanceShot() {
  if (shotState.mode === 'over' || shotState.mode === 'victory') return;
  const dt = 1 / 60;
  shotState.clock += dt;
  shotState.elapsed += dt;
  shotState.stormLeft = Math.max(0, RUN_SECONDS - shotState.elapsed);

  // Advance wave
  const def = waveAt(shotState.elapsed);
  if (def.wave !== shotState.wave) {
    shotState.wave = def.wave;
    shotState.quotaMet = shotState.score >= shotState.wave * 700;
    shotState.banner = { title: def.label, sub: def.sub, tone: def.tone, age: 0, life: 2.7 };
    shotState.events.push({ type: 'wave', wave: def.wave, label: def.label, storm: Boolean(def.storm) });
    if (def.shower) {
      shotState.shower = { left: def.shower, clock: 0 };
    }
    if (def.storm) {
      shotState.storm = true;
      shotState.flash = 0.5;
    }
  }

  // Spawn hazards
  shotState.hazardClock -= dt;
  if (shotState.hazardClock <= 0) {
    spawnHazardShot(shotState, def);
    const cadence = def.interval * (shotState.storm ? 0.82 : 1) * (0.76 + shotState.rng() * 0.48);
    shotState.hazardClock = Math.max(0.2, cadence);
  }

  // Spawn comets / shower
  if (shotState.shower !== null && shotState.shower.left > 0) {
    shotState.shower.clock -= dt;
    if (shotState.shower.clock <= 0) {
      spawnShotComet(shotState);
      shotState.shower.left -= 1;
      shotState.shower.clock = 0.15 + shotState.rng() * 0.12;
    }
  }

  shotState.cometClock -= dt;
  if (shotState.cometClock <= 0) {
    spawnShotComet(shotState);
    shotState.cometClock = Math.max(1.15, COMET.interval * (0.82 + shotState.rng() * 0.5) - shotState.wave * 0.03);
  }

  // Update player (simple straight down for shots)
  if (shotState.player.alive) {
    shotState.player.y -= 20 * dt;
    if (shotState.player.y < -50) {
      shotState.player.y = FIELD.height + 50;
    }
  }

  // Update hazards
  const ship = shotState.player;
  let nearestDist = 999;
  let nearestHazard = null;
  const kept = [];

  for (let i = 0; i < shotState.hazards.length; i += 1) {
    const hazard = shotState.hazards[i];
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

    if (hazard.y > 790) continue;

    const dx = ship.x - hazard.x;
    const dy = ship.y - hazard.y;
    const dist = Math.hypot(dx, dy);
    const hitReach = hazard.r + 16 * 0.72;
    const onField = hazard.y > 112 - 30 && hazard.y < 684 - 4;

    if (onField && ship.alive) {
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestHazard = hazard;
      }
      if (ship.invuln <= 0 && dist < hitReach) {
        // hit
        shotState.lives -= 1;
        shotState.chain = 0;
        shotState.mult = 1;
        shotState.chainTime = 0;
        shotState.overdrive = 0;
        shotState.overdriveArmed = true;
        shotState.player.invuln = 1.7;
        shotState.hitFlash = 1;
        shotState.shake = 18;
        shotState.hitReason = `HIT — ASTEROID, MULTIPLIER LOST`;
        shotState.hitReasonTime = 1.9;
        shotState.events.push({ type: 'hit', reason: shotState.hitReason, lives: shotState.lives, x: hazard.x, y: hazard.y });
        if (shotState.lives <= 0) {
          shotState.lives = 0;
          shotState.player.alive = false;
          shotState.over = true;
          shotState.mode = 'over';
          shotState.deathReason = `STORM TIMER EXPIRED — ${shotState.comets}/${COMETS_TO_WIN} COMETS BANKED`;
        }
        continue;
      }
    }

    // Graze
    if (ship.alive && !hazard.grazed && onField && dist < hitReach + GRAZE.reach && Math.abs(dy) < hazard.r + 52) {
      grazeShot(shotState, hazard, (ship.x + hazard.x) / 2, (ship.y + hazard.y) / 2);
    }

    kept.push(hazard);
  }

  shotState.hazards = kept;
  shotState.nearest = { dist: nearestDist, hazard: nearestHazard };

  // Update risk (chain cool)
  if (shotState.chain > 0) {
    shotState.chainTime += dt;
    if (shotState.chainTime < GRAZE.hold) {
      // continue
    } else {
      shotState.chain -= 1;
      shotState.chainTime = 0;
      shotState.mult = multiplierFor(shotState.chain);
      if (shotState.mult < 8) shotState.overdriveArmed = true;
      shotState.events.push({ type: 'riskdrop', chain: shotState.chain, mult: shotState.mult });
    }
  }

  // Update pickups
  const keptPickups = [];
  for (let i = 0; i < shotState.pickups.length; i += 1) {
    const pickup = shotState.pickups[i];
    pickup.y += pickup.vy * dt;

    const dx = ship.x - pickup.x;
    const dy = ship.y - pickup.y;
    const dist = Math.hypot(dx, dy);

    if (ship.alive && dist < COMET.magnet) {
      pickup.magnetized = true;
      const step = 300 * dt;
      const k = Math.min(1, step / Math.max(dist, 0.01));
      pickup.x += dx * k;
      pickup.y += dy * k;
    } else if (!pickup.magnetized) {
      pickup.x = pickup.baseX + Math.sin(pickup.phase + shotState.elapsed * pickup.wobble) * pickup.drift;
    }

    if (ship.alive && dist < COMET.grab + pickup.r) {
      shotState.cargo.push({ t: COMET.bankHold, total: COMET.bankHold, phase: shotState.rng() * Math.PI * 2 });
      sparkBurst(shotState, pickup.x, pickup.y, PALETTE.gold, 10, 220, 2.6);
      sparkBurst(shotState, pickup.x, pickup.y, PALETTE.cyanSoft, 6, 160, 2);
      shotState.events.push({ type: 'pickup' });
      continue;
    }

    if (pickup.y < 720 + 60) keptPickups.push(pickup);
  }
  shotState.pickups = keptPickups;

  // Bank comets from cargo
  const cargo = shotState.cargo;
  let write = 0;
  for (let i = 0; i < cargo.length; i += 1) {
    const pod = cargo[i];
    pod.t -= dt;
    if (pod.t > 0) {
      cargo[write++] = pod;
      continue;
    }
    // bank comet
    shotState.comets += 1;
    const value = 120 * shotState.mult;
    shotState.score += value;
    shotState.events.push({ type: 'bank', value, mult: shotState.mult, comets: shotState.comets });
    if (shotState.comets >= COMETS_TO_WIN) {
      shotState.victory = true;
      shotState.mode = 'victory';
      shotState.victoryBonus = Math.ceil(shotState.stormLeft) * 50;
      shotState.score += shotState.victoryBonus;
      shotState.deathReason = `ALL ${COMETS_TO_WIN} COMETS BANKED`;
      shotState.events.push({ type: 'victory', score: shotState.score, bonus: shotState.victoryBonus });
    }
    shotState.flash = Math.max(shotState.flash, 0.16);
  }
  cargo.length = write;

  // Check timer expiry
  if (!shotState.over && !shotState.victory && shotState.stormLeft <= 0) {
    shotState.over = true;
    shotState.mode = 'over';
    shotState.deathReason = `STORM TIMER EXPIRED — ${shotState.comets}/${COMETS_TO_WIN} COMETS BANKED`;
  }

  // Overdrive flash decays so it is brief rather than permanent
  if (shotState.overdrive > 0) {
    shotState.overdrive = Math.max(0, shotState.overdrive - dt);
  }

  shotStep += 1;
}

/** Graze handler for shots. */
function grazeShot(state, hazard, x, y) {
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

  if (state.mult >= 8 && state.overdriveArmed) {
    state.overdriveArmed = false;
    state.overdrive = 1.4;
    state.flash = 0.35;
    state.banner = { title: 'OVERDRIVE', sub: 'RISK MAXED ×8 — BANK NOW', tone: 'gold', age: 0, life: 1.8 };
    state.events.push({ type: 'overdrive' });
  }
}

// --- Scene-specific inits ---

function spawnHazardShot(state, def) {
  const margin = 70;
  const x = margin + state.rng() * (FIELD.width - margin * 2);
  const speed = def.speed * (0.86 + state.rng() * 0.34);
  const hazard = {
    kind: 'rock',
    x,
    y: HAZARD.spawnY - state.rng() * 80,
    r: HAZARD.minR + Math.pow(state.rng(), 1.35) * (HAZARD.maxR - HAZARD.minR),
    vy: speed,
    vx: (state.rng() - 0.5) * 54,
    rot: state.rng() * Math.PI * 2,
    spin: (state.rng() - 0.5) * 2.2,
    grazed: false,
    verts: [],
  };
  state.hazards.push(hazard);
}

function spawnShotComet(state) {
  const x = 90 + state.rng() * (FIELD.width - 180);
  const y = -30 - state.rng() * 220;
  const fall = COMET.fall + state.wave * 5 + state.rng() * 36;
  state.pickups.push({
    x,
    y,
    baseX: x,
    r: COMET.radius,
    vy: fall,
    drift: 18 + state.rng() * 44,
    phase: state.rng() * Math.PI * 2,
    wobble: 1.6 + state.rng() * 1.4,
    magnetized: false,
  });
  if (state.shower.left <= 1) state.shower = null;
}

// --- shot-entry points (called from main.js when ?shot= is honoured) ---

export function startShotCover() {
  startShot('cover', 1);
  const s = shotState;
  const def = WAVES[3];
  s.wave = 4;
  s.elapsed = RUN_SECONDS - 37;
  s.stormLeft = 37;
  s.mult = 6;
  s.chain = 5;
  s.chainTime = 0;
  s.maxMult = 6;
  s.comets = 7;
  s.score = 7 * 120 * 6;
  s.quotaMet = s.score >= s.wave * 700;
  s.player.x = FIELD.width / 2;
  s.player.y = 530;
  s.player.alive = true;
  s.player.invuln = 0;
  s.banner = { title: def.label, sub: def.sub, tone: def.tone, age: 0, life: 2.7 };
  s.storm = false;
  s.shower = { left: 4, clock: 0 };
  for (let i = 0; i < 6; i += 1) {
    spawnHazardShot(s, def);
    const h = s.hazards[s.hazards.length - 1];
    h.x = 90 + s.rng() * (FIELD.width - 180);
    h.y = 150 + s.rng() * 500;
  }
  for (let i = 0; i < 4; i += 1) {
    spawnShotComet(s);
    const c = s.pickups[s.pickups.length - 1];
    c.x = 90 + s.rng() * (FIELD.width - 180);
    c.y = 150 + s.rng() * 500;
    c.baseX = c.x;
  }
  s.shower = null;
  const close = s.pickups[s.pickups.length - 1];
  close.x = s.player.x + 20;
  close.y = s.player.y - 50;
  close.vy = 40;
  sparkBurst(s, s.player.x, s.player.y - 60, PALETTE.cyanSoft, 12, 200, 2.4);
  sparkBurst(s, s.player.x - 18, s.player.y - 70, PALETTE.gold, 6, 150, 2);
}
export function startShotRush() {
  startShot('rush', 2);
  const s = shotState;
  const def = WAVES[2];
  s.wave = 3;
  s.elapsed = 30;
  s.stormLeft = RUN_SECONDS - 30;
  s.mult = 8;
  s.chain = 7;
  s.chainTime = 0;
  s.maxMult = 8;
  s.overdrive = 1.4;
  s.overdriveArmed = false;
  s.comets = 4;
  s.score = 4 * 120 * 8;
  s.quotaMet = s.score >= s.wave * 700;
  s.player.x = FIELD.width / 2;
  s.player.y = 530;
  s.player.alive = true;
  s.player.invuln = 0;
  s.banner = { title: def.label, sub: def.sub, tone: def.tone, age: 0, life: 2.7 };
  s.storm = false;
  s.shower = { left: 6, clock: 0 };
  for (let i = 0; i < 3; i += 1) {
    spawnShotComet(s);
    const c = s.pickups[s.pickups.length - 1];
    c.x = 90 + s.rng() * (FIELD.width - 180);
    c.y = 150 + s.rng() * 500;
    c.baseX = c.x;
  }
  for (let i = 0; i < 4; i += 1) spawnHazardShot(s, def);
  sparkBurst(s, s.player.x, s.player.y - 60, PALETTE.gold, 14, 220, 2.6);
  addRing(s, s.player.x, s.player.y - 50, 6, 400, 0.5, PALETTE.gold, 3);
  floatText(s, s.player.x, s.player.y - 44, 'OVERDRIVE ×8', PALETTE.gold, 22, 1.0, 900);
}
export function startShotOver() {
  startShot('over', 3);
  const s = shotState;
  s.mode = 'over';
  s.over = true;
  s.lives = 0;
  s.victory = false;
  s.player.alive = false;
  s.player.invuln = 0;
  s.wave = 6;
  s.elapsed = 67;
  s.stormLeft = 0;
  s.comets = 9;
  s.score = 9 * 120 * 4;
  s.mult = 4;
  s.chain = 3;
  s.deathReason = 'STORM TIMER EXPIRED — 9/12 COMETS BANKED';
  s.hitReason = '';
  s.hitReasonTime = 0;
  s.hitFlash = 1;
  s.banner = null;
  s.shower = null;
  s.overdrive = 0;
}
export function startShotSurge() {
  startShot('surge', 4);
  const s = shotState;
  const def = WAVES[7];
  s.wave = 8;
  s.elapsed = 76;
  s.stormLeft = RUN_SECONDS - 76;
  s.comets = 5;
  s.score = 5 * 120 * 3;
  s.mult = 3;
  s.chain = 2;
  s.chainTime = 0;
  s.maxMult = 3;
  s.quotaMet = s.score >= s.wave * 700;
  s.player.x = FIELD.width / 2;
  s.player.y = 530;
  s.player.alive = true;
  s.player.invuln = 0;
  s.banner = { title: def.label, sub: def.sub, tone: def.tone, age: 0, life: 2.7 };
  s.storm = false;
  s.shower = null;
  s.overdrive = 0;
  s.overdriveArmed = true;
  for (let i = 0; i < 12; i += 1) {
    spawnHazardShot(s, def);
    const h = s.hazards[s.hazards.length - 1];
    h.x = 90 + s.rng() * (FIELD.width - 180);
    h.y = 150 + s.rng() * 500;
  }
  sparkBurst(s, s.player.x + 60, s.player.y - 40, PALETTE.orange, 10, 180, 2.4);
}

export function stepShot() { advanceShot(); }

export function getShotState() { return { ...shotState }; }

export function waveAt(elapsed) {
  let current = WAVES[0];
  for (let i = 0; i < WAVES.length; i += 1) {
    if (elapsed >= WAVES[i].at) current = WAVES[i];
    else break;
  }
  return current;
}