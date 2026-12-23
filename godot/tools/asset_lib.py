"""Utilidades compartidas para generar pixel art sin dependencias externas."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SPRITES = ROOT / "assets" / "sprites"
NORMALS = ROOT / "assets" / "normals"

PALETTE = {
    "outline": (22, 20, 40, 255),
    "body": (92, 104, 168, 255),
    "body_light": (142, 160, 220, 255),
    "body_dark": (57, 62, 110, 255),
    "metal": (181, 195, 235, 255),
    "face": (10, 16, 32, 255),
    "face_soft": (20, 30, 52, 255),
    "white": (230, 246, 255, 255),
    "pupil": (24, 42, 70, 255),
    "cyan": (0, 238, 180, 255),
    "blue": (74, 146, 255, 255),
    "red": (255, 82, 92, 255),
    "orange": (255, 166, 64, 255),
    "yellow": (255, 232, 92, 255),
    "green": (70, 255, 140, 255),
    "pink": (255, 120, 170, 255),
}


def new_image(width=32, height=32):
    return Image.new("RGBA", (width, height), (0, 0, 0, 0))


def rect(draw, box, color, outline=None):
    draw.rectangle(box, fill=color, outline=outline)


def poly(draw, points, color, outline=None):
    draw.polygon(points, fill=color, outline=outline)


def line(draw, points, color, width=1):
    draw.line(points, fill=color, width=width)


def save_sheet(frames, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGBA", (frames[0].width * len(frames), frames[0].height), (0, 0, 0, 0))
    for index, frame in enumerate(frames):
        sheet.paste(frame, (index * frame.width, 0))
    sheet.save(path)


def save(image, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path)


def outline_rect(draw, x0, y0, x1, y1, fill, outline=PALETTE["outline"]):
    draw.rectangle((x0, y0, x1, y1), fill=outline)
    if x1 - x0 < 2 or y1 - y0 < 2:
        return
    draw.rectangle((x0 + 1, y0 + 1, x1 - 1, y1 - 1), fill=fill)


def outline_poly(draw, points, fill, outline=PALETTE["outline"]):
    draw.polygon(points, fill=outline)
    inner = []
    cx = sum(p[0] for p in points) / len(points)
    cy = sum(p[1] for p in points) / len(points)
    for x, y in points:
        dx = 1 if x < cx else -1 if x > cx else 0
        dy = 1 if y < cy else -1 if y > cy else 0
        inner.append((x + dx, y + dy))
    draw.polygon(inner, fill=fill)


def radial_light(path, size=128, color=(255, 255, 255, 255)):
    """Textura radial suave para PointLight2D, sin numpy."""
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pixels = image.load()
    center = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            distance = ((x - center) ** 2 + (y - center) ** 2) ** 0.5 / center
            alpha = max(0.0, 1.0 - distance)
            alpha = alpha * alpha
            pixels[x, y] = (color[0], color[1], color[2], int(255 * alpha))
    save(image, path)


def vertical_gradient(width, height, top, bottom):
    image = Image.new("RGBA", (width, height))
    pixels = image.load()
    for y in range(height):
        t = y / max(1, height - 1)
        color = tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
        for x in range(width):
            pixels[x, y] = color
    return image