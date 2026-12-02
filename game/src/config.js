// COMET RUSH — every tuning number, wave and colour in one place. The game is drawn on a fixed
// 1280x720 logical field and scaled to the window, so no rule depends on the screen size.
// The loop: graze asteroids to raise RISK (x1..x8), bank comets at that multiplier, and collect
// 12 comets before the 90-second storm timer runs out.

export const FIELD = { width: 1280, height: 720, top: 112, bottom: 684 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const RUN_SECONDS = 90;
export const COMETS_TO_WIN = 12;
export const LIVES = 3;
export const MAX_MULT = 8;
export const QUOTA_PER_WAVE = 700;

export const PLAYER = {
  startX: 640,
  startY: 530,
  hitRadius: 16,
  keySpeed: 700,
  mouseSpeed: 1180,
  minX: 54,
  maxX: 1226,
  minY: 236,
  maxY: 646,
  invulnTime: 1.7,
  tilt: 0.011,
};

/** A graze adds a chain link; a hit clears the chain, and an idle chain cools one link at a time. */
export const GRAZE = { reach: 46, hold: 5.0, cool: 5.0, points: 12 };

export const SCORE = { comet: 120, quota: 350, timeBonus: 50 };

export const COMET = {
  radius: 16,
  interval: 2.35,
  jitter: 0.95,
  fall: 118,
  grab: 34,
  magnet: 118,
  magnetSpeed: 300,
  bankHold: 0.45,
};

export const HAZARD = {
  minR: 13,
  maxR: 35,
  spawnY: -70,
  cullY: 790,
  pairChance: 0.22,
  shardChance: 0.16,
  jitter: 0.18,
};

/**
 * Ten waves, each opening at `at` seconds on the run clock. They get shorter and denser as the
 * storm timer drains: wave 8 is ASTEROID SURGE, wave 10 (84s) is the storm.
 */
export const WAVES = [
  { wave: 1, at: 0, speed: 155, interval: 1.15, label: 'DEBRIS DRIFT', sub: 'GRAZE HAZARDS · RAISE THE RISK', tone: 'cyan' },
  { wave: 2, at: 15, speed: 172, interval: 1.03, label: 'DEBRIS DRIFT', sub: 'MORE ROCKS · HOLD THE CHAIN', tone: 'cyan' },
  { wave: 3, at: 30, speed: 188, interval: 0.93, label: 'COMET RUSH', sub: 'COMET SHOWER — BANK THEM ALL', tone: 'gold', shower: 7 },
  { wave: 4, at: 45, speed: 204, interval: 0.85, label: 'DENSITY RISING', sub: 'WAVE 4 · TIGHTER DEBRIS', tone: 'cyan' },
  { wave: 5, at: 59, speed: 222, interval: 0.77, label: 'NEAR-MISS TERRITORY', sub: 'THE MULTIPLIER IS THE GAME', tone: 'cyan' },
  { wave: 6, at: 67, speed: 240, interval: 0.69, label: 'COMET RUSH', sub: 'COMET SHOWER — BANK THEM ALL', tone: 'gold', shower: 8 },
  { wave: 7, at: 72, speed: 258, interval: 0.62, label: 'DENSITY RISING', sub: 'WAVE 7 · NOWHERE TO HIDE', tone: 'cyan' },
  { wave: 8, at: 76, speed: 282, interval: 0.55, label: 'ASTEROID SURGE', sub: 'WAVE 8 · HEAVY DEBRIS', tone: 'orange', surge: true },
  { wave: 9, at: 80, speed: 306, interval: 0.49, label: 'FINAL APPROACH', sub: 'WAVE 9 · STORM BREWING', tone: 'orange' },
  { wave: 10, at: 84, speed: 338, interval: 0.42, label: 'THE STORM', sub: 'FINAL SECONDS · HOLD ON', tone: 'red', storm: true },
];

export const PALETTE = {
  backdrop0: '#070a24',
  backdrop1: '#0f1140',
  backdrop2: '#1a1048',
  ink: '#05071e',
  panel: 'rgba(8, 11, 38, 0.80)',
  panelStrong: 'rgba(6, 8, 30, 0.93)',
  line: 'rgba(90, 190, 255, 0.28)',
  lineHot: 'rgba(120, 235, 255, 0.75)',
  white: '#f5f9ff',
  cyan: '#39e7ff',
  cyanSoft: '#9bf6ff',
  gold: '#ffc94a',
  goldSoft: '#ffeaa0',
  orange: '#ff8a3d',
  red: '#ff4d5e',
  redSoft: '#ff9aa4',
  muted: '#8fa2c8',
  hull: '#f5f9ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'comet-rush.best';
