/** One public-command pilot per shared sortie; suites and tools iterate over this map. */
import { pilotMI15 } from './mi15-driver.mjs';
import { pilotMI16 } from './mi16-driver.mjs';
import { pilotMI17, pilotMI18, pilotMI19, pilotMI20 } from './act3-drivers.mjs';
export const SORTIE_PILOTS = { MI15: pilotMI15, MI16: pilotMI16, MI17: pilotMI17, MI18: pilotMI18, MI19: pilotMI19, MI20: pilotMI20 };
