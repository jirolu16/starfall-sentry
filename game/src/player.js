// The sentry cannon: movement along the platform, aiming, firing, and the
// timers for rapid fire, spread shot, shield and invulnerability.
import { PLATFORM_Y, PLAYER, VIEW } from './config.js';
import { makeShot } from './entities.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: PLATFORM_Y - 14,
    angle: 0,
    lives: PLAYER.startLives,
    fireTimer: 0,
    rapidTimer: 0,
    spreadTimer: 0,
    shield: false,
    invulnTimer: 0,
    shotsFired: 0,
    shotsHit: 0,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    score: 0,
  };
}
export function comboMultiplier(player) {
  return Math.min(1 + Math.floor(player.combo / 5), 8);
}
export function addKill(player, baseScore) {
  player.kills += 1;
  player.combo += 1;
  player.comboTimer = PLAYER.comboWindowSeconds;
  player.score += baseScore * comboMultiplier(player);
}
export function resetCombo(player) {
  player.combo = 0;
  player.comboTimer = 0;
}
export function updatePlayer(player, input, dt, state) {
  player.x += input.moveDir() * PLAYER.speed * dt;
  const half = PLAYER.width / 2;
  if (player.x < half + 8) player.x = half + 8;
  if (player.x > VIEW.width - half - 8) player.x = VIEW.width - half - 8;
  player.angle = input.aimAngle(player.x, player.y - 10);
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.rapidTimer > 0) player.rapidTimer -= dt;
  if (player.spreadTimer > 0) player.spreadTimer -= dt;
  if (player.comboTimer > 0) {
    player.comboTimer -= dt;
    if (player.comboTimer <= 0) resetCombo(player);
  }
  player.fireTimer -= dt;
  if (input.fireHeld() && player.fireTimer <= 0 && state.screen === 'play') {
    fire(player, state);
  }
}
function fire(player, state) {
  const interval = player.rapidTimer > 0 ? PLAYER.rapidFireInterval : PLAYER.baseFireInterval;
  player.fireTimer = interval;
  const angles = player.spreadTimer > 0 ? [-0.17, 0, 0.17] : [0];
  for (const offset of angles) {
    const angle = player.angle + offset;
    state.shots.push(makeShot(
      player.x + Math.sin(angle) * 30,
      player.y - 10 - Math.cos(angle) * 30,
      angle,
      PLAYER.shotSpeed,
    ));
    player.shotsFired += 1;
  }
  state.sound.shot();
}
export function applyPowerUp(player, kind, state) {
  if (kind === 'rapid') player.rapidTimer = PLAYER.rapidSeconds;
  else if (kind === 'spread') player.spreadTimer = PLAYER.spreadSeconds;
  else if (kind === 'shield') player.shield = true;
  else if (kind === 'bomb') state.bombQueued = true; // main.js clears the screen
  state.sound.powerUp();
}
/** The bomb's screen-clear, run by main.js so every kill goes through one path. */
export function detonateBomb(player, state) {
  state.shake = 14;
  for (const drone of state.drones) {
    if (drone.dead) continue;
    state.killDrone(drone, true);
  }
  if (state.boss && !state.boss.dead) {
    state.boss.hp -= 12;
    state.boss.flash = 0.2;
    if (state.boss.hp <= 0) state.killBoss();
  }
  state.bombQueued = false;
}

