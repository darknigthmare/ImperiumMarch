/** Criteria of the bible's QA sheet that a program can really carry out. One test names the criteria it executes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { beginCampaignMission, checkpointCampaign, finishCampaignMission, parseCampaign, serializeCampaign, restoreCampaignGame } from '../src/campaign.mjs';
import { factsOf } from '../src/facts.mjs';
import { missionDate, missionDay, missionTransit, transitDays, dayOf, formatDay, YEAR_DAYS } from '../src/calendar.mjs';
import { missionSeason, SEASONS } from '../src/voyage.mjs';
import { ENDINGS, dossierOf, endingAccount, endingAxes, endingId, epilogues } from '../src/sorties/endings.mjs';
import { freeSlots, sortieSlots, sortieInteraction } from '../src/sorties/engine.mjs';
import { seatsUsed } from '../src/sorties/ledger.mjs';
import { pilotMI16 } from './helpers/mi16-driver.mjs';
import { campaignBefore, playInCampaign } from './helpers/sortie-campaign.mjs';

const read = name => parseCampaign(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')), full = () => read('campaign-v16-mi32.json');
const all = { proofs: { pt01: true, pt02: true, pt03: true, te01: true, pt04: true }, guests: [{ id: 'aline', name: 'Aline Serrat', slots: 1 }] };
const quay = (options = {}, deployment = {}) => pilotMI16(createGame({ missionId: 'MI16', walkerId: 'WK09', difficulty: 'story', seed: 16, campaignContext: all, ...deployment }), options);
const LAST = { deposits: 3, nell: true, erased: false, network: true, evacuated: 900 };

test('QA232 QA233 QA234: thirty-two dates that only go forward, a year of 365 days, a ring of 84', () => {
  const days = CAMPAIGN_MISSIONS.map(m => missionDay(m.id)); assert.equal(new Set(days).size, 32); assert.ok(days.every((d, i) => !i || d > days[i - 1]));
  assert.equal(missionDate('MI01'), '12 Compte EC 61'); assert.equal(missionDate('MI32'), '21 Fonte EC 61');
  const acts = CAMPAIGN_MISSIONS.map(m => m.act); assert.ok(acts.every((act, i) => acts.lastIndexOf(act) - acts.indexOf(act) + 1 === acts.filter(a => a === act).length && i >= acts.indexOf(act)));
  assert.equal(CAMPAIGN_MISSIONS.reduce((n, m) => n + missionTransit(m.id, CAMPAIGN_MISSIONS), 0), 81);
  assert.equal(dayOf(36, 'Compte'), 108); assert.equal(dayOf(5, null), YEAR_DAYS); assert.match(formatDay(YEAR_DAYS), /relève/); assert.equal(formatDay(1, 62), '1 Semaille EC 62');
  for (const bad of [() => dayOf(37, 'Compte'), () => dayOf(0, 'Semaille'), () => dayOf(6, null), () => formatDay(366)]) assert.throws(bad, RangeError);
  assert.equal(transitDays('PL01', 'PL08'), 11); assert.ok(transitDays('PL03', 'PL05') >= 6);
});
test('QA235: a season is met on its dates and on its world only', () => {
  for (const m of CAMPAIGN_MISSIONS) { const id = missionSeason(m.id), day = missionDay(m.id); if (id) assert.ok(SEASONS[id].planetId === m.planetId && day >= SEASONS[id].from && day <= SEASONS[id].to, m.id); else assert.ok(Object.values(SEASONS).every(s => s.planetId !== m.planetId || day < s.from || day > s.to), m.id); }
  for (const planet of ['PL02', 'PL04', 'PL05', 'PL07']) assert.ok(CAMPAIGN_MISSIONS.some(m => m.planetId === planet && missionSeason(m.id)), planet);
});
test('QA236 QA241: an export, an import, a migration and a reading leave every date and entry as they were', () => {
  const c = full(), log = factsOf(c), text = serializeCampaign(c); assert.deepEqual(factsOf(parseCampaign(text)), log); assert.equal(serializeCampaign(c), text);
  const old = read('campaign-v14-mi14.json'), before = factsOf(old); assert.ok(before.length > 5); assert.deepEqual(factsOf(parseCampaign(serializeCampaign(old))), before);
  assert.ok(log.every(f => f.date && f.place && f.source && f.kind)); const keys = log.map(f => f.id); assert.equal(new Set(keys).size, keys.length);
});
test('QA242: the same contracts filled in another order teach the same facts, in that order', () => {
  const c = full(), report = id => ({ missionId: id }); c.contracts = {}; const ids = ['CT01', 'CT02'];
  const fill = order => ({ ...c, contracts: Object.fromEntries(order.map(id => [id, new Proxy(report(id), { get: (t, k) => k in t ? t[k] : typeof k === 'symbol' ? undefined : 0 })])) });
  const [a, b] = [fill(ids), fill([...ids].reverse())].map(campaign => factsOf(campaign).filter(f => ids.includes(f.report))); const bare = list => list.map(({ date, ...f }) => JSON.stringify(f)).sort();
  assert.ok(a.length > 1); assert.deepEqual(bare(a), bare(b)); assert.notEqual(a[0].report, b[0].report);
});
test('QA243 QA258 QA259: sixteen seats, two for a proof or a stretcher, one for a person or a crate, in any order', () => {
  for (const [call, load, spares] of [[/^call-/, /^none/, /^spare-/], [/^call-(hangar-3|aline)/, /^load-/, /^none/], [/^call-/, /^load-(pt01|pt02)/, /^spare-[12]/]]) {
    const s = quay({ call, load, spares, observe: g => { assert.ok(sortieSlots(g) <= 16); assert.equal(freeSlots(g) + sortieSlots(g), 16); } }), f = s.campaign;
    const people = f.boarded.reduce((n, id) => n + (id === 'hangar-3' ? 2 : 1), 0); assert.equal(f.slotsUsed, people + f.proofsBoarded.length * 2 + f.sparesBoarded, `${call} ${load} ${spares}`); assert.equal(f.slotsTotal, 16);
  }
});
test('QA260 QA261: a full hold refuses with its reason and never makes room by itself', () => {
  let refusal = ''; const s = quay({ call: /^call-/, stopAt: g => freeSlots(g) < 2 && Object.values(g.sortie.people).some(p => p.state === 'here' && !p.crew) });
  for (const item of Object.values(s.sortie.parts).filter(p => /^case-/.test(p.id))) { s.player.x = item.x; const text = sortieInteraction(s); if (/PLUS DE PLACE/.test(text)) refusal = text; }
  for (const p of Object.values(s.sortie.people)) { s.player.x = p.x; const text = sortieInteraction(s); if (/PLUS DE PLACE/.test(text)) refusal = text; }
  assert.match(refusal, /il en faut \d, il en reste \d/); const before = sortieSlots(s); commandGame(s, 'interact'); assert.equal(sortieSlots(s), before);
});
test('QA245 QA262: a loading that is interrupted credits nothing, and a resumed sortie holds exactly what was aboard', () => {
  const { campaign, game } = beginCampaignMission(campaignBefore('MI16'), { missionId: 'MI16', walkerId: 'WK09', difficulty: 'story', seed: 9 });
  pilotMI16(game, { stopAt: g => Object.entries(g.sortie.jobs).some(([id, j]) => id.startsWith('load-') && j.working && j.progress > .3) });
  const id = Object.keys(game.sortie.jobs).find(k => game.sortie.jobs[k].working), used = sortieSlots(game); for (let i = 0; i < 240; i++) updateGame(game, 1 / 60, { move: 1 });
  assert.equal(game.sortie.jobs[id].completedAt, null); assert.equal(sortieSlots(game), used); assert.equal(game.sortie.parts[id.replace('load-', 'case-')].destroyed, false);
  pilotMI16(game, { stopAt: g => sortieSlots(g) >= used + 4 }); const held = sortieSlots(game), saved = parseCampaign(serializeCampaign(checkpointCampaign(campaign, game))), back = restoreCampaignGame(saved);
  assert.equal(sortieSlots(back.game ?? back), held);
});
test('QA263: loading without Kader leaves the crates loose, and an open hull loses them', () => {
  const s = quay({ stopAt: g => g.sortie.jobs.count.completedAt !== null }); s.sortie.people.kader.hp = 0; s.sortie.people.kader.destroyed = true; s.sortie.people.kader.destroyedAt = s.elapsed;
  pilotMI16(s, { fight: false, skip: /^repair/, stopAt: g => g.sortie.flags.breach !== null }); pilotMI16(s, { skip: /^repair/ });
  assert.ok(s.campaign.shuttleHull < 50); assert.ok(s.campaign.proofsBoarded.length > 0); assert.deepEqual(s.campaign.proofsArrived, []);
});
test('QA264 QA265 QA270: no ramp and no break without the three clauses, Hela’s word and something aboard', () => {
  for (const skip of [/^report/, /^clause-1/, /^accord/]) { const s = quay({ skip, maxFrames: 14000 }); assert.notEqual(s.status, 'won', String(skip)); assert.equal(s.campaign.defected, false); assert.equal(s.campaign.rampClosed, false); }
  const empty = quay({ call: /^none/, load: /^none/, spares: /^none/, maxFrames: 14000 }); assert.notEqual(empty.status, 'won'); assert.equal(empty.sortie.jobs['clause-1'].completedAt, null);
});
test('QA266 QA267 QA268 QA269: PO04 needs its listenings, its copy and its clause; the report hides no one', () => {
  const s = quay(); assert.equal(s.campaign.po04Certified, true); assert.equal(s.campaign.leftOnQuay.length, s.campaign.candidatesTotal - s.campaign.boarded.length - s.campaign.candidatesLost.length);
  for (const skip of [/^listen-2/, /^column/, /^load-po04/]) { const f = quay({ skip }).campaign; assert.equal(f.po04Certified, false, String(skip)); assert.equal(f.proofsArrived.includes('po04'), false); }
  const bare = quay({}, { campaignContext: { proofs: { pt01: false, pt02: false, pt03: false, te01: false, pt04: false }, guests: [] } }).campaign; assert.deepEqual(bare.proofsArrived, ['po04']);
});
test('QA271 QA272 QA274 QA275 QA276: the dossier takes the break, the lots and the hold from one valid report', () => {
  const start = campaignBefore('MI16'), left = playInCampaign(start, 'MI16', { choice: 'defy' }).campaign, stayed = playInCampaign(start, 'MI16', { choice: 'obey' }).campaign;
  assert.equal(left.authority.defected, true); assert.equal(left.depots.sealed, true); assert.equal(left.resources.parts, start.resources.parts + left.completed.MI16.sparesBoarded, "only the crates really loaded"); assert.equal(stayed.resources.parts, start.resources.parts + 4); assert.deepEqual(stayed.ship.cargo, []);
  const r = left.completed.MI16, ids = left.ship.cargo.map(e => e.id); assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, r.proofsArrived.length + r.boarded.length); assert.ok(seatsUsed(left.ship.cargo) <= 16); assert.equal('free' in left.ship, false);
  const { campaign, game } = beginCampaignMission(start, { missionId: 'MI16', walkerId: 'WK06', difficulty: 'story', seed: 9 }); pilotMI16(game, { fight: false, listen: false, skip: /^ramp/, maxFrames: 60000 }); assert.equal(game.status, 'lost'); assert.equal(game.decision.choice, 'defy');
  const lost = finishCampaignMission(campaign, game).campaign; assert.equal(lost.authority.defected, false); assert.equal(lost.depots.sealed, false); assert.deepEqual(lost.ship.cargo, start.ship.cargo); assert.equal(lost.resources.parts, start.resources.parts); assert.equal('defected' in lost.lastFailure, false);
  for (const first of [left, stayed]) { const again = playInCampaign(first, 'MI16', { choice: first === left ? 'obey' : 'defy' }).campaign; assert.deepEqual(again.completed.MI16, first.completed.MI16); assert.deepEqual(again.ship, first.ship); assert.equal(again.resources.parts, first.resources.parts); assert.equal(again.authority.defected, first.authority.defected); assert.deepEqual(factsOf(again), factsOf(first)); }
});
test('QA248 QA249: the same dossier gives the same ending, and a missing condition is named', () => {
  const dossier = dossierOf(full().completed), axes = endingAxes(dossier, LAST); assert.equal(endingId(axes), 'FI01'); assert.deepEqual(endingAccount(dossier, axes).missing, []);
  assert.deepEqual(epilogues('FI01', dossier, LAST), epilogues('FI01', dossierOf(full().completed), LAST));
  const without = [[{ ...dossier, technical: ['pt01'] }, LAST, /pièce technique/], [{ ...dossier, political: ['po01'] }, LAST, /ordre signé/], [dossier, { ...LAST, erased: true }, /rendus et brûlés/], [{ ...dossier, testimonial: [] }, { ...LAST, nell: false }, /témoigné/], [{ ...dossier, alliances: ['ilex'] }, LAST, /Une seule alliance.*Ilex/],
    [{ ...dossier, witnessesLost: 4 }, LAST, /témoins/], [dossier, { ...LAST, deposits: 1 }, /Un seul dépositaire/], [dossier, { ...LAST, network: false }, /coupés/], [{ ...dossier, services: { ...dossier.services, nacre: false, thyr: false, sereis: false, ilex: false } }, LAST, /Nacre, Thyr, Sereis, Ilex/]];
  for (const [d, last, says] of without) { const a = endingAxes(d, last), account = endingAccount(d, a); assert.notEqual(endingId(a), 'FI01'); assert.equal(account.missing.length, 1, says); assert.match(account.missing[0], says); assert.doesNotMatch([...account.held, ...account.missing].join(' '), /\d|undefined/); }
});
test('QA250 QA251 QA253 QA254 QA255 QA256 QA257: four families, twenty-eight epilogues, none of them against a report', () => {
  const dossier = dossierOf(full().completed), seen = new Set(), reach = { FI01: LAST, FI02: { ...LAST, network: false }, FI03: { ...LAST, erased: true }, FI04: { ...LAST, deposits: 0 } };
  assert.deepEqual(Object.keys(ENDINGS), Object.keys(reach));
  for (const [id, last] of Object.entries(reach)) { assert.equal(endingId(endingAxes(dossier, last)), id); const list = epilogues(id, dossier, last); assert.equal(list.length, 7); for (const e of list) seen.add(`${id} ${e.place} ${e.text}`); assert.ok(ENDINGS[id].cost.length > 40); }
  assert.equal(seen.size, 28); assert.match(ENDINGS.FI01.cost, /saison d’air.*aucun pardon officiel/);
  assert.notDeepEqual(epilogues('FI02', dossier, { ...LAST, network: false }), epilogues('FI02', dossier, LAST));
});
test('QA26: every mix of proofs, losses, pacts and services gives one of four endings, and a contradiction is refused', () => {
  const seen = new Set(), flags = [false, true];
  for (const technical of [0, 1, 2, 3]) for (const political of [0, 1, 2, 3]) for (const voices of [0, 1]) for (const alliances of [0, 1, 2]) for (const witnessesLost of [0, 3, 4]) for (const deposits of [0, 1, 2, 3]) for (const services of [2, 3]) for (const network of flags) for (const erased of flags) {
    const dossier = { technical: Array(technical).fill('t'), political: Array(political).fill('p'), testimonial: Array(voices).fill('v'), alliances: Array(alliances).fill('ilex'), witnessesLost, services: Object.fromEntries(['nacre', 'thyr', 'kharon'].map((id, i) => [id, i < services])) };
    const axes = endingAxes(dossier, { deposits, nell: false, erased, network, evacuated: 0 }), id = endingId(axes); assert.ok(ENDINGS[id]); seen.add(id); assert.equal(id === 'FI01', endingAccount(dossier, axes).missing.length === 0);
  }
  assert.deepEqual([...seen].sort(), ['FI01', 'FI02', 'FI03', 'FI04']);
  const forged = full(), other = Object.keys(ENDINGS).find(id => id !== forged.completed.MI32.ending); forged.completed.MI32.ending = other; assert.throws(() => serializeCampaign(forged), /Sauvegarde invalide/);
});

const GROUNDS = ['op01', 'op02', 'op03', ...CAMPAIGN_MISSIONS.slice(0, 14).map(m => m.id)];
/** Walks, reverses, stops and starts again; returns what the legs did. */
function legs(missionId, walkerId, seconds = [6, 3, 2, 3], extra = {}) {
  const s = createGame({ missionId, walkerId, difficulty: 'story', seed: 9 }), seen = { lifts: new Map(), stepped: 0, stable: Infinity, span: 0 };
  for (const [part, move] of [1, -1, 0, 1].entries()) for (let i = 0; i < seconds[part] * 60 && s.status === 'playing' && !s.decision.active; i++) {
    const before = s.player.feet.map(f => ({ ...f })), x = s.player.x, y = s.player.y; updateGame(s, 1 / 60, { move, ...extra });
    assert.ok(Math.abs(s.player.x - x) < 12 && Math.abs(s.player.y - y) < 14, `${missionId} ${walkerId} : coque déplacée de ${(s.player.x - x).toFixed(1)}, ${(s.player.y - y).toFixed(1)}`);
    for (const [n, foot] of s.player.feet.entries()) {
      if (before[n].contact && foot.contact) assert.ok(Math.abs(foot.x - before[n].x) < .01, `${missionId} ${walkerId} : appui ${n} glisse`);
      if (before[n].contact && !foot.contact) { seen.stepped++; seen.lifts.set(foot.group, (seen.lifts.get(foot.group) || 0) + 1); }
    }
    assert.ok(s.player.feet.some(f => f.contact), `${missionId} ${walkerId} : plus aucun appui`); seen.stable = Math.min(seen.stable, s.player.stability);
    if (part === 2 && i === seconds[2] * 60 - 1) assert.ok(s.player.feet.every(f => f.contact), `${missionId} ${walkerId} : arrêt sans appuis posés`);
    const on = s.player.feet.filter(f => f.contact).map(f => f.x); seen.span += Math.max(...on) - Math.min(...on);
  }
  return { s, seen };
}
test('QA02 QA03 QA04: two, four and six legs keep their planted feet still on every ground of the prototype', () => {
  for (const [walkerId, count] of [['WK01', 2], ['WK05', 4], ['WK09', 6]]) for (const missionId of GROUNDS) {
    const { s, seen } = legs(missionId, walkerId); assert.equal(s.player.feet.length, count); assert.equal(new Set(s.player.feet.map(f => f.homeOffset)).size, count, 'appuis superposés');
    assert.ok(seen.lifts.size >= 2 && Math.min(...seen.lifts.values()) > 0, `${missionId} ${walkerId} : les groupes n’alternent pas`); assert.ok(seen.stepped >= 6, `${missionId} ${walkerId} : ${seen.stepped} pas`);
  }
});
test('QA07: a shell leaves the barrel, left or right, low or high, and never passes through a close target', () => {
  for (const side of [-1, 1]) for (const posture of ['low', 'high', null]) for (const gap of [60, 135, 420]) {
    const s = createGame({ missionId: 'op01', walkerId: 'WK01', difficulty: 'story', seed: 4 }); for (let i = 0; i < 300; i++) updateGame(s, 1 / 60, { move: i < 200 ? 1 : 0 });
    if (posture) for (let i = 0; i < 90; i++) updateGame(s, 1 / 60, { [posture]: true });
    const p = s.player, target = s.enemies.find(e => !e.dead); for (const e of s.enemies) if (e !== target) e.dead = true; Object.assign(target, { x: p.x + 9 + side * gap, active: true, armor: 0, hp: 9999, maxHp: 9999, fireCooldown: 99 });
    let shell = null; const life = target.hp; for (let i = 0; i < 150 && target.hp === life; i++) { const x = target.x, y = target.y; updateGame(s, 1 / 60, { brace: true, fire: i < 20, aimX: x, aimY: y }); target.x = x; target.y = y; const first = s.projectiles.find(q => q.team === 'player'); if (!shell && first) { shell = { ...first }; const from = [first.x - first.vx / 60, first.y - first.vy / 60], reach = Math.hypot(from[0] - p.x - 9, from[1] - p.y - 8); assert.ok(reach > 60 && reach < 130, `bouche à ${reach.toFixed(0)}`); assert.equal(Math.sign(first.vx), side); } }
    assert.ok(target.hp < life, `${side} ${posture} ${gap} : la cible n’a rien reçu`); assert.ok(!s.projectiles.some(q => q.team === 'player' && Math.sign(q.x - target.x) === side && Math.abs(q.x - target.x) > target.w), 'obus passé au travers');
  }
});
test('QA268 QA270: every step left out is named at the console, and the report names what is missing', () => {
  const asked = skip => { const s = quay({ skip, maxFrames: 14000 }); let said = ''; for (let i = 0; i < 90; i++) updateGame(s, 1 / 60, {}); for (let x = 4500; x < 4900; x += 20) { s.player.x = x; said += ` ${sortieInteraction(s)}`; } return said; };
  assert.match(asked(/^accord/), /Hela/); assert.match(asked(/^clause-1/), /Clause 1|personne/i);
  const second = quay({ skip: /^listen-2/ }).campaign, copy = quay({ skip: /^column/ }).campaign, crate = quay({ skip: /^load-po04/ }).campaign;
  assert.deepEqual([second.listenings, second.columnCopied], [1, true]); assert.deepEqual([copy.listenings, copy.columnCopied], [2, false]); assert.ok(crate.proofsLeft.includes('po04') && crate.columnCopied && crate.listenings === 2);
});
test('QA269: PO04 brings no other proof, and MI15’s case is there only when MI15 kept it', () => {
  const none = { proofs: { pt01: false, pt02: false, pt03: false, te01: false, pt04: false }, guests: [] }, s = quay({}, { campaignContext: none }); assert.equal(s.campaign.po04Certified, true);
  assert.equal(s.sortie.jobs['load-pt04'].completedAt, null); assert.deepEqual([...s.campaign.proofsBoarded, ...s.campaign.proofsLeft], ['po04']); assert.ok(!('te02' in s.sortie.loads));
});
test('QA273: a dead crew member is written once, and no replay brings anyone back or kills anyone', () => {
  const start = campaignBefore('MI16'), { campaign, game } = beginCampaignMission(start, { missionId: 'MI16', walkerId: 'WK09', difficulty: 'story', seed: 9 });
  pilotMI16(game, { stopAt: g => g.decision.resolved }); for (const id of ['jun', 'kader', 'milo']) { Object.assign(game.sortie.people[id], { hp: 0, destroyed: true, destroyedAt: game.elapsed }); game.stats.collateral++; }
  pilotMI16(game, {}); assert.equal(game.status, 'won'); const first = finishCampaignMission(campaign, game).campaign;
  for (const id of ['jun', 'kader', 'milo']) { assert.deepEqual([first.crew[id].alive, first.completed.MI16.crewStates[id]], [false, 'mort']); } assert.ok(first.crew.hela.alive && first.crew.ilan.alive); assert.equal(first.completed.MI16.peopleLost, 3);
  const again = playInCampaign(parseCampaign(serializeCampaign(first)), 'MI16', {}).campaign; assert.deepEqual(again.crew, first.crew); assert.deepEqual(again.completed.MI16, first.completed.MI16);
});
test('QA277: a proof left on the quay stays left, stays named, and closes no later mission', () => {
  const first = playInCampaign(campaignBefore('MI16'), 'MI16', { pilot: { load: /^load-po04/ } }).campaign, r = first.completed.MI16; assert.ok(r.proofsLeft.length > 0);
  for (const id of r.proofsLeft) assert.ok(!first.ship.cargo.some(e => e.ref === id)); const { game } = beginCampaignMission(first, { missionId: 'MI17', walkerId: 'WK09', difficulty: 'story', seed: 4 }); assert.equal(game.missionId, 'MI17'); assert.ok(seatsUsed(first.ship.cargo) <= 16);
});
