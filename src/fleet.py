# The nine ship meshes are separate objects. Coordinates are in ship-local Three.js space.
fleet=[]
asset_dir=out/'ships'
asset_dir.mkdir(exist_ok=True)
def ports(engines):
    for x,y,z,r in engines:
        for a,b,p,q,m in [(1.28,1.4,-2.2,-1.38,4),(1.43,1.33,-1.38,-1.07,2),(1.32,1.28,-1.06,-.52,4),(1.31,1.26,-.65,-.5,8),(1.33,1.18,-.51,-.22,1),(1.17,1.04,-.22,0,4),(.96,.94,0,.025,8),(.75,.73,.025,.055,9)]:
            drum(x,y,z+p*r,r*a,r*b,(q-p)*r,m,16)
        for j in range(12):
            t=j*pi/6
            box(x+cos(t)*r*1.2,y+sin(t)*r*1.2,z-.72*r,.167*r,.17*r,.87*r,1 if j%3 else 3)
def finish(name,code,role,eye,engineSet,scale,accent=5):
    i=len(fleet)
    if i: ports(engineSet)
    mesh=bpy.data.meshes.new(code)
    mesh.from_pydata(vs,[],fs)
    for ma in mats:mesh.materials.append(ma)
    for f,m in zip(mesh.polygons,ms):f.material_index=accent if m==5 else m
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    mesh.update();mesh.calc_loop_triangles()
    ship=bpy.data.objects.new('%02d • %s / %s'%(i+1,name,role),mesh)
    bpy.context.collection.objects.link(ship)
    ship['thrusters_three_axes']=json.dumps(engineSet)
    ship['bridge_three_axes']=json.dumps(eye)
    bpy.ops.object.select_all(action='DESELECT')
    ship.select_set(True);bpy.context.view_layer.objects.active=ship
    # Export independent, unscaled assets at the local origin.
    bpy.ops.export_scene.gltf(filepath=str(asset_dir/('%02d-%s.glb'%(i+1,code))),export_format='GLB',
          use_selection=True,export_texcoords=False,export_normals=True,export_animations=False,
          export_cameras=False,export_extras=True,export_yup=True)
    ship.location=((i%3-1)*19,(1-i//3)*19,0)
    bank={};data=bytearray();indices=bytearray()
    for tri in mesh.loop_triangles:
        n=tri.normal
        for idx in tri.vertices:
            x,y,z=mesh.vertices[idx].co
            key=struct.pack('<hhhbbbB',round(x*3000),round(z*3000),round(-y*3000),round(n.x*126),round(n.z*126),round(-n.y*126),tri.material_index)
            if key not in bank:bank[key]=len(bank);data.extend(key)
            indices.extend(struct.pack('<H',bank[key]))
    enc=lambda a:base64.b64encode(a).decode()
    radius=math.ceil(max(v.co.length for v in mesh.vertices)*1000)/1000+.002
    fleet.append(dict(name=name,code=code,role=role,eye=eye,ports=engineSet,scale=scale,radius=radius,
                      vertices=enc(data),indices=enc(indices)))
    print('HULL',code,len(mesh.loop_triangles),radius,flush=True)
    vs.clear();ms.clear();fs.clear()
finish('惊蛰','Jingzhe','指挥舰',[0,1.18,-2.12],engines,1)
def bridge(x,y,z,size=1):
    S=size
    def cap(points,m):
        body(x,[(z+a*S,b*S,y+c*S,d*S) for a,b,c,d in points],m,.62)
    cap([(-1.9,.15,.01,.08),(-.42,.67,.2,.28),(.85,.63,.25,.32),(1.45,.43,.11,.16)],1)
    cap([(-1.21,.15,.31,.06),(-.32,.61,.5,.14),(.85,.54,.51,.11)],4)
    cap([(-1.,.28,.41,.043),(-.27,.62,.52,.041),(.82,.56,.52,.04)],8)
    cap([(-.71,.21,.57,.045),(-.15,.54,.686,.073),(.83,.54,.645,.09),(1.32,.32,.32,.12)],3)
    for j in range(4):box(x,y+(.718-.008*j)*S,z+(.18+.15*j)*S,.57*S,.067*S,.053*S,10)
    return [x,y+.56*S,z-.94*S]
def arcplate(cx,cy,cz,R,r,d,lo,hi,m,axis='z',segments=24):
    # Hollow curved armour, tiled in the radial direction.
    rings=[]
    for j in range(segments+1):
        a=lo+(hi-lo)*j/segments
        if axis=='z':
            rings.append([(cx+cos(a)*u,cy+sin(a)*u,cz+h) for u,h in [(r,d/2),(r,-d/2),(R,-d/2),(R,d/2)]])
        else:
            rings.append([(cx+cos(a)*u,cy+h,cz+sin(a)*u) for u,h in [(r,d/2),(r,-d/2),(R,-d/2),(R,d/2)]])
    tube(rings,m)
def panelrun(x,y,z,n,w,l,col=2,sl=0):
    for j in range(n):
        X=x+sl*(j+.5)/n;Z=z+l*(j+.5)/n
        plate(X,y,Z,w,.926*l/n,col if j%3 else 1,sl/n)
        box(X,y+.077,Z-.08,w*.58,.024,.05,10 if j%3 else 5,sl*.04/l)
        if w>.6:box(X+.25*w,y+.078,Z+.08,.07,.02,.09,7 if j%2 else 8)
def running(x,y,z,length,n=10,slant=0):
    box(x,y,z,.1,.14,length,4,slant)
    for j in range(n):
        u=(j+.5)/n-.5
        box(x+slant*u,y+.011,z+length*u,.116,.09,length*.52/n,6 if j%3 else 7)
def blade(s,p,y,h,m,k=0):
    wing([(s*x,z) for x,z in p],y,h,m,k)
def nav(x,y,z):
    box(x,y,z,.17,.11,.37,11 if x<0 else 12)
def paired(x,y,z,r):return [[-x,y,z,r],[x,y,z,r]]
# 02 Twin-hull tug. A negative-space bow, glazed transverse cabin and open aft gantry.
body(0,[(-3,1.8,.12,.18),(-1.5,2.5,.2,.53),(.6,2.54,.19,.47),(1.12,2.35,.13,.28)],0,.65)
box(0,.72,-.5,4.68,.15,1.13,2)
box(0,-.03,2.5,5,.4,.7,10)
eye=bridge(0,.7,-.99,1.28)
for s in [-1,1]:
    X=2.48*s
    body(X,[(-8.38,.21,0,.16,-s*.57),(-6.55,.73,0,.56,-s*.39),(-2,1.02,.05,.79),(.35,1.06,.05,.81),(4.72,1.01,.11,.94),(5.35,.94,0,.90)],0,.7)
    body(X,[(-8.04,.28,.16,.07,-s*.53),(-6.38,.63,.5,.14,-s*.38),(-2.08,.87,.78,.21),(-1.58,.83,.78,.15)],3)
    panelrun(X,.96,-1.41,6,1.53,5.97,2)
    body(X,[(-.08,.31,.97,.06),(2.1,.51,1.19,.32),(4.40,.52,1.2,.34),(5.12,.32,.88,.06)],5)
    running(X+1.02*s,.05,.49,7,14)
    box(X-.86*s,.37,2.98,.32,.27,3.72,1)
    running(X-.88*s,.556,2.97,3.24,8)
    fin(X+.67*s,.17,[(2.08,.69),(3.8,2.1),(4.72,2.17),(4.96,.69)],2)
    nav(X+.94*s,2.14,4.27)
    for j in range(7):box(.98*s,.27,1.28+j*.25,.31,.37,.103,1)
    box(s*1.1,.284,2.06,.29,.3,2.8,0)
    box(s*3.64,.09,2,.69,.72,3.03,1)
    for j in range(5):box(s*3.66,.54,1.11+j*.53,.71,.26,.37,10)
    box(s*1.19,.84,-.66,.37,.058,1.14,5)
box(0,.16,2.6,2.2,.18,.53,3)
finish('天枢','Tianshu','牵引舰',eye,paired(2.48,0,5.83,.797)+paired(3.8,.12,3.95,.328),.58,14)
# 03 Manta. Deeply swept, upswept, one continuous ceramic flying wing.
body(0,[(-5.67,.26,-.02,.18),(-3.48,1.55,.05,.51),(-.42,2.12,.03,.72),(2.25,1.67,.12,.65),(3.39,1.29,.04,.44)],1,.69)
eye=bridge(0,.643,-1.8,1.18)
for s in [-1,1]:
    blade(s,[(0,-5.67),(1.12,-4.75),(4.73,-2.24),(7.36,.19),(8.48,3.05),(7.88,2.98),(5.26,1.42),(2.6,2.27),(.39,3.24)],0,.52,0,.062)
    blade(s,[(.15,-5.34),(1.47,-4.25),(4.71,-2.06),(7.18,.27),(8.08,2.56),(5.10,.3),(2.8,.61),(.44,-2.42)],.34,.24,3,.062)
    blade(s,[(1.2,-3.8),(4.64,-1.53),(7.66,1.8),(6.7,1.1),(4.48,-1.02),(1.29,-3.25)],.48,.041,5,.062)
    blade(s,[(1.29,-2.99),(4.63,.09),(3.21,1.69),(1.78,1.96)],.39,.19,2,.062)
    for j in range(9):
        X=(2.49+j*.286)*s
        box(X,.50+.06*abs(X),.45-.01*j,.149,.18,1.97-j*.117,10,.36*s)
    fin(7.4*s,.135,[(.89,.47),(2.47,1.87),(3.57,2.14),(3.11,.56)],3)
    nav(7.68*s,2.09,3.48)
    panelrun(s*.88,.821,-.25,4,.59,2.67,3)
    body(2.69*s,[(-2,.24,.18,.19,-1.32*s),(.38,.71,.05,.47),(2.19,.6,.01,.48)],1)
    running(s*3.95,.85,-2.21,1.21,7,1.83*s)
box(0,.816,1.1,.59,.336,2.84,0)
for j in range(8):box(0,1, .04+.317*j,.54,.04,.132,2)
finish('天璇','Tianxuan','巡航舰',eye,[[0,0,3.99,.799]]+paired(2.69,0,2.76,.498),.53,15)
# 04 Cross-plane courier. A narrow centreline and four separate canted stabilisers.
body(0,[(-8.65,.08,0,.07),(-5.12,.54,.07,.44),(-2.8,1.19,.1,.78),(1.5,1.48,.05,1.0),(4.12,1.33,.0,.91)],0,.8)
body(0,[(-7.24,.14,.14,.18),(-3.53,.6,.45,.32),(-1,.62,.54,.38)],3)
eye=bridge(0,.79,-1.87,1.05)
for s in [-1,1]:
    for h in [-1,1]:
        k=h*.62
        blade(s,[(.43,-2.46),(2.46,-1.04),(5.58,2.77),(5.68,4.19),(3.58,3.61),(.84,2.7)],0,.33,10,k)
        blade(s,[(.88,-1.92),(2.48,-.69),(5.55,3.11),(3.39,2.56),(1.12,.62)],.24*h,.18,2,k)
        blade(s,[(2.78,.17),(3.26,.68),(4.63,2.76),(4.24,2.58)],.35*h,.046,5,k)
        body(5.25*s,[(.3,.087,h*3.12,.16),(2.55,.44,h*3.255,.43),(4.27,.44,h*3.255,.43)],1)
        box(5.25*s,3.69*h,3.07,.36,.06,1.96,5)
        nav(5.25*s,3.74*h,3.84)
    box(s*.91,.85,.37,.3,.46,4.94,2)
    running(s*.9,1.13,.53,3.75,9)
    for j in range(7):box(s*1.51,.1,-.24+j*.58,.32,.41,.37,1)
panelrun(0,1.09,-.48,6,1.29,4.18,2)
finish('天玑','Tianji','通信舰',eye,[[0,0,5.12,.91]]+paired(5.25,3.255,4.77,.365)+paired(5.25,-3.255,4.77,.365),.474,16)
# 05 Modular hauler, enclosed habitation deck and six separated freight blocks.
body(0,[(-6.56,1.49,.17,.74),(-5.21,2.15,.05,1.29),(-2.7,1.83,0,1.05),(3.52,1.95,0,1.09),(5.3,2.23,.1,1.14)],1,.52)
eye=bridge(0,1.33,-4.67,1.54)
box(0,1.15,.37,2.48,.4,6.39,10)
panelrun(0,1.39,-2.69,7,1.81,6.38)
for s in [-1,1]:
    running(1.96*s,.16,-4.61,2.58,10)
    for j in range(3):
        z=-2.65+2.79*j
        x=3.13*s
        box(x*.6,-.19,z,3.84,1.3,1.68,4)
        body(x,[(z-1.3,1.28,.07,.96),(z-1.14,1.51,.07,1.24),(z+1.14,1.51,.07,1.24),(z+1.3,1.32,.07,1.06)],5 if j!=1 else 2,.48)
        plate(x,1.34,z,2.28,1.76,10)
        for i in range(4):box(x,1.429,z-.52+.329*i,1.92,.08,.206,2 if i else 0)
        for v in [-1,1]:
            box(x,1.4,z+v,2.76,.22,.142,3)
            box(x+s*1.53,.03,z+v,.19,1.76,.16,1)
        running(x+s*1.553,.05,z,1.42,4)
    body(3.11*s,[(3.94,1.1,.03,.95),(4.55,1.41,.05,1.17),(5.58,1.18,.05,1.084)],0)
    plate(3.1*s,1.2,4.99,2.,1.,3)
    nav(4.1*s,1.29,5.29)
    box(s*1.25,1.5,.5,.28,.24,6.72,5)
    box(s*2.23,1.75,4.55,.14,1.92,.14,1)
    nav(s*2.23,2.76,4.55)
finish('天权','Tianquan','补给舰',eye,paired(3.05,0,6.21,.91)+paired(.89,.62,5.82,.53)+paired(.89,-.64,5.82,.53),.497,17)
# 06 Gravitational observatory. Circumferential rims, radial braces and open gaps.
body(0,[(-6.87,.189,0,.18),(-4,.74,.05,.63),(-1.5,.92,0,.74),(1.8,.73,0,.63),(4.95,1.13,.05,1.1)],0,.68)
eye=bridge(0,.683,-3.83)
for z in [-.77,.74]:
    arcplate(0,0,z,4.85,4.32,.49,.014,2*pi-.014,10,segments=64)
    for j in range(16):
        a=j*pi/8
        arcplate(0,0,z,5.1,4.61,.65,a+.019,a+.367,3 if j%4 else 5,segments=6)
        arcplate(0,0,z,4.58,4.3,.68,a+.026,a+.345,8,segments=5)
        if z>0:arcplate(0,0,0,4.96,4.39,1.42,a+.039,a+.123,1,segments=3)
for j in range(0,8,2):
    a=j*pi/4
    arcplate(0,0,0,4.53,.72,.63,a-.041,a+.041,2,segments=1)
    box(4.95*cos(a),4.95*sin(a),0,.4,.4,2.12,7)
for s in [-1,1]:
    body(4.44*s,[(-2.93,.11,0,.09),(-1.0,.41,0,.49),(1.6,.61,0,.63),(3.1,.61,0,.53)],2)
    nav(4.5*s,.62,2.31)
    running(4.77*s,.36,1.65,2.48,6)
    panelrun(s*.47,.9,1.11,4,.61,3.24,2)
finish('玉衡','Yuheng','测量舰',eye,[[0,.05,5.52,.845]]+paired(4.44,0,3.69,.455),.426,16)
# 07 Tall light collector. Offset split solar vanes and a transverse drive beam.
body(0,[(-5.84,.14,.03,.13),(-3.35,.86,.09,.58),(.61,1.28,-.03,1.06),(4.17,.87,0,.78)],2)
eye=bridge(0,.846,-2.46)
for s in [-1,1]:
    X=s*1.19
    for h in [-1,1]:
        fin(X,.26,[(z,h*y) for z,y in [(-2.17,.46),(.74,6.71),(1.07,7.01),(1.38,6.76),(3.55,.36)]],0)
        fin(X,.281,[(z,h*y) for z,y in [(-1.66,.79),(.79,6.26),(1.16,6.18),(2.89,.79)]],5)
        for j in range(9):
            y=(j*.56+.97)
            lo=-1.76+(y-.9)*.446
            hi=2.83-(y-.9)*.33
            fin(X,.298,[(lo,h*y),(lo+.19,h*(y+.39)),(hi-.12,h*(y+.39)),(hi,h*y)],10 if j%4 else 1)
            box(X+.14*s*h*y,h*y,hi+.3,.38,.055,.13,6)
        nav(X+.14*s*h*6.85,h*6.85,1.05)
    body(3.51*s,[(-2.52,.11,.03,.21),(.9,.67,0,.61),(3.58,.814,.06,.86),(4.12,.739,.05,.695)],1)
    blade(s,[(.61,-2.6),(3.64,.29),(3.61,3.58),(.57,2.3)],0,.63,2)
    panelrun(3.51*s,.91,1.56,4,1,2.36,3)
    running(3.97*s,.66,2.97,1.69,7)
panelrun(0,.99,-.6,5,.87,4.42,1)
finish('开阳','Kaiyang','采能舰',eye,paired(3.51,.05,4.76,.622)+[[0,0,4.65,.513]],.437,17)
# 08 Long-distance scout. Stacked engines inside an elongated central hull, forward canards.
body(0,[(-9.65,.088,.1,.15),(-7.1,.38,0,.41),(-4.2,.72,.05,.71),(.8,1.36,.13,1.35),(4.75,1.18,.22,1.52)],1,.53)
body(0,[(-9.14,.1,.24,.08),(-5.3,.38,.64,.17),(-1.24,.77,1.01,.33),(1.71,.64,1.32,.22)],3)
eye=bridge(0,1.21,-1.63,.94)
fin(.0,.29,[(-.15,1.02),(2.68,3.24),(4.65,3.45),(4.21,1.01)],0)
fin(0,.31,[(.72,1.53),(2.75,3.18),(4.26,3.37),(3.59,2.3)],5)
box(.467,3.38,4.1,.24,.11,.58,7)
for s in [-1,1]:
    blade(s,[(.52,-6.51),(2.36,-3.67),(2.64,-2.75),(.57,-3.7)],.0,.18,2)
    blade(s,[(.79,-.91),(4.03,-2.13),(5.86,-3.76),(5.6,-1.32),(3.7,2.13),(.89,3.99)],0,.39,0,-.137)
    blade(s,[(1.16,-.68),(4.17,-1.92),(5.52,-3.12),(5.24,-1.4),(3.4,1.91),(1.07,2.96)],.25,.15,2,-.137)
    blade(s,[(1.09,-.34),(5.61,-2.92),(4.59,-1.45),(1.37,.21)],.34,.05,5,-.137)
    body(3.36*s,[(-2.31,.11,-.41,.09),(.29,.57,-.31,.49),(2.72,.5,-.23,.46)],1)
    nav(5.72*s,-.65,-3.34)
    running(s*.97,.47,-.63,5.89,14,.52*s)
    panelrun(s*.86,1.42,1.02,5,.55,3.34)
finish('摇光','Yaoguang','侦察舰',eye,[[0,.99,5.3,.653],[0,-.63,5.3,.653]]+paired(3.36,-.23,3.19,.387),.379,14)
# 09 Crescent navigation ship. In-plane arced wings and guide fins, cockpit on the crossbar.
body(0,[(-4.57,.32,.12,.24),(-2.07,1.22,.26,.48),(1.45,1.52,.25,.72),(3.72,2.34,.12,.76),(5.94,1.66,.13,.61)],2,.62)
eye=bridge(0,.73,-1.84,1.1)
arcplate(0,0,-1.38,7.15,4.82,.62,-.59,pi+.59,0,'y',66)
for j in range(19):
    a=-.59+j*(pi+1.18)/19;b=a+(pi+1.18)/19
    arcplate(0,.31,-1.38,7.04,5.42,.26,a+.007,b-.007,3 if j%4!=1 else 5,'y',6)
    arcplate(0,.0,-1.38,5.19,4.69,.81,a+.021,b-.021,10,'y',6)
    arcplate(0,.0,-1.38,4.93,4.8,.849,a+.04,b-.04,8,'y',6)
    arcplate(0,.472,-1.38,6.66,6.378,.08,a+.028,b-.028,1,'y',4)
for s in [-1,1]:
    body(s*5.59,[(-7.42,.07,.16,.19,-s*.84),(-5.13,.4,.03,.47,-s*.35),(-3.4,.65,.16,.57,s*.21),(-2.07,.59,0,.36,s*.13)],3)
    nav(s*5.11,.57,-5.87)
    body(s*3.59,[(1.02,.087,.02,.16),(2.79,.71,.32,.63),(5.12,.79,.15,.718)],0)
    panelrun(3.58*s,.95,2.64,4,.96,2.19)
    fin(3.66*s,.12,[(2.94,.61),(4.54,1.79),(4.86,1.76),(4.77,.45)],5)
    running(s*1.28,.92,2.49,2.92,8)
    plate(.61*s,.99,1.41,.81,3.1,1)
    for j in range(6):box(s*.61,1.14, .31+.41*j,.71,.124,.185,3)
finish('望舒','Wangshu','领航舰',eye,paired(3.59,.09,5.61,.544)+paired(.84,.17,6.4,.552),.355,18)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=bpy.context.scene.objects[0]
bpy.context.view_layer.objects.active.select_set(True)
for screen in bpy.data.screens:
    for view in screen.areas:
        if view.type=='FILE_BROWSER':
            space=view.spaces.active
            if space.params:
                # Blender stores a fixed-size directory buffer. Clear the former
                # absolute directory before assigning the project-relative root.
                space.params.directory=b' ' * len(space.params.directory)
                space.params.directory=b'//'
        if view.type=='VIEW_3D':
            view.spaces.active.region_3d.view_distance=58
            view.spaces.active.shading.color_type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fleet.blend'),compress=True)
(out/'mesh.js').write_text('const fleetModels='+json.dumps(fleet,ensure_ascii=False,separators=(',',':'))+', paints='+json.dumps(cols)+';\n',encoding='utf8')
print('FLEET',[(u['code'],len(u['indices'])//8) for u in fleet])
