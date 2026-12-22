class_name FinisherSkill
extends Skill
## 필살: 게이지가 차면 보스 주변 적을 모두 날려 버린다.

var _cfg: Dictionary

func _init() -> void:
	id = "finisher"
	label = "필살"
	cooldown = 0.0
	_cfg = GameState.b("skills", {}).get("finisher", {})

func ready_ratio(ctx: Combat) -> float:
	return ctx.gauge / 100.0

func is_ready(ctx: Combat) -> bool:
	return ctx.fighting and ctx.gauge >= 100.0

func _apply(ctx: Combat) -> bool:
	var hit_any := false
	for f in ctx.living(Unit.Team.ENEMY):
		if ctx.boss.distance_to(f) <= _cfg.get("radius", 3.2):
			ctx.deal(ctx.boss, f, int(_cfg.get("damage", 42)), 2, _cfg.get("knockback", 1.6))
			hit_any = true
	ctx.gauge = 0.0
	EventBus.hitstop.emit(0.14)
	EventBus.shake.emit(0.6)
	EventBus.toast.emit("필살!")
	return hit_any or true

func wants_auto(ctx: Combat) -> bool:
	var n := 0
	for f in ctx.living(Unit.Team.ENEMY):
		if ctx.boss.distance_to(f) <= _cfg.get("radius", 3.2):
			n += 1
	return n >= 2 or (n >= 1 and ctx.boss.hp_ratio() < 0.3)
