extends CanvasLayer
## Pantalla de Game Over con opciones de reintento y salida.

var on_retry: Callable = Callable()
var on_quit: Callable = Callable()
var _input_enabled: bool = false


func show_screen(challenges_solved: int, checkpoint_reached: bool, retry_callback: Callable, quit_callback: Callable) -> void:
	on_retry = retry_callback
	on_quit = quit_callback
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y

	var overlay := ColorRect.new()
	overlay.color = Color(0.039, 0.0, 0.063, 0.88)
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(overlay)

	var title := UiTheme.make_label("SYSTEM FAILURE", 24, Color(1.0, 0.2, 0.2), self)
	title.position = Vector2(0, height / 2.0 - 100)
	title.size = Vector2(width, 32)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var subtitle := UiTheme.make_label("Phy-P1 critical damage — mission failed", 10, Color(0.667, 0.267, 0.267), self)
	subtitle.position = Vector2(0, height / 2.0 - 70)
	subtitle.size = Vector2(width, 16)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	for i in range(5):
		var star := UiTheme.make_label("☆", 22, Color(0.2, 0.2, 0.333), self)
		star.position = Vector2(width / 2.0 - 60 + i * 30, height / 2.0 - 30)
		star.size = Vector2(26, 26)
		star.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var stats := UiTheme.make_label("Challenges Solved: %d/3\nCheckpoints Reached: %s" % [
		challenges_solved, "✓" if checkpoint_reached else "—",
	], 10, Color(0.533, 0.533, 0.6), self)
	stats.position = Vector2(0, height / 2.0 + 20)
	stats.size = Vector2(width, 40)
	stats.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var retry := UiTheme.make_label("[R]  Retry Mission", 14, Color(1.0, 0.667, 0.0), self)
	retry.position = Vector2(0, height / 2.0 + 80)
	retry.size = Vector2(width, 22)
	retry.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var quit := UiTheme.make_label("[Q]  Quit to Menu", 12, Color(0.533, 0.533, 0.6), self)
	quit.position = Vector2(0, height / 2.0 + 110)
	quit.size = Vector2(width, 20)
	quit.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	get_tree().create_timer(0.8).timeout.connect(func(): _input_enabled = true)


func _unhandled_input(event: InputEvent) -> void:
	if not _input_enabled:
		return
	if event.is_action_pressed("reset_mission"):
		if on_retry.is_valid():
			on_retry.call()
	elif event.is_action_pressed("quit_to_menu"):
		if on_quit.is_valid():
			on_quit.call()