import type { UILang } from '../types/osasun';

/** Navigation changes only the visible task; answers remain in the game state. */
export function ActivityPager({ids,active,onChange,lang}:{ids:string[];active:string;onChange:(id:string)=>void;lang:UILang}) {
  if(ids.length<2)return null;
  const index=Math.max(0,ids.indexOf(active));
  return <nav className="activity-pager" aria-label={lang==='eu'?'Jardueren nabigazioa':'Navegación de actividades'}>
    <button type="button" disabled={index===0} onClick={()=>onChange(ids[index-1])} aria-label={lang==='eu'?'Aurreko jarduera':'Actividad anterior'}>←</button>
    <label className="sr-only" htmlFor="activity-picker">{lang==='eu'?'Jarduera':'Actividad'}</label>
    <select id="activity-picker" value={ids[index]} onChange={e=>onChange(e.target.value)}>{ids.map((id,i)=><option key={id} value={id}>{lang==='eu'?'Jarduera':'Actividad'} {i+1} / {ids.length}</option>)}</select>
    <button type="button" disabled={index===ids.length-1} onClick={()=>onChange(ids[index+1])} aria-label={lang==='eu'?'Hurrengo jarduera':'Actividad siguiente'}>→</button>
  </nav>;
}
