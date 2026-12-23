/**
 * What the campaign ground already holds before the mission starts: mines, decks, matter, living things, a few vehicles.
 * It is never an objective and never closes the way out. Places are taken in the free stretches of each mission.
 * Old checkpoints have no such group: they are read, and end, without it.
 */
import { LIVING } from './biotope.mjs';
import { FRIENDS, VEHICLES } from './vehicles.mjs';

const life = (type, x, n = 1, gap = undefined, more = {}) => ({ type, x, n, ...(gap && { gap }), ...more });
const boards = (id, name, zone, limit, probe, prop) => ({ deck: { id, name, zone, limit, probe: `${id}-sonde`, prop: `${id}-etais` },
  sites: [{ id: `${id}-sonde`, kind: 'gauge', x: probe, w: 30, h: 50, hp: 0, work: 1.5, prompt: 'Sonder le plancher', label: 'SONDE' }, { id: `${id}-etais`, kind: 'prop', x: prop, w: 60, h: 50, hp: 0, work: 5, prompt: 'Étayer le plancher', label: 'ÉTAIS' }] });
const stone = (id, x) => ({ id, kind: 'stone', x, w: 40, h: 60, hp: 0, work: 2, prompt: 'Lire la pierre', label: 'PIERRE' });
const track = (id, x) => ({ id, kind: 'track', x, w: 60, h: 14, hp: 60, label: 'PISTE' });
const tray = x => ({ id: 'bac', kind: 'cooler', x, w: 130, h: 26, hp: 200, work: 3, prompt: 'Ouvrir le bac de refroidissement', label: 'BAC FROID' });
/** `decks` carry their own sites. Everything left out is absent, as in the simulations. */
function ground({ living = [], hazards = [], patches = [], decks = [], mines = [], stones = [], box = null, sites = [], people = [], rigs = [], units = [] }) {
  return Object.freeze({ sites: [...sites, ...decks.flatMap(item => item.sites)], people, rigs, units,
    soil: patches.length || decks.length ? { patches, decks: decks.map(item => item.deck) } : null,
    field: mines.length ? { mines, stones, box } : null, nature: living.length ? { life: living, hazards } : null });
}

export const GROUNDS = Object.freeze({
  MI01: ground({ living: [life('FL01', 500, 3, 130), life('FU02', 1560, 4, 74, { to: 620 })] }),
  MI03: ground({ living: [life('FL02', 1960, 2, 96), life('FU01', 2700, 6, 22, { to: 3000 })], mines: [['metal', 3930], ['wood', 4110], ['metal', 4270]] }),
  MI04: ground({ living: [life('FL02', 1660, 3, 92), life('FL03', 2820, 3, 170)], patches: [{ kind: 'mud', zone: [3625, 3940] }], decks: [boards('caillebotis', 'le caillebotis', [4750, 4930], 24, 4640, 4700)] }),
  MI05: ground({ living: [life('FL06', 440, 4, 80), life('FU05', 3640, 1, undefined, { to: 3850 })] }),
  MI06: ground({ living: [life('FL06', 2760, 4, 90), life('FU05', 3620, 1, undefined, { to: 3980 })] }),
  MI07: ground({ living: [life('FL06', 2530, 3, 90), life('FL06', 4760, 4, 90)], mines: [['metal', 5560], ['wood', 5700], ['metal', 5820]] }),
  MI08: ground({ living: [life('FL05', 460, 2, 120)] }),
  MI10: ground({ mines: [['metal', 1560], ['metal', 1720], ['wood', 1880]] }),
  MI11: ground({ living: [life('FL09', 800, 2, 80), life('FL08', 1420), life('FL09', 3560, 2, 80), life('FL08', 4300)] }),
  MI12: ground({ decks: [boards('passerelle', 'la passerelle de service', [3000, 3240], 24, 2790, 2900)], mines: [['metal', 4990], ['wood', 5150], ['metal', 5290]] }),
  MI13: ground({ living: [life('FL10', 580, 3, 110), life('FL10', 2850, 2, 90), life('FU12', 2960)], hazards: [{ kind: 'steam', x: 2990, period: 9 }] }),
  MI14: ground({ living: [life('FU10', 1020, 2, 60, { link: 'bac' }), life('FL12', 2620, 3, 140)], sites: [tray(1150)] }),
  MI15: ground({ living: [life('FL10', 720, 3, 120), life('FL11', 2080, 2, 160)], hazards: [{ kind: 'steam', x: 1100, period: 9 }], mines: [['metal', 5560], ['wood', 5720], ['metal', 5900]] }),
  MI16: ground({ living: [life('FL11', 1060), life('FL12', 1400)] }),
  MI17: ground({ living: [life('FL15', 450, 3, 110), life('FU14', 1240, 4, 108, { to: 480 })], patches: [{ kind: 'ice', zone: [4800, 5100] }] }),
  MI18: ground({ living: [life('FL13', 800, 2, 260), life('FL14', 4290, 3, 140)], hazards: [{ kind: 'ice', zone: [4220, 4700] }], units: [{ type: 'VE07', x: 5000, when: 4350 }] }),
  MI19: ground({ living: [life('FL15', 440, 3, 110)], mines: [['metal', 4110], ['wood', 4260], ['metal', 4420]] }),
  MI20: ground({ living: [life('FU13', 1200, 1, undefined, { zone: [880, 1500] }), life('FU15', 2090, 6, undefined, { up: 80 })], hazards: [{ kind: 'ice', zone: [880, 1500] }], decks: [boards('puits', 'la passerelle du puits', [4360, 4570], 24, 4240, 4300)] }),
  MI21: ground({ living: [life('FU16', 800, 3, 150), life('FL16', 1440, 3, 110), life('FU17', 2920, 3, 110)], sites: [track('piste-1', 3500), track('piste-2', 4010)], rigs: [{ type: 'VE14', x: 3380, to: 4420, when: 3150 }, { type: 'VE15', x: 3340, to: 4420, when: 3150 }] }),
  MI22: ground({ living: [life('FL16', 830, 3, 120), life('FU16', 1230, 2, 120), life('FL17', 3420, 2, 110)] }),
  MI23: ground({ living: [life('FL17', 1000, 3, 110), life('FL16', 3560, 3, 120)] }),
  MI24: ground({ living: [life('FU17', 950, 3, 130), life('FL16', 1800, 3, 120)], sites: [stone('pierre-1', 3180)], mines: [['wood', 3420], ['metal', 3570], ['wood', 3760], ['metal', 3940]],
    stones: [{ id: 'pierre-1', zone: [3380, 3800], sure: 70, text: '« Deux qui dorment sous le bois. Le reste chante. »' }] }),
  MI25: ground({ living: [life('FL19', 2740, 8, 92), life('FU20', 3520, 8, 16)], units: [{ type: 'VE13', x: 3640 }] }),
  MI26: ground({ living: [life('FL20', 4560, 5, 64)], decks: [boards('quai-bas', 'le quai bas', [3540, 3730], 24, 3410, 3475)], units: [{ type: 'VE09', x: 5080, when: 4600 }] }),
  MI27: ground({ living: [life('FL21', 900), life('FL21', 1620), life('FU20', 2640, 8, 16)], units: [{ type: 'VE09', x: 4980, when: 4480 }] }),
  MI28: ground({ living: [life('FL19', 1290, 5, 92)], mines: [['metal', 4790], ['wood', 4930], ['metal', 5060]] }),
  MI29: ground({ living: [life('FL22', 800, 3, 130)], decks: [boards('atelier', 'le plancher de l’atelier', [2130, 2350], 26, 1985, 2060)] }),
  MI30: ground({ living: [life('FL23', 950), life('FL23', 1330), life('FU22', 1080, 5, 24), life('FL22', 3650, 2, 130)] }),
  MI31: ground({ living: [life('FL22', 910, 3, 130)], mines: [['metal', 2960], ['wood', 3120], ['metal', 3290]], people: [{ x: 4790, to: 4790, n: 5, gap: 30, role: 'lift' }], rigs: [{ type: 'VE18', x: 4700, to: 4700, when: 4380 }] }),
  MI32: ground({ living: [life('FL24', 3450, 3, 120), life('FU24', 3560, 3, 60, { zone: [3400, 3790] })], hazards: [{ kind: 'water', zone: [3380, 3810] }], decks: [boards('citernes', 'la passerelle des citernes', [5060, 5290], 24, 4925, 4990)] }),
  CT01: ground({ sites: [{ id: 'gravats', kind: 'debris', x: 1900, w: 90, h: 58, hp: 260 }], rigs: [{ type: 'VE01', x: 190, to: 2700, when: 520 }] }),
  CT02: ground({ living: [life('FL01', 460, 2, 120), life('FU02', 610, 3, 74, { to: 440 })] }),
  CT03: ground({ living: [life('FL05', 460, 3, 110), life('FU05', 860, 1, undefined, { to: 1010 })] }),
  CT04: ground({ living: [life('FL02', 500, 3, 92), life('FL04', 960)] }),
  CT05: ground({ patches: [{ kind: 'mud', zone: [1700, 2150] }] }),
  CT07: ground({ living: [life('FL10', 700, 2, 120), life('FU10', 2520, 2, 60, { link: 'bac' })], sites: [tray(2720)] }),
  CT09: ground({ living: [life('FL15', 440, 2, 110), life('FU14', 640, 2, 108, { to: 420 })], patches: [{ kind: 'ice', zone: [3120, 3600] }] }),
  CT11: ground({ living: [life('FU17', 540, 3, 140), life('FL16', 3060, 3, 130)] }),
  CT12: ground({ sites: [stone('pierre-1', 450)], mines: [['wood', 640], ['metal', 790], ['metal', 940]], stones: [{ id: 'pierre-1', zone: [600, 680], sure: 85, text: '« Ici le bois dort. »' }] }),
  CT13: ground({ living: [life('FU19', 700, 1, undefined, { to: 1040 }), life('FL20', 3260, 5, 64)], people: [{ x: 608, n: 1, role: 'keeper' }] }),
  CT14: ground({ living: [life('FL19', 440, 4, 92)], units: [{ type: 'VE13', x: 2620 }] }),
  CT15: ground({ living: [life('FL22', 900, 3, 120)] }),
  CT16: ground({ living: [life('FL23', 760), life('FU22', 640, 4, 24)] }),
});

const count = (n, one, many) => `${n} ${n > 1 ? many : one}`;
/** One line of the briefing: what is known to be there, never where. */
export function groundsBriefing(id) {
  const g = GROUNDS[id]; if (!g) return ''; const species = [...new Set((g.nature?.life || []).map(item => LIVING[item.type].name))];
  const bits = [g.field && 'Terrain miné.', g.soil?.decks.length && 'Un plancher à sonder avant d’y peser.', ...(g.soil?.patches || []).map(item => ({ mud: 'De la boue.', ice: 'De la glace au sol.' })[item.kind]),
    ...g.rigs.map(item => `${FRIENDS[item.type].name} sur votre route : à protéger.`), ...g.units.map(item => `${VEHICLES[item.type].name} signalé.`), species.length && `Vie sauvage : ${species.join(', ').toLowerCase()}.`];
  return bits.filter(Boolean).join(' ');
}

/** What the report keeps. Plain numbers and names: the file never re-reads the rule. */
export function groundsReceipt(s) {
  const g = s.engagement, n = g.nature, f = g.field, ends = kinds => f ? f.mines.filter(mine => kinds.includes(mine.end)).length : 0;
  return { noted: n ? Object.keys(n.notes) : [], harmed: n ? n.harmed : 0, mines: f ? f.mines.length : 0, lifted: ends(['lifted', 'probed']), blown: ends(['stepped', 'fired']),
    decks: g.soil ? g.soil.decks.length : 0, broken: g.soil ? g.soil.decks.filter(deck => deck.broken).map(deck => deck.id) : [],
    rigs: g.rigs.map(rig => ({ type: rig.type, end: rig.destroyed || rig.over ? 'lost' : rig.safe ? 'safe' : 'left' })), lost: g.lost,
    units: s.enemies.filter(e => e.id.startsWith('terrain-')).map(e => ({ type: e.type, end: e.dead ? 'down' : e.mode === 'surrendered' ? 'surrendered' : e.mode === 'immobilised' ? 'immobilised' : 'left' })) };
}
export function groundsStats(r) {
  return [...(r.noted.length ? [['ESPÈCES RELEVÉES', r.noted.length]] : []), ...(r.harmed ? [['BÊTES PERDUES', r.harmed]] : []), ...(r.mines ? [['MINES RETIRÉES', `${r.lifted} / ${r.mines}`]] : []),
    ...(r.broken.length ? [['PLANCHER', 'effondré']] : []), ...r.rigs.map(rig => [FRIENDS[rig.type].name.toUpperCase(), { lost: 'perdu', safe: 'arrivé', left: 'laissé derrière' }[rig.end]]), ...(r.lost ? [['PASSANTS PERDUS', r.lost]] : [])];
}
/** Lines of the fact journal: only what was seen, lifted, broken or lost on the way. */
export function groundsFacts(id, r) {
  const g = GROUNDS[id], facts = [], add = (key, kind, title, source, text) => facts.push([key, kind, title, source, text]);
  if (r.noted.length) add('especes', 'seen', 'Carnet du vivant', 'Relevé à l’arrêt, depuis le marcheur', `${r.noted.map(type => LIVING[type].name).join(', ')}.`);
  if (r.lifted) add('mines', 'seen', 'Mines relevées', 'À la main, depuis le marcheur', `${count(r.lifted, 'mine retirée', 'mines retirées')} sur ${r.mines}.`);
  if (r.mines > r.lifted + r.blown) add('mines-restantes', 'seen', 'Mines laissées en place', 'Bilan du terrain', `${count(r.mines - r.lifted - r.blown, 'mine est encore', 'mines sont encore')} dans le sol.`);
  for (const deck of r.broken) add(`plancher-${deck}`, 'lost', 'Passage effondré', 'Constat sur place', `${g.soil.decks.find(item => item.id === deck).name.replace(/^./, c => c.toUpperCase())} n’a pas tenu sous nous.`);
  for (const rig of r.rigs) if (rig.end !== 'left') add(`ami-${rig.type}`, rig.end === 'safe' ? 'seen' : 'lost', FRIENDS[rig.type].name, 'Bilan du terrain', rig.end === 'safe' ? 'Arrivé.' : 'Perdu en route.');
  if (r.lost) add('passants', 'lost', 'Pertes sur la route', 'Bilan du terrain', `${count(r.lost, 'personne qui n’était', 'personnes qui n’étaient')} pas de la mission.`);
  return facts;
}

// --- Saves ------------------------------------------------------------------
const need = (condition, label) => { if (!condition) throw new Error(`Sauvegarde invalide : terrain, ${label}`); };
const num = (value, min, max, label) => need(Number.isFinite(value) && value >= min && value <= max, label);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const keyed = (value, template, label) => need(value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(template).every(key => Object.hasOwn(value, key)), label);
/** Same list, same order, and the listed fields untouched. */
function identical(list, model, keys, label) { need(Array.isArray(list) && list.length === model.length, `${label} incomplets`); list.forEach((item, i) => { keyed(item, model[i], label); for (const key of keys) need(same(item[key], model[i][key]), `${label} : ${key}`); }); }
const when = (value, now, label) => { if (value !== null && value !== undefined) num(value, 0, now, label); };

/** The group must be one that this ground, this clock and these rules could have produced. */
export function validateGrounds(s, template) {
  const g = s.engagement, m = template.engagement, now = s.elapsed, length = s.mission.length; keyed(g, m, 'groupe');
  need(Object.keys(g).every(key => Object.hasOwn(m, key)) && g.overlay === true, 'champ inconnu');
  for (const key of ['lost', 'evacuated', 'executed', 'count']) need(Number.isInteger(g[key]) && g[key] >= 0 && g[key] <= 500, key);
  num(g.noiseAt, -99, now, 'bruit'); num(g.noiseX, -500, length + 500, 'bruit');
  for (const [key, max] of [['devices', 40], ['zones', 40], ['clouds', 24], ['casualties', 60]]) need(Array.isArray(g[key]) && g[key].length <= max && g[key].every(item => item && Number.isFinite(item.x)), key);
  for (const cloud of g.clouds) num(cloud.until, 0, now + 60, 'nuage');
  keyed(g.effects, m.effects, 'effets'); need(Object.keys(g.effects).length === Object.keys(m.effects).length, 'effets');
  identical(g.sites, m.sites, ['id', 'kind', 'x', 'w', 'h', 'maxHp', 'work'], 'installations');
  for (const site of g.sites) { num(site.hp, 0, site.maxHp, 'installation'); need(!site.destroyed || site.hp === 0, 'installation perdue'); when(site.done, now, 'installation'); }
  // Crews that left their vehicle join the people of the ground; nobody else does.
  need(Array.isArray(g.people) && g.people.length >= m.people.length && g.people.length <= m.people.length + 2 * m.rigs.length, 'personnes');
  identical(g.people.slice(0, m.people.length), m.people, ['id', 'role', 'w', 'h'], 'personnes');
  for (const person of g.people) { num(person.x, -500, length + 500, 'personne'); need(Number.isFinite(person.hp) && person.hp <= 50 && person.alive === (person.hp > 0), 'vie'); }
  need(g.people.slice(m.people.length).every(person => m.rigs.some(rig => person.id.startsWith(`${rig.id}-equipage-`))) && g.lost >= g.people.filter(person => !person.alive).length, 'équipage');
  identical(g.rigs, m.rigs, ['id', 'type', 'w', 'h', 'maxHp', 'goalX', 'speed'], 'véhicules amis');
  for (const rig of g.rigs) { num(rig.hp, 0, rig.maxHp, 'véhicule ami'); num(rig.x, -500, length + 500, 'véhicule ami'); need(!rig.destroyed || !rig.safe, 'véhicule ami'); }
  need((g.soil === null) === (m.soil === null) && (g.field === null) === (m.field === null) && (g.nature === null) === (m.nature === null), 'parties');
  if (g.soil) { need(same(g.soil.patches, m.soil.patches), 'matières'); identical(g.soil.decks, m.soil.decks, ['id', 'zone', 'limit', 'probe', 'prop'], 'planchers'); for (const deck of g.soil.decks) { num(deck.fatigue, 0, 1, 'usure'); need(deck.broken === (deck.fatigue === 1), 'plancher'); } }
  if (g.field) { identical(g.field.mines, m.field.mines, ['id', 'kind', 'x'], 'mines'); for (const mine of g.field.mines) need([null, 'stepped', 'fired', 'lifted', 'probed'].includes(mine.end) && typeof mine.known === 'boolean' && (mine.end !== 'lifted' || mine.known), 'mine'); }
  if (g.nature) {
    const n = g.nature; identical(n.creatures, m.nature.creatures, ['id', 'type', 'w', 'h', 'maxHp', 'home', 'index'], 'vie sauvage');
    for (const a of n.creatures) { num(a.x, -20000, 20000, 'vie sauvage'); num(a.y, -20000, 20000, 'vie sauvage'); need(Number.isFinite(a.hp) && a.hp <= a.maxHp && (!a.alive || a.hp > 0), 'vie sauvage'); }
    need(n.harmed === n.creatures.filter(a => !a.alive && !LIVING[a.type].plant).length, 'bêtes comptées');
    for (const [type, at] of Object.entries(n.notes)) { need(n.creatures.some(a => a.type === type), 'espèce inconnue'); num(at, 0, now, 'relevé'); }
    need(n.hazards.length === m.nature.hazards.length && n.stepX.length <= 60, 'dangers');
  }
}
/** A vehicle of the ground carries fields of its own; its nature is compared, its state is bounded. */
export function validateGroundUnit(e, base, now) {
  keyed(e, base, 'véhicule'); need(Object.keys(e).every(key => Object.hasOwn(base, key)), 'véhicule : champ inconnu'); identical(e.parts, base.parts, ['id', 'dx', 'dy', 'w', 'h', 'maxHp'], 'pièces');
  for (const part of e.parts) { num(part.hp, 0, part.maxHp, 'pièce'); need(part.broken === (part.hp === 0), 'pièce'); }
  need(typeof e.mode === 'string' && (e.dead === (e.hp <= 0)), 'véhicule'); when(e.gaveUpAt, now, 'reddition');
}
/** Between two checkpoints nothing lifted, broken, dead or written down comes back. */
export function validateGroundsProgress(before, after) {
  const a = before?.engagement, b = after.engagement; need(Boolean(a) === Boolean(b), 'groupe apparu ou disparu'); if (!a) return;
  need(b.lost >= a.lost, 'pertes effacées'); a.sites.forEach((site, i) => need((!site.destroyed || b.sites[i].destroyed) && b.sites[i].hp <= site.hp, 'installation relevée'));
  a.people.forEach((person, i) => need(person.alive || !b.people[i].alive, 'personne ranimée')); a.rigs.forEach((rig, i) => need(!rig.destroyed || b.rigs[i].destroyed, 'véhicule revenu'));
  a.soil?.decks.forEach((deck, i) => need(b.soil.decks[i].fatigue >= deck.fatigue, 'plancher réparé')); a.field?.mines.forEach((mine, i) => need(!mine.end || mine.end === b.field.mines[i].end, 'mine revenue'));
  a.nature?.creatures.forEach((item, i) => need(item.alive || !b.nature.creatures[i].alive, 'bête ranimée')); for (const type of Object.keys(a.nature?.notes || {})) need(b.nature.notes[type] === a.nature.notes[type], 'relevé effacé');
}
export function validateGroundsReceipt(id, r) {
  const g = GROUNDS[id]; need(g && r && same(Object.keys(r).sort(), ['blown', 'broken', 'decks', 'harmed', 'lifted', 'lost', 'mines', 'noted', 'rigs', 'units']), 'bilan');
  const life = g.nature?.life || [], beasts = life.filter(item => !LIVING[item.type].plant).reduce((sum, item) => sum + item.n, 0), whole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
  need(r.mines === (g.field?.mines.length || 0) && whole(r.lifted, r.mines) && whole(r.blown, r.mines - r.lifted), 'mines du bilan'); need(r.decks === (g.soil?.decks.length || 0) && Array.isArray(r.broken) && new Set(r.broken).size === r.broken.length && r.broken.every(key => g.soil?.decks.some(deck => deck.id === key)), 'planchers du bilan');
  need(whole(r.harmed, beasts) && Array.isArray(r.noted) && new Set(r.noted).size === r.noted.length && r.noted.every(type => life.some(item => item.type === type)), 'vie du bilan');
  need(whole(r.lost, g.people.reduce((sum, group) => sum + group.n, 0) + 2 * g.rigs.length), 'pertes du bilan');
  need(Array.isArray(r.rigs) && r.rigs.length === g.rigs.length && r.rigs.every((rig, i) => rig.type === g.rigs[i].type && ['lost', 'safe', 'left'].includes(rig.end)), 'véhicules du bilan');
  need(Array.isArray(r.units) && r.units.length === g.units.length && r.units.every((unit, i) => unit.type === g.units[i].type && ['down', 'surrendered', 'immobilised', 'left'].includes(unit.end)), 'adversaires du bilan');
}
