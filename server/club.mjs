import {createHash} from 'node:crypto';

const url=process.env.VITE_OPOSIK_SUPABASE_URL?.replace(/\/$/,'');
const key=process.env.VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY;
const secret=process.env.OSAHITZ_CLUB_SECRET;
const cookie='__Host-osahitz';
const hash=value=>createHash('sha256').update(value).digest('hex');
async function rpc(action,actor=null,payload={}){
  const save=action==='resume';
  const res=await fetch(url+'/rest/v1/rpc/'+(save?'osahitz_resume':'osahitz_club'),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{'Content-Type':'application/json',apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify(save?{secret,actor,payload}:{secret,actor,action,payload})
  });
  if(!res.ok)throw Error('rpc-'+res.status);
  const text=await res.text();
  return text?JSON.parse(text):null;
}

export function readSession(req){
  const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
  const active=token&&/^[a-f0-9]{64}$/.test(token);
  return active?token:null;
}
export {url,key,secret,cookie,hash,rpc};
