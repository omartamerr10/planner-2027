/* ---------- the garden, walked from the first day to today ---------- */
const wS={x:null,v:0,sel:null,tl:null,L:null,sig:'',W:0,drag:null};
function wLay(){
  const G=garden();if(wS.sig===G.sig)return wS.L;let x=90,mo='';const L=[],M=[];
  for(const p of G.P){const m=p.k.slice(0,7);if(m!==mo){mo=m;M.push({x:x+6,t:MN[+m.slice(5)-1]});x+=54}const b=gBig(p),v=(hsh(p.k+p.kind)%1000)/1000;x+=b?46:14+v*12;L.push({p,x,v:b?v*.18:.16+v*.84});if(b)x+=46}
  wS.L=L;wS.M=M;wS.W=x+190;wS.sig=G.sig;return L;
}
/* paints one window onto that land. n: how many plants exist yet, pop: how far the newest has grown */
function gWorld(c,w,h,ox,o={}){
  const L=wLay(),n=o.n??L.length,D=o.D??wThirst(),m=realM(),day=o.day??clamp(Math.min((m-330)/80,(1120-m)/80),0,1),hor=h*(o.hor||.4),y0=hor+22,y1=h-(o.pad??46);
  let g=c.createLinearGradient(0,0,0,hor);g.addColorStop(0,mixC('#18245a','#3f93dc',day));g.addColorStop(1,mixC('#5b6fb8','#b9e6ff',day));c.fillStyle=g;c.fillRect(0,0,w,hor+40);
  if(day<.6){c.fillStyle='#fff';for(let i=0;i<50;i++){c.globalAlpha=(.6-day)*(.5+.5*Math.sin(T*1.3+i*2.1));c.fillRect(((i*197)%997/997*w*1.3-ox*.03+w*9)%(w*1.3),(i*311)%887/887*hor*.85,1.7,1.7)}c.globalAlpha=1}
  const sx=w*(o.pic?.84:.55),sy=hor*.42;c.fillStyle=day>.5?'rgba(255,240,180,.25)':'rgba(225,232,255,.18)';c.beginPath();c.arc(sx,sy,46,0,7);c.fill();c.fillStyle=day>.5?'#fff0b4':'#e4eaff';c.beginPath();c.arc(sx,sy,24,0,7);c.fill();
  for(const[q,a,z,s,o2]of[[.12,'#5aa77c',30,.0042,0],[.3,'#4b9a6b',16,.0065,2]]){c.fillStyle=mixC('#1d3f4a',a,.35+day*.65);c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+16;x+=16)c.lineTo(x,hor+6-z-Math.sin((x+ox*q)*s*1.6+o2)*z);c.lineTo(w,h);c.fill()}
  g=c.createLinearGradient(0,hor,0,h);g.addColorStop(0,mixC(mixC('#245a45','#5fbb68',.4+day*.6),'#b08d55',D*.8));g.addColorStop(1,mixC(mixC('#123a34','#2f7f4c',.4+day*.6),'#7a5a38',D*.8));c.fillStyle=g;c.fillRect(0,hor+2,w,h);
  c.fillStyle='rgba(255,244,214,.16)';c.beginPath();c.moveTo(0,y1+16);for(let x=0;x<=w+16;x+=16)c.lineTo(x,y1+16+Math.sin((x+ox)*.008)*5);for(let x=w+16;x>=0;x-=16)c.lineTo(x,y1+34+Math.sin((x+ox)*.008)*5);c.fill();
  const k=h<700?1:h/760,V=L.map((q,i)=>({...q,i,sx:q.x-ox,y:y0+(y1-y0)*q.v,z:(.6+q.v*.6)*k})).filter(q=>q.i<n&&q.sx>-90&&q.sx<w+90).sort((a,b)=>a.y-b.y);
  for(const s of wS.M){const x=s.x-ox;if(x<-60||x>w+60)continue;if(L.findIndex(q=>q.x>s.x)>=n)continue;c.fillStyle='#7a5238';c.fillRect(x-2.5,y1-36,5,46);c.beginPath();c.roundRect(x-25,y1-52,50,24,6);c.fill();c.fillStyle='#ffeccd';c.font='700 14px Onest,sans-serif';c.textAlign='center';c.fillText(s.t,x,y1-35)}
  for(const q of V){const p=q.p,nw=o.pop!=null&&q.i>=n-1?clamp(o.pop,.05,1):1,a=RM?0:Math.sin(T*1.1+q.x*.03)*.07,on=wS.sel===p.k+p.kind&&!o.pic,H=(p.kind==='sun'||p.kind==='gold'?80:62)*q.z*nw;
    if(on){c.fillStyle='rgba(255,240,170,.35)';c.beginPath();c.ellipse(q.sx,q.y+3,gBig(p)?52:24,8,0,0,7);c.fill()}
    if(p.kind==='pond'){c.fillStyle='#4aa9e8';c.beginPath();c.ellipse(q.sx,q.y+6,62*q.z*nw,16*q.z*nw,0,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.5;const r=(T*.25)%1;c.globalAlpha=1-r;c.beginPath();c.ellipse(q.sx,q.y+6,62*q.z*r,16*q.z*r,0,0,7);c.stroke();c.globalAlpha=1;
      if(garden().full>=20&&!o.nov)for(const s of[-1,1]){const dx=q.sx+s*20+Math.sin(T*.5+s)*8;c.fillStyle=s<0?'#fff':'#c79a62';c.beginPath();c.ellipse(dx,q.y+1,9,5,0,0,7);c.fill();c.beginPath();c.arc(dx+s*8,q.y-5,3.8,0,7);c.fill();c.fillStyle='#ff9a3c';c.fillRect(dx+s*11-(s<0?4:0),q.y-5,5,2)}}
    else if(p.kind==='tree')gTree(c,q.sx,q.y+6,132*q.z*1.2*treeAge(p)*nw,p.dead?1:D*.6,a,p.s);
    else if(p.kind==='lamp'){c.strokeStyle='#30384f';c.lineWidth=3;c.beginPath();c.moveTo(q.sx,q.y);c.lineTo(q.sx,q.y-60*nw);c.stroke();const lg=c.createRadialGradient(q.sx,q.y-66*nw,2,q.sx,q.y-66*nw,40);lg.addColorStop(0,`rgba(255,220,140,${.95-day*.5})`);lg.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=lg;c.beginPath();c.arc(q.sx,q.y-66*nw,40,0,7);c.fill();c.fillStyle='#ffe9b8';c.beginPath();c.arc(q.sx,q.y-66*nw,6,0,7);c.fill()}
    else gFlower(c,q.sx,q.y,H,p.kind,p.dead?1:D*.6,a,nw>.55?(nw-.55)/.45:0,!!p.dead)}
  if(!o.nov)gVisit(c,Math.min(w,420),y1+6,garden().full,day,wS.W-Math.min(w,420)-ox);
  const nc=clean30(),nt=cleanAll();for(let i=0;i<Math.min(30,nc);i++){const a=T*(.26+i%5*.05)+i*1.9,fx=wS.W-60-(i*.618%1)*Math.min(Math.max(wS.W-120,w*.7),w*2.4)+Math.sin(a*.8+i)*40-ox;if(fx>-30&&fx<w+30)gFly(c,fx,hor+(y1-hor)*(.1+.34*Math.sin(a*1.3+i*2))-16,i,k*.9,nt)}
  if(wR(tK())<1&&!o.nov){const tx=wS.W-90-ox,r=clamp(wR(tK()),0,1);if(tx<w+80){if(r>.02)gFlower(c,tx,y1+2-28,110*(.08+.92*r),seedNow(),D,RM?0:Math.sin(T*1.3)*.06,clamp((r-.62)/.38,0,1),false);c.fillStyle='#d9734a';c.beginPath();c.moveTo(tx-24,y1-30);c.lineTo(tx-17,y1+4);c.lineTo(tx+17,y1+4);c.lineTo(tx+24,y1-30);c.fill();c.fillStyle='#f08a5c';c.fillRect(tx-28,y1-36,56,9)}}
  return V;
}
let wV=[];
scene($('#cWorld'),(s,dt)=>{
  const{c,w,h}=s,L=wLay(),mx=Math.max(0,wS.W-w);if(wS.x==null)wS.x=mx;
  if(wS.tl){const q=wS.tl;q.t+=RM?.03:dt;const f=clamp(q.t/q.d,0,1)*L.length,n=Math.min(L.length,Math.floor(f)+1),last=L[n-1];if(last)wS.x+=(clamp(last.x-w*.6,0,mx)-wS.x)*Math.min(1,dt*5);if(n!==q.n){q.n=n;plink(n%11,'sine',.05,.2);if(last)$('#gwC').innerHTML=`<b>${fmtDate(last.p.k)}</b>${n} grown`}wV=gWorld(c,w,h,wS.x,{n,pop:f>=L.length?1:f%1*1.4,nov:1});if(q.t>q.d+.5){wS.tl=null;$('#gwP').textContent='Watch it grow';wCard()}return}
  if(!wS.drag){wS.x+=wS.v*dt;wS.v*=Math.pow(.02,dt)}wS.x=clamp(wS.x,0,mx);wV=gWorld(c,w,h,wS.x,{});
});
/* ----- the same garden in three dimensions. It loads when you get near it; without WebGL the drawing above stays ----- */
let g3=null,g3L=0,g3N=3,g3V=false,g3T=null,g3H='',g3F=[0,0],g3A=0,g3T0=0;const g3C=document.createElement('canvas');g3C.className='gl3';g3C.setAttribute('role','img');g3C.setAttribute('aria-label','Your garden in three dimensions. Every full day of water is a plant.');
const g3Day=()=>{const m=realM();return clamp(Math.min((m-330)/80,(1120-m)/80),0,1)};
function g3Load(){if(g3L)return;g3L=1;try{const t=document.createElement('canvas');if(!t.getContext('webgl2'))return}catch(e){return}
  const s=document.createElement('script');s.src='garden3d.js';s.onload=()=>{try{g3=GARDEN3D.create(g3C,{lite:Math.min(innerWidth,innerHeight)<700});g3Host();g3Sync();renderGPage();farmStrip()}catch(e){console.warn('garden',e);g3Off()}};document.head.append(s)}
function g3Off(){g3=null;g3C.remove();for(const q of['#cGard','#cWorld'])$(q).classList.remove('hide')}
g3C.addEventListener('webglcontextlost',e=>{e.preventDefault();g3Off()});
/* one canvas, and it moves to whichever page shows the garden */
function g3Host(){if(!g3)return;const v=view==='garden'?'walk':'home';if(g3H===v)return;const old=$(v==='walk'?'#cWorld':'#cGard');for(const q of['#cGard','#cWorld'])$(q).classList.add('hide');old.after(g3C);const r=g3C.getBoundingClientRect();if(r.width){g3.size(r.width,r.height);g3.mode(v);g3H=v;g3N=4}}
function g3Sync(){if(!g3)return;const G=garden(),t=today(),nc=clean30(),nt=cleanAll(),k=tK(),sig=[G.sig,nc,nt,wR(k)>=1,wS.sel].join();if(g3.sg!==sig){g3.sg=sig;let o=0;const L=G.P.map(p=>[p,gBig(p)?0:o++]).filter(([p])=>!p.dead||daysBetween(pk(p.dead),t)<=30).map(([p,o])=>({id:p.k+p.kind,o,n:p.n,k:p.k,kind:p.kind,s:p.s,dead:p.dead?1:0,big:gBig(p)?1:0,age:p.kind==='tree'?clamp(daysBetween(pk(p.k),t)/21,0,1):1,sel:wS.sel===p.k+p.kind}));g3.set({plants:L,flies:Math.min(10,nc),honey:nt,picks:G.P.filter(p=>!gBig(p)&&p.n>31&&!giftAt(p.n)).map(p=>{const z=przAt(p.n,p.k);return{id:z.id,kind:z.kind,n:p.n}}),next:wR(k)>=1?null:przNow(),cols:4+(nt>=14)+(nt>=30)+(nt>=60)+(nt>=100),full:G.full,r:wR(k),gifts:GIFTS,day:g3Day(),dry:wThirst()});}g3.hour(g3Day(),wThirst());g3.today(seedNow(),wR(k));g3N=4}
g3C.pick=()=>g3&&g3.near().map(p=>[p.id,...g3.xy(p).map(Math.round)]).concat(g3.items().map(p=>[p.id,...g3.xy(p).map(Math.round)]));
/* what a full day brings: the camera goes there and it springs up */
let gPq=0;function gPrize(){const p=przAt(garden().full,tK());if(p&&!RM)gPq=[p.id,Date.now()]}
new ResizeObserver(()=>{if(!g3)return;const r=g3C.getBoundingClientRect();if(r.width&&(Math.abs(r.width-g3.V.w)>1||Math.abs(r.height-g3.V.h)>1)){g3.size(r.width,r.height);g3N=4}}).observe(g3C);
new IntersectionObserver(e=>{g3V=e[e.length-1].isIntersecting}).observe(g3C);
{const near=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){near.disconnect();g3Load()}},{rootMargin:'700px'});near.observe($('#tank'));near.observe($('#wld'))}
setInterval(()=>{if(g3&&g3V)g3Sync()},60000);
/* a small live picture of the farm near the top of Today, kept so it is there at once next time */
let fsT=0;function farmStrip(){const k=tK(),z=przNow(),r=wR(k),dn=r>=1;$('#fsT').textContent=dn?z?`${cap(z.t)}, earned`:'Full':z?cap(z.t):'Your farm';$('#fsS').textContent=dn?nextPrz()?`Next: ${nextPrz()}`:'Done for today':`${LT(DY(k).water)} of ${LT(wGoal(k))} L`;$('#fsB').style.width=`${Math.min(100,r*100)}%`;clearTimeout(fsT);if(g3)fsT=setTimeout(()=>{if(!g3||g3.V.pz||wS.tl||wS.drag||view!=='today'&&view!=='garden')return;const h=g3.V.mode;if(h!=='home')return;const c=g3.shot(720,300),u=c.toDataURL('image/jpeg',.8);$('#fsI').src=u;try{localStorage.setItem('planner.farm',u)}catch(e){}g3N=3},2600)}
try{const u=localStorage.getItem('planner.farm');if(u)$('#fsI').src=u}catch(e){}
$('#farmS').addEventListener('click',()=>{plink(5);go('garden')});setTimeout(()=>(window.requestIdleCallback||setTimeout)(g3Load),2500);
ticks.push((dt,ts)=>{
  if(!g3||!g3V||document.hidden)return;const V=g3.V;if(gPq&&Date.now()-gPq[1]>1300){const id=gPq[0],ok=Date.now()-gPq[1]<12e4;gPq=0;if(ok){g3Sync();g3.prize(id)}}const q=wS.tl,mv=wS.drag||V.pz||Math.abs(V.tx-V.x)+Math.abs(V.tz-V.z)>.01||gS.rain>0||q;if(RM&&g3N<=0&&!mv)return;
  /* the frame clock runs on even when we skip, so an idle farm is measured too; left alone it slows down to spare the battery */
  g3A=lerp(g3A||16,dt*1000,.03);if(!RM&&g3A>30&&(g3.q||0)<2){g3.q=(g3.q||0)+1;g3A=16;g3.size(V.w,V.h,[1.4,1][g3.q-1])}
  if(mv)g3T0=ts;if(!mv&&ts-g3F[0]<(ts-g3T0>2e4?64:30))return;const d=Math.min(.06,(ts-g3F[0])/1000||.016);g3F[0]=ts;g3N--;
  if(gS.rain>0)gS.rain-=d;
  if(q){const L=g3.D.plants;q.t+=RM?.05:d;const f=clamp(q.t/q.d,0,1)*L.length,n=Math.min(L.length,Math.floor(f)+1),p=L[n-1];if(n!==q.n){q.n=n;plink(n%11,'sine',.05,.2);if(p)$('#gwC').innerHTML=`<b>${fmtDate(p.k)}</b>${n} grown`}g3.reveal(n,f>=L.length?1:f%1*1.3);if(q.t>q.d+.6){wS.tl=null;g3.reveal(1e9,1);$('#gwP').textContent='Watch it grow';wCard()}}
  else if(view==='garden'&&!wS.drag&&Math.abs(wS.v)+Math.abs(wS.vy||0)>4){V.tx+=wS.v*g3.span()*d;V.tz+=(wS.vy||0)*g3.span()*1.6*d;g3.clamp();wS.v*=Math.pow(.02,d);wS.vy=(wS.vy||0)*Math.pow(.02,d)}
  g3.frame(RM?0:d,RM&&!q);
});
{const el=$('#wld'),cv=$('#cWorld');
const PT=new Map();let pin=0;
el.addEventListener('pointerdown',e=>{if(e.target.closest('.wBtm')||wS.tl)return;PT.set(e.pointerId,[e.clientX,e.clientY]);if(PT.size===2&&g3){const[a,b]=[...PT.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1])/1*g3.V.zm;if(wS.drag)wS.drag.m=99;return}wS.drag={x:e.clientX,y:e.clientY,o:g3?g3.V.tx:wS.x,z:g3?g3.V.tz:0,t:e.timeStamp,m:0,lx:e.clientX,ly:e.clientY};wS.v=wS.vy=0});
el.addEventListener('wheel',e=>{if(!g3||!e.ctrlKey&&!e.metaKey)return;e.preventDefault();g3.V.zm*=1+e.deltaY*.004;g3.clamp()},{passive:false});
addEventListener('pointermove',e=>{if(!PT.has(e.pointerId))return;PT.set(e.pointerId,[e.clientX,e.clientY]);const d=wS.drag;if(PT.size>1){if(g3&&pin){const[a,b]=[...PT.values()];g3.V.zm=pin/Math.max(30,Math.hypot(a[0]-b[0],a[1]-b[1]));g3.clamp()}return}if(!d||wS.tl)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.m=Math.max(d.m,Math.hypot(dx,dy));if(d.m>6){const q=Math.max(8,e.timeStamp-d.t)/1000;wS.v=-(e.clientX-d.lx)/q;wS.vy=-(e.clientY-d.ly)/q;if(g3){const k=g3.span();g3.V.tx=d.o-dx*k;g3.V.tz=d.z-dy*k*1.6;g3.clamp()}else wS.x=d.o-dx}d.lx=e.clientX;d.ly=e.clientY;d.t=e.timeStamp});
addEventListener('pointercancel',e=>{PT.delete(e.pointerId);wS.drag=null});
addEventListener('pointerup',e=>{const had=PT.size;PT.delete(e.pointerId);const d=wS.drag;if(!d)return;if(had>1){wS.drag=null;wS.v=wS.vy=0;return}wS.drag=null;if(d.m>6||wS.tl||!el.contains(e.target))return;
  if(g3){const r=g3C.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,q=[...g3.near(),...g3.items()].map(p=>{const s=g3.xy(p);return{p,d:Math.hypot(s[0]-x,(s[1]-y)*.75)*(p.kind==='tree'?.8:p.g?.75:1),z:s[2]}}).filter(q=>q.d<58).sort((a,b)=>a.d-b.d)[0];wS.sel=q?q.p.id:null;if(q){plink(6);g3.V.tx=q.p.x;g3.V.tz=q.p.z+.3;g3.clamp()}else plink(1);g3Sync();wCard();return}
  const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,q=wV.map(q=>({q,d:Math.hypot(q.sx-x,(q.y-(gBig(q.p)?50:32)*q.z-y)*.8)})).sort((a,b)=>a.d-b.d)[0];wS.sel=q&&q.d<60?q.q.p.k+q.q.p.kind:null;plink(q&&q.d<60?6:1);wCard()})}
const ltr=g=>`${LT(g)} L`;
function wCard(){
  const G=garden(),p=wS.sel&&G.P.find(p=>p.k+p.kind===wS.sel),el=$('#gwC');if(wS.tl)return;
  const pk2=wS.sel&&/^x\d/.test(wS.sel)&&G.P.find(p=>!gBig(p)&&'x'+p.n===wS.sel),gf=wS.sel==='honey'?0:pk2?[0,pk2.n,przAt(pk2.n,pk2.k).t]:wS.sel&&GIFTS.find(g=>g[0]===wS.sel);if(wS.sel==='honey'){const n=cleanAll();el.innerHTML=`<b>${n} ${n===1?'jar':'jars'} of honey</b>One for every day without added sugar. They never go away.`;return}if(gf){const p=G.P.find(p=>p.n===gf[1]&&!gBig(p));el.innerHTML=`<b>${cap(gf[2])}</b>Full day ${gf[1]}${p?`, ${fmtDate(p.k)}. ${ltr(p.l)} brought it back`:''}.`;return}
  if(!p){const d=G.P.filter(p=>p.dead&&daysBetween(pk(p.dead),today())<30).pop(),n=3-G.run%3,k=tK(),dn=wR(k)>=1,z=przNow(),nz=nextPrz(),lf=wGoal(k)-(DY(k).water||0);el.innerHTML=dn?`<b>${z?cap(z.t):'Full'}, earned today</b>${nz?`Next full day: ${nz}.`:''} Drag to look around.`:`<b>${z?`Today brings ${z.t}`:`${ltr(lf)} to the next flower`}</b>${ltr(lf)} to go.${d?` Your ${GNM[d.kind]} comes back after ${n} more full ${n===1?'day':'days'} in a row.`:' Drag to look around, tap anything.'}`;return}
  const d=DY(p.k),w=wd(p.k),x=[p.kind==='tree'||p.kind==='pond'||p.kind==='lamp'?`${p.run} full days in a row`:`${ltr(p.l)} that day`,w.r!=null?`recovery ${w.r}%`:'',sess(p.k).map(t=>TN[t]||t).join(' and '),d.mood?`felt ${MO[d.mood-1][0].toLowerCase()}`:'',d.sg===1?'no added sugar':''].filter(Boolean).join(', '),g=(d.good||[])[0];
  el.innerHTML=`<b>${cap(GNM[p.kind])}, ${fmtDate(p.k)}</b>${esc(x)}.${g?` Good: ${esc(cutT(String(g),60))}.`:''}${p.dead?` Lost on ${fmtDate(p.dead)}.`:p.back?` Came back on ${fmtDate(p.back)}.`:''}`;
}
$('#gwP').addEventListener('click',()=>{const n=garden().P.length;if(wS.tl){wS.tl=null;$('#gwP').textContent='Watch it grow';if(g3){g3.reveal(1e9,1);g3N=4}wCard();return}if(!n){toast('Nothing has grown yet. Fill today first');return}wS.sel=null;wS.x=0;if(g3){g3Sync();g3.V.x=g3.V.tx=0}wS.tl={t:0,d:clamp(n*.28,2.5,16),n:0};$('#gwP').textContent='Stop'});
$('#gwI').addEventListener('click',async()=>{
  const cv=document.createElement('canvas'),w=1080,h=1350;cv.width=w;cv.height=h;const c=cv.getContext('2d'),G=garden();if(g3)c.drawImage(g3.shot(w,h),0,0);else{const z=1.7,W2=w/z;c.save();c.scale(z,z);gWorld(c,W2,h/z,clamp(wS.x+(($('#cWorld').clientWidth||390)-W2)/2,-20,Math.max(0,wS.W-W2)),{pad:44,hor:.42,D:0,pic:1});c.restore()}
  const g=c.createLinearGradient(0,0,0,420);g.addColorStop(0,'rgba(8,14,34,.6)');g.addColorStop(1,'rgba(8,14,34,0)');c.fillStyle=g;c.fillRect(0,0,w,420);c.fillStyle='#fff';c.textAlign='left';c.font='500 118px Unbounded,sans-serif';c.fillText(G.full,70,180);c.font='600 40px Onest,sans-serif';c.fillText(`full ${G.full===1?'day':'days'} of water since ${fmtDate(cfg.gd.t0)}`,74,244);
  const b=await new Promise(r=>cv.toBlob(r,'image/png'));if(!b)return;const f=new File([b],'my-garden.png',{type:'image/png'});try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='my-garden.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),3e4);toast('Picture saved');
});
$('#gOpen').addEventListener('click',()=>{plink(5);go('garden')});$('#wRun').addEventListener('click',()=>go('garden'));
/* when to drink the rest: halves of a litre, spaced over what is left of the day, never more than 750 ml an hour */
function drinkPlan(){const k=tK(),v=DY(k).water||0,full=(wGoal(k)-v)*250,[a,z]=wDay(),wl=DY(k).wl||[],lst=wl.length?wl[wl.length-1][0]:0,now=Math.max(logM(),a),from=Math.max(now,lst?logM()-(Date.now()-lst)/6e4+45:now),end=z-60,mk=left=>{const n=Math.ceil(left/500),gp=(end-from)/n;return end<=from||gp<40?null:Array.from({length:n},(_,i)=>[from+gp*i,Math.round(Math.min(500,left-i*500)/10)*10])};if(full<=0)return[];const P=mk(full);if(P)return P;const h=full-wGoal(k)*125;const H=h>0&&mk(h);if(H)H.half=1;return H||null}
function waterFacts(){
  const K=lastK(43).slice(1).filter(k=>k>cfg.gd.t0&&(DY(k).water||0)>0),D=Array.from({length:7},()=>[]);for(const k of K)D[pk(k).getDay()].push(DY(k).water/4);const avg=D.map(x=>x.length?mean(x):null),F=[],mins=t=>{const d=new Date(t),m=d.getHours()*60+d.getMinutes();return m<cfg.set.roll*60?m+1440:m};
  const FW=K.filter(k=>(DY(k).wl||[]).length>1).map(k=>[mins(Math.min(...DY(k).wl.map(x=>x[0]))),wR(k)>=1,k]);
  const known=avg.filter(x=>x!=null);if(known.length>4&&K.length>=14){const lo=avg.indexOf(Math.min(...known)),hi=avg.indexOf(Math.max(...known));if(avg[hi]-avg[lo]>.4)F.push(`${DL[lo]} is your driest day, ${avg[lo].toFixed(1)} L on average. ${DL[hi]} is the best, ${avg[hi].toFixed(1)} L.`)}
  if(FW.length>=8){const s=FW.map(x=>x[0]).sort((a,b)=>a-b),md=s[Math.floor(s.length/2)],E=FW.filter(x=>x[0]<=md),La=FW.filter(x=>x[0]>md),p=L=>L.length?Math.round(L.filter(x=>x[1]).length/L.length*100):null,a=p(E),b=p(La);F.push(`Your first drink usually comes around ${fmtT(Math.round(md/15)*15%1440)}.${La.length>=3&&E.length>=3&&Math.abs(a-b)>=15?` Days that started by then were full ${a}% of the time, later ones ${b}%.`:''}`);
    const tot=K.flatMap(k=>DY(k).wl||[]),lt=tot.filter(x=>mins(x[0])>=1200).reduce((q,x)=>q+x[1],0)/Math.max(1,tot.reduce((q,x)=>q+x[1],0));if(lt>.4)F.push(`${Math.round(lt*100)}% of your water comes after 8pm. One bottle before 3pm would take the pressure off the evening.`)}
  return{avg,F,n:K.length};
}
function renderGPage(){
  g3Host();farmStrip();if(view!=='garden')return;const G=garden(),k=tK(),cur=seedNow(),fullB=G.full-(wR(k)>=1?1:0),done=wR(k)>=1;
  $('#gwN').textContent=G.full;$('#gwS').textContent=`full ${G.full===1?'day':'days'}, ${G.alive} ${G.alive===1?'plant':'plants'}`;$('#gwR').textContent=G.rain;wCard();
  const open=SEEDS.filter(x=>x[1]<=fullB).length;$('#gwU').textContent=`${open} of ${SEEDS.length} kinds`;
  const sg=[cur,open,done,!!g3].join();if($('#gwK').dataset.s!==sg){$('#gwK').dataset.s=sg;$('#gwK').innerHTML=SEEDS.map(([i,n])=>`<button data-k="${i}" class="${i===cur?'on':''}" aria-pressed="${i===cur}"${n>fullB||done?n>fullB?' disabled':' data-done':''}><canvas width="136" height="156"></canvas>${n>fullB?`${n-fullB} more`:cap(GNM[i])}</button>`).join('');if(g3&&!g3T){g3T=g3.thumbs(SEEDS.map(x=>x[0]),156);g3N=4}document.querySelectorAll('#gwK canvas').forEach((cv,i)=>{const c=cv.getContext('2d');if(g3){const t=g3T[SEEDS[i][0]];c.drawImage(t,(136-t.width)/2,0);return}c.setTransform(2,0,0,2,0,0);gFlower(c,34,77,54,SEEDS[i][0],0,0,1.15,false)})}
  const[a,z]=wDay(),A=Math.min(a,...(DY(k).wl||[]).map(x=>{const d=new Date(x[0]),m=d.getHours()*60+d.getMinutes();return m<cfg.set.roll*60?m+1440:m})),X=m=>clamp((m-A)/(z-A),0,1)*92+4,wl=DY(k).wl||[];
  $('#dkL').innerHTML=wl.map(([t,ml])=>{const d=new Date(t),m0=d.getHours()*60+d.getMinutes(),m=m0<cfg.set.roll*60?m0+1440:m0;return`<i style="left:${X(m)}%;height:${clamp(ml/18,8,40)}px" title="${ml} ml at ${fmtT(m0)}"></i>`}).join('')+`<u style="left:${X(logM())}%"></u><span style="left:7%">${fmtT(Math.round(A)%1440)}</span><span style="left:92%">${fmtT(Math.round(z)%1440)}</span>`;
  const P=drinkPlan();$('#dkN').innerHTML=(P&&P.half?'<span class="sub" style="flex-basis:100%">All of it is too much this late. This keeps every plant alive.</span>':'')+(P===null?'<span class="sub">Too late to catch up safely. One glass, and a fresh start tomorrow.</span>':P.length?P.map(([m,ml],i)=>`<button class="chip${i?'':' ex'}" data-ml="${ml}"${i?' disabled':''} style="--c:${COL.sky}"><b>${ml} ml</b><em>${m-logM()<8?'now':fmtT(Math.round(m/5)*5%1440)}</em></button>`).join(''):'<span class="sub">Done for today. Drink only if you are thirsty.</span>');
  $('#gwB').textContent=`${cfg.gd.b||750} ml`;$('#gwB').dataset.ml=cfg.gd.b||750;if(document.activeElement!==$('#dkB'))$('#dkB').value=cfg.gd.b||750;
  const F=waterFacts(),mx=Math.max(cfg.set.water/4,...F.avg.map(x=>x||0));$('#wkB').setAttribute('aria-label','Average litres by weekday');$('#wkB').innerHTML=Array.from({length:7},(_,i)=>(cfg.set.ws+i)%7).map(d=>{const v=F.avg[d],r=v==null?0:v/(cfg.set.water/4);return`<div><i style="height:${r?v/mx*100:0}%;--c:${v==null?'rgba(255,255,255,.12)':r>=1?COL.mint:r>=.75?COL.sky:COL.sun}"></i>${DN[d]}</div>`}).join('');
  $('#wkT').innerHTML=F.F.length?F.F.map(esc).join('<br>'):`After two weeks of logging, this shows which days and hours let you down. ${F.n} ${F.n===1?'day':'days'} so far.`;
  const R=[],bar=(n,v,t,c)=>R.push(`<div>${n}<span>${v} of ${t}</span><span class="tgb" style="--c:${c}"><i style="width:${v/t*100}%"></i></span></div>`),ns=SEEDS.find(x=>x[1]>G.full),nm=[7,14,21,30,50,75,100].find(x=>x>G.run),dead=G.P.some(p=>p.dead&&daysBetween(pk(p.dead),today())<30);
  if(dead)bar('A lost plant comes back',G.run%3,3,COL.coral);if(G.rain<3)bar('A barrel of rain',G.full%5,5,COL.sky);if(ns)bar(`${cap(GNM[ns[0]])} seeds`,G.full,ns[1],COL.lilac);if(nm)bar(`${'A tree'}, full days in a row`,G.run,nm,COL.mint);const GN=GIFTS.filter(g=>g[1]>G.full).slice(0,5);if(G.full>=26)GN.unshift([0,Math.max(32,G.full+1),'A prize you pick, almost every full day']);pickUI();$('#gwX').innerHTML=GN.map(g=>{const n=g[1]-G.full;return`<div>${cap(g[2])}<span>${n===1?done?'next full day':'today':`${n} full days`}</span></div>`}).join('')+R.join('');
}
/* from day 32: two cards, one prize */
function pickUI(){const z=przNow(),el=$('#gwP2'),on=z&&z.pick;el.classList.toggle('hide',!on);if(!on)return;const k=tK(),sg=[k,z.kind,!!g3].join();if(el.dataset.s===sg)return;el.dataset.s=sg;$('#gwP3').innerHTML=pairOf(k).map(id=>`<button data-p="${id}" class="${id===z.kind?'on':''}" aria-pressed="${id===z.kind}"><canvas width="240" height="180"></canvas>${cap(prT(id))}</button>`).join('');if(g3)$('#gwP3').querySelectorAll('canvas').forEach((c,i)=>{const t=g3.propThumb(pairOf(k)[i],240,180);c.getContext('2d').drawImage(t,0,0)});g3N=4}
$('#gwP3').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.gp=b.dataset.p});plink(7);buzz(12);if(g3)g3.sg='';renderWater();if(wR(tK())>=1)gPrize();toast(`Today's prize: ${prT(b.dataset.p)}`,s)});
$('#gwD').addEventListener('click',e=>{const b=e.target.closest('[data-ml]');if(b)addWater(+b.dataset.ml,tK())});
$('#gwK').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.done!=null){toast('Today is already planted. Pick again tomorrow');return}const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.gs=b.dataset.k});plink(7);buzz(12);renderWater();toast(`Today grows a ${GNM[b.dataset.k]}`,s)});
$('#dkN').addEventListener('click',e=>{const b=e.target.closest('[data-ml]');if(b)addWater(+b.dataset.ml,tK())});
$('#dkF').addEventListener('submit',e=>{e.preventDefault();const v=Math.round(+$('#dkB').value);if(!(v>=100&&v<=2000))return;const s=snapshot(['cfg']);mutCfg(c=>{c.gd={...c.gd,b:v}});$('#dkB').blur();renderWater();toast(`${v} ml is on your garden buttons now`,s)});
