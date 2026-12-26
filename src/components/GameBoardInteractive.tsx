import {readSave,savePoint} from '../storage/resume';
import {boardSlot,type BoardSave} from '../storage/boardSave';
import {VocabularyReview} from './VocabularyReview';
import {ConversationPractice,TurnTranslation} from './ConversationPractice';
import {healthCentre, areas, topics, topicOf, initialFilters, matchingCards, type Filters} from '../data/kontsultaFilters';
import { affectedCodes } from '../storage/reviewEvidence';
import { ActivityPager } from './ActivityPager';
import { usePhoneLayout, useKeyboardOpen } from '../utils/deviceLayout';
import { KorapiloBoard } from './KorapiloBoard';
import { DailyWordleBoard } from './DailyWordleBoard';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { wrapPanalLabel } from '../utils/printPresentation';
import {
  Check,
  Clock,
  Copy,
  Dice5,
  Download,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Languages,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Share2,
  Shuffle,
  SkipForward,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { ClueLang, GameInstance, GradeResult, UILang } from '../types/osasun';
import { validateCrosswordBoard } from '../engines/crosswordEngine';
import { assembleExpressionFragments } from '../engines/phase2Engines';
import { gradeGame, validateGame } from '../engines/registry';
import { normalizeAnswer, shortHash, shuffleDeterministic, createSeededRng } from '../engines/prng';
import { getGameMeta, UI_COPY } from '../i18n/translations';
import {
  buildShareSummary,
  formatElapsedTime,
} from '../storage/playerProgress';
import {
  clearGameDraft,
  gameDraftKey,
  loadGameDraft,
  saveGameDraft,
} from '../storage/gameDrafts';
import {
  applyConnectionsMistake,
  CONNECTIONS_MAX_MISTAKES,
  evaluateConnectionsGuess,
  findNextUnsolvedCrosswordId,
  findNextUnsolvedRoscoIndex,
  findSudokuConflicts,
  isSingleItemCorrect,
  getAnswerProgress,
  getCurrentVerifiedKeys,
  updateCrosswordAnswer,
  restorePhraseSelections,
  restoreMazeTrail,
} from '../utils/boardInteractions';
import { getClueParts } from '../utils/clueFormatter';
import { downloadVictoryCardPng } from '../utils/victoryCard';
import type { DiscoveredWordRecord } from '../storage/discoveredWords';
import {
  computeProgressiveHint,
} from '../utils/gameFeel';

function ClueText({
  raw,
  source,
  clueLang,
  lang,
  onHelpViewed,
  className = '',
}: {
  raw: string;
  source?: { clue: string; definition_eu?: string; translation_es?: string };
  clueLang: ClueLang;
  lang: UILang;
  onHelpViewed?: () => void;
  className?: string;
}) {
  const [showHelper, setShowHelper] = useState(false);
  const { main, helperEs } = useMemo(() => getClueParts(source || raw, clueLang), [raw, source, clueLang]);

  useEffect(() => {
    setShowHelper(false);
  }, [raw]);

  return (
    <div className="space-y-1.5">
      <p lang={clueLang === 'es' ? 'es' : 'eu'} className={className}>{main || (lang === 'eu' ? 'Euskarazko azalpena falta da.' : 'Falta la explicación en euskera.')}</p>
      {clueLang === 'bilingual' && helperEs && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!showHelper) onHelpViewed?.();
              setShowHelper((v) => !v);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#E2D9C8] bg-white/80 text-[11px] font-bold text-[#0D7A82] hover:border-[#0D7A82] cursor-pointer"
          >
            <Languages className="w-3 h-3" aria-hidden="true" />
            {showHelper
              ? lang === 'eu'
                ? 'Ezkutatu ES'
                : 'Ocultar ayuda'
              : lang === 'eu'
                ? 'Laguntza (ES)'
                : 'Ver traducción'}
          </button>
          {showHelper && (
            <span lang="es" className="text-xs font-semibold text-[#51646F] italic">
              {helperEs}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export interface SolvedMetrics {
  assistedCodes?: string[];
  hintsUsed: number;
  elapsedSec: number;
  maxCombo: number;
  blitzMode: boolean;
}

interface Props {
  game: GameInstance;
  lang: UILang;
  allowRevealSolutions?: boolean;
  streakDays?: number;
  challengerTargetSec?: number;
  marathonNextLabel?: string;
  run?:BoardSave['run'];
  onMarathonNext?: () => void;
  onChallengeFriend?: (metrics: { elapsedSec: number; hintsUsed: number }) => void;
  challengeCopied?: boolean;
  onSolved?: (metrics: SolvedMetrics, played?:GameInstance) => { pointsAwarded: number; isNewBestTime: boolean };
  onPlayAnother?: () => void;
  onPlayRandom?: () => void;
  discoveredWords?: DiscoveredWordRecord[];
  onToggleWordDifficult?: (code: string) => void;
}

const CONNECTION_BUCKET_STYLES: Record<
  'I' | 'II' | 'III' | 'IV',
  { banner: string; badge: string; label: string }
> = {
  I: {
    banner: 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32]',
    badge: 'bg-[#F2A922] text-[#1B2A32]',
    label: '#92400E',
  },
  II: {
    banner: 'bg-[#D1FAE5] border-[#059669] text-[#1B2A32]',
    badge: 'bg-[#15805E] text-white',
    label: '#065F46',
  },
  III: {
    banner: 'bg-[#DBEAFE] border-[#2563EB] text-[#1B2A32]',
    badge: 'bg-[#2563EB] text-white',
    label: '#1E40AF',
  },
  IV: {
    banner: 'bg-[#EDE9FE] border-[#7C3AED] text-[#1B2A32]',
    badge: 'bg-[#7C3AED] text-white',
    label: '#5B21B6',
  },
};

const SUDOKU_COLORS = [
  { bg: '#FEF3C7', border: '#D97706', text: '#92400E' },
  { bg: '#D1FAE5', border: '#059669', text: '#065F46' },
  { bg: '#DBEAFE', border: '#2563EB', text: '#1E40AF' },
  { bg: '#FCE7F3', border: '#DB2777', text: '#9D174D' },
];

const CONSTELLATION_COLORS = ['#F2A922', '#E85D4A', '#38BDF8', '#A78BFA'];

const CONFETTI_COLORS = ['#E85D4A', '#F2A922', '#15805E', '#2563EB', '#7C3AED', '#DB2777'];
const BLITZ_LIMIT_SEC = 180;

export function GameBoardInteractive(props: Props) {
  if(props.game.board.kind==='hitz_korapiloak'){
    if(!validateGame(props.game).valid)return <p role="alert">{props.lang==='eu'?'Korapiloaren datuak baliogabeak dira.':'Los datos del tablero no son válidos.'}</p>;
    return <KorapiloBoard lang={props.lang} game={props.game} onSolved={props.onSolved} onShare={props.onChallengeFriend} copied={props.challengeCopied}/>;
  }
  if(props.game.board.kind==='hitz_ezkutua'){
    if(!validateGame(props.game).valid)return <p role="alert">{props.lang==='eu'?'Gaurko hitzaren datuak baliogabeak dira.':'Los datos de la palabra diaria no son válidos.'}</p>;
    return <DailyWordleBoard key={props.game.board.playDate+'::'+props.game.board.word} board={props.game.board} lang={props.lang} onSolved={props.onSolved} onRefresh={props.onPlayAnother}/>;
  }
  return <StandardGameBoard key={props.game.id+'::'+props.game.seed} {...props}/>;
}
function StandardGameBoard({
  game:bank,
  run,
  lang,
  allowRevealSolutions = true,
  streakDays = 1,
  challengerTargetSec,
  marathonNextLabel,
  onMarathonNext,
  onChallengeFriend,
  challengeCopied = false,
  onSolved,
  onPlayAnother,
  onPlayRandom,
  discoveredWords = [],
  onToggleWordDifficult,
}: Props) {
  const slot=boardSlot(bank.gameType,run);
  const [resume]=useState(()=>{
    const saved=slot?readSave<BoardSave>(slot):undefined;
    return saved?.config?.seed===bank.seed?saved:undefined;
  });
  const [filters,setFilters]=useState(resume?.filters??initialFilters);
  const [filterAnswers,setFilterAnswers]=useState<Record<string,string>>(resume?.filterAnswers??{});
  const [batch,setBatch]=useState(resume?.batch??{seed:'',avoid:[] as string[]});
  const pool=bank.board.kind==='kontsulta'?bank.board.cards:undefined;
  const block=useMemo(()=>{
    if(!pool)return [];
    // The generator already shuffles the bank per game. Keep the chosen
    // five stable while answering, and prefer unseen scenarios on another run.
    const matches=matchingCards(pool,filters,filterAnswers);
    const shuffled=batch.seed?shuffleDeterministic(matches,createSeededRng(batch.seed)):matches;
    const seen=new Set(batch.avoid);
    const ordered=[...shuffled.filter(c=>!seen.has(c.scenarioCode)),...shuffled.filter(c=>seen.has(c.scenarioCode))];
    const unique=new Set<string>();
    const first=ordered.filter(c=>{
      if(unique.has(c.scenarioCode))return false;
      unique.add(c.scenarioCode);return true;
    });
    return [...first,...ordered.filter(c=>!first.includes(c))].slice(0,5);
  },[pool,filters,filterAnswers,batch]);
  const game=useMemo<GameInstance>(()=>{
    if(bank.board.kind!=='kontsulta'||!block.length)return bank;
    const codes=new Set(block.flatMap(c=>c.entryCodes));
    const clues=new Map(bank.clues.map(c=>[c.id,c]));
    const id=bank.id+'-'+shortHash(batch.seed+block.map(c=>c.id).join('|'));
    return {...bank,id,board:{...bank.board,cards:block},
      configSnapshot:{...bank.configSnapshot,wordCount:block.length},
      sourceTerms:bank.sourceTerms.filter(t=>codes.has(t.code)),
      clues:block.map((c,i)=>({...clues.get(c.id)!,label:String(i+1)})),
      solutions:Object.fromEntries(block.map(c=>[c.id,c.answer]))};
  },[bank,block,batch]);
  const { board } = game;
  const meta = getGameMeta(game.gameType);
  const t = UI_COPY[lang];

  const phone=usePhoneLayout();
  const keyboardOpen=useKeyboardOpen(phone);
  const [activeTaskId,setActiveTaskId]=useState(resume?.task??'');
  const taskIds=board.kind==='hitzkodea'?[...board.rows.map(r=>r.code),'TARGET']:board.kind==='kontsulta'?board.cards.map(c=>c.id):board.kind==='osasun_espedientea'?board.tasks.map(t=>t.id):[];
  const consultationSummary=board.kind==='kontsulta'&&activeTaskId==='__summary__';
  const activeTask=taskIds.includes(activeTaskId)?activeTaskId:taskIds[0];
  const hiddenTask=(id:string)=>phone&&!showSolutions&&id!==activeTask;

  // Core game state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [showSolutions, setShowSolutions] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [nudgedKeys, setNudgedKeys] = useState<Set<string>>(() => new Set());
  const [lastFeedback, setLastFeedback] = useState<{
    tone: 'good' | 'hint' | 'warn';
    text: string;
  } | null>(null);
  const [awardedPoints, setAwardedPoints] = useState<number>(0);
  const [isNewBestTime, setIsNewBestTime] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Addictive loop: timer, optional blitz mode, live combo streak, verified items, shake feedback
  const [elapsedSec, setElapsedSec] = useState(0);
  const [blitzMode, setBlitzMode] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [awardedCorrectKeys, setVerifiedCorrectKeys] = useState<Set<string>>(() => new Set());
  const verifiedCorrectKeys = useMemo(
    () => getCurrentVerifiedKeys(game, answers, awardedCorrectKeys),
    [game, answers, awardedCorrectKeys]
  );
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [floatingPts, setFloatingPts] = useState<{ id: number; text: string } | null>(null);

  // Per-mechanic interactive focus states
  const [activeCrosswordId, setActiveCrosswordId] = useState<string>('');
  const [activeCrosswordPos, setActiveCrosswordPos] = useState<number>(0);
  const [fitCrossword, setFitCrossword] = useState(true);
  const crosswordInputRef = useRef<HTMLInputElement | null>(null);
  const roscoInputRef = useRef<HTMLInputElement | null>(null);

  const [connSelection, setConnSelection] = useState<string[]>([]);
  const [connSolvedGroupIds, setConnSolvedGroupIds] = useState<string[]>([]);
  const [connTileOrder, setConnTileOrder] = useState<string[]>([]);
  const [connMistakesLeft, setConnMistakesLeft] = useState<number>(CONNECTIONS_MAX_MISTAKES);
  const [draftRestored, setDraftRestored] = useState(false);

  const [activeHexCode, setActiveHexCode] = useState<string>('');
  const [activeMetroCode, setActiveMetroCode] = useState<string>('');
  const [activeSudokuCell, setActiveSudokuCell] = useState<string>('');
  const [activePhraseId, setActivePhraseId] = useState<string>('');
  const [phraseBankSelections, setPhraseBankSelections] = useState<Record<string, string[]>>({});
  const [activeVerbPairId, setActiveVerbPairId] = useState<string>('');
  const [activeConstellationCluster, setActiveConstellationCluster] = useState<string>('');
  const [mazeTrailOrder, setMazeTrailOrder] = useState<string[]>([]);
  const [expandMaze, setExpandMaze] = useState(false);
  const [activeRoscoIdx, setActiveRoscoIdx] = useState<number>(0);
  const [roscoWrongLetters, setRoscoWrongLetters] = useState<Set<string>>(() => new Set());

  const assistance = useRef(new Set<string>());
  function markAssisted(key: string) {
    for (const code of affectedCodes(game, key)) assistance.current.add(code);
  }
  function countHelp(key: string) {
    markAssisted(key);
    setHintsUsed(n => n + 1);
  }
  const solvedLockRef = useRef(false);
  const [hydratedKey,setHydratedKey]=useState<string>();
  const draftKey = gameDraftKey(game);
  const clearDialog=useRef<HTMLDialogElement>(null);

  // Restore before paint. Until the board and answers belong to the same game,
  // never write the previous round into the newly opened draft.
  useLayoutEffect(() => {
    setHydratedKey(draftKey);
    solvedLockRef.current = false;
    const state=resume?.draft.gameId===draftKey&&!hydratedKey?resume:undefined;
    const savedDraft = state?.draft??loadGameDraft(draftKey);
    const between=Boolean(state?.run&&state.run.results.length>state.run.currentRoundIdx);
    solvedLockRef.current=between;

    assistance.current = new Set(Array.isArray(savedDraft?.assistedCodes) ? savedDraft.assistedCodes : []);
    if (savedDraft?.hintsUsed && !assistance.current.size) markAssisted('*');
    setAnswers(savedDraft?.answers || (board.kind==='kontsulta'&&filters.state?
      Object.fromEntries(board.cards.filter(c=>filterAnswers[c.id]).map(c=>[c.id,filterAnswers[c.id]])):{}));
    setGrade(between&&savedDraft?gradeGame(game,savedDraft.answers):null);
    setShowSolutions(state?.show??false);
    setHintsUsed(savedDraft?.hintsUsed || 0);
    setNudgedKeys(new Set(state?.nudges));
    setDraftRestored(Boolean(savedDraft));
    setLastFeedback(
      savedDraft
        ? {
            tone: 'hint',
            text:
              lang === 'eu'
                ? 'Aurreko saiakerako aurrerapena automatikoki berreskuratu da.'
                : 'Hemos recuperado automáticamente tu partida en curso.',
          }
        : null
    );
    setAwardedPoints(0);
    setIsNewBestTime(false);
    setCopiedShare(false);
    setElapsedSec(savedDraft?.elapsedSec || 0);
    setBlitzMode(Boolean(savedDraft?.blitzMode));
    const verified = savedDraft?.verifiedKeys ? getCurrentVerifiedKeys(game,savedDraft.answers,new Set(savedDraft.verifiedKeys)) : new Set<string>();
    setCombo(state?.combo??0);
    setMaxCombo(state?.best??0);
    setVerifiedCorrectKeys(verified);
    setShakeKey(null);
    setFloatingPts(null);

    if (board.kind === 'gurutzegrama' && board.entries.length) {
      const entry=board.entries.find(e=>e.id===savedDraft?.activeClue)??board.entries.find(e=>!verified.has(e.id));
      setActiveCrosswordId((entry??board.entries[0]).id);
      setActiveCrosswordPos(state?.position??0);
    }
    if (board.kind === 'hitz_multzoak') {
      setConnSelection([]);
      setConnSolvedGroupIds(savedDraft?.solvedConnGroupIds || []);
      setConnMistakesLeft(
        typeof savedDraft?.connMistakesLeft === 'number'
          ? savedDraft.connMistakesLeft
          : CONNECTIONS_MAX_MISTAKES
      );
      setConnTileOrder(board.tiles.map((x) => x.code));
    }
    if (board.kind === 'hexahitz' && board.petals.length) {
      setActiveHexCode(board.petals[0].code);
    }
    if (board.kind === 'osasunmetro') {
      const firstBlank = board.stations.find((s) => s.isBlank);
      setActiveMetroCode(firstBlank ? firstBlank.code : '');
    }
    if (board.kind === 'hitzsudokua') {
      const firstEmpty = board.cells.find((c) => !c.given);
      setActiveSudokuCell(firstEmpty ? `${firstEmpty.r},${firstEmpty.c}` : '');
    }
    if (board.kind === 'hitzeraikuntza' && board.expressions.length) {
      setActivePhraseId(board.expressions[0].id);
      setPhraseBankSelections(restorePhraseSelections(board, savedDraft?.answers || {}, savedDraft?.phraseBankSelections));
    }
    if (board.kind === 'aditz_zirkuitua' && board.pairs.length) {
      setActiveVerbPairId(board.pairs[0].id);
    }
    if (board.kind === 'hitzizarrak' && board.clusters.length) {
      setActiveConstellationCluster(board.clusters[0].id);
    }
    if (board.kind === 'hitzlabirintoa') {
      setMazeTrailOrder(restoreMazeTrail(board, savedDraft?.answers || {}, savedDraft?.mazeTrailOrder));
    }
    if (board.kind === 'osasun_roskoa') {
      const resumed=board.slots.findIndex(slot=>slot.letter===savedDraft?.activeClue&&!verified.has(slot.letter));
      setActiveRoscoIdx(resumed>=0?resumed:Math.max(0,board.slots.findIndex(slot=>!verified.has(slot.letter))));
      setRoscoWrongLetters(new Set(state?.wrong));
    }

  }, [game.id, game.seed, board, draftKey]);

  // Live stopwatch / blitz countdown timer (pauses cleanly upon 100% victory or out-of-lives)
  const isVictory = grade?.scorePct === 100;
  const victoryPanel=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    if(isVictory&&phone&&victoryPanel.current){
      victoryPanel.current.focus({preventScroll:true});
      victoryPanel.current.scrollIntoView?.({block:'start',behavior:'instant'});
    }
  },[isVictory,phone,consultationSummary]);
  const isConnGameOver =
    board.kind === 'hitz_multzoak' &&
    connMistakesLeft === 0 &&
    connSolvedGroupIds.length < board.groups.length;

  const currentSave=useRef<BoardSave|null>(null);
  const lastSnapshot=useRef('');
  // Keep the exact timer on edits and suspension without a network write every second.
  useLayoutEffect(()=>{
    const suspend=()=>{
      if(slot&&currentSave.current)savePoint(slot,currentSave.current);
    };
    const visibility=()=>{if(document.hidden)suspend();};
    window.addEventListener('pagehide',suspend,true);
    document.addEventListener('visibilitychange',visibility,true);
    return ()=>{
      window.removeEventListener('pagehide',suspend,true);
      document.removeEventListener('visibilitychange',visibility,true);
      suspend();currentSave.current=null;
    };
  },[slot]);
  useLayoutEffect(() => {
    if (hydratedKey!==draftKey) return;
    currentSave.current=null;
    if(isVictory&&!run){if(slot)savePoint(slot,null);return;}
    if(run?.completed)return;
    try { const draft={
      gameId: draftKey,
      answers,
      solvedConnGroupIds: board.kind === 'hitz_multzoak' ? connSolvedGroupIds : undefined,
      connMistakesLeft: board.kind === 'hitz_multzoak' ? connMistakesLeft : undefined,
      phraseBankSelections: board.kind === 'hitzeraikuntza' ? phraseBankSelections : undefined,
      mazeTrailOrder: board.kind === 'hitzlabirintoa' ? mazeTrailOrder : undefined,
      elapsedSec,
      hintsUsed,
      activeClue: board.kind==='osasun_roskoa'?board.slots[activeRoscoIdx]?.letter:
        board.kind==='gurutzegrama'?activeCrosswordId:undefined,
      verifiedKeys: [...verifiedCorrectKeys],
      blitzMode,
      assistedCodes: [...assistance.current],
      updatedAt: Date.now(),
    };
      if(!isVictory)saveGameDraft(draft);
      // The full consultation bank can contain thousands of entries. Rebuild it
      // from its seed; only keep the current five questions' answers and filters.
      if(slot){
        const compact={...draft,updatedAt:0};
        const snapshot={game:bank.gameType==='kontsulta'?undefined:bank,config:bank.configSnapshot,
          draft:compact,filters,filterAnswers,batch,task:activeTaskId,position:activeCrosswordPos,
          wrong:[...roscoWrongLetters],nudges:[...nudgedKeys],combo,best:maxCombo,show:showSolutions,run} satisfies BoardSave;
        currentSave.current=snapshot;
        const key=JSON.stringify({...snapshot,game:undefined,draft:{...compact,elapsedSec:Math.floor(elapsedSec/30)}});
        if(key!==lastSnapshot.current){
          lastSnapshot.current=key;
          savePoint(slot,snapshot);
        }
      }
      setStorageError(null);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'No se pudo guardar la partida en curso.');
    }
  }, [answers, grade, connSolvedGroupIds, connMistakesLeft, phraseBankSelections, mazeTrailOrder, hintsUsed, elapsedSec, draftKey, board, isVictory, verifiedCorrectKeys, blitzMode, hydratedKey, activeRoscoIdx, activeCrosswordId,activeCrosswordPos,slot,bank,filters,batch,filterAnswers,activeTaskId,roscoWrongLetters,nudgedKeys,combo,maxCombo,showSolutions,run]);

  useEffect(() => {
    if (board.kind === 'hitzeraikuntza') setPhraseBankSelections(previous => restorePhraseSelections(board, answers, previous));
    if (board.kind === 'hitzlabirintoa') setMazeTrailOrder(previous => restoreMazeTrail(board, answers, previous));
  }, [answers, board]);

  useEffect(() => {
    if (isVictory || isConnGameOver) return;
    // Pause untimed practice in background tabs. Timed rounds still use real time.
    let last=performance.now(), paused=document.hidden&&!blitzMode;
    const tick=()=>{
      const now=performance.now();
      if(paused)last=now;
      const seconds=Math.floor((now-last)/1000);
      if(seconds>0){
        last+=seconds*1000;
        setElapsedSec(prev=>prev+seconds);
      }
      paused=document.hidden&&!blitzMode;
    };
    const timer=window.setInterval(tick,1000);
    document.addEventListener('visibilitychange',tick);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange',tick);
    };
  }, [isVictory, isConnGameOver, game.id, game.seed, blitzMode]);

  const triggerShake = (key: string) => {
    setShakeKey(null);
    window.requestAnimationFrame(() => {
      setShakeKey(key);
      window.setTimeout(() => setShakeKey((cur) => (cur === key ? null : cur)), 360);
    });
  };

  const awardComboHit = (key: string, labelText?: string) => {
    // A previously rewarded item cannot be farmed by repeatedly selecting the same answer.
    if (awardedCorrectKeys.has(key)) return;
    setVerifiedCorrectKeys((prev) => {
      if (prev.has(key)) return prev;
      const nextSet = new Set(prev);
      nextSet.add(key);
      return nextSet;
    });
    setCombo((prev) => {
      const next = prev + 1;
      setMaxCombo((m) => Math.max(m, next));

      setFloatingPts({
        id: Date.now(),
        text: next >= 2 ? `+${15 + next * 5} · ×${next}` : labelText || '+15',
      });
      return next;
    });
  };

  const clearDraftSafely = () => {
    try { clearGameDraft(draftKey); }
    catch (error) { setStorageError(error instanceof Error ? error.message : 'No se pudo eliminar la partida en curso.'); }
  };

  const finalizeCheck = (nextAnswers: Record<string, string>) => {
    const result = gradeGame(game, nextAnswers);
    for (const [key, status] of Object.entries(result.itemResults)) {
      if (status === 'wrong') markAssisted(key);
    }
    setGrade(result);
    if (result.scorePct === 100) {
      clearDraftSafely();
      setDraftRestored(false);

      if (onSolved && !solvedLockRef.current) {
        solvedLockRef.current = true;
        const res = onSolved({
          assistedCodes: [...assistance.current],
          hintsUsed,
          elapsedSec,
          maxCombo: Math.max(maxCombo, combo),
          blitzMode: blitzMode && elapsedSec < BLITZ_LIMIT_SEC,
        }, game);
        if (res.pointsAwarded > 0) setAwardedPoints(res.pointsAwarded);
        setIsNewBestTime(res.isNewBestTime);
      }
    } else if (result.correct === 0) {
      setCombo(0);
    }
    return result;
  };

  const setField = (key: string, value: string) => {
    if(isVictory||showSolutions)return;
    setLastFeedback(null);
    const nextAnswers = board.kind === 'gurutzegrama'
      ? updateCrosswordAnswer(board, answers, key, value)
      : { ...answers, [key]: value };
    setAnswers(nextAnswers);
    if (grade) setGrade(null);

    // Auto-detect instant word lock-in for typing mechanics
    if (
      (board.kind === 'gurutzegrama' ||
        board.kind === 'hexahitz' ||
        board.kind === 'osasunmetro' ||
        board.kind === 'hitzkodea') &&
      !verifiedCorrectKeys.has(key) &&
      isSingleItemCorrect(game, key, value)
    ) {
      awardComboHit(key);
      // Check if whole board is now solved!
      const probe = gradeGame(game, nextAnswers);
      if (probe.scorePct === 100) {
        finalizeCheck(nextAnswers);
      }
    }
  };

  const handleCheck = () => {
    setLastFeedback(null);
    finalizeCheck(answers);
  };

  const activePreferredHintKey =
    board.kind === 'gurutzegrama'
      ? activeCrosswordId
      : board.kind === 'hexahitz'
        ? activeHexCode
        : board.kind === 'osasunmetro'
          ? activeMetroCode
          : board.kind === 'hitzsudokua'
            ? activeSudokuCell
            : board.kind === 'osasun_roskoa'
              ? board.slots[Math.min(activeRoscoIdx, Math.max(0, board.slots.length - 1))]?.letter
              : board.kind==='hitzeraikuntza'?activePhraseId:activeTask;

  const isNextHintFullReveal = Boolean(
    activePreferredHintKey && nudgedKeys.has(activePreferredHintKey)
  );

  const handleHint = () => {
    const result = computeProgressiveHint(game, answers, nudgedKeys, activePreferredHintKey);
    if (!result) {
      setLastFeedback({
        tone: 'good',
        text:
          lang === 'eu'
            ? 'Dena osatuta dago! Sakatu «Egiaztatu».'
            : '¡Ya está todo completo! Pulsa «Comprobar».',
      });
      return;
    }

    if(taskIds.includes(result.key))setActiveTaskId(result.key);
    if(board.kind==='hitzeraikuntza'&&board.expressions.some(e=>e.id===result.key))setActivePhraseId(result.key);

    // Every help request counts, including the first nudge.
    countHelp(result.key);

    if (result.level === 'nudge') {
      setNudgedKeys((prev) => new Set(prev).add(result.key));
      setLastFeedback({
        tone: 'hint',
        text: lang === 'eu' ? result.nudge_eu : result.nudge_es,
      });
      return;
    }

    const revealValue = result.value ?? '';
    const nextAnswers = board.kind === 'gurutzegrama'
      ? updateCrosswordAnswer(board, answers, result.key, revealValue)
      : { ...answers, [result.key]: revealValue };
    setAnswers(nextAnswers);
    setNudgedKeys((prev) => {
      const next = new Set(prev);
      next.delete(result.key);
      return next;
    });
    setCombo(0);
    setGrade(null);

    // Keep Connections solved group list synchronized when hints fill a group
    if (board.kind === 'hitz_multzoak') {
      const newlySolved: string[] = [...connSolvedGroupIds];
      for (const g of board.groups) {
        if (newlySolved.includes(g.id)) continue;
        const allMatch = g.terms.every((term) => nextAnswers[term.code] === g.patternMark);
        if (allMatch) newlySolved.push(g.id);
      }
      setConnSolvedGroupIds(newlySolved);
      setConnSelection((sel) => sel.filter((code) => code !== result.key));
    }

    if (board.kind === 'hitzlabirintoa' && !mazeTrailOrder.includes(result.key)) {
      setMazeTrailOrder((prev) => [...prev, result.key]);
    }

    setLastFeedback({
      tone: 'hint',
      text: lang === 'eu' ? result.nudge_eu : result.nudge_es,
    });
  };

  const handleClear = () => {
    clearDraftSafely();
    setDraftRestored(false);
    setAnswers({});
    if(board.kind==='kontsulta')setActiveTaskId('');
    setGrade(null);
    setShowSolutions(false);
    setNudgedKeys(new Set());
    setLastFeedback(null);
    setCombo(0);
    setVerifiedCorrectKeys(new Set());
    setConnSelection([]);
    setConnSolvedGroupIds([]);
    setConnMistakesLeft(CONNECTIONS_MAX_MISTAKES);
    setPhraseBankSelections({});
    setMazeTrailOrder([]);
    setRoscoWrongLetters(new Set());
  };

  const handleCopyShare = async () => {
    const summary = buildShareSummary({
      gameName: lang === 'eu' ? meta.name_eu : meta.name_es,
      scorePct: grade?.scorePct ?? 100,
      elapsedSec,
      hintsUsed,
      streakDays: Math.max(1, streakDays),
      comboMax: Math.max(maxCombo, combo),
      lang,
      isDaily: game.seed.startsWith('DAILY-'),
    });
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedShare(true);

      window.setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      setCopiedShare(false);
      setLastFeedback({ tone: 'warn', text: lang === 'eu' ? 'Ezin izan da emaitza kopiatu.' : 'No se pudo copiar el resultado.' });
    }
  };

  // Momentum bar ratio
  // One grade per answer change, shared by the selector, summary and current card.
  // Grading each card separately would scan the entire bank for every option.
  const consultationResults=useMemo(()=>game.gameType==='kontsulta'?gradeGame(game,answers).itemResults:{},[game,answers]);
  const progressRatio = useMemo(() => getAnswerProgress(game, answers), [game, answers]);

  // Crossword helpers
  const gameValidation = useMemo(() => validateGame(game), [game, board]);
  const crosswordCells = useMemo(() => {
    if (board.kind !== 'gurutzegrama') return null;
    try {
      return validateCrosswordBoard(board, game.clueLang);
    } catch {
      return null;
    }
  }, [board, game.clueLang]);

  const crosswordLetterMap = useMemo(() => {
    const map = new Map<string, string>();
    if (board.kind !== 'gurutzegrama') return map;
    // Draw inactive words first, active word last so edits are always visible
    const ordered = board.entries.slice().sort((a, b) =>
      a.id === activeCrosswordId ? 1 : b.id === activeCrosswordId ? -1 : 0
    );
    for (const w of ordered) {
      const raw = answers[w.id] || '';
      for (let i = 0; i < raw.length && i < w.word.length; i++) {
        const ch = raw[i];
        if (!ch || ch === ' ') continue;
        const r = w.r + (w.dir === 'V' ? i : 0);
        const c = w.c + (w.dir === 'H' ? i : 0);
        map.set(`${r},${c}`, normalizeAnswer(ch) || ch.toUpperCase());
      }
    }
    return map;
  }, [board, answers, activeCrosswordId]);

  const writeCrosswordCellLetter = (entryId: string, pos: number, letter: string) => {
    if (board.kind !== 'gurutzegrama'||isVictory||showSolutions) return;
    setLastFeedback(null);
    const entry = board.entries.find((e) => e.id === entryId);
    if (!entry) return;
    const nextAnswers = updateCrosswordAnswer(board, answers, entryId, letter, pos);

    setAnswers(nextAnswers);
    if (grade) setGrade(null);

    // Check if the edited word just completed cleanly
    const cleanWord = normalizeAnswer(nextAnswers[entry.id] || '');
    if (cleanWord === entry.word && !verifiedCorrectKeys.has(entry.id)) {
      awardComboHit(entry.id);
      const probe = gradeGame(game, nextAnswers);
      if (probe.scorePct === 100) {
        finalizeCheck(nextAnswers);
      }
    }
  };

  // Sudoku live conflict set
  const sudokuConflicts = useMemo(() => {
    if (board.kind !== 'hitzsudokua') return new Set<string>();
    return findSudokuConflicts(board, answers);
  }, [board, answers]);

  const statusBorder = (id: string) => {
    if (verifiedCorrectKeys.has(id)) return 'border-[#15805E] bg-[#E6F6F0]/70';
    if (!grade) return 'border-[#E2D9C8]';
    const st = grade.itemResults[id];
    if (st === 'correct') return 'border-[#15805E] bg-[#E6F6F0]/70';
    if (st === 'wrong') return 'border-[#E85D4A] bg-[#FDECE9]/80';
    return 'border-[#E2D9C8]';
  };

  const statusText = (id: string) => {
    if (verifiedCorrectKeys.has(id) || grade?.itemResults[id] === 'correct') {
      return (
        <span className="text-xs font-extrabold text-[#15805E]">
          {lang === 'eu' ? 'Bikain ✓' : '¡Exacto! ✓'}
        </span>
      );
    }
    if (grade?.itemResults[id] === 'wrong') {
      return (
        <span className="text-xs font-extrabold text-[#E85D4A]">
          {lang === 'eu' ? 'Berrikusi' : 'Revisa'}
        </span>
      );
    }
    return null;
  };

  const blitzRemaining = Math.max(0, BLITZ_LIMIT_SEC - elapsedSec);

  if (!gameValidation.valid) {
    return <p role="alert" className="rounded-xl border-2 border-[#B42318] bg-red-50 p-4 text-sm text-red-900">
      {lang === 'eu' ? 'Jokoaren datuak ez datoz bat. Sortu berriro jokoa jokatu aurretik.' : 'Los datos del juego no coinciden. Regenera la partida antes de jugar.'}
    </p>;
  }

  const controls=!isVictory&&(
          <div className="game-actions flex flex-wrap items-center gap-2" data-dock={phone?'bottom':'top'}>
            {(board.kind!=='kontsulta' || (!isVictory && board.cards.every(c=>consultationResults[c.id]==='correct'))) && <button
              type="button"
              data-action="check" disabled={showSolutions} onClick={handleCheck}
              className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold bg-[#15805E] text-white hover:bg-[#11694D] whitespace-nowrap cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              {t.common.checkAnswers}
            </button>}

            <button
              type="button"
              data-action="hint" disabled={showSolutions} onClick={handleHint}
              className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold bg-[#FEF3C7] text-[#1B2A32] hover:bg-[#FDE68A] whitespace-nowrap cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              {isNextHintFullReveal
                ? lang === 'eu'
                  ? 'Hitza erakutsi'
                  : 'Revelar palabra'
                : lang === 'eu'
                  ? 'Pista bat'
                  : 'Dame una pista'}
            </button>

            <details className="game-extra-actions" open={!phone}><summary aria-label={lang==='eu'?'Kontrol gehiago':'Más controles'}>•••</summary><div>
            <button
              type="button"
              data-action="clear"
              onClick={event=>{
                if(Object.values(answers).some(v=>v.trim()))clearDialog.current?.showModal();
                else handleClear();
                if(phone)event.currentTarget.closest('details')?.removeAttribute('open');}}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.common.clearAnswers}
            </button>

            {allowRevealSolutions && (
              <button
                type="button"
                onClick={event => {
                  if(phone)event.currentTarget.closest('details')?.removeAttribute('open');
                  if (!showSolutions) countHelp('*');
                  setShowSolutions((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#51646F] hover:text-[#1B2A32] hover:border-[#1B2A32] transition-colors whitespace-nowrap cursor-pointer"
              >
                {showSolutions ? (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {showSolutions ? t.common.hideSolutions : t.common.showSolutions}
              </button>
            )}
            </div></details>
            {phone&&grade&&grade.scorePct<100&&!lastFeedback&&<p role="status" className="dock-feedback">{grade.correct}/{grade.total} · {lang==='eu'?'Berrikusi markatutakoak':'Revisa las respuestas marcadas'}</p>}
            {lastFeedback&&<p role="status" className="dock-feedback text-xs font-semibold">{lastFeedback.text}</p>}
          </div>
  );

  return (
    <div className="responsive-board space-y-4 sm:space-y-5 [overflow-wrap:anywhere]" data-testid="interactive-game-board" data-game-kind={board.kind} data-victory={isVictory||undefined} data-mobile-keyboard={keyboardOpen||undefined}>
      <dialog ref={clearDialog} className="game-clear-dialog" aria-labelledby="clear-draft-title">
        <h2 id="clear-draft-title" className="font-bold">{lang==='eu'?'Erantzun guztiak ezabatu?':'¿Borrar todas las respuestas?'}</h2>
        <form method="dialog" className="flex flex-wrap gap-3 mt-4">
          <button type="submit" className="tile-btn min-h-11 px-4 font-bold">{lang==='eu'?'Utzi':'Cancelar'}</button>
          <button type="submit" className="tile-btn min-h-11 px-4 bg-[#B42318] text-white font-bold" onClick={handleClear}>{t.common.clearAnswers}</button>
        </form>
      </dialog>
      {storageError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900">{storageError}</p>}
      {/* ==================== PLAYFUL MATCH HUD & ACTION BAR ==================== */}
      <div className="game-match-hud space-y-2 border-b border-[#F1E8D8] pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Timer, Blitz Mode Toggle & Live Combo */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5 font-mono font-bold text-[#1B2A32] tabular-nums">
              <Clock
                className={`w-4 h-4 ${
                  blitzMode && blitzRemaining <= 20 ? 'text-[#E85D4A]' : 'text-[#0D7A82]'
                }`}
                aria-hidden="true"
              />
              <span>
                {formatElapsedTime(blitzMode&&blitzRemaining>0?blitzRemaining:elapsedSec)}
              </span>
            </div>

            <span aria-hidden="true" className="text-[#C8BDA9]">·</span>

            <button
              type="button"
              onClick={() => setBlitzMode(v=>!v)}
              disabled={isVictory||blitzRemaining===0||(!blitzMode&&(hintsUsed>0||Object.values(answers).some(v=>v.trim())))}
              aria-pressed={blitzMode&&blitzRemaining>0}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                blitzMode
                  ? 'bg-[#E85D4A] text-white border-[#1B2A32]'
                  : 'bg-[#FBF7F0] text-[#51646F] border-[#E2D9C8] hover:border-[#1B2A32] hover:text-[#1B2A32]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              {blitzRemaining===0
                ? (lang==='eu'?'Erlojupekoa amaituta':'Tiempo agotado')
                : blitzMode
                ? lang === 'eu'
                  ? 'Erlojupekoa ON (+40)'
                  : 'Contrarreloj ON (+40)'
                : lang === 'eu'
                  ? 'Erlojupekoa'
                  : 'Contrarreloj'}
            </button>

            {combo >= 2 && (
              <>
                <span aria-hidden="true" className="text-[#C8BDA9]">·</span>
                <span className="inline-flex items-center gap-1 font-display font-extrabold text-[#D97706] animate-pop-in tabular-nums">
                  <Flame className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                  {lang === 'eu' ? `Konboa ×${combo}` : `Combo ×${combo}`}
                </span>
              </>
            )}

            {floatingPts && (
              <span
                key={floatingPts.id}
                className="font-mono font-extrabold text-[#15805E] animate-float-pts pointer-events-none"
                aria-hidden="true"
              >
                {floatingPts.text}
              </span>
            )}
          </div>

          {!phone&&controls}
        </div>

        <details className="play-guide text-xs text-[#51646F]"><summary className="cursor-pointer">{lang==='eu'?'Nola jokatu':'Cómo jugar'}</summary><p className="pt-2 text-sm">{phone&&<strong className="block">{lang==='eu'?meta.didacticGoal_eu:meta.didacticGoal_es}</strong>}{lang === 'eu' ? game.instructions_eu : game.instructions_es}</p></details>

        {/* Live Momentum Bar */}
        <div className="play-meter flex items-center gap-3">
          <div className="flex-1 h-2.5 bg-[#F1E8D8] rounded-full overflow-hidden border border-[#E2D9C8]">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${grade ? grade.scorePct : progressRatio.pct}%`,
                backgroundColor: grade?.scorePct === 100 ? '#15805E' : meta.accentHex,
              }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-[#51646F] tabular-nums whitespace-nowrap">
            {grade
              ? `${grade.correct}/${grade.total} (${grade.scorePct}%)`
              : `${progressRatio.filled}/${progressRatio.total}`}
            {draftRestored && !grade && (
              <span className="ml-2 text-[#0D7A82]">
                · {lang === 'eu' ? 'Gordeta' : 'Guardado'}
              </span>
            )}
          </span>
        </div>

      </div>

      {/* ==================== VICTORY CELEBRATION CARD ==================== */}
      {grade && grade.scorePct === 100 && (board.kind!=='kontsulta'||consultationSummary) && (
        <div
          role="status" tabIndex={-1} ref={victoryPanel} data-testid="game-complete"
          className="relative overflow-hidden rounded-2xl border-2 border-[#1B2A32] bg-[#E6F6F0] p-5 sm:p-6"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <span
                key={i}
                className="confetti-piece absolute w-2.5 h-2.5 rounded-xs"
                style={{
                  left: `${4 + i * 5.3}%`,
                  top: `${(i % 3) * 6}px`,
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 6) * 80}ms`,
                }}
              />
            ))}
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-[#15805E] text-white border-2 border-[#1B2A32] flex items-center justify-center shrink-0 shadow-[0_3px_0_0_#1B2A32]">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-extrabold text-[#1B2A32]">
                  {lang === 'eu' ? 'Bikain! Dena asmatu duzu!' : '¡Pleno! ¡Lo has clavado!'}
                </h3>
                <p className="text-sm text-[#065F46] font-bold tabular-nums flex flex-wrap items-center gap-x-2">
                  <span>{grade.correct}/{grade.total} · 100%</span>
                  <span>·</span>
                  <span>{formatElapsedTime(elapsedSec)}</span>
                  {awardedPoints > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#15805E]">+{awardedPoints} pts</span>
                    </>
                  )}
                  {Math.max(maxCombo, combo) >= 2 && (
                    <>
                      <span>·</span>
                      <span>×{Math.max(maxCombo, combo)} combo</span>
                    </>
                  )}
                  {isNewBestTime && (
                    <>
                      <span>·</span>
                      <span className="text-[#D97706]">
                        {lang === 'eu' ? 'Errekor berria!' : '¡Nuevo récord!'}
                      </span>
                    </>
                  )}
                  {typeof challengerTargetSec === 'number' && challengerTargetSec > 0 && (
                    <>
                      <span>·</span>
                      <span
                        className={
                          elapsedSec <= challengerTargetSec ? 'text-[#15805E]' : 'text-[#E85D4A]'
                        }
                      >
                        {elapsedSec <= challengerTargetSec
                          ? lang === 'eu'
                            ? `Lagunaren marka (${formatElapsedTime(challengerTargetSec)}) gaindituta!`
                            : `¡Marca rival (${formatElapsedTime(challengerTargetSec)}) superada!`
                          : lang === 'eu'
                            ? `Lagunaren marka: ${formatElapsedTime(challengerTargetSec)}`
                            : `Marca rival: ${formatElapsedTime(challengerTargetSec)}`}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onMarathonNext && marathonNextLabel && (
                <button
                  type="button"
                  onClick={onMarathonNext}
                  className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-extrabold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  {marathonNextLabel}
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyShare}
                className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#1B2A32] text-white hover:bg-[#2C3F4A] cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedShare
                  ? lang === 'eu'
                    ? 'Kopiatuta! ✓'
                    : '¡Copiado! ✓'
                  : lang === 'eu'
                    ? 'Partekatu'
                    : 'Copiar resultado'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadVictoryCardPng({
                    gameName: lang === 'eu' ? meta.name_eu : meta.name_es,
                    accentHex: meta.accentHex,
                    scorePct: grade.scorePct,
                    elapsedSec,
                    hintsUsed,
                    pointsAwarded: awardedPoints,
                    streakDays,
                    maxCombo,
                    lang,
                    isNewBestTime,
                    beatRival:
                      typeof challengerTargetSec === 'number' &&
                      challengerTargetSec > 0 &&
                      elapsedSec <= challengerTargetSec,
                  })
                }
                className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'eu' ? 'Txartela PNG' : 'Tarjeta PNG'}
              </button>
              {onChallengeFriend && (
                <button
                  type="button"
                  onClick={() => onChallengeFriend({ elapsedSec, hintsUsed })}
                  className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#7C3AED] text-white hover:bg-[#6D28D9] cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {challengeCopied
                    ? lang === 'eu'
                      ? 'Esteka kopiatuta! ✓'
                      : '¡Enlace copiado! ✓'
                    : lang === 'eu'
                      ? 'Lagun bati erronka'
                      : 'Retar a un amigo'}
                </button>
              )}
              {onPlayAnother && !onMarathonNext && (
                <button
                  type="button"
                  onClick={onPlayAnother}
                  className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-white text-[#1B2A32] hover:bg-[#FBF7F0] cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {lang === 'eu' ? 'Beste partida bat' : 'Otra partida'}
                </button>
              )}
              {onPlayRandom && !onMarathonNext && (
                <button
                  type="button"
                  onClick={onPlayRandom}
                  className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] cursor-pointer whitespace-nowrap"
                >
                  <Dice5 className="w-3.5 h-3.5" aria-hidden="true" />
                  {lang === 'eu' ? 'Hurrengo ausazkoa' : 'Siguiente al azar'}
                </button>
              )}
            </div>
          </div>

          <VocabularyReview lang={lang} onFlag={onToggleWordDifficult} terms={game.sourceTerms.map(term=>{
            const word=discoveredWords.find(w=>w.code===term.code);
            return {code:term.code,eu:term.lemma_eu,es:term.meaning_es,flagged:word?.difficult,
              definition:word?.definition_eu||game.clues.find(c=>c.sourceCode===term.code)?.definition_eu,
              priority:assistance.current.has(term.code)};
          })}/>
        </div>
      )}

      {grade && grade.scorePct < 100 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FEF3C7]/75 border-2 border-[#F2A922] text-sm animate-pop-in"
        >
          <span className="font-bold text-[#1B2A32] tabular-nums">
            {grade.correct === 0
              ? lang === 'eu'
                ? `Oraindik ez dago zuzenik (0 / ${grade.total}) — probatu pista bat!`
                : `Aún sin aciertos (0 de ${grade.total}) — ¡prueba otra jugada o pide una pista!`
              : lang === 'eu'
                ? `Bide onean zoaz! ${grade.correct} / ${grade.total} zuzen (${grade.scorePct}%)`
                : `¡Vas muy bien! ${grade.correct} de ${grade.total} correctas (${grade.scorePct}%)`}
          </span>
          <span className="text-xs font-semibold text-[#51646F]">
            {lang === 'eu'
              ? 'Berrikusi markatutakoak edo erabili «Pista bat».'
              : 'Revisa las casillas marcadas o usa «Dame una pista».'}
          </span>
        </div>
      )}

      {/* ==================== 01. GURUTZEGRAMA (DIRECT CELL KEYBOARD PLAY) ==================== */}
      {board.kind === 'gurutzegrama' && crosswordCells && (() => {
        const activeEntry =
          board.entries.find((e) => e.id === activeCrosswordId) || board.entries[0];

        const handleCellKeyDown = (
          ev: React.KeyboardEvent<HTMLButtonElement>,
          r: number,
          c: number
        ) => {
          const cell = crosswordCells.get(`${r},${c}`);
          const focusedEntry = activeEntry && cell?.ids.includes(activeEntry.id)
            ? activeEntry : board.entries.find(entry=>cell?.ids.includes(entry.id));
          if (!focusedEntry) return;
          const posInActive = focusedEntry.dir === 'H' ? c - focusedEntry.c : r - focusedEntry.r;
          if (focusedEntry.id !== activeCrosswordId) {
            setActiveCrosswordId(focusedEntry.id);
            setActiveCrosswordPos(posInActive);
          }

          if (ev.key === ' ') {
            ev.preventDefault();
            const cellInfo = crosswordCells.get(`${r},${c}`);
            if (cellInfo && cellInfo.ids.length > 1) {
              const otherId =
                cellInfo.ids[0] === focusedEntry.id ? cellInfo.ids[1] : cellInfo.ids[0];
              const other = board.entries.find((e) => e.id === otherId);
              if (other) {
                setActiveCrosswordId(other.id);
                setActiveCrosswordPos(other.dir === 'H' ? c - other.c : r - other.r);
              }
            }
            return;
          }

          if (ev.key === 'Backspace' || ev.key === 'Delete') {
            ev.preventDefault();
            const currentLetter = crosswordLetterMap.get(`${r},${c}`);
            if (currentLetter) {
              writeCrosswordCellLetter(focusedEntry.id, posInActive, '');
            } else if (ev.key === 'Backspace' && posInActive > 0) {
              const prevPos = posInActive - 1;
              setActiveCrosswordPos(prevPos);
              writeCrosswordCellLetter(focusedEntry.id, prevPos, '');
              const nr = focusedEntry.r + (focusedEntry.dir === 'V' ? prevPos : 0);
              const nc = focusedEntry.c + (focusedEntry.dir === 'H' ? prevPos : 0);
              document.querySelector<HTMLButtonElement>(`[data-cw-cell="${nr},${nc}"]`)?.focus();
            }
            return;
          }

          if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
            ev.preventDefault();
            const dr = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
            const dc = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
            const nr = r + dr;
            const nc = c + dc;
            const neighbor = crosswordCells.get(`${nr},${nc}`);
            if (neighbor) {
              const preferDir = dc !== 0 ? 'H' : 'V';
              const targetEntry =
                board.entries.find((e) => neighbor.ids.includes(e.id) && e.dir === preferDir) ||
                board.entries.find((e) => neighbor.ids.includes(e.id));
              if (targetEntry) {
                setActiveCrosswordId(targetEntry.id);
                setActiveCrosswordPos(
                  targetEntry.dir === 'H' ? nc - targetEntry.c : nr - targetEntry.r
                );
                const btn = document.querySelector<HTMLButtonElement>(
                  `[data-cw-cell="${nr},${nc}"]`
                );
                btn?.focus();
              }
            }
            return;
          }

          if (/^[a-zA-ZñÑáéíóúÁÉÍÓÚüÜ]$/.test(ev.key)) {
            ev.preventDefault();
            const ch = normalizeAnswer(ev.key);
            if (!ch) return;
            writeCrosswordCellLetter(focusedEntry.id, posInActive, ch[0]);
            const nextPos = Math.min(focusedEntry.word.length - 1, posInActive + 1);
            setActiveCrosswordPos(nextPos);
            const nr = focusedEntry.r + (focusedEntry.dir === 'V' ? nextPos : 0);
            const nc = focusedEntry.c + (focusedEntry.dir === 'H' ? nextPos : 0);
            const btn = document.querySelector<HTMLButtonElement>(
              `[data-cw-cell="${nr},${nc}"]`
            );
            btn?.focus();
          }
        };

        return (
          <div className="crossword-workspace grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-7 min-w-0 space-y-2">
              {/* Spotlight Active Clue Bar right above the grid */}
              {activeEntry && (
                <div className="crossword-spotlight rounded-xl border-2 border-[#1B2A32] bg-[#FEF3C7] p-2 sm:p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="font-mono text-[#0D7A82] tabular-nums">
                      {activeEntry.number}.{' '}
                      {activeEntry.dir === 'H'
                        ? lang === 'eu'
                          ? 'Horizontala'
                          : 'Horizontal'
                        : lang === 'eu'
                          ? 'Bertikala'
                          : 'Vertical'}{' '}
                      · {activeEntry.word.length} {lang === 'eu' ? 'letra' : 'letras'}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {statusText(activeEntry.id)}
                      <span className="cw-entry-instruction text-xs font-medium text-[#51646F]">
                        {lang === 'eu'
                          ? 'Hautatu pista eta idatzi hitza'
                          : game.clueLang === 'eu'
                            ? 'Definiciones en euskera por criterio pedagógico'
                            : 'Selecciona la pista y escribe la palabra'}
                      </span>
                    </div>
                  </div>
                  <ClueText
                    raw={activeEntry.clue}
                    source={activeEntry}
                    clueLang={game.clueLang}
                    onHelpViewed={() => countHelp(activeEntry.id)}
                    lang={lang}
                    className="font-display text-base font-bold text-[#1B2A32] leading-snug"
                  />
                  <div className="flex items-center gap-2">
                    <label htmlFor="crossword-active-input" className="sr-only">
                      {lang === 'eu' ? 'Erantzuna idatzi' : 'Escribir respuesta'}
                    </label>
                    <input
                      ref={crosswordInputRef}
                      id="crossword-active-input"
                      type="text" inputMode="text" enterKeyHint="next" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                      readOnly={isVictory||showSolutions}
                      value={showSolutions?activeEntry.word:answers[activeEntry.id] || ''}
                      onChange={(e) => setField(activeEntry.id, e.target.value)}
                      onSelect={(e) => {
                        const pos = e.currentTarget.selectionStart;
                        if (typeof pos === 'number') {
                          setActiveCrosswordPos(Math.min(activeEntry.word.length - 1, Math.max(0, pos)));
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const nextId = findNextUnsolvedCrosswordId(
                            board.entries,
                            activeEntry.id,
                            verifiedCorrectKeys
                          );

                          setActiveCrosswordId(nextId);
                          setActiveCrosswordPos(0);
                          return;
                        }
                        if (/^[a-zA-ZñÑáéíóúÁÉÍÓÚüÜ]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
                          const inputEl = e.currentTarget;
                          const val = inputEl.value || '';
                          const start = inputEl.selectionStart ?? val.length;
                          const end = inputEl.selectionEnd ?? start;
                          if (val.length >= activeEntry.word.length && start === end && start < activeEntry.word.length) {
                            e.preventDefault();
                            const ch = normalizeAnswer(e.key);
                            if (!ch) return;
                            writeCrosswordCellLetter(activeEntry.id, start, ch[0]);
                            const nextPos = Math.min(activeEntry.word.length - 1, start + 1);
                            setActiveCrosswordPos(nextPos);
                            window.requestAnimationFrame(() => {
                              inputEl.setSelectionRange(nextPos, Math.min(activeEntry.word.length, nextPos + 1));
                            });
                          }
                        }
                      }}
                      maxLength={activeEntry.word.length}
                      placeholder={
                        lang === 'eu'
                          ? `${activeEntry.word.length} letra`
                          : `${activeEntry.word.length} letras`
                      }
                      className={`studio-input min-w-0 flex-1 px-3.5 py-2 font-mono uppercase tracking-[0.2em] text-sm font-bold ${statusBorder(
                        activeEntry.id
                      )}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = findNextUnsolvedCrosswordId(
                          board.entries,
                          activeEntry.id,
                          verifiedCorrectKeys
                        );

                        setActiveCrosswordId(nextId);
                        setActiveCrosswordPos(0);
                        crosswordInputRef.current?.focus();
                      }}
                      className="tile-btn shrink-0 px-2 sm:px-3.5 py-2 bg-white text-[#1B2A32] text-xs font-extrabold hover:bg-[#FBF7F0] cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'eu' ? 'Hurrengoa →' : 'Siguiente →'}
                    </button>
                  </div>
                </div>
              )}

              {/* Tactile Crossword Grid */}
              <div className="cw-scale flex flex-wrap gap-2 text-xs">
                <button type="button" aria-pressed={fitCrossword} onClick={() => setFitCrossword(true)} className="studio-input touch-target px-3 py-2">{lang === 'eu' ? 'Taula osoa' : 'Tablero completo'}</button>
                <button type="button" aria-pressed={!fitCrossword} onClick={() => setFitCrossword(false)} className="studio-input touch-target px-3 py-2">{lang === 'eu' ? 'Handitu taula' : 'Ampliar tablero'}</button>
              </div>
              <div data-testid="crossword-viewport" role="region" tabIndex={0} aria-label={lang==='eu'?'Gurutzegramaren taula':'Tablero del crucigrama'} className="board-scroll-region bg-[#FBF7F0] border-2 border-[#1B2A32] rounded-2xl p-1.5 sm:p-5" style={{ containerType: 'inline-size' }}>
              {!fitCrossword && <p className="text-xs mb-3 text-[#51646F]">{lang === 'eu' ? 'Mugitu taula alboetara lauki guztiak ikusteko.' : 'Desliza el tablero para ver todas las casillas.'}</p>}
                <div
                  data-testid="crossword-grid" className="grid mx-auto"
                  style={{
                    gridTemplateColumns: fitCrossword ? `repeat(${board.grid_cols}, minmax(0, 1fr))` : `repeat(${board.grid_cols}, 44px)`,
                    width: fitCrossword ? '100%' : 'max-content', maxWidth: fitCrossword ? `max(${board.grid_cols*20}px, min(${board.grid_cols*44}px, calc((100dvh - ${phone?485:350}px) * ${board.grid_cols/board.grid_rows})))` : undefined, gap: fitCrossword ? 2 : 4,
                  }}
                >
                  {Array.from({ length: board.grid_rows }, (_, r) =>
                    Array.from({ length: board.grid_cols }, (_, c) => {
                      const key = `${r},${c}`;
                      const cell = crosswordCells.get(key);
                      if (!cell) {
                        return (
                          <div
                            key={key}
                            className="w-full aspect-square"
                            aria-hidden="true"
                          />
                        );
                      }
                      const inActive =
                        activeEntry &&
                        ((activeEntry.dir === 'H' &&
                          r === activeEntry.r &&
                          c >= activeEntry.c &&
                          c < activeEntry.c + activeEntry.word.length) ||
                          (activeEntry.dir === 'V' &&
                            c === activeEntry.c &&
                            r >= activeEntry.r &&
                            r < activeEntry.r + activeEntry.word.length));

                      const isCursorCell =
                        inActive &&
                        activeEntry &&
                        (activeEntry.dir === 'H'
                          ? c === activeEntry.c + activeCrosswordPos
                          : r === activeEntry.r + activeCrosswordPos);

                      const cellSolved = cell.ids.some((id) => verifiedCorrectKeys.has(id));
                      const letter = showSolutions
                        ? cell.letter
                        : crosswordLetterMap.get(key) || '';

                      return (
                        <button
                          key={key}
                          type="button"
                          data-cw-cell={key}
                          tabIndex={isCursorCell ? 0 : -1}
                          onKeyDown={(ev) => handleCellKeyDown(ev, r, c)}
                          onClick={() => {

                            let nextEntryId = cell.ids[0];
                            if (cell.ids.length > 1 && cell.ids.includes(activeCrosswordId)) {
                              // Clicking current cell flips direction
                              if (isCursorCell) {
                                nextEntryId =
                                  cell.ids[0] === activeCrosswordId ? cell.ids[1] : cell.ids[0];
                              } else {
                                nextEntryId = activeCrosswordId;
                              }
                            }
                            const nextEntry = board.entries.find((e) => e.id === nextEntryId);
                            setActiveCrosswordId(nextEntryId);
                            const nextPos = nextEntry
                              ? nextEntry.dir === 'H' ? c - nextEntry.c : r - nextEntry.r
                              : 0;
                            if (nextEntry) {
                              setActiveCrosswordPos(nextPos);
                            }
                            if (window.matchMedia('(pointer: coarse)').matches) {
                              const inputEl = crosswordInputRef.current;
                              if (inputEl) {
                                inputEl.focus();
                                window.requestAnimationFrame(() => {
                                  const len = inputEl.value.length;
                                  const start = Math.min(nextPos, len);
                                  inputEl.setSelectionRange(start, Math.min(start + 1, len));
                                });
                              }
                            }
                          }}
                          aria-label={`${lang==='eu'?'Laukia':'Casilla'} ${r + 1},${c + 1}${cell.number ? ` (${cell.number})` : ''}${letter ? ` · ${letter}` : ''}`}
                          data-cw-active={inActive ? "true" : undefined}
                          style={{ fontSize: fitCrossword ? `clamp(6px, ${60 / board.grid_cols}cqw, 16px)` : 16 }}
                          className={`relative w-full aspect-square min-w-0 rounded-sm sm:rounded-md border-2 flex items-center justify-center font-mono text-sm sm:text-base font-extrabold transition-all cursor-pointer focus:outline-none ${
                            isCursorCell
                              ? 'bg-[#F2A922] border-[#1B2A32] text-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] -translate-y-0.5'
                              : cellSolved
                                ? 'bg-[#D1FAE5] border-[#15805E] text-[#065F46] shadow-[0_2px_0_0_#15805E]'
                                : inActive
                                  ? 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32] shadow-[0_2px_0_0_#D97706]'
                                  : showSolutions
                                    ? 'bg-[#E6F6F0] border-[#15805E] text-[#15805E]'
                                    : letter
                                      ? 'bg-white border-[#0D7A82] text-[#0D7A82] shadow-[0_2px_0_0_#0D7A82]'
                                      : 'bg-white border-[#1B2A32] text-[#1B2A32] shadow-[0_2px_0_0_#1B2A32] hover:bg-[#FFFDF8]'
                          }`}
                        >
                          {cell.number && (
                            <span style={{ fontSize: fitCrossword ? `clamp(4px, ${27 / board.grid_cols}cqw, 9px)` : 9 }} className="absolute top-0 left-0.5 leading-none font-sans font-extrabold text-[#51646F]">
                              {cell.number}
                            </span>
                          )}
                          <span>{letter}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Tactile Clue Deck */}
            <details open={!phone||showSolutions} className="crossword-clue-deck lg:col-span-5 min-w-0 space-y-3 studio-panel p-3">
              <summary>{lang==='eu'?'Pista guztiak':'Todas las pistas'} · {board.entries.length}</summary>
              {(['H', 'V'] as const).map((dir) => {
                const list = board.entries
                  .filter((e) => e.dir === dir)
                  .sort((a, b) => a.number - b.number);
                return (
                  <div key={dir} className="space-y-2">
                    <h4 className="font-display text-base font-extrabold text-[#0D7A82] border-b-2 border-[#F1E8D8] pb-1.5">
                      {dir === 'H'
                        ? lang === 'eu'
                          ? 'Horizontalak →'
                          : 'Horizontales →'
                        : lang === 'eu'
                          ? 'Bertikalak ↓'
                          : 'Verticales ↓'}
                    </h4>
                    <ul className="space-y-1.5">
                      {list.map((w) => {
                        const isSel = w.id === activeCrosswordId;
                        const isDone = verifiedCorrectKeys.has(w.id);
                        return (
                          <li key={w.id}>
                            <button
                              type="button"
                              onClick={() => {

                                setActiveCrosswordId(w.id);
                                setActiveCrosswordPos(0);
                                if(phone){
                                  crosswordInputRef.current?.scrollIntoView?.({block:'center'});
                                  crosswordInputRef.current?.focus({preventScroll:true});
                                }else if(window.matchMedia('(pointer: coarse)').matches)crosswordInputRef.current?.focus();
                              }}
                              className={`touch-target w-full text-left px-3 py-2 rounded-xl text-sm transition-all cursor-pointer border-2 ${
                                isDone
                                  ? 'bg-[#E6F6F0] border-[#15805E]/50 text-[#065F46]'
                                  : isSel
                                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32] font-semibold'
                                    : 'border-transparent hover:bg-[#FBF7F0] text-[#1B2A32]'
                              }`}
                            >
                              <span className="font-mono font-extrabold text-[#0D7A82] mr-2 tabular-nums">
                                {w.number}.
                              </span>
                              <span className={isDone ? 'line-through opacity-80' : ''}>
                                {getClueParts(w, game.clueLang).main}
                              </span>
                              <span className="text-xs text-[#51646F] ml-1.5 tabular-nums">
                                ({w.word.length})
                              </span>
                              {(showSolutions || isDone) && (
                                <span className="ml-2 font-mono text-xs font-extrabold text-[#15805E]">
                                  · {w.word}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </details>
          </div>
        );
      })()}

      {/* ==================== 02. HITZ MULTZOAK (NYT CONNECTIONS-STYLE PLAY) ==================== */}
      {board.kind === 'hitz_multzoak' && (() => {
        const solvedGroups = board.groups.filter((g) => connSolvedGroupIds.includes(g.id));
        const solvedTileCodes = new Set(solvedGroups.flatMap((g) => g.terms.map((x) => x.code)));
        const orderedTiles = (connTileOrder.length ? connTileOrder : board.tiles.map((x) => x.code))
          .map((code) => board.tiles.find((x) => x.code === code))
          .filter((x): x is NonNullable<typeof x> => Boolean(x) && !solvedTileCodes.has(x!.code));

        const toggleTile = (code: string) => {

          setConnSelection((prev) => {
            if (prev.includes(code)) return prev.filter((c) => c !== code);
            if (prev.length >= 4) return prev;
            return [...prev, code];
          });
        };

        const submitFour = () => {
          if (connSelection.length !== 4 || isConnGameOver) return;
          const res = evaluateConnectionsGuess(board, connSelection);
          if (res.matchedGroup) {
            const g = res.matchedGroup;
            const nextAnswers = { ...answers };
            g.terms.forEach((term) => {
              nextAnswers[term.code] = g.patternMark;
            });
            setAnswers(nextAnswers);
            const nextSolved = [...connSolvedGroupIds, g.id];
            setConnSolvedGroupIds(nextSolved);
            setConnSelection([]);

            awardComboHit(g.id, `+30`);
            setLastFeedback({
              tone: 'good',
              text:
                lang === 'eu'
                  ? `Bikain! «${g.title_eu}» taldea osatuta!`
                  : `¡Genial! Familia «${g.title_es}» desbloqueada.`,
            });
            if (nextSolved.length === board.groups.length) {
              finalizeCheck(nextAnswers);
            }
          } else {

            setCombo(0);
            triggerShake('conn-grid');
            const { nextMistakesLeft, outOfLives } = applyConnectionsMistake(connMistakesLeft);
            connSelection.forEach(markAssisted);
            setConnMistakesLeft(nextMistakesLeft);
            if (outOfLives) {
              setConnSelection([]);
              setLastFeedback({
                tone: 'warn',
                text:
                  lang === 'eu'
                    ? 'Saiakera guztiak agortu dira! Hemen dituzu gainerako familiak.'
                    : '¡Sin intentos! Aquí tienes las familias ocultas de este tablero.',
              });
            } else {
              setLastFeedback({
                tone: 'warn',
                text: res.oneAway
                  ? lang === 'eu'
                    ? `Ia-ia! 4tik 3 talde berekoak dira (${nextMistakesLeft} saiakera ${nextMistakesLeft === 1 ? 'geratzen da' : 'geratzen dira'}).`
                    : `¡Casi! 3 de las 4 son de la misma familia (te quedan ${nextMistakesLeft} intentos).`
                  : lang === 'eu'
                    ? `Ez dator bat — ${nextMistakesLeft} saiakera ${nextMistakesLeft === 1 ? 'geratzen da' : 'geratzen dira'}.`
                    : `Esas 4 fichas no forman familia — te quedan ${nextMistakesLeft} intentos.`,
              });
            }
          }
        };

        const shuffleRemaining = () => {

          setConnTileOrder((prev) => {
            const copy = prev.slice();
            for (let i = copy.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
          });
        };

        const unsolvedGroups = board.groups.filter((g) => !connSolvedGroupIds.includes(g.id));

        return (
          <div className="connections-workspace space-y-3">
            {/* Solved Group Banners Snapped to Top */}
            {solvedGroups.length > 0 && (
              <div className="solved-bands space-y-2">
                {solvedGroups.map((g) => {
                  const st = CONNECTION_BUCKET_STYLES[g.patternMark];
                  return (
                    <div
                      key={g.id}
                      className={`p-3.5 rounded-2xl border-2 text-center space-y-0.5 animate-pop-in shadow-[0_3px_0_0_#1B2A32] ${st.banner}`}
                    >
                      <div
                        className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wide"
                        style={{ color: st.label }}
                      >
                        {g.patternMark} · {lang === 'eu' ? g.title_eu : g.title_es}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#1B2A32]">
                        {g.terms.map((x) => x.lemma_eu.toUpperCase()).join(' · ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Out-of-lives reveal & instant retry card */}
            {isConnGameOver ? (
              <div className="space-y-3 animate-pop-in">
                <div className="rounded-2xl border-2 border-[#1B2A32] bg-[#FFF0EE] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#B42318]">
                      {lang === 'eu'
                        ? 'Saiakera guztiak agortu dira'
                        : '¡Se acabaron los 4 intentos!'}
                    </h3>
                    <p className="text-xs font-semibold text-[#51646F]">
                      {lang === 'eu'
                        ? 'Ikusi gainerako familiak edo saiatu berriro taula berarekin.'
                        : 'Descubre las familias restantes o vuelve a intentarlo desde cero.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClear}
                      className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 bg-[#F2A922] text-[#1B2A32] text-xs font-extrabold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'eu' ? 'Taula bera berriro' : 'Reintentar tablero'}
                    </button>
                    {onPlayAnother && (
                      <button
                        type="button"
                        onClick={onPlayAnother}
                        className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 bg-[#E85D4A] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        {lang === 'eu' ? 'Beste partida bat' : 'Otra partida'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {unsolvedGroups.map((g) => {
                    const st = CONNECTION_BUCKET_STYLES[g.patternMark];
                    return (
                      <div
                        key={g.id}
                        className={`p-3.5 rounded-2xl border-2 text-center space-y-0.5 opacity-95 ${st.banner}`}
                      >
                        <div
                          className="font-display text-sm font-extrabold uppercase tracking-wide"
                          style={{ color: st.label }}
                        >
                          {g.patternMark} · {lang === 'eu' ? g.title_eu : g.title_es}
                        </div>
                        <div className="text-xs font-bold text-[#1B2A32]">
                          {g.terms.map((x) => `${x.lemma_eu.toUpperCase()} (${x.meaning_es})`).join(' · ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              orderedTiles.length > 0 && (
                <>
                  <div
                    className={`connections-grid grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 ${
                      shakeKey === 'conn-grid' ? 'animate-shake' : ''
                    }`}
                  >
                    {orderedTiles.map((tile) => {
                      const isPicked = connSelection.includes(tile.code);
                      const trueGroup = board.groups.find((g) => g.id === tile.groupId);
                      return (
                        <button
                          key={tile.code}
                          type="button"
                          onClick={() => toggleTile(tile.code)}
                          aria-pressed={isPicked}
                          className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer min-h-[66px] flex flex-col items-center justify-center gap-1 ${
                            isPicked
                              ? 'bg-[#1B2A32] text-white border-[#1B2A32] -translate-y-1 shadow-[0_5px_0_0_#E85D4A]'
                              : 'bg-white text-[#1B2A32] border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] hover:bg-[#FEF3C7]/60'
                          }`}
                        >
                          <span className="font-display min-w-0 max-w-full break-words font-extrabold text-sm sm:text-base uppercase tracking-wide leading-tight">
                            {tile.label}
                          </span>
                          {showSolutions && trueGroup && (
                            <span className="text-[11px] font-mono font-bold opacity-80">
                              [{trueGroup.patternMark}]
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tactile Connections Action Dock with 4-Life Heart Meter */}
                  <div className="connections-dock flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FBF7F0] border-2 border-[#E2D9C8] text-xs font-bold text-[#1B2A32]"
                        aria-label={
                          lang === 'eu'
                            ? `${connMistakesLeft} saiakera geratzen dira`
                            : `${connMistakesLeft} intentos restantes`
                        }
                      >
                        <span className="text-[#51646F]">
                          {lang === 'eu' ? 'Saiakerak:' : 'Intentos:'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {Array.from({ length: CONNECTIONS_MAX_MISTAKES }, (_, idx) => {
                            const alive = idx < connMistakesLeft;
                            return (
                              <Heart
                                key={idx}
                                className={`w-3.5 h-3.5 transition-all ${
                                  alive
                                    ? 'text-[#E85D4A] fill-[#E85D4A] scale-100'
                                    : 'text-[#D6CCBA] scale-90'
                                }`}
                                aria-hidden="true"
                              />
                            );
                          })}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={shuffleRemaining}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                        {lang === 'eu' ? 'Nahastu' : 'Mezclar'}
                      </button>
                      <button
                        type="button"
                        disabled={connSelection.length === 0}
                        onClick={() => setConnSelection([])}
                        className="px-3 py-2 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#51646F] hover:border-[#1B2A32] disabled:opacity-40 cursor-pointer"
                      >
                        {lang === 'eu' ? 'Garbitu' : 'Deseleccionar'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={connSelection.length !== 4}
                      onClick={submitFour}
                      className={`tile-btn px-5 py-2.5 text-sm font-extrabold whitespace-nowrap cursor-pointer ${
                        connSelection.length === 4
                          ? 'bg-[#E85D4A] text-white hover:bg-[#D64B38]'
                          : 'bg-[#F1E8D8] text-[#51646F] opacity-65 cursor-not-allowed'
                      }`}
                    >
                      {lang === 'eu'
                        ? `Taldea probatu (${connSelection.length}/4)`
                        : `¡Probar grupo! (${connSelection.length}/4)`}
                    </button>
                  </div>
                </>
              )
            )}

            {showSolutions && !isConnGameOver && solvedGroups.length < board.groups.length && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {board.groups.map((g) => {
                  const st = CONNECTION_BUCKET_STYLES[g.patternMark];
                  return (
                    <div key={g.id} className={`p-4 rounded-xl border-2 ${st.banner}`}>
                      <div className="text-xs font-mono font-bold" style={{ color: st.label }}>
                        {g.patternMark} · {lang === 'eu' ? g.title_eu : g.title_es}
                      </div>
                      <div className="text-sm font-semibold text-[#1B2A32] mt-1">
                        {g.terms.map((x) => `${x.lemma_eu} (${x.meaning_es})`).join(' · ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ==================== 03. HEXAHITZ (CLICKABLE SVG HONEYCOMB) ==================== */}
      {board.kind === 'hexahitz' && (() => {
        const activePetal =
          board.petals.find((p) => p.code === activeHexCode) || board.petals[0];

        const advanceToNextHex = () => {
          const idx = board.petals.findIndex((p) => p.code === activePetal.code);
          for (let off = 1; off <= board.petals.length; off++) {
            const cand = board.petals[(idx + off) % board.petals.length];
            if (!verifiedCorrectKeys.has(cand.code)) {
              setActiveHexCode(cand.code);
              return;
            }
          }
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-5 rounded-2xl border-2 border-[#1B2A32] bg-[#FEF3C7]/40 p-5 flex flex-col items-center">
              <svg viewBox="0 0 320 320" className="w-full max-w-[320px]" role="group" aria-label="Hexahitz">
                {/* Central golden core hexagon */}
                <polygon
                  points="160,116 198,138 198,182 160,204 122,182 122,138"
                  fill="#F2A922"
                  stroke="#1B2A32"
                  strokeWidth="3"
                />
                <text
                  x="160"
                  textAnchor="middle"
                  className="fill-[#1B2A32] font-extrabold text-[8px]"
                >
                  <title>{lang === 'eu' ? board.centerLabel_eu : board.centerLabel_es}</title>
                  {wrapPanalLabel(lang === 'eu' ? board.centerLabel_eu : board.centerLabel_es).map((line, index, lines) => (
                    <tspan key={index} x="160" y={163 + (index - (lines.length - 1) / 2) * 10}>{line}</tspan>
                  ))}
                </text>

                {board.petals.map((p, idx) => {
                  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / board.petals.length;
                  const cx = 160 + 98 * Math.cos(angle);
                  const cy = 160 + 98 * Math.sin(angle);
                  const pts = Array.from({ length: 6 }, (_, i) => {
                    const a = (i * Math.PI) / 3;
                    return `${cx + 43 * Math.cos(a)},${cy + 43 * Math.sin(a)}`;
                  }).join(' ');
                  const isActive = p.code === activePetal?.code;
                  const isDone = verifiedCorrectKeys.has(p.code);
                  const val = showSolutions ? p.answer : normalizeAnswer(answers[p.code] || '');
                  return (
                    <g
                      key={p.code}
                      role="button" tabIndex={0} aria-label={`H${p.index}`} aria-pressed={isActive}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActiveHexCode(p.code); } }}
                      onClick={() => {

                        setActiveHexCode(p.code);
                      }}
                      className="cursor-pointer"
                    >
                      <polygon
                        points={pts}
                        fill={isDone ? '#D1FAE5' : isActive ? '#FEF3C7' : '#FFFFFF'}
                        stroke={isDone ? '#15805E' : isActive ? '#D97706' : '#1B2A32'}
                        strokeWidth={isActive ? '3.5' : '2.2'}
                      />
                      <text
                        x={cx}
                        y={cy - 13}
                        textAnchor="middle"
                        className="fill-[#51646F] text-[10px] font-mono font-extrabold"
                      >
                        H{p.index} {isDone ? '✓' : ''}
                      </text>
                      <text
                        x={cx}
                        y={cy + 7}
                        textAnchor="middle"
                        className={`text-[10px] font-mono font-extrabold ${
                          isDone ? 'fill-[#065F46]' : 'fill-[#1B2A32]'
                        }`}
                      >
                        <title>{val || '· · ·'}</title>
                        {wrapPanalLabel(val || '· · ·', 9).map((line, i, lines) => <tspan key={i} x={cx} y={cy + 5 + (i - (lines.length - 1) / 2) * 11}>{line}</tspan>)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className="text-xs font-semibold text-[#51646F] mt-1">
                {lang === 'eu'
                  ? 'Sakatu edozein hexagono zuzenean osatzeko'
                  : 'Toca cualquier celda del panal para responderla'}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {/* Spotlight Active Petal Card */}
              {activePetal && (
                <div className="rounded-2xl border-2 border-[#1B2A32] bg-[#FEF3C7]/60 p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="font-mono text-[#B45309]">
                      H{activePetal.index} · {activePetal.answer.length}{' '}
                      {lang === 'eu' ? 'letra' : 'letras'}
                    </span>
                    {statusText(activePetal.code)}
                  </div>
                  <ClueText
                    raw={activePetal.clue}
                    source={activePetal}
                    clueLang={game.clueLang}
                    onHelpViewed={() => countHelp(activePetal.code)}
                    lang={lang}
                    className="font-display text-lg font-bold text-[#1B2A32]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label={`Hexahitz H${activePetal.index}`}
                      value={showSolutions ? activePetal.original : answers[activePetal.code] || ''}
                      onChange={(e) => setField(activePetal.code, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          advanceToNextHex();
                        }
                      }}
                      className="studio-input min-w-0 flex-1 px-3.5 py-2.5 font-mono text-base font-bold uppercase tracking-widest"
                      placeholder={lang === 'eu' ? 'Idatzi terminoa...' : 'Escribe la palabra...'}
                    />
                    <button
                      type="button"
                      onClick={advanceToNextHex}
                      className="tile-btn px-4 py-2 bg-[#F2A922] text-[#1B2A32] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'eu' ? 'Hurrengoa →' : 'Siguiente →'}
                    </button>
                  </div>
                </div>
              )}

              {/* Compact Petal Overview Tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {board.petals.map((p) => {
                  const isSel = p.code === activePetal?.code;
                  const isDone = verifiedCorrectKeys.has(p.code);
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => {

                        setActiveHexCode(p.code);
                      }}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        isDone
                          ? 'bg-[#E6F6F0] border-[#15805E]'
                          : isSel
                            ? 'bg-[#FEF3C7] border-[#D97706]'
                            : 'bg-white border-[#E2D9C8] hover:border-[#1B2A32]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-[#51646F]">
                        <span>H{p.index} ({p.answer.length})</span>
                        <span className="min-w-0 text-right">{isDone ? '✓' : (answers[p.code] || '').toUpperCase()}</span>
                      </div>
                      <p className="text-xs text-[#1B2A32] line-clamp-1 mt-0.5">
                        {getClueParts(p, game.clueLang).main}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== 04. OSASUNMETRO (CLICKABLE SUBWAY MAP) ==================== */}
      {board.kind === 'osasunmetro' && (() => {
        const blankStations = board.stations.filter((s) => s.isBlank);
        const activeStation =
          blankStations.find((s) => s.code === activeMetroCode) || blankStations[0];
        const linePalette = ['#E85D4A', '#2563EB', '#15805E'];

        const advanceStation = () => {
          if (!activeStation) return;
          const idx = blankStations.findIndex((s) => s.code === activeStation.code);
          for (let off = 1; off <= blankStations.length; off++) {
            const next = blankStations[(idx + off) % blankStations.length];
            if (!verifiedCorrectKeys.has(next.code)) {
              setActiveMetroCode(next.code);
              return;
            }
          }
          const fallback = blankStations[(idx + 1) % blankStations.length];
          if (fallback) setActiveMetroCode(fallback.code);
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Interactive Subway Map + Line Legend (zero scroll!) */}
            <div className="lg:col-span-7 rounded-2xl border-2 border-[#1B2A32] bg-white p-4 space-y-3">
              <svg viewBox="0 0 600 235" className="w-full max-h-[290px]" role="img" aria-label="Osasunmetro">
                {board.lines.map((line, lIdx) => {
                  const pts = line.stationIds
                    .map((id) => board.stations.find((s) => s.id === id))
                    .filter(Boolean);
                  const dash =
                    line.strokeStyle === 'dashed'
                      ? '8 5'
                      : line.strokeStyle === 'dotted'
                        ? '2 4'
                        : undefined;
                  return (
                    <g key={line.id}>
                      {pts.slice(0, -1).map((st, i) => {
                        const next = pts[i + 1]!;
                        return (
                          <line
                            key={`${line.id}-${i}`}
                            x1={45 + (st!.x / 100) * 510}
                            y1={32 + (st!.y / 100) * 170}
                            x2={45 + (next.x / 100) * 510}
                            y2={32 + (next.y / 100) * 170}
                            stroke={linePalette[lIdx % linePalette.length]}
                            strokeWidth="5.5"
                            strokeLinecap="round"
                            strokeDasharray={dash}
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {board.stations.map((st, stationIndex) => {
                  const sx = 45 + (st.x / 100) * 510;
                  const sy = 32 + (st.y / 100) * 170;
                  const isSel = st.isBlank && st.code === activeStation?.code;
                  const isDone = st.isBlank && verifiedCorrectKeys.has(st.code);
                  const val =
                    !st.isBlank || showSolutions
                      ? st.lemma_eu
                      : answers[st.code] || '? ? ?';
                  return (
                    <g
                      key={st.id}
                      onClick={() => {
                        if (st.isBlank) {

                          setActiveMetroCode(st.code);
                        }
                      }}
                      className={st.isBlank ? 'cursor-pointer' : ''}
                    >
                      {isSel && (
                        <circle
                          cx={sx}
                          cy={sy}
                          r="16"
                          fill="#F2A922"
                          fillOpacity="0.35"
                          stroke="#D97706"
                          strokeWidth="2"
                        />
                      )}
                      <circle
                        cx={sx}
                        cy={sy}
                        r={st.isInterchange ? 10 : 8}
                        fill={
                          !st.isBlank
                            ? '#FFFFFF'
                            : isDone
                              ? '#15805E'
                              : isSel
                                ? '#F2A922'
                                : '#FEF3C7'
                        }
                        stroke="#1B2A32"
                        strokeWidth="2.5"
                      />
                      <text
                        x={sx}
                        y={sy - 15}
                        textAnchor="middle"
                        className={`text-[11px] font-mono font-extrabold ${
                          st.isBlank && !answers[st.code] && !showSolutions
                            ? 'fill-[#E85D4A]'
                            : 'fill-[#1B2A32]'
                        }`}
                      >
                        {stationIndex + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" aria-label={lang === 'eu' ? 'Geltokiak' : 'Estaciones'}>
                {board.stations.map((station, index) => <button key={station.id} type="button"
                  disabled={!station.isBlank} data-station-id={station.code}
                  onClick={() => setActiveMetroCode(station.code)}
                  aria-pressed={station.isBlank ? station.code === activeStation?.code : undefined}
                  className="min-h-11 min-w-0 rounded-lg border border-[#E2D9C8] p-2 text-left text-xs">
                  <strong>{index + 1}. </strong>{!station.isBlank || showSolutions ? station.lemma_eu : (answers[station.code] || (lang === 'eu' ? 'Erantzuteko' : 'Por resolver'))}
                </button>)}
              </div>
              <div className="flex flex-wrap gap-4 pt-2.5 border-t-2 border-[#F1E8D8] text-xs font-bold">
                {board.lines.map((l, idx) => (
                  <span key={l.id} className="inline-flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full border-2 border-[#1B2A32]"
                      style={{ backgroundColor: linePalette[idx % linePalette.length] }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[#1B2A32]">{l.code}</span>
                    <span className="text-[#51646F] font-semibold">
                      {lang === 'eu' ? l.name_eu : l.name_es}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Active Station Spotlight + Quick Station Selector */}
            <div className="lg:col-span-5 space-y-3">
              {activeStation && (
                <div className="rounded-2xl border-2 border-[#1B2A32] bg-[#E8F0FE]/70 p-4 sm:p-5 space-y-3 shadow-[0_4px_0_0_#1B2A32]">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="font-mono text-[#2563EB]">
                      {activeStation.lineIds.join(' + ')}
                      {activeStation.isInterchange
                        ? lang === 'eu'
                          ? ' · Lotunea'
                          : ' · Transbordo'
                        : ''}
                    </span>
                    {statusText(activeStation.code)}
                  </div>
                  <ClueText
                    raw={activeStation.clue}
                    source={activeStation}
                    clueLang={game.clueLang}
                    onHelpViewed={() => countHelp(activeStation.code)}
                    lang={lang}
                    className="font-display text-base font-bold text-[#1B2A32] leading-snug"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label={`${lang === 'eu' ? 'Geltokia' : 'Estación'} ${activeStation.lineIds.join('+')}`}
                      value={showSolutions ? activeStation.lemma_eu : answers[activeStation.code] || ''}
                      onChange={(e) => setField(activeStation.code, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          advanceStation();
                        }
                      }}
                      placeholder={lang === 'eu' ? 'Geltokiaren izena...' : 'Nombre de la estación...'}
                      className="studio-input min-w-0 flex-1 px-3 py-2 font-mono text-sm font-bold uppercase"
                    />
                    <button
                      type="button"
                      onClick={advanceStation}
                      className="tile-btn px-3.5 py-2 bg-[#2563EB] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'eu' ? 'Hurrengoa →' : 'Siguiente →'}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {blankStations.map((st, idx) => {
                  const isSel = st.code === activeStation?.code;
                  const isDone = verifiedCorrectKeys.has(st.code);
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => {

                        setActiveMetroCode(st.code);
                      }}
                      className={`px-3 py-2 rounded-xl border-2 text-left cursor-pointer transition-all ${
                        isDone
                          ? 'bg-[#E6F6F0] border-[#15805E]'
                          : isSel
                            ? 'bg-[#E8F0FE] border-[#2563EB]'
                            : 'bg-white border-[#E2D9C8] hover:border-[#1B2A32]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-[#2563EB]">
                        <span>#{idx + 1} · {st.lineIds.join('+')}</span>
                        <span className="min-w-0 text-right">{isDone ? '✓' : (answers[st.code] || '—').toUpperCase()}</span>
                      </div>
                      <p className="text-xs text-[#51646F] line-clamp-1 mt-0.5">
                        {getClueParts(st, game.clueLang).main}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== 05. HITZKODEA (LIVE SECRET VAULT) ==================== */}
      {board.kind === 'hitzkodea' && (
        <div className="secret-code-workspace space-y-3">
          <ActivityPager ids={taskIds} active={activeTask} onChange={setActiveTaskId} lang={lang}/>
          {/* Live Glowing Secret Code Vault Strip */}
          <div hidden={hiddenTask('TARGET')} className={`rounded-2xl border-2 border-[#1B2A32] bg-[#F3EEFF] p-3 space-y-2 ${statusBorder('TARGET')}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="secret-code-target" className="font-display text-lg font-extrabold text-[#5B21B6]">
                {lang === 'eu' ? 'Azken kode sekretua' : 'Caja fuerte · Código secreto'} ({board.targetWord.length})
              </label>
              {statusText('TARGET')}
            </div>

            {/* Live extracted letters preview */}
            <div className="flex flex-wrap items-center gap-2" aria-hidden="true">
              {board.rows.map((row) => {
                const typed = showSolutions
                  ? row.word
                  : normalizeAnswer(answers[row.code] || '');
                const extracted = typed[row.extractIndex] || '';
                return (
                  <span
                    key={row.code}
                    className={`w-10 h-11 rounded-xl border-2 flex items-center justify-center font-mono text-base font-extrabold transition-all ${
                      extracted
                        ? 'bg-[#7C3AED] text-white border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] animate-tile-bounce'
                        : 'bg-white text-[#51646F] border-dashed border-[#7C3AED]/60'
                    }`}
                  >
                    {extracted || '?'}
                  </span>
                );
              })}
            </div>

            <input
              id="secret-code-target"
              type="text"
              maxLength={board.targetWord.length}
              value={showSolutions ? board.targetWord : answers.TARGET || ''}
              onChange={(e) => setField('TARGET', e.target.value)}
              placeholder={lang === 'eu' ? 'Idatzi kode sekretua...' : 'Escribe la palabra clave desbloqueada...'}
              className="studio-input w-full max-w-md px-4 py-2.5 font-mono text-base font-extrabold uppercase tracking-[0.25em]"
            />
          </div>

          <div className="space-y-3">
            {board.rows.map((row) => {
              const typed = showSolutions ? row.word : normalizeAnswer(answers[row.code] || '');
              return (
                <div key={row.code} hidden={hiddenTask(row.code)} className={`p-3 rounded-2xl bg-white border-2 ${statusBorder(row.code)} space-y-2.5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#51646F]">
                    <span className="font-mono text-[#7C3AED]">
                      {row.index}. · {row.word.length} {lang === 'eu' ? 'letra' : 'letras'} ·{' '}
                      {lang === 'eu'
                        ? `${row.extractIndex + 1}. letra giltzarria`
                        : `Letra clave n.º ${row.extractIndex + 1}`}
                    </span>
                    {statusText(row.code)}
                  </div>
                  <ClueText
                    raw={row.clue}
                    source={row}
                    clueLang={game.clueLang}
                    onHelpViewed={() => countHelp(row.code)}
                    lang={lang}
                    className="text-sm font-semibold text-[#1B2A32]"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      aria-label={`Hitzkodea ${row.index}`}
                      maxLength={row.word.length}
                      value={showSolutions ? row.word : answers[row.code] || ''}
                      onChange={(e) => setField(row.code, e.target.value)}
                      className="studio-input w-full sm:w-56 min-w-0 px-3 py-2 font-mono uppercase tracking-widest text-sm font-bold"
                    />
                    <div className="flex flex-wrap gap-1" aria-hidden="true">
                      {Array.from({ length: row.word.length }, (_, i) => (
                        <span
                          key={i}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-extrabold border-2 ${
                            i === row.extractIndex
                              ? 'border-[#1B2A32] bg-[#F2A922] text-[#1B2A32] shadow-[0_2px_0_0_#1B2A32]'
                              : 'border-[#E2D9C8] bg-[#FBF7F0] text-[#1B2A32]'
                          }`}
                        >
                          {typed[i] || ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 06. HITZSUDOKUA (TAP-CELL + TACTILE CONCEPT KEYPAD) ==================== */}
      {board.kind === 'hitzsudokua' && (() => {
        const activeCellObj = board.cells.find((c) => `${c.r},${c.c}` === activeSudokuCell);

        const placeSudokuSymbol = (symbol: string) => {
          if (!activeSudokuCell) return;
          const cell = board.cells.find((c) => `${c.r},${c.c}` === activeSudokuCell);
          if (!cell || cell.given) return;
          const nextAnswers = { ...answers, [activeSudokuCell]: symbol };
          setAnswers(nextAnswers);
          if (grade) setGrade(null);

          const nextConflicts = findSudokuConflicts(board, nextAnswers);
          if (nextConflicts.has(activeSudokuCell)) {

            triggerShake(`sdk-${activeSudokuCell}`);
            setLastFeedback({
              tone: 'warn',
              text:
                lang === 'eu'
                  ? 'Kontzeptu hori errepikatuta dago errenkadan, zutabean edo 2×2 kaxan!'
                  : '¡Ese concepto ya está repetido en esa fila, columna o caja 2×2!',
            });
          } else {

            setLastFeedback(null);
            // Auto-check victory when all cells filled without conflicts
            const allFilled = board.cells.every(
              (c) => c.given || Boolean(nextAnswers[`${c.r},${c.c}`])
            );
            if (allFilled && nextConflicts.size === 0) {
              finalizeCheck(nextAnswers);
            }
          }
        };

        return (
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start"
            onKeyDown={(ev) => {
              if (ev.key >= '1' && ev.key <= '4') {
                ev.preventDefault();
                placeSudokuSymbol(ev.key);
              } else if (ev.key === 'Backspace' || ev.key === 'Delete') {
                ev.preventDefault();
                placeSudokuSymbol('');
              }
            }}
          >
            {/* Tactile 4x4 Sudoku Grid */}
            <div className="lg:col-span-7 flex flex-col items-center space-y-4">
              <div className="grid grid-cols-4 border-[3px] border-[#1B2A32] rounded-2xl overflow-hidden w-full max-w-[460px] bg-white shadow-[0_5px_0_0_#1B2A32]">
                {board.cells.map((cell) => {
                  const key = `${cell.r},${cell.c}`;
                  const borderClasses = `${
                    cell.r === 1 ? 'border-b-[3px] border-b-[#1B2A32]' : 'border-b border-b-[#E2D9C8]'
                  } ${
                    cell.c === 1 ? 'border-r-[3px] border-r-[#1B2A32]' : 'border-r border-r-[#E2D9C8]'
                  }`;
                  const valStr = showSolutions
                    ? String(cell.solutionSymbol)
                    : cell.given
                      ? String(cell.solutionSymbol)
                      : answers[key] || '';
                  const placedConcept = valStr
                    ? board.concepts.find((k) => String(k.symbol) === valStr)
                    : null;
                  const palette = placedConcept
                    ? SUDOKU_COLORS[(placedConcept.symbol - 1) % SUDOKU_COLORS.length]
                    : null;
                  const isSelected = activeSudokuCell === key && !cell.given;
                  const isConflict = sudokuConflicts.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={cell.given}
                      onClick={() => {

                        setActiveSudokuCell(key);
                      }}
                      aria-label={`Sudoku ${cell.r + 1},${cell.c + 1} (${cell.displayLang.toUpperCase()})`}
                      style={
                        !isConflict && palette
                          ? { backgroundColor: cell.given ? '#FBF7F0' : palette.bg }
                          : undefined
                      }
                      className={`min-w-0 p-1 sm:p-2.5 min-h-[86px] flex flex-col items-center justify-center text-center transition-all relative ${borderClasses} ${
                        cell.given
                          ? 'cursor-default'
                          : 'cursor-pointer hover:bg-[#FEF3C7]/45'
                      } ${
                        isConflict
                          ? 'bg-[#FDECE9] text-[#B42318]'
                          : ''
                      } ${
                        isSelected
                          ? 'ring-4 ring-inset ring-[#F2A922] z-10'
                          : ''
                      } ${shakeKey === `sdk-${key}` ? 'animate-shake' : ''}`}
                    >
                      <span className="text-[10px] font-mono font-bold text-[#51646F]">
                        {cell.given ? '🔒 ' : ''}
                        {cell.displayLang.toUpperCase()}
                      </span>
                      {placedConcept ? (
                        <>
                          <span
                            className="font-mono text-xs font-extrabold mt-0.5"
                            style={{ color: isConflict ? '#B42318' : palette?.text }}
                          >
                            [{placedConcept.symbol}]
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#1B2A32] leading-tight mt-0.5">
                            {cell.displayLang === 'eu'
                              ? placedConcept.shortLabel_eu
                              : placedConcept.shortLabel_es}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-mono text-[#51646F] mt-1">
                          {isSelected ? '▼' : '·'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-mono text-[#51646F]">
                {lang === 'eu'
                  ? 'Kontzeptua hautatzeko, teklatuko 1–4 teklak ere erabil ditzakezu.'
                  : 'Atajo rápido: también puedes pulsar las teclas 1–4'}
              </p>
            </div>

            {/* Right: Tactile 4-Concept Keypad (Zero Dropdowns!) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-2xl border-2 border-[#1B2A32] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base font-extrabold text-[#1B2A32]">
                    {lang === 'eu' ? 'Sakatu jartzeko' : 'Toca una ficha para colocar'}
                  </h4>
                  {activeCellObj && (
                    <span className="text-xs font-mono font-bold text-[#0D7A82]">
                      ({activeCellObj.r + 1},{activeCellObj.c + 1}) · {activeCellObj.displayLang.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {board.concepts.map((c) => {
                    const pal = SUDOKU_COLORS[(c.symbol - 1) % SUDOKU_COLORS.length];
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => placeSudokuSymbol(String(c.symbol))}
                        style={{ backgroundColor: pal.bg, borderColor: pal.border }}
                        className="px-3.5 py-2.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 hover:-translate-y-0.5 transition-transform shadow-[0_3px_0_0_#1B2A32] cursor-pointer"
                      >
                        <div>
                          <div className="font-display font-extrabold text-sm text-[#1B2A32]">
                            <span className="font-mono mr-1.5" style={{ color: pal.text }}>
                              [{c.symbol}]
                            </span>
                            {c.lemma_eu}
                          </div>
                          <div className="text-xs font-semibold text-[#51646F]">
                            {c.meaning_es}
                          </div>
                        </div>
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-extrabold border-2 border-[#1B2A32] bg-white shrink-0"
                          style={{ color: pal.text }}
                        >
                          {c.symbol}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => placeSudokuSymbol('')}
                  className="w-full py-2 rounded-xl border-2 border-[#E2D9C8] text-xs font-bold text-[#51646F] hover:border-[#1B2A32] hover:text-[#1B2A32] cursor-pointer"
                >
                  {lang === 'eu' ? 'Lauki hautatua garbitu' : 'Borrar casilla seleccionada'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== 07. HITZERAIKUNTZA (TAP-TO-SNAP DOMINO FRAGMENTS) ==================== */}
      {board.kind === 'hitzeraikuntza' && (() => {
        const usedFragIds = new Set(Object.values(phraseBankSelections).flat());
        const activeExpr =
          board.expressions.find((e) => e.id === activePhraseId) || board.expressions[0];

        const syncExprFromFrags = (exprId: string, fragIds: string[]) => {
          const expression = board.expressions.find((candidate) => candidate.id === exprId);
          if (!expression) return;
          const fragments = fragIds
            .map((id) => board.pool.find((f) => f.id === id)?.text || '')
            .filter(Boolean);
          const text = assembleExpressionFragments(fragments, expression.separator);
          const nextAnswers = { ...answers, [exprId]: text };
          setAnswers(nextAnswers);
          if (grade) setGrade(null);

          if (!verifiedCorrectKeys.has(exprId) && isSingleItemCorrect(game, exprId, text)) {
            awardComboHit(exprId);
            const probe = gradeGame(game, nextAnswers);
            if (probe.scorePct === 100) finalizeCheck(nextAnswers);
          }
        };

        const addFragToActive = (fragId: string) => {
          if (!activeExpr) return;

          const cur = phraseBankSelections[activeExpr.id] || [];
          const nextList = [...cur, fragId];
          setPhraseBankSelections((prev) => ({ ...prev, [activeExpr.id]: nextList }));
          syncExprFromFrags(activeExpr.id, nextList);
        };

        const removeFragFromExpr = (exprId: string, idx: number) => {

          const cur = phraseBankSelections[exprId] || [];
          const nextList = cur.filter((_, i) => i !== idx);
          setPhraseBankSelections((prev) => ({ ...prev, [exprId]: nextList }));
          syncExprFromFrags(exprId, nextList);
        };

        return (
          <div className="expression-workspace space-y-3">
            <ActivityPager ids={board.expressions.map(e=>e.id)} active={activeExpr.id} onChange={setActivePhraseId} lang={lang}/>
            {/* Clickable Domino Fragment Bank */}
            <div className="fragment-bank rounded-xl border-2 border-[#1B2A32] bg-[#FFEDD5] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-base font-extrabold text-[#9A3412]">
                  {lang === 'eu'
                    ? 'Zatien bankua — sakatu piezak sartzeko'
                    : 'Piezas disponibles — tócalas para encajarlas'}
                </h4>
                <span className="text-xs font-mono font-bold text-[#51646F]">
                  {board.pool.length - usedFragIds.size}/{board.pool.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {board.pool.map((frag) => {
                  const isUsed = usedFragIds.has(frag.id);
                  return (
                    <button
                      key={frag.id}
                      type="button"
                      data-fragment-id={frag.id}
                      hidden={phone&&isUsed}
                      disabled={isUsed}
                      onClick={() => addFragToActive(frag.id)}
                      className={`px-3.5 py-2 rounded-xl border-2 font-mono text-sm font-bold transition-all ${
                        isUsed
                          ? 'bg-[#F1E8D8] border-dashed border-[#C8BDA9] text-[#51646F] opacity-70 cursor-default'
                          : 'bg-white border-[#1B2A32] text-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] hover:-translate-y-0.5 hover:bg-[#FEF3C7] cursor-pointer'
                      }`}
                    >
                      {frag.text}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expression Target Slots */}
            <div className="expression-targets space-y-3">
              {board.expressions.map((expr, idx) => {
                const isSel = expr.id === activeExpr?.id;
                const placedIds = phraseBankSelections[expr.id] || [];
                return (
                  <div
                    key={expr.id}
                    hidden={phone&&!showSolutions&&!isSel}
                    onClick={() => setActivePhraseId(expr.id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2.5 ${
                      isSel
                        ? 'bg-[#FFFDF8] border-[#EA580C] shadow-[0_3px_0_0_#EA580C]'
                        : `bg-white ${statusBorder(expr.id)}`
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#51646F]">
                      <span className="font-mono text-[#EA580C]">
                        #{idx + 1} · {expr.fragments.length}{' '}
                        {lang === 'eu' ? 'pieza' : 'piezas'}
                      </span>
                      {statusText(expr.id)}
                    </div>
                    <p className="text-sm font-bold text-[#1B2A32]">{expr.clue}</p>

                    {/* Placed Dominoes */}
                    {placedIds.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {placedIds.map((fid, fIdx) => {
                          const frag = board.pool.find((f) => f.id === fid);
                          if (!frag) return null;
                          return (
                            <button
                              key={`${fid}-${fIdx}`}
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                removeFragFromExpr(expr.id, fIdx);
                              }}
                              className="px-3 py-1.5 rounded-xl border-2 border-[#1B2A32] bg-[#F2A922] text-[#1B2A32] font-mono text-xs font-extrabold hover:bg-[#E85D4A] hover:text-white transition-colors cursor-pointer"
                              title={lang === 'eu' ? 'Kendu pieza' : 'Quitar pieza'}
                            >
                              {frag.text} ×
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <input
                      type="text"
                      aria-label={lang === 'eu' ? `Esamoldea ${idx + 1}` : `Expresión ${idx + 1}`}
                      onFocus={() => setActivePhraseId(expr.id)}
                      value={showSolutions ? expr.original : answers[expr.id] || ''}
                      onChange={(e) => setField(expr.id, e.target.value)}
                      placeholder={
                        lang === 'eu'
                          ? 'Sakatu goiko piezak edo idatzi hemen...'
                          : 'Toca las piezas de arriba o escribe aquí...'
                      }
                      className="studio-input w-full px-3.5 py-2 text-sm font-semibold"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ==================== 08. ADITZ ZIRKUITUA (TAP-TO-WIRE VERB CHIPS) ==================== */}
      {board.kind === 'aditz_zirkuitua' && (() => {
        const activePair =
          board.pairs.find((p) => p.id === activeVerbPairId) || board.pairs[0];

        const assignVerb = (verb: string) => {
          if (!activePair) return;
          const nextAnswers = { ...answers, [activePair.id]: verb };
          setAnswers(nextAnswers);
          if (grade) setGrade(null);

          if (isSingleItemCorrect(game, activePair.id, verb)) {
            awardComboHit(activePair.id);
            const probe = gradeGame(game, nextAnswers);
            if (probe.scorePct === 100) {
              finalizeCheck(nextAnswers);
            } else {
              const idx = board.pairs.findIndex((p) => p.id === activePair.id);
              const next = board.pairs.find(
                (p, i) => i > idx && !verifiedCorrectKeys.has(p.id)
              ) || board.pairs.find((p) => !verifiedCorrectKeys.has(p.id) && p.id !== activePair.id);
              if (next) setActiveVerbPairId(next.id);
            }
          } else {

            setCombo(0);
            triggerShake(`verb-${activePair.id}`);
          }
        };

        return (
          <div className="space-y-5">
            {/* Tactile Verb Chip Dock */}
            <div className="rounded-2xl border-2 border-[#1B2A32] bg-[#E0F2FE]/70 p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-[#0284C7]">
                {lang === 'eu'
                  ? 'Hautatu beheko txartel bat eta sakatu bere aditza:'
                  : 'Selecciona una tarjeta abajo y toca su verbo para cerrar el circuito:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {board.verbs.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => assignVerb(v)}
                    className="tile-btn px-4 py-2 bg-white text-[#1B2A32] hover:bg-[#0284C7] hover:text-white text-sm font-extrabold cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {board.pairs.map((pair, idx) => {
                const isSel = pair.id === activePair?.id;
                const chosen = showSolutions ? pair.verb_eu : answers[pair.id] || '';
                const isDone = verifiedCorrectKeys.has(pair.id);
                return (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={() => {

                      setActiveVerbPairId(pair.id);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-2 ${
                      isDone
                        ? 'bg-[#E6F6F0] border-[#15805E]'
                        : isSel
                          ? 'bg-[#E0F2FE] border-[#0284C7] shadow-[0_3px_0_0_#0284C7]'
                          : `bg-white ${statusBorder(pair.id)} hover:border-[#1B2A32]`
                    } ${shakeKey === `verb-${pair.id}` ? 'animate-shake' : ''}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono font-bold text-[#51646F]">
                      <span>#{idx + 1}</span>
                      {statusText(pair.id)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-display text-base font-extrabold text-[#1B2A32]">
                      <span>{pair.complement_eu}</span>
                      <span className="text-[#0284C7]">⟶</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg font-mono text-sm border-2 ${
                          chosen
                            ? isDone
                              ? 'bg-[#15805E] text-white border-[#1B2A32]'
                              : 'bg-[#F2A922] text-[#1B2A32] border-[#1B2A32]'
                            : 'border-dashed border-[#0284C7] text-[#0284C7]'
                        }`}
                      >
                        {chosen || '?'}
                      </span>
                    </div>
                     {!showSolutions&&!isDone&&pair.full_es&&<p lang="es" className="mt-1 text-xs text-[#51646F]">{pair.full_es}</p>}
                    {(showSolutions || isDone) && (
                      <p className="text-xs font-medium text-[#065F46]">
                        {pair.full_eu} ({pair.full_es})
                        {pair.acceptedVerbs?.length>1&&<span className="block">{lang==='eu'?'Aukerak':'Opciones'} · {pair.acceptedVerbs.join(' / ')}</span>}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ==================== 09. HITZIZARRAK (MIDNIGHT STARFIELD CONSTELLATIONS) ==================== */}
      {board.kind === 'hitzizarrak' && (() => {
        const toggleNode = (id: string) => {
          const assigned = answers[id] || '';
          setField(id, assigned === activeConstellationCluster ? '' : activeConstellationCluster);
        };
        // Compute live player-drawn edges between stars assigned to the same constellation
        const liveEdges: { key: string; ax: number; ay: number; bx: number; by: number; color: string }[] = [];
        board.clusters.forEach((cl, cIdx) => {
          const members = board.nodes.filter((n) =>
            showSolutions ? n.clusterId === cl.id : answers[n.id] === cl.id
          );
          for (let i = 0; i < members.length - 1; i++) {
            const a = members[i];
            const b = members[i + 1];
            liveEdges.push({
              key: `${cl.id}-${a.id}-${b.id}`,
              ax: 44 + (a.x / 100) * 472,
              ay: 34 + (a.y / 100) * 232,
              bx: 44 + (b.x / 100) * 472,
              by: 34 + (b.y / 100) * 232,
              color: CONSTELLATION_COLORS[cIdx % CONSTELLATION_COLORS.length],
            });
          }
        });

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#51646F]">
                {lang === 'eu' ? 'Konstelazio aktiboa:' : 'Constelación activa:'}
              </span>
              {board.clusters.map((cl, idx) => {
                const color = CONSTELLATION_COLORS[idx % CONSTELLATION_COLORS.length];
                const isSel = activeConstellationCluster === cl.id;
                return (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => {

                      setActiveConstellationCluster(cl.id);
                    }}
                    style={isSel ? { backgroundColor: color, color: '#1B2A32' } : undefined}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer ${
                      isSel
                        ? 'border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32]'
                        : 'bg-white text-[#1B2A32] border-[#E2D9C8] hover:border-[#1B2A32]'
                    }`}
                  >
                    ★ {idx + 1}. {lang === 'eu' ? cl.title_eu : cl.title_es}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border-2 border-[#1B2A32] bg-[#132030] p-3 sm:p-4 overflow-hidden shadow-[0_5px_0_0_#1B2A32]">
              <svg viewBox="0 0 560 305" className="w-full max-h-[340px] mx-auto" role="img" aria-label="Hitzizarrak">
                {/* Ambient tiny sky stars */}
                {Array.from({ length: 24 }, (_, i) => (
                  <circle
                    key={`bg-${i}`}
                    cx={(i * 73 + 29) % 540}
                    cy={(i * 47 + 19) % 290}
                    r={i % 3 === 0 ? 1.6 : 1}
                    fill="#F8FAFC"
                    fillOpacity={i % 2 === 0 ? '0.35' : '0.18'}
                  />
                ))}

                {/* Live Constellation Lines */}
                {liveEdges.map((ed) => (
                  <line
                    key={ed.key}
                    x1={ed.ax}
                    y1={ed.ay}
                    x2={ed.bx}
                    y2={ed.by}
                    stroke={ed.color}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeDasharray="6 4"
                    opacity="0.9"
                  />
                ))}

                {board.nodes.map((node) => {
                  const nx = 44 + (node.x / 100) * 472;
                  const ny = 34 + (node.y / 100) * 232;
                  const assigned = showSolutions ? node.clusterId : answers[node.id] || '';
                  const cIdx = board.clusters.findIndex((c) => c.id === assigned);
                  const starColor =
                    cIdx >= 0
                      ? CONSTELLATION_COLORS[cIdx % CONSTELLATION_COLORS.length]
                      : '#FFFFFF';
                  return (
                    <g
                      key={node.id}
                      onClick={() => toggleNode(node.id)}
                      className="cursor-pointer"
                    >
                      {cIdx >= 0 && (
                        <circle cx={nx} cy={ny} r="18" fill={starColor} fillOpacity="0.24" />
                      )}
                      <circle
                        cx={nx}
                        cy={ny}
                        r="12"
                        fill={starColor}
                        stroke="#132030"
                        strokeWidth="2.5"
                      />
                      <text
                        x={nx}
                        y={ny + 4}
                        textAnchor="middle"
                        className="text-[10px] font-mono font-extrabold fill-[#132030]"
                      >
                        {cIdx >= 0 ? cIdx + 1 : '★'}
                      </text>
                      <text
                        x={nx}
                        y={ny - 18}
                        textAnchor="middle"
                        className="fill-white text-[12px] font-bold"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" aria-label={lang === 'eu' ? 'Konstelazioko hitzak' : 'Palabras de las constelaciones'}>
              {board.nodes.map(node => {
                const assigned = answers[node.id] || '';
                const cluster = board.clusters.find(c => c.id === assigned);
                return <button key={node.id} type="button" data-node-id={node.id}
                  aria-pressed={assigned === activeConstellationCluster} onClick={() => toggleNode(node.id)}
                  className="min-h-11 min-w-0 rounded-xl border-2 border-[#E2D9C8] bg-white px-3 py-2 text-left text-sm">
                  <span className="block font-bold">{node.label}</span>
                  <span className="block text-xs text-[#51646F]">{cluster ? (lang === 'eu' ? cluster.title_eu : cluster.title_es) : (lang === 'eu' ? 'Taldea aukeratu goian' : 'Elige un grupo arriba')}</span>
                </button>;
              })}
            </div>
          </div>
        );
      })()}

      {/* ==================== 10. HITZLABIRINTOA (NUMBERED ADVENTURE TRAIL) ==================== */}
      {board.kind === 'hitzlabirintoa' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#D1FAE5] border-2 border-[#1B2A32] text-sm font-extrabold text-[#1B2A32] flex items-center justify-between gap-3">
            <span>{lang === 'eu' ? board.rule_eu : board.rule_es}</span>
            <span className="font-mono text-xs text-[#065F46] whitespace-nowrap tabular-nums">
              {mazeTrailOrder.length} {lang === 'eu' ? 'urrats' : 'pasos'}
            </span>
          </div>
          <button type="button" aria-pressed={expandMaze} onClick={() => setExpandMaze(value => !value)} className="studio-input px-3 py-2 text-xs font-bold">
            {expandMaze ? (lang === 'eu' ? 'Taula osoa ikusi' : 'Ver tablero completo') : (lang === 'eu' ? 'Hitzak handiago ikusi' : 'Ampliar palabras')}
          </button>
          {expandMaze && <p className="text-xs text-[#51646F]">{lang === 'eu' ? 'Mugitu taula alboetara hitz guztiak ikusteko.' : 'Desliza el tablero para ver todas las palabras.'}</p>}
          <div className="overflow-x-auto" data-testid="maze-viewport">
          <div
            className="grid gap-2.5"
            style={{ gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`, minWidth: expandMaze ? board.cols * 112 : undefined }}
          >
            {board.cells.map((cell) => {
              const key = `${cell.r},${cell.c}`;
              const selected = answers[key] === '1';
              const revealed = showSolutions && cell.inSolutionPath;
              const stepIdx = mazeTrailOrder.indexOf(key);
              return (
                <button
                  key={key}
                  type="button"
                  data-maze-cell={key}
                  aria-pressed={selected}
                  onClick={() => {
                    const nextVal = selected ? '' : '1';
                    setField(key, nextVal);
                    setMazeTrailOrder((prev) =>
                      nextVal === '1'
                        ? prev.includes(key)
                          ? prev
                          : [...prev, key]
                        : prev.filter((k) => k !== key)
                    );
                  }}
                  className={`relative min-w-0 p-1.5 sm:p-3.5 rounded-xl border-2 text-center min-h-[82px] flex flex-col items-center justify-center transition-all cursor-pointer ${
                    revealed || selected
                      ? 'bg-[#15805E] text-white border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] -translate-y-0.5'
                      : cell.isStart || cell.isGoal
                        ? 'bg-[#FEF3C7] text-[#1B2A32] border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] hover:bg-[#FDE68A]'
                        : 'bg-white text-[#1B2A32] border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32] hover:bg-[#FBF7F0]'
                  }`}
                >
                  {stepIdx >= 0 && (
                    <span className="absolute top-1.5 right-2 text-[10px] font-mono font-extrabold opacity-90">
                      #{stepIdx + 1}
                    </span>
                  )}
                  {cell.isStart && (
                    <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider">
                      ▶ {lang === 'eu' ? 'IRTEERA' : 'SALIDA'}
                    </span>
                  )}
                  {cell.isGoal && (
                    <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider">
                      ★ {lang === 'eu' ? 'HELMUGA' : 'META'}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-extrabold mt-0.5 leading-tight">{cell.lemma_eu}</span>
                </button>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* ==================== 11. OSASUN ROSKOA (TRUE CIRCULAR PASAPALABRA WHEEL) ==================== */}
      {board.kind === 'osasun_roskoa' && (() => {
        const safeIdx = Math.min(activeRoscoIdx, Math.max(0, board.slots.length - 1));
        const activeSlot = board.slots[safeIdx];

        const submitRoscoAnswer = () => {
          if (!activeSlot||isVictory||showSolutions||verifiedCorrectKeys.has(activeSlot.letter)) return;
          const typed = answers[activeSlot.letter] || '';
          if(!typed.trim())return;
          setLastFeedback(null);
          if (isSingleItemCorrect(game,activeSlot.letter,typed)) {
            setRoscoWrongLetters((prev) => {
              const n = new Set(prev);
              n.delete(activeSlot.letter);
              return n;
            });
            awardComboHit(activeSlot.letter);
            const nextSolved = new Set(verifiedCorrectKeys);
            nextSolved.add(activeSlot.letter);
            if (nextSolved.size === board.slots.length) {
              finalizeCheck(answers);
            } else {
              setActiveRoscoIdx(
                findNextUnsolvedRoscoIndex(board.slots, safeIdx, nextSolved)
              );
            }
          } else {

            setCombo(0);
            markAssisted(activeSlot.letter);
            triggerShake('rosco-card');
            setRoscoWrongLetters((prev) => new Set(prev).add(activeSlot.letter));
            setLastFeedback({
              tone: 'warn',
              text:
                lang === 'eu'
                  ? `Erantzuna ez da zuzena. Saiatu berriro edo sakatu «Hitz pasa».`
                  : `Casi — revisa la letra «${activeSlot.letter}» o pulsa ¡Pasapalabra!`,
            });
          }
        };

        const pasapalabra = () => {
          setLastFeedback(null);

          setActiveRoscoIdx(
            findNextUnsolvedRoscoIndex(board.slots, safeIdx, verifiedCorrectKeys)
          );
          window.setTimeout(() => roscoInputRef.current?.focus(), 0);
        };

        return (
          <div className="rosco-workspace grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            {/* Circular Rosco Wheel */}
            <div className="rosco-wheel lg:col-span-6 min-w-0 flex flex-col items-center justify-center gap-3">
              <div className="relative w-full max-w-[230px] sm:max-w-[350px] aspect-square rounded-full bg-[#FCE7F3]/50 [container-type:inline-size] border-2 border-[#1B2A32] shadow-[0_5px_0_0_#1B2A32]">
                {/* Center Counter */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-8 sm:px-14">
                  <span className="font-display text-4xl font-extrabold text-[#DB2777]">
                    {activeSlot?.letter}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#51646F] tabular-nums mt-1">
                    {verifiedCorrectKeys.size}/{board.slots.length}{' '}
                    {lang === 'eu' ? 'zuzen' : 'aciertos'}
                  </span>
                </div>

                {board.slots.map((slot, idx) => {
                  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / board.slots.length;
                  const radiusPct = 41;
                  const leftPct = 50 + radiusPct * Math.cos(angle);
                  const topPct = 50 + radiusPct * Math.sin(angle);
                  const isActive = idx === safeIdx;
                  const isCorrect =
                    verifiedCorrectKeys.has(slot.letter) ||
                    grade?.itemResults[slot.letter] === 'correct';
                  const isWrong =
                    !isCorrect &&
                    (roscoWrongLetters.has(slot.letter) ||
                      grade?.itemResults[slot.letter] === 'wrong');
                  const stateDesc = isCorrect
                    ? lang === 'eu' ? 'zuzena' : 'acertada'
                    : isWrong
                      ? lang === 'eu' ? 'okerra' : 'fallada'
                      : isActive
                        ? lang === 'eu' ? 'aktiboa' : 'actual'
                        : lang === 'eu' ? 'zain' : 'pendiente';

                  return (
                    <button
                      key={slot.letter}
                      type="button"
                      onClick={() => {

                        setActiveRoscoIdx(idx);
                        window.setTimeout(() => roscoInputRef.current?.focus(), 0);
                      }}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        transform: `translate(-50%, -50%) ${isActive ? 'scale(1.14)' : 'scale(1)'}`,
                        width: `clamp(26px, ${185 / board.slots.length}cqw, 44px)`,
                        height: `clamp(26px, ${185 / board.slots.length}cqw, 44px)`,
                      }}
                      aria-label={`${lang === 'eu' ? 'Hizkia' : 'Letra'} ${slot.letter} · ${stateDesc}`}
                      aria-current={isActive ? 'step' : undefined}
                      className={`absolute rounded-full border-2 font-mono text-xs sm:text-sm font-extrabold flex flex-col items-center justify-center leading-none transition-all cursor-pointer ${
                        isCorrect
                          ? 'bg-[#15805E] text-white border-[#1B2A32]'
                          : isWrong
                            ? 'bg-[#E85D4A] text-white border-[#1B2A32]'
                            : isActive
                              ? 'bg-[#F2A922] text-[#1B2A32] border-[#1B2A32] ring-2 ring-[#DB2777] shadow-[0_3px_0_0_#1B2A32] z-10'
                              : 'bg-white text-[#1B2A32] border-[#1B2A32] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      <span>{slot.letter}</span>
                      {(isCorrect || isWrong) && (
                        <span className="text-[8px] leading-none" aria-hidden="true">
                          {isCorrect ? '✓' : '×'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-[#51646F]">
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#15805E] inline-block" aria-hidden="true"/>✓ {lang === 'eu' ? 'Zuzena' : 'Acertada'}</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#F2A922] inline-block" aria-hidden="true"/>• {lang === 'eu' ? 'Unekoa' : 'Actual'}</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#E85D4A] inline-block" aria-hidden="true"/>× {lang === 'eu' ? 'Berrikusteko' : 'Fallada'}</span>
              </div>
            </div>

            {/* Active Letter Spotlight Card */}
            {activeSlot && (
              <div
                className={`rosco-question lg:col-span-6 min-w-0 rounded-2xl border-2 border-[#1B2A32] bg-white p-3 sm:p-6 space-y-3 sm:space-y-4 shadow-[0_4px_0_0_#1B2A32] ${
                  shakeKey === 'rosco-card' ? 'animate-shake' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-extrabold text-[#DB2777]">
                    {activeSlot.rule === 'starts'
                      ? lang === 'eu'
                        ? `«${activeSlot.letter}» hizkiarekin hasten da`
                        : `Empieza por «${activeSlot.letter}»`
                      : lang === 'eu'
                        ? `«${activeSlot.letter}» hizkia dauka`
                        : `Contiene la letra «${activeSlot.letter}»`}
                  </span>
                  {statusText(activeSlot.letter)}
                </div>

                <ClueText
                  raw={activeSlot.clue}
                    source={activeSlot}
                    clueLang={game.clueLang}
                    onHelpViewed={() => countHelp(activeSlot.letter)}
                  lang={lang}
                  className="font-display text-xl font-bold text-[#1B2A32] leading-snug"
                />

                <div className="space-y-3">
                  <input
                    ref={roscoInputRef} readOnly={isVictory||showSolutions||verifiedCorrectKeys.has(activeSlot.letter)}
                    type="text" inputMode="text" enterKeyHint="done" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                    aria-label={`${lang === 'eu' ? 'Erroska' : 'Rosco'} ${activeSlot.letter}`}
                    value={showSolutions ? activeSlot.original : answers[activeSlot.letter] || ''}
                    onChange={(e) => setField(activeSlot.letter, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        submitRoscoAnswer();
                      }
                    }}
                    placeholder={
                      lang === 'eu' ? 'Zure erantzuna' : 'Tu respuesta'
                    }
                    className="studio-input w-full px-4 py-3 font-mono text-base font-extrabold uppercase tracking-wider"
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isVictory||showSolutions||verifiedCorrectKeys.has(activeSlot.letter)||!answers[activeSlot.letter]?.trim()}
                      onClick={submitRoscoAnswer}
                      className="tile-btn flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#15805E] text-white text-sm font-extrabold hover:bg-[#11694D] cursor-pointer"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      {lang === 'eu' ? 'Erantzun' : 'Responder'}
                    </button>
                    <button
                      type="button"
                      onClick={pasapalabra}
                      className="tile-btn inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#F2A922] text-[#1B2A32] text-sm font-extrabold hover:bg-[#E59B14] cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" aria-hidden="true" />
                      {lang === 'eu' ? 'Hitz pasa' : 'Pasapalabra'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Hitz Loturak: build one continuous chain of actual definitions. */}
      {board.kind === 'hitz_loturak' && (() => {
        const pairs=game.clueLang==='es'&&game.configSnapshot.includePhrases;
        const placed = board.solutionOrder.filter((id,i)=>showSolutions || answers['P'+(i+1)]===id);
        const nextPosition = board.solutionOrder.findIndex((id,i)=>answers['P'+(i+1)]!==id);
        const prev = nextPosition>0 ? board.tiles.find(t=>t.id===board.solutionOrder[nextPosition-1]) : undefined;
        const remaining = board.tiles.filter(t=>!placed.includes(t.id));
        const last = nextPosition===-1;
        return <div className="domino-workspace space-y-3 [overflow-wrap:anywhere]">
          <div hidden={!showSolutions&&!last&&(phone||nextPosition===0)} className="rounded-xl border-2 border-[#0D7A82] bg-[#E6F5F6] p-4"><p className="text-xs font-bold uppercase text-[#0D7A82]">{pairs?(lang==='eu'?'Hasierako pista':'Pista inicial'):(lang==='eu'?'Hasierako definizioa':'Definición inicial')}</p><p className="font-semibold">{board.startClue}</p></div>
          {placed.length>0&&<details className="domino-history" open={!phone||last||showSolutions}><summary>{lang==='eu'?'Osatutako katea':'Cadena completada'} · {placed.length}/{board.tiles.length}</summary><div className="space-y-2" aria-label={lang==='eu'?'Osatutako katea':'Cadena completada'}>{placed.map(id=>{const tile=board.tiles.find(t=>t.id===id)!;return <div key={id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-w-0 rounded-lg border-2 border-[#0D7A82] overflow-hidden"><strong className="p-2 sm:p-3 break-words bg-[#0D7A82] text-white">{tile.term}</strong><span className="p-2 sm:p-3 break-words text-sm bg-white">{tile.nextClue||(lang==='eu'?'AMAIERA':'FIN')}</span></div>})}</div></details>}
          {!last&&!showSolutions&&<><p className="font-bold text-sm">{pairs?(lang==='eu'?'Aukeratu euskarazko ordaina':'Elige el equivalente en euskera'):(lang==='eu'?'Bilatu definizio honi dagokion fitxa':'Busca la ficha que corresponde a esta definición')}</p><p aria-live="polite" className="rounded-lg bg-[#FBF7F0] p-3">{prev?.nextClue||board.startClue}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{remaining.map(tile=><button key={tile.id} type="button" onClick={()=>{
              const key='P'+(nextPosition+1);
              if(tile.id!==board.solutionOrder[nextPosition]){setCombo(0);markAssisted(key);setLastFeedback({tone:'warn',text:lang==='eu'?'«'+tile.term+'» ez dator bat aurreko pistarekin. Irakurri berriro pista eta bilatu esanahi zehatza.':'«'+tile.term+'» no corresponde a la pista anterior. Relee la pista y busca el término exacto.'});return;}
              const next={...answers,[key]:tile.id};setAnswers(next);setGrade(null);awardComboHit(key);setLastFeedback({tone:'good',text:lang==='eu'?'Lotura zuzena.':'Enlace correcto.'});
              if(gradeGame(game,next).scorePct===100)finalizeCheck(next);
            }} className="text-left grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-w-0 rounded-lg border-2 border-[#0D7A82] overflow-hidden hover:ring-2 hover:ring-[#0D7A82] cursor-pointer"><strong className="p-2 sm:p-3 break-words bg-[#E6F5F6] text-[#0D7A82]">{tile.term}</strong><span className="p-3 bg-white text-sm">{tile.nextClue||(lang==='eu'?'AMAIERA':'FIN')}</span></button>)}</div>
          </>}
        </div>;
      })()}
      {/* Kontsulta: editorially selected turns and distractors, never clinical decisions. */}
      {board.kind === 'kontsulta' && (() => {
        const eu=lang==='eu';
        const cards=block;
        const available=pool??board.cards;
        const visibleId=cards.some(c=>c.id===activeTask)?activeTask:cards[0]?.id;
        const change=(next:Filters)=>{
          const list=matchingCards(available,next,answers);
          setFilters(next);
          setFilterAnswers({...answers});
          setActiveTaskId(list.some(c=>c.id===visibleId)?visibleId:'');
          setLastFeedback(null);
        };
        const areaCodes=[...new Set(available.map(c=>c.sourceCode))];
        const topicCodes=[...new Set(available.map(c=>topicOf(c.scenarioCode)))];
        const stateLabels:Record<string,string[]>={pending:['Erantzun gabe','Sin responder'],review:['Berrikusteko','Por revisar'],correct:['Zuzenak','Correctas']};
        const field=(key:keyof Filters,label:string,values:string[],labels:Record<string,string[]>)=>{
          const name=(v:string)=>labels[v]?.[eu?0:1]||v;
          const count=(v:string)=>matchingCards(available,{...filters,[key]:v},answers).length;
          return <label className="block min-w-0 text-xs font-semibold text-[#51646F]">{label}
            <select data-testid={'kontsulta-'+key} value={filters[key]} onChange={e=>change({...filters,[key]:e.target.value})}
              className="block mt-1 rounded-xl w-full min-w-0 min-h-11 border border-[#BCDDE0] bg-white px-2 text-sm text-[#1B2A32]">
              <option value="">{eu?'Guztiak':'Todos'}</option>
              {values.sort((a,b)=>name(a).localeCompare(name(b),lang)).map(v=><option key={v} value={v} disabled={!count(v)}>{name(v)}</option>)}
            </select></label>;
        };
        const selected=Object.values(filters).some(Boolean);
        const levels=[...new Set(available.map(c=>c.level))];
        const centreCount=available.filter(c=>healthCentre(c.scenarioCode)).length;
        const index=consultationSummary?cards.length:cards.findIndex(c=>c.id===visibleId);
        const correctCount=cards.filter(c=>consultationResults[c.id]==='correct').length;
        const answeredCount=cards.filter(c=>Boolean(answers[c.id])).length;
        const status=(id:string)=>consultationResults[id]==='correct'?(lang==='eu'?'Zuzena':'Correcta'):answers[id]?(lang==='eu'?'Berrikusteko':'Por revisar'):(lang==='eu'?'Erantzun gabe':'Sin responder');
        const summaryLabel=lang==='eu'?'Laburpena':'Resumen';
        const navigate=(id:string)=>{
          setActiveTaskId(id);
          setLastFeedback(null);
          requestAnimationFrame(()=>document.querySelector<HTMLElement>('.consultation-workspace')?.focus());
        };
        const navIds=[...cards.map(c=>c.id),'__summary__'];
        const renderSpeakerBadge = (role: string) =>
          role === 'professional' ? (
            <span aria-hidden="true" className="w-7 h-7 rounded-full bg-[#0D7A82] text-white text-xs font-extrabold inline-flex items-center justify-center shrink-0">+</span>
          ) : (
            <span aria-hidden="true" className="w-7 h-7 rounded-full bg-[#FEF3C7] border border-[#E5C77B] text-[#92400E] text-xs font-extrabold inline-flex items-center justify-center shrink-0">P</span>
          );
        return <div tabIndex={-1} className="consultation-workspace space-y-3">
          {centreCount>0&&<div className="flex flex-wrap gap-2" role="group" aria-label={eu?'Ariketa bilduma':'Colección de ejercicios'}>
            {['','centre'].map(value=><button type="button" key={value} aria-pressed={filters.collection===value}
              onClick={()=>change({...initialFilters,collection:value})}
              className={'min-h-11 rounded-xl border px-3 text-sm font-bold '+(filters.collection===value?'bg-[#095C63] text-white border-[#095C63]':'bg-white text-[#095C63] border-[#BCDDE0]')}>
              {value?(eu?'Osasun-zentroko egunerokoa':'El día a día en el centro de salud'):(eu?'Ariketa guztiak':'Todos los ejercicios')}
            </button>)}
          </div>}
          <details className="rounded-xl border border-[#BCDDE0] bg-[#F4FAFA] px-3" data-testid="kontsulta-filters">
            <summary className="min-h-11 py-3 cursor-pointer text-sm font-bold text-[#095C63]">
              {eu?'Iragazkiak':'Filtros'}
              {filters.area&&' · '+(areas[filters.area]?.[eu?0:1]||filters.area)}
              {filters.topic&&' · '+topics[filters.topic][eu?0:1]}
              {filters.level&&' · '+filters.level}
              {filters.state&&' · '+stateLabels[filters.state][eu?0:1]}
            </summary>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {field('area',eu?'Arloa':'Ámbito',areaCodes,areas)}
              {field('topic',eu?'Egoera mota':'Tipo de situación',topicCodes,topics)}
              {levels.length>1&&field('level',eu?'Maila orientagarria':'Nivel orientativo',levels,{})}
              {field('state',eu?'Egoera':'Estado',Object.keys(stateLabels),stateLabels)}
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-[#095C63]">
              <button type="button" className="min-h-11" disabled={!selected} onClick={()=>change(initialFilters)}>{eu?'Garbitu iragazkiak':'Limpiar filtros'}</button>
              {filters.state&&<button type="button" className="min-h-11" onClick={()=>change(filters)}>{eu?'Eguneratu zerrenda':'Actualizar lista'}</button>}
            </div>
          </details>
          {!cards.length?<button className="min-h-11 text-sm font-bold" type="button" onClick={()=>change(initialFilters)}>{eu?'Ez dago ariketarik. Ikusi guztiak':'Sin ejercicios. Ver todos'}</button>:<>
          <nav aria-label={lang==='eu'?'Ariketen nabigazioa':'Navegación de ejercicios'} className="flex items-center gap-2 min-w-0 max-w-full">
            <button type="button" className="shrink-0 rounded-xl border border-[#BCDDE0] bg-white min-h-11 min-w-11 disabled:opacity-40" disabled={index<=0} onClick={()=>navigate(navIds[index-1])} aria-label={lang==='eu'?'Aurreko ariketa':'Ejercicio anterior'}>←</button>
            <div className="flex-1 min-w-0 overflow-hidden"><select aria-label={lang==='eu'?'Ariketa':'Ejercicio'} className="block min-w-0 w-full max-w-full min-h-11 rounded-xl border border-[#BCDDE0] bg-white p-2 text-sm" value={navIds[index]} onChange={e=>navigate(e.target.value)}>
              {cards.map((c,i)=><option key={c.id} value={c.id}>{i+1}/{cards.length} · {lang==='eu'?c.title_eu:c.title_es} · {status(c.id)}</option>)}
              <option value="__summary__">{summaryLabel}</option>
            </select></div>
            <button type="button" className="shrink-0 rounded-xl border border-[#BCDDE0] bg-white min-h-11 min-w-11 disabled:opacity-40" disabled={consultationSummary} onClick={()=>navigate(navIds[index+1])} aria-label={lang==='eu'?'Hurrengo ariketa':'Ejercicio siguiente'}>→</button>
          </nav>
          <div data-testid="kontsulta-progress" className="flex flex-wrap justify-between items-center gap-2 text-sm font-semibold text-[#51646F]">
            <span>{lang==='eu'?'Erantzunda':'Respondidas'}: {answeredCount}/{cards.length} · {lang==='eu'?'Zuzenak':'Correctas'}: {correctCount}/{cards.length}</span>
            {!consultationSummary&&<button type="button" onClick={()=>navigate('__summary__')} className="underline text-[#0D7A82]">{summaryLabel}</button>}
          </div>
          <progress className="conversation-meter" value={correctCount} max={cards.length}
            aria-label={eu?'Erantzun zuzenak':'Respuestas correctas'}/>
          {consultationSummary&&<div className="conversation-review">
              <button type="button" data-testid="kontsulta-next-block" onClick={()=>{
                setBatch({seed:Math.random().toString(36),avoid:cards.map(c=>c.scenarioCode)});
                setFilters({...filters,state:''});setFilterAnswers({});navigate('');
              }}>{eu?'Beste bloke bat':'Otro bloque'}</button>
              {answeredCount>correctCount&&<button type="button" onClick={()=>change({...filters,state:'review'})}>
                {eu?'Berrikusi akatsak':'Revisar errores'} · {answeredCount-correctCount}
              </button>}
              {answeredCount<cards.length&&<button type="button" onClick={()=>navigate(cards.find(c=>!answers[c.id])!.id)}>
                {eu?'Jarraitu erantzun gabeekin':'Continuar pendientes'} · {cards.length-answeredCount}
              </button>}
            </div>}
          {consultationSummary?<section data-testid="kontsulta-summary" className="rounded-2xl border-2 border-[#DCE2E5] p-4 space-y-3">
            <h3 className="text-lg font-bold">{lang==='eu'?'Saioaren laburpena':'Resumen de la partida'}</h3>
            <p>{correctCount}/{cards.length} {lang==='eu'?'zuzenak':'correctas'} · {answeredCount-correctCount} {lang==='eu'?'berrikusteko':'por revisar'} · {cards.length-answeredCount} {lang==='eu'?'erantzun gabe':'sin responder'}</p>
            <div className="grid gap-2 sm:grid-cols-2">{cards.map((c,i)=><button type="button" key={c.id} onClick={()=>navigate(c.id)} className="text-left rounded-lg border border-[#DCE2E5] p-2 min-h-11 hover:border-[#0D7A82]"><strong>{i+1}. {lang==='eu'?c.title_eu:c.title_es}</strong><span className="block text-xs text-[#51646F]">{status(c.id)}</span></button>)}</div>
          </section>:cards.filter(c=>c.id===visibleId).map(card=>{
          const idx=index;
          const correct=consultationResults[card.id]==='correct';
          return <section key={card.id} data-testid="kontsulta-card" className={'rounded-2xl border-2 bg-white p-4 sm:p-5 space-y-3 '+(correct?'border-[#15805E]':'border-[#DCE2E5]')}>
            <header className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0D7A82]">{idx+1}/{cards.length} · {card.level} · {areas[card.sourceCode]?.[eu?0:1]||(eu?'Komunikazio-egoera':'Situación comunicativa')}</p>
                <span className="rounded-full bg-[#FBF7F0] border border-[#E2D9C8] px-2.5 py-0.5 text-[10px] font-semibold text-[#51646F]">{lang==='eu'?'Hizkuntza-ariketa (ez diagnostikoa)':'Práctica lingüística (no diagnóstico)'}</span>
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">{lang==='eu'?card.title_eu:card.title_es}</h3>
              <p className="text-sm text-[#51646F]">{lang==='eu'?card.context_eu:card.context_es}</p>
            </header>
            {card.turns.length>1&&<details className="consultation-history space-y-2" open={!phone||healthCentre(card.scenarioCode)}><summary className="text-xs font-semibold cursor-pointer">{lang==='eu'?'Elkarrizketa osoa':'Conversación completa'}</summary><div className="space-y-2 pt-2">{card.turns.slice(0,-1).map(turn=><div key={turn.id} className={'flex items-start gap-2.5 max-w-[95%] '+(turn.role==='professional'?'ml-auto flex-row-reverse':'')}>
              {renderSpeakerBadge(turn.role)}
              <div className={'p-3 rounded-2xl border text-sm '+(turn.role==='professional'?'bg-[#E6F5F6] border-[#BCDDE0]':'bg-[#FBF7F0] border-[#E2D9C8]')}><p className="text-[11px] font-bold text-[#51646F] mb-0.5">{lang==='eu'?turn.speaker_eu:turn.speaker_es}</p><p lang="eu">{turn.text_eu}</p></div>
            </div>)}</div></details>}
            {card.turns.slice(-1).map(turn=><div key={turn.id} className={'flex items-start gap-2.5 '+(turn.role==='professional'?'ml-auto max-w-[95%] flex-row-reverse':'max-w-[95%]')}>
              {renderSpeakerBadge(turn.role)}
              <div className={'rounded-2xl border p-3 text-sm '+(turn.role==='professional'?'bg-[#E6F5F6] border-[#BCDDE0]':'bg-[#FBF7F0] border-[#E2D9C8]')}><p className="text-[11px] font-bold text-[#51646F] mb-0.5">{lang==='eu'?turn.speaker_eu:turn.speaker_es}</p><p lang="eu">{turn.text_eu}</p></div>
            </div>)}
            {(correct||showSolutions)&&<div className="ml-auto max-w-[95%] flex items-start gap-2.5 flex-row-reverse">
              {renderSpeakerBadge('professional')}
              <div className="flex-1 rounded-2xl border-2 border-dashed border-[#0D7A82] bg-[#E6F5F6]/40 p-3 text-sm"><p className="text-[11px] font-bold text-[#0D7A82] mb-0.5">{lang==='eu'?card.target_speaker_eu:card.target_speaker_es}</p><p lang="eu" className="font-semibold">{correct||showSolutions?card.answer:'…'}</p></div>
            </div>}
            <TurnTranslation turns={card.turns} lang={lang}/>
            <p className="font-bold text-[#1B2A32]">{lang==='eu'?card.prompt_eu:card.prompt_es}</p>
            <div className="space-y-2">{card.options.map((option,i)=>{
              const picked=answers[card.id]===option,ok=option===card.answer;
              return <button key={option} type="button" aria-pressed={picked} disabled={correct||showSolutions} onClick={()=>{
                const next={...answers,[card.id]:option};setAnswers(next);setGrade(null);
                if(ok){awardComboHit(card.id);setLastFeedback({tone:'good',text:lang==='eu'?'Erantzun zuzena.':'Respuesta correcta.'});if(gradeGame(game,next).scorePct===100)finalizeCheck(next);}
                else{markAssisted(card.id);setLastFeedback({tone:'warn',text:lang==='eu'?'Berrikusi galderaren helburua eta saiatu beste aukera batekin.':'Revisa el objetivo comunicativo e intenta otra formulación.'});}
              }} className={'w-full text-left rounded-xl border-2 px-4 py-3 flex items-center gap-2.5 cursor-pointer transition-colors '+((correct||showSolutions)&&ok?'border-[#15805E] bg-[#E6F6F0]':picked?'border-[#B45309] bg-[#FEF3C7]':'border-[#DCE2E5] bg-white hover:border-[#0D7A82]')}><strong>{String.fromCharCode(65+i)}.</strong><span className="flex-1" lang="eu">{option}</span>{(correct||showSolutions)&&ok&&<span className="font-extrabold text-[#15805E]" aria-label={lang==='eu'?'Zuzena':'Correcta'}>✓</span>}{picked&&!ok&&<span className="font-extrabold text-[#B45309]" aria-label={lang==='eu'?'Okerra':'Incorrecta'}>×</span>}</button>;
            })}</div>
            {answers[card.id]&&!correct&&!showSolutions&&<p role="status" className="rounded-xl border border-[#E5C77B] p-3 bg-[#FEF3C7] text-sm font-semibold text-[#78350F]">{lang==='eu'?'Saiatu berriro. Kontuan hartu helburua. ':'Inténtalo de nuevo. Ten en cuenta el objetivo. '}{lang==='eu'?card.objective_eu:card.objective_es}</p>}
            {(correct||showSolutions)&&<div role="status" className="rounded-xl border border-[#A7D7C5] p-3.5 bg-[#E6F6F0] text-sm space-y-1"><strong className="text-[#065F46]">{correct?(lang==='eu'?'Erantzun zuzena · Azalpen linguistikoa':'Respuesta correcta · Por qué es adecuada'):(lang==='eu'?'Azalpen linguistikoa':'Explicación lingüística')}</strong><p className="text-[#1B2A32]">{lang==='eu'?card.explanation_eu:card.explanation_es}</p></div>}
            {(correct||showSolutions)&&<ConversationPractice lang={lang} prompt={card.turns.at(-1)?.text_eu||card.prompt_eu}
              answer={card.answer} translation={card.answer_es}/>}
            <button type="button" onClick={()=>navigate(navIds[index+1])} className="w-full min-h-11 rounded-xl border-2 border-[#0D7A82] bg-[#E6F5F6] text-[#0D7A82] font-bold p-3 cursor-pointer hover:bg-[#0D7A82] hover:text-white transition-colors">{index===cards.length-1?summaryLabel:(lang==='eu'?'Hurrengo ariketa →':'Siguiente ejercicio →')}</button>
            <p className="text-xs text-[#51646F]"><a href={card.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{card.source}</a> · {card.origin==='literal'?(lang==='eu'?'Literala':'Literal'):(lang==='eu'?'Egokitua':'Adaptado')}</p>
          </section>;
        })}
          </>}
      </div>;
      })()}

      {/* ==================== 12. OSASUN ESPEDIENTEA (DETECTIVE CASE FILE) ==================== */}
      {board.kind === 'osasun_espedientea' && (
        <div className="dossier-workspace space-y-3">
          <ActivityPager ids={taskIds} active={activeTask} onChange={setActiveTaskId} lang={lang}/>
          <p className="text-xs font-semibold text-[#51646F] border-b-2 border-[#F1E8D8] pb-3">
            {lang === 'eu' ? board.disclaimer_eu : board.disclaimer_es}
          </p>
          {board.tasks.map((task, idx) => {
            const isDone = verifiedCorrectKeys.has(task.id);
            return (
              <div
                key={task.id}
                hidden={hiddenTask(task.id)}
                className={`p-3 rounded-2xl bg-white border-2 ${statusBorder(task.id)} space-y-3`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-mono text-[#B45309] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'eu' ? `Pista #${idx + 1}` : `Pista #${idx + 1}`}
                  </span>
                  {isDone ? (
                    <span className="font-mono text-xs font-extrabold text-[#15805E]">
                      {lang === 'eu' ? 'ARGITUTA ✓' : 'RESUELTO ✓'}
                    </span>
                  ) : (
                    statusText(task.id)
                  )}
                </div>
                <p className="font-display text-base font-bold text-[#1B2A32]">
                  {lang === 'eu' ? task.prompt_eu : task.prompt_es}
                </p>
                <blockquote className="text-sm text-[#51646F] italic bg-[#FBF7F0] px-4 py-3 rounded-xl border-2 border-[#E2D9C8]">
                  «{lang === 'eu' ? task.contextExcerpt_eu : task.contextExcerpt_es}»
                </blockquote>
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label={lang === 'eu' ? `Espedientea ${idx + 1}` : `Caso ${idx + 1}`}
                    value={showSolutions ? task.answer : answers[task.id] || ''}
                    onChange={(e) => setField(task.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (isSingleItemCorrect(game, task.id, answers[task.id] || '')) {
                          awardComboHit(task.id);
                          const probe = gradeGame(game, answers);
                          if (probe.scorePct === 100) finalizeCheck(answers);
                        } else {

                          triggerShake(`case-${task.id}`);
                        }
                      }
                    }}
                    className={`studio-input min-w-0 flex-1 px-3.5 py-2.5 text-sm font-bold ${
                      shakeKey === `case-${task.id}` ? 'animate-shake' : ''
                    }`}
                    placeholder={lang === 'eu' ? 'Idatzi erantzuna...' : 'Escribe la respuesta y pulsa Enter...'}
                  />
                </div>
                {(showSolutions || isDone) && (
                  <p className="text-xs font-semibold text-[#15805E]">
                    {lang === 'eu' ? task.explanation_eu : task.explanation_es}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      {phone&&controls}
    </div>
  );
}
