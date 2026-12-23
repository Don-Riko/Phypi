extends Node2D
## Dron aliado de transporte. Puerto de Drone.ts.
## Usa tweens para garantizar la llegada al destino.

const WIDTH := 48.0
const HEIGHT := 24.0
const MIN_CLEARANCE := 36.0

var is_active: bool = false
var mode: String = "hook"
var is_moving: bool = false
var is_arriving: bool = false
var carried_player: CharacterBody2D = null
var on_arrival: Callable = Callable()
var destination: Vector2 = Vector2.ZERO

var _eye_blink: bool = false
var _blink_timer: float = 0.0
var _fire_frame: int = 0
var _fire_timer: float = 0.0


func _ready() -> void:
	visible = false
	z_index = 15


func activate(player_x: float, player_y: float, transport_mode: String, dest_x: float, dest_y: float, arrival_callback: Callable = Callable()) -> void:
	mode = transport_mode
	destination = Vector2(dest_x, dest_y - 40.0)
	on_arrival = arrival_callback
	is_active = true
	is_moving = false
	is_arriving = true
	carried_player = null

	position = Vector2(player_x + 60.0, player_y - 200.0)
	modulate.a = 1.0
	visible = true

	var tween := create_tween()
	tween.tween_property(self, "position", Vector2(player_x + 30.0, player_y - 60.0), 1.2)
		.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tween.finished.connect(func(): is_arriving = false)


func start_transport(player: CharacterBody2D) -> void:
	if is_moving:
		return
	carried_player = player
	is_moving = true
	player.is_carried = true
	player.velocity = Vector2.ZERO

	var target := Vector2(destination.x, destination.y - MIN_CLEARANCE)
	var tween := create_tween()
	tween.tween_property(self, "position", target, 3.0)
		.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.finished.connect(_arrived_at_target)


func is_ready_to_board() -> bool:
	return is_active and not is_moving and not is_arriving and carried_player == null


func is_carrying() -> bool:
	return carried_player != null


func deactivate() -> void:
	is_active = false
	is_moving = false
	visible = false
	carried_player = null
	queue_redraw()


func _process(delta: float) -> void:
	if not is_active:
		return
	_update_animation(delta)
	_update_carried_player()
	queue_redraw()


func _arrived_at_target() -> void:
	is_moving = false
	if carried_player != null:
		carried_player.is_carried = false
		carried_player.global_position = destination
		carried_player.velocity = Vector2.ZERO
		carried_player = null
	if on_arrival.is_valid():
		on_arrival.call()

	get_tree().create_timer(0.5).timeout.connect(func():
		var tween := create_tween()
		tween.set_parallel(true)
		tween.tween_property(self, "position:y", position.y - 200.0, 1.0)
			.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
		tween.tween_property(self, "modulate:a", 0.0, 1.0)
		tween.chain().tween_callback(deactivate)
	)


func _update_animation(delta: float) -> void:
	_blink_timer += delta * 1000.0
	if _blink_timer > 2000.0:
		_eye_blink = not _eye_blink
		if _eye_blink:
			get_tree().create_timer(0.15).timeout.connect(func(): _eye_blink = false)
		_blink_timer = 0.0
	_fire_timer += delta
	if _fire_timer >= 0.016:
		_fire_frame = (_fire_frame + 1) % 4
		_fire_timer = 0.0


func _update_carried_player() -> void:
	if carried_player == null:
		return
	if mode == "hook":
		carried_player.global_position = global_position + Vector2(0, 50)
	else:
		carried_player.global_position = global_position + Vector2(0, -20)
	carried_player.velocity = Vector2.ZERO


func _draw() -> void:
	# Cuerpo.
	draw_rect(Rect2(-WIDTH / 2.0, -HEIGHT / 2.0, WIDTH, HEIGHT), Color(0.227, 0.227, 0.353), true)
	draw_rect(Rect2(-WIDTH / 2.0, -HEIGHT / 2.0, WIDTH, 3), Color(0.353, 0.353, 0.478), true)
	draw_rect(Rect2(-WIDTH / 2.0, -HEIGHT / 2.0, 4, HEIGHT), Color(0.165, 0.165, 0.29), true)
	draw_rect(Rect2(WIDTH / 2.0 - 4, -HEIGHT / 2.0, 4, HEIGHT), Color(0.165, 0.165, 0.29), true)

	# Cara.
	draw_rect(Rect2(-12, -HEIGHT / 2.0 + 4, 24, HEIGHT - 8), Color.BLACK, true)
	var eye_color := Color(0.0, 1.0, 0.4)
	if not _eye_blink:
		draw_rect(Rect2(-8, -3, 5, 5), eye_color, true)
		draw_rect(Rect2(3, -3, 5, 5), eye_color, true)
	else:
		draw_rect(Rect2(-8, -1, 5, 2), Color(eye_color, 0.5), true)
		draw_rect(Rect2(3, -1, 5, 2), Color(eye_color, 0.5), true)

	# Turbinas.
	draw_rect(Rect2(-WIDTH / 2.0 - 4, 2, 8, 8), Color(0.267, 0.267, 0.4), true)
	draw_rect(Rect2(WIDTH / 2.0 - 4, 2, 8, 8), Color(0.267, 0.267, 0.4), true)

	# Fuego de turbinas.
	var fire_colors := [Color(1.0, 0.4, 0.0), Color(1.0, 0.533, 0.0), Color(1.0, 0.667, 0.0), Color(1.0, 0.8, 0.0)]
	var fire_height := 4.0 + (_fire_frame % 2) * 3.0
	draw_rect(Rect2(-WIDTH / 2.0 - 2, HEIGHT / 2.0, 4, fire_height), Color(fire_colors[_fire_frame], 0.8), true)
	draw_rect(Rect2(WIDTH / 2.0 - 2, HEIGHT / 2.0, 4, fire_height), Color(fire_colors[_fire_frame], 0.8), true)
	draw_rect(Rect2(-WIDTH / 2.0 - 1, HEIGHT / 2.0 + fire_height, 2, 3), Color(1.0, 0.267, 0.0, 0.5), true)
	draw_rect(Rect2(WIDTH / 2.0 - 1, HEIGHT / 2.0 + fire_height, 2, 3), Color(1.0, 0.267, 0.0, 0.5), true)
	if is_moving:
		draw_rect(Rect2(-6, HEIGHT / 2.0, 12, 2 + _fire_frame), Color(0.0, 1.0, 0.4, 0.2), true)

	# Sensor de aproximacion.
	var sensor_color := Color(0.0, 1.0, 0.4, 0.2)
	draw_line(Vector2(-10, HEIGHT / 2.0), Vector2(-16, MIN_CLEARANCE), sensor_color, 1.0)
	draw_line(Vector2(10, HEIGHT / 2.0), Vector2(16, MIN_CLEARANCE), sensor_color, 1.0)
	draw_line(Vector2(-18, MIN_CLEARANCE), Vector2(18, MIN_CLEARANCE), Color(0.0, 1.0, 0.4, 0.12), 1.0)
	var pulse := (sin(Time.get_ticks_msec() * 0.005) + 1.0) * 0.2
	draw_circle(Vector2(0, MIN_CLEARANCE), 3, Color(0.0, 1.0, 0.4, 0.15 + pulse))

	# Gancho (coordenadas globales convertidas a locales).
	if carried_player != null and mode == "hook":
		var hook_end := to_local(carried_player.global_position) + Vector2(0, -16)
		draw_line(Vector2(0, HEIGHT / 2.0), hook_end, Color(0.533, 0.533, 0.6, 0.8), 2.0)
		draw_circle(hook_end, 3, Color(0.667, 0.667, 0.8))