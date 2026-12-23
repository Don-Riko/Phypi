extends Node
## Construye el mundo a partir de LevelData (diccionarios).
## Equivalente data-driven de LevelLoader.ts.

const PlatformFactory = preload("res://scripts/entities/platform_factory.gd")
const Obstacle = preload("res://scripts/entities/obstacle.gd")
const Checkpoint = preload("res://scripts/entities/checkpoint.gd")
const TriggerZone = preload("res://scripts/entities/trigger_zone.gd")
const InteractiveObject = preload("res://scripts/entities/interactive_object.gd")
const Enemy = preload("res://scripts/entities/enemy.gd")


func load_level(data: Dictionary, parent: Node2D) -> Dictionary:
	var root := Node2D.new()
	root.name = "Level_%s" % data.get("id", "level")
	parent.add_child(root)

	var platforms: Array = data.get("platforms", [])
	var static_platforms := PlatformFactory.create_static_platforms(root, platforms)
	var moving_platforms := PlatformFactory.create_moving_platforms(root, platforms)

	var obstacles: Array = []
	for config in data.get("obstacles", []):
		var obstacle = Obstacle.new()
		obstacle.setup(config)
		root.add_child(obstacle)
		obstacles.append(obstacle)

	var checkpoints: Array = []
	for config in data.get("checkpoints", []):
		var checkpoint = Checkpoint.new()
		checkpoint.setup(config)
		root.add_child(checkpoint)
		checkpoints.append(checkpoint)

	var triggers: Array = []
	for config in data.get("triggers", []):
		var trigger = TriggerZone.new()
		trigger.setup(config)
		root.add_child(trigger)
		triggers.append(trigger)

	var interactives: Array = []
	for config in data.get("interactives", []):
		var interactive = InteractiveObject.new()
		interactive.setup(config)
		root.add_child(interactive)
		interactives.append(interactive)

	var enemies: Array = []
	for config in data.get("enemies", []):
		var enemy = Enemy.new()
		enemy.setup(config)
		root.add_child(enemy)
		enemies.append(enemy)

	return {
		"id": data.get("id", "level"),
		"root": root,
		"staticPlatforms": static_platforms,
		"movingPlatforms": moving_platforms,
		"obstacles": obstacles,
		"checkpoints": checkpoints,
		"triggers": triggers,
		"interactives": interactives,
		"enemies": enemies,
	}


func unload(level: Dictionary) -> void:
	if level.has("root") and is_instance_valid(level.root):
		level.root.queue_free()