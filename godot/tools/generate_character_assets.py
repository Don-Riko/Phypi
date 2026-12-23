"""Genera dron aliado, enemigos y jefe final con el mismo lenguaje visual.

Todos los personajes comparten paleta, contorno y barras luminosas como ojos:
- Dron-X1 (aliado): cuerpo ancho, ojos verdes, turbinas y garra de enganche.
- Enemigos: wisp flotante y crawler terrestre con una barra roja.
- Mago (jefe): tunica, sombrero y baston con gema.
"""
from PIL import ImageDraw

from asset_lib import PALETTE, SPRITES, new_image, poly, outline_rect, outline_poly, save_sheet

OUTLINE = PALETTE["outline"]

# Dron
DRONE_BODY = (58, 62, 98, 255)
DRONE_LIGHT = (96, 102, 150, 255)
DRONE_DARK = (38, 40, 70, 255)
METAL = (160, 170, 210, 255)
FACE = (6, 10, 22, 255)
EYE = (60, 255, 120, 255)
EYE_DIM = (30, 140, 70, 255)
FLAME = [(255, 96, 0), (255, 140, 0), (255, 190, 0), (255, 230, 90)]
CABLE = (140, 146, 180, 255)
CLAW = (190, 198, 230, 255)

# Enemigos
WISP = (150, 70, 220, 255)
WISP_DARK = (70, 30, 120, 255)
WISP_LIGHT = (200, 140, 255, 255)
RED_EYE = (255, 70, 80, 255)
RED_GLOW = (255, 190, 190, 255)
ROCK = (62, 66, 104, 255)
ROCK_LIGHT = (96, 102, 150, 255)
ROCK_DARK = (40, 42, 72, 255)

# Mago
ROBE = (84, 36, 160, 255)
ROBE_LIGHT = (118, 62, 200, 255)
HAT = (130, 64, 210, 255)
HAT_DARK = (110, 50, 190, 255)
GOLD = (255, 196, 54, 255)
SHADOW_FACE = (16, 10, 30, 255)
STAFF = (120, 84, 40, 255)
GEM = (80, 220, 255, 255)
GEM_LIGHT = (200, 250, 255, 255)
SKIN = (230, 220, 240, 255)


# ──────────────────────────── Dron ────────────────────────────

def drone_params(anim, frame):
    """dy, longitud de llama, parpadeo, longitud del cable, apertura de garra, ojos encendidos."""
    f = frame % 4
    if anim == "arrive":
        return (-3, -2, -1, 0)[f], (8, 7, 6, 5)[f], False, 0, 0, True
    if anim == "hover":
        return (0, 1, 1, 0)[f], (4, 5, 4, 5)[f], f == 3, 0, 0, True
    if anim == "hook":
        return 0, (4, 5, 4, 5)[f], False, (0, 3, 6, 8)[f], (0, 1, 2, 3)[f], True
    if anim == "carry":
        return (0, 0, 1, 1)[f], (7, 8, 7, 8)[f], False, 8, 0, True
    if anim == "release":
        return 0, (5, 5, 4, 4)[f], False, (8, 7, 4, 1)[f], (3, 3, 1, 0)[f], True
    if anim == "leave":
        return (0, -1, -2, -3)[f], (8, 9, 8, 9)[f], f == 3, 0, 0, f < 3
    return 0, 4, False, 0, 0, True


def draw_drone(anim, frame):
    image = new_image(48, 40)
    d = ImageDraw.Draw(image)
    dy, flame, blink, cable, claw_open, eyes_on = drone_params(anim, frame)
    top = 6 + dy
    bottom = top + 13

    # Turbinas y llamas (detras del cuerpo).
    for hx in (0, 40):
        outline_rect(d, hx, top + 7, hx + 7, top + 16, DRONE_DARK)
        d.rectangle((hx + 2, top + 9, hx + 5, top + 10), fill=METAL)
        fy = top + 17
        for i in range(flame):
            color = FLAME[min(3, (i + frame) % 4)] + (max(90, 255 - i * 18),)
            shrink = min(1, i // 3)
            d.rectangle((hx + 2 + shrink, fy + i, hx + 5 - shrink, fy + i), fill=color)

    # Cuerpo.
    outline_rect(d, 4, top, 43, bottom, DRONE_BODY)
    d.line((5, top + 1, 42, top + 1), fill=DRONE_LIGHT)
    d.line((5, bottom - 1, 42, bottom - 1), fill=DRONE_DARK)
    d.line((8, top + 3, 8, bottom - 3), fill=DRONE_DARK)
    d.line((39, top + 3, 39, bottom - 3), fill=DRONE_DARK)

    # Rostro con ojos verdes.
    outline_rect(d, 14, top + 3, 33, bottom - 3, FACE)
    eye = EYE if eyes_on else EYE_DIM
    if blink:
        d.rectangle((18, top + 7, 21, top + 7), fill=eye)
        d.rectangle((26, top + 7, 29, top + 7), fill=eye)
    else:
        d.rectangle((18, top + 5, 21, top + 8), fill=eye)
        d.rectangle((26, top + 5, 29, top + 8), fill=eye)
        d.point((18, top + 5), fill=(220, 255, 230, 255))
        d.point((26, top + 5), fill=(220, 255, 230, 255))

    # Sensor superior.
    d.rectangle((22, top - 2, 25, top - 1), fill=DRONE_DARK)
    d.point((23, top - 2), fill=EYE if frame % 2 == 0 else EYE_DIM)

    # Cabrestante, cable y garra.
    hub_y = bottom + 1
    d.rectangle((20, hub_y, 27, hub_y + 2), fill=DRONE_DARK)
    d.point((23, hub_y + 1), fill=METAL)
    cable_top = hub_y + 3
    cable_bottom = cable_top + cable
    if cable > 0:
        d.rectangle((23, cable_top, 24, cable_bottom), fill=CABLE)
    claw_y = cable_bottom
    d.rectangle((21, claw_y, 26, claw_y + 1), fill=DRONE_DARK)
    for side in (-1, 1):
        px = 23 + side * (1 + claw_open)
        if side < 0:
            px -= 1
        d.rectangle((px, claw_y + 2, px + 1, claw_y + 5), fill=CLAW)
        tip_x = px + 1 if side < 0 else px
        d.point((tip_x + side * -1, claw_y + 5), fill=CLAW)
    return image


# ────────────────────────── Enemigos ──────────────────────────

def draw_wisp(frame):
    image = new_image(32, 32)
    d = ImageDraw.Draw(image)
    bob = (0, -1, -1, 0)[frame % 4]
    d.ellipse((8, 6 + bob, 23, 20 + bob), fill=WISP_DARK)
    d.ellipse((9, 7 + bob, 22, 19 + bob), fill=WISP)
    d.ellipse((11, 9 + bob, 15, 12 + bob), fill=WISP_LIGHT)
    # Barra-ojo unica.
    d.rectangle((12, 13 + bob, 19, 14 + bob), fill=RED_EYE)
    glow_x = 13 + (frame % 4) * 2
    d.point((glow_x, 13 + bob), fill=RED_GLOW)
    # Colas de energia.
    for i, tx in enumerate((10, 15, 20)):
        length = (6, 8, 5, 7)[(frame + i) % 4]
        for j in range(length):
            alpha = max(60, 220 - j * 28)
            d.point((tx + (j // 3) * (1 if i != 1 else 0), 21 + bob + j), fill=WISP_DARK[:3] + (alpha,))
    # Chispas.
    for sx, sy in ((5, 10 + bob), (26, 15 + bob), (16, 3 + bob)):
        if (sx + frame) % 2 == 0:
            d.point((sx, sy), fill=WISP_LIGHT)
    return image


def draw_crawler(frame):
    image = new_image(32, 32)
    d = ImageDraw.Draw(image)
    # Patas.
    for i, lx in enumerate((6, 11, 18, 23)):
        dx = (0, 1, 0, -1)[(frame + i) % 4]
        d.rectangle((lx + dx, 25, lx + dx + 1, 28), fill=OUTLINE)
        d.point((lx + dx, 26), fill=ROCK_LIGHT)
        d.rectangle((lx + dx - 1, 28, lx + dx + 2, 28), fill=OUTLINE)
    # Cuerpo rocoso.
    outline_rect(d, 4, 14, 27, 24, ROCK)
    d.line((5, 15, 26, 15), fill=ROCK_LIGHT)
    d.line((5, 23, 26, 23), fill=ROCK_DARK)
    for x, y in ((8, 19), (14, 21), (20, 19)):
        d.rectangle((x, y, x + 1, y + 1), fill=ROCK_DARK)
    # Puas con punta roja.
    for sx in (7, 14, 21):
        poly(d, [(sx, 14), (sx + 3, 9), (sx + 6, 14)], METAL, OUTLINE)
        d.point((sx + 3, 10), fill=RED_EYE)
    # Barra-ojo roja al frente (mira a la derecha).
    d.rectangle((20, 17, 25, 18), fill=RED_EYE)
    d.point((21 + (frame % 4), 17), fill=RED_GLOW)
    return image


# ───────────────────────────── Mago ───────────────────────────

def draw_wizard(anim, frame):
    image = new_image(32, 48)
    d = ImageDraw.Draw(image)
    f = frame % 4
    sway = (0, 1, 0, -1)[f]
    casting = anim == "cast"
    staff_top = 8 if not casting else (6, 4, 2, 2)[f]

    # Baston detras del cuerpo.
    d.rectangle((26, staff_top + 4, 27, 46), fill=STAFF)
    gem_r = (2, 3, 3, 2)[f] if not casting else (3, 4, 4, 3)[f]
    gem_y = staff_top + 2
    if casting:
        d.ellipse((26 - gem_r - 1, gem_y - gem_r - 1, 27 + gem_r + 1, gem_y + gem_r + 1), fill=GEM[:3] + (60,))
    d.ellipse((26 - gem_r, gem_y - gem_r, 27 + gem_r, gem_y + gem_r), fill=GEM)
    d.point((26, gem_y - 1), fill=GEM_LIGHT)

    # Tunica.
    outline_poly(d, [(11, 20), (20, 20), (24 + sway, 46), (7 + sway, 46)], ROBE)
    d.line((12, 22, 9 + sway, 44), fill=ROBE_LIGHT)
    d.rectangle((10, 30, 21, 31), fill=GOLD)

    # Brazos y manos.
    if casting:
        outline_rect(d, 5, 15, 9, 23, ROBE)
        d.rectangle((6, 13, 8, 14), fill=SKIN)
        outline_rect(d, 22, 12 - (f % 2), 26, 20, ROBE)
        d.rectangle((25, 10 - (f % 2), 27, 11 - (f % 2)), fill=SKIN)
        for sx, sy in ((23, staff_top - 3), (30, staff_top + 1), (22, staff_top + 5)):
            if (sx + f) % 2 == 0:
                d.point((sx, sy), fill=GEM_LIGHT)
    else:
        outline_rect(d, 7, 22, 10, 32, ROBE)
        d.rectangle((8, 33, 9, 34), fill=SKIN)
        outline_rect(d, 21, 22, 24, 30, ROBE)
        d.rectangle((25, 28, 27, 29), fill=SKIN)

    # Rostro en sombra con barras rojas.
    outline_rect(d, 11, 13, 20, 20, SHADOW_FACE)
    eye_top = 15 if not casting else 14
    eye_bottom = 17 if not casting else 18
    d.rectangle((13, eye_top, 14, eye_bottom), fill=RED_EYE)
    d.rectangle((17, eye_top, 18, eye_bottom), fill=RED_EYE)
    if casting and f % 2 == 0:
        d.point((12, eye_top), fill=RED_GLOW)
        d.point((19, eye_top), fill=RED_GLOW)

    # Sombrero.
    outline_rect(d, 6, 12, 25, 13, HAT_DARK)
    outline_poly(d, [(16, 0), (10, 12), (22, 12)], HAT)
    d.rectangle((11, 10, 21, 11), fill=GOLD)
    d.point((15, 6), fill=(255, 255, 255, 255))
    return image


def generate():
    drone_dir = SPRITES / "drone"
    for anim in ("arrive", "hover", "hook", "carry", "release", "leave"):
        save_sheet([draw_drone(anim, i) for i in range(4)], drone_dir / f"drone_{anim}.png")
        print("drone", anim, 4)

    enemies_dir = SPRITES / "enemies"
    save_sheet([draw_wisp(i) for i in range(4)], enemies_dir / "wisp_idle.png")
    save_sheet([draw_crawler(i) for i in range(4)], enemies_dir / "crawler_walk.png")
    print("enemies", "wisp_idle, crawler_walk", 4)

    boss_dir = SPRITES / "boss"
    for anim in ("idle", "cast"):
        save_sheet([draw_wizard(anim, i) for i in range(4)], boss_dir / f"wizard_{anim}.png")
        print("boss", anim, 4)


if __name__ == "__main__":
    generate()