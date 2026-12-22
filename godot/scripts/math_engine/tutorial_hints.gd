class_name TutorialHints
extends RefCounted
## Pistas estructurales por desafio. Guian sin revelar la solucion.

const HINTS := {
	"hill_linear_01": {
		"concept": "Build a rising straight line to bridge the gap",
		"patterns": ["y = a*x + b", "y = x + b"],
		"tip": "A positive slope (a > 0) makes the line go up. The value \"b\" shifts it vertically.",
	},
	"hill_quadratic_01": {
		"concept": "Build an arc that goes up and then comes back down",
		"patterns": ["y = -a*x^2 + b*x + c", "y = -x^2 + b*x", "y = -(x-a)^2 + b"],
		"tip": "A negative coefficient before x^2 creates a downward curve (an arch). Adjust \"b\" to control the height.",
	},
	"hill_combined_01": {
		"concept": "Build a path that rises steeply toward the summit",
		"patterns": ["y = a*x^2 + b", "y = sqrt(x) * a", "y = a*x + b"],
		"tip": "You can use x^2 for exponential growth, or sqrt(x) for a curve that rises quickly then flattens. Pick values that reach the target height.",
	},
}


static func format_hint(challenge_id: String) -> String:
	if not HINTS.has(challenge_id):
		return ""
	var hint: Dictionary = HINTS[challenge_id]
	var lines: Array[String] = [
		"┌─ TUTORIAL HINT ─────────────────────┐",
		"",
		"  %s" % hint.concept,
		"",
		"  Try structures like:",
	]
	for pattern in hint.patterns:
		lines.append("    → %s" % pattern)
	lines.append("")
	lines.append("  Tip: %s" % hint.tip)
	lines.append("")
	lines.append("└──────────────────────────────────────┘")
	return "\n".join(lines)


static func get_hint(challenge_id: String) -> Dictionary:
	return HINTS.get(challenge_id, {})