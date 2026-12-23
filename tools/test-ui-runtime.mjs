/**
 * Execute the delivered script and its real event handlers in a small DOM model.
 * This is NOT a browser. It does not validate CSS, native dialog focus, audio,
 * touch hardware, downloads, or browser localStorage. Canvas calls are no-ops.
 * The suite covers UI/state/save wiring when Chromium cannot start.
 * Run after npm run build; no dependencies, server, network or state injection.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readOffline } from './offline-html.mjs';
import { Script, createContext } from 'node:vm';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openVoyage } from '../src/voyage.mjs';
import { beginCampaignMission, checkpointCampaign, finishCampaignMission, createCampaign, serializeCampaign, parseCampaign, CAMPAIGN_SAVE_KEY, CAMPAIGN_SAVE_VERSION } from '../src/campaign.mjs';
import { commandGame, updateGame } from '../src/simulation.mjs';
import { pilotMI02 } from '../tests/helpers/mi02-driver.mjs';
import { pilotMI03 } from '../tests/helpers/mi03-driver.mjs';
import { pilotMI04 } from '../tests/helpers/mi04-driver.mjs';
import { pilotMI05 } from '../tests/helpers/mi05-driver.mjs';
import { pilotMI06 } from '../tests/helpers/mi06-driver.mjs';
import { pilotMI07 } from '../tests/helpers/mi07-driver.mjs';
import { pilotMI08 } from '../tests/helpers/mi08-driver.mjs';
import { pilotMI09 } from '../tests/helpers/mi09-driver.mjs';
import { pilotMI10 } from '../tests/helpers/mi10-driver.mjs';
import { pilotMI11, moveMI11, fireAtMI11 } from '../tests/helpers/mi11-driver.mjs';
import { pilotMI12 } from '../tests/helpers/mi12-driver.mjs';
import { pilotMI13 } from '../tests/helpers/mi13-driver.mjs';
import { pilotMI14 } from '../tests/helpers/mi14-driver.mjs';
import { stripV15 } from '../tests/helpers/strip-v15.mjs';
import { SORTIE_PILOTS } from '../tests/helpers/sortie-pilots.mjs';
import { SORTIE_IDS } from '../src/simulation.mjs';
import { RELAY_COMMAND_EXCERPT } from '../src/relay-simulation.mjs';
import { sortieJobs, sortieRules } from '../src/sorties/engine.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { CAMPAIGN_MISSIONS, WALKERS, PLAYABLE_WALKERS, VOICE_TRANSLATION_PAIRS } from '../src/content.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readOffline(resolve(root, 'dist/Ordre_de_Cendre.html')).page;
const script = source.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const markup = source.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, '');
const compiled = new Script(script, { filename: 'Ordre_de_Cendre.delivered.js' });
const normalized = value => JSON.parse(JSON.stringify(value));

function harness(values = new Map(), { denyWrites = false } = {}) {
  let gamepads = [], focused = true;
  const nodes = new Set(), ids = new Map(), errors = [], raf = [];
  let time = 0, document;
  class Events {
    constructor() { this.handlers = new Map(); }
    addEventListener(type, handler) { if (!this.handlers.has(type)) this.handlers.set(type, []); this.handlers.get(type).push(handler); }
    event(detail) { return { target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...detail }; }
    dispatchSync(type, detail = {}) {
      const event = this.event(detail);
      for (const handler of this.handlers.get(type) || []) handler(event);
      return event;
    }
    async dispatch(type, detail = {}) {
      const event = this.event(detail);
      for (const handler of this.handlers.get(type) || []) await handler(event);
      return event;
    }
  }
  const ctx2d = new Proxy({}, { get(target, key) {
    if (key in target) return target[key];
    if (key === 'measureText') return text => ({ width: String(text).length * 7 });
    if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
    return () => {};
  }, set(target, key, value) { target[key] = value; return true; } });
  class Element extends Events {
    constructor(tag, attributes = {}) {
      super(); this.tagName = tag.toUpperCase(); this.attributes = { ...attributes }; this.style = {}; this.dataset = {};
      this.hidden = Object.hasOwn(attributes, 'hidden'); this.disabled = Object.hasOwn(attributes, 'disabled');
      this.checked = Object.hasOwn(attributes, 'checked'); this.value = attributes.value || ''; this.open = false;
      this.width = 1600; this.height = 900; this.children = []; this._html = ''; this.textContent = '';
      const classes = new Set((attributes.class || '').split(' ').filter(Boolean));
      this.classList = { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name), toggle(name, force) { const add = force === undefined ? !classes.has(name) : force; if (add) classes.add(name); else classes.delete(name); return add; } };
      for (const [key, value] of Object.entries(attributes)) if (key.startsWith('data-')) this.dataset[key.slice(5)] = value;
      nodes.add(this); if (attributes.id) ids.set(attributes.id, this);
    }
    get innerHTML() { return this._html; }
    set innerHTML(value) { this.children.forEach(node => node.remove()); this._html = String(value); this.children = parse(this._html); }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    getContext() { return ctx2d; }
    getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, width: 1600, height: 900 }; }
    setPointerCapture() {}
    focus() {
      const previous = document.activeElement;
      if (previous === this) return;
      document.activeElement = this;
      previous?.dispatchSync('blur', { relatedTarget: this });
      this.dispatchSync('focus', { relatedTarget: previous });
    }
    showModal() { this.open = true; }
    close() { this.open = false; }
    append(node) { this.children.push(node); }
    remove() { nodes.delete(this); this.children.forEach(node => node.remove()); }
    get id() { return this.attributes.id || ''; }
    async click() { if (!this.disabled) await this.dispatch('click'); }
  }
  function parse(html) {
    return [...html.matchAll(/<([a-z][a-z0-9-]*)(\s[^<>]*?)?\/?\s*>/gi)].map(match => {
      const attrs = {};
      for (const item of (match[2] || '').matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[item[1]] = item[2] ?? item[3] ?? item[4] ?? '';
      return new Element(match[1], attrs);
    });
  }
  function select(selector) {
    return [...nodes].filter(node => {
      if (selector.startsWith('#')) return node.attributes.id === selector.slice(1);
      if (selector.startsWith('.')) return node.classList.contains(selector.slice(1));
      const match = selector.match(/^([\w-]*)?(?:\[([\w-]+)(?:="?([^"\]]+)"?)?\])?$/);
      if (!match) return false;
      if (match[1] && node.tagName.toLowerCase() !== match[1]) return false;
      if (match[2] === 'open') return node.open;
      if (match[2] && !Object.hasOwn(node.attributes, match[2])) return false;
      if (match[3] !== undefined && node.attributes[match[2]] !== match[3]) return false;
      return true;
    });
  }
  document = Object.assign(new Events(), { hidden: false, hasFocus: () => focused, getElementById: id => ids.get(id), querySelectorAll: select, querySelector: selector => select(selector)[0] || null, createElement: tag => new Element(tag) });
  parse(markup); document.body = select('body')[0]; document.documentElement = select('html')[0]; document.activeElement = document.body;
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { if (denyWrites) throw new Error('quota'); values.set(key, value); } };
  const window = Object.assign(new Events(), { devicePixelRatio: 1, localStorage: storage, scrollTo() {} });
  const context = createContext({ window, document, localStorage: storage, navigator: { getGamepads: () => gamepads }, Image: class { set src(_) {} },
    matchMedia: () => ({ matches: false }), location: { search: '?test=1' }, requestAnimationFrame: callback => raf.push(callback),
    setTimeout: () => 1, clearTimeout() {}, URLSearchParams, URL, Blob, structuredClone,
    console: { error: (...args) => errors.push(args.map(String).join(' ')), log() {}, warn() {} } });
  compiled.runInContext(context);
  const api = {
    ids, values, errors, window, document,
    setGamepads: value => { gamepads = value; },
    setFocus: value => { focused = value; },
    snapshot: () => normalized(window.__IMPERIUM_TEST__.snapshot()),
    click: id => { assert.ok(ids.has(id), `missing UI element ${id}`); return ids.get(id).click(); },
    data: async (key, value) => { const node = select(`[data-${key}]`).find(item => item.dataset[key] === value); assert.ok(node, `missing ${key}=${value}`); await node.click(); },
    key: (code, down = true, detail = {}) => window.dispatch(down ? 'keydown' : 'keyup', { code, repeat: false, ...detail }),
    frames(count) { for (let i = 0; i < count; i++) { const callback = raf.shift(); assert.ok(callback); time += 1000 / 60; callback(time); } assert.deepEqual(errors, [], 'application runtime error'); },
  };
  return api;
}

function nearDecisionDossier() {
  let { campaign, game: s } = beginCampaignMission(createCampaign(), { walkerId: 'WK01', difficulty: 'normal' });
  for (let frame = 0; frame < 20000 && !s.decision.active && s.status === 'playing'; frame++) {
    const p = s.player;
    const target = s.enemies.filter(e => !e.dead && e.active && Math.abs(e.x - p.x) < 1050).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    let move = Math.abs(s.evidence.x - p.x) > 35 ? Math.sign(s.evidence.x - p.x) : 0;
    if (target && Math.abs(target.x - p.x) < 680) move = 0;
    if (p.x > s.convoy.x + 360 && move > 0 && !s.convoy.arrived) move = 0;
    if (s.campaign.filtersDelivered && Math.abs(p.x - s.evidence.x) < 190) {
      if (!s.evidence.scanning) commandGame(s, 'interact');
      move = 0;
    }
    const vent = p.heat > 75 || p.overheated;
    updateGame(s, 1 / 60, { move, brace: !move, vent, fire: Boolean(target) && !vent, secondary: Boolean(target) && !vent && target.hp > 160, aimX: target?.x, aimY: target?.y });
  }
  assert.equal(s.decision.active, true, 'fixture reached decision through public controls');
  return checkpointCampaign(campaign, s, { beforeDecision: true });
}

let checks = 0;
const flowFilter = process.env.IMPERIUM_UI_FILTER ? new RegExp(process.env.IMPERIUM_UI_FILTER) : null;
async function check(name, fn) { if (flowFilter && !flowFilter.test(name)) return; await fn(); checks++; console.log(`PASS ${name}`); }

await check('cold start, five views, the chassis already aboard and independent simulation launch', async () => {
  const h = harness(); assert.equal(h.snapshot().view, 'campaign'); assert.equal(h.ids.get('menu').hidden, false);
  for (const view of ['hangar', 'archives', 'settings', 'operations', 'campaign']) { await h.data('view', view); assert.equal(h.snapshot().view, view); h.frames(1); }
  await h.data('view', 'hangar');
  for (const walker of PLAYABLE_WALKERS.filter(w => !w.unlock)) {
    await h.data('walker', walker.id); h.frames(1);
    assert.equal(h.snapshot().settings.walkerId, walker.id);
    assert.match(h.ids.get('rig-class').textContent, new RegExp(`${walker.legs} APPUIS`));
    assert.match(h.ids.get('rig-strength').textContent, /en réserve/);
  }
  await h.data('walker', 'WK09'); await h.click('confirm-rig');
  assert.equal(h.snapshot().settings.walkerId, 'WK09');
  await h.data('view', 'operations'); await h.data('mission', 'op02'); await h.click('deploy'); await h.click('launch');
  assert.equal(h.snapshot().game.missionId, 'op02'); assert.equal(h.snapshot().game.player.feet.length, 6); h.frames(2);
});

await check('pause writes an exact campaign checkpoint; a new script context resumes it', async () => {
  const h = harness(); await h.click('campaign-deploy'); await h.click('launch'); await h.key('KeyD'); h.frames(180); await h.key('KeyD', false);
  await h.click('pause-button'); const stopped = h.snapshot(); h.frames(30); assert.equal(h.snapshot().game.elapsed, stopped.game.elapsed);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, stopped.game); assert.equal(fresh.snapshot().activeMode, 'campaign');
  await fresh.key('KeyD'); fresh.frames(10); assert.ok(fresh.snapshot().game.elapsed > stopped.game.elapsed);
});

await check('switching to a simulation preserves the campaign and its resume button', async () => {
  const h = harness(); await h.click('campaign-deploy'); await h.click('launch'); await h.key('KeyD'); h.frames(90); await h.click('pause-button'); await h.click('to-menu');
  const checkpoint = h.snapshot().campaign.checkpoint;
  await h.data('view', 'operations'); await h.click('deploy'); await h.click('launch'); h.frames(3); await h.click('pause-button'); await h.click('to-menu');
  await h.data('view', 'campaign'); await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, checkpoint);
});

await check('a training ground opens from its card, ends in its own debrief and leaves the dossier alone', async () => {
  const h = harness(), before = h.snapshot().campaign; await h.data('view', 'operations'); assert.equal(h.ids.get('exercise-sheet').hidden, true);
  await h.data('mission', 'EX06'); assert.equal(h.ids.get('exercise-sheet').hidden, false); assert.match(h.ids.get('exercise-sheet').innerHTML, /Porte-voile Khelt/); assert.match(h.ids.get('exercise-cards').innerHTML, /Trois files/);
  await h.click('deploy'); await h.click('launch'); assert.equal(h.snapshot().game.missionId, 'EX06'); await h.key('KeyD');
  for (let i = 0; i < 9000 && h.snapshot().game.status === 'playing'; i++) h.frames(1);
  assert.equal(h.snapshot().game.status, 'won'); h.frames(2); assert.equal(h.ids.get('result-dialog').open, true); assert.match(h.ids.get('result-stats').innerHTML, /CE QU’ILS SONT DEVENUS/); assert.match(h.ids.get('result-stats').innerHTML, /PERSONNES SAUVES/);
  assert.deepEqual(h.snapshot().campaign, before); await h.click('next-operation'); assert.equal(h.snapshot().settings.missionId, 'EX07');
});

await check('a vehicle ground lists what to protect and reports its load', async () => {
  const h = harness(); await h.data('view', 'operations'); await h.data('mission', 'EX12'); assert.match(h.ids.get('exercise-sheet').innerHTML, /À PROTÉGER/); assert.match(h.ids.get('exercise-cards').innerHTML, /2 VÉHICULES/);
  await h.click('deploy'); await h.click('launch'); assert.equal(h.snapshot().game.engagement.rigs.length, 1); h.frames(120); await h.click('pause-button'); await h.click('to-menu');
  await h.data('view', 'operations'); await h.data('mission', 'EX14'); await h.click('deploy'); await h.click('launch'); h.frames(60); assert.equal(h.snapshot().game.enemies.at(-1).parts.length, 5);
});

await check('an observation ground names its species and reports what was written down', async () => {
  const h = harness(); await h.data('view', 'operations'); await h.data('mission', 'EX18'); assert.match(h.ids.get('exercise-cards').innerHTML, /6 ESPÈCES/); assert.match(h.ids.get('exercise-sheet').innerHTML, /Bœuf de givre/);
  await h.click('deploy'); await h.click('launch'); h.frames(240); assert.ok(h.snapshot().game.engagement.nature.creatures.length > 15); assert.equal(h.snapshot().game.enemies.length, 0);
});

await check('a machine ground announces what this chassis can pass, and the posture keys answer', async () => {
  const h = harness(); await h.data('view', 'hangar'); assert.match(h.ids.get('rig-strength').textContent, /Hauteur réglable de \d+ à \d+/); await h.data('view', 'operations'); await h.data('mission', 'EX22');
  assert.match(h.ids.get('exercise-cards').innerHTML, /3 PASSAGES/); assert.match(h.ids.get('exercise-sheet').innerHTML, /Passe en posture basse/); await h.click('deploy'); await h.click('launch'); h.frames(10);
  assert.equal(h.snapshot().game.trim, undefined); assert.equal(h.ids.get('trim-status').hidden, true); await h.key('ArrowDown'); h.frames(120); assert.equal(h.snapshot().game.trim.level, -1); assert.match(h.ids.get('trim-status').textContent, /POSTURE BASSE/); await h.key('KeyC'); h.frames(30); assert.match(h.ids.get('trim-status').textContent, /JAMBES/);
});

await check('the field grounds say what they hold, and start with a bare chassis', async () => {
  const h = harness(); await h.data('view', 'operations'); await h.data('mission', 'EX25'); assert.match(h.ids.get('exercise-cards').innerHTML, /7 MINES/); assert.match(h.ids.get('exercise-sheet').innerHTML, /détonateur/);
  await h.data('mission', 'EX27'); assert.match(h.ids.get('exercise-sheet').innerHTML, /treuil/); await h.click('deploy'); await h.click('launch'); h.frames(30); const game = h.snapshot().game; assert.equal(game.engagement.field.papers.length, 3); assert.equal(game.status, 'playing');
});

await check('a new campaign sortie says what its ground holds, saves it, and a simulation still reads as one', async () => {
  const h = harness(); await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /Vie sauvage : /); await h.click('launch'); h.frames(30);
  const { game, campaign } = h.snapshot(); assert.equal(game.missionId, 'MI01'); assert.equal(game.engagement.overlay, true); assert.ok(campaign.checkpoint.engagement.nature.creatures.length > 0); assert.equal(parseCampaign(h.values.get(CAMPAIGN_SAVE_KEY)).checkpoint.engagement.overlay, true);
});

await check('the logbook spends a day, fills a seat, closes a contract, and survives a reload', async () => {
  const dossier = parseCampaign(readFileSync(resolve(root, 'tests/fixtures/campaign-v15-mi15.json'), 'utf8')), opened = openVoyage(dossier); opened.voyage.since = 0; opened.resources.parts = 5;
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(opened)]])), press = road => { assert.ok(h.ids.get('ship-road').innerHTML.includes(`data-road="${road}"`), road); return h.ids.get('ship-road').dispatch('click', { target: { closest: () => ({ disabled: false, dataset: { road } }) } }); };
  await h.data('view', 'hangar'); assert.match(h.ids.get('ship-road').innerHTML, /13 jours sur place/); await press('salvage'); await press('store:kit');
  assert.equal(h.snapshot().campaign.resources.parts, 6); assert.match(h.ids.get('ship-road').innerHTML, /12 jours sur place/); assert.match(h.ids.get('ship-road').innerHTML, /1 place prise sur 16/);
  await press('advance'); assert.equal(h.snapshot().campaign.resources.parts, 9); assert.match(h.ids.get('ship-road').innerHTML, /En garantie : les congés/); await press('settle:paid'); assert.equal(h.snapshot().campaign.resources.parts, 5); assert.match(h.ids.get('ship-road').innerHTML, /rendue, garantie levée/);
  await h.data('view', 'contracts'); assert.match(h.ids.get('contract-board').innerHTML, /FERMÉ · MONDE QUITTÉ/); assert.match(h.ids.get('contract-board').innerHTML, /OUVERT · 5 JOURS/);
  await h.data('view', 'campaign'); await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /Mois des fours.*Chargé pour cette sortie : 1 × kit de radiateur/); await h.click('launch'); h.frames(5);
  assert.equal(h.snapshot().game.player.radiator.repairKits, 3); const again = harness(h.values); assert.deepEqual(again.snapshot().campaign.voyage, h.snapshot().campaign.voyage);
});

await check('the ending names what held and what was missing, without a mark', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, readFileSync(resolve(root, 'tests/fixtures/campaign-v16-mi32.json'), 'utf8')]])); await h.data('view', 'campaign'); await h.data('chapter', 'MI32');
  const html = h.ids.get('campaign-debrief').innerHTML; assert.match(html, /Ce qui a tenu/); assert.match(html, /On vit encore de ses propres pompes à [A-Z]/); assert.doesNotMatch(html, /undefined|\[object/); assert.equal(html.match(/<li><strong>/g).length, 7);
});

await check('the last scene can be seen again from the dossier, ends by itself and writes nothing', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, readFileSync(resolve(root, 'tests/fixtures/campaign-v16-mi32.json'), 'utf8')]])), before = JSON.stringify(h.snapshot().campaign); await h.data('view', 'campaign'); await h.data('chapter', 'MI17'); assert.equal(h.ids.get('campaign-scene').hidden, true);
  await h.data('chapter', 'MI32'); await h.click('campaign-scene'); assert.equal(h.ids.get('menu').hidden, true); const places = new Set(); for (let i = 0; i < 9000 && !h.ids.get('scene').hidden; i++) { places.add(h.ids.get('scene-place').textContent); h.frames(1); }
  assert.equal(places.size, 9); assert.ok(places.has('Verger de Thyr') && places.has('Les communes debout')); assert.equal(h.ids.get('scene').hidden, true); assert.equal(h.ids.get('menu').hidden, false); assert.equal(h.ids.get('game-screen').hidden, true); assert.equal(JSON.stringify(h.snapshot().campaign), before);
});

await check('the orders show the ground without starting the mission', async () => {
  const h = harness(), before = JSON.stringify(h.snapshot().campaign); await h.data('chapter', 'MI01'); await h.click('campaign-deploy'); assert.equal(h.ids.get('briefing-view').hidden, false); h.frames(30); assert.equal(h.snapshot().game, null); assert.equal(JSON.stringify(h.snapshot().campaign), before);
  await h.data('view', 'operations'); await h.click('deploy'); h.frames(5); assert.equal(h.ids.get('briefing-view').hidden, false); await h.click('launch'); h.frames(5); assert.equal(h.snapshot().game.elapsed > 0, true);
});

await check('the radio shows who speaks, with a face when there is one', async () => {
  const h = harness(); await h.data('chapter', 'MI01'); await h.click('campaign-deploy'); await h.click('launch'); const seen = [];
  for (let i = 0; i < 60 && !seen.some(v => v[2]); i++) { h.frames(30); seen.push([h.ids.get('radio-name').textContent, h.ids.get('radio-text').textContent, h.ids.get('radio-face').hidden === false && h.ids.get('radio-portrait').src]); }
  const [name, words, face] = seen.find(v => v[2]) ?? []; assert.ok(face, JSON.stringify(seen.slice(-3))); assert.match(name, /^(TESS|SAMI|HOLT|ILAN|SERA)/); assert.match(words, /^«/);
});

await check('the library opens with the reports, turns its shelves, and writes nothing', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, readFileSync(resolve(root, 'tests/fixtures/campaign-v16-mi32.json'), 'utf8')]])), before = JSON.stringify(h.snapshot().campaign), shelf = id => h.ids.get('archive-content').dispatch('click', { target: { closest: () => ({ dataset: { codex: id } }) } });
  await h.data('view', 'archives'); await h.data('archive', 'codex'); assert.match(h.ids.get('archive-content').innerHTML, /Sera Vey/); assert.match(h.ids.get('archive-content').innerHTML, /<img src="data:/);
  await shelf('acts'); assert.match(h.ids.get('archive-content').innerHTML, /Annexe C du DC-7/); assert.doesNotMatch(h.ids.get('archive-content').innerHTML, /undefined|\[object/); assert.equal(JSON.stringify(h.snapshot().campaign), before);
  await h.data('archive', 'factions'); assert.match(h.ids.get('archive-content').innerHTML, /<img src="data:image\/svg[^>]*>.*Tisserands d’Ilex/s); assert.match(h.ids.get('archive-content').innerHTML, /À vos côtés/);
  await h.data('archive', 'worlds'); assert.match(h.ids.get('archive-content').innerHTML, /4 missions sur 4/);
  const fresh = harness(); await fresh.data('view', 'archives'); await fresh.data('archive', 'codex'); await fresh.data('archive', 'factions'); assert.match(fresh.ids.get('archive-content').innerHTML, /Dossier non communiqué/); assert.doesNotMatch(fresh.ids.get('archive-content').innerHTML, /Directoire/); await fresh.data('archive', 'codex'); assert.match(fresh.ids.get('archive-content').innerHTML, /Rien sur ce rayon/);
});

await check('decision, debrief, pipe repair and replay leave one official dossier', async () => {
  const values = new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(nearDecisionDossier())]]), h = harness(values);
  await h.click('campaign-resume'); h.frames(2); assert.equal(h.ids.get('decision-dialog').open, true);
  await h.data('choice', 'defy'); await h.key('KeyD');
  for (let i = 0; i < 1000 && h.snapshot().game.status === 'playing'; i++) h.frames(1);
  await h.key('KeyD', false); assert.equal(h.snapshot().game.status, 'won'); assert.equal(h.ids.get('result-dialog').open, true);
  assert.equal(h.snapshot().campaign.resources.parts, 10); assert.equal(h.snapshot().campaign.completed.MI01.noticeFiled, true);
  await h.click('next-operation'); assert.equal(h.snapshot().view, 'hangar'); await h.click('campaign-repair-pipe');
  assert.equal(h.snapshot().campaign.resources.parts, 8); assert.equal(h.snapshot().campaign.world.vesper.pipeRepaired, true);
  const receipt = h.snapshot().campaign.completed.MI01;
  await h.data('view', 'campaign'); await h.data('chapter', 'MI01'); await h.click('campaign-deploy'); await h.click('launch'); h.frames(5);
  assert.equal(h.snapshot().campaignReplay, true); assert.deepEqual(h.snapshot().campaign.completed.MI01, receipt);
  assert.equal(parseCampaign(values.get(CAMPAIGN_SAVE_KEY)).resources.parts, 8);
});

const legacyDossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v1-mi01.json'), 'utf8'));

await check('MI02 is locked initially; a real v1 MI01 dossier unlocks it and resumes its own train', async () => {
  const locked = harness(); await locked.data('chapter', 'MI02');
  assert.equal(locked.ids.get('campaign-order-title').textContent, 'Le couloir quarante-deux');
  const original = JSON.stringify(legacyDossier.completed);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, original]]));
  assert.equal(h.values.get(CAMPAIGN_SAVE_KEY), original, 'reading migration must not overwrite the original dossier');
  assert.equal(h.ids.get('campaign-order-title').textContent, 'La dette sous la poussière');
  await h.click('campaign-deploy'); assert.equal(h.ids.get('briefing-title').textContent, 'La dette sous la poussière');
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI02'); assert.equal(h.snapshot().campaignReplay, false);
  assert.equal(h.snapshot().game.campaign.context.noticeFiled, legacyDossier.completed.world.vesper.noticeFiled);
  await h.key('KeyD'); h.frames(120); await h.key('KeyD', false); await h.click('pause-button');
  const paused = h.snapshot(); h.frames(30); assert.deepEqual(h.snapshot().game.train, paused.game.train);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused.game);
  await fresh.click('pause-button'); await fresh.click('to-menu');
  await fresh.data('chapter', 'MI01'); await fresh.click('campaign-deploy'); await fresh.click('launch'); fresh.frames(3);
  assert.equal(fresh.snapshot().game.missionId, 'MI01'); assert.equal(fresh.snapshot().campaignReplay, true);
  assert.deepEqual(fresh.snapshot().campaign.checkpoint, paused.campaign.checkpoint);
  await fresh.click('pause-button'); await fresh.click('to-menu'); await fresh.click('campaign-resume');
  assert.equal(fresh.snapshot().game.missionId, 'MI02'); assert.equal(fresh.snapshot().campaignReplay, false);
});

await check('MI02 decision uses its own wording and a reload preserves the signed report before extraction', async () => {
  const initial = parseCampaign(JSON.stringify(legacyDossier.completed));
  const started = beginCampaignMission(initial, { missionId: 'MI02', walkerId: 'WK01', difficulty: 'normal' });
  pilotMI02(started.game, { stopAt: state => state.decision.active });
  assert.equal(started.game.decision.active, true);
  const dossier = checkpointCampaign(started.campaign, started.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.match(h.ids.get('decision-title').textContent, /noms/);
  assert.match(h.ids.get('decision-body').textContent, /ouvriers/);
  const elapsed = h.snapshot().game.elapsed; h.frames(30); assert.equal(h.snapshot().game.elapsed, elapsed);
  await h.data('choice', 'defy'); assert.equal(h.snapshot().game.campaign.recordFiled, true);
  assert.equal(h.snapshot().campaign.checkpoint.campaign.recordFiled, true);
  assert.equal(h.snapshot().campaign.completed.MI02, undefined);
  const fresh = harness(h.values); await fresh.click('campaign-resume'); fresh.frames(2);
  assert.equal(fresh.snapshot().game.decision.choice, 'defy'); assert.equal(fresh.ids.get('decision-dialog').open, false);
});

await check('MI02 extraction records both missions, displays its own debrief and keeps separate archive entries', async () => {
  const initial = parseCampaign(JSON.stringify(legacyDossier.completed));
  const started = beginCampaignMission(initial, { missionId: 'MI02', walkerId: 'WK09', difficulty: 'normal' });
  pilotMI02(started.game, { stopAt: state => state.decision.resolved && state.player.x > state.extraction.x - 145 });
  assert.equal(started.game.status, 'playing');
  const dossier = checkpointCampaign(started.campaign, started.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.key('KeyD');
  for (let i = 0; i < 400 && h.snapshot().game.status === 'playing'; i++) h.frames(1);
  await h.key('KeyD', false);
  assert.equal(h.snapshot().game.status, 'won'); assert.ok(h.snapshot().campaign.completed.MI02);
  assert.deepEqual(h.snapshot().campaign.completed.MI01, initial.completed.MI01);
  assert.match(h.ids.get('result-stats').innerHTML, /OUVRIERS LIBÉRÉS/);
  assert.doesNotMatch(h.ids.get('result-stats').innerHTML, /FILTRES LIVRÉS/);
  await h.click('result-menu');
  assert.match(h.ids.get('campaign-debrief').innerHTML, /MI02 \/ RAPPORT/);
  await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /CAMPAGNE \/ MI01/);
  assert.match(h.ids.get('archive-content').innerHTML, /CAMPAGNE \/ MI02/);
});

const previousDossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v2-mi02.json'), 'utf8'));

await check('MI03 unlocks only after MI02, migrates a historical v2 dossier and resumes a new chassis exactly', async () => {
  const locked = harness(new Map([[CAMPAIGN_SAVE_KEY, JSON.stringify(legacyDossier.completed)]]));
  await locked.data('chapter', 'MI03');
  assert.equal(locked.ids.get('campaign-order-title').textContent, 'La dette sous la poussière');
  const original = JSON.stringify(previousDossier.completed), values = new Map([[CAMPAIGN_SAVE_KEY, original]]);
  const h = harness(values);
  assert.equal(values.get(CAMPAIGN_SAVE_KEY), original);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Une fenêtre encore allumée');
  await h.data('view', 'hangar'); await h.data('walker', 'WK06'); await h.click('confirm-rig');
  await h.click('campaign-deploy');
  assert.match(h.ids.get('briefing-description').textContent, /survivants du train/);
  await h.click('launch'); await h.key('KeyD'); h.frames(120); await h.key('KeyD', false);
  assert.equal(h.snapshot().game.missionId, 'MI03');
  assert.equal(h.snapshot().game.walkerId, 'WK06');
  assert.equal(h.snapshot().game.network.stations.length, 3);
  assert.match(h.ids.get('convoy-status').textContent, /ÉMISSIONS IDENTIFIÉES/);
  await h.click('pause-button'); const paused = h.snapshot();
  const fresh = harness(values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused.game);
  assert.equal(fresh.snapshot().settings.walkerId, 'WK06');
  assert.match(fresh.ids.get('ammo-reserve').textContent, /RÉSERVE 96 \/ 96/);
});

await check('MI03 identification work survives pause and reload without becoming a filter or train objective', async () => {
  const started = beginCampaignMission(parseCampaign(JSON.stringify(previousDossier.completed)), { missionId: 'MI03', walkerId: 'WK02', difficulty: 'normal', seed: 1847 });
  pilotMI03(started.game, { stopAt: s => s.network.stations[1].scanning && s.network.stations[1].scanProgress > .5 });
  assert.equal(started.game.network.stations[1].scanning, true);
  const dossier = checkpointCampaign(started.campaign, started.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const scan = h.snapshot().game.network.stations[1].scanProgress;
  h.frames(120); assert.equal(h.snapshot().game.network.stations[1].scanProgress, scan);
  const fresh = harness(h.values); await fresh.click('campaign-resume'); fresh.frames(130);
  assert.equal(fresh.snapshot().game.network.stations[1].verified, true);
  assert.match(fresh.ids.get('hud-objectives').innerHTML, /mission|émissions|militaire|réseau|Vérifier/i);
  assert.doesNotMatch(fresh.ids.get('convoy-status').textContent, /FILTRES|TRAIN/);
});

for (const choice of ['obey', 'defy']) await check(`MI03 ${choice} decision, extraction, world facts and three archive reports stay consistent`, async () => {
  const initial = parseCampaign(JSON.stringify(previousDossier.completed));
  const started = beginCampaignMission(initial, { missionId: 'MI03', walkerId: 'WK10', difficulty: 'normal', seed: 1847 });
  pilotMI03(started.game, { stopAt: s => s.decision.active });
  assert.equal(started.game.decision.active, true);
  const dossier = checkpointCampaign(started.campaign, started.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.match(h.ids.get('decision-body').textContent, /dispensaire/);
  const elapsed = h.snapshot().game.elapsed; h.frames(30); assert.equal(h.snapshot().game.elapsed, elapsed);
  await h.data('choice', choice);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.equal(fresh.snapshot().game.decision.choice, choice);
  assert.equal(fresh.snapshot().game.campaign.civilRelaysOnline, choice === 'defy' ? 2 : 0);
  await fresh.key('KeyD');
  for (let frame = 0; frame < 1500 && fresh.snapshot().game.status === 'playing'; frame++) fresh.frames(1);
  await fresh.key('KeyD', false);
  assert.equal(fresh.snapshot().game.status, 'won');
  const completed = fresh.snapshot().campaign;
  assert.equal(completed.completed.MI03.witnessAvailable, choice === 'defy');
  assert.equal(completed.completed.MI03.residentsLost, 0);
  assert.deepEqual(completed.completed.MI01, initial.completed.MI01);
  assert.deepEqual(completed.completed.MI02, initial.completed.MI02);
  assert.equal(completed.resources.parts, initial.resources.parts + 4);
  assert.match(fresh.ids.get('result-stats').innerHTML, /RÉSEAUX CIVILS ACTIFS/);
  assert.doesNotMatch(fresh.ids.get('result-stats').innerHTML, /FILTRES LIVRÉS|OUVRIERS LIBÉRÉS/);
  await fresh.click('next-operation');
  assert.equal(fresh.ids.get('workshop-network').hidden, false);
  await fresh.data('view', 'campaign');
  assert.match(fresh.ids.get('campaign-debrief').innerHTML, /MI03 \/ RAPPORT/);
  assert.equal(fresh.ids.get('campaign-progress').textContent, `3 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  for (const id of ['MI01', 'MI02', 'MI03']) assert.match(fresh.ids.get('archive-content').innerHTML, new RegExp(`CAMPAGNE / ${id}`));
  await fresh.data('view', 'campaign'); await fresh.data('chapter', 'MI03'); await fresh.click('campaign-deploy'); await fresh.click('launch'); fresh.frames(2);
  assert.equal(fresh.snapshot().campaignReplay, true);
  assert.deepEqual(fresh.snapshot().campaign.completed, completed.completed);
  assert.equal(fresh.snapshot().campaign.resources.parts, completed.resources.parts);
});

const v3Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v3-mi03.json'), 'utf8'));

await check('MI04 requires MI03 and the migrated historical dossier exposes concrete inherited briefing conditions', async () => {
  const locked = harness(new Map([[CAMPAIGN_SAVE_KEY, JSON.stringify(previousDossier.completed)]]));
  await locked.data('chapter', 'MI04');
  assert.equal(locked.ids.get('campaign-order-title').textContent, 'Une fenêtre encore allumée');
  const raw = JSON.stringify(v3Dossier.completed), values = new Map([[CAMPAIGN_SAVE_KEY, raw]]);
  const h = harness(values);
  assert.equal(values.get(CAMPAIGN_SAVE_KEY), raw, 'reading a historic dossier must not rewrite it');
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Ce qui reste dans les filtres');
  assert.equal(h.ids.get('campaign-transition').hidden, true);
  await h.click('campaign-deploy');
  assert.match(h.ids.get('briefing-description').textContent, /quatre secondes par vanne/);
  assert.match(h.ids.get('briefing-description').textContent, /canal du dispensaire est ouvert/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI04');
  assert.equal(h.snapshot().game.campaign.witnessContacted, false);
  assert.match(h.ids.get('convoy-status').textContent, /TURBINES REFROIDIES/);
  assert.doesNotMatch(h.ids.get('convoy-status').textContent, /FILTRES|ÉMISSIONS/);
});

await check('MI04 a partly opened valve survives pause and exact reload, then visibly completes', async () => {
  const started = beginCampaignMission(parseCampaign(JSON.stringify(v3Dossier.completed)), { missionId: 'MI04', walkerId: 'WK06', difficulty: 'normal', seed: 1847 });
  pilotMI04(started.game, { stopAt: s => s.industrial.turbines[0].working && s.industrial.turbines[0].progress > .4 });
  assert.equal(started.game.industrial.turbines[0].working, true);
  const dossier = checkpointCampaign(started.campaign, started.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const paused = h.snapshot().game;
  h.frames(90); assert.deepEqual(h.snapshot().game, paused);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  fresh.frames(160);
  assert.equal(fresh.snapshot().game.industrial.turbines[0].cooled, true);
  assert.match(fresh.ids.get('convoy-status').textContent, /1 \/ 2 TURBINES/);
});

for (const choice of ['obey', 'defy']) await check(`MI04 ${choice} records the technical copy, contact and four reports without replay rewards`, async () => {
  const initial = parseCampaign(JSON.stringify(v3Dossier.completed));
  const started = beginCampaignMission(initial, { missionId: 'MI04', walkerId: 'WK01', difficulty: 'normal', seed: 1847 });
  pilotMI04(started.game, { stopAt: s => s.decision.active });
  assert.equal(started.game.decision.active, true);
  const dossier = checkpointCampaign(started.campaign, started.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.match(h.ids.get('decision-body').textContent, /remplac|journal/);
  const elapsed = h.snapshot().game.elapsed; h.frames(20); assert.equal(h.snapshot().game.elapsed, elapsed);
  await h.data('choice', choice);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.equal(fresh.snapshot().game.decision.choice, choice);
  await fresh.key('KeyD');
  for (let frame = 0; frame < 1800 && fresh.snapshot().game.status === 'playing'; frame++) fresh.frames(1);
  await fresh.key('KeyD', false);
  assert.equal(fresh.snapshot().game.status, 'won');
  const completed = fresh.snapshot().campaign;
  assert.equal(completed.completed.MI04.technicalEvidence, true);
  assert.equal(completed.completed.MI04.witnessContacted, true);
  assert.equal(completed.completed.MI04.reportFiled, choice === 'defy');
  assert.equal(completed.resources.parts, initial.resources.parts + 4);
  for (const id of ['MI01', 'MI02', 'MI03']) assert.deepEqual(completed.completed[id], initial.completed[id]);
  assert.match(fresh.ids.get('result-stats').innerHTML, /JOURNAL PT01|COPIE CONSERVÉE/);
  assert.doesNotMatch(fresh.ids.get('result-stats').innerHTML, /FILTRES LIVRÉS|OUVRIERS LIBÉRÉS|RÉSEAUX CIVILS ACTIFS/);
  await fresh.click('next-operation');
  assert.equal(fresh.ids.get('workshop-industrial').hidden, false);
  assert.match(fresh.ids.get('workshop-condition').textContent, /radiateur/);
  await fresh.data('view', 'campaign');
  assert.equal(fresh.ids.get('campaign-progress').textContent, `4 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.equal(fresh.ids.get('campaign-transition').hidden, false);
  assert.match(fresh.ids.get('campaign-transition-text').textContent, /Nacre/);
  await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  for (const id of ['MI01', 'MI02', 'MI03', 'MI04']) assert.match(fresh.ids.get('archive-content').innerHTML, new RegExp(`CAMPAGNE / ${id}`));
  await fresh.data('view', 'campaign'); await fresh.data('chapter', 'MI04'); await fresh.click('campaign-deploy'); await fresh.click('launch'); fresh.frames(2);
  assert.equal(fresh.snapshot().campaignReplay, true);
  assert.deepEqual(fresh.snapshot().campaign.completed, completed.completed);
  assert.equal(fresh.snapshot().campaign.resources.parts, completed.resources.parts);
});

await check('MI04 lost-journal UI keeps a neutral decision and records a loss without granting PT01', async () => {
  const started = beginCampaignMission(parseCampaign(JSON.stringify(v3Dossier.completed)), { missionId: 'MI04', walkerId: 'WK05', difficulty: 'normal', seed: 1847 });
  pilotMI04(started.game, { destroyPost: true, stopAt: s => s.decision.active });
  assert.equal(started.game.industrial.post.destroyed, true);
  const dossier = checkpointCampaign(started.campaign, started.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.ids.get('decision-title').textContent, 'Le relevé de maintenance');
  assert.equal(h.snapshot().game.campaign.technicalEvidence, false);
  assert.match(h.ids.get('decision-body').textContent, /détruit|perdu|ruines/);
  await h.data('choice', 'defy'); await h.key('KeyD');
  for (let frame = 0; frame < 1900 && h.snapshot().game.status === 'playing'; frame++) h.frames(1);
  await h.key('KeyD', false);
  assert.equal(h.snapshot().game.status, 'won');
  assert.equal(h.snapshot().campaign.completed.MI04.technicalEvidence, false);
  assert.match(h.ids.get('result-stats').innerHTML, /journal technique est perdu/);
  assert.doesNotMatch(h.ids.get('result-stats').innerHTML, /COPIE CONSERVÉE|copie du journal PT01 reste conservée/);
  await h.click('result-menu');
  assert.match(h.ids.get('campaign-transition-text').textContent, /autre source technique/);
  assert.match(h.ids.get('campaign-debrief').innerHTML, /Constat technique joint/);
});

await check('radiator controls show damage, pause repair, preserve finite kits and cancel on movement', async () => {
  // Deliberate worn-fleet unit fixture; it does not assert a played victory or damage route.
  const worn = createCampaign(); worn.fleet.WK01.radiator = 20;
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(worn)]]));
  await h.click('campaign-deploy'); await h.click('launch'); h.frames(2);
  assert.equal(h.ids.get('radiator-value').textContent, '20 %');
  assert.match(h.ids.get('radiator-condition').textContent, /DISSIPATION 48 % · 2 KITS/);
  await h.key('KeyT'); h.frames(90); await h.key('KeyT', false);
  assert.equal(h.snapshot().game.player.radiator.repairing, true);
  await h.click('pause-button'); const paused = h.snapshot().game;
  h.frames(90); assert.deepEqual(h.snapshot().game, paused);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  fresh.frames(180);
  assert.equal(fresh.snapshot().game.player.radiator.health, 80);
  assert.equal(fresh.snapshot().game.player.radiator.repairKits, 1);
  await fresh.click('radiator-repair'); fresh.frames(10);
  await fresh.key('KeyD'); fresh.frames(2); await fresh.key('KeyD', false);
  assert.equal(fresh.snapshot().game.player.radiator.repairing, false);
  assert.equal(fresh.snapshot().game.player.radiator.repairKits, 1);
  for (let frame = 0; frame < 180 && (Math.abs(fresh.snapshot().game.player.speed) > 3 || fresh.snapshot().game.player.feet.some(foot => !foot.contact)); frame++) fresh.frames(1);
  fresh.frames(10); await fresh.click('radiator-repair');
  assert.equal(fresh.snapshot().game.player.radiator.repairing, true, 'the settled chassis accepts a second field repair');
  fresh.frames(250);
  assert.equal(fresh.snapshot().game.player.radiator.health, 100);
  assert.equal(fresh.snapshot().game.player.radiator.repairKits, 0);
  assert.equal(fresh.ids.get('radiator-repair').disabled, true);
});

await check('an exhausted finite reserve remains empty after UI reload and displays an explicit resupply hint', async () => {
  const started = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK02', difficulty: 'normal' });
  const s = started.game;
  for (let frame = 0; frame < 20000 && (s.player.ammo || s.player.reserveAmmo); frame++) {
    const vent = s.player.heat > 72 || s.player.overheated;
    updateGame(s, 1 / 60, { brace: true, fire: !vent, vent, aimX: s.player.x + 500, aimY: 80 });
  }
  assert.equal(s.player.ammo + s.player.reserveAmmo, 0);
  const dossier = checkpointCampaign(started.campaign, s);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.match(h.ids.get('ammo-reserve').textContent, /RÉSERVE ÉPUISÉE/);
  await h.key('KeyR'); h.frames(180); await h.key('KeyR', false);
  assert.equal(h.snapshot().game.player.ammo, 0);
  assert.equal(h.snapshot().game.player.reserveAmmo, 0);
  assert.equal(h.snapshot().game.player.reloadTime, 0);
  await h.click('pause-button'); const exhausted = h.snapshot().game;
  await h.click('to-menu'); await h.data('view','hangar'); await h.data('walker','WK09'); await h.click('confirm-rig');
  await h.data('view','operations'); await h.data('mission','op03');
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, exhausted, 'menu selections and a new context cannot refill the exhausted sortie');
  assert.equal(fresh.snapshot().game.walkerId, 'WK02');
});

await check('unsupported saves remain untouched until an explicit new dossier', async () => {
  const raw = JSON.stringify({ ...createCampaign(), version: CAMPAIGN_SAVE_VERSION + 1 }); const values = new Map([[CAMPAIGN_SAVE_KEY, raw]]), h = harness(values);
  assert.equal(h.snapshot().campaignBlocked, true); assert.equal(h.ids.get('campaign-deploy').disabled, true);
  h.frames(3); assert.equal(values.get(CAMPAIGN_SAVE_KEY), raw);
  await h.click('campaign-new'); await h.click('campaign-confirm-new'); assert.equal(h.snapshot().campaignBlocked, false);
  assert.equal(parseCampaign(values.get(CAMPAIGN_SAVE_KEY)).stage, 'hangar');
});

await check('storage refusal is visible during play; session progression remains usable', async () => {
  const h = harness(new Map(), { denyWrites: true }); await h.click('campaign-deploy'); await h.click('launch');
  assert.match(h.ids.get('toast').textContent, /refusée|indisponible|insuffisant/); assert.equal(h.ids.get('toast').hidden, false);
  await h.key('KeyD'); h.frames(30); assert.ok(h.snapshot().game.player.x > 300);
});

await check('an asynchronous import returns an active mission to the menu safely', async () => {
  const h = harness(); let resolveFile;
  h.ids.get('campaign-file').files = [{ size: 500, text: () => new Promise(resolve => { resolveFile = resolve; }) }];
  const reading = h.ids.get('campaign-file').dispatch('change');
  await h.click('campaign-deploy'); await h.click('launch'); h.frames(2);
  resolveFile(serializeCampaign(createCampaign())); await reading;
  assert.equal(h.snapshot().inGame, false); await h.click('campaign-confirm-import');
  assert.equal(h.snapshot().game, null); assert.equal(h.ids.get('menu').hidden, false); assert.equal(h.ids.get('game-screen').hidden, true);
  assert.equal(h.snapshot().campaign.stage, 'hangar');
});

const v4Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v4-mi04.json'), 'utf8'));

await check('importing a genuine v4 Vesper dossier unlocks Nacre in the delivered interface', async () => {
  const h = harness(), raw = JSON.stringify(v4Dossier.completed);
  h.ids.get('campaign-file').files = [{ size: raw.length, text: async () => raw }];
  await h.ids.get('campaign-file').dispatch('change');
  assert.equal(h.ids.get('campaign-import-dialog').open, true);
  assert.match(h.ids.get('campaign-import-summary').textContent, /MI04/);
  await h.click('campaign-confirm-import');
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Le prix du passage');
  assert.equal(h.ids.get('campaign-progress').textContent, `4 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.deepEqual(h.snapshot().campaign.completed, v4Dossier.completed.completed);
  await h.click('campaign-deploy');
  assert.match(h.ids.get('briefing-description').textContent, /journal de Vesper/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI05');
  assert.equal(h.ids.get('tide-instrument').hidden, false);
  assert.equal(h.ids.get('tide-phase').textContent, 'BASSE MER');
  assert.match(h.ids.get('convoy-status').textContent, /CÂBLES LIBÉRÉS/);
});

await check('Nacre tide and bridge work freeze on pause and restore through the delivered save wiring', async () => {
  const initial = parseCampaign(JSON.stringify(v4Dossier.completed));
  const start = beginCampaignMission(initial, { missionId: 'MI05', walkerId: 'WK09', seed: 1847 });
  pilotMI05(start.game, { stopAt: s => s.channel.banks[0].working && s.channel.banks[0].progress > 0.35 });
  const dossier = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const paused = h.snapshot().game;
  h.frames(180); assert.deepEqual(h.snapshot().game, paused);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  fresh.frames(180);
  assert.equal(fresh.snapshot().game.channel.banks[0].bridgeRaised, true);
  assert.equal(fresh.ids.get('tide-instrument').hidden, false);
  assert.match(fresh.ids.get('tide-window').textContent, /CHANGEMENT DANS/);
  await fresh.click('pause-button'); await fresh.click('to-menu');
  await fresh.data('view', 'operations'); await fresh.click('deploy'); await fresh.click('launch'); fresh.frames(2);
  assert.equal(fresh.ids.get('tide-instrument').hidden, true);
  assert.equal(fresh.snapshot().campaign.activeMissionId, 'MI05');
});

for (const choice of ['obey', 'defy']) await check(`MI05 ${choice} debrief, archives, workshop fuel and replay keep the first report`, async () => {
  const initial = parseCampaign(JSON.stringify(v4Dossier.completed));
  const start = beginCampaignMission(initial, { missionId: 'MI05', walkerId: 'WK01', seed: 1847 });
  pilotMI05(start.game, { stopAt: s => s.decision.active });
  const dossier = checkpointCampaign(start.campaign, start.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.ids.get('decision-dialog').open, true);
  assert.match(h.ids.get('decision-body').textContent, /Saisie|Rive-Courte/);
  await h.data('choice', choice);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.equal(fresh.snapshot().game.decision.choice, choice);
  await fresh.key('KeyD');
  for (let frame = 0; frame < 1200 && fresh.snapshot().game.status === 'playing'; frame++) fresh.frames(1);
  await fresh.key('KeyD', false);
  assert.equal(fresh.snapshot().game.status, 'won');
  const completed = fresh.snapshot().campaign;
  assert.equal(completed.completed.MI05.refugeesPassed, 12);
  assert.equal(completed.completed.MI05.reportFiled, choice === 'defy');
  assert.equal(completed.resources.fuel, 2);
  assert.match(fresh.ids.get('result-stats').innerHTML, /PASSAGERS AU QUAI/);
  assert.doesNotMatch(fresh.ids.get('result-stats').innerHTML, /FILTRES LIVRÉS|JOURNAL PT01/);
  await fresh.click('next-operation');
  assert.equal(fresh.ids.get('workshop-nacre').hidden, false);
  assert.equal(fresh.ids.get('workshop-fuel').textContent, '2 LOTS DE CARBURANT EN RÉSERVE');
  await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  assert.match(fresh.ids.get('archive-content').innerHTML, /CAMPAGNE \/ MI05/);
  assert.match(fresh.ids.get('archive-content').innerHTML, /Vann Ostre/);
  await fresh.data('view', 'campaign');
  assert.equal(fresh.ids.get('campaign-progress').textContent, `5 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await fresh.data('chapter', 'MI05');
  await fresh.click('campaign-deploy'); await fresh.click('launch'); fresh.frames(2);
  assert.equal(fresh.snapshot().campaignReplay, true);
  assert.deepEqual(fresh.snapshot().campaign.completed, completed.completed);
  assert.deepEqual(fresh.snapshot().campaign.resources, completed.resources);
});

await check('the UI records a lost civil boat and skipped fuel without granting either arrival or stock', async () => {
  const start = beginCampaignMission(parseCampaign(JSON.stringify(v4Dossier.completed)), { missionId: 'MI05', walkerId: 'WK05', seed: 1847 });
  pilotMI05(start.game, { destroyBoat: true, skipFuel: true, stopAt: s => s.decision.active });
  assert.equal(start.game.channel.boat.destroyed, true);
  const dossier = checkpointCampaign(start.campaign, start.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2); await h.data('choice', 'defy');
  await h.key('KeyD');
  for (let frame = 0; frame < 1200 && h.snapshot().game.status === 'playing'; frame++) h.frames(1);
  await h.key('KeyD', false);
  assert.equal(h.snapshot().game.status, 'won');
  assert.equal(h.snapshot().campaign.completed.MI05.refugeesPassed, 0);
  assert.equal(h.snapshot().campaign.completed.MI05.refugeesLost, 12);
  assert.equal(h.snapshot().campaign.resources.fuel, 0);
  assert.match(h.ids.get('result-stats').innerHTML, /0 passagers au quai ; 12 perdus/);
  await h.click('next-operation');
  assert.equal(h.ids.get('workshop-fuel').textContent, '0 LOT DE CARBURANT EN RÉSERVE');
});

const v5Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v5-mi05.json'), 'utf8'));
const dikeStart = () => beginCampaignMission(parseCampaign(JSON.stringify(v5Dossier.completed)), { missionId: 'MI06', walkerId: 'WK09', seed: 1847 });

await check('a genuine v5 import unlocks MI06 with its actual stock and ten distinct local residents', async () => {
  const h = harness(), raw = JSON.stringify(v5Dossier.completed);
  h.ids.get('campaign-file').files = [{ size: raw.length, text: async () => raw }];
  await h.ids.get('campaign-file').dispatch('change'); await h.click('campaign-confirm-import');
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Les maisons sous la ligne');
  assert.equal(h.ids.get('campaign-progress').textContent, `5 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.deepEqual(h.snapshot().campaign.completed, v5Dossier.completed.completed);
  await h.click('campaign-deploy');
  assert.match(h.ids.get('briefing-description').textContent, /dix habitants/);
  assert.match(h.ids.get('briefing-description').textContent, /Deux lots/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI06');
  assert.equal(h.snapshot().game.campaign.context.refugeesPassed, 12);
  assert.equal(h.snapshot().game.campaign.residentsTotal, 10);
  assert.equal(h.ids.get('dike-instrument').hidden, false);
  assert.equal(h.ids.get('tide-instrument').hidden, true);
  assert.match(h.ids.get('dike-fuel').textContent, /2 LOTS À BRANCHER/);
});

await check('auxiliary work freezes on pause, resumes exactly and saves its debit before the eight-second interval', async () => {
  const start = dikeStart();
  pilotMI06(start.game, { stopAt: s => s.dike.auxiliary.working && s.dike.auxiliary.progress > 0.4 });
  const dossier = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const paused = h.snapshot().game;
  h.frames(180); assert.deepEqual(h.snapshot().game, paused);
  assert.equal(h.snapshot().campaign.resources.fuel, 2);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  fresh.frames(180);
  assert.equal(fresh.snapshot().game.campaign.fuelSpent, 2);
  assert.equal(fresh.snapshot().campaign.resources.fuel, 0);
  const saved = parseCampaign(fresh.values.get(CAMPAIGN_SAVE_KEY));
  assert.equal(saved.world.nacre.fuelSpent, 2);
  assert.equal(saved.checkpoint.campaign.fuelSpent, 2);
  assert.ok(saved.checkpoint.elapsed - paused.elapsed < 8);
  assert.match(fresh.ids.get('dike-fuel').textContent, /ACTIVE · 2 LOTS UTILISÉS/);
  await fresh.click('pause-button'); await fresh.click('to-menu'); await fresh.data('view', 'hangar');
  assert.equal(fresh.ids.get('workshop-fuel').textContent, '0 LOT DE CARBURANT EN RÉSERVE');
  assert.match(fresh.ids.get('workshop-fuel-used').textContent, /2 LOTS DÉJÀ UTILISÉS/);
});

await check('partial panel locking pauses exactly and needs renewed keyboard anchoring on resume', async () => {
  const start = dikeStart();
  pilotMI06(start.game, { stopAt: s => s.dike.panel.latchProgress > 0.35 && !s.dike.panel.locked });
  assert.ok(start.game.dike.panel.latchProgress > 0.35);
  const dossier = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const paused = h.snapshot().game; h.frames(180); assert.deepEqual(h.snapshot().game, paused);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  await fresh.key('Space'); fresh.frames(300); await fresh.key('Space', false);
  assert.equal(fresh.snapshot().game.dike.panel.locked, true);
  assert.match(fresh.ids.get('dike-support').textContent, /PANNEAU VERROUILLÉ/);
});

await check('a refused immediate auxiliary save keeps the session debit and a visible storage warning', async () => {
  const start = dikeStart();
  pilotMI06(start.game, { stopAt: s => s.dike.auxiliary.working && s.dike.auxiliary.progress > 0.4 });
  const dossier = checkpointCampaign(start.campaign, start.game), bytes = serializeCampaign(dossier);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, bytes]]), { denyWrites: true });
  await h.click('campaign-resume'); h.frames(180);
  assert.equal(h.snapshot().campaign.resources.fuel, 0);
  assert.equal(h.snapshot().campaign.world.nacre.fuelSpent, 2);
  assert.equal(h.values.get(CAMPAIGN_SAVE_KEY), bytes);
  assert.match(h.ids.get('toast').textContent, /refusée|indisponible|insuffisant/);
  assert.equal(h.ids.get('toast').hidden, false);
});

await check('an auxiliary destroyed before connection is shown as lost while its two lots remain in reserve', async () => {
  const start = dikeStart();
  pilotMI06(start.game, { useAuxiliary: false, stopAt: s => s.player.x >= s.dike.auxiliary.x + 260 });
  const auxiliary = start.game.dike.auxiliary;
  for (let frame = 0; frame < 3600 && start.game.status === 'playing' && !auxiliary.destroyed; frame++) {
    const vent = start.game.player.heat > 75 || start.game.player.overheated;
    const flying = start.game.projectiles.some(p => p.team === 'player');
    updateGame(start.game, 1 / 60, { brace: true, vent, fire: !vent && !flying, aimX: auxiliary.x, aimY: auxiliary.y });
  }
  assert.equal(auxiliary.destroyed, true);
  assert.equal(auxiliary.connected, false);
  assert.equal(start.game.campaign.fuelSpent, 0);
  const dossier = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.snapshot().campaign.resources.fuel, 2);
  assert.equal(h.snapshot().campaign.world.nacre.fuelSpent, 0);
  assert.equal(h.ids.get('dike-fuel').textContent, 'AUXILIAIRE PERDUE · 2 LOTS CONSERVÉS');
  assert.doesNotMatch(h.ids.get('dike-fuel').textContent, /DISPONIBLE/);
});

for (const choice of ['obey', 'defy']) await check(`MI06 ${choice} requires the actual valve operation, then persists housing, people, fuel and a pure replay`, async () => {
  const start = dikeStart();
  pilotMI06(start.game, { stopAt: s => s.decision.active });
  const dossier = checkpointCampaign(start.campaign, start.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.ids.get('decision-title').textContent, 'La ligne sur les maisons');
  await h.data('choice', choice);
  assert.equal(h.snapshot().game.campaign.pumpsOnline, false);
  h.frames(60); assert.equal(h.snapshot().game.dike.valve.progress, 0);
  await h.key('KeyE'); h.frames(2); await h.key('KeyE', false); h.frames(1200);
  assert.equal(h.snapshot().game.campaign.pumpsOnline, true);
  assert.equal(h.snapshot().game.campaign.homesUninhabitable, choice === 'obey' ? 2 : 0);
  await h.key('KeyD');
  for (let frame = 0; frame < 1800 && h.snapshot().game.status === 'playing'; frame++) h.frames(1);
  await h.key('KeyD', false);
  assert.equal(h.snapshot().game.status, 'won');
  const completed = h.snapshot().campaign;
  assert.equal(completed.completed.MI06.residentsSafe, 10);
  assert.equal(completed.completed.MI06.fuelSpent, 2);
  assert.equal(completed.world.nacre.fuelSpent, 2);
  assert.equal(completed.resources.fuel, 0);
  assert.match(h.ids.get('result-stats').innerHTML, /HABITANTS À L’ABRI/);
  assert.match(h.ids.get('result-stats').innerHTML, /manœuvre de vanne est achevée/);
  await h.click('next-operation');
  assert.match(h.ids.get('workshop-dike').textContent, /10 habitants à l’abri/);
  await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /CAMPAGNE \/ MI06/);
  await h.data('view', 'campaign');
  assert.equal(h.ids.get('campaign-progress').textContent, `6 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.data('chapter', 'MI06'); await h.click('campaign-deploy'); await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().campaignReplay, true);
  assert.equal(h.snapshot().game.campaign.context.fuelAvailable, 2);
  assert.deepEqual(h.snapshot().campaign, completed);
});

await check('the UI immediately persists a terminal MI06 loss and restarts without refunding its consumed auxiliary', async () => {
  const start = dikeStart();
  pilotMI06(start.game, { stopAt: s => s.campaign.fuelSpent === 2 });
  const p = start.game.player, x = p.x, y = p.y - p.height / 2 - 80;
  // A collision calibration fixture; this is not a claimed natural combat loss.
  start.game.projectiles.push({ id: `ui-terminal-${start.game.entityId++}`, team: 'enemy', type: 'bullet',
    x, y, prevX: x, prevY: y, vx: 0, vy: 6000, damage: 5000, radius: 2, life: 1, trail: [] });
  const live = checkpointCampaign(start.campaign, start.game);
  const first = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(live)]]));
  await first.click('campaign-resume'); first.frames(60);
  assert.equal(first.snapshot().game.status, 'lost');
  const failed = parseCampaign(first.values.get(CAMPAIGN_SAVE_KEY));
  assert.equal(failed.checkpoint.status, 'lost');
  assert.equal(failed.resources.fuel, 0);
  assert.equal(failed.world.nacre.fuelSpent, 2);
  assert.ok(failed.checkpoint.elapsed - live.checkpoint.elapsed < 8);
  const h = harness(first.values);
  assert.equal(h.ids.get('campaign-resume').textContent, 'Voir le bilan de MI06');
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.ids.get('result-dialog').open, true);
  assert.equal(h.ids.get('result-title').textContent, 'Liaison perdue.');
  assert.equal(h.snapshot().game.status, 'lost');
  await h.click('replay'); h.frames(2);
  assert.equal(h.snapshot().game.status, 'playing');
  assert.equal(h.snapshot().campaignReplay, false);
  assert.equal(h.snapshot().game.campaign.context.fuelAvailable, 0);
  assert.equal(h.snapshot().campaign.world.nacre.fuelSpent, 2);
  assert.match(h.ids.get('dike-fuel').textContent, /SANS CARBURANT/);
});

const v6Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v6-mi06.json'), 'utf8'));
const ambulanceStart = (variant = 'completed') => beginCampaignMission(parseCampaign(JSON.stringify(v6Dossier[variant])), { missionId: 'MI07', walkerId: 'WK09', seed: 1847 });
async function importAmbulanceDossier(h, dossier) {
  const raw = JSON.stringify(dossier);
  h.ids.get('campaign-file').files = [{ size: raw.length, text: async () => raw }];
  await h.ids.get('campaign-file').dispatch('change');
  assert.equal(h.ids.get('campaign-import-dialog').open, true);
  await h.click('campaign-confirm-import');
  assert.equal(h.ids.get('campaign-import-dialog').open, false);
}

await check('MI07 migration imports an authentic paid v6 valve without rewriting its scene or earlier reports', async () => {
  const h = harness(); await importAmbulanceDossier(h, v6Dossier.live);
  const migrated = h.snapshot().campaign;
  assert.equal(migrated.version, CAMPAIGN_SAVE_VERSION);
  assert.deepEqual(migrated.checkpoint, v6Dossier.live.checkpoint);
  assert.deepEqual(migrated.preDecisionCheckpoint, v6Dossier.live.preDecisionCheckpoint);
  assert.deepEqual(migrated.completed, v6Dossier.live.completed);
  assert.deepEqual(migrated.resources, v6Dossier.live.resources);
  assert.equal(migrated.world.nacre.fuelSpent, 2);
  assert.equal(migrated.world.nacre.ambulance.patientsTotal, 0);
  await h.click('campaign-resume');
  assert.deepEqual(h.snapshot().game, v6Dossier.live.checkpoint);
  await h.click('pause-button'); h.frames(180);
  assert.deepEqual(h.snapshot().game, v6Dossier.live.checkpoint);
  const saved = parseCampaign(h.values.get(CAMPAIGN_SAVE_KEY));
  assert.deepEqual(saved.checkpoint, v6Dossier.live.checkpoint);
  assert.equal(saved.world.nacre.fuelSpent, 2);
  assert.equal(h.ids.get('ambulance-instrument').hidden, true);
  assert.equal(h.ids.get('dike-instrument').hidden, false);
});

for (const [variant, route, routeText] of [['completed', 'main', 'PRINCIPALE'], ['manualCompleted', 'secondary', 'SECONDAIRE']]) await check(`MI07 ${route} briefing uses authentic dike support and introduces four new patients without altering fuel`, async () => {
  const h = harness(); await importAmbulanceDossier(h, v6Dossier[variant]);
  const prior = h.snapshot().campaign;
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Une ambulance sans escorte');
  assert.equal(h.ids.get('campaign-progress').textContent, `6 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.click('campaign-deploy');
  const briefing = h.ids.get('briefing-description').textContent;
  assert.match(briefing, /quatre patients et deux membres/);
  assert.match(briefing, route === 'main' ? /rampe principale/ : /rampe secondaire/);
  assert.match(briefing, /65 %|trajet sera plus long/);
  await h.click('launch'); h.frames(2);
  const state = h.snapshot();
  assert.equal(state.game.missionId, 'MI07');
  assert.equal(state.game.campaign.route, route);
  assert.equal(state.game.campaign.patientsTotal, 4);
  assert.equal(state.game.campaign.staffTotal, 2);
  assert.equal(state.game.campaign.patientsArrived, 0);
  assert.equal(state.game.campaign.consentObtained, false);
  assert.equal(state.game.campaign.beaconRecovered, false);
  assert.deepEqual(state.campaign.resources, prior.resources);
  assert.equal(state.campaign.world.nacre.fuelSpent, prior.world.nacre.fuelSpent);
  assert.deepEqual(state.campaign.completed, prior.completed);
  assert.equal(h.ids.get('ambulance-instrument').hidden, false);
  assert.equal(h.ids.get('dike-instrument').hidden, true);
  assert.equal(h.ids.get('tide-instrument').hidden, true);
  assert.match(h.ids.get('ambulance-route').textContent, new RegExp(routeText));
  assert.match(h.ids.get('ambulance-people').textContent, /0 \/ 4 PATIENTS ARRIVÉS/);
});

for (const job of [
  { label: 'cargo examination', object: 'cargo', active: 'scanning', progress: 'scanProgress', done: 'inspected', fact: 'medicalCargoVerified' },
  { label: 'beacon dismantling', object: 'beacon', active: 'working', progress: 'progress', done: 'recovered', fact: 'beaconRecovered' },
  { label: 'ramp preparation', object: 'ramp', active: 'working', progress: 'progress', done: 'prepared', fact: 'rampPrepared' },
]) await check(`MI07 partial ${job.label} freezes on pause and resumes its exact physical progress after reload`, async () => {
  const start = ambulanceStart();
  pilotMI07(start.game, { stopAt: state => state.ambulance[job.object][job.active] && state.ambulance[job.object][job.progress] > 0.35 });
  const part = start.game.ambulance[job.object];
  assert.equal(start.game.status, 'playing');
  assert.ok(part[job.progress] > 0.35 && part[job.progress] < 1, `${job.label} reached through public controls`);
  assert.equal(part[job.done], false);
  const dossier = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); await h.click('pause-button');
  const paused = h.snapshot().game;
  h.frames(180); assert.deepEqual(h.snapshot().game, paused);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, paused);
  await fresh.key('Space');
  for (let frame = 0; frame < 600 && !fresh.snapshot().game.ambulance[job.object][job.done]; frame += 6) fresh.frames(6);
  await fresh.key('Space', false);
  assert.equal(fresh.snapshot().game.ambulance[job.object][job.done], true);
  assert.equal(fresh.snapshot().game.campaign[job.fact], true);
  assert.equal(fresh.snapshot().game.campaign.provenanceVerified, false);
  assert.deepEqual(fresh.snapshot().campaign.resources, dossier.resources);
  assert.equal(fresh.snapshot().campaign.world.nacre.fuelSpent, dossier.world.nacre.fuelSpent);
  await fresh.click('pause-button');
  const saved = parseCampaign(fresh.values.get(CAMPAIGN_SAVE_KEY));
  assert.equal(saved.checkpoint.ambulance[job.object][job.done], true);
});

// Continue from a public-control checkpoint through real keyboard and touch-button
// events. This helper reads snapshots to choose inputs; it never edits the app state.
async function finishAmbulanceThroughUI(h) {
  const held = new Map(), fireButton = h.document.querySelector('[data-hold="fire"]');
  const setKey = async (code, down) => {
    if (Boolean(held.get(code)) === down) return;
    await h.key(code, down); held.set(code, down);
  };
  const setFire = async down => {
    if (Boolean(held.get('fire')) === down) return;
    await fireButton.dispatch(down ? 'pointerdown' : 'pointerup', { pointerId: 7, pointerType: 'touch' });
    held.set('fire', down);
  };
  for (let frame = 0; frame < 30000; frame += 6) {
    const s = h.snapshot().game;
    if (s.status !== 'playing') break;
    const a = s.ambulance, c = s.campaign, p = s.player;
    const reception = a.receptions.find(r => r.kind === c.destination);
    const job = !a.mara.contacted ? { x: a.mara.x }
      : a.technical.available && !a.technical.contacted ? { x: a.technical.x }
      : !a.ramp.prepared ? { x: a.ramp.x }
      : !reception.ready || !a.handover.ordered ? { x: reception.x }
      : !a.handover.completed && (a.vehicle.arrived || a.vehicle.destroyed) ? { x: reception.x }
      : null;
    const destination = c.transferResolved ? s.extraction.x : job ? job.x - 115 : reception.x - 115;
    let move = Math.abs(destination - p.x) > 28 ? Math.sign(destination - p.x) : 0;
    const enemy = s.enemies.filter(e => !e.dead && e.active && Math.abs(e.x - p.x) < 1000)
      .sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0];
    if (enemy && Math.abs(enemy.x - p.x) < 650) move = 0;
    const vent = p.heat > 75 || p.overheated;
    await setKey('KeyD', move > 0); await setKey('KeyA', move < 0);
    await setKey('Space', move === 0); await setKey('KeyV', vent);
    await setFire(Boolean(enemy) && !vent);
    const interact = job && Math.abs(p.x - job.x) < 168;
    if (interact) await h.key('KeyE');
    h.frames(2);
    if (interact) await h.key('KeyE', false);
    h.frames(4);
  }
  for (const code of ['KeyD', 'KeyA', 'Space', 'KeyV']) await setKey(code, false);
  await setFire(false);
  assert.equal(h.snapshot().game.status, 'won', 'keyboard/touch continuation reached extraction');
}

for (const choice of ['obey', 'defy']) await check(`MI07 ${choice} selects a destination without arrivals, then transfers physically through UI and preserves the first report on replay`, async () => {
  const start = ambulanceStart();
  pilotMI07(start.game, { stopAt: s => s.decision.active });
  assert.equal(start.game.decision.active, true);
  const dossier = checkpointCampaign(start.campaign, start.game, { beforeDecision: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]]));
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.ids.get('decision-title').textContent, 'Une signature sous le châssis');
  await h.data('choice', choice);
  const chosen = h.snapshot().game;
  assert.equal(chosen.campaign.destination, choice === 'defy' ? 'clinic' : 'imperial');
  assert.equal(chosen.campaign.transferOrdered, false);
  assert.equal(chosen.campaign.transferResolved, false);
  assert.equal(chosen.campaign.patientsArrived, 0);
  h.frames(60);
  assert.equal(h.snapshot().game.campaign.patientsArrived, 0);
  assert.equal(h.snapshot().game.campaign.vehicleRecovered, false);
  await finishAmbulanceThroughUI(h);
  const completed = h.snapshot().campaign, report = completed.completed.MI07;
  assert.equal(report.patientsArrived, 4); assert.equal(report.patientsLost, 0);
  assert.equal(report.staffAlive, 2); assert.equal(report.staffArrived, 2);
  assert.equal(report.vehicleRecovered, true); assert.equal(report.vehicleSeized, choice === 'obey');
  assert.equal(report.beaconRecovered, true); assert.equal(report.provenanceVerified, false);
  assert.deepEqual(completed.resources, { ...dossier.resources, parts: dossier.resources.parts + 4 });
  assert.equal(completed.world.nacre.fuelSpent, dossier.world.nacre.fuelSpent);
  assert.deepEqual(completed.world.nacre.dike, dossier.world.nacre.dike);
  for (const id of ['MI01', 'MI02', 'MI03', 'MI04', 'MI05', 'MI06']) assert.deepEqual(completed.completed[id], dossier.completed[id]);
  assert.match(h.ids.get('result-stats').innerHTML, /PATIENTS ARRIVÉS/);
  assert.match(h.ids.get('result-stats').innerHTML, choice === 'obey' ? /arrivé puis saisi/ : /conservé pour les soins/);
  await h.click('next-operation');
  assert.match(h.ids.get('workshop-ambulance').textContent, /4 patients arrivés/);
  assert.equal(h.ids.get('workshop-fuel').textContent, '0 LOT DE CARBURANT EN RÉSERVE');
  await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /CAMPAGNE \/ MI07/);
  await h.data('view', 'campaign');
  assert.equal(h.ids.get('campaign-progress').textContent, `7 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.match(h.ids.get('campaign-debrief').innerHTML, /À recouper/);
  await h.data('chapter', 'MI07'); await h.click('campaign-deploy'); await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().campaignReplay, true);
  assert.equal(h.snapshot().game.campaign.patientsArrived, 0);
  assert.deepEqual(h.snapshot().campaign, completed);
});

await check('MI07 report keeps an obtained witness agreement while identifying that witness as deceased', async () => {
  const start = ambulanceStart();
  pilotMI07(start.game, { stopAt: state => state.campaign.witnessConsent });
  assert.equal(start.game.campaign.witnessConsent, true);
  assert.equal(start.game.campaign.witnessAvailable, true);
  const witnessId = start.game.campaign.witnessId;
  // The public pilot deliberately fires at the staff. No health or dossier
  // fields are assigned; the ensuing report distinguishes agreement from life.
  pilotMI07(start.game, { killStaff: true, stopAt: state => state.campaign.staffAlive === 0 });
  assert.equal(start.game.campaign.staffAlive, 0);
  assert.equal(start.game.campaign.witnessConsent, true);
  assert.equal(start.game.campaign.witnessId, witnessId);
  assert.equal(start.game.campaign.witnessAvailable, false);
  pilotMI07(start.game);
  assert.equal(start.game.status, 'won');
  const completed = finishCampaignMission(start.campaign, start.game).campaign;
  const h = harness(); await importAmbulanceDossier(h, completed);
  assert.equal(h.snapshot().campaign.completed.MI07.witnessConsent, true);
  assert.equal(h.snapshot().campaign.completed.MI07.witnessAvailable, false);
  assert.match(h.ids.get('campaign-debrief').innerHTML, /Recueilli · témoin décédé/);
  assert.match(h.ids.get('campaign-debrief').innerHTML, /Cette personne est morte depuis cet accord/);
  await h.data('view', 'hangar');
  assert.match(h.ids.get('workshop-ambulance').textContent, /0 membres de l’équipe vivants/);
  assert.match(h.ids.get('workshop-ambulance').textContent, /accord à témoigner a été recueilli/);
});

await check('MI07 terminal loss persists immediately, reopens as a report and requires an explicit fresh sortie', async () => {
  const start = ambulanceStart(), before = normalized(start.campaign);
  const p = start.game.player, x = p.x, y = p.y - p.height / 2 - 80;
  // Controlled collision calibration, not a claimed natural combat death.
  // Production damage resolves the impact; hull, phase and outcome are not set.
  start.game.projectiles.push({ id: `ui-ambulance-terminal-${start.game.entityId++}`, team: 'enemy', type: 'bullet',
    x, y, prevX: x, prevY: y, vx: 0, vy: 6000, damage: 5000, radius: 2, life: 1, trail: [] });
  const live = checkpointCampaign(start.campaign, start.game);
  const first = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(live)]]));
  await first.click('campaign-resume'); first.frames(60);
  assert.equal(first.snapshot().game.status, 'lost');
  const failed = parseCampaign(first.values.get(CAMPAIGN_SAVE_KEY));
  assert.equal(failed.checkpoint.status, 'lost');
  assert.ok(failed.checkpoint.elapsed - live.checkpoint.elapsed < 8);
  assert.equal(failed.completed.MI07, undefined);
  assert.deepEqual(failed.resources, before.resources);
  assert.equal(failed.world.nacre.fuelSpent, before.world.nacre.fuelSpent);
  assert.deepEqual(failed.world.nacre.dike, before.world.nacre.dike);
  const h = harness(first.values);
  assert.equal(h.ids.get('campaign-resume').textContent, 'Voir le bilan de MI07');
  await h.click('campaign-resume'); h.frames(2);
  assert.equal(h.snapshot().game.status, 'lost');
  assert.equal(h.ids.get('result-dialog').open, true);
  assert.equal(h.ids.get('result-title').textContent, 'Liaison perdue.');
  await h.click('replay'); h.frames(2);
  assert.equal(h.snapshot().game.status, 'playing');
  assert.equal(h.snapshot().campaignReplay, false);
  assert.equal(h.snapshot().game.campaign.stopCalled, false);
  assert.equal(h.snapshot().game.campaign.patientsArrived, 0);
  assert.equal(h.snapshot().game.campaign.beaconRecovered, false);
  assert.deepEqual(h.snapshot().campaign.resources, before.resources);
  assert.equal(h.snapshot().campaign.world.nacre.fuelSpent, before.world.nacre.fuelSpent);
});

await check('MI07 a touch interaction can be paused and saved before the next animation frame', async () => {
  const start = ambulanceStart();
  pilotMI07(start.game, { stopAt: s => !s.ambulance.vehicle.called && s.player.x > s.mission.ambulance.callX - 174 });
  assert.equal(start.game.ambulance.vehicle.called, false);
  assert.ok(Math.abs(start.game.player.x - start.game.mission.ambulance.callX) < 175);
  const live = checkpointCampaign(start.campaign, start.game);
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(live)]]));
  await h.click('campaign-resume');
  const elapsed = h.snapshot().game.elapsed;
  await h.data('action', 'interact');
  await h.click('pause-button');
  assert.equal(h.snapshot().game.elapsed, elapsed);
  assert.equal(h.snapshot().game.ambulance.vehicle.called, true);
  assert.equal(h.snapshot().game.campaign.stopCalled, true);
  assert.equal(h.snapshot().campaignWarning, '');
  const saved = parseCampaign(h.values.get(CAMPAIGN_SAVE_KEY));
  assert.equal(saved.checkpoint.elapsed, elapsed);
  assert.equal(saved.checkpoint.campaign.stopCalled, true);
  assert.deepEqual(saved.checkpoint, h.snapshot().game);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, saved.checkpoint);
});

const v7Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v7-mi07.json'), 'utf8'));
const departurePoints = new Map();
function departurePoint(kind, choice = 'delay') {
  const key=`${kind}:${choice}`;
  if (!departurePoints.has(key)) {
    const {campaign,game}=beginCampaignMission(parseCampaign(JSON.stringify(v7Dossier.completed)),{missionId:'MI08',walkerId:'WK09',difficulty:'story',seed:1847});
    const condition = kind==='decision' ? s=>s.decision.active
      : kind==='gate' ? s=>s.departure.locks[1].working && s.departure.locks[1].progress>.35 && s.departure.locks[1].progress<.65
      : s=>s.campaign.reportTransmitted && s.player.x>s.extraction.x-s.extraction.radius-55;
    pilotMI08(game,{choice,stopAt:condition});
    assert.equal(game.status,'playing',`public MI08 point ${key}`);assert.ok(condition(game));
    departurePoints.set(key,serializeCampaign(checkpointCampaign(campaign,game)));
  }
  return parseCampaign(departurePoints.get(key));
}

await check('MI08 imports a genuine v7 dossier with seven unchanged reports and exposes its inherited briefing',async()=>{
  const h=harness();await importAmbulanceDossier(h,v7Dossier.completed);
  const s=h.snapshot();assert.equal(s.campaign.version,CAMPAIGN_SAVE_VERSION);assert.deepEqual(s.campaign.completed,v7Dossier.completed.completed);
  assert.equal(h.ids.get('campaign-progress').textContent,`7 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.click('campaign-deploy');assert.match(h.ids.get('briefing-title').textContent,/marée compte/);
  assert.match(h.ids.get('briefing-description').textContent,/12 passagers.*10 habitants.*4 patients/);
  await h.click('launch');assert.equal(h.snapshot().game.missionId,'MI08');
  assert.equal(h.ids.get('departure-instrument').hidden,false);assert.equal(h.ids.get('ambulance-instrument').hidden,true);
  assert.equal(h.snapshot().game.campaign.peopleDeparted,0);assert.deepEqual(h.snapshot().campaign.resources,v7Dossier.completed.resources);
});

await check('MI08 gate work pauses, imports and restores exactly without continuing absent keyboard anchoring',async()=>{
  const prepared=departurePoint('gate'),h=harness(new Map([[CAMPAIGN_SAVE_KEY,serializeCampaign(prepared)]]));
  await h.click('campaign-resume');const before=h.snapshot().game;await h.click('pause-button');h.frames(30);
  assert.deepEqual(h.snapshot().game,before);assert.equal(h.snapshot().campaignWarning,'');
  const fresh=harness(h.values);await fresh.click('campaign-resume');assert.deepEqual(fresh.snapshot().game,before);
  fresh.frames(30);assert.equal(fresh.snapshot().game.departure.locks[1].opening,before.departure.locks[1].opening);
  await fresh.key('Space');fresh.frames(10);await fresh.key('KeyE');fresh.frames(90);await fresh.key('KeyE',false);await fresh.key('Space',false);
  assert.ok(fresh.snapshot().game.departure.locks[1].opening>before.departure.locks[1].opening);
  await fresh.click('pause-button');assert.equal(fresh.snapshot().campaignWarning,'');
});

for(const choice of ['obey','delay','defy'])await check(`MI08 ${choice} UI selects a plan without arrivals, records the physical result and preserves it during replay`,async()=>{
  const source=departurePoint('decision'),h=harness(new Map([[CAMPAIGN_SAVE_KEY,serializeCampaign(source)]]));
  await h.click('campaign-resume');h.frames(1);assert.equal(h.ids.get('decision-dialog').open,true);
  const before=h.snapshot().game.campaign;await h.data('choice',choice);
  const chosen=h.snapshot();assert.equal(chosen.game.decision.choice,choice);assert.equal(chosen.game.campaign.peopleDeparted,before.peopleDeparted);assert.equal(chosen.game.campaign.peopleArrived,before.peopleArrived);
  assert.equal(chosen.campaignWarning,'');assert.equal(h.ids.get('decision-dialog').open,false);
  await h.click('pause-button');await h.click('to-menu');
  const end=departurePoint('extraction',choice);await importAmbulanceDossier(h,end);await h.click('campaign-resume');
  await h.key('KeyD');h.frames(160);await h.key('KeyD',false);
  const finished=h.snapshot();assert.equal(finished.game.status,'won');assert.equal(h.ids.get('result-dialog').open,true);assert.equal(finished.campaignWarning,'');
  assert.equal(finished.campaign.completed.MI08.choice,choice);assert.equal(finished.campaign.resources.parts,38);
  assert.equal(finished.campaign.completed.MI08.peopleArrived,choice==='obey'?0:34);
  assert.equal(finished.campaign.completed.MI08.peopleLocal,choice==='obey'?36:2);
  const first=JSON.stringify(finished.campaign);await h.click('result-menu');await h.data('view','archives');await h.data('archive','records');
  assert.match(h.ids.get('archive-content').innerHTML,/Registre des personnes d’Aval/);assert.match(h.ids.get('archive-content').innerHTML,/Dossier sanitaire des Salines/);
  await h.data('view','campaign');await h.data('chapter','MI08');await h.click('campaign-deploy');await h.click('launch');
  assert.equal(h.snapshot().campaignReplay,true);assert.equal(JSON.stringify(h.snapshot().campaign),first);
});

const v8Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v8-mi08.json'), 'utf8'));
const livingRoutePoints = new Map();
function livingRoutePoint(stage, choice = 'defy') {
  const key = `${stage}-${choice}`;
  if (!livingRoutePoints.has(key)) {
    const started = beginCampaignMission(parseCampaign(JSON.stringify(v8Dossier.completed)), { missionId: 'MI09', walkerId: 'WK09', difficulty: 'story', seed: 1847 });
    assert.equal(started.ok, true);
    const stopAt = stage === 'decision' ? s => s.decision.active
      : stage === 'barrier' ? s => s.livingRoute.barrier.working && s.livingRoute.barrier.progress > .3 && s.livingRoute.barrier.progress < .8
        : s => s.campaign.reportTransmitted && s.player.x > 5810;
    pilotMI09(started.game, { choice, stopAt }); assert.ok(stopAt(started.game)); assert.equal(started.game.status, 'playing');
    livingRoutePoints.set(key, checkpointCampaign(started.campaign, started.game, { beforeDecision: stage === 'decision' }));
  }
  return structuredClone(livingRoutePoints.get(key));
}

await check('MI09 migrates the native v8 dossier, preserves eight reports and presents the Thyr briefing and instrument', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, JSON.stringify(v8Dossier.completed)]]));
  assert.equal(h.snapshot().campaign.version, CAMPAIGN_SAVE_VERSION);
  assert.deepEqual(h.snapshot().campaign.completed, v8Dossier.completed.completed);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'La route des vivants');
  await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /Cette vallée a ses propres habitants/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI09'); assert.equal(h.ids.get('thyr-instrument').hidden, false);
  assert.match(h.ids.get('thyr-herd').textContent, /0 VERGER.*0 DÉTOURNÉES.*0 PERDUES/);
  assert.equal(h.ids.get('departure-instrument').hidden, true);
});

await check('MI09 imported partial work releases absent anchoring and remains exactly resumable', async () => {
  const point = livingRoutePoint('barrier'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  h.frames(10); assert.equal(h.snapshot().game.livingRoute.barrier.working, false);
  assert.equal(h.snapshot().game.livingRoute.barrier.progress, 0);
  await h.click('pause-button'); const stopped = h.snapshot(); h.frames(20); assert.deepEqual(h.snapshot().game, stopped.game);
  assert.equal(stopped.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, stopped.game);
});

for (const choice of ['obey', 'defy']) await check(`MI09 ${choice} UI keeps choice separate from physical travel, files the roster and preserves replay`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(livingRoutePoint('decision'))]]));
  await h.click('campaign-resume'); h.frames(1); assert.equal(h.ids.get('decision-dialog').open, true);
  const before = h.snapshot().game.livingRoute.migrators;
  await h.data('choice', choice); assert.equal(h.snapshot().game.decision.choice, choice);
  assert.deepEqual(h.snapshot().game.livingRoute.migrators, before); assert.equal(h.snapshot().campaignWarning, '');
  await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, livingRoutePoint('extraction', choice)); await h.click('campaign-resume');
  await h.key('KeyD'); for (let i = 0; i < 600 && h.snapshot().game.status === 'playing'; i++) h.frames(1); await h.key('KeyD', false);
  const finished = h.snapshot(); assert.equal(finished.game.status, 'won'); assert.equal(finished.campaignWarning, '');
  assert.equal(finished.campaign.resources.parts, 42); assert.equal(finished.campaign.completed.MI09.choice, choice);
  assert.equal(finished.campaign.completed.MI09.migratorsArrived, choice === 'defy' ? 4 : 0);
  assert.equal(finished.campaign.completed.MI09.migratorsDisplaced, choice === 'obey' ? 4 : 0);
  assert.deepEqual(Object.fromEntries(Object.entries(finished.campaign.completed).filter(([id]) => id !== 'MI09')), v8Dossier.completed.completed);
  assert.match(h.ids.get('result-stats').innerHTML, /HABITATS HABITABLES/);
  const official = JSON.stringify(finished.campaign); await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /La route des vivants/); assert.match(h.ids.get('archive-content').innerHTML, /Registre des personnes d’Aval/);
  assert.match(h.ids.get('archive-content').innerHTML, /Longue-dorse 4 · jeune/);
  await h.data('view', 'campaign'); await h.data('chapter', 'MI09'); await h.click('campaign-deploy'); await h.click('launch');
  assert.equal(h.snapshot().campaignReplay, true); assert.equal(JSON.stringify(h.snapshot().campaign), official);
});

const v9Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v9-mi09.json'), 'utf8'));
const chemicalPoints = new Map();
function chemicalPoint(stage, choice = 'defy') {
  const key = `${stage}-${choice}`;
  if (!chemicalPoints.has(key)) {
    const started = beginCampaignMission(parseCampaign(JSON.stringify(v9Dossier.completed)), { missionId: 'MI10', walkerId: 'WK09', difficulty: 'story', seed: 1907 });
    assert.equal(started.ok, true);
    const stopAt = stage === 'decision' ? s => s.decision.active
      : stage === 'sample' ? s => s.chemical.sampler.working && s.chemical.sampler.progress > .35
        : stage === 'cover' ? s => s.chemical.canals[0].working && s.chemical.canals[0].progress > .35
          : s => s.campaign.reportTransmitted && s.player.x > 5830;
    pilotMI10(started.game, { choice, stopAt }); assert.ok(stopAt(started.game)); assert.equal(started.game.status, 'playing');
    chemicalPoints.set(key, checkpointCampaign(started.campaign, started.game, { beforeDecision: stage === 'decision' }));
  }
  return structuredClone(chemicalPoints.get(key));
}

await check('MI10 migrates the authentic v9 dossier, retains nine reports and opens the chemical briefing', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, JSON.stringify(v9Dossier.completed)]]));
  assert.equal(h.snapshot().campaign.version, CAMPAIGN_SAVE_VERSION);
  assert.deepEqual(h.snapshot().campaign.completed, v9Dossier.completed.completed);
  assert.deepEqual(h.snapshot().campaign.resources, v9Dossier.completed.resources);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Le champ que personne n’a semé');
  assert.match(h.ids.get('campaign-progress').textContent, /9 \/ \d+/);
  await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /vingt secondes/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI10'); assert.equal(h.ids.get('chemical-instrument').hidden, false);
  assert.match(h.ids.get('chemical-tanks').textContent, /0 \/ 3 CUVES RELEVÉES/);
  assert.match(h.ids.get('chemical-leak').textContent, /FUITE ACTIVE/);
  assert.equal((h.ids.get('hud-objectives').innerHTML.match(/<li /g) || []).length, 3);
  assert.equal(h.ids.get('thyr-instrument').hidden, true); assert.equal(h.ids.get('departure-instrument').hidden, true);
});

await check('MI10 sampling resumes from real progress, pauses exactly and remains uncollected during pause', async () => {
  const point = chemicalPoint('sample'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  assert.equal(h.snapshot().game.campaign.sampleCollected, false);
  h.frames(6); assert.ok(h.snapshot().game.chemical.sampler.progress > point.checkpoint.chemical.sampler.progress);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(120);
  assert.deepEqual(h.snapshot().game, paused.game); assert.equal(h.snapshot().game.campaign.pt02Acquired, false);
  assert.equal(paused.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
});

await check('MI10 imported canal work requires a newly held anchor rather than completing on resume', async () => {
  const point = chemicalPoint('cover'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  h.frames(8); assert.equal(h.snapshot().game.chemical.canals[0].working, false);
  assert.equal(h.snapshot().game.chemical.canals[0].progress, 0); assert.equal(h.snapshot().game.chemical.canals[0].covered, false);
  await h.click('pause-button'); assert.equal(h.snapshot().campaignWarning, '');
});

for (const choice of ['obey', 'defy']) await check(`MI10 ${choice} choice performs no tank work; final UI keeps PT02, water facts and a single reward`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(chemicalPoint('decision'))]]));
  await h.click('campaign-resume'); h.frames(1); assert.equal(h.ids.get('decision-dialog').open, true);
  const before = h.snapshot().game.chemical.tanks;
  await h.data('choice', choice); assert.equal(h.snapshot().game.decision.choice, choice);
  assert.deepEqual(h.snapshot().game.chemical.tanks, before); assert.equal(h.snapshot().campaignWarning, '');
  await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, chemicalPoint('extraction', choice)); await h.click('campaign-resume');
  await h.key('KeyD'); for (let i = 0; i < 900 && h.snapshot().game.status === 'playing'; i++) h.frames(1); await h.key('KeyD', false);
  const finished = h.snapshot(); assert.equal(finished.game.status, 'won'); assert.equal(finished.campaignWarning, '');
  assert.equal(finished.campaign.resources.parts, v9Dossier.completed.resources.parts + 4);
  assert.equal(finished.campaign.completed.MI10.choice, choice); assert.equal(finished.campaign.completed.MI10.pt02Acquired, true);
  assert.equal(finished.campaign.completed.MI10.tanksDestroyed, choice === 'obey' ? 3 : 0);
  assert.equal(finished.campaign.completed.MI10.tanksSecured, choice === 'defy' ? 3 : 0);
  assert.equal(finished.campaign.completed.MI10.villageHabitable, true);
  assert.deepEqual(Object.fromEntries(Object.entries(finished.campaign.completed).filter(([id]) => id !== 'MI10')), v9Dossier.completed.completed);
  assert.match(h.ids.get('result-stats').innerHTML, /PT02/); assert.match(h.ids.get('result-stats').innerHTML, /CANAUX/);
  const official = JSON.stringify(finished.campaign); await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  const archiveHTML = h.ids.get('archive-content').innerHTML;
  assert.match(archiveHTML, /Dossier du champ de Thyr/); assert.match(archiveHTML, /Cuve 3/); assert.match(archiveHTML, /PT02 associe/);
  assert.match(archiveHTML, /La route des vivants/); assert.match(archiveHTML, /Registre des personnes d’Aval/);
  await h.data('view', 'hangar'); assert.match(h.ids.get('workshop-chemical').textContent, /PT02 est conservé/);
  await h.data('view', 'campaign'); await h.data('chapter', 'MI10'); await h.click('campaign-deploy'); await h.click('launch');
  assert.equal(h.snapshot().campaignReplay, true); assert.equal(JSON.stringify(h.snapshot().campaign), official);
});

await check('comfort settings: latched anchor and gun, slower pace, written sounds, all kept', async () => {
  const h = harness(), set = async (id, key, value) => { h.ids.get(id)[key] = value; await h.ids.get(id).dispatch('input'); };
  await set('latch', 'value', 'all'); await set('pace', 'value', 'slower'); await set('softFlash', 'checked', true); await set('soundText', 'checked', true);
  await h.data('view', 'operations'); await h.data('mission', 'op01'); await h.click('deploy'); await h.click('launch'); h.frames(2);
  const game = () => h.snapshot().game, at = game().elapsed; h.frames(60); assert.ok(Math.abs(game().elapsed - at - .7) < .03, `pace ${game().elapsed - at}`);
  await h.key('Space'); h.frames(4); await h.key('Space', false); h.frames(20); assert.equal(game().player.braced, true); await h.key('Space'); h.frames(4); await h.key('Space', false); h.frames(20); assert.equal(game().player.braced, false);
  await h.key('Space'); h.frames(4); await h.key('Space', false); await h.key('Escape'); await h.click('unpause'); h.frames(20); assert.equal(game().player.braced, false, 'a pause lets go');
  const gun = down => (down ? h.ids.get('game-canvas') : h.window).dispatch(down ? 'pointerdown' : 'pointerup', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 1000, clientY: 300 }), shots = () => game().stats.shots;
  await gun(true); h.frames(3); await gun(false); h.frames(90); const fired = shots(); assert.ok(fired > 2, 'one click keeps firing'); await gun(true); h.frames(3); await gun(false); h.frames(30); const held = shots(); h.frames(60); assert.equal(shots(), held);
  await h.key('KeyR'); h.frames(6); await h.key('KeyR', false); assert.match(h.ids.get('captions').innerHTML, /fermeture du magasin/); h.frames(480); assert.doesNotMatch(h.ids.get('captions').innerHTML, /fermeture du magasin/);
  const kept = harness(h.values).snapshot().settings; assert.deepEqual([kept.latch, kept.pace, kept.softFlash, kept.soundText], ['all', 'slower', true, true]);
});

await check('Enter assigned to fullscreen leaves button activation available and operates from the Canvas',async()=>{
  const h=harness();let calls=0;h.document.documentElement.requestFullscreen=async()=>{calls++;};
  await h.data('view','settings');await h.data('binding','fullscreen');await h.key('Enter');
  assert.deepEqual(h.snapshot().settings.bindings.fullscreen,['Enter']);
  h.ids.get('bindings-reset').focus();await h.key('Enter');assert.equal(calls,0);
  await h.data('view','campaign');await h.click('campaign-deploy');await h.click('launch');await h.key('Enter');assert.equal(calls,1);
});

await check('key rebinding reports conflicts, persists valid keys and keeps Escape cancellation', async () => {
  const h=harness(); await h.data('view','settings');
  await h.data('binding','interact'); await h.key('KeyD');
  assert.match(h.ids.get('binding-status').textContent,/déjà utilisée/);
  assert.deepEqual(h.snapshot().settings.bindings.interact,['KeyE']);
  await h.key('KeyG'); assert.deepEqual(h.snapshot().settings.bindings.interact,['KeyG']);
  assert.match(h.ids.get('briefing-controls').innerHTML,/G/);
  const fresh=harness(h.values); assert.deepEqual(fresh.snapshot().settings.bindings.interact,['KeyG']);
  await fresh.data('view','settings'); await fresh.data('binding','repair'); await fresh.key('Escape');
  assert.deepEqual(fresh.snapshot().settings.bindings.repair,['KeyT']);
  assert.equal(fresh.ids.get('binding-status').textContent,'Modification annulée.');
  await fresh.click('bindings-reset'); assert.deepEqual(fresh.snapshot().settings.bindings.interact,['KeyE']);
  assert.deepEqual(fresh.snapshot().settings.bindings.pause,['Escape']);
});

await check('rebound movement drives the real simulation; old keys release and navigation cancels capture', async () => {
  const h=harness();await h.data('view','settings');await h.data('binding','right');await h.key('KeyG');
  await h.data('binding','left');await h.data('view','campaign');
  assert.equal(h.ids.get('binding-status').textContent,'Modification annulée.');
  await h.click('campaign-deploy');await h.click('launch');
  const x=h.snapshot().game.player.x;
  await h.key('KeyD');h.frames(60);await h.key('KeyD',false);
  assert.equal(h.snapshot().game.player.x,x);
  await h.key('KeyG');h.frames(120);await h.key('KeyG',false);
  assert.ok(h.snapshot().game.player.x>x+20);
  await h.click('pause-button');const paused=h.snapshot().game.elapsed;h.frames(15);
  assert.equal(h.snapshot().game.elapsed,paused);assert.equal(h.snapshot().campaignWarning,'');
});

await check('focus navigation releases movement while HUD repair and button activation stay available', async () => {
  // Deliberate worn-fleet fixture, as in the radiator flow above; no played damage is asserted.
  const worn = createCampaign(); worn.fleet.WK01.radiator = 20;
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(worn)]]));
  await h.click('campaign-deploy'); await h.click('launch');
  await h.key('KeyD'); h.frames(90);
  assert.equal(h.snapshot().game.player.move, 1);
  h.ids.get('radiator-repair').focus(); h.frames(120);
  assert.equal(h.snapshot().paused, false, 'focusing a mission button must leave its action usable');
  assert.equal(h.document.activeElement, h.ids.get('radiator-repair'));
  assert.equal(h.snapshot().game.player.move, 0, 'the old held movement cannot follow focus into a button');
  await h.key('KeyD', true, { repeat: true }); h.frames(2);
  assert.equal(h.snapshot().game.player.move, 0);
  for (const code of ['Enter', 'Space']) {
    const event = await h.key(code);
    assert.equal(event.defaultPrevented, false, `${code} remains available for native button activation`);
    await h.key(code, false);
  }
  // The DOM model does not synthesize native activation: dispatch the resulting click separately.
  await h.click('radiator-repair'); assert.equal(h.snapshot().game.player.radiator.repairing, true);
  h.frames(250); assert.equal(h.snapshot().game.player.radiator.health, 80);
  assert.equal(h.snapshot().game.player.radiator.repairKits, 1);
  h.ids.get('game-canvas').focus();
  await h.key('KeyD', true, { repeat: true }); h.frames(2);
  assert.equal(h.snapshot().game.player.move, 0, 'focus return alone cannot rearm a held key');
  await h.key('KeyD', false); await h.key('KeyD'); h.frames(2);
  assert.equal(h.snapshot().game.player.move, 1, 'a fresh physical key press restores movement');
  h.ids.get('pause-button').focus();
  assert.equal((await h.key('Enter')).defaultPrevented, false);
  await h.click('pause-button'); const elapsed = h.snapshot().game.elapsed; h.frames(30);
  assert.equal(h.snapshot().paused, true); assert.equal(h.snapshot().game.elapsed, elapsed);
});

await check('focus exits suspend held movement and fire until an explicit resume and fresh inputs', async () => {
  const exits = [
    ['window blur', async h => h.window.dispatch('blur')],
    ['canvas focus leaves the game', async h => h.document.body.focus()],
    ['hidden document', async h => { h.document.hidden = true; await h.document.dispatch('visibilitychange'); }],
    ['document focus fallback', async h => h.setFocus(false)],
    ['page enters the back-forward cache', async h => h.window.dispatch('pagehide', { persisted: true })],
  ];
  for (const [label, leave] of exits) {
    const h = harness(); await h.click('campaign-deploy'); await h.click('launch');
    await h.key('KeyD');
    await h.ids.get('game-canvas').dispatch('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 1000, clientY: 300 });
    h.frames(45); const stopped = h.snapshot().game;
    await leave(h); h.frames(1);
    assert.equal(h.snapshot().paused, true, label);
    assert.equal(h.ids.get('pause-dialog').open, true, label);
    assert.deepEqual(h.snapshot().game, stopped, `${label}: suspension precedes the next simulation step`);
    h.document.hidden = false; h.setFocus(true); h.ids.get('game-canvas').focus();
    await h.key('KeyD', true, { repeat: true }); h.frames(20);
    assert.deepEqual(h.snapshot().game, stopped, `${label}: returning focus is not a resume`);
    await h.click('unpause'); await h.key('KeyD', true, { repeat: true }); h.frames(120);
    assert.equal(h.snapshot().game.player.move, 0, `${label}: the stale repeat is inert`);
    assert.equal(h.snapshot().game.stats.shots, stopped.stats.shots, `${label}: no stale pointer fire`);
    await h.key('KeyD', false); await h.key('KeyD'); h.frames(2);
    assert.equal(h.snapshot().game.player.move, 1, `${label}: fresh movement remains available`);
  }
});

await check('Tab and browser modifier shortcuts release commands without consuming native navigation', async () => {
  const h = harness(); await h.click('campaign-deploy'); await h.click('launch');
  for (const [code, detail] of [['Tab', {}], ['KeyL', { ctrlKey: true }], ['KeyL', { metaKey: true }], ['Tab', { altKey: true }]]) {
    await h.key('KeyD'); h.frames(2); assert.equal(h.snapshot().game.player.move, 1);
    assert.equal((await h.key(code, true, detail)).defaultPrevented, false);
    await h.key('KeyD', true, { repeat: true }); h.frames(2);
    assert.equal(h.snapshot().game.player.move, 0, `${code}: old held movement is released`);
    await h.key('KeyD', false);
  }
});

await check('a remapped pause reacts once per press and cannot resume a background document', async () => {
  const h = harness(); await h.data('view', 'settings'); await h.data('binding', 'pause'); await h.key('KeyP');
  await h.data('view', 'campaign'); await h.click('campaign-deploy'); await h.click('launch');
  await h.key('KeyP'); assert.equal(h.snapshot().paused, true);
  await h.key('KeyP', true, { repeat: true }); assert.equal(h.snapshot().paused, true);
  await h.key('KeyP', false); await h.key('KeyP'); assert.equal(h.snapshot().paused, false);
  await h.key('KeyP', true, { repeat: true }); assert.equal(h.snapshot().paused, false, 'holding the resume key must not pause again');
  h.setFocus(false); h.frames(1); assert.equal(h.snapshot().paused, true);
  await h.click('unpause'); assert.equal(h.snapshot().paused, true, 'background activation is not a valid resume');
  h.setFocus(true); h.frames(2); assert.equal(h.snapshot().paused, true);
  await h.click('unpause'); assert.equal(h.snapshot().paused, false);
});

await check('lost pointer capture stops fire while a separate held movement key stays active', async () => {
  const h = harness(); await h.click('campaign-deploy'); await h.click('launch');
  await h.key('KeyD');
  const canvas = h.ids.get('game-canvas');
  await canvas.dispatch('pointerdown', { pointerId: 7, pointerType: 'mouse', button: 0, clientX: 1100, clientY: 200 });
  h.frames(60); const shots = h.snapshot().game.stats.shots;
  assert.ok(shots > 0, 'the captured pointer actually fired');
  await canvas.dispatch('lostpointercapture', { pointerId: 7 }); h.frames(60);
  assert.equal(h.snapshot().game.stats.shots, shots);
  assert.equal(h.snapshot().game.player.move, 1, 'pointer release must not cancel an independent keyboard hold');
  assert.equal(h.snapshot().paused, false);
});

await check('synthetic standard-gamepad input drives the actual application and releases after pause or disconnect', async () => {
  const h=harness();await h.click('campaign-deploy');await h.click('launch');
  const pad={index:0,id:'test-standard',mapping:'standard',connected:true,axes:[1,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  h.setGamepads([pad]);const x=h.snapshot().game.player.x;h.frames(60);
  assert.equal(h.snapshot().game.player.x,x);assert.match(h.ids.get('gamepad-status').textContent,/Relâchez/);
  pad.axes[0]=0;h.frames(2);pad.axes[0]=1;h.frames(100);pad.axes[0]=0;
  assert.ok(h.snapshot().game.player.x>x+20);
  pad.buttons[9]={pressed:true,value:1};h.frames(1);assert.equal(h.snapshot().paused,true);
  const paused=h.snapshot().game.elapsed;h.frames(20);assert.equal(h.snapshot().game.elapsed,paused);
  pad.buttons[9]={pressed:false,value:0};h.frames(2);pad.buttons[9]={pressed:true,value:1};h.frames(1);
  assert.equal(h.snapshot().paused,false);
  pad.buttons[9]={pressed:false,value:0};h.frames(2);pad.axes[0]=1;h.frames(20);
  h.setGamepads([]);h.frames(90);assert.equal(h.snapshot().game.player.move,0);
  assert.match(h.ids.get('gamepad-status').textContent,/Aucune/);
  assert.equal(h.snapshot().campaignWarning,'');
  pad.axes[0]=0;h.setGamepads([pad]);h.frames(2);h.setFocus(false);h.frames(1);
  assert.equal(h.snapshot().paused,true);pad.buttons[9]={pressed:true,value:1};h.frames(10);
  assert.equal(h.snapshot().paused,true,'background Start cannot resume a mission');
  h.setFocus(true);h.frames(2);assert.equal(h.snapshot().paused,true,'held Start must return to neutral');
  pad.buttons[9]={pressed:false,value:0};h.frames(2);pad.buttons[9]={pressed:true,value:1};h.frames(1);
  assert.equal(h.snapshot().paused,false);
});

await check('QA05 menu selections preserve ammunition and partial reload until its real completion',async()=>{
  const started=beginCampaignMission(createCampaign(),{missionId:'MI01',walkerId:'WK01',seed:519});
  const s=started.game, total=s.player.ammo+s.player.reserveAmmo;
  for(let frame=0;frame<600&&s.stats.shots<3;frame++)updateGame(s,1/60,{brace:true,fire:true,aimX:s.player.x,aimY:-200});
  assert.equal(s.stats.shots,3);assert.equal(commandGame(s,'reload'),true);
  for(let frame=0;frame<24;frame++)updateGame(s,1/60,{brace:true});
  const h=harness(new Map([[CAMPAIGN_SAVE_KEY,serializeCampaign(checkpointCampaign(started.campaign,s))]]));
  await h.click('campaign-resume');await h.click('pause-button');const stopped=h.snapshot().game;
  assert.ok(stopped.player.reloadTime>0);
  await h.click('to-menu');await h.data('view','hangar');await h.data('walker','WK10');await h.click('confirm-rig');
  await h.data('view','operations');await h.data('mission','op03');h.frames(120);
  const fresh=harness(h.values);await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game,stopped);
  fresh.frames(180);const p=fresh.snapshot().game.player;
  assert.equal(p.reloadTime,0);assert.equal(p.ammo,p.maxAmmo);assert.equal(p.ammo+p.reserveAmmo,total-3);
});

// Drive a complete operation through the application's real key and touch-button
// handlers. Reading a test snapshot selects inputs; no game field is assigned.
async function completeOperationThroughUI(h,choice){
  const held=new Map(), buttons=Object.fromEntries(['fire','secondary'].map(k=>[k,h.document.querySelector(`[data-hold="${k}"]`)]));
  async function key(code,on){if(Boolean(held.get(code))!==on){await h.key(code,on);held.set(code,on);}}
  async function touch(code,on){if(Boolean(held.get(code))!==on){await buttons[code].dispatch(on?'pointerdown':'pointerup',{pointerId:31,pointerType:'touch'});held.set(code,on);}}
  for(let frame=0;frame<36000;frame+=6){
    const s=h.snapshot().game,p=s.player;if(s.status!=='playing')break;
    if(s.decision.active){assert.equal(h.ids.get('decision-dialog').open,true);await h.data('choice',choice);held.clear();continue;}
    const target=s.enemies.filter(e=>!e.dead&&e.active&&!(e.type==='boss'&&(!s.bossReleased||s.decision.choice==='obey'))&&Math.abs(e.x-p.x)<1000).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    const destination=!s.evidence.collected?s.evidence.x:!s.decision.resolved?s.mission.decisionX:s.extraction.x;
    let move=Math.abs(destination-p.x)>35?Math.sign(destination-p.x):0;
    if(target&&Math.abs(target.x-p.x)<680)move=0;
    const interact=!s.evidence.collected&&Math.abs(p.x-s.evidence.x)<190||s.evidence.collected&&!s.decision.resolved&&Math.abs(p.x-s.mission.decisionX)<280;
    if(interact)move=0;
    const vent=p.heat>72||p.overheated;
    await key('KeyD',move>0);await key('KeyQ',move<0);await key('Space',move===0);await key('KeyV',vent);await key('KeyE',interact&&frame%12===0);
    await touch('fire',Boolean(target)&&!vent);await touch('secondary',Boolean(target)&&target.hp>160&&!vent);
    h.frames(6);
  }
  for(const code of ['KeyD','KeyQ','Space','KeyV','KeyE'])await h.key(code,false);
  for(const code of ['fire','secondary'])await buttons[code].dispatch('pointerup',{pointerId:31,pointerType:'touch'});
  const end=h.snapshot();
  assert.equal(end.game.status,'won',JSON.stringify({paused:end.paused,elapsed:end.game.elapsed,x:end.game.player.x,hull:end.game.player.hull,heat:end.game.player.heat,ammo:end.game.player.ammo,reserve:end.game.player.reserveAmmo,decision:end.game.decision,evidence:end.game.evidence,enemies:end.game.enemies.filter(e=>!e.dead).map(e=>({type:e.type,x:e.x,hp:e.hp,active:e.active}))}));
}

for(const choice of ['obey','defy'])await check(`QA14/QA16 OP03 ${choice} traverses UI decision, report, persisted archive and a fresh operation`,async()=>{
  const h=harness();await h.data('view','hangar');await h.data('walker','WK09');await h.click('confirm-rig');
  h.ids.get('difficulty').value='story';await h.ids.get('difficulty').dispatch('change');
  await h.data('view','operations');await h.data('mission','op03');await h.click('deploy');await h.click('launch');
  await completeOperationThroughUI(h,choice);
  const result=h.snapshot().game;assert.equal(result.decision.choice,choice);assert.equal(result.enemies.find(e=>e.type==='boss').dead,choice==='defy');
  assert.equal(h.ids.get('result-dialog').open,true);
  const stored=h.values.get('imperium.records.v1'),record=JSON.parse(stored).op03;
  assert.equal(record.choice,choice);assert.equal(record.kills,result.stats.kills);assert.equal(record.completed,true);
  await h.data('choice',choice==='obey'?'defy':'obey');assert.equal(h.values.get('imperium.records.v1'),stored,'a late choice cannot rewrite the report');
  const fresh=harness(h.values);await fresh.data('view','archives');await fresh.data('archive','records');
  assert.match(fresh.ids.get('archive-content').innerHTML,choice==='defy'?/Ordre contesté/:/Ordre exécuté/);
  await fresh.data('view','operations');await fresh.data('mission','op01');await fresh.click('deploy');await fresh.click('launch');
  const next=fresh.snapshot().game;assert.equal(next.missionId,'op01');assert.equal(next.elapsed,0);assert.equal(next.projectiles.length,0);assert.equal(next.enemies.some(e=>e.dead),false);
  assert.equal(fresh.values.get('imperium.records.v1'),stored);
});

// MI11 uses a v10 fixture produced by the immutable 0.11 simulation, not a
// native browser export. Public commands prepare each named checkpoint; the
// delivered application's handlers then drive the asserted UI transitions.
// Switching from a decision checkpoint to an extraction checkpoint is explicit:
// these paths do not claim an uninterrupted full playthrough through the UI.
const v10Dossier = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v10-mi10.json'), 'utf8'));
const voicePoints = new Map();
function voicePoint(stage, choice = 'defy', variant = {}) {
  const key = JSON.stringify([stage, choice, variant]);
  if (!voicePoints.has(key)) {
    const started = beginCampaignMission(parseCampaign(JSON.stringify(v10Dossier.completed)), { missionId: 'MI11', walkerId: 'WK09', difficulty: 'story', seed: 2017 });
    assert.equal(started.ok, true);
    const stops = {
      listening: s => s.voice.listening[0].working && s.voice.listening[0].progress > .35,
      meeting: s => s.voice.leth.work === 'meet' && s.voice.leth.working && s.voice.leth.progress > .35,
      exchange: s => s.voice.leth.work === 'testimony' && s.voice.leth.working && s.voice.leth.progress > .05,
      decision: s => s.decision.active,
      extraction: s => s.campaign.reportTransmitted && s.player.x > 5930,
    };
    const stopAt = stops[stage]; assert.equal(typeof stopAt, 'function');
    pilotMI11(started.game, { choice, ...variant, stopAt });
    assert.ok(stopAt(started.game), `MI11 public pilot reached ${key}`);
    assert.equal(started.game.status, 'playing');
    const checkpoint = checkpointCampaign(started.campaign, started.game, { beforeDecision: stage === 'decision' });
    assert.deepEqual(checkpoint.checkpoint, started.game);
    voicePoints.set(key, checkpoint);
  }
  return structuredClone(voicePoints.get(key));
}

function voiceUIUntil(h, predicate, maxFrames, label) {
  for (let frame = 0; frame < maxFrames; frame += 6) {
    if (predicate(h.snapshot().game)) return;
    h.frames(Math.min(6, maxFrames - frame));
  }
  assert.ok(predicate(h.snapshot().game), label);
}

async function moveVoiceThroughUI(h, x) {
  const code = h.snapshot().game.player.x > x ? 'KeyQ' : 'KeyD';
  await h.key('Space', false); await h.key(code);
  voiceUIUntil(h, s => Math.abs(s.player.x - x) < 15, 1800, `MI11 keyboard movement reached ${x}`);
  await h.key(code, false); await h.key('Space'); h.frames(30);
  voiceUIUntil(h, s => s.player.braced && !s.player.move && Math.abs(s.player.speed) < 3 && s.player.feet.every(foot => foot.contact), 240, 'MI11 keyboard anchoring settles every real foot');
}

async function interactVoiceThroughUI(h) {
  await h.key('KeyE'); h.frames(1); await h.key('KeyE', false);
}

async function extractVoiceThroughUI(h, { lateChoice = false } = {}) {
  const before = h.snapshot();
  assert.equal(before.game.status, 'playing'); assert.equal(before.game.voice.report.transmitted, true);
  assert.ok(Math.abs(before.game.player.x - before.game.extraction.x) >= before.game.extraction.radius, 'the prepared checkpoint is outside the extraction zone');
  assert.equal(Object.keys(before.campaign.completed).length, 10);
  assert.deepEqual(before.campaign.resources, v10Dossier.completed.resources);
  await h.key('KeyD');
  voiceUIUntil(h, s => s.status === 'won', 900, 'MI11 reaches the real extraction through the keyboard handler');
  await h.key('KeyD', false);
  const finished = h.snapshot();
  assert.equal(finished.campaignWarning, ''); assert.equal(h.ids.get('result-dialog').open, true);
  assert.ok(Math.abs(finished.game.player.x - finished.game.extraction.x) < finished.game.extraction.radius);
  assert.ok(finished.game.player.x > before.game.player.x, 'actual travel crosses the extraction boundary');
  assert.equal(Object.keys(finished.campaign.completed).length, 11);
  assert.equal(finished.campaign.resources.parts, before.campaign.resources.parts + 4);
  assert.equal(finished.campaign.resources.fuel, before.campaign.resources.fuel);
  assert.deepEqual(Object.fromEntries(Object.entries(finished.campaign.completed).filter(([id]) => id !== 'MI11')), v10Dossier.completed.completed);
  assert.match(h.ids.get('result-stats').innerHTML, /TÉMOIGNAGE TE01/);
  assert.match(h.ids.get('result-stats').innerHTML, /PONTE/);
  const official = JSON.stringify(finished.campaign);
  h.frames(120);
  if (lateChoice) await h.data('choice', finished.game.decision.choice === 'obey' ? 'defy' : 'obey');
  assert.equal(JSON.stringify(h.snapshot().campaign), official, 'continued frames and any previously rendered late choice cannot pay or rewrite a second report');
  const stored = parseCampaign(h.values.get(CAMPAIGN_SAVE_KEY));
  assert.deepEqual(stored.completed.MI11, finished.campaign.completed.MI11);
  assert.equal(stored.resources.parts, before.campaign.resources.parts + 4);
  return finished;
}

function assertVoiceArchiveSources(html, { translationCopied, testimonyRecorded }) {
  assert.match(html, /Restitutions françaises des messages/);
  assert.equal(VOICE_TRANSLATION_PAIRS.length, 3);
  for (const pair of VOICE_TRANSLATION_PAIRS) {
    assert.equal(html.includes(pair.imperial), translationCopied, `${pair.id}: imperial wording requires a copied receiver`);
    assert.equal(html.includes(pair.leth), testimonyRecorded, `${pair.id}: Leth's wording requires a completed recording`);
  }
  if (!translationCopied) assert.equal((html.match(/<td>Traduction impériale non copiée<\/td>/g) || []).length, 3);
  if (!testimonyRecorded) assert.equal((html.match(/<td>Aucune restitution enregistrée de Leth<\/td>/g) || []).length, 3);
  assert.match(html, /aucune autorisation publique/);
}

await check('MI11 migrates the historic v10 simulation dossier, keeps ten reports and resources, and opens the voice briefing and HUD', async () => {
  const raw = JSON.stringify(v10Dossier.completed), h = harness(new Map([[CAMPAIGN_SAVE_KEY, raw]]));
  const migrated = h.snapshot().campaign;
  assert.equal(migrated.version, CAMPAIGN_SAVE_VERSION); assert.equal(migrated.version, CAMPAIGN_SAVE_VERSION);
  assert.equal(Object.keys(migrated.completed).length, 10);
  for (const field of ['completed', 'resources', 'stage', 'fleet', 'crew', 'authority', 'maintenanceLog']) assert.deepEqual(stripV15(migrated)[field], v10Dossier.completed[field]);
  assert.deepEqual(migrated.world.nacre, v10Dossier.completed.world.nacre);
  assert.deepEqual(migrated.world.thyr.route, v10Dossier.completed.world.thyr.route);
  assert.deepEqual(migrated.world.thyr.chemical, v10Dossier.completed.world.thyr.chemical);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Une voix au ras du sol');
  assert.equal(h.ids.get('campaign-progress').textContent, `10 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.click('campaign-deploy');
  assert.match(h.ids.get('briefing-description').textContent, /PT02 est conservé/);
  assert.match(h.ids.get('briefing-description').textContent, /appuis ancrés, sans déplacement ni tir/);
  assert.match(h.ids.get('briefing-description').textContent, /Rencontrer Leth, demander son accord et enregistrer l’échange sont trois actes distincts/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI11'); assert.equal(h.ids.get('voice-instrument').hidden, false);
  assert.equal(h.ids.get('voice-readings').textContent, '0 / 3 RELEVÉS · 0 SIGNAUX · ORIGINE À RECHERCHER');
  assert.match(h.ids.get('voice-nests').textContent, /3 \/ 3 SITES INTACTS.*PASSAGE À RELEVER/);
  assert.equal(h.ids.get('voice-consent').textContent, 'RENCONTRE À ÉTABLIR');
  assert.match(h.ids.get('voice-testimony').textContent, /ÉCHANGE À ACCOMPLIR.*0 \/ 2 SOURCES COPIÉES/);
  assert.match(h.ids.get('voice-emitter').textContent, /AUCUNE DIFFUSION PUBLIQUE AUTORISÉE/);
  assert.equal((h.ids.get('hud-objectives').innerHTML.match(/<li /g) || []).length, 3);
  for (const id of ['chemical-instrument', 'thyr-instrument', 'departure-instrument']) assert.equal(h.ids.get(id).hidden, true);
  assert.equal(h.snapshot().game.campaign.sourceLocated, false);
  assert.equal(h.snapshot().game.campaign.te01Acquired, false);
  assert.equal(h.snapshot().campaignWarning, '');
});

await check('MI11 interrupted listening requires a fresh anchor and interaction, preserves a pause exactly and records only the completed signal', async () => {
  const point = voicePoint('listening'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  h.frames(8);
  assert.equal(h.snapshot().game.voice.listening[0].working, false);
  assert.equal(h.snapshot().game.voice.listening[0].progress, 0);
  assert.equal(h.snapshot().game.voice.listening[0].sampled, false);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(120);
  assert.deepEqual(h.snapshot().game, paused.game); assert.equal(paused.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
  fresh.frames(260); assert.equal(fresh.snapshot().game.campaign.readingsTaken, 0);
  await fresh.key('Space'); fresh.frames(20); await interactVoiceThroughUI(fresh);
  voiceUIUntil(fresh, s => s.voice.listening[0].sampled, 300, 'fresh anchoring and E complete the four-second listening operation');
  await fresh.key('Space', false); fresh.frames(8); // Let the 100 ms HUD refresh display the completed operation.
  const end = fresh.snapshot().game;
  assert.equal(end.campaign.readingsTaken, 1); assert.equal(end.campaign.signalsRecorded, 1);
  assert.equal(end.campaign.sourceLocated, false); assert.equal(end.campaign.te01Acquired, false);
  assert.match(fresh.ids.get('voice-readings').textContent, /1 \/ 3 RELEVÉS · 1 SIGNAUX · ORIGINE À RECHERCHER/);
  await fresh.click('pause-button'); assert.equal(fresh.snapshot().campaignWarning, '');
});

await check('MI11 meeting and private consent complete through separate UI interactions without anticipating testimony or TE01', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voicePoint('meeting'))]]));
  await h.click('campaign-resume');
  voiceUIUntil(h, s => s.voice.leth.met, 150, 'the physical meeting completes');
  h.frames(8);
  const met = h.snapshot().game;
  assert.equal(met.voice.leth.consentAsked, false); assert.equal(met.voice.leth.testimonyStarted, false);
  assert.equal(met.campaign.testimonyRecorded, false); assert.equal(met.campaign.te01Acquired, false);
  assert.equal(h.ids.get('voice-consent').textContent, 'ACCORD À DEMANDER');
  assert.match(h.ids.get('voice-testimony').textContent, /2 \/ 2 SOURCES COPIÉES/);
  await interactVoiceThroughUI(h);
  voiceUIUntil(h, s => s.voice.leth.consent, 150, 'a separate two-second request obtains private consent');
  h.frames(8);
  const agreed = h.snapshot().game;
  assert.ok(agreed.voice.leth.consentAt > agreed.voice.leth.metAt);
  assert.equal(agreed.campaign.consentGranted, true);
  assert.equal(agreed.voice.leth.testimonyStarted, false); assert.equal(agreed.campaign.testimonyRecorded, false);
  assert.equal(agreed.campaign.te01Acquired, false); assert.equal(agreed.campaign.publicConsent, false); assert.equal(agreed.campaign.recruited, false);
  assert.equal(h.ids.get('voice-consent').textContent, 'ACCORD PRIVÉ REÇU');
  assert.equal(h.ids.get('voice-stage').textContent, 'COMMENCER L’ÉCHANGE CONSENTI');
  await h.click('pause-button'); assert.equal(h.snapshot().campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, agreed);
});

await check('MI11 exchange pauses with exact progress and real threat timing, then continues after a fresh dossier resume', async () => {
  const point = voicePoint('exchange'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  h.frames(12); assert.ok(h.snapshot().game.voice.leth.progress > point.checkpoint.voice.leth.progress);
  assert.match(h.ids.get('voice-testimony').textContent, /ÉCHANGE \d+ %/);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(900);
  assert.deepEqual(h.snapshot().game, paused.game);
  assert.equal(paused.game.campaign.testimonyRecorded, false); assert.equal(paused.game.campaign.te01Acquired, false);
  assert.equal(paused.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
  fresh.frames(12);
  assert.ok(fresh.snapshot().game.voice.leth.progress > paused.game.voice.leth.progress);
  assert.ok(fresh.snapshot().game.voice.alert.elapsed > paused.game.voice.alert.elapsed);
  assert.equal(fresh.snapshot().game.campaign.te01Acquired, false);
  await fresh.click('pause-button'); assert.equal(fresh.snapshot().campaignWarning, '');
});

await check('MI11 leaving Leth through UI interrupts the exchange, keeps consent and copies, and requires a return and a new recording start', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voicePoint('exchange'))]]));
  await h.click('campaign-resume');
  const firstStartedAt = h.snapshot().game.voice.leth.firstStartedAt;
  await moveVoiceThroughUI(h, 2615);
  const outside = h.snapshot().game;
  assert.ok(Math.abs(outside.player.x - outside.voice.leth.x) > outside.mission.voice.exchangeRadius);
  assert.equal(outside.voice.leth.alive, true); assert.equal(outside.voice.leth.working, false); assert.equal(outside.voice.leth.progress, 0);
  assert.equal(outside.campaign.consentGranted, true); assert.equal(outside.campaign.testimonyRecorded, false); assert.equal(outside.campaign.te01Acquired, false);
  assert.equal(outside.campaign.warningCopied, true); assert.equal(outside.campaign.translationCopied, true);
  assert.equal(outside.campaign.privateReady, true, 'the threats have really arrived while the pilot leaves');
  assert.match(h.ids.get('voice-testimony').textContent, /ÉCHANGE INTERROMPU · RELANCER/);
  h.frames(30); assert.equal(h.snapshot().game.voice.leth.progress, 0);
  await h.click('pause-button'); const stopped = h.snapshot(); h.frames(60);
  assert.deepEqual(h.snapshot().game, stopped.game); assert.equal(stopped.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, stopped.game);
  await moveVoiceThroughUI(fresh, 3390);
  assert.equal(fresh.snapshot().game.voice.leth.working, false, 'returning to protection range is not a new recording request');
  await interactVoiceThroughUI(fresh); fresh.frames(15);
  const restarted = fresh.snapshot().game;
  assert.equal(restarted.voice.leth.working, true); assert.equal(restarted.voice.leth.work, 'testimony');
  assert.ok(restarted.voice.leth.progress > 0 && restarted.voice.leth.progress < .05);
  assert.equal(restarted.voice.leth.firstStartedAt, firstStartedAt); assert.ok(restarted.voice.leth.startedAt > firstStartedAt);
  assert.equal(restarted.campaign.testimonyRecorded, false); assert.equal(restarted.campaign.te01Acquired, false);
  assert.equal(restarted.campaign.nestsIntact, 3);
  await fresh.click('pause-button'); assert.equal(fresh.snapshot().campaignWarning, '');
});

for (const choice of ['obey', 'defy']) await check(`MI11 ${choice} selects no automatic emitter operation; physical work, extraction, one reward, sourced archives and replay stay distinct`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voicePoint('decision'))]]));
  await h.click('campaign-resume'); h.frames(1); assert.equal(h.ids.get('decision-dialog').open, true);
  const before = h.snapshot().game; h.frames(120); assert.deepEqual(h.snapshot().game, before);
  await h.data('choice', choice);
  const chosen = h.snapshot().game;
  assert.equal(chosen.decision.choice, choice); assert.equal(chosen.campaign.plan, choice === 'obey' ? 'seize' : 'restore');
  assert.deepEqual(chosen.voice, before.voice); assert.equal(chosen.campaign.operationsResolved, false);
  assert.equal(chosen.campaign.emitterSeized, false); assert.equal(chosen.campaign.emitterRestored, false);
  assert.equal(h.ids.get('decision-dialog').open, false); assert.equal(h.snapshot().campaignWarning, '');
  await moveVoiceThroughUI(h, chosen.voice.emitter.x + 110); await interactVoiceThroughUI(h);
  assert.equal(h.snapshot().game.voice.emitter.working, true, JSON.stringify({ x: h.snapshot().game.player.x, braced: h.snapshot().game.player.braced, speed: h.snapshot().game.player.speed, contacts: h.snapshot().game.player.feet.map(foot => foot.contact), interaction: h.snapshot().game.interaction, paused: h.snapshot().paused }));
  h.frames(120); assert.equal(h.snapshot().game.campaign.operationsResolved, false, 'two seconds do not complete the five-second emitter operation');
  voiceUIUntil(h, s => s.campaign.operationsResolved, 210, 'the chosen emitter operation physically completes under anchoring');
  h.frames(8);
  const operated = h.snapshot().game;
  assert.equal(operated.campaign.emitterSeized, choice === 'obey');
  assert.equal(operated.campaign.emitterRestored, choice === 'defy');
  assert.equal(operated.campaign.emitterOnline, choice === 'defy');
  assert.equal(operated.campaign.reportTransmitted, false);
  assert.match(h.ids.get('voice-emitter').textContent, choice === 'obey' ? /ÉMETTEUR SAISI/ : /LIAISON RÉTABLIE/);
  await h.click('pause-button'); await h.click('to-menu');
  // A separately prepared endpoint narrows this UI check to physical extraction
  // and report filing; the uninterrupted full route belongs to simulation tests.
  await importAmbulanceDossier(h, voicePoint('extraction', choice)); await h.click('campaign-resume');
  const finished = await extractVoiceThroughUI(h, { lateChoice: true }), receipt = finished.campaign.completed.MI11;
  assert.equal(receipt.choice, choice); assert.equal(receipt.te01Acquired, true); assert.equal(receipt.testimonyRecorded, true);
  assert.equal(receipt.emitterSeized, choice === 'obey'); assert.equal(receipt.emitterOnline, choice === 'defy');
  assert.equal(receipt.nestsIntact, 3); assert.equal(receipt.witnessAvailable, true);
  assert.equal(receipt.publicConsent, false); assert.equal(receipt.recruited, false);
  const official = JSON.stringify(finished.campaign), stored = h.values.get(CAMPAIGN_SAVE_KEY);
  await h.click('result-menu'); assert.equal(h.ids.get('campaign-progress').textContent, `11 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assertVoiceArchiveSources(html, receipt);
  assert.match(html, /Site de ponte 3/); assert.match(html, /TE01 établit que des avertissements d’évacuation ont été reçus et déformés/);
  assert.match(html, /Les commandes industrielles et la chaîne politique restent à recouper/);
  assert.match(html, /Dossier du champ de Thyr/); assert.match(html, /Registre des personnes d’Aval/);
  await h.data('view', 'hangar'); assert.equal(h.ids.get('workshop-voice').hidden, false);
  assert.match(h.ids.get('workshop-voice').textContent, /TE01 est conservé.*Leth reste sur Thyr/);
  const fresh = harness(h.values); assert.equal(fresh.ids.get('campaign-progress').textContent, `11 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await fresh.data('chapter', 'MI11'); await fresh.click('campaign-deploy'); await fresh.click('launch');
  assert.equal(fresh.snapshot().campaignReplay, true); assert.equal(fresh.snapshot().game.missionId, 'MI11');
  await fresh.key('KeyD'); fresh.frames(120); await fresh.key('KeyD', false); await fresh.click('pause-button');
  assert.equal(JSON.stringify(fresh.snapshot().campaign), official, 'launching, advancing and pausing a replay cannot replace the first dossier');
  assert.equal(fresh.values.get(CAMPAIGN_SAVE_KEY), stored, 'replay cannot write a new reward or replace persisted reports');
});

for (const scenario of [
  { name: 'lost imperial translation', variant: { destroyReceiverBeforeCopy: true }, translationCopied: false, testimonyRecorded: true },
  { name: 'refused private recording', variant: { skipRidge: true }, translationCopied: true, testimonyRecorded: false },
  { name: 'lost translation and refused recording', variant: { destroyReceiverBeforeCopy: true, skipRidge: true }, translationCopied: false, testimonyRecorded: false },
]) await check(`MI11 ${scenario.name} extracts with explicit absences and reveals only the French wording actually acquired`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voicePoint('extraction', 'defy', scenario.variant))]]));
  await h.click('campaign-resume');
  const finished = await extractVoiceThroughUI(h), receipt = finished.campaign.completed.MI11;
  assert.equal(receipt.translationCopied, scenario.translationCopied); assert.equal(receipt.testimonyRecorded, scenario.testimonyRecorded);
  assert.equal(receipt.te01Acquired, false); assert.equal(receipt.publicConsent, false); assert.equal(receipt.recruited, false);
  if (!scenario.translationCopied) assert.equal(receipt.roster.receiver.destroyed, true);
  if (!scenario.testimonyRecorded) {
    assert.equal(receipt.consentRefused, true); assert.equal(receipt.witnessAvailable, false);
    assert.ok(receipt.nestsDamaged + receipt.nestsLost > 0);
    assert.equal(receipt.lethAlive, true, 'a refusal is not a dead or silently recruited witness');
  }
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assertVoiceArchiveSources(html, receipt);
  assert.match(html, /TE01 absent/); assert.match(html, /Les absences restent inscrites/);
  if (!scenario.testimonyRecorded) assert.match(html, /Leth a refusé l’enregistrement ; aucun témoignage n’est ajouté à sa place/);
  const fresh = harness(h.values); await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  assertVoiceArchiveSources(fresh.ids.get('archive-content').innerHTML, receipt);
  assert.deepEqual(fresh.snapshot().campaign.completed.MI11, receipt);
  assert.equal(fresh.snapshot().campaign.resources.parts, v10Dossier.completed.resources.parts + 4);
});

await check('MI11 loss of Leth after recording preserves TE01 and both wordings while the UI withdraws future witness availability', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voicePoint('extraction', 'defy', { destroyLethAfterExchange: true }))]]));
  await h.click('campaign-resume'); h.frames(1);
  assert.equal(h.ids.get('voice-consent').textContent, 'TÉMOIN PERDU');
  assert.match(h.ids.get('voice-testimony').textContent, /TÉMOIGNAGE CONSERVÉ.*TE01 CONSERVÉ/);
  const finished = await extractVoiceThroughUI(h), receipt = finished.campaign.completed.MI11;
  assert.equal(receipt.lethAlive, false); assert.equal(receipt.witnessAvailable, false); assert.equal(receipt.alliancePossible, false);
  assert.equal(receipt.te01Acquired, true); assert.equal(receipt.testimonyRecorded, true); assert.equal(receipt.collateral, 1);
  assert.equal(receipt.publicConsent, false); assert.equal(receipt.recruited, false);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assertVoiceArchiveSources(html, receipt);
  assert.match(html, /Leth perdu/); assert.match(html, /La disponibilité du témoin n’est pas acquise/);
  await h.data('view', 'hangar'); assert.match(h.ids.get('workshop-voice').textContent, /TE01 est conservé.*Leth est perdu/);
  assert.match(h.ids.get('workshop-voice').textContent, /Aucune coopération future n’est acquise/);
});

// Unusual but physically reachable orders of events must guide the player to
// the missing act. No body, damage, permission, clock or result is assigned.
function voiceUnusualPoint(kind) {
  const started = beginCampaignMission(parseCampaign(JSON.stringify(v10Dossier.completed)), { missionId: 'MI11', walkerId: 'WK09', difficulty: kind === 'no-fire-loss' ? 'normal' : 'story', seed: 2017 });
  assert.equal(started.ok, true);
  const s = started.game;
  if (kind === 'no-fire-loss') {
    pilotMI11(s, { noFire: true }); assert.equal(s.status, 'lost');
  } else if (kind === 'withdrawal') {
    pilotMI11(s, { stopAt: state => state.voice.leth.consent });
    assert.equal(s.voice.leth.testimonyStarted, false);
    fireAtMI11(s, 'voice-root-passage'); moveMI11(s, 2750);
    assert.equal(s.campaign.consentWithdrawn, true); assert.equal(s.campaign.testimonyRecorded, false);
    pilotMI11(s, { stopAt: state => state.campaign.reportTransmitted && state.player.x > 5930 });
    assert.equal(s.status, 'playing'); assert.equal(s.campaign.reportTransmitted, true);
  } else {
    assert.ok(['early-meeting', 'early-loss'].includes(kind));
    pilotMI11(s, { stopAt: state => state.voice.ridge.surveyed });
    assert.equal(s.campaign.readingsTaken, 3);
    if (kind === 'early-loss') {
      fireAtMI11(s, s.voice.leth.id);
      assert.equal(s.voice.leth.alive, false); assert.equal(s.campaign.encounterResolved, false);
    } else {
      moveMI11(s, s.voice.leth.x - 100);
      for (let frame = 0; frame < 60; frame++) updateGame(s, 1 / 60, { brace: true });
      assert.equal(commandGame(s, 'interact'), true);
      for (let frame = 0; frame < 240 && !s.voice.leth.met; frame++) updateGame(s, 1 / 60, { brace: true });
      assert.equal(s.voice.leth.met, true); assert.equal(s.voice.leth.consentAsked, false);
    }
    assert.equal(s.status, 'playing'); assert.equal(s.campaign.manifestRead, false);
    assert.equal(s.campaign.warningCopied, false); assert.equal(s.campaign.translationCopied, false);
  }
  const point = checkpointCampaign(started.campaign, s);
  assert.deepEqual(point.checkpoint, s);
  assert.deepEqual(parseCampaign(serializeCampaign(point)).checkpoint, s);
  return point;
}

async function copyVoiceSourcesThroughUI(h) {
  for (const part of ['receiver', 'emitter']) {
    // Aim for the post's centre before braking, leaving clearance on either
    // side for the real foot-settling drift within the interaction radius.
    await moveVoiceThroughUI(h, h.snapshot().game.voice[part].x);
    await interactVoiceThroughUI(h);
    const started = h.snapshot();
    assert.equal(started.game.voice[part].working, true, JSON.stringify({ part, x: started.game.player.x, targetX: started.game.voice[part].x, interaction: started.game.interaction, paused: started.paused, status: started.game.status }));
    voiceUIUntil(h, s => s.voice[part].inspected, 240, `MI11 ${part} is physically copied through E`);
    h.frames(8);
    if (part === 'receiver') {
      assert.equal(h.snapshot().game.campaign.manifestRead, false);
      assert.equal(h.ids.get('voice-stage').textContent, 'RELEVER LES DEUX SOURCES OU CONSTATER LEUR PERTE');
    }
  }
  const s = h.snapshot().game;
  assert.equal(s.campaign.manifestRead, true); assert.equal(s.campaign.warningCopied, true); assert.equal(s.campaign.translationCopied, true);
  assert.equal(s.campaign.testimonyRecorded, false); assert.equal(s.campaign.te01Acquired, false);
}

await check('MI11 early meeting keeps missing sources ahead of the consent instruction until both copies are actually made', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voiceUnusualPoint('early-meeting'))]]));
  await h.click('campaign-resume'); h.frames(8);
  assert.equal(h.snapshot().game.voice.leth.met, true); assert.equal(h.snapshot().game.campaign.manifestRead, false);
  assert.equal(h.ids.get('voice-stage').textContent, 'RELEVER LES DEUX SOURCES OU CONSTATER LEUR PERTE');
  await interactVoiceThroughUI(h); h.frames(150);
  assert.equal(h.snapshot().game.voice.leth.consentAsked, false, 'a meeting alone cannot open consent before the two sources');
  assert.equal(h.snapshot().game.campaign.te01Acquired, false);
  await copyVoiceSourcesThroughUI(h);
  assert.equal(h.ids.get('voice-stage').textContent, 'DEMANDER L’ACCORD DE LETH');
  await moveVoiceThroughUI(h, h.snapshot().game.voice.leth.x - 100); await interactVoiceThroughUI(h);
  voiceUIUntil(h, s => s.voice.leth.consent, 150, 'the newly available request obtains private consent'); h.frames(8);
  assert.equal(h.ids.get('voice-stage').textContent, 'COMMENCER L’ÉCHANGE CONSENTI');
  assert.equal(h.snapshot().game.voice.leth.testimonyStarted, false); assert.equal(h.snapshot().game.campaign.te01Acquired, false);
  await h.click('pause-button'); assert.equal(h.snapshot().campaignWarning, '');
});

await check('MI11 early witness loss first requires source inspections and then a physical loss report before directing the pilot to orders', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(voiceUnusualPoint('early-loss'))]]));
  await h.click('campaign-resume'); h.frames(8);
  assert.equal(h.snapshot().game.voice.leth.alive, false); assert.equal(h.snapshot().game.campaign.encounterResolved, false);
  assert.equal(h.ids.get('voice-consent').textContent, 'TÉMOIN PERDU');
  assert.equal(h.ids.get('voice-stage').textContent, 'RELEVER LES DEUX SOURCES OU CONSTATER LEUR PERTE');
  await copyVoiceSourcesThroughUI(h);
  assert.equal(h.snapshot().game.campaign.encounterResolved, false);
  assert.equal(h.ids.get('voice-stage').textContent, 'CONSTATER LA PERTE DE LETH');
  await moveVoiceThroughUI(h, h.snapshot().game.voice.leth.x - 100); await interactVoiceThroughUI(h);
  voiceUIUntil(h, s => s.campaign.encounterResolved, 240, 'the pilot physically records the loss of the interpreter'); h.frames(8);
  assert.equal(h.ids.get('voice-stage').textContent, 'REJOINDRE LE POSTE D’ORDRE');
  const s = h.snapshot().game;
  assert.equal(s.voice.leth.met, false); assert.equal(s.voice.leth.alive, false); assert.equal(s.stats.collateral, 1);
  assert.equal(s.campaign.testimonyRecorded, false); assert.equal(s.campaign.te01Acquired, false);
  assert.equal(s.campaign.consentGranted, false); assert.equal(s.campaign.witnessAvailable, false);
  await h.click('pause-button'); assert.equal(h.snapshot().campaignWarning, '');
});

await check('MI11 public no-fire defeat resumes as a loss and describes the intact emitter in place without an invented restoration or reward', async () => {
  const point = voiceUnusualPoint('no-fire-loss'), h = harness();
  assert.ok(point.checkpoint.voice.emitter.hp > 0);
  assert.equal(point.checkpoint.campaign.emitterSeized, false); assert.equal(point.checkpoint.campaign.emitterRestored, false);
  await importAmbulanceDossier(h, point);
  assert.equal(h.ids.get('campaign-resume').hidden, false); assert.equal(h.ids.get('campaign-resume').disabled, false);
  assert.equal(h.ids.get('campaign-resume').textContent, 'Voir le bilan de MI11');
  await h.click('campaign-resume'); h.frames(8);
  const lost = h.snapshot();
  assert.equal(lost.game.status, 'lost'); assert.equal(h.ids.get('result-dialog').open, true);
  assert.equal(lost.campaignWarning, ''); assert.deepEqual(lost.game, point.checkpoint);
  assert.match(h.ids.get('result-stats').innerHTML, /EN PLACE · LIAISON NON RÉTABLIE/);
  assert.doesNotMatch(h.ids.get('result-stats').innerHTML, />INACTIF</);
  assert.deepEqual(lost.campaign.completed, v10Dossier.completed.completed);
  assert.deepEqual(lost.campaign.resources, v10Dossier.completed.resources);
  h.frames(300); assert.deepEqual(h.snapshot().game, lost.game);
  await h.click('result-menu');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); fresh.frames(8);
  assert.equal(fresh.snapshot().game.status, 'lost'); assert.deepEqual(fresh.snapshot().game, lost.game);
  assert.match(fresh.ids.get('result-stats').innerHTML, /EN PLACE · LIAISON NON RÉTABLIE/);
  assert.deepEqual(fresh.snapshot().campaign.resources, v10Dossier.completed.resources);
});

await check('MI11 withdrawal before recording files the actual damaged passage and no testimony instead of inventing a conserved recording', async () => {
  const point = voiceUnusualPoint('withdrawal'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); h.frames(8);
  assert.equal(h.ids.get('voice-consent').textContent, 'ACCORD RETIRÉ');
  assert.match(h.ids.get('voice-testimony').textContent, /AUCUN TÉMOIGNAGE ACHEVÉ/);
  const finished = await extractVoiceThroughUI(h), receipt = finished.campaign.completed.MI11;
  assert.equal(receipt.consentGranted, true); assert.equal(receipt.consentWithdrawn, true);
  assert.equal(receipt.testimonyStarted, false); assert.equal(receipt.testimonyRecorded, false); assert.equal(receipt.te01Acquired, false);
  assert.equal(receipt.lethAlive, true); assert.equal(receipt.witnessAvailable, false); assert.equal(receipt.ridgeIntact, false);
  assert.ok(receipt.nestsDamaged + receipt.nestsLost > 0);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assertVoiceArchiveSources(html, receipt);
  assert.match(html, /Leth a retiré sa coopération\. Aucun enregistrement achevé n’est conservé\./);
  assert.doesNotMatch(html, /L’enregistrement achevé demeure conservé|Un enregistrement déjà achevé demeure conservé/);
  assert.match(h.snapshot().campaign.completed.MI11.samiLine, /retiré/);
  const fresh = harness(h.values); await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  assert.match(fresh.ids.get('archive-content').innerHTML, /Leth a retiré sa coopération\. Aucun enregistrement achevé n’est conservé\./);
  assert.deepEqual(fresh.snapshot().campaign.completed.MI11, receipt);
});

// Reconstruction 0.14.1: public simulation commands prepare scoped checkpoints.
// Each asserted UI operation below goes through the delivered script's handlers.
// An explicit checkpoint import is never claimed as an uninterrupted UI route.
const nativeV11 = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/campaign-v11-mi11.json'), 'utf8'));
const rebuiltPoints = new Map();
let rebuiltAfterMI12;
function rebuiltPrior(missionId) {
  const original = parseCampaign(JSON.stringify(nativeV11.completed));
  if (missionId === 'MI12') return original;
  if (!rebuiltAfterMI12) {
    const started = beginCampaignMission(original, { missionId: 'MI12', walkerId: 'WK09', difficulty: 'story', seed: 2147 });
    pilotMI12(started.game); assert.equal(started.game.status, 'won');
    rebuiltAfterMI12 = finishCampaignMission(started.campaign, started.game).campaign;
  }
  return structuredClone(rebuiltAfterMI12);
}
function rebuiltPoint(missionId, stage, choice = 'defy', variant = {}) {
  const key = JSON.stringify([missionId, stage, choice, variant]);
  if (!rebuiltPoints.has(key)) {
    const started = beginCampaignMission(rebuiltPrior(missionId), { missionId, walkerId: 'WK09', difficulty: 'story', seed: missionId === 'MI12' ? 2147 : 2413 });
    const stops = {
      start: () => true,
      copy: s => s.relay?.copy.working && s.relay.copy.progress > .2,
      dormant: s => s.relay?.window.opened && !s.relay.alert.ready,
      combat: s => s.campaign.ordersCopied && s.relay?.alert.ready && !s.relay.praetor.destroyed && s.player.x > s.relay.relays[2].x + 90,
      decision: s => s.decision.active,
      valve: s => s.foundry?.bridges[0].valve.working && s.foundry.bridges[0].valve.progress > .3,
      analysis: s => s.foundry?.analysis.working && s.foundry.analysis.progress > .3,
      transfer: s => s.foundry?.cargo[0].transfer.working && s.foundry.cargo[0].transfer.progress > .2,
      extraction: s => s.campaign.reportTransmitted && s.player.x > s.extraction.x - s.extraction.radius - 55,
    };
    const stopAt = stops[stage]; assert.equal(typeof stopAt, 'function');
    (missionId === 'MI12' ? pilotMI12 : pilotMI13)(started.game, { choice, ...variant, stopAt });
    assert.ok(stopAt(started.game), `public controls reached ${key}`); assert.equal(started.game.status, 'playing');
    rebuiltPoints.set(key, checkpointCampaign(started.campaign, started.game, { beforeDecision: stage === 'decision' }));
  }
  return structuredClone(rebuiltPoints.get(key));
}
async function moveRebuiltThroughUI(h, x) {
  const code = h.snapshot().game.player.x > x ? 'KeyQ' : 'KeyD';
  await h.key('Space', false); await h.key(code);
  voiceUIUntil(h, s => Math.abs(s.player.x - x) < 18, 6000, `keyboard reached reconstructed mission position ${x}`);
  await h.key(code, false); await h.key('Space'); h.frames(24);
  voiceUIUntil(h, s => s.player.braced && !s.player.move && Math.abs(s.player.speed) < 3 && s.player.feet.every(f => f.contact), 300, 'real appuis settled under anchoring');
}
async function extractRebuiltThroughUI(h, missionId) {
  const before = h.snapshot(), reportCount = Number(missionId.slice(2)) - 1;
  assert.equal(before.game.status, 'playing'); assert.equal(before.game.campaign.reportTransmitted, true);
  assert.ok(Math.abs(before.game.player.x - before.game.extraction.x) >= before.game.extraction.radius);
  assert.equal(Object.keys(before.campaign.completed).length, reportCount);
  await h.key('Space', false); await h.key('KeyD');
  voiceUIUntil(h, s => s.status === 'won', 900, `${missionId} physical extraction through keydown handler`);
  await h.key('KeyD', false);
  const finished = h.snapshot(); assert.equal(finished.campaignWarning, '');
  assert.equal(h.ids.get('result-dialog').open, true); assert.ok(finished.game.player.x > before.game.player.x);
  assert.equal(Object.keys(finished.campaign.completed).length, reportCount + 1);
  assert.equal(finished.campaign.resources.parts, before.campaign.resources.parts + 4);
  for (const [id, receipt] of Object.entries(before.campaign.completed)) assert.deepEqual(finished.campaign.completed[id], receipt);
  const text = JSON.stringify(finished.campaign); h.frames(120); assert.equal(JSON.stringify(h.snapshot().campaign), text);
  assert.deepEqual(parseCampaign(h.values.get(CAMPAIGN_SAVE_KEY)).completed[missionId], finished.campaign.completed[missionId]);
  return finished;
}

await check('MI12 imports native v11 without rewriting eleven reports and exposes the reconstructed briefing and instrument', async () => {
  const h = harness(); await importAmbulanceDossier(h, nativeV11.completed);
  const migrated = h.snapshot().campaign;
  assert.equal(migrated.version, CAMPAIGN_SAVE_VERSION); assert.deepEqual(migrated.completed, nativeV11.completed.completed);
  for (const key of ['resources', 'fleet', 'crew', 'authority', 'maintenanceLog', 'stage']) assert.deepEqual(stripV15(migrated)[key], nativeV11.completed[key]);
  assert.equal(h.ids.get('campaign-progress').textContent, `11 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Le troisième relais');
  await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /copie|relais/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI12'); assert.equal(h.ids.get('relay-instrument').hidden, false);
  assert.equal(h.ids.get('foundry-instrument').hidden, true); assert.equal(h.ids.get('voice-instrument').hidden, true);
  assert.match(h.ids.get('relay-relays').textContent, /0 \/ 3 RELEVÉS/);
  assert.match(h.ids.get('relay-copy').textContent, /TROIS REPÈRES/);
  assert.equal(h.snapshot().campaignWarning, '');
});

await check('MI12 anchored copy and its forty-five-second window pause exactly and resume from a fresh application context', async () => {
  const point = rebuiltPoint('MI12', 'copy'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); assert.deepEqual(h.snapshot().game, point.checkpoint);
  await h.key('Space'); h.frames(12);
  assert.ok(h.snapshot().game.relay.copy.progress > point.checkpoint.relay.copy.progress);
  assert.match(h.ids.get('relay-copy').textContent, /COPIE \d+ %/);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(900);
  assert.deepEqual(h.snapshot().game, paused.game); assert.equal(paused.campaignWarning, '');
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
  await fresh.key('Space'); fresh.frames(12);
  assert.ok(fresh.snapshot().game.relay.copy.progress > paused.game.relay.copy.progress);
  assert.equal(fresh.snapshot().game.relay.window.deadline, paused.game.relay.window.deadline);
  assert.equal(fresh.snapshot().game.campaign.ordersCopied, false);
});

for (const choice of ['obey', 'defy', 'refuse']) await check(`MI12 ${choice} executes a real relay intervention, files one result, reveals only its copy and preserves replay`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(rebuiltPoint('MI12', 'decision'))]]));
  await h.click('campaign-resume'); h.frames(1); assert.equal(h.ids.get('decision-dialog').open, true);
  assert.equal((h.ids.get('decision-options').innerHTML.match(/data-choice=/g) || []).length, 3);
  const before = h.snapshot().game; h.frames(60); assert.deepEqual(h.snapshot().game, before);
  await h.data('choice', choice); const chosen = h.snapshot().game;
  assert.equal(chosen.decision.choice, choice); assert.deepEqual(chosen.relay.relays, before.relay.relays);
  assert.equal(chosen.campaign.operationsResolved, false);
  const node = chosen.relay.relays[2]; await moveRebuiltThroughUI(h, node.x - 90); await interactVoiceThroughUI(h);
  assert.equal(h.snapshot().game.relay.relays[2].working, true); h.frames(120);
  assert.equal(h.snapshot().game.relay.relays[2][choice === 'obey' ? 'erased' : 'isolated'], false);
  voiceUIUntil(h, s => s.relay.relays[2][choice === 'obey' ? 'erased' : 'isolated'], 220, 'physical five-second relay operation completes');
  assert.equal(h.snapshot().game.campaign.ordersCopied, true);
  await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, rebuiltPoint('MI12', 'extraction', choice)); await h.click('campaign-resume');
  const finished = await extractRebuiltThroughUI(h, 'MI12'), receipt = finished.campaign.completed.MI12;
  assert.equal(receipt.choice, choice); assert.equal(receipt.publicRefusal, choice === 'refuse');
  assert.match(h.ids.get('result-stats').innerHTML, /COMMANDES INDUSTRIELLES/);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.ok(h.ids.get('archive-content').innerHTML.includes(RELAY_COMMAND_EXCERPT));
  assert.match(h.ids.get('archive-content').innerHTML, /aucune défection|ni une défection/);
  await h.data('view', 'hangar'); assert.equal(h.ids.get('workshop-relay').hidden, false);
  const official = JSON.stringify(h.snapshot().campaign), stored = h.values.get(CAMPAIGN_SAVE_KEY);
  const fresh = harness(h.values); await fresh.data('chapter', 'MI12'); await fresh.click('campaign-deploy'); await fresh.click('launch');
  assert.equal(fresh.snapshot().campaignReplay, true); await fresh.key('KeyD'); fresh.frames(60); await fresh.click('pause-button');
  assert.equal(JSON.stringify(fresh.snapshot().campaign), official); assert.equal(fresh.values.get(CAMPAIGN_SAVE_KEY), stored);
});

await check('MI12 an expired copy reveals no command wording in result or persisted archive', async () => {
  const point = rebuiltPoint('MI12', 'extraction', 'defy', { skipCopy: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]])); await h.click('campaign-resume');
  const finished = await extractRebuiltThroughUI(h, 'MI12'); assert.equal(finished.campaign.completed.MI12.ordersCopied, false);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.equal(h.ids.get('archive-content').innerHTML.includes(RELAY_COMMAND_EXCERPT), false);
  assert.match(h.ids.get('archive-content').innerHTML, /Aucun texte des commandes n’est reconstitué/);
  const fresh = harness(h.values); await fresh.data('view', 'archives'); await fresh.data('archive', 'records');
  assert.equal(fresh.ids.get('archive-content').innerHTML.includes(RELAY_COMMAND_EXCERPT), false);
});

await check('MI12 a lost third relay is described as lost even when its intended plan was preservation', async () => {
  const point = rebuiltPoint('MI12', 'extraction', 'defy', { destroySourceBeforeCopy: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]])); await h.click('campaign-resume');
  const finished = await extractRebuiltThroughUI(h, 'MI12');
  assert.equal(finished.campaign.completed.MI12.roster.relays[2].destroyed, true);
  assert.match(h.ids.get('result-stats').innerHTML, /troisième relais perdu/);
  assert.doesNotMatch(h.ids.get('result-stats').innerHTML, /Troisième relais conservé|Troisième relais isolé sur place/);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /Conservation demandée · troisième relais perdu/);
  assert.equal(h.ids.get('archive-content').innerHTML.includes(RELAY_COMMAND_EXCERPT), false);
});

await check('MI12 touch auto-aim excludes the dormant Praetor and follows only its live components after arrival', async () => {
  const dormant = rebuiltPoint('MI12', 'dormant'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dormant)]]));
  await h.click('campaign-resume'); await h.key('Space');
  const fire = h.document.querySelector('[data-hold="fire"]');
  await fire.dispatch('pointerdown', { pointerId: 81, pointerType: 'touch' }); h.frames(2);
  const before = h.snapshot().game; assert.equal(before.relay.alert.ready, false);
  assert.ok(Math.abs(before.player.aimX - before.player.x - 600) < .01, 'no dormant actor is acquired by auto-aim');
  assert.equal(before.relay.praetor.hp, before.relay.praetor.maxHp);
  await fire.dispatch('pointerup', { pointerId: 81, pointerType: 'touch' });
  await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, rebuiltPoint('MI12', 'combat')); await h.click('campaign-resume'); await h.key('Space');
  await fire.dispatch('pointerdown', { pointerId: 82, pointerType: 'touch' }); h.frames(2);
  let active = h.snapshot().game;
  const actor = active.relay.praetor;
  const candidates = [actor.sensor, actor.hydraulicLock, actor].filter(part => !part.destroyed)
    .sort((a, b) => Math.abs(a.x - active.player.x) - Math.abs(b.x - active.player.x));
  assert.equal(active.player.aimX, candidates[0].x); assert.equal(active.player.aimY, candidates[0].y);
  assert.equal(actor.hydraulicLock.destroyed, false); const originalHP = actor.hydraulicLock.hp;
  let venting = false;
  for (let frame = 0; frame < 1800 && !active.relay.praetor.hydraulicLock.destroyed; frame += 6) {
    const vent = active.player.heat > 78 || active.player.overheated;
    if (vent !== venting) { await h.key('KeyV', vent); venting = vent; }
    h.frames(6); active = h.snapshot().game;
  }
  assert.ok(active.relay.praetor.hydraulicLock.hp < originalHP, 'touch aiming delivers real impacts on the exposed component');
  assert.equal(active.relay.praetor.hydraulicLock.destroyed, true);
  h.frames(2); active = h.snapshot().game;
  assert.notEqual(active.player.aimX, active.relay.praetor.hydraulicLock.x, 'the broken component is no longer selected');
  await fire.dispatch('pointerup', { pointerId: 82, pointerType: 'touch' }); await h.key('KeyV', false);
  assert.equal(h.snapshot().campaignWarning, '');
});

await check('MI13 opens only after MI12, displays actual cargo and thermal circuits, and keeps the mission counter', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(rebuiltPrior('MI13'))]]));
  assert.equal(h.ids.get('campaign-progress').textContent, `12 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Pièces de rechange');
  await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /Kharon|vannes/); await h.click('launch'); h.frames(8);
  assert.equal(h.snapshot().game.missionId, 'MI13'); assert.equal(h.ids.get('foundry-instrument').hidden, false);
  assert.equal(h.ids.get('relay-instrument').hidden, true); assert.match(h.ids.get('foundry-cargo').textContent, /2 INTACTES/);
  assert.match(h.ids.get('foundry-thermal').textContent, /90 °C/); assert.match(h.ids.get('foundry-provenance').textContent, /0 \/ 2 MARQUAGES/);
  assert.equal(h.snapshot().game.campaign.pt03Acquired, false); assert.equal(h.snapshot().campaignWarning, '');
});

for (const [stage, objectPath, predicate] of [
  ['valve', s => s.foundry.bridges[0].valve, s => s.foundry.bridges[0].circuitOpen],
  ['analysis', s => s.foundry.analysis, s => s.foundry.analysis.completed],
]) await check(`MI13 ${stage} pauses exact work and completes through resumed anchoring`, async () => {
  const point = rebuiltPoint('MI13', stage), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); await h.key('Space'); h.frames(12);
  assert.ok(objectPath(h.snapshot().game).progress > objectPath(point.checkpoint).progress);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(600); assert.deepEqual(h.snapshot().game, paused.game);
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
  await fresh.key('Space'); voiceUIUntil(fresh, predicate, 600, `${stage} finishes with real resumed input`); fresh.frames(8);
  assert.equal(fresh.snapshot().campaignWarning, '');
  if (stage === 'analysis') assert.match(fresh.ids.get('foundry-provenance').textContent, /PT03 CONSERVÉE/);
  else { assert.ok(fresh.snapshot().game.foundry.bridges[0].temperature < 90); assert.match(fresh.ids.get('foundry-thermal').textContent, /CIRCUIT OUVERT|CIRCUIT ISOLÉ/); }
});

for (const choice of ['obey', 'defy']) await check(`MI13 ${choice} chooses no instant convoy movement, completes actual extraction and preserves one reward plus replay`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(rebuiltPoint('MI13', 'decision'))]]));
  await h.click('campaign-resume'); h.frames(1); const before = h.snapshot().game;
  assert.equal((h.ids.get('decision-options').innerHTML.match(/data-choice=/g) || []).length, 2);
  await h.data('choice', choice); const chosen = h.snapshot().game;
  assert.equal(chosen.decision.choice, choice); assert.equal(chosen.foundry.carrier.x, before.foundry.carrier.x);
  assert.deepEqual(chosen.foundry.cargo, before.foundry.cargo); assert.equal(chosen.campaign.cargoTransferred, 0);
  await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, rebuiltPoint('MI13', 'extraction', choice)); await h.click('campaign-resume');
  const finished = await extractRebuiltThroughUI(h, 'MI13'), receipt = finished.campaign.completed.MI13;
  assert.equal(receipt.choice, choice); assert.equal(receipt.cargoTransferred, 2); assert.equal(receipt.pt03Acquired, true);
  assert.match(h.ids.get('result-stats').innerHTML, /PIÈCE TECHNIQUE PT03/); assert.match(h.ids.get('result-stats').innerHTML, /CIRCUITS ISOLÉS/);
  await h.click('result-menu'); assert.equal(h.ids.get('campaign-progress').textContent, `13 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assert.match(html, /PT03 rapproche les deux marquages, le bordereau et l’analyse/);
  assert.match(html, choice === 'obey' ? /Transférée au dépôt/ : /Transférée en quarantaine/);
  await h.data('view', 'hangar'); assert.equal(h.ids.get('workshop-foundry').hidden, false);
  const official = JSON.stringify(h.snapshot().campaign), stored = h.values.get(CAMPAIGN_SAVE_KEY);
  const fresh = harness(h.values); await fresh.data('chapter', 'MI13'); await fresh.click('campaign-deploy'); await fresh.click('launch');
  assert.equal(fresh.snapshot().campaignReplay, true); fresh.frames(90); await fresh.click('pause-button');
  assert.equal(JSON.stringify(fresh.snapshot().campaign), official); assert.equal(fresh.values.get(CAMPAIGN_SAVE_KEY), stored);
});

await check('MI13 partial transfer stops at its actual position, persists through pause and reload, then resumes via E at the post', async () => {
  const point = rebuiltPoint('MI13', 'transfer'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); await h.key('Space'); h.frames(12);
  const before = h.snapshot().game.foundry.cargo[0];
  await h.key('Space', false); await h.key('KeyQ'); h.frames(90); await h.key('KeyQ', false); h.frames(8);
  const interrupted = h.snapshot().game.foundry.cargo[0];
  assert.equal(interrupted.transfer.working, false); assert.equal(interrupted.transfer.elapsed, before.transfer.elapsed);
  assert.equal(interrupted.x, before.x); assert.equal(interrupted.y, before.y);
  assert.match(h.ids.get('foundry-stage').textContent, /TRANSFERT INTERROMPU/);
  await h.click('pause-button'); const paused = h.snapshot(); h.frames(600); assert.deepEqual(h.snapshot().game, paused.game);
  const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, paused.game);
  const bay = fresh.snapshot().game.foundry.bays.find(b => b.kind === 'quarantine');
  await moveRebuiltThroughUI(fresh, bay.postX - 30); await interactVoiceThroughUI(fresh);
  voiceUIUntil(fresh, s => s.foundry.cargo[0].transferred, 360, 'the preserved partial transfer resumes at its real post');
  assert.equal(fresh.snapshot().game.foundry.cargo[1].transferred, false); assert.equal(fresh.snapshot().game.campaign.cargoTransferred, 1);
  assert.equal(fresh.snapshot().campaignWarning, '');
});

for (const [name, variant, copied] of [
  ['manifest lost before copy', { destroyManifestBeforeCopy: true }, false],
  ['originals lost after copying', { destroyCargoAfterCopy: true }, true],
]) await check(`MI13 ${name} displays and persists the actual source state without fabricating or deleting PT03`, async () => {
  const point = rebuiltPoint('MI13', 'extraction', 'defy', variant), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); h.frames(8); assert.equal(h.snapshot().game.campaign.pt03Acquired, copied);
  assert.match(h.ids.get('foundry-provenance').textContent, copied ? /PT03 CONSERVÉE/ : /SOURCES INSUFFISANTES/);
  const finished = await extractRebuiltThroughUI(h, 'MI13'); assert.equal(finished.campaign.completed.MI13.pt03Acquired, copied);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  const html = h.ids.get('archive-content').innerHTML;
  assert.match(html, copied ? /PT03 rapproche les deux marquages/ : /Les conditions de PT03 ne sont pas réunies/);
  if (!copied) assert.match(html, /Aucun bordereau exploitable n’est conservé/);
  else { assert.match(html, /Détruite/); assert.match(html, /Marquage copié/); }
});

await check('MI13 weapon-lock follows real overheat every frame, vent inhibits firing and unlock occurs strictly below 48 percent', async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(rebuiltPoint('MI13', 'start'))]]));
  await h.click('campaign-resume'); await h.key('Space');
  await h.ids.get('game-canvas').dispatch('pointermove', { clientX: 1400, clientY: 30, pointerType: 'mouse' });
  const fire = h.document.querySelector('[data-hold="fire"]');
  await fire.dispatch('pointerdown', { pointerId: 71, pointerType: 'touch' });
  let overheated = false;
  for (let frame = 0; frame < 1800; frame++) { h.frames(1); if (h.snapshot().game.player.overheated) { overheated = true; break; } }
  assert.equal(overheated, true); assert.match(h.ids.get('weapon-lock').textContent, /ARMEMENT VERROUILLÉ/);
  const blockedShots = h.snapshot().game.stats.shots; h.frames(8); assert.equal(h.snapshot().game.stats.shots, blockedShots);
  await h.key('KeyV'); h.frames(1); assert.equal(h.snapshot().game.player.venting, true);
  let priorHeat = h.snapshot().game.player.heat, unlocked = false;
  for (let frame = 0; frame < 900; frame++) {
    h.frames(1); const p = h.snapshot().game.player;
    if (!p.overheated) { assert.ok(p.heat < 48); assert.ok(priorHeat >= 48); unlocked = true; break; }
    assert.ok(p.heat >= 48); assert.match(h.ids.get('weapon-lock').textContent, /ARMEMENT VERROUILLÉ/); priorHeat = p.heat;
  }
  assert.equal(unlocked, true); assert.equal(h.snapshot().game.stats.shots, blockedShots);
  assert.match(h.ids.get('weapon-lock').textContent, /VENTILATION · TIR SUSPENDU/);
  await h.key('KeyV', false); h.frames(1); assert.match(h.ids.get('weapon-lock').textContent, /ARMEMENT DISPONIBLE/);
  voiceUIUntil(h, s => s.stats.shots > blockedShots, 90, 'firing resumes only after actual thermal release');
  await fire.dispatch('pointerup', { pointerId: 71, pointerType: 'touch' });
  assert.equal(h.snapshot().campaignWarning, '');
});

// MI14 fixtures below are prepared through public controls, then imported through
// the actual application. They do not stand in for an uninterrupted browser run.
const workshopPriorText = readFileSync(resolve(root, 'tests/fixtures/campaign-v13-mi13.json'), 'utf8');
const workshopPoints = new Map();
function workshopPoint(stage, choice = 'defy', variant = {}) {
  const key = JSON.stringify([stage, choice, variant]);
  if (!workshopPoints.has(key)) {
    const started = beginCampaignMission(parseCampaign(workshopPriorText), { missionId: 'MI14', walkerId: 'WK09', difficulty: 'story', seed: 1514 });
    const stops = {
      repair: s => s.workshop.cooler.repair.working && s.workshop.cooler.repair.progress > .3,
      decision: s => s.decision.active,
      extraction: s => s.campaign.reportTransmitted && s.player.x > s.extraction.x - s.extraction.radius - 55,
    };
    pilotMI14(started.game, { choice, ...variant, stopAt: stops[stage] });
    assert.ok(stops[stage](started.game)); assert.equal(started.game.status, 'playing');
    workshopPoints.set(key, checkpointCampaign(started.campaign, started.game, { beforeDecision: stage === 'decision' }));
  }
  return structuredClone(workshopPoints.get(key));
}
await check('MI14 migrates v13, unlocks after the thirteenth report and opens its own instrument', async () => {
  const h = harness(); await importAmbulanceDossier(h, JSON.parse(workshopPriorText));
  assert.equal(h.snapshot().campaign.version, CAMPAIGN_SAVE_VERSION); assert.equal(h.snapshot().campaignWarning, '');
  assert.equal(h.ids.get('campaign-progress').textContent, `13 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  assert.equal(h.ids.get('campaign-order-title').textContent, 'Les mains noires');
  await h.click('campaign-deploy'); assert.match(h.ids.get('briefing-description').textContent, /Demandez le passage/);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().game.missionId, 'MI14'); assert.equal(h.ids.get('atelier-instrument').hidden, false);
  assert.equal(h.ids.get('foundry-instrument').hidden, true); assert.equal(h.ids.get('relay-instrument').hidden, true);
  assert.match(h.ids.get('atelier-people').textContent, /8 \/ 8 EN VIE/);
});
await check('MI14 real pause and reload preserve repair progress and resumed anchoring completes the work', async () => {
  const point = workshopPoint('repair'), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]]));
  await h.click('campaign-resume'); await h.key('Space'); h.frames(12);
  assert.match(h.ids.get('atelier-stage').textContent, /RÉPARATION/);
  await h.click('pause-button'); const before = h.snapshot().game; h.frames(90);
  assert.deepEqual(h.snapshot().game, before);
  const fresh = harness(h.values); await fresh.click('campaign-resume');
  assert.deepEqual(fresh.snapshot().game, before); await fresh.key('Space');
  voiceUIUntil(fresh, s => s.workshop.cooler.repaired, 600, 'MI14 repair completes through resumed key input');
  assert.match(fresh.ids.get('atelier-cooler').textContent, /RÉPARÉ/);
  assert.equal(fresh.snapshot().campaignWarning, '');
});
for (const choice of ['obey', 'defy']) await check(`MI14 ${choice} chooses no instant work, operates the control and persists one result plus all named workers`, async () => {
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(workshopPoint('decision'))]]));
  await h.click('campaign-resume'); h.frames(1); const before = h.snapshot().game;
  await h.data('choice', choice); const chosen = h.snapshot().game;
  assert.equal(chosen.decision.choice, choice); assert.equal(chosen.workshop.control.operated, false);
  assert.deepEqual(chosen.workshop.workers, before.workshop.workers);
  await h.key('Space');
  voiceUIUntil(h, s => s.player.braced && !s.player.move && Math.abs(s.player.speed) < 3 && s.player.feet.every(f => f.contact), 300, 'MI14 all appuis settle before work');
  await interactVoiceThroughUI(h);
  voiceUIUntil(h, s => s.workshop.control.operated, 420, 'five seconds of real UI work operate the control');
  assert.equal(h.snapshot().game.campaign.productionOnline, choice === 'obey');
  await h.key('Space', false); await h.click('pause-button'); await h.click('to-menu');
  await importAmbulanceDossier(h, workshopPoint('extraction', choice)); await h.click('campaign-resume');
  const finished = await extractRebuiltThroughUI(h, 'MI14'), receipt = finished.campaign.completed.MI14;
  assert.equal(receipt.choice, choice); assert.equal(receipt.workersAlive, 8);
  assert.equal(receipt.mechanicsAvailable, choice === 'defy' ? 2 : 0);
  assert.match(h.ids.get('result-stats').innerHTML, /OUVRIERS VIVANTS/);
  await h.click('result-menu'); assert.equal(h.ids.get('campaign-progress').textContent, `14 / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
  await h.data('view', 'archives'); await h.data('archive', 'records');
  const archive = h.ids.get('archive-content').innerHTML;
  for (const person of receipt.roster.workers) assert.ok(archive.includes(person.name));
  assert.match(archive, /avant le recensement connu/);
  await h.data('view', 'hangar'); assert.equal(h.ids.get('workshop-kharon').hidden, false);
  const official = JSON.stringify(h.snapshot().campaign), stored = h.values.get(CAMPAIGN_SAVE_KEY);
  const fresh = harness(h.values); await fresh.data('chapter', 'MI14'); await fresh.click('campaign-deploy'); await fresh.click('launch');
  assert.equal(fresh.snapshot().campaignReplay, true); fresh.frames(90); await fresh.click('pause-button');
  assert.equal(JSON.stringify(fresh.snapshot().campaign), official); assert.equal(fresh.values.get(CAMPAIGN_SAVE_KEY), stored);
});
await check('MI14 original loss after copying and later worker death stay visible in the UI archive', async () => {
  const point = workshopPoint('extraction', 'defy', { destroyLotAfterCopy: true, destroyWorkerAfterCooperation: true });
  const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(point)]])); await h.click('campaign-resume'); h.frames(1);
  assert.match(h.ids.get('atelier-lot').textContent, /RELEVÉ CONSERVÉ · ORIGINAL PERDU/);
  assert.match(h.ids.get('atelier-people').textContent, /7 \/ 8 EN VIE.*1 PERTE/);
  const finished = await extractRebuiltThroughUI(h, 'MI14'); assert.equal(finished.campaign.completed.MI14.mechanicsAvailable, 1);
  await h.click('result-menu'); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /Doria Sen<\/th><td>Mécanicien · atelier local<\/td><td>Perdu/);
  assert.equal(h.snapshot().campaignWarning, '');
});

// Shared sorties: prepared by public commands from the immutable v14 dossier, then played through the real handlers.
const sortieChain = new Map();
function sortieDossier(missionId) { // The dossier in which this mission is the next one.
  if (missionId === 'MI15') return parseCampaign(readFileSync(resolve(root, 'tests/fixtures/campaign-v14-mi14.json'), 'utf8'));
  const previous = SORTIE_IDS[SORTIE_IDS.indexOf(missionId) - 1];
  if (!sortieChain.has(previous)) {
    const started = beginCampaignMission(sortieDossier(previous), { missionId: previous, walkerId: 'WK09', difficulty: 'story', seed: 20 });
    SORTIE_PILOTS[previous](started.game, { choice: 'defy' });
    const result = finishCampaignMission(started.campaign, started.game); assert.equal(result.applied, true, previous);
    sortieChain.set(previous, result.campaign);
  }
  return structuredClone(sortieChain.get(previous));
}
function sortiePoint(missionId, choice, stopAt) {
  const started = beginCampaignMission(sortieDossier(missionId), { missionId, walkerId: 'WK09', difficulty: 'story', seed: 20 });
  SORTIE_PILOTS[missionId](started.game, { choice, stopAt });
  assert.equal(started.game.status, 'playing', `${missionId} prepared point`);
  return checkpointCampaign(started.campaign, started.game);
}
for (const missionId of SORTIE_IDS) {
  const mission = CAMPAIGN_MISSIONS.find(item => item.id === missionId), number = Number(missionId.slice(2));
  await check(`${missionId} opens after the previous report with its briefing and dashboard`, async () => {
    const h = harness(); await importAmbulanceDossier(h, sortieDossier(missionId));
    assert.equal(h.snapshot().campaignWarning, ''); assert.equal(h.ids.get('campaign-progress').textContent, `${number - 1} / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
    assert.equal(h.ids.get('campaign-order-title').textContent, mission.name);
    await h.click('campaign-deploy'); assert.ok(h.ids.get('briefing-description').textContent.length > 120);
    await h.click('launch'); h.frames(2);
    assert.equal(h.snapshot().game.missionId, missionId); assert.equal(h.ids.get('sortie-instrument').hidden, false); assert.equal(h.ids.get('atelier-instrument').hidden, true);
    assert.ok(h.ids.get('sortie-stage').textContent.length > 3); assert.ok(h.ids.get('sortie-line-0').textContent.length > 3);
  });
  await check(`${missionId} pause and reload keep a running work exactly`, async () => {
    const working = s => Object.values(s.sortie.jobs).some(job => job.working && job.progress > .2 && job.progress < .5);
    const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(sortiePoint(missionId, 'defy', working))]]));
    await h.click('campaign-resume'); await h.key('Space'); h.frames(4); assert.match(h.ids.get('sortie-stage').textContent, /\d+ %/);
    await h.click('pause-button'); assert.match(h.ids.get('pause-facts-list').innerHTML, /PT01/); const before = h.snapshot().game; h.frames(60); assert.deepEqual(h.snapshot().game, before);
    const fresh = harness(h.values); await fresh.click('campaign-resume'); assert.deepEqual(fresh.snapshot().game, before); assert.equal(fresh.snapshot().campaignWarning, '');
  });
  if (['MI16', 'MI17'].includes(missionId)) await check(`${missionId} counts the seats asked for, taken and missing before the answer`, async () => {
    const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(sortiePoint(missionId, 'defy', s => s.decision.active))]])); await h.click('campaign-resume'); h.frames(3);
    assert.equal(h.ids.get('decision-dialog').open, true); const said = h.ids.get('decision-body').textContent.match(/Places : (\d+) prises sur (\d+), (\d+) demandées(?: ; il en manque (\d+))?\.$/), g = h.snapshot().game; assert.ok(said, h.ids.get('decision-body').textContent.slice(-160));
    assert.deepEqual([Number(said[1]), Number(said[2])], [g.campaign.slotsUsed, g.campaign.slotsTotal]); assert.ok(Number(said[3]) >= Number(said[1])); assert.equal(Number(said[4] || 0), Math.max(0, Number(said[3]) - Number(said[2])));
  });
  for (const choice of ['obey', 'defy']) await check(`${missionId} ${choice} extracts, files one report and shows it in the hangar and archives`, async () => {
    const h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(sortiePoint(missionId, choice, s => s.campaign.reportTransmitted && s.extraction.active && Math.abs(s.player.x - s.extraction.x) >= s.extraction.radius))]]));
    await h.click('campaign-resume'); const before = h.snapshot(); await h.key('KeyD');
    voiceUIUntil(h, s => s.status === 'won', 2400, `${missionId} extraction through the keydown handler`); await h.key('KeyD', false);
    const finished = h.snapshot().campaign, receipt = finished.completed[missionId], scene = ['MI16', 'MI20', 'MI31', 'MI32'].includes(missionId);
    assert.equal(h.ids.get('scene').hidden, !scene); assert.equal(h.ids.get('result-dialog').open, !scene);
    if (scene) { assert.equal(h.ids.get('scene-text').textContent, receipt[{ MI32: 'tessLine' }[missionId] || 'samiLine']); await h.click('scene-next'); assert.match(h.ids.get('scene-count').textContent, /^2 \//); h.frames(20); await h.key('Escape'); assert.equal(h.ids.get('scene').hidden, true); assert.equal(h.ids.get('result-dialog').open, true); }
    assert.equal(h.snapshot().campaignWarning, ''); assert.equal(receipt.choice, choice); assert.equal(finished.resources.parts, before.campaign.resources.parts + receipt.partsGranted);
    for (const [id, old] of Object.entries(before.campaign.completed)) assert.deepEqual(finished.completed[id], old);
    assert.ok(h.ids.get('result-stats').innerHTML.includes('ILAN / JOURNAL DE BORD'));
    if (missionId === 'MI32') { const shown = h.ids.get('result-stats').innerHTML, sheet = sortieRules('MI32').ui.closing(receipt); assert.equal(h.ids.get('result-title').textContent, sheet.title); for (const row of [...sheet.account.held, ...sheet.account.missing]) assert.ok(shown.includes(row.replaceAll("'", '&#39;')), row); assert.doesNotMatch(shown, /CIBLES|DURÉE|PERTES CIVILES|\d+ *(\/|%)/); await h.data('chapter', 'MI32'); assert.doesNotMatch(h.ids.get('campaign-debrief').innerHTML, /debrief-facts|\d+ %|\d+ \/ \d/); }
    await h.click('result-menu'); assert.equal(h.ids.get('campaign-progress').textContent, `${number} / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`);
    await h.data('view', 'archives'); await h.data('archive', 'records'); assert.ok(h.ids.get('archive-content').innerHTML.includes(`aria-label="${mission.name}"`));
    assert.doesNotMatch(h.ids.get('archive-content').innerHTML, /undefined|NaN|\[object/);
    await h.data('archive', 'facts'); assert.ok(h.ids.get('archive-content').innerHTML.includes(`· ${missionId}</span>`)); assert.doesNotMatch(h.ids.get('archive-content').innerHTML, /undefined|NaN|\[object/);
    await h.data('view', 'hangar'); assert.doesNotMatch(h.ids.get('kit-panel').innerHTML, /undefined|NaN|\[object/); 
    // The panel delegates its clicks; this DOM model does not bubble, so the panel receives the chosen button.
    const press = async (kind, value) => { assert.ok(h.ids.get('kit-panel').innerHTML.includes(`data-kit-${kind}="${value}"`), `${kind} ${value} absent`); await h.ids.get('kit-panel').dispatch('click', { target: { closest: selector => selector === `[data-kit-${kind}]` ? { disabled: false, dataset: { [kind === 'tab' ? 'kitTab' : 'kitPart']: value } } : null } }); };
    await press('part', 'AR02'); await press('tab', 'feet'); await press('part', 'MD01'); await press('tab', 'arm');
    assert.match(h.ids.get('rig-secondary').textContent, /Jumelées/); assert.match(h.ids.get('kit-panel').innerHTML, /<b>2 \/ /);
    assert.match(h.ids.get('ship-road').innerHTML, /CARNET DE ROUTE/); assert.doesNotMatch(h.ids.get('ship-road').innerHTML, /undefined|NaN|\[object/); assert.equal(h.ids.get('workshop-sorties').hidden, false); assert.doesNotMatch(h.ids.get('workshop-sorties').textContent, /undefined|NaN/);
    const official = JSON.stringify(h.snapshot().campaign), fresh = harness(h.values); await fresh.data('chapter', missionId); await fresh.click('campaign-deploy'); await fresh.click('launch');
    assert.equal(fresh.snapshot().campaignReplay, true); fresh.frames(60); assert.equal(fresh.ids.get('kit-status').hidden, false); assert.match(fresh.ids.get('rocket-value').textContent, /CARTOUCHES/); await fresh.click('pause-button'); assert.equal(JSON.stringify(fresh.snapshot().campaign), official);
  });
}

// Contracts: the board opens them from the dossier, the same handlers play them, and the running mission is untouched.
const lateDossier = () => openVoyage(parseCampaign(readFileSync(resolve(root, 'tests/fixtures/campaign-v16-mi32.json'), 'utf8')));
for (const contract of CONTRACTS) await check(`${contract.id} is read on the board, started, paused and left without touching the dossier`, async () => {
  const dossier = lateDossier(), h = harness(); await h.data('view', 'contracts');
  assert.equal(h.ids.get('view-contracts').hidden, false); assert.match(h.ids.get('contract-board').innerHTML, /0 OUVERT /);
  await importAmbulanceDossier(h, dossier); await h.data('view', 'contracts');
  const open = target => target.ids.get('contract-board').dispatch('click', { target: { closest: () => ({ disabled: false, dataset: { contract: contract.id } }) } });
  await open(h); assert.match(h.ids.get('briefing-planet').textContent, /^CONTRAT/); assert.equal(h.ids.get('briefing-title').textContent, contract.name);
  await h.click('launch'); h.frames(2);
  assert.equal(h.snapshot().activeMode, 'contract'); assert.equal(h.snapshot().game.missionId, contract.id); assert.equal(h.ids.get('sortie-instrument').hidden, false);
  await h.click('pause-button'); const before = h.snapshot().game; h.frames(60); assert.deepEqual(h.snapshot().game, before); await h.click('unpause');
  await h.click('pause-button'); await h.click('to-menu'); assert.equal(h.ids.get('view-contracts').hidden, false);
  assert.deepEqual(h.snapshot().campaign, parseCampaign(serializeCampaign(dossier)));
});

await check('CT06 is played to its end from the keyboard, filed once, shown on the board and in the archives, then replayed', async () => {
  const dossier = lateDossier(), h = harness(new Map([[CAMPAIGN_SAVE_KEY, serializeCampaign(dossier)]])), names = ['talk', 'notice', 'decision', 'letters', 'photos', 'map', 'report'];
  const open = target => target.ids.get('contract-board').dispatch('click', { target: { closest: () => ({ disabled: false, dataset: { contract: 'CT06' } }) } });
  await h.data('view', 'contracts'); await open(h); await h.click('launch');
  let held = null; const hold = async key => { if (held === key) return; if (held) await h.key(held, false); held = key; if (key) await h.key(key); };
  for (let step = 0; step < 4000; step++) {
    const g = h.snapshot().game; if (g.status !== 'playing') break;
    if (g.decision.active) { await hold(null); await h.data('choice', 'obey'); continue; }
    const jobs = sortieJobs(g), job = names.map(id => jobs.find(item => item.id === id)).find(Boolean), goal = g.extraction.active ? g.extraction.x : job.x, gap = goal - g.player.x;
    if (g.extraction.active || Math.abs(gap) > 40) await hold(gap > 0 ? 'KeyD' : 'KeyA');
    else { await hold('Space'); if (!jobs.some(item => item.work?.working)) { await h.key('KeyE'); h.frames(2); await h.key('KeyE', false); } }
    h.frames(6);
  }
  await hold(null); h.frames(2);
  const { game, campaign, campaignWarning } = h.snapshot(); assert.equal(game.status, 'won', JSON.stringify(game.campaign)); assert.equal(campaignWarning, '');
  const receipt = campaign.contracts.CT06; assert.equal(receipt.choice, 'obey'); assert.equal(receipt.certifiedEmpty, true);
  assert.equal(campaign.resources.parts, dossier.resources.parts + receipt.partsGranted); assert.deepEqual(campaign.completed, parseCampaign(serializeCampaign(dossier)).completed);
  assert.ok(h.ids.get('result-stats').innerHTML.includes('ILAN / JOURNAL DE BORD')); await h.click('result-menu');
  assert.match(h.ids.get('contract-board').innerHTML, /1 REMPLI /); await h.data('view', 'archives'); await h.data('archive', 'records');
  assert.match(h.ids.get('archive-content').innerHTML, /CONTRAT \/ CT06/); assert.doesNotMatch(h.ids.get('archive-content').innerHTML, /undefined|NaN|\[object/);
  const official = JSON.stringify(h.snapshot().campaign), fresh = harness(h.values); await fresh.data('view', 'contracts'); await open(fresh); await fresh.click('launch');
  assert.equal(fresh.snapshot().campaignReplay, true); fresh.frames(60); await fresh.click('pause-button'); await fresh.click('to-menu'); assert.equal(JSON.stringify(fresh.snapshot().campaign), official);
});

console.log(`UI STATE INTEGRATION PASSED: ${checks} flows against the actual offline application script in a modeled DOM.`);
console.log('LIMIT: no browser, CSS layout, native focus/dialog behavior, real download, audio or physical touch validation.');
