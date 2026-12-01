"""Export the two additional MI32 sites and link the existing evidence station."""
import hashlib
import json
from pathlib import Path

from PIL import Image
from mission_sprite_preview import write_preview

PRODUCTION = Path(__file__).resolve().parents[1] / "assets/production"
FOLDER = PRODUCTION / "orthe-mi32"
SOURCE = FOLDER / "sources/halte-et-evacuation.png"
ITEMS = [
    ("sectionneur", "Arrêt des terraformes", ["Circuit en service", "Coupure en cours", "Circuit consigné"]),
    ("rampe", "Voie d’évacuation", ["Rampe repliée", "Rampe en déploiement", "Passage accessible"]),
]


def build():
    registration = json.loads((FOLDER / "sources/reperes.json").read_text(encoding="utf-8"))
    (FOLDER / "sprites").mkdir(exist_ok=True)
    source_hash = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
    groups = []
    with Image.open(SOURCE) as sheet:
        if sheet.size != (1536, 1024) or sheet.mode != "RGBA":
            raise ValueError("La planche attendue est un PNG RGBA 1536 × 1024.")
        for row, (key, title, labels) in enumerate(ITEMS):
            spec = registration[key]
            states = []
            for col, label in enumerate(labels):
                left, top = 512*col, 512*row
                cell = sheet.crop((left, top, left+512, top+512))
                alpha = cell.getchannel("A").point(lambda x: 0 if x <= 8 else x)
                cell.putalpha(alpha)
                scale = spec["scale"]
                size = round(512 * scale)
                cell = cell.resize((size, size), Image.Resampling.LANCZOS)
                cx, cy = spec["sourceAnchors"][col]
                frame = Image.new("RGBA", (512, 512))
                dx, dy = spec["frameAnchor"]
                frame.alpha_composite(cell, (dx-round(cx*scale), dy-round(cy*scale)))
                box = frame.getchannel("A").getbbox()
                if not box or min(box[:2]) < 2 or max(box[2:]) > 510:
                    raise ValueError(f"Sprite rogné : {key}/{col+1} {box}")
                file = f"sprites/mi32-{key}-{col+1}.png"
                frame.save(FOLDER / file, optimize=True)
                states.append({"id": f"{key}-{col+1}", "label": label, "file": file,
                               "sourceRect": [left, top, 512, 512], "sourceAnchor": [cx, cy]})
            groups.append({"id": key, "mission":"MI32", "planet":"PL08", "label": title,
                           "category":"Orthe · site de mission", "frameSize":[512, 512],
                           "anchor": spec["frameAnchor"], "scale": spec["scale"], "states":states,
                           "source":"sources/"+SOURCE.name, "sourceSha256":source_hash})
    shared = "../interactions-mi19-mi32/"
    atlas = json.loads((FOLDER / shared / "manifest.json").read_text(encoding="utf-8"))
    station = next(group for group in atlas["items"] if group["mission"] == "MI32")
    station["source"] = shared + station["source"]
    for state in station["states"]:
        state["file"] = shared + state["file"]
    groups.insert(1, station)
    title = "Orthe · les trois sites de MI32"
    brief = ("La bible d’Après le fracas désigne trois sites à tenir. Le sectionneur et la rampe "
             "sont des interprétations graphiques pour la production. Leurs états décrivent les "
             "images disponibles. L’aperçu réutilise la station de preuves du catalogue de campagne.")
    manifest = {"schema": 1, "mission": "MI32", "planet": "PL08", "title": title,
                "status": "Production graphique", "description": brief, "items": groups}
    (FOLDER / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    write_preview(FOLDER, title, brief, groups)


if __name__ == "__main__":
    build()
