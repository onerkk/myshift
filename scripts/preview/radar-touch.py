# radar page preview: replays the recorded upstream snapshot; everything else is refused
import sys,asyncio,json,os,re
from playwright.async_api import async_playwright
NET='scripts/radar3d/net/'
async def main():
    out,sc=sys.argv[1],json.load(open(sys.argv[2]));m=json.load(open(NET+'maps.json'));pt={f['path']:f['time'] for f in m['radar']['past']}
    fx=sc.get('fx',{})
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]+sc.get('args',[]))
        o=dict(viewport={"width":sc.get('w',360),"height":sc.get('h',703)},device_scale_factor=sc.get('dpr',2),is_mobile=sc.get('mobile',True),has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block",reduced_motion=sc.get('rm','no-preference'))
        g=sc.get('geo',[23.32,120.27])
        if g: o.update(geolocation={"latitude":g[0],"longitude":g[1]},permissions=["geolocation"])
        c=await b.new_context(**o);pg=await c.new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)[:600]))
        pg.on("console",lambda q:errs.append("CONSOLE "+q.text[:500]) if q.type in("error","warning") and 'ERR_FAILED' not in q.text and 'GPU stall' not in q.text else None)
        miss=set()
        async def rt(route):
            u=route.request.url;H={"access-control-allow-origin":"*"}
            async def f(n,ct): 
                if os.path.exists(NET+n) and os.path.getsize(NET+n): return await route.fulfill(path=NET+n,content_type=ct,headers=H)
                return await route.fulfill(status=404,headers=H,body='')
            if u.startswith(('http://localhost:8765','data:','blob:')): return await route.continue_()
            if 'api.rainviewer.com' in u and not sc.get('noradar'): return await f('maps.json','application/json')
            q=re.search(r'(/v2/radar/\w+)/512/6/(\d+)/(\d+)/',u)
            if q and q[1] in pt: 
                if sc.get('dir'): 
                    n=f"{sc['dir']}/rv_{pt[q[1]]}_{q[2]}_{q[3]}.png"
                    return await route.fulfill(path=n,content_type='image/png',headers=H)
                return await f(f'rv_{pt[q[1]]}_{q[2]}_{q[3]}.png','image/png')
            if 'targetTimes_fd' in u and not sc.get('nosat'): return await f('jma.json','application/json')
            q=re.search(r'B13/TBB/5/(\d+)/(\d+)\.jpg',u)
            if q and not sc.get('nosat'): return await f(f'jma_{q[1]}_{q[2]}.jpg','image/jpeg')
            q=re.search(r'terrarium/6/(\d+)/(\d+)',u)
            if q: return await f(f'ter_{q[1]}_{q[2]}.png','image/png')
            if 'cwa-forecast' in u: return await route.fulfill(body=json.dumps(fx['rain'] if 'rain=1' in u else fx['pop']) if fx else '{}',content_type='application/json',headers=H)
            if 'open-meteo' in u and fx.get('om'): return await route.fulfill(path=fx['om'],content_type='application/json',headers=H)
            miss.add(u[:90]);return await route.abort()
        await pg.route("**/*",rt)
        await pg.add_init_script("try{localStorage.setItem('sb_l','%s')}catch(e){}"%sc.get('lang','zh'))
        for s in sc.get("init",[]): await pg.add_init_script(s)
        await pg.clock.install(time=sc.get('time','2026-12-23T11:25:30Z'))
        if sc.get('slow') is None: await pg.clock.resume()
        await pg.goto("http://localhost:8765/radar2.html",wait_until="load");await pg.wait_for_timeout(sc.get('boot',9000))
        cdp=await c.new_cdp_session(pg);ok=[0,0]
        async def T(kind,pts): await cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':k} for k,(x,y) in enumerate(pts)]})
        async def drag(a,b,n=10,hold=0):
            await T('touchStart',a)
            for q in range(1,n+1):
                await T('touchMove',[(p[0]+(e[0]-p[0])*q/n,p[1]+(e[1]-p[1])*q/n) for p,e in zip(a,b)]);await pg.wait_for_timeout(30)
            await pg.wait_for_timeout(hold);await T('touchEnd',[])
        J=lambda s:pg.evaluate(s)
        cam=lambda:J("Object.assign({},radarView.cam)")
        async def still(): # 等鏡頭真的停下來：慢的電腦一格可能超過半秒，連續三次都沒動才算停
            p=None;same=0
            for _ in range(40):
                q=await cam();same=same+1 if p and abs(q['d']-p['d'])<.0005 and abs(q['x']-p['x'])<.0005 else 0
                if same>=3: return q
                p=q;await pg.wait_for_timeout(700)
            return q
        def check(n,v,x=''):
            ok[0 if v else 1]+=1;print(('PASS ' if v else 'FAIL ')+n,x)
        await J("radarView.fixed=true;0");await pg.wait_for_timeout(2500)
        a=await cam();await drag([(180,420)],[(120,340)],10,150);await pg.wait_for_timeout(700);b=await cam();check('one finger pans',abs(a['x']-b['x'])>.02 and abs(a['z']-b['z'])>.02,(round(b['x']-a['x'],3),round(b['z']-a['z'],3)))
        a=await cam();await drag([(150,380),(210,380)],[(110,380),(250,380)],10,100);await pg.wait_for_timeout(500);b=await cam();check('pinch zooms in',b['d']<a['d']*.6,(round(a['d'],2),round(b['d'],2)))
        a=await cam();await drag([(150,440),(210,440)],[(150,340),(210,340)],12,100);await pg.wait_for_timeout(500);b=await cam();check('two fingers up tilts',abs(b['tilt']-a['tilt'])>.2 and abs(b['d']-a['d'])<.05,(round(a['tilt'],2),round(b['tilt'],2)))
        a=await cam();await drag([(130,400),(230,400)],[(150,350),(210,450)],12,100);await pg.wait_for_timeout(500);b=await cam();check('twist rotates',abs(b['az']-a['az'])>.3,(round(a['az'],2),round(b['az'],2)))
        await pg.tap('#taiwanView');await pg.wait_for_timeout(3500);
        n0=await J("document.getElementById('placeName').textContent");await pg.touchscreen.tap(110,470);await pg.wait_for_timeout(1500);n1=await J("document.getElementById('placeName').textContent+'|'+!!radarView.pin");check('tap reads another place',n1.endswith('true') and not n1.startswith(n0+'|'),n1)
        if sc.get('out'): await pg.screenshot(path=sc['out'],type='jpeg',quality=84)
        await pg.tap('#probeClose');await pg.wait_for_timeout(2500);v=await J("document.getElementById('placeName').textContent+'|'+!!radarView.pin");check('returns to my place',v.startswith('鹽水區') and v.endswith('false'),v)
        a=await still();await asyncio.gather(T('touchStart',[(150,400)]),T('touchEnd',[]),T('touchStart',[(151,401)]),T('touchEnd',[]));await pg.wait_for_timeout(600);b=await still();check('double tap zooms, no pin',b['d']<a['d']*.7 and not await J("!!radarView.pin"),(round(a['d'],2),round(b['d'],2)))
        r=await J("(()=>{const r=document.querySelector('.rx-line').getBoundingClientRect();return[r.left,r.top,r.width,r.height]})()")
        await drag([(r[0]+r[2]*.5,r[1]+r[3]*.4)],[(r[0]+r[2]*.9,r[1]+r[3]*.4)],8,60);await pg.wait_for_timeout(400);v=await J("[radarView.minutes,document.getElementById('ftag').textContent]");check('scrub to the future is labelled as an estimate',v[0]>30 and '推估' in v[1],v)
        await drag([(r[0]+r[2]*.9,r[1]+r[3]*.4)],[(r[0]+r[2]*.12,r[1]+r[3]*.4)],8,60);await pg.wait_for_timeout(400);v=await J("[radarView.minutes,document.getElementById('ftag').textContent]");check('scrub to the past is labelled as measured',v[0]<-30 and '實測' in v[1],v)
        await pg.tap('#play');await pg.wait_for_timeout(900);m=[await J("radarView.minutes")];await pg.wait_for_timeout(900);m.append(await J("radarView.minutes"));check('play moves between frames smoothly',m[1]>m[0] and m[1]%10!=0,m)
        await pg.tap('#play');v=await J("radarView.minutes");await pg.wait_for_timeout(700);check('pause stops',v==await J("radarView.minutes"))
        await pg.tap('#next');await pg.wait_for_timeout(300);check('step lands on a real frame',(await J("radarView.minutes"))%10==0,await J("radarView.minutes"))
        await pg.tap('#answer');await pg.wait_for_timeout(900);check('answer opens details',not await J("document.getElementById('sheet').hidden"))
        g=await J("(()=>{const r=document.getElementById('grip').getBoundingClientRect();return[r.left+r.width/2,r.top+10]})()");await drag([(g[0],g[1])],[(g[0],g[1]+190)],8);await pg.wait_for_timeout(900);check('swipe down closes details',await J("document.getElementById('sheet').hidden"))
        await pg.tap('#answer');await pg.wait_for_timeout(700);await J("history.back()")
        try: await pg.wait_for_function("document.getElementById('sheet').hidden",timeout=6000)
        except Exception: pass
        check('phone back closes details, stays on the page',await J("document.getElementById('sheet').hidden&&location.pathname.endsWith('radar2.html')"))
        for i,k in (('radarToggle','rain'),('cloudToggle','cloud')):
            await pg.tap('#'+i);await pg.wait_for_timeout(300);v=await J(f"radarView.show.{k}+''+document.getElementById('{i}').getAttribute('aria-pressed')");await pg.tap('#'+i);check(i+' hides and shows',v=='falsefalse' and await J(f"radarView.show.{k}"),v)
        await pg.tap('#mapMax');await pg.wait_for_timeout(1600);v=await J("getComputedStyle(document.getElementById('answer')).opacity+document.body.className");await pg.tap('#mapMax');check('big map hides panels',v.startswith('0'),v)
        print('passed',ok[0],'failed',ok[1])
        print("\n".join(errs[:14]) or 'no errors');print('refused',list(miss)[:6])
asyncio.run(main())
