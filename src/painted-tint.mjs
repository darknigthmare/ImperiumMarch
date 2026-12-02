// Colorize the alpha of one source cell once. No compositing on the game canvas.
const variants = new WeakMap();

export function tintedSprite(ctx, image, source, color) {
  let cache = variants.get(image);
  if (!cache) { cache = new Map(); variants.set(image, cache); }
  const key = source.join(',') + color;
  if (cache.has(key)) return cache.get(key);
  const width = source[2], height = source[3];
  let surface;
  if (typeof globalThis.OffscreenCanvas === 'function') {
    surface = new globalThis.OffscreenCanvas(width, height);
  } else {
    const document = ctx.canvas?.ownerDocument || globalThis.document;
    if (!document?.createElement) return null;
    surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
  }
  const paint = surface.getContext('2d');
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
