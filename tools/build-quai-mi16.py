"""Recompose les planches du quai de Kharon à partir des PNG sources (Pillow)."""
from pathlib import Path
import json
import math

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "assets" / "production" / "quai-mi16"
SOURCE = KIT / "sources"
CELL = (440, 320)
GROUND = 304
LANCZOS = Image.Resampling.LANCZOS
BICUBIC = Image.Resampling.BICUBIC


def at_width(image, width):
    return image.resize((width, round(image.height * width / image.width)), LANCZOS)


def canvas():
    return Image.new("RGBA", CELL)


def sprites_from_sources(parts):
    sprites = {}
    for sheet in parts:
        with Image.open(SOURCE / sheet["file"]) as original:
            for record in sheet["parts"]:
                x, y, w, h = record["rect"]
                sprite = original.convert("RGBA").crop((x, y, x + w, y + h))
                alpha = sprite.getchannel("A").point(lambda a: a if a >= 8 else 0)
                clean = Image.new("RGBA", sprite.size)
                sprite.putalpha(alpha)
                clean.alpha_composite(sprite)
                sprites[record["id"]] = clean
    return sprites


def gate_frames(parts):
    gate = at_width(parts["portique"], 368)
    left = (CELL[0] - gate.width) // 2
    top = GROUND - gate.height
    # The shutter slides behind the inner faces of the two uprights. Its
    # unrolled height shrinks upward, keeping the lower brass lip visible.
    opening_x = left + 64
    opening_top = top + 45
    opening_height = GROUND - opening_top
    panel = parts["volet"].resize((244, opening_height), LANCZOS)
    frames = []
    for step in range(9):
        fraction = step / 8
        height = round(opening_height * (1 - fraction))
        frame = canvas()
        if height:
            visible = panel.crop((0, panel.height-height, panel.width, panel.height))
            frame.alpha_composite(visible, (opening_x, opening_top))
        frame.alpha_composite(gate, (left, top))
        label = "Fermé" if step == 0 else "Ouvert" if step == 8 else f"Levée {step}/8"
        frames.append((frame, {"label":label, "progress":fraction}))
    return frames


def ramp_frames(parts):
    support = at_width(parts["socle"], 102)
    leaf = at_width(parts["tablier"], 295)
    axis = (96, GROUND - support.height + 19)
    rest = canvas()
    rest.alpha_composite(leaf, (axis[0]-11, axis[1]-13))
    frames = []
    for step in range(9):
        fraction = step / 8
        # Eased rotation of a rigid leaf around the same axle as the pedestal.
        angle = 57 * (1 + math.cos(math.pi * fraction)) / 2
        frame = rest.rotate(angle, BICUBIC, center=axis)
        frame.alpha_composite(support, (axis[0]-52, GROUND-support.height))
        label = "Relevée" if step == 0 else "Déployée" if step == 8 else f"Descente {step}/8"
        frames.append((frame, {"label":label, "progress":fraction, "angleDeg":round(angle, 2), "hinge":axis}))
    return frames


def weighing_frames(parts):
    scale = at_width(parts["bascule"], 320)
    left = (CELL[0]-scale.width)//2
    top = GROUND-scale.height
    deck_y = top + 149
    empty = canvas()
    empty.alpha_composite(scale, (left,top))
    frames = [(empty, {"label":"Plateau libre", "slots":0})]
    # Each load sits on the rear edge of the same deck, beyond the gauge.
    for name, width, label, slots in [
        ("preuve", 142, "Caisse de preuves", 2),
        ("pieces", 153, "Pièces de rechange", 1),
        ("debout", 54, "Passager debout", 1),
        ("brancard-occupe", 206, "Brancard de Juno Sark", 2),
    ]:
        frame = empty.copy()
        load = at_width(parts[name], width)
        frame.alpha_composite(load, (left+197-load.width//2,deck_y-load.height))
        frames.append((frame, {"label":label,"slots":slots}))
    return frames


def passenger_frames(parts):
    frames = []
    upright = at_width(parts["debout"], 76)
    frame = canvas()
    frame.alpha_composite(upright,((CELL[0]-upright.width)//2,GROUND-upright.height))
    frames.append((frame,{"label":"En attente"}))
    chair = at_width(parts["siege"], 112)
    frame = canvas()
    frame.alpha_composite(chair, (153,GROUND-chair.height))
    frames.append((frame.copy(),{"label":"Siège libre"}))
    person = at_width(parts["assis"], 154)
    # The hip rests on the seat pan and the boot soles meet the same floor.
    frame.alpha_composite(person,(161,GROUND-person.height))
    frames.append((frame,{"label":"Passager assis"}))
    return frames


def props_frames(parts, entries):
    frames = []
    for name, label, max_width, max_height in entries:
        frame = canvas()
        sprite = parts[name].copy()
        sprite.thumbnail((max_width,max_height), LANCZOS)
        frame.alpha_composite(sprite,((CELL[0]-sprite.width)//2,GROUND-sprite.height))
        frames.append((frame,{"label":label}))
    return frames


def save_sheet(name, title, poses, anchor):
    columns = min(3, len(poses))
    rows = math.ceil(len(poses) / columns)
    image = Image.new("RGBA",(CELL[0]*columns,CELL[1]*rows))
    rects = []
    for n, (frame, info) in enumerate(poses):
        x = CELL[0]*(n%columns)
        y = CELL[1]*(n//columns)
        image.alpha_composite(frame,(x,y))
        rects.append({"id": f"MI16-{name.upper()}-{n:02}", "rect":[x,y,*CELL], **info})
    filename = name + ".png"
    image.save(KIT/filename, optimize=True)
    return {"id":name, "title":title, "file":filename, "cell":CELL,"anchor":anchor,"frames":rects}


def main():
    sources = json.loads((SOURCE/"decoupe.json").read_text())
    parts = sprites_from_sources(sources["sheets"])
    groups = [
        save_sheet("portique","Portique du quai",gate_frames(parts),[220,GROUND]),
        save_sheet("passerelle","Rampe d’embarquement",ramp_frames(parts),[96,GROUND]),
        save_sheet("pesee","Poste de compte",weighing_frames(parts),[220,GROUND]),
        save_sheet("passager","Embarquement individuel",passenger_frames(parts),[220,GROUND]),
        save_sheet("secours","Brancard et poste de rapport",props_frames(parts,[
            ("brancard-vide","Brancard libre",344,252),
            ("brancard-occupe","Juno Sark installé",344,252),
            ("carnet","Carnet d’embarquement",260,244),
            ("console","Console des trois clauses",220,252)]),[220,GROUND]),
        save_sheet("veilleuse","La Veilleuse",props_frames(parts,[
            ("veilleuse","Remorqueur au sol",408,274)]),[220,GROUND]),
    ]
    manifest = {
        "schema":1, "mission":"MI16","planet":"PL04","sourceParts":"sources/decoupe.json",
        "reference":"docs/MI16_TRANCHE_VERTICALE.md",
        "coordinates":"Pixels, origine supérieure gauche. Ancrage en coordonnées de cellule.",
        "use":"Planches de production. Le portique et la rampe suivent une progression de 0 à 1. Les autres poses décrivent des états discrets.",
        "frameCount":sum(len(group["frames"]) for group in groups),"groups":groups
    }
    (KIT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    template = (ROOT/"tools"/"quai-mi16-preview.html.in").read_text()
    script = "const groups = " + json.dumps(groups,ensure_ascii=False,separators=(',',':')) + ";"
    (KIT/"index.html").write_text(template.replace("/* __GROUPS__ */",script))


if __name__ == "__main__":
    main()
