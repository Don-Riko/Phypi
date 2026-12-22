class_name MathEvaluator
extends RefCounted
## Evaluador seguro del AST. No usa eval() ni Expression con codigo dinamico.

var last_error: String = ""


func evaluate(node: Dictionary, variables: Dictionary = {}) -> float:
	match node.get("type", ""):
		"Number":
			return float(node.value)
		"Variable":
			var variable_name: String = node.name
			if not variables.has(variable_name):
				last_error = "Variable no definida '%s'" % variable_name
				return NAN
			return float(variables[variable_name])
		"BinaryOp":
			return _evaluate_binary_op(node.operator, node.left, node.right, variables)
		"UnaryOp":
			var value := evaluate(node.operand, variables)
			if is_nan(value):
				return NAN
			return -value if node.operator == "-" else value
		"FunctionCall":
			return _evaluate_function(node.name, node.args, variables)
		"Assignment":
			return evaluate(node.expression, variables)
		_:
			last_error = "Tipo de nodo AST desconocido"
			return NAN


func generate_trajectory(node: Dictionary, x_range: Dictionary, additional_vars: Dictionary = {}) -> Array:
	var points: Array = []
	var x: float = x_range.get("min", 0.0)
	while x <= float(x_range.get("max", 10.0)):
		last_error = ""
		var variables := additional_vars.duplicate()
		variables["x"] = x
		var y := evaluate(node, variables)
		if not is_nan(y) and is_finite(y):
			points.append({"x": x, "y": y})
		x += float(x_range.get("step", 0.5))
	return points


func _evaluate_binary_op(operator: String, left: Dictionary, right: Dictionary, variables: Dictionary) -> float:
	var l := evaluate(left, variables)
	if is_nan(l):
		return NAN
	var r := evaluate(right, variables)
	if is_nan(r):
		return NAN

	match operator:
		"+":
			return l + r
		"-":
			return l - r
		"*":
			return l * r
		"/":
			if r == 0.0:
				last_error = "Division entre cero"
				return NAN
			return l / r
		"^":
			return pow(l, r)
		_:
			last_error = "Operador desconocido '%s'" % operator
			return NAN


func _evaluate_function(function_name: String, arguments: Array, variables: Dictionary) -> float:
	var evaluated: Array = []
	for argument in arguments:
		var value := evaluate(argument, variables)
		if is_nan(value):
			return NAN
		evaluated.append(value)

	match function_name:
		"sin":
			return sin(evaluated[0])
		"cos":
			return cos(evaluated[0])
		"tan":
			return tan(evaluated[0])
		"sqrt":
			return sqrt(evaluated[0])
		"abs":
			return abs(evaluated[0])
		"log":
			return log(evaluated[0])
		_:
			last_error = "Funcion desconocida '%s'" % function_name
			return NAN