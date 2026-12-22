/**
 * Sereis, Ilex, Méridien and Orthe: ground materials, horizons, surface cover and ambient life.
 * Presentation only, derived from the project's own paintings. No collision, count or saved value.
 */
import { singlePaintedAtlas } from './painted-single-atlas.mjs';
import { paintGroundStrips } from './painted-kharon-scenery.mjs';
import { drawPaintedSortie, sortieSpriteReady, sortieSpriteSize } from './painted-sorties.mjs';
import { drawPaintedMotion } from './painted-motions.mjs';

const CELL = [768, 304];
const WORLDS = Object.freeze({
  PL05: { ground: singlePaintedAtlas('far:pl05-ground', new URL('../assets/painted/far-worlds/pl05-ground.webp', import.meta.url).href, 1536, 608), horizon: singlePaintedAtlas('far:pl05-horizon', new URL('../assets/painted/far-worlds/pl05-horizon.webp', import.meta.url).href, 1774, 610),
    cells: ['ice', 'snow', 'salt', 'metal'], tiles: [0, 1, 0, 1], soil: ['#9fbcc6', '#33515f'], edge: '#eef6f7', props: ['fl14', 'fl15', 'pl05-2', 'fl13'], propHeight: [26, 34, 40, 92] },
  PL06: { ground: singlePaintedAtlas('far:pl06-ground', new URL('../assets/painted/far-worlds/pl06-ground.webp', import.meta.url).href, 1536, 608), horizon: singlePaintedAtlas('far:pl06-horizon', new URL('../assets/painted/far-worlds/pl06-horizon.webp', import.meta.url).href, 1774, 610),
    cells: ['silica', 'redmoss', 'cream', 'metal'], tiles: [0, 1, 0, 2], soil: ['#8e6f7c', '#3a2b3a'], edge: '#d9b3a4', props: ['fl16', 'fl17', 'fl18', 'fl16'], propHeight: [44, 62, 34, 30] },
  PL07: { ground: singlePaintedAtlas('far:pl07-ground', new URL('../assets/painted/far-worlds/pl07-ground.webp', import.meta.url).href, 1536, 608), horizon: singlePaintedAtlas('far:pl07-horizon', new URL('../assets/painted/far-worlds/pl07-horizon.webp', import.meta.url).href, 1774, 610),
    cells: ['ploughed', 'clay', 'canal', 'metal'], tiles: [0, 1, 0, 0], soil: ['#8d6b45', '#38281c'], edge: '#c7a45a', props: ['fl19', 'fl19', 'fl20', 'fl21'], propHeight: [66, 54, 62, 118] },
  PL08: { ground: singlePaintedAtlas('far:pl08-ground', new URL('../assets/painted/far-worlds/pl08-ground.webp', import.meta.url).href, 1536, 608), horizon: singlePaintedAtlas('far:pl08-horizon', new URL('../assets/painted/far-worlds/pl08-horizon.webp', import.meta.url).href, 1774, 610),
    cells: ['rubble', 'ashlar', 'terrace', 'metal'], tiles: [1, 2, 1, 1], soil: ['#9c8b79', '#3b322d'], edge: '#d7c6ab', props: ['fl22', 'fl23', 'fl22', 'fl22'], propHeight: [34, 118, 28, 40] },
});
export const FAR_PLANETS = Object.freeze(Object.keys(WORLDS));
const modulo = (n, d) => ((n % d) + d) % d;
const noise = n => { const x = Math.sin(n * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
const cell = i => [i % 2 * CELL[0] + 4, Math.floor(i / 2) * CELL[1] + 4, CELL[0] - 8, CELL[1] - 8];

export const loadFarWorld = (planetId, options) => Promise.all([WORLDS[planetId].ground.load(options), WORLDS[planetId].horizon.load(options)]);
export const clearFarWorld = planetId => { WORLDS[planetId].ground.fail(); WORLDS[planetId].horizon.fail(); };
export const farWorldStatus = () => Object.assign({}, ...Object.values(WORLDS).flatMap(world => [world.ground.status(), world.horizon.status()]));
export const farHorizon = planetId => WORLDS[planetId]?.horizon.image || null;
export const farSoil = planetId => WORLDS[planetId]?.soil || null;
export const farEdge = planetId => WORLDS[planetId]?.edge || null;

/** Same shape as the painted scenery modules, so that the level kit builds from these materials too. */
export const farKitSource = planetId => ({
  layout: { terrain: { frames: Object.fromEntries(WORLDS[planetId].cells.map((name, i) => [name, { materialSource: cell(i) }])) },
    props: { frames: Object.fromEntries([...new Set(WORLDS[planetId].props)].map(name => [name, { size: sortieSpriteSize(name) }])) } },
  image: key => key === 'terrain' ? WORLDS[planetId].ground.image : sortieSpriteReady(WORLDS[planetId].props[0]) && sortieSpriteReady(`${planetId.toLowerCase()}-1`),
  prop: (c, { part, x, y, scale }) => drawPaintedSortie(c, part, x, y, 0, { scale }),
  small: [...new Set(WORLDS[planetId].props)],
});

export function drawFarGround(c, planetId, options) {
  const world = WORLDS[planetId]; if (!world?.ground.image) return false;
  if (!paintGroundStrips(c, world.ground.image, tile => cell(world.tiles[modulo(tile, 4)]), options, () => world.ground.fail())) return false;
  COVER[planetId](c, options); return true;
}
export function drawFarProp(c, planetId, index, x, y) {
  const world = WORLDS[planetId]; if (!world) return false;
  const k = modulo(Math.floor(noise(index * 3.7) * 97), world.props.length);
  return drawPaintedSortie(c, world.props[k], x, y + 3, world.propHeight[k] * (.8 + noise(index) * .4), { facing: noise(index * 9) > .5 ? 1 : -1 });
}

/** A band that follows the ground: thickness(x) below the line, `lift` above it. */
function band(c, { from, to, groundAt }, color, thickness, lift = 1, step = 10) {
  const start = Math.floor(from / step) * step; c.beginPath();
  for (let x = start; x <= to + step; x += step) c.lineTo(x, groundAt(x) - lift);
  for (let x = Math.ceil(to / step) * step + step; x >= start; x -= step) c.lineTo(x, groundAt(x) + thickness(x));
  c.closePath(); c.fillStyle = color; c.fill();
}
const COVER = {
  PL05(c, o) { // Wind-packed snow, thicker in hollows, with a blue shadow at its lower edge.
    band(c, o, '#7fa6b855', x => 20 + 9 * Math.sin(x / 47) + 7 * Math.sin(x / 19)); band(c, o, '#dfeaee', x => 11 + 6 * Math.sin(x / 47) + 3 * Math.sin(x / 13), 2); band(c, o, '#fbfeff', x => 3 + 2 * Math.sin(x / 31), 3);
  },
  PL06(c, o) { band(c, o, '#6f3a44b8', x => 9 + 5 * Math.sin(x / 41) + 3 * Math.sin(x / 11)); band(c, o, '#b06a62a8', x => 3 + 2 * Math.sin(x / 23), 2); },
  PL07(c, o) {
    band(c, o, '#5d5a2ecc', x => 8 + 4 * Math.sin(x / 37) + 2 * Math.sin(x / 9)); c.lineCap = 'round';
    for (const [color, shift] of [['#7d7a3c', 0], ['#b59a4c', 4]]) {
      c.beginPath(); for (let k = Math.floor(o.from / 9); k * 9 < o.to; k++) { const x = k * 9 + shift + noise(k) * 6, y = o.groundAt(x) + 2, h = 6 + noise(k * 3) * 11; c.moveTo(x, y); c.lineTo(x + (noise(k * 7) - .4) * 7, y - h); }
      c.strokeStyle = color; c.lineWidth = 1.5; c.stroke();
    }
  },
  PL08(c, o) { // Worn paving: a pale lip and regular joints.
    band(c, o, '#2a2522aa', () => 15); band(c, o, '#b9a78f', () => 11, 1); band(c, o, '#dccbb0', () => 2.5, 2); c.beginPath();
    for (let k = Math.floor(o.from / 74); k * 74 < o.to; k++) { const x = k * 74 + noise(k) * 14, y = o.groundAt(x); c.moveTo(x, y); c.lineTo(x + 1, y + 11); }
    c.strokeStyle = '#4b4038'; c.lineWidth = 1.6; c.stroke();
  },
};

/** [motion, slot spacing, chance, width, parallax, height above its line, drift speed]. One in `chance` slots is inhabited. */
const LIFE = {
  PL05: [['fu14', 620, .55, 92, .5, 0, 0], ['fu15', 340, .5, 20, .8, 150, 9]],
  PL06: [['fu17', 760, .5, 74, .5, 0, 0], ['fu16', 700, .45, 46, .5, 0, 0], ['fu18', 900, .6, 84, .35, 330, 26]],
  PL07: [['fu19', 820, .5, 104, .5, 0, 0], ['fu20', 520, .45, 34, .5, 0, 0], ['fu21', 780, .4, 26, .5, 0, 0]],
  PL08: [['fu22', 560, .5, 34, .5, 0, 0], ['fu23', 1100, .4, 52, .5, 0, 0]],
};
/** Animals of the middle distance. Fixed places, seen in passing; they never stand in the lane. */
export function drawFarLife(c, planetId, { cameraX, time = 0, width = 1600, line = 652, still = false } = {}) {
  for (const [name, spacing, chance, size, depth, height, speed] of LIFE[planetId] || []) {
    const view = cameraX * depth, shift = still ? 0 : time * speed;
    for (let k = Math.floor((view - shift - 120) / spacing); k * spacing < view - shift + width + 120; k++) {
      if (noise(k * 5.3 + size) > chance) continue;
      const x = k * spacing + noise(k * 2.1 + size) * spacing * .6 + shift - view, y = line - height + (height ? Math.sin(time * .6 + k) * (still ? 0 : 14) + noise(k * 8) * 60 : 0);
      drawPaintedMotion(c, name, x, y, size * (.85 + noise(k) * .3), { time: time + k * .37, still, facing: height || noise(k * 4) > .5 ? 1 : -1, alpha: height ? .9 : .82 });
    }
  }
}
