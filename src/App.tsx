import {hasReview} from './data/lexicon/origin';
import {ContinueGames} from './components/ContinueGames';
import {readSave,savePoint,savesEnabled,type Slot} from './storage/resume';
import {boardSlot,type BoardSave} from './storage/boardSave';
import {isWorkshop,CrosswordAccess,StudioAccess,useClubProfile} from './components/StudioAccess';
import { reviewSelection } from './data/training';
import type { DailyEvidence } from './data/egunero';
import { BookOpen, Grid3X3, House, Printer, Trophy, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSection,
  CorpusSnapshot,
  EditorialState,
  GameInstance,
  GameType,
  MagazineIssue,
  OposikConnectionConfig,
  PrintSettings,
  UILang,
} from './types/osasun';
import {
  allGroupIds,
  createEmptyCorpus,
  getStoredOposikConfig,
  resolveStudyScopes,
  scopeFromGameConfig,
  loadCorpus,
  saveOposikConfig,
} from './data/oposikAdapter';
import {
  clearCachedCorpus,
  isCachedCorpusStale,
  loadCachedCorpus,
  saveCachedCorpus,
} from './storage/corpusCache';
import { nowMs, observeWebVitals, recordPerfField } from './utils/perfMetrics';
import {
  findNewlyUnlockedAchievements,
  getTodayIsoDate,
  loadPlayerProgress,
  recordCompletedGame,
  recordCompletedMarathon,
  savePlayerProgress,
  type PlayerAchievement,
  type PlayerProgress,
} from './storage/playerProgress';
import {
  extractDiscoveredWordsFromGame,
  loadDiscoveredWords,
  mergeDiscoveredWords,
  saveDiscoveredWords,
  toggleWordDifficult,
  type DiscoveredWordRecord,
} from './storage/discoveredWords';
import {
  addDaysIso,
  evaluateSpacedReview,
  loadSrsStore,
  recordDifficultInSrs,
  recordGameReviewInSrs,
  saveSrsStore,
  type SrsStore,
} from './storage/spacedRepetition';
import {
  applyReduceMotionToDocument,
  applyThemeToDocument,
  loadReduceMotionPreference,
  loadThemePreference,
  saveReduceMotionPreference,
  saveThemePreference,
  type ThemePreference,
} from './storage/themePreference';
import {
  loadWeeklyGoal,
  saveWeeklyGoal,
  type WeeklyGoalConfig,
} from './storage/weeklyGoals';
import {
  createEmptyTelemetry,
  loadLearningTelemetry,
  recordGameCompletionEvent,
  recordGameStartEvent,
  saveLearningTelemetry,
  type LearningTelemetryStore,
} from './storage/learningTelemetry';
import type { MissionAction } from './storage/learningMissions';
import {
  hasStoredLastPlayGame,
  loadGameDraft,
  saveLastActivePlayGame,
} from './storage/gameDraftLight';
import type { ChallengeSpec } from './utils/challengeLink';
import {
  parseAppRouteFromSearch,
  syncBrowserUrlForRoute,
  type VisualTabMode,
} from './utils/urlState';
import type { MarathonRunState } from './utils/marathonEngine';
import { GAME_CATALOG, getGameMeta, isAvailableGame, UI_COPY } from './i18n/translations';
import { publicSourceText } from './utils/publicText';
import { OsahitzLogo } from './components/OsahitzLogo';
import { AchievementToast } from './components/AchievementToast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SectionSkeleton, StatusBanner, ThemeToggle } from './components/ui/OsahitzUI';
import { HomeView } from './components/HomeView';
import { chooseResumableGame, quickGameCount } from './utils/learningNavigation';
import type { SolvedMetrics } from './components/GameBoardInteractive';
import { loadLexikoBookmarks, saveLexikoBookmarks, toggleLexikoBookmark } from './storage/lexikoBookmarks';
import { usePhoneLayout, useKeyboardOpen } from './utils/deviceLayout';

const Training = lazy(()=>import('./components/Training').then(m=>({default:m.Training})));
const EguneroView = lazy(() => import('./components/EguneroView').then((m) => ({ default: m.EguneroView })));
const GameCatalogView = lazy(() => import('./components/GameCatalogView').then((m) => ({ default: m.GameCatalogView })));
const ProgressView = lazy(() => import('./components/ProgressView').then((m) => ({ default: m.ProgressView })));
const GameGeneratorView = lazy(() => import('./components/GameGeneratorView').then((m) => ({ default: m.GameGeneratorView })));
const PlayOnlineView = lazy(() => import('./components/PlayOnlineView').then((m) => ({ default: m.PlayOnlineView })));
const MagazineBuilderView = lazy(() => import('./components/MagazineBuilderView').then((m) => ({ default: m.MagazineBuilderView })));
const LibraryView = lazy(() => import('./components/LibraryView').then((m) => ({ default: m.LibraryView })));
const VocabularySelectorView = lazy(() => import('./components/VocabularySelectorView').then((m) => ({ default: m.VocabularySelectorView })));
const StudentDictionaryView = lazy(() => import('./components/StudentDictionaryView').then((m) => ({ default: m.StudentDictionaryView })));
const VisualLibraryView = lazy(() => import('./components/VisualLibraryView').then((m) => ({ default: m.VisualLibraryView })));
const EditorialReviewView = lazy(() => import('./components/EditorialReviewView').then((m) => ({ default: m.EditorialReviewView })));
const PrintSettingsView = lazy(() => import('./components/PrintSettingsView').then((m) => ({ default: m.PrintSettingsView })));

const INITIAL_PRINT_SETTINGS: PrintSettings = {
  collectionName: 'Osahitz',
  format: 'A4',
  colorMode: 'editorial',
  showProvenance: true,
  showDifficulty: true,
  showSpecialty: true,
  showWritingGuides: true,
  fontScale: 'standard',
  issuePrefix: 'OJS',
};

const loadEnginesRegistry = () => import('./engines/registry');
const SignGame=lazy(()=>import('./components/SignGame').then(m=>({default:m.SignGame})));
const QuickGames=lazy(()=>import('./components/QuickGames').then(m=>({default:m.QuickGames})));
const PlayerBadge=lazy(()=>import('./components/Centres').then(m=>({default:m.PlayerBadge})));
const KontsultaView=lazy(()=>import('./kontsulta/KontsultaView'));
const CentreGate=lazy(()=>import('./components/Centres').then(m=>({default:m.CentreGate})));
function Portal({section,go,lang,children}:{section:AppSection;go:(section:AppSection)=>void;lang:UILang;children:import('react').ReactNode}){
  if(!['kontsulta','play','daily','word','soup','rebus','signs','league','visual'].includes(section))return <>{children}</>;
  return <CentreGate key={section} section={section} lang={lang} go={go}>{children}</CentreGate>;
}
const loadWordleEngine = () => import('./engines/newGames');
const loadEditorialLib = () => import('./storage/editorialLibrary');
const loadChallengeLib = () => import('./utils/challengeLink');
const loadMarathonLib = () => import('./utils/marathonEngine');
const loadBackupLib = () => import('./storage/progressBackup');
const loadGameDraftsLib = () => import('./storage/gameDrafts');

export default function App({ corpusLoader = loadCorpus }: { corpusLoader?: typeof loadCorpus } = {}) {
  const phoneLayout=usePhoneLayout();
  const keyboardOpen=useKeyboardOpen(phoneLayout);
  const [initialRoute] = useState(() =>
    typeof window !== 'undefined' ? parseAppRouteFromSearch(window.location.search) : null
  );
  const [routeRevision,refreshRoute]=useState(0);
  const pendingRouteGameRef = useRef<GameType | null>(
    initialRoute?.section === 'play' && initialRoute.gameType ? initialRoute.gameType : null
  );
  const lang:UILang='eu';
  const {player,offline,canEdit}=useClubProfile();
  const crosswordAccess=!offline&&player?.canPrintCrosswords===true;
  const quickSession=useMemo<import('./components/QuickGames').QuickSession>(()=>({}),[player?.alias]);
  const conversationSession=useMemo(()=>({}),[player?.alias]);
  const [requestedSection, setSection] = useState<AppSection>(() => initialRoute?.section || 'home');
  const section=!canEdit&&isWorkshop(requestedSection)?'home':requestedSection;
  useEffect(()=>{if(section!==requestedSection)setSection(section);},[section,requestedSection]);
  const [visualStart, setVisualStart] = useState<VisualTabMode>(() => initialRoute?.visualMode || 'dictionary');
  const [visualReturn, setVisualReturn] = useState<AppSection>('dictionary');
  const [visualQuery, setVisualQuery] = useState<string>(() =>
    initialRoute?.section === 'visual' ? initialRoute.query || '' : ''
  );
  const [dictionaryQuery, setDictionaryQuery] = useState<string>(() =>
    initialRoute?.section === 'dictionary' ? initialRoute.query || '' : ''
  );
  const [focusMode, setFocusMode] = useState(false);
  const [corpus, setCorpus] = useState<CorpusSnapshot>(() => createEmptyCorpus());
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const [corpusLoading, setCorpusLoading] = useState(true);
  const [corpusRefreshing, setCorpusRefreshing] = useState(false);
  const [corpusRetryNonce, setCorpusRetryNonce] = useState(0);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [printSettings, setPrintSettings] = useState<PrintSettings>(INITIAL_PRINT_SETTINGS);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadPlayerProgress());

  const [savedGames, setSavedGames] = useState<GameInstance[]>([]);
  const [savedMagazines, setSavedMagazines] = useState<MagazineIssue[]>([]);
  const editorialHydratedRef = useRef(false);

  const [selectedGameType, setSelectedGameType] = useState<GameType>('gurutzegrama');
  const [activeGeneratorGame, setActiveGeneratorGame] = useState<GameInstance | null>(null);
  const [activePlayGame, setActivePlayGame] = useState<GameInstance | null>(null);
  const [storedLastPlayGame, setStoredLastPlayGame] = useState<GameInstance | null>(null);
  const lastPlayHydratedRef = useRef(!hasStoredLastPlayGame());
  const [globalExcludedCodes, setGlobalExcludedCodes] = useState<string[]>([]);
  const [selectedThemeGroupId, setSelectedThemeGroupId] = useState<string>('all');
  const hasChallengeParam = typeof window !== 'undefined' && /[?&]challenge=/.test(window.location.search);
  const [incomingChallenge, setIncomingChallenge] = useState<ChallengeSpec | null>(null);
  const [marathonRun, setMarathonRun] = useState<MarathonRunState | null>(null);
  const [discoveredWords, setDiscoveredWords] = useState<DiscoveredWordRecord[]>(() =>
    loadDiscoveredWords()
  );
  const [themePref, setThemePref] = useState<ThemePreference>(() => loadThemePreference());
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => loadReduceMotionPreference());
  const [weeklyGoal, setWeeklyGoal] = useState<WeeklyGoalConfig>(() => loadWeeklyGoal());
  const [telemetry, setTelemetry] = useState<LearningTelemetryStore>(() => {
    const loaded = loadLearningTelemetry();
    saveLearningTelemetry(loaded);
    return loaded;
  });
  const trackGameStart = (gameType: GameType, opts?: { isSpacedReview?: boolean; scopeGroupId?: string }) => {
    setTelemetry((prev) => {
      const next = recordGameStartEvent(prev, gameType, opts);
      saveLearningTelemetry(next);
      return next;
    });
  };
  const [srsStore, setSrsStore] = useState<SrsStore>(() => loadSrsStore());
  const srsSummary = useMemo(() => evaluateSpacedReview(srsStore, discoveredWords), [srsStore, discoveredWords]);
  const reviewDialog=useRef<HTMLDialogElement>(null);
  const [dictionaryReview,setDictionaryReview]=useState(false);
  const [reviewBatch,setReviewBatch]=useState<CorpusSnapshot['entries']>([]);
  const dueEntries = useMemo(()=>section==='home'||section==='progress'
    ?reviewSelection(corpus,srsSummary.dueWords.map(w=>w.code),globalExcludedCodes):[],
    [corpus,section,srsSummary,globalExcludedCodes]);
  const tomorrowReviewCount = useMemo(
    () => evaluateSpacedReview(srsStore, discoveredWords, addDaysIso(getTodayIsoDate(), 1)).dueWords.length,
    [srsStore, discoveredWords]
  );
  const [lexikoBookmarks, setLexikoBookmarks] = useState<string[]>(() => loadLexikoBookmarks());
  const [dictionaryPracticeScopes, setDictionaryPracticeScopes] = useState<string[]>([]);
  const [dictionaryReturnCode, setDictionaryReturnCode] = useState<string | null>(null);
  const [localSearch,setLocalSearch]=useState('');
  const [fromDaily,setFromDaily]=useState(false);
  const [dictionaryFocusCode, setDictionaryFocusCode] = useState<string | undefined>();
  const [toastAchievements, setToastAchievements] = useState<PlayerAchievement[]>([]);

  // Validate and hydrate stored in-progress play game ONLY if one exists in localStorage.
  useEffect(() => {
    if(savesEnabled()){lastPlayHydratedRef.current=true;return;}
    if (!hasStoredLastPlayGame()) return;
    let cancelled = false;
    void loadGameDraftsLib().then(({ loadLastActivePlayGame }) => {
      if (cancelled) return;
      const last = loadLastActivePlayGame<GameInstance>();
      lastPlayHydratedRef.current = true;
      setStoredLastPlayGame(last);
      if (last && last.gameType !== 'hitz_ezkutua' && isAvailableGame(last.gameType)) {
        setActivePlayGame((prev) => prev || last);
      }
    });
    return () => { cancelled = true; };
  }, []);

  // Hydrate Print Studio library only when needed (keeps visualLexicon & engines out of Home first paint).
  useEffect(() => {
    const needsStudio = canEdit && (isWorkshop(section) || section==='play');
    if (!needsStudio || editorialHydratedRef.current) return;
    editorialHydratedRef.current = true;
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      const games = localEditorialStorage.listGames();
      setSavedGames(games);
      setSavedMagazines(localEditorialStorage.listMagazines());
      setPrintSettings(localEditorialStorage.loadPrintSettings());
      setActiveGeneratorGame((prev) => prev || games.find((g) => isAvailableGame(g.gameType)) || null);
      setActivePlayGame((prev) => prev || games.find((g) => g.gameType !== 'hitz_ezkutua' && isAvailableGame(g.gameType)) || null);
    });
  }, [section,canEdit]);

  // Passively warm game engines once the browser is idle after initial paint.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warm = () => {
      void loadEnginesRegistry();
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toastAchievements.length) return;
    const timer = window.setTimeout(() => setToastAchievements([]), 6500);
    return () => window.clearTimeout(timer);
  }, [toastAchievements]);

  useEffect(() => {
    if (!lastPlayHydratedRef.current) return;
    if (activePlayGame?.gameType === 'hitz_ezkutua') return; // Daily answers are loaded afresh, not stored as a reusable game.
    if (activePlayGame?.configSnapshot) setSelectedThemeGroupId(scopeFromGameConfig(activePlayGame.configSnapshot));
    // Hiding a retired draft must not erase it from local storage.
    if (!activePlayGame) {
      if (storedLastPlayGame && !isAvailableGame(storedLastPlayGame.gameType)) return;
      return;
    }
    try {
      saveLastActivePlayGame(activePlayGame);
      setStoredLastPlayGame(activePlayGame);
    }
    catch (error) { setApplicationError(error instanceof Error ? error.message : 'No se pudo guardar la partida en curso.'); }
  }, [activePlayGame, storedLastPlayGame]);

  useEffect(() => {
    let cancelled = false;
    observeWebVitals();
    let parsedChallenge: ChallengeSpec | null = incomingChallenge;

    const restoreIncoming = async (targetCorpus: CorpusSnapshot, spec: ChallengeSpec | null) => {
      if (!spec) return;
      try {
        if (spec.gameType === 'hitz_ezkutua' || !isAvailableGame(spec.gameType)) {
          throw new Error('Joko hau ez dago erabilgarri / Este juego no está disponible.');
        }
        const { restoreChallengeGame } = await loadChallengeLib();
        const restored = await restoreChallengeGame(targetCorpus, spec);
        if (!cancelled) setActivePlayGame(restored);
      } catch (error) {
        if (!cancelled) {
          setActivePlayGame(null);
          setApplicationError(error instanceof Error ? error.message : 'No se ha podido verificar este reto.');
        }
      }
    };

    const syncActiveWordleGuesses = (freshCorpus: CorpusSnapshot) => {
      void loadWordleEngine().then(({ wordleDictionary }) => {
        if (cancelled) return;
        setActivePlayGame((prev) => {
          if (!prev || prev.board.kind !== 'hitz_ezkutua') return prev;
          const nextAllowed = [...new Set([...prev.board.allowedGuesses,prev.board.word,...wordleDictionary(freshCorpus,prev.board.length)])];
          if (nextAllowed.length === prev.board.allowedGuesses.length) return prev;
          return {
            ...prev,
            board: {
              ...prev.board,
              allowedGuesses: nextAllowed,
            },
          };
        });
      });
    };

    const runLoad = async () => {
      if (hasChallengeParam && !parsedChallenge) {
        const { parseChallengeFromSearch } = await loadChallengeLib();
        parsedChallenge = parseChallengeFromSearch(window.location.search);
        if (!cancelled && parsedChallenge) {
          setIncomingChallenge(parsedChallenge);
          setSection('play');
          setActivePlayGame(null);
          if (parsedChallenge.config) setSelectedThemeGroupId(scopeFromGameConfig(parsedChallenge.config));
          else if (parsedChallenge.groupId) setSelectedThemeGroupId(parsedChallenge.groupId);
        }
      }

      const isDefaultLoader = corpusLoader === loadCorpus;
      const liveConfig = isDefaultLoader ? getStoredOposikConfig() : null;
      let apply=(snapshot:CorpusSnapshot)=>snapshot;
      if(isDefaultLoader&&liveConfig?.url){
        try {
          apply=(await import('./data/lexicon/education')).applyRelease;
        } catch {
          // A disconnected device may only have the previous assets cached.
          // Keep the original bank and in-flight sessions available.
        }
      }
      if(cancelled)return;
      let cachedHit: Awaited<ReturnType<typeof loadCachedCorpus>> = null;

      if (isDefaultLoader && liveConfig?.url) {
        const cacheStart = nowMs();
        cachedHit = await loadCachedCorpus(liveConfig.url);
        if (cancelled) return;
        recordPerfField('cacheReadMs', nowMs() - cacheStart);
        recordPerfField('cacheHit', Boolean(cachedHit));
        if (cachedHit) {
          setCorpus(apply(cachedHit.corpus));
          setCorpusLoading(false);
          setCorpusRefreshing(true);
          if (parsedChallenge) {
            void restoreIncoming(apply(cachedHit.corpus), parsedChallenge);
          }
        }
      }

      try {
        const { corpus: loaded, warning } = isDefaultLoader
          ? await loadCorpus(undefined, {
              onCoreReady: (coreCorpus) => {
                if (cancelled || cachedHit) return;
                setCorpus(apply(coreCorpus));
                setCorpusLoading(false);
                setCorpusRefreshing(true);
              },
            })
          : await corpusLoader();

        if (cancelled) return;

        if (cachedHit && loaded.sourceMode !== 'oposik') {
          const cachedDate = cachedHit.meta.updatedAt.slice(0, 10);
          const staleFlag = isCachedCorpusStale(cachedHit.meta);
          setConnectionWarning(
            staleFlag
              ? `Konexiorik gabe: cache lokala erabiltzen (${cachedDate}, eguneratzea gomendatua) / Sin conexión: usando copia local del ${cachedDate} (pendiente de actualizar).`
              : `Konexiorik gabe: cache lokala erabiltzen (${cachedDate}) / Sin conexión: usando copia local del ${cachedDate}.`
          );
          return;
        }

        setCorpus(apply(loaded));
        setConnectionWarning(warning || null);
        syncActiveWordleGuesses(apply(loaded));

        if (isDefaultLoader && liveConfig?.url && loaded.sourceMode === 'oposik') {
          void saveCachedCorpus(liveConfig.url, loaded);
        }

        if (parsedChallenge && !cachedHit) {
          await restoreIncoming(apply(loaded), parsedChallenge);
        }
      } catch (error) {
        if (!cancelled) {
          if (cachedHit) {
            const cachedDate = cachedHit.meta.updatedAt.slice(0, 10);
            setConnectionWarning(
              `Konexiorik gabe: cache lokala erabiltzen (${cachedDate}) / Sin conexión: usando copia local del ${cachedDate}.`
            );
          } else {
            setApplicationError(error instanceof Error ? error.message : 'No se pudo cargar el corpus.');
          }
        }
      } finally {
        if (!cancelled) {
          setCorpusLoading(false);
          setCorpusRefreshing(false);
        }
      }
    };

    void runLoad();
    return () => { cancelled = true; };
    // The incoming link is read once on initial navigation; retries re-run via corpusRetryNonce.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpusRetryNonce]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const titles:Partial<Record<AppSection,string>>={
      kontsulta:'Kontsulta',daily:'Eguneko erronka',catalog:'Jokoak',dictionary:'Hiztegia',visual:'Iruditegia',
      progress:'Aurrerapena',league:'Zentroen liga',soup:'Letra-zopa',rebus:'Hieroglifoak',signs:'Ondo idatzita?',
      word:'Hitz ezkutua',play:'Jolastu',generator:'Tailerra',
    };
    document.title=titles[section]?titles[section]+' · Osahitz':'Osahitz · Osasun arloko euskara jolasen bidez';
  }, [lang,section]);

  useEffect(() => {
    saveThemePreference(themePref);
    applyThemeToDocument(themePref);
    if (themePref !== 'auto' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (ev: MediaQueryListEvent) => applyThemeToDocument('auto', ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [themePref]);

  useEffect(() => {
    saveReduceMotionPreference(reduceMotion);
    applyReduceMotionToDocument(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    if (!focusMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode]);

  const t = UI_COPY[lang];

  const handleSaveGame = (game: GameInstance) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedGames(localEditorialStorage.saveGame(game));
    });
  };

  const handleRegisterGeneratedGames = (gamesToAdd: GameInstance[]) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      const imported = localEditorialStorage.importLibraryBundle(gamesToAdd, []);
      setSavedGames(imported.games);
    });
  };

  const handleDuplicateGame = (game: GameInstance) => {
    const clone: GameInstance = {
      ...game,
      id: `${game.id.split('-')[0]}-${Date.now().toString(36).slice(-6).toUpperCase()}`,
      title: `${game.title} (${lang === 'eu' ? 'kopia' : 'copia'})`,
      editorialState: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveGeneratorGame(clone);
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedGames(localEditorialStorage.saveGame(clone));
    });
  };

  const handleDeleteGame = (id: string) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedGames(localEditorialStorage.deleteGame(id));
      setSavedMagazines(localEditorialStorage.listMagazines());
    });
  };

  const handleSaveMagazine = (issue: MagazineIssue) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedMagazines(localEditorialStorage.saveMagazine(issue));
    });
  };

  const handleDeleteMagazine = (id: string) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedMagazines(localEditorialStorage.deleteMagazine(id));
    });
  };

  const handleUpdateEditorial = (gameId: string, state: EditorialState, notes: string) => {
    const target = savedGames.find((g) => g.id === gameId);
    if (!target) return;
    const updated: GameInstance = {
      ...target,
      editorialState: state,
      editorialNotes: notes,
      updatedAt: new Date().toISOString(),
    };
    if (activeGeneratorGame?.id === gameId) setActiveGeneratorGame(updated);
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      setSavedGames(localEditorialStorage.saveGame(updated));
    });
  };

  const handleConnectOposik = async (config: OposikConnectionConfig | null) => {
    setCorpusLoading(true);
    try {
      saveOposikConfig(config);
      if (!config) {
        await clearCachedCorpus();
      }
      const { corpus: loaded, warning } = await loadCorpus(config);
      const {applyRelease}=await import('./data/lexicon/education');
      setCorpus(applyRelease(loaded));
      setConnectionWarning(warning || null);
      if (config?.url && loaded.sourceMode === 'oposik') {
        void saveCachedCorpus(config.url, loaded);
      }
    } finally { setCorpusLoading(false); }
  };

  const handlePrintSettingsChange = (next: PrintSettings) => {
    setPrintSettings(next);
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      localEditorialStorage.savePrintSettings(next);
    });
  };

  const handleImportBundle = (games: GameInstance[], magazines: MagazineIssue[]) => {
    void loadEditorialLib().then(({ localEditorialStorage }) => {
      const imported = localEditorialStorage.importLibraryBundle(games, magazines);
      setSavedGames(imported.games);
      setSavedMagazines(imported.magazines);
    });
  };

  const handleGameSolved = (
    game: GameInstance,
    metrics: SolvedMetrics
  ): { pointsAwarded: number; isNewBestTime: boolean } => {
    const isDaily = game.seed.startsWith('DAILY-');
    const result = recordCompletedGame(progress, {
      gameId: `${game.id}-${game.seed}`,
      gameType: game.gameType,
      difficulty: game.difficulty,
      hintsUsed: metrics.hintsUsed,
      isDaily,
      elapsedSec: metrics.elapsedSec,
      maxCombo: metrics.maxCombo,
      blitzMode: metrics.blitzMode,
    });
    if (!result.alreadyCounted) {
      const newlyUnlocked = findNewlyUnlockedAchievements(progress, result.next);
      try { savePlayerProgress(result.next); }
      catch (error) {
        setApplicationError(error instanceof Error ? error.message : 'La partida está resuelta, pero no se pudo guardar el progreso.');
        return { pointsAwarded: 0, isNewBestTime: false };
      }
      setProgress(result.next);
      if (newlyUnlocked.length > 0) {
        setToastAchievements(newlyUnlocked);
      }
    }

    if (!result.alreadyCounted) {
      // Automatically log mastered vocabulary entries into the player's collectible Word Album
      const today = getTodayIsoDate();
      const newlyFound = extractDiscoveredWordsFromGame(game, corpus, today);
      if (newlyFound.length > 0) {
        const merged = mergeDiscoveredWords(discoveredWords, newlyFound);
        try {
          saveDiscoveredWords(merged);
          setDiscoveredWords(merged);
        } catch (error) {
          setApplicationError(error instanceof Error ? error.message : 'No se pudo guardar el álbum de palabras.');
        }
      }

      const reviewedCodes = newlyFound.length > 0
        ? newlyFound.map((w) => w.code)
        : game.sourceTerms.map((term) => term.code);
      if (reviewedCodes.length > 0) {
        const nextSrs = recordGameReviewInSrs(srsStore, reviewedCodes, {
          hintsUsed: metrics.hintsUsed,
          todayStr: today,
          assistedCodes: metrics.assistedCodes,
          recognitionOnly: !['gurutzegrama','hitzkodea','osasun_roskoa'].includes(game.gameType),
        });
        const recalledDelta = [...new Set(reviewedCodes)].filter(code =>
          nextSrs[code] !== srsStore[code] && nextSrs[code]?.box > 1
        ).length;
        saveSrsStore(nextSrs);
        setSrsStore(nextSrs);
        setTelemetry((prev) => {
          const next = recordGameCompletionEvent(prev, game.gameType, { recalledAfterIntervalDelta: recalledDelta });
          saveLearningTelemetry(next);
          return next;
        });
      } else {
        setTelemetry((prev) => {
          const next = recordGameCompletionEvent(prev, game.gameType);
          saveLearningTelemetry(next);
          return next;
        });
      }

    }

    // Track current round result if inside an active Express Marathon
    if (marathonRun && !marathonRun.completed) {
      const currentRound = marathonRun.rounds[marathonRun.currentRoundIdx];
      if (
        currentRound &&
        currentRound.seed === game.seed &&
        marathonRun.results.length === marathonRun.currentRoundIdx
      ) {
        const nextResults = [
          ...marathonRun.results,
          {
            gameType: game.gameType,
            elapsedSec: metrics.elapsedSec,
            hintsUsed: metrics.hintsUsed,
            pointsAwarded: result.pointsAwarded,
          },
        ];
        setMarathonRun({
          ...marathonRun,
          results: nextResults,
        });
      }
    }

    return {
      pointsAwarded: result.pointsAwarded,
      isNewBestTime: result.isNewBestTime,
    };
  };

  const launchMarathonRound = async (run: MarathonRunState, roundIdx: number) => {
    const round = run.rounds[roundIdx];
    if (!round) return;
    const meta = getGameMeta(round.gameType);
    const { generateGame } = await loadEnginesRegistry();
    const fresh = generateGame(corpus, {
      gameType: round.gameType,
      seed: round.seed,
      title:
        lang === 'eu'
          ? `Maratoia ${roundIdx + 1}/3 · ${meta.name_eu}`
          : `Maratón ${roundIdx + 1}/3 · ${meta.name_es}`,
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: meta.defaultCount,
      difficulty: 'ertaina',
      includePhrases: round.gameType === 'hitzeraikuntza',
      clueLang: 'eu',
      excludedCodes: globalExcludedCodes,
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    setActivePlayGame(fresh);
  };

  const resumeBoard=async (slot:Slot|undefined)=>{
    if(!slot)return false;
    const saved=readSave<BoardSave>(slot);
    if(!saved?.config||!saved.draft)return false;
    const {generateGame,validateGame}=await loadEnginesRegistry();
    const game=saved.game??generateGame(corpus,saved.config);
    const run=saved.run;
    if(!isAvailableGame(game.gameType)||boardSlot(game.gameType,run)!==slot||
      (run&&(run.completed||run.rounds[run.currentRoundIdx]?.seed!==game.seed))||
      !validateGame(game).valid)return false;
    setApplicationError(null);
    setMarathonRun(run??null);setIncomingChallenge(null);setFocusMode(false);
    setActivePlayGame(game);
    if(section!=='play')syncBrowserUrlForRoute({section:'play',gameType:game.gameType,marathon:!!run},'push');
    setSection('play');
    return true;
  };

  const startExpressMarathon = async () => {
    if(corpusLoading)return;
    setFocusMode(false);
    try {
      if(await resumeBoard('marathon'))return;
      const { createExpressMarathon } = await loadMarathonLib();
      const run = createExpressMarathon();
      setIncomingChallenge(null);
      await launchMarathonRound(run, 0);
      setMarathonRun(run);
      if(section!=='play')syncBrowserUrlForRoute({section:'play',gameType:run.rounds[0].gameType,marathon:true},'push');
      setSection('play');
    } catch (error) {
      setMarathonRun(null);
      setApplicationError(error instanceof Error ? error.message : 'No se pudo iniciar el maratón.');
    }
  };

  const advancing=useRef(false);
  const advanceExpressMarathon = async () => {
    if (!marathonRun || marathonRun.completed || advancing.current ||
      marathonRun.results.length!==marathonRun.currentRoundIdx+1) return;
    advancing.current=true;
    try{await advanceRound(marathonRun);}finally{advancing.current=false;}
  };
  const advanceRound = async (marathonRun:MarathonRunState) => {
    const nextIdx = marathonRun.currentRoundIdx + 1;
    if (nextIdx < marathonRun.rounds.length) {
      const nextRun: MarathonRunState = {
        ...marathonRun,
        currentRoundIdx: nextIdx,
      };
      try {
        await launchMarathonRound(nextRun, nextIdx);
        setMarathonRun(nextRun);
      } catch (error) {
        setApplicationError(error instanceof Error ? error.message : 'No se pudo generar la siguiente ronda.');
      }
    } else {
      const { computeMarathonMedal } = await loadMarathonLib();
      const medalAwarded = computeMarathonMedal(marathonRun.results);
      const finished: MarathonRunState = {
        ...marathonRun,
        completed: true,
        medalAwarded,
      };
      setMarathonRun(finished);
      savePoint('marathon',null);
      const updatedProgress = recordCompletedMarathon(progress, medalAwarded.bonusPoints);
      const newlyUnlocked = findNewlyUnlockedAchievements(progress, updatedProgress);
      try { savePlayerProgress(updatedProgress); }
      catch (error) {
        setApplicationError(error instanceof Error ? error.message : 'No se pudo guardar el resultado del maratón.');
        return;
      }
      setProgress(updatedProgress);
      if (newlyUnlocked.length > 0) {
        setToastAchievements(newlyUnlocked);
      }
    }
  };

  const handleToggleWordDifficult = (code: string) => {
    const next = toggleWordDifficult(discoveredWords, code);
    try {
      saveDiscoveredWords(next);
      setDiscoveredWords(next);
      const isNowDifficult = Boolean(next.find((w) => w.code === code)?.difficult);
      const nextSrs = recordDifficultInSrs(srsStore, code, isNowDifficult);
      saveSrsStore(nextSrs);
      setSrsStore(nextSrs);
    } catch (error) {
      setApplicationError(error instanceof Error ? error.message : 'No se pudo guardar el álbum.');
    }
  };

  const handleToggleLexikoBookmark = (code: string) => {
    const next = toggleLexikoBookmark(lexikoBookmarks, code);
    try {
      saveLexikoBookmarks(next);
      setLexikoBookmarks(next);
    } catch (error) {
      setApplicationError(error instanceof Error ? error.message : 'No se pudo guardar la palabra.');
    }
  };

  const practiceDictionarySpecialties = (codes: string[]) => {
    if(phoneLayout||!canEdit){void startPlayFor('gurutzegrama',codes);return;}
    setDictionaryPracticeScopes(codes);
    setActiveGeneratorGame(null);
    setSelectedGameType('gurutzegrama');
    setSection('generator');
  };

  // Egunero has its own score. Only actual answers feed the vocabulary review.
  const recordDailyPractice = (evidence: DailyEvidence) => {
    const words = extractDiscoveredWordsFromGame({
      sourceTerms: [...evidence.recall,...evidence.recognition].map(code=>({code})),
    }, corpus, evidence.date);
    if (!words.length) return;
    const valid = new Set(words.map(w=>w.code));
    const reviewed = recordGameReviewInSrs(srsStore,evidence.recall.filter(c=>valid.has(c)),{
      todayStr:evidence.date,hintsUsed:0,assistedCodes:evidence.assisted,
    });
    const updated = recordGameReviewInSrs(reviewed,evidence.recognition.filter(c=>valid.has(c)),{
      todayStr:evidence.date,hintsUsed:0,recognitionOnly:true,assistedCodes:evidence.assisted,
    });
    const album=mergeDiscoveredWords(discoveredWords,words);
    try {
      saveDiscoveredWords(album);
      setDiscoveredWords(album);
      saveSrsStore(updated);
      setSrsStore(updated);
    } catch {
      setApplicationError(lang==='eu'?'Ezin izan da hiztegia gorde.':'No se pudo guardar el vocabulario de la práctica.');
    }
  };

  const recordRecall = (code:string,correct:boolean,guided=false) => {
    const day=getTodayIsoDate();
    if(!progress.playedDates.includes(day)){
      const updated={...progress,playedDates:[day,...progress.playedDates].slice(0,90)};
      try{savePlayerProgress(updated);setProgress(updated);}
      catch{setApplicationError(lang==='eu'?'Ezin izan da eguna gorde.':'No se pudo guardar el día de práctica.');}
    }
    // All vocabulary practice shares one history. Rehearsal never gives game points.
    if(!discoveredWords.some(word=>word.code===code)){
      const fresh=extractDiscoveredWordsFromGame({sourceTerms:[{code}]},corpus,getTodayIsoDate());
      if(!fresh.length)return;
      const album=mergeDiscoveredWords(discoveredWords,fresh.map(word=>({...word,timesSolved:0})));
      try{
        saveDiscoveredWords(album);
        setDiscoveredWords(album);
      }catch{
        setApplicationError(lang==='eu'?'Ezin izan da hitza gorde.':'No se pudo guardar la palabra.');
        return;
      }
    }
    const updated=recordGameReviewInSrs(srsStore,[code],{
      hintsUsed:0,assistedCodes:correct?[]:[code],recognitionOnly:correct&&guided,
    });
    saveSrsStore(updated);
    setSrsStore(updated);
  };

  const navigateSection = (target: AppSection) => {
    if(!canEdit&&isWorkshop(target))return;
    if(target!=='play')setIncomingChallenge(null);
    if(target!=='play')setDictionaryReturnCode(null);
    if(target==='dictionary'){setLocalSearch('');setFromDaily(false);setDictionaryFocusCode(undefined);setDictionaryQuery('');}
    if(target!=='visual')setVisualQuery('');
    setSection(target);
    if (target !== 'play') setFocusMode(false);
    syncBrowserUrlForRoute({ section: target }, 'push');
  };

  const openVisual = (from: AppSection, mode: VisualTabMode = 'dictionary', query = '') => {
    setVisualReturn(from);
    setVisualStart(mode);
    setVisualQuery(query);
    if (from !== 'play') setDictionaryReturnCode(null);
    setFocusMode(false);
    setSection('visual');
    syncBrowserUrlForRoute({ section: 'visual', visualMode: mode, query: query || undefined }, 'push');
  };

  const openDictionaryImages = (query:string, lemma='') => {
    // Keep typed searches on this device when the learner explores an image.
    setLocalSearch(query);
    setDictionaryFocusCode(undefined);
    setDictionaryQuery('');
    openVisual('dictionary','dictionary',lemma);
  };

  const startPlayFor = async (type: GameType, scopes?: string[], relatedEntryCode?: string, count?: number, fromArchive=false) => {
    if(!isAvailableGame(type))return;
    if (type === 'kontsulta' && !relatedEntryCode && !fromArchive) {
      setApplicationError(null);
      setMarathonRun(null);
      navigateSection('kontsulta');
      return;
    }
    if (type === 'hitz_ezkutua') { void startFreeWord(); return; }
    setApplicationError(null);
    if(corpusLoading)return;
    if(type==='kontsulta'&&!corpus.consultations?.length){setApplicationError(lang==='eu'?'Ez dago argitaratutako egoerarik.':'No hay situaciones comunicativas publicadas.');return;}
    const meta = getGameMeta(type);
    try {
      if(!relatedEntryCode&&!count&&await resumeBoard(boardSlot(type)))return;
      const { generatePracticeGame } = await loadEnginesRegistry();
      const translations=type==='hitz_loturak'&&hasReview(corpus);
      const fresh = generatePracticeGame(corpus, {
        gameType: type,
        seed: `PLAY-${type.slice(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
        title: lang === 'eu' ? meta.name_eu : meta.name_es,
        ...resolveStudyScopes(scopes||['all']),
        wordCount: count ?? quickGameCount(type, corpus.consultations),
        difficulty: 'ertaina',
        includePhrases: type === 'hitzeraikuntza'||translations,
        clueLang: translations?'es':'eu',
        excludedCodes: globalExcludedCodes,
        includedCodes: type==='kontsulta'&&relatedEntryCode?[relatedEntryCode]:[],
        restrictToIncludedCodes: type==='kontsulta'&&Boolean(relatedEntryCode),
        allowProvisionalSpecialties: true,
      });
      setIncomingChallenge(null);
      setMarathonRun(null);
      setFocusMode(false);
      setDictionaryReturnCode(type==='kontsulta'?relatedEntryCode||null:null);
      setActivePlayGame(fresh);
      if(section!=='play')syncBrowserUrlForRoute({section:'play',gameType:type},'push');
      setSection('play');
      trackGameStart(type, { scopeGroupId: scopes?.[0] });
    } catch (error) {
      setApplicationError(type === 'aditz_zirkuitua'
        ? lang === 'eu'
          ? 'Aditz-zirkuiturako ez dago oraindik behar adina kolokazio berrikusi eta eskuragarri corpus honetan.'
          : 'El circuito de verbos necesita colocaciones revisadas y disponibles. Este corpus todavía no tiene material suficiente para ese juego.'
        : error instanceof Error ? error.message : 'No se pudo generar la partida.');
    }
  };

  const startFreeWord = () => navigateSection('word');

  const startSurpriseGame = () => {
    const available = GAME_CATALOG;
    const extra=Math.floor(Math.random()*(available.length+2));
    if(extra>=available.length){navigateSection(extra===available.length?'soup':'rebus');return;}
    const pick = available[extra];
    void startPlayFor(pick.id);
  };

  const startPracticeDiscoveredWords = async (onlyDifficult = false) => {
    if(corpusLoading)return;
    const pool = onlyDifficult
      ? discoveredWords.filter((w) => w.difficult)
      : discoveredWords;
    const preferredCodes = pool
      .slice(0, 14)
      .map((w) => w.code);
    if (preferredCodes.length < 4) {
      setApplicationError(lang === 'eu'
        ? 'Errepasatzeko, gutxienez lau hitz hautatu behar dira.'
        : 'El repaso necesita al menos cuatro palabras del grupo elegido.');
      return;
    }
    const meta = getGameMeta('gurutzegrama');
    try {
      const { generateGame } = await loadEnginesRegistry();
      const fresh = generateGame(corpus, {
        gameType: 'gurutzegrama',
        seed: `ALBUM-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        title: onlyDifficult
          ? lang === 'eu'
            ? 'Hitz zailen errepaso azkarra'
            : 'Repaso exprés de palabras difíciles'
          : lang === 'eu'
            ? 'Nire hitz-bildumaren errepasoa'
            : 'Repaso de mi álbum de palabras',
        selectedGroupIds: allGroupIds(),
        selectedSpecialtyCodes: [],
        wordCount: Math.min(meta.defaultCount, preferredCodes.length),
        difficulty: 'ertaina',
        includePhrases: false,
        clueLang: 'eu',
        excludedCodes: globalExcludedCodes,
        includedCodes: preferredCodes,
        restrictToIncludedCodes: true,
        allowProvisionalSpecialties: true,
      });
      setMarathonRun(null);
      setIncomingChallenge(null);
      setActivePlayGame(fresh);
      navigateSection('play');
      trackGameStart('gurutzegrama', { isSpacedReview: true });
    } catch (error) {
      setApplicationError(error instanceof Error ? error.message : (lang === 'eu'
        ? 'Ezin izan da hautatutako hitzekin errepasoa sortu.'
        : 'No se ha podido generar el repaso con las palabras seleccionadas.'));
    }
  };

  const resumeReview=(dictionary=false)=>{
    const codes=readSave<{selection?:string[]}>(dictionary?'lexical':'review')?.selection;
    if(!codes?.length)return false;
    const entries=codes.flatMap(code=>corpus.entries.filter(entry=>entry.code===code));
    if(entries.length!==codes.length)return false;
    setDictionaryReview(dictionary);setReviewBatch(entries);
    reviewDialog.current?.showModal();return true;
  };
  const startSpacedReview = () => {
    if(corpusLoading)return;
    if(resumeReview())return;
    setDictionaryReview(false);
    const entries=dueEntries.length?dueEntries:reviewSelection(corpus,discoveredWords.map(w=>w.code),globalExcludedCodes);
    if(!entries.length){
      setApplicationError(lang==='eu'?'Ez dago errepasatzeko hitzik.':'No hay palabras disponibles para repasar.');
      return;
    }
    // Keep this batch stable while answered items leave the shared due list.
    setReviewBatch(entries.slice(0,6));
    reviewDialog.current?.showModal();
  };

  const handleLaunchMission = (action: MissionAction) => {
    if (action.kind === 'daily') {
      navigateSection('daily');
      return;
    }
    if (action.kind === 'review') {
      void startSpacedReview();
      return;
    }
    if (action.kind === 'visual') {
      openVisual('progress', action.mode);
      return;
    }
    void startPlayFor(action.gameType, action.scopeGroupId ? [action.scopeGroupId] : undefined);
  };

  useEffect(() => {
    if (corpusLoading || incomingChallenge || !pendingRouteGameRef.current) return;
    // Keep existing play links to the dictionary exercise working alongside the story route.
    if (pendingRouteGameRef.current==='kontsulta' && corpusRefreshing) return;
    const targetGame = pendingRouteGameRef.current;
    pendingRouteGameRef.current = null;
    if(parseAppRouteFromSearch(window.location.search)?.marathon&&readSave('marathon')){
      void startExpressMarathon();
    }else if (targetGame === 'hitz_ezkutua') {
      void startFreeWord();
    } else {
      startPlayFor(targetGame,undefined,undefined,undefined,targetGame==='kontsulta' && !!corpus.consultations?.length);
    }
    // Runs once when corpus finishes loading for deep-linked game URLs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpusLoading, corpusRefreshing, incomingChallenge,routeRevision]);

  useEffect(() => {
    if (incomingChallenge||pendingRouteGameRef.current) return;
    syncBrowserUrlForRoute(
      {
        section,
        gameType: section === 'play' ? activePlayGame?.gameType : undefined,
        marathon:!!marathonRun&&!marathonRun.completed,
        visualMode: section === 'visual' ? visualStart : undefined,
        query:
          section === 'dictionary'
            ? dictionaryQuery || undefined
            : section === 'visual' && visualStart === 'dictionary'
              ? visualQuery || undefined
              : undefined,
      },
      'replace'
    );
  }, [section, activePlayGame?.gameType,marathonRun?.id,marathonRun?.completed, visualStart, dictionaryQuery, visualQuery, incomingChallenge]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseAppRouteFromSearch(window.location.search);
      setFocusMode(false);
      pendingRouteGameRef.current=null;
      if(parsed?.section==='play'&&parsed.gameType&&(parsed.gameType!==activePlayGame?.gameType||!!parsed.marathon!==!!marathonRun)){
        pendingRouteGameRef.current=parsed.gameType;
        refreshRoute(n=>n+1);
      }
      if (!parsed) {
        setSection('home');
        return;
      }
      setSection(parsed.section);
      if (parsed.visualMode) setVisualStart(parsed.visualMode);
      if (parsed.section === 'dictionary') {setDictionaryQuery(parsed.query || '');setLocalSearch('');setFromDaily(false);setDictionaryFocusCode(undefined);}
      if (parsed.section === 'visual') setVisualQuery(parsed.query || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activePlayGame?.gameType,marathonRun]);

  const isStudioSection = isWorkshop(section);

  useEffect(() => {
    if (isStudioSection) {
      void import('./components/MagazineBuilderView');
    }
  }, [isStudioSection]);

  const studioSecondaryNav: { id: AppSection; label: string }[] =
    lang === 'eu'
      ? [
          { id: 'magazine', label: 'Aldizkariak' },
          { id: 'library', label: 'Liburutegia' },
          { id: 'vocabulary', label: 'Hiztegiaren kudeaketa' },
          { id: 'review', label: 'Berrikuspen editoriala' },
          { id: 'print', label: 'Inprimaketa-aukerak' },
        ]
      : [
          { id: 'magazine', label: 'Revistas' },
          { id: 'library', label: 'Biblioteca' },
          { id: 'vocabulary', label: 'Gestión del vocabulario' },
          { id: 'review', label: 'Revisión editorial' },
          { id: 'print', label: 'Ajustes de impresión' },
        ];

  const compactProvenance =
    corpus.sourceMode === 'demo'
      ? lang === 'eu'
        ? 'Demo bilduma'
        : 'Colección demo'
      : lang === 'eu'
        ? 'Osahitz (irakurketa)'
        : 'Osahitz (lectura)';

  const primaryNavItems: [AppSection, string][] = [
    ['home', t.nav.home],
    ['catalog', lang === 'eu' ? 'Jokoak' : 'Juegos'],
    ['dictionary', lang === 'eu' ? 'Hiztegia' : 'Diccionario'],
    ...(!isStudioSection ? [['league','Liga'] as [AppSection,string]] : []),
    ...(isStudioSection ? [['generator', lang === 'eu' ? 'Tailerra' : 'Taller'] as [AppSection,string]] : []),
  ];

  const resumableGame = chooseResumableGame(activePlayGame,storedLastPlayGame,progress.solvedGameIds,id=>Boolean(loadGameDraft(id)));
  const resumeGame = () => {
    if(!resumableGame)return;
    if(marathonRun?.rounds[marathonRun.currentRoundIdx]?.seed!==resumableGame.seed)setMarathonRun(null);
    setApplicationError(null);
    setIncomingChallenge(null);
    setActivePlayGame(resumableGame);
    navigateSection('play');
  };
  const continueGame=(slot:Slot)=>{
    if(slot==='marathon')void startExpressMarathon();
    else if(slot==='stories')navigateSection('kontsulta');
    else if(slot==='review'||slot==='lexical'){
      if(!resumeReview(slot==='lexical'))setApplicationError('Ezin izan dira hitz guztiak kargatu. Saiatu berriro.');
    }
    else if(slot==='recap')navigateSection('daily');
    else if(slot==='training')navigateSection('progress');
    else if(slot==='atlas'||slot==='identify'||slot==='crossword'||slot==='pairs')openVisual(section,slot);
    else if(slot==='gurutzegrama'||slot==='osasun_roskoa'||slot==='hitz_loturak'||slot==='kontsulta'){
      void startPlayFor(slot,undefined,undefined,undefined,true);
    }else navigateSection(slot);
  };
  const navIcons = {home:House,catalog:Grid3X3,dictionary:BookOpen,generator:Printer,league:Trophy} as const;
  const isFocusActive = focusMode && (section === 'play'||section === 'daily');
  const phoneNavVisible=phoneLayout&&!isFocusActive&&!keyboardOpen;
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[section]);
  const availableSavedGames = savedGames.filter(game => game.gameType !== 'hitz_ezkutua' && isAvailableGame(game.gameType));

  return (
    <StudioAccess.Provider value={canEdit}>
    <CrosswordAccess.Provider value={crosswordAccess}>
    <div data-print-access={canEdit|| (crosswordAccess?'crossword':false)} className={"min-h-screen flex flex-col arcade-backdrop text-[#1B2A32] min-w-0 "+(phoneNavVisible?"phone-nav-space":"")}>
      <a href="#main-content" className="skip-link no-print">{lang === 'eu' ? 'Edukira joan' : 'Saltar al contenido'}</a>
      {/* UNIFIED STRICT 3-ZONE TOP BAR CONTRACT (hidden during Zen Focus Mode) */}
      {!isFocusActive && (
        <header className="no-print app-top-header bg-white border-b-2 border-[#1B2A32]">
          <div className="responsive-shell max-w-[1360px] mx-auto px-3 sm:px-8 min-h-14 sm:min-h-16 flex items-center justify-between gap-2 sm:gap-6">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => navigateSection('home')}
              aria-label={t.brand}
              className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0D7A82] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <OsahitzLogo />
            </button>

            {/* Primary navigation */}
            <nav
              aria-label={lang === 'eu' ? 'Nabigazio nagusia' : 'Navegación principal'}
              className="desktop-navigation hidden lg:flex items-center gap-4 text-sm font-bold text-[#51646F]"
            >
              {primaryNavItems.map(([id, label]) => {
                const isActive =
                  section === id || (id==='home'&&section==='daily')||(id==='catalog'&&['kontsulta','play','soup','rebus','signs','word'].includes(section))||(id==='dictionary'&&section==='visual'&&visualReturn!=='catalog')||(id==='catalog'&&section==='visual'&&visualReturn==='catalog') || (id==='generator'&&isStudioSection);
                const Icon=navIcons[id as keyof typeof navIcons];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateSection(id)}
                    className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                      id === 'generator' ? 'ml-1 pl-4 border-l border-l-[#E2D9C8] ' : ''
                    }${
                      isActive
                        ? 'border-b-[#E85D4A] text-[#1B2A32]'
                        : 'border-b-transparent hover:text-[#1B2A32]'
                    }`}
                  >
                    <Icon size={17} aria-hidden="true"/>{label}
                  </button>
                );
              })}
            </nav>

            <div className="header-account">
              <ThemeToggle preference={themePref} lang={lang} onChange={setThemePref} />
              <Suspense fallback={<span className="profile-space"/>}>
                <PlayerBadge player={player} offline={offline} go={navigateSection}/>
              </Suspense>
            </div>
          </div>

          <nav data-testid="tablet-navigation" aria-label={lang==='eu'?'Nabigazio nagusia':'Navegación principal'} className="tablet-navigation responsive-shell hidden md:grid lg:hidden grid-cols-4 border-t border-[#EFE6D6] px-2 py-1 gap-0.5">
            {primaryNavItems.map(([id,label])=>{
              const Icon=navIcons[id as keyof typeof navIcons];
              const active=section===id||(id==='home'&&section==='daily')||(id==='catalog'&&['kontsulta','play','soup','rebus','signs','word'].includes(section))||(id==='dictionary'&&section==='visual'&&visualReturn!=='catalog')||(id==='catalog'&&section==='visual'&&visualReturn==='catalog')||(id==='generator'&&isStudioSection);
              return <button key={id} type="button" aria-current={active?'page':undefined} onClick={()=>navigateSection(id)}
                className={'min-w-0 min-h-12 flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg text-[10px] sm:text-xs leading-tight font-bold cursor-pointer '+(active?'bg-[#E6F5F6] text-[#095C63]':'text-[#51646F] hover:bg-[#F3EBDD]')}>
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true"/><span className="max-w-full break-words text-center">{label}</span>
              </button>;
            })}
          </nav>
        </header>
      )}

      {/* Contextual Studio-Only Strip (ZERO second bar on Inicio & Jugar!) */}
      {!isFocusActive && isStudioSection && (
        <div className="studio-nav no-print bg-[#F3EBDD]/80 border-b border-[#E2D9C8]">
          <div className="responsive-shell max-w-[1360px] mx-auto px-3 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <nav
              aria-label={lang === 'eu' ? 'Tailerreko tresnak' : 'Herramientas del taller'}
              className="flex min-w-0 max-w-full items-center gap-4 overflow-x-auto font-semibold text-[#51646F]"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#51646F]">
                {lang === 'eu' ? 'Tailerreko tresnak:' : 'Herramientas editoriales:'}
              </span>
              {studioSecondaryNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={() => navigateSection(item.id)}
                  className={`whitespace-nowrap shrink-0 py-0.5 transition-colors cursor-pointer ${
                    section === item.id
                      ? 'font-extrabold text-[#0D7A82] underline underline-offset-4'
                      : 'hover:text-[#1B2A32]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => navigateSection('vocabulary')}
              title={corpus.sourceMode === 'demo' ? t.common.demoWarning : t.common.oposikReadonly}
              className="text-[11px] font-mono font-semibold text-[#51646F] hover:text-[#0D7A82] whitespace-nowrap cursor-pointer"
            >
              {compactProvenance}
            </button>
          </div>
        </div>
      )}

      <dialog ref={reviewDialog} className="rehearse review-modal" onClose={()=>setReviewBatch([])} aria-label={lang==='eu'?'Errepasoa':'Repaso'}>
        <header><b>{lang==='eu'?'Zure hitzak':'Tus palabras'} · {reviewBatch.length}</b>
          <button type="button" onClick={()=>reviewDialog.current?.close()} aria-label={lang==='eu'?'Itxi':'Cerrar'}><X size={20}/></button>
        </header>
        {reviewBatch.length>0&&<Suspense fallback={<p role="status">{lang==='eu'?'Kargatzen…':'Cargando…'}</p>}>
          <Training lang={lang} corpus={corpus} selection={reviewBatch} session={null} onReview={dictionaryReview?undefined:recordRecall} onPracticeResult={recordRecall}/>
        </Suspense>}
      </dialog>
      {/* Main Content Canvas */}
      <main
        id="main-content" data-page={section} data-studio={isStudioSection||undefined} tabIndex={-1} aria-busy={section!=='kontsulta'&&corpusLoading}
        className={`responsive-shell flex-1 min-w-0 max-w-[1360px] w-full mx-auto px-3 sm:px-8 ${
          isFocusActive ? 'pt-3 sm:pt-4' : 'pt-3 sm:pt-6'
        }`}
      >
        {player&&<ContinueGames busy={corpusLoading} open={section==='progress'?continueGame:undefined} lang={lang}/>}
        {connectionWarning && !corpusLoading && (
          <div className="mb-4">
            <StatusBanner
              tone="warning"
              action={
                <button
                  type="button"
                  data-testid="retry-corpus-load"
                  className="underline font-bold cursor-pointer"
                  onClick={() => {
                    setConnectionWarning(null);
                    setCorpusRefreshing(true);
                    setCorpusRetryNonce((n) => n + 1);
                  }}
                >
                  {lang === 'eu' ? 'Saiatu berriro' : 'Reintentar'}
                </button>
              }
            >
              {publicSourceText(connectionWarning)}
            </StatusBanner>
          </div>
        )}
        {applicationError && (
          <div className="mb-4">
            <StatusBanner
              tone="error"
              action={
                <button type="button" className="underline font-bold cursor-pointer" onClick={() => setApplicationError(null)}>
                  {lang === 'eu' ? 'Itxi' : 'Cerrar'}
                </button>
              }
            >
              {publicSourceText(applicationError)}
            </StatusBanner>
          </div>
        )}
        <ErrorBoundary lang={lang} onReset={() => navigateSection('home')}>
          <Suspense
            fallback={
              <SectionSkeleton
                variant={
                  section === 'play'
                    ? 'board'
                    : section === 'dictionary'
                      ? 'dictionary'
                      : section === 'visual'
                        ? 'visual'
                        : section === 'progress'
                          ? 'progress'
                          : 'catalog'
                }
                label={lang === 'eu' ? 'Atala kargatzen…' : 'Cargando sección…'}
              />
            }
          >
        <Portal section={section} go={navigateSection} lang={lang}>
        {section==='kontsulta'&&<KontsultaView session={conversationSession} onBack={()=>navigateSection('catalog')}
          onClassic={!corpusLoading && corpus.consultations?.some(s=>s.tasks.length && !s.entry_codes.some(c=>globalExcludedCodes.includes(c)))
            ? ()=>{void startPlayFor('kontsulta',['all'],undefined,undefined,true);} : undefined}/>}
        {section==='signs'&&<SignGame back={()=>navigateSection('catalog')}/>}
        {(section==='soup'||section==='rebus'||section==='word')&&(!corpusLoading||section==='rebus'?
          <QuickGames key={section} session={quickSession} lang={lang} kind={section} corpus={corpus} excluded={globalExcludedCodes}
            onBack={()=>navigateSection('catalog')} onPractice={recordRecall}
            onWord={code=>{navigateSection('dictionary');setDictionaryFocusCode(code);}}/>:
          <p role="status">{lang==='eu'?'Kargatzen…':'Preparando palabras…'}</p>)}
        {section === 'home' && <HomeView excludedCodes={globalExcludedCodes} lang={lang} corpus={corpus} progress={progress}
          discoveredCount={discoveredWords.length} consolidatedCount={srsSummary.stageCounts.consolidated} dueReviewCount={dueEntries.length}
          tomorrowReviewCount={tomorrowReviewCount} weeklyGoalDays={weeklyGoal.targetDays} loading={corpusLoading} syncing={corpusLoading || corpusRefreshing} resumableGame={savesEnabled()?null:resumableGame}
          onSearch={query=>{navigateSection('dictionary');setLocalSearch(query);}} onNavigate={navigateSection} onAtlas={()=>openVisual('home','atlas')} onOpenVisual={()=>openVisual('home','dictionary')}
          onStartPlay={type=>startPlayFor(type)} onStartDailyChallenge={startFreeWord} onResume={resumeGame} onStartSpacedReview={startSpacedReview}/>}
        {section === 'daily' && <EguneroView onLeague={()=>navigateSection('league')} onSoup={()=>navigateSection('soup')} focusMode={isFocusActive} onToggleFocus={()=>setFocusMode(v=>!v)} excluded={globalExcludedCodes} lang={lang} corpus={corpus} loading={corpusLoading || corpusRefreshing}
          onBack={()=>navigateSection('home')}
          onDictionary={code=>{navigateSection('dictionary');setFromDaily(true);setDictionaryFocusCode(code);}}
          onPracticeResult={recordRecall} onLearn={recordDailyPractice}/>}
        {section === 'catalog' && <GameCatalogView onExtra={navigateSection} onDaily={()=>navigateSection('daily')} lang={lang} corpus={corpus} progress={progress} loading={corpusLoading} onBack={()=>navigateSection('home')}
          onStartPlay={startPlayFor} onSurprise={startSurpriseGame} onMarathon={startExpressMarathon} onOpenVisual={()=>openVisual('catalog','identify')}/>}
        {section === 'progress' && (
          <ProgressView onPracticeResult={recordRecall} player={player} availableDue={dueEntries.map(e=>e.code)} practiceCorpus={corpus} excluded={globalExcludedCodes}
            onEgunero={()=>navigateSection('daily')}
            lang={lang}
            progress={progress}
            discoveredWords={discoveredWords}
            srsStore={srsStore}
            weeklyGoal={weeklyGoal}
            telemetry={telemetry}
            hasConsultations={Boolean(corpus.consultations?.length)}
            reduceMotion={reduceMotion}
            onToggleReduceMotion={() => setReduceMotion((v) => !v)}

            onResetTelemetry={() => {
              const fresh = createEmptyTelemetry();
              saveLearningTelemetry(fresh);
              setTelemetry(fresh);
            }}
            onLaunchMission={handleLaunchMission}
            onChangeWeeklyGoal={(next) => {
              saveWeeklyGoal(next);
              setWeeklyGoal(next);
            }}
            onExportBackup={async () => {
              const { buildProgressBackup, downloadProgressBackup } = await loadBackupLib();
              downloadProgressBackup(
                buildProgressBackup({
                  progress,
                  discoveredWords,
                  srsStore,
                  lexikoBookmarks,
                  weeklyGoal,
                  themePreference: themePref,
                })
              );
            }}
            onImportBackup={async (rawJson) => {
              try {
                const { parseProgressBackup } = await loadBackupLib();
                const parsed = parseProgressBackup(rawJson);
                savePlayerProgress(parsed.progress);
                saveDiscoveredWords(parsed.discoveredWords);
                saveSrsStore(parsed.srsStore);
                saveLexikoBookmarks(parsed.lexikoBookmarks);
                saveWeeklyGoal(parsed.weeklyGoal);
                setProgress(parsed.progress);
                setDiscoveredWords(parsed.discoveredWords);
                setSrsStore(parsed.srsStore);
                setLexikoBookmarks(parsed.lexikoBookmarks);
                setWeeklyGoal(parsed.weeklyGoal);
                setThemePref(parsed.themePreference);
                return {
                  ok: true,
                  message:
                    lang === 'eu'
                      ? `Kopia berreskuratuta (${parsed.discoveredWords.length} hitz, ${parsed.progress.totalPoints} puntu).`
                      : `Copia restaurada (${parsed.discoveredWords.length} palabras, ${parsed.progress.totalPoints} puntos).`,
                };
              } catch (error) {
                return {
                  ok: false,
                  message:
                    error instanceof Error
                      ? error.message
                      : lang === 'eu'
                        ? 'Ezin izan da kopia berreskuratu.'
                        : 'No se pudo restaurar la copia.',
                };
              }
            }}
            onStartDailyChallenge={startFreeWord}
            onPracticeDiscoveredWords={startPracticeDiscoveredWords}
            onStartSpacedReview={startSpacedReview}
            onToggleWordDifficult={handleToggleWordDifficult}
          />
        )}

        {section === 'dictionary' && (
          corpusLoading && corpus.entries.length === 0 ? (
            <SectionSkeleton
              variant="dictionary"
              label={lang === 'eu' ? 'Hiztegia prestatzen…' : 'Preparando el diccionario…'}
            />
          ) : (
            <StudentDictionaryView onPracticeResult={recordRecall}
            lang={lang}
            corpus={corpus}
            savedCodes={lexikoBookmarks}
            onToggleSaved={handleToggleLexikoBookmark}
            onPracticeSpecialty={practiceDictionarySpecialties}
            onPracticeEntry={code=>startPlayFor('kontsulta',['all'],code)}
            excludedCodes={globalExcludedCodes}
            initialEntryCode={dictionaryFocusCode}
            initialQuery={dictionaryQuery||localSearch}
            onReturnDaily={fromDaily?()=>navigateSection('daily'):undefined}
            onOpenVisual={query=>openDictionaryImages(query)}
            onOpenVisualTerm={(lemma,query)=>openDictionaryImages(query,lemma)}
            />
          )
        )}

        {section === 'visual' && (
          <VisualLibraryView
            lang={lang}
            corpus={corpus}
            initialMode={visualStart}
            initialQuery={visualQuery}
            onModeChange={(mode) => {
              setVisualStart(mode);
              syncBrowserUrlForRoute(
                { section: 'visual', visualMode: mode, query: mode === 'dictionary' ? visualQuery || undefined : undefined },
                'replace'
              );
            }}
            onOpenDictionaryTerm={(code) => {
              navigateSection('dictionary');
              setDictionaryFocusCode(code);
            }}
            onBack={() => {
              if(visualReturn!=='dictionary')return navigateSection(visualReturn);
              setVisualQuery('');
              setSection('dictionary');
              syncBrowserUrlForRoute({section:'dictionary'},'push');
            }}
          />
        )}

        {section === 'generator' && (
          <GameGeneratorView
            lang={lang}
            corpus={corpus}
            printSettings={printSettings}
            activeGame={activeGeneratorGame}
            selectedGameType={selectedGameType}
            initialStudyScopes={dictionaryPracticeScopes}
            globalExcludedCodes={globalExcludedCodes}
            onGameTypeChange={setSelectedGameType}
            onGameGenerated={(g) => setActiveGeneratorGame(g)}
            onSaveGame={handleSaveGame}
            onDuplicateGame={handleDuplicateGame}
            onOpenInPlayer={(g) => {
              setActivePlayGame(g);
              setSelectedThemeGroupId(scopeFromGameConfig(g.configSnapshot));
              setSection('play');
            }}
            onUpdateActiveGame={(updated) => {
              setActiveGeneratorGame(updated);
              if (savedGames.some((x) => x.id === updated.id)) {
                handleSaveGame(updated);
              }
            }}
          />
        )}

        {section === 'play' && (
          <PlayOnlineView
            lang={lang}
            corpus={corpus}
            printSettings={printSettings}
            savedGames={canEdit?availableSavedGames:[]}
            activePlayGame={activePlayGame}
            progress={progress}
            discoveredWords={discoveredWords}
            focusMode={focusMode}
            selectedThemeGroupId={selectedThemeGroupId}
            excludedCodes={globalExcludedCodes}
            incomingChallenge={incomingChallenge}
            marathonRun={marathonRun}
            onStartDailyWordle={startFreeWord}
            onOpenCatalog={()=>navigateSection('catalog')}
            onReturnToDictionary={dictionaryReturnCode&&activePlayGame?.gameType==='kontsulta'&&activePlayGame.configSnapshot.restrictToIncludedCodes&&activePlayGame.configSnapshot.includedCodes.includes(dictionaryReturnCode)?()=>{navigateSection('dictionary');setDictionaryFocusCode(dictionaryReturnCode);}:undefined}
            onThemeGroupChange={setSelectedThemeGroupId}
            onDismissChallenge={() => setIncomingChallenge(null)}
            onStartMarathon={startExpressMarathon}
            onAdvanceMarathon={advanceExpressMarathon}
            onExitMarathon={() => {
              if(marathonRun&&!marathonRun.completed)navigateSection('catalog');
              setMarathonRun(null);
            }}
            onToggleFocusMode={() => setFocusMode((v) => !v)}
            onSelectPlayGame={(game) => {
              setActivePlayGame(game);
              setSelectedThemeGroupId(scopeFromGameConfig(game.configSnapshot));
              setApplicationError(null);
              setIncomingChallenge(null);
            }}
            onGameSolved={handleGameSolved}

            onToggleWordDifficult={handleToggleWordDifficult}
          />
        )}

        {section === 'magazine' && (
          <MagazineBuilderView
            lang={lang}
            corpus={corpus}
            savedGames={savedGames.filter(game => game.gameType !== 'aditz_zirkuitua')}
            savedMagazines={savedMagazines}
            printSettings={printSettings}
            onSaveMagazine={handleSaveMagazine}
            onRegisterGeneratedGames={handleRegisterGeneratedGames}
            onNavigateReview={() => navigateSection('review')}
          />
        )}

        {section === 'library' && (
          <LibraryView
            lang={lang}
            games={availableSavedGames}
            magazines={savedMagazines}
            onOpenInGenerator={(g) => {
              setSelectedGameType(g.gameType);
              const scope = scopeFromGameConfig(g.configSnapshot);
              setDictionaryPracticeScopes(scope.startsWith('mix:') ? scope.slice(4).split('|') : [scope]);
              setActiveGeneratorGame(g);
              setFocusMode(false);
              setSection('generator');
            }}
            onOpenInPlayer={(g) => {
              setActivePlayGame(g);
              setSelectedThemeGroupId(scopeFromGameConfig(g.configSnapshot));
              setSection('play');
            }}
            onDuplicateGame={handleDuplicateGame}
            onDeleteGame={handleDeleteGame}
            onDeleteMagazine={handleDeleteMagazine}
            onImportBundle={handleImportBundle}
          />
        )}

        {section === 'vocabulary' && (
          <VocabularySelectorView
            lang={lang}
            corpus={corpus}
            excludedCodes={globalExcludedCodes}
            onToggleExclude={(code) =>
              setGlobalExcludedCodes((prev) =>
                prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
              )
            }
            onConnectOposik={handleConnectOposik}
            connectionWarning={connectionWarning}
          />
        )}

        {section === 'review' && (
          <EditorialReviewView
            lang={lang}
            corpus={corpus}
            games={availableSavedGames}
            onUpdateGameEditorial={handleUpdateEditorial}
          />
        )}

        {section === 'print' && (
          <PrintSettingsView
            lang={lang}
            settings={printSettings}
            onChange={handlePrintSettingsChange}
          />
        )}
        </Portal>
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Quiet Editorial Footer (hidden in Zen Focus Mode) */}
      {!isFocusActive && (
        <footer className={"no-print border-t-2 border-[#E2D9C8] bg-white mt-auto"+(canEdit?"":" phone-hide")}>
          <div className="responsive-shell max-w-[1360px] mx-auto px-3 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#51646F]">
            <span className="font-medium flex flex-wrap items-center gap-2">
              <OsahitzLogo compact />
              {lang === 'eu'
                ? 'Osasun-arloko euskara'
                : 'Euskera para profesionales de la salud'}
            </span>
            {canEdit&&section!=='league'&&!isStudioSection&&<button
              type="button"
              onClick={() => navigateSection('generator')}
              className="inline-flex items-center gap-2 min-h-11 font-bold hover:text-[#0D7A82] cursor-pointer"
            >
              <Printer size={16}/> {lang==='eu'?'Inprimatu eta editatu':'Taller de edición e impresión'}
            </button>}
          </div>
        </footer>
      )}
      {phoneNavVisible&&<nav data-testid="mobile-navigation" aria-label={lang==='eu'?'Nabigazio nagusia':'Navegación principal'} className="no-print phone-bottom-navigation">
        {primaryNavItems.map(([id,label])=>{
          const Icon=navIcons[id as keyof typeof navIcons];
          const active=section===id||(id==='home'&&section==='daily')||(id==='catalog'&&['kontsulta','play','soup','rebus','signs','word'].includes(section))||(id==='dictionary'&&section==='visual'&&visualReturn!=='catalog')||(id==='catalog'&&section==='visual'&&visualReturn==='catalog');
          return <button key={id} type="button" aria-current={active?'page':undefined} onClick={()=>navigateSection(id)}
            className={'min-w-0 rounded-xl flex items-center justify-center flex-col gap-1 px-1 text-[11px] leading-tight font-bold cursor-pointer '+(active?'bg-[#E6F5F6] text-[#095C63]':'text-[#51646F] hover:bg-[#F3EBDD]')}>
            <Icon className="w-5 h-5 shrink-0" aria-hidden="true"/><span className="max-w-full break-words text-center">{label}</span>
          </button>;
        })}
      </nav>}
      <AchievementToast
        achievements={toastAchievements}
        lang={lang}
        onDismiss={() => setToastAchievements([])}
      />
    </div>
    </CrosswordAccess.Provider>
    </StudioAccess.Provider>
  );
}
