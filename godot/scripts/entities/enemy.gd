extends Area2D
## Enemigo patrullero. Dos tipos:
##   crawler: recorre una plataforma de lado a lado.
##   wisp: flota en el aire describiendo una onda.
## Dana al jugador por contacto; la escena aplica el dano con enfriamiento.

var kind: String = "crawler"
var speed: float = 40.0
var patrol_min: float = 0.0
var patrol_max: float = 0.0
var direction: float = 1.0
var base_y: float = 0.0
var amplitude: float = 0.0
var phase: float = 0.0
var damage: int = 1

var _sprite: AnimatedSprite2D
var _time: float = 0.0


func setup(config: Dictionary) -> void:
	kind = config.get("type", "crawler")
	speed = config.get("speed", 40.0 if kind == "crawler" else 30.0)
	damage = config.get("damage", 1)
	position = Vector2(config.x, config.y)
	base_y = position.y
	patrol_min = config.get("patrolMin", position.x - 60.0)
	patrol_max = config.get("patrolMax", position.x + 60.0)
	amplitude = config.get("bob", 12.0 if kind == "wisp" else 0.0)
	phase = config.get("phase", 0.0)
	collision_layer = 0
	collision_mask = 2
	monitoring = true
	z_index = 9

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(22, 14) if kind == "crawler" else Vector2(16, 16)
	collision.shape = shape
	collision.position = Vector2(0, 4) if kind == "crawler" else Vector2(0, -2)
	add_child(collision)

	_sprite = AnimatedSprite2D.new()
	if kind == "wisp":
		_sprite.sprite_frames = SpriteAssets.build_sprite_frames("enemies", [
			{"name": "idle", "file": "wisp_idle", "count": 4, "fps": 6.0, "loop": true},
		], SpriteAssets.ENEMY_FRAME)
		_sprite.play("idle")
	else:
		_sprite.sprite_frames = SpriteAssets.build_sprite_frames("enemies", [
			{"name": "walk", "file": "crawler_walk", "count": 4, "fps": 8.0, "loop": true},
		], SpriteAssets.ENEMY_FRAME)
		_sprite.play("walk")
	add_child(_sprite)

	if kind == "wisp":
		var light := PointLight2D.new()
		light.texture = load("res://assets/sprites/lights/radial.png")
		light.color = Color(0.8, 0.4, 1.0)
		light.energy = 0.6
		light.texture_scale = 0.7
		add_child(light)


func _physics_process(delta: float) -> void:
	_time += delta
	position.x += speed * direction * delta
	if position.x >= patrol_max:
		position.x = patrol_max
		direction = -1.0
	elif position.x <= patrol_min:
		position.x = patrol_min
		direction = 1.0
	if amplitude > 0.0:
		position.y = base_y + sin(_time * 2.0 + phase) * amplitude
	# Los sprites miran a la derecha por defecto.
	_sprite.flip_h = direction < 0.0


func get_damage() -> int:
	return damage