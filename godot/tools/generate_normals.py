#!/usr/bin/env python3
"""Genera normal maps con Sprite Fusion Sprite Normals.

El CLI se compila desde https://github.com/Hugo-Dz/spritefusion-sprite-normals
cuando el plugin de Godot no expone la generacion de normales.

Uso:
    SPRITEFUSION_NORMALS=/ruta/al/binario python3 godot/tools/generate_normals.py
"""
import os
from pathlib import Path
import subprocess

from asset_lib import SPRITES, NORMALS

CLI = Path(os.environ.get(
    "SPRITEFUSION_NORMALS",
    "/tmp/spritefusion-sprite-normals/target/release/spritefusion-sprite-normals",
))


def main():
    if not CLI.exists():
        raise SystemExit(
            "No se encontro spritefusion-sprite-normals. "
            "Compilalo o define SPRITEFUSION_NORMALS con la ruta al binario."
        )
    sources = []
    for folder in ("player", "world", "objects", "stage"):
        sources.extend((SPRITES / folder).glob("*.png"))
    for source in sorted(sources):
        relative = source.relative_to(SPRITES)
        target = NORMALS / relative.parent / (source.stem + "_n.png")
        target.parent.mkdir(parents=True, exist_ok=True)
        command = [str(CLI), str(source), "-o", str(target), "--force"]
        if relative.parts[0] == "player":
            command += ["--frame-size", "32x32"]
        subprocess.run(command, check=True, stdout=subprocess.DEVNULL)
        # Los atlas de animacion generan metadatos que no necesita Godot.
        for suffix in (".color.png", ".frames.json"):
            sidecar = target.with_name(target.stem + suffix)
            if sidecar.exists():
                sidecar.unlink()
        print("normal", relative)


if __name__ == "__main__":
    main()