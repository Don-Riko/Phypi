extends CanvasLayer
## Caja de dialogo con efecto maquina de escribir y avatares.
## Puerto de DialogueBox.ts.

const Avatar = preload("res://scripts/ui/dialogue_avatar.gd")

const BOX_H := 100.0
const AVATAR_SIZE := 48.0
const PADDING := 12.0
const CHAR_DELAY := 0.03

var is_visible: bool = false
var is_typing: bool = false
var message_queue: Array = []
var current_message: Dictionary = {}
var full_text: String = ""
var displayed_chars: int = 0
var on_complete: Callable = Callable()

var _root: Control
var _panel: Panel
var _avatar: Control
var _name_text: Label
var _message_text: Label
var _advance_indicator: Label
var _type_timer: Timer
var _blink_time: float = 0.0


func _ready() -> void:
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y
	var box_w := width - 24
	_root = Control.new()
	_root.position = Vector2(12, height - BOX_H - 12)
	_root.size = Vector2(box_w, BOX_H)
	add_child(_root)

	_panel = Panel.new()
	_panel.size = Vector2(box_w, BOX_H)
	_root.add_child(_panel)

	_avatar = Avatar.new()
	_avatar.size = Vector2(AVATAR_SIZE, AVATAR_SIZE)
	_root.add_child(_avatar)

	_name_text = UiTheme.make_label("", 9, Color(0.0, 1.0, 0.533), _root)
	_message_text = UiTheme.make_label("", 11, Color(0.933, 0.933, 1.0), _root)
	_message_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_message_text.size = Vector2(box_w - AVATAR_SIZE - PADDING * 4, BOX_H - PADDING * 2)

	_advance_indicator = UiTheme.make_label("▼", 10, Color(0.0, 1.0, 0.533), _root)
	_advance_indicator.position = Vector2(box_w - 20, BOX_H - 16)
	_advance_indicator.visible = false

	_type_timer = Timer.new()
	_type_timer.wait_time = CHAR_DELAY
	_type_timer.timeout.connect(_type_next_char)
	add_child(_type_timer)

	_root.visible = false


func show_dialogue(messages: Array, complete_callback: Callable = Callable()) -> void:
	message_queue = messages.duplicate(true)
	on_complete = complete_callback
	_show_next()


func show_message(message: Dictionary, complete_callback: Callable = Callable()) -> void:
	show_dialogue([message], complete_callback)


func is_active() -> bool:
	return is_visible


func advance() -> void:
	if not is_visible:
		return
	if is_typing:
		_complete_typing()
	else:
		_show_next()


func close() -> void:
	message_queue = []
	current_message = {}
	_type_timer.stop()
	_hide()


func _unhandled_input(event: InputEvent) -> void:
	if not is_visible:
		return
	if event.is_action_pressed("advance_dialogue"):
		get_viewport().set_input_as_handled()
		advance()


func _process(delta: float) -> void:
	if not is_visible:
		return
	_blink_time += delta
	_advance_indicator.modulate.a = 0.6 + 0.4 * sin(_blink_time * 5.0)


func _show_next() -> void:
	if message_queue.is_empty():
		_hide()
		if on_complete.is_valid():
			var callback := on_complete
			on_complete = Callable()
			callback.call()
		return
	current_message = message_queue.pop_front()
	_show()
	_layout_message(current_message)
	_start_typing(current_message.text)


func _layout_message(message: Dictionary) -> void:
	var box_w := _root.size.x
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.031, 0.031, 0.094, 0.92)
	style.border_color = Color(0.227, 0.227, 0.353, 0.6)
	style.set_border_width_all(1)
	style.set_corner_radius_all(6)
	_panel.add_theme_stylebox_override("panel", style)

	var side: String = message.get("side", "left")
	if side == "left":
		_avatar.position = Vector2(PADDING, PADDING)
		_avatar.speaker = message.get("speaker", "")
		_name_text.position = Vector2(PADDING, PADDING + AVATAR_SIZE + 4)
		_name_text.size = Vector2(AVATAR_SIZE, 14)
		_name_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_name_text.text = message.get("speaker", "")
		_name_text.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533))
		_message_text.position = Vector2(PADDING * 2 + AVATAR_SIZE + 8, PADDING + 2)
	else:
		_avatar.position = Vector2(box_w - PADDING - AVATAR_SIZE, PADDING)
		_avatar.speaker = message.get("speaker", "")
		_name_text.position = Vector2(box_w - PADDING - AVATAR_SIZE, PADDING - 12)
		_name_text.size = Vector2(AVATAR_SIZE, 14)
		_name_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_name_text.text = message.get("speaker", "")
		_name_text.add_theme_color_override("font_color", Color(0.267, 0.533, 1.0))
		_message_text.position = Vector2(PADDING + 8, PADDING + 2)


func _start_typing(text: String) -> void:
	full_text = text
	displayed_chars = 0
	is_typing = true
	_message_text.text = ""
	_advance_indicator.visible = false
	_type_timer.start()


func _type_next_char() -> void:
	if displayed_chars >= full_text.length():
		_complete_typing()
		return
	displayed_chars += 1
	_message_text.text = full_text.substr(0, displayed_chars)


func _complete_typing() -> void:
	is_typing = false
	_message_text.text = full_text
	_advance_indicator.visible = true
	_type_timer.stop()


func _show() -> void:
	is_visible = true
	_root.visible = true


func _hide() -> void:
	is_visible = false
	_root.visible = false
	_advance_indicator.visible = false