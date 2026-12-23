/**
 * Technical criteria of the bible observed in a real Chromium : QA01 clean copy, QA09 edges and resizing, QA10 pause under fire, QA19 lost focus, QA22 sound.
 * Usage: node tools/test-browser-reception.mjs [QA01 QA09 …] [--port n] [--out folder]
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const port = Number(option('--port', 4195)), out = resolve(root, option('--out', 'test-results/browser-reception'));
const start = async (cwd, port, command = [process.execPath, ['tools/server.mjs', '--port', String(port)]]) => { const child = spawn(command[0], command[1], { cwd, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PORT: String(port) }, detached: true }); await new Promise((done, fail) => { child.stdout.on('data', text => { if (String(text).includes('localhost')) done(); }); child.once('exit', () => fail(new Error('le serveur ne démarre pas'))); }); return () => process.kill(-child.pid); };
const snap = (page, pick = 'game') => page.evaluate(pick => { const s = window.__IMPERIUM_TEST__.snapshot(); return pick === 'all' ? { x: s.game?.player.x, elapsed: s.game?.elapsed, move: s.game?.player.move, camera: s.cameraX, paused: s.paused, length: s.game?.mission.length, aim: s.game && [s.game.player.aimX, s.game.player.aimY], shots: s.game?.stats.shots } : s[pick]; }, pick);
const until = (page, test, what, limit = 240000) => page.waitForFunction(test, null, { timeout: limit }).catch(() => { throw new Error(`jamais observé : ${what}`); });
/** Playwright pretends every page is focused : here a page behind another one really loses it. */
const realFocus = async page => (await page.context().newCDPSession(page)).send('Emulation.setFocusEmulationEnabled', { enabled: false });
async function open(browser, base, { init = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = []; page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); }); page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(base)) errors.push(`requête extérieure ${r.url()}`); });
  if (init) await page.addInitScript(init); await page.goto(`${base}/index.html?test=1`); await realFocus(page); await page.locator('#view-campaign').waitFor({ state: 'visible' });
  await page.locator('.nav-item[data-view="settings"]').click(); await page.locator('#graphics').selectOption('classic'); await page.locator('#difficulty').selectOption('story').catch(() => {}); return { context, page, errors };
}
async function deploy(page, mission) { await page.locator('.nav-item[data-view="operations"]').click(); await page.locator(`[data-mission="${mission}"]`).click(); await page.locator('#deploy').click(); await page.locator('#launch').click(); await page.waitForFunction(id => window.__IMPERIUM_TEST__.snapshot().game?.missionId === id, mission); }

const CHECKS = {
  async QA01(browser, base, note) {
    const copy = await mkdtemp(resolve(tmpdir(), 'imperium-clone-')); let stop;
    try {
      execFileSync('git', ['clone', '--quiet', '--no-hardlinks', '--depth', '1', `file://${root}`, copy]); const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: copy, encoding: 'utf8' }).trim();
      stop = await start(copy, port + 1, ['npm', ['start']]); const { context, page, errors } = await open(browser, `http://127.0.0.1:${port + 1}`); await page.locator('.nav-item[data-view="campaign"]').click();
      await page.locator('#campaign-deploy').click(); await page.locator('#launch').click(); await until(page, () => window.__IMPERIUM_TEST__.snapshot().game?.elapsed > 1, 'mission lancée'); await page.screenshot({ path: resolve(out, 'qa01-copie-propre.png') }); assert.deepEqual(errors, []); await context.close();
      note(`git clone de ${commit}, sans installation de paquet, puis « npm start » : menu visible, MI01 lancée, aucune ressource manquante ni requête extérieure`);
    } finally { stop?.(); await rm(copy, { recursive: true, force: true }); }
  },
  async QA09(browser, base, note) {
    const { context, page, errors } = await open(browser, base); await deploy(page, 'EX19'); const sizes = [[1280, 720], [900, 600], [1600, 1000], [640, 700]], seen = [];
    const look = async where => { for (const [width, height] of sizes) { await page.setViewportSize({ width, height }); await page.waitForTimeout(500);
      const s = await snap(page, 'all'), box = await page.locator('#game-canvas').boundingBox(), px = box.x + box.width * .7, py = box.y + box.height * .4; await page.mouse.move(px, py); await page.waitForTimeout(600);
      const aim = await snap(page, 'all'), want = [aim.camera + .7 * 1600, .4 * 900]; assert.ok(Math.abs(aim.aim[0] - want[0]) < 60 && Math.abs(aim.aim[1] - want[1]) < 4, `visée ${aim.aim} au lieu de ${want}`);
      assert.ok(s.camera >= 0 && s.camera <= s.length - 1500 + 1, `caméra ${s.camera}`); assert.ok(s.x > 0 && s.x < s.length); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'débordement');
      const empty = await page.evaluate(() => { const c = document.getElementById('game-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let y = 0; y < c.height; y += 9) for (let x = 0; x < c.width; x += 9) if (d[(y * c.width + x) * 4 + 3] < 255) n++; return n; }); assert.equal(empty, 0, 'zone vide');
      for (const id of ['#pause-button', '#heat-value']) { const at = await page.locator(id).boundingBox(); assert.ok(at && at.x >= 0 && at.x + at.width <= width + 1, `${id} hors de la fenêtre`); } seen.push(`${where} ${width} × ${height}`); } await page.screenshot({ path: resolve(out, `qa09-${where}.png`) }); };
    await page.keyboard.down('KeyA'); await page.waitForTimeout(6000); await look('gauche'); await page.keyboard.up('KeyA'); await page.setViewportSize({ width: 1280, height: 720 });
    await page.keyboard.down('KeyD'); let last = -1; for (let i = 0; i < 200; i++) { await page.waitForTimeout(1500); const s = await snap(page, 'all'); if (s.x >= s.length - 500 || s.x === last || (await snap(page)).status !== 'playing') break; last = s.x; }
    const far = await snap(page, 'all'); assert.ok(far.camera >= far.length - 1600 - 2, `bord droit non atteint : ${far.x} / ${far.length}`); await look('droite'); await page.keyboard.up('KeyD'); assert.deepEqual(errors, []); await context.close();
    note(`Touche tenue pendant le changement de taille, aux deux bords : ${seen.join(', ')} ; caméra dans le monde, visée au bon point, aucun pixel vide, commandes dans la fenêtre`);
  },
  async QA10(browser, base, note) {
    const { context, page, errors } = await open(browser, base); await deploy(page, 'op02'); await page.keyboard.down('KeyD'); await until(page, () => { const g = window.__IMPERIUM_TEST__.snapshot().game; return g.projectiles.some(p => p.team === 'enemy') && g.convoy; }, 'tir ennemi pendant l’escorte'); await page.keyboard.press('Escape'); await page.keyboard.up('KeyD');
    const before = await snap(page); assert.ok(before.projectiles.some(p => p.team === 'enemy')); await page.waitForTimeout(3000); assert.deepEqual(await snap(page), before); await page.screenshot({ path: resolve(out, 'qa10-pause.png') });
    await page.locator('#unpause').click(); await page.waitForTimeout(400); const after = await snap(page); assert.ok(after.elapsed > before.elapsed && after.elapsed - before.elapsed < 1.2, `saut de ${after.elapsed - before.elapsed} s`); assert.ok(after.entityId - before.entityId <= 6, 'rafale à la reprise'); assert.deepEqual(errors, []); await context.close();
    note(`OP02, escorte en route et ${before.projectiles.length} projectile(s) en vol : état identique après 3 s de pause ; ${(after.elapsed - before.elapsed).toFixed(2)} s simulées et ${after.entityId - before.entityId} projectile(s) nouveau(x) à la reprise`);
  },
  async QA19(browser, base, note) {
    const { context, page, errors } = await open(browser, base); await deploy(page, 'op01'); const box = await page.locator('#game-canvas').boundingBox();
    for (const way of ['touche Tab', 'autre onglet']) {
      await page.locator('#game-canvas').focus(); await page.keyboard.down('KeyD'); await page.mouse.move(box.x + box.width * .8, box.y + box.height * .5); await page.mouse.down(); await page.waitForTimeout(900); assert.ok((await snap(page, 'all')).move > 0 && (await snap(page, 'all')).shots > 0, 'déplacement et tir non tenus');
      if (way === 'touche Tab') await page.keyboard.press('Tab'); else { const other = await context.newPage(); await realFocus(other); await other.bringToFront(); await other.waitForTimeout(800); assert.equal(await page.evaluate(() => document.hasFocus()), false, 'l’onglet du jeu a gardé le focus : rien à observer'); await page.bringToFront(); await other.close(); }
      await page.waitForTimeout(900); const held = await snap(page, 'all'); await page.waitForTimeout(700); const back = await snap(page, 'all'); assert.equal(back.shots, held.shots, `${way} : tir toujours tenu`); await page.mouse.up(); if (back.paused) { await page.locator('#unpause').click(); await page.waitForTimeout(700); }
      const still = await snap(page, 'all'); await page.waitForTimeout(900); const later = await snap(page, 'all'); assert.equal(later.move, 0, `${way} : déplacement toujours tenu`);  note(`D et tir tenus, puis ${way} : ${back.paused ? 'pause, ' : ''}aucune action tenue au retour`);
      await page.keyboard.up('KeyD');
    }
    assert.deepEqual(errors, []); await context.close();
  },
  async QA22(browser, base, note) {
    const { context, page, errors } = await open(browser, base, { init: () => {
      const heard = window.__HEARD__ = { contexts: [], meters: [] }, Real = window.AudioContext; window.AudioContext = class extends Real { constructor(...a) { super(...a); heard.contexts.push(this); } };
      const connect = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...rest) { if (to === this.context.destination) { const meter = this.context.createAnalyser(); meter.fftSize = 2048; heard.meters.push(meter); connect.call(this, meter); } return connect.call(this, to, ...rest); };
    } });
    const peak = async seconds => { let top = 0; for (let i = 0; i < seconds * 10; i++) { top = Math.max(top, await page.evaluate(() => Math.max(0, ...window.__HEARD__.meters.map(m => { const d = new Float32Array(m.fftSize); m.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); })))); await page.waitForTimeout(100); } return top; };
    const fresh = await context.newPage(); await fresh.addInitScript(() => { window.__MADE__ = 0; const Real = window.AudioContext; window.AudioContext = class extends Real { constructor(...a) { super(...a); window.__MADE__++; } }; }); await fresh.goto(`${base}/index.html?test=1`); await fresh.waitForTimeout(1500); assert.equal(await fresh.evaluate(() => window.__MADE__), 0); await fresh.close(); await page.bringToFront(); note('Page ouverte sans geste : aucun contexte audio créé');
    const volume = async value => { await page.locator('.nav-item[data-view="settings"]').click(); await page.locator('#volume').fill(String(value)); };
    await volume(55); await deploy(page, 'op01'); await page.keyboard.down('KeyD'); const loud = await peak(6); assert.ok(loud > .002, `rien d’audible : ${loud}`); assert.ok(loud <= 1, `saturation : ${loud}`); note(`Volume 55 : signal présent, crête ${loud.toFixed(3)} sans saturation`);
    await page.keyboard.up('KeyD'); await page.keyboard.press('Escape'); await page.locator('#to-menu').click(); await volume(0); await deploy(page, 'op01'); await page.keyboard.down('KeyD'); await page.waitForTimeout(800); const mute = await peak(4); assert.ok(mute < 1e-6, `silence imparfait : ${mute}`); note('Volume 0 : signal nul en marche');
    await page.keyboard.up('KeyD'); await page.keyboard.press('Escape'); await page.locator('#to-menu').click(); await volume(80); await deploy(page, 'op01'); await page.keyboard.down('KeyD'); const again = await peak(6); assert.ok(again > .002 && again <= 1); note(`Volume 80 : signal revenu, crête ${again.toFixed(3)}`); await page.keyboard.up('KeyD'); assert.deepEqual(errors, []); await context.close();
  },
};
const wanted = args.length ? args : Object.keys(CHECKS); await mkdir(out, { recursive: true }); const stop = await start(root, port), browser = await chromium.launch({ channel: 'chromium', args: ['--disable-dev-shm-usage', '--autoplay-policy=user-gesture-required'] });
const report = { type: 'real-browser-reception', completed: false, date: new Date().toISOString().slice(0, 10), environment: { browser: `Chromium ${browser.version()}`, headless: true, platform: process.platform }, criteria: {}, limitations: ['Navigateur sans écran ni carte graphique, qualité « Classique ».', 'Signal audio mesuré, pas écouté.', 'Clavier et souris émis par Playwright, aucun matériel réel.'] };
let failed = 0;
try { for (const id of wanted) { const notes = []; try { await CHECKS[id](browser, `http://127.0.0.1:${port}`, text => notes.push(text)); report.criteria[id] = { result: 'passed', notes }; console.log(`${id} PASSED\n  ${notes.join('\n  ')}`); } catch (error) { failed++; report.criteria[id] = { result: 'failed', notes, error: error.message.slice(0, 400) }; console.error(`${id} FAILED : ${error.message.slice(0, 500)}\n  ${notes.join('\n  ')}`); } } report.completed = !failed; }
finally { await writeFile(resolve(out, `report-${wanted.join('-')}.json`), `${JSON.stringify(report, null, 2)}\n`); await browser.close(); stop(); process.exitCode = failed ? 1 : 0; }
