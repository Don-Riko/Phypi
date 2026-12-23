extends RefCounted
## Verifica que los assets generados y sus normal maps esten completos.

var failures: int = 0
var checks: int = 0

const PLAYER_SHEETS := {
	"phyp1_idle.png": 8,
	"phyp1_walk.png": 8,
	"phyp1_jump.png": 4,
	"phyp1_fall.png": 2,
	"phyp1_land.png": 3,
	"phyp1_hit.png": 4,
	"phyp1_death.png": 6,
	"phyp1_normal.png": 4,
	"phyp1_alert.png": 4,
	"phyp1_danger.png": 4,
	"phyp1_confused.png": 4,
	"phyp1_success.png": 4,
	"phyp1_processing.png": 4,
}

const STAGE_LAYERS := [
	"sky", "stars_far", "clouds_far", "mountains_far", "mountains_near",
	"hills_near", "ruins_silhouette", "foreground_mist", "foreground_grass",
]

const PROPS := [
	"terminal", "checkpoint", "checkpoint_active", "energy_orb", "magic_hat",
	"crystal", "mushroom", "grass_tuft", "rune_stone", "lantern", "arch",
	"dead_tree", "star_plant",
]


func run() -> int:
	failures = 0
	checks = 0
	for file in PLAYER_SHEETS:
		_check_sheet("res://assets/sprites/player/" + file, PLAYER_SHEETS[file])
		_check_normal("player", file.get_basename())
	for layer in STAGE_LAYERS:
		_check_image("res://assets/sprites/stage/%s.png" % layer)
		_check_normal("stage", layer)
	for prop in PROPS:
		_check_image("res://assets/sprites/objects/%s.png" % prop)
		_check_normal("objects", prop)
	for tile in ["platform", "platform_left", "platform_mid", "platform_right", "ground", "magic_platform", "spike"]:
		_check_image("res://assets/sprites/world/%s.png" % tile)
		_check_normal("world", tile)
	_check_image("res://assets/sprites/lights/radial.png")

	var magic: Dictionary = MagicHillData.get_data()
	_check(not magic.get("decorations", []).is_empty(), "magic hill tiene decoracion por capas")
	for decoration in magic.get("decorations", []):
		_check(decoration.has("x") and decoration.has("y") and decoration.has("type"), "decoracion con posicion y tipo")
	return failures


func _check_sheet(path: String, frames: int) -> void:
	_check(ResourceLoader.exists(path), "sheet existe: " + path)
	if not ResourceLoader.exists(path):
		return
	var texture: Texture2D = load(path)
	_check(texture != null, "sheet legible: " + path)
	if texture != null:
		var image := texture.get_image()
		_check(image.get_width() == frames * 32 and image.get_height() == 32, "sheet con %d frames 32x32: %s" % [frames, path])


func _check_normal(folder: String, name: String) -> void:
	_check_image("res://assets/normals/%s/%s_n.png" % [folder, name])


func _check_image(path: String) -> void:
	_check(ResourceLoader.exists(path), "imagen existe: " + path)
	if ResourceLoader.exists(path):
		var texture: Texture2D = load(path)
		_check(texture != null, "imagen legible: " + path)


func _check(condition: bool, name: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		printerr("FALLO: %s" % name)