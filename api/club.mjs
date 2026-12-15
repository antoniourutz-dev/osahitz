import {url,key,secret,cookie,hash,rpc,readSession} from '../server/club.mjs';
import {createHmac,randomBytes} from 'node:crypto';
import {publishedEdition} from '../server/edition.generated.mjs';

const operations=['me','join','daily','board','submit','riddles','cheer'];
let preparing;
async function ensureEdition(){
  const status=await rpc('prepare');
  if(status.ready)return status;
  preparing??=publishedEdition(url,key,{images:status.images,recent:status.recent}).then(data=>rpc('publish2',null,data)).finally(()=>{preparing=null;});
  await preparing;
  return rpc('prepare');
}
export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(value,status=200)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
  // Preview players and their scores stay on their device. Preview requests
  // must never publish an edition or write to the real league.
  if(process.env.VERCEL_ENV==='preview')return req.method==='GET'?reply({ok:true,mode:'demo'}):reply({error:'demo'},403);
  if(!secret||!key||!url)return reply({error:'config'},503);
  try{
    if(req.method==='GET'){
      const status=await ensureEdition();
      return reply({ok:status.ready&&status.centres===15,date:status.date,centres:status.centres,ready:status.ready});
    }
    if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return reply({error:'invalid'},405);
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply({error:'invalid'},403);
    const body=req.body??{};
    const {action,payload={}}=typeof body==='string'?JSON.parse(body):body;
    if(!operations.includes(action)||!payload||typeof payload!=='object'||Array.isArray(payload)||JSON.stringify(payload).length>14000)return reply({error:'invalid'},400);
    const active=readSession(req);
    if(!active&&action!=='join')return reply(action==='me'?null:{error:'session'});
    const session=active||randomBytes(32).toString('hex');
    const actor=hash(session);
    if(action==='join'){
      const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0].trim();
      payload.guard=createHmac('sha256',secret).update(ip).digest('hex');
    }
    let result=await rpc(action,actor,payload);
    // An edition is immutable, so the common read and submit paths each
    // need only one database round trip. Build once on the day's first read.
    if(action==='daily'&&(!result||(!result.error&&payload.version===2&&!result.rebus))){
      const member=await rpc('me',actor);
      if(!member?.alias)return reply({error:'session'});
      await ensureEdition();
      result=await rpc(action,actor,payload);
    }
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
