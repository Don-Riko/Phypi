"""Genera el robot caricaturesco y sus animaciones en pixel art 32x32."""
from PIL import ImageDraw

from asset_lib import PALETTE, SPRITES, new_image, rect, poly, outline_rect, outline_poly, save_sheet

EMOTION_COLORS = {
    "normal": PALETTE["cyan"],
    "alert": PALETTE["yellow"],
    "danger": PALETTE["red"],
    "confused": PALETTE["orange"],
    "success": PALETTE["green"],
    "processing": PALETTE["blue"],
    "hit": PALETTE["red"],
    "death": PALETTE["red"],
    "jump": PALETTE["cyan"],
    "land": PALETTE["cyan"],
}


def _face(draw, hx, hy, emotion, frame):
    eye_y = hy + 8
    left = (9 + hx, eye_y)
    right = (18 + hx, eye_y)
    white = PALETTE["white"]
    pupil = PALETTE["pupil"]

    def eye(x, y, w=5, h=6, px=0, py=0):
        outline_rect(draw, x, y, x + w, y + h, white)
        draw.rectangle((x + 2 + px, y + 2 + py, x + 3 + px, y + 4 + py), fill=pupil)
        draw.point((x + 2 + px, y + 2 + py), fill=PALETTE["white"])

    def closed(x, y, happy=False):
        if happy:
            draw.arc((x, y + 1, x + 5, y + 7), 200, 340, fill=white)
            draw.line((x + 1, y + 5, x + 4, y + 5), fill=white)
        else:
            draw.line((x, y + 3, x + 5, y + 3), fill=white)

    if emotion == "normal":
        if frame in (5, 6):
            closed(left[0], left[1])
            closed(right[0], right[1])
        else:
            eye(left[0], left[1], px=1 if frame in (1, 2) else 0)
            eye(right[0], right[1], px=1 if frame in (1, 2) else 0)
    elif emotion == "alert":
        eye(left[0], left[1] - 1, 5, 7)
        eye(right[0], right[1] - 1, 5, 7)
        draw.line((left[0], left[1] - 2, left[0] + 5, left[1] - 2), fill=PALETTE["yellow"])
        draw.line((right[0], right[1] - 2, right[0] + 5, right[1] - 2), fill=PALETTE["yellow"])
    elif emotion == "danger":
        for x, _ in (left, right):
            draw.line((x, eye_y, x + 5, eye_y + 6), fill=PALETTE["red"])
            draw.line((x + 5, eye_y, x, eye_y + 6), fill=PALETTE["red"])
    elif emotion == "confused":
        eye(left[0], left[1], 5, 6)
        draw.line((right[0], right[1] + 1, right[0] + 5, right[1] + 1), fill=white)
        draw.line((right[0] + 1, right[1] + 4, right[0] + 4, right[1] + 4), fill=white)
        draw.line((left[0], left[1] - 2, left[0] + 4, left[1] - 3), fill=PALETTE["orange"])
        draw.line((right[0], right[1] - 3, right[0] + 5, right[1] - 2), fill=PALETTE["orange"])
    elif emotion == "success":
        closed(left[0], left[1], True)
        closed(right[0], right[1], True)
        draw.rectangle((left[0] - 1, left[1] + 7, left[0] + 1, left[1] + 8), fill=PALETTE["pink"])
        draw.rectangle((right[0] + 4, right[1] + 7, right[0] + 6, right[1] + 8), fill=PALETTE["pink"])
    elif emotion == "processing":
        color = PALETTE["blue"] if frame % 2 == 0 else PALETTE["cyan"]
        eye(left[0], left[1], 5, 6)
        eye(right[0], right[1], 5, 6)
        for i in range(3):
            if i == frame % 3:
                draw.rectangle((14 + i * 2, hy + 17, 15 + i * 2, hy + 18), fill=color)
    elif emotion in ("hit", "death"):
        for x, _ in (left, right):
            draw.line((x, eye_y, x + 5, eye_y + 6), fill=PALETTE["red"])
            draw.line((x + 5, eye_y, x, eye_y + 6), fill=PALETTE["red"])
    elif emotion == "jump":
        eye(left[0], left[1] - 1, 5, 6, py=-1)
        eye(right[0], right[1] - 1, 5, 6, py=-1)
    else:
        eye(left[0], left[1])
        eye(right[0], right[1])

    mouth_y = hy + 15
    if emotion == "success":
        draw.arc((12 + hx, mouth_y - 3, 20 + hx, mouth_y + 4), 0, 180, fill=white)
    elif emotion == "danger":
        draw.line((13 + hx, mouth_y, 15 + hx, mouth_y + 1, 17 + hx, mouth_y, 19 + hx, mouth_y + 1), fill=PALETTE["red"])
    elif emotion == "confused":
        draw.line((13 + hx, mouth_y + 1, 16 + hx, mouth_y - 1, 19 + hx, mouth_y + 1), fill=PALETTE["orange"])
    elif emotion == "alert":
        draw.ellipse((14 + hx, mouth_y - 1, 18 + hx, mouth_y + 3), outline=white)
    elif emotion == "hit":
        draw.line((13 + hx, mouth_y + 1, 15 + hx, mouth_y - 1, 17 + hx, mouth_y + 1, 19 + hx, mouth_y - 1), fill=PALETTE["red"])
    elif emotion == "death":
        draw.line((13 + hx, mouth_y + 1, 19 + hx, mouth_y + 1), fill=PALETTE["red"])
    elif emotion == "processing":
        draw.line((14 + hx, mouth_y + 1, 18 + hx, mouth_y + 1), fill=PALETTE["blue"])
    else:
        draw.line((14 + hx, mouth_y, 18 + hx, mouth_y), fill=white)


def draw_robot(mode="idle", emotion="normal", frame=0):
    image = new_image()
    draw = ImageDraw.Draw(image)
    bob = 0
    oy = 0
    ox = 0
    arm_left = 0
    arm_right = 0
    leg_left = 0
    leg_right = 0
    lift_left = 0
    lift_right = 0
    crouch = 0

    if mode == "idle":
        bob = (0, 0, 1, 1, 0, 0, 1, 1)[frame % 8]
        arm_left = 1 if frame in (2, 3) else 0
        arm_right = 1 if frame in (6, 7) else 0
    elif mode == "walk":
        bob = (0, -1, 0, 1, 0, -1, 0, 1)[frame % 8]
        offsets = (-3, -2, 0, 2, 3, 2, 0, -2)
        leg_left = offsets[frame % 8]
        leg_right = -offsets[frame % 8]
        arm_left = -leg_right // 2
        arm_right = -leg_left // 2
        lift_left = 1 if frame in (1, 2) else 0
        lift_right = 1 if frame in (5, 6) else 0
    elif mode == "jump":
        if frame == 0:
            crouch = 2
            arm_left = 1
            arm_right = 1
        elif frame == 1:
            oy = -1
            arm_left = -3
            arm_right = -3
        elif frame == 2:
            oy = -2
            arm_left = -4
            arm_right = -4
            leg_left = -1
            leg_right = 1
        else:
            oy = -1
            arm_left = -2
            arm_right = -2
            leg_left = -2
            leg_right = 2
    elif mode == "fall":
        oy = -1 if frame == 0 else 0
        arm_left = -3 if frame == 0 else -1
        arm_right = -3 if frame == 0 else -1
        leg_left = -1
        leg_right = 1
    elif mode == "land":
        oy = (2, 1, 0)[frame % 3]
        crouch = 2 if frame == 0 else 1 if frame == 1 else 0
        arm_left = 2
        arm_right = 2
        leg_left = -1
        leg_right = 1
    elif mode == "hit":
        ox = (-2, 2, -1, 1)[frame % 4]
        oy = 1
        arm_left = 2
        arm_right = -2
    elif mode == "death":
        oy = min(frame, 3)
        crouch = 2
        arm_left = 2
        arm_right = 2
        leg_left = -2
        leg_right = 2
    else:  # emotion sheet
        bob = (0, 0, 1, 1)[frame % 4]
        if emotion == "alert":
            arm_left = -3 if frame % 2 == 0 else -1
            arm_right = -3 if frame % 2 == 0 else -1
        elif emotion == "success":
            oy = -1 if frame in (1, 2) else 0
            arm_left = -3
            arm_right = -3
        elif emotion == "danger":
            ox = (-1, 1, -1, 1)[frame % 4]
        elif emotion == "confused":
            ox = (-1, 0, 1, 0)[frame % 4]
            arm_right = -2
        elif emotion == "processing":
            arm_right = -2 if frame % 2 == 0 else 0

    hx = 4 + ox + (1 if emotion == "confused" and frame % 2 == 0 else 0)
    hy = max(2, 3 + bob + oy + crouch)
    torso_top = min(24, 20 + bob + oy + crouch)
    torso_bottom = min(26, 26 + bob + oy + crouch)
    if mode == "land":
        torso_bottom = min(26, torso_bottom + 1)
    feet_y = 29
    if mode in ("jump", "fall"):
        feet_y = 27 if frame >= 2 and mode == "jump" else 28
    if mode == "death":
        feet_y = 30
    feet_y = min(30, feet_y)

    accent = EMOTION_COLORS.get(emotion, PALETTE["cyan"])

    # Antena con movimiento de resorte.
    antenna_x = 16 + ox
    antenna_top = max(0, hy - 3)
    draw.line((antenna_x, hy, antenna_x, antenna_top + 1), fill=PALETTE["outline"])
    draw.rectangle((antenna_x - 1, antenna_top, antenna_x + 1, antenna_top + 2), fill=accent)
    if emotion in ("success", "alert") and frame % 2 == 0:
        draw.point((antenna_x - 2, antenna_top), fill=PALETTE["yellow"])
        draw.point((antenna_x + 2, antenna_top), fill=PALETTE["yellow"])

    # Brazos detras de la cabeza.
    outline_rect(draw, 4 + ox, torso_top + 1 + arm_left, 7 + ox, torso_top + 7 + arm_left, PALETTE["body_dark"])
    outline_rect(draw, 24 + ox, torso_top + 1 + arm_right, 27 + ox, torso_top + 7 + arm_right, PALETTE["body_dark"])
    draw.rectangle((4 + ox, torso_top + 6 + arm_left, 7 + ox, torso_top + 7 + arm_left), fill=PALETTE["metal"])
    draw.rectangle((24 + ox, torso_top + 6 + arm_right, 27 + ox, torso_top + 7 + arm_right), fill=PALETTE["metal"])

    # Piernas y botas.
    left_x = 9 + leg_left + ox
    right_x = 18 + leg_right + ox
    outline_rect(draw, left_x, torso_bottom + 1, left_x + 3, feet_y - lift_left, PALETTE["body_dark"])
    outline_rect(draw, right_x, torso_bottom + 1, right_x + 3, feet_y - lift_right, PALETTE["body_dark"])
    outline_rect(draw, left_x - 1, feet_y - lift_left, left_x + 4, feet_y + 1 - lift_left, PALETTE["metal"])
    outline_rect(draw, right_x - 1, feet_y - lift_right, right_x + 4, feet_y + 1 - lift_right, PALETTE["metal"])

    # Torso pequeno: cabeza grande = proporcion caricaturesca.
    outline_rect(draw, 9 + ox, torso_top, 22 + ox, torso_bottom, PALETTE["body"])
    draw.rectangle((11 + ox, torso_top + 2, 20 + ox, torso_top + 4), fill=PALETTE["body_dark"])
    draw.rectangle((14 + ox, torso_top + 2, 17 + ox, torso_top + 4), fill=accent)
    draw.point((15 + ox, torso_top + 2), fill=PALETTE["white"])

    # Orejas/tornillos laterales.
    outline_rect(draw, hx - 2, hy + 8, hx + 1, hy + 15, PALETTE["body_dark"])
    outline_rect(draw, hx + 22, hy + 8, hx + 25, hy + 15, PALETTE["body_dark"])
    draw.point((hx, hy + 11), fill=PALETTE["metal"])
    draw.point((hx + 23, hy + 11), fill=PALETTE["metal"])

    # Cabeza grande con esquinas recortadas.
    outline_poly(draw, [
        (hx + 2, hy), (hx + 21, hy), (hx + 23, hy + 2),
        (hx + 23, hy + 17), (hx + 21, hy + 19),
        (hx + 2, hy + 19), (hx, hy + 17), (hx, hy + 2),
    ], PALETTE["body_light"])
    draw.line((hx + 3, hy + 2, hx + 20, hy + 2), fill=PALETTE["metal"])
    outline_rect(draw, hx + 4, hy + 5, hx + 19, hy + 17, PALETTE["face"])
    draw.line((hx + 5, hy + 6, hx + 18, hy + 6), fill=PALETTE["face_soft"])

    _face(draw, hx, hy, emotion, frame)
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