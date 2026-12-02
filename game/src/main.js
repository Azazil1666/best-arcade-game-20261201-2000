/**
 * COMET RUSH — game entry: boot, fixed-timestep loop, wiring.
 * Calls updateWorld each frame, then renderCanvas.
 * HTML page (index.html) loads this script as a module.
 */

import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { updateWorld } from './world.js';
import { renderCanvas } from './render.js';
import { createState, resetRun } from './state.js';
import { createRandom } from './random.js';
import * as shots from './shots.js';

const DT = 1 / 60;

let state = null;
let audioCtx = null;
let inputCtrl = null;
let lastTime = 0;
let animId = null;
let seed = 0;
let shotActive = false;

function boot() {
  // Determine seed from URL query params, fall back to random
  const url = new URL(window.location.href);
  const seedParam = url.searchParams.get('seed');
  seed = seedParam !== null ? Number(seedParam) : (Math.random() * 0x10000000 >>> 0);

  // Determine shot scene from URL query param
  const shot = url.searchParams.get('shot');

  state = createState(seed);

  const startFn = shot && shots[`startShot${shot.charAt(0).toUpperCase() + shot.slice(1)}`];
  if (startFn) {
    startFn();
    shotActive = true;
  } else {
    state.mode = 'title';
  }

  audioCtx = createAudio();
  inputCtrl = createInput(document);

  // Unlock audio on first user interaction
  document.addEventListener('click', () => audioCtx.unlock(), { once: true });
  document.addEventListener('keydown', () => audioCtx.unlock(), { once: true });

  lastTime = performance.now();
  animate(lastTime);
}

function animate(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  if (shotActive) {
    shots.stepShot();
    renderCanvas(shots.getShotState(), inputCtrl);
  } else {
    if (state.mode === 'title') {
      // Title screen: press any key or click to start
      const actions = inputCtrl.takeActions();
      if (actions & 1 /* ACTION_CONFIRM */) {
        startRun(state);
      }
    } else if (state.mode === 'play' || state.mode === 'over' || state.mode === 'victory') {
      updateWorld(state, DT, inputCtrl);
    }

    renderCanvas(state, inputCtrl);
  }

  // Handle restart on R key (same frame, one-shot)
  const actions = inputCtrl.takeActions();
  if (actions & 2 /* ACTION_RESTART */) {
    startRun(state);
  }

  // loop
  animId = requestAnimationFrame(animate);
}

function startRun(st) {
  resetRun(state);
  state.mode = 'play';
  if (audioCtx && audioCtx.unlock) audioCtx.unlock();
}

document.addEventListener('DOMContentLoaded', boot);