import {play,storageImage} from '../server/rounds.mjs';
import {url,key,secret,cookie,hash,rpc,readSession} from '../server/club.mjs';
import {promisify} from 'node:util';
import {createHmac,randomBytes,scrypt} from 'node:crypto';
import {publishedEdition} from '../server/edition.generated.mjs';

const derive=promisify(scrypt);
const operations=['login','logout','password','profile','sync','me','join','daily','board','submit','riddles','solve','move','cheer'];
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
      if(req.query?.check==='images'){
        const check=await storageImage({check:true});
        return reply(await check.json());
      }
      const status=await ensureEdition();
      return reply({ok:status.ready&&status.centres===15,date:status.date,centres:status.centres,ready:status.ready});
    }
    if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return reply({error:'invalid'},405);
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply({error:'invalid'},403);
    const body=req.body??{};
    const {action,payload={}}=typeof body==='string'?JSON.parse(body):body;
    if(!operations.includes(action)||!payload||typeof payload!=='object'||Array.isArray(payload)||JSON.stringify(payload).length>(action==='sync'?1500000:14000))return reply({error:'invalid'},400);
    const active=readSession(req);
    if(!active&&!['join','login'].includes(action))return reply(['me','profile'].includes(action)?null:{error:'session'});
    const session=(action==='login'||action==='join')?randomBytes(32).toString('hex'):active;
    const actor=hash(session);
    if(['join','login','password'].includes(action)){
      const {password,alias}=payload;
      if(typeof password!=='string'||password.length<10||password.length>128||typeof alias!=='string'||alias.length>40)return reply({error:'password'},400);
      const salt=createHmac('sha256',secret).update('account:'+alias.normalize('NFKC').trim().replace(/ +/g,' ').toLowerCase()).digest();
      payload.proof=(await derive(password,salt,32)).toString('hex');
      delete payload.password;
    }
    if(action==='join'||action==='login'){
      const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0].trim();
      payload.guard=createHmac('sha256',secret).update(ip).digest('hex');
    }
    if(['daily','riddles','solve','move','submit'].includes(action))return reply(await play(action,actor,payload,ensureEdition));
    const result=await rpc(action,actor,payload);
    if(action==='logout'&&result?.saved)res.setHeader('Set-Cookie',cookie+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    if((action==='join'||action==='login')&&result?.alias){
      res.setHeader('Set-Cookie',cookie+'='+session+'; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax');
    }
    reply(result);
  }catch(error){
    const tag=String(error?.message||'').match(/^(?:rpc|image)-\d+$/)?.[0]||'edition';
    console.warn('Osahitz API',tag);
    return reply({error:tag==='edition'?'edition':'offline'},503);
  }
}
