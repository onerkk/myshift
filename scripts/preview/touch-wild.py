"""Real touches on the ecology card and viewer (v4/wild.js), with invented records (wild-fixture.js) and the real films and calls from wild/.
   python3 -m http.server 8765 --directory .   then   python3 scripts/preview/touch-wild.py"""
import asyncio,os,sys
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));STUB=open(ROOT+'/scripts/preview/fb-stub.js').read();ok=bad=0
def check(name,c,more=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print('✗',name,more)
V=lambda g,s:g.evaluate(s)
async def page(b,w=360,h=703,lang='zh',rm='no-preference',time='2026-12-24T10:20:00+08:00'):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=w<900,has_touch=True,locale='zh-TW',timezone_id='Asia/Taipei',service_workers='block',reduced_motion=rm);g=await c.new_page();g.er=[];g.asked=[]
    g.on('pageerror',lambda e:g.er.append(str(e)[:300]))
    async def rt(r):
        u=r.request.url
        if '/vendor/firebase/' in u: return await r.fulfill(body=STUB if 'app-compat' in u else '',content_type='application/javascript')
        if 'youtube' in u: g.asked.append(u);return await r.fulfill(body='<p>video</p>',content_type='text/html')
        return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
    await g.route('**/*',rt)
    for f in ('seed.js','wild-fixture.js'): await g.add_init_script(path=ROOT+'/scripts/preview/'+f)
    await g.clock.set_fixed_time(time);await g.goto('http://localhost:8765/index.html');await g.wait_for_timeout(2300)
    await g.evaluate(open(ROOT+'/scripts/preview/fixture.js').read());await g.evaluate(f"lang='{lang}';render()");await g.wait_for_timeout(2500);return c,g
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c,g=await page(b)
        check('the card and the header chip are on the first screen of the app',await V(g,"!!document.querySelector('.x-wild')&&!!document.querySelector('.x-wchip')"))
        await V(g,"document.querySelector('.x-wild').scrollIntoView({block:'center'})");await g.wait_for_timeout(2600)
        check('the film plays by itself, silent and inline',await V(g,"(()=>{const v=document.querySelector('.x-wild video');return !!v&&!v.paused&&v.muted&&v.playsInline&&v.currentTime>0})()"),await V(g,"document.querySelector('.x-wild video')?.currentTime"))
        a=await V(g,"document.querySelector('.x-wild h3').textContent");await g.tap('.x-wild .wl-reel button:nth-child(2)');await g.wait_for_timeout(900);z=await V(g,"document.querySelector('.x-wild h3').textContent");check('a face in the reel changes the animal',a!=z,(a,z))
        await V(g,"scrollTo(0,0)");await g.wait_for_timeout(900);check('off screen, the film rests',await V(g,"(()=>{const v=document.querySelector('.x-wild video');return !v||v.paused})()"))
        await g.tap('.x-wchip');await g.wait_for_timeout(1300);check('the header chip opens the viewer',await V(g,"MyShiftWild.isOpen&&document.getElementById('app').inert"))
        t=lambda:V(g,"document.querySelector('.wl-view h2').textContent")
        cdp=await c.new_cdp_session(g)
        async def drag(a,z,s=8):
            pt=lambda q:[{'x':a[0]+(z[0]-a[0])*q/s,'y':a[1]+(z[1]-a[1])*q/s}];await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pt(0)})
            for q in range(1,s+1): await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pt(q)});await g.wait_for_timeout(16)
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        a=await t();await drag((300,250),(70,258));await g.wait_for_timeout(1000);z=await t();check('a swipe shows the next animal',a!=z,(a,z));await drag((70,250),(300,258));await g.wait_for_timeout(1000);check('swiping back returns',await t()==a,await t())
        check('where, when and how often are all there',await V(g,"!!document.querySelector('.wl-radar')&&document.querySelectorAll('.wl-stat h3').length==2&&document.querySelectorAll('.wl-pics button').length>=2"))
        small=await V(g,"[...document.querySelectorAll('.wl-view button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43||r.width<43)}).map(e=>e.className||e.dataset.tab||e.dataset.w)");check('every control is large enough for a thumb',not small,small)
        await V(g,"document.querySelector('.wl-pics').scrollIntoView({block:'center'})");await g.wait_for_timeout(500);await g.tap('.wl-pics button:nth-child(2)');await g.wait_for_timeout(900);check('a photo opens large',await V(g,"document.querySelector('.wl-pics button:nth-child(2)').getAttribute('aria-pressed')")=='true')
        # month and time of day
        await V(g,"document.querySelector('.wl-scroll').scrollTop=0");await g.wait_for_timeout(500);await g.tap('.wl-view [data-w=when]');await g.wait_for_timeout(500);check('months and times open',await V(g,"!document.querySelector('.wl-when').hidden&&document.querySelectorAll('.wl-when button').length==16"))
        await g.tap('.wl-when [data-w=month][data-v="7"]');await g.wait_for_timeout(900);check('July is chosen and said so',await V(g,"/7 月/.test(document.querySelector('.wl-view [data-w=when]').textContent)"),await V(g,"document.querySelector('.wl-view [data-w=when]').textContent"))
        await V(g,"document.querySelector('.wl-when').hidden||document.querySelector('.wl-view [data-w=when]').click()");await g.wait_for_timeout(400)
        for k in ('bloom','new','live','now'): await g.tap(f'.wl-tabs [data-tab={k}]');await g.wait_for_timeout(900);check('tab '+k,await V(g,f"document.querySelector('.wl-tabs [data-tab={k}]').getAttribute('aria-selected')")=='true')
        await g.tap('.wl-tabs [data-tab=live]');await g.wait_for_timeout(700);check('nothing is loaded from YouTube before it is asked for',not [u for u in g.asked if 'embed' in u],g.asked);await g.tap('.wl-cams .v button');await g.wait_for_timeout(900);check('touching a camera starts that one only',await V(g,"document.querySelectorAll('.wl-cams iframe').length")==1 and len([u for u in g.asked if 'embed' in u])==1,g.asked)
        await g.tap('.wl-tabs [data-tab=now]');await g.wait_for_timeout(700);check('leaving the live tab stops the camera',await V(g,"document.querySelectorAll('.wl-cams iframe').length")==0)
        # a call: find an animal with a recording
        got=False
        for i in range(6):
            if await V(g,"!!document.querySelector('.wl-call')"): got=True;break
            await V(g,f"document.querySelectorAll('.wl-dock button')[{i}]?.click()");await g.wait_for_timeout(700)
        check('a recorded call is offered',got)
        if got:
            await V(g,"document.querySelector('.wl-call').scrollIntoView({block:'center'})");await g.wait_for_timeout(300);await g.tap('.wl-call');await g.wait_for_timeout(1200);check('the recording plays and its waveform follows',await V(g,"document.querySelectorAll('.wl-wave .on').length>0"));await g.tap('.wl-call');await g.wait_for_timeout(300);check('a second touch stops it',await V(g,"document.querySelectorAll('.wl-wave .on').length==0"))
        await g.keyboard.press('Escape');await g.wait_for_timeout(700);check('closing gives the app back',not await V(g,"MyShiftWild.isOpen") and not await V(g,"document.getElementById('app').inert"));check('no page errors',not g.er,g.er);await c.close()
        # switched off, nothing is asked for and nothing is shown
        c,g=await page(b);await V(g,"setUserPref('fxDetail.animals',false);setUserPref('fxDetail.seasonal',false);render()");await g.wait_for_timeout(700);check('switched off: no card, no chip',await V(g,"!document.querySelector('.x-wild')&&!document.querySelector('.x-wchip')"));check('no page errors when off',not g.er,g.er);await c.close()
        # reduced motion: still pictures; every width and both languages fit
        c,g=await page(b,rm='reduce');await V(g,"document.querySelector('.x-wild').scrollIntoView({block:'center'})");await g.wait_for_timeout(1500);check('reduced motion: no film plays',await V(g,"![...document.querySelectorAll('.x-wild video')].some(v=>!v.paused)"));await c.close()
        for w,h in ((320,640),(360,703),(412,915),(1440,900)):
            for L in ('zh','id'):
                c,g=await page(b,w=w,h=h,lang=L);await V(g,"MyShiftWild.open({tab:'now'})");await g.wait_for_timeout(1300)
                o=await V(g,"(()=>{const o=[];document.querySelectorAll('.wl-view>header *,.wl-title *,.wl-map *,.wl-stat *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>innerWidth+1)&&!e.closest('svg'))o.push(e.tagName+' '+Math.round(r.left)+'–'+Math.round(r.right))});return o})()");check(f'{w} {L}: nothing leaves the screen',not o,o[:4]);check(f'{w} {L}: no errors',not g.er,g.er);await c.close()
        await b.close();print(ok,'passed',bad,'failed');sys.exit(1 if bad else 0)
asyncio.run(main())
