import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, Flame, Grid3X3, Image, Play, RotateCcw } from 'lucide-react';
import type { AppSection, CorpusSnapshot, GameInstance, GameType, UILang } from '../types/osasun';
import { getTodayIsoDate, type PlayerProgress } from '../storage/playerProgress';
import { getGameMeta } from '../i18n/translations';
import { GameMotifIcon } from './GameMotifIcon';
import { SkillBadge } from './ui/OsahitzUI';
import { dailyWordleStatus, quickGameCount } from '../utils/learningNavigation';

interface Props {
  lang: UILang; corpus: CorpusSnapshot; progress: PlayerProgress; discoveredCount: number;
  dueReviewCount?: number;
  loading?: boolean; dailyLoading?: boolean; resumableGame?: GameInstance | null;
  onNavigate: (section: AppSection) => void; onOpenVisual?:()=>void; onStartPlay: (type: GameType) => void;
  onStartDailyChallenge: () => void; onResume: () => void; onStartSpacedReview?: () => void;
}

export function HomeView({lang,corpus,progress,discoveredCount,dueReviewCount=0,loading=false,dailyLoading=false,resumableGame,onNavigate,onOpenVisual,onStartPlay,onStartDailyChallenge,onResume,onStartSpacedReview}:Props) {
  const eu=lang==='eu', day=getTodayIsoDate();
  const status=dailyWordleStatus(day);
  const completed=status==='won'||status==='lost'||progress.dailyCompletedDate===day;
  const hasConsultation=Boolean(corpus.consultations?.length);
  const featured:GameType[]=hasConsultation?['gurutzegrama','kontsulta']:['gurutzegrama'];
  const dailyMeta=getGameMeta('hitz_ezkutua');
  return <div data-testid="learning-home" className="max-w-5xl mx-auto space-y-6 sm:space-y-8 pb-10">
    <section className="space-y-2 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#0D7A82]"><Clock3 className="w-4 h-4" aria-hidden="true"/> {eu?'Zure 5–10 minutuko tartea':'Tu pausa de 5–10 minutos'}</p>
        {progress.streakDays>0&&<span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#E5C77B] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E] tabular-nums"><Flame className="w-3.5 h-3.5" aria-hidden="true"/>{progress.streakDays} {eu?'eguneko bolada':'días de racha'}</span>}
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1B2A32]">{eu?'Zer landuko dugu gaur?':'¿Qué practicamos hoy?'}</h1>
      <p className="max-w-xl text-sm sm:text-base text-[#51646F]">{eu?'Landu osasun-arloko euskara, egunero pixka bat.':'Practica el euskera sanitario, un poco cada día.'}</p>
    </section>

    <section data-testid="daily-feature" className="rounded-3xl bg-[#E6F5F6] border-2 border-[#BCDDE0] px-4 py-4 sm:px-7 sm:py-7 flex items-center justify-between gap-3 sm:gap-8">
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold tracking-wider uppercase text-[#095C63]">{eu?'Gaurko hitza':'Palabra del día'}</p>
          <SkillBadge skill={dailyMeta.skill} lang={lang}/>
          {completed&&<span className="inline-flex items-center gap-1 text-xs font-bold text-[#065F46]"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true"/>{eu?'Amaituta':'Finalizado'}</span>}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">{eu?dailyMeta.name_eu:dailyMeta.name_es}</h2>
        <p className="text-sm text-[#31545B]">{eu?'Eguneko osasun-hitz bat. Sei saiakera.':'Una palabra sanitaria al día. Seis intentos.'} · ~{dailyMeta.estimatedMin} min</p>
        <button type="button" data-testid="daily-start" disabled={loading||dailyLoading} onClick={onStartDailyChallenge} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D7A82] px-4 sm:px-5 py-2.5 text-white font-bold text-sm hover:bg-[#095C63] disabled:opacity-60 cursor-pointer">
          <Play className="w-4 h-4" aria-hidden="true"/>{dailyLoading?(eu?'Kargatzen…':'Cargando…'):completed?(eu?'Emaitza ikusi':'Ver resultado'):status==='playing'?(eu?'Jarraitu':'Continuar'):(eu?'Jokatu':'Jugar')}
        </button>
      </div>
      <div aria-hidden="true" className="shrink-0 w-[76px] min-[375px]:w-[100px] sm:w-[155px] grid grid-cols-5 gap-1.5">
        {Array.from({length:25},(_,i)=><span key={i} className={'aspect-square rounded-md border '+(i===0||i===3||i===7||i===8?'bg-[#15805E] border-[#15805E]':i===1||i===5?'bg-[#C58B24] border-[#C58B24]':i<10?'bg-[#9FAFB4] border-[#9FAFB4]':'bg-white border-[#BCDDE0]')}/>)}
      </div>
    </section>

    {(resumableGame || (dueReviewCount >= 4 && onStartSpacedReview)) && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {resumableGame&&<button type="button" data-testid="resume-game" onClick={onResume} className="w-full rounded-2xl border-2 border-[#0D7A82]/35 bg-white p-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer transition-colors">
          <span className="rounded-xl bg-[#E6F5F6] text-[#0D7A82] w-11 h-11 flex items-center justify-center shrink-0"><GameMotifIcon type={resumableGame.gameType} className="w-6 h-6"/></span>
          <span className="min-w-0 flex-1"><strong className="block text-sm text-[#1B2A32]">{eu?'Partidarekin jarraitu':'Continuar partida'}</strong><span className="block truncate text-xs text-[#51646F]">{eu?getGameMeta(resumableGame.gameType).name_eu:getGameMeta(resumableGame.gameType).name_es}</span></span>
          <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
        </button>}
        {dueReviewCount>=4&&onStartSpacedReview&&<button type="button" data-testid="home-spaced-review" disabled={loading} onClick={onStartSpacedReview} className="w-full rounded-2xl border-2 border-[#E5C77B] bg-[#FFFBEB] p-4 flex items-center gap-3 text-left hover:border-[#B45309] disabled:opacity-60 cursor-pointer transition-colors">
          <span className="rounded-xl bg-[#FEF3C7] text-[#92400E] w-11 h-11 flex items-center justify-center shrink-0"><RotateCcw className="w-5 h-5" aria-hidden="true"/></span>
          <span className="min-w-0 flex-1"><strong className="block text-sm text-[#1B2A32]">{eu?'Gaurko errepaso gomendatua':'Repaso recomendado hoy'}</strong><span className="block text-xs text-[#51646F] tabular-nums">{dueReviewCount} {eu?'hitz berrikusteko prest':'palabras listas para reforzar'}</span></span>
          <ChevronRight className="w-5 h-5 text-[#92400E] shrink-0" aria-hidden="true"/>
        </button>}
      </div>
    )}

    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">{eu?'Gomendatutako jarduerak':'Actividades recomendadas'}</h2>
        <span className="text-xs text-[#51646F]">{eu?'Hasi berehala':'Empieza al instante'}</span>
      </div>
      <div className={'grid grid-cols-1 gap-3 '+(hasConsultation?'sm:grid-cols-2':'')}>
        {featured.map(type=>{
          const meta=getGameMeta(type);
          return <button key={type} type="button" data-testid={'featured-'+type} onClick={()=>onStartPlay(type)} disabled={loading} className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 flex items-center gap-3 text-left hover:border-[#0D7A82] disabled:opacity-60 cursor-pointer transition-colors">
            <span className="rounded-xl w-12 h-12 flex items-center justify-center shrink-0" style={{backgroundColor:meta.softBgHex,color:meta.accentHex}}><GameMotifIcon type={type} className="w-7 h-7"/></span>
            <span className="flex-1 min-w-0 space-y-1">
              <span className="flex flex-wrap items-center gap-2"><strong className="text-base text-[#1B2A32]">{eu?meta.name_eu:meta.name_es}</strong><SkillBadge skill={meta.skill} lang={lang}/></span>
              <span className="block text-xs sm:text-sm text-[#51646F]">{type==='gurutzegrama'?(eu?quickGameCount(type)+' hitzeko gurutzegrama laburra':'Crucigrama breve de '+quickGameCount(type)+' palabras'):(eu?'Landu benetako egoera komunikatiboak.':'Practica situaciones de comunicación profesional.')} · ~{meta.estimatedMin} min</span>
            </span>
            <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
          </button>;
        })}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {onOpenVisual&&<button type="button" data-testid="home-visual" onClick={onOpenVisual} className="w-full rounded-2xl border border-[#BCDDE0] bg-white px-4 py-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer transition-colors"><span className="w-11 h-11 rounded-xl bg-[#E6F5F6] flex items-center justify-center shrink-0"><Image className="w-6 h-6 text-[#0D7A82]" aria-hidden="true"/></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#1B2A32]">{eu?'Iruditegia eta atlasa':'Diccionario visual y atlas'}</strong><span className="text-xs text-[#51646F]">{eu?'Osasun-hitzak irudien eta anatomia-laminen bidez':'Vocabulario sanitario con imágenes y atlas anatómico'}</span></span><ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/></button>}
        <button type="button" data-testid="open-catalog" onClick={()=>onNavigate('catalog')} className="w-full rounded-2xl border border-[#D6DDE0] bg-white px-4 py-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer transition-colors">
          <span className="w-11 h-11 rounded-xl bg-[#F3EBDD] flex items-center justify-center shrink-0"><Grid3X3 className="w-6 h-6 text-[#0D7A82]" aria-hidden="true"/></span>
          <span className="min-w-0 flex-1"><strong className="block text-sm text-[#1B2A32]">{eu?'Joko guztiak':'Todos los juegos'}</strong><span className="text-xs text-[#51646F]">{eu?'Hitzak, loturak eta euskara lanean':'Vocabulario, asociaciones y euskera profesional'}</span></span>
          <ArrowRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
        </button>
      </div>
    </section>

    <section aria-label={eu?'Kontsulta eta aurrerapena':'Consulta y progreso'} className="border-t border-[#D6DDE0] pt-4 flex flex-wrap items-center justify-between gap-3">
      <button type="button" onClick={()=>onNavigate('dictionary')} className="inline-flex items-center gap-2 min-h-11 text-sm font-bold text-[#0D7A82] hover:underline cursor-pointer"><BookOpen className="w-4 h-4" aria-hidden="true"/>{eu?'Osasun hiztegia':'Diccionario sanitario'}</button>
      <button type="button" data-testid="open-progress" onClick={()=>onNavigate('progress')} className="text-sm font-bold text-[#0D7A82] hover:underline cursor-pointer min-h-11">{eu?'Nire aurrerapena':'Mi progreso'} <span className="ml-1 font-normal text-[#51646F] tabular-nums">{discoveredCount} {eu?'hitz':'palabras'}</span></button>
    </section>
  </div>;
}
