// Everything that flies, falls or bursts: drones, the boss, shots,
// power-ups and explosion particles. Each factory returns a plain object;
// each update mutates it in place and returns nothing.
import { DRONES, PLATFORM_Y, POWERUP_FALL_SPEED, VIEW } from './config.js';
import { range } from './random.js';

let nextId = 1;
export function makeDrone(kind, x, y, wave, rng) {
  const spec = DRONES[kind];
  const speedMul = 1 + (wave - 1) * 0.09;
  return {
    id: nextId += 1,
    kind, x, y,
    baseX: x,
    hp: spec.hp, maxHp: spec.hp,
    radius: spec.radius,
    score: spec.score,
    speed: spec.speed * speedMul * range(rng, 0.9, 1.1),
    age: 0,
    phase: rng() * Math.PI * 2,
    weaveAmp: 46 + rng() * 26,
    diveBoost: 0,
    flash: 0,
    dead: false,
  };
}
export function updateDrone(drone, dt) {
  drone.age += dt;
  if (drone.flash > 0) drone.flash -= dt;
  const kind = drone.kind;
  if (kind === 'weaver') {
    drone.y += drone.speed * dt;
    drone.x = drone.baseX + Math.sin(drone.age * 2.4 + drone.phase) * drone.weaveAmp;
  } else if (kind === 'diver') {
    drone.diveBoost = Math.min(2.6, drone.diveBoost + dt * 0.9);
    drone.y += drone.speed * drone.diveBoost * dt;
  } else if (kind === 'mite') {
    drone.y += drone.speed * dt;
    drone.x += Math.sin(drone.age * 5 + drone.phase) * 30 * dt;
  } else {
    drone.y += drone.speed * dt;
  }
  if (drone.x < drone.radius) drone.x = drone.radius;
  if (drone.x > VIEW.width - drone.radius) drone.x = VIEW.width - drone.radius;
}
export function makeBoss(wave, rng) {
  const hp = { 4: 34, 8: 58, 12: 96 }[wave] ?? 40;
  return {
    id: nextId += 1,
    kind: 'boss',
    x: VIEW.width / 2, y: -70,
    targetY: 118,
    hp, maxHp: hp,
    radius: 52,
    score: 1500 + wave * 250,
    age: 0,
    phase: rng() * Math.PI * 2,
    spawnTimer: 2.4,
    flash: 0,
    dead: false,
    entered: false,
  };
}
export function updateBoss(boss, dt) {
  boss.age += dt;
  if (boss.flash > 0) boss.flash -= dt;
  if (!boss.entered) {
    boss.y += 90 * dt;
    if (boss.y >= boss.targetY) { boss.y = boss.targetY; boss.entered = true; }
    return;
  }
  boss.x = VIEW.width / 2 + Math.sin(boss.age * 0.55 + boss.phase) * 300;
  boss.y = boss.targetY + Math.sin(boss.age * 1.1) * 14;
  boss.spawnTimer -= dt;
}
export function makePowerUp(kind, x, y) {
  return { id: nextId += 1, kind, x, y, radius: 14, age: 0, dead: false };
}
export function updatePowerUp(power, dt) {
  power.age += dt;
  power.y += POWERUP_FALL_SPEED * dt;
}
export function makeShot(x, y, angle, speed) {
  return {
    x, y,
    vx: Math.sin(angle) * speed,
    vy: -Math.cos(angle) * speed,
    radius: 4,
    dead: false,
  };
}
export function updateShot(shot, dt) {
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt;
  if (shot.y < -12 || shot.x < -12 || shot.x > VIEW.width + 12) shot.dead = true;
}
export function makeParticle(x, y, color, rng) {
  const angle = rng() * Math.PI * 2;
  const speed = 40 + rng() * 190;
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 0.45 + rng() * 0.35,
    age: 0,
    size: 3 + rng() * 5,
    color,
  };
}
export function spawnExplosion(particles, x, y, color, count, rng) {
  for (let i = 0; i < count; i += 1) particles.push(makeParticle(x, y, color, rng));
}
export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}
export function platformY() {
  return PLATFORM_Y;
}
/** A carrier bursts into two fast mites when it dies. */
export function splitCarrier(carrier, wave, rng) {
  return [
    makeDrone('mite', carrier.x - 16, carrier.y + 6, wave, rng),
    makeDrone('mite', carrier.x + 16, carrier.y + 6, wave, rng),
  ];
}

