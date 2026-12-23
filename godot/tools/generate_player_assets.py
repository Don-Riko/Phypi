"""Genera a Phy-P1 en pixel art 32x32.

Diseno original conservado: un rectangulo alto que es el cuerpo, una pantalla
negra como rostro con dos barras de color como ojos, y solo piernas.
"""
from PIL import ImageDraw

from asset_lib import PALETTE, SPRITES, new_image, outline_rect, save_sheet

WHITE = (236, 244, 255, 255)
EYE_COLORS = {
    "normal": WHITE,
    "jump": WHITE,
    "alert": (255, 232, 92, 255),
    "danger": (255, 82, 92, 255),
    "confused": (255, 166, 64, 255),
    "success": (70, 255, 140, 255),
    "processing": (74, 146, 255, 255),
    "hit": (255, 82, 92, 255),
    "death": (120, 124, 150, 255),
}
ACCENT = (0, 238, 180, 255)
BODY = (88, 96, 158, 255)
BODY_LIGHT = (128, 140, 206, 255)
BODY_DARK = (54, 58, 104, 255)
SCREEN = (8, 12, 26, 255)
SCREEN_GLOW = (18, 26, 48, 255)
LEG = (50, 54, 96, 255)
FOOT = (170, 182, 226, 255)
SCAN = (170, 225, 255, 255)


def pose(mode, emotion, frame):
    p = dict(ox=0, top=3, bottom=24, wd=0, feet=30, ldx=0, rdx=0, llift=0, rlift=0,
             eye_dx=0, eye_dy=0, lying=False, blink=False)
    if mode == "idle":
        bob = (0, 0, 1, 1, 1, 0, 0, 0)[frame % 8]
        p["top"] += bob
        p["bottom"] += bob
        p["blink"] = frame in (5, 6)
        p["eye_dx"] = 1 if frame in (2, 3) else 0
    elif mode == "walk":
        bob = (0, -1, -1, 0, 0, -1, -1, 0)[frame % 8]
        p["top"] += bob
        p["bottom"] += bob
        step = (-2, -1, 0, 1, 2, 1, 0, -1)[frame % 8]
        p["ldx"] = step
        p["rdx"] = -step
        p["llift"] = 1 if frame in (1, 2) else 0
        p["rlift"] = 1 if frame in (5, 6) else 0
        p["eye_dx"] = 1
    elif mode == "jump":
        if frame == 0:
            p.update(top=6, bottom=25, wd=1)
        elif frame == 1:
            p.update(top=1, bottom=21, wd=-1, eye_dy=-1)
        elif frame == 2:
            p.update(top=2, bottom=22, feet=27, ldx=1, rdx=-1, eye_dy=-1)
        else:
            p.update(top=3, bottom=23, feet=28, ldx=-1, rdx=1)
    elif mode == "fall":
        spread = 2 if frame == 0 else 1
        p.update(top=3, bottom=23, feet=29, ldx=-spread, rdx=spread, eye_dy=1)
    elif mode == "land":
        i = frame % 3
        p.update(top=(7, 5, 4)[i], bottom=(26, 25, 24)[i], wd=(2, 1, 0)[i],
                 ldx=(-1, -1, 0)[i], rdx=(1, 1, 0)[i])
    elif mode == "hit":
        p.update(ox=(-2, 2, -1, 1)[frame % 4], top=4, bottom=25,
                 eye_dx=(1, -1, 1, -1)[frame % 4])
    elif mode == "death":
        if frame < 3:
            p.update(top=(5, 8, 11)[frame], bottom=(25, 26, 27)[frame],
                     wd=(0, 1, 1)[frame], ldx=-1, rdx=1)
        else:
            p["lying"] = True
    else:  # hoja de emocion
        bob = (0, 0, 1, 1)[frame % 4]
        p["top"] += bob
        p["bottom"] += bob
        if emotion == "alert":
            lift = -1 if frame % 2 == 0 else 0
            p["top"] += lift
            p["bottom"] += lift
        elif emotion == "danger":
            p["ox"] = (-1, 1, -1, 1)[frame % 4]
        elif emotion == "confused":
            p["ox"] = (-1, 0, 1, 0)[frame % 4]
            p["eye_dx"] = (-1, 0, 1, 0)[frame % 4]
        elif emotion == "success" and frame in (1, 2):
            p["top"] -= 2
            p["bottom"] -= 2
            p["feet"] = 29
        elif emotion == "normal":
            p["blink"] = frame == 2
    return p


def draw_legs(draw, p):
    for base, dx, lift in ((11, p["ldx"], p["llift"]), (18, p["rdx"], p["rlift"])):
        lx = base + dx + p["ox"]
        top = p["bottom"] + 1
        foot_y = p["feet"] - lift
        if foot_y - 2 >= top:
            draw.rectangle((lx, top, lx + 2, foot_y - 2), fill=PALETTE["outline"])
            draw.line((lx + 1, top, lx + 1, foot_y - 2), fill=LEG)
        draw.rectangle((lx - 1, foot_y - 1, lx + 3, foot_y), fill=PALETTE["outline"])
        draw.rectangle((lx, foot_y - 1, lx + 2, foot_y - 1), fill=FOOT)


def draw_eyes(draw, lx, rx, ey0, ey1, emotion, frame, blink):
    color = EYE_COLORS.get(emotion, WHITE)

    def bar(x, y0, y1, c=color):
        draw.rectangle((x, y0, x + 1, y1), fill=c)

    if blink:
        bar(lx, ey0 + 2, ey0 + 3)
        bar(rx, ey0 + 2, ey0 + 3)
        return
    if emotion in ("normal", "jump"):
        bar(lx, ey0, ey1)
        bar(rx, ey0, ey1)
    elif emotion == "alert":
        bar(lx, ey0 - 1, ey1)
        bar(rx, ey0 - 1, ey1)
        if frame % 2 == 0:
            draw.point((lx, ey0 - 2), fill=color)
            draw.point((rx + 1, ey0 - 2), fill=color)
    elif emotion == "danger":
        if frame % 2 == 0:
            bar(lx, ey0, ey1)
            bar(rx, ey0, ey1)
        else:
            bar(lx, ey0 + 2, ey1)
            bar(rx, ey0 + 2, ey1)
        draw.point((lx - 1, ey0), fill=color)
        draw.point((rx + 2, ey0), fill=color)
    elif emotion == "confused":
        if frame < 2:
            bar(lx, ey0, ey1)
            bar(rx, ey0 + 3, ey1)
        else:
            bar(lx, ey0 + 3, ey1)
            bar(rx, ey0, ey1)
    elif emotion == "success":
        y0 = ey0 + 1 - (1 if frame in (1, 2) else 0)
        bar(lx, y0, y0 + 2)
        bar(rx, y0, y0 + 2)
        for px in (lx - 1, lx + 2, rx - 1, rx + 2):
            draw.point((px, y0 + 3), fill=color)
    elif emotion == "processing":
        bar(lx, ey0, ey1)
        bar(rx, ey0, ey1)
        row = ey0 + (frame % 4) * 2
        if row <= ey1:
            bar(lx, row, row, SCAN)
            bar(rx, row, row, SCAN)
    elif emotion == "hit":
        jitter = (0, 1, -1, 0)[frame % 4]
        bar(lx + jitter, ey0 + 2, ey0 + 3)
        bar(rx + jitter, ey0 + 2, ey0 + 3)
    elif emotion == "death":
        if frame == 0:
            bar(lx, ey0, ey1)
            bar(rx, ey0, ey1)
        elif frame == 1:
            bar(lx, ey0 + 1, ey1 - 1)
            bar(rx, ey0 + 1, ey1 - 1)
        else:
            bar(lx, ey0 + 2, ey0 + 3)
            bar(rx, ey0 + 2, ey0 + 3)


def draw_body(draw, p, emotion, frame):
    x0 = 9 - p["wd"] + p["ox"]
    x1 = 22 + p["wd"] + p["ox"]
    top, bottom = p["top"], p["bottom"]
    outline_rect(draw, x0, top, x1, bottom, BODY)
    draw.line((x0 + 1, top + 1, x1 - 1, top + 1), fill=BODY_LIGHT)
    draw.line((x0 + 1, top + 1, x0 + 1, bottom - 1), fill=BODY_LIGHT)
    draw.line((x0 + 1, bottom - 1, x1 - 1, bottom - 1), fill=BODY_DARK)
    draw.line((x1 - 1, top + 1, x1 - 1, bottom - 1), fill=BODY_DARK)

    # Pantalla negra: el rostro del robot.
    sx0, sx1 = x0 + 2, x1 - 2
    sy0, sy1 = top + 2, min(top + 12, bottom - 5)
    outline_rect(draw, sx0, sy0, sx1, sy1, SCREEN)
    draw.line((sx0 + 1, sy0 + 1, sx1 - 1, sy0 + 1), fill=SCREEN_GLOW)

    # Detalle del chasis bajo la pantalla.
    seam_y = sy1 + 3
    if seam_y < bottom - 1:
        draw.line((x0 + 2, seam_y, x1 - 2, seam_y), fill=BODY_DARK)
    for vent_y in (seam_y + 2, seam_y + 4):
        if vent_y < bottom - 1:
            draw.line((x0 + 3, vent_y, x0 + 6, vent_y), fill=BODY_DARK)
    accent = ACCENT if emotion in ("normal", "jump") else EYE_COLORS.get(emotion, ACCENT)
    if bottom - 3 > seam_y:
        draw.point((x1 - 3, bottom - 3), fill=accent)

    # Barras-ojo centradas en la pantalla, fijas respecto al centro del cuerpo.
    cx = (sx0 + sx1) // 2
    lx = cx - 2 + p["eye_dx"]
    rx = cx + 2 + p["eye_dx"]
    ey0 = sy0 + 2 + p["eye_dy"]
    ey1 = ey0 + 5
    draw_eyes(draw, lx, rx, ey0, ey1, emotion, frame, p["blink"])


def draw_lying(draw, frame):
    outline_rect(draw, 5, 17, 26, 30, BODY)
    draw.line((6, 18, 25, 18), fill=BODY_LIGHT)
    draw.line((6, 29, 25, 29), fill=BODY_DARK)
    outline_rect(draw, 7, 19, 16, 28, SCREEN)
    draw.line((19, 19, 19, 28), fill=BODY_DARK)
    dim = (120, 124, 150, 255) if frame == 3 else (70, 74, 100, 255) if frame == 4 else None
    if dim:
        draw.rectangle((9, 21, 14, 22), fill=dim)
        draw.rectangle((9, 25, 14, 26), fill=dim)
    for ly in (19, 25):
        draw.rectangle((27, ly, 30, ly + 2), fill=PALETTE["outline"])
        draw.line((27, ly + 1, 29, ly + 1), fill=LEG)
        draw.rectangle((30, ly - 1, 31, ly + 3), fill=PALETTE["outline"])
        draw.point((30, ly + 1), fill=FOOT)
    if frame >= 4:
        draw.point((12, 14), fill=(120, 124, 150, 255))
        draw.point((14, 12), fill=(90, 94, 120, 200))


def draw_robot(mode="idle", emotion="normal", frame=0):
    image = new_image()
    draw = ImageDraw.Draw(image)
    p = pose(mode, emotion, frame)
    if p["lying"]:
        draw_lying(draw, frame)
        return image
    draw_legs(draw, p)
    draw_body(draw, p, emotion, frame)
    return image


def generate():
    output = SPRITES / "player"
    specs = {
        "phyp1_idle.png": ("idle", "normal", 8),
        "phyp1_walk.png": ("walk", "normal", 8),
        "phyp1_jump.png": ("jump", "jump", 4),
        "phyp1_fall.png": ("fall", "normal", 2),
        "phyp1_land.png": ("land", "normal", 3),
        "phyp1_hit.png": ("hit", "hit", 4),
        "phyp1_death.png": ("death", "death", 6),
        "phyp1_normal.png": ("emotion", "normal", 4),
        "phyp1_alert.png": ("emotion", "alert", 4),
        "phyp1_danger.png": ("emotion", "danger", 4),
        "phyp1_confused.png": ("emotion", "confused", 4),
        "phyp1_success.png": ("emotion", "success", 4),
        "phyp1_processing.png": ("emotion", "processing", 4),
    }
    for filename, (mode, emotion, count) in specs.items():
        frames = [draw_robot(mode, emotion, frame) for frame in range(count)]
        save_sheet(frames, output / filename)
        print("player", filename, count)


if __name__ == "__main__":
    generate()