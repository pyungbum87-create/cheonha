"""Render the labelled-by-slot condiments, six columns. Blender 5.3, background."""
import bpy as b, math
from pathlib import Path
from math import sin,cos,tau
from mathutils import Vector
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine="CYCLES"
s.cycles.samples=5
s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=1152
s.render.resolution_percentage=100
s.render.film_transparent=True
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Window')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.74,.81,1,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.52
def obj(name,data,pos):
 a=b.data.objects.new(name,data);s.collection.objects.link(a);a.location=pos;return a
camera=b.data.cameras.new('Shelf')
camera.type='ORTHO';camera.ortho_scale=12
s.camera=obj('Products',camera,(0,0,30))
for pos,energy,size in [((-5,6,11),1840,6),((7,-1,9),900,4),((-8,2,2),480,4)]:
 l=b.data.lights.new('Window','AREA');l.energy=energy;l.shape='RECTANGLE';l.size=size;l.size_y=10
 obj('Window',l,pos).rotation_euler=(Vector((0,0,0))-Vector(pos)).to_track_quat('-Z','Y').to_euler()
colors='f2f8ff eedcb8 4a1e11 3f302b 46211a f49d19 f5ce67 c32c0b ecc73e 9f4b09 4e2516 de9c82 af731d 97421d d91b0a ffe3a0 f5f6f3 824221 f6b512 fff1d8 502214 b70930 e2bf86 fef1cf 71351c d9a33b e5c271 d2a746 f8df89 b32d0a a4a620 bd8948 b49972'.split()
caps='277c99 c05633 b53e22 1d3331 c83b23 c78125 648240 ab3325 6fae3f 363e2b b4a26e bb422a 386837 783719 c1170f d63a18 c02920 226480 ffab16 4788b3 38170a ab2531 bb7125 68984a 5b3821 d97425 378959 357c3f a9662e 731906 2d5429 59332a 3d6e52'.split()
cache={}
def mat(col,metal=False):
 if (col,metal) in cache:return cache[col,metal]
 m=b.data.materials.new(col);m.use_nodes=True;p=m.node_tree.nodes.get("Principled BSDF")
 p.inputs['Base Color'].default_value=tuple((int(col[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 p.inputs['Roughness'].default_value=.24 if not metal else .31
 p.inputs['Metallic'].default_value=.48 if metal else .03
 cache[col,metal]=m;return m
def turn(prof,col,name="Vessel",metal=False,N=40):
 verts=[(r*sin(tau*j/N),y,r*cos(tau*j/N)) for (y,r) in prof for j in range(N)]
 faces=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(len(prof)-1) for j in range(N)]
 me=b.data.meshes.new(name);me.from_pydata(verts,[],faces);me.materials.append(mat(col,metal));a=obj(str(k)+' '+name,me,(x,y,0))
 for p in me.polygons:p.use_smooth=True
 return a
def ring(h,r,w,col,metal=False):turn([(h-w,0),(h-w,r-.02),(h-w+.015,r),(h+w-.015,r),(h+w,r-.02),(h+w,0)],col,"Band",metal)
def badge(rad,dy,col,sz,z=0):
 b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=10,location=(x,y+dy,rad+z))
 a=b.context.object;a.scale=(sz,sz,.037);a.data.materials.append(mat(col))
for k,c in enumerate(colors):
 x=(k%6)*2-5;y=5-k//6*2;cap=caps[k]
 if k in (5,14,15,18,19,20,21):
  r=.344
  turn([(-.85,0),(-.85,.28),(-.83,r),(-.77,.36),(-.48,.38),(-.28,r),(.12,r),(.39,.304),(.5,.20),(.56,.19),(.56,0)],c)
  ring(.56,.216,.075,cap);turn([(.62,.125),(.67,.102),(.86,.056),(.89,.052),(.89,0)],cap,'Tip')
 elif k in (0,1,3,6,7,11,13,16,22,25,27,28,32):
  r=.365 if k%3==0 else .39
  turn([(-.79,0),(-.79,r-.065),(-.765,r),(-.7,r),(.37,r),(.48,r-.04),(.52,r-.06),(.58,0)],c)
  ring(-.742,r+.005,.032,'e5dcc4',True);ring(.57,r+.018,.11,cap);ring(.71,r-.013,.037,'d7c691',True)
  for j in range(7):
   b.ops.mesh.primitive_cube_add(size=1,location=(x+(j-3)*.085,y+.57,((r+.017)**2-((j-3)*.085)**2)**.5))
   a=b.context.object;a.scale=(.023,.146,.028);a.data.materials.append(mat(cap))
 else:
  r=.31
  turn([(-.88,0),(-.88,.23),(-.87,r),(-.82,r),(.19,r),(.29,.29),(.42,.151),(.47,.129),(.80,.129),(.82,0)],c)
  ring(.565,.136,.044,'e1b85d',True);ring(.755,.169,.117,cap);ring(-.78,r+.003,.038,c)
 ring(-.17,r+.008,.285,'fff2c8' if k%3!=1 else 'ffe4a7')
 for dy in (-.435,.098):ring(dy,r+.012,.018,cap)
 badge(r,-.16,cap,.187)
 badge(r,-.16,'fff2cb',.085,.03)
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.filepath=str(root.parent/'source'/'assets'/'pantry.png')
b.ops.wm.save_as_mainfile(filepath=str(root/'Pantry.blend'),compress=True)
b.ops.render.render(write_still=True)
