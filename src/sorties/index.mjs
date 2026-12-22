/** The only registration point of the shared sorties. A new mission adds one import and one entry. */
import { registerSorties } from './engine.mjs';
import { MI15_RULES } from './mi15.mjs';
import { MI16_RULES } from './mi16.mjs';
import { MI17_RULES } from './mi17.mjs';
import { MI18_RULES } from './mi18.mjs';
import { MI19_RULES } from './mi19.mjs';
import { MI20_RULES } from './mi20.mjs';
import { MI21_RULES } from './mi21.mjs';
import { MI22_RULES } from './mi22.mjs';
import { MI23_RULES } from './mi23.mjs';
import { MI24_RULES } from './mi24.mjs';
import { MI25_RULES } from './mi25.mjs';
import { MI26_RULES } from './mi26.mjs';
import { MI27_RULES } from './mi27.mjs';
import { MI28_RULES } from './mi28.mjs';
import { MI29_RULES } from './mi29.mjs';
import { MI30_RULES } from './mi30.mjs';
import { MI31_RULES } from './mi31.mjs';
import { MI32_RULES } from './mi32.mjs';

const ALL = [MI15_RULES, MI16_RULES, MI17_RULES, MI18_RULES, MI19_RULES, MI20_RULES, MI21_RULES, MI22_RULES, MI23_RULES, MI24_RULES, MI25_RULES, MI26_RULES, MI27_RULES, MI28_RULES, MI29_RULES, MI30_RULES, MI31_RULES, MI32_RULES];
registerSorties(ALL);
export const SORTIE_IDS = Object.freeze(ALL.map(rules => rules.id));
