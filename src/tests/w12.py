exec(open('w9.py').read().split('async def main')[0])
async def main():
  P=subprocess.Popen(['python3','-m','http.server','8080','--bind','127.0.0.1'],cwd=T+'srv',stdout=-3,stderr=-3);await asyncio.sleep(1)
  try:
   async with async_playwright() as pw:
    b=await launch(pw);ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    c,p=await dev(b,390,844,True);t=lambda s:p.inner_text(s);await p.goto(U);await p.wait_for_timeout(1800);await p.evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector('#tank').scrollIntoView()");await p.wait_for_timeout(2500);await p.screenshot(path=T+'ga0.png');print('demo',(await t('#wRun')).replace('\n',' '),(await t('#wSay')))
    j="const K=i=>{const d=new Date(Date.now()-6*36e5-i*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};"
    seed=await p.evaluate("()=>{"+j+"const days={};const w=[0,3,16,16,17,16,16,16,16,16,9,9,16];w.forEach((x,i)=>{days[K(i)]={t:5,water:x,wg:16,sg:i&&i<5?1:0}});return JSON.stringify({v:2,cfg:{t:5,set:{water:16},gd:{t0:K(12),p:1}},days,W:{t:1,d:{},wo:{}}})}")
    await p.evaluate("SITE.setup()");await p.fill('#sdJ',seed);await p.tap('#sdI');await p.wait_for_timeout(900);await p.evaluate("document.querySelector('#tank').scrollIntoView()")
    r=(await t('#wRun')).replace('\n',' ');print(r,'|',await t('#wSay'),'|',await t('#wVal'))
    # by hand: d12 +1; d11 dry; d10 dry x2 -> kills it; d9..d2 = 8 full (+8, tree at 7) ; d1 .19 -> kills one = 7 flowers + tree = 8 alive, 2 lost, run 0
    ok('garden arithmetic','0 full days' in r.replace('0\xa0','0 ') and '8 plants alive, 2 lost' in r,r)
    await p.wait_for_timeout(1800);await p.screenshot(path=T+'ga1.png')
    G="(()=>{"+j+"const x=JSON.parse(localStorage.getItem('planner2027.v1')).days[K(0)];return [x.water,(x.wl||[]).length]})()"
    await p.tap('[data-ml="500"]');await p.wait_for_timeout(500);ok('500 ml',await p.evaluate(G)==[2,1],await t('#toastTx'));await p.screenshot(path=T+'ga2.png')
    await p.tap('#toastUndo');await p.wait_for_timeout(200);ok('undo',await p.evaluate(G)==[0,0]);await p.tap('#wPlus');await p.tap('#wOth');await p.fill('#wIn','330');await p.keyboard.press('Enter');await p.wait_for_timeout(300);ok('330 ml',abs((await p.evaluate(G))[0]-2.32)<.01,await t('#wVal'));await p.tap('#wMinus');ok('take back',await p.evaluate(G)==[1,1])
    await p.tap('[data-ml="750"]');await p.tap('[data-ml="750"]');await p.wait_for_timeout(200);ok('slow down','lot' in await t('#toastTx'),await t('#toastTx'))
    for _ in range(3): await p.tap('[data-ml="750"]')
    await p.wait_for_timeout(200);ok('full day','stays' in await t('#toastTx') or 'new' in await t('#toastTx'),await t('#toastTx')+' | '+await t('#wSay'));await p.wait_for_timeout(2600);await p.screenshot(path=T+'ga3.png')
    k=await p.evaluate("[...document.querySelectorAll('#wWk button')].map(b=>b.disabled)");ok('only yesterday can be fixed',k==[True]*5+[False]*2);await p.evaluate("document.querySelectorAll('#wWk button')[5].click()");ok('yesterday','yesterday' in await t('#wVal'));await p.tap('[data-ml="500"]');await p.wait_for_timeout(200);ok('adds to yesterday','1.25' in await t('#wVal'),await t('#wVal'));await p.evaluate("document.querySelectorAll('#wWk button')[6].click()")
    await p.evaluate("location.hash='#go=sipa'");await p.wait_for_timeout(500);ok('from a notification','250 ml' in await t('#toastTx') or 'lot' in await t('#toastTx'),(await p.evaluate(G)))
    # sugar
    await p.evaluate("location.hash='#go=sugar'");await p.wait_for_timeout(800);ok('sugar run','4 clean' in await t('#sugT'),(await t('#sugT'))[:120].replace('\n',' '));await p.tap('#sugT [data-s="1"]');await p.wait_for_timeout(200);ok('clean','5 days' in await t('#toastTx'));await p.tap('#sugT [data-s="2"]');await p.tap('#sugT [data-w=soda]');await p.wait_for_timeout(200);await p.screenshot(path=T+'ga4.png');ok('slip','soda' in str(await p.evaluate("(()=>{"+j+"return JSON.parse(localStorage.getItem('planner2027.v1')).days[K(0)]})()")))
    await p.tap('#sugT [data-s=c]');await p.wait_for_timeout(1300);ok('craving timer','9:5' in await t('#sgC'),await t('#sgC'));await p.screenshot(path=T+'ga5.png');await p.reload();await p.wait_for_timeout(1200);ok('kept',await p.query_selector('#sgC') is not None)
    await p.evaluate("document.querySelector('#fill').scrollIntoView()");await p.wait_for_timeout(1500);await p.screenshot(path=T+'ga6.png');print('width',await p.evaluate('document.documentElement.scrollWidth'),[e for e in p.errs if 'vibrate' not in e])
    d,q=await dev(b,1320,900);await q.goto(U);await q.wait_for_timeout(1500);await q.evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector('#tank').scrollIntoView()");await q.wait_for_timeout(2500);await q.screenshot(path=T+'ga7.png');await q.evaluate("document.querySelector('#fill').scrollIntoView()");await q.wait_for_timeout(1200);await q.screenshot(path=T+'ga8.png');print(q.errs);await b.close()
  finally: P.kill()
asyncio.run(main())
