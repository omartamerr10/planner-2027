/* ---------- water: a garden that lives on what you drink ----------
   d.water counts 250 ml glasses, d.wl keeps each drink [time, ml]. The garden is worked out from the days, never stored:
   reach the goal and something new grows for good, under three quarters it wilts, under half (or two dry days in a row) a plant dies */
const LT=g=>String(Math.round((g||0)/4*100)/100),wGoal=k=>DY(k).wg||cfg.set.water,wR=k=>(DY(k).water||0)/wGoal(k);
const GKIND=['daisy','sun','tulip','lav','poppy','bell'],GMARK={7:'tree',14:'pond',21:'tree',30:'lamp',50:'tree',75:'tree',100:'tree'},hsh=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;return(h^h>>>15)>>>0};
let gdC=null;
function garden(){
  const t=tK(),t0=cfg.gd.t0,sig=[t,cfg.gd.t0,cfg.set.water,Object.keys(days).reduce((a,k)=>k>=t0?a+(DY(k).water||0)*(+k.slice(8)+31*+k.slice(5,7)):a,0)].join();if(gdC&&gdC.sig===sig)return gdC;
  const P=[];let dry=0,run=0,best=0,lost=0,last=null;
  for(let k=t0;k<=t;k=key(addD(pk(k),1))){
    const r=wR(k);
    if(r>=1){run++;best=Math.max(best,run);dry=0;P.push({k,kind:GKIND[hsh(k)%GKIND.length],s:hsh(k)});const m=GMARK[run]||(run>100&&run%25===0?'tree':0);if(m)P.push({k,kind:m,s:hsh(k+m)});last={k,t:'grew'};continue}
    if(k===t||k===t0)continue;/* today is still open, and the first day is free */
    run=0;if(r>=.75){last={k,t:'held'};continue}dry++;
    if(r<.5||dry>1){const q=P.findLast(p=>!p.dead&&!['tree','pond','lamp'].includes(p.kind))||P.findLast(p=>!p.dead&&p.kind==='tree');if(q){q.dead=k;lost++}last={k,t:q?'died':'dry'}}else last={k,t:'dry'};
  }
  return gdC={sig,P,dry,run,best,lost,last,alive:P.filter(p=>!p.dead).length};
}
/* how far into the waking day it is, so the garden knows if you are behind */
const wDay=()=>{const s=wd(tK()).s,n=typeof NP==='function'?NP():{q1:480,q0:60},up=m=>m<cfg.set.roll*60?m+1440:m;let a=s&&s.w!=null?s.w:up(n.q1),z=up(n.q0);if(z<=a+360)z=a+900;return[a,z]};
const wPace=()=>{const[a,z]=wDay();return clamp((logM()-a)/(z-a-90),0,1)};
const wThirst=()=>{const r=wR(tK());if(r>=1)return 0;return clamp((wPace()-r-.08)*1.5+Math.min(.45,garden().dry*.3)*(1-r),0,1)};
const hx=h=>h[0]==='r'?h.slice(4,-1).split(',').map(Number):[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixC=(a,b,t)=>{const A=hx(a),B=hx(b);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join()})`};
const gS={th:null,rain:0,drops:[],bump:{x:0,v:0},r:{x:null,v:0},puff:[],hit:0};
function gFlower(c,x,y,h,kind,D,sway,open,dead){
  const st=mixC(dead?'#7d6a50':'#4fae5a','#8b7440',D),bend=(dead?1.25:D*1.05)*((x*7|0)%2?1:-1)+sway*(1-D*.6),tx=x+Math.sin(bend)*h*.62,ty=y-h*(1-Math.abs(bend)*.36),w=Math.max(1.4,h*.045);
  c.strokeStyle=st;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y-h*.72,tx,ty);c.stroke();
  c.fillStyle=st;for(const[q,sd]of[[.28,1],[.46,-1]]){const lx=x+(tx-x)*q*q,ly=y-(y-ty)*q,L=h*.2;c.beginPath();c.moveTo(lx,ly);c.quadraticCurveTo(lx+sd*L*.5,ly-L*(.75-D*1.1),lx+sd*L,ly-L*(.45-D*1.1));c.quadraticCurveTo(lx+sd*L*.6,ly+L*.12,lx,ly);c.fill()}
  if(open<=0)return;const R=h*.17*open,br=(a,b)=>mixC(dead?'#8d7a63':a,b||'#94714a',dead?.4:D*.75);c.save();c.translate(tx,ty);c.rotate(bend*.9);
  if(kind==='tulip'){c.fillStyle=br('#ff7a8d');c.beginPath();c.moveTo(-R*.8,-R*.9);c.quadraticCurveTo(-R*1.1,R*.9,0,R);c.quadraticCurveTo(R*1.1,R*.9,R*.8,-R*.9);c.lineTo(R*.35,-R*.2);c.lineTo(0,-R*1.2);c.lineTo(-R*.35,-R*.2);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.ellipse(-R*.42,R*.1,R*.16,R*.5,.15,0,7);c.fill()}
  else if(kind==='lav'){for(let i=0;i<9;i++){c.fillStyle=br(i%2?'#b09bff':'#9379f2');const a=R*.42*(1-i*.07);c.beginPath();c.ellipse((i%2?1:-1)*a*.62,R*.9-i*R*.36,a,a*.8,0,0,7);c.fill()}}
  else if(kind==='bell'){c.fillStyle=br('#6cc5ff');for(const[a,b]of[[0,0],[-R*.9,R*.5],[R*.9,R*.62]]){c.beginPath();c.moveTo(a-R*.5,b+R*.55);c.quadraticCurveTo(a-R*.42,b-R*.7,a,b-R*.7);c.quadraticCurveTo(a+R*.42,b-R*.7,a+R*.5,b+R*.55);c.quadraticCurveTo(a,b+R*.28,a-R*.5,b+R*.55);c.fill()}}
  else{const S=kind==='sun',n=S?14:kind==='poppy'?5:11,pl=S?R*1.15:kind==='poppy'?R*1.05:R*1.1,pw=S?R*.26:kind==='poppy'?R*.62:R*.27;for(let i=0;i<n;i++){const a=i/n*6.283;c.save();c.rotate(a);c.fillStyle=br(S?(i%2?'#ffcf3f':'#ffb52e'):kind==='poppy'?(i%2?'#ff5d52':'#f2463f'):(i%2?'#ffffff':'#eef0ff'));c.beginPath();c.ellipse(0,-pl*.62,pw,pl*.55,0,0,7);c.fill();c.restore()}c.fillStyle=br(S?'#6b4020':kind==='poppy'?'#2b1c2c':'#ffcf3f');c.beginPath();c.arc(0,0,R*(S?.5:.34),0,7);c.fill()}
  c.restore();
}
function gTree(c,x,y,h,D,sway,seed){
  c.strokeStyle='#6d4b38';c.lineCap='round';c.lineWidth=h*.075;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+sway*4,y-h*.4,x+sway*10,y-h*.62);c.stroke();c.lineWidth=h*.035;for(const s of[-1,1]){c.beginPath();c.moveTo(x+sway*4,y-h*.42);c.lineTo(x+s*h*.2+sway*9,y-h*.62);c.stroke()}
  const pk2=seed%3,A=['#59c47f','#ff9fc0','#7fd08a'][pk2],B=['#36995f','#e8739b','#4aa860'][pk2],n=D>.75?3:7;for(let i=0;i<n;i++){const a=i/7*6.283+seed%6,r=h*(.2+(i%3)*.02)*(1-D*.35),px=x+sway*12+Math.cos(a)*h*.17,py=y-h*.74+Math.sin(a)*h*.13;c.fillStyle=mixC(i%2?A:B,'#a07a43',D*.85);c.globalAlpha=.95;c.beginPath();c.arc(px,py,r,0,7);c.fill()}c.globalAlpha=1;c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.arc(x+sway*12-h*.1,y-h*.86,h*.1,0,7);c.fill();
}
scene($('#cGard'),(s,dt)=>{
  const{c,w,h}=s,G=garden(),k=tK(),r=clamp(wR(k),0,1.3);if(gS.r.x==null)gS.r.x=RM?r:0;spring(gS.r,r,9,5,dt);const want=wThirst();gS.th=gS.th==null?want:gS.th+(want-gS.th)*(RM?1:Math.min(1,dt*1.6));const D=gS.th,gr=gS.r.x;spring(gS.bump,0,120,7,dt);
  const m=realM(),day=clamp(Math.min((m-330)/80,(1120-m)/80),0,1),hor=h*(w<640?.44:.4),wd2=Math.max(.35,1-D*.6);
  let g=c.createLinearGradient(0,0,0,hor);g.addColorStop(0,mixC(mixC('#1c2a63','#3f93dc',day),mixC('#4a2f3a','#c08a52',day),D*.8));g.addColorStop(1,mixC(mixC('#5b6fb8','#b9e6ff',day),mixC('#8a5a48','#f0c98e',day),D*.8));c.fillStyle=g;c.fillRect(0,0,w,hor+30);
  if(day<.6){c.fillStyle='#fff';for(let i=0;i<34;i++){c.globalAlpha=(.6-day)*(.5+.5*Math.sin(T*1.3+i*2.1));c.fillRect((i*197)%997/997*w,(i*311)%887/887*hor*.8,1.7,1.7)}c.globalAlpha=1}
  const sx=w*.72,sy=hor*.5,sr=26+D*day*16;g=c.createRadialGradient(sx,sy,4,sx,sy,sr*3.4);const sc=day>.5?(D>.5?'255,170,80':'255,240,180'):'225,232,255';g.addColorStop(0,`rgba(${sc},.75)`);g.addColorStop(.3,`rgba(${sc},.24)`);g.addColorStop(1,`rgba(${sc},0)`);c.fillStyle=g;c.fillRect(sx-sr*3.4,sy-sr*3.4,sr*6.8,sr*6.8);c.fillStyle=`rgb(${sc})`;c.beginPath();c.arc(sx,sy,sr,0,7);c.fill();
  for(const[o,a,b,z]of[[0,'#5aa77c','#a98a58',26],[2.2,'#4b9a6b','#9a7a4a',12]]){c.fillStyle=mixC(mixC('#1d3f4a',a,.35+day*.65),b,D*.85);c.beginPath();c.moveTo(0,h);c.lineTo(0,hor);for(let x=0;x<=w+20;x+=20)c.lineTo(x,hor-z*.4-Math.sin(x/w*5+o)*z);c.lineTo(w,h);c.fill()}
  g=c.createLinearGradient(0,hor,0,h);g.addColorStop(0,mixC(mixC('#245a45','#5fbb68',.4+day*.6),'#b08d55',D*.9));g.addColorStop(1,mixC(mixC('#123a34','#2f7f4c',.4+day*.6),'#7a5a38',D*.9));c.fillStyle=g;c.beginPath();c.moveTo(0,h);c.lineTo(0,hor+12);c.quadraticCurveTo(w*.5,hor-10,w,hor+14);c.lineTo(w,h);c.fill();
  if(D>.25){c.strokeStyle=`rgba(60,38,20,${(D-.25)*.75})`;c.lineWidth=1.6;for(let i=0;i<16;i++){const x=(i*271)%983/983*w,y=hor+30+(i*149)%761/761*(h-hor-60);c.beginPath();c.moveTo(x,y);c.lineTo(x+14,y+5);c.lineTo(x+25,y-3);c.moveTo(x+14,y+5);c.lineTo(x+17,y+15);c.stroke()}}
  const by=$('.gPad').offsetHeight+(w<640?36:42),y1=h-by-6,y0=hor+20,sway=RM?0:Math.sin(T*.9)*.05,bp=gS.bump.x;
  /* every plant keeps its own place: farther rows are smaller */
  const F=G.P.filter(p=>!p.dead||daysBetween(pk(p.dead),today())<=3),big=F.filter(p=>['tree','pond','lamp'].includes(p.kind)).slice(-12),sm=F.filter(p=>!['tree','pond','lamp'].includes(p.kind)).slice(-54),L=[...big,...sm].map((p,i)=>{const bg=big.includes(p),j=G.P.indexOf(p),u=(j*.7548777+.13)%1,v=bg?(j*.5698403)%1*.22:.12+(j*.5698403+.05)%1*.88;return{p,bg,x:bg?w*(.06+u*.88):w*(.05+u*.9),y:y0+(y1-y0)*v,z:.55+v*.6}}).map(q=>{if(!q.bg&&q.y>y1-52&&Math.abs(q.x-w/2)<64)q.x=w/2+(q.x<w/2?-1:1)*(66+(q.p.s%40));return q}).sort((a,b)=>a.y-b.y);
  const pond=L.find(q=>q.p.kind==='pond');if(pond){const px=w*.24,py=y0+(y1-y0)*.42,rx=Math.min(110,w*.2);c.fillStyle=mixC('#4aa9e8','#a08a62',D*.8);c.beginPath();c.ellipse(px,py,rx*wd2,rx*.24*wd2,0,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.5;for(let i=0;i<3;i++){const q=(T*.25+i/3)%1;c.globalAlpha=(1-q)*.6;c.beginPath();c.ellipse(px,py,rx*q*wd2,rx*.24*q*wd2,0,0,7);c.stroke()}c.globalAlpha=1}
  for(const q of L){const a=RM?0:Math.sin(T*1.1+q.x*.03)*.07+bp*.004*(q.x>w/2?1:-1),H=(q.p.kind==='sun'?74:q.p.kind==='lav'?60:54)*q.z*(w<640?.92:1.12);
    if(q.p.kind==='tree')gTree(c,q.x,q.y+6,(w<640?104:136)*q.z*1.25,D,a,q.p.s);else if(q.p.kind==='lamp'){c.strokeStyle='#30384f';c.lineWidth=3;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x,q.y-58);c.stroke();const lg=c.createRadialGradient(q.x,q.y-64,2,q.x,q.y-64,34);lg.addColorStop(0,`rgba(255,220,140,${.95-day*.5})`);lg.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=lg;c.beginPath();c.arc(q.x,q.y-64,34,0,7);c.fill();c.fillStyle='#ffe9b8';c.beginPath();c.arc(q.x,q.y-64,6,0,7);c.fill()}else if(q.p.kind!=='pond')gFlower(c,q.x,q.y,H,q.p.kind,D,a,1,!!q.p.dead)}
  /* today's plant, in front: it is as tall as the day is full */
  const tx=w/2,ty=y1+2,pw=74,ph=38,gk=GKIND[hsh(k)%GKIND.length],full=gr>=.985,hh=(w<640?118:150)*(.06+.94*Math.min(1,gr));if(full&&!RM){const o=c.createRadialGradient(tx,ty-hh,6,tx,ty-hh,96);o.addColorStop(0,`rgba(255,236,150,${.4+.1*Math.sin(T*2)})`);o.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=o;c.fillRect(tx-96,ty-hh-96,192,192)}
  if(gr>.02)gFlower(c,tx,ty-ph+6,hh,gk,D,(RM?0:Math.sin(T*1.3)*.06)+bp*.004,clamp((gr-.62)/.38,0,1),false);else{c.fillStyle='#4fae5a';c.beginPath();c.arc(tx,ty-ph+2,3,0,7);c.fill()}
  g=c.createLinearGradient(tx-pw/2,0,tx+pw/2,0);g.addColorStop(0,'#c9643f');g.addColorStop(.35,'#f08a5c');g.addColorStop(1,'#a94c30');c.fillStyle=g;c.beginPath();c.moveTo(tx-pw/2+5,ty-ph+8);c.lineTo(tx-pw/2+13,ty);c.lineTo(tx+pw/2-13,ty);c.lineTo(tx+pw/2-5,ty-ph+8);c.fill();c.beginPath();c.roundRect(tx-pw/2,ty-ph,pw,11,5);c.fill();c.fillStyle='rgba(255,255,255,.2)';c.fillRect(tx-pw/2+6,ty-ph+2,pw-12,2);
  /* sugar-free days bring butterflies */
  const nb=Math.min(8,sgRun());for(let i=0;i<nb;i++){const a=T*(.32+i*.05)+i*1.9,x=w*(.5+.42*Math.sin(a*.8+i)),y=hor+(y1-hor)*(.28+.26*Math.sin(a*1.3+i*2))-14,f=RM?.8:Math.abs(Math.sin(T*9+i))*.9+.1,C=[COL.sun,COL.lilac,COL.coral,COL.sky][i%4];c.save();c.translate(x,y);c.rotate(Math.sin(a)*.4);c.fillStyle=C;for(const sd of[-1,1]){c.beginPath();c.ellipse(sd*5.5*f,-3,6*f,6.5,sd*.5,0,7);c.ellipse(sd*4*f,4,4.4*f,4.6,-sd*.4,0,7);c.fill()}c.fillStyle='#1c1830';c.fillRect(-.9,-6,1.8,12);c.restore()}
  if(gS.rain>0&&!RM){gS.rain-=dt;c.fillStyle='rgba(236,243,255,.92)';const cx=w/2,cy=Math.max(118,hor*.62),a=clamp(gS.rain*2,0,1)*clamp((gS.len-gS.rain)*4,0,1);c.globalAlpha=a;for(const[ox,oy,cr]of[[-46,6,24],[-16,-8,33],[20,-4,29],[50,8,22]]){c.beginPath();c.arc(cx+ox,cy+oy,cr,0,7);c.fill()}c.globalAlpha=1;for(let i=0;i<dt*240;i++)gS.drops.push({x:cx+(Math.random()-.5)*150,y:cy+22,v:330+Math.random()*160})}
  c.strokeStyle='#d4efff';c.lineWidth=2;gS.drops=gS.drops.filter(d=>{d.y+=d.v*dt;d.v+=500*dt;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x,d.y-11);c.stroke();if(d.y>ty-ph){if(Math.random()<.3)gS.puff.push({x:d.x,y:ty-ph+4,vx:(Math.random()-.5)*70,vy:-60-Math.random()*50,t:0});return false}return true});
  c.fillStyle='#cfeaff';gS.puff=gS.puff.filter(p=>{p.t+=dt;p.vy+=320*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=1-p.t/.5;c.fillRect(p.x,p.y,2.4,2.4);return p.t<.5});c.globalAlpha=1;
  g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'rgba(8,14,34,.5)');g.addColorStop(1,'rgba(8,14,34,0)');c.fillStyle=g;c.fillRect(0,0,w,150);
});
let gK=null;const gDay=()=>gK&&gK!==tK()&&gK===key(addD(today(),-1))?gK:tK();
function renderWater(){
  const k=gDay(),t=tK(),old=k!==t,d=DY(k),v=d.water||0,go2=wGoal(k),r=v/go2,G=garden(),left=Math.max(0,go2-v),[a,z]=wDay(),hrs=Math.max(0,(z-logM())/60),fl=GKIND[hsh(t)%GKIND.length],nm={daisy:'daisy',sun:'sunflower',tulip:'tulip',lav:'lavender',poppy:'poppy',bell:'bluebell'}[fl];
  $('#wVal').innerHTML=`${LT(v)}<small>of ${LT(go2)} L${old?' yesterday':''}</small>`;
  const can=hrs*3,half=go2*.5-v;/* three glasses an hour is the most it will ever ask for */
  $('#wSay').textContent=old?'Forgot to log yesterday? Add it here, only what you really drank.':r>=1?`Today's ${nm} is in bloom. It stays.`:left>can&&hrs<3?`Too late to catch up safely. One glass now, and a fresh start tomorrow.`:half>0&&hrs<6&&G.alive?`${LT(half)} L more or a plant dies tonight.`:wThirst()>.55?`It is drying out. ${LT(left)} L to go.`:v?`${LT(left)} L to go and today's ${nm} opens.`:G.last&&G.last.k===key(addD(today(),-1))&&G.last.t==='died'?`A plant died last night. Start with 500 ml.`:`Today's seed is waiting. Start with 500 ml.`;
  $('#wRun').innerHTML=`<b>${G.run}</b>${G.run===1?'full day':'full days'} in a row<br>${G.alive} ${G.alive===1?'plant':'plants'} alive${G.lost?`, ${G.lost} lost`:''}`;
  $('#wWk').innerHTML=Array.from({length:7},(_,i)=>key(addD(today(),i-6))).map((q,i)=>{const x=wR(q);return`<button data-k="${q}" class="${q===k?'on':''}"${i<5?' disabled':''} aria-label="${esc(fmtDate(q))}, ${LT(DY(q).water)} litres"><i style="--v:${Math.min(100,x*100)}%;--c:${x>=1?COL.mint:x>=.75?COL.sky:x>=.5?COL.sun:COL.coral}"></i>${i===6?'Today':DN[pk(q).getDay()].slice(0,3)}</button>`}).join('');
  $('#wMinus').disabled=!v;$('#wMinus').style.opacity=v?1:.35;
}
function addWater(ml,k=gDay()){
  ml=Math.round(ml);if(!(ml>=20&&ml<=2000))return;const was=DY(k).water||0,s=snapshot(['d'+k]),now=Date.now(),g0=wGoal(k),al=garden().alive;if(!cfg.gd.p)mutCfg(c=>{c.gd={...c.gd,p:1}});
  mutDay(k,d=>{d.water=Math.round(clamp((d.water||0)+ml/250,0,40)*100)/100;d.wg=cfg.set.water;if(k===tK())(d.wl=Array.isArray(d.wl)?d.wl:[]).push([now,ml])});
  const v=DY(k).water,hr=(DY(k).wl||[]).filter(x=>now-x[0]<36e5).reduce((a,x)=>a+x[1],0);gS.len=1+Math.min(1.6,ml/500);gS.rain=RM?0:gS.len;gS.bump.v+=40+ml/12;plink(clamp(Math.round(v/g0*10),0,10));buzz(12);
  renderWater();renderToday();renderHero();renderNums();renderLife();
  if(was<g0&&v>=g0){setTimeout(()=>{elBurst($('#wVal'),[COL.sky,COL.mint,COL.sun],54);plink(10)},900);const G=garden(),m=GMARK[G.run];toast(m?`${G.run} full days in a row. A new ${m==='lamp'?'lantern':m} in your garden`:`Full. A new flower stays in your garden`,s)}
  else toast(k===tK()&&hr>1000?`${(hr/1000).toFixed(1)} L within an hour is a lot. Sip slowly for a while`:`${ml} ml logged`,s);
}
const setWater=n=>n>0?addWater(n*250):unWater();
function unWater(){const k=gDay(),d0=DY(k);if(!d0.water)return;const s=snapshot(['d'+k]);mutDay(k,d=>{const L=Array.isArray(d.wl)?d.wl:[],x=L.pop();d.water=Math.max(0,Math.round(((d.water||0)-(x?x[1]/250:1))*100)/100)});plink(1);renderWater();renderToday();renderHero();renderNums();renderLife();toast('Took the last drink back',s)}
$('#wBtns').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ml)addWater(+b.dataset.ml);else if(b.id==='wMinus')unWater();else{$('#wF').classList.toggle('hide');if(!$('#wF').classList.contains('hide'))$('#wIn').focus()}});
$('#wF').addEventListener('submit',e=>{e.preventDefault();const v=+$('#wIn').value;if(!(v>=20&&v<=2000))return;addWater(v);$('#wIn').value='';$('#wIn').blur();$('#wF').classList.add('hide')});
$('#wWk').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;gK=b.dataset.k===tK()?null:b.dataset.k;plink(4);renderWater()});

/* ---------- added sugar: one honest answer a day ---------- d.sg 1 none, 2 some; d.sw what it was; d.cv a craving that is being waited out */
const SWT=[['soda','Soda or juice'],['choc','Chocolate'],['des','Dessert'],['cof','Sweet tea or coffee'],['sau','Sauce'],['snk','Packed snack'],['oth','Something else']];
const sgRun=()=>{let n=DY(tK()).sg===1?1:0;if(DY(tK()).sg===2)return 0;for(let i=1;i<400;i++){if(DY(key(addD(today(),-i))).sg!==1)break;n++}return n};
let sgAsk=null,sgT=0;
function setSug(v,k=tK()){const s=snapshot(['d'+k]);mutDay(k,d=>{if(d.sg===v&&v===1)delete d.sg;else d.sg=v;if(v===1)delete d.sw});const n=sgRun();if(v===1&&DY(k).sg){plink(7);buzz(15);elBurst($('#sugT h3'),[COL.mint,COL.sun],22);toast(n>1?`${n} days without added sugar`:'Clean day',s);sgAsk=null}else{sgAsk=v===2?k:null;if(v===2)toast('Logged. Tomorrow is a new one',s)}renderSug()}
function renderSug(){
  const k=tK(),d=DY(k),y=key(addD(today(),-1)),yq=!DY(y).sg&&y>=cfg.gd.t0&&Array.from({length:9},(_,i)=>key(addD(today(),-i-2))).some(q=>DY(q).sg),n=sgRun(),D=lastK(14).reverse(),A=D.filter(q=>DY(q).sg),ok=A.filter(q=>DY(q).sg===1).length,cv=d.cv&&Date.now()-d.cv<6e5?d.cv+6e5-Date.now():0;clearInterval(sgT);
  const by={};for(const q of lastK(30))for(const x of DY(q).sw||[])by[x]=(by[x]||0)+1;const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0],tn=top&&top[1]>=2?(SWT.find(x=>x[0]===top[0])||[])[1]:null;
  $('#sugT').innerHTML=`<div><h3>${d.sg===1?'No added sugar today':d.sg===2?'Some sugar today':'Added sugar today?'}</h3><p>${n>1?`${n} clean days in a row${n<9?', one butterfly each':''}. `:''}${A.length>3?`${ok} of your last ${A.length} days were clean. `:''}${tn?`Mostly it is ${tn.toLowerCase()}. `:''}${!A.length?'Soda, sweets, sugar in tea, honey and juice count. Fruit and plain milk do not.':''}</p></div><div class="row"><button class="btn${d.sg===1?' ok':''}" data-s="1" aria-pressed="${d.sg===1}">None</button><button class="btn" data-s="2" aria-pressed="${d.sg===2}">I had some</button><button class="btn ghost" data-s="c">${cv?'Stop waiting':'Craving it'}</button></div>${sgAsk||(d.sg===2&&!(d.sw||[]).length)?`<div class="sgX"><p style="margin:0 0 10px">What was it? It shows you where it sneaks in.</p><div class="lgc" style="--c:${COL.coral}">${SWT.map(([i,t])=>`<button data-w="${i}" class="${(DY(sgAsk||k).sw||[]).includes(i)?'on':''}">${t}</button>`).join('')}</div></div>`:''}${cv?`<div class="sgX"><h3 id="sgC" style="font-variant-numeric:tabular-nums"></h3><p style="margin:4px 0 12px">Wait it out, then decide. Meanwhile, one of these:</p><div class="lgc" style="margin:0"><button data-c="w">Drink 250 ml</button><button data-c="f">Eat a piece of fruit</button><button data-c="y">Greek yogurt, cinnamon</button><button data-c="b">Breathe for two minutes</button></div></div>`:''}${yq?`<div class="sgX row"><span style="flex:1">And yesterday?</span><button class="btn sm" data-y="1">None</button><button class="btn sm" data-y="2">I had some</button></div>`:''}<div class="sgD" role="img" aria-label="Last 14 days, ${ok} clean">${D.map(q=>`<i class="${DY(q).sg===1?'c':DY(q).sg===2?'h':''}" title="${esc(fmtDate(q))}"></i>`).join('')}</div>`;
  if(cv){const f=()=>{const x=Math.max(0,(DY(tK()).cv||0)+6e5-Date.now()),e=$('#sgC');if(!x||!e){clearInterval(sgT);if(!x)renderSug();return}e.textContent=`${Math.floor(x/6e4)}:${pad(Math.floor(x/1e3)%60)}`};f();sgT=setInterval(f,1000)}
}
$('#sugT').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.s==='c'){mutDay(tK(),d=>{if(d.cv&&Date.now()-d.cv<6e5)delete d.cv;else{d.cv=Date.now();d.cn=(d.cn||0)+1}});renderSug()}else if(x.s)setSug(+x.s);else if(x.y)setSug(+x.y,key(addD(today(),-1)));
  else if(x.w){const k=sgAsk||tK();mutDay(k,d=>{const L=d.sw=d.sw||[],i=L.indexOf(x.w);i<0?L.push(x.w):L.splice(i,1)});sgAsk=k;plink(3);renderSug()}
  else if(x.c==='w')addWater(250,tK());else if(x.c==='b')breatheStart();else if(x.c){toast('Good swap');plink(5)}});
