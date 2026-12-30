import json,re,subprocess,os,time,sys
d=json.load(open('/home/claude/eco/fl_37180297N08.json'))
want=['Platalea minor','Egretta garzetta','Himantopus','Anas crecca','Otus lettia','Hydrophasianus','黑冠麻鷺','Tachybaptus','Gallinula','Spatula clypeata','Fulica atra','Charadrius','Butorides','Butastur','Xeruca','Hipposideros','Psilopogon','Hypothymis','Lonchura','Mecopoda','褐林鴞','Dendrocopos','Papilio','Graphium','Euploea','Mauremys','Martes','Copsychus','Myotis','Aix']
L=[]
for w in want:
    for x in d.values():
        if w in str(x['title']):L.append((w,x['id'],x['title']))
json.dump(L,open('/home/claude/eco/fl_want.json','w'),ensure_ascii=False);print(len(L))
for w,i,t in L:
    f=f'/home/claude/eco/fl/{i}.mp4'
    if not(os.path.exists(f) and os.path.getsize(f)>50000):
        r=subprocess.run(['curl','-s','-f','-L','-m','200','-A','Mozilla/5.0 (compatible; myshift-eco/1.0; +https://github.com/onerkk/myshift)','-o',f,f'https://www.flickr.com/video_download.gne?id={i}'],capture_output=True)
        time.sleep(1)
    p=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate:format=duration,size','-of','csv=p=0',f],capture_output=True,text=True).stdout.replace('\n',' ')
    print(i,t[:44],'|',p,flush=True)
