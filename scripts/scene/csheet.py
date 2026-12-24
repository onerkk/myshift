import json,cv2,numpy as np,sys
from PIL import Image,ImageDraw,ImageFont
L=json.load(open(sys.argv[1]));a,b=int(sys.argv[2]),int(sys.argv[3]);cols=int(sys.argv[4]) if len(sys.argv)>4 else 12;cw=int(sys.argv[5]) if len(sys.argv)>5 else 164;ch=round(cw*.7)
F=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',12)
S=L[a:b];rows=(len(S)+cols-1)//cols;im=Image.new('RGB',(cols*cw,rows*(ch+16)),(20,20,20));d=ImageDraw.Draw(im)
for i,x in enumerate(S):
    p=x.get('jpg') or f"t5/{x['q']}.jpg"
    try: q=Image.open(p).convert('RGB')
    except Exception: continue
    s=max(cw/q.width,ch/q.height);q=q.resize((round(q.width*s)+1,round(q.height*s)+1));l=(q.width-cw)//2;q=q.crop((l,0,l+cw-2,ch-2));X,Y=i%cols*cw,i//cols*(ch+16);im.paste(q,(X,Y));d.text((X+2,Y+ch-3),f"{a+i} {x['zh'][:9]}",fill=(255,255,255),font=F)
im.save(sys.argv[6] if len(sys.argv)>6 else '/tmp/cs.jpg',quality=80);print(im.size)
