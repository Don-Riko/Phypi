extends Control
## Avatar procedural para la caja de dialogo (Phy-P1, mago, dron o generico).

var speaker: String = "": set = _set_speaker


func _set_speaker(value: String) -> void:
	speaker = value
	queue_redraw()


func _draw() -> void:
	var s := size.x
	var lower := speaker.to_lower()
	if lower.contains("phy") or lower.contains("robot"):
		draw_rect(Rect2(4, 4, s - 8, s - 8), Color(0.29, 0.29, 0.416), true)
		draw_rect(Rect2(8, 8, s - 16, (s - 16) * 0.5), Color.BLACK, true)
		draw_rect(Rect2(12, 12, 6, 6), Color(0.267, 0.533, 1.0), true)
		draw_rect(Rect2(s - 18, 12, 6, 6), Color(0.267, 0.533, 1.0), true)
		draw_rect(Rect2(s / 2.0 - 1, 1, 2, 5), Color(0.541, 0.541, 0.729), true)
	elif lower.contains("wizard") or lower.contains("mago"):
		draw_rect(Rect2(8, 16, s - 16, s - 20), Color(0.314, 0.125, 0.627), true)
		draw_rect(Rect2(10, 6, s - 20, 14), Color(0.502, 0.188, 0.816), true)
		draw_rect(Rect2(14, 2, s - 28, 8), Color(0.502, 0.188, 0.816), true)
		draw_rect(Rect2(10, 16, s - 20, 3), Color(1.0, 0.8, 0.0), true)
		draw_rect(Rect2(14, 22, 4, 4), Color(1.0, 0.267, 0.267), true)
		draw_rect(Rect2(s - 18, 22, 4, 4), Color(1.0, 0.267, 0.267), true)
	elif lower.contains("drone"):
		draw_rect(Rect2(4, 12, s - 8, s / 2.0 - 4), Color(0.227, 0.227, 0.353), true)
		draw_rect(Rect2(12, 14, s - 24, s / 2.0 - 10), Color.BLACK, true)
		draw_rect(Rect2(15, 18, 4, 4), Color(0.0, 1.0, 0.4), true)
		draw_rect(Rect2(s - 19, 18, 4, 4), Color(0.0, 1.0, 0.4), true)
		draw_rect(Rect2(6, 12 + s / 2.0 - 4, 4, 5), Color(1.0, 0.533, 0.0, 0.8), true)
		draw_rect(Rect2(s - 10, 12 + s / 2.0 - 4, 4, 5), Color(1.0, 0.533, 0.0, 0.8), true)
	else:
		draw_rect(Rect2(4, 4, s - 8, s - 8), Color(0.102, 0.165, 0.227), true)
		draw_rect(Rect2(4, 4, s - 8, s - 8), Color(0.0, 1.0, 0.533, 0.5), false, 1.0)
		draw_arc(Vector2(s / 2.0, s / 2.0), 8, 0, TAU, 24, Color(0.0, 1.0, 0.533, 0.6), 1.0)
		draw_arc(Vector2(s / 2.0, s / 2.0), 14, 0, TAU, 24, Color(0.0, 1.0, 0.533, 0.6), 1.0)
		draw_circle(Vector2(s / 2.0, s / 2.0), 3, Color(0.0, 1.0, 0.533))