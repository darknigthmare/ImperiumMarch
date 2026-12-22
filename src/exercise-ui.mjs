/** Cards, adversary sheet and debrief of the training grounds. Reads the rules and the final report, nothing else. */
import { ADVERSARIES } from './adversaries.mjs';
import { ENEMY_TYPES } from './content.mjs';
import { engagementReport } from './engagement-simulation.mjs';

const kinds = mission => [...new Set(mission.engagement.units.map(unit => unit.type))].filter(type => ADVERSARIES[type]);
export function renderExerciseCards(exercises, selected, done) {
  return exercises.map(m => `<button class="mission-card ${m.id === selected ? 'active' : ''}" data-mission="${m.id}" aria-pressed="${m.id === selected}"><span class="mission-number">${m.number}</span><span class="mission-meta"><span>${m.planet.toUpperCase()} / ${m.faction.toUpperCase()}</span>${done(m.id) ? '<span class="mission-check">✓</span>' : ''}</span><h3>${m.name}</h3><span class="mission-footer"><span>${m.difficulty}</span><span>${kinds(m).length} ADVERSAIRES</span></span></button>`).join('');
}
export function renderAdversarySheet(mission) {
  return `<p class="muted">${mission.description}</p><dl class="adversary-sheet">${kinds(mission).map(type => `<div><dt>${ADVERSARIES[type].name}</dt><dd><b>Signe</b> ${ADVERSARIES[type].tell}</dd><dd><b>Réponse</b> ${ADVERSARIES[type].answer}</dd></div>`).join('')}</dl>`;
}
export function exerciseStats(game) {
  const r = engagementReport(game);
  return [['ARRÊTÉS SANS MOURIR', r.spared], ...(r.people ? [['PERSONNES SAUVES', `${r.people - r.lost} / ${r.people}`]] : []), ...(r.docs !== null ? [['DOSSIERS LISIBLES', `${r.docs} / 6`]] : []), ...(r.executed ? [['TOUCHÉS APRÈS REDDITION', r.executed]] : [])];
}
export const exerciseSummary = game => { const groups = new Map(); for (const unit of engagementReport(game).units) { const name = ADVERSARIES[unit.type]?.name || ENEMY_TYPES[unit.type].name, key = `${name} : ${unit.end}`; groups.set(key, (groups.get(key) || 0) + 1); } return [...groups].map(([key, n]) => n > 1 ? `${key} × ${n}` : key).join(' · '); };
