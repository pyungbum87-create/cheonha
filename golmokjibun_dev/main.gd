extends Node3D
## 화면 흐름(걷기 → 사건 → 전투 → 결과)만 관리한다. 규칙은 Combat·EncounterDirector가 맡는다.

enum Mode { INTRO, WALK, DIALOG, FIGHT, RESULT, LOST }

var mode: int = Mode.INTRO
var alley := Alley.new()
var combat := Combat.new()
var director := EncounterDirector.new()
var camera := CameraRig.new()
var hud := HUD.new()
var music := AudioStreamPlayer.new()
var fight_music := AudioStreamPlayer.new()
var crew: Array[Unit] = []
var boss: Unit
var current := {}
var clock := 0.0
var fight_time := 0.0
var _stop := 0.0
var _sim := false
var _shots := false
var _sim_wait := 0.0
var _log: Array = []

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	_sim = "--sim" in args
	_shots = "--shots" in args
	var font: FontFile = UIStyle.font
	alley.build(GameState.b("alley_length", 66.0), font)
	add_child(alley)
	add_child(combat)
	director.setup(GameState.district.get("encounters", []), font)
	add_child(director)
	_spawn_crew()
	add_child(camera)
	camera.current = true
	camera.setup(boss)
	add_child(hud)
	hud.bind(camera, combat)
	hud.set_crew(crew)
	hud.set_fight_ui(false)
	hud.set_toggles(combat.auto, combat.pace)
	hud.skill_pressed.connect(func(id): combat.use_skill(id))
	hud.auto_toggled.connect(_toggle_auto)
	hud.speed_toggled.connect(_toggle_speed)
	hud.dialog_confirmed.connect(_on_dialog)
	combat.finished.connect(_on_fight_end)
	EventBus.hitstop.connect(func(s): _stop = maxf(_stop, s))
	_setup_audio()
	_walk_banner()
	hud.show_dialog(GameState.district.get("district", "골목"), "을지상회가 차지한 공덕 뒷골목을 되찾아라.\n왼쪽 아래를 끌어 걷고, 싸움은 자동으로 진행된다.", "출발")
	if _shots:
		_run_shots()

func _setup_audio() -> void:
	for pair in [[music, "res://assets/audio/river.ogg", -10.0], [fight_music, "res://assets/audio/pursuit.ogg", -80.0]]:
		var p: AudioStreamPlayer = pair[0]
		var st: AudioStreamOggVorbis = load(pair[1])
		st.loop = true
		p.stream = st
		p.volume_db = pair[2]
		add_child(p)
		p.play()

func _spawn_crew() -> void:
	var offsets := [Vector3.ZERO, Vector3(-1.3, 0, 1.6), Vector3(1.3, 0, 1.6)]
	var i := 0
	for d in GameState.crew_defs:
		var u := Unit.new()
		var is_b: bool = d.role == "boss"
		u.setup(d.name, d.model, Color("68e7ca"), Unit.Team.ALLY, d.hp, d.power, is_b)
		u.position = Vector3(0, 0, 2.0) + offsets[i]
		u.yaw = -PI / 2
		combat.add_unit(u)
		crew.append(u)
		if is_b:
			boss = u
		i += 1
	combat.boss = boss
	combat.z_min = -GameState.b("alley_length", 66.0) - 4.0
	for j in crew.size():
		if crew[j] != boss:
			var fb := Brains.FollowBrain.new()
			fb.leader = boss
			fb.offset = offsets[j]
			crew[j].brain = fb

func _walk_banner() -> void:
	var pct := int(director.progress(boss.position.z) * 100)
	hud.set_banner(GameState.district.get("district", ""), "진행 %d%%" % pct)

func _toggle_auto() -> void:
	combat.auto = not combat.auto
	hud.set_toggles(combat.auto, combat.pace)

func _toggle_speed() -> void:
	combat.pace = 2.0 if combat.pace < 2.0 else 1.0
	hud.set_toggles(combat.auto, combat.pace)

# ---------- 진행 ----------
func _process(delta: float) -> void:
	var dt := minf(delta, 0.05)
	clock += dt
	if _stop > 0.0:
		_stop -= dt
		dt *= 0.15
	var steps := 6 if _sim else 1
	for k in steps:
		_tick(dt if not _sim else 1.0 / 60.0)
	camera.follow(delta)
	alley.follow_rain(boss.position.z)
	director.pulse(clock)
	hud.update_skills(combat)
	_mix(delta)

func _tick(dt: float) -> void:
	var stick := Vector3(hud.joystick.value.x, 0, hud.joystick.value.y)
	if _sim and mode == Mode.WALK:
		stick = Vector3(0, 0, -1)
	if mode == Mode.WALK:
		combat.set_stick(stick)
		combat.step(dt)
		boss.position.z = clampf(boss.position.z, -GameState.b("alley_length", 66.0), 3.0)
		_walk_banner()
		var e := director.check(boss.position.z)
		if not e.is_empty():
			_start_event(e)
	elif mode == Mode.FIGHT:
		combat.set_stick(stick)
		combat.step(dt)
		fight_time += dt * combat.pace
		hud.set_banner(current.get("title", ""), "적 %d명 · %02d초" % [combat.living(Unit.Team.ENEMY).size(), int(fight_time)], true)
		if _sim and fmod(fight_time, 20.0) < dt * combat.pace and fight_time > 19.0:
			var info := []
			for u in combat.living(Unit.Team.ENEMY):
				info.append("%.1f,%.1f hp%d tok%s tgt%s sw%.2f" % [u.position.x, u.position.z, u.hp(), combat.has_token(u, boss), u.target != null, u.swing])
			print("[DBG] t=%d boss %.1f,%.1f tgt=%s %s" % [fight_time, boss.position.x, boss.position.z, boss.target != null, info])
		if _sim and fight_time > 240.0:
			_log.append("시간 초과")
			get_tree().quit()
	else:
		combat.set_stick(Vector3.ZERO)
		combat.step(dt * 0.0001)
		if _sim:
			_sim_wait += dt
			if _sim_wait > 0.3 and hud.dialog_open():
				_sim_wait = 0.0
				hud.confirm_dialog()

func _mix(dt: float) -> void:
	var fight := mode == Mode.FIGHT
	fight_music.volume_db = lerpf(fight_music.volume_db, -9.0 if fight else -60.0, minf(1.0, dt * 2.0))
	music.volume_db = lerpf(music.volume_db, -16.0 if fight else -10.0, minf(1.0, dt * 2.0))

func _start_event(e: Dictionary) -> void:
	current = e
	match e.kind:
		"fight", "ambush":
			_start_fight(e)
		"talk":
			mode = Mode.DIALOG
			hud.show_dialog(e.title, e.text, e.get("choice", "확인"))
		"end":
			mode = Mode.RESULT
			GameState.secure_district()
			hud.show_dialog(e.title, "%s\n\n획득 현금 %s만 · 인맥 %d" % [e.text, UIStyle.comma(GameState.money() - 880), GameState.influence()], "다시 하기")
			_log.append("완료: 현금 %d" % GameState.money())

func _start_fight(e: Dictionary) -> void:
	mode = Mode.FIGHT
	fight_time = 0.0
	combat.fighting = true
	for u in crew:
		if u == boss:
			continue
		if e.kind == "ambush":
			u.active = false
			u.visible = false
		else:
			u.brain = Brains.AllyAutoBrain.new()
	director.spawn_enemies(e, combat, boss.position)
	hud.set_fight_ui(true)
	EventBus.toast.emit(e.text if e.kind == "ambush" else "시비 발생!")
	EventBus.shake.emit(0.2)

func _on_fight_end(win: bool) -> void:
	_log.append("%s %s %.1f초 보스체력 %d/%d" % [current.get("id"), "승리" if win else "패배", fight_time, boss.hp(), boss.max_hp()])
	hud.set_fight_ui(false)
	if not win:
		mode = Mode.LOST
		hud.show_dialog("쓰러졌다", "을지상회에 밀렸다. 조직을 추슬러 다시 도전하자.", "다시 도전")
		return
	GameState.add_money(int(current.get("reward", 0)))
	EventBus.toast.emit("승리  +%d만" % int(current.get("reward", 0)))
	_regroup()
	mode = Mode.WALK

func _regroup() -> void:
	var offsets := [Vector3.ZERO, Vector3(-1.3, 0, 1.6), Vector3(1.3, 0, 1.6)]
	for j in crew.size():
		var u := crew[j]
		if u == boss:
			continue
		if not u.active:
			u.position = boss.position + offsets[j] + Vector3(0, 0, 2.5)
		u.active = true
		u.visible = true
		if not u.is_alive():
			u.revive(0.5)
		var fb := Brains.FollowBrain.new()
		fb.leader = boss
		fb.offset = offsets[j]
		u.brain = fb

func _on_dialog() -> void:
	hud.hide_dialog()
	match mode:
		Mode.INTRO:
			mode = Mode.WALK
		Mode.DIALOG:
			GameState.add_money(int(current.get("reward", 0)))
			GameState.add_influence(25)
			EventBus.toast.emit("인맥 +25 · 현금 +%d만" % int(current.get("reward", 0)))
			mode = Mode.WALK
		Mode.RESULT, Mode.LOST:
			if _sim:
				for line in _log:
					print("[SIM] ", line)
				print("[SIM] DONE")
				get_tree().quit()
				return
			_restart()

func _restart() -> void:
	for u in combat.units.duplicate():
		if u.team == Unit.Team.ENEMY:
			combat.remove_unit(u)
	var offsets := [Vector3.ZERO, Vector3(-1.3, 0, 1.6), Vector3(1.3, 0, 1.6)]
	for j in crew.size():
		crew[j].restore_full()
		crew[j].position = Vector3(0, 0, 2.0) + offsets[j]
	_regroup()
	combat.gauge = 0.0
	GameState.reset_run()
	director.reset()
	camera.snap()
	mode = Mode.WALK

# ---------- 화면 캡처(검수용) ----------
func _shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/home/claude/shots_g1/%s.png" % name)

func _run_shots() -> void:
	DirAccess.make_dir_recursive_absolute("/home/claude/shots_g1")
	await get_tree().create_timer(1.0).timeout
	await _shot("01_intro")
	hud.confirm_dialog()
	_sim = false
	await get_tree().create_timer(0.3).timeout
	# 걷기
	for i in 40:
		boss.position.z -= 0.12
		await get_tree().process_frame
	await _shot("02_walk")
	while mode != Mode.FIGHT:
		boss.position.z -= 0.1
		await get_tree().process_frame
	await get_tree().create_timer(2.2).timeout
	await _shot("03_fight")
	while mode == Mode.FIGHT:
		await get_tree().process_frame
	while mode != Mode.DIALOG:
		boss.position.z -= 0.1
		await get_tree().process_frame
	await get_tree().create_timer(0.4).timeout
	await _shot("04_talk")
	hud.confirm_dialog()
	while mode != Mode.FIGHT:
		boss.position.z -= 0.1
		await get_tree().process_frame
	await get_tree().create_timer(3.0).timeout
	await _shot("05_ambush")
	await get_tree().create_timer(4.0).timeout
	await _shot("06_ambush_late")
	get_tree().quit()
