// Colorize the alpha of one source cell once. No compositing on the game canvas.
const variants = new WeakMap();

function surfaceFor(ctx, width, height) {
  if (typeof globalThis.OffscreenCanvas === 'function') return new globalThis.OffscreenCanvas(width, height);
  const document = ctx.canvas?.ownerDocument || globalThis.document;
  if (!document?.createElement) return null;
  return Object.assign(document.createElement('canvas'), { width, height });
}

/** The far side of a machine, 30 % darker. Painted once: a filter on the game canvas costs more than the whole scene without a graphics card.
 * Null where no second surface exists; the caller then keeps the filter, which gives the same colours. */
export function shadedSprite(ctx, image, source, shown) {
  let cache = variants.get(image);
  if (!cache) { cache = new Map(); variants.set(image, cache); }
  const key = `${source.join(',')}/shade`;
  if (cache.has(key)) return cache.get(key);
  // A canvas has no smaller copies of itself: kept near the size it is shown at, its edges stay smooth.
  const width = Math.ceil(Math.min(source[2], shown[2] * 1.5)), height = Math.ceil(Math.min(source[3], shown[3] * 1.5)), surface = surfaceFor(ctx, width, height), paint = surface?.getContext('2d') || null;
  if (paint) { paint.imageSmoothingQuality = 'high'; paint.drawImage(image, ...source, 0, 0, width, height); paint.globalCompositeOperation = 'source-atop'; paint.fillStyle = 'rgba(0,0,0,.3)'; paint.fillRect(0, 0, width, height); }
  cache.set(key, paint && surface); return paint && surface;
}

export function tintedSprite(ctx, image, source, color) {
  let cache = variants.get(image);
  if (!cache) { cache = new Map(); variants.set(image, cache); }
  const key = source.join(',') + color;
  if (cache.has(key)) return cache.get(key);
  const width = source[2], height = source[3];
  const surface = surfaceFor(ctx, width, height), paint = surface?.getContext('2d');
  if (!paint) return null;
  // Start with the canonical tint, preserve half the source's material shading,
  // then restore the original alpha. Transparent tracer tails keep their opacity.
  paint.fillStyle = color.slice(0, 7);
  paint.fillRect(0, 0, width, height);
  paint.globalAlpha = 0.55;
  paint.globalCompositeOperation = 'multiply';
  paint.drawImage(image, ...source, 0, 0, width, height);
  paint.globalAlpha = color.length === 9 ? parseInt(color.slice(7), 16) / 255 : 1;
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(image, ...source, 0, 0, width, height);
  cache.set(key, surface);
  return surface;
}
