#!/usr/bin/env python3
"""Marca los normal maps importados por Godot como texturas de normales.

Se ejecuta despues de que Godot genere los .import iniciales:
    python3 godot/tools/configure_normal_imports.py
    godot --headless --path godot --editor --quit
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NORMALS = ROOT / "assets" / "normals"


def main():
    count = 0
    for import_file in NORMALS.rglob("*.png.import"):
        text = import_file.read_text()
        if "compress/normal_map=0" in text:
            text = text.replace("compress/normal_map=0", "compress/normal_map=1")
        if "process/normal_map_invert_y=true" in text:
            text = text.replace("process/normal_map_invert_y=true", "process/normal_map_invert_y=false")
        import_file.write_text(text)
        count += 1
    print("Normal maps configurados:", count)


if __name__ == "__main__":
    main()