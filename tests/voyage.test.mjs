import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPAIGN_MISSIONS, PLAYABLE_WALKERS } from '../src/content.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { createGame, updateGame, CONTRACT_IDS, SORTIE_IDS } from '../src/simulation.mjs';
import { createCampaign, parseCampaign, serializeCampaign, beginCampaignMission, beginContract, finishContract, serviceCampaignWalker, patchCampaignWalker, checkpointCampaign } from '../src/campaign.mjs';
import { factsOf } from '../src/facts.mjs';
import { advanceHere, takeAdvance, settleDebt, debtsOf, salvageLots, landing, CONTRACT_DAYS, SEASONS, STORE_LIMIT, openVoyage, voyageWindow, contractStanding, buyStore, salvage, entrust, seatsOf, aboard, hostHere, seasonAt, missionSeason, storePrice } from '../src/voyage.mjs';
import { shipLedger } from '../src/sorties/ledger.mjs';
import { sortieRules } from '../src/sorties/engine.mjs';
import { CONTRACT_PILOTS } from './helpers/contract-pilots.mjs';

const full = parseCampaign(readFileSync(new URL('./fixtures/campaign-v16-mi32.json', import.meta.url), 'utf8')), ids = CAMPAIGN_MISSIONS.map(m => m.id);
/** Only what the road reads: the reports up to `id`, as the full dossier left them. */
function sketch(id, extra = {}) {
  const c = structuredClone(full); c.completed = Object.fromEntries(ids.slice(0, ids.indexOf(id) + 1).map(key => [key, c.completed[key]]));
  const ledger = shipLedger(c.completed, SORTIE_IDS); c.ship.cargo = ledger.cargo; c.authority.defected = c.depots.sealed = ledger.defected;
  return { ...openVoyage(c), ...extra, voyage: { ...openVoyage(c).voyage, since: 0 } };
}
const ok = result => { assert.equal(result.ok, true, result.message); return result.campaign; };

test('every contract fits a window of its world, and a careful captain can file them all', () => {
  const planned = [];
  for (const id of ids.slice(0, -1)) {
    const window = voyageWindow(sketch(id)); let left = window.ground;
    for (const c of CONTRACTS.filter(c => !c.trial && c.planetId === window.planetId && !planned.includes(c.id) && ids.indexOf(sortieRules(c.id).after) <= ids.indexOf(id))) if (CONTRACT_DAYS[c.id] <= left) { left -= CONTRACT_DAYS[c.id]; planned.push(c.id); }
  }
  assert.deepEqual(planned.sort(), CONTRACT_IDS.filter(id => !CONTRACTS.find(c => c.id === id).trial).sort());
});

test('a contract opens, waits for the next stop, then closes when the ship leaves', () => {
  assert.equal(contractStanding(sketch('MI01'), 'CT01').state, 'open'); assert.equal(contractStanding(sketch('MI01'), 'CT02').state, 'locked');
  let c = sketch('MI05'); assert.equal(contractStanding(c, 'CT04').state, 'open');
  c = ok(salvage(c)); assert.equal(contractStanding(c, 'CT04').state, 'wait'); assert.match(beginContract(openVoyage(full), { missionId: 'CT04' }).message, /./);
  assert.equal(contractStanding(sketch('MI04'), 'CT01').state, 'closed'); assert.equal(contractStanding(sketch('MI09'), 'CT04').state, 'closed');
  for (const trial of CONTRACTS.filter(item => item.trial)) assert.equal(contractStanding(sketch('MI32'), trial.id).state, 'open');
});
test('an older dossier opens its logbook without losing a contract or a value', () => {
  const opened = openVoyage(full); assert.equal(parseCampaign(serializeCampaign(opened)).voyage.since, 32);
  for (const id of CONTRACT_IDS) assert.equal(contractStanding(opened, id).state, full.contracts[id] ? 'done' : 'open');
  const { voyage, ...rest } = opened; assert.deepEqual(rest, full); assert.equal(openVoyage(opened), opened);
});
test('a dated contract is filed on its day, once, and cannot be forged onto another', () => {
  const base = openVoyage(createCampaign()); assert.equal(voyageWindow(base), null);
  const closed = { ...openVoyage(full), voyage: { ...openVoyage(full).voyage, since: 0 }, contracts: {} };
  const late = beginContract(closed, { missionId: 'CT01', walkerId: 'WK09', difficulty: 'story', seed: 9 }); assert.equal(late.ok, true); assert.equal(late.replay, true); assert.match(late.message, /rien ne sera classé/);
  CONTRACT_PILOTS.CT01(late.game, {}); const filed = finishContract(closed, late.game); assert.equal(filed.applied, false); assert.deepEqual(filed.campaign.contracts, {});
  const early = parseCampaign(readFileSync(new URL('./fixtures/campaign-v15-mi15.json', import.meta.url), 'utf8')), live = openVoyage(early); live.voyage.since = 0;
  const started = beginContract(live, { missionId: 'CT08', walkerId: 'WK09', difficulty: 'story', seed: 9, grounds: true }); assert.equal(started.ok, true, started.message); assert.equal(started.game.season, 'furnace');
  CONTRACT_PILOTS.CT08(started.game, {}); const done = finishContract(live, started.game); assert.equal(done.applied, true, done.message);
  assert.deepEqual(done.campaign.voyage.stops, [{ after: 'MI15', kind: 'contract', ref: 'CT08', days: 5 }]); assert.equal(voyageWindow(done.campaign).groundLeft, 8);
  const forge = edit => { const next = JSON.parse(serializeCampaign(done.campaign)); edit(next); return () => parseCampaign(JSON.stringify(next)); };
  assert.throws(forge(c => { c.voyage.stops = []; }), /date du contrat/); assert.throws(forge(c => { c.voyage.stops[0].days = 1; })); assert.throws(forge(c => { c.voyage.stops[0].after = 'MI14'; }));
  assert.throws(forge(c => { c.voyage.stops.push({ after: 'MI15', kind: 'salvage', ref: null, days: 3 }, { after: 'MI15', kind: 'salvage', ref: null, days: 3 }, { after: 'MI15', kind: 'salvage', ref: null, days: 3 }); }), /départ|deux fois/);
  assert.throws(forge(c => { c.voyage.stores.ammo = STORE_LIMIT + 1; })); assert.throws(forge(c => { c.voyage.entrusted.push({ ref: 'proof:pt01', to: 'kharon', after: 'MI15' }); })); assert.throws(forge(c => { c.voyage.loaded.kit = 1; }));
});
test('seats are finite: crates take them, a friend on the quay gives them back', () => {
  let c = sketch('MI16'); c.resources.parts = 40; const start = seatsOf(c); assert.ok(start > 0 && start <= 16);
  while (seatsOf(c) < 16 && c.voyage.stores.ammo + c.voyage.stores.kit < 6) c = ok(buyStore(c, c.voyage.stores.ammo < 3 ? 'ammo' : 'kit'));
  const packed = structuredClone(c); packed.voyage.stores = { ammo: 0, kit: 0 }; packed.ship.cargo.push({ id: 'x', kind: 'person', ref: 'x', name: 'x', slots: 16 - seatsOf(packed), since: 'MI16' }); assert.match(buyStore(packed, 'kit').message, /pleine/);
  { assert.ok(hostHere(c)); const before = seatsOf(c), entry = aboard(c)[0], next = ok(entrust(c, entry.id)); assert.equal(seatsOf(next), before - entry.slots); assert.equal(voyageWindow(next).groundLeft, voyageWindow(c).groundLeft - 1); assert.equal(entrust(next, entry.id).ok, false); }
  assert.equal(entrust(sketch('MI17'), 'nobody').ok, false);
});
test('crates leave with the walker, survive a restart, and are never doubled', () => {
  let c = openVoyage(createCampaign()); assert.equal(storePrice(c), 1); c = ok(buyStore(ok(buyStore(c, 'ammo')), 'kit')); assert.equal(c.resources.parts, 4);
  const plain = beginCampaignMission(openVoyage(createCampaign()), { missionId: 'MI01', walkerId: 'WK01', seed: 4 }).game, first = beginCampaignMission(c, { missionId: 'MI01', walkerId: 'WK01', seed: 4 });
  assert.equal(first.game.player.reserveAmmo, plain.player.reserveAmmo + 3 * plain.player.maxAmmo); assert.equal(first.game.player.radiator.repairKits, 3); assert.deepEqual(first.campaign.voyage.stores, { ammo: 0, kit: 0 });
  const saved = parseCampaign(serializeCampaign(checkpointCampaign(first.campaign, first.game))); assert.equal(buyStore(saved, 'kit').ok, false);
  const again = beginCampaignMission(saved, { missionId: 'MI01', walkerId: 'WK01', seed: 4, restart: true }); assert.deepEqual(again.game.stores, { ammo: 1, kit: 1 }); assert.equal(again.campaign.resources.parts, 4);
  assert.equal(beginCampaignMission(again.campaign, { missionId: 'MI01', walkerId: 'WK01', replay: true }).game.stores, undefined);
  const forged = JSON.parse(serializeCampaign(first.campaign)); forged.checkpoint.player.radiator.maxRepairKits = 9; assert.throws(() => parseCampaign(JSON.stringify(forged)));
});
test('the yard counts its days, and a broken walker always leaves standing', () => {
  const wreck = parseCampaign(readFileSync(new URL('./fixtures/campaign-v15-mi15.json', import.meta.url), 'utf8')), open = openVoyage(wreck);
  open.fleet.WK01 = { hull: 1, feet: [1, 1], radiator: 1 }; open.fleet.WK05.hull = 1; open.resources.parts = 0;
  assert.equal(serviceCampaignWalker(open, 'WK01').ok, false); let now = ok(patchCampaignWalker(open, 'WK01')); assert.ok(now.fleet.WK01.hull >= PLAYABLE_WALKERS[0].hull / 2); assert.equal(voyageWindow(now).yardLeft, 12); assert.equal(patchCampaignWalker(now, 'WK01').ok, false);
  now.resources.parts = 6; now = ok(serviceCampaignWalker(now, 'WK05')); assert.equal(voyageWindow(now).yardLeft, 11);
  for (let i = 0; i < 25; i++) { const next = structuredClone(now); next.voyage.stops = []; next.fleet.WK05.hull = 1; next.resources.parts = 6; now = ok(serviceCampaignWalker(next, 'WK05')); } assert.equal(now.maintenanceLog.length, 20);
  now.voyage.stops = Array.from({ length: 13 }, () => ({ after: 'MI15', kind: 'repair', ref: 'WK05', days: 1 })); now.fleet.WK05.hull = 1; now.resources.parts = 6; assert.match(serviceCampaignWalker(now, 'WK05').message, /aucun jour/);
});
test('a season announced is a season simulated', () => {
  for (const [id, season] of Object.entries(SEASONS)) { assert.equal(seasonAt(season.planetId, season.from - 1), null); assert.equal(seasonAt(season.planetId, season.from), id); assert.ok(ids.some(m => missionSeason(m) === id)); }
  const run = season => { const s = createGame({ missionId: 'MI17', walkerId: 'WK01', season, campaignContext: { completed: full.completed } }); s.player.heat = 80; for (let i = 0; i < 90; i++) updateGame(s, 1 / 60, { move: 1 }); return s; };
  const plain = run(), thaw = run('thaw'); assert.equal(run('harvest').season, undefined); assert.ok(thaw.player.heat < plain.player.heat); assert.ok(thaw.player.x <= plain.player.x);
});
const read = c => parseCampaign(serializeCampaign(c)), forge = (c, edit) => { const next = JSON.parse(serializeCampaign(c)); edit(next); return () => parseCampaign(JSON.stringify(next)); };
const upTo = id => { const c = sketch(id); c.voyage.since = 0; return c; };

test('an advance names its surety first, is due before the ship leaves, and is never forgotten', () => {
  let c = upTo('MI09'); c.resources.parts = 1; const offer = advanceHere(c); assert.match(offer.surety, /récolte/);
  c = ok(takeAdvance(c)); assert.equal(c.resources.parts, 4); assert.equal(advanceHere(c), null); assert.equal(takeAdvance(c).ok, false); assert.equal(debtsOf(c)[0].state, 'open');
  const paid = ok(settleDebt(c, 'paid')); assert.equal(paid.resources.parts, 0); assert.equal(debtsOf(paid)[0].state, 'paid'); assert.equal(settleDebt(paid, 'paid').ok, false);
  assert.equal(settleDebt(c, 'contested').ok, false, 'no document yet');
  const later = upTo('MI10'); later.voyage = structuredClone(c.voyage); const free = ok(settleDebt(later, 'contested')); assert.equal(voyageWindow(free).used, 1); assert.equal(free.resources.parts, later.resources.parts);
  const gone = upTo('MI13'); gone.voyage = structuredClone(c.voyage); assert.equal(debtsOf(gone)[0].state, 'called'); assert.equal(settleDebt(gone, 'paid').ok, false);
});

test('whoever paid for your parts remembers: fewer of them after the break, and no host on that world', () => {
  const taken = ok(takeAdvance(upTo('MI14'))), broken = upTo('MI16'); assert.ok(hostHere(broken)); assert.equal(salvageLots(broken), 2);
  broken.voyage = structuredClone(taken.voyage); assert.equal(hostHere(broken), null); assert.equal(salvageLots(broken), 1); assert.equal(advanceHere(broken), null);
  const sereis = upTo('MI17'); sereis.voyage = structuredClone(taken.voyage); const before = sereis.resources.parts, found = ok(salvage(sereis)); assert.equal(found.resources.parts, before + 1); assert.equal(found.voyage.stops.at(-1).ref, 'wary');
  sereis.voyage.debts[0] = { after: 'MI14', settled: 'paid', at: 'MI15' }; assert.equal(salvageLots(sereis), 2);
});

test('a title decides how someone lands', () => {
  const person = { kind: 'person' }, box = { kind: 'evidence' };
  assert.deepEqual(landing({ MI16: { columnCopied: true } }, person), { days: 1, parts: 0, why: '' });
  assert.equal(landing({ MI16: { columnCopied: false } }, person).days, 2); assert.equal(landing({ MI16: { columnCopied: false } }, box).days, 1);
  assert.equal(landing({ MI16: { columnCopied: false }, MI30: { wall: 'copied' } }, person).days, 1); assert.equal(landing({ MI30: { wall: 'destroyed' } }, person).parts, 1);
});

test('debts are saved, and a forged settlement is refused', () => {
  const early = openVoyage(parseCampaign(readFileSync(new URL('./fixtures/campaign-v15-mi15.json', import.meta.url), 'utf8'))); early.voyage.since = 0;
  const taken = read(ok(takeAdvance(early))), over = read(ok(settleDebt(taken, 'contested'))); assert.equal(debtsOf(over)[0].state, 'contested');
  assert.throws(forge(taken, c => { c.voyage.debts.push({ ...c.voyage.debts[0] }); })); assert.throws(forge(taken, c => { Object.assign(c.voyage.debts[0], { settled: 'contested', at: 'MI15' }); }));
  assert.throws(forge(taken, c => { Object.assign(c.voyage.debts[0], { settled: 'paid', at: 'MI04' }); })); assert.throws(forge(over, c => { c.voyage.debts[0].settled = null; c.voyage.debts[0].at = null; }));
});

test('the log keeps a dictated sentence apart from a confession and from a testimony', () => {
  const facts = factsOf(full).filter(f => f.report === 'MI20'); assert.equal(facts.filter(f => f.kind === 'confirmed').length, 1);
  assert.match(facts.find(f => f.kind === 'confirmed').text, /ni un aveu, ni un témoignage/);
});
