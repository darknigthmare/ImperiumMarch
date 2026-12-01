"""Articulate the Sereis ice probe from the three registered production stills."""
import hashlib
from math import cos, pi
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

SIZE = 512
COLUMNS = 8
POSES = 32
CONTACT = 27
GUIDE_LIP = 332
FLOOR = 488
LAMP = (240, 92, 277, 129)


def probe_frames(raised, lowering, contact):
    # The retracted outer cylinder stays fixed as the guide. A metal shaft from
    # the contact still carries the complete dry bit from the lowering still.
    shaft = contact.crop((243, 328, 272, 438))
    bit = lowering.crop((234, 376, 281, 436))
    moving = Image.new("RGBA", (47, shaft.height + bit.height))
    moving.paste(shaft, (9, 0))
    moving.paste(bit, (0, shaft.height))

    lens_mask = Image.new("L", (37, 37))
    ImageDraw.Draw(lens_mask).ellipse((1, 1, 35, 35), fill=255)
    lens_mask = lens_mask.filter(ImageFilter.GaussianBlur(0.8))
    dark, amber, blue = (sprite.crop(LAMP) for sprite in (raised, lowering, contact))

    # Isolate the ice in the painting from the bit passing through it. Keep the
    # sides and the thin ice under the tip as a foreground contact effect.
    ice = contact.crop((171, 459, 344, 497))
    ice_alpha = ice.getchannel("A")
    ImageDraw.Draw(ice_alpha).polygon(
        [(65, 0), (108, 0), (108, 17), (106, 23), (100, 28),
         (76, 29), (68, 25), (65, 20)], fill=0)
    ice.putalpha(ice_alpha)
    for index in range(POSES):
        travel = min(index / CONTACT, 1)
        distance = (1 - cos(pi * travel)) / 2
        bottom = 337 + round((FLOOR - 337) * distance)
        # Only the part below the lip can emerge; the outer collar occludes the
        # inner bit. Neither moving part is resized anywhere along its travel.
        frame = Image.new("RGBA", raised.size)
        if index:
            visible = min(moving.height, bottom - GUIDE_LIP)
            frame.paste(moving.crop((0, moving.height - visible, moving.width, moving.height)),
                        (234, bottom - visible))
        frame.alpha_composite(raised)

        if index >= CONTACT:
            contact_age = (index - CONTACT + 1) / (POSES - CONTACT)
            lens = Image.blend(amber, blue, min(1, 2 * contact_age))
            # Progress outward from the impact point, without moving either foot.
            radius = 94 * contact_age
            reveal = Image.new("L", ice.size)
            cx, cy = 86, FLOOR - 459
            ImageDraw.Draw(reveal).ellipse(
                (cx - radius, cy - radius, cx + radius, cy + radius), fill=255)
            cracks = ice.copy()
            cracks.putalpha(ImageChops.multiply(ice_alpha, reveal))
            frame.alpha_composite(cracks, (171, 459))
        else:
            lens = Image.blend(dark, amber, min(1, index / 4))
        frame.paste(lens, LAMP[:2], lens_mask)
        yield frame


def build_probe(folder, item):
    """Write a lossless atlas next to its three source poses and register the clip."""
    folder = Path(folder)
    inputs = []
    for state in item["states"]:
        with Image.open(folder / state["file"]) as image:
            if image.size != (SIZE, SIZE):
                raise ValueError("The Sereis probe input cells must be 512 × 512.")
            inputs.append(image.convert("RGBA"))
    atlas = Image.new("RGBA", (SIZE * COLUMNS, SIZE * (POSES // COLUMNS)))
    rectangles = []
    for i, frame in enumerate(probe_frames(*inputs)):
        x, y = SIZE * (i % COLUMNS), SIZE * (i // COLUMNS)
        atlas.paste(frame, (x, y))
        rectangles.append([x, y, SIZE, SIZE])
    filename = "sprites/mi17-sonde-transition.webp"
    path = folder / filename
    atlas.save(path, "WEBP", lossless=True, method=4)
    item["clip"] = {
        "label": "Descendre la sonde jusqu’au contact",
        "reverse": "Relever la sonde",
        "fps": 24,
        "frames": rectangles,
        "file": filename,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "contactFrame": CONTACT,
    }
