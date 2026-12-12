import { EguneroHomeCard } from './EguneroHomeCard';
import { useEguneroHistory } from './useEguneroHistory';
import { practiceDates } from '../storage/egunero';
import { GameMark } from './GameMark';
import { GameMotifIcon } from './GameMotifIcon';
import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Grid3X3,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { AppSection, CorpusSnapshot, GameInstance, GameType, UILang } from '../types/osasun';
import { getPlayerRank, type PlayerProgress } from '../storage/playerProgress';
import { getGameMeta } from '../i18n/translations';
import { ConversationMark } from './ConversationMark';
import { ProgressBar, SkillBadge } from './ui/OsahitzUI';
import { dailyWordleMarks, dailyWordleStatus, quickGameCount } from '../utils/learningNavigation';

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
  const status = dailyWordleStatus(day);
  const marks = dailyWordleMarks(day);
  const completed = status === 'won' || status === 'lost' || progress.dailyCompletedDate === day;
  const consultationCount = corpus.consultations?.reduce((total, scenario) =>
    scenario.entry_codes.some(code => excludedCodes.includes(code)) ? total : total + scenario.tasks.length, 0) ?? 0;
  const hasConsultation = consultationCount > 0;
  const featured: GameType[] = ['gurutzegrama','hitz_korapiloak','osasun_espedientea'];
  const dailyMeta = getGameMeta('hitz_ezkutua');
  const rank = getPlayerRank(progress.totalPoints);
  const isReturningUser = progress.totalSolved > 0 || daily.completed > 0;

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

  // Compute current ISO-week active days cleanly from playedDates when not explicitly supplied.
  const activeDaysThisWeek = (() => {
    if (typeof weeklyActiveDays === 'number') return weeklyActiveDays;
    const todayMs = Date.parse(`${day}T00:00:00Z`);
    if (!Number.isFinite(todayMs)) return 0;
    const d = new Date(todayMs);
    const weekday = (d.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
    const weekStartIso = new Date(todayMs - weekday * 86400000).toISOString().slice(0, 10);
    return practiceDates(progress.playedDates || [], daily.dates).filter((iso) => iso >= weekStartIso && iso <= day).length;
  })();

  const showOnboarding = !isReturningUser && !onboardingDismissed && !completed;
  const showReviewCard = dueReviewCount >= 1 && Boolean(onStartSpacedReview);

  return (
    <div
      data-testid="learning-home"
      data-user-segment={isReturningUser ? 'returning' : 'new'}
      className="max-w-5xl mx-auto space-y-4 sm:space-y-5 pb-8"
    >
      <section className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display font-extrabold tracking-tight text-2xl sm:text-3xl">
          {eu ? 'Osasun-arloko euskara' : 'Euskera sanitario'}
        </h1>
          {syncing && (
            <span
              role="status"
              aria-live="polite"
              data-testid="home-sync-status"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#BCDDE0] bg-[#E6F5F6]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#095C63]"
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full border-2 border-[#BCDDE0] border-t-[#0D7A82] motion-safe:animate-spin"
              />
              {loading
                ? eu ? 'Hiztegia prestatzen…' : 'Preparando vocabulario…'
                : eu ? 'Eguneratzen…' : 'Actualizando…'}
            </span>
          )}
        {/* Returning-user compact personal mastery ribbon */}
        {isReturningUser && (
          <button
            type="button"
            data-testid="home-returning-ribbon"
            onClick={() => onNavigate('progress')}
            className="w-full sm:w-auto inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-[#D6DDE0] bg-white px-3.5 py-2 text-xs font-bold text-[#1B2A32] hover:border-[#0D7A82] cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 text-[#0D7A82]">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              {eu ? `Maila ${rank.level}/10` : `Nivel ${rank.level}/10`} · {eu ? rank.title_eu : rank.title_es}
            </span>
            <span className="text-[#51646F] tabular-nums">
              {consolidatedCount > 0
                ? eu
                  ? `${consolidatedCount} finkatuta · ${discoveredCount} landuta`
                  : `${consolidatedCount} consolidadas · ${discoveredCount} practicadas`
                : eu
                  ? `${discoveredCount} hitz landuta`
                  : `${discoveredCount} palabras practicadas`}
            </span>
            <span className="text-[#0D7A82] inline-flex items-center gap-0.5 ml-auto sm:ml-0">
              {eu ? 'Aurrerapena' : 'Ver progreso'}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
        )}
      </section>

      <div className="home-today">
      <EguneroHomeCard lang={lang} snapshot={daily} onStart={()=>onNavigate('daily')}/>
        <section className="home-lexicon" aria-labelledby="home-lex-title">
          <h2 id="home-lex-title" className="font-display"><BookOpen size={22}/>{eu?'Osasun Hiztegia':'Diccionario sanitario'}</h2>
          <form role="search" onSubmit={event=>{
            event.preventDefault();
            const value=String(new window.FormData(event.currentTarget).get('term')||'').trim();
            if(onSearch)onSearch(value);else onNavigate('dictionary');
          }}>
            <input type="search" name="term" autoComplete="off" maxLength={100} spellCheck={false} enterKeyHint="search"
              placeholder={eu?'Bilatu hitza · EU / ES':'Buscar término · EU / ES'} aria-label={eu?'Bilatu hiztegian':'Buscar en el diccionario'}/>
            <button type="submit" aria-label={eu?'Bilatu hitza':'Buscar término'}><Search size={20}/></button>
          </form>
      <div className="practice-links">
        {onAtlas && <button type="button" onClick={onAtlas}><img alt="" width="34" height="34" src="/iruditegia/healthicons/outline/body/heart-organ.svg" />{eu?'Anatomia-atlasa':'Atlas anatómico'}<ChevronRight /></button>}
        {onOpenVisual && <button type="button" data-testid="home-visual" onClick={onOpenVisual}><Grid3X3 />{eu?'Iruditegia':'Diccionario visual'}<ChevronRight /></button>}
      </div>
        </section>
      </div>
      {daily.yesterday?.recap && <details className="eg-recall">
        <summary>{eu?'Gogoratzen duzu atzoko elkarrizketa?':'¿Recuerdas la conversación de ayer?'}</summary>
        <p lang="eu">{daily.yesterday.recap.prompt}</p>
        <details><summary>{eu?'Ikusi erantzuna':'Ver respuesta'}</summary><p lang="eu">{daily.yesterday.recap.answer}</p></details>
      </details>}
      <h2 className="font-display font-bold text-xl">{eu?'Zure erritmoan':'A tu ritmo'}</h2>
      <div className="practice-deck">
        {(hasConsultation || loading) && <section className="practice-lead">
          <ConversationMark />
          <div className="practice-copy">
            <span className="practice-tag">Kontsulta {hasConsultation && <>· {consultationCount} {eu ? 'egoera' : consultationCount === 1 ? 'situación' : 'situaciones'}</>}</span>
            <h2 className="font-display">{eu ? 'Zer esango zenioke?' : '¿Qué le dirías?'}</h2>
            <p>{eu ? 'Aukeratu erantzunik egokiena.' : 'Practica cómo responder a un paciente.'}</p>
            <button type="button" disabled={loading} data-testid="featured-kontsulta" onClick={()=>onStartPlay('kontsulta')}>
              {eu ? 'Hasi elkarrizketa' : 'Iniciar conversación'} <ArrowRight size={18} />
            </button>
          </div>
        </section>}
      <section
        data-testid="daily-feature"
        className="practice-word"
      >
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0D7A82] px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase text-white">
              {eu ? 'Hitza bakarrik' : 'Solo la palabra'}
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#31545B] tabular-nums">
              <Clock3 className="w-3.5 h-3.5 text-[#0D7A82]" aria-hidden="true" />
              ~{dailyMeta.estimatedMin} min
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#065F46]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {eu ? 'Amaituta' : 'Finalizado'}
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">
            {eu ? dailyMeta.name_eu : dailyMeta.name_es}
          </h2>
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <button
              type="button"
              data-testid="daily-start"
              disabled={dailyLoading}
              onClick={onStartDailyChallenge}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D7A82] px-5 py-2.5 text-white font-bold text-sm hover:bg-[#095C63] disabled:opacity-60 cursor-pointer shadow-xs"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              {dailyLoading
                ? eu ? 'Kargatzen…' : 'Cargando…'
                : completed
                  ? eu ? 'Emaitza ikusi' : 'Ver resultado'
                  : status === 'playing'
                    ? eu ? 'Jarraitu' : 'Continuar'
                    : eu ? 'Jokatu orain' : 'Jugar ahora'}
            </button>
          </div>
        </div>

        {/* Real daily Wordle attempt grid when played; honest neutral blank grid before starting */}
        <div
          data-testid="daily-wordle-minigrid"
          data-has-real-marks={marks.length > 0 ? 'true' : 'false'}
          aria-hidden="true"
          className="shrink-0 w-[74px] grid grid-cols-5 gap-1"
        >
          {Array.from({ length: 30 }, (_, i) => {
            const rowIdx = Math.floor(i / 5);
            const colIdx = i % 5;
            const mark = marks[rowIdx]?.[colIdx];
            const cellClass =
              mark === 'exact'
                ? 'bg-[#15805E] border-[#15805E]'
                : mark === 'present'
                  ? 'bg-[#C58B24] border-[#C58B24]'
                  : mark === 'absent'
                    ? 'bg-[#7A8C94] border-[#7A8C94]'
                    : rowIdx === marks.length && !completed
                      ? 'bg-white border-[#0D7A82] border-dashed'
                      : 'bg-white/80 border-[#BCDDE0]';
            return <span key={i} className={`aspect-square rounded-md border ${cellClass}`} />;
          })}
        </div>
      </section>

      </div>
      {/* 2. Continue Active Game & 3. Pending Spaced Reviews */}
      {(resumableGame || showReviewCard) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {resumableGame && (
            <button
              type="button"
              data-testid="resume-game"
              onClick={onResume}
              className="osahitz-game-card w-full rounded-2xl border-2 border-[#0D7A82]/35 bg-white p-4 flex items-center gap-3 text-left hover:border-[#0D7A82] cursor-pointer"
            >
              <span className="rounded-xl bg-[#E6F5F6] text-[#0D7A82] w-11 h-11 flex items-center justify-center shrink-0">
                <GameMotifIcon type={resumableGame.gameType} className="w-6 h-6" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-sm text-[#1B2A32]">
                  {eu ? 'Partidarekin jarraitu' : 'Continuar partida'}
                </strong>
                <span className="block truncate text-xs text-[#51646F]">
                  {eu ? getGameMeta(resumableGame.gameType).name_eu : getGameMeta(resumableGame.gameType).name_es}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true" />
            </button>
          )}
          {showReviewCard && onStartSpacedReview && (
            <button
              type="button"
              data-testid="home-spaced-review"
              disabled={loading}
              onClick={onStartSpacedReview}
              className="osahitz-game-card w-full rounded-2xl border-2 border-[#E5C77B] bg-[#FFFBEB] p-4 flex items-center gap-3 text-left hover:border-[#B45309] disabled:opacity-60 cursor-pointer"
            >
              <span className="rounded-xl bg-[#FEF3C7] text-[#92400E] w-11 h-11 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-sm text-[#1B2A32]">
                  {eu ? 'Gaurko errepaso gomendatua' : 'Repaso recomendado hoy'}
                </strong>
                <span className="block text-xs text-[#51646F] tabular-nums">
                  {dueReviewCount}{' '}
                  {dueReviewCount === 1
                    ? eu ? 'hitz berrikusteko prest' : 'palabra lista para reforzar'
                    : eu ? 'hitz berrikusteko prest' : 'palabras listas para reforzar'}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-[#92400E] shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* 5. Recommended Activities with bespoke game miniatures */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1B2A32]">
            {eu ? 'Gomendatutako jarduerak' : 'Actividades recomendadas'}
          </h2>
          <button
            type="button"
            data-testid="open-catalog" onClick={() => onNavigate('catalog')}
            className="text-xs font-bold text-[#0D7A82] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {eu ? 'Joko-zentro osoa' : 'Ver centro de juegos'}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="practice-options grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {featured.map((type) => {
            const meta = getGameMeta(type);
            return (
              <button
                key={type}
                type="button"
                data-testid={'featured-' + type}
                onClick={() => onStartPlay(type)}
                disabled={loading}
                className="osahitz-game-card group rounded-2xl border border-[#D6DDE0] bg-white p-3.5 flex flex-col gap-2.5 text-left hover:border-[#0D7A82] disabled:opacity-60 cursor-pointer"
              >
                <div data-testid={type==="gurutzegrama" && !isReturningUser ? "home-quick-starter" : undefined} className="relative overflow-hidden rounded-xl border border-[#E5EAEC]">
                  <div className="home-mark-stage"><GameMark type={type}/></div>
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#1B2A32] tabular-nums">
                    ~{meta.estimatedMin} min
                  </span>
                </div>
                <div className="flex-1 space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="font-display text-base font-extrabold text-[#1B2A32] group-hover:text-[#0D7A82]">
                      {eu ? meta.name_eu : meta.name_es}
                    </strong>
                    <SkillBadge skill={meta.skill} lang={lang} />
                  </div>
                  <p className="text-xs text-[#51646F] leading-relaxed">
                    {type === 'gurutzegrama'
                      ? eu
                        ? `${quickGameCount(type)} hitzeko gurutzegrama laburra`
                        : `Crucigrama breve de ${quickGameCount(type)} palabras`
                      : type === 'kontsulta'
                        ? eu
                          ? 'Landu benetako egoera komunikatiboak.'
                          : 'Practica situaciones de comunicación profesional.'
                        : eu
                          ? meta.didacticGoal_eu
                          : meta.didacticGoal_es}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

      </section>
      {/* 4. Weekly Learning Habit Progress */}
      <button
        type="button"
        data-testid="home-weekly-habit"
        onClick={() => onNavigate('progress')}
        className="osahitz-game-card w-full rounded-2xl border border-[#D6DDE0] bg-white p-4 text-left hover:border-[#0D7A82] cursor-pointer space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1B2A32]">
            <CalendarCheck2 className="w-4 h-4 text-[#0D7A82] shrink-0" aria-hidden="true" />
            {eu ? 'Asteko helburua' : 'Objetivo semanal'}
          </span>
          <span className="text-xs font-mono font-bold text-[#0D7A82] tabular-nums">
            {Math.min(activeDaysThisWeek, weeklyGoalDays)}/{weeklyGoalDays} {eu ? 'egun' : 'días'}
            {activeDaysThisWeek >= weeklyGoalDays ? ' ✓' : ''}
          </span>
        </div>
        <ProgressBar
          value={activeDaysThisWeek}
          max={weeklyGoalDays}
          label={eu ? 'Asteko ikasketa-egunak' : 'Días de práctica esta semana'}
        />
        <p className="text-xs text-[#51646F]">
          {activeDaysThisWeek >= weeklyGoalDays
            ? eu
              ? 'Asteko erritmoa beteta! Zure aurrerapena eta bilakaera ikus ditzakezu.'
              : '¡Meta semanal cumplida! Consulta tu progreso y especialidades.'
            : tomorrowReviewCount > 0 && dueReviewCount === 0
              ? eu
                ? `Bihar ${tomorrowReviewCount} hitz izango dituzu errepasatzeko prest.`
                : `Mañana tendrás ${tomorrowReviewCount} palabras listas para repasar.`
              : eu
                ? 'Erritmo lasaia eta malgua: atseden hartzeak ez dizu aurrerapena kentzen.'
                : 'Ritmo flexible y sin presión: descansar no borra tu progreso.'}
        </p>
      </button>

      {/* Brief, optional, non-repetitive first-visit guide (placed below Hero so CTA stays above the fold on mobile) */}
      {showOnboarding && (
        <aside
          data-testid="home-onboarding"
          aria-label={eu ? 'Hasteko gida laburra' : 'Guía breve de inicio'}
          className="rounded-2xl border border-[#BCDDE0] bg-white p-4 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E6F5F6] text-[#0D7A82] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold text-[#1B2A32]">
                {eu ? 'Ikasteko aholkuak' : 'Cómo aprovechar tu práctica'}
              </p>
              <p className="text-xs sm:text-sm text-[#51646F] leading-relaxed">
                {eu
                  ? 'Hasi Egunerorekin. Ondoren, praktikatu elkarrizketa bat edo bilatu hitz bat hiztegian.'
                  : 'Empieza por Egunero. Después practica una conversación o consulta un término en el diccionario.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="dismiss-onboarding"
            onClick={dismissOnboarding}
            aria-label={eu ? 'Gida ezkutatu' : 'Ocultar guía de inicio'}
            className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-lg text-[#51646F] hover:text-[#1B2A32] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </aside>
      )}

    </div>
  );
}
