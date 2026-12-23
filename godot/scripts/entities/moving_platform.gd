extends AnimatableBody2D
## Plataforma movil que oscila en un eje. Puerto de MovingPlatform.

var start_x: float = 0.0
var start_y: float = 0.0
var move_range: float = 100.0
var speed: float = 50.0
var axis: String = "x"
var direction: float = 1.0
var width_tiles: int = 3


func setup(config: Dictionary) -> void:
	start_x = config.x
	start_y = config.y
	move_range = config.get("moveRange", 100.0)
	speed = config.get("moveSpeed", 50.0)
	axis = config.get("moveAxis", "x")
	width_tiles = config.get("width", 3)
	position = Vector2(start_x, start_y)
	sync_to_physics = true

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(width_tiles * 32, 16)
	collision.shape = shape
	add_child(collision)
	queue_redraw()


func _physics_process(delta: float) -> void:
	if axis == "x":
		position.x += speed * direction * delta
		if absf(position.x - start_x) >= move_range:
			direction *= -1.0
	else:
		position.y += speed * direction * delta
		if absf(position.y - start_y) >= move_range:
			direction *= -1.0


func _draw() -> void:
	var width := width_tiles * 32
	draw_rect(Rect2(-width / 2.0, -8, width, 16), Color(0.416, 0.416, 0.604), true)
	draw_rect(Rect2(-width / 2.0, -8, width, 16), Color(0.541, 0.541, 0.729), false, 1.0)
	var arrow_color := Color(0.667, 0.667, 0.8, 0.6)
	if axis == "x":
		draw_colored_polygon(PackedVector2Array([
			Vector2(-width / 2.0 + 4, 0), Vector2(-width / 2.0 + 10, -4), Vector2(-width / 2.0 + 10, 4),
		]), arrow_color)
		draw_colored_polygon(PackedVector2Array([
			Vector2(width / 2.0 - 4, 0), Vector2(width / 2.0 - 10, -4), Vector2(width / 2.0 - 10, 4),
		]), arrow_color)
	else:
		draw_colored_polygon(PackedVector2Array([
			Vector2(0, -6), Vector2(-4, 0), Vector2(4, 0),
		]), arrow_color)
		draw_colored_polygon(PackedVector2Array([
			Vector2(0, 6), Vector2(-4, 0), Vector2(4, 0),
		]), arrow_color)