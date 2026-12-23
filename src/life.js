/* ---------- life: eight areas, fed by what is already logged plus one-tap extras ---------- */
const L7=()=>lastK(7),lgOn=(k,p)=>Object.keys(DY(k).lg||{}).some(x=>x.startsWith(p)),dayN=f=>L7().filter(f).length;
const avg7=f=>{const p=L7().slice(1).map(f).filter(v=>v!=null),t=f(tK()),m=p.length?p.reduce((a,b)=>a+b,0)/Math.max(p.length,3):0;return t!=null&&t>m?(m*p.length+t)/(p.length+1):m};
const AR=[
 {id:'sleep',n:'Sleep',c:'#b09bff',chips:[['s.phone','Phone out of bed'],['s.slow','Slow last hour'],['s.dark','Dark, cool room']],on:k=>{const s=wd(k).s;return s&&s.n?s.h/s.n>=.9:lgOn(k,'s.')},
  f:()=>{const S=pick(7,k=>wd(k).s&&wd(k).s.n?wd(k).s:null).map(x=>x.v);if(!S.length){const n=dayN(k=>lgOn(k,'s.'));return[n/5,`${n} good evenings logged this week`]}const h=mean(S.map(s=>s.h)),n=mean(S.map(s=>s.n)),c=mean(S.map(s=>s.c).filter(x=>x!=null))??60;return[.75*Math.min(1,h/n)+.25*Math.min(1,c/70),`${h.toFixed(1)}h a night of the ${n.toFixed(1)}h you need`]},
  ideas:['Charge the phone outside the bedroom tonight','Dim the lights an hour before bed','Same wake-up time tomorrow, even if tonight is late','Last coffee eight hours before bed','Write tomorrow down, so your head can stop holding it']},
 {id:'move',n:'Move',c:'#ff7a59',chips:[['m.stretch','Stretched'],['m.walk','Walked'],['m.stairs','Took the stairs']],on:k=>sess(k).length>0||lgOn(k,'m.'),
  f:()=>{const n=dayN(k=>sess(k).length>0),e=dayN(k=>lgOn(k,'m.')&&!sess(k).length),st=mean(pick(7,k=>k===tK()?null:wd(k).sp));return[Math.min(1,(n+e*.4)/cfg.set.train)*(st!=null?.75:1)+(st!=null?.25*Math.min(1,st/8000):0),`${n} training days of ${cfg.set.train}${st!=null?`, ${Math.round(st).toLocaleString('en')} steps a day`:''}`]},
  ideas:['Ten minutes of hips and shoulders, handball owes them','Walk while you take the next call','A slow walk after dinner','Throw a ball at a wall for ten minutes, for fun']},
 {id:'food',n:'Food',c:'#ffcf5c',chips:[['f.veg','Vegetables'],['f.home','Home cooked'],['f.late','No late snack']],on:k=>{const d=DY(k);return (d.water||0)/cfg.set.water+(d.protein||0)/cfg.set.protein>=1.3||lgOn(k,'f.')},
  f:()=>{const w=avg7(k=>DY(k).water||0),p=avg7(k=>DY(k).protein||0),n=dayN(k=>lgOn(k,'f.'));return[Math.min(1,.4*Math.min(1,w/cfg.set.water)+.4*Math.min(1,p/cfg.set.protein)+.2*Math.min(1,n/4)),`${LT(w)} L of water and ${Math.round(p)} g protein a day`]},
  ideas:['Add one colour to the next plate','Drink a glass before the first coffee','Eat one meal today without a screen','Cook double tonight, tomorrow is solved']},
 {id:'calm',n:'Calm',c:'#6cc5ff',chips:[['c.quiet','Quiet time'],['c.noph','An hour without phone'],['c.write','Wrote it down']],on:k=>(DY(k).br||0)>0||!!DY(k).rf||!!DY(k).let||lgOn(k,'c.'),
  f:()=>{const n=dayN(AR[3].on);return[n/5,`${n} of the last 7 days had a quiet moment`]},
  ideas:['Two minutes with the core, now','Leave the phone in another room for one hour','Sit outside for five minutes and do nothing','Name three things you can hear right now']},
 {id:'people',n:'People',c:'#ff8fb8',chips:[['p.met','Met someone'],['p.fam','Family time'],['p.help','Helped someone']],on:k=>lgOn(k,'p.'),
  f:()=>{const n=dayN(AR[4].on);return[n/4,`${n} of the last 7 days with someone who matters`]},
  ideas:['Send a voice note to someone you miss','Ask someone how they really are','Plan one coffee this week','Tell a teammate what they did well','Eat with someone tonight']},
 {id:'focus',n:'Focus',c:'#7f9bff',chips:[['w.one','Finished one thing'],['w.off','Closed work on time']],on:k=>(DY(k).fo||0)>=25||lgOn(k,'w.'),
  f:()=>{const m=L7().reduce((a,k)=>a+(DY(k).fo||0),0),n=dayN(k=>lgOn(k,'w.'));return[Math.min(1,m/480+n*.1),`${(m/60).toFixed(1)}h of deep focus this week`]},
  ideas:['One candle, one task, phone face down','Do the thing you are avoiding for ten minutes','Pick the one thing that makes today a win','Close every tab you do not need']},
 {id:'grow',n:'Growth',c:'#5fe0b0',chips:[['g.learn','Learned something'],['g.skill','Practised a skill'],['g.read','Read']],on:k=>(DY(k).pg||0)>0||lgOn(k,'g.')||!!(DY(k).rf&&DY(k).rf.l),
  f:()=>{const n=dayN(AR[6].on),p=L7().reduce((a,k)=>a+(DY(k).pg||0),0);return[n/4,`${n} of the last 7 days${p?`, ${p} pages read`:''}`]},
  ideas:['Ten pages before bed','Learn five words of Spanish','Explain something you know to someone','Watch one match with a notebook']},
 {id:'joy',n:'Joy',c:'#ffb27a',chips:[['j.out','Outside, in the sun'],['j.laugh','Laughed hard'],['j.hobby','Did something for fun'],['j.music','Music, properly']],on:k=>lgOn(k,'j.')||((DY(k).good||[]).length>0),
  f:()=>{const n=dayN(AR[7].on);return[n/4,`${n} of the last 7 days had something good in them`]},
  ideas:['Twenty minutes of sun, no phone','Play the album you loved at sixteen','Do something badly, just for fun','Put one good thing in the jar tonight']}
];
let arS='calm',idN={},fl=AR.map(()=>({x:0,v:0})),flP=[],flIn=0;
const lifeV=()=>AR.map(a=>{const[v,t]=a.f();return{a,v:clamp(v||0,0,1),t}});
let LV=[];
function lifeSay(){const s=LV.slice().sort((x,y)=>y.v-x.v),up=s.filter(x=>x.v>=.7).slice(0,2),lo=s[s.length-1];if(!s[0]||s[0].v<.15)return'Eight areas, one flower. Tap a petal and log one small thing.';return`${up.length?`${up.map(x=>x.a.n).join(' and ')} ${up.length>1?'are':'is'} blooming.`:'Everything is growing slowly.'}${lo.v<.45?` ${lo.a.n} has been quiet this week.`:' Nothing is being left behind.'} It does not have to be perfect, only cared for.`}
/* the flower: each petal is one area, as long as the care it got this week */
scene($('#cFlow'),(s,dt)=>{
  const{c,w,h}=s,cx=w/2,cy=h/2+4,R=Math.min(w*.5-(w<480?58:30),h*.5-44),r0=R*.2;if(R<20)return;flIn=RM?1:Math.min(1,flIn+dt/1.3);flP=[];
  const petal=(a,len,wd2)=>{c.beginPath();const p=(d,o)=>[cx+Math.cos(a)*d-Math.sin(a)*o,cy+Math.sin(a)*d+Math.cos(a)*o],b=p(r0*.7,0),t=p(len,0),k=(d,o)=>p(r0*.7+(len-r0*.7)*d,o*wd2);c.moveTo(...b);c.bezierCurveTo(...k(.24,-.62),...k(.72,-.74),...t);c.bezierCurveTo(...k(.72,.74),...k(.24,.62),...b);c.closePath()};
  AR.forEach((A,i)=>{const L=LV[i]||{v:0},q=fl[i],e=1-(1-clamp(flIn*1.8-i*.09,0,1))**3;spring(q,.2+L.v*.8,46,8.5,dt);const on=arS===A.id,a=-Math.PI/2+i*Math.PI/4+(RM?0:Math.sin(T*.6+i*1.7)*.022),W2=R*.36,len=r0+(R-r0)*clamp(q.x,0,1.06)*e*(RM?1:1+Math.sin(T*1.1+i)*.012);
    petal(a,R,W2);c.fillStyle='rgba(255,255,255,.05)';c.fill();c.strokeStyle=on?'rgba(255,255,255,.75)':'rgba(255,255,255,.17)';c.lineWidth=on?2:1.2;c.stroke();
    const g=c.createRadialGradient(cx,cy,r0*.4,cx,cy,len);g.addColorStop(0,A.c+'30');g.addColorStop(.55,A.c+'b8');g.addColorStop(1,A.c);c.save();if(!document.documentElement.classList.contains('lite')){c.shadowColor=A.c;c.shadowBlur=on?34:18}petal(a,len,W2*(.62+.38*q.x));c.fillStyle=g;c.fill();c.restore();
    /* glass highlight along one side */
    c.save();petal(a,len,W2*(.62+.38*q.x));c.clip();const hx=cx+Math.cos(a-.17)*len*.66,hy=cy+Math.sin(a-.17)*len*.66,hg=c.createRadialGradient(hx,hy,2,hx,hy,len*.34);hg.addColorStop(0,'rgba(255,255,255,.62)');hg.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=hg;c.fillRect(0,0,w,h);c.restore();
    c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.2;petal(a,len,W2*(.62+.38*q.x));c.stroke();
    const lx=cx+Math.cos(a)*(R+17),ly=cy+Math.sin(a)*(R+17);c.font=`${on?700:600} ${w<420?14:16}px Onest, system-ui`;c.textBaseline='middle';const cs=Math.cos(a),tw=c.measureText(A.n).width;let x=cs>.3?lx-6:cs<-.3?lx-tw+6:lx-tw/2;x=clamp(x,8,w-tw-8);c.fillStyle=on?'#fff':'rgba(246,242,234,.86)';c.shadowColor='rgba(4,7,20,.7)';c.shadowBlur=8;c.fillText(A.n,x,ly);c.shadowBlur=0;flP.push({a,id:A.id});
    /* pollen leaves the petals that do well */
    if(!RM&&L.v>.45)for(let p=0;p<3;p++){const u=((T*.16+p/3+i*.13)%1),d=len*(.82+u*.42),o=Math.sin(T*.9+p*2+i)*9;c.globalAlpha=Math.sin(u*Math.PI)*.85*e;c.fillStyle='#fff';c.beginPath();c.arc(cx+Math.cos(a)*d-Math.sin(a)*o,cy+Math.sin(a)*d+Math.cos(a)*o,1.8,0,7);c.fill();c.globalAlpha=1}
  });
  const n=LV.filter(x=>x.v>=.6).length,br=RM?1:1+Math.sin(orb.ph*6.2832)*.035,rr=r0*1.12*br,g=c.createRadialGradient(cx-rr*.35,cy-rr*.4,rr*.05,cx,cy,rr);g.addColorStop(0,'#fff');g.addColorStop(.45,'#f6ecd6');g.addColorStop(1,'#e9b872');c.shadowColor='rgba(255,214,140,.8)';c.shadowBlur=26;c.fillStyle=g;c.beginPath();c.arc(cx,cy,rr,0,7);c.fill();c.shadowBlur=0;c.fillStyle='#20172c';c.textAlign='center';c.font=`500 ${Math.round(rr*.7)}px Unbounded, Onest`;c.fillText(n,cx,cy-rr*.12);c.font=`600 ${Math.max(11,Math.round(rr*.25))}px Onest`;c.fillText('of 8',cx,cy+rr*.46);c.textAlign='left';
},()=>{flIn=0});
$('#cFlow').addEventListener('click',e=>{const r=$('#cFlow').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2-4,a=Math.atan2(y,x);let b=null,m=9;for(const p of flP){const d=Math.abs(Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a)));if(d<m){m=d;b=p}}if(b){arS=b.id;plink(AR.findIndex(q=>q.id===b.id)+1);buzz(10);renderArea()}});
function renderArea(){
  const i=AR.findIndex(a=>a.id===arS),A=AR[i],L=LV[i]||{v:0,t:''},lg=DY(tK()).lg||{},n=idN[A.id]??(new Date().getDate()%A.ideas.length),X={sleep:['go','#body','See your nights'],move:['ask','','Plan a session'],food:['fill','','Water and protein'],calm:['br','','Breathe for two minutes'],people:['ppl','','Open your people'],focus:['foc','','Light a candle'],grow:['shelf','','Open the shelf'],joy:['jar','','Open the jar']}[A.id];
  $('#area').style.setProperty('--c',A.c);
  $('#area').innerHTML=`<div class="arh"><i></i><h3>${A.n}</h3></div><p class="arw">${esc(L.t)}</p><div class="wk7">${lastK(28).reverse().map((k,i)=>`<div title="${esc(fmtDate(k))}"><i class="${A.on(k)?'on':''}"${i<21?` style="opacity:${[.45,.6,.8][Math.floor(i/7)]}"`:''}></i>${i>20?DN[pk(k).getDay()].slice(0,2):''}</div>`).join('')}</div><div class="sub" style="font-weight:600">Today</div><div class="lgc">${A.chips.map(([k,t])=>`<button data-lg="${k}" class="${lg[k]?'on':''}" aria-pressed="${!!lg[k]}">${t}</button>`).join('')}<button data-x="${X[0]}" style="background:var(--ink);color:#12141f">${X[2]}</button></div><div class="idea"><span class="sub">One small thing</span><p>${A.ideas[n]}</p><div class="row"><button class="btn sm" data-id="add">Do it today</button><button class="btn sm ghost" data-id="next">Another one</button></div></div>`;
}
const lifeGo=s=>$(s).scrollIntoView({block:'center',behavior:RM?'auto':'smooth'});
$('#area').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const A=AR.find(a=>a.id===arS),d=b.dataset;
  if(d.lg){const on=!(DY(tK()).lg||{})[d.lg];mutDay(tK(),x=>{x.lg=x.lg||{};if(on)x.lg[d.lg]=1;else delete x.lg[d.lg]});if(on){elBurst(b,[A.c,COL.ink],18);plink(7);buzz(16)}renderLife();return}
  if(d.id==='next'){idN[A.id]=((idN[A.id]??(new Date().getDate()%A.ideas.length))+1)%A.ideas.length;plink(3);renderArea();return}
  if(d.id==='add'){const t=A.ideas[idN[A.id]??(new Date().getDate()%A.ideas.length)],s=snapshot(['cfg']);if(!cfg.list.some(x=>x.t===t&&!x.d))mutCfg(c=>c.list.unshift({id:uid(),t,d:0}));renderList();plink(6);toast('On your list for today',s);return}
  const x=d.x;if(x==='go'){setBT('sleep');go('body')}else if(x==='br')breatheStart();else if(x==='ask'||x==='fill'||x==='jar'){go('today');setTimeout(()=>lifeGo(x==='ask'?'#ask':x==='fill'?'#tank':'#jar'),80)}else lifeGo({ppl:'.orbt',foc:'.cand',shelf:'#shelf'}[x]);
});

/* ---------- focus: a candle that burns for as long as you work ---------- */
const foDay=()=>{for(const k of[tK(),key(addD(today(),-1))])if(DY(k).ft)return k;return null},cndl={b:1,sm:[]};
function foEnd(full){const k=foDay();if(!k)return;const f=DY(k).ft,m=full?f.m:Math.min(f.m,Math.floor((Date.now()-f.s)/6e4));mutDay(k,d=>{delete d.ft;if(m>=5){d.fo=(d.fo||0)+m;d.fs=(d.fs||0)+1}});for(let i=0;i<16;i++)cndl.sm.push({t:-i*.09,o:Math.random()*6});if(full){elBurst($('.cand'),[COL.sun,COL.ink],50);plink(10);buzz([30,60,30]);toast(`${m} minutes of real focus`)}else toast(m>=5?`${m} minutes count`:'Candle out');renderLife()}
function renderFocus(){
  const k=foDay(),f=k&&DY(k).ft,wk=L7().reduce((a,q)=>a+(DY(q).fo||0),0);$('#foW').textContent=wk?`${(wk/60).toFixed(1)}h this week`:'';
  if(f){const l=Math.max(0,f.s+f.m*6e4-Date.now());$('#foT').textContent=`${Math.floor(l/6e4)}:${pad(Math.floor(l/1e3)%60)}`;$('#foS').textContent=f.t||'One thing. Nothing else exists.';if(!$('#foX'))$('#foB').innerHTML='<button class="btn" id="foX">Blow it out</button>';return}
  const o=(DY(tK()).one||{});$('#foT').innerHTML=`${DY(tK()).fo||0}<small>min today</small>`;$('#foS').textContent=o.t&&!o.d?`Next: ${o.t}`:'Light one candle. Work until it is gone.';if(!$('#foB [data-f]'))$('#foB').innerHTML=`<div class="fopt">${[25,50,90].map(m=>`<button class="btn" data-f="${m}">${m} min</button>`).join('')}</div>`;
}
$('#foB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='foX'){foEnd(false);return}const m=+b.dataset.f,o=DY(tK()).one||{};mutDay(tK(),d=>{d.ft={s:Date.now(),m,...(o.t&&!o.d?{t:o.t}:{})}});plink(5);buzz(20);renderFocus()});
scene($('#cCand'),(s,dt)=>{
  const{c,w,h}=s,k=foDay(),f=k&&DY(k).ft,left=f?clamp(1-(Date.now()-f.s)/(f.m*6e4),0,1):1;cndl.b=lerp(cndl.b,left,RM?1:1-Math.exp(-dt*3));const x=w*.74,base=h-82,H=(h*.44)*(.12+.88*cndl.b),W2=Math.min(74,w*.17),top=base-H,lit=!!f,fk=RM?0:Math.sin(T*9)*.5+Math.sin(T*5.3+1)*.5;
  if(lit){const g=c.createRadialGradient(x,top-30,4,x,top-30,h*.75);g.addColorStop(0,`rgba(255,196,96,${.42+fk*.03})`);g.addColorStop(.35,'rgba(255,140,70,.14)');g.addColorStop(1,'rgba(255,140,70,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
  c.fillStyle='rgba(255,255,255,.1)';c.beginPath();c.ellipse(x,base+4,W2*1.15,13,0,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.4;c.stroke();
  const g=c.createLinearGradient(x-W2/2,0,x+W2/2,0);g.addColorStop(0,'#cdbfa8');g.addColorStop(.28,'#fffaf0');g.addColorStop(.7,'#efe1c6');g.addColorStop(1,'#b7a588');c.fillStyle=g;c.beginPath();c.moveTo(x-W2/2,top);c.lineTo(x-W2/2,base);c.ellipse(x,base,W2/2,9,0,Math.PI,0,true);c.lineTo(x+W2/2,top);c.closePath();c.fill();
  if(lit){const m=c.createLinearGradient(0,top,0,top+H*.6+40);m.addColorStop(0,'rgba(255,170,70,.75)');m.addColorStop(1,'rgba(255,170,70,0)');c.fillStyle=m;c.fillRect(x-W2/2,top,W2,Math.min(H,H*.6+40))}
  c.fillStyle=lit?'#ffe3ab':'#fff6e6';c.beginPath();c.ellipse(x,top,W2/2,9,0,0,7);c.fill();for(const[o,l]of[[-.42,26],[.36,40],[.12,14]]){c.fillStyle='#fff3dc';c.beginPath();c.roundRect(x+o*W2-4,top+2,8,Math.min(l,H*.8),4);c.fill()}
  c.strokeStyle='#3a2a22';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x+1,top-8,x+2,top-15);c.stroke();
  if(lit){const fy=top-14,fh=54+fk*5,sw=fk*3;const F=(k,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x+sw*1.6,fy-fh*k);c.bezierCurveTo(x+17*k+sw,fy-fh*k*.5,x+17*k,fy+4,x,fy+5);c.bezierCurveTo(x-17*k,fy+4,x-15*k+sw,fy-fh*k*.45,x+sw*1.6,fy-fh*k);c.fill()};c.save();c.shadowColor='#ffb347';c.shadowBlur=30;F(1,'#ff9b3d');c.restore();F(.74,'#ffd36b');F(.42,'#fffbe6')}
  cndl.sm=cndl.sm.filter(p=>(p.t+=dt)<2.6);for(const p of cndl.sm)if(p.t>0){c.globalAlpha=.24*(1-p.t/2.6);c.fillStyle='#fff';c.beginPath();c.arc(x+2+Math.sin(p.t*2.4+p.o)*p.t*11,top-16-p.t*62,4+p.t*9,0,7);c.fill();c.globalAlpha=1}
  /* one small light for every candle finished this week */
  const n=Math.min(14,L7().reduce((a,q)=>a+(DY(q).fs||0),0));for(let i=0;i<n;i++){const lx=26+i*Math.min(20,(w*.5)/14),ly=h-92+(i%2)*7;c.fillStyle='rgba(255,196,96,.22)';c.beginPath();c.arc(lx,ly,8+(RM?0:Math.sin(T*3+i)*1.2),0,7);c.fill();c.fillStyle='#ffe3ab';c.beginPath();c.arc(lx,ly,3,0,7);c.fill()}
});
setInterval(()=>{const k=foDay();if(!k)return;const f=DY(k).ft;if(Date.now()>=f.s+f.m*6e4)foEnd(true);else if(view==='life'&&document.visibilityState==='visible')renderFocus()},500);

/* ---------- worries: act on it, or watch it dissolve. The words are never stored or sent ---------- */
let wrP=[];
scene($('#cWry'),(s,dt)=>{const c=s.c;wrP=wrP.filter(p=>(p.t+=dt)<p.l);for(const p of wrP){if(p.t<0){c.fillStyle='#fbf8f2';c.fillRect(p.x,p.y,p.s,p.s);continue}const u=p.t/p.l;p.vx+=(Math.sin(p.y*.03+T*2)*26+14)*dt;p.vy-=34*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=(1-u)**1.4;c.fillStyle=u>.35?p.c:'#fbf8f2';c.fillRect(p.x,p.y,p.s*(1-u*.4),p.s*(1-u*.4))}c.globalAlpha=1});
$('#wrGo').addEventListener('click',()=>{
  const el=$('#wrI'),v=el.value.trim();if(!v){el.focus();return}
  if(!RM){const r=el.getBoundingClientRect(),q=$('#cWry').getBoundingClientRect(),cs=getComputedStyle(el),o=document.createElement('canvas'),x=o.getContext('2d',{willReadFrequently:true});o.width=Math.ceil(r.width*2);o.height=Math.ceil(r.height*2);x.scale(2,2);x.font=`${cs.fontWeight} ${cs.fontSize} Onest, system-ui`;x.fillStyle='#fff';x.textBaseline='top';const lh=parseFloat(cs.lineHeight),lines=[];let ln='';for(const w of v.split(/\s+/)){if(ln&&x.measureText(ln+' '+w).width>r.width-4){lines.push(ln);ln=w}else ln=ln?ln+' '+w:w}lines.push(ln);lines.forEach((t,i)=>x.fillText(t,0,6+i*lh+lh*.12));
    const D=x.getImageData(0,0,o.width,o.height).data,C=['#6cc5ff','#b09bff','#5fe0b0','#ffcf5c'];let st=3;const out=[];for(let y=0;y<o.height;y+=st)for(let i=0;i<o.width;i+=st)if(D[(y*o.width+i)*4+3]>110)out.push([i,y]);const sk=Math.max(1,Math.ceil(out.length/7000));wrP=out.filter((_,i)=>i%sk===0).map(([i,y])=>({x:i/2+r.left-q.left,y:y/2+r.top-q.top,vx:(Math.random()-.5)*16,vy:-Math.random()*14,s:sk>1?2:1.6,t:-i/o.width*.7-Math.random()*.25,l:1.5+Math.random()*1.1,c:C[(i>>6)%4]}))}
  el.value='';el.classList.add('off');setTimeout(()=>el.classList.remove('off'),3400);mutDay(tK(),d=>{d.let=(d.let||0)+1});plink(0,'sine',.07,1.6);buzz(26);renderLife();$('#wrN').textContent='Gone. Breathe out.';
});
$('#wrDo').addEventListener('click',()=>{const v=$('#wrI').value.trim();if(!v){$('#wrI').focus();return}askText('The first small step','What can you do about it?','',t=>{mutCfg(c=>c.list.unshift({id:uid(),t:t.slice(0,200),d:0}));$('#wrI').value='';renderList();plink(7);toast('It is a step now, on your list')})});

/* ---------- people: planets that drift away when you have not talked ---------- */
let ppS=null,ppO={},ppH=[];const EV=[[3,'every few days'],[7,'every week'],[14,'every 2 weeks'],[30,'every month'],[90,'every 3 months']],PC=['#ff8fb8','#ffcf5c','#6cc5ff','#5fe0b0','#b09bff','#ff9a7f','#9fe3ff','#ffd9a0'];
const since=p=>p.l?Math.max(0,daysBetween(pk(p.l),today())):null,PPL=()=>cfg.ppl||[];
const bday=p=>{if(!p.b)return null;const[m,d]=p.b.split('-').map(Number),t=today();let x=new Date(t.getFullYear(),m-1,d);if(x<t)x=new Date(t.getFullYear()+1,m-1,d);return daysBetween(t,x)};
scene($('#cPpl'),(s,dt)=>{
  const{c,w,h}=s,P=PPL(),cx=w/2,cy=h*.485,R=h*.5-132,kx=Math.min(1.7,(w/2-40)/R);if(R<20)return;ppH=[];
  [.5,.75,1].forEach((q,i)=>{c.strokeStyle=`rgba(255,255,255,${.2-i*.05})`;c.lineWidth=1.3;c.setLineDash(i===2?[3,8]:[]);c.beginPath();c.ellipse(cx,cy,R*q*kx,R*q,0,0,7);c.stroke()});c.setLineDash([]);
  P.forEach((p,i)=>{const d=since(p),q=d==null?.8:clamp(.5+.28*d/p.e+(d>p.e?.1:0),.5,1),o=ppO[p.id]=ppO[p.id]||{x:.1,v:0};spring(o,q,30,7,dt);const a=i/P.length*6.2832-.5+(RM?0:Math.sin(T*.25+i*2)*.09),x=cx+Math.cos(a)*R*o.x*kx,y=cy+Math.sin(a)*R*o.x,col=PC[i%8],late=d!=null&&d>p.e,r=ppS===p.id?25:21;
    c.strokeStyle=col;c.globalAlpha=late?.16:.42;c.lineWidth=late?1.2:2.4;c.beginPath();c.moveTo(cx,cy);c.quadraticCurveTo((cx+x)/2+(y-cy)*.16,(cy+y)/2-(x-cx)*.16,x,y);c.stroke();c.globalAlpha=1;ppH.push({x,y,id:p.id,p,col,late,r})});
  const g=c.createRadialGradient(cx-8,cy-10,2,cx,cy,30);g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffe2ec');g.addColorStop(1,'#ff8fb8');c.save();c.shadowColor='#ff8fb8';c.shadowBlur=34;c.fillStyle=g;c.beginPath();c.arc(cx,cy,25+(RM?0:Math.sin(orb.ph*6.2832)*1.6),0,7);c.fill();c.restore();c.fillStyle='#2a1020';c.font='700 14px Onest';c.textAlign='center';c.textBaseline='middle';c.fillText('You',cx,cy+1);
  ppH.forEach(({x,y,p,col,late,r})=>{
    const G=c.createRadialGradient(x-r*.35,y-r*.4,1,x,y,r);G.addColorStop(0,'#fff');G.addColorStop(.42,col);G.addColorStop(1,col+(late?'66':'cc'));c.save();c.shadowColor=col;c.shadowBlur=late?4:20;c.globalAlpha=late?.72:1;c.fillStyle=G;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.restore();if(ppS===p.id){c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(x,y,r+4,0,7);c.stroke()}
    c.fillStyle='#14121f';c.font='700 14px Onest';c.fillText(p.n.trim().slice(0,2),x,y+1);c.fillStyle='#fff';c.font='600 14px Onest';c.shadowColor='rgba(4,7,20,.9)';c.shadowBlur=8;c.fillText(p.n.slice(0,12),x,y<cy-r?y-r-13:y+r+14);c.shadowBlur=0});c.textAlign='left';
});
$('#cPpl').addEventListener('click',e=>{const r=$('#cPpl').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,b=ppH.filter(p=>Math.hypot(p.x-x,p.y-y)<36).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];ppS=b?(ppS===b.id?null:b.id):null;plink(4);renderPpl()});
function renderPpl(){
  const P=PPL(),p=P.find(x=>x.id===ppS);$('#ppL').innerHTML=P.map(x=>`<button data-p="${esc(x.id)}" class="${x.id===ppS?'on':''}" aria-pressed="${x.id===ppS}">${esc(x.n)}</button>`).join('');
  if(!P.length){$('#ppC').innerHTML='<div class="pcard"><div><b>Who matters to you?</b><span>Add them. They stay close while you stay in touch, and drift when you do not.</span></div></div>';return}
  if(!p){const L=P.filter(x=>since(x)==null||since(x)>x.e).sort((a,b)=>(since(b)??999)/b.e-(since(a)??999)/a.e)[0];$('#ppC').innerHTML=`<div class="pcard"><div><b>${L?`${esc(L.n)} is drifting`:'Everyone is close'}</b><span>${L?(since(L)==null?'Tap when you have talked.':`${since(L)} days since you talked.`):'Tap a planet to open it.'}</span></div>${L?`<button class="btn pri" data-tk="${esc(L.id)}">Talked today</button>`:''}</div>`;return}
  const d=since(p),b=bday(p);$('#ppC').innerHTML=`<div class="pcard"><div><b>${esc(p.n)}</b><span>${d==null?'Not logged yet':d===0?'Talked today':d===1?'Talked yesterday':`${d} days ago`}, ${(EV.find(x=>x[0]===p.e)||EV[1])[1]}${b!=null?b===0?'. Birthday today!':b<=30?`. Birthday in ${b} days`:'':''}</span></div><button class="btn pri" data-tk="${esc(p.id)}">Talked today</button><button class="btn sm" data-ed="${esc(p.id)}">Edit</button></div>`;
}
$('#ppL').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){ppS=ppS===b.dataset.p?null:b.dataset.p;plink(4);renderPpl()}});
$('#ppC').addEventListener('click',e=>{const t=e.target.closest('[data-tk]'),d=e.target.closest('[data-ed]');if(t){const s=snapshot(['cfg','d'+tK()]),id=t.dataset.tk;mutCfg(c=>{c.ppl.find(x=>x.id===id).l=tK()});mutDay(tK(),x=>{(x.lg=x.lg||{})['p.talk']=1});const o=ppO[id];if(o)o.v-=2;elBurst(t,['#ff8fb8',COL.ink],26);plink(8);buzz(18);renderLife();toast(`${PPL().find(x=>x.id===id).n} is close again`,s)}else if(d)pplDlg(PPL().find(x=>x.id===d.dataset.ed))});
document.body.insertAdjacentHTML('beforeend',`<dialog id="ppD"><form method="dialog" id="ppF"><h3 id="ppH">Add someone</h3><label>Name<input class="in" id="ppN" maxlength="40" required autocomplete="off" placeholder="Mom"></label><label>Stay in touch<select class="in" id="ppE">${EV.map(([v,t])=>`<option value="${v}">${cap(t)}</option>`).join('')}</select></label><div class="two"><label>Last talked<input class="in" type="date" id="ppT"></label><label>Birthday<input class="in" type="date" id="ppB"></label></div><div class="dfoot"><button type="button" class="btn sm ghost" id="ppX">Remove</button><button type="button" class="btn" id="ppQ">Cancel</button><button class="btn pri">Save</button></div></form></dialog>
<dialog id="bkD"><form method="dialog" id="bkF"><h3 id="bkH">Add a book</h3><label>Title<input class="in" id="bkN" maxlength="80" required autocomplete="off"></label><div class="two"><label>Pages<input class="in" type="number" id="bkP" min="10" max="5000" inputmode="numeric" required></label><label>Already read<input class="in" type="number" id="bkR" min="0" max="5000" inputmode="numeric" placeholder="0"></label></div><div class="dfoot"><button type="button" class="btn sm ghost" id="bkX">Remove</button><button type="button" class="btn" id="bkQ">Cancel</button><button class="btn pri">Save</button></div></form></dialog>`);
let ppEd=null,bkEd=null,bkS=null;
function pplDlg(p){ppEd=p||null;$('#ppH').textContent=p?p.n:'Add someone';$('#ppN').value=p?p.n:'';$('#ppE').value=String(p?p.e:7);$('#ppT').value=p&&p.l||'';$('#ppT').max=tK();$('#ppB').value=p&&p.b?`2000-${p.b}`:'';$('#ppX').classList.toggle('hide',!p);$('#ppD').showModal()}
$('#ppA').addEventListener('click',()=>pplDlg());$('#ppQ').addEventListener('click',()=>$('#ppD').close());
$('#ppX').addEventListener('click',()=>{const s=snapshot(['cfg']),id=ppEd.id;mutCfg(c=>{c.ppl=c.ppl.filter(x=>x.id!==id)});ppS=null;$('#ppD').close();renderLife();toast('Removed',s)});
$('#ppF').addEventListener('submit',e=>{e.preventDefault();const n=$('#ppN').value.trim();if(!n)return;const o={n,e:+$('#ppE').value,l:$('#ppT').value||null,b:$('#ppB').value?$('#ppB').value.slice(5):null},id=ppEd?ppEd.id:uid();mutCfg(c=>{c.ppl=c.ppl||[];const x=c.ppl.find(y=>y.id===id);x?Object.assign(x,o):c.ppl.push({id,...o})});ppS=id;$('#ppD').close();plink(6);renderLife()});

/* ---------- close the day ---------- */
let rfEd=false;
function renderRfl(){
  const k=tK(),r=DY(k).rf,nx=DY(nextK(k)).one,el=$('#rfl');if(el.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
  if(r&&!rfEd){el.innerHTML=`<div style="display:grid;gap:12px"><h3 style="font:500 25px/1.2 var(--big);letter-spacing:-.045em">The day is closed.</h3>${r.w?`<div><span class="sub">Went well</span><br><b>${esc(r.w)}</b></div>`:''}${r.l?`<div><span class="sub">Learned</span><br><b>${esc(r.l)}</b></div>`:''}${nx&&nx.t?`<div><span class="sub">Tomorrow’s one thing</span><br><b>${esc(nx.t)}</b></div>`:''}<div><button class="btn sm" data-r="ed">Change it</button></div></div>`;return}
  el.innerHTML=`<form class="rfl" id="rfF"><label>What went well?<input class="in" id="rfW" maxlength="160" autocomplete="off" value="${esc(r&&r.w)}" placeholder="Even something small"></label><label>What did today teach you?<input class="in" id="rfL" maxlength="200" autocomplete="off" value="${esc(r&&r.l)}"></label><label>If tomorrow had only one thing<input class="in" id="rfO" maxlength="120" autocomplete="off" value="${esc(nx&&nx.t)}"></label><button class="btn pri">Close the day</button></form>`;
}
$('#rfl').addEventListener('click',e=>{if(e.target.closest('[data-r]')){rfEd=true;renderRfl()}});
$('#rfl').addEventListener('submit',e=>{e.preventDefault();const w=$('#rfW').value.trim(),l=$('#rfL').value.trim(),o=$('#rfO').value.trim(),k=tK(),old=(DY(k).rf||{}).w;if(!w&&!l&&!o)return;document.activeElement&&document.activeElement.blur();
  mutDay(k,d=>{d.rf={w,l};d.good=Array.isArray(d.good)?d.good:[];if(old)d.good=d.good.filter(x=>x!==old);if(w)d.good.push(w)});if(o||DY(nextK(k)).one)mutDay(nextK(k),d=>{if(o)d.one={t:o,d:0};else delete d.one});rfEd=false;elBurst($('#rfl'),[COL.lilac,COL.sun,COL.ink],50);plink(9,'sine',.08,1.2);buzz([20,60,30]);renderLife();renderMood();toast('Day closed. Rest well.')});

/* ---------- the one thing, on Today ---------- */
function renderOne(){
  const el=$('#oneP'),k=tK(),o=DY(k).one;if(el.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;el.classList.toggle('dn',!!(o&&o.d));
  el.innerHTML=o&&o.t?`<button class="tick${o.d?' on':''}" data-o="t" aria-pressed="${!!o.d}" aria-label="Done"><i></i></button><div class="bd"><span>The one thing</span><b>${esc(o.t)}</b></div><button class="btn sm ghost" data-o="e">Change</button>`:`<form><label for="onI" class="vh">The one thing today</label><input class="in" id="onI" maxlength="120" autocomplete="off" placeholder="If only one thing gets done today"><button class="btn">Set</button></form>`;
}
$('#oneP').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;if(b.dataset.o==='e'){askText('The one thing','Today',DY(tK()).one.t,v=>{mutDay(tK(),d=>{d.one={t:v,d:0}});renderOne()});return}const on=!DY(tK()).one.d;mutDay(tK(),d=>{d.one.d=on?1:0;d.lg=d.lg||{};if(on)d.lg['w.one']=1;else delete d.lg['w.one']});if(on){elBurst($('#oneP'),Object.values(COL),60);plink(10);buzz(30)}renderOne();renderLife()});
$('#oneP').addEventListener('submit',e=>{e.preventDefault();const v=$('#onI').value.trim();if(!v)return;$('#onI').blur();mutDay(tK(),d=>{d.one={t:v,d:0}});plink(6);renderOne();renderFocus()});

/* ---------- the shelf ---------- */
const BKS=()=>cfg.books||[];
function renderShelf(){
  const sv=$('#shelf'),w=Math.round(sv.getBoundingClientRect().width)||480,h=230,B=BKS();sv.setAttribute('viewBox',`0 0 ${w} ${h}`);
  let x=10,s=`<defs><linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient></defs>`;
  const W=B.map(b=>clamp(24+b.of/16,36,62)),tot=W.reduce((a,v)=>a+v+5,0),z=Math.min(1,(w-20)/Math.max(1,tot));
  B.forEach((b,i)=>{const bw=W[i]*z,bh=150+((b.of*7+i*31)%46),y=h-20-bh,c=PC[i%8],f=clamp(b.p/b.of,0,1),on=bkS===b.id,fh=bh*f;
    s+=`<g data-b="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(b.t)}, ${Math.round(f*100)}% read" transform="translate(${x} ${on?-10:0})" style="transition:transform .3s cubic-bezier(.3,1.7,.5,1)"><clipPath id="bc${i}"><rect x="0" y="${y}" width="${bw}" height="${bh}" rx="7"/></clipPath><g clip-path="url(#bc${i})"><rect x="0" y="${y}" width="${bw}" height="${bh}" fill="rgba(255,255,255,.1)"/><rect x="0" y="${y+bh-fh}" width="${bw}" height="${fh}" fill="${c}"/><rect x="0" y="${y}" width="${bw*.24}" height="${bh}" fill="url(#shg)"/></g><rect x="0" y="${y}" width="${bw}" height="${bh}" rx="7" fill="none" stroke="#fff" stroke-opacity="${on?.95:.35}" stroke-width="${on?2.2:1.2}"/><text transform="translate(${bw/2+5} ${h-32}) rotate(-90)" style="font:700 14px var(--body);fill:${f>.5?'#14121f':'#fff'}">${esc(cutT(b.t,Math.floor((bh-24)/8)))}</text></g>`;x+=bw+5});
  s+=`<rect x="0" y="${h-18}" width="${w}" height="10" rx="5" fill="rgba(255,255,255,.2)"/><rect x="0" y="${h-18}" width="${w}" height="2" rx="1" fill="rgba(255,255,255,.5)"/>`;sv.innerHTML=s;
  const b=B.find(q=>q.id===bkS)||B.find(q=>q.p<q.of);if(b)bkS=bkS||null;
  $('#bkC').innerHTML=!B.length?'<div class="sub" style="font-size:15px">Add what you are reading. It fills up page by page.</div>':b?`<div class="pcard"><div><b style="font-size:18px">${esc(b.t)}</b><span class="sub">${b.p>=b.of?'Finished':`${b.p} of ${b.of} pages`}</span></div>${b.p<b.of?[5,10,25].map(n=>`<button class="btn sm" data-pg="${n}" data-b="${esc(b.id)}">+${n}</button>`).join(''):''}<button class="btn sm ghost" data-be="${esc(b.id)}">Edit</button></div>`:'<div class="sub" style="font-size:15px">Every book here is finished. Time for the next one.</div>';
}
$('#shelf').addEventListener('click',e=>{const g=e.target.closest('[data-b]');if(g){bkS=bkS===g.dataset.b?null:g.dataset.b;plink(4);renderShelf()}});
$('#bkC').addEventListener('click',e=>{const a=e.target.closest('[data-pg]'),d=e.target.closest('[data-be]');if(a){const id=a.dataset.b,q=BKS().find(x=>x.id===id),n=Math.min(+a.dataset.pg,q.of-q.p),s=snapshot(['cfg','d'+tK()]);mutCfg(c=>{c.books.find(x=>x.id===id).p+=n});mutDay(tK(),x=>{x.pg=(x.pg||0)+n});const fin=BKS().find(x=>x.id===id);elBurst(a,[COL.mint,COL.ink],fin.p>=fin.of?70:12);plink(fin.p>=fin.of?10:6);renderLife();toast(fin.p>=fin.of?`Finished ${fin.t}`:`${n} pages`,s)}else if(d)bookDlg(BKS().find(x=>x.id===d.dataset.be))});
function bookDlg(b){bkEd=b||null;$('#bkH').textContent=b?'Edit book':'Add a book';$('#bkN').value=b?b.t:'';$('#bkP').value=b?b.of:'';$('#bkR').value=b?b.p:'';$('#bkX').classList.toggle('hide',!b);$('#bkD').showModal()}
$('#bkA').addEventListener('click',()=>bookDlg());$('#bkQ').addEventListener('click',()=>$('#bkD').close());$('#bkX').addEventListener('click',()=>{const s=snapshot(['cfg']),id=bkEd.id;mutCfg(c=>{c.books=c.books.filter(x=>x.id!==id)});$('#bkD').close();renderShelf();toast('Removed',s)});
$('#bkF').addEventListener('submit',e=>{e.preventDefault();const t=$('#bkN').value.trim(),of=Math.round(+$('#bkP').value);if(!t||!(of>=10))return;const p=clamp(Math.round(+$('#bkR').value||0),0,of),id=bkEd?bkEd.id:uid();mutCfg(c=>{c.books=c.books||[];const x=c.books.find(y=>y.id===id);x?Object.assign(x,{t,of,p}):c.books.push({id,t,of,p})});bkS=id;$('#bkD').close();plink(6);renderShelf()});
new ResizeObserver(()=>renderShelf()).observe($('#shelf'));

/* ---------- what lifts the mood ---------- */
function renderLift(){
  const K=lastK(60).filter(k=>DY(k).mood),T5=[['Training',k=>sess(k).length>0],['Sleeping 7 hours or more',k=>{const s=wd(k).s;return s&&s.h!=null?s.h>=7:null}],['Talking to someone',k=>lgOn(k,'p.')],['Being outside',k=>lgOn(k,'j.out')],['A quiet moment',AR[3].on],['Real focus',k=>(DY(k).fo||0)>=25],['Reading or learning',AR[6].on]];
  const R=T5.map(([n,f])=>{const y=K.filter(k=>f(k)===true),z=K.filter(k=>f(k)===false);return y.length>=4&&z.length>=4?{n,y:mean(y.map(k=>DY(k).mood)),z:mean(z.map(k=>DY(k).mood))}:null}).filter(Boolean).sort((a,b)=>(b.y-b.z)-(a.y-a.z)).slice(0,3);
  $('#lmN').textContent=K.length?`${K.length} days logged`:'';$('#lm').innerHTML=R.length?R.map(r=>{const d=r.y-r.z;return`<div class="m"><p>${r.n}</p><span style="font-weight:700;color:${d>=.3?COL.mint:d<=-.3?COL.sun:'var(--mute)'}">${Math.abs(d)<.3?'little change':`${d>0?'+':'−'}${Math.abs(d).toFixed(1)}`}</span><div class="bb"><div>On those days<i style="--c:${COL.sun};width:${r.y*20}%">${r.y.toFixed(1)}</i></div><div>Other days<i style="--c:#c3cbe6;width:${r.z*20}%">${r.z.toFixed(1)}</i></div></div></div>`}).join('')+'<p class="sub" style="margin:0">Mood out of 5. A pattern in your days, not proof of a cause.</p>':`<div class="empty">Tap how the day felt, on Today. After about ten days this shows what goes with your better ones.</div><button class="btn sm" id="lmG" style="justify-self:start">How does today feel?</button>`;
}
$('#lm').addEventListener('click',e=>{if(e.target.closest('#lmG')){go('today');setTimeout(()=>lifeGo('#moods'),80)}});
function renderLife(){
  LV=lifeV();$('#lfSay').textContent=lifeSay();renderArea();renderFocus();renderPpl();renderRfl();renderOne();renderShelf();renderLift();const n=L7().reduce((a,k)=>a+(DY(k).let||0),0);if(!/^Gone/.test($('#wrN').textContent)||!wrP.length)$('#wrN').textContent=n?`${n} let go this week`:'';
  const m=L7().map(k=>DY(k).mood).filter(Boolean),low=m.length>=4&&m.filter(x=>x<=2).length>=4;$('#care').classList.toggle('hide',!low);if(low)$('#care').innerHTML='<h3>It has been a heavy week.</h3><p style="margin:6px 0 0;color:var(--mute);max-width:70ch">Nothing here needs to be done today. Tell one person you trust how it has been. If it keeps feeling like this, a doctor or therapist is a good next step, the same way you would see a physio for a knee.</p>';
}

