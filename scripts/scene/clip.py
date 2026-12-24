import onnxruntime as ort,numpy as np,cv2,json
import re
o=ort.SessionOptions();o.intra_op_num_threads=1
V=ort.InferenceSession('/home/claude/pano/m/vision_model_quantized.onnx',o);T=ort.InferenceSession('/home/claude/pano/m/text_model_quantized.onnx',o);J=json.load(open('/home/claude/pano/m/tokenizer.json'))['model']
M=np.array([.48145466,.4578275,.40821073],np.float32);S=np.array([.26862954,.26130258,.27577711],np.float32)
RK={(tuple(m.split(' ')) if isinstance(m,str) else tuple(m)):i for i,m in enumerate(J['merges'])}
def ids(t): # plain CLIP byte pair encoding for lower-case ascii prompts
    o=[49406]
    for w in re.findall(r"[a-z]+|[0-9]|[^\sa-z0-9]+",t.lower()):
        p=list(w[:-1])+[w[-1]+'</w>']
        while len(p)>1:
            q=min(((RK.get((p[i],p[i+1]),1e9),i) for i in range(len(p)-1)))
            if q[0]>=1e9: break
            i=q[1];p[i:i+2]=[p[i]+p[i+1]]
        o+=[J['vocab'][x] for x in p]
    return o+[49407]
def img(b):
    h,w=b.shape[:2];x=cv2.resize(b,(224,224),interpolation=cv2.INTER_AREA);x=((cv2.cvtColor(x,cv2.COLOR_BGR2RGB).astype(np.float32)/255-M)/S).transpose(2,0,1)[None]
    v=V.run(None,{V.get_inputs()[0].name:x})[0][0];return v/np.linalg.norm(v)
def txt(ts):
    r=[]
    for t in ts:
        i=ids(t);f={'input_ids':np.array([i],np.int64)}
        for q in T.get_inputs():
            if q.name=='attention_mask': f['attention_mask']=np.ones((1,len(i)),np.int64)
        v=T.run(None,f)[0][0];r.append(v/np.linalg.norm(v))
    return np.array(r)
GOOD=['a beautiful photo of a famous landmark under a wide sky','a scenic landscape photograph with mountains or sea','a temple with an ornate roof seen from the front','a historic building seen from the outside on a sunny day','a lighthouse or a tower against the sky','a scenic lake or river with a bridge']
BAD=['a sign or plaque with text','the interior of a building','cars and scooters parked on a street in front of a building','a crowd of people','an aerial or satellite photo','a close-up of a detail','an old black and white photograph','a construction site with scaffolding','a map or a diagram','a blurry dark photo at night','a plain concrete office building','a stone monument with engraved characters','a dull street corner with power lines','a railway platform','a fence and weeds','a screenshot or a poster']
WATER=['a lake, river, harbour, wetland or sea with a water surface','a place without any water, dry land and buildings']
NIGHT=['a photo taken at night with lights','a photo taken in daylight']
G,B,WT,N=txt(GOOD),txt(BAD),txt(WATER),txt(NIGHT)
def score(b):
    v=img(b);g=G@v;d=B@v;e=np.exp(100*np.concatenate([g,d]));e/=e.sum();w=np.exp(100*(WT@v));n=np.exp(100*(N@v))
    k=int(np.argmax(e));return dict(good=round(float(e[:len(GOOD)].sum()),3),water=round(float(w[0]/w.sum()),3),night=round(float(n[0]/n.sum()),3),why=(GOOD+BAD)[k][:34])
