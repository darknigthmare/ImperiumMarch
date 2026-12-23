import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCampaign, parseCampaign } from '../src/campaign.mjs';
import { POWER_IDS, powersOf, worldsOf, renderPowers, renderWorlds } from '../src/powers.mjs';
const bible = JSON.parse(readFileSync(new URL('../data/bible.json', import.meta.url), 'utf8')), rows = name => bible.sheets.find(s => s.name === name).rows;
const full = () => parseCampaign(readFileSync(new URL('./fixtures/campaign-v16-mi32.json', import.meta.url), 'utf8'));
const upTo = last => { const c = full(); for (const id of Object.keys(c.completed)) if (id > last) delete c.completed[id]; return c; };
const power = (c, id) => powersOf(c).find(p => p.id === id), bad = /undefined|NaN|\bnull\b|\[object/;

test('every power and every world of the bible has its sheet, its name and its emblem', () => {
  assert.deepEqual([...POWER_IDS], rows('Factions').map(r => r.id)); assert.deepEqual(worldsOf(full()).map(w => w.id), rows('Planètes').map(r => r.id));
  for (const p of powersOf(full())) { assert.equal(p.name, rows('Factions').find(r => r.id === p.id).name); assert.ok(existsSync(fileURLToPath(p.emblem)), p.id); }
});

test('a new pilot sees the nine entries of the first map, one of them blank, and nobody has judged them yet', () => {
  const c = createCampaign(), html = renderPowers(c);
  assert.equal(powersOf(c).filter(p => !p.closed).length, 8); assert.doesNotMatch(html, /Directoire|Recomptes|Tisserands|Veilleurs de Sereis/); assert.doesNotMatch(html + renderWorlds(c), bad);
  assert.equal(power(c, 'FA01').standing[0], 'orders'); assert.equal(powersOf(c).filter(p => p.standing?.[0] === 'unmet').length, 7);
});

test('each line reads a field its report really has, whatever that report says', () => {
  const strict = c => ({ ...c, completed: Object.fromEntries(Object.entries(c.completed).map(([id, r]) => [id, new Proxy(r, { get(t, k) { assert.ok(typeof k === 'symbol' || k in t, `${id} has no ${String(k)}`); return t[k]; } })])) });
  const c = full(); assert.doesNotMatch(renderPowers(strict(c)) + renderWorlds(strict(c)), bad);
  for (const [id, report] of Object.entries(c.completed)) for (const [key, value] of Object.entries(report)) {
    const other = typeof value === 'boolean' ? !value : typeof value === 'number' ? 0 : typeof value === 'string' ? 'autre' : Array.isArray(value) ? [] : null; if (other === null) continue;
    const changed = full(); changed.completed[id][key] = other; assert.doesNotMatch(renderPowers(changed) + renderWorlds(changed), bad, `${id} ${key}`);
  }
});

test('standings follow the reports, in both directions', () => {
  assert.equal(power(upTo('MI15'), 'FA01').standing[0], 'orders'); assert.equal(power(upTo('MI16'), 'FA01').standing[0], 'against');
  assert.equal(power(upTo('MI22'), 'FA05').standing[0], 'open'); assert.equal(power(upTo('MI23'), 'FA05').standing[0], 'with');
  const c = full(); c.completed.MI23.pact = 'broken'; c.completed.MI22.copiesWithoutConsent = 2; c.completed.MI27.accordKept = false; c.completed.MI31.cohort = 'active';
  assert.equal(power(c, 'FA05').standing[0], 'wary'); assert.equal(power(c, 'FA12').standing[0], 'against'); assert.equal(power(c, 'FA06').standing[0], 'wary'); assert.equal(power(c, 'FA09').standing[0], 'against');
  assert.ok(!power(c, 'FA06').effect, 'nobody hosts for a broken word'); assert.ok(power(full(), 'FA06').effect);
});

test('a world counts what was really done there, and reading changes nothing', () => {
  const c = upTo('MI18'), copy = JSON.stringify(c), sereis = worldsOf(c).find(w => w.id === 'PL05');
  assert.deepEqual([sereis.visits, sereis.total], [2, 4]); assert.ok(sereis.season); assert.equal(worldsOf(c).find(w => w.id === 'PL08').visits, 0);
  renderPowers(c); renderWorlds(c); assert.equal(JSON.stringify(c), copy);
});
