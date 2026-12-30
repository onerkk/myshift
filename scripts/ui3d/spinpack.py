import numpy as np,json,os,sys
from PIL import Image
import weather as w
O=w.O;C=288;P=json.load(open(O+'spin/sun.json'))
def yaw(i): return np.radians(-40+80*i/31)
def frames(k):
    for i in range(32):
        if k=='sun': yield w.sun(r=.355,yaw=-yaw(i))
        elif k=='moon': yield w.moon(yaw=-yaw(i))
        elif k=='mug': yield w.mug(O+f'spin/mug-{i:02d}.png',phase=yaw(i)*2)
        else:
            open(O+'o3/sun.txt','w').write(' '.join(map(str,P[i])));yield w.sunset(O+f'spin/sea-{i:02d}.png',yaw=-yaw(i))
for k in(sys.argv[1:] or('sun','moon','mug','sunset')):
    s=Image.new('RGBA',(8*C,4*C))
    for i,f in enumerate(frames(k)): w.save(f,'/tmp/_s.png',C);s.paste(Image.open('/tmp/_s.png'),((i%8)*C,(i//8)*C))
    s.save(O+f'spin-{k}.png');s.save(O+f'spin-{k}.webp',quality=76,method=6,alpha_quality=70);print(k,os.path.getsize(O+f'spin-{k}.webp')//1024,'KB')
