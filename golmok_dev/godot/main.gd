extends Node3D

var kitchen
var wok
var medal
var score_sheet
var scores=[0,0,0,0]
var record=0
var win_time=0.0
var chapter_note
var closing_note
var celebration
var main_ui=[]
var exercise=false
var scores_path="user://wok_cup.cfg"
var guests=["지은","도현","선영","지은"]
var camera: Camera3D
var flame: OmniLight3D
var ui: CanvasLayer
var font = SystemFont.new()
var grains = []
var groups = []
var state_text
var meter
var summary
var guide
var marks = []
var keys = []
var sizzle: AudioStreamPlayer
var foods=["밥","달걀","대파","고추","기름"]
var bowls=[Vector3(-5.55,-.2,-.08),Vector3(4.38,-.2,-1.61),Vector3(-3.94,-.2,-1.61),Vector3(-4,-.2,1.34),Vector3(4.72,-.2,1.3)]
var used=[false,false,false,false,false]
var pouring=[0.,0.,0.,0.,0.]
var dishes=[]
var origins=[]
var dish_offsets=[]
var clink: AudioStreamPlayer
var impact: AudioStreamPlayer
var ribbon: MeshInstance3D
func effect(hit):
 var player=AudioStreamPlayer.new()
 var sample=AudioStreamWAV.new()
 sample.format=AudioStreamWAV.FORMAT_16_BITS
 sample.mix_rate=22050
 var data=PackedByteArray()
 data.resize(13230)
 var rng=RandomNumberGenerator.new()
 rng.seed=98
 for i in 6615:
  var t=i/22050.
  var value=sin(TAU*276*t)*exp(-29*t)+.32*sin(TAU*887*t)*exp(-18*t)+.26*sin(TAU*1473*t)*exp(-21*t)
  if not hit:value=(rng.randf_range(-1,1)*.65+sin(TAU*112*t)*.42)*sin(PI*t/.30)*exp(-7*t)
  data.encode_s16(i*2,int(value*6900))
 sample.data=data
 player.stream=sample
 player.volume_db=-8
 add_child(player)
 return player

func hit_sound():
 if muted or not impact:return
 impact.play()
 if OS.has_feature("mobile"):Input.vibrate_handheld(16)

var badges=[]
var held=-1
var ghost
var bar
var pan_goal=Vector2.ZERO
var pan_offset=Vector2.ZERO
var pan_speed=Vector2.ZERO
var slide=Vector2.ZERO
var inertia=Vector2.ZERO
var last_mouse=Vector2.ZERO
var stamp=0
var launch_power=.7
var sweep_cool=0.
var oil_disc
var sensor_on=false
var calibrated=false
var reference=Vector3.ZERO
var smooth=Vector3.ZERO
var armed=0.
var prev_sign=0.
var sensing=0.
var start = Vector2.ZERO
var tip = 0.0
var dragging = false
var air = 0.0
var time = 0.0
var heat = 0
var temp = 0.0
var rice = 0.0
var egg = 0.0
var still = 0.0
var aroma = 0.0
var crust = 0.0
var coat = 0.0
var burn = 0.0
var dry = 0.0
var even = 0.0
var folded = 0.0
var added = false
var onion = false
var finished = false
var muted = false
var round_id = 0
var total = 0
var tint=-1
var styles = ["집밥 볶음밥","파기름 볶음밥","황금 볶음밥","눌은 볶음밥"]
var hints = ["재료를 넣고 약불로 고르게 뒤집어 주세요.","파기름부터 약불에 볶아 향을 65%까지 올려요.","재료를 넣고 불을 켜기 전에 두 번 비벼요.","약불로 익힌 뒤 강불에 잠시 눌려 주세요."]
const CREAM = Color("fff4dc")
const GOLD = Color("ffca76")
const JADE = Color("8de3c1")

func _ready():
 seed(183)
 exercise=not OS.get_cmdline_user_args().is_empty()
 if not exercise:load_scores()
 kitchen=preload("res://art/kitchen.glb").instantiate()
 add_child(kitchen)
 wok=kitchen.get_node("Wok")
 medal=kitchen.get_node("Medal")
 medal.hide()
 camera=Camera3D.new()
 add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=8.25
 camera.position=Vector3(0,10,6.3)
 camera.look_at(Vector3(0,0.45,0.16))
 camera.current=true
 camera.attributes=null
 var env=Environment.new()
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("e6eeff")
 env.ambient_light_energy=0.32
 env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
 env.tonemap_exposure=.77
 camera.environment=env
 var sun=DirectionalLight3D.new()
 add_child(sun)
 sun.rotation_degrees=Vector3(-56,-34,0)
 sun.light_color=Color("ffdfb1")
 sun.light_energy=.42
 sun.shadow_enabled=true
 sun.directional_shadow_max_distance=24
 var fill=OmniLight3D.new()
 add_child(fill)
 fill.position=Vector3(2,4,-3)
 fill.light_color=Color("accaff")
 fill.light_energy=1.05
 fill.omni_range=10
 flame=OmniLight3D.new()
 add_child(flame)
 flame.position=Vector3(-1.7,1.12,1.5)
 flame.light_color=Color("ff7628")
 flame.omni_range=4
 for k in 4:
  var original=kitchen.get_node(["Rice0","Egg0","Scallion0","Egg0"][k])
  original.hide()
  var mesh=MultiMesh.new()
  mesh.transform_format=MultiMesh.TRANSFORM_3D
  mesh.use_colors=true
  mesh.mesh=original.mesh
  mesh.instance_count=[1540,73,55,32][k]
  var group=MultiMeshInstance3D.new()
  wok.add_child(group)
  group.multimesh=mesh
  var mat=StandardMaterial3D.new()
  mat.vertex_color_use_as_albedo=true
  mat.roughness=.4
  mat.albedo_color=[Color("ffedbf"),Color("ffb319"),Color("62ad33"),Color("e3331c")][k]
  group.material_override=mat
  groups.append(group)
  for i in mesh.instance_count:
   var a=randf()*TAU
   var r=pow(randf(),.62)*1.56
   var scale_factor=randf_range(.75,1.23)*[.046,.093,.067,.048][k]
   var y=.216*r*r+.09+(.05 if k else 0)+randf()*(.35-.085*r*r)
   grains.append([k,i,Vector3(cos(a)*r,y,sin(a)*r),Basis.from_euler(Vector3(randf()*.7,a+randf()*4,randf()*.7)).scaled(Vector3.ONE*scale_factor),randf_range(.55,1.6),Vector3.ZERO])
   mesh.set_instance_color(i,Color.WHITE*randf_range(.72,1.0))
 if not "--test" in OS.get_cmdline_user_args() and not "--ui-test" in OS.get_cmdline_user_args():
  sound()
  clink=effect(true)
  impact=effect(false)
 oil_disc=MeshInstance3D.new()
 var pool=CylinderMesh.new()
 pool.height=.019
 pool.top_radius=.52
 pool.bottom_radius=.52
 oil_disc.mesh=pool
 oil_disc.position.y=.057
 var om=StandardMaterial3D.new()
 om.albedo_color=Color("ca8528")
 om.metallic=.54
 om.roughness=.14
 oil_disc.material_override=om
 wok.add_child(oil_disc)
 ribbon=MeshInstance3D.new()
 var stream_mesh=SphereMesh.new()
 stream_mesh.radius=.07
 stream_mesh.height=.26
 ribbon.mesh=stream_mesh
 ribbon.material_override=om
 ribbon.hide()
 add_child(ribbon)
 interface()
 reset_pan()
 if "--test" in OS.get_cmdline_user_args():
  set_process(false)
  tests()
 if "--ui-test" in OS.get_cmdline_user_args():
  await ui_test()
 if "--cup" in OS.get_cmdline_user_args():
  round_id=3
  reset_pan()
  scores=[98,97,96,100]
  total=391
  action(0)
  finished=true
  victory()
  await get_tree().create_timer(1.4).timeout
  await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../cup.png"))
  get_tree().quit()
 if "--table" in OS.get_cmdline_user_args():
  await get_tree().create_timer(.45).timeout
  await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../table.png"))
  get_tree().quit()
 if "--photo" in OS.get_cmdline_user_args():
  add_food(4)
  action(0)
  for j in 12:cook(.05)
  action(2)
  for i in 75:
   cook(.05)
   if i%20==19: flip()
  air=.49
  await get_tree().create_timer(.21).timeout
  await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../kitchen.png"))
  get_tree().quit()

func sound():
 var wav=AudioStreamWAV.new()
 wav.format=AudioStreamWAV.FORMAT_16_BITS
 wav.mix_rate=22050
 var samples=PackedByteArray()
 samples.resize(44100)
 var prev=0.0
 var pop=0.0
 for i in 22050:
  if randf()<.003: pop=1
  var v=randf_range(-1,1)
  samples.encode_s16(i*2,int((v-prev)*(1100+9000*pop)))
  pop*=.91
  prev=v
 wav.data=samples
 wav.loop_mode=AudioStreamWAV.LOOP_FORWARD
 wav.loop_end=22050
 sizzle=AudioStreamPlayer.new()
 add_child(sizzle)
 sizzle.stream=wav
 sizzle.volume_db=-80
 sizzle.play()

func style(col):
 var sb=StyleBoxFlat.new()
 sb.bg_color=col
 sb.set_corner_radius_all(16)
 return sb

func panel(x,y,w,h):
 var p=Panel.new()
 p.position=Vector2(x,y)
 p.size=Vector2(w,h)
 p.add_theme_stylebox_override("panel",style(Color("122529f6")))
 ui.add_child(p)

func label(x,y,w,h,txt,sz,col=CREAM):
 var l=Label.new()
 l.text=txt
 l.add_theme_font_override("font",font)
 l.add_theme_color_override("font_color",col)
 l.add_theme_font_size_override("font_size",sz)
 l.position=Vector2(x,y)
 l.size=Vector2(w,h)
 l.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
 l.mouse_filter=Control.MOUSE_FILTER_IGNORE
 ui.add_child(l)
 return l

func button(x,y,w,h,txt,id,col):
 var b=Button.new()
 b.text=txt
 b.position=Vector2(x,y)
 b.size=Vector2(w,h)
 b.focus_mode=Control.FOCUS_NONE
 b.add_theme_font_override("font",font)
 b.add_theme_font_size_override("font_size",18)
 for mode in ["normal","hover","pressed"]:
  b.add_theme_stylebox_override(mode,style(col.lightened(.13) if mode=="hover" else col.darkened(.15) if mode=="pressed" else col))
  b.add_theme_color_override("font_"+mode+"_color",Color("142829"))
 b.add_theme_color_override("font_color",Color("142829"))
 b.pressed.connect(action.bind(id))
 ui.add_child(b)
 keys.append(b)

var flavours=["소금","굴소스","미원","참치액"]
var pantry_slots=[0,2,16,17]
var house_flavour=-1
var time_left=0.0
var bottle16:Sprite3D
var droplets=[]
var seasoning_note
var drops_mat=StandardMaterial3D.new()

func pantry_build():
 panel(316,106,650,62)
 seasoning_note=label(330,116,202,43,"",16,GOLD)
 for j in 4:
  button(542+j*105,115,96,44,flavours[j],11+j,CREAM)
 bottle16=Sprite3D.new()
 bottle16.texture=preload("res://art/pantry.png")
 bottle16.hframes=6
 bottle16.vframes=6
 bottle16.shaded=false
 bottle16.pixel_size=.008
 bottle16.rotation.x=-.98
 bottle16.hide()
 add_child(bottle16)
 var bead=SphereMesh.new()
 bead.radial_segments=6
 bead.rings=4
 bead.material=drops_mat
 for j in 28:
  var drop=MeshInstance3D.new()
  drop.mesh=bead
  drop.hide()
  droplets.append(drop)
  add_child(drop)

func stop_seasoning():
 time_left=0
 bottle16.hide()
 for mesh in droplets:mesh.hide()

func sprinkle(j):
 if not added:
  guide.text="밥, 달걀, 대파를 담고 양념을 골라 보세요."
  return
 house_flavour=j
 time_left=1.12
 bottle16.frame=pantry_slots[j]
 bottle16.show()
 drops_mat.albedo_color=Color(["fff9bb","823919","ffffff","e5962a"][j])
 guide.text=flavours[j]+"   ·   "+["깔끔한 소금 간","달짝지근한 감칠맛","감칠맛 한 꼬집","진한 간과 바다 향"][j]+("   /   취향 일치 +4" if j==round_id else "   /   다른 양념으로 바꿀 수 있어요")
 if not muted and clink:clink.play()

func animate_seasoning(dt):
 if time_left<=0:return
 time_left-=dt
 if time_left<=0 or finished:
  stop_seasoning()
  return
 var t=1.12-time_left
 var dry=house_flavour in [0,2]
 var tip=wok.position+Vector3(sin(t*6)*.72,2.08+(.08*sin(t*37) if dry else 0.0),0.08)
 var tilt=2.45+(.23*sin(t*37) if dry else .05*sin(t*6))
 bottle16.rotation=Vector3(-.98,0,tilt)
 bottle16.position=tip-bottle16.transform.basis.y*.64
 for j in droplets.size():
  var a=fposmod(t*2.3-float(j)/droplets.size(),1)
  var mesh=droplets[j]
  mesh.visible=a<=t*2.3 and a>maxf(0,(t-.74)*2.3)
  var radius=a*(.24 if dry else .04)
  mesh.position=tip+Vector3(sin(j*4.)*radius,-1.72*a*a,cos(j*7.)*radius)
  mesh.scale=Vector3.ONE*.045 if dry else Vector3(.052,.13,.052)

func interface():
 font.font_names=["Malgun Gothic","Noto Sans CJK KR","Arial"]
 font.font_weight=650
 ui=CanvasLayer.new()
 add_child(ui)
 panel(24,18,1232,79)
 label(46,26,200,58,"골목상점  /  저녁반",20,GOLD)
 summary=label(254,27,239,58,"",19,JADE)
 guide=label(494,27,597,58,"",18)
 button(1100,34,133,46,"소리 켜짐",8,CREAM)
 panel(24,580,325,89)
 state_text=label(44,581,290,35,"",18,GOLD)
 meter=label(44,611,295,34,"",17)
 bar=ProgressBar.new()
 bar.show_percentage=false
 bar.position=Vector2(46,649)
 bar.size=Vector2(275,9)
 bar.add_theme_stylebox_override("background",style(Color("39504d")))
 bar.add_theme_stylebox_override("fill",style(JADE))
 ui.add_child(bar)
 panel(927,580,329,89)
 for i in 4:marks.append(label(948+(i%2)*150,584+floori(i/2.)*37,145,34,"",17))
 panel(369,611,537,49)
 chapter_note=label(389,617,498,35,"",16,CREAM)
 chapter_note.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 panel(24,682,293,95)
 panel(329,682,366,95)
 panel(707,682,549,95)
 for i in 8:
  button([36,174,338,456,574,716,841,978][i],700,[126,128,108,108,108,118,107,254][i],59,["재료 담기","파기름","약불","강불","불 끄기","비비기","웍질","접시에 담기"][i],i,[CREAM,CREAM,JADE,GOLD,CREAM,CREAM,JADE,GOLD][i])
 button(33,117,126,46,"다시 연습",9,CREAM)
 button(1064,117,182,46,"기울이기 켜기",10,CREAM)
 keys[10].visible=OS.has_feature("mobile")
 for i in 5:
  dishes.append(kitchen.get_node("Portion"+str(i)))
  origins.append(bowls[i])
  dish_offsets.append(dishes[i].position)
  var l=label(0,0,124,37,foods[i],17,CREAM)
  l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
  l.add_theme_stylebox_override("normal",style(Color("17282af5")))
  badges.append(l)
 ghost=label(0,0,144,48,"",19,Color("142829"))
 ghost.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 ghost.add_theme_stylebox_override("normal",style(GOLD))
 ghost.hide()
 score_sheet=CanvasLayer.new()
 score_sheet.layer=2
 add_child(score_sheet)
 pantry_build()
 main_ui=ui.get_children()
 var prior=ui
 ui=score_sheet
 panel(361,472,558,194)
 celebration=label(366,483,548,44,"",26,GOLD)
 closing_note=label(366,531,548,41,"",17,CREAM)
 var last_line=label(366,584,548,49,"첫 손님과 나란히 앉아, 따뜻할 때 함께 먹었다.",18,JADE)
 for node in [celebration,closing_note,last_line]:
  node.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 ui=prior
 score_sheet.hide()

func load_scores():
 var config=ConfigFile.new()
 if config.load(scores_path)!=OK:return
 record=clampi(int(config.get_value("cup","best",0)),0,400)
 muted=config.get_value("cup","muted",false)==true
 round_id=clampi(int(config.get_value("cup","round",0)),0,3)
 for i in round_id:
  scores[i]=clampi(int(config.get_value("cup","round"+str(i),0)),0,100)
  total+=scores[i]

func save_scores():
 if exercise:return
 var config=ConfigFile.new()
 config.set_value("cup","best",record)
 config.set_value("cup","muted",muted)
 config.set_value("cup","round",(round_id+int(finished))%4)
 for i in 4:config.set_value("cup","round"+str(i),scores[i])
 if config.save(scores_path)!=OK:guide.text="이번 기록은 실행 중에만 남아요."

func victory():
 if sensor_on:action(10)
 for obj in main_ui:
  if obj!=keys[8] and obj!=keys[0]:obj.hide()
 record=maxi(record,total)
 celebration.text="골목의 별    ·    %d / 400점"%total
 closing_note.text="네 그릇   %d    %d    %d    %d      최고 %d점"%[scores[0],scores[1],scores[2],scores[3],record]
 win_time=0
 medal.show()
 score_sheet.show()
 for group in groups:group.hide()
 wok.hide()
 for i in 8:keys[i+1].disabled=i!=7
 guide.text="네 주문을 다 마쳤어요. 오늘은 같이 앉아서 먹어요."
 keys[8].text="다시 도전"
 keys[8].position=Vector2(513,689)
 keys[9].hide()
 if not muted and clink:
  clink.pitch_scale=1.5
  clink.play()

func add_food(i):
 if finished or used[i]:return
 if held!=i:origins[i]=bowls[i]
 used[i]=true
 if clink and not muted:
  clink.pitch_scale=.85+.1*i
  clink.play()
 pouring[i]=.34
 dishes[i].hide()
 if i==4:oiled=true
 onion=used[2]
 added=used[0] and used[1] and onion
 guide.text=hints[round_id]
 if i==3:guide.text="고추를 넣어 매콤한 향을 더했어요."
 if i<4:groups[i].show()
 oil_disc.visible=oiled
 distribute()

func center(i):
 return camera.unproject_position(bowls[i])

func pick_projection(p):
 var ray=camera.project_ray_normal(p)
 var begin=camera.project_ray_origin(p)
 return begin+ray*((1.48-begin.y)/ray.y)

func pan_hit(p):
 var d=p-camera.unproject_position(wok.position+Vector3.UP*.68)
 return Vector2(d.x,d.y*1.19).length()<222

func grab(p):
 if finished:return
 start=p
 last_mouse=p
 tip=p.y
 stamp=Time.get_ticks_msec()
 for i in 5:
  var b=center(i)
  if b.distance_to(p)<75 or Rect2(badges[i].position,Vector2(124,37)).has_point(p):
   if used[i]:
    guide.text=foods[i]+"은 이미 넣었어요."
    return
   held=i
   ghost.position=p-Vector2(72,60)
   ghost.text=foods[i]+"  →  웍"
   ghost.show()
   return
 var handle=camera.unproject_position(wok.to_global(Vector3(2.84,1.18,2.13)))
 dragging=pan_hit(p) or handle.distance_to(p)<98
 if dragging:Input.set_default_cursor_shape(Input.CURSOR_DRAG)

func drag_to(p):
 if held>=0:
  var destination=pick_projection(p)
  origins[held]=destination
  dishes[held].position=dish_offsets[held]+destination-bowls[held]
  ghost.position=p-Vector2(72,105)
  ghost.text="놓아서 넣기" if pan_hit(p) else foods[held]+"  →  웍"
  return
 if not dragging:return
 var now=Time.get_ticks_msec()
 var movement=p-last_mouse
 pan_goal=((p-start)/180.).limit_length(.69)
 if p.y<tip:
  tip=p.y
  stamp=now
 if start.y-tip>31 and p.y-tip>39:
  var speed=(p.y-tip)/maxf(.045,(now-stamp)*.001)
  if speed>230 and air<=0:
   flip(clampf(speed/1100.,.32,1.))
   start=p
   tip=p.y
   stamp=now
 if absf(movement.x)>3 and absf(p.x-start.x)>28 and sweep_cool<=0 and air<=0 and (used[0] or used[1] or onion):
  sweep_cool=.22
  inertia.x-=signf(movement.x)*2.6
  even=minf(1,even+.09)
  still*=.7
 last_mouse=p

func release_pan(p,cancel=false):
 if not cancel and held>=0:
  if p.distance_to(start)<13 or pan_hit(p):add_food(held)
  else:guide.text="웍 안에 놓으면 재료가 들어가요."
 if held>=0:
  dishes[held].position=dish_offsets[held]
  if not used[held]:origins[held]=bowls[held]
 ghost.hide()
 held=-1
 dragging=false
 pan_goal=Vector2.ZERO
 Input.set_default_cursor_shape(Input.CURSOR_ARROW)

func reset_pan():
 house_flavour=-1
 stop_seasoning()
 release_pan(Vector2.ZERO,true)
 if medal.visible:
  for obj in main_ui:obj.show()
  ghost.hide()
  keys[10].visible=OS.has_feature("mobile")
 wok.show()
 medal.hide()
 score_sheet.hide()
 for i in 8:keys[i+1].disabled=false
 keys[0].text="소리 꺼짐" if muted else "소리 켜짐"
 chapter_note.text=guests[round_id]+"의 주문    ·    "+["약불로 섞어 익힘 95%","파 향 65% 후 밥과 달걀","달걀 코팅 60% 후 약불","익힘 60% 후 강불로 누룽지 65%"][round_id]
 used.fill(false)
 pouring.fill(0.)
 oiled=false
 oil_disc.hide()
 for dish in dishes:dish.show()
 for group in groups:group.hide()
 slide=Vector2.ZERO
 inertia=Vector2.ZERO
 pan_offset=Vector2.ZERO
 pan_speed=Vector2.ZERO
 heat=0
 temp=0
 rice=0
 egg=0
 still=0
 coat=0
 aroma=0
 crust=0
 burn=0
 dry=0
 even=0
 air=0
 folded=0
 added=false
 onion=false
 finished=false
 guide.text=hints[round_id]
 summary.text="%02d / 04   %s" % [round_id+1,styles[round_id]]
 keys[8].text="접시에 담기"
 keys[8].position=Vector2(978,700)
 keys[9].visible=true
 keys[9].text="다시 연습"
 distribute()

func distribute():
 for g in grains:
  var k=g[0]
  if not used[k]:continue
  var pos:Vector3=g[2]
  var basis:Basis=g[3]
  var height=pos.y-.216*(pos.x*pos.x+pos.z*pos.z)
  var t=clampf((1-air/.59)*(.92+.18*g[4]),0,1)
  var hump=4*t*(1-t)
  if air>0:
   pos=pos.lerp(g[5],t*t*(3-2*t))
   pos.z-=hump*.41*launch_power
   basis=basis.rotated(Vector3.RIGHT,TAU*t)
  var xy=(Vector2(pos.x,pos.z)+slide*(.48+g[4]*.36)).limit_length(1.97)
  pos=Vector3(xy.x,.216*xy.length_squared()+height+hump*g[4]*launch_power,xy.y)
  if not used[0] and k!=0:pos.y-=height*.66
  if pouring[k]>0:
   var a=clampf(1-pouring[k]/.34,0,1)
   pos=wok.to_local(origins[k]).lerp(pos,a)+Vector3.UP*(3.0 if origins[k].y>1 else 7.4)*a*(1-a)
  groups[k].multimesh.set_instance_transform(g[1],Transform3D(basis,pos))

func flip(strength=.72):
 if air>0 or not (used[0] or used[1] or onion or used[3]) or finished:return
 launch_power=strength
 if not muted and impact:impact.play()
 for g in grains:
  g[5]=g[2].rotated(Vector3.UP,randf_range(-2.,2.)*strength)
 air=.59
 if still>.36:
  still=0
  even=minf(1,even+(.29 if added else .08))
  if added and egg<2.5:coat=minf(1,coat+.05)

func cook(dt):
 sweep_cool=maxf(0,sweep_cool-dt)
 ribbon.visible=pouring[4]>0
 if ribbon.visible:
  var at=1-pouring[4]/.34
  ribbon.position=origins[4].lerp(wok.position+Vector3.UP*.12,at)+Vector3.UP*6*at*(1-at)
  oil_disc.scale=Vector3.ONE*maxf(.01,at*at)
 else:oil_disc.scale=Vector3.ONE
 var moving=false
 for i in 5:
  if pouring[i]>0:
   pouring[i]=maxf(0,pouring[i]-dt)
   moving=true
 if moving and air<=0:distribute()
 folded=maxf(0,folded-dt)
 if air>0:
  air=maxf(0,air-dt)
  if air==0:
   hit_sound()
   for g in grains:g[2]=g[5]
  distribute()
 if heat==0:return
 var load_factor=1.09 if added else 1.0
 temp+=([0,.72,1.48][heat]-temp)*(1-exp(-dt*2.5/load_factor))
 var flux=dt*temp*1.12/load_factor
 still+=flux
 if onion and oiled and not used[0]:aroma=minf(1,aroma+flux*.53)
 if used[0]:rice+=flux
 if used[1]:egg+=flux*(.78 if used[0] else 1.04)
 if used[0] and used[1]:
  if egg<3 and still<1.5:coat=minf(1,coat+flux*.045)
  if still>1.15 and temp>.83:crust=minf(1,crust+flux*.3)
  dry+=flux*(.102 if temp>1 else .065)

 if still>3.35+(.5 if oiled else 0):burn+=flux*(.62 if temp>.98 else .24)
 if burn>2.7 or rice>15.9:
  heat=0
  guide.text="과조리 방지로 불을 껐어요. 다시 연습할 수 있어요."

var oiled=false
func outcome():
 return 3 if crust>=.65 else 1 if aroma>=.65 else 2 if coat>=.6 else 0

func sensor_sample(a:Vector3,d:float):
 if a.length_squared()<.001:return
 sensing=0
 if not calibrated:
  reference=a
  smooth=a
  calibrated=true
  return
 var diff=a-smooth
 smooth=smooth.lerp(a,1-exp(-d*5))
 if dragging or held>=0 or finished:return
 pan_goal=Vector2(smooth.x-reference.x,reference.y-smooth.y).limit_length(4.)*.145
 armed=maxf(0,armed-d)
 var push=diff.y if absf(diff.y)>absf(diff.z) else diff.z
 if absf(push)>2.2:
  if armed>0 and prev_sign*push<0 and air<=0:
   flip(clampf(absf(push)*.15,.36,1.))
   armed=0
  elif armed<=0 and air<=0:
   armed=.42
   prev_sign=signf(push)
 if absf(diff.x)>1.6 and sweep_cool<=0 and air<=0 and used.has(true):
  inertia.x-=signf(diff.x)*2.9
  sweep_cool=.28
  even=minf(1,even+.09)
  still*=.7

func action(i):
 if i>=11 and i<=14:
  if not finished:sprinkle(i-11)
  return
 if i==10:
  sensor_on=not sensor_on
  pan_goal=Vector2.ZERO
  sensing=0
  calibrated=false
  armed=0
  keys[10].text="기울이기 끄기" if sensor_on else "기울이기 켜기"
  guide.text="편한 각도에서 시작해 작게 흔들어 주세요." if sensor_on else hints[round_id]
  return
 if i==8:
  muted=not muted
  keys[0].text="소리 꺼짐" if muted else "소리 켜짐"
  save_scores()
  return
 if i==9 and not finished:
  oiled=false
  reset_pan()
  return
 if finished:
  if i==7 or i==9:
   round_id=(round_id+1)%4
   if round_id==0:
    total=0
    scores.fill(0)
   oiled=false
   reset_pan()
  return
 match i:
  0:
   guide.text=hints[round_id]
   for id in 3:add_food(id)
  1:
   if not used[0]:
    add_food(4)
    add_food(2)
   else:guide.text="파기름은 밥을 넣기 전에 먼저 볶아 주세요."
  2,3,4:
   if used.has(true):
    heat=[1,2,0][i-2]
    guide.text=hints[round_id]
   else:guide.text="재료나 파기름을 먼저 넣어 주세요."
  5:
   if used[0] and used[1] and folded<=0 and air<=0:
    folded=.3
    still*=.3
    even=minf(1,even+.11)
    if egg<2.8:coat=minf(1,coat+.36)
    for g in grains:g[2]=g[2].rotated(Vector3.UP,.42)
    distribute()
  6:flip()
  7:
   heat=0
   if not added:
    guide.text="밥, 달걀, 대파를 모두 넣어 주세요."
    return
   if minf(egg/5,rice/6)<.55:
    guide.text="아직 설익었어요. 익힘을 55% 이상으로 올려 주세요."
    return
   var quality=100-maxf(0,.94-minf(egg/5,rice/6))*62-minf(22,(maxf(0,rice/6-1.55)+maxf(0,egg/5-1.55))*13)-burn*10-maxf(0,dry-1.35)*18
   var score=clampi(roundi(quality-(1-minf(1,even+coat*.25))*19-(0 if even>.45 else 6)+5*maxf(coat,maxf(aroma,crust))),10,100)
   if house_flavour==round_id:score=mini(100,score+4)
   if outcome()!=round_id or score<65:
    guide.text="%s  ·  %d점    주문과 일치하고 65점 이상이면 성공!"%[styles[outcome()],score]
    return
   scores[round_id]=score
   total+=score
   finished=true
   release_pan(Vector2.ZERO,true)
   guide.text=("매콤한 " if used[3] else "")+"주문 성공!   %d점     총점 %d / 400"%[score,total]
   keys[8].text="다음 주문" if round_id<3 else "처음부터"
   keys[9].visible=false
   if round_id==3:victory()
   save_scores()

func _unhandled_input(e):
 if e is InputEventKey and e.pressed and not e.echo:
  var index=[KEY_A,KEY_S,KEY_1,KEY_2,KEY_0,KEY_F,KEY_SPACE,KEY_ENTER,KEY_M,KEY_R].find(e.keycode)
  if index>=0:action(index)
 if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.pressed:grab(e.position)

func _input(e):
 if not dragging and held<0:return
 if e is InputEventMouseMotion:drag_to(e.position)
 if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and not e.pressed:
  release_pan(e.position)
  get_viewport().set_input_as_handled()
 if e is InputEventKey and e.keycode==KEY_ESCAPE:release_pan(Vector2.ZERO,true)

func _notification(what):
 if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
  heat=0
  if sensor_on:action(10)
  if ghost:release_pan(Vector2.ZERO,true)

func _process(dt):
 animate_seasoning(dt)
 seasoning_note.text="선호   "+flavours[round_id]+"    ·   +4점"
 for j in 4:keys[11+j].text=("● " if house_flavour==j else "")+flavours[j]
 time+=dt
 if medal.visible:
  win_time+=dt
  var f=clampf(win_time/.9,0,1)
  medal.position=Vector3(0,1.1+sin(win_time*2.3)*.045,-.4)
  medal.rotation=Vector3(.57,TAU*(1-pow(1-f,3))+sin(win_time*1.4)*.18,0)
  medal.scale=Vector3.ONE*(.24+1.15*(1-pow(1-f,3)))
 cook(minf(dt,.065))
 var d=minf(.032,dt)
 if sensor_on:
  sensing+=dt
  sensor_sample(Input.get_accelerometer(),dt)
  if sensing>2:
   action(10)
   guide.text="센서 신호가 없어요. 손잡이를 터치해 주세요."
 var acc=(pan_goal-pan_offset)*185-pan_speed*20
 pan_speed+=acc*d
 pan_offset+=pan_speed*d
 inertia+=(-acc*.56-pan_offset*14-slide*32-inertia*6)*d
 slide=(slide+inertia*d).limit_length(.54)
 if slide.length_squared()+inertia.length_squared()>.00002 and air<=0:distribute()
 for i in 5:
  badges[i].position=center(i)+Vector2(-62,-84 if i==3 or i==4 else 52)
  badges[i].text=foods[i]+("  완료" if used[i] else "  +")
  badges[i].add_theme_color_override("font_color",JADE if used[i] else GOLD)
 if not finished:
  if round_id==0:chapter_note.text="지은   ·   그릇을 탭하고 약불에서 밀고 당겨요." if not added else "지은   ·   1초 간격으로 뒤집고 익힘 95%에 불을 꺼요."
  if round_id==1:chapter_note.text="도현   ·   파기름 → 약불 → 파 향 65%" if aroma<.65 else "도현   ·   기본 재료를 넣고 약불로 뒤집어요."
  if round_id==2:chapter_note.text="선영   ·   불을 켜기 전에 두 번 비벼요." if coat<.6 else "선영   ·   코팅 성공! 약불로 고르게 익혀요."
  if round_id==3:chapter_note.text="지은   ·   약불에 뒤집으며 익힘 60%까지" if minf(egg/5,rice/6)<.60 else "지은   ·   이제 강불로 바꾸고 뒤집지 않아요." if crust<.65 else "지은   ·   불을 끄고 접시에 담아 주세요!"
 elif round_id<3:chapter_note.text="완성!    다음 손님은 "+guests[round_id+1]+"입니다."
 keys[3].text="● 약불" if heat==1 else "약불"
 keys[4].text="● 강불" if heat==2 else "강불"
 var brown=clampi(int(rice+burn*4),0,16)
 if tint!=brown:
  tint=brown
  groups[0].material_override.albedo_color=Color("fff2d2").lerp(Color("854020"),clampf((brown*.025+burn*.23+crust*.16),0,.95))
 var kick=sin(PI*air/.59)*(.45+launch_power*.67)
 wok.rotation.x=-kick*.21*launch_power+pan_offset.y*.34
 wok.rotation.z=-pan_offset.x*.36
 wok.position=Vector3(pan_offset.x,kick*.23+pan_offset.length()*.36,pan_offset.y)
 camera.size=lerpf(camera.size,7.85 if finished else 8.25-kick*.14,minf(dt*6,1))
 flame.light_energy=heat*(.58+.08*sin(time*20))
 if sizzle:sizzle.volume_db=lerpf(sizzle.volume_db,-80.0 if muted or not heat else -18.0+heat*4, minf(1,dt*10))
 state_text.text=["불 꺼짐","약불","강불"][heat]+"   /   익힘 %d%%"%roundi(100*minf(egg/5,rice/6))
 bar.value=100*minf(egg/5,rice/6)
 var missing=PackedStringArray()
 for i in 3:
  if not used[i]:missing.append(foods[i])
 meter.text="탄 향 주의!" if burn>.5 else "필요한 재료   "+" · ".join(missing) if not added else ("매콤한 " if used[3] else "")+styles[outcome()]
 for i in 4:
  marks[i].text=["섞임","파 향","코팅","누룽지"][i]+"   %3d%%"%roundi([even,aroma,coat,crust][i]*100)
  marks[i].add_theme_color_override("font_color",JADE if i==outcome() else CREAM)

func tests():
 for i in 5:
  grab(center(i))
  drag_to(Vector2(640,355))
  release_pan(Vector2(640,355))
  assert(used[i] and not dishes[i].visible)
 grab(Vector2(630,360))
 drag_to(Vector2(630,275))
 drag_to(Vector2(633,389))
 assert(air>0)
 release_pan(Vector2.ZERO)
 reset_pan()
 grab(center(2))
 release_pan(Vector2(5,5))
 assert(not onion)
 add_food(0)
 sensor_sample(Vector3(0,0,9.8),.02)
 sensor_sample(Vector3(0,4,9.8),.02)
 sensor_sample(Vector3(0,-4,9.8),.02)
 assert(air>0)
 print("PASS motion reversal")
 print("PASS five bowls / drag / cancel / flick")
 for n in 4:
  round_id=n
  oiled=false
  reset_pan()
  if n==1:
   action(1)
   action(2)
   for i in 56:cook(.05)
  action(0)
  action(11+n)
  animate_seasoning(.2)
  assert(house_flavour==n and bottle16.visible and droplets[0].visible)
  animate_seasoning(1.0)
  assert(not bottle16.visible)
  if n==2:
   for f in 3:
    action(5)
    for i in 8:cook(.05)
  action(2)
  for i in (110 if n==3 else 160 if n==1 else 180):
   cook(.05)
   if i%20==19:flip()
  if n==3:
   action(3)
   for i in 44:cook(.05)
  action(7)
  print("ORDER ",n," ",outcome()," ",guide.text)
  if not finished:
   get_tree().quit(1)
   return
 assert(score_sheet.visible and medal.visible and total==record)
 action(7)
 assert(total==0 and round_id==0 and record>=260 and not medal.visible)
 print("PASS four seasonings, orders, trophy and replay")
 get_tree().quit()

func mouse_event(point:Vector2,kind:int):
 var event
 if kind<2:
  event=InputEventMouseButton.new()
  event.button_index=MOUSE_BUTTON_LEFT
  event.pressed=kind==1
 else:
  event=InputEventMouseMotion.new()
  event.button_mask=MOUSE_BUTTON_MASK_LEFT
 event.position=point
 get_viewport().push_input(event,true)

func ui_test():
 await get_tree().process_frame
 await get_tree().process_frame
 for id in [4,2,0,1,3]:
  mouse_event(center(id),1)
  mouse_event(Vector2(620,340),2)
  mouse_event(Vector2(620,340),0)
  if not used[id]:
   print("FAIL bowl ",id)
   get_tree().quit(2)
   return
  await get_tree().process_frame
 mouse_event(Vector2(385,722),1)
 mouse_event(Vector2(385,722),0)
 if heat!=1:
  print("FAIL heat")
  get_tree().quit(3)
  return
 var h=camera.unproject_position(wok.to_global(Vector3(2.84,1.18,2.13)))
 mouse_event(h,1)
 mouse_event(h+Vector2(-62,-95),2)
 await get_tree().process_frame
 mouse_event(h+Vector2(-23,14),2)
 mouse_event(h,0)
 if air<=0 or dragging:
  print("FAIL handle")
  get_tree().quit(4)
  return
 print("PASS UI bowls, heat, handle and release")
 get_tree().quit()
