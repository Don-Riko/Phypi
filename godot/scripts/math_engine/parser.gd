class_name MathParser
extends RefCounted
## Parser descendente recursivo que convierte tokens en un AST.
## Gramatica (de menor a mayor precedencia):
##   expression     = assignment | additive
##   assignment     = variable '=' additive
##   additive       = multiplicative (('+' | '-') multiplicative)*
##   multiplicative = power (('*' | '/') power)*
##   power          = unary ('^' unary)*        (asociativo a derecha)
##   unary          = ('+' | '-') unary | primary
##   primary        = NUMBER | VARIABLE | function_call | '(' expression ')'

const Lexer = preload("res://scripts/math_engine/lexer.gd")
const TokenType = Lexer.TokenType

var tokens: Array = []
var position: int = 0
var error: String = ""


func parse(input: String) -> Dictionary:
	error = ""
	position = 0
	var lexer := Lexer.new(input)
	tokens = lexer.tokenize()
	if not lexer.last_error.is_empty():
		error = lexer.last_error
		return {}
	if tokens.is_empty() or tokens.size() == 1:
		error = "Expresion vacia"
		return {}

	var ast := _parse_expression()
	if not error.is_empty():
		return {}
	if _current().type != TokenType.EOF:
		error = "Token inesperado '%s' en posicion %d" % [_current().value, _current().position]
		return {}
	return ast


func _parse_expression() -> Dictionary:
	return _parse_assignment()


func _parse_assignment() -> Dictionary:
	if _current().type == TokenType.VARIABLE and _peek().type == TokenType.EQUALS:
		var variable: String = _current().value
		_advance()
		_advance()
		var expression := _parse_additive()
		return {"type": "Assignment", "variable": variable, "expression": expression}
	return _parse_additive()


func _parse_additive() -> Dictionary:
	var left := _parse_multiplicative()
	while _current().type == TokenType.PLUS or _current().type == TokenType.MINUS:
		var operator: String = _current().value
		_advance()
		var right := _parse_multiplicative()
		left = {"type": "BinaryOp", "operator": operator, "left": left, "right": right}
	return left


func _parse_multiplicative() -> Dictionary:
	var left := _parse_power()
	while _current().type == TokenType.MULTIPLY or _current().type == TokenType.DIVIDE:
		var operator: String = _current().value
		_advance()
		var right := _parse_power()
		left = {"type": "BinaryOp", "operator": operator, "left": left, "right": right}
	return left


func _parse_power() -> Dictionary:
	var base := _parse_unary()
	# Asociativo a derecha: x^y^z = x^(y^z)
	if _current().type == TokenType.POWER:
		_advance()
		var exponent := _parse_power()
		base = {"type": "BinaryOp", "operator": "^", "left": base, "right": exponent}
	return base


func _parse_unary() -> Dictionary:
	if _current().type == TokenType.MINUS or _current().type == TokenType.PLUS:
		var operator: String = _current().value
		_advance()
		return {"type": "UnaryOp", "operator": operator, "operand": _parse_unary()}
	return _parse_primary()


func _parse_primary() -> Dictionary:
	var token := _current()
	if token.type == TokenType.NUMBER:
		_advance()
		return {"type": "Number", "value": float(token.value)}
	if token.type == TokenType.FUNCTION:
		return _parse_function_call()
	if token.type == TokenType.VARIABLE:
		_advance()
		return {"type": "Variable", "name": token.value}
	if token.type == TokenType.LEFT_PAREN:
		_advance()
		var expression := _parse_expression()
		_expect(TokenType.RIGHT_PAREN, "Se esperaba ')' de cierre")
		return expression
	error = "Token inesperado '%s' en posicion %d" % [token.value, token.position]
	return {}


func _parse_function_call() -> Dictionary:
	var function_name: String = _current().value
	_advance()
	_expect(TokenType.LEFT_PAREN, "Se esperaba '(' despues del nombre de funcion")
	var arguments: Array = []
	if _current().type != TokenType.RIGHT_PAREN:
		arguments.append(_parse_expression())
		while _current().type == TokenType.COMMA:
			_advance()
			arguments.append(_parse_expression())
	_expect(TokenType.RIGHT_PAREN, "Se esperaba ')' despues de los argumentos")
	return {"type": "FunctionCall", "name": function_name, "args": arguments}


func _current() -> Dictionary:
	if position >= tokens.size():
		return {"type": TokenType.EOF, "value": "", "position": -1}
	return tokens[position]


func _peek() -> Dictionary:
	if position + 1 >= tokens.size():
		return {"type": TokenType.EOF, "value": "", "position": -1}
	return tokens[position + 1]


func _advance() -> void:
	position += 1


func _expect(type: int, message: String) -> void:
	if _current().type != type:
		error = "%s en posicion %d" % [message, _current().position]
		return
	_advance()