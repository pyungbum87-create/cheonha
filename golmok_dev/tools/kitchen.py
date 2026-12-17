import bpy as b, math,random
from math import sin,cos,pi
from pathlib import Path
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(42)
with b.data.libraries.load(str(root/'Morsels.blend')) as (src,dst):
 dst.objects=[n for n in src.objects if n in ['Rice0','Egg0','Scallion0']]
for ob in dst.objects:
 b.context.collection.objects.link(ob);ob.location=(0,0,0)
def mat(n,c,metal=0,rough=.34):
 m=b.data.materials.new(n);m.use_nodes=True
 p=next(p for p in m.node_tree.nodes if p.type=='BSDF_PRINCIPLED')
 p.inputs['Base Color'].default_value=(*[(int(c[i:i+2],16)/255)**1.65 for i in (0,2,4)],1)
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
iron=mat('Forged','111621',.6,.38);steel=mat('Steel','89929a',.8);gold=mat('Brass','dd7624',.65);jade=mat('Jade','0b4545',.2);cream=mat('Porcelain','eddbb8');coal=mat('Slate','08090c');wood=mat('Handle','602107');red=mat('Spice','bc1706');olive=mat('Chives','45990d');yolk=mat('Egg yolk','ff7806');ink=mat('Ink','061e2b')
def finish(m,bevel=0):
 o=b.context.object;o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=3
 return o
def box(p,size,m,r=.04,angle=0):
 b.ops.mesh.primitive_cube_add(size=1,location=p);o=b.context.object;o.dimensions=size;b.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.z=angle;return finish(m,r)
def cyl(p,r,d,m,rot=(0,0,0)):
 b.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=d,location=p,rotation=rot);return finish(m,min(.03,d*.16))
def ring(p,r,t,m):
 b.ops.mesh.primitive_torus_add(location=p,major_radius=r,minor_radius=t,major_segments=80,minor_segments=10);return finish(m)
def lathe(x,y,z,path,m):
 v=[];f=[];n=len(path)
 for i in range(96):
  a=i*pi/48
  for j,(r,h) in enumerate(path):
   v.append((x+cos(a)*r,y+sin(a)*r,z+h))
   k=i*n+j;l=((i+1)%96)*n+j
   if j:f.append((k-1,l-1,l,k))
 mesh=b.data.meshes.new('Turned');mesh.from_pydata(v,[],f);o=b.data.objects.new('Vessel',mesh);b.context.collection.objects.link(o);mesh.materials.append(m)
 for q in mesh.polygons:q.use_smooth=True
def pack(name):
 b.ops.object.select_all(action='DESELECT')
 for obj in b.context.scene.objects:
  if obj.type=='MESH' and not obj.name.startswith('Portion') and obj.name not in ['Rice0','Scallion0','Egg0','Counter','Wok']:
   obj.select_set(True);b.context.view_layer.objects.active=obj
 b.ops.object.convert(target='MESH');b.ops.object.join();b.context.object.name=name;b.ops.object.origin_set(type='ORIGIN_CURSOR')
# A stamped stove, with fluted burner cap and concentric enamel trim.
bronze=mat('Trivet brass','bb7430',.83,.26)
green=mat('Deep enamel','104946',.48,.27)
ivory=mat('Pale enamel','e9bf7f',.35,.4)
baked=mat('Grate','222123',.45,.46)
for i in range(-8,9):
 box((0,i*1.08,-.87),(24,1.074,.2),mat('Walnut'+str(i),random.choice(['783e24','68351c','622e19','75381d'])),.02)
 for q in range(16):box((random.uniform(-7,7),i*1.08+random.uniform(-.48,.48),-.768),(random.uniform(.4,3.8),.009,.004),wood,0)
box((0,0,-.55),(5.94,5.76,.42),green,.18);box((0,0,-.32),(5.74,5.58,.12),jade,.06)
cyl((0,0,-.21),2.48,.16,coal);ring((0,0,-.11),2.32,.075,steel);ring((0,0,-.07),2.16,.046,gold)
for r,tube,z,m in [(2.625,.024,-.25,bronze),(2.51,.014,-.235,steel),(1.91,.095,-.135,baked),(1.48,.055,-.12,bronze),(1.38,.025,-.105,steel)]:
 ring((0,0,z),r,tube,m)
for i in range(44):
 a=2*pi*i/44
 box((1.69*cos(a),1.69*sin(a),-.087),(.25,.059,.06),steel,.012,a)
for i in range(8):
 a=i*pi/4;box((2.22*cos(a),2.22*sin(a),.01),(.8,.16,.24),iron,.045,a)
for x in [-2.52,2.52]:
 for y in [-2.4,2.4]:
  cyl((x,y,-.23),.105,.07,gold)
  box((x,y,-.187),(.124,.023,.018),baked,.005,.74)
bowls=[(-5.55,.08,cream),(4.38,1.61,yolk),(-3.94,1.61,olive),(-4,-1.34,red),(4.72,-1.3,wood)]
for x,y,m in bowls:
 lathe(x,y,-.75,[(.01,.02),(.52,.02),(.8,.58),(.76,.62),(.69,.55),(.42,.1),(.01,.1)],cream)
 ring((x,y,-.15),.76,.025,ink)
for i in range(2):box((-4.15+i*.23,-2.7,-.67),(.1,2.6,.1),ink,.035,.37)
pack('Counter')
lathe(0,0,0,[(.01,-.08),(.9,.02),(1.55,.27),(2,.66),(2.24,1.02),(2.19,1.04)]+[(r, .216*r*r) for r in [2.15-i*.05 for i in range(44)]],iron)
ring((0,0,1.03),2.21,.045,steel)
# Swept oval handle, with an inset and brass caps.
walnut=mat("Oiled ash","653214",.06,.48)
grain=mat("Burl","3b180c",.07,.58)
def grip(name,profile,finish_mat):
 vertices=[];faces=[]
 for row,(length,width) in enumerate(profile):
  for j in range(32):
   a=j*pi/16; u=cos(a)*width
   vertices.append((.8*length+.6*u,-.6*length+.8*u,1.03+.095*(length-2.15)+sin(a)*width*.72))
   if row:
    k=row*32+j;l=row*32+(j+1)%32
    faces.append((k-32,l-32,l,k))
 faces.extend([tuple(reversed(range(32))),tuple(range(len(vertices)-32,len(vertices)))])
 mesh=b.data.meshes.new(name);mesh.from_pydata(vertices,[],faces)
 o=b.data.objects.new(name,mesh);b.context.collection.objects.link(o);mesh.materials.append(finish_mat)
 for f in mesh.polygons:f.use_smooth=True
grip("Shoulder",[(2.05,.30),(2.3,.25),(2.54,.165),(2.77,.18)],steel)
grip("Ash grip",[(2.61,.18),(2.82,.244),(3.1,.235),(3.65,.28),(4.04,.314),(4.22,.296),(4.32,.175),(4.36,.025)],walnut)
for at,width in [(2.67,.23),(2.77,.25),(4.15,.31)]:grip("Band",[(at-.035,width-.015),(at-.025,width),(at+.025,width),(at+.035,width-.015)],bronze)
for j in range(5):
 a=3.10+.075*j;w=.239+.006*j
 grip("Grip grooves",[(a-.012,w),(a+.012,w)],grain)
for a in [2.93,3.84]:
 cyl((a*.8,-a*.6,1.03+.095*(a-2.15)+(.17 if a<3 else .215)),.059,.027,gold)
ring((3.55,-2.67,1.26),.152,.037,bronze)
for y in (-.32,.32):box((-2.36,y,1.01),(.54,.13,.14),steel)
box((-2.62,0,1.01),(.17,.82,.19),wood)
pack('Wok')
for k,(x,y,m) in enumerate(bowls):
 cyl((x,y,-.31),.65,.05,m)
 if m==yolk:
  for a in [0,2,4]:
   b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,location=(x+.33*cos(a),y+.33*sin(a),-.26));o=finish(yolk);o.scale=(.262,.262,.17)
 elif m==cream:
  for _ in range(150):
   a=random.random()*6.28;r=random.random()**.5*.61
   b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(x+r*cos(a),y+r*sin(a),-.26+.24*(1-r*r*2.3)+random.random()*.04));o=finish(cream);o.scale=(.086,.042,.037);o.rotation_euler.z=a*3
 elif m!=wood:
  for _ in range(44):
   a=random.random()*6.28;r=random.uniform(0,.56);box((x+r*cos(a),y+r*sin(a),random.uniform(-.27,-.12)),(.17,.1,.09),m,.02,a)
 else:ring((x,y,-.277),.57,.012,gold)
 pack('Portion'+str(k))
# A keepsake for the closing sequence. The face points towards +Z.
medal=mat('Champagne','f6b64c',.76,.24)
cyl((0,0,0),.95,.18,bronze)
cyl((0,0,.08),.89,.08,green)
ring((0,0,.14),.88,.035,medal)
ring((0,0,.14),.735,.012,gold)
for i in range(32):
 a=i*2*pi/32
 cyl((.811*cos(a),.811*sin(a),.14),.018,.04,medal)
# Raised five-pointed star over a bowl and chopsticks.
pts=[(cos(pi/2+i*pi/5)*(.38 if i%2==0 else .17),.20+sin(pi/2+i*pi/5)*(.38 if i%2==0 else .17),.18) for i in range(10)]
pts.append((0,.20,.33))
mesh=b.data.meshes.new('Star');mesh.from_pydata(pts,[],[(i,(i+1)%10,10) for i in range(10)])
ob=b.data.objects.new('Star',mesh);b.context.collection.objects.link(ob);mesh.materials.append(medal)
box((0,-.17,.18),(1.02,.061,.072),medal,.025)
for i in range(10):box((0,-.21-i*.026,.18),(.86*(1-(i/11)**2)**.65,.034,.065),medal,.012)
box((0,-.5,.18),(.4,.062,.075),medal,.025)
pack('Medal')
for n in ['Rice0','Egg0','Scallion0']:
 ob=b.data.objects[n];mod=ob.modifiers.new('Mobile LOD','DECIMATE');mod.ratio=.24 if n=='Rice0' else .54

b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(root/'Kitchen.blend'))
b.ops.export_scene.gltf(filepath=str(root.parent/'godot/art/kitchen.glb'),export_format='GLB',export_apply=True)

# Render the static counter for the portable game. No web GPU required.
scene=b.context.scene
for ob in scene.objects:ob.hide_render=ob.name!='Counter'
scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
scene.render.resolution_x=1200;scene.render.resolution_y=588
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=91
b.ops.object.camera_add(location=(.35,-13,9))
cam=b.context.object
from mathutils import Vector
cam.rotation_euler=(Vector((.35,0,-.10))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=7.9;cam.data.shift_y=.033
scene.camera=cam
scene.world=b.data.worlds.new('Evening')
scene.world.color=(.36,.28,.22)
for pos,col,size,energy in [((-4,1,5),(1,.72,.46),4,610),((4,3,4),(.52,.8,1),3,385),((0,-4,6),(1,.87,.62),5,195)]:
 b.ops.object.light_add(type='AREA',location=pos)
 a=b.context.object
 a.rotation_euler=(-a.location).to_track_quat('-Z','Y').to_euler()
 a.data.energy=energy;a.data.color=col;a.data.size=size
scene.render.filepath=str(root.parent/'source/assets/fireplace.webp')
b.ops.render.render(write_still=True)
for ob in scene.objects:
 if ob.type=='MESH':ob.hide_render=ob.name!='Medal'
cam.location=(0,-2,10);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=2.05;cam.data.shift_y=0
scene.render.resolution_x=420;scene.render.resolution_y=420
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(root.parent/'source/assets/medal.webp')
b.ops.render.render(write_still=True)
