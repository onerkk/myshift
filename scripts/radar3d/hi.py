import concurrent.futures as cf,numpy as np,cv2
from PIL import Image
exec(open('dl.py').read().split("J=[]")[0])
E='https://elevation-tiles-prod.s3.amazonaws.com/terrarium/%d/%d/%d.png'
J=[(E%(10,x,y),f'src/e10/{x}_{y}.png') for x in range(851,861) for y in range(437,449)]
with cf.ThreadPoolExecutor(12) as ex: print('failed',sum(1 for k in ex.map(get,J) if k))
from stitch import st,el
import bake as B
e=el(st('e10',851,861,437,449,'png'))   # 3072 x 2560
md=cv2.medianBlur(e,5);bad=(np.abs(e-md)>25)&(md<250);bad=cv2.dilate(bad.astype(np.uint8),np.ones((5,5),np.uint8))>0;e=np.where(bad,cv2.medianBlur(md,5),e);print('spikes',bad.sum());
n=3072;e=np.pad(e,((0,0),(0,n-2560)),mode='edge')
# colour mosaic lives on the shifted 1-unit window: u -.5.., v -.375..
m=cv2.imread('m8.png')[...,::-1];u0=851/16-53.5;v0=437/16-27.5;s=n/4096
M=np.array([[1024*s/n,0,(u0+.5)*1024],[0,1024*s/n,(v0+.375)*1024]],np.float32)
mb=cv2.warpAffine(m,M,(n,n),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
c,land,sdf,_=B.bake(e,mb,140.,n,s,u0,v0,'h')
c=c[64:64+2816,64:64+2048];np.save('hi.npy',(np.clip(c,0,1)*255+.5).astype(np.uint8))
cv2.imwrite('ov2.jpg',(c[600:1500,500:1500]*255)[...,::-1])
