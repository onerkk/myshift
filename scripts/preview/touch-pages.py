# Real touch events on the today / weather / more pages.  python3 -m http.server 8765 must be running in the repo root.
import asyncio,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":360,"height":703},device_scale_factor=1,is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
        stub=open(ROOT+"/fb-stub.js").read()
        async def rt(r):
            u=r.request.url
            if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
            return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
        await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.clock.set_fixed_time("2026-12-24T10:30:00+08:00")
        await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500);J=pg.evaluate;await J(open(ROOT+"/fixture.js").read())
        cdp=await c.new_cdp_session(pg);n=[0,0]
        async def T(k,pts): await cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
        async def drag(a,b,s=8,hold=0,up=True):
            await T('touchStart',[a])
            for q in range(1,s+1): await T('touchMove',[(a[0]+(b[0]-a[0])*q/s,a[1]+(b[1]-a[1])*q/s)]);await pg.wait_for_timeout(25)
            await pg.wait_for_timeout(hold)
            if up: await T('touchEnd',[])
        box=lambda s:J("s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left,r.top,r.width,r.height]}",s)
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,x)
        tab=lambda t:J("t=>{UI_TAB=t;window.scrollTo(0,0);render()}",t)
        await tab('today');await pg.wait_for_timeout(2500)
        # the sun's path on the first screen
        r=await box('.r-arc');await drag((r[0]+120,r[1]+80),(r[0]+250,r[1]+82),8,500,False);x=await J("(()=>{const e=document.querySelector('.r-read'),r=e.getBoundingClientRect();return[e.className,e.textContent,Math.round(r.height),Math.round(r.left),Math.round(innerWidth-r.right),WxFx._debug().staged]})()");await T('touchEnd',[]);ok('dragging the sun shows that hour in one small label','on' in x[0] and ':' in x[1] and x[2]<44 and x[3]>=0 and x[4]>=0,x);ok('and the scene behind follows',x[5])
        await pg.wait_for_timeout(9500);ok('let go: it returns to now by itself',not await J("document.querySelector('.r-read').classList.contains('on')"))
        y0=await J("scrollY");await drag((180,r[1]+90),(182,r[1]-160),8);await pg.wait_for_timeout(700);ok('a vertical swipe on the sun path scrolls the page',await J("scrollY")>y0+80);await J("window.scrollTo(0,0)")
        await pg.tap('.r-ear');await pg.wait_for_timeout(600);x=await J("[document.querySelector('.r-ear').getAttribute('aria-pressed'),WxSfx.isMuted()]");ok('the sound switch on the first screen',x in(['true',False],['false',True]),x)
        # the globe, further down
        await J("document.querySelector('#v4OrbitSlot').scrollIntoView({block:'center'})");await pg.wait_for_timeout(900);r=await box('#v4OrbitSlot');await drag((r[0]+100,r[1]+120),(r[0]+220,r[1]+122),8,500,False)
        x=await J("(()=>{const e=document.querySelector('.x-readout'),r=e.getBoundingClientRect();return[e.className,e.textContent,Math.round(r.height),Math.round(r.width)]})()");await T('touchEnd',[]);ok('dragging the globe previews another hour, in a small label','on' in x[0] and ':' in x[1] and x[2]<64,x)
        await pg.tap('.x-clock [data-step="0"]');await pg.wait_for_timeout(1500);ok('back to now',not await J("document.querySelector('.x-readout').classList.contains('on')"))
        await pg.tap('.x-clock [data-step="1"]');await pg.wait_for_timeout(1500);ok('+1h steps one hour',"11:30" in await J("document.querySelector('.x-readout').textContent"))
        await pg.tap('.x-tools [data-find]');await pg.wait_for_timeout(700);ok('finder opens from today',await J("!!document.querySelector('.shift-finder[open]')"));await J("document.querySelector('.shift-finder')?.close()")
        await pg.wait_for_timeout(500);y0=await J("scrollY");await drag((180,520),(180,220),8);await pg.wait_for_timeout(700);ok('page still scrolls',await J("scrollY")>y0+100)
        await tab('weather');await pg.wait_for_timeout(2500);r=await box('[data-ribbon]');t0=await J("document.querySelector('[data-k=temp]').textContent")
        await drag((r[0]+30,r[1]+80),(r[0]+r[2]*.62,r[1]+84),8,500,False);x=await J("[document.querySelector('[data-k=when]').textContent,document.querySelector('[data-k=temp]').textContent,document.querySelector('[data-k=pop]').textContent,WxFx._debug().staged]");await T('touchEnd',[]);ok('ribbon: numbers follow the finger','明天' in x[0] and x[1]!=t0,x);ok('ribbon: page sky follows',x[3])
        await J("MyShiftRibbon.home()");await pg.wait_for_timeout(2500);x=await J("[document.querySelector('[data-k=temp]').textContent,document.querySelector('[data-sky]').className]");ok('ribbon returns to now',x[0]==t0 and 'is-ahead' not in x[1],x)
        r=await box('[data-ribbon]');y0=await J("scrollY");await drag((180,r[1]+90),(182,r[1]-160),8);await pg.wait_for_timeout(700);ok('vertical swipe on the ribbon scrolls the page',await J("scrollY")>y0+80,await J("scrollY"))
        await J("window.scrollTo(0,900)");await pg.wait_for_timeout(400);await pg.tap('.x-hours24 [data-hour]:nth-child(3)');await pg.wait_for_timeout(2200);x=await J("[document.querySelector('[data-k=when]').textContent,scrollY]");ok('tapping an hour moves the ribbon and shows it','12:00' in x[0] and x[1]<200,x)
        await tab('more');await pg.wait_for_timeout(1500);r=await box('.x-id');await T('touchStart',[(r[0]+40,r[1]+40)]);await T('touchMove',[(r[0]+44,r[1]+42)]);await pg.wait_for_timeout(200);x=await J("document.querySelector('.x-id').style.cssText");await T('touchEnd',[]);await pg.wait_for_timeout(300);ok('badge leans under the finger and rests again','--ry' in x and not await J("document.querySelector('.x-id').style.getPropertyValue('--ry')"),x)
        await J("document.querySelector('.x-switch[data-density]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(400);await pg.tap('.x-switch[data-density]');await pg.wait_for_timeout(300);x=await J("[document.documentElement.hasAttribute('data-compact'),document.querySelector('.x-switch[data-density]').getAttribute('aria-checked')]");ok('compact switch',x==[True,'true'],x)
        await J("document.querySelector('.x-lang [data-a=lid]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300);await pg.tap('.x-lang [data-a=lid]');await pg.wait_for_timeout(1200);ok('language switch',await J("document.documentElement.lang")=='id')
        print('passed',n[0],'failed',n[1],errs or 'no page errors');await b.close()
asyncio.run(main())
