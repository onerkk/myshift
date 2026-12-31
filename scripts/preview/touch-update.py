"""Real taps on the site update tool against a stand-in GitHub (nothing leaves this machine).
   python3 -m http.server 8765 --directory .   then   python3 scripts/preview/touch-update.py [outdir]"""
import asyncio,base64,hashlib,io,json,os,re,sys,zipfile
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/upd';os.makedirs(OUT,exist_ok=True)
URL=os.environ.get('PAGE','http://localhost:8765/update/index.html');SECRET='test-only-not-a-real-key';ok=bad=0
def check(name,c,more=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print('✗',name,more)
sha=lambda b:hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
def pack(files):
    f=io.BytesIO()
    with zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED) as z:
        for k,v in files.items(): z.writestr(k,v)
    return f.getvalue()
SITE={'index.html':b'<html>old</html>','app.js':b'old','v4/skin.css':b'a{}','images/a.webp':b'RIFF0','payroll.js':b'same'}
class Hub:
    def __init__(s): s.head='a'*40;s.calls=[];s.blobs={};s.tree=None;s.commit=None;s.deny=0;s.pages='queued';s.moved=False;s.auth=set()
    async def __call__(s,r):
        q=r.request;p=q.url.split('api.github.com')[1];s.calls.append((q.method,p));s.auth.add(q.headers.get('authorization',''));J=lambda d,c=200:r.fulfill(status=c,body=json.dumps(d),content_type='application/json',headers={'access-control-allow-origin':'*'})
        if q.method=='OPTIONS': return await r.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'})
        if s.deny: return await J({'message':'no'},s.deny)
        d=q.post_data_json if q.post_data else None;p=p.split('?')[0].replace('/repos/onerkk/myshift','')
        if p=='': return await J({'default_branch':'main'})
        if p.startswith('/git/ref/'): return await J({'object':{'sha':'b'*40 if s.moved else s.head}})
        if p.startswith('/git/commits/'): return await J({'tree':{'sha':'t'*40}})
        if p.startswith('/git/trees/'): return await J({'truncated':False,'tree':[{'path':k,'sha':sha(v),'type':'blob','mode':'100644'} for k,v in SITE.items()]})
        if p=='/git/blobs': await asyncio.sleep(.12);b=base64.b64decode(d['content']);s.blobs[sha(b)]=b;return await J({'sha':sha(b)},201)
        if p=='/git/trees': s.tree=d;return await J({'sha':'n'*40},201)
        if p=='/git/commits': s.commit=d;return await J({'sha':'c'*40},201)
        if p.startswith('/git/refs/'): s.patch=d;return await J({})
        if p=='/actions/runs': return await J({'workflow_runs':[{'name':'pages build and deployment','status':'completed' if s.pages=='ok' else 'in_progress','conclusion':'success' if s.pages=='ok' else None,'html_url':'https://github.com/x'}]})
        if p=='/pages/builds': return await J([])
        return await J({'message':'?'},404)
async def page(b,hub,w=360,h=703,theme='dark',init=''):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5 if w<700 else 1,is_mobile=w<700,has_touch=True,locale='zh-TW',timezone_id='Asia/Taipei',service_workers='block');g=await c.new_page();g.er=[];g.urls=[]
    g.on('pageerror',lambda e:g.er.append(str(e)));g.on('request',lambda r:g.urls.append(r.url));await g.add_init_script(f"localStorage.setItem('_appearance','{theme}');"+init)
    async def rt(r):
        u=r.request.url
        if 'api.github.com' in u: return await hub(r)
        return await (r.continue_() if u.startswith(('http://localhost','data:','blob:')) else r.abort())
    await g.route('**/*',rt);await g.goto(URL);await g.wait_for_timeout(700);return g
state=lambda g:g.evaluate('document.body.dataset.s')
text=lambda g,i:g.evaluate(f"document.getElementById('{i}').textContent")
async def give(g,files,name='myshift-v999.zip'): await g.set_input_files('#zip',{'name':name,'mimeType':'application/zip','buffer':pack(files)});await g.wait_for_timeout(500)
GOOD={'myshift/index.html':b'<html>new</html>','myshift/app.js':b'new','myshift/v4/new.css':b'b{}','myshift/images/b.webp':b'RIFF1'*900,'myshift/payroll.js':b'same','myshift/private-import/2026-08-payroll.json':b'{}','myshift/.env':b'K=1','myshift/tests/a.test.cjs':b''}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        hub=Hub();g=await page(b,hub);shot=lambda n:g.screenshot(path=f'{OUT}/{n}.jpg',type='jpeg',quality=84)
        check('starts idle',await state(g)=='idle');await g.wait_for_timeout(500);check('the real photograph is behind the words',await g.evaluate("document.getElementById('stage').style.getPropertyValue('--shot').includes('images/scene/home.webp')"));await shot('1-idle')
        await give(g,GOOD);check('file without key asks for the key and sends nothing',await state(g)=='picked' and not hub.calls and '授權碼' in await text(g,'status'),await text(g,'status'));await shot('2-picked')
        await g.fill('#token',SECRET);await g.tap('#connect');await g.wait_for_function("['ready','error','same'].includes(document.body.dataset.s)",timeout=15000)
        check('test connection continues to the comparison',await state(g)=='ready',await state(g)+await text(g,'status'));check('counts',await text(g,'reviewTitle')=='4 個檔案要更新',await text(g,'reviewTitle'))
        files=await text(g,'files');check('private, hidden and test files are never listed',not re.search('private-import|\\.env|tests/|payroll',files),files);check('only reading so far',all(m in('GET','OPTIONS') for m,_ in hub.calls));await g.wait_for_timeout(1400);await g.evaluate('scrollTo(0,0)');await shot('3-ready');await g.evaluate('scrollTo(0,9999)');await g.wait_for_timeout(200);await shot('3b-ready')
        await g.tap('#publish');await g.wait_for_timeout(330);await g.evaluate('scrollTo(0,0)');check('sending shows a percentage',await state(g)=='sending' and '%' in await text(g,'percent'));check('nothing can be pressed twice',await g.evaluate("['publish','inspect','connect','zip'].every(i=>document.getElementById(i).disabled)"));await shot('4-sending')
        await g.wait_for_timeout(1500);check('waits for deployment',await state(g)=='deploying',await state(g));await shot('5-deploying');hub.pages='ok';await g.wait_for_timeout(5400);check('done',await state(g)=='done',await text(g,'status'));check('and the photograph is in focus',await g.evaluate("document.getElementById('stage').style.getPropertyValue('--c')")=='1');await shot('6-done')
        check('one commit on top of the inspected version',hub.commit['parents']==['a'*40] and hub.patch=={'sha':'c'*40,'force':False});check('exactly the changed files',sorted(x['path'] for x in hub.tree['tree'])==['app.js','images/b.webp','index.html','v4/new.css'] and hub.tree['base_tree']=='t'*40)
        store=await g.evaluate('JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})+document.cookie');check('the key stays in this page only',SECRET not in store and not any(SECRET in u for u in g.urls) and hub.auth<={'Bearer '+SECRET,''},store[:200])
        links=await g.evaluate("[...document.querySelectorAll('#links a')].map(a=>a.href)");check('links',any('?updated=' in l for l in links) and all(l.startswith(('https://github.com/','http://localhost')) for l in links),links)
        check('no page errors',not g.er,g.er)
        # wrong key, moved head, unsafe path, same version, not a zip
        for name,setup,files,want in [('wrong key',{'deny':401},GOOD,'授權碼'),('unsafe path',{},{'../evil.js':b'x','index.html':b'n'},'路徑'),('same version',{},SITE,'已經是'),('nothing usable',{},{'.env':b'1'},'沒有可更新')]:
            hub=Hub();[setattr(hub,k,v) for k,v in setup.items()];g=await page(b,hub);await g.fill('#token',SECRET);await give(g,files);await g.wait_for_timeout(900);t=await text(g,'status');check(name,want in t and await state(g)==('same' if name=='same version' else 'error') and not hub.commit and not await g.is_visible('#publish'),t+await state(g));name=='wrong key' and await g.screenshot(path=f'{OUT}/7-error.jpg',type='jpeg',quality=84)
        hub=Hub();g=await page(b,hub);await g.fill('#token',SECRET);await give(g,GOOD);await g.wait_for_timeout(900);hub.moved=True;await g.tap('#publish');await g.wait_for_timeout(700);check('someone else updated in between: refuses, commits nothing',not hub.commit and '重新檢查' in await text(g,'status') and await state(g)=='error',await text(g,'status'))
        # widths, light, no WebGL
        for w,h,theme,init in [(320,640,'light',''),(360,703,'light',''),(412,915,'dark',''),(1440,900,'light',''),(360,703,'dark',"HTMLCanvasElement.prototype.getContext=()=>null;")]:
            hub=Hub();g=await page(b,hub,w,h,theme,init);await g.fill('#token',SECRET);await give(g,GOOD);await g.wait_for_timeout(2300);tag=f'{w}{theme[0]}{"n" if init else ""}'
            wide=await g.evaluate("(()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.stage'))o.push(e.id||e.className||e.tagName)});return [document.documentElement.scrollWidth-innerWidth,o]})()");check('fits '+tag,wide[0]<=0 and not wide[1],wide)
            small=await g.evaluate("[...document.querySelectorAll('button,a,summary,.pick')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<43&&!e.closest('.how')}).map(e=>e.id||e.textContent)");check('tap size '+tag,not small,small);check('usable '+tag,await state(g)=='ready' and not g.er,g.er)
            await g.evaluate('scrollTo(0,0)');await g.screenshot(path=f'{OUT}/w{tag}.jpg',type='jpeg',quality=84,full_page=True)
        print(f'{ok} ok, {bad} bad');await b.close()
asyncio.run(main())
