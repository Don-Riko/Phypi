extends Area2D
## Zona invisible que emite un evento al entrar el jugador.

var id: String = ""
var event_name: String = ""
var triggered: bool = false
var once: bool = true
var data: Dictionary = {}


func setup(config: Dictionary) -> void:
	id = config.id
	event_name = config.eventName
	once = config.get("once", true)
	data = config.get("data", {})
	position = Vector2(config.x, config.y)
	collision_layer = 0
	collision_mask = 2
	monitoring = true

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(config.get("width", 64), config.get("height", 64))
	collision.shape = shape
	add_child(collision)


func try_trigger() -> Variant:
	if once and triggered:
		return null
	triggered = true
	var payload := data.duplicate(true)
	payload["triggerId"] = id
	return {"eventName": event_name, "data": payload}


func reset() -> void:
	triggered = false