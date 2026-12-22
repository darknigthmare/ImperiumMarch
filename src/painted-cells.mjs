/**
 * Any cell of the planet atlases by name, `lot/sheet/cell`, or a sprite of the later sorties by its short name.
 * The contracts reuse these paintings; nothing is loaded here.
 */
import { drawPaintedSortie, sortieSpriteSize } from './painted-sorties.mjs';
import { cellOfVesper } from './painted-vesper.mjs';
import { cellOfVesperScenery } from './painted-vesper-scenery.mjs';
import { cellOfTransport } from './painted-transport.mjs';
import { cellOfThyr } from './painted-thyr.mjs';
import { cellOfChemical } from './painted-chemical.mjs';
import { cellOfRoute } from './painted-route.mjs';
import { cellOfVoice } from './painted-voice.mjs';
import { cellOfNacre } from './painted-nacre.mjs';
import { cellOfNacreSites } from './painted-nacre-sites.mjs';
import { cellOfFoundrySites } from './painted-foundry-sites.mjs';
import { cellOfRelay } from './painted-relay.mjs';

const LOTS = Object.freeze({ vesper: cellOfVesper, 'vesper-scenery': cellOfVesperScenery, transport: cellOfTransport, thyr: cellOfThyr, chemical: cellOfChemical, route: cellOfRoute, voice: cellOfVoice, nacre: cellOfNacre, 'nacre-sites': cellOfNacreSites, 'foundry-sites': cellOfFoundrySites, relay: cellOfRelay });
const cellOf = name => { const [lot, sheet, cell] = name.split('/'); return LOTS[lot]?.(sheet, cell) || null; };
export const paintedNameKnown = name => name.includes('/') ? Boolean(cellOf(name)) : Boolean(sortieSpriteSize(name));
export const paintedNameLot = name => name.includes('/') ? name.split('/')[0] : null;
/** Same call as drawPaintedSortie: base centre on x, y. */
export function drawPaintedName(c, name, x, y, height, options = {}) {
  if (!name.includes('/')) return drawPaintedSortie(c, name, x, y, height, options);
  const cell = cellOf(name); if (!cell?.image) return false;
  const { facing = 1, alpha = 1, width = 0, tilt = 0 } = options, [left, top, w, h] = cell.source, scale = height ? height / h : width / w;
  c.save(); c.translate(x, y); if (tilt) c.rotate(tilt); c.scale(scale * facing, scale); c.globalAlpha *= alpha;
  c.drawImage(cell.image, left, top, w, h, -w / 2, -h, w, h); c.restore();
  return true;
}
