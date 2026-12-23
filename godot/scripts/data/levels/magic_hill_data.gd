class_name MagicHillData
extends RefCounted
## The Wizard Hill: tres desafios de funciones separados por abismos imposibles.


static func get_data() -> Dictionary:
	return {
		"id": "magic_hill",
		"title": "The Wizard Hill",
		"worldWidth": 3600,
		"worldHeight": 1200,
		"playerSpawn": {"x": 80, "y": 1050},
		"platforms": [
			# Seccion 1: zona inicial segura.
			{"x": 0, "y": 1120, "width": 22, "type": "static"},
			{"x": 200, "y": 1030, "width": 4, "type": "static"},
			{"x": 350, "y": 960, "width": 3, "type": "static"},
			{"x": 500, "y": 890, "width": 5, "type": "static"},
			# Plataforma de aterrizaje tras el abismo 1.
			{"x": 1200, "y": 890, "width": 6, "type": "static"},
			# Seccion 2: ascenso al desafio 2.
			{"x": 1350, "y": 810, "width": 3, "type": "static"},
			{"x": 1500, "y": 730, "width": 4, "type": "static"},
			{"x": 1650, "y": 650, "width": 5, "type": "static"},
			# Plataforma de aterrizaje tras el abismo 2.
			{"x": 1900, "y": 280, "width": 6, "type": "static"},
			# Seccion 3: camino al desafio 3.
			{"x": 2080, "y": 230, "width": 3, "type": "static"},
			{"x": 2220, "y": 180, "width": 4, "type": "static"},
			{"x": 2380, "y": 150, "width": 5, "type": "static"},
			# Cima.
			{"x": 2800, "y": -150, "width": 6, "type": "static"},
			{"x": 2750, "y": -190, "width": 30, "type": "static"},
			# Decoracion y exploracion menor.
			{"x": 700, "y": 1050, "width": 3, "type": "static"},
			{"x": 1100, "y": 1000, "width": 2, "type": "static"},
			{"x": 1700, "y": 500, "width": 2, "type": "moving", "moveAxis": "y", "moveRange": 40, "moveSpeed": 20},
		],
		"obstacles": [
			{"x": 850, "y": 1105, "width": 192, "height": 16, "type": "spike", "damage": 20},
			{"x": 1750, "y": 1105, "width": 128, "height": 16, "type": "spike", "damage": 20},
			{"x": 2600, "y": 135, "width": 64, "height": 16, "type": "spike", "damage": 25},
		],
		"checkpoints": [
			{"x": 530, "y": 860, "id": "cp_challenge_1"},
			{"x": 1230, "y": 860, "id": "cp_after_gap_1"},
			{"x": 1680, "y": 620, "id": "cp_challenge_2"},
			{"x": 1930, "y": 250, "id": "cp_after_gap_2"},
			{"x": 2410, "y": 120, "id": "cp_challenge_3"},
			{"x": 2830, "y": -220, "id": "cp_summit"},
		],
		"triggers": [
			{
				"x": 180, "y": 1010, "width": 64, "height": 128,
				"id": "trigger_intro", "eventName": "level_intro", "once": true,
				"data": {"message": "A mysterious transmission...\n\"Find... bright object... top of mountain...\""},
			},
			{
				"x": 620, "y": 870, "width": 48, "height": 64,
				"id": "trigger_hint_1", "eventName": "challenge_hint", "once": true,
				"data": {"message": "The path ahead is broken. This gap is too wide to jump...\nPerhaps a straight path could bridge it."},
			},
			{
				"x": 1620, "y": 630, "width": 48, "height": 64,
				"id": "trigger_hint_2", "eventName": "challenge_hint", "once": true,
				"data": {"message": "The next platform is impossibly high above.\nAn arc might reach it..."},
			},
			{
				"x": 2350, "y": 130, "width": 48, "height": 64,
				"id": "trigger_hint_3", "eventName": "challenge_hint", "once": true,
				"data": {"message": "The summit is far above. One final function to reach the top..."},
			},
			{
				"x": 3200, "y": -220, "width": 100, "height": 64,
				"id": "trigger_hat", "eventName": "hat_reached", "once": true,
				"data": {"message": "The magic hat!"},
			},
		],
		"interactives": [
			{
				"x": 560, "y": 860, "id": "terminal_challenge_1", "type": "terminal", "interactionRadius": 48,
				"data": {
					"challenge": "hill_linear_01",
					"concept": "linear_functions",
					"objective": "Build a straight path to cross the gap (drone will follow it)",
					"allowedOperations": ["+", "-", "*", "x"],
					"targetX": 10, "targetY": 3,
					"xRange": {"min": 0, "max": 14, "step": 0.5},
					"droneMode": "platform",
					"droneTargetY": 890,
				},
			},
			{
				"x": 1700, "y": 620, "id": "terminal_challenge_2", "type": "terminal", "interactionRadius": 48,
				"data": {
					"challenge": "hill_quadratic_01",
					"concept": "quadratic_functions",
					"objective": "Create an arc that reaches the high platform (drone will carry you)",
					"allowedOperations": ["+", "-", "*", "^", "x"],
					"targetX": 5, "targetY": 12,
					"xRange": {"min": 0, "max": 8, "step": 0.25},
					"droneMode": "hook",
					"droneTargetY": 280,
				},
			},
			{
				"x": 2430, "y": 120, "id": "terminal_challenge_3", "type": "terminal", "interactionRadius": 48,
				"data": {
					"challenge": "hill_combined_01",
					"concept": "functions",
					"objective": "Reach the summit! Create a steep rising path (drone carries you up)",
					"allowedOperations": ["+", "-", "*", "/", "^", "x", "sqrt"],
					"targetX": 6, "targetY": 15,
					"xRange": {"min": 0, "max": 8, "step": 0.25},
					"droneMode": "hook",
					"droneTargetY": -150,
				},
			},
			{"x": 400, "y": 860, "id": "energy_orb_1", "type": "item", "interactionRadius": 32, "data": {"restoreEnergy": 30}},
			{"x": 1400, "y": 780, "id": "energy_orb_2", "type": "item", "interactionRadius": 32, "data": {"restoreEnergy": 25}},
			{"x": 2250, "y": 150, "id": "energy_orb_3", "type": "item", "interactionRadius": 32, "data": {"restoreEnergy": 25}},
			{"x": 3200, "y": -220, "id": "magic_hat", "type": "item", "interactionRadius": 48, "data": {"isMagicHat": true}},
		],
		"enemies": [
			# Crawler en la plataforma de aterrizaje tras el abismo 1.
			{"type": "crawler", "x": 1290, "y": 866, "patrolMin": 1216, "patrolMax": 1368, "speed": 45},
			# Wisp que ronda el ascenso al desafio 2.
			{"type": "wisp", "x": 1440, "y": 720, "patrolMin": 1380, "patrolMax": 1500, "bob": 14, "speed": 28},
			# Crawler en el camino al desafio 3.
			{"type": "crawler", "x": 2270, "y": 156, "patrolMin": 2236, "patrolMax": 2332, "speed": 40},
			# Wisp que vigila la cima antes del sombrero.
			{"type": "wisp", "x": 2950, "y": -270, "patrolMin": 2880, "patrolMax": 3040, "bob": 10, "speed": 34, "phase": 2.0},
		],
		"decorations": [
			# Zona inicial: vegetacion y ruinas que guian la mirada.
			{"type": "dead_tree", "x": 120, "y": 1104, "layer": "back", "scale": 1.2},
			{"type": "grass_tuft", "x": 48, "y": 1104, "layer": "game"},
			{"type": "grass_tuft", "x": 244, "y": 1014, "layer": "game", "flip": true},
			{"type": "mushroom", "x": 376, "y": 944, "layer": "game", "bob": 0.4, "phase": 1.0},
			{"type": "crystal", "x": 548, "y": 874, "layer": "game", "bob": 1.0, "lightScale": 0.8},
			{"type": "rune_stone", "x": 470, "y": 874, "layer": "back"},
			# Abismo 1: senales de advertencia y profundidad.
			{"type": "lantern", "x": 628, "y": 1034, "layer": "back", "lightScale": 1.0},
			{"type": "dead_tree", "x": 1130, "y": 984, "layer": "back", "flip": true},
			{"type": "grass_tuft", "x": 1230, "y": 874, "layer": "game"},
			# Seccion 2: setas gigantes y cristales.
			{"type": "mushroom", "x": 1380, "y": 794, "layer": "back", "scale": 1.3},
			{"type": "crystal", "x": 1534, "y": 714, "layer": "game", "bob": 0.8, "phase": 2.0},
			{"type": "arch", "x": 1700, "y": 634, "layer": "back", "scale": 1.1},
			{"type": "rune_stone", "x": 1680, "y": 634, "layer": "game", "flip": true},
			# Plataformas altas.
			{"type": "star_plant", "x": 1950, "y": 264, "layer": "game", "bob": 0.6},
			{"type": "lantern", "x": 2110, "y": 214, "layer": "back"},
			{"type": "crystal", "x": 2270, "y": 164, "layer": "game", "bob": 1.2, "phase": 3.0},
			{"type": "grass_tuft", "x": 2410, "y": 134, "layer": "game"},
			# Cima: enmarque del sombrero magico.
			{"type": "lantern", "x": 2770, "y": -206, "layer": "back", "lightScale": 1.2},
			{"type": "star_plant", "x": 3135, "y": -206, "layer": "game", "bob": 0.8},
			{"type": "star_plant", "x": 3260, "y": -206, "layer": "game", "bob": 0.8, "phase": 2.0},
			{"type": "crystal", "x": 3340, "y": -206, "layer": "game", "bob": 1.0, "phase": 4.0},
			{"type": "arch", "x": 3050, "y": -206, "layer": "back", "scale": 1.2},
		],
	}