import onnxruntime as ort,numpy as np,cv2
o=ort.SessionOptions();o.intra_op_num_threads=2
_d=_s=_c=None
M=np.array([.485,.456,.406],np.float32);SD=np.array([.229,.224,.225],np.float32)
def depth(bgr,L=392):
    global _d
    if _d is None: _d=ort.InferenceSession('/home/claude/pano/m/model.onnx',o)
    h,w=bgr.shape[:2];k=L/min(h,w);H,W=max(14,round(h*k/14)*14),max(14,round(w*k/14)*14)
    if W>1260: W=1260;H=round(h*W/w/14)*14
    x=((cv2.cvtColor(cv2.resize(bgr,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB).astype(np.float32)/255-M)/SD).transpose(2,0,1)[None]
    d=_d.run(None,{_d.get_inputs()[0].name:x})[0].squeeze();return d
def sky(bgr):
    global _s
    if _s is None: _s=ort.InferenceSession('/home/claude/pano/m/skyseg.onnx',o)
    x=((cv2.cvtColor(cv2.resize(bgr,(320,320),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB).astype(np.float32)/255-M)/SD).transpose(2,0,1)[None]
    m=_s.run(None,{_s.get_inputs()[0].name:x})[0].squeeze();return np.clip((m-m.min())/max(1e-6,m.max()-m.min()),0,1) if m.max()>.3 else np.clip(m,0,1)
