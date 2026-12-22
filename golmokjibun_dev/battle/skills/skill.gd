class_name Skill
extends RefCounted
## 스킬 공통 틀. 종류마다 _apply()와 wants_auto()를 다르게 구현한다.

var id := ""
var label := ""
var cooldown := 10.0
var _timer := 0.0

func tick(dt: float) -> void:
	_timer = maxf(0.0, _timer - dt)

func ready_ratio(_ctx: Combat) -> float:
	return 1.0 - _timer / cooldown if cooldown > 0.0 else 1.0

func is_ready(ctx: Combat) -> bool:
	return _timer <= 0.0 and ctx.fighting

func activate(ctx: Combat) -> bool:
	if not is_ready(ctx):
		return false
	if not _apply(ctx):
		return false
	_timer = cooldown
	return true

func _apply(_ctx: Combat) -> bool:
	return false

## 자동 전투일 때 지금 쓰면 좋은지 판단한다.
func wants_auto(_ctx: Combat) -> bool:
	return false
