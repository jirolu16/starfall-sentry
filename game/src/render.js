// All drawing: the starfield, the platform, every entity, and the HUD and
// screens. Nothing here mutates game state; it only reads it.
import { COLORS, DEFENSE_LINE_Y, PLATFORM_Y, VIEW, WAVE_COUNT } from './config.js';
import { DRONES, POWERUPS } from './config.js';
import { comboMultiplier } from './player.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of state.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.twinkle + star.phase);
    ctx.globalAlpha = twinkle * star.alpha;
    ctx.fillStyle = star.color;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // Distant planet and a crescent moon for the signature look.
  ctx.fillStyle = '#3a2d6b';
  ctx.beginPath();
  ctx.arc(846, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b4a9e';
  ctx.beginPath();
  ctx.arc(836, 84, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f1de';
  ctx.beginPath();
  ctx.arc(96, 74, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.skyTop;
  ctx.beginPath();
  ctx.arc(104, 68, 19, 0, Math.PI * 2);
  ctx.fill();
}
export function drawPlatform(ctx) {
  ctx.fillStyle = COLORS.platform;
  ctx.fillRect(0, PLATFORM_Y, VIEW.width, VIEW.height - PLATFORM_Y);
  ctx.fillStyle = COLORS.platformEdge;
  ctx.fillRect(0, PLATFORM_Y, VIEW.width, 4);
  // Hazard chevrons along the platform edge.
  ctx.fillStyle = '#ffd166';
  for (let x = 14; x < VIEW.width; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, PLATFORM_Y + 12);
    ctx.lineTo(x + 12, PLATFORM_Y + 24);
    ctx.lineTo(x + 24, PLATFORM_Y + 12);
    ctx.lineTo(x + 12, PLATFORM_Y + 18);
    ctx.closePath();
    ctx.fill();
  }
  // The defence line: cross it and a life is lost.
  ctx.strokeStyle = COLORS.line;
  ctx.globalAlpha = 0.55 + 0.3 * Math.sin(Date.now() / 300);
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, DEFENSE_LINE_Y);
  ctx.lineTo(VIEW.width, DEFENSE_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}
function drawDrone(ctx, drone) {
  const spec = DRONES[drone.kind];
  ctx.save();
  ctx.translate(drone.x, drone.y);
  if (drone.flash > 0) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = spec.color;
  }
  if (drone.kind === 'drifter') {
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1430';
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (drone.kind === 'weaver') {
    ctx.rotate(Math.sin(drone.age * 3) * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const px = Math.cos(a) * drone.radius;
      const py = Math.sin(a) * drone.radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (drone.kind === 'diver') {
    ctx.beginPath();
    ctx.moveTo(0, drone.radius + 6);
    ctx.lineTo(-drone.radius, -drone.radius * 0.7);
    ctx.lineTo(0, -drone.radius * 0.3);
    ctx.lineTo(drone.radius, -drone.radius * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (drone.kind === 'carrier') {
    roundRect(ctx, -drone.radius, -drone.radius * 0.8, drone.radius * 2, drone.radius * 1.6, 6);
    ctx.fill();
    ctx.fillStyle = '#1b1430';
    ctx.fillRect(-drone.radius * 0.5, -4, drone.radius, 8);
  } else if (drone.kind === 'shielded') {
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (drone.maxHp > 1) {
    ctx.fillStyle = '#1b1430';
    ctx.fillRect(drone.x - 16, drone.y - drone.radius - 12, 32, 5);
    ctx.fillStyle = drone.flash > 0 ? '#ffffff' : spec.color;
    ctx.fillRect(drone.x - 16, drone.y - drone.radius - 12, 32 * (drone.hp / drone.maxHp), 5);
  }
}
function drawBoss(ctx, boss) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.fillStyle = boss.flash > 0 ? '#ffffff' : '#ff4d6d';
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(-52, -18);
  ctx.lineTo(-30, -40);
  ctx.lineTo(0, -28);
  ctx.lineTo(30, -40);
  ctx.lineTo(52, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b1430';
  ctx.beginPath();
  ctx.arc(0, -6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, -6, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawPlayer(ctx, player, state) {
  ctx.save();
  if (player.invulnTimer > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(player.x, player.y);
  // Shield ring.
  if (player.shield) {
    ctx.strokeStyle = '#4dd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Base and dome.
  ctx.fillStyle = COLORS.hull;
  roundRect(ctx, -23, -14, 46, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.barrel;
  ctx.beginPath();
  ctx.arc(0, -10, 13, 0, Math.PI * 2);
  ctx.fill();
  // Barrel, rotated to the aim angle.
  ctx.save();
  ctx.translate(0, -10);
  ctx.rotate(player.angle);
  ctx.fillStyle = '#8d99c9';
  ctx.fillRect(-4, -26, 8, 26);
  ctx.fillStyle = COLORS.barrel;
  ctx.fillRect(-5, -30, 10, 8);
  ctx.restore();
  ctx.restore();
}
function drawPowerUp(ctx, power) {
  const spec = POWERUPS[power.kind];
  const bob = Math.sin(power.age * 4) * 2;
  ctx.save();
  ctx.translate(power.x, power.y + bob);
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.arc(0, 0, power.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, power.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#141126';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letter = { rapid: 'R', spread: 'S', shield: 'H', bomb: 'B' }[power.kind];
  ctx.fillText(letter, 0, 1);
  ctx.restore();
}
export function drawWorld(ctx, state) {
  ctx.save();
  if (state.shake > 0.3) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBackground(ctx, state);
  drawPlatform(ctx);
  for (const power of state.powerUps) drawPowerUp(ctx, power);
  for (const drone of state.drones) drawDrone(ctx, drone);
  if (state.boss && !state.boss.dead) drawBoss(ctx, state.boss);
  for (const shot of state.shots) {
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  if (state.screen !== 'title') drawPlayer(ctx, state.player, state);
  ctx.restore();
}
function drawHud(ctx, state) {
  const player = state.player;
  ctx.textBaseline = 'alphabetic';
  // Lives in the top-left corner, as little cannon icons.
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 30);
  for (let i = 0; i < player.lives; i += 1) {
    ctx.fillStyle = COLORS.hull;
    ctx.beginPath();
    ctx.arc(28 + i * 26, 48, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Score at the top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${player.score.toLocaleString('en-US')}`, VIEW.width / 2, 34);
  const mult = comboMultiplier(player);
  if (mult > 1) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`COMBO x${mult}  (${player.combo} kills)`, VIEW.width / 2, 58);
  }
  // Wave number at the top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`WAVE ${state.wave} / ${WAVE_COUNT}`, VIEW.width - 16, 32);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px sans-serif';
  ctx.fillText(`BEST ${state.best.toLocaleString('en-US')}`, VIEW.width - 16, 54);
  // Boss health bar under the score.
  if (state.boss && !state.boss.dead && state.boss.entered) {
    const w = 320;
    const x = (VIEW.width - w) / 2;
    const y = 66;
    ctx.fillStyle = '#1b1430';
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(x, y, w * (state.boss.hp / state.boss.maxHp), 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 12);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STARFALL BOSS', VIEW.width / 2, y + 26);
  }
  // Active power-up timers, bottom left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  let line = 0;
  if (player.rapidTimer > 0) { ctx.fillStyle = '#ffd166'; ctx.fillText(`RAPID ${Math.ceil(player.rapidTimer)}s`, 16, VIEW.height - 16 - line * 18); line += 1; }
  if (player.spreadTimer > 0) { ctx.fillStyle = '#c77dff'; ctx.fillText(`SPREAD ${Math.ceil(player.spreadTimer)}s`, 16, VIEW.height - 16 - line * 18); line += 1; }
  if (player.shield) { ctx.fillStyle = '#4dd8ff'; ctx.fillText('SHIELD READY', 16, VIEW.height - 16 - line * 18); }
  // Between-wave banner.
  if (state.bannerTimer > 0 && state.banner) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(state.banner, VIEW.width / 2, VIEW.height / 2 - 30);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(state.wave === 1 ? 'Shoot the drones before they cross the red line!' : 'Get ready...', VIEW.width / 2, VIEW.height / 2 + 6);
    ctx.globalAlpha = 1;
  }
}
function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 22, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
function centerText(ctx, text, y, font, color) {
  ctx.textAlign = 'center';
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, y);
}
function drawTitle(ctx, state) {
  dimScreen(ctx);
  centerText(ctx, 'STARFALL', 190, 'bold 72px sans-serif', '#ffd166');
  centerText(ctx, 'SENTRY', 258, 'bold 72px sans-serif', '#4dd8ff');
  centerText(ctx, 'Hold the line against 12 waves of falling drones.', 312, '20px sans-serif', COLORS.text);
  centerText(ctx, 'MOUSE aims  •  CLICK / HOLD fires  •  A / D or arrows move', 352, '17px sans-serif', COLORS.dim);
  centerText(ctx, 'Catch falling power-ups: R rapid, S spread, H shield, B bomb.', 380, '17px sans-serif', COLORS.dim);
  centerText(ctx, 'M toggles music  •  3 lives  •  a drone crossing the red line costs one', 408, '17px sans-serif', COLORS.dim);
  if (Math.floor(state.time * 2) % 2 === 0) centerText(ctx, 'CLICK TO START', 470, 'bold 26px sans-serif', '#ffffff');
  if (state.best > 0) centerText(ctx, `BEST ${state.best.toLocaleString('en-US')}`, 512, '16px sans-serif', COLORS.dim);
}
function drawStats(ctx, state, lines) {
  let y = 330;
  for (const line of lines) {
    centerText(ctx, line, y, '19px sans-serif', COLORS.text);
    y += 30;
  }
}
function drawGameOver(ctx, state) {
  dimScreen(ctx);
  centerText(ctx, 'GAME OVER', 200, 'bold 64px sans-serif', '#ff4d6d');
  centerText(ctx, `FINAL SCORE  ${state.player.score.toLocaleString('en-US')}`, 268, 'bold 28px sans-serif', '#ffffff');
  const accuracy = state.player.shotsFired > 0 ? Math.round((100 * state.player.shotsHit) / state.player.shotsFired) : 0;
  drawStats(ctx, state, [
    `Waves cleared: ${state.wavesCleared} / ${WAVE_COUNT}`,
    `Drones destroyed: ${state.player.kills}`,
    `Accuracy: ${accuracy}%  (${state.player.shotsHit} / ${state.player.shotsFired} hits)`,
    `Best combo: x${state.bestCombo}  •  Best score: ${state.best.toLocaleString('en-US')}`,
  ]);
  if (Math.floor(state.time * 2) % 2 === 0) centerText(ctx, 'Press R or CLICK to play again', 500, 'bold 22px sans-serif', '#ffffff');
}
function drawVictory(ctx, state) {
  dimScreen(ctx);
  centerText(ctx, 'VICTORY!', 200, 'bold 64px sans-serif', '#ffd166');
  centerText(ctx, 'All 12 waves held. The starfield is safe tonight.', 252, '20px sans-serif', COLORS.text);
  centerText(ctx, `FINAL SCORE  ${state.player.score.toLocaleString('en-US')}`, 300, 'bold 28px sans-serif', '#ffffff');
  const accuracy = state.player.shotsFired > 0 ? Math.round((100 * state.player.shotsHit) / state.player.shotsFired) : 0;
  drawStats(ctx, state, [
    `Waves cleared: 12 / 12`,
    `Drones destroyed: ${state.player.kills}`,
    `Accuracy: ${accuracy}%  (${state.player.shotsHit} / ${state.player.shotsFired} hits)`,
    `Best combo: x${state.bestCombo}  •  Best score: ${state.best.toLocaleString('en-US')}`,
  ]);
  if (Math.floor(state.time * 2) % 2 === 0) centerText(ctx, 'Press R or CLICK to play again', 500, 'bold 22px sans-serif', '#ffffff');
}
export function draw(ctx, state) {
  drawWorld(ctx, state);
  if (state.screen === 'play' || state.screen === 'over' || state.screen === 'victory') drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'over') drawGameOver(ctx, state);
  else if (state.screen === 'victory') drawVictory(ctx, state);
}

