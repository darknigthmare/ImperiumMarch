"""Produce the small bible visuals that had no file: expressions of the fourteen recurring people (AS10),
painted states of VE01, VE02, VE07 and VE17, the AR01 gun, and one emblem per faction (FA01-FA12).

Everything is derived from existing painted art or drawn as vector shapes. Requires Pillow and NumPy.
"""
import hashlib, importlib.util, json, math, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('scenes', ROOT / 'tools/build-contract-scenes.py')
scenes = importlib.util.module_from_spec(spec); spec.loader.exec_module(scenes)
units = scenes.units
OUT = ROOT / 'assets/production'
bible = {s['name']: {r['id']: r for r in s['rows']} for s in json.loads((ROOT / 'data/bible.json').read_text())['sheets']}

def save(im, f):
    """Hidden colour under full transparency makes the alpha encoder crawl: clear it first."""
    clean = Image.new('RGBA', im.size); clean.paste(im, (0, 0), im.getchannel('A').point(lambda a: 255 * (a > 2)))
    clean.save(f, quality=90, method=3, alpha_quality=90)


sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()

# inner brow, outer brow, eye, near mouth corner: fractions of the portrait width
FACES = {
 'PN01': ((.72, .205), (.60, .195), (.62, .25), (.655, .385)), 'PN02': ((.715, .225), (.61, .21), (.635, .255), (.655, .395)),
 'PN03': ((.64, .185), (.53, .18), (.565, .215), (.585, .37)), 'PN04': ((.755, .205), (.63, .205), (.68, .25), (.715, .42)),
 'PN05': ((.72, .21), (.61, .205), (.63, .24), (.625, .365)), 'PN06': ((.64, .215), (.54, .205), (.585, .235), (.62, .35)),
 'PN07': ((.68, .225), (.56, .23), (.60, .26), (.625, .40)), 'PN08': ((.71, .215), (.59, .215), (.615, .255), (.625, .415)),
 'PN09': ((.74, .23), (.585, .225), (.625, .27), (.655, .43)), 'PN10': ((.73, .195), (.59, .195), (.63, .25), (.645, .405)),
 'PN11': ((.72, .22), (.59, .20), (.62, .24), (.635, .37)), 'PN12': ((.70, .19), (.60, .19), (.65, .205), (.70, .345)),
 'PN13': ((.72, .23), (.59, .225), (.62, .265), (.64, .41)), 'PN14': ((.70, .215), (.58, .215), (.61, .25), (.62, .40)),
}
N = 480


def expression(im, face, kind):
    bi, bo, eye, mouth = [(x * N, y * N) for x, y in face]; u = N / 100
    J = lambda p, rx, ry, dx, dy: (p[0], p[1], rx * u, ry * u, dx * u, dy * u)
    lid = (eye[0], eye[1] - 1.4 * u)
    joints, nod = {
        'neutre': ([], 0),
        'tension': ([J(bi, 5, 3, -.7, 1.5), J(bo, 5, 3, .2, .3), J(lid, 4.5, 1.8, 0, .7), J(mouth, 4, 3, .3, 1.3)], 4),
        'apaisement': ([J(bi, 5, 3, 0, -.7), J(bo, 5, 3, 0, -.8), J((eye[0], eye[1] + 1.8 * u), 5, 2, 0, -.8), J(mouth, 5, 3.4, -1.2, -1.6)], -3),
        'peine': ([J(bi, 4.5, 3, 0, -1.5), J(bo, 5, 3, 0, .8), J(lid, 5, 2.2, 0, 1.7), J(mouth, 4.5, 3, -.2, 1.1)], 9),
    }[kind]
    box = Image.new('RGBA', (N + 2 * units.PAD, N + 2 * units.PAD)); box.alpha_composite(im, (units.PAD, units.PAD))
    neck = (eye[0] - 14 * u, mouth[1] + 9 * u)
    out = units.warp(box, N, joints=joints, twist=(*neck, 46 * u, 42 * u, nod) if nod else None)
    return out.crop((units.PAD, units.PAD, units.PAD + N, units.PAD + N))


def portraits():
    d = OUT / 'expressions'; d.mkdir(exist_ok=True); items = []
    for uid, face in FACES.items():
        im = scenes.cat(uid); im = im.resize((N, round(im.height * N / im.width)), Image.LANCZOS).crop((0, 0, N, N)); kinds = ('neutre', 'tension', 'apaisement', 'peine')
        atlas = Image.new('RGBA', (N * 4, N + 120))
        for i, k in enumerate(kinds):
            e = expression(im, face, k); atlas.alpha_composite(e, (i * N, 0))
            x = max(0, min(N - 300, round(face[2][0] * N) - 165)); atlas.alpha_composite(e.crop((x, 0, x + 300, 300)).resize((112, 112), Image.LANCZOS), (i * N + 4, N + 4))
        f = d / f'{uid.lower()}.webp'; save(atlas, f)
        items.append({'id': uid, 'name': bible['Personnages'][uid]['name'], 'file': f.name, 'sha256': sha(f), 'source': scenes.CATALOG[uid][0]['file'],
                      'states': [{'id': k, 'portrait': [i * N, 0, N, N], 'miniature': [i * N + 4, N + 4, 112, 112]} for i, k in enumerate(kinds)]})
    return d, 'Expressions des quatorze personnages récurrents', 'Déformations locales des portraits peints : mêmes traits, mêmes tenues, aucune nouvelle peinture.', items


C = lambda p, c, r, n: (p, c, r, n)
OBJECTS = {
 'VE01': {'intact': C('combat/convoy.png', 3, 2, 0), 'endommage': C('combat/convoy.png', 3, 2, 1), 'epave': C('combat/convoy.png', 3, 2, 2)},
 'VE02': {'intact': C('nacre/ambulance.png', 2, 2, 0), 'endommage': C('nacre/ambulance.png', 2, 2, 1), 'epave': C('nacre/ambulance.png', 2, 2, 2)},
 'VE07': {'intact': C('combat/skimmer.png', 3, 2, 0), 'endommage': C('combat/skimmer.png', 3, 2, 1), 'epave': C('combat/skimmer.png', 3, 2, 2)},
 'VE17': {'locomotive': C('transport/locomotive.png', 2, 2, 0), 'locomotive-endommagee': C('transport/locomotive.png', 2, 2, 1), 'locomotive-epave': C('transport/locomotive.png', 2, 2, 2),
          'wagon-minerai': C('transport/wagons.png', 4, 2, 0), 'wagon-voyageurs': C('transport/wagons.png', 4, 2, 6)},
 'AR01': {f'canon-{w}': C(f'walkers/{w}.png', 4, 4, 3) for w in ('wk01', 'wk02', 'wk05', 'wk06', 'wk09', 'wk10')},
}
WHEELS = {'VE02': ('nacre/ambulance.png', 2, 2, 3, (.19, .80), .30), 'VE17': ('transport/locomotive.png', 2, 2, 3, (.10, .24, .38, .62, .76), .36)}


def objects():
    d = OUT / 'complements-vehicules'; d.mkdir(exist_ok=True); items = []
    for uid, states in OBJECTS.items():
        rows = []
        for k, c in states.items():
            im = scenes.cell(*c)
            if uid in WHEELS and not k.startswith('wagon'):  # these painted bodies keep their wheels as a separate cell
                p, a, b, n, xs, r = WHEELS[uid]; w = scenes.cell(p, a, b, n); q = round(im.height * r); w = w.resize((q, q), Image.LANCZOS)
                full = Image.new('RGBA', (im.width, im.height + q // 3)); full.alpha_composite(im)
                for x in xs: full.alpha_composite(w, (round(x * im.width - q / 2), full.height - q))
                im = full
            f = d / f'{uid.lower()}-{k}.webp'; save(im, f); rows.append({'id': k, 'file': f.name, 'size': im.size, 'sha256': sha(f), 'source': 'assets/painted/' + c[0]})
        items.append({'id': uid, 'name': {**bible['Véhicules'], **bible['Armes']}[uid]['name'], 'states': rows})
    return d, 'Compléments du parc de véhicules et autocanons', 'Extraits des atlas déjà employés par le jeu, réunis sous leur identifiant de bible.', items


# Emblems: plain working signs, no historical symbol. Each is a stencil a mechanic could paint.
def ring(r, w): return f'<circle r="{r}" fill="none" stroke-width="{w}"/>'
def ray(n, a, b, w, off=0): return ''.join(f'<path d="M{a*math.cos(t):.1f} {a*math.sin(t):.1f}L{b*math.cos(t):.1f} {b*math.sin(t):.1f}" stroke-width="{w}"/>' for t in [2 * math.pi * i / n + off for i in range(n)])
def fill(d): return f'<path d="{d}" fill="currentColor" stroke="none"/>'


EMBLEMS = {
 'FA01': ('#c9a24a', 'Trois colonnes de charge sous une ligne unique : la route, la ration, le registre.', fill('M-62-58H62V-42H-62z') + ''.join(fill(f'M{x}-30h22v{h}h-22z') for x, h in ((-56, 84), (-11, 100), (34, 84))) + '<path d="M-72 78H72" stroke-width="8"/>'),
 'FA02': ('#d98a3a', 'Un filtre à quatre passes dans son boîtier fermé.', '<path d="M-62-36L0-72L62-36V36L0 72L-62 36z" fill="none" stroke-width="10"/>' + ''.join(f'<path d="M-38 {y}H38" stroke-width="8"/>' for y in (-27, -9, 9, 27))),
 'FA03': ('#6fa7a0', 'Deux rives, un passage tenu entre elles.', '<path d="M-74-34C-40-58-20-10 6-34S50-54 74-34M-74 34C-40 10-20 58 6 34S50 14 74 34" fill="none" stroke-width="11"/><path d="M0-22V22" stroke-width="11"/>'),
 'FA04': ('#b9553f', 'Un croc de récupération et son câble rompu.', '<path d="M0-76V8A30 30 0 1 1-30 38" fill="none" stroke-width="13"/>' + fill('M-46 40L-30 12L-12 42z') + '<path d="M0-76L-10-84M0-76L11-86" stroke-width="6"/>'),
 'FA05': ('#a78fc9', 'Douze résonances autour d’un vide laissé libre.', ring(26, 7) + ray(12, 42, 70, 7)),
 'FA06': ('#b7a045', 'Des sillons qui mènent à une même vanne.', ''.join(f'<path d="M{x} 74Q{x*.55:.0f} 10 {x*.18:.0f}-26" fill="none" stroke-width="8"/>' for x in (-66, -34, 0, 34, 66)) + '<circle cy="-46" r="19" fill="none" stroke-width="9"/>'),
 'FA07': ('#8f959b', 'Une fiche dont la ligne utile a été retirée.', '<path d="M-48-70H26L48-46V70H-48z" fill="none" stroke-width="9"/><path d="M-28-34H20M-28 38H28" stroke-width="8"/>' + fill('M-34-10H34V16H-34z')),
 'FA08': ('#d8d3c2', 'Une civière portée à deux, sans croix ni drapeau.', '<path d="M-72-14H72M-72 14H72" stroke-width="9"/><path d="M-34-14V14M0-14V14M34-14V14" stroke-width="7"/><circle cx="-60" cy="-44" r="12" fill="currentColor" stroke="none"/><circle cx="60" cy="-44" r="12" fill="currentColor" stroke="none"/>'),
 'FA09': ('#b5594f', 'Quatre plaques d’épaule rivées à la même barre.', ''.join(fill(f'M{x} -46L{x+15} -28V22L{x} 40L{x-15} 22V-28z') for x in (-57, -19, 19, 57)) + '<path d="M-76 60H76" stroke-width="9"/>'),
 'FA10': ('#9aa88a', 'Un compte barré, puis repris juste à côté.', ''.join(f'<path d="M{x}-46V34" stroke-width="9"/>' for x in (-54, -34, -14, 6)) + '<path d="M-68 24L22-38" stroke-width="8"/><path d="M50-46V34" stroke-width="9"/><path d="M-68 60H68" stroke-width="7"/>'),
 'FA11': ('#8fb8cf', 'La graduation d’un cahier de glace et l’heure du relevé.', '<path d="M-40-72V72" stroke-width="9"/>' + ''.join(f'<path d="M-40 {y}H{-8 if i%2 else 12}" stroke-width="7"/>' for i, y in enumerate(range(-60, 61, 20))) + '<circle cx="46" cy="-4" r="21" fill="none" stroke-width="8"/><path d="M46-4V-18" stroke-width="6"/>'),
 'FA12': ('#c58fae', 'Un tissage dont un fil reste volontairement libre.', ''.join(f'<path d="M{x}-60V60" stroke-width="7"/>' for x in (-48, -16, 16, 48)) + '<path d="M-68-36H68M-68-4H68M-68 28H8Q40 28 52 72" fill="none" stroke-width="7"/>'),
}


def emblems():
    d = OUT / 'emblemes-factions'; d.mkdir(exist_ok=True); items = []
    for uid, (color, sense, body) in EMBLEMS.items():
        name = bible['Factions'][uid]['name']; f = d / f'{uid.lower()}.svg'
        f.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" role="img" aria-label="{name}" color="{color}"><title>{name}</title><desc>{sense}</desc><rect x="-96" y="-96" width="192" height="192" rx="14" fill="#1b2124" stroke="#3a4347" stroke-width="4"/><g stroke="currentColor" stroke-linecap="square" stroke-linejoin="miter">{body}</g></svg>\n')
        items.append({'id': uid, 'name': name, 'meaning': sense, 'color': color, 'file': f.name, 'sha256': sha(f)})
    return d, 'Emblèmes des douze factions', 'Pochoirs vectoriels originaux. Aucun symbole historique réel.', items


for make in (portraits, objects, emblems):
    d, title, note, items = make()
    (d / 'manifest.json').write_text(json.dumps({'schema': 1, 'title': title, 'tool': 'tools/build-bible-remainders.py', 'note': note, 'items': items}, ensure_ascii=False, indent=1) + '\n')
    print(d.name, len(items))
