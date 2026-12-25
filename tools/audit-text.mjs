/**
 * Reads every screen in a real browser and reports text that is too small, cut, or printed over other text,
 * a control that scrolling cannot bring under the pointer, and a game picture that is stretched.
 * Usage: node tools/audit-text.mjs [port] [mission]. Needs Playwright; it changes nothing and saves nothing.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), port = process.argv[2] || '4650', MIN = 11;
const { chromium } = createRequire(import.meta.url)('playwright');
const SIZES = [['écran large', 2560, 1080], ['bureau', 1440, 900], ['petite fenêtre', 900, 600], ['zoom 150 %', 960, 600], ['zoom 200 %', 720, 450], ['téléphone', 390, 844], ['paysage', 844, 390]];
const MISSION = process.argv[3] || 'MI16';
const VIEWS = ['campaign', 'contracts', 'missions', 'exercises', 'hangar', 'corps', 'archives'];
/** Runs in the page. Only visible leaf text counts. */
function inspect(min) {
  /** A button kept at the bottom of its sheet has its own ground; the text scrolls behind it. */
  const pinned = e => { const button = e.closest('button'); return !!button && getComputedStyle(button).position === 'sticky'; };
  const out = [], boxes = [], name = e => `${e.id ? `#${e.id}` : `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}`} « ${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 38)} »`;
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.closest('svg,script,style,noscript,[aria-hidden=true],.visually-hidden,.sr-only,option')) continue;
    if (e.closest('dialog') && !e.closest('dialog[open]')) continue; if (document.querySelector('dialog[open]') && !e.closest('dialog[open]')) continue;
    const style = getComputedStyle(e), r = e.getBoundingClientRect(); if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || r.width < 2 || r.height < 2 || r.right < 0 || r.left > innerWidth) continue;
    if (parseFloat(style.fontSize) < min - .01) out.push(`petit ${parseFloat(style.fontSize).toFixed(1)}px ${name(e)}`);
    if ((style.overflowX === 'hidden' || style.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 2) out.push(`coupé ${name(e)}`);
    if (style.position !== 'fixed' && r.right > innerWidth + 2 && !e.closest('[class*=scroll],[class*=wrap],nav')) out.push(`déborde ${name(e)}`);
    const range = document.createRange(); range.selectNodeContents(e); for (const b of range.getClientRects()) if (b.width > 3 && b.height > 3) boxes.push([e, b]);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, p] = boxes[i], [b, q] = boxes[j]; if (a === b || a.contains(b) || b.contains(a) || pinned(a) || pinned(b)) continue; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 4 && h > Math.min(p.height, q.height) * .45) out.push(`superposé ${name(a)} / ${name(b)}`); }
  const canvas = document.getElementById('game-canvas'), shown = canvas?.getBoundingClientRect(); if (shown?.width > 50) { const wide = shown.width / shown.height; if (Math.abs(wide - canvas.width / canvas.height) > .03) out.push(`image étirée ${wide.toFixed(2)} au lieu de ${(canvas.width / canvas.height).toFixed(2)}`); }
  const open = document.querySelector('dialog[open]'), places = [document.scrollingElement, ...document.querySelectorAll('*')].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, e.scrollTop, e.scrollLeft]);
  for (const e of (open || document).querySelectorAll('button, select, input, a[href], summary')) {
    if (e.disabled || e.closest('[hidden], [aria-hidden=true], .visually-hidden, .sr-only') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const label = e.type === 'checkbox' || e.type === 'radio' || e.type === 'range' ? e.closest('label') || e : e; if (e.type === 'file' || label.getBoundingClientRect().width < 2) continue; label.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = label.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); if (x < 0 || y < 0 || x > innerWidth || y > innerHeight || !top || !(label.contains(top) || top.contains(label))) out.push(`hors d’atteinte ${name(e)}${top ? ` sous ${top.id ? `#${top.id}` : top.className || top.tagName}` : ''}`);
  }
  for (const [e, y, x] of places) { e.scrollTop = y; e.scrollLeft = x; }
  return [...new Set(out)];
}
const server = spawn('node', ['tools/server.mjs', '--port', port], { cwd: root, stdio: 'ignore' }); await new Promise(done => setTimeout(done, 900));
const browser = await chromium.launch(); let total = 0;
try {
  const save = 'tests/fixtures/campaign-v16-mi32.json', results = await Promise.all(SIZES.map(async ([size, width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, ...(size === 'téléphone' || size === 'paysage' ? { hasTouch: true, isMobile: true } : {}) }), lines = [], note = async where => { for (const line of await page.evaluate(inspect, MIN)) lines.push(`${size} · ${where} · ${line}`); };
    page.on('pageerror', error => lines.push(`${size} · erreur · ${error.message}`));
    await page.goto(`http://127.0.0.1:${port}/`); await page.evaluate(async path => { localStorage.setItem('imperium.settings.v1', JSON.stringify({ graphics: 'classic' })); localStorage.setItem('imperium.campaign.v1', await (await fetch(`/${path}`)).text()); }, save); await page.reload(); await page.waitForTimeout(900);
    for (const view of VIEWS) { const tab = page.locator(`[data-view="${view}"]`).first(); if (!await tab.count()) continue; await tab.evaluate(e => e.click()); await page.waitForTimeout(250); await note(view); }
    for (const tab of await page.locator('[data-archive]').evaluateAll(list => list.map(e => e.dataset.archive))) { await page.locator(`[data-archive="${tab}"]`).first().evaluate(e => e.click()); await page.waitForTimeout(200); await note(`archives/${tab}`); }
    await page.locator('[data-view="campaign"]').first().evaluate(e => e.click()); await page.locator('[data-chapter="' + MISSION + '"]').evaluate(e => e.click()); await page.locator('#campaign-deploy').evaluate(e => e.click()); await page.waitForTimeout(300); await note('briefing');
    await page.locator('#launch').evaluate(e => e.click()); await page.waitForFunction(() => document.querySelector('#mission-intro').classList.contains('visible'), null, { timeout: 90000 }); await page.waitForTimeout(700); await note('mission, ouverture'); await page.waitForFunction(() => { const e = document.querySelector('#mission-intro'); return !e.classList.contains('visible') && getComputedStyle(e).opacity === '0'; }, null, { timeout: 90000 }); await page.waitForTimeout(700); await note('mission'); await page.locator('#pause-button').evaluate(e => e.click()); await page.waitForTimeout(300); await note('pause'); await page.close(); return lines;
  }));
  for (const line of results.flat()) { total++; console.log(line); }
} finally { await browser.close(); server.kill(); }
console.log(total ? `TEXTE : ${total} défaut(s).` : 'TEXTE : aucun défaut relevé.'); process.exitCode = total ? 1 : 0;
