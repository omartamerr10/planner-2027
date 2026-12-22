/* The website shell. The planner itself (app.js) is the same code that runs as a Claude artifact, where Claude
   supplies storage, sync and WHOOP. Here this file supplies them:
   - data lives in this browser
   - optional sync between devices through one secret GitHub gist, encrypted before it leaves the device
   - optional WHOOP readings, fetched by a GitHub Action and stored encrypted in the planner-data branch */
(()=>{
const REPO='omartamerr10/planner-2027',DATA=`https://raw.githubusercontent.com/${REPO}/planner-data/whoop.enc.json`,FILE='planner-2027.sync.json',KEY='planner2027.site',ITER=600000;
const S=window.SITE={why:''};
let conf={};try{conf=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(conf))}catch(e){}};
const $=s=>document.querySelector(s),err=(code,message)=>Object.assign(new Error(message),{code});

/* ---------- encryption: AES-GCM with a key stretched from the passphrase ---------- */
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),keys=new Map();
async function keyFor(pass,salt){
  const id=pass+'\n'+salt;if(keys.has(id))return keys.get(id);
  const p=crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']).then(k=>crypto.subtle.deriveKey({name:'PBKDF2',salt:un64(salt),iterations:ITER,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
  keys.set(id,p);return p;
}
async function seal(obj,pass,salt){salt=salt||b64(crypto.getRandomValues(new Uint8Array(16)));const iv=crypto.getRandomValues(new Uint8Array(12)),d=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(pass,salt),new TextEncoder().encode(JSON.stringify(obj)));return{v:1,s:salt,i:b64(iv),d:b64(d)}}
async function open(box,pass){if(!box||box.v!==1)throw err('bad','That file is not in a format this page knows.');let d;try{d=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(box.i)},await keyFor(pass,box.s),un64(box.d))}catch(e){throw err('pass','The passphrase does not match.')}return JSON.parse(new TextDecoder().decode(d))}
S.crypto={seal,open};

/* ---------- WHOOP ---------- */
let got=null,gotAt=0;
async function readings(fresh){
  if(got&&!fresh&&Date.now()-gotAt<3e5)return got;
  let r;try{r=await fetch(`${DATA}?t=${Math.floor(Date.now()/6e4)}`,{cache:'no-store'})}catch(e){S.why='No connection.';throw err('server_unavailable','offline')}
  if(r.status===404){S.why='The WHOOP job has not run yet.';throw err('server_not_connected','no data yet')}
  if(!r.ok){S.why='GitHub did not answer.';throw err('server_unavailable','http '+r.status)}
  try{got=await open(await r.json(),conf.pass)}catch(e){S.why=e.message;throw err('not_in_manifest',e.message)}
  S.why='';gotAt=Date.now();return got;
}
const mcp={callTool:async(server,tool,input,opt)=>{const d=await readings(opt&&opt.cache&&opt.cache.refresh&&tool==='whoop_get_recovery');if(!d[tool])throw err('tool_error','missing');return{payload:d[tool]}}};

/* ---------- sync between devices ---------- */
const gh=async(path,o={})=>{let r;try{r=await fetch('https://api.github.com'+path,{...o,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+conf.token,...(o.body?{'Content-Type':'application/json'}:{})}})}catch(e){throw err('unavailable','No connection.')}if(r.status===401||r.status===403)throw err('auth','GitHub refused the token.');if(!r.ok)throw err('unavailable','GitHub answered '+r.status);return r.json()};
const docs=new Map(),subs=new Set();let salt=null,pushT=0,wait=[],seen='',running=null;
const merge=o=>{let ch=false;for(const id in o){const n=o[id],l=docs.get(id);if(!l||(+n.t||0)>(+l.t||0)){docs.set(id,n);ch=true}}return ch};
async function findGist(){if(conf.gist)return conf.gist;for(let p=1;p<4;p++){const L=await gh(`/gists?per_page=100&page=${p}`);const g=L.find(x=>x.files&&x.files[FILE]);if(g){conf.gist=g.id;keep();return g.id}if(L.length<100)break}return null}
async function pull(){
  const id=await findGist();if(!id)return false;let g;try{g=await gh('/gists/'+id)}catch(e){if(/404/.test(e.message)){delete conf.gist;keep();return false}throw e}
  const f=g.files&&g.files[FILE];if(!f)return false;if(g.updated_at===seen)return false;const txt=f.truncated?await(await fetch(f.raw_url,{cache:'no-store'})).text():f.content,box=JSON.parse(txt);salt=box.s;const o=await open(box,conf.pass);seen=g.updated_at;return merge(o.docs||{});
}
async function push(){
  await pull();const body={files:{[FILE]:{content:JSON.stringify(await seal({docs:Object.fromEntries(docs)},conf.pass,salt))}}},id=await findGist();
  const g=id?await gh('/gists/'+id,{method:'PATCH',body:JSON.stringify(body)}):await gh('/gists',{method:'POST',body:JSON.stringify({...body,public:false,description:'2027 planner sync, encrypted'})});conf.gist=g.id;seen=g.updated_at;keep();
}
const line=f=>running=(running||Promise.resolve()).catch(()=>{}).then(f);
const snap=()=>{const L=[...docs].map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))}));return{docs:L,size:L.length,empty:!L.length,metadata:{fromCache:false,hasPendingWrites:false}}};
const tell=()=>subs.forEach(f=>f(snap()));
const db={
  doc:p=>({set:d=>new Promise((ok,no)=>{docs.set(p.split('/').pop(),d);wait.push([ok,no]);clearTimeout(pushT);pushT=setTimeout(()=>{const w=wait;wait=[];line(push).then(()=>{w.forEach(x=>x[0]());tell()},e=>w.forEach(x=>x[1]({code:'unavailable',message:e.message})))},1500)})}),
  collection:()=>({onSnapshot(fn){subs.add(fn);const go=n=>{if(!subs.has(fn))return;line(pull).then(()=>fn(snap()),e=>{S.syncWhy=e.message;if(e.code!=='auth'&&e.code!=='pass')setTimeout(()=>go(n+1),Math.min(6e4,4000*2**n))})};go(0);return()=>subs.delete(fn)}})
};
setInterval(()=>{if(conf.token&&subs.size&&document.visibilityState==='visible')line(pull).then(c=>c&&tell(),()=>{})},45000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&conf.token&&subs.size)line(pull).then(c=>c&&tell(),()=>{})});

window.claude={use:async n=>n==='mcp'?(conf.pass&&conf.whoop?mcp:null):n==='db'?(conf.pass&&conf.token?db:null):n==='user'?{id:async()=>'me'}:null};

/* ---------- set-up sheet ---------- */
const word=()=>{const A='abcdefghjkmnpqrstuvwxyz23456789';let s='';while(s.length<24){const x=crypto.getRandomValues(new Uint8Array(1))[0];if(x<A.length*8)s+=A[x%A.length]}return s.match(/.{6}/g).join('-')};
document.body.insertAdjacentHTML('beforeend',`<dialog id="siteDlg"><form method="dialog">
<h3>Make it yours</h3>
<label>1. Bring my data<textarea class="in" id="sdJ" rows="2" placeholder="From the planner inside Claude: Settings, Copy everything"></textarea></label>
<div class="sub hide" id="sdH"></div><div class="row" style="flex-wrap:wrap;gap:8px"><button type="button" class="btn pri" id="sdI">Paste and bring it in</button><button type="button" class="btn" id="sdF">Start empty</button></div>
<div id="sdR" role="alert" class="hide" style="padding:12px 14px;border-radius:14px;background:rgba(255,207,92,.16);font-size:15px;line-height:1.4"></div>
<div style="height:1px;background:rgba(255,255,255,.14)"></div>
<label>2. Passphrase, for WHOOP and sync<div class="row"><input class="in" id="sdP" type="password" autocomplete="current-password" placeholder="12 characters or more"><button type="button" class="btn" id="sdG">Make one</button></div></label>
<label class="chk"><input type="checkbox" id="sdW"> Read WHOOP on this device</label>
<label>3. Sync my devices, with a GitHub token that can only use gists<input class="in" id="sdT" type="password" autocomplete="off" placeholder="Leave empty for no sync"></label>
<div class="sub" id="sdM" role="status">Everything is encrypted with the passphrase before it leaves this device. <a href="https://github.com/${REPO}#readme" target="_blank" rel="noopener" style="color:inherit">Step by step guide</a></div>
<div class="dfoot"><button type="button" class="btn" id="sdC">Close</button><button type="button" class="btn pri" id="sdS">Save and connect</button></div></form></dialog>`);
const D=$('#siteDlg'),msg=t=>{$('#sdM').textContent=t};
S.setup=()=>{$('#sdP').value=conf.pass||'';$('#sdT').value=conf.token||'';$('#sdW').checked=conf.whoop!==false;say('');
  const ios=/iPhone|iPad/.test(navigator.userAgent),app=matchMedia('(display-mode:standalone)').matches||navigator.standalone,h=$('#sdH');h.classList.toggle('hide',!ios||!!app);h.textContent='On iPhone, first tap Share, Add to Home Screen, and open it from there. The installed app keeps its own data, so bring yours in there.';D.showModal();D.scrollTop=0};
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
  const n=Object.keys((j.W||{}).d||{}).length;$('#sdJ').value='';D.close();scrollTo(0,0);planner.toast(n?`Your data is in, with ${n} days of WHOOP`:'Your plans are in. That copy had no WHOOP readings: reload the Claude version and copy again');
});
$('#sdF').addEventListener('click',()=>{if(planner.isDemo())planner.fresh();D.close()});
$('#sdG').addEventListener('click',async()=>{const p=word();$('#sdP').value=p;$('#sdP').type='text';try{await navigator.clipboard.writeText(p);msg('Copied. Save it in your password manager: nobody can recover it.')}catch(e){msg('Save this in your password manager: nobody can recover it.')}});
$('#sdS').addEventListener('click',async()=>{
  const p=$('#sdP').value.trim(),t=$('#sdT').value.trim(),w=$('#sdW').checked;if((t||w)&&p.length<12){msg('Use at least 12 characters, or tap Make one.');return}
  const old={...conf};conf={pass:p,token:t,whoop:w,...(t===old.token&&old.gist?{gist:old.gist}:{})};got=null;seen='';msg('Checking…');
  if(t){try{await line(pull)}catch(e){msg(e.code==='pass'?'Another device synced with a different passphrase.':e.message);conf=old;return}}
  let note='';if(w){try{await readings(true)}catch(e){note=S.why}}
  keep();if(planner.isDemo())planner.fresh();if(t)planner.sync();if(w)planner.whoop();D.close();planner.toast(note?`Saved. ${note}`:'Connected');
});

/* earlier the sample could be copied and brought in as if it were real. Undo that once; a copy is kept aside */
S.unsample=()=>{try{const K='planner2027.v1',t=localStorage.getItem(K),j=JSON.parse(t||'null');if(j&&j.W&&j.W.b&&j.W.b.hr===192&&j.cfg&&j.cfg.birth==='2000-05-01'&&!conf.token){localStorage.setItem('planner2027.sample-import',t);localStorage.removeItem(K)}}catch(e){}};

/* ---------- sample data, so a first visit is not an empty page ---------- */
S.demo=k0=>{
  let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,r=(a,b)=>a+rnd()*(b-a),W={t:0,at:0,v:2,b:{hr:192},d:{},wo:{}},days={};const[y,m,d]=k0.split('-').map(Number),pad=n=>String(n).padStart(2,'0'),K=i=>{const x=new Date(y,m-1,d-i);return[`${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`,x.getDay()]};let px=9;
  for(let i=44;i>=0;i--){
    const[k,wd]=K(i),h=r(6.1,8.9),b=Math.round(r(-35,55)),rec=Math.round(Math.min(97,Math.max(24,92-px*2.6+(h-7.5)*9+r(-12,12)))),on=wd!==5&&rnd()>.28&&i>0,x=i?(on?r(9,16):r(4,8)):3.1;
    W.d[k]={r:rec,h:Math.round(58+rec*.3+r(-4,4)),rh:Math.round(62-rec*.08+r(-1,1)),o:+r(96,98.6).toFixed(1),t:+r(33,33.9).toFixed(2),x:+x.toFixed(1),kj:Math.round(r(8600,12800)),sp:Math.round(r(6200,12800)),s:{b,w:b+Math.round(h*63),h:+h.toFixed(1),d:+(h*.19).toFixed(1),m:+(h*.23).toFixed(1),l:+(h*.58).toFixed(1),a:.4,n:+r(7.6,8.6).toFixed(1),p:Math.round(r(74,96)),rr:+r(14,15.2).toFixed(1),c:Math.round(r(66,88)),e:Math.round(r(92,98))}};px=x;
    if(on){const g=rnd()>.45,mm=Math.round(g?r(40,70):r(45,95));W.wo[k]=[{n:g?'weightlifting':'handball',a:1170,m:mm,x:+(x-1.5).toFixed(1),mh:Math.round(r(158,190)),kj:Math.round(mm*36),z:g?[Math.round(mm*.5),Math.round(mm*.4),Math.round(mm*.1),0,0,0]:[2,Math.round(mm*.42),Math.round(mm*.22),Math.round(mm*.2),Math.round(mm*.1),Math.round(mm*.03)]}]}
    const hb={};for(const n of['h1','h2','h3','h4','h5'])if(rnd()>(i?.35:.6))hb[n]=1;
    days[k]={water:i?Math.round(r(4,9)):3,protein:i?Math.round(r(110,195)):90,...(i?{}:{pl:[40,30,20]}),h:hb,done:{},train:[],ev:i===0?[{id:'d1',title:'Lunch with a friend',start:840,dur:60}]:i===-1?[]:[],mood:i?Math.ceil(r(2,5)):0,...(i%3===0?{w:+(82-(44-i)*.03+r(-.3,.3)).toFixed(1)}:{}),...(i%3===1?{good:[['Sun on my face at lunch','A long call with an old friend','Finished the hard part first','Best session in weeks','Cooked something new','Someone laughed at my joke'][i%6]]}:{})};
  }
  const s=n=>K(n)[0];return{W,days,cfg:{streaks:[{id:'s1',name:'No scrolling in bed',start:s(12),best:9},{id:'s2',name:'No sugar on weekdays',start:s(5),best:16}],list:[{id:'l1',t:'Book the flights',d:0},{id:'l2',t:'Renew passport',d:0}],birth:'2000-05-01',wa:[{k:s(30),a:25.6,p:.9},{k:s(2),a:24.9,p:.6}]}};
};
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
