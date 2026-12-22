class_name Joystick
extends Control
## 왼쪽 아래 가상 조이스틱. 왼쪽 화면 아래 영역 아무 데나 누르면 그 자리에 생긴다. 키보드(WASD·화살표)도 받는다.

var value := Vector2.ZERO
var _index := -1
var _origin := Vector2.ZERO
var _knob := Vector2.ZERO
var _home := Vector2.ZERO
const RADIUS := 78.0

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _ready() -> void:
	_home = Vector2(150, size.y - 150)
	_origin = _home

func _zone() -> Rect2:
	return Rect2(Vector2(0, size.y * 0.35), Vector2(size.x * 0.45, size.y * 0.65))

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventScreenTouch:
		if event.pressed and _index == -1 and _zone().has_point(event.position):
			_index = event.index
			_origin = event.position
			_knob = Vector2.ZERO
			queue_redraw()
		elif not event.pressed and event.index == _index:
			_index = -1
			_knob = Vector2.ZERO
			_origin = _home
			queue_redraw()
	elif event is InputEventScreenDrag and event.index == _index:
		_knob = (event.position - _origin).limit_length(RADIUS)
		queue_redraw()

func _process(_dt: float) -> void:
	var key := Vector2(Input.get_axis("ui_left", "ui_right"), Input.get_axis("ui_up", "ui_down"))
	for pair in [[KEY_A, Vector2.LEFT], [KEY_D, Vector2.RIGHT], [KEY_W, Vector2.UP], [KEY_S, Vector2.DOWN]]:
		if Input.is_physical_key_pressed(pair[0]):
			key += pair[1]
	value = key.limit_length(1.0) if key.length() > 0.0 else _knob / RADIUS
	if _home.y != size.y - 150:
		_home = Vector2(150, size.y - 150)
		if _index == -1:
			_origin = _home
		queue_redraw()

func _draw() -> void:
	draw_circle(_origin, RADIUS, Color(0.02, 0.04, 0.07, 0.45))
	draw_arc(_origin, RADIUS, 0, TAU, 48, Color(1, 1, 1, 0.22), 2.0, true)
	draw_circle(_origin + _knob, 34, Color(1, 1, 1, 0.3 if _index == -1 else 0.55))
