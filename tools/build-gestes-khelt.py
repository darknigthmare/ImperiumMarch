"""Recalage des six poses peintes d'Ilex sur un point d'appui constant."""
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image
from mission_sprite_preview import write_preview

KIT = Path(__file__).resolve().parents[1] / 'assets/production/gestes-khelt'
ANCHOR = (384, 750)
SIZE = (768, 768)
CAST = [
    ('PN12', 'Hadr des Éclats', 'hadr', [
        ('ecoute', 'Écoute de la délégation', 399, 717),
        ('halte', 'Geste de halte', 317, 717),
        ('restitution', 'Remise de la tablette', 268, 717),
    ]),
    ('PN21', 'Tava', 'tava', [
        ('ecoute', 'Écoute du jardin', 383, 715),
        ('lecture', 'Lecture des vibrations', 299, 713),
        ('protection', 'Protection du fragment', 342, 714),
    ]),
]


def build():
    sprites = KIT / 'sprites'
    sprites.mkdir(exist_ok=True)
    items = []
    for actor_id, name, slug, poses in CAST:
        source = KIT / 'sources' / f'{slug}.png'
        states = []
        with Image.open(source) as sheet:
            assert sheet.mode == 'RGBA' and sheet.size == (2172, 724)
            side = sheet.height
            for index, (pose_id, label, foot_x, foot_y) in enumerate(poses):
                left = index * side
                cell = sheet.crop((left, 0, left + side, side))
                offset = ANCHOR[0] - foot_x, ANCHOR[1] - foot_y
                sprite = Image.new('RGBA', SIZE)
                sprite.paste(cell, offset)
                alpha = sprite.getchannel('A').point(lambda a: 255 if a >= 24 else 0)
                bounds = alpha.getbbox()
                assert bounds and min(bounds[0], bounds[1], SIZE[0] - bounds[2], SIZE[1] - bounds[3]) >= 8
                # Only transparent margins may fall outside the output canvas.
                assert alpha.histogram()[255] == cell.getchannel('A').point(lambda a: 255 if a >= 24 else 0).histogram()[255]
                dest = sprites / f'{slug}-{pose_id}.png'
                sprite.save(dest)
                states.append({'id': pose_id, 'label': label, 'file': dest.relative_to(KIT).as_posix(),
                               'sourceRect': [left, 0, side, side], 'sourceAnchor': [foot_x, foot_y],
                               'sha256': sha256(dest.read_bytes()).hexdigest()})
        items.append({'id': actor_id, 'label': name, 'category': 'Délégation d’Ilex',
                      'source': source.relative_to(KIT).as_posix(), 'sourceSha256': sha256(source.read_bytes()).hexdigest(),
                      'states': states})
    manifest = {'schema': 1, 'planet': 'PL06', 'title': 'Gestes des délégations d’Ilex',
                'status': 'Kit graphique de production', 'frameSize': SIZE, 'anchor': ANCHOR,
                'reference': '../catalogue-peint/manifest.json', 'items': items}
    (KIT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    write_preview(KIT, manifest['title'], 'Hadr des Éclats et Tava. Sélectionnez un geste pour examiner sa pose de profil.', items)


if __name__ == '__main__':
    build()
