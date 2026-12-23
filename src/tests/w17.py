import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch();c=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',timezone_id='Africa/Cairo');p=await c.new_page();er=[];p.on('pageerror',lambda e:er.append(str(e)));await p.goto('http://127.0.0.1:8080/');await p.wait_for_timeout(800);await p.tap('#fab');await p.wait_for_timeout(1500)
    for s in ['1.5L','2 glasses of water','water 500','water','500 ml milk','milk 500 ml','75 kg','82 kg squat','squat 100kg 5,5,5','squat 3x5 100kg','pull ups 8,8,6','rdl 90x8x3','bench tomorrow 6pm','call Mom','called Mom','called the bank','read 20 pages','took creatine','2 eggs and toast','rice','eat dinner with Sam fri 9pm','koshary','كشري','200 جم رز','3 بيض','run 5k','ran','did gym','40g protein','feeling great','feel 4','coffee','coffee with Nour sun 5pm','buy 2 kg chicken','protein bar','1,500 ml','sleep early','slept 7.5','gym every sun, mon and wed 8pm','had dessert','ate pizza','rest day','plank 60','pay rent 1 jan','one thing: send the CV','<img src=x onerror=alert(1)>','100 push ups','pushups 20,20','weight 300']:
      await p.fill('#dump',s);await p.wait_for_timeout(60);print(f"{s:36}",[x.replace('\n',' | ') for x in await p.locator('#dumpPrev .chip').all_inner_texts()])
    print(er);await b.close()
asyncio.run(main())
