/** Read the standalone HTML without holding every picture in one string.
 * Each picture is a `<script type="text/plain" id="asset-N">` line; a single
 * JavaScript string cannot exceed about 512 million characters. */
import { readFileSync } from 'node:fs';
const OPEN = '<script type="text/plain" id="asset-', CLOSE = '</script>\n';

export function readOffline(path) {
  const bytes = readFileSync(path), assets = new Map(), kept = [];
  let from = 0;
  for (let at = bytes.indexOf(OPEN); at >= 0; at = bytes.indexOf(OPEN, from)) {
    kept.push(bytes.subarray(from, at));
    const head = bytes.indexOf('>', at) + 1, end = bytes.indexOf(CLOSE, head);
    const [, id, file] = /id="([^"]+)" data-file="([^"]+)"/.exec(bytes.toString('latin1', at, head));
    if (assets.has(id)) throw new Error(`Duplicate embedded picture ${id}`);
    assets.set(id, { file, url: bytes.toString('latin1', head, end) });
    from = end + CLOSE.length;
  }
  kept.push(bytes.subarray(from));
  return { page: Buffer.concat(kept).toString('utf8'), assets };
}
