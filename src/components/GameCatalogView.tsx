import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, Dice5, Image, Zap } from 'lucide-react';
import type { CorpusSnapshot, GameType, UILang } from '../types/osasun';
import { LEARNING_GROUPS } from '../utils/learningNavigation';
import { getGameMeta } from '../i18n/translations';
import { GameMotifIcon } from './GameMotifIcon';
interface Props{
  lang:UILang;corpus:CorpusSnapshot;loading?:boolean;onBack:()=>void;onStartPlay:(type:GameType)=>void;onSurprise:()=>void;onMarathon:()=>void;onOpenVisual?:()=>void;
}
export function GameCatalogView({lang,corpus,loading=false,onBack,onStartPlay,onSurprise,onMarathon,onOpenVisual}:Props){
  const eu=lang==='eu';
  const [open,setOpen]=useState<string|null>('words');
  return <div data-testid="learning-catalog" className="max-w-4xl mx-auto space-y-6 pb-12">
    <button type="button" onClick={onBack} className="inline-flex items-center gap-2 min-h-10 text-sm font-semibold text-[#0D7A82] cursor-pointer"><ArrowLeft className="w-4 h-4" aria-hidden="true"/>{eu?'Hasiera':'Inicio'}</button>
    <header className="space-y-2"><h1 className="font-display text-3xl font-extrabold">{eu?'Joko guztiak':'Todos los juegos'}</h1><p className="text-sm text-[#51646F]">{eu?'Aukeratu zer landu nahi duzun. Jokoa zuzenean hasiko da.':'Elige qué quieres practicar. La partida empieza directamente.'}</p></header>
    {onOpenVisual&&<button type="button" data-testid="catalog-visual" onClick={onOpenVisual} className="w-full rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6] p-4 flex items-center gap-3 text-left cursor-pointer hover:border-[#0D7A82]"><Image className="w-7 h-7 shrink-0 text-[#0D7A82]" aria-hidden="true"/><span className="min-w-0 flex-1"><strong className="block">{eu?'Irudi-jokoak':'Juegos visuales'}</strong><span className="text-xs text-[#51646F]">{eu?'Irudia eta hitza, bikoteak eta gurutzegramak':'Identifica imágenes, asocia parejas y resuelve crucigramas'}</span></span><ChevronRight className="w-5 h-5 shrink-0 text-[#0D7A82]" aria-hidden="true"/></button>}
    <div className="space-y-3">
      {LEARNING_GROUPS.map(group=><section key={group.id} data-testid={'learning-group-'+group.id} className="rounded-2xl border border-[#D6DDE0] bg-white overflow-hidden">
        <button type="button" aria-expanded={open===group.id} aria-controls={'group-'+group.id} onClick={()=>setOpen(v=>v===group.id?null:group.id)} className="w-full flex items-center gap-3 px-4 sm:px-5 py-4 text-left cursor-pointer hover:bg-[#F4F9F9]">
          <span className="flex-1 min-w-0"><strong className="block text-base sm:text-lg">{eu?group.title_eu:group.title_es}</strong><span className="text-xs sm:text-sm text-[#51646F]">{eu?group.description_eu:group.description_es}</span></span>
          <span className="text-xs text-[#51646F] tabular-nums">{group.games.length}</span><ChevronDown className={'w-5 h-5 text-[#0D7A82] transition-transform '+(open===group.id?'rotate-180':'')} aria-hidden="true"/>
        </button>
        <div id={'group-'+group.id} hidden={open!==group.id} className="border-t border-[#D6DDE0] divide-y divide-[#E5EAEC]">
          {group.games.map(type=>{
            const meta=getGameMeta(type),unavailable=type==='kontsulta'&&!corpus.consultations?.length;
            return <button type="button" key={type} data-testid={'catalog-'+type} disabled={loading||unavailable} onClick={()=>onStartPlay(type)} className="w-full min-h-[72px] flex items-center gap-3 px-4 sm:px-5 py-3 text-left hover:bg-[#F4F9F9] disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed">
              <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{backgroundColor:meta.softBgHex,color:meta.accentHex}}><GameMotifIcon type={type} className="w-6 h-6"/></span>
              <span className="flex-1 min-w-0"><strong className="block text-sm sm:text-base">{eu?meta.name_eu:meta.name_es}</strong><span className="block mt-0.5 text-xs text-[#51646F]">{unavailable?(eu?'Edukiak argitaratzeko zain':'Pendiente de contenido publicado'):(eu?meta.tagline_eu:meta.tagline_es)}</span></span>
              {!unavailable&&<ChevronRight className="w-4 h-4 text-[#0D7A82] shrink-0" aria-hidden="true"/>}
            </button>;
          })}
        </div>
      </section>)}
    </div>
    <div className="border-t border-[#D6DDE0] pt-4 flex flex-wrap gap-4">
      <button type="button" disabled={loading} onClick={onSurprise} className="min-h-11 inline-flex gap-2 items-center text-sm font-bold text-[#0D7A82] cursor-pointer disabled:opacity-60"><Dice5 className="w-4 h-4" aria-hidden="true"/>{eu?'Ausazko partida':'Partida aleatoria'}</button>
      <button type="button" disabled={loading} onClick={onMarathon} className="min-h-11 inline-flex gap-2 items-center text-sm font-bold text-[#0D7A82] cursor-pointer disabled:opacity-60"><Zap className="w-4 h-4" aria-hidden="true"/>{eu?'Maratoi espresa':'Maratón exprés'}</button>
    </div>
  </div>;
}
