
/* ---------- your body ---------- */
const DAYS14=()=>Array.from({length:14},(_,i)=>key(addD(today(),i-13)));
let tm='r';
const TR=[['r','Recovery',COL.mint,x=>x.r,'%',0],['h','HRV',COL.sky,x=>x.h,' ms',0],['rh','Resting heart',COL.coral,x=>x.rh,' bpm',0],['s','Sleep',COL.lilac,x=>x.s&&x.s.h,'h',1],['x','Strain',COL.sun,x=>x.x,'',1]];
const STG=[['d','Deep','#6d55e8'],['m','REM','#a48fff'],['l','Light','#d8ceff'],['a','Awake','#ff9a7f']];
function renderNights(){
  const sv=$('#niC'),Wd=Math.round(sv.getBoundingClientRect().width)||500,Hh=270,K=DAYS14(),S=K.map(k=>wd(k).s).map(s=>s&&s.b!=null?s:null),ok=S.filter(Boolean),k0=viewK();
  sv.setAttribute('viewBox',`0 0 ${Wd} ${Hh}`);
  if(!ok.length){sv.innerHTML=`<text x="0" y="24">Your nights show up here once WHOOP has synced.</text>`;$('#niT').textContent='Nights';$('#niS').textContent='';$('#niD').innerHTML='';return}
  const lo=Math.floor((Math.min(...ok.map(s=>s.b))-20)/120)*120,hi=Math.ceil((Math.max(...ok.map(s=>s.w))+20)/120)*120,l=52,t=8,bh=Hh-36,X=i=>l+(i+.5)*(Wd-l)/14,Y=m=>t+(m-lo)/(hi-lo)*(bh-t),bw=Math.min(24,(Wd-l)/14*.62);
  let s='';for(let m=lo;m<=hi;m+=120)s+=`<line x1="${l}" x2="${Wd}" y1="${Y(m)}" y2="${Y(m)}" stroke="#fff" opacity=".07"/><text x="0" y="${Y(m)+4}">${fmtT((m+1440)%1440)}</text>`;
  const ab=ok.reduce((a,b)=>a+b.b,0)/ok.length;s+=`<line x1="${l}" x2="${Wd}" y1="${Y(ab)}" y2="${Y(ab)}" stroke="${COL.lilac}" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  K.forEach((k,i)=>{const q=S[i],on=k===k0,d=pk(k);if(q){const y0=Y(q.b),y1=Y(q.w),tot=(q.d||0)+(q.m||0)+(q.l||0)+(q.a||0)||1;let y=y0;s+=`<clipPath id="nc${i}"><rect x="${X(i)-bw/2}" y="${y0}" width="${bw}" height="${y1-y0}" rx="${bw/2}"/></clipPath><g clip-path="url(#nc${i})" opacity="${on?1:.7}">${STG.map(([g,,c])=>{const hh=(q[g]||0)/tot*(y1-y0),r=`<rect x="${X(i)-bw/2}" y="${y}" width="${bw}" height="${hh+.6}" fill="${c}"/>`;y+=hh;return r}).join('')}</g>`;if(on)s+=`<rect x="${X(i)-bw/2-4}" y="${y0-4}" width="${bw+8}" height="${y1-y0+8}" rx="${bw/2+4}" fill="none" stroke="#fff" stroke-width="2"/>`}
    s+=`<text x="${X(i)}" y="${Hh-6}" text-anchor="middle" style="${on?'fill:#fff;font-weight:700':''}">${d.getDate()}</text><rect data-k="${k}" x="${X(i)-(Wd-l)/28}" y="0" width="${(Wd-l)/14}" height="${Hh}" fill="transparent" style="cursor:pointer"/>`});
  sv.innerHTML=s;
  const mm=m=>fmtT(((Math.round(m)%1440)+1440)%1440),q=wd(k0).s;$('#niT').textContent=`Bedtime averages ${mm(ab)}`;$('#niS').textContent=`from ${mm(Math.min(...ok.map(x=>x.b)))} to ${mm(Math.max(...ok.map(x=>x.b)))}`;
  $('#niD').innerHTML=q?STG.map(([g,n,c])=>`<div style="--c:${c}"><b>${q[g]!=null?q[g].toFixed(1)+'h':'–'}</b>${n}</div>`).join('')+`<div style="grid-column:1/-1;border:0;padding:2px 0 0">${esc(fmtDate(k0))}: ${q.b!=null?`${mm(q.b)} to ${mm(q.w)}, `:''}${q.h.toFixed(1)}h asleep${q.p!=null?`, sleep score ${Math.round(q.p)}%`:''}.</div>`:`<div style="grid-column:1/-1;border:0;padding:0" class="row"><span style="flex:1">No WHOOP sleep for ${esc(fmtDate(k0))}. ${DY(k0).sleep!=null?`You logged ${DY(k0).sleep}h.`:'Log it by hand:'}</span><button class="ico" data-sl="-.5" aria-label="Less sleep">−</button><button class="ico" data-sl=".5" aria-label="More sleep">+</button></div>`;
}
$('#niC').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){plink(3);setSel(b.dataset.k)}});
$('#niD').addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(!b)return;const k=viewK();mutDay(k,d=>{d.sleep=clamp((d.sleep??7)+(+b.dataset.sl),0,16)});renderHero();renderBody();renderNums()});
let trPts=[];
function renderTrend(){
  const[id,n,col,f,u,dc]=TR.find(x=>x[0]===tm),sv=$('#trC'),Wd=Math.round(sv.getBoundingClientRect().width)||500,Hh=270,K=Array.from({length:30},(_,i)=>key(addD(today(),i-29)));sv.setAttribute('viewBox',`0 0 ${Wd} ${Hh}`);
  $('#trSeg').innerHTML=TR.map(t=>`<button data-m="${t[0]}" class="${t[0]===tm?'on':''}" aria-pressed="${t[0]===tm}">${t[1]}</button>`).join('');
  const V=K.map((k,i)=>({k,i,v:f(wd(k))})).filter(p=>p.v!=null);trPts=[];
  if(V.length<2){sv.innerHTML='<text x="0" y="24">Not enough readings yet.</text>';$('#trV').textContent='–';$('#trT').textContent='';return}
  const lo=Math.min(...V.map(p=>p.v)),hi=Math.max(...V.map(p=>p.v)),sp=(hi-lo)||1,b=Hh-34,X=i=>8+i/29*(Wd-16),Y=v=>18+(1-(v-lo+sp*.08)/(sp*1.16))*(b-30);trPts=V.map(p=>({...p,x:X(p.i),y:Y(p.v)}));
  let d='';trPts.forEach((p,i)=>{if(!i){d=`M${p.x} ${p.y}`;return}const a=trPts[i-1],m=(a.x+p.x)/2;d+=`C${m} ${a.y},${m} ${p.y},${p.x} ${p.y}`});
  const av=V.reduce((a,p)=>a+p.v,0)/V.length,cur=trPts.find(p=>p.k===viewK())||null,L=trPts[trPts.length-1];
  let s=`<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".38"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${d}L${L.x} ${b}L${trPts[0].x} ${b}Z" fill="url(#tg)"/><line x1="0" x2="${Wd}" y1="${Y(av)}" y2="${Y(av)}" stroke="#fff" opacity=".3" stroke-dasharray="2 6" stroke-linecap="round" stroke-width="2"/><path d="${d}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  s+=trPts.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="${id==='r'?rc(p.v):col}"/>`).join('');
  for(const i of[0,10,19,29]){const q=pk(K[i]);s+=`<text x="${X(i)}" y="${Hh-6}" text-anchor="${i===0?'start':i===29?'end':'middle'}">${q.getDate()} ${MN[q.getMonth()]}</text>`}
  if(cur)s+=`<line x1="${cur.x}" x2="${cur.x}" y1="6" y2="${b}" stroke="#fff" opacity=".5" stroke-width="2"/><circle cx="${cur.x}" cy="${cur.y}" r="13" fill="${col}" opacity=".25"/><circle cx="${cur.x}" cy="${cur.y}" r="7" fill="#fff"/>`;
  sv.innerHTML=s;const c=cur||L,df=c.v-av;$('#trV').textContent=c.v.toFixed(dc)+u;$('#trT').textContent=`${fmtDate(c.k)}, ${Math.abs(df)<(dc?.1:1)?'right on':`${Math.abs(df).toFixed(dc)} ${df>0?'above':'below'}`} your 30 day average of ${av.toFixed(dc)}`;
}
$('#trSeg').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){tm=b.dataset.m;plink(TR.findIndex(x=>x[0]===tm)*2);renderTrend()}});
let trD=false;const trPick=e=>{if(!trPts.length)return;const x=e.clientX-$('#trC').getBoundingClientRect().left,p=trPts.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);if(p.k!==viewK()){plink(clamp(Math.round((p.v-Math.min(...trPts.map(q=>q.v)))/(Math.max(...trPts.map(q=>q.v))-Math.min(...trPts.map(q=>q.v))||1)*10),0,10),'triangle',.05,.18);setSel(p.k)}};
$('#trC').addEventListener('pointerdown',e=>{trD=true;try{$('#trC').setPointerCapture(e.pointerId)}catch(_){}trPick(e)});$('#trC').addEventListener('pointermove',e=>{if(trD)trPick(e)});for(const n of['pointerup','pointercancel'])$('#trC').addEventListener(n,()=>trD=false);
$('#vit').innerHTML=[['vHeart','Resting heart'],['vLung','Breathing, asleep'],['vOx','Blood oxygen'],['vTemp','Skin temperature']].map(([i,n])=>`<div><canvas id="${i}" aria-hidden="true"></canvas><div class="num" id="${i}V">–</div><div class="sub" style="margin-top:6px">${n}<br><span id="${i}S"></span></div></div>`).join('');
const ecg=p=>{const g=(m,s,a)=>a*Math.exp(-((p-m)**2)/(2*s*s));return g(.18,.025,.13)-g(.285,.008,.14)+g(.31,.011,1)-g(.337,.01,.26)+g(.52,.045,.24)};
scene($('#vHeart'),s=>{const{c,w,h}=s,hr=(wd(viewK()).rh||60)/60,span=2.6;c.lineWidth=2.6;c.lineJoin='round';const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,122,89,0)');g.addColorStop(1,COL.coral);c.strokeStyle=g;c.beginPath();let y=0;for(let x=0;x<=w-8;x+=1.5){const ph=(((orb.hb-(w-8-x)/w*span*hr)%1)+1)%1;y=h*.72-ecg(ph)*h*.6;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(w-8,y,4,0,7);c.fill()});
scene($('#vLung'),s=>{const{c,w,h}=s,b=(Math.sin(orb.ph*6.2832)+1)/2;for(let i=0;i<9;i++){const q=(Math.sin(orb.ph*6.2832-i*.32)+1)/2,ww=(w-8*6)/9,hh=8+q*(h-12)*(1-Math.abs(i-4)*.13);c.fillStyle=COL.lilac;c.globalAlpha=.45+.55*q;c.beginPath();c.roundRect(i*(ww+6),(h-hh)/2,ww,hh,Math.min(ww/2,9));c.fill()}c.globalAlpha=1});
scene($('#vOx'),s=>{const{c,w,h}=s,o=wd(viewK()).o,n=Math.floor(w/15),f=o!=null?clamp((o-85)/15,0,1):0;for(let i=0;i<n;i++)for(let j=0;j<3;j++){const on=(i+.5)/n<=f;c.fillStyle=on?COL.sky:'rgba(255,255,255,.2)';c.beginPath();c.arc(i*15+7,h/2+(j-1)*16+(RM?0:Math.sin(T*2+i*.55+j)*1.8),on?5:3.5,0,7);c.fill()}});
scene($('#vTemp'),s=>{const{c,w,h}=s,t=wd(viewK()).t,a=avg(x=>x.t),y=h/2,df=t!=null&&a!=null?clamp((t-a)/1.5,-1,1):0;c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.roundRect(0,y-6,w,12,6);c.fill();c.fillStyle='rgba(255,255,255,.4)';c.fillRect(w/2-1,y-13,2,26);if(t!=null){const x=w/2+df*(w/2-14);c.fillStyle=COL.sun;c.globalAlpha=.25;c.beginPath();c.arc(x,y,17+(RM?0:Math.sin(T*2)*2),0,7);c.fill();c.globalAlpha=1;c.beginPath();c.arc(x,y,10,0,7);c.fill()}});
const ZC=['#59627e',COL.sky,COL.mint,COL.sun,'#ff9f5a','#ff5f6d'];
function renderBody(){
  renderMetrics();
  const k=viewK(),w=wd(k),v=(id,val,u,dc,f,un)=>{$('#'+id+'V').innerHTML=val!=null?`${val.toFixed(dc)}<small>${u}</small>`:'–';const a=avg(f,k);$('#'+id+'S').textContent=val!=null&&a!=null?(Math.abs(val-a)<(dc?.15:1)?'same as usual':`${Math.abs(val-a).toFixed(dc)}${un} ${val>a?'above':'below'} usual`):''};
  v('vHeart',w.rh,'bpm',0,x=>x.rh,'');v('vLung',w.s&&w.s.rr,'a minute',1,x=>x.s&&x.s.rr,'');v('vOx',w.o,'%',1,x=>x.o,'%');v('vTemp',w.t,'°C',1,x=>x.t,'°');
  const R=Object.keys(W.d).filter(q=>W.d[q].r!=null).sort().slice(-7),g=R.filter(q=>W.d[q].r>=67).length;
  $('#bodySay').textContent=R.length>2?`${g} of your last ${R.length} recoveries were in the green.`:'Recovery, sleep and strain from WHOOP.';
  renderNights();renderTrend();
  const L=Object.keys(W.wo).sort().reverse().flatMap(q=>W.wo[q].map(o=>({...o,k:q}))).sort((a,b)=>a.k===b.k?(b.a||0)-(a.a||0):a.k<b.k?1:-1).slice(0,7);
  $('#woL').innerHTML=L.length?L.map(o=>{const z=o.z||[],t=z.reduce((a,b)=>a+b,0);return`<div class="wo"><div><b>${esc(wType(o.n)==='other'?TN.other:cap(o.n))}</b><span class="sub">${esc(fmtDate(o.k))}${o.a!=null?', '+fmtT(o.a%1440):''}, ${o.m} min${o.mh?`, peak ${Math.round(o.mh)} bpm`:''}</span></div>${t?`<div class="z" role="img" aria-label="Minutes in each heart zone: ${z.join(', ')}">${z.map((m,i)=>m?`<i style="--c:${ZC[i]};flex:${m}" title="Zone ${i}: ${m} min"></i>`:'').join('')}</div>`:'<div></div>'}<div class="num">${o.x!=null?o.x.toFixed(1):'–'}</div></div>`}).join('')+`<div class="zk" style="margin-top:10px">${['Resting','Zone 1','Zone 2','Zone 3','Zone 4','Zone 5'].map((n,i)=>`<span><i style="--c:${ZC[i]}"></i>${n}</span>`).join('')}<span style="margin-left:auto">Number on the right is strain</span></div>`:'<div class="empty">No workouts from WHOOP yet.</div>';
}
new ResizeObserver(()=>{renderNights();renderTrend();renderWeight()}).observe($('#bodyG'));

/* ---------- good news, mood and the jar ---------- */
const lastK=n=>Array.from({length:n},(_,i)=>key(addD(today(),-i)));
const pick=(n,f)=>lastK(n).map(k=>({k,v:f(k)})).filter(x=>x.v!=null);
const mean=a=>a.length?a.reduce((x,y)=>x+(y.v??y),0)/a.length:null;
const isStr=n=>/weight|lift|strength|functional|powerl|gym/i.test(n);
const workN=n=>lastK(n).flatMap(k=>(W.wo[k]||[]).map(o=>({...o,k})));
/* WHOOP's own guide numbers for the things behind WHOOP Age */
function drivers(){
  const F=cfg.set.sex==='f',ks=Object.keys(W.d).sort(),span=ks.length?clamp(daysBetween(pk(ks[0]),today())+1,1,30):0,wk=v=>v/span*7,wo=workN(30),z=(a,b)=>wo.reduce((s,o)=>s+(o.z||[]).slice(a,b+1).reduce((x,y)=>x+y,0),0);
  if(span<7)return[];
  const sl=mean(pick(30,k=>wd(k).s&&wd(k).s.h)),co=mean(pick(30,k=>wd(k).s&&wd(k).s.c)),rh=mean(pick(30,k=>wd(k).rh)),st=mean(pick(30,k=>wd(k).sp)),mx=Math.max(W.b&&W.b.hr||0,...Object.values(W.wo).flat().map(o=>o.mh||0)),vo=mx&&rh?15.3*mx/rh:null;
  return[['Sleep',sl,'h',7,1,1,COL.lilac,'aim for 7 to 9 hours'],['Sleep rhythm',co,'%',70,0,1,COL.lilac,'same hours each night, 70% or more'],['Easy cardio',wk(z(1,3)),' min',70,0,1,COL.mint,'zones 1 to 3, 70 to 100 minutes a week'],['Hard cardio',wk(z(4,5)),' min',7,0,1,COL.coral,'zones 4 and 5, 7 to 10 minutes a week'],['Strength',wk(wo.filter(o=>isStr(o.n)).reduce((s,o)=>s+o.m,0)),' min',40,0,1,COL.sun,'40 minutes a week or more'],['Fitness, VO2 max',vo,'',F?38:44,0,1,COL.sky,'estimated from your heart rates'],['Resting heart',rh,' bpm',F?64:60,0,-1,COL.coral,`${F?64:60} or lower`],['Steps',st,'',8000,0,1,COL.sky,'8,000 a day']].filter(d=>d[1]!=null&&isFinite(d[1])).map(([n,v,u,t,dc,dir,c,why])=>({n,v,u,t,dc,dir,c,why,ok:dir>0?v>=t-.05:v<=t+.5,r:dir>0?v/t:t/v}));
}
function goodNews(){
  const L=[],k0=tK(),w=wd(k0),D=drivers(),ok=D.filter(d=>d.ok).length;
  const best=(f,hi,n,txt,u,c)=>{const v=f(w);if(v==null)return;let i=1;while(i<60){const q=f(wd(key(addD(today(),-i))));if(q!=null&&(hi?q>=v:q<=v))break;i++}const seen=pick(60,k=>f(wd(k))).length;if(i>=n&&seen>=n)L.push([i*3,`${Math.round(v)}${u}`,txt,i>=60||i>=seen?'Best on record here':`Best in ${i-1} days`,c])};
  best(x=>x.r,true,5,'Recovery on top','%',COL.mint);best(x=>x.h,true,5,'HRV is up','',COL.sky);best(x=>x.rh,false,5,'Heart is calm','',COL.coral);
  if(D.length)L.push([10+ok*3,`${ok}/${D.length}`,'WHOOP Age habits on target',D.find(d=>!d.ok)?`Next one to win: ${D.find(d=>!d.ok).n.toLowerCase()}`:'Every one of them',COL.mint]);
  const s=w.s;if(s&&s.d!=null&&s.m!=null&&s.h){const p=Math.round((s.d+s.m)/s.h*100);if(p>=38)L.push([p/2.4,p+'%','Deep and REM last night','That is the repair part of sleep',COL.lilac])}if(s&&s.n&&s.h>=s.n)L.push([15,`+${(s.h-s.n).toFixed(1)}h`,'Slept more than you needed','Money in the bank',COL.lilac]);
  const g=pick(7,k=>wd(k).r),gn=g.filter(x=>x.v>=67).length;if(g.length>4&&gn>=4)L.push([14+gn,`${gn}/${g.length}`,'Green recoveries this week','More good days than not',COL.mint]);
  const wo=workN(30).filter(o=>wType(o.n)),h=wo.reduce((a,o)=>a+o.m,0)/60;if(h>=6)L.push([9+h/3,Math.round(h)+'h','Trained in the last 30 days',`${wo.length} sessions in the legs`,COL.coral]);
  for(const x of cfg.streaks){const n=x.start?daysBetween(pk(x.start),today()):0;if(n>=3)L.push([12+n,String(n),x.name,n>(x.best||0)&&x.best?'Your longest yet':'Days and counting',COL.sun])}
  const ws=weekSess().length;if(ws>=cfg.set.train)L.push([40,`${ws}/${cfg.set.train}`,'Weekly goal is won','Anything more is extra',COL.coral]);
  return L.sort((a,b)=>b[0]-a[0]).slice(0,3);
}
function renderNews(){const L=goodNews();$('#news').classList.toggle('hide',!L.length);$('#news').innerHTML=L.map(([,v,t,s,c])=>`<div class="panel nw" style="--c:${c}"><div class="num">${esc(v)}</div><b>${esc(t)}</b><span>${esc(s)}</span></div>`).join('')}
const MO=[['Rough','#8fa0ff','M10 25q8-7 16 0'],['Low','#8fc4ff','M11 24q7-3 14 0'],['Okay','#ffd98a','M11 23h14'],['Good','#8be8c2','M10 21q8 7 16 0'],['Great','#ffa07f','M9 20q9 12 18 0z']];
function renderMood(){
  const d=DY(tK());$('#moods').innerHTML=MO.map(([n,c,p],i)=>`<button class="mood${d.mood===i+1?' on':''}" data-i="${i+1}" aria-pressed="${d.mood===i+1}" style="--c:${c}"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="15.5"/><path d="M13 14v.6M23 14v.6"/><path d="${p}"/></svg>${n}</button>`).join('');
  $('#mweek').innerHTML=lastK(14).reverse().map(k=>{const m=DY(k).mood;return`<i title="${esc(fmtDate(k))}${m?': '+MO[m-1][0]:''}"${m?` style="--c:${MO[m-1][1]}"`:''}></i>`}).join('');
  if(!$('#goodN').dataset.keep)$('#goodN').textContent=d.mood&&d.mood<=2?'Thanks for being honest about it. Two slow minutes with the core can help, and so can telling someone.':d.mood>=4?'Love that. Put the reason in the jar, so a slower day can borrow it.':'';
  const n=allGood().length;$('#jarS').textContent=n?`${n} inside. Tap to pull one out`:'Empty for now';
}
$('#moods').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;delete $('#goodN').dataset.keep;mutDay(tK(),d=>{d.mood=d.mood===i?0:i});if(i>=4)elBurst(b,MO[i-1][1],20);plink(i*2);buzz(14);renderMood()});
const allGood=()=>Object.keys(days).sort().flatMap(k=>(Array.isArray(days[k].good)?days[k].good:[]).map((t,i)=>({t:String(t),k,i,m:days[k].mood||4})));
$('#goodF').addEventListener('submit',e=>{e.preventDefault();const v=$('#goodI').value.trim();if(!v)return;mutDay(tK(),d=>{(d.good=Array.isArray(d.good)?d.good:[]).push(v.slice(0,160))});$('#goodI').value='';$('#goodN').dataset.keep=1;$('#goodN').textContent='Kept. It is in the jar now.';plink(7);buzz(20);renderMood()});
const MC=['#ff9a7f','#ffd98a','#8be8c2','#8fd3ff','#c0adff'],jarB=[];let jarN=-1,jarShake=0,jarHot=null;
scene($('#cJar'),(s,dt)=>{
  const{c,w,h}=s,G=allGood(),n=Math.min(70,G.length),jw=Math.min(w*.62,250),x0=(w-jw)/2,x1=x0+jw,top=86,bot=h-26,nk=jw*.13,R=clamp(Math.sqrt(jw*(bot-top)*.5/Math.max(n,16)/3.14),9,19);
  while(jarB.length>n)jarB.pop();while(jarB.length<n){const i=jarB.length;jarB.push({x:w/2+(Math.random()-.5)*jw*.4,y:jarN<0?bot-20-Math.random()*(bot-top)*.6:top-30-i%4*20,vx:0,vy:0,c:MC[i%5]})}jarN=n;
  const st=RM?1:3,d=RM?0:dt/st;jarShake=Math.max(0,jarShake-dt*1.8);const ox=RM?0:Math.sin(T*38)*jarShake*7;
  for(let q=0;q<st;q++){for(const b of jarB){b.vy+=1500*d;b.vx+=(Math.random()-.5)*jarShake*5200*d;b.vy-=Math.random()*jarShake*4200*d;b.vx*=.996;b.x+=b.vx*d;b.y+=b.vy*d;if(b.y>bot-R){b.y=bot-R;b.vy*=-.32;b.vx*=.9}const l=b.y<top+26?x0+nk:x0,r=b.y<top+26?x1-nk:x1;if(b.x<l+R){b.x=l+R;b.vx*=-.4}if(b.x>r-R){b.x=r-R;b.vx*=-.4}}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=jarB[i],b=jarB[j],dx=b.x-a.x,dy=b.y-a.y,m=dx*dx+dy*dy;if(m<4*R*R&&m>.01){const l=Math.sqrt(m),p=(2*R-l)/2,ux=dx/l,uy=dy/l;a.x-=ux*p;a.y-=uy*p;b.x+=ux*p;b.y+=uy*p;const v=(b.vx-a.vx)*ux+(b.vy-a.vy)*uy;if(v<0){a.vx+=v*ux*.6;a.vy+=v*uy*.6;b.vx-=v*ux*.6;b.vy-=v*uy*.6}}}}
  c.save();c.translate(ox,0);
  jarB.forEach((b,i)=>{const g=c.createRadialGradient(b.x-R*.35,b.y-R*.4,R*.1,b.x,b.y,R);g.addColorStop(0,'#fff');g.addColorStop(.35,b.c);g.addColorStop(1,b.c+'b0');c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,R*(i===jarHot?1.15:1),0,7);c.fill();if(i===jarHot){c.strokeStyle='#fff';c.lineWidth=3;c.stroke()}});
  const P=()=>{c.beginPath();c.moveTo(x0+nk,top-12);c.lineTo(x0+nk,top+8);c.quadraticCurveTo(x0,top+18,x0,top+46);c.lineTo(x0,bot-22);c.quadraticCurveTo(x0,bot+3,x0+24,bot+3);c.lineTo(x1-24,bot+3);c.quadraticCurveTo(x1,bot+3,x1,bot-22);c.lineTo(x1,top+46);c.quadraticCurveTo(x1,top+18,x1-nk,top+8);c.lineTo(x1-nk,top-12)};
  P();const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(.13,'rgba(255,255,255,.05)');g.addColorStop(.8,'rgba(255,255,255,.02)');g.addColorStop(1,'rgba(255,255,255,.2)');c.fillStyle=g;c.fill();P();c.strokeStyle='rgba(255,255,255,.62)';c.lineWidth=2.5;c.stroke();
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x0+15,top+58);c.lineTo(x0+15,top+58+(bot-top)*.36);c.stroke();c.fillStyle='rgba(255,255,255,.24)';c.beginPath();c.roundRect(x0+nk-7,top-20,jw-2*nk+14,11,6);c.fill();c.restore();
});
$('#jar').addEventListener('click',()=>{const G=allGood();jarShake=1;buzz([10,40,20]);if(!G.length){$('#goodI').focus();return}let i=Math.floor(Math.random()*G.length);if(G.length>1&&i===jarHot)i=(i+1)%G.length;jarHot=Math.min(i,69);const g=G[i];plink(clamp(i%10,0,10),'triangle');$('#goodN').dataset.keep=1;$('#goodN').textContent=`“${g.t}” ${g.k===tK()?'Today':fmtDate(g.k)}.`});

/* ---------- WHOOP Age: WHOOP never shares this number, so it is typed in once a week ---------- */
const realAge=()=>{if(!isD(cfg.birth))return null;return(today()-pk(cfg.birth))/864e5/365.2425};
const sunday=()=>key(addD(today(),-today().getDay()));
let ageOpen=false;
function renderAge(){
  const A=(cfg.wa||[]).slice().sort((a,b)=>a.k<b.k?-1:1),l=A[A.length-1],ra=realAge(),due=!l||l.k<sunday();
  const F=ageOpen||!l;$('#ageF').classList.toggle('hide',!F);$('#ageEd').classList.toggle('hide',!l);$('#ageEd').textContent=ageOpen?'Close':'Update';if(cfg.birth&&!$('#agD').value)$('#agD').value=cfg.birth;
  if(!l){$('#ageB').innerHTML='<p style="margin:0;font-size:17px;line-height:1.45">Open the WHOOP app, then Health, then Healthspan, and copy the two numbers here. They change on Sundays.</p><p class="sub" style="margin:8px 0 0">WHOOP keeps this number inside its own app. What drives it is measured live on this page.</p>';return}
  const df=ra!=null?ra-l.a:null,p=l.p,an=v=>Math.PI*(1-(clamp(v,-1,3)+1)/4),q=(v,r)=>[100+Math.cos(an(v))*r,96-Math.sin(an(v))*r].map(x=>x.toFixed(1)).join(' '),seg=(a,b,c)=>`<path d="M${q(a,78)}A78 78 0 0 1 ${q(b,78)}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`;
  $('#ageB').innerHTML=`<div class="age"><div><div class="big">${l.a.toFixed(1)}</div></div>${p!=null?`<svg class="gau" viewBox="0 0 200 118" role="img" aria-label="Pace of Aging ${p}">${seg(-1,.6,COL.mint)}${seg(.85,1.3,COL.sun)}${seg(1.55,3,COL.coral)}<path d="M100 96L${q(p,58)}" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="96" r="8" fill="#fff"/></svg>`:'<div></div>'}<p style="font-weight:600;font-size:18px;color:${df==null?'inherit':df>=0?COL.mint:COL.sun}">${df==null?'Add your birthday to compare':Math.abs(df)<.1?'Right at your real age':`${Math.abs(df).toFixed(1)} years ${df>0?'younger':'older'} than you are`}</p>${p!=null?`<p class="sub" style="text-align:right">Pace ${p.toFixed(1)}x, ${p<.9?'aging slower':p<=1.1?'aging in step':'aging faster'}</p>`:'<p></p>'}</div>`+(A.length>1?`<p class="sub" style="margin-top:14px">${(()=>{const b=A[0],x=l.a-b.a;return Math.abs(x)<.05?`Holding steady since ${fmtDate(b.k)}`:`${Math.abs(x).toFixed(1)} years ${x<0?'younger':'older'} since ${fmtDate(b.k)}`})()}</p>`:'')+(due&&!ageOpen?'<p class="sub" style="margin-top:14px">New numbers came out on Sunday. Update when you have a second.</p>':'');
}
$('#ageEd').addEventListener('click',()=>{ageOpen=!ageOpen;renderAge();if(ageOpen)$('#agA').focus()});
$('#ageF').addEventListener('submit',e=>{e.preventDefault();const a=parseFloat($('#agA').value),p=parseFloat($('#agP').value),b=$('#agD').value;if(!isFinite(a)&&!isD(b)){$('#agA').focus();return}const s=snapshot(['cfg']);mutCfg(c=>{if(isD(b)&&b<tK())c.birth=b;if(isFinite(a)&&a>=10&&a<=110){c.wa=(c.wa||[]).filter(x=>x.k<sunday());c.wa.push({k:tK(),a:Math.round(a*10)/10,...(isFinite(p)?{p:clamp(p,-1,3)}:{})})}});$('#agA').value=$('#agP').value='';ageOpen=false;renderAge();const ra=realAge(),l=(cfg.wa||[]).slice(-1)[0];if(l&&ra>l.a){elBurst($('#ageB'),[COL.mint,COL.ink],44);plink(10)}toast('Saved',s)});
function renderDrivers(){
  const D=drivers(),ok=D.filter(d=>d.ok).length;$('#drvT').textContent=D.length?`What moves it: ${ok} of ${D.length} on target`:'What moves it';
  $('#drv').innerHTML=D.length?D.map(d=>`<div class="dr" title="${esc(d.why)}"><span><b>${d.n}</b></span><span class="tube" style="--c:${d.ok?COL.mint:COL.sun}" role="img" aria-label="${esc(d.why)}"><i style="width:${clamp(d.r*66.6,4,100)}%"></i><u></u></span><span class="v">${d.dc?d.v.toFixed(d.dc):Math.round(d.v).toLocaleString('en')}${d.u}</span></div>`).join('')+`<p class="sub" style="margin:4px 0 0">The white line is WHOOP’s guide number. ${(()=>{const b=D.filter(d=>!d.ok).sort((a,b)=>a.r-b.r)[0];return b?`Biggest win left: ${b.n.toLowerCase()}, ${b.why}.`:'You are past all of them.'})()} Cardio and strength are minutes a week.</p>`:'<div class="empty">Needs a week of WHOOP readings.</div>';
}

/* ---------- sleep bank, load, what lifts recovery ---------- */
function renderBank(){
  const L=lastK(7).reverse().map(k=>{const s=wd(k).s;return{k,d:s&&s.n!=null?s.h-s.n:null}}),v=L.filter(x=>x.d!=null),sum=v.reduce((a,x)=>a+x.d,0),mx=Math.max(1.5,...v.map(x=>Math.abs(x.d)));
  $('#bkT').textContent=v.length?(sum>=-.5?'Sleep bank is full':`Sleep bank is ${Math.abs(sum).toFixed(1)}h short`):'Sleep bank';
  $('#bank').innerHTML=L.map(x=>`<div>${x.d==null?'<i style="--c:rgba(255,255,255,.15);height:4px" class="up"></i>':x.d>=0?`<i class="up" style="--c:${COL.mint};height:${Math.max(6,x.d/mx*100)}%" title="+${x.d.toFixed(1)}h"></i>`:`<i class="dn" style="--c:${COL.lilac};height:${Math.max(6,-x.d/mx*100)}%" title="${x.d.toFixed(1)}h"></i>`}<span>${DN[pk(x.k).getDay()].slice(0,2)}</span></div>`).join('');
  const N=pick(14,k=>wd(k).s&&wd(k).s.b!=null?wd(k).s:null).map(x=>x.v);if(N.length<4){$('#bkS').textContent=v.length?'Up is more than you needed, down is less.':'Shows up once WHOOP has a few nights.';return}
  const B=N.map(s=>s.b),m=mean(B),sd=Math.sqrt(mean(B.map(b=>(b-m)**2))),wk=mean(N.map(s=>s.w)),nd=mean(N.map(s=>s.n).filter(x=>x!=null))||8.5,ef=mean(N.map(s=>s.e).filter(x=>x!=null))||95,t=x=>fmtT(((Math.round(x/5)*5)%1440+1440)%1440);
  $('#bkS').textContent=`Up is more than you needed, down is less. You usually wake at ${t(wk)}, so lights out by ${t(wk-nd*60/(ef/100))} covers a full night. Bedtime drifts by about ${Math.round(sd)} minutes.`;
}
function renderLoad(){
  const a=pick(7,k=>k===tK()?null:wd(k).x),b=pick(29,k=>k===tK()?null:wd(k).x),s=$('#ldG');if(a.length<4||b.length<14){s.innerHTML='';$('#ldT').textContent='Training load';$('#ldS').textContent='Needs two weeks of strain.';return}
  const r=mean(a)/mean(b),v=clamp(r,.4,1.8),an=x=>Math.PI*(1-(x-.4)/1.4),q=(x,R)=>[160+Math.cos(an(x))*R,150-Math.sin(an(x))*R].map(n=>n.toFixed(1)).join(' '),sg=(x,y,c)=>`<path d="M${q(x,122)}A122 122 0 0 1 ${q(y,122)}" fill="none" stroke="${c}" stroke-width="20" stroke-linecap="round"/>`;
  $('#ldT').textContent=r<.8?'You are easing off':r<=1.3?'Load is in the sweet spot':'Load is climbing fast';
  s.innerHTML=sg(.4,.72,COL.sky)+sg(.86,1.24,COL.mint)+sg(1.38,1.8,COL.coral)+`<circle cx="${q(v,122).split(' ')[0]}" cy="${q(v,122).split(' ')[1]}" r="15" fill="#fff"/><text x="160" y="138" text-anchor="middle" style="font:500 40px var(--big);fill:var(--ink);letter-spacing:-.05em">${mean(a).toFixed(1)}</text><text x="160" y="164" text-anchor="middle" style="font-size:15px;fill:var(--mute)">strain a day this week</text>`;
  $('#ldS').textContent=`Your month averages ${mean(b).toFixed(1)}. ${r<.8?'A lighter week than usual. Good for repair, or room to add.':r<=1.3?'Close to what your body is used to.':'Well above your usual. Guard your sleep.'}`;
}
function renderMoves(){
  const K=lastK(60).filter(k=>wd(k).r!=null),prev=k=>key(addD(pk(k),-1)),med=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]},bm=med(K.map(k=>wd(k).s&&wd(k).s.b).filter(x=>x!=null)),t=x=>fmtT(((Math.round(x/15)*15)%1440+1440)%1440);
  const T3=[['Taking it easy the day before',k=>{const x=wd(prev(k)).x;return x==null?null:x<10},'After an easy day','After strain 10 or more'],['A full night',k=>{const s=wd(k).s;return s&&s.h!=null?s.h>=8:null},'8 hours or more','Under 8 hours'],[`Asleep before ${bm!=null?t(bm):''}`,k=>{const s=wd(k).s;return s&&s.b!=null&&bm!=null?s.b<bm:null},'Earlier half','Later half'],['A steady rhythm',k=>{const s=wd(k).s;return s&&s.c!=null?s.c>=70:null},'Rhythm 70% or more','Below 70%'],['Two breathing minutes',k=>days[prev(k)]?(days[prev(k)].br||0)>=1:null,'Breathed the day before','Did not']];
  const R=T3.map(([n,f,a,b])=>{const y=K.filter(k=>f(k)===true).map(k=>wd(k).r),z=K.filter(k=>f(k)===false).map(k=>wd(k).r);return y.length>=5&&z.length>=5?{n,a,b,y:mean(y),z:mean(z),ny:y.length,nz:z.length,d:mean(y)-mean(z)}:null}).filter(Boolean).sort((a,b)=>b.d-a.d).slice(0,3);
  $('#mvN').textContent=R.length?`${K.length} mornings`:'';
  $('#mv').innerHTML=R.length?R.map(r=>`<div class="m"><p>${esc(r.n)}</p><span style="font-weight:700;color:${r.d>=4?COL.mint:r.d<=-4?COL.sun:'var(--mute)'}">${Math.abs(r.d)<4?'little change':`${r.d>0?'+':'−'}${Math.abs(Math.round(r.d))} points`}</span><div class="bb"><div>${esc(r.a)}<i style="--c:${COL.mint};width:${clamp(r.y,18,100)}%">${Math.round(r.y)}%</i></div><div>${esc(r.b)}<i style="--c:#c3cbe6;width:${clamp(r.z,18,100)}%">${Math.round(r.z)}%</i></div></div></div>`).join('')+'<p class="sub" style="margin:0">Average recovery the next morning. A pattern in your days, not proof of a cause.</p>':'<div class="empty">Needs about two weeks of readings.</div>';
}

/* ---------- weight, court, bests ---------- */
function renderWeight(){
  const P=Object.keys(days).filter(k=>days[k].w>0).sort().slice(-60).map(k=>({k,v:days[k].w})),s=$('#wtC'),w=Math.round(s.getBoundingClientRect().width)||500,h=150;s.setAttribute('viewBox',`0 0 ${w} ${h}`);
  if(!P.length){$('#wtS').textContent='';s.innerHTML='<text x="0" y="22">Log it once or twice a week. The trend matters, single days do not.</text>';return}
  const l=P[P.length-1],f=P[0];$('#wtS').textContent=P.length>1?`${Math.abs(l.v-f.v).toFixed(1)} kg ${l.v<=f.v?'down':'up'} since ${fmtDate(f.k)}`:fmtDate(l.k);
  const lo=Math.min(...P.map(p=>p.v))-.6,hi=Math.max(...P.map(p=>p.v))+.6,t0=+pk(f.k),t1=Math.max(+pk(l.k),t0+864e5),X=k=>P.length<2?w/2:14+(pk(k)-t0)/(t1-t0)*(w-28),Y=v=>28+(hi-v)/(hi-lo)*(h-58);let e=P[0].v,d='';P.forEach((p,i)=>{e=i?e*.65+p.v*.35:p.v;d+=`${i?'L':'M'}${X(p.k)} ${Y(e)}`});
  s.innerHTML=`<path d="${d}" fill="none" stroke="${COL.sun}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${P.map(p=>`<circle cx="${X(p.k)}" cy="${Y(p.v)}" r="4" fill="#fff" opacity=".6"/>`).join('')}<circle cx="${X(l.k)}" cy="${Y(l.v)}" r="7" fill="#fff"/><text x="${clamp(X(l.k),40,w-40)}" y="${Y(l.v)+(P.length>1&&P[P.length-2].v>=l.v?28:-15)}" text-anchor="middle" style="font-weight:700;fill:#fff;font-size:16px">${l.v.toFixed(1)} kg</text>`;
}
$('#wtF').addEventListener('submit',e=>{e.preventDefault();const v=parseFloat($('#wtI').value);if(!(v>=30&&v<=250))return;const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.w=Math.round(v*10)/10});$('#wtI').value='';renderWeight();plink(5);toast('Weight logged',s)});
function renderCourt(){
  const wo=workN(30).filter(o=>wType(o.n)),hb=wo.filter(o=>wType(o.n)==='handball'),A=hb.length>=3?hb:wo,H=a=>(a.reduce((s,o)=>s+o.m,0)/60),kc=pick(30,k=>k===tK()?null:wd(k).kj).map(x=>x.v/4.184);
  $('#ctT').textContent=hb.length>=3?'Last 30 days on court and in the gym':'Last 30 days of training';
  const q=[[A.length,'',hb.length>=3?'handball sessions':'sessions'],[H(A).toFixed(1),'h',hb.length>=3?'on court':'training'],[wo.reduce((s,o)=>s+(o.z?(o.z[4]||0)+(o.z[5]||0):0),0),'min','in the hardest zones'],[Math.max(0,...wo.map(o=>o.mh||0))||'–','bpm','peak heart rate'],[wo.length-A.length,'','other sessions'],[wo.length?(wo.reduce((s,o)=>s+(o.x||0),0)/wo.length).toFixed(1):'–','','average session strain'],[kc.length?Math.round(mean(kc)).toLocaleString('en'):'–','kcal','burned on a typical day'],[wo.some(o=>o.kj)?Math.round(wo.reduce((s,o)=>s+(o.kj||0),0)/4.184).toLocaleString('en'):'–','kcal','burned in sessions']];
  $('#court').innerHTML=q.map(([v,u,l])=>`<div><div class="num">${v}<small>${u}</small></div><div class="sub" style="margin-top:5px">${l}</div></div>`).join('');
}
function renderRecs(){
  const D=Object.entries(W.d).map(([k,v])=>({k,...v})),B=(f,hi=true)=>D.filter(x=>f(x)!=null).reduce((a,x)=>!a||(hi?f(x)>f(a):f(x)<f(a))?x:a,null),wo=Object.entries(W.wo).flatMap(([k,L])=>L.map(o=>({...o,k}))).filter(o=>wType(o.n));
  let run=0,br=null;for(const k of Object.keys(W.d).filter(k=>W.d[k].r!=null).sort()){run=W.d[k].r>=67?run+1:0;if(run&&(!br||run>=br.n))br={k,n:run}}
  const lw=wo.reduce((a,o)=>!a||o.m>a.m?o:a,null),L=[['Recovery',B(x=>x.r),x=>x.r+'%',COL.mint],['HRV',B(x=>x.h),x=>Math.round(x.h)+' ms',COL.sky],['Resting heart',B(x=>x.rh,false),x=>x.rh+' bpm',COL.coral],['Longest sleep',B(x=>x.s&&x.s.h),x=>x.s.h.toFixed(1)+'h',COL.lilac],['Biggest day',B(x=>x.x),x=>x.x.toFixed(1),COL.sun],['Green streak',br,x=>x.n+(x.n===1?' day':' days'),COL.mint],['Longest session',lw,x=>x.m+' min',COL.coral],['Deepest sleep',B(x=>x.s&&x.s.d),x=>x.s.d.toFixed(1)+'h',COL.lilac]].filter(x=>x[1]);
  $('#recs').innerHTML=L.map(([n,x,f,c])=>`<button class="rcd" data-k="${x.k}" style="--c:${c}">${daysBetween(pk(x.k),today())<=3?'<em>New</em>':''}<div class="num">${f(x)}</div><b>${n}</b><span>${fmtDate(x.k)}</span></button>`).join('')||'<div class="empty">Fills up with your best days.</div>';
}
$('#recs').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){setSel(b.dataset.k);scrollTo({top:0,behavior:RM?'auto':'smooth'})}});
const shiftDay=n=>{const k=key(addD(pk(viewK()),n));if(k<=tK()){plink(4+n);setSel(k)}};$('#dPrev').addEventListener('click',()=>shiftDay(-1));$('#dNext').addEventListener('click',()=>shiftDay(1));$('#dayB').addEventListener('click',()=>setSel(tK()));
function renderMetrics(){renderAge();renderDrivers();renderBank();renderLoad();renderMoves();renderWeight();renderCourt();renderRecs();const k=viewK();$('#dayB').textContent=k===tK()?'Today':fmtDate(k);$('#dNext').disabled=k===tK();$('#dNext').style.opacity=k===tK()?.35:1}

/* ---------- the daily question: training today, and when ---------- */
const TRX=/\b(gym|handball|training|practice|weights?|lift(ing)?|workout|cardio|run(ning)?|swim(ming)?|football|padel|cycling)\b/i,isTrain=e=>!!e.tr||TRX.test(e.title||'');
/* same defaults as the server's reminders.js */
const NDEF={on:{morn:1,ask:1,pre:1,post:1,water:1,prot:1,bed:1,eve:1,evt:1,win:1,week:1,age:1,load:1,stale:1,ppl:1,life:1,foc:1,sup:1,gard:1,sug:1,food:1,wgh:1,ci:1,swh:1},wev:90,ask:600,lead:60,evt:10,prot:1200,eve:1350,q0:60,q1:480};
const NP=()=>{const n=cfg.n||{};return{...NDEF,...n,on:{...NDEF.on,...(n.on||{})}}};
let askK=null,askT=null,askEd=false,askAdd=false;
const nextK=k=>key(addD(pk(k),1)),evK=(k,m)=>m<cfg.set.roll*60?nextK(k):k;
/* a session after midnight belongs to the evening before */
const trainOn=k=>[...eventsOn(k).filter(e=>e.start!=null&&e.start>=cfg.set.roll*60),...eventsOn(nextK(k)).filter(e=>e.start!=null&&e.start<cfg.set.roll*60)].filter(e=>isTrain(e)&&!e.s);
const alertsOn=()=>!!(window.SITE&&SITE.live&&SITE.live());
function usual(t){const c={},hit=(m,w)=>{if(m==null)return;const q=((Math.round(m/30)*30)%1440+1440)%1440;c[q]=(c[q]||0)+w};for(const k of lastK(60)){for(const e of DY(k).ev)if(e.tr&&e.title===TN[t])hit(e.start,3);for(const o of W.wo[k]||[]){const y=wType(o.n);if(y===t)hit(o.a,2);else if(y==='other')hit(o.a,1)}}return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>+x[0]).sort((a,b)=>(a<360?a+1440:a)-(b<360?b+1440:b))}
function clearTrain(k){for(const q of[k,nextK(k)]){const mine=e=>isTrain(e)&&e.start!=null&&(q===k?e.start>=cfg.set.roll*60:e.start<cfg.set.roll*60);if(DY(q).ev.some(mine))mutDay(q,d=>{d.ev=d.ev.filter(e=>!mine(e))});if(cfg.rec.some(r=>occurs(r,q)&&mine(r)))mutCfg(c=>{for(const r of c.rec)if(occurs(r,q)&&mine(r))(r.skip=r.skip||[]).push(q)})}}
const askSnap=k=>snapshot(['cfg','d'+k,'d'+nextK(k)]);
function setTrain(k,t,m){
  const s=askSnap(k),q=evK(k,m);if(!askAdd)clearTrain(k);mutDay(q,d=>{d.ev.push({id:uid(),title:TN[t],start:m,dur:t==='handball'?90:t==='gym'?75:45,tr:1})});mutDay(k,d=>{d.tp={a:1};d.train=d.train.filter(x=>x!=='rest')});
  askT=null;askEd=askAdd=false;buzz(20);plink(8);elBurst($('#ask'),[COL.coral,COL.ink],24);renderAll();toast(`${TN[t]} at ${fmtT(m)} is on your plan`,s);
}
function setRest(k){const s=askSnap(k);clearTrain(k);mutDay(k,d=>{d.tp={a:0};d.train=['rest']});askT=null;askEd=askAdd=false;plink(3);renderAll();toast('Rest day it is',s)}
function renderAsk(){
  const el=$('#ask');
  const k0=tK(),k=askK&&askK>k0?askK:k0,tm=k!==k0,dn=tm?'tomorrow':'today',d=DY(k),L=trainOn(k),N=NP(),did=tm?[]:sess(k).filter(t=>whoopHas(k,t)||t==='other'),ta=!tm&&realM()>=cfg.set.roll*60&&realM()>1020||(!tm&&realM()<cfg.set.roll*60),tmb=ta&&!DY(nextK(k0)).tp?'<button class="btn sm" data-a="tm">Set tomorrow</button>':tm?'<button class="btn sm ghost" data-a="td">Back to today</button>':'';
  const sig=askT?k+askT:'';if(sig&&el.dataset.s===sig)return;/* never redraw under a time being typed */el.dataset.s=sig;
  if(askT){
    const u=usual(askT),t0=u[0]??1200;
    el.innerHTML=`<h3>What time is ${esc(TN[askT].toLowerCase())}${tm?' tomorrow':''}?</h3><div class="askt">${u.map(m=>`<button class="btn" data-m="${m}">${fmtT(m)}</button>`).join('')}<form id="askF"><label for="askI" class="vh">Time</label><input class="in" id="askI" type="time" required value="${pad(Math.floor(t0/60))}:${pad(t0%60)}"><button class="btn pri">Set</button></form><button class="btn ghost" data-a="back">Back</button></div>`;return;
  }
  if(!askEd&&(d.tp||did.length)){
    if(d.tp&&d.tp.a===0)el.innerHTML=`<div class="askl"><div><b>Rest day ${dn}</b><span>No training reminders.</span></div>${tmb}<button class="btn sm" data-a="ed">Change</button></div>`;
    else el.innerHTML=`<div class="askl"><div>${L.map(e=>{const r=((e.start-N.lead)%1440+1440)%1440,past=!tm&&(e.date===key(new Date())?e.start<realM():e.date<key(new Date()));return`<b>${esc(e.title)} at ${fmtT(e.start)}${tm?' tomorrow':''}</b><span>${past?'Started':alertsOn()&&N.on.pre?`Reminder at ${fmtT(r)}`:'On your plan'}</span>`}).join('')||`<b>${esc((did.length?did.map(t=>TN[t]):['Training']).join(' and '))} done today</b><span>Logged by WHOOP</span>`}</div>${window.SITE&&!alertsOn()&&!demo?'<button class="btn sm pri" data-a="nt">Turn on reminders</button>':''}${tmb}<button class="btn sm" data-a="add">Add another</button>${L.length?'<button class="btn sm ghost" data-a="ed">Change</button>':''}</div>`;
    return;
  }
  const s=!askAdd&&L[0];
  el.innerHTML=`<h3>${askAdd?`Another session ${dn}?`:`Training ${dn}?`}</h3><p>${alertsOn()?`You get a reminder ${N.lead===60?'an hour':fmtDur(N.lead)} before.`:window.SITE?'Pick one, then the time.':'To get reminded, answer in the Planner app. This copy inside Claude cannot send notifications.'}</p><div class="askb">${s?`<button class="pri" data-a="same">Yes, ${esc(s.title)} at ${fmtT(s.start)}</button>`:''}${['handball','gym','cardio'].map(t=>`<button data-t="${t}">${TN[t]}</button>`).join('')}<button data-a="${askEd||askAdd?'x':'rest'}">${askEd||askAdd?'Cancel':'Rest day'}</button></div>${askEd?'<div class="askt"><button class="btn ghost" data-a="rest">Make it a rest day</button></div>':''}${tm&&!askEd&&!askAdd?`<div class="askt">${tmb}</div>`:''}`;
}
$('#ask').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.type==='submit'&&b.closest('form'))return;const k=askK&&askK>tK()?askK:tK(),a=b.dataset.a;if(document.activeElement)document.activeElement.blur();plink(4);
  if(b.dataset.t)askT=b.dataset.t;else if(b.dataset.m!=null){setTrain(k,askT,+b.dataset.m);return}
  else if(a==='rest'){setRest(k);return}else if(a==='same'){const s=trainOn(k)[0],t=/handball/i.test(s.title)?'handball':/gym|weight|lift/i.test(s.title)?'gym':null;if(t)setTrain(k,t,s.start);else{const q=askSnap(k);mutDay(k,d=>{d.tp={a:1}});renderAll();toast('Confirmed',q)}return}
  else if(a==='ed')askEd=true;else if(a==='add')askAdd=askEd=true;else if(a==='x')askEd=askAdd=false;else if(a==='back')askT=null;else if(a==='tm'){askK=nextK(tK());askEd=askAdd=false}else if(a==='td')askK=null;else if(a==='nt'){SITE.alerts();return}
  renderAsk();
});
$('#ask').addEventListener('submit',e=>{e.preventDefault();const m=hm('T'+$('#askI').value);if(m==null)return;$('#askI').blur();setTrain(askK&&askK>tK()?askK:tK(),askT,m)});
/* what a tapped notification opens */
function deep(h){
  const m=/^#go=([a-z]+)$/.exec(h||'');if(!m)return false;const w=m[1],to={ask:['today','#ask'],water:['today','#tank'],protein:['today','#cBar'],train:['today','#trChips'],habits:['today','#habCard'],week:['week'],life:['life'],add:['today'],review:['week'],ci:['today'],garden:['garden'],craving:['sugar'],gym:['body','#gymP'],people:['life','.orbt'],focus:['life','.cand'],close:['life','#rfl'],one:['today','#oneP'],supp:['today','#supT'],food:['food','#fdAdd'],weigh:['food','#fwF'],sipa:['today','#tank'],sipb:['today','#tank'],sugar:['sugar'],clean:['sugar'],sweet:['sugar'],shelf:['body','#cSup'],body:['body'],today:['today'],rest:['today','#ask'],alerts:['today']}[w];try{history.replaceState(null,'','#'+(to?to[0]:'today'))}catch(e){}if(!to)return true;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());go(to[0],false);if(w==='gym')setBT('train');if(w==='shelf')setBT('supp');if(w==='add')openQL();if(w==='craving')cvOpen();if(w==='review'&&Object.keys(days).length)revDlg();if(w==='ci'&&!DY(tK()).ci)ciDlg();if(w==='ask'||w==='rest'){askK=null;askT=null;askEd=askAdd=false;renderAsk()}if(w==='rest'&&!DY(tK()).tp)setRest(tK());if(w==='sipa'||w==='sipb')addWater(w==='sipa'?250:500,tK());if(w==='clean'&&DY(tK()).sg!==1)setSug(1);if(w==='sweet')setSug(2);if(w==='alerts'&&window.SITE)SITE.alerts();
  if(to[1]==='#ask')$('#ask').classList.add('open');if(to[1])unfold(to[1]);if(to[1])setTimeout(()=>{const x=$(to[1]).closest('.panel')||$(to[1]);if(x.classList.contains('hide'))return;x.scrollIntoView({block:'center',behavior:RM?'auto':'smooth'});if(w==='ask'){x.classList.remove('pulse');void x.offsetWidth;x.classList.add('pulse')}},120);return true;
}
addEventListener('hashchange',()=>deep(location.hash));
/* reminder times follow the hours you really keep, until you set one by hand */
function tuneN(){
  if(!window.SITE||demo||(cfg.n&&!cfg.n.auto))return;const N=pick(14,k=>wd(k).s&&wd(k).s.w!=null&&wd(k).s.n?wd(k).s:null).map(x=>x.v);if(N.length<5)return;const md=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)],r=m=>((Math.round(m/15)*15)%1440+1440)%1440;
  const wake=md(N.map(s=>s.w)),li=wake-md(N.map(s=>s.n))*60/.95+1440,n={auto:1,ask:r(wake+45),prot:r(Math.min(wake+540,1380)),eve:r(clamp(li-150,1260,1500)),q0:r(li),q1:r(wake)},o=cfg.n;
  if(!o||['ask','prot','eve','q0','q1'].some(k=>{const d=Math.abs(n[k]-(o[k]??-999));return Math.min(d,1440-d)>=30}))mutCfg(c=>{c.n={...(c.n||{}),...n}});
}

/*@@LIFE*/
/*@@SUP*/
/*@@FOOD*/
/*@@FLOW*/
/*@@GAINS*/
/* ---------- calendar ---------- */
const H0=0,H1=24,HPX=()=>innerWidth<700?46:52;
function lanes(list){
  const ev=list.filter(e=>e.start!=null).map(e=>({...e,end:e.start+(e.dur||60)})).sort((a,b)=>a.start-b.start||b.end-a.end);let cl=[],cE=-1;const out=[];
  const close=()=>{const cols=[];for(const e of cl){let i=cols.findIndex(x=>x<=e.start);if(i<0){i=cols.length;cols.push(0)}cols[i]=e.end;e.lane=i}for(const e of cl)e.lanes=cols.length;out.push(...cl);cl=[]};
  for(const e of ev){if(e.start>=cE&&cl.length)close();cl.push(e);cE=Math.max(cE,e.end)}if(cl.length)close();return out;
}
let pendCal=false,drag=null,lastDragEnd=0;
function renderCal(){
  if(drag){pendCal=true;return}pendCal=false;
  const ws=weekStart(weekOff),rK=key(new Date()),H=HPX(),ks=Array.from({length:7},(_,i)=>key(addD(ws,i))),we=addD(ws,6);
  $('#wkTitle').textContent=weekOff===0?'This week':weekOff===1?'Next week':weekOff===-1?'Last week':`${ws.getDate()} ${MN[ws.getMonth()]} to ${we.getDate()} ${MN[we.getMonth()]}`;
  const all=ks.map(k=>eventsOn(k).filter(e=>e.start==null)),nm=realM();
  const col=k=>{const d=DY(k);let s='';
    for(const q of[k,key(addD(pk(k),1))]){const z=wd(q).s;if(!z||z.b==null)continue;const o=q===k?0:1440,a=Math.max(0,z.b+o),b=Math.min(1440,z.w+o);if(b-a>5)s+=`<div class="slp" style="top:${a/60*H}px;height:${(b-a)/60*H}px">${q===k?z.h.toFixed(1)+'h asleep':''}</div>`}
    for(const o of W.wo[k]||[])if(o.a!=null)s+=`<div class="wov" style="top:${o.a/60*H}px;height:${Math.max(8,o.m/60*H)}px" title="${esc(cap(o.n))}, ${o.m} min"></div>`;
    s+=lanes(eventsOn(k)).map(e=>{const ht=Math.max(22,(Math.min(e.end,1440)-e.start)/60*H-3),w=100/e.lanes,on=!!d.done[e.key];return`<div class="ev${on?' done':''}" data-k="${esc(e.key)}" data-d="${k}" style="--c:${cc(e.title)};top:${e.start/60*H+1}px;height:${ht}px;left:calc(${e.lane*w}% + 3px);width:calc(${w}% - 9px)" title="${esc(e.title)}"><b>${esc(e.title)}</b>${ht>38?`<span>${esc(fmtT(e.start))}</span>`:''}<i class="rz"></i></div>`}).join('');
    return`<div class="col${k===tK()?' td':''}" data-d="${k}" style="height:${24*H}px;background-size:100% ${H}px">${s}${k===rK?`<div class="nowl" style="top:${nm/60*H}px"></div>`:''}</div>`};
  $('#cal').innerHTML=`<div class="calhead"><div></div>${ks.map(k=>{const d=pk(k);return`<div class="${k===tK()?'td':''}">${DN[d.getDay()]}<b>${d.getDate()}</b></div>`}).join('')}</div>${all.some(a=>a.length)?`<div class="allday"><div>All day</div>${ks.map((k,i)=>`<div>${all[i].map(e=>`<button class="adev" style="--c:${cc(e.title)}" data-k="${esc(e.key)}" data-d="${k}">${esc(e.title)}</button>`).join('')}</div>`).join('')}</div>`:''}<div class="calbody" id="calBody"><div class="gut">${Array.from({length:24},(_,i)=>`<div style="height:${H}px">${i?`<span>${esc(fmtT(i*60))}</span>`:''}</div>`).join('')}</div>${ks.map(col).join('')}</div>`;
  $('#sampBar').classList.toggle('hide',!cfg.rec.some(r=>r.s));
}
function findInst(kk,date){if(!kk)return null;const t=kk[0],id=kk.slice(2);if(t==='e'){const e=DY(date).ev.find(x=>x.id===id);return e?{...e,kind:'e',key:kk,date}:null}const r=cfg.rec.find(x=>x.id===id);return r?{...r,kind:'r',key:kk,date}:null}
$('#cal').addEventListener('pointerdown',e=>{
  if(e.button>0)return;const b=e.target.closest('.ev');if(!b)return;const i=findInst(b.dataset.k,b.dataset.d);if(!i)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}
  drag={blk:b,inst:i,rz:!!e.target.closest('.rz'),x0:e.clientX,y0:e.clientY,moved:false,tilt:0,cols:[...document.querySelectorAll('#calBody .col')].map(c=>({k:c.dataset.d,r:c.getBoundingClientRect()})),st0:$('#calScroll').scrollTop,H:HPX(),ns:i.start,nd:i.dur||60,nk:i.date};
});
addEventListener('pointermove',e=>{
  if(!drag)return;const g=drag,sc=$('#calScroll'),dx=e.clientX-g.x0;if(!g.moved&&Math.hypot(dx,e.clientY-g.y0)<6)return;if(!g.moved){g.moved=true;g.blk.classList.add('drag');buzz(12)}
  const sr=sc.getBoundingClientRect();if(e.clientY>sr.bottom-36)sc.scrollTop+=9;else if(e.clientY<sr.top+96)sc.scrollTop-=9;
  const dm=Math.round((e.clientY-g.y0+sc.scrollTop-g.st0)/g.H*4)*15,i=g.inst;let lb=g.blk.querySelector('span');if(!lb){lb=document.createElement('span');g.blk.insertBefore(lb,g.blk.querySelector('.rz'))}
  if(g.rz){g.nd=clamp((i.dur||60)+dm,15,1440-i.start);g.blk.style.height=Math.max(22,g.nd/60*g.H-3)+'px';lb.textContent=fmtDur(g.nd);return}
  const ns=clamp(i.start+dm,0,1425);if(ns!==g.ns)plink(clamp(10-Math.floor(ns/144),0,10),'triangle',.03,.1);g.ns=ns;
  const c=g.cols.find(c=>e.clientX>=c.r.left&&e.clientX<c.r.right)||(e.clientX<g.cols[0].r.left?g.cols[0]:g.cols[6]);g.nk=c.k;const home=g.cols.find(x=>x.k===i.date);
  g.tilt=lerp(g.tilt,clamp(e.movementX*.9,-7,7),.3);g.blk.style.transform=`translate(${home?c.r.left-home.r.left:0}px,${(g.ns-i.start)/60*g.H}px) rotate(${RM?0:g.tilt.toFixed(1)}deg) scale(1.03)`;lb.textContent=fmtT(g.ns);
});
const endDrag=e=>{if(!drag)return;const d=drag;drag=null;const i=d.inst;if(!d.moved){if(pendCal)renderCal();lastDragEnd=Date.now();if(e.type==='pointerup')openEditor(i);return}lastDragEnd=Date.now();if(e.type==='pointercancel'){renderCal();return}
  if(d.rz){d.nd!==(i.dur||60)?moveInst(i,i.date,i.start,d.nd):renderCal();return}d.ns!==i.start||d.nk!==i.date?moveInst(i,d.nk,d.ns,i.dur||60):renderCal();plink(5)};
addEventListener('pointerup',endDrag);addEventListener('pointercancel',endDrag);
/*@@MOVE*/
$('#cal').addEventListener('click',e=>{
  if(Date.now()-lastDragEnd<300)return;const ad=e.target.closest('.adev');if(ad){const i=findInst(ad.dataset.k,ad.dataset.d);if(i)openEditor(i);return}
  if(e.target.closest('.ev'))return;const c=e.target.closest('.col');if(!c)return;openEditor({isNew:true,title:'',date:c.dataset.d,start:clamp(Math.floor((e.clientY-c.getBoundingClientRect().top)/HPX()*2)*30,0,1410),dur:60});
});
const goWk=n=>{weekOff=n;renderCal();renderWeekF();renderNums();if(!RM)$('#calBody').animate([{opacity:.2,transform:`translateX(${n>=0?18:-18}px)`},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})};
$('#wkPrev').addEventListener('click',()=>goWk(weekOff-1));$('#wkNext').addEventListener('click',()=>goWk(weekOff+1));$('#wkNow').addEventListener('click',()=>{goWk(0);scrollCal()});
$('#evNew').addEventListener('click',()=>openEditor({isNew:true,title:'',...(weekOff===0?slotNow():{date:key(weekStart(weekOff)),start:1080}),dur:60}));
const scrollCal=()=>{const sc=$('#calScroll'),n=realM()/60;sc.scrollTop=clamp(n-4,0,16)*HPX();const t=document.querySelector('#calBody .col.td');sc.scrollLeft=t&&sc.scrollWidth>sc.clientWidth?Math.max(0,t.offsetLeft-62):0};
$('#clrSamp').addEventListener('click',()=>{const s=snapshot(['cfg']);mutCfg(c=>{c.rec=c.rec.filter(r=>!r.s)});renderAll();toast('Examples cleared',s)});

/*@@EDITOR*/
/* ---------- week in numbers ---------- */
function renderNums(){
  const ks=Array.from({length:7},(_,i)=>key(addD(weekStart(weekOff),i))),k0=tK(),past=ks.filter(k=>k<=k0),fut=!past.length;
  const mean=(f,all)=>{const v=past.map(f).filter(x=>x!=null&&(all||x>0));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const hab=k=>cfg.habits.length?cfg.habits.filter(h=>DY(k).h[h.id]).length/cfg.habits.length:0,ses=k=>sess(k).length,pl=past.reduce((a,k)=>{const e=eventsOn(k);return[a[0]+e.filter(x=>DY(k).done[x.key]).length,a[1]+e.length]},[0,0]);
  const T2=[['Recovery',mean(k=>wd(k).r),'% average',0,COL.mint,k=>wd(k).r,100],['Sleep',mean(k=>sleepFor(k).v),'h average',1,COL.lilac,k=>sleepFor(k).v,11],['Training',fut?null:past.reduce((a,k)=>a+ses(k),0),`of ${cfg.set.train}`,0,COL.coral,ses,2],['Protein',mean(k=>DY(k).protein),'g a day',0,COL.sun,k=>DY(k).protein,cfg.set.protein],['Water',mean(k=>DY(k).water?DY(k).water/4:null),'L a day',1,COL.sky,k=>(DY(k).water||0)/4,cfg.set.water/4],['Habits',fut?null:mean(hab,true)*100,'% done',0,COL.mint,hab,1]];
  $('#nums').innerHTML=T2.map(([l,v,u,dc,c,f,mx])=>`<div style="--c:${c}"><h3 style="margin-bottom:10px">${l}</h3><div class="num">${v!=null?v.toFixed(dc):'–'}<small>${v!=null?u:'nothing yet'}</small></div><div class="bars">${ks.map(k=>{const q=k<=k0?f(k)||0:0;return`<i class="${q?'':'z'}" style="height:${q?Math.max(9,Math.min(1,q/mx)*100):7}%" title="${esc(fmtDate(k))}"></i>`}).join('')}</div></div>`).join('');
}

/* ---------- goals: they float, and you can throw them ---------- */
let gn=[],gW=0,gH=0,gd=null,gTop=null;const cutT=(t,m)=>t.length>m?t.slice(0,m-1)+'…':t;
function renderGoals(){
  const sv=$('#mm'),w=Math.round(sv.getBoundingClientRect().width)||600,G=cfg.goals,n=G.length,wide=w>=560;gW=w;gH=wide?610:Math.max(340,w*1.02);sv.style.height=gH+'px';sv.setAttribute('viewBox',`0 0 ${w} ${gH}`);
  const old=Object.fromEntries(gn.map(x=>[x.id,x])),gc=[COL.coral,COL.mint,COL.sky,COL.sun,COL.lilac,COL.ink,'#ff9f5a','#8fd6c1'];
  gn=G.map((g,i)=>{const a=-Math.PI/2+(n===4?.5:0)+i/n*Math.PI*2,r=clamp(26+g.steps.length*3.4,30,46)*(wide?1.45:.95),o=old[g.id];return{id:g.id,g,r,c:gc[i%8],hx:w/2+Math.cos(a)*w*(wide?.29:.31),hy:gH/2+Math.sin(a)*gH*.32,x:o?o.x:w/2,y:o?o.y:gH/2,vx:o?o.vx:0,vy:o?o.vy:0,p:i*1.9,right:Math.cos(a)>=-.05}});
  let s=`<g id="gl">${gn.map(q=>`<path data-l="${esc(q.id)}" fill="none" stroke="${q.c}" stroke-width="2.5" opacity=".5"/>`).join('')}</g><circle id="gC" cx="${w/2}" cy="${gH/2}" r="${wide?52:38}" fill="#f6f2ea"/><text x="${w/2}" y="${gH/2+6}" text-anchor="middle" style="font:500 ${wide?22:17}px var(--big);fill:#12141f;letter-spacing:-.04em">2027</text>`;
  s+=gn.map(q=>{const d=q.g.steps.filter(t=>t.d).length,t=q.g.steps.length,L=2*Math.PI*(q.r+6),on=selGoal===q.id;
    const st=q.g.steps.slice(0,8).map((x,j)=>{const m=Math.min(8,t),a=(j/m)*Math.PI*2-Math.PI/2,R=q.r+(wide?20:13);return`<g class="sat" data-a="${a}" data-r="${R}"><circle class="snode" data-g="${esc(q.id)}" data-s="${esc(x.id)}" r="15" fill="transparent"/><circle r="${x.d?6.5:5}" fill="${x.d?q.c:'#1a2142'}" stroke="${q.c}" stroke-width="2.4" style="pointer-events:none"/></g>`}).join('');
    return`<g class="gn" data-id="${esc(q.id)}"><g class="gnode" data-g="${esc(q.id)}" tabindex="0" role="button" aria-label="${esc(q.g.name)}, ${d} of ${t} steps done"><circle r="${q.r+14}" fill="transparent"/><circle r="${q.r}" fill="${q.c}" />${on?`<circle r="${q.r+4}" fill="none" stroke="#fff" stroke-width="2.5"/>`:''}<text text-anchor="middle" y="6" style="font:500 ${q.r>50?21:q.r>38?17:15}px var(--big);fill:#12141f;letter-spacing:-.05em">${t?`${d}/${t}`:'new'}</text></g>${st}<text text-anchor="middle" y="${q.hy<gH/2?-q.r-32:q.r+46}" style="font-weight:600;font-size:15px">${esc(cutT(q.g.name,wide?22:15))}</text></g>`}).join('');
  sv.innerHTML=s;gTop=new Map([...sv.querySelectorAll('.gn')].map(e=>[e.dataset.id,{e,l:sv.querySelector(`[data-l="${CSS.escape(e.dataset.id)}"]`),s:[...e.querySelectorAll('.sat')]}]));stepGoals(.001);renderGPanel();
}
let mmV=false;new IntersectionObserver(e=>mmV=e[e.length-1].isIntersecting).observe($('#mm'));
function stepGoals(dt){
  const cx=gW/2,cy=gH/2;
  for(const q of gn){const held=gd&&gd.q===q;if(RM&&!held){q.x=q.hx;q.y=clamp(q.hy,q.r+(q.hy<gH/2?52:6),gH-q.r-56)}else if(!held){const tx=q.hx+Math.sin(T*.55+q.p)*7,ty=q.hy+Math.cos(T*.7+q.p*1.3)*6;q.vx+=((tx-q.x)*34-q.vx*3.6)*dt;q.vy+=((ty-q.y)*34-q.vy*3.6)*dt;for(const o of gn)if(o!==q){const dx=q.x-o.x,dy=q.y-o.y,d=Math.hypot(dx,dy)||1,m=q.r+o.r+44;if(d<m){q.vx+=dx/d*(m-d)*30*dt;q.vy+=dy/d*(m-d)*30*dt}}q.x=clamp(q.x+q.vx*dt,q.r+6,gW-q.r-6);q.y=clamp(q.y+q.vy*dt,q.r+(q.hy<gH/2?52:6),gH-q.r-52)}
    const t=gTop.get(q.id);if(!t)continue;t.e.setAttribute('transform',`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);const mx=(cx+q.x)/2+(q.y-cy)*.14,my=(cy+q.y)/2-(q.x-cx)*.14;t.l.setAttribute('d',`M${cx} ${cy}Q${mx.toFixed(1)} ${my.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`);
    for(const s of t.s){const a=+s.dataset.a+(RM?0:T*.12)*(q.p%2>1?1:-1),r=+s.dataset.r;s.setAttribute('transform',`translate(${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)})`)}}
}
ticks.push(dt=>{if(mmV&&gTop)stepGoals(dt)});
$('#mm').addEventListener('pointerdown',e=>{const n=e.target.closest('.gnode');if(!n)return;const q=gn.find(x=>x.id===n.dataset.g);if(!q)return;e.preventDefault();try{$('#mm').setPointerCapture(e.pointerId)}catch(_){}gd={q,x:e.clientX,y:e.clientY,m:false,t:performance.now()}});
$('#mm').addEventListener('pointermove',e=>{if(!gd)return;if(!gd.m&&Math.hypot(e.clientX-gd.x,e.clientY-gd.y)<5)return;gd.m=true;const r=$('#mm').getBoundingClientRect(),q=gd.q,n=performance.now(),dt=Math.max(.008,(n-gd.t)/1000);gd.t=n;const x=e.clientX-r.left,y=e.clientY-r.top;q.vx=lerp(q.vx,(x-q.x)/dt,.4);q.vy=lerp(q.vy,(y-q.y)/dt,.4);q.x=x;q.y=y});
for(const n of['pointerup','pointercancel'])$('#mm').addEventListener(n,()=>{if(!gd)return;const g=gd;gd=null;if(!g.m){selGoal=selGoal===g.q.id?null:g.q.id;plink(4);renderGoals()}else{const v=Math.hypot(g.q.vx,g.q.vy),k=v>1400?1400/v:1;g.q.vx*=k;g.q.vy*=k}});
function toggleStep(gid,sid,el){const g=cfg.goals.find(x=>x.id===gid),s=g&&g.steps.find(x=>x.id===sid);if(!s)return;const q=gn.find(x=>x.id===gid);if(!s.d&&el){elBurst(el,q?q.c:COL.mint,18);plink(8);buzz(15)}mutCfg(c=>{const x=c.goals.find(y=>y.id===gid).steps.find(y=>y.id===sid);x.d=x.d?0:1});selGoal=gid;renderGoals();const h=cfg.goals.find(x=>x.id===gid);if(h.steps.length&&h.steps.every(x=>x.d)&&!s.dd){elBurst($('#mm'),Object.values(COL),70);plink(10)}}
$('#mm').addEventListener('click',e=>{const s=e.target.closest('.snode');if(s)toggleStep(s.dataset.g,s.dataset.s,s)});
$('#mm').addEventListener('keydown',e=>{const n=e.target.closest('.gnode');if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selGoal=n.dataset.g;renderGoals()}});
function renderGPanel(){
  const g=cfg.goals.find(x=>x.id===selGoal),oi=$('#gsIn'),keep=oi&&oi.dataset.g===selGoal?{v:oi.value,f:document.activeElement===oi}:null;
  if(!g){$('#gPanel').innerHTML=`<div class="sub">${cfg.goals.length?'Grab one and throw it. Tap it to open its steps, or tap a moon to finish a step. Rename the starter goals to yours.':'No goals yet. Add your first one.'}</div>`;return}
  $('#gPanel').innerHTML=`<div class="row" style="margin:6px 0"><h3 style="flex:1">${esc(g.name)}</h3><button class="btn sm ghost" data-gren>Rename</button><button class="btn sm ghost" data-gdel>Delete</button></div>${g.steps.map(t=>`<div class="gst${t.d?' on':''}"><button class="tick${t.d?' on':''}" data-s="${esc(t.id)}" aria-pressed="${!!t.d}" aria-label="Done: ${esc(t.t)}"><i></i></button><span class="tx">${esc(t.t)}</span><button class="ico" style="background:none;color:var(--mute)" data-sdel="${esc(t.id)}" aria-label="Delete ${esc(t.t)}">×</button></div>`).join('')}<form class="addrow" id="gsForm"><label for="gsIn" class="vh">New step</label><input id="gsIn" data-g="${esc(g.id)}" class="in" placeholder="Next step" autocomplete="off"><button class="btn">Add</button></form>`;
  if(keep){$('#gsIn').value=keep.v;if(keep.f)$('#gsIn').focus()}
}
$('#gPanel').addEventListener('click',e=>{
  const g=cfg.goals.find(x=>x.id===selGoal);if(!g)return;const t=e.target.closest('.tick');if(t){toggleStep(g.id,t.dataset.s,t);return}
  const d=e.target.closest('[data-sdel]');if(d){const s=snapshot(['cfg']);mutCfg(c=>{const G=c.goals.find(x=>x.id===g.id);G.steps=G.steps.filter(x=>x.id!==d.dataset.sdel)});renderGoals();toast('Step deleted',s);return}
  if(e.target.closest('[data-gren]')){askText('Rename goal','Goal',g.name,v=>{mutCfg(c=>{const G=c.goals.find(x=>x.id===g.id);if(G)G.name=v});renderGoals()});return}
  if(e.target.closest('[data-gdel]')){const s=snapshot(['cfg']);mutCfg(c=>{c.goals=c.goals.filter(x=>x.id!==g.id)});selGoal=null;renderGoals();toast(`Deleted ${g.name}`,s)}
});
$('#gPanel').addEventListener('submit',e=>{if(e.target.id!=='gsForm')return;e.preventDefault();const v=$('#gsIn').value.trim();if(!v)return;const id=selGoal;$('#gsIn').value='';mutCfg(c=>{const G=c.goals.find(x=>x.id===id);if(G)G.steps.push({id:uid(),t:v.slice(0,120),d:0})});renderGoals();$('#gsIn').focus();plink(3)});
$('#gAdd').addEventListener('click',()=>{if(cfg.goals.length>=8){toast('Eight goals fit in orbit. Delete one first.');return}askText('New goal','Goal','',v=>{const id=uid();mutCfg(c=>c.goals.push({id,name:v,steps:[]}));selGoal=id;renderGoals()})});
new ResizeObserver(()=>{if(Math.round($('#mm').getBoundingClientRect().width)!==gW)renderGoals()}).observe($('#mm'));

/* ---------- the year: 365 seeds, one blooms each day ---------- */
let yM='recovery',seeds=[],yHov=null,yBloom=0,yPtr=null;
const ramp=(c,v)=>{const a=hex('#262d48'),b=hex(c),u=.32+v*.68;return`rgb(${a.map((x,i)=>Math.round(lerp(x,b[i],u)*255)).join()})`};
const YM={mood:['Mood',k=>days[k]&&days[k].mood?days[k].mood/5:null,v=>MO[Math.round(v*5)-1][1],v=>`felt ${MO[Math.round(v*5)-1][0].toLowerCase()}`],habits:['Habits',k=>{const n=cfg.habits.length,d=days[k];return n&&d?cfg.habits.filter(h=>d.h[h.id]).length/n||null:null},v=>ramp(COL.mint,v),v=>`${Math.round(v*100)}% of habits`],recovery:['Recovery',k=>wd(k).r!=null?wd(k).r/100:null,v=>rc(v*100),v=>`recovery ${Math.round(v*100)}%`],training:['Training',k=>{const n=sess(k).length;return n?Math.min(1,.5+n*.25):null},v=>ramp(COL.coral,v),(v,k)=>sess(k).map(t=>TN[t]).join(' and ')]};
function bloomData(){
  const y=heatYear??=new Date().getFullYear(),n=daysBetween(new Date(y,0,1),new Date(y+1,0,1)),k0=tK(),[,f,c]=YM[yM];
  if(seeds.length!==n||seeds.y!==y){seeds=Array.from({length:n},(_,i)=>{const a=i*2.39996,r=Math.sqrt((i+.6)/n);return{i,k:key(addD(new Date(y,0,1),i)),ux:Math.cos(a)*r,uy:Math.sin(a)*r,s:0,dx:0,dy:0}});seeds.y=y}
  for(const s of seeds){const v=s.k<=k0?f(s.k):null;s.v=v;s.c=v!=null?c(v):s.k<=k0?'rgba(255,255,255,.26)':'rgba(255,255,255,.13)';s.f=s.k>k0;s.td=s.k===k0}
}
const yScene=scene($('#cYear'),(s,dt)=>{
  const{c,w}=s,R=w/2-14,b=R*1.72/Math.sqrt(seeds.length||365)/2;yBloom=RM?1:Math.min(1,yBloom+dt/1.8);
  for(const q of seeds){const g=clamp(yBloom*1.6-q.i/seeds.length*.6,0,1),e=1-(1-g)**3;let x=w/2+q.ux*R*e,y=w/2+q.uy*R*e,tx=0,ty=0;if(yPtr){const dx=x-yPtr[0],dy=y-yPtr[1],d=Math.hypot(dx,dy);if(d<58&&d>.1){const k=(1-d/58)**2*15;tx=dx/d*k;ty=dy/d*k}}q.dx=lerp(q.dx,tx,.18);q.dy=lerp(q.dy,ty,.18);x+=q.dx;y+=q.dy;
    const to=q.v!=null?1.12:q.f?.42:.6;q.s=RM?to:lerp(q.s,to,1-Math.exp(-dt*7));let r=b*q.s*e;if(q===yHov)r*=1.5;
    if(q.td){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,r+4+(RM?0:Math.sin(T*3)*1.6),0,7);c.stroke()}
    c.fillStyle=q.c;c.beginPath();if(q.v!=null){c.save();c.translate(x,y);c.rotate(Math.atan2(q.uy,q.ux)+(RM?0:Math.sin(T*.9+q.i)*.12));for(let p=0;p<5;p++){const a=p*1.2566;c.moveTo(Math.cos(a)*r*.5+r*.62,Math.sin(a)*r*.5);c.arc(Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.62,0,7)}c.fill();c.fillStyle='rgba(14,17,28,.55)';c.beginPath();c.arc(0,0,r*.27,0,7);c.fill();c.restore()}else{c.arc(x,y,r,0,7);c.fill()}
    q.px=x;q.py=y}
},()=>{yBloom=0});
const yPick=e=>{const r=$('#cYear').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;yPtr=[x,y];let b=null,m=400;for(const s of seeds){const d=(s.px-x)**2+(s.py-y)**2;if(d<m){m=d;b=s}}if(b!==yHov){yHov=b;yTip()}};
$('#cYear').addEventListener('pointermove',yPick);$('#cYear').addEventListener('pointerdown',yPick);$('#cYear').addEventListener('pointerleave',()=>{yPtr=null;yHov=null;yTip()});
$('#cYear').addEventListener('click',()=>{if(yHov&&!yHov.f&&daysBetween(pk(yHov.k),today())<400){setSel(yHov.k);scrolls.today=0;go('today')}});
function yTip(){const s=yHov,[n,,,t]=YM[yM];$('#yTip').textContent=s?`${fmtDate(s.k)}: ${s.f?'not here yet':s.v!=null?t(s.v,s.k):'nothing recorded'}`:`Every seed is a day, starting from the centre. It opens when you ${yM==='habits'?'finish a habit':yM==='training'?'train':yM==='mood'?'log how it felt':'get a recovery score'}. Tap one to go there.`}
function renderYear(){
  bloomData();const y=heatYear,cy=new Date().getFullYear();$('#yMode').innerHTML=Object.keys(YM).map(m=>`<button data-m="${m}" class="${m===yM?'on':''}" aria-pressed="${m===yM}">${YM[m][0]}</button>`).join('');$('#hySeg').innerHTML=[...new Set([Math.min(cy,2026),2027,cy])].sort().map(v=>`<button data-y="${v}" class="${v===y?'on':''}" aria-pressed="${v===y}">${v}</button>`).join('');
  const P=seeds.filter(s=>!s.f),op=P.filter(s=>s.v!=null).length;let run=0,best=0,pr=0,se=0;for(const s of P){if(s.v!=null){run++;best=Math.max(best,run)}else run=0;const d=days[s.k];if(d&&(d.protein||0)>=cfg.set.protein)pr++;se+=sess(s.k).length}
  $('#yrNums').innerHTML=[[op,'days open'],[best,'longest run'],[se,'sessions'],[pr,'protein hits'],[seeds.length-P.length,'days ahead'],[cfg.goals.reduce((a,g)=>a+g.steps.filter(x=>x.d).length,0),'goal steps done']].map(([v,l])=>`<div><div class="num">${v}</div><span>${l}</span></div>`).join('');
  const to=daysBetween(new Date(cy,new Date().getMonth(),new Date().getDate()),new Date(2027,0,1));$('#yrSub').textContent=to>0?`Opens in ${to} day${to>1?'s':''}. Set it up now.`:'';yTip();renderTg();renderMon();
}
$('#yMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){yM=b.dataset.m;for(const s of seeds)s.s=0;plink(5);renderYear()}});
$('#hySeg').addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(b){heatYear=+b.dataset.y;yBloom=0;renderYear()}});

/* ---------- WHOOP, read live through the Miora connector ---------- */
const SRV='Miora';let mcp=null,wBusy=false,wState='idle',wTry=0,wT=0;
const R1=(v,n=1)=>v==null||!isFinite(v)?undefined:Math.round(v*10**n)/10**n;
const isD=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
function pay(r){let p=r&&(r.structuredContent??r.payload);if(typeof p==='string'){try{p=JSON.parse(p)}catch(e){}}if(p==null&&r&&Array.isArray(r.content))for(const b of r.content)if(b.type==='text'){try{p=JSON.parse(b.text);break}catch(e){}}if(!p||typeof p!=='object'||p.success===false)throw{code:'tool_error',message:(p&&(p.error||p.message))||String(p||'')};return p}
const put=(k,o)=>{const c=W.d[k]={...(W.d[k]||{})};for(const i in o)if(o[i]!==undefined){c[i]=o[i];if(c.hs&&c.hs[i])c.hs={...c.hs,[i]:0}}};
const take={
  whoop_get_recovery:p=>{for(const r of p.recoveries||[])if(isD(r.date))put(r.date,{r:R1(r.recovery_score,0),h:R1(r.hrv_milli),rh:R1(r.resting_heart_rate,0),o:R1(r.spo2_percentage),t:R1(r.skin_temp_celsius,2)})},
  whoop_get_sleep:p=>{for(const s of p.sleep||[]){if(!isD(s.date)||s.is_nap||s.total_sleep_hours==null)continue;const g=s.sleep_stages||{},b=relM(s.bed_time_local,s.date),w=relM(s.wake_time_local,s.date);put(s.date,{s:{b:b??undefined,w:w??undefined,h:R1(s.total_sleep_hours),d:R1(g.deep_hours),m:R1(g.rem_hours),l:R1(g.light_hours),a:R1(g.awake_hours),n:R1(s.sleep_needed_hours),c:R1(s.sleep_consistency_percentage,0)??null,e:R1(s.sleep_efficiency_percentage,0),p:R1(s.sleep_performance_percentage,0),rr:R1(s.respiratory_rate)}})}},
  whoop_get_strain:p=>{for(const s of p.daily_strain||[])if(isD(s.date))put(s.date,{x:R1(s.strain),kj:R1(s.kilojoules,0),sp:R1(s.steps,0)});const by={};for(const o of p.workouts||[])if(isD(o.date))(by[o.date]??=[]).push({n:String(o.sport||'workout').slice(0,40),a:relM(o.started_local,o.date)??undefined,m:Math.round(o.duration_minutes||0),x:R1(o.strain),mh:R1(o.max_heart_rate,0),kj:R1(o.kilojoules,0),z:[0,1,2,3,4,5].map(i=>Math.round((o.heart_rate_zones||{})[`zone_${i}_minutes`]||0))});for(const s of p.daily_strain||[])if(isD(s.date)&&!by[s.date])delete W.wo[s.date];Object.assign(W.wo,by)}
};
async function loadWhoop(force){
  if(wBusy||demo)return;wBusy=true;clearTimeout(wT);wState='load';wStatus();const before=JSON.stringify([W.d,W.wo]);let err=null,got=0;
  try{mcp=mcp||(window.claude&&claude.use?await claude.use('mcp'):null)}catch(e){}
  if(!mcp){wBusy=false;wState='off';wStatus();return}
  const have=f=>Object.keys(W.d).filter(k=>f(W.d[k])).length,end=key(new Date());
  /* one at a time: WHOOP limits how often it can be asked. A full month once, then only the last few days */
  for(const[tool,f]of[['whoop_get_recovery',x=>x.r!=null],['whoop_get_sleep',x=>x.s&&x.s.c!==undefined],['whoop_get_strain',x=>x.x!=null&&W.v>=2]]){
    const inp={startDate:key(addD(new Date(),have(f)>=20?-4:-29)),endDate:end};
    try{take[tool](pay(await mcp.callTool(SRV,tool,inp,{cache:force?{refresh:true,staleTime:0,gcTime:864e5}:{staleTime:6e5,gcTime:864e5}})));got++;if(tool==='whoop_get_strain')W.v=2;if(JSON.stringify([W.d,W.wo])!==before)renderAll()}catch(e){err=e||{};if(['server_not_connected','server_not_found','needs_reauth','not_in_manifest','blocked_by_policy','selection_required','not_granted','capability_disabled'].includes(err.code))break}
  }
  if(!err&&(!W.b||W.b.h===undefined||Date.now()-(W.b.at||0)>6048e5))try{const b=(pay(await mcp.callTool(SRV,'whoop_get_profile',{},{cache:{staleTime:864e5,gcTime:864e5}})).body)||{};if(b.max_heart_rate){W.b={hr:R1(b.max_heart_rate,0),h:R1(b.height_cm,0)??null,w:R1(b.weight_kg)??null,at:Date.now()};W.t=Date.now();markDirty('whoop')}}catch(e){}
  const c=err&&err.code,busy=err&&/busy|rate|wait a minute|too many/i.test(err.message||'');
  if(got){W.at=Date.now();if(JSON.stringify([W.d,W.wo])!==before){for(const q of[W.d,W.wo])for(const k of Object.keys(q).sort().slice(0,window.SITE?-2400:-420))delete q[k];W.t=Date.now();markDirty('whoop')}else saveLocal()}
  wState=!err?'ok':busy||c==='server_unavailable'?'busy':c==='needs_reauth'?'auth':c==='approval_required'?'ask':['server_not_connected','server_not_found','selection_required'].includes(c)?'conn':['not_in_manifest','blocked_by_policy','not_granted','capability_disabled'].includes(c)?'deny':'err';
  wBusy=false;if(wState==='ok'){wTry=0;tuneN()}else if(wState==='busy'&&wTry<2){wTry++;wT=setTimeout(()=>loadWhoop(false),75000)}
  renderAll();
}
function wStatus(){
  const at=W.at?(()=>{const d=new Date(W.at),t=fmtT(d.getHours()*60+d.getMinutes());return key(d)===key(new Date())?t:`${fmtDate(key(d))}, ${t}`})():'',keep=at?` Showing what came in at ${at}.`:'';
  $('#wstT').textContent={idle:at?`WHOOP, updated ${at}`:'',load:'Reading WHOOP…',ok:`WHOOP, updated ${at}`,off:(window.SITE?'WHOOP is not connected yet.':'WHOOP shows up when you open this inside Claude.')+keep,busy:`WHOOP is busy.${keep}${wTry<=2&&wTry>0?' Trying again in a minute.':''}`,auth:'Miora needs you to sign in again, in Claude settings under Connectors.'+keep,ask:'Allow this page to read WHOOP through Miora.'+keep,conn:'Miora is not connected here. Check Claude settings, Connectors.'+keep,deny:'WHOOP is switched off for this page.'+keep,err:'WHOOP did not answer.'+keep}[wState]||'';
  if(window.SITE&&!demo&&['conn','auth','deny','err'].includes(wState))$('#wstT').textContent=(SITE.why||'WHOOP did not answer.')+keep;if(demo)$('#wstT').textContent='Sample readings';
  const b=$('#wRef');b.classList.toggle('hide',wState==='load'||demo||(!window.SITE&&(wState==='off'||wState==='deny')));b.textContent=window.SITE&&['off','conn','auth'].includes(wState)?'Connect':wState==='ask'?'Allow':wState==='ok'||wState==='idle'?'Refresh':'Try again';
}
$('#wRef').addEventListener('click',()=>{if(window.SITE&&['off','conn','auth'].includes(wState)){SITE.alerts();return}wTry=0;loadWhoop(true)});

/*@@SETTINGS*/
/* ---------- installing: website, or the Claude desktop app ---------- */
let instEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;appBits()});addEventListener('appinstalled',()=>{instEv=null;appBits();toast('Installed. Find it with your other apps.')});
const drawIcon=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.beginPath();x.roundRect(12,12,232,232,56);x.clip();let g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#15204f');g.addColorStop(1,'#3a3f86');x.fillStyle=g;x.fillRect(0,0,256,256);g=x.createRadialGradient(128,128,40,128,128,120);g.addColorStop(0,'rgba(95,224,176,.7)');g.addColorStop(1,'rgba(95,224,176,0)');x.fillStyle=g;x.fillRect(0,0,256,256);g=x.createRadialGradient(104,96,6,128,128,74);g.addColorStop(0,'#fff');g.addColorStop(.3,'#8ff5cf');g.addColorStop(.75,'#22b487');g.addColorStop(1,'#0a5548');x.fillStyle=g;x.beginPath();x.arc(128,128,70,0,7);x.fill();return c.toDataURL('image/png')};
let desk=null,tray=false;
async function appBits(){
  $('#bkL').classList.toggle('hide',demo);$('#bkB').classList.toggle('hide',demo);
  const el=$('#getApp'),alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone;let h='';
  if(window.SITE){const ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    h=(alone?'<div class="sub">You are in the installed app.</div>':instEv?'<button type="button" class="btn" data-a="inst">Install as an app</button>':ios?'<div class="sub">On iPhone: tap Share in Safari, then Add to Home Screen.</div>':'<div class="sub">In Chrome or Edge, use the install icon in the address bar. In Safari on Mac: File, Add to Dock.</div>')+'<button type="button" class="btn" data-a="setup">Bring in or move my data</button>'}
  else{try{desk=desk||(window.claude&&claude.use?await claude.use('desktop'):null)}catch(e){}
    if(desk&&desk.window){desk.app.dock.setIcon(drawIcon()).catch(()=>{});h=`<button type="button" class="btn" data-a="tray">${tray?'Hide recovery from the menu bar':'Show recovery in the menu bar'}</button>`}
    else{let s=null;try{s=desk&&desk.install?await desk.install.state():null}catch(e){}h=s==='available'?'<button type="button" class="btn" data-a="dinst">Install as a desktop app</button>':s==='installed'?'<button type="button" class="btn" data-a="dopen">Open the desktop app</button>':'<div class="sub">Open this in the Claude desktop app to install it with its own window and icon.</div>'}}
  if(!window.SITE)h+='<a class="btn" style="color:inherit;text-decoration:none" href="https://omartamerr10.github.io/planner-2027/" target="_blank" rel="noopener">Open my website</a>';
  el.innerHTML=h;
}
async function setTray(){const w=wd(tK()),nx=eventsOn(tK()).filter(e=>e.start!=null&&e.start>logM()).slice(0,4);await desk.tray.set({icon:drawIcon(),iconIsTemplate:false,title:w.r!=null?w.r+'%':'',toolTip:w.r!=null?`Recovery ${w.r}%`:'2027 planner',menu:[{label:w.r!=null?`Recovery ${w.r}%${w.s?`, slept ${w.s.h.toFixed(1)}h`:''}`:'No reading yet',enabled:false},...nx.map(e=>({label:`${fmtT(e.start)}  ${e.title}`,enabled:false})),{type:'separator'},{label:'Drink 250 ml',click:()=>setWater(1)},{label:'Open planner',click:()=>desk.window.show()}]})}
$('#getApp').addEventListener('click',async e=>{const a=(e.target.closest('[data-a]')||{dataset:{}}).dataset.a;try{if(a==='inst'){instEv.prompt()}else if(a==='setup'){closeDlg(sdlg);SITE.setup()}else if(a==='dinst')await desk.install.request();else if(a==='dopen')await desk.install.open();else if(a==='tray'){if(tray){await desk.tray.remove();tray=false}else{await setTray();tray=true}}appBits()}catch(x){toast('That was not allowed on this computer')}});
setInterval(()=>{if(tray&&desk)setTray().catch(()=>{tray=false})},3e5);

/* ---------- render all, clocks, start ---------- */
function renderAll(){renderHero();renderAsk();renderToday();renderWater();renderSug();renderProtein();renderTrain();renderHabits();renderStreaks();renderList();renderNews();renderMood();renderBody();renderLife();renderSup();renderFood();renderCal();renderNums();renderGoals();renderYear();renderNext();renderGym();renderWeekF();healthKg();$('#foot').textContent=demo?'Sample data, nothing is saved.':mode==='local'?'Saved on this device only.':window.SITE?'Saved on this device and on your own server.':'Saved to your Claude account, private to you.'}
let lastDay=tK();
setInterval(()=>{if(tK()!==lastDay){lastDay=tK();sel=null;weekOff=0;renderAll();loadWhoop(false)}else if(document.visibilityState==='visible'){renderToday();renderHero();renderCal();renderWater();renderNext();if(!askT)renderAsk()}},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&(wState==='ok'||wState==='busy')){wTry=0;loadWhoop(false)}},12e5);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(tK()!==lastDay){lastDay=tK();sel=null;renderAll()}if(W.at&&Date.now()-W.at>9e5&&wState==='ok')loadWhoop(false)});
let rsW=innerWidth;addEventListener('resize',()=>{navMark();if((innerWidth<700)!==(rsW<700))renderCal();rsW=innerWidth});
const onScroll=()=>$('#topbar').classList.toggle('solid',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();
const secs=['hero','today','body','week','year'];
new IntersectionObserver(()=>{let c='today';for(const s of['today','body','week','year'])if($('#'+s).getBoundingClientRect().top<innerHeight*.45)c=s;document.querySelectorAll('.nav a,.dock a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+c))},{threshold:[0,.2,.5,1],rootMargin:'-10% 0px -45%'}).observe($('#body'));
/* what the website shell and the settings sheet talk to */
const setDemo=d=>{demo=!!d;setTimeout(appBits,0);$('#demoB').classList.toggle('hide',!demo);if(d){W=fixW(d.W);for(const k in d.days)days[k]=fixDay(d.days[k]);if(d.cfg)cfg=fixCfg({...cfg,...d.cfg})}else{W=fixW({});for(const k in days)delete days[k];cfg=fixCfg(DEF())}selGoal=null;sel=null};
const exportAll=()=>JSON.stringify({v:2,from:window.SITE?'site':'claude',...(demo?{sample:1}:{}),cfg,days,W});
function importAll(txt){
  let j;try{j=JSON.parse(txt)}catch(e){return false}if(!j||typeof j!=='object'||!j.cfg||typeof j.days!=='object')return false;
  if(demo)setDemo(null);const now=Date.now();keep0('cfg');for(const k in j.days)if(isD(k))keep0('d'+k);cfg=fixCfg({...j.cfg,t:now});dirty.add('cfg');for(const k in j.days)if(isD(k)){days[k]=fixDay({...j.days[k],t:now});dirty.add('d'+k)}
  if(j.W){const n=fixW(j.W);W={...n,t:now,d:{...W.d,...n.d},wo:{...W.wo,...n.wo}};dirty.add('whoop')}
  saveLocal();setSync();schedule();renderAll();return true;
}
window.planner={food:{load:foods,parse:t=>parseFood(t).map(p=>p.x||p.L[0]?{n:p.L[0].r[0],g:grams(p.a,p.L[0].r)}:{n:null,t:p.a.name}),truth,target,burn},importAll,exportAll,deep,prefs:NP,setN:f=>{mutCfg(c=>{c.n=NP();f(c.n)});renderAsk()},tune:tuneN,fmt:m=>fmtT(((m%1440)+1440)%1440),ask:renderAsk,clear:()=>{setDemo(null);renderAll()},fresh:()=>{setDemo(null);mutCfg(()=>{});renderAll()},whoop:quiet=>{mcp=null;wTry=0;loadWhoop(!quiet)},sync:()=>initDb(),toast,isDemo:()=>demo};
$('#mineB').addEventListener('click',()=>window.SITE&&SITE.alerts());$('#ntBtn').classList.toggle('hide',!window.SITE);$('#ntBtn').addEventListener('click',()=>SITE.alerts());
function start(data){
  if(window.SITE)SITE.unsample();loadLocal();if(window.SITE&&!cfg.t&&!W.t&&!Object.keys(days).length)setDemo(SITE.demo(tK()));if(data&&typeof data.dump==='string')$('#dump').value=data.dump;if(data&&typeof data.li==='string')$('#liIn').value=data.li;
  renderPrev();renderAll();const hv=location.hash.slice(1);navMark();setMore(more);gymBack();if(VIEWS.includes(hv))go(hv,false);setSync();sizeGL();flatCore();requestAnimationFrame(loop);
  window.claude?.hot?.snapshot?.(()=>({dump:$('#dump').value,li:$('#liIn').value}));
  initDb();setTimeout(()=>loadWhoop(false),500);appBits();deep(location.hash);if(window.SITE)SITE.ready();
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
</script>
</body>
</html>
