import {dictionary,names} from '../server/musai.mjs';
import {crosswordPrinter} from '../server/crosswordPrint.mjs';
import {play,storageImage} from '../server/rounds.mjs';
import {url,key,secret,cookie,hash,rpc,readSession} from '../server/club.mjs';
import {promisify} from 'node:util';
import {createHmac,randomBytes,scrypt} from 'node:crypto';
import {publishedEdition} from '../server/edition.generated.mjs';

const derive=promisify(scrypt);
const operations=['resume','recover','requests','issue','dismiss','change','enter','logout','password','profile','sync','me','daily','replay','board','submit','riddles','solve','move','cheer'];
let preparing;
async function ensureEdition(){
  const status=await rpc('prepare');
  if(status.ready)return status;
  preparing??=names().then(files=>dictionary(files,'g')).catch(()=>{
    console.warn('Musai unavailable for daily edition');
    return undefined;
  }).then(musai=>publishedEdition(url,key,{images:status.images,recent:status.recent,musai})).then(data=>rpc('publish2',null,data)).finally(()=>{preparing=null;});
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
      if(req.query?.check==='resume'){
        const result=await rpc('resume',null,{});
        return reply({ready:result?.error==='session'});
      }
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
    if(!operations.includes(action)||!payload||typeof payload!=='object'||Array.isArray(payload)||JSON.stringify(payload).length>(action==='sync'?1500000:action==='resume'?330000:14000))return reply({error:'invalid'},400);
    const active=readSession(req);
    if(action==='recover'){
      const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0].trim();
      const guard=createHmac('sha256',secret).update('recover:'+ip).digest('hex');
      const alias=String(payload.alias??'').normalize('NFKC').trim().replace(/ +/g,' ');
      const code=String(payload.code??'').toUpperCase().replace(/[ -]/g,'');
      if(!/^[A-Z]{3}[0-9]{3}$/.test(code)||alias.length>40)return reply({error:'invalid'},400);
      return reply(await rpc('recover',guard,{alias,code}));
    }
    if(!active&&action!=='enter')return reply(['me','profile'].includes(action)?null:{error:'session'});
    const session=(action==='enter')?randomBytes(32).toString('hex'):active;
    const actor=hash(session);
    if(action==='resume')return reply(await rpc('resume',actor,payload));
    if(action==='requests')return reply(await rpc(action,actor,{}));
    if(action==='issue'||action==='dismiss'){
      const ticket=String(payload.ticket??'');
      if(!/^[a-f0-9-]{36}$/.test(ticket))return reply({error:'invalid'},400);
      if(action==='dismiss')return reply(await rpc(action,actor,{ticket}));
      const code=randomBytes(8).toString('hex').toUpperCase();
      const result=await rpc(action,actor,{ticket,digest:hash(code)});
      return reply(result?.saved?{code}:result);
    }
    delete payload.proof;
    delete payload.legacyProof;
    // The browser may submit a one-time code, never proofs or activation flags.
    delete payload.activationDigest;
    delete payload.finishActivation;
    const initial=payload.initial;
    delete payload.initial;
    if(action==='enter'&&!payload.confirm&&!payload.code){
      const token=initial??payload.password;
      if(typeof token==='string'&&/^[A-Fa-f0-9]{16}$/.test(token.trim())){
        payload.activationDigest=hash(token.trim().toUpperCase());
      }
      if(initial!==undefined){
        if(!payload.activationDigest||!payload.password)return reply({error:'credentials'},400);
        payload.finishActivation=true;
      }
    }
    if(action==='enter'&&payload.confirm===true&&payload.password===undefined)return reply({error:'password'},400);
    if(action==='change'||action==='password'||(action==='enter'&&payload.password!==undefined)){
      const {password,alias}=payload;
      const creating=action==='change'||action==='password'||payload.confirm===true||payload.finishActivation===true;
      if(creating&&(typeof password!=='string'||Array.from(password).length!==6||!password.trim()))return reply({error:'password'},400);
      if(typeof password!=='string'||password.length<6||password.length>128||typeof alias!=='string'||alias.length>40)return reply({error:'password'},400);
      const salt=createHmac('sha256',secret).update('account:'+alias.normalize('NFKC').trim().replace(/ +/g,' ').toLowerCase()).digest();
      payload.proof='s2:'+(await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex');
      if(action==='change'){
        const {current}=payload;
        if(typeof current!=='string'||current.length<6||current.length>128)return reply({error:'credentials'},400);
        if(current===password)return reply({error:'same'},400);
        const currentProof='s2:'+(await derive(current,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex');
        const oldLegacy=(await derive(current,salt,32)).toString('hex');
        return reply(await rpc(action,actor,{alias,proof:payload.proof,currentProof,oldLegacy}));
      }
      if(action==='enter'&&!payload.confirm)payload.legacyProof=(await derive(password,salt,32)).toString('hex');
      delete payload.password;
    }
    if(action==='enter'){
      const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0].trim();
      payload.guard=createHmac('sha256',secret).update(ip).digest('hex');
    }
    if(['daily','replay','riddles','solve','move','submit'].includes(action))return reply(await play(action,actor,payload,ensureEdition));
    const result=await rpc(action,actor,payload);
    if(action==='logout'&&result?.saved)res.setHeader('Set-Cookie',cookie+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    if(action==='enter'&&result?.alias){
      if(!result.hasPassword||!payload.proof)return reply({error:'upgrade'},409);
      res.setHeader('Set-Cookie',cookie+'='+session+'; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax');
    }
    if(action==='me'&&result?.alias)result.canPrintCrosswords=crosswordPrinter(result);
    reply(result);
  }catch(error){
    const tag=String(error?.message||'').match(/^(?:rpc|image)-\d+$/)?.[0]||'edition';
    console.warn('Osahitz API',tag);
    return reply({error:tag==='edition'?'edition':'offline'},503);
  }
}
