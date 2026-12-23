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
/*@@*/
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
/*@@*/
/* undo takes back what that one action changed, and nothing that came after it */
$('#toastUndo').addEventListener('click',()=>{
  if(!undoSnap)return;const now=Date.now(),{s,a}=undoSnap;
  for(const id in s){keep0(id);const nil=id==='cfg'?DEF():newDay(),m=merge3(a[id]||nil,clone(docData(id)||nil),s[id]||nil,'l');setDoc(id,{...m,t:Math.max(now,((docData(id)||{}).t||0)+1)});dirty.add(id)}
  if(demo)dirty.clear();undoSnap=null;$('#toast').classList.remove('show');saveLocal();setSync();schedule();renderAll();
});
