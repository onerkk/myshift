# Real taps on the annual-leave quota, before and after the 12/26 year change.  python3 -m http.server 8765 must be running in the repo root.
import asyncio,os,sys
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));SHOT=sys.argv[1] if len(sys.argv)>1 else ''
SEED="AL={2025:{total:70,used:0}};ALD={'2026-03-05':62,'2026-04-02':8};null"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);n=[0,0]
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,x)
        async def fresh(w,h,now,lang='zh'):
            c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=1.5 if SHOT else 1,is_mobile=w<700,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[];native=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
            async def dg(d): native.append(d.message);await d.dismiss()
            pg.on("dialog",dg);stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.clock.set_fixed_time(now)
            await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2300);await pg.evaluate(open(ROOT+"/fixture.js").read());await pg.evaluate(SEED);await pg.evaluate("l=>{lang=l;UI_TAB='pay';render()}",lang);await pg.wait_for_timeout(400)
            return c,pg,errs,native
        tab=lambda pg:pg.evaluate("(document.querySelector('[data-aly][aria-pressed=true] b')||{}).textContent")
        reach=lambda pg:pg.evaluate("""(()=>{const e=document.querySelector('#v4-dialog [data-x=ok]').getBoundingClientRect(),q=document.elementFromPoint(e.x+e.width/2,e.y+e.height/2);return e.bottom<=innerHeight&&!!q&&!!q.closest('[data-x=ok]')&&document.documentElement.scrollWidth<=innerWidth})()""")
        cut=lambda pg:pg.evaluate("[...document.querySelectorAll('#v4-dialog :is(b,small,h2,button),.x-alq :is(b,small,button)')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,24))")
        for w,h,lang in [(320,568,'zh'),(360,703,'zh'),(360,620,'id'),(412,915,'zh'),(1440,900,'zh')]:
            c,pg,errs,native=await fresh(w,h,"2026-12-24T14:51:00+08:00",lang);t=f'{w}x{h} {lang}:'
            await pg.evaluate("document.querySelector('.v4-al.is-next').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300);await pg.tap('.v4-al.is-next');await pg.wait_for_timeout(500)
            ok(t+' the next-year row opens next year',await tab(pg) in('明年度','Tahun depan'));ok(t+' save button is on screen, nothing cut',await reach(pg) and not await cut(pg),await cut(pg))
            await pg.tap('[data-aly="2025"]');await pg.wait_for_timeout(200);ok(t+' this year still shows 70 used of 70',await pg.evaluate("document.querySelector('[data-al=left]').textContent==='0'&&document.querySelector('[data-al=sum]').textContent.includes('70 / 70')"));ok(t+' save reachable with the restart switch',await reach(pg) and not await cut(pg),await cut(pg))
            if SHOT: await pg.screenshot(path=f'{SHOT}-{w}-{lang}-this.jpg',type='jpeg',quality=80)
            await pg.tap('[data-aly="2026"]');await pg.fill('#v4AlTotal','80');await pg.tap('[data-al-step="8"]');await pg.wait_for_timeout(200)
            if SHOT: await pg.screenshot(path=f'{SHOT}-{w}-{lang}-next.jpg',type='jpeg',quality=80)
            await pg.tap('#v4-dialog [data-x=ok]');await pg.wait_for_timeout(400)
            ok(t+' saved for next year only',await pg.evaluate("JSON.stringify([AL[2025].total,AL[2026].total,alRem(),alRem(2026),Object.keys(ALD).length])")=='[70,88,0,88,2]' and await pg.evaluate("!document.getElementById('v4-dialog')"));ok(t+' no native prompt, no errors',not native and not errs,[native,errs]);await c.close()
        # tools tile and help both reach the new dialog, never prompt()
        c,pg,errs,native=await fresh(360,703,"2026-12-24T14:51:00+08:00")
        await pg.evaluate("UI_TAB='more';render()");await pg.wait_for_timeout(300);await pg.evaluate("document.querySelector('.x-kit [data-a=alEdit]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(200);await pg.tap('.x-kit [data-a=alEdit]');await pg.wait_for_timeout(400);ok('tools tile starts on next year while it is still empty',await tab(pg)=='明年度')
        await pg.tap('#v4-dialog [data-x=cancel]');await pg.evaluate("S.showH=true;render()");await pg.wait_for_timeout(400);await pg.evaluate("[...document.querySelectorAll('[data-help]')].forEach(d=>d.open=true)");await pg.evaluate("document.querySelector('[data-help-go=\"a:alEdit\"]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300);await pg.tap('[data-help-go="a:alEdit"]');await pg.wait_for_timeout(700);ok('help opens the same dialog, not a browser prompt',bool(await tab(pg)) and not native,native)
        # drafts of both years survive switching; bad input is refused on the right year
        await pg.tap('[data-aly="2025"]');await pg.fill('#v4AlTotal','1200');await pg.tap('[data-aly="2026"]');await pg.fill('#v4AlTotal','56');await pg.tap('#v4-dialog [data-x=ok]');await pg.wait_for_timeout(200)
        ok('a bad number in the other tab is shown, nothing saved',await tab(pg)=='今年度' and await pg.evaluate("!document.querySelector('.v4-dlg-err').hidden&&AL[2025].total===70&&!AL[2026]"));await pg.fill('#v4AlTotal','78');await pg.tap('#v4-dialog [data-x=ok]');await pg.wait_for_timeout(300);ok('then both years save together, hours used stay used',await pg.evaluate("JSON.stringify([AL[2025].total,AL[2026].total,alRem(),alRem(2026)])")=='[78,56,8,56]')
        await pg.evaluate("MyShiftV4Dialog.openAL({ay:2025})");await pg.wait_for_timeout(300);await pg.tap('[data-al=restart]');await pg.tap('#v4-dialog [data-x=ok]');await pg.wait_for_timeout(300);ok('restart is a separate, explicit choice',await pg.evaluate("JSON.stringify([alRem(),alRem(2026),AL[2025].resetAt>0])")=='[78,56,true]');ok('no errors',not errs and not native,[errs,native]);await c.close()
        # booking from a day sheet in a year that has no quota yet
        c,pg,errs,native=await fresh(360,703,"2026-12-24T14:51:00+08:00");await pg.evaluate("handle({currentTarget:{dataset:{a:'openDate',y:2026,m:12,d:27}}})");await pg.wait_for_timeout(500)
        await pg.select_option('#leaveTypeSel','annual');await pg.select_option('#leaveEndSel','240');await pg.fill('#leaveReasonIn','家裡有事');await pg.evaluate("document.querySelector('.x-alq').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300)
        if SHOT: await pg.screenshot(path=f'{SHOT}-form.jpg',type='jpeg',quality=80)
        await pg.tap('.x-alq button');await pg.wait_for_timeout(400);ok('day sheet opens the year that day belongs to',await tab(pg)=='明年度');await pg.tap('[data-al=copy]');await pg.tap('#v4-dialog [data-x=ok]');await pg.wait_for_timeout(500)
        ok('the half-filled form is still there',await pg.evaluate("JSON.stringify([leaveTypeSel.value,leaveStartSel.value,leaveEndSel.value,leaveReasonIn.value,leaveSubmitBtn.disabled])")=='["annual","0","240","家裡有事",false]');ok('and shows what is left after this leave','請完剩 66 h' in await pg.evaluate("document.querySelector('.x-alq').textContent"))
        await pg.evaluate("leaveSubmitBtn.scrollIntoView({block:'center'})");await pg.wait_for_timeout(200);await pg.tap('#leaveSubmitBtn');await pg.wait_for_timeout(700);ok('leave on 12/27 is booked against next year',await pg.evaluate("JSON.stringify([ALD['2026-12-27'],alRem(),alRem(2026)])")=='[4,0,66]');ok('no errors',not errs and not native,[errs,native]);await c.close()
        # the day the year changes
        c,pg,errs,native=await fresh(360,703,"2026-12-26T08:00:00+08:00");ok('12/26: old year untouched, new year unset',await pg.evaluate("JSON.stringify([curALY(),AL[2025].total,AL[2026]||null,alRem(2025)])")=='[2026,70,null,0]')
        await pg.evaluate("document.querySelector('.v4-al').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300);await pg.tap('.v4-al');await pg.wait_for_timeout(400);ok('12/26: opens the new year and offers last year\'s total',await tab(pg)=='今年度' and '70' in await pg.evaluate("document.querySelector('[data-al=copy]').textContent"),await pg.evaluate("document.querySelector('[data-al=copy]').textContent"))
        if SHOT: await pg.screenshot(path=f'{SHOT}-newyear.jpg',type='jpeg',quality=80)
        ok('no errors',not errs and not native,[errs,native]);await c.close()
        print(f'{n[0]} passed, {n[1]} failed');await b.close();return n[1]
sys.exit(1 if asyncio.run(main()) else 0)
