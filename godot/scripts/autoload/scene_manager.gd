extends Node
## Controla cambios de escena, transiciones con fundido y datos entre escenas.

var pending_data: Dictionary = {}
var is_transitioning: bool = false
var _fade_layer: CanvasLayer = null
var _fade_rect: ColorRect = null


func change_scene(target: String, data: Dictionary = {}) -> void:
	pending_data = data.duplicate(true)
	var error := get_tree().change_scene_to_file(target)
	if error != OK:
		push_error("[SceneManager] No se pudo cargar %s: %s" % [target, error_string(error)])


func consume_data() -> Dictionary:
	var data := pending_data
	pending_data = {}
	return data


func transition_to(config: Dictionary) -> void:
	if is_transitioning:
		return
	is_transitioning = true
	var duration: float = config.get("duration", 500) / 1000.0
	var color: Color = config.get("fadeColor", Color.BLACK)
	_ensure_fade_nodes()
	_fade_rect.color = color
	_fade_rect.visible = true

	var tween := create_tween()
	tween.tween_property(_fade_rect, "modulate:a", 1.0, duration / 2.0).from(0.0)
	tween.tween_callback(func():
		pending_data = config.get("data", {}).duplicate(true)
		get_tree().change_scene_to_file(config.target)
	)
	tween.tween_property(_fade_rect, "modulate:a", 0.0, duration / 2.0)
	tween.tween_callback(func():
		_fade_rect.visible = false
		is_transitioning = false
	)


func fade_in(duration_ms: int = 500, color: Color = Color.BLACK) -> void:
	_ensure_fade_nodes()
	_fade_rect.color = color
	_fade_rect.visible = true
	var tween := create_tween()
	tween.tween_property(_fade_rect, "modulate:a", 0.0, duration_ms / 1000.0).from(1.0)
	tween.tween_callback(func(): _fade_rect.visible = false)


func start_cinematic(id: String, data: Dictionary = {}) -> void:
	EventBus.emit(EventBus.GameEvents.CINEMATIC_STARTED, [{"id": id, "data": data}])


func end_cinematic(id: String) -> void:
	EventBus.emit(EventBus.GameEvents.CINEMATIC_ENDED, [{"id": id}])


func restart_scene(data: Dictionary = {}) -> void:
	pending_data = data.duplicate(true)
	get_tree().reload_current_scene()


func get_is_transitioning() -> bool:
	return is_transitioning


func _ensure_fade_nodes() -> void:
	if _fade_layer != null and is_instance_valid(_fade_layer):
		return
	_fade_layer = CanvasLayer.new()
	_fade_layer.layer = 1000
	add_child(_fade_layer)
	_fade_rect = ColorRect.new()
	_fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade_rect.visible = false
	_fade_layer.add_child(_fade_rect)