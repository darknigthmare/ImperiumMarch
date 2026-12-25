/** One public-command pilot per shared sortie; suites and tools iterate over this map. */
import { pilotMI15 } from './mi15-driver.mjs';
import { pilotMI16 } from './mi16-driver.mjs';
import { pilotMI17, pilotMI18, pilotMI19, pilotMI20 } from './act3-drivers.mjs';
import { pilotMI21, pilotMI22, pilotMI23, pilotMI24 } from './ilex-drivers.mjs';
import { pilotMI25, pilotMI26, pilotMI27, pilotMI28, pilotMI29, pilotMI30, pilotMI31, pilotMI32 } from './act4-drivers.mjs';
export const SORTIE_PILOTS = { MI15: pilotMI15, MI16: pilotMI16, MI17: pilotMI17, MI18: pilotMI18, MI19: pilotMI19, MI20: pilotMI20, MI21: pilotMI21, MI22: pilotMI22, MI23: pilotMI23, MI24: pilotMI24, MI25: pilotMI25, MI26: pilotMI26, MI27: pilotMI27, MI28: pilotMI28, MI29: pilotMI29, MI30: pilotMI30, MI31: pilotMI31, MI32: pilotMI32 };
