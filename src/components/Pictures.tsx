import {useEffect,useState,type ImgHTMLAttributes} from 'react';
import {cachedPicture,loadPicture,PictureError} from '../data/pictures';

type State={key:string;urls:Map<string,string>;error?:string};
function snapshot(key:string):State{
  const urls=new Map<string,string>();
  for(const src of JSON.parse(key)){
    // Static worksheets can render the original URL without a browser decoder.
    const value=typeof Image==='undefined'?src:cachedPicture(src);
    if(value)urls.set(src,value);
  }
  return {key,urls};
}
export function usePictures(sources:string[]){
  const unique=[...new Set(sources)],key=JSON.stringify(unique);
  const [state,set]=useState<State>(()=>snapshot(key));
  const [attempt,retry]=useState(0);
  const current=state.key===key?state:snapshot(key);
  const ready=current.urls.size===unique.length;
  const again=()=>retry(x=>x+1);
  useEffect(()=>{
    let live=true;
    const next=snapshot(key),list:string[]=JSON.parse(key);
    set(next);
    const queue=list.filter(src=>!next.urls.has(src));
    async function worker(){
      while(live&&queue.length){
        const src=queue.shift()!;
        try{
          const url=await loadPicture(src,attempt>0);
          if(live)set(old=>({...old,urls:new Map(old.urls).set(src,url)}));
        }catch(e){
          if(live)set(old=>({...old,error:e instanceof PictureError?e.reason:'network'}));
        }
      }
    }
    for(let i=0;i<3;i++)void worker();
    return ()=>{live=false;};
  },[key,attempt]);
  useEffect(()=>{
    if(!current.error)return;
    const resume=()=>retry(x=>x+1);
    window.addEventListener('online',resume);
    if(current.error==='session')window.addEventListener('focus',resume);
    return ()=>{window.removeEventListener('online',resume);window.removeEventListener('focus',resume);};
  },[current.error]);
  return {ready,urls:current.urls,error:current.error,again,count:unique.length};
}

export function PictureStatus({pictures:p,eu=true,alternate}:{pictures:ReturnType<typeof usePictures>;eu?:boolean;alternate?:()=>void}){
  if(p.ready)return null;
  const expired=p.error==='session';
  return <div className="picture-status" role={p.error?'alert':'status'} aria-live="polite">
    {!p.error?<><progress max={p.count} value={p.urls.size}/><span>{eu?'Irudiak prestatzen…':'Preparando imágenes…'} {p.urls.size}/{p.count}</span></>:<>
      <span>{expired?(eu?'Saioa amaitu da. Hasi saioa beste fitxa batean.':'La sesión ha caducado. Entra en otra pestaña.'):
        eu?'Ezin izan dira irudi guztiak kargatu.':'No se han podido cargar todas las imágenes.'}</span>
      {expired&&<a href="/" target="_blank" rel="noopener noreferrer">{eu?'Saioa hasi':'Iniciar sesión'}</a>}
      <button type="button" onClick={p.again}>{eu?'Saiatu berriro':'Reintentar'}</button>
      {alternate&&!expired&&<button type="button" onClick={alternate}>{eu?'Beste bat':'Probar otra'}</button>}
    </>}
  </div>;
}

// Keep native lazy loading for long galleries. Recover a failed thumbnail in place.
export function Thumbnail({src,...props}:ImgHTMLAttributes<HTMLImageElement>&{src:string}){
  const [replacement,set]=useState<{src:string;url?:string}>();
  const current=replacement?.src===src?replacement:undefined;
  if(current&&!current.url)return <span className="text-xs" role="img" aria-label={props.alt||'Irudia'}>—</span>;
  return <img {...props} src={current?.url||cachedPicture(src)||src} onError={e=>{
    e.currentTarget.style.visibility='hidden';
    void loadPicture(src,true).then(url=>set({src,url})).catch(()=>set({src}));
  }} onLoad={e=>{e.currentTarget.style.visibility='';props.onLoad?.(e);}}/>;
}
