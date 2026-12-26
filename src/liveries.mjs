/** Special paint jobs of the walkers. Presentation only: a livery changes no figure, contact, target or saved mission.
 * The painted sheet stays untouched; a dressed copy is computed once, when the livery is worn. */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LATTICE = Uint8Array.from({ length: 512 }, (_, i) => { let h = (i & 255) * 0x9e3779b1 >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; return h & 255; });
const at = (x, y) => LATTICE[LATTICE[x & 255] + (y & 255)] / 255;
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return mix(mix(at(i, j), at(i + 1, j), s), mix(at(i, j + 1), at(i + 1, j + 1), s), t);
}
const cloud = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 31, y * 2.1 + 17) * .3 + noise(x * 4.3 + 7, y * 4.3 + 53) * .15;
/** Thin line along the middle of the noise: cracks, veins, contour lines. */
const vein = (x, y, width) => 1 - step(0, width, Math.abs(cloud(x, y) - .5));
/** Which irregular cell a point falls in, and how close it is to the edge of that cell. */
function cell(x, y) {
  let best = 9, next = 9, id = 0;
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
    const d = Math.hypot(i + at(i, j) - x, j + at(i + 71, j + 13) - y);
    if (d < best) { next = best; best = d; id = at(i + 5, j + 91); } else if (d < next) next = d;
  }
  return [id, next - best];
}
const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const pick = (list, t) => list[Math.min(list.length - 1, Math.floor(t * list.length))];
const hue = t => [0, 1, 2].map(k => 150 + 82 * Math.cos(6.283 * (t + k / 3)));

// `paint(x, y, relief)` gives the colour of one point of a painted plate, before the light already painted on it.
// A fourth number above zero makes that point shine by itself; `worn` lets bare steel show on the ridges; `steel` colours what is not a plate.
const entry = (id, name, unlock, line, recipe) => Object.freeze({ id, name, unlock, line, ...recipe });
export const LIVERIES = Object.freeze([
  entry('cendre', 'Cendre', null, 'La suie de Vesper, jamais lavée. Elle prend dans les creux et reste.', { worn: .55, paint: (x, y) => between([92, 92, 90], [176, 172, 160], step(.42, .7, cloud(x / 38, y / 26))) }),
  entry('chantier', 'Chantier', 'MI01', 'Bandes de manœuvre. Les convoyeurs vous voient venir, les autres aussi.', { worn: .4, paint: (x, y) => (x + y * .8 + 4000) % 74 < 37 ? [226, 148, 38] : [44, 43, 40] }),
  entry('fausse-ligne', 'Fausse ligne', 'MI04', 'Un peintre de cale casse la silhouette : on ne sait plus où est l’avant.', { worn: .3, paint: (x, y) => { const [id] = cell(x / 66, y / 88), slant = id > .5 ? x + y : x - y; return (slant + 4000) % 34 < 17 ? [222, 218, 202] : [38, 46, 52]; } }),
  entry('sel', 'Sel et rouille', 'MI05', 'Trois marées sans abri. Le métal pèle, le bleu tient encore par plaques.', { worn: .9, paint: (x, y) => { const n = cloud(x / 24, y / 30); return n < .46 ? [62, 116, 128] : n < .54 ? [214, 206, 184] : between([150, 78, 40], [96, 50, 32], step(.54, .72, n)); } }),
  entry('nacre', 'Nacre', 'MI08', 'Poudre de coquille dans le vernis. La couleur change quand la machine tourne.', { worn: .1, steel: [96, 112, 122], paint: (x, y, relief) => { const c = hue(cloud(x / 70, y / 52) * 2.2 + relief * .55 + x / 900); return between([206, 208, 208], c, .3); } }),
  entry('sous-bois', 'Sous-bois', 'MI09', 'Quatre verts de Thyr, posés à la main sous les colonnes.', { worn: .35, steel: [64, 70, 56], paint: (x, y) => { const n = cloud(x / 42, y / 34), m = cloud(x / 30 + 90, y / 30); return m > .6 ? [38, 44, 32] : n < .43 ? [96, 116, 62] : n < .56 ? [62, 84, 48] : [142, 136, 88]; } }),
  entry('courbes', 'Courbes de niveau', 'MI11', 'Tess a tracé sur la coque le terrain où vous êtes passée.', { worn: .2, paint: (x, y) => { const n = cloud(x / 80, y / 80) * 11, d = Math.abs(n - Math.round(n)); return d < .09 ? (Math.round(n) % 3 ? [196, 150, 96] : [236, 206, 150]) : [44, 66, 66]; } }),
  entry('fonte', 'Fonte vive', 'MI13', 'Croûte noire, fissures encore chaudes. La peinture de Kharon n’a jamais fini de refroidir.', { worn: .15, steel: [58, 54, 54], paint: (x, y) => { const v = vein(x / 40, y / 40, .035), h = vein(x / 40, y / 40, .11); return v > .25 ? [255, mix(92, 196, v), mix(26, 92, v), v] : between([52, 46, 46], [148, 52, 26], h * .75); } }),
  entry('rapiecee', 'Rapiécée', 'MI14', 'Chaque ouvrier a donné un reste de pot. Personne n’a choisi la même couleur.', { worn: .5, paint: (x, y) => { const [id, edge] = cell(x / 46, y / 40); return edge < .05 ? [52, 48, 42] : pick([[176, 74, 52], [204, 162, 70], [74, 118, 124], [206, 196, 170], [92, 112, 72], [126, 86, 104]], id); } }),
  entry('veilleuse', 'La Veilleuse', 'MI16', 'Bleu de nuit et petites lampes. Une par personne à bord.', { worn: .15, steel: [70, 80, 100], paint: (x, y) => { const i = Math.floor(x / 23), j = Math.floor(y / 23), dx = x - (i + .3 + at(i, j) * .4) * 23, dy = y - (j + .3 + at(j, i) * .4) * 23, d = Math.hypot(dx, dy); if (at(i + 9, j + 40) > .8 && d < 5) return d < 2.2 ? [255, 226, 160, 1] : [214, 142, 70, .4]; return between([30, 42, 74], [48, 66, 104], cloud(x / 60, y / 60)); } }),
  entry('givre', 'Givre', 'MI17', 'La glace de Sereis s’est mise dans la laque. Elle n’est jamais repartie.', { worn: .05, steel: [104, 126, 140], paint: (x, y, relief) => { const v = vein(x / 26, y / 34, .03); return between(between([150, 184, 202], [236, 244, 246], step(.8, 1.2, relief + cloud(x / 30, y / 30) * .5)), [92, 148, 182], v * .7); } }),
  entry('or', 'Recousue d’or', 'MI20', 'On ne cache pas une réparation. On la montre.', { worn: 0, steel: [84, 78, 70], paint: (x, y) => { const [, edge] = cell(x / 78, y / 70), v = 1 - step(.02, .055, edge); return v > .2 ? [248, 196, 96, v * .3] : between([42, 42, 46], [58, 56, 60], cloud(x / 30, y / 30)); } }),
  entry('silice', 'Silice d’Ilex', 'MI22', 'Des anneaux de résonance gravés par un atelier khelt. Ils ne disent pas quoi.', { worn: .1, steel: [104, 92, 112], paint: (x, y) => { const cx = (Math.floor(x / 157) + .5) * 157, cy = (Math.floor(y / 157) + .5) * 157, r = Math.hypot(x - cx, y - cy) + cloud(x / 50, y / 50) * 12; return r % 16 < 3.4 ? [110, 232, 214, .55] : between([116, 92, 132], [176, 142, 158], step(20, 110, r)); } }),
  entry('moisson', 'Moisson', 'MI25', 'Le jaune des canaux de Méridien, un liseré rouge, aucun numéro.', { worn: .35, paint: (x, y) => { const b = (y + Math.sin(x / 44) * 9 + 2000) % 104; return b < 11 ? [158, 48, 36] : b < 16 ? [238, 226, 192] : between([212, 164, 66], [184, 132, 52], cloud(x / 40, y / 40)); } }),
  entry('prise', 'Prise au dépôt', 'MI29', 'Anthracite d’Orthe. Quelqu’un a barré la plaque d’inspection au pinceau.', { worn: .2, steel: [66, 64, 66], paint: (x, y) => { const s = (x - y * .55 + cloud(x / 18, y / 18) * 16 + 4000) % 180; return s < 20 ? [172, 34, 32] : between([48, 48, 52], [66, 64, 68], cloud(x / 26, y / 26)); } }),
  entry('dernier-pas', 'Le dernier pas', 'MI32', 'Blanc d’apprêt, rien par-dessus. Il reste à décider la suite.', { worn: .12, steel: [120, 110, 92], paint: (x, y) => (x + 4000) % 157 < 5 ? [206, 160, 84] : between([238, 234, 224], [214, 208, 194], cloud(x / 34, y / 34)) }),
]);
export const liveryOf = id => LIVERIES.find(item => item.id === id) || null;
/** The livery kept for a chassis, or none if a restarted campaign no longer has its report. */
export const liveryFor = (choice, walkerId, open) => { const item = liveryOf(choice?.[walkerId]); return item && (!item.unlock || open(item.unlock)) ? item.id : null; };
export const readLiveries = (value, ids) => Object.fromEntries(ids.filter(id => liveryOf(value?.[id])).map(id => [id, value[id]]));

/** Repaints RGBA pixels in place. The painted light, rivets, dirt, glass, copper and torn metal stay: only plates take the colour. */
export function repaint(data, width, height, livery, { x: ox = 0, y: oy = 0, plate } = {}) {
  const { light: base, vivid: own } = plate || plateLight(data), clear = Math.min(.74, Math.max(.46, own + .13));
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    if (data[i + 3] < 8) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2], top = Math.max(r, g, b), light = r * .3 + g * .59 + b * .11, relief = light / base;
    const vivid = top ? (top - Math.min(r, g, b)) / top : 0, glass = step(clear, clear + .16, vivid) * step(70, 110, top), cover = step(.42, .72, relief) * (1 - glass);
    const shade = Math.min(1.42, .1 + relief * .9), scuff = livery.worn * step(1.06, 1.3, relief + (noise((x + ox) / 5, (y + oy) / 5) - .5) * .5);
    const metal = livery.steel || [r, g, b], dim = livery.steel ? Math.min(1.5, light / 60) : 1, c = livery.paint(x + ox, y + oy, relief), shine = c[3] || 0;
    for (let k = 0; k < 3; k++) {
      const bare = mix(data[i + k], metal[k] * dim, .5 * (1 - glass)), coat = mix(c[k] * shade, 168 * shade, scuff * .75);
      data[i + k] = clamp(mix(bare, mix(coat, c[k], shine), cover), 0, 255);
    }
  }
  return data;
}
/** The plates of one sheet: how bright they are, and how strong their own colour is. Some chassis leave the works in orange. */
export function plateLight(data) {
  const bins = new Uint32Array(256); let count = 0;
  for (let i = 0; i < data.length; i += 28) if (data[i + 3] > 200) { bins[Math.round(data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11)]++; count++; }
  let left = count * .3, value = 255; while (value > 40 && left > 0) left -= bins[value--];
  const plates = []; for (let i = 0; i < data.length; i += 28) if (data[i + 3] > 200) { const light = data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11, top = Math.max(data[i], data[i + 1], data[i + 2]); if (light > value * .8 && light < value * 1.25) plates.push((top - Math.min(data[i], data[i + 1], data[i + 2])) / top); }
  plates.sort((a, b) => a - b); return { light: Math.max(48, value), vivid: plates[plates.length >> 1] || 0 };
}

const dressed = new WeakMap(), lights = new WeakMap(), worn = new Map();
function surface(width, height) {
  if (typeof globalThis.OffscreenCanvas === 'function') return new globalThis.OffscreenCanvas(width, height);
  return globalThis.document?.createElement ? Object.assign(document.createElement('canvas'), { width, height }) : null;
}
const size = image => [image.naturalWidth || image.width, image.naturalHeight || image.height];
/** Wears a livery on one chassis, or takes it off. The renderer asks for it by chassis. */
export function wearLivery(walkerId, id) { if (liveryOf(id)) worn.set(walkerId, id); else worn.delete(walkerId); }
export const wornLivery = walkerId => worn.get(walkerId) || null;
function lightOf(image) {
  if (!lights.has(image)) { const [w, h] = size(image), small = surface(256, 256), c = small.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0, w, h, 0, 0, 256, 256); lights.set(image, plateLight(c.getImageData(0, 0, 256, 256).data)); }
  return lights.get(image);
}
/** The dressed copy of a sheet, or the sheet itself where a second surface or its pixels are out of reach. Only the last livery of a sheet is kept. */
export function dressedSheet(image, walkerId) {
  const id = worn.get(walkerId); if (!id) return image;
  const kept = dressed.get(image); if (kept?.id === id) return kept.sheet;
  let sheet = image;
  try {
    const [w, h] = size(image), canvas = surface(w, h), c = canvas?.getContext('2d', { willReadFrequently: true });
    if (c?.getImageData) { c.drawImage(image, 0, 0); const pixels = c.getImageData(0, 0, w, h); repaint(pixels.data, w, h, liveryOf(id), { plate: lightOf(image) }); c.putImageData(pixels, 0, 0); sheet = canvas; }
  } catch { sheet = image; }
  dressed.set(image, { id, sheet }); return sheet;
}
/** One cell of a sheet in a livery, for the hangar's samples. */
export function paintSample(canvas, image, source, id) {
  try {
    const c = canvas.getContext('2d', { willReadFrequently: true }), scale = Math.min(canvas.width / source[2], canvas.height / source[3]), w = Math.round(source[2] * scale), h = Math.round(source[3] * scale);
    const x = Math.round((canvas.width - w) / 2), y = Math.round((canvas.height - h) / 2), livery = liveryOf(id);
    const full = surface(source[2], source[3]), f = full.getContext('2d', { willReadFrequently: true }); f.drawImage(image, ...source, 0, 0, source[2], source[3]);
    if (livery) { const pixels = f.getImageData(0, 0, source[2], source[3]); repaint(pixels.data, source[2], source[3], livery, { x: source[0], y: source[1], plate: lightOf(image) }); f.putImageData(pixels, 0, 0); }
    c.clearRect(0, 0, canvas.width, canvas.height); c.imageSmoothingQuality = 'high'; c.drawImage(full, x, y, w, h); return true;
  } catch { return false; }
}
