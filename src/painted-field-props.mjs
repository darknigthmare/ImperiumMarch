import { singlePaintedAtlas } from './painted-single-atlas.mjs';
// Source rectangles enclose the visible alpha of the original, unmodified sheet.
const url = new URL('../assets/painted/field-props/props.png', import.meta.url).href;
const frames = {
  relay:        { source: [187, 11, 240, 650],  target: [-38, -177, 78, 177] },
  wreck:        { source: [675, 361, 528, 283], target: [-43, -58, 89, 58] },
  terminal:     { source: [154, 712, 315, 494], target: [-27, -83, 55, 83] },
  supply:       { source: [701, 869, 441, 286], target: [-24, -15, 51, 33] },
};
const atlas = singlePaintedAtlas('props', url, 1254, 1254);
export const loadPaintedFieldProps = atlas.load;
export const paintedFieldPropsStatus = atlas.status;

export function drawPaintedFieldProp(ctx, part) {
  const frame = frames[part];
  if (!frame || !atlas.image || typeof ctx?.drawImage !== 'function') return false;
  try {
    ctx.drawImage(atlas.image, ...frame.source, ...frame.target);
    return true;
  } catch {
    atlas.fail();
    return false;
  }
}
