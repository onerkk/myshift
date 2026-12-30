# Can every word be read?  Opens each page and panel in both languages at several widths and lists words that are cut off,
# pressed against the edge of their card, or hidden behind an icon.  python3 -m http.server 8765 must be running in the repo root.
# Usage: text-fit.py [widths] [langs] [screens]      e.g. text-fit.py 320,360 id today,weather
import asyncio,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));A=sys.argv[1:]+['']*3
WIDTHS=[int(w) for w in (A[0] or '320,360,412,1440').split(',')];LANGS=(A[1] or 'zh,id').split(',');ONLY=A[2].split(',') if A[2] else None
TIDE=open(ROOT+'/touch-panels.py').read().split('TIDE="""')[1].split('"""')[0]
PAY="Object.assign(SAL,{enabled:true,base:33060,meal:2400,transport:1200,position:900,union:100,welfare:150,laborIns:1000,healthIns:800,night:480,nightPolicy:'prorated'});normalizeSal();" # invented figures, same as tests/helpers/payslips.cjs
page=lambda t:f"UI_TAB='{t}';render()"
# 六種官方警特報同時出現、每一句都用最長的寫法
WARN='''const t=Date.now(),w=(kind,at,rank,color,title,o={})=>({kind,at,rank,color,title,names:[],criteria:'24小時累積雨量達350毫米以上或3小時累積雨量達200毫米以上',body:'受東北季風及華南雲雨區影響，臺南市、高雄市山區有局部大雨或豪雨發生的機率。',advice:'山區請慎防坍方、落石及溪水暴漲，低窪地區請慎防積水。',from:t-36e5,to:t+30*36e5,sent:t,id:kind,origin:kind,county:'臺南市',town:'鹽水區',...o});
 wxData.positionAt=t;localWarnings={lat:wxData.lat,lon:wxData.lon,county:'臺南市',town:'鹽水區',checkedAt:t,known:[],list:[w('storm','here',2,'橙','雷雨即時訊息',{criteria:''}),w('heavyRain','here',4,'紅','超大豪雨特報'),w('strongWind','here',2,'橙','陸上強風特報',{criteria:'平均風9級以上或陣風11級以上'}),w('cold','county',1,'黃','低溫特報',{names:['山區']}),w('fog','here',1,'黃','濃霧特報',{criteria:''}),w('heat','other',2,'橙','高溫資訊',{names:['玉井區','楠西區','南化區','左鎮區','大內區','山上區','官田區','六甲區']})]};'''
WILD=page('today')+";MyShiftWild.open({tab:'%s'})"
SCREENS=[('today',page('today'),'.app-shell'),('calendar',page('calendar'),'.app-shell'),('people',"UI_CAL_VIEW='people';"+page('calendar'),'.app-shell'),('agenda',"UI_CAL_VIEW='agenda';"+page('calendar'),'.app-shell'),('month',"UI_CAL_VIEW='month';"+page('calendar'),None),
 ('pay',page('pay')+";setTimeout(()=>document.querySelectorAll('.v4-pay details').forEach(d=>d.open=true),500)",'.app-shell'),('weather',page('weather'),'.app-shell'),('alerts',WARN+page('weather')+";setTimeout(()=>document.querySelectorAll('.v4-alert-more').forEach(d=>d.open=true),300)",'.v4-alerts'),('alerts-off',"localWarnings=null;render()",None),('more',page('more'),'.app-shell'),
 ('day',"S.yr=2026;S.mo=12;S.modal={y:2026,m:12,d:24};"+page('calendar'),'#mr .modal-bg'),('day-off',"S.modal={y:2026,m:12,d:26};render()",'#mr .modal-bg'),('close-day',"S.modal=null;render()",None),
 ('salary',"UI_TAB='pay';render();setTimeout(()=>document.querySelector('.x-set').click(),400)",'.modal-bg'),('salary-close',"S.showSal=false;S.modal=null;render()",None),
 ('prefs',"openUserPrefs()",'.modal-bg,dialog[open],.v4-dlg'),('fresh',None,None),
 ('stats',page('today')+";setTimeout(()=>document.querySelector('.x-tools [data-a=stats]').click(),500)",'.modal-bg'),('fresh2',None,None),
 ('help',page('more')+";S.showH=true;render();setTimeout(()=>document.querySelectorAll('.x-help details').forEach(d=>d.open=true),500)",'.modal-bg'),('fresh3',None,None),
 ('hourly',"showWxDetail()",'.wx-detail'),('fresh4',None,None),('tide',TIDE,'.wx-detail'),('fresh5',None,None),
 ('finder',page('today')+";setTimeout(()=>document.querySelector('[data-find]').click(),400)",'dialog[open]'),('fresh6',None,None),('place',"openWxLocation()",'#wx-location-dialog'),('fresh7',None,None),
 ('wild',WILD%'now','dialog.wl-view'),('wild-month',"document.querySelector('.wl-view [data-w=when]').click()",'dialog.wl-view'),('wild-bloom',"document.querySelector('[data-tab=bloom]').click()",'dialog.wl-view'),('wild-new',"document.querySelector('[data-tab=new]').click()",'dialog.wl-view'),('wild-live',"document.querySelector('[data-tab=live]').click()",'dialog.wl-view'),('fresh9',None,None),
 ('news',"MyShiftUpdate.news(true)",'dialog.x-news'),('fresh10',None,None),
 ('ical',"localStorage.setItem('myshift.ical.sent','{\"20270102-shift\":\"x\"}');MyShiftCal.open()",'dialog.x-ical'),('fresh11',None,None),
 ('bolt',page('today')+";(()=>{const p=MyShiftBolt,t=Date.now(),L=[];p.near({lat:23.32,lon:120.26});for(let i=0;i<14;i++)L.push({t:t-(26-i*1.8)*6e4,lat:23.62-i*.018,lon:120.28,ground:i%2===0});p._set({list:L,end:t-6e4});(function f(n){const e=document.querySelector('[data-bolt-card]');e?e.scrollIntoView({block:'center'}):n&&setTimeout(()=>f(n-1),100)})(12)})()",'[data-bolt-card]'),('fresh12',None,None),
 ('share',"MyShiftShare.open(2026,12)",'.share-sheet'),('fresh8',None,None),('annual',"UI_TAB='pay';render();setTimeout(()=>document.querySelector('.v4-al').click(),400)",'dialog[open],.modal-bg,.v4-dlg'),('fresh13',None,None),
 ('setup',"S.step='type';render()",'.v4-setup'),('setup-shift',"document.querySelector('[data-a=pick]').click()",'.v4-setup.wiz'),('setup-day',"document.querySelector('.v4-opts .v4-opt').click()",'.v4-setup.wiz'),('fresh14',None,None)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);total=0
        for W in WIDTHS:
            c=await b.new_context(viewport={"width":W,"height":703 if W<900 else 900},device_scale_factor=1,is_mobile=W<900,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:200]));stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.add_init_script(path=ROOT+"/wild-fixture.js");await pg.clock.set_fixed_time("2026-12-24T10:30:00+08:00")
            async def load(L):
                await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2200);await pg.evaluate(open(ROOT+"/fixture.js").read());await pg.evaluate(open(ROOT+"/text-fit.js").read()+";0");await pg.evaluate(f"lang='{L}';{PAY}render()")
            for L in LANGS:
                await load(L)
                for name,js,sel in SCREENS:
                    if ONLY and name not in ONLY and sel: continue
                    if js is None:
                        if not ONLY: await load(L)
                        continue
                    if ONLY and sel and name not in('today','calendar','people','agenda','pay','weather','alerts','more') and name[:5]!='wild-': await load(L)
                    try: await pg.evaluate("()=>{"+js+"}")
                    except Exception as e: print(W,L,name,'could not open:',str(e)[:160]);continue
                    if not sel: continue
                    await pg.wait_for_timeout(5000 if name=='share' else 1700);r=await pg.evaluate("s=>[document.querySelectorAll(s).length,__fit(s),document.documentElement.scrollWidth-innerWidth]",sel)
                    if not r[0]: print(W,L,name,'nothing opened')
                    if r[2]>0: print(W,L,name,'page is',r[2],'px too wide')
                    for k,e,s,x in r[1]:
                        if k!='dots': total+=1
                        if k!='dots' or os.environ.get('DOTS'): print(W,L,name,k,'|',s,'|',e,'<-',x)
            if errs: print(W,'page errors',errs[:3])
            await c.close()
        print('unreadable words:',total);await b.close();return total
sys.exit(1 if asyncio.run(main()) else 0)
