import subprocess,os,shutil,signal,urllib.request
from lib3 import *
U='http://localhost:8080/planner-2027/';H='https://planner-2027.test.workers.dev';L='http://127.0.0.1:8787'
STUB="""(()=>{window.__still=1;let sub=JSON.parse(localStorage.getItem('__sub')||'null');const mk=()=>({endpoint:'http://127.0.0.1:8912/'+(localStorage.getItem('__id')||'a'),options:{},toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'%s',auth:'%s'}}},unsubscribe:async()=>{sub=null;localStorage.removeItem('__sub');return true}});
if(window.PushManager){PushManager.prototype.getSubscription=async()=>sub?mk():null;PushManager.prototype.subscribe=async()=>{sub=1;localStorage.setItem('__sub','1');return mk()}}
if(window.Notification){Object.defineProperty(Notification,'permission',{get:()=>localStorage.getItem('__perm')||'default'});Notification.requestPermission=async()=>{localStorage.setItem('__perm','granted');return'granted'}}})()"""
async def dev(b,w,h,touch=False,ua=None):
    import base64;from cryptography.hazmat.primitives.asymmetric import ec;from cryptography.hazmat.primitives import serialization as z
    k=ec.generate_private_key(ec.SECP256R1()).public_key().public_bytes(z.Encoding.X962,z.PublicFormat.UncompressedPoint);u=lambda x:base64.urlsafe_b64encode(x).decode().rstrip('=')
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Africa/Cairo',has_touch=touch,is_mobile=touch,device_scale_factor=2 if touch else 1,**({'user_agent':ua} if ua else {}))
    c.down=False
    async def srv(r):
        if c.down: return await r.abort()
        q=r.request;a=await r.fetch(url=q.url.replace(H,L));await r.fulfill(response=a)
    await c.route(re.compile('https://planner-2027.test'),srv);p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append((e.stack or str(e))[:300]));p.on('console',lambda m:p.errs.append(m.text[:200]) if m.type=='error' else None);await p.add_init_script(STUB%(u(k),u(os.urandom(16))));return c,p
async def main():
  env={**os.environ,**{k:'' for k in('HTTPS_PROXY','HTTP_PROXY','https_proxy','http_proxy')},'CI':'1','WRANGLER_SEND_METRICS':'false'};shutil.rmtree('/tmp/ws2',ignore_errors=True)
  P=[subprocess.Popen(x,cwd=d,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True) for x,d in((['node',T+'mockwhoop2.mjs'],T),(['python3','-m','http.server','8080','--bind','127.0.0.1'],T+'srv'),(['node','-e',"require('http').createServer((q,r)=>{q.resume();r.writeHead(201);r.end()}).listen(8912)"],T),(['npx','wrangler','dev','--config','/home/claude/planner-2027/wrangler.jsonc','--port','8787','--persist-to','/tmp/ws2','--var','WHOOP_HOST:http://127.0.0.1:8911','--var','DEV:1'],'/home/claude/srvdev'))]
  try:
   for _ in range(60):
     try: urllib.request.urlopen(L+'/hello');break
     except Exception: await asyncio.sleep(1)
   async with async_playwright() as pw:
    b=await launch(pw);pw.selectors;ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    old=json.dumps({'v':2,'from':'claude','cfg':{'t':5,'set':{'water':9,'protein':170,'train':5,'ws':6,'we':[5,6],'clock':12,'roll':6,'sex':'m'},'goals':[{'id':'g','name':'My real goal','steps':[]}]},'days':{'2026-12-20':{'t':5,'water':7}},'W':{'t':1,'d':{},'wo':{}}})
    # desk: already has his data, connects first
    c,p=await dev(b,1320,860);t=lambda s:p.inner_text(s);await p.goto(U);await p.wait_for_timeout(2000);await p.evaluate('SITE.setup()');await p.fill('#sdJ',old);await p.click('#sdI');await p.wait_for_timeout(800)
    await p.click('#ntBtn');await p.wait_for_timeout(300);await p.screenshot(path=T+'a0.png');await p.fill('#alU','planner-2027.test.workers.dev/');await p.fill('#alP','short');await p.click('[data-a=login]');ok('short password refused','10 characters' in await t('#alM'))
    await p.fill('#alP','correct horse battery');await p.click('[data-a=login]');await p.wait_for_timeout(3500);ok('connected',await t('#alH')=='Alerts',await t('#syncTxt')+' '+(await t('#alM') if await p.is_visible('#alM') else ''));print(p.errs);await p.click('[data-a=on]');await p.wait_for_timeout(1500);ok('notifications on, test sent','Sent' in await t('#alM'),await t('#alM'))
    await p.fill('#alI','cid');await p.fill('#alS','sec');url=await p.evaluate("""async()=>{const c=JSON.parse(localStorage.getItem('planner2027.site'));const r=await fetch(c.url+'/whoop/app',{method:'POST',headers:{Authorization:'Bearer '+c.tok},body:JSON.stringify({id:'cid',secret:'sec'})});return (await r.json()).url}""")
    st=url.split('state=')[1].split('&')[0];urllib.request.urlopen(f'{L}/whoop/callback?code=good&state={st}');await p.click('#alC');await p.wait_for_timeout(31000);ok('WHOOP arrives by itself','updated' in await t('#wstT'),(await t('#wstT'))+' | '+(await t('#midV'))+' | mornings '+str(await p.evaluate("Object.keys(JSON.parse(localStorage.getItem('planner2027.v1')).W.d).length")))
    # phone: brand new install, only the password
    q_c,q=await dev(b,390,844,True);tq=lambda s:q.inner_text(s);await q.goto(U);await q.evaluate("localStorage.setItem('__id','b')");await q.wait_for_timeout(1500);ok('new phone shows sample',await q.is_visible('#demoB'));await q.tap('#ntBtn');await q.fill('#alU','planner-2027.test.workers.dev');await q.fill('#alP','wrong password here');await q.tap('[data-a=login]');await q.wait_for_timeout(2500);ok('wrong password explained','not the password' in await tq('#alM'))
    await q.fill('#alP','correct horse battery');await q.tap('[data-a=login]');await q.wait_for_timeout(5000);g=await q.evaluate("(()=>{const j=JSON.parse(localStorage.getItem('planner2027.v1'));return [j.cfg.goals[0].name,j.cfg.set.water,Object.keys(j.W.d).length,(j.days['2026-12-20']||{}).water]})()");ok('phone gets everything, nothing pasted',g[0]=='My real goal' and g[1]==9 and g[2]>=8 and g[3]==7,g)
    g=await p.evaluate("JSON.parse(localStorage.getItem('planner2027.v1')).cfg.goals[0].name");ok('phone did not overwrite the desk',g=='My real goal')
    await q.tap('[data-a=on]');await q.wait_for_timeout(1500);await q.screenshot(path=T+'a1.png');await q.evaluate("document.querySelector('#alDlg').scrollTop=520");await q.wait_for_timeout(300);await q.screenshot(path=T+'a2.png')
    await q.uncheck('[data-on=water]');await q.fill('[data-n=eve]','23:15');await q.wait_for_timeout(2500);await q.tap('#alC')
    # answer the question
    await q.evaluate("location.hash='#go=ask'");await q.wait_for_timeout(1300);await q.screenshot(path=T+'a3.png');await q.tap('#ask [data-t=handball]');await q.wait_for_timeout(300);await q.screenshot(path=T+'a4.png');await q.fill('#askI','23:30');await q.tap('#askF .btn');await q.wait_for_timeout(1500);await q.screenshot(path=T+'a5.png');x=await tq('#ask');ok('handball 11:30pm set','Handball at 11:30pm' in x and 'Reminder at 10:30pm' in x,x.replace('\n',' | '));ok('on the plan','Handball' in await tq('#tlList'))
    await q.tap('#ntBtn');await q.wait_for_timeout(1500);a=await tq('#alB');ok('server lists it','10:30pm' in a and 'Handball at 11:30pm' in a,a[:210].replace('\n',' | '));ok('switches saved',await q.evaluate("(()=>{const n=JSON.parse(localStorage.getItem('planner2027.v1')).cfg.n;return n.on.water===0&&n.eve===1395&&n.auto===0})()"));await q.tap('#alC')
    await p.wait_for_timeout(26000);ok('desk hears about it','Handball at 11:30pm' in await t('#ask'),(await t('#ask')).replace('\n',' | '))
    # change of mind
    await q.tap('#ask [data-a=ed]');await q.tap('#ask [data-a=rest]');await q.wait_for_timeout(700);ok('rest day clears it','Rest day' in await tq('#ask') and 'Handball at' not in await tq('#tlList'));await q.tap('#toastUndo');await q.wait_for_timeout(500);ok('undo brings it back','Handball at 11:30pm' in await tq('#ask'))
    # offline edit, then back
    q_c.down=True;await q.evaluate("document.querySelector('#wPlus').click()");await q.wait_for_timeout(3500);w=await tq('#syncTxt') if False else await q.evaluate("document.querySelector('#syncTxt').textContent");await q.reload();await q.wait_for_timeout(1500);q_c.down=False;await q.wait_for_timeout(9000);ok('offline glass survives and syncs',(await tq('#wVal')).startswith('0.25'),w+' -> '+await q.evaluate("document.querySelector('#syncTxt').textContent"))
    # an update of the app: data and connection stay
    await q.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");await q.reload();await q.wait_for_timeout(2500);ok('after an update nothing is asked again',not await q.is_visible('#demoB') and 'Handball at 11:30pm' in await tq('#ask') and await q.evaluate('SITE.live()'))
    # service worker: message shown and tapped
    cdp=await q_c.new_cdp_session(q);reg=[];cdp.on('ServiceWorker.workerRegistrationUpdated',lambda e:reg.extend(e['registrations']));await cdp.send('ServiceWorker.enable');await q.wait_for_timeout(500);await q_c.grant_permissions(['notifications'],origin='http://localhost:8080')
    await cdp.send('ServiceWorker.deliverPushMessage',{'origin':'http://localhost:8080','registrationId':reg[0]['registrationId'],'data':json.dumps({'web_push':8030,'notification':{'title':'Training today?','body':'x','tag':'ask:1','navigate':U+'#go=ask','data':{'url':U+'#go=ask','actions':[{'action':'ask','title':'Yes','url':U+'#go=ask'},{'action':'rest','title':'Rest day','url':U+'#go=rest'}]}}})});await q.wait_for_timeout(900)
    n=await q.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(L=>L.map(n=>[n.title,n.tag,n.actions.length,n.data.url]))");ok('worker shows the message',len(n)==1 and n[0][0]=='Training today?',n)
    print('errors',[e for e in p.errs+q.errs if 'ERR_FAILED' not in e]);print('width',await q.evaluate('document.documentElement.scrollWidth'));await p.screenshot(path=T+'a6.png');await b.close()
  finally:
   for x in P: os.killpg(x.pid,signal.SIGTERM)
asyncio.run(main())
