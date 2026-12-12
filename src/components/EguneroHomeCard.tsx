import { CalendarCheck2, Clock3, CircleHelp, Images, Puzzle, Grid3X3, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UILang } from '../types/osasun';
import { loadEguneroSession, totalEguneroScore } from '../storage/egunero';
import { madridDate } from '../data/activityRecords';

export function EguneroHomeCard({lang,onStart}:{lang:UILang;onStart:()=>void}) {
  const eu=lang==='eu';
  const [egunero,setEgunero]=useState(()=>loadEguneroSession(madridDate()));
  useEffect(()=>{
    const update=()=>setEgunero(loadEguneroSession(madridDate()));
    const timer=window.setInterval(update,30000);
    window.addEventListener('focus',update);window.addEventListener('storage',update);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',update);window.removeEventListener('storage',update);};
  },[]);
  const eguneroDone=egunero?.scores.length===4;
  return (
      <section className="osahitz-hero-daily rounded-3xl px-4 py-5 sm:px-7 sm:py-6 space-y-3" data-testid="egunero-home">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D7A82] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"><CalendarCheck2 size={14} aria-hidden="true"/>{eu?'Eguneko erronka':'Reto diario'}</span>
          <span className="text-xs font-bold text-[#31545B] inline-flex items-center gap-1.5"><Clock3 size={14} aria-hidden="true"/>2–3 min · 100 {eu?'puntu':'puntos'}</span>
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">Osahitz Egunero</h1>
          <p className="text-sm text-[#31545B] mt-1">{eu?'Lau proba labur. Egunero, erronka berri bat.':'Cuatro pruebas rápidas. Cada día, un nuevo reto.'}</p>
        </div>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {([{icon:Grid3X3,eu:'Hitza',es:'Palabra'},{icon:Puzzle,eu:'Gurutzea',es:'Crucigrama'},{icon:CircleHelp,eu:'Kontsulta',es:'Kontsulta'},{icon:Images,eu:'Bikoteak',es:'Parejas'}]).map(({icon:Icon,eu:e,es})=><span key={e} className="inline-flex items-center gap-1 rounded-lg border border-[#BCDDE0] bg-white/80 px-2 py-1.5 font-semibold text-[11px] sm:text-xs text-[#095C63]"><Icon size={15} aria-hidden="true"/>{eu?e:es}</span>)}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" data-testid="egunero-start" onClick={onStart} className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-[#0D7A82] text-white px-5 py-2.5 font-bold text-sm hover:bg-[#095C63] cursor-pointer"><Play size={16} aria-hidden="true"/>{eguneroDone?eu?'Emaitza ikusi':'Ver resultado':egunero?eu?'Jarraitu':'Continuar':eu?'Hasi erronka':'Empezar reto'}</button>
          {egunero&&<span className="text-xs font-bold text-[#095C63]">{eguneroDone?totalEguneroScore(egunero)+'/100':egunero.scores.length+'/4 '+(eu?'proba':'pruebas')}</span>}
        </div>
      </section>
  );
}
