class_name RushSkill
extends Skill
## 돌격: 보스가 가까운 적에게 돌진하고, 잠시 아군 공격력·속도가 오른다.

var _cfg: Dictionary

func _init() -> void:
	id = "rush"
	label = "돌격"
	_cfg = GameState.b("skills", {}).get("rush", {})
	cooldown = _cfg.get("cooldown", 12)

func _apply(ctx: Combat) -> bool:
	var boss := ctx.boss
	var foes := ctx.living(Unit.Team.ENEMY)
	if foes.is_empty():
		return false
	var near: Unit = foes[0]
	for f in foes:
		if boss.distance_to(f) < boss.distance_to(near):
			near = f
	var dir := (near.flat_pos() - boss.flat_pos()).normalized()
	var dash := minf(_cfg.get("dash", 3.0), maxf(0.0, boss.distance_to(near) - 0.9))
	boss.position += dir * dash
	ctx.deal(boss, near, int(_cfg.get("dash_damage", 14)), 3, 0.5)
	ctx.start_buff(_cfg.get("duration", 6), _cfg.get("damage_mult", 1.6), _cfg.get("speed_mult", 1.3))
	EventBus.shake.emit(0.25)
	EventBus.toast.emit("돌격!")
	return true

func wants_auto(ctx: Combat) -> bool:
	return ctx.living(Unit.Team.ENEMY).size() >= 2
