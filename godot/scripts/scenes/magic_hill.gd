extends Node2D
## The Wizard Hill: nivel principal con tres desafios de funciones,
## checkpoints, dron de transporte y cinematicas.

const Player = preload("res://scripts/entities/player.gd")
const Drone = preload("res://scripts/entities/drone.gd")
const LevelLoader = preload("res://scripts/systems/level_loader.gd")
const TerminalUI = preload("res://scripts/ui/terminal_ui.gd")
const TrajectoryRenderer = preload("res://scripts/systems/trajectory_renderer.gd")
const PauseMenu = preload("res://scripts/ui/pause_menu.gd")
const DialogueBox = preload("res://scripts/ui/dialogue_box.gd")
const Hud = preload("res://scripts/ui/hud.gd")
const GameCamera = preload("res://scripts/systems/game_camera.gd")
const LayeredStage = preload("res://scripts/scenes/layered_stage.gd")
const StageForeground = preload("res://scripts/scenes/stage_foreground.gd")
const StageLighting = preload("res://scripts/scenes/stage_lighting.gd")
const StageDressing = preload("res://scripts/systems/stage_dressing.gd")
const PlatformDepth = preload("res://scripts/scenes/platform_depth.gd")
const SummitDecoration = preload("res://scripts/scenes/summit_decoration.gd")
const PermanentTrajectory = preload("res://scripts/scenes/permanent_trajectory.gd")
const HatCinematic = preload("res://scripts/cinematics/hat_cinematic.gd")
const EscapeCinematic = preload("res://scripts/cinematics/escape_cinematic.gd")
const DeathScreen = preload("res://scripts/ui/death_screen.gd")
const LevelComplete = preload("res://scripts/ui/level_complete.gd")

var player: CharacterBody2D
var drone: Node2D
var level: Dictionary
var level_loader: Node
var terminal_ui: CanvasLayer
var trajectory_renderer: Node2D
var pause_menu: CanvasLayer
var dialogue_box: CanvasLayer
var hud: CanvasLayer
var camera: Camera2D

var challenges_solved: int = 0
var hat_collected: bool = false
var cinematic_active: bool = false
var last_activated_checkpoint: Variant = null
var continue_state: Variant = null


func _ready() -> void:
	var data: Dictionary = MagicHillData.get_data()
	var world_width: float = data.worldWidth
	var world_height: float = data.worldHeight

	# Decoracion por capas con parallax y profundidad.
	add_child(LayeredStage.new())
	add_child(StageForeground.new())
	var lighting = StageLighting.new()
	add_child(lighting)
	lighting.setup(data)
	var dressing = StageDressing.new()
	add_child(dressing)
	dressing.build(data.get("decorations", []), self)
	var depth = PlatformDepth.new()
	depth.platforms = data.platforms
	add_child(depth)
	add_child(SummitDecoration.new())

	# Mundo y entidades.
	level_loader = LevelLoader.new()
	add_child(level_loader)
	level = level_loader.load_level(data, self)

	player = Player.new()
	player.position = Vector2(data.playerSpawn.x, data.playerSpawn.y)
	add_child(player)

	drone = Drone.new()
	add_child(drone)

	_create_world_bounds(world_width, world_height)
	_create_death_zone(world_width, world_height)

	camera = GameCamera.new()
	camera.name = "Camera2D"
	camera.limit_left = 0
	camera.limit_top = -400
	camera.limit_right = int(world_width)
	camera.limit_bottom = int(world_height)
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 5.0
	camera.position = player.position
	add_child(camera)
	camera.make_current()

	# UI.
	terminal_ui = TerminalUI.new()
	add_child(terminal_ui)
	trajectory_renderer = TrajectoryRenderer.new()
	trajectory_renderer.z_index = 5
	add_child(trajectory_renderer)
	pause_menu = PauseMenu.new()
	add_child(pause_menu)
	dialogue_box = DialogueBox.new()
	add_child(dialogue_box)
	pause_menu.set_block_check(func(): return terminal_ui.is_open() or dialogue_box.is_active())
	hud = Hud.new()
	add_child(hud)
	hud.setup("THE WIZARD HILL", "WASD: Move | Space: Jump | E: Interact")

	EventBus.on(EventBus.GameEvents.SOLUTION_VALID, _on_solution_valid)
	EventBus.on(EventBus.GameEvents.SOLUTION_FAILED, _on_solution_failed)
	EventBus.on(EventBus.GameEvents.TERMINAL_CLOSED, _on_terminal_closed)

	# Continuacion desde checkpoint.
	var scene_data := SceneManager.consume_data()
	if scene_data.get("continueFromCheckpoint", false):
		continue_state = SaveManager.get_checkpoint_state()
	if continue_state != null:
		_restore_from_checkpoint(continue_state)
		continue_state = null

	SceneManager.fade_in(800)
	SaveManager.start_auto_save(15000)


func _process(_delta: float) -> void:
	if cinematic_active or pause_menu.is_open() or dialogue_box.is_active():
		return
	if player.is_dead:
		_handle_player_death()
		return
	if not terminal_ui.is_open():
		_handle_input()
	_update_world_objects()
	_check_drone_boarding()
	if not drone.is_carrying() and player.is_carried:
		player.is_carried = false
	hud.update_hud(player, challenges_solved, 3)
	camera.position = player.position


func _physics_process(delta: float) -> void:
	if cinematic_active or pause_menu.is_open() or dialogue_box.is_active():
		return
	for obstacle in level.obstacles:
		if obstacle.overlaps_body(player):
			_handle_obstacle_contact(obstacle.config.get("damage", 5), obstacle.config.get("type", "barrier"), delta)
	for enemy in level.get("enemies", []):
		if enemy.overlaps_body(player):
			_handle_obstacle_contact(enemy.get_damage() * 5, "spike", delta)


func _draw() -> void:
	# Oscurecimiento del fondo del mundo.
	draw_rect(Rect2(0, 1160, 3600, 60), Color(0.0, 0.0, 0.0, 0.8), true)
	draw_rect(Rect2(0, 1120, 3600, 40), Color(0.0, 0.0, 0.0, 0.4), true)


func _handle_input() -> void:
	if Input.is_action_pressed("move_left"):
		player.move_left()
	elif Input.is_action_pressed("move_right"):
		player.move_right()
	if Input.is_action_just_pressed("jump"):
		player.jump()
	if Input.is_action_just_pressed("interact"):
		_handle_interaction()


func _update_world_objects() -> void:
	for checkpoint in level.checkpoints:
		if not checkpoint.activated and checkpoint.overlaps_body(player):
			_handle_checkpoint(checkpoint)
	for trigger in level.triggers:
		if trigger.overlaps_body(player):
			var result = trigger.try_trigger()
			if result != null:
				_handle_trigger(result)
	for interactive in level.interactives:
		interactive.update_player_position(player.global_position)


func _handle_obstacle_contact(damage: float, type: String, delta: float) -> void:
	if type == "spike":
		if player.emotional_state != Player.EmotionalState.DANGER:
			var died: bool = player.take_damage(ceili(damage / 5.0))
			if died:
				_handle_player_death()
	else:
		player.consume_energy(damage * delta)
	if player.is_dead:
		_handle_player_death()


func _handle_checkpoint(checkpoint: Node) -> void:
	checkpoint.activate()
	last_activated_checkpoint = checkpoint.id
	player.set_emotion(Player.EmotionalState.SUCCESS, 1000)
	hud.show_notification("Checkpoint activated — progress saved", Color(0.0, 1.0, 0.533))
	var state := {
		"levelId": "magic_hill",
		"checkpointId": checkpoint.id,
		"playerX": player.position.x,
		"playerY": player.position.y,
		"hp": player.hp,
		"energy": player.energy,
		"challengesSolved": challenges_solved,
		"timestamp": int(Time.get_unix_time_from_system() * 1000),
	}
	SaveManager.set_checkpoint("magic_hill", checkpoint.id)
	SaveManager.save_checkpoint_state(state)


func _handle_trigger(result: Dictionary) -> void:
	var event_name: String = result.eventName
	if event_name == "hat_reached" and not hat_collected:
		hat_collected = true
		_start_hat_cinematic()
	elif event_name == "level_intro":
		player.set_emotion(Player.EmotionalState.ALERT)
		dialogue_box.show_dialogue([
			{"speaker": "Transmission", "text": str(result.data.get("message", "")), "side": "left"},
			{"speaker": "Phy-P1", "text": "Processing... Mission accepted.", "side": "right"},
		], func(): player.set_emotion(Player.EmotionalState.NORMAL))
	elif event_name == "challenge_hint":
		player.set_emotion(Player.EmotionalState.ALERT)
		dialogue_box.show_dialogue([
			{"speaker": "System", "text": str(result.data.get("message", "")), "side": "left"},
			{"speaker": "Phy-P1", "text": "Analyzing... Searching for solution.", "side": "right"},
		], func(): player.set_emotion(Player.EmotionalState.NORMAL))


func _handle_interaction() -> void:
	if terminal_ui.is_open():
		return
	for interactive in level.interactives:
		if not interactive.is_player_near:
			continue
		var result: Dictionary = interactive.interact()
		if result.type == "terminal":
			var d: Dictionary = result.data
			terminal_ui.set_tutorial_mode(pause_menu.is_tutorial_mode())
			terminal_ui.set_preview_origin(player.position.x + 20, player.position.y - 10)
			terminal_ui.open({
				"id": d.get("challenge", result.id),
				"concept": d.get("concept", "functions"),
				"allowedOperations": d.get("allowedOperations", ["+", "-", "*", "^"]),
				"objective": d.get("objective", "Reach the target"),
				"targetPoints": [{"x": d.get("targetX", 5), "y": d.get("targetY", 5)}],
				"xRange": d.get("xRange", {"min": 0, "max": 10, "step": 0.5}),
			})
			player.set_emotion(Player.EmotionalState.PROCESSING)
		elif result.type == "item":
			if result.data.get("isMagicHat", false):
				return
			var energy: int = result.data.get("restoreEnergy", 0)
			if energy > 0:
				player.restore_energy(energy)
				hud.show_notification("Energy +%d" % energy, Color(0.0, 1.0, 0.667), 1500)
		break


func _on_solution_valid(data: Variant) -> void:
	challenges_solved += 1
	player.set_emotion(Player.EmotionalState.SUCCESS, 3000)
	hud.show_notification("Challenge solved! (%d/3) — Drone incoming!" % challenges_solved, Color(0.0, 1.0, 0.4))

	var terminal_config: Dictionary = {}
	for config in MagicHillData.get_data().interactives:
		if config.get("type") == "terminal" and config.data.get("challenge") == data.challengeId:
			terminal_config = config
			break
	var trajectory: Array = data.result.get("trajectory", [])
	if terminal_config.is_empty() or trajectory.size() <= 1:
		return

	var drone_mode: String = terminal_config.data.get("droneMode", "hook")
	var origin_x := player.position.x + 20.0
	var origin_y := player.position.y
	var checkpoints: Array = MagicHillData.get_data().checkpoints
	var next_checkpoint: Variant = null
	for checkpoint in checkpoints:
		if checkpoint.x > terminal_config.x:
			next_checkpoint = checkpoint
			break
	var destination_x: float = next_checkpoint.x if next_checkpoint != null else origin_x + 600.0
	var destination_y: float = next_checkpoint.y if next_checkpoint != null else origin_y

	var world_path: Array = []
	for point in trajectory:
		world_path.append({"x": origin_x + point.x * 15.0, "y": origin_y - point.y * 15.0})
	_draw_permanent_trajectory(world_path)

	get_tree().create_timer(1.0).timeout.connect(func():
		drone.activate(player.position.x, player.position.y, drone_mode, destination_x, destination_y, func():
			player.set_emotion(Player.EmotionalState.SUCCESS, 1500)
			hud.show_notification("Transport complete!", Color(0.0, 1.0, 0.533))
		)
		dialogue_box.show_dialogue([
			{"speaker": "Drone-X1", "text": "System dispatch received. Transport unit online. Trajectory locked.", "side": "left"},
			{"speaker": "Phy-P1", "text": "Ally detected... Ready to board.", "side": "right"},
			{
				"speaker": "Drone-X1",
				"text": "Hook mode engaged. Approach for extraction." if drone_mode == "hook" else "Platform mode active. Board when ready.",
				"side": "left",
			},
		])
	)


func _draw_permanent_trajectory(world_path: Array) -> void:
	var trajectory = PermanentTrajectory.new()
	trajectory.setup(world_path)
	add_child(trajectory)


func _check_drone_boarding() -> void:
	if not drone.is_ready_to_board():
		return
	if player.position.distance_to(drone.position) < 50.0:
		drone.start_transport(player)
		player.set_emotion(Player.EmotionalState.PROCESSING)
		hud.show_notification("Transporting...", Color(0.267, 0.533, 1.0))


func _on_solution_failed(_data: Variant) -> void:
	player.set_emotion(Player.EmotionalState.CONFUSED, 2000)


func _on_terminal_closed(_data: Variant) -> void:
	player.set_emotion(Player.EmotionalState.NORMAL)


func _handle_player_death() -> void:
	if cinematic_active:
		return
	cinematic_active = true
	player.velocity = Vector2.ZERO
	get_tree().create_timer(0.6).timeout.connect(func():
		var screen = DeathScreen.new()
		add_child(screen)
		screen.show_screen(challenges_solved, last_activated_checkpoint != null, _cleanup_and_restart, _cleanup_and_quit)
	)


func _cleanup_and_restart() -> void:
	_cleanup()
	SceneManager.restart_scene()


func _cleanup_and_quit() -> void:
	_cleanup()
	SceneManager.change_scene("res://scenes/boot.tscn")


func _start_hat_cinematic() -> void:
	cinematic_active = true
	player.velocity = Vector2.ZERO
	player.set_emotion(Player.EmotionalState.ALERT)
	EventBus.emit(EventBus.GameEvents.CINEMATIC_STARTED, [{"id": "hat_activation"}])
	var cinematic = HatCinematic.new()
	add_child(cinematic)
	cinematic.play(player, func():
		EventBus.emit(EventBus.GameEvents.CINEMATIC_ENDED, [{"id": "hat_activation"}])
		_show_level_complete()
	)


func _show_level_complete() -> void:
	var energy_bonus := 1 if player.get_energy_percent() > 0.5 else 0
	var challenge_bonus := 1 if challenges_solved >= 3 else 0
	var stars := mini(5, 2 + energy_bonus + challenge_bonus + (1 if challenges_solved >= 2 else 0))
	SaveManager.complete_level("magic_hill", stars)
	SaveManager.add_tokens(stars * 25)
	SaveManager.clear_checkpoint_state()

	var screen = LevelComplete.new()
	add_child(screen)
	screen.show_results(stars, challenges_solved, roundi(player.energy), stars * 25, _start_escape_cinematic)


func _start_escape_cinematic() -> void:
	_cleanup_events()
	SaveManager.stop_auto_save()
	cinematic_active = true
	camera.position_smoothing_enabled = false
	var layer := CanvasLayer.new()
	layer.layer = 500
	add_child(layer)
	var cinematic = EscapeCinematic.new()
	layer.add_child(cinematic)
	cinematic.play(func(): SceneManager.change_scene("res://scenes/boot.tscn"))


func _restore_from_checkpoint(state: Dictionary) -> void:
	player.position = Vector2(state.get("playerX", 80), state.get("playerY", 1050))
	player.velocity = Vector2.ZERO
	player.hp = state.get("hp", player.max_hp)
	player.energy = state.get("energy", 100.0)
	challenges_solved = state.get("challengesSolved", 0)
	last_activated_checkpoint = state.get("checkpointId", null)

	var checkpoint_order: Array = MagicHillData.get_data().checkpoints
	var saved_index := _find_checkpoint_index(checkpoint_order, str(state.get("checkpointId", "")))
	for checkpoint in level.checkpoints:
		var cp_index := _find_checkpoint_index(checkpoint_order, checkpoint.id)
		if cp_index != -1 and saved_index != -1 and cp_index <= saved_index:
			checkpoint.activate()
	hud.show_notification("Progress restored", Color(0.0, 1.0, 0.533), 2000)


func _find_checkpoint_index(checkpoints: Array, checkpoint_id: String) -> int:
	for i in range(checkpoints.size()):
		if str(checkpoints[i].id) == checkpoint_id:
			return i
	return -1


func _create_world_bounds(world_width: float, world_height: float) -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)
	var top := -400.0
	var height := world_height - top
	_add_wall(body, Vector2(-50, top + height / 2.0), Vector2(100, height))
	_add_wall(body, Vector2(world_width + 50, top + height / 2.0), Vector2(100, height))
	_add_wall(body, Vector2(world_width / 2.0, top - 50), Vector2(world_width + 200, 100))


func _add_wall(body: StaticBody2D, center: Vector2, size: Vector2) -> void:
	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = size
	collision.shape = shape
	collision.position = center
	body.add_child(collision)


func _create_death_zone(world_width: float, world_height: float) -> void:
	var zone := Area2D.new()
	zone.position = Vector2(world_width / 2.0, world_height + 20.0)
	zone.collision_layer = 0
	zone.collision_mask = 2
	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(world_width, 40)
	collision.shape = shape
	zone.add_child(collision)
	add_child(zone)
	zone.body_entered.connect(func(body: Node):
		if body.is_in_group("player") and not player.is_dead:
			player.is_dead = true
			player.take_damage(player.max_hp)
			_handle_player_death()
	)


func _cleanup_events() -> void:
	EventBus.off(EventBus.GameEvents.SOLUTION_VALID, _on_solution_valid)
	EventBus.off(EventBus.GameEvents.SOLUTION_FAILED, _on_solution_failed)
	EventBus.off(EventBus.GameEvents.TERMINAL_CLOSED, _on_terminal_closed)


func _cleanup() -> void:
	_cleanup_events()
	SaveManager.stop_auto_save()


func _exit_tree() -> void:
	_cleanup()