"""Extrait les six états du boîtier peint en conservant son repère de coque."""
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image
from mission_sprite_preview import write_preview

KIT = Path(__file__).resolve().parents[1] / 'assets/production/mecanismes'
STATES = [
    ('engagee', 'Cassette grise engagée'),
    ('retrait', 'Début du retrait'),
    ('libre', 'Logement libre'),
    ('presentation', 'Présentation de la cassette de rechange'),
    ('insertion', 'Insertion'),
    ('verrouillee', 'Cassette verrouillée, témoin allumé'),
]


def build():
    source = KIT / 'boitier-cassette.png'
    sprites = KIT / 'sprites'
    sprites.mkdir(exist_ok=True)
    states, frames = [], []
    with Image.open(source) as sheet:
        assert sheet.mode == 'RGBA' and sheet.size == (1536, 1024)
        for i, (key, label) in enumerate(STATES):
            left, top = i % 3 * 512, i // 3 * 512
            frame = [left, top, 512, 512]
            tile = sheet.crop((left, top, left + 512, top + 512))
            shape = tile.getchannel('A').point(lambda a: 255 if a >= 24 else 0).getbbox()
            assert shape and min(shape[0], shape[1], 512-shape[2], 512-shape[3]) >= 8
            file = sprites / (key + '.png')
            tile.save(file)
            states.append({'id': key, 'label': label, 'file': file.relative_to(KIT).as_posix(),
                           'sourceRect': frame, 'sourceAnchor': [shape[0], shape[1]],
                           'sha256': sha256(file.read_bytes()).hexdigest()})
            frames.append(frame)
    clip = {'id': 'echange', 'label': 'Échange de cassette', 'file': source.name,
            'frameSize': [512, 512], 'frames': frames, 'fps': 6, 'loop': False}
    group = {'id': 'boitier-cassette', 'label': 'Boîtier à cassette',
             'category': 'Mécanisme d’atelier', 'states': states, 'clip': clip,
             'source': source.name, 'sourceSha256': sha256(source.read_bytes()).hexdigest()}
    manifest = {'schema': 1, 'title': group['label'], 'status': 'Étude graphique de production',
                'frameSize': [512, 512], 'items': [group]}
    (KIT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    write_preview(KIT, group['label'], 'Le témoin du boîtier passe du jaune au vert lorsque la cassette de rechange est en place.', [group])


if __name__ == '__main__':
    build()
