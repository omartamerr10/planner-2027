// whole days of reminders, minute by minute. Needs a real.json of WHOOP payloads, which is not in this repository
import fs from 'node:fs';import {due,ahead,look} from '/home/claude/planner-2027/server/reminders.js';
const raw=JSON.parse(fs.readFileSync('/home/claude/tests/real.json'));const by=(L,f)=>Object.fromEntries(L.map(x=>[f(x),x]));
const base=()=>{const P=k=>raw[k].payload||raw[k];const sl=P('whoop_get_sleep').sleep.map(s=>({...s,end:Date.parse(s.wake_time_local+':00+02:00')}));return{rec:by(P('whoop_get_recovery').recoveries,x=>x.date),sleep:by(sl,x=>x.date),strain:by(P('whoop_get_strain').daily_strain,x=>x.date),wo:{}}};
export function run(name,{from='2026-12-22T05:00:00+02:00',h=27,cfg={},days={},w=base(),whoop='ok',acts={}}){
  const s={tz:'Africa/Cairo',sent:{},last:0,whoop,w,cfg:{set:{roll:6,ws:6},n:{ask:825,eve:1500%1440,prot:1320,q0:235,q1:780},habits:[{id:'a',name:'Read'},{id:'b',name:'Phone down'}],streaks:[],rec:[],...cfg},day:k=>days[k]};const t0=Date.parse(from),log=[];
  for(let i=0;i<h*60;i++){s.now=t0+i*6e4;const hm=new Date(s.now+72e5).toISOString().slice(11,16),day=new Date(s.now+72e5).toISOString().slice(0,10);if(acts[day+' '+hm])acts[day+' '+hm](days,s);
    const W=w;s.w={...W,rec:Object.fromEntries(Object.entries(W.rec).filter(([k])=>W.sleep[k]&&W.sleep[k].end+3e5<=s.now)),wo:Object.fromEntries(Object.entries(W.wo).filter(([,o])=>o.end+6e4<=s.now))};
    for(const m of due(s)){log.push(`${day.slice(5)} ${hm}  ${m.title}  |  ${m.body}  -> ${m.go}${m.actions?' [Yes/Rest]':''}`);s.sent[m.id]=s.now;for(const k of [].concat(m.also||[]))s.sent[k]=s.now;s.last=s.now}}
  console.log('\n== '+name);console.log(log.join('\n'));return{log,s}}
const D='2026-12-22';
run('answers yes at 2:10pm, handball 9pm, plays',{days:{[D]:{ev:[{id:'call',title:'Call Mom',start:1020,dur:30}],h:{}}},acts:{[D+' 14:10']:d=>{d[D].tp={a:1};d[D].ev.push({id:'tr',title:'Handball',start:1260,dur:90,tr:1})},[D+' 16:00']:d=>{d[D].water=3;d[D].protein=60}},w:(()=>{const w=base();w.wo.x={date:D,start:Date.parse(D+'T21:05:00+02:00'),end:Date.parse(D+'T22:30:00+02:00'),sport:'handball',strain:14.23,duration_minutes:85,max_heart_rate:188};return w})()});
run('ignores everything',{});
run('rest day',{days:{[D]:{h:{}}},acts:{[D+' 14:00']:d=>{d[D].tp={a:0};d[D].train=['rest']}},cfg:{rec:[{id:'g',title:'Gym',days:[0,1,2,3,4,5,6],start:1230,dur:75,from:'2026-01-01'}]}});
run('no WHOOP, recurring gym, midnight event',{whoop:'none',w:{rec:{},sleep:{},strain:{},wo:{}},days:{'2026-12-23':{ev:[{id:'n',title:'Call with Sam',start:30,dur:30}]}},cfg:{n:{},rec:[{id:'g',title:'Gym',days:[2],start:1230,dur:75,from:'2026-01-01'},{id:'s',title:'Gym',days:[2],start:900,s:1}]}});
{const r=run('late answer 20 min before',{h:1,from:D+'T20:40:00+02:00',days:{[D]:{tp:{a:1},ev:[{id:'tr',title:'Handball',start:1260,tr:1}]}}});console.log(ahead({...r.s,now:Date.parse(D+'T15:00:00+02:00'),sent:{}}).map(x=>x.at+' '+x.t).join(' | '))}

run('creatine and omega together, ignored',{cfg:{sup:[{id:'c',n:'Creatine',d:'5 g',m:855,w:'d',left:5,of:60},{id:'o',n:'Omega-3',m:860,w:'d'},{id:'e',n:'Electrolytes',m:1200,w:'t'}]}});
run('creatine taken',{days:{[D]:{h:{},sp:{c:1}}},cfg:{sup:[{id:'c',n:'Creatine',d:'5 g',m:855,w:'d',left:40,of:60}]}});
{const Y='2026-12-21';const drink=(t,ml)=>[D+' '+t,(d,s)=>{const x=d[D]=d[D]||{h:{}};x.water=(x.water||0)+ml/250;(x.wl=x.wl||[]).push([s.now,ml])}];
run('WATER good day after a dead one',{cfg:{gd:{t0:'2026-12-18'}},days:{[Y]:{water:6},[D]:{h:{}}},acts:Object.fromEntries([drink('13:30',500),drink('15:10',500),drink('16:30',500),drink('18:00',750),drink('20:00',500),drink('22:00',750)])});
run('WATER ignored all day',{cfg:{gd:{t0:'2026-12-18'}},days:{[Y]:{water:16,sg:1},'2026-12-20':{water:16,sg:1},[D]:{h:{}}}});}

{const fd={h:181,w:90,g:'cut',r:.5,t0:'2026-12-21'};run('FOOD nothing logged',{cfg:{fd,gd:{t0:D}}});run('FOOD logged',{cfg:{fd,gd:{t0:D}},days:{[D]:{h:{},w:90,sg:1,food:[{id:'1',k:700.4,p:40}],protein:40}}})}
