// Nova Harvest — game loop and state machine. Modes: title, waveintro, playing,
// waveclear, paused, gameover. Wires input + world + renderer + sound, owns the
// score / combo / lives / wave bookkeeping, and serves ?shot= scenes for screenshots.

import { CONFIG, orbPoints, waveQuota } from './config.js';
import {
  sfxClick,
  sfxGameOver,
  sfxHit,
  sfxHotPickup,
  sfxPickup,
  sfxPickupPower,
  sfxShieldBreak,
  sfxWaveClear,
  toggleMute,
  unlockAudio,
} from './audio.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { setupShot } from './shots.js';
import { createWorld, floater, seedWave, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const state = {
  mode: 'title',
  score: 0,
  best: 0,
  combo: 0,
  bestCombo: 0,
  comboLeftMs: 0,
  wave: 1,
  lives: CONFIG.startLives,
  collected: 0,
  quota: waveQuota(1),
  orbsTotal: 0,
  overdriveUntil: 0,
  lastBonus: 0,
  deathReason: '',
  waveTimerUntil: 0,
  world: createWorld((Math.random() * 1e9) | 0),
};

let shotTime = null;
let lastMs = performance.now();

function resetRun() {
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.comboLeftMs = 0;
  state.wave = 1;
  state.lives = CONFIG.startLives;
  state.collected = 0;
  state.quota = waveQuota(1);
  state.orbsTotal = 0;
  state.overdriveUntil = 0;
  state.deathReason = '';
  state.world = createWorld((Math.random() * 1e9) | 0);
  seedWave(state.world, 1);
  startWaveIntro();
}

function startWaveIntro() {
  state.mode = 'waveintro';
  state.waveTimerUntil = performance.now() + 1800;
}

function startPlaying() {
  state.mode = 'playing';
  state.waveTimerUntil = 0;
}

function endRun() {
  state.mode = 'gameover';
  if (state.score > state.best) state.best = state.score;
  sfxGameOver();
}

function startWaveClear() {
  const bonus = CONFIG.waveClearBonus * state.wave;
  state.score += bonus;
  state.lastBonus = bonus;
  state.mode = 'waveclear';
  state.waveTimerUntil = performance.now() + 2400;
  sfxWaveClear();
}

function advanceWave() {
  state.wave += 1;
  state.collected = 0;
  state.quota = waveQuota(state.wave);
  seedWave(state.world, state.wave);
  startWaveIntro();
}

function handleEvents(events, nowMs) {
  const world = state.world;
  for (const e of events) {
    if (e.type === 'orb') {
      const overdrive = nowMs < state.overdriveUntil;
      const value = e.hot ? CONFIG.hotOrbValue : CONFIG.orbValue;
      const points = orbPoints(value, state.combo, overdrive);
      state.score += points;
      state.orbsTotal += 1;
      state.collected += 1;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.comboLeftMs = CONFIG.comboWindowMs;
      floater(world, e.x, e.y - 18, `+${points}`, e.hot ? '#ffb347' : '#7df9ff');
      if (e.hot) sfxHotPickup(state.combo);
      else sfxPickup(state.combo);
      if (state.collected >= state.quota) startWaveClear();
    } else if (e.type === 'hit') {
      state.lives -= 1;
      state.combo = 0;
      state.comboLeftMs = 0;
      state.deathReason = e.reason;
      sfxHit();
      if (state.lives <= 0) endRun();
    } else if (e.type === 'shieldBreak') {
      state.combo = 0;
      state.comboLeftMs = 0;
      sfxShieldBreak();
      floater(world, world.player.x, world.player.y - 34, 'SHIELD DOWN!', '#6ea8ff');
    } else if (e.type === 'power') {
      if (e.kind === 'shield') {
        world.player.shieldUntil = nowMs + CONFIG.shieldMs;
        floater(world, e.x, e.y - 20, 'SHIELD UP', '#6ea8ff');
      } else {
        state.overdriveUntil = nowMs + CONFIG.overdriveMs;
        floater(world, e.x, e.y - 20, 'OVERDRIVE x2', '#ff5cd6');
      }
      sfxPickupPower();
    }
  }
}

function tick(nowMs) {
  const dt = Math.min(0.033, Math.max(0, (nowMs - lastMs) / 1000));
  lastMs = nowMs;

  // Shot mode freezes the state machine: the staged scene never advances,
  // so the captured frame is exactly the scene shots.js built.
  if (shotTime === null) {
  const pressed = input.consumePressed();
  const clicked = input.consumeClick();

  if (pressed.has('m')) toggleMute();
  if (pressed.has('Enter') || clicked) unlockAudio();

  if (state.mode === 'title') {
    if (pressed.has('Enter') || pressed.has(' ') || clicked) {
      sfxClick();
      resetRun();
    }
  } else if (state.mode === 'playing') {
    if (pressed.has('p') || pressed.has('Escape')) {
      state.mode = 'paused';
    } else if (pressed.has('r')) {
      resetRun();
    } else {
      if (state.combo > 0) {
        state.comboLeftMs -= dt * 1000;
        if (state.comboLeftMs <= 0) {
          state.combo = 0;
          state.comboLeftMs = 0;
        }
      }
      const overdrive = nowMs < state.overdriveUntil;
      const events = updateWorld(state.world, input, dt, nowMs, overdrive);
      handleEvents(events, nowMs);
    }
  } else if (state.mode === 'waveintro') {
    if (nowMs >= state.waveTimerUntil || pressed.has(' ') || pressed.has('Enter') || clicked) {
      startPlaying();
    }
  } else if (state.mode === 'waveclear') {
    if (nowMs >= state.waveTimerUntil) advanceWave();
  } else if (state.mode === 'paused') {
    if (pressed.has('p') || pressed.has('Escape') || clicked) state.mode = 'playing';
    if (pressed.has('r')) resetRun();
  } else if (state.mode === 'gameover') {
    if (pressed.has('r') || pressed.has('Enter') || pressed.has(' ') || clicked) {
      sfxClick();
      resetRun();
    }
  }

  } // end of live-play updates (skipped in shot mode)

  const t = shotTime !== null ? shotTime : nowMs;
  draw(ctx, state, t);
  requestAnimationFrame(tick);
}

// Screenshot mode: stage one fixed scene and freeze its clock.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const fixed = setupShot(state, shot);
  if (fixed !== null) shotTime = fixed;
}

seedWave(state.world, 1);
requestAnimationFrame(tick);
