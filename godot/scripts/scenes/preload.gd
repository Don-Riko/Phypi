extends Control
## Escena de carga. Godot importa los assets al abrir el proyecto, pero se
## mantiene esta pantalla para conservar el flujo Boot -> Preload -> Nivel.

const ASSETS := [
	"res://assets/sprites/player/phyp1_idle.png",
	"res://assets/sprites/player/phyp1_walk.png",
	"res://assets/sprites/player/phyp1_jump.png",
	"res://assets/sprites/player/phyp1_normal.png",
	"res://assets/sprites/player/phyp1_alert.png",
	"res://assets/sprites/player/phyp1_danger.png",
	"res://assets/sprites/player/phyp1_confused.png",
	"res://assets/sprites/player/phyp1_success.png",
	"res://assets/sprites/player/phyp1_processing.png",
	"res://assets/sprites/world/platform.png",
	"res://assets/sprites/world/ground.png",
	"res://assets/sprites/world/magic_platform.png",
	"res://assets/sprites/world/spike.png",
	"res://assets/sprites/objects/terminal.png",
	"res://assets/sprites/objects/energy_orb.png",
	"res://assets/sprites/objects/magic_hat.png",
	"res://assets/sprites/objects/checkpoint.png",
	"res://assets/sprites/objects/checkpoint_active.png",
	"res://assets/sprites/ui/star_filled.png",
	"res://assets/sprites/ui/star_empty.png",
	"res://assets/sprites/ui/energy_icon.png",
	"res://assets/sprites/player/phyp1_idle.png",
	"res://assets/sprites/player/phyp1_walk.png",
	"res://assets/sprites/player/phyp1_jump.png",
	"res://assets/sprites/player/phyp1_fall.png",
	"res://assets/sprites/player/phyp1_land.png",
	"res://assets/sprites/player/phyp1_hit.png",
	"res://assets/sprites/player/phyp1_death.png",
	"res://assets/sprites/player/phyp1_normal.png",
	"res://assets/sprites/player/phyp1_alert.png",
	"res://assets/sprites/player/phyp1_danger.png",
	"res://assets/sprites/player/phyp1_confused.png",
	"res://assets/sprites/player/phyp1_success.png",
	"res://assets/sprites/player/phyp1_processing.png",
	"res://assets/sprites/stage/sky.png",
	"res://assets/sprites/stage/stars_far.png",
	"res://assets/sprites/stage/clouds_far.png",
	"res://assets/sprites/stage/mountains_far.png",
	"res://assets/sprites/stage/mountains_near.png",
	"res://assets/sprites/stage/hills_near.png",
	"res://assets/sprites/stage/ruins_silhouette.png",
	"res://assets/sprites/stage/foreground_mist.png",
	"res://assets/sprites/stage/foreground_grass.png",
	"res://assets/sprites/world/platform_left.png",
	"res://assets/sprites/world/platform_mid.png",
	"res://assets/sprites/world/platform_right.png",
	"res://assets/sprites/world/magic_platform.png",
	"res://assets/sprites/objects/crystal.png",
	"res://assets/sprites/objects/mushroom.png",
	"res://assets/sprites/objects/grass_tuft.png",
	"res://assets/sprites/objects/rune_stone.png",
	"res://assets/sprites/objects/lantern.png",
	"res://assets/sprites/objects/arch.png",
	"res://assets/sprites/objects/dead_tree.png",
	"res://assets/sprites/objects/star_plant.png",
	"res://assets/sprites/lights/radial.png",
	"res://assets/sprites/drone/drone_arrive.png",
	"res://assets/sprites/drone/drone_hover.png",
	"res://assets/sprites/drone/drone_hook.png",
	"res://assets/sprites/drone/drone_carry.png",
	"res://assets/sprites/drone/drone_release.png",
	"res://assets/sprites/drone/drone_leave.png",
	"res://assets/sprites/enemies/wisp_idle.png",
	"res://assets/sprites/enemies/crawler_walk.png",
	"res://assets/sprites/boss/wizard_idle.png",
	"res://assets/sprites/boss/wizard_cast.png",
]

const SCENE_PATHS := {
	"MagicHillScene": "res://scenes/magic_hill.tscn",
	"GameScene": "res://scenes/game.tscn",
	"BootScene": "res://scenes/boot.tscn",
}

var _next_scene: String = "MagicHillScene"
var _pass_data: Dictionary = {}
var _index: int = 0
var _progress: float = 0.0
var _finished: bool = false


func _ready() -> void:
	_pass_data = SceneManager.consume_data()
	_next_scene = _pass_data.get("nextScene", "MagicHillScene")
	_pass_data.erase("nextScene")
	queue_redraw()


func _process(_delta: float) -> void:
	if _finished:
		return
	if _index < ASSETS.size():
		# Carga sincrónica por frame para mostrar progreso real.
		ResourceLoader.load(ASSETS[_index])
		_index += 1
		_progress = float(_index) / float(ASSETS.size())
		queue_redraw()
	else:
		_finished = true
		var target: String = SCENE_PATHS.get(_next_scene, "res://scenes/magic_hill.tscn")
		SceneManager.change_scene(target, _pass_data)


func _draw() -> void:
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y
	draw_rect(Rect2(0, 0, width, height), Color(0.039, 0.039, 0.18), true)
	draw_rect(Rect2(width / 2.0 - 160, height / 2.0 - 25, 320, 50), Color(0.133, 0.133, 0.133, 0.8), true)
	draw_rect(Rect2(width / 2.0 - 150, height / 2.0 - 15, 300 * _progress, 30), Color(0.0, 1.0, 0.533), true)
	draw_string(UiTheme.monospace_font(), Vector2(width / 2.0 - 70, height / 2.0 - 50), "Loading assets...", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color.WHITE)
	draw_string(UiTheme.monospace_font(), Vector2(width / 2.0 - 15, height / 2.0 + 5), "%d%%" % roundi(_progress * 100), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(0.0, 1.0, 0.533))