"""Blender 4.5 background generator. Coordinates are metres, nose +Y, up Z.
Run from game/ with blender -b -t 3 -P fleet.py -- public
The original hatch/van filenames are the save-compatible traffic slots.
"""
import bpy as b, bmesh, os, sys, math
from mathutils import Vector, Matrix
from math import cos, sin, pi
OUT = sys.argv[sys.argv.index('--')+1]
os.makedirs(OUT, exist_ok=True)
ink, tyre, chrome, white, glass = '121a29','202334','adbfc8','f3f6f7','1a4058'
red, ice, yellow, blue = 'fc273e','ecfaff','ffa130','187dd5'

def rgb(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1.,)

def material(name):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    v=m.node_tree.nodes.new('ShaderNodeVertexColor')
    v.layer_name='Color'
    m.node_tree.links.new(v.outputs['Color'],p.inputs['Base Color'])
    return m

def begin():
    global verts,faces,colors,indices
    verts,faces,colors,indices=[],[],[],[]

def add(mesh,color,offset=(0,0,0),rotation=0):
    mesh.normal_update()
    mesh.verts.index_update()
    n=len(verts)
    M=Matrix.Rotation(rotation,3,'X')
    verts.extend(tuple(M@v.co+Vector(offset)) for v in mesh.verts)
    colors.extend([rgb(color)]*len(mesh.verts))
    for f in mesh.faces:
        faces.append(tuple(n+v.index for v in f.verts))
        indices.append(int(color==glass))
    mesh.free()

def box(x,y,z,w,d,h,color,r=.018,rx=0):
    m=bmesh.new()
    bmesh.ops.create_cube(m,size=1,matrix=Matrix.Diagonal((w,d,h,1)))
    if r:
        bmesh.ops.bevel(m,geom=list(m.edges),offset=min(r,min(w,d,h)*.47),segments=4 if r>.08 else 2,affect='EDGES')
    add(m,color,(x,y,z),rx)

def loft(rows,color,bevel):
    m=bmesh.new()
    rings=[]
    # Round each break in the roof/hood profile with tangent sections.
    smooth=[rows[0]]
    for i in range(1,len(rows)-1):
        prev,center,nxt=rows[i-1:i+2]
        radius=min(.36,(center[0]-prev[0])*.39,(nxt[0]-center[0])*.39)
        left=radius/(center[0]-prev[0])
        right=radius/(nxt[0]-center[0])
        for j in range(5):
            u=j/4
            smooth.append(tuple(b+left*(a-b)*(1-u)**2+right*(c-b)*u*u
                                for a,b,c in zip(prev,center,nxt)))
    smooth.append(rows[-1])
    for y,w,lo,hi in smooth:
        profile=[]
        a=min(.195,(hi-lo)*.4)
        for sx,sz,base in [(1,-1,-pi/2),(1,1,0),(-1,1,pi/2),(-1,-1,pi)]:
            for j in range(5):
                angle=base+j*pi/8
                xx=sx*(w-a)+a*cos(angle)
                zz=(lo+a if sz<0 else hi-a)+a*sin(angle)
                if color==glass:
                    xx*=1-.095*max(0,zz-lo-.05)
                profile.append(m.verts.new((xx,y,zz)))
        rings.append(profile)
    for a,c in zip(rings,rings[1:]):
        for j in range(len(a)):m.faces.new((a[j-1],c[j-1],c[j],a[j]))
    m.faces.new(rings[0]);m.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(m,faces=list(m.faces))
    rims=[e for e in m.edges if all(v in rings[0] for v in e.verts) or all(v in rings[-1] for v in e.verts)]
    bmesh.ops.bevel(m,geom=rims,offset=bevel,segments=4,clamp_overlap=True,affect='EDGES')
    add(m,color)

def disk(x,r,width,color):
    m=bmesh.new()
    bmesh.ops.create_cone(m,cap_ends=True,segments=28,radius1=r,radius2=r,depth=width,matrix=Matrix.Rotation(pi/2,4,'Y'))
    bmesh.ops.bevel(m,geom=list(m.edges),offset=min(width*.36,.039),segments=2,affect='EDGES')
    add(m,color,(x,0,0))

def finish(name,pos=(0,0,0)):
    g=b.data.meshes.new(name)
    g.from_pydata(verts,[],faces)
    for mat in mats:g.materials.append(mat)
    for f,i in zip(g.polygons,indices):f.material_index=i
    attr=g.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',[c for v in colors for c in v])
    g.update()
    obj=b.data.objects.new(name,g)
    b.context.collection.objects.link(obj)
    obj.location=pos
    b.context.view_layer.objects.active=obj
    b.ops.object.shade_smooth_by_angle(angle=math.radians(52))
    mod=obj.modifiers.new('Broad reflections','WEIGHTED_NORMAL')
    mod.keep_sharp=True
    b.ops.object.modifier_apply(modifier=mod.name)

def build(name,suv,police,cold):
    global mats
    b.ops.wm.read_factory_settings(use_empty=True)
    mats=[material('Enamel'),material('Fleet_Glass')]
    paint='1a3051' if police else '288dab' if suv else 'ca4026'
    L=(2.54 if suv else 2.52) if police else (2.42 if suv else 2.39)
    W=.998 if suv else .96
    H=1.786 if suv else 1.445
    belt=1.105 if suv else .915
    R=.382 if suv else .342
    axle=1.495 if police else 1.417
    begin()
    box(0,0,.305,W*1.94,2*L,.25,ink,.112)
    loft([(-L,.78*W,.34,belt-.112),(-L+.105,.94*W,.31,belt-.045),(-L+.37,W,.275,belt),(-axle,W,.26,belt+.025),
          (axle,W,.26,belt),(L-.56,.985*W,.27,belt-.031),(L-.23,.954*W,.28,belt-.061),
          (L-.085,.894*W,.312,belt-.098),(L,.767*W,.35,belt-.164)],paint,.085)
    rear=-L+.13 if suv else -1.88
    back=rear+(.27 if suv else .92)
    tip=.17 if suv else .04
    front=1.16 if suv else 1.1
    loft([(rear,W*.882,belt-.08,belt+.04),(back,W*.902,belt-.065,H-.045),
          (tip,W*.891,belt-.065,H-.054),(front,W*.874,belt-.08,belt+.025)],glass,.053)
    box(0,(tip+back)/2,H-.083,1.566,tip-back+.04,.193,paint,.094)
    box(0,L-.66,belt-.084,1.53,1.08,.153,paint,.075,-.043)
    if cold:
        box(0,(tip+back)/2,H+.026,1.52,tip-back+.13,.061,ice,.03)
        box(0,L-.68,belt+.013,1.51,.63,.046,ice,.02,-.05)
    if not suv:box(0,-L+.14,belt-.016,1.76,.26,.085,ink if police else paint,.041)
    for s in [-1,1]:
        # Side pillars, beltline, shoulder crease, mirror and rocker.
        for y in ([-.42,-1.44,back] if suv else [-.46,back]):
            box(s*W*.893,y,(H+belt)/2-.02,.077,.109,H-belt-.055,ink,.023)
        for y,y2 in [(front,tip),(rear,back)]:
            box(s*W*.873,(y+y2)/2,(H+belt)/2-.033,.083,math.hypot(y2-y,H-belt),.086,paint,.04,math.atan2(H-belt,y2-y))
        box(s*W*.968,-.13,belt-.058,.035,L*1.76,.038,chrome,.012)
        box(s*W,.64,belt+.071,.258,.166,.119,paint,.055)
        box(s*W,0,.32,.065,2.03,.106,ink,.03)
        if police:
            box(s*W,0,(belt+.32)/2,.032,2.03,belt-.37,white,.012)
            box(s*(W+.02),0,.435,.015,2.02,.086,blue,0)
            # Raised POLICE lettering on the white door panels.
            font=b.data.curves.new('Door','FONT')
            font.body='POLICE';font.align_x='CENTER';font.align_y='CENTER'
            font.size=.34;font.shear=.15;font.space_character=1.12
            ob=b.data.objects.new('Type',font);b.context.collection.objects.link(ob)
            ob.location=(s*(W+.026),0,.63 if not suv else .71)
            ob.rotation_euler=(pi/2,0,s*pi/2)
            b.context.view_layer.update()
            m=bmesh.new();m.from_mesh(ob.to_mesh());m.transform(ob.matrix_world);add(m,paint)
            ob.to_mesh_clear();b.data.objects.remove(ob,do_unlink=True)
        for y in [-.77,.03]:
            box(s*(W+.022),y,belt-.145,.046,.207,.037,chrome,.013)
        if suv:box(s*.687,-.93,H+.046,.074,2.09,.084,ink,.034)
        for y in [-axle,axle]:
            for j in range(12):
                ang=(j+.5)*pi/12
                box(s*(W+.01),y+(R+.03)*cos(ang),R+(R+.03)*sin(ang),
                    .055,.077,.118,ink,.008,ang)
        box(s*.683,L-.07,belt-.246,.464,.226,.19,ink,.084)
        box(s*.694,L+.039,belt-.211,.361,.026,.057,ice,.012)
        box(s*.694,L+.039,belt-.293,.285,.027,.039,chrome,.013)
        if suv:box(s*.56,L+.051,belt-.294,.055,.045,.202,ice,.019)
        box(s*.866,L+.04,belt-.278,.053,.023,.097,yellow,.01)
        box(s*.668,-L+.02,belt-.218,.455,.125,.162,red,.039)
        box(s*.656,-L-.046,belt-.224,.303,.014,.038,ice,0)
        if suv:box(s*.856,-L+.09,belt+.014,.107,.14,.536,red,.05)
        if police:
            box(s*.34,0,H+.103,.641,.27,.126,red if s==1 else blue,.036)
            box(s*.391,L+.115,.585,.075,.128,.657,ink,.037)
    box(0,L+.009,belt-.292,1.127,.121,.341 if suv else .271,ink,.058)
    for i in [-1,0,1]:box(0,L+.074,belt-.29+.072*i,1.022,.016,.02,chrome,0)
    box(0,L+.082,belt-.287,.167,.039,.088,blue,.02)
    box(0,L,.356,1.835,.174,.122,chrome if suv else ink,.047)
    box(0,-L,.326,1.816,.136,.103,ink,.047)
    box(0,-L-.011,.575,.396,.032,.154,white,.013)
    if police:
        box(0,L+.134,.439,1.064,.083,.08,ink,.032)
        box(0,0,H+.045,1.425,.315,.056,ink,.025)
    finish('Body')
    for s,k in [(-1,'L'),(1,'R')]:
        for f,a in [(1,'F'),(-1,'R')]:
            begin()
            disk(0,R,.262,tyre)
            disk(.126*s,R*.697,.058,chrome)
            disk(.156*s,R*.584,.017,ink)
            for i in range(6):
                ang=i*pi/3
                box(s*.169,.093*cos(ang),.093*sin(ang),.018,.183,.042,chrome,0,ang)
            disk(.173*s,.069,.039,chrome)
            finish('Wheel_'+a+k,(s*(W-.088),f*axle,R))
    b.ops.export_scene.gltf(filepath=os.path.join(OUT,name+('-winter' if cold else '')+'.glb'),
        export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_animations=False)

for i,model in enumerate(['hatch','van','police-sedan','police-suv']):
    for snow in (False,True):build(model,i%2,i>=2,snow)
