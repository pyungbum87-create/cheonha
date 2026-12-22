class_name HealSkill
extends Skill
## 회복: 아군 체력을 채우고, 쓰러진 조직원을 일으킨다.

var _cfg: Dictionary

func _init() -> void:
	id = "heal"
	label = "회복"
	_cfg = GameState.b("skills", {}).get("heal", {})
	cooldown = _cfg.get("cooldown", 18)

func _apply(ctx: Combat) -> bool:
	for u in ctx.team_units(Unit.Team.ALLY):
		if not u.active:
			continue
		if u.is_alive():
			u.heal(u.max_hp() * _cfg.get("ratio", 0.3))
		elif not u.is_boss:
			u.revive(_cfg.get("revive_ratio", 0.3))
	EventBus.toast.emit("회복!")
	return true

func wants_auto(ctx: Combat) -> bool:
	var total := 0.0
	var n := 0
	for u in ctx.team_units(Unit.Team.ALLY):
		if u.active:
			total += u.hp_ratio()
			n += 1
	return n > 0 and (total / n < 0.6 or ctx.boss.hp_ratio() < 0.45)
