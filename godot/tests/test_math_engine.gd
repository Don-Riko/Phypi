extends RefCounted
## Pruebas del motor matematico portadas desde tests/math-engine.test.ts.

const Lexer = preload("res://scripts/math_engine/lexer.gd")
const Parser = preload("res://scripts/math_engine/parser.gd")
const Evaluator = preload("res://scripts/math_engine/evaluator.gd")
const EngineScript = preload("res://scripts/math_engine/math_engine.gd")

var failures: int = 0
var checks: int = 0


func run() -> int:
	failures = 0
	checks = 0
	_test_lexer()
	_test_parser()
	_test_evaluator()
	_test_engine()
	return failures


func _check(condition: bool, name: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		printerr("FALLO: %s" % name)


func _eval_expression(expression: String, variables: Dictionary = {}) -> float:
	var parser = Parser.new()
	var evaluator = Evaluator.new()
	var ast: Dictionary = parser.parse(expression)
	if ast.is_empty():
		return NAN
	return evaluator.evaluate(ast, variables)


func _test_lexer() -> void:
	var lexer = Lexer.new("42")
	var tokens := lexer.tokenize()
	_check(tokens[0].type == Lexer.TokenType.NUMBER and tokens[0].value == "42", "lexer: numero entero")

	lexer = Lexer.new("3.14")
	tokens = lexer.tokenize()
	_check(tokens[0].type == Lexer.TokenType.NUMBER and tokens[0].value == "3.14", "lexer: decimal")

	lexer = Lexer.new("x")
	tokens = lexer.tokenize()
	_check(tokens[0].type == Lexer.TokenType.VARIABLE and tokens[0].value == "x", "lexer: variable")

	lexer = Lexer.new("+ - * / ^")
	tokens = lexer.tokenize()
	_check(tokens[0].type == Lexer.TokenType.PLUS, "lexer: suma")
	_check(tokens[1].type == Lexer.TokenType.MINUS, "lexer: resta")
	_check(tokens[2].type == Lexer.TokenType.MULTIPLY, "lexer: multiplicacion")
	_check(tokens[3].type == Lexer.TokenType.DIVIDE, "lexer: division")
	_check(tokens[4].type == Lexer.TokenType.POWER, "lexer: potencia")

	lexer = Lexer.new("sin(x)")
	tokens = lexer.tokenize()
	_check(tokens[0].type == Lexer.TokenType.FUNCTION and tokens[0].value == "sin", "lexer: funcion")

	lexer = Lexer.new("y = -0.5*x^2 + 5")
	tokens = lexer.tokenize()
	_check(tokens.size() > 5, "lexer: expresion completa")
	_check(tokens[0].type == Lexer.TokenType.VARIABLE, "lexer: asignacion inicia con variable")
	_check(tokens[1].type == Lexer.TokenType.EQUALS, "lexer: asignacion contiene =")

	lexer = Lexer.new("x & y")
	lexer.tokenize()
	_check(not lexer.last_error.is_empty(), "lexer: caracter invalido produce error")


func _test_parser() -> void:
	var parser = Parser.new()
	var ast: Dictionary = parser.parse("42")
	_check(ast.get("type") == "Number" and ast.get("value") == 42.0, "parser: numero")

	ast = parser.parse("2 + 3")
	_check(ast.get("type") == "BinaryOp" and ast.get("operator") == "+", "parser: suma")

	ast = parser.parse("2 + 3 * 4")
	_check(ast.get("operator") == "+" and ast.right.get("type") == "BinaryOp", "parser: precedencia")

	ast = parser.parse("y = 2*x + 1")
	_check(ast.get("type") == "Assignment" and ast.get("variable") == "y", "parser: asignacion")

	ast = parser.parse("(2 + 3) * 4")
	_check(ast.get("operator") == "*" and ast.left.get("type") == "BinaryOp", "parser: parentesis")

	ast = parser.parse("-5")
	_check(ast.get("type") == "UnaryOp", "parser: negacion unaria")

	ast = parser.parse("sin(x)")
	_check(ast.get("type") == "FunctionCall" and ast.get("name") == "sin" and ast.args.size() == 1, "parser: funcion")

	ast = parser.parse("x^2^3")
	_check(ast.get("operator") == "^" and ast.right.get("type") == "BinaryOp", "parser: potencia asociativa a derecha")

	parser.parse("2 +")
	_check(not parser.error.is_empty(), "parser: sintaxis invalida '2+'")
	parser.parse("(2 + 3")
	_check(not parser.error.is_empty(), "parser: parentesis sin cerrar")
	parser.parse("")
	_check(not parser.error.is_empty(), "parser: expresion vacia")


func _test_evaluator() -> void:
	_check(_eval_expression("42") == 42.0, "evaluador: numero")
	_check(is_equal_approx(_eval_expression("3.14"), 3.14), "evaluador: decimal")
	_check(_eval_expression("2 + 3") == 5.0, "evaluador: suma")
	_check(_eval_expression("10 - 4") == 6.0, "evaluador: resta")
	_check(_eval_expression("3 * 7") == 21.0, "evaluador: multiplicacion")
	_check(_eval_expression("10 / 2") == 5.0, "evaluador: division")
	_check(_eval_expression("2^3") == 8.0, "evaluador: potencia")
	_check(_eval_expression("2 + 3 * 4") == 14.0, "evaluador: precedencia")
	_check(_eval_expression("(2 + 3) * 4") == 20.0, "evaluador: parentesis")
	_check(_eval_expression("x + 1", {"x": 5}) == 6.0, "evaluador: variable")
	_check(_eval_expression("2*x + y", {"x": 3, "y": 1}) == 7.0, "evaluador: variables")
	_check(is_equal_approx(_eval_expression("sin(0)"), 0.0), "evaluador: sin")
	_check(is_equal_approx(_eval_expression("cos(0)"), 1.0), "evaluador: cos")
	_check(_eval_expression("sqrt(9)") == 3.0, "evaluador: sqrt")
	_check(_eval_expression("abs(-5)") == 5.0, "evaluador: abs")
	_check(_eval_expression("-0.5*x^2 + 5", {"x": 0}) == 5.0, "evaluador: cuadratica en x=0")
	_check(_eval_expression("-0.5*x^2 + 5", {"x": 2}) == 3.0, "evaluador: cuadratica en x=2")
	_check(_eval_expression("-5") == -5.0, "evaluador: negacion")
	_check(_eval_expression("-(2+3)") == -5.0, "evaluador: negacion con parentesis")

	var evaluator = Evaluator.new()
	var parser = Parser.new()
	evaluator.last_error = ""
	evaluator.evaluate(parser.parse("1/0"))
	_check(evaluator.last_error.contains("Division entre cero"), "evaluador: division entre cero")
	evaluator.last_error = ""
	evaluator.evaluate(parser.parse("x + 1"))
	_check(evaluator.last_error.contains("Variable no definida 'x'"), "evaluador: variable no definida")

	var trajectory: Array = evaluator.generate_trajectory(parser.parse("x + 1"), {"min": 0, "max": 3, "step": 1})
	_check(trajectory == [
		{"x": 0.0, "y": 1.0},
		{"x": 1.0, "y": 2.0},
		{"x": 2.0, "y": 3.0},
		{"x": 3.0, "y": 4.0},
	], "evaluador: trayectoria")


func _test_engine() -> void:
	var engine = EngineScript.new()
	var result: Dictionary = engine.evaluate("y = x + 2", {
		"id": "test_01",
		"concept": "functions",
		"allowedOperations": ["+", "-", "*", "/"],
		"objective": "Reach target",
		"targetPoints": [{"x": 5, "y": 7}],
		"xRange": {"min": 0, "max": 10, "step": 1},
	})
	_check(result.get("valid") == true, "motor: expresion valida")
	_check(result.get("trajectory", []).size() > 0, "motor: trayectoria generada")
	_check(result.get("goalReached") == true, "motor: objetivo alcanzado")

	result = engine.evaluate("2 +", {
		"id": "test_02",
		"concept": "functions",
		"allowedOperations": ["+"],
		"objective": "Test",
	})
	_check(result.get("valid") == false and result.has("error"), "motor: sintaxis invalida")

	engine.reset_attempts("track_test")
	_check(engine.get_attempt_count("track_test") == 0, "motor: contador inicial")
	engine.evaluate("x", {
		"id": "track_test",
		"concept": "functions",
		"allowedOperations": ["+"],
		"objective": "Test",
		"xRange": {"min": 0, "max": 5, "step": 1},
	})
	_check(engine.get_attempt_count("track_test") == 1, "motor: contador de intentos")

	result = engine.evaluate("y = -0.5*x^2 + 5", {
		"id": "quadratic_test",
		"concept": "functions",
		"allowedOperations": ["+", "-", "*", "^"],
		"objective": "Reach platform",
		"targetPoints": [{"x": 0, "y": 5}],
		"xRange": {"min": -3, "max": 3, "step": 0.5},
	})
	_check(result.get("valid") == true, "motor: cuadratica valida")
	_check(result.get("goalReached") == true, "motor: cuadratica alcanza objetivo")
	_check(result.score.overall > 0, "motor: puntuacion positiva")

	_check(engine.evaluate_at("x^2", 3) == 9.0, "motor: evaluate_at potencia")
	_check(engine.evaluate_at("y = 2*x + 1", 4) == 9.0, "motor: evaluate_at asignacion")

	result = engine.evaluate("y = x + 100", {
		"id": "feedback_test",
		"concept": "functions",
		"allowedOperations": ["+"],
		"objective": "Reach platform at (5, 7)",
		"targetPoints": [{"x": 5, "y": 7}],
		"xRange": {"min": 0, "max": 10, "step": 1},
	})
	_check(not result.feedback.message.is_empty(), "motor: feedback con mensaje")
	_check(not result.feedback.type.is_empty(), "motor: feedback con tipo")