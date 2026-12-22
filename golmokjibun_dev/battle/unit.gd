class_name Unit
extends Node3D
## 전투원 한 명. 체력·위치·공격 상태를 갖고, 체력은 take_damage()/heal()로만 바뀐다.

enum Team { ALLY, ENEMY }

var display_name := ""
var team: int = Team.ALLY
var is_boss := false
var brain: Brain
var active := true

var _max_hp := 100.0
var _hp := 100.0
var power := 5.0
var speed_mult := 1.0
var damage_mult := 1.0

var yaw := 0.0
var cooldown := 0.0
var swing := 0.0
var style := 0
var target: Unit = null
var flash := 0.0
var down := 0.0
var down_time := 0.0
var phase := 0.0
var knock := Vector3.ZERO
var _counter := 0

var model := CharModel.new()
var _ring := MeshInstance3D.new()
var _ring_mat := StandardMaterial3D.new()

func setup(name_text: String, model_id: int, tint: Color, side: int, hp: float, pow: float, boss := false) -> void:
	display_name = name_text
	team = side
	is_boss = boss
	_max_hp = hp
	_hp = hp
	power = pow
	_counter = randi() % 5
	cooldown = randf() * 0.4
	var s: float = GameState.b("char_scale", 1.0)
	scale = Vector3.ONE * s
	model.setup(model_id, tint)
	add_child(model)
	var torus := TorusMesh.new()
	torus.inner_radius = 0.42 if not boss else 0.5
	torus.outer_radius = 0.5 if not boss else 0.62
	torus.rings = 24
	torus.ring_segments = 6
	_ring.mesh = torus
	_ring.scale = Vector3(1, 0.05, 1)
	_ring.position.y = 0.03
	_ring_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_ring_mat.albedo_color = Color("ffcd80") if boss else (Color("68e7ca") if side == Team.ALLY else tint)
	_ring.material_override = _ring_mat
	add_child(_ring)
	_ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func hp() -> float:
	return _hp

func max_hp() -> float:
	return _max_hp

func hp_ratio() -> float:
	return _hp / _max_hp

func is_alive() -> bool:
	return _hp > 0.0

func flat_pos() -> Vector3:
	return Vector3(position.x, 0, position.z)

func distance_to(other: Unit) -> float:
	return flat_pos().distance_to(other.flat_pos())

## 피해를 받는다. 넉백·번쩍임·쓰러짐까지 여기서 처리한다.
func take_damage(amount: int, from: Unit, push := 0.12) -> void:
	if not is_alive():
		return
	_hp = maxf(0.0, _hp - amount)
	flash = 0.21
	if from:
		var dir := (flat_pos() - from.flat_pos()).normalized()
		knock += dir * push
	if _hp <= 0.0:
		swing = 0.0
		down_time = 0.0
		_ring.visible = false
		EventBus.unit_down.emit(self)

func heal(amount: float) -> void:
	if not is_alive():
		return
	_hp = minf(_max_hp, _hp + amount)

func revive(ratio: float) -> void:
	if is_alive():
		return
	_hp = _max_hp * ratio
	down = 0.0
	_ring.visible = true
	model.set_fade(1.0)

func restore_full() -> void:
	_hp = _max_hp
	down = 0.0
	_ring.visible = true
	model.set_fade(1.0)

func next_style() -> int:
	style = [0, 4, 1, 3, 2][_counter % 5]
	_counter += 1
	return style

func update_visual(dt: float) -> void:
	flash = maxf(0.0, flash - dt)
	position += knock
	knock = knock.lerp(Vector3.ZERO, minf(1.0, dt * 14.0))
	rotation.y = -yaw
	if not is_alive():
		down = minf(1.0, down + dt * 3.0)
		down_time += dt
		model.animate(CharModel.Pose.DOWN, 0.0, 0, down, 0.0, dt)
		return
	if swing > 0.0:
		model.animate(CharModel.Pose.ATTACK, 1.0 - swing, style, 0.0, flash, dt)
	elif phase > 0.0:
		model.animate(CharModel.Pose.WALK, phase, 0, 0.0, flash, dt)
	else:
		model.animate(CharModel.Pose.IDLE, 0.0, 0, 0.0, flash, dt)
