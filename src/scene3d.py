# blender -b -P src/scene3d.py -- <shot> <outdir> [samples] [scale%] [frame,frame...|/step]
# shots: intro chrome through blue solid end
import bpy, sys, re, math, os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]
shot,out=a[0],a[1]; samples=int(a[2]) if len(a)>2 else 64; pct=int(a[3]) if len(a)>3 else 100
step=int(a[4][1:]) if len(a)>4 and a[4][0]=='/' else 1
only=[int(x) for x in a[4].split(',')] if len(a)>4 and a[4][0]!='/' else None
here=os.path.dirname(os.path.abspath(__file__))
paths=re.findall(r'<path[^>]*? d="([^"]+)"',open(here+'/logo.svg').read())
WORD,MARK=paths
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
FPS=60
BLUE=(0.027,0.107,1.0)  # #2E5CFF linear

def parse(d):
    subs=[];cur=None
    for c,args in re.findall(r'([MLHVCZ])([^MLHVCZ]*)',d):
        n=[float(x) for x in re.findall(r'-?\d*\.?\d+',args)]
        if c=='M': cur=[[(n[0],n[1]),None,None]];subs.append(cur);p=(n[0],n[1])
        elif c=='C':
            for i in range(0,len(n),6):
                cur[-1][2]=(n[i],n[i+1]);p=(n[i+4],n[i+5]);cur.append([p,(n[i+2],n[i+3]),None])
        elif c in'LHV':
            step={'L':2,'H':1,'V':1}[c]
            for i in range(0,len(n),step):
                p=(n[i],n[i+1]) if c=='L' else (n[i],p[1]) if c=='H' else (p[0],n[i]);cur.append([p,None,None])
    for s in subs:
        if math.dist(s[0][0],s[-1][0])<1e-3 and len(s)>1: s[0][1]=s[-1][1];s.pop()
    return subs

def curve(name,d,cx,cy,k,extrude,bevel,res=3):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH'
    straight='C' not in d and bevel>0  # curve bevels spike on sharp corners: bevel the mesh instead
    cu.resolution_u=24;cu.extrude=extrude+(bevel if straight else 0)
    if not straight: cu.bevel_depth=bevel;cu.bevel_resolution=res;cu.offset=-bevel
    f=lambda p:Vector(((p[0]-cx)*k,-(p[1]-cy)*k,0))
    for s in parse(d):
        sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(s)-1);sp.use_cyclic_u=True
        for b,(p,l,r) in zip(sp.bezier_points,s):
            b.handle_left_type=b.handle_right_type='FREE'
            b.co=f(p);b.handle_left=f(l or p);b.handle_right=f(r or p)
    o=bpy.data.objects.new(name,cu);S.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object
    m=o.modifiers.new('w','WELD');m.merge_threshold=1e-4
    if straight:
        m=o.modifiers.new('d','DECIMATE');m.decimate_type='DISSOLVE';m.angle_limit=math.radians(1)
        m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=res+1;m.limit_method='ANGLE';m.angle_limit=math.radians(20);m.use_clamp_overlap=False
    o.select_set(False);return o

def mat(name,**kw):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    return m

def glass(tint=(0.62,0.74,1.0)):
    # three IORs, one per colour channel: real dispersion
    m=bpy.data.materials.new('glass');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial');add=None
    for i,ior in enumerate((1.44,1.475,1.52)):
        g=nt.nodes.new('ShaderNodeBsdfGlass');c=[0,0,0,1];c[i]=tint[i];g.inputs['Color'].default_value=c
        g.inputs['IOR'].default_value=ior;g.inputs['Roughness'].default_value=0
        if add is None: add=g
        else:
            n=nt.nodes.new('ShaderNodeAddShader');nt.links.new(add.outputs[0],n.inputs[0]);nt.links.new(g.outputs[0],n.inputs[1]);add=n
    nt.links.new(add.outputs[0],o.inputs['Surface']);return m

def world(bg,env=(0.0,0.004,0.02),edge=None):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;N=nt.nodes;L=nt.links;N.clear()
    out=N.new('ShaderNodeOutputWorld');mix=N.new('ShaderNodeMixShader');lp=N.new('ShaderNodeLightPath')
    e=N.new('ShaderNodeBackground');e.inputs[0].default_value=(*env,1)
    c=N.new('ShaderNodeBackground');c.inputs[0].default_value=(*bg,1)
    if edge:
        tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeVectorMath');mp.operation='DISTANCE';mp.inputs[1].default_value=(.5,.5,0)
        r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE';r.color_ramp.elements[0].color=(*bg,1);r.color_ramp.elements[1].color=(*edge,1);r.color_ramp.elements[1].position=.72
        L.new(tc.outputs['Window'],mp.inputs[0]);L.new(mp.outputs['Value'],r.inputs[0]);L.new(r.outputs[0],c.inputs[0])
    L.new(lp.outputs['Is Camera Ray'],mix.inputs[0]);L.new(e.outputs[0],mix.inputs[1]);L.new(c.outputs[0],mix.inputs[2]);L.new(mix.outputs[0],out.inputs[0])

def panel(loc,size,power,col=(1,1,1)):
    # emissive card, visible only in reflections/refractions
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);o=bpy.context.object;o.scale=(size[0],size[1],1)
    o.rotation_euler=(-Vector(loc)).to_track_quat('Z','Y').to_euler()
    m=bpy.data.materials.new('p');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=power
    u=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],u.inputs[0]);o.data.materials.append(m);o.visible_camera=False;return o

def studio(p=1.0,accent=BLUE):
    panel((-5,3.5,4),(2.2,5),9*p);panel((5.5,1.5,3),(.7,6),14*p);panel((0,7,0),(7,1.6),7*p)
    panel((3,-5.5,3),(6,.8),6*p,(.35,.5,1));panel((-6,-1,-3),(2,6),8*p,accent);panel((5,2,-5),(3,4),7*p,(.55,.7,1));panel((0,0,9),(1.1,3),2.0*p)
    panel((0,-3,-8),(9,1.2),6*p)

def camera(px_per_unit,k,D=9.0):
    # frame so that 1 logo unit == px_per_unit pixels on the z=0 plane
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o
    o.location=(0,0,D);c.sensor_width=36;c.lens=36*D/(1920/px_per_unit*k);return o

K=.02
outc=lambda x:1-(1-min(max(x,0),1))**4
io=lambda x:(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(min(max(x,0),1))
def key(o,f,**kw):
    for p,v in kw.items(): setattr(o,p,v);o.keyframe_insert(p,frame=f)
def anim(o,n,fn):
    for f in range(-1,n+2): key(o,f,**fn(f/FPS))
rad=math.radians
mark=curve('mark',MARK,68.07,84,K,.30 if shot!='chrome' else .22,.075,2 if shot in('intro','through','blue','end') else 8)
mark.rotation_mode='XYZ'
if shot in('intro','through','blue','end'):
    for p in mark.data.polygons:p.use_smooth=False
else:
    bpy.context.view_layer.objects.active=mark;mark.select_set(True);bpy.ops.object.shade_auto_smooth(angle=rad(35))
view='AgX'
if shot=='intro':
    N_=60;world((0,0,0),(.03,.07,.26));studio(2.4);mark.data.materials.append(glass());camera(1.9,K)
    def fn(t):
        s=(.75+.25*outc(t/.5))*(1-.96*io((t-.72)/.28));return dict(rotation_euler=(rad(14-10*t),rad(-75+165*io(t*.9)-10),rad(-6+6*t)),scale=(s,)*3)
    anim(mark,N_,fn)
elif shot=='chrome':
    N_=60;world((0,0,0),(.07,.09,.17));studio(1.5);panel((-2.5,2,8),(3,1.6),1.1,(.75,.85,1));panel((2.6,-1.5,8),(1.2,5),.9);mark.data.materials.append(mat('chrome',Base_Color=(.86,.89,1,1),Metallic=1,Roughness=.045));camera(2.6,K)
    anim(mark,N_,lambda t:dict(rotation_euler=(rad(16*math.sin(math.pi*min(t/.95,1))),rad(360*io(t/.95)),0),scale=(1+.12*math.sin(math.pi*min(t,1)),)*3))
elif shot=='through':
    N_=90;world((0,0,0));studio(.9);mark.data.materials.append(glass((.8,.88,1)));camera(2.35,K)
    w=curve('word',WORD,549.5,97,K,.001,0,0);w.location=(0,0,-1.15)
    m=bpy.data.materials.new('w');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');e.inputs[1].default_value=1;u=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],u.inputs[0]);w.data.materials.clear();w.data.materials.append(m)
    def fn(t):
        q=t/1.5;x=-9.4+18.8*(q*.45+.55*io(q));return dict(location=(x,.1*math.sin(t*4),.35),rotation_euler=(rad(10*math.sin(t*3)),rad(-70+215*q),rad(5*math.sin(t*2))),scale=(1.25,)*3)
    anim(mark,N_,fn);view='Standard'
elif shot=='blue':
    N_=30;world(BLUE,(.03,.10,.75));studio(.8,(1,1,1));mark.data.materials.append(glass((.93,.96,1)));camera(2.5,K);view='Standard'
    anim(mark,N_,lambda t:dict(rotation_euler=(rad(14),rad(-55+100*t),rad(-5)),scale=(.86+.14*outc(t/.35),)*3))
elif shot=='solid':
    N_=30;world((.0015,.002,.006),(.004,.008,.03));studio(1.0,(.4,.55,1));mark.data.materials.append(mat('plastic',Base_Color=(.03,.13,1,1),Roughness=.22,Coat_Weight=1.0,Coat_Roughness=.03));camera(4.1,K);view='Standard'
    anim(mark,N_,lambda t:dict(rotation_euler=(rad(-14+8*t),rad(48-62*t),rad(5)),scale=(1.0+.10*t,)*3))
elif shot=='end':
    N_=60;world((.035,.13,1.0),(.03,.10,.75),(.004,.018,.22));studio(.8,(1,1,1));mark.data.materials.append(glass((.93,.96,1)));camera(2.6,K);view='Standard'
    anim(mark,N_,lambda t:dict(rotation_euler=(rad(12*(1-io(t))),rad(-200+200*io(t/.97)),0),scale=((.6+.4*outc(t/.4)),)*3))
S.view_settings.view_transform=view
if view=='AgX':S.view_settings.look='AgX - Punchy'
S.render.engine='CYCLES';cy=S.cycles
p=bpy.context.preferences.addons['cycles'].preferences;gpu=False
for kind in ('METAL','OPTIX','CUDA','HIP','ONEAPI'):  # first GPU backend that works, else CPU
    try:p.compute_device_type=kind
    except TypeError:continue
    p.get_devices()
    if any(d.type==kind for d in p.devices):
        gpu=True
        for d in p.devices:d.use=d.type==kind
        break
cy.device='GPU' if gpu else 'CPU';cy.samples=samples;cy.use_denoising=True;cy.max_bounces=14;cy.transmission_bounces=12;cy.glossy_bounces=6;cy.caustics_refractive=True;cy.sample_clamp_indirect=6
S.render.use_motion_blur=True;S.render.motion_blur_shutter=.5
S.render.resolution_x=1920;S.render.resolution_y=1080;S.render.resolution_percentage=pct;S.render.fps=FPS
cy.denoising_use_gpu=gpu
bw,bh={'intro':(560,560),'chrome':(660,700),'blue':(680,720),'solid':(1240,1080),'end':(700,740)}.get(shot,(1920,1080))
if shot!='through':
    S.render.film_transparent=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
    S.render.use_border=True;S.render.use_crop_to_border=False
    S.render.border_min_x=.5-bw/3840;S.render.border_max_x=.5+bw/3840;S.render.border_min_y=.5-bh/2160;S.render.border_max_y=.5+bh/2160
S.render.use_persistent_data=True;S.render.image_settings.file_format='PNG';S.render.image_settings.compression=15
os.makedirs(out,exist_ok=True)
for f in (only or range(0,N_,step)):
    S.frame_set(f);S.render.filepath=os.path.join(os.path.abspath(out),f'{shot}_{f:04d}.png');bpy.ops.render.render(write_still=True)
