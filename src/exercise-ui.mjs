/** Cards, adversary sheet and debrief of the training grounds. Reads the rules and the final report, nothing else. */
import { ADVERSARIES } from './adversaries.mjs';
import { VEHICLES, FRIENDS } from './vehicles.mjs';
import { LIVING } from './biotope.mjs';
import { ENEMY_TYPES } from './content.mjs';
import { engagementReport } from './engagement-simulation.mjs';

const SHEET = { ...ADVERSARIES, ...VEHICLES, ...FRIENDS, ...LIVING };
const kinds = mission => [...new Set([...mission.engagement.units, ...(mission.engagement.rigs || []), ...(mission.engagement.nature?.life || [])].map(unit => unit.type))].filter(type => SHEET[type]);
const counted = mission => { const n = mission.engagement.nature ? new Set(mission.engagement.nature.life.map(item => item.type)).size : kinds(mission).length, what = mission.engagement.nature ? 'ESPÈCE' : kinds(mission)[0].startsWith('VE') ? 'VÉHICULE' : 'ADVERSAIRE'; return `${n} ${what}${n > 1 ? 'S' : ''}`; };
export function renderExerciseCards(exercises, selected, done) {
  return exercises.map(m => `<button class="mission-card ${m.id === selected ? 'active' : ''}" data-mission="${m.id}" aria-pressed="${m.id === selected}"><span class="mission-number">${m.number}</span><span class="mission-meta"><span>${m.planet.toUpperCase()} / ${m.faction.toUpperCase()}</span>${done(m.id) ? '<span class="mission-check">✓</span>' : ''}</span><h3>${m.name}</h3><span class="mission-footer"><span>${m.difficulty}</span><span>${counted(m)}</span></span></button>`).join('');
}
export function renderAdversarySheet(mission) {
  return `<p class="muted">${mission.description}</p><dl class="adversary-sheet">${kinds(mission).map(type => `<div><dt>${SHEET[type].name}${SHEET[type].friend ? ' <small>À PROTÉGER</small>' : ''}</dt><dd><b>Signe</b> ${SHEET[type].tell}</dd><dd><b>Réponse</b> ${SHEET[type].answer}</dd></div>`).join('')}</dl>`;
}
export function exerciseStats(game) {
  const r = engagementReport(game);
  return [...(r.nature ? [['ESPÈCES RELEVÉES', `${r.nature.seen} / ${r.nature.species}`], ['BÊTES PERDUES', r.nature.harmed], ['PLANTES BRISÉES', r.nature.broken]] : []), ...(r.units.length ? [['ARRÊTÉS SANS MOURIR', r.spared]] : []), ...(r.people ? [['PERSONNES SAUVES', `${r.people - r.lost} / ${r.people}`]] : []), ...r.rigs.map(rig => [rig.name.toUpperCase(), rig.of ? `${rig.end} · ${rig.load} / ${rig.of} ${rig.unit}` : rig.end]), ...(r.sowing !== null ? [['TRANSMISSION DU SILLON', r.sowing ? 'entière' : 'cassée']] : []), ...(r.docs !== null ? [['DOSSIERS LISIBLES', `${r.docs} / 6`]] : []), ...(r.executed ? [['TOUCHÉS APRÈS REDDITION', r.executed]] : [])];
}
export const exerciseSummary = game => { const groups = new Map(); for (const unit of engagementReport(game).units) { const name = SHEET[unit.type]?.name || ENEMY_TYPES[unit.type].name, key = `${name} : ${unit.end}`; groups.set(key, (groups.get(key) || 0) + 1); } const life = engagementReport(game).nature; return [...[...groups].map(([key, n]) => n > 1 ? `${key} × ${n}` : key), ...(life ? life.list.map(item => `${item.name} : ${item.lost ? `${item.lost} perdu${item.lost > 1 ? 's' : ''} sur ${item.of}` : item.seen ? 'relevé' : 'non relevé'}`) : [])].join(' · '); };
