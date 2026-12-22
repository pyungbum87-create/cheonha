class_name CharModel
extends Node3D
## 캐릭터 모양과 동작 재생만 맡는다. (뼈 15개 × 216프레임 데이터)

static var _cache := {}

enum Pose { IDLE, WALK, ATTACK, DOWN }

var _poses: PackedFloat32Array
var _joints: Array[MeshInstance3D] = []
var _body := Node3D.new()
var _coat_mat: StandardMaterial3D
var _base_mat: StandardMaterial3D
var _seed := 0.0

static func _load_asset(model: int) -> Array:
	if _cache.has(model):
		return _cache[model]
	var file := FileAccess.open("res://assets/chars/m%d.bin" % model, FileAccess.READ)
	var frames := file.get_buffer(216 * 15 * 28).to_float32_array()
	var meshes: Array[ArrayMesh] = []
	for k in 15:
		var n := file.get_32()
		var nt := file.get_32()
		var v := file.get_buffer(n * 12).to_float32_array()
		var nr := file.get_buffer(n * 12).to_float32_array()
		var cl := file.get_buffer(n * 16).to_float32_array()
		var vs := PackedVector3Array()
		var ns := PackedVector3Array()
		var cs := PackedColorArray()
		vs.resize(n)
		ns.resize(n)
		cs.resize(n)
		for j in n:
			vs[j] = Vector3(v[j * 3], v[j * 3 + 1], v[j * 3 + 2])
			ns[j] = Vector3(nr[j * 3], nr[j * 3 + 1], nr[j * 3 + 2])
			cs[j] = Color(cl[j * 4], cl[j * 4 + 1], cl[j * 4 + 2])
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = vs
		arrays[Mesh.ARRAY_NORMAL] = ns
		arrays[Mesh.ARRAY_COLOR] = cs
		arrays[Mesh.ARRAY_INDEX] = file.get_buffer(nt * 4).to_int32_array()
		var mesh := ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		meshes.append(mesh)
	_cache[model] = [frames, meshes]
	return _cache[model]

func setup(model: int, tint: Color) -> void:
	var asset := _load_asset(model)
	_poses = asset[0]
	_seed = randf() * 10.0
	add_child(_body)
	_body.rotation.x = -PI / 2
	_base_mat = StandardMaterial3D.new()
	_base_mat.vertex_color_use_as_albedo = true
	_base_mat.vertex_color_is_srgb = true
	_base_mat.roughness = 0.6
	_base_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_coat_mat = _base_mat.duplicate()
	_coat_mat.emission_enabled = true
	_coat_mat.emission = tint
	_coat_mat.emission_energy_multiplier = 0.22
	for k in 15:
		var node := MeshInstance3D.new()
		node.mesh = asset[1][k]
		node.material_override = _coat_mat if k in [0, 1, 6, 7, 12] else _base_mat
		_body.add_child(node)
		_joints.append(node)

func set_fade(alpha: float) -> void:
	for mat in [_base_mat, _coat_mat]:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if alpha < 1.0 else BaseMaterial3D.TRANSPARENCY_DISABLED
		mat.albedo_color.a = alpha

## pose: 동작, t: 동작 진행(0~1 또는 걸음 위상), style: 공격 종류, down: 쓰러짐(0~1), flash: 맞음
func animate(pose: int, t: float, style: int, down: float, flash: float, dt: float) -> void:
	_body.rotation.z = down * 1.49 + flash * 0.65
	_body.position.y = down * 0.16
	var frame := 73.0 + sin(Time.get_ticks_msec() * 0.003 + _seed) * 2.0
	match pose:
		Pose.WALK:
			frame = 26.0 + fmod(t, 24.0)
		Pose.ATTACK:
			frame = [76.0 + 17 * t, 91.0 + 20 * t, 133.0 + 20 * t, 154.0 + 30 * t, 185.0 + 30 * t][style]
	var a := floori(frame)
	var b := mini(215, a + 1)
	var u := frame - a
	var blend := 1.0 - exp(-dt * 35.0)
	for k in 15:
		var m := (a * 15 + k) * 7
		var n := (b * 15 + k) * 7
		var p := Vector3(_poses[m], _poses[m + 1], _poses[m + 2]).lerp(Vector3(_poses[n], _poses[n + 1], _poses[n + 2]), u)
		var q := _rot(m).slerp(_rot(n), u)
		var node := _joints[k]
		var w := 1.0 if node.position == Vector3.ZERO else blend
		node.position = node.position.lerp(p, w)
		node.quaternion = node.quaternion.slerp(q, w)

func _rot(m: int) -> Quaternion:
	return Quaternion(_poses[m + 3], _poses[m + 4], _poses[m + 5], _poses[m + 6]).normalized()
