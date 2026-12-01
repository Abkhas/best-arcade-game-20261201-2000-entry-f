// CLOCKWORK DASH — config.js
// Every number that tunes the game lives here, so the rules can be read
// in one place: field size, player, gears, mites, boss, waves, save state.
// Nothing here is copied from another entry; the save-state numbers were
// chosen fresh for this entry (wave 8, score 18,940, runs 12, timer 0:58).

export const W = 1280;
export const H = 720;

// The one save state every screenshot shares (wave 8 of 9).
export const SAVE = {
  wave: 8,
  wavesTotal: 9,
  score: 18940,
  best: 18940,
  runs: 12,
  lives: 3,
  gear: 6,          // GEAR resource (oil costs 1)
  gearMax: 9,
  spring: 58,       // SPRING % (vital 4 — drains with every dash)
  timer: 58,        // wave timer, seconds left
  chain: 8,         // dash chain = current multiplier x8
  bossHp: 5,        // THE CLOCKWORK KING HP 5/7
  bossHpMax: 7,
  mites: 6,         // RUST MITES swarming
  miteDist: 7,      // metres away
};

export const WAVES = [
  { n: 1, name: 'FIRST TICK',   gearRate: 0.5, miteCount: 0, gearSpeed: 0.5, length: 60 },
  { n: 2, name: 'GEAR RAIN',    gearRate: 0.8, miteCount: 2, gearSpeed: 0.7, length: 60 },
  { n: 3, name: 'THE KING',     gearRate: 0.7, miteCount: 2, gearSpeed: 0.8, length: 70, boss: true },
  { n: 4, name: 'DOUBLE TIME',  gearRate: 1.0, miteCount: 3, gearSpeed: 1.4, length: 60 },
  { n: 5, name: 'THE WALL',     gearRate: 1.2, miteCount: 3, gearSpeed: 1.0, length: 65, wall: true },
  { n: 6, name: 'RUST STORM',   gearRate: 0.9, miteCount: 6, gearSpeed: 1.1, length: 60 },
  { n: 7, name: 'BRASS STORM',  gearRate: 1.5, miteCount: 5, gearSpeed: 1.3, length: 65 },
  { n: 8, name: 'THE KING RETURNS', gearRate: 1.1, miteCount: 6, gearSpeed: 1.5, length: 70, boss: true },
  { n: 9, name: 'HIGH NOON',    gearRate: 1.6, miteCount: 8, gearSpeed: 1.8, length: 75 },
];

export const PLAYER = {
  x: 300, y: 430,           // staged cover position (lanes: 300 / 430 / 560)
  lanes: [300, 430, 560],
  baseSpeed: 150,           // px/s auto-run to the right
  windRate: 22,             // spring % gained per second while holding W
  windSlow: 0.35,           // speed factor while winding (slows to a crawl)
  dashCost: 12,             // spring % spent per dash
  dashBase: 260,            // px/s dash speed at spring 0
  dashPerSpring: 6,         // extra px/s per spring %
  dashTime: 0.55,           // seconds of dash
  gearScore: 10,            // base score per small gear eaten
  gearSpring: 3,            // spring % refilled per gear eaten
  gearsPerGear: 10,         // every 10th gear eaten -> GEAR +1
  stallTime: 3,             // seconds frozen when spring hits 0
  overwindMin: 80,          // spring % needed to attempt OVERWIND
  overwindMult: 16,
};

export const BOSS = {
  // State machine: TICK (wind window) -> GRIND (fast, opposite) -> SLAM (3 gears drop)
  states: ['TICK', 'GRIND', 'SLAM'],
  durations: { TICK: 6, GRIND: 5, SLAM: 2 },
  hpMax: 7,
  name: 'THE CLOCKWORK KING',
};

export const RULE_10S = 'HOLD TO WIND — RELEASE TO DASH. FASTER IS BRIGHTER. DON’T STOP ON A GEAR.';
export const GOAL_TEXT = 'REACH 18,940 — BEAT YOUR BEST';

export const PALETTE = {
  skyTop: '#ffe3a1',
  skyMid: '#ffb877',
  skyLow: '#ff8f5e',
  sun: '#fff3c4',
  brass: '#c98f2e',
  brassLight: '#f2c14e',
  brassDark: '#7a5212',
  rust: '#8a3b1d',
  rustDark: '#5c2410',
  copper: '#b4622d',
  ink: '#2b1a08',
  cream: '#fff6dd',
  gold: '#ffd94a',
  red: '#d23b1e',
};

// Decision cards shown on the cover (right edge) and as PICK-1-OF-3.
export const DECISIONS = [
  { key: 'W', name: 'WIND', cost: 'HOLD W', effect: 'WIND LONGER — DASH ×16, BUT THE SPRING MAY SNAP' },
  { key: 'O', name: 'OIL', cost: '1 GEAR', effect: 'OIL THE GATE — SHORTCUT OPENS, SCORE LOST' },
  { key: 'X', name: 'OVERWIND', cost: 'SPRING ≥80%', effect: 'MEGA-DASH ×16 — SPRING BREAKS, −1 LIFE' },
];

export const PICKS = [
  { name: 'LONGER SPRING', cost: 'FREE', effect: 'SPRING MAX +20% — DASH FARTHER EVERY WAVE', bonus: 'SET 2/3 → +1 GEAR' },
  { name: '+1 GEAR', cost: 'FREE', effect: 'OIL READY — ONE FREE SHORTCUT NEXT WAVE', bonus: 'SET 2/3 → +10% SPRING' },
  { name: 'FASTER WIND', cost: 'FREE', effect: 'WIND 2× FASTER — LESS TIME SLOW, MORE TIME DASHING', bonus: 'SET 3/3 → MEGA-DASH ×16' },
];
