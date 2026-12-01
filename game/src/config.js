// Nova Harvest — tuning constants. One place for every number the game balances on.
// Change a value here and the whole game (waves, scoring, difficulty) follows it.

export const CONFIG = {
  width: 960,
  height: 640,
  playerRadius: 16,
  playerAccel: 2600,
  playerMaxSpeed: 430,
  playerDrag: 3.0,
  mousePull: 14,
  startLives: 3,
  invulnerableMs: 2000,
  comboWindowMs: 2500,
  comboStep: 1,
  maxComboShown: 12,
  orbValue: 10,
  hotOrbValue: 25,
  hotOrbChance: 0.25,
  orbQuotaBase: 12,
  orbQuotaPerWave: 4,
  orbFieldCount: 7,
  mineBase: 2,
  minePerWave: 1,
  mineMax: 9,
  asteroidMax: 6,
  waveClearBonus: 50,
  shieldMs: 12000,
  overdriveMs: 8000,
  pickupEveryMs: 24000,
};

/** Orbs to harvest before a wave clears. */
export function waveQuota(wave) {
  return CONFIG.orbQuotaBase + CONFIG.orbQuotaPerWave * wave;
}

/** Void mines drifting in a wave. */
export function waveMines(wave) {
  return Math.min(CONFIG.mineBase + CONFIG.minePerWave * (wave - 1), CONFIG.mineMax);
}

/** Shard asteroids tumbling in a wave. */
export function waveAsteroids(wave) {
  return Math.min(Math.floor(wave / 2), CONFIG.asteroidMax);
}

/** Points for one orb at the current combo and overdrive state. */
export function orbPoints(value, combo, overdrive) {
  const mult = 1 + Math.min(Math.max(combo, 0), CONFIG.maxComboShown);
  return value * mult * (overdrive ? 2 : 1);
}
