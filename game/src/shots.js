// Nova Harvest — deterministic screenshot scenes. A `?shot=<name>` URL stages the
// real game (same world, same renderer, same HUD) into a fixed moment with a
// fixed clock, so a screenshot is a true render of the code, not a mock-up.
//
//   shot=title — title screen over a live-looking field
//   shot=play  — mid-wave action: score, combo, wave, hot orb beside a mine
//   shot=wave  — the WAVE CLEAR banner between waves
//   shot=over  — game over with a final score
//
// Fixed time keeps pulses and twinkles identical on every capture.

import { CONFIG, waveQuota } from './config.js';
import { createWorld, seedWave } from './world.js';

export const SHOT_TIME_MS = 12000;

function stageField(s, seed) {
  s.world = createWorld(seed);
  seedWave(s.world, s.wave);
}

export function setupShot(s, name) {
  if (name === 'title') {
    s.mode = 'title';
    s.score = 0;
    s.best = 2480;
    s.lives = 3;
    s.wave = 1;
    s.collected = 0;
    s.quota = waveQuota(1);
    stageField(s, 41);
    // A couple of hot orbs near mines so the title field already tells the story.
    return SHOT_TIME_MS;
  }

  if (name === 'play') {
    s.mode = 'playing';
    s.score = 1240;
    s.best = 2480;
    s.lives = 2;
    s.wave = 3;
    s.collected = 9;
    s.quota = waveQuota(3);
    s.combo = 6;
    s.bestCombo = 8;
    s.comboLeftMs = 1800;
    s.overdriveUntil = SHOT_TIME_MS + 4000;
    s.orbsTotal = 41;
    stageField(s, 1337);
    const w = s.world;
    // Park the ship mid-field, chasing a hot orb that hugs a mine.
    w.player.x = 480;
    w.player.y = 330;
    w.player.vx = 190;
    w.player.vy = -60;
    w.player.angle = -0.3;
    w.player.shieldUntil = SHOT_TIME_MS + 6000;
    w.mines[0].x = 620;
    w.mines[0].y = 300;
    w.mines[0].vx = -30;
    w.mines[0].vy = 12;
    w.orbs[0].x = 668;
    w.orbs[0].y = 322;
    w.orbs[0].hot = true;
    w.orbs[1].x = 380;
    w.orbs[1].y = 260;
    w.asteroids[0].x = 250;
    w.asteroids[0].y = 430;
    w.pickups.push({ x: 780, y: 480, r: 15, kind: 'overdrive', phase: 0.5 });
    return SHOT_TIME_MS;
  }

  if (name === 'wave') {
    s.mode = 'waveclear';
    s.score = 1860;
    s.best = 2480;
    s.lives = 3;
    s.wave = 2;
    s.collected = waveQuota(2);
    s.quota = waveQuota(2);
    s.combo = 0;
    s.comboLeftMs = 0;
    s.lastBonus = 100;
    s.orbsTotal = 32;
    stageField(s, 777);
    const w = s.world;
    w.player.x = 480;
    w.player.y = 380;
    w.player.angle = -Math.PI / 2;
    return SHOT_TIME_MS;
  }

  if (name === 'over') {
    s.mode = 'gameover';
    s.score = 2480;
    s.best = 2480;
    s.lives = 0;
    s.wave = 4;
    s.collected = 6;
    s.quota = waveQuota(4);
    s.combo = 0;
    s.comboLeftMs = 0;
    s.bestCombo = 9;
    s.orbsTotal = 63;
    s.deathReason = 'VOID MINE';
    stageField(s, 2024);
    const w = s.world;
    w.player.x = 480;
    w.player.y = 330;
    return SHOT_TIME_MS;
  }

  return null;
}
