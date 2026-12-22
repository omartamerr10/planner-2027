const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),show=i=>{for(const s of['ask','got','bad'])$(s).hidden=s!==i};
const HERE=location.origin+location.pathname;
if(q.get('code')){
  let st=null;try{st=sessionStorage.getItem('wst')}catch(e){}
  if(!st||st!==q.get('state')){$('why').textContent='This reply does not belong to a sign-in started in this tab.';show('bad')}
  else{$('code').value=q.get('code');show('got')}
  history.replaceState(null,'',location.pathname);
}else if(q.get('error')){$('why').textContent='WHOOP said: '+(q.get('error_description')||q.get('error')).slice(0,200);show('bad');history.replaceState(null,'',location.pathname)}
try{$('cid').value=localStorage.getItem('wcid')||''}catch(e){}
$('go').addEventListener('click',()=>{
  const id=$('cid').value.trim();if(!id){$('cid').focus();return}
  const st=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(16).padStart(2,'0')).join('');
  try{sessionStorage.setItem('wst',st);localStorage.setItem('wcid',id)}catch(e){}
  location.href='https://api.prod.whoop.com/oauth/oauth2/auth?'+new URLSearchParams({client_id:id,redirect_uri:HERE,response_type:'code',scope:'offline read:recovery read:cycles read:sleep read:workout read:body_measurement',state:st});
});
$('copy').addEventListener('click',async()=>{$('code').select();try{await navigator.clipboard.writeText($('code').value);$('copy').textContent='Copied'}catch(e){}});
