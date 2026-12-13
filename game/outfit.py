"""Blender 4.5. Run blender -b -P outfit.py -- public/dually-sport.glb.
Coordinates match the original pickup GLB in metres, with its nose at +Z.
"""
import bpy as b, bmesh, math, sys
from mathutils import Matrix, Vector
b.ops.wm.read_factory_settings(use_empty=True)
mesh=bmesh.new()
palette=[]
def mat(name,hex,metal=.28,rough=.35,glow=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    col=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    p.inputs['Base Color'].default_value=col
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if glow:
        p.inputs['Emission Color'].default_value=col
        p.inputs['Emission Strength'].default_value=glow
    palette.append(m)
    return len(palette)-1
black=mat('Carbon','111522')
steel=mat('Titanium','495568',.69)
alloy=mat('Alloy','cad2d5',.62)
amber=mat('Amber','ff8615',.12,.22,1.6)
led=mat('LED','ddf7ff',.08,.18,1.8)
red=mat('Tow','ff440e')
def point(x,y,z):return Vector((x,-z,y))
def add(m,c):
    vs={v:mesh.verts.new(v.co) for v in m.verts}
    for f in m.faces:
        face=mesh.faces.new([vs[v] for v in f.verts])
        face.material_index=c
        face.smooth=True
    m.free()
def box(x,y,z,w,h,d,c,r=.015):
    m=bmesh.new()
    bmesh.ops.create_cube(m,size=1,matrix=Matrix.Diagonal((w,d,h,1)))
    bmesh.ops.bevel(m,geom=list(m.edges),offset=min(min(w,d,h)*.47,r),segments=4,affect='EDGES')
    m.transform(Matrix.Translation(point(x,y,z)))
    add(m,c)
def tube(a,b,r,c):
    start,end=point(*a),point(*b)
    v=end-start
    m=bmesh.new()
    bmesh.ops.create_cone(m,cap_ends=True,segments=16,radius1=r,radius2=r,depth=v.length)
    m.transform(Matrix.Translation((start+end)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4())
    add(m,c)
# Deep black grille, upper marker lights, twin recovery eyes, metal skid.
box(0,.991,3.208,1.42,.644,.115,black,.05)
for j in range(7):box(0,.755+j*.075,3.273,1.324,.021,.032,steel,.008)
for x in [-.27,0,.27]:box(x,1.269,3.286,.138,.038,.032,amber)
box(0,.57,3.165,2.15,.262,.23,black,.11)
box(0,.455,3.258,1.11,.157,.098,steel,.045)
for x in range(-3,4):box(x*.129,.473,3.312,.056,.086,.02,black)
# Raised grille lettering, facing +Z
font=b.data.curves.new('MTL','FONT')
font.body='M T L';font.align_x='CENTER';font.align_y='CENTER';font.size=.382
font.extrude=.012;font.bevel_depth=.005;font.bevel_resolution=2
obj=b.data.objects.new('Lettering',font);b.context.collection.objects.link(obj)
obj.location=point(0,1.005,3.295);obj.rotation_euler=(math.pi/2,0,0)
b.context.view_layer.update()
m=bmesh.new();m.from_mesh(obj.to_mesh());m.transform(obj.matrix_world);add(m,alloy)
obj.to_mesh_clear();b.data.objects.remove(obj,do_unlink=True)
box(0,1.435,2.362,1.07,.203,1.01,black,.089)
box(0,1.526,2.35,.794,.059,.748,steel,.028)
for j in range(4):box(0,1.56,2.1+.15*j,.64,.03,.076,black)
for s in [-1,1]:
    box(.89*s,1.011,3.17,.428,.398,.15,black,.066)
    for h in [.896,1.138]:box(.884*s,h,3.253,.367,.049,.039,led)
    box(1.051*s,1.017,3.25,.046,.265,.039,amber)
    box(.789*s,.572,3.28,.204,.133,.085,red,.039)
    box(.789*s,.574,3.326,.104,.048,.011,black)
    box(.607*s,1.428,2.4,.084,.035,.903,red)
    # Recessed wheel tubs hide the opposite rock rail through the arches.
    for axle in (2.075,-2.075):
        box(.557*s,.837,axle,.119,.847,1.47,black,.055)
        tube((.71*s,.51,axle),(.71*s,1.161,axle),.059,steel)
    # Visible coilover on the lifted front axle.
    for j in range(6):
        tube((.725*s,.832+j*.052,2.075),(.725*s,.863+j*.052,2.075),.096,red)
    for x in [.814,.966]:
        tube((x*s,1.017,3.24),(x*s,1.017,3.264),.061,steel)
        tube((x*s,1.017,3.264),(x*s,1.017,3.271),.043,led)
    # Rock rails and a swept bed rack. Leave the bed lid and dual wheels clear.
    tube((s*1.16,.426,-1.27),(s*1.16,.426,1.44),.076,steel)
    for z in [-1.21,1.39]:tube((s*1.16,.426,z),(s*.87,.532,z),.057,black)
    tube((s*.955,1.36,-.94),(s*.89,2.21,-.977),.071,black)
    tube((s*.955,1.38,-1.995),(s*.89,2.21,-.977),.074,steel)
    tube((s*.955,1.55,-1.918),(s*.89,2.23,-1.065),.025,red)
    tube((s*.85,.535,-3.14),(s*.85,.535,-3.467),.112,steel)
    tube((s*.85,.535,-3.471),(s*.85,.535,-3.49),.086,black)
    box(s*.77,1.413,-2.19,.127,.128,1.97,black,.047)
    box(s*.77,1.485,-2.48,.072,.02,1.35,red,.008)
tube((-.905,2.21,-.977),(.905,2.21,-.977),.079,black)
box(0,2.314,-.97,1.72,.157,.203,black,.06)
for j in range(-5,6):
    box(.145*j,2.323,-.859,.113,.087,.03,amber if abs(j)>=4 else led)
    if j%2==0:box(.145*j,2.317,-1.077,.109,.066,.024,amber)
g=b.data.meshes.new('Dually sport')
for m in palette:g.materials.append(m)
mesh.to_mesh(g);mesh.free();g.update()
obj=b.data.objects.new('MTL Sport',g)
b.context.collection.objects.link(obj);b.context.view_layer.objects.active=obj
obj.select_set(True)
b.ops.object.shade_smooth_by_angle(angle=math.radians(49))
mod=obj.modifiers.new('Finish','WEIGHTED_NORMAL');mod.keep_sharp=True
b.ops.object.modifier_apply(modifier=mod.name)
b.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',export_yup=True,export_animations=False)
