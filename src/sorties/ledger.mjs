/**
 * What the finished reports say about La Veilleuse, its crew and its evidence.
 * Everything here is recomputed from the reports in order; the save only holds a copy to compare.
 */
import { sortieRules } from './engine.mjs';

export const SHIP_SEATS = 16;
const CREW = ['tess', 'sami', 'ilan', 'hela', 'kader', 'milo', 'jun'];
/** `ids` is the ordered list of shared sorties. */
export function shipLedger(completed, ids) {
  const state = { cargo: [], crew: Object.fromEntries(CREW.map(id => [id, { alive: true, state: 'indemne' }])), defected: false };
  for (const id of ids) if (completed[id]) sortieRules(id).ledger?.(state, completed[id]);
  return state;
}
export const seatsUsed = cargo => cargo.reduce((n, entry) => n + entry.slots, 0);
export const holdHas = (cargo, ref) => cargo.some(entry => entry.ref === ref);
/** Health of a crew member as the save spells it. */
export const crewStateOf = hp => hp <= 0 ? 'mort' : hp <= 25 ? 'critique' : hp <= 50 ? 'blessé' : hp < 75 ? 'éraflé' : 'indemne';
