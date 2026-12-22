import {hash,readSession,rpc} from '../server/club.mjs';
import {names,dictionary,freePairs,checkPair,lookup,musaiRead} from '../server/musai.mjs';

export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  const stop=status=>{res.statusCode=status;res.end();};
  const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
  try{
    if(process.env.VERCEL_ENV==='preview')return stop(403);
    if(req.method==='GET'&&req.query?.check==='ready'){
      const files=await names();
      const test=await musaiRead(files[0]);
      const bytes=new Uint8Array(await test.arrayBuffer());
      res.setHeader('Cache-Control','public, s-maxage=300');
      return json({count:files.length,webp:String.fromCharCode(...bytes.slice(8,12))==='WEBP'});
    }
    const session=readSession(req);
    if(!session||!(await rpc('me',hash(session)))?.alias)return stop(403);
    const files=await names();
    if(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json')){
      const {id,word}=req.body||{};
      return json({ok:checkPair(files,id,word)});
    }
    if(req.method!=='GET')return stop(405);
    if(req.query?.mode==='dictionary')return json(dictionary(files));
    if(req.query?.mode==='pairs')return json(freePairs(files));
    const file=lookup(files,req.query?.image);
    if(!file)return stop(404);
    const response=await musaiRead(file);
    res.setHeader('Content-Type','image/webp');
    res.setHeader('Content-Disposition','inline; filename="irudia.webp"');
    res.setHeader('Cache-Control','private, max-age=600');
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{stop(503);}
}
