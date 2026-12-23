from kit import *  # studio, materials and modelling helpers
D=math.radians;U=(math.pi/2,0,0)
W='#f7fbff';NAVY='#233a66'
def white():return mat(W,.3,0,.5,.1)
# --- shifts -------------------------------------------------------------
def sun(k=1,rays=10):
    g=mat('#ffb52e',.24,0,.9,.2,.22,ecol='#ff9d1f');h=mat('#ff8a1f',.26,0,.8,.15,.12)
    o=[ball(.58,(0,0,0),g,(1,.8,1))]
    for i in range(rays):
        a=2*math.pi*i/rays;L=.21 if i%2 else .27
        r=box((.17,.22,L*1.25),(math.sin(a)*(.76+L*.32),0,math.cos(a)*(.76+L*.32)),h,.08,(0,a,0));o.append(r)
    return group(o,(0,0,D(-24)),scale=k)
def sunset():
    g=mat('#ff9a3c',.24,0,.9,.2,.3,ecol='#ff6a1f');h=mat('#ff6d3a',.26);b=mat('#3f7bd9',.2,0,.9);c=mat('#8fd0ff',.22,0,.8)
    o=[puff(arc(0,0,.62,0,180,40),.5,g,(0,0,-.12))]
    for i in range(5):
        a=D(-72+36*i);o.append(box((.16,.2,.25),(math.sin(a)*.9,0,-.12+math.cos(a)*.9),h,.075,(0,a,0)))
    for j,(w,z,mm) in enumerate(((1.9,-.33,b),(1.45,-.58,c),(.95,-.8,b))):o.append(box((w,.34,.17),(0,0,z),mm,.08))
    return group(o,(0,0,D(-22)))
def crescent(R=.92,cut=.50,r2=.74):
    # Exact circle intersections keep the horns closed.
    x=(R*R-r2*r2+cut*cut)/(2*cut);y=math.sqrt(R*R-x*x);a=math.degrees(math.atan2(y,x));b=math.degrees(math.atan2(y,x-cut))
    return arc(0,0,R,a,360-a,64)+arc(cut,0,r2,360-b,b,48)[1:-1]
def moon():
    m=mat('#b9a4ff',.28,0,.8,.2,.10,ecol='#8f74ff');y=mat('#ffe08a',.22,0,.9,0,.45,ecol='#ffc94a')
    return group([puff(crescent(),.56,m,(-.05,0,0),.026,9),puff(star(5,.34,.17),.2,y,(.42,-.1,.2),.018,5),puff(star(5,.17,.085),.13,y,(.72,-.02,-.22),.012,4)],(0,D(-20),D(-16)))
def mug():
    b=mat('#5fb4f2',.22,0,.95);w=white();c=mat('#7a4a2b',.35,0,.6)
    o=[cyl(.62,1.02,(-.1,0,-.2),b,.12),cyl(.52,.05,(-.1,0,.315),c,.02),tor(.565,.06,(-.1,0,.31),b),tor(.31,.095,(.62,0,-.18),b,U)]
    for x,s in ((-.32,1),(.02,-1)):o.append(tube([(x,0,.55),(x+.09*s,0,.68),(x-.07*s,0,.83),(x+.04*s,0,.98)],.052,w,taper=[.9,1,.9,.5]))
    o.append(puff([(p[0]*.028,p[1]*.028) for p in [(16*math.sin(t)**3,13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)) for t in [2*math.pi*i/48 for i in range(48)]]],.1,w,(-.1,-.62,-.2),.018,4))
    return group(o,(0,0,D(-20)),(0,0,-.05))
# --- agenda -------------------------------------------------------------
def bubble(w,h,m,loc,tail=1,d=.3):
    p=rrect(w,h,min(w,h)*.38,10);t=[(-tail*w*.30,-h*.42),(-tail*w*.42,-h*.78),(-tail*w*.02,-h*.45)]
    o=join([tomesh(ext(p,d,None,bevel=0,rot=(0,0,0))),tomesh(ext(t,d*.9,None,bevel=0,rot=(0,0,0)))]);o.rotation_euler=U;o.location=loc;return clay(o,m,.026,6)
def meeting():
    v=mat('#8f7bff',.22,0,.9);c=mat('#c9f1ff',.24,0,.8);d=mat(NAVY,.3);w=white()
    return group([bubble(1.25,.86,c,(.3,.22,.3),-1),bubble(1.4,.95,v,(-.2,-.2,-.2),1)]+[ball(.095,(-.2+x,-.4,-.2),w,(1,.6,1)) for x in (-.34,0,.34)],(0,0,D(-16)),(0,0,.06))
def heartpts(k=.066,dy=.1):
    return [(k*16*math.sin(t)**3,k*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))+dy) for t in [2*math.pi*i/90 for i in range(90)]]
def cross(a,b):return [(a,b),(-a,b),(-a,a),(-b,a),(-b,-a),(-a,-a),(-a,-b),(a,-b),(a,-a),(b,-a),(b,a),(a,a)]
def health():return group([puff(heartpts(),.62,mat('#ff3f5c',.2,0,.95,.2),vox=.03,it=14),puff(cross(.14,.4),.18,white(),(0,-.34,.04),.02,4)],(0,0,D(-20)))
def love():return group([puff(heartpts(.055,.1),.6,mat('#ff5c93',.2,0,.95,.2),(-.16,0,-.02),.03,14),puff(heartpts(.028,.05),.36,mat('#ffb3cf',.2,0,.95,.2),(.68,-.2,.55),.02,9)],(0,0,D(-20)))
def coin(rot=-26):
    g=mat('#ffc53a',.2,.35,.9);e=mat('#ffe49a',.2,.2,.8);w=mat('#fff6d8',.25,.05,.6)
    return group([cyl(.88,.28,(0,0,0),g,.08,U),tor(.71,.06,(0,-.14,0),e,U),text('$',1.12,.12,w,(0,-.17,-.02))],(0,0,D(rot)))
def pay():
    g=mat('#ffc53a',.2,.35,.9);e=mat('#ffe49a',.2,.2,.8);w=mat('#fff6d8',.25,.05,.6);o=[]
    for i,(x,y) in enumerate(((.0,.1),(.05,.06),(-.03,.1))):
        z=-.82+i*.2;o+=[cyl(.72,.17,(.1+x,.2+y,z),g,.05),tor(.60,.035,(.1+x,.2+y,z+.085),e)]
    o.append(group([cyl(.62,.2,(0,0,0),g,.06,U),tor(.49,.045,(0,-.1,0),e,U),text('$',.8,.1,w,(0,-.12,-.01))],(D(-8),0,D(-20)),(-.12,-.32,.22)))
    return group(o,(0,0,0),(0,0,.02))
def trophy():
    g=mat('#ffb92e',.18,.4,.95);b=mat('#5b3fb8',.3);w=mat('#fff3c9',.25)
    cup=ball(.56,(0,0,.32),g,(1,1,1.15));k=box((2,2,1),(0,0,1.02));mo=cup.modifiers.new('x','BOOLEAN');mo.object=k;mo.operation='DIFFERENCE';k.hide_render=True;k.hide_viewport=False
    o=[cup,k,tor(.555,.055,(0,0,.52),g),cyl(.1,.36,(0,0,-.42),g,.03),cyl(.32,.1,(0,0,-.58),g,.04),box((.82,.62,.28),(0,0,-.78),b,.08),puff(star(5,.24,.12),.1,w,(0,-.55,.2),.016,4)]
    for s in (-1,1):o.append(tube([(s*.5,0,.44),(s*.86,0,.42),(s*.80,0,.02),(s*.34,0,-.08)],.07,g))
    return group(o,(0,0,D(-18)),(0,0,.12))
def leafpoly(L=.95,w=.2,n=24):
    up=[(L*i/n,w*math.sin(math.pi*(i/n)**.75)) for i in range(n+1)];return up+[(x,-y) for x,y in reversed(up[1:-1])]
def annual():
    s=mat('#ffd98f',.5);t=mat('#a8703f',.45,0,.3);g=mat('#2ccf86',.26,0,.8);g2=mat('#12a76c',.26,0,.8);b=mat('#46b8ff',.12,0,1)
    o=[cyl(1.02,.16,(0,0,-.86),b,.07),ball(.66,(0,0,-.86),s,(1.05,1.05,.42))]
    P=[(.05,0,-.62),(-.06,0,-.2),(-.02,0,.2),(.12,0,.5)];o.append(tube(P,.1,t,taper=[1.2,1,.85,.75]))
    for i,a in enumerate((8,62,118,176,232,300)):
        L=tomesh(ext(leafpoly(.92,.19),.07,None,bevel=0,rot=(0,0,0)));sd=L.modifiers.new('d','SIMPLE_DEFORM');sd.deform_method='BEND';sd.deform_axis='Y';sd.angle=D(62)
        clay(L,g if i%2 else g2,.026,4);L.rotation_euler=(0,D(-22),D(a));L.location=(.12,0,.52);o.append(L)
    o+=[ball(.11,(.02,-.12,.42),mat('#8a5130',.35)),ball(.1,(.24,-.1,.4),mat('#8a5130',.35))]
    return group(o,(0,0,D(-10)),(0,0,.06),.96)
def sick():
    r=mat('#ff5470',.18,0,1);w=mat('#fdfdff',.2,0,.9)
    a=join([cyl(.4,.7,(0,0,.35),None,0),ball(.4,(0,0,.7))]);b=join([cyl(.4,.7,(0,0,-.35),None,0),ball(.4,(0,0,-.7))]);fin(a,r);fin(b,w)
    return group([a,b,tor(.4,.022,(0,0,0),mat('#ffd7de',.3))],(0,D(44),D(-14)),scale=.92)
def personal():
    w=mat('#fff3e2',.35);r=mat('#ff7a45',.26,0,.8);d=mat('#3f7bd9',.25,0,.8);y=mat('#ffe08a',.2,0,.8,0,.6)
    roof=puff([(-1.02,.0),(0,.86),(1.02,.0),(.86,-.14),(0,.6),(-.86,-.14)],1.15,r,(0,0,.14),.03,4)
    return group([puff([(-.7,-.86),(.7,-.86),(.7,.1),(0,.7),(-.7,.1)],.95,w,(0,0,0),.03,3),roof,box((.36,.12,.62),(-.24,-.47,-.55),d,.05),box((.34,.1,.32),(.32,-.47,-.3),y,.04),box((.2,.3,.5),(.5,.1,.62),r,.04)],(0,0,D(-26)),(0,0,.02),.95)
def clock():
    b=mat('#3f8cff',.2,0,.95);w=white();n=mat(NAVY,.3);r=mat('#ff8a3d',.25)
    o=[cyl(.86,.34,(0,0,0),b,.1,U),cyl(.68,.08,(0,-.16,0),w,.03,U),box((.1,.07,.42),(0,-.22,.17),n,.03),box((.34,.07,.1),(.14,-.22,-.02),r,.03),ball(.08,(0,-.23,0),n)]
    for a in range(0,360,90):o.append(box((.07,.05,.13),(math.sin(D(a))*.53,-.2,math.cos(D(a))*.53),n,.02,(0,D(a),0)))
    return o
def noot():
    o=clock();r=mat('#ff4d5e',.2,0,.95)
    o.append(group([cyl(.42,.26,(0,0,0),r,.08,U),box((.5,.1,.15),(0,-.15,0),white(),.05)],loc=(.56,-.34,-.52)))
    return group(o,(0,0,D(-18)),(-.06,0,.06),.95)
def calbody(top='#ff6b5e'):
    w=white();t=mat(top,.24,0,.9);s=mat('#d5e2f3',.25,.2)
    o=[box((1.56,.34,1.5),(0,0,-.08),w,.16),box((1.58,.37,.46),(0,0,.52),t,.14)]
    for x in (-.42,.42):o.append(cyl(.075,.42,(x,-.02,.8),s,.04))
    return o
def leave():
    o=calbody('#ff7a5c');r=mat('#ff7a5c',.24,0,.9);o.append(box((.72,.12,.2),(0,-.19,-.24),r,.06));return group(o,(0,0,D(-22)),(0,0,-.02))
def cal():
    o=calbody('#4da3ff');b=mat('#4da3ff',.26);y=mat('#ffb52e',.24,0,.9)
    for i in range(3):
        for j in range(2):o.append(box((.27,.1,.25),(-.43+.43*i,-.18,-.02-.42*j),y if (i,j)==(1,1) else b,.05))
    return group(o,(0,0,D(-22)),(0,0,-.02))
def lunar():
    o=calbody('#8f6bff');o.append(puff(crescent(.42,.22,.35),.12,mat('#ffb52e',.22,0,.9),(-.03,-.2,-.22),.018,4));return group(o,(0,0,D(-22)),(0,0,-.02))
def book():
    b=mat('#2f86ff',.24,0,.9);p=mat('#fff6e3',.5);y=mat('#ffd05a',.22,0,.9)
    return group([box((1.3,.12,1.7),(0,-.2,0),b,.06),box((1.3,.12,1.7),(0,.24,0),b,.06),box((.14,.52,1.7),(-.62,.02,0),b,.06),box((1.2,.36,1.56),(.02,.02,0),p,.04),box((.72,.06,.16),(.08,-.27,.42),y,.03),box((.5,.06,.12),(-.02,-.27,.14),y,.03),box((.2,.08,.62),(.36,.0,-.72),mat('#ff5470',.3),.02)],(D(-8),D(10),D(-32)),(0,0,.04),.92)
def trip():
    b=mat('#ff8f3d',.24,0,.9);d=mat('#9b4a18',.3);s=mat('#ffe3b8',.25,.2);w=mat(NAVY,.3)
    o=[box((1.6,.56,1.12),(0,0,-.16),b,.18),box((.17,.6,1.13),(-.48,0,-.16),d,.05),box((.17,.6,1.13),(.48,0,-.16),d,.05),tube([(-.32,0,.38),(-.30,0,.66),(.30,0,.66),(.32,0,.38)],.07,w),box((.3,.1,.2),(0,-.3,.06),s,.05)]
    return group(o,(0,0,D(-24)),(0,0,.02))
def typhoon():
    a=mat('#35d6c8',.2,0,.95);b=mat('#d8fff9',.25,0,.8);o=[]
    def arm(a0,m,y):
        P=[];T=[]
        for i in range(18):
            t=i/17;r=.30+.66*t;an=D(a0-210*t);P.append((r*math.cos(an),y,r*math.sin(an)));T.append(1.25-1.05*t)
        return tube(P,.19,m,taper=T,kind='POLY')
    o=[arm(90,a,0),arm(270,a,0),arm(0,b,.06),arm(180,b,.06),tor(.3,.16,(0,0,0),a,U)]
    return group(o,(0,0,D(-18)))
def note():
    y=mat('#ffd84f',.42,0,.3);f=mat('#ffeaa0',.42,0,.3);r=mat('#ff4d5e',.18,0,1);n=mat('#b98a1c',.4)
    p=[(-.8,-.8),(.38,-.8),(.8,-.38),(.8,.8),(-.8,.8)]
    o=[puff(p,.16,y,(0,0,-.06),.026,3),puff([(.38,-.8),(.8,-.38),(.40,-.40)],.12,f,(0,-.08,-.06),.02,3)]
    for i,w in enumerate((1.0,.8,.5)):o.append(box((w,.05,.1),(-.5+w/2,-.1,.24-.28*i),n,.02))
    o+=[ball(.2,(0,-.34,.66),r),cyl(.09,.24,(0,-.18,.62),r,.02,(D(70),0,0))]
    return group(o,(D(-6),D(6),D(-24)))
def lantern():
    r=mat('#ff3b3b',.28,0,.8,.2,.25,ecol='#ff2a10');g=mat('#ffc53a',.2,.4,.9);o=[ball(.74,(0,0,.08),r,(1.06,1.06,.86))]
    for i in range(6):
        a=math.pi*i/6;P=[(.80*math.cos(t)*math.cos(a),.80*math.cos(t)*math.sin(a),.08+.65*math.sin(t)) for t in [math.pi*(-.40+.8*k/14) for k in range(15)]]
        o+=[tube(P,.026,g,kind='POLY'),tube([(-x,-y,z) for x,y,z in P],.026,g,kind='POLY')]
    o+=[cyl(.36,.15,(0,0,.74),g,.05),cyl(.36,.15,(0,0,-.58),g,.05),tor(.12,.035,(0,0,.92),g,U)]
    for x in (-.16,0,.16):o.append(tube([(x,0,-.62),(x*1.15,0,-.82),(x*1.2,0,-1.0)],.045,r))
    return group(o,(0,D(6),D(-12)),(0,0,.02),.95)
def swap():
    a=mat('#38d3ff',.2,0,.95);b=mat('#ffb547',.2,0,.95)
    def arrow(m,flip):
        P=arc(0,0,.62,200 if not flip else 20,352 if not flip else 172,26);t=tube([(x,0,y) for x,y in P[:-1]],.155,m,kind='POLY')
        x,y=P[-1];an=(352 if not flip else 172)+90;dx,dy=math.cos(D(an)),math.sin(D(an));nx,ny=-dy,dx
        h=puff([(x+nx*.38,y+ny*.38),(x-nx*.38,y-ny*.38),(x+dx*.52,y+dy*.52)],.40,m,(0,0,0),.024,4);return [t,h]
    return group(arrow(a,False)+arrow(b,True),(0,D(-16),D(-18)))
def person(m,skin,k=1):
    body=puff([(-.52,-.5)]+[(x,y) for x,y in reversed(arc(0,-.12,.52,0,180,30))]+[(.52,-.5)],.5,m,(0,0,0),.032,9)
    return group([body,ball(.33,(0,0,.72),skin)],scale=k)
def people():
    a=person(mat('#ffb547',.24,0,.9),mat('#ffc79a',.42,0,.3,.2));b=person(mat('#5aa9ff',.24,0,.9),mat('#f3b183',.42,0,.3,.2),.86);a.location=(-.3,-.35,-.26);b.location=(.46,.25,-.02)
    return group([a,b],(0,0,D(-14)),(0,0,-.02))
def user():
    a=person(mat('#5aa9ff',.24,0,.9),mat('#ffc79a',.42,0,.3,.2),1.15);a.location=(0,0,-.3);return group([a],(0,0,D(-20)))
# --- festivals ----------------------------------------------------------
def tree():
    o=[cyl(.14,.4,(0,0,-.86),mat('#8a5130',.4),.03)];g=['#0f9d63','#18b574','#2ccf86']
    for i,(r,h,z) in enumerate(((.82,.78,-.42),(.64,.7,-.02),(.45,.62,.36))):o.append(clay(cyl(r,h,(0,0,z),None,0,r2=.05,v=40),mat(g[i],.3,0,.7),.035,5))
    o.append(puff(star(5,.25,.125),.12,mat('#ffd84f',.2,0,.9,0,.7),(0,0,.86),.016,4))
    for a,r,z,c in ((-1.9,.66,-.62,'#ff4d5e'),(-1.1,.68,-.62,'#ffd05a'),(-1.5,.5,-.2,'#58c7ff'),(-.8,.5,-.24,'#ff4d5e'),(-2.2,.48,-.2,'#ffd05a'),(-1.65,.3,.2,'#ff7ab0'),(-1.0,.33,.14,'#ffd05a')):
        o.append(ball(.095,(r*math.cos(a),r*math.sin(a),z),mat(c,.15,0,1,0,.15)))
    return group(o,(0,0,0),(0,0,.04))
def gift():
    r=mat('#ff4766',.22,0,.9);g=mat('#ffd05a',.2,.1,.9)
    o=[box((1.3,1.3,.92),(0,0,-.4),r,.08),box((1.44,1.44,.28),(0,0,.12),r,.08),box((.26,1.47,.31),(0,0,.12),g,.04),box((1.47,.26,.31),(0,0,.12),g,.04),box((.26,1.33,.92),(0,0,-.4),g,.03),box((1.33,.26,.92),(0,0,-.4),g,.03)]
    for s in (-1,1):o.append(tube([(0,0,.3),(s*.30,0,.66),(s*.56,0,.50),(s*.30,0,.30),(0,0,.3)],.085,g))
    o.append(ball(.13,(0,0,.34),g));return group(o,(0,0,D(-34)),(0,0,.0),.88)
def firework():
    o=[];cs=['#ffd05a','#ff5c93','#58c7ff','#9d7bff']
    for i in range(12):
        a=2*math.pi*i/12;R=.92 if i%2==0 else .66;m=mat(cs[i%4],.2,0,.8,0,.55);o+=[tube([(.24*math.cos(a),0,.24*math.sin(a)),(R*.6*math.cos(a),-.03,R*.6*math.sin(a)),(R*.86*math.cos(a),0,R*.86*math.sin(a))],.06,m,taper=[.5,.9,1.1]),ball(.1,(R*math.cos(a),0,R*math.sin(a)),m)]
    o.append(ball(.16,(0,0,0),mat('#fff6d8',.2,0,.8,0,1)));return group(o,(0,0,D(-16)))
def packet():
    r=mat('#e8323c',.3,0,.7);g=mat('#ffc53a',.2,.4,.9)
    return group([box((1.1,.16,1.6),(0,0,0),r,.08),puff([(-.55,.8),(.55,.8),(.55,.5),(0,.14),(-.55,.5)],.09,mat('#c81f2d',.3,0,.7),(0,-.09,0),.02,3),cyl(.24,.1,(0,-.14,.2),g,.04,U),group([cyl(.36,.12,(0,0,0),g,.05,U),tor(.27,.03,(0,-.06,0),mat('#ffe49a',.2),U)],loc=(.5,-.3,-.62))],(0,D(9),D(-24)))
def tangyuan():
    b=mat('#3f8cff',.2,0,.95);w=mat('#fffaf2',.25,0,.8,.3);p=mat('#ff9dbb',.25,0,.8,.3);s=mat('#ffe9c4',.12,0,1)
    k=box((3,3,1.4),(0,0,.72));bowl=ball(.95,(0,0,.1),b,(1,1,.92));mo=bowl.modifiers.new('x','BOOLEAN');mo.object=k;mo.operation='DIFFERENCE';k.hide_render=True
    o=[bowl,k,tor(.94,.06,(0,0,.03),white()),cyl(.88,.05,(0,0,.02),s,.01),cyl(.42,.14,(0,0,-.8),b,.05)]
    for x,y,m in ((-.36,-.3,w),(.2,-.42,p),(.48,.02,w),(-.02,.12,w),(-.5,.2,p),(.2,.5,w)):o.append(ball(.25,(x,y,.12),m))
    return group(o,(D(16),0,0),(0,0,.12))
def zongzi():
    g=mat('#3aa35a',.4,0,.5);d=mat('#1f7f45',.4,0,.5);s=mat('#fff0c9',.4);r=mat('#ff5c4d',.3)
    a=puff([(-.95,-.62),(.95,-.62),(0,.95)],.95,g,vox=.035,it=16);o=[a,puff([(-.35,.28),(.35,.28),(0,.86)],1.02,d,vox=.03,it=8)]
    o+=[tube([(-.78,-.5,-.2),(0,-.56,-.12),(.78,-.5,-.2)],.045,r),tube([(-.3,-.52,.2),(0,-.55,-.2),(.1,-.5,-.6)],.045,r)]
    return group(o,(0,0,D(-22)),(0,0,-.08))
def mooncake():
    c=mat('#e08a35',.35,0,.7);d=mat('#ffc777',.3,0,.7);pts=[((.86+.06*math.cos(10*t))*math.cos(t),(.86+.06*math.cos(10*t))*math.sin(t)) for t in [2*math.pi*i/140 for i in range(140)]]
    o=[puff(pts,.5,c,(0,0,0),.028,4,(0,0,0)),tor(.62,.05,(0,0,.25),d),puff(star(6,.44,.24),.1,d,(0,0,.27),.02,4,(0,0,0))]
    return group(o,(D(38),0,D(12)),(0,0,0))
def pumpkin():
    m=mat('#ff8426',.26,0,.8,.1);d=mat('#3a1d08',.5);o=[ball(.46,(.40*math.cos(a),.40*math.sin(a),-.12),m,(1,1,1.42)) for a in [2*math.pi*i/8 for i in range(8)]]
    o+=[tube([(0,0,.42),(.04,0,.66),(.18,0,.82)],.1,mat('#3aa35a',.35),taper=[1.2,.9,.8])]
    for x in (-.3,.3):o.append(puff([(-.15,-.12),(.15,-.12),(0,.17)],.3,d,(x,-.78,.06),.02,2))
    o.append(puff([(-.42,.08),(-.2,-.02),(-.1,.06),(.1,-.04),(.2,.04),(.42,.08),(.24,-.2),(-.24,-.2)],.3,d,(0,-.8,-.32),.018,2));return group(o,(0,0,D(-6)),(0,0,-.05))
def flower():
    p=mat('#ff7ab0',.28,0,.8,.25);y=mat('#ffd05a',.3,0,.7);g=mat('#2ccf86',.3);o=[]
    for i in range(6):
        a=2*math.pi*i/6;o.append(ball(.36,(.46*math.cos(a),0,.18+.46*math.sin(a)),p,(1,.5,1)))
    o+=[ball(.29,(0,-.16,.18),y,(1,.7,1)),tube([(0,.08,-.1),(.05,.08,-.6),(0,.08,-1.0)],.065,g),]
    L=puff(leafpoly(.56,.17),.12,g,(.04,.06,-.72),.022,4,(math.pi/2,D(-28),0));o.append(L);return group(o,(0,0,D(-20)),(0,0,.08))
def flag():
    r=mat('#ff4d5e',.26,0,.8);s=mat('#e8f1ff',.25,.3);y=mat('#ffd05a',.2,.2,.9);P=[(i/20*1.35,.09*math.sin(i/20*6.3)) for i in range(21)]
    f=puff([(x,.38+y) for x,y in P]+[(x,-.38+y) for x,y in reversed(P)],.14,r,(-.5,0,.38),.024,3)
    return group([cyl(.065,1.95,(-.6,0,0),s,.03),ball(.12,(-.6,0,1.0),y),f,puff(star(5,.22,.11),.1,white(),(.12,-.1,.4),.014,3)],(0,0,D(-20)),(0,0,0),.96)
# --- tools --------------------------------------------------------------
def plane():
    w=mat('#e9f6ff',.26,0,.8);b=mat('#46b8ff',.22,0,.9);d=mat('#1f7fe0',.25)
    def tri(pts,m,t=.05):
        me=bpy.data.meshes.new('p');me.from_pydata(pts,[],[(0,1,2)]);o=bpy.data.objects.new('p',me);C.collection.objects.link(o);s=o.modifiers.new('t','SOLIDIFY');s.thickness=t;s.offset=0;v=o.modifiers.new('b','BEVEL');v.width=.02;v.segments=3;o.data.materials.append(m);return o
    A=(.98,0,.72);return group([tri([A,(-1.0,-.12,.18),(-.28,0,-.12)],w),tri([A,(.12,-.1,-.92),(-.06,0,-.24)],b),tri([A,(-.28,0,-.12),(-.34,.1,-.74)],d),tri([A,(-.06,0,-.24),(-.34,.1,-.74)],d)],(0,0,D(-8)),(0,0,.06))
def chart():
    o=[box((1.8,.7,.16),(0,0,-.86),mat('#dfeaf9',.3),.07)]
    for x,h,c in ((-.56,.62,'#4fe0a8'),(0,1.05,'#a48bff'),(.56,1.5,'#ffb547')):o.append(box((.4,.46,h),(x,0,-.78+h/2),mat(c,.2,0,.95),.1))
    return group(o,(0,0,D(-26)),(0,0,.04))
def search():
    b=mat('#3f8cff',.2,0,.95);g=mat('#dff4ff',.05,0,1,0,.25);o=[tor(.56,.12,(-.18,0,.2),b,U),cyl(.5,.06,(-.18,0,.2),g,.02,U)]
    o.append(cyl(.13,.82,(.53,0,-.52),mat('#ffb547',.24,0,.9),.06,(0,D(-45),0)));return group(o,(0,0,D(-22)))
def bell():
    y=mat('#ffc53a',.2,.2,.95);p=[(0,.82),(.2,.8),(.42,.6),(.5,.2),(.56,-.2),(.82,-.5),(.82,-.6),(0,-.6)];pts=[(x,z) for x,z in p]
    me=bpy.data.meshes.new('b');n=56;V=[];F=[]
    for i in range(n):
        a=2*math.pi*i/n;V+=[(x*math.cos(a),x*math.sin(a),z) for x,z in pts]
    k=len(pts)
    for i in range(n):
        for j in range(k-1):F.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1))
    me.from_pydata(V,[],F);o=bpy.data.objects.new('b',me);C.collection.objects.link(o);clay(o,y,.035,5)
    return group([o,ball(.2,(0,0,-.72),mat('#ff8a3d',.2,0,.9)),tor(.13,.05,(0,0,.9),y,U)],(0,D(12),D(-18)))
def gear():
    m=mat('#9fb8d9',.22,.3,.8);pts=[]
    for i in range(9):
        a=360/9*i;pts+=[(r*math.cos(D(a+t)),r*math.sin(D(a+t))) for r,t in ((.70,-14),(.94,-9),(.94,9),(.70,14))]
    return group([puff(pts,.4,m,vox=.028,it=5,holes=(arc(0,0,.30,0,350,36),)),tor(.42,.07,(0,-.2,0),mat('#4da3ff',.2,0,.95),U)],(0,0,D(-24)))
def compass():
    b=mat('#2f86ff',.2,0,.95);w=white();r=mat('#ff4d5e',.2,0,.9);n=mat('#c4d6ee',.25)
    o=[cyl(.92,.32,(0,0,0),b,.1,U),cyl(.73,.08,(0,-.15,0),w,.03,U)]
    a=D(38);N=[puff([(-.15,0),(.15,0),(0,.58)],.12,r,(0,0,0),.018,2),puff([(-.15,0),(.15,0),(0,-.58)],.12,n,(0,0,0),.018,2),ball(.09,(0,-.06,0),mat(NAVY,.3))]
    o.append(group(N,(0,a,0),(0,-.24,0)));return group(o,(0,0,D(-22)))
def wallet():
    b=mat('#b0683a',.34,0,.6);d=mat('#8a4a24',.34,0,.6);g=mat('#7fe0a8',.35);y=mat('#ffc53a',.2,.4,.9)
    return group([box((1.5,.1,.9),(.02,.02,.30),g,.03,(0,D(-7),0)),box((1.72,.46,1.16),(0,0,-.16),b,.16),box((.62,.52,.42),(.62,0,-.14),d,.12),ball(.115,(.48,-.27,-.14),y,(1,.7,1))],(0,0,D(-20)),(0,0,-.02))
def grid():
    cs=['#46d0ff','#8f7bff','#ffb547','#4fe0a8'];return group([box((.72,.34,.72),(x,0,z),mat(c,.2,0,.95),.16) for (x,z),c in zip(((-.43,.43),(.43,.43),(-.43,-.43),(.43,-.43)),cs)],(0,0,D(-24)))
def pin():
    r=mat('#ff4d5e',.2,0,.95);me=join([ball(.6,(0,0,.32)),cyl(.03,1.0,(0,0,-.45),None,0,r2=.50)]);clay(me,r,.03,5)
    return group([me,ball(.25,(0,-.5,.36),white(),(1,.5,1)),cyl(.42,.05,(0,0,-.98),mat('#5aa9ff',.3),.02)],(0,0,D(-10)),(0,0,.04))
def umbrella():
    b=mat('#3f8cff',.2,0,.9);c=mat('#9fdcff',.22,0,.9);h=mat('#ffb547',.24,0,.9);o=[]
    for i in range(8):
        a0,a1=2*math.pi*i/8,2*math.pi*(i+1)/8;V=[(0,0,.78)];n=8;F=[]
        for j in range(1,n+1):
            t=j/n*math.pi*.47
            for k in range(5):
                a=a0+(a1-a0)*k/4;sag=.0+.10*math.sin(math.pi*k/4)*(j/n)**2;V.append((.98*math.sin(t)*math.cos(a)*(1-.04*math.sin(math.pi*k/4)),.98*math.sin(t)*math.sin(a)*(1-.04*math.sin(math.pi*k/4)),-.0+.78*math.cos(t)+sag))
        for k in range(4):F.append((0,1+k,2+k))
        for j in range(n-1):
            for k in range(4):q=1+j*5+k;F.append((q,q+5,q+6,q+1))
        me=bpy.data.meshes.new('u');me.from_pydata(V,[],F);u=bpy.data.objects.new('u',me);C.collection.objects.link(u);s=u.modifiers.new('t','SOLIDIFY');s.thickness=.06;fin(u,b if i%2 else c);o.append(u)
    o+=[ball(.07,(0,0,.84),h),tube([(0,0,.76),(0,0,.1),(0,0,-.6),(.1,0,-.86),(.28,0,-.82),(.32,0,-.66)],.055,h)]
    return group(o,(D(12),D(18),D(-14)),(0,0,0),.98)
def shield():
    b=mat('#2fc7a0',.2,0,.95);w=white();p=[(0,.95),(.42,.78),(.82,.72),(.80,.05),(.55,-.5),(0,-.95),(-.55,-.5),(-.80,.05),(-.82,.72),(-.42,.78)]
    return group([puff(p,.4,b,vox=.03,it=7),tube([(-.32,-.26,.02),(-.08,-.26,-.24),(.36,-.26,.32)],.09,w,kind='POLY')],(0,0,D(-22)))
# --- weather ------------------------------------------------------------
def cloudm(c='#f4faff'):return mat(c,.38,0,.4,.25)
def cloud(m,loc=(0,0,0),k=1):
    o=blob([((-.52,0,-.14),.38),((-.12,.02,.14),.52),((.36,0,.02),.44),((.70,0,-.2),.30),((-.80,0,-.24),.26),((.05,0,-.22),.36),((.4,-.05,-.24),.3),((-.4,-.05,-.26),.28)],m,.04,8);o.scale=(k,k*.85,k);o.location=loc;return o
def drops(xs,z,c='#3fa9ff',L=.34,slant=.12):
    m=mat(c,.08,0,1,0,.15);o=[]
    for i,x in enumerate(xs):
        zz=z-(i%2)*.2;o.append(tube([(x+slant,-.02,zz+L/2),(x,-.02,zz),(x-slant*.4,-.02,zz-L/3)],.085,m,taper=[.35,.85,1.05]))
    return o
def wsun():return sun()
def wmoon():return moon()
def wpartd():
    g=sun(.70);g.location=(.42,.4,.36);return group([g,cloud(cloudm(),(-.16,-.2,-.28),1.0)],(0,0,D(-6)))
def wpartn():
    m=mat('#ffe08a',.26,0,.8,.2,.25,ecol='#ffc94a');c=puff(crescent(.62,.34,.50),.4,m,(.46,.35,.42),.024,8);c.rotation_euler=(math.pi/2,D(-24),0);return group([c,cloud(cloudm('#cdd8f2'),(-.14,-.2,-.28),1.0)],(0,0,D(-6)))
def wcloud():return group([cloud(cloudm('#a9bcd8'),(.32,.5,.26),.82),cloud(cloudm(),(-.1,-.2,-.16),1.06)],(0,0,D(-6)))
def wdrizzle():return group([cloud(cloudm('#dbe8f8'),(0,0,.28),1.12)]+drops((-.42,.08,.56),-.46,L=.26),(0,0,D(-6)))
def wrain():return group([cloud(cloudm('#a9bcd8'),(.3,.45,.52),.76),cloud(cloudm('#d3e1f4'),(-.04,-.1,.24),1.1)]+drops((-.6,-.2,.2,.6),-.46),(0,0,D(-6)))
def wheavy():return group([cloud(cloudm('#6f83a6'),(.28,.45,.55),.8),cloud(cloudm('#9db0cf'),(-.04,-.1,.28),1.16)]+drops((-.72,-.42,-.12,.18,.48,.78),-.42,'#2f8dff',.44,.17),(0,0,D(-6)))
def wstorm():
    y=mat('#ffcf33',.2,0,.9,0,.7,ecol='#ffb300');z=puff([(.10,.52),(-.34,-.12),(-.04,-.12),(-.20,-.74),(.38,.06),(.06,.06),(.30,.52)],.3,y,(.02,-.35,-.42),.02,3)
    return group([cloud(cloudm('#5d6f96'),(.28,.45,.5),.8),cloud(cloudm('#8597bd'),(-.04,-.05,.28),1.16),z]+drops((-.62,.66),-.4,'#3fa9ff',.36,.12),(0,0,D(-6)))
def wfog():
    m=cloudm('#cfdced');o=[cloud(cloudm('#eef5fd'),(0,.1,.36),1.0)]
    for i,(w,x) in enumerate(((1.7,.06),(1.45,-.1),(1.1,.1))):o.append(tube([(x-w/2,-.1,-.34-.27*i),(x-w/6,-.1,-.28-.27*i),(x+w/6,-.1,-.4-.27*i),(x+w/2,-.1,-.34-.27*i)],.085,m))
    return group(o,(0,0,D(-6)))
def flake(m,k=1):
    o=[]
    for i in range(3):
        a=math.pi*i/3;dx,dz=math.cos(a),math.sin(a);o.append(tube([(-dx*k,0,-dz*k),(dx*k,0,dz*k)],.085*k,m,kind='POLY'))
        for s in (-1,1):
            bx,bz=dx*.58*k*s,dz*.58*k*s
            for t in (-1,1):
                b=a+(0 if s>0 else math.pi)+t*D(52);o.append(tube([(bx,0,bz),(bx+math.cos(b)*.34*k,0,bz+math.sin(b)*.34*k)],.07*k,m,kind='POLY'))
    return o
def wsnow():
    b=mat('#bfe9ff',.15,0,1);f=group(flake(b,.42),(0,0,0),(-.3,-.2,-.6));h=group(flake(b,.3),(0,0,0),(.48,-.2,-.56));return group([cloud(cloudm('#e3effb'),(0,.05,.32),1.1),f,h],(0,0,D(-6)))
def wcold():return group(flake(mat('#7fd4ff',.12,0,1),.92),(0,0,D(-22)))
def whail():
    w=mat('#dff4ff',.12,0,1);return group([cloud(cloudm('#9db0cf'),(0,0,.3),1.16)]+[ball(r,(x,-.1,z),w) for x,z,r in ((-.5,-.42,.17),(.02,-.56,.2),(.52,-.4,.16),(-.26,-.86,.14),(.32,-.92,.13))],(0,0,D(-6)))
def wind():
    m=mat('#8fe3ff',.2,0,.95);n=mat('#e4f6ff',.25,0,.8);o=[]
    def gust(z,x0,x1,r,m):
        P=[(x0,0,z),((x0+x1)/2,0,z+.03),(x1,0,z)]+[(x1+r*math.sin(D(t)),0,z+r-r*math.cos(D(t))) for t in range(30,271,30)];return tube(P,.095,m,taper=[.5]+[1]*(len(P)-2)+[.7])
    o=[gust(.12,-.95,.42,.34,m),gust(-.2,-.75,.62,.0001+.0,n) if False else tube([(-1.0,0,-.16),(-.3,0,-.13),(.4,0,-.18),(.9,0,-.14)],.09,n,taper=[.5,1,1,.6])]
    P=[(-.8,0,-.44),(-.1,0,-.42),(.32,0,-.44)]+[(.32+.24*math.sin(D(t)),0,-.68+.24*math.cos(D(t))) for t in range(30,241,30)];o.append(tube(P,.09,m,taper=[.5]+[1]*(len(P)-2)+[.7]))
    return group(o,(0,0,D(-14)),(0,0,.04))
def wheat():
    w=mat('#f3f8ff',.18,0,1);r=mat('#ff4d3d',.2,0,.9,0,.2);s=sun(.55);s.location=(.42,.4,.44)
    return group([s,cyl(.2,1.25,(-.24,-.1,.2),w,.1),ball(.36,(-.24,-.1,-.6),w),ball(.27,(-.24,-.22,-.6),r),cyl(.09,1.05,(-.24,-.27,.02),r,.03)],(0,0,D(-10)))
def quake():
    g=mat('#b4783f',.45,0,.3);t=mat('#4fc07a',.4,0,.4);z=[(-.02,.62),(.12,.3),(-.12,.04),(.10,-.24),(-.06,-.6)]
    L=[(-.92,.5),(-.18+z[0][0],.5)]+[(x-.13,y) for x,y in z]+[(-.92,-.6)];R=[(.92,.36),(.92,-.72)]+[(x+.13,y-.12) for x,y in reversed(z)]
    return group([puff(L,.8,g,(0,0,-.1),.026,3),puff(R,.8,g,(0,0,-.1),.026,3),box((.76,.84,.16),(-.56,0,.46),t,.06),box((.72,.84,.16),(.55,0,.32),t,.06)],(0,0,D(-24)))
def wave():
    b=mat('#2f9bff',.12,0,1);c=mat('#8fe3ff',.15,0,1);w=white();o=[]
    for k,(z,m,y) in enumerate(((.30,c,.35),(-.06,b,0),(-.44,mat('#1f6fe0',.12,0,1),-.35))):
        P=[(-1+2*i/40,.16*math.sin(i/40*2*math.pi*1.5+k*1.6)) for i in range(41)];o.append(puff([(x,z0) for x,z0 in P]+[(1,-.55),(-1,-.55)],.3,m,(0,y,z),.03,3))
    return group(o,(0,0,D(-10)),(0,0,.14),.92)
def drop():
    b=mat('#3fa9ff',.06,0,1,0,.1);p=[(0,1.0)]+[(x,y) for x,y in arc(0,-.28,.66,28,-208,50)];return group([puff(p,.9,b,vox=.032,it=12),ball(.12,(-.26,-.46,-.22),white(),(1,.4,1.5))],(0,0,D(-14)),(0,0,-.05))
ALL=['sun','sunset','moon','mug','meeting','health','pay','trophy','annual','sick','personal','noot','leave','book','trip','typhoon','note','lantern','swap','people',
 'tree','gift','firework','packet','tangyuan','zongzi','mooncake','pumpkin','flower','love','flag',
 'plane','chart','search','lunar','cal','bell','gear','compass','wallet','grid','pin','umbrella','shield','user',
 'wpartd','wpartn','wcloud','wdrizzle','wrain','wheavy','wstorm','wfog','wsnow','wcold','whail','wind','wheat','quake','wave','drop']
