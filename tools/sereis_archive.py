"""Animate the painted display and the climate archive's sliding cassette on Sereis."""

from hashlib import sha256
from math import cos, pi
from PIL import Image, ImageChops, ImageDraw

CELL = 512
FRAME_COUNT = 32
COLUMNS = 8


def polygon_mask(points):
    mask = Image.new("L", (CELL, CELL))
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask


def ease(value):
    clamped = max(0, min(1, value))
    return (1 - cos(pi * clamped)) / 2


def archive_frames(idle, copying, ready):
    # The CRT and drawer are separate from the fixed frame, keyboard and feet.
    screen = polygon_mask([(138, 215), (307, 215), (328, 308), (150, 312)])
    slot = polygon_mask([(228, 400), (343, 396), (343, 430), (228, 435)])
    drawer = polygon_mask([(240, 409), (250, 408), (256, 410), (319, 407), (322, 404),
                           (333, 406), (341, 415), (377, 434), (384, 439), (384, 467),
                           (376, 470), (369, 469), (300, 472), (298, 475), (286, 474),
                           (277, 468), (270, 461), (241, 431)])
    visible = polygon_mask([(228, 400), (343, 395), (387, 437), (387, 469),
                            (300, 477), (286, 477), (228, 435)])
    moving = ready.copy()
    moving.putalpha(ImageChops.multiply(drawer, ready.getchannel("A")))
    cavity = ready.crop((232, 397, 340, 403)).resize((116, 42), Image.Resampling.BILINEAR)
    base = idle.copy()
    base.paste(cavity, (228, 395), slot.crop((228, 395, 344, 437)))

    # The graphic comes from the painted copy state. Empty the progress bar,
    # then reveal the hatching as the copy advances.
    crt = copying.copy()
    draw = ImageDraw.Draw(crt)
    draw.polygon([(169, 294), (303, 290), (304, 298), (170, 302)], fill=(5, 67, 71, 255))
    for i in range(FRAME_COUNT):
        if i == 0:
            yield idle.copy()
            continue
        if i == FRAME_COUNT - 1:
            yield ready.copy()
            continue
        scan = min(1, i / 18)
        display = crt.copy()
        d = ImageDraw.Draw(display)
        for x in range(170, 170 + round(133 * scan)):
            y = round(294 - (x - 170) * 4 / 133)
            color = (88, 246, 231, 255) if x % 7 < 4 else (21, 194, 188, 255)
            d.line((x, y, x, y + 6), fill=color)
        display = Image.blend(idle, display, ease(i / 4))
        display = Image.blend(display, ready, ease((i - 18) / 4))
        extension = ease((i - 20) / 11)
        frame = idle.copy()
        if extension:
            # The cassette is rigid. The edge of the reader occludes the
            # part still in the slot as the front travels towards the operator.
            moved = Image.new("RGBA", idle.size)
            moved.alpha_composite(moving, (round(-51 * (1 - extension)), round(-40 * (1 - extension))))
            moved.putalpha(ImageChops.multiply(moved.getchannel("A"), visible))
            exposed = base.copy()
            exposed.alpha_composite(moved)
            frame = Image.blend(idle, exposed, min(1, extension / 0.15))
        frame.paste(display, (0, 0), screen)
        if i > 0:
            light = (347, 336, 365, 353)
            frame.paste(Image.blend(idle.crop(light), ready.crop(light), ease(i / 5)), light)
        # Resolve subtle differences in paint around the fully open slot.
        if i >= 29:
            frame = Image.blend(frame, ready, ease((i - 28) / 3))
        yield frame


def build_archive(folder, item):
    states = []
    for state in item["states"]:
        with Image.open(folder / state["file"]) as image:
            if image.mode != "RGBA" or image.size != (CELL, CELL):
                raise ValueError(f"Unexpected archive artwork: {state['file']}")
            states.append(image.copy())
    atlas = Image.new("RGBA", (COLUMNS * CELL, (FRAME_COUNT // COLUMNS) * CELL))
    rects = []
    for index, frame in enumerate(archive_frames(*states)):
        x, y = index % COLUMNS * CELL, index // COLUMNS * CELL
        atlas.paste(frame, (x, y))
        rects.append([x, y, CELL, CELL])
    filename = "sprites/mi18-archive-copie.webp"
    path = folder / filename
    atlas.save(path, format="WEBP", lossless=True, method=4)
    item["clip"] = {"label": "Copier le relevé et présenter la cassette", "file": filename,
                    "fps": 16, "frames": rects, "sha256": sha256(path.read_bytes()).hexdigest()}
