# Real touches on the admin site against a fake cloud.  python3 -m http.server 8765 must be running in the repo root.  Usage: touch-admin.py [today,leaves,rules,alerts,safety]
import asyncio,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__));ONLY=sys.argv[1].split(',') if len(sys.argv)>1 else None
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);n=[0,0]
        def ok(name,v,x=''): n[0 if v else 1]+=1;print('PASS' if v else 'FAIL',name,x if not v else '')
        async def fresh(init='',tab=None):
            c=await b.new_context(viewport={"width":360,"height":703},device_scale_factor=1,is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:300]));stub=open(ROOT+"/admin-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.clock.set_fixed_time("2026-12-24T10:30:00+08:00")
            if init: await pg.add_init_script(init)
            await pg.goto("http://localhost:8765/admin/index.html");await pg.wait_for_selector('#tdHead,.gate',timeout=15000);await pg.wait_for_timeout(1800)
            if tab: await pg.evaluate("t=>setTab(t)",tab);await pg.wait_for_timeout(1300)
            cdp=await c.new_cdp_session(pg)
            async def T(k,pts): await cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
            async def drag(a,z,s=8,gap=25):
                await T('touchStart',[a])
                for q in range(1,s+1): await T('touchMove',[(a[0]+(z[0]-a[0])*q/s,a[1]+(z[1]-a[1])*q/s)]);await pg.wait_for_timeout(gap)
                await T('touchEnd',[])
            return c,pg,drag,errs
        E=lambda pg,s,a=None:pg.evaluate(s,a) if a is not None else pg.evaluate(s)
        at=lambda pg,sel:pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.left,r.top]}",sel)
        hk=lambda pg,u:pg.evaluate("i=>{const r=document.querySelector(`.hk[data-id=${i}]`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}",u)
        busy="document.getAnimations().filter(a=>a.playState==='running').length"
        want=lambda k:not ONLY or k in ONLY
        writes=lambda pg:pg.evaluate("window.__writes.filter(w=>!(w[0]==='set'&&w[3]&&'photoURL' in w[3]))")
        if want('today'):
            c,pg,drag,errs=await fresh();t=await E(pg,"document.querySelector('.rack[data-g=早] h3').innerText.replace(/\\s+/g,'')");ok('counts today','缺李佳穎' in t and t.endswith('3人'),t)
            ok('real helmets in the colour of the unit',await E(pg,"document.documentElement.classList.contains('hats')&&[...document.querySelectorAll('#tdRoster .hat')].every(e=>getComputedStyle(e).backgroundImage.includes('blob:'))"))
            m=await hk(pg,'u1');await pg.tap('[aria-label=後一天]');await pg.wait_for_timeout(160);n1=await E(pg,busy);await pg.wait_for_timeout(1500);z=await hk(pg,'u1');ok('next day: helmets fly to their new shelf',n1>0 and abs(m[0]-z[0])+abs(m[1]-z[1])>4,[n1,m,z]);ok('header follows','12 月 25 日' in await E(pg,"document.querySelector('#tdHead').innerText"));ok('nothing keeps moving afterwards',await E(pg,busy)==0)
            await pg.tap('.dayhead .link');await pg.wait_for_timeout(1500);ok('back to today',await E(pg,"document.querySelector('.days [aria-current]').dataset.v")=='2026-12-24')
            q=await hk(pg,'u6');await E(pg,"y=>scrollBy(0,y)",max(0,q[1]-400));await pg.wait_for_timeout(200);q=await hk(pg,'u6');await pg.touchscreen.tap(*q);await pg.wait_for_timeout(500);ok('tapping a helmet opens that person',await E(pg,"document.querySelector('#sheet strong').textContent")=='張偉');await pg.tap('[data-do=closeSheet]');await pg.wait_for_timeout(300);await E(pg,"scrollTo(0,0)")
            q=await at(pg,'.rack[data-g=早] .shelf');await drag((q[0],q[1]),(q[0]+4,q[1]-200));await pg.wait_for_timeout(500);y=await E(pg,"scrollY");ok('vertical swipe on a shelf scrolls the page',y>80,y);await E(pg,"scrollTo(0,0)")
            d=await at(pg,'.days');x=await E(pg,"document.querySelector('.days').scrollLeft");await drag((300,d[1]),(60,d[1]),8);await pg.wait_for_timeout(700);ok('day strip swipes',await E(pg,"document.querySelector('.days').scrollLeft")>x+100)
            await E(pg,"document.querySelector('.days').scrollLeft=0");await pg.tap('[data-do=unitF][data-v=研磨股B班]');await pg.wait_for_timeout(1200);ok('unit filter',await E(pg,"document.querySelectorAll('#tdRoster .hk').length")==2)
            r=await E(pg,"[...document.querySelectorAll('.hk,.days button,.chips button,.dock button')].map(e=>[e.className||e.dataset.v,e.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.height<44||r.width<40)).map(([n,r])=>n+' '+Math.round(r.width)+'x'+Math.round(r.height))");ok('everything to press is large enough',not r,r[:5])
            await E(pg,"openPerson('u1')");await pg.select_option('#lockRt_u1','2on2off');await pg.tap('[data-do=saveLock]');await pg.wait_for_timeout(700);w=await writes(pg);ok('lock writes one person only',len(w)==1 and w[0][1]=='users' and w[0][2]=='u1' and w[0][3]=={'lockedUnit':'研磨股B班','lockedRt':'2on2off','unit':'研磨股B班','rt':'2on2off'},w);ok('sheet closes after saving',not await E(pg,"document.querySelector('#sheet').open"))
            await E(pg,"openPerson('u2')");await E(pg,"document.querySelector('#sheet details').open=true");await pg.tap('[data-do=delUser]');await pg.wait_for_timeout(400);ok('delete needs the tick',await E(pg,"document.querySelector('#ask [value=\"1\"]').disabled"));await pg.tap('#ask [value="0"]');await pg.wait_for_timeout(300);ok('cancel deletes nothing',len(await writes(pg))==1)
            await pg.tap('[data-do=delUser]');await pg.wait_for_timeout(300);await pg.tap('#askCheck');await pg.tap('#ask [value="1"]');await pg.wait_for_timeout(500);w=await writes(pg);ok('confirmed delete',w[-1][:3]==['delete','users','u2'] and not await E(pg,"USERS.some(u=>u.id==='u2')"),w[-1])
            ok('private fields never kept',await E(pg,"!USERS.some(u=>'sal' in u||'notes' in u)"));print(errs or 'no page errors');await c.close()
        if want('leaves'):
            c,pg,drag,errs=await fresh(tab='leaves')
            await pg.tap('#lvMonth button[data-v="24"]');await pg.wait_for_timeout(500);t=await E(pg,"document.querySelector('.only').innerText");ok('tapping a day filters the list','12/24' in t,t);await pg.tap('.only button');await pg.wait_for_timeout(300);ok('and back',await E(pg,"document.querySelectorAll('.lday').length")>8)
            await pg.fill('#lvFind','小明');await pg.wait_for_timeout(300);ok('search keeps focus and filters',await E(pg,"document.activeElement.id==='lvFind'&&[...document.querySelectorAll('.lday strong')].every(e=>e.textContent==='陳小明')"));await pg.fill('#lvFind','')
            await pg.tap('[aria-label=上個月]');await pg.wait_for_timeout(700);ok('previous month',await E(pg,"leavesYM")=='2026-11' and '11 月' in await E(pg,"document.querySelector('.dayhead h2').innerText"));print(errs or 'no page errors');await c.close()
        if want('rules'):
            c,pg,drag,errs=await fresh(tab='rotations');a=await E(pg,"document.querySelector('#ringCap').innerText");q=await at(pg,'#stage .gear');await drag((q[0]-95,q[1]-80),(q[0]+95,q[1]-80),8,16);await pg.wait_for_timeout(2500);z=await E(pg,"document.querySelector('#ringCap').innerText");ok('ring spins to another day',a!=z,[a,z])
            await pg.tap('[data-do=rotNew]');await pg.wait_for_timeout(400)
            for s in '早早早休休': await pg.tap(f'.keys [data-v={s}]');await pg.wait_for_timeout(80)
            await pg.tap('.keys .x');await pg.wait_for_timeout(500);ok('names itself',await E(pg,"[$('newRotName').value,$('newRotId').value,$('newRotCycle').value].join()")=='做3休1,3on1off,早,早,早,休');await pg.tap('[data-do=addRot]');await pg.wait_for_timeout(700);w=await writes(pg)
            ok('saves the rule and touches nothing else',len(w)==1 and list(w[0][1])==['rotations'] and [r['id'] for r in w[0][1]['rotations']]==['4on2off','2on2off','3on1off'],w);ok('shows the new rule',await E(pg,"document.querySelector('.rule.on strong').textContent")=='做3休1')
            await pg.tap('.rule.on [data-do=delRot]');await pg.wait_for_timeout(300);await pg.tap('#ask [value="1"]');await pg.wait_for_timeout(600);ok('deletes it again',await E(pg,"window.__cfg.rotations.length")==2)
            await E(pg,"setTab('units')");await pg.wait_for_timeout(900);await E(pg,"window.__cfg.units.push('別人剛加的')");await pg.fill('#newUnit','新單位');await pg.tap('[data-do=addUnit]');await pg.wait_for_timeout(700);ok("keeps another admin's change",await E(pg,"window.__cfg.units.join()")=='研磨股A班,研磨股B班,研磨股C班,冷精股,別人剛加的,新單位',await E(pg,"window.__cfg.units.join()"))
            await E(pg,"setTab('leaveTypes')");await pg.fill('#newLTName','公假');await pg.tap('.sws [data-v=\"#009688\"]');await pg.wait_for_timeout(200);ok('form survives a colour change',await E(pg,"$('newLTName').value")=='公假');await pg.tap('[data-do=addLT]');await pg.wait_for_timeout(600);ok('leave type saved',await E(pg,"JSON.stringify(window.__cfg.leaveTypes.at(-1))")=='{"id":"公假","name":"公假","nameId":"公假","step":1,"color":"#009688","otDeduct":4}');print(errs or 'no page errors');await c.close()
        if want('alerts'):
            c,pg,drag,errs=await fresh(tab='wxAlerts');await pg.tap('.al:nth-child(5) [data-do=alOpen]');await pg.wait_for_timeout(200)
            for _ in range(3): await pg.tap('.al.open [data-do=thrStep][data-v$="|1"]');await pg.wait_for_timeout(60)
            await pg.wait_for_timeout(1000);w=await writes(pg);ok('three quick steps make one write',len(w)==1 and w[0][1]['wxAlerts']['rainProb']==75 and w[0][1]['wxAlerts']['heatThreshold']==36,len(w))
            await pg.tap('.al.open [data-do=winAdd]');await pg.wait_for_timeout(500);await pg.select_option('.al.open .win select:nth-of-type(1)','05');await pg.wait_for_timeout(1000);ok('detection window',await E(pg,"JSON.stringify(window.__cfg.wxAlerts.timeWindows.rain)")=='[{"start":"05:00","end":"08:00"}]',await E(pg,"JSON.stringify(window.__cfg.wxAlerts.timeWindows.rain)"))
            await pg.tap('.al:nth-child(9) [role=switch]');await pg.wait_for_timeout(500);ok('switch',await E(pg,"window.__cfg.wxAlerts.fog")==True);ok('stays open after saving',await E(pg,"!!document.querySelector('.al.open')"));ok('out of range is pulled back',await E(pg,"wxSetThr('heatThreshold','999',28,45)")==45);await pg.wait_for_timeout(900)
            await E(pg,"wxSetThr('coldThreshold',5,-5,20);dispatchEvent(new Event('pagehide'))");await pg.wait_for_timeout(200);ok('leaving the page saves first',await E(pg,"window.__cfg.wxAlerts.coldThreshold")==5);print(errs or 'no page errors');await c.close()
        if want('safety'):
            c,pg,drag,errs=await fresh('window.__cfgFail=1');ok('unreadable settings: nothing to edit',await E(pg,"!document.querySelector('.dock')&&/讀不到/.test($('app').innerText)"));r=await E(pg,"mutate('units',()=>[])");ok('and writes are refused',r is False and not await writes(pg));await E(pg,"window.__cfgFail=0");await pg.tap('[data-do=reload]');await pg.wait_for_timeout(900);ok('retry works',await E(pg,"!!document.querySelector('.dock')"));await c.close()
            c,pg,drag,errs=await fresh(tab='wxAlerts');await E(pg,"window.__offline=1");await pg.tap('.masters [role=switch]');await pg.wait_for_timeout(500);ok('offline: switch goes back and says so',await E(pg,"document.querySelector('.masters [role=switch]').getAttribute('aria-checked')")=='true' and '沒有存成功' in await E(pg,"$('toast').textContent"));await c.close()
            c,pg,drag,errs=await fresh(tab='admins');ok('a normal admin cannot manage admins',await E(pg,"!document.querySelector('[data-do=addAdmin],[data-do=delAdmin]')"));await E(pg,"onUser(null)");ok('signing out drops all data',await E(pg,"!USERS.length&&!LEAVES_DATA.length&&!Object.keys(LEAVES_BY_MONTH).length&&!document.querySelector('.dock')"));await c.close()
            c,pg,drag,errs=await fresh("Object.defineProperty(HTMLImageElement.prototype,'src',{set(v){if(!/images\\/admin/.test(v))this.setAttribute('src',v);else setTimeout(()=>this.onerror&&this.onerror(new Event('error')),0)}})");ok('without the helmet pictures the first letters stand in',await E(pg,"!document.documentElement.classList.contains('hats')&&[...document.querySelectorAll('#tdRoster .hk')].every(e=>e.innerText.trim().length>0&&e.getBoundingClientRect().height>40)"))
            for t in ['leaves','rotations','units','users','admins']: await E(pg,"t=>setTab(t)",t);await pg.wait_for_timeout(500)
            print(errs or 'no page errors');n[1]+=bool(errs);await c.close()
        print(f'{n[0]} passed, {n[1]} failed');await b.close()
asyncio.run(main())
