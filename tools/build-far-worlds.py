"""Derive ground materials and horizons of PL05-PL08 from the project's own paintings. Sources stay untouched."""
import hashlib, json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'assets/painted/far-worlds')
CELL = (768, 304)
def layout(name):
    text = open(os.path.join(ROOT, f'src/painted-{name}-scenery-layout.mjs')).read(); start = text.index('= {') + 2
    data, _ = json.JSONDecoder().raw_decode(text[start:]); return data['terrain']
SHEETS = {n: (Image.open(os.path.join(ROOT, f'assets/painted/{n}-scenery/terrain.png')).convert('RGB'), layout(n)['frames']) for n in ('nacre', 'thyr', 'kharon')}
hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float)
def graded(source, cell, ramp, keep=.22):
    """Luminance is remapped on a colour ramp; a share of the painted hue variation is kept."""
    image, frames = SHEETS[source]; x, y, w, h = [round(v) for v in frames[cell]['materialSource']]
    a = np.asarray(image.crop((x, y, x + w, y + h)).resize(CELL, Image.LANCZOS), float); lum = a @ [.299, .587, .114]
    lo, hi = np.percentile(lum, [1, 99]); t = np.clip((lum - lo) / (hi - lo), 0, 1); stops = np.linspace(0, 1, len(ramp)); colours = np.array([hexa(c) for c in ramp])
    mapped = np.stack([np.interp(t, stops, colours[:, i]) for i in range(3)], -1); hue = (a - lum[..., None]) * (mapped.mean() / max(1, lum.mean())) ** .5
    return Image.fromarray(np.clip(mapped + hue * keep * 2, 0, 255).astype('uint8'))
WORLDS = {
    'pl05': [('kharon', 'fractured-basalt', 'ice', ['#17303c', '#3f6c7d', '#7fa9b5', '#d3e4e6']), ('nacre', 'layered-silt', 'snow', ['#2b4450', '#6f8d98', '#a9bfc5', '#e6eef0']),
             ('nacre', 'salt-masonry', 'salt', ['#2f3c42', '#73858a', '#a7b3b3', '#dbe0db']), ('kharon', 'graphite-metal', 'metal', ['#1c2a31', '#465a62', '#75888d', '#b9c6c6'])],
    'pl06': [('kharon', 'fractured-basalt', 'silica', ['#2a2130', '#655468', '#9a899c', '#dccfd6']), ('thyr', 'layered-peat', 'redmoss', ['#24141b', '#573038', '#8a4f4f', '#c08c7a']),
             ('kharon', 'refractory-masonry', 'cream', ['#312a30', '#776a67', '#ab9c8f', '#e0d2bc']), ('nacre', 'patinated-metal', 'metal', ['#2a2322', '#6b5641', '#9a7f58', '#cdb487'])],
    'pl07': [('thyr', 'dark-humus', 'ploughed', ['#1d130d', '#4b3422', '#79573a', '#ab8459']), ('thyr', 'layered-peat', 'clay', ['#2a1c12', '#65472d', '#936c44', '#c09a68']),
             ('nacre', 'salt-masonry', 'canal', ['#23241f', '#5b5a4b', '#8b8872', '#bdb79a']), ('kharon', 'graphite-metal', 'metal', ['#271512', '#66322a', '#8f4a3c', '#bb8064'])],
    'pl08': [('kharon', 'compact-scoria', 'rubble', ['#1d1a1a', '#4a4442', '#7a706a', '#aea196']), ('nacre', 'salt-masonry', 'ashlar', ['#292523', '#6a5f56', '#9b8c7c', '#cfc0a8']),
             ('kharon', 'refractory-masonry', 'terrace', ['#26201e', '#65554b', '#94806f', '#c4ad93']), ('kharon', 'graphite-metal', 'metal', ['#171b1a', '#3d4742', '#66736a', '#a08f6b'])],
}
FRAMES = {'pl05': 'panorama-pl05', 'pl06': 'panorama-pl06', 'pl07': 'panorama-pl07', 'pl08': 'panorama-pl08'}
report = {'schema': 1, 'note': 'Graded crops of existing project paintings. No generation.', 'cell': CELL, 'worlds': {}}
digest = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
for world, cells in WORLDS.items():
    sheet = Image.new('RGB', (CELL[0] * 2, CELL[1] * 2))
    for i, (source, cell, _, ramp) in enumerate(cells): sheet.paste(graded(source, cell, ramp), (i % 2 * CELL[0], i // 2 * CELL[1]))
    ground = os.path.join(OUT, f'{world}-ground.webp'); sheet.save(ground, quality=90, method=6)
    # Same scale, 2.9:1: a wide view travels with the camera; the highest sky and the lowest foreground are hidden anyway.
    painting = os.path.join(ROOT, f'assets/production/catalogue-peint/{FRAMES[world]}.png'); view = Image.open(painting).convert('RGB').crop((0, 90, 1774, 700)); horizon = os.path.join(OUT, f'{world}-horizon.webp'); view.save(horizon, quality=92, method=6)
    report['worlds'][world.upper()] = {'ground': {'cells': [c[2] for c in cells], 'sources': [f'{c[0]}:{c[1]}' for c in cells], 'sha256': digest(ground)}, 'horizon': {'source': f'{FRAMES[world]}.png', 'crop': [0, 90, 1774, 610], 'sha256': digest(horizon)}}
json.dump(report, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2); print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))})
