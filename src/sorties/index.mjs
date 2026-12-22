/** The only registration point of the shared sorties. A new mission adds one import and one entry. */
import { registerSorties } from './engine.mjs';
import { MI15_RULES } from './mi15.mjs';

const ALL = [MI15_RULES];
registerSorties(ALL);
export const SORTIE_IDS = Object.freeze(ALL.map(rules => rules.id));
