extends Area2D
## Checkpoint con animacion de brillo al activarse.

var id: String = ""
var activated: bool = false
var glow_alpha: float = 0.3
var glow_direction: float = 1.0


func setup(config: Dictionary) -> void:
	id = config.id
	position = Vector2(config.x, config.y)
	collision_layer = 0
	collision_mask = 2
	monitoring = true

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(32, 48)
	collision.shape = shape
	add_child(collision)
	queue_redraw()


func activate() -> void:
	if activated:
		return
	activated = true
	queue_redraw()


func _process(_delta: float) -> void:
	if not activated:
		return
	glow_alpha += 0.02 * glow_direction
	if glow_alpha >= 0.8 or glow_alpha <= 0.3:
		glow_direction *= -1.0
	queue_redraw()


func _draw() -> void:
	if activated:
		draw_circle(Vector2(0, -16), 12, Color(0.0, 1.0, 0.533, glow_alpha))
		draw_rect(Rect2(-2, -4, 4, 20), Color(0.0, 1.0, 0.533), true)
	else:
		draw_circle(Vector2(0, -16), 10, Color(0.267, 0.267, 0.4, 0.6))
		draw_rect(Rect2(-2, -4, 4, 20), Color(0.267, 0.267, 0.4), true)