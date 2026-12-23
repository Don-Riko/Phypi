class_name SpriteAssets
extends RefCounted
## Crea texturas con normal maps para sprites y frames de animacion.


static func load_texture(diffuse_path: String, normal_path: String = "") -> Texture2D:
	if normal_path.is_empty() or not ResourceLoader.exists(normal_path):
		return load(diffuse_path)
	var canvas := CanvasTexture.new()
	canvas.diffuse_texture = load(diffuse_path)
	canvas.normal_texture = load(normal_path)
	return canvas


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


static func load_normal_for(diffuse_path: String) -> Texture2D:
	var relative := diffuse_path.trim_prefix("res://assets/sprites/").get_file()
	var folder := diffuse_path.trim_prefix("res://assets/sprites/").get_base_dir()
	var normal_path := "res://assets/normals/%s/%s_n.png" % [folder, relative.get_basename()]
	if ResourceLoader.exists(normal_path):
		return load(normal_path)
	return null