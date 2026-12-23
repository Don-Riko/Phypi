extends Node2D
## Fondo de The Wizard Hill: estrellas, montanas, particulas y rejilla.

const WORLD_WIDTH := 3600.0
const WORLD_HEIGHT := 1200.0


func _ready() -> void:
	z_index = 0
	seed(20241222)
	queue_redraw()


func _draw() -> void:
	draw_rect(Rect2(0, 0, WORLD_WIDTH, WORLD_HEIGHT), Color(0.039, 0.039, 0.18), true)

	# Estrellas.
	for i in range(80):
		var x := randf_range(0, WORLD_WIDTH)
		var y := randf_range(0, WORLD_HEIGHT * 0.6)
		draw_circle(Vector2(x, y), randf_range(1.0, 2.0), Color(1.0, 1.0, 1.0, randf_range(0.2, 0.8)))

	# Cordillera lejana.
	var far := PackedVector2Array([
		Vector2(0, WORLD_HEIGHT), Vector2(0, WORLD_HEIGHT * 0.5),
		Vector2(400, WORLD_HEIGHT * 0.3), Vector2(800, WORLD_HEIGHT * 0.45),
		Vector2(1200, WORLD_HEIGHT * 0.25), Vector2(1600, WORLD_HEIGHT * 0.35),
		Vector2(2000, WORLD_HEIGHT * 0.15), Vector2(2400, WORLD_HEIGHT * 0.2),
		Vector2(2800, WORLD_HEIGHT * 0.1), Vector2(3200, WORLD_HEIGHT * 0.3),
		Vector2(WORLD_WIDTH, WORLD_HEIGHT),
	])
	draw_colored_polygon(far, Color(0.102, 0.102, 0.243, 0.8))

	# Montana cercana.
	var near := PackedVector2Array([
		Vector2(0, WORLD_HEIGHT), Vector2(0, WORLD_HEIGHT * 0.7),
		Vector2(300, WORLD_HEIGHT * 0.55), Vector2(600, WORLD_HEIGHT * 0.65),
		Vector2(900, WORLD_HEIGHT * 0.5), Vector2(1200, WORLD_HEIGHT * 0.55),
		Vector2(1500, WORLD_HEIGHT * 0.4), Vector2(1800, WORLD_HEIGHT * 0.45),
		Vector2(2100, WORLD_HEIGHT * 0.3), Vector2(2400, WORLD_HEIGHT * 0.35),
		Vector2(2700, WORLD_HEIGHT * 0.2), Vector2(3000, WORLD_HEIGHT * 0.25),
		Vector2(WORLD_WIDTH, WORLD_HEIGHT),
	])
	draw_colored_polygon(near, Color(0.071, 0.071, 0.18, 0.9))

	# Particulas magicas.
	var colors := [Color(0.533, 0.267, 1.0), Color(0.267, 0.533, 1.0), Color(1.0, 0.667, 0.0), Color(0.0, 1.0, 0.667)]
	for i in range(40):
		var x := randf_range(0, WORLD_WIDTH)
		var y := randf_range(100, WORLD_HEIGHT - 200)
		var color: Color = colors[randi() % colors.size()]
		color.a = randf_range(0.1, 0.3)
		draw_circle(Vector2(x, y), randf_range(2.0, 5.0), color)

	# Rejilla sutil de referencia.
	var grid_color := Color(0.165, 0.165, 0.369, 0.08)
	for x in range(0, int(WORLD_WIDTH), 64):
		draw_line(Vector2(x, 0), Vector2(x, WORLD_HEIGHT), grid_color, 1.0)
	for y in range(0, int(WORLD_HEIGHT), 64):
		draw_line(Vector2(0, y), Vector2(WORLD_WIDTH, y), grid_color, 1.0)