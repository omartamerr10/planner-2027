exec(open('w9.py').read().split('async def main')[0])
SHIFT="(()=>{const D=Date,o=new D(2026,11,22,18,0).getTime()-D.now();const F=function(...a){return a.length?new D(...a):new D(D.now()+o)};F.now=()=>D.now()+o;F.parse=D.parse;F.UTC=D.UTC;F.prototype=D.prototype;window.Date=F})()"
async def main():
  P=subprocess.Popen(['python3','-m','http.server','8080','--bind','127.0.0.1'],cwd=T+'srv',stdout=-3,stderr=-3);await asyncio.sleep(1)
  try:
   async with async_playwright() as pw:
    b=await launch(pw);ok=lambda n,v,x='':print(('PASS ' if v else 'FAIL ')+n,x)
    c,p=await dev(b,390,844,True);await p.add_init_script(SHIFT);t=lambda s:p.inner_text(s);await p.goto(U+'#food');await p.wait_for_timeout(2500);await p.evaluate("document.documentElement.style.scrollBehavior='auto'")
    await p.screenshot(path=T+'f0.png');await p.evaluate("document.querySelector('.bowlP').scrollIntoView()");await p.wait_for_timeout(2500);await p.screenshot(path=T+'f1.png');await p.evaluate("document.querySelector('#fdTr').closest('.panel').scrollIntoView()");await p.wait_for_timeout(500);await p.screenshot(path=T+'f2.png');await p.evaluate("document.querySelector('#fcC').closest('.panel').scrollIntoView()");await p.wait_for_timeout(500);await p.screenshot(path=T+'f3.png')
    print('demo truth',await p.evaluate("(()=>{const x=planner.food.truth();delete x.sig;return JSON.stringify(x)})()"),await p.evaluate("JSON.stringify(planner.food.target())"))
    await p.evaluate("planner.food.load()")
    for q in ['200g chicken breast, 150 g rice, 2 eggs','half a cup of oats and 250ml milk','3 بيض، ٢٠٠ جم رز','quarter kofta with yellow rice','quarter kilo kofta','1.5 tbsp olive oil + banana','koshary','100g raw chicken breast','150 fries; 1 can tuna','1,5 kg potato','2 slices toast','2 feta','grilled chicken breast 180 g','3 fried eggs','greek yogurt 200g','white rice','1½ cup rice','protein shake','turkish coffee','sushi salmon roll','zxqv','yoghurt','a date','fool','burger','2x eggs','500 ml cola','molokhia','رز','200 g foul','apple','sweet potato 200g','caesar salad','mango 150g','رغيف عيش بلدي']:
      print(f'{q:42}',await p.evaluate("q=>planner.food.parse(q).map(x=>x.n?`${x.n} ${Math.round(x.g[0]*10)/10}g/${x.g[1]}${x.g[2]?' ('+x.g[2]+')':''}`:'?? '+x.t).join(' | ')",q))
    print([e for e in p.errs if 'vibrate' not in e],await p.evaluate('document.documentElement.scrollWidth'))
    d,q=await dev(b,1320,900);await q.add_init_script(SHIFT);await q.goto(U+'#food');await q.wait_for_timeout(5000);await q.screenshot(path=T+'f4.png');await q.evaluate("document.documentElement.style.scrollBehavior='auto';scrollTo(0,800)");await q.wait_for_timeout(900);await q.screenshot(path=T+'f5.png');print(q.errs);await b.close()
  finally: P.kill()
asyncio.run(main())
