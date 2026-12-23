"""Genera capas de parallax, tiles, objetos y decoracion del escenario."""
import math
import random

from PIL import Image, ImageDraw

from asset_lib import PALETTE, SPRITES, new_image, rect, poly, outline_rect, outline_poly, save, vertical_gradient, radial_light

STAGE_W = 640
STAGE_H = 800


def _stars(draw, count, seed, y_max=650):
    rng = random.Random(seed)
    for _ in range(count):
        x = rng.randrange(4, STAGE_W - 4)
        y = rng.randrange(4, y_max)
        size = 1 if rng.random() < 0.85 else 2
        color = (190 + rng.randrange(65), 200 + rng.randrange(55), 255, rng.randrange(90, 220))
        draw.rectangle((x, y, x + size - 1, y + size - 1), fill=color)


def _cloud(draw, x, y, scale, color):
    blocks = [
        (0, 8, 46, 16), (8, 2, 24, 20), (24, 5, 36, 19),
        (44, 10, 62, 16), (12, 16, 52, 22),
    ]
    for x0, y0, x1, y1 in blocks:
        draw.rectangle((x + x0 * scale, y + y0 * scale,
                        x + x1 * scale - 1, y + y1 * scale - 1), fill=color)


def _mountains(path, base, peaks, color, seed=0, snow=False):
    image = new_image(STAGE_W, STAGE_H)
    draw = ImageDraw.Draw(image)
    points = [(0, base)]
    for x, y in peaks:
        points.append((x, y))
    points.append((STAGE_W, base))
    poly(draw, points + [(STAGE_W, STAGE_H), (0, STAGE_H)], color)
    # Franjas de roca y nieve para dar volumen.
    for x, y in peaks:
        if snow:
            poly(draw, [(x, y), (x - 10, y + 14), (x - 3, y + 11), (x, y + 15),
                        (x + 4, y + 10), (x + 11, y + 15)], (210, 214, 244, 255))
        shade = tuple(max(0, c - 12) for c in color[:3]) + (color[3],)
        poly(draw, [(x, y + 18), (x + 45, base), (x - 40, base)], shade)
    save(image, path)


def generate_stage():
    out = SPRITES / "stage"
    # Cielo fijo a camara: gradiente, luna y estrellas.
    sky = vertical_gradient(800, 600, (7, 8, 28), (39, 32, 82))
    draw = ImageDraw.Draw(sky)
    _stars(draw, 115, 7, 430)
    draw.rectangle((646, 82, 686, 122), fill=(2, 4, 18, 255))
    draw.ellipse((640, 76, 692, 128), fill=(236, 238, 255, 255))
    draw.ellipse((654, 82, 682, 110), fill=(198, 205, 245, 255))
    draw.rectangle((664, 88, 670, 94), fill=(174, 182, 226, 255))
    save(sky, out / "sky.png")

    stars = new_image(STAGE_W, STAGE_H)
    _stars(ImageDraw.Draw(stars), 95, 19, 680)
    save(stars, out / "stars_far.png")

    clouds = new_image(STAGE_W, STAGE_H)
    draw = ImageDraw.Draw(clouds)
    _cloud(draw, 34, 116, 2, (104, 105, 161, 92))
    _cloud(draw, 330, 198, 3, (128, 126, 183, 76))
    _cloud(draw, 474, 74, 2, (137, 142, 197, 70))
    save(clouds, out / "clouds_far.png")

    _mountains(out / "mountains_far.png", 710,
               [(0, 610), (92, 472), (170, 585), (292, 382), (402, 558),
                (510, 416), (640, 610)], (37, 36, 79, 255), snow=True)
    _mountains(out / "mountains_near.png", 800,
               [(0, 690), (110, 520), (206, 650), (348, 448), (454, 636),
                (560, 500), (640, 690)], (24, 25, 55, 255), snow=False)
    _mountains(out / "hills_near.png", 830,
               [(0, 710), (96, 610), (190, 700), (316, 568), (430, 700),
                (548, 604), (640, 710)], (18, 27, 48, 255))

    ruins = new_image(STAGE_W, STAGE_H)
    draw = ImageDraw.Draw(ruins)
    color = (11, 15, 31, 255)
    # Arboles retorcidos y ruinas en silueta.
    for x, y, height in [(44, 730, 120), (218, 760, 90), (520, 735, 130), (602, 770, 80)]:
        draw.rectangle((x - 4, y - height, x + 4, y), fill=color)
        draw.line((x, y - height + 22, x - 24, y - height - 4), fill=color, width=5)
        draw.line((x, y - height + 42, x + 26, y - height + 4), fill=color, width=4)
        draw.line((x - 24, y - height - 4, x - 34, y - height - 24), fill=color, width=3)
        draw.line((x + 26, y - height + 4, x + 38, y - height - 18), fill=color, width=3)
    for x in (118, 400):
        draw.rectangle((x, 650, x + 18, 800), fill=color)
        draw.rectangle((x - 6, 642, x + 24, 654), fill=color)
        for i in range(3):
            draw.rectangle((x - 6 + i * 12, 632, x + 1 + i * 12, 642), fill=color)
    draw.rectangle((0, 792, STAGE_W, STAGE_H), fill=color)
    save(ruins, out / "ruins_silhouette.png")

    mist = new_image(STAGE_W, STAGE_H)
    draw = ImageDraw.Draw(mist)
    for y, alpha in ((480, 20), (570, 34), (660, 46)):
        for x in range(-40, STAGE_W, 90):
            draw.ellipse((x, y, x + 150, y + 46), fill=(147, 165, 214, alpha))
    save(mist, out / "foreground_mist.png")

    grass = new_image(STAGE_W, STAGE_H)
    draw = ImageDraw.Draw(grass)
    rng = random.Random(44)
    for x in range(0, STAGE_W, 7):
        height = rng.randrange(10, 42)
        color = (7, 12, 25, 235)
        draw.line((x, 800, x + rng.randrange(-5, 6), 800 - height), fill=color, width=2)
        if x % 3 == 0:
            draw.line((x + 3, 800, x + 12, 800 - height // 2), fill=color, width=2)
    save(grass, out / "foreground_grass.png")
    print("stage layers")


def _platform_tile(path, left=False, right=False, variant=0):
    image = new_image(32, 32)
    draw = ImageDraw.Draw(image)
    outline = PALETTE["outline"]
    rock = (58, 64, 104, 255) if variant % 2 == 0 else (65, 71, 112, 255)
    rock_dark = (41, 46, 78, 255)
    moss = (58, 146, 112, 255)
    moss_light = (96, 196, 130, 255)
    draw.rectangle((0, 0, 31, 31), fill=rock)
    draw.rectangle((0, 0, 31, 6), fill=moss)
    draw.rectangle((0, 0, 31, 2), fill=moss_light)
    if left:
        draw.rectangle((0, 0, 2, 31), fill=rock_dark)
        draw.rectangle((0, 0, 2, 6), fill=moss)
        poly(draw, [(0, 0), (7, 0), (0, 8)], moss_light)
    if right:
        draw.rectangle((29, 0, 31, 31), fill=rock_dark)
        draw.rectangle((29, 0, 31, 6), fill=moss)
        poly(draw, [(31, 0), (24, 0), (31, 8)], moss_light)
    # Rocas y grietas.
    for x, y in ((5, 12), (20, 18), (11, 25), (27, 10)):
        draw.rectangle((x, y, x + 3, y + 2), fill=rock_dark)
    draw.line((8, 8, 6, 14, 10, 18), fill=rock_dark)
    draw.line((24, 9, 27, 15, 23, 21), fill=rock_dark)
    if variant == 1:
        draw.point((15, 13), fill=moss_light)
        draw.point((16, 14), fill=moss_light)
    save(image, path)


def generate_world():
    out = SPRITES / "world"
    _platform_tile(out / "platform.png")
    _platform_tile(out / "platform_left.png", left=True)
    _platform_tile(out / "platform_mid.png", variant=1)
    _platform_tile(out / "platform_right.png", right=True)

    ground = new_image(32, 32)
    draw = ImageDraw.Draw(ground)
    draw.rectangle((0, 0, 31, 31), fill=(42, 45, 75, 255))
    for y in range(0, 32, 8):
        draw.line((0, y, 31, y), fill=(31, 34, 60, 255))
    for x, y in ((4, 5), (18, 11), (9, 21), (25, 27)):
        draw.rectangle((x, y, x + 4, y + 3), fill=(67, 72, 110, 255))
    save(ground, out / "ground.png")

    magic = new_image(32, 32)
    draw = ImageDraw.Draw(magic)
    draw.rectangle((0, 0, 31, 31), fill=(60, 42, 104, 255))
    draw.rectangle((0, 0, 31, 4), fill=(147, 86, 224, 255))
    draw.rectangle((0, 0, 31, 1), fill=(216, 150, 255, 255))
    for x, y in ((6, 10), (22, 17), (13, 25)):
        poly(draw, [(x, y - 4), (x + 4, y), (x, y + 4), (x - 4, y)], (211, 130, 255, 220))
    save(magic, out / "magic_platform.png")

    spike = new_image(32, 16)
    draw = ImageDraw.Draw(spike)
    draw.rectangle((0, 13, 31, 15), fill=(44, 42, 66, 255))
    for x in range(0, 32, 8):
        poly(draw, [(x, 13), (x + 4, 1), (x + 8, 13)], (214, 222, 244, 255), PALETTE["outline"])
        draw.line((x + 4, 2, x + 4, 12), fill=(255, 93, 108, 255))
    save(spike, out / "spike.png")
    print("world tiles")


def _object(path, draw_fn):
    image = new_image(32, 32)
    draw_fn(ImageDraw.Draw(image))
    save(image, path)


def generate_objects():
    out = SPRITES / "objects"

    def terminal(d):
        outline_rect(d, 4, 3, 27, 25, (49, 53, 91, 255))
        outline_rect(d, 7, 6, 24, 19, (6, 18, 32, 255))
        d.rectangle((9, 8, 22, 17), fill=(20, 85, 79, 255))
        for i, y in enumerate((9, 12, 15)):
            d.rectangle((10, y, 17 + i * 2, y + 1), fill=(70, 255, 176, 255))
        d.rectangle((14, 25, 17, 27), fill=(113, 124, 173, 255))
        outline_rect(d, 8, 27, 23, 30, (40, 44, 77, 255))
        d.point((22, 22), fill=(255, 220, 80, 255))

    def checkpoint(active):
        def draw(d):
            color = (68, 255, 160, 255) if active else (80, 86, 126, 255)
            d.ellipse((7, 2, 24, 18), fill=color)
            d.ellipse((11, 6, 20, 14), fill=(19, 34, 54, 255))
            if active:
                d.rectangle((14, 6, 17, 13), fill=(225, 255, 241, 255))
                d.point((9, 4), fill=(255, 255, 180, 255))
                d.point((23, 7), fill=(255, 255, 180, 255))
            d.rectangle((15, 17, 17, 29), fill=(112, 121, 166, 255))
            outline_rect(d, 10, 28, 22, 31, (49, 52, 84, 255))
        return draw

    def orb(d):
        d.ellipse((7, 5, 24, 22), fill=(255, 158, 57, 255))
        d.ellipse((10, 8, 18, 15), fill=(255, 239, 157, 255))
        d.point((8, 3), fill=(255, 245, 200, 255))
        d.point((25, 10), fill=(255, 245, 200, 255))
        d.point((12, 26), fill=(255, 190, 80, 255))

    def hat(d):
        poly(d, [(16, 1), (8, 21), (24, 21)], (122, 55, 204, 255), PALETTE["outline"])
        d.polygon([(16, 1), (8, 21), (24, 21)], fill=(145, 70, 224, 255))
        d.rectangle((6, 21, 26, 25), fill=(78, 34, 140, 255))
        d.rectangle((9, 19, 23, 22), fill=(255, 196, 54, 255))
        d.rectangle((15, 8, 17, 10), fill=(255, 244, 180, 255))
        d.point((11, 15), fill=(255, 230, 130, 255))

    _object(out / "terminal.png", terminal)
    _object(out / "checkpoint.png", checkpoint(False))
    _object(out / "checkpoint_active.png", checkpoint(True))
    _object(out / "energy_orb.png", orb)
    _object(out / "magic_hat.png", hat)

    def crystal(d):
        poly(d, [(16, 1), (25, 12), (21, 28), (10, 28), (7, 12)], (82, 205, 226, 255), PALETTE["outline"])
        poly(d, [(16, 3), (22, 13), (16, 25), (11, 13)], (180, 249, 255, 255))
        d.line((16, 3, 16, 25), fill=(80, 131, 203, 255))

    def mushroom(d):
        d.rectangle((14, 15, 18, 28), fill=(223, 211, 173, 255))
        d.ellipse((4, 5, 28, 21), fill=(186, 79, 164, 255))
        d.rectangle((4, 14, 28, 19), fill=(186, 79, 164, 255))
        for x, y in ((10, 9), (20, 8), (16, 14)):
            d.rectangle((x, y, x + 3, y + 2), fill=(255, 194, 237, 255))

    def grass_tuft(d):
        for x, h in ((6, 15), (12, 23), (18, 17), (24, 25)):
            d.line((x, 30, x - 3, 30 - h), fill=(63, 157, 114, 255), width=2)
            d.line((x, 30, x + 4, 32 - h), fill=(90, 193, 128, 255), width=2)

    def rune_stone(d):
        outline_poly(d, [(7, 28), (9, 9), (14, 3), (22, 6), (25, 28)], (76, 83, 127, 255))
        d.line((15, 9, 19, 14, 13, 20), fill=(94, 240, 210, 255))
        d.point((19, 9), fill=(219, 255, 247, 255))

    def lantern(d):
        d.line((16, 0, 16, 5), fill=(134, 140, 180, 255), width=2)
        outline_rect(d, 9, 5, 23, 24, (51, 54, 87, 255))
        d.rectangle((11, 8, 21, 20), fill=(255, 182, 67, 255))
        d.rectangle((13, 10, 19, 17), fill=(255, 244, 172, 255))
        d.line((11, 24, 9, 29), fill=(134, 140, 180, 255))
        d.line((21, 24, 23, 29), fill=(134, 140, 180, 255))

    def arch(d):
        d.rectangle((3, 8, 8, 31), fill=(60, 65, 105, 255))
        d.rectangle((24, 8, 29, 31), fill=(60, 65, 105, 255))
        d.arc((3, 1, 29, 23), 180, 360, fill=(60, 65, 105, 255), width=6)
        d.arc((7, 3, 25, 19), 180, 360, fill=(114, 97, 164, 255), width=2)

    def dead_tree(d):
        d.line((16, 31, 16, 8), fill=(47, 43, 72, 255), width=5)
        d.line((16, 15, 6, 5), fill=(47, 43, 72, 255), width=3)
        d.line((16, 20, 27, 8), fill=(47, 43, 72, 255), width=3)
        d.line((6, 5, 3, 1), fill=(47, 43, 72, 255), width=2)
        d.line((27, 8, 30, 3), fill=(47, 43, 72, 255), width=2)

    def star_plant(d):
        d.line((16, 30, 16, 14), fill=(70, 150, 118, 255), width=2)
        for angle in range(0, 360, 72):
            radians = math.radians(angle)
            x = int(16 + math.cos(radians) * 9)
            y = int(13 + math.sin(radians) * 8)
            d.line((16, 14, x, y), fill=(255, 216, 96, 255), width=3)
        d.rectangle((14, 11, 18, 15), fill=(255, 246, 182, 255))

    _object(out / "crystal.png", crystal)
    _object(out / "mushroom.png", mushroom)
    _object(out / "grass_tuft.png", grass_tuft)
    _object(out / "rune_stone.png", rune_stone)
    _object(out / "lantern.png", lantern)
    _object(out / "arch.png", arch)
    _object(out / "dead_tree.png", dead_tree)
    _object(out / "star_plant.png", star_plant)
    print("objects and props")


def generate_lights():
    radial_light(SPRITES / "lights" / "radial.png", 128)


def generate():
    generate_stage()
    generate_world()
    generate_objects()
    generate_lights()


if __name__ == "__main__":
    generate()