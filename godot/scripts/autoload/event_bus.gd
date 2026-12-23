extends Node
## Bus de eventos global, equivalente al EventBus de TypeScript.
## Permite comunicacion desacoplada entre sistemas de juego.

const GameEvents := {
	"LEVEL_STARTED": "level_started",
	"LEVEL_COMPLETED": "level_completed",
	"LEVEL_FAILED": "level_failed",
	"CHALLENGE_FOUND": "challenge_found",
	"TERMINAL_OPENED": "terminal_opened",
	"TERMINAL_CLOSED": "terminal_closed",
	"SOLUTION_SUBMITTED": "solution_submitted",
	"SOLUTION_VALID": "solution_valid",
	"SOLUTION_FAILED": "solution_failed",
	"PLAYER_DAMAGED": "player_damaged",
	"PLAYER_ENERGY_LOW": "player_energy_low",
	"PLAYER_ENERGY_RESTORED": "player_energy_restored",
	"CHECKPOINT_REACHED": "checkpoint_reached",
	"STARS_AWARDED": "stars_awarded",
	"TOKEN_COLLECTED": "token_collected",
	"PROGRESS_SAVED": "progress_saved",
	"CINEMATIC_STARTED": "cinematic_started",
	"CINEMATIC_ENDED": "cinematic_ended",
	"UI_NOTIFICATION": "ui_notification",
}

var listeners: Dictionary = {}


func on(event: String, callback: Callable, context: Variant = null) -> void:
	if not listeners.has(event):
		listeners[event] = []
	listeners[event].append({"callback": callback, "context": context, "once": false})


func once(event: String, callback: Callable, context: Variant = null) -> void:
	if not listeners.has(event):
		listeners[event] = []
	listeners[event].append({"callback": callback, "context": context, "once": true})


func off(event: String, callback: Callable = Callable(), context: Variant = null) -> void:
	if not listeners.has(event):
		return
	if not callback.is_valid():
		listeners.erase(event)
		return

	var remaining: Array = []
	for entry in listeners[event]:
		var same_callback: bool = entry.callback == callback
		var same_context: bool = context == null or entry.context == context
		if not (same_callback and same_context):
			remaining.append(entry)
	listeners[event] = remaining


func emit(event: String, args: Array = []) -> void:
	if not listeners.has(event) or listeners[event].is_empty():
		return
	var to_call: Array = listeners[event].duplicate()
	var remaining: Array = []
	for entry in to_call:
		if entry.callback.is_valid():
			entry.callback.callv(args)
		if not entry.once:
			remaining.append(entry)
	listeners[event] = remaining


func has_listeners(event: String) -> bool:
	return listeners.has(event) and not listeners[event].is_empty()


func clear() -> void:
	listeners.clear()


func listener_count(event: String) -> int:
	return listeners.get(event, []).size()