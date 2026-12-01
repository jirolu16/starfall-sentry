// Smoke test: title screen, start, fire, move, take a hit, game over path.
// Usage: node tools/smoke.mjs <baseUrl>
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:8080';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell',
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
await page.goto(`${base}/?seed=7`, { waitUntil: 'load' });
await page.waitForTimeout(600);
const state0 = await page.evaluate(() => ({ screen: window.__starfall.screen() }));
console.log('title screen:', JSON.stringify(state0));
await page.locator('#game').screenshot({ path: 'tools/smoke-title.png' });
const box = await page.locator('#game').boundingBox();
// Click to start.
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await page.waitForTimeout(500);
// Hold fire and wiggle.
await page.mouse.move(box.x + box.width / 2, box.y + 120);
await page.mouse.down();
await page.keyboard.down('KeyA');
await page.waitForTimeout(700);
await page.keyboard.up('KeyA');
await page.keyboard.down('KeyD');
await page.waitForTimeout(700);
await page.keyboard.up('KeyD');
await page.mouse.up();
const state1 = await page.evaluate(() => ({
  screen: window.__starfall.screen(),
  score: window.__starfall.score(),
  lives: window.__starfall.lives(),
  wave: window.__starfall.wave(),
}));
console.log('after play:', JSON.stringify(state1));
// Let it run idle: drones should cross and cost lives, proving the hit path.
await page.waitForTimeout(20000);
const state2 = await page.evaluate(() => ({
  screen: window.__starfall.screen(),
  score: window.__starfall.score(),
  lives: window.__starfall.lives(),
  wave: window.__starfall.wave(),
}));
console.log('after idle 20s:', JSON.stringify(state2));
await page.locator('#game').screenshot({ path: 'tools/smoke-play.png' });
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
