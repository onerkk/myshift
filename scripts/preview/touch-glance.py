# The today display (index.html?w=1) as a phone on a stand.  python3 -m http.server 8765 must be running in the repo root.  touch-glance.py [screenshot prefix]
import asyncio,os,sys
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));SHOT=sys.argv[1] if len(sys.argv)>1 else ''
WAKE="""(()=>{window.__wake={asked:0,on:false,refuse:false};Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{__wake.asked++;if(__wake.refuse)throw new DOMException('no','NotAllowedError');const l=new EventTarget();__wake.on=true;l.release=async()=>{__wake.on=false;l.dispatchEvent(new Event('release'))};return l}}});Element.prototype.requestFullscreen=async()=>{window.__full=true}})()"""
# nothing outside the screen, nothing cut off, no two blocks on top of each other
FIT="""()=>{const g=document.querySelector('.x-gz'),out=[],cut=[],box=s=>g.querySelector(s)?.getBoundingClientRect();
 for(const e of g.querySelectorAll('*')){if(e.closest('svg,.x-gz-now'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push(e.className||e.tagName);if(e.children.length===0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&!e.closest('.i3'))cut.push(e.textContent)}
 const B=['.x-gz-top','.x-gz-time','.x-gz-ring','.x-gz-days','.x-gz-chips'].map(s=>[s,box(s)]).filter(q=>q[1]&&q[1].height>0),hit=[];for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i][1],b=B[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)hit.push(B[i][0]+B[j][0])}
 const c=box('.x-gz-ring'),core=[...g.querySelectorAll('.x-gz-core>*')].map(e=>e.getBoundingClientRect()).filter(r=>r.width),R=c.width/2*.76,cx=c.left+c.width/2,cy=c.top+c.height/2,spill=core.filter(r=>[[r.left,r.top+4],[r.right,r.top+4],[r.left,r.bottom-4],[r.right,r.bottom-4]].some(([x,y])=>Math.hypot(x-cx,y-cy)>R)).length;
 const small=[...g.querySelectorAll('a,button')].filter(e=>e.getBoundingClientRect().height<44).length;return{out,cut,hit,spill,small,text:g.innerText.replace(/\\s+/g,' ')}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);n=[0,0];stub=open(ROOT+"/fb-stub.js").read()
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,'' if v else x)
        async def fresh(w,h,now,lang='zh',code=61):
            c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if SHOT and w<900 else 1,is_mobile=w<1000,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(WAKE);await pg.add_init_script(path=ROOT+"/seed.js");await pg.clock.install(time=now+"+08:00");await pg.goto("http://localhost:8765/index.html?w=1")
            for _ in range(18): await pg.clock.run_for(100);await pg.wait_for_timeout(15)
            await pg.evaluate("([c,l])=>{window.__code=c;window.__cloud=80;lang=l}",[code,lang]);await pg.evaluate(open(ROOT+"/fixture.js").read())
            for _ in range(12): await pg.clock.run_for(66);await pg.wait_for_timeout(5)
            return c,pg,errs
        SAY={'zh':[("2026-12-27T06:12:00",'1小時48分 08:00 上班'),("2026-12-27T16:48:00",'3小時12分 20:00 下班'),("2026-12-22T21:40:00",'10小時20分 明天 08:00 下班'),("2026-12-23T03:40:00",'4小時20分 08:00 下班'),("2026-12-25T10:30:00",'連休第 1 天，共 2 天')],'id':[("2026-12-22T21:40:00",'10j20m besok 08:00 selesai'),("2026-12-25T10:30:00",'Hari ke-1 dari 2')]}
        for w,h in [(320,568),(360,703),(412,915),(703,360),(1440,900)]:
            for lang,list_ in SAY.items():
                for now,want in list_:
                    c,pg,errs=await fresh(w,h,now,lang);s=await pg.evaluate(FIT);flat=s['text'].replace(' ','')
                    ok(f"{w}x{h} {lang} {now[5:16]}",not s['out'] and not s['cut'] and not s['hit'] and not s['spill'] and not s['small'] and want.replace(' ','') in flat and not errs,[s,errs])
                    if SHOT: await pg.screenshot(path=f"{SHOT}-{w}-{lang}-{now[8:13]}.jpg",type='jpeg',quality=84)
                    await c.close()
        # one minute later the clock moves by itself, midnight turns the date, and nothing is redrawn in between
        c,pg,errs=await fresh(360,703,"2026-12-26T23:57:05");await pg.evaluate("window.__n=0;new MutationObserver(l=>{for(const m of l)__n+=m.addedNodes.length}).observe(document.getElementById('app'),{childList:true})")
        await pg.clock.fast_forward(15000);quiet=await pg.evaluate("__n");t0=await pg.evaluate("document.querySelector('.x-gz time').innerText.replace(/\\s/g,'')")
        for _ in range(32): await pg.clock.fast_forward(6000);await pg.wait_for_timeout(20)
        t1=await pg.evaluate("document.querySelector('.x-gz').innerText.replace(/\\s+/g,' ')");ok('the clock runs by itself, past midnight',t0=='23:57' and '12 月 27 日 週日' in t1 and '早班' in t1 and '上班' in t1,[t0,t1]);ok('nothing is rebuilt within the minute',quiet==0,quiet)
        # keep the screen on: only claimed when the phone agrees, dims at night, a touch brings it back
        lab=lambda:pg.evaluate("[document.querySelector('[data-gz-desk] span').textContent,document.querySelector('[data-gz-desk]').getAttribute('aria-pressed'),__wake.on,document.querySelector('.x-gz').classList.contains('dim'),!document.querySelector('.x-gz-note').hidden]")
        ok('screen stays normal until asked',await lab()==['常亮','false',False,False,False],await lab())
        await pg.click('[data-gz-desk]');await pg.wait_for_timeout(120);v=await lab();ok('常亮 keeps the screen on and dims at night',v==['常亮中','true',True,True,False] and await pg.evaluate("window.__full===true"),v)
        await pg.click('.x-gz-time');await pg.wait_for_timeout(60);v=await lab();ok('a touch brightens it',v[3] is False,v);await pg.clock.fast_forward(13000);await pg.wait_for_timeout(60);v=await lab();ok('then it dims again',v[3] is True,v)
        # the new minute must arrive already dimmed: bright first and dark a moment later would flash all night
        await pg.evaluate("()=>{window.__flash=[];new MutationObserver(()=>{const g=document.querySelector('.x-gz');if(g&&g!==window.__g){window.__g=g;__flash.push(getComputedStyle(g,'::after').opacity)}}).observe(document.getElementById('app'),{childList:true})}")
        await pg.clock.fast_forward(61000);await pg.wait_for_timeout(80);v=await lab();q=await pg.evaluate("__flash");ok('it stays on after the next minute, without a flash',v[:4]==['常亮中','true',True,True] and len(q)>0 and all(float(x)>.5 for x in q),[v,q])
        a=await pg.evaluate("getComputedStyle(document.querySelector('.x-gz')).getPropertyValue('--bx')");await pg.clock.fast_forward(61000);await pg.wait_for_timeout(80);z=await pg.evaluate("getComputedStyle(document.querySelector('.x-gz')).getPropertyValue('--bx')");ok('the picture moves a little every minute',a!=z,[a,z])
        await pg.click('[data-gz-desk]');await pg.wait_for_timeout(120);v=await lab();ok('off again',v[:4]==['常亮','false',False,False],v)
        await pg.evaluate("__wake.refuse=true");await pg.click('[data-gz-desk]');await pg.wait_for_timeout(120);v=await lab();ok('if the phone refuses, it says so',v[0]=='常亮' and v[1]=='false' and v[4],v)
        ok('no page errors',not errs,errs)
        await pg.click('.x-gz-full');await pg.wait_for_timeout(1200);ok('完整版 opens the app',await pg.evaluate("!/w=1/.test(location.href)&&!!document.querySelector('.app-shell')"),pg.url);await c.close()
        print(f'{n[0]} passed, {n[1]} failed');await b.close();return n[1]
sys.exit(1 if asyncio.run(main()) else 0)
