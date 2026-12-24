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
	if l10n.to_bcp47("vi_VN") != "vi-vn" or l10n.to_godot_locale("vi-vn") != "vi_VN":
		push_error("Smoke test failed: unexpected locale normalization.")
		quit(1)
		return
	if l10n.to_godot_locale("zh-hans-cn") != "zh_Hans_CN" or l10n.to_godot_locale("es-419") != "es_419" or l10n.to_godot_locale("en-us-u-ca-gregory") != "en_US_u_ca_gregory":
		push_error("Smoke test failed: unexpected multi-part BCP 47 conversion.")
		quit(1)
		return
	if TranslationServer.translate("title", "common") != "Godot Starter":
		push_error("Smoke test failed: expected msgctxt 'common' title translation.")
		quit(1)
		return
	if TranslationServer.translate_plural("score", "score_plural", 1, "field") != "Point: %d":
		push_error("Smoke test failed: expected msgctxt 'field' plural translation.")
		quit(1)
		return
	var chain: PackedStringArray = l10n.build_fallback_chain("vi-VN")
	if chain != PackedStringArray(["vi-vn", "vi", "en-us"]):
		push_error("Smoke test failed: unexpected fallback chain %s." % [chain])
		quit(1)
		return
	l10n.set_text_locale("vi_VN", false)
	l10n.set_audio_locale("en-US", false)
	if l10n.text_locale != "vi-vn" or l10n.audio_locale != "en-us":
		push_error("Smoke test failed: text_locale and audio_locale must stay independent and lowercase.")
		quit(1)
		return
	if l10n.resolve_vo_path("missing.ogg") != "":
		push_error("Smoke test failed: missing VO must return empty string.")
		quit(1)
		return
	print("smoke ok")
	quit(0)
