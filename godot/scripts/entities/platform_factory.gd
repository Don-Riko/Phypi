extends RefCounted
## Construye plataformas estaticas con variantes de borde y normal maps.

const MovingPlatform = preload("res://scripts/entities/moving_platform.gd")


static func create_static_platforms(parent: Node2D, configs: Array) -> Array:
	var container := Node2D.new()
	container.name = "StaticPlatforms"
	parent.add_child(container)

	for config in configs:
		if config.get("type", "static") == "moving":
			continue
		var width := int(config.get("width", 1))
		for i in range(width):
			var body := StaticBody2D.new()
			body.position = Vector2(float(config.x) + i * 32.0, float(config.y))
			body.collision_layer = 1
			body.collision_mask = 0

			var variant := "platform"
			if width > 1:
				if i == 0:
					variant = "platform_left"
				elif i == width - 1:
					variant = "platform_right"
				else:
					variant = "platform_mid"
			var sprite := Sprite2D.new()
			sprite.texture = SpriteAssets.load_texture(
				"res://assets/sprites/world/%s.png" % variant,
				"res://assets/normals/world/%s_n.png" % variant
			)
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
