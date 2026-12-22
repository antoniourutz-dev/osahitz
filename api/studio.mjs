import {hash,readSession,rpc} from '../server/club.mjs';
import {canReadWorkshop} from '../server/crosswordPrint.mjs';
import files from '../server/studio.generated.mjs';

export default async function studio(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Robots-Tag','noindex');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const stop=status=>{res.statusCode=status;res.end();};
  if(req.method!=='GET')return stop(405);
  const session=readSession(req);
  if(!session||process.env.VERCEL_ENV==='preview')return stop(403);
  const file=req.query?.file;
  if(typeof file!=='string'||!Object.hasOwn(files,file))return stop(404);
  try{
    const member=await rpc('me',hash(session));
    if(!canReadWorkshop(member,file))return stop(403);
    res.setHeader('Content-Type','text/javascript; charset=utf-8');
    res.statusCode=200;
    res.end(files[file]);
  }catch{return stop(503);}
}
