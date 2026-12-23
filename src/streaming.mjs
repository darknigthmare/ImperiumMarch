/**
 * World streaming: shared atlases load at start, each planet's atlases load when a mission
 * there is likely or chosen, and another planet's atlases are released on deployment.
 * Drawing never waits: until a lot is ready, its module keeps its vector fallback.
 */
import { GROUNDS } from './mission-grounds.mjs';
import { loadPaintedSprites, clearPaintedSprites } from './painted-sprites.mjs';
import { loadPaintedCombat } from './painted-combat.mjs';
import { loadPaintedHangar } from './painted-hangar.mjs';
import { loadPaintedFieldProps } from './painted-field-props.mjs';
import { loadPaintedFoundrySteam } from './painted-foundry-steam.mjs';
import { loadPaintedProjectiles } from './painted-projectiles.mjs';
import { loadPaintedWalkers } from './painted-walkers.mjs';
import { loadPaintedThyr, clearPaintedThyr } from './painted-thyr.mjs';
import { loadPaintedCerbere, clearPaintedCerbere } from './painted-cerbere.mjs';
import { loadPaintedTransport, clearPaintedTransport } from './painted-transport.mjs';
import { loadPaintedRelay, clearPaintedRelay } from './painted-relay.mjs';
import { loadPaintedNacre, clearPaintedNacre } from './painted-nacre.mjs';
import { loadPaintedChemical, clearPaintedChemical } from './painted-chemical.mjs';
import { loadPaintedVoice, clearPaintedVoice } from './painted-voice.mjs';
import { loadPaintedNacreSiteAssets, clearPaintedNacreSites } from './painted-nacre-sites.mjs';
import { loadPaintedVesper, clearPaintedVesper } from './painted-vesper.mjs';
import { loadPaintedRoute, clearPaintedRoute } from './painted-route.mjs';
import { loadPaintedFoundrySites, clearPaintedFoundrySites } from './painted-foundry-sites.mjs';
import { loadPaintedWorlds } from './painted-worlds.mjs';
import { loadPaintedNacrePeople, clearPaintedNacrePeople } from './painted-nacre-people.mjs';
import { loadPaintedNacreCivilians, clearPaintedNacreCivilians } from './painted-nacre-civilians.mjs';
import { loadPaintedNacreScenery, clearPaintedNacreScenery } from './painted-nacre-scenery.mjs';
import { loadPaintedThyrScenery, clearPaintedThyrScenery } from './painted-thyr-scenery.mjs';
import { loadPaintedKharonScenery, clearPaintedKharonScenery } from './painted-kharon-scenery.mjs';
import { loadPaintedParticles } from './painted-particles.mjs';
import { loadPaintedParticleImpacts } from './painted-particle-impacts.mjs';
import { loadPaintedVesperIndustry, clearPaintedVesperIndustry } from './painted-vesper-industry.mjs';
import { loadPaintedWalkerFx } from './painted-walker-fx.mjs';
import { loadPaintedLaboratory, clearPaintedLaboratory } from './painted-laboratory.mjs';
import { SORTIE_LOTS, loadPaintedSortie, clearPaintedSortie } from './painted-sorties.mjs';
import { FAR_PLANETS, loadFarWorld, clearFarWorld } from './far-worlds.mjs';
import { MOTION_LOTS, loadPaintedMotions, clearPaintedMotions } from './painted-motions.mjs';
import { loadPaintedVesperScenery, clearPaintedVesperScenery } from './painted-vesper-scenery.mjs';

const CORE = [loadPaintedWalkers, loadPaintedCombat, loadPaintedHangar, loadPaintedWorlds, loadPaintedFieldProps, loadPaintedProjectiles, loadPaintedParticles, loadPaintedParticleImpacts, loadPaintedWalkerFx];
// [load, release]. A lot without release is one small sheet that stays in memory once loaded.
const LOTS = Object.freeze({
  'cerbere': [loadPaintedCerbere, clearPaintedCerbere],
  'chemical': [loadPaintedChemical, clearPaintedChemical],
  'foundry-sites': [loadPaintedFoundrySites, clearPaintedFoundrySites],
  'foundry-steam': [loadPaintedFoundrySteam, null],
  'kharon-scenery': [loadPaintedKharonScenery, clearPaintedKharonScenery],
  'laboratory': [loadPaintedLaboratory, clearPaintedLaboratory],
  'nacre': [loadPaintedNacre, clearPaintedNacre],
  'nacre-civilians': [loadPaintedNacreCivilians, clearPaintedNacreCivilians],
  'nacre-people': [loadPaintedNacrePeople, clearPaintedNacrePeople],
  'nacre-scenery': [loadPaintedNacreScenery, clearPaintedNacreScenery],
  'nacre-sites': [loadPaintedNacreSiteAssets, clearPaintedNacreSites],
  'relay': [loadPaintedRelay, clearPaintedRelay],
  'route': [loadPaintedRoute, clearPaintedRoute],
  'sprites': [loadPaintedSprites, clearPaintedSprites],
  'thyr': [loadPaintedThyr, clearPaintedThyr],
  'thyr-scenery': [loadPaintedThyrScenery, clearPaintedThyrScenery],
  'transport': [loadPaintedTransport, clearPaintedTransport],
  'vesper': [loadPaintedVesper, clearPaintedVesper],
  'vesper-industry': [loadPaintedVesperIndustry, clearPaintedVesperIndustry],
  'vesper-scenery': [loadPaintedVesperScenery, clearPaintedVesperScenery],
  'voice': [loadPaintedVoice, clearPaintedVoice],
  ...Object.fromEntries(FAR_PLANETS.map(id => [`far-${id}`, [options => loadFarWorld(id, options), () => clearFarWorld(id)]])),
  ...Object.fromEntries(MOTION_LOTS.map(lot => [`motions-${lot}`, [options => loadPaintedMotions(lot, options), () => clearPaintedMotions(lot)]])),
  ...Object.fromEntries(SORTIE_LOTS.map(lot => [`sortie-${lot}`, [options => loadPaintedSortie(lot, options), () => clearPaintedSortie(lot)]])),
});
export const PLANET_LOTS = Object.freeze({
  PL01: ['vesper', 'vesper-scenery', 'vesper-industry', 'transport'],
  PL02: ['nacre', 'nacre-sites', 'nacre-people', 'nacre-civilians', 'nacre-scenery'],
  PL03: ['thyr', 'thyr-scenery', 'route', 'chemical', 'voice', 'relay', 'cerbere'],
  PL04: ['kharon-scenery', 'foundry-sites', 'foundry-steam', 'transport', 'sprites', 'nacre-civilians', 'laboratory', 'sortie-common', 'sortie-PL04'],
  ...Object.fromEntries(FAR_PLANETS.map(id => [id, [`far-${id}`, `sortie-${id}`, `motions-${id}`, 'sortie-common', 'nacre-civilians', 'sprites', 'laboratory', ...(id === 'PL05' ? ['cerbere'] : id === 'PL07' ? ['transport'] : [])]])),
});
/** A contract borrows a few sheets from other places. They load with it and leave with it. */
const CONTRACT_LOTS = Object.freeze({
  all: ['sortie-common', 'nacre-civilians', 'sprites', 'laboratory'], PL01: ['sortie-CTPL01', 'motions-CTPL01', 'route', 'foundry-sites'], PL02: ['relay', 'sortie-CTPL06'], PL03: ['route', 'chemical'], PL04: ['motions-CTPL04', 'foundry-sites', 'sortie-CTPL04'], PL05: ['nacre-sites', 'motions-CTPL05'], PL06: ['sortie-CTPL06', 'foundry-sites'], PL07: ['sortie-CTPL07'],
});
/** Each training ground adds its adversaries and the few sheets it borrows. */
const EXERCISE_LOTS = Object.freeze({ EX01: [], EX02: ['sortie-PL07', 'nacre-civilians'], EX03: ['foundry-sites'], EX04: ['relay'], EX05: ['sortie-PL07'], EX06: ['nacre-civilians'], EX07: ['route'], EX08: ['sortie-PL07'], EX09: [], EX10: [], EX11: [], EX12: ['vesper-scenery'], EX13: ['nacre-civilians'], EX14: ['nacre-civilians'], EX15: [], EX16: [], EX17: [], EX18: [], EX19: ['foundry-sites'], EX20: [], EX21: ['relay', 'chemical', 'sortie-PL05', 'vesper'], EX22: ['vesper-scenery', 'nacre-sites'], EX23: ['nacre-civilians', 'nacre-sites', 'vesper-scenery', 'foundry-sites', 'route'], EX24: ['relay'], EX25: ['nacre-civilians', 'relay', 'thyr-scenery'], EX26: ['nacre-civilians', 'vesper', 'sortie-PL05'], EX27: ['relay', 'transport', 'vesper-scenery'], EX28: ['nacre-civilians'] });
const exerciseLots = (planetId, id) => [...new Set([...PLANET_LOTS[planetId], ...EXERCISE_LOTS[id], `motions-${id}`])];
export const contractLots = planetId => [...new Set([...PLANET_LOTS[planetId], ...CONTRACT_LOTS.all, ...(CONTRACT_LOTS[planetId] || [])])];
/** The ground of a mission: its living things and vehicles, then the sheets its few installations borrow. */
const SITE_LOTS = { gauge: 'route', prop: 'foundry-sites', cooler: 'foundry-sites', debris: 'vesper-scenery' };
export const groundLots = id => { const g = GROUNDS[id]; return g ? [`motions-GR${id}`, ...g.sites.map(site => SITE_LOTS[site.kind]), ...(g.people.length ? ['nacre-civilians'] : [])].filter(name => name && LOTS[name]) : []; };
const active = new Map();

/** Decoding before a lot is declared ready moves the cost out of the first drawn frame. */
function decodedImage(url) {
  return new Promise((resolve, reject) => {
    if (typeof globalThis.Image !== 'function') { reject(new Error('Image decoding unavailable')); return; }
    const image = new globalThis.Image();
    image.onload = () => { if (image.decode) image.decode().then(() => resolve(image), () => resolve(image)); else resolve(image); };
    image.onerror = () => reject(new Error('Painted atlas failed to load'));
    image.src = url;
  });
}
const start = (name, loadImage) => {
  if (!active.has(name)) active.set(name, LOTS[name][0]({ loadImage }));
  return active.get(name);
};

export function streamCore({ loadImage = decodedImage } = {}) { return Promise.all(CORE.map(load => load({ loadImage }))); }

/** exclusive releases the atlases that only other planets use; prefetching keeps them. */
export function streamPlanet(planetId, { contract = false, exercise = null, grounds = null, exclusive = false, loadImage = decodedImage } = {}) {
  const planet = PLANET_LOTS[planetId], place = planet && exercise ? exerciseLots(planetId, exercise) : planet && contract ? contractLots(planetId) : planet;
  if (!place) return Promise.resolve([]);
  const wanted = [...new Set([...place, ...groundLots(grounds)])];
  if (exclusive) for (const name of [...active.keys()]) {
    const release = LOTS[name][1];
    if (wanted.includes(name) || !release) continue;
    release(); active.delete(name);
  }
  return Promise.all(wanted.map(name => start(name, loadImage)));
}
export function streamEverything({ loadImage = decodedImage } = {}) { return Promise.all(Object.keys(LOTS).map(name => start(name, loadImage))); }
export const streamingStatus = () => [...active.keys()].sort();
