/** Production sheets of the fourth office: airlock, bench, reader and Aline Serrat. One 512 px frame per state. */
import { singlePaintedAtlas } from './painted-single-atlas.mjs';

const sheet = (key, url) => singlePaintedAtlas(key, url, 512, 512);
const SHEETS = Object.freeze({
  'sas-verrouille': sheet('sas-verrouille', new URL('../assets/production/laboratoire-mi15/sprites/sas-verrouille.png', import.meta.url).href),
  'sas-entrouvert': sheet('sas-entrouvert', new URL('../assets/production/laboratoire-mi15/sprites/sas-entrouvert.png', import.meta.url).href),
  'sas-ouvert': sheet('sas-ouvert', new URL('../assets/production/laboratoire-mi15/sprites/sas-ouvert.png', import.meta.url).href),
  'banc-repos': sheet('banc-repos', new URL('../assets/production/laboratoire-mi15/sprites/banc-repos.png', import.meta.url).href),
  'banc-chauffe': sheet('banc-chauffe', new URL('../assets/production/laboratoire-mi15/sprites/banc-chauffe.png', import.meta.url).href),
  'banc-refroidissement': sheet('banc-refroidissement', new URL('../assets/production/laboratoire-mi15/sprites/banc-refroidissement.png', import.meta.url).href),
  'copieur-veille': sheet('copieur-veille', new URL('../assets/production/laboratoire-mi15/sprites/copieur-veille.png', import.meta.url).href),
  'copieur-lecture': sheet('copieur-lecture', new URL('../assets/production/laboratoire-mi15/sprites/copieur-lecture.png', import.meta.url).href),
  'copieur-ejection': sheet('copieur-ejection', new URL('../assets/production/laboratoire-mi15/sprites/copieur-ejection.png', import.meta.url).href),
  'aline-attente': sheet('aline-attente', new URL('../assets/production/laboratoire-mi15/sprites/aline-attente.png', import.meta.url).href),
  'aline-designation': sheet('aline-designation', new URL('../assets/production/laboratoire-mi15/sprites/aline-designation.png', import.meta.url).href),
  'aline-transport': sheet('aline-transport', new URL('../assets/production/laboratoire-mi15/sprites/aline-transport.png', import.meta.url).href),
});
/** Drawn extent of each subject inside its frame: [left, top, width, height], base on the ground. */
const BOX = Object.freeze({ sas: [22, 70, 474, 442], banc: [25, 142, 472, 352], copieur: [52, 227, 408, 274], aline: [35, 29, 460, 465] });

export const LABORATORY_KEYS = Object.freeze(Object.keys(SHEETS));
export const loadPaintedLaboratory = options => Promise.all(Object.values(SHEETS).map(item => item.load(options))).then(paintedLaboratoryStatus);
export const clearPaintedLaboratory = () => Object.values(SHEETS).forEach(item => item.fail());
export const paintedLaboratoryStatus = () => Object.assign({}, ...Object.values(SHEETS).map(item => item.status()));

/** Base centre on x, y; the subject takes the given height. */
export function drawPaintedLaboratory(c, name, x, y, height, { facing = 1, alpha = 1 } = {}) {
  const image = SHEETS[name]?.image; if (!image) return false;
  const [left, top, w, h] = BOX[name.split('-')[0]], scale = height / h;
  c.save(); c.translate(x, y); c.scale(scale * facing, scale); c.globalAlpha *= alpha;
  c.drawImage(image, left, top, w, h, -w / 2, -h, w, h); c.restore();
  return true;
}
