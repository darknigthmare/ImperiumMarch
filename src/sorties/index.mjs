/** The only registration point of the shared sorties. A new mission adds one import and one entry. */
import { registerSorties } from './engine.mjs';
import { MI15_RULES } from './mi15.mjs';
import { MI16_RULES } from './mi16.mjs';
import { MI17_RULES } from './mi17.mjs';
import { MI18_RULES } from './mi18.mjs';
import { MI19_RULES } from './mi19.mjs';
import { MI20_RULES } from './mi20.mjs';

const ALL = [MI15_RULES, MI16_RULES, MI17_RULES, MI18_RULES, MI19_RULES, MI20_RULES];
registerSorties(ALL);
export const SORTIE_IDS = Object.freeze(ALL.map(rules => rules.id));
