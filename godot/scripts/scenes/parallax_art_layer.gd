extends Node2D
## Capa de fondo con parallax horizontal y repeticion infinita.

var texture: Texture2D
var parallax: float = 0.1
var y_offset: float = 0.0


func setup(texture_path: String, p_parallax: float, p_y_offset: float = 0.0, p_modulate: Color = Color.WHITE) -> void:
	texture = load(texture_path)
	parallax = p_parallax
	y_offset = p_y_offset
	modulate = p_modulate
	queue_redraw()


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	if texture == null:
		return
	var camera := get_viewport().get_camera_2d()
	var center := camera.get_screen_center_position() if camera != null else get_viewport().get_visible_rect().size / 2.0
	var view_size := get_viewport().get_visible_rect().size
	var width := texture.get_width()
	var shift := fposmod(center.x * parallax, float(width))
	var count := int(ceil(view_size.x / float(width))) + 3
	for i in range(-1, count):
		draw_texture(texture, Vector2(center.x - shift + i * width, center.y + y_offset))
	# Refuerzo vertical para camaras con zoom o viewports mas altos.
	if texture.get_height() < view_size.y:
		for i in range(-1, count):
			draw_texture(texture, Vector2(center.x - shift + i * width, center.y + y_offset + texture.get_height()))