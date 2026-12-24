extends SceneTree

# Headless smoke test: run via `godot --headless --path game -s res://tests/test_smoke.gd`.
func _init() -> void:
	var state := preload("res://core/game_state.gd").new()
	state.tick(0.25)
	state.add_score(10)
	if state.score != 10 or absf(state.elapsed_seconds - 0.25) > 0.0001:
		push_error("Smoke test failed: unexpected GameState values.")
		quit(1)
		return
	var l10n := preload("res://core/l10n.gd").new()
	var chain: PackedStringArray = l10n.build_fallback_chain("vi-VN")
	if chain != PackedStringArray(["vi-VN", "vi", "en-US"]):
		push_error("Smoke test failed: unexpected fallback chain %s." % [chain])
		quit(1)
		return
	l10n.set_text_locale("vi-VN", false)
	l10n.set_audio_locale("en-US", false)
	if l10n.text_locale != "vi-VN" or l10n.audio_locale != "en-US":
		push_error("Smoke test failed: text_locale and audio_locale must stay independent.")
		quit(1)
		return
	if l10n.resolve_vo_path("missing.ogg") != "":
		push_error("Smoke test failed: missing VO must return empty string.")
		quit(1)
		return
	print("smoke ok")
	quit(0)
