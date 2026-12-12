import {lazy,Suspense,useState} from 'react';
import type {UILang} from '../types/osasun';
import type {EguneroSession} from '../storage/egunero';
const Panel=lazy(()=>import('./LeaguePanel').then(m=>({default:m.LeaguePanel})));
export function LeagueAccess(props:{lang:UILang; result:EguneroSession|null}){
  const [open,setOpen]=useState(false);
  const env=import.meta.env;
  if(!env?.VITE_LEAGUE_URL||!env.VITE_LEAGUE_PUBLIC_KEY)return null;
  try{
    const url=new URL(env.VITE_LEAGUE_URL);
    if(url.protocol!=='https:'||!env.VITE_OPOSIK_SUPABASE_URL||url.origin===new URL(env.VITE_OPOSIK_SUPABASE_URL).origin)return null;
  }catch{return null;}
  return <details className="eg-recall text-left" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{props.lang==='eu'?'Ligak eta sailkapenak':'Ligas y clasificaciones'}</summary>
    {open&&<Suspense fallback={<p role="status">…</p>}><Panel {...props}/></Suspense>}
  </details>;
}
