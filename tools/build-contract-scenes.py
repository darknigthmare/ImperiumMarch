"""Compose one key scene per bible contract (CT01-CT24) from the project's own painted art.

No image is generated and no source is modified. Each scene lists its actors, so the manifest
states exactly which painted files it reuses. Requires Pillow and NumPy.
"""
import argparse, hashlib, importlib.util, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('unit_actions', ROOT / 'tools/build-unit-actions.py')
units = importlib.util.module_from_spec(spec); spec.loader.exec_module(units)
OUT = ROOT / 'assets/production/contrats'
W, H = 1280, 720
PROD = 'assets/production/'
used = set()
CATALOG = {f['id']: (s, f) for s in json.loads((ROOT / PROD / 'catalogue-peint/manifest.json').read_text())['sheets'] for f in s['frames']}
MARCH = {a['walker']: (d, a) for d in ('marches-catalogue', 'marches-peintes')
         for a in json.loads((ROOT / PROD / d / 'manifest.json').read_text())['atlases']}


def load(path):
    used.add(path); return Image.open(ROOT / path).convert('RGBA')


def trim(im):
    return im.crop(im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())


def cell(path, cols, rows, n):
    used.add('assets/painted/' + path); return units.cell(path, cols, rows, n)


def cat(uid):
    s, f = CATALOG[uid]; used.add(PROD + 'catalogue-peint/' + s['file'])
    if f.get('isolatedFile'): return trim(load(PROD + 'catalogue-peint/' + f['isolatedFile']))
    x, y, w, h = f['source']; return trim(Image.open(ROOT / PROD / 'catalogue-peint' / s['file']).convert('RGBA').crop((x, y, x + w, y + h)))


def walker(uid, n=3):
    d, a = MARCH[uid]; used.add(PROD + f'{d}/{a["file"]}'); x, y, w, h = a['frames'][n]['rect']
    return trim(Image.open(ROOT / PROD / d / a['file']).convert('RGBA').crop((x, y, x + w, y + h)))


def act(uid, n):
    return trim(load(PROD + f'actions-unites/sprites/{uid.lower()}-{n:02}.png'))


def lit(im, k=1.55):
    r, g, b, a = im.split(); return Image.merge('RGBA', [c.point(lambda v: min(255, round(v * k))) for c in (r, g, b)] + [a])


civ = lambda n: lit(cell('combat/civilian.png', 4, 3, n))


def worker(n):
    """The mechanic sheet has uneven rows: keep the tallest block so no neighbour's boots remain."""
    c = cell('mi14/worker-mechanic.png', 4, 2, n); rows = (np.array(c.getchannel('A')) > 8).any(1); best = (0, 0); start = None
    for y, on in enumerate([*rows, False]):
        if on and start is None: start = y
        elif not on and start is not None: best = max(best, (y - start, start)); start = None
    return lit(trim(c.crop((0, best[1], c.width, best[1] + best[0]))), 1.3)


def pillar():
    c = cell('vesper-scenery/viaduct.png', 3, 2, 0); a = np.array(c.getchannel('A')); empty = np.where((a > 8).sum(0) == 0)[0]
    return trim(c.crop((0, 0, int(empty[0]) if len(empty) else c.width, c.height)))


class Scene:
    def __init__(s, bg, x=.5, zoom=1., y=1., ambient=(150, 150, 150), haze=(150, 150, 150), dim=1., blur=0):
        im = Image.open(ROOT / bg).convert('RGB'); used.add(bg)
        k = max(W / im.width, H / im.height) * zoom; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ox, oy = round((im.width - W) * x), round((im.height - H) * y)
        im = im.crop((ox, oy, ox + W, oy + H))
        if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
        s.im = im.point(lambda v: round(v * dim)).convert('RGBA'); s.ambient, s.haze, s.ground = np.array(ambient) / 168, haze, 640

    def soil(s, texture, y, tint=(1, 1, 1), wave=6, seed=1, rim=1.25, scale=.6):
        """Painted ground band: mirrored tiles, uneven top edge, darker with depth."""
        t = cell(*texture).convert('RGB'); t = t.crop((8, 8, t.width - 8, t.height - 8)); t = t.resize((round(t.width * scale), round(t.height * scale)), Image.LANCZOS)
        band = Image.new('RGB', (W, H - y + 40))
        for i in range(W // t.width + 2):
            for j in range(band.height // t.height + 1):
                q = t.transpose(Image.FLIP_LEFT_RIGHT) if i % 2 else t; q = q.transpose(Image.FLIP_TOP_BOTTOM) if j % 2 else q
                band.paste(q, (i * t.width - (seed * 137) % t.width, j * t.height))
        a = np.array(band).astype(float); xs = np.arange(W); edge = 20 + wave * (np.sin(xs / 97 + seed) + .6 * np.sin(xs / 41 + seed * 2.3) + .3 * np.sin(xs / 13))
        d = np.arange(a.shape[0])[:, None] - edge[None]
        a *= (np.array(tint) * s.ambient)[None, None] * (np.clip(1.12 - d / 260, .35, 1.12) * np.where((d > 0) & (d < 5), rim, 1))[..., None]
        band = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA'); band.putalpha(Image.fromarray((np.clip(d + .5, 0, 1) * 255).astype('uint8')))
        s.im.alpha_composite(band, (0, y - 20)); s.ground = y + 4; return s

    def put(s, art, x, h, y=None, depth=0., flip=False, rot=0, shadow=True, light=1., sink=2, dark=0.):
        """x is the centre, h the visible height, depth fades towards the haze colour."""
        if flip: art = art.transpose(Image.FLIP_LEFT_RIGHT)
        if rot: art = trim(art.rotate(rot, Image.BICUBIC, expand=True))
        w = max(1, round(art.width * h / art.height)); art = art.resize((w, round(h)), Image.LANCZOS)
        a = np.array(art).astype(float); rgb = a[..., :3]; lum = rgb.max(2, keepdims=True)
        tint = np.where(lum > 215, 1, s.ambient)  # lamps keep their own light
        rgb = rgb * tint * light * (1 - dark); rgb = rgb * (1 - depth) + np.array(s.haze) * depth
        a[..., :3] = np.clip(rgb, 0, 255); art = Image.fromarray(a.astype('uint8')); y = s.ground if y is None else y
        if shadow:
            sh = Image.new('RGBA', (w + 60, 50)); ImageDraw.Draw(sh).ellipse((24, 17, w + 36, 33), fill=(6, 8, 10, round(165 * (1 - depth))))
            s.im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)), clip(x - w / 2 - 30, y - 25, sh)) if 0 <= x - w / 2 - 30 else s.paste(sh.filter(ImageFilter.GaussianBlur(6)), x - w / 2 - 30, y - 25)
        s.paste(art, x - w / 2, y - h + sink); return s

    def paste(s, im, x, y):
        x, y = round(x), round(y); l, t = max(0, -x), max(0, -y)
        if l >= im.width or t >= im.height or x >= W or y >= H: return s
        s.im.alpha_composite(im.crop((l, t, im.width, im.height)), (max(0, x), max(0, y))); return s

    def fx(s, f, scale=1.):
        """Reuse the unit effects, drawn in scene pixels."""
        units.BODY[:] = [0, 0, .55, 1]; pad = Image.new('RGBA', (W + 2 * units.PAD, H + 2 * units.PAD)); f(pad)
        s.im.alpha_composite(pad.crop((units.PAD, units.PAD, units.PAD + W, units.PAD + H))); return s

    def cable(s, a, b, sag=30, width=3, color=(34, 32, 30)):
        pts = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, 40)]
        lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay); d.line(pts, fill=color + (255,), width=width, joint='curve')
        d.line([(x, y - 1) for x, y in pts], fill=(150, 140, 120, 90), width=1); s.im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(.5))); return s

    def fog(s, y0, y1, alpha=.6, color=None):
        a = np.zeros((H, W, 4), 'uint8'); a[..., :3] = color or s.haze; yy = np.arange(H)[:, None]; xx = np.arange(W)[None]
        mid = (y0 + y1) / 2 + 14 * np.sin(xx / 150) + 9 * np.sin(xx / 57 + 1); g = np.exp(-((yy - mid) / ((y1 - y0) / 2)) ** 2)
        a[..., 3] = (g * 255 * alpha).astype('uint8'); s.im.alpha_composite(Image.fromarray(a)); return s

    def rain(s, n=420, angle=.18, length=26, alpha=70, seed=3):
        r = np.random.default_rng(seed); lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
        for x, y, k in zip(r.uniform(-60, W, n), r.uniform(-30, H, n), r.uniform(.5, 1.2, n)):
            d.line((x, y, x - angle * length * k, y + length * k), fill=(200, 214, 222, round(alpha * k)), width=1)
        s.im.alpha_composite(lay); return s

    def snow(s, n=360, seed=5):
        r = np.random.default_rng(seed); lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
        for x, y, k in zip(r.uniform(0, W, n), r.uniform(0, H, n), r.uniform(.6, 2.4, n)):
            d.ellipse((x - k * 1.6, y - k, x + k * 1.6, y + k), fill=(232, 240, 246, round(70 + 45 * k)))
        s.im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(.7))); return s

    def front(s, path):
        f = Image.open(ROOT / path).convert('RGBA'); used.add(path); k = W / f.width; f = f.resize((W, round(f.height * k)), Image.LANCZOS)
        return s.paste(f, 0, H - f.height)

    def finish(s, grade=(1, 1, 1), vignette=.42, night=0.):
        a = np.array(s.im.convert('RGB')).astype(float); yy, xx = np.indices((H, W))
        v = ((xx / W - .5) ** 2 * 1.5 + (yy / H - .5) ** 2 * 1.7); a *= (1 - vignette * np.clip(v * 2, 0, 1))[..., None] * np.array(grade) * (1 - night)
        a = 255 * (a / 255) ** .98; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def clip(x, y, _): return max(0, round(x)), max(0, round(y))


flash, puff, glow, waves, cone, line = units.flash, units.puff, units.glow, units.waves, units.cone, units.line
A, P_, C = 'assets/art/', 'assets/painted/worlds/', 'assets/painted/chronicles/'
ICE, SILICA, FIELD, STONE = (1.9, 2.35, 2.75), (1.22, 1.62, 2.0), (1.9, 1.75, 1.2), (1.7, 1.5, 1.35)


def vesper(x=.5, **k): return Scene(A + 'vesper-panorama.png', x, ambient=(176, 158, 136), haze=(170, 128, 104), **k)
def nacre(x=.5, **k): return Scene(P_ + 'nacre.png', x, ambient=(140, 156, 160), haze=(126, 146, 152), **k)
def thyr(x=.5, **k): return Scene(P_ + 'thyr.png', x, ambient=(150, 166, 138), haze=(126, 152, 122), **k)
def kharon(x=.5, **k): return Scene(P_ + 'kharon.png', x, ambient=(150, 144, 142), haze=(104, 100, 102), **k)
def pano(n, x=.5, **k):
    tone = {5: ((158, 172, 186), (128, 156, 178)), 6: ((172, 158, 176), (168, 150, 178)), 7: ((178, 166, 140), (176, 162, 138)), 8: ((168, 150, 140), (150, 126, 116))}[n]
    return Scene(PROD + f'catalogue-peint/panorama-pl0{n}.png', x, ambient=tone[0], haze=tone[1], **{'blur': 1.6, 'dim': .82, **k})


VS, TS, KS, NS = ('vesper-scenery/terrain.png', 2, 2), ('thyr-scenery/terrain.png', 2, 2), ('kharon-scenery/terrain.png', 2, 2), ('nacre-scenery/terrain.png', 2, 2)


def ct01():
    s = Scene(C + 'are-quarry.webp', .5, ambient=(176, 144, 116), haze=(150, 100, 74)); s.ground = 610
    s.put(cell('kharon-scenery/props.png', 3, 2, 1), 905, 120, 590).put(cell('vesper-scenery/props.png', 3, 2, 5), 1080, 130, 606).put(cell('vesper-scenery/props.png', 3, 2, 1), 760, 90, 600)
    s.put(walker('WK05'), 330, 250).cable((395, 470), (850, 520), 18, 4).put(cell('nacre-sites/hydraulics.png', 4, 2, 0), 890, 118, 612, rot=-9)
    s.put(cell('combat/convoy.png', 3, 2, 0), 1140, 96, 640, flip=True)
    for i, x in enumerate((560, 610, 700)): s.put(lit(cell('mi14/worker.png', 4, 2, i + 1), 1.3), x, 58, 622 + i * 4, flip=i == 2)
    return s.fx(puff(985, 520, 150, 'particles/dust.png', 2, .35)).fx(puff(770, 596, 120, 'particles/dust.png', 4, .3)).finish()


def ct02():
    s = vesper(.35).soil((*VS, 0), 610, seed=2)
    for x in range(40, 1400, 160): s.put(cell('vesper-scenery/viaduct.png', 3, 2, 2), x, 40, 652, shadow=False)
    s.put(cell('transport/wagons.png', 4, 2, 6), 760, 150, 622).put(cell('transport/wagons.png', 4, 2, 0), 1070, 142, 622, dark=.12)
    s.put(cell('field-props/props.png', 2, 2, 3), 600, 44, 622).put(cell('field-props/props.png', 2, 2, 3), 552, 40, 624)
    s.put(walker('WK01'), 270, 300).put(civ(0), 498, 60).put(civ(11 - 2), 470, 60, flip=True)
    return s.fx(cone(368, 408, 12, 13, 430, (255, 206, 130), .38)).fx(puff(700, 610, 150, 'particles/dust.png', 1, .35)).finish()


def ct03():
    s = Scene(C + 'are-dike-high.webp', .55, ambient=(128, 148, 164), haze=(70, 98, 116)); s.ground = 600
    s.put(cell('field-props/props.png', 2, 2, 0), 690, 290, 588).fx(glow(722, 330, 130, (255, 190, 90), .7)).fx(cone(722, 330, 188, 14, 620, (255, 210, 140), .4))
    s.put(walker('WK02'), 470, 190, 602, light=1.25).put(act('EN12', 3), 625, 62, 604)
    s.put(cell('combat/skimmer.png', 3, 2, 0), 1040, 92, 540, light=1.5, flip=True).put(cell('combat/skimmer.png', 3, 2, 0), 1170, 66, 500, light=1.4, depth=.12, flip=True)
    s.fx(flash(962, 516, 184, 84)).fx(line([(950, 516), (770, 505)], (255, 214, 150), 2)).fog(500, 640, .2).rain()
    return s.front(C + 'are-dike-front.webp').finish()


def ct04():
    s = nacre(.6); s.ground = 612
    s.put(cat('VE08'), 1010, 205, 560, depth=.08).put(cell('nacre/ferry.png', 2, 2, 3), 560, 170, 640, rot=-5).put(walker('WK07'), 190, 150, 640)
    s.cable((285, 590), (430, 590), 6, 4).cable((880, 440), (690, 560), 26, 4)
    for i, x in enumerate((520, 552, 586, 618)): s.put(civ((8, 9, 0, 10)[i]), x, 44, 590 - i % 2 * 3, shadow=False)
    s.fx(puff(650, 540, 130, n=1, alpha=.55)).fx(puff(690, 480, 160, n=4, alpha=.4)).fog(620, 700, .75, (92, 122, 130))
    return s.rain(260, .1, 20, 50).finish()


def ct05():
    s = thyr(.4).soil((*TS, 2), 606, (1.5, 1.5, 1.3), seed=4)
    for x, h, d in ((980, 118, .3), (1120, 104, .35)): s.put(cell('thyr/longuedorse-adult.png', 4, 2, 2), x, h, 584, depth=d, flip=True)
    s.put(cell('thyr/column.png', 3, 2, 0), 1190, 430, 606).put(cell('thyr/longuedorse-adult.png', 4, 2, 1), 850, 150, flip=True).put(cell('thyr/longuedorse-young.png', 4, 2, 2), 690, 88, flip=True)
    s.put(cell('voice/instruments.png', 4, 2, 2), 560, 92).put(cell('voice/instruments.png', 4, 2, 3), 460, 84).put(walker('WK09'), 210, 270).put(cell('thyr/leth.png', 4, 2, 4), 385, 78)
    s.put(cell('thyr/rootwatcher.png', 4, 3, 0), 1010, 76, 612, dark=.25)
    return s.fx(waves(560, 520, 80, 200, 340, (150, 240, 180))).fog(560, 700, .35).put(cell('thyr-scenery/props.png', 3, 2, 3), 70, 130, 716, dark=.55, shadow=False).put(cell('thyr-scenery/props.png', 3, 2, 3), 1230, 150, 720, dark=.55, shadow=False).finish()


def ct06():
    s = Scene(C + 'are-grove.webp', .4, ambient=(158, 160, 126), haze=(96, 116, 90)); s.ground = 575
    s.put(cell('chemical/homes.png', 3, 1, 1), 690, 220, 572).put(cell('thyr-scenery/props.png', 3, 2, 2), 880, 78, 580)
    s.put(cell('hangar/chest.png', 1, 1, 0), 620, 34, 604).put(civ(10), 588, 56, 600).put(civ(0), 556, 92, 600).put(civ(9), 516, 88, 600, flip=True)
    s.put(walker('WK08'), 1050, 290, 580, flip=True).fx(cone(960, 420, 172, 12, 420, (255, 214, 140), .35)).fx(glow(560, 566, 60, (255, 200, 120), .5))
    return s.fx(puff(850, 540, 130, 'particles/dust.png', 3, .4)).front(C + 'are-grove-front.webp').finish()


def ct07():
    s = Scene(C + 'are-workshop.webp', .5, ambient=(176, 140, 112), haze=(120, 74, 54)); s.ground = 536
    s.put(cell('mi14/cooler.png', 3, 2, 3), 640, 190).put(cell('chemical/valves.png', 2, 2, 0), 860, 110)
    s.put(walker('WK10'), 330, 150, 542).cable((415, 490), (560, 490), 26, 6, (60, 78, 84))
    for i, x in enumerate((760, 800, 930)): s.put(worker((6, 1, 2)[i]), x, 70, 542, flip=i == 2)
    for i, x in enumerate((640, 720, 560)): s.fx(puff(x, 340 - 26 * i, 150 + 30 * i, 'walker-fx/vent.png', i + 1, .45))
    return s.fog(490, 590, .22, (196, 212, 214)).front(C + 'are-workshop-front.webp').finish()


def ct08():
    s = kharon(.3).soil((*KS, 0), 606, (1.7, 1.6, 1.6), seed=6)
    s.put(cell('foundry-sites/cranes.png', 3, 2, 0), 1130, 330, depth=.2).put(walker('WK16'), 850, 260, flip=True).put(walker('WK05'), 270, 220)
    s.cable((370, 500), (730, 540), 20, 4).cable((365, 520), (745, 580), 26, 3).put(worker(6), 560, 78).put(cell('field-props/props.png', 2, 2, 3), 604, 34)
    for i in range(3): s.fx(puff(905 + i * 26, 360 - i * 60, 120 + i * 40, n=i + 1, alpha=.6 - .12 * i))
    return s.fx(glow(735, 505, 60, (255, 120, 60), .8)).fx(flash(735, 508, 200, 40, 1)).finish()


def ct09():
    s = pano(5, .2).soil((*KS, 0), 608, ICE, seed=3)
    s.put(cat('PL05-5'), 980, 170).put(cat('PL05-1'), 1190, 150, 616).put(walker('WK01'), 330, 300, dark=.05).put(cell('nacre/equipment.png', 3, 2, 5), 610, 58)
    s.fx(glow(622, 556, 150, (255, 130, 50), .85)).fx(waves(622, 556, 110, 200, 340, (255, 150, 80)))
    for i, x in enumerate((690, 722, 752)): s.put(civ((10, 9, 10)[i]), x, (44, 62, 42)[i], 614, flip=i == 1)
    return s.fx(cone(425, 410, 26, 12, 420, (200, 226, 255), .4)).fog(610, 700, .3, (190, 212, 226)).snow().finish()


def ct10():
    s = Scene(C + 'are-lock-intact.webp', .7, ambient=(156, 170, 184), haze=(120, 150, 172)); s.soil((*KS, 0), 600, ICE, seed=8)
    s.put(cat('PL05-3'), 640, 190, 720, shadow=False)
    for x in (430, 624, 818): s.put(cell('vesper-scenery/viaduct.png', 3, 2, 2), x, 44, 628, shadow=False)
    s.put(walker('WK11'), 665, 350, 596, depth=.12).put(cell('combat/convoy.png', 3, 2, 0), 600, 92, 588).put(cell('combat/convoy.png', 3, 2, 0), 250, 92, 602).put(cell('nacre/ambulance.png', 2, 2, 0), 90, 80, 604)
    s.cable((560, 440), (420, 610), 6, 3).cable((770, 440), (850, 610), 6, 3).put(civ(0), 930, 60, 604, flip=True).put(cat('PL05-2'), 1130, 110, 612)
    return s.fog(600, 700, .35, (196, 218, 230)).snow(260, 9).finish()


def ct11():
    s = pano(6, .55).soil((*TS, 1), 608, SILICA, seed=5)
    s.put(cat('PL06-2'), 1050, 200, 606).put(cat('PL06-3'), 610, 260, 606, depth=.12).put(cat('PL06-6'), 610, 150)
    for x, n, f in ((400, 2, False), (820, 2, True)): s.put(act('EN14', n), x, 128, flip=f)
    s.cable((250, 470), (392, 520), 24, 4).put(walker('WK17'), 180, 190).put(cell('thyr/leth.png', 4, 2, 2), 520, 78).put(cat('FL16'), 940, 70, 612)
    return s.fx(waves(610, 500, 150, 180, 360, (206, 170, 255))).fx(glow(610, 510, 110, (206, 170, 255), .6)).fx(flash(398, 512, 210, 40, 1)).finish()


def ct12():
    s = Scene(C + 'are-canyon.webp', .5, ambient=(148, 144, 152), haze=(84, 96, 128)); s.ground = 590
    for i, x in enumerate((560, 604, 650, 694)): s.put(act('EN01', 1), x, 70, 588 + i % 2 * 4, flip=i % 2 == 1, dark=.08)
    s.put(act('EN25', 2), 810, 92, 592, flip=True).put(act('EN25', 1), 870, 90, 594, flip=True).put(act('EN28', 2), 950, 100, 598, flip=True)
    s.put(walker('WK09'), 300, 300, 604).fx(cone(415, 430, 26, 13, 360, (255, 214, 150), .42))
    return s.fog(560, 640, .25, (110, 126, 160)).front(C + 'are-canyon-front.webp').finish()


def ct13():
    s = pano(7, .75, dim=1.).soil((*TS, 0), 604, FIELD, seed=7)
    s.put(cat('PL07-2'), 640, 130, 660, shadow=False).put(cat('PL07-4'), 640, 170, 604).put(cell('nacre-sites/hydraulics.png', 4, 2, 0), 790, 96, 606)
    for i, x in enumerate((330, 366, 404, 440)): s.put(civ((0, 9, 1, 0)[i]), x, 64, 610)
    for i, x in enumerate((900, 938, 974)): s.put(civ((9, 0, 0)[i]), x, 64, 610, flip=True)
    s.put(act('EN29', 1), 1020, 70, 612, flip=True).put(walker('WK12'), 1105, 230, flip=True).put(cat('PL07-5'), 120, 270, 606, depth=.1).put(act('EN12', 2), 728, 64, 608)
    return s.finish()


def ct14():
    s = pano(7, .15, dim=.95).soil((*TS, 0), 608, FIELD, seed=9)
    s.put(cat('VE13'), 760, 160, rot=3, dark=.22).put(cat('VE13'), 1080, 128, 602, depth=.18, flip=True, dark=.2).put(walker('WK04'), 260, 220)
    s.cable((330, 500), (680, 540), 26, 4).put(cat('PL07-3'), 1230, 190, 606, depth=.1).put(worker(6), 610, 60).put(cell('transport/cargo.png', 2, 2, 0), 540, 44)
    for x, y, n in ((640, 210, 2), (860, 150, 1), (1060, 230, 4)): s.put(act('EN10', n), x, 70, y, depth=.12, shadow=False, flip=True)
    return s.fx(cone(620, 190, 118, 12, 360, (255, 110, 80), .4)).fx(puff(790, 440, 130, n=2, alpha=.5)).fx(puff(820, 380, 160, n=4, alpha=.35)).finish()


def ct15():
    s = pano(8, .45, dim=.95).soil((*KS, 2), 606, STONE, seed=2, wave=2)
    s.put(cell('vesper/outposts.png', 3, 2, 0), 800, 200, 606).put(cat('PL08-3'), 250, 330, 606, depth=.16).fx(glow(720, 560, 110, (255, 180, 90), .55))
    for i in range(7): s.put(civ((1, 3, 5, 9, 2, 6, 8)[i]), 420 + i * 44, 62 if i % 3 else 46, 612, flip=True)
    s.put(walker('WK05'), 1060, 190).put(act('EN12', 1), 760, 64, 610, flip=True)
    s.fx(flash(1178, 494, -4, 96)).fx(puff(1010, 420, 120, 'particles/dust.png', 3, .4))
    return s.fx(puff(120, 330, 220, n=3, alpha=.4)).finish()


def ct16():
    s = pano(8, .1, dim=.88).soil((*KS, 2), 606, STONE, seed=4, wave=1)
    s.put(cat('PL08-5'), 620, 380, 608).put(cell('foundry-sites/consoles.png', 3, 2, 3), 850, 84).fx(glow(620, 520, 130, (255, 190, 100), .6))
    for i, x in enumerate((500, 556, 706)): s.put(cell('transport/cargo.png', 2, 2, i % 2), x, 42, 612)
    s.put(act('EN31', 3), 940, 78, 610, flip=True).put(act('EN31', 1), 1000, 76, 612, flip=True).put(walker('WK02'), 250, 170)
    for i, x in enumerate((420, 456, 640)): s.put(civ((9, 0, 1)[i]), x, 62, 612, flip=i == 2)
    return s.fx(puff(900, 470, 170, n=2, alpha=.5)).fx(cone(330, 505, -4, 13, 330, (255, 214, 150), .4)).finish()


def ct17():
    s = vesper(.8, dim=.62); s.ambient = np.array((138, 148, 176)) / 168; s.haze = (52, 58, 78); s.soil((*VS, 1), 612, seed=6)
    for i, x in enumerate((150, 430, 910, 1190)): s.put(cell('vesper/housing.png', 3, 2, (0, 1, 3, 0)[i]), x, 190, 608, depth=.12)
    s.put(cell('route/barrier.png', 2, 2, 0), 1040, 150, 616).put(walker('WK13', 8), 570, 230).put(act('EN01', 1), 960, 66, 616, flip=True).put(act('EN39', 2), 890, 46, 618, flip=True)
    s.fx(cone(960, 470, 164, 13, 420, (255, 224, 150), .5)).fx(puff(420, 606, 130, 'particles/dust.png', 1, .4)).fx(puff(350, 612, 100, 'particles/dust.png', 4, .3))
    return s.finish((.9, .98, 1.14), .3)


def ct18():
    s = vesper(.15, dim=.8).soil((*VS, 1), 610, seed=8)
    s.put(cell('vesper/military.png', 3, 2, 0), 1120, 210, 608, depth=.08).put(act('EN38', 2), 860, 190, 616).put(walker('WK14'), 330, 280)
    for i in range(6): s.put(civ((0, 9, 1, 0, 9, 0)[i]), 520 + i * 32, 62 if i != 3 else 42, 616)
    s.fx(cone(420, 455, 24, 13, 320, (255, 214, 140), .4))
    for i in range(3): s.put(cell('vesper/civilworks.png', 3, 4, 9), 130 + i * 190, 26, 660, shadow=False)
    return s.finish()


def ct19():
    s = thyr(.75).soil((*TS, 3), 668, (1.5, 1.4, 1.3), seed=3)
    for x in (170, 520, 870, 1220): s.put(pillar(), x, 300, 680, shadow=False, dark=.1)
    for x in range(60, 1400, 184): s.put(cell('vesper-scenery/viaduct.png', 3, 2, 2), x, 46, 396, shadow=False)
    s.put(walker('WK15'), 350, 260, 356)
    for i in range(3): s.put(cell('combat/convoy.png', 3, 2, 0), 700 + i * 150, 58, 664, depth=.22, flip=True)
    for i in range(6): s.put(civ(i), 1110 + i * 22, 32, 664, depth=.25, flip=True)
    s.fx(line([(445, 158), (850, 640)], (255, 80, 60), 2, 4)).fx(glow(850, 640, 60, (255, 70, 50), .8)).fx(waves(850, 640, 60, 180, 360, (255, 90, 70)))
    return s.fog(560, 680, .35).put(cell('thyr-scenery/props.png', 3, 2, 3), 60, 150, 720, dark=.6, shadow=False).finish()


def ct20():
    s = kharon(.75).soil((*KS, 1), 608, (1.7, 1.55, 1.5), seed=2)
    s.put(cell('foundry-sites/valves.png', 3, 2, 2), 1110, 200, depth=.12).put(cell('foundry-sites/thermal.png', 3, 2, 5), 930, 60).put(walker('WK16', 6), 480, 330)
    for i in range(4): s.put(cell('transport/cargo.png', 2, 2, i % 2), 760 + (i % 2) * 58, 42, 612 - (i // 2) * 40, shadow=i < 2)
    s.put(lit(cell('mi14/worker.png', 4, 2, 1), 1.3), 700, 62).fx(glow(930, 590, 150, (255, 110, 40), .6))
    for i in range(4): s.fx(puff(280 - i * 34, 440 - i * 40, 120 + i * 34, 'walker-fx/vent.png', i + 1, .5 - .09 * i))
    return s.fog(580, 690, .3, (170, 104, 74)).finish((1.05, .98, .94))


def ct21():
    s = pano(6, .05, zoom=1.12, y=.2, blur=2.4)
    tex = cell(*TS, 1).convert('RGB'); tex = tex.crop((8, 8, tex.width - 8, tex.height - 8)).rotate(90, expand=True).resize((520, H + 40), Image.LANCZOS)
    q = np.array(tex)[:H].astype(float) * np.array(SILICA); xs = np.arange(520)[None]; ys = np.arange(H)[:, None]
    edge = 34 + 15 * np.sin(ys / 83) + 9 * np.sin(ys / 31 + 1); d = xs - edge; q *= np.clip(1.1 - d / 620, .4, 1.1)[..., None] * np.where((d > 0) & (d < 6), 1.35, 1)[..., None]
    wall = Image.fromarray(np.clip(q, 0, 255).astype('uint8')).convert('RGBA'); wall.putalpha(Image.fromarray((np.clip(d + .5, 0, 1) * 255).astype('uint8'))); s.paste(wall, W - 520, 0)
    s.put(cat('PL06-6'), 1010, 130, 150, shadow=False).put(cat('PL06-1'), 1160, 170, 500, shadow=False, dark=.1)
    s.put(walker('WK17'), 712, 340, 520, rot=90, shadow=False, light=1.2).cable((640, 300), (985, 140), 44, 3)
    for y in (232, 330, 430, 500): s.fx(puff(796 + (y % 3) * 6, y, 44, 'particles/dust.png', y % 6, .5))
    s.put(cat('PL06-3'), 250, 120, 700, depth=.4, shadow=False)
    return s.fx(glow(1010, 90, 110, (206, 170, 255), .6)).fog(620, 760, .75).finish()


def ct22():
    s = pano(5, .8).soil((*KS, 0), 606, ICE, seed=6)
    s.put(cat('PL05-6'), 1140, 300, 604, depth=.2)
    for x in (700, 830): s.put(cell('nacre-sites/houses.png', 3, 2, 0), x, 120, 606, depth=.08)
    s.put(cell('nacre-sites/barriers.png', 3, 2, 3), 960, 150, 620).put(cell('nacre-sites/barriers.png', 3, 2, 3), 1010, 150, 622).put(walker('WK18'), 290, 260)
    s.fx(flash(490, 427, -14, 120)).fx(line([(600 + 17 * i, 392 - 15 * i + .42 * i * i) for i in range(28)], (255, 206, 140), 2, 4)).fx(puff(170, 560, 200, 'walker-fx/vent.png', 2, .55)).fx(puff(250, 596, 160, 'walker-fx/vent.png', 4, .5))
    return s.fx(glow(1100, 330, 90, (255, 150, 70), .8)).snow(420, 11).finish()


def ct23():
    s = Scene(C + 'are-court.webp', .5, ambient=(160, 140, 126), haze=(90, 80, 78), dim=.62, blur=3); s.soil((*KS, 3), 606, STONE, seed=1, wave=0)
    s.put(cat('PL08-2'), 860, 400, 608).put(act('EN40', 3), 1130, 190, 610).put(walker('WK19'), 430, 260)
    for i, x in enumerate((760, 800, 842, 884, 926)): s.put(civ((1, 4, 6, 2, 8)[i]), x, 64, 614, flip=True)
    s.fx(puff(668, 590, 130, 'particles/dust.png', 1, .5)).fx(puff(640, 540, 110, 'particles/dust.png', 3, .35)).fx(glow(860, 440, 200, (255, 176, 96), .4))
    return s.finish()


def ct24():
    s = nacre(.15, dim=.85); s.ambient = np.array((150, 168, 176)) / 168; s.soil((*NS, 2), 560, (1.6, 1.6, 1.6), seed=3, wave=1)
    s.put(cell('nacre-sites/shelters.png', 2, 2, 3), 1130, 190, 562).put(walker('WK20'), 560, 270, 566)
    for i in range(9): s.put(civ((3, 9, 1, 5, 9, 2, 0, 6, 8)[i]), 730 + i * 34, 42 if i in (3, 6) else 62, 568, flip=True)
    for i in range(3): s.put(civ((9, 0, 10)[i]), 500 + i * 62, 48, 318 + i * 2, shadow=False)
    s.cable((660, 420), (980, 540), 26, 3).fx(cone(690, 400, 24, 12, 420, (255, 220, 160), .4))
    s.fog(600, 760, .96, (62, 92, 104)).fog(590, 640, .5, (150, 176, 184))
    return s.rain(620, .22, 30, 80).finish(vignette=.5)


def main():
    q = argparse.ArgumentParser(description=__doc__); q.add_argument('--only', nargs='*'); q.add_argument('--out', type=Path, default=OUT); q.add_argument('--index', action='store_true', help='write manifest only'); o = q.parse_args()
    rows = {r['id']: r for s in json.loads((ROOT / 'data/bible.json').read_text())['sheets'] if s['name'] == 'Contrats' for r in s['rows']}
    (o.out / 'parts').mkdir(parents=True, exist_ok=True)
    for uid in o.only or ([] if o.index else rows):
        used.clear(); im = globals()[uid.lower()](); f = o.out / f'{uid.lower()}.webp'; im.save(f, quality=88, method=6)
        (o.out / 'parts' / f'{uid}.json').write_text(json.dumps(sorted(used)))
    if not o.index and o.only: return
    items = [{'id': uid, 'title': r['title'], 'planet': r['planet'], 'file': f'{uid.lower()}.webp', 'size': [W, H], 'sha256': hashlib.sha256((o.out / f'{uid.lower()}.webp').read_bytes()).hexdigest(),
              'sources': json.loads((o.out / 'parts' / f'{uid}.json').read_text())} for uid, r in rows.items()]
    (o.out / 'manifest.json').write_text(json.dumps({'schema': 1, 'title': 'Scènes clés des contrats CT01–CT24', 'tool': 'tools/build-contract-scenes.py',
        'note': 'Compositions réalisées avec les images peintes du projet. Ce sont des visuels de conception, pas des captures : aucun contrat n’est jouable.', 'items': items}, ensure_ascii=False, indent=1) + '\n')
    for f in (o.out / 'parts').iterdir(): f.unlink()
    (o.out / 'parts').rmdir()


if __name__ == '__main__': main()
