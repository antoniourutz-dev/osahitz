import { useEffect, useState } from 'react';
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
import { buildDemoCorpus } from './data/demoCorpus';
import {
  allGroupIds,
  loadCorpus,
  saveOposikConfig,
} from './data/oposikAdapter';
import { generateGame } from './engines/registry';
import { localEditorialStorage } from './storage/editorialLibrary';
import {
  findNewlyUnlockedAchievements,
  getDailyChallengeSpec,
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
  loadLastActivePlayGame,
  saveLastActivePlayGame,
} from './storage/gameDrafts';
import {
  parseChallengeFromSearch,
  type ChallengeSpec,
} from './utils/challengeLink';
import {
  computeMarathonMedal,
  createExpressMarathon,
  type MarathonRunState,
} from './utils/marathonEngine';
import { GAME_CATALOG, getGameMeta, UI_COPY } from './i18n/translations';
import { AchievementToast } from './components/AchievementToast';
import { HomeView } from './components/HomeView';
import { GameGeneratorView } from './components/GameGeneratorView';
import { PlayOnlineView } from './components/PlayOnlineView';
import type { SolvedMetrics } from './components/GameBoardInteractive';
import { MagazineBuilderView } from './components/MagazineBuilderView';
import { LibraryView } from './components/LibraryView';
import { VocabularySelectorView } from './components/VocabularySelectorView';
import { EditorialReviewView } from './components/EditorialReviewView';
import { PrintSettingsView } from './components/PrintSettingsView';

function buildInitialStarterGames(corpus: CorpusSnapshot): GameInstance[] {
  try {
    const g1 = generateGame(corpus, {
      gameType: 'gurutzegrama',
      seed: 'STARTER-GUR-2026',
      title: 'Crucigrama clásico · Edición I',
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: 10,
      difficulty: 'ertaina',
      includePhrases: false,
      clueLang: 'bilingual',
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    g1.editorialState = 'approved';

    const g2 = generateGame(corpus, {
      gameType: 'hitz_multzoak',
      seed: 'STARTER-HMZ-2026',
      title: 'Conexiones 4×4 · Cuatro familias',
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: 16,
      difficulty: 'ertaina',
      includePhrases: false,
      clueLang: 'eu',
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    g2.editorialState = 'approved';

    const g3 = generateGame(corpus, {
      gameType: 'hitzsudokua',
      seed: 'STARTER-SDK-2026',
      title: 'Sudoku 4×4 bilingüe',
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: 4,
      difficulty: 'ertaina',
      includePhrases: false,
      clueLang: 'bilingual',
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    g3.editorialState = 'draft';

    return [g1, g2, g3];
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState<UILang>('es');
  const [section, setSection] = useState<AppSection>('home');
  const [focusMode, setFocusMode] = useState(false);
  const [corpus, setCorpus] = useState<CorpusSnapshot>(() => buildDemoCorpus());
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const [printSettings, setPrintSettings] = useState<PrintSettings>(() =>
    localEditorialStorage.loadPrintSettings()
  );
  const [progress, setProgress] = useState<PlayerProgress>(() => loadPlayerProgress());

  const [savedGames, setSavedGames] = useState<GameInstance[]>(() => {
    const stored = localEditorialStorage.listGames();
    if (stored.length > 0) return stored;
    const starters = buildInitialStarterGames(buildDemoCorpus());
    starters.forEach((g) => localEditorialStorage.saveGame(g));
    return starters;
  });

  const [savedMagazines, setSavedMagazines] = useState<MagazineIssue[]>(() =>
    localEditorialStorage.listMagazines()
  );

  const [selectedGameType, setSelectedGameType] = useState<GameType>('gurutzegrama');
  const [activeGeneratorGame, setActiveGeneratorGame] = useState<GameInstance | null>(
    () => savedGames[0] || null
  );
  const [activePlayGame, setActivePlayGame] = useState<GameInstance | null>(
    () => loadLastActivePlayGame<GameInstance>() || savedGames[0] || null
  );
  const [globalExcludedCodes, setGlobalExcludedCodes] = useState<string[]>([]);
  const [selectedThemeGroupId, setSelectedThemeGroupId] = useState<string>('all');
  const [incomingChallenge, setIncomingChallenge] = useState<ChallengeSpec | null>(() =>
    typeof window !== 'undefined' ? parseChallengeFromSearch(window.location.search) : null
  );
  const [marathonRun, setMarathonRun] = useState<MarathonRunState | null>(null);
  const [discoveredWords, setDiscoveredWords] = useState<DiscoveredWordRecord[]>(() =>
    loadDiscoveredWords()
  );
  const [toastAchievements, setToastAchievements] = useState<PlayerAchievement[]>([]);

  useEffect(() => {
    if (!toastAchievements.length) return;
    const timer = window.setTimeout(() => setToastAchievements([]), 6500);
    return () => window.clearTimeout(timer);
  }, [toastAchievements]);

  useEffect(() => {
    saveLastActivePlayGame(activePlayGame);
  }, [activePlayGame]);

  const generateFromChallengeSpec = (sourceCorpus: CorpusSnapshot, spec: ChallengeSpec) => {
    const meta = getGameMeta(spec.gameType);
    const groups = spec.groupId ? [spec.groupId] : allGroupIds();
    const build = (grpIds: string[]) =>
      generateGame(sourceCorpus, {
        gameType: spec.gameType,
        seed: spec.seed,
        title:
          lang === 'eu'
            ? `Erronka · ${meta.name_eu}`
            : `Reto compartido · ${meta.name_es}`,
        selectedGroupIds: grpIds,
        selectedSpecialtyCodes: [],
        wordCount: meta.defaultCount,
        difficulty: spec.difficulty,
        includePhrases: spec.gameType === 'hitzeraikuntza',
        clueLang: lang === 'eu' ? 'eu' : 'bilingual',
        excludedCodes: [],
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });

    try {
      return build(groups);
    } catch {
      return build(allGroupIds());
    }
  };

  useEffect(() => {
    if (incomingChallenge) {
      setSection('play');
      if (incomingChallenge.groupId) setSelectedThemeGroupId(incomingChallenge.groupId);
      try {
        setActivePlayGame(generateFromChallengeSpec(corpus, incomingChallenge));
      } catch {
        // Ignore if initial demo corpus cannot build rare combination; live load will retry
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadCorpus().then(({ corpus: loaded, warning }) => {
      setCorpus(loaded);
      if (warning) setConnectionWarning(warning);
      if (incomingChallenge) {
        try {
          setActivePlayGame(generateFromChallengeSpec(loaded, incomingChallenge));
        } catch {
          // Keep current active game
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const next = localEditorialStorage.saveGame(game);
    setSavedGames(next);
  };

  const handleRegisterGeneratedGames = (gamesToAdd: GameInstance[]) => {
    let latest = savedGames;
    for (const g of gamesToAdd) {
      latest = localEditorialStorage.saveGame(g);
    }
    setSavedGames(latest);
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
    const next = localEditorialStorage.saveGame(clone);
    setSavedGames(next);
    setActiveGeneratorGame(clone);
  };

  const handleDeleteGame = (id: string) => {
    setSavedGames(localEditorialStorage.deleteGame(id));
  };

  const handleSaveMagazine = (issue: MagazineIssue) => {
    setSavedMagazines(localEditorialStorage.saveMagazine(issue));
  };

  const handleDeleteMagazine = (id: string) => {
    setSavedMagazines(localEditorialStorage.deleteMagazine(id));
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
    setSavedGames(localEditorialStorage.saveGame(updated));
    if (activeGeneratorGame?.id === gameId) setActiveGeneratorGame(updated);
  };

  const handleConnectOposik = async (config: OposikConnectionConfig | null) => {
    saveOposikConfig(config);
    const { corpus: loaded, warning } = await loadCorpus(config);
    setCorpus(loaded);
    setConnectionWarning(warning || null);
  };

  const handlePrintSettingsChange = (next: PrintSettings) => {
    setPrintSettings(next);
    localEditorialStorage.savePrintSettings(next);
  };

  const handleImportBundle = (games: GameInstance[], magazines: MagazineIssue[]) => {
    let latestGames = savedGames;
    for (const g of games) latestGames = localEditorialStorage.saveGame(g);
    let latestMags = savedMagazines;
    for (const m of magazines) latestMags = localEditorialStorage.saveMagazine(m);
    setSavedGames(latestGames);
    setSavedMagazines(latestMags);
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
      setProgress(result.next);
      savePlayerProgress(result.next);
      if (newlyUnlocked.length > 0) {
        setToastAchievements(newlyUnlocked);
      }
    }

    // Automatically log mastered vocabulary entries into the player's collectible Word Album
    const newlyFound = extractDiscoveredWordsFromGame(game, corpus, getTodayIsoDate());
    if (newlyFound.length > 0) {
      setDiscoveredWords((prev) => {
        const merged = mergeDiscoveredWords(prev, newlyFound);
        saveDiscoveredWords(merged);
        return merged;
      });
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

  const launchMarathonRound = (run: MarathonRunState, roundIdx: number) => {
    const round = run.rounds[roundIdx];
    if (!round) return;
    const meta = getGameMeta(round.gameType);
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
      clueLang: lang === 'eu' ? 'eu' : 'bilingual',
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    setActivePlayGame(fresh);
  };

  const startExpressMarathon = () => {
    const run = createExpressMarathon();
    setIncomingChallenge(null);
    setMarathonRun(run);
    setSection('play');
    try {
      launchMarathonRound(run, 0);
    } catch {
      setMarathonRun(null);
    }
  };

  const advanceExpressMarathon = () => {
    if (!marathonRun || marathonRun.completed) return;
    const nextIdx = marathonRun.currentRoundIdx + 1;
    if (nextIdx < marathonRun.rounds.length) {
      const nextRun: MarathonRunState = {
        ...marathonRun,
        currentRoundIdx: nextIdx,
      };
      setMarathonRun(nextRun);
      try {
        launchMarathonRound(nextRun, nextIdx);
      } catch {
        setMarathonRun(null);
      }
    } else {
      const medalAwarded = computeMarathonMedal(marathonRun.results);
      const finished: MarathonRunState = {
        ...marathonRun,
        completed: true,
        medalAwarded,
      };
      setMarathonRun(finished);
      const updatedProgress = recordCompletedMarathon(progress, medalAwarded.bonusPoints);
      const newlyUnlocked = findNewlyUnlockedAchievements(progress, updatedProgress);
      setProgress(updatedProgress);
      savePlayerProgress(updatedProgress);
      if (newlyUnlocked.length > 0) {
        setToastAchievements(newlyUnlocked);
      }
    }
  };

  const handleToggleWordDifficult = (code: string) => {
    setDiscoveredWords((prev) => {
      const next = toggleWordDifficult(prev, code);
      saveDiscoveredWords(next);
      return next;
    });
  };

  const handleToggleSound = () => {
    const next: PlayerProgress = { ...progress, soundEnabled: !progress.soundEnabled };
    setProgress(next);
    savePlayerProgress(next);
  };

  const navigateSection = (target: AppSection) => {
    setSection(target);
    if (target !== 'play') setFocusMode(false);
  };

  const startGeneratorFor = (type: GameType) => {
    setSelectedGameType(type);
    setFocusMode(false);
    setSection('generator');
  };

  const startPlayFor = (type: GameType) => {
    setSection('play');
    const meta = getGameMeta(type);
    try {
      const fresh = generateGame(corpus, {
        gameType: type,
        seed: `PLAY-${type.slice(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
        title: lang === 'eu' ? meta.name_eu : meta.name_es,
        selectedGroupIds: allGroupIds(),
        selectedSpecialtyCodes: [],
        wordCount: meta.defaultCount,
        difficulty: 'ertaina',
        includePhrases: type === 'hitzeraikuntza',
        clueLang: lang === 'eu' ? 'eu' : 'bilingual',
        excludedCodes: [],
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });
      setActivePlayGame(fresh);
    } catch {
      const existing = savedGames.find((g) => g.gameType === type);
      if (existing) setActivePlayGame(existing);
    }
  };

  const startDailyChallenge = () => {
    const daily = getDailyChallengeSpec();
    const meta = getGameMeta(daily.gameType);
    setSection('play');
    try {
      const fresh = generateGame(corpus, {
        gameType: daily.gameType,
        seed: daily.seed,
        title:
          lang === 'eu'
            ? `Gaurko erronka #${daily.challengeNumber} · ${meta.name_eu}`
            : `Reto del día #${daily.challengeNumber} · ${meta.name_es}`,
        selectedGroupIds: allGroupIds(),
        selectedSpecialtyCodes: [],
        wordCount: meta.defaultCount,
        difficulty: 'ertaina',
        includePhrases: daily.gameType === 'hitzeraikuntza',
        clueLang: lang === 'eu' ? 'eu' : 'bilingual',
        excludedCodes: [],
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });
      setActivePlayGame(fresh);
    } catch {
      startPlayFor('gurutzegrama');
    }
  };

  const startSurpriseGame = () => {
    const pick = GAME_CATALOG[Math.floor(Math.random() * GAME_CATALOG.length)];
    startPlayFor(pick.id);
  };

  const startPracticeDiscoveredWords = (onlyDifficult = false) => {
    const pool = onlyDifficult
      ? discoveredWords.filter((w) => w.difficult)
      : discoveredWords;
    const preferredCodes = (pool.length >= 4 ? pool : discoveredWords)
      .slice(0, 14)
      .map((w) => w.code);
    const meta = getGameMeta('gurutzegrama');
    setMarathonRun(null);
    setIncomingChallenge(null);
    setSection('play');
    try {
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
        wordCount: Math.min(meta.defaultCount, Math.max(6, preferredCodes.length)),
        difficulty: 'ertaina',
        includePhrases: false,
        clueLang: lang === 'eu' ? 'eu' : 'bilingual',
        excludedCodes: [],
        includedCodes: preferredCodes,
        allowProvisionalSpecialties: true,
      });
      setActivePlayGame(fresh);
    } catch {
      startPlayFor('gurutzegrama');
    }
  };

  const isStudioSection =
    section === 'generator' ||
    section === 'magazine' ||
    section === 'library' ||
    section === 'vocabulary' ||
    section === 'review' ||
    section === 'print';

  const studioSecondaryNav: { id: AppSection; label: string }[] =
    lang === 'eu'
      ? [
          { id: 'vocabulary', label: 'Hiztegia eta Oposik' },
          { id: 'review', label: 'Berrikuspen editoriala' },
          { id: 'print', label: 'Inprimaketa-aukerak' },
        ]
      : [
          { id: 'vocabulary', label: 'Vocabulario y Oposik' },
          { id: 'review', label: 'Revisión editorial' },
          { id: 'print', label: 'Ajustes de impresión' },
        ];

  const compactProvenance =
    corpus.sourceMode === 'demo'
      ? lang === 'eu'
        ? 'Demo bilduma'
        : 'Colección demo'
      : lang === 'eu'
        ? 'Oposik (irakurketa)'
        : 'Oposik (lectura)';

  const primaryNavItems: [AppSection, string][] = [
    ['home', t.nav.home],
    ['play', t.nav.play],
    ['generator', t.nav.studio],
    ['magazine', t.nav.magazine],
    ['library', t.nav.library],
  ];

  const isFocusActive = focusMode && section === 'play';

  return (
    <div className="min-h-screen flex flex-col arcade-backdrop text-[#1B2A32] overflow-x-hidden">
      {/* UNIFIED STRICT 3-ZONE TOP BAR CONTRACT (hidden during Zen Focus Mode) */}
      {!isFocusActive && (
        <header className="no-print bg-white border-b-2 border-[#1B2A32]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => navigateSection('home')}
              className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0D7A82] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.brand}
            </button>

            {/* Zone 2: 5 concise single-line primary nav links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-bold text-[#51646F]"
            >
              {primaryNavItems.map(([id, label]) => {
                const isActive =
                  section === id ||
                  (id === 'generator' &&
                    (section === 'vocabulary' || section === 'review' || section === 'print'));
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigateSection(id)}
                    className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#E85D4A] text-[#1B2A32]'
                        : 'border-transparent hover:text-[#1B2A32]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Compact EU|ES toggle + 1 primary CTA */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className="flex items-center gap-0.5 bg-[#EFE6D6] p-0.5 rounded-lg"
                role="group"
                aria-label={lang === 'eu' ? 'Interfazearen hizkuntza' : 'Idioma de la interfaz'}
              >
                <button
                  type="button"
                  onClick={() => setLang('eu')}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer ${
                    lang === 'eu' ? 'bg-white text-[#0D7A82] shadow-xs' : 'text-[#51646F]'
                  }`}
                >
                  EU
                </button>
                <button
                  type="button"
                  onClick={() => setLang('es')}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer ${
                    lang === 'es' ? 'bg-white text-[#0D7A82] shadow-xs' : 'text-[#51646F]'
                  }`}
                >
                  ES
                </button>
              </div>

              <button
                type="button"
                onClick={startDailyChallenge}
                className="tile-btn px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold bg-[#E85D4A] text-white hover:bg-[#D64B38] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.newGame}
              </button>
            </div>
          </div>

          {/* Mobile-only compact primary nav row (<md) */}
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#EFE6D6] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-bold text-[#51646F]"
          >
            {primaryNavItems.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateSection(id)}
                className={`whitespace-nowrap shrink-0 py-0.5 cursor-pointer ${
                  section === id
                    ? 'text-[#E85D4A] underline underline-offset-4 font-extrabold'
                    : 'hover:text-[#1B2A32]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>
      )}

      {/* Contextual Studio-Only Strip (ZERO second bar on Inicio & Jugar!) */}
      {!isFocusActive && isStudioSection && (
        <div className="no-print bg-[#F3EBDD]/80 border-b border-[#E2D9C8]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <nav
              aria-label="Studio tools"
              className="flex items-center gap-4 overflow-x-auto font-semibold text-[#51646F]"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#82939C]">
                {lang === 'eu' ? 'Tailerreko tresnak:' : 'Herramientas editoriales:'}
              </span>
              {studioSecondaryNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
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

      {/* Main Content Canvas */}
      <main
        className={`flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 ${
          isFocusActive ? 'pt-4' : 'pt-6'
        }`}
      >
        {section === 'home' && (
          <HomeView
            lang={lang}
            corpus={corpus}
            games={savedGames}
            magazines={savedMagazines}
            progress={progress}
            discoveredWords={discoveredWords}
            onNavigate={navigateSection}
            onStartGenerator={startGeneratorFor}
            onStartPlay={startPlayFor}
            onStartDailyChallenge={startDailyChallenge}
            onStartSurpriseGame={startSurpriseGame}
            onStartMarathon={startExpressMarathon}
            onPracticeDiscoveredWords={startPracticeDiscoveredWords}
            onToggleWordDifficult={handleToggleWordDifficult}
          />
        )}

        {section === 'generator' && (
          <GameGeneratorView
            lang={lang}
            corpus={corpus}
            printSettings={printSettings}
            activeGame={activeGeneratorGame}
            selectedGameType={selectedGameType}
            globalExcludedCodes={globalExcludedCodes}
            onGameTypeChange={setSelectedGameType}
            onGameGenerated={(g) => setActiveGeneratorGame(g)}
            onSaveGame={handleSaveGame}
            onDuplicateGame={handleDuplicateGame}
            onOpenInPlayer={(g) => {
              setActivePlayGame(g);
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
            savedGames={savedGames}
            activePlayGame={activePlayGame}
            progress={progress}
            discoveredWords={discoveredWords}
            focusMode={focusMode}
            selectedThemeGroupId={selectedThemeGroupId}
            incomingChallenge={incomingChallenge}
            marathonRun={marathonRun}
            onThemeGroupChange={setSelectedThemeGroupId}
            onDismissChallenge={() => setIncomingChallenge(null)}
            onStartMarathon={startExpressMarathon}
            onAdvanceMarathon={advanceExpressMarathon}
            onExitMarathon={() => setMarathonRun(null)}
            onToggleFocusMode={() => setFocusMode((v) => !v)}
            onSelectPlayGame={setActivePlayGame}
            onGameSolved={handleGameSolved}
            onToggleSound={handleToggleSound}
            onToggleWordDifficult={handleToggleWordDifficult}
          />
        )}

        {section === 'magazine' && (
          <MagazineBuilderView
            lang={lang}
            corpus={corpus}
            savedGames={savedGames}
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
            games={savedGames}
            magazines={savedMagazines}
            onOpenInGenerator={(g) => {
              setSelectedGameType(g.gameType);
              setActiveGeneratorGame(g);
              setFocusMode(false);
              setSection('generator');
            }}
            onOpenInPlayer={(g) => {
              setActivePlayGame(g);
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
            games={savedGames}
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
      </main>

      {/* Quiet Editorial Footer (hidden in Zen Focus Mode) */}
      {!isFocusActive && (
        <footer className="no-print border-t-2 border-[#E2D9C8] bg-white mt-auto">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#51646F]">
            <span className="font-medium">
              <strong className="font-display text-[#0D7A82]">{t.brand}</strong> ·{' '}
              {lang === 'eu'
                ? 'Osasun-hiztegiaren hitz-jokoak (Euskara / Gaztelania)'
                : 'Pasatiempos interactivos e imprimibles (Euskera / Castellano)'}
            </span>
            <button
              type="button"
              onClick={() => navigateSection('vocabulary')}
              className="font-mono hover:text-[#0D7A82] cursor-pointer"
            >
              {corpus.sourceMode === 'demo' ? t.common.demoWarning : t.common.oposikReadonly}
            </button>
          </div>
        </footer>
      )}
      <AchievementToast
        achievements={toastAchievements}
        lang={lang}
        onDismiss={() => setToastAchievements([])}
      />
    </div>
  );
}
