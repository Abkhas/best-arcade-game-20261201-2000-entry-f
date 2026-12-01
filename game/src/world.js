// CLOCKWORK DASH — world.js
// Pure game state + rules. No DOM, no canvas, no Date — so the same file
// runs in node for the sim test and in the browser for live play.
// Deterministic: same seed + same input sequence = same world.
//
// The rule in one line: HOLD W to wind the spring (TICK slows), RELEASE
// to DASH (speed = multiplier). Stop on a spinning gear and you die.

import { W, H, SAVE, WAVES, PLAYER, BOSS } from './config.js';
import { mulberry32, range, int } from './random.js';

export function createWorld(seed = 8, opts = {}) {
  const rng = mulberry32(seed);
  const w = {
    seed, rng,
    t: 0,                       // elapsed seconds (fixed 0 in staged shots)
    screen: opts.screen || 'play',
    wave: opts.wave ?? 1,
    waveDef: WAVES[(opts.wave ?? 1) - 1],
    waveTime: opts.timer ?? WAVES[(opts.wave ?? 1) - 1].length,
    score: opts.score ?? 0,
    best: opts.best ?? SAVE.best,
    runs: opts.runs ?? SAVE.runs,
    lives: opts.lives ?? 3,
    gear: opts.gear ?? 0,      // GEAR resource
    gearEaten: 0,               // small gears eaten since last GEAR +1
    spring: opts.spring ?? 100,
    springMax: 100,
    chain: 0,                   // dash chain -> multiplier
    mult: 1,
    overwinds: 0,
    gearsEatenTotal: 0,
    mitesDodged: 0,
    bossSlain: false,
    boss: { state: 'TICK', stateT: 0, hp: SAVE.bossHp, hpMax: BOSS.hpMax, slams: 0 },
    player: {
      x: PLAYER.x, y: PLAYER.lanes[1], lane: 1,
      vx: 0, vy: 0,
      winding: false, dashing: false, dashT: 0, dashDir: 1,
      stallT: 0, overwind: false, dead: false,
    },
    gears: [],      // small collectible gears {x,y,r,spin,eaten}
    hazards: [],    // big spinning gears {x,y,r,spin,dir}
    mites: [],      // rust mites {x,y,leg,spread}
    floats: [],     // floating texts {x,y,text,life,color}
    particles: [],
    bossGears: [],  // gears dropped by a SLAM
    death: null,    // {cause, detail} when the run ends
    waveClear: false,
    paused: false,
    shake: 0,
  };
  spawnField(w, rng);
  return w;
}

function spawnField(w, rng) {
  // Small gears to eat, spread along the street.
  for (let i = 0; i < 14; i++) {
    w.gears.push({ x: range(rng, 500, W - 60), y: PLAYER.lanes[int(rng, 0, 2)] + range(rng, -24, 24), r: range(rng, 12, 18), spin: range(rng, 0, 6.28), eaten: false });
  }
  // Big spinning gears — the lethal ones. Never on the player's lane at spawn.
  for (let i = 0; i < 5; i++) {
    w.hazards.push({ x: range(rng, 620, W - 80), y: PLAYER.lanes[int(rng, 0, 2)], r: range(rng, 34, 52), spin: range(rng, 0, 6.28), dir: rng() > 0.5 ? 1 : -1 });
  }
  // Rust mites, crawling in from the left.
  const n = w.waveDef.miteCount;
  for (let i = 0; i < n; i++) {
    w.mites.push({ x: range(rng, 40, 220), y: range(rng, 240, 620), leg: range(rng, 0, 6.28), spread: range(rng, 0.2, 0.6) });
  }
}

// --- input shape: {left,right,up,down,wind,oil,overwind,restart,pause} ---
export function step(w, input, dt) {
  if (w.paused || w.death || w.screen !== 'play') return w;
  w.t += dt;
  const p = w.player;
  const def = w.waveDef;

  // Wave timer.
  w.waveTime -= dt;
  if (w.waveTime <= 0) { w.waveTime = 0; w.waveClear = true; w.screen = 'decision'; return w; }

  // Boss state machine: TICK -> GRIND -> SLAM -> TICK ...
  const b = w.boss;
  b.stateT += dt;
  const dur = BOSS.durations[b.state];
  if (b.stateT >= dur) {
    b.stateT = 0;
    const next = BOSS.states[(BOSS.states.indexOf(b.state) + 1) % 3];
    b.state = next;
    if (next === 'SLAM') {
      b.slams++;
      for (let i = 0; i < 3; i++) {
        w.bossGears.push({ x: 500 + i * 220, y: 200, r: 30, vy: 260, spin: 0 });
      }
      w.shake = 0.35;
      addFloat(w, 640, 150, 'THE KING SLAMS!', '#d23b1e');
    }
  }
  // SLAM gears fall; a dash through one during SLAM hurts the boss.
  for (const g of w.bossGears) { g.y += g.vy * dt; g.spin += dt * 4; }
  w.bossGears = w.bossGears.filter(g => g.y < H + 60);

  // Stall (spring empty): frozen, then a partial refill.
  if (p.stallT > 0) {
    p.stallT -= dt;
    if (p.stallT <= 0) { w.spring = 20; addFloat(w, p.x, p.y - 60, 'SPRING +20', '#ffd94a'); }
    return w;
  }

  // WIND: hold W — TICK slows to a crawl, spring fills, nearby gears spin faster.
  const winding = !!input.wind && !p.dashing;
  p.winding = winding;
  if (winding) {
    w.spring = Math.min(w.springMax, w.spring + PLAYER.windRate * dt);
    p.vx = PLAYER.baseSpeed * PLAYER.windSlow * p.dashDir;
    for (const h of w.hazards) h.spin += dt * 3 * def.gearSpeed;
  }

  // DASH: release W after winding — speed = spring, multiplier = chain.
  if (!input.wind && p.windingPrev && !p.dashing && w.spring > 0) {
    p.dashing = true; p.dashT = PLAYER.dashTime;
    p.overwind = false;
    w.spring = Math.max(0, w.spring - PLAYER.dashCost);
    const speed = PLAYER.dashBase + w.spring * PLAYER.dashPerSpring;
    p.vx = speed * p.dashDir;
    addFloat(w, p.x + 40, p.y - 50, 'DASH! +' + Math.round(speed / 10), '#ffd94a');
    if (w.spring <= 0) { p.stallT = PLAYER.stallTime; addFloat(w, p.x, p.y - 80, 'SPRING GONE!', '#d23b1e'); }
  }
  p.windingPrev = !!input.wind;

  // OVERWIND: X while spring >= 80% — mega-dash x16, then the spring breaks.
  if (input.overwind && !p.dashing && w.spring >= PLAYER.overwindMin) {
    p.dashing = true; p.dashT = PLAYER.dashTime * 1.6; p.overwind = true;
    w.overwinds++;
    w.mult = PLAYER.overwindMult;
    p.vx = (PLAYER.dashBase + 100 * PLAYER.dashPerSpring) * p.dashDir;
    w.spring = 0;
    p.stallT = PLAYER.stallTime;
    addFloat(w, p.x, p.y - 70, 'OVERWIND ×16!', '#d23b1e');
  }

  // OIL: O spends 1 GEAR — clears the gear wall ahead (shortcut).
  if (input.oil && w.gear > 0 && !w.oilUsed) {
    w.gear--; w.oilUsed = true;
    w.hazards = w.hazards.filter(h => h.x < p.x + 100 || h.x > p.x + 500);
    addFloat(w, p.x + 120, p.y - 60, 'OIL — GATE OPEN', '#f2c14e');
  }
  if (!input.oil) w.oilUsed = false;

  // Steering: arrows switch lanes and nudge the run direction.
  if (input.up && p.lane > 0) { p.lane--; p.y = PLAYER.lanes[p.lane]; }
  if (input.down && p.lane < 2) { p.lane++; p.y = PLAYER.lanes[p.lane]; }
  if (input.left) p.dashDir = -1;
  if (input.right) p.dashDir = 1;

  // Dash timer + movement.
  if (p.dashing) {
    p.dashT -= dt;
    if (p.dashT <= 0) { p.dashing = false; p.overwind = false; p.vx = PLAYER.baseSpeed * p.dashDir; }
  } else if (!winding) {
    p.vx = PLAYER.baseSpeed * p.dashDir;
  }
  p.x += p.vx * dt;
  // Wrap around the street (endless run) — keeps the sim bounded.
  if (p.x > W + 60) { p.x = -40; }
  if (p.x < -60) { p.x = W + 40; }

  // Gears drift left with the world and spin.
  const worldSpeed = (p.dashing ? 260 : 120) * def.gearSpeed;
  for (const g of w.gears) { g.x -= worldSpeed * dt * 0.4; g.spin += dt * 2; if (g.x < -40) { g.x = W + 30; g.y = PLAYER.lanes[int(w.rng, 0, 2)]; g.eaten = false; } }
  for (const h of w.hazards) { h.x -= worldSpeed * dt * 0.25; h.spin += dt * 1.5 * h.dir * def.gearSpeed; if (h.x < -80) { h.x = W + 60; h.y = PLAYER.lanes[int(w.rng, 0, 2)]; } }

  // Mites crawl toward TICK.
  for (const m of w.mites) {
    const dx = p.x - m.x, dy = p.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    m.x += (dx / d) * 34 * dt * m.spread * 3;
    m.y += (dy / d) * 34 * dt * m.spread * 3;
    m.leg += dt * 8;
  }

  // Eating small gears (only while dashing — a walk-through does not count).
  for (const g of w.gears) {
    if (g.eaten) continue;
    if (Math.hypot(g.x - p.x, g.y - p.y) < g.r + 26) {
      if (p.dashing) {
        g.eaten = true;
        w.chain = Math.min(8, w.chain + 1);
        w.mult = p.overwind ? PLAYER.overwindMult : Math.max(1, w.chain);
        const pts = PLAYER.gearScore * w.mult;
        w.score += pts;
        w.gearsEatenTotal++;
        w.gearEaten++;
        w.spring = Math.min(w.springMax, w.spring + PLAYER.gearSpring);
        addFloat(w, g.x, g.y - 24, '+' + pts, '#ffd94a');
        if (w.gearEaten >= PLAYER.gearsPerGear) {
          w.gearEaten = 0;
          w.gear = Math.min(SAVE.gearMax, w.gear + 1);
          addFloat(w, g.x, g.y - 48, 'GEAR +1', '#f2c14e');
        }
      }
    }
  }
  // Dash through a SLAM gear hurts the boss.
  for (const g of w.bossGears) {
    if (p.dashing && Math.hypot(g.x - p.x, g.y - p.y) < g.r + 26) {
      g.y = H + 100; // consumed
      w.boss.hp = Math.max(0, w.boss.hp - 1);
      w.score += 200 * w.mult;
      addFloat(w, g.x, g.y - 30, 'KING −1 HP', '#d23b1e');
      if (w.boss.hp === 0 && !w.bossSlain) {
        w.bossSlain = true;
        w.score += 1000;
        addFloat(w, 640, 200, 'BOSS SLAIN!', '#ffd94a');
      }
    }
  }

  // Chain decays when the dash ends without a gear.
  if (!p.dashing && w.chain > 0 && w.t % 1 < dt) { w.chain = Math.max(0, w.chain - 1); w.mult = Math.max(1, w.chain); }

  // Death 1 — stopped on a spinning gear (not dashing, overlapping a hazard).
  for (const h of w.hazards) {
    if (Math.hypot(h.x - p.x, h.y - p.y) < h.r + 20) {
      if (!p.dashing) return die(w, 'GEAR CRUSH', 'YOU STOPPED ON A SPINNING GEAR');
      // Dashing into a big gear still hurts: it is too big to smash.
      return die(w, 'GEAR CRUSH', 'YOU DASHED INTO A SPINNING GEAR');
    }
  }
  // Death 2 — stalled on a gear with an empty spring.
  if (p.stallT > 0) {
    for (const h of w.hazards) {
      if (Math.hypot(h.x - p.x, h.y - p.y) < h.r + 20) {
        return die(w, 'SPRING GONE', 'YOU DASHED WITHOUT WINDING');
      }
    }
  }
  // Death 3 — mites swarm (touch while not dashing).
  for (const m of w.mites) {
    if (Math.hypot(m.x - p.x, m.y - p.y) < 24 && !p.dashing) {
      w.lives--;
      w.mitesDodged++;
      m.x = 60; m.y = 200 + w.mitesDodged * 40;
      addFloat(w, p.x, p.y - 60, 'MITES! −1 LIFE', '#d23b1e');
      if (w.lives <= 0) return die(w, 'MITES SWARMED YOU', '7m WAS TOO CLOSE');
      break;
    }
  }

  // Floating texts + particles age.
  for (const f of w.floats) { f.y -= 30 * dt; f.life -= dt; }
  w.floats = w.floats.filter(f => f.life > 0);
  w.shake = Math.max(0, w.shake - dt);
  return w;
}

function die(w, cause, detail) {
  w.death = { cause, detail };
  w.screen = 'gameover';
  w.player.dead = true;
  w.lives = Math.max(0, w.lives - 1);
  return w;
}

function addFloat(w, x, y, text, color) {
  w.floats.push({ x, y, text, life: 1.2, color });
}

export function fmtScore(n) { return n.toLocaleString('en-US'); }
export function fmtTime(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
}

// Proof rows for the game-over screen (must sum to the final score in the sim).
export function proofRows(w) {
  return [
    ['GEARS EATEN', String(w.gearsEatenTotal)],
    ['MAX DASH', '×' + Math.max(1, w.chain)],
    ['BOSS SLAIN', w.bossSlain ? 'THE CLOCKWORK KING' : 'NO — HP ' + w.boss.hp + '/' + w.boss.hpMax],
    ['WAVES', w.wave + '/9'],
    ['MITES DODGED', String(w.mitesDodged)],
    ['OVERWINDS', String(w.overwinds)],
  ];
}
