"""Author the telescope character from the approved turnaround in Blender.

Run: blender -b --python scripts/character/author-prince.py -- OUTPUT_DIRECTORY
"""
import math
import random
import runpy
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree

DEST = Path(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else Path.cwd()
DEST.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
SCENE = bpy.context.scene
rig_parts = []


def linear(value):
    return value / 12.92 if value < .04045 else ((value + .055) / 1.055) ** 2.4


def srgb(value):
    return value * 12.92 if value <= .0031308 else 1.055 * value**(1/2.4) - .055


def rgba(code):
    return tuple(linear(int(code[i:i+2], 16)/255) for i in (0, 2, 4)) + (1.0,)


def material(name, code, roughness=.72, subsurface=0, metal=0, painted=False):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba(code)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba(code)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Subsurface Weight'].default_value = subsurface
    if painted:
        tint = nodes.new('ShaderNodeVertexColor')
        tint.layer_name = 'Pigment'
        mat.node_tree.links.new(tint.outputs['Color'], shader.inputs['Base Color'])
    return mat


SKIN = material('Skin · warm ceramic with hand-painted cheeks', 'eac09a', .62, .086, painted=True)
FACE = material('Face · warm clay and painted freckles', 'eac09a', .63, .086)
LASH = material('Fine warm upper lash', '74472e', .78)
HAIR = material('Golden hair · sculpted locks', 'c99a50', .59, painted=True)
BROW = material('Eyebrows', '9c6a3e', .78)
EYE = material('Eyes · inset iris and sclera', '77563c', .48, painted=True)
EYE.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.18
CLOTH = material('Sage · woven cloth', '81916a', .86, painted=True)
SEAM = material('Sage · dyed thread', '687957', .88)
SCARF = material('Scarf · gold washed linen', 'd4a352', .85, painted=True)
SASH = material('Sash · burgundy textile', '854238', .86, painted=True)
LEATHER = material('Boots · worn umber leather', '5c483c', .73, painted=True)
SOLE = material('Boots · dark stitched sole', '44352e', .82)


def tint_mesh(obj, color):
    attribute = obj.data.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
    for i, vertex in enumerate(obj.data.vertices):
        attribute.data[i].color = color(vertex.co, i)
    obj.data.color_attributes.active_color = attribute


def mix(a, b, t):
    return tuple(v + (w - v)*t for v, w in zip(a, b))


def grain(base, amount=.08):
    paint = rgba(base)
    return lambda v, i: tuple(min(1, max(0, c*(1+amount*(math.sin(v.x*81+v.z*17)*.55+math.sin(i*7.123)*.1)))) for c in paint[:3]) + (1,)


def mesh(name, verts, faces, mat, weight=None, color=None):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    geo.update()
    obj = bpy.data.objects.new(name, geo)
    SCENE.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for poly in geo.polygons:
        poly.use_smooth = True
    if color:
        tint_mesh(obj, color)
    if weight:
        rig_parts.append((obj, weight))
    return obj


def loft(name, sections, mat, weight, *, resolution=40, deform=None, color=None):
    verts = []
    for z, cx, cy, rx, ry in sections:
        for j in range(resolution):
            angle = math.tau*j/resolution
            x, y = cx+rx*math.cos(angle), cy+ry*math.sin(angle)
            if deform:
                x, y, z_out = deform(x,y,z,angle)
            else:
                z_out = z
            verts.append((x,y,z_out))
    faces = [tuple(range(resolution-1,-1,-1))]
    for i in range(len(sections)-1):
        for j in range(resolution):
            a = i*resolution+j
            b = i*resolution+(j+1)%resolution
            faces.append((a,b,b+resolution,a+resolution))
    faces.append(tuple(range(len(verts)-resolution,len(verts))))
    return mesh(name,verts,faces,mat,weight,color)


def smooth_profile(sections, subdivisions=3):
    out = []
    for i in range(len(sections)-1):
        a, b = sections[i:i+2]
        previous = sections[max(0,i-1)]
        follow = sections[min(i+2,len(sections)-1)]
        for k in range(subdivisions):
            t = k/subdivisions
            fields = []
            for k, (p, q, r, s) in enumerate(zip(previous,a,b,follow)):
                if k == 0:
                    fields.append(q+(r-q)*t)
                else:
                    fields.append(.5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t))
            out.append(tuple(fields))
    return out+[sections[-1]]


def softstep(lo, hi, value):
    t = min(1,max(0,(value-lo)/(hi-lo)))
    return t*t*(3-2*t)


def blend(a, b, t):
    return {a:1-t,b:t} if a != b else {a:1}


def ellipsoid(name, center, size, mat, weight, *, segments=24, rings=16, color=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=True,rotation=False,scale=True)
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    if color:
        tint_mesh(obj,color)
    if weight:
        rig_parts.append((obj,weight))
    return obj


def map_ring_uv(obj, name, ring_size, ring_total):
    uv=obj.data.uv_layers.new(name=name)
    for face in obj.data.polygons:
        vertices=[obj.data.loops[loop].vertex_index for loop in face.loop_indices]
        seam=face.loop_total==4 and any(vertex%ring_size==ring_size-1 for vertex in vertices)
        for loop,vertex in zip(face.loop_indices,vertices):
            ring,column=divmod(vertex,ring_size)
            u=1 if seam and column==0 else column/ring_size
            uv.data[loop].uv=(u,ring/(ring_total-1))



def strand(name, waypoints, mat, weight, *, resolution=12, subdivisions=4, color=None, ridge=0.0):
    # Each cross section has its own elliptical radius. A parallel side vector keeps locks from twisting.
    sections = []
    for i in range(len(waypoints)-1):
        prev = waypoints[max(0,i-1)]
        a, b = waypoints[i:i+2]
        follow = waypoints[min(len(waypoints)-1,i+2)]
        for j in range(subdivisions):
            t = j/subdivisions
            values = [.5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t) for p,q,r,s in zip(prev,a,b,follow)]
            sections.append(values)
    sections.append(waypoints[-1])
    verts, faces = [], []
    for index, (x,y,z,rx,ry) in enumerate(sections):
        center = Vector((x,y,z))
        direction = Vector(sections[min(index+1,len(sections)-1)][:3])-Vector(sections[max(0,index-1)][:3])
        direction.normalize()
        lateral = direction.cross(Vector((0,1,0)))
        if lateral.length < .05:
            lateral = direction.cross(Vector((1,0,0)))
        lateral.normalize()
        depth = direction.cross(lateral).normalized()
        for j in range(resolution):
            angle = math.tau*j/resolution
            pleat = 1+ridge*(math.cos(angle*5)*.55+math.cos(angle*9)*.3)
            verts.append(center+lateral*(max(.0007,rx)*math.cos(angle))+depth*(max(.0007,ry)*math.sin(angle)*pleat))
    faces.append(tuple(range(resolution-1,-1,-1)))
    for i in range(len(sections)-1):
        for j in range(resolution):
            a=i*resolution+j
            b=i*resolution+(j+1)%resolution
            faces.append((a,b,b+resolution,a+resolution))
    faces.append(tuple(range(len(verts)-resolution,len(verts))))
    lock_mesh=mesh(name,verts,faces,mat,weight,color)
    if mat==HAIR:
        map_ring_uv(lock_mesh,'Comb direction',resolution,len(sections))
    return lock_mesh


EYE_CENTER_X = .0675
EYE_CENTER_Z = 1.478
EYE_WIDTH = .0268
EYE_HEIGHT = .0245
EYE_TILT = .0024


def lid_height(u, upper):
    # The upper lid is fuller toward the nose. Both lids taper into the canthi.
    scale = 1-.15*min(1,abs(u))
    return EYE_HEIGHT*scale*(1-.06*u if upper else .86+.04*u)


def eye_coordinates(x, z):
    u = (abs(x)-EYE_CENTER_X)/EYE_WIDTH
    v = z-EYE_CENTER_Z-EYE_TILT*u
    return u, v/lid_height(max(-1,min(1,u)),v>=0)



def smile_height(x):
    return 1.3905+.0045*(x/.030)**2+.0011*x/.030


def nostril_profile(x, z):
    wing=abs(x)-.0168
    fold=z-1.4222-.24*wing
    return math.exp(-(wing/.0062)**2-(fold/.00355)**2)


def paint_skin(v, index):
    x,y,z = v
    base = rgba('f0ac7e')
    blush = math.exp(-((abs(x)-.086)/.047)**2-((z-1.437)/.033)**2)*softstep(.036,.104,-y)*.64
    nose=math.exp(-(x/.033)**2-((z-1.435)/.021)**2)*softstep(.08,.14,-y)*.34
    nostril=nostril_profile(x,z)*softstep(.103,.133,-y)
    underside = .16*(1-softstep(1.335,1.395,z))
    skin = mix(mix(base,rgba('d97859'),min(.72,blush+nose)),rgba('ac735e'),underside)
    lip_width=math.exp(-(x/.027)**6)*softstep(.089,.122,-y)
    mouth_z=smile_height(x)
    bow_z=mouth_z+.0032+.0020*math.sin(math.pi*min(1,abs(x)/.027))
    upper_lip=math.exp(-((z-bow_z)/.0038)**2)
    lower_lip=math.exp(-((z-mouth_z+.004)/.0052)**2)
    painted_lips=mix(skin,rgba('c77a65'),lip_width*(.33*upper_lip+.18*lower_lip))
    seam=math.exp(-((z-mouth_z)/.0019)**2)
    skin_and_lips=mix(painted_lips,rgba('985548'),seam*lip_width*.76)
    return mix(skin_and_lips,rgba('9a5c4d'),nostril*.50)


def face_offset(x, z, front):
    def swell(center, height, sx, sz):
        return math.exp(-((abs(x)-center)/sx)**2-((z-height)/sz)**2)
    u, v = eye_coordinates(x,z)
    radius = math.hypot(u,v)
    # Pull the skin behind the corneal dome inside its opening, then
    # roll the rim into the brow and orbital fat as one head surface.
    well = .033*(1-softstep(.67,1.075,radius))
    rim = (.002+.003*softstep(-.38,.67,v))*math.exp(-((radius-1.12)/.25)**2)
    eye_socket = .010*swell(.066,1.484,.039,.036)+well-rim
    upper_fold=.0023*math.exp(-((radius-1.28)/.115)**2)*softstep(.42,.93,v)
    lower_orbit=.0094*swell(.076,1.452,.043,.018)
    cheek_body=.025*swell(.092,1.434,.062,.041)
    cheek_apple=.0075*swell(.073,1.437,.039,.028)
    muzzle = .014*swell(.0,1.398,.064,.027)
    mouth_z=smile_height(x)
    mouth_width=math.exp(-(x/.027)**6)
    lower_lip=.0037*mouth_width*math.exp(-((z-mouth_z+.0056)/.0054)**2)
    upper_lip=.0027*mouth_width*math.exp(-((z-mouth_z-.0049)/.0054)**2)
    lip_seam=.0026*mouth_width*math.exp(-((z-mouth_z)/.0023)**2)
    dimples=.0013*swell(.033,1.396,.006,.007)
    tip=.021*swell(.0,1.437,.028,.018)
    alae=.0102*swell(.021,1.426,.014,.010)
    columella=.0045*swell(.0,1.424,.0085,.0095)
    nostril=.0042*nostril_profile(x,z)
    bridge=.011*swell(.0,1.461,.023,.034)
    forehead=.012*swell(.0,1.535,.114,.039)
    philtrum=.0028*swell(.007,1.410,.0038,.012)
    features=cheek_body+cheek_apple+muzzle+lower_lip+upper_lip+tip+alae+columella+bridge+forehead+philtrum
    return (eye_socket+upper_fold-lower_orbit+lip_seam+dimples+nostril-features)*front**4


HEAD = [(1.337,0,-.047,.011,.016),(1.346,0,-.044,.048,.045),(1.363,0,-.036,.088,.070),
        (1.384,0,-.018,.109,.096),(1.414,0,-.004,.129,.111),(1.456,0,.001,.144,.122),
        (1.503,0,.006,.148,.115),(1.550,0,.014,.148,.119),(1.595,0,.018,.140,.113),
        (1.642,0,.022,.111,.096),(1.677,0,.026,.067,.058),(1.691,0,.028,.004,.004)]
head_slices = smooth_profile(HEAD,14)
face_resolution = 192


def face_y(x,z):
    for a,b in zip(head_slices,head_slices[1:]):
        if a[0]<=z<=b[0]:
            _,_,cy,rx,ry=mix(a,b,(z-a[0])/(b[0]-a[0]))
            front=math.sqrt(max(0,1-(x/rx)**2))
            return cy-ry*front+face_offset(x,z,front)
    return -.08


def bake_face_pigment(slices):
    size=512
    texture=bpy.data.images.new('Original hand-painted face pigment',size,size,alpha=False)
    freckle=[0.0]*(size*size)
    randomizer=random.Random(301)
    for side in (-1,1):
        for _ in range(34):
            x=side*randomizer.uniform(.045,.126)
            z=randomizer.gauss(1.436,.011)
            if not 1.411<z<1.453:
                continue
            row=min(range(len(slices)),key=lambda i:abs(slices[i][0]-z))
            angle=math.tau-math.acos(max(-1,min(1,x/slices[row][3])))
            u=angle/math.tau*(size-1)
            v=row/(len(slices)-1)*(size-1)+randomizer.uniform(-2,2)
            spread=randomizer.uniform(.38,.93)
            amount=randomizer.uniform(.15,.43)
            for py in range(round(v)-2,round(v)+3):
                for px in range(round(u)-2,round(u)+3):
                    dist=((px-u)**2+(py-v)**2)/spread**2
                    freckle[py*size+px]=max(freckle[py*size+px],amount*math.exp(-dist))
    pixels=[]
    cinnamon=rgba('94543d')
    for row in range(size):
        sample=row/(size-1)*(len(slices)-1)
        ring=min(int(sample),len(slices)-2)
        z,cx,cy,rx,ry=mix(slices[ring],slices[ring+1],sample-ring)
        for col in range(size):
            angle=math.tau*col/(size-1)
            front=max(0,-math.sin(angle))
            x=cx+rx*math.cos(angle)
            y=cy+ry*math.sin(angle)+face_offset(x,z,front)
            color=paint_skin((x,y,z),0)
            rgb=mix(color,cinnamon,freckle[row*size+col])
            pixels.extend((*map(srgb,rgb[:3]),1))
    texture.pixels.foreach_set(pixels)
    texture.pack()
    return texture




head=loft('Face and cranium · continuous cheek, eye socket and nose topology',head_slices,FACE,'Head',resolution=face_resolution,
          deform=lambda x,y,z,a:(x,y+face_offset(x,z,max(0,-math.sin(a))),z))
map_ring_uv(head,'Face paint',face_resolution,len(head_slices))
face_material=FACE.node_tree
face_texture=face_material.nodes.new('ShaderNodeTexImage')
face_texture.image=bake_face_pigment(head_slices)
face_material.links.new(face_texture.outputs['Color'],face_material.nodes.get('Principled BSDF').inputs['Base Color'])

loft('Neck',smooth_profile([(1.255,0,0,.062,.060),(1.293,0,.003,.061,.059),(1.345,0,-.006,.060,.054),(1.388,0,-.004,.064,.057)]),SKIN,'Neck',color=paint_skin)

def lid_point(angle, radius, side):
    u = math.cos(angle)
    v = math.sin(angle)
    x = side*(EYE_CENTER_X+radius*EYE_WIDTH*u)
    z = EYE_CENTER_Z+radius*(EYE_TILT*u + lid_height(u,v>=0)*v)
    return x,z


def inset_eye(side,label):
    # The scene reads the same eye from the front and profile. At the rim the
    # cornea intersects the sculpted orbital well, avoiding a separate lid strip.
    rings,steps=22,64
    verts=[]
    colors=[]
    spherical_radius = .033
    center_depth = face_y(side*EYE_CENTER_X,EYE_CENTER_Z)-.025
    for ring in range(rings+1):
        radius=ring/rings
        for index in range(steps):
            angle=math.tau*index/steps
            u,v=radius*math.cos(angle),radius*math.sin(angle)
            x,z=lid_point(angle,radius,side)
            edge_x,edge_z=lid_point(angle,1,side)
            edge_depth=face_y(edge_x,edge_z)+.0015
            surface=math.sqrt(spherical_radius**2-(EYE_WIDTH*radius)**2)
            rim_depth=math.sqrt(spherical_radius**2-EYE_WIDTH**2)
            depth=center_depth+(edge_depth-center_depth)*radius**1.8
            lateral_recess=.0043*softstep(.27,.96,u)*(1-softstep(.87,1,radius))
            y=depth-.28*(surface-rim_depth)*(1-radius)+lateral_recess
            verts.append((x,y,z))
            breadth=.785+.060*softstep(-.2,.7,u)
            iris=math.hypot((u+.022)/breadth,(v-.05)/.992)
            pupil=1-softstep(.52,.63,iris)
            iris_color=mix(rgba('493629'),rgba('29211d'),softstep(.74,.97,iris))
            iris_color=mix(iris_color,rgba('ac8152'),.055+.045*math.sin(angle*29))
            white=mix(rgba('dcc4aa'),rgba('947367'),.52*softstep(-.12,1,v))
            white=mix(white,rgba('ad8874'),.32*softstep(.56,1,u))
            tear_duct=softstep(.74,.97,-u)*(1-softstep(.0,.28,abs(v)))
            white=mix(white,rgba('b87965'),tear_duct*.84)
            color=mix(white,mix(iris_color,rgba('1c1815'),pupil),1-softstep(.96,1.03,iris))
            glint=1-softstep(.042,.083,math.hypot(u+side*.22,(v-.36)*.90))
            lash=softstep(.82,1,radius)*softstep(.18,.61,v)
            color=mix(color,rgba('68432e'),lash*.87)
            colors.append(mix(color,rgba('f9edda'),glint*.83))
    faces=[]
    for ring in range(rings):
        for i in range(steps):
            a=ring*steps+i
            b=ring*steps+(i+1)%steps
            quad=(a,a+steps,b+steps,b)
            faces.append(quad if side>0 else quad[::-1])
    mesh(f'Inset eyes.{label}',verts,faces,EYE,'Head',lambda _,i: colors[i])

    # The wet line turns under the eyelid. The outer loops merge with the
    # sculpted skin while the inner lip overlaps the back edge of the cornea.
    verts,colors,faces=[],[],[]
    loops=((.92,-.0010),(.97,-.0023),(1.05,-.0017),(1.18,.0005),(1.30,.0024))
    for loop,(radius,depth) in enumerate(loops):
        for index in range(steps):
            angle=math.tau*index/steps
            x,z=lid_point(angle,radius,side)
            upper=softstep(-.2,.65,math.sin(angle))
            corner=abs(math.cos(angle))
            orbital_y=face_y(x,z)
            if loop<2:
                border_x,border_z=lid_point(angle,1,side)
                orbital_y=face_y(border_x,border_z)
            y=orbital_y+depth*(.32+.67*upper)*(1-.29*corner)
            verts.append((x,y,z))
            skin=paint_skin((x,y,z),index)
            rim_tint=mix(rgba('b98269'),rgba('7f4e38'),upper)
            tint=(.66,.25,.07,0,0)[loop]*(.22+.78*upper)
            colors.append(mix(skin,rim_tint,tint))
    for ring in range(len(loops)-1):
        for i in range(steps):
            a=ring*steps+i
            b=ring*steps+(i+1)%steps
            quad=(a,a+steps,b+steps,b)
            faces.append(quad if side>0 else quad[::-1])
    mesh(f'Sculpted eyelid folds.{label}',verts,faces,SKIN,'Head',lambda _,i: colors[i])
    lash_curve=[]
    for step in range(13):
        angle=.06+(math.pi-.20)*step/12
        x,z=lid_point(angle,.955,side)
        rx,rz=lid_point(angle,1,side)
        upper=softstep(-.2,.65,math.sin(angle))
        depth=.0024*(.32+.67*upper)*(1-.29*abs(math.cos(angle)))
        thickness=.00027+.00048*math.sin(math.pi*step/12)
        lash_curve.append((x,face_y(rx,rz)-depth-.00035,z,thickness,.0006))
    strand(f'Upper lash contour.{label}',lash_curve,LASH,'Head',resolution=8,subdivisions=1)



def sculpt_ear(side, label):
    # A cupped shell gives the helix, concha and lobe a continuous surface.
    segments = 44
    profile = [(0,-.004),(.19,-.003),(.43,.002),(.61,.0097),(.77,.0134),
               (.92,.0118),(1,.006),(1,-.002),(.85,-.011),(.48,-.013),(0,-.013)]
    verts,colors,faces = [],[],[]
    for ring,(radius,base_depth) in enumerate(profile):
        for i in range(segments):
            angle=math.tau*i/segments
            u,v=radius*math.cos(angle),radius*math.sin(angle)
            width=.0229*(1+.14*v)
            across=width*u+.007*v
            tragus=.010*math.exp(-((u+.47)/.21)**2-((v+.12)/.28)**2)
            antihelix=.005*math.exp(-((u-.24+.14*v)/.19)**2-((v-.12)/.57)**2)
            depth=base_depth+(tragus+antihelix if ring<6 else 0)
            x=side*(.146+across*.64+depth*.77)
            y=.012+across*.77-depth*.64
            z=1.445+.041*v
            verts.append((x,y,z))
            skin=paint_skin((x,y,z),i)
            inner=(1-softstep(.27,.75,radius)) if ring<6 else 0
            colors.append(mix(skin,rgba('c5846c'),inner*.51))
    for ring in range(len(profile)-1):
        for i in range(segments):
            a=ring*segments+i
            b=ring*segments+(i+1)%segments
            quad=(a,a+segments,b+segments,b)
            faces.append(quad if side>0 else quad[::-1])
    mesh(f'Sculpted ear.{label}',verts,faces,SKIN,'Head',lambda _,i: colors[i])


for sign,label in [(-1,'R'),(1,'L')]:
    sculpt_ear(sign,label)
    x=sign*EYE_CENTER_X
    inset_eye(sign,label)
    brow=[(x-sign*.036,1.520,.0010),(x-sign*.028,1.523,.0042),
          (x-sign*.008,1.527,.0049),(x+sign*.013,1.525,.0040),
          (x+sign*.030,1.520,.0021),(x+sign*.035,1.519,.0007)]
    brow=[(px,pz+(1+sign)*.0007,width) for px,pz,width in brow]
    strand(f'Brow.{label}',[(a,face_y(a,b)-.00115,b,w*.74,w*.35) for a,b,w in brow],BROW,'Head')

def hair_tint(start='dda845',stop='9a6125'):
    def pigment(v,i):
        light=softstep(1.44,1.74,v.z)
        comb=.10*math.sin(i*.62)+.06*math.sin(i*1.1)
        return mix(rgba(stop),rgba(start),min(1,max(0,light*.64+.10+comb)))
    return pigment

# The scalp gives the locks a continuous base. Individual swept forms turn over the temples and nape.
scalp=[(1.449,0,.065,.016,.026),(1.461,0,.059,.067,.053),(1.479,0,.039,.127,.097),(1.522,0,.018,.158,.126),
       (1.572,0,.024,.169,.129),(1.632,0,.032,.158,.139),(1.682,0,.030,.120,.117),(1.709,.006,.034,.079,.075),(1.726,.011,.036,.045,.047),(1.742,.016,.034,.004,.004)]
loft('Sculpted golden scalp',smooth_profile(scalp,5),HAIR,'Head',resolution=64,color=hair_tint(),
     deform=lambda x,y,z,a:(x,y,z+max(0,-math.sin(a))**1.8*max(0,1.652-z)*.95))
strand('Parting and hair roots',[(.111,.083,1.673,.014,.012),(.107,.067,1.702,.032,.019),
                                 (.078,.049,1.718,.036,.021),(.036,.024,1.722,.029,.019),
                                 (.007,-.023,1.717,.013,.010),(-.021,-.054,1.699,.002,.003)],
       HAIR,'Head',resolution=27,subdivisions=5,color=hair_tint('dca24a','a86d2a'),ridge=.14)


locks = [
    [(.072,-.018,1.713,.020,.013),(.027,-.085,1.699,.032,.024),(-.035,-.129,1.660,.028,.021),(-.088,-.142,1.605,.010,.008),(-.116,-.127,1.600,.001,.001)],
    [(.096,-.026,1.696,.018,.012),(.073,-.095,1.683,.026,.023),(.030,-.143,1.643,.025,.021),(-.010,-.156,1.589,.009,.006),(-.039,-.149,1.578,.001,.001)],
    [(.091,.030,1.719,.016,.012),(.117,-.052,1.699,.026,.024),(.094,-.119,1.654,.021,.022),(.071,-.147,1.605,.006,.007),(.057,-.144,1.598,.001,.001)],
    [(.110,.027,1.693,.019,.014),(.137,-.047,1.676,.024,.021),(.150,-.099,1.626,.019,.018),(.158,-.106,1.587,.009,.007),(.179,-.083,1.592,.001,.001)],
    [(.044,.014,1.733,.020,.019),(-.041,-.052,1.718,.036,.027),(-.116,-.090,1.670,.031,.023),(-.161,-.095,1.646,.011,.009),(-.197,-.072,1.658,.001,.001)],
    [(-.017,.055,1.718,.028,.015),(-.096,.020,1.720,.036,.022),(-.140,-.016,1.688,.024,.018),(-.169,-.018,1.681,.008,.006),(-.191,-.009,1.713,.001,.001)],
    [(.085,.044,1.721,.020,.018),(.039,.032,1.742,.028,.021),(-.018,.044,1.745,.022,.017),(-.065,.050,1.752,.007,.006),(-.085,.057,1.776,.001,.001)],
    [(.105,.068,1.693,.014,.017),(.105,.061,1.726,.018,.018),(.090,.060,1.757,.012,.010),(.065,.044,1.782,.001,.001)],
    [(-.098,.004,1.687,.024,.015),(-.145,-.028,1.631,.030,.018),(-.155,-.069,1.576,.021,.015),(-.160,-.069,1.544,.007,.006),(-.172,-.055,1.547,.001,.001)],
    [(.105,.064,1.681,.023,.016),(.148,.036,1.632,.023,.022),(.174,-.001,1.581,.022,.017),(.168,-.034,1.535,.007,.006),(.160,-.049,1.535,.001,.001)],
    [(.069,-.010,1.730,.013,.011),(.009,-.071,1.720,.024,.017),(-.053,-.108,1.680,.021,.014),(-.099,-.122,1.651,.005,.006),(-.126,-.116,1.655,.001,.001)],
    [(.126,-.029,1.690,.012,.010),(.151,-.073,1.672,.022,.016),(.170,-.087,1.635,.017,.013),(.174,-.075,1.608,.006,.005),(.190,-.063,1.614,.001,.001)],
]
for i, lock in enumerate(locks):
    a,b = [('efbb58','b4772d'),('e3aa4d','a76624'),('edb855','b8782c')][i%3]
    strand(f'Hero lock {i+1:02}',lock,HAIR,'Head',resolution=32,subdivisions=6,color=hair_tint(a,b),ridge=.27)

# Narrower locks follow the swept fringe and resolve the large adjoining forms at the temples.
fringe_accents = [
    [(.081,-.025,1.719,.012,.007),(.022,-.093,1.716,.022,.010),(-.040,-.132,1.676,.017,.010),(-.095,-.139,1.624,.006,.004),(-.112,-.134,1.612,.001,.001)],
    [(.100,-.039,1.707,.013,.007),(.059,-.119,1.678,.019,.012),(.021,-.156,1.626,.015,.010),(-.004,-.163,1.597,.004,.004),(-.011,-.157,1.593,.001,.001)],
    [(.118,.006,1.704,.011,.008),(.149,-.073,1.663,.015,.010),(.153,-.118,1.616,.016,.009),(.143,-.115,1.576,.004,.004),(.151,-.110,1.571,.001,.001)],
    [(.140,.033,1.665,.012,.009),(.172,-.008,1.622,.019,.013),(.177,-.038,1.577,.013,.010),(.165,-.044,1.547,.004,.003),(.169,-.043,1.541,.001,.001)],
    [(-.081,-.053,1.687,.017,.011),(-.126,-.094,1.662,.017,.012),(-.155,-.110,1.628,.012,.010),(-.171,-.101,1.604,.003,.003),(-.178,-.091,1.605,.001,.001)],
    [(.046,-.032,1.721,.010,.008),(.004,-.078,1.702,.015,.013),(-.042,-.126,1.677,.013,.008),(-.070,-.139,1.650,.006,.005),(-.087,-.135,1.647,.001,.001)],
    [(.073,-.064,1.695,.009,.009),(.049,-.113,1.673,.014,.011),(.016,-.148,1.638,.012,.008),(-.005,-.151,1.612,.006,.004),(-.019,-.148,1.608,.001,.001)],
    [(.121,-.060,1.683,.009,.007),(.145,-.097,1.650,.015,.011),(.147,-.120,1.618,.013,.008),(.146,-.113,1.596,.006,.005),(.156,-.099,1.599,.001,.001)],
]
for index, lock in enumerate(fringe_accents,1):
    strand(f'Fringe accent {index:02}',lock,HAIR,'Head',resolution=23,subdivisions=5,
           color=hair_tint('eeb457','a26b29'),ridge=.23)

# Broader inner sections sit beneath the shaped outer curls. They carry the
# nape volume between the ends without competing with the main silhouette.
inner_sections = [
    (-.04,1.480,.97,.22),(.26,1.475,1.04,-.11),(.56,1.455,1.04,.24),
    (.83,1.424,.92,-.21),(1.13,1.416,.96,.29),(1.43,1.409,.93,-.14),
    (1.72,1.417,.98,.18),(2.00,1.425,.83,-.17),(2.28,1.449,1.02,.16),
    (2.59,1.462,.97,-.21),(2.90,1.475,.92,.16),(3.18,1.487,1.00,-.17),
]
for index,(angle,height,width,twist) in enumerate(inner_sections,1):
    x=math.cos(angle)
    y=math.sin(angle)
    lock=[(.066*math.cos(angle+twist),.035+.057*math.sin(angle+twist),1.689,.022,.013),
          (.124*x,.033+.109*y,1.645,.042*width,.020),(.155*x,.024+.122*y,1.560,.038*width,.024),
          (.143*math.cos(angle-twist*.65),.020+.114*math.sin(angle-twist*.65),(height+1.559)*.5,.019,.013),
          (.133*math.cos(angle-twist),.015+.108*math.sin(angle-twist),height,.001,.002)]
    strand(f'Inner crown section {index:02}',lock,HAIR,'Head',resolution=15,subdivisions=4,
           color=hair_tint('dda743','9a651f'),ridge=.10)

# These outer locks sweep across different parts of the crown, folding over
# the shorter hair at the nape. The hooks are shaped independently on each side.
crown_locks = [
    [(.035,.058,1.719,.016,.014),(-.035,.121,1.692,.033,.021),(-.115,.143,1.636,.036,.023),(-.152,.129,1.617,.014,.013),(-.189,.120,1.637,.001,.001)],
    [(.059,.053,1.713,.016,.012),(.011,.130,1.689,.033,.018),(-.069,.177,1.630,.033,.020),(-.104,.171,1.584,.018,.012),(-.130,.149,1.563,.001,.001)],
    [(.068,.063,1.714,.015,.013),(.072,.129,1.681,.037,.019),(.040,.183,1.623,.038,.020),(-.003,.198,1.576,.024,.013),(-.035,.180,1.544,.001,.001)],
    [(.078,.050,1.717,.013,.011),(.128,.096,1.673,.034,.018),(.115,.151,1.627,.035,.021),(.075,.171,1.589,.020,.013),(.055,.170,1.545,.001,.001)],
    [(.110,.047,1.691,.013,.011),(.154,.084,1.660,.028,.018),(.168,.104,1.608,.030,.021),(.166,.094,1.579,.015,.012),(.186,.084,1.575,.001,.001)],
    [(.128,.049,1.637,.016,.013),(.165,.094,1.593,.028,.016),(.157,.115,1.552,.023,.014),(.139,.134,1.518,.012,.007),(.109,.130,1.471,.001,.001)],
    [(.132,.073,1.588,.015,.011),(.119,.132,1.556,.025,.017),(.105,.154,1.516,.023,.014),(.079,.154,1.451,.017,.010),(.053,.133,1.412,.001,.001)],
    [(.041,.125,1.605,.017,.011),(.032,.163,1.553,.026,.018),(.006,.168,1.518,.023,.017),(-.013,.151,1.442,.017,.010),(-.026,.129,1.407,.001,.001)],
    [(-.022,.120,1.616,.016,.012),(-.076,.152,1.571,.027,.019),(-.098,.160,1.531,.028,.014),(-.090,.144,1.491,.012,.007),(-.076,.125,1.420,.001,.001)],
    [(-.064,.099,1.644,.016,.012),(-.127,.126,1.600,.029,.019),(-.155,.119,1.552,.027,.018),(-.157,.101,1.532,.012,.008),(-.180,.098,1.563,.001,.001)],
    [(-.008,.055,1.735,.015,.013),(-.051,.111,1.716,.029,.022),(-.098,.154,1.675,.029,.019),(-.141,.163,1.640,.012,.009),(-.172,.152,1.659,.001,.001)],
    [(.052,.073,1.721,.012,.010),(.101,.125,1.700,.028,.021),(.137,.151,1.656,.026,.018),(.155,.155,1.630,.012,.008),(.183,.146,1.641,.001,.001)],
    [(.043,.085,1.738,.011,.010),(.025,.144,1.709,.026,.021),(-.002,.175,1.665,.027,.019),(-.028,.188,1.637,.013,.008),(-.043,.182,1.624,.001,.001)],
    [(.093,.028,1.719,.013,.011),(.146,.008,1.687,.022,.019),(.173,.006,1.644,.021,.015),(.185,-.011,1.611,.010,.008),(.201,.003,1.612,.001,.001)],
    [(-.079,.042,1.717,.013,.011),(-.136,.032,1.677,.026,.018),(-.170,.043,1.626,.019,.016),(-.181,.041,1.603,.008,.007),(-.194,.058,1.609,.001,.001)],
    [(.121,-.006,1.672,.011,.010),(.161,.008,1.645,.021,.014),(.181,.032,1.606,.019,.013),(.179,.059,1.586,.008,.007),(.185,.080,1.599,.001,.001)],
    [(.141,.056,1.638,.013,.010),(.168,.065,1.606,.021,.015),(.181,.081,1.567,.014,.013),(.173,.106,1.551,.006,.007),(.189,.133,1.580,.001,.001)],
    [(-.116,-.005,1.672,.009,.009),(-.152,-.011,1.646,.019,.013),(-.178,.002,1.605,.017,.013),(-.178,.036,1.581,.008,.006),(-.188,.053,1.591,.001,.001)],
    [(.007,.088,1.734,.014,.012),(-.008,.139,1.710,.025,.018),(-.047,.182,1.675,.026,.015),(-.079,.191,1.654,.012,.008),(-.098,.177,1.650,.001,.001)],
    [(.046,.089,1.745,.016,.011),(.070,.137,1.720,.024,.016),(.081,.171,1.682,.023,.014),(.099,.170,1.652,.008,.007),(.128,.156,1.658,.001,.001)],
    [(.112,.100,1.685,.012,.010),(.149,.125,1.652,.020,.013),(.169,.128,1.610,.017,.013),(.185,.110,1.592,.006,.007),(.199,.105,1.607,.001,.001)],
    [(-.093,.100,1.666,.011,.010),(-.133,.120,1.627,.020,.013),(-.167,.126,1.592,.015,.011),(-.178,.119,1.578,.008,.006),(-.195,.106,1.594,.001,.001)],
    [(-.032,.121,1.541,.014,.010),(-.064,.142,1.506,.019,.014),(-.051,.131,1.426,.015,.009),(-.057,.091,1.385,.001,.001)],
    [(.022,.137,1.545,.014,.011),(.005,.151,1.509,.018,.014),(.011,.130,1.418,.013,.009),(-.007,.085,1.367,.001,.001)],
    [(.059,.121,1.528,.014,.010),(.065,.143,1.494,.016,.012),(.050,.126,1.429,.011,.008),(.035,.087,1.381,.001,.001)],
]
for index, lock in enumerate(crown_locks,1):
    strand(f'Swept crown and nape lock {index:02}',lock,HAIR,'Head',resolution=21,subdivisions=5,
           color=hair_tint('e6b153','9f6227'),ridge=.24)


# The short locks over each ear bend back toward the main flow of the hair.
temple_locks=[
    [(.121,-.046,1.667,.011,.010),(.159,-.027,1.642,.021,.016),(.180,.020,1.607,.021,.013),(.174,.057,1.598,.009,.006),(.181,.081,1.609,.001,.001)],
    [(.141,-.007,1.629,.011,.009),(.168,.015,1.603,.018,.014),(.181,.048,1.572,.019,.012),(.177,.083,1.554,.009,.007),(.188,.104,1.565,.001,.001)],
    [(.135,.057,1.676,.012,.008),(.168,.080,1.649,.020,.013),(.185,.090,1.624,.018,.012),(.181,.121,1.607,.007,.006),(.180,.140,1.622,.001,.001)],
    [(-.112,-.036,1.675,.010,.009),(-.156,-.043,1.651,.019,.015),(-.185,-.013,1.620,.019,.012),(-.184,.015,1.605,.010,.007),(-.193,.040,1.617,.001,.001)],
    [(-.145,-.009,1.628,.010,.008),(-.172,.006,1.597,.018,.012),(-.186,.042,1.570,.015,.013),(-.172,.078,1.558,.008,.006),(-.178,.099,1.573,.001,.001)],
    [(-.124,.045,1.680,.009,.010),(-.153,.080,1.665,.019,.013),(-.174,.094,1.638,.019,.014),(-.179,.122,1.622,.007,.005),(-.183,.144,1.631,.001,.001)],
]
for index,lock in enumerate(temple_locks,1):
    strand(f'Short temple curl {index:02}',lock,HAIR,'Head',resolution=21,subdivisions=5,
           color=hair_tint('e7b54a','a77124'),ridge=.23)


def trouser_folds(x, y, z, angle):
    side=1 if x>0 else -1
    front=max(0,-math.sin(angle))
    flank=math.cos(angle)*side
    knee=.473+.023*flank+.015*side
    front_fold=math.exp(-((z-knee)/.018)**2)*front**1.5
    under_fold=math.exp(-((z-knee+.026)/.014)**2)*front**2
    drape=math.exp(-((z-.219)/.052)**2)
    cuff_gather=drape*(.0047*math.sin(5*angle+.9*side)+.0023*math.sin(9*angle+z*28))
    calf_tuck=math.exp(-((z-.259-.019*flank)/.018)**2)*math.exp(-((flank+.6)/.43)**2)
    fold=.0063*front_fold-.0041*under_fold+cuff_gather-.0055*calf_tuck
    return x+fold*math.cos(angle),y+fold*math.sin(angle),z


def torso_weights(v):
    if v.z<1.035:
        return blend('Pelvis','Spine',softstep(.84,1.025,v.z))
    return blend('Spine','Chest',softstep(1.025,1.211,v.z))


torso=[(.807,0,.009,.139,.100),(.822,0,.009,.148,.104),(.846,0,.007,.143,.098),(.891,0,.005,.146,.097),
       (.940,0,-.004,.152,.104),(1.021,0,-.006,.151,.114),(1.103,0,-.001,.159,.116),(1.169,0,.000,.170,.108),
       (1.217,0,.010,.163,.087),(1.249,0,.012,.123,.074),(1.274,0,.007,.066,.059),(1.287,0,.005,.056,.055)]
def shirt_drape(x, y, z, angle):
    flank=math.cos(angle)
    front=max(0,-math.sin(angle))
    flank_low=.882+.020*flank-.010*front
    flank_high=.913+.028*flank
    low=.0061*math.exp(-((z-flank_low)/.016)**2)
    fold=-.0039*math.exp(-((z-flank_high+.018)/.011)**2)
    high=.004*math.exp(-((z-flank_high)/.021)**2)
    taper=.25+.75*abs(flank)**1.4
    gather=taper*(low+fold+high)
    return x+gather*math.cos(angle),y+gather*math.sin(angle),z



shirt = loft('One-piece waistcoat and torso',smooth_profile(torso,6),CLOTH,None,resolution=64,deform=shirt_drape)


sash=[(.798,0,.007,.159,.117),(.805,0,.006,.162,.120),(.823,0,.007,.161,.120),(.844,0,.006,.154,.118),(.863,0,.006,.146,.110),(.870,0,.006,.139,.101)]
def sash_wrap(x, y, z, angle):
    front=max(0,-math.sin(angle))
    stagger=.007*math.cos(angle-2.1)
    fold_z=z+.013*front*math.cos(angle+.42)
    outer_lap=.0031*math.exp(-((fold_z-.840)/.010)**2)
    inner_lap=.0027*math.exp(-((fold_z-.814)/.009)**2)
    tuck=.0022*math.exp(-((fold_z-.825)/.006)**2)
    fabric=outer_lap+inner_lap-tuck
    return x+fabric*math.cos(angle),y+fabric*math.sin(angle),z+stagger


loft('Wrapped burgundy waist sash',smooth_profile(sash,5),SASH,'Pelvis',resolution=64,
     color=grain('853c31',.14),deform=sash_wrap)

def join_shells(main, extensions, voxel_size, pigment):
    bpy.ops.object.select_all(action='DESELECT')
    for component in [main,*extensions]:
        component.select_set(True)
    bpy.context.view_layer.objects.active = main
    bpy.ops.object.join()
    main.data.remesh_voxel_size = voxel_size
    bpy.ops.object.voxel_remesh()
    shell=bmesh.new()
    shell.from_mesh(main.data)
    remaining=set(shell.verts)
    fragments=[]
    while remaining:
        component=[remaining.pop()]
        for vertex in component:
            for edge in vertex.link_edges:
                adjacent=edge.other_vert(vertex)
                if adjacent in remaining:
                    remaining.remove(adjacent)
                    component.append(adjacent)
        if len(component)<12:
            fragments.extend(component)
    if fragments:
        bmesh.ops.delete(shell,geom=fragments,context='VERTS')
        shell.to_mesh(main.data)
    shell.free()
    polish = main.modifiers.new('Smooth joined surface','SMOOTH')
    polish.factor = .55
    polish.iterations = 4
    bpy.ops.object.modifier_apply(modifier=polish.name)
    for polygon in main.data.polygons:
        polygon.use_smooth = True
    tint_mesh(main, pigment)


def sculpt_hand(side, label, wrist):
    forward=Vector((side*.43,0,-.90)).normalized()
    across=Vector((side*.10,-.97,.048))
    across=(across-forward*forward.dot(across)).normalized()
    across=Quaternion(forward,-side*.37) @ across
    palm_normal=across.cross(forward).normalized()
    palm_center=wrist+forward*.030
    palm=ellipsoid(f'Palm.{label}',palm_center,(.015,.031,.036),SKIN,None)
    for vertex in palm.data.vertices:
        x,y,z=vertex.co-palm_center
        vertex.co=palm_center+palm_normal*x+across*y+forward*z
    extensions=[]
    for number,(offset,length,spread) in enumerate([
        (-.024,.047,-.011),(-.009,.057,-.004),(.007,.060,.005),(.023,.050,.013),
    ],1):
        root=wrist+forward*.052+across*offset
        joint=root+forward*(length*.49)+across*spread*.46+palm_normal*.002
        pad=root+forward*(length*.88)+across*spread+palm_normal*.007
        tip=root+forward*length+across*spread+palm_normal*.009
        extensions.append(strand(f'Sculpted finger {number}.{label}',[
            (*root,.009,.009),(*joint,.0077,.0075),(*pad,.0062,.0068),(*tip,.0032,.004),
            (*(tip+forward*.002),.0008,.001),
        ],SKIN,None,resolution=16,subdivisions=4))
    thumb_root=wrist+forward*.029-across*.021
    extensions.append(strand(f'Sculpted thumb.{label}',[
        (*thumb_root,.013,.012),
        (*(thumb_root+forward*.013-across*.017+palm_normal*.004),.0105,.010),
        (*(thumb_root+forward*.030-across*.025+palm_normal*.009),.008,.0075),
        (*(thumb_root+forward*.036-across*.025+palm_normal*.011),.0025,.0025),
    ],SKIN,None,resolution=16,subdivisions=4))
    join_shells(palm,extensions,.0028,paint_skin)
    palm.name=f'Continuous palm and fingers.{label}'
    rig_parts.append((palm,f'Hand.{label}'))


ARM_REST=[(.144,.004,1.207),(.301,.002,1.035),(.453,-.004,.853)]
sleeves = []
trouser_legs = []
for sign,label in [(-1,'R'),(1,'L')]:
    shoulder,elbow,wrist=[Vector((sign*x,y,z)) for x,y,z in ARM_REST]
    sleeve=[(* (shoulder+Vector((-sign*.052,.002,.004))),.055,.058),
            (* (shoulder+Vector((sign*.028,.001,-.043))),.068,.064),
            (sign*.251,.003,1.091,.065,.064),
            (sign*.286,.004+sign*.003,1.052,.057,.058),(*elbow,.051,.056),
            (sign*.324,-.002,1.010,.055,.051),(sign*.358,-.001,.966,.052,.054),
            (sign*.425,-.002,.893,.047,.049),(*wrist,.043,.045),(sign*.459,-.004,.845,.041,.042)]
    sleeves.append(strand(f'Continuous cloth sleeve.{label}',sleeve,CLOTH,None,resolution=36,subdivisions=5,ridge=.025))
    sculpt_hand(sign,label,wrist)
    pants=[(.148,sign*.109,.014,.048,.045),(.166,sign*.109,.014,.060,.054),(.193,sign*.109,.015,.060,.060),
           (.218,sign*.110,.014,.074,.072),(.280,sign*.114,.008,.102,.091),(.362,sign*.113,.004,.095,.086),
           (.450,sign*.107,.005,.078,.079),(.500,sign*.105,.007,.074,.083),(.580,sign*.096,.008,.078,.091),
           (.674,sign*.091,.011,.089,.101),(.756,sign*.082,.010,.090,.105),(.818,sign*.070,.007,.076,.085)]
    trouser_legs.append(loft(f'Tapered, gathered trousers.{label}',smooth_profile(pants,5),CLOTH,
                              None,resolution=46,deform=trouser_folds))
    boot=[(.020,sign*.109,-.041,.055,.108),(.031,sign*.109,-.045,.063,.116),(.047,sign*.109,-.045,.061,.113),
          (.061,sign*.109,-.040,.054,.107),(.076,sign*.109,-.028,.051,.092),(.106,sign*.109,.000,.043,.055),
          (.136,sign*.109,.011,.041,.044),(.163,sign*.109,.015,.043,.047),(.179,sign*.109,.015,.046,.047),(.192,sign*.109,.015,.044,.045)]
    boot_shell=loft(f'Worn leather boot.{label}',smooth_profile(boot,5),LEATHER,f'Foot.{label}',resolution=46,color=grain('4f3a29',.25))
    surface=BVHTree.FromPolygons([v.co for v in boot_shell.data.vertices],
                                [p.vertices[:] for p in boot_shell.data.polygons])
    for name,loci in [
        ('shaft panel',[(-.012,.188),(-.020,.164),(-.022,.134),(-.026,.108),(-.041,.092)]),
        ('vamp panel',[(-.092,.047),(-.082,.054),(-.065,.070),(-.052,.085),(-.040,.093)]),
    ]:
        seam=[]
        for _,y,z in smooth_profile([(i,*p) for i,p in enumerate(loci)],4):
            point,normal,_,_=surface.ray_cast(Vector((sign*.26,y,z)),Vector((-sign,0,0)))
            if point is not None:
                seam.append((*(point+normal*.00045),.0014,.0008))
        if len(seam)>1:
            strand(f'Boot {name} seam.{label}',seam,SOLE,f'Foot.{label}',resolution=8,subdivisions=1)

    def sole_arch(x, y, z, angle):
        arch=math.exp(-((y+.009)/.026)**2)
        medial=softstep(.001,.036,(sign*.109-x)*sign)
        pinch=.12*arch*(.38+.62*medial)
        return sign*.109+(x-sign*.109)*(1-pinch),y,z+.005*arch*(1-softstep(.012,.030,z))

    loft(f'Leather sole.{label}',smooth_profile([(.011,sign*.109,-.043,.054,.105),(.017,sign*.109,-.043,.061,.112),
         (.027,sign*.109,-.042,.062,.114),(.030,sign*.109,-.041,.056,.107)],3),SOLE,f'Foot.{label}',
         resolution=52,deform=sole_arch)
    for row in range(10):
        y=-.131+row*.0091
        half_width=.046*math.sqrt(1-((y+.049)/.101)**2)
        tread=[(sign*.109+half_width*t,y+.003*t*t,.0115,.00145,.00105) for t in (-1,-.5,0,.5,1)]
        strand(f'Forefoot tread {row+1}.{label}',tread,SOLE,f'Foot.{label}',resolution=6,subdivisions=1)
    for row in range(4):
        y=.020+row*.0086
        half_width=.043*math.sqrt(1-((y+.043)/.112)**2)
        tread=[(sign*.109+half_width*t,y,.0115,.00165,.00105) for t in (-1,0,1)]
        strand(f'Heel tread {row+1}.{label}',tread,SOLE,f'Foot.{label}',resolution=6,subdivisions=1)


join_shells(shirt,sleeves,.009,grain('6c8558',.15))
evaluated = shirt.evaluated_get(bpy.context.evaluated_depsgraph_get())
surface = BVHTree.FromObject(evaluated,bpy.context.evaluated_depsgraph_get())
seam = []
for step in range(25):
    z=.867+.386*(step/24)
    position, normal, _, _ = surface.ray_cast(Vector((0,-.3,z)),Vector((0,1,0)))
    if position is not None:
        x,y,z = position+normal*.0005
        seam.append((x,y,z,.00135,.00085))
strand('Tailored chest seam',seam,SEAM,torso_weights,resolution=8,subdivisions=1)

hip_panel = loft('Continuous trouser seat',smooth_profile([
    (.619,0,.025,.038,.052),(.676,0,.024,.080,.077),(.716,0,.024,.114,.091),(.754,0,.014,.137,.111),
    (.801,0,.012,.153,.114),(.829,0,.008,.155,.106),(.850,0,.005,.143,.098),
],5),CLOTH,None,resolution=56)
join_shells(hip_panel,trouser_legs,.009,grain('6c8558',.16))


def trouser_weights(v):
    label='L' if v.x>0 else 'R'
    if v.z<.59:
        return blend(f'Shin.{label}',f'Thigh.{label}',softstep(.429,.536,v.z))
    pelvis=softstep(.70,.837,v.z)
    left=softstep(-.032,.032,v.x)
    return {'Thigh.R':(1-pelvis)*(1-left),'Thigh.L':(1-pelvis)*left,'Pelvis':pelvis}


rig_parts.append((hip_panel,trouser_weights))


def shirt_weights(v):
    x=abs(v.x)
    label='L' if v.x>0 else 'R'
    if x>=.205:
        return blend(f'UpperArm.{label}',f'Forearm.{label}',softstep(.262,.329,x))
    sleeve_weight=softstep(.144,.205,x)
    weights={name:weight*(1-sleeve_weight) for name,weight in torso_weights(v).items()}
    weights[f'UpperArm.{label}']=sleeve_weight
    return weights


rig_parts.append((shirt,shirt_weights))

def collar_wrap(name, *, height, radius, thickness, depth, front_drop, back_lift, skew, dye):
    # Both folds are closed textile tubes around the neck. They overlap at the
    # right shoulder, with more visible separation at the loose front.
    around, cross = 76, 20
    vertices, faces = [], []
    for i in range(around):
        angle=math.tau*i/around
        front=max(0,-math.sin(angle))
        back=max(0,math.sin(angle))
        crest=height-front_drop*front+back_lift*back+skew*math.cos(angle+.65)
        base=radius+.009*front-.009*back+.0025*math.cos(2*angle+.1)
        for j in range(cross):
            roll=math.tau*j/cross
            gathered=.0016*math.cos(3*roll+angle)*front
            r=base+thickness*math.cos(roll)+gathered
            x=r*math.cos(angle)
            y=r*math.sin(angle)*.97+.001
            z=crest+depth*(.93+.26*front)*math.sin(roll)+.003*math.cos(roll)*front
            vertices.append((x,y,z))
    for i in range(around):
        next_i=(i+1)%around
        for j in range(cross):
            next_j=(j+1)%cross
            faces.append((i*cross+j,next_i*cross+j,next_i*cross+next_j,i*cross+next_j))
    fold=mesh(name,vertices,faces,SCARF,'Neck',grain(dye,.12))
    uv=fold.data.uv_layers.new(name='Cloth grain')
    for face in fold.data.polygons:
        coords=[divmod(fold.data.loops[loop].vertex_index,cross) for loop in face.loop_indices]
        wrap_u=any(u==around-1 for u,_ in coords)
        wrap_v=any(v==cross-1 for _,v in coords)
        for loop,(u,v) in zip(face.loop_indices,coords):
            uv.data[loop].uv=((around if wrap_u and u==0 else u)*9/around,
                              (cross if wrap_v and v==0 else v)*3/cross)


collar_wrap('Scarf · lower draped fold',height=1.275,radius=.088,thickness=.018,depth=.025,
            front_drop=.032,back_lift=.029,skew=.010,dye='cb942b')
collar_wrap('Scarf · upper wrap',height=1.309,radius=.075,thickness=.017,depth=.022,
            front_drop=.014,back_lift=.018,skew=.005,dye='dba337')

# Film-thin scarf ribbon with a sculpted textile edge. Separate bones let the tail lag naturally.
scarf_curve = [(.032,.077,1.298),(.051,.125,1.269),(.084,.157,1.204),(.117,.174,1.126),(.161,.208,1.044),(.207,.267,.990)]
scarf_bones = ['ScarfA','ScarfB','ScarfC','ScarfD','ScarfE']
scarf_sections = smooth_profile([(i,*p) for i,p in enumerate(scarf_curve)],7)
scarf_path = [Vector(point[1:]) for point in scarf_sections]
scarf_verts, scarf_faces = [], []
for i, center in enumerate(scarf_path):
    t=i/(len(scarf_path)-1)
    width = .029 + .029*math.sin(t*math.pi*.66)
    tangent=(scarf_path[min(i+1,len(scarf_path)-1)]-scarf_path[max(0,i-1)]).normalized()
    sideways=Vector((1,.52*math.sin(t*math.pi*.81),.18*math.sin(t*math.pi)))
    sideways=(sideways-tangent*tangent.dot(sideways)).normalized()
    normal=tangent.cross(sideways).normalized()
    for face in [-1,1]:
        for c in range(9):
            cross=c/4-1
            crest=.010*(1-.66*t)*math.cos(cross*2.7)+.003*t*math.sin(cross*math.pi)
            point=center+sideways*(cross*width)+normal*(crest+face*.0017)
            if i==len(scarf_path)-1:
                point+=tangent*(.009*cross**2-.006*cross)
            scarf_verts.append(point)
for i in range(len(scarf_sections)-1):
    for face in (0,1):
        for c in range(8):
            a=i*18+face*9+c
            quad=(a,a+1,a+19,a+18)
            scarf_faces.append(quad[::-1] if face else quad)
    for c in (0,8):
        a=i*18+c
        quad=(a,a+9,a+27,a+18)
        scarf_faces.append(quad if c==8 else quad[::-1])
for offset in (0,(len(scarf_sections)-1)*18):
    for c in range(8):
        a=offset+c
        quad=(a,a+1,a+10,a+9)
        scarf_faces.append(quad if offset else quad[::-1])


def scarf_weights(v):
    section=min(range(len(scarf_path)),key=lambda i:(v-scarf_path[i]).length_squared)
    position=max(0,min(4,scarf_sections[section][0]-.5))
    index=int(position)
    return blend(scarf_bones[index],scarf_bones[min(4,index+1)],position-index)

mesh('Scarf stream · double-sided cloth ribbon',scarf_verts,scarf_faces,SCARF,scarf_weights,grain('cf9233',.17))
for edge in (0,8):
    hem=[]
    for i in range(len(scarf_path)):
        t=i/(len(scarf_path)-1)
        bottom=i*18+edge
        center=(scarf_verts[bottom]+scarf_verts[bottom+9])*.5
        width=.0007+.0007*softstep(.03,.24,t)
        hem.append((*center,width,width))
    strand(f'Scarf folded hem {edge//8+1}',hem,SCARF,scarf_weights,resolution=8,subdivisions=1,
           color=grain('ca902f',.10))


def fabric_normal():
    size=192
    img=bpy.data.images.new('Original fine linen · tangent normals',width=size,height=size,alpha=False)
    img.colorspace_settings.name='Non-Color'
    values=[]
    for y in range(size):
        for x in range(size):
            wx,wy=math.tau*x*12/size,math.tau*y*12/size
            warp=math.sin(wx)*(.56+.44*math.cos(wy))
            weft=math.sin(wy)*(.56-.44*math.cos(wx))
            u=.21*warp+.032*math.sin(2*wx)
            v=.21*weft+.032*math.sin(2*wy)
            values.extend((.5+.5*u,.5+.5*v,.5+.5*math.sqrt(1-u*u-v*v),1))
    img.pixels.foreach_set(values)
    img.pack()
    return img


def combed_hair_normal():
    size = 128
    normal_map = bpy.data.images.new('Original comb lines · tangent normals',width=size,height=size,alpha=False)
    normal_map.colorspace_settings.name='Non-Color'
    pixels=[]
    for row in range(size):
        offset=.20*math.sin(math.tau*row/size)
        for col in range(size):
            angle=math.tau*col/size
            strength=.20*math.sin(11*angle+offset)+.087*math.sin(19*angle-offset)
            pixels.extend((.5+.5*strength,.5,.5+.5*math.sqrt(1-strength**2),1))
    normal_map.pixels.foreach_set(pixels)
    normal_map.pack()
    return normal_map


hair_nodes=HAIR.node_tree.nodes
hair_texture=hair_nodes.new('ShaderNodeTexImage')
hair_texture.image=combed_hair_normal()
hair_normal=hair_nodes.new('ShaderNodeNormalMap')
hair_normal.inputs['Strength'].default_value=.65
HAIR.node_tree.links.new(hair_texture.outputs['Color'],hair_normal.inputs['Color'])
HAIR.node_tree.links.new(hair_normal.outputs['Normal'],hair_nodes.get('Principled BSDF').inputs['Normal'])

woven=fabric_normal()
for mat in (CLOTH,SCARF,SASH):
    nodes=mat.node_tree.nodes
    image=nodes.new('ShaderNodeTexImage');image.image=woven;image.extension='REPEAT'
    normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.56
    mat.node_tree.links.new(image.outputs['Color'],normal.inputs['Color'])
    mat.node_tree.links.new(normal.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
for obj,_ in rig_parts:
    if obj.data.materials[0] not in (CLOTH,SCARF,SASH): continue
    if obj.data.uv_layers:
        continue
    layer=obj.data.uv_layers.new(name='Cloth grain')
    for loop in obj.data.loops:
        v=obj.data.vertices[loop.vertex_index].co
        layer.data[loop.index].uv=((v.x+.61*v.y)*21,(v.z+.28*v.y)*21)

armature = bpy.data.armatures.new('Prince body and scarf skeleton')
rig = bpy.data.objects.new('Prince',armature)
SCENE.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')


def bone(name, a,b,parent=None):
    result=armature.edit_bones.new(name)
    result.head=a
    result.tail=b
    if parent: result.parent=armature.edit_bones[parent]
    return result

bone('Root',(0,0,0),(0,0,.2))
bone('Pelvis',(0,0,.83),(0,0,.96),'Root')
bone('Spine',(0,0,.91),(0,0,1.11),'Pelvis')
bone('Chest',(0,0,1.096),(0,0,1.25),'Spine')
bone('Neck',(0,.003,1.245),(0,.003,1.343),'Chest')
bone('Head',(0,0,1.335),(0,0,1.7),'Neck')
for sign,label in [(-1,'R'),(1,'L')]:
    sh,el,wr=[(sign*x,y,z) for x,y,z in ARM_REST]
    hip=(sign*.085,.011,.797);knee=(sign*.106,.001,.467);ankle=(sign*.109,.013,.162)
    bone(f'UpperArm.{label}',sh,el,'Chest');bone(f'Forearm.{label}',el,wr,f'UpperArm.{label}');bone(f'Hand.{label}',wr,(sign*.502,-.013,.745),f'Forearm.{label}')
    bone(f'Thigh.{label}',hip,knee,'Pelvis');bone(f'Shin.{label}',knee,ankle,f'Thigh.{label}');bone(f'Foot.{label}',ankle,(sign*.109,-.129,.064),f'Shin.{label}')
for i,name in enumerate(scarf_bones):
    bone(name,scarf_curve[i],scarf_curve[i+1],scarf_bones[i-1] if i else 'Neck')
bone('WaterCan',(0,0,0),(0,0,.15),'Root')
bone('GlassBell',(0,0,0),(0,0,.15),'Root')
bpy.ops.object.mode_set(mode='OBJECT')
for obj, skinning in rig_parts:
    if skinning=='Head':
        for vertex in obj.data.vertices:
            vertex.co.x*=1.025
            vertex.co.y*=1.035
            vertex.co.z=1.320+(vertex.co.z-1.335)*1.088
    obj.parent=rig
    groups={}
    for vertex in obj.data.vertices:
        weights={skinning:1} if isinstance(skinning,str) else skinning(vertex.co)
        for name,value in weights.items():
            if value<=.00001: continue
            if name not in groups: groups[name]=obj.vertex_groups.new(name=name)
            groups[name].add([vertex.index],value,'REPLACE')
    modifier=obj.modifiers.new('Skeletal skinning','ARMATURE')
    modifier.object=rig

motion=runpy.run_path(str(Path(__file__).with_name('prince-motion.py')))
motion['build_motion'](bpy,rig,rig_parts)

# Export one skinned draw per material. The editable source below retains the sculpted parts.
export_parts=[]
material_groups={}
for obj,_ in rig_parts: material_groups.setdefault(obj.data.materials[0].name,[]).append(obj)
export_ratios = {
    HAIR: .44, FACE: .44, SKIN: .62, CLOTH: .41,
    SCARF: .59, SASH: .53, LEATHER: .54, SOLE: .61,
}
for name,objects in material_groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    copies=[]
    for obj in objects:
        duplicate=obj.copy();duplicate.data=obj.data.copy();SCENE.collection.objects.link(duplicate)
        duplicate.select_set(True);copies.append(duplicate)
        part_material = obj.data.materials[0]
        ratio = export_ratios.get(part_material)
        if ratio is not None:
            # Keep high-resolution source meshes while reducing surface cost in glTF.
            simplified=duplicate.modifiers.new('Browser mesh reduction','DECIMATE')
            simplified.ratio=ratio
            duplicate.modifiers.move(len(duplicate.modifiers)-1,0)
            bpy.context.view_layer.objects.active=duplicate
            bpy.ops.object.modifier_apply(modifier=simplified.name)
    bpy.context.view_layer.objects.active=copies[0]
    if len(copies)>1: bpy.ops.object.join()
    copies[0].data.validate(verbose=False,clean_customdata=False)
    copies[0].name=f'Prince mesh · {name}'
    export_parts.append(copies[0])

bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
for obj in export_parts: obj.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(DEST/'prince.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
for obj in export_parts: bpy.data.objects.remove(obj,do_unlink=True)
for bone in rig.pose.bones: bone.matrix_basis.identity()


def direct(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()


def light(name,position,power,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);SCENE.collection.objects.link(obj);obj.location=position;direct(obj,(0,0,1.08))


SCENE.world=bpy.data.worlds.new('Studio bounce');SCENE.world.use_nodes=True
SCENE.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.23,.22,1)
SCENE.world.node_tree.nodes.get('Background').inputs[1].default_value=.48
light('Softbox key',(-2.2,-3.3,4.2),345,3.8,(1,.91,.78))
light('Art studio fill',(2.7,-2.2,2.4),205,3.0,(.85,.92,1))
light('Golden bounce',(1.0,3.0,3.0),300,2.4,(1,.86,.63))
plane_mat=material('Turnaround studio','c9c2b5',.89)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,.008))
review_floor=bpy.context.object
review_floor.data.materials.append(plane_mat)
cam=bpy.data.objects.new('Review camera',bpy.data.cameras.new('Review camera'));SCENE.collection.objects.link(cam);SCENE.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=2.04
SCENE.render.engine='CYCLES';SCENE.cycles.samples=12;SCENE.cycles.use_denoising=True
SCENE.render.resolution_x=650;SCENE.render.resolution_y=820;SCENE.render.resolution_percentage=100
SCENE.render.image_settings.file_format='PNG';SCENE.view_settings.view_transform='AgX'
cam.location=(2.3,-4,.91);direct(cam,(0,0,.91));cam.data.ortho_scale=1.99
bpy.ops.wm.save_as_mainfile(filepath=str(DEST/'prince-authoring.blend'))
for label,position,target,scale in [
  ('front',(0,-4,.89),(0,0,.89),2.02),('quarter',(2.3,-4,.91),(0,0,.91),1.99),
  ('profile',(4,0,.91),(0,0,.91),2.01),('right-profile',(-4,0,.91),(0,0,.91),2.01),('back',(0,4,.90),(0,0,.90),2.01),
  ('portrait',(1.65,-4,1.79),(0,-.01,1.47),.84),
  ('head-front',(0,-4,1.51),(0,0,1.51),.64),('head-profile',(4,0,1.51),(0,0,1.51),.64),
  ('head-back',(0,4,1.51),(0,0,1.51),.64),('top',(0,-1.96,4.9),(0,0,1.10),1.43),
  ('hand-review',(2.4,-3.3,1.02),(.480,-.01,.795),.26),
  ('boot-review',(2.8,-2.4,.51),(0,-.06,.105),.49),
  ('boot-sole',(.109,-.043,-2),(.109,-.042,.025),.30)]:
    cam.location=position;direct(cam,target);cam.data.ortho_scale=scale
    review_floor.hide_render=label=='boot-sole'
    SCENE.render.filepath=str(DEST/f'{label}.png');bpy.ops.render.render(write_still=True)

review_floor.hide_render=False

for title,action,seconds in [('sitting','Beside the rose',6),('watering','Watering the rose',12),('sunset','Watching the sunset',9)]:
    for track in rig.animation_data.nla_tracks: track.mute=track.name!=action
    SCENE.frame_set(round(seconds*24))
    cam.location=(2.25 if title=='sunset' else -2.25,-4,1.56)
    direct(cam,(0,-.10,.58 if title!='watering' else .87))
    cam.data.ortho_scale=1.73 if title!='watering' else 1.98
    SCENE.render.filepath=str(DEST/f'pose-{title}.png');bpy.ops.render.render(write_still=True)
