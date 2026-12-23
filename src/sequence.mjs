/**
 * Short scenes played in the game's own engine, in the places the player crossed.
 * A scene restores what a signed report holds: who stood where, what was broken. It invents nobody and writes nothing.
 */
import { createGame } from './simulation.mjs';
import { atmosphereAt } from './atmosphere-model.mjs';
import { sortieRules } from './sorties/engine.mjs';

/** The world as a report left it. `bare` keeps only the land: no person, no object, no force. */
export function tableau(missionId, receipt, { bare = false, weather } = {}) {
  const state = createGame({ missionId, walkerId: receipt?.walkerId || 'WK01', seed: 1, campaignContext: receipt?.sortieContext }), seen = receipt?.roster;
  state.projectiles = []; state.particles = []; state.pickups = [];
  if (bare || !seen) { Object.assign(state.sortie, { parts: {}, people: {} }); state.enemies = []; }
  else {
    for (const kind of ['parts', 'people', 'jobs', 'alerts', 'clocks', 'flags', 'loads', 'gauges']) for (const [id, was] of Object.entries(seen[kind] || {})) state.sortie[kind][id] = was && typeof was === 'object' ? { ...state.sortie[kind][id], ...was } : was;
    for (const was of seen.forces || []) { const unit = state.enemies.find(e => e.id === was.id); if (unit) Object.assign(unit, was); }
    state.decision.resolved = true; state.decision.choice = receipt.choice; state.elapsed = receipt.elapsed;
  }
  if (weather) state.elapsed = weatherTime(missionId, state.planetId, weather);
  return state;
}
/** The brightest or the heaviest minute the sky of this mission really has. */
export function weatherTime(missionId, planetId, mood) {
  let best = 0, score = -Infinity;
  for (let t = 0; t <= 900; t += 15) { const { sunlight } = atmosphereAt({ missionId, planetId, time: t }), value = mood === 'clear' ? sunlight : -sunlight; if (value > score) { score = value; best = t; } }
  return best;
}

/** Where each epilogue is seen: a report that knows the place, or its bare land. */
const VIEWS = {
  'Quai d’Aval': ['CT03', 1500], 'Verger de Thyr': ['CT05', 1700], 'Atelier des Mains Noires': ['CT08', 1600],
  'Observatoire de Sereis': ['MI17', 5560], 'Jardins d’Ilex': ['MI22', 2330], 'Plaine du Sillon': ['MI25', 4000], Orthe: ['MI30', 2780],
};
const SERVICE = { 'Quai d’Aval': 'nacre', 'Verger de Thyr': 'thyr', 'Atelier des Mains Noires': 'kharon', 'Observatoire de Sereis': 'sereis', 'Jardins d’Ilex': 'ilex', 'Plaine du Sillon': 'meridien' };
/** What the camera shows once a turning point is over, and which line of the report is read there. */
const AFTER = {
  MI16: [[2000, 'samiLine'], [3780, 'ilanLine'], [5250, 'tessLine']],
  MI20: [[2380, 'samiLine'], [4300, 'ilanLine']],
  MI31: [[2560, 'samiLine'], [4300, 'ilanLine'], [5000, 'tessLine']],
  MI32: [[2100, 'tessLine'], [4180, 'ilanLine']],
};
export const SCENE_MISSIONS = Object.freeze(Object.keys(AFTER));
/** Reading time: two and a half words a second, never under five seconds. */
export const readingTime = text => Math.max(5, 2 + text.split(/\s+/).length / 2.5);

export function sequenceFor(receipt, dossier = {}) {
  if (!receipt || !AFTER[receipt.missionId]) return [];
  const state = tableau(receipt.missionId, receipt), shots = AFTER[receipt.missionId].map(([x, line]) => ({ state, x, place: state.mission.name, text: receipt[line] }));
  const closing = sortieRules(receipt.missionId).ui.closing?.(receipt);
  for (const { place, text } of closing?.places || []) {
    const [missionId, x] = VIEWS[place], known = dossier.completed?.[missionId] || dossier.contracts?.[missionId];
    const held = place === 'Orthe' ? receipt.networkKept : receipt.sortieContext.services[SERVICE[place]];
    shots.push({ state: tableau(missionId, known, { weather: held ? 'clear' : 'heavy' }), x, place, text, held });
  }
  if (closing) shots.push({ state, x: 3400, place: closing.title, text: closing.cost });
  return shots.map(shot => ({ ...shot, seconds: readingTime(shot.text) }));
}
/** A slow push along the ground; it stands still when motion is reduced. */
export function shotCamera(shot, time, reducedMotion = false) {
  const most = Math.max(0, shot.state.mission.length - 1500), drift = reducedMotion ? 0 : (time / shot.seconds - .5) * 180;
  return Math.max(0, Math.min(most, shot.x - 800 + drift));
}
/** The train went over the broken track: the defeat is shown before it is reported. The state is the one just lost. */
export function lossScene(game) {
  if (game?.status !== 'lost' || !game.train || game.train.x < game.train.breakX) return [];
  return [{ state: structuredClone(game), x: game.train.x - 120, place: 'La voie rompue', text: game.outcome, derail: true, seconds: readingTime(game.outcome) }];
}
/** The reconnaissance shown with the orders: the first third of the ground, there and back. */
export function scoutCamera(state, time, reducedMotion = false) {
  const reach = Math.max(0, Math.min(state.mission.length - 1500, state.mission.length * .35)); return reducedMotion ? 0 : reach * (1 - Math.cos(time * .16)) / 2;
}
