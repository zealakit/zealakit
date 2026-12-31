extends Node2D

# Minimal procedural player controller using Godot 4 input actions.
@export var move_speed: float = 220.0

func _physics_process(delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	position += direction * move_speed * delta
