// Screenshot scenes behind ?shot=action|boss|combo|gameover. Each one plays
// the real rules forward from a fresh game for a fixed number of steps,
// steered by a simple autopilot (aim at the lowest drone, fire, drift under
// it, chase falling power-ups), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { VIEW } from './config.js';
import { startWave } from './waves.js';
import { makePowerUp } from './entities.js';
import { step, startGame } from './main.js';

const STEP = 1 / 60;
/** An input stand-in with the same methods the live Input has. */
class AutoInput {
  constructor() {
    this.mouseX = VIEW.width / 2;
    this.mouseY = 100;
    this.mouseDown = false;
    this.keys = new Set();
    this.move = 0;
  }
  moveDir() { return this.move; }
  fireHeld() { return this.mouseDown; }
  aimAngle(fromX, fromY) {
    const dx = this.mouseX - fromX;
    const dy = this.mouseY - fromY;
    let angle = Math.atan2(dx, -dy);
    const limit = Math.PI / 2 - 0.08;
    if (angle > limit) angle = limit;
    if (angle < -limit) angle = -limit;
    return angle;
  }
}
/** Point the autopilot at the most urgent target and keep firing. */
function steer(state, input) {
  const player = state.player;
  let target = null;
  let targetY = -Infinity;
  for (const drone of state.drones) {
    if (drone.y > targetY) { targetY = drone.y; target = drone; }
  }
  if (state.boss && !state.boss.dead && state.boss.entered) target = state.boss;
  if (target) {
    input.mouseX = target.x;
    input.mouseY = target.y;
    input.mouseDown = true;
  } else {
    input.mouseDown = false;
  }
  // Chase a falling power-up when one is close to the platform.
  let power = null;
  for (const p of state.powerUps) {
    if (p.y > 300 && (!power || p.y > power.y)) power = p;
  }
  if (power) {
    input.move = power.x > player.x + 10 ? 1 : power.x < player.x - 10 ? -1 : 0;
  } else if (target) {
    input.move = target.x > player.x + 12 ? 1 : target.x < player.x - 12 ? -1 : 0;
  } else {
    input.move = 0;
  }
}
function run(state, input, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== 'play') break;
    if (pilot) pilot(state, input);
    step(state, input, STEP);
  }
}
function beginGame(state, wave) {
  // The live start path, then jump to the wave the scene needs.
  startGame(state);
  if (wave !== 1) startWave(state, wave);
}
export function stageShot(name, state) {
  const input = new AutoInput();
  if (name === 'boss') {
    beginGame(state, 4);
    run(state, input, 15, steer);
  } else if (name === 'combo') {
    beginGame(state, 3);
    // Play in short chunks and freeze the moment the combo is high and
    // the screen is busy, mid-wave, before a wave clear can reset it.
    let chunks = 0;
    while (chunks < 40 && state.screen === 'play') {
      run(state, input, 0.5, steer);
      chunks += 1;
      const mult = 1 + Math.floor(state.player.combo / 5);
      if (mult >= 3 && state.drones.length >= 4) break;
    }
    // Freeze on a burst: pop three drones through the real kill path so
    // the frame shows several explosions and a high multiplier.
    let popped = 0;
    for (const drone of [...state.drones]) {
      if (popped >= 3) break;
      if (drone.y > 180 && drone.y < 450) {
        state.killDrone(drone, false);
        popped += 1;
      }
    }
    if (popped === 0) {
      for (const drone of [...state.drones]) {
        if (popped >= 3) break;
        state.killDrone(drone, false);
        popped += 1;
      }
    }
    state.drones = state.drones.filter((d) => !d.dead);
    // Let the explosion particles spread for a fifth of a second so the
    // burst reads in the frozen frame, without firing or moving.
    for (let i = 0; i < 12; i += 1) step(state, new AutoInput(), STEP);
  } else if (name === 'gameover') {
    beginGame(state, 1);
    run(state, input, 22, steer); // play well first, so the score is real
    // Then stop shooting and let the drones finish the sentry off.
    const idle = new AutoInput();
    run(state, idle, 300, null);
  } else {
    // action: the cover, a mid-wave firefight with a power-up falling.
    beginGame(state, 3);
    run(state, input, 9, steer);
    // Keep playing until at least 5 drones are on screen, so the freeze
    // catches a busy mid-wave moment rather than a gap between waves.
    let extra = 0;
    while (state.drones.length < 5 && state.screen === 'play' && extra < 20) {
      run(state, input, 0.5, steer);
      extra += 1;
    }
    if (state.powerUps.length === 0) {
      state.powerUps.push(makePowerUp('rapid', state.player.x + 90, 260));
    }
  }
  state.bannerTimer = 0;
  state.banner = '';
  state.shake = 0;
  return state.screen;
}
