class_name MathNotation
extends RefCounted
## Diccionario de notacion matematica.
## Normaliza escrituras alternativas (**, ×, ÷, superindices, √, multiplicacion
## implicita) a la forma canonica que entiende el lexer.

const KNOWN_FUNCTIONS := ["sin", "cos", "tan", "sqrt", "abs", "log"]

const SUPERSCRIPT_MAP := {
	"⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
	"⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
}


static func normalize(input: String) -> Dictionary:
	var result := input
	var applied: Array[String] = []

	# El orden importa: los operadores de varios caracteres van primero.
	var fixed_rules := [
		{"id": "double_star_power", "from": "**", "to": "^"},
		{"id": "caret_alt", "from": "ˆ", "to": "^"},
		{"id": "caret_alt", "from": "‸", "to": "^"},
		{"id": "caret_alt", "from": "＾", "to": "^"},
		{"id": "unicode_multiply", "from": "×", "to": "*"},
		{"id": "unicode_multiply", "from": "✕", "to": "*"},
		{"id": "unicode_multiply", "from": "✖", "to": "*"},
		{"id": "unicode_divide", "from": "÷", "to": "/"},
		{"id": "unicode_divide", "from": "∕", "to": "/"},
		{"id": "unicode_minus", "from": "−", "to": "-"},
		{"id": "unicode_minus", "from": "–", "to": "-"},
		{"id": "unicode_minus", "from": "—", "to": "-"},
	]
	for rule in fixed_rules:
		if result.contains(rule.from):
			result = result.replace(rule.from, rule.to)
			if not applied.has(rule.id):
				applied.append(rule.id)

	var before := result
	result = _replace_with(result, "([a-zA-Z0-9\\)])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)", _superscript_replacement)
	if result != before:
		applied.append("superscript_digits")

	before = result
	result = _replace_with(result, "√\\s*(\\([^)]*\\)|[a-zA-Z0-9.]+)", _sqrt_replacement)
	if result != before:
		applied.append("sqrt_symbol")

	result = insert_implicit_multiplication(result)
	return {"normalized": result, "applied": applied}


static func insert_implicit_multiplication(input: String) -> String:
	var out := ""
	var i := 0
	while i < input.length():
		var current := input[i]
		out += current
		if i + 1 >= input.length():
			i += 1
			continue
		var next := input[i + 1]
		if _should_insert_multiply(input, i, current, next):
			out += "*"
		i += 1
	return _split_variable_runs(out)


static func _replace_with(text: String, pattern: String, callback: Callable) -> String:
	var regex := RegEx.new()
	if regex.compile(pattern) != OK:
		return text
	var matches := regex.search_all(text)
	if matches.is_empty():
		return text

	var out := ""
	var last := 0
	for match_result in matches:
		var start := match_result.get_start()
		var end := match_result.get_end()
		out += text.substr(last, start - last)
		out += str(callback.call(match_result))
		last = end
	out += text.substr(last)
	return out


static func _superscript_replacement(match_result: RegExMatch) -> String:
	var base := match_result.get_string(1)
	var superscript := match_result.get_string(2)
	var digits := ""
	for character in superscript:
		digits += SUPERSCRIPT_MAP.get(character, "")
	return "%s^%s" % [base, digits]


static func _sqrt_replacement(match_result: RegExMatch) -> String:
	var argument := match_result.get_string(1)
	var inner := argument.substr(1, argument.length() - 2) if argument.begins_with("(") else argument
	return "sqrt(%s)" % inner


static func _should_insert_multiply(full: String, index: int, current: String, next: String) -> bool:
	# numero -> letra: 3x
	if _is_digit(current) and _is_letter(next):
		return true
	# numero -> parentesis: 2(
	if _is_digit(current) and next == "(":
		return true
	# ) -> numero/letra/parentesis
	if current == ")" and (_is_digit(next) or _is_letter(next) or next == "("):
		return true
	# letra -> parentesis: x(, salvo funciones conocidas
	if _is_letter(current) and next == "(":
		return not _ends_with_function_name(full, index)
	# letra -> numero: x2, salvo dentro de nombres de funcion
	if _is_letter(current) and _is_digit(next):
		return not _is_inside_function_name(full, index)
	return false


static func _ends_with_function_name(full: String, index: int) -> bool:
	var start := index
	while start >= 0 and _is_letter(full[start]):
		start -= 1
	return KNOWN_FUNCTIONS.has(full.substr(start + 1, index - start))


static func _is_inside_function_name(full: String, index: int) -> bool:
	var start := index
	while start >= 0 and _is_letter(full[start]):
		start -= 1
	var end := index
	while end < full.length() and _is_letter(full[end]):
		end += 1
	return KNOWN_FUNCTIONS.has(full.substr(start + 1, end - start - 1))


static func _split_variable_runs(input: String) -> String:
	return _replace_with(input, "[a-zA-Z]{2,}", _split_run_replacement)


static func _split_run_replacement(match_result: RegExMatch) -> String:
	var run := match_result.get_string()
	if KNOWN_FUNCTIONS.has(run):
		return run
	var characters: Array[String] = []
	for character in run:
		characters.append(character)
	return "*".join(characters)


static func _is_digit(character: String) -> bool:
	return character >= "0" and character <= "9"


static func _is_letter(character: String) -> bool:
	return (character >= "a" and character <= "z") or (character >= "A" and character <= "Z")