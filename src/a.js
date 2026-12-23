
/* ---------- motion core: one loop drives every scene that is on screen ---------- */
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL={coral:'#ff7a59',mint:'#5fe0b0',sky:'#6cc5ff',sun:'#ffcf5c',lilac:'#b09bff',ink:'#f6f2ea'};
const scenes=[];let T=0,lastTs=0;
const lerp=(a,b,t)=>a+(b-a)*t;
const spring=(o,to,k,d,dt)=>{if(RM){o.x=to;o.v=0;return}o.v+=(k*(to-o.x)-d*o.v)*dt;o.x+=o.v*dt};
function scene(cv,draw,onShow){
  const s={cv,c:cv.getContext('2d'),w:0,h:0,vis:false,seen:false,draw};
  new ResizeObserver(()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);s.w=r.width;s.h=r.height;cv.width=Math.max(1,Math.round(r.width*d));cv.height=Math.max(1,Math.round(r.height*d));s.c.setTransform(d,0,0,d,0,0);if(s.w)s.draw(s,.001)}).observe(cv);
  new IntersectionObserver(e=>{s.vis=e[e.length-1].isIntersecting;if(s.vis&&!s.seen){s.seen=true;onShow&&onShow(s)}},{threshold:.15}).observe(cv);
  scenes.push(s);return s;
}
const ticks=[];
function loop(ts){
  const dt=Math.min(.04,Math.max(.001,(ts-lastTs)/1000||.016));lastTs=ts;if(!RM)T+=dt;
  for(const f of ticks)f(dt,ts);
  for(const s of scenes)if(s.vis&&s.w){s.c.clearRect(0,0,s.w,s.h);s.draw(s,dt)}
  requestAnimationFrame(loop);
}

/* sound: soft plucks, off until switched on */
let snd=false,ac=null;try{snd=localStorage.getItem('planner2027.snd')==='1'}catch(e){}
function plink(n=0,type='sine',vol=.09,len=.35){
  if(!snd)return;try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;const sc=[0,2,4,7,9,12,14,16,19,21,24];o.type=type;o.frequency.setValueAtTime(330*2**(sc[clamp(n,0,10)]/12),t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)}catch(e){}
}
const showSnd=()=>{$('#sndBtn').setAttribute('aria-pressed',snd);$('#sndW').setAttribute('d',snd?'M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11':'M17 9.5l4 5m0-5l-4 5')};
$('#sndBtn').addEventListener('click',()=>{snd=!snd;try{localStorage.setItem('planner2027.snd',snd?'1':'0')}catch(e){}showSnd();plink(5)});showSnd();
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};

/* sparks: every finished thing flies into the small core in the header */
const fx=$('#fx'),fc=fx.getContext('2d');let sparks=[],fxOn=false;
const fxSize=()=>{const d=Math.min(2,devicePixelRatio||1);fx.width=innerWidth*d;fx.height=innerHeight*d;fc.setTransform(d,0,0,d,0,0)};fxSize();addEventListener('resize',fxSize);
function burst(x,y,col,n=14,home=true){
  if(RM)return;
  for(let i=0;i<n;i++){const a=Math.random()*6.283,s=80+Math.random()*230;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,r:2+Math.random()*3.6,col:Array.isArray(col)?col[i%col.length]:col,t:0,home:home&&i%2===0,life:home&&i%2===0?1.15:.75+Math.random()*.4})}
}
const elBurst=(el,col,n,home)=>{const r=el.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,col,n,home)};
ticks.push(dt=>{
  if(!sparks.length){if(fxOn){fc.clearRect(0,0,innerWidth,innerHeight);fxOn=false}return}
  fxOn=true;fc.clearRect(0,0,innerWidth,innerHeight);
  const m=$('#mini').getBoundingClientRect(),mx=m.left+19,my=m.top+19;let hit=false;
  sparks=sparks.filter(p=>{p.t+=dt;const u=p.t/p.life;if(u>=1){if(p.home)hit=true;return false}
    if(p.home&&p.t>.28){const k=((p.t-.28)/(p.life-.28))**2;p.x=lerp(p.x,mx,k*.35+.01);p.y=lerp(p.y,my,k*.35+.01)}else{p.vx*=1-2.4*dt;p.vy=p.vy*(1-2.4*dt)+(p.home?0:420*dt);p.x+=p.vx*dt;p.y+=p.vy*dt}
    fc.globalAlpha=p.home?1:1-u*u;fc.fillStyle=p.col;fc.beginPath();fc.arc(p.x,p.y,p.r*(p.home?1-u*.45:1-u*.6),0,7);fc.fill();return true});
  fc.globalAlpha=1;
  if(hit){const e=$('#mini');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}
});

/* ---------- WHOOP store ---------- */
let sel=null,mode2='rec',scrub=null;
const viewK=()=>sel||tK();
const wd=k=>W.d[k]||{};
const rc=v=>v==null?'#8c94ab':v>=67?COL.mint:v>=34?COL.sun:'#ff6b7c';
const avg=(f,ex)=>{const v=Object.keys(W.d).sort().slice(-30).filter(k=>k!==ex).map(k=>f(W.d[k])).filter(x=>x!=null);return v.length>=3?v.reduce((a,b)=>a+b,0)/v.length:null};
const sleepFor=k=>{const w=wd(k).s;if(w&&w.h!=null)return{v:w.h,w};const v=DY(k).sleep;return{v:v!=null?v:null}};
const wType=n=>/walk|dog|sauna|ice bath|meditat|massage|commut/i.test(n)?null:/^(activity|other)$/i.test(n)?'other':/hand/i.test(n)?'handball':/weight|lift|strength|functional|powerl|gym/i.test(n)?'gym':'cardio';
const TN={gym:'Gym',handball:'Handball',cardio:'Cardio',rest:'Rest',other:'Unlabelled session'};
function sess(k){const s=new Set(DY(k).train.filter(x=>x!=='rest'));for(const w of W.wo[k]||[]){const t=wType(w.n);if(t&&w.m>=(t==='other'?20:10))s.add(t)}return[...s]}
const whoopHas=(k,t)=>(W.wo[k]||[]).some(w=>wType(w.n)===t&&w.m>=10);
const weekSess=()=>{const o=[];for(let i=0;i<7;i++){const k=key(addD(weekStart(0),i));for(const t of sess(k))o.push({id:k+':'+t,t,k})}return o};
const dayScore=k=>{const d=DY(k),ev=eventsOn(k),tot=cfg.habits.length+ev.length;if(!tot)return null;return(cfg.habits.filter(h=>d.h[h.id]).length+ev.filter(e=>d.done[e.key]).length)/tot};
const hm=s=>{const m=/T(\d\d):(\d\d)/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
const relM=(s,k)=>{const m=/^(\d{4}-\d\d-\d\d)T/.exec(s||''),t=hm(s);return m&&t!=null?daysBetween(pk(k),pk(m[1]))*1440+t:null};
const catOf=t=>/\b(gym|handball|training|train|match|run|workout|football|swim|cardio|drills?|leg day|push|pull)\b/i.test(t)?'coral':/\b(walk|stretch|doctor|dentist|physio|yoga|meditat\w*|barber)\b/i.test(t)?'mint':/\b(work|study|meeting|code|coding|interview|exam|course|standup|project|deploy|plan)\b/i.test(t)?'sky':/\b(sleep|bed|nap|read|rest|movie|film)\b/i.test(t)?'lilac':/\b(lunch|dinner|breakfast|eat|cook|meal|call|mom|dad|friends?|birthday|coffee|date|family|party|buy)\b/i.test(t)?'sun':'none';
const cc=t=>COL[catOf(t)]||'#c9cede';

/* ---------- hero: living sky and core (one shader) ---------- */
const NOISE=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const FS_SKY=`precision highp float;uniform vec2 R;uniform float t,night,en,dim;uniform vec3 B,D,top,mid,bot;
${NOISE}void main(){
 vec2 f=gl_FragCoord.xy,uv=f/R;float y=uv.y;
 vec3 c=mix(mix(bot,mid,dim*.85),mid,smoothstep(.0,.5,y));c=mix(c,top,smoothstep(.42,1.,y));
 vec2 g=f/max(R.y,600.)*max(R.y,600.)/R.y*58.;vec2 id=floor(g);float s=h3(vec3(id,3.));
 if(s>.955&&night>.02){vec2 o=vec2(h3(vec3(id,5.)),h3(vec3(id,9.)))*.6+.2;float d=length(fract(g)-o);c+=smoothstep(.12+.05*s,.0,d)*night*(.4+.5*sin(t*(.6+s*2.)+s*600.)*.5+.25)*smoothstep(.02,.5,y);}
 float ax=uv.x*R.x/R.y;float w=n3(vec3(ax*1.3+t*.025,t*.04,1.))*.5+n3(vec3(ax*3.1-t*.04,t*.05,4.))*.2;
 float e=y-.30-w*.5;float band=smoothstep(.0,.07,e)*exp(-e*4.6);float ray=.55+.45*n3(vec3(ax*15.+w*6.,y*1.2,t*.16));
 c+=mix(B,D,.18)*band*ray*(.12+.36*night)*(.75+.5*en);
 float e2=y-.05-n3(vec3(ax*.9-t*.02,t*.03,9.))*.45;c+=mix(B,vec3(.45,.4,1.),.6)*smoothstep(0.,.12,e2)*exp(-e2*4.)*.13*(.4+night);
 c=mix(c,vec3(.043,.059,.118),dim*.62);
 vec2 a=vec2(ax,y);float as=R.x/R.y;vec2 q1=a-vec2(as*(.2+.1*sin(t*.07)),.34+.16*cos(t*.09)),q2=a-vec2(as*(.82+.08*cos(t*.06)),.62+.14*sin(t*.08)),q3=a-vec2(as*(.55+.16*sin(t*.05+2.)),.08+.1*cos(t*.07));
 c+=dim*(B*exp(-dot(q1,q1)*5.)*.26+vec3(.42,.32,.95)*exp(-dot(q2,q2)*5.5)*.27+vec3(.95,.38,.3)*exp(-dot(q3,q3)*8.)*.12);c+=(h3(vec3(f,t))-.5)/150.;gl_FragColor=vec4(c,1.);}`;
const FS_ORB=`precision highp float;uniform vec2 R;uniform float rad,t,breath,beat,en,fill,amp;uniform vec3 A,B,D,top;uniform vec3 P;uniform vec3 K[4];
${NOISE}void main(){
 vec2 p=(gl_FragCoord.xy-R*.5)/rad;float r=length(p);vec2 dr=p/max(r,.001);
 float hal=exp(-max(r-1.-breath*amp,0.)*2.5)*(1.-smoothstep(2.6,3.55,r));vec4 c=vec4(B*hal*(.30+.10*breath+.16*beat),0.);
 if(r<1.6){
  float de=(n3(vec3(dr*1.5,t*(.22+en*.5)))-.5)*(.08+.12*en);
  de+=P.z*.13*exp(-dot(p-P.xy,p-P.xy)*3.);
  float RR=1.+breath*amp+beat*.018+de;float px=1.6/rad;float al=smoothstep(RR+px,RR-px,r);

  if(al>0.){
   vec2 q=p/RR;float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=vec3(q,z);
   for(int i=0;i<4;i++){float ag=K[i].z;if(ag<3.){vec2 e=q-K[i].xy;float d=length(e);float x=d-ag*.95;n.xy+=e/max(d,.02)*sin(x*24.)*exp(-abs(x)*9.)*exp(-ag*1.5)*.55;}}
   n=normalize(n);float a=t*(.05+en*.08);mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 v=n;v.xz=m*v.xz;
   vec3 w3=v*1.25+vec3(0.,t*.035,t*.05);float f1=fb(w3*1.4);float f2=fb(w3*1.7+vec3(f1*2.6,f1*1.7,-f1*2.));float f3=fb(w3*2.1+vec3(f2*2.8,-f2*1.6,f1*2.));
   vec3 o=mix(A,B,smoothstep(.28,.66,f3));o=mix(o,D,smoothstep(.5,.78,f2)*.62);
   float vein=smoothstep(.055,.0,abs(f2-.47));o+=D*vein*(.16+.3*beat+.18*fill);
   vec3 l=normalize(vec3(-.45,.62,.65));float df=clamp(dot(n,l),0.,1.);float fr=pow(1.-z,2.3);
   o*=.42+.8*df;o*=mix(.5,1.08,smoothstep(.05,.8,length(q)));
   o+=mix(B,D,.6)*fr*(.72+.25*breath);o+=vec3(1.)*pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),46.)*.55;
   o+=mix(top,vec3(1.),.25)*pow(max(-n.y,0.),2.)*fr*.4;
   c=mix(c,vec4(o,1.),al);
  }}
 c.rgb+=(h3(vec3(gl_FragCoord.xy,t))-.5)/170.*c.a;gl_FragColor=c;}`;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const SKY=[[0,'#070a1c','#111838','#222c4e',1],[290,'#0a0f2c','#25264f','#54406a',.85],[385,'#1d3a68','#7d6284','#e0987a',.2],[520,'#15507f','#2c719f','#6aa6b8',0],[800,'#114672','#226590','#5a9bb2',0],[960,'#153f6c','#3f6f8d','#c49a78',0],[1030,'#242a5c','#8a4a66','#ee8b5c',.2],[1105,'#131539','#372c60','#7c4465',.7],[1230,'#080b20','#131a3a','#253058',1],[1440,'#070a1c','#111838','#222c4e',1]].map(a=>[a[0],hex(a[1]),hex(a[2]),hex(a[3]),a[4]]);
const skyAt=m=>{m=((m%1440)+1440)%1440;let i=0;while(SKY[i+1][0]<m)i++;const a=SKY[i],b=SKY[i+1],u=(m-a[0])/(b[0]-a[0]);return[1,2,3].map(j=>a[j].map((v,n)=>lerp(v,b[j][n],u))).concat(lerp(a[4],b[4],u))};
const PAL={mint:['#0a5548','#2bd3a0','#dcffee'],sun:['#6a3206','#f7a92b','#fff3cc'],red:['#5c0f2c','#f4506a','#ffd9cf'],lilac:['#241a63','#8a72f5','#eae3ff'],coral:['#641c12','#ff7048','#ffe2cd'],sky:['#0a2f63','#3f9df0','#dcf0ff']};
const corePal=()=>{const k=viewK();if(mode2==='sleep')return'lilac';if(mode2==='strain')return'coral';if(mode2==='done')return'sky';const r=wd(k).r;return r==null?'lilac':r>=67?'mint':r>=34?'sun':'red'};
const orb={pal:PAL.lilac.map(hex),sky:skyAt(realM()),night:1,en:.3,ph:0,hb:0,px:{x:0,v:0},py:{x:0,v:0},pz:{x:0,v:0},tx:0,ty:0,tz:0,rip:[[0,0,9],[0,0,9],[0,0,9],[0,0,9]],ri:0,fill:0,scale:1,vis:true,acc:0,n:0};
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
/* a full-canvas shader; comes back by itself if the graphics context is lost */
function shader(cv,fs,alpha){
  const g=cv.getContext('webgl',{antialias:false,alpha,premultipliedAlpha:true,powerPreference:'high-performance'}),o={g,U:null,cv};if(!g)return o;
  const init=()=>{const mk=(ty,x)=>{const q=g.createShader(ty);g.shaderSource(q,x);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(q));return q};
    const p=g.createProgram();g.attachShader(p,mk(g.VERTEX_SHADER,VS));g.attachShader(p,mk(g.FRAGMENT_SHADER,fs));g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
    const c={};o.U=new Proxy(c,{get:(q,n)=>n in q?q[n]:q[n]=g.getUniformLocation(p,n)})};
  try{init()}catch(e){console.warn('shader',e)}cv.addEventListener('webglcontextlost',e=>{e.preventDefault();o.U=null});cv.addEventListener('webglcontextrestored',()=>{try{init();sizeGL()}catch(e){}});return o;
}
const skyG=shader($('#sky'),FS_SKY,false),orbG=shader($('#orb'),FS_ORB,true);
function flatCore(){if(orbG.U||$('#flat'))return;const s=$('#dialSvg');s.insertAdjacentHTML('afterbegin','<circle id="flat" cx="300" cy="300" r="157"/>');s.querySelector('#flat').style.fill='var(--core)'}
let box={cx:0,cy:0,r:1};
function sizeGL(){
  const d=$('#dial').getBoundingClientRect(),dp=Math.min(1.5,devicePixelRatio||1)*orb.scale;
  if(d.width){box={cx:d.width/2,cy:d.height/2,r:d.width*.262};const n=Math.round(d.width*1.9*dp);if(orbG.cv.width!==n)orbG.cv.width=orbG.cv.height=n;if(orbG.g)orbG.g.viewport(0,0,n,n);box.pr=n/1.9*.262}
  const k=Math.min(1,devicePixelRatio||1)*orb.scale*.8,w=Math.max(2,Math.round(innerWidth*k)),h=Math.max(2,Math.round(innerHeight*k));if(skyG.cv.width!==w||skyG.cv.height!==h){skyG.cv.width=w;skyG.cv.height=h}if(skyG.g)skyG.g.viewport(0,0,w,h);
}
new ResizeObserver(sizeGL).observe($('#dial'));addEventListener('resize',sizeGL);
new IntersectionObserver(e=>orb.vis=e[e.length-1].isIntersecting).observe($('#dial'));
const toOrb=e=>{const r=$('#dial').getBoundingClientRect();return[(e.clientX-r.left-box.cx)/box.r,-(e.clientY-r.top-box.cy)/box.r]};
$('#hero').addEventListener('pointermove',e=>{const[x,y]=toOrb(e);orb.tx=x;orb.ty=y;orb.tz=Math.hypot(x,y)<1.6?1:0});
$('#hero').addEventListener('pointerleave',()=>orb.tz=0);
function ripple(x,y){orb.rip[orb.ri]=[x,y,0];orb.ri=(orb.ri+1)%4;orb.pz.v+=5}
let skyN=0,dimNow=0,breathe=null;
ticks.push((dt)=>{
  const k=viewK(),d=wd(k),rr=(d.s&&d.s.rr)||14,hr=d.rh||60;
  const target=skyAt(scrub!=null?scrub:sel?780:realM()),e=RM?1:1-Math.exp(-dt*(scrub!=null?9:2.6));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)orb.sky[i][j]=lerp(orb.sky[i][j],target[i][j],e);orb.night=lerp(orb.night,target[3],e);
  const pal=PAL[breathe?'sky':corePal()].map(hex);for(let i=0;i<3;i++)for(let j=0;j<3;j++)orb.pal[i][j]=lerp(orb.pal[i][j],pal[i][j],e);
  orb.en=lerp(orb.en,breathe?.12:clamp((d.x||0)/14,.12,1),e);orb.fill=lerp(orb.fill,dayScore(k)||0,e);
  if(!RM){orb.ph+=dt*rr/60;orb.hb+=dt*hr/60}
  /* keep it smooth on slower phones: fewer pixels first, then glass without live blur */
  const now=performance.now(),raw=(now-(orb.last||now))/1000;orb.last=now;if(raw>0&&raw<.25){orb.acc+=raw;orb.n++}
  if(orb.n>=60){const a=orb.acc/orb.n;orb.acc=orb.n=0;
    if(orb.tried&&a>orb.was*.93&&a<.037){orb.cap=true;orb.scale=orb.full;orb.tried=false;sizeGL()} /* fewer pixels changed nothing: Low Power Mode, so keep it pretty */
    else if(a>(orb.cap?.045:.0235)&&!window.__still){if(orb.scale>.5){orb.full=orb.tried?orb.full:orb.scale;orb.was=a;orb.tried=true;orb.scale*=.8;sizeGL()}else if(a>.042)document.documentElement.classList.add('lite')}else orb.tried=false}
  dimNow=lerp(dimNow,view!=='today'?1:clamp(scrollY/600,0,1),e);
  if(skyG.U&&(++skyN%(orb.scale<.6?3:2)===0||RM)){const g=skyG.g,U=skyG.U;g.uniform2f(U.R,skyG.cv.width,skyG.cv.height);g.uniform1f(U.t,T%2000);g.uniform1f(U.night,orb.night);g.uniform1f(U.en,orb.en);g.uniform1f(U.dim,dimNow);g.uniform3fv(U.B,orb.pal[1]);g.uniform3fv(U.D,orb.pal[2]);g.uniform3fv(U.top,orb.sky[0]);g.uniform3fv(U.mid,orb.sky[1]);g.uniform3fv(U.bot,orb.sky[2]);g.drawArrays(g.TRIANGLES,0,3)}
  if(!orb.vis||view!=='today')return;
  let b=Math.sin(orb.ph*6.2832),amp=.045;const hp=orb.hb%1,beat=RM||breathe?0:Math.exp(-hp*9)+.55*Math.exp(-Math.abs(hp-.28)*16);
  if(breathe){b=breatheStep(dt);amp=.17}
  spring(orb.px,orb.tx,60,11,dt);spring(orb.py,orb.ty,60,11,dt);spring(orb.pz,breathe?0:orb.tz,90,9,dt);
  for(const r of orb.rip)if(r[2]<9)r[2]+=dt;
  if(!orbG.U)return;const g=orbG.g,U=orbG.U;
  g.uniform2f(U.R,orbG.cv.width,orbG.cv.height);g.uniform1f(U.rad,box.pr||1);g.uniform1f(U.t,T%2000);g.uniform1f(U.breath,RM&&!breathe?0:b);g.uniform1f(U.amp,amp);g.uniform1f(U.beat,beat);g.uniform1f(U.en,orb.en);g.uniform1f(U.fill,orb.fill);
  g.uniform3fv(U.A,orb.pal[0]);g.uniform3fv(U.B,orb.pal[1]);g.uniform3fv(U.D,orb.pal[2]);g.uniform3fv(U.top,orb.sky[0]);g.uniform3f(U.P,orb.px.x,orb.py.x,orb.pz.x);g.uniform3fv(U['K[0]'],orb.rip.flat());g.drawArrays(g.TRIANGLES,0,3);
});
/* guided breathing: in for 4, out for 6, two minutes, on the core itself */
function breatheStep(dt){
  breathe.t+=dt;const c=breathe.t%10,inn=c<4,u=inn?c/4:1-(c-4)/6,s=.5-Math.cos(u*Math.PI)/2,left=Math.ceil(120-breathe.t);
  if(inn!==breathe.inn){breathe.inn=inn;$('#midL').textContent=inn?'Breathe in':'Breathe out';plink(inn?2:0,'sine',.05,1.4);buzz(inn?30:14)}
  if(left!==breathe.left){breathe.left=left;$('#midV').textContent=`${Math.floor(Math.max(0,left)/60)}:${pad(Math.max(0,left)%60)}`}
  if(left<=0)breatheEnd(true);return s*2-1;
}
function breatheEnd(done){if(!breathe)return;const t=breathe.t;breathe=null;document.documentElement.classList.remove('calm');$('#brBtn').lastChild.textContent='Breathe with it';midNow.key='';midText();if(done){mutDay(tK(),d=>{d.br=(d.br||0)+2});elBurst($('#dial'),[COL.sky,COL.ink],40);toast('Two minutes of calm, done')}else if(t>30)mutDay(tK(),d=>{d.br=Math.round(((d.br||0)+t/60)*10)/10})}
function breatheStart(){if(breathe){breatheEnd(false);return}go('today');scrollTo({top:0,behavior:RM?'auto':'smooth'});scrub=null;breathe={t:0,inn:null,left:null};$('#midV').style.fontSize='';document.documentElement.classList.add('calm');$('#brBtn').lastChild.textContent='Stop'}
$('#brBtn').addEventListener('click',breatheStart);

/* ---------- views ---------- */
let view='today';const VIEWS=['today','food','body','life','week','year'],scrolls={};
function go(v,push=true){
  if(!VIEWS.includes(v)||v===view)return;if(breathe)breatheEnd(false);scrolls[view]=scrollY;view=v;
  for(const x of VIEWS)$('#v-'+x).classList.toggle('on',x===v);navMark();scrollTo(0,scrolls[v]||0);
  if(push)try{history.replaceState(null,'','#'+v)}catch(e){}plink(VIEWS.indexOf(v)*2+2,'triangle',.05,.2);
  if(v==='week'){renderCal();if(!scrolls.w){scrolls.w=1;scrollCal()}}if(v==='year')renderGoals();if(v==='body')renderBody();if(v==='life')renderLife();if(v==='food')renderFood();if(v==='today'){sizeGL();renderHero()}
}
const navMark=()=>{lensTo(VIEWS.indexOf(view));document.querySelectorAll('.nav a,.dock a').forEach(a=>{const on=a.getAttribute('href')==='#'+view;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')})};
/* the glass lens under the active icon: stretches like a drop while it travels */
let lensX=null;
const lensTo=n=>{const l=$('#lens'),q=l.offsetWidth||74,x=n*q,from=lensX;lensX=x;l.style.transform=`translateX(${x}px)`;if(from==null||from===x||RM||!l.animate)return;const far=Math.abs(x-from)/q;l.animate([{transform:`translateX(${from}px) scale(1,1)`},{transform:`translateX(${(from+x)/2}px) scale(${1.12+far*.16},.84)`,offset:.42},{transform:`translateX(${x+(x>from?5:-5)}px) scale(.95,1.05)`,offset:.76},{transform:`translateX(${x}px) scale(1,1)`}],{duration:430+far*60,easing:'cubic-bezier(.3,.7,.3,1)'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const v=a.getAttribute('href').slice(1);if(v===view)scrollTo({top:0,behavior:RM?'auto':'smooth'});else go(v)});
addEventListener('hashchange',()=>go(location.hash.slice(1),false));
/* light follows the pointer across the glass */
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const p=e.target.closest&&e.target.closest('.panel');if(p){const r=p.getBoundingClientRect();p.style.setProperty('--mx',e.clientX-r.left+'px');p.style.setProperty('--my',e.clientY-r.top+'px')}},{passive:true});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,dialog'))return;const n={1:'today',2:'food',3:'body',4:'life',5:'week',6:'year'}[e.key];if(n&&!e.metaKey&&!e.ctrlKey){go(n);return}if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k')){e.preventDefault();go('today');$('#dump').focus();$('#dumpSec').scrollIntoView({block:'center'})}if(e.key==='b'&&!e.metaKey&&!e.ctrlKey)breatheStart();if(e.key==='Escape'&&breathe)breatheEnd(false)});

/* ---------- the 24 hour dial: midnight at the bottom, noon at the top ---------- */
const ang=m=>m/1440*Math.PI*2+Math.PI/2;
const pt=(m,r)=>[300+Math.cos(ang(m))*r,300+Math.sin(ang(m))*r].map(v=>+v.toFixed(2));
const arc=(a,b,r)=>{b=Math.min(b,a+1435);const[x,y]=pt(a,r),[u,v]=pt(b,r);return`M${x} ${y}A${r} ${r} 0 ${b-a>720?1:0} 1 ${u} ${v}`};
$('#dTicks').innerHTML=`<circle cx="300" cy="300" r="246" fill="none" stroke="rgba(8,11,26,.34)" stroke-width="30"/>`+Array.from({length:48},(_,i)=>{const m=i*30,a=pt(m,i%2?269:267),b=pt(m,i%12===0?281:i%2?272:275);if(i%12===0)return'';return`<path d="M${a}L${b}" stroke="#fff" stroke-width="${i%12===0?3:1.6}" stroke-linecap="round" opacity="${i%12===0?.95:i%2?.3:.55}"/>`}).join('')+'<g id="dLab"></g>';
function renderDial(){
  const k=viewK(),w=wd(k),ev=eventsOn(k),d=DY(k);let s='';
  $('#dLab').innerHTML=[[0,300,584],[360,24,306],[720,300,32],[1080,576,306]].map(([m,x,y])=>`<text x="${x}" y="${y-(m===720?5:0)}" text-anchor="middle" opacity=".9"${m===360?' transform="rotate(-90 24 300)"':m===1080?' transform="rotate(90 576 300)"':''}>${fmtT(m)}</text>`).join('');
  if(w.s&&w.s.b!=null)s+=`<path class="arc" data-t="Asleep ${fmtT((w.s.b+1440)%1440)} to ${fmtT(w.s.w%1440)}" d="${arc(w.s.b,w.s.w,246)}" fill="none" stroke="${COL.lilac}" stroke-width="16" stroke-linecap="round" opacity="${mode2==='sleep'||mode2==='rec'?1:.6}"/>`;
  for(const e of ev){if(e.start==null)continue;const on=d.done[e.key],c=cc(e.title);s+=`<path class="arc" data-k="${esc(e.key)}" data-t="${esc(e.title)}, ${fmtT(e.start)}" d="${arc(e.start+4,e.start+Math.max(12,(e.dur||60)-4),246)}" fill="none" stroke="${c}" stroke-width="${on?16:9}" stroke-linecap="round" opacity="${on?1:.92}"/>`}
  for(const o of W.wo[k]||[])if(o.a!=null)s+=`<path class="arc" data-t="${esc(cap(o.n))}, ${o.m} min" d="${arc(o.a,o.a+Math.max(10,o.m),225)}" fill="none" stroke="${COL.coral}" stroke-width="7" stroke-linecap="round"/>`;
  $('#dArcs').innerHTML=s;placeNow();
}
const cap=s=>{s=String(s||'').replace(/[_-]/g,' ');return s.charAt(0).toUpperCase()+s.slice(1)};
const hand={x:realM(),v:0};
function placeNow(){const m=hand.x,[x,y]=pt(m,267),[a,b]=pt(m,186);$('#nowB').setAttribute('cx',x);$('#nowB').setAttribute('cy',y);$('#nowH').setAttribute('cx',x);$('#nowH').setAttribute('cy',y);const l=$('#nowL');l.setAttribute('x1',x);l.setAttribute('y1',y);l.setAttribute('x2',a);l.setAttribute('y2',b);$('#dNow').style.opacity=sel&&scrub==null?.25:1}
ticks.push(dt=>{if(!orb.vis||view!=='today')return;let to=scrub!=null?scrub:realM();while(to-hand.x>720)hand.x+=1440;while(hand.x-to>720)hand.x-=1440;if(Math.abs(to-hand.x)>.05||Math.abs(hand.v)>.5){spring(hand,to,scrub!=null?420:70,scrub!=null?38:9,dt);placeNow()}$('#nowH').setAttribute('r',(20+Math.sin(T*3)*4).toFixed(1))});
const evM=e=>{const r=$('#dial').getBoundingClientRect(),a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);return Math.round((((a-Math.PI/2)/(Math.PI*2)*1440)%1440+1440)%1440/5)*5%1440};
function scrubTo(m){const old=scrub;scrub=m;if(old!=null&&Math.floor(old/30)!==Math.floor(m/30))plink(Math.floor(m/144),'triangle',.035,.12);$('#ringHit').setAttribute('aria-valuenow',m);midText()}
let ringDown=null;
$('#ringHit').addEventListener('pointerdown',e=>{e.preventDefault();$('#ringHit').setPointerCapture(e.pointerId);ringDown={x:e.clientX,y:e.clientY,moved:false};scrubTo(evM(e))});
$('#ringHit').addEventListener('pointermove',e=>{if(!ringDown)return;if(Math.hypot(e.clientX-ringDown.x,e.clientY-ringDown.y)>6)ringDown.moved=true;scrubTo(evM(e))});
const ringUp=()=>{if(!ringDown)return;const mv=ringDown.moved,m=scrub;ringDown=null;if(!mv){const e=at(m).find(x=>x.kind);if(e){scrub=null;midText();openEditor(e);return}setTimeout(()=>{if(!ringDown){scrub=null;midText()}},1600);return}scrub=null;midText()};
$('#ringHit').addEventListener('pointerup',ringUp);$('#ringHit').addEventListener('pointercancel',ringUp);
let keyT=0;$('#ringHit').addEventListener('keydown',e=>{const s={ArrowRight:15,ArrowUp:15,ArrowLeft:-15,ArrowDown:-15}[e.key];if(!s)return;e.preventDefault();scrubTo((((scrub??realM())+s)%1440+1440)%1440);clearTimeout(keyT);keyT=setTimeout(()=>{scrub=null;midText()},2500)});
function at(m){const k=viewK(),o=[];for(const e of eventsOn(k))if(e.start!=null&&((m>=e.start&&m<e.start+(e.dur||60))||(m+1440>=e.start&&m+1440<e.start+(e.dur||60))))o.push(e);for(const w of W.wo[k]||[])if(w.a!=null&&m>=w.a&&m<w.a+w.m)o.push({title:cap(w.n)+` · ${w.m} min`});const s=wd(k).s;if(s&&s.b!=null&&((m>=s.b&&m<s.w)||(m-1440>=s.b&&m-1440<s.w)))o.push({title:'Asleep'});return o}
$('#orbHit').addEventListener('pointerdown',e=>{const[x,y]=toOrb(e);ripple(clamp(x,-.9,.9),clamp(y,-.9,.9));buzz(12)});
$('#orbHit').addEventListener('click',()=>{if(breathe){breatheEnd(false);return}const M=['rec','sleep','strain','done'];setMode(M[(M.indexOf(mode2)+1)%4])});

/* ---------- hero words and numbers ---------- */
const MODES=[['rec','Recovery',COL.mint],['sleep','Sleep',COL.lilac],['strain','Strain',COL.coral],['done','Day done',COL.sky]];
function metVal(m,k){const w=wd(k);if(m==='rec')return w.r!=null?[w.r,'%',0]:null;if(m==='sleep'){const s=sleepFor(k).v;return s!=null?[s,'h',1]:null}if(m==='strain')return w.x!=null?[w.x,'',1]:null;const s=dayScore(k);return s!=null?[Math.round(s*100),'%',0]:null}
const fmtV=v=>v?`${v[0].toFixed(v[2])}<small>${v[1]}</small>`:'–';
let midNow={key:'',v:0};
function midText(){
  if(breathe)return;
  const v=$('#midV'),l=$('#midL'),k=viewK();
  if(scrub!=null){const a=at(scrub);v.style.fontSize='clamp(30px,6.6vw,52px)';v.textContent=fmtT(scrub);l.textContent=a.length?a.map(x=>x.title).slice(0,2).join(', '):'Free';midNow.key='';return}
  v.style.fontSize='';const mv=metVal(mode2,k),w=wd(k);
  l.textContent=!mv?(mode2==='done'?'nothing planned':'no reading yet'):mode2==='rec'?(w.r>=67?'recovered':w.r>=34?'holding steady':'take it easy'):mode2==='sleep'?(w.s&&w.s.n?`of ${w.s.n.toFixed(1)}h needed`:'slept'):mode2==='strain'?'strain, out of 21':'of the day done';
  const kk=mode2+k+(mv?mv[0]:'');if(!mv){v.textContent='–';midNow={key:kk,v:0};return}
  if(kk===midNow.key)return;const from=midNow.v||0,t0=performance.now();midNow={key:kk,v:mv[0]};
  if(RM){v.innerHTML=fmtV(mv);return}
  const step=n=>{if(midNow.key!==kk||scrub!=null)return;const u=Math.min(1,(n-t0)/650),e=1-(1-u)**3;v.innerHTML=fmtV([lerp(from,mv[0],e),mv[1],mv[2]]);if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step);
}
function setMode(m){mode2=m;ripple(0,0);plink(MODES.findIndex(x=>x[0]===m)*2+1);renderHero()}
const signed=(v,u='')=>`${Math.abs(Math.round(v))}${u} ${v>=0?'above':'below'} your usual`;
function sayFor(k){
  const w=wd(k),isT=k===tK(),r=w.r,sl=w.s,h=avg(x=>x.h,k),L=[];let hd;
  if(r==null)hd=isT?(Object.keys(W.d).length?'No recovery score yet today':'Your day, alive'):'No WHOOP reading this day';
  else if(isT&&logM()>=1440)hd='Late one. Time to wind down.';
  else if(r>=67)hd=isT?(w.x>=12?'Big day in the bank':'Charged up. Go use it.'):'You were charged up';
  else if(r>=34)hd=isT?'Steady. Train with control.':'A steady day';
  else hd=isT?'Low battery. Go gentle.':'A low battery day';
  if(sl){const df=sl.n!=null?sl.h-sl.n:null;L.push(`${sl.h.toFixed(1)}h of sleep${df==null?'':df>=0?', more than you needed':`, ${Math.abs(df).toFixed(1)}h short of what you needed`}.`)}
  if(w.h!=null&&h!=null)L.push(`HRV ${Math.round(w.h)} ms, ${signed(w.h-h)}.`);
  if(isT){const nx=eventsOn(k).find(e=>e.start!=null&&e.start>logM()&&!DY(k).done[e.key]);if(nx)L.push(`Next up: ${nx.title}, ${fmtT(nx.start)}.`)}
  else if(w.x!=null)L.push(`Strain reached ${w.x.toFixed(1)}.`);
  if(!L.length)L.push('Tap the core, spin the ring, fill the tank. Everything here answers back.');
  return[hd,L.join(' ')];
}
function renderHero(){
  const k=viewK(),d=pk(k),n=new Date(),late=!sel&&key(n)!==k,[a,b]=sayFor(k);
  $('#hDate').textContent=`${DL[d.getDay()]} ${d.getDate()} ${ML[d.getMonth()]}${late?', still going':''}`;$('#hSay').textContent=a;$('#hSub').textContent=b;
  const y=n.getFullYear(),td=new Date(y,n.getMonth(),n.getDate()),to=daysBetween(td,new Date(2027,0,1));
  $('#hCd').textContent=to>1?`${to} days until 2027`:to===1?'2027 starts tomorrow':y===2027?`Day ${1-to} of 2027`:`${daysBetween(td,new Date(y+1,0,1))} days left in ${y}`;
  $('#mets').innerHTML=MODES.map(([m,l,c])=>`<button class="met${m===mode2?' on':''}" data-m="${m}" aria-pressed="${m===mode2}" style="--c:${m==='rec'?rc(wd(k).r):c}"><i></i><b>${fmtV(metVal(m,k)).replace('<small>','').replace('</small>','')}</b><span>${l}</span></button>`).join('');
  $('#beads').innerHTML=Array.from({length:14},(_,i)=>{const q=key(addD(today(),i-13)),r=wd(q).r,x=pk(q);return`<button class="bead${q===k?' on':''}" data-k="${q}" aria-pressed="${q===k}" aria-label="${esc(fmtDate(q))}${r!=null?`, recovery ${r}%`:''}" style="${r!=null?`--c:${rc(r)}`:''}"><i></i>${i===13?'Today':`<span><u>${DN[x.getDay()].slice(0,2)} </u>${x.getDate()}</span>`}</button>`}).join('');
  const pal=PAL[corePal()][1],rs=document.documentElement.style;rs.setProperty('--core',pal);rs.setProperty('--breath',(60/((wd(k).s||{}).rr||14)).toFixed(2)+'s');
  $('#backNow').classList.toggle('hide',!sel);midText();renderDial();wStatus();
}
$('#mets').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)});
$('#beads').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){plink(4);setSel(b.dataset.k)}});
$('#backNow').addEventListener('click',()=>setSel(tK()));
function setSel(k){if(k>tK())return;sel=k===tK()?null:k;ripple(0,0);renderHero();renderBody()}
function renderMini(){const s=dayScore(tK())||0;$('#miniArc').style.strokeDashoffset=106.8*(1-s)}

/* ---------- brain dump ---------- */
const EX=['handball tomorrow 9pm 90 min','call Mom sat 5pm','buy eggs'];
const lines=()=>$('#dump').value.split(/\n|;|,(?=\s*\D)/).map(x=>x.trim()).filter(Boolean);
let lastN=0;
function renderPrev(){
  const L=lines(),ta=$('#dump');ta.style.height='58px';ta.style.height=Math.min(240,Math.max(58,ta.scrollHeight))+'px';
  $('#dumpPrev').innerHTML=L.length?L.slice(0,12).map((l,i)=>{const p=parse(l);return`<span class="chip${i>=lastN?' pop':''}" data-ty="${p.type}" style="--c:${cc(p.title)}"><b>${esc(p.title)}</b><em>${esc(parseTxt(p))}</em></span>`}).join('')+(L.length>12?`<span class="chip">${L.length-12} more</span>`:''):EX.map(e=>`<button type="button" class="chip ex">${esc(e)}</button>`).join('');
  lastN=L.length;$('#sortBtn').textContent=L.length>1?`Sort ${L.length}`:'Sort it';
}
$('#dumpPrev').addEventListener('click',e=>{const b=e.target.closest('.ex');if(!b)return;$('#dump').value=b.textContent;renderPrev();$('#dump').focus()});
$('#dump').addEventListener('input',renderPrev);
$('#dump').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();sortDump()}});
function flyChips(){
  if(RM)return;document.querySelectorAll('#dumpPrev .chip').forEach((c,i)=>{
    const r=c.getBoundingClientRect(),to=$(c.dataset.ty==='list'?'#listP':'#planP').getBoundingClientRect(),g=c.cloneNode(true);g.classList.remove('pop');Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',zIndex:70,margin:0});document.body.append(g);
    const dx=to.left+to.width/2-r.left-r.width/2,dy=Math.min(to.top+40,innerHeight+60)-r.top;
    g.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.3}px,${-46-i*6}px) rotate(${i%2?5:-5}deg)`,opacity:1,offset:.35},{transform:`translate(${dx}px,${dy}px) scale(.35)`,opacity:.2}],{duration:760,delay:i*70,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'}).onfinish=()=>{burst(r.left+r.width/2+dx,r.top+dy,cc(c.textContent),7,false);g.remove()};
  });
}
function sortDump(){
  const L=lines();if(!L.length){$('#dump').focus();return}
  flyChips();const items=L.map(parse),snap=commit(items);$('#dump').value='';lastN=0;renderPrev();plink(6);
  const li=items.filter(p=>p.type==='list').length,ev=items.length-li;
  toast([ev?`${ev} on the calendar`:'',li?`${li} on the list`:''].filter(Boolean).join(', '),snap);
}
$('#sortBtn').addEventListener('click',sortDump);

/* ---------- today's plan ---------- */
function renderToday(){
  const k=tK(),d=DY(k),ev=eventsOn(k),m=logM();
  $('#tlList').innerHTML=ev.map(e=>{const on=!!d.done[e.key],now=e.start!=null&&m>=e.start&&m<e.start+(e.dur||60);return`<div class="tl${on?' done':''}${now?' now':''}" style="--c:${cc(e.title)}"><span class="bar"></span><button class="nm" data-k="${esc(e.key)}"><b>${esc(e.title)}</b><span>${e.start==null?'Any time':`${esc(fmtT(e.start))}, ${esc(fmtDur(e.dur||60))}`}${now?', now':''}${e.s?', example':''}</span></button><button class="tick${on?' on':''}" data-k="${esc(e.key)}" aria-pressed="${on}" aria-label="Done: ${esc(e.title)}"><i></i></button></div>`}).join('')||'<div class="empty">Nothing planned yet. Type it below, like “gym 8pm”.</div>';
  $('#tlCount').textContent=ev.length?`${ev.filter(e=>d.done[e.key]).length} of ${ev.length}`:'';
  const h=cfg.habits.filter(x=>!d.h[x.id]).length,p=cfg.set.protein-(d.protein||0),w=cfg.set.water-(d.water||0),q=[w>0?`${LT(w)} L of water`:'',p>0?`${p} g of protein`:'',h>0?`${h} habit${h>1?'s':''}`:''].filter(Boolean);
  $('#todaySay').textContent=q.length?`Left today: ${q.join(', ')}.`:'Everything is full. Enjoy it.';renderMini();
}
$('#tlList').addEventListener('click',e=>{
  const b=e.target.closest('.tick');if(b){const kk=b.dataset.k,on=!DY(tK()).done[kk];if(on){elBurst(b,cc(b.closest('.tl').querySelector('b').textContent),16);plink(7);buzz(15)}mutDay(tK(),d=>{if(d.done[kk])delete d.done[kk];else d.done[kk]=1});dayChanged();return}
  const n=e.target.closest('.nm');if(n){const i=findInst(n.dataset.k,tK());if(i)openEditor(i)}
});
$('#tlForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#tlIn').value.trim();if(!v)return;let p=parse(v);if(p.type==='list')p={type:'event',title:p.title,date:tK(),start:null,dur:60};const s=commit([p]);$('#tlIn').value='';plink(4);toast(`Added ${p.title}, ${parseTxt(p)}`,s)});
function dayChanged(){renderToday();renderHero();renderCal();renderNums();bloomData()}

/*@@GARD*/
/* ---------- protein: load the bar, hit the target, lift it ---------- */
const plateOf=g=>g>=38?{h:1,w:19,c:COL.coral}:g>=28?{h:.88,w:17,c:COL.sky}:g>=16?{h:.7,w:14,c:COL.sun}:{h:.52,w:11,c:COL.mint};
const barS={pl:[],lift:{x:0,v:0},bend:{x:0,v:0},bump:{x:0,v:0},n:0};
function platesFor(d){let p=Array.isArray(d.pl)?d.pl.filter(x=>x>0):[],s=p.reduce((a,b)=>a+b,0),t=Math.max(0,(d.protein||0)-foodP(d));return s!==t?splitP(t):p}
const splitP=t=>{const p=[];for(const g of[40,30,20,10])while(t>=g){p.push(g);t-=g}if(t>0)p.push(t);return p};
let ctlC=[0,0];const ctlY=s=>{if(ctlC[0]!==s.h+s.w)ctlC=[s.h+s.w,$('.plates').getBoundingClientRect().top-s.cv.getBoundingClientRect().top];return ctlC[1]||s.h-80};
scene($('#cBar'),(s,dt)=>{
  const{c,w,h}=s,d=DY(tK()),P=[...platesFor(d),...splitP(foodP(d))],tot=d.protein||0,tg=cfg.set.protein,win=tot>=tg;
  while(barS.pl.length>P.length){barS.pl.pop();barS.bump.v-=60}
  P.forEach((g,i)=>{if(!barS.pl[i]){barS.pl[i]={g,o:{x:RM?0:1,v:0},hit:false}}barS.pl[i].g=g});
  spring(barS.lift,win?1:0,26,5.2,dt);spring(barS.bend,clamp(tot/tg,0,1.3)*13,70,5,dt);spring(barS.bump,0,190,9,dt);
  const topY=166,ctl=ctlY(s)-12,mh=clamp((ctl-topY)*.74,60,150),rest=ctl-mh/2-6,cy=lerp(rest,topY+mh/2,barS.lift.x)+barS.bump.x,cx=w/2,half=Math.min(w*.45,330),col=half*.36,bd=barS.bend.x*(1+barS.lift.x*.8);
  const floor=rest+mh/2+2;c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(cx,floor+4,half*(.9-barS.lift.x*.12),7,0,0,7);c.fill();
  if(win&&!RM){const g=c.createRadialGradient(cx,cy,10,cx,cy,half);g.addColorStop(0,`rgba(255,207,92,${.2+.06*Math.sin(T*2.4)})`);g.addColorStop(1,'rgba(255,207,92,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
  const yAt=x=>{const u=Math.abs(x-cx)/half;return cy+bd*u*u};
  c.strokeStyle='#d9dde8';c.lineCap='round';c.lineWidth=6;c.beginPath();c.moveTo(cx-half,yAt(cx-half));c.quadraticCurveTo(cx,cy-bd,cx+half,yAt(cx+half));c.stroke();
  const tw=barS.pl.reduce((a,p)=>a+plateOf(p.g).w+3,0),sc=Math.min(1,(half-col-10)/Math.max(1,tw));
  let off=0;for(const p of barS.pl){const q=plateOf(p.g);spring(p.o,0,120,15,dt);if(!p.hit&&p.o.x<.06){p.hit=true;barS.bump.v+=70+p.g*2;}
    const pw=q.w*sc,ph=mh*q.h;for(const sd of[-1,1]){const x=cx+sd*(col+off+pw/2+p.o.x*(half+80)),y=yAt(clamp(x,cx-half,cx+half));c.save();c.translate(x,y);c.rotate(sd*Math.atan(2*bd*Math.abs(x-cx)/(half*half))*.9+p.o.x*sd*1.2);c.fillStyle=q.c;c.beginPath();c.roundRect(-pw/2,-ph/2,pw,ph,Math.min(6,pw/2));c.fill();c.fillStyle='rgba(0,0,0,.16)';c.fillRect(-pw/2+pw*.62,-ph/2+4,pw*.38-1,ph-8);c.restore()}off+=pw+3*sc}
  c.strokeStyle='#9aa2b8';c.lineWidth=13;for(const sd of[-1,1]){const x=cx+sd*(col-5);c.beginPath();c.moveTo(x,yAt(x)-6);c.lineTo(x,yAt(x)+6);c.stroke()}
});
$('#pBtns').innerHTML=[[10,44,COL.mint],[20,50,COL.sun],[30,56,COL.sky],[40,62,COL.coral]].map(([g,s,c])=>`<button class="plate" data-g="${g}" aria-label="Add ${g} grams" style="width:${s}px;height:${s}px;background:${c}">${g}</button>`).join('');
function renderProtein(){const d=DY(tK()),p=d.protein||0,t=cfg.set.protein;$('#pVal').innerHTML=`${p}<small>of ${t} g</small>`;$('#pSay').textContent=p>=t?'Lifted. Target hit.':p?`${t-p} g more and the bar goes up.${foodP(d)?` ${foodP(d)} g came from your food log.`:''}`:'Tap a plate to load the bar.';$('#pUndo').classList.toggle('hide',p-foodP(d)<=0);renderFood()}
function addProt(g){if(!Number.isFinite(g)||g<=0)return;const was=DY(tK()).protein||0;mutDay(tK(),d=>{const p=platesFor(d);p.push(g);d.pl=p;d.protein=p.reduce((a,b)=>a+b,0)+foodP(d)});plink(clamp(Math.round(was/20),0,10),'triangle');buzz(18);if(was<cfg.set.protein&&was+g>=cfg.set.protein)setTimeout(()=>{elBurst($('#cBar'),[COL.sun,COL.coral,COL.ink],46);plink(10)},420);renderProtein();renderToday();renderNums();renderYear()}
$('#pBtns').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b)addProt(+b.dataset.g)});
$('#pForm').addEventListener('submit',e=>{e.preventDefault();addProt(Math.round(+$('#pIn').value));$('#pIn').value=''});
$('#pUndo').addEventListener('click',()=>{mutDay(tK(),d=>{const p=platesFor(d);p.pop();d.pl=p;d.protein=p.reduce((a,b)=>a+b,0)+foodP(d)});renderProtein();renderToday();renderNums();renderYear()});

/* ---------- training: every session is a ball in the net ---------- */
const SPOT=[[.12,.17],[.88,.17],[.12,.83],[.88,.83],[.5,.45],[.5,.14],[.3,.5],[.7,.5],[.32,.86],[.68,.86],[.3,.15],[.7,.15],[.1,.5],[.9,.5]];
const BC={handball:COL.coral,gym:COL.ink,cardio:COL.sky,other:COL.sun};
const goal={nx:18,ny:11,z:null,v:null,balls:[],shown:false};goal.z=new Float32Array(18*11);goal.v=new Float32Array(18*11);
const kick=(u,v,f)=>{for(let j=1;j<goal.ny-1;j++)for(let i=1;i<goal.nx-1;i++){const d=Math.hypot(i/(goal.nx-1)-u,(j/(goal.ny-1)-v)*.7);goal.v[j*goal.nx+i]+=f*Math.exp(-d*d*60)}};
function syncBalls(){const S=weekSess();goal.balls=goal.balls.filter(b=>S.some(s=>s.id===b.id));S.forEach((s,i)=>{const b=goal.balls.find(x=>x.id===s.id);if(b){b.i=i}else goal.balls.push({id:s.id,t:s.t,i,u:0,wait:goal.shown?0:.25+i*.28,in:false,rot:Math.random()*6})})}
const gScene=scene($('#cGoal'),(s,dt)=>{
  const{c,w,h}=s,gw=Math.min(w*.8,(h-190)*1.5),gh=gw/1.5,x0=(w-gw)/2,y0=66,fl=y0+gh;
  c.fillStyle='rgba(120,130,235,.2)';c.beginPath();c.moveTo(0,fl);c.lineTo(w,fl);c.lineTo(w,h);c.lineTo(0,h);c.fill();c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=3;c.beginPath();c.ellipse(w/2,fl,gw*.82,h-fl-74,0,0,Math.PI);c.stroke();
  const{nx,ny,z,v}=goal;if(!RM)for(let q=0;q<2;q++){const d=dt/2;for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;v[k]+=((z[k-1]+z[k+1]+z[k-nx]+z[k+nx]-4*z[k])*240-z[k]*26-v[k]*3.1)*d}for(let k=0;k<z.length;k++)z[k]+=v[k]*d}
  const P=(i,j)=>{const q=z[j*nx+i],e=Math.sin(i/(nx-1)*3.14)*Math.sin(j/(ny-1)*3.14);return[x0+i/(nx-1)*gw+(i/(nx-1)-.5)*-e*16-q*.12*(i/(nx-1)-.5),y0+j/(ny-1)*gh+e*5+q*.45+(RM?0:Math.sin(T*1.2+i*.5)*e*.9)]};
  c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1.1;c.beginPath();for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=P(i,j);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const p=P(i,j);j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke();
  const R=Math.max(12,gw*.058),n=Math.min(14,cfg.set.train);
  for(let i=0;i<n;i++)if(!goal.balls.some(b=>b.i===i&&b.in)){const[u,q]=SPOT[i],pl=1+(RM?0:Math.sin(T*2+i)*.05);c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=2;c.setLineDash([5,6]);c.lineDashOffset=-T*8;c.beginPath();c.arc(x0+u*gw,y0+q*gh,R*1.15*pl,0,7);c.stroke();c.setLineDash([])}
  const post=(x,y,ww,hh,ver)=>{const L=ver?hh:ww,m=Math.round(L/20),st=L/m;for(let i=0;i<m;i++){c.fillStyle=i%2?'#f6f2ea':COL.coral;ver?c.fillRect(x,y+i*st,ww,st+.5):c.fillRect(x+i*st,y,st+.5,hh)}};
  post(x0-9,y0-9,gw+18,9,false);post(x0-9,y0,9,gh,true);post(x0+gw,y0,9,gh,true);
  for(const b of goal.balls){if(b.wait>0){b.wait-=dt;if(!RM)continue}const sp=SPOT[b.i]||[.15+(b.i%5)*.17,1.12],tx=x0+sp[0]*gw,ty=y0+sp[1]*gh;b.u=RM?1:Math.min(1,b.u+dt/.5);const e=b.u,sx=w/2+(b.i%2?-1:1)*w*.18,sy=h+30,x=lerp(sx,tx,e),y=lerp(sy,ty,e)-Math.sin(e*3.14)*46*(1-sp[1]*.6),r=lerp(R*2.7,R,e);
    if(!b.in&&b.u>=1){b.in=true;if(sp[1]<1){kick(sp[0],sp[1],880);plink(2+b.i,'triangle',.07)}}if(!b.in)b.rot+=dt*14;
    const nz=b.in&&sp[1]<1?z[Math.round(sp[1]*(ny-1))*nx+Math.round(sp[0]*(nx-1))]*.4:0;
    c.save();c.translate(x,y+nz);c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.arc(2,4,r,0,7);c.fill();c.rotate(b.rot);c.fillStyle=BC[b.t];c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle='rgba(18,20,31,.6)';c.lineWidth=Math.max(1.4,r*.09);c.beginPath();for(let i=0;i<5;i++){const a=i*1.2566,a2=a+1.2566;c.moveTo(Math.cos(a)*r*.42,Math.sin(a)*r*.42);c.lineTo(Math.cos(a2)*r*.42,Math.sin(a2)*r*.42);c.moveTo(Math.cos(a)*r*.42,Math.sin(a)*r*.42);c.lineTo(Math.cos(a)*r*.96,Math.sin(a)*r*.96)}c.stroke();c.restore()}
},()=>{goal.shown=true});
$('#cGoal').parentElement.addEventListener('pointermove',e=>{const s=gScene,r=s.cv.getBoundingClientRect(),gw=Math.min(s.w*.8,(s.h-190)*1.5);const u=(e.clientX-r.left-(s.w-gw)/2)/gw,v=(e.clientY-r.top-66)/(gw/1.5);if(u>0&&u<1&&v>0&&v<1)kick(u,v,26)});
function renderTrain(){
  const k=tK(),d=DY(k),S=sess(k),n=weekSess().length,t=cfg.set.train;
  $('#trChips').innerHTML=['handball','gym','cardio','rest'].map(x=>{const on=x==='rest'?d.train.includes('rest'):S.includes(x);return`<button class="tchip ${x}${on?' on':''}" data-t="${x}" aria-pressed="${on}">${TN[x]}</button>`}).join('');
  $('#trSum').textContent=n>=t?`${n} of ${t}, week won`:`${n} of ${t} sessions`;syncBalls();
}
$('#trChips').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t,k=tK();
  if(whoopHas(k,t)){toast(`WHOOP already logged ${TN[t].toLowerCase()} today`);return}
  const was=weekSess().length;mutDay(k,d=>{if(d.train.includes(t))d.train=d.train.filter(x=>x!==t);else d.train=t==='rest'?['rest']:[...d.train.filter(x=>x!=='rest'),t]});buzz(20);renderTrain();renderNums();renderYear();
  if(was<cfg.set.train&&weekSess().length>=cfg.set.train)setTimeout(()=>{elBurst($('#cGoal'),[COL.coral,COL.ink,COL.sun],60);plink(10)},620)});

/* ---------- habits ---------- */
function renderHabits(){
  const k=tK(),d=DY(k),H=cfg.habits,L=Array.from({length:7},(_,i)=>key(addD(today(),i-6)));const old={};document.querySelectorAll('.hb').forEach(b=>old[b.dataset.id]=b.style.cssText);
  const same=[...document.querySelectorAll('.hb')].map(b=>b.dataset.id+b.querySelector('.nm').textContent).join()===H.map(h=>h.id+h.name).join();
  const dots=h=>L.map(x=>`<i class="${DY(x).h[h.id]?'on':''}"></i>`).join('');
  if(same&&H.length)H.forEach((h,i)=>{const b=document.querySelectorAll('.hb')[i],on=!!d.h[h.id];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.querySelector('.dt').innerHTML=dots(h)});
  else $('#habList').innerHTML=H.map(h=>{const on=!!d.h[h.id];return`<div class="hbw"><button class="hb${on?' on':''}" data-id="${esc(h.id)}" aria-pressed="${on}" style="${old[h.id]||''}"><span class="nm">${esc(h.name)}</span><span class="dt" title="Last 7 days">${dots(h)}</span></button><button class="ico ed" data-ren="${esc(h.id)}" aria-label="Rename ${esc(h.name)}">✎</button><button class="ico ed" data-del="${esc(h.id)}" aria-label="Delete ${esc(h.name)}">×</button></div>`}).join('')||'<div class="empty">No habits yet. Tap Edit to add one.</div>';
  $('#habSum').textContent=H.length?`${H.filter(h=>d.h[h.id]).length} of ${H.length}`:'';
}
$('#habList').addEventListener('click',e=>{
  const t=e.target.closest('.hb');if(t){const id=t.dataset.id,on=!DY(tK()).h[id],r=t.getBoundingClientRect(),x=e.clientX||r.left+30,y=e.clientY||r.top+r.height/2;t.style.setProperty('--x',x-r.left+'px');t.style.setProperty('--y',y-r.top+'px');mutDay(tK(),d=>{if(d.h[id])delete d.h[id];else d.h[id]=1});const n=cfg.habits.filter(h=>DY(tK()).h[h.id]).length;if(on){burst(x,y,[COL.mint,COL.ink],16);plink(n*2);buzz(18);if(n===cfg.habits.length)setTimeout(()=>{elBurst($('#habCard'),Object.values(COL),80);plink(10)},350)}renderHabits();dayChanged();return}
  const r=e.target.closest('[data-ren]');if(r){const h=cfg.habits.find(x=>x.id===r.dataset.ren);if(h)askText('Rename habit','Habit',h.name,v=>{mutCfg(c=>{const x=c.habits.find(y=>y.id===h.id);if(x)x.name=v});renderHabits()});return}
  const x=e.target.closest('[data-del]');if(x){const s=snapshot(['cfg']),h=cfg.habits.find(y=>y.id===x.dataset.del);mutCfg(c=>{c.habits=c.habits.filter(y=>y.id!==x.dataset.del)});renderHabits();dayChanged();toast(`Deleted ${h?h.name:'habit'}`,s)}
});
const editBtn=(b,c)=>$(b).addEventListener('click',()=>{$(b).textContent=$(c).classList.toggle('edit-on')?'Done':'Edit'});editBtn('#habEdit','#habCard');editBtn('#stEdit','#stCard');
$('#habForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#habIn').value.trim();if(!v)return;mutCfg(c=>c.habits.push({id:uid(),name:v.slice(0,120)}));$('#habIn').value='';renderHabits();dayChanged()});

/* ---------- streaks: the longer, the bigger the fire ---------- */
const MS=[3,7,14,21,30,60,90,180,365,730];let armed=null,armT=0;
function renderStreaks(){
  $('#stList').innerHTML=cfg.streaks.map(s=>{const n=s.start?Math.max(0,daysBetween(pk(s.start),today())):0,g=MS.find(m=>m>n)||n+365,z=Math.min(1,.55+Math.log2(n+1)*.09);
    return`<div class="st"><svg class="flame" viewBox="0 0 52 64" aria-hidden="true"><g style="transform:scale(${z.toFixed(2)})"><g class="f1"><path d="M26 2c3 13 19 20 19 38a19 19 0 0 1-38 0c0-9 5-13 8-20 3 4 4 6 6 8 3-8 1-17 5-26z" fill="${COL.coral}" opacity="${n?1:.75}"/></g><g class="f2"><path d="M27 26c1 7 9 11 9 20a10 10 0 0 1-20 0c0-5 3-7 5-11 1 3 2 4 3 5 2-5 1-9 3-14z" fill="${COL.sun}"/></g></g></svg><div class="bd"><b>${esc(s.name)}</b><span>${n?`${g-n} more to ${g}`:'Lit today'}${s.best>n?`, best ${s.best}`:''}</span></div><span class="num">${n}</span><button class="btn sm slip${armed===s.id?' arm':' ghost'}" data-id="${esc(s.id)}">${armed===s.id?'Reset?':'Slipped'}</button><button class="ico ed" data-del="${esc(s.id)}" aria-label="Delete ${esc(s.name)}">×</button></div>`}).join('')||'<div class="empty">No streaks. Tap Edit to light one.</div>';
}
$('#stList').addEventListener('click',e=>{
  const b=e.target.closest('.slip');if(b){const id=b.dataset.id;clearTimeout(armT);if(armed!==id){armed=id;renderStreaks();armT=setTimeout(()=>{armed=null;renderStreaks()},3500);return}armed=null;const s=snapshot(['cfg']);mutCfg(c=>{const x=c.streaks.find(y=>y.id===id);if(x){const n=x.start?daysBetween(pk(x.start),today()):0;x.best=Math.max(x.best||0,n);x.start=tK()}});renderStreaks();toast('Fresh start. The fire is lit again.',s);return}
  const x=e.target.closest('[data-del]');if(x){const s=snapshot(['cfg']);mutCfg(c=>{c.streaks=c.streaks.filter(y=>y.id!==x.dataset.del)});renderStreaks();toast('Streak deleted',s)}
});
$('#stForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#stIn').value.trim();if(!v)return;mutCfg(c=>c.streaks.push({id:uid(),name:v.slice(0,120),start:tK(),best:0}));$('#stIn').value='';renderStreaks()});
const pinStreaks=()=>{for(const s of cfg.streaks)if(!s.start)s.start=tK()};

/* ---------- the list ---------- */
function renderList(){const L=cfg.list;$('#liList').innerHTML=L.map(i=>`<div class="li${i.d?' on':''}"><button class="tick${i.d?' on':''}" data-id="${esc(i.id)}" aria-pressed="${!!i.d}" aria-label="Done: ${esc(i.t)}"><i></i></button><span class="tx">${esc(i.t)}</span><button class="ico" data-sch="${esc(i.id)}" aria-label="Put ${esc(i.t)} on the calendar" title="Put it on the calendar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/></svg></button><button class="ico" data-del="${esc(i.id)}" aria-label="Delete ${esc(i.t)}">×</button></div>`).join('')||'<div class="empty">Clear. Things with no time land here.</div>';$('#liClear').classList.toggle('hide',!L.some(i=>i.d))}
$('#liList').addEventListener('click',e=>{
  const t=e.target.closest('.tick');if(t){const i=cfg.list.find(x=>x.id===t.dataset.id);if(i&&!i.d){elBurst(t,COL.mint,14);plink(6)}mutCfg(c=>{const x=c.list.find(y=>y.id===t.dataset.id);if(x)x.d=x.d?0:1});renderList();return}
  const s=e.target.closest('[data-sch]');if(s){const i=cfg.list.find(x=>x.id===s.dataset.sch);if(i)openEditor({isNew:true,title:i.t,...slotNow(),dur:60,fromList:i.id});return}
  const x=e.target.closest('[data-del]');if(x){const s2=snapshot(['cfg']);mutCfg(c=>{c.list=c.list.filter(y=>y.id!==x.dataset.del)});renderList();toast('Removed',s2)}
});
$('#liForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#liIn').value.trim();if(!v)return;mutCfg(c=>c.list.unshift({id:uid(),t:v.slice(0,200),d:0}));$('#liIn').value='';plink(3);renderList()});
$('#liClear').addEventListener('click',()=>{const s=snapshot(['cfg']);mutCfg(c=>{c.list=c.list.filter(i=>!i.d)});renderList();toast('Cleared',s)});
