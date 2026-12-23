extends RefCounted
## Pruebas de normalizacion de notacion portadas desde tests/notation.test.ts.

const Notation = preload("res://scripts/math_engine/notation.gd")
const EngineScript = preload("res://scripts/math_engine/math_engine.gd")

var failures: int = 0
var checks: int = 0


func run() -> int:
	failures = 0
	checks = 0
	_check(Notation.normalize("2**n").normalized == "2^n", "notacion: ** en 2**n")
	_check(Notation.normalize("x**2").normalized == "x^2", "notacion: ** en x**2")
	_check(Notation.normalize("2×3").normalized == "2*3", "notacion: signo multiplicar")
	_check(Notation.normalize("6÷2").normalized == "6/2", "notacion: signo dividir")
	_check(Notation.normalize("x²").normalized == "x^2", "notacion: superindice 2")
	_check(Notation.normalize("x³").normalized == "x^3", "notacion: superindice 3")
	_check(Notation.insert_implicit_multiplication("3x") == "3*x", "notacion: 3x")
	_check(Notation.insert_implicit_multiplication("2y") == "2*y", "notacion: 2y")
	_check(Notation.insert_implicit_multiplication("2(x+1)") == "2*(x+1)", "notacion: numero por parentesis")
	_check(Notation.insert_implicit_multiplication("xx") == "x*x", "notacion: xx")
	_check(Notation.insert_implicit_multiplication("xxx") == "x*x*x", "notacion: xxx")
	_check(Notation.normalize("2**x+3xx").normalized == "2^x+3*x*x", "notacion: expresion mixta")
	_check(Notation.normalize("sin(x)").normalized == "sin(x)", "notacion: sin preservado")
	_check(Notation.normalize("sqrt(x)").normalized == "sqrt(x)", "notacion: sqrt preservado")
	_check(Notation.normalize("cos(2x)").normalized == "cos(2*x)", "notacion: funcion con multiplicacion implicita")
	_check(Notation.normalize("2**n").applied.has("double_star_power"), "notacion: reglas aplicadas")

	var engine = EngineScript.new()
	_check(engine.evaluate_at("2**3", 0) == 8.0, "integracion: ** como potencia")
	_check(engine.evaluate_at("x**2", 4) == 16.0, "integracion: x**2")
	_check(engine.evaluate_at("3x", 5) == 15.0, "integracion: multiplicacion implicita")
	_check(engine.evaluate_at("2(x+1)", 4) == 10.0, "integracion: 2(x+1)")
	_check(engine.evaluate_at("xx", 3) == 9.0, "integracion: xx")
	_check(engine.evaluate_at("xxx", 2) == 8.0, "integracion: xxx")
	_check(engine.evaluate_at("x²", 5) == 25.0, "integracion: superindice")
	return failures


func _check(condition: bool, name: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		printerr("FALLO: %s" % name)