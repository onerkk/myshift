import json,sys,subprocess,os,re
D={o['id']:o for o in json.load(open('/home/claude/eco/ob.json'))}
def links(i):
    return {(re.search(r'format="([^"]+)"',a).group(1) if 'format' in a else '')+('.'+b.rsplit('.',1)[-1]):b for a,b in D[i]['fmt']}
def get(i,pref=('hd.mp4','source.mp4','hd.webm','sd.mp4')):
    f=f'/home/claude/eco/ob/{i}.mp4'
    if os.path.exists(f) and os.path.getsize(f)>1e5:return f
    L=links(i)
    for p in pref:
        if p in L:
            r=subprocess.run(['curl','-s','-f','-L','-m','280','-A','myshift-eco/1.0 (+https://github.com/onerkk/myshift)','-o',f,L[p]])
            if r.returncode==0:return f
    return None
if __name__=='__main__':
    for i in sys.argv[1:]:
        f=get(i)
        if f:
            p=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate,codec_name:format=duration,size,bit_rate','-of','csv=p=0',f],capture_output=True,text=True).stdout.replace('\n',' ')
            print(i,D[i]['t'][0][:50],p,D[i]['lic'],[c for c in D[i]['cam'] if 'camera' in c],flush=True)
        else:print(i,'FAIL',links(i).keys())
