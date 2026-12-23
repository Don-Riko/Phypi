class_name SpriteAssets
extends RefCounted
## Crea texturas con normal maps para sprites y hojas de animacion.
## Centraliza la convencion de rutas: assets/sprites/<carpeta>/<archivo>.png y
## assets/normals/<carpeta>/<archivo>_n.png.

const PLAYER_FRAME := Vector2i(32, 32)
const DRONE_FRAME := Vector2i(48, 40)
const ENEMY_FRAME := Vector2i(32, 32)
const BOSS_FRAME := Vector2i(32, 48)


static func sprite_path(folder: String, file: String) -> String:
	return "res://assets/sprites/%s/%s.png" % [folder, file]


static func normal_path(folder: String, file: String) -> String:
	return "res://assets/normals/%s/%s_n.png" % [folder, file]


static func load_texture(diffuse_path: String, normal_path_value: String = "") -> Texture2D:
	if normal_path_value.is_empty() or not ResourceLoader.exists(normal_path_value):
		return load(diffuse_path)
	var canvas := CanvasTexture.new()
	canvas.diffuse_texture = load(diffuse_path)
	canvas.normal_texture = load(normal_path_value)
	return canvas


static func load_sheet(folder: String, file: String) -> Texture2D:
	return load(sprite_path(folder, file))


static func frame(sheet: Texture2D, normal_sheet: Texture2D, region: Rect2) -> Texture2D:
	var diffuse := AtlasTexture.new()
	diffuse.atlas = sheet
	diffuse.region = region
	if normal_sheet == null:
		return diffuse

	var normal := AtlasTexture.new()
	normal.atlas = normal_sheet
	normal.region = region
	var canvas := CanvasTexture.new()
	canvas.diffuse_texture = diffuse
	canvas.normal_texture = normal
	return canvas


static func sheet_frame(folder: String, file: String, index: int, frame_size: Vector2i) -> Texture2D:
	var sheet: Texture2D = load(sprite_path(folder, file))
	var normal_file := normal_path(folder, file)
	var normal_sheet: Texture2D = load(normal_file) if ResourceLoader.exists(normal_file) else null
	return frame(sheet, normal_sheet, Rect2(index * frame_size.x, 0, frame_size.x, frame_size.y))


static func add_sheet_animation(frames: SpriteFrames, folder: String, animation: String, file: String, count: int, fps: float, loop: bool, frame_size: Vector2i) -> void:
	frames.add_animation(animation)
	frames.set_animation_speed(animation, fps)
	frames.set_animation_loop(animation, loop)
	var sheet: Texture2D = load(sprite_path(folder, file))
	var normal_file := normal_path(folder, file)
	var normal_sheet: Texture2D = load(normal_file) if ResourceLoader.exists(normal_file) else null
	for i in range(count):
		var region := Rect2(i * frame_size.x, 0, frame_size.x, frame_size.y)
		frames.add_frame(animation, frame(sheet, normal_sheet, region))


## specs: Array de diccionarios {name, file, count, fps, loop}.
static func build_sprite_frames(folder: String, specs: Array, frame_size: Vector2i) -> SpriteFrames:
	var frames := SpriteFrames.new()
	if frames.has_animation("default"):
		frames.remove_animation("default")
	for spec in specs:
		add_sheet_animation(frames, folder, spec.name, spec.file, spec.count, spec.fps, spec.loop, frame_size)
	return frames


static func load_normal_for(diffuse_path: String) -> Texture2D:
	var relative := diffuse_path.trim_prefix("res://assets/sprites/").get_file()
	var folder := diffuse_path.trim_prefix("res://assets/sprites/").get_base_dir()
	var candidate := "res://assets/normals/%s/%s_n.png" % [folder, relative.get_basename()]
	if ResourceLoader.exists(candidate):
		return load(candidate)
	return null