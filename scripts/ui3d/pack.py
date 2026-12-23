# Pack renders into one atlas (10 columns, 144 px cells) and 8 × 4 turntable sheets.
# The order of ALL in models.py must equal NAMES in v4/icons3d.js; tests/roster-board.test.cjs checks the row count.
import re,sys,os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));WORK=os.path.join(HERE,'work');OUT=os.path.join(HERE,'../../images/ui3d');os.makedirs(OUT,exist_ok=True)
names=re.findall(r"'(\w+)'",re.search(r"ALL=\[(.*?)\]",open(os.path.join(HERE,'models.py')).read(),re.S).group(1))
C,S,P=10,144,6
def fit(im,box):
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox());k=min(box/im.width,box/im.height)
    return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
A=Image.new('RGBA',(C*S,-(-len(names)//C)*S))
for i,n in enumerate(names):
    im=fit(Image.open(os.path.join(WORK,n+'.png')).convert('RGBA'),S-P*2);A.paste(im,(i%C*S+(S-im.width)//2,i//C*S+(S-im.height)//2),im)
A.save(os.path.join(OUT,'atlas.webp'),quality=86,alpha_quality=88,method=6)
for n in sys.argv[1:]:
    s=Image.new('RGBA',(8*208,4*208))
    for i in range(32):s.paste(Image.open(os.path.join(WORK,f'spin-{n}-{i:02d}.png')).convert('RGBA'),(i%8*208,i//8*208))
    s.save(os.path.join(OUT,f'spin-{n}.webp'),quality=80,alpha_quality=80,method=6)
