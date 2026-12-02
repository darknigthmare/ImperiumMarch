import { singlePaintedAtlas } from './painted-single-atlas.mjs';
import { tintedSprite } from './painted-tint.mjs';

const url = new URL('../assets/painted/projectiles/projectiles.png', import.meta.url).href;
const frames = {
  bullet: [97, 327, 1053, 49],
  rocket: [126, 902, 1024, 103],
};
const atlas = singlePaintedAtlas('projectiles', url, 1254, 1254);
export const loadPaintedProjectiles = atlas.load;
export const paintedProjectilesStatus = atlas.status;

export function drawPaintedProjectile(ctx, type, x1, y1, x2, y2, color, width) {
  const frame = frames[type];
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!frame || !atlas.image || !Number.isFinite(length) || length <= 0 || width <= 0) return false;
  ctx.save();
  try {
    const texture = tintedSprite(ctx, atlas.image, frame, color);
    if (!texture) return false;
    ctx.translate(x1, y1);
    ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.drawImage(texture, 0, -width / 2, length, width);
    return true;
  } catch {
    return false;
  } finally { ctx.restore(); }
}
