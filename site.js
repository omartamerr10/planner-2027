/* The website shell. The planner itself (app.js) is the same code that runs as a Claude artifact, where Claude
   supplies storage, sync and WHOOP. Here this file supplies them:
   - data lives in this browser, so the page works offline
   - once connected, it is also kept on Omar's own small server (server/), which syncs devices, reads WHOOP and sends reminders */
(()=>{
const HOME='',KEY='planner2027.site',ITER=600000;
const S=window.SITE={why:''};
let conf={};try{conf=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}if(!conf.tok)conf={url:conf.url};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(conf))}catch(e){}};
const $=s=>document.querySelector(s),err=(code,message)=>Object.assign(new Error(message),{code});
const ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),app=()=>matchMedia('(display-mode:standalone)').matches||!!navigator.standalone;
const device=()=>(ios?'iPhone':/Android/.test(navigator.userAgent)?'Android':/Mac/.test(navigator.userAgent)?'Mac':'Computer')+(app()?' app':'');

/* ---------- the server ---------- */
async function api(path,body,o={}){
  let r;try{r=await fetch((o.url||conf.url)+path,{method:body?'POST':'GET',cache:'no-store',headers:{...(conf.tok?{Authorization:'Bearer '+conf.tok}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),...(o.live?{keepalive:true}:{})})}catch(e){throw err('unavailable','No connection to the server.')}
  let j={};try{j=await r.json()}catch(e){}if(r.ok)return j;
  if(r.status===401&&conf.tok){conf={url:conf.url};keep();dot()}throw err(r.status===401||r.status===403?'auth':'unavailable',j.error||'The server did not answer.');
}

/* ---------- WHOOP, already fetched by the server ---------- */
let got=null,gotAt=0;
async function readings(from,fresh){
  if(got&&Date.now()-gotAt<(fresh?1500:15000))return got;
  if(fresh)await api('/whoop/refresh',{});let d=await api('/whoop?from='+(conf.n?from:''));const total=d=>d.n;
  if(d.state==='none'){S.why='WHOOP is not connected yet.';throw err('server_not_connected','none')}
  if(conf.n&&total(d)!==conf.n)d=await api('/whoop');conf.n=total(d)||undefined;keep();
  S.why=d.state==='auth'?'WHOOP needs you to sign in again.':'';gotAt=Date.now();return got=d;
}
const mcp={callTool:async(server,tool,input,opt)=>{let d;try{d=await readings((input&&input.startDate)||'',!!(opt&&opt.cache&&opt.cache.refresh)&&tool==='whoop_get_recovery')}catch(e){if(e.code==='unavailable'||e.code==='auth'){S.why=e.message;throw err(e.code==='auth'?'not_in_manifest':'server_unavailable',e.message)}throw e}if(d.state==='auth'&&!d[tool])throw err('needs_reauth',S.why);return{payload:d[tool]}}};

/* ---------- sync ---------- */
const docs=new Map(),subs=new Set();let rev=0,wAt=null,out={},bt={},wait=[],outT=0,running=null;
const line=f=>running=(running||Promise.resolve()).catch(()=>{}).then(f);
const snap=()=>{const L=[...docs].map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))}));return{docs:L,size:L.length,empty:!L.length,metadata:{fromCache:false,hasPendingWrites:false}}};
const tell=()=>subs.forEach(f=>f(snap()));
async function pull(){
  const o=await api('/sync?since='+rev);let ch=false;if(o.rev<rev){rev=0;docs.clear();return pull()}rev=o.rev;for(const id in o.docs){const n=o.docs[id],l=docs.get(id);if(!l||(+n.t||0)!==(+l.t||0)){docs.set(id,n);ch=true}}
  if(o.w!==wAt){const first=wAt===null;wAt=o.w;if(!first&&window.planner)planner.whoop(true)}return ch;
}
const flush=()=>{const o=out,b=bt,w=wait;out={};bt={};wait=[];if(!w.length)return;line(async()=>{const t=JSON.stringify(o).length;return api('/sync',{docs:o,base:b},{live:t<6e4})}).then(r=>w.forEach(x=>{const c=r&&r.clash&&r.clash[x[2]];if(c)docs.set(x[2],c);x[0](c?{clash:c}:undefined)}),e=>w.forEach(x=>x[1]({code:e.code==='auth'?'denied':'unavailable',message:e.message})))};
const db={
  doc:p=>({set:(d,x)=>new Promise((ok,no)=>{const id=p.split('/').pop();if(id==='whoop')return ok();/* the server reads those itself */docs.set(id,d);out[id]=d;if(x)bt[id]=x.base||0;wait.push([ok,no,id]);clearTimeout(outT);outT=setTimeout(flush,120)})}),
  collection:()=>({onSnapshot(fn){subs.add(fn);const go=n=>{if(!subs.has(fn))return;line(pull).then(()=>fn(snap()),e=>{if(e.code!=='auth')setTimeout(()=>go(n+1),Math.min(6e4,4000*2**n))})};go(0);return()=>subs.delete(fn)}})
};
const beat=()=>{if(conf.tok&&subs.size)line(pull).then(c=>c&&tell(),()=>{})};
setInterval(()=>{if(document.visibilityState==='visible')beat()},25000);
document.addEventListener('visibilitychange',()=>{if(!conf.tok)return;if(document.visibilityState==='hidden'){clearTimeout(outT);flush()}else{beat();api('/whoop/refresh',{}).then(beat,()=>{})}});
addEventListener('online',beat);
window.claude={use:async n=>!conf.tok?null:n==='mcp'?mcp:n==='db'?db:n==='user'?{id:async()=>'me'}:null};

/* ---------- packaged food, looked up by the server ---------- */
const ask=async q=>{if(!conf.tok)throw err('auth','Connect the server first: the bell, then Connect once. Or type the label.');return api('/food?'+q)};
S.food=c=>ask('code='+encodeURIComponent(c));S.find=q=>ask('q='+encodeURIComponent(q));

/* ---------- notifications ---------- */
const can=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
S.live=()=>!!(conf.tok&&conf.push&&can()&&Notification.permission==='granted');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function subscribe(k){
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();const ks=sub&&sub.options&&sub.options.applicationServerKey;
  if(sub&&ks&&btoa(String.fromCharCode(...new Uint8Array(ks)))!==btoa(String.fromCharCode(...un64(k)))){await sub.unsubscribe();sub=null}
  sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:un64(k)});await api('/push/on',{sub:sub.toJSON(),site:location.origin+location.pathname,name:device()});conf.push=1;keep();
}
const dot=()=>{const d=$('#ntDot');if(d)d.classList.toggle('ok',S.live())};
S.ready=async()=>{
  dot();if(!conf.tok)return;api('/tz',{tz:Intl.DateTimeFormat().resolvedOptions().timeZone}).catch(()=>{});
  // phones quietly drop old subscriptions, so it is renewed on every start
  if(S.live())try{await subscribe((await api('/state')).key)}catch(e){}
};

/* ---------- the alerts sheet: connect once, then switches ---------- */
const ROWS=[['ask','Training question','Asks every day, once more if you miss it','time','ask'],['pre','Before training','With your recovery and what to eat',[[30,'30 min'],[60,'1 hour'],[90,'1h 30m'],[120,'2 hours']],'lead'],['foc','Focus candle','When it has burned down'],['post','After training','Strain, peak heart rate, protein left'],['morn','Morning recovery','The moment WHOOP has scored your night'],['ci','Morning check-in','Only when WHOOP is silent: three taps in its place'],['evt','Everything on your plan','Before each event with a time',[[5,'5 min'],[10,'10 min'],[15,'15 min'],[30,'30 min']],'evt'],['sup','Supplements','Did you take it, and when a pack runs low'],['water','Water','Keeps asking until you log a drink. Stops at your goal',[[45,'45 min'],[60,'1 hour'],[90,'1h 30m'],[120,'2 hours'],[180,'3 hours']],'wev'],['gard','Your garden','What grew, came back or was lost overnight'],['swh','Before your sweet hour','20 minutes ahead, once the planner knows when cravings come'],['sug','Added sugar','One question in the evening, and when a craving has passed'],['food','Food log','If nothing is logged after waking, and once in the evening'],['wgh','Weigh-in','Every third day after waking, while you track food'],['prot','Protein check','Only when you are under target','time','prot'],['eve','Habits and mood','What is still open','time','eve'],['ppl','Your people','When someone is drifting, and birthdays'],['life','For your mind','One small idea for the area you left alone'],['bed','Wind down','45 min before lights out, from your WHOOP sleep need'],['win','Wins and streaks','Weekly goal, 7, 14, 30 days'],['week','Weekly review','On the last evening of your week'],['load','Too much on a red day','High strain with low recovery'],['age','WHOOP Age','Sundays, to type in the new number'],['stale','WHOOP is not syncing','When no recovery came in']];
document.body.insertAdjacentHTML('beforeend',`<style>
#alDlg h3{font-size:24px}.al{display:grid;gap:14px}.alr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 12px;align-items:center;min-height:58px}.alr b{font-weight:600;font-size:16px;color:var(--ink)}.alr span{grid-column:1;font-size:14px;color:var(--mute);line-height:1.3;font-weight:400}.alr .in{width:auto;min-height:42px;padding:6px 10px;grid-row:1/3;grid-column:2}@media(max-width:560px){.alr{grid-template-columns:minmax(0,1fr) auto}.alr>.in,.alr>.row{grid-row:3!important;grid-column:1/3!important;justify-self:start;margin-top:6px}.alr .sw{grid-column:2}}
.sw{appearance:none;-webkit-appearance:none;width:54px;height:32px;margin:0;border-radius:20px;background:rgba(255,255,255,.16);box-shadow:var(--edge);position:relative;cursor:pointer;transition:background .25s;grid-row:1/3;grid-column:3}.sw::after{content:"";position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.4);transition:transform .3s cubic-bezier(.3,1.6,.5,1)}.sw:checked{background:var(--mint)}.sw:checked::after{transform:translateX(22px)}
.box{display:grid;gap:10px;padding:16px;border-radius:20px;background:rgba(255,255,255,.07);box-shadow:var(--edge)}.box b{font-size:17px}.box .sub b{font-size:inherit;color:var(--ink)}.nx{display:flex;gap:12px;font-size:15px}.nx b{font-size:15px;min-width:70px;font-variant-numeric:tabular-nums}.say2{padding:12px 14px;border-radius:14px;background:rgba(255,207,92,.16);font-size:15px;line-height:1.4}.cp{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;font-size:14px}.cp code{overflow-wrap:anywhere;color:var(--ink)}#alDlg details summary{cursor:pointer;font-weight:600;padding:8px 0}
</style><dialog id="alDlg"><form method="dialog"><h3 id="alH">Alerts</h3><div id="alM" class="say2 hide" role="alert"></div><div class="al" id="alB"></div><div class="dfoot"><button type="button" class="btn" id="alC">Close</button></div></form></dialog>
<dialog id="siteDlg"><form method="dialog">
<h3>Bring in my data</h3>
<div class="sub" id="sdH"></div>
<label>From the planner inside Claude: Settings, Copy everything<textarea class="in" id="sdJ" rows="2" placeholder="Paste here, or press the button"></textarea></label>
<div id="sdR" role="alert" class="say2 hide"></div>
<div class="row" style="flex-wrap:wrap;gap:8px"><button type="button" class="btn pri" id="sdI">Paste and bring it in</button><button type="button" class="btn" id="sdF">Start empty</button><button type="button" class="btn" id="sdC">Close</button></div></form></dialog>`);
const A=$('#alDlg'),D=$('#siteDlg'),B=$('#alB'),note=t=>{const m=$('#alM');m.textContent=t||'';m.classList.toggle('hide',!t);if(t)m.scrollIntoView({block:'nearest'})};
let st=null,busy=false;
const hhmm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function draw(){
  if(!conf.tok){
    $('#alH').textContent='Connect once';
    B.innerHTML=(ios&&!app()?'<div class="say2">You are in Safari. iPhones only allow notifications in the installed app: tap Share, Add to Home Screen, then open Planner from there and come back to this bell.</div>':'')+`<div class="sub" style="font-size:15px">After this, your data, WHOOP and reminders stay on every device. You never paste or import again, and updates keep everything.</div>${HOME?'':`<label>Server address<input class="in" id="alU" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="planner-2027.yourname.workers.dev" value="${esc(conf.url||'')}"></label>`}<input name="username" autocomplete="username" value="planner" style="display:none"><label>Password<input class="in" id="alP" type="password" autocomplete="current-password" minlength="10" placeholder="10 characters or more"></label><div class="sub">The first device chooses it. Use the same one on the others.</div><button type="button" class="btn pri" data-a="login">Connect</button><button type="button" class="btn ghost" data-a="import">Bring in a copy from Claude</button>`;return;
  }
  $('#alH').textContent='Alerts';const N=planner.prefs(),w=st&&st.whoop,on=S.live();
  const push=on?`<div class="box"><b>On for this device</b>${st&&st.ahead.length?`<div class="sub">Coming up today</div>${st.ahead.map(x=>`<div class="nx"><b>${esc(x.at)}</b><span>${esc(x.t)}</span></div>`).join('')}`:'<div class="sub">Nothing else has a fixed time today.</div>'}<div class="row"><button type="button" class="btn sm" data-a="test">Send a test</button><button type="button" class="btn sm ghost" data-a="off">Turn off here</button></div></div>`
    :`<div class="box"><b>Notifications are off on this device</b>${ios&&!app()?'<div class="sub">iPhones only allow them in the installed app. In Safari tap Share, Add to Home Screen, and open Planner from there.</div>':!can()?'<div class="sub">This browser cannot receive them. Use the installed app, Chrome, Edge or Safari.</div>':Notification.permission==='denied'?'<div class="sub">They were blocked before. Allow them for Planner in your device settings, then come back.</div>':'<button type="button" class="btn pri" data-a="on">Turn on notifications</button>'}</div>`;
  const wh=!st?'':w.state==='ok'?`<div class="box"><b>WHOOP is live</b><div class="sub">Checked ${w.at?new Date(w.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'just now'}. ${w.days} mornings on record${w.filling?', older ones still coming in':''}.${w.why?` Last try: ${esc(w.why)}.`:''}</div></div>`
    :`<div class="box"><b>${w.state==='auth'?'WHOOP needs you again':'Connect WHOOP'}</b>${w.app?'<button type="button" class="btn pri" data-a="wgo">Sign in to WHOOP</button>':''}<details ${w.app?'':'open'}><summary>${w.app?'Change the WHOOP app details':'Once, about five minutes'}</summary><div class="al"><div class="sub">1. Create an app at <a href="https://developer-dashboard.whoop.com/" target="_blank" rel="noopener" style="color:inherit">developer-dashboard.whoop.com</a>. Tick every read scope and offline.</div><div class="sub">2. Copy these two into it:</div><div class="cp"><span>Redirect URL<br><code>${esc(conf.url)}/whoop/callback</code></span><button type="button" class="btn sm" data-c="${esc(conf.url)}/whoop/callback">Copy</button></div><div class="cp"><span>Webhook URL, version v2<br><code>${esc(conf.url)}/whoop/hook</code></span><button type="button" class="btn sm" data-c="${esc(conf.url)}/whoop/hook">Copy</button></div><div class="sub">3. WHOOP shows two values. Enter them here:</div><label>Client ID<input class="in" id="alI" autocomplete="off" spellcheck="false"></label><label>Client Secret<input class="in" id="alS" type="password" autocomplete="off"></label><button type="button" class="btn pri" data-a="wapp">Save and sign in to WHOOP</button></div></details></div>`;
  const h=st&&st.health,hp=!st?'':`<div class="box"><b>${h.at?'Apple Health is coming in':'When WHOOP ends: Apple Health'}</b><div class="sub">${h.at?`Last reading ${new Date(h.at).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'})}. It only fills what WHOOP leaves empty.`:'Any watch, ring or scale that writes to Apple Health can feed the planner. Without one, your iPhone still counts steps, and the morning check-in gives you a readiness number.'}</div><details><summary>${h.at?'Change the Shortcut':'Set it up on your iPhone'}</summary><div class="al"><div class="sub">1. Make a key. It can only add readings, never read your data. A new key switches the old one off.</div><button type="button" class="btn" data-a="hkey">${h.on?'Make a new key':'Make the key'}</button><div id="hkB"></div><div class="sub">2. In Shortcuts, start a new shortcut. For each reading add <b>Find Health Samples</b> with Start Date is today: Steps, Sleep, Resting Heart Rate, Heart Rate Variability or Weight. Use only the ones you have. For Steps and Sleep, add <b>Calculate Statistics</b>, Sum, after it. For Sleep, sum the Duration and leave out In Bed and Awake.</div><div class="sub">3. Add <b>Get Contents of URL</b>. Method POST, Request Body Form. Fields, all Text: <b>key</b>, then any of <b>steps</b>, <b>sleep</b>, <b>resting</b>, <b>hrv</b>, <b>weight</b>.</div><div class="cp"><span>URL<br><code>${esc(conf.url)}/health</code></span><button type="button" class="btn sm" data-c="${esc(conf.url)}/health">Copy</button></div><div class="sub">4. Run it once and allow Health. The answer shows what was saved. Then under Automation, run it every day at a time when your phone is in use: a locked iPhone keeps Health closed.</div></div></details></div>`;
  const ctl=(t,k)=>t==='time'?`<input type="time" class="in" data-n="${k}" aria-label="Time" value="${hhmm(N[k])}">`:Array.isArray(t)?`<select class="in" data-n="${k}" aria-label="How long before">${t.map(([v,l])=>`<option value="${v}"${v===N[k]?' selected':''}>${l}</option>`).join('')}</select>`:'';
  B.innerHTML=push+wh+hp+`<div class="al" id="alR">${ROWS.map(([id,n,s,t,k])=>`<label class="alr"><b>${n}</b><span>${s}</span>${N.on[id]?ctl(t,k):''}<input type="checkbox" class="sw" data-on="${id}"${N.on[id]?' checked':''}></label>`).join('')}<div class="alr"><b>Quiet hours</b><span>Only training, plans and wind down get through</span><div class="row" style="grid-row:1/3;grid-column:2/4;gap:6px"><input type="time" class="in" data-n="q0" aria-label="Quiet from" value="${hhmm(N.q0)}"><input type="time" class="in" data-n="q1" aria-label="Quiet until" value="${hhmm(N.q1)}"></div></div></div><div class="sub">${N.auto?'Times follow the hours you really sleep, until you change one.':''} Your data is on your own server and this device. <button type="button" class="btn sm ghost" data-a="out">Sign out here</button></div>`;
}
async function load(){if(!conf.tok)return;try{st=await api('/state');const f=document.activeElement,typing=B.contains(f)&&(f.tagName==='SELECT'||f.tagName==='INPUT'&&f.type!=='checkbox');if(A.open&&!typing)draw()}catch(e){note(e.message);if(!conf.tok)draw()}}
S.alerts=()=>{note('');draw();if(!A.open){A.showModal();A.scrollTop=0}load();dot()};
const acts={
  async login(){
    const raw=HOME||$('#alU').value.trim(),pw=$('#alP').value;let url;try{url=new URL(/^https?:/.test(raw)?raw:'https://'+raw).origin}catch(e){return note('Paste the server address from Cloudflare first.')}
    if(pw.length<10)return note('Use at least 10 characters.');note('Connecting…');
    try{const h=await api('/hello',null,{url});if(!h.planner)throw err('x','')}catch(e){return note('No planner answers at that address. Check it, or try again in a minute.')}
    // the password itself never leaves this device: the server only sees what comes out of 600,000 rounds
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode('planner-2027 '+url),iterations:ITER,hash:'SHA-256'},k,256);
    let r;try{r=await api('/login',{key:btoa(String.fromCharCode(...new Uint8Array(b))),name:device()},{url})}catch(e){return note(e.message)}
    conf={url,tok:r.token};keep();rev=0;docs.clear();wAt=null;got=null;if(planner.isDemo())r.fresh?planner.fresh():planner.clear();note('');planner.sync();planner.tune();S.ready();draw();await load();planner.whoop();planner.toast(r.fresh?'Connected. This is your password from now on':'Connected. Your data is coming in');
  },
  async on(){
    // asked first thing inside the tap, or iPhones refuse
    const p=await Notification.requestPermission();if(p!=='granted'){draw();return note('Notifications were not allowed.')}
    note('');try{await subscribe(st?st.key:(await api('/state')).key)}catch(e){return note(e.code?e.message:'This device refused: '+e.message)}dot();planner.ask();await load();draw();await acts.test();
  },
  async test(){const r=await api('/push/test',{});note(r.sent?'Sent. It should appear within a few seconds.':r.problem||'This device is not registered. Turn notifications off and on.')},
  async off(){try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}await api('/push/off',{});conf.push=0;keep();dot();planner.ask();draw()},
  async wapp(){const id=$('#alI').value.trim(),secret=$('#alS').value.trim();if(!id||!secret)return note('Both values are needed.');location.href=(await api('/whoop/app',{id,secret})).url},
  async hkey(){const k=(await api('/health/key',{})).key;$('#hkB').innerHTML=`<div class="cp"><span>Your key, shown once<br><code>${esc(k)}</code></span><button type="button" class="btn sm" data-c="${esc(k)}">Copy</button></div>`},
  async wgo(){location.href=(await api('/whoop/app',{})).url},
  async out(){await acts.off().catch(()=>{});await api('/logout',{}).catch(()=>{});conf={url:conf.url};keep();dot();note('Signed out here. Your data is still on this device and on the server.');draw()},
  import(){A.close();S.setup()}
};
A.addEventListener('click',async e=>{const c=e.target.closest('[data-c]');if(c){try{await navigator.clipboard.writeText(c.dataset.c);c.textContent='Copied'}catch(x){}return}const b=e.target.closest('[data-a]');if(!b||busy)return;busy=true;try{await acts[b.dataset.a]()}catch(x){note(x.message)}busy=false});
B.addEventListener('change',e=>{const t=e.target,k=t.dataset.n;if(t.dataset.on){planner.setN(n=>{n.on[t.dataset.on]=t.checked?1:0});draw()}else if(k&&t.value){const v=t.type==='time'?+t.value.slice(0,2)*60+ +t.value.slice(3,5):+t.value;planner.setN(n=>{n[k]=v;if(t.type==='time')n.auto=0})}else return;setTimeout(load,1500)});
A.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(!conf.tok)$('[data-a="login"]').click()});$('#alC').addEventListener('click',()=>A.close());
S.setup=()=>{say('');$('#sdH').textContent=conf.tok?'You are connected, so you should not need this. What you paste replaces what is here.':'Connect under the bell instead and you never need this again.';D.showModal();D.scrollTop=0};
D.querySelector('form').addEventListener('submit',e=>e.preventDefault());$('#sdC').addEventListener('click',()=>D.close());
/* always answers, right under the button. Phones like to curl quotes and add text around a paste, so both are undone */
const say=t=>{const r=$('#sdR');r.textContent=t;r.classList.toggle('hide',!t);if(t)r.scrollIntoView({block:'nearest'})};
const tidy=v=>{v=v.replace(/[\u200b\ufeff]/g,'');const a=v.indexOf('{'),b=v.lastIndexOf('}');return a<0?'':v.slice(a,b>a?b+1:undefined)};
const isSample=j=>!!j&&(j.sample===1||(j.W&&j.W.b&&j.W.b.hr===192&&j.cfg&&j.cfg.birth==='2000-05-01'));
const valid=v=>{try{const j=JSON.parse(v);return j&&j.cfg&&typeof j.days==='object'?j:null}catch(e){return null}};
$('#sdI').addEventListener('click',async()=>{
  say('');let v=$('#sdJ').value.trim();
  if(!v){try{v=(await navigator.clipboard.readText()).trim()}catch(e){say('This browser would not let me read what you copied. Press and hold the box above, choose Paste, then tap this button again.');$('#sdJ').focus();return}}
  if(!v){say('Nothing is copied yet. Open the planner inside Claude, not this website. There: Settings, Copy everything. Then come back and tap this again.');return}
  let t=tidy(v),j=valid(t);if(!j){t=t.replace(/[\u201c\u201d]/g,'"');j=valid(t)}
  if(!j){say(/^\s*\{"v"/.test(v)?'Only part of the copy arrived. Copy everything again and paste it in one go.':'What was pasted is not a planner copy. In the planner inside Claude use Settings, Copy everything.');return}
  if(isSample(j)){say('That is the sample data from this website, not yours. Open the planner inside Claude, the one with your real recovery on it, then Settings, Copy everything there.');return}
  try{if(!planner.importAll(t))throw new Error('not accepted')}catch(e){say('The copy arrived but could not be opened: '+e.message);return}
  const n=Object.keys((j.W||{}).d||{}).length;$('#sdJ').value='';D.close();scrollTo(0,0);planner.sync();planner.toast(n?`Your data is in, with ${n} days of WHOOP`:'Your plans are in. That copy had no WHOOP readings: reload the Claude version and copy again');
});
$('#sdF').addEventListener('click',()=>{if(planner.isDemo())planner.fresh();D.close()});

/* earlier the sample could be copied and brought in as if it were real. Undo that once; a copy is kept aside */
S.unsample=()=>{try{const K='planner2027.v1',t=localStorage.getItem(K),j=JSON.parse(t||'null');if(j&&j.W&&j.W.b&&j.W.b.hr===192&&j.cfg&&j.cfg.birth==='2000-05-01'&&!conf.tok){localStorage.setItem('planner2027.sample-import',t);localStorage.removeItem(K)}}catch(e){}};

/* ---------- sample data, so a first visit is not an empty page ---------- */
S.demo=k0=>{
  let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,r=(a,b)=>a+rnd()*(b-a),W={t:0,at:0,v:2,b:{hr:192},d:{},wo:{}},days={};const[y,m,d]=k0.split('-').map(Number),pad=n=>String(n).padStart(2,'0'),K=i=>{const x=new Date(y,m-1,d-i);return[`${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`,x.getDay()]};let px=9;
  const I=(n,g,k,p,c,f,at,m='w',x={})=>({id:'z'+(q%1e6)+at+n[0],n,g,k,p,c,f,fb:x.fb||0,su:x.su||0,na:x.na||0,sf:x.sf||0,ad:0,s:x.s||'u',m,at});
  const meals=(i,on)=>{const e=Math.round(r(2,4)),ch=Math.round(r(160,260)/10)*10,ri=Math.round(r(150,on?380:240)/10)*10,L=[I('Egg, fried',e*46,e*90,e*6.3,e*.4,e*6.8,840,'u',{sf:e*2,na:e*95}),I('Eish baladi',110,288,10.8,61.5,1.9,840,'u',{fb:7,s:'e',na:460}),I('Chicken breast, cooked',ch,ch*1.65,ch*.31,0,ch*.036,1080,'w',{na:ch*.74,sf:ch*.01}),I('White rice, cooked',ri,ri*1.3,ri*.027,ri*.282,ri*.003,1080)];if(i){L.push(I('Olive oil',14,124,0,0,14,1080,'w',{sf:1.9}),I('Greek yogurt, 0% fat',340,201,34.7,12.2,1.3,1320,'w',{su:11,na:122}),I('Banana',118,105,1.3,27,.4,1320,'u',{fb:3.1,su:14.4}));if(r(0,1)>.5)L.push(I('Koshary',450,648,18.9,98.5,20.3,1230,'u',{fb:11,s:'e',na:300}))}return i%9===5?{protein:Math.round(L[0].p),food:L.slice(0,1)}:{food:L,protein:Math.round(L.reduce((a,x)=>a+x.p,0))}};
  for(let i=44;i>=0;i--){
    const[k,wd]=K(i),h=r(6.1,8.9),b=Math.round(r(-35,55)),rec=Math.round(Math.min(97,Math.max(24,92-px*2.6+(h-7.5)*9+r(-12,12)))),on=wd!==5&&rnd()>.28&&i>0,x=i?(on?r(9,16):r(4,8)):3.1;
    W.d[k]={r:rec,h:Math.round(58+rec*.3+r(-4,4)),rh:Math.round(62-rec*.08+r(-1,1)),o:+r(96,98.6).toFixed(1),t:+r(33,33.9).toFixed(2),x:+x.toFixed(1),kj:Math.round(r(8600,12800)),sp:Math.round(r(6200,12800)),s:{b,w:b+Math.round(h*63),h:+h.toFixed(1),d:+(h*.19).toFixed(1),m:+(h*.23).toFixed(1),l:+(h*.58).toFixed(1),a:.4,n:+r(7.6,8.6).toFixed(1),p:Math.round(r(74,96)),rr:+r(14,15.2).toFixed(1),c:Math.round(r(66,88)),e:Math.round(r(92,98))}};px=x;
    if(on){const g=rnd()>.45,mm=Math.round(g?r(40,70):r(45,95));W.wo[k]=[{n:g?'weightlifting':'handball',a:1170,m:mm,x:+(x-1.5).toFixed(1),mh:Math.round(r(158,190)),kj:Math.round(mm*36),z:g?[Math.round(mm*.5),Math.round(mm*.4),Math.round(mm*.1),0,0,0]:[2,Math.round(mm*.42),Math.round(mm*.22),Math.round(mm*.2),Math.round(mm*.1),Math.round(mm*.03)]}]}
    const hb={};for(const n of['h1','h2','h3','h4','h5'])if(rnd()>(i?.35:.6))hb[n]=1;
    days[k]={water:i?i===17?6:i===9?11:Math.round(r(16,18.4)):7,sg:i?i===8||i===20?2:1:0,...meals(i,on),h:hb,done:{},train:[],ev:i===0?[{id:'d1',title:'Lunch with a friend',start:840,dur:60}]:i===-1?[]:[],mood:i?Math.ceil(r(2,5)):0,lg:{...(rnd()>.45?{'p.talk':1}:{}),...(rnd()>.5?{'j.out':1}:{}),...(rnd()>.55?{'c.quiet':1}:{}),...(rnd()>.6?{'g.read':1}:{}),...(rnd()>.5?{'f.veg':1}:{})},sp:i&&rnd()>.15?{u1:1}:{},fo:rnd()>.4?50:0,fs:rnd()>.4?1:0,...(i?{}:{one:{t:'Send the first draft',d:0}}),...(i%3===0?{w:+(82-(44-i)*.03+r(-.3,.3)).toFixed(1)}:{}),...(i%3===1?{good:[['Sun on my face at lunch','A long call with an old friend','Finished the hard part first','Best session in weeks','Cooked something new','Someone laughed at my joke'][i%6]]}:{})};
  }
  const s=n=>K(n)[0];return{W,days,cfg:{gd:{t0:s(44),p:1},fd:{h:180,w:82,g:'cut',r:.25,k:null,t0:s(44)},streaks:[{id:'s1',name:'No scrolling in bed',start:s(12),best:9},{id:'s2',name:'No sugar on weekdays',start:s(5),best:16}],list:[{id:'l1',t:'Book the flights',d:0},{id:'l2',t:'Renew passport',d:0}],birth:'2000-05-01',ppl:[{id:'q1',n:'Mom',e:7,l:s(1),b:null},{id:'q2',n:'Sam',e:14,l:s(6),b:null},{id:'q3',n:'Coach',e:30,l:s(11),b:null},{id:'q4',n:'Nour',e:7,l:s(12),b:null},{id:'q5',n:'Grandpa',e:14,l:s(3),b:null}],sup:[{id:'u1',n:'Creatine',d:'5 g',m:840,w:'d',left:38,of:60,k:'creatine'}],books:[{id:'o1',t:'The history book',of:420,p:420},{id:'o2',t:'A novel by the sea',of:310,p:190},{id:'o3',t:'Learning Spanish',of:220,p:60}],wa:[{k:s(30),a:25.6,p:.9},{k:s(2),a:24.9,p:.6}]}};
};
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go&&window.planner)planner.deep(e.data.go)})}
})();
