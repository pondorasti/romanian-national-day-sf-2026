"""Draw the link-preview images (1200x630) shown when a page is shared.

Usage: python -I og.py <gallery_dir>
Reads data/index.json, images/, thumbs/ and faces/; writes og.jpg (the site) and og/people/<id>.jpg
(one per person). Run it after cluster.py: person ids change when people are regrouped.

Each image is a dark panel with the title on the left and a grid of photos on the right.
Text is set in SF Pro, so this runs on a Mac.
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(sys.argv[1]).resolve()
index = json.loads((root / "data" / "index.json").read_text())

S = 2                       # draw at 2x, then scale down for crisp text
W, H = 1200, 630
PANEL = 500                 # width of the title panel
GAP = 4
PAD = 64
BG = (10, 10, 10)
FLAG = ["#002b7f", "#fcd116", "#ce1126"]
EVENT = "Romanian National Day SF 2026"
FONT = "/System/Library/Fonts/SFNS.ttf"

# the site image: the building, a group at the backdrop, the stage, the flag, the hall, a reception
SITE_PHOTOS = ["5839595324", "5839648505", "5839777878", "5839561624", "5839739647", "5839559692"]


def font(size, weight):
    f = ImageFont.truetype(FONT, size * S)
    f.set_variation_by_axes([100, min(96, size), 400, weight])
    return f


def layout(n):
    return (2, 3) if n >= 6 else (2, 2) if n >= 4 else (1, 2) if n >= 2 else (1, 1)


def crop(pid, size, face=None):
    """The photo cropped to size. With a face box, the crop zooms in until the face is a fair part
    of the tile (crowd shots), keeping the face in the upper part of the frame."""
    if face is None:
        im = Image.open(root / "thumbs" / f"{pid}.jpg").convert("RGB")
        return ImageOps.fit(im, size, Image.LANCZOS, centering=(0.5, 0.4))
    im = Image.open(root / "images" / f"{pid}.jpg")
    im.draft("RGB", (im.width // 2, im.height // 2))  # half-size decode is plenty and much faster
    im = im.convert("RGB")
    iw, ih = im.size
    aspect = size[0] / size[1]
    fx, fy, fw, fh = face
    h = min(ih, iw / aspect)                            # the widest crop of this shape
    h = max(min(h, fh * ih * 6), size[1] * 0.7)         # zoom so the face is ~1/6 of the height
    h = min(h, ih, iw / aspect)
    w = h * aspect
    cx, top = (fx + fw / 2) * iw, fy * ih - h * 0.3
    x0 = min(max(cx - w / 2, 0), iw - w)
    y0 = min(max(top, 0), ih - h)
    return im.resize(size, Image.LANCZOS, box=(x0, y0, x0 + w, y0 + h))


def grid(img, tiles):
    """Fill the area right of the panel with photos: tiles are (photo id, face box or None)."""
    cols, rows = layout(len(tiles))
    x0, gap = PANEL * S, GAP * S
    cw = (W * S - x0 - gap * (cols - 1)) // cols
    rh = (H * S - gap * (rows - 1)) // rows
    for i, (pid, face) in enumerate(tiles[: cols * rows]):
        c, r = i % cols, i // cols
        img.paste(crop(pid, (cw, rh), face), (x0 + c * (cw + gap), r * (rh + gap)))


def wrap(text, f, width, draw):
    """Break text into lines no wider than width."""
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if line and draw.textlength(trial, font=f) > width:
            lines.append(line)
            line = word
        else:
            line = trial
    return lines + [line]


def panel(img, title, subtitle, mark):
    """The title block, centered vertically in the left panel. mark draws the icon above the title."""
    draw = ImageDraw.Draw(img)
    width = (PANEL - PAD - 36) * S  # a narrower right margin, so "National Day" fits on a line
    for size in (66, 58, 50, 44):
        f = font(size, 700)
        lines = wrap(title, f, width, draw)
        if len(lines) <= 3 and all(draw.textlength(l, font=f) <= width for l in lines):
            break
    line_h = int(size * 1.12)
    mark_h = mark(None, 0)
    block = mark_h + 36 + line_h * len(lines) + 12 + 34
    y = (H - block) // 2
    mark(img, y)
    y += mark_h + 36
    for line in lines:
        draw.text((PAD * S, y * S), line, font=f, fill="white")
        y += line_h
    draw.text((PAD * S, (y + 12) * S), subtitle, font=font(28, 500), fill=(200, 200, 200))


def flag_mark(img, y):
    if img is not None:
        draw = ImageDraw.Draw(img)
        for i, col in enumerate(FLAG):
            draw.rectangle([(PAD + i * 14) * S, y * S, (PAD + (i + 1) * 14) * S - 1, (y + 36) * S], fill=col)
    return 36


def face_mark(face_id):
    def mark(img, y):
        size = 112
        if img is not None:
            face = Image.open(root / "faces" / f"{face_id}.jpg").convert("RGB").resize((size * S, size * S), Image.LANCZOS)
            mask = Image.new("L", face.size, 0)
            ImageDraw.Draw(mask).ellipse([0, 0, face.size[0] - 1, face.size[1] - 1], fill=255)
            img.paste(face, (PAD * S, y * S), mask)
        return size
    return mark


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.resize((W, H), Image.LANCZOS).save(path, quality=84, optimize=True, progressive=True)


def blank():
    return Image.new("RGB", (W * S, H * S), BG)


# ---------- the site
img = blank()
grid(img, [(pid, None) for pid in SITE_PHOTOS])
panel(img, "Romanian National Day", "San Francisco · Nov 30, 2026", flag_mark)
save(img, root / "og.jpg")

# ---------- one per person
folders = {f["id"]: i for i, f in enumerate(index["folders"])}
photo = {p["id"]: p for p in index["photos"]}
faces_by_photo = {}
for f in index["faces"]:
    faces_by_photo.setdefault(f["photo"], []).append(f)
face = {f["id"]: f for f in index["faces"]}


def pick(person, k=6):
    """Photos for a person's grid: biggest face first, one photo per group of people (a burst
    at the backdrop is many near-identical shots), then in event order. Someone seen in only a
    few distinct shots gets a smaller grid rather than repeats."""
    mine = sorted((face[fid] for fid in person["faces"]), key=lambda f: -f["size"] * f["score"])
    chosen, groups = [], set()
    for f in mine:
        group = frozenset(g["person"] for g in faces_by_photo[f["photo"]] if g["person"])
        if group not in groups:
            groups.add(group)
            chosen.append(f)
    cols, rows = layout(min(len(chosen), k))
    chosen = chosen[: cols * rows]
    chosen.sort(key=lambda f: (folders.get(photo[f["photo"]]["folder"], 0), f["photo"]))
    return [(f["photo"], f["box"]) for f in chosen]


out = root / "og" / "people"
shutil.rmtree(out, ignore_errors=True)
for person in index["people"]:
    img = blank()
    grid(img, pick(person))
    title = person["name"] if person.get("named") else "Photos of this guest"
    panel(img, title, EVENT, face_mark(person["cover"]))
    save(img, out / f"{person['id']}.jpg")
print(f"wrote og.jpg and {len(index['people'])} people to og/people/")
