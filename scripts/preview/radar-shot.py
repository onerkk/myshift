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
        for i,s in enumerate(sc['steps']):
            if s.get('js'):
                try:
                    r=await pg.evaluate(s['js'])
                    if r is not None: print("step",i,"=>",(r if isinstance(r,str) else json.dumps(r,ensure_ascii=False))[:s.get('max',3000)])
                except Exception as e: print("step",i,"ERR",str(e)[:500])
            if s.get('tap'): await pg.tap(s['tap'])
            if s.get('at'): await pg.touchscreen.tap(*s['at'])
            await pg.wait_for_timeout(s.get('wait',900))
            if s.get('shot'): await pg.screenshot(path=f"{out}-{s['shot']}.jpg",type='jpeg',quality=84)
        print("\n".join(errs[:14]) or 'no errors');print('refused',list(miss)[:6]);await b.close()
asyncio.run(main())
