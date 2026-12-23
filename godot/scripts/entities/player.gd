extends CharacterBody2D
## Phy-P1: robot caricaturesco con fisica, emociones y animaciones por frames.
## Los sprites y sus normal maps se cargan desde assets/sprites y assets/normals.

const SPEED := 200.0
const JUMP_FORCE := 420.0
const DRAG := 800.0
const BOUNCE := 0.05
const MAX_ENERGY := 100.0
const MAX_HP := 10
const FALL_DAMAGE_THRESHOLD := 500.0
const FALL_DAMAGE_MULTIPLIER := 0.012

enum EmotionalState { NORMAL, ALERT, DANGER, CONFUSED, SUCCESS, PROCESSING }
enum MovementState { IDLE, WALKING, JUMPING, FALLING }

const EMOTION_ANIMS := {
	EmotionalState.NORMAL: "normal",
	EmotionalState.ALERT: "alert",
	EmotionalState.DANGER: "danger",
	EmotionalState.CONFUSED: "confused",
	EmotionalState.SUCCESS: "success",
	EmotionalState.PROCESSING: "processing",
}

const EMOTION_COLORS := {
	EmotionalState.NORMAL: Color.WHITE,
	EmotionalState.ALERT: Color.YELLOW,
	EmotionalState.DANGER: Color(1.0, 0.2, 0.2),
	EmotionalState.CONFUSED: Color(1.0, 0.533, 0.0),
	EmotionalState.SUCCESS: Color(0.0, 1.0, 0.4),
	EmotionalState.PROCESSING: Color(0.267, 0.533, 1.0),
}

const EMOTION_SYMBOLS := {
	EmotionalState.NORMAL: "",
	EmotionalState.ALERT: "!",
	EmotionalState.DANGER: "*",
	EmotionalState.CONFUSED: "?",
	EmotionalState.SUCCESS: "+",
	EmotionalState.PROCESSING: "...",
}

var emotional_state: int = EmotionalState.NORMAL
var movement_state: int = MovementState.IDLE
var energy: float = MAX_ENERGY
var hp: int = MAX_HP
var max_hp: int = MAX_HP
var is_dead: bool = false
var is_carried: bool = false

var _sprite: AnimatedSprite2D
var _emotion_sprite: AnimatedSprite2D
var _symbol_label: Label
var _emotion_generation: int = 0
var _was_in_air: bool = false
var _peak_fall_speed: float = 0.0
var _landing_timer: float = 0.0
var _reaction_timer: float = 0.0
var _reaction_name: String = ""


func _ready() -> void:
	add_to_group("player")
	collision_layer = 2
	collision_mask = 1

	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(26, 30)
	collision.shape = shape
	add_child(collision)

	_sprite = AnimatedSprite2D.new()
	_sprite.sprite_frames = _build_body_frames()
	_sprite.animation = "idle"
	add_child(_sprite)
	_sprite.play("idle")

	_emotion_sprite = AnimatedSprite2D.new()
	_emotion_sprite.sprite_frames = _build_emotion_frames()
	_emotion_sprite.visible = false
	add_child(_emotion_sprite)

	_symbol_label = Label.new()
	_symbol_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_symbol_label.size = Vector2(40, 20)
	_symbol_label.position = Vector2(-20, -46)
	_symbol_label.add_theme_font_size_override("font_size", 12)
	add_child(_symbol_label)

	# Luz suave para realzar los normal maps del robot.
	var light := PointLight2D.new()
	light.texture = load("res://assets/sprites/lights/radial.png")
	light.color = Color(0.55, 0.85, 1.0)
	light.energy = 0.55
	light.texture_scale = 1.2
	add_child(light)

	set_emotion(EmotionalState.NORMAL)


func _physics_process(delta: float) -> void:
	if is_carried:
		velocity = Vector2.ZERO
		return

	if not is_on_floor():
		velocity.y += float(ProjectSettings.get_setting("physics/2d/default_gravity")) * delta
	velocity.x = move_toward(velocity.x, 0.0, DRAG * delta)
	move_and_slide()

	_landing_timer = maxf(0.0, _landing_timer - delta)
	if _reaction_timer > 0.0:
		_reaction_timer = maxf(0.0, _reaction_timer - delta)
		if _reaction_timer == 0.0:
			_sync_visual_state()

	_update_movement_state()
	_check_fall_damage()
	_update_animation()
	_update_visuals()


func move_left() -> void:
	velocity.x = -SPEED
	_sprite.flip_h = true
	_emotion_sprite.flip_h = true


func move_right() -> void:
	velocity.x = SPEED
	_sprite.flip_h = false
	_emotion_sprite.flip_h = false


func jump() -> bool:
	if is_on_floor() and not is_carried:
		velocity.y = -JUMP_FORCE
		_landing_timer = 0.0
		_reaction_timer = 0.0
		_sync_visual_state()
		_sprite.play("jump")
		return true
	return false


func is_grounded() -> bool:
	return is_on_floor()


func set_emotion(state: int, duration_ms: int = 0) -> void:
	emotional_state = state
	_emotion_generation += 1
	_sync_visual_state()

	if duration_ms > 0:
		var generation := _emotion_generation
		get_tree().create_timer(duration_ms / 1000.0).timeout.connect(func():
			if generation == _emotion_generation:
				set_emotion(EmotionalState.NORMAL)
		)


func play_reaction(animation_name: String, duration_ms: int = 400) -> void:
	_reaction_name = animation_name
	_reaction_timer = duration_ms / 1000.0
	_sync_visual_state()


func consume_energy(amount: float) -> bool:
	if energy < amount:
		set_emotion(EmotionalState.DANGER, 1500)
		return false
	energy -= amount
	return true


func restore_energy(amount: float) -> void:
	energy = minf(MAX_ENERGY, energy + amount)
	set_emotion(EmotionalState.SUCCESS, 1000)
	play_reaction("success", 450)


func take_damage(amount: int) -> bool:
	if is_dead:
		return true
	hp = maxi(0, hp - amount)
	set_emotion(EmotionalState.DANGER, 1000)
	play_reaction("hit", 350)
	_shake_camera(0.005 * amount)
	modulate = Color(1.0, 0.2, 0.2)
	get_tree().create_timer(0.2).timeout.connect(func(): modulate = Color.WHITE)
	if hp <= 0:
		is_dead = true
		play_reaction("death", 4000)
		return true
	return false


func heal(amount: int) -> void:
	hp = mini(max_hp, hp + amount)
	if amount >= 2:
		set_emotion(EmotionalState.SUCCESS, 800)


func get_hp_percent() -> float:
	return float(hp) / float(max_hp)


func get_energy_percent() -> float:
	return energy / MAX_ENERGY


func get_emotion_color() -> Color:
	return EMOTION_COLORS.get(emotional_state, Color.WHITE)


func _sync_visual_state() -> void:
	if _reaction_timer > 0.0 and not _reaction_name.is_empty():
		_sprite.visible = false
		_emotion_sprite.visible = true
		_emotion_sprite.play(_reaction_name)
		return

	if emotional_state == EmotionalState.NORMAL:
		_sprite.visible = true
		_emotion_sprite.visible = false
		_update_animation(true)
	else:
		_sprite.visible = false
		_emotion_sprite.visible = true
		_emotion_sprite.play(EMOTION_ANIMS.get(emotional_state, "normal"))

	_symbol_label.text = EMOTION_SYMBOLS.get(emotional_state, "")
	_symbol_label.add_theme_color_override("font_color", get_emotion_color())
	queue_redraw()


func _update_movement_state() -> void:
	var previous := movement_state
	if not is_on_floor():
		movement_state = MovementState.JUMPING if velocity.y < 0.0 else MovementState.FALLING
	elif absf(velocity.x) > 10.0:
		movement_state = MovementState.WALKING
	else:
		movement_state = MovementState.IDLE

	if previous in [MovementState.JUMPING, MovementState.FALLING] and is_on_floor():
		_landing_timer = 0.18
		_sync_visual_state()
	if previous != movement_state:
		_update_animation(true)


func _update_animation(force: bool = false) -> void:
	if emotional_state != EmotionalState.NORMAL or _reaction_timer > 0.0:
		return

	var animation := "idle"
	if _landing_timer > 0.0:
		animation = "land"
	elif not is_on_floor():
		if velocity.y < 0.0:
			if _sprite.animation != "jump":
				_sprite.play("jump")
			elif not _sprite.is_playing():
				_sprite.frame = 2 if velocity.y < -80.0 else 3
			return
		else:
			animation = "fall"
	elif movement_state == MovementState.WALKING:
		animation = "walk"

	if force or _sprite.animation != animation:
		_sprite.play(animation)


func _update_visuals() -> void:
	queue_redraw()


func _check_fall_damage() -> void:
	if not is_on_floor():
		_was_in_air = true
		_peak_fall_speed = maxf(_peak_fall_speed, velocity.y)
	elif _was_in_air:
		if _peak_fall_speed > FALL_DAMAGE_THRESHOLD:
			var damage := roundi((_peak_fall_speed - FALL_DAMAGE_THRESHOLD) * FALL_DAMAGE_MULTIPLIER)
			if damage > 0:
				take_damage(damage)
		_was_in_air = false
		_peak_fall_speed = 0.0


func _shake_camera(amount: float) -> void:
	var scene := get_tree().current_scene
	if scene == null:
		return
	var camera := scene.get_node_or_null("Camera2D")
	if camera != null and camera.has_method("shake"):
		camera.shake(amount)


func _build_body_frames() -> SpriteFrames:
	var frames := SpriteFrames.new()
	if frames.has_animation("default"):
		frames.remove_animation("default")
	_add_sheet(frames, "idle", "phyp1_idle", 8, 8.0, true)
	_add_sheet(frames, "walk", "phyp1_walk", 8, 12.0, true)
	_add_sheet(frames, "jump", "phyp1_jump", 4, 14.0, false)
	_add_sheet(frames, "fall", "phyp1_fall", 2, 8.0, true)
	_add_sheet(frames, "land", "phyp1_land", 3, 18.0, false)
	return frames


func _build_emotion_frames() -> SpriteFrames:
	var frames := SpriteFrames.new()
	if frames.has_animation("default"):
		frames.remove_animation("default")
	_add_sheet(frames, "normal", "phyp1_normal", 4, 6.0, true)
	_add_sheet(frames, "alert", "phyp1_alert", 4, 8.0, true)
	_add_sheet(frames, "danger", "phyp1_danger", 4, 10.0, true)
	_add_sheet(frames, "confused", "phyp1_confused", 4, 7.0, true)
	_add_sheet(frames, "success", "phyp1_success", 4, 8.0, true)
	_add_sheet(frames, "processing", "phyp1_processing", 4, 8.0, true)
	_add_sheet(frames, "hit", "phyp1_hit", 4, 16.0, false)
	_add_sheet(frames, "death", "phyp1_death", 6, 10.0, false)
	return frames


func _add_sheet(frames: SpriteFrames, animation: String, file: String, count: int, fps: float, loop: bool) -> void:
	frames.add_animation(animation)
	frames.set_animation_speed(animation, fps)
	frames.set_animation_loop(animation, loop)
	var sheet: Texture2D = load("res://assets/sprites/player/%s.png" % file)
	var normal_path := "res://assets/normals/player/%s_n.png" % file
	var normal_sheet: Texture2D = load(normal_path) if ResourceLoader.exists(normal_path) else null
	for i in range(count):
		var region := Rect2(i * 32, 0, 32, 32)
		frames.add_frame(animation, SpriteAssets.frame(sheet, normal_sheet, region))


func _draw() -> void:
	if emotional_state != EmotionalState.NORMAL:
		var color := get_emotion_color()
		color.a = 0.5
		draw_rect(Rect2(-17, -17, 34, 34), color, false, 2.0)