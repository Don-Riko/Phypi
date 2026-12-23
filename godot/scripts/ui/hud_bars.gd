extends Control
## Barras de HP y energia del HUD.

var player: CharacterBody2D = null


func _draw() -> void:
	if player == null:
		return
	# HP en bloques.
	var block_w := 11.0
	var block_h := 10.0
	var gap := 2.0
	for i in range(player.max_hp):
		var x := 16.0 + i * (block_w + gap)
		var color := Color(0.133, 0.133, 0.2, 0.6)
		if i < player.hp:
			color = Color(0.0, 1.0, 0.4, 0.9) if player.hp > 6 else (Color(1.0, 0.667, 0.0, 0.9) if player.hp > 3 else Color(1.0, 0.2, 0.2, 0.9))
		draw_rect(Rect2(x, 50, block_w, block_h), color, true)
		draw_rect(Rect2(x, 50, block_w, block_h), Color(0.227, 0.227, 0.353, 0.5), false, 1.0)

	# Energia.
	draw_rect(Rect2(16, 66, 100, 6), Color(0.133, 0.133, 0.2, 0.6), true)
	draw_rect(Rect2(16, 66, 100 * player.get_energy_percent(), 6), Color(0.267, 0.533, 1.0, 0.8), true)
	draw_rect(Rect2(16, 66, 100, 6), Color(0.227, 0.227, 0.353, 0.4), false, 1.0)