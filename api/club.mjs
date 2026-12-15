import {createHash,createHmac,randomBytes} from 'node:crypto';
import {publishedEdition} from '../server/edition.generated.mjs';

const url=process.env.VITE_OPOSIK_SUPABASE_URL?.replace(/\/$/,'');
const key=process.env.VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY;
const secret=process.env.OSAHITZ_CLUB_SECRET;
const cookie='__Host-osahitz';
const hash=value=>createHash('sha256').update(value).digest('hex');
const operations=['me','join','daily','board','submit','riddles','cheer'];
async function rpc(action,actor=null,payload={}){
  const res=await fetch(url+'/rest/v1/rpc/osahitz_club',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{'Content-Type':'application/json',apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify({secret,actor,action,payload})
  });
  if(!res.ok)throw Error('rpc-'+res.status);
  const text=await res.text();
  return text?JSON.parse(text):null;
}
let preparing;
async function ensureEdition(){
  const status=await rpc('status');
  if(status.ready)return status;
  preparing??=publishedEdition(url,key).then(data=>rpc('publish',null,data)).finally(()=>{preparing=null;});
  await preparing;
  return rpc('status');
}
export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(value,status=200)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
  if(!secret||!key||!url)return reply({error:'config'},503);
  try{
    if(req.method==='GET'){
      const status=await ensureEdition();
      return reply({ok:status.ready&&status.centres===15,...status});
    }
    if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return reply({error:'invalid'},405);
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply({error:'invalid'},403);
    const body=req.body??{};
    const {action,payload={}}=typeof body==='string'?JSON.parse(body):body;
    if(!operations.includes(action)||!payload||typeof payload!=='object'||Array.isArray(payload)||JSON.stringify(payload).length>14000)return reply({error:'invalid'},400);
    const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
    const active=token&&/^[a-f0-9]{64}$/.test(token);
    if(!active&&action!=='join')return reply(action==='me'?null:{error:'session'});
    const session=active?token:randomBytes(32).toString('hex');
    const actor=hash(session);
    if(action==='join'){
      const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0].trim();
      payload.guard=createHmac('sha256',secret).update(ip).digest('hex');
    }
    if(action==='daily'||action==='submit')await ensureEdition();
    const result=await rpc(action,actor,payload);
    if((action==='join'||action==='me')&&result?.alias){
      res.setHeader('Set-Cookie',cookie+'='+session+'; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax');
    }
    reply(result);
  }catch(error){
    const tag=String(error?.message||'').match(/^rpc-\d+$/)?.[0]||'edition';
    console.warn('Osahitz API',tag);
    return reply({error:tag==='edition'?'edition':'offline'},503);
  }
}
