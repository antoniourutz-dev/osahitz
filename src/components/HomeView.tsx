import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, Grid3X3, Image, Play } from 'lucide-react';
import type { AppSection, CorpusSnapshot, GameInstance, GameType, UILang } from '../types/osasun';
import { getTodayIsoDate, type PlayerProgress } from '../storage/playerProgress';
import { getGameMeta } from '../i18n/translations';
import { GameMotifIcon } from './GameMotifIcon';
import { dailyWordleStatus, quickGameCount } from '../utils/learningNavigation';

interface Props {
  lang: UILang; corpus: CorpusSnapshot; progress: PlayerProgress; discoveredCount: number;
  loading?: boolean; dailyLoading?: boolean; resumableGame?: GameInstance | null;
  onNavigate: (section: AppSection) => void; onOpenVisual?:()=>void; onStartPlay: (type: GameType) => void;
  onStartDailyChallenge: () => void; onResume: () => void;
}

export function HomeView({lang,corpus,progress,discoveredCount,loading=false,dailyLoading=false,resumableGame,onNavigate,onOpenVisual,onStartPlay,onStartDailyChallenge,onResume}:Props) {
  const eu=lang==='eu', day=getTodayIsoDate();
  const status=dailyWordleStatus(day);
  const completed=status==='won'||status==='lost'||progress.dailyCompletedDate===day;
  const hasConsultation=Boolean(corpus.consultations?.length);
  const featured:GameType[]=hasConsultation?['gurutzegrama','kontsulta']:['gurutzegrama'];
  return <div data-testid="learning-home" className="max-w-5xl mx-auto space-y-7 sm:space-y-9 pb-10">
    <section className="space-y-2 pt-2">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#0D7A82]"><Clock3 className="w-4 h-4" aria-hidden="true"/> {eu?'Zure 5–10 minutuko tartea':'Tu pausa de 5–10 minutos'}</p>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1B2A32]">{eu?'Zer landuko dugu gaur?':'¿Qué practicamos hoy?'}</h1>
      <p className="max-w-xl text-sm sm:text-base text-[#51646F]">{eu?'Landu osasun-arloko euskara, egunero pixka bat.':'Practica el euskera sanitario, un poco cada día.'}</p>
    </section>
    <section data-testid="daily-feature" className="rounded-3xl bg-[#E6F5F6] border border-[#BCDDE0] px-4 py-4 sm:px-7 sm:py-7 flex items-center justify-between gap-3 sm:gap-8">
      <div className="min-w-0 flex-1 space-y-2.5">
        <p className="text-xs font-bold tracking-wider uppercase text-[#0D7A82]">{eu?'Gaurko hitza':'Palabra del día'} {completed&&<span className="inline-flex items-center gap-1 ml-2 normal-case tracking-normal"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true"/>{eu?'Amaituta':'Finalizado'}</span>}</p>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">Hitz Ezkutua</h2>
        <p className="text-sm text-[#31545B]">{eu?'Eguneko osasun-hitz bat. Sei saiakera.':'Una palabra sanitaria al día. Seis intentos.'}</p>
        <button type="button" data-testid="daily-start" disabled={loading||dailyLoading} onClick={onStartDailyChallenge} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D7A82] px-4 sm:px-5 py-2.5 text-white font-bold text-sm hover:bg-[#095C63] disabled:opacity-60 cursor-pointer">
          <Play className="w-4 h-4" aria-hidden="true"/>{dailyLoading?(eu?'Kargatzen…':'Cargando…'):completed?(eu?'Emaitza ikusi':'Ver resultado'):status==='playing'?(eu?'Jarraitu':'Continuar'):(eu?'Jokatu':'Jugar')}
        </button>
        <button type="button" data-testid="wordle-training-start" disabled={loading} onClick={()=>onNavigate('wordle_training')} className="block min-h-10 text-sm font-bold text-[#095C63] underline disabled:opacity-50">{eu?'Entrenamendua':'Entrenamiento libre'}</button>
      </div>
      <div aria-hidden="true" className="shrink-0 w-[76px] min-[375px]:w-[100px] sm:w-[155px] grid grid-cols-5 gap-1.5">
        {Array.from({length:25},(_,i)=><span key={i} className={'aspect-square rounded-md border '+(i===0||i===3||i===7||i===8?'bg-[#15805E] border-[#15805E]':i===1||i===5?'bg-[#C58B24] border-[#C58B24]':i<10?'bg-[#9FAFB4] border-[#9FAFB4]':'bg-white border-[#BCDDE0]')}/>)}
      </div>
    </section>
    {resumableGame&&<button type="button" data-testid="resume-game" onClick={onResume} className="w-full rounded-2xl border border-[#D6DDE0] bg-white p-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer">
      <span className="rounded-xl bg-[#E6F5F6] text-[#0D7A82] w-11 h-11 flex items-center justify-center shrink-0"><GameMotifIcon type={resumableGame.gameType} className="w-6 h-6"/></span>
      <span className="min-w-0 flex-1"><strong className="block text-sm">{eu?'Partidarekin jarraitu':'Continuar partida'}</strong><span className="block truncate text-xs text-[#51646F]">{eu?getGameMeta(resumableGame.gameType).name_eu:getGameMeta(resumableGame.gameType).name_es}</span></span>
      <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
    </button>}
    <section className="space-y-3">
      <h2 className="font-display text-lg font-extrabold">{eu?'Jolastu eta ikasi':'Juega y aprende'}</h2>
      <div className={'grid grid-cols-1 gap-3 '+(hasConsultation?'sm:grid-cols-2':'')}>
        {featured.map(type=>{
          const meta=getGameMeta(type);
          return <button key={type} type="button" data-testid={'featured-'+type} onClick={()=>onStartPlay(type)} disabled={loading} className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 flex items-center gap-3 text-left hover:border-[#0D7A82] disabled:opacity-60 cursor-pointer">
            <span className="rounded-xl w-12 h-12 flex items-center justify-center shrink-0" style={{backgroundColor:meta.softBgHex,color:meta.accentHex}}><GameMotifIcon type={type} className="w-7 h-7"/></span>
            <span className="flex-1 min-w-0"><strong className="block text-base">{eu?meta.name_eu:meta.name_es}</strong><span className="block text-xs sm:text-sm text-[#51646F] mt-1">{type==='gurutzegrama'?(eu?quickGameCount(type)+' hitzeko gurutzegrama laburra':'Crucigrama breve de '+quickGameCount(type)+' palabras'):(eu?'Landu benetako egoera komunikatiboak.':'Practica situaciones de comunicación profesional.')}</span></span>
            <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
          </button>
        })}
      </div>
      {onOpenVisual&&<button type="button" data-testid="home-visual" onClick={onOpenVisual} className="w-full rounded-2xl border border-[#BCDDE0] bg-white px-4 py-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer"><span className="w-11 h-11 rounded-xl bg-[#E6F5F6] flex items-center justify-center shrink-0"><Image className="w-6 h-6 text-[#0D7A82]" aria-hidden="true"/></span><span className="min-w-0 flex-1"><strong className="block text-sm">Iruditegia</strong><span className="text-xs text-[#51646F]">{eu?'Osasun-hitzak irudien bidez':'Vocabulario sanitario con imágenes'}</span></span><ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/></button>}
      <button type="button" data-testid="open-catalog" onClick={()=>onNavigate('catalog')} className="w-full rounded-2xl border border-[#D6DDE0] bg-white px-4 py-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer">
        <Grid3X3 className="w-6 h-6 text-[#0D7A82] shrink-0" aria-hidden="true"/>
        <span className="flex-1"><strong className="block text-sm">{eu?'Joko guztiak':'Todos los juegos'}</strong><span className="text-xs text-[#51646F]">{eu?'Hitzak, loturak eta euskara lanean':'Vocabulario, asociaciones y euskera profesional'}</span></span>
        <ArrowRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true"/>
      </button>
    </section>
    <section className="border-t border-[#D6DDE0] pt-4 flex flex-wrap items-center justify-between gap-3">
      <button type="button" onClick={()=>onNavigate('dictionary')} className="inline-flex items-center gap-2 min-h-11 text-sm font-bold text-[#0D7A82] hover:underline cursor-pointer"><BookOpen className="w-4 h-4" aria-hidden="true"/>{eu?'Hiztegia':'Diccionario'}</button>
      <button type="button" data-testid="open-progress" onClick={()=>onNavigate('progress')} className="text-sm font-bold text-[#0D7A82] hover:underline cursor-pointer min-h-11">{eu?'Nire aurrerapena':'Mi progreso'} <span className="ml-1 font-normal text-[#51646F]">{discoveredCount} {eu?'hitz':'palabras'}</span></button>
    </section>
  </div>;
}
