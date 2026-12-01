/** MI13 thermal steam. Hazard extents, warning labels and timing belong to the simulation. */
const atlasUrl = new URL('../assets/painted/foundry-steam/steam.png', import.meta.url).href;

// Measured, slightly padded rectangles in the original 1536 × 1024 transparent atlas.
// The horizontal gutter is around y=410, not the midpoint of the image.
const frames = {
  warning: [[43,258,419,122], [561,235,415,145], [1061,198,442,180]],
  jet: [[63,477,394,506], [549,449,415,535], [1060,433,416,551]],
};
const pingPong = [0, 1, 2, 1];
let atlas, loading;
let state = 'idle';

export function paintedFoundrySteamStatus() {
  return { steam: { state } };
}

function browserImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

export function loadPaintedFoundrySteam({ loadImage = browserImage } = {}) {
  if (loading) return loading;
  state = 'loading';
  loading = Promise.resolve().then(() => loadImage(atlasUrl, 'steam')).then(image => {
    if ((image.naturalWidth || image.width) !== 1536 || (image.naturalHeight || image.height) !== 1024) {
      throw new RangeError('Unexpected MI13 steam atlas dimensions');
    }
    atlas = image; state = 'ready';
    return true;
  }).catch(() => { loading = null; state = 'failed'; return false; });
  return loading;
}

export function drawPaintedFoundrySteam(ctx, phase, x, groundY, time = 0) {
  if (!atlas || !Object.hasOwn(frames, phase) || ![x, groundY, time].every(Number.isFinite)) return false;
  const frame = pingPong[Math.floor(Math.max(0, time) * 5) % pingPong.length];
  const height = phase === 'jet' ? 196 : 45;
  ctx.save();
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha *= phase === 'jet' ? .69 : .54;
    // Keep the centered outlet, original seven-stream spread and 10-unit grate clearance.
    ctx.drawImage(atlas, ...frames[phase][frame], x - 89, groundY - height, 178, height - 10);
    return true;
  } catch {
    return false;
  } finally {
    ctx.restore();
  }
}
