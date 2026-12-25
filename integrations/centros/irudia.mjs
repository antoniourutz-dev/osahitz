import {numberPictures} from './catalog.mjs';
// Supabase Edge. The gateway validates its private credential before Storage access.
// Only a numeric card ID is accepted. Never redirect, log or return the original key.
const base=Deno.env.get('SUPABASE_URL');
const bucket='osahitz-jeroglificos';
const anon=Deno.env.get('SUPABASE_ANON_KEY');
const admin=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const headers=k=>({apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'});
const fail=status=>new Response(null,{status});
Deno.serve(async req=>{
  if(req.method!=='POST')return fail(405);
  const secret=req.headers.get('x-osahitz-gateway');
  if(!secret)return fail(403);
  try{
    const auth=await fetch(base+'/rest/v1/rpc/osahitz_club',{method:'POST',headers:headers(anon),redirect:'error',
      body:JSON.stringify({secret,actor:null,action:'assets',payload:{}})});
    if(!auth.ok)return fail(403);
    const catalog=await auth.json();
    const {id,check}=await req.json();
    const file=check===true?catalog.images[0]:numberPictures(catalog.images).find(x=>
      typeof id==='string'&&/^\d{3,5}$/.test(id)&&x.cardId===id);
    if(!file||!/^juegos\/\d{3,5}__[a-z0-9_-]+\.(?:png|webp|jpe?g)$/.test(file.name))return fail(404);
    const get=path=>fetch(base+'/storage/v1/'+path,{headers:headers(admin),redirect:'error'});
    const read=()=>get('object/authenticated/'+bucket+'/'+file.name);
    let response=await read();
    if(!response.ok)return fail(502);
    if(check===true){
      await response.arrayBuffer();
      const info=await get('bucket/'+bucket);
      if(!info.ok)return fail(503);
      const old=await info.json();
      // One-way transition, only after the database operator enables enforcement.
      if(old.public&&catalog.private){
        const changed=await fetch(base+'/storage/v1/bucket/'+bucket,{method:'PUT',headers:headers(admin),redirect:'error',
          body:JSON.stringify({id:bucket,name:bucket,public:false,file_size_limit:old.file_size_limit,allowed_mime_types:old.allowed_mime_types})});
        if(!changed.ok)return fail(503);
        response=await read();
        if(!response.ok)return fail(502);
        await response.arrayBuffer();
      }
      const updated=await get('bucket/'+bucket);
      if(!updated.ok)return fail(503);
      return Response.json({readable:true,private:(await updated.json()).public===false});
    }
    const type=response.headers.get('content-type')?.split(';')[0];
    if(!['image/jpeg','image/webp','image/png'].includes(type))return fail(415);
    return new Response(response.body,{headers:{'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }catch{return fail(503);}
});
