"""Animate two painted Méridien controls around their fixed mechanical pivots."""
from math import cos, pi

from PIL import Image, ImageChops, ImageDraw

COUNT = 16
TILE = 512


def masked_layer(sprite, points):
    mask = Image.new("L", sprite.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    layer = sprite.copy()
    layer.putalpha(ImageChops.multiply(layer.getchannel("A"), mask))
    return layer


def axle_cap(sprite, bounds):
    mask = Image.new("L", sprite.size)
    ImageDraw.Draw(mask).ellipse(bounds, fill=255)
    cap = sprite.copy()
    cap.putalpha(ImageChops.multiply(cap.getchannel("A"), mask))
    return cap


def turn(layer, angle, pivot):
    return layer.rotate(angle, Image.Resampling.BICUBIC, center=pivot)


def gate_poses(closed, raised):
    pivot = (429, 328)
    base = closed.copy()
    # Borrow the exposed catch from the open state. Continue the original steel
    # upright behind the axle where the horizontal arm concealed it.
    base.paste(raised.crop((105, 310, 145, 352)), (105, 310))
    base.paste((0, 0, 0, 0), (145, 308, 396, 352))
    base.paste(closed.crop((395, 348, 430, 354)).resize((35, 35)), (395, 313))
    arm = masked_layer(closed, [(119,314),(404,314),(415,309),(430,311),(438,317),
                               (442,328),(440,339),(433,346),(422,349),(414,347),(118,347)])
    cap = axle_cap(closed, (412, 311, 446, 345))
    for i in range(COUNT):
        position = (1-cos(pi*i/(COUNT-1))) / 2
        frame = base.copy()
        frame.alpha_composite(turn(arm, -90*position, pivot))
        frame.alpha_composite(cap)
        yield frame


def switch_poses(left, upright, right):
    pivot = (256, 300)
    base = upright.copy()
    # Reveal the fixed rack and panel behind the upright handle and vane,
    # assembled from the left and right painted states of the same base.
    base.paste(right.crop((230, 47, 280, 269)), (230, 47))
    base.paste(left.crop((229, 326, 282, 446)), (229, 326))
    base.paste(right.crop((237, 269, 263, 280)), (237, 269))
    handle = masked_layer(upright, [(233,47),(275,47),(276,79),(265,91),(265,247),
                                    (270,279),(265,301),(244,301),(242,280),(246,248),
                                    (245,91),(233,80)])
    vane = masked_layer(upright, [(245,300),(267,300),(271,339),(278,355),(280,425),
                                  (261,441),(236,428),(236,359),(243,335)])
    cap = axle_cap(upright, (235, 279, 277, 321))
    for i in range(COUNT):
        fraction = cos(pi*i/(COUNT-1))
        frame = base.copy()
        frame.alpha_composite(turn(vane, fraction*82, pivot))
        frame.alpha_composite(turn(handle, fraction*40, pivot))
        frame.alpha_composite(cap)
        yield frame


def export_transitions(folder, items, clean_matte):
    by_id = {item["mission"]: item for item in items}
    with Image.open(folder / "sources/meridien-27-28.png") as sheet:
        cells = [clean_matte(sheet.crop((x*TILE, y*TILE, (x+1)*TILE, (y+1)*TILE)), {})
                 for y in range(2) for x in range(3)]
    clips = [
        ("MI27", gate_poses(cells[0], cells[2]), "Ouvrir la barrière", "Refermer la barrière"),
        ("MI28", switch_poses(*cells[3:]), "Aiguiller à droite", "Aiguiller à gauche"),
    ]
    for mid, frames, forward, reverse in clips:
        item = by_id[mid]
        source_anchor = item["states"][0]["sourceAnchor"]
        shift = tuple(a-b for a,b in zip(item["anchor"], source_anchor))
        atlas = Image.new("RGBA", (TILE*4, TILE*4))
        rects = []
        for i, frame in enumerate(frames):
            cell = Image.new("RGBA", (TILE, TILE))
            cell.alpha_composite(frame, shift)
            x, y = TILE*(i%4), TILE*(i//4)
            atlas.paste(cell, (x, y))
            rects.append([x, y, TILE, TILE])
        filename = f"sprites/{mid.lower()}-{item['id']}-transition.png"
        atlas.save(folder / filename, optimize=True)
        item["clip"] = {"label": forward, "reverse": reverse, "file": filename,
                        "fps": 16, "frames": rects}
