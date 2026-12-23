# The garden page, the sugar page and the craving wave
import asyncio,json,datetime as dt
from playwright.async_api import async_playwright
O='/home/claude/t/'
SH="(()=>{const D=Date,o=new D('%s').getTime()-D.now();window.__o=0;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o+window.__o)}static now(){return D.now()+o+window.__o}}})()"
K='2026-12-23';D=lambda i:(dt.date(2026,12,23)-dt.timedelta(i)).isoformat()
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);bad=[0]
    def ok(n,v,x=''): bad[0]+=not v;print(('PASS ' if v else 'FAIL ')+n,'' if v and x=='' else str(x)[:260])
    async def page(at,seed,w=390,h=844,c=None,rm='reduce'):
      c=c or await b.new_context(viewport={'width':w,'height':h},has_touch=w<700,is_mobile=w<700,timezone_id='Africa/Cairo',reduced_motion=rm);p=await c.new_page();p.er=[];p.on('pageerror',lambda e:p.er.append((e.stack or str(e))[:500]));p.on('console',lambda m:p.er.append(m.text) if m.type=='error' else None)
      await p.add_init_script(SH%at);await p.goto('http://127.0.0.1:8080/');await p.wait_for_timeout(900)
      if seed is not None: await p.evaluate("planner.fresh()");await p.evaluate("s=>{const j=JSON.parse(planner.exportAll());Object.assign(j.cfg,s.cfg||{});j.cfg.rec=[];j.days={...j.days,...s.days};planner.importAll(JSON.stringify(j))}",seed);await p.wait_for_timeout(300)
      return p
    ex=lambda p:p.evaluate("JSON.parse(planner.exportAll())")
    cl=lambda p,s:p.evaluate("s=>{const e=document.querySelector(s);if(!e)throw Error('none '+s);e.click()}",s)
    ts=lambda i,h:int(dt.datetime(2026,12,23,h-2,0,tzinfo=dt.timezone.utc).timestamp()*1000)-i*864*10**5
    days={}
    for i in range(1,80):
      f=i%11!=5 and i not in(20,21,37);days[D(i)]={'t':1,'water':16 if f else 6,'sg':1 if i%6 else 2,'wl':[[ts(i,10 if f else 15),1000],[ts(i,21),3000 if f else 500]],'mood':4,'good':['sun at lunch']}
      if i%4==0: days[D(i)]['cvs']=[{'id':f'c{i}','m':1320+i%5*8,'w':['bored'] if i%8 else ['tired'],'r':'pass' if i%8 else 'had','s':'f'}]
    days[K]={'t':1,'water':6,'wl':[[ts(0,9),500],[ts(0,12),1000]]}
    seed={'cfg':{'gd':{'t0':D(79)}},'days':days}
    p=await page(K+'T15:20:00+02:00',seed)
    await p.screenshot(path=O+'g0.png');await p.evaluate("document.querySelector('#tank').scrollIntoView({block:'center'})");await p.wait_for_timeout(300);await p.screenshot(path=O+'g1.png')
    await p.wait_for_timeout(6000);await p.screenshot(path=O+'g1.png');await cl(p,'#gOpen');await p.wait_for_timeout(5000);ok('garden is 3D',await p.evaluate("document.querySelector('#wld .gl3').width>300"));await p.screenshot(path=O+'g2.png');await p.screenshot(path=O+'g3.png',full_page=True)
    ok('garden page, Today stays lit',await p.evaluate("location.hash+document.querySelector('.dock [aria-current],.dock .on')?.getAttribute('href')"),await p.evaluate("location.hash+' '+[...document.querySelectorAll('.dock a')].map(a=>a.getAttribute('aria-current')||a.className)"))
    ok('no sideways scroll',await p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    x0=await p.inner_text('#gwC');bx=await p.evaluate("(()=>{const r=document.querySelector('#wld .gl3').getBoundingClientRect();return[r.left,r.top,r.width,r.height]})()")
    await p.mouse.move(100,bx[1]+250);await p.mouse.down();await p.mouse.move(330,bx[1]+250,steps=6);await p.mouse.up();await p.wait_for_timeout(5000);await p.screenshot(path=O+'g4.png')
    hit=0
    for x in range(40,360,24):
      for y in (0.5,.6,.7):
        await p.mouse.click(x,bx[1]+bx[3]*(y+.1));t=await p.inner_text('#gwC')
        if 'that day' in t: hit=t;break
      if hit:break
    ok('tap a plant for its day',hit and 'sun at lunch' in hit,hit);await p.screenshot(path=O+'g5.png')
    n=await p.evaluate("[...document.querySelectorAll('#gwK button')].map(b=>[b.dataset.k,b.disabled])");ok('66 full days open 14 kinds',sum(not x[1] for x in n)==len([1 for _ in n if not _[1]]),[x for x in n if x[1]])
    await cl(p,'#gwK [data-k=lotus]');await p.wait_for_timeout(200);j=await ex(p);ok('seed chosen',j['days'][K]['gs']=='lotus')
    pl=await p.inner_text('#dkN');ok('drink plan adds up to what is left',sum(int(x.split(' ')[0]) for x in pl.split('\n') if ' ml' in x)==2500,pl.replace('\n',' '))
    print('  facts:',(await p.inner_text('#wkT')).replace('\n',' / '));print('  next:',(await p.inner_text('#gwX')).replace('\n',' '))
    await p.fill('#dkB','620');await p.evaluate("document.querySelector('#dkF').requestSubmit()");await p.wait_for_timeout(200);ok('own bottle on the button',await p.evaluate("document.querySelector('#wB3').textContent+document.querySelector('#wB3').dataset.ml")=='620 ml620')
    await cl(p,'#gwP');await p.wait_for_timeout(6000);await p.evaluate("document.querySelector('#wld').scrollIntoView()");await p.screenshot(path=O+'g6.png');await cl(p,'#gwP')
    async with p.expect_download(timeout=40000) as dl: await cl(p,'#gwI')
    await (await dl.value).save_as(O+'g7.png')
    # fill today
    await cl(p,'#dkN [data-ml]');
    for _ in range(6): await p.evaluate("document.querySelector('#dkN [data-ml]')?.click()");await p.wait_for_timeout(120)
    j=await ex(p);ok('full from the plan',j['days'][K]['water']>=16,(j['days'][K]['water'],await p.inner_text('#toastTx')));ok('planted seed is locked for today',await p.evaluate("document.querySelector('#gwK [data-k=rose]').dataset.done!=null"))
    # sugar
    await p.evaluate("location.hash='#go=sugar'");await p.wait_for_timeout(500);await p.screenshot(path=O+'s1.png',full_page=True)
    await cl(p,'#sbP [data-a=b]');await cl(p,'#sbP [data-i="0"]');await cl(p,'#sbP [data-i="1"]');await cl(p,'#sbP [data-i="1"]');await cl(p,'#sbP [data-a=s]');await p.wait_for_timeout(500);j=await ex(p);ok('usual day',j['cfg']['sug']['b']==47,j['cfg']['sug']);ok('hour learned from cravings',1315<=j['cfg']['sug'].get('hm',0)<=1355,j['cfg']['sug']);await p.screenshot(path=O+'s2.png')
    clean=sum(1 for d in days.values() if d.get('sg')==1);some=sum(1 for d in days.values() if d.get('sg')==2);g=clean*47+some*22;ok('grams add up',f'{g/1000:.1f}' in await p.inner_text('#cbN'),(g,await p.inner_text('#cbN')))
    await cl(p,'#siP [data-a=e]');await p.select_option('#siI','bored');await p.fill('#siT','I will have yogurt with cinnamon.');await p.evaluate("document.querySelector('#siP form').requestSubmit()");await p.wait_for_timeout(200);j=await ex(p);ok('one plan',j['cfg']['sug']['p']=={'i':'bored','t':'have yogurt with cinnamon'},j['cfg']['sug']['p'])
    await cl(p,'#sbP [data-n="5"]');await p.wait_for_timeout(200);await p.evaluate("document.querySelector('#dcI').focus()");await p.wait_for_timeout(1500)
    for q in ['ketchup','dates','apple','orange juice','basbousa','protein bar','coke zero','honey','بلح','milk chocolate','chicken','qwxz']:
      await p.fill('#dcI',q);await p.wait_for_timeout(120);print('  ',q,'|',(await p.inner_text('#dcA')).replace('\n',' ')[:170])
    await p.screenshot(path=O+'s3.png',full_page=True);ok('no sideways scroll',await p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    # wave
    await cl(p,'#cvB');await p.wait_for_timeout(400);await p.screenshot(path=O+'s4.png');await cl(p,'#cvI [data-w=bored]');ok('plan shows','yogurt with cinnamon' in await p.inner_text('#cvI'));await cl(p,'#cvI [data-p=t]')
    await cl(p,'#cvI [data-c=x]');await p.evaluate("location.hash='#go=craving'");await p.wait_for_timeout(300);j=await ex(p);ok('reopening is the same craving',len(j['days'][K]['cvs'])==1 and j['days'][K]['cvs'][0]['s']=='t',j['days'][K].get('cvs'))
    await p.evaluate("window.__o=6.2e5");await p.wait_for_timeout(1200);ok('ten minutes up','How is it now' in await p.inner_text('#cvI'));await p.screenshot(path=O+'s5.png');await cl(p,'#cvI [data-c=pass]');await p.wait_for_timeout(200);j=await ex(p);d=j['days'][K];ok('passed is kept, no slip',d['cvs'][0]['r']=='pass' and not d.get('sg') and 'cv' not in d,d);print('  ',await p.inner_text('#toastTx'))
    await cl(p,'#cvB');await cl(p,'#cvI [data-w=stress]');await cl(p,'#cvI [data-c=had]');await p.wait_for_timeout(300);await cl(p,'#suT [data-w=choc]');await cl(p,'#suT [data-z="1"]');j=await ex(p);d=j['days'][K];ok('had some, with why, what and how much',(d['sg'],d['sy'],d['sw'],d['sz'])==(2,['stress'],['choc'],1),d);await p.wait_for_timeout(200);await p.screenshot(path=O+'s6.png');await cl(p,'#suT [data-s=ok]')
    await cl(p,'#sgC [data-k="%s"]'%D(2));await p.wait_for_timeout(100);await cl(p,'#toastUndo');await p.wait_for_timeout(200);j2=await ex(p);ok('old day corrected and undone',j2['days'][D(2)]['sg']==1)
    await cl(p,'#hrT [data-hr]');await p.wait_for_timeout(300);await p.keyboard.type('9pm') if False else None;await p.evaluate("(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop(),i=d.querySelector('input');i.value='9pm';(d.querySelector('form').requestSubmit?d.querySelector('form').requestSubmit(d.querySelector('.pri')||undefined):0)})()");await p.wait_for_timeout(300);j=await ex(p);ok('hour by hand',j['cfg']['sug'].get('h')==1260,j['cfg']['sug'])
    print(p.er);bad[0]+=len(p.er);await p.context.close()
    # nothing yet
    p=await page(K+'T10:00:00+02:00',{'cfg':{},'days':{}});await p.evaluate("location.hash='#go=garden'");await p.wait_for_timeout(8000);await p.screenshot(path=O+'e1.png');await cl(p,'#gwP');await p.evaluate("location.hash='#go=sugar'");await p.wait_for_timeout(400);await p.screenshot(path=O+'e2.png',full_page=True);print('empty',p.er);bad[0]+=len(p.er);await p.context.close()
    # desktop, moving
    p=await page(K+'T19:30:00+02:00',seed,1360,860,rm='no-preference');await p.evaluate("location.hash='#go=garden'");await p.wait_for_timeout(12000);await p.screenshot(path=O+'d1.png');await cl(p,'#gwP');await p.wait_for_timeout(2500);await p.screenshot(path=O+'d3.png');await p.evaluate("location.hash='#go=sugar'");await p.wait_for_timeout(900);await p.screenshot(path=O+'d2.png',full_page=True);await cl(p,'#cvB');await p.wait_for_timeout(500);await p.screenshot(path=O+'d4.png');print('desktop',p.er);bad[0]+=len(p.er)
    print('failed:',bad[0]);await b.close()
asyncio.run(main())
