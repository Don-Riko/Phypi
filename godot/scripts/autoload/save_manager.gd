extends Node
## Persistencia del progreso en user://, equivalente a LocalStorage.
## Mantiene el mismo formato de datos que la version web (version 1).

const STORAGE_PATH := "user://phy-p1-save.json"
const SAVE_VERSION := 1

var data: Dictionary = {}
var _auto_save_timer: Timer = null


func _ready() -> void:
	data = _load()


func get_data() -> Dictionary:
	return data


func save() -> void:
	data.lastSaved = int(Time.get_unix_time_from_system() * 1000)
	var file := FileAccess.open(STORAGE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("[SaveManager] No se pudo guardar: %s" % error_string(FileAccess.get_open_error()))
		return
	file.store_string(JSON.stringify(data))
	file.close()
	EventBus.emit(EventBus.GameEvents.PROGRESS_SAVED, [{"timestamp": data.lastSaved}])


func complete_level(level_id: String, stars: int) -> void:
	var completed: Array = data.completedLevels
	if not completed.has(level_id):
		completed.append(level_id)
	var current_stars: int = data.stars.get(level_id, 0)
	if stars > current_stars:
		data.stars[level_id] = stars
	data.stats.challengesSolved += 1
	save()


func set_checkpoint(level_id: String, checkpoint_id: String) -> void:
	data.checkpoints[level_id] = checkpoint_id
	save()


func save_checkpoint_state(state: Dictionary) -> void:
	data.checkpointState = state
	save()


func get_checkpoint_state() -> Variant:
	return data.get("checkpointState", null)


func clear_checkpoint_state() -> void:
	data.checkpointState = null
	save()


func has_continue() -> bool:
	return data.get("checkpointState", null) != null


func get_checkpoint(level_id: String) -> Variant:
	return data.get("checkpoints", {}).get(level_id, null)


func add_tokens(amount: int) -> void:
	data.tokens += amount
	EventBus.emit(EventBus.GameEvents.TOKEN_COLLECTED, [{"total": data.tokens, "added": amount}])
	save()


func is_level_completed(level_id: String) -> bool:
	return data.get("completedLevels", []).has(level_id)


func get_level_stars(level_id: String) -> int:
	return data.get("stars", {}).get(level_id, 0)


func update_settings(settings: Dictionary) -> void:
	for key in settings:
		data.settings[key] = settings[key]
	save()


func record_attempt() -> void:
	data.stats.totalAttempts += 1


func add_play_time(seconds: float) -> void:
	data.stats.totalTime += seconds


func start_auto_save(interval_ms: int = 30000) -> void:
	stop_auto_save()
	_auto_save_timer = Timer.new()
	_auto_save_timer.wait_time = interval_ms / 1000.0
	_auto_save_timer.autostart = true
	_auto_save_timer.timeout.connect(save)
	add_child(_auto_save_timer)


func stop_auto_save() -> void:
	if _auto_save_timer != null:
		_auto_save_timer.stop()
		_auto_save_timer.queue_free()
		_auto_save_timer = null


func reset() -> void:
	data = _create_default_save()
	save()


func _create_default_save() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"completedLevels": [],
		"stars": {},
		"tokens": 0,
		"checkpoints": {},
		"checkpointState": null,
		"settings": {
			"musicVolume": 0.7,
			"sfxVolume": 0.8,
			"showDebug": false,
			"tutorialMode": false,
		},
		"stats": {
			"totalAttempts": 0,
			"totalTime": 0,
			"challengesSolved": 0,
		},
		"lastSaved": int(Time.get_unix_time_from_system() * 1000),
	}


func _load() -> Dictionary:
	if not FileAccess.file_exists(STORAGE_PATH):
		return _create_default_save()
	var file := FileAccess.open(STORAGE_PATH, FileAccess.READ)
	if file == null:
		push_warning("[SaveManager] No se pudo leer la partida guardada.")
		return _create_default_save()
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("[SaveManager] Datos corruptos, se reinicia el progreso.")
		return _create_default_save()
	if int(parsed.get("version", 0)) < SAVE_VERSION:
		return _migrate(parsed)
	return _merge_defaults(parsed)


func _merge_defaults(parsed: Dictionary) -> Dictionary:
	# Garantiza que claves nuevas existan en partidas guardadas antiguas.
	var defaults := _create_default_save()
	for key in defaults:
		if not parsed.has(key):
			parsed[key] = defaults[key]
	return parsed


func _migrate(old_data: Dictionary) -> Dictionary:
	var new_data := _create_default_save()
	new_data.completedLevels = old_data.get("completedLevels", [])
	new_data.stars = old_data.get("stars", {})
	new_data.tokens = old_data.get("tokens", 0)
	return new_data