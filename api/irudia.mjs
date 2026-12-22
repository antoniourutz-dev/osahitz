import {hash,readSession,rpc} from '../server/club.mjs';
import {storageImage,canViewImage} from '../server/rounds.mjs';

export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Robots-Tag','noindex');
  const stop=status=>{res.statusCode=status;res.end();};
  const token=readSession(req);
  if(req.method!=='GET'||!token||process.env.VERCEL_ENV==='preview')return stop(403);
  const match=/^jeroglifiko-(\d{3,5})\.(webp|png|jpe?g)$/.exec(String(req.query?.file));
  if(!match)return stop(404);
  try{
    const deck=await rpc('deck',hash(token));
    if(!canViewImage(deck,match[1]))return stop(403);
    const r=await storageImage({id:match[1]});
    const type=r.headers.get('content-type');
    if(!['image/jpeg','image/webp','image/png'].includes(type))return stop(415);
    res.setHeader('Content-Type',type);
    res.setHeader('Content-Disposition','inline; filename="'+match[0]+'"');
    for await(const part of r.body)res.write(part);
    res.end();
  }catch{if(!res.headersSent)stop(503);else res.end();}
}
