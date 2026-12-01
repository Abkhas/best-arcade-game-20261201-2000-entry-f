// CLOCKWORK DASH — shots.js
// Stages the four screenshots from one save state, deterministically:
// same seed + fixed t=0 -> the same pixels every render (cover-freeze).
// The live game never uses this file's numbers; they are the staged
// save state WAVE 8 · SCORE 18,940 · BEST 18,940 · RUNS 12 · LIVES 3
// · GEAR 6 · SPRING 58% · timer 0:58.

import { createWorld } from './world.js';
import { drawScene, drawTick, drawGear } from './render.js';
import { SAVE, PLAYER } from './config.js';

function baseStaged() {
  const w = createWorld(8, { wave: SAVE.wave, score: SAVE.score, best: SAVE.best, runs: SAVE.runs, lives: SAVE.lives, gear: SAVE.gear, spring: SAVE.spring, timer: SAVE.timer });
  w.waveTime = SAVE.timer;
  w.chain = SAVE.chain;
  w.mult = SAVE.chain;
  w.boss.hp = SAVE.bossHp;
  w.gearsEatenTotal = 47;
  w.mitesDodged = 11;
  w.overwinds = 2;
  return w;
}

export function stageShot(mode) {
  if (mode === 'cover') {
    const w = baseStaged();
    w.boss.state = 'SLAM';           // headline: THE KING SLAMS!
    w.boss.stateT = 0.4;
    w.player.x = 300; w.player.y = 430; w.player.lane = 1;
    w.player.dashing = true; w.player.dashT = 0.3; w.player.dashDir = 1;
    w.floats = [
      { x: 442, y: 344, text: 'DASH! +90', life: 1.2, color: '#ffd94a' },
      { x: 560, y: 322, text: 'GEAR +1', life: 1.2, color: '#f2c14e' },
    ];
    // One gear marked eaten where the GEAR +1 float sits.
    if (w.gears[0]) { w.gears[0].x = 560; w.gears[0].y = 348; w.gears[0].eaten = true; }
    return { w, mode: 'cover' };
  }
  if (mode === 'brassstorm') {
    const w = baseStaged();
    w.boss.state = 'GRIND';
    w.boss.stateT = 2.0;
    w.player.x = 620; w.player.y = 430; w.player.lane = 1;
    w.player.dashing = true; w.player.dashT = 0.4; w.player.dashDir = 1;
    w.floats = [{ x: 712, y: 372, text: 'DASH! +90', life: 1.2, color: '#ffd94a' }];
    // Storm: many small gears raining across the sky + street.
    for (let i = 0; i < 16; i++) {
      w.gears.push({ x: 90 + i * 72, y: 120 + (i % 4) * 70, r: 12 + (i % 3) * 4, spin: i * 0.7, eaten: false });
    }
    return { w, mode: 'brassstorm' };
  }
  if (mode === 'decision') {
    const w = baseStaged();
    w.screen = 'decision';
    return { w, mode: 'decision' };
  }
  // gameover
  const w = baseStaged();
  w.screen = 'gameover';
  w.death = { cause: 'GEAR CRUSH', detail: 'YOU STOPPED ON A SPINNING GEAR' };
  w.bossSlain = true;                // slain earlier in the run, then crushed
  w.player.dead = true;
  return { w, mode: 'gameover' };
}

export function paintShot(canvas, mode) {
  const ctx = canvas.getContext('2d');
  const { w, mode: m } = stageShot(mode);
  // Paint twice (font settle) — the second paint is the frame captured.
  drawScene(ctx, w, m, 0);
  drawScene(ctx, w, m, 0);
  window.__shotReady = true;
  return w;
}
