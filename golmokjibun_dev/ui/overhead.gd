class_name Overhead
extends Control
## 머리 위 체력 바와 피해 숫자를 그린다.

var camera: Camera3D
var combat: Combat
var _pops: Array = []

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _ready() -> void:
	EventBus.unit_hit.connect(_on_hit)

func _on_hit(_from, to, dmg: int, style: int) -> void:
	var big := style >= 2
	_pops.append({"pos": to.global_position + Vector3(randf_range(-0.3, 0.3), 1.9, 0), "text": str(dmg), "t": 0.0, "big": big, "ally": to.team == Unit.Team.ALLY})
	if _pops.size() > 40:
		_pops.pop_front()

func _process(dt: float) -> void:
	for p in _pops:
		p.t += dt
	_pops = _pops.filter(func(p): return p.t < 0.8)
	queue_redraw()

func _draw() -> void:
	if camera == null or combat == null:
		return
	var font := UIStyle.font
	var s: float = GameState.b("char_scale", 1.0)
	for u in combat.units:
		if not u.active or not u.is_alive():
			continue
		var head := u.global_position + Vector3(0, 2.05 * s, 0)
		if camera.is_position_behind(head):
			continue
		var p := camera.unproject_position(head)
		var show := u.is_boss or u.team == Unit.Team.ALLY or combat.fighting
		if not show:
			continue
		var w := 56.0 if u.is_boss else 44.0
		var col := UIStyle.GOLD if u.is_boss else (UIStyle.TEAL if u.team == Unit.Team.ALLY else UIStyle.CORAL)
		draw_rect(Rect2(p.x - w / 2, p.y, w, 6), Color(0, 0, 0, 0.6))
		draw_rect(Rect2(p.x - w / 2, p.y, w * u.hp_ratio(), 6), col)
		if u.team == Unit.Team.ALLY:
			draw_string(font, Vector2(p.x - 60, p.y - 6), u.display_name, HORIZONTAL_ALIGNMENT_CENTER, 120, UIStyle.SIZE_S, Color(1, 1, 1, 0.9))
	for pop in _pops:
		if camera.is_position_behind(pop.pos):
			continue
		var p2 := camera.unproject_position(pop.pos) - Vector2(0, pop.t * 70.0)
		var a := clampf(1.0 - (pop.t - 0.45) / 0.35, 0.0, 1.0)
		var fs := 30 if pop.big else 22
		var c := Color(1, 0.55, 0.5, a) if pop.ally else (Color(1, 0.84, 0.5, a) if pop.big else Color(1, 1, 1, a))
		draw_string_outline(font, p2 - Vector2(40, 0), pop.text, HORIZONTAL_ALIGNMENT_CENTER, 80, fs, 6, Color(0, 0, 0, a * 0.8))
		draw_string(font, p2 - Vector2(40, 0), pop.text, HORIZONTAL_ALIGNMENT_CENTER, 80, fs, c)
