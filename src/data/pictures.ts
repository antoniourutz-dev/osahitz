import {club,demo} from './clubApi';

type Reason='session'|'denied'|'missing'|'server'|'invalid'|'network'|'timeout';
export class PictureError extends Error {
  constructor(public reason:Reason){super(reason);}
}

const pending=new Map<string,Promise<string>>();
const cache=new Map<string,{url:string;until:number}>();
let size=0;
function forget(src:string){
  size-=cache.get(src)?.url.length??0;
  cache.delete(src);
}
export function cachedPicture(src:string){
  const entry=cache.get(src);
  if(entry&&entry.until>Date.now())return entry.url;
  forget(src);
}
function remember(src:string,url:string){
  forget(src);
  cache.set(src,{url,until:Date.now()+300000});
  size+=url.length;
  while(cache.size>48||size>16000000)forget(cache.keys().next().value!);
}
// The feedback screen may be open for longer than the in-memory TTL.
// Transfer its already verified bytes to the next round without another request.
export function retainPictures(urls:ReadonlyMap<string,string>){
  for(const [src,url] of urls)remember(src,url);
}
if(typeof window!=='undefined'){
  const clear=()=>{cache.clear();pending.clear();size=0;};
  window.addEventListener('osahitz-profile',clear);
  window.addEventListener('pagehide',clear);
}

function sourceOf(src:string){
  if(src.startsWith('/irudiak/'))return 'rebus';
  if(src.startsWith('/api/musai?'))return 'musai';
  if(src.startsWith('/api/akatsak?'))return 'sign';
  return 'library';
}
const reported=new Map<string,number>();
function report(src:string,reason:Reason,result:'failed'|'recovered'){
  if(demo||typeof window==='undefined')return;
  const source=sourceOf(src),key=[source,reason,result].join('-');
  if((reported.get(key)??0)>Date.now())return;
  reported.set(key,Date.now()+60000);
  // Never send the URL, token, answers, profile or exception text.
  void fetch('/api/irudia',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({source,reason,result}),keepalive:true}).catch(()=>{});
}
export function pictureVariant(src:string,attempt:number){
  const source=sourceOf(src);
  if(source==='library')return src;
  const format=source==='rebus'?['webp','webp','jpeg','original']:['original','original','jpeg','jpeg'];
  const variant=format[attempt];
  return variant==='original'?src:src+(src.includes('?')?'&':'?')+'variant='+variant;
}

let checking:Promise<boolean>|undefined;
async function checkSession(){
  checking??=club<{alias:string}|null>('me',{},AbortSignal.timeout(7000))
    .then(member=>!!member?.alias).finally(()=>{checking=undefined;});
  return checking;
}
async function decode(blob:Blob){
  if(!blob.size||blob.size>10000000||!/^image\/(webp|jpeg|png|svg\+xml|avif|gif)$/i.test(blob.type.split(';')[0]))throw new PictureError('invalid');
  const url=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new PictureError('invalid'));
    reader.readAsDataURL(blob);
  });
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{
    image.onload=()=>image.naturalWidth&&image.naturalHeight?resolve():reject(new PictureError('invalid'));
    image.onerror=()=>reject(new PictureError('invalid'));
    image.src=url;
  });
  if(image.decode)await image.decode().catch(()=>{throw new PictureError('invalid');});
  return url;
}

async function download(src:string,attempt:number,force:boolean){
  const controller=new AbortController();
  const work=async()=>{
    const r=await fetch(pictureVariant(src,attempt),{signal:controller.signal,credentials:'same-origin',
      cache:attempt||force?'reload':'default',referrerPolicy:'no-referrer'});
    if(!r.ok){
      if(r.status===401||r.status===403)throw new PictureError('denied');
      throw new PictureError(r.status===404?'missing':'server');
    }
    return decode(await r.blob());
  };
  let timer:ReturnType<typeof setTimeout>;
  const timeout=new Promise<never>((_,reject)=>{
    timer=setTimeout(()=>{reject(new PictureError('timeout'));controller.abort();},attempt===0?12000:26000);
  });
  try{return await Promise.race([work(),timeout]);}finally{clearTimeout(timer!);}
}
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function getPicture(src:string,force:boolean){
  let reason:Reason='network';
  for(let attempt=0;attempt<4;attempt++){
    if(typeof navigator!=='undefined'&&navigator.onLine===false&&attempt>0)break;
    if(attempt)await wait([0,400,1100,2400][attempt]+Math.random()*180);
    try{
      const data=await download(src,attempt,force);
      if(attempt)report(src,reason,'recovered');
      return data;
    }catch(error){
      reason=error instanceof PictureError?error.reason:'network';
      if(reason==='denied'&&sourceOf(src)!=='library'){
        const active=await checkSession().catch(()=>undefined);
        if(active===false){reason='session';break;}
        if(active&&attempt>0)break;
      }
    }
  }
  report(src,reason,'failed');
  throw new PictureError(reason);
}

// Share the actual decoded bytes, including for no-store endpoints and the zoom view.
export function loadPicture(src:string,force=false):Promise<string>{
  if(!src)return Promise.reject(new PictureError('missing'));
  const ready=!force&&cachedPicture(src);
  if(ready)return Promise.resolve(ready);
  const existing=pending.get(src);
  if(existing)return existing;
  const task=getPicture(src,force).then(url=>{
    if(pending.get(src)===task)remember(src,url);
    return url;
  }).finally(()=>{if(pending.get(src)===task)pending.delete(src);});
  pending.set(src,task);
  return task;
}

export async function pictureList<T>(request:(signal:AbortSignal)=>Promise<T>,parent:AbortSignal){
  for(let attempt=0;;attempt++){
    if(parent.aborted)throw parent.reason;
    const controller=new AbortController(),abort=()=>controller.abort();
    const timer=setTimeout(abort,22000);
    parent.addEventListener('abort',abort);
    try{return await request(controller.signal);}
    catch(e){
      if(parent.aborted||attempt===3||e instanceof Error&&e.message==='session')throw e;
    }finally{clearTimeout(timer);parent.removeEventListener('abort',abort);}
    await wait([400,1100,2400][attempt]);
  }
}
