"""Index the painted equipment clips and generate the data for the offline viewer."""
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/production/effets-catalogue"

# Basenames identify a specific clip; multiple clips can belong to one family.
CLIPS = {
    "ar02": ("Rafale double", "left", 15),
    "ar03": ("Impact de brèche", "ground", 11),
    "ar04": ("Trait du rail", "left", 14),
    "ar05": ("Éventail de fléchettes", "left", 13),
    "ar06": ("Arc de neutralisation", "left", 13),
    "ar07": ("Écran de fumée", "ground", 8),
    "ar08": ("Impact à la surface", "ground", 11),
    "ar09": ("Obus fumigène", "ground", 8),
    "ar09-explosif": ("Charge explosive", "ground", 11),
    "ar10": ("Fermeture des mâchoires", "left", 8),
    "ar11": ("Impact lointain", "ground", 9),
    "ar12": ("Charge de souffle", "ground", 12),
    "ar12-neutralisant": ("Charge neutralisante", "ground", 11),
    "ar13": ("Onde de brouillage", "top", 9),
    "ar14": ("Déroulement du harpon", "left", 10),
    "ar15": ("Montée du faisceau", "left", 12),
    "ar16": ("Déploiement de la plaque", "ground", 7),
    "ar17": ("Contact de la sonde", "center", 11),
    "ar18": ("Stabilisation de la nacelle", "top", 7),
}


def frame_origin(bounds, placement):
    left, top, right, bottom = bounds
    middle_x = round((left + right) / 2)
    middle_y = round((top + bottom) / 2)
    return {
        "ground": [middle_x, bottom],
        "top": [middle_x, top],
        "left": [left, middle_y],
        "center": [middle_x, middle_y],
    }[placement]


def index_clip(key, weapon):
    label, placement, fps = CLIPS[key]
    atlas = OUT / (key + ".png")
    frames = []
    digests = set()
    with Image.open(atlas) as image:
        image.load()
        if image.mode != "RGBA":
            raise ValueError(f"{key}: missing alpha")
        width, height = image.size
        alpha = image.getchannel("A")
        for i in range(6):
            x = round((i % 3) * width / 3)
            y = round((i // 3) * height / 2)
            right = round((i % 3 + 1) * width / 3)
            bottom = round((i // 3 + 1) * height / 2)
            box = (x, y, right, bottom)
            frame = alpha.crop(box)
            useful = frame.point(lambda value: 255 if value >= 24 else 0).getbbox()
            if useful is None or frame.getextrema()[0] > 4:
                raise ValueError(f"{key}: invalid transparency in frame {i + 1}")
            frames.append({"rect": [x, y, right - x, bottom - y],
                           "anchor": frame_origin(useful, placement)})
            digests.add(hashlib.sha256(image.crop(box).tobytes()).digest())
        if len(digests) != len(frames):
            raise ValueError(f"{key}: repeated frame")
    return {"id": weapon["id"], "clipId": key, "name": weapon["name"], "action": label,
            "placement": placement, "file": atlas.name,
            "sha256": hashlib.sha256(atlas.read_bytes()).hexdigest(), "fps": fps,
            "frames": frames}


def main():
    bible = json.loads((ROOT / "data/bible.json").read_text(encoding="utf-8"))
    families = {k.split("-")[0].upper() for k in CLIPS}
    weapons = {row["id"]: row for sheet in bible["sheets"] for row in sheet["rows"]
               if row.get("id") in families}
    clips = [index_clip(key, weapons[key.split("-")[0].upper()]) for key in CLIPS]
    data = {"schema": 1, "clips": clips}
    (OUT / "manifest.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                                       encoding="utf-8")
    # Local-file browsing cannot rely on fetching a manifest via HTTP.
    (OUT / "clips.js").write_text("globalThis.effetsCatalogue = " +
                                  json.dumps(clips, ensure_ascii=False, separators=(",", ":")) +
                                  ";\n", encoding="utf-8")


if __name__ == "__main__":
    main()
