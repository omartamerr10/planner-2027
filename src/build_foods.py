# USDA National Nutrient Database, release 28 (public domain) -> foods.json for the planner
import json,re
import sys
D=sys.argv[1].rstrip('/')+'/'  # the data folder of npm package fda-nutrient-database@1.0.2
num=lambda s:float(s) if s else 0.0
A={}
for l in open(D+'ABBREV.txt',encoding='latin-1'):
    f=[x.strip('~') for x in l.rstrip('\r\n').split('^')];por=[]
    for i in(48,50):
        if f[i] and num(f[i])>0 and f[i+1]:por.append([re.sub(r'\s*[,(].*$','',f[i+1])[:40].strip() or 'portion',round(num(f[i]),1)])
    A[f[0]]=[num(f[3]),num(f[4]),num(f[7]),num(f[5]),num(f[8]),num(f[9]),num(f[15]),num(f[44]),por]   # kcal P C F fibre sugar sodium(mg) satfat
N={};G={}
for l in open(D+'FOOD_DES.txt',encoding='latin-1'):
    f=[x.strip('~') for x in l.rstrip('\r\n').split('^')];N[f[0]]=f[2];G[f[0]]=f[1]
r1=lambda v:round(v,1) if v<100 else round(v)
def row(name,v,por):return [name,round(v[0]),*[r1(x) for x in v[1:6]],round(v[6]),r1(v[7]),por]
# plain names for what people really type: [name, number, other words, pieces]
C=[
('Egg, whole','01123','eggs بيض بيضة',[['large egg',50],['medium egg',44]]),('Egg, boiled','01129','hard soft eggs مسلوق بيض',[['large egg',50]]),('Egg, fried','01128','eggs بيض عيون مقلي',[['large egg',46]]),('Egg, scrambled','01132','eggs بيض',[['large egg',61]]),('Omelette','01130','omelet eggs اومليت',[['egg',61]]),('Egg white','01124','whites بياض',[['large white',33]]),
('Chicken breast, cooked','05064','grilled roasted boneless skinless fillet صدور فراخ دجاج مشوي',[['breast half',172]]),('Chicken breast, raw','05062','boneless skinless fillet صدور فراخ دجاج',[['breast half',236]]),('Chicken breast with skin, cooked','05060','roasted فراخ',[['breast half',196]]),('Chicken thigh, cooked, no skin','05098','roasted grilled وراك فراخ',[['thigh',116]]),('Chicken thigh with skin, cooked','05094','roasted وراك فراخ',[['thigh',137]]),('Chicken wing, cooked, no skin','05107','wings',[['wing',21]]),('Chicken liver, fried','05661','كبدة فراخ',[]),
('Beef mince 80/20, cooked','23573','ground minced burger patty لحمة مفرومة',[]),('Beef mince 90/10, cooked','23563','ground minced lean لحمة مفرومة',[]),('Beef mince 80/20, raw','23572','ground minced لحمة مفرومة',[]),('Beef mince 90/10, raw','23562','ground minced lean',[]),('Beef steak, lean, cooked','23610','sirloin grilled ستيك لحمة',[]),('Beef roast, lean, cooked','23378','لحمة روزبيف',[]),('Beef fillet, cooked','23600','tenderloin فيليه',[]),('Lamb leg, lean, cooked','17014','ضاني لحمة',[]),('Beef liver, fried','13327','كبدة',[]),('Turkey breast, sliced','07081','deli luncheon smoked ديك رومي',[['slice',28]]),('Hot dog, beef','07022','frankfurter sausage سوسيس',[['piece',45]]),
('Tuna in water, drained','15121','canned تونة',[['can, drained',120]]),('Tuna in oil, drained','15119','canned تونة',[['can, drained',120]]),('Salmon, cooked','15237','farmed grilled سلمون',[['fillet',178]]),('Tilapia, cooked','15262','bolti بلطي سمك',[['fillet',87]]),('Mullet, cooked','15056','bouri بوري سمك',[]),('Sardines in oil, drained','15088','سردين',[]),('Shrimp, cooked','15151','prawns جمبري',[]),
('White rice, cooked','20045','رز ارز أبيض plain',[['cup',158]]),('White rice, dry','20044','uncooked raw رز',[['cup',185]]),('Brown rice, cooked','20037','رز بني',[['cup',202]]),('Pasta, cooked','20121','spaghetti macaroni penne مكرونة',[['cup',140]]),('Pasta, dry','20420','spaghetti macaroni penne uncooked مكرونة',[]),('Oats, dry','20038','oatmeal porridge rolled شوفان',[['cup',81]]),('Bulgur, cooked','20013','برغل',[['cup',182]]),('Couscous, cooked','20029','كسكسي',[['cup',157]]),('Quinoa, cooked','20137','كينوا',[['cup',185]]),
('Potato, boiled','11367','بطاطس مسلوقة',[['medium',167]]),('Potato, baked','11674','بطاطس',[['medium',173]]),('French fries, deep fried','21138','fries chips بطاطس محمرة',[]),('French fries, oven','11403','frozen air fryer بطاطس',[]),('Sweet potato, baked','11508','بطاطا',[['medium',114]]),
('White bread','18069','toast عيش توست',[['slice',25]]),('Brown toast','18075','whole wheat bread عيش سن',[['slice',28]]),('Pita, white','18041','shami bread عيش شامي',[['large',60],['small',28]]),('Pita, whole wheat','18042','bread عيش',[['large',64],['small',28]]),('Flour tortilla','18364','wrap',[['medium',49]]),('Burger bun','18350','roll كيزر',[['bun',44]]),('Croissant','18239','كرواسون',[['medium',57]]),
('Fava beans, boiled','16053','ful medames foul فول',[['cup',170]]),('Lentils, boiled','16070','عدس',[['cup',198]]),('Chickpeas, boiled','16057','hummus beans حمص',[['cup',164]]),('Hummus dip','16158','حمص',[['tbsp',15]]),('Tahini','12166','طحينة',[['tbsp',15]]),('Kidney beans, boiled','16033','فاصوليا',[]),
('Milk, whole','01077','full fat لبن كامل',[['cup',244],['ml',1.03]]),('Milk, half fat','01079','semi skimmed لبن',[['cup',244],['ml',1.03]]),('Milk, skimmed','01085','fat free لبن خالي',[['cup',245],['ml',1.03]]),('Yogurt, whole milk','01116','plain zabadi زبادي',[['small pot',105],['cup',245]]),('Yogurt, low fat','01117','plain zabadi زبادي',[['small pot',105]]),('Greek yogurt, 0% fat','01256','زبادي يوناني',[['pot',170]]),
('Feta or white cheese','01019','domiati gebna beida جبنة بيضا',[['tbsp',15]]),('Mozzarella','01026','موتزاريلا جبنة',[]),('Cheddar','01009','جبنة شيدر',[['slice',21]]),('Gouda','01022','flamenk جبنة فلمنك',[]),('Cottage cheese, 1%','01016','areesh قريش جبنة',[['cup',226]]),('Cream cheese','01017','جبنة كريمي',[['tbsp',14.5]]),('Romano cheese','01038','roumy rumi جبنة رومي',[]),
('Olive oil','04053','زيت زيتون',[['tbsp',13.5],['tsp',4.5]]),('Sunflower oil','04506','cooking corn vegetable زيت',[['tbsp',13.6],['tsp',4.5]]),('Butter','01145','زبدة',[['tbsp',14.2],['tsp',4.7]]),('Ghee','01003','samna سمنة',[['tbsp',12.8],['tsp',4.3]]),('Mayonnaise','04025','مايونيز',[['tbsp',13.8]]),('Ketchup','11935','catsup كاتشب',[['tbsp',17]]),
('Banana','09040','bananas موز',[['medium',118],['large',136],['small',101]]),('Apple','09003','apples تفاح',[['medium',182],['small',149]]),('Orange','09200','oranges برتقال',[['medium',131]]),('Tangerine','09218','mandarin يوسفي',[['medium',88]]),('Mango','09176','مانجو',[['cup pieces',165]]),('Dates, dried','09087','بلح تمر',[['date',7.1]]),('Dates, medjool','09421','تمر بلح',[['date',24]]),('Grapes','09132','عنب',[['cup',151]]),('Strawberries','09316','فراولة',[['cup',152]]),('Watermelon','09326','بطيخ',[['cup pieces',152]]),('Guava','09139','جوافة',[['medium',55]]),('Pomegranate','09286','رمان',[]),('Avocado','09037','افوكادو',[['half',100]]),('Orange juice','09206','fresh عصير برتقال',[['cup',248],['ml',1.05]]),
('Tomato','11529','طماطم',[['medium',123]]),('Cucumber','11205','خيار',[['medium',150]]),('Carrot','11124','جزر',[['medium',61]]),('Onion, raw','11282','بصل',[['medium',110]]),('Bell pepper','11333','green فلفل',[['medium',119]]),('Broccoli, boiled','11091','بروكلي',[['cup',156]]),('Spinach, boiled','11458','سبانخ',[]),('Lettuce','11251','romaine خس',[['cup',47]]),('Corn, boiled','11168','sweetcorn درة',[['ear',103]]),('Peas, boiled','11305','بسلة',[]),('Mushrooms','11260','مشروم',[]),
('Peanut butter','16098','زبدة فول سوداني',[['tbsp',16]]),('Peanuts, roasted','16390','سوداني',[['handful',28]]),('Almonds','12061','لوز',[['handful',28],['almond',1.2]]),('Cashews','12085','كاجو',[['handful',28]]),('Walnuts','12155','عين جمل',[['handful',28]]),('Pistachios','12151','فستق',[['handful',28]]),('Sunflower seeds','12036','لب',[['handful',28]]),
('Honey','19296','عسل',[['tbsp',21],['tsp',7]]),('Sugar','19335','سكر',[['tsp',4.2],['tbsp',12.6]]),('Jam','19297','مربى',[['tbsp',20]]),('Dark chocolate, 70%','19904','شوكولاتة',[['square',10]]),('Milk chocolate','19120','شوكولاتة',[['bar',44]]),('Potato crisps','19411','chips chipsy شيبسي',[['small bag',28]]),('Ice cream, vanilla','19095','ايس كريم',[['scoop',66]]),
('Whey protein powder','14066','shake scoop واي بروتين',[['scoop',30]]),('Whey isolate powder','14058','protein shake scoop واي',[['scoop',30]]),('Cola','14148','pepsi coke soda بيبسي كولا',[['can',340],['ml',1.04]]),('Coffee, black','14209','قهوة americano',[['cup',237]]),('Tea, black, no sugar','14355','شاي',[['cup',237]]),('Pizza, cheese','21299','بيتزا',[['slice',107]]),
]
W='water'
R=[('Koshary','koshari kushari كشري',[('20051',35),('16070',18),('20121',18),('16057',5),('11549',14),('11283',6),('04506',4)],[['medium box',450]]),
('Ful with oil and tahini','foul medames فول بالزيت',[('16053',88),('04053',4),('12166',2),('11529',6)],[['plate',250]]),
('Taameya','falafel طعمية فلافل',[('16138',100)],[['piece',17]]),
('Molokhia, no meat','molokhiya ملوخية',[('11232',45),(W,51),('01003',3),('11215',1)],[['bowl',250]]),
('Mahshi, cabbage or vine leaves','stuffed محشي كرنب ورق عنب',[('11110',45),('20051',45),('11549',6),('04506',4)],[['finger',30]]),
('Macarona bechamel','pasta bake مكرونة بشاميل',[('20121',42),('01077',22),('23573',14),('20081',3),('01145',3),('11549',12),('01123',4)],[['square',250]]),
('Hawawshi','حواوشي',[('18042',45),('23573',45),('11282',8),('04506',2)],[['loaf',220]]),
('Kofta, grilled','kofta kebab كفتة مشوية',[('23573',86),('11282',12),('11297',2)],[['finger',45],['quarter kilo raw, cooked',185]]),
('Shish tawook','chicken skewers شيش طاووق',[('05064',92),('04053',4),('01116',4)],[['skewer',90]]),
('Chicken shawarma, meat only','شاورما فراخ',[('05098',90),('04506',6),('11282',4)],[]),
('Beef shawarma, meat only','شاورما لحمة',[('23610',88),('04506',8),('11282',4)],[]),
('Chicken pane, fried','breaded escalope schnitzel بانيه',[('05063',75),('18079',15),('04506',10)],[['piece',120]]),
('Rice with vermicelli','egyptian roz sharia رز بالشعرية',[('20051',90),('20121',6),('01003',4)],[['cup',165]]),
('Yellow or basmati rice, with oil','rice khalta رز اصفر بسمتي خلطة',[('20045',96),('04506',4)],[['cup',160]]),
('Kebda iskandarani','liver كبدة اسكندراني',[('13327',88),('04506',6),('11333',6)],[]),
('Fattah with beef','fatta فتة',[('20051',40),('18042',14),('11549',12),('23378',28),('01003',4),('11215',2)],[['plate',400]]),
('Bamia with beef','okra بامية',[('11279',45),('11549',25),('23378',22),('01003',3),('11282',5)],[['bowl',250]]),
('Shakshuka','eggs tomato شكشوكة',[('01123',50),('11529',40),('04506',5),('11283',5)],[]),
('Mesaqaa with mince','moussaka مسقعة',[('11210',55),('04506',10),('11549',25),('23573',10)],[]),
('Lentil soup','ads شوربة عدس',[('16070',32),(W,60),('11124',3),('04506',2),('11282',3)],[['bowl',300]]),
('Salata baladi','salad سلطة بلدي',[('11205',35),('11529',45),('11282',8),('04053',2),('11251',10)],[['bowl',150]]),
('Eish baladi','bread aish عيش بلدي',[('18042',100)],[['loaf',110],['half loaf',55]]),
('Feteer meshaltet, plain','فطير مشلتت',[('20081',50),('01003',18),(W,32)],[['quarter',150]]),
('Basbousa','بسبوسة',[('20066',30),('19335',32),('01003',10),('01116',10),(W,18)],[['piece',70]]),
('Konafa with nuts','kunafa كنافة',[('18338',35),('01003',13),('19335',28),('12155',8),(W,16)],[['piece',90]]),
('Beef burger in a bun','cheeseburger sandwich برجر',[('18350',29),('23573',45),('11529',9),('11252',5),('04025',5),('01009',7)],[['burger',215]]),
('Fried chicken sandwich','crispy zinger burger برجر فراخ',[('18350',30),('05063',38),('18079',7),('04506',6),('11252',8),('04025',11)],[['sandwich',220]]),
('Chicken shawarma sandwich','wrap شاورما ساندوتش',[('18041',38),('05098',40),('04506',4),('04025',10),('11937',8)],[['sandwich',220]]),
('Chicken caesar salad','سلطة سيزر',[('11251',42),('05064',30),('04025',13),('01033',5),('18069',10)],[['bowl',300]]),
('Sushi roll with salmon','maki سوشي',[('20051',68),('15236',18),('09037',9),('11205',5)],[['piece',28]]),
('Chicken rice bowl, beans and corn','burrito mexican arabic',[('20045',38),('05064',25),('16033',12),('11168',8),('11529',9),('04506',2),('01009',4),('09037',2)],[['bowl',450]]),
('Om Ali','ام علي',[('18239',22),('01077',53),('19335',10),('12120',5),('01053',10)],[['bowl',200]]),
]
for x in['11549','20066','18338','11297','18079','11283','01053','20038','18075','15121','15119','15237','15262','21138','18239','19296','19297','19904','19120','19411','19095','14209','14355','21299','16033','09421','09316','09326','09286','23562','14066','01038','04506']:print(x,N.get(x,'MISSING'),A.get(x,['?'])[0])
AL={'White rice, cooked':'rice/roz/رز/ارز','Chicken breast, cooked':'chicken/chicken breast/grilled chicken/فراخ/صدور','Egg, whole':'egg/بيض/بيضة','Milk, whole':'milk/لبن','White bread':'bread/toast','Potato, boiled':'potato/بطاطس','Pasta, cooked':'pasta/spaghetti/macaroni/مكرونة','Yogurt, whole milk':'yogurt/yoghurt/zabadi/زبادي','Sunflower oil':'oil/زيت','Beef steak, lean, cooked':'beef/meat/steak/لحمة','Beef mince 80/20, cooked':'mince/ground beef/minced beef/beef patty/burger patty','Tuna in water, drained':'tuna/تونة','Feta or white cheese':'cheese/white cheese/feta/جبنة','Coffee, black':'coffee/قهوة','Tea, black, no sugar':'tea/شاي','Whey protein powder':'whey/protein/protein shake/protein powder','French fries, deep fried':'fry/french fry/fries/chips','Beef liver, fried':'liver','Kofta, grilled':'kofta/كفتة','Ful with oil and tahini':'ful/foul/fool/فول','Eish baladi':'baladi/baladi bread/aish/eish/عيش','Whey isolate powder':'isolate','Pizza, cheese':'pizza','Oats, dry':'oat/oatmeal/شوفان','Koshary':'koshary/koshari/كشري','Taameya':'falafel/taameya/طعمية','Cucumber':'cucumber/خيار','Salata baladi':'salad/سلطة','Peanuts, roasted':'peanut','Dates, dried':'date/بلح/تمر','Yellow or basmati rice, with oil':'yellow rice/basmati/basmati rice','Chicken shawarma, meat only':'shawarma/شاورما','Fava beans, boiled':'fava/beans','Salmon, cooked':'salmon','Turkey breast, sliced':'turkey','Pita, white':'pita/shami','Dark chocolate, 70%':'dark chocolate','Milk chocolate':'chocolate/شوكولاتة','Potato crisps':'crisp/chipsy/شيبسي','Cottage cheese, 1%':'areesh/cottage cheese/قريش','Greek yogurt, 0% fat':'greek yogurt/greek yoghurt','Chicken thigh, cooked, no skin':'chicken thigh/thigh','Orange juice':'juice','Lentil soup':'lentil soup','Molokhia, no meat':'molokhia/molokhiya/ملوخية','Chicken pane, fried':'pane/panee/بانيه','Hawawshi':'hawawshi/حواوشي','Honey':'honey/عسل','Sugar':'sugar/سكر'}
AL.update({'Beef burger in a bun':'burger/hamburger/beef burger','Fried chicken sandwich':'chicken burger/chicken sandwich/zinger','Chicken shawarma sandwich':'shawarma sandwich','Chicken caesar salad':'caesar salad/caesar','Sushi roll with salmon':'sushi','Chicken rice bowl, beans and corn':'burrito bowl/mexican bowl/chicken bowl/rice bowl'})
AS={'Honey':82,'Sugar':100,'Jam':48,'Ketchup':21,'Dark chocolate, 70%':24,'Milk chocolate':44,'Ice cream, vanilla':16,'Cola':9,'Basbousa':32,'Konafa with nuts':28,'Om Ali':12,'Orange juice':8.4}
nm=[x[0] for x in C]+[x[0] for x in R]
for q in list(AL)+list(AS):assert q in nm,q
SKIP=set()
_row=row
def row(name,v,por):return _row(name,v,por)
def fin(r,src,k):return r+[src,k,AL.get(r[0],''),AS.get(r[0],0)]
c=[]
for n,i,k,p in C:
    assert i in A,(n,i);c.append(fin(row(n,A[i],p),'u',k))
for n,k,ing,p in R:
    t=sum(g for _,g in ing);assert abs(t-100)<.01,(n,t);v=[sum((0 if i==W else A[i][j])*g/100 for i,g in ing) for j in range(8)];c.append(fin(row(n,v,p),'e',k))
d=[]
for i in N:
    if G[i] in('0300','3500') or i not in A or re.search(r'Babyfood|Infant formula|USDA Commodity|industrial|^Leavening|Alaska Native',N[i],re.I):continue
    d.append(row(N[i],A[i],A[i][8]))
d.sort(key=lambda r:(len(r[0]),r[0]))
json.dump({'src':'USDA National Nutrient Database for Standard Reference, release 28','c':c,'d':d},open(__file__.rsplit('/',1)[0]+'/../foods.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(c),len(d))
for x in c[-26:]:print(x[0],x[1:5])
# sanity: calories should match 4/4/9 for ordinary foods
bad=[(x[0],x[1],round(4*x[2]+4*x[3]+9*x[4])) for x in c if x[1]>40 and abs(4*x[2]+4*x[3]+9*x[4]-x[1])>.15*x[1]];print('off by >15%:',bad)
