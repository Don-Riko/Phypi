extends Node2D
## Cinematica final de escape. Se dibuja en coordenadas de pantalla dentro
## de un CanvasLayer para no depender de la camara del nivel.

var width: float = 800.0
var height: float = 600.0
var ground_y: float = 432.0
var robot_position: Vector2 = Vector2.ZERO
var wizard_x: float = -60.0
var camera_offset: float = 0.0
var robot_eyes: Color = Color.WHITE
var hat_lift: float = 0.0
var aura: float = 0.0
var drone_visible: bool = false
var drone_position: Vector2 = Vector2.ZERO
var drone_carrying: bool = false
var cliff_visible: bool = false
var cave_visible: bool = false
var on_complete: Callable = Callable()

var _labels_root: Node


func play(complete_callback: Callable) -> void:
	on_complete = complete_callback
	width = get_viewport().get_visible_rect().size.x
	height = get_viewport().get_visible_rect().size.y
	ground_y = height * 0.72
	robot_position = Vector2(width * 0.6, ground_y - 20.0)
	_labels_root = get_parent()
	_run_sequence()
	queue_redraw()


func _process(_delta: float) -> void:
	queue_redraw()


func _run_sequence() -> void:
	# 0.5 s: el mago entra por la izquierda.
	get_tree().create_timer(0.5).timeout.connect(func():
		var tween := create_tween()
		tween.tween_property(self, "wizard_x", width * 0.25, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	)
	# 2.5 s: amenaza del mago.
	get_tree().create_timer(2.5).timeout.connect(func():
		_show_text("Wizard", "YOU! That hat belongs to ME!\nI will catch you, little robot!", "left", 3.0)
	)
	# 5.5 s: el robot salta y el sombrero se eleva.
	get_tree().create_timer(5.5).timeout.connect(func():
		robot_eyes = Color(1.0, 0.2, 0.2)
		var tween := create_tween()
		tween.set_parallel(true)
		tween.tween_property(self, "robot_position:y", ground_y - 65.0, 0.25).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tween.tween_property(self, "hat_lift", -57.0, 0.4).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tween.chain().tween_property(self, "robot_position:y", ground_y - 20.0, 0.25)
		tween.chain().tween_property(self, "hat_lift", 0.0, 0.4)
		aura = 1.0
		var aura_tween := create_tween()
		aura_tween.tween_property(self, "aura", 0.0, 2.4)
	)
	# 7.5 s: reaccion del robot.
	get_tree().create_timer(7.5).timeout.connect(func():
		robot_eyes = Color.YELLOW
		_show_text("Phy-P1", "Something changed... Power detected!", "right", 2.5)
	)
	# 10 s: el mago se enfurece.
	get_tree().create_timer(10.0).timeout.connect(func():
		_show_text("Wizard", "NO! The hat chose YOU?! Give it back!", "left", 2.5)
	)
	# 12.5 s: protocolo de escape.
	get_tree().create_timer(12.5).timeout.connect(func():
		_show_text("Phy-P1", "Danger! Initiating escape protocol!", "right", 2.0)
	)
	# 14.5 s: el robot corre hacia la derecha.
	get_tree().create_timer(14.5).timeout.connect(func():
		robot_eyes = Color(1.0, 0.2, 0.2)
		var tween := create_tween()
		tween.tween_property(self, "robot_position:x", width * 2.2, 4.0).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	)
	# 18.5 s: precipicio y llamada al dron.
	get_tree().create_timer(18.5).timeout.connect(func():
		cliff_visible = true
		robot_eyes = Color(1.0, 0.533, 0.0)
		_show_text("Phy-P1", "Dead end... Calling ally!\nDrone-X1, respond!", "right", 2.5)
	)
	get_tree().create_timer(21.0).timeout.connect(func():
		_show_text("Drone-X1", "Extraction confirmed. Hold on tight!", "left", 2.5)
	)
	# 23 s: el dron desciende.
	get_tree().create_timer(23.0).timeout.connect(func():
		drone_visible = true
		drone_position = Vector2(robot_position.x - camera_offset, -40)
		var tween := create_tween()
		tween.tween_property(self, "drone_position:y", robot_position.y - 55.0, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		tween.finished.connect(_hover_and_escape)
	)


func _hover_and_escape() -> void:
	# Hover durante 3 segundos y salida por la cueva.
	var elapsed := 0.0
	while elapsed < 3.0:
		await get_tree().create_timer(0.05).timeout
		elapsed += 0.05
		drone_position.y = robot_position.y - 55.0 + sin(elapsed * 12.0) * 3.0
		robot_eyes = Color(0.267, 0.533, 1.0)
	cave_visible = true
	drone_carrying = true
	var tween := create_tween()
	tween.set_parallel(true)
	tween.tween_property(self, "drone_position:x", width + 100.0, 2.0).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
	tween.tween_property(self, "drone_position:y", ground_y - 50.0, 2.0).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.chain().tween_callback(_show_ending)


func _show_ending() -> void:
	var end_text := UiTheme.make_label("To be continued...", 18, Color(0.533, 0.267, 1.0), _labels_root)
	end_text.position = Vector2(0, height / 2.0 - 12)
	end_text.size = Vector2(width, 24)
	end_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	end_text.modulate.a = 0.0
	var tween := create_tween()
	tween.tween_property(end_text, "modulate:a", 1.0, 1.0)
	get_tree().create_timer(3.5).timeout.connect(func():
		var fade := ColorRect.new()
		fade.color = Color.BLACK
		fade.set_anchors_preset(Control.PRESET_FULL_RECT)
		_labels_root.add_child(fade)
		fade.modulate.a = 0.0
		var fade_tween := create_tween()
		fade_tween.tween_property(fade, "modulate:a", 1.0, 1.0)
		fade_tween.finished.connect(func():
			if on_complete.is_valid():
				on_complete.call()
		)
	)


func _show_text(speaker: String, message: String, side: String, duration: float) -> void:
	var box_y := height - 125.0
	var panel := Panel.new()
	panel.position = Vector2(14, box_y)
	panel.size = Vector2(width - 28, 65)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.031, 0.031, 0.094, 0.93)
	style.border_color = Color(0.0, 1.0, 0.533, 0.5) if side == "left" else Color(0.267, 0.533, 1.0, 0.5)
	style.set_border_width_all(1)
	style.set_corner_radius_all(6)
	panel.add_theme_stylebox_override("panel", style)
	_labels_root.add_child(panel)

	var color := Color(0.0, 1.0, 0.533) if side == "left" else Color(0.267, 0.533, 1.0)
	var name_label := UiTheme.make_label(speaker, 9, color, panel)
	name_label.position = Vector2(10, 6)
	name_label.size = Vector2(width - 60, 12)
	if side == "right":
		name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT

	var text_label := UiTheme.make_label(message, 11, Color(0.933, 0.933, 1.0), panel)
	text_label.position = Vector2(10, 22)
	text_label.size = Vector2(width - 60, 36)
	text_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

	get_tree().create_timer(duration).timeout.connect(panel.queue_free)


func _draw() -> void:
	# Fondo.
	draw_rect(Rect2(0, 0, width, height), Color(0.031, 0.031, 0.094), true)
	draw_rect(Rect2(0, ground_y, width, height - ground_y), Color(0.082, 0.082, 0.188), true)
	draw_line(Vector2(0, ground_y), Vector2(width, ground_y), Color(0.165, 0.165, 0.29, 0.6), 1.0)
	if cliff_visible:
		draw_rect(Rect2(width - 35, ground_y, 35, height - ground_y), Color.BLACK, true)
	if cave_visible:
		draw_circle(Vector2(width + 30, ground_y - 30), 65, Color(0.008, 0.008, 0.031))

	# Aura del sombrero.
	if aura > 0.0:
		draw_circle(Vector2(robot_position.x - camera_offset, robot_position.y - 10), 28.0 + aura * 12.0, Color(1.0, 0.8, 0.0, 0.12 + aura * 0.2))

	# Mago.
	var wizard_screen_x := wizard_x - camera_offset
	if wizard_screen_x > -60 and wizard_screen_x < width + 60:
		_draw_wizard(wizard_screen_x)

	# Robot y sombrero (o robot transportado por el dron).
	var robot_screen := Vector2(robot_position.x - camera_offset, robot_position.y)
	if drone_carrying:
		_draw_robot(drone_position.x, drone_position.y + 55.0, robot_eyes)
		_draw_hat(drone_position.x, drone_position.y + 27.0)
		_draw_drone(drone_position)
	else:
		_draw_robot(robot_screen.x, robot_screen.y, robot_eyes)
		_draw_hat(robot_screen.x, robot_screen.y - 28.0 + hat_lift)
		if drone_visible:
			_draw_drone(drone_position)

	# Barras de cine.
	draw_rect(Rect2(0, 0, width, 40), Color.BLACK, true)
	draw_rect(Rect2(0, height - 40, width, 40), Color.BLACK, true)


func _draw_robot(x: float, y: float, eyes: Color) -> void:
	draw_rect(Rect2(x - 16, y - 16, 32, 32), Color(0.29, 0.29, 0.416), true)
	draw_rect(Rect2(x - 12, y - 12, 24, 14), Color.BLACK, true)
	draw_rect(Rect2(x - 8, y - 8, 5, 5), eyes, true)
	draw_rect(Rect2(x + 3, y - 8, 5, 5), eyes, true)


func _draw_hat(x: float, y: float) -> void:
	draw_rect(Rect2(x - 10, y - 18, 20, 18), Color(0.502, 0.188, 0.816), true)
	draw_rect(Rect2(x - 6, y - 24, 12, 8), Color(0.502, 0.188, 0.816), true)
	draw_rect(Rect2(x - 14, y, 28, 5), Color(0.376, 0.125, 0.753), true)
	draw_rect(Rect2(x - 10, y - 3, 20, 3), Color(1.0, 0.8, 0.0), true)


func _draw_wizard(x: float) -> void:
	draw_rect(Rect2(x - 16, ground_y - 54, 32, 54), Color(0.314, 0.125, 0.627), true)
	draw_rect(Rect2(x - 12, ground_y - 78, 24, 26), Color(0.502, 0.188, 0.816), true)
	draw_rect(Rect2(x - 8, ground_y - 86, 16, 10), Color(0.502, 0.188, 0.816), true)
	draw_rect(Rect2(x - 7, ground_y - 44, 5, 5), Color(1.0, 0.133, 0.133), true)
	draw_rect(Rect2(x + 2, ground_y - 44, 5, 5), Color(1.0, 0.133, 0.133), true)
	draw_rect(Rect2(x - 12, ground_y - 54, 24, 3), Color(1.0, 0.8, 0.0), true)


func _draw_drone(position: Vector2) -> void:
	draw_rect(Rect2(position.x - 24, position.y - 12, 48, 24), Color(0.227, 0.227, 0.353), true)
	draw_rect(Rect2(position.x - 12, position.y - 8, 24, 14), Color.BLACK, true)
	draw_rect(Rect2(position.x - 8, position.y - 4, 5, 5), Color(0.0, 1.0, 0.4), true)
	draw_rect(Rect2(position.x + 3, position.y - 4, 5, 5), Color(0.0, 1.0, 0.4), true)
	draw_rect(Rect2(position.x - 22, position.y + 12, 4, 6), Color(1.0, 0.533, 0.0, 0.8), true)
	draw_rect(Rect2(position.x + 18, position.y + 12, 4, 6), Color(1.0, 0.533, 0.0, 0.8), true)
	draw_line(Vector2(position.x, position.y + 12), Vector2(position.x, position.y + 30), Color(0.533, 0.533, 0.6, 0.7), 2.0)