"""Real touches on the local scenery: the header window, the Today window and the full panorama.
   Photos of places come from Wikimedia; this check serves local copies (PHOTOS=folder with <id>.jpg) or a drawn stand-in, so nothing is downloaded.
   python3 -m http.server 8765 --directory .   then   python3 scripts/preview/touch-vista.py [outdir]"""
import asyncio,io,json,os,sys,urllib.parse
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/vista';os.makedirs(OUT,exist_ok=True)
PHOTOS=os.environ.get('PHOTOS','');STUB=open(ROOT+'/scripts/preview/fb-stub.js').read();ITEMS={r[5]:r for r in json.load(open(ROOT+'/images/scene/index.json'))['items']};ok=bad=0
def check(name,c,more=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print('✗',name,more)
def drawn():
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(1280,853),(150,190,225));d=ImageDraw.Draw(im);d.rectangle((0,560,1280,853),fill=(96,120,70));d.rectangle((430,300,850,600),fill=(178,84,60));b=io.BytesIO();im.save(b,'JPEG');return b.getvalue()
DRAWN=drawn()
WX="""(la,lo,t)=>{const T=Date.now(),h=[...Array(48)].map((_,i)=>{const d=new Date(T+i*36e5);d.setMinutes(0,0,0);const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':00'}),a=v=>h.map(()=>v);
 wxData={temp:22,code:2,source:'Open-Meteo',provider:'open-meteo',updatedAt:T,sourceTime:T,lat:la,lon:lo,locationSource:'manual',place:{town:t,display:t},hTime:h,hTemp:a(22),hCode:a(2),hPrec:a(20),hRain:a(0),hWind:a(9),hGust:a(18),hHum:a(66),hCloud:a(40),hPopSource:a('cwa'),_cwaScope:'town',days:h.slice(0,7).map((x,i)=>({date:x.slice(0,10),code:2,hi:26,lo:18}))};render()}"""
async def page(b,w=360,h=703,dpr=1,init='',photos=True,index=True,rm='no-preference',time='2026-12-24T10:20:00+08:00',wiki=None,sw='block'):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,is_mobile=w<900,has_touch=True,locale='zh-TW',timezone_id='Asia/Taipei',service_workers=sw,reduced_motion=rm);g=await c.new_page();g.er=[];g.asked=[]
    g.on('pageerror',lambda e:g.er.append(str(e)[:300]));g.on('console',lambda m:g.er.append(m.text[:200]) if m.type=='error' and 'ERR_FAILED' not in m.text and '404' not in m.text else None)
    async def rt(r):
        u=r.request.url
        if '/vendor/firebase/' in u: return await r.fulfill(body=STUB if 'app-compat' in u else '',content_type='application/javascript')
        if 'wikimedia.org/wikipedia' in u:
            g.asked.append(u)
            if not photos: return await r.abort()
            n=urllib.parse.unquote(u.split('?')[0]).split('/');f=(n[-2] if '/thumb/' in u else n[-1]).replace('_',' ');p=os.path.join(PHOTOS,str((ITEMS.get(f) or ['none'])[0])+'.jpg')
            return await r.fulfill(body=open(p,'rb').read() if PHOTOS and os.path.exists(p) else DRAWN,content_type='image/jpeg',headers={'access-control-allow-origin':'*'})
        if 'wikipedia.org' in u:
            g.asked.append(u);return await (r.fulfill(json=wiki,headers={'access-control-allow-origin':'*'}) if wiki else r.abort())
        if 'images/scene/index.json' in u and not index: return await r.abort()
        return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
    await g.route('**/*',rt);await g.add_init_script(path=ROOT+'/scripts/preview/seed.js') if os.path.exists(ROOT+'/scripts/preview/seed.js') else await g.add_init_script("if(!localStorage.getItem('sb_s'))localStorage.setItem('sb_s',JSON.stringify({step:'cal',unit:'研磨股C班',rt:'4on2off',sd:'2026-12-01',yr:2026,mo:12}))")
    if init: await g.add_init_script(init)
    await g.clock.set_fixed_time(time);await g.goto('http://localhost:8765/index.html');await g.wait_for_timeout(2600);return c,g
V=lambda g,s:g.evaluate(s)
async def ready(g,ms=14000):
    try: await g.wait_for_function("window.MyShiftVista&&MyShiftVista.ready&&getComputedStyle(document.getElementById('nature-sky')).opacity<.05",timeout=ms);return True
    except Exception: return False
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        # 1. no place chosen yet: still a real, named scene
        c,g=await page(b);check('without a place a famous scene is shown',await ready(g) and await V(g,"!MyShiftVista.shown.generic"),await V(g,"JSON.stringify([MyShiftVista.ready,MyShiftVista.sites.length])"));check('and the header says how to get a local one','選擇地點' in await V(g,"document.querySelector('.sky-caption').textContent"))
        # 2. a place is known
        await g.evaluate("a=>("+WX+")(...a)",[23.319,120.266,'鹽水區']);await g.wait_for_timeout(1200);check('the scene moves to the chosen place',await ready(g) and await V(g,"MyShiftVista.shown.distance<16"),await V(g,"MyShiftVista.shown&&MyShiftVista.shown.zh+MyShiftVista.shown.distance"))
        kinds=await V(g,"new Set(MyShiftVista.sites.map(s=>s.kind)).size");check('nearby list is long and mixed',await V(g,"MyShiftVista.sites.length")>=8 and kinds>=4,kinds)
        n=len(g.asked);await V(g,"render();render()");await g.wait_for_timeout(500);check('drawing the page again asks for nothing',len(g.asked)==n)
        await V(g,"scrollTo(0,0)");await g.wait_for_timeout(900)
        cov=await V(g,"(()=>{const r=document.querySelector('.r-free').getBoundingClientRect(),o=[];for(const fx of[.2,.5,.75])for(const fy of[.15,.5,.8]){const e=document.elementFromPoint(r.left+r.width*fx,r.top+r.height*fy);o.push(e.closest('.r-free')?0:1)}return [o.reduce((a,b)=>a+b,0),Math.round(r.height)]})()");check('nothing covers the open scene on the first screen',cov[0]==0 and cov[1]>=96,cov);await g.screenshot(path=OUT+'/window.jpg',type='jpeg',quality=84)
        check('filmed birds may fly over it',await V(g,"!!(MyShiftVista.framed)"))
        # 3. panorama by the place chip
        await V(g,"scrollTo(0,0)");await g.wait_for_timeout(300);await g.tap('.x-site');await g.wait_for_timeout(1500);check('the place chip opens the panorama',await V(g,"MyShiftVista.isOpen"))
        check('the interface is out of the way',float(await V(g,"getComputedStyle(document.getElementById('app')).opacity"))<.05 and await V(g,"document.getElementById('app').inert"))
        cdp=await c.new_cdp_session(g)
        async def T(k,pts): await cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
        async def drag(a,z,s=10,gap=18):
            await T('touchStart',[a])
            for q in range(1,s+1): await T('touchMove',[(a[0]+(z[0]-a[0])*q/s,a[1]+(z[1]-a[1])*q/s)]);await g.wait_for_timeout(gap)
            await T('touchEnd',[])
        a0=await V(g,"MyShiftVista._cam.pan");await drag((250,320),(190,322));await g.wait_for_timeout(500);a1=await V(g,"MyShiftVista._cam.pan");check('a drag looks around',a1>a0,(a0,a1));i0=await V(g,"MyShiftVista.index")
        check('a short drag stays at this place',i0==await V(g,"MyShiftVista.index"))
        for _ in range(9):
            await drag((330,320),(30,322),8,14);await g.wait_for_timeout(260)
            if await V(g,"MyShiftVista.index")!=i0: break
        await g.wait_for_timeout(1500);check('pulling past the edge goes to the next place',await V(g,"MyShiftVista.index")!=i0);await ready(g)
        await g.evaluate("document.querySelector('.x-vista').classList.remove('quiet')")
        await g.tap('.x-vista [data-light=night]');await g.wait_for_timeout(1600);check('night can be tried, and is labelled as simulated','模擬' in await V(g,"document.querySelector('.x-vista .say').textContent+document.querySelector('.x-vista .by').textContent"));await g.screenshot(path=OUT+'/night.jpg',type='jpeg',quality=84)
        await g.tap('.x-vista [data-site="2"]');await g.wait_for_timeout(1800);check('a thumbnail goes straight there',await V(g,"MyShiftVista.index")==2)
        by=await V(g,"(()=>{const a=document.querySelector('.x-vista .by a');return a?[a.textContent,a.href]:null})()");check('the photographer is credited with a link',by and by[0] and by[1].startswith('https://commons.wikimedia.org/wiki/File:'),by)
        await g.tap('.x-vista [data-v=pin]');pin=await V(g,"localStorage.getItem('myshift.vista.pin')");check('a place can be pinned',pin==await V(g,"MyShiftVista.shown.id"),pin)
        await g.tap('.x-vista [data-v=info]');await g.wait_for_timeout(500);check('the introduction opens and survives no network',await V(g,"!document.querySelector('.x-vista .about').hidden&&document.querySelector('.x-vista .about').textContent.length>6"))
        await g.touchscreen.tap(180,250);await g.wait_for_timeout(250);check('a tap outside closes it',await V(g,"document.querySelector('.x-vista .about').hidden"))
        await g.wait_for_timeout(6200);check('left alone, the buttons fade and only the place remains',await V(g,"document.querySelector('.x-vista').classList.contains('quiet')"));await g.screenshot(path=OUT+'/quiet.jpg',type='jpeg',quality=84)
        await g.touchscreen.tap(180,300);await g.wait_for_timeout(300);check('one tap brings them back',not await V(g,"document.querySelector('.x-vista').classList.contains('quiet')"))
        small=await V(g,"[...document.querySelectorAll('.x-vista button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43||r.width<34)}).map(e=>e.getAttribute('aria-label'))");check('buttons are big enough to press',not small,small)
        # the weather theatre: every scene can be reached, the slideshow moves on by itself, and touching a scene stops it
        await g.evaluate("document.querySelector('.x-vista').classList.remove('quiet')");live=await V(g,"WxFx._debug().mode");seen=[]
        for k in await V(g,"MyShiftVista.scenes.filter(s=>s.g==='w').map(s=>s.k)"):
            await g.evaluate("k=>document.querySelector(`.x-vista [data-light=${k}]`).click()",k);await g.wait_for_timeout(260);seen.append([k,await V(g,"(()=>{const d=WxFx._debug(),b=document.querySelector('.x-vista .lights [aria-pressed=true]'),r=b.getBoundingClientRect();return[d.active,d.held,b.dataset.light,document.querySelector('.nature-preview-hud')?.hidden!==false]})()")])
        check('all weather scenes play in the panorama without the old floating bar',all(v==[k,True,k,True] for k,v in seen),[x for x in seen if x[1]!=[x[0],True,x[0],True]])
        # the night sky is tonight's: bright stars carry their names, and touching one draws the constellations
        await g.evaluate("document.querySelector('.x-vista [data-light=night]').click()");n=0
        for _ in range(8):
            await g.wait_for_timeout(900);n=await V(g,"document.querySelectorAll('.x-vista .stars button').length")
            if n: break
            await V(g,"MyShiftVista.step(1)")
        check('stars of tonight are named',n>0,n)
        if n:
            await g.evaluate("document.querySelector('.x-vista').classList.remove('quiet');document.querySelector('.x-vista .stars button').click()");await g.wait_for_timeout(900);check('touching a star draws the constellations and says where it stands',await V(g,"!!document.querySelector('.x-vista .stars svg path')?.getAttribute('d')&&/仰角/.test(document.querySelector('.x-vista .say').textContent)"),await V(g,"document.querySelector('.x-vista .say').textContent"))
        await g.evaluate("document.querySelector('.x-vista [data-light=day]').click()");await g.wait_for_timeout(900);check('no star names by day',await V(g,"document.querySelectorAll('.x-vista .stars button').length")==0)
        await g.evaluate("document.querySelector('.x-vista [data-light=storm]').click()");await g.wait_for_timeout(900);await g.evaluate("document.querySelector('.x-vista .lights').scrollLeft=0");await g.wait_for_timeout(300);await g.evaluate("document.querySelector('.x-vista').classList.remove('quiet')");await g.tap('.x-vista [data-v=play]');await g.wait_for_timeout(500);a=await V(g,"[MyShiftVista.playing,MyShiftVista.scene]");await g.wait_for_timeout(9300);z=await V(g,"[MyShiftVista.playing,MyShiftVista.scene]");check('the slideshow moves on by itself',a==[True,'typhoon'] and z==[True,'hail'],[a,z])
        await g.evaluate("document.querySelector('.x-vista [data-light=now]').click()");await g.wait_for_timeout(300);check('choosing a scene stops it and brings back the real weather',await V(g,"[MyShiftVista.playing,WxFx._debug().active,WxFx._debug().held,WxFx._debug().staged]")==[False,live,False,False],await V(g,"[MyShiftVista.playing,WxFx._debug().active]"));await g.evaluate("document.querySelector('.x-vista [data-light=typhoon]').click()");await g.wait_for_timeout(300)
        await g.keyboard.press('Escape');await g.wait_for_timeout(900);check('leaving in the middle of a typhoon ends the typhoon',await V(g,"[WxFx._debug().active,WxFx._debug().held,WxFx._debug().staged]")==[live,False,False],await V(g,"JSON.stringify(WxFx._debug()).slice(0,200)"));check('leaving restores the app and the live weather',not await V(g,"MyShiftVista.isOpen") and not await V(g,"document.getElementById('app').inert") and float(await V(g,"getComputedStyle(document.getElementById('app')).opacity"))>.95);check('no page errors',not g.er,g.er);await c.close()
        # 4. pinned place and last place are used at the next start, before any weather arrives
        c,g=await page(b,init=f"localStorage.setItem('myshift.vista.pin','{pin}');localStorage.setItem('myshift.vista.at','23.32,120.27')");check('next start opens on the pinned place at once',await ready(g) and await V(g,"MyShiftVista.shown.id")==pin,await V(g,"(MyShiftVista.shown||{}).zh"));await c.close()
        # 4b. sharing: the real place is the background of the poster and the wallpaper
        c,g=await page(b,init="localStorage.setItem('myshift.vista.at','23.32,120.27')");await g.evaluate("a=>("+WX+")(...a)",[23.319,120.266,'鹽水區']);await ready(g);before=await V(g,"JSON.stringify(SkyGL._debug().size)")
        shot='''(async()=>{const old=window.__src||'';for(let i=0;i<120;i++){const m=document.querySelector('#share-preview-frame img');if(m&&m.src&&m.src!==old){window.__src=m.src;const b=await (await fetch(m.src)).blob(),q=await createImageBitmap(b,{resizeWidth:90,resizeHeight:195}),c=document.createElement('canvas');c.width=90;c.height=195;const x=c.getContext('2d');x.drawImage(q,0,0);const d=x.getImageData(0,4,90,40).data;let r=0,g=0,l=0;for(let k=0;k<d.length;k+=4){r+=d[k];g+=d[k+2];l+=d[k]+d[k+1]+d[k+2]}const n=d.length/4;return{w:m.naturalWidth,h:m.naturalHeight,type:b.type,red:r/n,blue:g/n,light:l/n/3,note:document.querySelector('.share-content-note').textContent,name:MyShiftVista.now().name}}await new Promise(r=>setTimeout(r,250))}return null})()'''
        await V(g,"MyShiftShare.open(2026,12)");p1=await V(g,shot);check('the poster opens with the real place, as a photograph',p1 and p1['w']==3840 and p1['type']=='image/jpeg' and p1['name'] in p1['note'],p1)
        await V(g,"MyShiftShare.changeFormat('wall')");w1=await V(g,shot);check('the wallpaper fills a phone',w1 and [w1['w'],w1['h'],w1['type']]==[1440,3120,'image/jpeg'],w1)
        await g.tap('.x-lightbar button:nth-child(1)');w2=await V(g,shot);await g.tap('.x-lightbar button:nth-child(3)');w3=await V(g,shot)
        check('blue sky by day, warm in the evening, dark at night',w1 and w2 and w3 and w2['blue']-w2['red']>25 and w1['red']>=w1['blue'] and w3['light']<w2['light']*.4,[w1,w2,w3])
        await g.tap('.x-other');w4=await V(g,shot);check('another place changes the picture and its name',w4 and w4['name']!=w3['name'] and w4['name'] in w4['note'],w4)
        await V(g,"document.querySelector('.share-close').click()");await g.wait_for_timeout(1800);check('the background behind the app is untouched by the big picture',await V(g,"JSON.stringify(SkyGL._debug().size)")==before,[before,await V(g,"JSON.stringify(SkyGL._debug())")]);check('no errors while sharing',not g.er,g.er);await c.close()
        # 5. failures
        c,g=await page(b,photos=False,init="localStorage.setItem('myshift.vista.at','23.32,120.27')");check('photos unreachable: the built-in scene',await ready(g) and await V(g,"MyShiftVista.shown.id")=='home',await V(g,"(MyShiftVista.shown||{}).id"));big={u for u in g.asked if '/250px-' not in u};check('tries a few, not all',len(big)<=5,len(big));await c.close()
        c,g=await page(b,index=False,init="localStorage.setItem('myshift.vista.at','23.32,120.27')");check('index unreachable: still a scene, no crash',await ready(g) and not g.er,g.er);await c.close()
        c,g=await page(b,init="const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:o.call(this,k,...a)}");await g.evaluate("a=>("+WX+")(...a)",[23.319,120.266,'鹽水區']);await g.wait_for_timeout(1500);px=await V(g,"(()=>{const c=document.getElementById('nature-sky'),x=c.getContext('2d').getImageData(c.width/2|0,c.height*.8|0,1,1).data;return[...x]})()");check('no WebGL: the still background is drawn',px[3]==255 and not g.er,(px,g.er));await g.screenshot(path=OUT+'/nogl.jpg',type='jpeg',quality=80);await c.close()
        c,g=await page(b,rm='reduce',init="localStorage.setItem('myshift.vista.at','23.32,120.27')");await g.wait_for_timeout(2500);check('reduced motion: scene without movement',await ready(g));k=await V(g,"MyShiftVista._cam.x");await g.wait_for_timeout(700);check('and it holds still',k==await V(g,"MyShiftVista._cam.x"));await c.close()
        # 6. widths
        for w,h in [(320,640),(412,915),(703,360),(1440,900)]:
            c,g=await page(b,w,h,init="localStorage.setItem('myshift.vista.at','23.32,120.27')");await g.evaluate("a=>("+WX+")(...a)",[23.319,120.266,'鹽水區']);await ready(g);await V(g,"MyShiftVista.enter()");await g.wait_for_timeout(1500)
            o=await V(g,"(()=>{const o=[];document.querySelectorAll('.x-vista button,.x-vista h2,.x-vista p').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&!e.closest('.strip,.lights')&&!e.matches('.say')&&(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1||r.top<-1))o.push((e.className||e.dataset.v||e.tagName)+Math.round(r.right))});const a=[...document.querySelectorAll('.x-vista .lights>*,.x-vista .hr>*,.x-vista .strip')].map(e=>e.getBoundingClientRect());for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i].width&&a[j].width&&a[i].left<a[j].right-1&&a[j].left<a[i].right-1&&a[i].top<a[j].bottom-1&&a[j].top<a[i].bottom-1)o.push('overlap'+i+j);return o})()");check(f'panorama fits {w}x{h}',not o and not g.er,(o,g.er));await g.screenshot(path=f'{OUT}/p{w}.jpg',type='jpeg',quality=84);await c.close()
        print(f'{ok} ok, {bad} bad');await b.close()
asyncio.run(main())
