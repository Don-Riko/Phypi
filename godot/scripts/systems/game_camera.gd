extends Camera2D
## Camara con seguimiento suave y sacudida por impacto.

var _shake_strength: float = 0.0
var _shake_tween: Tween = null


func shake(intensity: float) -> void:
	_shake_strength = maxf(_shake_strength, intensity * 1000.0)
	if _shake_tween != null and _shake_tween.is_valid():
		_shake_tween.kill()
	_shake_tween = create_tween()
	_shake_tween.tween_property(self, "_shake_strength", 0.0, 0.3)


func _process(_delta: float) -> void:
	if _shake_strength > 0.01:
		offset = Vector2(randf_range(-_shake_strength, _shake_strength), randf_range(-_shake_strength, _shake_strength))
	else:
		offset = Vector2.ZERO