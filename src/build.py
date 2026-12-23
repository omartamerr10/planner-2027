import os
SRC=os.path.dirname(os.path.abspath(__file__))+'/'
import re
v=open(SRC+'base.html').read()
top=open(SRC+'top.html').read();a=open(SRC+'a.js').read();b=open(SRC+'b.js').read()
def seg(x,y):
    i=v.index(x);return v[i:v.index(y,i)]
def rep(s,p,q,n=1):
    assert s.count(p)==n,(p[:70],s.count(p));return s.replace(p,q)
dl=seg('<dialog id="evDlg">','<script>\n{')
dl=rep(dl,'<div class="toast" id="toast" role="status"><span id="toastTx"></span><button class="btn sm" id="toastUndo">Undo</button></div>','<div class="toast" id="toast" role="status"><span id="toastTx"></span><button class="btn sm" id="toastUndo">Undo</button></div>')
dl=rep(dl,'  <label>Backup<textarea','''  <label>WHOOP Age targets for<select class="in" id="sSex"><option value="m">Men</option><option value="f">Women</option></select></label>
  <label>My day ends at<select class="in" id="sRoll"><option value="0">Midnight</option><option value="2">2am</option><option value="3">3am</option><option value="4">4am</option><option value="5">5am</option><option value="6">6am</option></select></label>
  <div class="sub">Until then, late night ticks still count for the day before.</div>
  <div id="getApp" style="display:flex;flex-wrap:wrap;gap:8px"></div>
  <label id="bkL">Copy or restore<textarea''')
dl=rep(dl,'<div class="dfoot"><div class="l"><button type="button" class="btn sm" id="sCopy"','<div class="dfoot"><div class="l" id="bkB"><button type="button" class="btn sm" id="sCopy"')
dl=rep(dl,'>Copy backup<','>Copy everything<').replace(' style="color:#ffc2cd"',' style="color:#ffb3bd"').replace('class="hide">','class="vh">')
H=seg('/* ---------- helpers','/* ---------- hero + brain dump')
H=rep(H,"const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};","""/* a day runs until the hour set in settings, so ticking something at 1am still counts for the evening before */
const today=()=>{const n=new Date(Date.now()-(cfg?cfg.set.roll:6)*36e5);return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const realM=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60};
const logM=()=>realM()+(key(new Date())===tK()?0:1440);
const slotNow=()=>{const s=Math.ceil(realM()/30)*30;return s>=1440?{date:key(addD(new Date(),1)),start:0}:{date:key(new Date()),start:s}};""")
H=rep(H,"const saveLocal=()=>{try{","let demo=false;\nconst saveLocal=()=>{if(demo)return;try{")
H=rep(H,"function markDirty(id){dirty.add(id);","function markDirty(id){if(demo)return;dirty.add(id);")
H=rep(H,"t='Saved on this device'","t=demo?'Sample data':'Saved on this device'")
H=rep(H,"  saveLocal();setSync();schedule();renderAll();\n  return snap;","  if(demo)dirty.clear();saveLocal();setSync();schedule();renderAll();\n  return snap;")
H=rep(H,"async function initDb(){\n","let sub=null;\nasync function initDb(){\n  if(demo){mode='local';setSync();return}if(sub){sub();sub=null}ready=false;mode='init';\n")
H=rep(H,"  col.onSnapshot(snap=>{","  sub=col.onSnapshot(snap=>{")
H=rep(H,"const DN=[","let cfg=null;\nconst DN=[")
H=rep(H,"let cfg=DEF();","cfg=fixCfg(DEF());")
H=rep(H,"we:[5,6],clock:12}","we:[5,6],clock:12,roll:6,sex:'m'}")
H=rep(H,"set:{water:8,","set:{water:16,")
H=rep(H,"o.t=+c.t||0;return o};","o.t=+c.t||0;if(!o.gd||!o.gd.t0){o.gd={t0:key(today())};if(o.set.water===8)o.set.water=16}return o};")
H=rep(H,"start:1080,dur:90,from","start:1230,dur:75,from")
H=rep(H,"start:600,dur:120,from","start:960,dur:120,from")
H=rep(H,"start:420,dur:30,from","start:1110,dur:30,from")
H=rep(H,"start:1200,dur:30,from","start:1320,dur:30,from")
H=rep(H,"let whoop={state:'loading',rec:[],sleep:[],cyc:[]};","/* WHOOP readings by day. r recovery, h HRV, rh resting heart, o oxygen, t skin temp, x strain, s sleep; wo workouts */\nlet W={t:0,at:0,d:{},wo:{}};\nconst fixW=w=>({t:+w.t||0,at:+w.at||0,v:+w.v||0,b:w.b&&typeof w.b==='object'?w.b:null,d:w.d&&typeof w.d==='object'?w.d:{},wo:w.wo&&typeof w.wo==='object'?w.wo:{}});")
H=rep(H,"JSON.stringify({cfg,days})","JSON.stringify({cfg,days,W})")
H=rep(H,"if(j){if(j.cfg)cfg=fixCfg(j.cfg);","if(j){if(j.cfg)cfg=fixCfg(j.cfg);if(j.W)W=fixW(j.W);")
H=rep(H,"function docData(id){return id==='cfg'?cfg:days[id.slice(1)]}","function docData(id){return id==='cfg'?cfg:id==='whoop'?W:days[id.slice(1)]}")
H=rep(H,"function applyDoc(id,data){\n","function applyDoc(id,data){\n  if(id==='whoop'){const n=fixW(clone(data));if(n.t>W.t){dirty.delete(id);W={t:n.t,at:Math.max(n.at,W.at),v:Math.max(n.v,W.v||0),b:n.b||W.b,d:{...W.d,...n.d},wo:{...W.wo,...n.wo}}}return}\n")
H=rep(H,".then(()=>{inflight.delete(id);setSync();",".then(()=>{inflight.delete(id);if(mode==='err')mode='ok';setSync();")
H=rep(H,"mode=(e&&e.code==='quota_exceeded')?'full':'err';setSync();","mode=(e&&e.code==='quota_exceeded')?'full':'err';setSync();if(mode==='err')setTimeout(schedule,30000);")
H=rep(H,"if(cfg.t>0&&!seen.has('cfg'))dirty.add('cfg');","if(cfg.t>0&&!seen.has('cfg'))dirty.add('cfg');if(W.t>0&&!seen.has('whoop'))dirty.add('whoop');")
# late night: plans between midnight and the roll hour still sort by their own clock
H=rep(H,"const defDur=/\\b(call|walk|stretch|meditat)/i.test(title)?30:60;","const defDur=/\\b(call|walk|stretch|meditat)/i.test(title)?30:/\\b(gym|handball)\\b/i.test(title)?75:60;")
H=rep(H,"function mutCfg(fn){fn(cfg);","function mutCfg(fn){nxSoon();fn(cfg);")
H=rep(H,"function mutDay(k,fn){","function mutDay(k,fn){nxSoon();")
H=rep(H,"  const isC=id==='cfg';if(!isC&&","  if(id==='health'){HL={t:+data.t||0,d:clone(data.d||{})};foldHealth();return}\n  const isC=id==='cfg';if(!isC&&")
# two-way merge of documents, undo that spares later actions (src/sync.js)
def cutr(t,x,y,new):
    assert t.count(x)==1,(x,t.count(x));i=t.index(x);j=t.index(y,i+len(x));return t[:i]+new+t[j:]
SY=open(SRC+'sync.js').read().split('/*@@*/\n')
H=cutr(H,"function markDirty(id){","function docData(",SY[0])
H=cutr(H,"  const isC=id==='cfg';if(!isC&&","let sub=null;",SY[1])
H=cutr(H,"$('#toastUndo').addEventListener(","function mutCfg(",SY[2])
H=rep(H,"undoSnap=snap||null;","undoSnap=snap?{s:snap,a:snapshot(Object.keys(snap))}:null;")
H=rep(H,"nxSoon();fn(cfg);","nxSoon();keep0('cfg');fn(cfg);")
H=rep(H,"nxSoon();const d=days[k]","nxSoon();keep0('d'+k);const d=days[k]")
H=rep(H,"cfg.t=Date.now();markDirty('cfg')","cfg.t=Math.max(Date.now(),cfg.t+1);markDirty('cfg')")
H=rep(H,"d.t=Date.now();markDirty('d'+k)","d.t=Math.max(Date.now(),d.t+1);markDirty('d'+k)")
H=rep(H,"{cfg.t=Date.now();dirty.add('cfg')}","{cfg.t=Math.max(Date.now(),cfg.t+1);dirty.add('cfg')}")
H=rep(H,"{days[k].t=Date.now();dirty.add('d'+k)}","{days[k].t=Math.max(Date.now(),days[k].t+1);dirty.add('d'+k)}")
H=rep(H,"  const snap=snapshot([...touched]);\n","  const snap=snapshot([...touched]);touched.forEach(keep0);\n")
H=rep(H,"JSON.stringify({cfg,days,W})","JSON.stringify({cfg,days,W,u:BS,us:SENT})")
H=rep(H,"if(j.W)W=fixW(j.W);","if(j.W)W=fixW(j.W);if(isO(j.u))BS=j.u;else oldLS=true;if(isO(j.us))SENT=j.us;")
H=rep(H,"const go=()=>db.doc(base+'/'+id).set(clone(data)).then(()=>{inflight.delete(id);","""const sent=clone(data),b0=((BS[id]||{}).t)||0;SENT[id]=+sent.t||0;
    const go=()=>db.doc(base+'/'+id).set(sent,...(window.SITE?[{base:b0}]:[])).then(r=>{inflight.delete(id);if(r&&r.clash){dirty.add(id);applyDoc(id,r.clash);saveLocal();renderAll()}else if(id!=='whoop'){if(dirty.has(id))BS[id]=sent;else delete BS[id];saveLocal()}""")
H=rep(H,"if(!ready){ready=true;","if(!ready){ready=true;oldLS=false;")
E=seg('/* ---------- event editor','/* ---------- week in numbers')
E=rep(E,"  toast(i.isNew?`Added: ${title}`:'Saved',snap);","  if(i.isNew)plink(5);toast(i.isNew?`Added ${title}`:'Saved',snap);")
E=rep(E,"toast(`Deleted: ${i.title}`,snap)","toast(`Deleted ${i.title}`,snap)")
M=seg('function moveInst(','$(\'#cal\').addEventListener(\'click\'')
S=seg('/* ---------- settings','/* ---------- render all + boot')
dl=rep(dl,'Water target (glasses)<input class="in" type="number" id="sWater" min="1" max="20">','Water target (litres)<input class="in" type="number" id="sWater" min="0.5" max="6" step="0.25" inputmode="decimal">')
S=rep(S,"$('#sWater').value=S.water;","$('#sWater').value=S.water/4;")
S=rep(S,"c.set.water=n($('#sWater').value,1,20,8);","c.set.water=n($('#sWater').value*4,2,24,16);if(DY(tK()).wg)setTimeout(()=>{mutDay(tK(),d=>{d.wg=cfg.set.water});renderWater()},0);")
S=rep(S,"$('#sWe').value=S.we.join(',');","$('#sWe').value=S.we.join(',');$('#sRoll').value=String(S.roll);$('#sSex').value=S.sex;")
S=rep(S,"c.set.clock=+$('#sClock').value===24?24:12;","c.set.clock=+$('#sClock').value===24?24:12;c.set.roll=clamp(+$('#sRoll').value||0,0,6);c.set.sex=$('#sSex').value==='f'?'f':'m';")
S=rep(S,"mode==='local'?'Your data is saved in this browser only.':'Your data is saved to your Claude account, private to you, and syncs across devices.'","mode==='local'?'Saved in this browser only.':'Saved to your Claude account, private to you, on every device.'")
k0=S.index("$('#sCopy').addEventListener");k1=S.index("$('#sLoad').addEventListener")
S=S[:k0]+"""$('#sCopy').addEventListener('click',async()=>{const txt=exportAll();try{await navigator.clipboard.writeText(txt);$('#sCopy').textContent='Copied';setTimeout(()=>$('#sCopy').textContent='Copy everything',4000);$('#sInfo').textContent='Now open the website, Make it mine, and press Paste and bring it in.'}catch(_){$('#sJson').value=txt;$('#sJson').focus();$('#sJson').select();$('#sCopy').textContent='Copy it from the box';$('#sInfo').textContent='Copying was blocked here. The text in the box above is selected: press Copy, or hold it and choose Copy.'}});
$('#sLoad').addEventListener('click',()=>{const s0=snapshot(['cfg']);if(importAll($('#sJson').value)){closeDlg(sdlg);toast('Everything is back')}else $('#sInfo').textContent="That doesn't look like a backup."});
"""
S=rep(S,"mode==='local'?'Saved in this browser only.'","mode==='local'?'Saved on this device only.'").replace("const s0=snapshot(['cfg']);","")
top=rep(top,'<!--@@GARD-->',open(SRC+'garden.html').read());a=rep(a,'/*@@GARD*/',open(SRC+'garden.js').read()+open(SRC+'world.js').read()+open(SRC+'sugar.js').read());a=rep(a,'/*@@NATURE*/',re.sub(r'^export ','',open(SRC+'../server/nature.js').read(),flags=re.M))
top=rep(top,'<!--@@FOOD-->','<!--@@FOOD-->'+open(SRC+'world.html').read()+open(SRC+'sugar.html').read())
top=rep(top,'<!--@@LIFE-->',open(SRC+'life.html').read());b=rep(b,'/*@@LIFE*/',open(SRC+'life.js').read())
top=rep(top,'<!--@@SUP-->',open(SRC+'sup.html').read());b=rep(b,'/*@@SUP*/',open(SRC+'sup.js').read())
top=rep(top,'<!--@@FLOW-->',open(SRC+'flow.html').read());top=rep(top,'<!--@@GAINS-->',open(SRC+'gains.html').read())
top=rep(top,'<!--@@FOOD-->',open(SRC+'food.html').read());b=rep(b,'/*@@FOOD*/',open(SRC+'food.js').read());b=rep(b,'/*@@FLOW*/',open(SRC+'flow.js').read());b=rep(b,'/*@@GAINS*/',open(SRC+'gains.js').read())
FJ=open(SRC+'../foods.json').read()
b=b.replace('/*@@MOVE*/',M).replace('/*@@EDITOR*/',E).replace('/*@@SETTINGS*/',S)
b=rep(b,"const secs=['hero','today','body','week','year'];\n","")
i=b.index("new IntersectionObserver(()=>{let c='today'");b=b[:i]+b[b.index("\n",i)+1:]
MAN='<script type="application/json" id="claude-artifacts-manifest">{"permissions":["menu-bar"]}</script>\n'
open(SRC+'out.html','w').write(top.replace('<style>\n/* One colour',MAN+'<style>\n/* One colour')+dl+'<script type="application/json" id="foodsJ">'+FJ.replace('<','\\u003c')+'</script>\n<script>\n{\n'+H+a+b)
import os,shutil
site=SRC+'../'
t=top;x=t.index('<link rel="preconnect" href="https://fonts.googleapis');y=t.index('<style>\n/* One colour')
HEAD=open(SRC+'site_head.html').read()
t=t[:x]+HEAD+t[y:]
G=H;i=G.index("  goals:[{id:'g1'");j=G.index("}]}]});",i)+7
G=G[:i]+"""  goals:[{id:'g1',name:'Sport',steps:[{id:'a1',t:'Train every week',d:0},{id:'a2',t:'Try something new',d:0}]},{id:'g2',name:'Body',steps:[{id:'b1',t:'Sleep 7 hours or more',d:0},{id:'b2',t:'Hit protein daily',d:0}]},{id:'g3',name:'Work',steps:[{id:'c1',t:'Finish the big one',d:0}]},{id:'g4',name:'People',steps:[{id:'p1',t:'Call home every week',d:0}]}]});"""+G[j:]
js=G+a+b
js=js[:js.rindex('</script>')]
open(site+'index.html','w').write(t+dl+'<script src="site.js"></script>\n<script src="app.js"></script>\n</body>\n</html>\n')
open(site+'foods.json','w').write(FJ)
open(site+'app.js','w').write('{\n'+js.strip()+'\n')
print(os.path.getsize(SRC+'out.html'),os.path.getsize(site+'app.js'))
