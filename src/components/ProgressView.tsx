import {Security} from './Centres';
import type {Member} from '../data/centres';
import {isFinished} from '../storage/egunero';
import {SectionHeading} from './ui/SectionHeading';
import {Training,type PracticeResult} from './Training';
import {Collection} from './EguneroRewards';
import { EguneroHistory } from './EguneroHomeCard';
import { useEguneroHistory } from './useEguneroHistory';
import { practiceDates } from '../storage/egunero';
import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Brain,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  HeartPulse,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldPlus,
  Sparkles,
  Star,
  Stethoscope,
  Upload,
  Wind,
  Zap,
} from 'lucide-react';
import type { UILang } from '../types/osasun';
import { buildLast30DaysActivity, evaluatePlayerAchievements, getPlayerRank, type PlayerProgress } from '../storage/playerProgress';
import { filterDiscoveredWords, type DiscoveredWordRecord } from '../storage/discoveredWords';
import { evaluateSpacedReview, type SrsStore } from '../storage/spacedRepetition';
import { evaluateSpecialtyCollections, evaluateWeeklyGoal, type WeeklyGoalConfig } from '../storage/weeklyGoals';
import { evaluateLearningMissions, type MissionAction } from '../storage/learningMissions';
import { summarizeLearningTelemetry, type LearningTelemetryStore } from '../storage/learningTelemetry';
import { downloadStudyReminderIcs } from '../utils/reminders';
import { ProgressBar } from './ui/OsahitzUI';

const SPECIALTY_EMBLEM: Record<string, { icon: typeof HeartPulse; accent: string; softBg: string }> = {
  circulacion: { icon: HeartPulse, accent: '#E85D4A', softBg: '#FFF1EE' },
  respiracion: { icon: Wind, accent: '#0D7A82', softBg: '#E6F5F6' },
  cuidados: { icon: ShieldPlus, accent: '#15805E', softBg: '#E6F6F0' },
  digestivo: { icon: Activity, accent: '#D97706', softBg: '#FFFBEB' },
  neurologia: { icon: Brain, accent: '#7C3AED', softBg: '#F3EFFE' },
  musculoesqueletico: { icon: Compass, accent: '#2563EB', softBg: '#EAF2FF' },
  mujer_infancia: { icon: Sparkles, accent: '#DB2777', softBg: '#FDF2F8' },
  diagnostico_gestion: { icon: Stethoscope, accent: '#095C63', softBg: '#E6F5F6' },
};

interface Props {
  player?:Member|null;
  practiceCorpus?:import("../types/osasun").CorpusSnapshot; excluded?:string[];
  lang: UILang;
  progress: PlayerProgress;
  availableDue?: string[];
  onPracticeResult?:PracticeResult;
  initialArea?:'week'|'words';
  discoveredWords: DiscoveredWordRecord[];
  srsStore?: SrsStore;
  weeklyGoal?: WeeklyGoalConfig;
  telemetry?: LearningTelemetryStore;
  hasConsultations?: boolean;
  reduceMotion?: boolean;
  onToggleReduceMotion?: () => void;
  onResetTelemetry?: () => void;
  onLaunchMission?: (action: MissionAction) => void;
  onChangeWeeklyGoal?: (next: WeeklyGoalConfig) => void;
  onExportBackup?: () => void | Promise<void>;
  onImportBackup?: (rawJson: string) => { ok: boolean; message: string } | Promise<{ ok: boolean; message: string }>;
  onEgunero?: () => void;
  onStartDailyChallenge: () => void;
  onPracticeDiscoveredWords: (onlyDifficult?: boolean) => void;
  onStartSpacedReview?: () => void;
  onToggleWordDifficult: (code: string) => void;
}
export function ProgressView({player,practiceCorpus,onPracticeResult,excluded,availableDue,initialArea='week',
  lang,
  progress,
  discoveredWords,
  srsStore = {},
  weeklyGoal = { targetDays: 3 },
  telemetry,
  hasConsultations = true,
  reduceMotion = false,
  onToggleReduceMotion,
  onResetTelemetry,
  onLaunchMission,
  onChangeWeeklyGoal,
  onExportBackup,
  onImportBackup,
  onEgunero,
  onStartDailyChallenge,
  onPracticeDiscoveredWords,
  onStartSpacedReview,
  onToggleWordDifficult,
}: Props){
  const eu = lang === 'eu';
  const [area,setArea]=useState<'week'|'words'|'collection'|'settings'>(initialArea);
  const [passportTab,setPassportTab]=useState<'badges'|'album'>('badges');
  const [albumQuery,setAlbumQuery]=useState('');
  const [onlyDifficultAlbum,setOnlyDifficultAlbum]=useState(false);
  const [albumLimit,setAlbumLimit]=useState(48);
  const [backupNotice,setBackupNotice]=useState<{ok:boolean;text:string}|null>(null);
  const fileInputRef=useRef<HTMLInputElement>(null);
  const difficultCount=discoveredWords.filter(w=>w.difficult).length;
  const daily=useEguneroHistory();
  const dates=useMemo(()=>practiceDates(progress.playedDates||[],daily.dates),[progress.playedDates,daily.dates]);
  const activityDays=buildLast30DaysActivity(dates);
  const achievements=evaluatePlayerAchievements(progress);
  const unlockedAchievements=achievements.filter(a=>a.unlocked).length;
  const rank=getPlayerRank(progress.totalPoints);
  const reviewSummary=useMemo(()=>{
    const summary=evaluateSpacedReview(srsStore,discoveredWords,daily.date);
    if(!availableDue)return summary;
    const available=new Set(availableDue);
    return {...summary,dueWords:summary.dueWords.filter(w=>available.has(w.code))};
  },[srsStore,discoveredWords,availableDue,daily.date]);
  const weeklySummary=useMemo(()=>evaluateWeeklyGoal(dates,weeklyGoal.targetDays,daily.date),[dates,weeklyGoal.targetDays,daily.date]);
  const specialtyCollections=useMemo(()=>evaluateSpecialtyCollections(discoveredWords),[discoveredWords]);
  const missions=useMemo(()=>evaluateLearningMissions({progress:isFinished(daily.current)?{...progress,dailyCompletedDate:daily.date}:progress,discoveredWords,reviewSummary,hasConsultations}),[progress,discoveredWords,reviewSummary,hasConsultations,daily]);
  const telemetrySummary=useMemo(()=>telemetry?summarizeLearningTelemetry(telemetry):null,[telemetry]);
  const weekdayLabels=eu?['Al','As','Az','Og','Or','Lr','Ig']:['L','M','X','J','V','S','D'];
  const totalTrackedWords =
    reviewSummary.stageCounts.seen +
    reviewSummary.stageCounts.recognized +
    reviewSummary.stageCounts.recalled +
    reviewSummary.stageCounts.consolidated;

  const triggerMission = (action: MissionAction) => {
    if (onLaunchMission) {
      onLaunchMission(action);
      return;
    }
    if (action.kind === 'daily') onStartDailyChallenge();
    else if (action.kind === 'review') onStartSpacedReview?.();
  };

  const destinations=[
    ['week',eu?'Astea':'Semana'],['words',eu?'Hitzak':'Palabras'],
    ['collection',eu?'Lorpenak':'Logros'],['settings',eu?'Ezarpenak':'Ajustes'],
  ] as const;
  return <div data-testid="learning-progress" className="mx-auto pb-12 progress-page">
    <SectionHeading section="progress" title={eu?'Nire aurrerapena':'Mi progreso'}
      description={eu?`${discoveredWords.length} hitz landuta · ${reviewSummary.stageCounts.consolidated} finkatuta`
        :`${discoveredWords.length} ${discoveredWords.length===1?'palabra practicada':'palabras practicadas'} · ${reviewSummary.stageCounts.consolidated} ${reviewSummary.stageCounts.consolidated===1?'consolidada':'consolidadas'}`}>
      <span>{eu?`${rank.level}. maila`:`Nivel ${rank.level}`} · {progress.totalPoints} {eu?'puntu':'puntos'}</span>
    </SectionHeading>
    <nav className="section-switch" aria-label={eu?'Aurrerapenaren atalak':'Secciones de progreso'}>
      {destinations.map(([id,label])=><button key={id} type="button" aria-pressed={area===id}
        aria-controls={'progress-'+id} onClick={()=>setArea(id)}>{label}</button>)}
    </nav>
    <div id="progress-week" hidden={area!=='week'} className="progress-layout">
      {onEgunero&&<EguneroHistory snapshot={daily} lang={lang} onStart={onEgunero}/>}
    {/* 4. Flexible Weekly Goal & Voluntary Calendar Reminder (ICS) */}
    <section data-testid="weekly-goal-panel" className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">{eu?'Asteko helburu malgua':'Objetivo semanal flexible'}</p>
          <h2 className="font-display text-lg font-extrabold text-[#1B2A32] tabular-nums">
            {weeklySummary.activeDays}/{weeklySummary.targetDays} {eu?'egun aste honetan':'días esta semana'}{weeklySummary.completed?' ✓':''}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onChangeWeeklyGoal && (
            <div role="group" aria-label={eu?'Asteko helburua':'Objetivo semanal'} className="inline-flex rounded-xl bg-[#EFE6D6] p-0.5 gap-0.5">
              {([2, 3, 5] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  data-testid={`weekly-goal-${days}`}
                  aria-pressed={weeklyGoal.targetDays === days}
                  onClick={() => onChangeWeeklyGoal({ targetDays: days })}
                  className={`min-h-11 px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                    weeklyGoal.targetDays === days ? 'bg-white text-[#0D7A82] shadow-xs' : 'text-[#51646F]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            data-testid="download-ics-reminder"
            onClick={() => downloadStudyReminderIcs({ lang, targetDays: weeklyGoal.targetDays })}
            className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-[#BCDDE0] bg-[#E6F5F6] px-3 py-2 text-xs font-bold text-[#095C63] hover:border-[#0D7A82] cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            {eu ? 'Egutegira gehitu (.ics)' : 'Recordatorio (.ics)'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="list" aria-label={eu?'Aste honetako egunak':'Días de esta semana'}>
        {weeklySummary.days.map((slot) => (
          <div
            key={slot.dateStr}
            role="listitem"
            className={`rounded-xl border py-2 text-center text-xs font-bold ${
              slot.active
                ? 'bg-[#15805E] border-[#15805E] text-white'
                : slot.isToday
                  ? 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32]'
                  : 'bg-[#FBF7F0] border-[#E2D9C8] text-[#51646F]'
            }`}
          >
            <span className="block">{weekdayLabels[slot.weekdayIdx]}</span>
            <span className="text-[11px] font-mono">{slot.active ? '✓' : '·'}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-[#51646F]">
        {eu
          ? 'Bolada eteteak ez ditu zure puntuak ezta finkatutako hitzak ezabatzen. Zure erritmoan jarraitu dezakezu.'
          : 'Pausar un día no borra tus puntos ni tus palabras consolidadas. Adapta el objetivo a tu ritmo.'}
      </p>
    </section>
    {/* 3. Optional Learning Missions */}
    <section data-testid="learning-missions-panel" className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 space-y-3">
      <div className="space-y-0.5">
        <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">{eu?'Ikasketa-misio aukerakoak':'Misiones de aprendizaje opcionales'}</p>
        <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">{eu?'Hurrengo pauso gomendatuak':'Próximas actividades sugeridas'}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {missions.slice(0, 4).map((m) => (
          <div
            key={m.id}
            data-testid={`mission-${m.id}`}
            className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
              m.completed
                ? 'border-[#A7D7C5] bg-[#E6F6F0]/60'
                : m.personalized
                  ? 'border-[#E5C77B] bg-[#FFFBEB]'
                  : 'border-[#E5EAEC] bg-[#FBF7F0]'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <strong className="font-display text-sm font-extrabold text-[#1B2A32]">{eu ? m.title_eu : m.title_es}</strong>
                <span className="text-xs font-mono font-bold text-[#0D7A82] tabular-nums shrink-0">
                  {m.current}/{m.target}
                </span>
              </div>
              <p className="text-xs text-[#51646F]">{eu ? m.desc_eu : m.desc_es}</p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex-1">
                <ProgressBar value={m.current} max={m.target} label={eu ? m.title_eu : m.title_es} />
              </div>
              <button
                type="button"
                onClick={() => triggerMission(m.action)}
                className="min-h-10 px-3 rounded-xl border border-[#BCDDE0] bg-white text-xs font-bold text-[#095C63] hover:border-[#0D7A82] cursor-pointer shrink-0"
              >
                {eu ? m.cta_eu : m.cta_es}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>

    </div>
    <div id="progress-words" hidden={area!=='words'} className="progress-layout words-layout">
    {/* 2. Words Needing Review (Spaced Repetition Spotlight) */}
    {discoveredWords.length>0&&(
      <section data-testid="spaced-review-panel" className="rounded-2xl border-2 border-[#E5C77B] bg-[#FFFBEB] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#92400E]">{eu?'Errepaso espaziatua':'Repaso espaciado'}</p>
            <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {reviewSummary.dueWords.length>0
                ? (eu?`${reviewSummary.dueWords.length} hitz gaur errepasatzeko`:reviewSummary.dueWords.length===1?'1 palabra recomendada hoy':`${reviewSummary.dueWords.length} palabras recomendadas hoy`)
                : (eu?'Eguneko errepasoa eguneratuta dago':'Tu repaso diario está al día')}
            </h2>
            {reviewSummary.recurrentWords.length>0&&(
              <p className="text-xs text-[#51646F]">
                <strong>{eu?'Indartzeko hitzak: ':'Términos a reforzar: '}</strong>
                {reviewSummary.recurrentWords.slice(0,5).map(w=>w.lemma_eu).join(' · ')}
              </p>
            )}
          </div>
          {onStartSpacedReview&&(reviewSummary.dueWords.length>=1||discoveredWords.length>=1)&&(
            <button type="button" data-testid="start-spaced-review" onClick={onStartSpacedReview} className="tile-btn min-h-11 inline-flex items-center gap-2 bg-[#0D7A82] text-white px-4 py-2 text-xs sm:text-sm font-bold hover:bg-[#095C63] cursor-pointer">
              <RotateCcw className="w-4 h-4" aria-hidden="true"/>
              {eu?'Errepaso saioa hasi':'Iniciar repaso'}
            </button>
          )}
        </div>
      </section>
    )}

    {/* 1. Primary Visual Mastery Overview: Consolidated Vocabulary & 4-stage evidence */}
    <section data-testid="vocabulary-mastery-visual" className="rounded-3xl border-2 border-[#BCDDE0] bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">{eu?'Hiztegiaren sendotzea':'Vocabulario consolidado'}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32] tabular-nums">
            {reviewSummary.stageCounts.consolidated}{' '}
            <span className="text-base sm:text-lg font-bold text-[#51646F]">
              {eu?'hitz finkatuta':'palabras consolidadas'}
            </span>
          </h2>
          <p className="text-xs text-[#51646F]">
            {eu
              ? 'Hitzak finkatzeko, gogoratu laguntzarik gabe, errepasoa dagokienean.'
              : 'Para consolidar una palabra, recuérdala sin ayuda cuando toque repasarla.'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FBF7F0] border border-[#E2D9C8] px-3.5 py-2.5 text-right shrink-0">
          <p className="text-xs font-bold text-[#0D7A82]">{eu?'Maila':'Nivel'} {rank.level}/10 · {eu?rank.title_eu:rank.title_es}</p>
          <p className="text-xs font-mono text-[#51646F] tabular-nums mt-0.5">
            {rank.nextLevelPoints !== null
              ? `${progress.totalPoints} / ${rank.nextLevelPoints} ${eu ? 'puntu' : 'pts'}`
              : eu ? 'Maila gorena lortuta ✓' : 'Nivel máximo alcanzado ✓'}
          </p>
        </div>
      </div>

      {/* Stacked proportional 4-stage visual bar (real counts, never invented %) */}
      {totalTrackedWords > 0 ? (
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded-full overflow-hidden bg-[#EFE6D6] flex" aria-hidden="true">
            {reviewSummary.stageCounts.consolidated > 0 && (
              <div className="bg-[#15805E] h-full" style={{ width: `${(reviewSummary.stageCounts.consolidated / totalTrackedWords) * 100}%` }} />
            )}
            {reviewSummary.stageCounts.recalled > 0 && (
              <div className="bg-[#0D7A82] h-full" style={{ width: `${(reviewSummary.stageCounts.recalled / totalTrackedWords) * 100}%` }} />
            )}
            {reviewSummary.stageCounts.recognized > 0 && (
              <div className="bg-[#F2A922] h-full" style={{ width: `${(reviewSummary.stageCounts.recognized / totalTrackedWords) * 100}%` }} />
            )}
            {reviewSummary.stageCounts.seen > 0 && (
              <div className="bg-[#94A3B8] h-full" style={{ width: `${(reviewSummary.stageCounts.seen / totalTrackedWords) * 100}%` }} />
            )}
          </div>
          <div data-testid="srs-stage-breakdown" className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { label: eu ? 'Ikusiak' : 'Vistas', count: reviewSummary.stageCounts.seen, dot: 'bg-[#94A3B8]' },
              { label: eu ? 'Ezagutuak' : 'Reconocidas', count: reviewSummary.stageCounts.recognized, dot: 'bg-[#F2A922]' },
              { label: eu ? 'Gogoratuak' : 'Recordadas', count: reviewSummary.stageCounts.recalled, dot: 'bg-[#0D7A82]' },
              { label: eu ? 'Finkatuak' : 'Consolidadas', count: reviewSummary.stageCounts.consolidated, dot: 'bg-[#15805E]' },
            ].map((stage) => (
              <div key={stage.label} className="rounded-xl border border-[#E5EAEC] bg-[#FBF7F0] px-3 py-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#31545B] font-semibold">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${stage.dot}`} aria-hidden="true" />
                  {stage.label}
                </span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">{stage.count}</strong>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div data-testid="srs-stage-breakdown" className="rounded-2xl border border-dashed border-[#BCDDE0] bg-[#FBF7F0] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#51646F]">
            {eu
              ? 'Osatu zure lehen partida osasun-hitzak finkatzen hasteko.'
              : 'Completa tu primera partida para empezar a registrar y consolidar vocabulario sanitario.'}
          </p>
          <button type="button" onClick={onEgunero??onStartDailyChallenge} className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-[#0D7A82] px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#095C63]">
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {eu ? 'Gaurko erronka hasi' : 'Empezar reto diario'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
        {[
          [eu?'Landutako hitzak':'Palabras practicadas',discoveredWords.length],
          [eu?'Amaitutako partidak':'Partidas completadas',progress.totalSolved],
          [eu?'Bolada':'Racha actual',progress.streakDays],
          [eu?'Puntuak':'Puntos',progress.totalPoints],
        ].map(([label,n])=><div key={label} className="rounded-xl border border-[#E5EAEC] bg-[#FBF7F0] px-3.5 py-2.5"><p className="text-[11px] font-semibold text-[#51646F]">{label}</p><p className="font-display text-xl font-extrabold text-[#1B2A32] tabular-nums">{n}</p></div>)}
      </div>

      <ProgressBar value={rank.pctToNext} max={100} label={eu ? 'Hurrengo mailarako aurrerapena' : 'Progreso al siguiente nivel'} />
    </section>

      {practiceCorpus&&<Training onPracticeResult={onPracticeResult} lang={lang} corpus={practiceCorpus} session={daily.current} excluded={excluded}/>}
      {/* Visual Healthcare Specialty Passport */}
      <details className="progress-fold">
        <summary>{eu?'Espezialitateak':'Especialidades'}</summary>
        <section data-testid="specialty-collections-panel" className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 space-y-3.5">
        <div className="space-y-0.5">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">
            {eu ? 'Osasun-pasaportea · Espezialitateak' : 'Pasaporte sanitario · Especialidades'}
          </p>
          <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
            {eu ? 'Zure gaitasun-bilduma osasun-arloka' : 'Tu colección de competencias por ámbito sanitario'}
          </h2>
          <p className="text-xs text-[#51646F]">
            {eu
              ? 'Intsignia bakoitza arlo horretan benetan landutako hitzen kopuruan oinarritzen da.'
              : 'Cada insignia refleja las palabras practicadas realmente en cada ámbito asistencial.'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {specialtyCollections.map((spec) => {
            const emblem = SPECIALTY_EMBLEM[spec.groupId] || { icon: Stethoscope, accent: '#0D7A82', softBg: '#E6F5F6' };
            const EmblemIcon = emblem.icon;
            const tierLabel =
              spec.count >= 15
                ? eu ? 'Nagusia' : 'Dominio'
                : spec.count >= 6
                  ? eu ? 'Sendotzen' : 'Consolidando'
                  : spec.count >= 1
                    ? eu ? 'Esploratzen' : 'Explorador'
                    : eu ? 'Hasiera' : 'Inicio';
            return (
              <div
                key={spec.groupId}
                data-testid={`specialty-passport-${spec.groupId}`}
                className="rounded-2xl border border-[#E2D9C8] bg-[#FBF7F0] p-3 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: emblem.softBg, color: emblem.accent }}
                  >
                    <EmblemIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#1B2A32] leading-snug">
                      {eu ? spec.label_eu : spec.label_es}
                    </p>
                    <p className="text-[11px] font-semibold text-[#51646F] mt-0.5 tabular-nums">
                      {tierLabel} · {spec.count} {eu ? 'hitz' : 'palabras'}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <ProgressBar value={Math.min(spec.count, 15)} max={15} label={eu ? spec.label_eu : spec.label_es} />
                  {onLaunchMission && (
                    <button
                      type="button"
                      onClick={() => onLaunchMission({ kind: 'game', gameType: 'gurutzegrama', scopeGroupId: spec.groupId })}
                      className="text-[11px] font-bold text-[#0D7A82] hover:underline cursor-pointer"
                    >
                      {eu ? 'Arlo hau praktikatu →' : 'Practicar ámbito →'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      </details>

    </div>
    <div id="progress-collection" hidden={area!=='collection'} className="progress-layout">
      <Collection lang={lang} stats={daily}/>

        <section id="player-passport" className="tile-card p-3 sm:p-7 space-y-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[#F1E8D8]">
          <div className="space-y-1">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">
              {lang === 'eu' ? 'Jokalariaren pasaportea' : 'Pasaporte del jugador'}
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
              {lang === 'eu'
                ? 'Azken 30 egunak eta lorpen-bilduma'
                : 'Tu racha de 30 días y medallero'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#51646F] tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Award className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
                {unlockedAchievements}/8 {lang === 'eu' ? 'lorpen' : 'logros'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Zap className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                {progress.marathonsCompleted || 0} {lang === 'eu' ? 'maratoi' : 'maratones'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Flame className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                {lang === 'eu'
                  ? `Konbo max ×${progress.bestCombo || 0}`
                  : `Mejor combo ×${progress.bestCombo || 0}`}
              </span>
            </div>

            <div
              role="group"
              aria-label={lang === 'eu' ? 'Pasaportearen atalak' : 'Secciones del pasaporte'}
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE6D6] max-w-full"
            >
              <button
                type="button"
                aria-pressed={passportTab === 'badges'}
                onClick={() => setPassportTab('badges')}
                className={`min-h-11 px-2 sm:px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-normal ${
                  passportTab === 'badges'
                    ? 'bg-white text-[#1B2A32] shadow-xs'
                    : 'text-[#51646F] hover:text-[#1B2A32]'
                }`}
              >
                {lang === 'eu' ? 'Bolada eta lorpenak' : 'Racha y logros'}
              </button>
              <button
                type="button"
                aria-pressed={passportTab === 'album'}
                onClick={() => setPassportTab('album')}
                className={`min-h-11 px-2 sm:px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-normal tabular-nums ${
                  passportTab === 'album'
                    ? 'bg-white text-[#0D7A82] shadow-xs'
                    : 'text-[#51646F] hover:text-[#1B2A32]'
                }`}
              >
                {lang === 'eu'
                  ? `Hitz-bilduma (${discoveredWords.length})`
                  : `Álbum de palabras (${discoveredWords.length})`}
              </button>
            </div>
          </div>
        </div>

        {passportTab === 'badges' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 30-Day Activity Heatmap */}
          <div className="lg:col-span-4 rounded-2xl border-2 border-[#E2D9C8] bg-[#FBF7F0] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-[#1B2A32]">
                <Calendar className="w-4 h-4 text-[#0D7A82]" aria-hidden="true" />
                {lang === 'eu' ? '30 eguneko egutegia' : 'Últimos 30 días'}
              </span>
              <span className="text-[11px] font-mono font-bold text-[#51646F] tabular-nums">
                {activityDays.filter((d) => d.active).length}/30
              </span>
            </div>

            <div
              className="grid grid-cols-10 gap-1.5"
              role="list"
              aria-label={lang === 'eu' ? 'Azken 30 egunetako jarduera' : 'Actividad de los últimos 30 días'}
            >
              {activityDays.map((slot) => (
                <div
                  key={slot.dateStr}
                  role="listitem"
                  title={`${slot.dateStr}${slot.active ? ' ✓' : ''}`}
                  className={`aspect-square rounded-lg border-2 flex items-center justify-center font-mono text-[10px] font-bold tabular-nums transition-colors ${
                    slot.active
                      ? 'bg-[#15805E] border-[#1B2A32] text-white'
                      : slot.isToday
                        ? 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32]'
                        : 'bg-white border-[#E2D9C8] text-[#51646F]'
                  }`}
                >
                  {slot.dayNum}
                </div>
              ))}
            </div>

            <p className="text-xs text-[#51646F] leading-snug">
              {lang === 'eu'
                ? 'Osatu gutxienez joko bat egunero laukitxoa berdez pizteko eta bolada mantentzeko.'
                : 'Resuelve al menos una partida cada día para encender tu calendario en verde.'}
            </p>
          </div>

          {/* Right: 8 Collectible Achievements Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-2 transition-all ${
                  ach.unlocked
                    ? 'bg-white border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32]'
                    : 'bg-[#FBF7F0]/70 border-[#E2D9C8] opacity-90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="w-8 h-8 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0"
                    style={
                      ach.unlocked
                        ? { backgroundColor: ach.accentHex, color: '#FFFFFF' }
                        : { backgroundColor: '#EFE6D6', color: '#51646F', borderColor: '#D6CCBA' }
                    }
                  >
                    {ach.unlocked ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="font-mono text-[11px] font-extrabold text-[#51646F] tabular-nums">
                    {ach.progressLabel}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#1B2A32]">
                    {lang === 'eu' ? ach.title_eu : ach.title_es}
                  </h3>
                  <p className="text-xs text-[#51646F] leading-snug mt-0.5">
                    {lang === 'eu' ? ach.desc_eu : ach.desc_es}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] max-w-md">
                <Search
                  className="w-4 h-4 text-[#51646F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={albumQuery}
                  onChange={(e) => { setAlbumQuery(e.target.value); setAlbumLimit(48); }}
                  aria-label={lang === 'eu' ? 'Bilatu bildumako hitzak' : 'Buscar en tu álbum de palabras'}
                  placeholder={
                    lang === 'eu'
                      ? 'Bilatu euskaraz, gaztelaniaz edo arloz...'
                      : 'Buscar por palabra, traducción o especialidad...'
                  }
                  className="studio-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="album-difficult-filter"
                  aria-pressed={onlyDifficultAlbum}
                  onClick={() => { setOnlyDifficultAlbum((v) => !v); setAlbumLimit(48); }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    onlyDifficultAlbum
                      ? 'bg-[#FEF3C7] border-[#1B2A32] text-[#92400E]'
                      : 'bg-white border-[#E2D9C8] text-[#51646F] hover:border-[#1B2A32] hover:text-[#1B2A32]'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      onlyDifficultAlbum
                        ? 'fill-[#F2A922] text-[#D97706]'
                        : 'text-[#D97706]'
                    }`}
                    aria-hidden="true"
                  />
                  {lang === 'eu'
                    ? `Zailak bakarrik (${difficultCount})`
                    : `Solo difíciles (${difficultCount})`}
                </button>

                {((onlyDifficultAlbum && difficultCount >= 1) ||
                  (!onlyDifficultAlbum && discoveredWords.length >= 4)) && (
                  <button
                    type="button"
                    onClick={() => onPracticeDiscoveredWords(onlyDifficultAlbum)}
                    className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {onlyDifficultAlbum
                      ? lang === 'eu'
                        ? 'Zailak errepasatu'
                        : 'Practicar difíciles'
                      : lang === 'eu'
                        ? 'Errepasatu nire hitzak'
                        : 'Practicar mis palabras'}
                  </button>
                )}
              </div>
            </div>

            {discoveredWords.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#D6CCBA] bg-[#FBF7F0] p-3 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-display text-base font-extrabold text-[#1B2A32]">
                    {lang === 'eu'
                      ? 'Zure hitz-bilduma estreinatzeko prest!'
                      : '¡Tu álbum de palabras está listo para estrenarse!'}
                  </p>
                  <p className="text-xs text-[#51646F]">
                    {lang === 'eu'
                      ? 'Partida bat %100ean osatzen duzun bakoitzean, ebatzitako hitzak hemen gordeko dira automatikoki.'
                      : 'Cada vez que resuelvas una partida, los términos dominados se añadirán automáticamente a tu colección personal.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartDailyChallenge}
                  className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#E85D4A] text-white hover:bg-[#D64B38] cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  {lang === 'eu' ? 'Lehen partida jokatu' : 'Jugar primera partida'}
                </button>
              </div>
            ) : (
              (() => {
                const matched = filterDiscoveredWords(
                  discoveredWords,
                  albumQuery,
                  'all',
                  onlyDifficultAlbum
                );
                return matched.length === 0 ? (
                  <p className="text-xs text-[#51646F] py-3">
                    {onlyDifficultAlbum && difficultCount === 0
                      ? lang === 'eu'
                        ? 'Oraindik ez duzu hitz zailik markatu. Sakatu izarra (☆) edozein hitzetan edo partida amaieran.'
                        : 'Todavía no has marcado ninguna palabra difícil. Pulsa la estrella (☆) en cualquier ficha o al acabar una partida.'
                      : lang === 'eu'
                        ? 'Ez da bat datorren hitzik aurkitu zure bilduman.'
                        : 'Ninguna palabra de tu álbum coincide con esa búsqueda.'}
                  </p>
                ) : (
                  <>
                  <p role="status" className="text-xs text-[#52626D]">{Math.min(albumLimit, matched.length)} / {matched.length} {lang === 'eu' ? 'hitz' : 'palabras'}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
                    {matched.slice(0, albumLimit).map((w) => (
                      <div
                        key={w.code}
                        className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-1.5 transition-colors ${
                          w.difficult
                            ? 'border-[#D97706] bg-[#FFFBEB]'
                            : 'border-[#1B2A32] bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-[#1B2A32] truncate">
                            {w.lemma_eu}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[10px] font-extrabold text-[#15805E] tabular-nums">
                              ×{w.timesSolved}
                            </span>
                            <button
                              type="button"
                              aria-pressed={Boolean(w.difficult)}
                              aria-label={
                                w.difficult
                                  ? lang === 'eu'
                                    ? `${w.lemma_eu} zailen zerrendatik kendu`
                                    : `Quitar ${w.lemma_eu} de difíciles`
                                  : lang === 'eu'
                                    ? `${w.lemma_eu} zail gisa markatu`
                                    : `Marcar ${w.lemma_eu} como difícil`
                              }
                              onClick={() => onToggleWordDifficult(w.code)}
                              className="p-0.5 rounded-md hover:bg-[#FEF3C7] cursor-pointer"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  w.difficult
                                    ? 'fill-[#F2A922] text-[#D97706]'
                                    : 'text-[#82939C] hover:text-[#D97706]'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-[#0D7A82]">{w.meaning_es}</p>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F1E8D8] text-[10px] font-mono text-[#51646F]">
                          <span className="truncate">{w.specialty}</span>
                          <span className="truncate max-w-[92px] shrink-0" title={w.code}>
                            {w.code}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {matched.length > albumLimit && <button type="button" onClick={() => setAlbumLimit((value) => value + 48)}
                    className="min-h-10 text-sm font-bold text-[#0E4D52] underline">{lang === 'eu' ? 'Hitz gehiago erakutsi' : 'Mostrar más palabras'}</button>}
                  </>
                );
              })()
            )}
          </div>
        )}
      </section>
    </div>
    <div id="progress-settings" hidden={area!=='settings'} className="progress-layout">
      {area==='settings'&&<Security player={player} eu={eu}/>}
      {/* Privacy-Respecting Local Learning Indicators (aggregate counts only, zero PII) */}
      {telemetrySummary && (
        <details data-testid="local-telemetry-panel" className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5">
          <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer font-display text-sm font-extrabold text-[#1B2A32]">
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0D7A82]" aria-hidden="true" />
              {eu ? 'Ikasketa-adierazle lokalak (pribatutasun osoz)' : 'Indicadores locales de aprendizaje (solo en tu dispositivo)'}
            </span>
            <span className="text-xs font-mono font-semibold text-[#51646F]">
              {telemetrySummary.totalCompletions}/{telemetrySummary.totalStarts} {eu ? 'saio' : 'partidas'}
            </span>
          </summary>
          <div className="mt-3 pt-3 border-t border-[#E5EAEC] space-y-3">
            <p className="text-xs text-[#51646F]">
              {eu
                ? 'Datu agregatu hauek zure nabigatzailean soilik gordetzen dira; ez da erantzun librerik, datu klinikorik edo informazio pertsonalik bidaltzen.'
                : 'Estos contadores agregados se guardan únicamente en este navegador; nunca se envían respuestas libres, datos clínicos ni información personal.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Lehen partidara arte' : 'Hasta la 1.ª partida'}</span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">
                  {telemetrySummary.timeToFirstGameSec !== null ? `${telemetrySummary.timeToFirstGameSec} s` : '—'}
                </strong>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Amaitze-tasa' : 'Finalización'}</span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">
                  {telemetrySummary.completionRatePct !== null ? `${telemetrySummary.completionRatePct}%` : '—'}
                </strong>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Errepaso espaziatua' : 'Sesiones de repaso'}</span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">{telemetrySummary.spacedReviewStarts}</strong>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Tarte baten ondoren gogoratuak' : 'Recordadas tras intervalo'}</span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">{telemetrySummary.recalledAfterIntervalCount}</strong>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Itzulera (1. / 7. eguna)' : 'Retorno (D1 / D7)'}</span>
                <strong className="font-mono text-[#1B2A32]">
                  {telemetrySummary.returnedDay1 === null ? '—' : telemetrySummary.returnedDay1 ? '✓' : '·'} /{' '}
                  {telemetrySummary.returnedDay7 === null ? '—' : telemetrySummary.returnedDay7 ? '✓' : '·'}
                </strong>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] border border-[#E2D9C8] p-2.5">
                <span className="block text-[#51646F]">{eu ? 'Egun aktiboak' : 'Días de visita'}</span>
                <strong className="font-mono text-[#1B2A32] tabular-nums">{telemetrySummary.activeDaysCount}</strong>
              </div>
            </div>
            {onResetTelemetry && (
              <button type="button" onClick={onResetTelemetry} className="text-xs font-bold text-[#0D7A82] hover:underline cursor-pointer">
                {eu ? 'Adierazle lokalak berrezarri' : 'Reiniciar indicadores locales'}
              </button>
            )}
          </div>
        </details>
      )}

      {/* Local Progress Backup & Cross-Device Portability (No Account Required) */}
      {(onExportBackup || onImportBackup) && (
        <details open className="progress-fold">
        <summary>{eu?'Datuak eta hobespenak':'Datos y preferencias'}</summary>
        <section data-testid="progress-backup-panel" className="rounded-2xl border border-[#D6DDE0] bg-white p-4 sm:p-5 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">
              {eu ? 'Segurtasun-kopia lokala' : 'Copia de seguridad local'}
            </p>
            <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {eu ? 'Gorde edo berreskuratu zure aurrerapena' : 'Exporta o restaura tu progreso'}
            </h2>
            <p className="text-xs text-[#51646F]">
              {eu
                ? 'Zure aurrerapenaren babeskopia deskarga dezakezu.'
                : 'Sin necesidad de crear cuenta: descarga un archivo JSON para conservar o mover tu progreso a otro dispositivo.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onExportBackup && (
              <button
                type="button"
                data-testid="export-progress-backup"
                onClick={async () => {
                  await onExportBackup();
                  setBackupNotice({
                    ok: true,
                    text: eu ? 'Aurrerapenaren kopia deskargatu da.' : 'Copia de progreso descargada.',
                  });
                }}
                className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-[#BCDDE0] bg-[#E6F5F6] px-4 py-2 text-xs sm:text-sm font-bold text-[#095C63] hover:border-[#0D7A82] cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                {eu ? 'Kopia deskargatu (.json)' : 'Exportar copia (.json)'}
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label={eu ? 'Kopia fitxategia hautatu' : 'Seleccionar archivo de copia'}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const text = await file.text();
                      const res = await onImportBackup(text);
                      setBackupNotice({ ok: res.ok, text: res.message });
                    } catch {
                      setBackupNotice({
                        ok: false,
                        text: eu ? 'Ezin izan da fitxategia irakurri.' : 'No se pudo leer el archivo.',
                      });
                    } finally {
                      e.target.value = '';
                    }
                  }}
                />
                <button
                  type="button"
                  data-testid="import-progress-backup"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-[#D6DDE0] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#1B2A32] hover:border-[#0D7A82] cursor-pointer"
                >
                  <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {eu ? 'Kopia berreskuratu (.json)' : 'Restaurar copia (.json)'}
                </button>
              </>
            )}
          </div>
          {onToggleReduceMotion && (
            <div data-testid="comfort-preferences" className="pt-3 border-t border-[#E5EAEC] flex flex-wrap gap-2">
              {onToggleReduceMotion && (
                <button
                  type="button"
                  data-testid="pref-toggle-motion"
                  aria-pressed={reduceMotion}
                  onClick={onToggleReduceMotion}
                  className={`min-h-11 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    reduceMotion
                      ? 'border-[#BCDDE0] bg-[#E6F5F6] text-[#095C63]'
                      : 'border-[#D6DDE0] bg-white text-[#51646F]'
                  }`}
                >
                  <span>{reduceMotion ? '⏸' : '✨'}</span>
                  {reduceMotion
                    ? eu ? 'Animazioak murriztuta' : 'Animaciones reducidas'
                    : eu ? 'Animazio estandarrak' : 'Animaciones estándar'}
                </button>
              )}
            </div>
          )}
          {backupNotice && (
            <p
              role={backupNotice.ok ? 'status' : 'alert'}
              className={`text-xs font-semibold ${backupNotice.ok ? 'text-[#065F46]' : 'text-[#991B1B]'}`}
            >
              {backupNotice.text}
            </p>
          )}
        </section>
      </details>
      )}
    </div>
  </div>;
}
