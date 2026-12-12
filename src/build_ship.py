"""Jingzhe-class survey carrier.  Blender 4.x, no external meshes or textures."""
import bpy,bmesh,math,random,os,struct,base64,json
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parent
rng=random.Random(5281)
bpy.ops.wm.read_factory_settings(use_empty=True)
# World in asset functions: X starboard, Y dorsal, Z aft.
vs=[]; fs=[]; ms=[]
names=['Graphite','Titanium','Ash','Ceramic','Shadow','Race orange','Frost lamp','Amber lamp','Cyan diode','Impulse core','Radiator','Port red','Navigation green','White beacon','Vermilion','Aquamarine','Lapis','Brass','Jade']
cols=['344052','697584','929eac','d1d6d9','111825','e98635','bcedff','ffae54','23beff','c3fbff','424b58','fa4232','57fbd2','ffffff','e15438','41d1ce','558ded','f5a841','67d699']
mats=[]
for name,c in zip(names,cols):
    mat=bpy.data.materials.new(name)
    rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
    mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Metallic'].default_value=.45
    bs.inputs['Roughness'].default_value=.38
    if len(mats) in (6,7,8,9,11,12,13):
        bs.inputs['Emission Color'].default_value=(*rgb,1)
        bs.inputs['Emission Strength'].default_value=4
    mats.append(mat)
def add(v,f,m):
    start=len(vs)
    vs.extend((x,-z,y) for x,y,z in v)
    fs.extend([tuple(start+j for j in face) for face in f])
    ms.extend([m]*len(f))
def tube(rings,m):
    n=len(rings[0]); k=(len(rings)-1)*n
    f=[tuple(reversed(range(n))),tuple(range(k,k+n))]
    for j in range(0,k,n):
        for i in range(n):
            a,b=j+i,j+(i+1)%n
            f.append((a,b,b+n,a+n))
    add(sum(rings,[]),f,m)
def body(x,stations,m,ch=.25):
    def ring(z,w,y,h,xc=0):
        a,b=min(w*.45,h*ch*1.35),min(h*.66,w*ch)
        return [(x+xc+i,y+j,z) for i,j in [(-w+a,-h),(w-a,-h),(w,-h+b),(w,h-b),(w-a,h),(-w+a,h),(-w,h-b),(-w,-h+b)]]
    tube([ring(*q) for q in stations],m)
def box(x,y,z,w,h,l,m,sl=0):
    tube([[(x+dx+sl*dz/l,y+dy,z+dz) for dx,dy in [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]] for dz in [-l/2,l/2]],m)
def wing(poly,y,h,m,rake=0):
    tube([[(x,y+d+abs(x)*rake,z) for x,z in poly] for d in [-h/2,h/2]],m)
def fin(x,w,poly,m):
    tube([[(x+d+y*.14*(1 if x>=0 else -1),y,z) for z,y in poly] for d in (-w/2,w/2)],m)
def drum(x,y,z,r,R,d,m,n=16):
    tube([[(x+rad*cos((i+.5)*2*pi/n),y+rad*sin((i+.5)*2*pi/n),Z) for i in range(n)] for rad,Z in [(r,z),(R,z+d)]],m)
def plate(x,y,z,w,l,m,sl=0):
    body(x,[(z-l/2,w*.42,y,.045,-sl/2),(z-l/2+.08,w*.5,y,.07,-sl*.43),(z+l/2-.08,w*.5,y,.07,sl*.43),(z+l/2,w*.43,y,.04,sl*.5)],m,.65)
# Layered lifting body and structural keel.
body(0,[(-8.1,.16,.00,.13),(-6.4,.60,.02,.30),(-2,1.35,.02,.58),(.4,1.73,0,.68),(3.5,1.55,0,.62),(4.6,1.22,.04,.43)],0,.50)
body(0,[(-7.5,.30,.18,.14),(-3.1,.95,.46,.20),(.2,1.40,.54,.31),(3,1.28,.47,.22),(4.3,.91,.33,.16)],2,.60)
body(0,[(-5,.30,-.25,.16),(-2,1,-.49,.23),(2.2,1.15,-.54,.28),(4.2,.7,-.3,.18)],1)
body(0,[(-6,.18,.29,.12),(-1,.52,.76,.23),(1,.64,.80,.27),(4.0,.50,.63,.23)],4)
# Bridge and armoured dorsal spine
body(0,[(-4.8,.07,.48,.05),(-2.5,.32,.80,.18),(-1.5,.42,.91,.20),(-.35,.35,.95,.15)],3)
body(0,[(-2.55,.24,.97,.05),(-1.5,.37,1.08,.10),(-.58,.35,1.05,.08)],4)
body(0,[(-1.96,.30,1.079,.022),(-1.50,.38,1.132,.025),(-.85,.36,1.12,.024)],8)
body(0,[(-1.88,.25,1.13,.04),(-1.21,.39,1.21,.06),(-.4,.38,1.16,.06)],2)
body(0,[(-.52,.4,.95,.22),(.05,.57,1.03,.26),(1.38,.60,.91,.27),(1.67,.46,.90,.21)],1)
body(0,[(-.32,.36,1.22,.05),(.15,.49,1.33,.06),(1.31,.50,1.20,.07)],3)
for i in range(9):
    box(0,.99-i*.022,1.74+i*.218,1-i*.027,.085,.13,10 if i%3 else 1)
for s in (-1,1):
    def folded(p,y,h,m,r=.0): wing([(s*x,z) for x,z in p],y,h,m,r)
    # Forward fine and long tapered spurs
    body(s*.57,[(-7.9,.042,-.03,.07,-s*.37),(-5.2,.18,.04,.19,s*.12),(-2.6,.22,.12,.29,s*.56),(-.3,.31,.09,.39,s*.98)],3)
    box(s*.70,.09,-5.1,.046,.07,2.15,5,s*.43)
    folded([(.66,-5.35),(1.42,-3.72),(3.43,-.82),(5.35,2.58),(5.34,3.1),(3.35,3.54),(1.38,3.9),(.8,1)],.05,.32,0,-.038)
    folded([(.70,-4.9),(1.42,-3.46),(3.49,-.46),(3.36,2.6),(1.12,2.93)],.26,.15,2,-.037)
    folded([(1.17,-3),(3.40,.14),(2.6,1.4),(1.40,.94)],.35,.055,1,-.032)
    folded([(3,-1.25),(3.8,.04),(5.93,3.20),(5.75,3.36),(4.82,3.20),(3.56,2.79)],.12,.15,2,-.04)
    folded([(3.52,-.19),(3.96,.54),(5.37,2.6),(5.03,2.55)],.21,.048,3,-.04)
    folded([(3.7,.7),(4.26,1.23),(5,2.46),(4.33,2.39)],.22,.045,0,-.04)
    folded([(4.54,1.56),(4.71,1.77),(4.97,2.25),(4.83,2.25)],.25,.026,5,-.04)
    folded([(1.02,-2.35),(2.05,-1.0),(2.06,3.66),(1.04,4.00)],.36,.27,4)
    for j in range(10):
        box(s*1.70,.515,-.98+.37*j,.69,.08,.245,10)
    # Double hulls, ventral runners and main propulsion nacelles.
    x=s*2.69
    body(x,[(-3.18,.11,.0,.10,-.64*s),(-1.78,.39,.13,.34,-.42*s),(.17,.72,.17,.52,-.12*s),(1.75,.86,.15,.64),(3.8,.83,.12,.65),(4.5,.70,.13,.54)],0,.62)
    body(x,[(-2.98,.12,.05,.13,-.57*s),(-1.48,.38,.32,.25,-.32*s),(.9,.66,.53,.27), (1.75,.64,.55,.24)],3,.53)
    body(x,[(1.82,.66,.52,.25),(2.04,.70,.56,.29),(3.21,.69,.53,.30),(3.99,.58,.50,.20)],2,.49)
    body(x,[(-1.44,.18,-.25,.14,-.37*s),(.2,.62,-.29,.25),(3.61,.69,-.28,.26),(4.14,.58,-.28,.17)],1)
    for j in range(6):
        box(x+s*.765,.11,.9+j*.52,.11,.42,.31,1)
        box(x+s*.829,.10,.96+j*.52,.025,.075,.24,8 if j%3 else 4)
    for j in range(2):
        box(x+(j-.5)*.48,.849,2.57,.22,.05,.99,0)
        for k in range(5): box(x+(j-.5)*.48,.88,2.2+.18*k,.19,.018,.056,1)
    box(x,.825,.94,.155,.018,1.32,5)
    box(x,.856,2.49,.13,.02,1.13,5)
    box(x-s*.47,.72,1.68,.05,.06,1.39,8)
    for j in range(4): box(x+s*.29,.80,.41+.254*j,.19,.052,.045,0)
    # Fins, navigation lights and foil at wing tips
    fin(3.17*s,.12,[(1.92,.61),(3.42,1.86),(3.99,1.84),(3.77,.52)],0)
    fin(3.17*s,.14,[(2.51,1.05),(3.46,1.83),(3.94,1.80),(3.75,1.56)],2)
    fin(3.17*s,.16,[(3.35,1.72),(3.52,1.84),(3.97,1.83),(3.88,1.71)],5)
    box(3.43*s,1.85,3.85,.096,.043,.18,11 if s==-1 else 12)
    fin(1.12*s,.12,[(1.55,.50),(2.87,1.18),(3.62,1.10),(3.81,.48)],1)
    fin(1.12*s,.142,[(2.7,1.08),(2.94,1.18),(3.35,1.141),(3.18,1.04)],3)
    body(s*5.39,[(1.49,.03,-.02,.05,-.43*s),(2.88,.2,.0,.17),(3.82,.13,.02,.115)],0)
    box(s*5.46,.13,3.1,.13,.11,.58,11 if s==-1 else 12)
    box(s*5.43,.02,3.84,.14,.09,.04,6)
    # Segmented deck and windows
    for j in range(7):
        z=-3.9+j*.98
        X=s*(.55+min(j,4)*.114)
        h=[.611,.718,.778,.83,.882,.844,.769][j]
        plate(X,h,z,.31+min(j,3)*.12,.91,3 if j in [0,1,4,5] else 2,.10*s if j<4 else -.03*s)
        if j>2:
            box(X,h+.078,z,.28,.028,.55,1)
            for l in range(3): box(X,h+.095,z-.21+.19*l,.18,.02,.036,4)
    for j in range(15):
        box(s*(.71+j*.05),-.03,-5.28+.309*j,.04,.054,.16,6 if j%4 else 7)
    for j in range(5):
        box(s*.58,1.11,.08+.237*j,.043,.05,.15,6)
        box(s*1.46,.57,1.51+.52*j,.091,.06,.20,7 if j in (1,3) else 6)
    for j in range(52):
        z=rng.uniform(-.55,3.55)
        X=rng.uniform(1.33,1.92)
        box(X*s,.56,z,rng.uniform(.04,.17),rng.uniform(.04,.16),rng.uniform(.05,.24),rng.choice([1,10,2,0]))
    for j in range(4):
        box(s*(.26+j*.075),1.25,.55+j*.14,.033,.65-j*.123,.045,0)
    box(s*.26,1.58,.55,.055,.052,.064,7)
# stepped ion engine housings
engines=[[-2.69,.106,4.58,.576],[2.69,.106,4.58,.576],[-.697,-.005,4.93,.515],[.697,-.005,4.93,.515],[0,.563,4.46,.21]]
for x,y,z,r in engines:
    for a,b,p,q,m in [(1.22,1.34,-1.8,-1.3,4),(1.38,1.25,-1.29,-.97,1),(1.24,1.24,-.97,-.59,4),(1.28,1.2,-.6,-.44,10),(1.18,1.07,-.45,-.13,1),(1.09,1.04,-.13,0,4),(.94,.91,0,.027,8),(.79,.765,.03,.056,9)]:
        drum(x,y,z+p*r,r*a,r*b,(q-p)*r,m,20)
    for j in range(12):
        t=j*pi/6
        box(x+cos(t)*r*1.145,y+sin(t)*r*1.145,z-.505*r,.175*r,.16*r,.73*r,2 if j%3==0 else 10)
for s in (-1,1):
    for j in range(3):
        box(s*1.68,.34-.18*j,4.04,.62,.121,.49,0)
        box(s*1.68,.34-.18*j,4.292,.39,.043,.025,6 if j!=1 else 4)
exec(compile((out/'fleet.py').read_text('utf-8-sig'),str(out/'fleet.py'),'exec'))
