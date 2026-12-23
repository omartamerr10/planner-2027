# The twelve points an outside reviewer raised, each as a check
import asyncio,json,sys
from playwright.async_api import async_playwright
O='/home/claude/t/'
SH="(()=>{const D=Date,o=new D('%s').getTime()-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}})()"
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch();bad=[0]
    def ok(n,v,x=''):
      bad[0]+=not v;print(('PASS ' if v else 'FAIL ')+n,x if not v or x=='' else str(x)[:230])
    async def page(at,seed=None,c=None):
      c=c or await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Africa/Cairo',reduced_motion='reduce');p=await c.new_page();p.er=[];p.on('pageerror',lambda e:p.er.append((e.stack or str(e))[:400]))
      await p.add_init_script(SH%at);await p.goto('http://127.0.0.1:8080/');await p.wait_for_timeout(900)
      if seed is not None:
        await p.evaluate("planner.fresh()");await p.evaluate("s=>{const j=JSON.parse(planner.exportAll());Object.assign(j.cfg,s.cfg||{});j.cfg.rec=(s.cfg||{}).rec||[];j.days={...j.days,...(s.days||{})};planner.importAll(JSON.stringify(j))}",seed);await p.wait_for_timeout(300)
      return p
    ex=lambda p:p.evaluate("(()=>{const j=JSON.parse(planner.exportAll());return j})()")
    K='2026-12-22';Y='2026-12-21'
    F=dict(cfg={},days={})
    # 2 one session that did not happen leaves the other alone
    ev=[{'id':'a','title':'Handball','start':1020,'dur':90,'tr':1},{'id':'g','title':'Gym','start':1140,'dur':60,'tr':1}]
    p=await page('2026-12-22T21:00:00+02:00',{'days':{K:{'t':1,'ev':ev,'train':['handball'],'tp':{'a':1},'done':{'e:a':1},'water':10,'ci':{'r':70,'h':8,'q':4,'b':4}}}})
    h=await p.inner_text('#nxt .h');await p.evaluate("[...document.querySelectorAll('#nxt .btn')].find(x=>x.textContent=='Did not happen').click()");await p.wait_for_timeout(300);d=(await ex(p))['days'][K];ok('2 only gym goes',h=='How was gym?' and d['train']==['handball'] and [e['id'] for e in d['ev']]==['a'],(h,d['train'],d['ev']))
    # 9 undo spares later actions
    w=d['water'];await p.evaluate("location.hash='#go=sipb'");await p.wait_for_timeout(300);await p.evaluate("document.querySelectorAll('.hb')[2].click()");await p.wait_for_timeout(100);await p.evaluate("document.querySelector('#toastUndo').click()");await p.wait_for_timeout(200);d=(await ex(p))['days'][K];ok('9 undo water, habit stays',d['water']==w and d['h'].get('h3')==1,(d['water'],d['h']));print(p.er);await p.context.close()
    # 3 + 4 the box
    p=await page('2026-12-22T15:20:00+02:00',{'cfg':{'ppl':[{'id':'m','n':'Mom','e':7}],'fd':{'g':'cut','r':.5,'t0':'2026-11-01'},'sup':None},'days':{Y:{'t':1,'w':80.4,'lf':[{'x':'bench','s':[[80,8],[80,8]]}]}}})
    await p.evaluate("document.querySelector('#fab').click()");await p.wait_for_timeout(1800)
    async def say(s): await p.fill('#dump',s);await p.wait_for_timeout(50);return [x.replace('\n',' | ') for x in await p.evaluate("[...document.querySelectorAll('#dumpPrev .chip,#dumpPrev .qask')].map(e=>(e.matches('.qask')?'? ':'')+e.innerText)")]
    async def t(s,*want):
      r=await say(s);j=' ## '.join(r);ok(f'3/4 {s}',all((w[1:] not in j) if w[0]=='!' else (w in j) for w in want),j)
    await t('4 L water','? ','in one go','4 L in total','!tuna');await t('500 ml and 3 eggs','500 ml | Water','Egg, whole');await t('٣ بيضات و 2 توست','150 g Egg','bread');await t('bench 3x8','? ','at which weight','80 kg');await t('pullups 3x10','Pull-ups | 10, 10, 10');await t('ate 3 eggs yesterday','150 g Egg','yesterday');await t('pull ups 10, 8, 6','Pull-ups | 10, 8, 6');await t('gym at 8','Gym | Today','8pm')
    await t('bench 80 8 8 7','80 kg × 8, 8, 7');await t('bench 80kg 3x8','80 kg × 8, 8, 8');await t('80.5','80.5 kg | Weight');await t('weight 80,5','80.5 kg');await t('3 litres','? ','3 L in total');await t('gym done','Gym | Trained today');await t('took magnesium','? ','shelf');await t('slept 6h30','6.5h');await t('شربت لتر مياه','1000 ml | Water');await t('كوبايتين مياه','500 ml | Water');await t('اخدت كرياتين','? ');await t('كلمت ماما','Mom | Talked today');await t('جيم بكرة 8 مساء','Tomorrow' if 0 else 'Wed 23 Dec','8pm')
    await t('squat 1000x8','? ');await t('weight 180','? ');await t('نمت 7 ساعات ونص','7.5h');await t('اكلت 200 جم رز','200 g White rice');await t('buy 2 kg chicken','To the list');await t('call mom sat 5pm','Sat 26 Dec','5pm');await t('gym every sun and wed 8pm','Sun, Wed');await t('rice and chicken','rice','hicken');await t('clean room and desk','To the list','!##');await t('meeting tomorrow 10am','10am');await t('gym 6pm','6pm');await t('500 ml, 82 kg squat, 2 eggs','Water','? ','Egg');await t('handball tomorrow at 9','9pm');await t('لتر ونص مياه','1500 ml');await t('drank 2 l','2000 ml | Water');await t('700','? ');await t('read 20 pages yesterday','20 pages','yesterday');await t('شربت 500','500 ml | Water');await t('اجتماع بكرة الساعة 5 مساء','اجتماع','5pm')
    await t('chicken and rice 200g','200');await t('3 eggs and 2 toast and 500ml water','Egg','bread','500 ml')
    await say('500 ml, bench 3x8, ate 3 eggs yesterday');await p.screenshot(path=O+'r1.png');await p.evaluate("document.querySelector('#sortBtn').click()");await p.wait_for_timeout(400);j=await ex(p);ok('doubtful part stays in the box',await p.input_value('#dump')=='bench 3x8' and j['days'][K]['water']==2 and not j['days'][K].get('lf') and len(j['days'][Y]['food'])==1 and not j['days'][K].get('food'),(await p.input_value('#dump'),j['days'][Y].get('food')))
    await p.evaluate("document.querySelector('#dumpPrev [data-q]').click()");await p.evaluate("document.querySelector('#sortBtn').click()");await p.wait_for_timeout(300);j=await ex(p);ok('answering it saves it',j['days'][K]['lf']==[{'x':'bench','s':[[80,8]]*3}],j['days'][K].get('lf'));print(p.er);await p.context.close()
    # 5 a plan is kept, 11 answered in the card
    p=await page('2026-12-22T15:20:00+02:00',{'days':{K:{'t':1,'ev':[{'id':'g','title':'Gym','start':1260,'dur':75,'tr':1}],'ci':{'r':70,'h':8,'q':4,'b':4}}}});h=await p.inner_text('#nxt .h');await p.screenshot(path=O+'r2.png',full_page=True);y0=await p.evaluate("scrollY");await p.evaluate("document.querySelector('#nxt .btn').click()");await p.wait_for_timeout(300);d=(await ex(p))['days'][K];ok('5 still on?',h=='Gym at 9pm, still on?' and d['tp']=={'a':1} and d['ev'][0]['start']==1260,(h,d['ev']));print('Today height',await p.evaluate("document.documentElement.scrollHeight"));await p.context.close()
    p=await page('2026-12-22T15:20:00+02:00',{'days':{K:{'t':1,'ci':{'r':70,'h':8,'q':4,'b':4}}}});await p.evaluate("document.querySelectorAll('#nxt .btn')[1].click()");await p.wait_for_timeout(300);await p.screenshot(path=O+'r3.png');await p.fill('#nxI','21:30');await p.evaluate("document.querySelector('#nxT .pri').click()");await p.wait_for_timeout(300);d=(await ex(p))['days'][K];ok('11 answered without leaving the card',d['ev'][0]['start']==1290 and await p.evaluate("scrollY")==0,d['ev']);print(p.er);await p.context.close()
    # 6 habits it can see
    p=await page('2026-12-22T23:00:00+02:00',{'days':{K:{'t':1,'train':['gym'],'tp':{'a':1},'protein':200,'water':16,'sg':1,'mood':4,'one':{'t':'x','d':1},'ci':{'r':70,'h':8,'q':4,'b':4}}}});await p.wait_for_timeout(200);d=(await ex(p))['days'][K];x=await p.inner_text('#nxt');ok('6 data habits tick themselves, the rest in one card',d['h'].get('h1')==1 and d['h'].get('h2')==1 and 'Which of these' in x and 'protein target' not in x,(d['h'],x));await p.screenshot(path=O+'r4.png');print(p.er);await p.context.close()
    # 7 + 8 gym
    c=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Africa/Cairo',reduced_motion='reduce')
    p=await page('2026-12-22T20:00:00+02:00',{'days':{Y:{'t':1,'lf':[{'x':'squat','s':[[100,8]]}]}}},c);await p.evaluate("location.hash='#go=gym'");await p.wait_for_timeout(400);await p.evaluate("document.querySelector('#gymR [data-r=rg]').click()")
    st=lambda x,w,r:p.evaluate("([x,w,r])=>{const g=document.querySelector(`.gx[data-x=${x}]`),s=(f,v)=>{const i=g.querySelector(`[data-f=${f}]`);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('w',w);s('r',r);g.querySelector('[data-log]').click()}",[x,w,r])
    await st('squat',1000,8);await p.wait_for_timeout(200);d=(await ex(p))['days'][K];ok('8 a wild jump asks first',d['lf'][0]['s']==[] and 'Tap again' in await p.inner_text('.gx[data-x=squat]'),d['lf']);await st('squat',100,8);await st('rdl','',9);await p.wait_for_timeout(100);d=(await ex(p))['days'][K];ok('8 no weight, no set',d['lf'][0]['s']==[[100,8]] and d['lf'][1]['s']==[],d['lf'])
    await p.evaluate("document.querySelector('.gx[data-x=squat] [data-s]').click()");await p.wait_for_timeout(100);await p.screenshot(path=O+'r5.png');await st('squat',102.5,7);await p.wait_for_timeout(100);d=(await ex(p))['days'][K];ok('8 a set is corrected, not deleted',d['lf'][0]['s']==[[102.5,7]],d['lf'][0])
    await p.evaluate("document.querySelector('[data-gy=\"1\"]').click()");await st('squat',105,5);await p.wait_for_timeout(100);j=await ex(p);ok('8 yesterday can be logged',j['days'][Y]['lf'][0]['s']==[[100,8],[105,5]] and len(j['days'][K]['lf'][0]['s'])==1,j['days'][Y]['lf'])
    await p.close();p=await page('2026-12-22T20:01:00+02:00',None,c);await p.wait_for_timeout(700);r=await p.evaluate("(()=>{const r=document.querySelector('#rst').getBoundingClientRect();return[location.hash,document.querySelector('#v-body').classList.contains('on'),document.querySelector('#rstV').textContent,r.top,r.bottom]})()");await p.screenshot(path=O+'r6.png');ok('7 reload returns to the set with the clock running',r[1] and r[2].startswith('Rest') and 0<r[3]<844,r);print(p.er);await c.close()
    # 10 review
    p=await page('2026-12-23T20:00:00+02:00',{'days':{'2026-12-15':{'t':1,'train':['gym']},Y:{'t':1,'train':['gym']}}});await p.evaluate("location.hash='#go=review'");await p.wait_for_timeout(300);h=await p.inner_text('#rvH')
    for _ in range(4): await p.evaluate("document.querySelector('#rvN').click()");await p.wait_for_timeout(60)
    j=await ex(p);ok('10 midweek closes last week, not this one',h=='Last week' and list(j['cfg']['wr'])==['2026-12-12'] and list(j['cfg']['wf'])==['2026-12-19'],(h,j['cfg']['wr'],j['cfg']['wf']));s=json.dumps(j);await p.context.close()
    p=await page('2026-12-25T21:30:00+02:00',{'cfg':{'wr':j['cfg']['wr']},'days':{'2026-12-25':{'t':1,'water':16,'tp':{'a':0},'ci':{'r':70,'h':8,'q':4,'b':4},'protein':200,'one':{'t':'x','d':1},'sg':1},Y:{'t':1,'train':['gym']}}});ok('10 Friday still asks',await p.inner_text('#nxt .h')=='Close the week',await p.inner_text('#nxt .h'));print(p.er);await p.context.close()
    # 12
    dd={f'2026-{m:02d}-{x:02d}':{'t':1,'sg':1,'water':16,'train':['gym']} for m,x in [(11,q) for q in range(24,31)]+[(12,q) for q in range(1,22)]}
    p=await page('2026-12-22T15:00:00+02:00',{'days':dd});await p.evaluate("document.querySelector(`.dock a[href='#year']`).click()");await p.wait_for_timeout(200);v=await p.evaluate("[...document.querySelectorAll('#tgS [data-k]')].map(x=>[x.dataset.k,+x.dataset.y])");ok('12 goals leave room',all(y<=300 for k,y in v if k!='sess'),v);await p.context.close()
    p=await page('2027-01-03T15:00:00+02:00',{'cfg':{'tg':[{'id':'c','k':'water','t':290,'from':'2027-01-01','by':'2027-12-31'}]},'days':{}});await p.evaluate("document.querySelector(`.dock a[href='#year']`).click()");await p.wait_for_timeout(200);ok('12 no scolding in week one','Just started' in await p.inner_text('#tgL'),await p.inner_text('#tgL'));print(p.er)
    print('failed:',bad[0]);await b.close()
asyncio.run(main())
