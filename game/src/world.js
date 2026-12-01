// Nova Harvest — the world: player ship, nova orbs, void mines, shard asteroids,
// power pickups, particles and floating text. Pure simulation: update() moves
// everything, resolves collisions and reports events; drawing lives in render.js.

import { CONFIG, waveAsteroids, waveMines } from './config.js';
import { angle, chance, mulberry32, pick, range } from './random.js';

function farFrom(rng, x, y, others, minDist) {
  for (const o of others) {
    const dx = o.x - x;
    const dy = o.y - y;
    if (dx * dx + dy * dy < minDist * minDist) return false;
  }
  return true;
}

function randomPoint(rng, margin) {
  return {
    x: range(rng, margin, CONFIG.width - margin),
    y: range(rng, margin + 56, CONFIG.height - margin),
  };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    rng,
    time: 0,
    player: {
      x: CONFIG.width / 2,
      y: CONFIG.height / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: CONFIG.playerRadius,
      invulnerableUntil: 0,
      shieldUntil: 0,
    },
    orbs: [],
    mines: [],
    asteroids: [],
    pickups: [],
    particles: [],
    floaters: [],
    stars: [],
    nextPickupAt: CONFIG.pickupEveryMs,
  };
  for (let i = 0; i < 90; i++) {
    world.stars.push({
      x: rng() * CONFIG.width,
      y: rng() * CONFIG.height,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      sp: range(rng, 0.4, 1.6),
    });
  }
  return world;
}

/** Fill the field for a wave: orbs up to the field count, mines and asteroids per wave. */
export function seedWave(world, wave) {
  const { rng } = world;
  while (world.orbs.length < CONFIG.orbFieldCount) spawnOrb(world, false);
  const minesWanted = waveMines(wave);
  while (world.mines.length < minesWanted) spawnMine(world);
  const astWanted = waveAsteroids(wave);
  while (world.asteroids.length < astWanted) spawnAsteroid(world);
}

function spawnOrb(world, forceHot) {
  const { rng, player, mines } = world;
  const hot = forceHot || chance(rng, CONFIG.hotOrbChance);
  let p = randomPoint(rng, 40);
  for (let tries = 0; tries < 12; tries++) {
    p = randomPoint(rng, 40);
    if (farFrom(rng, p.x, p.y, [player], 150)) break;
  }
  if (hot && mines.length > 0) {
    // Hot orbs hug a mine: worth more, grabbed at real risk.
    const m = pick(rng, mines);
    const a = angle(rng);
    const d = range(rng, 55, 95);
    p = {
      x: Math.min(Math.max(m.x + Math.cos(a) * d, 30), CONFIG.width - 30),
      y: Math.min(Math.max(m.y + Math.sin(a) * d, 86), CONFIG.height - 30),
    };
  }
  world.orbs.push({
    x: p.x,
    y: p.y,
    r: hot ? 13 : 11,
    hot,
    phase: rng() * Math.PI * 2,
    drift: angle(rng),
    driftSpeed: range(rng, 6, 18),
  });
}

function spawnMine(world) {
  const { rng, player } = world;
  let p = randomPoint(rng, 50);
  for (let tries = 0; tries < 12; tries++) {
    p = randomPoint(rng, 50);
    if (farFrom(rng, p.x, p.y, [player], 190)) break;
  }
  const a = angle(rng);
  const speed = range(rng, 24, 52);
  world.mines.push({
    x: p.x,
    y: p.y,
    r: 17,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    phase: rng() * Math.PI * 2,
    rot: rng() * Math.PI * 2,
    rotSpeed: range(rng, -1.2, 1.2),
  });
}

function spawnAsteroid(world) {
  const { rng, player } = world;
  let p = randomPoint(rng, 60);
  for (let tries = 0; tries < 12; tries++) {
    p = randomPoint(rng, 60);
    if (farFrom(rng, p.x, p.y, [player], 210)) break;
  }
  const a = angle(rng);
  const speed = range(rng, 34, 74);
  const verts = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    verts.push(range(rng, 0.72, 1.15));
  }
  world.asteroids.push({
    x: p.x,
    y: p.y,
    r: range(rng, 20, 30),
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    rot: rng() * Math.PI * 2,
    rotSpeed: range(rng, -0.9, 0.9),
    verts,
  });
}

function spawnPickup(world, kind) {
  const { rng, player } = world;
  let p = randomPoint(rng, 50);
  for (let tries = 0; tries < 10; tries++) {
    p = randomPoint(rng, 50);
    if (farFrom(rng, p.x, p.y, [player], 160)) break;
  }
  world.pickups.push({ x: p.x, y: p.y, r: 15, kind, phase: rng() * Math.PI * 2 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = angle(world.rng);
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      r: range(world.rng, 2, 5),
      color,
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function bounceOffWalls(e, r) {
  if (e.x < r) {
    e.x = r;
    e.vx = Math.abs(e.vx);
  } else if (e.x > CONFIG.width - r) {
    e.x = CONFIG.width - r;
    e.vx = -Math.abs(e.vx);
  }
  if (e.y < 56 + r) {
    e.y = 56 + r;
    e.vy = Math.abs(e.vy);
  } else if (e.y > CONFIG.height - r) {
    e.y = CONFIG.height - r;
    e.vy = -Math.abs(e.vy);
  }
}

/**
 * Advance the world one step. Returns events for main.js (sound, score, lives):
 * orb {points, hot, combo}, hit {reason}, shieldBreak {}, power {kind},
 * waveClear is decided by main.js from the quota.
 */
export function updateWorld(world, input, dt, nowMs, overdrive) {
  const events = [];
  const p = world.player;
  world.time += dt;

  // --- player steering: arrows/WASD thrust + mouse pull toward the pointer ---
  let ax = 0;
  let ay = 0;
  if (input.has('ArrowLeft') || input.has('a')) ax -= 1;
  if (input.has('ArrowRight') || input.has('d')) ax += 1;
  if (input.has('ArrowUp') || input.has('w')) ay -= 1;
  if (input.has('ArrowDown') || input.has('s')) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    p.vx += ax * CONFIG.playerAccel * dt;
    p.vy += ay * CONFIG.playerAccel * dt;
  }
  const mouseFresh = input.pointerInside && nowMs - input.pointerMovedAt < 2500;
  if (mouseFresh) {
    const dx = input.pointerX - p.x;
    const dy = input.pointerY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const pull = Math.min(dist * CONFIG.mousePull, CONFIG.playerMaxSpeed * 1.6);
      p.vx += (dx / dist) * pull * dt * 4;
      p.vy += (dy / dist) * pull * dt * 4;
    }
  }
  const drag = Math.max(0, 1 - CONFIG.playerDrag * dt);
  p.vx *= drag;
  p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > CONFIG.playerMaxSpeed) {
    p.vx = (p.vx / speed) * CONFIG.playerMaxSpeed;
    p.vy = (p.vy / speed) * CONFIG.playerMaxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.x < p.radius) {
    p.x = p.radius;
    p.vx = Math.abs(p.vx) * 0.4;
  } else if (p.x > CONFIG.width - p.radius) {
    p.x = CONFIG.width - p.radius;
    p.vx = -Math.abs(p.vx) * 0.4;
  }
  if (p.y < 56 + p.radius) {
    p.y = 56 + p.radius;
    p.vy = Math.abs(p.vy) * 0.4;
  } else if (p.y > CONFIG.height - p.radius) {
    p.y = CONFIG.height - p.radius;
    p.vy = -Math.abs(p.vy) * 0.4;
  }
  if (speed > 24) p.angle = Math.atan2(p.vy, p.vx);

  // --- drifters ---
  for (const o of world.orbs) {
    o.x += Math.cos(o.drift) * o.driftSpeed * dt;
    o.y += Math.sin(o.drift) * o.driftSpeed * dt;
    if (o.x < 24 || o.x > CONFIG.width - 24) o.drift = Math.PI - o.drift;
    if (o.y < 80 || o.y > CONFIG.height - 24) o.drift = -o.drift;
  }
  for (const m of world.mines) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.rot += m.rotSpeed * dt;
    bounceOffWalls(m, m.r);
  }
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    bounceOffWalls(a, a.r);
  }

  // --- pickups on a timer ---
  if (world.time * 1000 >= world.nextPickupAt) {
    world.nextPickupAt = world.time * 1000 + CONFIG.pickupEveryMs;
    spawnPickup(world, chance(world.rng, 0.5) ? 'shield' : 'overdrive');
  }

  // --- orb collection ---
  const invulnerable = nowMs < p.invulnerableUntil;
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const o = world.orbs[i];
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    if (dx * dx + dy * dy < (o.r + p.radius + 4) * (o.r + p.radius + 4)) {
      world.orbs.splice(i, 1);
      burst(world, o.x, o.y, o.hot ? '#ffb347' : '#7df9ff', o.hot ? 16 : 10, 130);
      events.push({ type: 'orb', hot: o.hot, x: o.x, y: o.y });
    }
  }
  while (world.orbs.length < CONFIG.orbFieldCount) spawnOrb(world, false);

  // --- power pickups ---
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const u = world.pickups[i];
    const dx = u.x - p.x;
    const dy = u.y - p.y;
    if (dx * dx + dy * dy < (u.r + p.radius + 4) * (u.r + p.radius + 4)) {
      world.pickups.splice(i, 1);
      events.push({ type: 'power', kind: u.kind, x: u.x, y: u.y });
    }
  }

  // --- hazard hits (skipped while invulnerable) ---
  if (!invulnerable) {
    let hitReason = null;
    for (const m of world.mines) {
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      if (dx * dx + dy * dy < (m.r + p.radius - 3) * (m.r + p.radius - 3)) {
        hitReason = 'VOID MINE';
        break;
      }
    }
    if (!hitReason) {
      for (const a of world.asteroids) {
        const dx = a.x - p.x;
        const dy = a.y - p.y;
        if (dx * dx + dy * dy < (a.r * 0.85 + p.radius - 4) * (a.r * 0.85 + p.radius - 4)) {
          hitReason = 'ASTEROID';
          break;
        }
      }
    }
    if (hitReason) {
      if (nowMs < p.shieldUntil) {
        // Shield eats the hit: break the shield, clear nearby mines' edge.
        p.shieldUntil = 0;
        p.invulnerableUntil = nowMs + 1200;
        burst(world, p.x, p.y, '#6ea8ff', 22, 200);
        events.push({ type: 'shieldBreak', reason: hitReason });
      } else {
        p.invulnerableUntil = nowMs + CONFIG.invulnerableMs;
        burst(world, p.x, p.y, '#ff5a5a', 30, 260);
        burst(world, p.x, p.y, '#ffd27d', 16, 180);
        floater(world, p.x, p.y - 30, `HIT BY ${hitReason}!`, '#ff7b7b');
        events.push({ type: 'hit', reason: hitReason });
      }
    }
  }

  // --- particles & floaters ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  return events;
}

export { burst, floater };
