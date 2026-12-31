# Can the words be read against the real picture behind the glass?  For every page, at several times of day, measures the contrast
# (WCAG formula) between each line of text and what is painted right around its strokes: the page is photographed twice, with the
# letters and with only their shadows, the difference gives the strokes, and the two pixels around them are what the eye compares.
# python3 -m http.server 8765 must be running in the repo root.  Usage: contrast.py [times] [pages] [limit]
import asyncio,sys,os,io
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
TIMES=(sys.argv[1] if len(sys.argv)>1 else '08:30,12:00,17:02,21:30').split(',');PAGES=(sys.argv[2] if len(sys.argv)>2 else 'today,today:330,today:900,calendar,calendar:700,calendar@people,calendar@agenda,calendar@agenda:900,weather,weather:700,weather:1400,pay,pay:600,more,more:700,more:1500').split(',');TOP=int(sys.argv[3]) if len(sys.argv)>3 else 25
ROOT=os.path.dirname(os.path.abspath(__file__));BASE='http://localhost:'+os.environ.get('PORT','8765');PAY="Object.assign(SAL,{enabled:true,base:33060,meal:2400,transport:1200,position:900,union:100,welfare:150,laborIns:1000,healthIns:800,night:480,nightPolicy:'prorated'});normalizeSal();"
TXT="""()=>{const o=[],w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;const op=e=>{let k=1;for(;e&&e!==document.body;e=e.parentElement)k*=+getComputedStyle(e).opacity;return k};
while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement,c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none'||e.closest('svg,[aria-hidden="true"],:disabled'))continue;const k=op(e);if(k<.55)continue;
const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects()){if(q.width<5||q.height<6||q.bottom<4||q.top>innerHeight-4||q.bottom>innerHeight-84&&!e.closest('.v4-nav')||q.left<0||q.right>innerWidth)continue;const cs=c.webkitTextFillColor||c.color,m=cs.match(/[\\d.]+(?:e-?\\d+)?/g).map(Number);if(cs.startsWith('color('))for(let i=0;i<3;i++)m[i]*=255;if((m[3]??1)<.2)continue;
const hit=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(!hit||!(e===hit||e.contains(hit)||hit.contains(e)))continue;
o.push({t:n.data.trim().slice(0,22),k:(e.getAttribute('class')||e.tagName).slice(0,26)+' < '+(e.parentElement?.getAttribute('class')||'').slice(0,26),x:q.left,y:q.top,w:q.width,h:q.height,c:m.slice(0,3),a:(m[3]??1)*k,s:parseFloat(c.fontSize),b:+c.fontWeight})}}return o}"""
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
lum=lambda c:.2126*lin(c[...,0])+.7152*lin(c[...,1])+.0722*lin(c[...,2])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);bad=[];n=0
        for T in TIMES:
            c=await b.new_context(viewport={"width":360,"height":703},device_scale_factor=2,is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith((BASE,'data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script("localStorage.setItem('myshift.glass','{\"keep\":1}')");await pg.add_init_script(path=ROOT+"/seed.js");await pg.add_init_script(path=ROOT+"/wild-fixture.js");await pg.clock.set_fixed_time(f"2026-12-24T{T}:00+08:00")
            await pg.goto(BASE+"/index.html");await pg.wait_for_timeout(2500);await pg.evaluate(open(ROOT+"/fixture.js").read());await pg.evaluate(PAY+"render()");await pg.wait_for_timeout(4500)
            await pg.add_style_tag(content="html.ct body *{color:transparent!important;-webkit-text-fill-color:transparent!important}*{animation-play-state:paused!important;transition:none!important}")
            tab=None
            for P in PAGES:
                name,_,y=P.partition(':');page,_,view=name.partition('@')
                if name!=tab: await pg.evaluate(f"UI_CAL_VIEW='{view or 'month'}';UI_TAB='{page}';render()");await pg.wait_for_timeout(1900);tab=name
                await pg.evaluate(f"window.scrollTo(0,{y or 0})");await pg.wait_for_timeout(900)
                tx=await pg.evaluate(TXT);shot=lambda raw:np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).astype(float)/255
                A=shot(await pg.screenshot());await pg.evaluate("document.documentElement.classList.add('ct')");await pg.wait_for_timeout(120);B=shot(await pg.screenshot());await pg.evaluate("document.documentElement.classList.remove('ct')")
                diff=np.abs(A-B).max(-1);La=lum(A)
                for q in tx:
                    x0,y0,x1,y1=[int(round(v*2)) for v in(q['x'],q['y'],q['x']+q['w'],q['y']+q['h'])];x0=max(3,x0);y0=max(3,y0);d=diff[y0:y1,x0:x1]
                    if d.size<120: continue
                    peak=np.quantile(d,.98)
                    if peak<.05: continue # nothing is drawn here (covered, or still loading)
                    m=d>peak*.5;big=np.pad(m,3);ring=np.zeros_like(big)
                    for dx in range(-3,4):
                        for dy in range(-3,4):
                            if dx*dx+dy*dy<=9: ring|=np.roll(np.roll(big,dx,1),dy,0)
                    near=np.zeros_like(big) # the soft edge of the letters themselves is not background
                    for dx in(-1,0,1):
                        for dy in(-1,0,1): near|=np.roll(np.roll(big,dx,1),dy,0)
                    ring=(ring&~near)[3:-3,3:-3];bg=La[y0:y1,x0:x1][ring]
                    if bg.size<20: continue
                    n+=1;fg=float(lum(np.array(q['c'])[None]/255)[0]);bL=float(np.quantile(bg,.7 if fg>bg.mean() else .3));f=fg*q['a']+bL*(1-q['a']);r=(max(f,bL)+.05)/(min(f,bL)+.05);seen=float(np.quantile(La[y0:y1,x0:x1][d>peak*.8],.8 if fg>bL else .2));rs=(max(seen,bL)+.05)/(min(seen,bL)+.05)
                    if rs<r*.5 and q['s']>=14: r=rs # something lies over the letters and dims them
                    r=r;large=q['s']>=24 or q['s']>=18.6 and q['b']>=700;need=3 if large else 4.5
                    if r<need: bad.append((r/need,round(r,2),need,T,P,q['t'],q['k'],'text '+str([round(v) for v in q['c']]),'around '+str([round(float(v)*255) for v in A[y0:y1,x0:x1][ring].mean(0)])))
            await c.close()
        bad.sort();print('lines measured:',n,' below the limit:',len(bad));[print(' ',*q[1:],sep=' | ') for q in bad[:TOP]];await b.close()
asyncio.run(main())
