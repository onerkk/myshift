# Real touch events on the pop-up panels.  python3 -m http.server 8765 must be running in the repo root.  Usage: touch-panels.py [wx,tide,...]
import asyncio,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));ONLY=sys.argv[1].split(',') if len(sys.argv)>1 else None
TIDE="""(()=>{const d0=new Date(),t=[];for(let i=0;i<8;i++){const d=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i),k=ek(d.getFullYear(),d.getMonth()+1,d.getDate());[['03:12','乾潮',-62],['09:31','滿潮',84],['15:40','乾潮',-41],['21:55','滿潮',71]].forEach((q,j)=>t.push({date:k,time:k+'T'+q[0]+':00+08:00',type:q[1],height:q[2]+((i*13+j*7)%17)-8}))}tideData={station:'布袋',county:'嘉義縣',tides:t};showTideDetail()})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);n=[0,0]
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,x)
        async def fresh():
            c=await b.new_context(viewport={"width":360,"height":703},device_scale_factor=1,is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:300]));stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.clock.set_fixed_time("2026-12-24T10:30:00+08:00")
            await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500);await pg.evaluate(open(ROOT+"/fixture.js").read());cdp=await c.new_cdp_session(pg)
            async def T(k,pts): await cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
            async def drag(a,z,s=8,hold=0,up=True,gap=25):
                await T('touchStart',[a])
                for q in range(1,s+1): await T('touchMove',[(a[0]+(z[0]-a[0])*q/s,a[1]+(z[1]-a[1])*q/s)]);await pg.wait_for_timeout(gap)
                await pg.wait_for_timeout(hold)
                if up: await T('touchEnd',[])
            box=lambda s:pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left,r.top,r.width,r.height]}",s)
            return c,pg,drag,box,errs
        want=lambda k:not ONLY or k in ONLY
        W=lambda pg,s:pg.evaluate("s=>document.querySelector(s).textContent",s)
        if want('wx'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("showWxDetail()");await pg.wait_for_timeout(2500);r=await box('.x-dio-stage');a=await W(pg,'[data-r=when]')
            await drag((300,r[1]+200),(120,r[1]+204),10);await pg.wait_for_timeout(1500);x=[a,await W(pg,'[data-r=when]'),await pg.evaluate("document.querySelector('.x-dio-track').scrollLeft%60")];ok('swipe left moves forward and rests on a whole hour',x[0]!=x[1] and x[1]>x[0] and x[2]==0,x)
            s0=await pg.evaluate("document.querySelector('.v4-wxsheet').scrollTop");await drag((180,r[1]+300),(182,r[1]+60),8);await pg.wait_for_timeout(700);s1=await pg.evaluate("document.querySelector('.v4-wxsheet').scrollTop");ok('vertical swipe on the scene scrolls the sheet',s1>s0+80,s1)
            await pg.evaluate("document.querySelector('.v4-wxsheet').scrollTop=0");await pg.wait_for_timeout(300);m=await box('.x-dio-map');await pg.touchscreen.tap(m[0]+m[2]*(20.5/24),m[1]+14);await pg.wait_for_timeout(1800);ok('tapping the day strip jumps to that hour',(await W(pg,'[data-r=when]')).startswith('20:00'),await W(pg,'[data-r=when]'))
            await pg.evaluate("document.querySelector('.x-tells').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300);await pg.tap('.x-tell:nth-child(4)');await pg.wait_for_timeout(1800);ok('tapping a highlight flies there',(await W(pg,'[data-r=when]')).startswith('14:00'),await W(pg,'[data-r=when]'))
            await pg.evaluate("document.querySelector('.v4-wxsheet').scrollTop=0");await pg.tap('.detail-day-tab:nth-child(2)');await pg.wait_for_timeout(1500);ok('another day keeps the hour',(await W(pg,'[data-r=when]')).startswith('14:00') and await pg.evaluate("document.querySelector('.x-dio').dataset.date")=='2026-12-25',await W(pg,'[data-r=when]'))
            await pg.tap('[data-sheet-back]');await pg.wait_for_timeout(900);ok('back closes it',await pg.evaluate("!document.querySelector('.x-dio')"));print(errs or 'no page errors');await c.close()
        if want('tide'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate(TIDE);await pg.wait_for_timeout(2500);r=await box('.x-dio-stage');a=await W(pg,'[data-r=temp]');ok('opens at now',(await W(pg,'[data-r=when]')).startswith('10:30'),a)
            await drag((300,r[1]+200),(170,r[1]+204),10,200);await pg.wait_for_timeout(1500);x=await W(pg,'[data-r=temp]');ok('level falls while the tide goes out',int(x[:-2])<int(a[:-2]),[a,x]);await pg.evaluate("document.querySelector('.x-ex:nth-child(4)').scrollIntoView({block:'center'})");await pg.tap('.x-ex:nth-child(4)');await pg.wait_for_timeout(1800);x=[await W(pg,'[data-r=when]'),await W(pg,'[data-r=temp]'),await W(pg,'.x-ex:nth-child(4)>strong')];ok('tapping high tide lands on its official height',x[1]==x[2],x);print(errs or 'no page errors');await c.close()
        if want('find'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("UI_TAB='today';render()");await pg.wait_for_timeout(900);await pg.tap('[data-find]');await pg.wait_for_timeout(1200);ok('starts on today','12/24' in await W(pg,'.x-fcur'))
            await pg.tap('.x-find [data-filter="休"]');await pg.wait_for_timeout(500);a=await W(pg,'.x-fcur strong');await pg.tap('.x-fbar [data-step="1"]');await pg.wait_for_timeout(500);x=[a,await W(pg,'.x-fcur strong'),await W(pg,'.x-fnav [role=status]')];ok('filter lights rest days and the arrow steps through them',a!=x[1] and '輪休' in a and '輪休' in x[1] and '2 / ' in x[2],x)
            t=await box('.x-wgrid [data-day="9"]');await pg.touchscreen.tap(t[0]+t[2]/2,t[1]+t[3]/2);await pg.wait_for_timeout(400);ok('tapping a tile selects that day','1/2 ' in await W(pg,'.x-fcur strong'),await W(pg,'.x-fcur strong'))
            y0=await pg.evaluate("document.querySelector('.x-fscroll').scrollTop");r=await box('.x-wall');await drag((180,r[1]+200),(182,r[1]+20),8);await pg.wait_for_timeout(600);ok('the wall scrolls',await pg.evaluate("document.querySelector('.x-fscroll').scrollTop")>y0+60)
            await pg.evaluate("(()=>{const d=document.querySelector('.x-fdate input');d.value='2027-03-08';d.onchange()})()");await pg.wait_for_timeout(700);ok('asking for a date shows its shift','3/8 ' in await W(pg,'.x-fcur strong'),await W(pg,'.x-fcur'))
            await pg.tap('.x-fcur');await pg.wait_for_timeout(1200);ok('opens that day',await pg.evaluate("S.modal&&S.modal.m===3&&S.modal.d===8&&!document.querySelector('.x-find')"));print(errs or 'no page errors');await c.close()
        if want('loc'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("loadWx=o=>{window.__l=o};openWxLocation()");await pg.wait_for_timeout(3500);r=await box('.x-pm-stage')
            await pg.touchscreen.tap(r[0]+r[2]*.36,r[1]+r[3]*.62);await pg.wait_for_timeout(1500);x=await W(pg,'.x-pm-tip');ok('tapping the island picks a county','：點一個鄉鎮市區' in x,x)
            await pg.touchscreen.tap(r[0]+r[2]*.50,r[1]+r[3]*.50);await pg.wait_for_timeout(900);x=[await W(pg,'.x-pm-tip'),await pg.evaluate("document.querySelector('.x-pm-pick').hidden")];ok('tapping inside it picks a township','已選' in x[0] and not x[1],x)
            await pg.tap('.x-pm-back');await pg.wait_for_timeout(1200);ok('back to the island','點一個縣市' in await W(pg,'.x-pm-tip'))
            await pg.evaluate("document.querySelector('#wx-location-query').scrollIntoView({block:'center'})");await pg.fill('#wx-location-query','善化');await pg.wait_for_timeout(300);await pg.tap('#wx-location-results [data-local]');await pg.wait_for_timeout(700);x=await pg.evaluate("[JSON.parse(localStorage.getItem('_wxManual')).place.display,!!document.querySelector('#wx-location-dialog')]");ok('typed search picks a township without the network',x==['臺南市 善化區',False],x);print(errs or 'no page errors');await c.close()
        if want('share'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("MyShiftShare.open(2026,12)");await pg.wait_for_selector('.x-print img',timeout=30000);await pg.wait_for_timeout(700);r=await box('#share-preview-frame')
            await pg.tap('.x-fmt button:nth-child(2)');await pg.wait_for_selector('.x-print.phone',timeout=30000);await pg.wait_for_timeout(700);x=await pg.evaluate("[document.querySelector('.x-print img').naturalWidth,document.querySelector('.x-print img').naturalHeight,document.querySelector('.share-primary').disabled]");ok('wallpaper is made at 1440x3120 and can be shared',x==[1440,3120,False],x)
            p=(r[0]+r[2]/2,r[1]+r[3]/2);await pg.touchscreen.tap(*p);await pg.wait_for_timeout(400);x=await pg.evaluate("document.querySelector('#share-preview-frame').classList.contains('is-zoomed')");ok('tap zooms',x);await pg.tap('#share-zoom');await pg.wait_for_timeout(400);ok('and back',not await pg.evaluate("document.querySelector('#share-preview-frame').classList.contains('is-zoomed')"));print(errs or 'no page errors');await c.close()
        if want('help'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("UI_TAB='more';S.showH=true;render()");await pg.wait_for_timeout(900);await pg.fill('.x-hq','下雨');await pg.wait_for_timeout(300);x=await pg.evaluate("[...document.querySelectorAll('.x-help details:not([hidden]) summary')].map(e=>e.textContent)");ok('search narrows the list',0<len(x)<5,x)
            await pg.tap('.x-help details:not([hidden]) summary');await pg.wait_for_timeout(500);await pg.tap('.x-help details[open] .x-hgo');await pg.wait_for_timeout(1500);ok('the button opens the feature itself',await pg.evaluate("!!document.querySelector('.x-dio')&&!document.querySelector('.x-help')"));print(errs or 'no page errors');await c.close()
        if want('setup'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("sv=()=>{};S.step='type';render()");await pg.wait_for_timeout(900);await pg.tap('[data-a=pick]:last-of-type');await pg.wait_for_timeout(700);await pg.tap('[data-a=wizShift]');await pg.wait_for_timeout(700);x=await pg.evaluate("[S.rt,document.querySelectorAll('.x-seq').length]");ok('long cycle offers both early runs',x==['5on_mixed',10],x)
            want7=await pg.evaluate("[...document.querySelectorAll('.x-seq')[5].querySelectorAll('.x-ahead b')].map(e=>e.textContent).join('')");await pg.evaluate("document.querySelectorAll('.x-seq')[5].scrollIntoView({block:'center'})");await pg.tap('.x-seq:nth-child(6)');await pg.wait_for_timeout(900);got=await pg.evaluate("[0,1,2,3,4,5,6].map(i=>{const d=new Date(2026,11,24+i);return gs(d.getFullYear(),d.getMonth()+1,d.getDate())}).join('')");ok('the roster matches the row that was tapped',want7==got,[want7,got]);print(errs or 'no page errors');await c.close()
        if want('salary'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("sSAL=()=>{};Object.assign(SAL,{enabled:true,base:29500,meal:2400,position:1500,night:360,nightPolicy:'attendance',laborIns:1145,healthIns:710,welfare:168,union:100});window.__ids=(()=>{const d=new DOMParser().parseFromString(rSalary(),'text/html');return d.querySelectorAll('[id^=sal]').length})();UI_TAB='pay';S.showSal=true;render()");await pg.wait_for_timeout(900)
            x=await pg.evaluate("(()=>{const i=[...document.querySelectorAll('#mr [id^=sal]')].map(e=>e.id);return[i.length,new Set(i).size,window.__ids]})()");ok('every field is present exactly once',x[0]==x[1]==x[2],x)
            await pg.tap('[data-saltab=fixed]');await pg.wait_for_timeout(300);await pg.fill('#sal_base','0');await pg.tap('[data-saltab=bonus]');await pg.wait_for_timeout(200);await pg.tap('[data-a=salSave]');await pg.wait_for_timeout(500);x=await pg.evaluate("[S.showSal,document.querySelector('[data-saltab=fixed]').getAttribute('aria-selected')]");ok('a missing base wage is not saved and its page is shown',x==[True,'true'],x)
            await pg.fill('#sal_base','30000');await pg.tap('[data-saltab=bonus]');await pg.fill('#sal_proposal','500');await pg.tap('[data-a=salSave]');await pg.wait_for_timeout(700);x=await pg.evaluate("[S.showSal,SAL.base,SAL.meal,SAL.laborIns,getSalPeriod(PAY_VIEW.y,PAY_VIEW.m).proposal]");ok('saves fields from every tab, untouched ones unchanged',x==[False,30000,2400,1145,500],x);print(errs or 'no page errors');await c.close()
        if want('leaves'):
            c,pg,drag,box,errs=await fresh();await pg.evaluate("isAdmin=()=>true;loadLeavesOvData=()=>Promise.resolve();leavesOvYM='2026-12';leavesOvLoading=false;LEAVES_OV_DATA=['24','24','25'].map((d,i)=>({docId:'d'+i,uid:'u'+i,name:['甲','乙','丙'][i],unit:'A',leaveType:'sick',type:'leave',date:'2026-12-'+d,hours:8,startOffset:0,endOffset:480,shiftHours:12,shiftStartMinute:480,shiftCode:'早',schemaVersion:3,ts:{seconds:1}}));S.showLeavesOv=true;render()");await pg.wait_for_timeout(1000)
            r=await box('.x-lvchart');X=lambda d:r[0]+r[2]*(d-.5)/31*341/345;await drag((X(5),r[1]+60),(X(25),r[1]+62),10);await pg.wait_for_timeout(300);x=await W(pg,'[data-lv-read]');ok('sliding over the columns reads each day','12/25' in x and '1 人請假' in x,x)
            await pg.touchscreen.tap(X(24),r[1]+60);await pg.wait_for_timeout(400);x=await pg.evaluate("[document.querySelectorAll('.x-lvrow').length,document.querySelector('.x-lvpick').textContent]");ok('tapping a column shows only that day',x[0]==2 and '12/24' in x[1],x)
            await pg.tap('[data-lv-all]');await pg.wait_for_timeout(300);ok('back to the whole month',await pg.evaluate("document.querySelectorAll('.x-lvrow').length")==3);print(errs or 'no page errors');await c.close()
        print('passed',n[0],'failed',n[1]);await b.close()
asyncio.run(main())
