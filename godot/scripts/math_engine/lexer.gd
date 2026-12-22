class_name MathLexer
extends RefCounted
## Tokenizador de expresiones matematicas.
## Solo reconoce sintaxis matematica; no ejecuta codigo ni eval().

const Notation = preload("res://scripts/math_engine/notation.gd")

enum TokenType {
	NUMBER,
	VARIABLE,
	PLUS,
	MINUS,
	MULTIPLY,
	DIVIDE,
	POWER,
	LEFT_PAREN,
	RIGHT_PAREN,
	EQUALS,
	COMMA,
	FUNCTION,
	EOF,
}

const ALLOWED_FUNCTIONS := ["sin", "cos", "tan", "sqrt", "abs", "log"]

var input: String = ""
var position: int = 0
var last_error: String = ""


func _init(raw_input: String = "") -> void:
	# Se eliminan los espacios antes de normalizar, igual que en la version web.
	var stripped := raw_input.replace(" ", "").replace("\t", "").replace("\n", "")
	input = Notation.normalize(stripped).normalized


func tokenize() -> Array:
	position = 0
	last_error = ""
	var tokens: Array = []
	while position < input.length():
		var token := _next_token()
		if token.has("_error"):
			last_error = token._error
			return []
		if not token.is_empty():
			tokens.append(token)
	tokens.append({"type": TokenType.EOF, "value": "", "position": position})
	return tokens


func _next_token() -> Dictionary:
	var character := input[position]
	var start := position

	if _is_digit(character) or (character == "." and _is_digit(_peek(1))):
		return _read_number()

	if _is_letter(character):
		return _read_identifier()

	position += 1
	match character:
		"+":
			return {"type": TokenType.PLUS, "value": "+", "position": start}
		"-":
			return {"type": TokenType.MINUS, "value": "-", "position": start}
		"*":
			return {"type": TokenType.MULTIPLY, "value": "*", "position": start}
		"/":
			return {"type": TokenType.DIVIDE, "value": "/", "position": start}
		"^":
			return {"type": TokenType.POWER, "value": "^", "position": start}
		"(":
			return {"type": TokenType.LEFT_PAREN, "value": "(", "position": start}
		")":
			return {"type": TokenType.RIGHT_PAREN, "value": ")", "position": start}
		"=":
			return {"type": TokenType.EQUALS, "value": "=", "position": start}
		",":
			return {"type": TokenType.COMMA, "value": ",", "position": start}
		_:
			position = start
			push_error("Caracter inesperado '%s' en posicion %d" % [character, start])
			return {"_error": "Caracter inesperado '%s' en posicion %d" % [character, start]}


func _read_number() -> Dictionary:
	var start := position
	var has_decimal := false
	while position < input.length():
		var character := input[position]
		if _is_digit(character):
			position += 1
		elif character == "." and not has_decimal:
			has_decimal = true
			position += 1
		else:
			break
	return {
		"type": TokenType.NUMBER,
		"value": input.substr(start, position - start),
		"position": start,
	}


func _read_identifier() -> Dictionary:
	var start := position
	while position < input.length() and _is_letter(input[position]):
		position += 1
	var value := input.substr(start, position - start)
	if ALLOWED_FUNCTIONS.has(value):
		return {"type": TokenType.FUNCTION, "value": value, "position": start}
	return {"type": TokenType.VARIABLE, "value": value, "position": start}


func _is_digit(character: String) -> bool:
	return character >= "0" and character <= "9"


func _is_letter(character: String) -> bool:
	return (character >= "a" and character <= "z") or (character >= "A" and character <= "Z")


func _peek(offset: int) -> String:
	if position + offset >= input.length():
		return ""
	return input[position + offset]