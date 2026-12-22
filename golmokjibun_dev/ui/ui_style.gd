class_name UIStyle
extends RefCounted
## 디자인 토큰(색·글자 크기). 코드 상수와 1:1.

const TEAL := Color("68e7ca")
const GOLD := Color("ffcd80")
const CORAL := Color("ff8972")
const WHITE := Color("f5f1e8")
const DIM := Color("9aafc1")
const INK := Color("0b1520")
const GLASS := Color(0.03, 0.06, 0.1, 0.74)
const LINE := Color(1, 0.8, 0.5, 0.35)

const SIZE_S := 16
const SIZE_M := 20
const SIZE_L := 26
const SIZE_XL := 36

static var font: FontFile = preload("res://assets/fonts/NotoSansKR-sub.otf")

static func panel(radius := 14) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = GLASS
	sb.border_color = LINE
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb

static func label(text: String, size := SIZE_M, color := WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

static func comma(v: int) -> String:
	var s := str(abs(v))
	var out := ""
	while s.length() > 3:
		out = "," + s.substr(s.length() - 3) + out
		s = s.substr(0, s.length() - 3)
	return ("-" if v < 0 else "") + s + out
