import json,subprocess,numpy as np,re,os,onnxruntime as ort
from scipy.signal import butter,sosfiltfilt,stft,istft
SR=48000;D=json.load(open('snd_list.json'));K=json.load(open('calls.json'));N=ort.InferenceSession('bn/model.onnx',providers=['CPUExecutionProvider']);IN=N.get_inputs()[0].name;SCI=[l.split('_')[0] for l in open('bn/labels.txt',encoding='utf8')]
HUM=[i for i,s in enumerate(SCI) if s.startswith('Human')]
SKIP={'紅脈熊蟬','蟪蛄','台灣騷蟴','洋燕','彩鷸','棕三趾鶉'};CUT={'東方螻蛄':(0,4.6)}
LOW={'Centropus','Otus','Gorsachius','Spilopelia','Streptopelia','Ninox','Hoplobatrachus','Kaloula','Sylvirana','Eudynamys','Nycticorax','Ardea','Egretta'}
LIC={'cc0':'CC0','cc-by':'CC BY 4.0','cc-by-sa':'CC BY-SA 4.0'};out={};os.makedirs('out/c',exist_ok=True)
def denoise(x):
    f,t,Z=stft(x,SR,nperseg=2048,noverlap=1536);A=np.abs(Z);n=np.percentile(A,18,axis=1,keepdims=True)*1.35;g=np.clip(1-(n/(A+1e-9))**1.3,.16,1);from scipy.ndimage import uniform_filter;g=uniform_filter(g,(3,5));_,y=istft(Z*g,SR,nperseg=2048,noverlap=1536);return y[:len(x)]
for zh,k in K.items():
    if zh in SKIP or not k['top']:continue
    got=None
    for t in k['top']:
        if k['model'] and not(t['v']>=.5 or t['v']>=.4 and t['first'].split()[0]==k['sci'].split()[0]) or (k['model'] and t['v']<.4):continue
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',t['f'],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy();a,b=int(t['t']*SR),int((t['t']+7.2)*SR)
        if zh in CUT:a,b=[int((t['t']+q)*SR) for q in CUT[zh]]
        s=x[a:min(b,len(x))]
        if len(s)<SR*1.1:continue
        w=np.pad(s,(0,max(0,3*SR-len(s))));hum=max(float(max(N.run(None,{IN:w[i:i+3*SR][None].astype(np.float32)})[0][0][HUM])) for i in range(0,max(1,len(w)-3*SR+1),SR))
        if hum>.25:print(zh,'human voice',round(hum,2));continue
        got=(t,s);break
    if not got:print('--',zh,k['top'][0]['v'],k['top'][0]['first']);continue
    t,s=got;hp=140 if k['sci'].split()[0] in LOW else 420;y=denoise(sosfiltfilt(butter(4,hp,'highpass',fs=SR,output='sos'),s));e=np.convolve(y**2,np.ones(2400)/2400,'same');p=np.percentile(e,97);y=y/np.sqrt(p+1e-12)*.13;y=np.tanh(y*1.1)/1.1
    q=int(.06*SR);r=int(min(.7,len(y)/SR*.2)*SR);y[:q]*=np.linspace(0,1,q);y[-r:]*=np.linspace(1,0,r)**1.5
    key=re.sub(r'\W+','-',k['sci'].lower());f=f'out/c/{key}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','44100','-c:a','libmp3lame','-b:a','72k','-map_metadata','-1',f],input=y.astype(np.float32).tobytes())
    c=sorted(D[zh]['s'],key=lambda s:(not s['tw'],0))[:22];c=[q for q in c if str(q['obs']) in t['f']][0]
    m=np.abs(y);n=54;pk=np.array([np.percentile(z,98) for z in np.array_split(m,n)]);pk=(pk/pk.max()*99).astype(int)
    out[k['sci']]=dict(k=key,d=round(len(y)/SR,2),w=pk.tolist(),by=re.sub(r'\s+',' ',c['user']).strip(),lic=LIC[c['lic']],url=f"https://www.inaturalist.org/observations/{c['obs']}",zhAt='臺灣錄音' if c['tw'] else '同種，國外錄音',idAt='direkam di Taiwan' if c['tw'] else 'direkam di luar Taiwan',note=(c['date'] or '')+(f"；BirdNET {t['v']}" if k['model'] else ''))
json.dump(out,open('callpack.json','w'),ensure_ascii=False);print(len(out),'calls',sum(os.path.getsize(f"out/c/{c['k']}.mp3") for c in out.values())//1024,'KB','TW',sum(c['zhAt'][:2]=='臺灣' for c in out.values()))
