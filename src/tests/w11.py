exec(open('w9.py').read().split('async def main')[0])
async def main():
  P=subprocess.Popen(['python3','-m','http.server','8080','--bind','127.0.0.1'],cwd=T+'srv',stdout=-3,stderr=-3);await asyncio.sleep(1)
  try:
   async with async_playwright() as pw:
    b=await launch(pw);ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    c,p=await dev(b,390,844,True);t=lambda s:p.inner_text(s);await p.goto(U);await p.wait_for_timeout(1200)
    await p.evaluate("SITE.setup()");await p.fill('#sdJ',json.dumps({'v':2,'cfg':{'t':5},'days':{},'W':json.load(open(T+'whoop.json')) if False else {'t':1,'d':{},'wo':{}}}));await p.tap('#sdI');await p.wait_for_timeout(700);await p.evaluate("document.documentElement.style.scrollBehavior='auto'")
    ok('asks once on Today','any supplements' in await t('#supT'));await p.tap('#supT [data-q=creatine]');await p.wait_for_timeout(300);ok('creatine prefilled',await p.input_value('#suN')=='Creatine' and await p.input_value('#suQ')=='5 g',await p.input_value('#suM'));await p.fill('#suO','8');await p.fill('#suP','60');await p.screenshot(path=T+'u0.png');await p.tap('#suF .pri');await p.wait_for_timeout(400)
    x=await t('#supT');ok('tick on Today','Creatine' in x,x.replace('\n',' '));await p.evaluate("location.hash='#go=supp'");await p.wait_for_timeout(600);await p.tap('#supT .pill');await p.wait_for_timeout(500);ok('taken','done' in await t('#supT'),await t('#toastTx'));await p.screenshot(path=T+'u1.png')
    g="(()=>{const j=JSON.parse(localStorage.getItem('planner2027.v1'));return j.cfg.sup[0].left})()";ok('one serving used',await p.evaluate(g)==7);await p.tap('#toastUndo');await p.wait_for_timeout(300);ok('undo gives it back',await p.evaluate(g)==8 and 'done' not in await t('#supT'))
    await p.evaluate("location.hash='#go=shelf'");await p.wait_for_timeout(2200);r=await p.evaluate("(()=>{const r=document.querySelector('#cSup').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.6]})()");await p.touchscreen.tap(*r);await p.wait_for_timeout(450);ok('tapping the tub works',await p.evaluate(g)==7 and 'All taken' in await t('#suT'));await p.screenshot(path=T+'u2.png')
    await p.evaluate("document.querySelector('#suR').scrollIntoView()");await p.tap('#suR details[data-s=vitd] summary');await p.wait_for_timeout(400);ok('advice opens','blood test' in await t('#suR details[data-s=vitd]'));await p.screenshot(path=T+'u3.png');ok('creatine no longer suggested',await p.query_selector('#suR [data-s=creatine]') is None)
    await p.tap('#suR [data-s=vitd] [data-hide]');ok('hide',await p.query_selector('#suR [data-s=vitd]') is None);await p.reload();await p.wait_for_timeout(1200);await p.tap('.dock a[href="#body"]');await p.wait_for_timeout(500);ok('kept',await p.evaluate(g)==7);await p.tap('#suL [data-ed]');await p.fill('#suN','<img src=x onerror=alert(1)>');await p.tap('#suF .pri');ok('names are safe',await p.query_selector('#suL img') is None)
    print('width',await p.evaluate('document.documentElement.scrollWidth'),[e for e in p.errs if 'vibrate' not in e])
    d,q=await dev(b,1320,900);await q.goto(U+'#body');await q.wait_for_timeout(1800);await q.evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector('#supS').scrollIntoView()");await q.wait_for_timeout(1500);await q.screenshot(path=T+'u4.png');print(q.errs);await b.close()
  finally: P.kill()
asyncio.run(main())
