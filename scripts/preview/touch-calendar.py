# Touch checks for the roster page (Chromium, synthetic account and weather, all outside requests blocked).
#   python3 -m http.server 8765 --bind 127.0.0.1   then   python3 scripts/preview/touch-calendar.py
import asyncio,json,sys,os
from playwright.async_api import async_playwright
W,H,DPR=int(os.environ.get('W',360)),int(os.environ.get('H',703)),float(os.environ.get('D',1))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":W,"height":H},device_scale_factor=DPR,is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block")
        pg=await c.new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)[:300]));pg.on("console",lambda m:errs.append(m.text[:200]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
        stub=open("scripts/preview/fb-stub.js").read()
        async def rt(r):
            u=r.request.url
            if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
            return await (r.continue_() if u.startswith('http://localhost:8765') else r.abort())
        await pg.route("**/*",rt);await pg.add_init_script(path="scripts/preview/seed.js")
        await pg.clock.set_fixed_time('2026-12-23T10:30:00+08:00');await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500)
        fx=open('scripts/preview/fixture.js').read();await pg.evaluate(fx);await pg.wait_for_timeout(600)
        await pg.evaluate("WxFx.setQuality('subtle');UI_TAB='calendar';render()");await pg.wait_for_timeout(3000)  # low quality: software rendering must stay responsive
        cdp=await c.new_cdp_session(pg)
        async def t(kind,x=None,y=None): await cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[] if x is None else [{"x":x,"y":y}]})
        async def pos(k): return await pg.evaluate("k=>{const r=document.getElementById('cal-date-'+k).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",k)
        st=lambda:pg.evaluate("({sel:document.querySelector('.v4-cell.sel')?.dataset.date,stage:document.getElementById('day-stage')?.dataset.date,page:document.querySelector('.v4-month')?.dataset.page,modal:!!document.querySelector('#mr .modal-sheet'),title:document.getElementById('day-dialog-title')?.textContent,y:scrollY,gl:MyShiftBoard.state().gl})")
        async def tap(x,y): await t("touchStart",x,y);await pg.wait_for_timeout(50);await t("touchEnd")
        async def swipe(x0,y0,x1,y1,n=8,ms=14,shots=None):
            await t("touchStart",x0,y0)
            for i in range(1,n+1):
                await t("touchMove",x0+(x1-x0)*i/n,y0+(y1-y0)*i/n);await pg.wait_for_timeout(ms)
            if shots: await pg.screenshot(path=shots,type='jpeg',quality=80)
            await t("touchEnd")
        def ok(n,v,d=''): print(('PASS ' if v else 'FAIL ')+n,'' if v else d)
        s=await st();ok('today selected by default',s['sel']=='2026-12-23' and s['gl'],s)
        await tap(*await pos('2026-12-10'));await pg.wait_for_timeout(500);s=await st();ok('tap selects without opening',s['sel']==s['stage']=='2026-12-10' and not s['modal'],s)
        await tap(*await pos('2026-12-10'));await pg.wait_for_timeout(700);s=await st();ok('second tap opens that date',s['modal'] and '12月10日' in (s['title'] or ''),s)
        await pg.evaluate("document.querySelector('#mr [data-a=close].modal-done').click()");await pg.wait_for_timeout(700);s=await st();ok('selection kept after closing',s['sel']=='2026-12-10' and not s['modal'],s)
        # hold then slide
        a,bp=await pos('2026-12-15'),await pos('2026-12-18')
        await t("touchStart",*a);await pg.wait_for_timeout(420);seen=[]
        for i in range(1,13):
            await t("touchMove",a[0]+(bp[0]-a[0])*i/12,a[1]);await pg.wait_for_timeout(40);seen.append((await st())['stage'])
        await t("touchEnd");await pg.wait_for_timeout(500);s=await st();ok('hold and slide scans dates',s['sel']=='2026-12-18' and len(set(seen))>=3 and not s['modal'] and s['y']==0,(s,seen))
        # quick vertical drag scrolls and does not select
        a=await pos('2026-12-10');await swipe(a[0],a[1]+60,a[0]+3,a[1]-120,10,12);await pg.wait_for_timeout(700);s=await st();ok('vertical drag scrolls only',s['y']>40 and s['sel']=='2026-12-18',s)
        await pg.evaluate("window.scrollTo(0,0)");await pg.wait_for_timeout(400)
        a=await pos('2026-12-10');await swipe(a[0]+70,a[1],a[0]-90,a[1]+4,8,14);
        for i,ms in enumerate((60,120,140,200)): await pg.wait_for_timeout(ms)
        await pg.wait_for_timeout(900);s=await st();ok('swipe left → next month, one step',s['page']=='2027-01' and s['stage']=='2027-01-01' and not s['modal'],s)
        a=await pos('2027-01-13');await swipe(a[0]-60,a[1],a[0]+100,a[1],8,14);await pg.wait_for_timeout(1500);s=await st();ok('swipe right → back',s['page']=='2026-12',s)
        # the stage: step, swipe, cross-month
        await pg.evaluate("document.getElementById('cal-date-2026-12-31').click()");await pg.wait_for_timeout(500)
        r=await pg.evaluate("(()=>{const r=document.querySelector('.ds-copy').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
        await swipe(r[0]+50,r[1],r[0]-60,r[1],6,14);await pg.wait_for_timeout(900);s=await st();ok('stage swipe → next day (visible spill-over)',s['stage']=='2027-01-01' and s['page']=='2026-12',s)
        await pg.evaluate("document.querySelector('[data-day-step=\"1\"]').click()");await pg.wait_for_timeout(400);await pg.evaluate("document.querySelector('[data-day-step=\"1\"]').click()");await pg.wait_for_timeout(1300);s=await st();ok('stepping past the grid turns the month',s['stage']=='2027-01-03' and s['page']=='2027-01',s)
        await pg.evaluate("document.getElementById('cal-current').click()");await pg.wait_for_timeout(1300);s=await st();ok('本月 returns to today',s['page']=='2026-12' and s['stage']=='2026-12-23',s)
        await tap(*await pos('2026-12-10'));await pg.wait_for_timeout(500);await pg.evaluate("document.getElementById('cal-current').click()");await pg.wait_for_timeout(700);s=await st();ok('本月 in the same month also returns to today',s['stage']=='2026-12-23',s)
        for act,anchor in (('leave','.leave-entry'),('shift','#day-shift-section'),('events','#day-event-section')):
            await pg.evaluate(f"document.querySelector('[data-day-act={act}]').click()");await pg.wait_for_timeout(1300)
            v=await pg.evaluate("s=>{const r=document.querySelector('#mr '+s)?.getBoundingClientRect();return r?[r.top,innerHeight]:null}",anchor);ok('stage action '+act+' jumps to its form',v and -20<v[0]<v[1]*.75,v)
            await pg.evaluate("document.querySelector('#mr .modal-done').click()");await pg.wait_for_timeout(600)
        # data refresh must keep the choice and not flash
        await pg.evaluate("document.getElementById('cal-date-2026-12-16').click()");await pg.wait_for_timeout(400);await pg.evaluate("wxData.temp=23;wxData.currentCloud=35;render()");await pg.wait_for_timeout(500);s=await st();ok('refresh keeps the chosen day',s['stage']=='2026-12-16' and s['gl'],s)
        # keyboard
        await pg.evaluate("document.getElementById('cal-date-2026-12-16').focus()");await pg.keyboard.press('ArrowDown');await pg.keyboard.press('Enter');await pg.wait_for_timeout(400);s=await st();ok('keyboard moves and selects',s['stage']=='2026-12-23',s)
        # coming back from another tab: every date is on a visible block in the very first frame, and the words do not trail behind the glass
        await pg.evaluate("UI_TAB='today';render()");await pg.wait_for_timeout(900)
        v=await pg.evaluate("""()=>new Promise(done=>{const host=document.getElementById('app');new MutationObserver((_,o)=>{const b=host.querySelector('.cal-board');if(!b)return;o.disconnect();queueMicrotask(()=>{const s=MyShiftBoard.state();done([b.dataset.gl,s.tiles,s.unseen,getComputedStyle(b.querySelector('.v4-cell')).transitionDuration,document.querySelectorAll('.ui-enter').length])})}).observe(host,{childList:true,subtree:true});UI_TAB='calendar';render()})""")
        ok('dates readable in the first frame after a tab change',v[0]=='1' and v[1]>=28 and v[2]==0 and v[3]=='0s' and v[4]==0,v)
        ov=await pg.evaluate("document.documentElement.scrollWidth-innerWidth");ok('no sideways overflow',ov<=0,ov)
        print('errors:',errs[:6]);await b.close()
asyncio.run(main())
