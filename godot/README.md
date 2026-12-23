# Phy-P1 en Godot 4 (escritorio)

Migración del juego a **Godot 4.2+** como aplicación de escritorio. La versión web en Phaser 3 sigue en la raíz del repositorio y no se elimina.

Validado con **Godot 4.8 stable** en Linux:

- 445 pruebas del motor matemático, la notación y los assets.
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

## Motor matemático

El motor es independiente del renderizado y se documenta aparte, con diagrama de flujo, contratos de entrada y salida y guía de integración: [`../docs/MOTOR_MATEMATICO.md`](../docs/MOTOR_MATEMATICO.md).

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

La dirección de arte usa pixel art y un escenario dividido en capas:

- `sky`, `stars_far`, `clouds_far`: cielo, estrellas y nubes.
- `mountains_far`, `mountains_near`, `hills_near`: tres planos de profundidad.
- `ruins_silhouette`: ruinas y árboles del plano medio.
- `foreground_mist`, `foreground_grass`: niebla y vegetación delante del jugador.

Cada capa tiene un factor de parallax distinto. Los niveles también incluyen decoración `back`, `game` y `front` y enemigos definidos en `scripts/data/levels/*.gd`.

### Personajes

Todos comparten el mismo lenguaje: contorno de 1 px, paleta fría y **barras de luz como ojos**.

| Personaje | Frame | Animaciones |
|---|---|---|
| Phy-P1 (jugador) | 32x32 | `idle` 8, `walk` 8, `jump` 4, `fall` 2, `land` 3, `hit` 4, `death` 6 y emociones `normal`, `alert`, `danger`, `confused`, `success`, `processing` (4 c/u) |
| Dron-X1 (aliado) | 48x40 | `arrive`, `hover`, `hook`, `carry`, `release`, `leave` (4 c/u) |
| Wisp y Crawler (enemigos) | 32x32 | `wisp_idle`, `crawler_walk` (4 c/u) |
| Mago (jefe) | 32x48 | `wizard_idle`, `wizard_cast` (4 c/u) |

Phy-P1 conserva su diseño original: un rectángulo alto que es el cuerpo, una pantalla negra como rostro con dos barras de color como ojos, y solo piernas. El dron recorre un ciclo completo: llega, espera, despliega la garra y engancha, transporta, suelta y se retira. Los enemigos patrullan y dañan por contacto; el mago aparece en las cinemáticas.

Los mismos sprites se usan en el menú, los avatares de diálogo y las cinemáticas.

### Regenerar assets

```bash
python3 godot/tools/generate_assets.py
```

### Homologar con Sprite Fusion

El plugin de Sprite Fusion está habilitado en el proyecto y genera imágenes y animaciones desde el editor. Los prompts por personaje están en [`tools/spritefusion_prompts.md`](./tools/spritefusion_prompts.md). Para llevar un resultado del plugin al juego:

```bash
python3 godot/tools/import_spritefusion.py godot/spritefusion/generated/<archivo>.png player/phyp1_idle
```

Los normal maps se generan con Sprite Fusion Sprite Normals. El plugin no expone esa función, así que se usa el CLI:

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

Los sprites se guardan en `assets/sprites/` y las normales en `assets/normals/`. Las normales usan formato OpenGL y deben conservar `compress/normal_map=1` en sus `.import`. Las pruebas verifican frames y que cada normal tenga el mismo tamaño que su sprite.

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