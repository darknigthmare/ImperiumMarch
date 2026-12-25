/** Draws turned earth, wires, roofs, cables, stones and the wreck across the way. It reads the rules and writes nothing. */
import { groundUnder } from './simulation.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { MINE_NAMES, FIELD } from './field-simulation.mjs';

const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function label(c, text, x, y, color = '#e8e2cf', size = 11) { c.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#101918'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
function line(c, points, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
/** What anyone can see before any detector: a patch of earth that has been moved. */
function earth(c, mine, y) {
  if (['stepped', 'probed', 'fired'].includes(mine.end)) { c.fillStyle = '#17150f'; c.beginPath(); c.ellipse(mine.x, y + 3, 46, 10, 0, 0, 7); c.fill(); c.strokeStyle = '#6a5a42'; c.lineWidth = 4; c.beginPath(); c.ellipse(mine.x, y + 1, 48, 9, 0, Math.PI, 0); c.stroke(); return; }
  const wood = mine.kind === 'wood', w = wood ? 34 : 26; const g = c.createLinearGradient(0, y - 8, 0, y + 6); g.addColorStop(0, wood ? '#8a6d49' : '#6f5c42'); g.addColorStop(1, '#3a2e20'); c.fillStyle = g; c.beginPath(); c.ellipse(mine.x, y, w, wood ? 7 : 5, 0, 0, 7); c.fill();
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#a58761' : '#4c3b29'; c.beginPath(); c.arc(mine.x + (noise(i + mine.x) - .5) * w * 1.9, y - 2 - noise(i * 3 + mine.x) * 5, 1.6 + noise(i * 7) * 1.8, 0, 7); c.fill(); }
  if (mine.end === 'lifted') { c.fillStyle = '#1c1812'; c.beginPath(); c.ellipse(mine.x, y - 1, 13, 4, 0, 0, 7); c.fill(); line(c, [[mine.x + 24, y], [mine.x + 24, y - 34]], '#c7c0a4', 2.5); c.fillStyle = '#d9d2b4'; c.beginPath(); c.moveTo(mine.x + 24, y - 34); c.lineTo(mine.x + 40, y - 28); c.lineTo(mine.x + 24, y - 22); c.fill(); return; }
  if (!mine.known) return;
  c.fillStyle = '#12191a'; c.beginPath(); c.roundRect(mine.x - 15, y - 12, 30, 11, 4); c.fill(); c.fillStyle = wood ? '#a8804e' : '#7f897e'; c.beginPath(); c.roundRect(mine.x - 13, y - 11, 26, 8, 3); c.fill(); c.fillStyle = '#e0a049'; c.fillRect(mine.x - 3, y - 15, 6, 4);
}
/** A lived-in front: stone, cornice, lit windows, a parapet someone can stand behind. */
function house(c, s, roof) {
  const y = groundUnder(s, roof.x), a = roof.x - roof.w / 2, top = y - roof.h, g = c.createLinearGradient(a, 0, a + roof.w, 0); g.addColorStop(0, '#8d7f6b'); g.addColorStop(.55, '#6f6456'); g.addColorStop(1, '#433d38');
  c.fillStyle = '#1d2326'; c.fillRect(a + 14, top - 54, roof.w - 28, 56); c.fillStyle = '#a89d84'; c.fillRect(a + 17, top - 51, roof.w - 34, 50); c.fillStyle = '#6d6a5b'; c.fillRect(a + 8, top - 60, roof.w - 16, 8); // A wash-house: people stand out against it.
  c.fillStyle = '#171a1c'; c.fillRect(a - 3, top - 3, roof.w + 6, roof.h + 8); c.fillStyle = g; c.fillRect(a, top, roof.w, roof.h + 5);
  c.save(); c.beginPath(); c.rect(a, top, roof.w, roof.h); c.clip(); for (let row = 0; row * 17 < roof.h; row++) { c.strokeStyle = '#2f2a2648'; c.lineWidth = 1; c.beginPath(); c.moveTo(a, top + row * 17); c.lineTo(a + roof.w, top + row * 17); for (let x = a + (row % 2) * 19; x < a + roof.w; x += 38) { c.moveTo(x, top + row * 17); c.lineTo(x, top + row * 17 + 17); } c.stroke(); }
  for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#2f2a2622' : '#c9b99a26'; c.fillRect(a + noise(i + roof.x) * roof.w, top + noise(i * 3) * roof.h, 34, 15); } c.restore();
  const cols = Math.round(roof.w / 58), rows = Math.floor((roof.h - 40) / 66);
  for (let row = 0; row < rows; row++) for (let i = 0; i < cols; i++) { const x = a + (i + .5) * roof.w / cols - 12, wy = top + 30 + row * 66, lit = noise(i * 5 + row * 11 + roof.x) > .62; c.fillStyle = '#2a2622'; c.fillRect(x - 4, wy - 4, 32, 45); c.fillStyle = lit ? '#e3b35f' : '#1c2529'; c.fillRect(x, wy, 24, 36); if (lit) { c.fillStyle = '#f6dc9a77'; c.fillRect(x + 3, wy + 3, 18, 14); } line(c, [[x + 12, wy], [x + 12, wy + 36]], '#2a2622', 2); line(c, [[x, wy + 16], [x + 24, wy + 16]], '#2a2622', 2); c.fillStyle = '#a89a80'; c.fillRect(x - 6, wy + 39, 36, 5); }
  c.fillStyle = '#1d1b19'; c.fillRect(roof.x - 17, y - 50, 34, 50); c.fillStyle = '#4b3f31'; c.fillRect(roof.x - 13, y - 46, 26, 46); c.fillStyle = '#b3a488'; c.fillRect(a - 9, top - 1, roof.w + 18, 9); c.fillStyle = '#2b2723'; c.fillRect(a - 9, top + 8, roof.w + 18, 3);
}
function parapet(c, s, roof) { const top = groundUnder(s, roof.x) - roof.h, a = roof.x - roof.w / 2; c.fillStyle = '#1d1b19'; c.fillRect(a - 7, top - 15, roof.w + 14, 16); c.fillStyle = '#8e8069'; c.fillRect(a - 5, top - 13, roof.w + 10, 12); for (let x = a + 6; x < a + roof.w; x += 24) { c.fillStyle = '#5b5145'; c.fillRect(x, top - 11, 3, 10); } }
function stairs(c, s, roof, site) {
  const y = groundUnder(s, site.x), job = s.engagement.job, k = site.done ? 1 : job?.id === site.id ? job.progress : 0, bx = site.x + 24, topX = roof.x + roof.w / 2 - 4, long = Math.hypot(bx - topX, roof.h), lean = Math.PI - (Math.PI - Math.atan2(roof.h, topX - bx)) * 1, angle = lean * k + .04 * (1 - k);
  c.save(); c.translate(bx, y - 5); c.rotate(-angle); for (const dy of [-8, 8]) { line(c, [[0, dy], [long, dy]], '#141a1a', 6); line(c, [[0, dy], [long, dy]], '#8f7450', 3); } for (let x = 10; x < long; x += 17) line(c, [[x, -8], [x, 8]], '#b39568', 2.5); c.restore();
}
const stone = (c, s, item, y, x) => { const g = c.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, '#9aa28c'); g.addColorStop(1, '#4a5147'); c.fillStyle = '#161c19'; c.beginPath(); c.moveTo(x - 22, y + 3); c.lineTo(x - 16, y - 58); c.lineTo(x + 2, y - 72); c.lineTo(x + 18, y - 54); c.lineTo(x + 24, y + 3); c.fill(); c.fillStyle = g; c.beginPath(); c.moveTo(x - 19, y + 2); c.lineTo(x - 13, y - 56); c.lineTo(x + 2, y - 68); c.lineTo(x + 15, y - 52); c.lineTo(x + 21, y + 2); c.fill();
  for (let i = 0; i < 3; i++) line(c, [[x - 8, y - 48 + i * 9], [x + 8, y - 50 + i * 9]], item.read === 'read' ? '#f0cf86' : '#232a25', 3); line(c, [[x - 15, y - 20], [x - 4, y - 16], [x + 4, y - 21], [x + 17, y - 17]], '#b06b45', 4); c.fillStyle = '#b06b45'; c.beginPath(); c.arc(x + 3, y - 19, 5, 0, 7); c.fill(); };

export function drawField(view, s) {
  const f = s.engagement.field, c = view.ctx; if (!f) return; c.save(); c.lineCap = 'round';
  for (const roof of f.roofs) if (view.visible(roof.x, roof.w)) house(c, s, roof);
  for (const item of f.stones) { const site = s.engagement.sites.find(other => other.id === item.id); if (view.visible(site.x, 60)) stone(c, s, item, groundUnder(s, site.x), site.x); }
  for (const item of f.stones) if (item.read === 'read') { const [a, b] = item.zone; for (let x = a; x < b; x += 15) { const y = groundUnder(s, x); line(c, [[x, y - 2], [x + 8, y - 9]], `rgba(240,207,134,${item.sure / 130})`, 2.5); } }
  const box = s.engagement.sites.find(site => site.id === f.box); if (box && !box.destroyed) for (const mine of f.mines) if (mine.kind === 'wired' && !mine.end) { const points = []; for (let x = mine.x; x <= box.x; x += 24) points.push([x, groundUnder(s, x) - 2 - noise(x) * 4]); line(c, points, '#141a1a', 3.5); line(c, points, mine.at !== null ? '#ff9a62' : '#a8553c', 1.6); }
  for (const mine of f.mines) if (view.visible(mine.x, 60)) earth(c, mine, groundUnder(s, mine.x));
  for (const site of s.engagement.sites) if (site.kind === 'wreck' && !site.destroyed && view.visible(site.x, 200)) { const job = s.engagement.job, k = site.done ? 1 : job?.id === site.id ? job.progress : 0, y = groundUnder(s, site.x); c.save(); c.globalAlpha = 1 - k * .35; drawPaintedName(c, 'transport/wagons/ore-wreck', site.x, y + 5 + k * 34, 0, { width: 190, tilt: k * .2 }); c.restore(); }
  c.restore();
}
/** In front of the people: parapets, stairs, the taut cable and its landing. */
export function drawFieldFront(view, s) {
  const f = s.engagement.field, c = view.ctx, p = s.player; if (!f) return; c.save(); c.lineCap = 'round';
  for (const roof of f.roofs) if (view.visible(roof.x, roof.w)) { parapet(c, s, roof); const site = s.engagement.sites.find(other => other.id === roof.stairs); if (site) stairs(c, s, roof, site); }
  if (f.line) { const roof = f.roofs.find(item => item.id === f.line), top = groundUnder(s, roof.x) - roof.h - 26, x = roof.x + Math.sign(p.x - roof.x) * roof.w * .4; for (const [color, width] of [['#141a1a', 5], ['#d9cfa8', 2]]) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(p.x, p.y - p.height / 2); c.quadraticCurveTo((p.x + x) / 2, Math.max(p.y - p.height / 2, top) + 16, x, top); c.stroke(); } }
  for (const mine of f.mines) if (mine.at !== null && !mine.end) { const y = groundUnder(s, mine.x) - 10, k = Math.max(0, (mine.at - s.elapsed) / FIELD.fuse); c.strokeStyle = '#ff8a5a'; c.lineWidth = 4; c.beginPath(); c.arc(mine.x, y, 18 + k * 50, 0, 7); c.stroke(); }
  if (s.walker.nacelle) { const n = f.carried, x = p.x - p.facing * p.width * .34, y = p.y + p.height * .1; c.fillStyle = '#141a1a'; c.beginPath(); c.roundRect(x - 30, y - 12, 60, 24, 7); c.fill(); c.fillStyle = '#cfcbb8'; c.beginPath(); c.roundRect(x - 28, y - 10, 56, 20, 6); c.fill(); c.fillStyle = '#a8452f'; c.fillRect(x - 3, y - 7, 6, 14); c.fillRect(x - 7, y - 3, 14, 6); for (let i = 0; i < 4; i++) { c.fillStyle = i < n ? '#e6b46c' : '#59605a'; c.fillRect(x - 24 + i * 13 + (i > 1 ? 6 : 0), y + 5, 7, 3); } }
  c.restore();
}
export function drawFieldLabels(view, s) {
  const f = s.engagement.field, c = view.ctx; if (!f) return;
  for (const mine of f.mines) if (mine.known && !mine.end && view.visible(mine.x, 60)) label(c, MINE_NAMES[mine.kind], mine.x, groundUnder(s, mine.x) - 24, mine.kind === 'wired' ? '#ff9a78' : '#f0cf86', 11);
  for (const item of f.stones) if (item.read === 'read') { const x = (item.zone[0] + item.zone[1]) / 2; if (view.visible(x, 90)) label(c, `BOIS ? SÛR À ${item.sure} %`, x, groundUnder(s, x) + 26, '#f0cf86', 11); }
  for (const roof of f.roofs) if (view.visible(roof.x, 120)) { const left = s.engagement.people.filter(person => person.roof === roof.id && ['roof', 'descending'].includes(person.state) && person.alive).length; label(c, left ? `${left} SUR LE TOIT` : 'TOIT VIDE', roof.x, groundUnder(s, roof.x) - roof.h - 62, left ? '#e6b46c' : '#a6c3aa', 12); }
  for (const paper of f.papers) if (paper.state !== 'paper') { const site = s.engagement.sites.find(item => item.id === paper.id); if (view.visible(site.x, 80)) label(c, { aboard: 'COPIE À BORD', sent: 'COPIE TRANSMISE', lost: 'COPIE VOILÉE' }[paper.state], site.x, groundUnder(s, site.x) - 98, paper.state === 'lost' ? '#ff9a78' : '#a6c3aa', 11); }
}
