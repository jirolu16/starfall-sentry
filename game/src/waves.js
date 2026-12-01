// Wave director: builds a wave's spawn queue from formation patterns and
// drips drones into the world on schedule. A boss wave still gets its
// escort drones, but the boss is the wave's centrepiece.
import { BOSS_WAVES, VIEW, waveSize, waveSpawnGap, waveTypeTable } from './config.js';
import { pickWeighted, range } from './random.js';
import { makeBoss, makeDrone } from './entities.js';

const FORMATIONS = ['line', 'vee', 'stream', 'scatter'];
function buildQueue(wave, rng) {
  const table = waveTypeTable(wave);
  const total = waveSize(wave);
  const gap = waveSpawnGap(wave);
  const queue = [];
  let time = 0.6;
  let remaining = total;
  while (remaining > 0) {
    const formation = FORMATIONS[Math.floor(rng() * FORMATIONS.length)];
    const group = Math.min(remaining, 3 + Math.floor(rng() * 4));
    const kind = pickWeighted(rng, table);
    if (formation === 'line') {
      const startX = range(rng, 90, VIEW.width - 90 - group * 70);
      for (let i = 0; i < group; i += 1) {
        queue.push({ at: time + i * 0.12, kind, x: startX + i * 70 });
      }
      time += group * 0.12 + gap * 1.4;
    } else if (formation === 'vee') {
      const cx = range(rng, 260, VIEW.width - 260);
      for (let i = 0; i < group; i += 1) {
        const off = (i - (group - 1) / 2) * 64;
        queue.push({ at: time + Math.abs(off) / 160, kind, x: cx + off });
      }
      time += gap * 2;
    } else if (formation === 'stream') {
      const x = range(rng, 70, VIEW.width - 70);
      for (let i = 0; i < group; i += 1) {
        queue.push({ at: time + i * gap * 0.7, kind, x: x + range(rng, -24, 24) });
      }
      time += group * gap * 0.7 + gap;
    } else {
      for (let i = 0; i < group; i += 1) {
        queue.push({ at: time + i * gap * 0.5, kind, x: range(rng, 60, VIEW.width - 60) });
      }
      time += group * gap * 0.5 + gap * 0.8;
    }
    remaining -= group;
  }
  return queue;
}
export function startWave(state, wave) {
  state.wave = wave;
  state.waveTime = 0;
  state.spawnQueue = buildQueue(wave, state.rng);
  state.bossSpawned = false;
  state.boss = null;
  state.banner = `WAVE ${wave}`;
  state.bannerTimer = 2.1;
  state.betweenWaves = true;
}
export function updateWave(state, dt) {
  state.waveTime += dt;
  if (state.betweenWaves) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) state.betweenWaves = false;
    return;
  }
  // Boss waves: the boss drops in a few seconds after the wave opens.
  if (BOSS_WAVES.includes(state.wave) && !state.bossSpawned && state.waveTime > 2.5) {
    state.boss = makeBoss(state.wave, state.rng);
    state.bossSpawned = true;
    state.alarmPlayed = false;
  }
  while (state.spawnQueue.length > 0 && state.spawnQueue[0].at <= state.waveTime) {
    const spawn = state.spawnQueue.shift();
    state.drones.push(makeDrone(spawn.kind, spawn.x, -30, state.wave, state.rng));
  }
}
export function waveCleared(state) {
  return (
    state.spawnQueue.length === 0 &&
    state.drones.length === 0 &&
    (state.boss === null || state.boss.dead)
  );
}
export function isBossWave(wave) {
  return BOSS_WAVES.includes(wave);
}

