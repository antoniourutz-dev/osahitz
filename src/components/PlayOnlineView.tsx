import {hasReview} from '../data/lexicon/origin';
import {useStudio,useCrosswordPrint} from './StudioAccess';
import { lazy, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Copy,
  Dice5,
  Download,
  Flame,
  Maximize2,
  Minimize2,
  Printer,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type {
  CorpusSnapshot,
  DifficultyLevel,
  GameInstance,
  GameType,
  PrintSettings,
  UILang,
} from '../types/osasun';
import type { DiscoveredWordRecord } from '../storage/discoveredWords';
import type { PlayerProgress } from '../storage/playerProgress';
import { formatElapsedTime } from '../storage/playerProgress';
import { resolveStudyScopes } from '../data/oposikAdapter';
import { StudyScopeSelect, scopeLabel } from './StudyScopeSelect';
import { generatePracticeGame } from '../engines/registry';
import { GAME_CATALOG, getGameMeta, isAvailableGame, UI_COPY } from '../i18n/translations';
import {
  buildChallengeInviteText,
  encodeChallengeUrl,
  createChallengeSpec,
  type ChallengeSpec,
} from '../utils/challengeLink';
import {
  buildMarathonShareSummary,
  type MarathonRunState,
} from '../utils/marathonEngine';
import { GameBoardInteractive, type SolvedMetrics } from './GameBoardInteractive';
import { GameMark } from './GameMark';
const PrintSheetPreview=lazy(()=>import('./PrintSheetPreview').then(m=>({default:m.PrintSheetPreview})));
import { quickGameCount } from '../utils/learningNavigation';
import { usePhoneLayout } from '../utils/deviceLayout';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  printSettings: PrintSettings;
  savedGames: GameInstance[];
  activePlayGame: GameInstance | null;
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  focusMode: boolean;
  selectedThemeGroupId: string;
  excludedCodes?: string[];
  incomingChallenge: ChallengeSpec | null;
  marathonRun: MarathonRunState | null;
  onStartDailyWordle?: () => void;
  onOpenCatalog: () => void;
  onReturnToDictionary?: () => void;
  onThemeGroupChange: (groupId: string) => void;
  onDismissChallenge: () => void;
  onStartMarathon: () => void;
  onAdvanceMarathon: () => void;
  onExitMarathon: () => void;
  onToggleFocusMode: () => void;
  onSelectPlayGame: (game: GameInstance) => void;
  onGameSolved: (
    game: GameInstance,
    metrics: SolvedMetrics
  ) => { pointsAwarded: number; isNewBestTime: boolean };
  onToggleWordDifficult: (code: string) => void;
}

/**
 * Playful, engaging Arcade Play Workspace.
 * Includes Zen Focus Mode, Quick Theme Selector, Express Marathon 3x, Shareable Challenge Links,
 * compact 1-row mobile header with expandable options drawer, mastery stars, rank HUD, and 1-click PDF/paper toggle.
 */
export function PlayOnlineView({
  lang,
  corpus,
  printSettings,
  savedGames,
  activePlayGame,
  progress,
  discoveredWords,
  focusMode,
  selectedThemeGroupId,
  excludedCodes = [],
  incomingChallenge,
  marathonRun,
  onStartDailyWordle,
  onOpenCatalog,
  onReturnToDictionary,
  onThemeGroupChange,
  onDismissChallenge,
  onStartMarathon,
  onAdvanceMarathon,
  onExitMarathon,
  onToggleFocusMode,
  onSelectPlayGame,
  onGameSolved,
  onToggleWordDifficult,
}: Props) {
  const t = UI_COPY[lang];
  const phoneLayout=usePhoneLayout();
  const canEdit=useStudio(),printer=useCrosswordPrint();
  const crossword=activePlayGame?.gameType==='gurutzegrama';
  const canPreview=(canEdit&&!phoneLayout)||(crossword&&(printer||canEdit));
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  useEffect(()=>{if(!canPreview)setShowPrintSheet(false);},[canPreview]);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const currentPairs=activePlayGame?.clueLang==='es'&&!!activePlayGame?.configSnapshot.includePhrases;
  const [draftPairs,setDraftPairs]=useState(currentPairs);
  useEffect(()=>{setDraftPairs(currentPairs);},[currentPairs,activePlayGame?.id]);
  const [draftScope,setDraftScope]=useState(selectedThemeGroupId);
  const crosswordCount=activePlayGame?.board.kind==='gurutzegrama'?activePlayGame.board.entries.length:quickGameCount('gurutzegrama');
  const [draftWordCount,setDraftWordCount]=useState(crosswordCount);
  const [quickDifficulty, setQuickDifficulty] = useState<DifficultyLevel>(
    activePlayGame?.difficulty || 'ertaina'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [marathonCopied, setMarathonCopied] = useState(false);
  const isDaily=activePlayGame?.gameType==='hitz_ezkutua';
  useEffect(()=>{setMobileControlsOpen(false);setShowPrintSheet(false);setQuickDifficulty(activePlayGame?.difficulty||'ertaina');setDraftScope(selectedThemeGroupId);setDraftWordCount(crosswordCount);},[activePlayGame?.id,selectedThemeGroupId,crosswordCount]);

  useEffect(()=>{
    if(activePlayGame&&(phoneLayout||marathonRun))window.scrollTo({top:0,behavior:'instant'});
  },[activePlayGame?.id,phoneLayout,focusMode,marathonRun?.completed]);

  const launchQuickPractice = (
    type: GameType,
    diffOverride?: DifficultyLevel,
    themeOverride?: string,
    wordCountOverride?: number,
  ) => {
    setErrorMsg(null);
    if(type==='hitz_ezkutua'){setShowPrintSheet(false);onStartDailyWordle?.();return;}
    if (!isAvailableGame(type)) {
      setErrorMsg(lang === 'eu'
        ? 'Joko hau ez dago erabilgarri. Aukeratu beste joko bat.'
        : 'Este juego no está disponible. Elige otro juego.');
      return;
    }
    const diff = diffOverride || activePlayGame?.difficulty || 'ertaina';
    const themeId = themeOverride !== undefined ? themeOverride : selectedThemeGroupId;
    const meta = getGameMeta(type);
    const relatedCodes = type==='kontsulta'&&activePlayGame?.gameType==='kontsulta'&&activePlayGame.configSnapshot.restrictToIncludedCodes ? activePlayGame.configSnapshot.includedCodes : [];
    const seed = `PLAY-${type.slice(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const groupTitle = themeId === 'all' ? '' : ' · ' + scopeLabel(themeId, corpus, lang);
    try {
      const translations=type==='hitz_loturak'&&hasReview(corpus)&&draftPairs;
      const game = generatePracticeGame(corpus, {
        gameType: type,
        seed,
        title: (lang === 'eu' ? meta.name_eu : meta.name_es) + groupTitle,
        ...resolveStudyScopes([themeId]),
        wordCount: type==='hitz_korapiloak'?(wordCountOverride??4):type==='gurutzegrama'?(wordCountOverride??crosswordCount):quickGameCount(type, corpus.consultations),
        difficulty: diff,
        includePhrases: type === 'hitzeraikuntza'||translations,
        clueLang: translations?'es':'eu',
        excludedCodes,
        includedCodes: relatedCodes,
        restrictToIncludedCodes: relatedCodes.length>0,
        allowProvisionalSpecialties: true,
      });
      onDismissChallenge();
      if (marathonRun) onExitMarathon();
      onSelectPlayGame(game);
      onThemeGroupChange(themeId);
      setShowPrintSheet(false);
      setMobileControlsOpen(false);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      setErrorMsg((lang === 'eu'
        ? 'Ezin izan da hautatutako arloarekin jokoa sortu. Aurreko taula ez da aldatu. Aukeratu beste arlo bat. '
        : 'No se pudo crear el juego en el ámbito elegido. Se conserva el tablero anterior; elige otro ámbito. ') + detail);
    }
  };

  const launchRandomGame = () => {
    const others = GAME_CATALOG.filter((g) => g.id !== activePlayGame?.gameType && g.id!=='hitz_ezkutua' && (g.id!=='kontsulta'||Boolean(corpus.consultations?.length)));
    const pick = others[Math.floor(Math.random() * others.length)] || GAME_CATALOG[0];
    launchQuickPractice(pick.id);
  };

  const handleDownloadPdf = async () => {
    if (!canEdit||!activePlayGame) return;
    try {
      const { downloadGamePdf } = await import('../exporters/pdfExporter');
      downloadGamePdf(activePlayGame, { teacher: false, settings: printSettings, lang });
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : lang === 'eu'
            ? 'Ezin izan da PDF fitxategia sortu.'
            : 'No se pudo generar el archivo PDF.'
      );
    }
  };

  const handleShareChallenge = async (metrics?: { elapsedSec: number; hintsUsed: number }) => {
    if (!activePlayGame || activePlayGame.gameType==='hitz_ezkutua') return;
    const meta = getGameMeta(activePlayGame.gameType);
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://osahitz.vercel.app/';
    setChallengeCopied(false);
    try {
      const spec = await createChallengeSpec(activePlayGame, corpus, metrics);
      const url = encodeChallengeUrl(baseUrl, spec);
      const text = buildChallengeInviteText({
        gameName: lang === 'eu' ? meta.name_eu : meta.name_es,
        url, lang, challengerTimeSec: metrics?.elapsedSec,
      });
      await navigator.clipboard.writeText(text);
      setChallengeCopied(true);
      window.setTimeout(() => setChallengeCopied(false), 2600);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo copiar el enlace del reto.');
    }
  };

  const handleCopyMarathonSummary = async () => {
    if (!marathonRun?.medalAwarded) return;
    const text = buildMarathonShareSummary(marathonRun.medalAwarded, lang);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setErrorMsg(lang === 'eu' ? 'Ezin izan da laburpena kopiatu.' : 'No se pudo copiar el resumen.');
      return;
    }
    setMarathonCopied(true);
    window.setTimeout(() => setMarathonCopied(false), 2600);
  };

  const activeMeta = activePlayGame ? getGameMeta(activePlayGame.gameType) : null;
  const customTitle=activePlayGame&&activeMeta&&!isDaily&&
    ![activeMeta.name_es,activeMeta.name_eu].includes(activePlayGame.title)
    ? activePlayGame.title : null;

  const isMarathonActive = Boolean(marathonRun && !marathonRun.completed);
  const currentRoundSolvedInMarathon =
    isMarathonActive &&
    marathonRun &&
    marathonRun.results.length > marathonRun.currentRoundIdx;

  const marathonNextLabel =
    isMarathonActive && marathonRun && currentRoundSolvedInMarathon
      ? marathonRun.currentRoundIdx < marathonRun.rounds.length - 1
        ? lang === 'eu'
          ? `Hurrengo txanda (${marathonRun.currentRoundIdx + 2}/${marathonRun.rounds.length}) →`
          : `Siguiente ronda (${marathonRun.currentRoundIdx + 2}/${marathonRun.rounds.length}) →`
        : lang === 'eu'
          ? 'Ikusi domina eta emaitza'
          : 'Ver podio final'
      : undefined;

  return (
    <div data-play={activePlayGame?.gameType} data-skill={activeMeta?.skill} data-focused={focusMode} className={focusMode ? 'play-workspace space-y-3 pb-6' : 'play-workspace space-y-3 pb-8'}>
      <header data-testid="compact-play-header" className="no-print max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 min-w-0">
        <button type="button" data-testid="back-to-catalog" onClick={onOpenCatalog} aria-label={lang==='eu'?'Jokoak':'Juegos'} className="play-back"><ArrowLeft size={18}/><span>{lang==='eu'?'Jokoak':'Juegos'}</span></button>
        {activeMeta&&activePlayGame&&<div className="play-identity">
          <GameMark type={activePlayGame.gameType}/>
          <div className="min-w-0">
            <h1 className="font-display">{lang==='eu'?activeMeta.name_eu:activeMeta.name_es}</h1>
            {customTitle&&<p className="play-context">{customTitle}</p>}
            {phoneLayout&&!['hitz_korapiloak','hitz_ezkutua','kontsulta'].includes(activePlayGame.gameType)&&
              <p className="play-level">{t.difficulty[activePlayGame.difficulty]}{activePlayGame.board.kind==='gurutzegrama'&&<span data-testid="crossword-active-count"> · {crosswordCount} {lang==='eu'?'hitz':'palabras'}</span>}</p>}
          </div>
        </div>}
        <div className="flex flex-wrap items-center gap-2">
          {activePlayGame&&<button type="button" className="play-focus" data-testid="play-focus" onClick={()=>{setMobileControlsOpen(false);onToggleFocusMode();}}
            title={focusMode?(lang==='eu'?'Irten fokutik':'Salir de foco'):(lang==='eu'?'Foku modua':'Modo foco')}
            aria-label={lang==='eu'?'Foku modua':'Modo foco'} aria-pressed={focusMode}>
            {focusMode?<Minimize2 size={18}/>:<Maximize2 size={18}/>}
          </button>}
          {!focusMode&&onReturnToDictionary&&<button aria-label={lang==='eu'?'Hiztegira itzuli':'Volver a la ficha'} type="button"  data-testid="dictionary-return" onClick={onReturnToDictionary} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#BCDDE0] bg-[#E6F5F6] px-2 text-xs font-bold text-[#095C63] cursor-pointer"><BookOpen size={18}/><span>{lang==='eu'?'Hiztegira itzuli':'Volver a la ficha'}</span></button>}
          {activePlayGame&&!focusMode&&!isDaily&&!isMarathonActive&&<button type="button" data-testid="play-new" aria-label={lang==='eu'?'Partida berria':'Nueva partida'} onClick={()=>launchQuickPractice(activePlayGame.gameType)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold cursor-pointer"><RefreshCw className="w-4 h-4" aria-hidden="true"/><span>{lang==='eu'?'Berria':'Nueva'}</span></button>}
          {!focusMode&&!isDaily&&<button type="button" data-testid="play-options-toggle" aria-label={lang==='eu'?'Aukerak':'Opciones'} aria-expanded={mobileControlsOpen} aria-controls="play-options" onClick={()=>{setDraftScope(selectedThemeGroupId);setQuickDifficulty(activePlayGame?.difficulty||'ertaina');setDraftWordCount(crosswordCount);setMobileControlsOpen(v=>!v);}} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold cursor-pointer"><SlidersHorizontal className="w-4 h-4" aria-hidden="true"/><span>{lang==='eu'?'Aukerak':'Opciones'}</span></button>}
        </div>
      </header>
      {mobileControlsOpen&&!focusMode&&!isDaily&&<section id="play-options" data-testid="play-options-panel" className="no-print max-w-5xl mx-auto rounded-2xl border border-[#D6DDE0] bg-white p-4 space-y-4">
        {activePlayGame?.gameType==='kontsulta'&&<button type="button" className="min-h-11 font-bold text-[#095C63]" onClick={()=>{
          setMobileControlsOpen(false);
          const filters=document.querySelector<HTMLDetailsElement>('[data-testid="kontsulta-filters"]');
          if(filters){filters.open=true;requestAnimationFrame(()=>filters.scrollIntoView({block:'center'}));}
        }}>{lang==='eu'?'Arloa, egoera mota eta erantzunak':'Filtrar por ámbito, situación y respuestas'}</button>}
        {activePlayGame&&activePlayGame.gameType!=='kontsulta'&&!isMarathonActive&&<>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StudyScopeSelect lang={lang} corpus={corpus} value={draftScope} onChange={setDraftScope}/>
            <div><label htmlFor="play-difficulty" className="block text-xs font-semibold mb-1 text-[#51646F]">{lang==='eu'?'Zailtasuna':'Dificultad'}</label><select id="play-difficulty" value={quickDifficulty} onChange={e=>setQuickDifficulty(e.target.value as DifficultyLevel)} className="studio-input w-full px-3 py-2 text-sm">
            {(['oinarrizkoa','ertaina','aurreratua'] as DifficultyLevel[]).map(lvl=><option key={lvl} value={lvl}>{t.difficulty[lvl]}</option>)}</select></div>
          </div>
          {activePlayGame.gameType==='hitz_loturak'&&hasReview(corpus)&&
            <label className="block text-xs font-semibold text-[#51646F]">
              {lang==='eu'?'Hurrengo partidako pistak':'Pistas de la próxima partida'}
              <select value={draftPairs?'pairs':'definitions'} onChange={e=>setDraftPairs(e.target.value==='pairs')} className="studio-input w-full mt-1 px-3 py-2 text-sm">
                <option value="pairs">{lang==='eu'?'Ordainak · ES → EU':'Traducciones · ES → EU'}</option>
                <option value="definitions">{lang==='eu'?'Euskarazko definizioak':'Definiciones en euskera'}</option>
              </select>
            </label>}
          {activePlayGame.gameType==='gurutzegrama'&&<fieldset className="space-y-2 min-w-0">
            <legend className="text-xs font-semibold text-[#51646F]">{lang==='eu'?'Hitz kopurua':'Número de palabras'}</legend>
            <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={lang==='eu'?'Hitz kopurua':'Número de palabras'}>
              {getGameMeta('gurutzegrama').countOptions.map(n=><button type="button" key={n} data-testid={'crossword-count-'+n} aria-pressed={draftWordCount===n} onClick={()=>setDraftWordCount(n)} className={'min-h-11 rounded-xl border text-sm font-bold tabular-nums cursor-pointer '+(draftWordCount===n?'border-[#0D7A82] bg-[#0D7A82] text-white':'border-[#D6DDE0] bg-white hover:bg-[#E6F5F6]')}>{n}</button>)}
            </div>
            {draftWordCount===4&&<p className="text-sm font-bold text-[#095C63]">{lang==='eu'?'2 horizontalean · 2 bertikalean':'2 horizontales · 2 verticales'}</p>}
          </fieldset>}
          <button type="button" data-testid="apply-play-options" onClick={()=>launchQuickPractice(activePlayGame.gameType,quickDifficulty,draftScope,activePlayGame.gameType==='gurutzegrama'?draftWordCount:undefined)} className="min-h-11 rounded-xl bg-[#0D7A82] text-white px-4 text-sm font-bold cursor-pointer">{lang==='eu'?'Aukera hauekin partida berria':'Nueva partida con estos ajustes'}</button>
          <p className="text-xs text-[#51646F]">{lang==='eu'?'Aldaketek partida berria sortuko dute.':'Aplicar estos ajustes crea una partida nueva.'}</p>
        </>}
        {savedGames.length>0&&!isMarathonActive&&<div><label htmlFor="play-saved" className="block text-xs font-semibold mb-1 text-[#51646F]">{lang==='eu'?'Gordetako partidak':'Partidas guardadas'}</label><select id="play-saved" className="studio-input w-full px-3 py-2 text-sm" value={savedGames.some(g=>g.id===activePlayGame?.id)?activePlayGame?.id||'':''} onChange={e=>{const game=savedGames.find(g=>g.id===e.target.value);if(game){onSelectPlayGame(game);setMobileControlsOpen(false);}}}><option value="">{lang==='eu'?'Ireki gordetakoa':'Abrir guardada'}</option>{savedGames.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></div>}
        <div className="flex flex-wrap gap-2 border-t border-[#D6DDE0] pt-3">
          {!isMarathonActive&&<button type="button" onClick={()=>{onStartMarathon();setMobileControlsOpen(false);}} className="min-h-10 rounded-lg border border-[#D6DDE0] px-3 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"><Zap className="w-4 h-4" aria-hidden="true"/>{lang==='eu'?'Maratoia':'Maratón'}</button>}
          {activePlayGame&&!isMarathonActive&&<>
            <button type="button" onClick={()=>handleShareChallenge()} className="min-h-10 rounded-lg border border-[#D6DDE0] px-3 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"><Share2 className="w-4 h-4" aria-hidden="true"/>{challengeCopied?(lang==='eu'?'Kopiatuta':'Copiado'):(lang==='eu'?'Erronka':'Retar')}</button>
            {canPreview&&activePlayGame.gameType!=='hitz_korapiloak'&&<><button type="button" onClick={()=>{setShowPrintSheet(v=>!v);setMobileControlsOpen(false);}} className="min-h-10 rounded-lg border border-[#D6DDE0] px-3 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"><Printer className="w-4 h-4" aria-hidden="true"/>{showPrintSheet?(lang==='eu'?'Taulara':'Al tablero'):(lang==='eu'?'Paperean':'En papel')}</button>
            {canEdit&&<button type="button" onClick={()=>void handleDownloadPdf()} className="min-h-10 rounded-lg border border-[#D6DDE0] px-3 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"><Download className="w-4 h-4" aria-hidden="true"/>PDF</button>}</>}
          </>}
        </div>
      </section>}
      {/* Incoming Shareable Challenge Rival Banner */}
      {incomingChallenge && (
        <div
          role="status"
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} rounded-2xl border-2 border-[#1B2A32] bg-[#F3EEFF] px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-pop-in`}
        >
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#1B2A32]">
            <Target className="w-5 h-5 text-[#7C3AED] shrink-0" aria-hidden="true" />
            <span>
              {lang === 'eu'
                ? 'Lagun batek taula berbera jokatzeko erronka bota dizu!'
                : '¡Te han retado a resolver exactamente este mismo tablero!'}
              {incomingChallenge.challengerTimeSec ? (
                <strong className="ml-2 font-mono text-[#5B21B6]">
                  {lang === 'eu' ? 'Helburua:' : 'Marca a batir:'}{' '}
                  {formatElapsedTime(incomingChallenge.challengerTimeSec)}{incomingChallenge.gameType==='hitz_korapiloak'&&(lang==='eu'?` + ${incomingChallenge.challengerHints||0} laguntza = ${incomingChallenge.challengerTimeSec+(incomingChallenge.challengerHints||0)*30} puntu`:` + ${incomingChallenge.challengerHints||0} ayudas = ${incomingChallenge.challengerTimeSec+(incomingChallenge.challengerHints||0)*30} puntos`)}
                </strong>
              ) : null}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissChallenge}
            aria-label={lang === 'eu' ? 'Itxi' : 'Cerrar aviso'}
            className="text-xs font-bold text-[#5B21B6] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Itxi' : 'Ocultar'}
          </button>
        </div>
      )}

      {/* Express Marathon 3x Live Progress Strip OR Final Podium */}
      {marathonRun && !marathonRun.completed && (
        <div
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} rounded-2xl border-2 border-[#1B2A32] bg-[#FEF3C7] px-4 py-3 flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-[#1B2A32]">
              <Zap className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              {lang === 'eu' ? 'Maratoi Espresa 3×' : 'Maratón Exprés 3×'}
            </span>
            <div className="flex items-center gap-1.5">
              {marathonRun.rounds.map((r, idx) => {
                const done = idx < marathonRun.results.length;
                const current = idx === marathonRun.currentRoundIdx;
                const rMeta = getGameMeta(r.gameType);
                return (
                  <span
                    key={r.seed}
                    className={`px-2.5 py-1 rounded-lg border-2 text-[11px] font-extrabold ${
                      done
                        ? 'bg-[#15805E] text-white border-[#1B2A32]'
                        : current
                          ? 'bg-[#1B2A32] text-[#FDE68A] border-[#1B2A32]'
                          : 'bg-white/80 text-[#51646F] border-[#D9C7A3]'
                    }`}
                  >
                    {idx + 1}. {lang === 'eu' ? rMeta.name_eu : rMeta.name_es} {done ? '✓' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onExitMarathon}
            className="text-xs font-bold text-[#92400E] hover:underline cursor-pointer"
          >
            {lang === 'eu' ? 'Maratoia eten' : 'Pausar maratón'}
          </button>
        </div>
      )}

      {marathonRun?.completed && marathonRun.medalAwarded && (
        <div
          role="status"
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} tile-card bg-[#FEF3C7] p-6 flex flex-wrap items-center justify-between gap-4 animate-pop-in`}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#1B2A32] text-[#F2A922] border-2 border-[#1B2A32] flex items-center justify-center text-2xl shrink-0">
              {marathonRun.medalAwarded.medal === 'gold'
                ? '🥇'
                : marathonRun.medalAwarded.medal === 'silver'
                  ? '🥈'
                  : '🥉'}
            </div>
            <div>
              <p className="text-xs font-mono font-bold uppercase text-[#92400E]">
                {lang === 'eu' ? 'MARATOI ESPRESA OSATUTA (3/3)' : 'MARATÓN EXPRÉS COMPLETADO (3/3)'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1B2A32] break-words">
                {marathonRun.medalAwarded.medal === 'gold'
                  ? lang === 'eu'
                    ? 'Urrezko Domina!'
                    : '¡Medalla de Oro!'
                  : marathonRun.medalAwarded.medal === 'silver'
                    ? lang === 'eu'
                      ? 'Zilarrezko Domina!'
                      : '¡Medalla de Plata!'
                    : lang === 'eu'
                      ? 'Brontzezko Domina!'
                      : '¡Medalla de Bronce!'}
              </h2>
              <p className="text-sm font-bold text-[#51646F] tabular-nums">
                {formatElapsedTime(marathonRun.medalAwarded.totalElapsedSec)} · +
                {marathonRun.medalAwarded.bonusPoints} pts bonus
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarathonSummary}
              className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#1B2A32] text-white cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {marathonCopied
                ? lang === 'eu'
                  ? 'Kopiatuta! ✓'
                  : '¡Copiado! ✓'
                : lang === 'eu'
                  ? 'Maratoia partekatu'
                  : 'Copiar podio'}
            </button>
            <button
              type="button"
              onClick={onStartMarathon}
              className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#C83E2B] text-white cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'eu' ? 'Beste maratoi bat' : 'Nuevo Maratón 3×'}
            </button>
          </div>
        </div>
      )}

      {activePlayGame?.gameType==='hitz_korapiloak'&&<section lang={lang} className="max-w-5xl mx-auto rounded-xl bg-violet-50 px-3 py-2" aria-label={lang==='eu'?'Korapiloaren modalitateak':'Modalidades de Hitz Korapiloak'}><details key={activePlayGame.id}><summary className="text-sm font-semibold cursor-pointer">{lang==='eu'?'Modalitateak eta espezialitateak':'Modalidades y ámbitos'}</summary><div className="flex flex-wrap items-center gap-2 pt-2">
        <button type="button" className="korapilo-action" onClick={()=>launchQuickPractice('hitz_korapiloak',quickDifficulty,'all',4)}>{lang==='eu'?'Osasun korapiloa':'Tablero sanitario'}</button>
        <button type="button" className="korapilo-action" onClick={()=>launchQuickPractice('hitz_korapiloak',quickDifficulty,selectedThemeGroupId,4)}>{lang==='eu'?'Korapilo txikia':'Tablero pequeño'}</button>
        <button type="button" className="korapilo-action" onClick={()=>launchQuickPractice('hitz_korapiloak',quickDifficulty,selectedThemeGroupId,7)}>{lang==='eu'?'Korapilo handia':'Tablero grande'}</button>
        <StudyScopeSelect lang={lang} corpus={corpus} value={selectedThemeGroupId} onChange={id=>launchQuickPractice('hitz_korapiloak',quickDifficulty,id,activePlayGame.configSnapshot.wordCount)}/>
        <label className="text-xs font-semibold text-[#51646F]">{lang==='eu'?'Zailtasuna':'Dificultad'} <select className="studio-input px-2 py-2 text-sm text-[#1B2A32]" value={activePlayGame.difficulty} onChange={e=>launchQuickPractice('hitz_korapiloak',e.target.value as DifficultyLevel,selectedThemeGroupId,activePlayGame.configSnapshot.wordCount)}><option value="oinarrizkoa">{lang==='eu'?'Oinarrizkoa':'Fácil'}</option><option value="ertaina">{lang==='eu'?'Ertaina':'Media'}</option><option value="aurreratua">{lang==='eu'?'Aurreratua':'Avanzada'}</option></select></label>
      </div></details></section>}
      {errorMsg && (
        <div role="alert" className="p-4 bg-white border-2 border-[#B42318] rounded-xl text-sm text-[#B42318]">
          {errorMsg}
        </div>
      )}

      <div className="max-w-5xl mx-auto">
        {/* Active Tactile Game Arena */}
        <div className="w-full">
          {!activePlayGame || !activeMeta ? (
            <div className="tile-card p-5 sm:p-12 text-center space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
                {lang === 'eu' ? 'Prest jolasteko?' : '¿Listo para jugar?'}
              </h2>
              <p className="text-sm text-[#51646F] max-w-md mx-auto">
                {lang === 'eu'
                  ? 'Aukeratu landu nahi duzun jokoa.'
                  : 'Elige qué quieres practicar.'}
              </p>
              <button
                type="button"
                onClick={onOpenCatalog}
                className="tile-btn px-6 py-3 bg-[#0D7A82] text-white text-sm font-extrabold hover:bg-[#095C63] cursor-pointer"
              >
                {lang === 'eu' ? 'Joko guztiak' : 'Todos los juegos'}
              </button>
            </div>
          ) : canPreview && showPrintSheet && !['hitz_ezkutua','hitz_korapiloak'].includes(activePlayGame.gameType) ? (
            <div className="space-y-4">
              <div className="no-print tile-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#FBF7F0]">
                <span className="text-xs font-bold text-[#1B2A32]">
                  {lang === 'eu'
                    ? 'Ikaslearen fitxa inprimagarria (soluziorik gabe)'
                    : 'Ficha imprimible para papel (sin respuestas)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-[#1B2A32] text-white hover:bg-[#2C3F4A] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'eu' ? 'Inprimatu orain' : 'Imprimir ahora'}
                  </button>
                  {canEdit&&<button
                    type="button"
                    onClick={() => void handleDownloadPdf()}
                    className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF
                  </button>}
                  <button
                    type="button"
                    onClick={() => setShowPrintSheet(false)}
                    className="px-3 py-1.5 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'eu' ? 'Taulara itzuli' : 'Volver al tablero'}
                  </button>
                </div>
              </div>
              <PrintSheetPreview
                game={activePlayGame}
                settings={printSettings}
                teacher={false}
                lang={lang}
              />
            </div>
          ) : (
            <div className="tile-card responsive-board play-surface">
              <div className="play-game-content p-2 sm:p-3 space-y-3">
                {!phoneLayout&&!['hitz_korapiloak','hitz_ezkutua','kontsulta'].includes(activePlayGame.gameType)&&
                  <div className="play-goal">
                    <strong>{t.difficulty[activePlayGame.difficulty]}{activePlayGame.board.kind==='gurutzegrama'&&<span data-testid="crossword-active-count"> · {crosswordCount} {lang==='eu'?'hitz':'palabras'}</span>}</strong>
                    <span>{activePlayGame.board.kind==='gurutzegrama'
                      ? (lang==='eu'?'Horizontalak':'Horizontales')+' '+activePlayGame.board.entries.filter(e=>e.dir==='H').length+
                        ' · '+(lang==='eu'?'Bertikalak':'Verticales')+' '+activePlayGame.board.entries.filter(e=>e.dir==='V').length
                      : lang==='eu'?activeMeta.didacticGoal_eu:activeMeta.didacticGoal_es}</span>
                  </div>}
                <GameBoardInteractive
                  game={activePlayGame}
                  run={marathonRun??undefined}
                  lang={lang}
                  allowRevealSolutions={true}

                  streakDays={progress.streakDays}
                  discoveredWords={discoveredWords}
                  challengerTargetSec={incomingChallenge?.challengerTimeSec}
                  marathonNextLabel={marathonNextLabel}
                  onMarathonNext={marathonNextLabel ? onAdvanceMarathon : undefined}
                  onChallengeFriend={(m) => handleShareChallenge(m)}
                  challengeCopied={challengeCopied}
                  onToggleWordDifficult={onToggleWordDifficult}
                  onSolved={(metrics,played) => onGameSolved(played??activePlayGame, metrics)}
                  onPlayAnother={() => launchQuickPractice(activePlayGame.gameType)}
                  onPlayRandom={launchRandomGame}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
