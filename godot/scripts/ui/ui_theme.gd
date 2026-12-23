class_name UiTheme
extends RefCounted
## Utilidades visuales compartidas: fuente monoespaciada y etiquetas.


static func monospace_font() -> SystemFont:
	var font := SystemFont.new()
	font.font_names = PackedStringArray(["DejaVu Sans Mono", "Liberation Mono", "Monospace"])
	return font


static func make_label(text: String, size: int, color: Color, parent: Node = null) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_override("font", monospace_font())
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	if parent != null:
		parent.add_child(label)
	return label