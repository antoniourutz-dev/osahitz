import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, Clock3, Dice5, Image, Zap } from 'lucide-react';
import type { CorpusSnapshot, GameType, UILang } from '../types/osasun';
import { LEARNING_GROUPS } from '../utils/learningNavigation';
import { GAME_CATALOG, getGameMeta, LEARNING_SKILLS, type LearningSkill } from '../i18n/translations';
import { GameMotifIcon } from './GameMotifIcon';
import { SkillBadge } from './ui/OsahitzUI';

interface Props{
  lang:UILang;corpus:CorpusSnapshot;loading?:boolean;onBack:()=>void;onStartPlay:(type:GameType)=>void;onSurprise:()=>void;onMarathon:()=>void;onOpenVisual?:()=>void;
}
const SKILL_ORDER: readonly LearningSkill[] = ['recognition', 'comprehension', 'recall', 'application'];

export function GameCatalogView({lang,corpus,loading=false,onBack,onStartPlay,onSurprise,onMarathon,onOpenVisual}:Props){
  const eu=lang==='eu';
  const [open,setOpen]=useState<string|null>('words');
  const [skillFilter,setSkillFilter]=useState<LearningSkill|'all'>('all');

  const renderGameRow=(type:GameType)=>{
    const meta=getGameMeta(type),unavailable=type==='kontsulta'&&!corpus.consultations?.length;
    return <button type="button" key={type} data-testid={'catalog-'+type} disabled={loading||unavailable} onClick={()=>onStartPlay(type)} className="w-full min-h-[76px] flex items-center gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[#F4F9F9] disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed">
      <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{backgroundColor:meta.softBgHex,color:meta.accentHex}}><GameMotifIcon type={type} className="w-6 h-6"/></span>
      <span className="flex-1 min-w-0 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <strong className="text-sm sm:text-base text-[#1B2A32]">{eu?meta.name_eu:meta.name_es}</strong>
          <SkillBadge skill={meta.skill} lang={lang}/>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#51646F]"><Clock3 className="w-3 h-3" aria-hidden="true"/>~{meta.estimatedMin} min</span>
        </span>
        <span className="block text-xs text-[#51646F]">{unavailable?(eu?'Edukiak argitaratzeko zain':'Pendiente de contenido publicado'):(eu?meta.didacticGoal_eu:meta.didacticGoal_es)}</span>
      </span>
      {!unavailable&&<ChevronRight className="w-4 h-4 text-[#0D7A82] shrink-0" aria-hidden="true"/>}
    </button>;
  };

  const filteredBySkill=skillFilter==='all'?[]:GAME_CATALOG.filter(g=>g.skill===skillFilter).map(g=>g.id);

  return <div data-testid="learning-catalog" className="max-w-4xl mx-auto space-y-6 pb-12">
    <button type="button" onClick={onBack} className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-[#0D7A82] cursor-pointer"><ArrowLeft className="w-4 h-4" aria-hidden="true"/>{eu?'Hasiera':'Inicio'}</button>
    <header className="space-y-2">
      <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">{eu?'Joko guztiak':'Todos los juegos'}</h1>
      <p className="text-sm text-[#51646F]">{eu?'Aukeratu landu nahi duzun helburu didaktikoa edo jokoa. Partida zuzenean hasiko da.':'Elige el objetivo didáctico o el juego que quieres practicar. La partida empieza directamente.'}</p>
    </header>

    <div data-testid="catalog-skill-filter" role="group" aria-label={eu?'Iragazi trebetasunaren arabera':'Filtrar por destreza pedagógica'} className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={skillFilter==='all'} onClick={()=>setSkillFilter('all')} className={'min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer '+(skillFilter==='all'?'bg-[#0D7A82] text-white border-[#0D7A82]':'bg-white border-[#D6DDE0] text-[#31545B] hover:border-[#0D7A82]')}>{eu?'Guztiak':'Todas'} ({GAME_CATALOG.length})</button>
      {SKILL_ORDER.map(skill=><button type="button" key={skill} data-testid={'skill-filter-'+skill} aria-pressed={skillFilter===skill} onClick={()=>setSkillFilter(skill)} className={'min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer '+(skillFilter===skill?'bg-[#0D7A82] text-white border-[#0D7A82]':'bg-white border-[#D6DDE0] text-[#31545B] hover:border-[#0D7A82]')}>{eu?LEARNING_SKILLS[skill].label_eu:LEARNING_SKILLS[skill].label_es}</button>)}
    </div>

    {onOpenVisual&&<button type="button" data-testid="catalog-visual" onClick={onOpenVisual} className="w-full rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6] p-4 flex items-center gap-3 text-left cursor-pointer hover:border-[#0D7A82]"><Image className="w-7 h-7 shrink-0 text-[#0D7A82]" aria-hidden="true"/><span className="min-w-0 flex-1"><strong className="block text-[#1B2A32]">{eu?'Irudi-jokoak eta atlasa':'Juegos visuales y atlas'}</strong><span className="text-xs text-[#31545B]">{eu?'Irudia eta hitza, bikoteak, gurutzegramak eta anatomia-atlasa':'Identifica imágenes, asocia parejas, resuelve crucigramas y explora el atlas'}</span></span><ChevronRight className="w-5 h-5 shrink-0 text-[#0D7A82]" aria-hidden="true"/></button>}

    {skillFilter!=='all'?(
      <section data-testid="catalog-skill-results" className="rounded-2xl border border-[#D6DDE0] bg-white overflow-hidden">
        <div className="px-4 sm:px-5 py-3 bg-[#FBF7F0] border-b border-[#E5EAEC]">
          <p className="text-xs font-semibold text-[#51646F]">{eu?LEARNING_SKILLS[skillFilter].desc_eu:LEARNING_SKILLS[skillFilter].desc_es}</p>
        </div>
        <div className="divide-y divide-[#E5EAEC]">{filteredBySkill.map(renderGameRow)}</div>
      </section>
    ):(
      <div className="space-y-3">
        {LEARNING_GROUPS.map(group=><section key={group.id} data-testid={'learning-group-'+group.id} className="rounded-2xl border border-[#D6DDE0] bg-white overflow-hidden">
          <button type="button" aria-expanded={open===group.id} aria-controls={'group-'+group.id} onClick={()=>setOpen(v=>v===group.id?null:group.id)} className="w-full flex items-center gap-3 px-4 sm:px-5 py-4 text-left cursor-pointer hover:bg-[#F4F9F9]">
            <span className="flex-1 min-w-0"><strong className="block text-base sm:text-lg text-[#1B2A32]">{eu?group.title_eu:group.title_es}</strong><span className="text-xs sm:text-sm text-[#51646F]">{eu?group.description_eu:group.description_es}</span></span>
            <span className="text-xs text-[#51646F] tabular-nums">{group.games.length}</span><ChevronDown className={'w-5 h-5 text-[#0D7A82] transition-transform '+(open===group.id?'rotate-180':'')} aria-hidden="true"/>
          </button>
          <div id={'group-'+group.id} hidden={open!==group.id} className="border-t border-[#D6DDE0] divide-y divide-[#E5EAEC]">
            {group.games.map(renderGameRow)}
          </div>
        </section>)}
      </div>
    )}

    <div className="border-t border-[#D6DDE0] pt-4 flex flex-wrap gap-4">
      <button type="button" disabled={loading} onClick={onSurprise} className="min-h-11 inline-flex gap-2 items-center text-sm font-bold text-[#0D7A82] cursor-pointer disabled:opacity-60"><Dice5 className="w-4 h-4" aria-hidden="true"/>{eu?'Ausazko partida':'Partida aleatoria'}</button>
      <button type="button" disabled={loading} onClick={onMarathon} className="min-h-11 inline-flex gap-2 items-center text-sm font-bold text-[#0D7A82] cursor-pointer disabled:opacity-60"><Zap className="w-4 h-4" aria-hidden="true"/>{eu?'Maratoi espresa':'Maratón exprés'}</button>
    </div>
  </div>;
}
