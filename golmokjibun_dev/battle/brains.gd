class_name Brains
extends RefCounted
## Brain 구현 모음.

## 적 편: 가까운 아군에게 가서 싸운다. 한 대상에게 붙는 인원은 공격권(토큰)으로 제한하고, 못 받으면 주변을 맴돈다.
class AutoBrain extends Brain:
	func decide(unit: Unit, ctx: Combat) -> Dictionary:
		var foes := ctx.living(1 - unit.team)
		if foes.is_empty():
			return {"move": Vector3.ZERO, "target": null}
		var tgt: Unit = unit.target if unit.target and unit.target.is_alive() and ctx.has_token(unit, unit.target) else null
		if tgt == null:
			tgt = _pick(unit, ctx, foes)
		if ctx.has_token(unit, tgt):
			var to := tgt.flat_pos() - unit.flat_pos()
			return {"move": to.normalized() if to.length() > ctx.attack_range * 0.85 else Vector3.ZERO, "target": tgt}
		var ring := ctx.wait_point(unit, tgt)
		var go := ring - unit.flat_pos()
		return {"move": go.normalized() * minf(1.0, go.length()) if go.length() > 0.3 else Vector3.ZERO, "target": null}

	func _pick(unit: Unit, ctx: Combat, foes: Array) -> Unit:
		var best: Unit = null
		var best_score := INF
		for f in foes:
			var score: float = unit.distance_to(f) + ctx.token_count(f) * 1.4 - (1.0 if f.is_boss else 0.0)
			if score < best_score:
				best_score = score
				best = f
		ctx.take_token(unit, best)
		return best

## 아군 편(자동 전투): 가까운 적을 친다. 같은 적에 몰리지 않게 이미 노리는 아군 수를 고려한다.
class AllyAutoBrain extends Brain:
	func decide(unit: Unit, ctx: Combat) -> Dictionary:
		var foes := ctx.living(1 - unit.team)
		if foes.is_empty():
			return {"move": Vector3.ZERO, "target": null}
		var near := _nearest(unit, foes)
		if unit.distance_to(near) <= ctx.attack_range:
			return {"move": Vector3.ZERO, "target": near}
		var best: Unit = near
		var best_score := INF
		for f in foes:
			var score: float = unit.distance_to(f) + ctx.ally_claims(f, unit) * 1.2
			if score < best_score:
				best_score = score
				best = f
		unit.target = best
		var to := best.flat_pos() - unit.flat_pos()
		return {"move": to.normalized(), "target": best}

## 보스가 조이스틱으로 움직인다. 멈춰 있으면 사거리 안의 적을 자동으로 친다.
class PlayerBrain extends Brain:
	var stick := Vector3.ZERO

	func decide(unit: Unit, ctx: Combat) -> Dictionary:
		var tgt: Unit = null
		var foes := ctx.living(1 - unit.team) if ctx else []
		if not foes.is_empty():
			var near := _nearest(unit, foes)
			if unit.distance_to(near) <= ctx.attack_range * 1.15:
				tgt = near
		if stick.length() > 0.15:
			return {"move": stick, "target": null}
		return {"move": Vector3.ZERO, "target": tgt}

## 전투가 없을 때 보스 뒤를 따라간다.
class FollowBrain extends Brain:
	var leader: Unit
	var offset := Vector3.ZERO

	func decide(unit: Unit, _ctx: Combat) -> Dictionary:
		var spot := leader.flat_pos() + offset
		var go := spot - unit.flat_pos()
		if go.length() < 0.4:
			return {"move": Vector3.ZERO, "target": null}
		return {"move": go.normalized() * minf(1.0, go.length() * 0.6), "target": null}

## 아무것도 하지 않는다(매복 때 떨어진 조직원).
class IdleBrain extends Brain:
	pass
