extends Node2D
## Columnas de roca bajo las plataformas para dar peso visual.

const WORLD_HEIGHT := 1200.0
var platforms: Array = []


func _ready() -> void:
	z_index = 1
	queue_redraw()


func _draw() -> void:
	seed(314159)
	for platform in platforms:
		if platform.get("type", "static") == "moving":
			continue
		var px := float(platform.x)
		var py := float(platform.y)
		var width := float(platform.get("width", 1)) * 32.0
		var depth := WORLD_HEIGHT - py
		if depth < 40.0:
			continue

		for row in range(0, int(depth), 4):
			var shade := maxf(0.0, 0.3 - (float(row) / depth) * 0.25)
			var value := int(20 + (float(row) / depth) * 10)
			draw_rect(Rect2(px, py + 16.0 + row, width, 4), Color(value / 255.0, value / 255.0, (value + 10) / 255.0, shade), true)

		var row := 32
		while row < depth:
			var indent := randf_range(2.0, 8.0)
			draw_line(
				Vector2(px + indent, py + 16.0 + row),
				Vector2(px + width - indent, py + 16.0 + row),
				Color(0.102, 0.102, 0.165, 0.2),
				1.0
			)
			row += randi_range(24, 48)

		draw_rect(Rect2(px, py + 16.0, 3, minf(depth, 200.0)), Color(0.0, 0.0, 0.0, 0.3), true)
		draw_rect(Rect2(px + width - 3, py + 16.0, 3, minf(depth, 200.0)), Color(0.0, 0.0, 0.0, 0.2), true)