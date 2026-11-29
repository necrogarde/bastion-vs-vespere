// Real keyboard/mouse playthrough. No scene parameter and no state mutation.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const playwrightPath = process.env.PLAYWRIGHT_PATH ?? '/tmp/opencode/shots/node_modules/playwright-core/index.mjs';
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const base = process.env.GAME_URL ?? 'http://127.0.0.1:8080/';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/home/ititekore/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const requests = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('request', (request) => requests.push(request.url()));
const snapshot = () => page.evaluate(() => window.necrogarde.snapshot());
const waitFight = () => page.waitForFunction(() => window.necrogarde.snapshot().phase === 'fight', null, { timeout: 6000 });

async function fresh() {
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.necrogarde?.version === '1.0.0');
  assert.equal((await snapshot()).phase, 'title');
  await page.keyboard.press('Space');
  await waitFight();
}

async function approach(player = 0, distance = 143) {
  const key = player === 0 ? 'd' : 'ArrowLeft';
  const before = await snapshot();
  const start = before.fighters[player].x;
  await page.keyboard.down(key);
  await page.waitForFunction(({ player, distance, start }) => {
    const state = window.necrogarde.snapshot();
    const a = state.fighters[player];
    const b = state.fighters[1 - player];
    return Math.abs(b.x - a.x) <= distance || Math.abs(a.x - start) > 650;
  }, { player, distance, start }, { timeout: 5000 });
  await page.keyboard.up(key);
}

await fresh();
const startX = (await snapshot()).fighters[0].x;
await approach(0);
const moved = await snapshot();
assert.ok(moved.fighters[0].x > startX + 100, 'Bastion moves with A/D');
await page.keyboard.press('g');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].attackKind === 'slam');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[1].health < 980, null, { timeout: 2500 });
const heavy = await snapshot();
assert.equal(heavy.fighters[0].range, 164);
assert.ok(heavy.hitstop > 0 || heavy.fighters[0].state === 'attack', 'impact freezes or remains in attack');
console.log('PASS keyboard movement + heavy hit + range + hitstop', JSON.stringify({ hp: heavy.fighters[1].health, hitstop: heavy.hitstop }));

await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].state === 'idle', null, { timeout: 3000 });
await page.keyboard.press('p');
await page.waitForFunction(() => document.getElementById('status').textContent === 'Pause.');
await page.keyboard.press('p');
await page.waitForFunction(() => document.getElementById('status').textContent === 'Combat repris.');
console.log('PASS pause and resume');

await fresh();
await approach(0, 145);
await page.keyboard.press('g');
await page.waitForFunction(() => {
  const attack = window.necrogarde.snapshot().fighters[0];
  return attack.attackKind === 'slam' && attack.stateFrame >= 40;
}, null, { timeout: 3000 });
await page.keyboard.press('f');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].attackKind === 'punch', null, { timeout: 2000 });
console.log('PASS attack input buffered through recovery');

await fresh();
await approach(0, 145);
await page.keyboard.down('ArrowDown');
await page.waitForTimeout(140);
await page.keyboard.press('g');
await page.waitForFunction(() => window.necrogarde.snapshot().hitSerial >= 1, null, { timeout: 2500 });
const block = await snapshot();
await page.keyboard.up('ArrowDown');
assert.equal(block.fighters[1].health, 980, 'guard takes no health damage');
assert.ok(block.fighters[1].guard < 100, 'guard costs guard gauge');
assert.ok(block.fighters[1].state === 'blockstun' || block.fighters[1].state === 'block');
console.log('PASS real held guard blocks', JSON.stringify({ guard: block.fighters[1].guard }));

await fresh();
await approach(0, 145);
await page.keyboard.press('g');
await page.waitForFunction(() => {
  const attack = window.necrogarde.snapshot().fighters[0];
  return attack.attackKind === 'slam' && attack.stateFrame >= 10;
}, null, { timeout: 2000 });
await page.keyboard.down('ArrowDown');
await page.waitForFunction(() => window.necrogarde.snapshot().hitSerial >= 1, null, { timeout: 2000 });
const parry = await snapshot();
await page.keyboard.up('ArrowDown');
assert.equal(parry.fighters[1].health, 980, 'perfect parry deals no damage');
assert.equal(parry.fighters[0].state, 'hitstun', 'parried attacker is staggered');
assert.ok(parry.fighters[1].meter > 25, 'parry grants Echo');
assert.ok(parry.particles >= 20, 'parry sparks are visible');
console.log('PASS real ArrowDown perfect parry', JSON.stringify({ meter: parry.fighters[1].meter, particles: parry.particles }));

await fresh();
await approach(1, 145);
await page.keyboard.press('k');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[1].attackKind === 'thrust');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].health < 1100, null, { timeout: 2500 });
console.log('PASS player 2 keyboard attack');

await fresh();
await page.keyboard.press('w');
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].y < 550, null, { timeout: 1500 });
await page.keyboard.press('f');
await page.waitForFunction(() => {
  const fighter = window.necrogarde.snapshot().fighters[0];
  return fighter.attackKind === 'punch' && fighter.attackAerial;
}, null, { timeout: 1500 });
console.log('PASS jump and aerial attack');

await fresh();
await approach(0, 120);
await page.mouse.click(640, 400, { button: 'left' });
await page.waitForFunction(() => window.necrogarde.snapshot().fighters[0].attackKind === 'punch');
console.log('PASS mouse light attack');

await fresh();
const deadline = Date.now() + 90000;
while (Date.now() < deadline) {
  const state = await snapshot();
  if (state.phase === 'matchOver') break;
  if (state.phase === 'fight') {
    const [a, b] = state.fighters;
    const distance = Math.abs(a.x - b.x);
    if (a.state === 'idle' || a.state === 'walk') {
      if (distance > 145) await page.keyboard.down('d');
      else {
        await page.keyboard.up('d');
        await page.keyboard.press('g');
      }
    } else {
      await page.keyboard.up('d');
    }
  }
  await page.waitForTimeout(24);
}
await page.keyboard.up('d');
const finished = await snapshot();
assert.equal(finished.phase, 'matchOver', 'a real keyboard match reaches the winner screen');
assert.equal(finished.matchWinner, 0);
assert.deepEqual(finished.fighters.map((fighter) => fighter.wins), [2, 0]);
console.log('PASS complete real-input best-of-three match', JSON.stringify({ winner: finished.fighters[finished.matchWinner].name, wins: finished.fighters.map((fighter) => fighter.wins) }));

assert.deepEqual(errors, [], 'no browser errors');
const external = requests.filter((url) => !url.startsWith(base));
assert.deepEqual(external, [], 'no external requests');
console.log('PASS no page errors and no network requests');
await browser.close();
