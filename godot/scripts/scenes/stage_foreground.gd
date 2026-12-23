extends Node2D
## Capas frontales de niebla y vegetacion que pasan por delante del jugador.

const ParallaxArt = preload("res://scripts/scenes/parallax_art_layer.gd")


func _ready() -> void:
	var mist = ParallaxArt.new()
	mist.z_index = 35
	mist.modulate.a = 0.55
	add_child(mist)
	mist.setup("res://assets/sprites/stage/foreground_mist.png", 0.55, -100.0)

	var grass = ParallaxArt.new()
	grass.z_index = 45
	add_child(grass)
	grass.setup("res://assets/sprites/stage/foreground_grass.png", 1.12, -200.0)