extends Node2D
## Escena sandbox de pruebas. Equivale a GameScene.ts.

const Player = preload("res://scripts/entities/player.gd")
const LevelLoader = preload("res://scripts/systems/level_loader.gd")
const TerminalUI = preload("res://scripts/ui/terminal_ui.gd")
const TrajectoryRenderer = preload("res://scripts/systems/trajectory_renderer.gd")
const PauseMenu = preload("res://scripts/ui/pause_menu.gd")
const Hud = preload("res://scripts/ui/hud.gd")
const GameCamera = preload("res://scripts/systems/game_camera.gd")
const GridBackground = preload("res://scripts/scenes/grid_background.gd")
const LayeredStage = preload("res://scripts/scenes/layered_stage.gd")
const StageForeground = preload("res://scripts/scenes/stage_foreground.gd")
const StageLighting = preload("res://scripts/scenes/stage_lighting.gd")
const StageDressing = preload("res://scripts/systems/stage_dressing.gd")

var player: CharacterBody2D
var level: Dictionary
var level_loader: Node
var terminal_ui: CanvasLayer
var trajectory_renderer: Node2D
var pause_menu: CanvasLayer
var hud: CanvasLayer
var camera: Camera2D
var world_width: float = 2400.0
var world_height: float = 800.0


func _ready() -> void:
	var data: Dictionary = TestLevelData.get_data()
	world_width = data.worldWidth
	world_height = data.worldHeight

	level_loader = LevelLoader.new()
	add_child(level_loader)
	level = level_loader.load_level(data, self)

	add_child(LayeredStage.new())
	add_child(StageForeground.new())
	var lighting = StageLighting.new()
	add_child(lighting)
	lighting.setup(data)
	var dressing = StageDressing.new()
	add_child(dressing)
	dressing.build(data.get("decorations", []), self)
	var grid = GridBackground.new()
	grid.width = world_width
	grid.height = world_height
	grid.modulate.a = 0.35
	add_child(grid)

	terminal_ui = TerminalUI.new()
	add_child(terminal_ui)
	trajectory_renderer = TrajectoryRenderer.new()
	trajectory_renderer.z_index = 5
	add_child(trajectory_renderer)
	pause_menu = PauseMenu.new()
	add_child(pause_menu)
	pause_menu.set_block_check(func(): return terminal_ui.is_open())

	player = Player.new()
	player.position = Vector2(data.playerSpawn.x, data.playerSpawn.y)
	add_child(player)

	camera = GameCamera.new()
	camera.name = "Camera2D"
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = int(world_width)
	camera.limit_bottom = int(world_height)
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 5.0
	add_child(camera)
	camera.make_current()

	hud = Hud.new()
	add_child(hud)
	hud.setup("PHY-P1 // Demo v1.0", "WASD/Arrows: Move | Space: Jump | E: Interact | 1-6: Emotions")

	EventBus.on(EventBus.GameEvents.SOLUTION_VALID, _on_solution_valid)
	EventBus.on(EventBus.GameEvents.SOLUTION_FAILED, _on_solution_failed)
	EventBus.on(EventBus.GameEvents.TERMINAL_CLOSED, _on_terminal_closed)
	SceneManager.fade_in(500)


func _process(_delta: float) -> void:
	if pause_menu.is_open():
		return
	if not terminal_ui.is_open():
		_handle_input()
	_update_world_objects()
	hud.update_hud(player, 0, 0)


func _physics_process(delta: float) -> void:
	if pause_menu.is_open():
		return
	for obstacle in level.obstacles:
		if obstacle.overlaps_body(player):
			_handle_obstacle_contact(obstacle.config.get("damage", 5), obstacle.config.get("type", "barrier"), delta)
	for enemy in level.get("enemies", []):
		if enemy.overlaps_body(player):
			_handle_obstacle_contact(enemy.get_damage() * 5, "spike", delta)


func _handle_input() -> void:
	if Input.is_action_pressed("move_left"):
		player.move_left()
	elif Input.is_action_pressed("move_right"):
		player.move_right()
	if Input.is_action_just_pressed("jump"):
		player.jump()
	if Input.is_action_just_pressed("interact"):
		_handle_interaction()
	if Input.is_action_just_pressed("emotion_normal"):
		player.set_emotion(Player.EmotionalState.NORMAL)
	if Input.is_action_just_pressed("emotion_alert"):
		player.set_emotion(Player.EmotionalState.ALERT, 2000)
	if Input.is_action_just_pressed("emotion_danger"):
		player.set_emotion(Player.EmotionalState.DANGER, 2000)
	if Input.is_action_just_pressed("emotion_confused"):
		player.set_emotion(Player.EmotionalState.CONFUSED, 2000)
	if Input.is_action_just_pressed("emotion_success"):
		player.set_emotion(Player.EmotionalState.SUCCESS, 2000)
	if Input.is_action_just_pressed("emotion_processing"):
		player.set_emotion(Player.EmotionalState.PROCESSING, 2000)


func _update_world_objects() -> void:
	for checkpoint in level.checkpoints:
		if not checkpoint.activated and checkpoint.overlaps_body(player):
			checkpoint.activate()
			player.set_emotion(Player.EmotionalState.SUCCESS, 1500)
	for trigger in level.triggers:
		if trigger.overlaps_body(player):
			trigger.try_trigger()
	for interactive in level.interactives:
		interactive.update_player_position(player.global_position)
	camera.position = player.position


func _handle_obstacle_contact(damage: float, type: String, delta: float) -> void:
	if type == "spike":
		if player.emotional_state != Player.EmotionalState.DANGER:
			player.take_damage(ceili(damage / 5.0))
	else:
		player.consume_energy(damage * delta)


func _handle_interaction() -> void:
	if terminal_ui.is_open():
		return
	for interactive in level.interactives:
		if not interactive.is_player_near:
			continue
		var result: Dictionary = interactive.interact()
		if result.type == "terminal":
			terminal_ui.set_tutorial_mode(pause_menu.is_tutorial_mode())
			terminal_ui.set_preview_origin(player.position.x + 20, player.position.y - 10)
			terminal_ui.open({
				"id": result.data.get("challenge", result.id),
				"concept": "functions",
				"allowedOperations": ["+", "-", "*", "/", "^", "(", ")"],
				"objective": "Create a trajectory to reach the target platform",
				"targetPoints": [{"x": 5, "y": 7}],
				"xRange": {"min": -2, "max": 10, "step": 0.25},
			})
			player.set_emotion(Player.EmotionalState.PROCESSING)
		elif result.type == "item":
			var energy: int = result.data.get("restoreEnergy", 0)
			if energy > 0:
				player.restore_energy(energy)
		else:
			player.set_emotion(Player.EmotionalState.ALERT, 1500)
		break


func _on_solution_valid(data: Variant) -> void:
	var result: Dictionary = data.result
	player.set_emotion(Player.EmotionalState.SUCCESS, 3000)
	if not result.get("trajectory", []).is_empty():
		for interactive in level.interactives:
			if interactive.is_player_near and interactive.type == "terminal":
				trajectory_renderer.show_trajectory(result.trajectory, interactive.position.x, interactive.position.y, 15)
				break


func _on_solution_failed(_data: Variant) -> void:
	player.set_emotion(Player.EmotionalState.CONFUSED, 2000)


func _on_terminal_closed(_data: Variant) -> void:
	player.set_emotion(Player.EmotionalState.NORMAL)


func _exit_tree() -> void:
	EventBus.off(EventBus.GameEvents.SOLUTION_VALID, _on_solution_valid)
	EventBus.off(EventBus.GameEvents.SOLUTION_FAILED, _on_solution_failed)
	EventBus.off(EventBus.GameEvents.TERMINAL_CLOSED, _on_terminal_closed)