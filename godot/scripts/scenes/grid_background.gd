extends Node2D
## Rejilla de coordenadas usada por el nivel sandbox.

var width: float = 2400.0
var height: float = 800.0


func _ready() -> void:
	queue_redraw()


func _draw() -> void:
	var color := Color(0.165, 0.165, 0.369, 0.15)
	for x in range(0, int(width), 64):
		draw_line(Vector2(x, 0), Vector2(x, height), color, 1.0)
	for y in range(0, int(height), 64):
		draw_line(Vector2(0, y), Vector2(width, y), color, 1.0)