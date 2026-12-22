class_name HUD
extends CanvasLayer
## 화면 UI. 상태는 읽기만 하고, 사용자의 명령은 신호로 내보낸다.

signal skill_pressed(id: String)
signal auto_toggled
signal speed_toggled
signal dialog_confirmed

var joystick := Joystick.new()
var overhead := Overhead.new()

var _root := Control.new()
var _chips: Array = []
var _banner := PanelContainer.new()
var _banner_title := UIStyle.label("", UIStyle.SIZE_M)
var _banner_right := UIStyle.label("", UIStyle.SIZE_M, UIStyle.GOLD)
var _money := UIStyle.label("", UIStyle.SIZE_M, UIStyle.GOLD)
var _auto := TouchButton.new("자동", UIStyle.TEAL)
var _speed := TouchButton.new("1배속", UIStyle.GOLD)
var _skills := {}
var _dialog := PanelContainer.new()
var _d_title := UIStyle.label("", UIStyle.SIZE_XL, UIStyle.GOLD)
var _d_text := UIStyle.label("", UIStyle.SIZE_M)
var _d_button := TouchButton.new("확인", UIStyle.GOLD, TouchButton.Shape.PILL, true)
var _toast := UIStyle.label("", UIStyle.SIZE_XL, UIStyle.GOLD)
var _toast_t := 0.0
var _last_size := Vector2.ZERO

func _ready() -> void:
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	overhead.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.add_child(overhead)
	joystick.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.add_child(joystick)
	# 위 가운데 배너
	_banner.add_theme_stylebox_override("panel", UIStyle.panel(22))
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 22)
	hb.add_child(_banner_title)
	hb.add_child(_banner_right)
	_banner.add_child(hb)
	_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_banner)
	_root.add_child(_money)
	for b in [_auto, _speed]:
		b.size = Vector2(118, 46)
		_root.add_child(b)
	_auto.filled = true
	_auto.pressed.connect(func(): auto_toggled.emit())
	_speed.pressed.connect(func(): speed_toggled.emit())
	for pair in [["rush", "돌격", UIStyle.TEAL], ["heal", "회복", UIStyle.TEAL], ["finisher", "필살", UIStyle.GOLD]]:
		var sb := TouchButton.new(pair[1], pair[2], TouchButton.Shape.CIRCLE)
		sb.size = Vector2(112, 112) if pair[0] == "finisher" else Vector2(96, 96)
		var id: String = pair[0]
		sb.pressed.connect(func(): skill_pressed.emit(id))
		_root.add_child(sb)
		_skills[id] = sb
	# 가운데 대화창
	_dialog.add_theme_stylebox_override("panel", UIStyle.panel(18))
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 14)
	_d_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_d_text.custom_minimum_size = Vector2(520, 0)
	vb.add_child(_d_title)
	vb.add_child(_d_text)
	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, 58)
	vb.add_child(spacer)
	_dialog.add_child(vb)
	_dialog.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_dialog)
	_d_button.size = Vector2(240, 54)
	_d_button.pressed.connect(func(): dialog_confirmed.emit())
	_root.add_child(_d_button)
	_dialog.visible = false
	_d_button.visible = false
	_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	_toast.add_theme_constant_override("outline_size", 8)
	_root.add_child(_toast)
	EventBus.toast.connect(show_toast)
	EventBus.money_changed.connect(func(v): _money.text = "현금 %s만" % UIStyle.comma(v))
	_money.text = "현금 %s만" % UIStyle.comma(GameState.money())

func bind(cam: Camera3D, combat: Combat) -> void:
	overhead.camera = cam
	overhead.combat = combat

func set_crew(units: Array) -> void:
	for c in _chips:
		c.panel.queue_free()
	_chips.clear()
	for u in units:
		var p := PanelContainer.new()
		p.add_theme_stylebox_override("panel", UIStyle.panel(12))
		p.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var vb := VBoxContainer.new()
		vb.add_theme_constant_override("separation", 4)
		var name_l := UIStyle.label(u.display_name, UIStyle.SIZE_S, UIStyle.GOLD if u.is_boss else UIStyle.WHITE)
		var bar := ProgressBar.new()
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(118, 7)
		var fill := StyleBoxFlat.new()
		fill.bg_color = UIStyle.GOLD if u.is_boss else UIStyle.TEAL
		var bg := StyleBoxFlat.new()
		bg.bg_color = Color(0, 0, 0, 0.55)
		bar.add_theme_stylebox_override("fill", fill)
		bar.add_theme_stylebox_override("background", bg)
		bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		vb.add_child(name_l)
		vb.add_child(bar)
		p.add_child(vb)
		_root.add_child(p)
		_chips.append({"panel": p, "bar": bar, "unit": u})
	_last_size = Vector2.ZERO

func set_banner(title: String, right: String, alert := false) -> void:
	_banner_title.text = title
	_banner_right.text = right
	_banner_title.add_theme_color_override("font_color", UIStyle.CORAL if alert else UIStyle.WHITE)
	_banner.reset_size()
	_last_size = Vector2.ZERO

func set_fight_ui(on: bool) -> void:
	for k in _skills:
		_skills[k].visible = on

func set_toggles(auto: bool, pace: float) -> void:
	_auto.filled = auto
	_auto.text = "자동 ON" if auto else "자동 OFF"
	_speed.text = "%d배속" % int(pace)
	_speed.filled = pace > 1.0
	_auto.queue_redraw()
	_speed.queue_redraw()

func update_skills(combat: Combat) -> void:
	for s in combat.skills:
		var b: TouchButton = _skills[s.id]
		b.progress = s.ready_ratio(combat)
		b.enabled = s.is_ready(combat)
		b.queue_redraw()

func show_dialog(title: String, text: String, button: String) -> void:
	_d_title.text = title
	_d_text.text = text
	_d_button.text = button
	_dialog.visible = true
	_d_button.visible = true
	_d_button.queue_redraw()
	_last_size = Vector2.ZERO

func hide_dialog() -> void:
	_dialog.visible = false
	_d_button.visible = false

func dialog_open() -> bool:
	return _dialog.visible

func confirm_dialog() -> void:
	_d_button.press()

func show_toast(text: String) -> void:
	_toast.text = text
	_toast_t = 1.1

func _process(dt: float) -> void:
	var vs := _root.size
	if vs != _last_size:
		_layout(vs)
		_last_size = vs
	for c in _chips:
		c.bar.value = c.unit.hp_ratio() * 100.0
		c.panel.modulate.a = 1.0 if c.unit.active else 0.35
	_toast_t -= dt
	_toast.visible = _toast_t > 0.0
	_toast.modulate.a = clampf(_toast_t * 3.0, 0.0, 1.0)

func _layout(vs: Vector2) -> void:
	var m := 18.0
	var x := m
	for c in _chips:
		c.panel.position = Vector2(x, m)
		x += 162.0
	_banner.position = Vector2((vs.x - _banner.size.x) * 0.5, m)
	_speed.position = Vector2(vs.x - m - _speed.size.x, m)
	_auto.position = Vector2(_speed.position.x - 12 - _auto.size.x, m)
	_money.position = Vector2(vs.x - m - 260, m + 58)
	_money.size = Vector2(260, 30)
	_money.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	var fin: TouchButton = _skills["finisher"]
	fin.position = Vector2(vs.x - m - 12 - fin.size.x, vs.y - m - 34 - fin.size.y)
	var heal: TouchButton = _skills["heal"]
	heal.position = Vector2(fin.position.x - 22 - heal.size.x, vs.y - m - 34 - heal.size.y)
	var rush: TouchButton = _skills["rush"]
	rush.position = Vector2(heal.position.x - 22 - rush.size.x, vs.y - m - 34 - rush.size.y)
	_dialog.reset_size()
	_dialog.position = (vs - _dialog.size) * 0.5 - Vector2(0, 30)
	_d_button.position = Vector2(vs.x * 0.5 - _d_button.size.x * 0.5, _dialog.position.y + _dialog.size.y - 76)
	_toast.position = Vector2(0, vs.y * 0.26)
	_toast.size = Vector2(vs.x, 50)
