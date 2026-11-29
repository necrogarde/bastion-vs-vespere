// Maker captures: real Chromium renders of the game's deterministic legal-input scenes.
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const playwrightPath = process.env.PLAYWRIGHT_PATH ?? '/tmp/opencode/shots/node_modules/playwright-core/index.mjs';
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const out = process.argv[2] ?? 'screenshots';
const base = process.env.GAME_URL ?? 'http://127.0.0.1:8080/';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/home/ititekore/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
const requests = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('request', (request) => requests.push(request.url()));

const shots = [
  ['impact', '01-cover.jpg'],
  ['parry', '02-parade.jpg'],
  ['round', '03-round-winner.jpg'],
  ['victory', '04-match-winner.jpg'],
];
for (const [scene, name] of shots) {
  await page.goto(`${base}?shot=${scene}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
  const snapshot = await page.evaluate(() => window.necrogarde.snapshot());
  const path = join(out, name);
  await page.screenshot({ path, type: 'jpeg', quality: 94, animations: 'disabled' });
  const bytes = statSync(path).size;
  if (bytes > 262144) throw new Error(`${name} exceeds 256 KiB: ${bytes}`);
  console.log(`${name}: ${scene}, ${bytes} bytes, phase=${snapshot.phase}, hp=${snapshot.fighters.map((f) => f.health).join('/')}, particles=${snapshot.particles}`);
}

const external = requests.filter((url) => !url.startsWith(base));
if (external.length) throw new Error(`Unexpected requests: ${external.join(', ')}`);
if (errors.length) throw new Error(`Browser errors: ${errors.join(', ')}`);
console.log('Chromium render complete: no page errors, no external requests.');
await browser.close();
