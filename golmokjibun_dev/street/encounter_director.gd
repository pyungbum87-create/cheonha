class_name EncounterDirector
extends Node3D
## 골목 사건 목록(데이터 표)을 읽어, 보스가 그 지점에 오면 사건을 일으키고 적을 배치한다.

var _list: Array = []
var _done := {}
var _markers := {}
var _font: FontFile

func setup(encounters: Array, font: FontFile) -> void:
	_list = encounters
	_font = font
	for e in _list:
		var mk := Label3D.new()
		mk.text = "!" if e.kind != "end" else "◆"
		mk.font = font
		mk.font_size = 160
		mk.pixel_size = 0.006
		mk.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		mk.modulate = Color("ff8972") if e.kind in ["fight", "ambush"] else Color("ffcd80")
		mk.position = Vector3(0, 2.6, e.z)
		mk.no_depth_test = true
		add_child(mk)
		_markers[e.id] = mk

func reset() -> void:
	_done.clear()
	for k in _markers:
		_markers[k].visible = true

func pulse(t: float) -> void:
	for k in _markers:
		_markers[k].position.y = 2.6 + sin(t * 3.0) * 0.15

## 보스 위치로 새 사건이 시작됐는지 확인한다.
func check(boss_z: float) -> Dictionary:
	for e in _list:
		if not _done.has(e.id) and boss_z <= e.z + 1.0:
			_done[e.id] = true
			_markers[e.id].visible = false
			return e
	return {}

func progress(boss_z: float) -> float:
	var last: float = _list[-1].z if not _list.is_empty() else -60.0
	return clampf(boss_z / last, 0.0, 1.0)

func next_marker_z() -> float:
	for e in _list:
		if not _done.has(e.id):
			return e.z
	return 0.0

func spawn_enemies(e: Dictionary, combat: Combat, at: Vector3) -> void:
	var f: Dictionary = GameState.factions.get(e.get("faction", ""), {})
	var models: Array = f.get("models", [4])
	var tint := Color(f.get("color", "ff8972"))
	var n: int = e.get("enemies", 3)
	for i in n:
		var u := Unit.new()
		u.setup(f.get("name", "적"), models[i % models.size()], tint, Unit.Team.ENEMY, f.get("hp", 40), f.get("power", 3.0))
		u.brain = Brains.AutoBrain.new()
		var ahead: bool = e.kind != "ambush" or i % 2 == 0
		var row: int = i / 2
		var z: float = at.z - 4.5 - row * 1.4 if ahead else at.z + 4.0 + row * 1.4
		var x: float = (-1.6 if i % 2 == 0 else 1.6) + randf_range(-0.6, 0.6)
		u.position = Vector3(clampf(x, -3.2, 3.2), 0, z)
		u.yaw = PI / 2 if ahead else -PI / 2
		combat.add_unit(u)
