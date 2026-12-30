import json,os,subprocess,numpy as np,sys,re
import onnxruntime as ort
from scipy.signal import butter,sosfiltfilt,stft
SR=48000;so=ort.SessionOptions();so.intra_op_num_threads=1
N=ort.InferenceSession('bn/model.onnx',so,providers=['CPUExecutionProvider']);IN=N.get_inputs()[0].name
LB=[l.strip().split('_') for l in open('bn/labels.txt',encoding='utf8')];SCI=[l[0] for l in LB]
SYN={'Zosterops simplex':['Zosterops simplex','Zosterops japonicus'],'Spilopelia chinensis':['Spilopelia chinensis','Streptopelia chinensis'],'Thinornis dubius':['Charadrius dubius'],'Hirundo javanica':['Hirundo tahitica','Hirundo javanica'],'Lophospiza trivirgata':['Accipiter trivirgatus'],'Pica serica':['Pica serica','Pica pica'],'Ardea coromanda':['Bubulcus ibis','Bubulcus coromandus','Ardea ibis'],'Dendrocitta formosae':['Dendrocitta formosae'],'Bambusicola sonorivox':['Bambusicola sonorivox','Bambusicola thoracicus'],'Pomatorhinus musicus':['Pomatorhinus musicus','Pomatorhinus ruficollis'],'Erythrogenys erythrocnemis':['Megapomatorhinus erythrocnemis','Erythrogenys erythrocnemis'],'Ninox japonica':['Ninox japonica','Ninox scutulata'],'Elanus caeruleus':['Elanus caeruleus','Elanus axillaris','Elanus leucurus']}
def pcm(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(r,np.float32).copy()
def score(x,idx):
    hop=SR;n=max(1,(len(x)-3*SR)//hop+1);n=min(n,90);out=[]
    for i in range(n):
        s=x[i*hop:i*hop+3*SR];s=np.pad(s,(0,3*SR-len(s)));y=N.run(None,{IN:s[None].astype(np.float32)})[0][0];y=1/(1+np.exp(-y)) if y.min()<-.001 or y.max()>1 else y
        out.append((float(max(y[j] for j in idx)),SCI[int(np.argmax(y))]))
    return out
def snr(x):
    f,t,Z=stft(x,SR,nperseg=1024,noverlap=512);P=np.abs(Z)**2;P=P[(f>250)&(f<12000)];e=P.sum(0)+1e-12;return 10*np.log10(np.percentile(e,95)/np.percentile(e,15))
D=json.load(open('snd_list.json'));done=json.load(open('calls.json')) if os.path.exists('calls.json') else {}
want=sys.argv[1:] or list(D)
for zh in want:
    if zh in done and not sys.argv[1:]:continue
    d=D[zh];names=SYN.get(d['sci'],[d['sci']]);idx=[i for i,s in enumerate(SCI) if s in names];best=None
    c=sorted(d['s'],key=lambda s:(not s['tw'],0))[:22];top=[]
    for k,s in enumerate(c):
        if not s.get('url'):continue
        f=f"snd/{d['id']}_{s['obs']}_{k}.bin"
        if not os.path.exists(f):
            subprocess.run(['curl','-s','-f','-m','60','--max-filesize','30000000','-A','myshift/1.0 (https://github.com/onerkk/myshift)','-o',f,s['url']])
        if not os.path.exists(f):continue
        x=pcm(f)
        if len(x)<SR*1.2:continue
        x=x[:SR*95];hp=sosfiltfilt(butter(4,250 if d['sci'].split()[0] not in('Centropus','Otus','Gorsachius','Spilopelia','Streptopelia','Turnix','Rostratula','Ninox') else 120,'highpass',fs=SR,output='sos'),x).astype(np.float32)
        if idx:
            sc=score(x,idx);j=int(np.argmax([v for v,_ in sc]));v,first=sc[j];ok=[q[0] for q in sc]
        else:
            w=int(SR*3);e=[np.sqrt(np.mean(hp[i:i+w]**2)) for i in range(0,max(1,len(hp)-w),SR)] or [0];j=int(np.argmax(e));v,first,ok=.5,'(not in model)',e
        a=int(max(0,j*SR-int(.6*SR)));seg=hp[a:a+int(7.5*SR)];q=snr(seg) if len(seg)>4096 else 0
        # clipped or very quiet recordings are poor
        clip=float(np.mean(np.abs(x[a:a+int(7.5*SR)])>.985));top.append(dict(v=round(float(v),3),first=first,snr=round(float(q),1),clip=round(clip,4),t=round(a/SR,2),len=round(len(x)/SR,1),f=f,k=k,score=float(v*2.2+min(float(q),38)/20+(.35 if s['tw'] else 0)-clip*30)))
    top.sort(key=lambda t:-t['score']);done[zh]=dict(id=d['id'],sci=d['sci'],model=bool(idx),top=top[:4]);json.dump(done,open('calls.json','w'),ensure_ascii=False)
    t=top[0] if top else None;print(zh,'model' if idx else '-',len(top),t and (t['v'],t['first'],t['snr'],t['t'],t['len'],c[t['k']]['tw'],c[t['k']]['lic'],c[t['k']]['date']),flush=True)
