extends Node
## Gestiona musica, efectos y volumen. Conserva la interfaz del AudioManager web.
## Los assets de audio se cargan cuando esten disponibles; sin archivos, opera en silencio.

enum SoundCategory { MUSIC, SFX, UI }

var _music_player: AudioStreamPlayer = null
var _current_music_key: String = ""
var music_volume: float = 0.7
var sfx_volume: float = 0.8
var _is_muted: bool = false


func _ready() -> void:
	var settings: Dictionary = SaveManager.get_data().get("settings", {})
	music_volume = settings.get("musicVolume", 0.7)
	sfx_volume = settings.get("sfxVolume", 0.8)
	_music_player = AudioStreamPlayer.new()
	_music_player.bus = "Master"
	add_child(_music_player)


func play_music(key: String, loop: bool = true) -> void:
	if _current_music_key == key:
		return
	stop_music()
	if not ResourceLoader.exists(key):
		return
	_music_player.stream = load(key)
	_music_player.volume_db = linear_to_db(0.0 if _is_muted else music_volume)
	_music_player.play()
	_current_music_key = key


func stop_music() -> void:
	_music_player.stop()
	_music_player.stream = null
	_current_music_key = ""


func play_sfx(key: String) -> void:
	if _is_muted or not ResourceLoader.exists(key):
		return
	var player := AudioStreamPlayer.new()
	player.stream = load(key)
	player.volume_db = linear_to_db(sfx_volume)
	add_child(player)
	player.play()
	player.finished.connect(player.queue_free)


func set_music_volume(volume: float) -> void:
	music_volume = clampf(volume, 0.0, 1.0)
	_music_player.volume_db = linear_to_db(0.0 if _is_muted else music_volume)
	SaveManager.update_settings({"musicVolume": music_volume})


func set_sfx_volume(volume: float) -> void:
	sfx_volume = clampf(volume, 0.0, 1.0)
	SaveManager.update_settings({"sfxVolume": sfx_volume})


func toggle_mute() -> bool:
	_is_muted = not _is_muted
	_music_player.volume_db = linear_to_db(0.0 if _is_muted else music_volume)
	return _is_muted


func get_muted() -> bool:
	return _is_muted


func get_volumes() -> Dictionary:
	return {"music": music_volume, "sfx": sfx_volume}