/**
 * Set-dressing structures cut at runtime from the painted terrain materials: no new image, no request.
 * Each piece is baked once on its own canvas, base centred at the bottom. Presentation only.
 */
import { farKitSource } from './far-worlds.mjs';
import { drawPaintedSortie, sortieSpriteSize } from './painted-sorties.mjs';
import { PAINTED_VESPER_SCENERY_LAYOUT } from './painted-vesper-scenery-layout.mjs';
import { PAINTED_NACRE_SCENERY_LAYOUT } from './painted-nacre-scenery-layout.mjs';
import { PAINTED_THYR_SCENERY_LAYOUT } from './painted-thyr-scenery-layout.mjs';
import { PAINTED_KHARON_SCENERY_LAYOUT } from './painted-kharon-scenery-layout.mjs';
import { paintedVesperSceneryImage, drawPaintedVesperSceneryPart } from './painted-vesper-scenery.mjs';
import { paintedNacreSceneryImage, drawPaintedNacreSceneryPart } from './painted-nacre-scenery.mjs';
import { paintedThyrSceneryImage, drawPaintedThyrSceneryPart } from './painted-thyr-scenery.mjs';
import { paintedKharonSceneryImage, drawPaintedKharonSceneryPart } from './painted-kharon-scenery.mjs';

/** rock/loose/wall/metal name the material cells; tone multiplies them, haze is the air between planes. */
export const KIT_PLANETS = Object.freeze({
  PL01: { layout: PAINTED_VESPER_SCENERY_LAYOUT, image: paintedVesperSceneryImage, prop: drawPaintedVesperSceneryPart, crop: .24,
    rock: 'basalt', loose: 'scoria', wall: 'shale', metal: 'shale', tone: { rock: '#c7a890', loose: '#b89a86', wall: '#a87f6b', metal: '#8f8a7c' }, haze: '#a98673', rim: '#e6c193', small: ['slate-rock', 'basalt-rock', 'scoria-rock', 'fan-lichen', 'slate-rubble', 'crust-lichen'] },
  PL02: { layout: PAINTED_NACRE_SCENERY_LAYOUT, image: paintedNacreSceneryImage, prop: drawPaintedNacreSceneryPart, crop: 0,
    rock: 'wet-rock', loose: 'layered-silt', wall: 'salt-masonry', metal: 'patinated-metal', tone: { rock: '#c2c8c4', loose: '#b9b3a2', wall: '#d2d2c6', metal: '#b9bdb6' }, haze: '#71888d', rim: '#c6d6cf', small: ['shore-rock', 'salt-pebbles', 'salt-flower', 'shore-algae', 'weathered-planks', 'shore-rock'] },
  PL03: { layout: PAINTED_THYR_SCENERY_LAYOUT, image: paintedThyrSceneryImage, prop: drawPaintedThyrSceneryPart, crop: 0,
    rock: 'mossy-shale', loose: 'dark-humus', wall: 'mossy-shale', metal: 'mossy-shale', bark: 'layered-peat', tone: { rock: '#c4ceb4', loose: '#c2b592', wall: '#b9bda4', metal: '#96a39c', bark: '#d6c4b4' }, haze: '#86a392', rim: '#c9d6ae', small: ['moss-stone', 'ground-fern', 'dead-bark', 'ground-fern', 'fallen-leaves', 'lichen-pebble'] },
  PL04: { layout: PAINTED_KHARON_SCENERY_LAYOUT, image: paintedKharonSceneryImage, prop: drawPaintedKharonSceneryPart, crop: 0,
    rock: 'fractured-basalt', loose: 'compact-scoria', wall: 'refractory-masonry', metal: 'graphite-metal', tone: { rock: '#d8d2cc', loose: '#c9beb6', wall: '#d0beae', metal: '#c8b6a6' }, haze: '#4b4a4e', rim: '#c3aa94', small: ['basalt-cluster', 'scoria-gravel', 'scoria-moss', 'furnace-fern', 'cold-copper-pipe', 'sulphur-stone'] },
  ...Object.fromEntries(Object.entries({
    PL05: { rock: 'ice', loose: 'snow', wall: 'salt', metal: 'metal', tone: { rock: '#cfdfe4', loose: '#e2ebee', wall: '#c9cfcc', metal: '#a9b2b4' }, haze: '#8ea6b4', rim: '#f1fafb' },
    PL06: { rock: 'silica', loose: 'silica', wall: 'cream', metal: 'metal', tone: { rock: '#d5c6d2', loose: '#cbb6b4', wall: '#d8c9b8', metal: '#b7a58c' }, haze: '#a08fa2', rim: '#f0dcd6' },
    PL07: { rock: 'clay', loose: 'clay', wall: 'canal', metal: 'metal', tone: { rock: '#c9b592', loose: '#b89c74', wall: '#c6bea2', metal: '#b08a78' }, haze: '#a39a86', rim: '#e9d3a2' },
    PL08: { rock: 'rubble', loose: 'rubble', wall: 'ashlar', metal: 'metal', tone: { rock: '#c4b8ac', loose: '#b7aa9e', wall: '#d2c2ac', metal: '#a5aa98' }, haze: '#8b7672', rim: '#ecd6b4' },
  }).map(([id, look]) => [id, { ...farKitSource(id), ...look, crop: 0, rubble: true }])),
});

const TAU = Math.PI * 2, PAD = 24;
const noise = n => { const x = Math.sin(n * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };

class Bench {
  constructor(ctx, planetId) { this.c = ctx; this.p = KIT_PLANETS[planetId]; this.seed = 1; }
  path(points) { const c = this.c; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
  /** Breaks straight edges; the base stays flat so that the piece sits on its ground line. */
  rough(points, amount = 5, step = 22) {
    const out = [];
    points.forEach(([x, y], i) => {
      const [u, v] = points[(i + 1) % points.length], count = Math.max(1, Math.round(Math.hypot(u - x, v - y) / step));
      for (let k = 0; k < count; k++) {
        const f = k / count, px = x + (u - x) * f, py = y + (v - y) * f, free = py < -2 ? amount : 0;
        out.push([px + (noise(++this.seed) - .5) * 2 * free, Math.min(0, py + (noise(++this.seed) - .5) * 2 * free)]);
      }
    });
    return out;
  }
  solid(points, material = 'wall', { grain = .5, dark = 0, light = true, angle = 0 } = {}) {
    const c = this.c, p = this.p, name = p[material] || p.wall, sheet = p.image('terrain');
    const [u, v0, w, h0] = p.layout.terrain.frames[name].materialSource, v = v0 + h0 * p.crop, h = h0 * (1 - p.crop);
    const xs = points.map(q => q[0]), ys = points.map(q => q[1]), left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    c.save(); this.path(points); c.clip();
    c.save();
    if (angle) { c.translate((left + right) / 2, (top + bottom) / 2); c.rotate(angle); c.translate(-(left + right) / 2, -(top + bottom) / 2); }
    const reach = angle ? Math.max(right - left, bottom - top) : 0, tw = w * grain, th = h * grain, shift = noise(++this.seed) * tw;
    // Alternate tiles are mirrored: neighbours then share the same edge pixels.
    for (let row = 0, y = top - reach; y < bottom + reach; y += th, row++) for (let col = 0, x = left - reach - shift; x < right + reach; x += tw, col++) {
      c.save(); c.translate(x + (col % 2 ? tw : 0), y + (row % 2 ? th : 0)); c.scale(col % 2 ? -1 : 1, row % 2 ? -1 : 1);
      c.drawImage(sheet, u, v, w, h, 0, 0, tw + .6, th + .6); c.restore();
    }
    c.restore();
    // The cells were painted for the shaded face under the ground line: open them up before tinting.
    c.globalCompositeOperation = 'color-dodge'; c.fillStyle = '#747474'; c.fillRect(left, top, right - left, bottom - top);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = p.tone[material] || p.tone.wall; c.fillRect(left, top, right - left, bottom - top);
    if (light) {
      const g = c.createLinearGradient(left, 0, right, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#d9d5d0'); g.addColorStop(1, '#77787c');
      c.fillStyle = g; c.fillRect(left, top, right - left, bottom - top);
    }
    c.globalCompositeOperation = 'source-over';
    if (dark) { c.globalAlpha = dark; c.fillStyle = '#0d1417'; c.fillRect(left, top, right - left, bottom - top); c.globalAlpha = 1; }
    c.lineWidth = 2.4; c.strokeStyle = '#0c1214'; c.globalAlpha = .55; c.stroke();
    c.globalAlpha = .3; c.strokeStyle = p.rim; c.translate(1.6, 1.8); this.path(points); c.lineWidth = 1.2; c.stroke();
    c.restore();
  }
  box(x, y, w, h, material, options) { this.solid([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], material, options); }
  beam(x1, y1, x2, y2, width = 8, material = 'metal', options = {}) {
    const a = Math.atan2(y2 - y1, x2 - x1), dx = Math.sin(a) * width / 2, dy = -Math.cos(a) * width / 2;
    this.solid([[x1 + dx, y1 + dy], [x2 + dx, y2 + dy], [x2 - dx, y2 - dy], [x1 - dx, y1 - dy]], material, { grain: .25, ...options });
  }
  hollow(points) {
    const c = this.c; this.path(points); c.fillStyle = '#0b1215'; c.globalAlpha = .88; c.fill(); c.globalAlpha = .4; c.strokeStyle = this.p.rim; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = 1;
  }
  windowAt(x, y, w = 16, h = 22) { this.hollow([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); this.c.fillStyle = '#9aa39a44'; this.c.fillRect(x - 2, y + h, w + 4, 3); }
  cable(x1, y1, x2, y2, sag = 20, width = 2) { const c = this.c; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2); c.strokeStyle = '#131a1c'; c.lineWidth = width; c.stroke(); }
  wheel(x, y, r, spokes = 6) {
    const c = this.c; c.lineWidth = 5; c.strokeStyle = '#171d1f'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = this.p.rim + '88'; c.beginPath(); c.arc(x - .8, y - .8, r + 1, 2.6, 5.2); c.stroke();
    for (let i = 0; i < spokes; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i / spokes * TAU) * r, y + Math.sin(i / spokes * TAU) * r); c.lineWidth = 2.4; c.strokeStyle = '#1d2425'; c.stroke(); }
  }
  /** Four-leg lattice seen side-on: far bracing is darker, every member reaches a joint. */
  lattice(x, top, wTop, wBase, bays = 5, width = 7, material = 'metal') {
    const at = f => { const half = (wTop + (wBase - wTop) * f) / 2; return [x - half, x + half, top * (1 - f)]; };
    for (let i = 0; i < bays; i++) {
      const [l1, r1, y1] = at(i / bays), [l2, r2, y2] = at((i + 1) / bays);
      this.beam(l1, y1, r2, y2, width * .55, material, { dark: .35 }); this.beam(r1, y1, l2, y2, width * .55, material, { dark: .2 }); this.beam(l1, y1, r1, y1, width * .7, material);
    }
    this.beam(x - wTop / 2, top, x - wBase / 2, 0, width, material); this.beam(x + wTop / 2, top, x + wBase / 2, 0, width, material, { dark: .15 });
  }
  small(part, x, y, width) { const frame = this.p.layout.props.frames[part]; if (frame) this.p.prop(this.c, { part, x, y, scale: width / frame.size[0] }); }
  /** Rubble hides the joint between a structure and the ground. */
  footing(from, to, size = 38) {
    if (this.p.rubble) { for (let x = from; x <= to; x += size * .8) { const w = size * (.5 + noise(++this.seed) * .8); this.boulder(x + noise(++this.seed) * size * .4, w, w * .5, 'loose'); } return; }
    for (let x = from; x <= to; x += size * .9) this.small(this.p.small[Math.floor(noise(++this.seed) * 3)], x + noise(++this.seed) * size * .5, 1, size * (.65 + noise(++this.seed) * .7)); }
  boulder(x, w, h, material = 'rock') { this.solid(this.rough([[x - w * .5, 0], [x - w * .42, -h * .5], [x - w * .16, -h * .94], [x + w * .12, -h], [x + w * .36, -h * .62], [x + w * .5, 0]], h * .06, 26), material, { grain: .42 }); }
}

/** A painted structure of the production catalogue, standing on its measured base. */
const cut = (name, width) => { const [w, h] = sortieSpriteSize(name), height = Math.round(width * h / w); return [width, height, b => drawPaintedSortie(b.c, name, 0, 0, height)]; };
const ruin = (b, w, h, { material = 'wall', windows = 3, floors = 2 } = {}) => {
  b.solid([[-w * .44, -h * .72], [w * .4, -h * .6], [w * .4, 0], [-w * .44, 0]], material, { dark: .6 });
  for (let i = 1; i < floors + 1; i++) b.beam(-w * .44, -h * i / (floors + 1), w * .36, -h * i / (floors + 1) + 6, 6, 'metal', { dark: .25 });
  const front = b.rough([[-w / 2, 0], [-w / 2, -h * .9], [-w * .3, -h], [-w * .22, -h * .8], [-w * .02, -h * .86], [w * .04, -h * .5], [w * .16, -h * .42], [w * .2, -h * .2], [w * .3, -h * .16], [w * .34, 0]], 4, 15);
  b.solid(front, material); b.solid(b.rough([[w * .4, 0], [w * .4, -h * .62], [w * .5, -h * .56], [w * .5, 0]], 3, 14), material, { dark: .12 });
  for (let i = 0; i < windows; i++) b.windowAt(-w * .43 + i * w * .14, -h * .66, w * .07, h * .16);
  for (let i = 0; i < windows + 1; i++) b.windowAt(-w * .43 + i * w * .14, -h * .32, w * .07, h * .16);
  b.footing(-w * .1, w * .5, 44);
};
const hallbay = b => { b.solid([[-160, -436], [-160, -508], [-96, -522], [-20, -506], [58, -526], [118, -510], [160, -508], [160, -436]], 'rock', { grain: .5, dark: .2, light: false }); b.box(-160, -430, 320, 430, 'metal', { grain: .9, dark: .55, light: false }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.box(-130 + i * 66, -338 + j * 78, 62, 74, 'metal', { grain: 1.6, dark: .3 + (i * 7 + j * 5) % 4 * .035 });
  b.box(-160, -26, 320, 26, 'metal', { grain: .4, dark: .25 }); for (const [y, w] of [[-386, 16], [-362, 11]]) b.beam(-160, y, 160, y, w, 'metal', { dark: .2 });
  for (const x of [-160, 132]) b.box(x, -430, 28, 430, 'metal', { grain: .4, dark: .12 }); b.box(-160, -440, 320, 20, 'metal', { grain: .4 }); b.box(-44, -330, 88, 9, 'metal', { dark: .4 }); };
const boulders = b => { b.boulder(-38, 118, 96); b.boulder(34, 92, 62); b.footing(-90, 84, 34); };

const slabs = b => { b.solid(b.rough([[-88, 0], [-78, -40], [-18, -64], [6, -30], [12, 0]], 3, 16), 'rock', { grain: .4 }); b.solid(b.rough([[-6, 0], [22, -86], [66, -70], [84, 0]], 3, 16), 'rock', { grain: .4, dark: .12 }); b.footing(-70, 80, 30); };
const post = b => { b.beam(0, 0, 0, -150, 7); b.beam(-22, -132, 22, -132, 5); b.box(-9, -164, 18, 20, 'metal', { grain: .3 }); b.windowAt(-5, -160, 10, 10); b.footing(-24, 26, 24); };
const lowwall = b => { b.solid(b.rough([[-78, 0], [-78, -46], [-30, -50], [-8, -34], [30, -38], [46, -18], [76, -14], [78, 0]], 2, 14), 'wall', { grain: .42 }); b.footing(-40, 80, 26); };
const drums = b => { for (const [x, h] of [[-46, 44], [-10, 50], [28, 42]]) { b.box(x - 16, -h, 32, h, 'metal', { grain: .3 }); b.beam(x - 16, -h * .66, x + 16, -h * .66, 3); b.beam(x - 16, -h * .33, x + 16, -h * .33, 3); } b.footing(-60, 56, 26); };
const medium = { boulders: [200, 110, boulders], slabs: [180, 96, slabs], post: [60, 170, post], lowwall: [170, 60, lowwall], drums: [120, 60, drums] };

/** [width, height, builder, fade]. fade is the share of the height that dissolves upward into the canopy.
 * Sizes are world units; WK01 stands about 200 high. */
export const KIT = Object.freeze({
  PL01: {
    hallbay: [320, 530, hallbay], // CT01 goes down into a gallery.
    headframe: [300, 400, b => { b.lattice(-10, -330, 54, 150, 6, 9); b.beam(16, -326, 138, 0, 11); b.beam(70, -186, 40, -120, 6); b.box(-58, -352, 112, 24, 'metal'); b.wheel(-26, -362, 25); b.wheel(24, -362, 25); b.cable(-2, -362, 128, -6, 0, 2); b.box(88, -62, 58, 62, 'wall'); b.windowAt(102, -46); b.footing(-120, 140, 40); }],
    ruin: [290, 230, b => ruin(b, 270, 210)],
    conveyor: [430, 290, b => { for (const [x, h] of [[-170, 62], [-60, 122], [60, 186]]) b.lattice(x, -h, 26, 46, Math.max(2, Math.round(h / 44)), 6); b.solid([[-205, -40], [150, -232], [160, -270], [-205, -76]], 'metal', { angle: -.5 }); for (let i = 0; i < 6; i++) b.windowAt(-150 + i * 46, -97 - i * 25, 15, 11); b.beam(150, -240, 196, -238, 6); b.beam(152, -262, 180, -282, 5); b.cable(178, -280, 194, -236, 12); b.footing(-205, 90, 42); }],
    arch: [400, 260, b => { b.solid(b.rough([[-196, 0], [-178, -120], [-120, -214], [-30, -246], [70, -226], [150, -168], [192, -70], [196, 0], [116, 0], [104, -66], [58, -128], [-8, -150], [-66, -124], [-98, -60], [-100, 0]], 8, 26), 'rock', { grain: .55 }); b.footing(-190, -100, 44); b.footing(116, 190, 40); }],
    windwall: [420, 150, b => { b.solid(b.rough([[-206, 0], [-206, -132], [40, -132], [58, -96], [92, -84], [104, -34], [132, -20], [138, 0]], 3, 20), 'wall'); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) if (i < 5 || j) b.windowAt(-190 + i * 40, -112 + j * 44, 20, 22); for (const x of [-206, -86, 26]) b.solid([[x, 0], [x + 6, -138], [x + 20, -138], [x + 32, 0]], 'wall', { dark: .06 }); b.solid([[170, 0], [174, -120], [196, -116], [204, 0]], 'wall'); b.footing(60, 200, 42); }],
    pylons: [340, 380, b => { b.lattice(-90, -350, 18, 84, 7, 6); b.beam(-150, -300, -30, -300, 6); b.beam(-140, -254, -40, -254, 5); b.c.save(); b.c.rotate(.13); b.lattice(92, -270, 16, 74, 6, 6); b.beam(46, -226, 138, -226, 6); b.c.restore(); b.cable(-34, -298, 88, -216, 56); b.cable(-42, -252, 100, -205, 70); b.cable(-146, -298, -164, -30, 6); b.footing(-130, 130, 36); }],
    brokenwall: [150, 76, b => { b.solid(b.rough([[-70, 0], [-70, -62], [-34, -68], [-14, -40], [22, -46], [38, -20], [70, -12], [70, 0]], 3, 12), 'wall', { grain: .38 }); b.cable(-28, -64, -20, -76, 0); b.cable(24, -46, 36, -58, 0); b.footing(-10, 66, 26); }],
    pipestack: [160, 70, b => { for (const [x, y] of [[-46, -17], [0, -17], [46, -17], [-23, -47], [23, -47]]) { b.solid(Array.from({ length: 18 }, (_, i) => [x + Math.cos(i / 18 * TAU) * 21, y + Math.sin(i / 18 * TAU) * 17]), 'metal', { grain: .3 }); b.hollow(Array.from({ length: 18 }, (_, i) => [x + Math.cos(i / 18 * TAU) * 14, y + Math.sin(i / 18 * TAU) * 11])); } b.footing(-74, 74, 20); }],
    boulders: [200, 110, boulders],
    pole: [90, 190, b => { b.c.save(); b.c.rotate(-.06); b.beam(0, 0, 0, -178, 8); b.beam(-32, -160, 32, -160, 6); for (const x of [-28, 0, 28]) b.box(x - 3, -172, 6, 10, 'metal'); b.c.restore(); b.cable(-20, -160, -36, -20, 10); b.footing(-22, 22, 24); }],
  },
  PL02: {
    nettower: [260, 320, b => { b.lattice(-20, -250, 96, 128, 4, 9, 'metal'); b.box(-90, -262, 146, 13, 'metal'); b.solid([[-78, -262], [-66, -306], [30, -306], [44, -262]], 'wall', { grain: .35 }); b.windowAt(-46, -292); b.windowAt(-6, -292); b.beam(56, -258, 116, -226, 6); for (let i = 0; i < 6; i++) b.cable(48 + i * 11, -252 + i * 5, 34 + i * 13, -50 + i * 6, 34, 1.4); for (let i = 0; i < 5; i++) b.cable(40, -220 + i * 36, 104, -205 + i * 34, 18, 1.2); b.footing(-90, 60, 34); }],
    stilthouses: [420, 210, b => { for (let i = 0; i < 9; i++) b.beam(-186 + i * 46, -84, -188 + i * 46 + (i % 2) * 6, 0, 8, 'metal', { dark: .15 }); b.box(-202, -92, 404, 12, 'metal'); for (const [x, w, h] of [[-190, 104, 68], [-54, 92, 86], [76, 112, 62]]) { b.box(x, -92 - h, w, h, 'wall', { grain: .35 }); b.solid([[x - 10, -90 - h], [x + w * .3, -122 - h], [x + w + 10, -92 - h]], 'metal', { grain: .3 }); b.windowAt(x + 16, -74 - h * .66, 15, 19); b.windowAt(x + w - 36, -74 - h * .66, 15, 19); } b.cable(-86, -140, -54, -146, 12, 1.4); b.cable(38, -140, 76, -138, 14, 1.4); }],
    seawall: [430, 170, b => { b.solid(b.rough([[-210, 0], [-192, -150], [30, -150], [44, -104], [82, -92], [96, -40], [140, -26], [150, 0]], 4, 22), 'wall', { grain: .55 }); b.box(-204, -160, 236, 16, 'metal'); b.solid([[176, 0], [180, -128], [202, -120], [212, 0]], 'wall', { grain: .55 }); for (const x of [38, 52, 66]) b.cable(x, -104, x + 20, -132, 2, 2.4); b.small('shore-algae', -150, 0, 70); b.small('shore-algae', 88, 0, 58); b.footing(60, 205, 46); }],
    hull: [380, 150, b => { b.solid(b.rough([[-184, -108], [-150, -20], [-110, 0], [96, 0], [140, -26], [104, -70], [40, -84], [-60, -82], [-140, -92]], 2, 24), 'metal', { grain: .4 }); for (let i = 0; i < 4; i++) { const x = 34 + i * 20; b.beam(x, -10, x + 10, -112 + i * 11, 5, 'metal', { dark: .2 }); } b.beam(-184, -108, -60, -84, 7); b.beam(-62, -84, 42, -85, 7); b.solid([[-110, -86], [-104, -134], [-44, -130], [-40, -84]], 'wall', { grain: .32 }); b.windowAt(-94, -122, 14, 14); b.windowAt(-68, -121, 14, 14); b.footing(-110, 130, 40); }],
    lighthouse: [170, 370, b => { b.solid([[-46, 0], [-28, -272], [28, -272], [46, 0]], 'wall', { grain: .45 }); b.box(-42, -284, 84, 13, 'metal'); b.box(-22, -326, 44, 42, 'metal', { grain: .3 }); b.windowAt(-13, -318, 26, 28); b.solid([[-32, -326], [0, -354], [32, -326]], 'metal', { grain: .3 }); for (const y of [-226, -156, -86]) b.windowAt(-8, y, 13, 21); b.small('shore-algae', -30, 0, 54); b.footing(-56, 60, 38); }],
    jetty: [330, 100, b => { for (const [x, h] of [[-140, 66], [-90, 68], [-36, 66], [20, 62], [74, 50], [128, 74]]) b.beam(x, -h, x + 3, 0, 11, 'metal'); b.solid(b.rough([[-158, -72], [40, -68], [82, -48], [80, -36], [36, -54], [-158, -58]], 2, 18), 'metal', { grain: .3 }); b.beam(-150, -22, 70, -30, 5, 'metal', { dark: .3 }); b.small('weathered-planks', 62, 0, 78); }],
    piles: [100, 116, b => { b.beam(-22, 0, -14, -104, 17, 'metal'); b.beam(2, 0, 2, -88, 18, 'metal'); b.beam(28, 0, 18, -98, 16, 'metal', { dark: .15 }); b.cable(-26, -66, 32, -62, 9, 5); b.cable(-26, -56, 32, -53, 9, 4); b.small('shore-algae', 0, 1, 60); }],
    boulders: [200, 110, b => { boulders(b); b.small('shore-algae', 26, 1, 52); }],
    sandbags: [140, 54, b => { for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const x = -54 + i * 27 + row * 13, y = -row * 15; b.solid(Array.from({ length: 14 }, (_, k) => [x + Math.cos(k / 14 * TAU) * 15, Math.min(0, y - 8 + Math.sin(k / 14 * TAU) * 9)]), 'loose', { grain: .22 }); } }],
    rack: [150, 104, b => { b.beam(-62, 0, -44, -96, 6); b.beam(-28, 0, -44, -96, 6); b.beam(34, 0, 50, -92, 6); b.beam(66, 0, 50, -92, 6); b.beam(-56, -88, 62, -84, 5); for (let i = 0; i < 7; i++) b.solid([[-34 + i * 12, -84], [-27 + i * 12, -84], [-29 + i * 12, -40 - noise(i) * 14], [-33 + i * 12, -44]], 'rock', { grain: .2 }); }],
  },
  PL03: {
    column: [250, 700, b => { b.solid(b.rough([[-112, 0], [-66, -46], [-48, -150], [-40, -330], [-44, -520], [-60, -696], [58, -696], [40, -520], [36, -330], [46, -150], [70, -50], [116, 0], [40, 0], [16, -40], [-8, 0]], 5, 30), 'bark', { angle: 1.57 }); b.hollow(b.rough([[-16, -120], [-8, -196], [10, -200], [18, -128], [4, -96]], 3, 16)); for (const [x, y] of [[-46, -210], [-44, -290], [38, -250]]) b.small('ground-fern', x, y, 58); b.small('ground-fern', 36, -372, 62); b.footing(-104, 104, 48); }, .5],
    rootarch: [430, 280, b => { const arc = (r1, r2, x, squash) => [...Array.from({ length: 15 }, (_, i) => [x - Math.cos(i / 14 * Math.PI) * r1, -Math.sin(i / 14 * Math.PI) * r1 * squash]), ...Array.from({ length: 15 }, (_, i) => [x + Math.cos(i / 14 * Math.PI) * r2, -Math.sin(i / 14 * Math.PI) * r2 * squash])]; b.solid(b.rough(arc(186, 158, 16, 1.18), 3, 20), 'bark', { dark: .32, grain: .85 }); b.solid(b.rough(arc(200, 160, -6, 1.32), 5, 20), 'bark', { grain: .85 }); for (const [x, y] of [[-120, -200], [-20, -258], [92, -218]]) b.small('ground-fern', x, y, 66); for (const x of [-60, 14, 70]) b.cable(x, -214, x + 6, -120, 12, 2.4); b.footing(-206, -140, 46); b.footing(146, 200, 44); }],
    terrace: [420, 170, b => { for (const [i, w, h] of [[0, 180, 150], [1, 264, 104], [2, 404, 54]]) { b.solid(b.rough([[-202, 0], [-202, -h], [-202 + w, -h], [-190 + w, 0]], 3, 24), 'wall', { grain: .36, dark: .22 - i * .11 }); for (let x = -180; x < w - 214; x += 46) b.small(noise(x + i) > .45 ? 'ground-fern' : 'moss-stone', x + 8, -h + 2, 42); } for (let i = 0; i < 5; i++) b.hollow([[-176 + i * 66, -36], [-156 + i * 66, -36], [-156 + i * 66, -16], [-176 + i * 66, -16]]); b.footing(130, 204, 40); }],
    trunk: [430, 140, b => { b.solid(b.rough([[-196, -8], [-206, -70], [-184, -112], [40, -104], [184, -86], [204, -48], [190, 0], [-180, 0]], 4, 26), 'bark'); b.hollow(b.rough([[-196, -20], [-198, -76], [-178, -96], [-162, -58], [-172, -16]], 2, 14)); for (const x of [-120, -44, 40, 120]) b.small('ground-fern', x, -98 + Math.abs(x) * .06, 66); b.solid(b.rough([[60, -96], [84, -138], [98, -136], [92, -92]], 2, 12), 'bark'); b.footing(-190, 190, 44); }],
    watchpost: [230, 330, b => { b.lattice(0, -230, 88, 132, 4, 8); b.box(-72, -242, 144, 12, 'metal'); b.box(-54, -296, 108, 54, 'metal', { grain: .35 }); b.windowAt(-40, -284, 30, 18); b.windowAt(8, -284, 30, 18); b.solid([[-66, -296], [-54, -312], [58, -312], [70, -296]], 'metal'); for (const [x, y] of [[-58, -238], [44, -238], [-52, -120], [56, -60]]) b.small('ground-fern', x, y, 54); b.cable(-60, -236, -52, -80, 24, 3); b.cable(58, -236, 48, -130, 18, 3); b.footing(-76, 80, 44); }],
    dwelling: [360, 620, b => { b.solid(b.rough([[-168, 0], [-138, -60], [-126, -616], [-88, -616], [-96, -60], [-74, 0]], 4, 28), 'bark', { angle: 1.57 }); b.solid(b.rough([[88, 0], [106, -60], [92, -616], [132, -616], [146, -60], [170, 0]], 4, 28), 'bark', { angle: 1.57 }); b.beam(-108, -222, 116, -214, 10, 'bark'); b.solid([[-78, -222], [-84, -278], [80, -276], [76, -216]], 'loose', { grain: .3 }); b.solid(b.rough([[-104, -272], [-20, -334], [30, -336], [104, -268]], 3, 20), 'rock', { grain: .32 }); b.windowAt(-50, -262, 20, 24); b.windowAt(26, -262, 20, 24); b.cable(-20, -218, -26, -20, 6, 2.4); b.cable(-6, -218, -12, -20, 6, 2.4); for (let i = 0; i < 9; i++) b.cable(-22 - i * .5, -200 + i * 20, -8 - i * .5, -200 + i * 20, 1, 2); b.cable(-96, -340, 100, -336, 40, 2); b.footing(-164, 164, 46); }, .42],
    standingstone: [90, 140, b => { b.solid(b.rough([[-28, 0], [-32, -70], [-16, -124], [10, -132], [28, -84], [32, 0]], 3, 18), 'rock', { grain: .36 }); b.small('ground-fern', -20, 1, 46); b.small('moss-stone', 26, 1, 36); }],
    rootloop: [190, 100, b => { b.solid(b.rough([...Array.from({ length: 11 }, (_, i) => [-Math.cos(i / 10 * Math.PI) * 84, -Math.sin(i / 10 * Math.PI) * 88]), ...Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * Math.PI) * 58, -Math.sin(i / 10 * Math.PI) * 58])], 3, 16), 'bark', { grain: .36 }); b.small('ground-fern', -66, 1, 52); b.small('fallen-leaves', 30, 1, 48); }],
    stump: [130, 84, b => { b.solid(b.rough([[-58, 0], [-34, -30], [-30, -70], [-10, -60], [6, -78], [28, -62], [34, -28], [58, 0]], 3, 13), 'bark', { grain: .36 }); b.small('dead-bark', 36, 1, 50); b.small('ground-fern', -44, 1, 48); }],
    fence: [160, 76, b => { for (const x of [-70, -24, 22, 66]) b.beam(x, 0, x + (x % 3), -70, 7, 'bark'); for (let i = 0; i < 5; i++) b.beam(-72, -14 - i * 11, i > 2 ? 16 : 68, -16 - i * 11, 5, 'loose', { dark: (i % 2) * .2 }); b.small('ground-fern', 58, 1, 44); }],
  },
  PL04: {
    furnace: [260, 420, b => { b.solid([[-92, 0], [-100, -96], [-52, -236], [-46, -346], [46, -346], [52, -236], [100, -96], [92, 0]], 'metal', { grain: .5 }); for (const [y, w] of [[-96, 206], [-160, 164], [-236, 112], [-300, 104]]) b.box(-w / 2, y - 6, w, 12, 'metal', { grain: .3 }); b.box(-62, -362, 124, 16, 'metal'); b.solid([[-26, -362], [-22, -406], [20, -400], [26, -362]], 'wall', { grain: .35 }); b.solid([[40, -342], [112, -306], [126, -70], [84, -70], [84, -84], [108, -84], [98, -294], [40, -322]], 'metal', { grain: .3 }); b.hollow([[-30, 0], [-30, -42], [-14, -62], [14, -62], [30, -42], [30, 0]]); b.footing(-104, 116, 44); }],
    pipebridge: [440, 230, b => { for (const x of [-160, 0, 160]) b.lattice(x, -160, 30, 52, 4, 7); b.box(-216, -168, 432, 10, 'metal'); for (const [y, w] of [[-216, 15], [-196, 19], [-176, 15]]) { b.beam(-216, y, 216, y, w, 'metal'); for (const x of [-190, -80, 80, 190]) b.box(x - 5, y - w / 2 - 3, 10, w + 6, 'metal', { dark: .15 }); } b.footing(-190, 190, 40); }],
    stacker: [470, 330, b => { b.lattice(-50, -190, 60, 110, 4, 10); b.box(-120, -206, 150, 20, 'metal'); b.box(-116, -258, 66, 52, 'metal', { grain: .35 }); b.windowAt(-104, -248, 24, 18); b.beam(-20, -206, 222, -292, 13, 'metal'); b.beam(-20, -186, 222, -284, 7, 'metal', { dark: .2 }); for (let i = 0; i < 8; i++) b.beam(6 + i * 27, -213 - i * 9.8, 18 + i * 27, -201 - i * 10.4, 4, 'metal', { dark: .25 }); b.beam(-20, -206, -10, -312, 9); b.cable(-10, -312, 206, -288, 6, 2.4); b.cable(-10, -312, -114, -256, 4, 2.4); b.box(-176, -228, 58, 34, 'wall'); b.cable(218, -286, 218, -190, 0, 2.4); b.footing(-120, 30, 42); }],
    columns: [400, 270, b => { for (let i = 0; i < 13; i++) { const x = -194 + i * 30, h = 70 + noise(i * 3) * 54 + Math.sin(i / 12 * Math.PI) * 130; b.solid([[x, 0], [x, -h + 7], [x + 9, -h], [x + 24, -h + 3], [x + 32, -h + 11], [x + 32, 0]], 'rock', { grain: .4, dark: noise(i) * .24 }); b.solid([[x, -h + 7], [x + 9, -h], [x + 24, -h + 3], [x + 32, -h + 11], [x + 20, -h + 14]], 'rock', { light: false }); } b.footing(-190, 190, 44); }],
    kiln: [290, 260, b => { ruin(b, 260, 150, { windows: 2, floors: 1 }); b.solid(b.rough([[-104, -120], [-96, -240], [-56, -246], [-48, -118]], 3, 18), 'wall', { grain: .42 }); }],
    hoppers: [430, 230, b => { for (let i = 0; i < 4; i++) { const x = -156 + i * 104; for (const d of [-36, 36]) b.beam(x + d, -110, x + d * 1.15, 0, 8, 'metal', { dark: d > 0 ? .2 : 0 }); b.beam(x - 38, -60, x + 38, -12, 4, 'metal', { dark: .3 }); b.solid([[x - 46, -206], [x + 46, -206], [x + 46, -140], [x + 13, -78], [x - 13, -78], [x - 46, -140]], 'metal', { grain: .4 }); b.box(x - 49, -212, 98, 10, 'metal'); b.box(x - 10, -78, 20, 14, 'metal', { dark: .2 }); b.small('scoria-gravel', x, 1, 66); } b.box(-206, -114, 412, 9, 'metal'); }],
    bricks: [140, 74, b => { for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) b.box(-60 + i * 28 + row * 3, -17 * (row + 1), 27, 16, 'wall', { grain: .28, dark: noise(row * 5 + i) * .2 }); b.c.save(); b.c.translate(52, -7); b.c.rotate(.4); b.box(-13, -8, 27, 16, 'wall', { grain: .28 }); b.c.restore(); b.footing(20, 64, 22); }],
    boulders: [200, 110, boulders],
    spires: [130, 150, b => { for (const [x, h] of [[-48, 82], [-20, 138], [10, 104], [36, 56]]) b.solid([[x, 0], [x + 2, -h + 9], [x + 11, -h], [x + 25, -h + 8], [x + 28, 0]], 'rock', { grain: .36, dark: noise(x) * .2 }); b.footing(-54, 60, 30); }],
    // Rear wall of an underground hall: one bay, repeated by the sortie renderer.
    hallbay: [320, 530, hallbay],
    deflector: [170, 84, b => { b.solid([[-78, 0], [-70, -72], [70, -72], [78, 0]], 'metal', { grain: .36 }); for (const x of [-56, 0, 48]) b.beam(x, -70, x + 14, 0, 7, 'metal', { dark: .2 }); b.footing(-70, 74, 24); }],
  },
  PL05: { icecliff: cut('pl05-1', 420), crystals: cut('pl05-2', 330), drill: cut('pl05-4', 230), refuge: cut('pl05-5', 380), dish: cut('pl05-6', 330), hallbay: [320, 530, hallbay], ...medium, thicket: cut('fl13', 170) },
  PL06: { terraces: cut('pl06-1', 420), greenhouse: cut('pl06-2', 400), lattice: cut('pl06-3', 400), walkway: cut('pl06-4', 380), bridge: cut('pl06-5', 420), resonator: cut('pl06-6', 300), hallbay: [320, 530, hallbay], ...medium, lamellae: cut('fl17', 110) },
  PL07: { levee: cut('pl07-1', 420), lock: cut('pl07-2', 380), barn: cut('pl07-3', 400), sluice: cut('pl07-4', 340), silo: cut('pl07-5', 210), footbridge: cut('pl07-6', 420), hallbay: [320, 530, hallbay], ...medium, orchard: cut('fl21', 170) },
  PL08: { stairs: cut('pl08-1', 420), vault: cut('pl08-2', 400), arch: cut('pl08-3', 380), checkpoint: cut('pl08-4', 340), ministry: cut('pl08-5', 480), conduit: cut('pl08-6', 400), hallbay: [320, 530, hallbay], ...medium, plane: cut('fl23', 170) },
});

const baked = new Map();
export function clearLevelKit() { baked.clear(); }
export const levelKitReady = planetId => Boolean(KIT_PLANETS[planetId]?.image('terrain') && KIT_PLANETS[planetId].image('props') && typeof document !== 'undefined');

/** haze 0..1 is the amount of air in front of the piece; silhouette is used by the foreground plane. */
// Level of detail: distant and dark pieces are baked at the size they are shown.
export function bakedPiece(planetId, part, { haze = 0, silhouette = false } = {}) {
  const key = `${planetId}/${part}/${haze}/${silhouette}`;
  if (baked.has(key)) return baked.get(key);
  const [w, h, build, fade] = KIT[planetId][part], SCALE = silhouette || haze >= .5 ? 1 : 1.5, canvas = document.createElement('canvas');
  canvas.width = Math.ceil((w + PAD * 2) * SCALE); canvas.height = Math.ceil((h + PAD) * SCALE);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.lineJoin = 'round';
  c.setTransform(SCALE, 0, 0, SCALE, canvas.width / 2, canvas.height); build(new Bench(c, planetId));
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
  const tint = (style, alpha) => { c.globalAlpha = alpha; c.fillStyle = style; c.fillRect(0, 0, canvas.width, canvas.height); };
  if (silhouette) tint('#0a1519', .8);
  else {
    const base = c.createLinearGradient(0, canvas.height * .55, 0, canvas.height); base.addColorStop(0, '#0b161900'); base.addColorStop(1, '#0b1619');
    tint(base, .5); if (haze) tint(KIT_PLANETS[planetId].haze, haze);
  }
  if (fade) {
    const top = c.createLinearGradient(0, PAD * SCALE, 0, canvas.height * fade); top.addColorStop(0, '#000'); top.addColorStop(1, '#0000');
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = top; c.fillRect(0, 0, canvas.width, canvas.height);
  }
  const piece = { canvas, width: w + PAD * 2, height: h + PAD };
  baked.set(key, piece);
  return piece;
}
