extends Node2D
## Trazo inmediato de una trayectoria en coordenadas de mundo.
## Se usa para la vista previa y el resultado confirmado de la terminal.

var points: Array = []
var origin: Vector2 = Vector2.ZERO
var scale_factor: float = 15.0
var color: Color = Color(0.0, 0.808, 0.82, 0.45)
var line_width: float = 2.5
var target_points: Array = []


func set_trajectory(p_points: Array, p_origin: Vector2, p_color: Color, p_alpha: float, p_width: float, p_targets: Array = []) -> void:
	points = p_points
	origin = p_origin
	scale_factor = 15.0
	color = p_color
	color.a = p_alpha
	line_width = p_width
	target_points = p_targets
	queue_redraw()


func clear() -> void:
	points = []
	target_points = []
	queue_redraw()


func _draw() -> void:
	if points.size() >= 2:
		var path := PackedVector2Array()
		for point in points:
			path.append(Vector2(origin.x + point.x * scale_factor, origin.y - point.y * scale_factor))
		draw_polyline(path, color, line_width, true)
		var step := maxi(1, int(floor(points.size() / 8.0)))
		for i in range(0, points.size(), step):
			draw_circle(path[i], 2.5, Color(color, color.a * 0.7))

	if not points.is_empty():
		var last: Dictionary = points[points.size() - 1]
		draw_circle(Vector2(origin.x + last.x * scale_factor, origin.y - last.y * scale_factor), 5, Color(0.0, 1.0, 0.533, 0.9))

	for target in target_points:
		var target_position := Vector2(origin.x + float(target.x) * scale_factor, origin.y - float(target.y) * scale_factor)
		draw_circle(target_position, 5, Color(1.0, 0.267, 0.267, 0.8))
		draw_arc(target_position, 9, 0, TAU, 24, Color(1.0, 0.267, 0.267, 0.3), 1.0)