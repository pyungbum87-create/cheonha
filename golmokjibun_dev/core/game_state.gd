extends Node
## 진행 상태와 데이터 표. 값은 메서드로만 바꾼다.

var balance: Dictionary = {}
var crew_defs: Array = []
var factions: Dictionary = {}
var district: Dictionary = {}

var _money := 880
var _influence := 0
var _secured := false

func _ready() -> void:
	balance = _load("res://data/balance.json")
	var crew := _load("res://data/crew.json")
	crew_defs = crew.get("crew", [])
	factions = crew.get("factions", {})
	district = _load("res://data/encounters.json")

func _load(path: String) -> Dictionary:
	var text := FileAccess.get_file_as_string(path)
	var data = JSON.parse_string(text)
	if data is Dictionary:
		return data
	push_error("데이터 파일을 읽을 수 없음: " + path)
	return {}

func money() -> int:
	return _money

func influence() -> int:
	return _influence

func is_secured() -> bool:
	return _secured

func add_money(amount: int) -> void:
	_money += amount
	EventBus.money_changed.emit(_money)

func add_influence(amount: int) -> void:
	_influence += amount

func secure_district() -> void:
	_secured = true

func reset_run() -> void:
	_money = 880
	_influence = 0
	_secured = false
	EventBus.money_changed.emit(_money)

func b(key: String, fallback = 0.0):
	return balance.get(key, fallback)
