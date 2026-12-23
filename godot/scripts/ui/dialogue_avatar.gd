extends Control
## Avatar de la caja de dialogo. Usa los mismos sprites del juego para que
## Phy-P1, el dron y el mago sean coherentes en todas partes.

const PORTRAITS := {
	"phy": {"folder": "player", "file": "phyp1_idle", "region": Rect2(0, 0, 32, 32)},
	"robot": {"folder": "player", "file": "phyp1_idle", "region": Rect2(0, 0, 32, 32)},
	"drone": {"folder": "drone", "file": "drone_hover", "region": Rect2(0, 0, 48, 40)},
	"wizard": {"folder": "boss", "file": "wizard_idle", "region": Rect2(0, 0, 32, 32)},
	"mago": {"folder": "boss", "file": "wizard_idle", "region": Rect2(0, 0, 32, 32)},
}

var speaker: String = "": set = _set_speaker


func _init() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST


func _set_speaker(value: String) -> void:
	speaker = value
	queue_redraw()


func _portrait() -> Dictionary:
	var lower := speaker.to_lower()
	for key in PORTRAITS:
		if lower.contains(key):
			return PORTRAITS[key]
	return {}


func _draw() -> void:
	var s := size.x
	var portrait := _portrait()
	if not portrait.is_empty():
		var sheet: Texture2D = SpriteAssets.load_sheet(portrait.folder, portrait.file)
		var region: Rect2 = portrait.region
		# Escala entera para conservar el pixel art.
		var scale := floorf(minf((s - 4.0) / region.size.x, (s - 4.0) / region.size.y))
		scale = maxf(1.0, scale)
		var dest_size := region.size * scale
		var dest := Rect2((Vector2(s, s) - dest_size) / 2.0, dest_size)
		draw_texture_rect_region(sheet, dest, region)
		return

	# Transmision/sistema: icono de senal.
	draw_rect(Rect2(4, 4, s - 8, s - 8), Color(0.102, 0.165, 0.227), true)
	draw_rect(Rect2(4, 4, s - 8, s - 8), Color(0.0, 1.0, 0.533, 0.5), false, 1.0)
	draw_arc(Vector2(s / 2.0, s / 2.0), 8, 0, TAU, 24, Color(0.0, 1.0, 0.533, 0.6), 1.0)
	draw_arc(Vector2(s / 2.0, s / 2.0), 14, 0, TAU, 24, Color(0.0, 1.0, 0.533, 0.6), 1.0)
	draw_circle(Vector2(s / 2.0, s / 2.0), 3, Color(0.0, 1.0, 0.533))