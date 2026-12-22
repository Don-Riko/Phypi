class_name MathEngine
extends RefCounted
## Punto de entrada del motor matematico.
## Orquesta: parsing -> evaluacion -> trayectoria -> puntuacion -> feedback.
## No depende de nodos, escenas ni del renderizado.

const Parser = preload("res://scripts/math_engine/parser.gd")
const Evaluator = preload("res://scripts/math_engine/evaluator.gd")
const Feedback = preload("res://scripts/math_engine/feedback.gd")

var parser = Parser.new()
var evaluator = Evaluator.new()
var feedback = Feedback.new()
var attempt_counts: Dictionary = {}


func evaluate(expression: String, context: Dictionary) -> Dictionary:
	var challenge_id: String = context.get("id", "")
	var attempts: int = attempt_counts.get(challenge_id, 0) + 1
	attempt_counts[challenge_id] = attempts

	# 1. Parsear la expresion.
	var ast := parser.parse(expression)
	if not parser.error.is_empty() or ast.is_empty():
		return {
			"valid": false,
			"expression": expression,
			"goalReached": false,
			"score": {"accuracy": 0, "efficiency": 0, "creativity": 0, "overall": 0},
			"feedback": {"type": "error", "message": "Syntax error: %s" % parser.error},
			"error": parser.error,
		}

	# 2. Extraer la expresion evaluable (lado derecho de una asignacion).
	var eval_node: Dictionary = ast.expression if ast.type == "Assignment" else ast

	# 3. Generar la trayectoria.
	var x_range: Dictionary = context.get("xRange", {"min": 0, "max": 10, "step": 0.5})
	var trajectory := evaluator.generate_trajectory(eval_node, x_range)
	if trajectory.is_empty():
		return {
			"valid": true,
			"expression": expression,
			"ast": ast,
			"trajectory": [],
			"goalReached": false,
			"score": {"accuracy": 0, "efficiency": 0, "creativity": 0, "overall": 0},
			"feedback": {
				"type": "error",
				"message": "The expression produces no valid points.",
				"details": "Check for division by zero or undefined operations.",
			},
		}

	# 4. Comprobar si se alcanza el objetivo.
	var targets: Array = context.get("targetPoints", [])
	var goal_check := _check_goal(trajectory, targets)

	# 5. Calcular la puntuacion.
	var score := feedback.calculate_score({
		"goalReached": goal_check.goalReached,
		"accuracy": goal_check.accuracy,
		"attemptCount": attempts,
		"expressionComplexity": _calculate_complexity(ast),
	})

	# 6. Generar feedback.
	var feedback_message := feedback.generate({
		"goalReached": goal_check.goalReached,
		"accuracy": goal_check.accuracy,
		"nearestDistance": goal_check.nearestDistance,
		"trajectoryLength": trajectory.size(),
		"attemptCount": attempts,
	})

	return {
		"valid": true,
		"expression": expression,
		"ast": ast,
		"trajectory": trajectory,
		"goalReached": goal_check.goalReached,
		"score": score,
		"feedback": feedback_message,
	}


func parse(expression: String) -> Dictionary:
	return parser.parse(expression)


func evaluate_at(expression: String, x: float) -> float:
	var ast := parser.parse(expression)
	if not parser.error.is_empty() or ast.is_empty():
		return NAN
	var eval_node: Dictionary = ast.expression if ast.type == "Assignment" else ast
	evaluator.last_error = ""
	return evaluator.evaluate(eval_node, {"x": x})


func reset_attempts(challenge_id: String) -> void:
	attempt_counts.erase(challenge_id)


func get_attempt_count(challenge_id: String) -> int:
	return attempt_counts.get(challenge_id, 0)


func _check_goal(trajectory: Array, targets: Array, threshold: float = 30.0) -> Dictionary:
	if targets.is_empty():
		return {"goalReached": true, "accuracy": 100.0, "nearestDistance": 0.0}

	var closest := INF
	for target in targets:
		for point in trajectory:
			var distance := sqrt(pow(point.x - float(target.x), 2) + pow(point.y - float(target.y), 2))
			if distance < closest:
				closest = distance

	var goal_reached := closest <= threshold
	var accuracy: float
	if goal_reached:
		accuracy = maxf(80.0, 100.0 - closest)
	else:
		accuracy = maxf(0.0, 100.0 - closest * 0.5)
	return {
		"goalReached": goal_reached,
		"accuracy": clampf(accuracy, 0.0, 100.0),
		"nearestDistance": closest,
	}


func _calculate_complexity(node: Dictionary) -> int:
	match node.get("type", ""):
		"Number", "Variable":
			return 1
		"UnaryOp":
			return 1 + _calculate_complexity(node.operand)
		"BinaryOp":
			return 1 + _calculate_complexity(node.left) + _calculate_complexity(node.right)
		"FunctionCall":
			var total := 1
			for argument in node.args:
				total += _calculate_complexity(argument)
			return total
		"Assignment":
			return 1 + _calculate_complexity(node.expression)
		_:
			return 1