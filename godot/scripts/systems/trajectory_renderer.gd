extends Node2D
## Dibuja trayectorias matematicas en el mundo con animacion progresiva.

var animation_progress: float = 0.0
var is_animating: bool = false
var current_points: Array = []
var origin: Vector2 = Vector2.ZERO
var scale_factor: float = 20.0


func show_trajectory(points: Array, world_origin_x: float, world_origin_y: float, p_scale: float = 20.0) -> void:
	current_points = points
	origin = Vector2(world_origin_x, world_origin_y)
	scale_factor = p_scale
	animation_progress = 0.0
	is_animating = true
	queue_redraw()


func clear() -> void:
	is_animating = false
	current_points = []
	queue_redraw()


func get_world_point(index: int) -> Variant:
	if index < 0 or index >= current_points.size():
		return null
	var point: Dictionary = current_points[index]
	return Vector2(origin.x + point.x * scale_factor, origin.y - point.y * scale_factor)


func _process(_delta: float) -> void:
	if not is_animating or current_points.is_empty():
		return
	animation_progress += 0.02
	if animation_progress >= 1.0:
		animation_progress = 1.0
		is_animating = false
	queue_redraw()


func _draw() -> void:
	if current_points.is_empty():
		return
	var visible_count := int(floor(current_points.size() * animation_progress))
	if visible_count < 2:
		return

	var path := PackedVector2Array()
	for i in range(visible_count):
		var point: Dictionary = current_points[i]
		path.append(Vector2(origin.x + point.x * scale_factor, origin.y - point.y * scale_factor))
	draw_polyline(path, Color(0.0, 1.0, 0.533, 0.7), 2.0, true)

	var dot_step := maxi(1, int(floor(visible_count / 10.0)))
	for i in range(0, visible_count, dot_step):
		draw_circle(path[i], 3, Color(0.0, 1.0, 0.533, 0.9))

	if is_animating:
		var head := path[visible_count - 1]
		draw_circle(head, 5, Color(0.0, 1.0, 0.667, 1.0))
		draw_circle(head, 10, Color(0.0, 1.0, 0.667, 0.3))

	draw_circle(origin, 4, Color(1.0, 0.667, 0.0, 0.8))