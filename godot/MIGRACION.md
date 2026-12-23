# Guía de migración Phaser 3 → Godot 4

## Objetivo

Convertir Phy-P1 en una aplicación de escritorio sin reescribir la lógica educativa. La versión web queda intacta en la raíz del repositorio y el proyecto Godot vive en `godot/`.

## Equivalencias

| Phaser 3 / TypeScript | Godot 4 / GDScript |
|-----------------------|--------------------|
| `Phaser.Game` y `Scene` | Árbol de escenas `.tscn` con nodos `Node2D` o `Control` |
| `Arcade.Sprite` / `Body` | `CharacterBody2D` + `CollisionShape2D` |
| `StaticGroup` de plataformas | `StaticBody2D` por tile |
| Plataformas móviles | `AnimatableBody2D` con `sync_to_physics` |
| Zonas de overlap | `Area2D` con `overlaps_body` |
| `Graphics` | `_draw()` de `CanvasItem` (`draw_rect`, `draw_line`, `draw_circle`...) |
| Spritesheet y animaciones | `SpriteFrames` con `AtlasTexture` por frame |
| `tweens` | `Tween` y `create_tween()` |
| `time.delayedCall` | `SceneTreeTimer` (`get_tree().create_timer`) |
| `localStorage` | JSON en `user://` |
| EventBus singleton | Autoload `EventBus` |
| `SceneManager` | Autoload `SceneManager` con `change_scene_to_file` |
| Texto y paneles | `Label`, `LineEdit`, `Panel`, `Control` |
| Build de Vite | Export presets de Godot |

## Qué se conservó

- **Motor matemático**: lexer, parser, evaluador, feedback y normalización de notación. No usa `eval()` ni `Expression` con código dinámico.
- **Niveles data-driven**: `magic_hill` y `test_level` conservan plataformas, obstáculos, checkpoints, disparadores y terminales.
- **Loop de juego**: explorar, resolver en la terminal, ver la trayectoria, invocar el dron y avanzar.
- **HUD y sistemas**: HP, energía, emociones, estrellas, tokens, tutorial, pausa y autoguardado.
- **Cinemáticas**: activación del sombrero y escape final.

## Diferencias conocidas

- **Audio**: la versión web solo tenía el framework de `AudioManager`, sin archivos de audio. En Godot queda el mismo esqueleto con `AudioStreamPlayer`.
- **Física**: se usa CharacterBody2D con movimiento y colisiones equivalentes, no una copia exacta de Arcade Physics. La gravedad es 800 px/s² y el salto 420 px/s.
- **Cámara**: el seguimiento usa `position_smoothing` de `Camera2D` y sacudida por `offset`.
- **Renderizado**: los gráficos vectoriales de Phaser se redibujan con `_draw()`. La apariencia es equivalente, no píxel a píxel.
- **Guardado**: no se importan partidas del navegador. Para migrar una partida habría que exportar el JSON de `localStorage` y copiarlo a la ruta de `user://`.
- **Entrada**: la terminal usa `LineEdit` con filtrado de caracteres; se mantienen las mismas teclas de juego.

## Dirección de arte por capas

El escenario ya no depende solo de polígonos procedurales. `scripts/scenes/layered_stage.gd` compone siete capas de parallax y `stage_foreground.gd` añade niebla y vegetación frontal. `stage_dressing.gd` coloca props en tres profundidades (`back`, `game`, `front`) usando los datos de cada nivel.

El robot conserva su diseño original (rectángulo alto, pantalla negra, dos barras-ojo y piernas) redibujado en 32x32. `player.gd` carga frames como `CanvasTexture` con su normal map, de modo que la iluminación 2D y los brillos respetan cada pose. Las reacciones y emociones se reproducen en un `AnimatedSprite2D` independiente del movimiento.

Dron, enemigos y jefe usan el mismo pipeline (`SpriteAssets.build_sprite_frames`). El dron tiene una máquina de estados con animaciones de llegada, enganche, transporte, liberación y retirada. Los enemigos son un tipo nuevo de la versión de escritorio: `enemy.gd` patrulla y la escena aplica daño por contacto con el mismo enfriamiento que los pinchos.

## Validación realizada

```bash
# Pruebas del motor y assets (445 comprobaciones)
godot --headless --path godot -s tests/run_tests.gd

# Escenas principales
godot --headless --path godot res://scenes/magic_hill.tscn --quit-after 5
godot --headless --path godot res://scenes/game.tscn --quit-after 5
godot --headless --path godot res://scenes/preload.tscn --quit-after 8

# Exportación: el preset es válido; faltan plantillas para producir el binario.
godot --headless --path godot --export-release "Linux/X11" /tmp/PhyP1.x86_64
```

## Próximos pasos

1. Instalar las plantillas de exportación y generar los binarios de escritorio.
2. Añadir assets de audio y conectarlos a `AudioManager`.
3. Probar con mando y ajustar el mapa de entrada si hace falta.
4. Migrar el guardado web a `user://` si se quiere conservar el progreso de los jugadores del navegador.