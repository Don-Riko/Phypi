extends CanvasLayer
## Menu de pausa [Esc] con reinicio, salida y modo tutorial.

var is_visible: bool = false
var tutorial_enabled: bool = false
var block_check: Callable = Callable()

var _root: Control
var _tutorial_status: Label


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	tutorial_enabled = SaveManager.get_data().get("settings", {}).get("tutorialMode", false)
	_build_ui()
	_root.visible = false


func set_block_check(callback: Callable) -> void:
	block_check = callback


func is_open() -> bool:
	return is_visible


func is_tutorial_mode() -> bool:
	return tutorial_enabled


func toggle() -> void:
	if is_visible:
		hide_menu()
	else:
		show_menu()


func show_menu() -> void:
	is_visible = true
	_root.visible = true
	get_tree().paused = true
	_update_tutorial_status()


func hide_menu() -> void:
	is_visible = false
	_root.visible = false
	get_tree().paused = false


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause"):
		if not is_visible and block_check.is_valid() and block_check.call():
			return
		toggle()
		get_viewport().set_input_as_handled()
	elif is_visible and event.is_action_pressed("reset_mission"):
		_reset_mission()
	elif is_visible and event.is_action_pressed("quit_to_menu"):
		_quit_to_menu()
	elif is_visible and event.is_action_pressed("toggle_tutorial"):
		_toggle_tutorial()


func _build_ui() -> void:
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_root)

	var overlay := ColorRect.new()
	overlay.color = Color(0.0, 0.0, 0.0, 0.8)
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.add_child(overlay)

	var panel := Panel.new()
	panel.position = Vector2(width / 2.0 - 180, height / 2.0 - 140)
	panel.size = Vector2(360, 280)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.039, 0.039, 0.18, 0.95)
	style.border_color = Color(0.533, 0.267, 1.0, 0.7)
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	panel.add_theme_stylebox_override("panel", style)
	_root.add_child(panel)

	var title := UiTheme.make_label("▌▌ PAUSED", 20, Color(0.533, 0.267, 1.0), _root)
	title.position = Vector2(0, height / 2.0 - 110)
	title.size = Vector2(width, 28)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var options := [
		{"key": "R", "label": "Reset Mission", "color": Color(1.0, 0.4, 0.267)},
		{"key": "Q", "label": "Quit to Main Menu", "color": Color(1.0, 0.667, 0.0)},
		{"key": "T", "label": "Tutorial Mode", "color": Color(0.0, 1.0, 0.533)},
	]
	for i in range(options.size()):
		var option: Dictionary = options[i]
		var y: float = height / 2.0 - 50 + i * 50
		var key_label := UiTheme.make_label("[%s]" % option.key, 16, option.color, _root)
		key_label.position = Vector2(width / 2.0 - 120, y)
		key_label.size = Vector2(60, 24)
		var text_label := UiTheme.make_label(option.label, 14, Color(0.8, 0.8, 0.933), _root)
		text_label.position = Vector2(width / 2.0 - 70, y)
		text_label.size = Vector2(200, 24)

	_tutorial_status = UiTheme.make_label("", 12, Color(0.0, 1.0, 0.533), _root)
	_tutorial_status.position = Vector2(width / 2.0 + 40, height / 2.0 + 50)
	_tutorial_status.size = Vector2(90, 20)
	_tutorial_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_update_tutorial_status()

	var hint := UiTheme.make_label("Tutorial Mode shows formula structure hints\nin terminals without giving exact answers.", 9, Color(0.4, 0.4, 0.533), _root)
	hint.position = Vector2(0, height / 2.0 + 90)
	hint.size = Vector2(width, 30)
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var footer := UiTheme.make_label("[Esc] Resume", 10, Color(0.333, 0.333, 0.467), _root)
	footer.position = Vector2(0, height / 2.0 + 120)
	footer.size = Vector2(width, 16)
	footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER


func _reset_mission() -> void:
	hide_menu()
	SaveManager.stop_auto_save()
	SceneManager.restart_scene()


func _quit_to_menu() -> void:
	hide_menu()
	SaveManager.stop_auto_save()
	EventBus.clear()
	SceneManager.change_scene("res://scenes/boot.tscn")


func _toggle_tutorial() -> void:
	tutorial_enabled = not tutorial_enabled
	_update_tutorial_status()
	SaveManager.update_settings({"tutorialMode": tutorial_enabled})


func _update_tutorial_status() -> void:
	_tutorial_status.text = "[ON]" if tutorial_enabled else "[OFF]"
	_tutorial_status.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533) if tutorial_enabled else Color(1.0, 0.267, 0.267))