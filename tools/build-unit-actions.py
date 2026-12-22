"""Complete the four-pose action series of the bible units (EN01-EN40) from their own painted cutouts.

Only missing PNG are written; the existing series and every source stay byte-identical.
Coordinates are pixels of the catalogue cutout. Requires Pillow and NumPy.
"""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CAT = ROOT / 'assets/production/catalogue-peint'
OUT = ROOT / 'assets/production/actions-unites'
FRAME, BASE = (640, 448), 427
PAD = 150
BODY = [0, 0, .55, 1]  # lean, squash, hip, height of the pose being drawn: effects follow the same deformation


def at_body(x, y):
    lean, squash, hip, h = BODY; hy, drop = h * hip, h * squash
    out = y + drop if y < hy else (y if y > h else hy + drop + (y - hy) * (h - hy - drop) / (h - hy))
    return x + lean * max(0, h - y), out


def cell(path, cols, rows, n):
    """Trimmed cell of a painted atlas."""
    im = Image.open(ROOT / 'assets/painted' / path).convert('RGBA')
    w, h = im.width / cols, im.height / rows
    im = im.crop((round(n % cols * w), round(n // cols * h), round((n % cols + 1) * w), round((n // cols + 1) * h)))
    return im.crop(im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())


def flash(x, y, angle=0, size=90, phase=2):
    pos = (x, y)
    def draw(im, x=x, y=y):
        x, y = at_body(x, y)
        s = cell('walker-fx/muzzle.png', 2, 2, phase)
        s = s.resize((size, max(1, round(s.height * size / s.width))), Image.LANCZOS)
        box = Image.new('RGBA', (size * 2 + 4,) * 2)
        box.alpha_composite(s, (size + 2, size + 2 - s.height // 2))
        box = box.rotate(-angle, Image.BICUBIC)
        glow(*pos, size * .55, (255, 170, 70), .5)(im)
        im.alpha_composite(box, (round(x + PAD - size), round(y + PAD - size)))
    return draw


def puff(x, y, size, kind='particles/smoke.png', n=2, alpha=1.):
    def draw(im, x=x, y=y):
        x, y = at_body(x, y)
        s = cell(kind, 3, 2, n)
        s = s.resize((size, round(s.height * size / s.width)), Image.LANCZOS)
        s.putalpha(s.getchannel('A').point(lambda a: round(a * alpha)))
        im.alpha_composite(s, (round(x + PAD - size / 2), round(y + PAD - s.height / 2)))
    return draw


def glow(x, y, r, color=(255, 170, 60), alpha=.8):
    def draw(im, x=x, y=y):
        x, y = at_body(x, y)
        n = max(3, round(r * 2))
        g = np.hypot(*np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)))
        a = (np.clip(1 - g, 0, 1) ** 2 * 255 * alpha).astype('uint8')
        s = Image.new('RGBA', (n, n), color + (0,)); s.putalpha(Image.fromarray(a))
        im.alpha_composite(s, (round(x + PAD - n / 2), round(y + PAD - n / 2)))
    return draw


def line(points, color, width=2, soft=3):
    def draw(im):
        s = Image.new('RGBA', im.size, color + (0,)); d = ImageDraw.Draw(s)
        d.line([(u + PAD, v + PAD) for u, v in (at_body(*q) for q in points)], fill=color + (255,), width=width, joint='curve')
        im.alpha_composite(s.filter(ImageFilter.GaussianBlur(soft))); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(.5)))
    return draw


def waves(x, y, r, a0=-35, a1=35, color=(255, 176, 74), count=3):
    def draw(im, x=x, y=y):
        x, y = at_body(x, y)
        s = Image.new('RGBA', im.size, color + (0,)); d = ImageDraw.Draw(s)
        for i in range(count):
            q = r * (.5 + .5 * i / max(1, count - 1))
            d.arc((x + PAD - q, y + PAD - q, x + PAD + q, y + PAD + q), a0, a1, fill=color + (230 - 55 * i,), width=3)
        im.alpha_composite(s.filter(ImageFilter.GaussianBlur(.7)))
    return draw


def cone(x, y, angle, spread, length, color=(255, 190, 90), alpha=.35):
    def draw(im, x=x, y=y):
        x, y = at_body(x, y)
        k = np.indices((im.height, im.width)); dx, dy = k[1] - x - PAD, k[0] - y - PAD
        r = np.hypot(dx, dy); da = np.abs((np.degrees(np.arctan2(dy, dx)) - angle + 180) % 360 - 180)
        a = np.clip(1 - da / spread, 0, 1) ** .6 * np.clip(1 - r / length, 0, 1) * 255 * alpha
        s = Image.new('RGBA', im.size, color + (0,)); s.putalpha(Image.fromarray(a.astype('uint8')))
        im.alpha_composite(s)
    return draw


def tablet(x, y, w=30):
    """Small painted-looking amber readout over an existing screen."""
    return glow(x, y, w, (255, 176, 74), .75)


# Laser, beam and arc colours painted over the source, removed for the poses that do not emit them.
def strip(im, box):
    a = np.array(im); x0, y0, x1, y1 = box
    a[max(0, y0 + PAD):y1 + PAD, max(0, x0 + PAD):x1 + PAD, 3] = 0
    return Image.fromarray(a)


def poly_mask(size, pts):
    m = Image.new('L', size); ImageDraw.Draw(m).polygon([(x + PAD, y + PAD) for x, y in pts], fill=255)
    return m.filter(ImageFilter.GaussianBlur(.8))


def warp(im, h, lean=0, squash=0, hip=.55, joints=(), twist=None):
    """Feet stay on the ground: lean shears the body, squash bends only the part under the hip."""
    a = np.array(im).astype('float32'); a[..., :3] *= a[..., 3:] / 255
    yy, xx = np.indices(a.shape[:2]).astype('float32')
    y = yy - PAD; hy = h * hip; drop = h * squash
    src = np.where(y < hy + drop, y - drop, hy + (y - hy - drop) * (h - hy) / max(1, h - hy - drop))
    src = np.where(y > h, y, src)
    sx = xx - lean * np.clip(h - src, 0, None); sy = src + PAD
    for jx, jy, rx, ry, dx, dy in joints:
        g = np.exp(-(((xx - PAD - jx - dx) / rx) ** 2 + ((yy - PAD - jy - dy) / ry) ** 2))
        sx -= dx * g; sy -= dy * g
    if twist:  # flat-topped smooth rotation of a held object with the arms that hold it
        cx, cy, rx, ry, deg = twist; u, v = sx - PAD - cx, sy - PAD - cy
        w = np.radians(-deg) * np.exp(-((u / rx) ** 2 + (v / ry) ** 2) ** 2)
        sx, sy = cx + PAD + u * np.cos(w) - v * np.sin(w), cy + PAD + u * np.sin(w) + v * np.cos(w)
    x0, y0 = np.floor(sx).astype(int), np.floor(sy).astype(int); fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]
    H, W = a.shape[:2]
    at = lambda yy, xx: a[np.clip(yy, 0, H - 1), np.clip(xx, 0, W - 1)]
    o = (at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy
    o[..., :3] /= np.maximum(o[..., 3:], 1e-3) / 255
    return Image.fromarray(np.clip(o, 0, 255).astype('uint8'))


def P(label, move=(), clear=(), rot=0, flip=False, fx=(), under=(), **body):
    return dict(label=label, move=move, clear=clear, rot=rot, flip=flip, fx=fx, under=under, body=body)


# move = (polygon, pivot, degrees clockwise, dx, dy)
EN04_ARM = [(185, 60), (303, 60), (303, 105), (215, 132), (175, 128), (168, 92)]
EN05_ARM = [(20, 30), (95, 30), (95, 100), (84, 138), (40, 146), (20, 120)]
EN11_ARM = [(246, 0), (479, 0), (479, 215), (425, 215), (330, 70), (322, 145), (252, 165), (240, 115), (278, 60)]
EN13_HEAD = [(50, 0), (445, 0), (445, 170), (300, 180), (268, 238), (165, 238), (125, 200), (50, 205)]

KEEP22 = [(0, 0), (306, 0), (306, 150), (322, 158), (337, 172), (331, 191), (318, 201), (306, 205), (306, 372), (0, 372)]
ERASE05 = [(95, 0, 450, 52), (225, 0, 450, 88), (92, 50, 128, 68), (424, 80, 450, 106), (268, 180, 312, 245)]
DUST = 'particles/dust.png'
POSES = {
 'EN02': [P('Tube replié, observateur en veille', erase=[(378, 220, 481, 423)], twist=(225, 190, 290, 95, 9)),
          P('Laser au sol, patte repérée'),
          P('Départ de la roquette', erase=[(378, 220, 481, 423)], twist=(225, 190, 290, 95, -6), lean=-.03,
            under=[puff(20, 190, 150, DUST, 1, .8), puff(-40, 200, 130, n=3, alpha=.7)], fx=[flash(430, 155, -6, 120)]),
          P('Repli sous la ligne de vue', erase=[(378, 220, 481, 423)], twist=(225, 190, 290, 95, 11), squash=.09, lean=.05, flip=True)],
 'EN03': [P('Approche accroupie, charge en veille', erase=[(325, 180, 388, 257)], lean=-.05, joints=[(220, 60, 70, 60, -14, -8)]),
          P('Pose de la charge'),
          P('Armement, clignotement rapide', lean=.07, squash=.05, fx=[glow(355, 262, 90, (255, 90, 40), .9), waves(355, 262, 78, 200, 340, (255, 110, 60))]),
          P('Dernière vérification, corps en retrait', erase=[(325, 180, 388, 257)], lean=-.22, fx=[glow(355, 266, 34, (255, 60, 40), .9)])],
 'EN04': [P('Observation, bras baissé', erase=[(228, 0, 446, 446), (222, 230, 446, 402)], move=[(EN04_ARM, (180, 95), 48, -4, 6)]),
          P('Désignation, faisceau vertical'),
          P('Tir demandé, posture basse', erase=[(228, 0, 446, 446), (222, 230, 446, 402)], move=[(EN04_ARM, (180, 95), 40, -4, 6)], squash=.11, lean=-.04, fx=[tablet(205, 160, 34), waves(55, 20, 46, 200, 340)]),
          P('Changement de poste', erase=[(228, 0, 446, 446), (222, 230, 446, 402)], move=[(EN04_ARM, (180, 95), 52, -6, 8)], lean=.17, flip=True, joints=[(65, 440, 45, 60, -34, -8), (185, 435, 40, 60, 34, 0)])],
 'EN05': [P('Attente en tranchée', erase=ERASE05, move=[(EN05_ARM, (66, 138), -152, 6, 0)], squash=.12),
          P('Minuterie lancée, arc annoncé'),
          P('Lancer', erase=ERASE05, twist=(110, 130, 130, 130, 26), lean=.13, fx=[line([(205 + 9 * i, 6 - 2.9 * i + .075 * i * i) for i in range(22)], (255, 176, 74), 2)]),
          P('Recul bas après le lancer', erase=ERASE05, move=[(EN05_ARM, (66, 138), -160, 6, 0)], squash=.14, lean=.10, flip=True)],
 'EN07': [P('Affût, canon abaissé', squash=.09, joints=[(370, 125, 120, 60, -8, 34)]),
          P('Reflet de lunette, corps immobile', fx=[glow(322, 80, 60, (255, 210, 130), 1), line([(286, 80), (358, 80)], (255, 236, 190), 2), line([(322, 48), (322, 112)], (255, 236, 190), 2)]),
          P('Tir sur le radiateur ouvert', lean=-.035, fx=[flash(426, 131, 7, 130)]),
          P('Changement de position', lean=.15, flip=True, twist=(200, 125, 260, 95, 17), joints=[(80, 440, 45, 70, -30, -12), (258, 440, 40, 60, 26, 0)])],
 'EN08': [P('Écoute de la cadence'),
          P('Premier appui marqué', twist=(215, 190, 140, 90, -13), fx=[tablet(284, 164, 42)]),
          P('Ordre de salve', lean=.07, twist=(215, 190, 140, 90, 13), fx=[tablet(281, 200, 46), waves(96, 30, 48, 200, 340)]),
          P('Rupture du contact', lean=.18, squash=.05, flip=True, joints=[(60, 475, 45, 70, -32, -12), (250, 475, 40, 60, 28, 0)])],
 'EN09': [P('Marche en tandem', lean=.05, joints=[(50, 450, 50, 70, 26, -12)]),
          P('Pavois planté', squash=.11, lean=.06),
          P('Choc encaissé', squash=.05, lean=-.10, fx=[glow(368, 150, 80, (255, 200, 120), .95), flash(366, 150, -28, 62, 1), flash(366, 150, 24, 52, 3), puff(392, 158, 84, DUST, 1, .55)]),
          P('Rotation vers le flanc', lean=-.04, flip=True, joints=[(50, 450, 50, 70, 22, -8)])],
 'EN11': [P('Approche, bras replié', move=[(EN11_ARM, (280, 130), -34, -6, 0)], joints=[(70, 310, 45, 50, 16, -14), (385, 310, 45, 50, -14, 0)]),
          P('Bras rouge annoncé', move=[(EN11_ARM, (280, 130), -14, 0, 0)], fx=[glow(480, 154, 60, (255, 70, 40), .9)]),
          P('Soudure au contact', erase=[(262, 36, 290, 84)], move=[(EN11_ARM, (280, 130), 16, 0, 0)], lean=.05, fx=[glow(440, 252, 95, (255, 220, 170), 1), flash(440, 252, 40, 44, 1), flash(440, 252, 118, 38, 1), flash(440, 252, 196, 34, 3)]),
          P('Décrochage après secousse', move=[(EN11_ARM, (280, 130), -46, -10, -6)], rot=-6, fx=[puff(120, 318, 90, DUST, 2, .65)])],
 'EN12': [P('Approche du relais', lean=.05, joints=[(55, 465, 40, 60, -20, -8), (220, 465, 40, 60, 20, 0)]),
          P('Diagnostic du circuit', twist=(150, 140, 180, 85, -8), fx=[tablet(266, 118, 46)]),
          P('Raccordement sous tension', squash=.13, lean=.08, twist=(150, 140, 180, 85, 17), fx=[glow(262, 168, 64, (150, 220, 255), .9), flash(262, 168, 20, 30, 1)]),
          P('Terminal levé, travail suspendu', twist=(150, 140, 190, 90, -30), lean=-.04)],
 'EN13': [P('Balayage bas', move=[(EN13_HEAD, (215, 215), 5, 0, 0)], fx=[cone(448, 162, 9, 12, 130, (255, 80, 60), .6)]),
          P('Acquisition, ligne verrouillée', fx=[line([(446, 140), (585, 140)], (255, 60, 50), 2, 4), glow(290, 141, 50, (255, 60, 50), .8)]),
          P('Rafale', move=[(EN13_HEAD, (215, 215), 0, -14, 0)], fx=[flash(428, 141, 0, 140)]),
          P('Bloc électrique coupé', move=[(EN13_HEAD, (215, 215), 12, -2, 6)], dim=True, fx=[puff(200, 70, 100, n=2, alpha=.8), puff(225, 5, 120, n=4, alpha=.55), glow(180, 215, 26, (255, 180, 90), .8)])],
 'EN15': [None, None,
          P('Course sous le canon', rot=3, joints=[(25, 310, 40, 60, -30, -22), (150, 315, 34, 60, 34, -8), (240, 315, 34, 60, -26, -18), (355, 315, 40, 60, 24, 0)], fx=[puff(-20, 290, 80, DUST, 1, .7)]),
          P('Marquage transmis', squash=.07, fx=[glow(160, 30, 90, (255, 180, 70), 1), waves(160, 30, 100, 200, 340)])],
 'EN22': [P('Approche de la réserve', lean=.07, keep=KEEP22),
          P('Charge marquée à la craie'),
          P('Mèche raccordée, compte engagé', lean=.03, fx=[glow(350, 215, 64, (255, 80, 50), .9), waves(350, 215, 76, -60, 60, (255, 110, 70))]),
          P('Retrait le long du câble', keep=KEEP22, lean=.16, flip=True, fx=[line([(232, 358), (300, 364), (430, 369)], (52, 44, 36), 3, 1)])],
 'EN24': [P('Refus de l’accord'),
          P('Avertissement, torche levée', twist=(270, 215, 230, 150, -20), fx=[glow(362, 98, 70, (255, 180, 70), .95)]),
          P('Attaque', twist=(270, 215, 230, 150, 26), lean=.16, joints=[(60, 475, 50, 70, -26, -10)], fx=[glow(416, 192, 90, (255, 150, 60), 1), flash(418, 190, 12, 84)]),
          P('Fuite après l’attaque', lean=.20, squash=.05, flip=True, joints=[(95, 475, 50, 70, -30, -14), (300, 475, 50, 60, 24, 0)])],
 'EN29': [P('Garde devant la pompe'),
          P('Sommation', twist=(130, 170, 210, 95, 13), lean=-.03, fx=[glow(30, 80, 60, (255, 190, 90), .9), waves(30, 80, 62, 160, 330)]),
          P('Tir de défense', twist=(130, 170, 240, 120, -13), lean=-.03, squash=.04, fx=[flash(296, 171, 9, 96)]),
          P('Retour au quartier', twist=(130, 170, 210, 95, 18), lean=.10, flip=True, joints=[(75, 440, 40, 70, -22, -10), (165, 440, 40, 60, 22, 0)])],
 'EN30': [P('Barrage de la route', fx=[puff(70, -14, 80, n=2, alpha=.6)]),
          P('Lames en rotation lente', saws=14, fx=[puff(75, -20, 100, n=3, alpha=.7), puff(430, 425, 90, DUST, 0, .5)]),
          P('Fauchage', saws=31, rot=2, fx=[puff(75, -26, 120, n=4, alpha=.8), puff(420, 412, 150, DUST, 1, .75), puff(530, 405, 120, DUST, 3, .75)]),
          P('Engin immobilisé, moteur préservé', rot=4, dim=True, fx=[puff(130, 90, 120, 'walker-fx/vent.png', 2, .55), puff(160, 30, 140, 'walker-fx/vent.png', 4, .4)])],
 'EN38': [P('Cordon posé'),
          P('Appel des numéros', fx=[waves(395, 28, 95, -60, 40), waves(300, 150, 52, -35, 35)]),
          P('Tri de la file, phares allumés', fx=[cone(490, 226, 8, 24, 190, (255, 214, 140), .75), glow(485, 226, 50, (255, 214, 140), .9)], joints=[(120, 200, 40, 60, 10, 0)]),
          P('Moteur lancé, cordon maintenu', fx=[puff(-5, 330, 120, DUST, 1, .8), puff(-60, 335, 110, DUST, 4, .6), cone(490, 226, 4, 18, 170, (255, 214, 140), .6)])],
}


def defringe(im):
    """The two isolated cutouts keep a white rim: drop bright neutral pixels connected to the outside."""
    a = np.array(im); rgb = a[..., :3].astype(int); lum = rgb.min(2); neutral = (rgb.max(2) - rgb.min(2) < 28) & (lum > 172)
    out = (a[..., 3] < 20) | ((rgb.min(2) > 243) & neutral)
    if a.shape[1] > 435: out[90:260, 312:] &= a[90:260, 312:, 3] < 20; out[180:222, 118:168] &= a[180:222, 118:168, 3] < 20  # chalk and sticks of EN22
    for _ in range(14):
        g = np.array(Image.fromarray(out.astype('uint8') * 255).filter(ImageFilter.MaxFilter(3))) > 0
        n = out | (g & neutral)
        if (n == out).all(): break
        out = n
    a[..., 3] = np.where(out, 0, a[..., 3])
    al = Image.fromarray(a[..., 3]).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
    a[..., 3] = np.minimum(a[..., 3], np.array(al))
    return Image.fromarray(a)


def cutouts():
    m = json.loads((CAT / 'manifest.json').read_text())
    return {f['id']: (s, f) for s in m['sheets'] for f in s['frames'] if f['id'].startswith('EN')}


def source(rec):
    s, f = rec
    if f.get('isolatedFile'):
        return defringe(Image.open(CAT / f['isolatedFile']).convert('RGBA'))
    x, y, w, h = f['source']
    return Image.open(CAT / s['file']).convert('RGBA').crop((x, y, x + w, y + h))


def render(base, p, scale):
    body = dict(p['body']); w, h = base.size
    im = Image.new('RGBA', (w + 2 * PAD, h + 2 * PAD)); src = base.copy()
    if body.pop('dim', False):  # lights out: red and amber glows lose their light, paint stays
        a = np.array(src).astype(int); hot = (a[..., 0] > 190) & (a[..., 0] - a[..., 2] > 90)
        a[hot, :3] = a[hot, :3] * 2 // 7; src = Image.fromarray(a.astype('uint8'))
    keep = body.pop('keep', None)
    if keep:
        m = Image.new('L', src.size); ImageDraw.Draw(m).polygon(keep, fill=255)
        src.putalpha(ImageChops.multiply(src.getchannel('A'), m.filter(ImageFilter.GaussianBlur(.8))))
    im.alpha_composite(src, (PAD, PAD))
    erase = body.pop('erase', [])
    saws = body.pop('saws', 0)
    if saws:
        for cx, cy, r in ((397, 335, 84), (528, 325, 58)):
            box = (cx + PAD - r, cy + PAD - r, cx + PAD + r, cy + PAD + r); disc = im.crop(box).rotate(-saws, Image.BICUBIC)
            m = Image.new('L', disc.size); ImageDraw.Draw(m).ellipse((1, 1, 2 * r - 2, 2 * r - 2), fill=255)
            low = Image.new('L', disc.size); ImageDraw.Draw(low).rectangle((0, r + 8, 2 * r, 2 * r), fill=255)
            m = ImageChops.multiply(m, low.filter(ImageFilter.GaussianBlur(5)))
            im.paste(disc, box[:2], m)
    parts = []
    for pts, pivot, deg, dx, dy in p['move']:
        layer = im.copy(); layer.putalpha(ImageChops.multiply(im.getchannel('A'), poly_mask(im.size, pts)))
        parts.append(layer.rotate(-deg, Image.BICUBIC, center=(pivot[0] + PAD, pivot[1] + PAD), translate=(dx, dy)))
    for box in erase: im = strip(im, box)
    # A moved limb leaves its original only when the pose says what hides behind it stays drawn.
    for pts in (p['clear'] or [m[0] for m in p['move']]):
        a = im.getchannel('A'); im.putalpha(ImageChops.subtract(a, poly_mask(im.size, pts)))
    for part in parts: im.alpha_composite(part)
    im = warp(im, h, **body); BODY[:] = [body.get('lean', 0), body.get('squash', 0), body.get('hip', .55), h]
    if p['rot']: im = im.rotate(-p['rot'], Image.BICUBIC, center=(PAD + w / 2, PAD + h))
    feet = im.getchannel('A').point(lambda a: 255 * (a > 60)).getbbox()[3]
    if p['under']:
        u = Image.new('RGBA', im.size)
        for f in p['under']: f(u)
        u.alpha_composite(im); im = u
    for f in p['fx']: f(im)
    if p['flip']: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    out = Image.new('RGBA', FRAME)
    x = FRAME[0] / 2 - (PAD + w / 2) * scale; y = BASE - feet * scale
    x, y = round(x), round(y); out.alpha_composite(im.crop((max(0, -x), max(0, -y), im.width, im.height)), (max(0, x), max(0, y)))
    return out


def main():
    q = argparse.ArgumentParser(description=__doc__); q.add_argument('--only', nargs='*'); q.add_argument('--out', type=Path, default=OUT)
    q.add_argument('--check', action='store_true', help='compare without writing'); o = q.parse_args()
    recs = cutouts(); (o.out / 'sprites').mkdir(parents=True, exist_ok=True); drift = []
    for uid, poses in POSES.items():
        if o.only and uid not in o.only: continue
        base = source(recs[uid]); scale = min(1, 400 / base.height, 520 / base.width)
        if uid == 'EN15': scale *= .92
        for i, p in enumerate(poses, 1):
            if p is None: continue
            im = render(base, p, scale); f = o.out / f'sprites/{uid.lower()}-{i:02}.png'
            if o.check:
                if not f.exists() or ImageChops.difference(Image.open(f).convert('RGBA'), im).getbbox(): drift.append(f.name)
            else: im.save(f, optimize=True)
    if drift: raise SystemExit('différents: ' + ', '.join(drift))
    if o.only or o.check: return
    units = []
    names = {r['id']: r for s in json.loads((ROOT / 'data/bible.json').read_text())['sheets'] if s['name'] == 'Ennemis' for r in s['rows']}
    for uid, r in names.items():
        files = sorted((o.out / 'sprites').glob(uid.lower() + '-*.png'))
        units.append({'id': uid, 'name': r['name'], 'faction': r['faction'], 'states': [
            {'file': 'sprites/' + f.name, 'label': (POSES[uid][i]['label'] if uid in POSES and POSES[uid][i] else f'Pose {i + 1}'),
             'origin': 'derived' if uid in POSES and POSES[uid][i] else 'painted', 'sha256': hashlib.sha256(f.read_bytes()).hexdigest()}
            for i, f in enumerate(files)]})
    (o.out / 'manifest.json').write_text(json.dumps({'schema': 1, 'title': 'Actions des unités EN01–EN40', 'frameSize': FRAME, 'groundY': BASE,
        'tool': 'tools/build-unit-actions.py', 'source': '../catalogue-peint/manifest.json',
        'note': 'derived : pose obtenue par déformation et découpe du sujet peint du catalogue, sans nouvelle peinture. painted : pose peinte historique, inchangée. Aucune pose ne crée un comportement jouable.',
        'units': units}, ensure_ascii=False, indent=1) + '\n')
    print(len(units), sum(len(u['states']) for u in units))


if __name__ == '__main__': main()
