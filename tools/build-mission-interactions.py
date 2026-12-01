"""Export the painted MI17–MI32 interaction states to registered transparent PNGs."""
import hashlib
import json
import re
import unicodedata
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw
from mission_sprite_preview import write_preview
from meridien_transitions import export_transitions
from sereis_probe import build_probe
from sereis_archive import build_archive

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets" / "production"
SIZE = (512, 512)
GROUND = (256, 490)
# Source anchors are absolute vertically and relative to each column horizontally.
# They are attached to a fixed part of the machine, independent of moving parts.
SEREIS = [
    ("MI17", "traineau", "Traîneau d’évacuation", (0, 448), (256, 249, 249), 377,
     ["Trois caisses", "Un passager et deux caisses", "Deux passagers et une caisse"]),
    ("MI17", "sonde", "Sonde de banquise", (448, 1024), (256, 256, 256), 979,
     ["Sonde relevée", "Sonde en descente", "Contact avec la glace"]),
    ("MI18", "antenne", "Antenne de l’observatoire", (0, 358), (300, 262, 240), 336,
     ["Parabole basse", "Recherche du signal", "Antenne rétablie"]),
    ("MI18", "batteries", "Bloc des trois batteries", (358, 669), (286, 254, 223), 645,
     ["Trois témoins actifs", "Un témoin de réserve", "Alimentation coupée"]),
    ("MI18", "archive", "Console de copie climatique", (669, 1024), (275, 254, 233), 997,
     ["Console en veille", "Copie en cours", "Cassette prête à retirer"]),
]
# Measured from the painted plinths. The MI30 carrier extends below the cabinet.
BASELINES = {
    "MI19": 434, "MI20": 957, "MI21": 500, "MI22": 1000, "MI23": 393, "MI24": 978,
    "MI25": 404, "MI26": 952, "MI27": 483, "MI28": 964, "MI29": 458, "MI30": 975,
    "MI31": 429, "MI32": 938,
}
OFFSETS = {"MI26": (249, 250, 215), "MI31": (261, 254, 247), "MI32": (260, 253, 246)}
MATTE = [0 if n <= 8 else round((n-8)*32/24) if n < 32 else n for n in range(256)]


def slug(value):
    ascii_text = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def clean_matte(image, mask):
    alpha = image.getchannel("A").point(MATTE)
    if mask:
        scale = 3
        polygon = Image.new("L", (image.width * scale, image.height * scale))
        draw = ImageDraw.Draw(polygon)
        for points, fill in [(mask["outline"], 255), *((p, 0) for p in mask["holes"])]:
            draw.polygon([(x * scale, y * scale) for x, y in points], fill=fill)
        alpha = ImageChops.multiply(alpha, polygon.resize(image.size, Image.Resampling.LANCZOS))
    image.putalpha(alpha)
    return image


def export_item(folder, data, path, crop_y, xs, baseline, masks, bible):
    mission, item_id, label, labels = data
    source_file = folder / "sources" / path
    entries, layers, spans = [], [], []
    with Image.open(source_file) as sheet:
        if sheet.size != (1536, 1024) or sheet.mode != "RGBA":
            raise ValueError(f"Unexpected sheet format for {source_file}")
        for i, (state, cx) in enumerate(zip(labels, xs, strict=True)):
            x, y = i * 512, crop_y[0]
            cell = sheet.crop((x, y, x+512, crop_y[1]))
            clean_matte(cell, masks.get(f"{mission}-{i+1}"))
            cy = baseline - y
            box = cell.getchannel("A").getbbox()
            if box is None:
                raise ValueError(f"Empty cell: {mission} {i}")
            spans.append((cx-box[0], box[2]-cx, cy-box[1], box[3]-cy))
            entries.append({"id": slug(state), "label": state,
                            "file": f"sprites/{mission.lower()}-{item_id}-{i+1}.png",
                            "sourceRect": [x, y, 512, cell.height], "sourceAnchor": [cx, cy]})
            layers.append((cell, cx, cy))
    # Give each series one common pixel scale. Keep foreground props, such as the
    # carrier on Orthe, inside the frame even when they extend below its base.
    below = max(s[3] for s in spans)
    margin = 8
    ground_y = min(GROUND[1], SIZE[1] - margin - max(0, below))
    scale = min(1, *((GROUND[0]-margin) / max(1,s[0],s[1]) for s in spans),
                *((ground_y-margin) / max(1,s[2]) for s in spans))
    for entry, (cell, cx, cy) in zip(entries, layers, strict=True):
        frame = Image.new("RGBA", SIZE)
        image = cell.resize(tuple(round(d * scale) for d in cell.size), Image.Resampling.LANCZOS)
        frame.alpha_composite(image, (GROUND[0]-round(cx*scale), ground_y-round(cy*scale)))
        box = frame.getchannel("A").getbbox()
        if not box or min(box[:2]) < 2 or max(box[2:]) > 510:
            raise ValueError(f"Frame too tight: {entry['file']} {box}")
        frame.save(folder / entry["file"], optimize=True)
    return {"id": item_id, "mission": mission, "missionTitle": bible[mission]["title"],
            "planet": bible[mission]["planet"], "label": label, "category": f"{mission} · {bible[mission]['title']}",
            "source": "sources/"+path, "sourceSha256": sha256(source_file),
            "frameSize": list(SIZE), "anchor": [GROUND[0], ground_y], "scale": scale, "states": entries}


def finish(folder, title, items):
    explanation = ("États graphiques de production des missions conçues. "
                   "Choisissez un état pour examiner les changements sur le même point d’appui.")
    manifest = {"schema": 1, "title": title, "status": "Production graphique", "items": items}
    save_json(folder / "manifest.json", manifest)
    write_preview(folder, title, explanation, items)


def main():
    bible = json.loads((ROOT / "data/bible.json").read_text(encoding="utf-8"))
    missions = {row["id"]: row for sheet in bible["sheets"] for row in sheet["rows"]
                if re.fullmatch(r"MI\d\d", row.get("id", ""))}
    early = ART / "interactions-mi17-mi18"
    late = ART / "interactions-mi19-mi32"
    for folder in (early, late):
        (folder / "sprites").mkdir(exist_ok=True)
    early_items = []
    for mid, key, name, ys, xs, baseline, states in SEREIS:
        early_items.append(export_item(early, (mid, key, name, states), mid.lower()+".png",
                                       ys, xs, baseline, {}, missions))
    early_by_id = {item["id"]: item for item in early_items}
    build_probe(early, early_by_id["sonde"])
    build_archive(early, early_by_id["archive"])
    finish(early, "Sereis · équipement de MI17 et MI18", early_items)
    sheets = json.loads((late / "sources/planches.json").read_text(encoding="utf-8"))
    masks = json.loads((late / "sources/detourages.json").read_text(encoding="utf-8"))
    late_items = []
    for sheet in sheets:
        for row, mission in enumerate(sheet["missions"]):
            mid, name = mission["id"], mission["name"]
            late_items.append(export_item(
                late, (mid, slug(name), name, mission["states"]), sheet["source"],
                (row*512, (row+1)*512), OFFSETS.get(mid, (256, 256, 256)), BASELINES[mid], masks, missions))
    export_transitions(late, late_items, clean_matte)
    finish(late, "Interactions de campagne · MI19 à MI32", late_items)


if __name__ == "__main__":
    main()
