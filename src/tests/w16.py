import asyncio,json
from playwright.async_api import async_playwright
O='/home/claude/t/'
SH="(()=>{const D=Date,o=new D('%s').getTime()-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}})()"
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    async def page(at,w=390,h=844,touch=True):
      c=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,timezone_id='Africa/Cairo',reduced_motion='reduce');p=await c.new_page();p.er=[]
      p.on('pageerror',lambda e:p.er.append((e.stack or str(e))[:300]));p.on('console',lambda m:p.er.append(m.text) if m.type=='error' else None)
      await p.add_init_script(SH%at);await p.goto('http://127.0.0.1:8080/');await p.wait_for_timeout(1500);return p
    t=lambda s:p.inner_text(s)
    J="(()=>{const d=new Date(Date.now()-6*36e5),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,j=JSON.parse(planner.exportAll());return{c:j.cfg,d:j.days[k]||{},all:j}})()"
    # demo, several hours
    for at in ['2026-12-22T09:30:00+02:00','2026-12-22T15:30:00+02:00','2026-12-22T21:20:00+02:00','2026-12-22T23:30:00+02:00']:
      p=await page(at);print(at[11:16],'|',(await t('#nxt')).replace('\n',' / '));
      if '15:' in at: await p.screenshot(path=O+'n1.png')
      print(p.er) if p.er else None;await p.context.close()
    p=await page('2026-12-22T15:30:00+02:00');await p.evaluate("planner.fresh()");await p.wait_for_timeout(300)
    print('fresh |',(await t('#nxt')).replace('\n',' / '))
    await p.tap('#fab');await p.wait_for_timeout(1500);await p.screenshot(path=O+'n2.png')
    txt='500 ml, 3 eggs, 200g rice and 150 g chicken, weight 75.4, mood good, bench 80kg 8,8,7, gym tomorrow 8pm, buy eggs, slept 7h 30, no sugar, good: sun at lunch, call Mom sat 5pm, شربت 250 مل'
    await p.fill('#dump',txt);await p.wait_for_timeout(500);await p.screenshot(path=O+'n3.png');print((await t('#dumpPrev')).replace('\n',' '))
    await p.tap('#sortBtn');await p.wait_for_timeout(500);s=await p.evaluate(J);d=s['d']
    ok('water',d['water']==3,d['water']);ok('weight mood sleep sugar jar',(d['w'],d['mood'],d['sleep'],d['sg'],d['good'])==(75.4,4,7.5,1,['sun at lunch']),(d.get('w'),d.get('mood'),d.get('sleep'),d.get('sg'),d.get('good')))
    ok('food',len(d['food'])==3,[(x['n'],x['g'],x['k']) for x in d['food']]);ok('sets',d['lf']==[{'x':'bench','s':[[80,8],[80,8],[80,7]]}],d.get('lf'));ok('gym logged',d['train']==['gym']);ok('list',[x['t'] for x in s['c']['list']]==['Buy eggs'],s['c']['list'])
    ok('plans',any(e['title']=='Gym' for e in s['all']['days'].get('2026-12-23',{}).get('ev',[])) and any(e['title']=='Call Mom' for e in s['all']['days'].get('2026-12-26',{}).get('ev',[])))
    print(await t('#toastTx'));await p.tap('#toastUndo');await p.wait_for_timeout(300);s=await p.evaluate(J);d=s['d'];ok('one undo takes all back',not d.get('water') and not d.get('food') and not s['c']['list'] and not d.get('lf') and not s['all']['days']['2026-12-23'].get('ev'),d)
    cases=await p.evaluate("""()=>0""")
    # check-in
    await p.evaluate("location.hash='#go=ci'");await p.wait_for_timeout(400);await p.tap('#ciQ [data-i="4"]');await p.tap('#ciB [data-i="4"]');await p.screenshot(path=O+'n4.png');await p.tap('#ciO');await p.wait_for_timeout(900);ok('check-in drives core',(await t('#midV'))==f"{(await p.evaluate(J))['d']['ci']['r']}%",await t('#midV')+' '+await t('#midL'))
    # gym
    await p.evaluate("location.hash='#go=gym'");await p.wait_for_timeout(500);await p.evaluate("document.querySelector('#gymR [data-r=rp]').click()");await p.wait_for_timeout(200)
    await p.evaluate("(()=>{const g=document.querySelector('.gx[data-x=bench]');g.querySelector('[data-f=w]').value=80;g.querySelector('[data-f=r]').value=10;g.querySelector('[data-f=r]').dispatchEvent(new Event('input',{bubbles:true}));g.querySelector('[data-log]').click()})()");await p.wait_for_timeout(200)
    await p.evaluate("document.querySelector('.gx[data-x=bench] [data-log]').click()");await p.wait_for_timeout(300);d=(await p.evaluate(J))['d'];ok('logs sets, keeps numbers',d['lf'][0]['s']==[[80,10],[80,10]],d['lf'][0]);ok('rest timer',(await t('#rstV')).startswith('Rest'),await t('#rstV'));await p.evaluate("scrollTo(0,260)");await p.screenshot(path=O+'n5.png')
    # history -> progression and PR
    r=await p.evaluate("""()=>{const j=JSON.parse(planner.exportAll());j.days['2026-12-15']={t:1,lf:[{x:'bench',s:[[80,10],[80,10],[80,10]]},{x:'squat',s:[[100,6]]}]};j.days['2026-12-08']={t:1,lf:[{x:'bench',s:[[77.5,9]]},{x:'squat',s:[[95,6]]}]};j.days['2026-12-22'].lf=[{x:'bench',s:[]},{x:'squat',s:[]}];j.cfg.tg=[{id:'a',k:'e1',x:'bench',t:120,s:100,from:'2026-12-01',by:'2027-06-01'},{id:'b',k:'own',n:'Goals scored',v:12,t:200,from:'2027-01-01',by:'2027-12-31'},{id:'c',k:'sess',t:20,from:'2026-12-01',by:'2026-12-31'},{id:'d',k:'kg',t:82,s:90,from:'2026-12-01',by:'2027-04-01'}];return planner.importAll(JSON.stringify(j))}""")
    await p.wait_for_timeout(400);ok('adds the step','Try 82.5 kg' in await t('.gx[data-x=bench]'),(await t('.gx[data-x=bench]')).replace('\n',' '));await p.evaluate("document.querySelector('.gx[data-x=bench] [data-log]').click()");await p.wait_for_timeout(300);print('   82.5x6 e1 99 vs 106.7 no PR:',await t('#toastTx'))
    await p.evaluate("(()=>{const g=document.querySelector('.gx[data-x=squat]');g.querySelector('[data-f=w]').value=110;g.querySelector('[data-f=w]').dispatchEvent(new Event('input',{bubbles:true}));g.querySelector('[data-log]').click()})()");await p.wait_for_timeout(300);ok('record',(await t('#toastTx')).startswith('Record'),await t('#toastTx'));await p.evaluate("document.querySelector('#lftL').scrollIntoView()");await p.wait_for_timeout(300);await p.screenshot(path=O+'n6.png')
    # numbers
    await p.evaluate("document.querySelector(`.dock a[href='#year']`).click()");await p.wait_for_timeout(500);print((await t('#tgL')).replace('\n',' '));await p.screenshot(path=O+'n7.png')
    # review
    await p.evaluate("location.hash='#go=review'");await p.wait_for_timeout(500);ok('review opens',await p.evaluate("document.querySelector('#rvD').open"));await p.screenshot(path=O+'n8.png');await p.tap('#rvN');await p.fill('#rvW','Slept early');await p.tap('#rvN');await p.wait_for_timeout(100);await p.tap('#rvB [data-fa]');await p.screenshot(path=O+'n9.png');await p.tap('#rvN');ks=await p.evaluate("[...document.querySelectorAll('#rvB select')].map(x=>x.dataset.k)");await p.select_option(f'#rvB select[data-k="{ks[-1]}"]','gym');await p.select_option(f'#rvB select[data-k="{ks[-2]}"]','rest');await p.screenshot(path=O+'n10.png');await p.tap('#rvN');await p.wait_for_timeout(400);s=await p.evaluate(J)
    ok('review saved',list(s['c']['wr'].values())[0]['w']=='Slept early' and len(list(s['c']['wf'].values())[0])==1,(s['c']['wr'],s['c']['wf']));ok('week planned',s['all']['days'][ks[-1]]['ev'][0]['title']=='Gym' and s['all']['days'][ks[-2]]['tp']=={'a':0},ks);await p.tap('#toastUndo');await p.wait_for_timeout(200);s=await p.evaluate(J);ok('undo review',not s['c'].get('wr') and not s['all']['days'][ks[-1]]['ev'])
    await p.evaluate("location.hash='#go=shelf'");await p.wait_for_timeout(500);ok('shelf link opens its page',await p.is_visible('#cSup'));print('err',p.er,'width',await p.evaluate("document.documentElement.scrollWidth"))
    await p.context.close()
    p=await page('2026-12-22T15:30:00+02:00')
    for v in ['today','food','body','life','week','year']:
      await p.evaluate("v=>document.querySelector(`.dock a[href='#${v}']`).click()",v);await p.wait_for_timeout(400);print(v,await p.evaluate("[document.documentElement.scrollHeight,document.documentElement.scrollWidth]"))
    await p.screenshot(path=O+'y.png',full_page=True)
    await p.evaluate("document.querySelector(`.dock a[href='#body']`).click()")
    for i,v in enumerate(['over','train','sleep','best','supp']):
      await p.evaluate("v=>document.querySelector(`#btabs [data-b=${v}]`).click()",v);await p.wait_for_timeout(500);print(v,await p.evaluate("document.documentElement.scrollHeight"));await p.screenshot(path=O+f'b{i}.png',full_page=True)
    print(p.er);await p.context.close()
    p=await page('2026-12-22T15:30:00+02:00',1320,900,False);await p.screenshot(path=O+'d1.png');await p.keyboard.press('/');await p.wait_for_timeout(300);ok('slash opens box',await p.evaluate("document.querySelector('#qlD').open"));await p.keyboard.press('Escape');await p.evaluate("document.querySelector(`.nav a[href='#body']`).click()");await p.evaluate("document.querySelector('#btabs [data-b=train]').click()");await p.wait_for_timeout(600);await p.screenshot(path=O+'d2.png',full_page=True);await p.evaluate("document.querySelector(`.nav a[href='#year']`).click()");await p.wait_for_timeout(600);await p.screenshot(path=O+'d3.png',full_page=True);print(p.er);await b.close()
asyncio.run(main())
