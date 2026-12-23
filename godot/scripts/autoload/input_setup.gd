extends Node
## Registra las acciones de entrada equivalentes a los keycodes de Phaser.
## Se ejecuta como autoload para mantener project.godot legible.

const ACTIONS := {
	"move_left": [KEY_LEFT, KEY_A],
	"move_right": [KEY_RIGHT, KEY_D],
	"move_up": [KEY_UP, KEY_W],
	"move_down": [KEY_DOWN, KEY_S],
	"jump": [KEY_UP, KEY_W, KEY_SPACE],
	"interact": [KEY_E],
	"pause": [KEY_ESCAPE],
	"submit": [KEY_ENTER],
	"close_terminal": [KEY_TAB],
	"advance_dialogue": [KEY_SPACE, KEY_ENTER, KEY_E],
	"reset_mission": [KEY_R],
	"quit_to_menu": [KEY_Q],
	"toggle_tutorial": [KEY_T],
	"emotion_normal": [KEY_1],
	"emotion_alert": [KEY_2],
	"emotion_danger": [KEY_3],
	"emotion_confused": [KEY_4],
	"emotion_success": [KEY_5],
	"emotion_processing": [KEY_6],
}


func _ready() -> void:
	for action in ACTIONS:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		for key in ACTIONS[action]:
			var event := InputEventKey.new()
			event.keycode = key
			event.physical_keycode = key
			InputMap.action_add_event(action, event)