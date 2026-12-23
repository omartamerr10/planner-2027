import {spawn} from 'node:child_process';import fs from 'node:fs';
import {reading} from '/home/claude/srvdev/health.mjs';
const B='http://127.0.0.1:8787',wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x='')=>console.log((v?'PASS ':'FAIL ')+n,x);fs.rmSync('/tmp/ws4',{recursive:true,force:true});
const eq=(n,b,e)=>{const r=reading(b);ok(n,JSON.stringify(r)===JSON.stringify(e),JSON.stringify(r))};
eq('steps with unit',{steps:'7,412 count'},{st:7412});eq('steps, one per line',{steps:'1200\n3,400\n12'},{st:4612});eq('arabic digits',{steps:'٧٬٤١٢'},{st:7412});eq('sleep hours',{sleep:'7.2'},{sl:7.2});eq('decimal comma',{sleep:'7,2'},{sl:7.2});eq('sleep minutes',{sleep:432},{sl:7.2});eq('sleep seconds',{sleep:25920},{sl:7.2});eq('sleep clock',{sleep:'7:12'},{sl:7.2});eq('sleep words',{sleep:'7 hr 12 min'},{sl:7.2});eq('sleep segments in clock form',{sleep:'0:52:00\n3:10:00\n3:10:00'},{sl:7.2});eq('pulse',{resting:'52 bpm',hrv:'61.4 ms',weight:'75.4 kg'},{rh:52,hv:61,w:75.4});eq('nonsense dropped',{steps:'none',weight:'9000',resting:'<b>'},{});
const wr=spawn('npx',['wrangler','dev','--config','/home/claude/planner-2027/wrangler.jsonc','--port','8787','--persist-to','/tmp/ws4','--var','DEV:1'],{cwd:'/home/claude/srvdev',env:{...process.env,HTTPS_PROXY:'',HTTP_PROXY:'',https_proxy:'',http_proxy:'',CI:'1',WRANGLER_SEND_METRICS:'false'},detached:true});let wl='';wr.stdout.on('data',d=>wl+=d);wr.stderr.on('data',d=>wl+=d);
for(let i=0;i<60;i++){try{if((await fetch(B+'/hello')).ok)break}catch{}await wait(1000)}
let T='';const api=async(p,b)=>{const r=await fetch(B+p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+T},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json()}};
ok('key needs sign-in',(await api('/health/key',{})).s===401);T=(await api('/login',{key:'k'.repeat(44)})).j.token;await api('/tz',{tz:'Africa/Cairo'});await api('/sync',{docs:{cfg:{t:5,set:{roll:6}},health:{t:9e15,d:{}}}});
const post=(b,h)=>fetch(B+'/health',{method:'POST',body:b,headers:h}).then(async r=>({s:r.status,j:await r.json()}));
ok('closed before a key exists',(await post(JSON.stringify({key:'',steps:5}))).s===401);
const k=(await api('/health/key',{})).j.key;ok('key made',k.length>20);
let r=await post(JSON.stringify({key:k,steps:'7,412',sleep:'7 hr 12 min',weight:75.4}));ok('json',r.s===200&&r.j.st===7412,JSON.stringify(r));
const f=new FormData();f.set('key',k);f.set('steps','6000');f.set('resting','52 bpm');r=await post(f);ok('form',r.s===200&&r.j.rh===52,JSON.stringify(r));r=await post(new URLSearchParams({key:k,hrv:'60'}));ok('urlencoded',r.s===200);
let d=(await api('/sync?since=0')).j;ok('merged, steps never go down, client cannot overwrite',JSON.stringify(Object.values(d.docs.health.d)[0])==='{"st":7412,"sl":7.2,"w":75.4,"rh":52,"hv":60}',JSON.stringify(d.docs.health));
ok('wrong key',(await post(JSON.stringify({key:'x'.repeat(24),steps:1}))).s===401);ok('key cannot read',(await fetch(B+'/sync?since=0',{headers:{authorization:'Bearer '+k}})).status===401);ok('empty says so',(await post(JSON.stringify({key:k}))).s===400);
const k2=(await api('/health/key',{})).j.key;ok('new key kills old',(await post(JSON.stringify({key:k,steps:9}))).s===401&&(await post(JSON.stringify({key:k2,steps:9}))).s===200);
const st=(await api('/state')).j;ok('state',st.health.on&&st.health.at>0);console.log(wl.split('\n').filter(l=>/error/i.test(l)).slice(0,4));process.kill(-wr.pid);process.exit(0);
