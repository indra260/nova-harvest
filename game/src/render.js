// Nova Harvest — every pixel the player sees. Canvas 2D only: starfield and
// nebula background, ship / orbs / mines / asteroids / pickups, the HUD (score
// top centre, lives top left, wave top right) and the title / banner / pause /
// game-over overlays. draw() takes the whole state and a time in ms.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmt(n) {
  return n.toLocaleString('en-US');
}

function drawBackground(ctx, world, nowMs) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  g.addColorStop(0, '#0a0d2b');
  g.addColorStop(0.55, '#0d1038');
  g.addColorStop(1, '#160a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  // Nebula blobs: three soft radial washes, fixed in place.
  const blobs = [
    [220, 180, 260, 'rgba(64, 90, 220, 0.20)'],
    [760, 420, 300, 'rgba(150, 60, 200, 0.16)'],
    [520, 560, 220, 'rgba(30, 160, 180, 0.12)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Twinkling stars.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin((nowMs / 1000) * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, radius, color, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (ghost) ctx.globalAlpha = 0.45;
  // Engine glow.
  const eg = ctx.createRadialGradient(-radius * 0.9, 0, 0, -radius * 0.9, 0, radius * 0.9);
  eg.addColorStop(0, 'rgba(255, 180, 80, 0.9)');
  eg.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(-radius * 0.9, 0, radius * 0.9, 0, TAU);
  ctx.fill();
  // Hull: swept harvester moth.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(radius * 1.25, 0);
  ctx.lineTo(-radius * 0.7, -radius * 0.95);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.7, radius * 0.95);
  ctx.closePath();
  ctx.fill();
  // Scoop arc at the nose.
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(radius * 0.55, 0, radius * 0.62, -1.1, 1.1);
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(radius * 0.3, 0, radius * 0.22, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, o, nowMs) {
  const pulse = 1 + 0.14 * Math.sin(nowMs / 240 + o.phase);
  const r = o.r * pulse;
  const glow = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r * 2.6);
  const core = o.hot ? '255, 179, 71' : '125, 249, 255';
  glow.addColorStop(0, `rgba(${core}, 0.85)`);
  glow.addColorStop(1, `rgba(${core}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(o.x, o.y, r * 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = o.hot ? '#ffb347' : '#8ff7ff';
  ctx.beginPath();
  ctx.arc(o.x, o.y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(o.x - r * 0.3, o.y - r * 0.3, r * 0.32, 0, TAU);
  ctx.fill();
  if (o.hot) {
    ctx.strokeStyle = `rgba(255, 90, 90, ${0.55 + 0.45 * Math.sin(nowMs / 180 + o.phase)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r + 7, 0, TAU);
    ctx.stroke();
  }
}

function drawMine(ctx, m, nowMs) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.fillStyle = '#1b1b26';
  ctx.strokeStyle = '#ff4d5e';
  ctx.lineWidth = 2;
  // Spikes.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const a2 = ((i + 0.5) / 8) * TAU;
    ctx.moveTo(Math.cos(a) * m.r * 0.75, Math.sin(a) * m.r * 0.75);
    ctx.lineTo(Math.cos(a) * (m.r + 9), Math.sin(a) * (m.r + 9));
    ctx.lineTo(Math.cos(a2) * m.r * 0.75, Math.sin(a2) * m.r * 0.75);
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#23232f';
  ctx.beginPath();
  ctx.arc(0, 0, m.r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 200 + m.phase);
  ctx.fillStyle = `rgba(255, 60, 70, ${0.55 + 0.45 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, 0, m.r * 0.38, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#5d5a6e';
  ctx.strokeStyle = '#8d89a3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = (i / a.verts.length) * TAU;
    const rad = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, a.r * 0.15, a.r * 0.22, 0, TAU);
  ctx.arc(a.r * 0.3, -a.r * 0.3, a.r * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, u, nowMs) {
  const bob = Math.sin(nowMs / 300 + u.phase) * 3;
  const y = u.y + bob;
  const glow = ctx.createRadialGradient(u.x, y, 0, u.x, y, 34);
  const col = u.kind === 'shield' ? '110, 168, 255' : '255, 92, 214';
  glow.addColorStop(0, `rgba(${col}, 0.8)`);
  glow.addColorStop(1, `rgba(${col}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(u.x, y, 34, 0, TAU);
  ctx.fill();
  ctx.fillStyle = u.kind === 'shield' ? '#6ea8ff' : '#ff5cd6';
  ctx.beginPath();
  ctx.arc(u.x, y, u.r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0a0d2b';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.kind === 'shield' ? 'S' : '2x', u.x, y + 1);
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(u.kind === 'shield' ? 'SHIELD' : 'OVERDRIVE', u.x, y + u.r + 12);
}

function drawHud(ctx, s) {
  const W = CONFIG.width;
  // Top bar backdrop.
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#2b3a67';
  ctx.fillRect(0, 56, W, 2);

  // Lives, top left: little ships + credits count beside them.
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < s.lives; i++) {
    drawShip(ctx, 30 + i * 30, 38, 0, 9, '#ffd27d', false);
  }
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText(`CREDITS ${s.lives}`, 24 + s.lives * 30, 42);

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('SCORE', W / 2, 15);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Verdana, sans-serif';
  ctx.fillText(fmt(s.score), W / 2, 42);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 9px Verdana, sans-serif';
  ctx.fillText(`BEST ${fmt(s.best)}`, W / 2, 53);

  // Wave + quota, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('WAVE', W - 16, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(String(s.wave), W - 16, 44);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.fillText(`ORBS ${s.collected}/${s.quota}`, W - 16, 54);

  // Combo bar under the score.
  if (s.combo >= 2) {
    const frac = Math.max(0, s.comboLeftMs / CONFIG.comboWindowMs);
    const bw = 150;
    const bx = W / 2 - bw / 2;
    const by = 62;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx, by, bw, 8, 4);
    ctx.fill();
    ctx.fillStyle = s.combo >= 6 ? '#ffb347' : '#7df9ff';
    rr(ctx, bx, by, bw * frac, 8, 4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = s.combo >= 6 ? '#ffb347' : '#7df9ff';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`COMBO x${1 + Math.min(s.combo, CONFIG.maxComboShown)}`, W / 2, by + 24);
  }

  // Overdrive flag.
  if (s.overdriveUntil > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5cd6';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('OVERDRIVE x2 SCORE', W / 2, 104);
  }
}

function centrePanel(ctx, w, h) {
  const x = (CONFIG.width - w) / 2;
  const y = (CONFIG.height - h) / 2;
  ctx.fillStyle = 'rgba(4, 6, 20, 0.88)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2b3a67';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  return { x, y, w, h };
}

function drawTitle(ctx, s, nowMs) {
  const world = s.world;
  for (const m of world.mines) drawMine(ctx, m, nowMs);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  for (const o of world.orbs) drawOrb(ctx, o, nowMs);
  drawShip(ctx, CONFIG.width / 2, 210, -Math.PI / 2 + Math.sin(nowMs / 900) * 0.25, 34, '#ffd27d', false);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText('NOVA', CONFIG.width / 2, 320);
  ctx.fillStyle = '#ffb347';
  ctx.fillText('HARVEST', CONFIG.width / 2, 384);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Scoop the nova orbs. Dodge the void mines. Chain combos, chase the risk.', CONFIG.width / 2, 420);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('Gold-ringed orbs hide beside mines and pay 25 points — grab them if you dare.', CONFIG.width / 2, 446);
  ctx.fillText('Clear the orb quota to advance. 3 lives. One ship. No mercy.', CONFIG.width / 2, 470);
  const blink = 0.55 + 0.45 * Math.sin(nowMs / 300);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO START', CONFIG.width / 2, 530);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fa3d9';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('MOUSE OR ARROWS / WASD TO FLY  ·  P PAUSE  ·  M MUTE  ·  R RESTART', CONFIG.width / 2, 566);
  if (s.best > 0) {
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(`BEST SCORE ${fmt(s.best)}`, CONFIG.width / 2, 596);
  }
}

function drawBanner(ctx, text, sub, color) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 20, 0.55)';
  ctx.fillRect(0, 250, CONFIG.width, 120);
  ctx.fillStyle = color;
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.fillText(text, CONFIG.width / 2, 310);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText(sub, CONFIG.width / 2, 344);
}

function drawGameOver(ctx, s, nowMs) {
  ctx.fillStyle = 'rgba(3, 4, 14, 0.72)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  const p = centrePanel(ctx, 520, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a5a';
  ctx.font = 'bold 46px Verdana, sans-serif';
  ctx.fillText('GAME OVER', CONFIG.width / 2, p.y + 74);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText(`LAST HIT: ${s.deathReason}`, CONFIG.width / 2, p.y + 102);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', CONFIG.width / 2, p.y + 142);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.fillText(fmt(s.score), CONFIG.width / 2, p.y + 190);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText(`Wave reached: ${s.wave}    ·    Best combo: x${1 + Math.min(s.bestCombo, CONFIG.maxComboShown)}`, CONFIG.width / 2, p.y + 226);
  ctx.fillText(`Orbs harvested: ${s.orbsTotal}    ·    Best score: ${fmt(s.best)}`, CONFIG.width / 2, p.y + 252);
  if (s.score >= s.best && s.score > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText('NEW BEST SCORE!', CONFIG.width / 2, p.y + 284);
  }
  const blink = 0.55 + 0.45 * Math.sin(nowMs / 300);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', CONFIG.width / 2, p.y + 330);
  ctx.globalAlpha = 1;
}

/** Draw one frame. `s` is the whole game state, `nowMs` the clock (fixed in shot mode). */
export function draw(ctx, s, nowMs) {
  const world = s.world;
  drawBackground(ctx, world, nowMs);

  if (s.mode === 'title') {
    drawTitle(ctx, s, nowMs);
    return;
  }

  for (const o of world.orbs) drawOrb(ctx, o, nowMs);
  for (const u of world.pickups) drawPickup(ctx, u, nowMs);
  for (const m of world.mines) drawMine(ctx, m, nowMs);
  for (const a of world.asteroids) drawAsteroid(ctx, a);

  // Ship (blink while invulnerable; shield ring while shielded).
  const p = world.player;
  const invuln = nowMs < p.invulnerableUntil;
  const blinkOn = !invuln || Math.floor(nowMs / 90) % 2 === 0;
  if (blinkOn) drawShip(ctx, p.x, p.y, p.angle, p.radius, '#ffd27d', false);
  if (nowMs < p.shieldUntil) {
    ctx.strokeStyle = 'rgba(110, 168, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9, 0, TAU);
    ctx.stroke();
  }

  // Particles and floating score text.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, s);

  if (s.mode === 'waveclear') {
    drawBanner(ctx, 'WAVE CLEAR!', `Bonus +${s.lastBonus}  ·  Wave ${s.wave + 1} incoming — more mines, faster drift`, '#7df9ff');
  } else if (s.mode === 'waveintro') {
    drawBanner(ctx, `WAVE ${s.wave}`, `Harvest ${s.quota} orbs — gold orbs near mines pay double trouble`, '#ffb347');
  } else if (s.mode === 'paused') {
    ctx.fillStyle = 'rgba(3, 4, 14, 0.6)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    drawBanner(ctx, 'PAUSED', 'Press P to keep flying', '#dfe9ff');
  } else if (s.mode === 'gameover') {
    drawGameOver(ctx, s, nowMs);
  }
}
