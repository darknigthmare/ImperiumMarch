"""Compile the MI15 painted equipment and PN09 sprite kit, using Pillow."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw
from mission_sprite_preview import write_preview

KIT = Path(__file__).resolve().parents[1] / 'assets/production/laboratoire-mi15'
SIZE = 512
GROUND = (256, 494)
# Each source has three 724px cells. Registration is measured at the equipment
# mounting / character support line, independently of steam and the data cassette.
ITEMS = [
    ('sas', 'Sas de calibration', 'Installation',
     [('verrouille', 'Vantaux fermés'), ('entrouvert', 'Passage entrouvert'), ('ouvert', 'Passage ouvert')],
     [(356, 670), (360, 670), (365, 671)]),
    ('banc', 'Banc de tolérance thermique', 'Installation',
     [('repos', 'Banc au repos'), ('chauffe', 'Éléments en chauffe'), ('refroidissement', 'Purge de refroidissement')],
     [(354, 550), (355, 550), (356, 550)]),
    ('copieur', 'Lecteur de schémas', 'Équipement de preuve',
     [('veille', 'Lecteur en veille'), ('lecture', 'Schéma en lecture'), ('ejection', 'Cassette éjectée')],
     [(345, 579), (348, 579), (348, 579)]),
    ('aline', 'Docteure Aline Serrat · PN09', 'Personnage',
     [('attente', 'Attente au laboratoire'), ('designation', 'Désignation du lecteur'), ('transport', 'Transport des schémas')],
     [(365, 716), (245, 715), (340, 714)]),
]


def clean_reader_matte(img):
    """Recover the silhouette from the copier source's light, translucent matte."""
    r, g, b, _ = img.split()
    minimum = ImageChops.darker(ImageChops.darker(r, g), b)
    # The background RGB is near white. The paper, lamps and frame are visibly darker.
    alpha = minimum.point(lambda x: max(0, min(255, (242 - x) * 20)))
    # Keep highlights surrounded by fully opaque material, including the scan line.
    paper = Image.new('L', img.size)
    ImageDraw.Draw(paper).polygon([(250, 304), (490, 302), (439, 391), (220, 391)], fill=255)
    alpha = ImageChops.lighter(alpha, paper)
    img.putalpha(alpha)
    return img


def register(cell, source_anchor):
    scale = .65
    scaled = cell.resize((round(cell.width * scale), round(cell.height * scale)), Image.Resampling.LANCZOS)
    registered = Image.new('RGBA', (SIZE, SIZE))
    x, y = source_anchor
    registered.alpha_composite(scaled, (GROUND[0] - round(x * scale), GROUND[1] - round(y * scale)))
    return registered


def build_door_sequence(cells):
    # Match the closed panels to the open frame's mounting feet. Behind the jambs,
    # the two plates translate horizontally. The common frame never moves.
    closed, _, frame = cells
    origin = Image.new('RGBA', frame.size)
    origin.alpha_composite(closed, (9, 1))
    left = origin.crop((196, 167, 366, 656))
    right = origin.crop((366, 167, 531, 656))
    frames, rects = [], []
    tile = 320
    atlas = Image.new('RGBA', (tile * 4, tile * 3))
    for i in range(12):
        t = i / 11
        # Ease the acceleration at both mechanical stops.
        travel = round(173 * t * t * (3 - 2 * t))
        ground = Image.new('RGBA', frame.size)
        ground.alpha_composite(left, (196 - travel, 167))
        ground.alpha_composite(right, (366 + travel, 167))
        # Pixels below the outer sill or beyond the jambs must never escape at the ends of travel.
        ground = ground.crop((196, 167, 531, 656))
        pose = Image.new('RGBA', frame.size)
        pose.alpha_composite(ground, (196, 167))
        pose.alpha_composite(frame)
        out = register(pose, (365, 671)).resize((tile, tile), Image.Resampling.LANCZOS)
        x, y = (i % 4) * tile, (i // 4) * tile
        atlas.alpha_composite(out, (x, y))
        rects.append([x, y, tile, tile])
        frames.append(hashlib.sha256(out.tobytes()).digest())
    assert len(set(frames)) == 12, 'Identical door positions'
    atlas.save(KIT / 'sas-ouverture.png')
    return {'id': 'ouverture-sas', 'label': 'Ouverture du sas', 'file': 'sas-ouverture.png',
            'frameSize': [tile, tile], 'anchor': [160, 309], 'frames': rects,
            'fps': 12, 'loop': False, 'reverse': 'Fermeture'}


def build():
    groups, motions = [], []
    sortie = KIT / 'sprites'
    sortie.mkdir(exist_ok=True)
    for group_id, label, category, states, anchors in ITEMS:
        source = KIT / 'sources' / (group_id + '.png')
        with Image.open(source) as sheet:
            assert sheet.mode == 'RGBA' and sheet.size == (2172, 724), source
            width = sheet.width // 3
            cells = [sheet.crop((i * width, 0, (i + 1) * width, sheet.height)) for i in range(3)]
        exported = []
        for i, ((state, name), anchor, cell) in enumerate(zip(states, anchors, cells)):
            if group_id == 'copieur':
                cell = clean_reader_matte(cell)
            sprite = register(cell, anchor)
            target = sortie / f'{group_id}-{state}.png'
            sprite.save(target)
            with Image.open(target) as png:
                assert png.mode == 'RGBA' and png.size == (SIZE, SIZE)
                alpha = png.getchannel('A')
                x1, y1, x2, y2 = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
                assert min(x1, y1, SIZE - x2, SIZE - y2) > 2, target
            exported.append({'id': state, 'label': name, 'file': target.relative_to(KIT).as_posix(),
                             'sourceRect': [i * width, 0, width, width], 'sourceAnchor': anchor})
        if group_id == 'sas':
            motions.append(build_door_sequence(cells))
        groups.append({'id': group_id, 'label': label, 'category': category,
                       'source': source.relative_to(KIT).as_posix(),
                       'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'states': exported})
    manifest = {'schema': 1, 'mission': 'MI15', 'planet': 'PL04', 'title': 'Sous le même numéro',
                'status': 'Kit graphique de production', 'frameSize': [SIZE, SIZE], 'anchor': GROUND,
                'items': groups, 'clips': motions}
    (KIT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    gallery = [dict(group) for group in groups]
    gallery[0]['clip'] = motions[0]
    write_preview(KIT, 'MI15 · Sous le même numéro',
                  'Kharon. Le sas, le banc thermique et le lecteur de schémas équipent le laboratoire où l’équipage retrouve la docteure Aline Serrat.', gallery)
    return manifest


if __name__ == '__main__':
    build()
