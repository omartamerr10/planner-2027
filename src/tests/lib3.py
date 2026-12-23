import asyncio,json,re,glob
from playwright.async_api import async_playwright
URL='file:///home/claude/v3/out.html'
T='/home/claude/tests/'
WD=open(T+'real.json').read();M=open(T+'mock2.js').read()
F='/home/claude/fonts/node_modules/@fontsource-variable/'
css=''.join("@font-face{font-family:'%s';src:url(https://fonts.gstatic.com/%s) format('woff2');font-weight:100 900}"%(n,f) for n,f in[('Onest','onest'),('Unbounded','unbounded')])
async def ctx(b,w,h,mode='data',seed=None,rm=False,clock='2026-12-22T15:50:00+02:00',dpr=1,touch=False):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,timezone_id='Africa/Cairo',reduced_motion='reduce' if rm else 'no-preference',has_touch=touch)
    async def r(route):
        u=route.request.url
        if 'googleapis' in u: await route.fulfill(body=css,content_type='text/css')
        else:
            n=u.split('/')[-1]; await route.fulfill(path=F+n+'/files/'+n+'-latin-wght-normal.woff2',content_type='font/woff2',headers={'access-control-allow-origin':'*'})
    await c.route(re.compile('https://fonts'),r)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append((e.stack or str(e))[:400]));p.on('console',lambda m:p.errs.append(m.text) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
    if clock:
        await p.add_init_script("(()=>{const D=Date,o=new D('%s').getTime()-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}})()"%clock)
    if mode!='none': await p.add_init_script("window.__whoopMode='%s';window.__WD=%s;window.__seed=%s;"%(mode,WD,json.dumps(seed) if seed else 'null')+M)
    return c,p
async def launch(pw): return await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
