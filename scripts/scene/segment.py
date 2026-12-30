# segment.py <folder with the 1280 px photographs> <folder for the label maps> <folder with the model>
# One label map per photograph (ADE20K classes) for water.py. Model: tue-mps/ade20k_semantic_eomt_large_512 (MIT). Two square
# windows per photograph, bfloat16; about 4 s each on two processors. Needs torch, transformers, scipy and pillow.
import sys,os,json,time
import numpy as np,torch
from PIL import Image
from transformers import AutoImageProcessor,EomtForUniversalSegmentation
P,D,MODEL=sys.argv[1:4];torch.set_num_threads(os.cpu_count() or 2)
proc=AutoImageProcessor.from_pretrained(MODEL);net=EomtForUniversalSegmentation.from_pretrained(MODEL).eval()
items=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','images','scene','index.json')))['items']
for r in sorted(items,key=lambda r:(-(r[19]==1),-r[20])):
    out=os.path.join(D,r[0]+'.npz');src=os.path.join(P,r[0]+'.jpg')
    if os.path.exists(out) or not os.path.exists(src): continue
    t=time.time();im=Image.open(src).convert('RGB');k=1024/im.width;im=im.resize((1024,max(256,round(im.height*k))),Image.LANCZOS) if im.width>1024 else im
    x=proc(images=im,return_tensors='pt')
    with torch.inference_mode(),torch.autocast('cpu',dtype=torch.bfloat16): o=net(pixel_values=x['pixel_values'])
    o.patch_offsets=x['patch_offsets'];o.masks_queries_logits=o.masks_queries_logits.float();o.class_queries_logits=o.class_queries_logits.float()
    q=proc.post_process_semantic_segmentation(o,target_sizes=[(im.height,im.width)],return_segmentation_scores=True)[0];z=q.segmentation_scores
    w=(z[[21,26,60,109,113,128]].sum(0)/z.sum(0).clamp(min=1e-6)).numpy().clip(0,1)
    np.savez_compressed(out+'.tmp.npz',lab=q.segmentation.numpy().astype(np.uint8),water=(w*255).astype(np.uint8));os.rename(out+'.tmp.npz',out);print(r[0],r[1],round(time.time()-t,1),flush=True)
