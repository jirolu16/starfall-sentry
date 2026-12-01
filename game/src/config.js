// Starfall Sentry: every tunable number for the game lives here, so a wave's
// feel can be changed without touching the code that moves things.
export const VIEW = { width: 960, height: 600 };
export const PLATFORM_Y = 548; // top edge of the sentry platform
export const DEFENSE_LINE_Y = 566; // a drone crossing this costs a life
export const PLAYER = {
  startLives: 3,
  width: 46,
  height: 34,
  speed: 340, // px per second along the platform
  baseFireInterval: 0.21, // seconds between shots
  rapidFireInterval: 0.085,
  shotSpeed: 640,
  shotRadius: 4,
  rapidSeconds: 8,
  spreadSeconds: 8,
  comboWindowSeconds: 2.5,
  invulnerableSeconds: 1.6,
};
export const WAVE_COUNT = 12;
export const BOSS_WAVES = [4, 8, 12];
export const BOSS_HP = { 4: 34, 8: 58, 12: 96 };
export const COMBO_STEP = 5; // every 5 chained kills raises the multiplier
export const COMBO_MAX = 8;
export const POWERUP_DROP_CHANCE = 0.14;
export const POWERUP_FALL_SPEED = 95;
// Drone roster: one row per type. hp is hits to kill, score is the base
// points before the combo multiplier, speed is the fall speed at wave 1.
export const DRONES = {
  drifter: { hp: 1, score: 50, speed: 62, radius: 15, color: '#ff8fa3', label: 'drifter' },
  weaver: { hp: 1, score: 80, speed: 74, radius: 14, color: '#c77dff', label: 'weaver' },
  diver: { hp: 2, score: 120, speed: 46, radius: 16, color: '#ffb703', label: 'diver' },
  carrier: { hp: 2, score: 150, speed: 52, radius: 20, color: '#80ed99', label: 'carrier' },
  shielded: { hp: 3, score: 200, speed: 56, radius: 17, color: '#4dd8ff', label: 'shielded' },
  mite: { hp: 1, score: 30, speed: 150, radius: 9, color: '#b7f26d', label: 'mite' },
};
// Which types a wave may spawn, and how often each is picked (weights).
export function waveTypeTable(wave) {
  if (wave <= 1) return [['drifter', 1]];
  if (wave === 2) return [['drifter', 3], ['weaver', 2]];
  if (wave === 3) return [['drifter', 3], ['weaver', 2], ['diver', 2]];
  if (wave <= 5) return [['drifter', 3], ['weaver', 2], ['diver', 2], ['carrier', 1]];
  return [['drifter', 3], ['weaver', 3], ['diver', 2], ['carrier', 2], ['shielded', 2]];
}
// How many drones a wave throws, and how fast they come.
export function waveSize(wave) {
  return 7 + wave * 3;
}
export function waveSpawnGap(wave) {
  return Math.max(0.34, 1.05 - wave * 0.055);
}
export function waveSpeedMul(wave) {
  return 1 + (wave - 1) * 0.09;
}
export const POWERUPS = {
  rapid: { color: '#ffd166', label: 'RAPID FIRE' },
  spread: { color: '#c77dff', label: 'SPREAD SHOT' },
  shield: { color: '#4dd8ff', label: 'SHIELD' },
  bomb: { color: '#ff4d6d', label: 'BOMB' },
};
export const POWERUP_KINDS = ['rapid', 'spread', 'shield', 'bomb'];

export const COLORS = {
  skyTop: '#070b1e',
  skyBottom: '#131a3a',
  platform: '#2b3358',
  platformEdge: '#6f7fc9',
  line: '#ff4d6d',
  hull: '#ffd166',
  barrel: '#f4f1de',
  accent: '#4dd8ff',
  danger: '#ff4d6d',
  text: '#eef2ff',
  dim: '#9aa5d6',
};
