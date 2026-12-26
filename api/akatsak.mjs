import {sendPicture} from '../server/pictures.mjs';
import {hash,readSession,rpc} from '../server/club.mjs';
import {files,draw,find,readSign,newRound,lookupNotice} from '../server/akatsak.mjs';

export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  const stop=status=>{res.statusCode=status;res.end();};
  const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
  try{
    if(process.env.VERCEL_ENV==='preview')return stop(403);
    if(req.method==='GET'&&req.query?.check==='ready'){
      const list=await files();
      const sizes=await Promise.all(list.slice(0,5).map(async name=>(await (await readSign(name)).arrayBuffer()).byteLength));
      res.setHeader('Cache-Control','public, s-maxage=300');
      return json({count:list.length,checked:sizes.length,ready:sizes.length>0&&sizes.every(n=>n>0)});
    }
    const session=readSession(req);
    if(!session||!(await rpc('me',hash(session)))?.alias)return stop(403);
    const list=await files();
    if(req.method==='GET'&&!req.query?.image)return json(req.query?.edition==='2'?newRound(list):draw(list));
    if(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json')){
      const {id,answer}=req.body||{};
      const card=lookupNotice(id)??find(list,id);
      if(!card||typeof answer!=='boolean')return stop(400);
      return json({ok:answer===card.valid,valid:card.valid,correct:card.correct,why:card.why});
    }
    if(req.method!=='GET')return stop(405);
    const card=find(list,req.query.image);
    if(!card)return stop(404);
    const r=await readSign(card.name);
    await sendPicture(req,res,r,'kartela');
  }catch{stop(503);}
}
