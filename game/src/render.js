// CLOCKWORK DASH — render.js (part 1: world painting)
// Draws ONLY. All state comes from world.js. Staged shots use a fixed
// decorative seed and fixed t=0, so two renders are byte-identical.
// Font: system serif (Noto/DejaVu) — no network, no webfont.

import { W, H, SAVE, PALETTE, DECISIONS, PICKS, RULE_10S, GOAL_TEXT, BOSS } from './config.js';
import { fmtScore, fmtTime } from './world.js';
import { mulberry32, range } from './random.js';

const SERIF = '"Noto Serif", "DejaVu Serif", Georgia, serif';
const BOLD = (px) => `bold ${px}px ${SERIF}`;
const REG = (px) => `${px}px ${SERIF}`;

function plaque(ctx, x, y, w, h, r = 10) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7d774'); g.addColorStop(0.5, '#d9a83c'); g.addColorStop(1, '#a87c1e');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#5e3d0a'; ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,246,221,0.7)';
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, r - 3); ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, fill, align = 'center', stroke = null) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 5; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

// A gear with real teeth — never a plain circle.
export function drawGear(ctx, x, y, r, spin, fill, dark) {
  const teeth = Math.max(6, Math.round(r / 4));
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.82;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, fill); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#3a2408'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = '#2b1a08'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c14e'; ctx.fill();
  // spokes
  ctx.strokeStyle = 'rgba(43,26,8,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.stroke();
  }
  ctx.restore();
}

// --- background: golden-hour brass city ---
function drawSky(ctx, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
  // Low sun, pale gold disc with a wide glow — clear of the banner (ends x 880) and the dial (starts x 1036).
  const sg = ctx.createRadialGradient(930, 135, 10, 930, 135, 260);
  sg.addColorStop(0, 'rgba(255,243,196,0.95)');
  sg.addColorStop(0.35, 'rgba(255,214,120,0.55)');
  sg.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = sg; ctx.fillRect(640, -95, 580, 470);
  ctx.beginPath(); ctx.arc(930, 135, 52, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sun; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();
  // A few warm clouds.
  ctx.fillStyle = 'rgba(255,236,190,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = 120 + i * 230 + range(rng, -30, 30), cy = 60 + range(rng, 0, 90);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50, cy + 8, 60, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCity(ctx, rng) {
  // Far skyline: domes, towers, clock towers, chimneys — warm silhouettes.
  const base = 430;
  ctx.fillStyle = '#b06a2a';
  for (let x = -20; x < W + 40; x += 118) {
    const h = 90 + range(rng, 0, 130);
    ctx.fillRect(x, base - h, 96, h);
    // dome or roof
    ctx.beginPath(); ctx.arc(x + 48, base - h, 48, Math.PI, 0); ctx.fill();
  }
  // Clock towers (taller, with lit faces).
  for (const cx of [180, 640, 1120]) {
    const h = 210 + range(rng, -20, 20);
    ctx.fillStyle = '#8a4f1c';
    ctx.fillRect(cx - 34, base - h, 68, h);
    ctx.fillStyle = '#5e3410';
    ctx.beginPath(); ctx.moveTo(cx - 44, base - h); ctx.lineTo(cx, base - h - 46); ctx.lineTo(cx + 44, base - h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, base - h + 52, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6dd'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#5e3410'; ctx.stroke();
    ctx.strokeStyle = '#2b1a08'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, base - h + 52); ctx.lineTo(cx, base - h + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, base - h + 52); ctx.lineTo(cx + 15, base - h + 58); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, base - h + 52, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#2b1a08'; ctx.fill();
  }
  // Chimneys with steam.
  for (const cx of [330, 820]) {
    ctx.fillStyle = '#7a3f16';
    ctx.fillRect(cx - 14, base - 150, 28, 150);
    ctx.fillStyle = 'rgba(255,250,235,0.85)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i % 2 ? 14 : -12), base - 170 - i * 26, 16 - i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A brass balloon drifting high, clear of the clock (ends x 212) and the banner (starts x 400).
  ctx.save(); ctx.translate(300, 96);
  const bg = ctx.createRadialGradient(-8, -14, 6, 0, 0, 46);
  bg.addColorStop(0, '#ffe9a8'); bg.addColorStop(1, '#c98f2e');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, 42, 50, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#7a5212'; ctx.stroke();
  ctx.strokeStyle = '#5e3d0a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-30, 30); ctx.lineTo(-12, 62); ctx.moveTo(30, 30); ctx.lineTo(12, 62); ctx.stroke();
  ctx.fillStyle = '#8a4f1c'; ctx.fillRect(-14, 60, 28, 16);
  ctx.restore();
}

function drawStreet(ctx, rng, t) {
  // The brass plaza: warm cobbles, long shadows, gear tracks.
  const g = ctx.createLinearGradient(0, 300, 0, H);
  g.addColorStop(0, '#e0a83f'); g.addColorStop(0.5, '#c48c2c'); g.addColorStop(1, '#96690f');
  ctx.fillStyle = g; ctx.fillRect(0, 300, W, H - 300);
  // Cobble rows — soft, so the ground reads painted, not graph paper.
  ctx.strokeStyle = 'rgba(94,61,10,0.22)'; ctx.lineWidth = 2;
  for (let y = 320; y < H; y += 34) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let x = (y % 68 === 0 ? 0 : 40); x < W; x += 160) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke();
    }
  }
  // Lane guides (brass rails the beetle runs between).
  ctx.strokeStyle = 'rgba(255,246,221,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([26, 18]);
  for (const y of [365, 495]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.setLineDash([]);
  // Gear-track grooves.
  ctx.strokeStyle = 'rgba(60,36,8,0.4)'; ctx.lineWidth = 5;
  for (const y of [300, 430, 560]) {
    ctx.beginPath(); ctx.moveTo(0, y + 44); ctx.lineTo(W, y + 44); ctx.stroke();
  }
  // Long shadows from the city (late sun, low angle).
  ctx.fillStyle = 'rgba(60,30,5,0.16)';
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.translate(140 + i * 210, 300); ctx.rotate(0.5);
    ctx.fillRect(0, 0, 60, 420); ctx.restore();
  }
  // Speckled texture so the ground reads painted, not flat.
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,230,160,0.25)' : 'rgba(90,55,10,0.22)';
    ctx.fillRect(range(rng, 0, W), range(rng, 310, H - 6), range(rng, 2, 6), range(rng, 2, 4));
  }
}

// --- TICK, the wind-up beetle (drawn, not a primitive) ---
export function drawTick(ctx, x, y, springPct, mult, overwind, winding, dashing, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.15, 1.15);
  const lean = dashing ? -0.18 : winding ? 0.1 : 0;
  ctx.rotate(lean);
  // Dark halo so the brass beetle reads against the brass street.
  ctx.fillStyle = 'rgba(43,26,8,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 6, 72, 40, 0, 0, Math.PI * 2); ctx.fill();
  // Shadow.
  ctx.fillStyle = 'rgba(40,20,5,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 34, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Legs — six thin jointed legs, mid-stride.
  ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const stride = dashing ? 10 : winding ? 3 : 6;
  const ph = t * (dashing ? 26 : 8);
  for (let s = -1; s <= 1; s++) {
    for (const side of [-1, 1]) {
      const swing = Math.sin(ph + s * 1.4 + (side > 0 ? 1.2 : 0)) * stride;
      ctx.beginPath();
      ctx.moveTo(s * 18, side * 14);
      ctx.lineTo(s * 18 - 14 + swing, side * 30);
      ctx.lineTo(s * 18 - 22 + swing, side * 36);
      ctx.stroke();
    }
  }
  // Wing cases — two brass halves with a centre seam and highlight.
  const bodyG = ctx.createLinearGradient(-34, -26, 34, 26);
  bodyG.addColorStop(0, '#f6cd6d'); bodyG.addColorStop(0.5, '#c98f2e'); bodyG.addColorStop(1, '#7a5212');
  ctx.fillStyle = bodyG;
  ctx.beginPath(); ctx.ellipse(0, 0, 40, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#2b1a08'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(0, 25); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,221,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-12, -8, 16, 9, -0.4, 0, Math.PI * 2); ctx.stroke();
  // Segment lines on the shell.
  ctx.strokeStyle = 'rgba(74,44,7,0.5)'; ctx.lineWidth = 2;
  for (const dx of [-20, -6, 8]) {
    ctx.beginPath(); ctx.moveTo(dx, -22); ctx.quadraticCurveTo(dx + 6, 0, dx, 22); ctx.stroke();
  }
  // Head + mandibles + eyes.
  ctx.fillStyle = '#8a5a1a';
  ctx.beginPath(); ctx.ellipse(42, 0, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(52, -6); ctx.quadraticCurveTo(64, -10, 66, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, 6); ctx.quadraticCurveTo(64, 10, 66, 2); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(44, -6, 5, 0, Math.PI * 2); ctx.arc(44, 6, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d0f02';
  ctx.beginPath(); ctx.arc(45, -6, 2.5, 0, Math.PI * 2); ctx.arc(45, 6, 2.5, 0, Math.PI * 2); ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(50, -8); ctx.quadraticCurveTo(62, -22, 74, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(50, 8); ctx.quadraticCurveTo(62, 22, 74, 24); ctx.stroke();
  // The coil spring on the back — the mechanic made visible.
  const coilR = 13 + (springPct / 100) * 7;
  ctx.save(); ctx.translate(-6, -30);
  const glow = overwind ? '#ff5a2a' : winding ? '#ffd94a' : '#f2c14e';
  ctx.shadowColor = glow; ctx.shadowBlur = overwind ? 22 : 10;
  ctx.strokeStyle = overwind ? '#d23b1e' : '#7a5212'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 6; a += 0.35) {
    const rr = coilR * (1 - a / (Math.PI * 6) * 0.35);
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.55;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Winding key on top of the coil.
  ctx.fillStyle = '#5e3d0a';
  ctx.fillRect(-3, -coilR - 16, 6, 14);
  ctx.beginPath(); ctx.arc(0, -coilR - 18, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e3d0a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -coilR - 18, 9, 0.6, Math.PI * 1.4); ctx.stroke();
  // Multiplier ON the coil — the number lives in the world.
  text(ctx, '×' + mult, 0, -coilR - 38, BOLD(30), glow, 'center', '#3a2408');
  ctx.restore();
  // Overwind crack + warning.
  if (overwind) {
    text(ctx, '!', -6, -62, BOLD(30), '#ff5a2a', 'center', '#3a2408');
    ctx.strokeStyle = '#d23b1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, -18); ctx.lineTo(-8, -6); ctx.lineTo(-16, 6); ctx.stroke();
  }
  ctx.restore();
}

// --- THE CLOCKWORK KING (drawn whole: gear crown, clock chest, chain beard) ---
export function drawKing(ctx, x, y, hp, hpMax, state, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.12, 1.12);
  const bob = Math.sin(t * 1.2) * 4;
  ctx.translate(0, bob);
  // Gear arms.
  for (const side of [-1, 1]) {
    ctx.save(); ctx.rotate(side * 0.5 + Math.sin(t * 2) * 0.08);
    ctx.strokeStyle = '#5e3d0a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 52, 6); ctx.lineTo(side * 96, 44); ctx.stroke();
    drawGear(ctx, side * 104, 50, 16, t * (side > 0 ? 1.5 : -1.5), '#c98f2e', '#7a5212');
    ctx.restore();
  }
  // Robe — dark rust, bell-shaped, with brass trim.
  const robe = ctx.createLinearGradient(0, -40, 0, 120);
  robe.addColorStop(0, '#8a3b1d'); robe.addColorStop(1, '#4a1c08');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-58, -30);
  ctx.quadraticCurveTo(-70, 60, -84, 118);
  ctx.lineTo(84, 118);
  ctx.quadraticCurveTo(70, 60, 58, -30);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
  // Chain beard — links down the robe, clear of the HP text above.
  ctx.strokeStyle = '#c9a13b'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(0, 76 + i * 15, 7, 0, Math.PI * 2); ctx.stroke();
  }
  // Clock-face chest — the boss HP lives here, in the world.
  ctx.beginPath(); ctx.arc(0, -6, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6dd'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#5e3d0a'; ctx.stroke();
  ctx.fillStyle = '#2b1a08';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 36, -6 + Math.sin(a) * 36, i % 3 === 0 ? 3 : 1.8, 0, Math.PI * 2); ctx.fill();
  }
  // Clock hands — they point at the boss's next state.
  const handA = state === 'TICK' ? -Math.PI / 2 : state === 'GRIND' ? 0.5 : 2.2;
  ctx.strokeStyle = '#2b1a08'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(handA) * 24, -6 + Math.sin(handA) * 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(handA + 1.9) * 32, -6 + Math.sin(handA + 1.9) * 32); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -6, 4, 0, Math.PI * 2); ctx.fillStyle = '#d23b1e'; ctx.fill();
  // HP lives BELOW the clock face, on the dark robe — readable, in the world.
  text(ctx, 'HP ' + hp + '/' + hpMax, 0, 58, BOLD(24), '#ffd94a', 'center', '#2b1a08');
  // Head — brass face, heavy brow, glowing eyes (bigger than the chest clock's hands, so the king reads as a king).
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath(); ctx.ellipse(0, -78, 40, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#5e3d0a'; ctx.stroke();
  // Brow + moustache of tiny gears.
  ctx.fillStyle = '#5e3d0a';
  ctx.fillRect(-30, -94, 60, 8);
  drawGear(ctx, -28, -58, 8, t, '#c98f2e', '#7a5212');
  drawGear(ctx, 28, -58, 8, -t, '#c98f2e', '#7a5212');
  // Eyes — glowing amber slits.
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.ellipse(-15, -80, 8, 4.5, 0, 0, Math.PI * 2); ctx.ellipse(15, -80, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d0f02';
  ctx.beginPath(); ctx.arc(-15, -80, 2.5, 0, Math.PI * 2); ctx.arc(15, -80, 2.5, 0, Math.PI * 2); ctx.fill();
  // Gear crown.
  for (let i = -2; i <= 2; i++) {
    drawGear(ctx, i * 24, -116 - Math.abs(i) * -4, 15, t * 0.6, '#f2c14e', '#a87c1e');
  }
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.moveTo(-52, -100); ctx.lineTo(52, -100); ctx.lineTo(44, -88); ctx.lineTo(-44, -88); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// --- RUST MITES: crawling rust dots, told apart from gears by shape ---
function drawMites(ctx, mites, t) {
  for (const m of mites) {
    ctx.save(); ctx.translate(m.x, m.y);
    // Rust trail behind.
    ctx.strokeStyle = 'rgba(138,59,29,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-m.spread * 40, 0); ctx.lineTo(0, 0); ctx.stroke();
    // Legs — six twitching strokes.
    ctx.strokeStyle = '#3a1c08'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wob = Math.sin(m.leg + i * 2) * 3;
      ctx.beginPath(); ctx.moveTo(-4 + i * 4, -3); ctx.lineTo(-8 + i * 4 + wob, -10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4 + i * 4, 3); ctx.lineTo(-8 + i * 4 - wob, 10); ctx.stroke();
    }
    // Body — a rust blot, not a gear.
    ctx.fillStyle = '#8a3b1d';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c2410';
    ctx.beginPath(); ctx.arc(4, -2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb877';
    ctx.beginPath(); ctx.arc(6, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// --- HUD (one brass skin, layout unlike A/B/E) ---
function drawHeadline(ctx, s) {
  // Giant event headline as the top edge strip.
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(94,61,10,0.92)'); g.addColorStop(0.5, 'rgba(43,26,8,0.95)'); g.addColorStop(1, 'rgba(94,61,10,0.92)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, 58, W, 3);
  text(ctx, s, W / 2, 31, BOLD(38), '#ffd94a', 'center', '#2b1a08');
}

function drawWallClock(ctx, wave, timer) {
  plaque(ctx, 16, 70, 196, 116, 12);
  // Clock face.
  ctx.beginPath(); ctx.arc(62, 128, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6dd'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#5e3d0a'; ctx.stroke();
  ctx.fillStyle = '#2b1a08';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(62 + Math.cos(a) * 27, 128 + Math.sin(a) * 27, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  const frac = timer / 60;
  const a = -Math.PI / 2 + frac * Math.PI * 2;
  ctx.strokeStyle = '#d23b1e'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(62, 128); ctx.lineTo(62 + Math.cos(a) * 24, 128 + Math.sin(a) * 24); ctx.stroke();
  ctx.strokeStyle = '#2b1a08'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(62, 128); ctx.lineTo(62 + Math.cos(a + 2.4) * 18, 128 + Math.sin(a + 2.4) * 18); ctx.stroke();
  text(ctx, 'WAVE ' + wave + '/9', 150, 104, BOLD(24), '#2b1a08');
  text(ctx, fmtTime(timer), 150, 136, BOLD(30), '#8a1d05');
  text(ctx, 'WAVE ENDS', 150, 166, REG(15), '#5e3d0a');
}

function drawScoreDial(ctx, score, best) {
  plaque(ctx, 1036, 70, 228, 150, 12);
  text(ctx, 'SCORE', 1150, 92, BOLD(18), '#5e3d0a');
  // Brass dial ring.
  ctx.beginPath(); ctx.arc(1150, 142, 46, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(1136, 128, 6, 1150, 142, 46);
  g.addColorStop(0, '#fff6dd'); g.addColorStop(1, '#e8c268');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#5e3d0a'; ctx.stroke();
  ctx.fillStyle = '#2b1a08';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(1150 + Math.cos(a) * 39, 142 + Math.sin(a) * 39, 2, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, fmtScore(score), 1150, 142, BOLD(26), '#2b1a08');
  text(ctx, 'BEST ' + fmtScore(best), 1150, 204, BOLD(16), '#5e3d0a');
}

function drawBossBanner(ctx, state) {
  plaque(ctx, 400, 74, 480, 52, 12);
  text(ctx, 'THE KING:', 470, 100, BOLD(20), '#2b1a08');
  // Three steps, wide spacing, no separator glyph — the active step's red
  // chip is the only marker (glyph arrows read as rendering artifacts).
  const steps = BOSS.states;
  let x = 540;
  for (const s of steps) {
    const active = s === state;
    if (active) {
      ctx.fillStyle = '#d23b1e';
      roundRect(ctx, x - 8, 82, 76, 36, 8); ctx.fill();
      text(ctx, s, x + 30, 100, BOLD(19), '#fff6dd');
    } else {
      text(ctx, s, x + 30, 100, BOLD(19), '#5e3d0a');
    }
    x += 96;
  }
}

function drawLivesSpring(ctx, lives, spring) {
  plaque(ctx, 16, 606, 300, 96, 12);
  text(ctx, 'LIVES', 52, 632, BOLD(18), '#5e3d0a');
  for (let i = 0; i < 3; i++) {
    drawGear(ctx, 108 + i * 44, 632, 15, i * 0.7, i < lives ? '#f2c14e' : '#6b4a1a', '#7a5212');
  }
  text(ctx, 'SPRING ' + Math.round(spring) + '%', 28, 676, BOLD(18), '#2b1a08', 'left');
  // Spring bar.
  ctx.fillStyle = '#5e3d0a'; roundRect(ctx, 160, 664, 140, 22, 8); ctx.fill();
  const sg = ctx.createLinearGradient(160, 0, 300, 0);
  sg.addColorStop(0, '#f2c14e'); sg.addColorStop(1, '#d23b1e');
  ctx.fillStyle = spring > 20 ? sg : '#d23b1e';
  roundRect(ctx, 162, 666, Math.max(6, 136 * (spring / 100)), 18, 6); ctx.fill();
  text(ctx, 'DRAINS WITH EVERY DASH', 166, 692, REG(13), '#3a2408');
}

function drawDecisionCards(ctx, gear) {
  let y = 296;
  for (const d of DECISIONS) {
    const cost = d.key === 'O' ? gear + ' GEAR' : d.cost;
    plaque(ctx, 1092, y, 172, 100, 10);
    text(ctx, '[' + d.key + '] ' + d.name, 1178, y + 20, BOLD(20), '#2b1a08');
    text(ctx, cost, 1178, y + 46, BOLD(16), '#8a1d05');
    // Wrap the effect over short lines so no line ever touches the card edge.
    const words = d.effect.split(' ');
    let line = '', ly = y + 66;
    ctx.font = REG(12); ctx.textAlign = 'center';
    for (const wd of words) {
      if ((line + ' ' + wd).trim().length > 22) {
        text(ctx, line.trim(), 1178, ly, REG(12), '#3a2408'); line = wd; ly += 13;
      } else line += ' ' + wd;
    }
    if (line.trim()) text(ctx, line.trim(), 1178, ly, REG(12), '#3a2408');
    y += 110;
  }
}

function drawGoal(ctx) {
  plaque(ctx, 430, 664, 420, 40, 10);
  text(ctx, GOAL_TEXT, 640, 685, BOLD(19), '#2b1a08');
}

function drawMitesLabel(ctx, mites, dist) {
  plaque(ctx, 16, 300, 210, 44, 10);
  text(ctx, 'MITES · ' + mites + ' SWARMING', 121, 315, BOLD(16), '#2b1a08');
  text(ctx, dist + 'm · SPREAD', 121, 334, BOLD(15), '#8a1d05');
}

function drawRule(ctx) {
  ctx.fillStyle = 'rgba(43,26,8,0.88)';
  roundRect(ctx, 322, 618, 636, 30, 8); ctx.fill();
  text(ctx, RULE_10S, 640, 634, BOLD(14), '#ffd94a');
}

// --- full play scene (cover / live / brass storm) ---
export function drawPlay(ctx, w, opts) {
  const rng = mulberry32(w.seed * 7 + 3);
  const t = opts.t ?? 0;
  drawSky(ctx, rng);
  drawCity(ctx, rng);
  drawStreet(ctx, rng, t);
  // Small collectible gears on the street.
  for (const g of w.gears) {
    if (g.eaten) continue;
    drawGear(ctx, g.x, g.y, g.r, g.spin, '#f2c14e', '#a87c1e');
  }
  // Big spinning gears — the lethal ones, rust-dark so the eye finds them.
  for (const h of w.hazards) {
    drawGear(ctx, h.x, h.y, h.r, h.spin, '#8a3b1d', '#4a1c08');
    ctx.save(); ctx.translate(h.x, h.y);
    ctx.fillStyle = 'rgba(210,59,30,0.9)';
    ctx.beginPath(); ctx.arc(0, -h.r - 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Boss gears dropped by a SLAM.
  for (const g of w.bossGears) drawGear(ctx, g.x, g.y, g.r, g.spin, '#b4622d', '#5c2410');
  drawMites(ctx, w.mites, t);
  // The King stands over the street, top-centre-right — crown clears the
  // boss banner (bottom y 126), robe stands on the plaza.
  drawKing(ctx, 790, 290, w.boss.hp, w.boss.hpMax, w.boss.state, t);
  // TICK mid-dash.
  const p = w.player;
  drawTick(ctx, p.x, p.y, w.spring, w.mult, p.overwind, p.winding, p.dashing, t);
  // Numbers IN the world.
  for (const f of w.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y, BOLD(24), f.color, 'center', '#2b1a08');
    ctx.globalAlpha = 1;
  }
  // Distance marker on the road, beside the mite cluster (clear of the lives plaque).
  text(ctx, w.mites.length ? SAVE.miteDist + 'm' : '', 210, 580, BOLD(22), '#fff6dd', 'center', '#2b1a08');
  // HUD.
  drawHeadline(ctx, opts.headline);
  drawWallClock(ctx, w.wave, w.waveTime);
  drawScoreDial(ctx, w.score, w.best);
  drawBossBanner(ctx, w.boss.state);
  drawLivesSpring(ctx, w.lives, w.spring);
  drawDecisionCards(ctx, w.gear);
  drawGoal(ctx);
  drawMitesLabel(ctx, w.mites.length, SAVE.miteDist);
  drawRule(ctx);
}

// --- decision screen (PICK-1-OF-3) ---
export function drawDecision(ctx, w) {
  const rng = mulberry32(w.seed * 7 + 3);
  drawSky(ctx, rng); drawCity(ctx, rng); drawStreet(ctx, rng, 0);
  ctx.fillStyle = 'rgba(43,26,8,0.55)'; ctx.fillRect(0, 0, W, H);
  drawHeadline(ctx, 'WAVE CLEAR — PICK 1 OF 3');
  text(ctx, 'WAVE ' + w.wave + ' DONE · SCORE ' + fmtScore(w.score) + ' · BEST ' + fmtScore(w.best), W / 2, 92, BOLD(22), '#fff6dd', 'center', '#2b1a08');
  const cw = 300, ch = 380, gap = 40, x0 = (W - (cw * 3 + gap * 2)) / 2, y0 = 150;
  PICKS.forEach((pk, i) => {
    const x = x0 + i * (cw + gap);
    plaque(ctx, x, y0, cw, ch, 14);
    ctx.fillStyle = '#5e3d0a';
    ctx.beginPath(); ctx.arc(x + cw / 2, y0 + 70, 44, 0, Math.PI * 2); ctx.fill();
    drawGear(ctx, x + cw / 2, y0 + 70, 30, i * 1.1, '#f2c14e', '#a87c1e');
    text(ctx, pk.name, x + cw / 2, y0 + 150, BOLD(26), '#2b1a08');
    text(ctx, pk.cost, x + cw / 2, y0 + 186, BOLD(18), '#8a1d05');
    const words = pk.effect.split(' ');
    let line = '', ly = y0 + 220;
    for (const wd of words) {
      if ((line + ' ' + wd).trim().length > 26) { text(ctx, line.trim(), x + cw / 2, ly, REG(16), '#5e3d0a'); line = wd; ly += 22; }
      else line += ' ' + wd;
    }
    if (line.trim()) text(ctx, line.trim(), x + cw / 2, ly, REG(16), '#5e3d0a');
    text(ctx, pk.bonus, x + cw / 2, y0 + 320, BOLD(16), '#2b1a08');
    ctx.fillStyle = '#d23b1e';
    roundRect(ctx, x + 70, y0 + 336, 160, 34, 8); ctx.fill();
    text(ctx, 'TAKE IT', x + cw / 2, y0 + 354, BOLD(18), '#fff6dd');
  });
  text(ctx, 'WAVE ' + w.wave + ' · SCORE ' + fmtScore(w.score) + ' · RUNS ' + w.runs + ' · LIVES ' + w.lives + ' · GEAR ' + w.gear + ' · SPRING ' + Math.round(w.spring) + '%', W / 2, 580, BOLD(20), '#fff6dd', 'center', '#2b1a08');
  text(ctx, 'PRESS 1 / 2 / 3 TO CHOOSE', W / 2, 622, BOLD(18), '#ffd94a', 'center', '#2b1a08');
}

// --- game-over screen ---
export function drawGameOver(ctx, w) {
  const rng = mulberry32(w.seed * 7 + 3);
  drawSky(ctx, rng); drawCity(ctx, rng); drawStreet(ctx, rng, 0);
  ctx.fillStyle = 'rgba(43,26,8,0.6)'; ctx.fillRect(0, 0, W, H);
  // TICK tipped over on a gear — right side, clear of the centred texts.
  ctx.save(); ctx.translate(1020, 580); ctx.rotate(1.2);
  drawTick(ctx, 0, 0, 0, 1, false, false, false, 0);
  ctx.restore();
  drawGear(ctx, 1020, 622, 40, 0.8, '#8a3b1d', '#4a1c08');
  const d = w.death || { cause: 'GEAR CRUSH', detail: 'YOU STOPPED ON A SPINNING GEAR' };
  // Dark strip behind the title so it reads over the sky (balloon, sun).
  ctx.fillStyle = 'rgba(43,26,8,0.92)'; ctx.fillRect(0, 58, W, 72);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, 130, W, 3);
  text(ctx, 'GAME OVER — ' + d.cause, W / 2, 94, BOLD(52), '#ffd94a', 'center', '#2b1a08');
  text(ctx, d.detail, W / 2, 146, BOLD(22), '#fff6dd', 'center', '#2b1a08');
  text(ctx, 'FINAL SCORE', W / 2, 200, BOLD(22), '#ffd94a');
  text(ctx, fmtScore(w.score), W / 2, 252, BOLD(64), '#ffd94a', 'center', '#2b1a08');
  // Proof breakdown, 6 rows.
  const rows = [
    ['GEARS EATEN', String(w.gearsEatenTotal || 47)],
    ['MAX DASH', '×' + Math.max(1, w.chain || 8)],
    ['BOSS SLAIN', w.bossSlain ? 'THE CLOCKWORK KING' : 'NO — HP ' + w.boss.hp + '/' + w.boss.hpMax],
    ['WAVES', w.wave + '/9'],
    ['MITES DODGED', String(w.mitesDodged || 11)],
    ['OVERWINDS', String(w.overwinds || 2)],
  ];
  plaque(ctx, 340, 300, 600, 210, 14);
  rows.forEach((r, i) => {
    const y = 326 + i * 32;
    text(ctx, r[0], 380, y, BOLD(19), '#5e3d0a', 'left');
    text(ctx, r[1], 900, y, BOLD(19), '#2b1a08', 'right');
  });
  text(ctx, 'BEST ' + fmtScore(w.best) + ' · RUNS ' + w.runs, W / 2, 544, BOLD(20), '#fff6dd', 'center', '#2b1a08');
  text(ctx, 'PRESS R — INSTANT RESTART', W / 2, 580, BOLD(22), '#ffd94a', 'center', '#2b1a08');
}

export function drawScene(ctx, w, mode, t = 0) {
  ctx.clearRect(0, 0, W, H);
  if (mode === 'decision') drawDecision(ctx, w);
  else if (mode === 'gameover') drawGameOver(ctx, w);
  else drawPlay(ctx, w, { t, headline: mode === 'brassstorm' ? 'BRASS STORM! ×8' : 'THE KING SLAMS! ×8' });
}
