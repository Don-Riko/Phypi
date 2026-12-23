extends Node2D
## Trayectoria permanente dibujada tras resolver un desafio.

var world_path: Array = []


func setup(path: Array) -> void:
	world_path = path
	z_index = 3
	queue_redraw()


func _draw() -> void:
	if world_path.size() < 2:
		return
	var extended := _extend_trajectory(world_path, 800.0)
	var line_points := PackedVector2Array()
	for point in extended:
		line_points.append(Vector2(point.x, point.y))
	draw_polyline(line_points, Color(0.0, 1.0, 0.533, 0.6), 2.5, true)

	if extended.size() > world_path.size():
		var tail := PackedVector2Array()
		for i in range(world_path.size() - 1, extended.size()):
			tail.append(line_points[i])
		draw_polyline(tail, Color(0.0, 1.0, 0.533, 0.2), 1.5, true)

	var step := maxi(1, int(floor(world_path.size() / 12.0)))
	for i in range(0, world_path.size(), step):
		draw_circle(Vector2(world_path[i].x, world_path[i].y), 3, Color(0.0, 1.0, 0.533, 0.4))

	var arrow_step := maxi(1, int(floor(world_path.size() / 5.0)))
	var index := arrow_step
	while index < world_path.size() - 1:
		var dx: float = world_path[index + 1].x - world_path[index].x
		var dy: float = world_path[index + 1].y - world_path[index].y
		var angle := atan2(dy, dx)
		var ax: float = world_path[index].x + cos(angle) * 5.0
		var ay: float = world_path[index].y + sin(angle) * 5.0
		draw_colored_polygon(PackedVector2Array([
			Vector2(ax, ay),
			Vector2(ax - cos(angle - 0.5) * 6.0, ay - sin(angle - 0.5) * 6.0),
			Vector2(ax - cos(angle + 0.5) * 6.0, ay - sin(angle + 0.5) * 6.0),
		]), Color(0.0, 1.0, 0.533, 0.3))
		index += arrow_step


func _extend_trajectory(path: Array, extra_pixels: float) -> Array:
	var extended := path.duplicate(true)
	if path.size() < 2:
		return extended
	var last: Dictionary = path[path.size() - 1]
	var previous: Dictionary = path[path.size() - 2]
	var dx: float = last.x - previous.x
	var dy: float = last.y - previous.y
	var length := sqrt(dx * dx + dy * dy)
	if length == 0.0:
		return extended
	var nx := dx / length
	var ny := dy / length
	var steps := int(floor(extra_pixels / 10.0))
	for i in range(1, steps + 1):
		extended.append({"x": last.x + nx * 10.0 * i, "y": last.y + ny * 10.0 * i})
	return extended