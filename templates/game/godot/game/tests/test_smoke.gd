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
	print("smoke ok")
	quit(0)
