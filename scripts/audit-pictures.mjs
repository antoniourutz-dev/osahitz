import {numberPictures} from '../integrations/centros/catalog.mjs';
// Read-only, opt-in. Run after club-build in a trusted environment. Do not
// log filenames, signed URLs, responses or errors containing puzzle solutions.
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
import {url,key,rpc} from '../server/club.mjs';
import {storageImage} from '../server/rounds.mjs';
import {names,musaiRead} from '../server/musai.mjs';
import {files,readSign} from '../server/akatsak.mjs';
import {renderPicture} from '../server/pictures.mjs';

async function audit(group,items,read,variant){
  let bytes=0,converted=0,failed=0;
  const queue=items.slice();
  async function worker(){
    while(queue.length){
      const item=queue.shift();
      for(let attempt=0;attempt<2;attempt++){
        try{
          const r=await read(item);
          if(!r.ok)throw Error();
          const raw=Buffer.from(await r.arrayBuffer());
          const decode=async input=>sharp(input,{failOn:'warning',limitInputPixels:40000000}).raw().toBuffer();
          await decode(raw);
          if(variant){
            const output=await renderPicture(raw,variant);
            await decode(output);
            converted+=output.length;
          }
          bytes+=raw.length;
          break;
        }catch{
          if(attempt)failed++;
          else await new Promise(resolve=>setTimeout(resolve,700));
        }
      }
    }
  }
  await Promise.all(Array.from({length:group==='gallery'?6:3},worker));
  console.log('audit-img',group,JSON.stringify({checked:items.length,failed,bytes,converted}));
}
async function gallery(){
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from('osahitz_visual_gallery').select('web_path').order('web_path').range(0,999);
  if(error||!data?.length)throw Error();
  const atlas=await readFile('src/data/storageAtlas.ts','utf8');
  const paths=new Set([...data.map(row=>row.web_path),...Array.from(atlas.matchAll(/"path":\s*"([^"]+)"/g),m=>m[1])]);
  const pathsList=[...paths],urls=[];
  while(pathsList.length){
    const chunk=pathsList.splice(0,80);
    const {data,error}=await db.storage.from('osahitz-iruditegia').createSignedUrls(chunk,1800);
    if(error||!data)throw Error();
    for(const row of data){
      if(row.signedUrl&&new URL(row.signedUrl).origin===new URL(url).origin)urls.push(row.signedUrl);
    }
  }
  console.log('audit-img gallery paths',paths.size,'signed',urls.length);
  await audit('gallery',urls,src=>fetch(src,{signal:AbortSignal.timeout(15000),redirect:'error'}));
}
const groups={
  rebus:async()=>{
    const {images}=await rpc('assets');
    const ids=numberPictures(images).map(item=>item.cardId);
    if(new Set(ids).size!==ids.length)throw Error();
    await audit('rebus',ids,id=>storageImage({id}),'webp');
  },
  musai:async()=>audit('musai',await names(),musaiRead,'jpeg'),
  signs:async()=>audit('signs',await files(),readSign,'jpeg'),
  gallery,
};
for(const [group,run] of Object.entries(groups)){
  if(process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[audit-rebus]')&&group!=='rebus')continue;
  try{await run();}catch{console.warn('audit-img unavailable',group);}
}
