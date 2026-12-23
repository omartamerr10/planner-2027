// What the phone says about the garden and the sweet hour. node remgard.mjs <reminders as .mjs> <nature as .mjs>
const {due}=await import(process.argv[2]),{grow}=await import(process.argv[3]);let bad=0;
const k=n=>new Date(Date.UTC(2026,11,23)-n*864e5).toISOString().slice(0,10),at=(h,m=0)=>Date.UTC(2026,11,23,h-2,m);
function day(W,today={},cfg={},from=8,to=26){const D={};W.forEach((w,i)=>{D[k(W.length-i)]={t:1,water:w,sg:1}});D[k(0)]={t:1,ci:{r:70,h:8},...today};const C={set:{water:16,roll:6},gd:{t0:k(W.length)},n:{},streaks:[],habits:[],rec:[],...cfg},g=grow(x=>D[x],k(W.length),k(0),16),sent={},out=[];let last=0;delete g.P;
  for(let m=from*60;m<to*60;m+=5){const now=at(0)+m*6e4,L=due({gard:g,now,tz:'Africa/Cairo',cfg:C,day:x=>D[x],sent,last,whoop:'none',w:{rec:{},sleep:{},strain:{},wo:{}}});for(const n of L){const id=n.id;sent[id]=last=now;out.push([`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`,id,n.title,n.body])}}return out}
const show=(n,L,re)=>{const h=L.filter(x=>re.test(JSON.stringify(x)));bad+=!h.length;console.log((h.length?'PASS ':'FAIL ')+n,h.length?h[0].join(' | '):L.slice(0,6))};
show('prize',day([16,16,16]),/You earned a scarecrow.*brings red paint/);show('saved',day([16,16,16,16,16,2]),/saved rain did its job/);show('died',day([16,16,2]),/died last night/);show('back',day([16,2,16,16,16]),/came back to life/);show('tree',day(Array(7).fill(16)),/A new tree/);
show('evening, rain left',day([16,16,16,16,16],{water:2}),/saved rain/);show('evening, no rain',day([16,16],{water:2}),/A plant dies tonight/);
show('sweet hour',day([16,16],{},{sug:{hm:1335,p:{i:'bored',t:'have yogurt'}}}),/Your sweet hour is close.*have yogurt/);
console.log('failed:',bad);process.exit(bad?1:0)
