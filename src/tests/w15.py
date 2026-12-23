# Apple Health through the server, on two devices, and the Next card answering for you
exec(open('w9.py').read().split('async def main')[0])
SHIFT="(()=>{const D=Date,n=new D();const t=new D(n.getFullYear(),n.getMonth(),n.getDate(),15,0).getTime(),o=t-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}})()"
async def main():
  env={**os.environ,**{k:'' for k in('HTTPS_PROXY','HTTP_PROXY','https_proxy','http_proxy')},'CI':'1','WRANGLER_SEND_METRICS':'false'};shutil.rmtree('/tmp/ws5',ignore_errors=True)
  P=[subprocess.Popen(x,cwd=d,env=env,stdout=-3,stderr=-3,start_new_session=True) for x,d in((['python3','-m','http.server','8080','--bind','127.0.0.1'],T+'srv'),(['npx','wrangler','dev','--config','/home/claude/planner-2027/wrangler.jsonc','--port','8787','--persist-to','/tmp/ws5','--var','DEV:1'],'/home/claude/srvdev'))]
  op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
  try:
   for _ in range(60):
    try: op.open(L+'/hello',timeout=2);break
    except Exception: await asyncio.sleep(1)
   async with async_playwright() as pw:
    b=await launch(pw);ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    async def login(sh=False):
      c,p=await dev(b,390,844,True)
      if sh: await p.add_init_script(SHIFT)
      await p.goto(U);await p.wait_for_timeout(1200);await p.tap('#ntBtn');await p.fill('#alU',H);await p.fill('#alP','correct horse battery');await p.tap('[data-a=login]');await p.wait_for_timeout(4000);return p
    p=await login();ok('connected',await p.inner_text('#alH')=='Alerts');await p.evaluate("document.querySelector('[data-a=hkey]').closest('details').open=true");await p.evaluate("document.querySelector('[data-a=hkey]').click()");await p.wait_for_timeout(700);k=await p.inner_text('#hkB code');ok('key shown',len(k)>20);await p.evaluate("document.querySelector('#hkB').scrollIntoView({block:'center'})");await p.screenshot(path=T+'h1.png')
    r=json.loads(op.open(urllib.request.Request(L+'/health',data=json.dumps({'key':k,'steps':'7,412 count','sleep':'7:30','resting':'52','weight':'75.4 kg'}).encode(),headers={'Content-Type':'application/json'})).read());print(r)
    await p.reload();await p.wait_for_timeout(3000);J="(()=>JSON.parse(planner.exportAll()))()";s=await p.evaluate(J);d=r['saved'];ok('arrives',s['W']['d'][d]['sp']==7412 and s['W']['d'][d]['s']['h']==7.5 and s['W']['d'][d]['rh']==52,s['W']['d']);print('weigh-in',s['days'].get(d,{}).get('w'));ok('sleep on Today','7.5h' in await p.inner_text('#mets'))
    # Next: answer everything it asks, on a clock at 3pm
    q=await login(True);await q.evaluate("document.querySelector('#alDlg').close()");await q.wait_for_timeout(500);seen=[]
    for i in range(14):
      h=await q.inner_text('#nxt .h');seen.append(h)
      if h.startswith('Nothing') or h.startswith('The whole'):break
      if h.startswith('How did you wake'): await q.tap('#nxt [data-n="0"]');await q.tap('#ciQ [data-i="4"]');await q.tap('#ciB [data-i="4"]');await q.tap('#ciO')
      elif h.startswith('Training today'): await q.tap('#nxt [data-n="1"]');await q.wait_for_timeout(500);await q.fill('#nxI','21:00');await q.tap('#nxT .pri')
      elif 'one thing' in h: await q.tap('#nxt [data-n="0"]');await q.fill('#txtIn','Send it');await q.keyboard.press('Enter')
      else: await q.evaluate("document.querySelector('#nxt [data-n=\"0\"]').click()")
      await q.wait_for_timeout(500)
    print(seen);ok('it ends',seen[-1].startswith('Nothing') or len(seen)<14,len(seen));await q.evaluate("document.querySelector('#nxt [data-n=all]').click()");await q.evaluate("scrollTo(0,0)");await q.wait_for_timeout(300);await q.screenshot(path=T+'h2.png')
    a=(await q.evaluate(J));await q.wait_for_timeout(1500);await p.evaluate("location.reload()");await p.wait_for_timeout(3500);z=await p.evaluate(J);ok('second device has it',any((x.get('one') or {}).get('t')=='Send it' and x.get('ci') for x in z['days'].values()));print(p.errs,q.errs)
    # a gym session logged offline and a glass of water logged elsewhere both survive
    for x in(p,q): await x.close()
    p=await login();r=await login()
    for x in(p,r): await x.evaluate("document.querySelector('#alDlg').close()")
    await r.wait_for_timeout(1500);n0=await r.evaluate("(()=>{const j=JSON.parse(planner.exportAll()),k=Object.keys(j.days).sort().reverse().find(k=>j.days[k].t)||'';return k})()")
    await p.context.set_offline(True)
    say="s=>{document.querySelector('#fab').click();document.querySelector('#dump').value=s;document.querySelector('#sortBtn').click()}"
    await p.evaluate(say,'bench 80kg 8,8,8,7');await p.wait_for_timeout(1500);await p.evaluate("document.querySelector('#toastUndo').disabled=true")
    await r.evaluate(say,'500 ml, mood good, buy milk');await r.wait_for_timeout(3000)
    await p.reload() if False else None
    await p.context.set_offline(False);await p.wait_for_timeout(34000)
    await r.evaluate("dispatchEvent(new Event('online'))");await r.wait_for_timeout(3000)
    A=await p.evaluate(J);B=await r.evaluate(J)
    def day(j): return next(v for k,v in j['days'].items() if v.get('lf')) if any(v.get('lf') for v in j['days'].values()) else {}
    a,bb=day(A),day(B);ok('both devices hold the session, the water and the list',a.get('lf')==bb.get('lf')==[{'x':'bench','s':[[80,8],[80,8],[80,8],[80,7]]}] and a.get('mood')==bb.get('mood')==4 and a.get('water')==bb.get('water') and a.get('water')>=2 and any(x['t']=='Buy milk' for x in A['cfg']['list']),(a,bb));ok('settled',(await p.inner_text('#syncTxt'))=='Synced',await p.inner_text('#syncTxt'));print([e for e in p.errs+r.errs if 'INTERNET_DISCONNECTED' not in e]);await b.close()
  finally:
    for x in P: os.killpg(x.pid,signal.SIGTERM)
asyncio.run(main())
