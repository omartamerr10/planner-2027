/* ---------- one box for everything: water, food, weight, mood, sets, people and plans, in one line ---------- */
const QC={water:COL.sky,food:COL.sun,plan:COL.sky,list:'#d0d5e4',body:COL.mint,lift:COL.coral,ppl:'#ff8fb8',mind:COL.lilac};
const QV=/^(buy|get|call|send|book|make|finish|pay|email|write|fix|clean|ask|plan|renew|order|cook|check|do|go|bring|pick|return|text|visit|find|prepare|study|review)\b/i;
const QS=new RegExp('[\\n;،]|,(?!\\d)(?!\\s*(?:and\\s+)?'+DAYRX+'\\b)','i');
const lines=()=>$('#dump').value.split(QS).map(x=>x.trim()).filter(Boolean);
const qNum=w=>/^[\d.]+$/.test(w||'')?+w:NW[w]??1,byName=(L,t)=>{t=nrm(t).replace(/^(my|with|to) /,'');return t.length<2?null:L.find(x=>nrm(x.n)===t)||L.find(x=>new RegExp('(^| )'+nrm(x.n).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( |$)').test(t))||null};
/* one piece of the line: what it is, how it reads back, and what saving it does */
function qOne(s,force){
  const n=nrm(s.replace(/(\d),(\d{3})(?!\d)/g,'$1$2')).replace(/(\d)([\p{L}])/gu,'$1 $2').replace(/\s+/g,' ');let m;const R=(ty,t,e,run,x)=>({ty,t,e,run,s,...x});
  if(!force){
    if((m=/^(?:drank |drink |شربت )?(\d+(?:\.\d+)?) (ml|l|liters?|litres?|مل|لتر)(?: of)?(?: (?:water|مياه|مايه|ماء|ميه))?$/.exec(n))||(m=/^(?:water|مياه|ميه)(?: (\d+(?:\.\d+)?)(?: (ml|l))?)?$/.exec(n))){if(!m[1])m=[0,'250','ml'];const ml=Math.round(+m[1]*(/^(l|لتر)/.test(m[2]||(+m[1]<5?'l':''))?1000:1));if(ml>=20&&ml<=2000)return R('water',`${ml} ml`,'Water',()=>addWater(ml,tK()))}
    if(m=/^(?:drank |شربت )?(?:(\S+) )?(glass|glasses|cups?|bottles?|كوب|كوبايه|ازازه) (?:of )?(?:water|مياه|ميه|ماء)$/.exec(n)){const ml=qNum(m[1])*(/^(bott|ازا)/.test(m[2])?500:250);if(ml>=20&&ml<=2000)return R('water',`${ml} ml`,'Water',()=>addWater(ml,tK()))}
    if((m=/^(?:i )?(?:weigh|weight|weighed|وزني|وزن) (\d{2,3}(?:\.\d+)?)(?: (?:kg|kilos?|كيلو))?$/.exec(n))||(m=/^(\d{2,3}(?:\.\d+)?) kg$/.exec(n))){const v=Math.round(+m[1]*10)/10;if(v>=40&&v<=200)return R('body',`${v} kg`,'Weight',()=>mutDay(tK(),d=>{d.w=v}))}
    if(m=/^(?:slept|sleep|نمت) (\d+(?:\.\d+)?)(?: (?:h|hrs?|hours?|ساعه|ساعات))?(?: (\d+)(?: (?:m|mins?|minutes))?)?$/.exec(n)){const v=Math.round((+m[1]+(+m[2]||0)/60)*10)/10;if(v>0&&v<=16)return R('mind',`${v}h`,'Sleep',()=>mutDay(tK(),d=>{d.sleep=v}))}
    if(m=/^(?:mood|feeling|feel|felt|i feel) (?:very |so )?(rough|bad|awful|low|down|okay|ok|fine|good|happy|great|amazing|[1-5])$/.exec(n)){const v=+m[1]||{rough:1,bad:1,awful:1,low:2,down:2,okay:3,ok:3,fine:3,good:4,happy:4,great:5,amazing:5}[m[1]];return R('mind',MO[v-1][0],'Mood',()=>mutDay(tK(),d=>{d.mood=v}))}
    if(m=/^(\d+) (?:g |gr |grams? )?(?:of )?protein$/.exec(n))return R('food',`${m[1]} g`,'Protein',()=>addProt(+m[1]));
    if(/^(no|zero|without) (added )?sugar( today)?$/.test(n))return R('food','No added sugar','Today',()=>{if(DY(tK()).sg!==1)setSug(1)});
    if(/^(had|ate) (some )?(added )?(sugar|sweets|candy|dessert)$/.test(n))return R('food','Had added sugar','Today',()=>{setSug(2);sgAsk=null;renderSug()});
    if(/^rest( day)?( today)?$/.test(n))return R('plan','Rest day','Today',()=>setRest(tK()));
    if((m=/^(?:took|taken|had) (?:my )?(.+)$/.exec(n))){const x=byName(MYS(),m[1]);if(x)return R('body',x.n,'Taken',()=>{if(!took(tK(),x.id))takeSup(x.id)})}
    if((m=/^(?:called|talked to|talked with|spoke to|spoke with|met|met with|saw|rang|كلمت|قابلت) (.+)$/.exec(n))){const x=byName(PPL(),m[1]);if(x)return R('ppl',x.n,'Talked today',()=>{mutCfg(c=>{c.ppl.find(q=>q.id===x.id).l=tK()});mutDay(tK(),d=>{(d.lg=d.lg||{})['p.talk']=1})})}
    if((m=/^read (\d{1,3}) (?:pages?|pgs?|p)(?: .*)?$/.exec(n))){const b=BKS().find(x=>x.p<x.of),k=+m[1];return R('mind',`${k} pages`,b?cutT(b.t,18):'Read',()=>{if(b)mutCfg(c=>{const x=c.books.find(q=>q.id===b.id);x.p=Math.min(x.of,x.p+k)});mutDay(tK(),d=>{d.pg=(d.pg||0)+k})})}
    if((m=/^(?:good|good thing|grateful(?: for)?)\s*[:\-]\s*(.+)$/i.exec(s)))return R('mind',m[1],'In the jar',()=>mutDay(tK(),d=>{(d.good=Array.isArray(d.good)?d.good:[]).push(m[1].slice(0,160))}));
    if((m=/^(?:the )?(?:one thing|priority)\s*[:\-]\s*(.+)$/i.exec(s)))return R('plan',cap(m[1]),'The one thing',()=>mutDay(tK(),d=>{d.one={t:cap(m[1]).slice(0,120),d:0}}));
    if((m=/^(?:did|done|finished|trained|played|اتمرنت|لعبت) (?:a |my )?(gym|weights|handball|cardio|run|running|training|جيم|هاند|كوره يد)(?: today)?$/.exec(n))){const t=/hand|هاند|يد/.test(m[1])?'handball':/card|run/.test(m[1])?'cardio':'gym';return R('lift',TN[t],'Trained today',()=>{if(!sess(tK()).includes(t))mutDay(tK(),d=>{d.train=[...d.train.filter(x=>x!=='rest'),t];if(!d.tp)d.tp={a:1}})})}
    const L=liftParse(s);if(L)return R('lift',L.ex.n,`${L.s[0][0]?L.s[0][0]+' kg × ':''}${L.s.map(x=>x[1]).join(', ')}`,()=>{for(const x of L.s)liftAdd(L.ex.id,x[0],x[1],true)});
  }
  const asList=()=>{const p=parse(s);return R(p.type==='list'?'list':'plan',p.title,parseTxt(p),null,{p})},ate=/^(?:i )?(?:ate|had|اكلت|كلت)\s+/i,asFood=()=>{
    if(!fT)return null;const P=parseFood(s.replace(ate,'')).filter(p=>p.L[0]);if(!P.length)return null;const it=P.map(p=>{const[g,mm,q]=grams(p.a,p.L[0].r);return made(p.L[0].r,g,mm,q,fAt(tK()))});
    return R('food',it.map(x=>`${G1(x.g)} g ${x.n}`).join(', '),`${NF(fSum(it).k)} kcal`,null,{it,sure:P.every(p=>p.L[0].tier>=2&&!p.L[0].miss&&(p.a.q!=null||p.L[0].al.includes(tok(p.a.name).join(' '))||p.L[0].a.length<=tok(p.a.name).length+1))})};
  const l=asList(),f=asFood(),fd=f&&(ate.test(s)||f.sure&&!QV.test(s)&&l.ty==='list');if(force==='food'&&f)return{...f,alt:'list'};if(force==='list')return{...l,alt:f?'food':null};
  return fd?{...f,alt:'list'}:{...l,alt:f&&l.ty==='list'?'food':null};
}
let qF={},qI=[],lastN=0;
const EX=()=>{const r=recent().slice(0,3).map(q=>`${G1(q.x.g||100)} g ${q.x.n.toLowerCase().replace(/,/g,'')}`);return['500 ml',...(r.length?r:['3 eggs']),'gym tomorrow 8pm','weight 80.5','bench 80 x 8','mood good']};
function renderPrev(){
  const L=lines(),ta=$('#dump');ta.style.height='58px';ta.style.height=Math.min(240,Math.max(58,ta.scrollHeight))+'px';qI=L.slice(0,20).map(s=>qOne(s,qF[s]));
  $('#dumpPrev').innerHTML=L.length?qI.map((p,i)=>`<${p.alt?`button type="button" data-f="${i}" title="Tap to change"`:'span'} class="chip${i>=lastN?' pop':''}" style="--c:${QC[p.ty]}"><b>${esc(p.t)}</b><em>${esc(p.e)}</em></${p.alt?'button':'span'}>`).join(''):EX().map(e=>`<button type="button" class="chip ex">${esc(e)}</button>`).join('');
  $('#qlH').textContent=!L.length?'Water, food, weight, mood, sets, people, plans. English or Arabic.':qI.some(p=>p.alt)?'Tap one if it is food and not a task, or the other way round.':!fT?'Loading the food table…':'';
  lastN=L.length;$('#sortBtn').textContent=L.length>1?`Save ${L.length}`:'Save';
}
$('#dumpPrev').addEventListener('click',e=>{const b=e.target.closest('.ex'),f=e.target.closest('[data-f]');if(b){const v=$('#dump').value.trim();$('#dump').value=(v?v+', ':'')+b.textContent;renderPrev();$('#dump').focus()}else if(f){const p=qI[+f.dataset.f];qF[p.s]=p.alt;plink(3);renderPrev()}});
$('#dump').addEventListener('input',renderPrev);
$('#dump').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sortDump()}});
function sortDump(){
  if(!lines().length){$('#dump').focus();return}renderPrev();const I=qI,k=tK(),ids=new Set(['cfg','d'+k,'d'+nextK(k)]);for(const x of I)if(x.p&&x.p.type==='event')ids.add('d'+x.p.date);const snap=snapshot([...ids]);
  const pl=I.filter(x=>x.p).map(x=>x.p),fo=I.flatMap(x=>x.it||[]);for(const x of I)if(x.run)x.run();if(fo.length)putFood(fo,'',k);if(pl.length)commit(pl);
  $('#dump').value='';lastN=0;qF={};closeDlg($('#qlD'));renderAll();plink(7);buzz(16);elBurst($('#fab'),[...new Set(I.map(x=>QC[x.ty]))],26);
  toast(I.length===1?`${cutT(I[0].t,40)}, ${I[0].e.toLowerCase()}`:`${I.length} things saved`,snap);
}
$('#sortBtn').addEventListener('click',sortDump);$('#qlX').addEventListener('click',()=>closeDlg($('#qlD')));$('#qlD form').addEventListener('submit',e=>e.preventDefault());
function openQL(t){if($('#qlD').open)return;if(t!=null)$('#dump').value=t;foods().then(()=>$('#qlD').open&&renderPrev(),()=>{});$('#qlD').showModal();renderPrev();const d=$('#dump');d.focus();d.setSelectionRange(d.value.length,d.value.length)}
$('#fab').addEventListener('click',()=>{plink(5);openQL()});

/* ---------- next: the one thing that matters now, and an answer you can tap ---------- */
let nxS={},nxOpen=false,nxId='',nxQ=0,nxA=[];try{nxS=JSON.parse(localStorage.getItem('planner2027.nx')||'{}')||{}}catch(e){}
function nxSoon(){if(nxQ)return;nxQ=1;setTimeout(()=>{nxQ=0;renderNext()},60)}
const upM=m=>m<cfg.set.roll*60?m+1440:m,inTx=m=>m<60?`${Math.max(1,Math.round(m))} min`:`${Math.floor(m/60)}h${Math.round(m%60)?` ${Math.round(m%60)}m`:''}`;
const noBand=()=>{const L=Object.keys(W.d).filter(k=>W.d[k].r!=null).sort();return!L.length||L[L.length-1]<key(addD(today(),-1))};
const evT=t=>/handball/i.test(t)?'handball':/gym|weight|lift/i.test(t)?'gym':'cardio';
/* the day as a short list of things that are either settled or not */
function essentials(){
  const k=tK(),d=DY(k),S=MYS().filter(s=>supDue(s,k)),H=cfg.habits,hd=H.filter(h=>d.h[h.id]).length,L=[
    ['Morning reading',wd(k).r!=null||d.sleep!=null,wd(k).r!=null?`${wd(k).r}%`:'','ci'],['Training answered',!!d.tp||sess(k).length>0,'','ask'],['Water',wR(k)>=1,`${LT(d.water)} of ${LT(wGoal(k))} L`,'tank'],['Protein',(d.protein||0)>=cfg.set.protein,`${d.protein||0} of ${cfg.set.protein} g`,'food'],
    ...(S.length?[['Supplements',S.every(s=>took(k,s.id)),`${S.filter(s=>took(k,s.id)).length} of ${S.length}`,'sup']]:[]),['The one thing',!!(d.one&&d.one.d),d.one&&d.one.t?cutT(d.one.t,20):'','one'],...(H.length?[['Habits',hd===H.length,`${hd} of ${H.length}`,'hab']]:[]),['Added sugar answered',!!d.sg,'','sug'],['Mood',!!d.mood,d.mood?MO[d.mood-1][0]:'','mood'],['Day closed',!!d.rf,'','close']];
  return L.map(([n,ok,v,go])=>({n,ok,v,go}));
}
function nextUp(){
  const k=tK(),d=DY(k),m=logM(),[a,z]=wDay(),N=NP(),L=[],eve=upM(N.eve),add=(id,p,c,h,s,b)=>{if(!(nxS[k+id]>Date.now()))L.push({id,p,c,h,s,b})},D7=(weekStart(0),(today().getDay()-cfg.set.ws+7)%7);
  if(foDay())add('foc',99,COL.sun,'Your candle is burning',DY(foDay()).ft.t||'One task. Everything else waits.',[['Show it','foc']]);
  for(const e of trainOn(k)){if(d.done[e.key]||d.done['e:'+e.id])continue;const st=e.date===k?e.start:e.start+1440,i=st-m,du=e.dur||60,t=evT(e.title);
    if(i>0&&i<=120)add('pre'+e.id,95,COL.coral,`${e.title} in ${inTx(i)}`,`${fmtT(e.start)}. ${wd(k).r!=null&&wd(k).r<34?'Recovery is low, so warm up longer and keep it easy.':'Light carbs and water now. Pack your bag.'}`,[['Ready','later'],['Change it','askE']]);
    else if(i<=0&&i>-du)add('on'+e.id,94,COL.coral,`${e.title} is on`,'Everything else can wait.',t==='gym'?[['Open the gym log','gym'],['Done','evd',e.key,e.date]]:[['Done','evd',e.key,e.date]]);
    else if(i<=-du&&!sess(k).includes(t))add('aft'+e.id,88,COL.coral,`How was ${e.title.toLowerCase()}?`,'Log it, then get protein and water in.',[['Done','evd',e.key,e.date],...(t==='gym'?[['Log my sets','gym']]:[]),['Did not happen','evx']])}
  for(const e of eventsOn(k)){if(isTrain(e)||e.s||e.start==null||d.done[e.key])continue;const st=upM(e.start),i=st-m,du=e.dur||60;if(i>0&&i<=30)add('ev'+e.key,86,cc(e.title),`${e.title} in ${inTx(i)}`,`At ${fmtT(e.start)}.`,[['Got it','later']]);else if(i<=0&&i>-du-120)add('ev'+e.key,i>-du?61:59,cc(e.title),e.title,i>-du?`Now, until ${fmtT((e.start+du)%1440)}.`:`Planned for ${fmtT(e.start)}. Did it happen?`,[['Done','evd',e.key,e.date]])}
  if(wd(k).r==null&&!d.ci&&m<a+660&&(noBand()||m>a+150))add('ci',84,COL.lilac,'How did you wake up?',noBand()?'Three taps. It stands in for a recovery score.':'WHOOP has not scored the night yet. Three taps cover it.',[['Check in','ci']]);
  if(!d.tp&&!sess(k).length&&m<z-100)add('ask',80,COL.coral,'Training today?',wd(k).r!=null?`${wd(k).r>=67?'Recovery is high. A hard session fits.':wd(k).r>=34?'Train, but keep something back.':'Recovery is low. Light work or rest will pay off.'}`:'Then the reminder sets itself.',[['Handball','tr','handball'],['Gym','tr','gym'],['Rest day','rest']]);
  for(const s of MYS())if(s.m!=null&&!took(k,s.id)&&supDue(s,k)&&m>=upM(s.m)-15)add('sup'+s.id,74,COL.mint,`Take your ${s.n.toLowerCase()}`,s.d||'',[['Taken','sup',s.id]]);
  {const g=wGoal(k),v=d.water||0,left=g-v,hrs=(z-m)/60,now=Date.now(),wl=d.wl||[],lh=wl.filter(x=>now-x[0]<36e5).reduce((q,x)=>q+x[1],0),since=now-Math.max(0,...wl.map(x=>x[0])),bh=wPace()*g-v;
    if(left>0&&m>=a&&m<z+60&&lh<750&&since>15e5){if(left>hrs*3&&hrs<3)add('wat',50,COL.sky,'One glass before bed',`${LT(v)} of ${LT(g)} L. Too late to catch up safely.`,[['250 ml','w',250]]);else if(bh>=1||!v)add('wat',Math.round(62+wThirst()*26),COL.sky,bh>=2||!v?'Drink 500 ml':'Drink a glass',`${LT(v)} of ${LT(g)} L. ${LT(left)} L to go.`,[['500 ml','w',500],['250 ml','w',250]])}}
  if(isF()&&!foodOf(d).length&&m>=a+210)add('eat',70,COL.sun,'What have you eaten?','One line is enough.',[['Log food','ql','']]);
  if(isF()&&m<a+180&&![0,1,2].some(i=>DY(key(addD(today(),-i))).w>0))add('wgh',67,COL.mint,'Weigh in before you eat','Every third day keeps your calories honest.',[['Log weight','ql','weight ']]);
  if(!d.one&&m<z-300)add('one',65,COL.sun,'What is the one thing today?','If only this gets done, the day counts.',[['Set it','one']]);
  else if(d.one&&d.one.t&&!d.one.d&&m<z-30)add('oned',47,COL.sun,d.one.t,'The one thing today.',[['Done','oned'],['Focus 50 min','fo',50]]);
  {const p=cfg.set.protein-(d.protein||0);if(p>0&&m>=z-330&&m<z&&(d.protein||0)<cfg.set.protein*.85){const r=recent().map((q,i)=>({q,i,p:q.x.p||0})).filter(x=>x.p>=18).sort((x,y)=>Math.abs(x.p-p)-Math.abs(y.p-p))[0];add('pro',58,COL.coral,`${p} g of protein to go`,r?`${cutT(r.q.x.n,34)}, ${G1(r.q.x.g)} g, adds ${Math.round(r.p)} g.`:'One solid meal closes most of it.',[...(r?[['Ate that','re',r.i]]:[]),['Log food','ql','']])}}
  const rk=revK();if(rk&&!(cfg.wr||{})[rk]&&(D7===6?m>=eve-240:D7<2)&&Object.keys(days).some(q=>q<=rk))add('rev',D7===6?57:55,COL.sky,D7===6?'Close the week':'Last week is still open','Three minutes: what the week was, and the plan for the next.',[['Start','rev']]);
  if(m>=eve-60&&!d.sg)add('sug',56,COL.mint,'Any added sugar today?',sgRunY()>1?`${sgRunY()} clean days so far.`:'An honest answer, whichever it is.',[['None','sug',1],['I had some','sug',2]]);
  if(m>=eve-60){const H=cfg.habits.filter(h=>!d.h[h.id]&&!(nxS[k+'hab'+h.id]>Date.now()));if(H[0])add('hab'+H[0].id,54,COL.mint,H[0].name,`${H.length} habit${H.length>1?'s':''} left today.`,[['Done','hab',H[0].id]])}
  if(m>=eve-30&&!d.mood)add('mood',52,COL.sun,'How does today feel?','',MO.map((x,i)=>[x[0],'mood',i+1]));
  if(m>=eve&&!d.rf)add('close',45,COL.lilac,'Close the day','What went well, and tomorrow’s one thing.',[['Close it','close']]);
  if(m>a+240&&m<z-180){const P=PPL().filter(x=>since(x)!=null&&since(x)>x.e).sort((x,y)=>since(y)/y.e-since(x)/x.e)[0];if(P)add('ppl'+P.id,36,'#ff8fb8',`Call ${P.n}`,`${since(P)} days since you talked.`,[['Talked today','tk',P.id]])}
  const li=cfg.list.find(x=>!x.d&&!(nxS[k+'li'+x.id]>Date.now()));if(li&&m<z-60)add('li'+li.id,30,'#d0d5e4',li.t,'From your list.',[['Done','li',li.id],['Give it a time','lis',li.id]]);
  return L.sort((x,y)=>y.p-x.p);
}
const sgRunY=()=>{let n=0;for(let i=1;i<400;i++){if(DY(key(addD(today(),-i))).sg!==1)break;n++}return n};
function renderNext(){
  const el=$('#nxt'),L=nextUp(),x=L[0],E=essentials(),n=E.filter(e=>e.ok).length;el.classList.toggle('hide',!!sel);
  const nx=!x&&eventsOn(tK()).find(e=>e.start!=null&&upM(e.start)>logM()&&!DY(tK()).done[e.key]),id=x?x.id:'none',sig=JSON.stringify([x,nx&&nx.key,n,nxOpen,L.length]);nxA=x?x.b:[];if(el.dataset.s===sig)return;el.dataset.s=sig;
  el.style.setProperty('--c',x?x.c:COL.mint);
  el.innerHTML=`<div class="in1"><div class="k"><i></i>${x?'Next':'All clear'}${x&&x.b[0][1]!=='later'?'<button data-n="later">Later</button>':''}</div><b class="h">${esc(x?x.h:n===E.length?'The whole day is done':'Nothing needs you now')}</b>${x?(x.s?`<p class="s">${esc(x.s)}</p>`:''):`<p class="s">${nx?`${esc(nx.title)} at ${fmtT(nx.start)} is next.`:logM()>wDay()[1]-90?'Sleep is the best thing left.':'Enjoy it. This card wakes up when something is due.'}</p>`}${x?`<div class="bs">${x.b.map((b,i)=>`<button class="btn${i||x.b.length>3?'':' pri'}" data-n="${i}">${esc(b[0])}</button>`).join('')}</div>`:''}</div><button class="pr" data-n="all" aria-expanded="${nxOpen}"><u>${E.map(e=>`<i class="${e.ok?'on':''}"></i>`).join('')}</u>${n} of ${E.length}</button>${nxOpen?`<div class="nxl">${E.map(e=>`<button data-go="${e.go}" class="${e.ok?'on':''}"><i></i>${e.n}<span>${esc(e.v)}</span></button>`).join('')}</div>`:''}`;
  if(nxId&&nxId!==id){el.classList.remove('swp');void el.offsetWidth;el.classList.add('swp')}nxId=id;
}
const nxLater=(id,h=1.5)=>{const n=Date.now();for(const q in nxS)if(nxS[q]<n)delete nxS[q];nxS[tK()+id]=n+h*36e5;try{localStorage.setItem('planner2027.nx',JSON.stringify(nxS))}catch(e){}renderNext()};
const toEl=(v,s)=>{if(v!==view)go(v);setTimeout(()=>{const x=$(s);(x.closest('.panel')||x).scrollIntoView({block:'center',behavior:RM?'auto':'smooth'})},90)};
const NXG={ci:()=>ciDlg(),ask:()=>toEl('today','#ask'),tank:()=>toEl('today','#tank'),food:()=>openQL(''),sup:()=>toEl('today','#supT'),one:()=>DY(tK()).one?toEl('today','#oneP'):NX.one(),hab:()=>toEl('today','#habCard'),sug:()=>toEl('today','#sugT'),mood:()=>toEl('today','#moods'),close:()=>toEl('life','#rfl')};
const NX={
  later:()=>nxLater(nxId),ci:()=>ciDlg(),foc:()=>toEl('life','.cand'),gym:()=>{setBT('train');toEl('body','#gymP')},ql:t=>openQL(t),rev:()=>revDlg(),close:()=>toEl('life','#rfl'),askE:()=>{askK=null;askEd=true;renderAsk();toEl('today','#ask')},
  tr:t=>{const u=usual(t)[0];askK=null;askT=t;askEd=askAdd=false;renderAsk();toEl('today','#ask')},rest:()=>setRest(tK()),w:ml=>addWater(ml,tK()),sup:id=>takeSup(id,$('#nxt')),
  one:()=>askText('The one thing','If only this gets done today','',v=>{mutDay(tK(),d=>{d.one={t:v.slice(0,120),d:0}});renderOne();renderFocus()}),
  oned:()=>{mutDay(tK(),d=>{d.one.d=1;(d.lg=d.lg||{})['w.one']=1});elBurst($('#nxt'),Object.values(COL),60);plink(10);renderOne();renderLife()},
  fo:mn=>{if(foDay())return;mutDay(tK(),d=>{d.ft={s:Date.now(),m:mn,...(d.one&&!d.one.d?{t:d.one.t}:{})}});renderFocus();toEl('life','.cand')},
  evd:(kk,q)=>{const s=askSnap(tK()),e=findInst(kk,q);mutDay(tK(),d=>{d.done[kk]=1;if(e&&isTrain(e)){const t=evT(e.title);if(!sess(tK()).includes(t))d.train=[...d.train.filter(x=>x!=='rest'),t]}});elBurst($('#nxt'),[COL.coral,COL.ink],30);plink(8);buzz(18);renderAll();toast(`${e?e.title:'It'} is done`,s)},
  evx:()=>setRest(tK()),re:i=>{const q=recent()[i];if(q)putFood([{...clone(q.x),id:uid(),at:fAt(tK())}],`${q.x.n} added`,tK())},sug:v=>{setSug(v)},
  hab:id=>{const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.h[id]=1});elBurst($('#nxt'),[COL.mint,COL.ink],18);plink(6);renderHabits();dayChanged();toast('One more done',s)},
  mood:v=>{const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.mood=v});plink(v*2);elBurst($('#nxt'),MO[v-1][1],20);renderMood();toast(`Today feels ${MO[v-1][0].toLowerCase()}`,s)},
  tk:id=>{const s=snapshot(['cfg','d'+tK()]);mutCfg(c=>{c.ppl.find(x=>x.id===id).l=tK()});mutDay(tK(),d=>{(d.lg=d.lg||{})['p.talk']=1});renderLife();toast('Close again',s)},
  li:id=>{const s=snapshot(['cfg']);mutCfg(c=>{const x=c.list.find(y=>y.id===id);if(x)x.d=1});elBurst($('#nxt'),COL.mint,16);plink(6);renderList();toast('Done',s)},lis:id=>{const i=cfg.list.find(x=>x.id===id);if(i)openEditor({isNew:true,title:i.t,...slotNow(),dur:60,fromList:i.id})}
};
$('#nxt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const n=b.dataset.n;if(b.dataset.go){NXG[b.dataset.go]();return}if(n==='all'){nxOpen=!nxOpen;plink(3);renderNext();return}if(n==='later'){plink(1);nxLater(nxId);return}const a=nxA[+n];if(a){buzz(10);NX[a[1]](a[2],a[3]);nxSoon()}});

/* ---------- morning check-in: a readiness number that needs no band ---------- */
DLG('ciD',`<h3>How did you wake up?</h3><div class="stp"><button type="button" class="ico" data-h="-.5" aria-label="Less sleep">−</button><div style="text-align:center"><div class="num" id="ciH"></div><div class="sub">asleep</div></div><button type="button" class="ico" data-h=".5" aria-label="More sleep">+</button></div><div><div class="sub" style="font-weight:600;margin-bottom:8px">How rested?</div><div class="q5" id="ciQ"></div></div><div><div class="sub" style="font-weight:600;margin-bottom:8px">And your body?</div><div class="q5" id="ciB"></div></div><div class="sub" id="ciS"></div><div class="dfoot"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri" id="ciO">Save</button></div>`);
let ciV={h:7.5,q:0,b:0};
/* sleep against need, how rested, how the body feels; a pulse or HRV from Apple Health moves it by at most 15 */
function ciScore({h,q,b},k=tK()){const need=avg(x=>x.s&&x.s.n)||8,w=W.d[k]||{},rh=avg(x=>x.rh,k),hv=avg(x=>x.h,k);let v=40*Math.min(1,h/need)**1.6+30*(q-1)/4+30*(b-1)/4;if(w.rh!=null&&rh)v+=clamp((rh-w.rh)*2,-8,8);if(w.h!=null&&hv)v+=clamp((w.h-hv)/hv*40,-7,7);return Math.round(clamp(v,4,98))}
function ciDraw(){$('#ciH').textContent=ciV.h.toFixed(1)+'h';const B=(id,L,v)=>$(id).innerHTML=L.map((t,i)=>`<button type="button" data-i="${i+1}" class="${v===i+1?'on':''}" aria-pressed="${v===i+1}">${t}</button>`).join('');B('#ciQ',['Not at all','A little','Okay','Well','Fully'],ciV.q);B('#ciB',['Hurting','Sore','Heavy','Fine','Fresh'],ciV.b);const ok=ciV.q&&ciV.b;$('#ciO').disabled=!ok;$('#ciS').textContent=ok?`About ${ciScore(ciV)}% ready. This is an estimate from what you tapped, not a WHOOP score.`:'Two taps and the core has a number for today.'}
function ciDlg(){const d=DY(tK()),c=d.ci,s=wd(tK()).s;ciV=c?{h:c.h,q:c.q,b:c.b}:{h:(s&&s.h)??d.sleep??7.5,q:0,b:0};ciDraw();$('#ciD').showModal()}
$('#ciD').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.h){ciV.h=clamp(Math.round((ciV.h+ +b.dataset.h)*2)/2,0,14);plink(4)}else if(b.dataset.i){ciV[b.parentElement.id==='ciQ'?'q':'b']=+b.dataset.i;plink(+b.dataset.i*2)}else if(b.dataset.x!=null)return closeDlg($('#ciD'));else return;ciDraw()});
$('#ciD form').addEventListener('submit',e=>{e.preventDefault();if(!ciV.q||!ciV.b)return;const k=tK(),s=snapshot(['d'+k]);mutDay(k,d=>{d.ci={...ciV,r:ciScore(ciV)};if(!(W.d[k]&&W.d[k].s))d.sleep=ciV.h});closeDlg($('#ciD'));midNow.key='';ripple(0,0);plink(8);renderAll();toast(`About ${DY(k).ci.r}% ready today`,s)});

/* ---------- the week, closed and planned in four short steps ---------- */
const wkK=o=>key(weekStart(o)),revOff=()=>(today().getDay()-cfg.set.ws+7)%7<3?-1:0,revK=()=>wkK(revOff());
function wkStat(off){
  const K=Array.from({length:7},(_,i)=>key(addD(weekStart(off),i))).filter(k=>k<=tK()),v=f=>{const a=K.map(f).filter(x=>x!=null);return a.length?mean(a):null},c=f=>K.filter(f).length;
  return{K,n:K.length,tr:K.reduce((a,k)=>a+sess(k).length,0),r:v(k=>wd(k).r),s:v(k=>sleepFor(k).v),w:c(k=>wR(k)>=1),sg:c(k=>DY(k).sg===1),p:v(k=>DY(k).protein||null),h:cfg.habits.length?v(k=>days[k]?cfg.habits.filter(h=>DY(k).h[h.id]).length/cfg.habits.length*100:null):null,fo:K.reduce((a,k)=>a+(DY(k).fo||0),0)/60,m:v(k=>DY(k).mood||null)};
}
const RVM=[['tr','Sessions','',0,x=>`of ${cfg.set.train}`],['r','Recovery','%',0],['s','Sleep a night','h',1],['w','Full water days','',0,x=>`of ${x.n}`],['sg','Days without sugar','',0,x=>`of ${x.n}`],['p','Protein a day','g',0],['h','Habits done','%',0],['m','Mood, out of 5','',1]];
const FIDX=[['w',x=>x.w/x.n,'Drink a full 4 litres on six days'],['s',x=>x.s==null?1:x.s/7.6,'In bed 45 minutes earlier'],['sg',x=>x.sg/x.n,'No added sugar, all seven days'],['p',x=>x.p==null?.5:x.p/cfg.set.protein,'Protein at every meal'],['tr',x=>x.tr/cfg.set.train,'Every planned session, even a short one'],['h',x=>x.h==null?1:x.h/100,'One habit first, the others after'],['fo',x=>x.fo/6,'One hour of focus before anything else'],['m',x=>x.m==null?1:x.m/4.2,'One evening with people I like']];
DLG('rvD','<div class="rvp" id="rvP"></div><h3 id="rvH"></h3><div id="rvB" style="display:grid;gap:14px"></div><div class="dfoot"><div class="l"><button type="button" class="btn ghost" id="rvX">Not now</button></div><button type="button" class="btn" id="rvBk">Back</button><button class="btn pri" id="rvN">Next</button></div>');
let rv=null;
function revDlg(){const o=revOff(),old=(cfg.wr||{})[wkK(o)]||{},nw=o+1,F=((cfg.wf||{})[wkK(nw)]||[]).map(x=>x.t);rv={i:0,o,nw,w:old.w||'',x:old.x||'',f:F,pl:{}};for(let i=0;i<7;i++){const k=key(addD(weekStart(nw),i));if(k<tK())continue;const t=trainOn(k)[0],r=(DY(k).tp||{}).a===0;rv.pl[k]=t?{t:evT(t.title),m:t.start,had:1}:r?{t:'rest',had:1}:{t:''}}rvDraw();$('#rvD').showModal()}
function rvDraw(){
  const S=wkStat(rv.o),P=wkStat(rv.o-1),B=$('#rvB');$('#rvP').innerHTML=[0,1,2,3].map(i=>`<i class="${i<=rv.i?'on':''}"></i>`).join('');$('#rvBk').classList.toggle('hide',!rv.i);$('#rvX').classList.toggle('hide',!!rv.i);$('#rvN').textContent=rv.i===3?'Finish':'Next';
  $('#rvH').textContent=[rv.o?'Last week':'This week','What it taught you','Three things for next week','When do you train?'][rv.i];
  if(rv.i===0)B.innerHTML=`<div class="rvg">${RVM.map(([k,n,u,dc,of])=>{const v=S[k],p=P[k],per=['w','sg','tr'].includes(k)&&S.n<7,df=v!=null&&p!=null&&!per&&P.K.some(q=>days[q]||W.d[q])?v-p:null,sm=df!=null&&Math.abs(df)<(dc?.15:1);return`<div><div class="num">${v==null?'–':v.toFixed(dc)}<small>${u} ${of?of(S):''}</small></div><span>${n}${df==null?'':sm?'<br>same as before':`<br><b style="color:${df>0?COL.mint:COL.sun}">${df>0?'up':'down'} ${Math.abs(df).toFixed(dc)}</b>`}</span></div>`}).join('')}</div>`;
  else if(rv.i===1){const G=S.K.flatMap(k=>(DY(k).good||[]).map(t=>String(t))),fw=(cfg.wf||{})[wkK(rv.o)]||[];B.innerHTML=`${fw.length?`<div>${fw.map((f,i)=>`<div class="gst${f.d?' on':''}"><button type="button" class="tick${f.d?' on':''}" data-w="${i}" aria-pressed="${!!f.d}" aria-label="Kept: ${esc(f.t)}"><i></i></button><span class="tx">${esc(f.t)}</span></div>`).join('')}</div>`:''}${G.length?`<div class="sub">In the jar this week: ${esc(G.slice(-4).join('. '))}.</div>`:''}<label>What worked?<input class="in" id="rvW" maxlength="200" autocomplete="off" value="${esc(rv.w)}"></label><label>What got in the way?<input class="in" id="rvY" maxlength="200" autocomplete="off" value="${esc(rv.x)}"></label>`}
  else if(rv.i===2){const sug=FIDX.map(([k,f,t])=>[f(S),t]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(t=>!rv.f.includes(t)).slice(0,4);B.innerHTML=`<div>${rv.f.map((t,i)=>`<div class="gst"><span class="tx" style="font-weight:600">${esc(t)}</span><button type="button" class="ico" data-fd="${i}" aria-label="Remove">×</button></div>`).join('')||'<div class="sub">Pick up to three. The first ones come from your weakest numbers.</div>'}</div>${rv.f.length<3?`<div class="chips">${sug.map(t=>`<button type="button" class="chip ex" data-fa="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="addrow" style="margin:0"><input class="in" id="rvF" maxlength="120" autocomplete="off" placeholder="Or your own" aria-label="Your own focus"><button type="button" class="btn" data-fo>Add</button></div>`:''}`}
  else B.innerHTML=`<div class="rvd">${Object.entries(rv.pl).map(([k,x])=>`<div><span>${DN[pk(k).getDay()]} ${pk(k).getDate()}</span><select class="in" data-k="${k}" aria-label="Training on ${esc(fmtDate(k))}">${[['','Not sure yet'],['handball','Handball'],['gym','Gym'],['cardio','Cardio'],['rest','Rest']].map(([v,t])=>`<option value="${v}"${v===x.t?' selected':''}>${t}</option>`).join('')}</select>${x.t&&x.t!=='rest'?`<input class="in" type="time" data-m="${k}" aria-label="Time" value="${TM(((x.m??usual(x.t)[0]??1200)+1440)%1440)}">`:''}</div>`).join('')}</div><div class="sub">You still get asked each morning, already filled in.</div>`;
}
const rvKeep=()=>{if(rv.i===1){rv.w=$('#rvW').value.trim();rv.x=$('#rvY').value.trim()}if(rv.i===2&&$('#rvF')&&$('#rvF').value.trim()&&rv.f.length<3)rv.f.push($('#rvF').value.trim())};
$('#rvB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.w!=null){rvKeep();mutCfg(c=>{const f=c.wf[wkK(rv.o)][+d.w];f.d=f.d?0:1})}else if(d.fd!=null)rv.f.splice(+d.fd,1);else if(d.fa!=null){if(rv.f.length<3)rv.f.push(d.fa)}else if(d.fo!=null)rvKeep();else return;plink(5);rvDraw()});
$('#rvB').addEventListener('change',e=>{const t=e.target;if(t.dataset.k){const x=rv.pl[t.dataset.k];x.t=t.value;x.ch=1;x.m=x.t&&x.t!=='rest'?x.m??usual(x.t)[0]??1200:x.m;rvDraw()}else if(t.dataset.m){const m=hm('T'+t.value);if(m!=null){rv.pl[t.dataset.m].m=m;rv.pl[t.dataset.m].ch=1}}});
$('#rvX').addEventListener('click',()=>closeDlg($('#rvD')));$('#rvBk').addEventListener('click',()=>{rvKeep();rv.i--;rvDraw()});
$('#rvD form').addEventListener('submit',e=>{e.preventDefault();rvKeep();if(rv.i===2&&document.activeElement===$('#rvF')){rvDraw();if($('#rvF'))return}if(rv.i<3){rv.i++;plink(rv.i*2+2);rvDraw();return}
  const ks=Object.keys(rv.pl),s=snapshot(['cfg',...ks.map(k=>'d'+k),'d'+nextK(ks[ks.length-1]||tK())]);
  for(const k of ks){const x=rv.pl[k];if(!x.ch)continue;clearTrain(k);if(!x.t){mutDay(k,d=>{delete d.tp});continue}if(x.t==='rest'){mutDay(k,d=>{d.tp={a:0}});continue}mutDay(evK(k,x.m),d=>{d.ev.push({id:uid(),title:TN[x.t],start:x.m,dur:x.t==='handball'?90:x.t==='gym'?75:45,tr:1})});mutDay(k,d=>{delete d.tp})}
  mutCfg(c=>{c.wr={...(c.wr||{}),[wkK(rv.o)]:{w:rv.w,x:rv.x,at:Date.now()}};const old=(c.wf||{})[wkK(rv.nw)]||[];c.wf={...(c.wf||{}),[wkK(rv.nw)]:rv.f.map(t=>({t:t.slice(0,120),d:(old.find(x=>x.t===t)||{}).d||0}))};for(const q of['wr','wf'])for(const k of Object.keys(c[q]).sort().slice(0,-80))delete c[q][k]});
  closeDlg($('#rvD'));elBurst($('#fab'),Object.values(COL),70);plink(10);buzz([20,60,30]);renderAll();toast('Week closed. The next one is planned.',s)});
function renderWeekF(){
  const k=wkK(weekOff),F=(cfg.wf||{})[k]||[],R=(cfg.wr||{})[k],el=$('#wkF');el.innerHTML=`<div class="ph"><h3>${F.length?'What this week is about':'Review and plan'}</h3><button class="btn sm${(cfg.wr||{})[revK()]?' ghost':' pri'}" data-rv>${(cfg.wr||{})[revK()]?'Open the review':'Review the week'}</button></div>${F.map((f,i)=>`<div class="gst${f.d?' on':''}"><button class="tick${f.d?' on':''}" data-i="${i}" aria-pressed="${!!f.d}" aria-label="Kept: ${esc(f.t)}"><i></i></button><span class="tx">${esc(f.t)}</span></div>`).join('')||'<div class="sub">Four short steps: the numbers, what they taught you, three things to focus on, and when you train.</div>'}${R&&(R.w||R.x)?`<div class="sub" style="margin-top:10px">${R.w?`Worked: ${esc(R.w)}. `:''}${R.x?`In the way: ${esc(R.x)}.`:''}</div>`:''}`;
}
$('#wkF').addEventListener('click',e=>{if(e.target.closest('[data-rv]')){revDlg();return}const b=e.target.closest('[data-i]');if(b){const k=wkK(weekOff),on=!cfg.wf[k][+b.dataset.i].d;mutCfg(c=>{c.wf[k][+b.dataset.i].d=on?1:0});if(on){elBurst(b,[COL.sky,COL.ink],20);plink(8)}renderWeekF()}});

/* ---------- Apple Health, posted by a Shortcut to the server: fills only what WHOOP left empty ---------- */
let HL={t:0,d:{}};
function foldHealth(){
  const K=Object.keys(HL.d).sort(),hv=k=>{const a=pk(k);for(let i=0;i<31;i++){const w=W.d[key(addD(a,-i))];if(w&&w.h!=null&&!(w.hs&&w.hs.h))return false}return true};
  for(const k of K){const x=HL.d[k],c={...(W.d[k]||{})},hs={...(c.hs||{})},set=(f,v)=>{if(v!=null&&(c[f]==null||hs[f])){c[f]=v;hs[f]=1}};set('sp',x.st);set('rh',x.rh);/* Apple and WHOOP measure HRV differently, so they are never mixed inside a month */if(x.hv!=null&&hv(k))set('h',x.hv);if(x.sl!=null)set('s',{h:x.sl});if(Object.keys(hs).length)W.d[k]={...c,hs}}
}
const healthKg=()=>{if(!ready||!window.SITE)return;const k=tK(),x=HL.d[k];if(x&&x.w>0&&!(DY(k).w>0))mutDay(k,d=>{d.w=x.w})};
