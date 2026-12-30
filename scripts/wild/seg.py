import numpy as np,onnxruntime as ort,time,sys
from PIL import Image
so=ort.SessionOptions();so.intra_op_num_threads=2;so.enable_cpu_mem_arena=False
S=ort.InferenceSession('/home/claude/eco/bi/isnet.onnx',so,providers=['CPUExecutionProvider']);I=S.get_inputs()[0]
def seg(rgb,size=1024):
    h,w=rgb.shape[:2];x=np.asarray(Image.fromarray(rgb).resize((size,size),Image.BICUBIC)).astype(np.float32)/255-.5
    y=S.run(None,{I.name:x.transpose(2,0,1)[None]})[0][0,0];y=(y-y.min())/(y.max()-y.min()+1e-6)
    return np.asarray(Image.fromarray((y*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(np.float32)/255
if __name__=='__main__':
    from cut_egret import frames
    from scipy import ndimage as nd
    print(I.name,I.shape);A=frames('/home/claude/eco/alex/54798394326.mp4',3,60);rows=[]
    for i in (0,4,8,13):
        f=A[i];m=nd.binary_opening(f.min(2)>200,iterations=1);l,c=nd.label(nd.binary_dilation(m,iterations=5));s=nd.sum(m,l,range(1,c+1));cy,cx=[int(v) for v in nd.center_of_mass(m,l,int(np.argmax(s))+1)]
        a=f[cy-140:cy+140,cx-140:cx+140].copy();t=time.time();k=seg(a);print('sec',round(time.time()-t,2));rows.append(np.hstack([a/255.,np.dstack([k]*3),a/255.*k[...,None]+np.array([.1,.2,.4])*(1-k[...,None])]))
    Image.fromarray((np.clip(np.vstack(rows),0,1)*255).astype(np.uint8)).save('/tmp/cut.png')
