# Prompts de Sprite Fusion para Phy-P1

Guía para regenerar cualquier personaje con el plugin de Sprite Fusion dentro de Godot y mantener un estilo homogéneo. Todos los sprites comparten estas reglas:

- Pixel art con contorno oscuro de 1 px, paleta fría (azules, violetas) y acentos luminosos.
- Los ojos son **barras de luz**, no ojos orgánicos: Phy-P1 dos barras blancas, dron dos cuadros verdes, enemigos una barra roja, mago dos barras rojas.
- Vista lateral, fondo transparente, sin texto ni sombra proyectada.
- Las animaciones del plugin salen con 8 frames; `import_spritefusion.py` las ajusta al número que espera el juego.

Flujo: `Generate` → `Animate` → `import_spritefusion.py` → `generate_normals.py` → `configure_normal_imports.py`.

## Phy-P1 (jugador) · 32x32

Imagen base:

```text
tall rectangular robot, body is one long vertical box, black screen covering the
upper front as its face, two vertical glowing white light bars as eyes, no arms,
two short legs with small boots, blue-purple metal, dark 1px outline, side view,
pixel art, transparent background
```

Animaciones (8 frames; el importador reduce donde haga falta):

| Archivo | Frames | Prompt de animación |
|---|---|---|
| `phyp1_idle` | 8 | `idle, subtle body bob, light bars blink once, same robot` |
| `phyp1_walk` | 8 | `walk cycle, legs alternate, body bobs, light bars lean forward` |
| `phyp1_jump` | 4 | `jump: crouch, stretch up, rise with legs tucked, apex with legs apart` |
| `phyp1_fall` | 2 | `falling, legs spread, light bars look down` |
| `phyp1_land` | 3 | `landing squash then recover to standing` |
| `phyp1_hit` | 4 | `hit reaction, body shakes left and right, light bars turn red and flicker` |
| `phyp1_death` | 6 | `shutdown: kneels, tips over, lies on its side, light bars fade to gray` |
| `phyp1_alert` | 4 | `alert, body stands taller, yellow light bars taller with sparks` |
| `phyp1_danger` | 4 | `danger, red light bars flicker, body shivers` |
| `phyp1_confused` | 4 | `confused, orange light bars at uneven heights, body sways` |
| `phyp1_success` | 4 | `success, green light bars curved like a smile, small hop` |
| `phyp1_processing` | 4 | `processing, blue light bars with a scanning bright pixel moving down` |

## Dron-X1 (aliado) · 48x40

```text
wide flat transport drone, dark blue metal body, black front panel with two square
green glowing eyes, two side turbines with orange flame below, small winch and a
claw hanging under the center, side view, pixel art, transparent background
```

| Archivo | Prompt de animación |
|---|---|
| `drone_arrive` | `descending arrival, long flames, body slightly higher each frame` |
| `drone_hover` | `hovering idle, gentle bob, flames flicker, eyes blink once` |
| `drone_hook` | `winch lowers the cable and the claw opens wide` |
| `drone_carry` | `carrying load, cable fully extended, claw closed, strong flames` |
| `drone_release` | `claw opens and the cable retracts back into the body` |
| `drone_leave` | `leaving, long flames, eyes dim on the last frame` |

## Enemigos · 32x32

Wisp (`enemies/wisp_idle`):

```text
floating purple energy wisp, round glowing body, single horizontal red light bar as
eye, three wavy energy tails below, sparks, side view, pixel art, transparent background
```

Crawler (`enemies/crawler_walk`):

```text
low wide rock crawler creature, slate blue stone body, three metal spikes with red
tips on top, single red light bar eye at the front, four small legs, side view facing
right, pixel art, transparent background
```

## Mago (jefe final) · 32x48

```text
dark wizard, tall pointed purple hat with gold band and white star, shadowed face
with two red glowing light bars as eyes, long purple robe with gold belt, wooden
staff with cyan glowing gem, side view, pixel art, transparent background
```

| Archivo | Prompt de animación |
|---|---|
| `wizard_idle` | `idle, robe sways, gem pulses softly` |
| `wizard_cast` | `casting spell, both arms raised, staff lifted high, gem flares, eyes glow` |

## Importar al proyecto

```bash
python3 godot/tools/import_spritefusion.py godot/spritefusion/generated/<archivo>.png player/phyp1_idle
python3 godot/tools/generate_normals.py
python3 godot/tools/configure_normal_imports.py
godot --headless --path godot --editor --quit
godot --headless --path godot -s tests/run_tests.gd
```

Las pruebas comprueban el número de frames y que cada normal map tenga el mismo tamaño que su sprite.