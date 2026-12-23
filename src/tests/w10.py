exec(open('w9.py').read().split('async def main')[0])
# Life: every control, on a phone, with his kind of data (no server)
async def main():
  P=subprocess.Popen(['python3','-m','http.server','8080','--bind','127.0.0.1'],cwd=T+'srv',stdout=-3,stderr=-3);await asyncio.sleep(1)
  try:
   async with async_playwright() as pw:
    b=await launch(pw);ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    c,p=await dev(b,390,844,True);t=lambda s:p.inner_text(s);await p.goto(U);await p.wait_for_timeout(1500);await p.evaluate('planner.fresh()');await p.evaluate("document.documentElement.style.scrollBehavior='auto'");await p.tap('.dock a[href="#life"]');await p.wait_for_timeout(1500)
    J="JSON.parse(localStorage.getItem('planner2027.v1'))";D="(j=>j.days[Object.keys(j.days).sort().filter(k=>k<=new Date(Date.now()-6*36e5+72e5).toISOString().slice(0,10)).pop()])(%s)"%J
    ok('empty state is kind','Tap a petal' in await t('#lfSay'),await t('#lfSay'))
    r=await p.evaluate("(()=>{const r=document.querySelector('#cFlow').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2+r.width*.28]})()");await p.touchscreen.tap(*r);await p.wait_for_timeout(300);ok('petal opens People','People' in await t('#area h3'),await t('#area h3'))
    await p.tap('[data-lg="p.met"]');await p.wait_for_timeout(300);ok('one tap log',await p.evaluate(D+".lg['p.met']===1"));await p.tap('[data-id=next]');await p.tap('[data-id=add]');ok('idea goes to the list',await p.evaluate(J+".cfg.list.length>0"))
    await p.tap('#ppA');await p.fill('#ppN','Mom');await p.fill('#ppT','2026-12-10');await p.fill('#ppB','1970-12-30');await p.tap('#ppF .pri');await p.wait_for_timeout(400);x=await t('#ppC');ok('person drifting','12 days ago' in x and 'Birthday in 8 days' in x,x.replace('\n',' | '));await p.tap('[data-tk]');await p.wait_for_timeout(300);ok('talked today','Talked today' in await t('#ppC span'));await p.tap('#toastUndo');await p.wait_for_timeout(300);ok('undo','12 days ago' in await t('#ppC'))
    await p.evaluate("SITE&&0");await p.tap('.dock a[href="#today"]');await p.fill('#onI','Send the draft');await p.tap('#oneP .btn');ok('one thing set','Send the draft' in await t('#oneP'));await p.tap('#oneP .tick');ok('one thing done',await p.evaluate(D+".one.d===1"));await p.tap('.dock a[href="#life"]')
    await p.tap('#foB [data-f="25"]');await p.wait_for_timeout(700);ok('candle lit',(await t('#foT')).startswith('24:5'),await t('#foT'));await p.reload();await p.wait_for_timeout(1500);ok('candle survives a reload',(await t('#foT')).startswith('24:5'),await t('#foT'))
    await p.evaluate("(()=>{const K='planner2027.v1',j=JSON.parse(localStorage.getItem(K));for(const k in j.days)if(j.days[k].ft)j.days[k].ft.s-=25*6e4;localStorage.setItem(K,JSON.stringify(j))})()");await p.reload();await p.wait_for_timeout(2200);ok('finishes while the app was closed',await p.evaluate(D+".fo===25&&!%s.ft"%D),await t('#foT'))
    await p.fill('#wrI','secret worry xyz');await p.tap('#wrGo');await p.wait_for_timeout(300);ok('worry never stored',await p.evaluate("!JSON.stringify(localStorage).includes('secret worry')") and await p.input_value('#wrI')=='' )
    await p.fill('#wrI','deadline');await p.tap('#wrDo');await p.fill('#txtIn','Email the professor');await p.tap('#txtForm .pri');ok('worry becomes a step',await p.evaluate(J+".cfg.list.some(x=>x.t==='Email the professor')"))
    await p.fill('#rfW','Good session');await p.fill('#rfL','Start earlier');await p.fill('#rfO','Finish slides');await p.tap('#rfF .pri');await p.wait_for_timeout(300);x=await t('#rfl');ok('day closed','The day is closed' in x and 'Finish slides' in x);ok('goes in the jar',await p.evaluate(D+".good.includes('Good session')"))
    await p.tap('#bkA');await p.fill('#bkN','Atomic <b>x</b>');await p.fill('#bkP','300');await p.tap('#bkF .pri');await p.wait_for_timeout(300);await p.tap('[data-pg="25"]');ok('pages','25 of 300' in await t('#bkC') and await p.evaluate("!document.querySelector('#shelf b')"),(await t('#bkC')).replace('\n',' '))
    for h in('people','focus','close','life','one','ask'):
        await p.evaluate("h=>location.hash='#go='+h",h);await p.wait_for_timeout(350)
    ok('notification links land',await p.evaluate("document.querySelector('#v-today').classList.contains('on')"));await p.tap('.dock a[href="#year"]');await p.wait_for_timeout(300);await p.tap('#yMode [data-m=mood]');ok('mood year','mood' in await t('#yTip') or 'felt' in await t('#yTip'),await t('#yTip'))
    print('width',await p.evaluate('document.documentElement.scrollWidth'),p.errs)
    c2,q=await dev(b,320,640,True);await q.goto(U+'#life');await q.wait_for_timeout(1500);print('320px width',await q.evaluate('document.documentElement.scrollWidth'),await q.evaluate("(()=>{const r=document.querySelector('#dock').getBoundingClientRect();return [r.left,r.right]})()"),q.errs);await b.close()
  finally: P.kill()
asyncio.run(main())
