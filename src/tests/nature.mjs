// The garden's rules. node src/tests/nature.mjs <path to nature.js copied as .mjs>
const {grow,sweetHour,seedOf,SEEDS}=await import(process.argv[2]);let bad=0;const ok=(n,v,x)=>{bad+=!v;console.log((v?'PASS ':'FAIL ')+n,v?'':JSON.stringify(x))};
const K=i=>new Date(Date.UTC(2026,10,1+i)).toISOString().slice(0,10),run=(s,seed={})=>{const D={};[...s].forEach((c,i)=>{D[K(i)]={water:{F:16,H:13,D:9,Z:2,'.':0}[c],...(seed[i]?{gs:seed[i]}:{})}});return grow(k=>D[k],K(0),K(s.length-1),16)};
let g=run('FFFF.');ok('today open does not count against',g.run===4&&g.alive===4&&g.last.t==='grew',g);
g=run('FFFZF');ok('a bad day kills one',g.lost===1&&g.alive===3&&g.run===1,g);
g=run('FFFDF');ok('one dry day only wilts',g.lost===0,g);g=run('FFFDDF');ok('two dry days kill',g.lost===1,g);
g=run('FFFHF');ok('three quarters holds',g.lost===0&&g.run===1,g);
g=run('FFFFFZF');ok('rain saves, then is gone',g.lost===0&&g.saved===1&&g.rain===0,g);
g=run('FFFFFZZF');ok('second bad day costs a plant',g.lost===1&&g.saved===1,g);
g=run('F'.repeat(40));ok('three barrels at most',g.rain===3&&g.full===40,g);
g=run('FFFZFFF');ok('three in a row revive',g.lost===0&&g.last.back,g);
g=run('FFZFF');ok('two do not',g.lost===1,g);
g=run('FFZ'+'Z'.repeat(32)+'FFF');ok('nothing older than 30 days returns',g.lost===2,g);
g=run('ZF');ok('first day is free',g.lost===0&&g.alive===1,g);
g=run('F'.repeat(8)+'Z'.repeat(30)+'F');ok('never below zero',g.alive>=1&&g.lost<=9,g);
g=run('FFFF',{0:'rose',3:'rose'});ok('locked seed is ignored, open one grows',g.P[0].kind!=='rose'&&g.P[3].kind==='rose',g.P);
ok('seeds are in order',SEEDS.every((x,i)=>!i||x[1]>=SEEDS[i-1][1]));
ok('hour',sweetHour([1320,1330,1350,600])===1330&&sweetHour([600,800,1000,1300])===null&&sweetHour([1320,1330,1340])===null);
console.log('failed:',bad);process.exit(bad?1:0);
