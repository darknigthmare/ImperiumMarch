/**
 * QA23: finds the most crowded moment of each mission, then times it against a declared budget on this very machine.
 * node tools/measure-load.mjs [--out report.json] [--missions MI12,MI32]. A machine with a graphics card has to be measured again there.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGame, updateGame } from '../src/simulation.mjs';
import { beginCampaignMission, createCampaign, finishCampaignMission } from '../src/campaign.mjs';
import { SORTIE_PILOTS } from '../tests/helpers/sortie-pilots.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), arg = name => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; }, only = arg('missions')?.split(',');
/** Sixty steps a second for the rules ; thirty pictures a second without a graphics card, in the sober setting. */
const BUDGET = { width: 1600, height: 900, simulationP99: 2, pictureP95: 33.3 };
const round = n => Math.round(n * 100) / 100, at = (list, q) => round([...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))]);
const load = s => ({ units: s.enemies.filter(e => !e.dead && e.active !== false).length, shots: s.projectiles.length, particles: s.particles.length, people: Object.values(s.sortie?.people || {}).length + (s.civilians?.length || 0) });
const weigh = s => { const l = load(s); return l.units * 4 + l.shots * 2 + l.particles + l.people * 2; };
const pilots = { ...SORTIE_PILOTS }; for (let n = 1; n <= 14; n++) { const id = `MI${String(n).padStart(2, '0')}`; pilots[id] = (await import(`../tests/helpers/${id.toLowerCase()}-driver.mjs`))[`pilot${id}`]; }

let campaign = createCampaign(); const moments = [];
for (const missionId of Object.keys(pilots).sort()) {
  const lead = beginCampaignMission(campaign, { missionId, walkerId: 'WK09', difficulty: 'normal', seed: 1600 }), wanted = !only || only.includes(missionId); let best = null, top = -1, n = 0;
  // The normal difficulty may lose the pilot's walker : the crowd is looked for there, the campaign goes on with the story one.
  if (wanted) { const hard = createGame({ missionId, walkerId: 'WK09', difficulty: 'normal', seed: 1600, campaignContext: lead.game.campaign.context, grounds: true }); pilots[missionId](hard, { choice: missionId === 'MI08' ? 'delay' : 'defy', observe: s => { if (n++ % 6 || s.status !== 'playing' || s.decision.active) return; const w = weigh(s); if (w > top) { top = w; best = structuredClone(s); } } }); }
  const story = beginCampaignMission(campaign, { missionId, walkerId: 'WK09', difficulty: 'story', seed: 1600 }); pilots[missionId](story.game, { choice: missionId === 'MI08' ? 'delay' : 'defy' }); campaign = finishCampaignMission(story.campaign, story.game).campaign;
  if (only && moments.length + Number(Boolean(best)) === only.length && !best) break;
  if (!best) continue;
  const steps = [], copy = structuredClone(best); for (let i = 0; i < 1200 && copy.status === 'playing' && !copy.decision.active; i++) { const t = process.hrtime.bigint(); updateGame(copy, 1 / 60, { move: i % 240 < 120 ? 1 : -1, fire: true, aimX: copy.player.x + 600, aimY: copy.player.y - 60 }); steps.push(Number(process.hrtime.bigint() - t) / 1e6); }
  const row = { mission: missionId, second: Math.round(best.elapsed), ...load(best), stepMedian: at(steps, .5), stepP99: at(steps, .99), stepMax: round(Math.max(...steps)) }; moments.push({ row, best, top }); console.log(JSON.stringify(row));
}
moments.sort((a, b) => b.top - a.top);
const { chromium } = createRequire(import.meta.url)('playwright'), server = spawn(process.execPath, ['tools/server.mjs', '--port', '4197'], { cwd: root, stdio: 'ignore' }), pictures = []; await new Promise(done => setTimeout(done, 900));
const browser = await chromium.launch(); let agent = '';
try {
  for (const { row, best } of moments.slice(0, 3)) for (const graphics of ['classic', 'high']) {
    const page = await browser.newPage({ viewport: { width: BUDGET.width, height: BUDGET.height } }); page.setDefaultTimeout(600000); await page.goto('http://127.0.0.1:4197/index.html?test=1'); await page.setContent('<base href="http://127.0.0.1:4197/">'); agent = browser.version();
    const seen = await page.evaluate(async ({ state, graphics }) => {
      const { updateGame } = await import('/src/simulation.mjs'), { Renderer } = await import('/src/renderer.mjs'), { streamPlanet } = await import('/src/streaming.mjs'); await streamPlanet(state.planetId); await new Promise(done => setTimeout(done, 8000));
      const canvas = document.createElement('canvas'); document.body.append(canvas); const renderer = new Renderer(canvas), context = canvas.getContext('2d'), times = [];
      for (let i = 0; i < 90; i++) { updateGame(state, 1 / 60, { fire: true, aimX: state.player.x + 600, aimY: state.player.y - 60 }); const t = performance.now(); renderer.render(state, { graphics }); context.getImageData(0, 0, 1, 1); if (i >= 10) times.push(performance.now() - t); }
      return { times, width: canvas.width, height: canvas.height };
    }, { state: best, graphics });
    const picture = { mission: row.mission, setting: graphics === 'classic' ? 'sobre' : 'élevé', width: seen.width, height: seen.height, median: at(seen.times, .5), p95: at(seen.times, .95), max: round(Math.max(...seen.times)) }; pictures.push(picture); console.log(JSON.stringify(picture)); await page.close();
  }
} finally { await browser.close(); server.kill(); }
const report = { type: 'load-measure', date: new Date().toISOString().slice(0, 10), machine: { processor: cpus()[0].model, cores: cpus().length, memoryGB: Math.round(totalmem() / 2 ** 30), graphicsCard: null, node: process.version, chromium: agent }, budget: BUDGET,
  simulationWithinBudget: moments.every(({ row }) => row.stepP99 <= BUDGET.simulationP99), sober: pictures.filter(p => p.setting === 'sobre').every(p => p.p95 <= BUDGET.pictureP95), moments: moments.map(m => m.row), pictures };
console.log(`règles ${report.simulationWithinBudget ? 'dans' : 'hors'} budget · image sobre ${report.sober ? 'dans' : 'hors'} budget`); if (arg('out')) writeFileSync(arg('out'), `${JSON.stringify(report, null, 1)}\n`);
