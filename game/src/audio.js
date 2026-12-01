// Nova Harvest — all sound is synthesised with WebAudio. No audio files, no
// network: every effect is a short oscillator envelope built at runtime.

let ctx = null;
let muted = false;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from the first user gesture so the browser allows sound. */
export function unlockAudio() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, durMs, type, gain, slideTo) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  try {
    const t0 = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + durMs / 1000);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
    osc.connect(g).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.02);
  } catch {
    // Sound is garnish: a failed blip must never break the game.
  }
}

/** Orb pickup: pitch climbs with the combo, so chains sound rewarding. */
export function sfxPickup(combo) {
  const base = 520 + Math.min(combo, 12) * 45;
  tone(base, 90, 'sine', 0.16, base * 1.6);
  tone(base * 2, 70, 'triangle', 0.07);
}

/** Hot orb (risky, near a mine): a brighter chime. */
export function sfxHotPickup(combo) {
  const base = 660 + Math.min(combo, 12) * 45;
  tone(base, 120, 'sine', 0.18, base * 1.8);
  tone(base * 1.5, 100, 'triangle', 0.1);
}

export function sfxHit() {
  tone(160, 320, 'sawtooth', 0.22, 40);
  tone(90, 380, 'square', 0.14, 30);
}

export function sfxShieldBreak() {
  tone(880, 140, 'triangle', 0.16, 220);
}

export function sfxPickupPower() {
  tone(440, 110, 'sine', 0.15, 880);
  tone(660, 140, 'sine', 0.12, 1320);
}

export function sfxWaveClear() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 160, 'triangle', 0.14), i * 90);
  });
}

export function sfxGameOver() {
  [392, 330, 262, 196].forEach((f, i) => {
    setTimeout(() => tone(f, 260, 'sawtooth', 0.12), i * 160);
  });
}

export function sfxClick() {
  tone(700, 50, 'square', 0.08);
}
