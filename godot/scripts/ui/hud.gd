extends CanvasLayer
## HUD con titulo, controles, HP, energia, contador y notificaciones.

const Bars = preload("res://scripts/ui/hud_bars.gd")

var _bars: Control
var _state_text: Label
var _challenge_counter: Label
var _notification_text: Label
var _notification_generation: int = 0


func setup(title: String, subtitle: String) -> void:
	_build()
	_title_label.text = title
	_controls_label.text = subtitle


var _title_label: Label
var _controls_label: Label


func update_hud(player: CharacterBody2D, challenges_solved: int, total: int = 3) -> void:
	_bars.player = player
	_bars.queue_redraw()
	_challenge_counter.text = "Challenges: %d/%d" % [challenges_solved, total]
	_state_text.text = "HP: %d/%d | Energy: %d" % [player.hp, player.max_hp, roundi(player.energy)]


func show_notification(message: String, color: Color = Color.WHITE, duration_ms: int = 2500) -> void:
	_notification_generation += 1
	var generation := _notification_generation
	_notification_text.text = message
	_notification_text.add_theme_color_override("font_color", color)
	_notification_text.modulate.a = 1.0
	_notification_text.visible = true
	get_tree().create_timer(duration_ms / 1000.0).timeout.connect(func():
		if generation != _notification_generation:
			return
		var tween := create_tween()
		tween.tween_property(_notification_text, "modulate:a", 0.0, 0.5)
		tween.tween_callback(func(): _notification_text.visible = false)
	)


func _build() -> void:
	var width := get_viewport().get_visible_rect().size.x
	_title_label = UiTheme.make_label("", 12, Color(0.533, 0.267, 1.0), self)
	_title_label.position = Vector2(16, 16)
	_controls_label = UiTheme.make_label("", 9, Color(0.333, 0.333, 0.467), self)
	_controls_label.position = Vector2(16, 34)

	_bars = Bars.new()
	_bars.size = Vector2(200, 100)
	add_child(_bars)

	_state_text = UiTheme.make_label("", 9, Color(0.533, 0.533, 0.6), self)
	_state_text.position = Vector2(16, 78)

	_challenge_counter = UiTheme.make_label("Challenges: 0/3", 11, Color(1.0, 0.667, 0.0), self)
	_challenge_counter.position = Vector2(width - 160, 16)
	_challenge_counter.size = Vector2(144, 18)
	_challenge_counter.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT

	_notification_text = UiTheme.make_label("", 12, Color.WHITE, self)
	_notification_text.position = Vector2(width / 2.0 - 250, 80)
	_notification_text.size = Vector2(500, 40)
	_notification_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_notification_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_notification_text.visible = false