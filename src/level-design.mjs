/**
 * Level plans: authored beats, landmarks and set dressing for every playable mission.
 * Reads an untouched copy of the mission to keep every playable object clear. No collision,
 * no population, no saved field: the simulation never knows that a piece exists.
 */
import { ALL_MISSIONS } from './content.mjs';
import { createGame, groundUnder } from './simulation.mjs';
import { KIT, KIT_PLANETS, bakedPiece, clearLevelKit, levelKitReady } from './level-kit.mjs';

const W = 1600, FAR = .5, FRONT = 1.3;
const hash = n => { const x = Math.sin(n * 113.17 + 19.31) * 35758.5453; return x - Math.floor(x); };

/** Beat kinds set the rhythm: dense where the player breathes, open where the player fights or reads. No enemy starts in a rest. */
export const BEATS = Object.freeze({
  approach: { step: 400, front: true }, arena: { step: 720, front: false }, rest: { step: 290, front: true },
  reveal: { step: 560, front: false }, exit: { step: 380, front: true },
});

/**
 * beats: [start, kind]. far: landmarks seen before their place is reached, aligned on it at screen centre.
 * set: large pieces behind the route. Every x is a world position.
 */
export const LEVEL_PLANS = Object.freeze({
  op01: { beats: [[0, 'approach'], [1250, 'arena'], [1760, 'rest'], [2420, 'arena'], [3300, 'approach'], [3780, 'arena'], [4460, 'rest'], [5300, 'exit']],
    far: [['pylons', 620], ['headframe', 1560], ['arch', 2240], ['pylons', 2860], ['conveyor', 3500], ['headframe', 4170], ['ruin', 4800], ['arch', 5760]],
    set: [['windwall', 560], ['ruin', 1180], ['conveyor', 2520], ['pylons', 3340], ['ruin', 4760], ['arch', 5050]] },
  op02: { beats: [[0, 'approach'], [900, 'arena'], [1750, 'rest'], [2380, 'arena'], [3250, 'reveal'], [3800, 'arena'], [4900, 'rest'], [5500, 'exit']],
    far: [['stilthouses', 520], ['nettower', 1240], ['stilthouses', 2180], ['seawall', 2860], ['lighthouse', 3440], ['hull', 4240], ['stilthouses', 4950], ['lighthouse', 6160]],
    set: [['nettower', 620], ['seawall', 1500], ['hull', 2620], ['jetty', 3120], ['seawall', 4260], ['stilthouses', 5020], ['nettower', 5780]] },
  op03: { beats: [[0, 'approach'], [880, 'arena'], [1760, 'rest'], [2300, 'arena'], [3080, 'reveal'], [3900, 'arena'], [4900, 'rest'], [5400, 'exit']],
    far: [['column', 560], ['watchpost', 1300], ['dwelling', 2180], ['column', 2760], ['watchpost', 3290], ['rootarch', 4260], ['dwelling', 5000], ['column', 5980]],
    set: [['rootarch', 640], ['trunk', 1480], ['terrace', 2560], ['watchpost', 3050], ['rootarch', 4240], ['dwelling', 4900], ['trunk', 5660]] },
  MI01: { beats: [[0, 'approach'], [700, 'reveal'], [1390, 'arena'], [2680, 'rest'], [3000, 'arena'], [4250, 'reveal'], [4800, 'exit']],
    far: [['conveyor', 480], ['pylons', 1200], ['arch', 1900], ['ruin', 2780], ['pylons', 3400], ['headframe', 4520], ['ruin', 5050]],
    set: [['windwall', 480], ['ruin', 1640], ['conveyor', 2080], ['pylons', 3260], ['windwall', 4050]] },
  MI02: { beats: [[0, 'approach'], [760, 'arena'], [2000, 'reveal'], [2700, 'arena'], [4300, 'reveal'], [4800, 'exit']],
    far: [['arch', 420], ['headframe', 1020], ['conveyor', 1700], ['pylons', 2400], ['arch', 3080], ['headframe', 3800], ['pylons', 4560], ['conveyor', 5150]], set: [] },
  // MI03 asks which building is which: no other building stands on this route.
  MI03: { beats: [[0, 'approach'], [1000, 'reveal'], [1640, 'arena'], [2350, 'reveal'], [2950, 'arena'], [3560, 'reveal'], [4180, 'rest'], [4750, 'exit']],
    far: [['pylons', 480], ['pylons', 1260], ['headframe', 1900], ['arch', 2580], ['conveyor', 3180], ['headframe', 3780], ['pylons', 4400], ['arch', 4950]],
    set: [['conveyor', 640], ['arch', 1560], ['headframe', 2200], ['pylons', 2920], ['conveyor', 3440], ['headframe', 4120]] },
  MI04: { beats: [[0, 'approach'], [820, 'reveal'], [1420, 'arena'], [2400, 'reveal'], [2900, 'arena'], [3200, 'rest'], [3800, 'reveal'], [4300, 'arena'], [4800, 'exit']],
    far: [['headframe', 520], ['conveyor', 1180], ['pylons', 1860], ['headframe', 2700], ['ruin', 3340], ['pylons', 4060], ['arch', 5060]],
    set: [['ruin', 560], ['conveyor', 1160], ['windwall', 2080], ['ruin', 3040], ['pylons', 3780], ['windwall', 4800]] },
  MI05: { beats: [[0, 'approach'], [900, 'reveal'], [1600, 'arena'], [2300, 'reveal'], [3000, 'arena'], [4080, 'rest'], [4400, 'exit']],
    far: [['stilthouses', 460], ['lighthouse', 1130], ['hull', 1840], ['nettower', 2500], ['stilthouses', 3080], ['seawall', 3720], ['lighthouse', 4640]],
    set: [['jetty', 560]] },
  // MI06 follows two inhabited houses: no other house in sight.
  MI06: { beats: [[0, 'approach'], [700, 'reveal'], [1400, 'rest'], [1950, 'arena'], [3000, 'rest'], [3440, 'arena'], [3900, 'reveal'], [4400, 'exit']],
    far: [['nettower', 480], ['hull', 1220], ['nettower', 1760], ['seawall', 2560], ['hull', 3240], ['lighthouse', 4140], ['seawall', 4950]],
    set: [['nettower', 520], ['hull', 3060], ['seawall', 3800], ['jetty', 4380], ['nettower', 4820]] },
  MI07: { beats: [[0, 'approach'], [740, 'reveal'], [1300, 'arena'], [2280, 'rest'], [2750, 'reveal'], [3350, 'arena'], [4400, 'reveal'], [5000, 'rest'], [5600, 'exit']],
    far: [['stilthouses', 460], ['hull', 1060], ['seawall', 1840], ['nettower', 2480], ['stilthouses', 3060], ['seawall', 3720], ['lighthouse', 4620], ['stilthouses', 5220], ['nettower', 5960]],
    set: [['hull', 500], ['seawall', 1480], ['nettower', 2240], ['seawall', 3400], ['nettower', 4320], ['jetty', 4940], ['hull', 5680]] },
  MI08: { beats: [[0, 'approach'], [900, 'reveal'], [6300, 'exit']],
    far: [['nettower', 460], ['seawall', 1160], ['stilthouses', 1700], ['stilthouses', 2320], ['hull', 3060], ['lighthouse', 3700], ['nettower', 4240], ['seawall', 4780], ['hull', 5400], ['lighthouse', 6120]],
    set: [['jetty', 520]] },
  // MI09 and MI10 count their dwellings: the scenery adds none.
  MI09: { beats: [[0, 'approach'], [900, 'reveal'], [1600, 'rest'], [2150, 'reveal'], [3300, 'reveal'], [4000, 'arena'], [5280, 'rest'], [5900, 'exit']],
    far: [['terrace', 480], ['column', 1260], ['terrace', 1980], ['watchpost', 2420], ['rootarch', 3060], ['column', 3580], ['terrace', 4260], ['column', 4900], ['watchpost', 5660]],
    set: [['trunk', 4240], ['terrace', 4720], ['rootarch', 5160]] },
  MI10: { beats: [[0, 'approach'], [700, 'reveal'], [2300, 'reveal'], [3100, 'arena'], [4450, 'reveal'], [5200, 'rest'], [5880, 'exit']],
    far: [['watchpost', 520], ['column', 1100], ['watchpost', 1720], ['rootarch', 2340], ['terrace', 2960], ['column', 3620], ['terrace', 4260], ['rootarch', 4960], ['terrace', 5480], ['column', 6060]],
    set: [['watchpost', 1100], ['terrace', 1700], ['trunk', 3720]] },
  MI11: { beats: [[0, 'approach'], [600, 'reveal'], [1700, 'rest'], [2100, 'reveal'], [2800, 'reveal'], [3700, 'arena'], [4920, 'rest'], [5700, 'exit']],
    far: [['column', 460], ['rootarch', 1120], ['column', 1600], ['terrace', 2360], ['watchpost', 2900], ['dwelling', 3520], ['rootarch', 4160], ['column', 4800], ['dwelling', 5420], ['terrace', 6080]],
    set: [['trunk', 890], ['column', 1350], ['rootarch', 4180], ['terrace', 4860], ['dwelling', 5210]] },
  MI12: { beats: [[0, 'approach'], [1250, 'reveal'], [1750, 'rest'], [2450, 'reveal'], [2950, 'rest'], [3450, 'reveal'], [4000, 'arena'], [4900, 'rest'], [5750, 'exit']],
    far: [['column', 560], ['watchpost', 1480], ['rootarch', 2060], ['watchpost', 2690], ['dwelling', 3200], ['watchpost', 3750], ['column', 4400], ['terrace', 5050], ['rootarch', 5980]],
    set: [['rootarch', 1000], ['terrace', 2240], ['dwelling', 3000], ['trunk', 4600], ['rootarch', 5140], ['column', 5560]] },
  MI13: { beats: [[0, 'approach'], [860, 'reveal'], [1700, 'reveal'], [2500, 'arena'], [3300, 'reveal'], [4120, 'arena'], [5000, 'reveal'], [6100, 'exit']],
    far: [['columns', 520], ['furnace', 1780], ['columns', 2900], ['furnace', 3710], ['kiln', 4600], ['hoppers', 5560], ['columns', 6780]],
    set: [['columns', 640], ['kiln', 2960], ['columns', 4240], ['pipebridge', 6500]] },
  MI14: { beats: [[0, 'approach'], [860, 'reveal'], [1600, 'rest'], [2450, 'arena'], [3400, 'reveal'], [4200, 'reveal'], [5050, 'rest'], [5750, 'exit']],
    far: [['columns', 460], ['kiln', 1240], ['furnace', 2140], ['columns', 3150], ['furnace', 3940], ['hoppers', 4760], ['columns', 5980]],
    set: [['kiln', 1090], ['columns', 2700]] },
  // Three underground halls: the outside is seen only on the entry, the two stairs and the exit.
  MI15: { beats: [[0, 'approach'], [1250, 'reveal'], [2250, 'arena'], [2430, 'rest'], [2750, 'reveal'], [3450, 'arena'], [3700, 'rest'], [4000, 'reveal'], [4780, 'arena'], [5000, 'rest'], [5900, 'exit']],
    far: [['columns', 420], ['furnace', 1080], ['columns', 1800], ['kiln', 2550], ['columns', 3200], ['furnace', 3850], ['columns', 4500], ['hoppers', 5060], ['furnace', 5760], ['columns', 6300]],
    set: [['columns', 860]] },
  // The quay: two halls of waiting people and crates, then the open berth where the ship sits.
  MI16: { beats: [[0, 'approach'], [800, 'reveal'], [1400, 'arena'], [2130, 'rest'], [3380, 'reveal'], [4500, 'reveal'], [5100, 'rest'], [5450, 'exit']],
    far: [['columns', 420], ['furnace', 1080], ['hoppers', 1620], ['columns', 2300], ['kiln', 3000], ['columns', 3700], ['furnace', 4300], ['columns', 4980], ['hoppers', 5700]],
    set: [] },
  MI17: { beats: [[0, 'approach'], [700, 'reveal'], [1300, 'rest'], [2000, 'reveal'], [2700, 'arena'], [4100, 'reveal'], [4900, 'approach'], [5400, 'reveal'], [5760, 'exit']],
    far: [['drill', 480], ['icecliff', 1240], ['dish', 1980], ['icecliff', 2560], ['crystals', 3200], ['icecliff', 3900], ['drill', 4560], ['crystals', 5120], ['dish', 5660]], set: [['icecliff', 480]] },
  MI18: { beats: [[0, 'approach'], [900, 'reveal'], [1700, 'reveal'], [2700, 'reveal'], [3340, 'arena'], [3760, 'reveal'], [4400, 'rest'], [5400, 'exit']],
    far: [['icecliff', 460], ['dish', 1480], ['crystals', 2100], ['refuge', 2900], ['drill', 3620], ['icecliff', 4260], ['crystals', 4900], ['icecliff', 5600]], set: [['icecliff', 1000], ['crystals', 5150]] },
  MI19: { beats: [[0, 'approach'], [760, 'reveal'], [1400, 'reveal'], [2500, 'reveal'], [3000, 'arena'], [4560, 'reveal'], [5300, 'exit']],
    far: [['icecliff', 480], ['dish', 1120], ['crystals', 1780], ['drill', 2660], ['icecliff', 3340], ['crystals', 4060], ['refuge', 4760], ['icecliff', 5480]], set: [] },
  MI20: { beats: [[0, 'approach'], [900, 'rest'], [1500, 'reveal'], [3520, 'arena'], [4900, 'exit']],
    far: [['icecliff', 460], ['drill', 1080], ['dish', 1760], ['icecliff', 2400], ['crystals', 3100], ['icecliff', 3820], ['drill', 4460], ['icecliff', 5200]], set: [['icecliff', 780]] },
  MI21: { beats: [[0, 'approach'], [700, 'rest'], [1240, 'reveal'], [2160, 'reveal'], [3120, 'reveal'], [3900, 'arena'], [4560, 'reveal'], [5240, 'exit']],
    far: [['terraces', 520], ['greenhouse', 1180], ['lattice', 1900], ['bridge', 2700], ['resonator', 3380], ['terraces', 4100], ['greenhouse', 4760], ['lattice', 5420]], set: [] },
  MI22: { beats: [[0, 'approach'], [660, 'rest'], [1160, 'reveal'], [1960, 'reveal'], [2760, 'reveal'], [3560, 'arena'], [4440, 'reveal'], [4980, 'exit']],
    far: [['greenhouse', 480], ['resonator', 1120], ['terraces', 1720], ['lattice', 2380], ['greenhouse', 3060], ['bridge', 3760], ['terraces', 4440], ['resonator', 5120]], set: [] },
  MI23: { beats: [[0, 'approach'], [700, 'reveal'], [1200, 'arena'], [2200, 'reveal'], [3700, 'reveal'], [4480, 'arena'], [4980, 'exit']],
    far: [['lattice', 460], ['terraces', 1120], ['greenhouse', 1800], ['resonator', 2440], ['terraces', 3160], ['bridge', 3880], ['greenhouse', 4560], ['lattice', 5180]], set: [] },
  MI24: { beats: [[0, 'approach'], [800, 'rest'], [1500, 'reveal'], [2100, 'reveal'], [2900, 'arena'], [4300, 'reveal'], [4860, 'arena'], [5500, 'exit']],
    far: [['terraces', 460], ['resonator', 1080], ['lattice', 1680], ['greenhouse', 2420], ['resonator', 3080], ['bridge', 3780], ['resonator', 4480], ['terraces', 5180], ['greenhouse', 5760]], set: [] },
  MI25: { beats: [[0, 'approach'], [560, 'rest'], [1300, 'reveal'], [2620, 'arena'], [3340, 'reveal'], [3860, 'arena'], [4300, 'reveal'], [5380, 'exit']],
    far: [['barn', 500], ['levee', 1160], ['silo', 1840], ['orchard', 2480], ['barn', 3140], ['levee', 3720], ['orchard', 4420], ['barn', 5020], ['silo', 5600]], set: [] },
  MI26: { beats: [[0, 'approach'], [700, 'rest'], [1180, 'reveal'], [1760, 'arena'], [2080, 'reveal'], [3620, 'arena'], [4120, 'reveal'], [4820, 'approach'], [5180, 'exit']],
    far: [['sluice', 420], ['lock', 1080], ['silo', 1780], ['levee', 3740], ['lock', 4380], ['sluice', 4900], ['barn', 5380]], set: [] },
  MI27: { beats: [[0, 'approach'], [500, 'rest'], [1120, 'arena'], [1780, 'reveal'], [2360, 'approach'], [2960, 'reveal'], [3820, 'reveal'], [4500, 'approach'], [5400, 'arena']],
    far: [['barn', 480], ['silo', 1120], ['barn', 1800], ['levee', 2460], ['barn', 3120], ['orchard', 3820], ['barn', 4480], ['levee', 5140]], set: [] },
  MI28: { beats: [[0, 'approach'], [620, 'arena'], [1000, 'rest'], [1500, 'reveal'], [2640, 'arena'], [2960, 'reveal'], [4900, 'arena'], [5480, 'exit']],
    far: [['levee', 460], ['silo', 1120], ['barn', 1720], ['orchard', 2320], ['silo', 2940], ['levee', 3580], ['barn', 4220], ['orchard', 4860], ['levee', 5480]], set: [] },
  MI29: { beats: [[0, 'approach'], [680, 'rest'], [1240, 'reveal'], [2380, 'arena'], [2720, 'reveal'], [3960, 'rest'], [4840, 'arena'], [5300, 'exit']],
    far: [['arch', 440], ['checkpoint', 1100], ['vault', 2620], ['conduit', 4600], ['ministry', 5240]], set: [] },
  MI30: { beats: [[0, 'approach'], [800, 'rest'], [1360, 'reveal'], [2240, 'reveal'], [3700, 'approach'], [4260, 'reveal'], [5000, 'arena'], [5460, 'exit']],
    far: [['ministry', 480], ['stairs', 1080], ['arch', 1860], ['vault', 3980], ['stairs', 4880], ['ministry', 5440]], set: [] },
  MI31: { beats: [[0, 'approach'], [720, 'rest'], [1440, 'reveal'], [2060, 'reveal'], [3260, 'arena'], [4460, 'rest'], [5080, 'reveal'], [5420, 'exit']],
    far: [['arch', 460], ['checkpoint', 1160], ['stairs', 3080], ['arch', 3800], ['vault', 4460], ['conduit', 5520]], set: [] },
  MI32: { beats: [[0, 'approach'], [700, 'rest'], [1240, 'reveal'], [1900, 'arena'], [2200, 'reveal'], [3700, 'reveal'], [5240, 'arena'], [5760, 'exit']],
    far: [['conduit', 460], ['arch', 1140], ['vault', 2420], ['ministry', 3640], ['stairs', 5080], ['arch', 5760]], set: [] },
  CT01: { beats: [[0, 'approach'], [700, 'rest'], [1420, 'reveal'], [2420, 'arena'], [3420, 'exit']],
    far: [['headframe', 460], ['pylons', 1120], ['conveyor', 2560], ['arch', 3060], ['headframe', 3800]], set: [] },
  CT02: { beats: [[0, 'approach'], [740, 'reveal'], [2240, 'arena'], [3440, 'exit']],
    far: [['pylons', 460], ['headframe', 1080], ['conveyor', 1760], ['pylons', 2420], ['arch', 3700]], set: [] },
  CT03: { beats: [[0, 'approach'], [900, 'reveal'], [1700, 'arena'], [3080, 'approach'], [3300, 'reveal'], [3660, 'exit']],
    far: [['seawall', 460], ['lighthouse', 1240], ['nettower', 1660], ['hull', 2640], ['seawall', 3080], ['lighthouse', 3860]], set: [] },
  CT04: { beats: [[0, 'approach'], [1100, 'reveal'], [2660, 'arena'], [3080, 'reveal'], [3560, 'exit']],
    far: [['nettower', 460], ['seawall', 1140], ['lighthouse', 1660], ['hull', 2800], ['nettower', 3700]], set: [] },
  CT05: { beats: [[0, 'approach'], [640, 'reveal'], [1700, 'arena'], [2300, 'approach'], [2800, 'arena'], [3460, 'exit']],
    far: [['column', 460], ['rootarch', 1440], ['column', 2040], ['watchpost', 2680], ['column', 3780]], set: [] },
  CT06: { beats: [[0, 'approach'], [800, 'reveal'], [1500, 'reveal'], [2640, 'arena'], [3380, 'exit']],
    far: [['column', 460], ['rootarch', 1160], ['column', 2640], ['watchpost', 3180]], set: [] },
  CT07: { beats: [[0, 'arena'], [800, 'reveal'], [2760, 'arena'], [3280, 'exit']],
    far: [['columns', 460], ['furnace', 1160], ['columns', 2900], ['furnace', 3420]], set: [] },
  CT08: { beats: [[0, 'approach'], [720, 'rest'], [1180, 'reveal'], [2700, 'arena'], [3640, 'exit']],
    far: [['columns', 460], ['furnace', 1060], ['columns', 1700], ['furnace', 2500], ['columns', 3180], ['furnace', 3840]], set: [] },
  CT09: { beats: [[0, 'approach'], [1240, 'reveal'], [2000, 'reveal'], [2760, 'arena'], [3560, 'exit']],
    far: [['icecliff', 480], ['drill', 1140], ['crystals', 1780], ['dish', 2460], ['icecliff', 3160], ['drill', 3800]], set: [] },
  CT10: { beats: [[0, 'approach'], [1500, 'reveal'], [2660, 'arena'], [3700, 'exit']],
    far: [['icecliff', 480], ['drill', 1140], ['crystals', 1780], ['dish', 2460], ['icecliff', 3160], ['drill', 3800]], set: [] },
  CT11: { beats: [[0, 'approach'], [700, 'rest'], [1100, 'reveal'], [1760, 'arena'], [3500, 'exit']],
    far: [['terraces', 480], ['greenhouse', 1140], ['resonator', 1780], ['lattice', 2460], ['bridge', 3160], ['terraces', 3800]], set: [] },
  CT12: { beats: [[0, 'approach'], [900, 'rest'], [1600, 'reveal'], [2480, 'arena'], [3600, 'exit']],
    far: [['terraces', 480], ['greenhouse', 1140], ['resonator', 1780], ['lattice', 2460], ['bridge', 3160], ['terraces', 3800]], set: [] },
  CT13: { beats: [[0, 'approach'], [1160, 'reveal'], [1860, 'arena'], [3520, 'exit']],
    far: [['levee', 480], ['silo', 1140], ['orchard', 1780], ['barn', 2460], ['levee', 3160], ['silo', 3800]], set: [] },
  CT14: { beats: [[0, 'approach'], [700, 'rest'], [1360, 'reveal'], [2000, 'arena'], [3500, 'exit']],
    far: [['levee', 480], ['silo', 1140], ['orchard', 1780], ['barn', 2460], ['levee', 3160], ['silo', 3800]], set: [] },
  CT15: { beats: [[0, 'arena'], [1160, 'rest'], [1500, 'reveal'], [2440, 'arena'], [3600, 'exit']],
    far: [['arch', 480], ['ministry', 1140], ['conduit', 1780], ['arch', 2460], ['vault', 3160], ['ministry', 3800]], set: [] },
  CT16: { beats: [[0, 'approach'], [900, 'rest'], [1560, 'reveal'], [2900, 'arena'], [3520, 'exit']],
    far: [['arch', 480], ['ministry', 1140], ['conduit', 1780], ['arch', 2460], ['vault', 3160], ['ministry', 3800]], set: [] },
  CT17: { beats: [[0, 'approach'], [900, 'reveal'], [1760, 'rest'], [1900, 'reveal'], [2720, 'arena'], [3900, 'exit']],
    far: [['headframe', 460], ['arch', 1080], ['pylons', 1700], ['conveyor', 2420], ['arch', 3160], ['headframe', 3860]], set: [] },
  CT18: { beats: [[0, 'approach'], [1100, 'reveal'], [2500, 'rest'], [3300, 'exit']],
    far: [['pylons', 460], ['conveyor', 1080], ['arch', 1760], ['headframe', 2480], ['pylons', 3180]], set: [] },
  CT19: { beats: [[0, 'approach'], [820, 'reveal'], [3300, 'arena'], [3780, 'exit']],
    far: [['column', 460], ['terrace', 3560]], set: [] },
  CT20: { beats: [[0, 'approach'], [760, 'rest'], [1240, 'arena'], [2000, 'reveal'], [2860, 'arena'], [3780, 'exit']],
    far: [['columns', 460], ['furnace', 1060], ['columns', 1700], ['furnace', 2500], ['columns', 3080], ['furnace', 3780]], set: [] },
  CT21: { beats: [[0, 'approach'], [520, 'reveal'], [3560, 'arena'], [4120, 'exit']],
    far: [['terraces', 300]], set: [] },
  CT22: { beats: [[0, 'approach'], [560, 'reveal'], [2200, 'rest'], [3100, 'reveal'], [4060, 'exit']],
    far: [['icecliff', 480], ['drill', 1140], ['crystals', 1780], ['icecliff', 2460]], set: [] },
  CT23: { beats: [[0, 'approach'], [600, 'arena'], [1300, 'reveal'], [2000, 'arena'], [3240, 'exit']],
    far: [['arch', 480], ['ministry', 1140], ['conduit', 1780], ['vault', 2700], ['ministry', 3400]], set: [] },
  CT24: { beats: [[0, 'approach'], [420, 'reveal'], [1440, 'arena'], [3040, 'reveal'], [3800, 'exit']],
    far: [['nettower', 460], ['seawall', 1140], ['lighthouse', 1760], ['hull', 2700], ['seawall', 3500]], set: [] },
  // Training grounds: one adversary at a time comes into play, then the last screen before the exit is quiet.
  EX01: { beats: [[0, 'approach'], [1050, 'arena'], [2200, 'arena'], [3000, 'reveal'], [3900, 'exit']],
    far: [['icecliff', 460], ['drill', 1180], ['crystals', 1860], ['icecliff', 2560], ['drill', 3260], ['icecliff', 4000]], set: [] },
  EX02: { beats: [[0, 'approach'], [1100, 'arena'], [2100, 'arena'], [2800, 'reveal'], [4110, 'exit']],
    far: [['arch', 460], ['ministry', 1160], ['conduit', 1840], ['vault', 2560], ['ministry', 3240], ['arch', 3960]], set: [] },
  EX03: { beats: [[0, 'approach'], [900, 'arena'], [1600, 'arena'], [2500, 'arena'], [3200, 'reveal'], [4110, 'exit']],
    far: [['columns', 460], ['furnace', 1140], ['columns', 1840], ['furnace', 2540], ['columns', 3240], ['furnace', 3960]], set: [] },
  EX04: { beats: [[0, 'approach'], [1100, 'arena'], [2300, 'reveal'], [3050, 'arena'], [4000, 'exit']],
    far: [['nettower', 460], ['seawall', 1140], ['lighthouse', 1840], ['hull', 2560], ['seawall', 3240], ['lighthouse', 3960]], set: [] },
  EX05: { beats: [[0, 'approach'], [1200, 'arena'], [2050, 'reveal'], [2800, 'arena'], [3700, 'approach'], [4130, 'exit']],
    far: [['headframe', 460], ['pylons', 1140], ['conveyor', 1840], ['arch', 2560], ['pylons', 3240], ['headframe', 3960]], set: [] },
  EX06: { beats: [[0, 'approach'], [900, 'reveal'], [1850, 'arena'], [2900, 'reveal'], [3950, 'exit']],
    far: [['column', 460], ['watchpost', 1140], ['column', 1840], ['rootarch', 2560], ['watchpost', 3240], ['column', 3960]], set: [] },
  EX07: { beats: [[0, 'approach'], [900, 'reveal'], [1750, 'arena'], [2250, 'reveal'], [3150, 'arena'], [3900, 'exit']],
    far: [['barn', 460], ['levee', 1140], ['silo', 1840], ['orchard', 2560], ['barn', 3240], ['levee', 3960]], set: [] },
  EX08: { beats: [[0, 'approach'], [900, 'reveal'], [2000, 'arena'], [2800, 'arena'], [3350, 'reveal'], [4000, 'exit']],
    far: [['vault', 460], ['arch', 1140], ['ministry', 1840], ['conduit', 2560], ['vault', 3240], ['arch', 3960]], set: [] },
  EX09: { beats: [[0, 'approach'], [1000, 'arena'], [2050, 'arena'], [2850, 'arena'], [4020, 'exit']],
    far: [['arch', 460], ['ministry', 1140], ['conduit', 1840], ['vault', 2560], ['ministry', 3240], ['arch', 3960]], set: [] },
  EX10: { beats: [[0, 'approach'], [1100, 'arena'], [1900, 'reveal'], [2350, 'arena'], [3200, 'arena'], [4040, 'exit']],
    far: [['nettower', 460], ['seawall', 1140], ['lighthouse', 1840], ['hull', 2560], ['seawall', 3240], ['lighthouse', 3960]], set: [] },
  EX11: { beats: [[0, 'approach'], [1050, 'arena'], [2250, 'reveal'], [2700, 'arena'], [4000, 'exit']],
    far: [['columns', 460], ['furnace', 1140], ['columns', 1840], ['furnace', 2560], ['columns', 3240], ['furnace', 3960]], set: [] },
  EX12: { beats: [[0, 'approach'], [900, 'reveal'], [1400, 'arena'], [2150, 'arena'], [2950, 'arena'], [4000, 'exit']],
    far: [['barn', 460], ['levee', 1140], ['silo', 1840], ['orchard', 2560], ['barn', 3240], ['levee', 3960]], set: [] },
  EX13: { beats: [[0, 'approach'], [1000, 'reveal'], [1450, 'arena'], [2250, 'arena'], [3050, 'arena'], [4000, 'exit']],
    far: [['terraces', 460], ['greenhouse', 1140], ['lattice', 1840], ['bridge', 2560], ['resonator', 3240], ['terraces', 3960]], set: [] },
  EX14: { beats: [[0, 'approach'], [1300, 'arena'], [1950, 'reveal'], [2500, 'arena'], [3950, 'exit']],
    far: [['vault', 460], ['arch', 1140], ['ministry', 1840], ['conduit', 2560], ['vault', 3240], ['arch', 3960]], set: [] },
  EX15: { beats: [[0, 'approach'], [1300, 'reveal'], [2300, 'arena'], [2850, 'rest'], [4040, 'exit']],
    far: [['headframe', 460], ['pylons', 1140], ['conveyor', 1840], ['arch', 2560], ['headframe', 3240], ['pylons', 3960]], set: [] },
  EX16: { beats: [[0, 'approach'], [1400, 'arena'], [2250, 'reveal'], [3200, 'arena'], [4040, 'exit']],
    far: [['nettower', 460], ['seawall', 1140], ['lighthouse', 1840], ['hull', 2560], ['nettower', 3240], ['seawall', 3960]], set: [] },
  EX17: { beats: [[0, 'approach'], [1000, 'arena'], [1950, 'reveal'], [2950, 'arena'], [4040, 'exit']],
    far: [['columns', 460], ['furnace', 1140], ['columns', 1840], ['furnace', 2560], ['columns', 3240], ['furnace', 3960]], set: [] },
  EX18: { beats: [[0, 'approach'], [1000, 'reveal'], [2040, 'arena'], [2900, 'rest'], [4040, 'exit']],
    far: [['icecliff', 460], ['drill', 1140], ['crystals', 1840], ['icecliff', 2560], ['icecliff', 3240], ['drill', 3960]], set: [] },
  EX19: { beats: [[0, 'approach'], [1200, 'arena'], [2300, 'reveal'], [3150, 'arena'], [4040, 'exit']],
    far: [['terraces', 460], ['greenhouse', 1140], ['lattice', 1840], ['bridge', 2560], ['resonator', 3240], ['terraces', 3960]], set: [] },
  EX20: { beats: [[0, 'approach'], [1150, 'arena'], [2300, 'reveal'], [2960, 'arena'], [4040, 'exit']],
    far: [['barn', 460], ['levee', 1140], ['silo', 1840], ['orchard', 2560], ['barn', 3240], ['levee', 3960]], set: [] },
  EX21: { beats: [[0, 'approach'], [900, 'reveal'], [2000, 'arena'], [2950, 'reveal'], [4040, 'exit']],
    far: [['arch', 460], ['ministry', 1140], ['conduit', 1840], ['vault', 2560], ['arch', 3240], ['ministry', 3960]], set: [] },
  EX22: { beats: [[0, 'approach'], [1000, 'reveal'], [1450, 'arena'], [2800, 'reveal'], [4040, 'exit']],
    far: [['furnace', 460], ['columns', 1140], ['furnace', 1840], ['columns', 2560], ['furnace', 3240], ['columns', 3960]], set: [] },
  EX23: { beats: [[0, 'approach'], [1000, 'reveal'], [1900, 'arena'], [2280, 'reveal'], [4040, 'exit']],
    far: [['seawall', 460], ['nettower', 1140], ['hull', 1840], ['lighthouse', 2560], ['seawall', 3240], ['nettower', 3960]], set: [] },
  EX24: { beats: [[0, 'approach'], [1000, 'arena'], [1700, 'reveal'], [2100, 'arena'], [4040, 'exit']],
    far: [['ministry', 460], ['arch', 1140], ['vault', 1840], ['conduit', 2560], ['ministry', 3240], ['arch', 3960]], set: [] },
  EX25: { beats: [[0, 'approach'], [1000, 'reveal'], [1950, 'arena'], [2880, 'reveal'], [3560, 'arena'], [4040, 'exit']],
    far: [['column', 460], ['watchpost', 1140], ['column', 1840], ['rootarch', 2560], ['watchpost', 3240], ['column', 3960]], set: [] },
  EX26: { beats: [[0, 'approach'], [1050, 'arena'], [1950, 'reveal'], [2400, 'arena'], [3100, 'reveal'], [4040, 'exit']],
    far: [['ministry', 460], ['conduit', 1140], ['arch', 1960], ['vault', 3240], ['ministry', 3960]], set: [] },
  EX27: { beats: [[0, 'approach'], [1150, 'arena'], [2250, 'reveal'], [2500, 'arena'], [4040, 'exit']],
    far: [['barn', 460], ['silo', 1140], ['levee', 1840], ['barn', 2560], ['silo', 3240], ['orchard', 3960]], set: [] },
  EX28: { beats: [[0, 'approach'], [900, 'reveal'], [1860, 'arena'], [2300, 'reveal'], [2840, 'arena'], [4040, 'exit']],
    far: [['column', 460], ['rootarch', 1140], ['column', 1840], ['rootarch', 2560], ['column', 3240], ['rootarch', 3960]], set: [] },
});

const IGNORED = new Set(['player', 'walker', 'mission', 'enemies', 'convoy', 'decision', 'events', 'projectiles', 'particles', 'objectives']);
/** Intervals that belong to the mission: objects, supports, interaction points and the exit. */
export function playableIntervals(missionId) {
  const game = createGame({ missionId }), mission = game.mission, out = [], add = (from, to) => out.push([from, to]);
  if (game.train) return [[0, mission.length]]; // The viaduct has no ground beside its deck.
  if (mission.departure) add(mission.departure.intakeX - 90, mission.departure.refugeX + 200); // Open water.
  const visit = (value, depth) => {
    if (!value || typeof value !== 'object' || depth > 6) return;
    if (Array.isArray(value)) { value.forEach(item => visit(item, depth + 1)); return; }
    if (value.x > 0) { const half = Math.max(30, (value.w || 0) / 2); add(value.x - half, value.x + half); }
    for (const [key, item] of Object.entries(value)) {
      if (depth === 0 && IGNORED.has(key)) continue;
      if (typeof item !== 'number') { visit(item, depth + 1); continue; }
      const pair = /^from$/.test(key) ? value.to : /From$/.test(key) ? value[key.replace(/From$/, 'To')] : /^start$/.test(key) ? value.end : undefined;
      if (Number.isFinite(pair) && pair > item && pair <= mission.length) add(item, pair);
      else if (/X$/.test(key) && !/target|anchor|spawn|decision|exit/i.test(key) && item > 0 && item <= mission.length) add(item - 30, item + 30);
    }
  };
  visit(game, 0);
  visit(Object.fromEntries(Object.entries(mission).filter(([key]) => !['enemyPlan', 'ambushTriggerX'].includes(key))), 1);
  add(200, 400); // Arrival: the first screen shows the walker and its feet without competition.
  add(mission.extractionX - 110, mission.extractionX + 110);
  return out.sort((a, b) => a[0] - b[0]);
}

const layouts = new Map();
export function levelLayout(missionId) {
  if (layouts.has(missionId)) return layouts.get(missionId);
  const plan = LEVEL_PLANS[missionId], mission = ALL_MISSIONS.find(item => item.id === missionId);
  if (!plan || !mission) return null;
  const planetId = mission.planetId, kit = KIT[planetId], small = KIT_PLANETS[planetId].small, taken = playableIntervals(missionId);
  const free = (x, half) => x - half > 20 && x + half < mission.length - 20 && taken.every(([from, to]) => x + half <= from || x - half >= to);
  /** Nearest clear place around the authored one, so a moved objective never ends behind a wall. */
  const settle = (x, half, reach) => { for (let d = 0; d <= reach; d += 10) for (const at of [x - d, x + d]) if (free(at, half)) return at; return null; };
  const set = [], clusters = [], front = [], missed = [];
  for (const [part, x] of plan.set) {
    const half = kit[part][0] / 2, scale = [1, .86, .74].find(k => settle(x, half * k + 16, 420) !== null);
    if (!scale) { missed.push([part, x]); continue; }
    const at = settle(x, half * scale + 16, 420);
    set.push({ part, x: at, scale, flip: hash(at) > .5 }); taken.push([at - half * scale, at + half * scale]);
  }
  // Clusters also leave the starting point of each enemy readable, and the installations, mines and boards of the ground.
  const { enemies, engagement } = createGame({ missionId, grounds: true });
  for (const enemy of enemies) taken.push([enemy.x - 70, enemy.x + 70]);
  if (engagement?.overlay) { for (const item of [...engagement.sites, ...(engagement.field?.mines || [])]) taken.push([item.x - 40, item.x + 40]); for (const { zone } of [...(engagement.soil?.decks || []), ...(engagement.soil?.patches || [])]) taken.push([...zone]); }
  const medium = Object.keys(kit).filter(part => kit[part][1] <= 200 && kit[part][0] <= 200);
  let previous = -1;
  plan.beats.forEach(([from, kind], index) => {
    const to = plan.beats[index + 1]?.[0] ?? mission.length, { step, front: hasFront } = BEATS[kind];
    for (let x = from + step * .5, n = 0; x < to; x += step * (.75 + hash(x) * .5), n++) {
      let pick = Math.floor(hash(x * 3 + index) * medium.length); if (pick === previous) pick = (pick + 1) % medium.length;
      const part = medium[pick], scale = .8 + hash(x * 7) * .3, half = kit[part][0] * scale / 2, at = settle(x, half + 16, step * .4);
      if (at === null || at < from || at > to) continue;
      previous = pick; taken.push([at - half, at + half]);
      // Large, medium, small: one mass, then smaller pieces trailing away on one side only.
      const side = hash(x * 11) > .5 ? 1 : -1, trail = [];
      for (let k = 0; k < 4; k++) {
        const width = 62 - k * 11, tx = at + side * (half + 10 + k * 40 + hash(x + k) * 14);
        if (free(tx, width / 2)) trail.push({ part: small[Math.floor(hash(x * 5 + k) * small.length)], x: tx, width });
      }
      clusters.push({ part, x: at, scale, flip: side < 0, trail });
    }
    if (hasFront) for (let x = from + 260; x < to - 120; x += 760 + hash(x) * 340) front.push({ part: medium[Math.floor(hash(x * 17) * medium.length)], x, scale: 1.5 + hash(x * 2) * .5, flip: hash(x * 19) > .5 });
  });
  const layout = { planetId, plan, far: plan.far.map(([part, x], i) => ({ part, x, scale: .74 + hash(x + i) * .16, flip: hash(x * 23) > .5 })), set, clusters, front, missed };
  layouts.set(missionId, layout);
  return layout;
}

let bakedPlanet = null;
function ready(s) {
  if (!levelKitReady(s.planetId)) return null;
  if (bakedPlanet !== s.planetId) { clearLevelKit(); bakedPlanet = s.planetId; }
  return levelLayout(s.missionId);
}
function place(c, planetId, item, x, y, options) {
  const piece = bakedPiece(planetId, item.part, options), w = piece.width * item.scale, h = piece.height * item.scale;
  if (x + w / 2 < 0 || x - w / 2 > W) return;
  c.save(); c.translate(x, y); if (item.flip) c.scale(-1, 1);
  c.drawImage(piece.canvas, -w / 2, -h, w, h); c.restore();
}

/** Middle distance. A landmark stands over its objective when the objective reaches screen centre. */
export function drawLevelFar(c, s, cameraX) {
  const layout = ready(s); if (!layout) return;
  for (const item of layout.far) {
    const x = W / 2 + (item.x - cameraX - W / 2) * FAR, y = 655;
    if (s.planetId === 'PL02') { // Its reflection fades into the estuary.
      const piece = bakedPiece('PL02', item.part, { haze: .5 }), w = piece.width * item.scale;
      if (x + w / 2 > 0 && x - w / 2 < W) { c.save(); c.globalAlpha = .2; c.translate(x, y - 1); c.scale(item.flip ? -1 : 1, -.16); c.drawImage(piece.canvas, -w / 2, -piece.height * item.scale, w, piece.height * item.scale); c.restore(); }
    }
    place(c, s.planetId, item, x, y, { haze: .5 });
  }
}

/** Behind the route, under the ground line. The caller has already moved into world space. */
export function drawLevelSet(c, s, cameraX) {
  const layout = ready(s); if (!layout) return;
  const draw = (item, haze) => {
    const half = KIT[s.planetId][item.part][0] * item.scale / 2;
    if (item.x + half < cameraX - 60 || item.x - half > cameraX + W + 60) return;
    // The lowest ground under the piece: its base is buried on the high side and never floats.
    let y = 0; for (let k = -2; k <= 2; k++) y = Math.max(y, groundUnder(s, item.x + half * k / 2));
    c.save(); c.translate(cameraX, 0); place(c, s.planetId, item, item.x - cameraX, y + 3, { haze }); c.restore();
  };
  for (const item of layout.set) draw(item, .36); // Air keeps infantry and consoles readable in front.
  for (const item of layout.clusters) {
    draw(item, .2);
    for (const bit of item.trail) if (bit.x > cameraX - 60 && bit.x < cameraX + W + 60) {
      const frame = KIT_PLANETS[s.planetId].layout.props.frames[bit.part];
      KIT_PLANETS[s.planetId].prop(c, { part: bit.part, x: bit.x, y: groundUnder(s, bit.x) + 4, scale: bit.width / frame.size[0] });
    }
  }
}

/** Dark shapes below the ground line. They never rise above y 745, so no foot or danger is hidden. */
export function drawLevelFront(c, s, cameraX) {
  const layout = ready(s); if (!layout) return;
  for (const item of layout.front) {
    const x = W / 2 + (item.x - cameraX - W / 2) * FRONT, height = KIT[s.planetId][item.part][1] * item.scale;
    place(c, s.planetId, item, x, Math.max(912, 748 + height), { silhouette: true });
  }
}
