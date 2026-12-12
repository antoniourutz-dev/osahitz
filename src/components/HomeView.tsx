import { lazy, Suspense, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  Grid3X3,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { AppSection, CorpusSnapshot, GameInstance, GameType, UILang } from '../types/osasun';
import { getPlayerRank, getTodayIsoDate, type PlayerProgress } from '../storage/playerProgress';
import { getGameMeta } from '../i18n/translations';
import { GameMotifIcon } from './GameMotifIcon';
import { GameThumbnail } from './GameThumbnail';
import { ProgressBar, SkillBadge } from './ui/OsahitzUI';
import { dailyWordleMarks, dailyWordleStatus, quickGameCount } from '../utils/learningNavigation';

const EguneroHomeCard = lazy(() => import('./EguneroHomeCard').then(m=>({default:m.EguneroHomeCard})));

const ONBOARDING_KEY = 'osahitz_onboarding_dismissed_v1';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  progress: PlayerProgress;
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
  onOpenVisual,
  onStartPlay,
  onStartDailyChallenge,
  onResume,
  onStartSpacedReview,
}: Props) {
  const eu = lang === 'eu';
  const day = getTodayIsoDate();
  const status = dailyWordleStatus(day);
  const marks = dailyWordleMarks(day);
  const completed = status === 'won' || status === 'lost' || progress.dailyCompletedDate === day;
  const hasConsultation = Boolean(corpus.consultations?.length);
  const featured: GameType[] = hasConsultation
    ? ['gurutzegrama', 'kontsulta', 'hitz_korapiloak']
    : ['gurutzegrama', 'hitz_korapiloak'];
  const dailyMeta = getGameMeta('hitz_ezkutua');
  const rank = getPlayerRank(progress.totalPoints);
  const isReturningUser = progress.totalSolved > 0;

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
    return (progress.playedDates || []).filter((iso) => iso >= weekStartIso && iso <= day).length;
  })();

  const showOnboarding = !isReturningUser && !onboardingDismissed && !completed;
  const showReviewCard = dueReviewCount >= 1 && Boolean(onStartSpacedReview);

  return (
    <div
      data-testid="learning-home"
      data-user-segment={isReturningUser ? 'returning' : 'new'}
      className="max-w-5xl mx-auto space-y-5 sm:space-y-7 pb-10"
    >
      {/* Primary challenge: real CTA on first paint while its details load separately. */}
      <Suspense fallback={<button type="button" onClick={()=>onNavigate('daily')} className="osahitz-hero-daily w-full min-h-48 rounded-3xl font-display text-2xl font-extrabold">Osahitz Egunero · 2–3 min</button>}>
        <EguneroHomeCard lang={lang} onStart={()=>onNavigate('daily')}/>
      </Suspense>

      {/* Top Learning Header */}
      <section className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#0D7A82]">
              <Clock3 className="w-4 h-4" aria-hidden="true" />
              {eu ? 'Zure 5–10 minutuko tartea' : 'Tu pausa de 5–10 minutos'}
            </p>
            {progress.streakDays > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#E5C77B] px-2.5 py-0.5 text-xs font-bold text-[#92400E] tabular-nums">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                {progress.streakDays} {eu ? 'eguneko bolada' : 'días de racha'}
              </span>
            )}
          </div>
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
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1B2A32]">
          {isReturningUser
            ? eu ? 'Jarrai dezagun gaurko pausoarekin' : 'Seguimos con tu pausa de hoy'
            : eu ? 'Zer landuko dugu gaur?' : '¿Qué practicamos hoy?'}
        </h2>
        <p className="max-w-2xl text-sm sm:text-base text-[#51646F]">
          {isReturningUser
            ? eu
              ? 'Zure erronka, errepasoak eta aurrerapena prest dituzu.'
              : 'Tu reto diario, tus repasos y tu progreso te esperan listos para continuar.'
            : eu
              ? 'Landu osasun-arloko euskara joko laburren, irudien eta kontsulta-egoeren bidez. Erregistrorik gabe.'
              : 'Practica euskera sanitario con juegos breves, diccionario visual y situaciones de consulta. Sin registro.'}
        </p>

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

      {/* Standalone daily word remains playable independently. */}
      <section
        data-testid="daily-feature"
        className="rounded-2xl border border-[#BCDDE0] bg-white px-4 py-4 sm:px-5 sm:py-4 flex items-center justify-between gap-3 sm:gap-8"
      >
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0D7A82] px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase text-white">
              {eu ? 'Gaurko hitza' : 'Palabra del día'}
            </span>
            <SkillBadge skill={dailyMeta.skill} lang={lang} />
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
          <p className="text-sm text-[#31545B]">
            {eu
              ? 'Eguneko osasun-hitz bat. Sei saiakera. Zure memoria aktiboa entrenatzeko.'
              : 'Una palabra sanitaria al día en seis intentos para activar tu vocabulario clínico.'}
          </p>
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
            {!isReturningUser && (
              <button
                type="button"
                data-testid="home-quick-starter"
                disabled={loading}
                onClick={() => onStartPlay('gurutzegrama')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#9FCFD3] bg-white px-3.5 py-2 text-[#095C63] font-bold text-xs sm:text-sm whitespace-nowrap hover:border-[#0D7A82] disabled:opacity-60 cursor-pointer"
              >
                {eu ? 'Gurutzegrama' : 'Crucigrama'}
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Real daily Wordle attempt grid when played; honest neutral blank grid before starting */}
        <div
          data-testid="daily-wordle-minigrid"
          data-has-real-marks={marks.length > 0 ? 'true' : 'false'}
          aria-hidden="true"
          className="shrink-0 w-[76px] min-[375px]:w-[96px] sm:w-[148px] grid grid-cols-5 gap-1.5"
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
                {eu ? 'Hasi 3 minututan' : 'Empieza en 3 minutos'}
              </p>
              <p className="text-xs sm:text-sm text-[#51646F] leading-relaxed">
                {eu
                  ? '1) Probatu gaurko hitza · 2) Ebatzi gurutzegrama labur bat edo bisitatu Iruditegia · 3) Berrikusi ikasitako hitzak errepaso espaziatuarekin.'
                  : '1) Prueba la Palabra del día · 2) Resuelve un crucigrama breve o explora el Diccionario visual · 3) Refuerza lo aprendido con el repaso espaciado.'}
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

      {/* 5. Recommended Activities with bespoke game miniatures */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1B2A32]">
            {eu ? 'Gomendatutako jarduerak' : 'Actividades recomendadas'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-xs font-bold text-[#0D7A82] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {eu ? 'Joko-zentro osoa' : 'Ver centro de juegos'}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
                <div className="relative overflow-hidden rounded-xl border border-[#E5EAEC]">
                  <GameThumbnail kind={type} className="w-full h-24 block" />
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

        {/* 6. Visual Dictionary & All Games */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          {onOpenVisual && (
            <button
              type="button"
              data-testid="home-visual"
              onClick={onOpenVisual}
              className="osahitz-game-card w-full rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6]/60 p-3.5 flex items-center gap-3.5 text-left hover:border-[#0D7A82] cursor-pointer"
            >
              <div className="w-24 h-16 rounded-xl overflow-hidden border border-[#BCDDE0] shrink-0">
                <GameThumbnail kind="visual" className="w-full h-full block" />
              </div>
              <span className="min-w-0 flex-1">
                <strong className="block font-display text-sm sm:text-base font-extrabold text-[#1B2A32]">
                  {eu ? 'Iruditegia eta atlasa' : 'Diccionario visual y atlas'}
                </strong>
                <span className="text-xs text-[#31545B]">
                  {eu
                    ? 'Osasun-hitzak irudien eta anatomia-laminen bidez'
                    : 'Vocabulario sanitario con imágenes y atlas anatómico'}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            data-testid="open-catalog"
            onClick={() => onNavigate('catalog')}
            className="osahitz-game-card w-full rounded-2xl border border-[#D6DDE0] bg-white p-3.5 flex items-center gap-3.5 text-left hover:border-[#0D7A82] cursor-pointer"
          >
            <span className="w-16 h-16 rounded-xl bg-[#F3EBDD] flex items-center justify-center shrink-0">
              <Grid3X3 className="w-7 h-7 text-[#0D7A82]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-display text-sm sm:text-base font-extrabold text-[#1B2A32]">
                {eu ? 'Joko guztiak' : 'Todos los juegos'}
              </strong>
              <span className="text-xs text-[#51646F]">
                {eu ? 'Hitzak, loturak, maratoia eta euskara lanean' : 'Vocabulario, asociaciones, maratón y euskera profesional'}
              </span>
            </span>
            <ArrowRight className="w-5 h-5 text-[#0D7A82] shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section
        aria-label={eu ? 'Kontsulta eta aurrerapena' : 'Consulta y progreso'}
        className="border-t border-[#D6DDE0] pt-4 flex flex-wrap items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={() => onNavigate('dictionary')}
          className="inline-flex items-center gap-2 min-h-11 text-sm font-bold text-[#0D7A82] hover:underline cursor-pointer"
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          {eu ? 'Osasun hiztegia' : 'Diccionario sanitario'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-[#51646F] hover:text-[#1B2A32] cursor-pointer"
        >
          {progress.totalSolved > 0
            ? eu
              ? `${discoveredCount} hitz · ${progress.totalSolved} partida`
              : `${discoveredCount} palabras · ${progress.totalSolved} partidas`
            : eu
              ? 'Nire aurrerapena'
              : 'Mi progreso'}
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
