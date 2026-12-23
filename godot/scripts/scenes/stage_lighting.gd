extends Node2D
## Iluminacion ambiental y luces de interes para realzar los normal maps.

const TERMINAL_LIGHT := Color(0.3, 1.0, 0.72)
const HAT_LIGHT := Color(1.0, 0.78, 0.3)


func setup(level_data: Dictionary) -> void:
	var modulate := CanvasModulate.new()
	modulate.color = Color(0.86, 0.88, 0.98)
	add_child(modulate)

	var sun := DirectionalLight2D.new()
	sun.color = Color(0.85, 0.9, 1.0)
	sun.energy = 0.7
	add_child(sun)

	for interactive in level_data.get("interactives", []):
		if interactive.get("type") == "terminal":
			_add_light(Vector2(interactive.x, interactive.y), TERMINAL_LIGHT, 0.8, 0.9)
		elif interactive.get("id") == "magic_hat":
			_add_light(Vector2(interactive.x, interactive.y), HAT_LIGHT, 1.2, 1.8)


func _add_light(at: Vector2, color: Color, energy: float, scale: float) -> void:
	var light := PointLight2D.new()
	light.texture = load("res://assets/sprites/lights/radial.png")
	light.position = at
	light.color = color
	light.energy = energy
	light.texture_scale = scale
	add_child(light)