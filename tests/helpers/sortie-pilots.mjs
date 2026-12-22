/** One public-command pilot per shared sortie; suites and tools iterate over this map. */
import { pilotMI15 } from './mi15-driver.mjs';
import { pilotMI16 } from './mi16-driver.mjs';
export const SORTIE_PILOTS = { MI15: pilotMI15, MI16: pilotMI16 };
