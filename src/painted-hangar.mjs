/** Painted maintenance bay in the presentation stage's original 960 × 480 frame. */
export const PAINTED_HANGAR_URLS = Object.freeze({
  bay: new URL('../assets/painted/hangar/bay.png', import.meta.url).href,
  chest: new URL('../assets/painted/hangar/chest.png', import.meta.url).href,
  stand: new URL('../assets/painted/hangar/stand.png', import.meta.url).href,
  crew: new URL('../assets/painted/hangar/crew.png', import.meta.url).href,
});

// The source rectangles remove the transparent safety margin. Feet and props
// retain their original contact with the floor and the artwork's aspect ratio.
const parts = {
  bay:   { size: [1774, 887],  source: [0, 0, 1774, 887],       target: [0, 0, 960, 480] },
  chest: { size: [2172, 724],  source: [16, 194, 2140, 433],   target: [70, 406.2, 78, 15.8] },
  stand: { size: [1024, 1536], source: [101, 54, 824, 1459],   target: [750, 362, 24.3, 43] },
  crew:  { size: [1024, 1536], source: [308, 78, 439, 1389],  target: [789.8, 372, 12.4, 39] },
};

const images = new Map(), states = new Map();
let loading;
function browserImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}
export function paintedHangarStatus() {
  return Object.fromEntries(Object.keys(parts).map(key => [key, { state: states.get(key) || 'idle' }]));
}
export function loadPaintedHangar({ loadImage = browserImage } = {}) {
  if (!loading) {
    loading = Promise.all(Object.entries(PAINTED_HANGAR_URLS).map(async ([key, url]) => {
      states.set(key, 'loading');
      try {
        const image = await loadImage(url, key);
        const [width, height] = parts[key].size;
        if ((image.naturalWidth || image.width) !== width || (image.naturalHeight || image.height) !== height)
          throw new Error('Unexpected hangar image dimensions');
        images.set(key, image);
        states.set(key, 'ready');
      } catch {
        states.set(key, 'failed');
      }
    })).then(paintedHangarStatus);
  }
  return loading;
}
export function drawPaintedHangarPart(ctx, key) {
  const image = images.get(key);
  if (!image || typeof ctx?.drawImage !== 'function') return false;
  const { source, target } = parts[key];
  try {
    ctx.drawImage(image, ...source, ...target);
    return true;
  } catch {
    images.delete(key);
    states.set(key, 'failed');
    return false;
  }
}
