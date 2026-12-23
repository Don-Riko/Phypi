extends Area2D
## Obstaculo de nivel: pinchos, drenaje de energia o barrera.

var config: Dictionary = {}


func setup(obstacle_config: Dictionary) -> void:
	config = obstacle_config
	position = Vector2(config.x, config.y)
	collision_layer = 0
	collision_mask = 2
	monitoring = true

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(config.get("width", 32), config.get("height", 16))
	collision.shape = shape
	add_child(collision)
	queue_redraw()


func _draw() -> void:
	var width: float = config.get("width", 32)
	var height: float = config.get("height", 16)
	var type: String = config.get("type", "barrier")
	match type:
		"spike":
			var spike_count := int(floor(width / 16.0))
			for i in range(spike_count):
				var sx := -width / 2.0 + i * 16.0
				draw_colored_polygon(PackedVector2Array([
					Vector2(sx, height / 2.0),
					Vector2(sx + 8.0, -height / 2.0),
					Vector2(sx + 16.0, height / 2.0),
				]), Color(1.0, 0.2, 0.2, 0.8))
		"energy_drain":
			draw_rect(Rect2(-width / 2.0, -height / 2.0, width, height), Color(1.0, 0.533, 0.0, 0.4), true)
			draw_rect(Rect2(-width / 2.0, -height / 2.0, width, height), Color(1.0, 0.533, 0.0, 0.8), false, 1.0)
		_:
			draw_rect(Rect2(-width / 2.0, -height / 2.0, width, height), Color(0.533, 0.0, 0.0, 0.6), true)
			draw_rect(Rect2(-width / 2.0, -height / 2.0, width, height), Color(1.0, 0.0, 0.0, 0.8), false, 2.0)
			draw_line(Vector2(-width / 2.0, -height / 2.0), Vector2(width / 2.0, height / 2.0), Color(1.0, 0.0, 0.0, 0.8), 2.0)
			draw_line(Vector2(width / 2.0, -height / 2.0), Vector2(-width / 2.0, height / 2.0), Color(1.0, 0.0, 0.0, 0.8), 2.0)