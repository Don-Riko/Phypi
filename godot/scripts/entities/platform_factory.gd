extends RefCounted
## Construye plataformas estaticas a partir de datos del nivel.

const MovingPlatform = preload("res://scripts/entities/moving_platform.gd")


static func create_static_platforms(parent: Node2D, configs: Array) -> Array:
	var container := Node2D.new()
	container.name = "StaticPlatforms"
	parent.add_child(container)

	for config in configs:
		if config.get("type", "static") == "moving":
			continue
		for i in range(int(config.get("width", 1))):
			var body := StaticBody2D.new()
			body.position = Vector2(float(config.x) + i * 32.0, float(config.y))
			body.collision_layer = 1
			body.collision_mask = 0

			var sprite := Sprite2D.new()
			sprite.texture = load("res://assets/sprites/world/platform.png")
			sprite.centered = true
			body.add_child(sprite)

			var collision := CollisionShape2D.new()
			var shape := RectangleShape2D.new()
			shape.size = Vector2(32, 32)
			collision.shape = shape
			body.add_child(collision)
			container.add_child(body)
	return [container]


static func create_moving_platforms(parent: Node2D, configs: Array) -> Array:
	var platforms: Array = []
	for config in configs:
		if config.get("type", "static") != "moving":
			continue
		var platform = MovingPlatform.new()
		platform.setup(config)
		parent.add_child(platform)
		platforms.append(platform)
	return platforms