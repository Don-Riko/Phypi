class_name TestLevelData
extends RefCounted
## Nivel sandbox para validar sistemas de juego.


static func get_data() -> Dictionary:
	return {
		"id": "test_level",
		"title": "System Test",
		"worldWidth": 2400,
		"worldHeight": 800,
		"playerSpawn": {"x": 100, "y": 600},
		"platforms": [
			{"x": 0, "y": 768, "width": 75, "type": "static"},
			{"x": 300, "y": 620, "width": 4, "type": "static"},
			{"x": 550, "y": 520, "width": 3, "type": "static"},
			{"x": 800, "y": 450, "width": 5, "type": "static"},
			{"x": 1100, "y": 550, "width": 3, "type": "static"},
			{"x": 1350, "y": 420, "width": 4, "type": "static"},
			{"x": 1600, "y": 520, "width": 3, "type": "static"},
			{"x": 1850, "y": 380, "width": 5, "type": "static"},
			{"x": 2100, "y": 480, "width": 4, "type": "static"},
			{"x": 950, "y": 350, "width": 3, "type": "moving", "moveAxis": "x", "moveRange": 80, "moveSpeed": 40},
			{"x": 1500, "y": 350, "width": 2, "type": "moving", "moveAxis": "y", "moveRange": 60, "moveSpeed": 30},
		],
		"obstacles": [
			{"x": 700, "y": 750, "width": 64, "height": 16, "type": "spike", "damage": 10},
			{"x": 1200, "y": 530, "width": 48, "height": 48, "type": "energy_drain", "damage": 5},
		],
		"checkpoints": [
			{"x": 500, "y": 740, "id": "cp_01"},
			{"x": 1100, "y": 520, "id": "cp_02"},
			{"x": 1850, "y": 350, "id": "cp_03"},
		],
		"triggers": [
			{
				"x": 400, "y": 600, "width": 64, "height": 128,
				"id": "trigger_intro", "eventName": "level_intro", "once": true,
				"data": {"message": "Welcome to the test zone"},
			},
			{
				"x": 2200, "y": 400, "width": 64, "height": 128,
				"id": "trigger_end", "eventName": "level_completed", "once": true,
			},
		],
		"interactives": [
			{
				"x": 600, "y": 490, "id": "terminal_01", "type": "terminal", "interactionRadius": 48,
				"data": {"challenge": "trajectory_01"},
			},
			{
				"x": 1400, "y": 390, "id": "item_energy", "type": "item", "interactionRadius": 32,
				"data": {"restoreEnergy": 25},
			},
			{
				"x": 2000, "y": 350, "id": "terminal_02", "type": "terminal", "interactionRadius": 48,
				"data": {"challenge": "trajectory_02"},
			},
		],
		"enemies": [
			{"type": "crawler", "x": 880, "y": 426, "patrolMin": 816, "patrolMax": 944},
			{"type": "wisp", "x": 1600, "y": 440, "patrolMin": 1540, "patrolMax": 1680, "bob": 16},
		],
		"decorations": [
			{"type": "grass_tuft", "x": 150, "y": 752, "layer": "game"},
			{"type": "mushroom", "x": 340, "y": 604, "layer": "game", "bob": 0.4},
			{"type": "crystal", "x": 850, "y": 434, "layer": "game", "bob": 0.8},
			{"type": "lantern", "x": 1120, "y": 534, "layer": "back"},
			{"type": "dead_tree", "x": 1900, "y": 364, "layer": "back", "scale": 1.1},
			{"type": "star_plant", "x": 2160, "y": 464, "layer": "game", "bob": 0.6},
		],
	}