extends Area2D
## Objeto interactuable: terminal, item, NPC o interruptor.

var id: String = ""
var type: String = "terminal"
var data: Dictionary = {}
var is_player_near: bool = false
var interaction_radius: float = 48.0

var _prompt: Label
var _pulse_timer: float = 0.0
var _pulse_alpha: float = 0.6


func setup(config: Dictionary) -> void:
	id = config.id
	type = config.get("type", "terminal")
	data = config.get("data", {})
	interaction_radius = config.get("interactionRadius", 48.0)
	position = Vector2(config.x, config.y)
	collision_layer = 0
	collision_mask = 2
	monitoring = true

	var collision := CollisionShape2D.new()
	var shape := CircleShape2D.new()
	shape.radius = interaction_radius
	collision.shape = shape
	add_child(collision)

	_prompt = Label.new()
	_prompt.text = "[E] Interact"
	_prompt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_prompt.size = Vector2(120, 20)
	_prompt.position = Vector2(-60, -40)
	_prompt.add_theme_font_size_override("font_size", 10)
	_prompt.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533))
	_prompt.visible = false
	add_child(_prompt)
	queue_redraw()


func update_player_position(player_position: Vector2) -> void:
	var distance := position.distance_to(player_position)
	is_player_near = distance <= interaction_radius
	_prompt.visible = is_player_near
	if is_player_near:
		_pulse_timer += 0.05
		_pulse_alpha = sin(_pulse_timer) * 0.3 + 0.7
	else:
		_pulse_timer = 0.0
		_pulse_alpha = 0.6
	queue_redraw()


func interact() -> Dictionary:
	return {"id": id, "type": type, "data": data}


func _draw() -> void:
	var alpha := _pulse_alpha
	match type:
		"terminal":
			draw_rect(Rect2(-16, -20, 32, 28), Color(0.2, 0.2, 0.333, alpha), true)
			draw_rect(Rect2(-12, -16, 24, 18), Color(0.0, 0.067, 0.133), true)
			draw_rect(Rect2(-10, -14, 20, 14), Color(0.0, 1.0, 0.533, alpha * 0.5), true)
			draw_rect(Rect2(-8, 8, 16, 4), Color(0.267, 0.267, 0.4), true)
			draw_rect(Rect2(-12, 12, 24, 4), Color(0.267, 0.267, 0.4), true)
		"item":
			draw_circle(Vector2.ZERO, 8, Color(1.0, 0.667, 0.0, alpha))
			draw_arc(Vector2.ZERO, 10, 0, TAU, 24, Color(1.0, 0.867, 0.267, alpha), 1.0)
		"npc":
			draw_rect(Rect2(-12, -16, 24, 24), Color(0.4, 0.4, 0.667, alpha), true)
			draw_rect(Rect2(-8, -12, 16, 12), Color.BLACK, true)
			draw_rect(Rect2(-4, -8, 3, 3), Color(0.533, 0.667, 1.0), true)
			draw_rect(Rect2(1, -8, 3, 3), Color(0.533, 0.667, 1.0), true)
		"switch":
			draw_rect(Rect2(-8, -12, 16, 24), Color(0.333, 0.333, 0.467, alpha), true)
			draw_circle(Vector2(0, -4), 5, Color(0.0, 1.0, 0.533, alpha))
		_:
			draw_rect(Rect2(-8, -8, 16, 16), Color(0.667, 0.667, 0.667, alpha), true)