extends Sprite2D
## Decoracion con animacion sutil de flotacion.

var base_y: float = 0.0
var amplitude: float = 0.0
var phase: float = 0.0


func _process(_delta: float) -> void:
	if amplitude <= 0.0:
		return
	position.y = base_y + sin(Time.get_ticks_msec() * 0.002 + phase) * amplitude
	queue_redraw()