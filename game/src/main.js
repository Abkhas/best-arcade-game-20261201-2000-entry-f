// CLOCKWORK DASH — main.js
// Boot + 60fps loop + screens (play / decision / gameover).
// If the URL carries ?shot=cover|decision|gameover|brassstorm, the page
// stages that screenshot deterministically instead of starting live play.

import { W, H, SAVE } from './config.js';
import { createWorld, step } from './world.js';
import { createInput, attachInput, pressed } from './input.js';
import { drawScene } from './render.js';
import { paintShot } from './shots.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  paintShot(canvas, shot);
} else {
  startLive();
}

function startLive() {
  const input = createInput();
  attachInput(input, canvas);
  const audio = createAudio();
  let w = createWorld(Date.now() % 100000, { wave: 1 });
  let last = performance.now();
  let windSoundT = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Instant restart.
    if (pressed(input, 'restart')) {
      w = createWorld((Date.now() % 100000) + 1, { wave: 1 });
    }
    if (pressed(input, 'pause')) w.paused = !w.paused;

    // Decision screen: 1/2/3 picks a card, then the next wave starts.
    if (w.screen === 'decision') {
      const pick = pressed(input, 'restart') ? 0 : null;
      if (w._pickKey) { /* keys 1-3 handled below via keydown */ }
      drawScene(ctx, w, 'decision', w.t);
      requestAnimationFrame(frame);
      return;
    }

    // Sounds on state edges.
    const wasWinding = w.player.winding;
    const wasDashing = w.player.dashing;
    step(w, input, dt);
    if (w.player.winding && !wasWinding) audio.wind();
    if (w.player.dashing && !wasDashing) audio.dash();
    if (w.boss.state === 'SLAM' && w.boss.stateT < dt) audio.slam();
    if (w.player.overwind) audio.overwind();

    // Wave clear -> decision screen; game over -> game-over screen.
    if (w.screen === 'decision') { drawScene(ctx, w, 'decision', w.t); }
    else if (w.screen === 'gameover') { drawScene(ctx, w, 'gameover', w.t); }
    else { drawScene(ctx, w, 'cover', w.t); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Number keys pick a card on the decision screen.
  window.addEventListener('keydown', (e) => {
    if (w.screen !== 'decision') return;
    if (!['Digit1', 'Digit2', 'Digit3'].includes(e.code)) return;
    const n = Number(e.code.slice(-1));
    const w2 = createWorld((Date.now() % 100000) + n, { wave: Math.min(9, w.wave + 1), score: w.score, best: Math.max(w.best, w.score), runs: w.runs, lives: w.lives, gear: w.gear, spring: 100 });
    if (n === 1) w2.springMax = 120;
    if (n === 2) w2.gear = Math.min(9, w2.gear + 1);
    if (n === 3) w2._fastWind = true;
    w = w2;
  });
}
