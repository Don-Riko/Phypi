# Phy-P1 en Godot 4 (escritorio)

Migración del juego a **Godot 4.2+** como aplicación de escritorio. La versión web en Phaser 3 sigue en la raíz del repositorio y no se elimina.

Validado con **Godot 4.8 stable** en Linux:

- 288 pruebas del motor matemático, la notación y los assets.
- Las escenas `boot`, `preload`, `game` y `magic_hill` se ejecutan en modo headless sin errores.
- Smoke test de terminal, diálogos, dron, HUD y cinemáticas.
- El preset de exportación `Linux/X11` se valida; la generación del ejecutable requiere instalar las plantillas de exportación.

## Requisitos

- Godot 4.2 o superior.
- Plantillas de exportación de Godot si se quieren generar ejecutables (`Editor > Manage Export Templates`).

En este equipo el binario está en:

```bash
/home/ricardoaguilar/Escritorio/Ricardo/JUEGOS/Godot_v4.8-stable_linux.x86_64
```

Puedes definir un alias para los comandos:

```bash
alias godot=/home/ricardoaguilar/Escritorio/Ricardo/JUEGOS/Godot_v4.8-stable_linux.x86_64
```

## Ejecutar

```bash
godot --path godot
```

Abrir en el editor:

```bash
godot --path godot --editor
```

Ejecutar una escena concreta:

```bash
godot --path godot res://scenes/magic_hill.tscn
godot --path godot res://scenes/game.tscn
```

## Pruebas

Motor matemático y notación (headless):

```bash
godot --headless --path godot -s tests/run_tests.gd
```

Comprobación rápida de escenas:

```bash
godot --headless --path godot res://scenes/magic_hill.tscn --quit-after 5
godot --headless --path godot res://scenes/game.tscn --quit-after 5
```

## Exportar a escritorio

Hay presets para Linux, Windows y macOS en `export_presets.cfg`. Los ejecutables se escriben en `godot/export/<plataforma>/`.

1. Abre el proyecto en el editor.
2. Instala las plantillas desde `Editor > Manage Export Templates`.
3. Usa `Project > Export`, elige el preset y pulsa `Export Project`.

También se puede exportar por línea de comandos:

```bash
godot --headless --path godot --export-release "Linux/X11" export/linux/PhyP1.x86_64
godot --headless --path godot --export-release "Windows Desktop" export/windows/PhyP1.exe
```

En macOS el preset no está marcado como ejecutable por defecto. Configura firma e identificador de paquete antes de distribuir.

## Assets por capas y animaciones

La dirección de arte usa pixel art 32x32 para el robot y un escenario dividido en capas:

- `sky`, `stars_far`, `clouds_far`: cielo, estrellas y nubes.
- `mountains_far`, `mountains_near`, `hills_near`: tres planos de profundidad.
- `ruins_silhouette`: ruinas y árboles del plano medio.
- `foreground_mist`, `foreground_grass`: niebla y vegetación delante del jugador.

Cada capa tiene un factor de parallax distinto. Los niveles también incluyen decoración `back`, `game` y `front` definida en `scripts/data/levels/*.gd`.

El robot caricaturesco tiene cabeza grande, ojos expresivos, antena, brazos cortos y animaciones:

- `idle` (8 frames), `walk` (8), `jump` (4), `fall` (2) y `land` (3).
- Reacciones `hit` (4) y `death` (6).
- Emociones `normal`, `alert`, `danger`, `confused`, `success` y `processing` (4 frames cada una).

### Regenerar assets

```bash
python3 godot/tools/generate_assets.py
```

Los normal maps se generan con Sprite Fusion Sprite Normals. El plugin instalado en Godot genera imágenes, pero no expone la generación de normales, así que se usa el CLI como respaldo autorizado:

```bash
# Compilar el CLI una sola vez si no existe.
git clone https://github.com/Hugo-Dz/spritefusion-sprite-normals.git /tmp/spritefusion-sprite-normals
cd /tmp/spritefusion-sprite-normals && cargo build --release --locked

# Generar normales y marcar su importación en Godot.
cd /home/ricardoaguilar/Escritorio/Ricardo/JUEGOS/Jueguito/Phypi
python3 godot/tools/generate_normals.py
python3 godot/tools/configure_normal_imports.py
godot --headless --path godot --editor --quit
```

Los sprites se guardan en `assets/sprites/` y las normales en `assets/normals/`. Las normales usan formato OpenGL y deben conservar `compress/normal_map=1` en sus `.import`.

## Controles

| Tecla | Acción |
|-------|--------|
| `A` / `D` o `←` / `→` | Mover |
| `W`, `↑` o `Espacio` | Saltar |
| `E` | Interactuar |
| `Enter` | Enviar expresión |
| `Tab` | Cerrar terminal |
| `Espacio` / `Enter` / `E` | Avanzar diálogo |
| `Esc` | Pausa |
| `R` / `Q` / `T` | Reiniciar, salir o tutorial (en pausa) |
| `1`-`6` | Emociones de depuración (sandbox) |

## Persistencia

El progreso se guarda en `user://phy-p1-save.json`, no en `LocalStorage`. En Linux suele estar en:

```text
~/.local/share/godot/app_userdata/Phy-P1: Dream Protocol/phy-p1-save.json
```

El formato conserva `version`, `completedLevels`, `stars`, `tokens`, `checkpoints`, `checkpointState`, `settings` y `stats` de la versión web.

## Estructura

```text
godot/
├── project.godot          # Configuración, autoloads y ventana 800x600
├── export_presets.cfg     # Linux, Windows y macOS
├── assets/sprites/        # Sprites originales
├── scenes/                # Escenas .tscn
├── scripts/
│   ├── autoload/          # EventBus, SaveManager, AudioManager, SceneManager
│   ├── math_engine/       # Lexer, parser, evaluador, feedback, notación
│   ├── data/levels/       # Niveles data-driven
│   ├── entities/          # Player, Drone, plataformas, obstáculos...
│   ├── systems/           # LevelLoader, cámara, trayectorias
│   ├── ui/                # Terminal, diálogos, pausa, HUD, resultados
│   ├── cinematics/        # Sombrero y escape
│   └── scenes/            # Lógica de escenas
└── tests/                 # Pruebas headless del motor
```