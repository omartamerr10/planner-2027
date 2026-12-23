
(()=>{
 const store=new Map(window.__seed||[]); const subs=[];
 const snapDoc=(id,v)=>({id,exists:true,data:()=>Object.freeze(JSON.parse(JSON.stringify(v))),metadata:{fromCache:false,hasPendingWrites:false}});
 const emit=()=>{for(const s of subs){const docs=[...store].filter(([p])=>p.startsWith(s.path+'/')).map(([p,v])=>snapDoc(p.slice(s.path.length+1),v));setTimeout(()=>s.fn({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]}),5)}};
 window.__store=store; window.__writes=0;
 const db={doc:p=>({id:p.split('/').pop(),path:p,set:async d=>{window.__writes++;store.set(p,JSON.parse(JSON.stringify(d)));emit()},get:async()=>store.has(p)?snapDoc(p,store.get(p)):{exists:false,data:()=>undefined}}),
   collection:path=>({path,onSnapshot:(fn,err)=>{subs.push({path,fn});setTimeout(()=>{const docs=[...store].filter(([p])=>p.startsWith(path+'/')).map(([p,v])=>snapDoc(p.slice(path.length+1),v));fn({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]})},50);return()=>{}}})};
 const user={id:async()=>'u123'};
 const MODE=window.__whoopMode||'setup';
 const WD=window.__WD;window.__calls=[];
 const mcp={callTool:async(server,tool,input)=>{window.__calls.push([server,tool,input.startDate,input.endDate]);if(server!=='Miora')throw{code:'server_not_connected',message:'x'};
  if(window.__whoopMode==='busy'||(window.__whoopMode==='half'&&tool!=='whoop_get_recovery'))throw{code:'tool_error',message:'WHOOP is busy right now (its API is shared). Wait a minute and try again, or use another connected source.'};
  await new Promise(r=>setTimeout(r,60));const t=JSON.stringify(WD[tool]);return{content:[{type:'text',text:t}],payload:JSON.parse(t)}}};
 window.claude={use:async n=>n==='db'?db:n==='user'?user:n==='mcp'?mcp:null};
})();
