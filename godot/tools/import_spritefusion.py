#!/usr/bin/env python3
"""Importa una imagen o animacion generada con el plugin de Sprite Fusion.

El plugin guarda sus resultados en godot/spritefusion/generated/. Esta
herramienta los coloca en assets/sprites/<carpeta>/<nombre>.png con el
tamano de frame que espera el juego, para que las normales y las
animaciones sigan funcionando sin tocar codigo.

Uso:
    python3 godot/tools/import_spritefusion.py <generado.png> <carpeta>/<nombre> [--frames N]

Ejemplos:
    # Hoja de 8 frames del plugin -> idle del jugador (8 frames de 32x32)
    python3 godot/tools/import_spritefusion.py \
        godot/spritefusion/generated/robot_idle_spritesheet_1700000000.png player/phyp1_idle

    # Hoja de 8 frames -> salto del jugador (4 frames): se toman 4 frames equiespaciados
    python3 godot/tools/import_spritefusion.py \
        godot/spritefusion/generated/robot_jump_spritesheet_1700000000.png player/phyp1_jump --frames 4

Despues ejecuta generate_normals.py y configure_normal_imports.py.
"""
import argparse
from pathlib import Path

from PIL import Image

from asset_lib import SPRITES

FRAME_SIZES = {
    "player": (32, 32),
    "drone": (48, 40),
    "enemies": (32, 32),
    "boss": (32, 48),
}

EXPECTED_FRAMES = {
    "player/phyp1_idle": 8, "player/phyp1_walk": 8, "player/phyp1_jump": 4,
    "player/phyp1_fall": 2, "player/phyp1_land": 3, "player/phyp1_hit": 4,
    "player/phyp1_death": 6, "player/phyp1_normal": 4, "player/phyp1_alert": 4,
    "player/phyp1_danger": 4, "player/phyp1_confused": 4, "player/phyp1_success": 4,
    "player/phyp1_processing": 4,
    "drone/drone_arrive": 4, "drone/drone_hover": 4, "drone/drone_hook": 4,
    "drone/drone_carry": 4, "drone/drone_release": 4, "drone/drone_leave": 4,
    "enemies/wisp_idle": 4, "enemies/crawler_walk": 4,
    "boss/wizard_idle": 4, "boss/wizard_cast": 4,
}


def split_frames(image, frame_size):
    width, height = frame_size
    if image.height != height or image.width % width != 0:
        raise SystemExit(
            f"La imagen mide {image.width}x{image.height}; se esperaban frames de {width}x{height}. "
            "Genera el sprite con ese tamano o redimensiona con un escalado entero."
        )
    return [image.crop((i * width, 0, (i + 1) * width, height)) for i in range(image.width // width)]


def resample(frames, count):
    if len(frames) == count:
        return frames
    if len(frames) < count:
        return [frames[int(i * len(frames) / count)] for i in range(count)]
    step = len(frames) / count
    return [frames[int(i * step)] for i in range(count)]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("source", help="PNG generado por Sprite Fusion")
    parser.add_argument("target", help="<carpeta>/<nombre> dentro de assets/sprites, sin extension")
    parser.add_argument("--frames", type=int, help="Numero de frames del destino (por defecto, el esperado por el juego)")
    args = parser.parse_args()

    folder, name = args.target.split("/", 1)
    if folder not in FRAME_SIZES and folder not in ("objects", "world", "stage"):
        raise SystemExit(f"Carpeta desconocida: {folder}")

    image = Image.open(args.source).convert("RGBA")
    destination = SPRITES / folder / f"{name}.png"
    destination.parent.mkdir(parents=True, exist_ok=True)

    if folder in FRAME_SIZES:
        frame_size = FRAME_SIZES[folder]
        frames = split_frames(image, frame_size)
        count = args.frames or EXPECTED_FRAMES.get(args.target, len(frames))
        frames = resample(frames, count)
        sheet = Image.new("RGBA", (frame_size[0] * count, frame_size[1]), (0, 0, 0, 0))
        for index, frame in enumerate(frames):
            sheet.paste(frame, (index * frame_size[0], 0))
        sheet.save(destination)
        print(f"{destination.relative_to(SPRITES.parent.parent)}: {count} frames de {frame_size[0]}x{frame_size[1]}")
    else:
        image.save(destination)
        print(f"{destination.relative_to(SPRITES.parent.parent)}: {image.width}x{image.height}")

    print("Ahora ejecuta:")
    print("  python3 godot/tools/generate_normals.py")
    print("  python3 godot/tools/configure_normal_imports.py")
    print("  godot --headless --path godot --editor --quit")


if __name__ == "__main__":
    main()