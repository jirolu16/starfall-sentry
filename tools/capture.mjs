// Capture Starfall Sentry's staged scenes as JPEG screenshots.
// Usage: node tools/capture.mjs <baseUrl> <outDir>
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:8080';
const outDir = process.argv[3] ?? 'shots-out';
mkdirSync(outDir, { recursive: true });
const scenes = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf-8'));

const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell',
});
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
for (const scene of scenes) {
  await page.goto(`${base}/${scene.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });
  await page.waitForTimeout(200);
  const png = `${outDir}/${scene.name.replace(/\.jpg$/, '.png')}`;
  await page.locator('#game').screenshot({ path: png });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', `${outDir}/${scene.name}`]);
  console.log('shot', scene.name);
}
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
