extends Control
## Pantalla de titulo con menu navegable por teclado y raton.

var menu_items: Array = []
var selected_index: int = 0
var selector: Label


func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_build_menu()


func _build_menu() -> void:
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y

	var title := UiTheme.make_label("PHY-P1", 56, Color(0.0, 1.0, 0.533), self)
	title.position = Vector2(0, height / 2.0 - 120)
	title.size = Vector2(width, 68)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var subtitle := UiTheme.make_label("Dream Protocol", 18, Color(0.533, 0.267, 1.0), self)
	subtitle.position = Vector2(0, height / 2.0 - 68)
	subtitle.size = Vector2(width, 24)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var version := UiTheme.make_label("Demo v1.0", 10, Color(0.4, 0.4, 0.533), self)
	version.position = Vector2(0, height / 2.0 - 42)
	version.size = Vector2(width, 14)
	version.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	menu_items.clear()
	var menu_y := height / 2.0 + 10.0
	var checkpoint = SaveManager.get_checkpoint_state()
	if checkpoint != null:
		var level_name: String = "The Wizard Hill" if checkpoint.get("levelId") == "magic_hill" else str(checkpoint.get("levelId", ""))
		_add_menu_item(menu_y, "Continue: %s" % level_name, _continue_game)
		menu_y += 30.0
	_add_menu_item(menu_y, "New Game: The Wizard Hill", _start_new_game)
	menu_y += 30.0
	_add_menu_item(menu_y, "Sandbox (Test Level)", _start_sandbox)

	selector = UiTheme.make_label("▶", 14, Color(0.0, 1.0, 0.533), self)
	selector.size = Vector2(16, 20)
	_update_selector()

	var footer := UiTheme.make_label("Mathematics becomes a superpower", 9, Color(0.267, 0.267, 0.4), self)
	footer.position = Vector2(0, height - 30)
	footer.size = Vector2(width, 14)
	footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	queue_redraw()


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	# Phy-P1 con su animacion idle, escalado x2 sin suavizado.
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y
	var sheet: Texture2D = SpriteAssets.load_sheet("player", "phyp1_idle")
	var frame := int(Time.get_ticks_msec() / 125) % 8
	var dest := Rect2(width / 2.0 - 32, height / 2.0 + 118, 64, 64)
	draw_texture_rect_region(sheet, dest, Rect2(frame * 32, 0, 32, 32))


func _add_menu_item(y: float, text: String, action: Callable) -> void:
	var label := UiTheme.make_label(text, 13, Color(0.533, 0.533, 0.6), self)
	label.position = Vector2(0, y)
	label.size = Vector2(get_viewport().get_visible_rect().size.x, 20)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.mouse_filter = Control.MOUSE_FILTER_STOP
	var item_index := menu_items.size()
	label.mouse_entered.connect(func():
		selected_index = item_index
		_update_selector()
	)
	label.gui_input.connect(func(event: InputEvent):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			action.call()
	)
	menu_items.append({"label": label, "action": action})


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("move_up"):
		selected_index = wrapi(selected_index - 1, 0, menu_items.size())
		_update_selector()
	elif event.is_action_pressed("move_down"):
		selected_index = wrapi(selected_index + 1, 0, menu_items.size())
		_update_selector()
	elif event.is_action_pressed("submit") or event.is_action_pressed("jump"):
		if selected_index >= 0 and selected_index < menu_items.size():
			menu_items[selected_index].action.call()


func _update_selector() -> void:
	for i in range(menu_items.size()):
		var label: Label = menu_items[i].label
		label.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533) if i == selected_index else Color(0.533, 0.533, 0.6))
	if selected_index >= 0 and selected_index < menu_items.size():
		var selected: Label = menu_items[selected_index].label
		selector.position = Vector2(selected.position.x + selected.size.x / 2.0 - selector.get_minimum_size().x / 2.0 - 16, selected.position.y)


func _continue_game() -> void:
	SceneManager.change_scene("res://scenes/preload.tscn", {"nextScene": "MagicHillScene", "continueFromCheckpoint": true})


func _start_new_game() -> void:
	SaveManager.clear_checkpoint_state()
	SceneManager.change_scene("res://scenes/preload.tscn", {"nextScene": "MagicHillScene"})


func _start_sandbox() -> void:
	SceneManager.change_scene("res://scenes/preload.tscn", {"nextScene": "GameScene"})