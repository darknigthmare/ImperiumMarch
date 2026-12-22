#!/usr/bin/env python3
"""Turn the sixteen-piece sheets of the painted catalogue into articulated walker parts.

The original PNGs are read, never written. Each sheet becomes one WebP at its original size, and every
joint is measured on the alpha: ring centres of the limbs, collar and sole of the foot, mount and muzzle of the gun.
"""
from pathlib import Path
import hashlib, json, math, subprocess
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE, OUT = ROOT / 'assets/production/catalogue-peint', ROOT / 'assets/painted/chassis'
RIGS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {CATALOGUE_WALKERS} from './src/chassis.mjs'; console.log(JSON.stringify(CATALOGUE_WALKERS));"], cwd=ROOT, text=True))
sheets = {s['id']: s for s in json.loads((SOURCE / 'manifest.json').read_text())['sheets']}
r = lambda values: [round(float(v), 4) for v in values]
OUT.mkdir(parents=True, exist_ok=True)
layout, files = {}, []

for rig in RIGS:
    key, sheet = rig['id'], sheets['rig-' + rig['id'].lower()]
    raw = (SOURCE / sheet['file']).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == sheet['sha256'], key
    im = Image.open(SOURCE / sheet['file']).convert('RGBA')
    solid = im.getchannel('A').point(lambda v: 255 if v >= 32 else 0)
    frames = {}
    for item in sheet['frames']:
        name = item['id'][len(key) + 1:]
        x, y, w, h = item['source']
        box = solid.crop((x, y, x + w, y + h)).getbbox()
        x, y, w, h = x + box[0], y + box[1], box[2] - box[0], box[3] - box[1]
        mask = solid.crop((x, y, x + w, y + h))
        px = mask.load()
        columns = lambda i: [j for j in range(h) if px[i, j]]
        rows = lambda j: [i for i in range(w) if px[i, j]]
        kind = name.split('-')[0]
        if kind in ('upper', 'lower', 'turret'):
            # The limb ends in two rings: their centres lie one ring radius from each end of the ink.
            left = columns(4); cy = (left[0] + left[-1]) / 2
            if kind == 'turret':
                radius = min(cy, h - cy); tip = columns(w - 5)
                pivot, end, length = [radius, cy], [w - 2, (tip[0] + tip[-1]) / 2], {2: 92, 4: 112, 6: 101}[rig['legs']]
            else:
                right = columns(w - 5); ey = (right[0] + right[-1]) / 2
                pivot, end, length = [w * .115, cy], [w * .885, ey], 100
            dx, dy = end[0] - pivot[0], end[1] - pivot[1]
            scale = length / math.hypot(dx, dy)
            frame = {'target': r([-pivot[0] * scale, -pivot[1] * scale, w * scale, h * scale]), 'rotation': round(-math.atan2(dy, dx), 8)}
        elif kind == 'hull':
            # Armour only: rails and antennas above it may rise past the nominal hull.
            full = [j for j in range(h) if len(rows(j)) >= w * .5]
            top, bottom = full[0], full[-1]
            sx, sy = rig['width'] * 1.1 / w, rig['bodyHeight'] * 1.05 / (bottom - top)
            frame = {'target': r([-w * sx / 2, rig['bodyHeight'] * .48 - bottom * sy, w * sx, h * sy])}
        elif kind in ('hip', 'knee'):
            scale = 28 / min(w, h)
            frame = {'target': r([-w * scale / 2, -h * scale / 2, w * scale, h * scale])}
        elif kind == 'foot':
            collar = rows(6); ax = (collar[0] + collar[-1]) / 2; sole = rows(h - 6)
            sx = rig['footWidth'] / (sole[-1] - sole[0]); tall = rig['footWidth'] * .37
            frame = {'target': r([-ax * sx, -tall, w * sx, tall])}
        else:
            frame = {'target': r([-11, -rig['bodyHeight'] * .325, 22, rig['bodyHeight'] * .65])}
        frames[name] = {'source': [x, y, w, h], **frame}
    file = f'{key.lower()}.webp'
    im.save(OUT / file, 'WEBP', quality=88, method=6, alpha_quality=95)
    data = (OUT / file).read_bytes()
    layout[key] = {'size': list(im.size), 'frames': frames}
    files.append({'key': key, 'name': rig['name'], 'path': f'assets/painted/chassis/{file}', 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(),
                  'original': f"assets/production/catalogue-peint/{sheet['file']}", 'originalSha256': sheet['sha256'], 'frames': len(frames)})

(ROOT / 'src/chassis-layout.mjs').write_text('/** Written by tools/build-chassis-sprites.py. Measured on the original parts; do not edit by hand. */\nexport const CHASSIS_LAYOUT = '
    + json.dumps(layout, separators=(',', ':')) + ';\n')
(OUT / 'manifest.json').write_text(json.dumps({'schema': 1, 'title': 'Treize châssis du catalogue — pièces articulées', 'indexer': 'tools/build-chassis-sprites.py',
    'note': 'Copies WebP des planches peintes du catalogue ; les PNG d’origine restent inchangés. Aucune nouvelle peinture.', 'files': files}, ensure_ascii=False, indent=2) + '\n')
print(len(files), 'chassis', sum(f['bytes'] for f in files))
