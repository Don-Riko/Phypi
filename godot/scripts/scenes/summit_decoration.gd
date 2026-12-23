extends Node2D
## Castillo y sombrero magico de la cima.

const CASTLE_X := 3050.0
const CASTLE_Y := -190.0
const HAT_X := 3200.0
const HAT_Y := -230.0

var glow_time: float = 0.0


func _ready() -> void:
	z_index = 9
	queue_redraw()


func _process(delta: float) -> void:
	glow_time += delta
	queue_redraw()


func _draw() -> void:
	# Castillo (silueta de fondo).
	draw_rect(Rect2(CASTLE_X, CASTLE_Y - 180, 80, 180), Color(0.102, 0.102, 0.227, 0.9), true)
	for i in range(5):
		draw_rect(Rect2(CASTLE_X + i * 16, CASTLE_Y - 200, 12, 20), Color(0.102, 0.102, 0.227, 0.9), true)
	draw_rect(Rect2(CASTLE_X - 50, CASTLE_Y - 130, 50, 130), Color(0.082, 0.082, 0.188, 0.9), true)
	for i in range(3):
		draw_rect(Rect2(CASTLE_X - 50 + i * 16, CASTLE_Y - 145, 12, 15), Color(0.082, 0.082, 0.188, 0.9), true)
	draw_rect(Rect2(CASTLE_X + 80, CASTLE_Y - 150, 60, 150), Color(0.082, 0.082, 0.188, 0.9), true)
	for i in range(4):
		draw_rect(Rect2(CASTLE_X + 80 + i * 15, CASTLE_Y - 165, 11, 15), Color(0.082, 0.082, 0.188, 0.9), true)
	for window in [Vector2(20, -150), Vector2(44, -150), Vector2(20, -100), Vector2(44, -100)]:
		draw_rect(Rect2(CASTLE_X + window.x, CASTLE_Y + window.y, 16, 24), Color(0.267, 0.133, 0.667, 0.5), true)
	draw_rect(Rect2(CASTLE_X + 25, CASTLE_Y - 40, 30, 40), Color(0.165, 0.102, 0.29, 0.8), true)
	draw_rect(Rect2(CASTLE_X + 30, CASTLE_Y - 35, 20, 30), Color(0.2, 0.133, 0.667, 0.4), true)
	draw_colored_polygon(PackedVector2Array([
		Vector2(CASTLE_X + 40, CASTLE_Y - 240),
		Vector2(CASTLE_X + 20, CASTLE_Y - 200),
		Vector2(CASTLE_X + 60, CASTLE_Y - 200),
	]), Color(0.376, 0.188, 0.753, 0.7))
	draw_rect(Rect2(CASTLE_X + 39, CASTLE_Y - 260, 2, 20), Color(1.0, 0.667, 0.0, 0.8), true)
	draw_colored_polygon(PackedVector2Array([
		Vector2(CASTLE_X + 41, CASTLE_Y - 260),
		Vector2(CASTLE_X + 55, CASTLE_Y - 253),
		Vector2(CASTLE_X + 41, CASTLE_Y - 246),
	]), Color(1.0, 0.667, 0.0, 0.8))

	# Halo pulsante del sombrero.
	var pulse := (sin(glow_time * TAU / 1.5) + 1.0) * 0.5
	draw_circle(Vector2(HAT_X, HAT_Y - 20), 30.0 + pulse * 10.0, Color(1.0, 0.8, 0.0, 0.1 + pulse * 0.15))
	draw_circle(Vector2(HAT_X, HAT_Y - 20), 18.0 + pulse * 5.0, Color(1.0, 0.867, 0.267, 0.15 + pulse * 0.1))
	draw_circle(Vector2(HAT_X - 20 + pulse * 5.0, HAT_Y - 35), 2, Color(1.0, 1.0, 1.0, pulse * 0.6))
	draw_circle(Vector2(HAT_X + 15 - pulse * 3.0, HAT_Y - 10), 2, Color(1.0, 1.0, 1.0, pulse * 0.6))
	draw_circle(Vector2(HAT_X + 5, HAT_Y - 45 + pulse * 5.0), 1.5, Color(1.0, 1.0, 1.0, pulse * 0.6))

	# Sombrero.
	draw_rect(Rect2(HAT_X - 18, HAT_Y, 36, 6), Color(0.376, 0.125, 0.753), true)
	draw_rect(Rect2(HAT_X - 12, HAT_Y - 24, 24, 24), Color(0.502, 0.188, 0.878), true)
	draw_rect(Rect2(HAT_X - 8, HAT_Y - 36, 16, 14), Color(0.502, 0.188, 0.878), true)
	draw_rect(Rect2(HAT_X - 4, HAT_Y - 42, 8, 8), Color(0.502, 0.188, 0.878), true)
	draw_rect(Rect2(HAT_X - 12, HAT_Y - 6, 24, 4), Color(1.0, 0.8, 0.0), true)
	draw_rect(Rect2(HAT_X - 1, HAT_Y - 4, 3, 3), Color.WHITE, true)