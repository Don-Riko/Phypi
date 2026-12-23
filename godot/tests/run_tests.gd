extends SceneTree
## Runner de pruebas headless.
## Uso: godot --headless --path godot -s tests/run_tests.gd

const TestMathEngine = preload("res://tests/test_math_engine.gd")
const TestNotation = preload("res://tests/test_notation.gd")
const TestAssets = preload("res://tests/test_assets.gd")


func _initialize() -> void:
	var total_failures := 0
	var total_checks := 0

	for test_script in [TestMathEngine, TestNotation, TestAssets]:
		var suite = test_script.new()
		total_failures += suite.run()
		total_checks += suite.checks

	print("Pruebas ejecutadas: %d" % total_checks)
	if total_failures == 0:
		print("Todas las pruebas pasaron.")
	else:
		printerr("%d prueba(s) fallaron." % total_failures)
	quit(1 if total_failures > 0 else 0)