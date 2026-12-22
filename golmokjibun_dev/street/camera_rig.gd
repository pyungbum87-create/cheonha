class_name CameraRig
extends Camera3D
## 보스를 위에서 비스듬히 따라간다. 흔들림 담당.

var target: Node3D
var _shake := 0.0
var _height := 10.5
var _back := 8.0

func setup(t: Node3D) -> void:
	target = t
	_height = GameState.b("camera_height", 10.5)
	_back = GameState.b("camera_back", 8.0)
	fov = GameState.b("camera_fov", 44)
	EventBus.shake.connect(func(p): _shake = maxf(_shake, p))
	snap()

func _goal() -> Vector3:
	var t := target.global_position
	return Vector3(t.x * 0.35, _height, t.z + _back)

func snap() -> void:
	position = _goal()
	look_at(Vector3(target.global_position.x * 0.35, 0.6, target.global_position.z - 1.6))

func follow(dt: float) -> void:
	if target == null:
		return
	position = position.lerp(_goal(), minf(1.0, dt * 4.0))
	var look := Vector3(position.x, 0.6, position.z - _back - 1.6)
	look_at(look)
	if _shake > 0.0:
		h_offset = randf_range(-1, 1) * _shake * 0.35
		v_offset = randf_range(-1, 1) * _shake * 0.35
		_shake = maxf(0.0, _shake - dt * 2.5)
	else:
		h_offset = 0.0
		v_offset = 0.0
