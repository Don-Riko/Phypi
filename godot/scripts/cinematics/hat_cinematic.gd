extends CanvasLayer
## Cinematica de activacion del sombrero (~10 segundos).

var _player: CharacterBody2D
var _on_complete: Callable
var _title: Label
var _wizard_text: Label


func play(player: CharacterBody2D, complete_callback: Callable) -> void:
	_player = player
	_on_complete = complete_callback
	var width := get_viewport().get_visible_rect().size.x
	var height := get_viewport().get_visible_rect().size.y

	var overlay := ColorRect.new()
	overlay.color = Color(0.0, 0.0, 0.0, 0.7)
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(overlay)

	var top_bar := ColorRect.new()
	top_bar.color = Color.BLACK
	top_bar.size = Vector2(width, 60)
	add_child(top_bar)
	var bottom_bar := ColorRect.new()
	bottom_bar.color = Color.BLACK
	bottom_bar.position = Vector2(0, height - 60)
	bottom_bar.size = Vector2(width, 60)
	add_child(bottom_bar)

	_title = UiTheme.make_label("", 12, Color(0.667, 0.667, 0.8), self)
	_title.position = Vector2(0, 30)
	_title.size = Vector2(width, 18)
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	_wizard_text = UiTheme.make_label("", 14, Color(1.0, 0.267, 0.267), self)
	_wizard_text.position = Vector2(0, height - 90)
	_wizard_text.size = Vector2(width, 20)
	_wizard_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	get_tree().create_timer(1.5).timeout.connect(func():
		_title.text = "Something is happening..."
		_player.set_emotion(_player.EmotionalState.PROCESSING)
	)
	get_tree().create_timer(3.5).timeout.connect(func():
		_title.text = "Mathematical energy detected"
		_shake_camera(0.005)
	)
	get_tree().create_timer(5.0).timeout.connect(func():
		_player.set_emotion(_player.EmotionalState.SUCCESS)
		_title.text = "[ FUNCTION POWER ACQUIRED ]"
		_title.add_theme_color_override("font_color", Color(0.0, 1.0, 0.533))
	)
	get_tree().create_timer(7.0).timeout.connect(func():
		_wizard_text.text = "\"HEY! THAT DOES NOT BELONG TO YOU!\""
		_shake_camera(0.008)
		_player.set_emotion(_player.EmotionalState.DANGER)
		_spawn_wizard(width, height)
	)
	get_tree().create_timer(10.0).timeout.connect(func():
		_player.set_emotion(_player.EmotionalState.NORMAL)
		if _on_complete.is_valid():
			_on_complete.call()
		queue_free()
	)


func _spawn_wizard(width: float, height: float) -> void:
	# El jefe irrumpe desde el borde derecho con su animacion de hechizo.
	var wizard := AnimatedSprite2D.new()
	wizard.sprite_frames = SpriteAssets.build_sprite_frames("boss", [
		{"name": "cast", "file": "wizard_cast", "count": 4, "fps": 6.0, "loop": true},
	], SpriteAssets.BOSS_FRAME)
	wizard.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	wizard.scale = Vector2(3, 3)
	wizard.position = Vector2(width + 80.0, height - 60.0 - 72.0)
	wizard.play("cast")
	add_child(wizard)
	var tween := create_tween()
	tween.tween_property(wizard, "position:x", width - 110.0, 0.8).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func _shake_camera(amount: float) -> void:
	var scene := get_tree().current_scene
	if scene == null:
		return
	var camera := scene.get_node_or_null("Camera2D")
	if camera != null and camera.has_method("shake"):
		camera.shake(amount)