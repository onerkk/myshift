import numpy as np,os
from PIL import Image
def st(d,x0,x1,y0,y1,ext,mode='RGB'):
    o=np.zeros(((y1-y0)*256,(x1-x0)*256,3),np.uint8)
    for x in range(x0,x1):
        for y in range(y0,y1): o[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=np.array(Image.open(f'src/{d}/{x}_{y}.{ext}').convert('RGB'))
    return o
def el(a): a=a.astype(np.float32);return a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.save('e9.npy',el(st('e9',424,432,217,225,'png')));np.save('e7.npy',el(st('e7',104,110,52,58,'png')))
Image.fromarray(st('b8',212,216,108,113,'png')[128:1152]).save('b8.png');Image.fromarray(st('b7',104,110,52,58,'png')).save('b7.png')
Image.fromarray(st('m8',212,216,108,113,'jpg')[128:1152]).save('m8.png');Image.fromarray(st('m7',104,110,52,58,'jpg')).save('m7.png')
e=np.load('e9.npy');print(e.shape,e.min(),e.max());e=np.load('e7.npy');print(e.shape,e.min(),e.max())
