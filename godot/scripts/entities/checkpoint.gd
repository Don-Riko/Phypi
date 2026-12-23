extends Area2D
## Checkpoint con animacion de brillo al activarse.

var id: String = ""
var activated: bool = false
var glow_alpha: float = 0.3
var glow_direction: float = 1.0
var _sprite: Sprite2D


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
	_sprite = Sprite2D.new()
	_sprite.texture = SpriteAssets.load_texture(
		"res://assets/sprites/objects/checkpoint.png",
		"res://assets/normals/objects/checkpoint_n.png"
	)
	add_child(_sprite)
	queue_redraw()


func activate() -> void:
	if activated:
		return
	activated = true
	_sprite.texture = SpriteAssets.load_texture(
		"res://assets/sprites/objects/checkpoint_active.png",
		"res://assets/normals/objects/checkpoint_active_n.png"
	)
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
		draw_circle(Vector2(0, -4), 18, Color(0.0, 1.0, 0.533, glow_alpha * 0.35))