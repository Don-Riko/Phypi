class_name MathFeedback
extends RefCounted
## Genera retroalimentacion educativa sin revelar la respuesta.


func generate(context: Dictionary) -> Dictionary:
	var goal_reached: bool = context.get("goalReached", false)
	var accuracy: float = context.get("accuracy", 0.0)
	if goal_reached:
		return _generate_success(context)
	if accuracy >= 70.0:
		return _generate_partial_success(context)
	if accuracy >= 30.0:
		return _generate_hint(context)
	return _generate_error(context)


func calculate_score(context: Dictionary) -> Dictionary:
	var goal_reached: bool = context.get("goalReached", false)
	var accuracy: float = maxf(context.get("accuracy", 0.0), 80.0) if goal_reached else context.get("accuracy", 0.0)
	var attempts: int = context.get("attemptCount", 1)
	var complexity: int = context.get("expressionComplexity", 1)

	# Eficiencia: menos intentos = mejor.
	var efficiency := maxf(0.0, 100.0 - (attempts - 1) * 15.0)

	# Creatividad: las soluciones simples y elegantes puntuan mas.
	var creativity := 90.0
	if complexity > 8:
		creativity = 30.0
	elif complexity > 5:
		creativity = 50.0
	elif complexity > 3:
		creativity = 70.0

	var overall := roundi(accuracy * 0.40 + efficiency * 0.25 + creativity * 0.20 + (15.0 if goal_reached else 0.0))
	return {
		"accuracy": roundi(accuracy),
		"efficiency": roundi(efficiency),
		"creativity": roundi(creativity),
		"overall": mini(100, overall),
	}


func _generate_success(context: Dictionary) -> Dictionary:
	var accuracy: float = context.get("accuracy", 0.0)
	var message := "The mathematical model works perfectly."
	if accuracy >= 95.0:
		message = "Excellent trajectory! The robot reaches the target."
	elif accuracy >= 85.0:
		message = "Solution detected. Path confirmed."
	var details: Variant = null
	if context.has("trajectoryLength"):
		details = "Path length: %d units" % context.trajectoryLength
	return {"type": "success", "message": message, "details": details}


func _generate_partial_success(context: Dictionary) -> Dictionary:
	var nearest: float = context.get("nearestDistance", INF)
	if nearest < 50.0:
		return {
			"type": "partial",
			"message": "The path gets close but does not quite reach the target.",
			"details": "Try adjusting the function parameters to extend the trajectory.",
		}
	return {
		"type": "partial",
		"message": "The robot starts moving correctly, but the path ends before reaching the platform.",
		"details": "Consider modifying the function behavior at larger values.",
	}


func _generate_hint(context: Dictionary) -> Dictionary:
	if context.get("accuracy", 0.0) < 50.0:
		return {
			"type": "hint",
			"message": "The trajectory does not reach the target area. Try changing the direction.",
			"details": "Think about which type of function creates the shape you need.",
		}
	return {
		"type": "hint",
		"message": "Interesting approach, but the path needs adjustment.",
		"details": "The function determines how the robot moves. Experiment with different values.",
	}


func _generate_error(context: Dictionary) -> Dictionary:
	if context.get("accuracy", 0.0) == 0.0:
		return {
			"type": "error",
			"message": "The trajectory does not move toward the objective.",
			"details": "Try a different approach. What kind of curve would reach upward?",
		}
	return {
		"type": "error",
		"message": "The solution does not achieve the intended goal.",
		"details": "Distance from target: %s units." % str(context.get("nearestDistance", 0.0)),
	}