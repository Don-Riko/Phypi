#!/usr/bin/env python3
"""Regenera todos los assets de pixel art de la demo.

Uso:
    python3 godot/tools/generate_assets.py
"""
from generate_character_assets import generate as generate_characters
from generate_player_assets import generate as generate_player
from generate_stage_assets import generate as generate_stage


if __name__ == "__main__":
    generate_player()
    generate_characters()
    generate_stage()
    print("Assets generados en godot/assets/sprites")