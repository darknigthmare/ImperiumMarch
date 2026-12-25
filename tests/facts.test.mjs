import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { parseCampaign, serializeCampaign, createCampaign } from '../src/campaign.mjs';
import { askCrew, factsOf, renderFacts, FACT_KINDS } from '../src/facts.mjs';
import { MONTHS, LINKS, dayOf, formatDay, missionDay, missionDate, missionTransit, transitDays } from '../src/calendar.mjs';

const load = name => parseCampaign(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const full = load('campaign-v16-mi32.json');
const withReport = (id, changes) => ({ ...full, completed: { ...full.completed, [id]: { ...full.completed[id], ...changes } } });
const titles = (campaign, id) => factsOf(campaign).filter(fact => fact.report === id).map(fact => [fact.kind, fact.title]);

test('every entry carries its place, date, source and state, and no two entries are merged', () => {
  const facts = factsOf(full);
  assert.ok(facts.length > 60);
  assert.equal(new Set(facts.map(fact => fact.id)).size, facts.length);
  for (const fact of facts) {
    for (const key of ['id', 'report', 'place', 'date', 'title', 'source', 'text']) assert.ok(typeof fact[key] === 'string' && fact[key] && !/\b(undefined|NaN|null)\b/.test(fact[key]), `${fact.id} ${key}`);
    assert.ok(FACT_KINDS[fact.kind], fact.id);
  }
  assert.ok(facts.some(fact => fact.kind === 'rumour'));
  for (const id of Object.keys(full.completed)) assert.ok(facts.some(fact => fact.report === id), `${id} leaves nothing`);
});
test('a source destroyed before reading leaves only a loss; destroyed after the copy, the copy stays', () => {
  const before = titles(withReport('MI04', { logRecovered: false, technicalEvidence: false, maintenanceIntact: false }), 'MI04');
  assert.ok(before.some(([kind, title]) => kind === 'lost' && title === 'Journal de maintenance'));
  assert.ok(!before.some(([, title]) => title.startsWith('PT01')) && !before.some(([kind]) => kind === 'copy'));
  const after = titles(withReport('MI04', { maintenanceIntact: false }), 'MI04');
  assert.ok(after.some(([kind, title]) => kind === 'copy' && title.startsWith('PT01')));
  assert.ok(after.some(([kind, title]) => kind === 'seen' && title === 'Original de PT01 détruit'));
});
test('PT03 says plainly when PT01 is missing, and an unheard witness says nothing', () => {
  const text = factsOf(withReport('MI13', { pt01CrossReferenced: false })).find(fact => fact.title.startsWith('PT03')).text;
  assert.match(text, /PT01 manque/);
  assert.ok(!titles(withReport('MI15', { te02Recorded: false }), 'MI15').some(([, title]) => title.startsWith('TE02')));
});
test('reading the log changes nothing, and an export gives the same log', () => {
  const before = serializeCampaign(full), html = renderFacts(full);
  factsOf(full);
  assert.equal(serializeCampaign(full), before);
  assert.equal(renderFacts(parseCampaign(before)), html);
  assert.deepEqual(full.journal, []);
});
test('an empty dossier knows nothing', () => {
  assert.deepEqual(factsOf(createCampaign()), []);
  assert.match(renderFacts(createCampaign()), /Aucun rapport classé/);
});
test('contracts follow the campaign in the order they were filled', () => {
  const receipt = () => ({ missionName: 'Contrat', journalCopied: true, registersKept: 3, originalsLeft: true });
  const make = ids => ({ ...full, contracts: Object.fromEntries(ids.map(id => [id, receipt(id)])) });
  const read = ids => factsOf(make(ids)).filter(fact => fact.report.startsWith('CT'));
  const one = read(['CT09', 'CT16']), two = read(['CT16', 'CT09']);
  assert.deepEqual(one.map(fact => fact.report), ['CT09', 'CT16']); assert.deepEqual(two.map(fact => fact.report), ['CT16', 'CT09']);
  assert.deepEqual([...one].sort((a, b) => a.id < b.id ? -1 : 1), [...two].sort((a, b) => a.id < b.id ? -1 : 1));
});
test('ten months of 36 days and five days of relève make 365; an impossible date is refused', () => {
  assert.equal(dayOf(36, 'Compte'), 108); assert.equal(formatDay(108), '36 Compte EC 61'); assert.equal(formatDay(109), '1 Poids EC 61');
  assert.equal(dayOf(5, null), 365); assert.equal(formatDay(361), '1er jour de relève EC 61'); assert.equal(formatDay(1, 62), '1 Semaille EC 62');
  for (const bad of [() => dayOf(37, 'Compte'), () => dayOf(0, 'Semaille'), () => dayOf(6, null), () => dayOf(1, 'Mars'), () => formatDay(366), () => formatDay(0)]) assert.throws(bad, RangeError);
  for (let day = 1; day <= 360; day++) { const [d, m] = formatDay(day).split(' '); assert.equal(dayOf(Number(d), m), day); }
  assert.equal(MONTHS.length, 10);
});
test('mission dates grow, leave room for the Line, and keep the act boundaries', () => {
  const ids = CAMPAIGN_MISSIONS.map(item => item.id);
  ids.slice(1).forEach((id, i) => assert.ok(missionDay(id) - missionDay(ids[i]) >= Math.max(1, missionTransit(id, CAMPAIGN_MISSIONS)), `${ids[i]} to ${id}`));
  const bounds = { MI01: '12 Compte', MI08: '4 Poids', MI16: '9 Cendre', MI24: '3 Sel', MI32: '21 Fonte' };
  for (const [id, day] of Object.entries(bounds)) assert.equal(missionDate(id), `${day} EC 61`);
});
test('the ring counts 84 days and a longer way passes through Orthe', () => {
  assert.equal(LINKS.reduce((n, link) => n + link[2], 0), 84);
  assert.equal(transitDays('PL01', 'PL08'), 11); assert.equal(transitDays('PL06', 'PL07'), 16); assert.equal(transitDays('PL02', 'PL01'), 9);
  assert.throws(() => transitDays('PL01', 'PL09'), RangeError);
  assert.equal(CAMPAIGN_MISSIONS.reduce((n, item) => n + missionTransit(item.id, CAMPAIGN_MISSIONS), 0), 81);
});

test('QA240: only someone who was there cites a fact, with its source; the others say so, and learning it later changes nothing', () => {
  const facts = factsOf(full), early = facts.find(fact => fact.title.startsWith('PT01')), late = facts.find(fact => fact.report === 'MI24'), ask = (fact, id, campaign = full) => askCrew(campaign, fact).find(item => item.id === id);
  for (const id of ['tess', 'sami', 'ilan']) assert.ok(ask(early, id).witness && ask(early, id).text.includes(early.text) && ask(early, id).text.includes(early.source));
  for (const id of ['jun', 'milo', 'kader', 'hela']) { if (!ask(early, id)) { assert.equal(full.crew[id].alive, false); continue; } assert.equal(ask(early, id).witness, false); assert.ok(!ask(early, id).text.includes(early.text) && !ask(early, id).text.includes(early.source)); assert.equal(ask(late, id).witness, true); }
  const before = { ...full, completed: Object.fromEntries(Object.entries(full.completed).filter(([id]) => id < 'MI05')) }; assert.deepEqual(askCrew(before, early).map(item => item.id), ['tess', 'sami', 'ilan'], 'nobody not yet met is asked');
  const mourning = { ...full, crew: { ...full.crew, jun: { ...full.crew.jun, alive: false } } }; assert.equal(ask(late, 'jun', mourning), undefined);
  for (const fact of facts) for (const item of askCrew(full, fact)) assert.doesNotMatch(item.text, /undefined|null/);
  const html = renderFacts(full); assert.match(html, /Demander à l’équipage/); assert.match(html, /class="absent"/);
});
