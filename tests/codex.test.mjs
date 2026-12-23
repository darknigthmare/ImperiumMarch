import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCampaign, parseCampaign } from '../src/campaign.mjs';
import { CODEX_GROUPS, CODEX_IDS, codexOf, renderCodex } from '../src/codex.mjs';
const bible = JSON.parse(readFileSync(new URL('../data/bible.json', import.meta.url), 'utf8')), rows = name => bible.sheets.find(s => s.name === name).rows;
const full = () => parseCampaign(readFileSync(new URL('./fixtures/campaign-v16-mi32.json', import.meta.url), 'utf8'));
const upTo = last => { const c = full(); for (const id of Object.keys(c.completed)) if (id > last) delete c.completed[id]; return c; };
const groups = Object.keys(CODEX_GROUPS), open = c => groups.flatMap(g => codexOf(c, g).open);

test('every person and every document of the chronicle has one sheet aboard, and only those', () => {
  assert.equal(new Set(CODEX_IDS).size, CODEX_IDS.length);
  assert.deepEqual(CODEX_IDS.filter(id => id.startsWith('PN')).sort(), rows('Personnages').map(r => r.id).sort());
  assert.deepEqual(CODEX_IDS.filter(id => id.startsWith('NA')).sort(), rows('Narration').map(r => r.id).filter(id => Number(id.slice(2)) >= 99).sort());
});

test('a new dossier has an empty library that names nothing in advance', () => {
  const c = createCampaign();
  assert.equal(open(c).length, 0);
  for (const g of groups) { const html = renderCodex(c, g); assert.doesNotMatch(html, /codex-card|Norn|PALINODE|undefined/); }
});

test('sheets open with reports, never close again, and are all readable at the end', () => {
  let before = 0; const c = full();
  for (const last of Object.keys(c.completed).sort()) { const count = open(upTo(last)).length; assert.ok(count >= before, last); before = count; }
  assert.equal(before, CODEX_IDS.length);
  assert.doesNotMatch(JSON.stringify(open(upTo('MI25'))), /PALINODE|Nell Ash|Gan Vey/);
  for (const g of groups) assert.doesNotMatch(renderCodex(c, g), /undefined|NaN|\bnull\b|\[object/);
});

test('a person keeps the end the reports gave them, and a lost voice is never quoted', () => {
  const c = full(), person = (campaign, id) => codexOf(campaign, 'people').open.find(e => e.id === id);
  assert.match(person(c, 'PN21').state[0], /Vivante/); assert.match(person(c, 'PN03').state[0], /annulé/);
  c.completed.MI22.tavaAlive = false; c.completed.MI22.te04Acquired = false; c.completed.MI31.holt = 'down'; c.crew.jun = { ...c.crew.jun, alive: false };
  assert.match(person(c, 'PN21').state[0], /Morte/); assert.match(person(c, 'PN03').state[0], /au sol/); assert.match(person(c, 'PN26').state[0], /Mort/);
  assert.equal(codexOf(c, 'voices').open.some(e => e.id === 'NA119'), false); assert.equal(codexOf(c, 'voices').closed, 1);
});

test('Mara keeps the count of the people lost in Nacre, not of the favours done', () => {
  const c = full(), mara = () => codexOf(c, 'people').open.find(e => e.id === 'PN07').state[0]; assert.match(mara(), /^Partie avec les patients\. Aucun nom barré/);
  c.completed.MI07.vehicleSeized = true; assert.match(mara(), /fourrière/); c.completed.MI07.patientsLost = 1; assert.match(mara(), /1 nom barré\./); c.completed.MI06.residentsLost = 4; assert.match(mara(), /5 noms barrés/);
});

test('reading the library changes nothing in the dossier', () => { const c = full(), copy = JSON.stringify(c); for (const g of groups) renderCodex(c, g); assert.equal(JSON.stringify(c), copy); });
