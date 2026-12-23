extends CanvasLayer
## Pantalla de nivel completado con evaluacion de estrellas.

var on_continue: Callable = Callable()
var _input_enabled: bool = false
var _continued: bool = false


func show_results(stars: int, challenges_solved: int, energy_remaining: int, tokens_earned: int, continue_callback: Callable) -> void:
	on_continue = continue_callback
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y

	var overlay := ColorRect.new()
	overlay.color = Color(0.039, 0.039, 0.18, 0.92)
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(overlay)

	var panel := Panel.new()
	panel.position = Vector2(width / 2.0 - 200, height / 2.0 - 150)
	panel.size = Vector2(400, 300)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.039, 0.039, 0.18, 0.95)
	style.border_color = Color(0.0, 1.0, 0.533, 0.8)
	style.set_border_width_all(2)
	style.set_corner_radius_all(12)
	panel.add_theme_stylebox_override("panel", style)
	add_child(panel)

	var title := UiTheme.make_label("LEVEL COMPLETE", 20, Color(0.0, 1.0, 0.533), self)
	title.position = Vector2(0, height / 2.0 - 120)
	title.size = Vector2(width, 28)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var subtitle := UiTheme.make_label("The Wizard Hill", 14, Color(0.667, 0.667, 0.8), self)
	subtitle.position = Vector2(0, height / 2.0 - 90)
	subtitle.size = Vector2(width, 20)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	for i in range(5):
		var star_x := width / 2.0 - 60 + i * 30
		get_tree().create_timer(0.3 + i * 0.2).timeout.connect(func():
			var filled := i < stars
			var star := UiTheme.make_label("★", 24, Color(1.0, 0.667, 0.0) if filled else Color(0.2, 0.2, 0.333), self)
			star.position = Vector2(star_x, height / 2.0 - 40)
			star.size = Vector2(28, 28)
			star.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			if filled:
				star.scale = Vector2(2, 2)
				var tween := create_tween()
				tween.tween_property(star, "scale", Vector2.ONE, 0.3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		)

	var stats := UiTheme.make_label("Challenges Solved: %d/3\nEnergy Remaining: %d%%\nTokens Earned: +%d" % [
		challenges_solved, energy_remaining, tokens_earned,
	], 11, Color(0.667, 0.667, 0.8), self)
	stats.position = Vector2(0, height / 2.0 + 20)
	stats.size = Vector2(width, 60)
	stats.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	get_tree().create_timer(2.5).timeout.connect(func():
		var prompt := UiTheme.make_label("[Press any key to continue]", 10, Color(0.4, 0.4, 0.533), self)
		prompt.position = Vector2(0, height / 2.0 + 120)
		prompt.size = Vector2(width, 16)
		prompt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_input_enabled = true
	)


func _unhandled_input(event: InputEvent) -> void:
	if not _input_enabled or _continued:
		return
	if event is InputEventKey and event.pressed:
		_continued = true
		if on_continue.is_valid():
			on_continue.call()