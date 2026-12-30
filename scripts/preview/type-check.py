# Is every character of the big serif headings in our own font, and is any emoji left where a real object should be?  Opens each page and panel, collects the characters that are set in the
# serif, and lists the ones missing from fonts/serif-*.woff2 (the phone would draw those in another typeface).
# python3 -m http.server 8765 must be running in the repo root.  Usage: type-check.py [add]   → add: write them to scripts/fonts/extra.txt, then run scripts/fonts/build.py
import asyncio,sys,os,glob
from playwright.async_api import async_playwright
from fontTools.ttLib import TTFont
ADD=sys.argv[1:]==['add'];sys.argv=sys.argv[:1]
ROOT=os.path.dirname(os.path.abspath(__file__));__file__=ROOT+'/text-fit.py'
exec(open(__file__).read().split('async def main')[0]) # same list of screens
HAVE=set();[HAVE.update(TTFont(f).getBestCmap()) for f in glob.glob(ROOT+'/../../fonts/serif-*.woff2')]
JS="""()=>{const o={},add=(t,e)=>{for(const c of t)if(c>'\\u2e7f')(o[c]=o[c]||e.className||e.tagName)};
for(const e of document.querySelectorAll('body *')){if(!e.childNodes.length||!getComputedStyle(e).fontFamily.startsWith('"MS Figures"'))continue;for(const n of e.childNodes)if(n.nodeType===3)add(n.data,e)}return o}"""
EMO="""()=>{const o=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data.replace(/[©®™↔↕]/g,'');if(!/\\p{Extended_Pictographic}/u.test(t))continue;const e=n.parentElement;if(e.closest('script,style,[hidden]'))continue;const r=e.getBoundingClientRect();if(r.width&&r.height)o.push((e.getAttribute('class')||e.tagName)+': '+t.trim().slice(0,40))}return o}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);miss={};seen=set();emoji={}
        for day in ("2026-12-24T10:30:00+08:00","2026-08-29T21:30:00+08:00"):
            c=await b.new_context(viewport={"width":360,"height":703},is_mobile=True,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith(('http://localhost:8765','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.add_init_script(path=ROOT+"/wild-fixture.js");await pg.clock.set_fixed_time(day)
            async def load():
                await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(1800);await pg.evaluate(open(ROOT+"/fixture.js").read());await pg.evaluate(f"lang='zh';{PAY}render()")
            await load()
            for name,js,sel in SCREENS:
                if js is None: await load();continue
                try: await pg.evaluate("()=>{"+js+"}")
                except Exception as e: print(name,'could not open');continue
                await pg.wait_for_timeout(700);r=await pg.evaluate(JS);seen|=set(r);[emoji.setdefault(k,name) for k in await pg.evaluate(EMO)]
                for k,w in r.items():
                    if ord(k) not in HAVE: miss.setdefault(k,(name,w))
            await c.close()
        print('serif characters on screen:',len(seen),' missing:',len(miss));[print(' ',k,hex(ord(k)),*w) for k,w in sorted(miss.items())]
        print('emoji on screen:',len(emoji));[print('  ',v,k) for k,v in emoji.items()]
        if ADD and miss: f=ROOT+'/../fonts/extra.txt';old=open(f,encoding='utf8').read() if os.path.exists(f) else '';open(f,'w',encoding='utf8').write(''.join(sorted(set(old.strip())|set(miss)))+'\n')
        await b.close()
asyncio.run(main())
