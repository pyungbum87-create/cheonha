class_name Brain
extends RefCounted
## 유닛이 어디로 가고 누구를 칠지 정한다. 종류마다 decide()를 다르게 구현한다(다형성).

## 반환: {"move": Vector3(방향, 길이 0~1), "target": Unit 또는 null}
func decide(_unit: Unit, _ctx: Combat) -> Dictionary:
	return {"move": Vector3.ZERO, "target": null}

func _nearest(unit: Unit, list: Array) -> Unit:
	var best: Unit = null
	var best_d := INF
	for other in list:
		var d: float = unit.distance_to(other)
		if d < best_d:
			best_d = d
			best = other
	return best
