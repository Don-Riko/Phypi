extends RefCounted
## Verifica que los assets generados y sus normal maps esten completos y
## compartan dimensiones, para que los frames con CanvasTexture coincidan.

var failures: int = 0
var checks: int = 0

const PLAYER_SHEETS := {
	"phyp1_idle": 8, "phyp1_walk": 8, "phyp1_jump": 4, "phyp1_fall": 2, "phyp1_land": 3,
	"phyp1_hit": 4, "phyp1_death": 6, "phyp1_normal": 4, "phyp1_alert": 4, "phyp1_danger": 4,
	"phyp1_confused": 4, "phyp1_success": 4, "phyp1_processing": 4,
}
const DRONE_SHEETS := {
	"drone_arrive": 4, "drone_hover": 4, "drone_hook": 4,
	"drone_carry": 4, "drone_release": 4, "drone_leave": 4,
}
const ENEMY_SHEETS := {"wisp_idle": 4, "crawler_walk": 4}
const BOSS_SHEETS := {"wizard_idle": 4, "wizard_cast": 4}

const STAGE_LAYERS := [
	"sky", "stars_far", "clouds_far", "mountains_far", "mountains_near",
	"hills_near", "ruins_silhouette", "foreground_mist", "foreground_grass",
]

const PROPS := [
	"terminal", "checkpoint", "checkpoint_active", "energy_orb", "magic_hat",
	"crystal", "mushroom", "grass_tuft", "rune_stone", "lantern", "arch",
	"dead_tree", "star_plant",
]

const TILES := ["platform", "platform_left", "platform_mid", "platform_right", "ground", "magic_platform", "spike"]


func run() -> int:
	failures = 0
	checks = 0
	_check_sheets("player", PLAYER_SHEETS, Vector2i(32, 32))
	_check_sheets("drone", DRONE_SHEETS, Vector2i(48, 40))
	_check_sheets("enemies", ENEMY_SHEETS, Vector2i(32, 32))
	_check_sheets("boss", BOSS_SHEETS, Vector2i(32, 48))
	for layer in STAGE_LAYERS:
		_check_pair("stage", layer)
	for prop in PROPS:
		_check_pair("objects", prop)
	for tile in TILES:
		_check_pair("world", tile)
	_check_image("res://assets/sprites/lights/radial.png")

	var magic: Dictionary = MagicHillData.get_data()
	_check(not magic.get("decorations", []).is_empty(), "magic hill tiene decoracion por capas")
	_check(not magic.get("enemies", []).is_empty(), "magic hill tiene enemigos")
	for decoration in magic.get("decorations", []):
		_check(decoration.has("x") and decoration.has("y") and decoration.has("type"), "decoracion con posicion y tipo")
	for enemy in magic.get("enemies", []):
		_check(enemy.get("type") in ["crawler", "wisp"], "enemigo con tipo conocido")
		_check(enemy.get("patrolMin", 0) < enemy.get("patrolMax", 0), "enemigo con rango de patrulla valido")
	return failures


func _check_sheets(folder: String, sheets: Dictionary, frame_size: Vector2i) -> void:
	for file in sheets:
		var path := SpriteAssets.sprite_path(folder, file)
		var frames: int = sheets[file]
		_check(ResourceLoader.exists(path), "sheet existe: " + path)
		if not ResourceLoader.exists(path):
			continue
		var texture: Texture2D = load(path)
		_check(texture != null, "sheet legible: " + path)
		if texture != null:
			var expected := Vector2i(frames * frame_size.x, frame_size.y)
			_check(Vector2i(texture.get_size()) == expected, "sheet %s con %d frames de %s" % [file, frames, frame_size])
		_check_pair(folder, file)


func _check_pair(folder: String, file: String) -> void:
	var diffuse_path := SpriteAssets.sprite_path(folder, file)
	var normal_path := SpriteAssets.normal_path(folder, file)
	_check_image(diffuse_path)
	_check_image(normal_path)
	if ResourceLoader.exists(diffuse_path) and ResourceLoader.exists(normal_path):
		var diffuse: Texture2D = load(diffuse_path)
		var normal: Texture2D = load(normal_path)
		_check(diffuse.get_size() == normal.get_size(), "normal con las mismas dimensiones: " + file)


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