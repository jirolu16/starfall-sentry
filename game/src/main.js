// Starfall Sentry: the orchestrator. createState builds a fresh game,
// step advances it one fixed tick (used by the live loop and by the
// screenshot stager alike), and the bottom wires up the canvas loop.
import { DEFENSE_LINE_Y, PLATFORM_Y, POWERUP_DROP_CHANCE, POWERUP_KINDS, VIEW, WAVE_COUNT } from './config.js';
import { mulberry32 } from './random.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { createPlayer, updatePlayer, addKill, resetCombo, applyPowerUp, detonateBomb, comboMultiplier } from './player.js';
import { updateDrone, updateBoss, updateShot, updatePowerUp, updateParticles, spawnExplosion, circlesHit, splitCarrier, makePowerUp, makeDrone } from './entities.js';
import { DRONES } from './config.js';
import { startWave, updateWave, waveCleared } from './waves.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

export function createState(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: rng() < 0.12 ? 3 : rng() < 0.4 ? 2 : 1,
      alpha: 0.4 + rng() * 0.6,
      twinkle: 0.6 + rng() * 2.4,
      phase: rng() * Math.PI * 2,
      color: rng() < 0.75 ? '#ffffff' : rng() < 0.5 ? '#ffd166' : '#4dd8ff',
    });
  }
  const state = {
    seed,
    rng,
    screen: 'title',
    time: 0,
    stars,
    player: createPlayer(),
    drones: [],
    shots: [],
    powerUps: [],
    particles: [],
    boss: null,
    spawnQueue: [],
    wave: 0,
    wavesCleared: 0,
    waveTime: 0,
    betweenWaves: false,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    best: 0,
    bestCombo: 0,
    bossSpawned: false,
    alarmPlayed: false,
    bombQueued: false,
    sound: new Sound(),
    killDrone: null, // set below (needs state itself)
    killBoss: null,
  };
  try {
    const saved = Number(window.localStorage.getItem('starfall-best'));
    if (Number.isFinite(saved)) state.best = saved;
  } catch { /* no storage in some contexts */ }
  state.killDrone = (drone, byBomb) => killDrone(state, drone, byBomb);
  state.killBoss = () => killBoss(state);
  return state;
}
function killDrone(state, drone, byBomb) {
  if (drone.dead) return;
  drone.dead = true;
  const spec = DRONES[drone.kind];
  spawnExplosion(state.particles, drone.x, drone.y, spec.color, drone.kind === 'carrier' ? 28 : 20, state.rng);
  state.sound.explosion();
  addKill(state.player, drone.score);
  if (state.player.combo > 0) {
    const mult = comboMultiplier(state.player);
    if (mult > state.bestCombo) state.bestCombo = mult;
  }
  if (drone.kind === 'carrier') {
    for (const mite of splitCarrier(drone, state.wave, state.rng)) state.drones.push(mite);
  }
  if (!byBomb && state.rng() < POWERUP_DROP_CHANCE) {
    const kind = POWERUP_KINDS[Math.floor(state.rng() * POWERUP_KINDS.length)];
    state.powerUps.push(makePowerUp(kind, drone.x, drone.y));
  }
}
function killBoss(state) {
  const boss = state.boss;
  if (!boss || boss.dead) return;
  boss.dead = true;
  spawnExplosion(state.particles, boss.x, boss.y, '#ff4d6d', 60, state.rng);
  spawnExplosion(state.particles, boss.x, boss.y, '#ffd166', 40, state.rng);
  state.sound.explosion();
  state.shake = 16;
  addKill(state.player, boss.score);
  state.player.score += 500; // boss bonus, on top of the kill value
}
function hurtPlayer(state) {
  const player = state.player;
  if (player.invulnTimer > 0) return;
  if (player.shield) {
    player.shield = false;
    player.invulnTimer = 1.2;
    state.sound.hurt();
    state.shake = 8;
    return;
  }
  player.lives -= 1;
  player.invulnTimer = 1.6;
  resetCombo(player);
  state.shake = 12;
  state.sound.hurt();
  if (player.lives <= 0) endGame(state);
}
function endGame(state) {
  state.screen = 'over';
  saveBest(state);
}
function saveBest(state) {
  if (state.player.score > state.best) {
    state.best = state.player.score;
    try { window.localStorage.setItem('starfall-best', String(state.best)); } catch { /* ignore */ }
  }
}
export function startGame(state) {
  state.player = createPlayer();
  state.drones = [];
  state.shots = [];
  state.powerUps = [];
  state.particles = [];
  state.boss = null;
  state.wavesCleared = 0;
  state.bestCombo = 0;
  state.shake = 0;
  state.screen = 'play';
  startWave(state, 1);
}
/** One fixed tick of the game. Pure enough that the screenshot stager can
 * run hundreds of them synchronously and freeze on a real frame. */
export function step(state, input, dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.screen === 'title' || state.screen === 'over' || state.screen === 'victory') {
    updateParticles(state.particles, dt);
    return;
  }
  updatePlayer(state.player, input, dt, state);
  updateWave(state, dt);
  if (state.bombQueued) detonateBomb(state.player, state);
  for (const drone of state.drones) updateDrone(drone, dt);
  if (state.boss && !state.boss.dead) {
    updateBoss(state.boss, dt);
    if (state.boss.entered && !state.alarmPlayed) {
      state.alarmPlayed = true;
      state.sound.alarm();
    }
    if (state.boss.spawnTimer <= 0 && state.boss.entered) {
      state.boss.spawnTimer = 2.6;
      for (let i = 0; i < 2; i += 1) {
        const escort = makeDrone('drifter', state.boss.x + (i === 0 ? -40 : 40), state.boss.y + 30, state.wave, state.rng);
        state.drones.push(escort);
      }
    }
  }
  for (const shot of state.shots) updateShot(shot, dt);
  for (const power of state.powerUps) updatePowerUp(power, dt);
  updateParticles(state.particles, dt);
  resolveCollisions(state);
  // Sweep the dead.
  state.drones = state.drones.filter((d) => !d.dead);
  state.shots = state.shots.filter((s) => !s.dead);
  state.powerUps = state.powerUps.filter((p) => !p.dead);
  // Wave flow.
  if (state.screen === 'play' && !state.betweenWaves && waveCleared(state)) {
    state.wavesCleared = state.wave;
    state.player.score += 100 * state.wave;
    state.sound.waveClear();
    if (state.wave >= WAVE_COUNT) {
      state.screen = 'victory';
      saveBest(state);
    } else {
      startWave(state, state.wave + 1);
    }
  }
}
function resolveCollisions(state) {
  const player = state.player;
  const cannon = { x: player.x, y: player.y - 8, radius: 24 };
  // Shots vs drones and the boss.
  for (const shot of state.shots) {
    if (shot.dead) continue;
    for (const drone of state.drones) {
      if (drone.dead) continue;
      if (circlesHit(shot, drone)) {
        shot.dead = true;
        player.shotsHit += 1;
        drone.hp -= 1;
        drone.flash = 0.12;
        if (drone.hp <= 0) killDrone(state, drone, false);
        break;
      }
    }
    if (shot.dead) continue;
    if (state.boss && !state.boss.dead && state.boss.entered && circlesHit(shot, state.boss)) {
      shot.dead = true;
      player.shotsHit += 1;
      state.boss.hp -= 1;
      state.boss.flash = 0.1;
      spawnExplosion(state.particles, shot.x, shot.y, '#ffd166', 3, state.rng);
      if (state.boss.hp <= 0) killBoss(state);
    }
  }
  // Drones crossing the line, or ramming the cannon.
  for (const drone of state.drones) {
    if (drone.dead) continue;
    if (drone.y - drone.radius > DEFENSE_LINE_Y) {
      drone.dead = true;
      resetCombo(player);
      if (player.invulnTimer <= 0) hurtPlayer(state);
      continue;
    }
    if (circlesHit(drone, cannon)) {
      drone.dead = true;
      spawnExplosion(state.particles, drone.x, drone.y, DRONES[drone.kind].color, 10, state.rng);
      resetCombo(player);
      hurtPlayer(state);
    }
  }
  // Power-ups: caught by the cannon.
  for (const power of state.powerUps) {
    if (power.dead) continue;
    if (power.y > PLATFORM_Y - 6 && Math.abs(power.x - player.x) < 42) {
      power.dead = true;
      applyPowerUp(player, power.kind, state);
    } else if (power.y > VIEW.height + 20) {
      power.dead = true;
    }
  }
}
// ---- boot: live play, or a staged screenshot scene from ?shot= ----
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '20261201', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261201;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const state = createState(seed);
const shotName = params.get('shot');
if (shotName) {
  // Screenshot mode: no sound, no live loop; stage the scene from the
  // game's own systems, draw one frame, and signal readiness.
  state.sound.enabled = false;
  stageShot(shotName, state);
  draw(ctx, state);
  window.__ready = true;
} else {
  let last = performance.now();
  let mWasDown = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const mDown = input.keys.has('KeyM');
    if (mDown && !mWasDown) state.sound.toggleMusic();
    mWasDown = mDown;
    if (state.screen === 'title' && (input.clicked || input.anyKey)) {
      input.clicked = false;
      input.anyKey = false;
      state.sound.unlock();
      startGame(state);
    } else if ((state.screen === 'over' || state.screen === 'victory') && (input.clicked || input.keys.has('KeyR'))) {
      input.clicked = false;
      input.anyKey = false;
      input.keys.delete('KeyR');
      startGame(state);
    } else {
      input.clicked = false;
      input.anyKey = false;
    }
    step(state, input, dt);
    draw(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
// A small handle for smoke tests and debugging.
window.__starfall = {
  state,
  screen: () => state.screen,
  score: () => state.player.score,
  lives: () => state.player.lives,
  wave: () => state.wave,
};



