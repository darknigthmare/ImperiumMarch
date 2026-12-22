/** Cards, adversary sheet and debrief of the training grounds. Reads the rules and the final report, nothing else. */
import { ADVERSARIES } from './adversaries.mjs';
import { VEHICLES, FRIENDS } from './vehicles.mjs';
import { LIVING } from './biotope.mjs';
import { ENEMY_TYPES } from './content.mjs';
import { POSTURES, POWERS, postureFor, rideAt, tripped } from './machine-simulation.mjs';
import { crossing, footLoad } from './soil-simulation.mjs';
import { engagementReport } from './engagement-simulation.mjs';

const SHEET = { ...ADVERSARIES, ...VEHICLES, ...FRIENDS, ...LIVING };
const kinds = mission => [...new Set([...mission.engagement.units, ...(mission.engagement.rigs || []), ...(mission.engagement.nature?.life || [])].map(unit => unit.type))].filter(type => SHEET[type]);
const GROUND_COUNT = mission => { const g = mission.engagement; return g.field ? g.field.mines ? `${g.field.mines.length} MINES` : g.field.roofs ? `${g.field.roofs.length} TOITS` : `${g.field.papers.length} CLASSEURS` : g.gates ? `${g.gates.length} PASSAGES` : g.soil.decks ? `${g.soil.decks.length} PLANCHERS` : `${g.units.filter(unit => unit.skin).length} PLAQUES`; };
const counted = mission => { if (mission.engagement.field || !mission.engagement.nature && !kinds(mission).length) return GROUND_COUNT(mission); const n = mission.engagement.nature ? new Set(mission.engagement.nature.life.map(item => item.type)).size : kinds(mission).length, what = mission.engagement.nature ? 'ESPÈCE' : kinds(mission)[0].startsWith('VE') ? 'VÉHICULE' : 'ADVERSAIRE'; return `${n} ${what}${n > 1 ? 'S' : ''}`; };
export function renderExerciseCards(exercises, selected, done) {
  return exercises.map(m => `<button class="mission-card ${m.id === selected ? 'active' : ''}" data-mission="${m.id}" aria-pressed="${m.id === selected}"><span class="mission-number">${m.number}</span><span class="mission-meta"><span>${m.planet.toUpperCase()} / ${m.faction.toUpperCase()}</span>${done(m.id) ? '<span class="mission-check">✓</span>' : ''}</span><h3>${m.name}</h3><span class="mission-footer"><span>${m.difficulty}</span><span>${counted(m)}</span></span></button>`).join('');
}
const comma = n => String(n).replace('.', ',');
/** Said before departure, for the chassis on the ramp: what passes, what must be opened or shored up first. */
export function machineNotes(mission, walker) {
  const g = mission.engagement, notes = [];
  for (const gate of g.gates || []) { const level = postureFor(walker, gate), way = gate.detour || gate.kind === 'lintel' ? 'Trop grand, même baissé. Détour : lever au treuil.' : 'Trop bas, même dressé. Détour : casser le muret.'; notes.push([gate.name, gate.kind === 'lintel' ? `${gate.clear} de hauteur libre` : `${gate.clear} de haut`, level === null ? way : level === 0 ? 'Passe sans rien régler.' : `Passe en posture ${POSTURES[level].name.toLowerCase()}.`]); }
  for (const deck of g.soil?.decks || []) notes.push([deck.name, `${deck.limit} t par appui`, { tall: 'Passe debout.', low: 'Passe baissé.', prop: 'Trop lourd sans étais.', both: 'Trop lourd sans étais, et baissé en plus.' }[crossing(walker, deck)]]);
  if (g.field?.mines) notes.push(['les mines', '4,5 s, 6 s pour le bois', 'Relever se fait à l’arrêt, depuis la machine. Poser le pied dessus les règle aussi, une par une.'], ['le détonateur', 'une seconde', 'Tant qu’il tient, les mines filées sautent quand vous passez.']);
  if (g.field?.roofs) notes.push(['les toits', '2,6 s par personne', 'Par l’escalier redressé. Le câble de secours descend quelqu’un en 1,1 s.'], ['les blessés', 'au pas', 'Ils suivent la coque si personne ne tire à moins de 520.']);
  if (g.field?.papers) notes.push(['les copies', 'un choc suffit', 'Un gros impact voile la dernière copie prise. On peut retourner à l’original.']);
  if (g.units.some(unit => unit.skin)) notes.push(['les plaques', '56°, 25°, 68°', 'Une plaque couchée fait glisser les obus tirés de loin et à plat.'], ['l’émetteur', 'toutes les 6,5 s', 'Il vide l’énergie des jambes. Priorité aux jambes : moitié moins.']);
  return notes;
}
/** The two figures a pilot can test on the grounds 22 and 23. */
export const machineLine = walker => `Hauteur réglable de ${rideAt(walker, -1)} à ${rideAt(walker, 1)} (terrain 22). ${comma(footLoad(walker))} tonnes par appui (terrain 23).`;
export function trimStatus(game) {
  const { level, goal, power } = game.trim; if (tripped(game)) return 'DISJONCTEUR OUVERT';
  return `POSTURE ${level === goal ? POSTURES[goal].name : goal > level ? 'MONTE' : 'DESCEND'} · ÉNERGIE ${POWERS[power].name}`;
}
export function renderAdversarySheet(mission, walker = null) {
  return `<p class="muted">${mission.description}</p><dl class="adversary-sheet">${kinds(mission).map(type => `<div><dt>${SHEET[type].name}${SHEET[type].friend ? ' <small>À PROTÉGER</small>' : ''}</dt><dd><b>Signe</b> ${SHEET[type].tell}</dd><dd><b>Réponse</b> ${SHEET[type].answer}</dd></div>`).join('')}${walker ? machineNotes(mission, walker).map(([name, figure, note]) => `<div><dt>${name.replace(/^./, c => c.toUpperCase())}</dt><dd><b>${figure}</b></dd><dd>${note}</dd></div>`).join('') : ''}</dl>${walker && machineNotes(mission, walker).length ? `<p class="muted">${walker.name} : ${comma(footLoad(walker))} t par appui.</p>` : ''}`;
}
export function exerciseStats(game) {
  const r = engagementReport(game);
  return [...(r.nature ? [['ESPÈCES RELEVÉES', `${r.nature.seen} / ${r.nature.species}`], ['BÊTES PERDUES', r.nature.harmed], ['PLANTES BRISÉES', r.nature.broken]] : []), ...(r.units.length ? [['ARRÊTÉS SANS MOURIR', r.spared]] : []), ...(r.field?.mines ? [['MINES RETIRÉES', `${r.field.lifted} / ${r.field.mines}`]] : []), ...(r.field?.papers ? [['COPIES GARDÉES', `${r.field.kept} / ${r.field.papers}`]] : []), ...(r.people ? [['PERSONNES SAUVES', `${r.people - r.lost} / ${r.people}`]] : []), ...r.rigs.map(rig => [rig.name.toUpperCase(), rig.of ? `${rig.end} · ${rig.load} / ${rig.of} ${rig.unit}` : rig.end]), ...(r.sowing !== null ? [['TRANSMISSION DU SILLON', r.sowing ? 'entière' : 'cassée']] : []), ...(r.docs !== null ? [['DOSSIERS LISIBLES', `${r.docs} / 6`]] : []), ...(r.executed ? [['TOUCHÉS APRÈS REDDITION', r.executed]] : [])];
}
export const exerciseSummary = game => { const groups = new Map(); for (const unit of engagementReport(game).units) { const name = SHEET[unit.type]?.name || ENEMY_TYPES[unit.type].name, key = `${name} : ${unit.end}`; groups.set(key, (groups.get(key) || 0) + 1); } const life = engagementReport(game).nature; return [...[...groups].map(([key, n]) => n > 1 ? `${key} × ${n}` : key), ...(life ? life.list.map(item => `${item.name} : ${item.lost ? `${item.lost} perdu${item.lost > 1 ? 's' : ''} sur ${item.of}` : item.seen ? 'relevé' : 'non relevé'}`) : [])].join(' · '); };
