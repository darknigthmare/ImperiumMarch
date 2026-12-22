/** Render every shared sortie in Canvas along a public-command run. No browser claim. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SORTIE_IDS, CONTRACT_IDS, createGame } from '../src/simulation.mjs';
import { Renderer } from '../src/renderer.mjs';
import { streamCore, streamPlanet } from '../src/streaming.mjs';
import { campaignBefore } from '../tests/helpers/sortie-campaign.mjs';
import { beginCampaignMission } from '../src/campaign.mjs';
import { ALL_MISSIONS } from '../src/content.mjs';
import { SORTIE_PILOTS } from '../tests/helpers/sortie-pilots.mjs';
import { CONTRACT_PILOTS } from '../tests/helpers/contract-pilots.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] || resolve(root, 'docs/validation/sorties-v026'));
const only = new RegExp(process.argv[3] || '.'), ids = [...SORTIE_IDS, ...CONTRACT_IDS].filter(id => only.test(id)); // A slice records its own missions; earlier folders stay as received.
const require = createRequire(import.meta.url); let api;
try { api = require('@napi-rs/canvas'); }
catch (cause) { if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw new Error('Sortie rendering requires @napi-rs/canvas', { cause }); api = require(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
mkdirSync(output, { recursive: true });
const loadImage = url => api.loadImage(fileURLToPath(url)), hash = value => createHash('sha256').update(value).digest('hex');
globalThis.Image = class {}; globalThis.window = { devicePixelRatio: 1 };
const canvas = api.createCanvas(1280, 720), renderer = new Renderer(canvas);

const dossiers = new Map(), before = id => { if (!dossiers.has(id)) dossiers.set(id, campaignBefore(id)); return dossiers.get(id); };
function run(missionId, walkerId, choice, every, view) {
  const contract = CONTRACT_IDS.includes(missionId), deployment = { missionId, walkerId, difficulty: 'story', seed: 20 };
  const game = contract ? createGame({ ...deployment, campaignContext: { completed: {} } }) : beginCampaignMission(before(missionId), deployment).game; let next = 0, frames = 0;
  (contract ? CONTRACT_PILOTS : SORTIE_PILOTS)[missionId](game, { choice, observe: s => {
    if (s.elapsed < next) return; next = s.elapsed + every; frames++;
    const frozen = hash(JSON.stringify(s));
    renderer.render(s, { width: 1280, height: 720 });
    assert.equal(hash(JSON.stringify(s)), frozen, `${missionId} rendering changed the game at ${s.elapsed}`);
    view?.(s, frames);
  } });
  assert.equal(game.status, 'won', `${missionId} ${choice}: ${game.status}`);
  return frames;
}
const receipt = { type: 'Canvas rendering of the shared sorties along public-command runs', browserExecuted: false, humanPlaytestPerformed: false, missions: {}, views: [] };
for (const id of ids) receipt.missions[id] = { withoutImages: run(id, 'WK02', 'obey', 6) };
await streamCore({ loadImage });
for (const id of ids) {
  const mission = ALL_MISSIONS.find(item => item.id === id);
  await streamPlanet(mission.planetId, { exclusive: true, contract: Boolean(mission.contract), loadImage });
  receipt.missions[id].withImages = run(id, 'WK09', 'defy', 3, (s, n) => {
    if (n % 16 !== 8) return;
    const file = `${id}-${String(Math.round(s.elapsed)).padStart(3, '0')}s.jpg`, bytes = canvas.toBuffer('image/jpeg', 82);
    writeFileSync(resolve(output, file), bytes); receipt.views.push({ file, elapsed: +s.elapsed.toFixed(2), x: Math.round(s.player.x), sha256: hash(bytes) });
  });
}
writeFileSync(resolve(output, 'report.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(`SORTIES RENDERED: ${JSON.stringify(receipt.missions)}, ${receipt.views.length} views. Canvas only.`);
