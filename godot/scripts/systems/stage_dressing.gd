extends Node
## Coloca decoracion por capas a partir de los datos del nivel.

const StageProp = preload("res://scripts/scenes/stage_prop.gd")
const LIGHT_COLORS := {
	"lantern": Color(1.0, 0.72, 0.32),
	"crystal": Color(0.35, 0.85, 1.0),
	"star_plant": Color(1.0, 0.85, 0.4),
}


func build(configs: Array, parent: Node2D) -> void:
	for config in configs:
		var type: String = config.get("type", "grass_tuft")
		var layer: String = config.get("layer", "back")
		var prop = StageProp.new()
		prop.texture = SpriteAssets.load_texture(
			"res://assets/sprites/objects/%s.png" % type,
			"res://assets/normals/objects/%s_n.png" % type
		)
		prop.position = Vector2(config.get("x", 0), config.get("y", 0))
		prop.base_y = prop.position.y
		prop.amplitude = config.get("bob", 0.0)
		prop.phase = config.get("phase", 0.0)
		prop.scale = Vector2.ONE * config.get("scale", 1.0)
		prop.flip_h = config.get("flip", false)
		prop.z_index = {"back": 2, "game": 8, "front": 25}.get(layer, 2)
		parent.add_child(prop)

		if LIGHT_COLORS.has(type) and config.get("light", true):
			var light := PointLight2D.new()
			light.texture = load("res://assets/sprites/lights/radial.png")
			light.color = LIGHT_COLORS[type]
			light.energy = config.get("energy", 0.7)
			light.texture_scale = config.get("lightScale", 0.8)
			prop.add_child(light)