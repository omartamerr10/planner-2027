/* ---------- water: a garden that lives on what you drink ----------
   d.water counts 250 ml glasses, d.wl keeps each drink [time, ml]. The garden is worked out from the days, never stored:
   reach the goal and something new grows for good, under three quarters it wilts, under half (or two dry days in a row) a plant dies */
const LT=g=>String(Math.round((g||0)/4*100)/100),wGoal=k=>k===tK()?cfg.set.water:DY(k).wg||cfg.set.water,wR=k=>(DY(k).water||0)/wGoal(k);
/*@@NATURE*/
const GNM={daisy:'daisy',sun:'sunflower',tulip:'tulip',lav:'lavender',poppy:'poppy',bell:'bluebell',rose:'rose',jas:'jasmine',hib:'hibiscus',iris:'iris',lily:'lily',lotus:'lotus',moon:'moonflower',gold:'golden sunflower',tree:'tree',pond:'pond',lamp:'lantern'},gBig=p=>['tree','pond','lamp'].includes(p.kind);
let gdC=null;
function garden(){const t=tK(),t0=cfg.gd.t0;let n=0,x=0;for(const k in days){n++;x+=days[k].t||0}const sig=[t,t0,cfg.set.water,n,x].join();return gdC&&gdC.sig===sig?gdC:gdC={sig,...grow(k=>days[k],t0,t,cfg.set.water)}}
const prT=id=>(PICKS.find(x=>x[0]===id)||[])[1]||'';
/* the prize of full day n, which falls on day k: fixed at first, and from day 32 yours to pick */
const przAt=(n,k)=>{const g=giftAt(n);if(g)return{id:g[0],t:g[2],n};if(n<32)return null;const id=DY(k).gp||pairOf(k)[0];return{id:'x'+n,kind:id,t:prT(id),n,pick:1}},przNow=()=>{const G=garden(),k=tK();return przAt(G.full+(wR(k)>=1?0:1),k)},nextPrz=()=>{const G=garden(),n=G.full+1,g=giftAt(n);return g?g[2]:n>31?'a prize you pick':''};
const seedNow=()=>seedOf(DY(tK()),tK(),garden().full-(wR(tK())>=1?1:0));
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
  else if(GX[kind])GX[kind](c,R,br);
  else{const S=kind==='sun',n=S?14:kind==='poppy'?5:11,pl=S?R*1.15:kind==='poppy'?R*1.05:R*1.1,pw=S?R*.26:kind==='poppy'?R*.62:R*.27;for(let i=0;i<n;i++){const a=i/n*6.283;c.save();c.rotate(a);c.fillStyle=br(S?(i%2?'#ffcf3f':'#ffb52e'):kind==='poppy'?(i%2?'#ff5d52':'#f2463f'):(i%2?'#ffffff':'#eef0ff'));c.beginPath();c.ellipse(0,-pl*.62,pw,pl*.55,0,0,7);c.fill();c.restore()}c.fillStyle=br(S?'#6b4020':kind==='poppy'?'#2b1c2c':'#ffcf3f');c.beginPath();c.arc(0,0,R*(S?.5:.34),0,7);c.fill()}
  c.restore();
}
/* the ones you unlock */
const ptl=(c,n,l,w,col,o=0,y=.6)=>{for(let i=0;i<n;i++){c.save();c.rotate(i/n*6.283+o);c.fillStyle=typeof col==='function'?col(i):col;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w,-l*y,0,-l);c.quadraticCurveTo(-w,-l*y,0,0);c.fill();c.restore()}},dot=(c,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,7);c.fill()};
const GX={
  rose(c,R,br){for(const[r,col,n]of[[1.1,'#d92f55',6],[.82,'#ef4f72',5],[.55,'#ff7d97',4]])for(let i=0;i<n;i++){const a=i/n*6.283+r*2;c.fillStyle=br(col);c.beginPath();c.arc(Math.cos(a)*R*r*.5,Math.sin(a)*R*r*.42,R*r*.52,0,7);c.fill()}dot(c,R*.22,br('#b81f43'))},
  jas(c,R,br){for(const[x,y]of[[-.75,.2],[.75,.3],[0,-.6]]){c.save();c.translate(x*R,y*R);ptl(c,5,R*.72,R*.34,br('#ffffff'),x);dot(c,R*.12,br('#ffe27a'));c.restore()}},
  hib(c,R,br){ptl(c,5,R*1.4,R*.95,i=>br(i%2?'#ff5f8f':'#ff7aa3'),.3,.75);dot(c,R*.3,br('#a81848'));c.strokeStyle=br('#ffd76a');c.lineWidth=R*.14;c.beginPath();c.moveTo(0,0);c.lineTo(R*.5,-R*.95);c.stroke();c.save();c.translate(R*.5,-R*.95);dot(c,R*.16,br('#ffd76a'));c.restore()},
  iris(c,R,br){ptl(c,3,R*1.3,R*.7,br('#6d52d8'),3.14,.7);ptl(c,3,R*1.15,R*.62,br('#9f86ff'),0,.7);ptl(c,3,R*.55,R*.2,br('#ffcf5c'),3.14)},
  lily(c,R,br){ptl(c,6,R*1.45,R*.5,i=>br(i%2?'#fff3e4':'#ffd9b0'),.2,.5);ptl(c,6,R*.7,R*.12,br('#ff9a5c'),.2);dot(c,R*.16,br('#c9632f'))},
  lotus(c,R,br){for(const[n,l,col]of[[7,1.45,'#ff9ec4'],[5,1.25,'#ffbdd6'],[3,1,'#ffe0ec']])for(let i=0;i<n;i++){c.save();c.rotate((i-(n-1)/2)*(2.3/n));c.fillStyle=br(col);c.beginPath();c.moveTo(0,R*.5);c.quadraticCurveTo(R*.55,-R*l*.3,0,-R*l);c.quadraticCurveTo(-R*.55,-R*l*.3,0,R*.5);c.fill();c.restore()}},
  moon(c,R,br){const g=c.createRadialGradient(0,0,1,0,0,R*2.6);g.addColorStop(0,'rgba(214,226,255,.55)');g.addColorStop(1,'rgba(214,226,255,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R*2.6,0,7);c.fill();dot(c,R*1.15,br('#e9efff'));ptl(c,5,R*1.1,R*.16,br('#b7c4f5'));dot(c,R*.2,br('#ffe9a8'))},
  gold(c,R,br){const g=c.createRadialGradient(0,0,1,0,0,R*2.6);g.addColorStop(0,'rgba(255,214,102,.6)');g.addColorStop(1,'rgba(255,214,102,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R*2.6,0,7);c.fill();ptl(c,16,R*1.5,R*.24,i=>br(i%2?'#fff0b0':'#ffc93a'));dot(c,R*.55,br('#b8791a'));dot(c,R*.3,br('#ffe08a'))}
};
/* a butterfly: one for each clean day of the last 30. Better colours arrive with more clean days in all */
const BFC=['#ffcf5c','#b09bff','#ff7a59','#6cc5ff','#ffffff','#5fe0b0','#ff8fb8','#4f7dff'];
function gFly(c,x,y,i,sz,n){const f=RM?.8:Math.abs(Math.sin(T*9+i))*.9+.1,C=BFC[i%Math.min(BFC.length,4+(n>=14)+(n>=30)+(n>=60)+(n>=100))],z=sz*(i%7===6&&n>=30?1.5:1);c.save();c.translate(x,y);c.rotate(Math.sin(T*.4+i)*.4);c.scale(z,z);c.fillStyle=C;for(const sd of[-1,1]){c.beginPath();c.ellipse(sd*5.5*f,-3,6*f,6.5,sd*.5,0,7);c.ellipse(sd*4*f,4,4.4*f,4.6,-sd*.4,0,7);c.fill()}c.fillStyle='rgba(20,18,40,.35)';for(const sd of[-1,1]){c.beginPath();c.arc(sd*6*f,-3,1.8,0,7);c.fill()}c.fillStyle='#1c1830';c.fillRect(-.9,-6,1.8,12);c.restore()}
/* who comes to live there */
function gVisit(c,w,y,full,day,px){
  if(full>=5){const x=px+w*.86,b=y-6+(RM?0:Math.abs(Math.sin(T*2.2))*-2);c.fillStyle='#e58b4a';c.beginPath();c.ellipse(x,b,9,6.5,-.2,0,7);c.fill();c.beginPath();c.arc(x-7,b-6,4.6,0,7);c.fill();c.strokeStyle='#2b2233';c.lineWidth=2;c.beginPath();c.moveTo(x-11,b-6);c.lineTo(x-18,b-4);c.moveTo(x-2,b+6);c.lineTo(x-2,b+10);c.stroke();c.fillStyle='#2b2233';for(let i=0;i<3;i++){c.beginPath();c.ellipse(x+1+i*4,b-1,1.5,5,.5,0,7);c.fill()}c.strokeStyle='#e58b4a';for(const a of[-.5,-.1,.3]){c.beginPath();c.moveTo(x-6,b-9);c.lineTo(x-6+Math.sin(a)*10,b-9-Math.cos(a)*8);c.stroke()}}
  if(full>=10){const x=px+w*.14,b=y+2,br=RM?0:Math.sin(T*1.4)*.6;c.fillStyle='#f0a45e';c.beginPath();c.ellipse(x,b-8,19,10+br,0,0,7);c.fill();c.beginPath();c.arc(x-15,b-12,8,0,7);c.fill();for(const s of[-1,1]){c.beginPath();c.moveTo(x-15+s*7,b-15);c.lineTo(x-15+s*5,b-23);c.lineTo(x-15+s,b-18);c.fill()}c.strokeStyle='#f0a45e';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x+16,b-4);c.quadraticCurveTo(x+4,b+3,x-10,b-1);c.stroke();c.strokeStyle='#5a3418';c.lineWidth=1.3;for(const s of[-1,1]){c.beginPath();c.arc(x-15+s*3,b-12,1.8,.2,2.9);c.stroke()}}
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
    if(q.p.kind==='tree')gTree(c,q.x,q.y+6,(w<640?104:136)*q.z*1.25*treeAge(q.p),D,a,q.p.s);else if(q.p.kind==='lamp'){c.strokeStyle='#30384f';c.lineWidth=3;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x,q.y-58);c.stroke();const lg=c.createRadialGradient(q.x,q.y-64,2,q.x,q.y-64,34);lg.addColorStop(0,`rgba(255,220,140,${.95-day*.5})`);lg.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=lg;c.beginPath();c.arc(q.x,q.y-64,34,0,7);c.fill();c.fillStyle='#ffe9b8';c.beginPath();c.arc(q.x,q.y-64,6,0,7);c.fill()}else if(q.p.kind!=='pond')gFlower(c,q.x,q.y,H,q.p.kind,D,a,1,!!q.p.dead)}
  /* today's plant, in front: it is as tall as the day is full */
  const tx=w/2,ty=y1+2,pw=74,ph=38,gk=seedNow(),full=gr>=.985,hh=(w<640?118:150)*(.06+.94*Math.min(1,gr));if(full&&!RM){const o=c.createRadialGradient(tx,ty-hh,6,tx,ty-hh,96);o.addColorStop(0,`rgba(255,236,150,${.4+.1*Math.sin(T*2)})`);o.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=o;c.fillRect(tx-96,ty-hh-96,192,192)}
  if(gr>.02)gFlower(c,tx,ty-ph+6,hh,gk,D,(RM?0:Math.sin(T*1.3)*.06)+bp*.004,clamp((gr-.62)/.38,0,1),false);else{c.fillStyle='#4fae5a';c.beginPath();c.arc(tx,ty-ph+2,3,0,7);c.fill()}
  g=c.createLinearGradient(tx-pw/2,0,tx+pw/2,0);g.addColorStop(0,'#c9643f');g.addColorStop(.35,'#f08a5c');g.addColorStop(1,'#a94c30');c.fillStyle=g;c.beginPath();c.moveTo(tx-pw/2+5,ty-ph+8);c.lineTo(tx-pw/2+13,ty);c.lineTo(tx+pw/2-13,ty);c.lineTo(tx+pw/2-5,ty-ph+8);c.fill();c.beginPath();c.roundRect(tx-pw/2,ty-ph,pw,11,5);c.fill();c.fillStyle='rgba(255,255,255,.2)';c.fillRect(tx-pw/2+6,ty-ph+2,pw-12,2);
  /* sugar-free days bring butterflies */
  const nc=clean30(),nt=cleanAll();for(let i=0;i<Math.min(10,nc);i++){const a=T*(.3+i%5*.05)+i*1.9;gFly(c,w*(.5+.42*Math.sin(a*.8+i)),hor+(y1-hor)*(.28+.26*Math.sin(a*1.3+i*2))-14,i,.85,nt)}
  gVisit(c,w,y0+(y1-y0)*.34,G.full,day,0);if(day<.35&&gr>=1&&!RM)for(let i=0;i<12;i++){c.globalAlpha=.5+.5*Math.sin(T*2+i*1.7);c.fillStyle='#ffe98a';c.beginPath();c.arc(w*((i*.618+.03*Math.sin(T*.5+i))%1),hor+20+(y1-hor)*((i*.377)%1)+Math.sin(T+i)*8,2.2,0,7);c.fill()}c.globalAlpha=1;
  if(gS.rain>0&&!RM){gS.rain-=dt;c.fillStyle='rgba(236,243,255,.92)';const cx=w/2,cy=Math.max(118,hor*.62),a=clamp(gS.rain*2,0,1)*clamp((gS.len-gS.rain)*4,0,1);c.globalAlpha=a;for(const[ox,oy,cr]of[[-46,6,24],[-16,-8,33],[20,-4,29],[50,8,22]]){c.beginPath();c.arc(cx+ox,cy+oy,cr,0,7);c.fill()}c.globalAlpha=1;for(let i=0;i<dt*240;i++)gS.drops.push({x:cx+(Math.random()-.5)*150,y:cy+22,v:330+Math.random()*160})}
  c.strokeStyle='#d4efff';c.lineWidth=2;gS.drops=gS.drops.filter(d=>{d.y+=d.v*dt;d.v+=500*dt;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x,d.y-11);c.stroke();if(d.y>ty-ph){if(Math.random()<.3)gS.puff.push({x:d.x,y:ty-ph+4,vx:(Math.random()-.5)*70,vy:-60-Math.random()*50,t:0});return false}return true});
  c.fillStyle='#cfeaff';gS.puff=gS.puff.filter(p=>{p.t+=dt;p.vy+=320*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=1-p.t/.5;c.fillRect(p.x,p.y,2.4,2.4);return p.t<.5});c.globalAlpha=1;
  g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'rgba(8,14,34,.5)');g.addColorStop(1,'rgba(8,14,34,0)');c.fillStyle=g;c.fillRect(0,0,w,150);
});
/* a tree starts small and needs three weeks to stand tall */
const treeAge=p=>.55+.45*clamp(daysBetween(pk(p.k),today())/21,0,1);
let gK=null;const gDay=()=>gK&&gK!==tK()&&gK===key(addD(today(),-1))?gK:tK();
function renderWater(){
  const k=gDay(),t=tK(),old=k!==t,d=DY(k),v=d.water||0,go2=wGoal(k),r=v/go2,G=garden(),left=Math.max(0,go2-v),[a,z]=wDay(),hrs=Math.max(0,(z-logM())/60),nm=GNM[seedNow()],pz=przNow(),nz=nextPrz(),gone=!v&&G.full>0&&[1,2,3].every(i=>!DY(key(addD(today(),-i))).water);
  $('#wVal').innerHTML=`${LT(v)}<small>of ${LT(go2)} L${old?' yesterday':''}</small>`;
  const can=hrs*3,half=go2*.5-v;/* three glasses an hour is the most it will ever ask for */
  $('#wSay').textContent=old?'Forgot to log yesterday? Add it here, only what you really drank.':r>=1?`${pz?`You earned ${pz.t}. `:''}${nz?`Next: ${nz}.`:''}`:gone?`Welcome back. Everything you earned is still here. One full day turns it green again.`:left>can&&hrs<3?half>0&&half<=can?`${LT(half)} L more keeps every plant alive. No need to chase the rest tonight.`:`Too late to catch up safely. One glass now, and a fresh start tomorrow.`:half>0&&hrs<6&&G.alive?G.rain?`${LT(half)} L more, or tonight costs you a barrel of rain.`:`${LT(half)} L more or a plant dies tonight.`:wThirst()>.55?`It is drying out. ${LT(left)} L to go.`:pz&&(v||!(G.last&&G.last.k===key(addD(today(),-1))&&/died|saved/.test(G.last.t)))?`${LT(left)} L to go. Today's prize: ${pz.t}${r>=.2?`, ${Math.floor(r*10)*10}% built`:''}.`:v?`${LT(left)} L to go and today's ${nm} opens.`:G.last&&G.last.k===key(addD(today(),-1))&&G.last.t==='died'?`Your ${GNM[G.last.kind]} died last night. Three full days in a row bring it back.`:G.last&&G.last.k===key(addD(today(),-1))&&G.last.t==='saved'?`Saved rain kept your garden alive last night. Start with 500 ml.`:`Today's seed is waiting. Start with 500 ml.`;
  $('#wRun').innerHTML=`<b>${G.full}</b>full ${G.full===1?'day':'days'}<br>${G.run?`${G.run} in a row`:'so far'}${G.rain?`, ${G.rain} rain saved`:''}`;$('#wB3').textContent=`${cfg.gd.b||750} ml`;$('#wB3').dataset.ml=cfg.gd.b||750;g3Sync();renderGPage();
  $('#wWk').innerHTML=Array.from({length:7},(_,i)=>key(addD(today(),i-6))).map((q,i)=>{const x=wR(q);return`<button data-k="${q}" class="${q===k?'on':''}"${i<5?' disabled':''} aria-label="${esc(fmtDate(q))}, ${LT(DY(q).water)} litres"><i style="--v:${Math.min(100,x*100)}%;--c:${x>=1?COL.mint:x>=.75?COL.sky:x>=.5?COL.sun:COL.coral}"></i>${i===6?'Today':DN[pk(q).getDay()].slice(0,3)}</button>`}).join('');
  $('#wMinus').disabled=!v;$('#wMinus').style.opacity=v?1:.35;
}
function addWater(ml,k=gDay()){
  ml=Math.round(ml);if(!(ml>=20&&ml<=2000))return;const was=DY(k).water||0,s=snapshot(['d'+k]),now=Date.now(),g0=wGoal(k),al=garden().alive;if(!cfg.gd.p)mutCfg(c=>{c.gd={...c.gd,p:1}});
  mutDay(k,d=>{d.water=Math.round(clamp((d.water||0)+ml/250,0,40)*100)/100;d.wg=cfg.set.water;if(k===tK())(d.wl=Array.isArray(d.wl)?d.wl:[]).push([now,ml])});
  const v=DY(k).water,hr=(DY(k).wl||[]).filter(x=>now-x[0]<36e5).reduce((a,x)=>a+x[1],0);gS.len=1+Math.min(1.6,ml/500);gS.rain=RM?0:gS.len;if(g3&&!RM&&k===tK())g3.rain(gS.len+.6);gS.bump.v+=40+ml/12;plink(clamp(Math.round(v/g0*10),0,10));buzz(12);
  renderWater();renderToday();renderHero();renderNums();renderLife();
  if(was<g0&&v>=g0){setTimeout(()=>{elBurst($('#wVal'),[COL.sky,COL.mint,COL.sun],54);plink(10)},900);const G=garden(),L=G.last||{},nw=SEEDS.find(x=>x[1]===G.full&&x[1]),pz=przAt(G.full,k),W=[pz&&'You earned '+pz.t,L.back&&`your ${GNM[L.back]} came back to life`,L.mark&&`${G.run} in a row earned a tree`,nw&&`${GNM[nw[0]]} seeds unlocked`,L.rain&&'a barrel of rain saved'].filter(Boolean);if(k===tK())gPrize();toast(W.length?`${W[0].charAt(0).toUpperCase()+W[0].slice(1)}${W.length>1?'. Also: '+W.slice(1).join(', '):''}`:`Full. Your ${GNM[L.kind]||'flower'} took root`,s)}
  else toast(k===tK()&&hr>1000?`${(hr/1000).toFixed(1)} L within an hour is a lot. Sip slowly for a while`:`${ml} ml logged`,s);
}
const setWater=n=>n>0?addWater(n*250):unWater();
function unWater(){const k=gDay(),d0=DY(k);if(!d0.water)return;const s=snapshot(['d'+k]);mutDay(k,d=>{const L=Array.isArray(d.wl)?d.wl:[],x=L.pop();d.water=Math.max(0,Math.round(((d.water||0)-(x?x[1]/250:1))*100)/100)});plink(1);renderWater();renderToday();renderHero();renderNums();renderLife();toast('Took the last drink back',s)}
$('#wBtns').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ml)addWater(+b.dataset.ml);else if(b.id==='wMinus')unWater();else{$('#wF').classList.toggle('hide');if(!$('#wF').classList.contains('hide'))$('#wIn').focus()}});
$('#wF').addEventListener('submit',e=>{e.preventDefault();const v=+$('#wIn').value;if(!(v>=20&&v<=2000))return;addWater(v);$('#wIn').value='';$('#wIn').blur();$('#wF').classList.add('hide')});
$('#wWk').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;gK=b.dataset.k===tK()?null:b.dataset.k;plink(4);renderWater()});

