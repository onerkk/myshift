"""coins.webp: five metals (rows), three turns (columns), 256 x 128 px each"""
from PIL import Image
import os
from pack import pre
O=os.environ.get('OBJ','./');N=('gold','silver','copper','green','red');sh=Image.new('RGBA',(3*256,5*128))
for i,n in enumerate(N):
    for k in range(3): sh.paste(pre(Image.open(f'{O}coins/{n}-{k}.png').convert('RGBA'),(256,128)),(k*256,i*128))
sh.save(O+'coins.webp',quality=86,method=6,alpha_quality=90);print(os.path.getsize(O+'coins.webp')//1024,'KB')
