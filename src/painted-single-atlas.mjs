function browserImage(url) {
  return new Promise((resolve, reject) => {
    const decoded = new Image();
    decoded.onload = () => resolve(decoded);
    decoded.onerror = () => reject(new Error('Sprite atlas failed to decode'));
    decoded.src = url;
  });
}

// Single-sheet equivalents of the game's multi-atlas loaders. A failed decode
// can be retried, while multiple calls for an active request share one promise.
export function singlePaintedAtlas(key, url, width, height) {
  let image = null;
  let loading = null;
  let state = 'idle';
  function status() { return { [key]: { state } }; }
  function fail() { image = null; loading = null; state = 'failed'; }
  function load({ loadImage = browserImage } = {}) {
    if (loading) return loading;
    state = 'loading';
    loading = Promise.resolve().then(() => loadImage(url, key)).then(decoded => {
      if ((decoded.naturalWidth || decoded.width) !== width || (decoded.naturalHeight || decoded.height) !== height) {
        throw new RangeError('Unexpected sprite atlas dimensions: ' + key);
      }
      image = decoded;
      state = 'ready';
    }).catch(fail).then(status);
    return loading;
  }
  return { load, status, fail, get image() { return image; } };
}
