extends CanvasLayer
## Terminal matematica en el tercio inferior de la pantalla.
## Puerto de TerminalUI.ts: salida, entrada, hints y vista previa.

const MathEngine = preload("res://scripts/math_engine/math_engine.gd")
const Hints = preload("res://scripts/math_engine/tutorial_hints.gd")
const WorldTrajectory = preload("res://scripts/ui/world_trajectory.gd")

const State = {
	"CLOSED": "closed",
	"ACTIVE": "active",
	"PROCESSING": "processing",
	"SHOWING_RESULT": "showing_result",
}

const PANEL_H_RATIO := 0.22

var state: String = State.CLOSED
var current_challenge: Dictionary = {}
var last_result: Dictionary = {}
var tutorial_mode: bool = false
var preview_origin: Vector2 = Vector2.ZERO

var _root: Control
var _objective_text: Label
var _feedback_text: Label
var _score_text: Label
var _input_line: LineEdit
var _controls_text: Label
var _hint_container: Control
var _hint_body: Label
var _preview: Node2D = null
var _invalid_char_regex := RegEx.new()
var _math_engine = MathEngine.new()

var _panel_w: float = 800.0
var _panel_h: float = 132.0
var _panel_y: float = 468.0
var _response_h: float = 72.0
var _input_h: float = 60.0


func _ready() -> void:
	_panel_w = get_viewport().get_visible_rect().size.x
	_panel_h = floor(get_viewport().get_visible_rect().size.y * PANEL_H_RATIO)
	_panel_y = get_viewport().get_visible_rect().size.y - _panel_h
	_response_h = floor(_panel_h * 0.55)
	_input_h = _panel_h - _response_h
	_invalid_char_regex.compile("[^0-9a-zA-Z+\\-*/^().= ]")
	_build_terminal()
	_build_hint_panel()
	_root.visible = false


func set_tutorial_mode(enabled: bool) -> void:
	tutorial_mode = enabled


func set_preview_origin(x: float, y: float) -> void:
	preview_origin = Vector2(x, y)


func open(challenge: Dictionary) -> void:
	if state != State.CLOSED:
		return
	current_challenge = challenge
	last_result = {}
	state = State.ACTIVE
	_input_line.text = ""
	_input_line.editable = true
	_root.visible = true
	_refresh_display()
	_input_line.grab_focus()
	EventBus.emit(EventBus.GameEvents.TERMINAL_OPENED, [{"challengeId": challenge.get("id", "")}])


func close() -> void:
	if state == State.CLOSED:
		return
	state = State.CLOSED
	_root.visible = false
	_hint_container.visible = false
	_input_line.release_focus()
	_clear_preview()
	_feedback_text.text = ""
	_score_text.text = ""
	_controls_text.text = "[Enter] Submit  |  [Tab] Close"
	_controls_text.add_theme_color_override("font_color", Color(0.267, 0.267, 0.4))
	EventBus.emit(EventBus.GameEvents.TERMINAL_CLOSED, [{"challengeId": current_challenge.get("id", "")}])


func is_open() -> bool:
	return state != State.CLOSED


func get_last_result() -> Dictionary:
	return last_result


func _input(event: InputEvent) -> void:
	if state == State.CLOSED:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_TAB:
			get_viewport().set_input_as_handled()
			close()


func _build_terminal() -> void:
	_root = Control.new()
	_root.position = Vector2(0, _panel_y)
	_root.size = Vector2(_panel_w, _panel_h)
	add_child(_root)

	var background := Panel.new()
	background.size = Vector2(_panel_w, _panel_h)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.031, 0.031, 0.078, 0.94)
	style.border_color = Color(0.0, 1.0, 0.533, 0.4)
	style.border_width_top = 2
	background.add_theme_stylebox_override("panel", style)
	_root.add_child(background)

	UiTheme.make_label(" OUTPUT ", 8, Color(0.0, 1.0, 0.533), _root).position = Vector2(14, 4)
	_objective_text = UiTheme.make_label("", 9, Color(0.533, 0.667, 0.8), _root)
	_objective_text.position = Vector2(14, 16)
	_objective_text.size = Vector2(_panel_w - 28, 20)
	_objective_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

	_feedback_text = UiTheme.make_label("", 9, Color.WHITE, _root)
	_feedback_text.position = Vector2(14, 36)
	_feedback_text.size = Vector2(_panel_w * 0.6, _response_h - 36)
	_feedback_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

	_score_text = UiTheme.make_label("", 8, Color(1.0, 0.667, 0.0), _root)
	_score_text.position = Vector2(_panel_w * 0.7, 36)
	_score_text.size = Vector2(_panel_w * 0.3 - 14, _response_h - 36)

	var separator := ColorRect.new()
	separator.color = Color(0.267, 0.533, 1.0, 0.25)
	separator.position = Vector2(8, _response_h + 2)
	separator.size = Vector2(_panel_w - 16, 1)
	_root.add_child(separator)

	UiTheme.make_label(" INPUT ", 8, Color(0.267, 0.533, 1.0), _root).position = Vector2(14, _response_h - 2)
	_input_line = LineEdit.new()
	_input_line.position = Vector2(14, _response_h + 10)
	_input_line.size = Vector2(_panel_w - 28, 24)
	_input_line.add_theme_font_override("font", UiTheme.monospace_font())
	_input_line.add_theme_font_size_override("font_size", 13)
	_input_line.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533))
	_input_line.placeholder_text = "> expression"
	_input_line.context_menu_enabled = false
	_input_line.text_changed.connect(_on_input_changed)
	_input_line.text_submitted.connect(_on_text_submitted)
	_root.add_child(_input_line)

	_controls_text = UiTheme.make_label("[Enter] Submit  |  [Tab] Close", 8, Color(0.267, 0.267, 0.4), _root)
	_controls_text.position = Vector2(14, _panel_h - 16)
	_controls_text.size = Vector2(_panel_w - 28, 12)
	_controls_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT


func _build_hint_panel() -> void:
	_hint_container = Control.new()
	_hint_container.position = Vector2(_panel_w - 252, _panel_y - 150)
	_hint_container.size = Vector2(240, 140)
	add_child(_hint_container)

	var panel := Panel.new()
	panel.size = Vector2(240, 140)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.039, 0.039, 0.18, 0.9)
	style.border_color = Color(1.0, 0.667, 0.0, 0.5)
	style.set_border_width_all(1)
	style.set_corner_radius_all(6)
	panel.add_theme_stylebox_override("panel", style)
	_hint_container.add_child(panel)

	var title := UiTheme.make_label("💡 HINT", 9, Color(1.0, 0.667, 0.0), _hint_container)
	title.position = Vector2(0, 8)
	title.size = Vector2(240, 14)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	_hint_body = UiTheme.make_label("", 9, Color(0.8, 0.8, 0.667), _hint_container)
	_hint_body.position = Vector2(10, 26)
	_hint_body.size = Vector2(220, 106)
	_hint_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint_container.visible = false


func _on_input_changed(new_text: String) -> void:
	if state != State.ACTIVE:
		return
	var sanitized := _invalid_char_regex.sub(new_text, "", true)
	if sanitized != new_text:
		_input_line.text = sanitized
		_input_line.caret_column = sanitized.length()
	_update_live_preview()


func _on_text_submitted(_text: String) -> void:
	if state == State.ACTIVE:
		_submit_expression()
	elif state == State.SHOWING_RESULT:
		if last_result.get("goalReached", false):
			close()
		else:
			state = State.ACTIVE
			_input_line.text = ""
			_feedback_text.text = ""
			_score_text.text = ""
			_clear_preview()
			_refresh_display()


func _refresh_display() -> void:
	if current_challenge.is_empty():
		return
	_objective_text.text = "%s\nConcept: %s  |  Ops: %s" % [
		current_challenge.get("objective", ""),
		current_challenge.get("concept", "functions"),
		" ".join(current_challenge.get("allowedOperations", [])),
	]
	if state == State.PROCESSING:
		_input_line.placeholder_text = "> Calculating..."
	else:
		_input_line.placeholder_text = "> expression"
	_update_hint_panel()


func _update_hint_panel() -> void:
	if not tutorial_mode or current_challenge.is_empty():
		_hint_container.visible = false
		return
	var hint := Hints.format_hint(current_challenge.get("id", ""))
	if hint.is_empty():
		_hint_container.visible = false
		return

	var concept := ""
	var patterns: Array[String] = []
	var tip := ""
	for line in hint.split("\n"):
		var trimmed := line.strip_edges()
		if trimmed.is_empty() or trimmed.begins_with("┌") or trimmed.begins_with("└"):
			continue
		if trimmed.begins_with("→"):
			if patterns.size() < 2:
				patterns.append(trimmed)
		elif trimmed.begins_with("Tip:"):
			tip = trimmed
		elif trimmed.begins_with("Try structures"):
			continue
		elif concept.is_empty() and trimmed.length() > 4:
			concept = trimmed

	var display := concept
	if not patterns.is_empty():
		display += "\n\nTry:\n" + "\n".join(patterns)
	if not tip.is_empty():
		display += "\n\n" + tip
	_hint_body.text = display
	_hint_container.visible = true


func _submit_expression() -> void:
	if current_challenge.is_empty() or _input_line.text.strip_edges().is_empty():
		return
	state = State.PROCESSING
	_input_line.editable = false
	_refresh_display()

	var expression := _input_line.text
	get_tree().create_timer(0.3).timeout.connect(func():
		var result := _math_engine.evaluate(expression, current_challenge)
		last_result = result
		state = State.SHOWING_RESULT
		_input_line.editable = true
		_input_line.text = ""
		_input_line.grab_focus()
		_show_result(result)
		if result.get("goalReached", false):
			EventBus.emit(EventBus.GameEvents.SOLUTION_VALID, [{"challengeId": current_challenge.get("id", ""), "result": result}])
			get_tree().create_timer(1.0).timeout.connect(func():
				if state == State.SHOWING_RESULT:
					close()
			)
		else:
			EventBus.emit(EventBus.GameEvents.SOLUTION_FAILED, [{"challengeId": current_challenge.get("id", ""), "result": result}])
	)


func _show_result(result: Dictionary) -> void:
	var color_map := {
		"success": Color(0.0, 1.0, 0.4),
		"partial": Color(1.0, 0.667, 0.0),
		"hint": Color(0.267, 0.533, 1.0),
		"error": Color(1.0, 0.267, 0.267),
	}
	_feedback_text.add_theme_color_override("font_color", color_map.get(result.feedback.type, Color.WHITE))
	var message: String = result.feedback.message
	if result.feedback.get("details", null) != null:
		message += "\n" + str(result.feedback.details)
	_feedback_text.text = message

	if result.get("valid", false) and result.score.overall > 0:
		_score_text.text = "Accuracy:%d%%\nEfficiency:%d%%\nCreativity:%d%%\nOverall:%d%%" % [
			result.score.accuracy, result.score.efficiency, result.score.creativity, result.score.overall,
		]

	if not result.get("trajectory", []).is_empty():
		_draw_confirmed_trajectory(result.trajectory)

	if result.get("goalReached", false):
		_controls_text.text = "[Enter] Complete  |  [Tab] Close"
		_controls_text.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533))
	else:
		_controls_text.text = "[Enter] Retry  |  [Tab] Close"
		_controls_text.add_theme_color_override("font_color", Color(1.0, 0.667, 0.0))


func _update_live_preview() -> void:
	_clear_preview()
	if current_challenge.is_empty() or _input_line.text.strip_edges().is_empty():
		return
	var engine := _math_engine
	var preview_context := current_challenge.duplicate(true)
	preview_context["id"] = "__preview__"
	var result := engine.evaluate(_input_line.text, preview_context)
	engine.reset_attempts("__preview__")
	if not result.get("valid", false) or result.get("trajectory", []).size() < 2:
		return
	_ensure_preview()
	_preview.set_trajectory(
		result.trajectory,
		preview_origin,
		Color(0.0, 0.808, 0.82),
		0.45,
		2.5,
		current_challenge.get("targetPoints", [])
	)


func _draw_confirmed_trajectory(points: Array) -> void:
	_ensure_preview()
	_preview.set_trajectory(
		points,
		preview_origin,
		Color(0.0, 1.0, 0.533),
		0.85,
		3.0,
		current_challenge.get("targetPoints", [])
	)


func _ensure_preview() -> void:
	if _preview != null and is_instance_valid(_preview):
		return
	_preview = WorldTrajectory.new()
	_preview.z_index = 5
	var scene := get_tree().current_scene
	if scene != null:
		scene.add_child(_preview)


func _clear_preview() -> void:
	if _preview != null and is_instance_valid(_preview):
		_preview.clear()