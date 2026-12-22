class_name Alley
extends Node3D
## 골목 무대(바닥·건물·간판·조명·비)를 만든다. 회색 박스 수준의 G1용 무대.

const WIDTH := 9.0
const SHOPS := ["국밥집", "인쇄소", "철물점", "수선집", "분식", "복덕방", "정육점", "노래방", "세탁소", "카센터", "약국", "떡집"]
const SIGN_COLORS := ["ffb070", "68e7ca", "ffd27a", "ff7aa8", "8fd3ff", "ffcd80"]

var length := 66.0
var _font: FontFile

func build(len_m: float, font: FontFile) -> void:
	length = len_m
	_font = font
	_environment()
	_ground()
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	var i := 0
	for side in [-1, 1]:
		var z := 20.0
		while z > -length - 6.0:
			var w := rng.randf_range(4.5, 6.5)
			_building(side, z - w * 0.5, w, rng.randf_range(5.5, 9.0), i, rng)
			z -= w + 0.15
			i += 1
	_rain()
	_props(rng)

func _environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.015, 0.02, 0.035)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.35, 0.42, 0.6)
	env.ambient_light_energy = 0.55
	env.fog_enabled = true
	env.fog_light_color = Color(0.08, 0.1, 0.16)
	env.fog_density = 0.018
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color(0.6, 0.7, 1.0)
	moon.light_energy = 0.35
	moon.rotation_degrees = Vector3(-55, 30, 0)
	add_child(moon)

func _ground() -> void:
	var road := StandardMaterial3D.new()
	road.albedo_color = Color(0.11, 0.115, 0.13)
	road.roughness = 0.12
	road.metallic = 0.35
	var walk := StandardMaterial3D.new()
	walk.albedo_color = Color(0.13, 0.12, 0.12)
	walk.roughness = 0.5
	var z := 22.0
	while z > -length - 8.0:
		var seg := MeshInstance3D.new()
		var pm := PlaneMesh.new()
		pm.size = Vector2(WIDTH - 2.0, 8.0)
		seg.mesh = pm
		seg.material_override = road
		seg.position = Vector3(0, 0, z - 4.0)
		add_child(seg)
		for side in [-1, 1]:
			var curb := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(1.0, 0.16, 8.0)
			curb.mesh = bm
			curb.material_override = walk
			curb.position = Vector3(side * (WIDTH * 0.5 - 0.5), 0.08, z - 4.0)
			add_child(curb)
		z -= 8.0

func _building(side: int, z: float, w: float, h: float, idx: int, rng: RandomNumberGenerator) -> void:
	var x := side * (WIDTH * 0.5 + 1.6)
	var wall := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(3.2, h, w)
	wall.mesh = bm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color.from_hsv(rng.randf_range(0.02, 0.12), 0.18, rng.randf_range(0.12, 0.2))
	mat.roughness = 0.9
	wall.material_override = mat
	wall.position = Vector3(x, h * 0.5, z)
	add_child(wall)
	var face_x := side * (WIDTH * 0.5)
	var col := Color(SIGN_COLORS[idx % SIGN_COLORS.size()])
	# 가게 앞 유리(따뜻한 빛) 또는 셔터
	var shop := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(w * 0.8, 2.2)
	shop.mesh = qm
	var glass := StandardMaterial3D.new()
	var lit := rng.randf() < 0.7
	glass.albedo_color = Color(0.9, 0.6, 0.35) if lit else Color(0.25, 0.25, 0.27)
	glass.emission_enabled = lit
	glass.emission = Color(1.0, 0.62, 0.32)
	glass.emission_energy_multiplier = 0.9
	shop.material_override = glass
	shop.position = Vector3(face_x - side * 0.02, 1.25, z)
	shop.rotation.y = -side * PI / 2
	add_child(shop)
	# 간판
	var board := MeshInstance3D.new()
	var sm := BoxMesh.new()
	sm.size = Vector3(0.12, 0.75, w * 0.7)
	board.mesh = sm
	var sign_mat := StandardMaterial3D.new()
	sign_mat.albedo_color = col * 0.4
	sign_mat.emission_enabled = true
	sign_mat.emission = col
	sign_mat.emission_energy_multiplier = 0.55
	board.material_override = sign_mat
	board.position = Vector3(face_x - side * 0.06, 2.85, z)
	add_child(board)
	var label := Label3D.new()
	label.text = SHOPS[idx % SHOPS.size()]
	label.font = _font
	label.font_size = 96
	label.pixel_size = 0.0042
	label.modulate = Color(1, 1, 1)
	label.outline_size = 0
	label.position = Vector3(face_x - side * 0.14, 2.85, z)
	label.rotation.y = -side * PI / 2
	add_child(label)
	# 창문 몇 개
	for k in 3:
		if rng.randf() < 0.45:
			var win := MeshInstance3D.new()
			var wq := QuadMesh.new()
			wq.size = Vector2(0.9, 0.7)
			win.mesh = wq
			var wm := StandardMaterial3D.new()
			wm.emission_enabled = true
			wm.albedo_color = Color(0.9, 0.75, 0.5)
			wm.emission = Color(1.0, 0.8, 0.5)
			wm.emission_energy_multiplier = 0.5
			win.material_override = wm
			win.position = Vector3(face_x - side * 0.02, 4.2 + rng.randf_range(0, h - 5.0), z + (k - 1) * w * 0.3)
			win.rotation.y = -side * PI / 2
			add_child(win)
	_puddle(face_x, z, side, col, rng)
	if idx % 2 == 0:
		var light := OmniLight3D.new()
		light.light_color = col.lerp(Color(1, 0.7, 0.4), 0.5)
		light.light_energy = 2.2
		light.omni_range = 6.5
		light.position = Vector3(face_x - side * 1.0, 2.6, z)
		add_child(light)

## 젖은 바닥에 비친 간판 빛(가짜 반사): 간판 색의 길쭉한 반투명 면
func _puddle(face_x: float, z: float, side: int, col: Color, rng: RandomNumberGenerator) -> void:
	for k in 2:
		var q := MeshInstance3D.new()
		var pm := PlaneMesh.new()
		pm.size = Vector2(rng.randf_range(0.25, 0.6), rng.randf_range(1.4, 2.8))
		q.mesh = pm
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.albedo_color = Color(col, rng.randf_range(0.05, 0.11))
		q.material_override = m
		q.position = Vector3(face_x - side * rng.randf_range(0.9, 2.6), 0.012 + k * 0.002, z + rng.randf_range(-1.2, 1.2))
		q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(q)

func _props(rng: RandomNumberGenerator) -> void:
	var crate_mat := StandardMaterial3D.new()
	crate_mat.albedo_color = Color(0.18, 0.32, 0.6)
	var z := -3.0
	while z > -length:
		var side := -1 if rng.randf() < 0.5 else 1
		var crate := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.55, 0.45, 0.55)
		crate.mesh = bm
		crate.material_override = crate_mat
		crate.position = Vector3(side * (WIDTH * 0.5 - 0.6), 0.38, z)
		add_child(crate)
		z -= rng.randf_range(5.0, 9.0)

func _rain() -> void:
	var rain := CPUParticles3D.new()
	rain.amount = 900
	rain.lifetime = 0.9
	rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	rain.emission_box_extents = Vector3(7, 0.5, 9)
	rain.direction = Vector3(0.15, -1, 0)
	rain.spread = 4
	rain.gravity = Vector3(0, -30, 0)
	rain.initial_velocity_min = 9
	rain.initial_velocity_max = 12
	var q := QuadMesh.new()
	q.size = Vector2(0.012, 0.45)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(0.7, 0.8, 1.0, 0.28)
	m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	q.material = m
	rain.mesh = q
	rain.name = "Rain"
	rain.position = Vector3(0, 9, 0)
	add_child(rain)

func follow_rain(z: float) -> void:
	var rain := get_node_or_null("Rain")
	if rain:
		rain.position.z = z - 2.0
