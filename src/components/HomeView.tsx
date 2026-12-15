import {isFinished} from '../storage/egunero';
import { EguneroHomeCard } from './EguneroHomeCard';
import { useEguneroHistory } from './useEguneroHistory';
import { practiceDates } from '../storage/egunero';
import { evaluateWeeklyGoal } from '../storage/weeklyGoals';
import { GameThumbnail } from './GameThumbnail';
import { useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronRight, Clock3, Grid3X3, RotateCcw, Search, Sparkles, Target, X } from 'lucide-react';
import type { AppSection, CorpusSnapshot, GameInstance, GameType, UILang } from '../types/osasun';
import { getPlayerRank, type PlayerProgress } from '../storage/playerProgress';
import { getGameMeta } from '../i18n/translations';
import {extras} from '../data/quickMeta';
import {ExtraArt} from './ExtraArt';
import { quickGameCount } from '../utils/learningNavigation';

const ONBOARDING_KEY = 'osahitz_onboarding_dismissed_v1';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  progress: PlayerProgress;
  excludedCodes?: string[];
  discoveredCount: number;
  consolidatedCount?: number;
  dueReviewCount?: number;
  tomorrowReviewCount?: number;
  weeklyActiveDays?: number;
  weeklyGoalDays?: number;
  loading?: boolean;
  syncing?: boolean;
  dailyLoading?: boolean;
  resumableGame?: GameInstance | null;
  onNavigate: (section: AppSection) => void;
  onOpenWords?:()=>void;
  onSearch?: (query:string)=>void;
  onAtlas?: () => void;
  onOpenVisual?: () => void;
  onStartPlay: (type: GameType) => void;
  onStartDailyChallenge: () => void;
  onResume: () => void;
  onStartSpacedReview?: () => void;
}

export function HomeView({
  lang,
  corpus,
  progress,
  excludedCodes = [],
  discoveredCount,
  consolidatedCount = 0,
  dueReviewCount = 0,
  tomorrowReviewCount = 0,
  weeklyActiveDays,
  weeklyGoalDays = 3,
  loading = false,
  syncing = false,
  dailyLoading = false,
  resumableGame,
  onNavigate,
  onOpenWords,
  onSearch,
  onAtlas,
  onOpenVisual,
  onStartPlay,
  onStartDailyChallenge,
  onResume,
  onStartSpacedReview,
}: Props) {
  const eu = lang === 'eu';
  const daily = useEguneroHistory();
  const day = daily.date;
  const completed=isFinished(daily.current);
  const consultationCount = corpus.consultations?.reduce((total, scenario) =>
    scenario.entry_codes.some(code => excludedCodes.includes(code)) ? total : total + scenario.tasks.length, 0) ?? 0;
  const hasConsultation = consultationCount > 0;
  const dailyMeta = getGameMeta('hitz_ezkutua');
  const rank = getPlayerRank(progress.totalPoints);
  const isReturningUser = progress.totalSolved > 0 || daily.completed > 0 || Boolean(progress.playedDates?.length);

  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch {
      return false;
    }
  });

  const dismissOnboarding = () => {
    setOnboardingDismissed(true);
    try {
      window.localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // Optional UI preference
    }
  };

  const week = evaluateWeeklyGoal(practiceDates(progress.playedDates || [], daily.dates),
    weeklyGoalDays === 2 || weeklyGoalDays === 5 ? weeklyGoalDays : 3, day);
  const active = weeklyActiveDays ?? week.activeDays;
  const labels = eu ? ['Al','As','Az','Og','Or','Lr','Ig'] : ['L','M','X','J','V','S','D'];
  const hasReview = dueReviewCount > 0 && !!onStartSpacedReview;
  const practice: GameType[] = [...(hasConsultation || loading ? ['kontsulta' as const] : []),
    'gurutzegrama', 'hitz_ezkutua'];
  const goals: Partial<Record<GameType, string>> = {
    kontsulta: eu ? 'Nola erantzungo zenioke pazienteari?' : 'Elige qué decirle al paciente y ensáyalo.',
    gurutzegrama: eu ? `Lotu ${quickGameCount('gurutzegrama')} hitz definizioekin.` : `Resuelve ${quickGameCount('gurutzegrama')} definiciones cruzando letras.`,
    hitz_ezkutua: eu ? 'Asmatu bost letrako hitza.' : 'Adivina una palabra en seis intentos.',
    hitz_korapiloak: eu ? 'Erabili eremu bakoitzeko letrak eta definizioak.' : 'Usa las letras de cada zona y su definición.',
  };
  return <div data-testid="learning-home" data-user-segment={isReturningUser?'returning':'new'} className="learn-home">
    <h1 className="sr-only">{eu?'Osasun-arloko euskara':'Euskera sanitario'}</h1>
    {syncing && <span role="status" data-testid="home-sync-status" className="text-xs font-bold">
      {loading ? eu?'Hiztegia prestatzen…':'Preparando vocabulario…' : eu?'Eguneratzen…':'Actualizando…'}
    </span>}
    <div className="learn-top">
      <EguneroHomeCard lang={lang} snapshot={daily} onStart={()=>onNavigate('daily')}/>
      <aside className="learn-week">
        <button type="button" className="week-target" data-testid="home-weekly-habit" onClick={()=>onNavigate('progress')}>
          <span className="week-head"><Target size={21}/>{eu?'Zure astea':'Tu semana'}<ChevronRight size={18}/></span>
          <span className="week-count"><b>{Math.min(active,weeklyGoalDays)}/{weeklyGoalDays} {eu?'egun':'días'}</b>
            {active>=weeklyGoalDays ? eu?'Lortuta!':'¡Objetivo cumplido!' : eu?'Asteko helburua':'Objetivo semanal'}</span>
          <span className="week-track">{week.days.map(d=><span key={d.dateStr} data-active={d.active} aria-current={d.isToday?'date':undefined}>
            {labels[d.weekdayIdx]}<span>{d.active?<Check size={15} strokeWidth={3} aria-label={eu?'Eginda':'Hecho'}/>:Number(d.dateStr.slice(-2))}</span>
          </span>)}</span>
        </button>
        {isReturningUser&&<button type="button" data-testid="home-returning-ribbon" onClick={onOpenWords??(()=>onNavigate('progress'))} className="week-action">
          <span><b>{eu?`${rank.level}. maila · ${rank.title_eu}`:`Nivel ${rank.level} · ${rank.title_es}`}</b>
          {eu?`${discoveredCount} hitz landuta · ${consolidatedCount} finkatuta`:`${discoveredCount} ${discoveredCount===1?'practicada':'practicadas'} · ${consolidatedCount} ${consolidatedCount===1?'consolidada':'consolidadas'}`}</span><ChevronRight size={16}/>
        </button>}
        {hasReview&&<button type="button" data-testid="home-spaced-review" disabled={loading} onClick={onStartSpacedReview} className="week-action reinforce">
          <RotateCcw size={18}/><span><b>{eu?'Gaurko errepasoa':'Repaso recomendado hoy'}</b>
          {eu?`${dueReviewCount} hitz berrikusteko prest`:dueReviewCount===1?'1 palabra lista para reforzar':`${dueReviewCount} palabras listas para reforzar`}</span><ChevronRight size={16}/>
        </button>}
        {resumableGame&&<button type="button" data-testid="resume-game" onClick={onResume} className="week-action resume">
          <span><b>{eu?'Jarraitu partidarekin':'Continuar partida'}</b>{eu?getGameMeta(resumableGame.gameType).name_eu:getGameMeta(resumableGame.gameType).name_es}</span><ArrowRight size={17}/>
        </button>}
        {!hasReview&&tomorrowReviewCount>0&&<p className="week-note">{eu?`Bihar ${tomorrowReviewCount} hitz izango dituzu errepasatzeko prest.`:tomorrowReviewCount===1?'Mañana podrás repasar una palabra.':`Mañana podrás repasar ${tomorrowReviewCount} palabras.`}</p>}
        {!isReturningUser&&!resumableGame&&!onboardingDismissed&&!completed&&<div data-testid="home-onboarding" className="week-note tip">
          <Sparkles size={18}/><span><b>{eu?'Hasteko':'Tu primera partida'}</b>
          {eu?'Egin gaurko erronka. Amaieran, berrikusi zailenak izan diren hitzak.':'Juega el reto de hoy y al terminar repasa las palabras que te han costado más.'}</span>
          <button type="button" data-testid="dismiss-onboarding" onClick={dismissOnboarding} aria-label={eu?'Gida ezkutatu':'Ocultar guía de inicio'}><X size={15}/></button>
        </div>}
      </aside>
    </div>
    <section className="learn-search" aria-labelledby="home-lex-title">
      <h2 id="home-lex-title" className="font-display"><BookOpen size={22}/>{eu?'Osasun Hiztegia':'Diccionario sanitario'}</h2>
      <form role="search" onSubmit={event=>{
        event.preventDefault();
        const value=String(new window.FormData(event.currentTarget).get('term')||'').trim();
        if(onSearch)onSearch(value);else onNavigate('dictionary');
      }}>
        <input type="search" name="term" autoComplete="off" maxLength={100} spellCheck={false} enterKeyHint="search"
          placeholder={eu?'Bilatu hitza · EU / ES':'Buscar término · EU / ES'} aria-label={eu?'Bilatu hiztegian':'Buscar en el diccionario'}/>
        <button type="submit" aria-label={eu?'Bilatu hitza':'Buscar término'}><Search size={19}/></button>
      </form>
      {onAtlas&&<button type="button" onClick={onAtlas}><img alt="" width="24" height="24" src="/iruditegia/healthicons/outline/body/heart-organ.svg"/>{eu?'Anatomia-atlasa':'Atlas anatómico'}</button>}
      {onOpenVisual&&<button type="button" data-testid="home-visual" onClick={onOpenVisual}><Grid3X3 size={19}/>{eu?'Iruditegia':'Diccionario visual'}</button>}
    </section>
    <section>
      <div className="learn-heading">
        <h2 className="font-display">{eu?'Zer landu nahi duzu?':'¿Qué quieres practicar?'}</h2>
        <button type="button" data-testid="open-catalog" onClick={()=>onNavigate('catalog')}>{eu?'Joko guztiak':'Todos los juegos'}<ArrowRight size={16}/></button>
      </div>
      <div className="learn-games">
        {extras.map(item=><button type="button" key={item.id} onClick={()=>onNavigate(item.id)} data-testid={'featured-'+item.id}>
          <span className="game-art"><ExtraArt kind={item.id}/></span>
          <span className="game-describe">
            <span className="estimate"><Clock3 size={13}/>1 min</span>
            <strong className="font-display">{eu?item.name_eu:item.name_es}</strong>
            <span>{eu?item.tagline_eu:item.tagline_es}</span><b>{eu?'Jokatu':'Jugar'}<ArrowRight size={15}/></b>
          </span>
        </button>)}
        {practice.map(type=>{
        const solo=type==='hitz_ezkutua';
        const meta=solo?dailyMeta:getGameMeta(type);
        const label=solo&&dailyLoading?(eu?'Kargatzen…':'Cargando…')
          :type==='kontsulta'?(eu?'Hasi elkarrizketa':'Iniciar conversación'):(eu?'Jokatu':'Jugar');
        return <button type="button" key={type} data-testid={solo?'daily-start':'featured-'+type}
          disabled={loading} onClick={solo?onStartDailyChallenge:()=>onStartPlay(type)}>
          <span className="game-art" data-testid={solo?'daily-feature':type==='gurutzegrama'&&!isReturningUser?'home-quick-starter':undefined}>
            {solo?<span data-testid="daily-wordle-minigrid" data-has-real-marks="false" className="word-mini" aria-hidden="true">
              {Array.from({length:30},(_,i)=><span key={i}/>)}
            </span>:<GameThumbnail kind={type} className="w-full h-full"/>}
          </span>
          <span className="game-describe">
            <span className="estimate"><Clock3 size={13}/>{meta.estimatedMin} min {type==='kontsulta'&&hasConsultation&&` · ${consultationCount} ${eu?'egoera':consultationCount===1?'situación':'situaciones'}`}</span>
            <strong className="font-display">{eu?meta.name_eu:meta.name_es}</strong>
            <span>{goals[type]}</span><b>{label}<ArrowRight size={15}/></b>
          </span>
        </button>;
      })}</div>
    </section>
    {daily.yesterday?.recap&&<details className="eg-recall">
      <summary>{eu?'Gogoratzen duzu atzoko erantzuna?':'¿Recuerdas la respuesta de ayer?'}</summary>
      <p lang="eu">{daily.yesterday.recap.prompt}</p>
      <details><summary>{eu?'Ikusi erantzuna':'Ver respuesta'}</summary><p lang="eu">{daily.yesterday.recap.answer}</p></details>
    </details>}
  </div>;
}
