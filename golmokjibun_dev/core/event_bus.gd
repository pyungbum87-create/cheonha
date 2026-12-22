extends Node
## 모듈 사이 알림만 전달한다. 상태는 들고 있지 않는다.

signal unit_hit(attacker, target, damage: int, style: int)
signal unit_down(unit)
signal fight_started(encounter: Dictionary)
signal fight_ended(win: bool, encounter: Dictionary)
signal money_changed(value: int)
signal toast(text: String)
signal shake(power: float)
signal hitstop(seconds: float)
