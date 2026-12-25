/**
 * Plays missions in a real Chromium, with real keys, mouse, buttons and files, on the real clock.
 * The pilots of the unit tests decide; every decision goes through the page, and the page alone moves the simulation.
 * Usage: node tools/test-browser-missions.mjs [MI11 MI12 …] [--port n] [--out folder]
 */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { parseCampaign } from '../src/campaign.mjs';
import { CAMPAIGN_MISSIONS } from '../src/content.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const port = Number(option('--port', 4194)), out = resolve(root, option('--out', 'test-results/browser-missions')), wanted = args.length ? args : ['MI11', 'MI12', 'MI13', 'MI14'];
/** OP02 has no dossier: it is won, then played again from its own report with the transport left behind. */
/** The dossier each run starts from, the pilot, and a moment worth interrupting. */
const RUNS = {
  op02: { operation: true, pilot: 'operation-driver.mjs#pilotOperation', choice: 'defy' },
  MI01: { fixture: null, next: 'MI02', pilot: 'mi01-driver.mjs#pilotMI01', choice: 'defy', interrupt: s => s.campaign.passageSecured && !s.convoy.arrived },
  MI02: { fixture: 'campaign-v1-mi01', next: 'MI02', pilot: 'mi02-driver.mjs#pilotMI02', choice: 'defy', interrupt: s => s.train.moving && s.train.harpoons.every(h => h.released) },
  MI11: { fixture: 'campaign-v10-mi10', pilot: 'mi11-driver.mjs#pilotMI11', choice: 'defy', interrupt: s => s.voice.leth.testimonyStarted && !s.voice.leth.testimonyRecorded && s.voice.leth.progress > .2 },
  MI12: { fixture: 'campaign-v11-mi11', pilot: 'mi12-driver.mjs#pilotMI12', choice: 'refuse', interrupt: s => s.relay.copy.started && !s.relay.copy.copied && s.relay.copy.progress > .2 },
  MI13: { fixture: 'campaign-v11-mi11', before: 'MI12', pilot: 'mi13-driver.mjs#pilotMI13', choice: 'defy', interrupt: s => s.elapsed > 30 },
  MI14: { fixture: 'campaign-v13-mi13', pilot: 'mi14-driver.mjs#pilotMI14', choice: 'defy', interrupt: s => s.workshop.picket.requested && !s.campaign.picketCleared },
};
const scratch = await mkdtemp(resolve(tmpdir(), 'imperium-pilots-'));
/** The same pilot source, waiting for the page at every step instead of moving a copy of the game itself. */
async function pilotFor(entry) {
  const [file, name] = entry.split('#'), source = (await readFile(resolve(root, 'tests/helpers', file), 'utf8'))
    .replace(/import \{ commandGame, updateGame \} from '[^']+';/, 'const { commandGame, updateGame } = globalThis.__pilot;')
    .replace(/from '\.\.\/\.\.\/src\//g, `from '${pathToFileURL(resolve(root, 'src')).href}/`).replace(/from '\.\//g, `from '${pathToFileURL(resolve(root, 'tests/helpers')).href}/`)
    .replace(/export function (pilot|move|fireAt)/g, 'export async function $1').replace(/(?<!function )\b(updateGame|commandGame|moveMI\d\d|fireAtMI\d\d)\(/g, 'await $1(');
  const path = resolve(scratch, file); await writeFile(path, source.replace('const act = () =>', 'const act = async () =>').replace(/\bact\(\);/g, 'await act();')); return (await import(pathToFileURL(path).href))[name];
}
const KEYS = { left: 'KeyA', right: 'KeyD', brace: 'Space', vent: 'KeyV', interact: 'KeyE', reload: 'KeyR' };

async function play(browser, id) {
  const run = RUNS[id], log = { mission: id, choice: run.choice, gestures: { keys: 0, clicks: 0, pointer: 0 }, checks: [], errors: [] };
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true }), page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => log.errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') log.errors.push(m.text().slice(0, 200)); });
  page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(`http://127.0.0.1:${port}/`)) log.errors.push(`requête extérieure ${r.url()}`); });
  const openChapter = async mission => { await page.locator(`[data-world="${CAMPAIGN_MISSIONS.find(m => m.id === mission).planetId}"]`).click(); await click(`[data-chapter="${mission}"]`); };
  const shot = name => page.screenshot({ path: resolve(out, `${id.toLowerCase()}-${name}.png`) }), click = async selector => { log.gestures.clicks++; await page.locator(selector).click(); };
  const game = () => page.evaluate(() => window.__IMPERIUM_TEST__.snapshot().game), dossier = () => page.evaluate(() => window.__IMPERIUM_TEST__.snapshot().campaign), adopt = (s, now) => { for (const key of Object.keys(s)) if (!(key in now)) delete s[key]; return Object.assign(s, now); };
  const down = new Set(), hold = async (action, on) => { if (on === down.has(action)) return; on ? down.add(action) : down.delete(action); log.gestures.keys += on; await page.keyboard[on ? 'down' : 'up'](KEYS[action]); };
  let firing = false, interrupted = Boolean(run.operation), box, last = '';
  const trigger = async on => { if (on === firing) return; firing = on; log.gestures.clicks += on; await page.mouse[on ? 'down' : 'up'](); }, release = async () => { for (const action of [...down]) await hold(action, false); await trigger(false); };
  const importFile = async (name, text) => { const chooser = page.waitForEvent('filechooser'); await click('#campaign-import'); await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) }); await click('#campaign-confirm-import'); };
  const exportFile = async () => { const download = page.waitForEvent('download'); await click('#campaign-export'); return readFile(await (await download).path(), 'utf8'); };

  async function interrupt(s) { // Pause, small window, reload, resume: nothing may move.
    interrupted = true; await release(); await page.keyboard.press('Escape'); await page.locator('#pause-dialog').waitFor({ state: 'visible' });
    const before = await game(); await page.waitForTimeout(700); assert.deepEqual(await game(), before, 'la pause a laissé passer du temps'); log.checks.push(`Pause à ${before.elapsed.toFixed(1)} s : état identique après 0,7 s réelle`);
    await page.setViewportSize({ width: 900, height: 600 }); await page.waitForTimeout(200); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); assert.deepEqual(await game(), before); await shot('pause-petite-fenetre'); log.checks.push('Fenêtre 900 × 600 : aucun débordement horizontal, état inchangé');
    await page.setViewportSize({ width: 1280, height: 720 }); await page.reload(); const kept = (await dossier()).checkpoint; for (const key of ['elapsed', 'player', 'enemies', 'campaign', 'workshop', 'foundry', 'relay', 'voice', 'decision']) assert.deepEqual(kept[key], before[key], `le point de reprise diffère : ${key}`);
    await click('#campaign-resume'); const again = await game(); assert.ok(again.elapsed >= before.elapsed && again.elapsed < before.elapsed + 3); log.checks.push('Page rechargée : le point de reprise égale l’état en pause, et la partie repart de là');
    if (await page.locator('#pause-dialog').isVisible()) await click('#unpause'); box = await page.locator('#game-canvas').boundingBox(); adopt(s, await game());
  }
  globalThis.__pilot = {
    async commandGame(s, command, value) {
      if (command === 'choice') { await release(); await page.locator('#decision-dialog').waitFor({ state: 'visible' }); await page.keyboard.press('Space'); await page.keyboard.press('Enter'); assert.equal((await game()).decision.resolved, false, 'une touche tenue a répondu à la place du joueur'); await shot('decision'); await page.waitForTimeout(600); await click(`[data-choice="${value}"]`); log.checks.push(`Décision « ${value} » prise au bouton ; Espace et Entrée n’avaient rien choisi`); adopt(s, await game()); }
      else if (command === 'interact') await hold('interact', true); else throw new Error(`geste sans touche : ${command}`);
      return true;
    },
    async updateGame(s, _, input) {
      if (!interrupted && run.interrupt(s)) await interrupt(s);
      if (input.fire) { const k = box.width / 1600; const { cameraX } = await page.evaluate(() => ({ cameraX: window.__IMPERIUM_TEST__.snapshot().cameraX })); await page.mouse.move(box.x + Math.min(1590, Math.max(10, input.aimX - cameraX)) * k, box.y + input.aimY * k); log.gestures.pointer++; }
      await hold('left', input.move < 0); await hold('right', input.move > 0); await hold('brace', Boolean(input.brace)); await hold('vent', Boolean(input.vent)); await trigger(Boolean(input.fire));
      const was = s.elapsed; adopt(s, await page.evaluate(was => new Promise(done => { let n = 0; const look = () => { const { game } = window.__IMPERIUM_TEST__.snapshot(); if (!game || game.elapsed > was || game.status !== 'playing' || game.decision.active || n++ > 20) done(game); else requestAnimationFrame(look); }; requestAnimationFrame(look); }), was));
      await hold('interact', false);
      const line = `${Math.floor(s.elapsed / 30)}`; if (line !== last) { last = line; console.log(`${id} ${s.elapsed.toFixed(0)} s, x ${s.player.x.toFixed(0)}, coque ${s.player.hull.toFixed(0)}`); }
      if (s.elapsed === was && s.status === 'playing' && !s.decision.active) throw new Error(`le temps n’avance plus : ${await page.evaluate(() => document.querySelector('dialog[open]')?.id || document.activeElement?.id)}`);
    },
  };
  const pilot = await pilotFor(run.pilot), started = Date.now();
  await page.goto(`http://127.0.0.1:${port}/index.html?test=1`); await page.locator('#view-campaign').waitFor({ state: 'visible' });
  await click('.nav-item[data-view="settings"]'); await page.locator('#graphics').selectOption('classic'); if (run.operation) await page.locator('#difficulty').selectOption('story'); await click('.nav-item[data-view="campaign"]'); // No graphics card here.
  if (run.operation) { await click('.nav-item[data-view="hangar"]'); await click('[data-walker="WK09"]'); }
  let reports = 0;
  if (run.operation) log.checks.push('Opération indépendante, sans dossier');
  else if (run.fixture) {
    let original = run.text ?? await readFile(resolve(root, 'tests/fixtures', `${run.fixture}.json`), 'utf8'); const wrapped = JSON.parse(original); if (!wrapped.format) original = JSON.stringify(wrapped.completed); // The oldest evidence files hold two dossiers.
    await importFile(`${run.fixture}.json`, original); reports = Object.keys((await dossier()).completed).length; log.checks.push(`Dossier ${JSON.parse(original).version ? `v${JSON.parse(original).version} ` : ''}importé par le sélecteur de fichier : ${reports} rapports conservés`);
  } else log.checks.push('Dossier neuf, sans import');
  if (run.operation) { await click('.nav-item[data-view="operations"]'); await click(`[data-mission="${id}"]`); await click('#deploy'); } else { await openChapter(id); await click('#campaign-deploy'); } await shot('briefing'); await click('#launch'); await page.waitForFunction(id => window.__IMPERIUM_TEST__.snapshot().game?.missionId === id, id); box = await page.locator('#game-canvas').boundingBox();
  let state; try { state = await pilot(await game(), { choice: run.choice }); } catch (error) {
    await shot('echec'); const page_ = await page.evaluate(() => { const { game, paused, inGame, view } = window.__IMPERIUM_TEST__.snapshot(); return { elapsed: game?.elapsed, status: game?.status, decision: game?.decision, paused, inGame, view, open: [...document.querySelectorAll('dialog[open]')].map(d => d.id), focus: document.activeElement?.id }; });
    console.error(id, JSON.stringify(page_), log.errors, JSON.stringify(log.checks)); throw error;
  }
  await release();
  log.simulated = Number(state.elapsed.toFixed(2)); log.real = Number(((Date.now() - started) / 1000).toFixed(1)); log.status = state.status; assert.equal(state.status, 'won', `${id} : ${state.status}`); assert.ok(interrupted, 'interruption jamais atteinte');
  await page.locator('#result-dialog').waitFor({ state: 'visible' }); await shot('bilan');
  if (run.operation) {
    const report = () => page.locator('#result-stats').innerText(), kept = () => page.evaluate(() => localStorage.getItem('imperium.records.v1')), won = await report(), record = await kept(); assert.match(won, /47 \/ 47[\s\S]*ont atteint le bac/); assert.equal(JSON.parse(record)[id].completed, true); log.checks.push('Transport arrivé : victoire, 47 familles au bac, opération classée');
    await click('#replay'); if (await page.locator('#briefing-dialog').isVisible()) await click('#launch'); await page.waitForFunction(() => window.__IMPERIUM_TEST__.snapshot().game?.status === 'playing'); let left = await game();
    while (left.status === 'playing') { await hold('right', left.player.x < 1800); await hold('brace', left.player.x >= 1800); await page.waitForTimeout(400); left = await game(); if (left.elapsed > 400) throw new Error('le transport abandonné n’est pas détruit'); }
    await release(); assert.equal(left.status, 'lost'); await page.locator('#result-dialog').waitFor({ state: 'visible' }); await shot('perte'); assert.equal(left.convoy.hp, 0, left.outcome); assert.ok(left.player.hull > 0); assert.match(await report(), /0 \/ 47[\s\S]*à bord/); assert.equal(await kept(), record);
    log.checks.push(`Transport abandonné : échec à ${left.elapsed.toFixed(1)} s, marcheur encore debout, 0 famille au bac, réussite précédente inchangée`); assert.deepEqual(log.errors, []); await context.close(); return log;
  }
  await click('#result-menu'); const after = await dossier(); assert.equal(after.completed[id].choice, run.choice); assert.equal(Object.keys(after.completed).length, reports + 1);
  const file = await exportFile(); parseCampaign(file); await importFile('retour.json', file); assert.deepEqual(await dossier(), after); log.checks.push('Rapport classé, dossier exporté, réimporté et identique'); for (const other of Object.values(RUNS)) if (other.before === id) other.text = file;
  if (run.next) { // Opened by the report, or played again: the filed dossier stays as it is.
    await openChapter(run.next); await click('#campaign-deploy'); await click('#launch'); await page.waitForFunction(id => { const { game } = window.__IMPERIUM_TEST__.snapshot(); return game?.missionId === id && game.elapsed > 2; }, run.next);
    await page.keyboard.press('Escape'); await click('#to-menu'); const later = await dossier(); assert.deepEqual(later.completed, after.completed); if (run.next === id) assert.deepEqual(later, after);
    log.checks.push(run.next === id ? 'Mission relue puis quittée : dossier inchangé' : `${run.next} ouverte par ce rapport et lancée ; rapport de ${id} inchangé`);
  }
  assert.deepEqual(log.errors, []); await context.close(); return log;
}

await mkdir(out, { recursive: true }); const server = spawn(process.execPath, ['tools/server.mjs', '--port', String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((done, fail) => { server.stdout.once('data', done); server.once('exit', () => fail(new Error('Le serveur local ne démarre pas : port occupé ?'))); });
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] }), report = { type: 'real-browser-missions', completed: false, date: new Date().toISOString().slice(0, 10), environment: { browser: `Chromium ${browser.version()}`, headless: true, platform: process.platform, viewport: '1280 × 720', input: 'clavier, souris, boutons et fichiers émis par Playwright' }, runs: [], limitations: ['Aucune personne ne joue : compréhension, plaisir et difficulté ne sont pas évalués.', 'Navigateur sans écran ni carte graphique ; qualité graphique « Classique », aucune mesure de performance.', 'Le son n’est pas écouté.'] };
try { for (const id of wanted) { const log = await play(browser, id); report.runs.push(log); console.log(`${id} PASSED : ${log.simulated} s simulées, ${log.real} s réelles`); } report.completed = true; }
catch (error) { report.failure = String(error.message); console.error(error); process.exitCode = 1; }
finally { await writeFile(resolve(out, `report-${wanted.join('-')}.json`), `${JSON.stringify(report, null, 2)}\n`); await browser.close(); server.kill(); await rm(scratch, { recursive: true, force: true }); }
