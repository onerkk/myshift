# Is anything stretched by a leftover rule?  A new style sets `top`, an older one still sets `bottom` (or left / right), and the box
# quietly grows to fill the space between: that is how the globe's time label became a green block over the whole globe (v440–v478).
# Asks the browser which rule wins for every positioned element and pseudo element on every page and panel.
# python3 -m http.server 8765 must be running in the repo root.  Usage: stretch-check.py [port] [widths]
import asyncio,sys,os,re
from playwright.async_api import async_playwright
PORT=sys.argv[1] if len(sys.argv)>1 else '8765';WS=[int(v) for v in (sys.argv[2] if len(sys.argv)>2 else '360').split(',')];sys.argv=sys.argv[:1]
ROOT=os.path.dirname(os.path.abspath(__file__));__file__=ROOT+'/text-fit.py'
exec(open(__file__).read().split('async def main')[0]) # same list of screens
PICK="""()=>{let n=0;const o=[];document.querySelectorAll('[data-sc]').forEach(e=>e.removeAttribute('data-sc'));
for(const e of document.querySelectorAll('body *')){const has=q=>{const c=getComputedStyle(e,q);return(c.position==='absolute'||c.position==='fixed')&&(!q||c.content!=='none'&&c.content!=='normal')};
const a=has(null),b=has('::before'),d=has('::after');if(!a&&!b&&!d)continue;const k=(e.closest('[data-screen]')?.dataset.screen||'')+'|'+e.tagName+'.'+(e.getAttribute('class')||'')+'|'+(e.parentElement?.getAttribute('class')||'')+'|'+a+b+d;
if((window.__sc=window.__sc||new Set()).has(k))continue;__sc.add(k);e.setAttribute('data-sc',n++);o.push(k)}return o}"""
JOIN=re.compile(r'run-[lr]|joins-(prev|next)')
def winners(rules):
    best={}
    for i,m in enumerate(rules):
        r=m['rule'];st=r['style'];sel=r.get('selectorList',{}).get('text','')
        for p in st['cssProperties']:
            if p.get('disabled') or p.get('parsedOk') is False: continue
            n=p['name'];ps=[(n,p['value'])]
            if n=='inset': continue # its four longhands follow in the list
            if n not in('top','bottom','left','right','width','height'): continue
            imp=bool(p.get('important'))
            if n in best and best[n][2] and not imp: continue
            best[n]=(p['value'].replace('!important','').strip(),i,imp,sel)
    return best
def sets(rule,name):
    return any(p['name']==name or p['name']=='inset' for p in rule['rule']['style']['cssProperties'])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);found={}
        for W in WS:
            c=await b.new_context(viewport={"width":W,"height":703 if W<900 else 900},is_mobile=W<900,has_touch=True,locale="zh-TW",timezone_id="Asia/Taipei",service_workers="block");pg=await c.new_page();stub=open(ROOT+"/fb-stub.js").read()
            async def rt(r):
                u=r.request.url
                if '/vendor/firebase/' in u: return await r.fulfill(body=stub if "app-compat" in u else "",content_type="application/javascript")
                return await (r.continue_() if u.startswith((f'http://localhost:{PORT}','data:','blob:')) else r.abort())
            await pg.route("**/*",rt);await pg.add_init_script(path=ROOT+"/seed.js");await pg.add_init_script(path=ROOT+"/wild-fixture.js");await pg.clock.set_fixed_time("2026-12-24T10:30:00+08:00")
            s=await c.new_cdp_session(pg);n_el=0
            async def load():
                await pg.goto(f"http://localhost:{PORT}/index.html");await pg.wait_for_timeout(1800);await pg.evaluate(open(ROOT+"/fixture.js").read());await pg.evaluate(f"lang='zh';{PAY}render()")
            await load();memo=set()
            for name,js,sel in SCREENS:
                if js is None: await load();continue
                try: await pg.evaluate("()=>{"+js+"}")
                except Exception as e: print(name,'could not open');continue
                await pg.wait_for_timeout(900);keys=await pg.evaluate(PICK);await s.send('DOM.enable');await s.send('CSS.enable')
                root=(await s.send('DOM.getDocument',{'depth':0}))['root']['nodeId'];ids=(await s.send('DOM.querySelectorAll',{'nodeId':root,'selector':'[data-sc]'}))['nodeIds']
                for k,nid in zip(keys,ids):
                    try: at=(await s.send('DOM.describeNode',{'nodeId':nid}))['node'];m=await s.send('CSS.getMatchedStylesForNode',{'nodeId':nid})
                    except Exception: continue
                    at=at['nodeName'].lower()+'.'+dict(zip(at['attributes'][::2],at['attributes'][1::2])).get('class','').replace(' ','.');k=(name,at)
                    if k in memo: continue
                    memo.add(k);n_el+=1
                    inline={q['name'] for q in m.get('inlineStyle',{}).get('cssProperties',[])}
                    for who,rules in [('',m.get('matchedCSSRules',[]))]+[('::'+q['pseudoType'],q['matches']) for q in m.get('pseudoElements',[]) if q['pseudoType'] in('before','after')]:
                        w=winners(rules)
                        for a,z,size in(('top','bottom','height'),('left','right','width')):
                            if a not in w or z not in w or a in inline or z in inline: continue
                            if w[a][0]=='auto' or w[z][0]=='auto' or (size in w and w[size][0] not in('auto','')): continue
                            ra,rz=rules[w[a][1]],rules[w[z][1]]
                            if w[a][1]==w[z][1] or sets(ra,z) or sets(rz,a): continue
                            if JOIN.search(w[a][3]) and JOIN.search(w[z][3]): continue # the bar of a run of shifts reaches both neighbours on purpose
                            found.setdefault((at+who,a,w[a][0],w[a][3][-90:],z,w[z][0],w[z][3][-90:]),name)
            print(W,'positioned elements checked:',n_el);await c.close()
        print('stretched by two rules that do not know each other:',len(found));[print(' ',v,'·',*k,sep=' | ') for k,v in found.items()];await b.close();sys.exit(1 if found else 0)
asyncio.run(main())
