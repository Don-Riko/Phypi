extends Node2D
## Dron-X1: aliado de transporte con ciclo completo de animaciones.
##
## Fases:
##   arrive  -> vuela hasta el jugador (tween + animacion de llegada)
##   hover   -> espera a que el jugador se acerque
##   hook    -> despliega la garra y engancha (o acopla en modo plataforma)
##   carry   -> vuela hasta el destino con el jugador
##   release -> suelta al jugador y recoge la garra
##   leave   -> se retira y desaparece

enum Phase { INACTIVE, ARRIVING, HOVERING, HOOKING, CARRYING, RELEASING, LEAVING }

const MIN_CLEARANCE := 36.0
const HOOK_ANCHOR := Vector2(0, 16)
const HOOK_CARRY_OFFSET := Vector2(0, 50)
const PLATFORM_CARRY_OFFSET := Vector2(0, -24)

var is_active: bool = false
var mode: String = "hook"
var phase: int = Phase.INACTIVE
var carried_player: CharacterBody2D = null
var on_arrival: Callable = Callable()
var destination: Vector2 = Vector2.ZERO

var _sprite: AnimatedSprite2D
var _hook_progress: float = 0.0


func _ready() -> void:
	visible = false
	z_index = 15
	_sprite = AnimatedSprite2D.new()
	_sprite.sprite_frames = SpriteAssets.build_sprite_frames("drone", [
		{"name": "arrive", "file": "drone_arrive", "count": 4, "fps": 10.0, "loop": true},
		{"name": "hover", "file": "drone_hover", "count": 4, "fps": 6.0, "loop": true},
		{"name": "hook", "file": "drone_hook", "count": 4, "fps": 8.0, "loop": false},
		{"name": "carry", "file": "drone_carry", "count": 4, "fps": 10.0, "loop": true},
		{"name": "release", "file": "drone_release", "count": 4, "fps": 8.0, "loop": false},
		{"name": "leave", "file": "drone_leave", "count": 4, "fps": 10.0, "loop": true},
	], SpriteAssets.DRONE_FRAME)
	_sprite.animation_finished.connect(_on_animation_finished)
	add_child(_sprite)

	var light := PointLight2D.new()
	light.texture = load("res://assets/sprites/lights/radial.png")
	light.color = Color(0.4, 1.0, 0.6)
	light.energy = 0.5
	light.texture_scale = 1.0
	add_child(light)


func activate(player_x: float, player_y: float, transport_mode: String, dest_x: float, dest_y: float, arrival_callback: Callable = Callable()) -> void:
	mode = transport_mode
	destination = Vector2(dest_x, dest_y - 40.0)
	on_arrival = arrival_callback
	is_active = true
	carried_player = null
	_hook_progress = 0.0
	phase = Phase.ARRIVING
	_sprite.play("arrive")

	position = Vector2(player_x + 60.0, player_y - 200.0)
	modulate.a = 1.0
	visible = true

	var tween := create_tween()
	tween.tween_property(self, "position", Vector2(player_x + 30.0, player_y - 60.0), 1.2).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tween.finished.connect(func():
		if phase == Phase.ARRIVING:
			phase = Phase.HOVERING
			_sprite.play("hover")
	)


func start_transport(player: CharacterBody2D) -> void:
	if phase != Phase.HOVERING:
		return
	carried_player = player
	player.is_carried = true
	player.velocity = Vector2.ZERO
	phase = Phase.HOOKING
	_hook_progress = 0.0
	_sprite.play("hook")


func is_ready_to_board() -> bool:
	return is_active and phase == Phase.HOVERING and carried_player == null


func is_carrying() -> bool:
	return carried_player != null


func deactivate() -> void:
	is_active = false
	phase = Phase.INACTIVE
	visible = false
	carried_player = null
	queue_redraw()


func _process(delta: float) -> void:
	if not is_active:
		return
	if phase == Phase.HOOKING:
		_hook_progress = minf(1.0, _hook_progress + delta * 2.5)
	_update_carried_player()
	queue_redraw()


func _on_animation_finished() -> void:
	match _sprite.animation:
		"hook":
			_begin_flight()
		"release":
			_begin_leave()


func _begin_flight() -> void:
	if phase != Phase.HOOKING:
		return
	phase = Phase.CARRYING
	_hook_progress = 1.0
	_sprite.play("carry")
	var target := Vector2(destination.x, destination.y - MIN_CLEARANCE)
	var tween := create_tween()
	tween.tween_property(self, "position", target, 3.0).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.finished.connect(_arrived_at_target)


func _arrived_at_target() -> void:
	if phase != Phase.CARRYING:
		return
	phase = Phase.RELEASING
	_sprite.play("release")
	if carried_player != null:
		carried_player.is_carried = false
		carried_player.global_position = destination
		carried_player.velocity = Vector2.ZERO
		carried_player = null
	if on_arrival.is_valid():
		on_arrival.call()


func _begin_leave() -> void:
	if phase != Phase.RELEASING:
		return
	phase = Phase.LEAVING
	get_tree().create_timer(0.3).timeout.connect(func():
		if phase != Phase.LEAVING:
			return
		_sprite.play("leave")
		var tween := create_tween()
		tween.set_parallel(true)
		tween.tween_property(self, "position:y", position.y - 220.0, 1.1).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
		tween.tween_property(self, "position:x", position.x + 90.0, 1.1).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
		tween.tween_property(self, "modulate:a", 0.0, 1.1)
		tween.chain().tween_callback(deactivate)
	)


func _update_carried_player() -> void:
	if carried_player == null:
		return
	var target_offset := HOOK_CARRY_OFFSET if mode == "hook" else PLATFORM_CARRY_OFFSET
	if phase == Phase.HOOKING:
		# El jugador se eleva progresivamente mientras la garra se despliega.
		var start := carried_player.global_position - global_position
		carried_player.global_position = global_position + start.lerp(target_offset, _hook_progress)
	else:
		carried_player.global_position = global_position + target_offset
	carried_player.velocity = Vector2.ZERO


func _draw() -> void:
	if not is_active:
		return

	# Sensor de aproximacion mientras espera al jugador.
	if phase == Phase.HOVERING:
		var pulse := (sin(Time.get_ticks_msec() * 0.005) + 1.0) * 0.2
		var sensor_color := Color(0.0, 1.0, 0.4, 0.2)
		draw_line(Vector2(-10, 4), Vector2(-16, MIN_CLEARANCE), sensor_color, 1.0)
		draw_line(Vector2(10, 4), Vector2(16, MIN_CLEARANCE), sensor_color, 1.0)
		draw_line(Vector2(-18, MIN_CLEARANCE), Vector2(18, MIN_CLEARANCE), Color(0.0, 1.0, 0.4, 0.12), 1.0)
		draw_circle(Vector2(0, MIN_CLEARANCE), 3, Color(0.0, 1.0, 0.4, 0.15 + pulse))

	# Cable extendido hasta el jugador en modo gancho.
	if carried_player != null and mode == "hook" and phase in [Phase.HOOKING, Phase.CARRYING]:
		var hook_end := to_local(carried_player.global_position) + Vector2(0, -14)
		draw_line(HOOK_ANCHOR, hook_end, Color(0.55, 0.57, 0.7, 0.85), 2.0)
		draw_circle(hook_end, 3, Color(0.75, 0.78, 0.9))