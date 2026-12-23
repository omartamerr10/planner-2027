import {spawn} from 'node:child_process';import fs from 'node:fs';
const B='http://127.0.0.1:8787',wait=ms=>new Promise(r=>setTimeout(r,ms));fs.rmSync('/tmp/ws3',{recursive:true,force:true});
const mw=spawn('node',['/home/claude/tests/mockwhoop3.mjs']);const wr=spawn('npx',['wrangler','dev','--config','/home/claude/planner-2027/wrangler.jsonc','--port','8787','--persist-to','/tmp/ws3','--var','WHOOP_HOST:http://127.0.0.1:8911','--var','DEV:1'],{cwd:'/home/claude/srvdev',env:{...process.env,HTTPS_PROXY:'',HTTP_PROXY:'',https_proxy:'',http_proxy:'',CI:'1',WRANGLER_SEND_METRICS:'false'},detached:true});
for(let i=0;i<60;i++){try{if((await fetch(B+'/hello')).ok)break}catch{}await wait(1000)}
let T='';const api=async(p,b)=>{const r=await fetch(B+p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+T},body:b?JSON.stringify(b):undefined});return JSON.parse(await r.text())};
T=(await api('/login',{key:'k'.repeat(44)})).token;const u=new URL((await api('/whoop/app',{id:'cid',secret:'sec'})).url);await fetch(`${B}/whoop/callback?code=good&state=${u.searchParams.get('state')}`);
let s,t0=Date.now(),last=0;while(Date.now()-t0<14*6e4){s=(await api('/state')).whoop;if(s.days!==last){last=s.days;console.log(Math.round((Date.now()-t0)/1000)+'s',s.days,s.filling,s.why)}if(!s.filling&&s.days>100)break;await wait(3000)}
const w=await api('/whoop');console.log('mornings',w.n,'expected 451','oldest',w.whoop_get_recovery.recoveries.map(x=>x.date).sort()[0],'bytes',JSON.stringify(w).length);process.kill(-wr.pid);mw.kill();process.exit(0);
