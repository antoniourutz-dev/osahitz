// The gateway authenticates with the same service credential as the private rebus reader.
const base=Deno.env.get('SUPABASE_URL');
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const anon=Deno.env.get('SUPABASE_ANON_KEY');
const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'};
const bucket='osahitz-iruditegia';
const stop=status=>new Response(null,{status});
Deno.serve(async req=>{
  const secret=req.headers.get('x-osahitz-gateway');
  if(req.method!=='POST'||!secret)return stop(403);
  try{
    const auth=await fetch(base+'/rest/v1/rpc/osahitz_club',{method:'POST',redirect:'error',
      headers:{apikey:anon,'Content-Type':'application/json'},
      body:JSON.stringify({secret,actor:null,action:'assets',payload:{}})});
    if(!auth.ok||!Array.isArray((await auth.json())?.images))return stop(403);
    const {name}=await req.json();
    const valid=s=>typeof s==='string'&&/^[a-z0-9ñü_-]+\.(webp|png|jpe?g)$/i.test(s);
    if(name===undefined){
      const names=[];
      for(let offset=0;offset<10000;offset+=500){
        const list=await fetch(base+'/storage/v1/object/list/'+bucket,{method:'POST',headers,redirect:'error',
          body:JSON.stringify({prefix:'akatsak/',limit:500,offset,sortBy:{column:'name',order:'asc'}})});
        if(!list.ok)return stop(502);
        const rows=await list.json();
        for(const row of rows)if(row.id&&valid(row.name))names.push(row.name);
        if(rows.length<500)break;
      }
      return Response.json(names);
    }
    if(!valid(name))return stop(400);
    const image=await fetch(base+'/storage/v1/object/authenticated/'+bucket+'/akatsak/'+encodeURIComponent(name),{headers,redirect:'error'});
    if(!image.ok)return stop(404);
    return new Response(image.body,{headers:{'Content-Type':image.headers.get('Content-Type')||'application/octet-stream','Cache-Control':'private, no-store'}});
  }catch{return stop(503)}
});
