{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pk=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
/* a day runs until the hour set in settings, so ticking something at 1am still counts for the evening before */
const today=()=>{const n=new Date(Date.now()-(cfg?cfg.set.roll:6)*36e5);return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const realM=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60};
const logM=()=>realM()+(key(new Date())===tK()?0:1440);
const slotNow=()=>{const s=Math.ceil(realM()/30)*30;return s>=1440?{date:key(addD(new Date(),1)),start:0}:{date:key(new Date()),start:s}};
const tK=()=>key(today());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let cfg=null;
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ML=['January','February','March','April','May','June','July','August','September','October','November','December'];
const daysBetween=(a,b)=>Math.round((b-a)/864e5);

/* ---------- state ---------- */
const DEF=()=>({t:0,set:{water:16,protein:180,train:5,ws:6,we:[5,6],clock:12,roll:6,sex:'m'},
  habits:[{id:'h1',name:'Train (gym or handball)'},{id:'h2',name:'Hit protein target'},{id:'h3',name:'Read before bed'},{id:'h4',name:'Phone down by 10'},{id:'h5',name:'Plan tomorrow'}],
  streaks:[{id:'s1',name:'No scrolling in bed',start:null,best:0},{id:'s2',name:'No sugar on weekdays',start:null,best:0}],
  list:[],
  rec:[{id:'x1',title:'Gym',days:[0,1,2,3,4],start:1230,dur:75,from:'2026-01-01',skip:[],s:1},{id:'x2',title:'Deep work',days:[0,1,2,3,4],start:960,dur:120,from:'2026-01-01',skip:[],s:1},{id:'x3',title:'Walk',days:[0,1,2,3,4,5,6],start:1110,dur:30,from:'2026-01-01',skip:[],s:1},{id:'x4',title:'Plan the week',days:[5],start:1320,dur:30,from:'2026-01-01',skip:[],s:1}],
  goals:[{id:'g1',name:'Sport',steps:[{id:'a1',t:'Train every week',d:0},{id:'a2',t:'Try something new',d:0}]},{id:'g2',name:'Body',steps:[{id:'b1',t:'Sleep 7 hours or more',d:0},{id:'b2',t:'Hit protein daily',d:0}]},{id:'g3',name:'Work',steps:[{id:'c1',t:'Finish the big one',d:0}]},{id:'g4',name:'People',steps:[{id:'p1',t:'Call home every week',d:0}]}]});
const fixCfg=c=>{const d=DEF();c=c&&typeof c==='object'?c:{};const o={...d,...c};o.set={...d.set,...(c.set||{})};for(const k of['habits','streaks','list','rec','goals'])if(!Array.isArray(o[k]))o[k]=d[k];o.t=+c.t||0;if(!o.gd||!o.gd.t0){o.gd={t0:key(today())};if(o.set.water===8)o.set.water=16}return o};
const newDay=()=>({t:0,water:0,sleep:null,protein:0,h:{},done:{},train:[],ev:[]});
const fixDay=d=>{const n=newDay();d=d&&typeof d==='object'?d:{};const o={...n,...d};if(!o.h||typeof o.h!=='object')o.h={};if(!o.done||typeof o.done!=='object')o.done={};if(!Array.isArray(o.train))o.train=[];if(!Array.isArray(o.ev))o.ev=[];o.t=+d.t||0;return o};

cfg=fixCfg(DEF());
const days={};
const DY=k=>days[k]||newDay();
let weekOff=0,selGoal=null,heatYear=null;
/* WHOOP readings by day. r recovery, h HRV, rh resting heart, o oxygen, t skin temp, x strain, s sleep; wo workouts */
let W={t:0,at:0,d:{},wo:{}};
const fixW=w=>({t:+w.t||0,at:+w.at||0,v:+w.v||0,b:w.b&&typeof w.b==='object'?w.b:null,d:w.d&&typeof w.d==='object'?w.d:{},wo:w.wo&&typeof w.wo==='object'?w.wo:{}});

/* ---------- storage ---------- */
const LS='planner2027.v1';
let db=null,col=null,base='',ready=false,mode='init';
const dirty=new Set(),inflight=new Set();
let demo=false;
const saveLocal=()=>{if(demo)return;try{localStorage.setItem(LS,JSON.stringify({cfg,days,W,u:BS,us:SENT}))}catch(e){}};
const loadLocal=()=>{try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j){if(j.cfg)cfg=fixCfg(j.cfg);if(j.W)W=fixW(j.W);if(isO(j.u))BS=j.u;else oldLS=true;if(isO(j.us))SENT=j.us;if(j.days)for(const k in j.days)if(/^\d{4}-\d\d-\d\d$/.test(k))days[k]=fixDay(j.days[k])}}catch(e){}};
let flushT=0;
const schedule=()=>{clearTimeout(flushT);flushT=setTimeout(flush,600)};
/* ---------- two devices, one planner ----------
   BS holds the last version shared with the server for every document that has unsent changes, so a change made elsewhere
   meanwhile is joined field by field and entry by entry, not overwritten. SENT is the version last handed over. */
let BS={},SENT={},oldLS=false;/* oldLS: saved by a version that did not keep BS, so a newer local copy may be unsent */
const keep0=id=>{if(id==='whoop'||id in BS)return;const d=docData(id);BS[id]=d&&d.t>0?clone(d):null};
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x),sameJ=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b),idOf=x=>String(x.id??x.x??x.k??x.t??JSON.stringify(x)),ADDS=['water','protein','fo','pg','v'];
/* b: what both started from, l and r: the two versions, own: which one wins when both changed the same single value */
function merge3(b,l,r,own='l',key=''){
  if(sameJ(l,r))return l;if(sameJ(b,l))return r;if(sameJ(b,r))return l;
  if(ADDS.includes(key)&&[l,r].every(x=>typeof x==='number'))return Math.max(0,Math.round((l+r-(+b||0))*100)/100);
  if(isO(l)&&isO(r)){const o={},B=isO(b)?b:{};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=merge3(B[k],l[k],r[k],own,k);if(v!==undefined)o[k]=v}return o}
  if(Array.isArray(l)&&Array.isArray(r)){const B=Array.isArray(b)?b:[],all=[...l,...r,...B];
    if(all.every(isO)){const m=L=>new Map(L.map(x=>[idOf(x),x])),bm=m(B),lm=m(l),rm=m(r),out=[];for(const k of new Set([...lm.keys(),...rm.keys()])){const v=merge3(bm.get(k),lm.get(k),rm.get(k),own);if(v!==undefined)out.push(v)}return out}
    const c=(L,j)=>L.filter(x=>JSON.stringify(x)===j).length,seen=new Map(),out=[],prim=all.every(x=>!isO(x)&&!Array.isArray(x));
    for(const x of[...l,...r]){const j=JSON.stringify(x),n=seen.get(j)||0,cb=c(B,j),cl=c(l,j),cr=c(r,j),want=prim?(cb?(cl&&cr?1:0):1):Math.max(0,cl+cr-cb);if(n<want){out.push(x);seen.set(j,n+1)}}return out}
  /* one side deleted what the other changed: the change stays */
  if(l===undefined)return r;if(r===undefined)return l;return own==='l'?l:r;
}
const setDoc=(id,d)=>{if(id==='cfg')cfg=fixCfg(d);else days[id.slice(1)]=fixDay(d)};
function markDirty(id){if(demo)return;dirty.add(id);saveLocal();setSync();schedule()}
function docData(id){return id==='cfg'?cfg:id==='whoop'?W:days[id.slice(1)]}
function flush(){
  if(!ready||!db)return;
  for(const id of [...dirty]){
    if(inflight.has(id))continue;
    const data=docData(id);if(!data){dirty.delete(id);continue}
    if(id==='cfg')pinStreaks();
    dirty.delete(id);inflight.add(id);setSync();
    let tries=0;
    const sent=clone(data),b0=((BS[id]||{}).t)||0;SENT[id]=+sent.t||0;
    const go=()=>db.doc(base+'/'+id).set(sent,...(window.SITE?[{base:b0}]:[])).then(r=>{inflight.delete(id);if(r&&r.clash){dirty.add(id);applyDoc(id,r.clash);saveLocal();renderAll()}else if(id!=='whoop'){if(dirty.has(id))BS[id]=sent;else delete BS[id];saveLocal()}if(mode==='err')mode='ok';setSync();if(dirty.has(id))schedule()}).catch(e=>{
      if(e&&e.code==='unavailable'&&tries++<1){setTimeout(go,800+Math.random()*800);return}
      inflight.delete(id);dirty.add(id);mode=(e&&e.code==='quota_exceeded')?'full':'err';setSync();if(mode==='err')setTimeout(schedule,30000);
    });
    go();
  }
}
function setSync(){
  const el=$('#sync'),tx=$('#syncTxt');let c='',t='';
  if(mode==='local'){t=demo?'Sample data':'Saved on this device';c=''}
  else if(mode==='err'){t='Not saved yet, retrying';c='err'}
  else if(mode==='full'){t='Storage full';c='err'}
  else if(mode==='slow'){t='Offline, saved on this device';c='busy'}
  else if(!ready){t='Loading…';c='busy'}
  else if(dirty.size||inflight.size){t='Saving…';c='busy'}
  else{t='Synced';c='ok'}
  el.className='sync '+c;tx.textContent=t;el.title=t;
}
function applyDoc(id,data){
  if(id==='whoop'){const n=fixW(clone(data));if(n.t>W.t){dirty.delete(id);W={t:n.t,at:Math.max(n.at,W.at),v:Math.max(n.v,W.v||0),b:n.b||W.b,d:{...W.d,...n.d},wo:{...W.wo,...n.wo}}}return}
  if(id==='health'){HL={t:+data.t||0,d:clone(data.d||{})};foldHealth();return}
  const isC=id==='cfg';if(!isC&&!/^d\d{4}-\d\d-\d\d$/.test(id))return;
  const local=isC?cfg:days[id.slice(1)],rt=+data.t||0,lt=local?(+local.t||0):0;
  if(id in BS){
    if(rt===lt){delete BS[id];dirty.delete(id);return}
    if(!inflight.has(id))dirty.add(id);if(rt===((BS[id]||{}).t||0))return;
    if(rt===SENT[id]){BS[id]=clone(data);return}
    const m=merge3(BS[id]||(isC?DEF():newDay()),clone(local),clone(data),lt>=rt?'l':'r');BS[id]=clone(data);setDoc(id,{...m,t:Math.max(Date.now(),rt+1,lt+1)});dirty.add(id);return;
  }
  /* nothing unsent here: the server is right, even when another device's clock runs behind */
  if(rt>lt||rt<lt&&window.SITE&&!oldLS){dirty.delete(id);setDoc(id,clone(data))}else if(rt<lt&&!dirty.has(id)&&!inflight.has(id)){BS[id]=clone(data);dirty.add(id)}
}
let sub=null;
async function initDb(){
  if(demo){mode='local';setSync();return}if(sub){sub();sub=null}ready=false;mode='init';
  if(!window.claude||!window.claude.use){mode='local';setSync();return}
  let dbx=null,user=null;
  try{[dbx,user]=await Promise.all([claude.use('db'),claude.use('user')])}catch(e){}
  let id=null;
  if(dbx&&user){try{id=await user.id()}catch(e){}}
  if(!dbx||!id){mode='local';setSync();return}
  db=dbx;base='data/users/'+id;col=db.collection(base);
  const timer=setTimeout(()=>{if(!ready){mode='slow';setSync()}},10000);
  sub=col.onSnapshot(snap=>{
    const seen=new Set();
    for(const d of snap.docs){if(!d.exists)continue;seen.add(d.id);applyDoc(d.id,d.data()||{})}
    if(!snap.metadata.fromCache){
      if(!ready){ready=true;oldLS=false;clearTimeout(timer);if(mode!=='err'&&mode!=='full')mode='ok';
        if(cfg.t>0&&!seen.has('cfg'))dirty.add('cfg');if(W.t>0&&!seen.has('whoop'))dirty.add('whoop');
        for(const k in days)if(days[k].t>0&&!seen.has('d'+k))dirty.add('d'+k);
      }else if(mode==='slow')mode='ok';
      flush();
    }
    saveLocal();setSync();renderAll();
  },e=>{clearTimeout(timer);mode='local';ready=false;setSync()});
}

/* ---------- mutations + undo ---------- */
let undoSnap=null,toastT=0;
function snapshot(ids){const s={};for(const id of ids){const d=docData(id);s[id]=d?clone(d):null}return s}
function toast(msg,snap){
  $('#toastTx').textContent=msg;undoSnap=snap?{s:snap,a:snapshot(Object.keys(snap))}:null;$('#toastUndo').classList.toggle('hide',!snap);
  $('#toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').classList.remove('show'),6000);
}
/* undo takes back what that one action changed, and nothing that came after it */
$('#toastUndo').addEventListener('click',()=>{
  if(!undoSnap)return;const now=Date.now(),{s,a}=undoSnap;
  for(const id in s){keep0(id);const nil=id==='cfg'?DEF():newDay(),m=merge3(a[id]||nil,clone(docData(id)||nil),s[id]||nil,'l');setDoc(id,{...m,t:Math.max(now,((docData(id)||{}).t||0)+1)});dirty.add(id)}
  if(demo)dirty.clear();undoSnap=null;$('#toast').classList.remove('show');saveLocal();setSync();schedule();renderAll();
});
function mutCfg(fn){nxSoon();keep0('cfg');fn(cfg);cfg.t=Math.max(Date.now(),cfg.t+1);markDirty('cfg')}
function mutDay(k,fn){nxSoon();keep0('d'+k);const d=days[k]||(days[k]=newDay());fn(d);d.t=Math.max(Date.now(),d.t+1);markDirty('d'+k)}

/* ---------- time + events ---------- */
const fmtT=m=>{if(m==null)return'All day';const h=Math.floor(m/60)%24,mm=m%60;if(cfg.set.clock==24)return`${pad(h)}:${pad(mm)}`;const ap=h<12?'am':'pm',h12=h%12||12;return mm?`${h12}:${pad(mm)}${ap}`:`${h12}${ap}`};
const fmtDur=m=>m<60?`${m} min`:(m%60?`${Math.floor(m/60)}h ${m%60}m`:`${m/60}h`);
const fmtDate=k=>{const d=pk(k);return`${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`};
const daysTxt=ds=>{const s=[...ds].sort((a,b)=>((a-cfg.set.ws+7)%7)-((b-cfg.set.ws+7)%7));if(s.length===7)return'Every day';const we=cfg.set.we;if(s.length===5&&!s.some(x=>we.includes(x)))return'Weekdays';return s.map(x=>DN[x]).join(', ')};
function occurs(r,k){const d=pk(k);return Array.isArray(r.days)&&r.days.includes(d.getDay())&&k>=(r.from||'0000')&&!(r.skip||[]).includes(k)}
function eventsOn(k){
  const out=[];
  for(const e of DY(k).ev)out.push({...e,kind:'e',key:'e:'+e.id,date:k});
  for(const r of cfg.rec)if(occurs(r,k))out.push({...r,kind:'r',key:'r:'+r.id,date:k});
  return out.sort((a,b)=>(a.start??-1)-(b.start??-1)||String(a.title).localeCompare(b.title));
}
const weekStart=off=>{const t=today();const back=(t.getDay()-cfg.set.ws+7)%7;return addD(t,-back+off*7)};

/* ---------- natural language parser ---------- */
const DAYW={sun:0,sunday:0,mon:1,monday:1,tue:2,tues:2,tuesday:2,wed:3,weds:3,wednesday:3,thu:4,thur:4,thurs:4,thursday:4,fri:5,friday:5,sat:6,saturday:6};
const DAYRX='(?:sunday|sun|monday|mon|tuesday|tues|tue|wednesday|weds|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat)';
const MONRX='(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*';
const monIdx=s=>['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(s.slice(0,3));
function parse(line){
  let s=' '+line.trim().replace(/\s+/g,' ')+' ';const low=()=>s.toLowerCase();
  const cut=(m)=>{s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)};
  let dur=null,start=null,date=null,days=null,m;
  if((m=/\s(?:for\s+)?(\d{1,2})\s*h(?:ours?|rs?)?\s*(\d{1,2})\s*(?:m|min|mins|minutes)?(?=\s)/i.exec(s))){dur=(+m[1])*60+(+m[2]);cut(m)}
  else if((m=/\s(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)(?=\s)/i.exec(s))){dur=Math.round(parseFloat(m[1])*60);cut(m)}
  else if((m=/\s(?:for\s+)?(\d{1,3})\s*(?:m|min|mins|minute|minutes)(?=\s)/i.exec(s))){dur=+m[1];cut(m)}
  if((m=new RegExp(`\\s(?:every|each)\\s+((?:day|weekday|weekdays|weekend|weekends)|(?:${DAYRX}(?:\\s*(?:,|&|and|\\/)\\s*|\\s+)?)+)(?=\\s)`,'i').exec(s))){
    const g=m[1].toLowerCase();
    if(g==='day')days=[0,1,2,3,4,5,6];
    else if(g.startsWith('weekend'))days=[...cfg.set.we];
    else if(g.startsWith('weekday'))days=[0,1,2,3,4,5,6].filter(x=>!cfg.set.we.includes(x));
    else days=[...new Set([...g.matchAll(new RegExp(DAYRX,'g'))].map(x=>DAYW[x[0]]))];
    cut(m);
  }else if((m=/\s(?:daily|every\s?day)(?=\s)/i.exec(s))){days=[0,1,2,3,4,5,6];cut(m)}
  else if((m=/\s(?:on\s+)?weekdays(?=\s)/i.exec(s))){days=[0,1,2,3,4,5,6].filter(x=>!cfg.set.we.includes(x));cut(m)}
  const t=today();
  const fixYear=(mo,d)=>{let x=new Date(t.getFullYear(),mo,d);if(x<t)x=new Date(t.getFullYear()+1,mo,d);return x.getMonth()===mo?x:null};
  if((m=new RegExp(`\\s(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONRX}(?=\\s)`,'i').exec(s))){const x=fixYear(monIdx(m[2].toLowerCase()),+m[1]);if(x){date=x;cut(m)}}
  else if((m=new RegExp(`\\s(?:on\\s+)?${MONRX}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=\\s)`,'i').exec(s))){const x=fixYear(monIdx(m[1].toLowerCase()),+m[2]);if(x){date=x;cut(m)}}
  else if((m=/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/.exec(s))){const dd=+m[1],mo=+m[2]-1;if(mo>=0&&mo<12&&dd>=1&&dd<=31){let x;if(m[3]){let y=+m[3];if(y<100)y+=2000;x=new Date(y,mo,dd);if(x.getMonth()!==mo)x=null}else x=fixYear(mo,dd);if(x){date=x;cut(m)}}}
  if((m=/\s(?:at\s+|@\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?=[\s,.;])/i.exec(s))){let h=+m[1];const mm=+(m[2]||0);const pm=/^p/i.test(m[3]);if(h>=1&&h<=12&&mm<60){if(h===12)h=0;start=(h+(pm?12:0))*60+mm;cut(m)}}
  else if((m=/\s(?:at\s+|@\s*)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i.exec(s))){start=(+m[1])*60+(+m[2]);cut(m)}
  else if((m=/\s(?:at\s+)?(noon|midday)(?=\s)/i.exec(s))){start=720;cut(m)}
  else if((m=/\s(?:at|@)\s*(\d{1,2})(?=\s)/i.exec(s))){let h=+m[1];if(h>=1&&h<=12){if(h<=6)h+=12;start=h*60;cut(m)}else if(h>12&&h<24){start=h*60;cut(m)}}
  if(!date&&!days){
    if((m=/\s(today)(?=\s)/i.exec(s))){date=t;cut(m)}
    else if((m=/\s(tonight)(?=\s)/i.exec(s))){date=t;if(start==null)start=1200;cut(m)}
    else if((m=/\s(tomorrow|tmrw|tmr)(?=\s)/i.exec(s))){date=addD(t,1);cut(m)}
    else if((m=/\sin\s+(\d{1,3})\s+days?(?=\s)/i.exec(s))){date=addD(t,+m[1]);cut(m)}
    else if((m=new RegExp(`\\s(?:on\\s+|this\\s+|(next)\\s+)?(${DAYRX})(?=[\\s,.;])`,'i').exec(s))){const wd=DAYW[m[2].toLowerCase()];let diff=(wd-t.getDay()+7)%7;if(m[1]&&diff===0)diff=7;date=addD(t,diff);cut(m)}
  }
  let title=s.replace(/\s+/g,' ').trim().replace(/^[-–•*,.;:\s]+|[-–,;:\s]+$/g,'').replace(/\s+(at|on|for|by|this|next|from|every)$/i,'').replace(/^(at|on)\s+/i,'').trim();
  if(!title)title=line.trim();
  title=title.charAt(0).toUpperCase()+title.slice(1);
  if(title.length>120)title=title.slice(0,120);
  const defDur=/\b(call|walk|stretch|meditat)/i.test(title)?30:/\b(gym|handball)\b/i.test(title)?75:60;
  if(days&&days.length)return{type:'rec',title,days,start,dur:dur||defDur};
  if(date)return{type:'event',title,date:key(date),start,dur:dur||defDur};
  if(start!=null)return{type:'event',title,date:key(t),start,dur:dur||defDur};
  return{type:'list',title};
}
const parseTxt=p=>p.type==='list'?'To the list':p.type==='rec'?`${daysTxt(p.days)}${p.start!=null?' · '+fmtT(p.start):''}`:`${p.date===tK()?'Today':fmtDate(p.date)}${p.start!=null?' · '+fmtT(p.start):' · all day'}`;
function commit(items){
  const touched=new Set(['cfg']);
  for(const p of items){if(p.type==='event')touched.add('d'+p.date)}
  const snap=snapshot([...touched]);touched.forEach(keep0);
  let cfgCh=false;const dayCh=new Set();
  for(const p of items){
    if(p.type==='list'){cfg.list.push({id:uid(),t:p.title,d:0});cfgCh=true}
    else if(p.type==='rec'){cfg.rec.push({id:uid(),title:p.title,days:p.days,start:p.start,dur:p.dur,from:tK(),skip:[]});cfgCh=true}
    else{const d=days[p.date]||(days[p.date]=newDay());d.ev.push({id:uid(),title:p.title,start:p.start,dur:p.dur});dayCh.add(p.date)}
  }
  if(cfgCh){cfg.t=Math.max(Date.now(),cfg.t+1);dirty.add('cfg')}
  for(const k of dayCh){days[k].t=Math.max(Date.now(),days[k].t+1);dirty.add('d'+k)}
  if(demo)dirty.clear();saveLocal();setSync();schedule();renderAll();
  return snap;
}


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
/* a morning check-in stands in when the band has no score: e marks it as an estimate */
const wd=k=>{const w=W.d[k],c=days[k]&&days[k].ci;return c&&c.r!=null&&!(w&&w.r!=null)?{...w,r:c.r,e:1}:w||{}};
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
let view='today';const VIEWS=['today','food','body','life','week','year','garden','sugar'],MAIN=v=>v==='garden'||v==='sugar'?'today':v,scrolls={};
function go(v,push=true){
  if(!VIEWS.includes(v)||v===view)return;if(breathe)breatheEnd(false);scrolls[view]=scrollY;view=v;
  for(const x of VIEWS)$('#v-'+x).classList.toggle('on',x===v);navMark();scrollTo(0,scrolls[v]||0);
  if(push)try{history.replaceState(null,'','#'+v)}catch(e){}plink(VIEWS.indexOf(v)*2+2,'triangle',.05,.2);
  if(v==='week'){renderCal();if(!scrolls.w){scrolls.w=1;scrollCal()}}if(v==='year')renderGoals();if(v==='body')renderBody();if(v==='life')renderLife();if(v==='food')renderFood();if(v==='garden')renderGPage();else if(v==='today')g3Host();if(v==='sugar')renderSug();if(v==='today'){sizeGL();renderHero()}
}
const navMark=()=>{lensTo(VIEWS.indexOf(MAIN(view)));document.querySelectorAll('.nav a,.dock a').forEach(a=>{const on=a.getAttribute('href')==='#'+MAIN(view);a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')})};
/* the glass lens under the active icon: stretches like a drop while it travels */
let lensX=null;
const lensTo=n=>{const l=$('#lens'),q=l.offsetWidth||74,x=n*q,from=lensX;lensX=x;l.style.transform=`translateX(${x}px)`;if(from==null||from===x||RM||!l.animate)return;const far=Math.abs(x-from)/q;l.animate([{transform:`translateX(${from}px) scale(1,1)`},{transform:`translateX(${(from+x)/2}px) scale(${1.12+far*.16},.84)`,offset:.42},{transform:`translateX(${x+(x>from?5:-5)}px) scale(.95,1.05)`,offset:.76},{transform:`translateX(${x}px) scale(1,1)`}],{duration:430+far*60,easing:'cubic-bezier(.3,.7,.3,1)'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const v=a.getAttribute('href').slice(1);if(v===view)scrollTo({top:0,behavior:RM?'auto':'smooth'});else go(v)});
addEventListener('hashchange',()=>go(location.hash.slice(1),false));
/* light follows the pointer across the glass */
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const p=e.target.closest&&e.target.closest('.panel');if(p){const r=p.getBoundingClientRect();p.style.setProperty('--mx',e.clientX-r.left+'px');p.style.setProperty('--my',e.clientY-r.top+'px')}},{passive:true});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,dialog'))return;const n={1:'today',2:'food',3:'body',4:'life',5:'week',6:'year'}[e.key];if(n&&!e.metaKey&&!e.ctrlKey){go(n);return}if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k')){e.preventDefault();openQL()}if(e.key==='b'&&!e.metaKey&&!e.ctrlKey)breatheStart();if(e.key==='Escape'&&breathe)breatheEnd(false)});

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
  l.textContent=!mv?(mode2==='done'?'nothing planned':'no reading yet'):mode2==='rec'?w.e?'ready, by your check-in':(w.r>=67?'recovered':w.r>=34?'holding steady':'take it easy'):mode2==='sleep'?(w.s&&w.s.n?`of ${w.s.n.toFixed(1)}h needed`:'slept'):mode2==='strain'?'strain, out of 21':'of the day done';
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
  $('#mets').innerHTML=MODES.map(([m,l,c])=>`<button class="met${m===mode2?' on':''}" data-m="${m}" aria-pressed="${m===mode2}" style="--c:${m==='rec'?rc(wd(k).r):c}"><i></i><b>${fmtV(metVal(m,k)).replace('<small>','').replace('</small>','')}</b><span>${m==='rec'&&wd(k).e?'Ready':l}</span></button>`).join('');
  $('#beads').innerHTML=Array.from({length:14},(_,i)=>{const q=key(addD(today(),i-13)),r=wd(q).r,x=pk(q);return`<button class="bead${q===k?' on':''}" data-k="${q}" aria-pressed="${q===k}" aria-label="${esc(fmtDate(q))}${r!=null?`, recovery ${r}%`:''}" style="${r!=null?`--c:${rc(r)}`:''}"><i></i>${i===13?'Today':`<span><u>${DN[x.getDay()].slice(0,2)} </u>${x.getDate()}</span>`}</button>`}).join('');
  const pal=PAL[corePal()][1],rs=document.documentElement.style;rs.setProperty('--core',pal);rs.setProperty('--breath',(60/((wd(k).s||{}).rr||14)).toFixed(2)+'s');
  $('#backNow').classList.toggle('hide',!sel);midText();renderDial();wStatus();
}
$('#mets').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)});
$('#beads').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){plink(4);setSel(b.dataset.k)}});
$('#backNow').addEventListener('click',()=>setSel(tK()));
function setSel(k){if(k>tK())return;sel=k===tK()?null:k;ripple(0,0);renderHero();renderBody();renderNext()}
function renderMini(){const s=dayScore(tK())||0;$('#miniArc').style.strokeDashoffset=106.8*(1-s)}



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

/* ---------- water: a garden that lives on what you drink ----------
   d.water counts 250 ml glasses, d.wl keeps each drink [time, ml]. The garden is worked out from the days, never stored:
   reach the goal and something new grows for good, under three quarters it wilts, under half (or two dry days in a row) a plant dies */
const LT=g=>String(Math.round((g||0)/4*100)/100),wGoal=k=>k===tK()?cfg.set.water:DY(k).wg||cfg.set.water,wR=k=>(DY(k).water||0)/wGoal(k);
// The rules of the garden, shared by the server (what it says in the morning) and the page (what it draws). No dates are stored: everything follows from the days.
const hsh = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ h >>> 15) >>> 0; };
// kind, and how many full days in total open it
const SEEDS = [['daisy', 0], ['sun', 0], ['tulip', 0], ['lav', 0], ['poppy', 0], ['bell', 0], ['rose', 2], ['jas', 4], ['hib', 7], ['iris', 12], ['lily', 20], ['lotus', 30], ['moon', 45], ['gold', 66]];
// What each full day brings back to the farm, in order: id, full days in total, what the card says
const GIFTS = [['fence', 1, 'a mended fence'], ['barn1', 2, 'a roof on the barn'], ['scare', 3, 'a scarecrow'], ['barn2', 4, 'red paint on the barn'], ['bird', 5, 'a hoopoe'], ['hive', 6, 'a beehive'], ['coop', 7, 'a chicken coop'], ['hens', 8, 'three hens'], ['barrow', 9, 'a barrow of flowers'], ['cat', 10, 'a cat'], ['pumpkins', 11, 'pumpkins'], ['well', 12, 'a well'], ['hay', 13, 'hay bales'], ['barn3', 14, 'lit windows in the barn'], ['mail', 15, 'a mailbox'], ['carrots', 16, 'a vegetable patch'], ['bench', 17, 'a bench'], ['rabbit', 18, 'a rabbit'], ['pond', 19, 'a pond'], ['ducks', 20, 'ducks'], ['arch', 21, 'a rose arch'], ['birdhouse', 22, 'a birdhouse'], ['picnic', 23, 'a picnic'], ['sheep', 24, 'two sheep'], ['lights', 25, 'string lights'], ['windmill', 26, 'a windmill'], ['stall', 27, 'a fruit stall'], ['barn4', 28, 'flags on the barn'], ['pig', 29, 'a pig'], ['cow', 30, 'a cow'], ['swing', 31, 'a swing'], ['fountain', 35, 'a fountain'], ['balloon', 40, 'a hot air balloon'], ['green', 45, 'a greenhouse'], ['tractor', 50, 'a tractor'], ['can', 60, 'a golden watering can'], ['rainbow', 75, 'a rainbow that stays']];
/* After day 31, any full day without a fixed gift lets you pick one of two. d.gp keeps the pick. */
const PICKS = [['lamp', 'a path lamp'], ['chicks', 'three chicks'], ['lamb', 'a lamb'], ['gnome', 'a garden gnome'], ['topiary', 'a round topiary'], ['pinwheel', 'a pinwheel'], ['bath', 'a birdbath'], ['crate', 'a crate of apples'], ['logs', 'a log pile'], ['shroom', 'giant mushrooms'], ['tent', 'a tent'], ['fire', 'a campfire'], ['planter', 'a flower box'], ['pumpkins', 'more pumpkins'], ['hive', 'another beehive'], ['bench', 'another bench'], ['pig', 'another pig'], ['rabbit', 'another rabbit'], ['pBlue', 'blue paint for the barn'], ['pGreen', 'green paint for the barn'], ['pPink', 'pink paint for the barn'], ['pGold', 'yellow paint for the barn']];
const pairOf = k => { const n = PICKS.length, a = hsh(k + 'a') % n; return [PICKS[a][0], PICKS[(a + 1 + hsh(k + 'b') % (n - 1)) % n][0]]; };
const giftAt = n => GIFTS.find(g => g[1] === n), giftNext = n => GIFTS.find(g => g[1] > n);
const BASE = ['daisy', 'sun', 'tulip', 'lav', 'poppy', 'bell'], MARK = { 7: 'tree', 14: 'tree', 21: 'tree', 30: 'tree', 50: 'tree', 75: 'tree', 100: 'tree' }, BIG = ['tree', 'pond', 'lamp'];
const step = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const seedOf = (d, k, full) => { const s = d && d.gs && SEEDS.find(x => x[0] === d.gs); return s && full >= s[1] ? s[0] : BASE[hsh(k) % BASE.length]; };
/* A full day grows something for good. Under three quarters it wilts. Under half, or two dry days in a row, a plant dies,
   unless rain was saved: every fifth full day fills one barrel, three at most, and it empties by itself. Three full days in a row bring the last lost plant back.
   More than the goal earns nothing: there is no reason to drink past it. */
function grow(get, t0, t, goal) {
  const P = []; let dry = 0, run = 0, best = 0, full = 0, rain = 0, saved = 0, last = null, away = 0;
  for (let k = t0; k <= t; k = step(k, 1)) {
    const d = get(k) || {}, r = (d.water || 0) / (k === t ? goal : d.wg || goal); away = d.water ? 0 : away + 1;
    if (r >= 1) {
      const kind = seedOf(d, k, full); run++; full++; best = Math.max(best, run); dry = 0; P.push({ k, kind, s: hsh(k), l: d.water, n: full }); last = { k, t: 'grew', kind };
      const m = MARK[run] || (run > 100 && run % 25 === 0 ? 'tree' : 0); if (m) { P.push({ k, kind: m, s: hsh(k + m), l: d.water, n: full, run }); last.mark = m; }
      if (full % 5 === 0 && rain < 3) { rain++; last.rain = 1; }
      if (run % 3 === 0) { const q = P.filter(p => p.dead && gap(p.dead, k) <= 30).sort((a, b) => a.dead < b.dead ? 1 : -1)[0]; if (q) { q.back = k; delete q.dead; last.back = q.kind; } }
      continue;
    }
    if (k === t || k === t0) continue; // today is still open, and the first day is free
    if (r >= .75) { last = { k, t: 'held' }; continue; } // a near miss only pauses the run
    run = 0; if (away > 3) { last = { k, t: 'away' }; continue; } dry++; // gone for days: the farm waits, it does not empty
    if (r < .5 || dry > 1) {
      const live = P.filter(p => !p.dead), q = live.filter(p => !BIG.includes(p.kind)).pop() || live.filter(p => p.kind === 'tree').pop();
      if (q && rain) { rain--; saved++; last = { k, t: 'saved' }; } else { if (q) q.dead = k; last = { k, t: q ? 'died' : 'dry', kind: q && q.kind }; }
    } else last = { k, t: 'dry' };
  }
  return { P, dry, run, best, full, rain, saved, last, lost: P.filter(p => p.dead).length, alive: P.filter(p => !p.dead).length };
}
// The hour cravings cluster around: at least three within two hours, and at least two in five of all. Minutes since midnight, past 1440 after midnight.
function sweetHour(L) { if (L.length < 4) return null; let b = null; for (const m of L) { const q = L.filter(x => x >= m && x <= m + 120); if (!b || q.length > b.length) b = q; } return b.length >= 3 && b.length >= L.length * .4 ? b.sort((x, y) => x - y)[Math.floor(b.length / 2)] : null; }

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

/* ---------- added sugar ---------- d.sg 1 none, 2 some; d.sw what it was; d.sy why; d.sz how much; d.cv a craving being waited out;
   d.cvs every craving {id, m minutes into the day, w why, r pass or had, s what helped}. cfg.sug: b grams on a usual day, n clean days a week, p one if-then plan, h or hm the hour it usually comes */
const SWT=[['soda','Soda or juice'],['choc','Chocolate'],['des','Dessert'],['cof','Sweet tea or coffee'],['sau','Sauce'],['snk','Packed snack'],['oth','Something else']],SWY=[['tired','Tired'],['stress','Stressed'],['bored','Bored'],['meal','After a meal'],['off','It was offered'],['hungry','Really hungry'],['habit','Just habit']],SZ=[['1','A taste',8],['2','A portion',25],['3','A lot',50]];
const SWAPS=[['w','Drink 250 ml'],['f','Eat a piece of fruit'],['y','Greek yogurt, cinnamon'],['t','Tea, no sugar'],['k','Walk for five minutes'],['b','Brush your teeth']],SG=()=>cfg.sug||{},swN=i=>(SWAPS.find(x=>x[0]===i)||(SG().sp||[]).map(t=>[t,t]).find(x=>x[0]===i)||[i,i])[1];
const sgRun=()=>{let n=DY(tK()).sg===1?1:0;if(DY(tK()).sg===2)return 0;for(let i=1;i<400;i++){if(DY(key(addD(today(),-i))).sg!==1)break;n++}return n},clean30=()=>lastK(30).filter(k=>DY(k).sg===1).length,cleanAll=()=>{let n=0;for(const k in days)if(days[k].sg===1)n++;return n};
const cvL=n=>lastK(n).flatMap(k=>(DY(k).cvs||[]).map(x=>({...x,k}))),sgG=k=>{const f=foodOf(DY(k)).reduce((a,x)=>a+(+x.ad||0),0),z=SZ.find(x=>x[0]===String(DY(k).sz));return DY(k).sg===2?Math.max(f,z?z[2]:f?0:25):f};
/* grams you did not eat: a usual day minus what you really had, only on days you answered */
function skipped(){const b=SG().b;if(!b)return null;let g=0,n=0;for(const k in days)if(k>=(SG().t0||'')&&days[k].sg&&k<=tK()){g+=Math.max(0,b-(days[k].sg===1?0:sgG(k)));n++}return{g,n}}
let sgAsk=null,sgT=0;
function setSug(v,k=tK()){const s=snapshot(['d'+k]),t0=cleanAll();mutDay(k,d=>{if(d.sg===v&&v===1)delete d.sg;else d.sg=v;if(v===1){delete d.sw;delete d.sy;delete d.sz}});const n=sgRun(),a=cleanAll();if(v===1&&DY(k).sg){plink(7);buzz(15);const h=$(view==='sugar'?'#suT h3':'#sugT h3');if(h)elBurst(h,[COL.mint,COL.sun],22);toast(a>t0&&[14,30,60,100].includes(a)?`${a} clean days in all. A new butterfly colour on the farm`:n>1?`${n} days in a row. Jar ${a} of honey is on the farm`:'Clean day. One more jar of honey on the farm',s);sgAsk=null}else{sgAsk=v===2?k:null;if(v===2)toast('Logged. The clean days you have still count',s)}renderSug();renderWater()}
const sgWeek=()=>Array.from({length:7},(_,i)=>key(addD(weekStart(0),i)));
function sgCard(full){
  const k=tK(),d=DY(k),y=key(addD(today(),-1)),yq=!DY(y).sg&&y>=cfg.gd.t0&&Array.from({length:9},(_,i)=>key(addD(today(),-i-2))).some(q=>DY(q).sg),n=sgRun(),W7=sgWeek(),wc=W7.filter(q=>DY(q).sg===1).length,tg=SG().n||7,g=Math.round(foodOf(d).reduce((a,x)=>a+(+x.ad||0),0)),ak=sgAsk||(d.sg===2&&!(d.sw||[]).length?k:null),chip=(L,f,at)=>`<div class="lgc" style="--c:${COL.coral}">${L.map(([i,t])=>`<button data-${at}="${i}" class="${f(i)?'on':''}" aria-pressed="${!!f(i)}">${t}</button>`).join('')}</div>`;
  return`<div><h3>${d.sg===1?'No added sugar today':d.sg===2?'Some sugar today':'Added sugar today?'}</h3><p>${wc} of ${tg} clean days this week${n>1?`, ${n} in a row`:''}.${g?` About ${g} g in your food log today.`:''}</p></div><div class="row"><button class="btn${d.sg===1?' ok':''}" data-s="1" aria-pressed="${d.sg===1}">None</button><button class="btn" data-s="2" aria-pressed="${d.sg===2}">I had some</button>${full?'':'<button class="btn ghost" data-s="c">Craving it</button>'}</div>${ak?`<div class="sgX"><p style="margin:0 0 10px">What was it?</p>${chip(SWT,i=>(DY(ak).sw||[]).includes(i),'w')}<p style="margin:14px 0 10px">How much?</p>${chip(SZ,i=>String(DY(ak).sz)===i,'z')}<p style="margin:14px 0 10px">What was going on?</p>${chip(SWY,i=>(DY(ak).sy||[]).includes(i),'v')}<button class="btn sm" data-s="ok" style="margin-top:12px">Done</button></div>`:''}${yq?`<div class="sgX row"><span style="flex:1">And yesterday?</span><button class="btn sm" data-y="1">None</button><button class="btn sm" data-y="2">I had some</button></div>`:''}<div class="sgD" style="grid-template-columns:repeat(7,minmax(0,1fr))" role="img" aria-label="This week, ${wc} clean">${W7.map(q=>`<i class="${DY(q).sg===1?'c':DY(q).sg===2?'h':''}" title="${esc(fmtDate(q))}"></i>`).join('')}</div>${full?'':'<button class="btn sm ghost sgX" data-s="p" style="justify-self:start">Open the sugar page</button>'}`;
}
function sgPick(e){const b=e.target.closest('button');if(!b)return;const x=b.dataset,k=sgAsk||tK(),tog=f=>mutDay(k,d=>{const L=d[f]=d[f]||[],v=x.w||x.v,i=L.indexOf(v);i<0?L.push(v):L.splice(i,1)});
  if(x.s==='c')cvOpen();else if(x.s==='p')go('sugar');else if(x.s==='ok'){sgAsk=null;if(!(DY(k).sw||[]).length)mutDay(k,d=>{d.sw=['oth']});renderSug()}else if(x.s)setSug(+x.s);else if(x.y)setSug(+x.y,key(addD(today(),-1)));else if(x.w){tog('sw');sgAsk=k;plink(3);renderSug()}else if(x.v){tog('sy');sgAsk=k;plink(3);renderSug()}else if(x.z){mutDay(k,d=>{d.sz=+x.z});sgAsk=k;plink(3);renderSug()}}
$('#sugT').addEventListener('click',sgPick);$('#suT').addEventListener('click',sgPick);

/* ----- the page ----- */
const BASEG=[['Can of soda',31],['Tea with two sugars',8],['Cup of juice',21],['Chocolate bar',19],['Piece of basbousa',22],['Two scoops of ice cream',21]];let sbV=null;
const cS={P:[],n:-1};
scene($('#cCube'),(s,dt)=>{/* one cube is 4 g. They fall into a pile; every full kilo becomes a bag */
  const{c,w,h}=s,q=skipped(),g=q?q.g:0,kg=Math.floor(g/1000),n=Math.round((g-kg*1000)/4),by=h-96,bw=kg?72:0,rm=w-40-bw,z=clamp(Math.sqrt(rm*(by-160)/250)-2,11,26),cols=Math.max(6,Math.floor(rm/(z+2)));
  let r=c.createLinearGradient(0,0,0,h);r.addColorStop(0,'#3b2d6e');r.addColorStop(1,'#1a1838');c.fillStyle=r;c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(0,by,w,h-by);
  if(cS.n<0||n<cS.n||cS.w!==w){cS.P=Array.from({length:n},(_,i)=>({i,y:RM||i<n-60?null:-20-(i-(n-60))*16,v:0}));cS.n=n;cS.w=w}while(cS.P.length<n)cS.P.push({i:cS.P.length,y:RM?null:-20-(cS.P.length-cS.n)*18,v:0});cS.n=n;
  /* laid like bricks; the widest pile that still leaves a slope */
  const bs=clamp(Math.ceil(Math.sqrt(n*2.4)),5,cols),pos=i=>{let row=0,len=bs;while(i>=len){i-=len;row++;len=Math.max(bs-row,Math.ceil(bs*.5)+row%2)}return[row,i-(len-1)/2]},x0=w/2+bw/2;if(cS.b!==bs){cS.b=bs;for(const p of cS.P)p.p=null}
  for(const p of cS.P){const[row,o]=p.p||(p.p=pos(p.i)),ty=by-z-row*(z+1),x=x0+o*(z+2);if(p.y!=null){p.v+=1500*dt;p.y+=p.v*dt;if(p.y>=ty){p.y=null;if(p.v>300&&p.i%6===0)plink(p.i%10,'sine',.02,.08)}}const y=p.y??ty;if(y<-z)continue;const j=(p.i*37%11-5)*.012;c.save();c.translate(x,y+z/2);c.rotate(j);c.fillStyle='#fff';c.fillRect(-z/2,-z/2,z,z);c.fillStyle='rgba(150,160,215,.55)';c.fillRect(z/2-3.5,-z/2,3.5,z);c.fillRect(-z/2,z/2-3,z,3);c.restore()}
  if(kg){const x=22,y=by-78;c.fillStyle='#f3ead7';c.beginPath();c.roundRect(x,y,54,78,7);c.fill();c.fillStyle='#ff7a59';c.fillRect(x,y+24,54,28);c.fillStyle='#fff';c.font='700 15px Onest,sans-serif';c.textAlign='center';c.fillText(`${kg} kg`,x+27,y+43)}
  r=c.createLinearGradient(0,0,0,170);r.addColorStop(0,'rgba(16,12,40,.6)');r.addColorStop(1,'rgba(16,12,40,0)');c.fillStyle=r;c.fillRect(0,0,w,170);
});
function renderSug(){
  $('#sugT').innerHTML=sgCard(false);sugLearn();if(view!=='sugar')return;$('#suT').innerHTML=sgCard(true);
  const q=skipped(),a=cleanAll(),A=lastK(30).filter(k=>DY(k).sg),ok=A.filter(k=>DY(k).sg===1).length,S=SG(),wc=sgWeek().filter(k=>DY(k).sg===1).length;
  $('#cbN').innerHTML=q?q.g>=1000?`${(q.g/1000).toFixed(1)}<small style="font-size:.4em"> kg</small>`:`${Math.round(q.g)}<small style="font-size:.4em"> g</small>`:a;$('#cbS').textContent=q?q.g?`of sugar you did not eat, about ${NF(q.g/4)} cubes.`:'Your first clean day drops the first cubes.':a?`clean ${a===1?'day':'days'}. Tell me what a usual day looked like and this becomes a pile of sugar.`:'Say what a usual day looked like, then watch the pile grow.';$('#cbB').classList.toggle('hide',!!q||!!sbV);
  if(sbV)$('#sbP').innerHTML=`<div class="ph"><h3>A usual day, before</h3></div><div class="stq">${BASEG.map(([t,g],i)=>`<button data-i="${i}" class="${sbV[i]?'on':''}">${t}<em>${sbV[i]?`${sbV[i]} a day`:`${g} g`}</em></button>`).join('')}</div><div class="sub" style="margin-top:10px">Tap once for each one a day. Counts are estimates.</div><div class="row" style="margin-top:12px"><button class="btn ghost" data-a="z">Clear</button><button class="btn pri" data-a="s" style="flex:1">Save ${sbV.reduce((x,n,i)=>x+n*BASEG[i][1],0)} g a day</button></div>`;
  else{const last=[-1,-2].map(o=>Array.from({length:7},(_,i)=>key(addD(weekStart(o),i))).filter(k=>DY(k).sg===1).length),n=S.n||7,up=n<7&&last.every(x=>x>=n);$('#sbP').innerHTML=`<div class="ph"><h3>Your target</h3><button class="btn sm ghost" data-a="b">${S.b?`Usual day: ${S.b} g`:'Set your usual day'}</button></div><div class="num" style="font-size:44px">${wc}<span class="wkt"> of ${n} clean days this week</span></div><div class="stq" style="margin-top:14px;grid-template-columns:repeat(4,minmax(0,1fr))">${[4,5,6,7].map(x=>`<button data-n="${x}" class="${x===n?'on':''}" aria-pressed="${x===n}">${x===7?'Every day':x}</button>`).join('')}</div><p class="sub" style="margin:12px 0 0">${up?`Two weeks in a row at ${n}. Ready for ${n+1}?`:n<7?'Stepping up works too. Go one higher after two good weeks.':'All seven. If that keeps breaking, six you hold beats seven you drop.'}${A.length>4?` Last 30 days: ${ok} of ${A.length} clean.`:''}</p>`}
  const p=S.p;$('#siP').innerHTML=siE?`<div class="ph"><h3>One plan</h3></div><form style="display:grid;gap:12px"><label>When I feel<select class="in" id="siI">${SWY.map(([i,t])=>`<option value="${i}"${p&&p.i===i?' selected':''}>${t.toLowerCase()}</option>`).join('')}</select></label><label>and want something sweet, I will<input class="in" id="siT" maxlength="90" required autocomplete="off" value="${esc(p?p.t:'')}" placeholder="have yogurt with cinnamon"></label><div class="row"><button type="button" class="btn" data-a="x">Cancel</button><button class="btn pri">Save</button></div></form>`:p?`<div class="ph"><h3>Your plan</h3><button class="btn sm ghost" data-a="e">Change</button></div><p style="font:500 21px/1.35 var(--big);letter-spacing:-.04em;margin:0">${`When it is “${(SWY.find(x=>x[0]===p.i)||['',''])[1].toLowerCase()}”, I will ${esc(p.t)}.`}</p><p class="sub" style="margin:12px 0 0">It comes up when a craving starts, and 20 minutes before your usual hour.</p>`:`<div class="ph"><h3>One plan</h3></div><p class="sub" style="margin:0 0 14px">Decide now what you do when it hits. <a href="https://www.socmot.uni-konstanz.de/sites/default/files/Gollwitzer_Oettingen_11_Planning_Goal_Striving.pdf" target="_blank" rel="noopener" style="color:inherit">If-then plans helped people reach goals</a> across 94 studies. Make one, not five.</p><button class="btn pri" data-a="e">Make my plan</button>`;
  const C=cvL(60),H=Array(24).fill(0);for(const x of C)H[Math.floor(x.m/60)%24]++;const mx=Math.max(1,...H),sh=S.h??S.hm;$('#hrC').setAttribute('aria-label',`${C.length} cravings by hour`);$('#hrC').innerHTML=Array.from({length:24},(_,i)=>(i+6)%24).map(i=>`<i style="${H[i]?`height:${H[i]/mx*100}%;background:${COL.coral}`:''}" title="${fmtT(i*60)}: ${H[i]}"></i>`).join('');
  const top=(f,L)=>{const o={};for(const x of C)for(const v of[].concat(x[f]||[]))o[v]=(o[v]||0)+1;return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([i,n])=>`${(L.find(x=>x[0]===i)||[i,swN(i)])[1]} (${n})`).join(', ')},ps=C.filter(x=>x.r==='pass'),B={};for(const x of C)if(x.s){B[x.s]=B[x.s]||[0,0];B[x.s][1]++;if(x.r==='pass')B[x.s][0]++}const best=Object.entries(B).filter(x=>x[1][1]>2).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1])[0];
  $('#hrT').innerHTML=C.length?`<div>Passed without sugar<span>${ps.length} of ${C.length}</span></div>${top('w',SWY)?`<div>Usually<span>${top('w',SWY)}</span></div>`:''}${best?`<div>Works best for you<span>${esc(swN(best[0]))}, ${best[1][0]} of ${best[1][1]}</span></div>`:''}<div>Heads-up before it<span>${sh!=null?`${fmtT(((sh-20)%1440+1440)%1440)}`:'after four cravings'} <button class="btn sm ghost" data-hr>${sh!=null?'Change':'Set it'}</button></span></div>`:'<div class="sub">Open the wave each time you want something sweet. After four, this shows your hour and your trigger, and I warn you before it.</div>'+'<button class="btn" data-hr style="justify-self:start">I know my hour</button>';
  const D=lastK(84).reverse();$('#sgA').textContent=`${a} clean in all`;$('#sgC').innerHTML=D.map((k,i)=>{const c=(DY(k).sg===1?'c':DY(k).sg===2?'h':'')+(k===tK()?' t':'');return i>=70?`<button data-k="${k}" class="${c}" aria-label="${esc(fmtDate(k))}, ${DY(k).sg===1?'clean':DY(k).sg===2?'had some':'no answer'}"></button>`:`<i class="${c}" title="${esc(fmtDate(k))}"></i>`}).join('');
}
let siE=false;
$('#sbP').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;plink(4);if(x.i!=null){sbV[+x.i]=(sbV[+x.i]+1)%6}else if(x.a==='b')sbV=BASEG.map(()=>0);else if(x.a==='z')sbV=BASEG.map(()=>0);else if(x.a==='s'){const g=sbV.reduce((q,n,i)=>q+n*BASEG[i][1],0);sbV=null;if(g){const s=snapshot(['cfg']);mutCfg(c=>{const t=Object.keys(days).filter(k=>days[k].sg).sort()[0]||tK();c.sug={...(c.sug||{}),b:g,t0:(c.sug||{}).t0||t}});cS.n=-1;toast('Now every clean day drops its cubes',s)}}else if(x.n){const s=snapshot(['cfg']);mutCfg(c=>{c.sug={...(c.sug||{}),n:+x.n}});toast(`${x.n==='7'?'Every day':x.n+' clean days a week'} it is`,s)}renderSug()});
$('#siP').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;siE=b.dataset.a==='e';renderSug();if(siE)$('#siT').focus()});
$('#siP').addEventListener('submit',e=>{e.preventDefault();const t=$('#siT').value.trim().replace(/^i will /i,'').replace(/\.$/,'');if(!t)return;const i=$('#siI').value,s=snapshot(['cfg']);siE=false;mutCfg(c=>{c.sug={...(c.sug||{}),p:{i,t}}});plink(8);renderSug();toast('That is the plan',s)});
$('#hrT').addEventListener('click',e=>{if(!e.target.closest('[data-hr]'))return;const h=SG().h??SG().hm;askText('When does it usually hit?','A time, like 10pm',h!=null?fmtT(h%1440):'',v=>{const p=parse('x at '+v.replace(/^at /,'')),m=p.start;if(m==null){toast('Write it like 10pm');return}mutCfg(c=>{c.sug={...(c.sug||{}),h:m<c.set.roll*60?m+1440:m}});renderSug();toast(`I will warn you at ${fmtT((m+1420)%1440)}`)})});
$('#sgC').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,s=snapshot(['d'+k]);mutDay(k,d=>{if(!d.sg)d.sg=1;else if(d.sg===1)d.sg=2;else{delete d.sg;delete d.sw;delete d.sy;delete d.sz}});plink(4);renderSug();renderWater();toast(`${fmtDate(k)}: ${DY(k).sg===1?'clean':DY(k).sg===2?'had some':'no answer'}`,s)});
/* learns the hour from the last three weeks; an hour set by hand always wins */
function sugLearn(){if(demo||SG().h!=null)return;const m=sweetHour(cvL(21).map(x=>x.m));if(m!=null&&Math.abs(m-(SG().hm??-999))>=30)mutCfg(c=>{c.sug={...(c.sug||{}),hm:Math.round(m/5)*5}})}

/* ----- does it count: a short list for what trips people up, then the food table ----- */
const DC=[[/\bjuice\b|عصير/,1,'Juice counts, even fresh','Free sugar by the WHO definition: about 21 g in a cup of orange juice.'],[/\b(fruit|apple|banana|orange|mango|grapes?|berr|strawberr|watermelon|guava)\b|فاكه|موز|تفاح|مانجو|برتقال/,0,'Whole fruit does not count','The sugar is inside the fruit, with its fibre. Juice is different: it counts.'],[/\bdates?\b|\braisins?\b|بلح|تمر/,0,'Dates do not count, but they are dense','Nothing is added to a plain date. Three or four are plenty when you are cutting.'],[/\bhoney\b|عسل/,1,'Honey counts','About 17 g in a tablespoon. The body treats it much like sugar.'],[/\bmilk\b(?!.*(choc|shake|condensed))|\blaban\b|لبن/,0,'Plain milk does not count','Its sugar is lactose. Flavoured milk does count.'],[/\byog/,0,'Plain yogurt does not count','Fruit and flavoured ones usually have sugar added. Check the label.'],[/\bketchup\b|كاتشب/,1,'Ketchup counts, a little','About 4 g in a tablespoon.'],[/\b(zero|diet|sweetener|stevia|sucralose|aspartame)\b|دايت|زيرو/,0,'Sweeteners do not count','No sugar in them. If they keep you wanting sweet things, that is worth noticing.'],[/\bprotein (bar|shake|powder)|\bwhey\b/,2,'Depends on the pack','Look for “added sugars” or “of which sugars”. Under 5 g a bar is low.'],[/\b(energy drink|soda|cola|pepsi|sprite|fanta|red bull)\b|كولا|بيبسي/,1,'Counts, and it is the biggest one','A can can hold up to 40 g. The zero version does not count.'],[/\b(gel|sports? drink|gatorade|powerade)\b/,2,'Around training it is fuel','During long, hard sessions it helps. On the sofa it is soda.'],[/\b(bread|rice|pasta|potato)|عيش|رز/,0,'Starch does not count','It is not added sugar. Some packed breads add a gram or two.'],[/\b(tea|coffee|nescafe)\b|شاي|قهوه/,2,'Only what you stir in','One teaspoon of sugar is 4 g. Two in three teas a day is 25 g.']];
$('#dcI').addEventListener('focus',()=>foods().catch(()=>{}));
$('#dcI').addEventListener('input',()=>{const v=$('#dcI').value.trim(),n=nrm(v),A=[];if(n.length>1){const h=DC.find(x=>x[0].test(n));if(h)A.push(`<div class="${h[1]===1?'y':h[1]?'':'n'}"><b>${h[2]}</b>${h[3]}</div>`);if(fT)for(const x of find(v,h?2:4).filter(x=>!x.miss)){const r=x.r,p=(r[9]||[]).find(p=>p[0]!=='ml'),g=p?p[1]:100,ad=x.tier>=2?r[13]||0:null,su=r[6]||0;A.push(`<div class="${ad?'y':ad===0?'n':''}"><b>${esc(r[0])}</b>${ad?`About ${G1(ad*g/100)} g added in ${p?`one ${esc(p[0])}`:'100 g'}.`:ad===0?'No added sugar in the usual recipe.':`${G1(su)} g sugar in 100 g. The table does not say how much of it is added.`}</div>`)}if(!A.length)A.push(`<div>${fT?'Not in the table. On a label, look for “added sugars”, syrup, glucose, dextrose or honey near the top.':'Loading the food table…'}</div>`)}$('#dcA').innerHTML=A.slice(0,4).join('')});

/* ----- a craving is a wave: watch it for ten minutes, then decide ----- */
let cv=null;const cvLeft=()=>Math.max(0,cv.at+6e5-Date.now());
function cvOpen(){const d=DY(tK()),on=d.cv&&Date.now()-d.cv<6e5&&(d.cvs||[]).find(x=>!x.r);if(on)cv={id:on.id,at:d.cv,w:on.w||[],s:on.s||null,k:tK()};else{cv={id:uid(),at:Date.now(),w:[],s:null,k:tK()};mutDay(cv.k,d=>{d.cv=cv.at;d.cn=(d.cn||0)+1;d.cvs=[...(d.cvs||[]).filter(x=>x.r),{id:cv.id,m:Math.round(logM())}]})}cvDraw();if(!$('#cvD').open)$('#cvD').showModal();clearInterval(sgT);sgT=setInterval(()=>{if(!cv)return clearInterval(sgT);const e=$('#cvT');if(e){const l=cvLeft();e.textContent=l?`${Math.floor(l/6e4)}:${pad(Math.floor(l/1e3)%60)}`:'Done';if(!l&&!cv.dn){cv.dn=1;plink(9);buzz([30,60,30]);cvDraw()}}},500)}
const cvSet=f=>mutDay(cv.k,d=>{const x=(d.cvs||[]).find(x=>x.id===cv.id);if(x)f(x,d)});
function cvDraw(){const l=cvLeft(),p=SG().p,m=p&&(!cv.w.length||cv.w.includes(p.i)),hg=cv.w.includes('hungry');
  $('#cvI').innerHTML=`<div class="row" style="justify-content:space-between"><div class="num" id="cvT" role="timer">${l?`${Math.floor(l/6e4)}:${pad(Math.floor(l/1e3)%60)}`:'Done'}</div><button class="btn sm ghost" data-c="x">Hide</button></div><h3>${l?hg?'If you are hungry, eat':'You do not have to decide yet':'Ten minutes. How is it now?'}</h3><p>${hg?'A real meal with protein is the answer to hunger, not waiting.':l?'Let it rise and fall. Pick one thing to do meanwhile.':'Whatever you choose, log it. That is how I learn your hour.'}</p>${m&&l?`<p style="padding:12px 16px;border-radius:18px;background:rgba(255,255,255,.12);font-weight:600">Your plan: ${esc(p.t)}.</p>`:''}<p style="margin-top:18px;font-weight:600">What is going on?</p><div class="lgc" style="--c:${COL.coral};margin:10px 0 0">${SWY.map(([i,t])=>`<button data-w="${i}" class="${cv.w.includes(i)?'on':''}" aria-pressed="${cv.w.includes(i)}">${t}</button>`).join('')}</div><p style="margin-top:18px;font-weight:600">Meanwhile</p><div class="lgc" style="--c:${COL.mint};margin:10px 0 0">${[...SWAPS,...(SG().sp||[]).map(t=>[t,t])].map(([i,t])=>`<button data-p="${esc(i)}" class="${cv.s===i?'on':''}" aria-pressed="${cv.s===i}">${esc(t)}</button>`).join('')}<button data-c="own">+ My own</button></div><div class="cvF"><button class="btn pri" data-c="pass">It passed</button><button class="btn" data-c="had">I had something</button></div>`}
$('#cvI').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cv)return;const x=b.dataset;plink(4);
  if(x.w){const i=cv.w.indexOf(x.w);i<0?cv.w.push(x.w):cv.w.splice(i,1);cvSet(q=>{q.w=[...cv.w]});const y=$('#cvI').scrollTop;cvDraw();$('#cvI').scrollTop=y}
  else if(x.p){const was=cv.s;cv.s=was===x.p?null:x.p;cvSet(q=>{q.s=cv.s});if(cv.s==='w'&&!cv.wt){cv.wt=1;addWater(250,tK())}const y=$('#cvI').scrollTop;cvDraw();$('#cvI').scrollTop=y}
  else if(x.c==='x')cvClose();else if(x.c==='own'){cvClose(true);askText('What helps you?','It joins the list','',v=>{mutCfg(c=>{const S=c.sug={...(c.sug||{})};S.sp=[...new Set([...(S.sp||[]),v.slice(0,40)])].slice(-6)});cvOpen()})}
  else if(x.c==='pass'||x.c==='had'){const k=cv.k,h=x.c==='had';cvSet((q,d)=>{q.r=h?'had':'pass';delete d.cv;if(h){d.sg=2;d.sy=[...new Set([...(d.sy||[]),...cv.w])]}});const n=cvL(60),ps=n.filter(q=>q.r==='pass').length;cvClose();if(h){sgAsk=k;if(view!=='sugar')go('sugar');renderSug();$('#suT').scrollIntoView({block:'center'});toast('Logged. What was it?')}else{elBurst($('#fab'),[COL.sky,COL.mint,COL.ink],60);plink(10);renderSug();toast(`Passed. That is ${ps} of your last ${n.length}`)}renderNext()}});
function cvClose(){clearInterval(sgT);cv=null;$('#cvD').close()}
$('#cvD').addEventListener('close',()=>{if($('#cvD').open)return;clearInterval(sgT);cv=null});
$('#cbB').addEventListener('click',()=>{sbV=BASEG.map(()=>0);renderSug();$('#sbP').scrollIntoView({block:'center',behavior:RM?'auto':'smooth'})});
$('#cvB').addEventListener('click',()=>{buzz(12);cvOpen()});
scene($('#cWave'),(s,dt)=>{if(!cv)return;const{c,w,h}=s,u=clamp((Date.now()-cv.at)/6e5,0,1),e=Math.sin(Math.min(1,u*1.15+.12)*Math.PI),t=T;let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,mixC('#12305e','#3a2450',e));g.addColorStop(1,'#0b1636');c.fillStyle=g;c.fillRect(0,0,w,h);
  for(const[q,a,col]of[[.0,.3,'rgba(108,197,255,.20)'],[1.4,.5,'rgba(108,197,255,.26)'],[2.7,.8,'rgba(70,140,230,.42)']]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+12;x+=12){const y=h*(.86-e*.42*(.6+a*.4))+Math.sin(x*.009+t*(.5+a*.4)+q)*(10+e*26)+Math.sin(x*.021-t*.7+q)*(4+e*9);c.lineTo(x,y)}c.lineTo(w,h);c.fill()}});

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
  const t=e.target.closest('.hb');if(t){const id=t.dataset.id,on=!DY(tK()).h[id],r=t.getBoundingClientRect(),x=e.clientX||r.left+30,y=e.clientY||r.top+r.height/2;t.style.setProperty('--x',x-r.left+'px');t.style.setProperty('--y',y-r.top+'px');mutDay(tK(),d=>{if(d.h[id]){delete d.h[id];if(habAuto(cfg.habits.find(h=>h.id===id),tK()))(d.hx=d.hx||{})[id]=1}else d.h[id]=1});const n=cfg.habits.filter(h=>DY(tK()).h[h.id]).length;if(on){burst(x,y,[COL.mint,COL.ink],16);plink(n*2);buzz(18);if(n===cfg.habits.length)setTimeout(()=>{elBurst($('#habCard'),Object.values(COL),80);plink(10)},350)}renderHabits();dayChanged();return}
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


/* ---------- supplements ---------- */
const NIH='https://ods.od.nih.gov/factsheets/',SLV={strong:['Worth it',COL.mint],low:['Only if you are low',COL.sun],maybe:['Maybe',COL.sky],skip:['Save your money','#c3cbe6']};
const SUPS=[
 {id:'creatine',n:'Creatine',d:'5 g',c:'#f3f0ff',lv:'strong',what:'More strength, power and repeated sprints. One of the few with good evidence.',amt:'3 to 5 g every day, training or not. No loading phase needed, it only gets you there faster.',when:'Any time. Every day matters more than the hour.',care:'1 to 2 kg of water weight is normal. It can raise creatinine in a blood test, so tell your doctor you take it.',src:['ISSN position stand, 2017','https://pubmed.ncbi.nlm.nih.gov/28615996/']},
 {id:'protein',n:'Protein powder',d:'1 scoop',c:'#ffcf5c',lv:'maybe',what:'Food in a handy form. Only useful when your meals fall short.',amt:'Whatever closes the gap to your daily target.',when:'After training, or in the meal that has the least.',care:'It replaces nothing that a normal meal would not do.',src:['NIH, exercise and performance',NIH+'ExerciseAndAthleticPerformance-HealthProfessional/']},
 {id:'caffeine',n:'Caffeine',d:'1 coffee',c:'#c98a5b',lv:'maybe',what:'Helps in long, stop-and-go sports.',amt:'Studies use 2 to 6 mg per kg. Start at the low end, and stay under 400 mg a day from everything together.',when:'15 to 60 minutes before.',care:'Never pure caffeine powder. It costs sleep, and skip it if your heart races or you feel anxious.',src:['Caffeine and sleep, 2023 review','https://pubmed.ncbi.nlm.nih.gov/36870101/']},
 {id:'vitd',n:'Vitamin D',d:'1 capsule',c:'#ffb347',lv:'low',what:'Matters when your blood level is low. No extra benefit when it is fine.',amt:'600 IU a day is the normal need. Do not pass 4,000 IU a day unless a doctor says so.',when:'With a meal.',care:'Ask for a 25(OH)D blood test first. Too much raises calcium and harms the kidneys.',src:['NIH, vitamin D',NIH+'VitaminD-HealthProfessional/']},
 {id:'omega3',n:'Omega-3',d:'1 capsule',c:'#ffd98a',lv:'low',what:'Fills a gap if you hardly eat oily fish. Two portions a week cover most people.',amt:'Follow the label.',when:'With a meal.',care:'Ask first if you take blood thinners.',src:['NIH, omega-3',NIH+'Omega3FattyAcids-HealthProfessional/']},
 {id:'electro',n:'Electrolytes',d:'1 sachet',c:'#6cc5ff',lv:'maybe',what:'For long, sweaty sessions. For an ordinary hour, water and food are enough.',amt:'One serving during or after.',when:'Sessions over about 90 minutes, or hot halls.',care:'Avoid extra sodium if you have high blood pressure.',src:['IOC consensus, 2018','https://pubmed.ncbi.nlm.nih.gov/29540367/']},
 {id:'betaala',n:'Beta-alanine',d:'1 serving',c:'#ff9a7f',lv:'maybe',what:'A small edge in hard efforts of 30 seconds to 10 minutes. Results are mixed.',amt:'4 to 6 g a day, in portions of 2 g or less, for at least 2 to 4 weeks.',when:'With meals.',care:'Tingling skin for an hour or so is common and harmless.',src:['NIH, exercise and performance',NIH+'ExerciseAndAthleticPerformance-HealthProfessional/']},
 {id:'beet',n:'Beetroot juice',d:'500 ml',c:'#d6456b',lv:'maybe',what:'Can help endurance. Bigger effect in keen amateurs than in elite athletes.',amt:'About two cups.',when:'2.5 to 3 hours before a match.',care:'Turns urine pink. That is harmless.',src:['NIH, exercise and performance',NIH+'ExerciseAndAthleticPerformance-HealthProfessional/']},
 {id:'magn',n:'Magnesium',d:'1 capsule',c:'#b09bff',lv:'low',what:'Useful if your diet lacks it. The evidence for better sleep is weak.',amt:'No more than 350 mg a day from supplements.',when:'With food.',care:'Too much gives diarrhoea. Ask first with kidney trouble or antibiotics.',src:['NIH, magnesium',NIH+'Magnesium-HealthProfessional/']},
 {id:'iron',n:'Iron',d:'1 tablet',c:'#c9553f',lv:'low',what:'Only for a proven shortage.',amt:'What your doctor prescribes.',when:'As prescribed.',care:'Never without a blood test. Too much is harmful.',src:['NIH, iron',NIH+'Iron-HealthProfessional/']},
 {id:'bcaa',n:'BCAAs',lv:'skip',what:'Your protein already contains them.',src:['NIH, exercise and performance',NIH+'ExerciseAndAthleticPerformance-HealthProfessional/']},
 {id:'testo',n:'Testosterone boosters',lv:'skip',what:'Trials of tribulus found no effect on strength, muscle or hormones. DHEA, often sold with them, is banned in tested sport.',src:['NIH, exercise and performance',NIH+'ExerciseAndAthleticPerformance-HealthProfessional/']}
];
const MYS=()=>cfg.sup||[],supDef=id=>SUPS.find(x=>x.id===id)||{},supC=s=>supDef(s.k).c||PC[(s.n.length*3)%8],took=(k,id)=>!!(DY(k).sp||{})[id];
const supDue=(s,k)=>s.w!=='t'||trainOn(k).length>0||sess(k).length>0;
const supRun=id=>{let n=0,i=took(tK(),id)?0:1;for(;i<400;i++){if(!took(key(addD(today(),-i)),id))break;n++}return n};
let supB=[],supHit=[];
function takeSup(id,el){
  const k=tK(),on=!took(k,id),s=MYS().find(x=>x.id===id);if(!s)return;const s0=snapshot(['cfg','d'+k]);
  mutDay(k,d=>{d.sp=d.sp||{};if(on)d.sp[id]=Date.now();else delete d.sp[id]});if(s.left!=null)mutCfg(c=>{const x=c.sup.find(y=>y.id===id);x.left=clamp(x.left+(on?-1:1),0,x.of||999)});
  if(on){for(let i=0;i<46;i++)supB.push({id,t:-i*.014,vx:(Math.random()-.5)*70,vy:-190-Math.random()*150,x:0,y:0,r:1.4+Math.random()*2.4});if(el)elBurst(el,[supC(s),COL.mint],22);plink(8);buzz(18);toast(`${s.n} taken${supRun(id)>1?`, ${supRun(id)} days in a row`:''}`,s0)}renderSup();
}
/* tubs of powder: the level is what is left, a green lid means taken today */
scene($('#cSup'),(s,dt)=>{
  const{c,w,h}=s,L=MYS().slice(0,5),n=Math.max(1,L.length),gap=14,jw=Math.min(118,(w-44-gap*(n-1))/n),jh=Math.min(190,h-126),x0=(w-(jw*n+gap*(n-1)))/2,by=h-28;supHit=[];
  c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.roundRect(20,by+3,w-40,8,4);c.fill();
  if(!L.length){c.save();c.globalAlpha=.5}
  (L.length?L:[{id:'_',n:'',k:'creatine',left:null}]).forEach((q,i)=>{
    const x=x0+i*(jw+gap),y=by-jh,col=supC(q),on=took(tK(),q.id),f=q.left!=null&&q.of?clamp(q.left/q.of,0,1):.72,r=18,ny=y+26;supHit.push({x,y:y-10,w:jw,h:jh+20,id:q.id});
    const body=()=>{c.beginPath();c.moveTo(x+10,ny);c.lineTo(x+jw-10,ny);c.quadraticCurveTo(x+jw,ny+4,x+jw,ny+22);c.lineTo(x+jw,by-r);c.quadraticCurveTo(x+jw,by,x+jw-r,by);c.lineTo(x+r,by);c.quadraticCurveTo(x,by,x,by-r);c.lineTo(x,ny+22);c.quadraticCurveTo(x,ny+4,x+10,ny);c.closePath()};
    c.save();body();c.clip();const top=by-(by-ny-16)*f,a=RM?0:Math.sin(T*.7+i)*2.2,g=c.createLinearGradient(x,0,x+jw,0);g.addColorStop(0,col+'c0');g.addColorStop(.3,col);g.addColorStop(1,col+'90');c.fillStyle=g;c.beginPath();c.moveTo(x,by);c.lineTo(x,top+a);for(let u=0;u<=1.001;u+=.1)c.lineTo(x+u*jw,top+Math.sin(u*7+i*2)*2.4+a*(1-2*u));c.lineTo(x+jw,by);c.fill();
    c.fillStyle='rgba(255,255,255,.5)';for(let p=0;p<16;p++){const px=x+((p*37+i*13)%97)/97*jw,py=top+8+((p*53)%89)/89*(by-top-8);c.fillRect(px,py,1.6,1.6)}c.restore();
    body();const gl=c.createLinearGradient(x,0,x+jw,0);gl.addColorStop(0,'rgba(255,255,255,.34)');gl.addColorStop(.16,'rgba(255,255,255,.05)');gl.addColorStop(.85,'rgba(255,255,255,.03)');gl.addColorStop(1,'rgba(255,255,255,.24)');c.fillStyle=gl;c.fill();c.strokeStyle='rgba(255,255,255,.62)';c.lineWidth=1.8;c.stroke();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x+11,ny+32);c.lineTo(x+11,ny+32+(by-ny)*.34);c.stroke();
    c.save();if(on){c.shadowColor=COL.mint;c.shadowBlur=22}const lg=c.createLinearGradient(0,y,0,y+22);lg.addColorStop(0,on?'#c8ffe8':'rgba(255,255,255,.75)');lg.addColorStop(1,on?COL.mint:'rgba(255,255,255,.3)');c.fillStyle=lg;c.beginPath();c.roundRect(x+5,y+2,jw-10,22,8);c.fill();c.restore();if(on){c.strokeStyle='#0b2a20';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(x+jw/2-7,y+13);c.lineTo(x+jw/2-2,y+18);c.lineTo(x+jw/2+7,y+8);c.stroke()}
    if(q.n){const lh=42,ly=by-lh-22;c.fillStyle='rgba(12,16,36,.72)';c.beginPath();c.roundRect(x+7,ly,jw-14,lh,10);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';let fs=15;c.font=`700 ${fs}px Onest`;while(fs>10&&c.measureText(q.n).width>jw-22){fs--;c.font=`700 ${fs}px Onest`}c.fillText(cutT(q.n,14),x+jw/2,ly+14);c.fillStyle='#d0d5e4';c.font='600 12px Onest';c.fillText(q.left!=null?`${q.left} left`:cutT(q.d||'',12),x+jw/2,ly+30);c.textAlign='left'}
    for(const p of supB)if(p.id===q.id&&p.t>0){c.globalAlpha=clamp(1-p.t/1.3,0,1);c.fillStyle=col;c.beginPath();c.arc(x+jw/2+p.x,y+6+p.y,p.r,0,7);c.fill();c.globalAlpha=1}
  });if(!L.length)c.restore();
  supB=supB.filter(p=>(p.t+=dt)<1.3);for(const p of supB)if(p.t>0){p.vy+=430*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
});
$('#cSup').addEventListener('click',e=>{const r=$('#cSup').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,b=supHit.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(!b)return;b.id==='_'?supDlg():takeSup(b.id)});
/* the advice looks at your own numbers */
function supAdvice(a){
  if(a.id==='protein'){const P=pick(14,k=>(DY(k).protein||0)>0&&k!==tK()?DY(k).protein:null);if(P.length<4)return'Log protein for a few days and this tells you if you need it.';const v=Math.round(mean(P)),t=cfg.set.protein;return v<t*.75?[`You average ${v} of ${t} g. A scoop a day would close much of the gap.`,'strong']:v<t*.95?[`You average ${v} of ${t} g. One more portion of food covers it, or a scoop on busy days.`,'maybe']:[`You average ${v} of ${t} g from food. You do not need it.`,'skip']}
  if(a.id==='caffeine'){const N=pick(14,k=>wd(k).s&&wd(k).s.b!=null?wd(k).s:null).map(x=>x.v);if(N.length<5)return'';const B=N.map(s=>s.b).sort((x,y)=>x-y),b=B[Math.floor(B.length/2)],q=m=>fmtT(((Math.round(m/15)*15)%1440+1440)%1440);return`You fall asleep around ${q(b)}. To protect that, last coffee by ${q(b-528)} and last pre-workout by ${q(b-792)}. Later sessions go without.`}
  if(a.id==='electro'){const L=workN(30).filter(o=>wType(o.n)&&o.m>=90).length;return L?`${L} session${L>1?'s':''} over 90 minutes in the last month. Use it for those.`:'None of your last sessions passed 90 minutes, so water is enough.'}
  if(a.id==='betaala'){const z=workN(30).reduce((s,o)=>s+(o.z?(o.z[4]||0)+(o.z[5]||0):0),0);return z>=60?`You spend real time in the hardest zones, ${z} minutes last month. It could help a little.`:''}
  if(a.id==='creatine')return'Handball and gym are exactly what it is for.';return'';
}
function renderSup(){
  const M=MYS(),k=tK(),D=M.filter(s=>supDue(s,k)),done=D.filter(s=>took(k,s.id)).length;
  $('#suT').textContent=!M.length?'Your shelf':D.length&&done===D.length?'All taken today':`${done} of ${D.length} taken today`;
  $('#suL').innerHTML=M.map(s=>{const on=took(k,s.id),n=supRun(s.id);return`<div class="sur" style="--c:${supC(s)}"><b>${esc(s.n)}</b><span>${[s.d&&esc(s.d),s.m!=null&&fmtT(s.m),s.w==='t'&&'training days',n>1&&`${n} days in a row`,s.left!=null&&(s.left<=7?`only ${s.left} servings left`:`${s.left} left`)].filter(Boolean).join(', ')}</span><button class="btn sm${on?' on':' pri'}" data-tk="${esc(s.id)}" aria-pressed="${on}">${on?'Taken':'Take it'}</button><button class="btn sm ghost" data-ed="${esc(s.id)}">Edit</button><div class="sg" role="img" aria-label="Last 28 days">${lastK(28).reverse().map(q=>`<i class="${took(q,s.id)?'on':''}" title="${esc(fmtDate(q))}"></i>`).join('')}</div></div>`}).join('')||`<h3 style="font:500 23px/1.2 var(--big);letter-spacing:-.045em">What do you take?</h3><p class="sub" style="margin:8px 0 14px;font-size:15px">Add it once. It asks you every day until you tick it.</p><div class="lgc" style="--c:${COL.mint}">${SUPS.filter(a=>a.lv!=='skip').slice(0,6).map(a=>`<button data-q="${a.id}">${a.n}</button>`).join('')}<button data-q="">Something else</button></div>`;
  const op=[...document.querySelectorAll('#suR details[open]')].map(e=>e.dataset.s);
  const R=SUPS.filter(a=>!M.some(s=>s.k===a.id)&&!(cfg.supX||[]).includes(a.id)).map(a=>{const v=supAdvice(a);return{...a,tip:Array.isArray(v)?v[0]:v,lv:Array.isArray(v)?v[1]:a.lv}}).sort((a,b)=>Object.keys(SLV).indexOf(a.lv)-Object.keys(SLV).indexOf(b.lv));
  $('#suR').innerHTML=R.map(a=>`<details data-s="${a.id}" style="--c:${SLV[a.lv][1]}"${op.includes(a.id)?' open':''}><summary><em>${SLV[a.lv][0]}</em><b>${a.n}</b><span>${a.tip?esc(a.tip):a.what}</span></summary><dl>${a.tip?`<div><dt>What it does</dt><dd>${a.what}</dd></div>`:''}${a.amt?`<div><dt>Usual amount</dt><dd>${a.amt}</dd></div><div><dt>When</dt><dd>${a.when}</dd></div><div><dt>Watch out</dt><dd>${a.care}</dd></div>`:''}<div><dt>Source</dt><dd><a href="${a.src[1]}" target="_blank" rel="noopener">${a.src[0]}</a></dd></div></dl><div class="row">${a.amt?`<button class="btn sm" data-q="${a.id}">I take this</button>`:''}<button class="btn sm ghost" data-hide="${a.id}">Hide</button></div></details>`).join('')||'<div class="empty">Nothing else to suggest.</div>';
  const el=$('#supT');el.classList.toggle('hide',!M.length?!!cfg.supNo:!D.length);
  el.innerHTML=!M.length?`<b>Do you take any supplements?</b><button class="pill" data-q="creatine">Creatine</button><button class="pill" data-go="1">Others</button><button class="btn sm ghost" data-no="1">None</button>`:`<b>${done===D.length?'Supplements done':'Supplements'}</b>${D.map(s=>`<button class="pill${took(k,s.id)?' on':''}" data-tk="${esc(s.id)}" aria-pressed="${took(k,s.id)}"><i></i>${esc(s.n)}</button>`).join('')}`;
}
let supE=null;
document.body.insertAdjacentHTML('beforeend',`<dialog id="suD"><form method="dialog" id="suF"><h3 id="suH">Add a supplement</h3><label>Name<input class="in" id="suN" maxlength="40" required autocomplete="off"></label><div class="two"><label>Amount<input class="in" id="suQ" maxlength="24" autocomplete="off" placeholder="5 g"></label><label>Ask me at<input class="in" type="time" id="suM" required></label></div><label>When<select class="in" id="suW"><option value="d">Every day</option><option value="t">Training days only</option></select></label><div class="two"><label>Servings left<input class="in" type="number" id="suO" min="0" max="999" inputmode="numeric" placeholder="Optional"></label><label>In a full pack<input class="in" type="number" id="suP" min="1" max="999" inputmode="numeric" placeholder="Optional"></label></div><div class="sub">With servings filled in, it warns you a week before you run out.</div><div class="dfoot"><button type="button" class="btn sm ghost" id="suX">Remove</button><button type="button" class="btn" id="suC">Cancel</button><button class="btn pri">Save</button></div></form></dialog>`);
function supDlg(s,k){supE=s||null;const a=supDef(k||(s&&s.k));$('#suH').textContent=s?s.n:'Add a supplement';$('#suF').dataset.k=k||(s&&s.k)||'';$('#suN').value=s?s.n:a.n||'';$('#suQ').value=s?s.d||'':a.d||'';const m=s&&s.m!=null?s.m:(NP().ask+30)%1440;$('#suM').value=`${pad(Math.floor(m/60))}:${pad(m%60)}`;$('#suW').value=s?s.w||'d':['caffeine','electro','beet'].includes(k)?'t':'d';$('#suO').value=s&&s.left!=null?s.left:'';$('#suP').value=s&&s.of||'';$('#suX').classList.toggle('hide',!s);$('#suD').showModal()}
$('#suC').addEventListener('click',()=>$('#suD').close());$('#suA').addEventListener('click',()=>supDlg());
$('#suX').addEventListener('click',()=>{const s=snapshot(['cfg']),id=supE.id;mutCfg(c=>{c.sup=c.sup.filter(x=>x.id!==id)});$('#suD').close();renderSup();toast('Removed',s)});
$('#suF').addEventListener('submit',e=>{e.preventDefault();const n=$('#suN').value.trim(),m=hm('T'+$('#suM').value);if(!n||m==null)return;const num=q=>{const v=Math.round(+$(q).value);return $(q).value!==''&&isFinite(v)&&v>=0?v:null},left=num('#suO'),of=Math.max(num('#suP')||0,left||0)||null,o={n,d:$('#suQ').value.trim(),m,w:$('#suW').value,left,of,k:$('#suF').dataset.k||null},id=supE?supE.id:uid(),nw=!supE;mutCfg(c=>{c.sup=c.sup||[];const x=c.sup.find(y=>y.id===id);x?Object.assign(x,o):c.sup.push({id,...o})});$('#suD').close();plink(6);renderSup();toast(nw?`${n} is on your shelf. It asks every day at ${fmtT(m)}`:'Saved')});
const supTap=e=>{const b=e.target.closest('[data-tk],[data-ed],[data-q],[data-hide],[data-no],[data-go]');if(!b)return;const d=b.dataset;
  if(d.tk)takeSup(d.tk,b);else if(d.ed)supDlg(MYS().find(s=>s.id===d.ed));else if(d.q!=null)supDlg(null,d.q);else if(d.hide){const s=snapshot(['cfg']);mutCfg(c=>{(c.supX=c.supX||[]).push(d.hide)});renderSup();toast('Hidden',s)}else if(d.no){const s=snapshot(['cfg']);mutCfg(c=>{c.supNo=1});renderSup();toast('Fine. They are under Body if you change your mind',s)}else if(d.go){go('body');setTimeout(()=>lifeGo('#cSup'),80)}};
for(const q of['#suL','#suR','#supT'])$(q).addEventListener('click',supTap);


/* ---------- food: what goes in, what is burned ----------
   d.food items hold absolute values: {id,n,g,q,k,p,c,f,fb,su,na,sf,ad,s,m,at}. s source: u USDA, e recipe estimate, l label, q typed in.
   m how the amount is known: w weighed or typed in grams, u counted pieces, g a guess. at = minutes since the day began */
const NV=['k','p','c','f','fb','su','na','sf','ad'],foodOf=d=>Array.isArray(d&&d.food)?d.food:[],foodP=d=>Math.round(foodOf(d).reduce((a,x)=>a+(+x.p||0),0));
const NF=x=>Math.round(x).toLocaleString('en'),G1=x=>x>=100?NF(x):String(Math.round(x*10)/10),fSum=L=>{const o={};for(const v of NV)o[v]=0;for(const x of L)for(const v of NV)o[v]+=+x[v]||0;return o};
/* protein plates from the Today bar count as food too, 4 kcal a gram */
const dayFood=k=>{const d=DY(k),o=fSum(foodOf(d)),pl=Math.max(0,(d.protein||0)-foodP(d));o.p+=pl;o.k+=pl*4;o.pl=pl;o.n=foodOf(d).length;return o};
const FD=()=>cfg.fd||null,isF=()=>!!FD();
let fdK=null;const fK=()=>fdK&&fdK<=tK()?fdK:tK();

/* ----- the body and what it burns ----- */
const kgAt=k=>{let b=null;for(const q in days)if(days[q].w>0&&q<=k&&(!b||q>b))b=q;if(b)return days[b].w;for(const q in days)if(days[q].w>0&&(!b||q<b))b=q;return b?days[b].w:(FD()&&FD().w)||(W.b&&W.b.w)||null};
const cmNow=()=>(FD()&&FD().h)||(W.b&&W.b.h)||null,ageNow=()=>cfg.birth?Math.floor((today()-pk(cfg.birth))/31557600000):(FD()&&FD().a)||null;
const bmrOf=kg=>{const h=cmNow(),a=ageNow();return kg&&h&&a!=null?10*kg+6.25*h-5*a+(cfg.set.sex==='f'?-161:5):null};
const METS={gym:[60,5],handball:[90,8],cardio:[45,7],other:[60,5]};
function burn(k){/* kcal of one day: WHOOP when it was worn, a formula when not */
  const kg=kgAt(k),b=bmrOf(kg),kj=wd(k).kj,now=k===tK();
  if(kj>0&&(now||!b||kj/4.184>=b*.95))return{v:kj/4.184,w:1};if(!b)return null;
  const tr=(DY(k).train||[]).filter(x=>x!=='rest').reduce((a,x)=>{const m=METS[x]||METS.other;return a+m[0]/60*(m[1]-1)*kg},0);return{v:b*1.35*(now?clamp((logM()-cfg.set.roll*60)/1440,.02,1):1)+tr,w:0};
}
const fullDay=k=>{const d=DY(k);if(d.fc===0||k>=tK())return false;const o=dayFood(k);if(!o.n)return false;if(d.fc===1)return true;const b=burn(k);return o.k>=(b?b.v*.55:1200)};
/* the scale settles it: what you ate minus what the scale did is what you burned. Blended with WHOOP by how sure each is */
let trC=null;
function truth(){
  const t=tK(),sig=JSON.stringify([t,cfg.fd,W.t,Object.keys(days).sort().slice(-30).map(k=>[days[k].t,days[k].w])]);if(trC&&trC.sig===sig)return trC;
  const t0=FD()&&FD().t0?key(addD(pk(FD().t0),7)):'',K=Array.from({length:28},(_,i)=>key(addD(today(),-1-i))).filter(k=>k>=t0),F=K.filter(fullDay),ws=[...K,t].filter(k=>days[k]&&days[k].w>0).map(k=>[daysBetween(pk(k),today()),days[k].w]),B=K.map(burn).filter(Boolean),raw=B.length?mean(B.map(b=>b.v)):null,o={sig,f:1,n:F.length,w:ws.length,ok:false,raw,whoop:B.filter(b=>b.w).length>B.length/2,early:!!FD()&&K.length<10};
  if(F.length>=10&&F.length>=K.length*.6&&ws.length>=5&&raw){
    const x=ws.map(p=>-p[0]),y=ws.map(p=>p[1]),mx=mean(x),my=mean(y),sx=x.reduce((a,v)=>a+(v-mx)**2,0),sl=x.reduce((a,v,i)=>a+(v-mx)*(y[i]-my),0)/sx,rs=Math.sqrt(y.reduce((a,v,i)=>a+(v-my-sl*(x[i]-mx))**2,0)/Math.max(1,x.length-2)),se=Math.max(.6,rs)/Math.sqrt(sx)*7700,I=F.map(k=>dayFood(k).k),mi=mean(I),sdI=Math.sqrt(mean(I.map(v=>(v-mi)**2)))/Math.sqrt(I.length);
    const real=mi-sl*7700,s1=Math.hypot(se,sdI,mi*.06),s0=raw*(o.whoop?.13:.15);
    if(s1<700&&Math.max(...x)-Math.min(...x)>=12){const w1=1/s1**2,w0=1/s0**2;o.f=clamp((real*w1+raw*w0)/(w1+w0)/raw,.75,1.25);o.sd=Math.sqrt(1/(w1+w0));o.real=real;o.slope=sl*7;o.eat=mi;o.ok=true}
  }
  if(!o.sd)o.sd=raw?raw*.15:null;return trC=o;
}
const burnT=k=>{const b=burn(k);return b?b.v*truth().f:null};
const burnDay=()=>{const B=[];for(let i=1;i<=14;i++){const b=burnT(key(addD(today(),-i)));if(b)B.push(b)}return B.length?mean(B):null};
const burnEnd=()=>{const k=tK(),so=burnT(k),b=bmrOf(kgAt(k));if(so==null||!b)return null;const from=wd(k).kj&&W.at?Math.min(logM(),(()=>{const d=new Date(W.at),m=d.getHours()*60+d.getMinutes();return m<cfg.set.roll*60?m+1440:m})()):logM();return so+Math.max(0,wDay()[1]-from)/1440*b*1.35*truth().f};
function target(){
  const f=FD();if(!f)return null;const kg=kgAt(tK()),b=bmrOf(kg),B=burnDay()||(b?b*1.55:null);if(!kg||!B)return null;
  const step=(+f.r||0)/100*kg*7700/7,want=f.g==='cut'?B-step:f.g==='gain'?B+step:B,low=Math.max(cfg.set.sex==='f'?1200:1500,b||0),k=Math.round((f.k||Math.max(want,low))/10)*10,p=cfg.set.protein;
  let ft=Math.max(.8*kg,k*.25/9);if(p*4+ft*9>k*.92)ft=Math.max(.5*kg,(k*.92-p*4)/9);return{k,p,f:Math.round(ft),c:Math.max(0,Math.round((k-p*4-ft*9)/4)),fb:Math.round(k/1000*14),B,kg,b,floor:!f.k&&want<low,step:f.k?B-k:f.g==='gain'?-step:f.g==='cut'?B-k:0};
}

/* ----- the food table: names you say first, then all of USDA ----- */
let fT=null,fTp=null;
const nrm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\.(?!\d)/g,' ').replace(/[^\p{L}\p{N}%.]+/gu,' ').trim();
const stm=w=>w.length>3&&/ies$/.test(w)?w.slice(0,-3)+'y':w.length>4&&/oes$/.test(w)?w.slice(0,-2):w.length>3&&/[^s]s$/.test(w)?w.slice(0,-1):w,tok=s=>nrm(s).split(' ').filter(Boolean).map(stm);
const fRow=(r,tier,i)=>{const a=tok(r[0]);return{r,tier,i,a,kw:[...(r[11]?tok(r[11]):[]),...(r[12]?tok(r[12].replace(/\//g,' ')):[])],al:r[12]?r[12].split('/').map(x=>tok(x).join(' ')):[]}};
function foods(){return fTp=fTp||(async()=>{const e=$('#foodsJ'),j=e?JSON.parse(e.textContent):await(await fetch('foods.json')).json();fT=[...j.c.map((r,i)=>fRow(r,2,i)),...j.d.map((r,i)=>fRow([...r,'u','','',0],0,i))];return fT})().catch(e=>{fTp=null;throw e})}
const mine=()=>(cfg.fc||[]).map((x,i)=>fRow([x.n,...x.v.slice(0,8),x.q||[],x.s||'l',x.b||'',tok(x.n).join(' '),x.v[8]||0,x.id],3,i));
function find(q,n=8){
  const Q=tok(q).filter(w=>!['of','the','a','some','my','with','من'].includes(w));if(!Q.length||!fT)return[];const jq=Q.join(' '),out=[];
  for(const x of[...mine(),...fT]){let s=0,m=0;for(const w of Q){if(x.a.includes(w))s+=10;else if(x.kw.includes(w))s+=9;else if(w.length>1&&(x.a.some(t=>t.startsWith(w))||x.kw.some(t=>t.startsWith(w))))s+=6;else m++}if(m>Q.length/2||m===Q.length)continue;
    out.push([x,(x.al.includes(jq)?90:0)+s/Q.length*10+x.tier*18-m*45-Math.min(14,Math.max(0,x.a.length-Q.length)*1.4)+(x.a[0]===Q[0]?7:0),m])}
  out.sort((a,b)=>b[1]-a[1]||a[0].i-b[0].i);return out.slice(0,n).map(o=>({...o[0],miss:o[2]}));
}
const NW={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,half:.5,quarter:.25,'نص':.5,'نصف':.5,'ربع':.25,'واحد':1,'اتنين':2,'تلاته':3,'اربعه':4};
const UN=[[/^(g|gm|gr|grams?|جم|جرام|ج)$/,1],[/^(kg|kilos?|kgs|كيلو|كجم)$/,1000],[/^(ml|مل)$/,'ml'],[/^(l|litres?|liters?|لتر)$/,'l'],[/^(oz|ounces?)$/,28.35],[/^(lbs?|pounds?)$/,453.6],[/^(tbsps?|tablespoons?|spoons?|معلقه|ملعقه)$/,'tbsp',15],[/^(tsps?|teaspoons?)$/,'tsp',5],[/^(cups?|كوب|كوبايه)$/,'cup',240],[/^(glass|glasses)$/,'cup',240],[/^(slices?|شريحه|توست)$/,'slice',30],[/^(pieces?|pcs?|قطعه|حته)$/,'piece',0],[/^(plates?|طبق)$/,'plate',300],[/^(bowls?)$/,'bowl',300],[/^(box|boxes|علبه)$/,'box',400],[/^(cans?|tins?)$/,'can',120],[/^(scoops?|سكوب)$/,'scoop',30],[/^(handfuls?)$/,'handful',30],[/^(fingers?|صباع)$/,'finger',45],[/^(loaf|loaves|رغيف)$/,'loaf',110],[/^(skewers?|سيخ)$/,'skewer',90],[/^(fillets?)$/,'fillet',150],[/^(pots?)$/,'pot',105],[/^(bags?|كيس)$/,'bag',28],[/^(servings?|portions?)$/,'serving',0],[/^(large|big)$/,'large',0],[/^(medium)$/,'medium',0],[/^(small)$/,'small',0]];
function amount(txt){/* "200g rice", "2 eggs", "half a cup of oats", "rice 150 g" */
  let s=nrm(txt.replace(/½/g,' .5 ').replace(/¼/g,' .25 ').replace(/¾/g,' .75 ').replace(/(\d),(\d{3})\b/g,'$1$2').replace(/(\d),(\d)/g,'$1.$2')).replace(/(\d)\s*[x×]\s+/,'$1 ').replace(/(\d)([\p{L}])/gu,'$1 $2').replace(/\s+/g,' ').trim(),q=null,u=null;
  const unit=w=>UN.find(x=>x[0].test(w)),num=w=>/^\d*\.?\d+$/.test(w)?+w:NW[w]??null;let T=s.split(' ');
  if(T.length>1||num(T[0])==null){const n0=num(T[0]);if(n0!=null&&T.length>1){q=n0;T.shift();const n1=num(T[0]);if(n1!=null&&T.length>1){q=T[0]==='a'||T[0]==='an'?q:/^\d/.test(T[0])||NW[T[0]]>=1?q*n1:q+n1;T.shift()}const x=unit(T[0]);if(x&&T.length>1){u=x;T.shift()}}
    else{const x=unit(T[T.length-1]),n=num(T[T.length-(x?2:1)]);if(n!=null&&T.length>(x?2:1)&&/\d/.test(T[T.length-(x?2:1)])){q=n;u=x||null;T=T.slice(0,x?-2:-1)}}}
  if(T[0]==='of')T.shift();return{q,u,name:T.join(' ')};
}
const PQ=(q,n)=>/^[\d.]/.test(n)?(q===1?n:`${G1(q)} × ${n}`):`${G1(q)} ${q>1&&!/(s|,.*|[^a-z])$/.test(n)?n+'s':n}`;
function grams(a,r){/* how many grams that is for this food: [g, how sure, words] */
  const P=r[9]||[],por=w=>P.find(p=>new RegExp('\\b'+w).test(p[0])),q=a.q;if(q==null){const p=P.find(p=>p[0]!=='ml');return p?[p[1],'g',PQ(1,p[0])]:[100,'g','']}
  if(!a.u){if(q>=20)return[q,'w',''];if(q===.25){const p=por('quarter');if(p)return[p[1],'u',p[0]]}const p=P.find(p=>p[0]!=='ml');return p?[q*p[1],'u',PQ(q,p[0])]:[q*100,'g','']}
  const t=a.u[1];if(t===1000&&q===.25&&por('quarter')){const p=por('quarter');return[p[1],'u',p[0]]}if(typeof t==='number')return[q*t,'w',''];if(t==='ml'||t==='l'){const p=P.find(p=>p[0]==='ml'),ml=t==='l'?q*1000:q;return[ml*(p?p[1]:1),'w',`${G1(ml)} ml`]}
  const p=por(t);if(p)return[q*p[1],'u',PQ(q,p[0])];if(a.u[2])return[q*a.u[2],'g',`${G1(q)} ${t}`];const f=P.find(p=>p[0]!=='ml');return f?[q*f[1],'u',PQ(q,f[0])]:[q*100,'g','']}
const made=(r,g,m,q,at)=>{const o={id:uid(),n:r[0],g:Math.round(g*10)/10,...(q?{q}:{}),s:r[10],m,at};[r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8],r[13]||0].forEach((v,i)=>{o[NV[i]]=Math.round((+v||0)*g/100*10)/10});return o};
function parseFood(t){
  const out=[],parts=t.split(/[;\n+&،]|,(?!\d)|\s(?:and|plus|و)\s/i).map(x=>x.trim()).filter(Boolean),put=x=>{const a=amount(x);if(!a.name)return;out.push({t:x,a,L:find(a.name,9)})};
  for(const x of parts){const w=x.split(/\s(?:with|w\/|مع)\s/i),b=w.length>1&&find(amount(x).name,1)[0];if(w.length>1&&(!b||b.miss||b.tier<2))w.forEach(put);else put(x)}
  return out;
}

/* ----- logging ----- */
let fP=[],fPick={},fG={};
function putFood(items,msg,k=fK()){
  if(!items.length)return;const s=snapshot(['d'+k]),was=dayFood(k),ad=items.reduce((a,x)=>a+(x.ad||0),0),tg=target();
  mutDay(k,d=>{const pl=Math.max(0,(d.protein||0)-foodP(d));d.food=[...foodOf(d),...items].sort((a,b)=>a.at-b.at);d.protein=pl+foodP(d);if(ad>=5&&!d.sg&&k===tK()){d.sg=2;d.sw=['des']}});
  const o=dayFood(k);for(const x of items){const t=[['c',COL.sun,4],['p',COL.coral,4],['f',COL.lilac,9]];for(const[v,c,m]of t){const n=Math.min(9,Math.round((x[v]||0)*m/45));for(let i=0;i<n;i++)bwl.drop.push({x:(Math.random()-.5)*.8,y:-Math.random()*160,v:60+Math.random()*90,r:3+Math.random()*4,c})}}
  plink(clamp(Math.round(o.k/300),0,10),'triangle');buzz(14);if(was.p<cfg.set.protein&&o.p>=cfg.set.protein)setTimeout(()=>{elBurst($('#fdM'),[COL.coral,COL.sun],40);plink(10)},500);
  fdDirty();toast(ad>=5?`${msg}. About ${G1(ad)} g of it is added sugar`:msg,s);
}
const fdDirty=()=>{renderFood();renderProtein();renderToday();renderNums();renderYear();renderSug()};
const fAt=(k=fK())=>k===tK()?Math.round(logM()):Math.round((foodOf(DY(k)).slice(-1)[0]||{at:840}).at);
function drawParse(){
  const sug=$('#fdS'),box=$('#fdR'),t=$('#fdIn').value.trim();$('#fdC').classList.toggle('hide',!!t);if(!t){box.innerHTML=sug.innerHTML='';fP=[];fPick={};fG={};$('#fdOk').disabled=true;return}
  if(!fT){box.innerHTML='<div class="sub">Loading the food table…</div>';foods().then(drawParse,()=>{box.innerHTML='<div class="sub">The food table did not load. Check your connection and type again.</div>'});return}
  fP=parseFood(t).map(p=>{const pick=fPick[p.a.name],i=pick!=null?p.L.findIndex(x=>x.r[0]===pick):0,x=p.L[Math.max(0,i)];if(!x)return{...p,x:null};let[g,m,q]=grams(p.a,x.r);if(fG[p.t]!=null){g=fG[p.t];m='w';q=''}return{...p,x,g,m,q}});
  const act=document.activeElement;if(box.contains(act)&&act.dataset.g!=null){fP.forEach((p,i)=>{const e=box.querySelector(`[data-kc="${i}"]`);if(e&&p.x){e.innerHTML=kcOf(p);const r=e.closest('.fr'),o=r.querySelector('.nt');if(o)o.remove();r.insertAdjacentHTML('beforeend',ntOf(p))}});totP();return}
  box.innerHTML=fP.map((p,i)=>!p.x?`<div class="fr"><b>${esc(p.a.name)}</b><button class="ico" data-del="${i}" aria-label="Remove">×</button><div class="nt w">Not in the table. <button class="btn sm" data-lab="${esc(p.a.name)}">Add it from its label</button>${window.SITE&&SITE.find?` <button class="btn sm" data-off="${esc(p.a.name)}">Search packaged foods</button>`:''}</div></div>`
    :`<div class="fr"><select class="in" data-p="${i}" aria-label="Which food">${p.L.map(x=>`<option${x===p.x?' selected':''}>${esc(x.r[0])}</option>`).join('')}</select><div class="gm"><input class="in" type="number" inputmode="decimal" min="1" max="5000" step="any" data-g="${i}" value="${Math.round(p.g*10)/10}" aria-label="Grams"><i>g</i></div><div class="kc" data-kc="${i}">${kcOf(p)}</div><button class="ico" data-del="${i}" aria-label="Remove">×</button>${ntOf(p)}</div>`).join('');
  const l=fP[fP.length-1];sug.innerHTML=l&&l.x&&l.a.q==null&&l.L.length>1?l.L.slice(0,6).map(x=>`<button data-s="${esc(x.r[0])}"><b style="font-weight:600">${esc(x.r[0])}</b><span>${x.r[1]} kcal, ${G1(x.r[2])} g P</span></button>`).join('')+'<div class="sub" style="padding:4px 10px">Per 100 g. Tap one to pick it.</div>'+(window.SITE&&SITE.find?`<button data-off="${esc(l.a.name)}"><span>Not it? Search packaged foods</span></button>`:''):'';totP();
}
const kcOf=p=>`${NF(p.x.r[1]*p.g/100)}<small>${G1(p.x.r[2]*p.g/100)} g P</small>`;
const ntOf=p=>{const L=[],n=p.x.r[0],raw=/\b(cooked|boiled|baked|raw|dry|fried|roasted)\b/i.exec(n);if(p.m==='g')L.push(`${p.q?`Taken as ${esc(p.q)}. `:''}Weigh it or fix the grams for a better number.`);else if(p.q)L.push(esc(p.q)+'.');if(p.x.r[10]==='e')L.push('A typical recipe, yours may differ by a fifth or more.');if(raw&&/rice|pasta|chicken|beef|oat|lentil|bean|chickpea|bulgur|quinoa|couscous|salmon|lamb/i.test(n))L.push(`This is the ${raw[1].toLowerCase()} weight.`);if(p.x.r[13]*p.g/100>=5)L.push(`About ${G1(p.x.r[13]*p.g/100)} g of added sugar.`);return L.length?`<div class="nt${p.m==='g'||p.x.r[13]*p.g/100>=5?' w':''}">${L.join(' ')}</div>`:''};
const totP=()=>{const R=fP.filter(p=>p.x&&p.g>0),k=R.reduce((a,p)=>a+p.x.r[1]*p.g/100,0);$('#fdOk').disabled=!R.length;$('#fdOk').textContent=R.length?`Add ${NF(k)} kcal`:'Add'};
let fTi=0;$('#fdIn').addEventListener('input',()=>{clearTimeout(fTi);fTi=setTimeout(drawParse,110)});$('#fdIn').addEventListener('focus',()=>foods().catch(()=>{}));
$('#fdF').addEventListener('submit',e=>{e.preventDefault();clearTimeout(fTi);drawParse();const R=fP.filter(p=>p.x&&p.g>0);if(!R.length)return;const at=fAt(),L=R.map(p=>made(p.x.r,p.g,p.m,p.q,at)),lost=fP.filter(p=>!p.x).map(p=>p.t);$('#fdIn').value=lost.join(', ');$('#fdIn').blur();fPick={};fG={};drawParse();putFood(L,`${NF(fSum(L).k)} kcal added`)});
$('#fdR').addEventListener('input',e=>{const x=e.target.dataset;if(x.g!=null){const p=fP[+x.g],v=parseFloat(e.target.value);fG[p.t]=v>0?v:0;drawParse()}});
$('#fdR').addEventListener('change',e=>{const x=e.target.dataset;if(x.p!=null){fPick[fP[+x.p].a.name]=e.target.value;e.target.blur();drawParse()}});
$('#fdAdd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.del!=null){const T2=fP.filter((_,i)=>i!==+x.del).map(p=>p.t);$('#fdIn').value=T2.join(', ');drawParse()}else if(x.s){const l=fP[fP.length-1];fPick[l.a.name]=x.s;drawParse();const i=$('#fdR').querySelectorAll('[data-g]');if(i.length){i[i.length-1].focus();i[i.length-1].select()}}
  else if(x.lab!=null)labDlg({n:x.lab});else if(x.off!=null)offFind(x.off);else if(x.re!=null){const q=recent()[+x.re];if(q)putFood([{...clone(q.x),id:uid(),at:fAt()}],`${q.x.n} added`)}
  else if(x.me){const m=(cfg.fm||[]).find(y=>y.id===x.me);if(m)logMeal(m,1)}else if(x.a==='yes'){const y=foodOf(DY(key(addD(pk(fK()),-1))));putFood(y.map(q=>({...clone(q),id:uid()})),'Same as the day before')}else if(x.a==='lab')labDlg({});else if(x.a==='meals')mealDlg()});
const logMeal=(m,f)=>putFood(m.it.map(q=>{const o={...clone(q),id:uid(),at:fAt()};if(f!==1){for(const v of[...NV,'g'])o[v]=Math.round((o[v]||0)*f*10)/10;if(o.q)o.q=`${f} × ${o.q}`}return o}),`${m.n} added`);
/* what you often eat around this hour comes first */
let reC=null;function recent(){const now=fAt(),sig=[tK(),Math.floor(now/60),Object.keys(days).slice(-31).map(k=>days[k].t||0).reduce((a,b)=>a+b,0)].join();if(reC&&reC.sig===sig)return reC.L;const M={};for(const k of lastK(30))for(const x of foodOf(DY(k))){if(x.s==='q'&&!x.n)continue;const id=nrm(x.n)+'|'+Math.round((x.g||0)/10),o=M[id]=M[id]||{x,w:0,k};o.w+=.4+Math.exp(-Math.abs((x.at||0)-now)/150);if(k>o.k){o.k=k;o.x=x}}const L=Object.values(M).sort((a,b)=>b.w-a.w).slice(0,8);reC={sig,L};return L}

/* ----- one item ----- */
const DLG=(id,h)=>document.body.insertAdjacentHTML('beforeend',`<dialog id="${id}"><form method="dialog">${h}</form></dialog>`),TM=m=>`${pad(Math.floor((m%1440)/60))}:${pad(m%60)}`,unTM=v=>{const m=hm('T'+v);return m==null?null:m<cfg.set.roll*60?m+1440:m};
DLG('fiD','<h3 id="fiH"></h3><div class="sub" id="fiS"></div><div class="two"><label>Grams<input class="in" id="fiG" type="number" inputmode="decimal" min="1" max="5000" step="any" required></label><label>Eaten at<input class="in" id="fiT" type="time" required></label></div><div class="pch" id="fiP"></div><div class="dfoot"><div class="l"><button type="button" class="btn sm ghost" id="fiX">Delete</button><button type="button" class="btn sm ghost" id="fiC">Add again now</button></div><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Save</button></div>');
let fiE=null;
const fiCalc=()=>{const x=fiE,g=parseFloat($('#fiG').value)||0,f=x.g?g/x.g:0;$('#fiS').textContent=`${NF(x.k*f)} kcal, ${G1(x.p*f)} g protein, ${G1(x.c*f)} g carbs, ${G1(x.f*f)} g fat`};
function itemDlg(x){if(!x.g){labDlg({edit:x});return}fiE=x;$('#fiH').textContent=x.n;$('#fiG').value=x.g;$('#fiT').value=TM(x.at);const go2=()=>{const r=[...mine(),...(fT||[])].find(q=>q.r[0]===x.n);$('#fiP').innerHTML=r?(r.r[9]||[]).filter(p=>p[0]!=='ml').map(p=>`<button type="button" data-pg="${p[1]}">1 ${esc(p[0])}, ${G1(p[1])} g</button>`).join(''):''};go2();if(!fT)foods().then(go2,()=>{});fiCalc();$('#fiD').showModal()}
$('#fiG').addEventListener('input',fiCalc);$('#fiP').addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(b){$('#fiG').value=b.dataset.pg;fiCalc()}});
const editDay=(k,fn)=>mutDay(k,d=>{const pl=Math.max(0,(d.protein||0)-foodP(d));d.food=fn(foodOf(d)).sort((a,b)=>a.at-b.at);d.protein=pl+foodP(d)});
$('#fiD form').addEventListener('submit',e=>{e.preventDefault();const g=parseFloat($('#fiG').value),at=unTM($('#fiT').value),k=fK();if(!(g>0))return;const s=snapshot(['d'+k]);editDay(k,L=>L.map(y=>{if(y.id!==fiE.id)return y;const f=g/y.g,o={...y,at:at??y.at};if(Math.abs(f-1)>.001){for(const v of NV)o[v]=Math.round((y[v]||0)*f*10)/10;o.g=g;o.m='w';delete o.q}return o}));$('#fiD').close();fdDirty();toast('Saved',s)});
const delItem=x=>{const k=fK(),s=snapshot(['d'+k]);editDay(k,L=>L.filter(y=>y.id!==x.id));fdDirty();toast(`${x.n||'Entry'} removed`,s)};
$('#fiX').addEventListener('click',()=>{$('#fiD').close();delItem(fiE)});$('#fiC').addEventListener('click',()=>{$('#fiD').close();putFood([{...clone(fiE),id:uid(),at:fAt(tK())}],`${fiE.n} added`,tK())});

/* ----- from a label, or just the numbers ----- */
DLG('flD','<h3 id="flH">From a label</h3><div class="say2 hide" id="flW" role="alert"></div><label>Name<input class="in" id="flN" maxlength="70" required autocomplete="off"></label><label>These numbers are for<select class="in" id="flB"><option value="100">100 g or 100 ml</option><option value="s">One serving</option><option value="a">Everything I ate</option></select></label><label id="flSL" class="hide">Grams in one serving<input class="in" id="flS" type="number" inputmode="decimal" min="1" max="3000" step="any" placeholder="Leave empty if it does not say"></label><div class="two"><label>Calories, kcal<input class="in" id="flK" type="number" inputmode="decimal" min="0" max="9999" step="any" required></label><label>Protein, g<input class="in" id="flP" type="number" inputmode="decimal" min="0" max="999" step="any"></label><label>Carbs, g<input class="in" id="flC" type="number" inputmode="decimal" min="0" max="999" step="any"></label><label>Fat, g<input class="in" id="flF" type="number" inputmode="decimal" min="0" max="999" step="any"></label></div><details id="flD2"><summary style="cursor:pointer;font-weight:600;font-size:15px;min-height:40px;display:flex;align-items:center">Fibre, sugar, salt</summary><div class="two"><label>Fibre, g<input class="in" id="flFb" type="number" inputmode="decimal" min="0" step="any"></label><label>Sugar, g<input class="in" id="flSu" type="number" inputmode="decimal" min="0" step="any"></label><label>Added sugar, g<input class="in" id="flAd" type="number" inputmode="decimal" min="0" step="any"></label><label>Salt, g<input class="in" id="flNa" type="number" inputmode="decimal" min="0" step="any"></label></div></details><label id="flAL">I ate<div class="row"><input class="in" id="flA" type="number" inputmode="decimal" min="0" step="any"><span id="flU" style="flex:none">g</span></div></label><div class="dfoot"><div class="l"><button type="button" class="btn sm ghost hide" id="flX">Delete</button></div><button type="button" class="btn" data-x>Cancel</button><button class="btn pri" id="flO">Add</button></div>');
let flE={};const flV=q=>{const v=parseFloat($(q).value);return v>=0?v:null};
const flMode=()=>{const b=$('#flB').value;$('#flSL').classList.toggle('hide',b!=='s');$('#flAL').classList.toggle('hide',b==='a');$('#flU').textContent=b==='s'?(flV('#flA')===1?'serving':'servings'):'g'};
function flCheck(){const k=flV('#flK'),p=flV('#flP'),c=flV('#flC'),f=flV('#flF'),w=$('#flW');let t=flE.warn||'';if(k!=null&&p!=null&&c!=null&&f!=null&&k>20){const s=4*p+4*c+9*f;if(Math.abs(s-k)>Math.max(25,k*.22))t=`These do not add up: the macros make ${NF(s)} kcal, the label says ${NF(k)}. Check for a typo, or kJ in place of kcal.`}w.textContent=t;w.classList.toggle('hide',!t)}
function labDlg(o){flE=o;const x=o.edit,v=x?[x.k,x.p,x.c,x.f,x.fb,x.su,x.na,x.sf,x.ad]:o.v||[];$('#flH').textContent=x?'Change it':o.b?'Check it with the pack':'From a label';$('#flN').value=x?x.n:o.n||'';$('#flB').value=x?'a':o.u||'100';$('#flS').value=o.sg||'';[['#flK',0],['#flP',1],['#flC',2],['#flF',3],['#flFb',4],['#flSu',5],['#flAd',8]].forEach(([q,i])=>{$(q).value=v[i]!=null&&(v[i]||i<4)?Math.round(v[i]*10)/10:''});$('#flNa').value=v[6]?Math.round(v[6]*2.5/10)/100:'';$('#flA').value=$('#flB').value==='s'?1:o.sg||'';$('#flX').classList.toggle('hide',!x);$('#flO').textContent=x?'Save':'Add';$('#flD2').open=false;flMode();flCheck();$('#flD').showModal()}
$('#flD').addEventListener('input',()=>{flMode();flCheck()});$('#flB').addEventListener('change',()=>{$('#flA').value=$('#flB').value==='s'?1:'';flMode()});
$('#flX').addEventListener('click',()=>{$('#flD').close();delItem(flE.edit)});
$('#flD form').addEventListener('submit',e=>{e.preventDefault();const n=$('#flN').value.trim(),b=$('#flB').value,k=flV('#flK');if(!n||k==null)return;const V=[k,flV('#flP')||0,flV('#flC')||0,flV('#flF')||0,flV('#flFb')||0,flV('#flSu')||0,(flV('#flNa')||0)*400,(flE.v&&flE.v[7])||0,flV('#flAd')||0],day=fK();
  if(b==='a'){const o={id:uid(),n,g:0,s:'q',m:'w',at:fAt()};V.forEach((v,i)=>o[NV[i]]=Math.round(v*10)/10);$('#flD').close();if(flE.edit){const s=snapshot(['d'+day]),id=flE.edit.id;editDay(day,L=>L.map(y=>y.id===id?{...o,id,at:y.at}:y));fdDirty();toast('Saved',s)}else putFood([o],`${n} added`);return}
  const sg=b==='s'?flV('#flS')||100:100,per=V.map(v=>v*100/sg),am=flV('#flA');if(!(am>0)){$('#flA').focus();return}const g=b==='s'?am*sg:am,q=b==='s'?[['serving',sg]]:flE.sg?[['serving',flE.sg]]:[],id=uid();
  mutCfg(c=>{c.fc=(c.fc||[]).filter(x=>nrm(x.n)!==nrm(n)&&(!flE.b||x.b!==flE.b));c.fc.unshift({id,n,v:per.map(v=>Math.round(v*100)/100),q,...(flE.b?{b:flE.b}:{}),s:'l'});c.fc=c.fc.slice(0,300)});$('#flD').close();$('#fdIn').value='';drawParse();putFood([made(mine().find(x=>x.r[14]===id).r,g,b==='s'&&!flV('#flS')?'u':'w',b==='s'?`${G1(am)} serving${am===1?'':'s'}`:'',fAt())],`${n} added, and kept for next time`)});

/* ----- meals ----- */
DLG('fsD','<h3>Save as a meal</h3><div class="sub" id="fsS"></div><label>Name<input class="in" id="fsN" maxlength="40" required autocomplete="off" placeholder="My usual breakfast"></label><label>Cooked weight of the whole pot, g<input class="in" id="fsW" type="number" inputmode="decimal" min="1" step="any" placeholder="Optional"></label><div class="sub">Fill it in when you cook for more than one meal. Then you log the grams on your plate.</div><div class="dfoot"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Save</button></div>');
DLG('fmD','<h3>Your meals</h3><div id="fmL"></div><div class="dfoot"><button type="button" class="btn pri" data-x>Done</button></div>');
let fsE=[];
$('#fsD form').addEventListener('submit',e=>{e.preventDefault();const n=$('#fsN').value.trim(),w=parseFloat($('#fsW').value);if(!n)return;mutCfg(c=>{if(w>0){const t=fSum(fsE);c.fc=c.fc||[];c.fc=c.fc.filter(x=>nrm(x.n)!==nrm(n));c.fc.unshift({id:uid(),n,v:NV.map(v=>Math.round(t[v]/w*100*100)/100),q:[],s:fsE.some(x=>x.s==='e'||x.m==='g')?'e':'l'})}else(c.fm=c.fm||[]).unshift({id:uid(),n,it:fsE.map(x=>({...clone(x)}))})});$('#fsD').close();renderFood();toast(w>0?`Saved. Type "200 g ${n}" next time`:`${n} is one tap from now on`)});
const mealDlg=()=>{const L=cfg.fm||[];$('#fmL').innerHTML=L.map(m=>`<div style="padding:12px 0"><div class="row" style="justify-content:space-between"><b style="font-weight:600">${esc(m.n)}</b><span class="sub">${NF(fSum(m.it).k)} kcal, ${G1(fSum(m.it).p)} g P</span></div><div class="pch" style="margin-top:8px">${[.5,1,1.5,2].map(f=>`<button type="button" data-ml="${m.id}" data-f="${f}">${f===1?'Add':f===.5?'Half':f===1.5?'1½':'Double'}</button>`).join('')}<button type="button" data-md="${m.id}" style="background:none">Delete</button></div></div>`).join('')||'<div class="empty">None yet. Log one, then press Save as meal above it.</div>';if(!$('#fmD').open)$('#fmD').showModal()};
$('#fmL').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ml){$('#fmD').close();logMeal(cfg.fm.find(m=>m.id===b.dataset.ml),+b.dataset.f)}else{const s=snapshot(['cfg']);mutCfg(c=>{c.fm=c.fm.filter(m=>m.id!==b.dataset.md)});mealDlg();renderFood();toast('Meal deleted',s)}});

/* ----- barcodes, on the website ----- */
DLG('fbD','<h3>Scan the barcode</h3><div class="scn" id="fbV"><video id="fbC" playsinline muted></video><i></i></div><div class="sub" id="fbS" role="status"></div><label>Or type the number<input class="in" id="fbN" inputmode="numeric" pattern="[0-9 ]*" maxlength="18" autocomplete="off" placeholder="6 224000 123456"></label><div id="fbR" class="sgL"></div><div class="dfoot"><button type="button" class="btn" data-x>Close</button><button class="btn pri">Look it up</button></div>');
let cam=null,camT=0,zxP=null;
const camOff=()=>{clearTimeout(camT);if(cam){cam.getTracks().forEach(t=>t.stop());cam=null}$('#fbC').srcObject=null};$('#fbD').addEventListener('close',camOff);
const zx=()=>zxP=zxP||new Promise((ok,no)=>{const s=document.createElement('script');s.src='zx/reader.js';s.onload=()=>{try{ZXingWASM.prepareZXingModule({overrides:{locateFile:f=>f.endsWith('.wasm')?new URL('zx/reader.wasm',location.href.split('#')[0]).href:f}});ok(ZXingWASM)}catch(e){no(e)}};s.onerror=()=>{zxP=null;no(new Error('load'))};document.head.append(s)});
const goodCode=t=>{t=String(t).replace(/\D/g,'');if(![8,12,13,14].includes(t.length))return null;const D=[...t].map(Number),c=D.pop(),s=D.reverse().reduce((a,v,i)=>a+v*(i%2?1:3),0);return(10-s%10)%10===c?t:null};
async function scanOpen(){
  $('#fbS').textContent='';$('#fbN').value='';$('#fbR').innerHTML='';$('#fbV').classList.remove('hide');$('#fbD').showModal();if(!navigator.mediaDevices){$('#fbV').classList.add('hide');$('#fbS').textContent='No camera here. Type the number below the bars.';return}
  $('#fbS').textContent='Opening the camera…';let Z;try{const lib=zx();cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});if(!$('#fbD').open){camOff();return}const v=$('#fbC');v.srcObject=cam;await v.play();Z=await lib}catch(e){camOff();$('#fbV').classList.add('hide');$('#fbS').textContent=e&&e.name==='NotAllowedError'?'The camera is blocked for this site. Allow it in the browser settings, or type the number.':'The camera did not start. Type the number instead.';return}
  $('#fbS').textContent='Hold the bars inside the frame.';const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),v=$('#fbC');
  const step=async()=>{if(!cam)return;try{if(v.videoWidth){c.width=Math.min(1000,v.videoWidth);c.height=Math.round(v.videoHeight*c.width/v.videoWidth);x.drawImage(v,0,0,c.width,c.height);const R=await Z.readBarcodes(x.getImageData(0,0,c.width,c.height),{formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,maxNumberOfSymbols:1}),t=R[0]&&goodCode(R[0].text);if(t&&cam){buzz(30);plink(8);$('#fbN').value=t;camOff();$('#fbV').classList.add('hide');lookUp(t);return}}}catch(e){}camT=setTimeout(step,160)};step();
}
async function lookUp(raw){
  const t=goodCode(raw);if(!t){$('#fbS').textContent='That number does not check out. Compare it with the pack.';return}const own=mine().find(x=>x.r[11]===t);if(own){$('#fbD').close();const r=own.r;labDlg({n:r[0],v:[r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8],r[13]],b:t,sg:(r[9][0]||[])[1]});return}
  $('#fbS').textContent='Looking it up…';try{const r=await SITE.food(t);if(!r.p){$('#fbS').innerHTML='Nobody has added this product yet. <button type="button" class="btn sm" id="fbL">Type its label once</button> and it knows it from then on.';$('#fbL').onclick=()=>{$('#fbD').close();labDlg({b:t})};return}$('#fbD').close();fromOff(r.p,t)}catch(e){$('#fbS').textContent=e.message||'That did not work. Try again.'}
}
const fromOff=(p,b)=>labDlg({n:p.n,v:p.v,b,sg:p.sg||null,warn:p.v[0]==null?'The calories are missing. Fill them in from the pack.':'Typed in by volunteers. Compare it with the pack once, then it stays correct for you.'});
$('#fbD form').addEventListener('submit',e=>{e.preventDefault();lookUp($('#fbN').value)});$('#fdSc').addEventListener('click',scanOpen);
async function offFind(q){camOff();$('#fbV').classList.add('hide');$('#fbN').value='';$('#fbR').innerHTML='';$('#fbS').textContent=`Searching for ${q}…`;if(!$('#fbD').open)$('#fbD').showModal();try{const r=await SITE.find(q);$('#fbS').textContent=r.L.length?'Tap the one you have.':'Nothing found. Type its label once and it is yours.';$('#fbR').innerHTML=r.L.map((p,i)=>`<button type="button" data-o="${i}"><b style="font-weight:600">${esc(p.n)}</b><span>${p.v[0]!=null?`${NF(p.v[0])} kcal per 100 g`:''}</span></button>`).join('');$('#fbR').onclick=e=>{const b=e.target.closest('[data-o]');if(b){$('#fbD').close();const p=r.L[+b.dataset.o];fromOff(p,p.b)}}}catch(e){$('#fbS').textContent=e.message||'That did not work. Try again.'}}

/* ----- goal ----- */
DLG('fgD','<h3>Your targets</h3><div class="two"><label>Height, cm<input class="in" id="fgH" type="number" inputmode="decimal" min="120" max="230" step="any" required></label><label>Weight now, kg<input class="in" id="fgW" type="number" inputmode="decimal" min="35" max="250" step="0.1" required></label><label>Birthday<input class="in" id="fgB" type="date" required></label><label>Formula for<select class="in" id="fgX"><option value="m">Men</option><option value="f">Women</option></select></label></div><label>Goal<select class="in" id="fgG"><option value="cut">Lose fat, keep muscle</option><option value="keep">Stay at this weight</option><option value="gain">Gain slowly</option></select></label><label id="fgRL">How fast<select class="in" id="fgR"></select></label><div class="two"><label>Protein, g a day<input class="in" id="fgP" type="number" inputmode="numeric" min="30" max="400" required></label><label>Fixed calories<input class="in" id="fgK" type="number" inputmode="numeric" min="1200" max="7000" placeholder="Automatic"></label></div><div class="sub" id="fgS" role="status"></div><div class="dfoot"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Save</button></div>');
const fgR=()=>{const g=$('#fgG').value,kg=parseFloat($('#fgW').value)||80,v=$('#fgR').value,O=g==='cut'?[.25,.5,.75]:[.1,.25];$('#fgRL').classList.toggle('hide',g==='keep');$('#fgR').innerHTML=O.map(r=>`<option value="${r}">${G1(kg*r/100*10)/10||''} kg a week${r===.5?', the usual choice':r===.75?', hard in season':r===.25&&g==='cut'?', easiest on training':''}</option>`.replace(/^(<option value="[^"]*">)[^k]*/,(_,a)=>a+(Math.round(kg*r)/100).toFixed(2).replace(/0$/,'')+' ')).join('');$('#fgR').value=O.includes(+v)?v:g==='cut'?.5:.25};
function goalDlg(){const f=FD()||{};$('#fgH').value=cmNow()||'';const kg=kgAt(tK());$('#fgW').value=kg||'';$('#fgB').value=cfg.birth||'';$('#fgX').value=cfg.set.sex;$('#fgG').value=f.g||'cut';fgR();if(f.r)$('#fgR').value=f.r;$('#fgP').value=cfg.set.protein;$('#fgK').value=f.k||'';$('#fgS').textContent=!FD()&&W.b&&W.b.w?'Height and weight came from WHOOP. Correct them if they are old.':'';$('#fgD').showModal()}
$('#fgG').addEventListener('change',fgR);$('#fgW').addEventListener('change',fgR);
$('#fgD form').addEventListener('submit',e=>{e.preventDefault();const h=parseFloat($('#fgH').value),w=parseFloat($('#fgW').value),b=$('#fgB').value,g=$('#fgG').value,p=Math.round(+$('#fgP').value),k=+$('#fgK').value||null;if(!(h>=120&&w>=35&&b&&p>=30))return;const age=Math.floor((today()-pk(b))/31557600000),bmi=w/(h/100)**2;
  if(g==='cut'&&(age<18||bmi<20)){$('#fgS').textContent=age<18?'Under 18, losing weight belongs with a doctor or dietitian. Pick another goal.':'At this height your weight is already low. Pick another goal, or speak to a dietitian first.';return}
  const nw=!FD(),was=FD()||{};mutCfg(c=>{c.birth=b;c.set.sex=$('#fgX').value;c.set.protein=p;c.fd={...(c.fd||{}),h,w,g,r:g==='keep'?0:+$('#fgR').value,k,t0:c.fd&&c.fd.t0&&was.g===g?c.fd.t0:tK()}});if(kgAt(tK())!==w||nw)mutDay(tK(),d=>{d.w=Math.round(w*10)/10});$('#fgD').close();fdDirty();renderWeight();plink(6);toast(nw?`Set. Aim for about ${NF(target()?target().k:0)} kcal a day`:'Saved')});
for(const q of['#fdTg','#fdEd','#fdGo'])$(q).addEventListener('click',goalDlg);document.addEventListener('click',e=>{const b=e.target.closest('dialog [data-x]');if(b)b.closest('dialog').close()});
$('#fwF').addEventListener('submit',e=>{e.preventDefault();const v=parseFloat($('#fwI').value),k=fK();if(!(v>=30&&v<=250))return;const s=snapshot(['d'+k]);mutDay(k,d=>{d.w=Math.round(v*10)/10});$('#fwI').value='';$('#fwI').blur();plink(5);fdDirty();renderWeight();toast('Weight logged',s)});
$('#fPrev').addEventListener('click',()=>{fdK=key(addD(pk(fK()),-1));plink(3);renderFood()});$('#fNext').addEventListener('click',()=>{if(fK()<tK()){fdK=key(addD(pk(fK()),1));plink(5);renderFood()}});$('#fDay').addEventListener('click',()=>{fdK=null;renderFood()});
$('#fdL').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const L=foodOf(DY(fK()));if(b.dataset.i){const x=L.find(y=>y.id===b.dataset.i);if(x)itemDlg(x)}else if(b.dataset.gr){const ids=b.dataset.gr.split(' ');fsE=L.filter(x=>ids.includes(x.id));$('#fsS').textContent=`${fsE.length} items, ${NF(fSum(fsE).k)} kcal`;$('#fsN').value='';$('#fsW').value='';$('#fsD').showModal()}else if(b.dataset.pl)go('today')});
$('#fdDone').addEventListener('click',()=>{const k=fK(),s=snapshot(['d'+k]),f=fullDay(k)||DY(k).fc===1;mutDay(k,d=>{d.fc=f?0:1});if(!f)elBurst($('#fdDone'),[COL.mint,COL.sun],20);renderFood();toast(f?'Marked as not complete':'Complete. It counts for your real burn',s)});

/* ----- the bowl over the fire ----- */
const bwl={lv:{x:0,v:0},sh:{p:0,c:0,f:0},drop:[],fl:0,rip:{x:0,v:0}};
scene($('#cBowl'),(s,dt)=>{
  const{c,w,h}=s,k=fK(),o=dayFood(k),t=target(),tk=t?t.k:2500,b=burnT(k),bx=t?t.B:2600,kc=o.p*4+o.c*4+o.f*9||1;
  spring(bwl.lv,clamp(o.k/tk,0,1.16),20,6,dt);spring(bwl.rip,0,90,3.4,dt);const e=RM?1:Math.min(1,dt*4);bwl.sh.p+=(o.p*4/kc-bwl.sh.p)*e;bwl.sh.c+=(o.c*4/kc-bwl.sh.c)*e;bwl.sh.f+=(o.f*9/kc-bwl.sh.f)*e;bwl.fl+=(clamp((b||0)/bx,0,1.35)-bwl.fl)*(RM?1:Math.min(1,dt*2));
  const cx=w/2,bot=h-$('#fdE').offsetHeight-40,top=Math.max(150,bot-250),fh=62,R=Math.min(w*.4,190),ry=bot-fh,rim=top+18,bh=ry-rim,over=o.k>tk*1.02;
  /* fire */
  const F=bwl.fl;if(F>.01){const g=c.createRadialGradient(cx,bot-10,4,cx,bot-10,R*1.2);g.addColorStop(0,`rgba(255,140,70,${.34*Math.min(1,F+.2)})`);g.addColorStop(1,'rgba(255,140,70,0)');c.fillStyle=g;c.fillRect(cx-R*1.3,bot-R,R*2.6,R*1.25);
    const n=9;for(const[lay,col,sc]of[[0,'#ff5a3c',1],[1,'#ff9a3d',.72],[2,'#ffe08a',.42]])for(let i=0;i<n;i++){const u=(i-(n-1)/2)/((n-1)/2),fx2=cx+u*R*.72,H=(20+fh*1.05*F)*(1-Math.abs(u)*.45)*sc*(RM?1:.84+.16*Math.sin(T*(7+i%3)+i*1.7+lay)),W2=R*.13*sc+3;c.fillStyle=col;c.globalAlpha=.88;c.beginPath();c.moveTo(fx2-W2,bot);c.quadraticCurveTo(fx2-W2*1.1,bot-H*.45,fx2+(RM?0:Math.sin(T*5+i)*4),bot-H);c.quadraticCurveTo(fx2+W2*1.1,bot-H*.45,fx2+W2,bot);c.closePath();c.fill()}c.globalAlpha=1}
  /* bowl */
  const er=R*.17,path=()=>{c.beginPath();c.moveTo(cx-R,rim);c.bezierCurveTo(cx-R*.98,rim+bh*.72,cx-R*.52,ry,cx-R*.3,ry);c.lineTo(cx+R*.3,ry);c.bezierCurveTo(cx+R*.52,ry,cx+R*.98,rim+bh*.72,cx+R,rim);c.closePath()};
  c.save();path();c.clip();const fl=bh*.86*bwl.lv.x,surf=(x,a)=>RM?0:Math.sin(x*.035+T*1.8+a)*2.4+bwl.rip.x*Math.sin(x*.05+T*9)*.05;let y=ry;for(const[v,col,a]of[['f',COL.lilac,0],['p',COL.coral,1.4],['c',COL.sun,2.8]]){const lh=fl*bwl.sh[v];if(lh<.6)continue;const y2=y-lh;c.fillStyle=col;c.beginPath();c.moveTo(cx-R-4,y+4);c.lineTo(cx-R-4,y2+surf(0,a));for(let x=0;x<=R*2+8;x+=8)c.lineTo(cx-R-4+x,y2+surf(x,a));c.lineTo(cx+R+4,y+4);c.fill();c.fillStyle='rgba(255,255,255,.2)';c.fillRect(cx-R,y2+3,R*2,3);if(lh>24){c.fillStyle='rgba(20,14,30,.82)';c.font='700 14px Onest';c.textAlign='center';c.textBaseline='middle';c.fillText(`${{f:'Fat',p:'Protein',c:'Carbs'}[v]} ${Math.round(bwl.sh[v]*100)}%`,cx,y2+lh/2+2)}y=y2}
  bwl.drop=bwl.drop.filter(d=>{d.v+=900*dt;d.y+=d.v*dt;const X=cx+d.x*R,Y=rim-40+d.y;if(Y>y){bwl.rip.v+=40;return false}c.fillStyle=d.c;c.beginPath();c.arc(X,Y,d.r,0,7);c.fill();return true});c.restore();
  c.fillStyle='#fff';for(const d of bwl.drop)if(rim-40+d.y<rim){c.fillStyle=d.c;c.beginPath();c.arc(cx+d.x*R,rim-40+d.y,d.r,0,7);c.fill()}
  path();const gl=c.createLinearGradient(cx-R,0,cx+R,0);gl.addColorStop(0,'rgba(255,255,255,.36)');gl.addColorStop(.2,'rgba(255,255,255,.05)');gl.addColorStop(.82,'rgba(255,255,255,.03)');gl.addColorStop(1,'rgba(255,255,255,.26)');c.fillStyle=gl;c.fill();c.strokeStyle='rgba(255,255,255,.65)';c.lineWidth=2;c.stroke();c.beginPath();c.ellipse(cx,rim,R,er*.5,0,0,7);c.fillStyle='rgba(255,255,255,.1)';c.fill();c.stroke();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(cx-R*.88,rim+bh*.2);c.quadraticCurveTo(cx-R*.82,rim+bh*.5,cx-R*.6,rim+bh*.72);c.stroke();
  const ty=ry-bh*.86;c.setLineDash([6,7]);c.strokeStyle=over?COL.sun:'rgba(255,255,255,.85)';c.lineWidth=2;c.beginPath();c.moveTo(cx-R*.95,ty);c.lineTo(cx+R*.95,ty);c.stroke();c.setLineDash([]);if(t){c.fillStyle='#fff';c.font='600 13px Onest';c.textAlign='right';c.textBaseline='bottom';c.fillText(`Target ${NF(tk)}`,cx+R,rim-er*.5-7)}c.textAlign='left';
});

/* ----- draw it all ----- */
const FSRC={u:'USDA',e:'recipe estimate',l:'label',q:'typed in'};
function renderFood(){
  renderFoodT();if(view!=='food')return;const k=fK(),now=k===tK(),d=DY(k),L=foodOf(d),o=dayFood(k),t=target(),b=burnT(k),raw=burn(k),tr=truth(),end=now?burnEnd():b;
  $('#fdIntro').classList.toggle('hide',isF());$('#fdSc').classList.toggle('hide',!(window.SITE&&SITE.food));$('#fDay').textContent=now?'Today':fmtDate(k);$('#fNext').disabled=now;$('#fNext').style.opacity=now?.35:1;
  const left=t?t.k-o.k:null;$('#fdSay').textContent=now?'Type what you ate, weigh what you can.':'You are looking at an earlier day. Anything you add goes there.';
  $('#fdV').innerHTML=t?`${NF(Math.abs(left))}<small>kcal ${left>=0?'left':'over'}</small>`:`${NF(o.k)}<small>kcal eaten</small>`;
  const pg=cfg.set.protein-o.p;$('#fdP').textContent=!t?'Set your targets to see what is left.':!o.k?(now?'Nothing logged yet.':'Nothing was logged.'):left>=0?(pg>10&&now?`${NF(pg)} g of protein still to come${pg*4>left?', so keep the rest lean':''}.`:'Protein is done.'):left>-t.k*.06?'Close enough. One day never decides it.':'Over today. The week is what counts, so no need to make up for it.';
  $('#fdE').innerHTML=`<div><div class="num">${NF(o.k)}<small>kcal</small></div><span>eaten</span></div><div><div class="num">${b?NF(b):'–'}<small>kcal</small></div><span>burned${now?' so far':''}${b?`, ${raw.w?'WHOOP':'estimate'}`:''}${now&&end&&b&&end-b>80?`. About ${NF(Math.round(end/50)*50)} by bedtime`:''}</span></div>`;
  const M=[['Protein','p',COL.coral,cfg.set.protein],['Carbs','c',COL.sun,t&&t.c],['Fat','f',COL.lilac,t&&t.f]];$('#fdM').innerHTML=M.map(([n,v,c,g])=>`<div class="mr" style="--c:${c}"><b>${n}</b><span><strong>${NF(o[v])}</strong>${g?` of ${NF(g)}`:''} g</span><div class="tube"><i style="width:${g?Math.min(100,o[v]/g*100):0}%"></i></div></div>`).join('');
  $('#fdMi').innerHTML=[['Fibre',`${NF(o.fb)}${t?` of ${t.fb}`:''} g`],['Sugar, all kinds',`${NF(o.su)} g`],['Added sugar',`${NF(o.ad)} g`],['Saturated fat',`${NF(o.sf)}${t?` of ${NF(t.k*.1/9)}`:''} g`],['Sodium',`${NF(o.na)} mg`]].map(([a,x])=>`<div>${a}<b>${x}</b></div>`).join('');
  const sure=L.filter(x=>(x.m==='w'&&x.s!=='e')||x.s==='l').reduce((a,x)=>a+x.k,0),pc=o.k?Math.round(sure/o.k*100):0,rec=L.some(x=>x.s==='e');$('#fdQ').textContent=o.k?`${pc}% of these calories were weighed or come from a label.${pc<70?' The kitchen scale is the biggest upgrade, oil first: a spoon is about 120 kcal.':''} Sodium leaves out the salt you add${rec?' and salt in the recipes':''}. Added sugar only counts foods that are known for it.`:'';
  /* the log, grouped by when you ate, not by breakfast or dinner */
  const Gp=[];for(const x of L){const g=Gp[Gp.length-1];if(g&&x.at-g[g.length-1].at<=50)g.push(x);else Gp.push([x])}
  $('#fdLT').textContent=now?'What you ate':`Eaten on ${fmtDate(k)}`;$('#fdL').innerHTML=(Gp.map(g=>{const s=fSum(g);return`<div class="fg"><header><span>${fmtT(g[0].at%1440)}, ${NF(s.k)} kcal, ${NF(s.p)} g protein</span>${g.length>1?`<button class="btn sm ghost" data-gr="${g.map(x=>esc(x.id)).join(' ')}">Save as meal</button>`:''}</header>${g.map(x=>`<button class="fi" data-i="${esc(x.id)}"><b>${esc(x.n||'Quick entry')}</b><span class="k" style="color:#fff">${NF(x.k)}</span><span>${[x.q&&esc(x.q),x.g?`${G1(x.g)} g`:'',x.m==='g'?'a guess':x.s==='e'?'recipe estimate':x.s==='l'?'label':''].filter(Boolean).join(', ')}</span><span class="m">P ${NF(x.p)}  C ${NF(x.c)}  F ${NF(x.f)}</span></button>`).join('')}</div>`}).join('')||'<div class="empty" style="font-size:16px;line-height:1.5">Nothing here yet. One line is enough, such as “3 eggs, 200 g rice, 1 tbsp oil”. Arabic works too.</div>')+(o.pl?`<button class="fi" data-pl="1"><b>Protein plates from Today</b><span class="k" style="color:#fff">${NF(o.pl*4)}</span><span>${o.pl} g at 4 kcal each. If that food is also listed here, take the plate off.</span></button>`:'');
  const fb=$('#fdDone'),full=k<tK()?fullDay(k):d.fc===1;fb.classList.toggle('hide',!L.length);fb.textContent=full?'Complete ✓':'That is everything';fb.setAttribute('aria-pressed',full);
  /* chips */
  const Me=(cfg.fm||[]).slice(0,6),Re=recent(),yk=key(addD(pk(k),-1)),yf=foodOf(DY(yk)).length;
  $('#fdC').innerHTML=Me.map(m=>`<button data-me="${esc(m.id)}" class="on">${esc(m.n)}</button>`).join('')+Re.map((q,i)=>`<button data-re="${i}">${esc(cutT(q.x.n,26))}<span class="sub" style="margin-left:7px">${q.x.q?esc(q.x.q):q.x.g?G1(q.x.g)+' g':NF(q.x.k)+' kcal'}</span></button>`).join('')+(yf&&!L.length?`<button data-a="yes">Same as ${now?'yesterday':'the day before'}</button>`:'')+`<button data-a="lab">From a label</button>${Me.length?'<button data-a="meals">Edit meals</button>':''}`;
  /* what you really burn */
  const T3=$('#fdTr'),kg=kgAt(tK()),avg=burnDay();
  T3.innerHTML=!avg?'<p>Wear WHOOP, or set your height and weight, and this shows what you burn on a normal day.</p>':`<div class="num">${NF(Math.round(avg/10)*10)}<small>kcal a day</small></div><p class="sub">Give or take ${NF(Math.round((tr.sd||avg*.15)/50)*50)}.</p>`+(tr.ok?`<p>${tr.whoop?'WHOOP':'The formula'} said ${NF(Math.round(tr.raw/10)*10)}. You ate ${NF(Math.round(tr.eat/10)*10)} a day and your weight moved ${tr.slope>0?'+':tr.slope<0?'−':''}${Math.abs(tr.slope).toFixed(2)} kg a week, which points to ${NF(Math.round(tr.real/10)*10)}. This number weighs both.</p>`:`<p>${tr.whoop?'This is WHOOP alone. Wrist sensors are often off by 10 to 40 percent on calories.':'This is a formula.'} Your scale can correct it.</p><div class="drv">${[['Full food days',tr.n,10],['Weigh-ins',tr.w,5]].map(([n,v,g])=>`<div class="dr" style="--c:${COL.mint};grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 56px"><b>${n}</b><div class="tube" style="grid-column:auto;grid-row:auto"><i style="width:${Math.min(100,v/g*100)}%"></i></div><span class="v">${Math.min(v,99)} of ${g}</span></div>`).join('')}</div>${tr.early&&FD()?'<p class="sub">The first week of a diet is skipped, because it is mostly water leaving.</p>':''}`)+`<p class="sub">Weigh in after waking, before you eat, about every third day.${kg?` Last: ${kg.toFixed(1)} kg.`:''}</p>`;
  /* targets */
  $('#fdG').innerHTML=t?[['kcal','a day',t.k],['g','protein',t.p],['g','carbs',t.c],['g','fat',t.f]].map(([u,n,v])=>`<div><div class="num">${NF(v)}<small>${u}</small></div><span>${n}</span></div>`).join(''):'<div class="empty" style="grid-column:1/-1">Not set yet.</div>';
  const wk=t?Math.abs(t.step)*7/7700:0;$('#fdGw').textContent=t?`${FD().k?'Your own number.':`You burn about ${NF(Math.round(t.B/10)*10)} a day.`} ${Math.abs(t.step)<60?'Eating the same keeps you where you are.':`Eating ${NF(Math.round(Math.abs(t.step)/10)*10)} ${t.step>0?'less':'more'} is worth about ${wk.toFixed(1)} kg a week.`}${t.floor?' It will not go lower than your body needs at rest, so progress is slower than you asked for.':''}${!FD().k?' It moves with your training and your weight.':''}`:'';
  renderFC();
}
function renderFC(){
  const sv=$('#fcC'),w=Math.round(sv.getBoundingClientRect().width)||600,h=230,K=lastK(14).reverse(),D=K.map(k=>({k,e:dayFood(k),b:burnT(k),ok:k===tK()||fullDay(k)})),mx=Math.max(2400,...D.map(x=>x.e.k),...D.map(x=>x.b||0))*1.08,l=w<560?36:44,X=i=>l+(i+.5)*(w-l)/14,Y=v=>h-26-v/mx*(h-44),bw=Math.min(30,(w-l)/14*.6);sv.setAttribute('viewBox',`0 0 ${w} ${h}`);
  let s='';for(const v of[1000,2000,3000,4000])if(v<mx)s+=`<line x1="${l}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.13)"/><text x="0" y="${Y(v)-5}" style="font-size:12px;fill:var(--dim)">${NF(v)}</text>`;
  D.forEach((x,i)=>{const y=Y(x.e.k);if(x.e.k)s+=`<rect x="${X(i)-bw/2}" y="${y}" width="${bw}" height="${Math.max(3,h-26-y)}" rx="${Math.min(8,bw/2)}" fill="${COL.sun}" opacity="${x.ok?1:.35}"/>`;s+=`<text x="${X(i)}" y="${h-7}" text-anchor="middle" style="font-size:13px;${x.k===fK()?'fill:#fff;font-weight:700':'fill:var(--mute)'}">${pk(x.k).getDate()}</text>`});
  const P=D.map((x,i)=>x.b&&x.k!==tK()?[X(i),Y(x.b)]:null);let d='',pen=0;P.forEach(p=>{if(p){d+=`${pen?'L':'M'}${p[0]} ${p[1]}`;pen=1}else pen=0});s+=`<path d="${d}" fill="none" stroke="${COL.coral}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>${P.map(p=>p?`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${COL.coral}" stroke="#1b2142" stroke-width="2"/>`:'').join('')}`;
  D.forEach((x,i)=>{s+=`<rect data-k="${x.k}" x="${X(i)-(w-l)/28}" y="0" width="${(w-l)/14}" height="${h}" fill="transparent" style="cursor:pointer"><title>${esc(fmtDate(x.k))}: ${NF(x.e.k)} eaten${x.b?`, ${NF(x.b)} burned`:''}</title></rect>`});sv.innerHTML=s;
  const A=D.filter(x=>x.ok&&x.k!==tK()&&x.b&&x.e.k);if(A.length>=3){const e=mean(A.map(x=>x.e.k)),b=mean(A.map(x=>x.b)),df=e-b;$('#fcT').textContent=`${NF(Math.round(Math.abs(df)/10)*10)} kcal ${df<0?'under':'over'} what you burn, on average`}else $('#fcT').textContent='Eaten and burned';
}
$('#fcC').addEventListener('click',e=>{const r=e.target.closest('[data-k]');if(r){fdK=r.dataset.k===tK()?null:r.dataset.k;plink(4);renderFood();$('#v-food').scrollIntoView({behavior:RM?'auto':'smooth'})}});new ResizeObserver(()=>{if(view==='food')renderFC()}).observe($('#fcC'));
function renderFoodT(){
  const e=$('#foodT'),o=dayFood(tK()),t=target(),b=burnT(tK());if(!isF()){e.classList.toggle('hide',!!cfg.fdNo);e.classList.add('s');e.innerHTML='<b style="font-weight:600">Track calories and macros?</b><button class="btn pri" data-f="go">Set it up</button><button class="btn ghost" data-f="no">Not now</button>';return}
  e.classList.remove('s','hide');e.innerHTML=`<div><div class="num">${NF(o.k)}<small>${t?`of ${NF(t.k)}`:'kcal'}</small></div><span>eaten</span></div><div><div class="num">${b?NF(b):'–'}</div><span>burned so far</span></div><div><div class="num">${NF(o.p)}<small>of ${cfg.set.protein} g</small></div><span>protein</span></div><button class="btn" data-f="log">Log food</button>`;
}
$('#foodT').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='no'){const s=snapshot(['cfg']);mutCfg(c=>{c.fdNo=1});renderFoodT();toast('Fine. It is under Food if you change your mind',s);return}fdK=null;go('food');if(b.dataset.f==='go')setTimeout(goalDlg,60);else setTimeout(()=>$('#fdIn').focus({preventScroll:true}),60)});

/* ---------- one box for everything: water, food, weight, mood, sets, people and plans, in one line ---------- */
const QC={water:COL.sky,food:COL.sun,plan:COL.sky,list:'#d0d5e4',body:COL.mint,lift:COL.coral,ppl:'#ff8fb8',mind:COL.lilac,ask:COL.sun};
const QV=/^(buy|get|call|send|book|make|finish|pay|email|write|fix|clean|ask|plan|renew|order|cook|check|do|go|bring|pick|return|text|visit|find|prepare|study|review|اشتري|هات|ابعت|ادفع|احجز|اعمل|كلم|اتصل)(?=\s|$)/i;
const QS=new RegExp('[\\n;،]|,(?!\\d)(?!\\s*(?:and\\s+)?'+DAYRX+'\\b)','i');
/* Arabic words a line is built from, read as the English the rest of the box understands. Anything else keeps its own spelling */
const ARW={};for(const[k,v]of Object.entries({drank:'شربت',ate:'اكلت كلت',slept:'نمت',weight:'وزني وزن',took:'اخدت خدت',called:'كلمت اتصلت',met:'قابلت شفت',read:'قريت',trained:'اتمرنت تمرنت لعبت',finished:'خلصت',water:'مياه مايه ميه ماء مويه',glass:'كوبايه كوب',glasses:'كوبايات اكواب','2 glasses':'كوبايتين كوبين',bottle:'ازازه',bottles:'ازايز','2 bottles':'ازازتين',l:'لتر','2 l':'لترين',ml:'مل ملي',kg:'كيلو كجم',hours:'ساعه ساعات','2 hours':'ساعتين',minutes:'دقيقه دقايق دقائق',pages:'صفحه صفحات',protein:'بروتين',sugar:'سكر',no:'بدون',creatine:'كرياتين',gym:'جيم الجيم',handball:'هاندبول هاند',training:'تمرين التمرين',rest:'راحه',mood:'مزاجي مزاج',today:'النهارده النهاردا انهارده اليوم',tomorrow:'بكره بكرا غدا',yesterday:'امبارح مبارح امس',saturday:'السبت',sunday:'الاحد الحد',monday:'الاتنين الاثنين',tuesday:'التلات الثلاثاء',wednesday:'الاربع الاربعاء',thursday:'الخميس',friday:'الجمعه',every:'كل',day:'يوم',at:'الساعه',pm:'مساء بليل بالليل المغرب العصر العشا الضهر الظهر',am:'الصبح صباحا الفجر',half:'نص نصف',1:'واحد واحده',2:'اتنين',3:'تلاته تلات ثلاثه',4:'اربعه اربع',5:'خمسه خمس',6:'سته ست',7:'سبعه سبع',8:'تمنيه تمن ثمانيه',9:'تسعه تسع',10:'عشره عشر'}))for(const w of v.split(' '))ARW[w]=k;
const arN=s=>!/[\u0600-\u06ff]/.test(s)?s:s.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/٫/g,'.').split(/\s+/).map(w=>ARW[nrm(w)]??w).join(' ').replace(/من غير/g,'no').replace(/(\d+) and half|(\d+) ونص/g,(m,a,b)=>+(a||b)+.5).replace(/\bl ونص/g,'1.5 l').replace(/(\d+) hours ونص/g,(m,a)=>`${+a+.5} hours`).replace(/\b(drank )?half l\b/g,'$1 500 ml').replace(/(^|\s)(?<!\d )l(?=\s|$)/g,(m,a,i,t)=>/\d\s*$/.test(t.slice(0,i))?m:a+'1 l').replace(/\bat (\d{1,2}(?:\.5)?) (am|pm)\b/g,'$1 $2').replace(/(\d{1,2})\.5 (am|pm)\b/g,'$1:30 $2').replace(/\bevery day\b/g,'every day').replace(/\s+/g,' ').trim();
/* food keeps its own words, only plural and pair forms are opened */
const arF=s=>s.replace(/بيضتين/g,'2 بيض').replace(/بيضات|بيضة|بيضه/g,'بيض').replace(/رغيفين/g,'2 رغيف');
const qNum=w=>/^[\d.]+$/.test(w||'')?+w:NW[w]??1,byName=(L,t)=>{t=nrm(t).replace(/^(my|with|to) /,'');const al={ماما:'mom',بابا:'dad'}[t]||t;return t.length<2?null:L.find(x=>nrm(x.n)===t||nrm(x.n)===al)||L.find(x=>new RegExp('(^| )'+nrm(x.n).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( |$)').test(al))||null};
const lines=()=>{const L=[];for(const x of $('#dump').value.split(QS).map(x=>x.trim()).filter(Boolean)){if(/^\d{1,3}$/.test(x)&&L.length&&exPref(L[L.length-1]))L[L.length-1]+=' '+x;else L.push(x)}return L};
const YES=/(^|\s)(yesterday|last night)(?=\s|$)/i;
/* the hour someone means when they do not say am or pm: the next one that has not passed */
function nextHour(p,s){
  if(p.type!=='event'||p.start==null||/\d\s*(am|pm|a\.m|p\.m)|\b(noon|midday|tonight)\b|\b(1[3-9]|2[0-3]):|\b0\d:/i.test(s)||p.start>=720&&p.start<1080&&p.date!==key(new Date()))return p;const t=key(new Date());
  if(p.date<=t){if(p.start>realM())return{...p,date:t};if(p.start<720&&p.start+720>realM())return{...p,date:t,start:p.start+720};if(!/\btoday\b/i.test(s))return{...p,date:key(addD(new Date(),1)),start:isTrain(p)&&p.start<720?p.start+720:p.start}}
  if(p.date>t&&p.start<720&&isTrain(p)){const u=usual(evT(p.title));if(!u.length||u[0]>=720||u[0]<360)return{...p,start:p.start+720}}return p;
}
/* one piece of the line: what it is, how it reads back, and what saving it does. Anything doubtful comes back as a question */
function qOne(raw,force,day){
  let s=arN(raw);const y=YES.test(s);if(y)s=s.replace(YES,' ').trim();const k=y?key(addD(today(),-1)):day||tK();
  const n=nrm(s.replace(/(\d),(\d{3})(?!\d)/g,'$1$2').replace(/(\d),(\d{1,2})(?!\d)/g,'$1.$2')).replace(/(\d)([\p{L}])/gu,'$1 $2').replace(/\b(h)(\d)/g,'$1 $2').replace(/\s+/g,' ');let m;
  const R=(ty,t,e,run,x)=>({ty,t,e:y?`${e}, yesterday`:e,run,s:raw,k,...x}),Q=(why,g)=>({ty:'ask',t:raw,e:why,s:raw,k,g});
  const list=()=>R('list',cap(raw).slice(0,120),'To the list',null,{p:{type:'list',title:cap(raw).slice(0,120)}});
  const water=ml=>{ml=Math.round(ml);if(ml>=20&&ml<=2000)return R('water',`${ml} ml`,'Water',()=>addWater(ml,k));if(ml>2000&&ml<=6000)return Q(`${LT(ml/250)} L in one go?`,[R('water',`${LT(ml/250)} L in total`,'Water',()=>mutDay(k,d=>{d.water=ml/250;d.wg=cfg.set.water}))]);return Q('That is not an amount to drink',[])};
  const kilo=v=>{v=Math.round(v*10)/10;const o=kgAt(k);if(v<40||v>200)return Q('That does not look like a weight',[]);const x=R('body',`${v} kg`,'Weight',()=>mutDay(k,d=>{d.w=v}));return o&&Math.abs(v-o)>Math.max(4,o*.06)?Q(`Your last was ${o.toFixed(1)} kg. Sure?`,[x]):x};
  if(typeof force==='number'){const o=qOne(raw,null,day);return o.g&&o.g[force]?{...o.g[force],s:raw,alt:'ask'}:o}
  if(!force){
    if((m=/^(?:drank |drink )?(\d+(?:\.\d+)?) (ml|l|liters?|litres?)(?: of)?(?: water)?$/.exec(n))||(m=/^(?:drank )?water(?: (\d+(?:\.\d+)?)(?: (ml|l|liters?|litres?))?)?$/.exec(n))){if(!m[1])return water(250);const v=+m[1],u=m[2]||(v<=6?'l':'ml');return water(v*(u[0]==='l'?1000:1))}
    if(m=/^drank (\d+(?:\.\d+)?)$/.exec(n))return water(+m[1]<=6?+m[1]*1000:+m[1]);
    if(m=/^(?:drank )?(?:(\S+) )?(glass|glasses|cups?|bottles?)(?: of)? water$/.exec(n))return water(qNum(m[1])*(/^bott/.test(m[2])?500:250));
    if((m=/^(?:i )?(?:weigh|weight|weighed) (\d{1,3}(?:\.\d+)?)(?: (?:kg|kilos?))?$/.exec(n))||(m=/^(\d{2,3}(?:\.\d+)?) kg$/.exec(n)))return kilo(+m[1]);
    if((m=/^(\d{2,3}\.\d)$/.exec(n))){const o=kgAt(k);return o&&Math.abs(+m[1]-o)<4?kilo(+m[1]):Q('What is this number?',[R('body',`${m[1]} kg`,'Weight',()=>mutDay(k,d=>{d.w=+m[1]}))])}
    if(/^\d+(\.\d+)?$/.test(n)){const v=+n;return Q('What is this number?',[...(v>=20&&v<=2000?[R('water',`${v} ml`,'Water',()=>addWater(v,k))]:[]),...(v>=40&&v<=200?[R('body',`${v} kg`,'Weight',()=>mutDay(k,d=>{d.w=v}))]:[]),...(v>=5&&v<=120?[R('food',`${v} g`,'Protein',()=>addProt(v))]:[])])}
    if(m=/^(?:i )?(?:slept|sleep) (\d+(?:\.\d+)?)(?: (?:h|hrs?|hours?))?(?: (?:and )?(\d+)(?: (?:m|mins?|minutes))?)?$/.exec(n)){const v=Math.round((+m[1]+(+m[2]||0)/60)*10)/10;return v>0&&v<=16?R('mind',`${v}h`,'Sleep',()=>mutDay(k,d=>{d.sleep=v})):Q('Sleep in hours, like 7.5',[])}
    if(m=/^(?:mood|feeling|feel|felt|i feel) (?:very |so )?(rough|bad|awful|low|down|tired|okay|ok|fine|good|happy|great|amazing|[1-5])$/.exec(n)){const v=+m[1]||{rough:1,bad:1,awful:1,low:2,down:2,tired:2,okay:3,ok:3,fine:3,good:4,happy:4,great:5,amazing:5}[m[1]];return R('mind',MO[v-1][0],'Mood',()=>mutDay(k,d=>{d.mood=v}))}
    if(m=/^(\d+) (?:g |gr |grams? )?(?:of )?protein$/.exec(n))return +m[1]<=150?R('food',`${m[1]} g`,'Protein',()=>k===tK()?addProt(+m[1]):mutDay(k,d=>{d.protein=(d.protein||0)+ +m[1]})):Q('A lot of protein for one meal',[]);
    if(/^(no|zero|without) (added )?sugar$|^(no|zero|without) (added )?sugar today$/.test(n))return R('food','No added sugar',y?'Sugar':'Today',()=>{if(DY(k).sg!==1)setSug(1,k)});
    if(/^(had|ate) (some )?(added )?(sugar|sweets|candy|dessert)$/.test(n))return R('food','Had added sugar',y?'Sugar':'Today',()=>{setSug(2,k);sgAsk=null;renderSug()});
    if(/^rest( day)?( today)?$/.test(n)&&!y)return R('plan','Rest day','Today',()=>setRest(tK()));
    {const x=(m=/^(?:took|taken|had) (?:my )?(.+)$/.exec(n))?byName(MYS(),m[1]):MYS().find(x=>nrm(x.n)===n||nrm(x.n).split(' ').includes(n)&&n.length>4);if(x&&!y)return R('body',x.n,'Taken',()=>{if(!took(tK(),x.id))takeSup(x.id)});if(/^(took|taken) /.test(n)&&!x)return Q('That is not on your supplement shelf',[list()])}
    if((m=/^(?:called|talked to|talked with|spoke to|spoke with|met|met with|saw|rang) (.+)$/.exec(n))){const x=byName(PPL(),m[1]);if(x)return R('ppl',x.n,y?'Talked':'Talked today',()=>{mutCfg(c=>{const q=c.ppl.find(q=>q.id===x.id);if(!q.l||q.l<k)q.l=k});mutDay(k,d=>{(d.lg=d.lg||{})['p.talk']=1})});return Q(`${cap(m[1])} is not in your people`,[R('mind',cap(raw),'In the jar',()=>mutDay(k,d=>{(d.good=Array.isArray(d.good)?d.good:[]).push(raw.slice(0,160))})),list()])}
    if((m=/^read (\d{1,3}) (?:pages?|pgs?|p)(?: .*)?$/.exec(n))){const b=BKS().find(x=>x.p<x.of),v=+m[1];return R('mind',`${v} pages`,b?cutT(b.t,18):'Read',()=>{if(b)mutCfg(c=>{const x=c.books.find(q=>q.id===b.id);x.p=Math.min(x.of,x.p+v)});mutDay(k,d=>{d.pg=(d.pg||0)+v})})}
    if((m=/^(?:good|good thing|grateful(?: for)?)\s*[:\-]\s*(.+)$/i.exec(s)))return R('mind',m[1],'In the jar',()=>mutDay(k,d=>{(d.good=Array.isArray(d.good)?d.good:[]).push(m[1].slice(0,160))}));
    if((m=/^(?:the )?(?:one thing|priority)\s*[:\-]\s*(.+)$/i.exec(s)))return R('plan',cap(m[1]),'The one thing',()=>mutDay(tK(),d=>{d.one={t:cap(m[1]).slice(0,120),d:0}}));
    if((m=/^(?:did|done|finished|trained|played|went to) (?:a |my |the )?(gym|weights|handball|cardio|run|running|training)(?: today)?$/.exec(n))||(m=/^(gym|weights|handball|cardio|run|running|training)(?: is)? (?:done|finished)(?: today)?$/.exec(n))||y&&(m=/^(gym|handball|cardio)$/.exec(n))){const t=/hand/.test(m[1])?'handball':/card|run/.test(m[1])?'cardio':'gym';return R('lift',TN[t],y?'Trained':'Trained today',()=>{if(!sess(k).includes(t))mutDay(k,d=>{d.train=[...d.train.filter(x=>x!=='rest'),t];if(!d.tp)d.tp={a:1}})})}
    {const h=cfg.habits.find(h=>nrm(h.name)===n);if(h)return R('mind',h.name,'Habit done',()=>mutDay(k,d=>{d.h[h.id]=1}))}
    const L=liftParse(s);
    if(L&&L.ask)return Q(L.ask,L.s?[R('lift',L.ex.n,liftTx(L),()=>{for(const x of L.s)liftAdd(L.ex.id,x[0],x[1],true,k)})]:[]);
    if(L)return R('lift',L.ex.n,liftTx(L),()=>{for(const x of L.s)liftAdd(L.ex.id,x[0],x[1],true,k)});
  }
  const asPlan=()=>{const p=nextHour(parse(s),s);return p.type==='list'?list():R('plan',p.title,parseTxt(p),null,{p})},ate=/^(?:i )?(?:ate|had|eat)\s+/i,fs=arF(raw.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(YES,' ').replace(/(?:^|\s)(?:امبارح|مبارح|امس|أمس)(?=\s|$)/,' ').replace(/^(?:اكلت|أكلت|كلت)\s+/,'').replace(ate,'').trim());
  const forced=ate.test(s),asFood=()=>{
    if(!fT)return null;const P=parseFood(fs);if(!P.length||!P.some(p=>p.L[0]))return null;const G=P.filter(p=>p.L[0]),it=G.map(p=>{const[g,mm,q]=grams(p.a,p.L[0].r);return made(p.L[0].r,g,mm,q,fAt(k))}),bad=it.some(x=>x.g>1500||x.k>2500),left=P.filter(p=>!p.L[0]).map(p=>p.t);
    return R('food',it.map(x=>`${G1(x.g)} g ${x.n}`).join(', '),`${NF(fSum(it).k)} kcal`,null,{it,bad,left,sure:!left.length&&!bad&&P.every(p=>p.L[0].tier>=2&&!p.L[0].miss&&(p.a.q!=null||p.L[0].al.includes(tok(p.a.name).join(' '))||p.L[0].a.length<=tok(p.a.name).length+1))})};
  const l=asPlan(),f=asFood();if(force==='food'&&f)return{...f,alt:'list'};if(force==='list')return{...(l.ty==='plan'?l:list()),alt:f?'food':null};
  if(l.ty==='plan'&&!y)return l;
  if(f&&f.sure&&!QV.test(s))return{...f,alt:'list'};
  if(!QV.test(s)&&!QV.test(raw)&&(forced||y||/^\d|\d$/.test(s)&&(f||/\d ?(ml|l|kg|g|kcal|h|hours?|litres?|liters?)\b/i.test(s)))){const o=f&&!f.bad?[f]:[];return Q(f&&f.bad?'That amount looks wrong':f&&f.left.length?`I do not know ${f.left[0]}`:o.length?'Is this what you ate?':!fT?'Loading the food table':'Not sure what this is',[...o,list()])}
  return{...l,alt:f?'food':null};
}
const liftTx=L=>`${L.s[0][0]?L.s[0][0]+' kg × ':''}${L.s.map(x=>x[1]).join(', ')}`;
/* "500 ml and 3 eggs" is two things, "gym every sun and wed" is one */
function qAll(L){const out=[];for(const s of L){if(qF[s]==null){const W=qOne(s);if(W.ty!=='plan'&&!W.run){const P=s.split(/\s(?:and|&|\+)\s|\sو\s?(?=[\d٠-٩]|\s)/i).map(x=>x.trim()).filter(Boolean);if(P.length>1){const y=YES.test(arN(s)),I=P.map(x=>qF[x]!=null?qOne(x,qF[x]):qOne(x));if(I.some(x=>x.run)||!W.sure&&I.some(x=>x.it)){out.push(...(y?P.map((x,i)=>YES.test(arN(x))?I[i]:qOne(x+' yesterday',qF[x+' yesterday'])):I));continue}}}out.push(W);continue}out.push(qOne(s,qF[s]))}return out}
let qF={},qI=[],lastN=0,qWait=0;
const EX=()=>{const r=recent().slice(0,3).map(q=>`${G1(q.x.g||100)} g ${q.x.n.toLowerCase().replace(/,/g,'')}`),w=kgAt(tK());return['500 ml',...(r.length?r:['3 eggs']),'gym tomorrow 8pm',`weight ${w?w.toFixed(1):80}`,'bench 80 x 8','mood good']};
function renderPrev(){
  const L=lines(),ta=$('#dump');ta.style.height='58px';ta.style.height=Math.min(240,Math.max(58,ta.scrollHeight))+'px';qI=qAll(L.slice(0,20));const asks=qI.filter(p=>p.ty==='ask').length,good=qI.length-asks;
  $('#dumpPrev').innerHTML=L.length?qI.map((p,i)=>p.ty==='ask'?`<div class="qask"><span><b>${esc(p.t)}</b> ${esc(p.e)}</span><div>${p.g.map((g,j)=>`<button type="button" class="btn sm" data-q="${i}" data-j="${j}">${esc(g.ty==='list'?'Put it on the list':g.ty==='lift'?`${g.t}, ${g.e}`:`${g.e.split(',')[0]}: ${cutT(g.t,30)}`)}</button>`).join('')}<button type="button" class="btn sm ghost" data-qd="${i}">Remove</button></div></div>`:`<${p.alt?`button type="button" data-f="${i}" title="Tap to change"`:'span'} class="chip${i>=lastN?' pop':''}" style="--c:${QC[p.ty]}"><b>${esc(p.t)}</b><em>${esc(p.e)}</em></${p.alt?'button':'span'}>`).join(''):EX().map(e=>`<button type="button" class="chip ex">${esc(e)}</button>`).join('');
  $('#qlH').textContent=!L.length?'Water, food, weight, mood, sets, people, plans. English or Arabic.':asks?good?'The rest saves now. What I am not sure of stays here.':'':qI.some(p=>p.alt)?'Tap one to switch between food and task.':'';
  lastN=qI.length;$('#sortBtn').textContent=good>1?`Save ${good}`:'Save';$('#sortBtn').disabled=!!L.length&&!good;
}
$('#dumpPrev').addEventListener('click',e=>{const b=e.target.closest('.ex'),f=e.target.closest('[data-f]'),q=e.target.closest('[data-q]'),x=e.target.closest('[data-qd]');if(b){const v=$('#dump').value.trim();$('#dump').value=(v?v+', ':'')+b.textContent;renderPrev();$('#dump').focus()}else if(f){const p=qI[+f.dataset.f];qF[p.s]=p.alt==='ask'?null:p.alt;plink(3);renderPrev()}else if(q){qF[qI[+q.dataset.q].s]=+q.dataset.j;plink(5);renderPrev()}else if(x){const s=qI[+x.dataset.qd].s;$('#dump').value=qI.filter(p=>p.s!==s).map(p=>p.s).join(', ');renderPrev()}});
$('#dump').addEventListener('input',renderPrev);
$('#dump').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sortDump()}});
function sortDump(){
  if(!lines().length){$('#dump').focus();return}
  if(!fT&&!qWait){qWait=1;$('#sortBtn').textContent='One moment';foods().catch(()=>{}).then(()=>{sortDump();qWait=0});return}/* food is never filed as a task because its table was still loading */
  renderPrev();const I=qI.filter(x=>x.ty!=='ask'),rest=qI.filter(x=>x.ty==='ask').map(x=>x.s);if(!I.length)return;const k=tK(),ids=new Set(['cfg','d'+k,'d'+nextK(k),...I.map(x=>'d'+x.k)]);for(const x of I)if(x.p&&x.p.type==='event')ids.add('d'+x.p.date);const snap=snapshot([...ids]);
  const pl=I.filter(x=>x.p).map(x=>x.p);for(const x of I)if(x.run)x.run();for(const q of new Set(I.map(x=>x.k))){const fo=I.filter(x=>x.k===q).flatMap(x=>x.it||[]);if(fo.length)putFood(fo,'',q)}if(pl.length)commit(pl);
  $('#dump').value=[...new Set(rest)].join(', ');lastN=0;qF={};if(rest.length)renderPrev();else closeDlg($('#qlD'));renderAll();plink(7);buzz(16);elBurst($('#fab'),[...new Set(I.map(x=>QC[x.ty]))],26);
  toast(I.length===1?`${cutT(I[0].t,40)}, ${I[0].e.toLowerCase()}`:`${I.length} things saved`,snap);
}
$('#sortBtn').addEventListener('click',sortDump);$('#qlX').addEventListener('click',()=>closeDlg($('#qlD')));$('#qlD form').addEventListener('submit',e=>e.preventDefault());
function openQL(t){if($('#qlD').open)return;if(t!=null)$('#dump').value=t;foods().then(()=>$('#qlD').open&&renderPrev(),()=>{});$('#qlD').showModal();renderPrev();const d=$('#dump');d.focus();d.setSelectionRange(d.value.length,d.value.length)}
$('#fab').addEventListener('click',()=>{plink(5);openQL()});

/* ---------- next: the one thing that matters now, and an answer you can tap ---------- */
let nxS={},nxOpen=false,nxId='',nxQ=0,nxA=[];try{nxS=JSON.parse(localStorage.getItem('planner2027.nx')||'{}')||{}}catch(e){}
function nxSoon(){if(nxQ)return;nxQ=1;setTimeout(()=>{nxQ=0;habSync();renderNext()},60)}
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
  const k=tK(),d=DY(k),m=logM(),[a,z]=wDay(),N=NP(),L=[],eve=upM(N.eve),plan=trainOn(k)[0],add=(id,p,c,h,s,b)=>{if(!(nxS[k+id]>Date.now()))L.push({id,p,c,h,s,b})},D7=(weekStart(0),(today().getDay()-cfg.set.ws+7)%7);
  if(foDay())add('foc',99,COL.sun,'Your candle is burning',DY(foDay()).ft.t||'One task. Everything else waits.',[['Show it','foc']]);
  for(const e of trainOn(k)){if(d.done[e.key]||d.done['e:'+e.id])continue;const st=e.date===k?e.start:e.start+1440,i=st-m,du=e.dur||60,t=evT(e.title);
    if(i>0&&i<=120)add('pre'+e.id,95,COL.coral,`${e.title} in ${inTx(i)}`,`${fmtT(e.start)}. ${wd(k).r!=null&&wd(k).r<34?'Recovery is low, so warm up longer and keep it easy.':'Light carbs and water now. Pack your bag.'}`,[['Ready','later'],['Change it','askE']]);
    else if(i<=0&&i>-du)add('on'+e.id,94,COL.coral,`${e.title} is on`,'Everything else can wait.',t==='gym'?[['Open the gym log','gym'],['Done','evd',e.key,e.date]]:[['Done','evd',e.key,e.date]]);
    else if(i<=-du&&!sess(k).includes(t))add('aft'+e.id,88,COL.coral,`How was ${e.title.toLowerCase()}?`,'Log it, then get protein and water in.',[['Done','evd',e.key,e.date],...(t==='gym'?[['Log my sets','gym']]:[]),['Did not happen','evx',e.key,e.date]])}
  for(const e of eventsOn(k)){if(isTrain(e)||e.s||e.start==null||d.done[e.key])continue;const st=upM(e.start),i=st-m,du=e.dur||60;if(i>0&&i<=30)add('ev'+e.key,86,cc(e.title),`${e.title} in ${inTx(i)}`,`At ${fmtT(e.start)}.`,[['Got it','later']]);else if(i<=0&&i>-du-120)add('ev'+e.key,i>-du?61:59,cc(e.title),e.title,i>-du?`Now, until ${fmtT((e.start+du)%1440)}.`:`Planned for ${fmtT(e.start)}. Did it happen?`,[['Done','evd',e.key,e.date]])}
  if(wd(k).r==null&&!d.ci&&m<a+660&&(noBand()||m>a+150))add('ci',84,COL.lilac,'How did you wake up?',noBand()?'Three taps. It stands in for a recovery score.':'WHOOP has not scored the night yet. Three taps cover it.',[['Check in','ci']]);
  if(!d.tp&&!sess(k).length&&plan&&(plan.date===k?plan.start:plan.start+1440)>m+120)add('ask',80,COL.coral,`${plan.title} at ${fmtT(plan.start)}, still on?`,wd(k).r!=null&&wd(k).r<34?'Recovery is low. Lighter, or rest, will pay off.':'It is on your plan. Say yes and it stays.',[['Yes','same'],['Change it','tr',''],['Rest day','rest']]);
  else if(!d.tp&&!sess(k).length&&!plan&&m<z-100)add('ask',80,COL.coral,'Training today?',wd(k).r!=null?`${wd(k).r>=67?'Recovery is high. A hard session fits.':wd(k).r>=34?'Train, but keep something back.':'Recovery is low. Light work or rest will pay off.'}`:'Then the reminder sets itself.',[['Handball','tr','handball'],['Gym','tr','gym'],['Rest day','rest']]);
  for(const s of MYS())if(s.m!=null&&!took(k,s.id)&&supDue(s,k)&&m>=upM(s.m)-15)add('sup'+s.id,74,COL.mint,`Take your ${s.n.toLowerCase()}`,s.d||'',[['Taken','sup',s.id]]);
  {const g=wGoal(k),v=d.water||0,left=g-v,hrs=(z-m)/60,now=Date.now(),wl=d.wl||[],lh=wl.filter(x=>now-x[0]<36e5).reduce((q,x)=>q+x[1],0),since=now-Math.max(0,...wl.map(x=>x[0])),bh=wPace()*g-v;
    if(left>0&&m>=a&&m<z+60&&lh<750&&since>15e5){if(left>hrs*3&&hrs<3)add('wat',50,COL.sky,'One glass before bed',`${LT(v)} of ${LT(g)} L. Too late to catch up safely.`,[['250 ml','w',250]]);else if(bh>=1||!v)add('wat',Math.round(62+wThirst()*26),COL.sky,bh>=2||!v?'Drink 500 ml':'Drink a glass',`${LT(v)} of ${LT(g)} L. ${LT(left)} L to go.`,[['500 ml','w',500],['250 ml','w',250]])}}
  if(isF()&&!foodOf(d).length&&m>=a+210)add('eat',70,COL.sun,'What have you eaten?','One line is enough.',[['Log food','ql','']]);
  if(isF()&&m<a+180&&![0,1,2].some(i=>DY(key(addD(today(),-i))).w>0))add('wgh',67,COL.mint,'Weigh in before you eat','Every third day keeps your calories honest.',[['Log weight','ql','weight ']]);
  if(!d.one&&m<z-300)add('one',65,COL.sun,'What is the one thing today?','If only this gets done, the day counts.',[['Set it','one']]);
  else if(d.one&&d.one.t&&!d.one.d&&m<z-30)add('oned',47,COL.sun,d.one.t,'The one thing today.',[['Done','oned'],['Focus 50 min','fo',50]]);
  {const p=cfg.set.protein-(d.protein||0);if(p>0&&m>=z-330&&m<z&&(d.protein||0)<cfg.set.protein*.85){const r=recent().map((q,i)=>({q,i,p:q.x.p||0})).filter(x=>x.p>=18).sort((x,y)=>Math.abs(x.p-p)-Math.abs(y.p-p))[0];add('pro',58,COL.coral,`${p} g of protein to go`,r?`${cutT(r.q.x.n,34)}, ${G1(r.q.x.g)} g, adds ${Math.round(r.p)} g.`:'One solid meal closes most of it.',[...(r?[['Ate that','re',r.i]]:[]),['Log food','ql','']])}}
  const rk=revK();if(rk&&!(cfg.wr||{})[rk]&&(D7===6?m>=eve-240:D7<2)&&Object.keys(days).some(q=>q>=rk&&q<=key(addD(pk(rk),6))))add('rev',D7===6?57:55,COL.sky,D7===6?'Close the week':'Last week is still open','Three minutes: what the week was, and the plan for the next.',[['Start','rev']]);
  if(m>=eve-60&&!d.sg)add('sug',56,COL.mint,'Any added sugar today?',sgRunY()>1?`${sgRunY()} clean days so far.`:'An honest answer, whichever it is.',[['None','sug',1],['I had some','sug',2]]);
  if(m>=eve-60){const H=cfg.habits.filter(h=>!d.h[h.id]&&habAuto(h,k)==null);if(H.length)add('hab',54,COL.mint,H.length>1?'Which of these happened?':H[0].name,H.length>1?'Tap each one you did. Later hides the rest.':'The last habit of today.',H.slice(0,5).map(h=>[H.length>1?h.name:'Done','hab',h.id]))}
  if(m>=eve-30&&!d.mood)add('mood',52,COL.sun,'How does today feel?','',MO.map((x,i)=>[x[0],'mood',i+1]));
  if(m>=eve&&!d.rf)add('close',45,COL.lilac,'Close the day','What went well, and tomorrow’s one thing.',[['Close it','close']]);
  if(m>a+240&&m<z-180){const P=PPL().filter(x=>since(x)!=null&&since(x)>x.e).sort((x,y)=>since(y)/y.e-since(x)/x.e)[0];if(P)add('ppl'+P.id,36,'#ff8fb8',`Call ${P.n}`,`${since(P)} days since you talked.`,[['Talked today','tk',P.id]])}
  const li=cfg.list.find(x=>!x.d&&!(nxS[k+'li'+x.id]>Date.now()));if(li&&m<z-60)add('li'+li.id,30,'#d0d5e4',li.t,'From your list.',[['Done','li',li.id],['Give it a time','lis',li.id]]);
  return L.sort((x,y)=>y.p-x.p);
}
/* habits the planner can see for itself: null means only you know */
function habAuto(h,k){const n=nrm(h.name),d=DY(k);if(/\b(protein)\b|بروتين/.test(n))return(d.protein||0)>=cfg.set.protein;if(/\b(train|training|gym|handball|workout)\b|جيم|تمرين/.test(n))return sess(k).length>0;if(/\b(drink|water|hydrate)\b|مياه|ميه/.test(n))return wR(k)>=1;if(/\bsugar\b|سكر/.test(n))return d.sg===1;if(/\b(creatine|supplements?)\b|كرياتين/.test(n)&&MYS().length)return MYS().every(s=>took(k,s.id));return null}
function habSync(){if(demo&&sel)return;const k=tK();if(!days[k])return;const L=cfg.habits.filter(h=>habAuto(h,k)===true&&!DY(k).h[h.id]&&!(DY(k).hx||{})[h.id]);if(L.length){mutDay(k,d=>{for(const h of L)d.h[h.id]=1});renderHabits()}}
const sgRunY=()=>{let n=0;for(let i=1;i<400;i++){if(DY(key(addD(today(),-i))).sg!==1)break;n++}return n};
let nxF=null;/* the time question, asked inside the card */
const nxTime=()=>{const f=nxF,u=f.t?usual(f.t):[],c=f.m??u[0]??1200,T=[...new Set([...(f.m!=null?[f.m]:[]),...u])].slice(0,4);return`<div class="in1"><div class="k"><i></i>${f.t?'What time?':'What is it?'}<button data-z="x">Back</button></div><div class="bs">${['handball','gym','cardio'].map(t=>`<button class="btn${t===f.t?' pri':''}" data-z="t" data-t="${t}" aria-pressed="${t===f.t}">${TN[t]}</button>`).join('')}</div>${f.t?`${T.length?`<div class="bs">${T.map(m=>`<button class="btn" data-z="m" data-m="${m}">${fmtT(m)}</button>`).join('')}</div>`:''}<form class="bs" id="nxT"><label for="nxI" class="vh">Time</label><input class="in" id="nxI" type="time" required style="flex:1 1 130px;min-height:50px" value="${pad(Math.floor(c/60)%24)}:${pad(Math.round(c%60))}"><button class="btn pri">Set</button></form>`:''}</div>`};
$('#nxt').addEventListener('submit',e=>{e.preventDefault();const m=hm('T'+$('#nxI').value);if(m==null)return;const t=nxF.t;nxF=null;askK=null;setTrain(tK(),t,m)});
function renderNext(){
  if(nxF){const el=$('#nxt'),g='F'+nxF.t;if(el.dataset.s!==g){el.dataset.s=g;el.style.setProperty('--c',COL.coral);el.innerHTML=nxTime()}return}
  const el=$('#nxt'),L=nextUp(),x=L[0],E=essentials(),n=E.filter(e=>e.ok).length;el.classList.toggle('hide',!!sel);
  const nx=!x&&eventsOn(tK()).find(e=>e.start!=null&&upM(e.start)>logM()&&!DY(tK()).done[e.key]),id=x?x.id:'none',sig=JSON.stringify([x,nx&&nx.key,n,nxOpen,L.length]);nxA=x?x.b:[];if(el.dataset.s===sig)return;el.dataset.s=sig;
  el.style.setProperty('--c',x?x.c:COL.mint);
  el.innerHTML=`<div class="in1"><div class="k"><i></i>${x?'Next':'All clear'}${x&&x.b[0][1]!=='later'?'<button data-n="later">Later</button>':''}</div><b class="h">${esc(x?x.h:n===E.length?'The whole day is done':'Nothing needs you now')}</b>${x?(x.s?`<p class="s">${esc(x.s)}</p>`:''):`<p class="s">${nx?`${esc(nx.title)} at ${fmtT(nx.start)} is next.`:logM()>wDay()[1]-90?'Sleep is the best thing left.':'Enjoy it. This card wakes up when something is due.'}</p>`}${x?`<div class="bs">${x.b.map((b,i)=>`<button class="btn${i||x.b.length>3||x.id==='hab'&&x.b.length>1?'':' pri'}" data-n="${i}">${esc(b[0])}</button>`).join('')}</div>`:''}</div><button class="pr" data-n="all" aria-expanded="${nxOpen}"><u>${E.map(e=>`<i class="${e.ok?'on':''}"></i>`).join('')}</u>${n} of ${E.length}</button>${nxOpen?`<div class="nxl">${E.map(e=>`<button data-go="${e.go}" class="${e.ok?'on':''}"><i></i>${e.n}<span>${esc(e.v)}</span></button>`).join('')}</div>`:''}`;
  if(nxId&&nxId!==id){el.classList.remove('swp');void el.offsetWidth;el.classList.add('swp')}nxId=id;
}
const nxLater=(id,h=1.5)=>{const n=Date.now();for(const q in nxS)if(nxS[q]<n)delete nxS[q];nxS[tK()+id]=n+h*36e5;try{localStorage.setItem('planner2027.nx',JSON.stringify(nxS))}catch(e){}renderNext()};
const toEl=(v,s)=>{if(v!==view)go(v);unfold(s);setTimeout(()=>{const x=$(s);(x.closest('.panel')||x).scrollIntoView({block:'center',behavior:RM?'auto':'smooth'})},90)};
/* Today keeps what you act on; everything settled waits under one fold */
let more=false;try{more=localStorage.getItem('planner2027.more')==='1'}catch(e){}
function setMore(v,keep){more=v;$('#v-today').classList.toggle('more',v);$('#moreB').textContent=v?'Show less':'More of today';$('#moreB').setAttribute('aria-expanded',v);if(keep)try{localStorage.setItem('planner2027.more',v?'1':'0')}catch(e){}}
const unfold=s=>{const e=$(s);if(e&&e.closest('.fold')&&!more)setMore(true)};
$('#moreB').addEventListener('click',()=>{plink(3);setMore(!more,1);if(more)renderToday()});
const showAsk=()=>{$('#ask').classList.add('open');toEl('today','#ask')};
const NXG={ci:()=>ciDlg(),ask:()=>showAsk(),tank:()=>toEl('today','#tank'),food:()=>openQL(''),sup:()=>toEl('today','#supT'),one:()=>DY(tK()).one?toEl('today','#oneP'):NX.one(),hab:()=>toEl('today','#habCard'),sug:()=>go('sugar'),mood:()=>toEl('today','#moods'),close:()=>toEl('life','#rfl')};
const NX={
  later:()=>nxLater(nxId),ci:()=>ciDlg(),foc:()=>toEl('life','.cand'),gym:()=>{setBT('train');toEl('body','#gymP')},ql:t=>openQL(t),rev:()=>revDlg(),close:()=>toEl('life','#rfl'),askE:()=>NX.tr(''),same:()=>{const s=askSnap(tK());mutDay(tK(),d=>{d.tp={a:1}});plink(8);buzz(14);renderAll();toast('Confirmed',s)},
  tr:t=>{const p=trainOn(tK())[0];nxF={t:t||(p?evT(p.title):''),m:p?p.start:null};renderNext()},rest:()=>setRest(tK()),w:ml=>addWater(ml,tK()),sup:id=>takeSup(id,$('#nxt')),
  one:()=>askText('The one thing','If only this gets done today','',v=>{mutDay(tK(),d=>{d.one={t:v.slice(0,120),d:0}});renderOne();renderFocus()}),
  oned:()=>{mutDay(tK(),d=>{d.one.d=1;(d.lg=d.lg||{})['w.one']=1});elBurst($('#nxt'),Object.values(COL),60);plink(10);renderOne();renderLife()},
  fo:mn=>{if(foDay())return;mutDay(tK(),d=>{d.ft={s:Date.now(),m:mn,...(d.one&&!d.one.d?{t:d.one.t}:{})}});renderFocus();toEl('life','.cand')},
  evd:(kk,q)=>{const s=askSnap(tK()),e=findInst(kk,q);mutDay(tK(),d=>{d.done[kk]=1;if(e&&isTrain(e)){const t=evT(e.title);if(!sess(tK()).includes(t))d.train=[...d.train.filter(x=>x!=='rest'),t]}});elBurst($('#nxt'),[COL.coral,COL.ink],30);plink(8);buzz(18);renderAll();toast(`${e?e.title:'It'} is done`,s)},
  evx:(kk,q)=>{const k=tK(),s=askSnap(k),e=findInst(kk,q);if(kk[0]==='e')mutDay(q,d=>{d.ev=d.ev.filter(x=>'e:'+x.id!==kk)});else mutCfg(c=>{const r=c.rec.find(x=>'r:'+x.id===kk);if(r)(r.skip=r.skip||[]).push(q)});if(!DY(k).tp)mutDay(k,d=>{d.tp={a:trainOn(k).length||sess(k).length?1:0}});renderAll();toast(`${e?e.title:'It'} is off the plan`,s)},re:i=>{const q=recent()[i];if(q)putFood([{...clone(q.x),id:uid(),at:fAt(tK())}],`${q.x.n} added`,tK())},sug:v=>{setSug(v)},
  hab:id=>{const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.h[id]=1});elBurst($('#nxt'),[COL.mint,COL.ink],18);plink(6);renderHabits();dayChanged();toast('One more done',s)},
  mood:v=>{const s=snapshot(['d'+tK()]);mutDay(tK(),d=>{d.mood=v});plink(v*2);elBurst($('#nxt'),MO[v-1][1],20);renderMood();toast(`Today feels ${MO[v-1][0].toLowerCase()}`,s)},
  tk:id=>{const s=snapshot(['cfg','d'+tK()]);mutCfg(c=>{c.ppl.find(x=>x.id===id).l=tK()});mutDay(tK(),d=>{(d.lg=d.lg||{})['p.talk']=1});renderLife();toast('Close again',s)},
  li:id=>{const s=snapshot(['cfg']);mutCfg(c=>{const x=c.list.find(y=>y.id===id);if(x)x.d=1});elBurst($('#nxt'),COL.mint,16);plink(6);renderList();toast('Done',s)},lis:id=>{const i=cfg.list.find(x=>x.id===id);if(i)openEditor({isNew:true,title:i.t,...slotNow(),dur:60,fromList:i.id})}
};
$('#nxt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const n=b.dataset.n,z=b.dataset.z;if(z){plink(4);if(z==='x')nxF=null;else if(z==='t')nxF={...nxF,t:b.dataset.t};else{const t=nxF.t;nxF=null;askK=null;setTrain(tK(),t,+b.dataset.m);return}renderNext();return}if(!n&&!b.dataset.go)return;if(b.dataset.go){NXG[b.dataset.go]();return}if(n==='all'){nxOpen=!nxOpen;plink(3);renderNext();return}if(n==='later'){plink(1);nxLater(nxId);return}const a=nxA[+n];if(a){buzz(10);NX[a[1]](a[2],a[3]);nxSoon()}});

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
const wkK=o=>key(weekStart(o)),revOff=()=>(today().getDay()-cfg.set.ws+7)%7===6?0:-1,/* a week is only closed on its last day, or after it */revK=()=>wkK(revOff());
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
  $('#rvH').textContent=[rv.o?'Last week':'This week','What it taught you',rv.o?'Three things for this week':'Three things for next week','When do you train?'][rv.i];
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
  closeDlg($('#rvD'));elBurst($('#fab'),Object.values(COL),70);plink(10);buzz([20,60,30]);renderAll();toast(rv.o?'Last week is closed. This one is planned.':'Week closed. The next one is planned.',s)});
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

/* ---------- body in five short pages, not one long one ---------- */
const BT=[['over','Overview'],['train','Training'],['sleep','Sleep'],['best','Weight and bests'],['supp','Supplements']];let bt='over';
function setBT(t,draw=true){bt=t;$('#btabs').innerHTML=BT.map(([i,n])=>`<button data-b="${i}" class="${i===t?'on':''}" aria-pressed="${i===t}">${n}</button>`).join('');document.querySelectorAll('#v-body [data-bt]').forEach(e=>e.classList.toggle('off',e.dataset.bt!==t));if(draw){renderBody();renderSup();renderGym()}}
$('#btabs').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){plink(BT.findIndex(x=>x[0]===b.dataset.b)*2+1);setBT(b.dataset.b);b.isConnected||document.querySelector(`#btabs [data-b="${bt}"]`).scrollIntoView({inline:'center',block:'nearest'})}});

/* ---------- gym log: the set, the weight for next time, the record ---------- */
const GG=['Chest','Back','Shoulders','Legs','Arms','Core'];
/* id, name, muscle group, smallest step in kg, lowest and highest reps, other names */
const EXL=[['bench','Bench press',0,2.5,6,10,'bench'],['incline','Incline dumbbell press',0,2,8,12,'incline'],['chestp','Chest press machine',0,5,8,12,'machine press'],['fly','Cable fly',0,2.5,10,15,'fly|flies|pec deck'],['dip','Dips',0,2.5,6,12,'dip'],['pushup','Push-ups',0,0,10,25,'push up|pushup|pushups'],
['pullup','Pull-ups',1,2.5,5,10,'pull up|pullup|pullups|chin up'],['latp','Lat pulldown',1,5,8,12,'pulldown|lat pull'],['row','Barbell row',1,2.5,6,10,'row|bent over row'],['crow','Seated cable row',1,5,8,12,'cable row|seated row'],['dbrow','Dumbbell row',1,2,8,12,'db row'],['dead','Deadlift',1,5,3,6,'deadlift'],['facep','Face pull',1,2.5,12,20,'face pull|facepull'],
['ohp','Overhead press',2,2.5,5,8,'ohp|shoulder press|military press'],['dbsp','Dumbbell shoulder press',2,2,8,12,'db shoulder press'],['lat','Lateral raise',2,1,12,20,'lateral|side raise|lateral raises'],['extr','External rotation',2,1,12,20,'external rotation|rotator cuff'],
['squat','Squat',3,2.5,5,8,'squats|back squat'],['fsq','Front squat',3,2.5,5,8,'front squat'],['rdl','Romanian deadlift',3,2.5,6,10,'rdl'],['legp','Leg press',3,10,8,15,'leg press'],['bss','Bulgarian split squat',3,2,8,12,'split squat|bulgarian'],['legc','Leg curl',3,2.5,10,15,'leg curl|hamstring curl'],['lege','Leg extension',3,2.5,10,15,'leg extension'],['calf','Calf raise',3,5,10,20,'calf|calves'],['hipt','Hip thrust',3,5,6,12,'hip thrust'],['nord','Nordic curl',3,0,4,10,'nordic|nordics'],
['curl','Biceps curl',4,2,8,12,'curl|curls|bicep curl'],['hamm','Hammer curl',4,2,8,12,'hammer'],['trip','Triceps pushdown',4,2.5,10,15,'pushdown|triceps|tricep'],['skull','Skull crusher',4,2.5,8,12,'skullcrusher|skull crushers'],
['plank','Plank, seconds',5,0,30,90,'plank'],['hang','Hanging leg raise',5,0,8,15,'leg raise|leg raises'],['cabc','Cable crunch',5,5,10,15,'crunch|crunches'],['pall','Pallof press',5,2.5,10,15,'pallof']].map(([id,n,g,st,lo,hi,al])=>({id,n,g,st,lo,hi,al:al.split('|')}));
const EXS=()=>[...EXL,...(cfg.ex||[]).map(x=>({st:2.5,lo:8,hi:12,al:[],...x}))],exOf=id=>EXS().find(x=>x.id===id)||{id,n:id,g:5,st:2.5,lo:8,hi:12,al:[]};
const GRD=[{id:'rp',n:'Push',x:['bench','incline','ohp','lat','trip']},{id:'rl',n:'Pull',x:['pullup','row','latp','facep','curl']},{id:'rg',n:'Legs',x:['squat','rdl','legp','legc','calf']},{id:'rh',n:'Handball strength',x:['squat','pullup','bench','extr','nord','pall']}],GRS=()=>cfg.gr||GRD,BWT=['pullup','dip','pushup','nord','hang','plank'],isBW=x=>!x.st||BWT.includes(x.id);
const lfOf=k=>Array.isArray(DY(k).lf)?DY(k).lf:[],e1=(w,r)=>w>0&&r>0?r===1?w:w*(1+Math.min(r,12)/30):0;
/* where a first set could start, in kg: light on purpose */
const ST0={incline:12,chestp:25,fly:7.5,latp:35,row:40,crow:35,dbrow:16,dead:60,facep:15,ohp:25,dbsp:10,lat:5,extr:3,squat:40,fsq:30,rdl:40,legp:60,bss:8,legc:25,lege:30,calf:30,hipt:40,curl:8,hamm:8,trip:15,skull:15,cabc:20,pall:10,bench:40};
const topW=(id,k0)=>{let b=0;for(const k in days)if(!k0||k<=k0)for(const x of lfOf(k))if(x.x===id)for(const s of x.s)b=Math.max(b,s[0]);return b};
/* a typo here would steer every later session, so a jump has to be said twice */
const wild=(id,w)=>{const t=topW(id);return w>400||(t?w>t*1.25+5:w>200)};
const exFind=t=>{const q=nrm(t).replace(/ (at|for|with)$/,'');return EXS().find(e=>nrm(e.n)===q||e.al.some(a=>nrm(a)===q))||null},exPref=s=>{const n=s.toLowerCase(),i=n.search(/\d/);return i>2&&!!exFind(n.slice(0,i).replace(/[@:\-]/g,' '))};
/* "bench 80x8", "bench 80kg 8,8,7", "bench 3x8 80kg", "bench 80 3x8", "pull ups 10, 8, 6". ask: what is missing or odd */
function liftParse(s){
  const n=s.toLowerCase().replace(/[×*]/g,'x').replace(/(\d),(\d)(?!\d)/g,(m,a,b)=>/kg/.test(s)&&!/\d[, ]+\d+[, ]+\d/.test(s)&&b==='5'?a+'.5':m).replace(/\s+/g,' ').trim(),f=/^(\d{1,3}) (?:x )?([a-z][a-z \-]+)$/.exec(n);
  if(f){const x=exFind(f[2]);return x&&isBW(x)&&+f[1]>=1?{ex:x,s:[[0,+f[1]]]}:null}
  const i=n.search(/\d/);if(i<3)return null;const x=exFind(n.slice(0,i).replace(/[@:\-]/g,' '));if(!x)return null;
  const r=n.slice(i).replace(/\s*kgs?\b/g,'kg').replace(/\s*x\s*/g,'x').replace(/ ?(reps?|sec|s)$/,'').trim(),bw=isBW(x),mx=x.id==='plank'?600:100,nums=t=>t.split(/[ ,\/]+/).filter(Boolean).map(Number);let m;
  const S=(w,L)=>{if(!L.length||L.length>12||L.some(v=>!(v>=1&&v<=mx))||!(w>=0&&w<=500))return{ex:x,ask:'Those numbers do not look like a set'};const o={ex:x,s:L.map(v=>[w,v])};return w&&wild(x.id,w)?{...o,ask:`${w} kg is far above your ${topW(x.id)||'usual'}. Sure?`}:o},l=lastLift(x.id,'9999'),lw=l?Math.max(...l.s.map(q=>q[0])):0;
  if(m=/^(\d{1,2})x(\d{1,3})(?: ?at ?| ?@ ?| )(\d+(?:\.\d+)?)(?:kg)?$/.exec(r))return S(+m[3],Array(+m[1]).fill(+m[2]));
  if(m=/^(\d+(?:\.\d+)?)(?:kg)? (\d{1,2})x(\d{1,3})$/.exec(r))return S(+m[1],Array(+m[2]).fill(+m[3]));
  if(m=/^(\d+(?:\.\d+)?)(kg)?x(\d{1,3})(?:x(\d{1,2}))?$/.exec(r)){if(!m[2]&&!m[4]&&+m[1]<=10){if(bw)return S(0,Array(+m[1]).fill(+m[3]));return lw?{...S(lw,Array(+m[1]).fill(+m[3])),ask:`${m[1]} sets of ${m[3]}, at which weight? Last time it was ${lw} kg`}:{ex:x,ask:`Add the weight, like ${x.al[0]} ${m[1]}x${m[3]} 60kg`}}return S(+m[1],Array(+(m[4]||1)).fill(+m[3]))}
  if(m=/^(\d+(?:\.\d+)?)kg (?:for )?([\d ,\/]+)$/.exec(r))return S(+m[1],nums(m[2]));
  if(m=/^[\d. ,\/]+$/.exec(r)){const L=nums(r);if(bw&&(L[0]<=mx&&(L.length===1||L[0]<=30)))return S(0,L);if(L.length>1&&L[0]>=15&&L.slice(1).every(v=>v<=30))return S(L[0],L.slice(1));return{ex:x,ask:`Add weight and reps, like ${x.al[0]} 80x8`}}return{ex:x,ask:`Write it like ${x.al[0]} 80x8`};
}
const lastLift=(id,k0=tK())=>{for(const k of Object.keys(days).sort().reverse()){if(k>=k0)continue;const e=lfOf(k).find(x=>x.x===id&&x.s.length);if(e)return{k,s:e.s}}return null};
const bestE1=(id,k0)=>{let b=0;for(const k in days){if(k0&&k>=k0)continue;for(const x of lfOf(k))if(x.x===id)for(const[w,r]of x.s)b=Math.max(b,e1(w,r))}return b};
/* reach the top of the rep range on every set, then add the smallest step */
function liftNext(id){const x=exOf(id),l=lastLift(id,gymD());if(!l)return{w:isBW(x)?0:ST0[id]??10,r:x.lo,t:`First time. Pick a weight you could lift ${x.hi+2} times, and stop at ${x.hi}.`};
  const w=Math.max(...l.s.map(s=>s[0])),T=l.s.filter(s=>s[0]===w),mn=Math.min(...T.map(s=>s[1])),low=(wd(tK()).r??50)<34,ls=`Last, ${fmtDate(l.k)}: ${l.s.map(s=>s[0]?`${s[0]}×${s[1]}`:s[1]).join(', ')}.`;
  if(low)return{w,r:Math.max(x.lo,mn-1),t:`${ls} Recovery is low: same weight, one set less.`};if(mn>=x.hi&&x.st&&T.length>1)return{w:w+x.st,r:x.lo,t:`${ls} You own that weight. Try ${w+x.st} kg.`};return{w,r:Math.min(mn+1,x.hi),t:`${ls} ${x.st?'Same weight, o':'O'}ne more rep.`}}
let gxE={},gxK='',rstT=null,rstI=0,gymY=false,gxS=null,gxC=null;/* gymY: writing yesterday, gxS: the set being corrected, gxC: a jump waiting for a second tap */
const gymD=()=>gymY?key(addD(today(),-1)):tK(),RK='planner2027.rest',rstKeep=()=>{try{rstT?localStorage.setItem(RK,JSON.stringify(rstT)):localStorage.removeItem(RK)}catch(e){}};
/* the phone may throw the page away between sets: come back to the same set, with the clock still running */
function gymBack(){try{const r=JSON.parse(localStorage.getItem(RK)||'null');if(r&&Date.now()-r.at<27e5){if(Date.now()-r.at<r.s*1000+6e4){rstT=r;rest()}setBT('train',false);if(!location.hash||VIEWS.includes(location.hash.slice(1)))setTimeout(()=>{go('body',false);renderGym();const e=document.querySelector(`.gx[data-x="${r.x}"]`);if(e)e.scrollIntoView({block:'center'})},60)}}catch(e){}}
function liftAdd(id,w,r,quiet,k=gymD()){
  const s0=quiet?null:snapshot(['d'+k]),x=exOf(id),was=bestE1(id),had=!!lastLift(id);w=Math.round(clamp(+w||0,0,500)*100)/100;r=Math.round(clamp(+r||0,1,600));
  mutDay(k,d=>{d.lf=Array.isArray(d.lf)?d.lf:[];let e=d.lf.find(q=>q.x===id);if(!e)d.lf.push(e={x:id,s:[]});e.s.push([w,r]);if(!whoopHas(k,'gym')&&!d.train.includes('gym'))d.train=[...d.train.filter(q=>q!=='rest'),'gym'];if(!d.tp||d.tp.a===0)d.tp={a:1}});
  gxC=null;gxE[id]={w,r};const pr=had&&e1(w,r)>was+.01;if(quiet)return pr;
  buzz(pr?[20,50,30]:14);plink(pr?10:5);if(pr)elBurst($('#gymP'),[COL.sun,COL.coral,COL.ink],56);if(!gymY){rstT={at:Date.now(),s:cfg.rs||120,x:id};rstKeep();rest()}renderGym();renderTrain();renderAsk();toast(pr?`Record. ${x.n}, ${w} kg × ${r}`:`${w?w+' kg × ':''}${r} logged`,s0);
}
function rest(){clearInterval(rstI);const tick=()=>{const el=$('#rst');if(!rstT){el.classList.add('hide');clearInterval(rstI);return}const l=rstT.s-(Date.now()-rstT.at)/1000;el.classList.remove('hide');el.style.setProperty('--v',clamp(100-l/rstT.s*100,0,100)+'%');$('#rstV').textContent=l>0?`Rest ${Math.floor(l/60)}:${pad(Math.floor(l%60))}`:'Go';if(l<=0&&!rstT.d){rstT.d=1;plink(9);buzz([60,40,60])}el.classList.toggle('go',l<=0);if(l<-60){rstT=null;rstKeep();tick()}};tick();rstI=setInterval(tick,500)}
$('#rst').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='x'){rstT=null;rstKeep()}else{const n=clamp((cfg.rs||120)+ +b.dataset.r,30,300);mutCfg(c=>{c.rs=n});if(rstT){rstT.s=n;rstT.d=0;rstKeep()}}rest()});
function renderGym(){
  if(bt!=='train'&&view==='body')return;const k=gymD(),L=lfOf(k);$('#gymDay').innerHTML=[['Today',0],['Yesterday',1]].map(([n,v])=>`<button data-gy="${v}" class="${+gymY===v?'on':''}" aria-pressed="${+gymY===v}">${n}</button>`).join('');if(gxK!==k){gxK=k;gxE={}}const act=document.activeElement,box=$('#gymX');if(box.contains(act)&&act.tagName==='INPUT')act.blur();
  $('#gymS').textContent=L.length?`${L.reduce((a,x)=>a+x.s.length,0)} set${L.reduce((a,x)=>a+x.s.length,0)===1?'':'s'}, ${NF(L.reduce((a,x)=>a+x.s.reduce((b,s)=>b+s[0]*s[1],0),0))} kg moved`:'';
  $('#gymR').innerHTML=GRS().map(r=>`<button data-r="${esc(r.id)}">${esc(r.n)}</button>`).join('')+(L.length?'<button data-r="+">Save as routine</button>':'');
  box.innerHTML=L.map((q,i)=>{const x=exOf(q.x),n=liftNext(q.x),v=gxE[q.x]||n,b=bestE1(q.x,k);let hi=b;return`<div class="gx" data-x="${esc(q.x)}"><div class="gxh"><b>${esc(x.n)}</b><button class="ico" style="background:none;box-shadow:none;color:var(--mute)" data-rm="${i}" aria-label="Remove ${esc(x.n)}">×</button></div><div class="sub">${esc(n.t)}</div>${q.s.length?`<div class="gxs">${q.s.map(([w,r],j)=>{const e=e1(w,r),p=b&&e>hi+.01;if(p)hi=e;return`<button data-s="${j}" class="${p?'pr':''}${gxS&&gxS.id===q.x&&gxS.j===j?' ed':''}" aria-label="Set ${j+1}: ${w} kg times ${r}. Tap to correct">${w?`${w} × `:''}${r}</button>`}).join('')}</div>`:''}<div class="gxe">${x.st?`<div class="gxn"><button data-d="w" data-n="${-x.st}" aria-label="Lighter">−</button><label>${isBW(x)?'added kg':'kg'}<input data-f="w" type="number" inputmode="decimal" step="any" min="0" max="500" value="${v.w}"></label><button data-d="w" data-n="${x.st}" aria-label="Heavier">+</button></div>`:'<div class="sub" style="align-self:center">Body weight</div>'}<div class="gxn"><button data-d="r" data-n="-1" aria-label="Fewer">−</button><label>${x.id==='plank'?'sec':'reps'}<input data-f="r" type="number" inputmode="numeric" min="1" max="600" value="${v.r}"></label><button data-d="r" data-n="1" aria-label="More">+</button></div><button class="btn pri" data-log>${gxC===q.x?`${v.w} kg? Tap again`:gxS&&gxS.id===q.x?`Save set ${gxS.j+1}`:`Log set ${q.s.length+1}`}</button>${gxS&&gxS.id===q.x?'<div class="gxb"><button class="btn sm" data-sd>Delete this set</button><button class="btn sm ghost" data-sx>Cancel</button></div>':''}</div></div>`}).join('')||'<div class="empty">Pick a routine above or add one exercise. It remembers every weight and tells you what to lift next time.</div>';
  $('#gymA').innerHTML='<option value="">Add an exercise</option>'+GG.map((g,i)=>`<optgroup label="${g}">${EXS().filter(x=>x.g===i&&!L.some(q=>q.x===x.id)).map(x=>`<option value="${esc(x.id)}">${esc(x.n)}</option>`).join('')}</optgroup>`).join('')+'<option value="+">A new exercise…</option>';renderLifts();
}
$('#gymX').addEventListener('click',e=>{const b=e.target.closest('button'),p=e.target.closest('.gx');if(!b||!p)return;const id=p.dataset.x,f=n=>p.querySelector(`[data-f="${n}"]`),d=b.dataset;
  if(d.d){const i=f(d.d);gxC=null;i.value=Math.round(clamp((parseFloat(i.value)||0)+ +d.n,d.d==='r'?1:0,600)*100)/100;gxE[id]={w:f('w')?+f('w').value:0,r:+f('r').value};plink(3);return}
  const K=gymD();
  if(d.log!=null){const r=Math.round(+f('r').value),w=f('w')?+f('w').value||0:0,X=exOf(id);if(!(r>0))return f('r').focus();if(!w&&!isBW(X)){toast('Put the weight in first');f('w').focus();return}
    if(w&&wild(id,w)&&gxC!==id){gxC=id;gxE[id]={w,r};renderGym();buzz([30,40,30]);toast(`${w} kg is far above ${topW(id)?`your ${topW(id)} kg`:'a first set'}. Tap again if it is right`);return}
    if(gxS&&gxS.id===id){const s=snapshot(['d'+K]),j=gxS.j;mutDay(K,x=>{x.lf.find(q=>q.x===id).s[j]=[Math.min(500,w),r]});gxS=null;gxC=null;delete gxE[id];renderGym();toast(`Set ${j+1} corrected`,s);return}liftAdd(id,w,r);return}
  if(d.s!=null){const j=+d.s;if(gxS&&gxS.id===id&&gxS.j===j){gxS=null;delete gxE[id]}else{const q=lfOf(K).find(x=>x.x===id).s[j];gxS={id,j};gxE[id]={w:q[0],r:q[1]}}gxC=null;plink(3);renderGym();return}
  if(d.sx!=null){gxS=null;delete gxE[id];renderGym();return}
  const s=snapshot(['d'+K]);if(d.sd!=null){const j=gxS.j;gxS=null;delete gxE[id];mutDay(K,x=>{x.lf.find(q=>q.x===id).s.splice(j,1)})}else if(d.rm!=null)mutDay(K,x=>{x.lf.splice(+d.rm,1)});else return;gxS=null;renderGym();toast(d.sd!=null?'Set deleted':'Exercise removed',s)});
$('#gymDay').addEventListener('click',e=>{const b=e.target.closest('[data-gy]');if(b){gymY=b.dataset.gy==='1';gxE={};gxS=gxC=null;plink(3);renderGym()}});
$('#gymX').addEventListener('input',e=>{const p=e.target.closest('.gx');if(p){const w=p.querySelector('[data-f="w"]');gxE[p.dataset.x]={w:w?+w.value||0:0,r:+p.querySelector('[data-f="r"]').value||1}}});
$('#gymX').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.closest('.gx').querySelector('[data-log]').click()}});
const gymAdd=ids=>{mutDay(gymD(),d=>{d.lf=Array.isArray(d.lf)?d.lf:[];for(const id of ids)if(!d.lf.some(x=>x.x===id))d.lf.push({x:id,s:[]})});plink(6);renderGym()};
$('#gymR').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='+'){askText('Save as routine','Name','',v=>{const x=lfOf(gymD()).map(q=>q.x);mutCfg(c=>{c.gr=[...(c.gr||clone(GRD)).filter(r=>r.n.toLowerCase()!==v.toLowerCase()),{id:uid(),n:v.slice(0,30),x}]});renderGym();toast(`${v} is saved`)});return}gymAdd(GRS().find(r=>r.id===b.dataset.r).x)});
$('#gymA').addEventListener('change',e=>{const v=e.target.value;if(!v)return;if(v==='+'){e.target.value='';$('#nxN').value='';$('#nxD').showModal();return}gymAdd([v])});
DLG('nxD',`<h3>A new exercise</h3><label>Name<input class="in" id="nxN" maxlength="40" required autocomplete="off"></label><div class="two"><label>Muscle<select class="in" id="nxG">${GG.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select></label><label>Goes up by<select class="in" id="nxW"><option value="1">1 kg</option><option value="2">2 kg</option><option value="2.5" selected>2.5 kg</option><option value="5">5 kg</option><option value="0">Body weight</option></select></label></div><div class="dfoot"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Add</button></div>`);
$('#nxD [data-x]').addEventListener('click',()=>closeDlg($('#nxD')));$('#nxD form').addEventListener('submit',e=>{e.preventDefault();const n=$('#nxN').value.trim();if(!n)return;const id='c'+uid();mutCfg(c=>{(c.ex=c.ex||[]).push({id,n,g:+$('#nxG').value,st:+$('#nxW').value})});closeDlg($('#nxD'));gymAdd([id])});
function renderLifts(){
  const H={};for(const k of Object.keys(days).sort())for(const x of lfOf(k)){const b=Math.max(0,...x.s.map(s=>e1(s[0],s[1])));if(b)(H[x.x]=H[x.x]||[]).push({k,v:b})}
  const L=Object.entries(H).filter(([,p])=>p.length>1).sort((a,b)=>b[1].length-a[1].length).slice(0,8);
  $('#lftL').innerHTML=L.length?L.map(([id,P])=>{const p=P.slice(-14),lo=Math.min(...p.map(q=>q.v)),hi=Math.max(...p.map(q=>q.v)),X=i=>4+i/(p.length-1)*84,Y=v=>29-(v-lo)/((hi-lo)||1)*24,l=p[p.length-1],f=p[0],df=l.v-f.v;return`<div><span><b>${esc(exOf(id).n)}</b><span class="sub">${Math.abs(df)<.5?'steady':`${df>0?'up':'down'} ${Math.abs(df).toFixed(1)} kg`} since ${fmtDate(f.k)}</span></span><svg viewBox="0 0 92 34" aria-hidden="true"><path d="M${p.map((q,i)=>`${X(i).toFixed(1)} ${Y(q.v).toFixed(1)}`).join('L')}" fill="none" stroke="${df>=-.5?COL.mint:COL.sun}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(p.length-1)}" cy="${Y(l.v)}" r="4.5" fill="#fff"/></svg><div class="num">${Math.round(l.v)}<small>kg</small></div></div>`}).join('')+'<p class="sub" style="margin:8px 0 0">Estimated one-rep max, from your best set each day.</p>':'<div class="empty">Two sessions with the same exercise and its line starts here.</div>';
  const V=GG.map((g,i)=>[g,lastK(7).reduce((a,k)=>a+lfOf(k).filter(x=>exOf(x.x).g===i).reduce((b,x)=>b+x.s.length,0),0)]);
  $('#volL').innerHTML=V.map(([g,n])=>`<div class="dr"><span><b>${g}</b></span><span class="tube" style="--c:${n>=10?COL.mint:n?COL.sun:COL.dim||'#59627e'}"><i style="width:${n?clamp(n*6.66,6,100):0}%"></i><u></u></span><span class="v">${n} ${n===1?'set':'sets'}</span></div>`).join('')+'<p class="sub" style="margin:4px 0 0">The white line is 10 sets a week. A common aim: <a href="https://pubmed.ncbi.nlm.nih.gov/27433992/" target="_blank" rel="noopener" style="color:inherit">more weekly sets went with more growth</a> across 15 studies. In season, holding what you have takes less.</p>';
}

/* ---------- numbers for 2027: a goal you can count, and whether you are on pace ---------- */
const wDays=(a,b,f)=>{let s=0;for(const k in days)if(k>=a&&k<=b)s+=f(k)||0;return s},dSet=(a,b)=>[...new Set([...Object.keys(days),...Object.keys(W.d),...Object.keys(W.wo)])].filter(k=>k>=a&&k<=b);
const TGM={
  sess:{n:'Training sessions',c:COL.coral,f:k=>sess(k).length,all:1},hb:{n:'Handball sessions',c:COL.coral,f:k=>sess(k).includes('handball')?1:0,all:1},gym:{n:'Gym sessions',c:COL.coral,f:k=>sess(k).includes('gym')?1:0,all:1},
  water:{n:'Full water days',c:COL.sky,f:k=>wR(k)>=1?1:0},clean:{n:'Days without added sugar',c:COL.mint,f:k=>DY(k).sg===1?1:0},prot:{n:'Days on protein',c:COL.sun,f:k=>(DY(k).protein||0)>=cfg.set.protein?1:0},
  green:{n:'Green recoveries',c:COL.mint,f:k=>wd(k).r>=67?1:0,all:1},foc:{n:'Hours of focus',c:COL.sky,f:k=>(DY(k).fo||0)/60},pages:{n:'Pages read',c:COL.lilac,f:k=>DY(k).pg||0},close:{n:'Days closed',c:COL.lilac,f:k=>DY(k).rf?1:0},
  own:{n:'My own count',c:COL.sun,own:1},kg:{n:'Weight',u:' kg',c:COL.sun,dc:1,to:()=>{const L=Object.keys(days).filter(k=>days[k].w>0).sort().slice(-3);return L.length?mean(L.map(k=>days[k].w)):kgAt(tK())}},e1:{n:'One-rep max',u:' kg',c:COL.coral,to:x=>bestE1(x.x)||null},age:{n:'WHOOP Age',c:COL.mint,dc:1,to:()=>{const a=(cfg.wa||[]).slice().sort((p,q)=>p.k<q.k?-1:1).pop();return a?a.a:null}},sleep:{n:'Sleep a night',u:'h',c:COL.lilac,dc:1,av:k=>sleepFor(k).v}
};
const TGS=()=>cfg.tg||[],tgSum=(M,a,b)=>dSet(a,b).reduce((s,k)=>s+(M.f(k)||0),0),tgN=x=>x.k==='own'?x.n||'My own count':x.k==='e1'?`${exOf(x.x).n}, one-rep max`:TGM[x.k].n;
function tgState(x){
  const M=TGM[x.k],t=tK(),a=x.from,b=x.by,L=Math.max(1,daysBetween(pk(a),pk(b))+1),el=clamp(daysBetween(pk(a),today())+1,0,L),wait=t<a,wl=Math.max(.2,(L-el)/7);
  if(M.to){const v=M.to(x);if(v==null)return{v:null,p:0,q:0,s:'Shows up with your first reading.'};const s0=x.s??v,tot=x.t-s0,p=tot?clamp((v-s0)/tot,0,1):1,q=clamp(el/L,0,1),left=Math.abs(x.t-v),done=tot<0?v<=x.t:v>=x.t;return{v,p,q,ok:done||p>=q-.05,s:done?'Reached.':`${left.toFixed(1)}${M.u||''} to go${wait?'':`, ${p>=q-.02?'on pace':'behind pace'}`}.`}}
  if(M.av){const V=dSet(a,b).map(M.av).filter(v=>v!=null);if(!V.length)return{v:null,p:0,q:null,s:wait?'Starts 1 January.':'Shows up with your first night.'};const v=mean(V);return{v,p:clamp(v/x.t,0,1),q:null,ok:v>=x.t-.05,s:v>=x.t-.05?'On target.':`${Math.round((x.t-v)*60)} minutes a night short.`}}
  const v=M.own?(x.v||0):tgSum(M,a,b),ex=x.t*el/L,df=v-ex,per=Math.max(0,x.t-v)/wl,r=per>=10?Math.round(per):Math.round(per*10)/10;return{v,p:clamp(v/x.t,0,1),q:wait?null:ex/x.t,ok:df>=-.5||el<=14&&L>60,s:v>=x.t?'Done. Everything now is extra.':wait?`Starts ${fmtDate(a).slice(4)}. That is ${r} a week.`:el<=14&&L>60?`Just started. ${r} a week gets you there.`:`${Math.abs(df)<1?'Right on pace':`${Math.round(Math.abs(df))} ${df>0?'ahead':'behind'}`}, ${r} a week from here.`};
}
function renderTg(){
  const L=TGS();$('#tgA').classList.toggle('hide',L.length>=10);
  $('#tgL').innerHTML=L.length?L.map(x=>{const M=TGM[x.k];if(!M)return'';const s=tgState(x),dc=M.dc||0;return`<button class="tgc" data-t="${esc(x.id)}" style="--c:${s.ok===false?COL.sun:M.c}"><b>${esc(tgN(x))}</b><div class="num">${s.v==null?'–':s.v.toFixed(dc)}<small>${M.to?'to':'of'} ${(+x.t).toFixed(dc)}${M.u||''}</small></div><span class="tgb"><i style="width:${s.p*100}%"></i>${s.q!=null?`<u style="left:${clamp(s.q*100,0,100)}%"></u>`:''}</span><span class="w">${esc(s.s)}</span></button>`}).join(''):'';
  const have=new Set(L.map(x=>x.k)),a=key(addD(today(),-29)),t=tK(),C=['sess','water','clean','hb','green','close'].filter(k=>!have.has(k)).map(k=>{const n=tgSum(TGM[k],a,t),y=Math.round((k==='sess'?Math.min(420,n?Math.max(20,n/30*365*1.1):150):Math.min(k==='water'?290:300,n?Math.max(20,n/30*365*1.1):k==='hb'?60:120))/10)*10;return[k,y,n]}).slice(0,L.length>3?0:4);
  $('#tgS').innerHTML=C.length?`<div class="sub" style="margin:${L.length?16:0}px 0 10px">${L.length?'Add another':'Pick one and it counts itself from what you already log. Sized from your last 30 days, with room for bad ones:'}</div><div class="chips">${C.map(([k,y,n])=>`<button class="chip ex" data-k="${k}" data-y="${y}"><b>${y} ${TGM[k].n.toLowerCase()}</b><em>${n} last month</em></button>`).join('')}</div>`:'';
}
const YR=()=>Math.max(2027,today().getFullYear());
$('#tgS').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const s=snapshot(['cfg']);mutCfg(c=>{(c.tg=c.tg||[]).push({id:uid(),k:b.dataset.k,t:+b.dataset.y,from:`${YR()}-01-01`,by:`${YR()}-12-31`})});elBurst(b,[TGM[b.dataset.k].c,COL.ink],20);plink(7);renderTg();toast('Counting from 1 January. Tap it to change',s)});
DLG('tgD',`<h3 id="tgH"></h3><label>What<select class="in" id="tgK">${Object.entries(TGM).map(([k,m])=>`<option value="${k}">${m.n}</option>`).join('')}</select></label><label id="tgNL">Call it<input class="in" id="tgN" maxlength="40" autocomplete="off" placeholder="Goals scored"></label><label id="tgXL">Exercise<select class="in" id="tgX"></select></label><div class="two"><label>Target<input class="in" id="tgT" type="number" step="any" min="0.1" inputmode="decimal" required></label><label>By<input class="in" id="tgBy" type="date" required></label></div><div id="tgO" class="row" style="flex-wrap:wrap"></div><div class="sub" id="tgI"></div><div class="dfoot"><div class="l"><button type="button" class="btn sm ghost" id="tgDel">Delete</button></div><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Save</button></div>`);
let tgE=null;
const tgF=()=>{const k=$('#tgK').value,M=TGM[k];$('#tgNL').classList.toggle('hide',k!=='own');$('#tgXL').classList.toggle('hide',k!=='e1');const v=M.to?M.to({x:$('#tgX').value}):null,a=key(addD(today(),-29));$('#tgI').textContent=M.to?(v!=null?`You are at ${v.toFixed(M.dc||0)}${M.u||''} now.`:'No reading yet.'):M.av?(()=>{const x=mean(dSet(a,tK()).map(M.av).filter(q=>q!=null));return x!=null?`Last 30 days: ${x.toFixed(1)}${M.u||''}.`:''})():M.own?'You add to this one by hand.':`Last 30 days: ${Math.round(tgSum(M,a,tK()))}. Counts by itself.`};
function tgDlg(x){tgE=x||null;$('#tgH').textContent=x?tgN(x):'A number for '+YR();$('#tgX').innerHTML=EXS().filter(e=>e.st).map(e=>`<option value="${esc(e.id)}">${esc(e.n)}</option>`).join('');$('#tgK').value=x?x.k:'sess';$('#tgK').disabled=!!x;$('#tgX').value=x&&x.x||'bench';$('#tgN').value=x&&x.n||'';$('#tgT').value=x?x.t:'';$('#tgBy').value=x?x.by:`${YR()}-12-31`;$('#tgDel').classList.toggle('hide',!x);$('#tgO').innerHTML=x&&x.k==='own'?[-1,1,5,10].map(n=>`<button type="button" class="btn sm" data-n="${n}">${n>0?'+':'−'}${Math.abs(n)}</button>`).join('')+`<span class="sub">now ${x.v||0}</span>`:'';tgF();$('#tgD').showModal()}
$('#tgK').addEventListener('change',tgF);$('#tgX').addEventListener('change',tgF);$('#tgA').addEventListener('click',()=>tgDlg());$('#tgL').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){plink(4);tgDlg(TGS().find(x=>x.id===b.dataset.t))}});
$('#tgD [data-x]').addEventListener('click',()=>closeDlg($('#tgD')));$('#tgO').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;mutCfg(c=>{const x=c.tg.find(q=>q.id===tgE.id);x.v=Math.max(0,(x.v||0)+ +b.dataset.n)});tgE=TGS().find(q=>q.id===tgE.id);$('#tgO span').textContent=`now ${tgE.v}`;plink(6);renderTg()});
$('#tgDel').addEventListener('click',()=>{const s=snapshot(['cfg']);mutCfg(c=>{c.tg=c.tg.filter(x=>x.id!==tgE.id)});closeDlg($('#tgD'));renderTg();toast('Number removed',s)});
$('#tgD form').addEventListener('submit',e=>{e.preventDefault();const k=$('#tgK').value,t=+$('#tgT').value,by=$('#tgBy').value,M=TGM[k];if(!(t>0)||!isD(by))return;const from=tgE?tgE.from:by<`${YR()}-01-01`||M.to?tK():`${YR()}-01-01`;if(by<=from){$('#tgI').textContent='Pick a later date.';return}const s=snapshot(['cfg']);mutCfg(c=>{c.tg=c.tg||[];const o={k,t,by,from,...(k==='own'?{n:$('#tgN').value.trim()||'My own count'}:{}),...(k==='e1'?{x:$('#tgX').value}:{})};const old=tgE&&c.tg.find(x=>x.id===tgE.id);if(old)Object.assign(old,o);else c.tg.push({id:uid(),...o,...(M.to?{s:M.to(o)??undefined}:{})})});closeDlg($('#tgD'));plink(8);renderTg();toast('Saved',s)});

/* ---------- month by month ---------- */
function renderMon(){
  const y=heatYear||today().getFullYear(),t=tK(),R=[];for(let m=0;m<12;m++){const a=`${y}-${pad(m+1)}-01`,b=`${y}-${pad(m+1)}-31`;if(a>t)break;const K=dSet(a,b).filter(k=>k<=t);if(!K.length)continue;const n=b<t?new Date(y,m+1,0).getDate():pk(t).getDate(),A=f=>{const v=K.map(f).filter(x=>x!=null);return v.length?mean(v):null};R.push([MN[m],[K.reduce((s,k)=>s+sess(k).length,0),v=>clamp(v/(cfg.set.train*n/7),0,1),COL.coral],[A(k=>wd(k).r),v=>v/100,COL.mint,'%'],[A(k=>sleepFor(k).v),v=>clamp((v-5)/3.5,0,1),COL.lilac,'h',1],[K.filter(k=>wR(k)>=1).length,v=>v/n,COL.sky],[A(k=>DY(k).mood||null),v=>(v-1)/4,COL.sun,'',1]])}
  $('#monP').classList.toggle('hide',!R.length);$('#monT').innerHTML=`<thead><tr><th><span class="vh">Month</span></th>${['Trained','Ready','Sleep','Water','Mood'].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${R.reverse().map(([n,...C])=>`<tr><th scope="row">${n}</th>${C.map(([v,f,c,u='',dc=0])=>v==null||!v?'<td class="z">–</td>':`<td style="background:color-mix(in srgb,${c} ${Math.round(48+f(v)*52)}%,#c3cbe6)">${v.toFixed(dc)}${u}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
setBT('over',false);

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
function moveInst(i,nk,ns,nd){
  const ids=new Set(['d'+i.date,'d'+nk]);if(i.kind==='r')ids.add('cfg');
  const snap=snapshot([...ids]);const now=Date.now();
  if(i.kind==='e'){
    const from=days[i.date]||(days[i.date]=newDay());const ev=from.ev.find(x=>x.id===i.id);if(!ev){renderAll();return}
    const wasDone=from.done[i.key];
    if(nk===i.date){ev.start=ns;ev.dur=nd}
    else{from.ev=from.ev.filter(x=>x.id!==i.id);delete from.done[i.key];const to=days[nk]||(days[nk]=newDay());to.ev.push({...ev,start:ns,dur:nd});if(wasDone)to.done[i.key]=1;to.t=now;dirty.add('d'+nk)}
    from.t=now;dirty.add('d'+i.date);
    toast(`Moved to ${fmtDate(nk)}, ${fmtT(ns)}`,snap);
  }else{
    const r=cfg.rec.find(x=>x.id===i.id);if(!r){renderAll();return}
    if(!r.skip.includes(i.date))r.skip.push(i.date);cfg.t=now;dirty.add('cfg');
    const from=days[i.date];const wasDone=from&&from.done[i.key];
    if(from&&wasDone){delete from.done[i.key];from.t=now;dirty.add('d'+i.date)}
    const to=days[nk]||(days[nk]=newDay());const nid=uid();to.ev.push({id:nid,title:r.title,start:ns,dur:nd});if(wasDone)to.done['e:'+nid]=1;to.t=now;dirty.add('d'+nk);
    toast(`Moved this one only. "${r.title}" still repeats.`,snap);
  }
  saveLocal();setSync();schedule();renderAll();
}

$('#cal').addEventListener('click',e=>{
  if(Date.now()-lastDragEnd<300)return;const ad=e.target.closest('.adev');if(ad){const i=findInst(ad.dataset.k,ad.dataset.d);if(i)openEditor(i);return}
  if(e.target.closest('.ev'))return;const c=e.target.closest('.col');if(!c)return;openEditor({isNew:true,title:'',date:c.dataset.d,start:clamp(Math.floor((e.clientY-c.getBoundingClientRect().top)/HPX()*2)*30,0,1410),dur:60});
});
const goWk=n=>{weekOff=n;renderCal();renderWeekF();renderNums();if(!RM)$('#calBody').animate([{opacity:.2,transform:`translateX(${n>=0?18:-18}px)`},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})};
$('#wkPrev').addEventListener('click',()=>goWk(weekOff-1));$('#wkNext').addEventListener('click',()=>goWk(weekOff+1));$('#wkNow').addEventListener('click',()=>{goWk(0);scrollCal()});
$('#evNew').addEventListener('click',()=>openEditor({isNew:true,title:'',...(weekOff===0?slotNow():{date:key(weekStart(weekOff)),start:1080}),dur:60}));
const scrollCal=()=>{const sc=$('#calScroll'),n=realM()/60;sc.scrollTop=clamp(n-4,0,16)*HPX();const t=document.querySelector('#calBody .col.td');sc.scrollLeft=t&&sc.scrollWidth>sc.clientWidth?Math.max(0,t.offsetLeft-62):0};
$('#clrSamp').addEventListener('click',()=>{const s=snapshot(['cfg']);mutCfg(c=>{c.rec=c.rec.filter(r=>!r.s)});renderAll();toast('Examples cleared',s)});

/* ---------- event editor ---------- */
let edit=null;
const DUR=[15,30,45,60,75,90,120,150,180,240,300,360,480];
const dlg=$('#evDlg');
function openEditor(i){
  edit=i;
  $('#evH').textContent=i.isNew?'New event':i.kind==='r'?'Repeating event':'Edit event';
  $('#evTitle').value=i.title||'';$('#evDate').value=i.date;
  const allD=i.start==null&&!i.isNew;$('#evAll').checked=allD;
  const st=i.start!=null?i.start:540;$('#evStart').value=`${pad(Math.floor(st/60))}:${pad(st%60)}`;
  const dd=i.dur||60;const opts=DUR.includes(dd)?DUR:[...DUR,dd].sort((a,b)=>a-b);
  $('#evDur').innerHTML=opts.map(m=>`<option value="${m}"${m===dd?' selected':''}>${fmtDur(m)}</option>`).join('');
  const rep=i.kind==='r'?(i.days.length===7?'daily':'custom'):'none';$('#evRep').value=rep;
  const sel=i.kind==='r'?i.days:[pk(i.date).getDay()];
  const order=Array.from({length:7},(_,n)=>(cfg.set.ws+n)%7);
  $('#evDays').innerHTML=order.map(n=>`<button type="button" data-n="${n}" class="${sel.includes(n)?'on':''}" aria-pressed="${sel.includes(n)}">${DN[n]}</button>`).join('');
  $('#evDel').classList.toggle('hide',!!i.isNew);
  $('#evDel').textContent=i.kind==='r'?'Delete all repeats':'Delete';
  $('#evSkip').classList.toggle('hide',i.kind!=='r');
  syncEd();
  try{dlg.showModal()}catch(_){dlg.setAttribute('open','')}
  if(i.isNew)setTimeout(()=>$('#evTitle').focus(),30);
}
function syncEd(){$('#evTimeRow').classList.toggle('hide',$('#evAll').checked);$('#evDur').disabled=$('#evAll').checked;$('#evDays').classList.toggle('hide',$('#evRep').value!=='custom')}
$('#evAll').addEventListener('change',syncEd);$('#evRep').addEventListener('change',syncEd);
$('#evDays').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'))});
const closeDlg=d=>{try{d.close()}catch(_){d.removeAttribute('open')}};
$('#evCancel').addEventListener('click',()=>closeDlg(dlg));
$('#evForm').addEventListener('submit',e=>{
  e.preventDefault();if(!edit)return;
  const title=$('#evTitle').value.trim().slice(0,120);if(!title){$('#evTitle').focus();return}
  const date=$('#evDate').value;if(!/^\d{4}-\d\d-\d\d$/.test(date)){$('#evDate').focus();return}
  const all=$('#evAll').checked;let start=null;
  if(!all){const v=$('#evStart').value;if(!/^\d\d:\d\d/.test(v)){$('#evStart').focus();return}start=(+v.slice(0,2))*60+(+v.slice(3,5))}
  const dur=+$('#evDur').value||60,rep=$('#evRep').value;
  let rdays=rep==='daily'?[0,1,2,3,4,5,6]:[...$('#evDays').querySelectorAll('.on')].map(b=>+b.dataset.n);
  if(rep==='custom'&&!rdays.length)rdays=[pk(date).getDay()];
  const i=edit,ids=new Set(['cfg','d'+date]);if(i.date)ids.add('d'+i.date);
  const snap=snapshot([...ids]),now=Date.now();
  const removeOld=()=>{if(i.isNew)return;if(i.kind==='e'){const d=days[i.date];if(d){d.ev=d.ev.filter(x=>x.id!==i.id);delete d.done[i.key];d.t=now;dirty.add('d'+i.date)}}else{cfg.rec=cfg.rec.filter(x=>x.id!==i.id);cfg.t=now;dirty.add('cfg')}};
  if(rep==='none'){
    if(i.kind==='e'&&!i.isNew&&i.date===date){const d=days[date];const ev=d&&d.ev.find(x=>x.id===i.id);if(ev){ev.title=title;ev.start=start;ev.dur=dur;d.t=now;dirty.add('d'+date)}}
    else{const wasDone=!i.isNew&&i.kind==='e'&&days[i.date]&&days[i.date].done[i.key];removeOld();const d=days[date]||(days[date]=newDay());const nid=i.kind==='e'&&!i.isNew?i.id:uid();d.ev.push({id:nid,title,start,dur});if(wasDone)d.done['e:'+nid]=1;d.t=now;dirty.add('d'+date)}
  }else{
    if(i.kind==='r'&&!i.isNew){const r=cfg.rec.find(x=>x.id===i.id);if(r){r.title=title;r.start=start;r.dur=dur;r.days=rdays;delete r.s;if(date<r.from)r.from=date}cfg.t=now;dirty.add('cfg')}
    else{removeOld();cfg.rec.push({id:uid(),title,days:rdays,start,dur,from:date,skip:[]});cfg.t=now;dirty.add('cfg')}
  }
  if(i.fromList){cfg.list=cfg.list.filter(x=>x.id!==i.fromList);cfg.t=now;dirty.add('cfg')}
  closeDlg(dlg);saveLocal();setSync();schedule();renderAll();
  if(i.isNew)plink(5);toast(i.isNew?`Added ${title}`:'Saved',snap);
});
$('#evDel').addEventListener('click',()=>{
  const i=edit;if(!i||i.isNew)return;const snap=snapshot(['cfg','d'+i.date]);const now=Date.now();
  if(i.kind==='e'){const d=days[i.date];if(d){d.ev=d.ev.filter(x=>x.id!==i.id);delete d.done[i.key];d.t=now;dirty.add('d'+i.date)}}
  else{cfg.rec=cfg.rec.filter(x=>x.id!==i.id);cfg.t=now;dirty.add('cfg')}
  closeDlg(dlg);saveLocal();setSync();schedule();renderAll();toast(`Deleted ${i.title}`,snap);
});
$('#evSkip').addEventListener('click',()=>{
  const i=edit;if(!i||i.kind!=='r')return;const snap=snapshot(['cfg']);
  mutCfg(c=>{const r=c.rec.find(x=>x.id===i.id);if(r&&!r.skip.includes(i.date))r.skip.push(i.date)});
  closeDlg(dlg);renderAll();toast(`Skipped ${i.title} on ${fmtDate(i.date)}`,snap);
});

/* ---------- text dialog ---------- */
let txtCb=null;const tdlg=$('#txtDlg');
function askText(h,l,v,cb){$('#txtH').textContent=h;$('#txtL').textContent=l;$('#txtIn').value=v||'';txtCb=cb;try{tdlg.showModal()}catch(_){tdlg.setAttribute('open','')}setTimeout(()=>$('#txtIn').select(),30)}
$('#txtForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#txtIn').value.trim().slice(0,120);if(!v)return;closeDlg(tdlg);const cb=txtCb;txtCb=null;if(cb)cb(v)});
$('#txtCancel').addEventListener('click',()=>{txtCb=null;closeDlg(tdlg)});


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

/* ---------- settings ---------- */
const sdlg=$('#setDlg');
function openSettings(){
  const S=cfg.set;$('#sWater').value=S.water/4;$('#sProt').value=S.protein;$('#sTrain').value=S.train;$('#sClock').value=String(S.clock);$('#sWs').value=String(S.ws);$('#sWe').value=S.we.join(',');$('#sRoll').value=String(S.roll);$('#sSex').value=S.sex;$('#sJson').value='';
  $('#sInfo').textContent=mode==='local'?'Saved on this device only.':'Saved to your Claude account, private to you, on every device.';
  try{sdlg.showModal()}catch(_){sdlg.setAttribute('open','')}
}
$('#setBtn').addEventListener('click',openSettings);
$('#sCancel').addEventListener('click',()=>closeDlg(sdlg));
$('#setForm').addEventListener('submit',e=>{
  e.preventDefault();const snap=snapshot(['cfg']);
  mutCfg(c=>{const n=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?clamp(v,a,b):d};c.set.water=n($('#sWater').value*4,2,24,16);if(DY(tK()).wg)setTimeout(()=>{mutDay(tK(),d=>{d.wg=cfg.set.water});renderWater()},0);c.set.protein=n($('#sProt').value,10,500,180);c.set.train=n($('#sTrain').value,1,14,5);c.set.clock=+$('#sClock').value===24?24:12;c.set.roll=clamp(+$('#sRoll').value||0,0,6);c.set.sex=$('#sSex').value==='f'?'f':'m';c.set.ws=[6,0,1].includes(+$('#sWs').value)?+$('#sWs').value:6;c.set.we=$('#sWe').value==='6,0'?[6,0]:[5,6]});
  closeDlg(sdlg);renderAll();toast('Settings saved',snap);
});
$('#sCopy').addEventListener('click',async()=>{const txt=exportAll();try{await navigator.clipboard.writeText(txt);$('#sCopy').textContent='Copied';setTimeout(()=>$('#sCopy').textContent='Copy everything',4000);$('#sInfo').textContent='Now open the website, Make it mine, and press Paste and bring it in.'}catch(_){$('#sJson').value=txt;$('#sJson').focus();$('#sJson').select();$('#sCopy').textContent='Copy it from the box';$('#sInfo').textContent='Copying was blocked here. The text in the box above is selected: press Copy, or hold it and choose Copy.'}});
$('#sLoad').addEventListener('click',()=>{if(importAll($('#sJson').value)){closeDlg(sdlg);toast('Everything is back')}else $('#sInfo').textContent="That doesn't look like a backup."});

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
