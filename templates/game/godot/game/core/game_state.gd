class_name GameState
extends RefCounted

# Minimal pure state container (no node/renderer coupling).
var score: int = 0
var elapsed_seconds: float = 0.0

func tick(delta: float) -> void:
	if delta > 0.0:
		elapsed_seconds += delta

func add_score(points: int) -> void:
	score += points
