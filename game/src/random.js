// Nova Harvest — small seeded random generator (mulberry32) and helpers.
// Live play uses an unseeded stream; screenshots use a fixed seed so a staged
// scene renders the same way every time.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Random integer in [min, max]. */
export function intRange(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** True with probability p (0..1). */
export function chance(rng, p) {
  return rng() < p;
}

/** One random element of an array. */
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Random angle in radians. */
export function angle(rng) {
  return rng() * Math.PI * 2;
}
