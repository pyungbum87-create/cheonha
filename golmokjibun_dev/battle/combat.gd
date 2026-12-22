class_name Combat
extends Node3D
## 유닛 이동·공격·공격권·스킬·승패를 진행한다. 걷기 중에도 같은 루프로 움직인다.

signal finished(win: bool)

var units: Array[Unit] = []
var boss: Unit
var fighting := false
var auto := true
var pace := 1.0
var gauge := 0.0
var skills: Array[Skill] = []
var bounds_x := 3.4
var z_min := -70.0
var z_max := 5.0
var attack_range := 1.35

var _tokens := {}
var _buff_time := 0.0
var _buff_damage := 1.0
var _buff_speed := 1.0
var _player_brain := Brains.PlayerBrain.new()
var _auto_brain := Brains.AllyAutoBrain.new()
var _sounds: Array[AudioStreamPlayer] = []
var _bal: Dictionary

func _ready() -> void:
	_bal = GameState.balance
	attack_range = _bal.get("attack_range", 1.35) * _bal.get("char_scale", 1.0)
	skills = [RushSkill.new(), HealSkill.new(), FinisherSkill.new()]
	for i in 3:
		var s := AudioStreamPlayer.new()
		s.stream = load("res://assets/audio/hit%d.wav" % i)
		s.volume_db = -9
		add_child(s)
		_sounds.append(s)

func add_unit(u: Unit) -> void:
	units.append(u)
	add_child(u)

func remove_unit(u: Unit) -> void:
	units.erase(u)
	_tokens.erase(u)
	for k in _tokens:
		_tokens[k].erase(u)
	u.queue_free()

func team_units(team: int) -> Array:
	return units.filter(func(u): return u.team == team)

func living(team: int) -> Array:
	return units.filter(func(u): return u.team == team and u.active and u.is_alive())

func set_stick(v: Vector3) -> void:
	_player_brain.stick = v

func boss_brain() -> Brain:
	return _auto_brain if (auto and fighting) else _player_brain

# ---------- 공격권 ----------
func token_count(tgt: Unit) -> int:
	return _tokens.get(tgt, []).size()

func has_token(u: Unit, tgt: Unit) -> bool:
	return u in _tokens.get(tgt, [])

func take_token(u: Unit, tgt: Unit) -> bool:
	for k in _tokens:
		if k != tgt:
			_tokens[k].erase(u)
	if not _tokens.has(tgt):
		_tokens[tgt] = []
	if u in _tokens[tgt]:
		return true
	var cap: int = _bal.get("max_attackers_per_target", 3)
	if _tokens[tgt].size() >= cap:
		return false
	_tokens[tgt].append(u)
	u.target = tgt
	return true

func ally_claims(tgt: Unit, except: Unit) -> int:
	var n := 0
	for u in units:
		if u != except and u.team == Unit.Team.ALLY and u.target == tgt and u.is_alive():
			n += 1
	return n

func wait_point(u: Unit, tgt: Unit) -> Vector3:
	var radius: float = _bal.get("wait_ring_radius", 2.7)
	var ang := fposmod(float(u.get_instance_id() % 997) * 0.7, TAU)
	var p := tgt.flat_pos() + Vector3(cos(ang), 0, sin(ang)) * radius
	p.x = clampf(p.x, -bounds_x, bounds_x)
	return p

func _prune_tokens() -> void:
	for k in _tokens.keys():
		if not is_instance_valid(k) or not k.is_alive():
			_tokens.erase(k)
			continue
		_tokens[k] = _tokens[k].filter(func(u): return is_instance_valid(u) and u.is_alive() and u.active)

# ---------- 버프·게이지 ----------
func start_buff(duration: float, dmg: float, spd: float) -> void:
	_buff_time = duration
	_buff_damage = dmg
	_buff_speed = spd

func buff_left() -> float:
	return _buff_time

func use_skill(id: String) -> bool:
	for s in skills:
		if s.id == id:
			return s.activate(self)
	return false

# ---------- 진행 ----------
func step(dt: float) -> void:
	dt *= pace
	_buff_time = maxf(0.0, _buff_time - dt)
	for s in skills:
		s.tick(dt)
	if fighting and auto:
		for s in skills:
			if s.is_ready(self) and s.wants_auto(self):
				s.activate(self)
	_prune_tokens()
	for u in units:
		if not u.active:
			continue
		_step_unit(u, dt)
	_separate()
	for u in units:
		if u.active:
			u.update_visual(dt)
	for u in units.duplicate():
		if u.team == Unit.Team.ENEMY and not u.is_alive() and u.down_time > 1.6:
			u.model.set_fade(clampf(1.0 - (u.down_time - 1.6) * 2.0, 0.0, 1.0))
			if u.down_time > 2.2:
				remove_unit(u)
	if fighting:
		_check_end()

func _step_unit(u: Unit, dt: float) -> void:
	if not u.is_alive():
		return
	u.cooldown -= dt
	var brain: Brain = boss_brain() if u == boss else u.brain
	if brain == null:
		return
	if u.swing > 0.0:
		var before := u.swing
		u.swing = maxf(0.0, u.swing - dt / (0.8 if u.style >= 3 else 0.6))
		if before > 0.5 and u.swing <= 0.5 and u.target and u.target.is_alive() and u.distance_to(u.target) <= attack_range * 1.25:
			_hit(u, u.target)
		return
	var plan := brain.decide(u, self)
	var tgt: Unit = plan.get("target")
	var move: Vector3 = plan.get("move", Vector3.ZERO)
	if tgt and u.distance_to(tgt) <= attack_range:
		u.target = tgt
		var to := tgt.flat_pos() - u.flat_pos()
		u.yaw = lerp_angle(u.yaw, Vector2(to.x, to.z).angle(), minf(1.0, dt * 16.0))
		u.phase = 0.0
		if u.cooldown <= 0.0:
			u.next_style()
			u.swing = 1.0
			u.cooldown = _bal.get("attack_cooldown", 0.85) + randf() * 0.2
		return
	if move.length() > 0.05:
		var spd: float = _bal.get("fight_speed", 2.9) if fighting else _bal.get("walk_speed", 3.2)
		if u.team == Unit.Team.ALLY:
			spd *= _buff_speed if _buff_time > 0.0 else 1.0
		var step_v := move.limit_length(1.0) * spd * dt
		u.position += step_v
		u.yaw = lerp_angle(u.yaw, Vector2(move.x, move.z).angle(), minf(1.0, dt * 14.0))
		u.phase += step_v.length() * 18.8
	else:
		u.phase = 0.0

func _separate() -> void:
	var live := units.filter(func(u): return u.active and u.is_alive())
	var gap := 0.85 * float(_bal.get("char_scale", 1.0))
	for i in live.size():
		for j in range(i + 1, live.size()):
			var a: Unit = live[i]
			var b: Unit = live[j]
			var d := a.flat_pos() - b.flat_pos()
			var l := d.length()
			if l < gap and l > 0.0001:
				var push := d / l * (gap - l) * 0.5
				a.position += push
				b.position -= push
	for u in live:
		u.position.x = clampf(u.position.x, -bounds_x, bounds_x)
		u.position.z = clampf(u.position.z, z_min, z_max)
		u.position.y = 0.0

func _hit(u: Unit, v: Unit) -> void:
	var mults: Array = _bal.get("style_mult", [1, 1, 1, 1, 1])
	var dmg := u.power * float(mults[u.style]) * randf_range(0.92, 1.08)
	if u.team == Unit.Team.ALLY and _buff_time > 0.0:
		dmg *= _buff_damage
	deal(u, v, roundi(dmg), u.style, 0.45 if u.style == 3 else 0.12)
	if u == boss:
		var splash: float = _bal.get("splash_radius", 1.15)
		var n := 0
		for f in living(Unit.Team.ENEMY):
			if f != v and f.distance_to(v) <= splash and n < 2:
				deal(u, f, roundi(dmg * _bal.get("splash_ratio", 0.5)), u.style, 0.1)
				n += 1

## 모든 피해는 여기를 거친다(게이지·소리·연출 알림 포함).
func deal(from: Unit, to: Unit, amount: int, style: int, push: float) -> void:
	if not to.is_alive():
		return
	to.take_damage(amount, from, push * (0.3 if to.is_boss else 1.0))
	if from == boss:
		gauge = minf(100.0, gauge + _bal.get("finisher_gain_hit", 5))
	elif to == boss:
		gauge = minf(100.0, gauge + _bal.get("finisher_gain_hurt", 2))
	var s := _sounds[randi() % 3]
	s.pitch_scale = randf_range(0.86, 1.12)
	s.play()
	if style >= 2:
		EventBus.hitstop.emit(0.045)
		EventBus.shake.emit(0.08)
	EventBus.unit_hit.emit(from, to, amount, style)

func _check_end() -> void:
	if not boss.is_alive():
		_end(false)
	elif living(Unit.Team.ENEMY).is_empty():
		_end(true)

func _end(win: bool) -> void:
	fighting = false
	_buff_time = 0.0
	_tokens.clear()
	finished.emit(win)
