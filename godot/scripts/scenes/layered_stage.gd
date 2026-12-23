extends Node2D
## Fondo por capas: cielo, estrellas, nubes, montanas, colinas y ruinas.
## Cada capa usa un factor de parallax distinto para dar profundidad.

const ParallaxArt = preload("res://scripts/scenes/parallax_art_layer.gd")

const LAYERS := [
	{"texture": "sky", "factor": 0.0, "y": 0.0, "z": -100},
	{"texture": "stars_far", "factor": 0.02, "y": -80.0, "z": -95},
	{"texture": "clouds_far", "factor": 0.06, "y": -90.0, "z": -90},
	{"texture": "mountains_far", "factor": 0.11, "y": -100.0, "z": -80},
	{"texture": "mountains_near", "factor": 0.19, "y": -100.0, "z": -70},
	{"texture": "hills_near", "factor": 0.30, "y": -100.0, "z": -60},
	{"texture": "ruins_silhouette", "factor": 0.44, "y": -100.0, "z": -50},
]


func _ready() -> void:
	name = "LayeredStage"
	for config in LAYERS:
		var layer = ParallaxArt.new()
		layer.z_index = config.z
		add_child(layer)
		layer.setup(
			"res://assets/sprites/stage/%s.png" % config.texture,
			config.factor,
			config.y
		)