class_name TouchButton
extends Control
## 멀티터치로 눌리는 버튼(조이스틱을 누른 채 다른 손가락으로 눌러도 동작). 알약형·원형.

signal pressed

enum Shape { PILL, CIRCLE }

var text := ""
var caption := ""
var color := UIStyle.GOLD
var shape: int = Shape.PILL
var filled := false
var enabled := true
var progress := 1.0
var _down := -1
var _flash := 0.0

func _init(t := "", c := UIStyle.GOLD, s := Shape.PILL, fill := false) -> void:
	text = t
	color = c
	shape = s
	filled = fill
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventScreenTouch:
		var inside := get_global_rect().has_point(event.position)
		if event.pressed and inside and _down == -1:
			_down = event.index
			get_viewport().set_input_as_handled()
			queue_redraw()
		elif not event.pressed and event.index == _down:
			_down = -1
			if inside and enabled:
				_flash = 0.15
				pressed.emit()
			queue_redraw()

func press() -> void:
	if enabled:
		pressed.emit()

func _process(dt: float) -> void:
	if _flash > 0.0:
		_flash -= dt
		queue_redraw()

func _draw() -> void:
	var r := Rect2(Vector2.ZERO, size)
	var c := color if enabled else UIStyle.DIM
	var pushed := _down != -1 or _flash > 0.0
	var font := UIStyle.font
	if shape == Shape.CIRCLE:
		var center := size * 0.5
		var rad := minf(size.x, size.y) * 0.5 - 4.0
		draw_circle(center, rad, Color(0.02, 0.04, 0.07, 0.78) if not pushed else Color(c, 0.35))
		draw_arc(center, rad, 0, TAU, 48, Color(c, 0.25), 3.0, true)
		draw_arc(center, rad, -PI / 2, -PI / 2 + TAU * clampf(progress, 0, 1), 48, c, 4.0, true)
		if progress >= 1.0 and enabled:
			draw_circle(center, rad - 8, Color(c, 0.16))
		var fs := UIStyle.SIZE_L
		draw_string(font, Vector2(0, center.y + fs * 0.35), text, HORIZONTAL_ALIGNMENT_CENTER, size.x, fs, UIStyle.WHITE)
		if caption != "":
			draw_string(font, Vector2(0, size.y + 18), caption, HORIZONTAL_ALIGNMENT_CENTER, size.x, UIStyle.SIZE_S, c)
		return
	var sb := StyleBoxFlat.new()
	sb.set_corner_radius_all(int(size.y * 0.5))
	sb.bg_color = c if filled else (Color(c, 0.3) if pushed else Color(0.02, 0.04, 0.07, 0.72))
	sb.border_color = c
	sb.set_border_width_all(2)
	draw_style_box(sb, r)
	var fs2 := UIStyle.SIZE_M
	draw_string(font, Vector2(0, size.y * 0.5 + fs2 * 0.36), text, HORIZONTAL_ALIGNMENT_CENTER, size.x, fs2, UIStyle.INK if filled else c)
