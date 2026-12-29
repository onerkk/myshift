# Does it rain on screen when it rains outside?  python3 -m http.server 8765 must be running in the repo root.  touch-rain.py [screenshot prefix]
import asyncio,json,os,sys
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));SHOT=sys.argv[1] if len(sys.argv)>1 else ''
SET="""([pay,tab])=>{const now=Date.now(),iso=m=>new Date(now-m*60000).toISOString(),lat=wxData.lat,lon=wxData.lon;wxData.temp=13;wxData.updatedAt=wxData.sourceTime=now;wxData.positionAt=now;wxData.code=wxData.codeModel=pay.model??3;localStorage.setItem('_wxPos',JSON.stringify({lat,lon,ts:now}));localStorage.removeItem('_rainWet');for(const k in _wetReadings)delete _wetReadings[k];
 const gauge=pay.r10==null?null:{stationName:'國一N288K',stationId:'CAN010',distanceKm:pay.km??2.6,rain10Min:pay.r10,rain1h:pay.r1??pay.r10,rain3h:pay.r1??pay.r10,rain24h:pay.r1??pay.r10,obsTime:iso(6)};
 const text=pay.text==null?null:{kind:'observation',stationName:'國一N288K',stationId:'CAN010',distanceKm:pay.km??2.6,obsTime:iso(6),time:iso(6),temperature:12.9,humidity:pay.hum??97,windKmh:17,windDirection:30,weather:pay.text,weatherText:pay.text,cloud:null,sourceDataset:'O-A0003-001'};
 typhoonData={ok:true,_clientSource:'cwa-data-worker',_clientFetchedAt:now,_clientLat:lat,_clientLon:lon,officialAlerts:[],weatherWarnings:[],typhoons:[],earthquakes:[],rainObservation:gauge,weatherObservation:text};wxData.obs=null;_takeWorkerReading(wxData,typhoonData);if(!text)WxBlend.rebuild(wxData);wxData.code=wxData.codeModel=pay.model??3;if(tab)UI_TAB=tab;_syncWeatherFx();render()}"""
STATE="""()=>{const d=WxFx._debug(),g=SkyGL.glassCanvas(),s=document.getElementById('nature-splash');return{fx:d.active,label:WXZ[_wxCurrentView().code],glass:!!g&&g.style.display!=='none',splash:!!s&&s.style.display!=='none',wide:document.documentElement.scrollWidth-innerWidth}}"""
# how much is painted on the falling layer, and how strongly over the words
AIR="""()=>{const s=document.getElementById('nature-splash');if(!s||s.style.display==='none')return{on:false};const x=s.getContext('2d'),k=s.width/innerWidth,scan=(l,t,w,h)=>{const d=x.getImageData(Math.max(0,l*k|0),Math.max(0,t*k|0),Math.max(1,w*k|0),Math.max(1,h*k|0)).data;let m=0,n=0;for(let i=3;i<d.length;i+=4){if(d[i]>40)n++;m=Math.max(m,d[i])}return[m,n/(k*k)]};
 const words=[...document.querySelectorAll('#app b,#app strong,#app h1,#app h2')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.offsetWidth>8).map(e=>{const q=document.createRange();q.selectNodeContents(e);return q.getBoundingClientRect()}).filter(r=>r.top>70&&r.bottom<innerHeight-90&&r.width>10&&r.left>=0&&r.right<=innerWidth).slice(0,40);
 const third=innerHeight/3,all=scan(0,0,innerWidth,innerHeight);return{on:true,peak:all[0],area:Math.round(all[1]),thirds:[0,1,2].map(i=>Math.round(scan(0,third*i,innerWidth,third)[1])),words:Math.max(0,...words.map(r=>scan(r.left+1,r.top+3,r.width-2,r.height-6)[0])),n:words.length}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);n=[0,0]
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,x if not v or x else '')
        async def fresh(w,h,now="2026-12-26T14:30:00+08:00",motion='no-preference',net=None,webgl=True):
            c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if SHOT else 1,is_mobile=w<700,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block",reduced_motion=motion);pg=await c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:300]));stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                if net and 'cwa-data.onerkk' in u: net['asked'].append(u);return await r.fulfill(json=net['reply'],headers={'access-control-allow-origin':'*'})
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js")
            if not webgl: await pg.add_init_script("(()=>{const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:o.call(this,t,...a)}})()")
            await pg.clock.install(time=now);await pg.goto("http://localhost:8765/index.html")
            for _ in range(20): await pg.clock.run_for(100);await pg.wait_for_timeout(20)
            await pg.evaluate(open(ROOT+"/fixture.js").read());return c,pg,errs
        async def run(pg,ms=1500):
            for _ in range(ms//66): await pg.clock.run_for(66);await pg.wait_for_timeout(5)
        async def weather(pg,pay,tab=None,ms=1500): await pg.evaluate(SET,[pay,tab]);await run(pg,ms);return await pg.evaluate(STATE)
        # every page, every width: rain is drawn, and never over the words
        for w,h in [(320,568),(360,703),(412,915),(1440,900)]:
            c,pg,errs=await fresh(w,h)
            for tab in (['calendar','today','pay','weather','more'] if w==360 else ['calendar','today']):
                s=await weather(pg,{'r10':1,'text':'陰有雨'},tab);t=f'{w} {tab}:'
                ok(t+' measured rain is on screen',s['fx']=='rain' and s['glass'] and s['splash'] and s['label']=='小雨' and s['wide']<=0,s)
                r=await pg.evaluate("""()=>{const g=SkyGL.glassCanvas(),gl=g.getContext('webgl'),k=g.width/innerWidth;WxFx.refresh();const c=document.createElement('canvas');c.width=g.width;c.height=g.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(g,0,0);
                  const peak=(l,t,w,h)=>{const d=x.getImageData(Math.max(0,l*k|0),Math.max(0,t*k|0),Math.max(1,w*k|0),Math.max(1,h*k|0)).data;let m=0;for(let i=3;i<d.length;i+=4)m=Math.max(m,d[i]);return m};
                  const words=[...document.querySelectorAll('#app b,#app strong,#app h1,#app h2')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.offsetWidth>8).map(e=>{const q=document.createRange();q.selectNodeContents(e);return q.getBoundingClientRect()}).filter(r=>r.top>70&&r.bottom<innerHeight-90&&r.width>10&&r.left>=0&&r.right<=innerWidth).slice(0,40);
                  return[peak(0,0,innerWidth,innerHeight),Math.max(0,...words.map(r=>peak(r.left+1,r.top+3,r.width-2,r.height-6))),words.length]}""")
                ok(t+' drops and streaks keep off the words',r[0]>60 and r[1]<40 and r[2]>1,r)
                if SHOT: await pg.screenshot(path=f'{SHOT}-{w}-{tab}.jpg',type='jpeg',quality=84)
            ok(f'{w} no page errors',not errs,errs);await c.close()
        # what counts as rain
        c,pg,errs=await fresh(360,703)
        for name,pay,want in [('0.5 mm in ten minutes',{'r10':.5,'text':'陰'},('rain','小雨')),('2 mm in ten minutes',{'r10':2,'text':'陰有雨'},('rain','中雨')),('6 mm in ten minutes',{'r10':6,'text':'大雨'},('heavy','大雨')),('station says rain, gauge still 0',{'r10':0,'text':'陰有雨'},('drizzle','毛毛雨')),
            ('dry station, model says rain',{'r10':0,'text':'陰','model':61},('cloud','陰')),('no station within 10 km, model says rain',{'r10':0,'text':'陰','km':18,'model':61},('rain','小雨')),('dry',{'r10':0,'text':'陰'},('cloud','陰'))]:
            s=await weather(pg,pay,'calendar',700);ok(name,(s['fx'],s['label'])==want and s['splash']==(want[0] in('rain','heavy','drizzle')),s)
        s=await weather(pg,{'r10':1,'text':'陰有雨'},'calendar',2500);s=await weather(pg,{'r10':0,'text':'陰','hum':78},'calendar',4500);ok('the rain layer is put away once it is dry',not s['glass'] and not s['splash'],s)
        # the station report expires a minute before the next one arrives: the rain must not stop in between
        await pg.evaluate(SET,[{'r10':0,'text':'陰有雨'},'calendar']);await pg.evaluate("()=>{const iso=s=>new Date(Date.now()-s*1000).toISOString(),o=typhoonData.weatherObservation;o.obsTime=o.time=wxData.obs.obsTime=iso(1170);wxData.obs.time=Date.parse(o.time);typhoonData.rainObservation.obsTime=iso(570);_rememberWet(typhoonData,wxData);_syncWeatherFx()}")
        seen=[]
        for ms in [1000]*28+[100]*40+[1000]*28: await (pg.clock.fast_forward if ms>500 else pg.clock.run_for)(ms);seen.append(await pg.evaluate("WxFx.getMode()"))
        ok('rain keeps falling when a reading expires',set(seen)=={'drizzle'},{m:seen.count(m) for m in set(seen)})
        # snow and hail fall down the whole page, not just through the strip of sky that the leaves use
        for name,pay,fx in [('snow',{'r10':0,'text':'陰有雪'},'snow'),('hail',{'r10':2,'text':'陰有雷雨及冰雹'},'hail')]:
            s=await weather(pg,pay,'calendar',2500);a=await pg.evaluate(AIR);ok(f'{name} falls down the whole page and keeps off the words',s['fx']==fx and a['on'] and min(a['thirds'])>15 and a['words']<40 and a['n']>1,[s['fx'],a])
            if SHOT: await pg.screenshot(path=f'{SHOT}-360-{name}.jpg',type='jpeg',quality=84)
        # effects switched off while something is falling: nothing stays on screen
        await pg.evaluate("window.__fx=isFxEnabled;window.isFxEnabled=()=>false")
        for _ in range(8): # a busy machine may need longer than one wait to draw the next frame
            await run(pg,500);s=await pg.evaluate(STATE)
            if not s['splash'] and not s['glass']: break
        ok('effects off: nothing is left hanging',not s['splash'] and not s['glass'],s);await pg.evaluate("window.isFxEnabled=__fx")
        # panorama keeps the rain but not the splashes that belong to the cards
        await weather(pg,{'r10':1,'text':'陰有雨'},'today');await pg.evaluate("MyShiftVista.enter()");await run(pg,1500);s=await pg.evaluate(STATE);ok('panorama: rain yes, card splashes no, leaves and birds uncut',s['glass'] and not s['splash'] and await pg.evaluate("getComputedStyle(wxfx).maskImage")=='none',s);ok('no page errors',not errs,errs);await c.close()
        # a hand-picked place reads the station beside it
        net={'asked':[],'reply':None};c,pg,errs=await fresh(360,703,net=net)
        net['reply']=await pg.evaluate("()=>{const t=new Date(Date.now()-6*60000).toISOString();return{ok:true,rainObservation:{stationName:'玉井',stationId:'Y',distanceKm:.7,rain10Min:.5,rain1h:.5,obsTime:t},weatherObservation:null}}")
        await pg.evaluate("()=>{const p={lat:23.12,lon:120.46,place:{display:'臺南市 玉井區',county:'臺南市',town:'玉井區'}};localStorage.setItem('_wxManual',JSON.stringify(p));wxData.lat=p.lat;wxData.lon=p.lon;wxData.place=p.place;wxData.locationSource='manual';wxData.positionAt=undefined;typhoonData=null;_placeStationAt=0;return loadPlaceStation()}")
        await run(pg,1500);s=await pg.evaluate(STATE);ok('hand-picked place: its own station decides',s['fx']=='rain' and s['label']=='小雨' and any('lat=23.12' in u and 'gps=' not in u for u in net['asked']),[s,net['asked'][-1:]]);ok('no page errors',not errs,errs);await c.close()
        # phones without WebGL draw the same rain in 2D
        for now,name,pay in [("2026-12-26T10:00:00+08:00",'day, drizzle',{'r10':0,'text':'陰有雨'}),("2026-12-26T21:00:00+08:00",'night, light rain',{'r10':.5,'text':'陰有雨'})]:
            c,pg,errs=await fresh(360,703,now=now,webgl=False);s=await weather(pg,pay,'calendar',2500);a=await pg.evaluate(AIR);ok(f'no WebGL, {name}: it still rains, off the words',a['on'] and min(a['thirds'])>15 and a['words']<40 and a['n']>1,[s['fx'],a])
            if SHOT: await pg.screenshot(path=f"{SHOT}-360-nogl-{'day' if 'day' in name else 'night'}.jpg",type='jpeg',quality=84)
            ok('no page errors',not errs,errs);await c.close()
        # people who asked for less motion get no moving rain
        c,pg,errs=await fresh(360,703,motion='reduce');s=await weather(pg,{'r10':2,'text':'陰有雨'},'calendar');ok('reduced motion: the words say rain, nothing moves',s['label']=='中雨' and not s['splash'] and await pg.evaluate("getComputedStyle(SkyGL.glassCanvas()).display")=='none',s);ok('no page errors',not errs,errs);await c.close()
        print(f'{n[0]} passed, {n[1]} failed');await b.close();return n[1]
sys.exit(1 if asyncio.run(main()) else 0)
